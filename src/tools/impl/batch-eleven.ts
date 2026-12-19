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
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const dateField = (name: string, label: string, value: string): ToolField => ({ name, label, type: 'date', default: value }) as ToolField;
const parseDate = (s: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(2000, mo - 1, d));
  t.setUTCFullYear(y);
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? t.getTime() : null;
};
const percentile = (sorted: number[], q: number): number => {
  const r = (q / 100) * (sorted.length - 1);
  const lo = Math.floor(r);
  return sorted[lo] + (r - lo) * ((sorted[lo + 1] ?? sorted[lo]) - sorted[lo]);
};

export const TEXT_M = [
  TEXT({
    slug: 'text-indenter',
    name: 'Text Indenter',
    title: 'Text Indenter: Add or Remove Spaces at the Start of Lines',
    desc: 'Indent every line of a text by a number of spaces, or remove that much indentation. Free, private and instant.',
    lead: 'Paste text and add or take away spaces at the start of every line.',
    about:
      'Indenting moves every line to the right by a set number of spaces, which is how you nest a block of code inside another, quote a passage in a chat message or fit a snippet into a document. Removing does the opposite, taking away up to that many leading spaces from each line without touching the text itself. Blank lines are left empty so that no stray spaces are added.',
    steps: ['Paste your text.', 'Choose add or remove and the number of spaces.', 'Copy the result.'],
    faq: [
      [
        'Does it work with tabs?',
        'It adds and removes spaces only. Tabs at the start of a line are left as they are, so convert them to spaces first if you want them removed.',
      ],
      [
        'What happens to blank lines?',
        'They stay blank. Adding spaces to an empty line only creates trailing whitespace, which many editors and linters flag as an error.',
      ],
      [
        'What if a line has fewer spaces than I remove?',
        'Only the spaces that are there are removed, so a line with two leading spaces loses two, and its text is never cut.',
      ],
      [
        'How many spaces make an indent?',
        'Two or four are the usual choices in code. Follow the style used by your project, since mixing them makes a file look uneven.',
      ],
    ],
    fields: [
      f.area('t', 'Text', 'a\nb', { rows: 5, mono: true }),
      f.select('mode', 'Action', 'add', [
        ['add', 'Add indent'],
        ['remove', 'Remove indent'],
      ]),
      f.num('n', 'Spaces', 2, { min: 0, max: 40, step: 1 }),
    ],
    run: (v) => {
      const n = Math.floor(num(v.n));
      if (!(n >= 0 && n <= 40)) return [msg('error', 'Enter 0 to 40 spaces.')];
      const pad = ' '.repeat(n);
      return [
        out(
          v.t
            .split(/\r?\n/)
            .map((l) => (v.mode === 'add' ? (l.trim() ? pad + l : l) : l.replace(new RegExp(`^ {1,${n}}`), '')))
            .join('\n'),
          'Result',
        ),
      ];
    },
    checks: [{ includes: ['  a\n  b'] }, { values: { t: '    a', mode: 'remove' }, includes: ['  a'] }, { values: { n: '41' }, includes: ['0 to 40'] }],
    related: ['line-number-adder', 'text-cleaner'],
  }),
  TEXT({
    slug: 'prefix-suffix-adder',
    name: 'Line Prefix and Suffix Adder',
    title: 'Prefix and Suffix Adder: Wrap Every Line in Text of Your Choice',
    desc: 'Add the same text before and after every line of a list, such as quotes and commas for code. Free, private and instant.',
    lead: 'Paste a list and add a prefix and a suffix to every line.',
    about:
      'Turning a column of words into code or a query often means wrapping each one in quotes and adding a comma. The tool adds the text you choose before and after every line, so a list of names becomes a list of quoted strings, or a list of IDs becomes the lines of an array. You can leave blank lines alone so that the empty gaps in your list stay empty.',
    steps: ['Paste your list.', 'Type the prefix and the suffix.', 'Copy the result.'],
    faq: [
      [
        'How do I quote every line for code?',
        'Put a double quote as the prefix and a double quote followed by a comma as the suffix, and each line becomes a quoted, comma-ended string.',
      ],
      [
        'Are blank lines changed?',
        'Not when the skip option is on. Blank lines stay empty, so a gap in your list does not become a line holding only a prefix and a suffix.',
      ],
      ['Can I add only a prefix?', 'Yes. Leave the suffix empty, and only the prefix is added. It works the same way the other way round.'],
      [
        'Is there a way to remove them again?',
        'Use find and replace with the same text. Replacing a prefix or suffix with nothing strips it from every line at once.',
      ],
    ],
    fields: [
      f.area('t', 'Lines', 'a\nb', { rows: 5, mono: true }),
      f.text('pre', 'Prefix', '"'),
      f.text('suf', 'Suffix', '",'),
      f.check('skip', 'Leave blank lines alone', true),
    ],
    run: (v) => [
      out(
        v.t
          .split(/\r?\n/)
          .map((l) => (isOn(v.skip) && !l.trim() ? l : `${v.pre}${l}${v.suf}`))
          .join('\n'),
        'Result',
      ),
    ],
    checks: [{ includes: ['"a",\n"b",'] }, { values: { t: 'a\n\nb', pre: '-', suf: '' }, includes: ['-a\n\n-b'] }],
    related: ['line-number-adder', 'sort-lines'],
  }),
];

