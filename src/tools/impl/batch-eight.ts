import { f, isOn, msg, stats, text } from '../engine';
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
const GEN = makeTool('generators');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const parseHex = (s: string): number[] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const percentile = (sorted: number[], q: number): number => {
  const r = (q / 100) * (sorted.length - 1);
  const lo = Math.floor(r);
  return sorted[lo] + (r - lo) * ((sorted[lo + 1] ?? sorted[lo]) - sorted[lo]);
};
const lum = (rgb: number[]): number => {
  const [r, g, b] = rgb.map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const TEXT_J = [
  TEXT({
    slug: 'extract-quotes',
    name: 'Quoted Text Extractor',
    title: 'Quoted Text Extractor: Pull Every "Quotation" From a Text',
    desc: 'Extract all the text inside double quotation marks, straight or curly, from an article or transcript. Free, private and instant.',
    lead: 'Paste a text and get the list of everything that appears in quotation marks.',
    about:
      'Journalists, researchers and students often need the direct quotations from a long piece of writing. The tool finds every passage between straight double quotes or curly double quotes and lists them in order of appearance. Single quotes are left out, because apostrophes would be mistaken for them, so quotations written only with single quotes are not found.',
    steps: ['Paste your text.', 'Read the list of quotations.', 'Copy it into your notes.'],
    faq: [
      [
        'Which quotation marks are recognised?',
        'Straight double quotes and the curly pair, which are common in word processors and published articles. Single quotes and guillemets are not read.',
      ],
      [
        'Why are single quotes ignored?',
        "The apostrophe is the same character, so it cannot be told apart from an opening or closing quote in words such as don't and the writer's.",
      ],
      [
        'What about nested quotations?',
        'The tool pairs each opening mark with the next closing one, so a quote inside a quote may be split. Check long or complex passages by eye.',
      ],
      [
        'Are empty quotes listed?',
        'No. A pair of quotation marks with nothing inside is skipped, so stray marks in the text do not add blank entries to the list.',
      ],
    ],
    fields: [f.area('t', 'Text', 'He said "hello" and she said "see you soon" twice.', { rows: 5 })],
    run: (v) => {
      const items = [...v.t.matchAll(/"([^"]+)"|“([^”]+)”/g)].map((m) => (m[1] ?? m[2]).trim()).filter(Boolean);
      return items.length
        ? [stats(['Quotes', String(items.length)]), { kind: 'list', label: 'Quotations', items, copy: true }]
        : [msg('info', 'No text in double quotation marks was found.')];
    },
    checks: [
      { includes: ['Quotes: 2', 'hello', 'see you soon'] },
      { values: { t: 'none here' }, includes: ['No text in double'] },
      { values: { t: '“curly” and "plain"' }, includes: ['Quotes: 2'] },
    ],
    related: ['extract-hashtags', 'extract-urls'],
  }),
  TEXT({
    slug: 'word-goal-tracker',
    name: 'Word Count Goal Tracker',
    title: 'Word Count Goal Tracker: How Far Are You From Your Target?',
    desc: 'Count the words you have written and see the progress, words left and percentage towards a target such as an essay length. Free and private.',
    lead: 'Paste your draft, set your target, and see how many words remain.',
    about:
      'Essays, articles and novels all have a target length. The tool counts the words in your draft and compares them with the number you aim for, showing the words left, the share complete and, once you pass the target, how far over you are. Nothing is saved or sent anywhere, so a private draft stays on your device while you work.',
    steps: ['Paste your draft.', 'Enter your target word count.', 'Read the progress.'],
    faq: [
      [
        'How does it count words?',
        'Words are runs of letters, digits and apostrophes separated by spaces or punctuation, so a hyphenated word counts as two, which is how most word processors count.',
      ],
      ['Is my draft saved?', 'No. The count is made in your browser as you type, and nothing is stored or sent, so you can paste private writing safely.'],
      ['What if I go over the target?', 'The tool shows how many words over you are and the percentage above one hundred, so you know how much to cut.'],
      [
        'Does it include titles and references?',
        'It counts everything you paste. Remove the title, headings and bibliography first if your target applies to the body text only.',
      ],
    ],
    fields: [f.area('t', 'Draft', 'one two three four five', { rows: 6 }), f.num('goal', 'Target (words)', 500, { min: 1, step: 10 })],
    run: (v) => {
      const w = (v.t.match(/[\p{L}\p{N}']+/gu) ?? []).length;
      const g = Math.floor(num(v.goal));
      if (!(g >= 1)) return [msg('error', 'Enter a target of at least one word.')];
      return [
        stats(
          ['Words written', String(w)],
          ['Target', String(g)],
          [w > g ? 'Over the target by' : 'Words to go', String(Math.abs(g - w))],
          ['Progress', `${((w / g) * 100).toFixed(1)}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Words written: 5', 'Words to go: 495', 'Progress: 1.0%'] },
      { values: { goal: '4' }, includes: ['Over the target by: 1', 'Progress: 125.0%'] },
    ],
    related: ['word-counter', 'speaking-time-calculator'],
  }),
  TEXT({
    slug: 'sentence-length-analyzer',
    name: 'Sentence Length Analyzer',
    title: 'Sentence Length Analyzer: Words per Sentence in Your Writing',
    desc: 'Measure the length of each sentence in words and see the longest, shortest and average, to spot sentences that are hard to read. Free and private.',
    lead: 'Paste your writing and see how long each sentence is.',
    about:
      'Long sentences are harder to follow, and a string of sentences of the same length reads as monotonous. The tool splits your text at full stops, question marks and exclamation marks, counts the words in each sentence and shows the longest, shortest and average. Aim for an average of around fifteen to twenty words, with some variety in between.',
    steps: ['Paste your text.', 'Read the statistics and the table.', 'Split or shorten the longest sentences.'],
    faq: [
      [
        'What is a good average length?',
        'Fifteen to twenty words suits most general writing. Legal and academic text runs longer, while writing for children or for a screen is shorter.',
      ],
      [
        'Why does variety matter?',
        'Mixing short and long sentences gives writing rhythm. A page of sentences all the same length feels flat, even when each one is clear.',
      ],
      [
        'How are sentences found?',
        'At a full stop, question mark or exclamation mark. Abbreviations such as Dr. can be mistaken for the end of a sentence, so check the table.',
      ],
      ['What counts as too long?', 'Over about 30 words is usually hard to take in at once. Look for a place to split it at a conjunction or a semicolon.'],
    ],
    fields: [f.area('t', 'Text', 'Short one. This sentence has a few more words in it. Tiny.', { rows: 6 })],
    run: (v) => {
      const s = (v.t.match(/[^.!?]+[.!?]*/g) ?? []).map((x) => x.trim()).filter((x) => /[\p{L}\p{N}]/u.test(x));
      if (!s.length) return [msg('info', 'Paste some text.')];
      const counts = s.map((x) => (x.match(/[\p{L}\p{N}']+/gu) ?? []).length);
      return [
        stats(
          ['Sentences', String(s.length)],
          ['Longest', `${Math.max(...counts)} words`],
          ['Shortest', `${Math.min(...counts)} words`],
          ['Average', `${(counts.reduce((a, b) => a + b, 0) / s.length).toFixed(1)} words`],
        ),
        { kind: 'table', head: ['Sentence', 'Words'], rows: s.map((x, i) => [x, String(counts[i])]) },
      ];
    },
    checks: [{ includes: ['Sentences: 3', 'Longest: 9 words', 'Shortest: 1 words', 'Average: 4.0 words', 'Short one.\t2'] }],
    related: ['readability-score', 'word-counter'],
  }),
  TEXT({
    slug: 'list-zipper',
    name: 'List Zipper',
    title: 'List Zipper: Combine Two Lists Line by Line',
    desc: 'Join two lists side by side, line by line, with a separator you choose, such as names and emails or keys and values. Free, private and instant.',
    lead: 'Paste two lists and get one list that pairs them up, line for line.',
    about:
      'The first line of the first list is joined to the first line of the second, the second to the second and so on, with the separator you pick between them. It is a quick way to combine a column of names with a column of emails, or keys with values, without a spreadsheet. If one list is shorter, the missing items are left empty so nothing is lost.',
    steps: ['Paste the first list.', 'Paste the second list.', 'Choose the separator and copy the result.'],
    faq: [
      [
        'What happens if the lists are different lengths?',
        'The shorter list is padded with empty items, so every line of the longer one still appears, followed by the separator and nothing.',
      ],
      [
        'Which separators can I use?',
        'A comma, a tab, a colon, a space or an equals sign. A tab pastes neatly into a spreadsheet, and an equals sign makes key and value lines.',
      ],
      [
        'Are blank lines kept?',
        'Yes. Line positions matter, so a blank line in one list stays blank and pairs with the item in the same position of the other.',
      ],
      ['How do I split a joined list again?', 'Use the split text tool with the same separator to turn the pairs back into separate items, one per line.'],
    ],
    fields: [
      f.area('a', 'First list', 'a\nb\nc', { rows: 4 }),
      f.area('b', 'Second list', '1\n2\n3', { rows: 4 }),
      f.select('sep', 'Separator', ',', [
        [',', 'Comma'],
        ['\t', 'Tab'],
        [':', 'Colon'],
        [' ', 'Space'],
        ['=', 'Equals sign'],
      ]),
    ],
    run: (v) => {
      const [a, b] = [v.a.split(/\r?\n/), v.b.split(/\r?\n/)];
      const n = Math.max(a.length, b.length);
      return [out(Array.from({ length: n }, (_x, i) => `${a[i] ?? ''}${v.sep}${b[i] ?? ''}`).join('\n'), 'Combined list')];
    },
    checks: [{ includes: ['a,1\nb,2\nc,3'] }, { values: { a: 'x\ny', b: '1', sep: '=' }, includes: ['x=1\ny='] }],
    related: ['list-compare', 'split-text'],
  }),
  TEXT({
    slug: 'remove-punctuation',
    name: 'Remove Punctuation',
    title: 'Remove Punctuation From Text: Keep Only Words and Numbers',
    desc: 'Strip punctuation and symbols from a text, keeping letters, digits and spaces, with an option to keep apostrophes and hyphens. Free and private.',
    lead: 'Clean a text of commas, full stops, quotes and symbols in one step.',
    about:
      "Punctuation gets in the way when you prepare text for word counts, search indexing, lyrics matching or machine learning. The tool removes everything that is not a letter, a digit or a space, in any language, and can keep apostrophes and hyphens so that words such as it's and well-known stay whole. Line breaks are kept so the layout of your text survives.",
    steps: ['Paste your text.', 'Choose whether to keep apostrophes and hyphens.', 'Copy the cleaned text.'],
    faq: [
      [
        'Does it work with other languages?',
        'Yes. Letters and digits from any script are kept, including accented letters, Cyrillic and Chinese, and only punctuation and symbols are removed.',
      ],
      [
        'Why keep apostrophes?',
        "Removing them turns it's into its and don't into dont, which changes the words. Keeping them preserves contractions and possessives.",
      ],
      [
        'Are line breaks kept?',
        'Yes. Only characters that are not letters, digits or white space are removed, so paragraphs and lists keep their line structure.',
      ],
      ['Does it remove emoji?', 'Yes. Emoji and other symbols are not letters or digits, so they are removed along with the punctuation.'],
    ],
    fields: [f.area('t', 'Text', "Hello, world! It's 5 o'clock.", { rows: 4 }), f.check('keep', 'Keep apostrophes and hyphens', true)],
    run: (v) => [out(v.t.replace(isOn(v.keep) ? /[^\p{L}\p{N}\s'’-]/gu : /[^\p{L}\p{N}\s]/gu, ''), 'Cleaned text', 4)],
    checks: [{ includes: ["Hello world It's 5 o'clock"] }, { values: { keep: 'false' }, includes: ['Hello world Its 5 oclock'] }],
    related: ['text-cleaner', 'strip-html-tags'],
  }),
  TEXT({
    slug: 'leetspeak-converter',
    name: 'Leetspeak Converter',
    title: 'Leetspeak Converter: Write Text in 1337 5p34k',
    desc: 'Convert text to leetspeak by swapping letters for look-alike numbers, in a basic or extended style. Free, private and instant.',
    lead: 'Turn ordinary text into leetspeak, the numbers-for-letters style of early internet culture.',
    about:
      'Leetspeak, or leet, replaces letters with numbers and symbols that look similar, such as 3 for e and 4 for a. The basic style swaps six common letters, while the extended style adds a few more. It is used for fun, usernames and games, and it makes a weak password pattern, because crackers try these swaps first, so do not rely on it for security.',
    steps: ['Choose the style.', 'Type your text.', 'Copy the leetspeak.'],
    faq: [
      [
        'Which letters are swapped?',
        'In the basic style a, e, i, o, s and t become 4, 3, 1, 0, 5 and 7. The extended style also swaps l, b and g with 1, 8 and 9.',
      ],
      [
        'Does leetspeak make a password strong?',
        'No. Password crackers try these substitutions automatically, so p4ssw0rd is hardly safer than password. Length and randomness matter far more.',
      ],
      [
        'Can I convert it back?',
        'Not reliably, because one number can stand for more than one letter, such as 1 for i or l. Context usually tells a reader which was meant.',
      ],
      [
        'Where does it come from?',
        'It began among hackers and bulletin board users in the 1980s, partly to get past word filters, and later spread through online games.',
      ],
    ],
    fields: [
      f.area('t', 'Text', 'Elite hacker', { rows: 3 }),
      f.select('style', 'Style', 'basic', [
        ['basic', 'Basic'],
        ['extended', 'Extended'],
      ]),
    ],
    run: (v) => {
      const map: Record<string, string> = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7', ...(v.style === 'extended' ? { l: '1', b: '8', g: '9' } : {}) };
      return [out([...v.t].map((c) => map[c.toLowerCase()] ?? c).join(''), 'Leetspeak', 3)];
    },
    checks: [{ includes: ['3l173 h4ck3r'] }, { values: { style: 'extended' }, includes: ['31173 h4ck3r'] }],
    related: ['fancy-text-generator', 'upside-down-text'],
  }),
];

export const DEVELOPER_H = [
  DEV({
    slug: 'json-to-query-string',
    name: 'JSON to Query String Converter',
    title: 'JSON to Query String: Turn an Object Into URL Parameters',
    desc: 'Convert a flat JSON object into an encoded URL query string, repeating the key for arrays. Free, private and instant.',
    lead: 'Paste a JSON object and get the query string for a URL.',
    about:
      'Each key and value of a flat JSON object is percent-encoded and joined with an equals sign, and the pairs are joined with ampersands. Arrays repeat the key for every item, as many servers expect. Nested objects are not supported, because there is no single standard for them, and the tool tells you which key to flatten first.',
    steps: ['Paste a flat JSON object.', 'Read the query string.', 'Add it to your address after a question mark.'],
    faq: [
      [
        'How are arrays written?',
        'The key is repeated for each item, so tags set to a and b gives tags=a&tags=b. Some frameworks use brackets instead, which this tool does not write.',
      ],
      [
        'Why are nested objects rejected?',
        'Servers disagree on how to write them, using brackets, dots or JSON text. Flatten the object to the form your server expects first.',
      ],
      [
        'How are numbers and booleans written?',
        'As plain text, so 2 becomes 2 and true becomes true. Null values are written as an empty value after the equals sign.',
      ],
      [
        'Does it add the question mark?',
        'No. It gives only the parameters, so you can add them to any address, with a question mark or an ampersand as needed.',
      ],
    ],
    fields: [f.area('j', 'JSON object', '{"q":"hello world","page":2,"tags":["a","b"]}', { rows: 5, mono: true })],
    run: (v) => {
      let d: unknown;
      try {
        d = JSON.parse(v.j);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      if (!d || typeof d !== 'object' || Array.isArray(d)) return [msg('error', 'The input must be a JSON object, such as {"a":1}.')];
      const parts: string[] = [];
      for (const [k, val] of Object.entries(d)) {
        for (const x of Array.isArray(val) ? val : [val]) {
          if (x && typeof x === 'object') return [msg('error', `The value of "${k}" is nested. Flatten it before converting.`)];
          parts.push(`${encodeURIComponent(k)}=${x === null ? '' : encodeURIComponent(String(x))}`);
        }
      }
      return [out(parts.join('&'), 'Query string', 3)];
    },
    checks: [
      { includes: ['q=hello%20world&page=2&tags=a&tags=b'] },
      { values: { j: '{"a":{"b":1}}' }, includes: ['"a" is nested'] },
      { values: { j: '[1]' }, includes: ['must be a JSON object'] },
    ],
    related: ['query-string-builder', 'query-string-parser'],
  }),
  DEV({
    slug: 'semver-bump',
    name: 'Semantic Version Bump Calculator',
    title: 'Semantic Version Bump: Next Major, Minor and Patch Version',
    desc: 'Enter a version such as 1.4.2 and see the next major, minor and patch versions, with a note on when to use each. Free, private and instant.',
    lead: 'Type the current version and see what the next release number should be.',
    about:
      'Semantic versioning has three numbers. Raise the major number for changes that break existing users, the minor number for new features that stay compatible, and the patch number for bug fixes. Raising a number resets those to its right to zero, so 1.4.2 becomes 2.0.0 for a breaking release, 1.5.0 for a feature and 1.4.3 for a fix.',
    steps: ['Enter the current version.', 'Read the three possible next versions.', 'Pick the one that matches your change.'],
    faq: [
      [
        'When do I bump the major number?',
        'When you make a change that can break code that depends on yours, such as removing a function or changing what it returns.',
      ],
      [
        'When do I bump the minor number?',
        'When you add something new in a way that does not break anything, such as a new function or option. Existing users can upgrade safely.',
      ],
      [
        'Why do lower numbers reset to zero?',
        'Because a new major or minor release starts a fresh line of changes. After 1.4.2, the next feature is 1.5.0, not 1.5.2.',
      ],
      [
        'What about versions below 1.0.0?',
        'Versions that start with 0 are for early development, where anything may change. Many projects move to 1.0.0 once the public interface is stable.',
      ],
    ],
    fields: [f.text('v', 'Current version', '1.4.2')],
    run: (v) => {
      const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v.v.trim());
      if (!m) return [msg('error', 'Write the version as major.minor.patch, for example 1.4.2.')];
      const [a, b, c] = m.slice(1).map(Number);
      return [
        {
          kind: 'table',
          head: ['Change', 'Next version'],
          rows: [
            ['Breaking change (major)', `${a + 1}.0.0`],
            ['New feature (minor)', `${a}.${b + 1}.0`],
            ['Bug fix (patch)', `${a}.${b}.${c + 1}`],
          ],
        },
      ];
    },
    checks: [
      { includes: ['Breaking change (major)\t2.0.0', 'New feature (minor)\t1.5.0', 'Bug fix (patch)\t1.4.3'] },
      { values: { v: '1.4' }, includes: ['major.minor.patch'] },
    ],
    related: ['semver-compare', 'gitignore-generator'],
  }),
  DEV({
    slug: 'css-absolute-units',
    name: 'CSS Absolute Units Converter',
    title: 'CSS Absolute Units Converter: px, pt, pc, mm, cm and Inches',
    desc: 'Convert between the absolute CSS units pixels, points, picas, millimetres, centimetres and inches, using 96 pixels to the inch. Free and instant.',
    lead: 'Enter a length in one unit and see it in all the others.',
    about:
      'CSS defines its absolute units from the inch: one inch is 96 pixels, 72 points, 6 picas, 25.4 millimetres or 2.54 centimetres. A CSS pixel is therefore 0.2646 millimetres, and a point, as used in print, is 1.333 pixels. The tool converts through inches, which is useful when turning a print design into a web layout or setting up a print stylesheet.',
    steps: ['Enter a number.', 'Choose the unit it is in.', 'Read the other units.'],
    faq: [
      [
        'How many pixels are in an inch?',
        'Ninety-six, by the CSS definition. On a real screen the physical size varies with the pixel density, so a CSS inch is not always an inch on the glass.',
      ],
      ['What is a point?', 'A print unit equal to 1/72 of an inch. Font sizes in word processors are in points, and 12 points equals 16 CSS pixels.'],
      ['What is a pica?', 'Another print unit, 12 points or 1/6 of an inch. Pica is used in newspaper and magazine layout, and 1 pica equals 16 CSS pixels.'],
      [
        'Should I use these units for screens?',
        "Mostly not. Relative units such as rem and percentages adapt to the reader's settings. Use absolute units mainly in print stylesheets.",
      ],
    ],
    fields: [
      f.num('x', 'Length', 16, { step: 0.1 }),
      f.select('u', 'Unit', 'px', [
        ['px', 'Pixels (px)'],
        ['pt', 'Points (pt)'],
        ['pc', 'Picas (pc)'],
        ['mm', 'Millimetres (mm)'],
        ['cm', 'Centimetres (cm)'],
        ['in', 'Inches (in)'],
      ]),
    ],
    run: (v) => {
      const x = num(v.x);
      if (!Number.isFinite(x)) return [msg('error', 'Enter a number.')];
      const per: Record<string, number> = { px: 96, pt: 72, pc: 6, mm: 25.4, cm: 2.54, in: 1 };
      const inches = x / per[v.u];
      return [{ kind: 'table', head: ['Unit', 'Value'], rows: Object.keys(per).map((u) => [u, r4(inches * per[u])]) }];
    },
    checks: [{ includes: ['pt\t12', 'pc\t1', 'mm\t4.2333', 'cm\t0.4233', 'in\t0.1667'] }, { values: { x: '1', u: 'in' }, includes: ['px\t96', 'mm\t25.4'] }],
    related: ['px-to-rem', 'aspect-ratio-calculator'],
  }),
  DEV({
    slug: 'json-schema-generator',
    name: 'JSON Schema Generator',
    title: 'JSON Schema Generator: Draft a Schema From a Sample',
    desc: 'Generate a JSON Schema from a sample JSON document, with types and required fields, as a starting point. Free, private and instant.',
    lead: 'Paste a sample and get a draft JSON Schema that describes it.',
    about:
      'A JSON Schema describes the shape of data so it can be validated. From one sample the tool writes the type of each value, whole numbers as integer, other numbers as number, and lists every key of an object as required. Arrays are described by their first item. A single sample cannot tell which fields are optional, so edit the result to match your real rules.',
    steps: ['Paste a sample JSON document.', 'Read the generated schema.', 'Edit it to match your rules and copy it.'],
    faq: [
      [
        'Is the schema complete?',
        'It is a draft. It cannot know which fields are optional, what the allowed ranges are or which strings follow a pattern, so add those by hand.',
      ],
      [
        'How are arrays handled?',
        'The first item sets the type of every item. An array with mixed item types needs a hand-written schema, such as one using oneOf.',
      ],
      [
        'Which draft of JSON Schema is used?',
        'The 2020-12 draft, named in the schema keyword at the top. Most validators support it, and older ones can use the same basic keywords.',
      ],
      [
        'Why is every key required?',
        'A sample shows only what was present. Marking every key as required is the safe starting point, and you can remove any that may be missing.',
      ],
    ],
    fields: [f.area('j', 'Sample JSON', '{"name":"Ana","age":30}', { rows: 6, mono: true })],
    run: (v) => {
      let d: unknown;
      try {
        d = JSON.parse(v.j);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const sch = (x: unknown): Record<string, unknown> => {
        if (x === null) return { type: 'null' };
        if (Array.isArray(x)) return x.length ? { type: 'array', items: sch(x[0]) } : { type: 'array' };
        if (typeof x === 'object') {
          const o = x as Record<string, unknown>;
          return { type: 'object', properties: Object.fromEntries(Object.keys(o).map((k) => [k, sch(o[k])])), required: Object.keys(o) };
        }
        return { type: typeof x === 'number' ? (Number.isInteger(x) ? 'integer' : 'number') : typeof x };
      };
      return [out(JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...sch(d) }, null, 2), 'JSON Schema', 14)];
    },
    checks: [
      { includes: ['"$schema": "https://json-schema.org/draft/2020-12/schema"', '"type": "integer"', '"required": [\n    "name",\n    "age"\n  ]'] },
      { values: { j: '[1.5]' }, includes: ['"type": "number"'] },
    ],
    related: ['json-to-typescript', 'json-formatter'],
  }),
];

export const DATA_G = [
  DATA({
    slug: 'csv-column-sorter',
    name: 'CSV Sorter by Column',
    title: 'CSV Sorter: Sort Rows by a Column, Text or Numbers',
    desc: 'Sort the rows of CSV or delimited data by any column, as text or as numbers, ascending or descending, keeping the header. Free and private.',
    lead: 'Paste rows, choose the column, and get them back sorted.',
    about:
      'Choose the column number, counting from one, and whether to sort as numbers or as text. Numeric sorting puts 9 before 10, which a text sort does not. The header row can be kept at the top, and the sort is stable, so rows with equal values stay in their original order. Cells are split on the separator with no quote handling, so it suits simple data.',
    steps: ['Paste your rows.', 'Choose the column, type and order.', 'Copy the sorted rows.'],
    faq: [
      [
        'Why sort as numbers?',
        'As text, 10 comes before 9 because the character 1 sorts before 9. Numeric sorting compares the values, so 9 comes before 10, as you expect.',
      ],
      [
        'What happens to non-numeric cells in a numeric sort?',
        'They are treated as zero. Check that the column holds only numbers, or sort it as text instead.',
      ],
      ['Is the sort stable?', 'Yes. Rows with equal values in the chosen column stay in the order they had, so you can sort by one column and then another.'],
      [
        'Does it handle quoted cells?',
        'No. A comma inside quotes would split a cell. For data with quoted commas use a spreadsheet, or choose a separator that does not occur in the cells.',
      ],
    ],
    fields: [
      f.area('t', 'Rows', 'name,age\nAna,30\nBen,25\nCy,41', { rows: 6, mono: true }),
      f.num('col', 'Column number', 2, { min: 1, max: 100, step: 1 }),
      f.select('type', 'Sort as', 'num', [
        ['num', 'Numbers'],
        ['text', 'Text'],
      ]),
      f.select('dir', 'Order', 'asc', [
        ['asc', 'Ascending'],
        ['desc', 'Descending'],
      ]),
      f.check('header', 'First row is a header', true),
      f.select('sep', 'Separator', ',', [
        [',', 'Comma'],
        [';', 'Semicolon'],
        ['\t', 'Tab'],
        ['|', 'Pipe'],
      ]),
    ],
    run: (v) => {
      const lines = v.t.split(/\r?\n/).filter((l) => l.trim() !== '');
      if (!lines.length) return [msg('info', 'Paste some rows.')];
      const head = isOn(v.header) ? [lines[0]] : [];
      const c = Math.max(1, Math.floor(num(v.col)) || 1) - 1;
      const key = (l: string): string => (l.split(v.sep)[c] ?? '').trim();
      const sign = v.dir === 'desc' ? -1 : 1;
      const rows = lines
        .slice(head.length)
        .map((l, i) => ({ l, i }))
        .sort((a, b) => {
          const d = v.type === 'num' ? (Number(key(a.l)) || 0) - (Number(key(b.l)) || 0) : key(a.l).localeCompare(key(b.l));
          return d ? sign * d : a.i - b.i;
        });
      return [out([...head, ...rows.map((r) => r.l)].join('\n'), 'Sorted rows')];
    },
    checks: [
      { includes: ['name,age\nBen,25\nAna,30\nCy,41'] },
      { values: { dir: 'desc' }, includes: ['name,age\nCy,41\nAna,30\nBen,25'] },
      { values: { col: '1', type: 'text' }, includes: ['name,age\nAna,30\nBen,25\nCy,41'] },
    ],
    related: ['sort-lines', 'column-extractor'],
  }),
  DATA({
    slug: 'outlier-detector',
    name: 'Outlier Detector',
    title: 'Outlier Detector: Find Unusual Values With the IQR Rule',
    desc: 'Find outliers in a list of numbers with the interquartile range rule, showing the quartiles and the fences. Free, private and instant.',
    lead: 'Paste your numbers and see which ones sit far from the rest.',
    about:
      'The interquartile range rule marks a value as an outlier when it lies more than one and a half times the interquartile range below the first quartile or above the third. The tool sorts your data, finds the quartiles by linear interpolation, works out the lower and upper fences and lists the values outside them. Whether an outlier is an error or a true result needs your judgement.',
    steps: ['Paste your numbers.', 'Read the quartiles and fences.', 'Check any outliers listed.'],
    faq: [
      [
        'What is the interquartile range?',
        'The distance between the first quartile, the 25th percentile, and the third quartile, the 75th. It covers the middle half of the data.',
      ],
      [
        'Why 1.5?',
        'It is the conventional multiplier introduced by the statistician John Tukey. Some analysts use 3 to flag only extreme outliers, and this tool uses 1.5.',
      ],
      [
        'Should I delete outliers?',
        'Not automatically. An outlier may be a data entry mistake, which you correct, or a genuine and important result, which you keep and explain.',
      ],
      ['How many values are needed?', 'At least four, so that quartiles mean something. With very small samples the rule can flag perfectly normal values.'],
    ],
    fields: [f.area('n', 'Numbers', '1 2 3 4 100', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 4) return [msg('info', 'Enter at least four numbers.')];
      const s = [...n].sort((a, b) => a - b);
      const [q1, q3] = [percentile(s, 25), percentile(s, 75)];
      const iqr = q3 - q1;
      const [lo, hi] = [q1 - 1.5 * iqr, q3 + 1.5 * iqr];
      const o = n.filter((x) => x < lo || x > hi);
      return [
        stats(
          ['Q1', r4(q1)],
          ['Q3', r4(q3)],
          ['IQR', r4(iqr)],
          ['Lower fence', r4(lo)],
          ['Upper fence', r4(hi)],
          ['Outliers', o.length ? o.join(', ') : 'None'],
        ),
      ];
    },
    checks: [
      { includes: ['Q1: 2', 'Q3: 4', 'IQR: 2', 'Lower fence: -1', 'Upper fence: 7', 'Outliers: 100'] },
      { values: { n: '1 2 3 4 5' }, includes: ['Outliers: None'] },
      { values: { n: '1 2' }, includes: ['at least four'] },
    ],
    related: ['percentile-calculator', 'number-list-statistics'],
  }),
  DATA({
    slug: 'z-score-calculator',
    name: 'Z-Score Calculator',
    title: 'Z-Score Calculator: Standardise Every Value in a List',
    desc: 'Work out the z-score of every number in a list, using the mean and population standard deviation. Free, private and instant.',
    lead: 'Paste your numbers and see how many standard deviations each one is from the mean.',
    about:
      'A z-score tells you how far a value lies from the average, measured in standard deviations. A z-score of 0 is exactly average, 1 is one standard deviation above and -2 is two below. The tool finds the mean and the population standard deviation of your list and converts each value. Scores beyond plus or minus 2 or 3 are unusual in data that is roughly bell-shaped.',
    steps: ['Paste your numbers.', 'Read the mean, spread and z-scores.', 'Look at values far from zero.'],
    faq: [
      [
        'What does a z-score of 2 mean?',
        'The value is two standard deviations above the mean. In a normal distribution only about 2.3 percent of values are higher, so it is fairly unusual.',
      ],
      [
        'Which standard deviation is used?',
        'The population version, dividing by the number of values. Use the sample version, dividing by one less, if your list is a sample of a larger group.',
      ],
      [
        'Why standardise data?',
        'It puts values from different scales on the same footing, so you can compare a test score and a height, and it is the first step in many methods.',
      ],
      [
        'What if all values are equal?',
        'Then the standard deviation is zero and z-scores cannot be worked out. The tool reports this instead of dividing by zero.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '2 4 4 4 5 5 7 9', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 2) return [msg('info', 'Enter at least two numbers.')];
      const mean = n.reduce((a, b) => a + b, 0) / n.length;
      const sd = Math.sqrt(n.reduce((a, b) => a + (b - mean) ** 2, 0) / n.length);
      if (sd === 0) return [msg('error', 'All values are equal, so the standard deviation is zero and z-scores are undefined.')];
      return [
        stats(['Mean', r4(mean)], ['Standard deviation', r4(sd)]),
        { kind: 'table', head: ['Value', 'Z-score'], rows: [...new Set(n)].map((x) => [String(x), r4((x - mean) / sd)]) },
      ];
    },
    checks: [
      { includes: ['Mean: 5', 'Standard deviation: 2', '2\t-1.5', '4\t-0.5', '5\t0', '7\t1', '9\t2'] },
      { values: { n: '3 3 3' }, includes: ['standard deviation is zero'] },
    ],
    related: ['number-list-statistics', 'outlier-detector'],
  }),
];

export const SECURITY_G = [
  SECURITY({
    slug: 'xor-cipher',
    name: 'XOR Cipher',
    title: 'XOR Cipher: Encrypt and Decrypt Text With a Repeating Key',
    desc: 'Combine text with a repeating key using XOR and show the result in hex, then decode it again with the same key. Free, private and instant.',
    lead: 'Apply a repeating-key XOR to text and read the result as hex bytes.',
    about:
      'XOR compares two bits and gives 1 when they differ. Applied byte by byte with a repeating key, it scrambles text, and applying the same key again restores it. Used with a truly random key as long as the message it is the unbreakable one-time pad, but with a short repeating key it is a puzzle cipher that is easily broken. Never use it to protect real data.',
    steps: ['Choose encrypt or decrypt.', 'Enter the key and the text or hex.', 'Copy the result.'],
    faq: [
      [
        'Why does the same key decrypt?',
        'XOR is its own inverse: combining a value with the key twice returns the original, so encryption and decryption are the same operation.',
      ],
      [
        'Is it secure?',
        'Not with a short key that repeats. Patterns in the text leak through, and common attacks recover the key. Only a random, single-use key as long as the message is secure.',
      ],
      [
        'Why is the output in hex?',
        'XOR can produce unprintable bytes, so the result is shown as two hex digits per byte, which you can copy and paste safely.',
      ],
      [
        'What if the key is longer than the text?',
        'Only the first part of the key is used. A key as long as the message, used once, is the one-time pad, and is genuinely unbreakable.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'enc', [
        ['enc', 'Text to hex'],
        ['dec', 'Hex to text'],
      ]),
      f.text('key', 'Key', 'k'),
      f.area('t', 'Input', 'Hi', { rows: 3, mono: true }),
    ],
    run: (v) => {
      const key = new TextEncoder().encode(v.key);
      if (!key.length) return [msg('error', 'Enter a key.')];
      if (v.mode === 'dec') {
        const h = v.t.replace(/\s+/g, '');
        if (!/^[0-9a-fA-F]*$/.test(h) || h.length % 2) return [msg('error', 'Use pairs of hex digits (0 to 9 and a to f).')];
        const bytes = Uint8Array.from((h.match(/../g) ?? []).map((x, i) => parseInt(x, 16) ^ key[i % key.length]));
        try {
          return [out(new TextDecoder('utf-8', { fatal: true }).decode(bytes), 'Text', 3)];
        } catch {
          return [msg('error', 'The result is not valid text. The key may be wrong.')];
        }
      }
      return [out([...new TextEncoder().encode(v.t)].map((b, i) => (b ^ key[i % key.length]).toString(16).padStart(2, '0')).join(''), 'Hex', 3)];
    },
    checks: [{ includes: ['2302'] }, { values: { mode: 'dec', t: '2302' }, includes: ['Hi'] }, { values: { key: '' }, includes: ['Enter a key'] }],
    related: ['hex-text-converter', 'vigenere-cipher'],
  }),
  SECURITY({
    slug: 'adler32-checksum',
    name: 'Adler-32 Checksum Calculator',
    title: 'Adler-32 Checksum Calculator for Text',
    desc: 'Calculate the Adler-32 checksum of a text in hex and decimal, as used in zlib and PNG data streams. Free, private and instant.',
    lead: 'Get the Adler-32 checksum of any text.',
    about:
      'Adler-32 is a fast checksum used in the zlib compression format, which lies inside PNG images and many other files. It keeps two running sums over the bytes, one of the bytes and one of the first sum, each taken modulo 65521, and joins them into 32 bits. It is quick but weak for short messages, and it detects accidental errors only, not tampering.',
    steps: ['Type or paste your text.', 'Read the checksum.', 'Compare it with the expected value.'],
    faq: [
      [
        'What is Adler-32 used for?',
        'Checking that data survived storage or transfer. It is part of the zlib format, so it appears in compressed streams, PNG files and many network protocols.',
      ],
      [
        'How does it compare with CRC32?',
        'Adler-32 is faster in software but less reliable, especially for short inputs. CRC32 catches more kinds of error, which is why many formats use it.',
      ],
      [
        'Can it detect tampering?',
        'No. It is easy to change data and fix the checksum afterwards. Use a cryptographic hash such as SHA-256 when you need to detect deliberate changes.',
      ],
      [
        'What is the known test value?',
        'The text Wikipedia gives 0x11E60398, or 300286872 in decimal. The sample text here is that example, so you can check the result.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Wikipedia', { rows: 3 })],
    run: (v) => {
      let a = 1;
      let b = 0;
      for (const x of new TextEncoder().encode(v.t)) {
        a = (a + x) % 65521;
        b = (b + a) % 65521;
      }
      const n = ((b << 16) | a) >>> 0;
      return [stats(['Adler-32 (hex)', n.toString(16).padStart(8, '0')], ['Adler-32 (decimal)', String(n)])];
    },
    checks: [{ includes: ['Adler-32 (hex): 11e60398', 'Adler-32 (decimal): 300286872'] }, { values: { t: '' }, includes: ['Adler-32 (hex): 00000001'] }],
    related: ['crc32-checksum', 'hash-generator'],
  }),
];

export const TIME_G = [
  TIME({
    slug: 'days-in-month',
    name: 'Days in Each Month',
    title: 'Days in Each Month of a Year, With Leap Year Handling',
    desc: 'List the number of days in every month of any year, with February adjusted for leap years, and the total for the year. Free and instant.',
    lead: 'Pick a year to see how many days each month has.',
    about:
      'Most months have 30 or 31 days and February has 28, or 29 in a leap year. A year is a leap year when it is divisible by 4, except for century years that are not divisible by 400. The tool lists the days of each month for the year you choose and gives the total of 365 or 366, which helps with planning, payroll and writing date code.',
    steps: ['Enter a year.', 'Read the table.', 'Check February if the year is a leap year.'],
    faq: [
      [
        'Which months have 31 days?',
        'January, March, May, July, August, October and December. April, June, September and November have 30, and February has 28 or 29.',
      ],
      [
        'How can I remember them?',
        'Count along the knuckles of your fist, where each knuckle is a 31-day month and each gap is a shorter one. February is the odd one out.',
      ],
      [
        'Is the year 2100 a leap year?',
        'No. It is divisible by 100 but not by 400, so February 2100 has 28 days. The year 2000 was a leap year, as it is divisible by 400.',
      ],
      [
        'Does this apply to every calendar?',
        'It follows the Gregorian calendar used internationally. Other calendars, such as the Hebrew or Islamic ones, have different month lengths.',
      ],
    ],
    fields: [f.num('y', 'Year', 2026, { min: 1, max: 9999, step: 1 })],
    run: (v) => {
      const y = Math.floor(num(v.y));
      if (!(y >= 1 && y <= 9999)) return [msg('error', 'Enter a year from 1 to 9999.')];
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      const dim = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      return [
        stats(['Total days', String(dim.reduce((a, b) => a + b, 0))], ['Leap year', leap ? 'Yes' : 'No']),
        { kind: 'table', head: ['Month', 'Days'], rows: MONTHS.map((m, i) => [m, String(dim[i])]) },
      ];
    },
    checks: [
      { includes: ['Total days: 365', 'Leap year: No', 'February\t28', 'July\t31', 'April\t30'] },
      { values: { y: '2024' }, includes: ['Total days: 366', 'February\t29'] },
      { values: { y: '0' }, includes: ['1 to 9999'] },
    ],
    related: ['leap-year-checker', 'day-of-year-calculator'],
  }),
  TIME({
    slug: 'easter-date-calculator',
    name: 'Easter Date Calculator',
    title: 'Easter Date Calculator: Easter Sunday and Related Dates',
    desc: 'Find the date of Easter Sunday for any year from 1583, with Ash Wednesday, Good Friday and Pentecost. Free, private and instant.',
    lead: 'Enter a year to see when Easter falls and the feasts that depend on it.',
    about:
      'Western Easter falls on the first Sunday after the first full moon on or after 21 March, using a table of moon dates rather than the real sky. The tool uses the Meeus, Jones and Butcher algorithm for the Gregorian calendar, which gives the right date for every year from 1583. Ash Wednesday, Good Friday, Ascension and Pentecost are counted from Easter Sunday.',
    steps: ['Enter a year.', 'Read the date of Easter.', 'Use the related dates for planning.'],
    faq: [
      [
        'Why does Easter move?',
        'It is tied to the Moon and the spring equinox, so it falls between 22 March and 25 April. The calendar date changes from year to year.',
      ],
      [
        'Which Easter is this?',
        'The Western one, used by Catholic and Protestant churches. Orthodox churches use the older Julian calendar, so their Easter is often a week or more later.',
      ],
      [
        'How are the related dates found?',
        'Ash Wednesday is 46 days before Easter Sunday, Good Friday 2 days before, Ascension 39 days after and Pentecost 49 days after.',
      ],
      [
        'Why start in 1583?',
        'The Gregorian calendar was introduced in 1582, and the algorithm is valid only from then. Earlier years used the Julian calendar, with different rules.',
      ],
    ],
    fields: [f.num('y', 'Year', 2026, { min: 1583, max: 9999, step: 1 })],
    run: (v) => {
      const y = Math.floor(num(v.y));
      if (!(y >= 1583 && y <= 9999)) return [msg('error', 'Enter a year from 1583 to 9999.')];
      const a = y % 19;
      const b = Math.floor(y / 100);
      const c = y % 100;
      const d = Math.floor(b / 4);
      const e = b % 4;
      const g = Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3);
      const h = (19 * a + b - d - g + 15) % 30;
      const i = Math.floor(c / 4);
      const k = c % 4;
      const l = (32 + 2 * e + 2 * i - h - k) % 7;
      const m = Math.floor((a + 11 * h + 22 * l) / 451);
      const month = Math.floor((h + l - 7 * m + 114) / 31);
      const day = ((h + l - 7 * m + 114) % 31) + 1;
      const easter = Date.UTC(y, month - 1, day);
      const at = (off: number): string => iso(easter + off * 86400000);
      return [
        {
          kind: 'table',
          head: ['Day', 'Date'],
          rows: [
            ['Ash Wednesday', at(-46)],
            ['Palm Sunday', at(-7)],
            ['Good Friday', at(-2)],
            ['Easter Sunday', at(0)],
            ['Easter Monday', at(1)],
            ['Ascension Day', at(39)],
            ['Pentecost', at(49)],
          ],
        },
      ];
    },
    checks: [
      { includes: ['Ash Wednesday\t2026-02-18', 'Good Friday\t2026-04-03', 'Easter Sunday\t2026-04-05', 'Pentecost\t2026-05-24'] },
      { values: { y: '2024' }, includes: ['Easter Sunday\t2024-03-31'] },
      { values: { y: '2025' }, includes: ['Easter Sunday\t2025-04-20'] },
      { values: { y: '1500' }, includes: ['1583 to 9999'] },
    ],
    related: ['nth-weekday-finder', 'day-of-year-calculator'],
  }),
  TIME({
    slug: 'nth-weekday-finder',
    name: 'Nth Weekday of a Month Finder',
    title: 'Nth Weekday Finder: Fourth Thursday of November and More',
    desc: 'Find the date of the first, second, third, fourth or last given weekday of a month, such as the fourth Thursday of November. Free and instant.',
    lead: 'Choose a year, month, weekday and position to get the exact date.',
    about:
      'Many holidays and events fall on a pattern such as the fourth Thursday of November or the last Monday of May. The tool finds the date by counting the weekdays of the month, from the first, second, third and fourth to the last one. If you ask for a fifth that does not exist in that month, it tells you instead of giving a date from the next month.',
    steps: ['Pick the year and month.', 'Choose the weekday and which one.', 'Read the date.'],
    faq: [
      [
        'How is the last weekday found?',
        'The tool starts from the final day of the month and counts back to the first match, so it works whatever the month length.',
      ],
      [
        'Why is there no fifth Thursday some months?',
        'A month has 28 to 31 days, so a weekday appears four or five times. A fifth occurrence exists only when the month starts on the right day.',
      ],
      [
        'Which holidays follow this pattern?',
        'US Thanksgiving is the fourth Thursday of November, Memorial Day the last Monday of May and Labor Day the first Monday of September.',
      ],
      ['Does it work for any year?', 'Yes. It uses the Gregorian calendar for years 1 to 9999, so the same pattern can be checked far into the future.'],
    ],
    fields: [
      f.num('y', 'Year', 2026, { min: 1, max: 9999, step: 1 }),
      f.select(
        'm',
        'Month',
        '11',
        MONTHS.map((n, i): [string, string] => [String(i + 1), n]),
      ),
      f.select(
        'wd',
        'Weekday',
        '4',
        DAYS.map((n, i): [string, string] => [String(i), n]),
      ),
      f.select('nth', 'Which one', '4', [
        ['1', 'First'],
        ['2', 'Second'],
        ['3', 'Third'],
        ['4', 'Fourth'],
        ['5', 'Fifth'],
        ['last', 'Last'],
      ]),
    ],
    run: (v) => {
      const y = Math.floor(num(v.y));
      if (!(y >= 1 && y <= 9999)) return [msg('error', 'Enter a year from 1 to 9999.')];
      const [mo, wd] = [Number(v.m), Number(v.wd)];
      const dim = new Date(Date.UTC(2000 + (y % 400), mo, 0)).getUTCDate();
      const first = new Date(Date.UTC(2000 + (y % 400), mo - 1, 1)).getUTCDay();
      const d1 = 1 + ((wd - first + 7) % 7);
      let day = d1;
      if (v.nth === 'last') while (day + 7 <= dim) day += 7;
      else {
        day = d1 + 7 * (Number(v.nth) - 1);
        if (day > dim)
          return [msg('error', `${MONTHS[mo - 1]} ${y} has no ${['first', 'second', 'third', 'fourth', 'fifth'][Number(v.nth) - 1]} ${DAYS[wd]}.`)];
      }
      return [stats(['Date', `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(day).padStart(2, '0')}`], ['Weekday', DAYS[wd]])];
    },
    checks: [
      { includes: ['Date: 2026-11-26', 'Weekday: Thursday'] },
      { values: { nth: 'last', m: '12', wd: '5' }, includes: ['Date: 2026-12-25'] },
      { values: { nth: '5', m: '2' }, includes: ['has no fifth Thursday'] },
    ],
    related: ['easter-date-calculator', 'week-number-calculator'],
  }),
];

export const DESIGN_G = [
  DESIGN({
    slug: 'nearest-named-color',
    name: 'Nearest Named Color Finder',
    title: 'Nearest Named Color Finder: What Is This Hex Colour Called?',
    desc: 'Find the closest named CSS colours to any hex colour, with the distance of each. Free, private and instant.',
    lead: 'Enter a hex colour and see which named colours are closest to it.',
    about:
      'Names help when talking about colours, in code and in design notes. The tool compares your colour with a list of twenty common CSS colour names, measuring the straight-line distance between the red, green and blue values, and lists the three nearest. A distance of zero is an exact match. The list is short, so a colour far from all of them may have a name that is not here.',
    steps: ['Enter a hex colour.', 'Read the three nearest names.', 'Use the name or the exact code.'],
    faq: [
      [
        'How is the distance measured?',
        'As the straight-line distance in red, green and blue values, from 0 for identical colours up to about 441 for black and white. Smaller means closer.',
      ],
      [
        'Is the nearest name always the best description?',
        'Not always. Distance in RGB does not match how the eye sees colour exactly, so check the swatch beside the name before using it.',
      ],
      [
        'Why only twenty colours?',
        'To keep the tool simple. CSS has 148 named colours, and the list here covers the common ones. For a full list, use the HTML color names tool.',
      ],
      ['Can I use the name in CSS?', 'Yes, every colour in the list is a valid CSS name, so you can write coral instead of #ff7f50 in a stylesheet.'],
    ],
    fields: [f.color('hex', 'Colour', '#ff7f50')],
    run: (v) => {
      const c = parseHex(v.hex);
      if (!c) return [msg('error', 'Enter a hex colour such as #ff7f50.')];
      const list: [string, string][] = [
        ['coral', '#ff7f50'],
        ['tomato', '#ff6347'],
        ['salmon', '#fa8072'],
        ['gold', '#ffd700'],
        ['khaki', '#f0e68c'],
        ['orange', '#ffa500'],
        ['crimson', '#dc143c'],
        ['indigo', '#4b0082'],
        ['teal', '#008080'],
        ['navy', '#000080'],
        ['olive', '#808000'],
        ['maroon', '#800000'],
        ['turquoise', '#40e0d0'],
        ['lavender', '#e6e6fa'],
        ['beige', '#f5f5dc'],
        ['brown', '#a52a2a'],
        ['pink', '#ffc0cb'],
        ['violet', '#ee82ee'],
        ['silver', '#c0c0c0'],
        ['plum', '#dda0dd'],
      ];
      const rows = list
        .map(([n, h]) => ({ n, h, d: Math.hypot(...(parseHex(h) as number[]).map((x, i) => x - c[i])) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);
      return [
        ...rows.map((r): Block => ({ kind: 'swatch', color: r.h, label: `${r.n} ${r.h}` })),
        { kind: 'table', head: ['Name', 'Hex', 'Distance'], rows: rows.map((r) => [r.n, r.h, String(Number(r.d.toFixed(1)))]) },
      ];
    },
    checks: [
      { includes: ['coral\t#ff7f50\t0'] },
      { values: { hex: '#fe7f4f' }, includes: ['coral\t#ff7f50\t1.4'] },
      { values: { hex: 'x' }, includes: ['Enter a hex colour'] },
    ],
    related: ['html-color-names', 'color-converter'],
  }),
  DESIGN({
    slug: 'readable-text-color',
    name: 'Readable Text Color Picker',
    title: 'Readable Text Color: Black or White on Any Background?',
    desc: 'Pick black or white text for a background colour by comparing their WCAG contrast ratios. Free, private and instant.',
    lead: 'Enter a background colour and see whether black or white text reads better on it.',
    about:
      'Text must stand out from its background to be readable, and the WCAG guidelines measure this as a contrast ratio. The tool works out the relative luminance of your background and compares it with white and black text, then tells you which gives the higher ratio and whether it reaches 4.5 to 1, the level required for normal text at the AA standard. Use it for buttons, badges and labels.',
    steps: ['Enter a background colour.', 'Read which text colour is better.', 'Check the ratio against 4.5 to 1.'],
    faq: [
      ['What contrast ratio is required?', 'WCAG AA needs 4.5 to 1 for normal text and 3 to 1 for large text. Level AAA asks for 7 to 1 for normal text.'],
      [
        'Why not just use the midpoint of brightness?',
        'Human eyes see green as brighter than blue, so simple averages mislead. The WCAG formula weights each channel to match perception.',
      ],
      [
        'What about mid-tone backgrounds?',
        'Even the weakest case, a grey of about 18 percent luminance, gives about 4.6 to 1 with the better of black and white, so one of the two always passes AA for normal text.',
      ],
      [
        'Is this the same as the contrast checker?',
        'The contrast checker tests any pair you choose. This tool picks the better of black and white for one background, which suits quick design decisions.',
      ],
    ],
    fields: [f.color('bg', 'Background colour', '#3366cc')],
    run: (v) => {
      const c = parseHex(v.bg);
      if (!c) return [msg('error', 'Enter a hex colour such as #3366cc.')];
      const l = lum(c);
      const [white, black] = [1.05 / (l + 0.05), (l + 0.05) / 0.05];
      const best = white >= black ? 'White' : 'Black';
      return [
        { kind: 'swatch', color: `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`, label: `Background, best text: ${best}` },
        stats(
          ['Best text colour', best],
          ['Contrast with white', `${white.toFixed(2)} to 1`],
          ['Contrast with black', `${black.toFixed(2)} to 1`],
          ['Passes AA (4.5:1)', Math.max(white, black) >= 4.5 ? 'Yes' : 'No'],
        ),
      ];
    },
    checks: [
      { includes: ['Best text colour: White', 'Contrast with white: 5.37 to 1', 'Passes AA (4.5:1): Yes'] },
      { values: { bg: '#ffff00' }, includes: ['Best text colour: Black'] },
      { values: { bg: '#808080' }, includes: ['Best text colour: Black', 'Passes AA (4.5:1): Yes'] },
    ],
    related: ['contrast-checker', 'color-shades-generator'],
  }),
];

export const BUSINESS_F = [
  BUSINESS({
    slug: 'tax-inclusive-price-extractor',
    name: 'Price Without Tax Calculator',
    title: 'Price Without Tax: Extract VAT or Sales Tax From a Total',
    desc: 'Work out the price before tax and the tax amount from a tax-inclusive total and a tax rate, such as VAT. Free, private and instant.',
    lead: 'Enter the total you paid and the tax rate to see what the tax was.',
    about:
      'When a price already includes tax, the tax is not the rate times the total. The total equals the net price times one plus the rate, so you divide by that, not subtract a percentage. A total of 120 with 20 percent tax has a net price of 100 and tax of 20, not 24. Use it for receipts, expense claims and invoices that show only the gross amount.',
    steps: ['Enter the total including tax.', 'Enter the tax rate.', 'Read the net price and the tax.'],
    faq: [
      [
        'Why not take 20 percent off 120?',
        'Because the 20 percent was added to the smaller net price, not to 120. Taking 20 percent off gives 96, which is wrong. Dividing by 1.20 gives 100.',
      ],
      [
        'What rate should I use?',
        'The rate that applies where you bought. Standard VAT rates are 20 percent in the UK and often between 19 and 25 percent across Europe. US sales tax differs by state.',
      ],
      [
        'Can I reclaim this tax?',
        'Only a registered business can usually reclaim VAT or similar taxes, and only on eligible purchases. Check the rules with your tax authority or an accountant.',
      ],
      ['Does it work for several rates?', 'It handles one rate at a time. For a mixed receipt, split the lines by rate and run each separately.'],
    ],
    fields: [f.num('gross', 'Total including tax ($)', 120, { min: 0, step: 0.01 }), f.num('rate', 'Tax rate (%)', 20, { min: 0, max: 100, step: 0.1 })],
    run: (v) => {
      const [g, r] = [num(v.gross), num(v.rate)];
      if (!(g >= 0) || !(r >= 0)) return [msg('error', 'Enter a total and a rate of zero or more.')];
      const net = g / (1 + r / 100);
      return [
        stats(
          ['Price without tax', `$${money(net)}`],
          ['Tax included', `$${money(g - net)}`],
          ['Tax as a share of the total', `${g ? ((1 - net / g) * 100).toFixed(2) : '0.00'}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Price without tax: $100.00', 'Tax included: $20.00', 'Tax as a share of the total: 16.67%'] },
      { values: { gross: '-1' }, includes: ['zero or more'] },
    ],
    related: ['discount-calculator', 'markup-margin-converter'],
  }),
  BUSINESS({
    slug: 'bill-splitter',
    name: 'Bill Splitter With Tip',
    title: 'Bill Splitter: Split a Check With Tip Between Friends',
    desc: 'Split a restaurant bill with a tip between any number of people and see each share. Free, private and instant.',
    lead: 'Enter the bill, the tip and the number of people to see what each person pays.',
    about:
      "The tip is a percentage of the bill before it is added to the total, and the total is then divided equally among the people. The tool shows the tip amount, the grand total and each person's share, plus the share rounded up to the next whole unit so it is easy to pay in cash. Tipping customs differ widely between countries.",
    steps: ['Enter the bill and the tip percentage.', 'Enter the number of people.', "Read each person's share."],
    faq: [
      [
        'How much should I tip?',
        'It depends on the country. In the United States 15 to 20 percent is usual, while in much of Europe service is included and a small round-up is enough.',
      ],
      [
        'Is the tip on the bill with or without tax?',
        'Customs differ. Many people tip on the pre-tax amount, but this tool applies the percentage to whatever bill figure you enter.',
      ],
      [
        'What if the shares do not divide evenly?',
        'The tool shows the exact share to the cent and the share rounded up, so a group paying in cash covers the total with a few coins spare.',
      ],
      [
        'Can people pay different amounts?',
        "No. The split is equal. For unequal shares, work out each person's own items first and add a tip share in proportion.",
      ],
    ],
    fields: [
      f.num('bill', 'Bill ($)', 120, { min: 0, step: 0.01 }),
      f.num('tip', 'Tip (%)', 10, { min: 0, max: 100, step: 1 }),
      f.num('n', 'People', 4, { min: 1, max: 100, step: 1 }),
    ],
    run: (v) => {
      const [b, t, n] = [num(v.bill), num(v.tip), Math.floor(num(v.n))];
      if (!(b >= 0) || !(t >= 0) || !(n >= 1)) return [msg('error', 'Enter a bill and tip of zero or more and at least one person.')];
      const total = b * (1 + t / 100);
      return [
        stats(
          ['Tip', `$${money(b * (t / 100))}`],
          ['Total with tip', `$${money(total)}`],
          ['Each person pays', `$${money(total / n)}`],
          ['Each person, rounded up', `$${Math.ceil(total / n - 1e-9)}.00`],
        ),
      ];
    },
    checks: [
      { includes: ['Tip: $12.00', 'Total with tip: $132.00', 'Each person pays: $33.00', 'Each person, rounded up: $33.00'] },
      { values: { n: '7' }, includes: ['Each person pays: $18.86', 'Each person, rounded up: $19.00'] },
      { values: { n: '0' }, includes: ['at least one person'] },
    ],
    related: ['discount-calculator', 'meeting-cost-calculator'],
  }),
  BUSINESS({
    slug: 'reorder-point-calculator',
    name: 'Reorder Point Calculator',
    title: 'Reorder Point Calculator: When to Restock an Item',
    desc: 'Work out the stock level at which to reorder, from daily sales, supplier lead time and safety stock. Free, private and instant.',
    lead: 'Enter your daily sales, the lead time and a safety buffer to find your reorder point.',
    about:
      'The reorder point is the stock level that triggers a new order so that supplies arrive before you run out. It is the demand during the lead time, daily sales times the days a delivery takes, plus a safety stock for busy days and late deliveries. When stock falls to this number, place the order. The figures are estimates, so review them as sales change.',
    steps: ['Enter the average daily sales.', 'Enter the lead time in days and the safety stock.', 'Read the reorder point.'],
    faq: [
      [
        'What is lead time?',
        "The days between placing an order and having the goods ready to sell, including production, shipping and checking in. Use the supplier's real record, not the promise.",
      ],
      [
        'How much safety stock do I need?',
        'Enough to cover normal swings in demand and delivery. A common start is a few days of sales, raised for items that are critical or have unreliable suppliers.',
      ],
      [
        'Is this the same as economic order quantity?',
        'No. The reorder point says when to order, and the order quantity says how much. They work together in a stock control plan.',
      ],
      [
        'What if sales are seasonal?',
        'Use the average for the period when the order will arrive, not a yearly average, and recalculate when the season changes.',
      ],
    ],
    fields: [
      f.num('d', 'Average daily sales (units)', 20, { min: 0, step: 1 }),
      f.num('l', 'Lead time (days)', 7, { min: 0, step: 1 }),
      f.num('s', 'Safety stock (units)', 50, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [d, l, s] = [num(v.d), num(v.l), num(v.s)];
      if (![d, l, s].every((x) => x >= 0)) return [msg('error', 'Enter numbers of zero or more.')];
      return [
        stats(
          ['Demand during lead time', `${r4(d * l)} units`],
          ['Safety stock', `${r4(s)} units`],
          ['Reorder point', `${r4(d * l + s)} units`],
          ['Days of stock at that level', d ? `${r4((d * l + s) / d)} days` : 'No sales'],
        ),
      ];
    },
    checks: [
      { includes: ['Demand during lead time: 140 units', 'Reorder point: 190 units', 'Days of stock at that level: 9.5 days'] },
      { values: { d: '-1' }, includes: ['zero or more'] },
    ],
    related: ['break-even-calculator', 'markup-margin-converter'],
  }),
];

export const FILES_F = [
  FILES({
    slug: 'csv-size-estimator',
    name: 'CSV File Size Estimator',
    title: 'CSV File Size Estimator: How Big Will the File Be?',
    desc: 'Estimate the size of a CSV file from the number of rows, columns and the average size of a cell. Free, private and instant.',
    lead: 'Enter rows, columns and the typical cell size to estimate the file size.',
    about:
      'A CSV file holds each cell as text, followed by a comma or a line break. The size is the number of rows times the number of columns, times the average characters in a cell plus one for the separator. Plain English text uses one byte per character, and characters outside basic Latin can use two to four bytes in UTF-8, so allow extra for such data.',
    steps: ['Enter the number of rows and columns.', 'Enter the average characters per cell.', 'Read the estimated size.'],
    faq: [
      [
        'How accurate is the estimate?',
        'Good for planning, within about ten percent if the average cell size is realistic. Take a sample of real rows to find the true average.',
      ],
      ['Does the header row count?', 'It adds one row of text. For large files it is negligible, but for small ones add it to the number of rows.'],
      [
        'Why might the real file be bigger?',
        'Quotes around cells that contain commas, Windows line endings, which add a byte per row, and accented or non-Latin text, which uses more bytes per character.',
      ],
      ['Will compression shrink it?', 'Yes, a lot. CSV compresses to about 10 to 30 percent of its size with zip or gzip, because the text repeats heavily.'],
    ],
    fields: [
      f.num('rows', 'Rows', 100000, { min: 0, step: 1000 }),
      f.num('cols', 'Columns', 10, { min: 1, step: 1 }),
      f.num('avg', 'Average characters per cell', 12, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [r, c, a] = [num(v.rows), num(v.cols), num(v.avg)];
      if (!(r >= 0) || !(c >= 1) || !(a >= 0)) return [msg('error', 'Enter rows and characters of zero or more and at least one column.')];
      const bytes = r * c * (a + 1);
      const human = bytes >= 1e9 ? `${r4(bytes / 1e9)} GB` : bytes >= 1e6 ? `${r4(bytes / 1e6)} MB` : bytes >= 1e3 ? `${r4(bytes / 1e3)} KB` : `${bytes} bytes`;
      return [stats(['Estimated size', human], ['Bytes', bytes.toLocaleString('en-US')], ['In MiB', r4(bytes / 1048576).replace(/(\.\d)\d+/, '$1')])];
    },
    checks: [{ includes: ['Estimated size: 13 MB', 'Bytes: 13,000,000', 'In MiB: 12.3'] }, { values: { cols: '0' }, includes: ['at least one column'] }],
    related: ['file-size-converter', 'media-file-size-estimator'],
  }),
];

export const GENERATORS_F = [
  GEN({
    slug: 'random-time-generator',
    name: 'Random Time Generator',
    title: 'Random Time Generator: Random Clock Times in a Range',
    desc: 'Generate random clock times between a start and an end time, for schedules, tests and games. Free, private and instant.',
    lead: 'Get random times of day between two limits.',
    about:
      'Set the earliest and latest time and how many you need, and the tool picks times at random to the minute, in 24-hour form. Use it to make sample appointment slots, to test calendar and scheduling code, to pick a surprise time for a reminder or to build fictional timetables. The list is sorted so that the earliest comes first.',
    steps: ['Enter the earliest and latest time.', 'Choose how many times.', 'Press generate for a new set.'],
    faq: [
      ['Are the times sorted?', 'Yes, from earliest to latest, so they read like a schedule. Pick them in the order you need.'],
      [
        'Can times repeat?',
        'Occasionally, if the range is short and you ask for many. A repeat is as likely as any other time, because each is picked independently.',
      ],
      ['Does it use a 24-hour clock?', 'Yes. Afternoon times are written as 13:00 to 23:59. Convert them if you need the 12-hour form with am and pm.'],
      [
        'Is the choice truly random?',
        'In your browser it uses the secure random source of the device, which is more than good enough for schedules, games and tests.',
      ],
    ],
    fields: [
      f.text('from', 'Earliest (24-hour clock)', '09:00'),
      f.text('to', 'Latest (24-hour clock)', '17:00'),
      f.num('n', 'How many', 5, { min: 1, max: 100, step: 1 }),
    ],
    run: (v, ctx) => {
      const p = (s: string): number | null => {
        const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(s.trim());
        return m ? Number(m[1]) * 60 + Number(m[2]) : null;
      };
      const [a, b] = [p(v.from), p(v.to)];
      if (a === null || b === null) return [msg('error', 'Write both times as hours:minutes on a 24-hour clock, for example 09:30.')];
      if (b < a) return [msg('error', 'The latest time must not be before the earliest.')];
      const n = Math.min(100, Math.max(1, Math.floor(num(v.n)) || 5));
      const t = Array.from({ length: n }, () => a + ctx.int(b - a + 1))
        .sort((x, y) => x - y)
        .map((m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
      return [{ kind: 'list', label: 'Times', items: t, copy: true }, msg('info', 'Sample at build time; press the button for new times in your browser.')];
    },
    checks: [
      { includes: ['Sample at build time; press the button for new times'] },
      { values: { from: '18:00', to: '09:00' }, includes: ['must not be before'] },
    ],
    related: ['random-number-generator', 'random-date-generator'],
  }),
];
