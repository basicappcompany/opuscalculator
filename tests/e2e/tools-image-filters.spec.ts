import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

/**
 * Picture tools that give a picture back (output block `pixels`, drawn on a canvas). The input is a made-up PNG of exactly known pixels:
 * left half rgb(230, 40, 40), right half rgb(40, 80, 220), 100 by 50. Each test reads real pixels from the canvas the page drew.
 * Tool pages exist only in a build made with TOOLS_WAVE set, so each test skips itself on a normal build.
 */
const fixture = (n: string): Buffer => readFileSync(new URL(`../fixtures/files/${n}`, import.meta.url));

async function open(page: Page, slug: string, file = 'blocks.png'): Promise<void> {
  const res = await page.goto(`/tools/${slug}/`);
  test.skip(!res || res.status() === 404, 'tool pages are not in this build (set TOOLS_WAVE, or run npm run check:all)');
  await page.waitForLoadState('networkidle');
  await page.setInputFiles('input[type=file]', { name: file, mimeType: 'image/png', buffer: fixture(file) });
  await expect(page.locator('canvas[role=img]')).toBeVisible();
}
/** The color of one pixel of the picture the tool drew. */
const pixel = (page: Page, x: number, y: number): Promise<number[]> =>
  page.evaluate(
    ([px, py]) => Array.from((document.querySelector('canvas[role=img]') as HTMLCanvasElement).getContext('2d')!.getImageData(px, py, 1, 1).data),
    [x, y],
  );
const size = (page: Page): Promise<number[]> => page.evaluate(() => [document.querySelector('canvas')!.width, document.querySelector('canvas')!.height]);
const near = (got: number[], want: number[], by = 1) =>
  got.forEach((g, i) => expect(Math.abs(g - want[i]), `channel ${i}: ${got} vs ${want}`).toBeLessThanOrEqual(by));

test.describe('picture tools that give a picture back', () => {
  test('before a picture is chosen the page says so; afterwards a labelled canvas appears, and axe is clean', async ({ page }) => {
    const res = await page.goto('/tools/grayscale-image/');
    test.skip(!res || res.status() === 404, 'tool pages are not in this build');
    await expect(page.getByText('Choose a picture to begin').first()).toBeVisible();
    await open(page, 'grayscale-image');
    await expect(page.locator('canvas[role=img]')).toHaveAttribute('aria-label', /Grayscale Image Converter result, 100 by 50 pixels/);
    await expectNoAxeViolations(page);
  });

  test('grayscale: the red half becomes grey 80 and the blue half 82', async ({ page }) => {
    await open(page, 'grayscale-image');
    near(await pixel(page, 10, 10), [80, 80, 80, 255]); // luma of (230,40,40) is 80.4
    near(await pixel(page, 90, 10), [82, 82, 82, 255]); // luma of (40,80,220) is 81.6
    await page.getByLabel('Amount (%)').fill('0');
    await expect.poll(() => pixel(page, 10, 10)).toEqual([230, 40, 40, 255]);
  });

  test('invert and sepia change the pixels as worked out', async ({ page }) => {
    await open(page, 'invert-image');
    near(await pixel(page, 10, 10), [25, 215, 215, 255]);
    await open(page, 'sepia-filter');
    // sepia of (230,40,40): r 0.393*230+0.769*40+0.189*40 = 128.7, g 0.349*230+0.686*40+0.168*40 = 114.4, b 0.272*230+0.534*40+0.131*40 = 89.2
    near(await pixel(page, 10, 10), [129, 114, 89, 255]);
  });

  test('circle crop gives a centred square with transparent corners', async ({ page }) => {
    await open(page, 'circle-crop');
    expect(await size(page)).toEqual([50, 50]);
    expect((await pixel(page, 0, 0))[3]).toBe(0);
    near(await pixel(page, 5, 25), [230, 40, 40, 255]); // left of the middle: source column 30, still red
    near(await pixel(page, 45, 25), [40, 80, 220, 255]); // right of the middle: blue
  });

  test('color blindness simulation changes red but keeps white', async ({ page }) => {
    await open(page, 'color-blindness-simulator');
    await page.getByLabel('Type of color vision').selectOption('protanopia');
    await expect.poll(async () => (await pixel(page, 10, 10))[0]).toBeLessThan(150);
    expect((await pixel(page, 10, 10))[1]).toBeGreaterThan((await pixel(page, 10, 10))[2]);
  });

  test('a large picture is reduced to 800 pixels along its long side', async ({ page }) => {
    await open(page, 'blur-image', 'wide-gradient.png');
    expect(await size(page)).toEqual([800, 200]);
    // the gradient is smooth, so a blur of 4 leaves the middle almost unchanged: red about 127 half way across
    near(await pixel(page, 400, 100), [128, 120, 127, 255], 3);
  });

  test('Download PNG saves a real PNG of the result with the right size', async ({ page }) => {
    await open(page, 'invert-image');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PNG' }).click()]);
    expect(download.suggestedFilename()).toBe('invert-image.png');
    const path = await download.path();
    const bytes = readFileSync(path);
    expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(bytes.readUInt32BE(16)).toBe(100); // IHDR width
    expect(bytes.readUInt32BE(20)).toBe(50); // IHDR height
  });

  test('a setting out of range shows an error, not a broken picture', async ({ page }) => {
    await open(page, 'posterize-image');
    await page.getByLabel('Levels per channel (2 to 16)').fill('1');
    await expect(page.getByRole('alert').filter({ hasText: 'from 2 to 16' })).toBeVisible();
  });
});
