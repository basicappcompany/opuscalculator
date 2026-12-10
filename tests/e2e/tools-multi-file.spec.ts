import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

/**
 * A file field that takes several files (`multiple`): the files are read on the device and a tool gets them all. Tool pages exist
 * only in a build made with TOOLS_WAVE set, so each test skips itself on a normal build, where /tools/ answers 404.
 */
const SHA256_HELLO = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
const file = (name: string, text: string) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(text) });

async function open(page: Page, slug: string): Promise<void> {
  const res = await page.goto(`/tools/${slug}/`);
  test.skip(!res || res.status() === 404, 'tool pages are not in this build (set TOOLS_WAVE, or run npm run check:all)');
  await page.waitForLoadState('networkidle');
}
const shown = (page: Page): Promise<string> =>
  page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('textarea')].map((t) => t.value).join(' '));

test.describe('several files in one field', () => {
  test('duplicate finder groups exact copies by content, not by name, and Remove files clears it', async ({ page }) => {
    await open(page, 'duplicate-file-finder');
    await expect(page.getByText('Choose your files to begin').first()).toBeVisible();
    await expect(page.locator('input[type=file]')).toHaveAttribute('multiple', '');
    await page.setInputFiles('input[type=file]', [file('a.txt', 'hello'), file('b.txt', 'world'), file('copy of a.txt', 'hello')]);
    await expect.poll(() => shown(page)).toContain('a.txt; copy of a.txt');
    const text = await shown(page);
    expect(text).toContain('Files checked');
    expect(text).not.toContain('b.txt;'); // world is not a copy of anything
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Remove files' }).click();
    await expect(page.getByText('Choose your files to begin').first()).toBeVisible();
    await expect(page.locator('input[type=file]')).toHaveJSProperty('files.length', 0);
  });

  test('multiple file hasher gives each file its checksum and a checksum file', async ({ page }) => {
    await open(page, 'multiple-file-hasher');
    await page.setInputFiles('input[type=file]', [file('a.txt', 'hello'), file('c.txt', 'world')]);
    await expect.poll(() => shown(page)).toContain(`${SHA256_HELLO}  a.txt`);
    expect(await shown(page)).toContain('486ea46224d1bb4fb680f34f7c9ad96a8f24ec88be73ea8e5a6c65260e9cb8a7  c.txt');
    await page.getByLabel('Algorithm').selectOption('md5');
    await expect.poll(() => shown(page)).toContain('5d41402abc4b2a76b9719d911017c592  a.txt');
  });

  test('file list inspector totals the sizes and reads the real type from the bytes', async ({ page }) => {
    await open(page, 'file-list-inspector');
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await page.setInputFiles('input[type=file]', [{ name: 'renamed.txt', mimeType: 'text/plain', buffer: png }, file('notes.txt', 'hello')]);
    await expect.poll(() => shown(page)).toContain('PNG image'); // the name says text, the bytes say PNG
    const text = await shown(page);
    expect(text).toContain('13 bytes');
    await expectNoAxeViolations(page);
  });

  test('too many files, or files too large together, get a clear error', async ({ page }) => {
    await open(page, 'multiple-file-hasher');
    await page.setInputFiles(
      'input[type=file]',
      Array.from({ length: 31 }, (_, i) => file(`f${i}.txt`, 'x')),
    );
    await expect(page.getByRole('alert').filter({ hasText: 'up to 30 at a time' })).toBeVisible();
    await expect(page.getByText('Choose your files to begin').first()).toBeVisible();
    const big = (n: string) => ({ name: n, mimeType: 'application/octet-stream', buffer: Buffer.alloc(4 * 1024 * 1024) });
    await page.setInputFiles('input[type=file]', [big('a.bin'), big('b.bin'), big('c.bin')]);
    await expect(page.getByRole('alert').filter({ hasText: 'together' })).toBeVisible();
  });
});
