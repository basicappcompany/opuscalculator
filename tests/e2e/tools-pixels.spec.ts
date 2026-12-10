import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

/**
 * Picture tools (a file field with `pixels`): the browser decodes the picture and the tool reads its pixels. The fixtures are made-up
 * pictures with exactly known pixels (tests/fixtures/files). Tool pages exist only in a build made with TOOLS_WAVE set, so each test
 * skips itself on a normal build, where /tools/ answers 404.
 */
const fixture = (n: string): Buffer => readFileSync(new URL(`../fixtures/files/${n}`, import.meta.url));

async function open(page: Page, slug: string): Promise<void> {
  const res = await page.goto(`/tools/${slug}/`);
  test.skip(!res || res.status() === 404, 'tool pages are not in this build (set TOOLS_WAVE, or run npm run check:all)');
  await page.waitForLoadState('networkidle');
}
const choose = (page: Page, name: string, buffer: Buffer, mimeType = 'image/png') => page.setInputFiles('input[type=file]', { name, mimeType, buffer });
const shown = (page: Page): Promise<string> =>
  page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('textarea')].map((t) => t.value).join(' '));

test.describe('picture tools', () => {
  test('palette: two flat colors come out exact, with their shares', async ({ page }) => {
    await open(page, 'image-color-palette');
    await expect(page.getByText('Choose a picture to begin').first()).toBeVisible(); // in the page HTML, before any file
    await choose(page, 'blocks.png', fixture('blocks.png'));
    await page.getByLabel('Number of colors').fill('2');
    await expect.poll(() => shown(page)).toContain('#E62828');
    const text = await shown(page);
    expect(text).toContain('#2850DC');
    expect(text).toContain('50.0%');
    await expectNoAxeViolations(page);
  });

  test('average color and brightness of the same picture', async ({ page }) => {
    await open(page, 'average-image-color');
    await choose(page, 'blocks.png', fixture('blocks.png'));
    await expect.poll(() => shown(page)).toContain('#873C82');
    await page.goto('/tools/image-brightness-checker/');
    await choose(page, 'blocks.png', fixture('blocks.png'));
    // luma of (230,40,40) is 80.4 and of (40,80,220) is 81.6; the mean is 81 of 255, about 31.8 percent, which is 'Fairly dark'
    await expect.poll(() => shown(page)).toContain('Fairly dark');
  });

  test('color picker: a point on each half, and a transparent point is reported, not invented', async ({ page }) => {
    await open(page, 'image-color-picker');
    await choose(page, 'blocks.png', fixture('blocks.png'));
    await page.getByLabel('Across from the left (%)').fill('10');
    await expect.poll(() => shown(page)).toContain('#E62828');
    await page.getByLabel('Across from the left (%)').fill('90');
    await expect.poll(() => shown(page)).toContain('#2850DC');
    await page.getByRole('button', { name: 'Remove file' }).click();
    await choose(page, 'clear-square.png', fixture('clear-square.png'));
    await page.getByLabel('Across from the left (%)').fill('10');
    await page.getByLabel('Down from the top (%)').fill('10');
    await expect.poll(() => shown(page)).toContain('#00C850');
    await page.getByLabel('Across from the left (%)').fill('90');
    await expect.poll(() => shown(page)).toContain('transparent');
  });

  test('ASCII art follows the picture: dark and light halves', async ({ page }) => {
    await open(page, 'image-to-ascii-art');
    await choose(page, 'clear-square.png', fixture('clear-square.png'));
    await page.getByLabel('Width (characters)').fill('10');
    // top-left half-width block is solid green (luma 134), the rest is clear and counts as white, so it is spaces
    await expect.poll(() => shown(page)).toContain('10 characters by 5 lines');
    const art = await page.locator('textarea').first().inputValue();
    const lines = art.split('\n');
    expect(lines).toHaveLength(5);
    expect(lines[0].slice(0, 5).trim()).not.toBe(''); // the square
    expect(lines[0].slice(5)).toBe(' '.repeat(5)); // the clear part
    expect(lines[4]).toBe(' '.repeat(10));
  });

  test('a file that is not a picture gets a clear error and leaves the tool empty', async ({ page }) => {
    await open(page, 'image-color-palette');
    await choose(page, 'notes.txt', Buffer.from('not a picture'), 'text/plain');
    await expect(page.getByRole('alert').filter({ hasText: 'not a picture this browser can read' })).toBeVisible();
    await expect(page.getByText('Choose a picture to begin').first()).toBeVisible();
  });
});
