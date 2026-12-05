// Renders launch-film/index.html to WebM in three shapes with Playwright's screen recorder (no ffmpeg needed).
// Usage: node launch-film/render.mjs   (output in launch-film/out/, git-ignored)
import { chromium } from 'playwright';
import { mkdirSync, renameSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'out');
mkdirSync(out, { recursive: true });
const shapes = [
  { name: '16x9', w: 1920, h: 1080, label: 'youtube-site' },
  { name: '9x16', w: 1080, h: 1920, label: 'reels-tiktok' },
  { name: '1x1', w: 1080, h: 1080, label: 'linkedin-x' },
];
const browser = await chromium.launch({ channel: 'chrome' });
for (const s of shapes) {
  const tmp = path.join(out, `tmp-${s.name}`);
  rmSync(tmp, { recursive: true, force: true });
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, recordVideo: { dir: tmp, size: { width: s.w, height: s.h } } });
  const page = await ctx.newPage();
  await page.goto(`${pathToFileURL(path.join(here, 'index.html')).href}?ratio=${s.name}`);
  await page.evaluate(() => window.__done);
  await ctx.close();
  const file = readdirSync(tmp).find((f) => f.endsWith('.webm'));
  renameSync(path.join(tmp, file), path.join(out, `opus-calculator-launch-${s.name}-${s.label}.webm`));
  rmSync(tmp, { recursive: true, force: true });
  console.log('rendered', s.name);
}
await browser.close();
