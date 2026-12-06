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
const FILES = makeTool('files');
const SOCIAL = makeTool('social');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const iso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const parseHex = (s: string): number[] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const toHex = (c: number[]): string => `#${c.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('')}`;
const dateField = (name: string, label: string, value: string): ToolField => ({ name, label, type: 'date', default: value }) as ToolField;
const parseDate = (s: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(2000, mo - 1, d));
  t.setUTCFullYear(y);
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? t.getTime() : null;
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const TEXT_L = [
  TEXT({
    slug: 'alternating-case-converter',
    name: 'Alternating Case Converter',
    title: 'Alternating Case Converter: Make tExT lIkE tHiS',
    desc: 'Convert text to alternating case, switching between lower and upper case on every letter. Free, private and instant.',
    lead: 'Type text and get it back with the letters alternating between lower and upper case.',
    about:
      'Alternating case, sometimes called sponge case, switches between lower and upper case on every letter, so hello world becomes hElLo wOrLd. It is used online for a mocking or sarcastic tone and for playful headings. The tool counts only letters, so spaces and punctuation do not change the pattern, and you can choose whether the first letter is lower case or upper case.',
    steps: ['Type or paste your text.', 'Choose the first letter case.', 'Copy the result.'],
    faq: [
      [
        'Where does this style come from?',
        'It spread through internet memes as a way of writing in a mocking voice. It has no place in formal writing, and is hard to read at length.',
      ],
      [
        'Do spaces and punctuation affect the pattern?',
        'No. Only letters are counted, so the alternation carries on across a space without a break, and numbers and symbols are left alone.',
      ],
      [
        'Can I start with a capital letter?',
        'Yes. Choose upper case first and the first letter is a capital, then the next lower case, and so on through the text.',
      ],
      [
        'Is it accessible for screen readers?',
        'Poorly. Some screen readers spell out mixed-case words letter by letter, so avoid it for anything that people need to understand quickly.',
      ],
    ],
    fields: [
      f.area('t', 'Text', 'hello world', { rows: 4 }),
      f.select('first', 'First letter', 'lower', [
        ['lower', 'Lower case'],
        ['upper', 'Upper case'],
      ]),
    ],
    run: (v) => {
      let i = 0;
      const firstUpper = v.first === 'upper';
      return [
        out([...v.t].map((c) => (/\p{L}/u.test(c) ? ((i++ % 2 === 0) === firstUpper ? c.toUpperCase() : c.toLowerCase()) : c)).join(''), 'Alternating case', 4),
      ];
    },
    checks: [{ includes: ['hElLo WoRlD'] }, { values: { first: 'upper' }, includes: ['HeLlO wOrLd'] }],
    related: ['fancy-text-generator', 'leetspeak-converter'],
  }),
];

