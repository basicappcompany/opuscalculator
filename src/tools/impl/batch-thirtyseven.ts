import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const DESIGN = makeTool('design');

const css = (value: string, label = 'CSS'): Block => text(value, { label, mono: true, rows: 8 });
const num = (raw: string, def: number, lo: number, hi: number): number => {
  const n = raw.trim() !== '' && Number.isFinite(Number(raw)) ? Number(raw) : def;
  return Math.min(hi, Math.max(lo, n));
};
const whole = (raw: string, def: number, lo: number, hi: number): number => Math.round(num(raw, def, lo, hi));
/** A number as short text: 0.2 not 0.2000, 12 not 12.0. */
const short = (n: number): string => String(Math.round(n * 100) / 100);

const parseHex = (s: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
const toHex = (c: readonly number[]): string =>
  `#${c
    .map((x) =>
      Math.round(x + 1e-9)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
const luminance = (c: readonly number[]): number => {
  const [r, g, b] = c.map((x) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: readonly number[], b: readonly number[]): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** Mix a colour towards black (amount below 0) or towards white (amount above 0). */
const shade = (c: readonly number[], amount: number): number[] => c.map((x) => (amount < 0 ? x * (1 + amount) : x + (255 - x) * amount));

const FALLBACK_SERIF = new Set([
  'Playfair Display',
  'Libre Baskerville',
  'Spectral',
  'Fraunces',
  'Source Serif 4',
  'Lora',
  'IBM Plex Serif',
  'Merriweather',
  'Roboto Slab',
  'Bitter',
]);
const fallbackOf = (font: string): string => (FALLBACK_SERIF.has(font) ? 'serif' : font === 'JetBrains Mono' ? 'monospace' : 'sans-serif');

type Pair = { heading: string; body: string; why: string };
const MOODS: Record<string, { label: string; pairs: Pair[] }> = {
  modern: {
    label: 'Modern and clean',
    pairs: [
      { heading: 'Montserrat', body: 'Open Sans', why: 'A wide geometric heading over a neutral, very readable text face.' },
      { heading: 'Poppins', body: 'Inter', why: 'Round, friendly headings with a text face built for screens.' },
      { heading: 'Space Grotesk', body: 'Inter', why: 'A slightly quirky heading that Inter keeps calm in long text.' },
    ],
  },
  classic: {
    label: 'Classic and elegant',
    pairs: [
      { heading: 'Playfair Display', body: 'Source Sans 3', why: 'High-contrast serif headings with a plain sans for the paragraphs.' },
      { heading: 'Libre Baskerville', body: 'Lato', why: 'A traditional book serif softened by a warm, rounded sans.' },
      { heading: 'Spectral', body: 'Work Sans', why: 'A refined serif and a sturdy grotesque, good for essays and portfolios.' },
    ],
  },
  friendly: {
    label: 'Friendly and soft',
    pairs: [
      { heading: 'Nunito', body: 'Karla', why: 'Rounded terminals on both sides give an approachable, relaxed feel.' },
      { heading: 'Quicksand', body: 'Open Sans', why: 'A light, rounded heading over a text face that stays easy at small sizes.' },
      { heading: 'Rubik', body: 'Lato', why: 'Slightly rounded corners in the heading, calm proportions in the text.' },
    ],
  },
  editorial: {
    label: 'Editorial and readable',
    pairs: [
      { heading: 'Fraunces', body: 'Inter', why: 'An expressive soft serif for titles, with a neutral sans for the article.' },
      { heading: 'Source Serif 4', body: 'Source Sans 3', why: 'Two faces drawn as a family, so the serif and sans match in weight and height.' },
      { heading: 'Lora', body: 'Inter', why: 'A calligraphic serif that suits long reading, with a modern interface sans.' },
    ],
  },
  technical: {
    label: 'Technical and precise',
    pairs: [
      { heading: 'JetBrains Mono', body: 'Inter', why: 'A monospaced heading signals code and tools, while Inter carries the text.' },
      { heading: 'IBM Plex Sans', body: 'IBM Plex Serif', why: 'A matched family with sans and serif voices for documentation.' },
      { heading: 'Space Grotesk', body: 'IBM Plex Sans', why: 'A geometric heading over a plain engineering-style text face.' },
    ],
  },
};
const familyParam = (font: string, weights: string): string => `family=${font.replace(/ /g, '+')}:wght@${weights}`;

export const DESIGN_U = [
  DESIGN({
    slug: 'glassmorphism-generator',
    name: 'Glassmorphism CSS Generator',
    title: 'Glassmorphism CSS Generator With Live Preview',
    desc: 'Make a frosted glass card: set the tint, opacity, blur, corners and border, then copy the CSS with backdrop-filter. Private and instant.',
    lead: 'Design a frosted glass panel and copy the CSS, including the backdrop-filter blur that makes it work.',
    about:
      'Glassmorphism is a look where a panel is semi-transparent and blurs whatever sits behind it, like frosted glass. It needs three things: a translucent background colour, the backdrop-filter property for the blur, and a thin light border that catches the edge. It only reads well over a colourful picture or gradient, because a plain background has nothing to blur. The preview here shows the tint and border over a gradient. The blur itself appears once the CSS sits on top of real content in your page.',
    steps: [
      'Pick the tint colour and how opaque it is.',
      'Set the blur, the corner radius and the border strength.',
      'Copy the CSS onto an element that sits over an image or gradient.',
    ],
    faq: [
      [
        'Why does my glass card look flat?',
        'Backdrop blur only shows when something colourful sits behind the card. Put it over a photo or a gradient and keep the tint opacity low, around 10 to 30 percent.',
      ],
      [
        'Do I need the -webkit- line as well?',
        'Older Safari versions only understood backdrop-filter with the -webkit- prefix. Keeping both lines costs nothing and covers those browsers as well as current ones.',
      ],
      [
        'Is backdrop-filter slow?',
        'It can be on large areas or many stacked panels, because the browser blurs the pixels behind them on every frame. Use it on a few small panels and avoid animating the blur radius.',
      ],
      [
        'Is text on glass readable?',
        'Low-opacity glass can cut contrast, since the text sits over a changing picture. Test the darkest and lightest parts behind it in a contrast checker, or raise the tint opacity.',
      ],
    ],
    fields: [
      f.color('tint', 'Tint colour', '#ffffff'),
      f.range('opacity', 'Tint opacity (%)', 20, 0, 100),
      f.range('blur', 'Blur (px)', 12, 0, 40),
      f.range('radius', 'Corner radius (px)', 16, 0, 60),
      f.range('border', 'Border opacity (%)', 30, 0, 100),
    ],
    run: (v) => {
      const c = parseHex(v.tint) ?? [255, 255, 255];
      const tint = `${c.join(', ')}`;
      const a = short(whole(v.opacity, 20, 0, 100) / 100);
      const b = whole(v.blur, 12, 0, 40);
      const r = whole(v.radius, 16, 0, 60);
      const bo = short(whole(v.border, 30, 0, 100) / 100);
      const code = [
        `background: rgba(${tint}, ${a});`,
        `border-radius: ${r}px;`,
        'box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);',
        `backdrop-filter: blur(${b}px);`,
        `-webkit-backdrop-filter: blur(${b}px);`,
        `border: 1px solid rgba(${tint}, ${bo});`,
      ].join('\n');
      return [
        {
          kind: 'preview',
          css: `background:linear-gradient(rgba(${tint}, ${a}), rgba(${tint}, ${a})), linear-gradient(135deg, #f093fb, #f5576c);border:1px solid rgba(${tint}, ${bo});border-radius:${r}px;color:#111;padding:2rem;margin:1rem`,
          label: 'Preview (tint and border; the blur shows over live content)',
          text: 'Frosted glass',
        },
        css(code),
      ];
    },
    checks: [
      { includes: ['background: rgba(255, 255, 255, 0.2);', 'backdrop-filter: blur(12px);', 'border: 1px solid rgba(255, 255, 255, 0.3);'] },
      {
        values: { tint: '#000000', opacity: '45', blur: '8', radius: '0', border: '10' },
        includes: ['background: rgba(0, 0, 0, 0.45);', '-webkit-backdrop-filter: blur(8px);', 'border-radius: 0px;'],
      },
    ],
    related: ['box-shadow-generator', 'css-gradient-generator', 'contrast-checker'],
  }),
  DESIGN({
    slug: 'neumorphism-generator',
    name: 'Neumorphism CSS Generator',
    title: 'Neumorphism CSS Generator: Soft UI Shadows',
    desc: 'Create soft, extruded or pressed-in neumorphic boxes from one base colour. Matching light and dark shadows are worked out for you, ready to copy.',
    lead: 'Pick one base colour and get the paired light and dark shadows that make a box look raised or pressed in.',
    about:
      'Neumorphism, or soft UI, makes an element look moulded out of the page it sits on. The box uses the same colour as its background and gets two shadows: a lighter one toward the top left and a darker one toward the bottom right. This tool mixes your base colour toward white and toward black to find those two shades, so they always belong to your colour. Set the shape to pressed to flip both shadows inside the box.',
    steps: [
      'Choose the base colour, which must match the page behind the box.',
      'Set the distance, blur and intensity, and choose raised or pressed.',
      'Copy the CSS.',
    ],
    faq: [
      [
        'Why must the box match the background colour?',
        'The effect depends on the box being the same colour as the surface. Light and dark shadows then read as a raised edge. A different colour makes it look like an ordinary card.',
      ],
      [
        'What does intensity change?',
        'It sets how far the two shadow colours move from the base, toward white and toward black. Higher values give a stronger relief, and lower values a subtler one that is easier on the eyes.',
      ],
      [
        'Is neumorphism accessible?',
        'Often not. Edges rely on low-contrast shadows, so buttons can be hard to see for people with low vision. Add a clear label, a visible focus ring and a text colour that passes contrast.',
      ],
      [
        'What is the pressed shape?',
        'It adds the inset keyword to both shadows, so the box looks sunk into the surface. It is often used for the active state of a button or for text fields.',
      ],
    ],
    fields: [
      f.color('base', 'Base colour', '#e0e0e0'),
      f.select('shape', 'Shape', 'raised', [
        ['raised', 'Raised'],
        ['pressed', 'Pressed in'],
      ]),
      f.range('distance', 'Distance (px)', 12, 1, 40),
      f.range('blur', 'Blur (px)', 24, 0, 80),
      f.range('intensity', 'Intensity (%)', 15, 1, 40),
      f.range('radius', 'Corner radius (px)', 24, 0, 80),
    ],
    run: (v) => {
      const base = parseHex(v.base) ?? [224, 224, 224];
      const k = whole(v.intensity, 15, 1, 40) / 100;
      const dark = toHex(shade(base, -k));
      const light = toHex(shade(base, k));
      const d = whole(v.distance, 12, 1, 40);
      const b = whole(v.blur, 24, 0, 80);
      const r = whole(v.radius, 24, 0, 80);
      const inset = v.shape === 'pressed' ? 'inset ' : '';
      const shadow = `${inset}${d}px ${d}px ${b}px ${dark}, ${inset}-${d}px -${d}px ${b}px ${light}`;
      return [
        {
          kind: 'preview',
          css: `background:${toHex(base)};border-radius:${r}px;box-shadow:${shadow};height:9rem;width:14rem;margin:1rem;color:#444`,
          label: 'Preview',
          text: 'Soft UI',
        },
        css(`background: ${toHex(base)};\nborder-radius: ${r}px;\nbox-shadow: ${shadow};`),
        stats(['Dark shadow', dark], ['Light shadow', light]),
      ];
    },
    checks: [
      { includes: ['box-shadow: 12px 12px 24px #bebebe, -12px -12px 24px #e5e5e5;', 'Dark shadow: #bebebe', 'Light shadow: #e5e5e5'] },
      { values: { shape: 'pressed', distance: '5', blur: '10' }, includes: ['box-shadow: inset 5px 5px 10px #bebebe, inset -5px -5px 10px #e5e5e5;'] },
    ],
    related: ['box-shadow-generator', 'border-radius-generator', 'lighten-darken-color'],
  }),
  DESIGN({
    slug: 'neo-brutalism-generator',
    name: 'Neo-Brutalism CSS Generator',
    title: 'Neo-Brutalism CSS Generator: Hard Shadow Boxes',
    desc: 'Build a neo-brutalist box with a thick border, a flat colour and a hard offset shadow, then copy the CSS, including the pressed state.',
    lead: 'Make a bold box with a thick outline and a hard offset shadow, and copy the normal and pressed CSS.',
    about:
      'Neo-brutalist interfaces use flat, saturated colours, thick black outlines and shadows that are solid blocks with no blur. The shadow is the same ink colour as the border, pushed a few pixels down and right, so the box looks cut out of card. Buttons often move into their shadow when pressed, which this tool also writes for you. Corners are square or only slightly rounded.',
    steps: [
      'Choose the fill colour and the ink colour used for border and shadow.',
      'Set the border width, shadow offset and corner radius.',
      'Copy the CSS for the normal and the pressed state.',
    ],
    faq: [
      [
        'What makes a shadow brutalist?',
        'It has no blur at all. A blur of zero and equal horizontal and vertical offsets give a solid block that matches the border colour, which is what creates the cut-paper look.',
      ],
      [
        'How does the pressed state work?',
        'The shadow is removed and the box is moved by the same distance with a transform. It then sits exactly where its shadow was, which feels like pushing a physical key.',
      ],
      [
        'Which colours suit this style?',
        'Bright flat fills such as yellow, pink, mint and sky blue, always outlined in near-black. Keep the text black on light fills so it passes contrast easily.',
      ],
      [
        'Can I use it for buttons and cards?',
        'Yes. The same four properties work on anything with a box. For clickable items add a transition on transform and box-shadow so the press feels smooth.',
      ],
    ],
    fields: [
      f.color('fill', 'Fill colour', '#ffde59'),
      f.color('ink', 'Ink colour (border and shadow)', '#000000'),
      f.range('border', 'Border width (px)', 3, 0, 10),
      f.range('offset', 'Shadow offset (px)', 6, 0, 20),
      f.range('radius', 'Corner radius (px)', 0, 0, 40),
    ],
    run: (v) => {
      const fill = toHex(parseHex(v.fill) ?? [255, 222, 89]);
      const ink = toHex(parseHex(v.ink) ?? [0, 0, 0]);
      const bw = whole(v.border, 3, 0, 10);
      const o = whole(v.offset, 6, 0, 20);
      const r = whole(v.radius, 0, 0, 40);
      return [
        {
          kind: 'preview',
          css: `background:${fill};border:${bw}px solid ${ink};box-shadow:${o}px ${o}px 0 0 ${ink};border-radius:${r}px;color:${ink};height:8rem;width:14rem;margin:1rem`,
          label: 'Preview',
          text: 'Bold box',
        },
        css(`background: ${fill};\nborder: ${bw}px solid ${ink};\nbox-shadow: ${o}px ${o}px 0 0 ${ink};\nborder-radius: ${r}px;`),
        css(`box-shadow: 0 0 0 0 ${ink};\ntransform: translate(${o}px, ${o}px);`, 'Pressed state (:active)'),
      ];
    },
    checks: [
      { includes: ['background: #ffde59;', 'border: 3px solid #000000;', 'box-shadow: 6px 6px 0 0 #000000;', 'transform: translate(6px, 6px);'] },
      {
        values: { ink: '#1a1a2e', offset: '10', border: '4', radius: '8' },
        includes: ['border: 4px solid #1a1a2e;', 'box-shadow: 10px 10px 0 0 #1a1a2e;', 'border-radius: 8px;'],
      },
    ],
    related: ['box-shadow-generator', 'border-radius-generator', 'color-palette-generator'],
  }),
  DESIGN({
    slug: 'css-button-generator',
    name: 'CSS Button Generator',
    title: 'CSS Button Generator: Style, Hover and Focus Code',
    desc: 'Design a button with your colours, padding, corners and border, check its text contrast, and copy CSS with hover and keyboard focus styles included.',
    lead: 'Style a button, see the contrast of its label, and copy CSS that already includes hover and focus states.',
    about:
      'A usable button needs more than a colour. It needs enough contrast between label and fill, a hover state that shows it is clickable, and a visible focus outline for keyboard users. This tool writes all three. The hover colour is the fill darkened by 12 percent, and the focus rule draws an outline in the fill colour offset from the edge. The contrast figure follows the WCAG formula, where 4.5 to 1 is the usual minimum for normal text.',
    steps: [
      'Choose the fill and label colours.',
      'Set padding, font size, border and corners, and check the contrast figure.',
      'Copy the CSS and use it on a button or link.',
    ],
    faq: [
      [
        'What contrast does a button label need?',
        'WCAG asks for at least 4.5 to 1 for normal text and 3 to 1 for large text, which means 24 pixels or 19 pixels bold. The figure above the code is worked out from your two colours.',
      ],
      [
        'Why is there a focus-visible rule?',
        'People who use a keyboard need to see which control is selected. The focus-visible selector shows the outline for keyboard focus but usually not for mouse clicks, so it does not spoil the design.',
      ],
      [
        'How is the hover colour chosen?',
        'Every colour channel of the fill is multiplied by 0.88, which darkens it by 12 percent while keeping the hue. Light fills look best with a slightly stronger darkening, which you can change in the copied CSS.',
      ],
      [
        'Should I use a button or a link element?',
        'Use a button element for actions on the page, such as submitting a form, and a link for going to another page. The same CSS works on both, so pick by meaning, not by looks.',
      ],
    ],
    fields: [
      f.color('bg', 'Fill colour', '#7c3aed'),
      f.color('fg', 'Label colour', '#ffffff'),
      f.range('py', 'Vertical padding (px)', 12, 4, 32),
      f.range('px', 'Horizontal padding (px)', 24, 8, 64),
      f.range('size', 'Font size (px)', 16, 10, 28),
      f.range('radius', 'Corner radius (px)', 8, 0, 40),
      f.range('border', 'Border width (px)', 0, 0, 6),
      f.text('label', 'Preview label', 'Get started', { hint: 'Only shown in the preview, not in the CSS.' }),
    ],
    run: (v) => {
      const bg = parseHex(v.bg) ?? [124, 58, 237];
      const fg = parseHex(v.fg) ?? [255, 255, 255];
      const py = whole(v.py, 12, 4, 32);
      const px = whole(v.px, 24, 8, 64);
      const size = whole(v.size, 16, 10, 28);
      const r = whole(v.radius, 8, 0, 40);
      const bw = whole(v.border, 0, 0, 6);
      const hover = toHex(shade(bg, -0.12));
      const ratio = contrast(bg, fg);
      const border = bw > 0 ? `${bw}px solid ${hover}` : '0';
      const code = [
        '.button {',
        `  background: ${toHex(bg)};`,
        `  color: ${toHex(fg)};`,
        `  padding: ${py}px ${px}px;`,
        `  font-size: ${size}px;`,
        '  font-weight: 600;',
        `  border: ${border};`,
        `  border-radius: ${r}px;`,
        '  cursor: pointer;',
        '}',
        '.button:hover {',
        `  background: ${hover};`,
        '}',
        '.button:focus-visible {',
        `  outline: 3px solid ${toHex(bg)};`,
        '  outline-offset: 2px;',
        '}',
      ].join('\n');
      const grade = ratio >= 4.5 ? 'passes AA for normal text' : ratio >= 3 ? 'passes only for large text' : 'fails WCAG AA';
      return [
        {
          kind: 'preview',
          css: `background:${toHex(bg)};color:${toHex(fg)};padding:${py}px ${px}px;font-size:${size}px;font-weight:600;border:${bw > 0 ? `${bw}px solid ${hover}` : '0'};border-radius:${r}px`,
          label: 'Preview',
          text: v.label.trim() || 'Button',
        },
        stats(['Contrast', `${ratio.toFixed(2)}:1`], ['Hover colour', hover]),
        msg(ratio >= 4.5 ? 'ok' : 'error', `The label contrast ${grade}.`),
        css(code),
      ];
    },
    checks: [
      { includes: ['background: #7c3aed;', 'padding: 12px 24px;', '.button:hover {\n  background: #6d33d1;', 'outline: 3px solid #7c3aed;'] },
      { values: { bg: '#ffffff', fg: '#000000' }, includes: ['Contrast: 21.00:1', 'passes AA for normal text'] },
      { values: { bg: '#ffff00', fg: '#ffffff' }, includes: ['fails WCAG AA'] },
    ],
    related: ['contrast-checker', 'border-radius-generator', 'box-shadow-generator', 'css-transition-generator'],
  }),
  DESIGN({
    slug: 'font-pairing-finder',
    name: 'Font Pairing Finder',
    title: 'Font Pairing Finder: Google Fonts Heading and Body Pairs',
    desc: 'Choose a mood and get tested Google Fonts heading and body pairs, each with the CSS font stacks and the link tag to load them. No account needed.',
    lead: 'Pick the mood of your site and get Google Fonts pairs with the CSS and the link tag ready to paste.',
    about:
      'Two typefaces are usually enough for a site: one for headings and one for body text. A pair works when the faces differ clearly in style but share proportions, such as x-height and width. This finder holds fifteen pairs sorted into five moods, all from Google Fonts. For the pair you choose it writes the font-family lines with a safe fallback and the single link tag that loads both families, bold for the heading and regular plus bold for the text.',
    steps: [
      'Choose the mood that fits your site.',
      'Pick one of the three pairs for that mood from the table.',
      'Copy the link tag into your page head and the CSS into your stylesheet.',
    ],
    faq: [
      [
        'How many fonts should a site use?',
        'Two is the usual limit: one for headings and one for text. Every extra family and weight adds a download, which slows the first view of the page, so add a third only for a clear reason.',
      ],
      [
        'What makes two fonts pair well?',
        'Contrast in style with agreement in proportions. A serif heading with a sans body works because the shapes differ, while similar x-heights keep the lines of text looking even.',
      ],
      [
        'Why does the CSS include a fallback family?',
        'Until the web font arrives, or if it fails to load, the browser shows the generic serif, sans-serif or monospace family instead. A matching fallback keeps the layout from jumping.',
      ],
      [
        'Do these fonts cost anything to use?',
        'No. Every family listed is in Google Fonts under an open licence that allows use on websites. Check the licence page of a font if you plan to embed it in a product or print.',
      ],
    ],
    fields: [
      f.select(
        'mood',
        'Mood',
        'modern',
        Object.entries(MOODS).map(([k, m]) => [k, m.label] as const),
      ),
      f.select('pick', 'Pair to use', '1', [
        ['1', 'Pair 1'],
        ['2', 'Pair 2'],
        ['3', 'Pair 3'],
      ]),
    ],
    run: (v) => {
      const mood = MOODS[v.mood] ?? MOODS.modern;
      const idx = Math.min(mood.pairs.length, Math.max(1, whole(v.pick, 1, 1, 3))) - 1;
      const p = mood.pairs[idx];
      const href = `https://fonts.googleapis.com/css2?${familyParam(p.heading, '700')}&${familyParam(p.body, '400;700')}&display=swap`;
      const code = [
        'h1, h2, h3 {',
        `  font-family: '${p.heading}', ${fallbackOf(p.heading)};`,
        '  font-weight: 700;',
        '}',
        'body {',
        `  font-family: '${p.body}', ${fallbackOf(p.body)};`,
        '}',
      ].join('\n');
      return [
        {
          kind: 'table',
          head: ['Pair', 'Heading font', 'Body font', 'Why it works'],
          rows: mood.pairs.map((x, i) => [String(i + 1), x.heading, x.body, x.why]),
          caption: mood.label,
        },
        text(
          `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="${href}" rel="stylesheet">`,
          {
            label: `HTML for pair ${idx + 1}: ${p.heading} and ${p.body}`,
            mono: true,
            rows: 4,
          },
        ),
        css(code),
      ];
    },
    checks: [
      {
        includes: [
          "font-family: 'Montserrat', sans-serif;",
          "font-family: 'Open Sans', sans-serif;",
          'family=Montserrat:wght@700&family=Open+Sans:wght@400;700&display=swap',
        ],
      },
      {
        values: { mood: 'classic', pick: '2' },
        includes: ["font-family: 'Libre Baskerville', serif;", 'family=Libre+Baskerville:wght@700&family=Lato:wght@400;700'],
      },
      { values: { mood: 'technical', pick: '1' }, includes: ["font-family: 'JetBrains Mono', monospace;"] },
    ],
    related: ['type-scale-generator', 'css-clamp-generator', 'contrast-checker'],
  }),
];
