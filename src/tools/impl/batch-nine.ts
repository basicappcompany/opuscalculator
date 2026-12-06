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
const SOCIAL = makeTool('social');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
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
  const t = new Date(Date.UTC(2000, mo - 1, d));
  t.setUTCFullYear(y);
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, m: mo, d } : null;
};

export const TEXT_K = [
  TEXT({
    slug: 'acronym-maker',
    name: 'Acronym Maker',
    title: 'Acronym Maker: Make an Acronym From a Phrase',
    desc: 'Turn a phrase into an acronym by taking the first letter of each word, with an option to skip small words such as of and the. Free and instant.',
    lead: 'Type any phrase and get its acronym, made from the first letters of its words.',
    about:
      'An acronym is built from the first letters of the words in a name, such as PNG for Portable Network Graphics. The tool takes the first letter of every word and writes it in capitals. Small linking words such as of, the and and are often left out, so Point of Sale becomes PS, and you can switch that off to keep every word. Hyphens split words.',
    steps: ['Type or paste the phrase.', 'Choose whether to skip small words.', 'Copy the acronym.'],
    faq: [
      [
        'Which small words are skipped?',
        'A, an, and, for, in, of, on, the and to. They are left out only when the option is on, so you can keep them if your style guide asks for it.',
      ],
      [
        'Is an acronym the same as an initialism?',
        'Some writers say an acronym is spoken as a word, like NASA, while an initialism is spoken letter by letter, like FBI. In everyday use both are called acronyms.',
      ],
      [
        'How are hyphenated words handled?',
        'A hyphen counts as a break, so each part adds a letter. Mother-in-law gives MIL, or ML when the small word in is skipped.',
      ],
      [
        'Can I make several acronyms at once?',
        'Put each phrase on its own line, and you get one acronym per line, in the same order, which suits a glossary or a list of project names.',
      ],
    ],
    fields: [f.area('t', 'Phrase (one per line)', 'Portable Network Graphics', { rows: 3 }), f.check('skip', 'Skip small words (of, the, and)', true)],
    run: (v) => {
      const small = new Set(['a', 'an', 'and', 'for', 'in', 'of', 'on', 'the', 'to']);
      const lines = v.t.split(/\r?\n/).map((l) => {
        const w = l.split(/[\s-]+/).filter((x) => /[\p{L}\p{N}]/u.test(x));
        const keep = isOn(v.skip) ? w.filter((x) => !small.has(x.toLowerCase())) : w;
        return (keep.length ? keep : w).map((x) => (x.match(/[\p{L}\p{N}]/u) ?? [''])[0].toUpperCase()).join('');
      });
      return [out(lines.join('\n'), 'Acronym', 3)];
    },
    checks: [{ includes: ['PNG'] }, { values: { t: 'Point of Sale' }, includes: ['PS'] }, { values: { t: 'Point of Sale', skip: 'false' }, includes: ['POS'] }],
    related: ['word-counter', 'text-cleaner'],
  }),
  TEXT({
    slug: 'line-number-adder',
    name: 'Line Number Adder',
    title: 'Line Number Adder: Put a Number in Front of Each Line',
    desc: 'Add line numbers to a text or a list, with a start number and a separator you choose. Free, private and instant.',
    lead: 'Paste your lines and get them back numbered.',
    about:
      'Numbering lines helps when you quote code, review a poem, refer to a clause in a contract or turn a plain list into a numbered one. Each line gets its number, a separator and then the original text. You pick the number to start from and the separator, so a list can begin at 1, or a long document can carry on from where an earlier part stopped. Blank lines are numbered too.',
    steps: ['Paste your lines.', 'Choose the first number and the separator.', 'Copy the numbered lines.'],
    faq: [
      [
        'Are blank lines numbered?',
        'Yes, every line gets a number so that the numbers match the line positions in your original, which is what you want when you refer to a line.',
      ],
      [
        'Can I start from a number other than 1?',
        'Yes. Set the first number to continue a list from an earlier part, or to match the line numbers of a file you are quoting from.',
      ],
      [
        'Does it pad the numbers to equal width?',
        'No. The numbers are written as they are, so line 9 and line 10 differ in width. For aligned code listings use a monospaced font and pad by hand.',
      ],
      [
        'How do I remove the numbers again?',
        'Use the find and replace tool with a pattern for digits at the start of each line, or a text cleaner that strips leading numbers.',
      ],
    ],
    fields: [
      f.area('t', 'Lines', 'apples\npears\nplums', { rows: 5 }),
      f.num('start', 'First number', 1, { step: 1 }),
      f.select('sep', 'Separator', '. ', [
        ['. ', 'Full stop (1. )'],
        [': ', 'Colon (1: )'],
        [' ', 'Space (1 )'],
        [') ', 'Bracket (1) )'],
      ]),
    ],
    run: (v) => {
      const s = Math.floor(num(v.start));
      if (!Number.isFinite(s)) return [msg('error', 'Enter a whole number to start from.')];
      return [
        out(
          v.t
            .split(/\r?\n/)
            .map((l, i) => `${s + i}${v.sep}${l}`)
            .join('\n'),
          'Numbered lines',
        ),
      ];
    },
    checks: [{ includes: ['1. apples\n2. pears\n3. plums'] }, { values: { start: '5', sep: ': ' }, includes: ['5: apples\n6: pears'] }],
    related: ['sort-lines', 'text-cleaner'],
  }),
  TEXT({
    slug: 'isogram-checker',
    name: 'Isogram Checker',
    title: 'Isogram Checker: Does Any Letter Repeat in the Word?',
    desc: 'Check whether a word or phrase is an isogram, with no repeated letters, and see which letters repeat. Free, private and instant.',
    lead: 'Type a word and find out whether every letter is different.',
    about:
      'An isogram is a word in which no letter appears more than once, such as lumberjack or background. The tool ignores case, spaces, hyphens and punctuation, counts only letters, and lists any letter that repeats. Word puzzle fans use it to check an entry, and teachers use it for spelling games. Longer isograms are rare in English, and the longest in common use has about fifteen letters.',
    steps: ['Type a word or phrase.', 'Read whether it is an isogram.', 'See which letters repeat, if any.'],
    faq: [
      ['Does case matter?', 'No. A capital and a small letter are the same letter, so the word Aa is not an isogram, because the letter a appears twice.'],
      [
        'Are spaces and hyphens counted?',
        'They are ignored. Only letters are compared, so a phrase such as big dwarf cat can be an isogram if no letter repeats across the words.',
      ],
      [
        'Is every short word an isogram?',
        'Many are, such as cat and dog, but any word with a doubled letter, like hello or moon, is not. Long words are far less likely to qualify.',
      ],
      [
        'What about accented letters?',
        'They are treated as different letters from the plain ones, so e and é do not count as a repeat. Remove accents first if you want them to match.',
      ],
    ],
    fields: [f.text('t', 'Word or phrase', 'lumberjack')],
    run: (v) => {
      const letters = (v.t.toLowerCase().match(/\p{L}/gu) ?? []) as string[];
      if (!letters.length) return [msg('info', 'Type a word with at least one letter.')];
      const count = new Map<string, number>();
      for (const c of letters) count.set(c, (count.get(c) ?? 0) + 1);
      const rep = [...count].filter(([, n]) => n > 1).map(([c]) => c);
      return [
        stats(['Isogram', rep.length ? 'No' : 'Yes'], ['Letters counted', String(letters.length)], ['Repeated letters', rep.length ? rep.join(', ') : 'None']),
      ];
    },
    checks: [
      { includes: ['Isogram: Yes', 'Letters counted: 10', 'Repeated letters: None'] },
      { values: { t: 'hello' }, includes: ['Isogram: No', 'Repeated letters: l'] },
      { values: { t: '123' }, includes: ['at least one letter'] },
    ],
    related: ['character-frequency', 'word-counter'],
  }),
];

