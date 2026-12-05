import { expect, test } from '@playwright/test';
import { announced, expectNoAxeViolations, openCalculator } from './helpers';

// Generated calculators have no file of their own: the widget loads calculate() from their generator. Until 5 Dec 2026 it could not, so
// typing into any of them threw "No calculator file for slug" and the result never changed (the server HTML hid it).
test.describe('Generated calculators recalculate in the browser', () => {
  test('a converter answers a new number', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openCalculator(page, 'km-to-miles');
    await expect(announced(page)).toContainText('10 kilometers is 6.2137119 miles');

    await page
      .getByLabel(/Kilometers/i)
      .first()
      .fill('50');
    await expect(announced(page)).toContainText('50 kilometers is 31.06856 miles');
    expect(errors).toEqual([]);
    await expectNoAxeViolations(page);
  });

  test('a temperature converter, which needs the offset, answers a new number', async ({ page }) => {
    await openCalculator(page, 'celsius-to-fahrenheit');
    await page
      .getByLabel(/Celsius/i)
      .first()
      .fill('100');
    await expect(announced(page)).toContainText('212');
  });

  test('a generated money calculator follows the chosen currency', async ({ page }) => {
    await openCalculator(page, 'vat-calculator', 'USD');
    await page.getByLabel('Currency').selectOption('EUR');
    await expect(page.locator('#calculator .result-card')).toContainText('€');
    await expect(page.locator('#calculator .result-card')).not.toContainText('$');
  });
});
