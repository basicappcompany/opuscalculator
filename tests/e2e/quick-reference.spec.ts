import { expect, test } from '@playwright/test';
import { announced, expectNoAxeViolations, openCalculator } from './helpers';

// A row of the Quick reference table loads its numbers into the calculator: the same path as typing them.
test.describe('Quick reference rows', () => {
  test('selecting a row fills the field, shows the result for that row and marks it', async ({ page }) => {
    await openCalculator(page, 'gallons-to-liters');
    const field = page.getByLabel(/US gallons/i).first();
    await expect(announced(page)).toContainText('10 US gallons is 37.854118 liters');

    await page.getByRole('button', { name: 'Load 25 gal into the calculator' }).click();
    await expect(field).toHaveValue('25');
    await expect(announced(page)).toContainText('25 US gallons is 94.635295 liters');
    await expect(page.getByRole('button', { name: 'Load 25 gal into the calculator' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Load 5 gal into the calculator' })).toHaveAttribute('aria-pressed', 'false');

    // Typing a number that is not in the table clears the mark; a number that is in it marks that row.
    await field.fill('37');
    await expect(announced(page)).toContainText('37 US gallons is');
    await expect(page.getByRole('button', { name: 'Load 25 gal into the calculator' })).toHaveAttribute('aria-pressed', 'false');
    await field.fill('60');
    await expect(page.getByRole('button', { name: 'Load 60 gal into the calculator' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('works from the keyboard and leaves no accessibility violation', async ({ page }) => {
    await openCalculator(page, 'km-to-miles');
    const row = page.getByRole('button', { name: /^Load 50 km into the calculator$/ });
    await row.focus();
    await page.keyboard.press('Enter');
    await expect(announced(page)).toContainText('50');
    await expect(row).toHaveAttribute('aria-pressed', 'true');
    await expectNoAxeViolations(page);
  });
});
