import { f, isOn, msg, stats, text } from '../engine';
import type { Block, ToolField } from '../types';
import { makeTool } from './tool-helper';

const TEXT = makeTool('text');
const DEV = makeTool('developer');
const DATA = makeTool('data');
const SECURITY = makeTool('security');
const TIME = makeTool('time');
const DESIGN = makeTool('design');
const BUSINESS = makeTool('business');
const GEN = makeTool('generators');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string =>
  `${n < 0 ? '-' : ''}$${Math.abs(n)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const dateField = (name: string, label: string, def: string): ToolField => ({ name, label, type: 'date', default: def }) as ToolField;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
const hexOf = (rgb: number[]): string => `#${rgb.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
const NOW_NOTE = 'Sample at build time; press the button for a new set in your browser.';

export const TEXT_U = [
  TEXT({
    slug: 'strikethrough-text-generator',
    name: 'Strikethrough Text Generator',
    title: 'Strikethrough Text Generator: Cross Out Text Anywhere',
    desc: 'Add a line through your text with combining Unicode characters, so it works in chats, bios and posts that have no strikethrough button.',
    lead: 'Type text and get a copy with a line struck through every letter.',
    about:
      'Many apps and profile fields have no strikethrough option, but Unicode has a combining character that draws a line through the letter before it. The tool adds it after every character that is not a space, so the result can be pasted anywhere that shows Unicode text. How it looks depends on the font and the app, and screen readers may read the marks out letter by letter, so use the effect for decoration and not for important information.',
    steps: ['Type or paste your text.', 'Copy the struck-through result.', 'Paste it into your chat, bio or post.'],
    faq: [
      [
        'Why does this work without formatting?',
        'Unicode includes combining marks that attach to the previous letter. The line-through mark is one of them, so the line is part of the text itself.',
      ],
      [
        'Will it look the same everywhere?',
        'Not always. Fonts and apps draw the line at slightly different heights, and some places strip combining marks or show them as boxes.',
      ],
      [
        'Is it accessible?',
        'Not very. Screen readers may announce the extra characters, and search may not match the text, so avoid it for anything a reader must understand.',
      ],
      [
        'Can I undo it?',
        'Delete the combining marks with a tool that removes accents, or simply keep your original text, since this tool does not change what you typed.',
      ],
    ],
    fields: [f.area('t', 'Text', 'hello', { rows: 3 })],
    run: (v) => [out([...v.t].map((c) => (/\s/.test(c) ? c : `${c}̶`)).join(''), 'Struck-through text', 3)],
    checks: [{ includes: ['h̶e̶l̶l̶o̶'] }, { values: { t: 'a b' }, includes: ['a̶ b̶'] }],
    related: ['fancy-text-generator', 'upside-down-text'],
  }),
  TEXT({
    slug: 'small-caps-text-generator',
    name: 'Small Caps Text Generator',
    title: 'Small Caps Text Generator: Type in Small Capital Letters',
    desc: 'Turn lower case letters into small capital letters using Unicode characters, for bios, usernames and decorative headings. Free and instant.',
    lead: 'Type text and get its letters in small capitals.',
    about:
      'Small capitals are capital letter shapes drawn at the height of lower case letters, often used for acronyms and headings in print. Unicode includes small capital versions of most letters, so you can paste them where a font setting is not available. The tool swaps each lower case letter for its small capital form. Capital letters, digits and symbols stay as they are, and the letter x has no separate small capital in Unicode, so it is left unchanged.',
    steps: ['Type or paste your text in lower case.', 'Copy the result.', 'Paste it where you need it.'],
    faq: [
      [
        'Why is the letter x unchanged?',
        'Unicode has no small capital x, because the small capital shape looks the same as the ordinary capital would at that size, so the tool leaves it in place.',
      ],
      ['Does it work in every app?', 'Most modern apps show these characters, but some fonts lack a few of the letters and show a box or a fallback instead.'],
      [
        'Is it the same as the CSS small-caps setting?',
        'No. The CSS setting changes how a font draws ordinary letters, while this tool produces different characters that survive copy and paste.',
      ],
      ['Can search engines read it?', 'Poorly. The characters are not ordinary letters, so avoid them for text you want people to find, such as page titles.'],
    ],
    fields: [f.area('t', 'Text', 'hello world', { rows: 3 })],
    run: (v) => {
      const m: Record<string, string> = {
        a: 'ᴀ',
        b: 'ʙ',
        c: 'ᴄ',
        d: 'ᴅ',
        e: 'ᴇ',
        f: 'ꜰ',
        g: 'ɢ',
        h: 'ʜ',
        i: 'ɪ',
        j: 'ᴊ',
        k: 'ᴋ',
        l: 'ʟ',
        m: 'ᴍ',
        n: 'ɴ',
        o: 'ᴏ',
        p: 'ᴘ',
        q: 'ǫ',
        r: 'ʀ',
        s: 'ꜱ',
        t: 'ᴛ',
        u: 'ᴜ',
        v: 'ᴠ',
        w: 'ᴡ',
        y: 'ʏ',
        z: 'ᴢ',
      };
      return [out([...v.t].map((c) => m[c] ?? c).join(''), 'Small capitals', 3)];
    },
    checks: [{ includes: ['ʜᴇʟʟᴏ ᴡᴏʀʟᴅ'] }, { values: { t: 'Max 5' }, includes: ['Mᴀx 5'] }],
    related: ['fancy-text-generator', 'bubble-text-generator'],
  }),
  TEXT({
    slug: 'bubble-text-generator',
    name: 'Bubble Text Generator',
    title: 'Bubble Text Generator: Letters in Circles',
    desc: 'Turn letters and digits into circled Unicode characters, such as Ⓗⓔⓛⓛⓞ and ①②③, for bios and decorative posts. Free and instant.',
    lead: 'Type text and get every letter and digit inside a circle.',
    about:
      'Unicode has circled versions of the letters a to z in both cases and of the digits, which you can paste into places that offer no styling. The tool swaps every letter and digit you type for its circled form and leaves spaces, punctuation and other characters alone. Zero becomes a circled zero and the digits one to nine use the circled numbers. The result is decorative, so screen readers may read it out poorly and search will not match it as normal text.',
    steps: ['Type or paste your text.', 'Copy the circled result.', 'Paste it into your profile or post.'],
    faq: [
      [
        'Which characters are converted?',
        'The letters a to z in capitals and lower case, and the digits 0 to 9. Everything else, including accents and punctuation, is left as typed.',
      ],
      ['Does it work on every device?', 'Most phones and computers show circled characters, but older fonts may miss some and display a box in their place.'],
      [
        'Are circled letters good for usernames?',
        'Many sites reject them or treat them as special symbols, so test on the site before choosing one, and use plain letters for anything people must type.',
      ],
      [
        'Is this accessible?',
        'Not well. Screen readers may announce each symbol by its full name, which is slow and confusing, so keep important text in ordinary letters.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Hello 123', { rows: 3 })],
    run: (v) => [
      out(
        [...v.t]
          .map((c) =>
            /[A-Z]/.test(c)
              ? String.fromCodePoint(0x24b6 + c.charCodeAt(0) - 65)
              : /[a-z]/.test(c)
                ? String.fromCodePoint(0x24d0 + c.charCodeAt(0) - 97)
                : c === '0'
                  ? '⓪'
                  : /[1-9]/.test(c)
                    ? String.fromCodePoint(0x2460 + Number(c) - 1)
                    : c,
          )
          .join(''),
        'Bubble text',
        3,
      ),
    ],
    checks: [{ includes: ['Ⓗⓔⓛⓛⓞ ①②③'] }, { values: { t: '0 a' }, includes: ['⓪ ⓐ'] }],
    related: ['fancy-text-generator', 'small-caps-text-generator'],
  }),
  TEXT({
    slug: 'vowel-replacer',
    name: 'Vowel Replacer',
    title: 'Vowel Replacer: Swap Every Vowel for Another Character',
    desc: 'Replace every vowel in a text with a character of your choice, such as a star or a letter, and see how many were swapped. Free and instant.',
    lead: 'Paste text and choose the character that should replace each vowel.',
    about:
      'Replacing vowels with a symbol is a common trick for word puzzles, for hiding words partly, for censoring and for playful spellings such as turning every vowel into the letter o. The tool swaps each of a, e, i, o and u, in both cases, for the character you choose, and keeps everything else as typed. If the box is empty it uses a star. Only the first character you enter is used, and the letter y is not treated as a vowel.',
    steps: ['Paste your text.', 'Enter the replacement character.', 'Copy the result.'],
    faq: [
      ['What is the default replacement?', 'A star. Leave the box empty and every vowel becomes an asterisk, which is the usual way to partly hide a word.'],
      [
        'Can I replace vowels with a letter?',
        'Yes. Typing o gives a playful spelling where every vowel becomes o, so Hello becomes Hollo and the word loses its vowel pattern.',
      ],
      ['Are capital vowels replaced too?', 'Yes, and the replacement is the same character you typed, so the case of the original vowel is not kept.'],
      [
        'How is this different from removing vowels?',
        'Removal makes the text shorter. Replacement keeps its length and the position of every letter, which helps for fill-in puzzles.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Hello World', { rows: 3 }), f.text('c', 'Replacement character', '*')],
    run: (v) => {
      const c = [...v.c][0] ?? '*';
      const n = (v.t.match(/[aeiou]/gi) ?? []).length;
      return [stats(['Vowels replaced', String(n)]), out(v.t.replace(/[aeiou]/gi, c), 'Result', 3)];
    },
    checks: [{ includes: ['Vowels replaced: 3', 'H*ll* W*rld'] }, { values: { c: 'o' }, includes: ['Hollo World'] }],
    related: ['vowel-remover', 'vowel-counter'],
  }),
];