export const DEVELOPER_K = [
  DEV({
    slug: 'iso-duration-builder',
    name: 'ISO 8601 Duration Builder',
    title: 'ISO 8601 Duration Builder: Write a Duration Like PT1H30M',
    desc: 'Build an ISO 8601 duration string from days, hours, minutes and seconds, as used in APIs, video metadata and calendars. Free and instant.',
    lead: 'Enter days, hours, minutes and seconds to get the duration code.',
    about:
      'ISO 8601 writes a length of time as a code that starts with P for period. Days follow the P, then a T introduces the time part, with H for hours, M for minutes and S for seconds, so one hour and thirty minutes is PT1H30M. Machines read these codes in schedules, video and audio metadata, and APIs. The tool leaves out zero parts and writes PT0S for no time at all.',
    steps: ['Enter the days, hours, minutes and seconds.', 'Read the duration code.', 'Copy it into your data or API call.'],
    faq: [
      ['What does the T mean?', 'It separates the date part from the time part. Without it, M would be read as months, so minutes always come after the T.'],
      [
        'Is there a code for weeks, months and years?',
        'Yes, W, M and Y before the T. This tool uses days only, because months and years vary in length and cannot be converted exactly.',
      ],
      ['How is zero written?', 'As PT0S, or P0D. The tool uses PT0S, which is read correctly by most systems and libraries.'],
      [
        'Where are these codes used?',
        'In schema.org markup, YouTube and podcast feeds, calendar files, the HTML time element and many programming interfaces.',
      ],
    ],
    fields: [
      f.num('d', 'Days', 0, { min: 0, step: 1 }),
      f.num('h', 'Hours', 1, { min: 0, step: 1 }),
      f.num('m', 'Minutes', 30, { min: 0, step: 1 }),
      f.num('s', 'Seconds', 0, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [d, h, m, s] = [v.d, v.h, v.m, v.s].map((x) => Math.floor(num(x)));
      if (![d, h, m, s].every((x) => x >= 0)) return [msg('error', 'Enter whole numbers of zero or more.')];
      const time = `${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s ? `${s}S` : ''}`;
      return [out(d || time ? `P${d ? `${d}D` : ''}${time ? `T${time}` : ''}` : 'PT0S', 'Duration', 2)];
    },
    checks: [
      { includes: ['PT1H30M'] },
      { values: { d: '2' }, includes: ['P2DT1H30M'] },
      { values: { h: '0', m: '0' }, includes: ['PT0S'] },
      { values: { h: '0', m: '0', d: '1' }, includes: ['P1D'] },
    ],
    related: ['seconds-to-time', 'unix-timestamp-converter'],
  }),
  DEV({
    slug: 'base64-size-calculator',
    name: 'Base64 Size Calculator',
    title: 'Base64 Size Calculator: How Big Is the Encoded Data?',
    desc: 'Work out the length of Base64 text for a number of bytes, with and without padding, and the size overhead. Free and instant.',
    lead: 'Enter a size in bytes to see how long its Base64 form will be.',
    about:
      'Base64 turns every three bytes of data into four text characters, so encoded data is about a third larger than the original. The exact length is four times the byte count divided by three, rounded up to a whole number of groups when padding with equals signs is used. Knowing this helps when embedding images in a web page, sending files in JSON or sizing a database column.',
    steps: ['Enter the data size in bytes.', 'Read the encoded length.', 'Allow for the overhead in your design.'],
    faq: [
      [
        'Why is Base64 about 33 percent larger?',
        'Three bytes, 24 bits, are written as four characters of six bits each. Four characters for every three bytes is a ratio of 4 to 3.',
      ],
      [
        'What is padding?',
        'Equals signs added at the end so that the length is a multiple of four. Some systems, such as web tokens, leave the padding out to save space.',
      ],
      [
        'Does it include line breaks?',
        'No. Some formats, such as email, add a line break every 76 characters, which adds a little more. This tool counts the text alone.',
      ],
      [
        'When does this matter?',
        'Data URIs in HTML and CSS, binary data in JSON, email attachments and storage limits all grow by this overhead, so plan for the larger size.',
      ],
    ],
    fields: [f.num('n', 'Size in bytes', 100, { min: 0, step: 1 })],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 0) return [msg('error', 'Enter a whole number of bytes, zero or more.')];
      const padded = 4 * Math.ceil(n / 3);
      return [
        stats(
          ['With padding', `${padded} characters`],
          ['Without padding', `${Math.ceil((n * 4) / 3)} characters`],
          ['Size increase', n ? `${r4(((padded - n) / n) * 100)}%` : 'None'],
        ),
      ];
    },
    checks: [
      { includes: ['With padding: 136 characters', 'Without padding: 134 characters', 'Size increase: 36%'] },
      { values: { n: '3' }, includes: ['With padding: 4 characters'] },
      { values: { n: '-1' }, includes: ['whole number'] },
    ],
    related: ['base64-encoder', 'data-uri-generator'],
  }),
  DEV({
    slug: 'ascii-code-lookup',
    name: 'Character Code Lookup',
    title: 'Character Code Lookup: ASCII and Unicode Code of a Character',
    desc: 'Type a character and see its decimal code, hex code and binary form, as used in ASCII and Unicode. Free, private and instant.',
    lead: 'Type a character to see its numeric code.',
    about:
      'Every character is stored as a number. In ASCII the capital letter A is 65, which is 41 in hexadecimal and 01000001 in binary. Characters beyond the first 128 belong to Unicode, whose code points run into the millions and cover every writing system and emoji. The tool shows the code of the first character you type in decimal, hex and binary, and in the standard U+ notation.',
    steps: ['Type a character.', 'Read its codes.', 'Use the one you need in your code.'],
    faq: [
      [
        'What is the difference between ASCII and Unicode?',
        'ASCII has 128 characters for English text. Unicode includes ASCII as its first 128 code points and adds the characters of nearly every language.',
      ],
      [
        'What does U+0041 mean?',
        'It is the standard way to write a Unicode code point: U+ and the hexadecimal number padded to at least four digits. U+0041 is the capital A.',
      ],
      [
        'What if I type more than one character?',
        'Only the first is looked up, so a pasted word shows the code of its first letter. Use the text to binary tool for a whole text.',
      ],
      [
        'Is the code the same as the stored bytes?',
        'For ASCII yes. Other characters are stored as one to four bytes in UTF-8, which is a different form from the code point shown here.',
      ],
    ],
    fields: [f.text('c', 'Character', 'A')],
    run: (v) => {
      const ch = [...v.c][0];
      if (!ch) return [msg('info', 'Type a character.')];
      const n = ch.codePointAt(0) as number;
      return [
        stats(
          ['Character', ch],
          ['Decimal', String(n)],
          ['Hex', `0x${n.toString(16).toUpperCase()}`],
          ['Binary', n.toString(2).padStart(8, '0')],
          ['Unicode', `U+${n.toString(16).toUpperCase().padStart(4, '0')}`],
        ),
      ];
    },
    checks: [
      { includes: ['Decimal: 65', 'Hex: 0x41', 'Binary: 01000001', 'Unicode: U+0041'] },
      { values: { c: 'é' }, includes: ['Decimal: 233', 'Unicode: U+00E9'] },
      { values: { c: '' }, includes: ['Type a character'] },
    ],
    related: ['hex-text-converter', 'binary-bit-viewer'],
  }),
];

