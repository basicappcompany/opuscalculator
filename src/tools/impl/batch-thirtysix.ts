import { D } from '../../lib/decimal';
import { decodePixels, type Pixels } from '../file-value';
import { pixelValue } from '../file-samples';
import * as op from '../image-ops';
import { f, msg, stats } from '../engine';
import type { Block, ToolField, Values } from '../types';
import { makeTool } from './tool-helper';

const DESIGN = makeTool('design');

const NO_PICTURE = 'Choose a picture to begin. It is read on your device and nothing is uploaded.';
const hex2 = (n: number): string => n.toString(16).padStart(2, '0').toUpperCase();

/** One pixel as text: a hex code, "transparent", or a hex code with its opacity. */
function describe(p: Pixels, x: number, y: number): string {
  const i = (y * p.width + x) * 4;
  const hex = `#${hex2(p.data[i])}${hex2(p.data[i + 1])}${hex2(p.data[i + 2])}`;
  const a = p.data[i + 3];
  if (a === 255) return hex;
  if (a === 0) return 'transparent';
  return `${hex} at ${new D(a).div(255).times(100).toFixed(0)}% opacity`;
}

const wholeIn = (s: string, lo: number, hi: number): number | null => (/^-?\d+$/.test(s.trim()) && Number(s) >= lo && Number(s) <= hi ? Number(s) : null);
const range = (name: string, lo: number, hi: number): string => `Give ${name} as a whole number from ${lo} to ${hi}.`;

/** What a tool's controls came to: the values, or an error to show instead. */
type Params = { error?: string; [k: string]: number | string | boolean | undefined };

interface FilterSpec {
  slug: string;
  name: string;
  title: string;
  desc: string;
  lead: string;
  about: string;
  steps: string[];
  faq: [string, string][];
  /** The controls after the picture. */
  fields?: ToolField[];
  /** Read the controls, or say what is wrong with them. */
  read?: (v: Values) => Params;
  apply: (p: Pixels, params: Params) => Pixels;
  checks: { values?: Values; includes: string[] }[];
  related: string[];
}

/** A tool that takes a picture, changes its pixels and gives the result back as a picture you can save. */
function filter(o: FilterSpec) {
  return DESIGN({
    slug: o.slug,
    name: o.name,
    title: o.title,
    desc: o.desc,
    lead: o.lead,
    about: o.about,
    steps: o.steps,
    faq: o.faq,
    fields: [f.file('file', 'Picture', { accept: 'image/*', pixels: true, pixelSide: 800 }), ...(o.fields ?? [])],
    run: (v) => {
      if (!v.file) return [msg('info', NO_PICTURE)];
      const px = decodePixels(v.file);
      if (!px) return [msg('error', 'That file has no picture this tool can read. Choose a PNG, JPEG, WebP or GIF.')];
      const params = o.read ? o.read(v) : {};
      if (params.error) return [msg('error', params.error)];
      const out = o.apply(px, params);
      const blocks: Block[] = [
        {
          kind: 'pixels',
          width: out.width,
          height: out.height,
          data: out.data,
          alt: `${o.name} result, ${out.width} by ${out.height} pixels`,
          download: { name: `${o.slug}.png` },
        },
        stats(
          ['Size', `${out.width} by ${out.height} pixels`],
          ['Top-left pixel', describe(out, 0, 0)],
          ['Center pixel', describe(out, Math.floor(out.width / 2), Math.floor(out.height / 2))],
        ),
      ];
      return blocks;
    },
    checks: [...o.checks, { includes: ['Choose a picture to begin'] }],
    related: o.related,
  });
}

const flat = (w: number, h: number, r: number, g: number, b: number, a = 255) => pixelValue(w, h, () => [r, g, b, a]);
const num = (name: string, label: string, def: number, min: number, max: number, step = 1): ToolField => f.num(name, label, def, { min, max, step });