export const DEVELOPER_J = [
  DEV({
    slug: 'binary-bit-viewer',
    name: 'Binary Bit Viewer',
    title: 'Binary Bit Viewer: See the 32 Bits of a Number',
    desc: 'Show a whole number as 32 binary digits in groups of eight, with its hex value and the count of set bits. Free and instant.',
    lead: 'Enter a whole number from 0 to 4,294,967,295 to see it as 32 bits.',
    about:
      'Inside a computer a number is a row of bits, each either 0 or 1. The tool writes your number as 32 bits in four groups of eight, the size of a byte, so you can see which bits are set. It also gives the hexadecimal form and the number of ones, known as the population count. This helps when working with flags, masks, permissions and network addresses.',
    steps: ['Enter a whole number.', 'Read the 32 bits and the hex form.', 'Check which bits are set.'],
    faq: [
      [
        'Why 32 bits?',
        'It is the size of the most common integer in programming and of an IPv4 address, so it covers the numbers people most often inspect, up to about 4.29 billion.',
      ],
      [
        'What is the set bit count?',
        'The number of ones in the binary form, also called the population count or Hamming weight. It is used in checksums, compression and puzzles.',
      ],
      [
        'How do I read the bit positions?',
        'The right-most bit is position 0 and is worth 1, the next is worth 2, then 4, 8 and so on, each worth double the one to its right.',
      ],
      [
        'What about negative numbers?',
        "They are stored in two's complement, which this tool does not show. Enter a number from 0 up, or work out the complement by hand.",
      ],
    ],
    fields: [f.num('n', 'Whole number', 5, { min: 0, max: 4294967295, step: 1 })],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 0 || n > 4294967295) return [msg('error', 'Enter a whole number from 0 to 4294967295.')];
      const bits = n.toString(2).padStart(32, '0');
      return [
        stats(
          ['Binary', bits.match(/.{8}/g)!.join(' ')],
          ['Hex', `0x${n.toString(16).toUpperCase().padStart(8, '0')}`],
          ['Set bits', String([...bits].filter((b) => b === '1').length)],
        ),
      ];
    },
    checks: [
      { includes: ['Binary: 00000000 00000000 00000000 00000101', 'Hex: 0x00000005', 'Set bits: 2'] },
      { values: { n: '255' }, includes: ['00000000 00000000 00000000 11111111', 'Set bits: 8'] },
      { values: { n: '-1' }, includes: ['0 to 4294967295'] },
    ],
    related: ['bitwise-calculator', 'ip-to-integer'],
  }),
  DEV({
    slug: 'cache-control-builder',
    name: 'Cache-Control Header Builder',
    title: 'Cache-Control Header Builder for Web Servers',
    desc: 'Build a Cache-Control HTTP header from the visibility, the max age and the immutable flag. Free, private and instant.',
    lead: 'Choose how a response may be cached and get the header line to add to your server.',
    about:
      "The Cache-Control header tells browsers and shared caches how long they may keep a response. Public means any cache may store it, private limits it to the visitor's own browser, and no-store forbids saving it at all. The max-age value is the number of seconds it stays fresh. Files with a hash in their name can be marked immutable, so the browser never asks again.",
    steps: ['Choose the cache mode.', 'Enter the max age in seconds.', 'Copy the header into your server settings.'],
    faq: [
      [
        'What is the difference between public and private?',
        "Public lets shared caches such as a CDN store the response. Private is for content tied to one visitor, which only that visitor's browser may keep.",
      ],
      [
        'When should I use no-store?',
        'For sensitive pages such as account and payment screens, where no copy should ever be left on disk or in a shared cache.',
      ],
      [
        'What does immutable do?',
        'It tells the browser the file will never change at that address, so it skips revalidation even on a reload. Use it only for files named with a content hash.',
      ],
      [
        'How long should max-age be?',
        'A year, 31536000 seconds, for hashed assets, and a short time or none for HTML pages that change. Shorter values let updates reach visitors sooner.',
      ],
    ],
    fields: [
      f.select('mode', 'Mode', 'public', [
        ['public', 'Public'],
        ['private', 'Private'],
        ['no-store', 'No store'],
      ]),
      f.num('age', 'Max age (seconds)', 3600, { min: 0, step: 60 }),
      f.check('imm', 'Immutable', false),
    ],
    run: (v) => {
      if (v.mode === 'no-store') return [out('Cache-Control: no-store', 'Header', 2)];
      const age = Math.floor(num(v.age));
      if (!(age >= 0)) return [msg('error', 'Enter a max age of zero or more seconds.')];
      return [out(`Cache-Control: ${v.mode}, max-age=${age}${isOn(v.imm) ? ', immutable' : ''}`, 'Header', 2)];
    },
    checks: [
      { includes: ['Cache-Control: public, max-age=3600'] },
      { values: { mode: 'private', imm: 'true', age: '31536000' }, includes: ['Cache-Control: private, max-age=31536000, immutable'] },
      { values: { mode: 'no-store' }, includes: ['Cache-Control: no-store'] },
    ],
    related: ['http-status-codes', 'gitignore-generator'],
  }),
];