export const DEVELOPER_I = [
  DEV({
    slug: 'umask-calculator',
    name: 'Umask Calculator',
    title: 'Umask Calculator: Default File and Folder Permissions',
    desc: 'Enter a umask such as 022 and see the default permissions it gives new files and directories on Linux and macOS. Free and instant.',
    lead: 'Type a umask to see what permissions new files and folders get.',
    about:
      'On Linux and macOS the umask lists the permission bits that are removed from every new file or folder. New files start from 666 and new directories from 777, and the umask is taken away from them, digit by digit. A umask of 022 therefore gives files 644 and directories 755, while 077 keeps everything private to the owner. The tool does that sum for you.',
    steps: ['Enter a three-digit umask.', 'Read the file and directory permissions.', 'Set the umask in your shell profile if you want it to last.'],
    faq: [
      [
        'What does a umask of 022 mean?',
        'It removes write permission from the group and others. New files become 644 and new directories 755, which is the usual default on many systems.',
      ],
      [
        'Why do files start from 666 and not 777?',
        'The system never makes a new file executable by default, so it starts without the execute bit, and you add it with chmod when needed.',
      ],
      [
        'What is a safe umask for private files?',
        'A umask of 077 removes all access for the group and others, so only the owner can read or write what is created, which suits a home folder with keys.',
      ],
      [
        'How do I set it?',
        'Run umask followed by the value in a shell, or add the line to your profile file so it applies to every session. A running program keeps the umask it started with.',
      ],
    ],
    fields: [f.text('u', 'Umask (octal)', '022')],
    run: (v) => {
      const m = /^[0-7]{3,4}$/.exec(v.u.trim());
      if (!m) return [msg('error', 'Enter three octal digits, such as 022.')];
      const d = v.u.trim().slice(-3).split('').map(Number);
      const file = d.map((x) => 6 & ~x & 7).join('');
      const dir = d.map((x) => 7 & ~x & 7).join('');
      return [stats(['Umask', d.join('')], ['New files', file], ['New directories', dir])];
    },
    checks: [
      { includes: ['New files: 644', 'New directories: 755'] },
      { values: { u: '077' }, includes: ['New files: 600', 'New directories: 700'] },
      { values: { u: '9' }, includes: ['three octal digits'] },
    ],
    related: ['chmod-calculator', 'cidr-host-counter'],
  }),
  DEV({
    slug: 'cidr-host-counter',
    name: 'CIDR Host Counter',
    title: 'CIDR Host Counter: How Many Addresses in a /24 Block?',
    desc: 'Enter a CIDR prefix length from 0 to 32 and see the subnet mask, the total addresses and the usable hosts. Free and instant.',
    lead: 'Type a prefix length such as 24 to see the size of the network.',
    about:
      'A CIDR prefix such as /24 says how many of the 32 bits of an IPv4 address name the network. The remaining bits count the addresses in the block, so a /24 holds 256, of which 254 can be given to hosts because the first address names the network and the last is the broadcast. Smaller prefix numbers give bigger networks. The tool gives the mask and the counts.',
    steps: ['Enter the prefix length.', 'Read the subnet mask.', 'Check the total and usable addresses.'],
    faq: [
      [
        'Why are two addresses not usable?',
        'In ordinary subnets the first address identifies the network and the last is the broadcast address, so neither can be given to a device.',
      ],
      [
        'What about a /31 or a /32?',
        'A /31 has two addresses and is used on point-to-point links with no broadcast, and a /32 is a single address, used to name one host or one route.',
      ],
      [
        'How do I turn a mask into a prefix?',
        'Count the bits that are set to one. The mask 255.255.255.0 has twenty-four of them, so it is a /24, and 255.255.0.0 is a /16.',
      ],
      ['Does this work for IPv6?', 'No. IPv6 addresses have 128 bits, and networks are usually a /64, so the counting here applies only to IPv4.'],
    ],
    fields: [f.num('p', 'Prefix length', 24, { min: 0, max: 32, step: 1 })],
    run: (v) => {
      const p = Math.floor(num(v.p));
      if (!(p >= 0 && p <= 32)) return [msg('error', 'Enter a prefix length from 0 to 32.')];
      const total = 2 ** (32 - p);
      const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
      const usable = p === 32 ? 1 : p === 31 ? 2 : total - 2;
      return [
        stats(
          ['Subnet mask', [24, 16, 8, 0].map((s) => (mask >>> s) & 255).join('.')],
          ['Total addresses', total.toLocaleString('en-US')],
          ['Usable hosts', usable.toLocaleString('en-US')],
        ),
      ];
    },
    checks: [
      { includes: ['Subnet mask: 255.255.255.0', 'Total addresses: 256', 'Usable hosts: 254'] },
      { values: { p: '30' }, includes: ['Subnet mask: 255.255.255.252', 'Usable hosts: 2'] },
      { values: { p: '32' }, includes: ['Usable hosts: 1'] },
      { values: { p: '33' }, includes: ['0 to 32'] },
    ],
    related: ['ip-to-integer', 'umask-calculator'],
  }),
  DEV({
    slug: 'json-depth-checker',
    name: 'JSON Depth Checker',
    title: 'JSON Depth Checker: Nesting Depth and Structure Counts',
    desc: 'Measure how deeply a JSON document is nested and count its objects, arrays and keys. Free, private and instant.',
    lead: 'Paste JSON and see how deep it goes.',
    about:
      'Deeply nested JSON is hard to read and can break parsers, which often limit the depth they accept. The tool parses your document and reports the nesting depth, where a single object or array is one level, along with the number of objects, arrays and keys. Use it to check data before sending it to an API, or to decide whether a structure should be flattened.',
    steps: ['Paste your JSON.', 'Read the depth and the counts.', 'Flatten the data if it nests too deeply.'],
    faq: [
      ['How is depth counted?', 'A plain value has depth 0, an object or array adds one level, so an object holding an array of numbers has depth 2.'],
      [
        'What depth is too much?',
        'Many parsers stop somewhere between 20 and 512 levels, and data beyond five or six levels is hard for people to follow. Flatter data is easier to query.',
      ],
      ['Are empty objects counted?', 'Yes. An empty object or array is still one level, and it adds one to the count of objects or arrays.'],
      [
        'What if the JSON is invalid?',
        'The tool shows the parser message, such as an unexpected character and its position, so you can fix the text and check again.',
      ],
    ],
    fields: [f.area('j', 'JSON', '{"a":{"b":[1]}}', { rows: 6, mono: true })],
    run: (v) => {
      let d: unknown;
      try {
        d = JSON.parse(v.j);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      let objects = 0;
      let arrays = 0;
      let keys = 0;
      const depth = (x: unknown): number => {
        if (Array.isArray(x)) {
          arrays++;
          return 1 + Math.max(0, ...x.map(depth));
        }
        if (x && typeof x === 'object') {
          objects++;
          const o = Object.values(x as Record<string, unknown>);
          keys += o.length;
          return 1 + Math.max(0, ...o.map(depth));
        }
        return 0;
      };
      const dp = depth(d);
      return [stats(['Nesting depth', String(dp)], ['Objects', String(objects)], ['Arrays', String(arrays)], ['Keys', String(keys)])];
    },
    checks: [
      { includes: ['Nesting depth: 3', 'Objects: 2', 'Arrays: 1', 'Keys: 2'] },
      { values: { j: '5' }, includes: ['Nesting depth: 0'] },
      { values: { j: '{' }, includes: ['Not valid JSON'] },
    ],
    related: ['json-formatter', 'json-schema-generator'],
  }),
];

export const DATA_H = [
  DATA({
    slug: 'running-total-calculator',
    name: 'Running Total Calculator',
    title: 'Running Total Calculator: Cumulative Sum of a List',
    desc: 'Work out the running total of a list of numbers, showing the cumulative sum after each value. Free, private and instant.',
    lead: 'Paste your numbers and see the total after each one.',
    about:
      'A running total, or cumulative sum, adds each new value to everything before it. It shows how a balance, a tally of sales or a count of steps builds up over time. The tool reads your numbers in order, writes the sum after each one in a table and gives the final total. Negative numbers are allowed, so it also works for a balance that goes up and down.',
    steps: ['Paste your numbers in order.', 'Read the running total after each value.', 'Copy the table.'],
    faq: [
      [
        'What is a running total used for?',
        'Tracking a bank balance, cumulative sales through a month, distance covered over a run or any quantity that builds as new amounts are added.',
      ],
      [
        'Can the numbers be negative?',
        'Yes. A negative value lowers the total, so the running total can fall, which is how a balance with withdrawals behaves.',
      ],
      ['How are the numbers separated?', 'By spaces, commas, semicolons or line breaks, so you can paste a column from a spreadsheet straight in.'],
      ['Is the order important?', 'Yes. The final total is the same in any order, but the running totals along the way depend on the order of the list.'],
    ],
    fields: [f.area('n', 'Numbers', '1 2 3 4', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      let t = 0;
      const rows = n.map((x) => {
        t += x;
        return [String(x), r4(t)];
      });
      return [stats(['Final total', r4(t)]), { kind: 'table', head: ['Value', 'Running total'], rows }];
    },
    checks: [
      { includes: ['Final total: 10', '1\t1', '2\t3', '3\t6', '4\t10'] },
      { values: { n: '5 -2' }, includes: ['-2\t3'] },
      { values: { n: '1 x' }, includes: ['is not a number'] },
    ],
    related: ['number-list-statistics', 'percentile-calculator'],
  }),
  DATA({
    slug: 'geometric-mean-calculator',
    name: 'Geometric Mean Calculator',
    title: 'Geometric Mean Calculator, Compared With the Average',
    desc: 'Find the geometric mean of a list of positive numbers and compare it with the ordinary average. Free, private and instant.',
    lead: 'Paste positive numbers and get their geometric mean.',
    about:
      'The geometric mean multiplies the numbers together and takes the root that matches how many there are, so the geometric mean of 2 and 8 is the square root of 16, which is 4. It suits growth rates, ratios and anything that compounds, where the ordinary average would overstate the typical value. It needs positive numbers, because a zero or negative value has no meaningful root.',
    steps: ['Paste positive numbers.', 'Read the geometric mean.', 'Compare it with the arithmetic mean.'],
    faq: [
      [
        'When should I use the geometric mean?',
        'For rates of change and ratios, such as average investment growth over several years, where each value multiplies the one before it.',
      ],
      [
        'Why must the numbers be positive?',
        'A zero makes the product zero, and the root of a negative number is not a real number, so the geometric mean is defined only for values above zero.',
      ],
      [
        'Is it always smaller than the average?',
        'It is never larger. The two are equal only when every number is the same, and the more the values differ, the bigger the gap becomes.',
      ],
      [
        'How is it worked out here?',
        'The tool averages the natural logarithms of the numbers and raises e to that result, which avoids overflow with long lists of large values.',
      ],
    ],
    fields: [f.area('n', 'Positive numbers', '2 8', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      if (n.some((x) => x <= 0)) return [msg('error', 'Every number must be positive.')];
      const g = Math.exp(n.reduce((a, b) => a + Math.log(b), 0) / n.length);
      return [stats(['Geometric mean', r4(g)], ['Arithmetic mean', r4(n.reduce((a, b) => a + b, 0) / n.length)], ['Count', String(n.length)])];
    },
    checks: [{ includes: ['Geometric mean: 4', 'Arithmetic mean: 5', 'Count: 2'] }, { values: { n: '0 4' }, includes: ['must be positive'] }],
    related: ['number-list-statistics', 'z-score-calculator'],
  }),
  DATA({
    slug: 'range-midrange-calculator',
    name: 'Range and Midrange Calculator',
    title: 'Range and Midrange Calculator for a List of Numbers',
    desc: 'Find the smallest value, the largest, the range and the midrange of a list of numbers. Free, private and instant.',
    lead: 'Paste numbers and see their range and midrange.',
    about:
      'The range is the largest value minus the smallest, a quick measure of how spread out the data is. The midrange is the point halfway between the two, the smallest plus the largest divided by two. Both use only the two extremes, so a single unusual value changes them a lot. For a steadier view of the spread, look at the interquartile range or the standard deviation.',
    steps: ['Paste your numbers.', 'Read the minimum, maximum, range and midrange.', 'Use other measures if outliers distort the range.'],
    faq: [
      [
        'What is the difference between range and midrange?',
        'The range is how far apart the extremes are, and the midrange is the value halfway between them, so one measures spread and the other a centre.',
      ],
      [
        'Why is the range sensitive to outliers?',
        'It uses only the highest and lowest values, so one extreme number can stretch it, although the rest of the data sits closely together.',
      ],
      [
        'Is the midrange the same as the median?',
        'No. The median is the middle value of the sorted list, while the midrange depends only on the two ends, and the two can be far apart.',
      ],
      ['Can I use negative numbers?', 'Yes. The range is always zero or more, and the midrange can be negative if the extremes lean below zero.'],
    ],
    fields: [f.area('n', 'Numbers', '2 4 9', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      const [lo, hi] = [Math.min(...n), Math.max(...n)];
      return [stats(['Minimum', r4(lo)], ['Maximum', r4(hi)], ['Range', r4(hi - lo)], ['Midrange', r4((hi + lo) / 2)])];
    },
    checks: [{ includes: ['Minimum: 2', 'Maximum: 9', 'Range: 7', 'Midrange: 5.5'] }, { values: { n: '-4 4' }, includes: ['Range: 8', 'Midrange: 0'] }],
    related: ['outlier-detector', 'number-list-statistics'],
  }),
];

export const SECURITY_H = [
  SECURITY({
    slug: 'combination-counter',
    name: 'Combination Counter',
    title: 'Combination Counter: How Many Codes Can a PIN or Password Have?',
    desc: 'Count the possible combinations of a code from its length and the characters allowed, with the strength in bits. Free and instant.',
    lead: 'Choose the character set and the length to count the possible codes.',
    about:
      'The number of possible codes is the size of the character set raised to the power of the length. A four-digit PIN has 10 to the power 4, or 10,000, combinations, while eight lowercase letters give about 208 billion. The tool also gives the strength in bits and how long trying them all would take at a billion guesses a second. Real attackers use smarter guesses, so treat the figure as a ceiling.',
    steps: ['Choose the characters allowed.', 'Enter the length.', 'Read the combinations and the time to try them all.'],
    faq: [
      [
        'What are bits of strength?',
        'The base-2 logarithm of the combinations. Each extra bit doubles the number of guesses needed, so 40 bits is a thousand times harder than 30.',
      ],
      [
        'Why is a long code better than a complex one?',
        'Each added character multiplies the total by the size of the set, so length grows the count faster than adding a few symbols to a short code.',
      ],
      [
        'Does this assume the code is random?',
        'Yes. Codes people choose, such as birthdays or 1234, fall in a tiny part of the space and are tried first, so they are far weaker than the count suggests.',
      ],
      [
        'Why a billion guesses a second?',
        'It is a round figure for an offline attack on a fast hash. Online services lock an account after a few tries, which makes guessing much slower.',
      ],
    ],
    fields: [
      f.select('set', 'Characters allowed', '10', [
        ['10', 'Digits (10)'],
        ['26', 'Lowercase letters (26)'],
        ['36', 'Lowercase and digits (36)'],
        ['52', 'Upper and lowercase (52)'],
        ['62', 'Letters and digits (62)'],
        ['94', 'All printable ASCII (94)'],
      ]),
      f.num('len', 'Length', 4, { min: 1, max: 32, step: 1 }),
    ],
    run: (v) => {
      const [size, n] = [Number(v.set), Math.floor(num(v.len))];
      if (!(n >= 1 && n <= 32)) return [msg('error', 'Enter a length from 1 to 32.')];
      const total = BigInt(size) ** BigInt(n);
      const s = Number(total) / 1e9;
      const time =
        s < 1
          ? 'under a second'
          : s < 60
            ? `${r4(s)} seconds`
            : s < 3600
              ? `${r4(s / 60)} minutes`
              : s < 86400
                ? `${r4(s / 3600)} hours`
                : s < 31557600
                  ? `${r4(s / 86400)} days`
                  : `${(s / 31557600).toExponential(2)} years`;
      return [
        stats(
          ['Combinations', total.toLocaleString('en-US')],
          ['Strength', `${(n * Math.log2(size)).toFixed(2)} bits`],
          ['Time to try all at 1 billion a second', time],
        ),
      ];
    },
    checks: [
      { includes: ['Combinations: 10,000', 'Strength: 13.29 bits', 'under a second'] },
      { values: { set: '26', len: '8' }, includes: ['Combinations: 208,827,064,576', 'minutes'] },
      { values: { len: '0' }, includes: ['1 to 32'] },
    ],
    related: ['password-strength-checker', 'hash-generator'],
  }),
];

export const TIME_H = [
  TIME({
    slug: 'weekday-finder',
    name: 'Weekday Finder',
    title: 'Weekday Finder: What Day of the Week Is a Date?',
    desc: 'Pick any date and see which day of the week it falls on, with the day of the year and week position. Free, private and instant.',
    lead: 'Choose a date to find out the day of the week.',
    about:
      'Every date falls on a particular day of the week, and it follows a regular cycle in the Gregorian calendar. The tool works out the weekday of the date you choose, and shows the day number within the year, which helps when planning, checking an anniversary or settling which day of the week a past event happened on. It uses the same proleptic calendar as most software, extending the rules back before 1582.',
    steps: ['Pick a date.', 'Read the weekday.', 'Check the day of the year if you need it.'],
    faq: [
      [
        'Is the answer right for old dates?',
        "It applies today's Gregorian rules backwards, which is what most software does. Countries switched from the Julian calendar at different times, so a historical date may differ.",
      ],
      [
        'How can I work out a weekday in my head?',
        'Methods such as the Doomsday rule give each year an anchor day, and then you count the days from it. The tool does that arithmetic for you.',
      ],
      ['Does the day of the year count from 1 January?', 'Yes. 1 January is day 1, and 31 December is day 365, or 366 in a leap year.'],
      [
        'Why do some years repeat the same calendar?',
        'A common year has 52 weeks and one day, so the weekdays shift by one each year, and by two after a leap year, until a calendar comes round again.',
      ],
    ],
    fields: [dateField('d', 'Date', '2026-12-25')],
    run: (v) => {
      const p = parseDate(v.d);
      if (!p) return [msg('error', 'Pick a valid date.')];
      const t = new Date(Date.UTC(2000, p.m - 1, p.d));
      t.setUTCFullYear(p.y);
      const start = new Date(Date.UTC(2000, 0, 1));
      start.setUTCFullYear(p.y);
      return [stats(['Weekday', DAYS[t.getUTCDay()]], ['Day of the year', String(Math.round((t.getTime() - start.getTime()) / 86400000) + 1)])];
    },
    checks: [
      { includes: ['Weekday: Friday', 'Day of the year: 359'] },
      { values: { d: '2024-02-29' }, includes: ['Weekday: Thursday', 'Day of the year: 60'] },
      { values: { d: '2023-02-30' }, includes: ['valid date'] },
    ],
    related: ['day-of-year-calculator', 'leap-year-checker'],
  }),
  TIME({
    slug: 'quarter-finder',
    name: 'Quarter of the Year Finder',
    title: 'Quarter Finder: Which Calendar Quarter Is a Date In?',
    desc: 'Pick a date and see its calendar quarter, with the first and last day of that quarter. Free, private and instant.',
    lead: 'Choose a date to see which quarter of the year it belongs to.',
    about:
      'Businesses report results by quarter, and the calendar year is split into four of three months each: January to March, April to June, July to September and October to December. The tool names the quarter of the date you choose and gives its first and last day, which is useful for reports, tax deadlines and planning. A company with a different financial year will number its quarters differently.',
    steps: ['Pick a date.', 'Read the quarter.', 'Use the start and end dates in your plan.'],
    faq: [
      [
        'Which months are in each quarter?',
        'Q1 is January to March, Q2 April to June, Q3 July to September and Q4 October to December, for a calendar year starting in January.',
      ],
      [
        'What about a fiscal year?',
        'A fiscal year can start in any month, so its quarters are shifted. A year starting in April has Q1 from April to June. This tool uses the calendar year.',
      ],
      ['How many days are in a quarter?', 'Between 90 and 92. Q1 has 90 days, or 91 in a leap year, Q2 has 91, and Q3 and Q4 have 92 each.'],
      [
        'Why do companies use quarters?',
        'They give regular points to report results, set targets and pay taxes, short enough to react to and long enough to smooth out weekly noise.',
      ],
    ],
    fields: [dateField('d', 'Date', '2026-12-07')],
    run: (v) => {
      const p = parseDate(v.d);
      if (!p) return [msg('error', 'Pick a valid date.')];
      const q = Math.floor((p.m - 1) / 3) + 1;
      const sm = (q - 1) * 3;
      const last = new Date(Date.UTC(2001, sm + 3, 0)).getUTCDate();
      const pad = (n: number): string => String(n).padStart(2, '0');
      const y = String(p.y).padStart(4, '0');
      return [
        stats(
          ['Quarter', `Q${q} ${y}`],
          ['Months', `${MONTHS[sm]} to ${MONTHS[sm + 2]}`],
          ['First day', `${y}-${pad(sm + 1)}-01`],
          ['Last day', `${y}-${pad(sm + 3)}-${pad(last)}`],
        ),
      ];
    },
    checks: [
      { includes: ['Quarter: Q4 2026', 'Months: October to December', 'First day: 2026-10-01', 'Last day: 2026-12-31'] },
      { values: { d: '2026-05-15' }, includes: ['Quarter: Q2 2026', 'Last day: 2026-06-30'] },
      { values: { d: 'x' }, includes: ['valid date'] },
    ],
    related: ['weekday-finder', 'day-of-year-calculator'],
  }),
];

export const DESIGN_H = [
  DESIGN({
    slug: 'alpha-to-solid-color',
    name: 'Transparent to Solid Color Converter',
    title: 'Transparent to Solid Color: Flatten an Alpha Colour on a Background',
    desc: 'Work out the solid hex colour you get when a transparent colour is laid over a background, for a given opacity. Free and instant.',
    lead: 'Enter a colour, its opacity and the background to get the solid colour that looks the same.',
    about:
      'A colour with an opacity below 100 percent lets the background show through, and what you see is a blend of the two. Each red, green and blue value is the colour times the opacity plus the background times what is left. The tool flattens the blend into one solid hex code, useful where transparency is not supported, such as email, print or an image editor that needs plain colours.',
    steps: ['Choose the colour and enter its opacity.', 'Choose the background colour.', 'Copy the solid hex code.'],
    faq: [
      [
        'Why would I need a solid colour?',
        'Some places ignore transparency, such as many email clients and print files. A solid colour lets you reproduce the look with no alpha channel.',
      ],
      [
        'Does the result depend on the background?',
        'Yes. The same transparent colour gives different solid colours on white and on black, so use the background that the design will really sit on.',
      ],
      [
        'How is the blend calculated?',
        'For each channel the result is the colour times the opacity plus the background times one minus the opacity, rounded to the nearest whole number.',
      ],
      [
        'Is it exact for layered transparency?',
        'For one layer, yes. If several transparent layers are stacked, flatten them one at a time from the bottom, using each result as the next background.',
      ],
    ],
    fields: [f.color('fg', 'Colour', '#ff0000'), f.num('a', 'Opacity (%)', 50, { min: 0, max: 100, step: 1 }), f.color('bg', 'Background', '#ffffff')],
    run: (v) => {
      const [c, b, a] = [parseHex(v.fg), parseHex(v.bg), num(v.a) / 100];
      if (!c || !b) return [msg('error', 'Enter both colours as hex codes such as #ff0000.')];
      if (!(a >= 0 && a <= 1)) return [msg('error', 'Opacity must be from 0 to 100.')];
      const hex = toHex(c.map((x, i) => Math.round(x * a + b[i] * (1 - a))));
      return [{ kind: 'swatch', color: hex, label: `Solid colour ${hex}` }, stats(['Solid colour', hex])];
    },
    checks: [
      { includes: ['Solid colour: #ff8080'] },
      { values: { a: '100' }, includes: ['Solid colour: #ff0000'] },
      { values: { a: '150' }, includes: ['from 0 to 100'] },
    ],
    related: ['color-converter', 'contrast-checker'],
  }),
  DESIGN({
    slug: 'color-to-grayscale',
    name: 'Color to Grayscale Converter',
    title: 'Color to Grayscale: Find the Gray Level of Any Hex Colour',
    desc: 'Convert a hex colour to its gray equivalent using the standard luma weights, and see the gray level from 0 to 255. Free and instant.',
    lead: 'Enter a colour to see the shade of gray that matches its brightness.',
    about:
      'Converting a colour to gray keeps its brightness and drops its hue. The eye is most sensitive to green and least to blue, so the tool weighs the channels at 29.9 percent red, 58.7 percent green and 11.4 percent blue, the long-standing luma weights. The result is the gray that a black and white print or a colour-blind-safe check would show. A pure red turns out darker than a pure green.',
    steps: ['Choose a colour.', 'Read the gray level and its hex code.', 'Use it to check contrast in black and white.'],
    faq: [
      [
        'Why are the weights not equal?',
        'Human vision picks up green as the brightest and blue as the dimmest, so an equal mix would make blue areas look too light and green too dark.',
      ],
      [
        'Where do the weights come from?',
        'They come from the luma formula used in early colour television and still common in image software, 0.299 red, 0.587 green and 0.114 blue.',
      ],
      [
        'Is this the same as desaturating?',
        'Close, but not always. Some editors desaturate by averaging the channels or by changing the saturation value, and the gray they give can differ from the luma-based one.',
      ],
      [
        'Why convert to grayscale at all?',
        'To print without colour, to check that a design still reads when colour is lost, and to see whether two colours differ enough in brightness.',
      ],
    ],
    fields: [f.color('hex', 'Colour', '#ff0000')],
    run: (v) => {
      const c = parseHex(v.hex);
      if (!c) return [msg('error', 'Enter a hex colour such as #ff0000.')];
      const g = Math.round(0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]);
      const hex = toHex([g, g, g]);
      return [{ kind: 'swatch', color: hex, label: `Gray ${hex}` }, stats(['Gray level', `${g} of 255`], ['Gray hex', hex])];
    },
    checks: [
      { includes: ['Gray level: 76 of 255', 'Gray hex: #4c4c4c'] },
      { values: { hex: '#ffffff' }, includes: ['Gray hex: #ffffff'] },
      { values: { hex: 'zz' }, includes: ['Enter a hex colour'] },
    ],
    related: ['color-converter', 'readable-text-color'],
  }),
];

export const BUSINESS_G = [
  BUSINESS({
    slug: 'hourly-to-annual-salary',
    name: 'Hourly to Annual Salary Calculator',
    title: 'Hourly to Annual Salary: What Is Your Hourly Rate per Year?',
    desc: 'Turn an hourly wage into weekly, monthly and annual pay from the hours per week and weeks per year. Free, private and instant.',
    lead: 'Enter your hourly rate and your hours to see the yearly pay before tax.',
    about:
      'The annual pay is the hourly rate times the hours worked each week times the weeks worked each year. A rate of 25 for 40 hours over 52 weeks comes to 52,000 before tax. The tool also shows the weekly and monthly pay. Reduce the weeks if you take unpaid leave, and remember that tax, benefits and overtime rules differ, so treat the figure as gross pay.',
    steps: ['Enter the hourly rate.', 'Enter the hours per week and weeks per year.', 'Read the weekly, monthly and annual pay.'],
    faq: [
      [
        'Is this before or after tax?',
        'Before. It is gross pay, and the amount you take home depends on your tax, social contributions and any deductions, which vary by country and by person.',
      ],
      [
        'How many weeks should I use?',
        'Use 52 if you are paid every week of the year, including paid holidays. Use fewer if some weeks are unpaid, such as a gap between contracts.',
      ],
      ['Does it include overtime?', 'No. It applies one rate to all the hours. Work overtime out separately at the higher rate and add it to the result.'],
      [
        'How is the monthly pay found?',
        'The annual pay divided by twelve, which averages the months out. A month with five paydays can still bring in more than the average.',
      ],
    ],
    fields: [
      f.num('r', 'Hourly rate ($)', 25, { min: 0, step: 0.25 }),
      f.num('h', 'Hours per week', 40, { min: 0, max: 168, step: 1 }),
      f.num('w', 'Weeks per year', 52, { min: 0, max: 52, step: 1 }),
    ],
    run: (v) => {
      const [r, h, w] = [num(v.r), num(v.h), num(v.w)];
      if (![r, h, w].every((x) => x >= 0)) return [msg('error', 'Enter numbers of zero or more.')];
      const annual = r * h * w;
      return [stats(['Weekly', `$${money(r * h)}`], ['Monthly', `$${money(annual / 12)}`], ['Annual', `$${money(annual)}`])];
    },
    checks: [{ includes: ['Weekly: $1,000.00', 'Monthly: $4,333.33', 'Annual: $52,000.00'] }, { values: { r: '-1' }, includes: ['zero or more'] }],
    related: ['discount-calculator', 'break-even-calculator'],
  }),
  BUSINESS({
    slug: 'sales-commission-calculator',
    name: 'Sales Commission Calculator',
    title: 'Sales Commission Calculator: Commission and Total Pay',
    desc: 'Work out the commission on your sales at a percentage rate, and add it to a base salary for total pay. Free, private and instant.',
    lead: 'Enter your sales and the commission rate to see what you earn.',
    about:
      'Commission is a percentage of the sales you make. At a 5 percent rate, 50,000 of sales earns 2,500. Many jobs pay a base salary as well, so the tool adds it to give total pay for the period. The figure is gross, before tax, and does not model tiers, where a higher rate applies above a sales target. Check your contract for how bonuses and tiers are defined.',
    steps: ['Enter your sales for the period.', 'Enter the commission rate and any base pay.', 'Read the commission and total pay.'],
    faq: [
      [
        'Is commission paid on sales or on profit?',
        'It depends on the plan. Most are a share of sales revenue, but some pay on gross profit, so use the figure your contract names.',
      ],
      ['Does this handle tiered rates?', 'No. It applies one rate to all sales. For tiers, work out each band separately and add the results.'],
      [
        'Is the commission taxed differently?',
        'Often it is taxed as ordinary income, but some places withhold at a higher flat rate on bonuses. Check how your payroll treats it.',
      ],
      [
        'What if I get a draw against commission?',
        'A draw is an advance that is deducted from later commission. Subtract the amount already paid from the commission shown to see what remains.',
      ],
    ],
    fields: [
      f.num('s', 'Sales ($)', 50000, { min: 0, step: 100 }),
      f.num('c', 'Commission rate (%)', 5, { min: 0, max: 100, step: 0.1 }),
      f.num('b', 'Base pay ($)', 2000, { min: 0, step: 50 }),
    ],
    run: (v) => {
      const [s, c, b] = [num(v.s), num(v.c), num(v.b)];
      if (![s, c, b].every((x) => x >= 0)) return [msg('error', 'Enter numbers of zero or more.')];
      const com = s * (c / 100);
      return [stats(['Commission', `$${money(com)}`], ['Base pay', `$${money(b)}`], ['Total pay', `$${money(com + b)}`])];
    },
    checks: [{ includes: ['Commission: $2,500.00', 'Base pay: $2,000.00', 'Total pay: $4,500.00'] }, { values: { s: '-5' }, includes: ['zero or more'] }],
    related: ['hourly-to-annual-salary', 'discount-calculator'],
  }),
];

export const GENERATORS_G = [
  GEN({
    slug: 'random-letter-generator',
    name: 'Random Letter Generator',
    title: 'Random Letter Generator: Pick Random Letters of the Alphabet',
    desc: 'Generate random letters from A to Z in upper or lower case, for games, drills and picking a starting letter. Free and instant.',
    lead: 'Choose how many you need and get random letters of the alphabet, drawn fresh each time.',
    about:
      'Pick how many letters you want and whether they should be capitals, and the tool draws them at random from the 26 letters of the English alphabet, each equally likely. Teachers use it to choose a letter for a spelling game, players use it for word games such as Scattergories, and writers use it for prompts. Letters can repeat, because each draw is independent of the others.',
    steps: ['Choose how many letters.', 'Choose upper or lower case.', 'Press generate for a new set.'],
    faq: [
      [
        'Can the same letter come up twice?',
        'Yes. Every draw is independent, so a repeat is as likely as any other pair, and in a long list repeats are certain to happen.',
      ],
      [
        'Are all letters equally likely?',
        'Yes. Each of the 26 letters has the same chance, unlike in real writing, where e and t are far more common than q or z.',
      ],
      [
        'How random is it?',
        'In your browser it uses the secure random source of the device, which is more than good enough for games, drills and choosing a starting letter.',
      ],
      [
        'What can I use it for?',
        'Alphabet games, picking a first letter for a name or brainstorming, choosing a letter for a spelling bee round or a drawing exercise.',
      ],
    ],
    fields: [
      f.num('n', 'How many letters', 8, { min: 1, max: 200, step: 1 }),
      f.select('c', 'Case', 'upper', [
        ['upper', 'Capitals (A to Z)'],
        ['lower', 'Lowercase (a to z)'],
      ]),
    ],
    run: (v, ctx) => {
      const n = Math.min(200, Math.max(1, Math.floor(num(v.n)) || 8));
      const base = v.c === 'lower' ? 'abcdefghijklmnopqrstuvwxyz' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      return [
        out(Array.from({ length: n }, () => base[ctx.int(26)]).join(' '), 'Letters', 3),
        msg('info', 'Sample at build time; press the button for new letters in your browser.'),
      ];
    },
    checks: [{ includes: ['Sample at build time; press the button for new letters'] }],
    related: ['random-number-generator', 'random-time-generator'],
  }),
];

export const SOCIAL_D = [
  SOCIAL({
    slug: 'post-length-checker',
    name: 'Post Length Checker',
    title: 'Post Length Checker: Characters Left for X, Threads, Bluesky and More',
    desc: 'Count the characters in a draft post and see how many are left for X, Bluesky, Threads, Mastodon, Instagram or LinkedIn. Free and private.',
    lead: 'Paste your draft and pick the platform to see how much room is left.',
    about:
      'Each social network limits the length of a post: 280 characters on X for most accounts, 300 on Bluesky, 500 on Threads and the default Mastodon server, 2,200 for an Instagram caption and 3,000 for a LinkedIn post. The tool counts the characters in your draft, counting an emoji as one, and shows what is left or how far over you are. Limits change and some platforms count links and emoji in their own way.',
    steps: ['Paste your draft.', 'Choose the platform.', 'Trim the text if you are over the limit.'],
    faq: [
      [
        'Do all platforms count characters the same way?',
        'No. Some count every link as a fixed length, and some count certain emoji as two characters, so the real count can differ a little from this one.',
      ],
      [
        'Can the limits change?',
        'Yes. Platforms revise them, and paid accounts on some services get a longer limit, so check the current rules if you are close to the edge.',
      ],
      ['Is my draft sent anywhere?', 'No. The count happens in your browser as you type, so unpublished posts and private ideas stay on your device.'],
      [
        'Does the count include spaces and line breaks?',
        'Yes. Spaces, punctuation and line breaks all take up room in a post, so each one is counted as a character here.',
      ],
    ],
    fields: [
      f.area('t', 'Draft', 'hello', { rows: 5 }),
      f.select('p', 'Platform', '280', [
        ['280', 'X (280)'],
        ['300', 'Bluesky (300)'],
        ['500', 'Threads or Mastodon (500)'],
        ['2200', 'Instagram caption (2,200)'],
        ['3000', 'LinkedIn post (3,000)'],
      ]),
    ],
    run: (v) => {
      const [len, lim] = [[...v.t].length, Number(v.p)];
      const over = len > lim;
      return [
        stats(
          ['Characters', String(len)],
          ['Limit', String(lim)],
          [over ? 'Over by' : 'Remaining', String(Math.abs(lim - len))],
          ['Used', `${((len / lim) * 100).toFixed(1)}%`],
        ),
      ];
    },
    checks: [{ includes: ['Characters: 5', 'Limit: 280', 'Remaining: 275'] }, { values: { t: 'a'.repeat(301), p: '300' }, includes: ['Over by: 1'] }],
    related: ['word-counter', 'word-goal-tracker'],
  }),
];
