import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

// Home page, site search and the agents page (UX rebuild, agent-first branding).
test.use({ viewport: { width: 1280, height: 800 } });

test('the home page leads with the agent-first promise, search and the MCP address', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Do the maths\.\s*See the working\./);
  await expect(page.locator('#home-mcp')).toHaveText('https://opuscalculator.com/mcp');
  await expectNoAxeViolations(page);
});

test('search opens with the / key, filters the published calculators and opens one', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('/');
  const dialog = page.getByRole('dialog', { name: 'Search calculators' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('searchbox').fill('mortg');
  // By address, not by name: once cohort 2 is live, six more mortgage pages (country and term variants) match the same search.
  await expect(dialog.locator('a[href="/calculators/mortgage-calculator/"]')).toBeVisible();
  await expect(dialog.locator('a[href="/calculators/bmi-calculator/"]')).toHaveCount(0);
  await expectNoAxeViolations(page);
  await dialog.getByRole('searchbox').press('Enter');
  await expect(page).toHaveURL(/\/calculators\/[a-z0-9-]*mortgage[a-z0-9-]*\//); // Enter opens the first result, which is a mortgage page either way
});

test('the agents page explains the MCP set-up and is linked from the footer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'For AI agents' }).click();
  await expect(page).toHaveURL(/\/agents\//);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Opus Calculator for AI agents');
  await expect(page.locator('#agents-cmd')).toHaveText('claude mcp add --transport http opus-calculator https://opuscalculator.com/mcp');
  await expectNoAxeViolations(page);
});

test('the MCP address can be copied from the home page and from /agents', async ({ page, context, browserName }) => {
  // Only Chromium accepts the clipboard permissions; Firefox and WebKit throw "Unknown permission",
  // so there the test checks the button's own "copied" state and skips reading the clipboard back.
  const canReadClipboard = browserName === 'chromium';
  if (canReadClipboard) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const path of ['/', '/agents/']) {
    await page.goto(path);
    const button = page.locator('[data-copy-for$="-mcp"]');
    await button.click();
    await expect(button).toHaveAttribute('data-copied', 'true');
    if (canReadClipboard) {
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://opuscalculator.com/mcp');
    }
  }
});

test('keyboard: Ctrl+K opens commands, ? lists shortcuts, t switches theme, h goes home', async ({ page }) => {
  await page.goto('/calculators/mortgage-calculator/');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: /Search calculators and commands/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Switch light or dark/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await page.keyboard.press('Escape');
  const before = await page.locator('html').getAttribute('data-theme');
  await page.keyboard.press('t');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', before ?? '');
  await page.keyboard.press('h');
  await expect(page).toHaveURL(/\/$/);
});

test('the site is light by default even when the system is dark, and the toggle switches to dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-theme', /.+/);
  const toggle = page.locator('#theme-toggle');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const lightBg = await bg();
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await bg()).not.toBe(lightBg);
});

test('mortgage "Compare scenarios" table follows the typed numbers', async ({ page }) => {
  await page.goto('/calculators/mortgage-calculator/');
  const table = page.getByRole('region', { name: /Compare scenarios/ });
  await expect(table.getByRole('row', { name: /15-year term/ })).toBeVisible();
  await expect(table.getByRole('row', { name: /Your numbers/ })).toContainText('$2,022.62');
  await page.getByLabel('Interest rate (% per year)').fill('5.5');
  await expect(table.getByRole('row', { name: /Your numbers/ })).toContainText('$1,816.92');
  await expect(table.getByRole('row', { name: /Rate 1 point lower/ })).toBeVisible();
});
