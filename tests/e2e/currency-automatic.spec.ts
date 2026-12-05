import { expect, test } from '@playwright/test';

// The header selector has an "Automatic" entry: it forgets a saved choice and goes back to detection. Opened without pinning a currency
// (unlike openCalculator), so the page starts the way a first-time visitor's does.
test.describe('Currency selector: Automatic', () => {
  test('picking a currency saves it, and Automatic forgets it again', async ({ page }) => {
    await page.goto('/calculators/mortgage-calculator/');
    await page.locator('#calculator').waitFor();
    await page.waitForLoadState('networkidle');
    const select = page.locator('#currency-select');
    const saved = () => page.evaluate(() => localStorage.getItem('opus-currency'));

    await expect(select).toHaveValue('auto');
    expect(await saved()).toBeNull();

    await select.selectOption('EUR');
    await expect(page.locator('#calculator .result-card')).toContainText('€');
    expect(await saved()).toBe('EUR');

    await select.selectOption('auto');
    expect(await saved()).toBeNull();
    await expect(select).toHaveValue('auto');
    await expect(select.locator('option[value="auto"]')).toHaveText(/^Automatic \([A-Z]{3}\)$/);
    await expect(page.locator('#calculator .result-card')).not.toContainText('€');
  });

  test('a saved choice is shown in the selector, not Automatic', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('opus-currency', 'GBP'));
    await page.goto('/calculators/mortgage-calculator/');
    await page.locator('#calculator').waitFor();
    await expect(page.locator('#currency-select')).toHaveValue('GBP');
  });
});