export const DEVELOPER_S = [
  DEV({
    slug: 'json-flattener',
    name: 'JSON Flattener',
    title: 'JSON Flattener: Turn Nested JSON Into Dotted Keys',
    desc: 'Flatten a nested JSON object into one level, with paths such as a.b.c and a.list[0] as keys. Free, private and instant.',
    lead: 'Paste nested JSON and get a flat object whose keys are the paths to each value.',
    about:
      'Nested JSON is natural for programs but awkward for spreadsheets, forms and simple key value stores. Flattening replaces the nesting with a path in each key: a value inside b inside a gets the key a.b, and the items of an array get an index in square brackets. The tool flattens objects and arrays to any depth and keeps the values as they are, so numbers stay numbers. Empty objects and arrays are kept as they are.',
    steps: ['Paste your JSON.', 'Read the flat object.', 'Copy it into your sheet, form or settings file.'],
    faq: [
      [
        'How are arrays written?',
        'The index goes in square brackets after the path, so the second item of a list called c inside a is a.c[1], counting from zero.',
      ],
      [
        'What if a key already has a dot?',
        'The path is ambiguous then, since the dot in the key looks like a nesting step. Rename such keys first if you need to rebuild the nesting later.',
      ],
      [
        'Can I turn it back?',
        'Yes, with an unflatten step that splits each key on dots and brackets, but the result is only reliable when no original key contained a dot.',
      ],
      [
        'What about empty objects?',
        'They are kept as empty values at their path, so no information about the structure is lost, though the flat form has no way to show their nesting.',
      ],
    ],
    fields: [f.area('j', 'JSON', '{"a":{"b":1,"c":[2,3]}}', { rows: 6, mono: true })],
    run: (v) => {
      let d: unknown;
      try {
        d = JSON.parse(v.j);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const flat: Record<string, unknown> = {};
      const walk = (x: unknown, p: string): void => {
        if (Array.isArray(x) && x.length) x.forEach((i, n) => walk(i, `${p}[${n}]`));
        else if (x && typeof x === 'object' && Object.keys(x).length) for (const [k, i] of Object.entries(x)) walk(i, p ? `${p}.${k}` : k);
        else flat[p || '(root)'] = x;
      };
      walk(d, '');
      return [out(JSON.stringify(flat, null, 2), 'Flat JSON', 8)];
    },
    checks: [{ includes: ['"a.b": 1', '"a.c[0]": 2', '"a.c[1]": 3'] }, { values: { j: '{' }, includes: ['Not valid JSON'] }],
    related: ['json-formatter', 'json-path-finder'],
  }),
  DEV({
    slug: 'cron-expression-builder',
    name: 'Cron Expression Builder',
    title: 'Cron Expression Builder: Write a Schedule From Fields',
    desc: 'Build a five-field cron expression from the minute, hour, day, month and weekday, with each field checked for valid values. Free and instant.',
    lead: 'Fill in the five fields to get a cron expression for your schedule.',
    about:
      'A cron expression has five fields separated by spaces: minute, hour, day of the month, month and day of the week. Each field takes a number, a star for every value, a range such as 1-5, a list such as 1,15 or a step such as star slash 10. The expression 0 9 star star 1-5 means 9 in the morning on weekdays. The tool joins your fields, checks that the numbers are in range and warns about syntax it does not recognise. It builds text only.',
    steps: ['Fill in the five fields.', 'Read the expression.', 'Paste it into your crontab or scheduler.'],
    faq: [
      [
        'What order are the fields in?',
        'Minute, hour, day of the month, month and day of the week, from left to right. Some schedulers add a leading seconds field or a trailing year.',
      ],
      [
        'What does a star mean?',
        'Every value that field can take, so a star in the hour field means every hour, and a star in the weekday field means every day of the week.',
      ],
      [
        'How do I run every ten minutes?',
        'Put star slash 10 in the minute field and stars in the others. The slash sets a step, so the task runs at minute 0, 10, 20 and so on.',
      ],
      [
        'Which numbers stand for weekdays?',
        'Zero or seven is Sunday, one is Monday and six is Saturday in most systems, and many also accept the three-letter names.',
      ],
    ],
    fields: [
      f.text('m', 'Minute (0-59)', '0'),
      f.text('h', 'Hour (0-23)', '9'),
      f.text('d', 'Day of month (1-31)', '*'),
      f.text('mo', 'Month (1-12)', '*'),
      f.text('w', 'Day of week (0-7)', '1-5'),
    ],
    run: (v) => {
      const spec: [string, string, number, number][] = [
        ['Minute', v.m, 0, 59],
        ['Hour', v.h, 0, 23],
        ['Day of month', v.d, 1, 31],
        ['Month', v.mo, 1, 12],
        ['Day of week', v.w, 0, 7],
      ];
      const re = /^(\*|\d+(-\d+)?)(\/\d+)?(,(\*|\d+(-\d+)?)(\/\d+)?)*$/;
      for (const [name, val, lo, hi] of spec) {
        const t = val.trim();
        if (!re.test(t)) return [msg('error', `${name}: "${t}" is not a number, a star, a range, a list or a step.`)];
        if ((t.match(/\d+/g) ?? []).some((x, i, a) => Number(x) > hi || (Number(x) < lo && !(t.includes('/') && i === a.length - 1))))
          return [msg('error', `${name}: use values from ${lo} to ${hi}.`)];
      }
      return [out(spec.map((s) => s[1].trim()).join(' '), 'Cron expression', 1)];
    },
    checks: [
      { includes: ['0 9 * * 1-5'] },
      { values: { h: '25' }, includes: ['Hour: use values from 0 to 23'] },
      { values: { m: '*/15', w: '*' }, includes: ['*/15 9 * * *'] },
      { values: { d: 'x' }, includes: ['Day of month'] },
    ],
    related: ['cron-expression-explainer', 'unix-timestamp'],
  }),
  DEV({
    slug: 'ip-to-binary-converter',
    name: 'IP Address to Binary Converter',
    title: 'IP Address to Binary Converter: Octets, Hex and Integer',
    desc: 'Convert an IPv4 address to binary octets, hexadecimal and a single integer, which helps when learning subnetting. Free, private and instant.',
    lead: 'Type an IPv4 address to see it in binary, hexadecimal and as one number.',
    about:
      'An IPv4 address is a 32 bit number written as four decimal octets for people. Computers and subnet masks work on the bits, so being able to see the address in binary makes network and host parts easy to follow. The tool turns each of the four octets into eight binary digits, joins them as hexadecimal and works out the one big integer the address stands for. It handles IPv4 only.',
    steps: ['Type an IPv4 address.', 'Read the binary, hex and integer forms.', 'Use the bits to line up with a subnet mask.'],
    faq: [
      ['Why are there four groups of eight bits?', 'Each octet is one byte, which can hold 0 to 255. Four of them make the 32 bits of an IPv4 address.'],
      [
        'How is the integer worked out?',
        'Multiply the first octet by 16,777,216, the second by 65,536, the third by 256 and add the last. It is the same number as the 32 bits read in binary.',
      ],
      [
        'Why look at the binary form?',
        'Subnet masks cut the address at a bit, not a decimal point, so the binary form shows exactly where the network ends and the host begins.',
      ],
      [
        'Does it work for IPv6?',
        'No. IPv6 addresses are 128 bits written in hexadecimal groups, which need a different layout and are not covered by this tool.',
      ],
    ],
    fields: [f.text('ip', 'IPv4 address', '192.168.1.5')],
    run: (v) => {
      const o = v.ip.trim().split('.');
      if (o.length !== 4 || o.some((x) => !/^\d{1,3}$/.test(x) || Number(x) > 255))
        return [msg('error', 'Write the address as four numbers from 0 to 255 separated by dots.')];
      const n = o.map(Number);
      return [
        stats(
          ['Binary', n.map((x) => x.toString(2).padStart(8, '0')).join('.')],
          ['Hexadecimal', n.map((x) => x.toString(16).padStart(2, '0')).join('')],
          ['Integer', String(n[0] * 16777216 + n[1] * 65536 + n[2] * 256 + n[3])],
        ),
      ];
    },
    checks: [
      { includes: ['Binary: 11000000.10101000.00000001.00000101', 'Hexadecimal: c0a80105', 'Integer: 3232235781'] },
      { values: { ip: '1.2.3' }, includes: ['four numbers'] },
    ],
    related: ['ip-address-to-integer', 'subnet-mask-to-prefix'],
  }),
  DEV({
    slug: 'mac-address-formatter',
    name: 'MAC Address Formatter',
    title: 'MAC Address Formatter: Colons, Hyphens, Dots or None',
    desc: 'Convert a MAC address between the common notations: colons, hyphens, Cisco dots and plain hex, in lower or upper case. Free and instant.',
    lead: 'Paste a MAC address in any notation to get all the usual formats.',
    about:
      'A MAC address is a 48 bit hardware identifier written as twelve hexadecimal digits, but different systems write it differently. Linux and most documents use colons, Windows uses hyphens, Cisco devices use three groups of four digits separated by dots, and some databases store it with no separators at all. The tool reads any of these, checks that there are exactly twelve hex digits and shows all four layouts, plus the upper case form for systems that need it.',
    steps: ['Paste the MAC address.', 'Read the formats.', 'Copy the one your system wants.'],
    faq: [
      [
        'What does a MAC address look like?',
        'Twelve hexadecimal digits, usually in six pairs such as aa:bb:cc:dd:ee:ff. The first half identifies the manufacturer and the second half is chosen by them.',
      ],
      [
        'Which separator does each system use?',
        'Colons are common on Linux and in documents, hyphens on Windows, dots in groups of four on Cisco equipment, and no separator in many databases and APIs.',
      ],
      [
        'Is the case important?',
        'Usually not, since hex digits are not case sensitive, but some tools compare text exactly, so match the case the target system uses.',
      ],
      ['Can I find the manufacturer?', 'The first six digits are the organisation prefix, which you can look up in the public registry kept by the IEEE.'],
    ],
    fields: [f.text('m', 'MAC address', 'aa-bb-cc-dd-ee-ff')],
    run: (v) => {
      const h = v.m
        .trim()
        .replace(/[:\-.\s]/g, '')
        .toLowerCase();
      if (!/^[0-9a-f]{12}$/.test(h)) return [msg('error', 'A MAC address has exactly 12 hex digits, with or without separators.')];
      const p = h.match(/../g) as string[];
      return [
        stats(
          ['Colon', p.join(':')],
          ['Hyphen', p.join('-')],
          ['Cisco dot', (h.match(/.{4}/g) as string[]).join('.')],
          ['Plain', h],
          ['Upper case (colon)', p.join(':').toUpperCase()],
        ),
      ];
    },
    checks: [
      {
        includes: [
          'Colon: aa:bb:cc:dd:ee:ff',
          'Hyphen: aa-bb-cc-dd-ee-ff',
          'Cisco dot: aabb.ccdd.eeff',
          'Plain: aabbccddeeff',
          'Upper case (colon): AA:BB:CC:DD:EE:FF',
        ],
      },
      { values: { m: 'aa:bb' }, includes: ['12 hex digits'] },
    ],
    related: ['mac-address-generator', 'ip-to-binary-converter'],
  }),
];

export const DATA_R = [
  DATA({
    slug: 'stem-and-leaf-plot',
    name: 'Stem-and-Leaf Plot Generator',
    title: 'Stem-and-Leaf Plot Generator for a List of Whole Numbers',
    desc: 'Make a stem-and-leaf plot from a list of whole numbers, with the tens as stems and the units as leaves. Free, private and instant.',
    lead: 'Paste whole numbers to see them as a stem-and-leaf plot.',
    about:
      'A stem-and-leaf plot shows the shape of a small data set while keeping every value. Each number is split into a stem, here the tens, and a leaf, the units digit. The stems are listed down the left, and the leaves of each stem are written in order to the right. Turn the page sideways and the rows look like a histogram, but you can still read the original numbers. The tool accepts whole numbers of zero or more.',
    steps: ['Paste your whole numbers.', 'Read the plot.', 'Use the length of each row to see where the data is concentrated.'],
    faq: [
      [
        'What are the stem and the leaf?',
        'The stem is the leading digits and the leaf is the last digit. For 23 the stem is 2 and the leaf is 3, so 23 is written as 2 followed by 3.',
      ],
      [
        'Why is it better than a histogram for small data?',
        'It shows the actual values as well as the shape, so you can see exact numbers, spot gaps and read the median without extra work.',
      ],
      ['What if a stem has no values?', 'It is still listed with empty leaves, so the plot keeps an even scale and gaps in the data are easy to see.'],
      ['Can I use decimals or negative numbers?', 'Not in this tool. It needs whole numbers of zero or more, so scale decimals up by a power of ten first.'],
    ],
    fields: [f.area('n', 'Whole numbers', '12 15 21 23 23 38', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      if (n.some((x) => !Number.isInteger(x) || x < 0)) return [msg('error', 'Use whole numbers of zero or more.')];
      const s = [...n].sort((a, b) => a - b);
      const lo = Math.floor(s[0] / 10);
      const hi = Math.floor(s[s.length - 1] / 10);
      if (hi - lo > 60) return [msg('error', 'The numbers span too many stems. Scale them down first.')];
      const rows: string[] = [];
      for (let k = lo; k <= hi; k++)
        rows.push(
          `${k} | ${s
            .filter((x) => Math.floor(x / 10) === k)
            .map((x) => x % 10)
            .join(' ')}`.trimEnd(),
        );
      return [out(rows.join('\n'), 'Stem-and-leaf plot', Math.min(rows.length, 12)), msg('info', 'Key: 2 | 3 means 23.')];
    },
    checks: [{ includes: ['1 | 2 5', '2 | 1 3 3', '3 | 8', 'Key: 2 | 3 means 23.'] }, { values: { n: '1.5' }, includes: ['whole numbers'] }],
    related: ['frequency-table-maker', 'five-number-summary'],
  }),
  DATA({
    slug: 'histogram-bins-calculator',
    name: 'Histogram Bins Calculator',
    title: 'Histogram Bins Calculator: Sturges, Rice and Square Root',
    desc: 'Work out how many bins a histogram needs for a given number of data points, using the Sturges, Rice and square root rules, with bin widths. Free.',
    lead: 'Enter the number of data points to get the suggested number of histogram bins.',
    about:
      'A histogram groups data into bins, and the number of bins changes how the picture looks: too few hides the shape and too many makes it noisy. Three simple rules suggest a number from the count of data points alone. Sturges uses the base 2 logarithm plus one, Rice uses twice the cube root, and the square root rule takes the square root of the count. Enter the range of your data and the tool also gives the width of each bin.',
    steps: ['Enter the number of data points.', 'Enter the range of the data, if you want bin widths.', 'Choose a rule and try it on your data.'],
    faq: [
      [
        'Which rule should I use?',
        'Sturges works well for fairly small, bell shaped data. Rice and the square root rule give more bins for larger sets. Try more than one and judge the picture.',
      ],
      [
        'What is the range?',
        'The largest value minus the smallest. Dividing it by the number of bins gives the width of each bin, which should be a convenient number.',
      ],
      [
        'Are there other rules?',
        'Yes. Freedman and Diaconis use the spread of the middle half of the data and cope better with outliers, but they need the data itself.',
      ],
      [
        'Should bins be equal in width?',
        'Normally yes. Equal widths keep the heights comparable. Unequal bins need the height changed to show density instead of counts.',
      ],
    ],
    fields: [f.num('n', 'Number of data points', 100, { min: 2, step: 1 }), f.num('r', 'Range of the data (max minus min)', 50, { min: 0, step: 1 })],
    run: (v) => {
      const [n, r] = [num(v.n), num(v.r)];
      if (!Number.isInteger(n) || n < 2 || !(r >= 0)) return [msg('error', 'Enter at least 2 data points and a range of zero or more.')];
      const k = [
        ['Sturges', Math.ceil(Math.log2(n)) + 1],
        ['Rice', Math.ceil(2 * Math.cbrt(n))],
        ['Square root', Math.ceil(Math.sqrt(n))],
      ] as [string, number][];
      return [
        stats(
          ...k.map(([a, b]) => [a, `${b} bins`] as [string, string]),
          ...(r > 0 ? k.map(([a, b]) => [`Bin width (${a})`, r4(r / b)] as [string, string]) : []),
        ),
      ];
    },
    checks: [
      { includes: ['Sturges: 8 bins', 'Rice: 10 bins', 'Square root: 10 bins', 'Bin width (Sturges): 6.25', 'Bin width (Rice): 5'] },
      { values: { n: '1' }, includes: ['at least 2'] },
    ],
    related: ['frequency-table-maker', 'sample-size-calculator'],
  }),
  DATA({
    slug: 'skewness-calculator',
    name: 'Skewness Calculator',
    title: 'Skewness Calculator: Is Your Data Lopsided?',
    desc: 'Work out the skewness of a list of numbers, both the sample and the population version, with a plain description of the shape. Free and instant.',
    lead: 'Paste at least three numbers to see how lopsided their distribution is.',
    about:
      'Skewness measures how asymmetric a distribution is. A value near zero means the data is roughly symmetric, a positive value means a longer tail on the high side, and a negative value a longer tail on the low side. Incomes are a typical right-skewed example. The tool gives the population skewness and the adjusted sample skewness used by most statistics packages, and a plain label. It needs at least three values that are not all equal.',
    steps: ['Paste at least three numbers.', 'Read the skewness and the shape.', 'Compare the mean and the median to confirm.'],
    faq: [
      [
        'What does positive skew mean?',
        'The tail stretches to the right, so a few large values pull the mean above the median, as with incomes or house prices.',
      ],
      [
        'What is a symmetric distribution?',
        'One with a skewness near zero, where the two sides mirror each other, like the bell curve, whose mean and median coincide.',
      ],
      [
        'Which version should I report?',
        'Use the adjusted sample skewness for a sample, which is what spreadsheets report. The population version suits data that includes everything.',
      ],
      [
        'How skewed is too skewed?',
        'As a rough guide, values between minus 0.5 and 0.5 are roughly symmetric, and beyond 1 or below minus 1 the skew is strong.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '1 2 3 4 10', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 3) return [msg('info', 'Enter at least three numbers.')];
      const c = n.length;
      const m = n.reduce((a, b) => a + b, 0) / c;
      const m2 = n.reduce((a, b) => a + (b - m) ** 2, 0) / c;
      if (m2 === 0) return [msg('error', 'All the values are equal, so skewness is not defined.')];
      const m3 = n.reduce((a, b) => a + (b - m) ** 3, 0) / c;
      const g = m3 / m2 ** 1.5;
      const G = (g * Math.sqrt(c * (c - 1))) / (c - 2);
      const shape =
        G < -1
          ? 'Strongly left-skewed'
          : G < -0.5
            ? 'Moderately left-skewed'
            : G <= 0.5
              ? 'Roughly symmetric'
              : G <= 1
                ? 'Moderately right-skewed'
                : 'Strongly right-skewed';
      return [stats(['Population skewness', r4(g)], ['Sample skewness (adjusted)', r4(G)], ['Shape', shape])];
    },
    checks: [
      { includes: ['Population skewness: 1.1384', 'Sample skewness (adjusted): 1.6971', 'Shape: Strongly right-skewed'] },
      { values: { n: '1 2 3' }, includes: ['Shape: Roughly symmetric'] },
      { values: { n: '5 5 5' }, includes: ['not defined'] },
    ],
    related: ['variance-calculator', 'five-number-summary'],
  }),
  DATA({
    slug: 'decimal-to-fraction-converter',
    name: 'Decimal to Fraction Converter',
    title: 'Decimal to Fraction Converter With Mixed Numbers',
    desc: 'Convert a decimal number to a simplified fraction and a mixed number, exactly, for decimals with up to fifteen places. Free and instant.',
    lead: 'Type a decimal to get it as a fraction in lowest terms.',
    about:
      'A finite decimal is a fraction with a power of ten underneath: 0.75 is 75 over 100. Dividing top and bottom by their greatest common divisor gives the simplest form, which is 3 over 4. The tool does this exactly with whole-number arithmetic, so there are no rounding errors, and also shows a mixed number for values above one. Repeating decimals such as 0.333 are treated as the finite number you typed, not as one third.',
    steps: ['Type the decimal.', 'Read the fraction and the mixed number.', 'Use the simplified form in your work.'],
    faq: [
      [
        'How is the conversion done?',
        'The digits after the point become the numerator and a power of ten becomes the denominator, then both are divided by their greatest common divisor.',
      ],
      [
        'What about repeating decimals?',
        'The tool converts exactly what you type, so 0.333 becomes 333 over 1000. For one third, enter 1 and 3 in a fraction tool instead.',
      ],
      [
        'What is a mixed number?',
        'A whole number with a proper fraction, such as 1 and a quarter. It is easier to read than an improper fraction like 5 over 4 in everyday use.',
      ],
      ['Does it handle negatives?', 'Yes. The sign is kept on the whole result, so minus 0.5 becomes minus one half.'],
    ],
    fields: [f.text('d', 'Decimal', '0.75')],
    run: (v) => {
      const m = /^(-)?(\d*)(?:\.(\d{1,15}))?$/.exec(v.d.trim());
      if (!m || (!m[2] && !m[3])) return [msg('error', 'Enter a decimal such as 0.75, with up to 15 digits after the point.')];
      const frac = m[3] ?? '';
      let n = BigInt(`${m[2] || '0'}${frac}`);
      let d = 10n ** BigInt(frac.length);
      const g = gcd(n, d);
      n /= g;
      d /= g;
      const sign = m[1] && n !== 0n ? '-' : '';
      const whole = n / d;
      const rest = n % d;
      return [
        stats(
          ['Fraction', `${sign}${n}/${d}`],
          ['Mixed number', rest === 0n ? `${sign}${whole}` : whole === 0n ? `${sign}${rest}/${d}` : `${sign}${whole} ${rest}/${d}`],
        ),
      ];
    },
    checks: [
      { includes: ['Fraction: 3/4', 'Mixed number: 3/4'] },
      { values: { d: '1.25' }, includes: ['Fraction: 5/4', 'Mixed number: 1 1/4'] },
      { values: { d: '-0.5' }, includes: ['Fraction: -1/2'] },
      { values: { d: 'abc' }, includes: ['Enter a decimal'] },
    ],
    related: ['fraction-simplifier', 'ratio-simplifier'],
  }),
  DATA({
    slug: 'fraction-simplifier',
    name: 'Fraction Simplifier',
    title: 'Fraction Simplifier: Reduce a Fraction to Lowest Terms',
    desc: 'Reduce a fraction to lowest terms with the greatest common divisor, and see the decimal, the percentage and the mixed number. Free and instant.',
    lead: 'Enter a numerator and a denominator to simplify the fraction.',
    about:
      'A fraction is in lowest terms when its top and bottom share no factor except 1. To simplify, divide both by their greatest common divisor, so 12 over 18 becomes 2 over 3. The tool finds the divisor with the Euclidean algorithm, works with whole numbers of any size and also shows the value as a decimal and a percentage, and as a mixed number when the fraction is larger than one. The denominator must not be zero.',
    steps: ['Enter the numerator.', 'Enter the denominator.', 'Read the simplified fraction and its other forms.'],
    faq: [
      [
        'What is the greatest common divisor?',
        'The largest whole number that divides both numbers exactly. For 12 and 18 it is 6, so dividing both by 6 gives the simplest form.',
      ],
      [
        'How do I know a fraction is already simplified?',
        'When the greatest common divisor of the top and bottom is 1, nothing more can be removed, and the tool then shows a divisor of 1.',
      ],
      ['What about negative fractions?', 'Put the minus sign on the numerator. The sign is kept in front of the result, and the denominator stays positive.'],
      [
        'What is an improper fraction?',
        'One whose numerator is at least as large as its denominator, such as 7 over 2. It can be written as the mixed number 3 and a half.',
      ],
    ],
    fields: [f.text('n', 'Numerator', '12'), f.text('d', 'Denominator', '18')],
    run: (v) => {
      if (!/^-?\d+$/.test(v.n.trim()) || !/^-?\d+$/.test(v.d.trim())) return [msg('error', 'Enter whole numbers for the numerator and the denominator.')];
      let [n, d] = [BigInt(v.n.trim()), BigInt(v.d.trim())];
      if (d === 0n) return [msg('error', 'The denominator cannot be zero.')];
      const g = gcd(n, d) || 1n;
      n /= g;
      d /= g;
      if (d < 0n) {
        n = -n;
        d = -d;
      }
      const s = n < 0n ? '-' : '';
      const a = n < 0n ? -n : n;
      const whole = a / d;
      const rest = a % d;
      return [
        stats(
          ['Simplified', `${n}/${d}`],
          ['Divided by', String(g)],
          ['Decimal', r4(Number(n) / Number(d))],
          ['Percentage', `${r4((Number(n) / Number(d)) * 100)}%`],
          ['Mixed number', whole === 0n || rest === 0n ? 'Not needed' : `${s}${whole} ${rest}/${d}`],
        ),
      ];
    },
    checks: [
      { includes: ['Simplified: 2/3', 'Divided by: 6', 'Decimal: 0.6667', 'Percentage: 66.6667%', 'Mixed number: Not needed'] },
      { values: { n: '14', d: '4' }, includes: ['Simplified: 7/2', 'Mixed number: 3 1/2'] },
      { values: { d: '0' }, includes: ['cannot be zero'] },
    ],
    related: ['ratio-simplifier', 'gcd-lcm-finder'],
  }),
];

export const SECURITY_R = [
  SECURITY({
    slug: 'security-txt-generator',
    name: 'security.txt Generator',
    title: 'security.txt Generator: Tell Researchers How to Reach You',
    desc: 'Build a security.txt file with a contact, an expiry date and optional policy and encryption links, following RFC 9116. Free, private and instant.',
    lead: 'Fill in a contact and an expiry date to get a security.txt file.',
    about:
      'A security.txt file, defined in RFC 9116, tells people who find a vulnerability on your site where to report it. It lives at /.well-known/security.txt and lists a contact, an expiry date after which the file should not be trusted, and optionally a link to your disclosure policy, an encryption key and the preferred languages. The tool writes the file from your answers. It adds mailto: to a bare email address, and requires the expiry date to lie in the future.',
    steps: ['Enter a contact address and an expiry date.', 'Add the optional links.', 'Save the text as /.well-known/security.txt on your site.'],
    faq: [
      [
        'Where must the file be placed?',
        'At /.well-known/security.txt on your domain, served over HTTPS as plain text. An older location at the site root is also checked by some tools.',
      ],
      [
        'Why is there an expiry date?',
        'So that stale files are not trusted. A year ahead is common, and you should renew it before it passes or researchers may think the contact is dead.',
      ],
      [
        'Can I list more than one contact?',
        'Yes, repeat the line for each way of reaching you. This tool writes one contact, so add further lines by hand if you need them.',
      ],
      [
        'Should the file be signed?',
        'RFC 9116 recommends signing it with an OpenPGP key. The tool does not sign, but you can add a signature with your own key afterwards.',
      ],
    ],
    fields: [
      f.text('c', 'Contact (email or https link)', 'security@example.com'),
      dateField('e', 'Expires', '2027-12-31'),
      f.text('pol', 'Policy link (optional)', ''),
      f.text('enc', 'Encryption key link (optional)', ''),
      f.text('lang', 'Preferred languages', 'en'),
      f.text('can', 'Canonical link (optional)', ''),
    ],
    run: (v, ctx) => {
      const url = (s: string): boolean => !s.trim() || /^https:\/\/\S+$/.test(s.trim());
      const c = v.c.trim();
      if (!c) return [msg('error', 'Enter a contact: an email address or an https link.')];
      const contact = /^(mailto:|tel:|https:\/\/)/.test(c) ? c : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) ? `mailto:${c}` : '';
      if (!contact) return [msg('error', 'The contact must be an email address or an https link.')];
      if (!url(v.pol) || !url(v.enc) || !url(v.can)) return [msg('error', 'Links must start with https://.')];
      const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.e.trim());
      const exp = e ? new Date(Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]))) : null;
      if (!exp || Number.isNaN(exp.getTime())) return [msg('error', 'Enter a valid expiry date.')];
      if (exp <= ctx.now) return [msg('error', 'The expiry date must be in the future.')];
      const lines = [`Contact: ${contact}`, `Expires: ${exp.toISOString()}`];
      if (v.enc.trim()) lines.push(`Encryption: ${v.enc.trim()}`);
      if (v.pol.trim()) lines.push(`Policy: ${v.pol.trim()}`);
      if (v.lang.trim()) lines.push(`Preferred-Languages: ${v.lang.trim()}`);
      if (v.can.trim()) lines.push(`Canonical: ${v.can.trim()}`);
      return [out(lines.join('\n'), 'security.txt', 6)];
    },
    checks: [
      { includes: ['Contact: mailto:security@example.com', 'Expires: 2027-12-31T00:00:00.000Z', 'Preferred-Languages: en'] },
      { values: { e: '2020-01-01' }, includes: ['in the future'] },
      { values: { c: 'not valid' }, includes: ['email address or an https link'] },
    ],
    related: ['robots-txt-generator', 'sitemap-xml-generator'],
  }),
  SECURITY({
    slug: 'cookie-flags-builder',
    name: 'Set-Cookie Header Builder',
    title: 'Set-Cookie Builder: Secure, HttpOnly and SameSite Flags',
    desc: 'Build a Set-Cookie header with the Secure, HttpOnly and SameSite flags, a path and a lifetime, and see why each flag matters. Free and instant.',
    lead: 'Choose the cookie name, value and flags to get a Set-Cookie header.',
    about:
      'A cookie set by a server carries flags that decide how safe it is. Secure sends the cookie only over HTTPS, HttpOnly hides it from page scripts so a cross-site scripting bug cannot steal it, and SameSite controls whether it is sent on requests that start from other sites, which blocks most cross-site request forgery. This builder writes the header and applies the rule that SameSite set to None needs Secure. It builds text only, so test the cookie in your browser.',
    steps: ['Enter the cookie name and value.', 'Choose the lifetime and the flags.', 'Copy the header into your server code.'],
    faq: [
      [
        'What does HttpOnly do?',
        'It stops scripts running in the page from reading the cookie, so session identifiers cannot be stolen by injected code. The browser still sends it with requests.',
      ],
      [
        'Which SameSite value should I choose?',
        'Lax suits most session cookies, since it blocks cross-site posts but allows normal links. Strict is safer for sensitive actions, and None is for cookies used in embedded or third party contexts.',
      ],
      [
        'Why does SameSite None need Secure?',
        'Browsers refuse a None cookie that is not Secure, so the tool adds Secure for you. The cookie then travels only over HTTPS connections.',
      ],
      [
        'What if I set a lifetime of zero?',
        'Then no Max-Age is written, and the cookie lasts only for the browser session, disappearing when the browser is closed.',
      ],
    ],
    fields: [
      f.text('n', 'Name', 'session'),
      f.text('val', 'Value', 'abc123'),
      f.num('age', 'Lifetime in seconds (0 for a session cookie)', 86400, { min: 0, step: 60 }),
      f.text('p', 'Path', '/'),
      f.select('ss', 'SameSite', 'Lax', [
        ['Lax', 'Lax'],
        ['Strict', 'Strict'],
        ['None', 'None'],
      ]),
      f.check('sec', 'Secure', true),
      f.check('ho', 'HttpOnly', true),
    ],
    run: (v) => {
      const age = num(v.age);
      if (!/^[\w!#$%&'*+.^`|~-]+$/.test(v.n))
        return [msg('error', 'The name may use letters, digits and a few symbols, with no spaces, commas or semicolons.')];
      if (!/^[\w!#$%&'()*+./:<=>?@[\]^`{|}~-]*$/.test(v.val))
        return [msg('error', 'The value may not contain spaces, commas, semicolons, quotes or backslashes.')];
      if (!Number.isInteger(age) || age < 0 || !/^\/\S*$/.test(v.p))
        return [msg('error', 'Use a whole number of seconds, zero or more, and a path that starts with a slash.')];
      const secure = isOn(v.sec) || v.ss === 'None';
      const parts = [
        `${v.n}=${v.val}`,
        `Path=${v.p}`,
        ...(age > 0 ? [`Max-Age=${age}`] : []),
        ...(secure ? ['Secure'] : []),
        ...(isOn(v.ho) ? ['HttpOnly'] : []),
        `SameSite=${v.ss}`,
      ];
      return [
        out(`Set-Cookie: ${parts.join('; ')}`, 'Header', 2),
        ...(v.ss === 'None' && !isOn(v.sec) ? [msg('info', 'Secure was added because SameSite=None requires it.')] : []),
      ];
    },
    checks: [
      { includes: ['Set-Cookie: session=abc123; Path=/; Max-Age=86400; Secure; HttpOnly; SameSite=Lax'] },
      { values: { ss: 'None', sec: 'false', age: '0' }, includes: ['Set-Cookie: session=abc123; Path=/; Secure; HttpOnly; SameSite=None', 'Secure was added'] },
      { values: { n: 'a b' }, includes: ['no spaces'] },
    ],
    related: ['http-header-parser', 'cache-control-builder'],
  }),
  SECURITY({
    slug: 'cors-header-builder',
    name: 'CORS Header Builder',
    title: 'CORS Header Builder: Access-Control Headers for an API',
    desc: 'Build the Access-Control response headers for a cross-origin API from the allowed origin, methods, headers and credentials. Free and instant.',
    lead: 'Fill in the allowed origin, methods and headers to get the CORS response headers.',
    about:
      'Browsers block a page from reading responses from another origin unless the server allows it with Cross-Origin Resource Sharing headers. The key one names the allowed origin, and others list the methods and request headers, whether cookies may be sent and how long the browser may cache the answer to a preflight check. This builder writes the set. It refuses to combine a wildcard origin with credentials, which browsers also reject, and adds the Vary header when a single origin is named.',
    steps: ['Enter the allowed origin, or a star for any.', 'List the methods and headers.', 'Add the headers to your server responses.'],
    faq: [
      [
        'What is a preflight request?',
        'Before certain cross-origin requests the browser sends an OPTIONS request to ask what is allowed. The server answers with the headers this tool builds.',
      ],
      [
        'Why can I not use a star with credentials?',
        "Letting any site send your visitors' cookies to your API would be unsafe, so browsers refuse that combination and require one named origin.",
      ],
      [
        'What does Vary Origin do?',
        'It tells caches that the response depends on the Origin header, so a cached answer for one site is not served to another.',
      ],
      [
        'Is CORS a security feature for my server?',
        "No. It protects visitors' browsers, not your server, which still receives requests from anywhere. Protect the API itself with authentication.",
      ],
    ],
    fields: [
      f.text('o', 'Allowed origin', 'https://app.example.com'),
      f.text('m', 'Allowed methods', 'GET, POST, OPTIONS'),
      f.text('h', 'Allowed request headers', 'Content-Type, Authorization'),
      f.check('c', 'Allow credentials (cookies)', false),
      f.num('age', 'Preflight cache (seconds)', 600, { min: 0, max: 86400, step: 60 }),
    ],
    run: (v) => {
      const o = v.o.trim();
      const age = num(v.age);
      if (!/^(\*|https?:\/\/[^\s/]+)$/.test(o)) return [msg('error', 'The origin must be a star or an address such as https://app.example.com, with no path.')];
      if (o === '*' && isOn(v.c)) return [msg('error', 'A star origin cannot be combined with credentials. Name one origin instead.')];
      if (!Number.isInteger(age) || age < 0 || age > 86400) return [msg('error', 'The cache time must be a whole number of seconds from 0 to 86400.')];
      const l = [
        `Access-Control-Allow-Origin: ${o}`,
        ...(o !== '*' ? ['Vary: Origin'] : []),
        ...(v.m.trim() ? [`Access-Control-Allow-Methods: ${v.m.trim()}`] : []),
        ...(v.h.trim() ? [`Access-Control-Allow-Headers: ${v.h.trim()}`] : []),
        ...(isOn(v.c) ? ['Access-Control-Allow-Credentials: true'] : []),
        `Access-Control-Max-Age: ${age}`,
      ];
      return [out(l.join('\n'), 'Response headers', 6)];
    },
    checks: [
      {
        includes: [
          'Access-Control-Allow-Origin: https://app.example.com',
          'Vary: Origin',
          'Access-Control-Allow-Methods: GET, POST, OPTIONS',
          'Access-Control-Max-Age: 600',
        ],
      },
      { values: { o: '*', c: 'true' }, includes: ['cannot be combined with credentials'] },
      { values: { o: 'example.com' }, includes: ['must be a star'] },
    ],
    related: ['http-header-parser', 'cookie-flags-builder'],
  }),
];

export const TIME_R = [
  TIME({
    slug: 'us-federal-holidays',
    name: 'US Federal Holidays by Year',
    title: 'US Federal Holidays by Year: Dates and Weekdays',
    desc: 'List the eleven US federal holidays for any year from 1971, with the date and weekday of each, worked out from the rules. Free and instant.',
    lead: 'Enter a year to see the dates of the eleven federal holidays.',
    about:
      'The United States has eleven federal holidays, set by law. Some fall on a fixed date, such as 4 July and 25 December, and others on a weekday of a month, such as the fourth Thursday of November for Thanksgiving. The tool works the dates out from these rules for any year from 1971, when the Monday holiday law took effect. When a fixed holiday falls on a weekend, the day it is observed by federal offices moves, and this list shows the actual date, not the observed day.',
    steps: ['Enter a year.', 'Read the dates and weekdays.', 'Check observed days on the official calendar of the Office of Personnel Management.'],
    faq: [
      [
        'What if a holiday falls on a weekend?',
        'Federal offices observe a Saturday holiday on the Friday before and a Sunday holiday on the Monday after. This list gives the actual date, not the observed day.',
      ],
      [
        'Which holidays move every year?',
        'Martin Luther King Jr. Day, Presidents Day, Memorial Day, Labor Day, Columbus Day and Thanksgiving fall on a set weekday of a month, so their dates change.',
      ],
      [
        'When did Juneteenth become a federal holiday?',
        'In 2021. Years before that did not have it, so the tool lists it from 2021 only, and the list has ten holidays for earlier years.',
      ],
      [
        'Are these also bank holidays?',
        'The Federal Reserve follows a similar list, but private employers and states choose their own days, so check with your own employer or state.',
      ],
    ],
    fields: [f.num('y', 'Year', 2026, { min: 1971, max: 2100, step: 1 })],
    run: (v) => {
      const y = num(v.y);
      if (!Number.isInteger(y) || y < 1971 || y > 2100) return [msg('error', 'Enter a year from 1971 to 2100.')];
      const dow = (m: number, d: number): number => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      const nth = (m: number, wd: number, n: number): number => 1 + ((wd - dow(m, 1) + 7) % 7) + 7 * (n - 1);
      const last = (m: number, wd: number): number => {
        const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
        return dim - ((dow(m, dim) - wd + 7) % 7);
      };
      const list: [string, number, number][] = [
        ["New Year's Day", 1, 1],
        ['Martin Luther King Jr. Day', 1, nth(1, 1, 3)],
        ["Presidents' Day", 2, nth(2, 1, 3)],
        ['Memorial Day', 5, last(5, 1)],
        ...(y >= 2021 ? ([['Juneteenth', 6, 19]] as [string, number, number][]) : []),
        ['Independence Day', 7, 4],
        ['Labor Day', 9, nth(9, 1, 1)],
        ['Columbus Day', 10, nth(10, 1, 2)],
        ['Veterans Day', 11, 11],
        ['Thanksgiving Day', 11, nth(11, 4, 4)],
        ['Christmas Day', 12, 25],
      ];
      return [
        {
          kind: 'table',
          head: ['Holiday', 'Date', 'Weekday'],
          rows: list.map(([n, m, d]) => [n, `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, DAYS[dow(m, d)]]),
        },
      ];
    },
    checks: [
      {
        includes: [
          'Martin Luther King Jr. Day\t2026-01-19\tMonday',
          'Memorial Day\t2026-05-25\tMonday',
          'Independence Day\t2026-07-04\tSaturday',
          'Labor Day\t2026-09-07\tMonday',
          'Thanksgiving Day\t2026-11-26\tThursday',
        ],
      },
      { values: { y: '2020' }, includes: ['Thanksgiving Day\t2020-11-26'] },
      { values: { y: '1960' }, includes: ['1971 to 2100'] },
    ],
    related: ['nth-weekday-finder', 'easter-date-calculator'],
  }),
];

export const DESIGN_R = [
  DESIGN({
    slug: 'triadic-color-generator',
    name: 'Triadic Color Generator',
    title: 'Triadic Color Generator: Three Colors Evenly Spaced',
    desc: 'Find the two other colours of a triadic scheme by turning the hue of a base colour by 120 and 240 degrees. Free, private and instant.',
    lead: 'Choose a base colour to get the other two colours of its triadic scheme.',
    about:
      'A triadic colour scheme uses three colours spaced evenly around the colour wheel, 120 degrees apart. It is vivid and balanced, because the three hues are as different as possible while still forming a set. Red, green and blue make one such scheme. The tool turns the hue of your base colour by 120 and 240 degrees and keeps its saturation and lightness, then shows the three colours as swatches with their hex codes. Use one colour as dominant and the others as accents.',
    steps: ['Choose a base colour.', 'Read the other two colours.', 'Use one as the main colour and the others as accents.'],
    faq: [
      [
        'What is a triadic scheme?',
        'Three colours spaced evenly, a third of the way round the colour wheel from each other. It gives strong contrast with a balanced feel.',
      ],
      [
        'How do I use three strong colours?',
        'Let one dominate and use the other two sparingly as accents, since three full-strength colours of equal weight can look overwhelming.',
      ],
      [
        'Does it keep lightness and saturation?',
        'Yes. Only the hue is rotated, so all three colours share the same lightness and saturation as your base colour.',
      ],
      ['What about colours that are grey?', 'A grey has no hue, so rotating it changes nothing. All three results will be the same grey.'],
    ],
    fields: [f.color('c', 'Base colour', '#ff0000')],
    run: (v) => {
      const m = /^#?([0-9a-f]{6})$/i.exec(v.c.trim());
      if (!m) return [msg('error', 'Enter a six-digit hex colour such as #ff0000.')];
      const rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
      const mx = Math.max(...rgb);
      const mn = Math.min(...rgb);
      const l = (mx + mn) / 2;
      const d = mx - mn;
      const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
      const h =
        d === 0
          ? 0
          : mx === rgb[0]
            ? 60 * (((rgb[1] - rgb[2]) / d + 6) % 6)
            : mx === rgb[1]
              ? 60 * ((rgb[2] - rgb[0]) / d + 2)
              : 60 * ((rgb[0] - rgb[1]) / d + 4);
      const toHex = (hh: number): string => {
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
        const k = l - c / 2;
        const seg = Math.floor((((hh % 360) + 360) % 360) / 60);
        const p = [
          [c, x, 0],
          [x, c, 0],
          [0, c, x],
          [0, x, c],
          [x, 0, c],
          [c, 0, x],
        ][seg];
        return hexOf(p.map((q) => (q + k) * 255));
      };
      const cols = [`#${m[1].toLowerCase()}`, toHex(h + 120), toHex(h + 240)];
      return [...cols.map((c) => ({ kind: 'swatch', color: c, label: c }) as Block), stats(['Base', cols[0]], ['Second', cols[1]], ['Third', cols[2]])];
    },
    checks: [{ includes: ['Base: #ff0000', 'Second: #00ff00', 'Third: #0000ff'] }, { values: { c: 'red' }, includes: ['six-digit hex colour'] }],
    related: ['complementary-colors', 'color-palette-generator'],
  }),
  DESIGN({
    slug: 'hsl-to-hex-converter',
    name: 'HSL to Hex Converter',
    title: 'HSL to Hex Converter: Hue, Saturation, Lightness to Hex',
    desc: 'Convert a colour from hue, saturation and lightness to a hex code and RGB values, with a swatch to check it. Free, private and instant.',
    lead: 'Enter hue, saturation and lightness to get the hex code and the RGB values.',
    about:
      'HSL describes a colour by its hue as an angle on the colour wheel from 0 to 360 degrees, its saturation as a percentage and its lightness as a percentage. It is easy to adjust by hand, since lightening a colour only means raising one number. CSS accepts HSL directly, but design tools, email and many systems still ask for hex. The tool converts your values to a six digit hex code and shows the matching RGB numbers, so you can copy the form you need.',
    steps: ['Enter the hue, saturation and lightness.', 'Read the hex code and RGB values.', 'Copy the form your tool wants.'],
    faq: [
      ['What are the ranges?', 'Hue from 0 to 360 degrees, with 0 red, 120 green and 240 blue, and saturation and lightness from 0 to 100 percent.'],
      [
        'Why use HSL instead of hex?',
        'It is easier to reason about. To make a colour lighter or duller you change one number, while in hex all three channels would have to change together.',
      ],
      [
        'What does lightness 50 mean?',
        'A pure, fully coloured shade. Lower values mix in black and higher values mix in white, so 0 is always black and 100 is always white.',
      ],
      [
        'Is the conversion exact?',
        'The hex code is rounded to the nearest whole value of each channel, since hex holds 256 steps per channel, so converting back may differ by a unit.',
      ],
    ],
    fields: [
      f.num('h', 'Hue (0 to 360)', 210, { min: 0, max: 360, step: 1 }),
      f.num('s', 'Saturation (%)', 50, { min: 0, max: 100, step: 1 }),
      f.num('l', 'Lightness (%)', 40, { min: 0, max: 100, step: 1 }),
    ],
    run: (v) => {
      const [h, s, l] = [num(v.h), num(v.s) / 100, num(v.l) / 100];
      if (!(h >= 0 && h <= 360) || !(s >= 0 && s <= 1) || !(l >= 0 && l <= 1)) return [msg('error', 'Use a hue from 0 to 360 and percentages from 0 to 100.')];
      const c = (1 - Math.abs(2 * l - 1)) * s;
      const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
      const m = l - c / 2;
      const p = [
        [c, x, 0],
        [x, c, 0],
        [0, c, x],
        [0, x, c],
        [x, 0, c],
        [c, 0, x],
      ][Math.min(5, Math.floor(h / 60))];
      const rgb = p.map((q) => Math.round((q + m) * 255));
      return [{ kind: 'swatch', color: hexOf(rgb), label: hexOf(rgb) } as Block, stats(['Hex', hexOf(rgb)], ['RGB', `rgb(${rgb.join(', ')})`])];
    },
    checks: [
      { includes: ['Hex: #336699', 'RGB: rgb(51, 102, 153)'] },
      { values: { h: '0', s: '100', l: '50' }, includes: ['Hex: #ff0000'] },
      { values: { l: '101' }, includes: ['0 to 100'] },
    ],
    related: ['hex-to-hsl', 'color-converter'],
  }),
];

export const BUSINESS_Q = [
  BUSINESS({
    slug: 'overtime-pay-calculator',
    name: 'Overtime Pay Calculator',
    title: 'Overtime Pay Calculator: Regular and Time-and-a-Half Pay',
    desc: 'Work out total pay from an hourly rate, regular hours, overtime hours and the overtime multiplier, such as time and a half. Free and instant.',
    lead: 'Enter the hourly rate, the hours worked and the overtime multiplier to see the pay.',
    about:
      'Overtime is paid at a higher rate for hours beyond the regular week, often one and a half times the normal hourly rate, called time and a half, and sometimes double. The tool multiplies your regular hours by the hourly rate, your overtime hours by the rate and the multiplier, and adds the two. With 20 an hour, 40 regular hours and 10 overtime hours at 1.5, the pay is 800 plus 300, or 1,100. Rules on who qualifies and when differ by country and contract.',
    steps: ['Enter the hourly rate.', 'Enter the regular and overtime hours and the multiplier.', 'Read the pay.'],
    faq: [
      ['What is time and a half?', 'Overtime paid at 1.5 times the normal hourly rate. A worker on 20 an hour earns 30 an hour for each overtime hour.'],
      [
        'When does overtime start?',
        'It depends on the law and the contract. In the United States federal law sets it at hours beyond 40 a week for covered workers, and other places use daily limits.',
      ],
      [
        'Is overtime pay taxed differently?',
        'It is taxed as ordinary income. Larger paychecks can be withheld at a higher rate, which is adjusted when you file your return, so the final tax is not higher.',
      ],
      [
        'Are salaried workers entitled to overtime?',
        'Sometimes. Rules depend on the job and the salary level, so check your local labour law or ask your employer.',
      ],
    ],
    fields: [
      f.num('r', 'Hourly rate ($)', 20, { min: 0, step: 0.5 }),
      f.num('reg', 'Regular hours', 40, { min: 0, step: 1 }),
      f.num('ot', 'Overtime hours', 10, { min: 0, step: 1 }),
      f.num('x', 'Overtime multiplier', 1.5, { min: 1, max: 4, step: 0.25 }),
    ],
    run: (v) => {
      const [r, reg, ot, x] = [num(v.r), num(v.reg), num(v.ot), num(v.x)];
      if (!(r >= 0) || !(reg >= 0) || !(ot >= 0) || !(x >= 1 && x <= 4))
        return [msg('error', 'Enter rate and hours of zero or more and a multiplier from 1 to 4.')];
      return [stats(['Regular pay', money(r * reg)], ['Overtime pay', money(r * x * ot)], ['Total pay', money(r * reg + r * x * ot)])];
    },
    checks: [{ includes: ['Regular pay: $800.00', 'Overtime pay: $300.00', 'Total pay: $1,100.00'] }, { values: { x: '0.5' }, includes: ['1 to 4'] }],
    related: ['hourly-to-annual-salary', 'salary-to-hourly-converter'],
  }),
  BUSINESS({
    slug: 'return-on-equity-calculator',
    name: 'Return on Equity Calculator',
    title: 'Return on Equity Calculator Using Average Equity',
    desc: 'Work out return on equity, net income divided by average shareholders equity, from the opening and closing equity of the year. Free and instant.',
    lead: 'Enter net income and the opening and closing equity to see the return on equity.',
    about:
      "Return on equity shows how much profit a company makes for each dollar of its owners' money. It is net income divided by shareholders equity, and analysts usually use the average of the opening and closing equity so that growth during the year is fairly reflected. Net income of 150,000 on average equity of 1,000,000 is a return of 15 percent. A higher figure is better, but heavy borrowing can raise it while adding risk, so read it with the debt ratio.",
    steps: ['Enter net income for the year.', 'Enter equity at the start and the end of the year.', 'Read the return on equity.'],
    faq: [
      [
        'What is a good return on equity?',
        'Many investors look for 15 percent or more, though it varies by industry. Compare a company with its peers over several years, not one year alone.',
      ],
      [
        'Why use average equity?',
        'Equity changes during the year as profit is kept or paid out, so the average of the start and end matches the profit earned over the whole year better.',
      ],
      [
        'Can debt inflate the figure?',
        'Yes. A company that borrows a lot has less equity, which raises the ratio without making it more profitable. Compare it with the debt-to-equity ratio.',
      ],
      [
        'What if equity is negative?',
        'The ratio is not meaningful, since a negative base reverses the sign logic. Look at other measures such as cash flow or return on assets.',
      ],
    ],
    fields: [
      f.num('ni', 'Net income ($)', 150000, { step: 1000 }),
      f.num('e0', 'Equity at the start ($)', 900000, { min: 0, step: 1000 }),
      f.num('e1', 'Equity at the end ($)', 1100000, { min: 0, step: 1000 }),
    ],
    run: (v) => {
      const [ni, e0, e1] = [num(v.ni), num(v.e0), num(v.e1)];
      if (!Number.isFinite(ni) || !(e0 >= 0) || !(e1 >= 0) || e0 + e1 <= 0)
        return [msg('error', 'Enter net income and equity figures of zero or more, not both zero.')];
      const avg = (e0 + e1) / 2;
      return [stats(['Average equity', money(avg)], ['Return on equity', `${r4((ni / avg) * 100)}%`])];
    },
    checks: [{ includes: ['Average equity: $1,000,000.00', 'Return on equity: 15%'] }, { values: { e0: '0', e1: '0' }, includes: ['not both zero'] }],
    related: ['debt-to-equity-calculator', 'roi-quick-calculator'],
  }),
  BUSINESS({
    slug: 'interest-coverage-ratio-calculator',
    name: 'Interest Coverage Ratio Calculator',
    title: 'Interest Coverage Ratio Calculator: Can Earnings Cover Debt?',
    desc: 'Work out the interest coverage ratio, earnings before interest and tax divided by interest expense, with a plain reading of the result. Free.',
    lead: 'Enter earnings before interest and tax and the interest expense to test debt safety.',
    about:
      "The interest coverage ratio shows how many times a company's operating earnings could pay its interest bill. It is earnings before interest and tax, often called EBIT, divided by interest expense. A ratio of 5 means earnings are five times the interest owed. Lenders watch it closely, and a ratio below 1.5 is often seen as a warning, because a small fall in earnings could leave the company unable to pay. The tool also gives a plain reading of the ratio.",
    steps: ['Enter EBIT for the period.', 'Enter the interest expense for the same period.', 'Read the ratio and the reading.'],
    faq: [
      [
        'What is a healthy ratio?',
        'Above 3 is generally comfortable and below 1.5 is a warning, but stable businesses with predictable income can run lower than those with volatile earnings.',
      ],
      [
        'What does a ratio below 1 mean?',
        'Operating earnings do not cover the interest due. The company must use cash, borrow more or sell assets to keep paying, which cannot go on for long.',
      ],
      ['What is EBIT?', 'Earnings before interest and tax: revenue less operating costs, before interest on debt and income tax are taken off.'],
      [
        'Can it be negative?',
        'Yes, when EBIT is negative because the company makes an operating loss. The ratio then shows that earnings do not cover interest at all.',
      ],
    ],
    fields: [f.num('ebit', 'EBIT ($)', 500000, { step: 10000 }), f.num('int', 'Interest expense ($)', 100000, { min: 0.01, step: 1000 })],
    run: (v) => {
      const [e, i] = [num(v.ebit), num(v.int)];
      if (!Number.isFinite(e) || !(i > 0)) return [msg('error', 'Enter EBIT and an interest expense above zero.')];
      const r = e / i;
      return [
        stats(
          ['Interest coverage ratio', r4(r)],
          ['Reading', r < 1 ? 'Earnings do not cover interest' : r < 1.5 ? 'Weak' : r < 3 ? 'Adequate' : 'Comfortable'],
        ),
      ];
    },
    checks: [
      { includes: ['Interest coverage ratio: 5', 'Reading: Comfortable'] },
      { values: { ebit: '120000' }, includes: ['Interest coverage ratio: 1.2', 'Reading: Weak'] },
      { values: { int: '0' }, includes: ['above zero'] },
    ],
    related: ['debt-to-equity-calculator', 'current-ratio-calculator'],
  }),
];

export const GENERATORS_K = [
  GEN({
    slug: 'random-username-generator',
    name: 'Random Username Generator',
    title: 'Random Username Generator: Handles With a Number',
    desc: 'Generate random usernames made of an adjective, a noun and an optional number, in camel case or with underscores. Free, private and instant.',
    lead: 'Choose a style and how many names you want, and get a list of fresh usernames.',
    about:
      'A good username is easy to type, easy to remember and not already taken. The tool builds names by pairing an adjective with a noun, such as BraveOtter, and adding a short number if you want, which makes a clash with an existing account less likely. You can pick camel case or underscores. Every name is built from word lists in your browser using the secure random source, so nothing is sent anywhere. Always check that a name is free on the site you want.',
    steps: ['Choose the style and the number of names.', 'Press generate for a new list.', 'Check that your favourite is free on the site.'],
    faq: [
      [
        'Are the names unique?',
        'They are random, not reserved. Two people could get the same one, and a site may already have it, so check availability on the service itself.',
      ],
      [
        'Why add a number?',
        'It makes a clash with an existing account far less likely. Turn it off for a cleaner look, then try more names until one is free.',
      ],
      ['Are they safe to use?', 'They contain no personal details, which is good for privacy, but a username is not a secret, so never use it as a password.'],
      ['Can I choose the words?', 'Not here. The lists are fixed, so generate again for new combinations, or use the word generator and combine your own.'],
    ],
    fields: [
      f.num('n', 'How many', 5, { min: 1, max: 50, step: 1 }),
      f.select('style', 'Style', 'camel', [
        ['camel', 'BraveOtter'],
        ['snake', 'brave_otter'],
      ]),
      f.check('num', 'Add a number', true),
    ],
    run: (v, ctx) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 1 || n > 50) return [msg('error', 'Enter a whole number from 1 to 50.')];
      const adj = [
        'brave',
        'calm',
        'clever',
        'cosmic',
        'crisp',
        'eager',
        'fuzzy',
        'gentle',
        'happy',
        'jolly',
        'keen',
        'lucky',
        'mellow',
        'nimble',
        'proud',
        'quiet',
        'rapid',
        'sunny',
        'swift',
        'witty',
      ];
      const noun = [
        'otter',
        'falcon',
        'maple',
        'comet',
        'panda',
        'river',
        'lantern',
        'badger',
        'harbor',
        'meadow',
        'pebble',
        'raven',
        'summit',
        'willow',
        'zebra',
        'orchid',
        'fjord',
        'glacier',
        'tiger',
        'beacon',
      ];
      const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
      const items = Array.from({ length: n }, () => {
        const a = adj[ctx.int(adj.length)];
        const b = noun[ctx.int(noun.length)];
        const d = isOn(v.num) ? String(10 + ctx.int(90)) : '';
        return v.style === 'snake' ? `${a}_${b}${d ? `_${d}` : ''}` : `${cap(a)}${cap(b)}${d}`;
      });
      return [{ kind: 'list', label: 'Usernames', items, copy: true }, msg('info', NOW_NOTE)];
    },
    checks: [{ includes: ['Sample at build time; press the button for a new set'] }, { values: { n: '0' }, includes: ['1 to 50'] }],
    related: ['random-name-generator', 'random-word-generator'],
  }),
  GEN({
    slug: 'random-math-problem-generator',
    name: 'Random Math Problem Generator',
    title: 'Random Math Problem Generator for Practice Sheets',
    desc: 'Generate random addition, subtraction, multiplication or division problems up to a number you choose, with an answer key. Free and instant.',
    lead: 'Choose an operation and a size to get a practice sheet with an answer key.',
    about:
      'Short daily practice builds speed and confidence with arithmetic. The tool creates random problems for addition, subtraction, multiplication or division, with numbers up to the limit you set, and a matching answer key. Subtraction never gives a negative result, and division problems always have whole-number answers, so they suit children learning facts. Press generate again for a new sheet. Everything is made in your browser using the secure random source, so no data leaves your device.',
    steps: ['Choose the operation, the largest number and how many problems.', 'Press generate.', 'Print or copy the sheet, and keep the answer key apart.'],
    faq: [
      [
        'Do the problems repeat?',
        'They can, since each is chosen at random, and short sheets with small numbers repeat more often. Raise the limit or generate again for variety.',
      ],
      [
        'Are division answers whole numbers?',
        'Yes. The tool picks the answer first and multiplies, so every division problem divides exactly with no remainder.',
      ],
      [
        'What is a good limit for beginners?',
        'Ten or twenty for addition and subtraction, and twelve for times tables, then increase as the facts become automatic.',
      ],
      ['Can I print the sheet?', 'Copy the lists into a document and print that. The answer key is a separate list so you can keep it out of sight.'],
    ],
    fields: [
      f.select('op', 'Operation', 'add', [
        ['add', 'Addition'],
        ['sub', 'Subtraction'],
        ['mul', 'Multiplication'],
        ['div', 'Division'],
      ]),
      f.num('max', 'Largest number', 12, { min: 2, max: 1000, step: 1 }),
      f.num('n', 'How many problems', 10, { min: 1, max: 50, step: 1 }),
    ],
    run: (v, ctx) => {
      const [mx, n] = [num(v.max), num(v.n)];
      if (!Number.isInteger(mx) || mx < 2 || mx > 1000 || !Number.isInteger(n) || n < 1 || n > 50)
        return [msg('error', 'Use a largest number from 2 to 1000 and 1 to 50 problems.')];
      const probs: string[] = [];
      const ans: string[] = [];
      for (let i = 0; i < n; i++) {
        let a = ctx.int(mx) + 1;
        let b = ctx.int(mx) + 1;
        if (v.op === 'sub' && b > a) [a, b] = [b, a];
        if (v.op === 'div') {
          const q = ctx.int(mx) + 1;
          a = b * q;
          probs.push(`${i + 1}. ${a} ÷ ${b} =`);
          ans.push(`${i + 1}. ${q}`);
          continue;
        }
        const sym = v.op === 'add' ? '+' : v.op === 'sub' ? '−' : '×';
        probs.push(`${i + 1}. ${a} ${sym} ${b} =`);
        ans.push(`${i + 1}. ${v.op === 'add' ? a + b : v.op === 'sub' ? a - b : a * b}`);
      }
      return [
        { kind: 'list', label: 'Problems', items: probs, copy: true },
        { kind: 'list', label: 'Answer key', items: ans, copy: true },
        msg('info', NOW_NOTE),
      ];
    },
    checks: [{ includes: ['Sample at build time; press the button for a new set'] }, { values: { max: '1' }, includes: ['2 to 1000'] }],
    related: ['random-number-generator', 'dice-roller'],
  }),
];