export const DESIGN_T = [
  filter({
    slug: 'grayscale-image',
    name: 'Grayscale Image Converter',
    title: 'Grayscale Image Converter: Black and White Photo Online',
    desc: 'Turn a color picture into grayscale with a choice of weighting, and mix back as much color as you like. Save the result as a PNG. Done on your device.',
    lead: 'Choose a picture, pick how the grey is worked out, and save the black and white version.',
    about:
      'A grayscale picture keeps the brightness of every pixel and drops the color. The weighting matters: green looks brighter to the eye than blue, so a good conversion counts green most. Choose the Rec. 709 weighting used by most editors, the older Rec. 601 one, or a plain average, and use the amount slider to blend part of the original color back in for a muted look.',
    steps: [
      'Choose a picture from your device.',
      'Pick the weighting, and set the amount from 0 (original) to 100 (fully grey).',
      'Check the preview and press Download PNG.',
    ],
    faq: [
      [
        'Which weighting should I choose?',
        'Rec. 709 suits modern screens and is the default. Rec. 601 is the older television formula and gives a slightly different grey for blues and reds. The plain average treats all three colors alike and looks flatter.',
      ],
      [
        'Why does a fully saturated blue come out so dark?',
        'Our eyes see blue as much dimmer than green, so every proper grey conversion gives blue a small weight. A pure blue pixel becomes a dark grey, which matches how bright it looks.',
      ],
      [
        'What does the amount slider do?',
        'At 100 every pixel is fully grey, at 0 the picture is unchanged, and in between each pixel moves that fraction of the way from its color to its grey. Fifty gives a faded, muted look.',
      ],
      [
        'Is the saved picture the same size as mine?',
        'Pictures wider or taller than 800 pixels are reduced to 800 along the long side first, so the result is a web-sized copy. Smaller pictures keep their exact size.',
      ],
    ],
    fields: [
      f.select('mode', 'Grey weighting', 'luma', [
        ['luma', 'Rec. 709 (modern screens)'],
        ['bt601', 'Rec. 601 (older television)'],
        ['average', 'Plain average of red, green, blue'],
      ]),
      num('amount', 'Amount (%)', 100, 0, 100),
    ],
    read: (v) => {
      const amount = wholeIn(v.amount, 0, 100);
      return amount === null ? { error: range('the amount', 0, 100) } : { mode: v.mode, amount };
    },
    apply: (p, a) => op.grayscale(p, a.mode as op.GrayMode, a.amount as number),
    checks: [
      { values: { file: flat(2, 2, 230, 40, 40) }, includes: ['Top-left pixel: #505050', 'Center pixel: #505050', 'Size: 2 by 2 pixels'] },
      { values: { file: flat(2, 2, 230, 40, 40), mode: 'average' }, includes: ['Top-left pixel: #676767'] },
      { values: { file: flat(2, 2, 230, 40, 40), mode: 'bt601' }, includes: ['Top-left pixel: #616161'] },
      { values: { file: flat(2, 2, 230, 40, 40), amount: '50' }, includes: ['Top-left pixel: #9B3C3C'] },
      { values: { file: flat(2, 2, 230, 40, 40), amount: '101' }, includes: ['from 0 to 100'] },
    ],
    related: ['sepia-filter', 'invert-image', 'threshold-image'],
  }),
  filter({
    slug: 'invert-image',
    name: 'Invert Image Colors',
    title: 'Invert Image Colors: Make a Photo Negative Online',
    desc: 'Flip every color of a picture to its opposite to make a photographic negative, and save it as a PNG. Transparency is kept. Runs on your device.',
    lead: 'Choose a picture and flip every color to its opposite, like a film negative.',
    about:
      'Inverting a picture replaces every color with its opposite on the color wheel: each red, green and blue value becomes 255 minus itself, so black turns white, white turns black and a bright orange turns a deep blue. It is the look of a film negative, and is handy for checking a design in reverse, making a dark-mode version of a black-on-white diagram, or producing an effect.',
    steps: ['Choose a picture from your device.', 'The inverted version appears at once.', 'Press Download PNG to save it.'],
    faq: [
      [
        'Does inverting twice give back the original?',
        'Yes, exactly. Each value becomes 255 minus itself, and doing that again returns the first value, so no detail is lost by inverting and then inverting again.',
      ],
      [
        'What happens to transparent parts?',
        'They stay transparent. Only the colors are flipped; the transparency of every pixel is kept as it was, so a logo on a clear background keeps its shape.',
      ],
      [
        'Can I use it to make a dark version of a diagram?',
        'For black lines on white it works well, giving white lines on black. Photos look strange when inverted, since skin and sky take unnatural colors, so use it on line art.',
      ],
      [
        'Will the saved file be large?',
        'It is a PNG of at most 800 pixels along the long side, so usually well under a megabyte for flat art and a little more for a detailed photograph.',
      ],
    ],
    apply: (p) => op.invert(p),
    checks: [
      { values: { file: flat(2, 2, 0, 100, 255) }, includes: ['Top-left pixel: #FF9B00', 'Center pixel: #FF9B00'] },
      { values: { file: flat(2, 2, 255, 255, 255) }, includes: ['Top-left pixel: #000000'] },
      { values: { file: flat(2, 2, 0, 100, 255, 0) }, includes: ['Top-left pixel: transparent'] },
    ],
    related: ['grayscale-image', 'sepia-filter', 'hue-shift-image'],
  }),
  filter({
    slug: 'sepia-filter',
    name: 'Sepia Filter',
    title: 'Sepia Filter: Give a Photo an Old Brown Tone Online',
    desc: 'Add a warm brown sepia tone to a picture, from a light touch to a full antique look, and save it as a PNG. All done on your device.',
    lead: 'Choose a picture and give it the warm brown tone of an old photograph, as strong as you like.',
    about:
      'Sepia toning was a darkroom process that turned black and white prints a warm brown and helped them last. The digital version recolors each pixel with a fixed mix of its red, green and blue so that greys become browns and the highlights turn cream. Set the amount to blend the effect with the original, from a faint warmth at 20 to the full antique look at 100.',
    steps: ['Choose a picture from your device.', 'Set the amount of sepia from 0 to 100.', 'Press Download PNG when you like the look.'],
    faq: [
      [
        'How does the amount change the look?',
        'At 100 the picture is fully sepia, and lower values blend it with the original colors. A value around 40 keeps some color and adds warmth, which suits modern photos.',
      ],
      [
        'Why do the brightest areas look cream and not white?',
        'The sepia mix gives blue a lower weight than red and green, so pure white comes out a little yellow. That slight cream in the highlights is part of the authentic look.',
      ],
      [
        'Will it work on a black and white photo?',
        'Yes, and that is where it looks best, since a neutral grey turns into an even brown. Colored photos keep some of their original character through the mix.',
      ],
      [
        'What size is the saved picture?',
        'Pictures larger than 800 pixels on the long side are reduced to that size first. Smaller ones are kept as they are, and the result is saved as a PNG.',
      ],
    ],
    fields: [num('amount', 'Amount (%)', 100, 0, 100)],
    read: (v) => {
      const amount = wholeIn(v.amount, 0, 100);
      return amount === null ? { error: range('the amount', 0, 100) } : { amount };
    },
    apply: (p, a) => op.sepia(p, a.amount as number),
    checks: [
      { values: { file: flat(2, 2, 100, 100, 100) }, includes: ['Top-left pixel: #87785E'] },
      { values: { file: flat(2, 2, 255, 255, 255) }, includes: ['Top-left pixel: #FFFFEF'] },
      { values: { file: flat(2, 2, 100, 100, 100), amount: '0' }, includes: ['Top-left pixel: #646464'] },
      { values: { file: flat(2, 2, 100, 100, 100), amount: '-5' }, includes: ['from 0 to 100'] },
    ],
    related: ['grayscale-image', 'hue-shift-image', 'vignette-effect'],
  }),
  filter({
    slug: 'threshold-image',
    name: 'Black and White Threshold',
    title: 'Threshold Image: Pure Black and White From a Picture',
    desc: 'Turn a picture into pure black and white with no greys, by choosing the brightness where dark turns black and light turns white. Saves a PNG.',
    lead: 'Choose a picture and set the brightness level that splits it into pure black and pure white.',
    about:
      'A threshold has no grey: every pixel brighter than the level you set becomes white and every other pixel becomes black. It is how a photo of a document or a drawing is cleaned into crisp line art, how a stencil or a laser-cutting outline is prepared, and how the brightest parts of a picture are picked out. Move the level up for more black and down for more white.',
    steps: [
      'Choose a picture of a drawing, a document or a high-contrast photo.',
      'Set the level from 0 to 255 and watch the preview change.',
      'Press Download PNG to save the black and white result.',
    ],
    faq: [
      [
        'What level should I start with?',
        'Start at 128, the middle of the scale. If the result is too black, lower the level; if the lines have broken up into white, raise it. Scanned pages often work around 150 to 190.',
      ],
      [
        'How is the brightness of a pixel decided?',
        'From its red, green and blue with the usual weighting that counts green most. A pixel whose brightness is at or above the level becomes white, and everything below becomes black.',
      ],
      [
        'Why do my shadows turn into black blobs?',
        'A single level cannot cope with uneven light: a shadow across a page falls below it and goes black. Photograph the page in even light, or crop out the shadow, for the cleanest result.',
      ],
      [
        'Can I make a transparent background from it?',
        'Not directly, since the result is solid black and white. It is a good first step for a stencil, which you can then clear to transparent in an editor that supports masks.',
      ],
    ],
    fields: [num('level', 'Level (0 to 255)', 128, 0, 255)],
    read: (v) => {
      const level = wholeIn(v.level, 0, 255);
      return level === null ? { error: range('the level', 0, 255) } : { level };
    },
    apply: (p, a) => op.threshold(p, a.level as number),
    checks: [
      {
        values: { file: pixelValue(2, 1, (x) => (x === 0 ? [100, 100, 100] : [200, 200, 200])) },
        includes: ['Top-left pixel: #000000', 'Center pixel: #FFFFFF'],
      },
      { values: { file: pixelValue(2, 1, (x) => (x === 0 ? [100, 100, 100] : [200, 200, 200])), level: '50' }, includes: ['Top-left pixel: #FFFFFF'] },
      { values: { file: flat(2, 2, 90, 90, 90), level: '256' }, includes: ['from 0 to 255'] },
    ],
    related: ['posterize-image', 'grayscale-image', 'edge-detection'],
  }),
  filter({
    slug: 'posterize-image',
    name: 'Posterize Image',
    title: 'Posterize Image: Cut a Picture Down to Fewer Colors',
    desc: 'Reduce the number of tones in each color channel for a flat, poster-print look, from 2 up to 16 levels, and save the result as a PNG on your device.',
    lead: 'Choose a picture and cut each color channel down to a few levels for a bold, flat poster look.',
    about:
      'Posterizing reduces the smooth range of 256 values in each of red, green and blue to just a few, so a gradient becomes distinct bands of flat color, like a screen print. With two levels each channel is either off or full, giving at most eight colors. With four levels the picture looks like a classic poster, and by sixteen it is hard to tell apart from the original.',
    steps: [
      'Choose a picture, ideally one with clear subjects.',
      'Set the levels per channel from 2 to 16. Fewer levels give a bolder effect.',
      'Press Download PNG to save it.',
    ],
    faq: [
      [
        'How many colors will the picture have?',
        'The number of levels cubed at most: 2 levels give up to 8 colors, 3 give up to 27, and 4 give up to 64. A picture seldom uses all of them, so the real count is usually lower.',
      ],
      [
        'Which number of levels looks best?',
        'Three or four levels suit most photos and give a screen-print feel. Two is stark and works for silhouettes and logos, while eight or more only softens the banding a little.',
      ],
      [
        'Where are the levels placed?',
        'They are spread evenly from 0 to 255, always including black and full brightness. With three levels the values are 0, 128 and 255, and each original value moves to the nearest.',
      ],
      [
        'Does it change transparency?',
        'No. Only the color channels are reduced, and the transparency of each pixel is kept as it was, so cut-out shapes keep their edges.',
      ],
    ],
    fields: [num('levels', 'Levels per channel (2 to 16)', 4, 2, 16)],
    read: (v) => {
      const levels = wholeIn(v.levels, 2, 16);
      return levels === null ? { error: range('the levels', 2, 16) } : { levels };
    },
    apply: (p, a) => op.posterize(p, a.levels as number),
    checks: [
      { values: { file: flat(2, 2, 10, 130, 250), levels: '2' }, includes: ['Top-left pixel: #00FFFF'] },
      { values: { file: flat(2, 2, 10, 130, 250), levels: '3' }, includes: ['Top-left pixel: #0080FF'] },
      { values: { file: flat(2, 2, 10, 130, 250), levels: '1' }, includes: ['from 2 to 16'] },
    ],
    related: ['threshold-image', 'grayscale-image', 'hue-shift-image'],
  }),
  filter({
    slug: 'hue-shift-image',
    name: 'Hue Shift Image',
    title: 'Hue Shift Image: Rotate the Colors of a Picture Online',
    desc: 'Rotate every hue of a picture around the color wheel by any angle, turning reds to greens or blues, and save the result as a PNG. Done on your device.',
    lead: 'Choose a picture and turn all its colors around the color wheel by an angle you pick.',
    about:
      'The hue of a color is its position on the color wheel, measured in degrees. Shifting the hue turns every color by the same angle while keeping brightness and the grey tones: red moves through yellow and green as you turn it forward, and a shift of 180 degrees swaps each color for roughly its opposite. It is a quick way to recolor a logo, change a car or a flower, or explore a palette.',
    steps: ['Choose a picture from your device.', 'Set the angle from -180 to 180 degrees.', 'Press Download PNG to save the recolored picture.'],
    faq: [
      [
        'What does a shift of 120 degrees do?',
        'It moves each color a third of the way around the wheel, so red becomes green, green becomes blue and blue becomes red. A shift of 240 degrees does the same in the other direction.',
      ],
      [
        'Why do greys and whites not change?',
        'They have no hue, only brightness, so turning the wheel does nothing to them. That is why a recolored object keeps its shading and a white background stays white.',
      ],
      [
        'Is this the same as the CSS hue-rotate filter?',
        'It uses the same matrix, so the result matches what a browser draws with the CSS filter of the same angle. The difference is that here you can save the recolored picture as a file.',
      ],
      [
        'Why does the brightness shift a little for some colors?',
        'The rotation is done on the red, green and blue values, which are not equally bright to the eye. Strong yellows and blues can look lighter or darker after a big shift.',
      ],
    ],
    fields: [num('deg', 'Angle (degrees, -180 to 180)', 90, -180, 180)],
    read: (v) => {
      const deg = wholeIn(v.deg, -180, 180);
      return deg === null ? { error: range('the angle', -180, 180) } : { deg };
    },
    apply: (p, a) => op.hueShift(p, a.deg as number),
    checks: [
      { values: { file: flat(2, 2, 255, 0, 0), deg: '0' }, includes: ['Top-left pixel: #FF0000'] },
      { values: { file: flat(2, 2, 255, 0, 0), deg: '180' }, includes: ['Top-left pixel: #006D6D'] },
      { values: { file: flat(2, 2, 90, 90, 90), deg: '123' }, includes: ['Top-left pixel: #5A5A5A'] },
      { values: { file: flat(2, 2, 90, 90, 90), deg: '181' }, includes: ['from -180 to 180'] },
    ],
    related: ['color-blindness-simulator', 'sepia-filter', 'invert-image'],
  }),
  filter({
    slug: 'gamma-correction',
    name: 'Gamma Correction',
    title: 'Gamma Correction: Lighten or Darken the Midtones Online',
    desc: 'Lighten or darken the middle tones of a picture with a gamma value, leaving pure black and pure white alone, and save the result as a PNG.',
    lead: 'Choose a picture and set a gamma to lift or deepen its middle tones without clipping the extremes.',
    about:
      'Gamma changes the middle of the brightness range while leaving black and white where they are, which makes it gentler than simply raising or lowering brightness. A gamma above 1 lightens a dark, underexposed picture and brings out shadow detail, and a gamma below 1 darkens a washed-out one and adds depth. Each pixel value goes through the curve 255 times the value over 255 to the power one over gamma.',
    steps: [
      'Choose a picture that is too dark or too pale.',
      'Set the gamma: above 1 lightens, below 1 darkens.',
      'Press Download PNG to save the corrected picture.',
    ],
    faq: [
      [
        'Which gamma value should I try first?',
        'For a dark photo try 1.5 or 1.8, and for a pale one try 0.7 or 0.6. Small steps work best, since the middle tones change quickly. A value of 1 leaves the picture as it is.',
      ],
      [
        'How is this different from the brightness control in an editor?',
        'Brightness adds the same amount everywhere and can push whites to pure white. Gamma bends the curve, so black and white stay put and only the tones between them move.',
      ],
      [
        'What are the limits?',
        'Gamma can be set from 0.2 to 5. Beyond about 3 either way the picture loses most of its tonal range, so extreme values suit effects more than corrections.',
      ],
      [
        'Does it work on each color separately?',
        'It applies the same curve to red, green and blue, so colors stay in balance. If one channel is off, which causes a color cast, you need a tool that adjusts channels apart.',
      ],
    ],
    fields: [num('g', 'Gamma (0.2 to 5)', 1.5, 0.2, 5, 0.1)],
    read: (v) => {
      const g = Number(v.g);
      return v.g.trim() !== '' && g >= 0.2 && g <= 5 ? { g } : { error: 'Give the gamma as a number from 0.2 to 5.' };
    },
    apply: (p, a) => op.gamma(p, a.g as number),
    checks: [
      { values: { file: flat(2, 2, 64, 64, 64), g: '2' }, includes: ['Top-left pixel: #808080'] },
      { values: { file: flat(2, 2, 64, 64, 64), g: '1' }, includes: ['Top-left pixel: #404040'] },
      { values: { file: flat(2, 2, 255, 0, 255), g: '3' }, includes: ['Top-left pixel: #FF00FF'] },
      { values: { file: flat(2, 2, 64, 64, 64), g: '6' }, includes: ['from 0.2 to 5'] },
    ],
    related: ['image-brightness-checker', 'threshold-image', 'vignette-effect'],
  }),
  filter({
    slug: 'blur-image',
    name: 'Blur Image',
    title: 'Blur Image: Soften or Hide Detail in a Picture Online',
    desc: 'Blur a picture by a radius from 1 to 20 pixels to soften it or hide detail, with clean edges around transparent areas. Saves a PNG on your device.',
    lead: 'Choose a picture and blur it by a radius you pick, to soften it or hide fine detail.',
    about:
      'Blurring replaces each pixel with the average of the pixels around it, which smooths out noise and hides small detail. It helps to soften a harsh photo, to make a background for text, or to hide a number plate or a face. The radius is how many pixels each way the average reaches, and the blur is applied three ways over so that it looks smooth. Clear areas are handled so no dark halo forms at the edge of a cut-out shape.',
    steps: [
      'Choose a picture from your device.',
      'Set the radius from 1 to 20 pixels. Larger means softer.',
      'Press Download PNG to save the blurred picture.',
    ],
    faq: [
      [
        'What radius hides a face or a number plate?',
        'The working copy is at most 800 pixels wide, so a radius of 15 to 20 smears a small detail beyond reading. Check the preview, because larger text and faces may still show their rough shape.',
      ],
      [
        'Is the blur safe for hiding private details?',
        'A strong blur is hard to undo, but not impossible for very light blurring of large text. For anything sensitive, cover it with a solid block instead, which cannot be reversed.',
      ],
      [
        'Why does the radius feel different on small and large pictures?',
        'It counts pixels, not a share of the picture. The same radius is gentle on an 800-pixel photo and heavy on a 100-pixel icon, so scale it to the size you chose.',
      ],
      [
        'What happens at the edges of the picture?',
        'The outermost pixel is repeated beyond the border so the edges do not fade to black or grey. Transparent areas are treated carefully, keeping the color of the visible part.',
      ],
    ],
    fields: [num('radius', 'Radius (pixels, 1 to 20)', 4, 1, 20)],
    read: (v) => {
      const radius = wholeIn(v.radius, 1, 20);
      return radius === null ? { error: range('the radius', 1, 20) } : { radius };
    },
    apply: (p, a) => op.blur(p, a.radius as number),
    checks: [
      { values: { file: flat(5, 5, 40, 80, 120), radius: '2' }, includes: ['Top-left pixel: #285078', 'Center pixel: #285078'] },
      { values: { file: flat(5, 5, 40, 80, 120), radius: '0' }, includes: ['from 1 to 20'] },
      { values: { file: pixelValue(2, 1, (x) => (x === 0 ? [200, 50, 50, 255] : [0, 0, 0, 0])), radius: '1' }, includes: ['Top-left pixel: #C83232 at'] },
    ],
    related: ['sharpen-image', 'vignette-effect', 'edge-detection'],
  }),
  filter({
    slug: 'sharpen-image',
    name: 'Sharpen Image',
    title: 'Sharpen Image: Make a Soft Photo Crisper Online',
    desc: 'Sharpen a soft picture with an unsharp mask: choose how strong and how wide, and save the crisper result as a PNG. Runs on your own device.',
    lead: 'Choose a picture and make its edges crisper with an unsharp mask, strong or subtle.',
    about:
      'Sharpening makes edges look crisper by exaggerating the difference between a pixel and its surroundings. This tool uses the classic unsharp mask: it blurs a copy of the picture, takes the difference from the original, and adds a chosen amount of that difference back. A small radius sharpens fine detail, a larger one gives more punch to bigger shapes, and too much of either produces bright halos around edges.',
    steps: [
      'Choose a slightly soft picture.',
      'Set the amount from 0 to 300 percent and the radius from 1 to 5 pixels.',
      'Press Download PNG to save the sharper copy.',
    ],
    faq: [
      [
        'What amount and radius are a good start?',
        'An amount of 100 with a radius of 1 or 2 suits most photos. Raise the amount for a very soft picture, and lower it if you see bright outlines along high-contrast edges.',
      ],
      [
        'Can sharpening rescue a blurry photo?',
        'It can make a mildly soft picture look better, but it cannot restore detail that was never captured. A badly out-of-focus or shaken photo just gains noise and halos.',
      ],
      [
        'Why do I see halos around objects?',
        'The effect pushes pixels next to an edge further apart in brightness, making a light line on the bright side and a dark one on the dark side. Reduce the amount or the radius to calm them.',
      ],
      [
        'Does it sharpen the colors too?',
        'It treats red, green and blue alike, so edges get crisper in every channel. Transparency is left untouched, which keeps cut-out shapes clean.',
      ],
    ],
    fields: [num('amount', 'Amount (%)', 100, 0, 300), num('radius', 'Radius (pixels, 1 to 5)', 1, 1, 5)],
    read: (v) => {
      const amount = wholeIn(v.amount, 0, 300);
      const radius = wholeIn(v.radius, 1, 5);
      return amount === null ? { error: range('the amount', 0, 300) } : radius === null ? { error: range('the radius', 1, 5) } : { amount, radius };
    },
    apply: (p, a) => op.sharpen(p, a.amount as number, a.radius as number),
    checks: [
      { values: { file: flat(4, 4, 90, 90, 90), amount: '150' }, includes: ['Top-left pixel: #5A5A5A', 'Size: 4 by 4 pixels'] },
      { values: { file: flat(4, 4, 90, 90, 90), radius: '6' }, includes: ['from 1 to 5'] },
      { values: { file: flat(4, 4, 90, 90, 90), amount: '301' }, includes: ['from 0 to 300'] },
    ],
    related: ['blur-image', 'edge-detection', 'emboss-image'],
  }),
  filter({
    slug: 'edge-detection',
    name: 'Edge Detection',
    title: 'Edge Detection: Find the Outlines in a Picture (Sobel)',
    desc: 'Find the edges in a picture with the Sobel operator and draw them as light lines on black, or dark lines on white, then save the PNG.',
    lead: 'Choose a picture and see only its edges, drawn as an outline, with the strength you choose.',
    about:
      'An edge is a place where the brightness changes quickly. This tool measures that change at every pixel with the Sobel operator, which compares the pixels on each side in both directions, and draws the result as a picture of outlines: bright lines on black by default, or dark lines on white for a pencil-sketch look. A higher strength makes weak edges stand out, and lowering it keeps only the sharpest.',
    steps: [
      'Choose a picture with clear shapes.',
      'Set the strength, and tick dark lines on white for a sketch look.',
      'Press Download PNG to save the outline.',
    ],
    faq: [
      [
        'What is the Sobel operator?',
        'It is a small calculation that compares the brightness on the left and right, and above and below, each pixel. The size of the difference tells how strong the edge is there, whatever its direction.',
      ],
      [
        'What strength should I use?',
        'A strength of 100 shows the main edges of a typical photo. Go up to 200 or 300 to bring out faint outlines in a low-contrast picture, and down to 50 to ignore texture and noise.',
      ],
      [
        'Why does my photo give a noisy result?',
        'Grain and compression marks create many tiny edges. Blur the picture slightly first, or lower the strength, to keep only the outlines of the main shapes.',
      ],
      [
        'Can I use it for a coloring page?',
        'Yes. Tick dark lines on white and choose a strength that gives clean outlines of a simple picture, then print the result to color in. Busy photos need blurring first.',
      ],
    ],
    fields: [num('strength', 'Strength (%)', 100, 10, 400), f.check('dark', 'Dark lines on white', false)],
    read: (v) => {
      const strength = wholeIn(v.strength, 10, 400);
      return strength === null ? { error: range('the strength', 10, 400) } : { strength, dark: v.dark === 'true' };
    },
    apply: (p, a) => op.edges(p, a.strength as number, a.dark as boolean),
    checks: [
      { values: { file: flat(4, 4, 80, 80, 80) }, includes: ['Top-left pixel: #000000'] },
      { values: { file: flat(4, 4, 80, 80, 80), dark: 'true' }, includes: ['Top-left pixel: #FFFFFF'] },
      { values: { file: pixelValue(4, 3, (x) => (x < 2 ? [0, 0, 0] : [255, 255, 255])) }, includes: ['Center pixel: #FFFFFF'] },
      { values: { file: flat(4, 4, 80, 80, 80), strength: '5' }, includes: ['from 10 to 400'] },
    ],
    related: ['emboss-image', 'sharpen-image', 'threshold-image'],
  }),
  filter({
    slug: 'emboss-image',
    name: 'Emboss Image',
    title: 'Emboss Image: Give a Picture a Raised Relief Look Online',
    desc: 'Turn a picture into a grey relief that looks stamped into metal or paper, lit from the top left, with adjustable depth. Saves a PNG on your device.',
    lead: 'Choose a picture and turn it into a grey relief, as if pressed into metal or paper.',
    about:
      'An emboss effect makes a picture look like a raised surface lit from one side. Flat areas turn a middle grey, and edges that face the light become bright while edges that face away become dark, so shapes seem to stand out or sink in. This one is lit from the top left. Raise the depth for a deeper relief, or keep it low for a subtle texture. It works well on logos, lettering and drawings.',
    steps: [
      'Choose a picture with clear shapes, such as a logo or lettering.',
      'Set the depth from 25 to 300 percent.',
      'Press Download PNG to save the relief.',
    ],
    faq: [
      [
        'Why is the result mostly grey?',
        'Flat areas have no edges to light, so they sit at a middle grey of 128. Only the edges, where brightness changes, show up lighter or darker, which is what makes the relief look.',
      ],
      [
        'Which direction is the light from?',
        'The top left, which is the usual convention, so edges facing up and left look raised and the ones facing down and right look sunken. Flip the picture first to light it from another side.',
      ],
      [
        'What depth looks best?',
        'A depth of 100 gives a clear relief. Use 200 or more for chunky stamped lettering, and 50 or less for a faint, paper-like texture from a detailed photograph.',
      ],
      [
        'Does it keep any of the color?',
        'No. The relief is worked out from brightness alone, so the result is grey, and you can tint it afterwards in an editor if you want colored metal.',
      ],
    ],
    fields: [num('strength', 'Depth (%)', 100, 25, 300)],
    read: (v) => {
      const strength = wholeIn(v.strength, 25, 300);
      return strength === null ? { error: range('the depth', 25, 300) } : { strength };
    },
    apply: (p, a) => op.emboss(p, a.strength as number),
    checks: [
      { values: { file: flat(4, 4, 10, 200, 90) }, includes: ['Top-left pixel: #808080', 'Center pixel: #808080'] },
      { values: { file: flat(4, 4, 10, 200, 90), strength: '24' }, includes: ['from 25 to 300'] },
    ],
    related: ['edge-detection', 'sharpen-image', 'grayscale-image'],
  }),
  filter({
    slug: 'vignette-effect',
    name: 'Vignette Effect',
    title: 'Vignette Effect: Darken the Corners of a Photo Online',
    desc: 'Add a vignette that darkens the edges and corners of a picture to draw the eye to the center. Set the strength and size, then save a PNG.',
    lead: 'Choose a picture and darken its corners to draw the eye towards the middle.',
    about:
      'A vignette darkens a picture gradually towards its corners, the way some lenses and old cameras did. Used lightly it frames the subject and pulls the eye to the center; used heavily it gives a moody, dramatic look. Set the strength to choose how dark the corners go, and the size to choose how far from the center the darkening begins. The fall-off is smooth, so there is no visible ring.',
    steps: ['Choose a picture with its subject near the center.', 'Set the strength and the size of the clear middle.', 'Press Download PNG to save it.'],
    faq: [
      [
        'What do strength and size mean?',
        'Strength is how dark the very corners get, from 0, no change, to 100, black. Size is how far from the center the clear area reaches before the darkening starts, so a larger size means a lighter vignette.',
      ],
      [
        'What settings look natural?',
        'A strength of 40 to 60 with a size of 40 to 60 looks like a lens effect. Pushing the strength to 90 with a small size gives a spotlight look that suits portraits.',
      ],
      [
        'Is the center of the picture always the clearest point?',
        'Yes, the vignette is centered on the middle of the picture. To put the clear area elsewhere, crop the picture so the subject sits in the middle first.',
      ],
      [
        'Does it work on a picture with a transparent background?',
        'It darkens the color of every pixel but leaves the transparency alone, so a cut-out keeps its outline and the visible parts near the corners are shaded.',
      ],
    ],
    fields: [num('strength', 'Strength (%)', 60, 0, 100), num('size', 'Clear middle (%)', 40, 0, 90)],
    read: (v) => {
      const strength = wholeIn(v.strength, 0, 100);
      const size = wholeIn(v.size, 0, 90);
      return strength === null ? { error: range('the strength', 0, 100) } : size === null ? { error: range('the size', 0, 90) } : { strength, size };
    },
    apply: (p, a) => op.vignette(p, a.strength as number, a.size as number),
    checks: [
      { values: { file: flat(5, 5, 200, 200, 200), strength: '100', size: '0' }, includes: ['Top-left pixel: #000000', 'Center pixel: #C8C8C8'] },
      { values: { file: flat(5, 5, 200, 200, 200), strength: '0' }, includes: ['Top-left pixel: #C8C8C8'] },
      { values: { file: flat(5, 5, 200, 200, 200), size: '95' }, includes: ['from 0 to 90'] },
    ],
    related: ['blur-image', 'sepia-filter', 'gamma-correction'],
  }),
  filter({
    slug: 'color-blindness-simulator',
    name: 'Color Blindness Simulator',
    title: 'Color Blindness Simulator: See a Picture as Others Do',
    desc: 'See how a picture looks with red-blindness, green-blindness, blue-blindness or no color vision, to check a design is readable. Saves a PNG.',
    lead: 'Choose a picture and see how it looks to someone with each common kind of color blindness.',
    about:
      'About one man in twelve and one woman in two hundred have some form of color vision deficiency, so a chart that relies on red against green can be unreadable to them. This simulator shows a picture the way each type would see it: protanopia and deuteranopia, which confuse reds and greens, tritanopia, which confuses blues and yellows, and achromatopsia, which has no color at all. Use it to check graphs, maps and interface designs.',
    steps: [
      'Choose a picture, chart or screenshot of your design.',
      'Pick the type of color vision to simulate.',
      'Check whether the important differences are still clear. Save the PNG if you need to share it.',
    ],
    faq: [
      [
        'What do the four types mean?',
        'Protanopia is missing the red-sensitive cones and deuteranopia the green-sensitive ones, both making reds and greens hard to tell apart. Tritanopia affects blue and yellow, and achromatopsia means seeing in greys only.',
      ],
      [
        'How accurate is the simulation?',
        'It uses published matrices for the complete form of each type, worked in linear light. Real people vary, and many have a milder form, so the result shows the worst case and not an exact experience.',
      ],
      [
        'How can I fix a design that fails the test?',
        'Do not rely on color alone. Add labels, patterns or different shapes, vary the lightness as well as the hue, and avoid pairing red with green, which is the most common failure.',
      ],
      [
        'Why does a grey picture look unchanged?',
        'Greys have equal red, green and blue, which every type of vision sees as the same grey. Only colored areas change, so a black and white picture is a good control.',
      ],
    ],
    fields: [
      f.select('kind', 'Type of color vision', 'deuteranopia', [
        ['deuteranopia', 'Deuteranopia (no green cones)'],
        ['protanopia', 'Protanopia (no red cones)'],
        ['tritanopia', 'Tritanopia (no blue cones)'],
        ['achromatopsia', 'Achromatopsia (no color)'],
      ]),
    ],
    read: (v) => ({ kind: ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'].includes(v.kind) ? v.kind : 'deuteranopia' }),
    apply: (p, a) => op.simulateVision(p, a.kind as op.Vision),
    checks: [
      { values: { file: flat(2, 2, 255, 255, 255), kind: 'protanopia' }, includes: ['Top-left pixel: #FFFFFF'] },
      { values: { file: flat(2, 2, 255, 0, 0), kind: 'achromatopsia' }, includes: ['Top-left pixel: #7F7F7F'] },
      { values: { file: flat(2, 2, 120, 120, 120), kind: 'tritanopia' }, includes: ['Top-left pixel: #787878'] },
    ],
    related: ['hue-shift-image', 'grayscale-image', 'image-color-palette'],
  }),
  filter({
    slug: 'circle-crop',
    name: 'Circle Crop',
    title: 'Circle Crop: Round a Picture Into a Circle or Rounded Square',
    desc: 'Crop a picture to its centered square and round it into a circle or a rounded square with a transparent background. Save the PNG on your device.',
    lead: 'Choose a picture and crop it into a circle or rounded square with a transparent background.',
    about:
      'Round pictures are used for profile photos and avatars. This tool takes the largest square from the center of your picture, then clears everything outside a circle so that the corners become transparent. Lower the roundness from 50 to get a rounded square instead, and at 0 the square is left as it is. The edge is smoothed so that it does not look jagged, and the result is a PNG that keeps its transparency.',
    steps: [
      'Choose a picture with the subject near the middle.',
      'Set the roundness from 0 (square) to 50 (full circle).',
      'Press Download PNG. The background outside the shape is transparent.',
    ],
    faq: [
      [
        'Which part of the picture is kept?',
        'The largest centered square. A wide photo loses equal strips from the left and right, and a tall one from the top and bottom, so put your subject in the middle before choosing it.',
      ],
      [
        'What does the roundness number mean?',
        'It is the corner radius as a share of the side. At 50 the corners meet in a perfect circle, at 25 you get a soft rounded square, and at 0 the corners stay sharp.',
      ],
      [
        'Will the background really be transparent?',
        'Yes. The outside of the shape has zero opacity, so it shows whatever is behind it on a web page or a slide. The PNG format keeps that, whereas a JPEG would fill it with white.',
      ],
      [
        'How large is the result?',
        'Its side is the shorter side of your picture, up to 800 pixels, so a 1200 by 900 photo gives an 800 pixel circle. For an avatar you can scale it down in any page layout.',
      ],
    ],
    fields: [num('radius', 'Roundness (0 to 50)', 50, 0, 50)],
    read: (v) => {
      const radius = wholeIn(v.radius, 0, 50);
      return radius === null ? { error: range('the roundness', 0, 50) } : { radius };
    },
    apply: (p, a) => op.roundCrop(p, a.radius as number),
    checks: [
      { values: { file: flat(30, 20, 10, 20, 30) }, includes: ['Size: 20 by 20 pixels', 'Top-left pixel: transparent', 'Center pixel: #0A141E'] },
      { values: { file: flat(20, 20, 10, 20, 30), radius: '0' }, includes: ['Top-left pixel: #0A141E'] },
      { values: { file: flat(20, 20, 10, 20, 30), radius: '51' }, includes: ['from 0 to 50'] },
    ],
    related: ['blur-image', 'vignette-effect', 'image-metadata-remover'],
  }),
];
