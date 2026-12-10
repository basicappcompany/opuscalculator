import { D, type Dec } from '../../lib/decimal';
import { decodePixels, type Pixels } from '../file-value';
import { pixelValue } from '../file-samples';
import { f, msg, stats } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const DESIGN = makeTool('design');

const NO_PICTURE = 'Choose a picture to begin. It is read on your device and nothing is uploaded.';
const UNREADABLE = 'That file has no picture this tool can read. Choose a PNG, JPEG, WebP or GIF.';
const hex2 = (n: number): string => n.toString(16).padStart(2, '0').toUpperCase();
const hexOf = (c: number[]): string => `#${hex2(c[0])}${hex2(c[1])}${hex2(c[2])}`;
const pct = (part: number, whole: number): string => new D(part).div(whole).times(100).toFixed(1);
const rgbText = (c: number[]): string => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
const meanOf = (cols: number[][]): number[] => [0, 1, 2].map((k) => new D(cols.reduce((s, c) => s + c[k], 0)).div(cols.length).toDecimalPlaces(0).toNumber());

/** The pixels of the chosen picture and the colors of its visible pixels, or a message block saying why there are none. */
function readPicture(value: string): { px: Pixels; seen: number[][] } | Block[] {
  if (!value) return [msg('info', NO_PICTURE)];
  const px = decodePixels(value);
  if (!px) return [msg('error', UNREADABLE)];
  const seen: number[][] = [];
  for (let i = 0; i < px.data.length; i += 4) if (px.data[i + 3] >= 128) seen.push([px.data[i], px.data[i + 1], px.data[i + 2]]);
  if (!seen.length) return [msg('error', 'Every pixel of this picture is transparent, so it has no colors to read.')];
  return { px, seen };
}

/** WCAG relative luminance, 0 (black) to 1 (white), worked out in decimals. */
function luminance(c: number[]): Dec {
  const lin = (v: number): Dec => {
    const s = new D(v).div(255);
    return s.lte(0.04045) ? s.div(12.92) : s.plus(0.055).div(1.055).pow(2.4);
  };
  return lin(c[0]).times(0.2126).plus(lin(c[1]).times(0.7152)).plus(lin(c[2]).times(0.0722));
}

function hslOf(c: number[]): string {
  const [r, g, b] = c.map((v) => new D(v).div(255));
  const max = D.max(r, g, b);
  const min = D.min(r, g, b);
  const l = max.plus(min).div(2);
  const d = max.minus(min);
  let h = new D(0);
  let s = new D(0);
  if (!d.isZero()) {
    s = d.div(l.gt(0.5) ? new D(2).minus(max).minus(min) : max.plus(min));
    if (max.eq(r)) h = g.minus(b).div(d).mod(6);
    else if (max.eq(g)) h = b.minus(r).div(d).plus(2);
    else h = r.minus(g).div(d).plus(4);
    h = h.times(60);
    if (h.isNegative()) h = h.plus(360);
  }
  return `hsl(${h.toDecimalPlaces(0).toString()}, ${s.times(100).toDecimalPlaces(0).toString()}%, ${l.times(100).toDecimalPlaces(0).toString()}%)`;
}

/** Median cut: split the group with the widest spread at its middle value until there are `want` groups or nothing can split. */
function medianCut(colors: number[][], want: number): number[][][] {
  const spread = (b: number[][]): { k: number; w: number } => {
    let best = { k: 0, w: -1 };
    for (let k = 0; k < 3; k++) {
      let lo = 255;
      let hi = 0;
      for (const c of b) {
        if (c[k] < lo) lo = c[k];
        if (c[k] > hi) hi = c[k];
      }
      if (hi - lo > best.w) best = { k, w: hi - lo };
    }
    return best;
  };
  const boxes: number[][][] = [colors];
  while (boxes.length < want) {
    let at = -1;
    let score = 0;
    boxes.forEach((b, i) => {
      const w = spread(b).w;
      if (w > 0 && b.length * w > score) {
        score = b.length * w;
        at = i;
      }
    });
    if (at < 0) break;
    const b = boxes[at];
    const { k } = spread(b);
    const sorted = [...b].sort((p, q) => p[k] - q[k] || p[(k + 1) % 3] - q[(k + 1) % 3] || p[(k + 2) % 3] - q[(k + 2) % 3]);
    // Cut between two different values, as near the middle as the data allows.
    let cut = Math.floor(sorted.length / 2);
    while (cut < sorted.length && sorted[cut][k] === sorted[cut - 1][k]) cut++;
    if (cut >= sorted.length) {
      cut = Math.floor(sorted.length / 2);
      while (cut > 0 && sorted[cut][k] === sorted[cut - 1][k]) cut--;
    }
    boxes.splice(at, 1, sorted.slice(0, cut), sorted.slice(cut));
  }
  return boxes;
}

