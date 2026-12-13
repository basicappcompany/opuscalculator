import { readFileSync, statSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { expectNoAxeViolations, openCalculator } from './helpers';

// Share result as a picture of the result card, drawn on a canvas in the browser (nothing is uploaded).
test.describe('Result image', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`Share result shows the card as a canvas and Download gives a real PNG (${scheme})`, async ({ page }, testInfo) => {
      await page.emulateMedia({ colorScheme: scheme });
      if (scheme === 'dark') await page.addInitScript(() => localStorage.setItem('opus-theme', 'dark'));
      await openCalculator(page, 'bmi-calculator');
      await page.locator('[data-toolbar="share-result"]').click();
      const dialog = page.getByRole('dialog', { name: 'Share your result' });
      await expect(dialog).toBeVisible();
      const canvas = dialog.locator('canvas[data-share-canvas]');
      await expect(canvas).toBeVisible();
      await expect(canvas).toHaveAttribute('role', 'img');
      const shown = (await page.locator('#calculator .result-card dd').first().textContent())?.trim() ?? '';
      expect(shown).not.toBe('');
      await expect(canvas).toHaveAttribute('aria-label', /^Result image for /);
      expect(await canvas.getAttribute('aria-label')).toContain(shown);
      const download = dialog.getByRole('button', { name: 'Download image' });
      await expect(download).toBeEnabled();
      await expectNoAxeViolations(page);
      await page.screenshot({ path: testInfo.outputPath(`share-dialog-${scheme}.png`) });

      const [saved] = await Promise.all([page.waitForEvent('download'), download.click()]);
      expect(saved.suggestedFilename()).toBe('bmi-calculator-result.png');
      const file = testInfo.outputPath(`result-${scheme}.png`);
      await saved.saveAs(file);
      expect(readFileSync(file).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
      expect(statSync(file).size).toBeGreaterThan(5000);

      // Decode the saved PNG in the browser: its size, and that it holds many colours (not blank).
      const base64 = readFileSync(file).toString('base64');
      const info = await page.evaluate(async (b64) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        const colours = new Set<number>();
        for (let i = 0; i < data.length; i += 28) colours.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return { w: img.width, h: img.height, colours: colours.size };
      }, base64);
      expect(info.w).toBeGreaterThanOrEqual(800);
      expect(info.h).toBeGreaterThanOrEqual(400);
      expect(info.colours).toBeGreaterThan(20);
    });
  }

  test('the page Share dialog (not the result) offers no image', async ({ page }) => {
    await openCalculator(page, 'bmi-calculator');
    await page.locator('[data-toolbar="share"]').click();
    await expect(page.getByRole('dialog', { name: 'Share this calculator' }).locator('[data-share-image-wrap]')).toBeHidden();
  });
});
