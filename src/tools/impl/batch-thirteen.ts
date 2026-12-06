import { f, msg, stats, text } from '../engine';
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
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const r4 = (x: number): string => String(Number(x.toFixed(4)));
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
const parseDate = (s: string): { y: number; m: number; d: number } | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1000) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, m: mo, d } : null;
};

export const TEXT_O = [
  TEXT({
    slug: 'pangram-checker',
    name: 'Pangram Checker',
    title: 'Pangram Checker: Does the Text Use Every Letter of the Alphabet?',
    desc: 'Check whether a sentence is a pangram, using all 26 letters of the English alphabet, and see which letters are missing. Free and private.',
    lead: 'Type a sentence to see whether it contains every letter from A to Z.',
    about:
      'A pangram is a sentence that uses every letter of the alphabet at least once. The best known in English is the quick brown fox jumps over the lazy dog, which is used to test typewriters, keyboards and fonts. The tool ignores case, digits and punctuation, checks each of the 26 letters and lists any that are missing. It also shows how many letters your sentence has in all.',
    steps: ['Type or paste a sentence.', 'Read whether it is a pangram.', 'Add the missing letters if you are writing your own.'],
    faq: [
      [
        'Does a pangram have to use each letter only once?',
        'No, that is a perfect pangram, which is much harder to write. An ordinary pangram needs each letter at least once and may repeat as many as it likes.',
      ],
      [
        'What are pangrams used for?',
        'Testing fonts, keyboards and typewriters, practising handwriting and typing, and showing off all the letters of a typeface in one line.',
      ],
      ['Are accented letters counted?', 'No. Only the 26 plain letters a to z are checked, so an accented letter does not count as its plain form.'],
      [
        'Is there a pangram shorter than the fox sentence?',
        'Yes. Short ones exist, such as Mr Jock, TV quiz PhD, bags few lynx, at 28 letters, although they read less naturally.',
      ],
    ],
    fields: [f.area('t', 'Sentence', 'The quick brown fox jumps over the lazy dog', { rows: 3 })],
    run: (v) => {
      const have = new Set(v.t.toLowerCase().match(/[a-z]/g) ?? []);
      const missing = [...'abcdefghijklmnopqrstuvwxyz'].filter((c) => !have.has(c));
      return [
        stats(
          ['Pangram', missing.length ? 'No' : 'Yes'],
          ['Distinct letters', `${26 - missing.length} of 26`],
          ['Missing letters', missing.length ? missing.join(', ') : 'None'],
        ),
      ];
    },
    checks: [
      { includes: ['Pangram: Yes', 'Distinct letters: 26 of 26', 'Missing letters: None'] },
      { values: { t: 'abc' }, includes: ['Pangram: No', 'Distinct letters: 3 of 26'] },
    ],
    related: ['isogram-checker', 'character-frequency'],
  }),
  TEXT({
    slug: 'ordinal-suffix-adder',
    name: 'Ordinal Number Converter',
    title: 'Ordinal Number Converter: 1st, 2nd, 3rd, 4th and Beyond',
    desc: 'Turn whole numbers into ordinals with the right ending, such as 1st, 2nd, 3rd, 11th and 21st. Free, private and instant.',
    lead: 'Enter whole numbers and get them back with the correct ordinal ending.',
    about:
      'Ordinal numbers show position, as in first, second and third. Written in digits they take st, nd, rd or th. The rule is mostly about the last digit: 1 takes st, 2 takes nd, 3 takes rd and everything else takes th. The exception is the teens, where 11, 12 and 13 all take th, so 11th and 112th are right while 11st is wrong. The tool applies the rule to a whole list at once.',
    steps: ['Enter whole numbers separated by spaces or commas.', 'Read the ordinals.', 'Copy them into your text.'],
    faq: [
      [
        'Why is it 11th and not 11st?',
        'Numbers ending in 11, 12 and 13 are the exception, because in speech they are eleventh, twelfth and thirteenth. This applies to 111th and 212th too.',
      ],
      ['What about 21, 22 and 23?', 'They follow the last-digit rule, so they are 21st, 22nd and 23rd, as are 101st, 102nd and 103rd.'],
      [
        'Should I write ordinals in digits or words?',
        'Style guides often spell out numbers up to ten, as in the third floor, and use digits for larger ones, such as the 21st century.',
      ],
      ['Can I use negative or decimal numbers?', 'No. Ordinals are positions, so only whole numbers of zero or more are accepted.'],
    ],
    fields: [f.area('n', 'Whole numbers', '1 2 3 4 11 21 22 103 112', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      if (n.some((x) => !Number.isInteger(x) || x < 0)) return [msg('error', 'Use whole numbers of zero or more.')];
      const suffix = (x: number): string =>
        x % 100 >= 11 && x % 100 <= 13 ? 'th' : (({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[x % 10] ?? 'th');
      return [out(n.map((x) => `${x}${suffix(x)}`).join(' '), 'Ordinals', 3)];
    },
    checks: [{ includes: ['1st 2nd 3rd 4th 11th 21st 22nd 103rd 112th'] }, { values: { n: '1.5' }, includes: ['whole numbers'] }],
    related: ['number-to-words', 'word-counter'],
  }),
  TEXT({
    slug: 'sort-lines-by-length',
    name: 'Sort Lines by Length',
    title: 'Sort Lines by Length: Shortest First or Longest First',
    desc: 'Sort the lines of a text by how many characters each one has, shortest first or longest first. Free, private and instant.',
    lead: 'Paste lines and put them in order of length.',
    about:
      'Sorting by length instead of the alphabet brings the shortest or the longest line to the top. It helps when you check which entries in a list break a length limit, tidy a word list for a puzzle or look for the longest title in a set. Lines of equal length keep the order they had, so the result is predictable. Blank lines are left out of the sorted list.',
    steps: ['Paste your lines.', 'Choose shortest first or longest first.', 'Copy the sorted lines.'],
    faq: [
      ['How is length measured?', 'In characters, counting spaces and punctuation, but not the line break itself. An emoji counts as one character.'],
      [
        'What happens to lines of equal length?',
        'They stay in the order they came in, so you can sort alphabetically first and then by length to get alphabetical order within each length.',
      ],
      ['Are blank lines kept?', 'No. They would all sort to the top as zero-length lines, so they are dropped from the output.'],
      [
        'Can I sort alphabetically as well?',
        'Use the sort lines tool for alphabetical order. Run that first, then this one, to get lines grouped by length and sorted within each group.',
      ],
    ],
    fields: [
      f.area('t', 'Lines', 'ccc\na\nbb', { rows: 5, mono: true }),
      f.select('dir', 'Order', 'asc', [
        ['asc', 'Shortest first'],
        ['desc', 'Longest first'],
      ]),
    ],
    run: (v) => {
      const lines = v.t
        .split(/\r?\n/)
        .filter((l) => l.trim() !== '')
        .map((l, i) => ({ l, i }));
      if (!lines.length) return [msg('info', 'Paste some lines.')];
      const s = v.dir === 'desc' ? -1 : 1;
      return [
        out(
          lines
            .sort((a, b) => s * ([...a.l].length - [...b.l].length) || a.i - b.i)
            .map((x) => x.l)
            .join('\n'),
          'Sorted lines',
        ),
      ];
    },
    checks: [{ includes: ['a\nbb\nccc'] }, { values: { dir: 'desc' }, includes: ['ccc\nbb\na'] }],
    related: ['sort-lines', 'prefix-suffix-adder'],
  }),
  TEXT({
    slug: 'acrostic-reader',
    name: 'Acrostic Reader',
    title: 'Acrostic Reader: Read the First Letter of Every Line',
    desc: 'Pull out the first letter of each line of a poem or text to see whether it spells a hidden word. Free, private and instant.',
    lead: 'Paste a poem or list and read the first letters of its lines.',
    about:
      'An acrostic is a poem or text in which the first letters of the lines, read down the page, spell a word or a message. Writers hide names and greetings this way, and puzzle makers use it for clues. The tool takes the first letter of every line that has text, writes them in capitals and joins them. Use it to check your own acrostic or to see whether a text hides a message.',
    steps: ['Paste the lines.', 'Read the letters spelled out.', 'Check the word against your plan.'],
    faq: [
      [
        'What if a line starts with a number or a quote mark?',
        'The first letter or digit of the line is used, skipping spaces and punctuation, so a line that begins with a quotation mark still gives its first word letter.',
      ],
      ['Are blank lines counted?', 'No. Only lines with text give a letter, so gaps between stanzas do not add anything to the result.'],
      [
        'Can it read the last letters too?',
        'No, only the first. A text where the last letters spell a word is called a telestich, which this tool does not check.',
      ],
      [
        'Who uses acrostics?',
        'Poets, teachers making memory aids such as a word whose letters begin each point, and puzzle setters hiding an answer in a grid or a poem.',
      ],
    ],
    fields: [f.area('t', 'Lines', 'Apple\nBanana\nCherry', { rows: 6 })],
    run: (v) => {
      const letters = v.t
        .split(/\r?\n/)
        .map((l) => (l.match(/[\p{L}\p{N}]/u) ?? [''])[0].toUpperCase())
        .filter(Boolean);
      if (!letters.length) return [msg('info', 'Paste some lines.')];
      return [out(letters.join(''), 'First letters', 2), stats(['Lines read', String(letters.length)])];
    },
    checks: [{ includes: ['ABC', 'Lines read: 3'] }, { values: { t: '"Hi\n\nyou' }, includes: ['HY'] }],
    related: ['initials-maker', 'acronym-maker'],
  }),
];

export const DEVELOPER_M = [
  DEV({
    slug: 'json-minify-savings',
    name: 'JSON Minify Savings Calculator',
    title: 'JSON Minify Savings: How Many Bytes Does Minifying Save?',
    desc: 'Compare the size of a JSON document before and after removing white space, in bytes and as a percentage. Free, private and instant.',
    lead: 'Paste JSON and see how much smaller it gets when the spaces are removed.',
    about:
      'Pretty-printed JSON is easy to read but carries spaces, indents and line breaks that machines do not need. The tool parses your document, writes it back with no extra white space and compares the sizes in bytes, using the UTF-8 encoding that is standard on the web. The saving is largest for deeply nested data with wide indents. Compression such as gzip reduces the difference, because repeated spaces compress very well.',
    steps: ['Paste your JSON.', 'Read the sizes and the saving.', 'Minify the file if the saving matters.'],
    faq: [
      [
        'Does minifying change the data?',
        'No. Only white space outside strings is removed, so every key and value stays exactly the same, and the minified form means the same thing.',
      ],
      [
        'Is it worth it if the server uses gzip?',
        'The gain is smaller, since compression already squeezes repeated spaces. Minifying still helps a little and saves memory when the text is parsed.',
      ],
      [
        'How are bytes counted?',
        'In UTF-8, so a plain English letter is one byte and an accented letter or emoji takes two to four. This matches what is sent over the network.',
      ],
      [
        'What if my JSON is invalid?',
        'The tool shows the parser message, such as an unexpected token and where it occurs, so you can fix the text and try again.',
      ],
    ],
    fields: [f.area('j', 'JSON', '{ "a": 1, "b": 2 }', { rows: 8, mono: true })],
    run: (v) => {
      let d: unknown;
      try {
        d = JSON.parse(v.j);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const [a, b] = [new TextEncoder().encode(v.j).length, new TextEncoder().encode(JSON.stringify(d)).length];
      return [stats(['Original size', `${a} bytes`], ['Minified size', `${b} bytes`], ['Saved', `${a - b} bytes (${a ? r4(((a - b) / a) * 100) : 0}%)`])];
    },
    checks: [
      { includes: ['Original size: 18 bytes', 'Minified size: 13 bytes', 'Saved: 5 bytes (27.7778%)'] },
      { values: { j: '{' }, includes: ['Not valid JSON'] },
    ],
    related: ['json-formatter', 'json-depth-checker'],
  }),
  DEV({
    slug: 'css-clamp-calculator',
    name: 'CSS Clamp Calculator',
    title: 'CSS Clamp Calculator: Fluid Font Sizes Between Two Screen Widths',
    desc: 'Build a CSS clamp() value that scales a size smoothly between a minimum and a maximum across a range of viewport widths. Free and instant.',
    lead: 'Enter the smallest and largest size and the screen widths they apply to, and get the clamp() line.',
    about:
      'The clamp function sets a value that grows with the width of the screen but never goes below a minimum or above a maximum. That gives fluid type without media queries. The middle part is a straight line through two points, the minimum size at the narrow screen and the maximum size at the wide one. The tool works out its slope in viewport width units and its fixed part in rem, assuming a 16 pixel root size.',
    steps: ['Enter the minimum and maximum size in pixels.', 'Enter the screen widths where they apply.', 'Copy the clamp() value into your CSS.'],
    faq: [
      [
        'Why use rem in the middle part?',
        "Mixing rem with viewport units keeps the size responding to the visitor's font size setting, which helps people who increase their default text size.",
      ],
      [
        'What does vw mean?',
        'One vw is one percent of the width of the viewport, so 2vw on a 1000 pixel screen is 20 pixels. It makes the size grow in step with the screen.',
      ],
      [
        'What if I use a different root font size?',
        'This tool assumes 16 pixels, the browser default. If your page changes the root size, scale the rem parts by the ratio of the two.',
      ],
      ['Does clamp work in all browsers?', 'Yes, in all current browsers. Very old ones need a fallback value written before the clamp line in the same rule.'],
    ],
    fields: [
      f.num('min', 'Minimum size (px)', 16, { min: 0, step: 1 }),
      f.num('max', 'Maximum size (px)', 24, { min: 0, step: 1 }),
      f.num('minVw', 'Narrow screen (px)', 320, { min: 1, step: 10 }),
      f.num('maxVw', 'Wide screen (px)', 1280, { min: 1, step: 10 }),
    ],
    run: (v) => {
      const [mn, mx, a, b] = [num(v.min), num(v.max), num(v.minVw), num(v.maxVw)];
      if (![mn, mx, a, b].every((x) => x >= 0) || !(b > a))
        return [msg('error', 'Enter sizes of zero or more, with the wide screen larger than the narrow one.')];
      const slope = (mx - mn) / (b - a);
      return [out(`font-size: clamp(${r4(mn / 16)}rem, ${r4((mn - slope * a) / 16)}rem + ${r4(slope * 100)}vw, ${r4(mx / 16)}rem);`, 'CSS', 3)];
    },
    checks: [{ includes: ['clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem)'] }, { values: { maxVw: '320' }, includes: ['wide screen larger'] }],
    related: ['px-to-rem', 'type-scale-generator'],
  }),
];

export const DATA_L = [
  DATA({
    slug: 'harmonic-mean-calculator',
    name: 'Harmonic Mean Calculator',
    title: 'Harmonic Mean Calculator for Rates and Speeds',
    desc: 'Find the harmonic mean of positive numbers, the right average for rates such as speeds over equal distances. Free, private and instant.',
    lead: 'Paste positive numbers and get their harmonic mean.',
    about:
      'The harmonic mean is the count of the numbers divided by the sum of their reciprocals. It is the correct average for rates when the same distance or amount is covered at each rate. Driving one leg at 60 and the return at 40 gives an average speed of 48, not 50. It is always at or below the geometric and arithmetic means, and all values must be above zero.',
    steps: ['Paste positive numbers.', 'Read the harmonic mean.', 'Compare it with the ordinary average.'],
    faq: [
      [
        'When should I use the harmonic mean?',
        'For averaging rates over equal distances or equal amounts, such as speeds, prices per unit and price to earnings ratios in finance.',
      ],
      [
        'Why not the ordinary average?',
        'Because time, not distance, is what adds up. Slow legs take longer, so they count for more, and the harmonic mean accounts for that.',
      ],
      [
        'Why must the numbers be positive?',
        'A zero would mean dividing by zero, and negative numbers make the reciprocals cancel in a way that has no useful meaning as an average.',
      ],
      [
        'How does it compare with the other means?',
        'For positive numbers that differ, the harmonic mean is smallest, then the geometric mean, then the arithmetic mean. They are equal only when all numbers are equal.',
      ],
    ],
    fields: [f.area('n', 'Positive numbers', '1 2 4', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      if (n.some((x) => x <= 0)) return [msg('error', 'Every number must be above zero.')];
      return [
        stats(
          ['Harmonic mean', r4(n.length / n.reduce((a, b) => a + 1 / b, 0))],
          ['Arithmetic mean', r4(n.reduce((a, b) => a + b, 0) / n.length)],
          ['Count', String(n.length)],
        ),
      ];
    },
    checks: [
      { includes: ['Harmonic mean: 1.7143', 'Arithmetic mean: 2.3333', 'Count: 3'] },
      { values: { n: '60 40' }, includes: ['Harmonic mean: 48'] },
      { values: { n: '0 1' }, includes: ['above zero'] },
    ],
    related: ['geometric-mean-calculator', 'number-list-statistics'],
  }),
  DATA({
    slug: 'rms-calculator',
    name: 'Root Mean Square Calculator',
    title: 'Root Mean Square (RMS) Calculator for a List of Numbers',
    desc: 'Work out the root mean square of a list of numbers, the square root of the mean of their squares. Free, private and instant.',
    lead: 'Paste numbers and get their root mean square.',
    about:
      'The root mean square, or RMS, squares every value, takes the mean of the squares and then the square root. Because squaring removes the sign, it measures the typical size of values that swing between positive and negative. Engineers use it for alternating current, where the mains voltage quoted is an RMS value, and statisticians use it for the size of errors. For 3 and 4 the RMS is about 3.54.',
    steps: ['Paste your numbers.', 'Read the root mean square.', 'Compare it with the ordinary mean.'],
    faq: [
      [
        'Why use RMS instead of the average?',
        'Positive and negative values cancel in an ordinary average, so a wave that swings both ways averages near zero. RMS shows its true strength.',
      ],
      [
        'Where is RMS used?',
        'In electrical engineering for AC voltage and current, in audio for loudness, and in statistics as the root mean square error of a forecast.',
      ],
      [
        'Is RMS larger than the mean?',
        'For values of the same sign it is always at least the arithmetic mean, and equal only when all the values are the same.',
      ],
      ['Can I use negative numbers?', 'Yes. Squaring makes them positive, so the RMS of 3 and minus 3 is 3, while their ordinary mean is zero.'],
    ],
    fields: [f.area('n', 'Numbers', '3 4', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      const ms = n.reduce((a, b) => a + b * b, 0) / n.length;
      return [stats(['Root mean square', r4(Math.sqrt(ms))], ['Mean of squares', r4(ms)], ['Arithmetic mean', r4(n.reduce((a, b) => a + b, 0) / n.length)])];
    },
    checks: [
      { includes: ['Root mean square: 3.5355', 'Mean of squares: 12.5', 'Arithmetic mean: 3.5'] },
      { values: { n: '3 -3' }, includes: ['Root mean square: 3', 'Arithmetic mean: 0'] },
    ],
    related: ['sum-and-product-calculator', 'harmonic-mean-calculator'],
  }),
  DATA({
    slug: 'successive-change-table',
    name: 'Successive Percent Change Calculator',
    title: 'Successive Percent Change: Growth From One Value to the Next',
    desc: 'Work out the percentage change from each value in a list to the next, such as month to month sales. Free, private and instant.',
    lead: 'Paste a series of values in order and see how each changed from the one before.',
    about:
      'To follow a trend, compare each value with the one before it. The percentage change is the new value minus the old one, divided by the old one, times 100. A rise from 100 to 120 is 20 percent, but a fall from 120 to 90 is 25 percent, not 20, because the base has changed. The tool shows the change for every step in your series, such as monthly sales or yearly population.',
    steps: ['Paste the values in time order.', 'Read the change for each step.', 'Copy the table into your report.'],
    faq: [
      [
        'Why is a fall of 20 then a rise of 20 percent not back to the start?',
        'Because the second change is applied to a smaller number. A 20 percent fall needs a 25 percent rise to recover.',
      ],
      [
        'What if a value is zero?',
        'A change from zero cannot be given as a percentage, since it would mean dividing by zero, so the tool shows not defined for that step.',
      ],
      ['Is the first value shown with a change?', 'No. It has nothing before it to compare with, so its change is left blank.'],
      ['What order should the values be in?', 'Oldest first. The tool compares each value with the one above it, so put them in the order that time ran.'],
    ],
    fields: [f.area('n', 'Values in order', '100 120 90', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 2) return [msg('info', 'Enter at least two values.')];
      return [
        {
          kind: 'table',
          head: ['Value', 'Change from previous'],
          rows: n.map((x, i) => [
            String(x),
            i === 0 ? 'none' : n[i - 1] === 0 ? 'not defined' : `${x >= n[i - 1] ? '+' : ''}${r4(((x - n[i - 1]) / n[i - 1]) * 100)}%`,
          ]),
        },
      ];
    },
    checks: [{ includes: ['120\t+20%', '90\t-25%', '100\tnone'] }, { values: { n: '0 5' }, includes: ['5\tnot defined'] }],
    related: ['running-total-calculator', 'percent-of-total-table'],
  }),
  DATA({
    slug: 'min-max-normalizer',
    name: 'Min-Max Normalizer',
    title: 'Min-Max Normalizer: Scale a List of Numbers to Between 0 and 1',
    desc: 'Rescale a list of numbers so the smallest becomes 0 and the largest becomes 1, keeping the proportions. Free, private and instant.',
    lead: 'Paste numbers and scale them all to the range from 0 to 1.',
    about:
      'Min-max normalisation rescales data so that its smallest value is 0 and its largest is 1. Each value becomes its distance from the minimum divided by the range. It puts measurements on different scales on the same footing, which many charts and machine learning methods need. Because it uses only the extremes, one outlier squeezes everything else close together, so check for unusual values first.',
    steps: ['Paste your numbers.', 'Read the scaled values.', 'Copy them into your analysis.'],
    faq: [
      [
        'What is the formula?',
        'Scaled value equals the value minus the minimum, all divided by the maximum minus the minimum. The result is always between 0 and 1.',
      ],
      [
        'How is it different from a z-score?',
        'A z-score centres data on the mean and scales by the standard deviation, giving values that can be negative. Min-max keeps the data inside a fixed range.',
      ],
      ['Can I scale to another range?', 'Yes. Multiply the scaled value by the new width and add the new minimum, for example by 100 for a score out of 100.'],
      ['What if all values are equal?', 'The range is zero, so scaling would divide by zero. The tool reports that instead of showing meaningless numbers.'],
    ],
    fields: [f.area('n', 'Numbers', '10 20 30', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 2) return [msg('info', 'Enter at least two numbers.')];
      const [lo, hi] = [Math.min(...n), Math.max(...n)];
      if (hi === lo) return [msg('error', 'All numbers are equal, so there is no range to scale.')];
      return [{ kind: 'table', head: ['Value', 'Scaled'], rows: n.map((x) => [String(x), r4((x - lo) / (hi - lo))]) }];
    },
    checks: [{ includes: ['10\t0', '20\t0.5', '30\t1'] }, { values: { n: '5 5' }, includes: ['no range'] }],
    related: ['z-score-calculator', 'five-number-summary'],
  }),
];

export const SECURITY_L = [
  SECURITY({
    slug: 'diceware-strength-calculator',
    name: 'Passphrase Strength Calculator',
    title: 'Passphrase Strength Calculator: Bits of Entropy for Random Words',
    desc: 'Work out the strength in bits of a passphrase made of random words, from the number of words and the size of the word list. Free and instant.',
    lead: 'Choose the word list and how many words you use to see the strength in bits.',
    about:
      'A passphrase of words picked at random from a list gets its strength from the size of the list and the number of words. Each word from the 7,776 word Diceware list adds about 12.9 bits, so six words give about 77.5 bits, which is strong against offline attacks. The estimate holds only if the words are chosen truly at random, by dice or a program, and not picked because they sound nice.',
    steps: ['Choose the word list size.', 'Enter the number of words.', 'Read the strength in bits.'],
    faq: [
      [
        'How many words do I need?',
        'Five or six words from a 7,776 word list is a common recommendation for important accounts. Four words are fine for a low-risk login, and a password manager can hold longer ones.',
      ],
      [
        'Does it matter that the words are random?',
        'Yes, entirely. People pick words in predictable ways, so a phrase you invent has far fewer bits than the same number of random words.',
      ],
      [
        'What are the other list sizes?',
        'A short list of 1,296 words suits dice that are easier to roll, and 2,048 words is the list used for many crypto wallet recovery phrases.',
      ],
      ['Is adding a symbol worth it?', 'Adding one more random word usually adds more strength than adding a symbol, and is far easier to remember and type.'],
    ],
    fields: [
      f.select('list', 'Word list', '7776', [
        ['7776', 'Diceware (7,776 words)'],
        ['2048', 'Short list (2,048 words)'],
        ['1296', 'Small list (1,296 words)'],
      ]),
      f.num('n', 'Number of words', 6, { min: 1, max: 30, step: 1 }),
    ],
    run: (v) => {
      const [size, n] = [Number(v.list), Math.floor(num(v.n))];
      if (!(n >= 1 && n <= 30)) return [msg('error', 'Enter 1 to 30 words.')];
      return [stats(['Words', String(n)], ['Bits per word', Math.log2(size).toFixed(2)], ['Strength', `${(n * Math.log2(size)).toFixed(2)} bits`])];
    },
    checks: [
      { includes: ['Words: 6', 'Bits per word: 12.92', 'Strength: 77.55 bits'] },
      { values: { list: '2048', n: '12' }, includes: ['Strength: 132.00 bits'] },
      { values: { n: '0' }, includes: ['1 to 30'] },
    ],
    related: ['combination-counter', 'password-strength-checker'],
  }),
];

export const TIME_L = [
  TIME({
    slug: 'julian-day-number-calculator',
    name: 'Julian Day Number Calculator',
    title: 'Julian Day Number Calculator: Convert a Date to a Day Count',
    desc: 'Convert a calendar date to its Julian Day Number and Modified Julian Day, as used in astronomy and software. Free, private and instant.',
    lead: 'Pick a date to get its Julian Day Number.',
    about:
      'The Julian Day Number counts days continuously from 1 January 4713 BC in the Julian calendar, so every date has a single whole number with no months or leap years to deal with. Astronomers use it to find the gap between observations, and software uses it to compare dates. The Modified Julian Day subtracts 2,400,001 to give smaller numbers. The tool uses the Gregorian calendar for the date you pick.',
    steps: ['Pick a date.', 'Read the Julian Day Number.', 'Use it to find the number of days between dates.'],
    faq: [
      ['What is the Julian Day Number of 1 January 2000?', '2,451,545. That day at noon is the standard epoch of modern astronomy, known as J2000.'],
      [
        'Is this related to the Julian calendar?',
        'Only by name. The Julian Day count is a continuous number of days, and the Julian calendar is the older calendar replaced by the Gregorian one.',
      ],
      [
        'What is the Modified Julian Day?',
        'The Julian Day minus 2,400,001, so that numbers are smaller and a day starts at midnight, not noon. It is used by space agencies and in satellite work.',
      ],
      [
        'How do I find the days between two dates?',
        'Subtract one Julian Day Number from the other. Because each is a plain count, the result is the exact number of days with no calendar sums.',
      ],
    ],
    fields: [dateField('d', 'Date', '2000-01-01')],
    run: (v) => {
      const p = parseDate(v.d);
      if (!p) return [msg('error', 'Pick a valid date, with a year from 1000.')];
      const a = Math.floor((14 - p.m) / 12);
      const y = p.y + 4800 - a;
      const m = p.m + 12 * a - 3;
      const jdn = p.d + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
      return [stats(['Julian Day Number', String(jdn)], ['Modified Julian Day', String(jdn - 2400001)])];
    },
    checks: [{ includes: ['Julian Day Number: 2451545', 'Modified Julian Day: 51544'] }, { values: { d: 'x' }, includes: ['valid date'] }],
    related: ['days-in-month', 'weekday-finder'],
  }),
];

export const DESIGN_L = [
  DESIGN({
    slug: 'color-midpoint-finder',
    name: 'Color Midpoint Finder',
    title: 'Color Midpoint Finder: Blend Two Colours in Steps',
    desc: 'Find the colour halfway between two hex colours, and the colours a quarter and three quarters of the way, as a gradient guide. Free and instant.',
    lead: 'Pick two colours and see the blend at 0, 25, 50, 75 and 100 percent.',
    about:
      'Mixing two colours gives every shade between them. The midpoint takes the average of each red, green and blue value, and a quarter and three quarters of the way are weighted averages. The tool shows five stops from the first colour to the second, which is a quick way to plan a gradient, pick an in-between colour for a hover state or build a simple palette. The blend is done in RGB, not in a perceptual colour space.',
    steps: ['Pick the first colour.', 'Pick the second colour.', 'Copy the stop you need.'],
    faq: [
      [
        'Why do gradients sometimes look muddy in the middle?',
        'Blending in RGB can pass through a dull gray between strong colours, such as blue and orange. A different path through the colour wheel avoids it.',
      ],
      [
        'How is each stop worked out?',
        'Each channel is the first value plus the difference times the percentage, rounded to a whole number from 0 to 255, and the three are joined as a hex code.',
      ],
      [
        'Can I use more than five stops?',
        'This tool shows five. For finer steps, use the lighten and darken tool or the shades generator, which give more levels from a single colour.',
      ],
      [
        'Are the results the same as a CSS gradient?',
        'Close. Browsers blend gradients in sRGB by default, which is what this tool does, so the colours match what the browser would draw at those points.',
      ],
    ],
    fields: [f.color('a', 'First colour', '#000000'), f.color('b', 'Second colour', '#ffffff')],
    run: (v) => {
      const [a, b] = [parseHex(v.a), parseHex(v.b)];
      if (!a || !b) return [msg('error', 'Enter both colours as hex codes such as #ff0000.')];
      const at = (p: number): string => toHex(a.map((x, i) => Math.round(x + ((b[i] - x) * p) / 100)));
      return [
        { kind: 'swatch', color: at(50), label: `Midpoint ${at(50)}` },
        { kind: 'table', head: ['Percent', 'Colour'], rows: [0, 25, 50, 75, 100].map((p) => [String(p), at(p)]) },
      ];
    },
    checks: [{ includes: ['0\t#000000', '25\t#404040', '50\t#808080', '75\t#bfbfbf', '100\t#ffffff'] }, { values: { a: 'q' }, includes: ['both colours'] }],
    related: ['lighten-darken-color', 'color-shades-generator'],
  }),
  DESIGN({
    slug: 'screen-ppi-calculator',
    name: 'Screen PPI Calculator',
    title: 'Screen PPI Calculator: Pixel Density From Resolution and Size',
    desc: 'Work out the pixels per inch of a screen from its resolution and its diagonal size in inches. Free, private and instant.',
    lead: 'Enter the resolution and the screen size to get the pixel density.',
    about:
      'Pixel density, in pixels per inch, shows how sharp a screen looks. It is the diagonal length in pixels divided by the diagonal size in inches, and the diagonal in pixels comes from the width and height by Pythagoras. A 24 inch monitor at 1920 by 1080 has about 92 pixels per inch, while a phone screen can reach 400 or more. The dot pitch, the distance between pixel centres, is also shown in millimetres.',
    steps: ['Enter the width and height in pixels.', 'Enter the diagonal size in inches.', 'Read the pixel density.'],
    faq: [
      [
        'What is a good pixel density?',
        'It depends on how far away you sit. Desktop monitors look sharp at about 100 to 110 pixels per inch, phones need much more because they are held closer.',
      ],
      ['What is the diagonal in pixels?', 'The square root of the width squared plus the height squared. For 1920 by 1080 that is about 2,203 pixels.'],
      [
        'Does a higher number always look better?',
        'Only up to the limit of the eye at the usual viewing distance. Beyond it, extra pixels cannot be seen, though they cost battery and processing power.',
      ],
      [
        'Is the screen size the visible diagonal?',
        'Use the advertised diagonal, which is measured corner to corner of the display area and not including the frame.',
      ],
    ],
    fields: [
      f.num('w', 'Width (px)', 1920, { min: 1, step: 1 }),
      f.num('h', 'Height (px)', 1080, { min: 1, step: 1 }),
      f.num('d', 'Diagonal (inches)', 24, { min: 0.1, step: 0.1 }),
    ],
    run: (v) => {
      const [w, h, d] = [num(v.w), num(v.h), num(v.d)];
      if (!(w > 0) || !(h > 0) || !(d > 0)) return [msg('error', 'Enter sizes above zero.')];
      const diag = Math.hypot(w, h);
      const ppi = diag / d;
      return [stats(['Pixel density', `${ppi.toFixed(2)} PPI`], ['Diagonal in pixels', r4(diag)], ['Dot pitch', `${r4(25.4 / ppi)} mm`])];
    },
    checks: [{ includes: ['Pixel density: 91.79 PPI', 'Dot pitch: 0.2767 mm'] }, { values: { d: '0' }, includes: ['above zero'] }],
    related: ['megapixel-calculator', 'pixels-to-percent'],
  }),
];

export const BUSINESS_K = [
  BUSINESS({
    slug: 'salary-to-hourly-converter',
    name: 'Salary to Hourly Wage Converter',
    title: 'Salary to Hourly Wage: What Is Your Annual Pay Per Hour?',
    desc: 'Convert an annual salary to an hourly, daily, weekly and monthly rate from your hours per week and weeks per year. Free and instant.',
    lead: 'Enter your annual salary and your working hours to see what it comes to per hour.',
    about:
      'An annual salary divided by the hours you work in a year gives the hourly rate. With 40 hours a week for 52 weeks that is 2,080 hours, so 52,000 a year is 25 an hour. The tool also shows the weekly, daily and monthly equivalents. The result is gross pay, before tax. Unpaid leave, or paid holidays you do not work, change the hours, so adjust the weeks to match your own year.',
    steps: ['Enter your annual salary.', 'Enter the hours per week and weeks per year.', 'Read the hourly and other rates.'],
    faq: [
      [
        'How many working hours are in a year?',
        'A standard full-time year is 2,080 hours, from 40 hours a week for 52 weeks. Fewer weeks or shorter weeks give a higher hourly rate for the same salary.',
      ],
      [
        'Is the hourly rate before or after tax?',
        'Before. It is gross pay. Your take-home rate depends on income tax, social contributions and any other deductions.',
      ],
      [
        'Should paid holidays count as hours worked?',
        'If you are paid for them, include them, which means using 52 weeks. If you want the rate for hours actually worked, reduce the weeks by your leave.',
      ],
      [
        'How is the daily rate worked out?',
        'As the weekly pay divided by five working days. Change the hours per week if your pattern is different, for example four long days.',
      ],
    ],
    fields: [
      f.num('a', 'Annual salary ($)', 52000, { min: 0, step: 500 }),
      f.num('h', 'Hours per week', 40, { min: 1, max: 168, step: 1 }),
      f.num('w', 'Weeks per year', 52, { min: 1, max: 52, step: 1 }),
    ],
    run: (v) => {
      const [a, h, w] = [num(v.a), num(v.h), num(v.w)];
      if (!(a >= 0) || !(h > 0) || !(w > 0)) return [msg('error', 'Enter a salary of zero or more, and hours and weeks above zero.')];
      return [
        stats(
          ['Hourly', `$${money(a / (h * w))}`],
          ['Daily (5 days)', `$${money(a / w / 5)}`],
          ['Weekly', `$${money(a / w)}`],
          ['Monthly', `$${money(a / 12)}`],
        ),
      ];
    },
    checks: [
      { includes: ['Hourly: $25.00', 'Daily (5 days): $200.00', 'Weekly: $1,000.00', 'Monthly: $4,333.33'] },
      { values: { h: '0' }, includes: ['above zero'] },
    ],
    related: ['hourly-to-annual-salary', 'sales-commission-calculator'],
  }),
  BUSINESS({
    slug: 'recovery-percentage-calculator',
    name: 'Recovery Percentage Calculator',
    title: 'Recovery Percentage: What Gain Is Needed After a Loss?',
    desc: 'Find the percentage gain needed to get back to the starting value after a percentage fall. Free, private and instant.',
    lead: 'Enter a percentage drop and see how much it has to rise to recover.',
    about:
      'Percentages are taken from a changing base, so a fall and a rise of the same size do not cancel. A value that drops 20 percent is at 80 percent of where it began, and to get back to 100 it must rise by a quarter of 80, which is 25 percent. A 50 percent drop needs a 100 percent gain to recover. The deeper the fall, the steeper the climb, which is why avoiding big losses matters.',
    steps: ['Enter the percentage the value fell.', 'Read the gain needed.', 'See the value after the fall.'],
    faq: [
      [
        'Why is the gain bigger than the loss?',
        'Because the gain applies to a smaller amount. After a fall, you have less to grow from, so a larger percentage is needed to cover the same sum.',
      ],
      [
        'What gain recovers a 90 percent loss?',
        'Nine hundred percent. After a 90 percent fall you hold a tenth of the start, and it must grow tenfold, which is a rise of 900 percent.',
      ],
      [
        'Does the formula work for prices and investments alike?',
        'Yes. It is plain arithmetic for any value, whether a share price, a population or a balance, and gives no forecast of what will happen.',
      ],
      [
        'Why is a 100 percent fall not accepted?',
        'A value at zero cannot grow back by any percentage, because a percentage of zero is zero, so the gain needed would be infinite.',
      ],
    ],
    fields: [f.num('p', 'Drop (%)', 20, { min: 0, max: 99.99, step: 1 })],
    run: (v) => {
      const p = num(v.p);
      if (!(p >= 0 && p < 100)) return [msg('error', 'Enter a drop of at least 0 and less than 100 percent.')];
      return [stats(['Gain needed to recover', `${r4((p / (100 - p)) * 100)}%`], ['Value after a drop, from 100', r4(100 - p)])];
    },
    checks: [
      { includes: ['Gain needed to recover: 25%', 'Value after a drop, from 100: 80'] },
      { values: { p: '50' }, includes: ['Gain needed to recover: 100%'] },
      { values: { p: '100' }, includes: ['less than 100'] },
    ],
    related: ['successive-change-table', 'roi-quick-calculator'],
  }),
];

export const FILES_K = [
  FILES({
    slug: 'compression-ratio-calculator',
    name: 'Compression Ratio Calculator',
    title: 'Compression Ratio Calculator: Original Size Against Compressed Size',
    desc: 'Work out the compression ratio and the space saved from the size of a file before and after compression. Free, private and instant.',
    lead: 'Enter the size before and after compressing to see the ratio and the saving.',
    about:
      'The compression ratio compares the original size of a file with its compressed size. A 10 megabyte file that shrinks to 2.5 megabytes has a ratio of 4 to 1 and has saved 75 percent of its space. Text and code compress very well, often to a fifth of their size or less, while photos, music and video are already compressed and gain little. Use the same unit for both sizes.',
    steps: ['Enter the original size.', 'Enter the compressed size, in the same unit.', 'Read the ratio and the space saved.'],
    faq: [
      [
        'What is a good compression ratio?',
        'It depends on the data. Plain text can reach 4 or 5 to 1, while JPEG photos and MP3 files barely shrink, because they are already compressed.',
      ],
      [
        'What is the difference between ratio and savings?',
        'The ratio is original over compressed, such as 4 to 1. The saving is the share of space removed, such as 75 percent. They describe the same result.',
      ],
      [
        'Can the result be larger than the original?',
        'Yes, for data that cannot be compressed, such as random bytes or a file that is already compressed. The ratio is then below 1 and the saving is negative.',
      ],
      ['Does the unit matter?', 'No, as long as both sizes use the same one. The ratio and the percentage come out the same in bytes, kilobytes or megabytes.'],
    ],
    fields: [f.num('o', 'Original size', 10, { min: 0.0001, step: 0.5 }), f.num('c', 'Compressed size (same unit)', 2.5, { min: 0.0001, step: 0.5 })],
    run: (v) => {
      const [o, c] = [num(v.o), num(v.c)];
      if (!(o > 0) || !(c > 0)) return [msg('error', 'Enter sizes above zero.')];
      return [
        stats(
          ['Compression ratio', `${r4(o / c)} : 1`],
          ['Space saved', `${r4((1 - c / o) * 100)}%`],
          ['Compressed size as a share of original', `${r4((c / o) * 100)}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Compression ratio: 4 : 1', 'Space saved: 75%', 'Compressed size as a share of original: 25%'] },
      { values: { c: '20' }, includes: ['Space saved: -100%'] },
      { values: { o: '0' }, includes: ['above zero'] },
    ],
    related: ['file-size-converter', 'photo-storage-estimator'],
  }),
];
