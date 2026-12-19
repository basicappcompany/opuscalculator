import { DESIGN_U } from './batch-thirtyseven';
import { DESIGN_T } from './batch-thirtysix';
import { DESIGN_S } from './batch-thirtyfour';
import { DESIGN_R } from './batch-nineteen';
import { DESIGN_Q } from './batch-eighteen';
import { DESIGN_P } from './batch-seventeen';
import { DESIGN_O } from './batch-sixteen';
import { DESIGN_N } from './batch-fifteen';
import { DESIGN_M } from './batch-fourteen';
import { DESIGN_L } from './batch-thirteen';
import { DESIGN_K } from './batch-twelve';
import { DESIGN_J } from './batch-eleven';
import { DESIGN_I } from './batch-ten';
import { DESIGN_H } from './batch-nine';
import { DESIGN_G } from './batch-eight';
import { DESIGN_F } from './batch-seven';
import { DESIGN_E } from './batch-six';
import { DESIGN_D } from './batch-five';
import { DESIGN_C } from './batch-four';
import { DESIGN_B } from './batch-two';
import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('design');
const css = (value: string): Block => text(value, { label: 'CSS', mono: true, rows: 3 });
const num = (raw: string, def: number): number => (Number.isFinite(Number(raw)) && raw.trim() !== '' ? Number(raw) : def);