export const DATA_I = [
  DATA({
    slug: 'weighted-mean-tool',
    name: 'Weighted Mean Tool',
    title: 'Weighted Mean Tool: Weighted Average of Values and Weights',
    desc: 'Work out a weighted average from lines of value and weight pairs, such as marks and credit hours. Free, private and instant.',
    lead: 'Enter one value and weight per line, such as 90:3, and get the weighted average.',
    about:
      'In a weighted average some values count for more than others. Each value is multiplied by its weight, the products are added up and the sum is divided by the total weight. A mark of 90 worth 3 credits and a mark of 80 worth 2 give 86, not the plain average of 85. Use it for course grades, portfolio returns, price indexes and any average where the items differ in importance.',
    steps: ['Enter one value and weight per line.', 'Read the weighted average.', 'Compare it with the simple average.'],
    faq: [
      [
        'How is a weighted average calculated?',
        'Multiply each value by its weight, add the products, and divide by the sum of the weights. Values with larger weights pull the result towards them.',
      ],
      ['How do I write the pairs?', 'Put a colon, space or comma between the value and the weight, one pair to a line, for example 90:3 or 80 2.'],
      [
        'Do the weights have to add up to 100?',
        'No. They can be any positive numbers, such as credits or quantities, because the sum is divided by the total weight.',
      ],
      ['When does it equal the simple average?', 'When every weight is the same. Then no value counts for more than another, and the two averages agree.'],
    ],
    fields: [f.area('t', 'Value and weight per line', '90:3\n80:2', { rows: 5, mono: true })],
    run: (v) => {
      const rows = v.t
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => l.split(/[:\s,]+/).map(Number));
      if (!rows.length) return [msg('info', 'Enter at least one line.')];
      if (rows.some((r) => r.length !== 2 || !r.every(Number.isFinite))) return [msg('error', 'Each line needs exactly two numbers: a value and a weight.')];
      const tw = rows.reduce((a, r) => a + r[1], 0);
      if (!(tw > 0)) return [msg('error', 'The weights must add up to more than zero.')];
      return [
        stats(
          ['Weighted average', r4(rows.reduce((a, r) => a + r[0] * r[1], 0) / tw)],
          ['Total weight', r4(tw)],
          ['Simple average', r4(rows.reduce((a, r) => a + r[0], 0) / rows.length)],
        ),
      ];
    },
    checks: [{ includes: ['Weighted average: 86', 'Total weight: 5', 'Simple average: 85'] }, { values: { t: '5' }, includes: ['exactly two numbers'] }],
    related: ['number-list-statistics', 'geometric-mean-calculator'],
  }),
  DATA({
    slug: 'mode-finder',
    name: 'Mode Finder',
    title: 'Mode Finder: The Most Common Value in a List',
    desc: 'Find the mode of a list of numbers, the value or values that appear most often, and how many times. Free, private and instant.',
    lead: 'Paste numbers and see which value occurs most often.',
    about:
      'The mode is the value that appears most often in a list. Some lists have two or more modes when several values tie for the highest count, and a list where every value is different has no mode. Unlike the mean and the median, the mode works for data that falls in categories, and it is the right answer to what is the most common size or score.',
    steps: ['Paste your numbers.', 'Read the mode or modes.', 'Note how many times they appear.'],
    faq: [
      [
        'Can a list have more than one mode?',
        'Yes. When two values tie for the highest count, the list is bimodal, and with more ties it is multimodal. The tool lists all of them.',
      ],
      [
        'What if no value repeats?',
        'Then there is no mode. Every value appears once, so none stands out, and the tool says so instead of listing every number.',
      ],
      [
        'How does the mode differ from the mean?',
        'The mean is the arithmetic average and the mode is the most frequent value. A few extreme numbers move the mean but leave the mode alone.',
      ],
      [
        'When is the mode most useful?',
        'For the most common shoe size, a favourite option in a survey or the typical score in a class, where an average would not describe a real value.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '1 2 2 3 3 3', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      const c = new Map<number, number>();
      for (const x of n) c.set(x, (c.get(x) ?? 0) + 1);
      const top = Math.max(...c.values());
      if (top === 1) return [msg('info', 'No mode: every value appears only once.')];
      return [
        stats(
          [
            'Mode',
            [...c]
              .filter(([, k]) => k === top)
              .map(([x]) => r4(x))
              .sort((a, b) => Number(a) - Number(b))
              .join(', '),
          ],
          ['Appears', `${top} times`],
          ['Values counted', String(n.length)],
        ),
      ];
    },
    checks: [
      { includes: ['Mode: 3', 'Appears: 3 times', 'Values counted: 6'] },
      { values: { n: '1 1 2 2' }, includes: ['Mode: 1, 2'] },
      { values: { n: '1 2 3' }, includes: ['No mode'] },
    ],
    related: ['range-midrange-calculator', 'number-list-statistics'],
  }),
  DATA({
    slug: 'coefficient-of-variation',
    name: 'Coefficient of Variation Calculator',
    title: 'Coefficient of Variation: Spread Relative to the Mean',
    desc: 'Work out the coefficient of variation of a list of numbers, the standard deviation as a percentage of the mean. Free and instant.',
    lead: 'Paste your numbers and see how large the spread is compared with the average.',
    about:
      'The coefficient of variation divides the standard deviation by the mean and shows the result as a percentage. Because it has no unit, it lets you compare how variable two sets of data are even when they use different scales, such as the weights of mice and of elephants. A higher figure means more spread relative to the average. It is not meaningful when the mean is close to zero.',
    steps: ['Paste your numbers.', 'Read the mean and standard deviation.', 'Compare the coefficient with another data set.'],
    faq: [
      [
        'Why use it instead of the standard deviation?',
        'The standard deviation depends on the units, so it cannot compare a set of kilograms with a set of grams. The coefficient is a ratio, so it can.',
      ],
      [
        'Which standard deviation is used?',
        'The population version, dividing by the count. For a sample of a larger group, the sample version is a little larger and so is the coefficient.',
      ],
      [
        'What if the mean is zero?',
        'Then the ratio cannot be worked out, and a mean near zero makes it very large and unstable, so the tool reports an error for a zero mean.',
      ],
      [
        'What counts as high variation?',
        'It depends on the field. In some laboratory work 10 percent is high, while in finance and ecology much larger values are normal.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '2 4 4 4 5 5 7 9', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 2) return [msg('info', 'Enter at least two numbers.')];
      const mean = n.reduce((a, b) => a + b, 0) / n.length;
      if (mean === 0) return [msg('error', 'The mean is zero, so the coefficient of variation is undefined.')];
      const sd = Math.sqrt(n.reduce((a, b) => a + (b - mean) ** 2, 0) / n.length);
      return [stats(['Mean', r4(mean)], ['Standard deviation', r4(sd)], ['Coefficient of variation', `${r4(Math.abs((sd / mean) * 100))}%`])];
    },
    checks: [{ includes: ['Mean: 5', 'Standard deviation: 2', 'Coefficient of variation: 40%'] }, { values: { n: '-1 1' }, includes: ['undefined'] }],
    related: ['z-score-calculator', 'number-list-statistics'],
  }),
];

export const SECURITY_I = [
  SECURITY({
    slug: 'caesar-brute-force',
    name: 'Caesar Cipher Brute Force',
    title: 'Caesar Cipher Brute Force: Try All 25 Shifts at Once',
    desc: 'Decode a Caesar cipher without knowing the shift by listing the text for every shift from 1 to 25. Free, private and instant.',
    lead: 'Paste a Caesar-encrypted text and read all 25 possible decodings.',
    about:
      'A Caesar cipher moves every letter a fixed number of places along the alphabet, so there are only 25 useful shifts. If you do not know the shift, the tool shows the text decoded with each of them, and you simply look for the line that reads as real words. Case is kept and non-letters are left alone. It is a good example of why such ciphers offer no real protection.',
    steps: ['Paste the encrypted text.', 'Scan the 25 lines.', 'Pick the one that reads as sense.'],
    faq: [
      [
        'How does it find the shift?',
        'It does not guess. It lists every possible decoding, and you recognise the right one by eye, which is easy because the others are gibberish.',
      ],
      ['Why only 25 shifts?', 'The alphabet has 26 letters, and a shift of 26 returns the original, so shifts from 1 to 25 cover every different result.'],
      ['Does it keep capital letters?', 'Yes. Upper and lower case are shifted separately, and digits, spaces and punctuation are copied across unchanged.'],
      [
        'Can it break stronger ciphers?',
        'No. It works only for a single fixed shift. A Vigenere cipher or modern encryption needs different methods and cannot be solved by trying a few options.',
      ],
    ],
    fields: [f.area('t', 'Encrypted text', 'Khoor', { rows: 3 })],
    run: (v) => {
      const shift = (c: string, k: number): string => {
        const b = c >= 'a' && c <= 'z' ? 97 : c >= 'A' && c <= 'Z' ? 65 : 0;
        return b ? String.fromCharCode(((c.charCodeAt(0) - b - k + 26) % 26) + b) : c;
      };
      if (!v.t.trim()) return [msg('info', 'Paste some text.')];
      return [
        {
          kind: 'table',
          head: ['Shift', 'Decoded text'],
          rows: Array.from({ length: 25 }, (_x, i) => [String(i + 1), [...v.t].map((c) => shift(c, i + 1)).join('')]),
        },
      ];
    },
    checks: [{ includes: ['3\tHello', '1\tJgnnq'] }, { values: { t: '' }, includes: ['Paste some text'] }],
    related: ['caesar-cipher', 'xor-cipher'],
  }),
  SECURITY({
    slug: 'luhn-checker',
    name: 'Luhn Checksum Checker',
    title: 'Luhn Checker: Validate a Card or ID Number Checksum',
    desc: 'Check whether a number passes the Luhn checksum used by payment cards and many ID numbers. Free, private and instant.',
    lead: 'Type a number and see whether its check digit is correct.',
    about:
      'The Luhn algorithm adds a check digit to card numbers, IMEI numbers and many other IDs, so that a mistyped digit is caught. Starting from the right, every second digit is doubled, digits above 9 have 9 subtracted, and the total must end in zero. Passing the test shows only that the number is well formed, not that an account exists, so never treat it as proof of anything.',
    steps: ['Type the number, spaces allowed.', 'Read whether it passes.', 'Correct the last digit if it fails.'],
    faq: [
      [
        'Does a pass mean the card is real?',
        'No. It means the digits are consistent. Many made-up numbers pass, which is why test card numbers are published, and only the bank can confirm a real account.',
      ],
      [
        'What errors does it catch?',
        'Any single wrong digit and most swaps of two neighbouring digits, which are the usual typing mistakes. It cannot catch every error.',
      ],
      [
        'Is my number sent anywhere?',
        'No. The sum is worked out in your browser, and nothing is stored or transmitted. Even so, avoid pasting a real card number into any page you do not need to.',
      ],
      [
        'Where else is Luhn used?',
        'IMEI phone numbers, some national ID and insurance numbers, and many loyalty cards. Each system fixes its own length and prefix rules on top of it.',
      ],
    ],
    fields: [f.text('n', 'Number', '79927398713')],
    run: (v) => {
      const d = v.n.replace(/[\s-]/g, '');
      if (!/^\d{2,}$/.test(d)) return [msg('error', 'Enter digits only, at least two, spaces and hyphens allowed.')];
      let sum = 0;
      [...d].reverse().forEach((c, i) => {
        let x = Number(c);
        if (i % 2 === 1) {
          x *= 2;
          if (x > 9) x -= 9;
        }
        sum += x;
      });
      return [stats(['Passes Luhn check', sum % 10 === 0 ? 'Yes' : 'No'], ['Checksum total', String(sum)], ['Digits', String(d.length)])];
    },
    checks: [
      { includes: ['Passes Luhn check: Yes', 'Checksum total: 70', 'Digits: 11'] },
      { values: { n: '79927398710' }, includes: ['Passes Luhn check: No'] },
      { values: { n: 'abc' }, includes: ['digits only'] },
    ],
    related: ['hash-generator', 'combination-counter'],
  }),
];

export const TIME_I = [
  TIME({
    slug: 'weekdays-in-month',
    name: 'Weekdays in a Month Counter',
    title: 'Weekdays in a Month: Working Days and Weekend Days',
    desc: 'Count the weekdays, Monday to Friday, and the weekend days in any month of any year. Free, private and instant.',
    lead: 'Choose a month and year to count the weekdays and weekend days.',
    about:
      'A month has between 20 and 23 weekdays, depending on how many days it has and which weekday it starts on. The tool counts the Monday to Friday days and the Saturdays and Sundays of the month you choose. It does not know about public holidays, which differ by country and region, so subtract them yourself to get the true working days. It suits planning, billing and payroll.',
    steps: ['Enter the year.', 'Choose the month.', 'Read the weekday and weekend counts.'],
    faq: [
      [
        'Does it remove public holidays?',
        'No. Holidays vary by country, region and year, so subtract the ones that apply to you from the weekday count to get working days.',
      ],
      [
        'How many weekdays can a month have?',
        'From 20, in a four-week February starting on a Sunday, up to 23, in a 31-day month that begins on a Monday, Tuesday or Wednesday.',
      ],
      [
        'Which days count as the weekend?',
        'Saturday and Sunday. Some countries use Friday and Saturday, so the weekday count may not match a local working week.',
      ],
      ['Why do I need this?', 'To plan project time, calculate daily rates, spread a monthly cost over working days or check payroll and invoicing periods.'],
    ],
    fields: [
      f.num('y', 'Year', 2026, { min: 1, max: 9999, step: 1 }),
      f.select(
        'm',
        'Month',
        '12',
        MONTHS.map((n, i): [string, string] => [String(i + 1), n]),
      ),
    ],
    run: (v) => {
      const y = Math.floor(num(v.y));
      if (!(y >= 1 && y <= 9999)) return [msg('error', 'Enter a year from 1 to 9999.')];
      const mo = Number(v.m);
      const t = new Date(Date.UTC(2000, mo - 1, 1));
      t.setUTCFullYear(y);
      let wd = 0;
      let we = 0;
      while (t.getUTCMonth() === mo - 1) {
        const d = t.getUTCDay();
        if (d === 0 || d === 6) we++;
        else wd++;
        t.setUTCDate(t.getUTCDate() + 1);
      }
      return [stats(['Weekdays', String(wd)], ['Weekend days', String(we)], ['Days in month', String(wd + we)])];
    },
    checks: [
      { includes: ['Weekdays: 23', 'Weekend days: 8', 'Days in month: 31'] },
      { values: { m: '2' }, includes: ['Weekdays: 20', 'Days in month: 28'] },
      { values: { y: '0' }, includes: ['1 to 9999'] },
    ],
    related: ['days-in-month', 'quarter-finder'],
  }),
  TIME({
    slug: 'week-range-finder',
    name: 'Week Start and End Finder',
    title: 'Week Start and End Finder: Monday to Sunday of Any Date',
    desc: 'Pick a date and see the Monday that starts its week and the Sunday that ends it. Free, private and instant.',
    lead: 'Choose a date to find the first and last day of the week it falls in.',
    about:
      'Reports, timesheets and plans are often grouped by week, and it helps to know exactly which dates a week covers. The tool takes your date and gives the Monday on which its week starts and the Sunday on which it ends, following the international standard that weeks begin on Monday. In some countries, including the United States, weeks are counted from Sunday instead.',
    steps: ['Pick a date.', 'Read the first and last day of its week.', 'Use the dates for your report or plan.'],
    faq: [
      [
        'Why does the week start on Monday?',
        'The ISO 8601 standard, used in much of the world, defines Monday as the first day. In the United States and some other countries calendars start on Sunday.',
      ],
      ['What if my date is a Sunday?', 'It belongs to the week that began the Monday before, because the Sunday is the last day of the week under this rule.'],
      [
        'Does the week ever cross a month or a year?',
        'Yes. A week can start in one month and end in the next, and the first week of January can begin in December of the year before.',
      ],
      [
        'How is this different from the week number?',
        'The week number says which week of the year it is. This tool gives the actual dates of that week, which is what you need for a timetable.',
      ],
    ],
    fields: [dateField('d', 'Date', '2026-12-09')],
    run: (v) => {
      const t = parseDate(v.d);
      if (t === null) return [msg('error', 'Pick a valid date.')];
      const start = t - ((new Date(t).getUTCDay() + 6) % 7) * 86400000;
      return [stats(['Week starts (Monday)', iso(start)], ['Week ends (Sunday)', iso(start + 6 * 86400000)])];
    },
    checks: [
      { includes: ['Week starts (Monday): 2026-12-07', 'Week ends (Sunday): 2026-12-13'] },
      { values: { d: '2026-12-13' }, includes: ['Week starts (Monday): 2026-12-07'] },
      { values: { d: 'x' }, includes: ['valid date'] },
    ],
    related: ['weekday-finder', 'week-number-calculator'],
  }),
];

export const DESIGN_I = [
  DESIGN({
    slug: 'lighten-darken-color',
    name: 'Lighten or Darken a Color',
    title: 'Lighten or Darken a Color: Adjust a Hex Colour by Percent',
    desc: 'Make a hex colour lighter by mixing it with white or darker by mixing it with black, by a percentage you choose. Free and instant.',
    lead: 'Pick a colour and a percentage to get a lighter or darker shade.',
    about:
      'To lighten a colour, each of its red, green and blue values is moved towards 255 by the percentage you choose, which is the same as mixing it with white. To darken it, each value is moved towards zero, as if mixing with black. At 100 percent you reach pure white or black. This gives tints and shades that stay in the same hue family, useful for hover states, borders and backgrounds.',
    steps: ['Choose a colour.', 'Pick lighten or darken and a percentage.', 'Copy the new hex code.'],
    faq: [
      [
        'What is the difference between a tint and a shade?',
        'A tint is a colour mixed with white, so it is lighter, and a shade is a colour mixed with black, so it is darker. This tool makes both.',
      ],
      [
        'How much should I lighten a hover state?',
        'Five to ten percent is usually enough to be noticed without changing the look. Larger steps suit backgrounds and subtle borders.',
      ],
      ['Will the hue stay the same?', 'Roughly. Mixing with white or black keeps the hue but lowers saturation, so strong colours look paler as they lighten.'],
      [
        'Is this the same as changing HSL lightness?',
        'Not quite. HSL lightness moves differently and keeps the saturation setting, so results differ a little, though both give a lighter or darker version.',
      ],
    ],
    fields: [
      f.color('hex', 'Colour', '#808080'),
      f.select('mode', 'Adjust', 'lighten', [
        ['lighten', 'Lighten'],
        ['darken', 'Darken'],
      ]),
      f.num('p', 'Amount (%)', 50, { min: 0, max: 100, step: 1 }),
    ],
    run: (v) => {
      const c = parseHex(v.hex);
      const p = num(v.p) / 100;
      if (!c) return [msg('error', 'Enter a hex colour such as #808080.')];
      if (!(p >= 0 && p <= 1)) return [msg('error', 'The amount must be from 0 to 100.')];
      const hex = toHex(c.map((x) => Math.round(v.mode === 'darken' ? x * (1 - p) : x + (255 - x) * p)));
      return [{ kind: 'swatch', color: hex, label: `${hex}` }, stats(['New colour', hex])];
    },
    checks: [
      { includes: ['New colour: #c0c0c0'] },
      { values: { mode: 'darken' }, includes: ['New colour: #404040'] },
      { values: { p: '101' }, includes: ['0 to 100'] },
    ],
    related: ['color-shades-generator', 'color-converter'],
  }),
  DESIGN({
    slug: 'invert-color',
    name: 'Color Inverter',
    title: 'Color Inverter: Find the Opposite of a Hex Colour',
    desc: 'Invert a hex colour by subtracting each red, green and blue value from 255, as in a photographic negative. Free and instant.',
    lead: 'Enter a colour and get its inverse, the colour a negative would show.',
    about:
      'Inverting a colour subtracts each of its red, green and blue values from 255, so black becomes white and a bright red becomes cyan. It is the effect of a photographic negative and of the invert filter in image editors and browsers. A colour and its inverse are always far apart, which makes inversion a quick way to find a contrasting colour, though not always a pleasing one.',
    steps: ['Choose a colour.', 'Read the inverted hex code.', 'Use it as a contrasting colour or check a dark mode filter.'],
    faq: [
      [
        'Is the inverse the same as the complementary colour?',
        'Not exactly. The complement sits opposite on the colour wheel and keeps brightness, while the inverse also flips brightness, so dark colours become light.',
      ],
      [
        'What is the inverse of gray?',
        'Mid gray stays close to itself, as 128 becomes 127. That is why inverting a photo leaves midtones almost unchanged and flips the lights and darks.',
      ],
      [
        'Does inversion give good contrast?',
        'Usually strong, but not always readable. Colours near mid gray invert to something similar, so check the pair with a contrast checker.',
      ],
      [
        'How do I invert in CSS?',
        'Use the filter property with invert and a percentage on an element, which flips every colour in it, images included, at the time it is drawn.',
      ],
    ],
    fields: [f.color('hex', 'Colour', '#ff0000')],
    run: (v) => {
      const c = parseHex(v.hex);
      if (!c) return [msg('error', 'Enter a hex colour such as #ff0000.')];
      const hex = toHex(c.map((x) => 255 - x));
      return [{ kind: 'swatch', color: hex, label: `${hex}` }, stats(['Inverted colour', hex])];
    },
    checks: [
      { includes: ['Inverted colour: #00ffff'] },
      { values: { hex: '#000' }, includes: ['Inverted colour: #ffffff'] },
      { values: { hex: 'q' }, includes: ['Enter a hex colour'] },
    ],
    related: ['color-converter', 'color-to-grayscale'],
  }),
];

export const BUSINESS_H = [
  BUSINESS({
    slug: 'roi-quick-calculator',
    name: 'Return on Investment Calculator',
    title: 'Return on Investment Calculator: ROI From Cost and Final Value',
    desc: 'Work out the return on investment as a percentage from what you paid and what it is worth now. Free, private and instant.',
    lead: 'Enter the cost and the final value to see the profit and the return.',
    about:
      'Return on investment compares the profit with the amount you put in. It is the final value minus the cost, divided by the cost, shown as a percentage. Paying 1,000 and ending with 1,500 gives a profit of 500 and a return of 50 percent. It does not account for time, so a 50 percent return over one year is far better than the same over ten, and costs such as fees need adding to the amount paid.',
    steps: ['Enter what you paid in total.', 'Enter the final value.', 'Read the profit and the return.'],
    faq: [
      [
        'Does ROI include the time taken?',
        'No. It shows the total return only. To compare investments of different lengths, convert to an annual rate, which is a separate calculation.',
      ],
      [
        'What costs should I include?',
        'Everything you paid out, including fees, taxes and running costs, so the cost reflects the true amount invested and the return is not overstated.',
      ],
      ['Can ROI be negative?', 'Yes. If the final value is below the cost, the profit is negative and the ROI shows the percentage you lost.'],
      [
        'Is this financial advice?',
        'No. It is a simple calculation for a figure you supply. Past returns do not predict future results, so seek advice from a licensed adviser before investing.',
      ],
    ],
    fields: [f.num('cost', 'Total cost ($)', 1000, { min: 0.01, step: 10 }), f.num('val', 'Final value ($)', 1500, { min: 0, step: 10 })],
    run: (v) => {
      const [c, x] = [num(v.cost), num(v.val)];
      if (!(c > 0) || !(x >= 0)) return [msg('error', 'Enter a cost above zero and a final value of zero or more.')];
      return [
        stats(
          ['Profit', `${x - c < 0 ? '-' : ''}$${money(Math.abs(x - c))}`],
          ['Return on investment', `${r4(((x - c) / c) * 100)}%`],
          ['Return multiple', `${r4(x / c)}x`],
        ),
      ];
    },
    checks: [
      { includes: ['Profit: $500.00', 'Return on investment: 50%', 'Return multiple: 1.5x'] },
      { values: { val: '800' }, includes: ['Profit: -$200.00', 'Return on investment: -20%'] },
      { values: { cost: '0' }, includes: ['above zero'] },
    ],
    related: ['break-even-calculator', 'markup-margin-converter'],
  }),
  BUSINESS({
    slug: 'late-fee-calculator',
    name: 'Late Payment Fee Calculator',
    title: 'Late Payment Fee Calculator: Interest on an Overdue Invoice',
    desc: 'Work out the late fee on an overdue invoice from the amount, a monthly rate and the months overdue. Free, private and instant.',
    lead: 'Enter the invoice amount, the monthly late rate and how long it is overdue.',
    about:
      'Many invoices and leases state a late fee as a percentage of the amount owed for each month it stays unpaid. A fee of 1.5 percent a month on 1,000 for three months comes to 45, so the total due is 1,045. The tool uses simple interest, with no compounding. Laws cap late fees in many places and some contracts set a flat charge instead, so check your terms and local rules first.',
    steps: ['Enter the invoice amount.', 'Enter the monthly late fee rate and the months overdue.', 'Read the fee and the total due.'],
    faq: [
      [
        'Is the fee simple or compound?',
        'Simple. The same percentage of the original amount is added for each month, with no interest on earlier fees. Your contract may state compounding, which would give a higher figure.',
      ],
      [
        'Is 1.5 percent a month a typical rate?',
        'It is common in the United States and works out to 18 percent a year. Limits differ widely between countries and states, and some set a much lower cap.',
      ],
      [
        'Can I charge any late fee I like?',
        'No. The fee must be in the agreement and lawful where you operate. Some places cap the rate or require a grace period before a fee applies.',
      ],
      [
        'What about part months?',
        'Terms vary. Some round up to a full month and others charge by the day. Enter the months as a decimal, such as 2.5, if the contract prorates.',
      ],
    ],
    fields: [
      f.num('a', 'Invoice amount ($)', 1000, { min: 0, step: 10 }),
      f.num('r', 'Late fee per month (%)', 1.5, { min: 0, max: 100, step: 0.1 }),
      f.num('m', 'Months overdue', 3, { min: 0, step: 0.5 }),
    ],
    run: (v) => {
      const [a, r, m] = [num(v.a), num(v.r), num(v.m)];
      if (![a, r, m].every((x) => x >= 0)) return [msg('error', 'Enter numbers of zero or more.')];
      const fee = a * (r / 100) * m;
      return [stats(['Late fee', `$${money(fee)}`], ['Total due', `$${money(a + fee)}`])];
    },
    checks: [{ includes: ['Late fee: $45.00', 'Total due: $1,045.00'] }, { values: { m: '-1' }, includes: ['zero or more'] }],
    related: ['sales-commission-calculator', 'tax-inclusive-price-extractor'],
  }),
];

export const FILES_H = [
  FILES({
    slug: 'resize-dimensions-calculator',
    name: 'Image Resize Dimensions Calculator',
    title: 'Image Resize Dimensions: Keep the Aspect Ratio When Scaling',
    desc: 'Work out the new height for a given width, or the new width for a given height, so an image keeps its proportions. Free and instant.',
    lead: 'Enter the original size and one new side to get the other, with the ratio kept.',
    about:
      'Resizing an image by changing only one side squashes or stretches it. To keep its proportions, the new height must be the original height times the new width divided by the original width, and the same the other way round. The tool does the sum, rounds to whole pixels and shows the scale. It helps when preparing pictures for a web page, a profile photo or a print layout.',
    steps: ['Enter the original width and height.', 'Choose which side you know and enter its new size.', 'Read the other side.'],
    faq: [
      [
        'Why do I need to keep the aspect ratio?',
        'If the ratio changes, circles turn into ovals and faces look stretched. Scaling both sides by the same factor keeps the picture true to the original.',
      ],
      [
        'Why is the result rounded?',
        'Pixels are whole units, so the result is rounded to the nearest pixel. The ratio can be off by a fraction of a percent, which is invisible.',
      ],
      [
        'Does enlarging an image lose quality?',
        'Yes. Making it bigger than the original invents pixels and looks soft or blocky. Scale down when you can, and start from the largest original you have.',
      ],
      [
        'What if the shape I need is different?',
        'Crop the image to the new ratio first, then scale it. Scaling alone cannot change the shape without distortion.',
      ],
    ],
    fields: [
      f.num('w', 'Original width (px)', 1920, { min: 1, step: 1 }),
      f.num('h', 'Original height (px)', 1080, { min: 1, step: 1 }),
      f.select('side', 'I know the new', 'w', [
        ['w', 'Width'],
        ['h', 'Height'],
      ]),
      f.num('n', 'New size (px)', 1280, { min: 1, step: 1 }),
    ],
    run: (v) => {
      const [w, h, n] = [num(v.w), num(v.h), num(v.n)];
      if (!(w > 0) || !(h > 0) || !(n > 0)) return [msg('error', 'Enter sizes above zero.')];
      const [nw, nh] = v.side === 'h' ? [Math.round((n * w) / h), n] : [n, Math.round((n * h) / w)];
      return [stats(['New size', `${nw} x ${nh} px`], ['Scale', `${((nw / w) * 100).toFixed(2)}%`])];
    },
    checks: [
      { includes: ['New size: 1280 x 720 px', 'Scale: 66.67%'] },
      { values: { side: 'h', n: '540' }, includes: ['New size: 960 x 540 px', 'Scale: 50.00%'] },
      { values: { w: '0' }, includes: ['above zero'] },
    ],
    related: ['aspect-ratio-calculator', 'file-size-converter'],
  }),
];

export const SOCIAL_E = [
  SOCIAL({
    slug: 'hashtag-counter',
    name: 'Hashtag Counter',
    title: 'Hashtag Counter: Count and Check Hashtags in a Post',
    desc: 'Count the hashtags in a draft post, see how many are unique, and check the total against the Instagram limit of 30. Free and private.',
    lead: 'Paste a draft and see how many hashtags it holds and how many repeat.',
    about:
      'Hashtags help people find a post, but too many look like spam and some platforms cap them, with Instagram allowing at most 30 on a post. The tool counts the hashtags in your draft, ignoring case when it finds repeats, and shows the unique total beside the full count. Many marketers use only a handful of well-chosen tags, so the count is a guide, not a target.',
    steps: ['Paste your draft.', 'Read the total and the unique count.', 'Remove repeats or extra tags.'],
    faq: [
      [
        'What is the Instagram hashtag limit?',
        'Thirty on a post. Going over can stop the post from publishing or cause the extra tags to be ignored, so keep the count under it.',
      ],
      [
        'How many hashtags should I use?',
        'Fewer than you might think. Many platforms favour a few relevant tags, and a long block of them can look spammy and hurt the look of the post.',
      ],
      [
        'Are capital letters different?',
        'Not for matching. The tool treats #Cats and #cats as the same tag when counting unique ones, which is how platforms group them in search.',
      ],
      [
        'What counts as a hashtag?',
        'A hash sign followed by letters, digits or underscores, with no space. A hash with nothing after it, or a number sign inside a word, is not counted.',
      ],
    ],
    fields: [f.area('t', 'Draft', '#cats and #dogs #cats', { rows: 5 })],
    run: (v) => {
      const tags = v.t.match(/#[\p{L}\p{N}_]+/gu) ?? [];
      const uniq = new Set(tags.map((x) => x.toLowerCase()));
      return [
        stats(
          ['Hashtags', String(tags.length)],
          ['Unique hashtags', String(uniq.size)],
          ['Instagram limit (30)', tags.length > 30 ? 'Over the limit' : 'Within the limit'],
        ),
      ];
    },
    checks: [
      { includes: ['Hashtags: 3', 'Unique hashtags: 2', 'Instagram limit (30): Within the limit'] },
      { values: { t: '#a '.repeat(31) }, includes: ['Over the limit'] },
    ],
    related: ['post-length-checker', 'extract-hashtags'],
  }),
];