export const DATA_J = [
  DATA({
    slug: 'five-number-summary',
    name: 'Five-Number Summary Calculator',
    title: 'Five-Number Summary: Minimum, Quartiles, Median and Maximum',
    desc: 'Get the five-number summary of a list of numbers, the minimum, first quartile, median, third quartile and maximum. Free and instant.',
    lead: 'Paste numbers and see the five values that sum up their spread.',
    about:
      'The five-number summary describes a data set with its smallest value, first quartile, median, third quartile and largest value. Together they show the centre, the spread and how lopsided the data is, and they are the numbers behind a box plot. Quartiles here are found by linear interpolation between ranked values, the method used by most spreadsheets, so other tools may give slightly different quartiles.',
    steps: ['Paste your numbers.', 'Read the five values.', 'Use them to draw a box plot or compare data sets.'],
    faq: [
      [
        'What is a quartile?',
        'The values that cut the sorted data into four equal parts. The first quartile has a quarter of the data below it, the third quartile three quarters.',
      ],
      [
        'Why might another tool give a different answer?',
        'There are several accepted ways to find quartiles, and they differ in how they treat the middle. This tool interpolates, as spreadsheets do.',
      ],
      [
        'What is a box plot?',
        'A chart that draws a box from the first to the third quartile, a line at the median and whiskers out to the extremes, using exactly these five numbers.',
      ],
      [
        'How many numbers do I need?',
        'At least two, though the summary only becomes meaningful with a handful. With very few values the quartiles are rough guesses.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '1 2 3 4 5', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 2) return [msg('info', 'Enter at least two numbers.')];
      const s = [...n].sort((a, b) => a - b);
      return [
        stats(
          ['Minimum', r4(s[0])],
          ['First quartile (Q1)', r4(percentile(s, 25))],
          ['Median', r4(percentile(s, 50))],
          ['Third quartile (Q3)', r4(percentile(s, 75))],
          ['Maximum', r4(s[s.length - 1])],
        ),
      ];
    },
    checks: [
      { includes: ['Minimum: 1', 'First quartile (Q1): 2', 'Median: 3', 'Third quartile (Q3): 4', 'Maximum: 5'] },
      { values: { n: '1 2 3 4' }, includes: ['Median: 2.5', 'First quartile (Q1): 1.75'] },
    ],
    related: ['outlier-detector', 'percentile-calculator'],
  }),
  DATA({
    slug: 'frequency-table-maker',
    name: 'Frequency Table Maker',
    title: 'Frequency Table Maker: Count How Often Each Value Appears',
    desc: 'Turn a list of values into a frequency table with the count and percentage of each. Free, private and instant.',
    lead: 'Paste values and get a table of how many times each one occurs.',
    about:
      'A frequency table lists each distinct value together with how many times it appears and the share of the whole. It is the first step in describing survey answers, test scores or dice rolls, and it makes the most common values easy to see. The tool reads numbers or words separated by spaces, commas or line breaks and sorts the table so that the most frequent values come first.',
    steps: ['Paste your values.', 'Read the table.', 'Copy it into your report.'],
    faq: [
      [
        'What is relative frequency?',
        'The count of a value divided by the total number of values, shown here as a percentage. All the percentages in a table add up to 100.',
      ],
      [
        'Can I use words instead of numbers?',
        'Yes. Any items separated by spaces, commas or line breaks are counted, so it works for colours, answers and names as well as numbers.',
      ],
      [
        'Is the match case-sensitive?',
        'No. Yes and yes are counted together, and the value is shown in lower case, so spelling differences in capitals do not split a count.',
      ],
      ['How are ties ordered?', 'Values with the same count appear in the order they first showed up in your list, so the table is stable and easy to follow.'],
    ],
    fields: [f.area('t', 'Values', '1 1 2', { rows: 4 })],
    run: (v) => {
      const items = v.t
        .toLowerCase()
        .split(/[\s,;]+/)
        .filter(Boolean);
      if (!items.length) return [msg('info', 'Enter some values.')];
      const c = new Map<string, number>();
      for (const x of items) c.set(x, (c.get(x) ?? 0) + 1);
      const rows = [...c].map(([k, n], i) => ({ k, n, i })).sort((a, b) => b.n - a.n || a.i - b.i);
      return [
        stats(['Values', String(items.length)], ['Distinct values', String(c.size)]),
        { kind: 'table', head: ['Value', 'Count', 'Share'], rows: rows.map((r) => [r.k, String(r.n), `${((r.n / items.length) * 100).toFixed(2)}%`]) },
      ];
    },
    checks: [{ includes: ['Values: 3', 'Distinct values: 2', '1\t2\t66.67%', '2\t1\t33.33%'] }, { values: { t: '' }, includes: ['Enter some values'] }],
    related: ['mode-finder', 'character-frequency'],
  }),
  DATA({
    slug: 'rank-list-maker',
    name: 'Rank Calculator',
    title: 'Rank Calculator: Rank a List of Numbers From Highest to Lowest',
    desc: 'Rank a list of numbers from highest to lowest, with tied values sharing the same rank. Free, private and instant.',
    lead: 'Paste numbers and see the rank of each, with ties handled the standard way.',
    about:
      'Ranking puts values in order and numbers them from the top. The highest value is rank 1. When two values are equal they share a rank, and the next rank is skipped, so two values tied for first are followed by third, which is how competitions and most spreadsheets rank. The tool lists the values from highest to lowest next to their ranks, which suits scores, sales and test results.',
    steps: ['Paste your numbers.', 'Read the ranks.', 'Copy the table.'],
    faq: [
      [
        'How are ties ranked?',
        'They share the best rank of the group, and the next rank is skipped by the number of ties. Two values tied for first are followed by rank three.',
      ],
      [
        'Is rank 1 the highest or the lowest?',
        'The highest here, as in a league table. For golf and race times, where a lower number wins, negate the values or reverse the list.',
      ],
      ['Can I rank negative numbers?', 'Yes. Any numbers can be ranked, and a number closer to zero from below ranks higher than a more negative one.'],
      [
        'What is the difference from percentile rank?',
        'Rank gives a position in the list, while percentile rank gives the share of values at or below it. They answer different questions about the same data.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '30 10 20', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      const s = [...n].sort((a, b) => b - a);
      return [{ kind: 'table', head: ['Value', 'Rank'], rows: s.map((x) => [String(x), String(1 + n.filter((y) => y > x).length)]) }];
    },
    checks: [{ includes: ['30\t1', '20\t2', '10\t3'] }, { values: { n: '10 10 5' }, includes: ['10\t1', '5\t3'] }],
    related: ['five-number-summary', 'percentile-calculator'],
  }),
];

export const SECURITY_J = [
  SECURITY({
    slug: 'scytale-cipher',
    name: 'Scytale Cipher',
    title: 'Scytale Cipher: Transposition Cipher by Columns',
    desc: 'Encrypt or decrypt text with the scytale transposition cipher by writing it in rows and reading it down the columns. Free and private.',
    lead: 'Choose the number of columns to scramble text, or to unscramble it again.',
    about:
      'The scytale was a rod used in ancient Sparta. A strip of leather was wound round it and the message written along its length, so the letters only made sense when wrapped on a rod of the same width. The same effect is made by writing the text in rows of a set width and reading it down the columns. The number of columns is the key. It is a historical curiosity and gives no real security.',
    steps: ['Choose to encrypt or decrypt.', 'Enter the number of columns.', 'Copy the result.'],
    faq: [
      [
        'How does the cipher work?',
        'The text is written in rows of the chosen width, and the ciphertext is read down the first column, then the second, and so on until all are read.',
      ],
      ['How do I decrypt?', 'Use the same number of columns. The tool works out how long each column was and puts the letters back in their rows.'],
      [
        'Is it secure?',
        'No. There are only a few possible keys, so anyone can try them all in seconds. It is a good teaching example of a transposition cipher.',
      ],
      ['Are spaces kept?', 'Yes, every character is moved like any other, so spaces count as part of the text. Remove them first for a harder-to-read result.'],
    ],
    fields: [
      f.select('mode', 'Action', 'enc', [
        ['enc', 'Encrypt'],
        ['dec', 'Decrypt'],
      ]),
      f.num('k', 'Columns', 5, { min: 2, max: 50, step: 1 }),
      f.area('t', 'Text', 'HELLOWORLD', { rows: 3, mono: true }),
    ],
    run: (v) => {
      const k = Math.floor(num(v.k));
      const s = [...v.t];
      if (!(k >= 2 && k <= 50)) return [msg('error', 'Enter 2 to 50 columns.')];
      if (!s.length) return [msg('info', 'Enter some text.')];
      if (v.mode === 'enc') {
        const o: string[] = [];
        for (let c = 0; c < k; c++) for (let i = c; i < s.length; i += k) o.push(s[i]);
        return [out(o.join(''), 'Ciphertext', 3)];
      }
      const res: string[] = Array.from({ length: s.length }, () => '');
      let p = 0;
      for (let c = 0; c < k; c++) for (let i = c; i < s.length; i += k) res[i] = s[p++];
      return [out(res.join(''), 'Plaintext', 3)];
    },
    checks: [
      { includes: ['HWEOLRLLOD'] },
      { values: { mode: 'dec', t: 'HWEOLRLLOD' }, includes: ['HELLOWORLD'] },
      { values: { k: '1' }, includes: ['2 to 50'] },
    ],
    related: ['rail-fence-cipher', 'caesar-brute-force'],
  }),
];

export const TIME_J = [
  TIME({
    slug: 'weeks-between-dates',
    name: 'Weeks Between Dates Calculator',
    title: 'Weeks Between Two Dates: Full Weeks and Extra Days',
    desc: 'Count the weeks and days between two dates, useful for pregnancy, projects and countdowns. Free, private and instant.',
    lead: 'Pick two dates to see how many weeks and days lie between them.',
    about:
      'Some things are counted in weeks, such as a pregnancy, a training plan, a sprint or a notice period. The tool finds the number of days between two dates, ignoring which one comes first, and splits it into full weeks and the days left over. The count is of the days from one date to the other, so it does not include both end dates. Switch the dates round and the answer stays the same.',
    steps: ['Pick the first date.', 'Pick the second date.', 'Read the weeks and days.'],
    faq: [
      [
        'Does it include both end dates?',
        'No. It counts the days that pass from the first date to the second, so the same day twice is zero, and a date and the next day are one apart.',
      ],
      ['Does the order of the dates matter?', 'No. The tool takes the difference whichever date is earlier, so you do not have to enter them in order.'],
      [
        'How many weeks are in a year?',
        'A year has 52 weeks and one day, or two days in a leap year, which is why the same date moves forward by a weekday each year.',
      ],
      [
        'Can I use it for pregnancy?',
        'It will count the weeks from the first day of the last period to a date, but dating a pregnancy is a medical matter, so confirm with your midwife or doctor.',
      ],
    ],
    fields: [dateField('a', 'First date', '2026-01-01'), dateField('b', 'Second date', '2026-12-07')],
    run: (v) => {
      const [a, b] = [parseDate(v.a), parseDate(v.b)];
      if (a === null || b === null) return [msg('error', 'Pick two valid dates.')];
      const days = Math.round(Math.abs(b - a) / 86400000);
      return [stats(['Total days', String(days)], ['Weeks and days', `${Math.floor(days / 7)} weeks, ${days % 7} days`], ['Total weeks', r4(days / 7)])];
    },
    checks: [
      { includes: ['Total days: 340', 'Weeks and days: 48 weeks, 4 days', 'Total weeks: 48.5714'] },
      { values: { a: '2026-12-07', b: '2026-01-01' }, includes: ['Total days: 340'] },
      { values: { a: 'x' }, includes: ['two valid dates'] },
    ],
    related: ['weekday-finder', 'weekdays-in-month'],
  }),
  TIME({
    slug: 'add-weekdays-to-date',
    name: 'Add Weekdays to a Date',
    title: 'Add Weekdays to a Date: Skip Saturdays and Sundays',
    desc: 'Add a number of weekdays, Monday to Friday, to a start date and get the end date. Free, private and instant.',
    lead: 'Enter a start date and a number of weekdays to find the date they lead to.',
    about:
      'Deadlines such as ten working days or a delivery within five business days skip the weekend. The tool starts from your date and counts only Monday to Friday, so adding five weekdays to a Monday gives the next Monday. It does not know about public holidays, which differ by country, so if a holiday falls in the period, add one more weekday for each. The start day itself is not counted.',
    steps: ['Pick the start date.', 'Enter the number of weekdays to add.', 'Read the end date.'],
    faq: [
      ['Is the start date counted?', 'No. Counting begins with the next day, so adding one weekday to a Friday gives the following Monday.'],
      [
        'What if I start on a weekend?',
        'The count still begins from the next day, so adding one weekday to a Saturday gives Monday, and adding five gives the Friday of the following week.',
      ],
      ['Does it skip public holidays?', 'No. Holidays vary by place and year, so add one extra weekday for each holiday that falls inside the period.'],
      [
        'How do I go back in time?',
        'This tool only adds. To count back, use the date difference tools or work from the end date, subtracting full weeks and then the remaining days.',
      ],
    ],
    fields: [dateField('d', 'Start date', '2026-12-07'), f.num('n', 'Weekdays to add', 5, { min: 0, max: 2000, step: 1 })],
    run: (v) => {
      const t = parseDate(v.d);
      const n = Math.floor(num(v.n));
      if (t === null) return [msg('error', 'Pick a valid date.')];
      if (!(n >= 0 && n <= 2000)) return [msg('error', 'Enter 0 to 2000 weekdays.')];
      let ms = t;
      for (let left = n; left > 0;) {
        ms += 86400000;
        const d = new Date(ms).getUTCDay();
        if (d !== 0 && d !== 6) left--;
      }
      return [stats(['End date', iso(ms)], ['Weekday', DAYS[new Date(ms).getUTCDay()]])];
    },
    checks: [
      { includes: ['End date: 2026-12-14', 'Weekday: Monday'] },
      { values: { d: '2026-12-11', n: '1' }, includes: ['End date: 2026-12-14'] },
      { values: { n: '-1' }, includes: ['0 to 2000'] },
    ],
    related: ['weekdays-in-month', 'weeks-between-dates'],
  }),
  TIME({
    slug: 'decimal-hours-converter',
    name: 'Decimal Hours Converter',
    title: 'Decimal Hours Converter: 1.75 Hours Is 1 Hour 45 Minutes',
    desc: 'Convert decimal hours to hours and minutes, or hours and minutes to decimal hours, for timesheets and invoices. Free and instant.',
    lead: 'Switch between decimal hours such as 1.75 and clock time such as 1:45.',
    about:
      'Payroll and billing systems often want hours as a decimal, while people think in hours and minutes. Since there are 60 minutes in an hour, a quarter of an hour is 0.25 and 45 minutes is 0.75, so 1.75 hours is 1 hour 45 minutes. The tool converts both ways, rounding minutes to the nearest whole minute when it goes from decimal to clock time.',
    steps: ['Choose the direction.', 'Enter the time.', 'Read the converted value for your timesheet.'],
    faq: [
      [
        'Why is 1.30 not one hour thirty minutes?',
        'Because the part after the point is a fraction of an hour. Thirty minutes is half an hour, so one hour thirty minutes is 1.5, and 1.30 means 1 hour 18 minutes.',
      ],
      [
        'How do I convert minutes to a decimal?',
        'Divide by 60. Fifteen minutes is 0.25, twenty minutes is 0.3333 and six minutes is 0.1, which is why some timesheets use six-minute units.',
      ],
      [
        'How is rounding handled?',
        'Going from decimal to clock time, the minutes are rounded to the nearest whole minute. Going the other way, the decimal is shown to four places.',
      ],
      [
        'What format do I enter for hours and minutes?',
        'Write it as hours, a colon and two digits of minutes, for example 2:30. The minutes must be from 00 to 59.',
      ],
    ],
    fields: [
      f.select('mode', 'Direction', 'dec', [
        ['dec', 'Decimal hours to hours and minutes'],
        ['hm', 'Hours and minutes to decimal'],
      ]),
      f.text('v', 'Value', '1.75'),
    ],
    run: (v) => {
      if (v.mode === 'hm') {
        const m = /^(\d+):([0-5]\d)$/.exec(v.v.trim());
        if (!m) return [msg('error', 'Write hours and minutes as 2:30, with minutes from 00 to 59.')];
        return [stats(['Decimal hours', r4(Number(m[1]) + Number(m[2]) / 60)])];
      }
      const x = Number(v.v.trim());
      if (!(x >= 0) || !Number.isFinite(x) || v.v.trim() === '') return [msg('error', 'Enter decimal hours of zero or more, such as 1.75.')];
      let h = Math.floor(x);
      let min = Math.round((x - h) * 60);
      if (min === 60) {
        h++;
        min = 0;
      }
      return [stats(['Hours and minutes', `${h} h ${min} min`])];
    },
    checks: [
      { includes: ['Hours and minutes: 1 h 45 min'] },
      { values: { mode: 'hm', v: '2:30' }, includes: ['Decimal hours: 2.5'] },
      { values: { v: '1.999' }, includes: ['2 h 0 min'] },
      { values: { v: 'x' }, includes: ['zero or more'] },
    ],
    related: ['seconds-to-time', 'hourly-to-annual-salary'],
  }),
];

export const DESIGN_J = [
  DESIGN({
    slug: 'pixels-to-percent',
    name: 'Pixels to Percent Converter',
    title: 'Pixels to Percent: Turn a Width in px Into a Percentage',
    desc: 'Convert a pixel width to a percentage of its container, or a percentage back to pixels, for fluid layouts. Free and instant.',
    lead: 'Enter the container width and an element width in pixels to get its percentage.',
    about:
      'Fluid layouts use percentages so that elements scale with their container. To turn a pixel design into a percentage, divide the element width by the container width and multiply by 100, so a 300 pixel column in a 1200 pixel wrapper is 25 percent. The tool also goes the other way, showing what a percentage comes to in pixels for the container you set, which helps when checking a layout at one size.',
    steps: ['Enter the container width.', 'Enter the element width in pixels.', 'Read the percentage and copy it into your CSS.'],
    faq: [
      [
        'What is the formula?',
        'Target divided by context, times 100. The context is the width of the parent element, not the screen, unless the element sits directly in the page.',
      ],
      [
        'Should I use percentages or rem?',
        'Use percentages for widths that follow the container and rem for sizes that follow the text size. Many layouts use both.',
      ],
      [
        'Why does the result have many decimals?',
        'Thirds and sevenths do not divide evenly. The tool rounds to four places, which is more than a browser needs, and you can trim it further.',
      ],
      [
        'Does padding change the result?',
        'Only if the box model adds it to the width. With border-box sizing, which most sites use, the percentage covers padding and border as well.',
      ],
    ],
    fields: [f.num('c', 'Container width (px)', 1200, { min: 1, step: 1 }), f.num('x', 'Element width (px)', 300, { min: 0, step: 1 })],
    run: (v) => {
      const [c, x] = [num(v.c), num(v.x)];
      if (!(c > 0) || !(x >= 0)) return [msg('error', 'Enter a container width above zero and an element width of zero or more.')];
      return [stats(['Percent of container', `${r4((x / c) * 100)}%`], ['CSS', `width: ${r4((x / c) * 100)}%;`])];
    },
    checks: [{ includes: ['Percent of container: 25%', 'CSS: width: 25%;'] }, { values: { c: '0' }, includes: ['above zero'] }],
    related: ['px-to-rem', 'css-absolute-units'],
  }),
  DESIGN({
    slug: 'type-scale-generator',
    name: 'Type Scale Generator',
    title: 'Type Scale Generator: Font Sizes From a Base Size and a Ratio',
    desc: 'Build a modular type scale by multiplying a base font size by a ratio, with the size of each step. Free, private and instant.',
    lead: 'Choose a base size and a ratio to get a harmonious set of font sizes.',
    about:
      'A modular scale sets font sizes by multiplying the base size by the same ratio again and again, so that headings and text relate to each other in a steady way. A base of 16 pixels with a ratio of 1.25, the major third, gives 16, 20, 25, 31.25 and 39.06 pixels. Smaller ratios suit dense interfaces, while larger ones give a strong contrast between headings and text.',
    steps: ['Enter the base size in pixels.', 'Choose a ratio.', 'Use the sizes for text, subheadings and headings.'],
    faq: [
      [
        'What ratio should I pick?',
        'A ratio of 1.2 or 1.25 suits most websites. Use 1.125 for compact tools and 1.5 or 1.618 for striking, editorial headings.',
      ],
      [
        'What are the named ratios?',
        'Major second is 1.125, minor third 1.2, major third 1.25, perfect fourth 1.333, perfect fifth 1.5 and golden ratio 1.618, borrowed from music and geometry.',
      ],
      [
        'Should I round the sizes?',
        'Often yes. A size of 31.25 pixels renders fine, but many designers round to whole pixels or to a rem value with two decimals.',
      ],
      [
        'How do I make sizes smaller than the base?',
        'Divide by the ratio instead of multiplying. For small print, divide the base once by the ratio, which gives 12.8 pixels for 16 and 1.25.',
      ],
    ],
    fields: [
      f.num('base', 'Base size (px)', 16, { min: 1, step: 1 }),
      f.select('ratio', 'Ratio', '1.25', [
        ['1.125', 'Major second (1.125)'],
        ['1.2', 'Minor third (1.2)'],
        ['1.25', 'Major third (1.25)'],
        ['1.333', 'Perfect fourth (1.333)'],
        ['1.5', 'Perfect fifth (1.5)'],
        ['1.618', 'Golden ratio (1.618)'],
      ]),
    ],
    run: (v) => {
      const [b, r] = [num(v.base), Number(v.ratio)];
      if (!(b > 0)) return [msg('error', 'Enter a base size above zero.')];
      return [{ kind: 'table', head: ['Step', 'Size (px)'], rows: Array.from({ length: 6 }, (_x, i) => [String(i), r4(b * r ** i)]) }];
    },
    checks: [{ includes: ['0\t16', '1\t20', '3\t31.25', '4\t39.0625', '5\t48.8281'] }, { values: { base: '0' }, includes: ['above zero'] }],
    related: ['px-to-rem', 'pixels-to-percent'],
  }),
];

export const BUSINESS_I = [
  BUSINESS({
    slug: 'gross-profit-calculator',
    name: 'Gross Profit Calculator',
    title: 'Gross Profit Calculator: Profit, Margin and Markup From Sales',
    desc: 'Work out the gross profit, gross margin and markup from your revenue and the cost of goods sold. Free, private and instant.',
    lead: 'Enter your revenue and the cost of the goods you sold to see the profit and margin.',
    about:
      'Gross profit is what is left of your sales after paying the direct cost of what you sold, such as materials and the goods themselves. Gross margin is that profit as a share of revenue, and markup is the profit as a share of cost. Revenue of 1,000 with costs of 600 gives a profit of 400, a margin of 40 percent and a markup of about 66.7 percent. Overheads such as rent are not included.',
    steps: ['Enter your revenue.', 'Enter the cost of goods sold.', 'Read the profit, margin and markup.'],
    faq: [
      [
        'What is the difference between margin and markup?',
        'Margin is profit divided by revenue and markup is profit divided by cost. The same sale gives a smaller margin than markup, so do not mix them up.',
      ],
      [
        'What counts as cost of goods sold?',
        'The direct costs of what you sold, such as materials, the purchase price of stock and production labour. Rent, marketing and office costs are overheads and are not included.',
      ],
      [
        'Is gross profit the same as net profit?',
        'No. Net profit also subtracts overheads, interest and tax, so it is always lower. Gross profit shows how well the product itself earns.',
      ],
      [
        'What is a good gross margin?',
        'It depends on the business. Software can exceed 80 percent, while shops and restaurants often work with 30 to 50 percent or less.',
      ],
    ],
    fields: [f.num('rev', 'Revenue ($)', 1000, { min: 0.01, step: 10 }), f.num('cogs', 'Cost of goods sold ($)', 600, { min: 0, step: 10 })],
    run: (v) => {
      const [r, c] = [num(v.rev), num(v.cogs)];
      if (!(r > 0) || !(c >= 0)) return [msg('error', 'Enter revenue above zero and a cost of zero or more.')];
      const p = r - c;
      return [
        stats(
          ['Gross profit', `${p < 0 ? '-' : ''}$${money(Math.abs(p))}`],
          ['Gross margin', `${r4((p / r) * 100)}%`],
          ['Markup', c > 0 ? `${r4((p / c) * 100)}%` : 'Not defined with zero cost'],
        ),
      ];
    },
    checks: [
      { includes: ['Gross profit: $400.00', 'Gross margin: 40%', 'Markup: 66.6667%'] },
      { values: { cogs: '1200' }, includes: ['Gross profit: -$200.00'] },
      { values: { rev: '0' }, includes: ['above zero'] },
    ],
    related: ['break-even-calculator', 'markup-margin-converter'],
  }),
  BUSINESS({
    slug: 'inventory-turnover-calculator',
    name: 'Inventory Turnover Calculator',
    title: 'Inventory Turnover Calculator: How Fast Does Stock Sell?',
    desc: 'Work out inventory turnover and the average days to sell stock from the cost of goods sold and average inventory. Free and instant.',
    lead: 'Enter a year of cost of goods sold and your average stock value to see how often it turns over.',
    about:
      'Inventory turnover shows how many times a year a business sells and replaces its stock. It is the cost of goods sold divided by the average value of inventory held. A turnover of 6 means the stock is sold about every 61 days, which the tool shows as days to sell. High turnover points to strong sales and little cash tied up, while a low figure can mean overstock or slow lines.',
    steps: ['Enter the cost of goods sold for the year.', 'Enter the average inventory value.', 'Read the turnover and days to sell.'],
    faq: [
      [
        'How do I find the average inventory?',
        'Add the inventory value at the start and at the end of the period and divide by two. Use more points, such as every month, for a seasonal business.',
      ],
      [
        'What is a good turnover?',
        'It depends on the trade. Grocers may turn stock over dozens of times a year, while jewellers and furniture shops turn over only a few times.',
      ],
      [
        'Why use cost of goods sold, not sales?',
        'Inventory is valued at cost, so dividing cost by cost compares like with like. Using sales would inflate the figure by the profit margin.',
      ],
      [
        'Can turnover be too high?',
        'Yes. Very high turnover can mean stock-outs and lost sales because you hold too little. The aim is a balance for your market.',
      ],
    ],
    fields: [
      f.num('cogs', 'Cost of goods sold, one year ($)', 120000, { min: 0, step: 1000 }),
      f.num('inv', 'Average inventory ($)', 20000, { min: 0.01, step: 1000 }),
    ],
    run: (v) => {
      const [c, i] = [num(v.cogs), num(v.inv)];
      if (!(c >= 0) || !(i > 0)) return [msg('error', 'Enter a cost of zero or more and an average inventory above zero.')];
      const t = c / i;
      return [stats(['Inventory turnover', `${r4(t)} times a year`], ['Days to sell inventory', t > 0 ? `${r4(365 / t)} days` : 'No sales'])];
    },
    checks: [{ includes: ['Inventory turnover: 6 times a year', 'Days to sell inventory: 60.8333 days'] }, { values: { inv: '0' }, includes: ['above zero'] }],
    related: ['reorder-point-calculator', 'gross-profit-calculator'],
  }),
];

export const FILES_I = [
  FILES({
    slug: 'photo-storage-estimator',
    name: 'Photo Storage Estimator',
    title: 'Photo Storage Estimator: How Much Space Do Your Pictures Need?',
    desc: 'Estimate the storage needed for a number of photos from the average file size, in megabytes, gigabytes and terabytes. Free and instant.',
    lead: 'Enter how many photos you take and their average size to see the space they need.',
    about:
      'A modern phone photo takes about 2 to 5 megabytes, a camera photo in the high-quality JPEG format 5 to 15, and a raw file 25 megabytes or more. Multiply the number of pictures by the average size to see the total. The tool uses decimal units, where a gigabyte is 1,000 megabytes, as storage makers and cloud services do, and shows the result in the largest sensible unit.',
    steps: ['Enter the number of photos.', 'Enter the average size of one photo in megabytes.', 'Read the total storage.'],
    faq: [
      [
        'How big is a typical photo?',
        'About 3 megabytes from a phone, 8 from a good camera in JPEG and 25 or more in raw. Check a few of your files for a realistic average.',
      ],
      [
        'Why does my drive show less space than I bought?',
        'Makers count a gigabyte as 1,000 megabytes, while some systems count 1,024, so the drive looks smaller. The operating system and files also use some space.',
      ],
      [
        'Should I include videos?',
        'Not in this tool. A minute of 4K video can use hundreds of megabytes, so estimate video separately and add it to the photo total.',
      ],
      [
        'How much spare room should I plan for?',
        'Allow a margin of at least 20 percent for growth and backups, and keep a second copy of anything you cannot replace.',
      ],
    ],
    fields: [f.num('n', 'Number of photos', 1000, { min: 0, step: 100 }), f.num('mb', 'Average size (MB)', 5, { min: 0, step: 0.5 })],
    run: (v) => {
      const [n, mb] = [num(v.n), num(v.mb)];
      if (!(n >= 0) || !(mb >= 0)) return [msg('error', 'Enter numbers of zero or more.')];
      const t = n * mb;
      return [
        stats(['Total size', t >= 1e6 ? `${r4(t / 1e6)} TB` : t >= 1000 ? `${r4(t / 1000)} GB` : `${r4(t)} MB`], ['In megabytes', t.toLocaleString('en-US')]),
      ];
    },
    checks: [
      { includes: ['Total size: 5 GB', 'In megabytes: 5,000'] },
      { values: { n: '300000' }, includes: ['Total size: 1.5 TB'] },
      { values: { n: '-1' }, includes: ['zero or more'] },
    ],
    related: ['file-size-converter', 'csv-size-estimator'],
  }),
];

export const SOCIAL_F = [
  SOCIAL({
    slug: 'engagement-rate-calculator',
    name: 'Social Media Engagement Rate Calculator',
    title: 'Engagement Rate Calculator: Likes, Comments and Shares per Follower',
    desc: 'Work out the engagement rate of a social media post from its likes, comments, shares and the follower count. Free, private and instant.',
    lead: 'Enter the interactions on a post and your follower count to see the engagement rate.',
    about:
      'The engagement rate shows what share of your audience reacted to a post. Add the likes, comments and shares, divide by the number of followers and multiply by 100. A post with 65 interactions among 1,000 followers has a rate of 6.5 percent. Some analysts divide by reach or impressions instead, which gives a different and usually higher figure, so use the same method each time when you compare posts.',
    steps: ['Enter the likes, comments and shares.', 'Enter the follower count.', 'Read the engagement rate.'],
    faq: [
      [
        'What is a good engagement rate?',
        'It varies by platform and size. Small accounts often see several percent, and large accounts well under one percent, so compare with similar accounts.',
      ],
      [
        'Why divide by followers?',
        'It is the simplest and most widely used base, and it is available for any public account. Dividing by reach is more precise but needs the analytics of the account owner.',
      ],
      [
        'Which interactions should I count?',
        'Likes, comments and shares are the usual set. Add saves and clicks if your platform reports them, and keep the same set when comparing posts.',
      ],
      [
        'Why does the rate fall as followers grow?',
        'Bigger audiences include more people who rarely interact, so the share who react to any one post gets smaller, even when the total reactions rise.',
      ],
    ],
    fields: [
      f.num('likes', 'Likes', 50, { min: 0, step: 1 }),
      f.num('comments', 'Comments', 10, { min: 0, step: 1 }),
      f.num('shares', 'Shares', 5, { min: 0, step: 1 }),
      f.num('followers', 'Followers', 1000, { min: 1, step: 1 }),
    ],
    run: (v) => {
      const [l, c, s, fo] = [num(v.likes), num(v.comments), num(v.shares), num(v.followers)];
      if (![l, c, s].every((x) => x >= 0) || !(fo > 0)) return [msg('error', 'Enter interactions of zero or more and at least one follower.')];
      return [stats(['Engagements', String(l + c + s)], ['Engagement rate', `${r4(((l + c + s) / fo) * 100)}%`])];
    },
    checks: [{ includes: ['Engagements: 65', 'Engagement rate: 6.5%'] }, { values: { followers: '0' }, includes: ['at least one follower'] }],
    related: ['post-length-checker', 'hashtag-counter'],
  }),
];