const parseHex = (s: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
const toHex = (c: number[]): string =>
  `#${c
    .map((x) =>
      Math.round(x + 1e-9)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
const lum = (c: number[]): number => {
  const [r, g, b] = c.map((x) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
function hslOf(c: number[]): [number, number, number] {
  const [r, g, b] = c.map((x) => x / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function rgbOf(h: number, s: number, l: number): number[] {
  const a = s * Math.min(l, 1 - l);
  const k = (n: number): number => l - a * Math.max(-1, Math.min(((n + h / 30) % 12) - 3, 9 - ((n + h / 30) % 12), 1));
  return [k(0), k(8), k(4)].map((x) => x * 255);
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const trim = (n: number, d = 4): string => String(Number(n.toFixed(d)));

export const DESIGN: ReturnType<typeof T>[] = [
  T({
    slug: 'contrast-checker',
    name: 'Color Contrast Checker',
    title: 'Color Contrast Checker: WCAG Ratio for Text and Background',
    desc: 'Check the contrast ratio between a text colour and a background and see whether it passes WCAG AA and AAA for normal and large text.',
    lead: 'Test two colours for readable contrast and see if they meet WCAG accessibility levels.',
    about:
      'The contrast ratio compares the relative luminance of the lighter and the darker colour and runs from 1:1 (no contrast) to 21:1 (black on white). The web accessibility guidelines ask for at least 4.5:1 for normal text and 3:1 for large text at level AA, and 7:1 and 4.5:1 at level AAA. A live preview shows how the pair reads.',
    steps: ['Enter the text colour and the background colour.', 'Read the ratio and the pass or fail results.', 'Adjust a colour until it passes.'],
    faq: [
      [
        'What contrast ratio do I need?',
        'For level AA, 4.5:1 for normal text and 3:1 for large text and user interface parts. Level AAA asks for 7:1 and 4.5:1.',
      ],
      ['What counts as large text?', 'At least 24 CSS pixels, or 18.66 pixels if bold. Smaller text needs the higher ratio because it is harder to read.'],
      [
        'Does colour alone convey meaning?',
        'It should not. Contrast is one rule; information shown only by colour, such as red for errors, also needs an icon or text for colour-blind users.',
      ],
      [
        'How is the ratio calculated?',
        'As (L1 + 0.05) divided by (L2 + 0.05), where L is relative luminance and L1 is the lighter colour, following the WCAG definition.',
      ],
    ],
    fields: [f.color('fg', 'Text colour', '#767676'), f.color('bg', 'Background colour', '#ffffff')],
    run: (v) => {
      const a = parseHex(v.fg);
      const b = parseHex(v.bg);
      if (!a || !b) return [msg('error', 'Enter both colours as hex, for example #767676.')];
      const [hi, lo] = [Math.max(lum(a), lum(b)), Math.min(lum(a), lum(b))];
      const r = (hi + 0.05) / (lo + 0.05);
      const pf = (min: number): string => (r >= min ? 'Pass' : 'Fail');
      return [
        stats(['Contrast ratio', `${r.toFixed(2)}:1`]),
        {
          kind: 'table',
          head: ['Level', 'Normal text', 'Large text'],
          rows: [
            ['AA', pf(4.5), pf(3)],
            ['AAA', pf(7), pf(4.5)],
          ],
        },
        {
          kind: 'preview',
          css: `color:${toHex(a)};background:${toHex(b)};padding:1rem;border-radius:0.5rem`,
          label: 'Preview',
          text: 'The quick brown fox jumps over the lazy dog.',
        },
      ];
    },
    checks: [
      { includes: ['Contrast ratio: 4.54:1', 'AA\tPass\tPass', 'AAA\tFail\tPass'] },
      { values: { fg: '#000000' }, includes: ['Contrast ratio: 21.00:1', 'AAA\tPass\tPass'] },
      { values: { fg: 'red?' }, includes: ['Enter both colours'] },
    ],
    wave: 1,
    related: ['color-converter', 'random-color-generator', 'color-palette-generator'],
  }),
  T({
    slug: 'css-gradient-generator',
    name: 'CSS Gradient Generator',
    title: 'CSS Gradient Generator: Linear and Radial Gradients',
    desc: 'Build a CSS linear or radial gradient from two colours, with angle and a live preview, then copy the code. Free and private.',
    lead: 'Pick two colours and an angle, see the gradient, and copy the CSS.',
    about:
      'A CSS gradient is an image made by the browser that fades from one colour to another, so it needs no file and scales to any size. Choose linear, with an angle, or radial from the centre. The preview updates as you change the colours, and the line of CSS below it can be pasted straight into a stylesheet.',
    steps: ['Pick the two colours.', 'Choose the type and the angle.', 'Copy the CSS.'],
    faq: [
      [
        'What do the angles mean?',
        '0 degrees points up, 90 degrees points right and 180 degrees points down. The first colour starts at the opposite side and the second ends where the angle points.',
      ],
      [
        'Do gradients slow a page down?',
        'Hardly. The browser draws them directly, which is lighter than an image file, though very large animated gradients can cost some power on phones.',
      ],
      [
        'Can I add a third colour?',
        'Yes, by hand: put another colour and position in the list, for example linear-gradient(90deg, red 0%, gold 50%, blue 100%).',
      ],
      ['Which browsers support this?', 'All current browsers support linear-gradient and radial-gradient without prefixes, so the code works as written.'],
    ],
    fields: [
      f.color('c1', 'First colour', '#ff0080'),
      f.color('c2', 'Second colour', '#7928ca'),
      f.select('type', 'Type', 'linear', [
        ['linear', 'Linear'],
        ['radial', 'Radial'],
      ]),
      f.range('angle', 'Angle (degrees)', 90, 0, 360),
    ],
    run: (v) => {
      const g = v.type === 'radial' ? `radial-gradient(circle, ${v.c1}, ${v.c2})` : `linear-gradient(${Math.round(num(v.angle, 90))}deg, ${v.c1}, ${v.c2})`;
      return [{ kind: 'preview', css: `background:${g};height:8rem;border-radius:0.75rem`, label: 'Preview' }, css(`background: ${g};`)];
    },
    checks: [
      { includes: ['background: linear-gradient(90deg, #ff0080, #7928ca);'] },
      { values: { type: 'radial' }, includes: ['radial-gradient(circle, #ff0080, #7928ca)'] },
    ],
    related: ['box-shadow-generator', 'color-palette-generator'],
  }),
  T({
    slug: 'box-shadow-generator',
    name: 'CSS Box Shadow Generator',
    title: 'CSS Box Shadow Generator With Live Preview',
    desc: 'Design a CSS box shadow with offset, blur, spread, colour and opacity, preview it live and copy the code. Free, private and instant.',
    lead: 'Adjust a shadow with sliders, see it on a card and copy the box-shadow CSS.',
    about:
      'A box shadow is described by a horizontal and a vertical offset, a blur radius, a spread and a colour with opacity. Soft, low-opacity shadows with a larger blur look natural, while hard offset shadows give a sticker or retro feel. The inset option draws the shadow inside the box, as for pressed buttons.',
    steps: ['Move the sliders.', 'Check the preview.', 'Copy the CSS.'],
    faq: [
      [
        'What does spread do?',
        'It grows or shrinks the shadow before blurring. A positive value makes it bigger than the box; a negative one pulls it in, which is good for shadows only on one side.',
      ],
      [
        'How do I get a soft, modern shadow?',
        'Use a small vertical offset, a blur of 12 to 30 pixels and an opacity near 10 to 25 percent. Hard black shadows look heavy.',
      ],
      [
        'What is an inset shadow?',
        'A shadow drawn inside the edge of the element, which makes it look pressed in or recessed, as on inputs and active buttons.',
      ],
      [
        'Can I stack several shadows?',
        'Yes. Separate shadows with commas in the CSS. Layering a tight dark shadow with a wide soft one is a common way to add depth.',
      ],
    ],
    fields: [
      f.range('x', 'Horizontal offset (px)', 0, -50, 50),
      f.range('y', 'Vertical offset (px)', 4, -50, 50),
      f.range('blur', 'Blur (px)', 12, 0, 100),
      f.range('spread', 'Spread (px)', 0, -50, 50),
      f.color('color', 'Colour', '#000000'),
      f.range('opacity', 'Opacity (%)', 25, 0, 100),
      f.check('inset', 'Inset'),
    ],
    run: (v) => {
      const c = parseHex(v.color) ?? [0, 0, 0];
      const shadow = `${isOn(v.inset) ? 'inset ' : ''}${Math.round(num(v.x, 0))}px ${Math.round(num(v.y, 4))}px ${Math.round(num(v.blur, 12))}px ${Math.round(num(v.spread, 0))}px rgba(${c.join(', ')}, ${trim(num(v.opacity, 25) / 100, 2)})`;
      return [
        {
          kind: 'preview',
          css: `box-shadow:${shadow};background:#fff;color:#111;padding:2rem;border-radius:0.75rem;margin:1rem`,
          label: 'Preview',
          text: 'Card with shadow',
        },
        css(`box-shadow: ${shadow};`),
      ];
    },
    checks: [
      { includes: ['box-shadow: 0px 4px 12px 0px rgba(0, 0, 0, 0.25);'] },
      { values: { inset: 'true', x: '2', opacity: '50' }, includes: ['box-shadow: inset 2px 4px 12px 0px rgba(0, 0, 0, 0.5);'] },
    ],
    related: ['css-gradient-generator', 'border-radius-generator'],
  }),
  T({
    slug: 'border-radius-generator',
    name: 'CSS Border Radius Generator',
    title: 'CSS Border Radius Generator: Round Corners Visually',
    desc: 'Set each corner radius separately or all at once, preview the shape and copy the border-radius CSS. Free, private and instant.',
    lead: 'Round the corners of a box, all together or one at a time, and copy the CSS.',
    about:
      'The border-radius property rounds the corners of a box. One value rounds all four, and four values go clockwise from the top left. A radius of 50 percent on a square gives a circle, and a very large pixel value on a short box gives the pill shape used on buttons. The preview shows the shape as you change each corner.',
    steps: ['Set the corner values.', 'Check the shape.', 'Copy the CSS.'],
    faq: [
      [
        'In what order are the four values?',
        'Clockwise from the top left: top left, top right, bottom right, bottom left. With two values, the first is for the top left and bottom right.',
      ],
      ['How do I make a circle?', 'Use a square box and set the radius to 50 percent. On a rectangle the same value gives an ellipse.'],
      [
        'How do I make a pill button?',
        'Set a radius larger than half the height, such as 999 pixels. The browser limits it, so the ends become perfect half circles.',
      ],
      ['Pixels or percent?', 'Pixels give the same curve on any box size, while percent scales with the box. Use pixels for cards and percent for circles.'],
    ],
    fields: [
      f.range('tl', 'Top left (px)', 24, 0, 100),
      f.range('tr', 'Top right (px)', 24, 0, 100),
      f.range('br', 'Bottom right (px)', 24, 0, 100),
      f.range('bl', 'Bottom left (px)', 24, 0, 100),
    ],
    run: (v) => {
      const vals = [v.tl, v.tr, v.br, v.bl].map((x) => Math.round(num(x, 0)));
      const val = vals.every((x) => x === vals[0]) ? `${vals[0]}px` : vals.map((x) => `${x}px`).join(' ');
      return [
        { kind: 'preview', css: `border-radius:${val};background:#7c3aed;height:9rem;width:14rem;margin:1rem`, label: 'Preview' },
        css(`border-radius: ${val};`),
      ];
    },
    checks: [{ includes: ['border-radius: 24px;'] }, { values: { tl: '0', tr: '10', br: '20', bl: '30' }, includes: ['border-radius: 0px 10px 20px 30px;'] }],
    related: ['box-shadow-generator', 'css-gradient-generator'],
  }),
  T({
    slug: 'color-palette-generator',
    name: 'Color Palette Generator',
    title: 'Color Palette Generator: Shades, Tints and Harmonies',
    desc: 'Generate a colour palette from one base colour: shades, tints, complementary, analogous and triadic colours with hex codes. Free and private.',
    lead: 'Start from one colour and get matching shades, tints and harmony colours.',
    about:
      'Colour harmonies come from the colour wheel. The complement sits opposite the base, analogous colours sit beside it, and triadic colours are spaced a third of the wheel apart. The shades and tints keep the same hue and move the lightness down and up, which gives a dependable scale for buttons, backgrounds and borders.',
    steps: ['Enter a base colour.', 'Choose a harmony.', 'Copy the hex codes you like.'],
    faq: [
      [
        'What is a complementary colour?',
        'The colour exactly opposite on the wheel, 180 degrees away. It gives the strongest contrast, so it is good for accents and calls to action.',
      ],
      [
        'What are analogous colours?',
        'Neighbours on the wheel, 30 degrees either side. They sit together calmly, which suits backgrounds and gentle gradients.',
      ],
      [
        'What is the difference between a shade and a tint?',
        'A shade is the colour made darker and a tint is the colour made lighter. This tool keeps the hue and changes only the lightness.',
      ],
      ['Will the palette pass accessibility checks?', 'Not automatically. Test any text and background pair in the contrast checker before using it.'],
    ],
    fields: [
      f.color('base', 'Base colour', '#ff8000'),
      f.select('mode', 'Harmony', 'complementary', [
        ['complementary', 'Complementary'],
        ['analogous', 'Analogous'],
        ['triadic', 'Triadic'],
        ['scale', 'Shades and tints only'],
      ]),
    ],
    run: (v) => {
      const c = parseHex(v.base);
      if (!c) return [msg('error', 'Enter the base colour as hex, for example #ff8000.')];
      const [h, s, l] = hslOf(c);
      const at = (deg: number): string => toHex(rgbOf((h + deg + 360) % 360, s, l));
      const harmony =
        v.mode === 'analogous'
          ? [
              ['Analogous -30', at(-30)],
              ['Base', toHex(c)],
              ['Analogous +30', at(30)],
            ]
          : v.mode === 'triadic'
            ? [
                ['Base', toHex(c)],
                ['Triadic +120', at(120)],
                ['Triadic +240', at(240)],
              ]
            : v.mode === 'scale'
              ? []
              : [
                  ['Base', toHex(c)],
                  ['Complementary', at(180)],
                ];
      const scale = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 0.95].map((x): [string, string] => [`Lightness ${Math.round(x * 100)}%`, toHex(rgbOf(h, s, x))]);
      const rows = [...harmony, ...scale];
      return [
        ...rows.map(([label, hex]): Block => ({ kind: 'swatch', color: hex, label: `${label}: ${hex}` })),
        { kind: 'table', head: ['Colour', 'Hex'], rows },
      ];
    },
    checks: [
      { includes: ['Base\t#ff8000', 'Complementary\t#007fff', 'Lightness 55%\t'] },
      { values: { base: '#f00', mode: 'scale' }, includes: ['Lightness 10%\t'] },
      { values: { base: 'zzz' }, includes: ['Enter the base colour'] },
    ],
    related: ['contrast-checker', 'color-converter', 'random-color-generator'],
  }),
  T({
    slug: 'px-to-rem',
    name: 'PX to REM Converter',
    title: 'PX to REM Converter: Pixels to rem and em for CSS',
    desc: 'Convert pixels to rem and em and back with your own root font size, plus a reference table of common sizes. Free, private and instant.',
    lead: 'Convert pixels to rem or em, or back, using the root font size you choose.',
    about:
      'A rem is a multiple of the root font size, which browsers set to 16 pixels unless the visitor changes it. Sizing in rem lets text and layout follow that setting, which helps people who raise their default size. Enter a value in pixels or in rem and the other is worked out, with a table of common sizes beside it.',
    steps: ['Set the root font size, usually 16.', 'Enter a value in pixels or rem.', 'Copy the conversion.'],
    faq: [
      [
        'Why use rem instead of px?',
        'rem follows the font size the visitor chose in their browser, so people who need larger text get a layout that grows with it. Fixed pixels ignore the setting.',
      ],
      [
        'What is the difference between rem and em?',
        "rem is relative to the root element and stays constant. em is relative to the parent's font size and compounds when nested, which can surprise you.",
      ],
      [
        'Is the root always 16 pixels?',
        "By default, yes. Some sites set it to 62.5 percent to make 1rem equal 10px, but that overrides the visitor's own setting and is best avoided.",
      ],
      [
        'How is the conversion done?',
        'Divide pixels by the root size to get rem, or multiply rem by the root size to get pixels. 24px at a root of 16 is 1.5rem.',
      ],
    ],
    fields: [
      f.num('root', 'Root font size (px)', 16, { min: 1, step: 1 }),
      f.num('px', 'Pixels', 24),
      f.select('dir', 'Direction', 'pxToRem', [
        ['pxToRem', 'Pixels to rem'],
        ['remToPx', 'Rem to pixels'],
      ]),
    ],
    run: (v) => {
      const root = num(v.root, 16);
      const x = num(v.px, 0);
      if (root <= 0) return [msg('error', 'The root font size must be above zero.')];
      const res = v.dir === 'remToPx' ? `${trim(x * root)}px` : `${trim(x / root)}rem`;
      const table = [8, 10, 12, 14, 16, 18, 20, 24, 32, 48, 64].map((p) => [`${p}px`, `${trim(p / root)}rem`]);
      return [stats(['Result', res]), { kind: 'table', head: ['Pixels', 'rem'], rows: table }];
    },
    checks: [
      { includes: ['Result: 1.5rem', '16px\t1rem', '12px\t0.75rem'] },
      { values: { dir: 'remToPx', px: '2' }, includes: ['Result: 32px'] },
      { values: { root: '10', px: '15' }, includes: ['Result: 1.5rem'] },
    ],
    related: ['css-clamp-generator', 'aspect-ratio-calculator'],
  }),
  T({
    slug: 'aspect-ratio-calculator',
    name: 'Aspect Ratio Calculator',
    title: 'Aspect Ratio Calculator: Find Ratio and Resize Keeping It',
    desc: 'Find the aspect ratio of a width and height, such as 16:9, and work out a new size that keeps the same ratio. Free and instant.',
    lead: 'Reduce a width and height to its ratio, and resize to a new width or height without distortion.',
    about:
      'The aspect ratio is the width divided by the height, written in lowest terms: 1920 by 1080 reduces to 16:9. To resize without stretching, give one new dimension and the other is calculated from the ratio. It is useful for video, screenshots, images, thumbnails and responsive embeds.',
    steps: ['Enter the original width and height.', 'Enter the new width or the new height.', 'Read the ratio and the matching size.'],
    faq: [
      [
        'How is the ratio worked out?',
        'Both numbers are divided by their greatest common divisor. 1920 and 1080 share a divisor of 120, which gives 16 and 9.',
      ],
      [
        'What are common ratios?',
        '16:9 for video and most screens, 4:3 for older screens and many photos, 1:1 for squares and avatars, and 9:16 for vertical video.',
      ],
      [
        'Why are results rounded?',
        'Pixels are whole numbers, so a calculated size is rounded to the nearest pixel. A very small error in the ratio may remain.',
      ],
      ['How do I use it in CSS?', 'Write aspect-ratio: 16 / 9; on a box, and the browser keeps that shape at any width. This works in all current browsers.'],
    ],
    fields: [
      f.num('w', 'Original width', 1920, { min: 1, step: 1 }),
      f.num('h', 'Original height', 1080, { min: 1, step: 1 }),
      f.num('nw', 'New width (optional)', 1280, { min: 0, step: 1 }),
      f.num('nh', 'New height (optional)', 0, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const w = Math.round(num(v.w, 0));
      const h = Math.round(num(v.h, 0));
      if (w < 1 || h < 1) return [msg('error', 'Enter a width and a height above zero.')];
      const d = gcd(w, h);
      const nw = num(v.nw, 0);
      const nh = num(v.nh, 0);
      const items: [string, string][] = [
        ['Aspect ratio', `${w / d}:${h / d}`],
        ['Decimal', trim(w / h)],
      ];
      if (nw > 0) items.push(['For a width of ' + trim(nw, 0), `${trim(nw, 0)} x ${Math.round((nw * h) / w)}`]);
      if (nh > 0) items.push(['For a height of ' + trim(nh, 0), `${Math.round((nh * w) / h)} x ${trim(nh, 0)}`]);
      return [stats(...items), css(`aspect-ratio: ${w / d} / ${h / d};`)];
    },
    checks: [
      { includes: ['Aspect ratio: 16:9', 'Decimal: 1.7778', 'For a width of 1280: 1280 x 720', 'aspect-ratio: 16 / 9;'] },
      { values: { nw: '0', nh: '500', w: '800', h: '600' }, includes: ['Aspect ratio: 4:3', 'For a height of 500: 667 x 500'] },
    ],
    related: ['px-to-rem', 'css-clamp-generator'],
  }),
  T({
    slug: 'css-clamp-generator',
    name: 'CSS Clamp Generator',
    title: 'CSS Clamp Generator: Fluid Font Sizes and Spacing',
    desc: 'Generate a CSS clamp() value that scales a font size or spacing smoothly between two viewport widths. Free, private and instant.',
    lead: 'Make a size that grows smoothly between a minimum and a maximum as the screen gets wider.',
    about:
      'The clamp function takes a minimum, a preferred value and a maximum. For fluid type the preferred value is a straight line through two points: the smallest size at the narrowest screen and the largest at the widest. The tool works out that line, written in rem plus a viewport width unit, so text scales without a media query.',
    steps: ['Enter the smallest and largest size in pixels.', 'Enter the two viewport widths they apply at.', 'Copy the clamp() value.'],
    faq: [
      [
        'Why use clamp for font sizes?',
        'One line replaces several media queries. The size grows evenly with the screen and stops at the limits, so it is never too small or too large.',
      ],
      [
        'Why are rem units used in the output?',
        "Using rem for the minimum, maximum and the base of the line keeps the text responsive to the visitor's own font size setting, which helps accessibility.",
      ],
      [
        'What viewport widths should I choose?',
        'Commonly 320 pixels for a small phone and 1280 or 1440 pixels for a desktop. Match them to the range where your layout actually changes.',
      ],
      ['Does it work for spacing?', 'Yes. The same value works for padding, margin and gap, which makes spacing scale with the screen as well.'],
    ],
    fields: [
      f.num('min', 'Minimum size (px)', 16, { min: 1, step: 1 }),
      f.num('max', 'Maximum size (px)', 24, { min: 1, step: 1 }),
      f.num('vmin', 'Narrowest screen (px)', 320, { min: 1, step: 1 }),
      f.num('vmax', 'Widest screen (px)', 1280, { min: 2, step: 1 }),
    ],
    run: (v) => {
      const [mn, mx, a, b] = [num(v.min, 16), num(v.max, 24), num(v.vmin, 320), num(v.vmax, 1280)];
      if (b <= a || mx < mn) return [msg('error', 'The widest screen must be larger than the narrowest, and the maximum size not below the minimum.')];
      const slope = (mx - mn) / (b - a);
      const base = mn - slope * a;
      const val = `clamp(${trim(mn / 16)}rem, ${trim(base / 16)}rem + ${trim(slope * 100)}vw, ${trim(mx / 16)}rem)`;
      return [css(`font-size: ${val};`), stats(['Slope', `${trim(slope * 100)}vw`], ['Base', `${trim(base / 16)}rem`])];
    },
    checks: [
      { includes: ['font-size: clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem);'] },
      { values: { vmax: '100' }, includes: ['The widest screen must be larger'] },
    ],
    related: ['px-to-rem', 'aspect-ratio-calculator'],
  }),
];

export default [
  ...DESIGN,
  ...DESIGN_B,
  ...DESIGN_C,
  ...DESIGN_D,
  ...DESIGN_E,
  ...DESIGN_F,
  ...DESIGN_G,
  ...DESIGN_H,
  ...DESIGN_I,
  ...DESIGN_J,
  ...DESIGN_K,
  ...DESIGN_L,
  ...DESIGN_M,
  ...DESIGN_N,
  ...DESIGN_O,
  ...DESIGN_P,
  ...DESIGN_Q,
  ...DESIGN_R,
  ...DESIGN_S,
  ...DESIGN_T,
  ...DESIGN_U,
];