const lumaOf = (r: number, g: number, b: number): number => r * 0.2126 + g * 0.7152 + b * 0.0722;

/** A pixel's color with its transparency laid over white, as the picture looks on a white page. */
function flat(px: Pixels, i: number): number[] {
  const a = px.data[i + 3] / 255;
  return [0, 1, 2].map((k) => Math.round(px.data[i + k] * a + 255 * (1 - a)));
}

type Rgba = [number, number, number, number?];
const solid =
  (r: number, g: number, b: number, a = 255) =>
  (): Rgba => [r, g, b, a];
/** Left half red, right half blue: the same colors a PNG made for the browser test holds. */
const RED_BLUE = pixelValue(8, 4, (x): Rgba => (x < 4 ? [230, 40, 40] : [40, 80, 220]));
const LEFT_BLACK = pixelValue(8, 8, (x): Rgba => (x < 4 ? [0, 0, 0] : [255, 255, 255]));

export const DESIGN_S = [
  DESIGN({
    slug: 'image-color-palette',
    name: 'Image Color Palette Extractor',
    title: 'Image Color Palette Extractor: Find the Main Colors',
    desc: 'Choose a picture and get its main colors as hex codes with the share of the picture each one covers. Runs on your device; nothing is uploaded.',
    lead: 'Choose a picture and read off its main colors as hex codes, from the most to the least common.',
    about:
      'A designer often needs the colors of a photo or a logo: for a website theme, a slide deck or a matching border. This tool reads the picture on your own device, groups similar colors with a median-cut split, and lists the main ones as hex codes with the share of the picture each covers. Pick how many colors you want, from two to twelve. Fully transparent areas are ignored, so a logo on a clear background gives the colors of the logo only.',
    steps: [
      'Choose a PNG, JPEG, WebP or GIF picture.',
      'Set how many colors you want, from 2 to 12.',
      'Copy the hex codes you need. Each row shows its share of the picture.',
    ],
    faq: [
      [
        'Is my picture uploaded anywhere?',
        'No. Your browser decodes the picture and a smaller copy is read here on your device. The file is never sent to a server, and nothing is stored once you close or reload the page.',
      ],
      [
        'How are the main colors chosen?',
        'Pixels are sorted and split into groups with a median cut, always dividing the group with the widest spread. Each group is shown as its average color, so the list reflects what the picture mostly looks like.',
      ],
      [
        'Why do I get fewer colors than I asked for?',
        'A picture with only a few distinct colors, such as a flat logo, cannot be split further. The tool stops when every group is a single color and shows what it found.',
      ],
      [
        'Why is a color slightly different from the one I know is in the logo?',
        'Photos and compressed files blur edges and add noise, and each listed color is the average of a group. A flat PNG with exact colors comes out exact when it has few colors.',
      ],
      [
        'Does it work on a very large picture?',
        'Yes, up to 5 MB. A reduced copy of at most 256 pixels along its longest side is analysed, which is plenty for colors and keeps the page quick.',
      ],
    ],
    fields: [f.file('file', 'Picture', { accept: 'image/*', pixels: true }), f.num('n', 'Number of colors', 5, { min: 2, max: 12, step: 1 })],
    run: (v) => {
      const got = readPicture(v.file);
      if (Array.isArray(got)) return got;
      const n = /^\d+$/.test(v.n) ? Number(v.n) : Number.NaN;
      if (!(n >= 2 && n <= 12)) return [msg('error', 'Ask for a whole number of colors from 2 to 12.')];
      const rows = medianCut(got.seen, n)
        .map((b) => ({ c: meanOf(b), count: b.length }))
        .sort((a, b) => b.count - a.count || hexOf(a.c).localeCompare(hexOf(b.c)));
      const out: Block[] = rows.map((r): Block => ({ kind: 'swatch', color: hexOf(r.c), label: `${hexOf(r.c)} · ${pct(r.count, got.seen.length)}%` }));
      out.push({ kind: 'table', head: ['Color', 'RGB', 'Share'], rows: rows.map((r) => [hexOf(r.c), rgbText(r.c), `${pct(r.count, got.seen.length)}%`]) });
      out.push({ kind: 'text', label: 'Hex codes', value: rows.map((r) => hexOf(r.c)).join(', '), copy: true, mono: true });
      return out;
    },
    checks: [
      { values: { file: RED_BLUE, n: '2' }, includes: ['#2850DC	rgb(40, 80, 220)	50.0%', '#E62828	rgb(230, 40, 40)	50.0%', '#2850DC, #E62828'] },
      { values: { file: RED_BLUE, n: '6' }, includes: ['#2850DC\trgb(40, 80, 220)\t50.0%'] },
      {
        values: { file: pixelValue(2, 2, (x, y): Rgba => (x === 0 && y === 0 ? [0, 0, 0] : [255, 255, 255])), n: '2' },
        includes: ['#FFFFFF	rgb(255, 255, 255)	75.0%', '#000000	rgb(0, 0, 0)	25.0%'],
      },
      { values: { file: pixelValue(2, 1, (x): Rgba => (x === 0 ? [255, 0, 0, 0] : [0, 255, 0])), n: '3' }, includes: ['#00FF00	rgb(0, 255, 0)	100.0%'] },
      { values: { file: pixelValue(2, 1, solid(1, 2, 3, 0)), n: '3' }, includes: ['transparent'] },
      { values: { file: RED_BLUE, n: '1' }, includes: ['from 2 to 12'] },
      { includes: ['Choose a picture to begin'] },
    ],
    related: ['color-palette-generator', 'average-image-color', 'image-color-picker'],
  }),
  DESIGN({
    slug: 'average-image-color',
    name: 'Average Image Color',
    title: 'Average Image Color: Find the Mean Color of a Picture',
    desc: 'Find the single average color of a picture as hex, RGB and HSL, with its luminance and contrast against white and black. Done on your device.',
    lead: 'Choose a picture and get the one color that best stands for all of it, with its codes and contrast.',
    about:
      'The average color of a picture is the mean of every red, green and blue value, and it makes a good background or placeholder while a large photo loads. This tool reads the picture on your device, averages the visible pixels, and shows the result as a swatch with hex, RGB and HSL codes. It also gives the color luminance and its contrast ratio against white and black, so you can see at once whether text on it should be light or dark.',
    steps: [
      'Choose a picture from your device.',
      'Read the average color as hex, RGB and HSL.',
      'Check the contrast figures to decide between light and dark text on it.',
    ],
    faq: [
      [
        'What does the average of a picture look like?',
        'Often a muddy middle tone, since mixing every color gives something between them. It is still useful as a placeholder or a matching background that never clashes with the photo.',
      ],
      [
        'Is the average worked out in linear light?',
        'The mean is taken of the stored sRGB values, the way most design tools do it. Luminance for the contrast figures is converted to linear light first, as the accessibility guidelines require.',
      ],
      [
        'How is the contrast ratio read?',
        'It runs from 1 to 21. A ratio of 4.5 or more against white or black means text in that color is readable at normal size, and 3 is the lowest for large text under the web guidelines.',
      ],
      [
        'Are transparent parts counted?',
        'No. Pixels that are mostly transparent are left out, so a logo on a clear background gives the average of the logo itself and not a color blended with the empty space.',
      ],
    ],
    fields: [f.file('file', 'Picture', { accept: 'image/*', pixels: true })],
    run: (v) => {
      const got = readPicture(v.file);
      if (Array.isArray(got)) return got;
      const c = meanOf(got.seen);
      const lum = luminance(c);
      const vsWhite = new D(1.05).div(lum.plus(0.05));
      const vsBlack = lum.plus(0.05).div(0.05);
      return [
        { kind: 'swatch', color: hexOf(c), label: `${hexOf(c)} · ${rgbText(c)}` },
        stats(['Hex', hexOf(c)], ['RGB', rgbText(c)], ['HSL', hslOf(c)], ['Luminance', lum.toFixed(4)]),
        stats(
          ['Contrast with white', `${vsWhite.toFixed(2)} : 1`],
          ['Contrast with black', `${vsBlack.toFixed(2)} : 1`],
          ['Better text color', vsBlack.gt(vsWhite) ? 'Black' : 'White'],
        ),
      ];
    },
    checks: [
      { values: { file: RED_BLUE }, includes: ['Hex: #873C82', 'RGB: rgb(135, 60, 130)', 'Better text color: White'] },
      {
        values: { file: pixelValue(3, 3, solid(255, 255, 255)) },
        includes: [
          'Hex: #FFFFFF',
          'HSL: hsl(0, 0%, 100%)',
          'Luminance: 1.0000',
          'Contrast with white: 1.00 : 1',
          'Contrast with black: 21.00 : 1',
          'Better text color: Black',
        ],
      },
      { values: { file: pixelValue(3, 3, solid(0, 0, 0)) }, includes: ['Hex: #000000', 'Contrast with white: 21.00 : 1', 'Better text color: White'] },
      { values: { file: pixelValue(2, 2, solid(255, 0, 0)) }, includes: ['HSL: hsl(0, 100%, 50%)', 'Luminance: 0.2126'] },
      { values: { file: pixelValue(2, 1, (x): Rgba => (x === 0 ? [255, 0, 0] : [0, 0, 255, 0])) }, includes: ['Hex: #FF0000'] },
      { includes: ['Choose a picture to begin'] },
    ],
    related: ['image-color-palette', 'image-color-picker', 'image-brightness-checker'],
  }),
  DESIGN({
    slug: 'image-color-picker',
    name: 'Color From Image Position',
    title: 'Pick a Color From an Image by Position (Hex, RGB, HSL)',
    desc: 'Choose a picture, set a position across and down it as a percentage, and read the exact pixel color there as hex, RGB and HSL. Runs on your device.',
    lead: 'Choose a picture, set a point by percent across and down, and read the color found there.',
    about:
      'Sometimes you need the exact color at one spot of a picture: the sky in the corner, a button in a screenshot, the shade of a product. Choose the picture, then give the position as a percentage across from the left and down from the top. The tool reads that pixel on your device and shows it as a swatch with hex, RGB and HSL codes, along with the pixel coordinates it landed on in the picture.',
    steps: [
      'Choose a picture from your device.',
      'Set how far across (0 to 100) and how far down (0 to 100) the point is.',
      'Copy the hex, RGB or HSL code of the color at that point.',
    ],
    faq: [
      [
        'How is the position worked out?',
        'Across 0 is the left edge and 100 the right edge, and down 0 is the top edge and 100 the bottom, so 50 and 50 is the center. The point is rounded to the pixel it falls in.',
      ],
      [
        'Is it the exact color of the original file?',
        'It is read from a copy of at most 256 pixels along the long side, so a very large photo is sampled a little coarsely. For logos and screenshots the color is exact; photos vary by noise.',
      ],
      [
        'What if the spot is transparent?',
        'Transparent pixels have no color of their own, so the tool says so and shows how see-through the pixel is instead of inventing a color. Move the point to a solid area.',
      ],
      [
        'Can I click on the picture to choose the point?',
        'Not here: the position is set by two numbers, which works with a keyboard and a screen reader. To explore, change the numbers in steps of ten and watch the color change.',
      ],
    ],
    fields: [
      f.file('file', 'Picture', { accept: 'image/*', pixels: true }),
      f.num('x', 'Across from the left (%)', 50, { min: 0, max: 100, step: 1 }),
      f.num('y', 'Down from the top (%)', 50, { min: 0, max: 100, step: 1 }),
    ],
    run: (v) => {
      if (!v.file) return [msg('info', NO_PICTURE)];
      const px = decodePixels(v.file);
      if (!px) return [msg('error', UNREADABLE)];
      const x = Number(v.x);
      const y = Number(v.y);
      if (v.x.trim() === '' || v.y.trim() === '' || !(x >= 0 && x <= 100 && y >= 0 && y <= 100))
        return [msg('error', 'Give both positions as numbers from 0 to 100.')];
      const col = Math.min(px.width - 1, new D(x).times(px.width).div(100).floor().toNumber());
      const row = Math.min(px.height - 1, new D(y).times(px.height).div(100).floor().toNumber());
      const i = (row * px.width + col) * 4;
      const a = px.data[i + 3];
      const where = `column ${col + 1} of ${px.width}, row ${row + 1} of ${px.height}`;
      if (a < 128)
        return [msg('info', `The pixel at ${where} is ${pct(255 - a, 255)}% transparent, so it has no color of its own. Move the point to a solid area.`)];
      const c = [px.data[i], px.data[i + 1], px.data[i + 2]];
      return [
        { kind: 'swatch', color: hexOf(c), label: `${hexOf(c)} · ${rgbText(c)}` },
        stats(['Hex', hexOf(c)], ['RGB', rgbText(c)], ['HSL', hslOf(c)], ['Pixel', where]),
      ];
    },
    checks: [
      {
        values: { file: RED_BLUE, x: '10', y: '50' },
        includes: ['Hex: #E62828', 'RGB: rgb(230, 40, 40)', 'HSL: hsl(0, 79%, 53%)', 'Pixel: column 1 of 8, row 3 of 4'],
      },
      { values: { file: RED_BLUE, x: '90', y: '10' }, includes: ['Hex: #2850DC', 'column 8 of 8, row 1 of 4'] },
      { values: { file: RED_BLUE, x: '100', y: '100' }, includes: ['column 8 of 8, row 4 of 4'] },
      { values: { file: pixelValue(2, 2, solid(1, 2, 3, 0)) }, includes: ['100.0% transparent'] },
      { values: { file: RED_BLUE, x: '101' }, includes: ['from 0 to 100'] },
      { includes: ['Choose a picture to begin'] },
    ],
    related: ['image-color-palette', 'average-image-color', 'color-palette-generator'],
  }),
  DESIGN({
    slug: 'image-brightness-checker',
    name: 'Image Brightness Checker',
    title: 'Image Brightness Checker: How Light or Dark Is a Picture',
    desc: 'Measure how bright a picture is: average brightness, its darkest and lightest areas, and a histogram, so you can judge exposure. On your device.',
    lead: 'Choose a picture and see how bright it is overall, with a simple histogram of dark to light.',
    about:
      'Whether a photo is too dark, washed out or well balanced is easier to judge with numbers. This tool reads the picture on your device and measures the brightness of every pixel, then reports the average as a percentage, the level that the darkest and lightest five percent of pixels reach, and a histogram in eight bands from black to white. A short verdict says whether the picture is dark, balanced or bright, and whether its tones are flat.',
    steps: ['Choose a picture from your device.', 'Read the average brightness and the verdict.', 'Study the histogram to see where the tones are bunched up.'],
    faq: [
      [
        'What does the brightness figure mean?',
        'It is the weighted mean of red, green and blue, with green counting most, as a percentage of full white. Zero percent is pure black, one hundred percent is pure white, and about half is a middle tone.',
      ],
      [
        'What is the darkest and lightest five percent?',
        'Sorting every pixel by brightness, the darkest-five figure is the level that five percent of pixels fall below, and the lightest-five figure the level that five percent rise above. They ignore stray specks.',
      ],
      [
        'What does a flat picture mean?',
        'If the gap between the darkest and lightest five percent is under a quarter of the full range, the picture has little contrast and looks dull. Raising contrast in an editor will usually help.',
      ],
      [
        'Is this a replacement for a camera histogram?',
        'No. It works on the file after any processing and on a reduced copy, so treat it as a quick guide. A camera shows the raw exposure before the file is made.',
      ],
    ],
    fields: [f.file('file', 'Picture', { accept: 'image/*', pixels: true })],
    run: (v) => {
      const got = readPicture(v.file);
      if (Array.isArray(got)) return got;
      const bins = Array.from({ length: 256 }, () => 0);
      let sum = new D(0);
      for (const c of got.seen) {
        const l = Math.min(255, Math.round(lumaOf(c[0], c[1], c[2])));
        bins[l]++;
        sum = sum.plus(l);
      }
      const total = got.seen.length;
      const mean = sum.div(total).div(255).times(100);
      const need = Math.ceil(total * 0.05);
      const level = (from: number, step: number): number => {
        let run = 0;
        for (let i = from; i >= 0 && i < 256; i += step) {
          run += bins[i];
          if (run >= need) return i;
        }
        return from;
      };
      const lo = level(0, 1);
      const hi = level(255, -1);
      const band = Array.from({ length: 8 }, (_, k) => bins.slice(k * 32, k * 32 + 32).reduce((s, n) => s + n, 0));
      const m = mean.toNumber();
      const verdict = m < 25 ? 'Dark' : m < 42 ? 'Fairly dark' : m <= 62 ? 'Balanced' : m <= 78 ? 'Fairly bright' : 'Bright';
      const spread = new D(hi - lo).div(255).times(100);
      const percent = (n: number): string => new D(n).div(255).times(100).toFixed(1);
      return [
        { kind: 'display', label: 'Average brightness', value: `${mean.toFixed(1)}%`, note: verdict },
        stats(
          ['Darkest 5% below', `${percent(lo)}%`],
          ['Lightest 5% above', `${percent(hi)}%`],
          ['Contrast', spread.lt(25) ? 'Flat (under 25% apart)' : `${spread.toFixed(1)}% apart`],
        ),
        {
          kind: 'table',
          head: ['Band', 'Share', 'Bar'],
          rows: band.map((n, k) => [
            `${Math.round((k * 100) / 8)} to ${Math.round(((k + 1) * 100) / 8)}%`,
            `${pct(n, total)}%`,
            '█'.repeat(Math.round((n / total) * 20)),
          ]),
        },
      ];
    },
    checks: [
      { values: { file: pixelValue(4, 4, solid(0, 0, 0)) }, includes: ['Average brightness: 0.0%', 'Dark', 'Flat (under 25% apart)', '0 to 13%\t100.0%'] },
      { values: { file: pixelValue(4, 4, solid(255, 255, 255)) }, includes: ['Average brightness: 100.0%', 'Bright', '88 to 100%\t100.0%'] },
      {
        values: { file: pixelValue(4, 4, (x): Rgba => (x < 2 ? [0, 0, 0] : [255, 255, 255])) },
        includes: ['Average brightness: 50.0%', 'Balanced', '100.0% apart', '0 to 13%\t50.0%', '88 to 100%\t50.0%'],
      },
      { values: { file: pixelValue(2, 2, solid(128, 128, 128)) }, includes: ['Average brightness: 50.2%', 'Balanced'] },
      { values: { file: pixelValue(2, 2, solid(1, 2, 3, 0)) }, includes: ['transparent'] },
      { includes: ['Choose a picture to begin'] },
    ],
    related: ['average-image-color', 'image-color-palette', 'image-color-picker'],
  }),
  DESIGN({
    slug: 'image-to-ascii-art',
    name: 'Image to ASCII Art',
    title: 'Image to ASCII Art Converter: Turn a Picture Into Text',
    desc: 'Turn a picture into ASCII art made of text characters. Choose the width and whether to invert it, then copy or download it. Done on your device.',
    lead: 'Choose a picture, set how many characters wide it should be, and copy the text version.',
    about:
      'ASCII art draws a picture with letters and symbols: dense marks such as the at sign stand for dark areas and light marks such as the full stop for bright ones. This converter reads the picture on your device, averages each block of pixels, and picks a character by brightness. Because text characters are about twice as tall as they are wide, the rows are halved so the shape is not stretched. Use the invert option for light text on a dark background.',
    steps: [
      'Choose a picture, ideally one with strong contrast.',
      'Set the width in characters, from 10 to 150, and tick invert for a dark page.',
      'Copy the text, or download it as a text file.',
    ],
    faq: [
      [
        'Which characters are used?',
        'Ten characters ordered from dense to light: at sign, percent, hash, asterisk, plus, equals, hyphen, colon, full stop and a space. Dark areas get the dense ones when the picture is shown dark on light.',
      ],
      [
        'Why does my art look squashed or stretched?',
        'It depends on the font where you paste it. The tool assumes characters are twice as tall as wide, which holds for most monospace fonts. Use a monospace font and the shape will be right.',
      ],
      [
        'When should I tick invert?',
        'Tick it when you will show the text light on a dark background, such as a terminal. Without it, dark parts of the picture use the densest characters, which suits black text on white paper.',
      ],
      [
        'What width works best?',
        'Sixty to a hundred characters keeps a face or logo recognisable and still fits most screens. Wider gives more detail but wraps in narrow windows, so paste it where lines can stay long.',
      ],
      [
        'What happens to transparent areas?',
        'They are treated as white, the way the picture would look on a white page, so they come out as spaces unless you tick invert, when they become the densest characters.',
      ],
    ],
    fields: [
      f.file('file', 'Picture', { accept: 'image/*', pixels: true }),
      f.num('w', 'Width (characters)', 60, { min: 10, max: 150, step: 1 }),
      f.check('inv', 'Invert (light text on a dark background)', false),
    ],
    run: (v) => {
      if (!v.file) return [msg('info', NO_PICTURE)];
      const px = decodePixels(v.file);
      if (!px) return [msg('error', UNREADABLE)];
      const w = /^\d+$/.test(v.w) ? Number(v.w) : Number.NaN;
      if (!(w >= 10 && w <= 150)) return [msg('error', 'Use a whole width from 10 to 150 characters.')];
      const rows = Math.max(1, Math.round((w * px.height) / px.width / 2));
      const ramp = '@%#*+=-:. ';
      const invert = v.inv === 'true';
      const lines: string[] = [];
      for (let r = 0; r < rows; r++) {
        let line = '';
        const y0 = Math.floor((r * px.height) / rows);
        const y1 = Math.min(px.height, Math.max(y0 + 1, Math.floor(((r + 1) * px.height) / rows)));
        for (let c = 0; c < w; c++) {
          const x0 = Math.floor((c * px.width) / w);
          const x1 = Math.min(px.width, Math.max(x0 + 1, Math.floor(((c + 1) * px.width) / w)));
          let sum = 0;
          let n = 0;
          for (let y = y0; y < y1; y++)
            for (let x = x0; x < x1; x++) {
              const k = flat(px, (y * px.width + x) * 4);
              sum += lumaOf(k[0], k[1], k[2]);
              n++;
            }
          const luma = n ? Math.floor(sum / n) : 255;
          const idx = Math.min(ramp.length - 1, Math.floor((luma * ramp.length) / 256));
          line += ramp[invert ? ramp.length - 1 - idx : idx];
        }
        lines.push(line);
      }
      return [
        {
          kind: 'text',
          label: 'ASCII art',
          value: lines.join('\n'),
          copy: true,
          mono: true,
          rows: Math.min(40, rows),
          download: { name: 'ascii-art.txt', type: 'text/plain' },
        },
        stats(['Size', `${w} characters by ${rows} lines`]),
      ];
    },
    checks: [
      { values: { file: pixelValue(4, 4, solid(0, 0, 0)), w: '10' }, includes: ['@@@@@@@@@@', 'Size: 10 characters by 5 lines'] },
      { values: { file: LEFT_BLACK, w: '10' }, includes: ['@@@@@     ', 'Size: 10 characters by 5 lines'] },
      { values: { file: LEFT_BLACK, w: '10', inv: 'true' }, includes: ['     @@@@@'] },
      { values: { file: pixelValue(2, 2, solid(1, 2, 3, 0)), w: '10' }, includes: ['Size: 10 characters by 5 lines'] },
      { values: { file: pixelValue(4, 4, solid(0, 0, 0)), w: '5' }, includes: ['10 to 150'] },
      { includes: ['Choose a picture to begin'] },
    ],
    related: ['ascii-table', 'average-image-color', 'image-brightness-checker'],
  }),
];
