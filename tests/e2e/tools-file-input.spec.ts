import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

/**
 * The file input of the tools section (a 'file' field): the file is read on the device, never uploaded, and a tool's run()
 * gets it as a string. Tool pages exist only in a build made with TOOLS_WAVE set (npm run check:all does this), so every test
 * here skips itself on a normal build, where /tools/ answers 404.
 */
const fixture = (n: string): Buffer => readFileSync(new URL(`../fixtures/files/${n}`, import.meta.url));
const SHA256_HELLO = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

async function open(page: Page, slug: string): Promise<void> {
  const res = await page.goto(`/tools/${slug}/`);
  test.skip(!res || res.status() === 404, 'tool pages are not in this build (set TOOLS_WAVE, or run npm run check:all)');
  await page.waitForLoadState('networkidle');
}

const shown = (page: Page): Promise<string> =>
  page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('textarea')].map((t) => t.value).join(' '));

test.describe('file input', () => {
  test('shows a message in the page HTML before any file is chosen', async ({ page }) => {
    await open(page, 'file-hash-calculator');
    await expect(page.getByText('Choose a file to begin').first()).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('hashes a chosen file, compares a pasted hash, and clears on Remove file', async ({ page }) => {
    await open(page, 'file-hash-calculator');
    await page.setInputFiles('input[type=file]', { name: 'hello.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    await expect.poll(() => shown(page)).toContain(SHA256_HELLO);
    await page.getByLabel('Published hash to compare').fill(SHA256_HELLO.toUpperCase());
    await expect(page.getByText('The hash matches')).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Remove file' }).click();
    await expect(page.getByText('Choose a file to begin').first()).toBeVisible();
    await expect(page.locator('input[type=file]')).toHaveJSProperty('files.length', 0);
  });

  test('refuses a file over 5 MB with an alert and does not read it', async ({ page }) => {
    await open(page, 'file-hash-calculator');
    await page.setInputFiles('input[type=file]', { name: 'big.bin', mimeType: 'application/octet-stream', buffer: Buffer.alloc(6 * 1024 * 1024) });
    await expect(page.getByRole('alert').filter({ hasText: 'up to 5 MB' })).toBeVisible();
    await expect(page.getByText('Choose a file to begin').first()).toBeVisible();
  });

  test('the metadata remover gives back a picture that displays like the original and drops the location', async ({ page }) => {
    await open(page, 'image-metadata-remover');
    const jpg = fixture('exif.jpg');
    await page.setInputFiles('input[type=file]', { name: 'exif.jpg', mimeType: 'image/jpeg', buffer: jpg });
    const img = page.locator('img[src^="data:image/jpeg"]');
    await expect(img).toBeVisible();
    await expect(page.locator('a[download]')).toHaveAttribute('download', 'clean-exif.jpg');
    const same = await page.evaluate(async (orig) => {
      const bin = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const pixels = async (bytes: Uint8Array) => {
        const bm = await createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/jpeg' }));
        const c = document.createElement('canvas');
        c.width = bm.width;
        c.height = bm.height;
        const x = c.getContext('2d') as CanvasRenderingContext2D;
        x.drawImage(bm, 0, 0);
        return { w: bm.width, h: bm.height, d: Array.from(x.getImageData(0, 0, bm.width, bm.height).data) };
      };
      const src = (document.querySelector('img[src^="data:image/jpeg"]') as HTMLImageElement).src;
      const clean = await pixels(bin(src.split(',')[1]));
      const original = await pixels(bin(orig));
      return { w: clean.w, h: clean.h, equal: clean.d.length === original.d.length && clean.d.every((v, i) => v === original.d[i]) };
    }, jpg.toString('base64'));
    expect(same).toEqual({ w: 64, h: 48, equal: true });
    await page.getByLabel('Keep the orientation').uncheck();
    await expect(page.getByText('nothing').first()).toBeVisible();
    await expectNoAxeViolations(page);
  });
});
