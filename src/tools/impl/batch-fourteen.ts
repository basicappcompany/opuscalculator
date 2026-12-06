import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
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
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const TEXT_P = [
  TEXT({
    slug: 'long-line-finder',
    name: 'Long Line Finder',
    title: 'Long Line Finder: Find Lines Longer Than a Set Length',
    desc: 'List every line of a text or code that is longer than a character limit, with its line number and length. Free, private and instant.',
    lead: 'Paste text or code, set a limit, and see which lines go over it.',
    about:
      'Style guides for code and plain text often set a maximum line length, such as 80 or 120 characters, so that files read well side by side and in narrow windows. The tool checks each line of what you paste and lists the ones that are longer than your limit, with the line number, the length and the start of the line. Fix the ones it lists by wrapping them or splitting the statement.',
    steps: ['Paste your text or code.', 'Set the maximum line length.', 'Read the list of lines that are too long.'],
    faq: [
      [
        'What line length should I choose?',
        'Eighty is the classic limit, 100 or 120 are common in modern code bases, and 72 suits emails and commit messages. Follow your own project style guide.',
      ],
      [
        'How are tabs counted?',
        'As one character each, the same as any other. If your editor shows a tab as four spaces, lines with tabs look longer on screen than the count here.',
      ],
      [
        'Does it count characters or bytes?',
        'Characters, with an emoji counted as one. Some tools count bytes instead, which gives a larger number for accented letters and symbols.',
      ],
      [
        'Can it fix the long lines?',
        'No, it only finds them. To wrap prose to a width, use the word wrap tool, and break long code lines by hand where the language allows.',
      ],
    ],
    fields: [f.area('t', 'Text or code', 'short\nthis is long', { rows: 8, mono: true }), f.num('n', 'Maximum length', 8, { min: 1, max: 1000, step: 1 })],
    run: (v) => {
      const n = Math.floor(num(v.n));
      if (!(n >= 1 && n <= 1000)) return [msg('error', 'Enter a limit from 1 to 1000.')];
      const rows = v.t
        .split(/\r?\n/)
        .map((l, i) => ({ l, i: i + 1, len: [...l].length }))
        .filter((x) => x.len > n);
      if (!rows.length) return [msg('ok', `No line is longer than ${n} characters.`)];
      return [
        stats(['Lines over the limit', String(rows.length)], ['Longest line', `${Math.max(...rows.map((x) => x.len))} characters`]),
        { kind: 'table', head: ['Line', 'Length', 'Starts with'], rows: rows.map((x) => [String(x.i), String(x.len), [...x.l].slice(0, 30).join('')]) },
      ];
    },
    checks: [
      { includes: ['Lines over the limit: 1', 'Longest line: 12 characters', '2\t12\tthis is long'] },
      { values: { n: '50' }, includes: ['No line is longer'] },
      { values: { n: '0' }, includes: ['1 to 1000'] },
    ],
    related: ['word-wrap-tool', 'line-counter'],
  }),
  TEXT({
    slug: 'word-length-distribution',
    name: 'Word Length Distribution',
    title: 'Word Length Distribution: How Many Words of Each Length',
    desc: 'Count how many words in a text have one letter, two letters, three letters and so on, with the average word length. Free and private.',
    lead: 'Paste a text and see a table of word lengths and how often each occurs.',
    about:
      'The mix of short and long words shapes how a text reads. Plain, spoken English is dominated by words of two to five letters, while technical and legal writing uses more long words. The tool counts the words in your text, groups them by length and shows a table with the count and share for each length, plus the average. It can help you check the reading level of a draft.',
    steps: ['Paste your text.', 'Read the table of lengths.', 'Shorten long words if the text is hard to read.'],
    faq: [
      [
        'What is the usual average word length?',
        "Around 4.7 letters in everyday English. Scientific papers often average five or more, and children's books fewer than four.",
      ],
      [
        'How are hyphens and apostrophes counted?',
        "They stay inside the word and count towards its length, so don't has five characters and well-known has nine.",
      ],
      ['Are numbers counted as words?', 'Yes. A run of digits is treated like a word and counted by its number of digits, so 2026 is a four-character word.'],
      [
        'Why does word length matter?',
        'Longer words tend to be harder to read, and readability formulas use word length as one of their main inputs, along with sentence length.',
      ],
    ],
    fields: [f.area('t', 'Text', 'a bb cc ddd', { rows: 5 })],
    run: (v) => {
      const w = v.t.match(/[\p{L}\p{N}'’-]+/gu) ?? [];
      if (!w.length) return [msg('info', 'Paste some text.')];
      const c = new Map<number, number>();
      for (const x of w) c.set([...x].length, (c.get([...x].length) ?? 0) + 1);
      return [
        stats(['Words', String(w.length)], ['Average length', `${(w.reduce((a, b) => a + [...b].length, 0) / w.length).toFixed(2)} characters`]),
        {
          kind: 'table',
          head: ['Length', 'Words', 'Share'],
          rows: [...c].sort((a, b) => a[0] - b[0]).map(([k, n]) => [String(k), String(n), `${((n / w.length) * 100).toFixed(1)}%`]),
        },
      ];
    },
    checks: [
      { includes: ['Words: 4', 'Average length: 2.00 characters', '1\t1\t25.0%', '2\t2\t50.0%', '3\t1\t25.0%'] },
      { values: { t: '' }, includes: ['Paste some text'] },
    ],
    related: ['longest-word-finder', 'readability-score'],
  }),
  TEXT({
    slug: 'reverse-word-order',
    name: 'Reverse Word Order',
    title: 'Reverse Word Order: Flip the Order of Words in a Sentence',
    desc: 'Reverse the order of the words on every line of a text while keeping each word spelled as it was. Free, private and instant.',
    lead: 'Type a sentence and get its words back in the opposite order.',
    about:
      'Reversing the order of words turns one two three into three two one, with every word still spelled the right way round. It is used for word games, for checking how a sentence reads backwards when you proofread, and for puzzles. Each line of your text is handled by itself, so a poem or a list keeps its line structure while the words on every line are flipped.',
    steps: ['Type or paste your text.', 'Read the result.', 'Copy it where you need it.'],
    faq: [
      [
        'Is this the same as reversing the text?',
        'No. Reversing the text also flips the letters of every word. This tool keeps each word whole and only reverses their order.',
      ],
      ['Is punctuation moved with the words?', 'Punctuation stays attached to the word it touches, so a comma after a word travels with it to its new place.'],
      ['What happens to line breaks?', 'They stay where they were. Each line is reversed on its own, so the first line stays the first line.'],
      [
        'Why would I proofread backwards?',
        'Reading word by word from the end breaks the flow of meaning, so the eye catches spelling slips that it would skip over in normal order.',
      ],
    ],
    fields: [f.area('t', 'Text', 'one two three', { rows: 4 })],
    run: (v) => [
      out(
        v.t
          .split(/\r?\n/)
          .map((l) => l.split(/\s+/).filter(Boolean).reverse().join(' '))
          .join('\n'),
        'Reversed word order',
        4,
      ),
    ],
    checks: [{ includes: ['three two one'] }, { values: { t: 'a b\nc d' }, includes: ['b a\nd c'] }],
    related: ['mirror-text', 'reverse-lines'],
  }),
];

export const DEVELOPER_N = [
  DEV({
    slug: 'markdown-link-extractor',
    name: 'Markdown Link Extractor',
    title: 'Markdown Link Extractor: List Every Link in a Markdown File',
    desc: 'Pull the link text and address of every Markdown link out of a document and list them in a table. Free, private and instant.',
    lead: 'Paste Markdown and get a table of its links.',
    about:
      'A Markdown link is written as text in square brackets followed by an address in round brackets. The tool finds each one in your document and lists the link text and the address, in order, skipping images. It is handy for auditing the links in a README, checking that none point to the wrong place, or copying all the addresses for a link checker. Links written as plain addresses without brackets are not found.',
    steps: ['Paste your Markdown.', 'Read the table of links.', 'Copy the addresses into a link checker.'],
    faq: [
      ['Are images included?', 'No. An image is written with an exclamation mark before the brackets, and the tool skips those so you get only real links.'],
      [
        'Does it find bare web addresses?',
        'No. Only the bracketed form is read. Use the URL extractor to find plain addresses written without Markdown in a text.',
      ],
      [
        'What about reference-style links?',
        'The form with a label and a separate definition is not supported. Only links with the address placed directly after the text are listed.',
      ],
      ['Does it check that the links work?', 'No. It only lists them. The tool never contacts any website, so you can paste private documents safely.'],
    ],
    fields: [f.area('t', 'Markdown', 'See [the docs](https://example.com/docs) and [home](/).', { rows: 8, mono: true })],
    run: (v) => {
      const rows = [...v.t.matchAll(/(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => [m[1], m[2]]);
      if (!rows.length) return [msg('info', 'No Markdown links were found.')];
      return [stats(['Links', String(rows.length)]), { kind: 'table', head: ['Text', 'Address'], rows }];
    },
    checks: [{ includes: ['Links: 2', 'the docs\thttps://example.com/docs', 'home\t/'] }, { values: { t: '![img](a.png)' }, includes: ['No Markdown links'] }],
    related: ['extract-urls', 'markdown-to-html'],
  }),
  DEV({
    slug: 'subnet-mask-to-prefix',
    name: 'Subnet Mask and Prefix Converter',
    title: 'Subnet Mask to CIDR Prefix Converter and Back',
    desc: 'Convert a dotted subnet mask such as 255.255.255.0 to a prefix length such as /24, or the other way round, with the wildcard mask. Free and instant.',
    lead: 'Enter a mask or a prefix length and see the other form.',
    about:
      'A subnet mask can be written as four numbers, such as 255.255.255.0, or as a prefix length, such as /24, which counts the leading ones in the mask. The two mean the same thing. A valid mask is a run of ones followed by zeros, so 255.0.255.0 is not allowed. The tool converts either way and also gives the wildcard mask, the reverse of the mask, used in router access lists.',
    steps: ['Enter a mask like 255.255.255.0 or a prefix like /24.', 'Read the other form.', 'Use the wildcard mask for access lists.'],
    faq: [
      [
        'What is a wildcard mask?',
        'The opposite of the subnet mask, with ones where the mask has zeros. Routers use it in access lists to say which address bits may vary.',
      ],
      [
        'Why is 255.0.255.0 rejected?',
        'Because a subnet mask must be a block of ones followed by a block of zeros. Ones that start again after a zero have no valid meaning.',
      ],
      ['Do I type the slash?', 'You can, and you can leave it out. Both /24 and 24 are read as a prefix length when the input is a number from 0 to 32.'],
      ['Does it handle IPv6?', 'No. IPv6 uses prefix lengths up to 128 and has no dotted masks, so this tool covers IPv4 only.'],
    ],
    fields: [f.text('s', 'Mask or prefix', '255.255.255.0')],
    run: (v) => {
      const s = v.s.trim();
      let mask: number;
      if (/^\/?\d{1,2}$/.test(s)) {
        const p = Number(s.replace('/', ''));
        if (p > 32) return [msg('error', 'A prefix length is from 0 to 32.')];
        mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
      } else {
        const o = s.split('.').map(Number);
        if (o.length !== 4 || o.some((x) => !Number.isInteger(x) || x < 0 || x > 255))
          return [msg('error', 'Enter four numbers from 0 to 255, or a prefix such as /24.')];
        mask = ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
        const inv = ~mask >>> 0;
        if ((inv & (inv + 1)) !== 0 && inv !== 0xffffffff) return [msg('error', 'That is not a valid subnet mask: the ones must come first, with no gaps.')];
      }
      const dotted = (n: number): string => [24, 16, 8, 0].map((sh) => (n >>> sh) & 255).join('.');
      return [
        stats(
          ['Prefix length', `/${[...mask.toString(2)].filter((b) => b === '1').length}`],
          ['Subnet mask', dotted(mask)],
          ['Wildcard mask', dotted(~mask >>> 0)],
        ),
      ];
    },
    checks: [
      { includes: ['Prefix length: /24', 'Subnet mask: 255.255.255.0', 'Wildcard mask: 0.0.0.255'] },
      { values: { s: '/16' }, includes: ['Subnet mask: 255.255.0.0'] },
      { values: { s: '255.0.255.0' }, includes: ['not a valid subnet mask'] },
    ],
    related: ['cidr-host-counter', 'cidr-calculator'],
  }),
  DEV({
    slug: 'ini-to-json',
    name: 'INI to JSON Converter',
    title: 'INI to JSON Converter: Turn a Config File Into JSON',
    desc: 'Convert an INI configuration file with sections and key=value lines into JSON. Free, private and instant.',
    lead: 'Paste an INI file and get the same settings as JSON.',
    about:
      'INI files hold settings as key and value pairs, grouped under section names in square brackets. They are used by many programs and in Python and PHP configuration. The tool reads each section into a JSON object, puts keys that come before any section at the top level, skips comment lines that start with a semicolon or a hash, and keeps every value as text, since INI has no types.',
    steps: ['Paste the INI text.', 'Read the JSON.', 'Copy it into your code or settings.'],
    faq: [
      [
        'Are values converted to numbers?',
        'No. INI has no types, so every value stays a string, and 8080 becomes "8080". Convert numbers and booleans in your own code where you need them.',
      ],
      ['What happens to comments?', 'Lines starting with a semicolon or a hash are ignored, and they are not carried into the JSON, which has no comments.'],
      [
        'What if a key appears twice?',
        'The later one wins and replaces the earlier value, which is how most INI parsers treat a repeated key in the same section.',
      ],
      [
        'Are quoted values handled?',
        'Matching double or single quotes around a value are removed. Anything inside them, including spaces and equals signs, is kept as it is.',
      ],
    ],
    fields: [f.area('t', 'INI text', '[server]\nhost=example.com\nport=8080', { rows: 8, mono: true })],
    run: (v) => {
      const root: Record<string, unknown> = {};
      let cur: Record<string, unknown> = root;
      for (const [i, raw] of v.t.split(/\r?\n/).entries()) {
        const l = raw.trim();
        if (!l || l[0] === ';' || l[0] === '#') continue;
        const sec = /^\[([^\]]+)\]$/.exec(l);
        if (sec) {
          cur = {};
          root[sec[1].trim()] = cur;
          continue;
        }
        const eq = l.indexOf('=');
        if (eq < 1) return [msg('error', `Line ${i + 1} is not a section or key=value: ${l}`)];
        cur[l.slice(0, eq).trim()] = l
          .slice(eq + 1)
          .trim()
          .replace(/^(["'])(.*)\1$/, '$2');
      }
      return [out(JSON.stringify(root, null, 2), 'JSON', 10)];
    },
    checks: [{ includes: ['"server": {', '"host": "example.com"', '"port": "8080"'] }, { values: { t: 'oops' }, includes: ['Line 1 is not'] }],
    related: ['env-to-json', 'json-to-yaml'],
  }),
];

const factorialBig = (n: number): bigint => {
  let r = 1n;
  for (let i = 2n; i <= BigInt(n); i++) r *= i;
  return r;
};

export const DATA_M = [
  DATA({
    slug: 'sample-size-calculator',
    name: 'Survey Sample Size Calculator',
    title: 'Survey Sample Size Calculator: How Many Responses Do You Need?',
    desc: 'Work out the sample size needed for a survey from the confidence level, margin of error and optional population size. Free and instant.',
    lead: 'Choose a confidence level and a margin of error to see how many people you need to survey.',
    about:
      'The sample size for a survey depends on how sure you want to be and how small an error you accept. For a proportion, with the cautious assumption that half of people answer yes, the number is the square of the z value times 0.25, divided by the square of the margin of error. Ninety-five percent confidence with a 5 percent margin needs 385 responses. A small known population lowers the number needed.',
    steps: ['Choose the confidence level.', 'Enter the margin of error and, if known, the population size.', 'Read the number of responses needed.'],
    faq: [
      [
        'Why does it assume 50 percent?',
        'A true proportion of half gives the largest possible sample size, so the result is enough whatever the real answer turns out to be.',
      ],
      [
        'Does the population size matter?',
        'Only for small groups. For a population above about 20,000 the sample size barely changes, which is why national polls need only about a thousand people.',
      ],
      [
        'What is the margin of error?',
        'The plus or minus range around the survey result. With 5 percent, a result of 40 percent means the true value is probably between 35 and 45.',
      ],
      [
        'Does a bigger sample fix a biased survey?',
        'No. A large sample picked badly, such as only volunteers, is still biased. Random selection matters more than size.',
      ],
    ],
    fields: [
      f.select('z', 'Confidence level', '1.96', [
        ['1.645', '90%'],
        ['1.96', '95%'],
        ['2.576', '99%'],
      ]),
      f.num('e', 'Margin of error (%)', 5, { min: 0.1, max: 50, step: 0.5 }),
      f.num('pop', 'Population size (0 if unknown or large)', 0, { min: 0, step: 100 }),
    ],
    run: (v) => {
      const [z, e, pop] = [Number(v.z), num(v.e) / 100, num(v.pop)];
      if (!(e > 0 && e <= 0.5) || !(pop >= 0)) return [msg('error', 'Enter a margin from 0.1 to 50 percent and a population of zero or more.')];
      const n0 = (z * z * 0.25) / (e * e);
      const n = pop > 0 ? n0 / (1 + (n0 - 1) / pop) : n0;
      return [stats(['Required sample size', String(Math.ceil(n - 1e-9))], ['Without a population correction', String(Math.ceil(n0 - 1e-9))])];
    },
    checks: [
      { includes: ['Required sample size: 385'] },
      { values: { pop: '10000' }, includes: ['Required sample size: 370', 'Without a population correction: 385'] },
      { values: { e: '0' }, includes: ['0.1 to 50'] },
    ],
    related: ['confidence-interval-calculator', 'z-score-calculator'],
  }),
  DATA({
    slug: 'confidence-interval-calculator',
    name: 'Confidence Interval Calculator',
    title: 'Confidence Interval Calculator for a Mean',
    desc: 'Work out the confidence interval for a mean from the sample mean, the standard deviation and the sample size. Free, private and instant.',
    lead: 'Enter your sample mean, standard deviation and size to see the interval around the mean.',
    about:
      'A confidence interval gives a range that probably contains the true mean of a population, judging from a sample. The margin of error is the z value for your confidence level times the standard deviation divided by the square root of the sample size. A mean of 50 with a standard deviation of 10 over 100 observations gives a 95 percent interval from 48.04 to 51.96. The method assumes a reasonably large sample.',
    steps: ['Enter the mean, the standard deviation and the sample size.', 'Choose the confidence level.', 'Read the lower and upper limits.'],
    faq: [
      [
        'What does 95 percent confidence mean?',
        'If you repeated the study many times, about 95 in 100 of the intervals so built would contain the true mean. It is not a 95 percent chance for one interval.',
      ],
      [
        'Why does a bigger sample give a narrower interval?',
        'The margin shrinks with the square root of the sample size, so four times as many observations halve the width of the interval.',
      ],
      [
        'Is this valid for small samples?',
        'This tool uses the normal z value, which suits samples of about 30 or more. For smaller ones, a t value gives a slightly wider and more accurate interval.',
      ],
      [
        'What is the difference from the margin of error of a poll?',
        'A poll uses a proportion. This tool is for a mean of measurements, such as heights or response times, and needs a standard deviation.',
      ],
    ],
    fields: [
      f.num('m', 'Sample mean', 50, { step: 0.1 }),
      f.num('sd', 'Standard deviation', 10, { min: 0, step: 0.1 }),
      f.num('n', 'Sample size', 100, { min: 2, step: 1 }),
      f.select('z', 'Confidence level', '1.96', [
        ['1.645', '90%'],
        ['1.96', '95%'],
        ['2.576', '99%'],
      ]),
    ],
    run: (v) => {
      const [m, sd, n, z] = [num(v.m), num(v.sd), num(v.n), Number(v.z)];
      if (!Number.isFinite(m) || !(sd >= 0) || !(n >= 2))
        return [msg('error', 'Enter a mean, a standard deviation of zero or more and a sample size of at least 2.')];
      const me = (z * sd) / Math.sqrt(n);
      return [stats(['Margin of error', r4(me)], ['Lower limit', r4(m - me)], ['Upper limit', r4(m + me)])];
    },
    checks: [{ includes: ['Margin of error: 1.96', 'Lower limit: 48.04', 'Upper limit: 51.96'] }, { values: { n: '1' }, includes: ['at least 2'] }],
    related: ['sample-size-calculator', 'z-score-calculator'],
  }),
  DATA({
    slug: 'pearson-correlation-calculator',
    name: 'Pearson Correlation Calculator',
    title: 'Pearson Correlation Calculator: How Strongly Are Two Lists Related?',
    desc: 'Work out the Pearson correlation coefficient r and r squared for two lists of numbers of the same length. Free, private and instant.',
    lead: 'Paste two lists of equal length and see how closely they move together.',
    about:
      'The Pearson correlation coefficient, written r, measures how closely two sets of numbers follow a straight line. It runs from -1, a perfect downhill line, through 0, no straight-line link, to 1, a perfect uphill line. Squaring it gives the share of the variation in one list explained by the other. A strong correlation does not show that one thing causes the other, since a third factor may drive both.',
    steps: ['Paste the first list.', 'Paste the second list, with the same number of values.', 'Read r and r squared.'],
    faq: [
      [
        'Does correlation mean causation?',
        'No. Ice cream sales and sunburn rise together because of hot weather, not because one causes the other. Correlation only shows that they move together.',
      ],
      [
        'What counts as a strong correlation?',
        'Values of r beyond about 0.7 or below -0.7 are usually called strong, 0.3 to 0.7 moderate, and below 0.3 weak, though the cut-offs vary by field.',
      ],
      [
        'Why must the lists be the same length?',
        'Each value in the first list is paired with the value in the same position of the second, so every value needs a partner.',
      ],
      [
        'What if the relationship is curved?',
        'Pearson r only picks up straight-line links. A clear curve, such as a U shape, can give an r near zero even though the link is strong.',
      ],
    ],
    fields: [f.area('x', 'First list (x)', '1 2 3 4 5', { rows: 2 }), f.area('y', 'Second list (y)', '2 4 5 4 5', { rows: 2 })],
    run: (v) => {
      const [x, y] = [nums(v.x), nums(v.y)];
      if (typeof x === 'string') return [msg('error', x)];
      if (typeof y === 'string') return [msg('error', y)];
      if (x.length !== y.length || x.length < 2) return [msg('error', 'Both lists need the same number of values, at least two.')];
      const [mx, my] = [x.reduce((a, b) => a + b, 0) / x.length, y.reduce((a, b) => a + b, 0) / y.length];
      const sxy = x.reduce((a, b, i) => a + (b - mx) * (y[i] - my), 0);
      const [sxx, syy] = [x.reduce((a, b) => a + (b - mx) ** 2, 0), y.reduce((a, b) => a + (b - my) ** 2, 0)];
      if (sxx === 0 || syy === 0) return [msg('error', 'One list has no variation, so the correlation is undefined.')];
      const r = sxy / Math.sqrt(sxx * syy);
      return [stats(['Correlation (r)', r4(r)], ['R squared', r4(r * r)], ['Pairs', String(x.length)])];
    },
    checks: [
      { includes: ['Correlation (r): 0.7746', 'R squared: 0.6', 'Pairs: 5'] },
      { values: { y: '2 4 6 8 10' }, includes: ['Correlation (r): 1'] },
      { values: { y: '1 2' }, includes: ['same number of values'] },
    ],
    related: ['linear-regression-calculator', 'z-score-calculator'],
  }),
  DATA({
    slug: 'linear-regression-calculator',
    name: 'Linear Regression Calculator',
    title: 'Linear Regression Calculator: Line of Best Fit for Two Lists',
    desc: 'Find the least-squares line of best fit, with slope, intercept and equation, for two lists of numbers. Free, private and instant.',
    lead: 'Paste two lists of equal length and get the straight line that fits them best.',
    about:
      'Linear regression finds the straight line that comes closest to a set of points, by minimising the squared vertical gaps. The slope is how much y changes for each step in x, and the intercept is the value of y where x is zero. With the line you can estimate y for a new x. Use it inside the range of your data, because the line may not hold far outside it.',
    steps: ['Paste the x values.', 'Paste the y values, in the same order.', 'Read the slope, intercept and equation.'],
    faq: [
      [
        'What does the slope mean?',
        'The average change in y for each one unit increase in x. A slope of 0.6 means y rises by about 0.6 each time x goes up by one.',
      ],
      [
        'Can I predict beyond my data?',
        'It is risky. The line fits only the range you measured, and the relationship may bend outside it, so extrapolating far can mislead.',
      ],
      [
        'How do I know how good the fit is?',
        'Look at r squared from the correlation tool. Values near 1 mean the line explains most of the variation, and values near 0 mean it explains little.',
      ],
      [
        'What are the two lists called?',
        'The first is the independent or x variable, the one you choose or control, and the second is the dependent or y variable, the one you predict.',
      ],
    ],
    fields: [f.area('x', 'x values', '1 2 3 4 5', { rows: 2 }), f.area('y', 'y values', '2 4 5 4 5', { rows: 2 })],
    run: (v) => {
      const [x, y] = [nums(v.x), nums(v.y)];
      if (typeof x === 'string') return [msg('error', x)];
      if (typeof y === 'string') return [msg('error', y)];
      if (x.length !== y.length || x.length < 2) return [msg('error', 'Both lists need the same number of values, at least two.')];
      const [mx, my] = [x.reduce((a, b) => a + b, 0) / x.length, y.reduce((a, b) => a + b, 0) / y.length];
      const sxx = x.reduce((a, b) => a + (b - mx) ** 2, 0);
      if (sxx === 0) return [msg('error', 'All x values are equal, so no line can be fitted.')];
      const slope = x.reduce((a, b, i) => a + (b - mx) * (y[i] - my), 0) / sxx;
      const icpt = my - slope * mx;
      return [stats(['Slope', r4(slope)], ['Intercept', r4(icpt)], ['Equation', `y = ${r4(slope)}x ${icpt < 0 ? '-' : '+'} ${r4(Math.abs(icpt))}`])];
    },
    checks: [
      { includes: ['Slope: 0.6', 'Intercept: 2.2', 'Equation: y = 0.6x + 2.2'] },
      { values: { x: '2 2', y: '1 2' }, includes: ['no line can be fitted'] },
    ],
    related: ['pearson-correlation-calculator', 'number-list-statistics'],
  }),
  DATA({
    slug: 'permutation-combination-calculator',
    name: 'Permutation and Combination Calculator',
    title: 'Permutation and Combination Calculator: nPr and nCr',
    desc: 'Count the permutations and combinations of choosing r items from n, with exact whole-number results. Free, private and instant.',
    lead: 'Enter n and r to count the ordered and unordered ways to choose r items from n.',
    about:
      'A permutation counts the ways to pick r items from n when the order matters, such as a race podium. A combination counts them when the order does not, such as a hand of cards. The permutation count is n factorial divided by n minus r factorial, and the combination count divides that again by r factorial. Picking 2 from 5 gives 20 permutations and 10 combinations. Results are exact, using whole-number arithmetic.',
    steps: ['Enter the total number of items, n.', 'Enter how many you choose, r.', 'Read the permutations and combinations.'],
    faq: [
      [
        'When does order matter?',
        'When swapping two choices gives a different outcome, such as first and second place. If a swap gives the same group, such as a committee, order does not matter.',
      ],
      [
        'Why are there fewer combinations than permutations?',
        'Each group of r items can be arranged in r factorial orders, and a combination counts all of those orders as one.',
      ],
      ['What are the limits on n?', 'The tool accepts n up to 200 and gives exact whole numbers, which may run to hundreds of digits for large values.'],
      ['What is 0 factorial?', 'One, by convention, so choosing none of the items gives exactly one way, the empty choice, in both counts.'],
    ],
    fields: [f.num('n', 'Total items (n)', 5, { min: 0, max: 200, step: 1 }), f.num('r', 'Items chosen (r)', 2, { min: 0, max: 200, step: 1 })],
    run: (v) => {
      const [n, r] = [num(v.n), num(v.r)];
      if (![n, r].every((x) => Number.isInteger(x) && x >= 0 && x <= 200) || r > n)
        return [msg('error', 'Enter whole numbers from 0 to 200, with r no larger than n.')];
      const p = factorialBig(n) / factorialBig(n - r);
      return [stats(['Permutations (nPr)', p.toLocaleString('en-US')], ['Combinations (nCr)', (p / factorialBig(r)).toLocaleString('en-US')])];
    },
    checks: [
      { includes: ['Permutations (nPr): 20', 'Combinations (nCr): 10'] },
      { values: { n: '10', r: '3' }, includes: ['Permutations (nPr): 720', 'Combinations (nCr): 120'] },
      { values: { n: '3', r: '5' }, includes: ['no larger than n'] },
    ],
    related: ['factorial-calculator', 'dice-roller'],
  }),
  DATA({
    slug: 'factorial-calculator',
    name: 'Factorial Calculator',
    title: 'Factorial Calculator: Exact n! for Whole Numbers up to 200',
    desc: 'Work out the factorial of a whole number up to 200 exactly, with its digit count and trailing zeros. Free, private and instant.',
    lead: 'Enter a whole number to get its factorial.',
    about:
      'The factorial of n, written n!, is the product of all the whole numbers from 1 up to n, so 5! is 120. Factorials grow very quickly: 10! is 3,628,800 and 20! already passes two quintillion. The tool computes the exact value with whole-number arithmetic, so there is no rounding, and shows the number of digits and how many zeros it ends in. By convention 0! is 1.',
    steps: ['Enter a whole number from 0 to 200.', 'Read the factorial.', 'Check the digit count for very large results.'],
    faq: [
      [
        'What is 0 factorial?',
        'One. It is defined that way so that formulas for permutations and combinations work, and because there is exactly one way to arrange no items.',
      ],
      [
        'Why does the number end in zeros?',
        'Each zero at the end comes from a factor of 10, made from a 2 and a 5. There are always plenty of 2s, so the count of 5s sets the number of zeros.',
      ],
      [
        'How large can n be?',
        'Up to 200 here. The result for 200 has 375 digits, which is far beyond what an ordinary calculator or a spreadsheet can show exactly.',
      ],
      [
        'Where are factorials used?',
        'Counting arrangements, in probability, in series such as those for e and sine, and in the formulas for permutations and combinations.',
      ],
    ],
    fields: [f.num('n', 'Whole number', 10, { min: 0, max: 200, step: 1 })],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 0 || n > 200) return [msg('error', 'Enter a whole number from 0 to 200.')];
      const s = factorialBig(n).toString();
      let z = 0;
      for (let k = 5; k <= n; k *= 5) z += Math.floor(n / k);
      return [out(s, `${n}!`, 4), stats(['Digits', String(s.length)], ['Trailing zeros', String(z)])];
    },
    checks: [
      { includes: ['3628800', 'Digits: 7', 'Trailing zeros: 2'] },
      { values: { n: '0' }, includes: ['Digits: 1'] },
      { values: { n: '201' }, includes: ['0 to 200'] },
    ],
    related: ['permutation-combination-calculator', 'prime-factorization-tool'],
  }),
  DATA({
    slug: 'gcd-lcm-finder',
    name: 'GCD and LCM Finder',
    title: 'GCD and LCM Finder: Greatest Common Divisor and Least Common Multiple',
    desc: 'Find the greatest common divisor and the least common multiple of two or more whole numbers. Free, private and instant.',
    lead: 'Enter two or more whole numbers to get their GCD and LCM.',
    about:
      'The greatest common divisor is the largest number that divides all of your numbers without a remainder, and the least common multiple is the smallest number that all of them divide into. For 12 and 18 they are 6 and 36. The GCD simplifies fractions, and the LCM finds a common denominator or the time when repeating cycles meet again. The tool uses exact whole-number arithmetic, so large numbers are handled without rounding.',
    steps: ['Enter whole numbers separated by spaces or commas.', 'Read the GCD and the LCM.', 'Use them to simplify fractions or find common cycles.'],
    faq: [
      [
        'How is the GCD found?',
        "With Euclid's algorithm, which repeatedly replaces the larger number by its remainder on division until the remainder is zero. The last non-zero number is the GCD.",
      ],
      [
        'How are the two related?',
        'For two numbers, the GCD times the LCM equals the product of the numbers. So the LCM of 12 and 18 is 12 times 18 divided by 6, which is 36.',
      ],
      [
        'Can I use more than two numbers?',
        'Yes. The tool folds the calculation over the list, finding the GCD and LCM of the first two, then of that result with the third, and so on.',
      ],
      ['What if a number is zero?', 'Only positive whole numbers are accepted, because the LCM of zero and anything is not defined in the usual way.'],
    ],
    fields: [f.area('n', 'Whole numbers', '12 18', { rows: 2 })],
    run: (v) => {
      const toks = v.n.split(/[\s,;]+/).filter(Boolean);
      if (toks.length < 2) return [msg('info', 'Enter at least two numbers.')];
      if (toks.some((t) => !/^\d+$/.test(t) || BigInt(t) === 0n)) return [msg('error', 'Use positive whole numbers only.')];
      const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));
      const nn = toks.map((t) => BigInt(t));
      return [stats(['GCD', nn.reduce(gcd).toString()], ['LCM', nn.reduce((a, b) => (a * b) / gcd(a, b)).toString()])];
    },
    checks: [
      { includes: ['GCD: 6', 'LCM: 36'] },
      { values: { n: '4 6 10' }, includes: ['GCD: 2', 'LCM: 60'] },
      { values: { n: '0 5' }, includes: ['positive whole numbers'] },
    ],
    related: ['prime-factorization-tool', 'factorial-calculator'],
  }),
  DATA({
    slug: 'prime-factorization-tool',
    name: 'Prime Factorization Tool',
    title: 'Prime Factorization: Prime Factors and Divisor Count of a Number',
    desc: 'Break a whole number into its prime factors, check whether it is prime and count its divisors. Free, private and instant.',
    lead: 'Enter a whole number to see its prime factors.',
    about:
      'Every whole number above 1 is either prime or can be written as a product of primes in exactly one way. The tool divides out the primes in turn and shows the result with powers, so 360 is 2 cubed times 3 squared times 5. It also says whether the number is prime and counts its divisors, found by adding one to each power and multiplying. It works for numbers up to one trillion.',
    steps: ['Enter a whole number from 2 to one trillion.', 'Read the prime factors.', 'Note whether it is prime and how many divisors it has.'],
    faq: [
      ['What is a prime number?', 'A whole number above 1 whose only divisors are 1 and itself, such as 2, 3, 5, 7 and 11. Two is the only even prime.'],
      [
        'How are the divisors counted?',
        'Add one to each power in the factorisation and multiply the results. For 360 that is 4 times 3 times 2, which is 24 divisors.',
      ],
      [
        'Why is the limit one trillion?',
        'The tool tries divisors up to the square root of the number, which is about a million steps at the limit, fast enough for a web page.',
      ],
      [
        'Why is the factorisation unique?',
        'It is the fundamental theorem of arithmetic: apart from order, every whole number above 1 has exactly one set of prime factors.',
      ],
    ],
    fields: [f.num('n', 'Whole number', 360, { min: 2, max: 1000000000000, step: 1 })],
    run: (v) => {
      let n = num(v.n);
      if (!Number.isInteger(n) || n < 2 || n > 1e12) return [msg('error', 'Enter a whole number from 2 to 1,000,000,000,000.')];
      const orig = n;
      const fs: [number, number][] = [];
      for (let p = 2; p * p <= n; p += p === 2 ? 1 : 2) {
        let e = 0;
        while (n % p === 0) {
          n /= p;
          e++;
        }
        if (e) fs.push([p, e]);
      }
      if (n > 1) fs.push([n, 1]);
      const divisors = fs.reduce((a, [, e]) => a * (e + 1), 1);
      return [
        stats(
          ['Prime', fs.length === 1 && fs[0][1] === 1 ? 'Yes' : 'No'],
          ['Prime factors', fs.map(([p, e]) => (e > 1 ? `${p}^${e}` : String(p))).join(' × ')],
          ['Number of divisors', String(divisors)],
          ['Number', orig.toLocaleString('en-US')],
        ),
      ];
    },
    checks: [
      { includes: ['Prime: No', 'Prime factors: 2^3 × 3^2 × 5', 'Number of divisors: 24'] },
      { values: { n: '97' }, includes: ['Prime: Yes', 'Number of divisors: 2'] },
      { values: { n: '91' }, includes: ['Prime factors: 7 × 13'] },
      { values: { n: '1' }, includes: ['from 2'] },
    ],
    related: ['gcd-lcm-finder', 'factorial-calculator'],
  }),
];

export const SECURITY_M = [
  SECURITY({
    slug: 'shannon-entropy-calculator',
    name: 'Shannon Entropy Calculator',
    title: 'Shannon Entropy Calculator: How Random Is a Text?',
    desc: 'Measure the Shannon entropy of a text in bits per character, from how often each character appears. Free, private and instant.',
    lead: 'Paste a text to see how much information each of its characters carries.',
    about:
      'Shannon entropy measures how unpredictable the characters of a text are. If every character is the same, the entropy is zero, because nothing is a surprise. If many different characters are equally likely, it is high. The value is in bits per character, from the share of each character in the text. It is used to judge randomness, to spot encrypted or compressed data, and to compare how varied two strings are.',
    steps: ['Paste your text.', 'Read the entropy in bits per character.', 'Compare it with the maximum for the number of different characters.'],
    faq: [
      ['What does an entropy of 0 mean?', 'Every character is the same, so the text holds no surprise at all. A string such as aaaa has entropy zero.'],
      [
        'Does high entropy mean a strong password?',
        'Not by itself. The measure looks only at character counts in this one string, and a pattern such as abcd has a high score yet is easy to guess.',
      ],
      [
        'What is the maximum entropy?',
        'The base 2 logarithm of the number of distinct characters. Four different characters used equally give 2 bits, and eight give 3.',
      ],
      [
        'Why is it useful for files?',
        'Compressed and encrypted data looks random, with entropy near 8 bits per byte, while plain text sits near 4 to 5, so entropy can hint at what a file holds.',
      ],
    ],
    fields: [f.area('t', 'Text', 'abab', { rows: 4 })],
    run: (v) => {
      const ch = [...v.t];
      if (!ch.length) return [msg('info', 'Paste some text.')];
      const c = new Map<string, number>();
      for (const x of ch) c.set(x, (c.get(x) ?? 0) + 1);
      const h = [...c.values()].reduce((a, n) => a - (n / ch.length) * Math.log2(n / ch.length), 0);
      return [
        stats(
          ['Entropy per character', `${r4(Math.abs(h))} bits`],
          ['Total information', `${r4(Math.abs(h) * ch.length)} bits`],
          ['Distinct characters', String(c.size)],
          ['Maximum for this many characters', `${r4(Math.log2(c.size))} bits`],
        ),
      ];
    },
    checks: [
      { includes: ['Entropy per character: 1 bits', 'Total information: 4 bits', 'Distinct characters: 2'] },
      { values: { t: 'abcd' }, includes: ['Entropy per character: 2 bits'] },
      { values: { t: 'aaaa' }, includes: ['Entropy per character: 0 bits'] },
    ],
    related: ['combination-counter', 'password-entropy-calculator'],
  }),
];

const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const SIGNS: [number, string][] = [
  [120, 'Aquarius'],
  [219, 'Pisces'],
  [321, 'Aries'],
  [420, 'Taurus'],
  [521, 'Gemini'],
  [621, 'Cancer'],
  [723, 'Leo'],
  [823, 'Virgo'],
  [923, 'Libra'],
  [1023, 'Scorpio'],
  [1122, 'Sagittarius'],
  [1222, 'Capricorn'],
];

export const TIME_M = [
  TIME({
    slug: 'chinese-zodiac-finder',
    name: 'Chinese Zodiac Finder',
    title: 'Chinese Zodiac Finder: Which Animal Year Is It?',
    desc: 'Find the Chinese zodiac animal for any year, with the recent years of the same animal. Free, private and instant.',
    lead: 'Enter a year to find its Chinese zodiac animal.',
    about:
      'The Chinese zodiac assigns an animal to each year in a cycle of twelve: rat, ox, tiger, rabbit, dragon, snake, horse, goat, monkey, rooster, dog and pig. The tool finds the animal by counting from the year 4, the start of a cycle in the usual reckoning, and lists the other years of the same animal. The zodiac year really begins at the Lunar New Year, in late January or February, so a birthday in early January or February may belong to the year before.',
    steps: ['Enter a year.', 'Read the animal.', 'Check the Lunar New Year date if the birth was in January or February.'],
    faq: [
      [
        'When does the zodiac year begin?',
        'On the Lunar New Year, which falls between 21 January and 20 February. A person born before it takes the animal of the previous year.',
      ],
      ['How often does an animal return?', 'Every twelve years, so the years of the horse include 2026, 2014 and 2002, and the next after 2026 is 2038.'],
      [
        'Is the zodiac the same in every Asian culture?',
        'Many cultures share the twelve animals, though a few change one, such as the cat in place of the rabbit in Vietnam, so check local custom.',
      ],
      ['Is this astrology advice?', 'No. It is a calendar lookup for interest and conversation. The tool makes no claims about character or fortune.'],
    ],
    fields: [f.num('y', 'Year', 2026, { min: 1, max: 9999, step: 1 })],
    run: (v) => {
      const y = num(v.y);
      if (!Number.isInteger(y) || y < 1 || y > 9999) return [msg('error', 'Enter a year from 1 to 9999.')];
      const k = (((y - 4) % 12) + 12) % 12;
      return [
        stats(
          ['Animal', ANIMALS[k]],
          [
            'Nearby years of this animal',
            [-24, -12, 12, 24]
              .map((d) => y + d)
              .filter((x) => x >= 1)
              .join(', '),
          ],
        ),
      ];
    },
    checks: [
      { includes: ['Animal: Horse', 'Nearby years of this animal: 2002, 2014, 2038, 2050'] },
      { values: { y: '2000' }, includes: ['Animal: Dragon'] },
      { values: { y: '1996' }, includes: ['Animal: Rat'] },
    ],
    related: ['weekday-finder', 'leap-year-checker'],
  }),
  TIME({
    slug: 'western-zodiac-finder',
    name: 'Western Zodiac Sign Finder',
    title: 'Western Zodiac Sign Finder: Which Sign Is a Birth Date?',
    desc: 'Find the Western zodiac sign for a month and day, such as Sagittarius for 7 December. Free, private and instant.',
    lead: 'Choose a month and day to see the zodiac sign for that date.',
    about:
      'The twelve signs of the Western zodiac each cover about a month of the year, starting with Aries on 21 March. The tool places the month and day in its sign using the usual tropical dates. The exact day a sign changes can move by a day from year to year, so a birthday on the edge of two signs may be counted either way depending on the source. This is a calendar lookup for fun, with no claims about character.',
    steps: ['Choose the month.', 'Enter the day.', 'Read the sign.'],
    faq: [
      [
        'Why do sources disagree on the edge dates?',
        'The Sun enters each sign at a slightly different moment every year, so the change can fall on either of two days. The dates here are the common ones.',
      ],
      ['Does it depend on the year?', 'Not for this lookup. The same month and day give the same sign in this tool, whatever the year of birth.'],
      [
        'Which signs are in each element?',
        'Fire signs are Aries, Leo and Sagittarius, earth signs Taurus, Virgo and Capricorn, air signs Gemini, Libra and Aquarius, and water signs Cancer, Scorpio and Pisces.',
      ],
      [
        'Is astrology scientific?',
        'No. Studies have found no ability of signs to predict personality or events. The tool is offered for entertainment and conversation only.',
      ],
    ],
    fields: [
      f.select(
        'm',
        'Month',
        '12',
        MONTHS.map((n, i): [string, string] => [String(i + 1), n]),
      ),
      f.num('d', 'Day', 7, { min: 1, max: 31, step: 1 }),
    ],
    run: (v) => {
      const [m, d] = [Number(v.m), num(v.d)];
      const dim = new Date(Date.UTC(2000, m, 0)).getUTCDate();
      if (!Number.isInteger(d) || d < 1 || d > dim) return [msg('error', `${MONTHS[m - 1]} has ${dim} days at most. Enter a day from 1 to ${dim}.`)];
      const md = m * 100 + d;
      const sign = [...SIGNS].reverse().find(([s]) => md >= s)?.[1] ?? 'Capricorn';
      return [stats(['Sign', sign])];
    },
    checks: [
      { includes: ['Sign: Sagittarius'] },
      { values: { m: '3', d: '21' }, includes: ['Sign: Aries'] },
      { values: { m: '3', d: '20' }, includes: ['Sign: Pisces'] },
      { values: { m: '1', d: '10' }, includes: ['Sign: Capricorn'] },
      { values: { m: '2', d: '30' }, includes: ['at most'] },
    ],
    related: ['chinese-zodiac-finder', 'weekday-finder'],
  }),
];

export const DESIGN_M = [
  DESIGN({
    slug: 'css-triangle-generator',
    name: 'CSS Triangle Generator',
    title: 'CSS Triangle Generator: Make a Triangle With Borders',
    desc: 'Generate the CSS for a triangle pointing up, down, left or right, using the border technique, with size and colour. Free and instant.',
    lead: 'Choose a direction, a size and a colour to get the CSS for a triangle.',
    about:
      'A triangle can be drawn in CSS with no image by giving an empty box zero width and height and thick borders. The border on the side the triangle points away from is coloured, and the two borders next to it are made transparent, which cuts the shape into a triangle. It is a lightweight way to draw tooltip arrows, dropdown carets and speech bubble tails. The tool writes the rule for the direction, base and height you choose.',
    steps: ['Choose the direction.', 'Enter the width and height.', 'Copy the CSS onto your element.'],
    faq: [
      [
        'How does the border trick work?',
        'Borders meet at diagonal joins. With zero width and height, three borders form triangles, and making two transparent leaves one visible.',
      ],
      [
        'Can I use it for a tooltip arrow?',
        'Yes. Put it on a pseudo-element placed against the edge of the tooltip, in the same colour as the tooltip background, so it looks joined.',
      ],
      [
        'What do width and height mean here?',
        'The base is the side lying along the edge, and the height is how far the point sticks out. A wider base with a short height gives a flatter triangle.',
      ],
      [
        'Is there a modern alternative?',
        'Yes. The clip-path property can cut a box into a triangle, and an inline SVG can draw one, both of which allow shadows and borders on the shape.',
      ],
    ],
    fields: [
      f.select('dir', 'Points', 'up', [
        ['up', 'Up'],
        ['down', 'Down'],
        ['left', 'Left'],
        ['right', 'Right'],
      ]),
      f.num('w', 'Base (px)', 40, { min: 2, max: 400, step: 2 }),
      f.num('h', 'Height (px)', 30, { min: 1, max: 400, step: 1 }),
      f.color('c', 'Colour', '#ff0000'),
    ],
    run: (v) => {
      const [w, h] = [num(v.w), num(v.h)];
      if (!(w >= 2 && w <= 400) || !(h >= 1 && h <= 400)) return [msg('error', 'Enter a base from 2 to 400 and a height from 1 to 400.')];
      const t = 'transparent';
      const sides: Record<string, string[]> = {
        up: [`border-left: ${w / 2}px solid ${t};`, `border-right: ${w / 2}px solid ${t};`, `border-bottom: ${h}px solid ${v.c};`],
        down: [`border-left: ${w / 2}px solid ${t};`, `border-right: ${w / 2}px solid ${t};`, `border-top: ${h}px solid ${v.c};`],
        left: [`border-top: ${w / 2}px solid ${t};`, `border-bottom: ${w / 2}px solid ${t};`, `border-right: ${h}px solid ${v.c};`],
        right: [`border-top: ${w / 2}px solid ${t};`, `border-bottom: ${w / 2}px solid ${t};`, `border-left: ${h}px solid ${v.c};`],
      };
      return [out(['width: 0;', 'height: 0;', ...sides[v.dir]].join('\n'), 'CSS', 6)];
    },
    checks: [
      { includes: ['width: 0;', 'border-left: 20px solid transparent;', 'border-bottom: 30px solid #ff0000;'] },
      { values: { dir: 'right' }, includes: ['border-left: 30px solid #ff0000;'] },
      { values: { w: '1' }, includes: ['2 to 400'] },
    ],
    related: ['border-radius-generator', 'box-shadow-generator'],
  }),
];

export const BUSINESS_L = [
  BUSINESS({
    slug: 'loan-payment-calculator',
    name: 'Loan Payment Calculator',
    title: 'Loan Payment Calculator: Monthly Payment and Total Interest',
    desc: 'Work out the monthly payment, total paid and total interest on a fixed-rate loan from the amount, rate and term. Free, private and instant.',
    lead: 'Enter the loan amount, the yearly interest rate and the term to see the monthly payment.',
    about:
      'A fixed-rate loan is repaid in equal monthly payments that cover both the interest and part of the balance. The payment depends on the amount borrowed, the monthly rate, which is the yearly rate divided by twelve, and the number of months. A loan of 200,000 at 6 percent over 30 years costs about 1,199.10 a month and 231,676 in interest. Fees, insurance and taxes are not included, so the real cost may be higher.',
    steps: ['Enter the loan amount.', 'Enter the yearly interest rate and the term in years.', 'Read the monthly payment and the total interest.'],
    faq: [
      [
        'How is the payment worked out?',
        'The monthly rate times the loan, divided by one minus the monthly factor raised to the power of minus the number of months. With a zero rate it is simply the loan divided by the months.',
      ],
      [
        'Why is so much of the early payment interest?',
        'Interest is charged on the balance, which is largest at the start, so early payments are mostly interest and later ones mostly principal.',
      ],
      [
        'How can I cut the total interest?',
        'A shorter term or extra payments reduce it a lot. A 15 year loan has a higher payment but far less interest than a 30 year one.',
      ],
      [
        'Is this an offer or a quote?',
        "No. It is an illustration for figures you enter. A lender's real offer depends on your circumstances and may include fees, so check the official figures.",
      ],
    ],
    fields: [
      f.num('p', 'Loan amount ($)', 200000, { min: 1, step: 1000 }),
      f.num('r', 'Yearly interest rate (%)', 6, { min: 0, max: 100, step: 0.1 }),
      f.num('y', 'Term (years)', 30, { min: 0.1, max: 100, step: 1 }),
    ],
    run: (v) => {
      const [p, apr, y] = [num(v.p), num(v.r), num(v.y)];
      if (!(p > 0) || !(apr >= 0) || !(y > 0)) return [msg('error', 'Enter an amount and a term above zero and a rate of zero or more.')];
      const n = Math.round(y * 12);
      const r = apr / 1200;
      const m = r === 0 ? p / n : (p * r) / (1 - (1 + r) ** -n);
      return [stats(['Monthly payment', `$${money(m)}`], ['Total paid', `$${money(m * n)}`], ['Total interest', `$${money(m * n - p)}`])];
    },
    checks: [
      { includes: ['Monthly payment: $1,199.10'] },
      { values: { r: '0', y: '1', p: '1200' }, includes: ['Monthly payment: $100.00', 'Total interest: $0.00'] },
      { values: { p: '0' }, includes: ['above zero'] },
    ],
    related: ['payback-period-calculator', 'late-fee-calculator'],
  }),
  BUSINESS({
    slug: 'price-from-margin-calculator',
    name: 'Price From Margin Calculator',
    title: 'Price From Margin: Set a Selling Price for a Target Profit Margin',
    desc: 'Work out the selling price needed to reach a target gross margin from your cost, with the profit and the markup. Free and instant.',
    lead: 'Enter your cost and the margin you want to see the price to charge.',
    about:
      'Margin is the share of the selling price that is profit, so the price is the cost divided by one minus the margin. To earn a 40 percent margin on an item that costs 60, the price must be 100, which gives a profit of 40. Many people wrongly add 40 percent to the cost, which gives 84 and only a 28.6 percent margin. The tool also shows the markup, the profit as a share of cost, that matches your margin.',
    steps: ['Enter your cost per item.', 'Enter the target margin.', 'Read the price, the profit and the markup.'],
    faq: [
      [
        'What is the difference between margin and markup?',
        'Margin is profit divided by price and markup is profit divided by cost. A 40 percent margin equals a 66.7 percent markup, so the two must not be mixed up.',
      ],
      [
        'Why not just add the margin to the cost?',
        'Because margin is measured against the price, not the cost. Adding 40 percent to cost gives a price whose margin is smaller than 40 percent.',
      ],
      [
        'What if the margin is 100 percent?',
        'No finite price gives a 100 percent margin, because there would be no cost in the price. The margin must be below 100 percent.',
      ],
      [
        'Does the price include tax?',
        'No. It is the price before any sales tax or VAT, which you add on top afterwards, or remove with the tax-inclusive price tool.',
      ],
    ],
    fields: [f.num('c', 'Cost per item ($)', 60, { min: 0, step: 1 }), f.num('m', 'Target margin (%)', 40, { min: 0, max: 99.9, step: 1 })],
    run: (v) => {
      const [c, m] = [num(v.c), num(v.m)];
      if (!(c >= 0) || !(m >= 0 && m < 100)) return [msg('error', 'Enter a cost of zero or more and a margin of at least 0 and below 100 percent.')];
      const price = c / (1 - m / 100);
      return [
        stats(
          ['Selling price', `$${money(price)}`],
          ['Profit per item', `$${money(price - c)}`],
          ['Markup', c > 0 ? `${r4(((price - c) / c) * 100)}%` : 'Not defined with zero cost'],
        ),
      ];
    },
    checks: [
      { includes: ['Selling price: $100.00', 'Profit per item: $40.00', 'Markup: 66.6667%'] },
      { values: { m: '100' }, includes: ['below 100 percent'] },
    ],
    related: ['markup-margin-converter', 'gross-profit-calculator'],
  }),
];

const PAPER: Record<string, [string, number, number]> = {
  a3: ['A3', 297, 420],
  a4: ['A4', 210, 297],
  a5: ['A5', 148, 210],
  a6: ['A6', 105, 148],
  letter: ['US Letter', 215.9, 279.4],
  legal: ['US Legal', 215.9, 355.6],
};

export const FILES_L = [
  FILES({
    slug: 'paper-size-reference',
    name: 'Paper Size Reference',
    title: 'Paper Size Reference: A4, A3, Letter and Legal in mm and Pixels',
    desc: 'Look up the size of a standard paper format in millimetres, inches and pixels at 72 and 96 dpi. Free, private and instant.',
    lead: 'Choose a paper size to see its dimensions in millimetres, inches and pixels.',
    about:
      'Paper sizes follow two main systems. The international A series is built so that each size is half the one before, with A4 measuring 210 by 297 millimetres. North America uses Letter and Legal, which are measured in inches. For screens and design software the size in pixels matters too, and it depends on the resolution, with 72 pixels per inch common in print software and 96 for web pages. The tool gives all three.',
    steps: ['Choose the paper size.', 'Read the sizes in each unit.', 'Use the pixel size when setting up a design.'],
    faq: [
      [
        'Why is A4 the shape it is?',
        'The A series keeps a ratio of the square root of two between the sides, so cutting a sheet in half gives two sheets of the same shape, half the area.',
      ],
      [
        'How do I choose between 72 and 96 dpi?',
        'Print and PDF software usually works at 72 points to the inch, while browsers and many screen tools treat an inch as 96 pixels. Pick the one your software uses.',
      ],
      [
        'What size should I use for printing?',
        'For a sharp print, work at 300 dots per inch, which for A4 is 2480 by 3508 pixels. The 72 and 96 figures are for layout, not for print quality.',
      ],
      [
        'Which countries use Letter?',
        'The United States, Canada and parts of Latin America. Almost everywhere else uses the A series, so check before sending a document abroad.',
      ],
    ],
    fields: [
      f.select(
        's',
        'Paper size',
        'a4',
        Object.entries(PAPER).map(([k, [n, w, h]]): [string, string] => [k, `${n} (${w} x ${h} mm)`]),
      ),
    ],
    run: (v) => {
      const [name, w, h] = PAPER[v.s] ?? PAPER.a4;
      const px = (d: number): string => `${Math.round((w / 25.4) * d)} x ${Math.round((h / 25.4) * d)}`;
      return [
        stats(
          ['Size', name],
          ['Millimetres', `${r4(w)} x ${r4(h)}`],
          ['Inches', `${(w / 25.4).toFixed(2)} x ${(h / 25.4).toFixed(2)}`],
          ['Pixels at 72 dpi', px(72)],
          ['Pixels at 96 dpi', px(96)],
          ['Pixels at 300 dpi', px(300)],
        ),
      ];
    },
    checks: [
      {
        includes: [
          'Millimetres: 210 x 297',
          'Inches: 8.27 x 11.69',
          'Pixels at 72 dpi: 595 x 842',
          'Pixels at 96 dpi: 794 x 1123',
          'Pixels at 300 dpi: 2480 x 3508',
        ],
      },
      { values: { s: 'letter' }, includes: ['Inches: 8.50 x 11.00'] },
    ],
    related: ['resize-dimensions-calculator', 'megapixel-calculator'],
  }),
];

export const SOCIAL_G = [
  SOCIAL({
    slug: 'emoji-counter',
    name: 'Emoji Counter',
    title: 'Emoji Counter: Count and List the Emoji in a Text',
    desc: 'Count the emoji in a post or message, see how many are different and list them. Free, private and instant.',
    lead: 'Paste a text to see how many emoji it contains.',
    about:
      'Emoji add tone to posts and messages, but too many can make a text hard to read, and some platforms count them against a character limit. The tool counts the emoji in what you paste, shows how many different ones there are and lists them. Each pictograph is counted once, so an emoji with a skin tone or a joined sequence of several emoji may be counted as more than one.',
    steps: ['Paste your text.', 'Read the counts.', 'Trim the emoji if the post looks cluttered.'],
    faq: [
      [
        'How many emoji should a post have?',
        'There is no rule. A few well-placed emoji can add warmth, while a long row of them looks noisy and may be read poorly by screen readers, which announce each one.',
      ],
      [
        'Why might a count look too high?',
        'Some emoji are built from several parts, such as a family or a flag, and a skin-tone emoji adds a modifier. The tool counts the visible pictographs, which can include parts.',
      ],
      [
        'Do emoji count as one character on social networks?',
        'Often they count as two, because of how they are encoded, so a post may reach its limit sooner than the visible character count suggests.',
      ],
      ['Is my text stored?', 'No. The count is made in your browser and nothing is sent anywhere, so you can check a draft in private.'],
    ],
    fields: [f.area('t', 'Text', 'Hi 😀😀 ok 🎉', { rows: 4 })],
    run: (v) => {
      const e = v.t.match(/\p{Extended_Pictographic}/gu) ?? [];
      if (!e.length) return [msg('info', 'No emoji were found.')];
      return [
        stats(['Emoji', String(e.length)], ['Unique emoji', String(new Set(e).size)]),
        { kind: 'list', label: 'Emoji found', items: [...new Set(e)], copy: true },
      ];
    },
    checks: [{ includes: ['Emoji: 3', 'Unique emoji: 2'] }, { values: { t: 'plain text' }, includes: ['No emoji were found'] }],
    related: ['post-length-checker', 'hashtag-counter'],
  }),
];
