import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const TEXT = makeTool('text');
const DEV = makeTool('developer');
const GEN = makeTool('generators');
const SECURITY = makeTool('security');
const TIME = makeTool('time');
const DESIGN = makeTool('design');
const BUSINESS = makeTool('business');
const SOCIAL = makeTool('social');
const FILES = makeTool('files');
const DATA = makeTool('data');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? '' : 's'}`;
const mod = (n: number, m: number): number => ((n % m) + m) % m;

export const TEXT_H = [
  TEXT({
    slug: 'bionic-reading-converter',
    name: 'Bionic Reading Converter',
    title: 'Bionic Reading Converter: Bold the Start of Every Word',
    desc: 'Bold the first half of each word to guide the eye, in Markdown or HTML, as used by speed-reading styles. Free, private and instant.',
    lead: 'Paste a text and get it back with the opening letters of every word in bold.',
    about:
      'Some readers find text easier to scan when the first part of each word is emphasised, because the eye lands on the bold letters and the brain fills in the rest. The tool bolds the first half of every word, rounded up, and writes the result as Markdown or as HTML. Whether it speeds reading is disputed, so try it and keep it if it helps you.',
    steps: ['Paste your text.', 'Choose Markdown or HTML.', 'Copy the result into your document.'],
    faq: [
      [
        'Does it really make reading faster?',
        'Research is mixed. Some people report an easier time focusing, while controlled studies have found little or no change in speed, so treat it as a personal preference.',
      ],
      [
        'How much of each word is bold?',
        'The first half, rounded up, so a four letter word has two bold letters and a five letter word has three. One letter words are bold in full.',
      ],
      [
        'Which output should I choose?',
        'Use Markdown for notes, chats and docs that understand asterisks, and HTML for web pages. The HTML version uses the strong element.',
      ],
      [
        'Are numbers and accents handled?',
        'Yes. Letters with accents and digits count as part of a word, and punctuation and spaces are left exactly where they were.',
      ],
    ],
    fields: [
      f.area('t', 'Text', 'Reading faster', { rows: 4 }),
      f.select('fmt', 'Output', 'md', [
        ['md', 'Markdown'],
        ['html', 'HTML'],
      ]),
    ],
    run: (v) => {
      const res = v.t.replace(/[\p{L}\p{N}]+/gu, (w) => {
        const k = Math.ceil([...w].length / 2);
        const [a, b] = [[...w].slice(0, k).join(''), [...w].slice(k).join('')];
        return v.fmt === 'html' ? `<strong>${a}</strong>${b}` : `**${a}**${b}`;
      });
      return [out(res, 'Converted text', 4)];
    },
    checks: [
      { includes: ['**Read**ing **fas**ter'] },
      { values: { fmt: 'html' }, includes: ['<strong>Read</strong>ing <strong>fas</strong>ter'] },
      { values: { t: 'a bc' }, includes: ['**a** **b**c'] },
    ],
    related: ['reading-time', 'case-converter'],
  }),
  TEXT({
    slug: 'substring-counter',
    name: 'Substring Occurrence Counter',
    title: 'Substring Counter: How Many Times Does a Phrase Appear?',
    desc: 'Count how many times a word or phrase appears in a text, with options for case, whole words and overlapping matches. Free and private.',
    lead: 'Type a phrase and see how often it occurs in your text.',
    about:
      'Enter the text and the phrase to look for. The count can ignore capital letters, match whole words only and allow overlapping matches, so that "aa" is found three times in "aaaa" rather than two. It is useful for checking keyword use, finding repeated names in a draft and checking patterns in data. Nothing is uploaded.',
    steps: ['Paste your text.', 'Type the phrase to count.', 'Set the options and read the number.'],
    faq: [
      [
        'What are overlapping matches?',
        'Matches that share letters. In "aaaa" the phrase "aa" starts at positions one, two and three, so there are three overlapping matches but two separate ones.',
      ],
      [
        'What does whole words only do?',
        'It counts the phrase only when it is not part of a longer word, so "the" is found in "the cat" but not in "then" or "other".',
      ],
      ['Is the search case sensitive?', 'Not by default, so The and the both count. Untick the option when capitals matter, as in code or in proper names.'],
      ['Can I search for symbols?', 'Yes. The phrase is matched as plain text, so a dot, a bracket or a plus sign means exactly itself and not a pattern.'],
    ],
    fields: [
      f.area('t', 'Text', 'the cat the hat then', { rows: 4 }),
      f.text('term', 'Phrase to count', 'the'),
      f.check('ci', 'Ignore capital letters', true),
      f.check('whole', 'Whole words only'),
      f.check('overlap', 'Count overlapping matches'),
    ],
    run: (v) => {
      if (!v.term) return [msg('info', 'Type the phrase to count.')];
      const hay = isOn(v.ci) ? v.t.toLowerCase() : v.t;
      const needle = isOn(v.ci) ? v.term.toLowerCase() : v.term;
      let count = 0;
      for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + (isOn(v.overlap) ? 1 : needle.length))) {
        const before = hay[i - 1] ?? ' ';
        const after = hay[i + needle.length] ?? ' ';
        if (!isOn(v.whole) || (!/[\p{L}\p{N}]/u.test(before) && !/[\p{L}\p{N}]/u.test(after))) count++;
      }
      return [stats(['Occurrences', String(count)])];
    },
    checks: [
      { includes: ['Occurrences: 3'] },
      { values: { whole: 'true' }, includes: ['Occurrences: 2'] },
      { values: { t: 'aaaa', term: 'aa' }, includes: ['Occurrences: 2'] },
      { values: { t: 'aaaa', term: 'aa', overlap: 'true' }, includes: ['Occurrences: 3'] },
    ],
    related: ['find-replace', 'word-frequency-counter'],
  }),
  TEXT({
    slug: 'levenshtein-distance',
    name: 'Edit Distance Calculator',
    title: 'Edit Distance Calculator: Levenshtein Distance and Similarity',
    desc: 'Find how many single-letter edits turn one word or text into another, and the similarity as a percentage. Free, private and instant.',
    lead: 'Compare two texts and see how many edits separate them.',
    about:
      'The Levenshtein distance is the smallest number of single-character insertions, deletions and substitutions needed to turn one text into the other. The classic example is kitten and sitting, which are three edits apart. The tool also gives a similarity percentage, one minus the distance divided by the length of the longer text. It is used for spell checking and for fuzzy matching of names.',
    steps: ['Enter the first text.', 'Enter the second text.', 'Read the distance and the similarity.'],
    faq: [
      [
        'What counts as one edit?',
        'Adding a letter, removing a letter or changing one letter into another. Swapping two neighbouring letters takes two edits in this measure.',
      ],
      [
        'How is similarity worked out?',
        'As one minus the distance over the length of the longer text, shown as a percentage. Identical texts score 100 percent and totally different ones near zero.',
      ],
      [
        'What is it used for?',
        'Spell checkers, search suggestions, merging duplicate customer records and detecting typos in names all use edit distance to find near matches.',
      ],
      ['Does case matter?', 'By default it does not, since capitals are lowered first. Untick the option to treat Apple and apple as one edit apart.'],
    ],
    fields: [f.text('a', 'First text', 'kitten'), f.text('b', 'Second text', 'sitting'), f.check('ci', 'Ignore capital letters', true)],
    run: (v) => {
      const [a, b] = isOn(v.ci) ? [[...v.a.toLowerCase()], [...v.b.toLowerCase()]] : [[...v.a], [...v.b]];
      let prev = Array.from({ length: b.length + 1 }, (_x, j) => j);
      for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = cur;
      }
      const d = prev[b.length];
      const longest = Math.max(a.length, b.length);
      return [stats(['Edit distance', String(d)], ['Similarity', `${longest ? ((1 - d / longest) * 100).toFixed(1) : '100.0'}%`])];
    },
    checks: [
      { includes: ['Edit distance: 3', 'Similarity: 57.1%'] },
      { values: { a: 'same', b: 'SAME' }, includes: ['Edit distance: 0', 'Similarity: 100.0%'] },
      { values: { a: 'same', b: 'SAME', ci: 'false' }, includes: ['Edit distance: 4'] },
      { values: { a: '', b: 'abc' }, includes: ['Edit distance: 3'] },
    ],
    related: ['text-diff', 'anagram-checker'],
  }),
];

export const DEVELOPER_F = [
  DEV({
    slug: 'json-key-sorter',
    name: 'JSON Key Sorter',
    title: 'JSON Key Sorter: Sort Object Keys Alphabetically',
    desc: 'Sort the keys of every object in a JSON document alphabetically, to make files diff cleanly. Arrays keep their order. Free and private.',
    lead: "Paste JSON and get it back with every object's keys in alphabetical order.",
    about:
      'Config files and API samples are easier to compare when their keys are in a fixed order, because a diff then shows only real changes. The tool sorts the keys of every object, at every depth, and prints the result with two-space indentation. The order of items in arrays is left alone, since it usually carries meaning. Numbers and strings are not changed.',
    steps: ['Paste your JSON.', 'Choose ascending or descending order.', 'Copy the sorted JSON.'],
    faq: [
      [
        'Why sort keys?',
        'A fixed order makes version control diffs smaller and lets you compare two files by eye. Many teams sort package and config files for that reason.',
      ],
      ['Are arrays sorted too?', 'No. The order of array items is meaningful, for example a list of steps, so only the keys of objects are sorted.'],
      [
        'How are keys compared?',
        'By their text in code order, so capital letters sort before small ones and numbers as text, which means "10" comes before "9".',
      ],
      [
        'Will large numbers survive?',
        'Numbers beyond the safe integer range in JavaScript may lose their last digits when parsed, so use another tool for very long identifiers.',
      ],
    ],
    fields: [
      f.area('j', 'JSON', '{"b":1,"a":{"d":1,"c":2}}', { rows: 6, mono: true }),
      f.select('order', 'Order', 'asc', [
        ['asc', 'A to Z'],
        ['desc', 'Z to A'],
      ]),
    ],
    run: (v) => {
      let d: unknown;
      try {
        d = JSON.parse(v.j);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const sign = v.order === 'desc' ? -1 : 1;
      const sort = (x: unknown): unknown =>
        Array.isArray(x)
          ? x.map(sort)
          : x && typeof x === 'object'
            ? Object.fromEntries(
                Object.keys(x)
                  .sort((p, q) => (p < q ? -sign : p > q ? sign : 0))
                  .map((k) => [k, sort((x as Record<string, unknown>)[k])]),
              )
            : x;
      return [out(JSON.stringify(sort(d), null, 2), 'Sorted JSON', 8)];
    },
    checks: [
      { includes: ['"a": {\n    "c": 2,\n    "d": 1\n  },\n  "b": 1'] },
      { values: { order: 'desc' }, includes: ['"b": 1,\n  "a": {\n    "d": 1,\n    "c": 2'] },
      { values: { j: '[{"z":1,"y":2}]' }, includes: ['"y": 2,\n    "z": 1'] },
    ],
    related: ['json-formatter', 'json-diff'],
  }),
  DEV({
    slug: 'bitwise-calculator',
    name: 'Bitwise Operations Calculator',
    title: 'Bitwise Calculator: AND, OR, XOR and Shifts in Binary',
    desc: 'Apply AND, OR, XOR and bit shifts to two whole numbers and see each result in decimal and binary. Free, private and instant.',
    lead: 'Enter two numbers and see every bitwise operation side by side.',
    about:
      'Bitwise operations work on the individual bits of numbers. AND keeps a bit only where both numbers have it, OR where either has it, and XOR where exactly one has it. A left shift by n multiplies by two n times and a right shift divides, dropping the remainder. Programmers use them for flags, masks and low level code. Inputs are whole numbers of zero or more.',
    steps: ['Enter numbers a and b.', 'Set the shift amount.', 'Read the table of results.'],
    faq: [
      [
        'What does XOR do?',
        'It sets a bit when the two inputs differ and clears it when they match. Applying XOR with the same value twice gives back the original, which is why it is used in simple ciphers.',
      ],
      [
        'Why is a left shift a multiplication?',
        'Each shift moves every bit one place up, which doubles the value. Shifting 12 left by one gives 24, and by two gives 48.',
      ],
      [
        'How are flags stored with bits?',
        'Each option takes one bit, so a number can carry many yes-or-no settings. AND with a mask tests one flag, and OR sets it.',
      ],
      [
        'Are negative numbers supported?',
        "No. This tool works with whole numbers of zero or more. Negative values need a chosen word size and two's complement rules, which vary between languages.",
      ],
    ],
    fields: [f.text('a', 'Number a', '12'), f.text('b', 'Number b', '10'), f.num('n', 'Shift by', 1, { min: 0, max: 32, step: 1 })],
    run: (v) => {
      if (!/^\d{1,18}$/.test(v.a.trim()) || !/^\d{1,18}$/.test(v.b.trim())) return [msg('error', 'Enter whole numbers of zero or more, up to 18 digits.')];
      const [a, b] = [BigInt(v.a.trim()), BigInt(v.b.trim())];
      const n = BigInt(Math.min(32, Math.max(0, Math.floor(num(v.n)) || 0)));
      const row = (label: string, r: bigint): string[] => [label, r.toString(10), r.toString(2)];
      return [
        {
          kind: 'table',
          head: ['Operation', 'Decimal', 'Binary'],
          rows: [
            row('a', a),
            row('b', b),
            row('a AND b', a & b),
            row('a OR b', a | b),
            row('a XOR b', a ^ b),
            row(`a << ${n}`, a << n),
            row(`a >> ${n}`, a >> n),
          ],
        },
      ];
    },
    checks: [
      { includes: ['a AND b\t8\t1000', 'a OR b\t14\t1110', 'a XOR b\t6\t110', 'a << 1\t24\t11000', 'a >> 1\t6\t110'] },
      { values: { a: '-1' }, includes: ['whole numbers'] },
    ],
    related: ['base-converter-table', 'binary-text-converter'],
  }),
  DEV({
    slug: 'ip-to-integer',
    name: 'IP Address to Integer Converter',
    title: 'IP Address to Integer: IPv4 as Decimal, Hex and Binary',
    desc: 'Convert an IPv4 address to its integer, hexadecimal and binary forms, or turn an integer back into dotted form. Free, private and instant.',
    lead: 'Enter a dotted IPv4 address or a single integer and see the other forms.',
    about:
      'An IPv4 address is a 32 bit number written as four bytes. Databases often store it as one integer, which makes range checks and sorting simple. The tool turns 192.168.1.1 into 3232235777, with its hex form and its bytes in binary, and reads an integer back into the dotted form. Type either kind of value and the tool detects which you gave.',
    steps: ['Type an IPv4 address or an integer.', 'Read the other forms.', 'Copy the one you need.'],
    faq: [
      [
        'Why store addresses as integers?',
        'An integer takes four bytes, sorts correctly and lets you test whether an address lies in a range with a simple comparison, which is faster than comparing text.',
      ],
      [
        'How is the integer worked out?',
        'Each part is a byte, so the value is the first part times 16,777,216, plus the second times 65,536, plus the third times 256, plus the fourth.',
      ],
      [
        'What is the largest value?',
        '4,294,967,295, which is 255.255.255.255. Anything above that is not a valid IPv4 integer and is reported as out of range.',
      ],
      ['Does it handle IPv6?', 'No. IPv6 addresses are 128 bits long and do not fit in a normal integer, so they need a different tool.'],
    ],
    fields: [f.text('v', 'IPv4 address or integer', '192.168.1.1')],
    run: (v) => {
      const s = v.v.trim();
      let n: number;
      if (s.includes('.')) {
        const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
        if (!m || m.slice(1).some((x) => Number(x) > 255)) return [msg('error', 'Write an address such as 192.168.1.1, with each part 0 to 255.')];
        n = ((Number(m[1]) << 24) | (Number(m[2]) << 16) | (Number(m[3]) << 8) | Number(m[4])) >>> 0;
      } else {
        if (!/^\d{1,10}$/.test(s) || Number(s) > 4294967295) return [msg('error', 'An IPv4 integer is a whole number from 0 to 4294967295.')];
        n = Number(s);
      }
      const parts = [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
      return [
        stats(
          ['Dotted', parts.join('.')],
          ['Integer', String(n)],
          ['Hexadecimal', n.toString(16).padStart(8, '0')],
          ['Binary', parts.map((p) => p.toString(2).padStart(8, '0')).join('.')],
        ),
      ];
    },
    checks: [
      { includes: ['Integer: 3232235777', 'Hexadecimal: c0a80101', 'Binary: 11000000.10101000.00000001.00000001'] },
      { values: { v: '3232235777' }, includes: ['Dotted: 192.168.1.1'] },
      { values: { v: '4294967296' }, includes: ['0 to 4294967295'] },
      { values: { v: '256.1.1.1' }, includes: ['0 to 255'] },
    ],
    related: ['cidr-calculator', 'ip-address-validator'],
  }),
  DEV({
    slug: 'gitignore-generator',
    name: 'Gitignore Generator',
    title: 'Gitignore Generator: A .gitignore for Your Project Type',
    desc: 'Build a .gitignore file for Node, Python, operating systems, editors and environment files by ticking what you use. Free, private and instant.',
    lead: 'Tick the tools you use and copy a ready .gitignore file.',
    about:
      'A .gitignore file tells Git which files never to track, such as installed packages, build output, editor settings and secret environment files. Tick the languages, systems and editors you use and the tool joins the matching blocks, each under a comment. The lists are short, common starting points, so add any folder specific to your project afterwards.',
    steps: ['Tick what applies to your project.', 'Read the file.', 'Save it as .gitignore in the project root.'],
    faq: [
      [
        'Why ignore node_modules?',
        'It holds installed packages that can be rebuilt from package.json, and it is huge. Tracking it bloats the repository and causes needless conflicts.',
      ],
      [
        'Should I commit the .env file?',
        'No. It holds secrets such as keys and passwords. Commit a .env.example with empty values instead, so others know which variables are needed.',
      ],
      [
        'What if a file is already tracked?',
        'Ignoring does not remove it. Run git rm --cached on the file first, then commit, and the ignore rule will take over from then on.',
      ],
      [
        'Can I ignore files only on my machine?',
        'Yes. Put the patterns in .git/info/exclude, or in a global ignore file, so they are not shared with the rest of the team.',
      ],
    ],
    fields: [
      f.check('node', 'Node.js', true),
      f.check('python', 'Python'),
      f.check('macos', 'macOS', true),
      f.check('windows', 'Windows'),
      f.check('jetbrains', 'JetBrains IDEs'),
      f.check('vscode', 'Visual Studio Code', true),
      f.check('env', 'Environment files', true),
    ],
    run: (v) => {
      const blocks: [string, string, string][] = [
        ['node', 'Node.js', 'node_modules/\nnpm-debug.log*\ndist/\ncoverage/'],
        ['python', 'Python', '__pycache__/\n*.pyc\n.venv/\n*.egg-info/'],
        ['macos', 'macOS', '.DS_Store\n.AppleDouble'],
        ['windows', 'Windows', 'Thumbs.db\nDesktop.ini\n$RECYCLE.BIN/'],
        ['jetbrains', 'JetBrains', '.idea/\n*.iml'],
        ['vscode', 'Visual Studio Code', '.vscode/*\n!.vscode/settings.json'],
        ['env', 'Environment files', '.env\n.env.local\n!.env.example'],
      ];
      const on = blocks.filter(([k]) => isOn(v[k]));
      return on.length ? [out(on.map(([, t, body]) => `# ${t}\n${body}`).join('\n\n'), '.gitignore', 12)] : [msg('info', 'Tick at least one option.')];
    },
    checks: [
      { includes: ['# Node.js\nnode_modules/', '# macOS\n.DS_Store', '# Environment files\n.env\n.env.local\n!.env.example'] },
      { values: { python: 'true', node: 'false' }, includes: ['__pycache__/'] },
    ],
    related: ['htaccess-redirect-generator', 'robots-txt-generator'],
  }),
];

export const GENERATORS_D = [
  GEN({
    slug: 'sequence-generator',
    name: 'Number Sequence Generator',
    title: 'Number Sequence Generator: Arithmetic, Geometric and Fibonacci',
    desc: 'Generate arithmetic, geometric or Fibonacci sequences from a start value, step or ratio and length, with the sum. Free, private and instant.',
    lead: 'List the terms of a number sequence and see their sum.',
    about:
      'An arithmetic sequence adds the same step each time, so 1, 4, 7 and 10 step by three. A geometric sequence multiplies by the same ratio, so 2, 6 and 18 have a ratio of three. The Fibonacci sequence adds the two previous terms and starts 0, 1, 1, 2. Choose the type, the start and the length, and read the terms and their total.',
    steps: ['Choose the kind of sequence.', 'Enter the start, step or ratio and the length.', 'Copy the terms.'],
    faq: [
      [
        'What is the difference between the sequences?',
        'Arithmetic ones grow by adding, geometric ones by multiplying, and Fibonacci terms by adding the last two. Geometric growth is by far the fastest.',
      ],
      [
        'Does Fibonacci use my start value?',
        'No. The classic sequence always starts 0, 1, so the start and step boxes are ignored for it. Only the length matters.',
      ],
      [
        'How long can a sequence be?',
        'Up to 50 terms. Geometric and Fibonacci values grow quickly and very large ones switch to scientific notation to stay readable.',
      ],
      ['Where are sequences used?', 'In maths homework, in saving plans, in testing patterns in code and as the basis for simple growth models.'],
    ],
    fields: [
      f.select('kind', 'Type', 'arith', [
        ['arith', 'Arithmetic (add a step)'],
        ['geo', 'Geometric (multiply by a ratio)'],
        ['fib', 'Fibonacci'],
      ]),
      f.num('start', 'First term', 1, { step: 1 }),
      f.num('step', 'Step or ratio', 3, { step: 1 }),
      f.num('n', 'Number of terms', 5, { min: 1, max: 50, step: 1 }),
    ],
    run: (v) => {
      const [s, d] = [num(v.start), num(v.step)];
      const n = Math.min(50, Math.max(1, Math.floor(num(v.n)) || 5));
      if (!Number.isFinite(s) || !Number.isFinite(d)) return [msg('error', 'Enter numbers for the start and the step.')];
      const t: number[] = [];
      for (let i = 0; i < n; i++) t.push(v.kind === 'fib' ? (i < 2 ? i : t[i - 1] + t[i - 2]) : v.kind === 'geo' ? (i ? t[i - 1] * d : s) : s + d * i);
      const sum = t.reduce((a, b) => a + b, 0);
      return [
        stats(['Terms', String(n)], ['Sum', String(Number(sum.toPrecision(15)))]),
        out(t.map((x) => String(Number(x.toPrecision(15)))).join(', '), 'Sequence', 3),
      ];
    },
    checks: [
      { includes: ['Sum: 35', '1, 4, 7, 10, 13'] },
      { values: { kind: 'geo', start: '2', step: '3', n: '4' }, includes: ['2, 6, 18, 54', 'Sum: 80'] },
      { values: { kind: 'fib', n: '8' }, includes: ['0, 1, 1, 2, 3, 5, 8, 13', 'Sum: 33'] },
    ],
    related: ['random-number-generator', 'number-list-statistics'],
  }),
];

export const SECURITY_E = [
  SECURITY({
    slug: 'rail-fence-cipher',
    name: 'Rail Fence Cipher',
    title: 'Rail Fence Cipher: Zigzag Transposition Encoder and Decoder',
    desc: 'Encrypt and decrypt text with the rail fence cipher by writing it in a zigzag across a chosen number of rails. Free, private and instant.',
    lead: 'Scramble text by writing it in a zigzag over several rails, or unscramble it again.',
    about:
      'The rail fence cipher is a transposition cipher: the letters stay the same but their order changes. The message is written diagonally down and up across a set number of rails, then read off row by row. To decode, the same zigzag is used to put the letters back. It is an old puzzle cipher and gives no real security today.',
    steps: ['Choose encrypt or decrypt.', 'Set the number of rails.', 'Paste your text and copy the result.'],
    faq: [
      [
        'How does the zigzag work?',
        'With three rails the letters go down rails one, two, three, then back up two, one, and repeat. Reading the rails in order gives the ciphertext.',
      ],
      [
        'Is the rail fence cipher secure?',
        'No. There are only a few possible rail counts, so anyone can try them all in seconds. It is a classroom and puzzle cipher.',
      ],
      [
        'What is the difference from Caesar?',
        'The Caesar cipher substitutes letters, changing what they are. The rail fence cipher transposes them, keeping the same letters in a new order.',
      ],
      [
        'Are spaces kept?',
        'Yes. Every character, including spaces and punctuation, is placed on the rails, so decoding returns the text exactly as it was written.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'enc', [
        ['enc', 'Encrypt'],
        ['dec', 'Decrypt'],
      ]),
      f.num('rails', 'Rails', 3, { min: 2, max: 20, step: 1 }),
      f.area('t', 'Text', 'WEAREDISCOVEREDFLEEATONCE', { rows: 3, mono: true }),
    ],
    run: (v) => {
      const r = Math.min(20, Math.max(2, Math.floor(num(v.rails)) || 3));
      const chars = [...v.t];
      const rail = chars.map((_c, i) => {
        const p = i % (2 * (r - 1));
        return p < r ? p : 2 * (r - 1) - p;
      });
      const order = chars.map((_c, i) => i).sort((a, b) => rail[a] - rail[b] || a - b);
      if (v.mode === 'dec') {
        const res: string[] = [];
        order.forEach((pos, k) => {
          res[pos] = chars[k];
        });
        return [out(res.join(''), 'Plain text', 3)];
      }
      return [out(order.map((i) => chars[i]).join(''), 'Cipher text', 3)];
    },
    checks: [
      { includes: ['WECRLTEERDSOEEFEAOCAIVDEN'] },
      { values: { mode: 'dec', t: 'WECRLTEERDSOEEFEAOCAIVDEN' }, includes: ['WEAREDISCOVEREDFLEEATONCE'] },
      { values: { rails: '2', t: 'abcd' }, includes: ['acbd'] },
    ],
    related: ['caesar-cipher', 'atbash-cipher'],
  }),
  SECURITY({
    slug: 'affine-cipher',
    name: 'Affine Cipher',
    title: 'Affine Cipher: Encode and Decode With Two Keys',
    desc: 'Encrypt and decrypt text with the affine cipher, which maps each letter with a multiplier and a shift. Checks the key is valid. Free and private.',
    lead: 'Encode text with the formula (a x + b) mod 26, or decode it again.',
    about:
      'The affine cipher gives each letter a number from 0 to 25, multiplies it by a, adds b and takes the remainder after dividing by 26. The multiplier a must share no factor with 26, otherwise two letters would map to the same one and decoding would be impossible. With a equal to 1 it becomes a Caesar shift. It is a teaching cipher and offers no real secrecy.',
    steps: ['Choose encode or decode.', 'Enter the keys a and b.', 'Paste your text and copy the result.'],
    faq: [
      [
        'Which values of a are allowed?',
        'Only 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 and 25, the numbers with no common factor with 26. Others are rejected with a message.',
      ],
      [
        'How does decoding work?',
        'It uses the modular inverse of a. The tool finds the number that multiplies with a to give 1 modulo 26 and uses it to undo the encoding.',
      ],
      ['Are capitals and punctuation kept?', 'Letter case is kept, and characters that are not letters, such as spaces and digits, pass through unchanged.'],
      ['Is it secure?', 'No. There are only 312 keys, so a computer tries them all instantly, and letter frequencies also give it away. Use it for puzzles.'],
    ],
    fields: [
      f.select('mode', 'Action', 'enc', [
        ['enc', 'Encode'],
        ['dec', 'Decode'],
      ]),
      f.num('a', 'Key a (multiplier)', 5, { min: 1, max: 25, step: 1 }),
      f.num('b', 'Key b (shift)', 8, { min: 0, max: 25, step: 1 }),
      f.area('t', 'Text', 'AFFINE CIPHER', { rows: 3 }),
    ],
    run: (v) => {
      const [a, b] = [Math.floor(num(v.a)), Math.floor(num(v.b))];
      if (![1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25].includes(a))
        return [msg('error', 'Key a must have no common factor with 26 (coprime): 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 or 25.')];
      if (!(b >= 0 && b <= 25)) return [msg('error', 'Key b must be from 0 to 25.')];
      let inv = 1;
      while ((a * inv) % 26 !== 1) inv++;
      const res = [...v.t]
        .map((c) => {
          const code = c.charCodeAt(0);
          const base = code >= 65 && code <= 90 ? 65 : code >= 97 && code <= 122 ? 97 : 0;
          if (!base) return c;
          const x = code - base;
          return String.fromCharCode(base + (v.mode === 'dec' ? mod(inv * (x - b), 26) : mod(a * x + b, 26)));
        })
        .join('');
      return [out(res, 'Result', 3)];
    },
    checks: [
      { includes: ['IHHWVC SWFRCP'] },
      { values: { mode: 'dec', t: 'IHHWVC SWFRCP' }, includes: ['AFFINE CIPHER'] },
      { values: { a: '2' }, includes: ['no common factor with 26'] },
      { values: { a: '1', b: '3', t: 'abc' }, includes: ['def'] },
    ],
    related: ['caesar-cipher', 'rail-fence-cipher'],
  }),
];

export const TIME_E = [
  TIME({
    slug: 'sleep-cycle-calculator',
    name: 'Sleep Cycle Bedtime Calculator',
    title: 'Sleep Cycle Calculator: Bedtimes for Your Wake-Up Time',
    desc: 'Find bedtimes that let you wake at the end of a 90-minute sleep cycle, allowing 15 minutes to fall asleep. Free, private and instant.',
    lead: 'Enter the time you must wake up and see when to go to bed.',
    about:
      'Sleep runs in cycles of about 90 minutes, and many people feel groggier when woken in the middle of one. Counting back from your wake-up time in whole cycles, plus about fifteen minutes to fall asleep, gives bedtimes for three to six cycles. The cycle length varies between people and nights, so treat the times as a guide and not a rule.',
    steps: ['Enter your wake-up time.', 'Read the suggested bedtimes.', 'Pick the one that gives you enough sleep.'],
    faq: [
      [
        'How many cycles do I need?',
        'Most adults do well on five or six cycles, which is seven and a half to nine hours. Needs differ with age and health, so adjust to how you feel.',
      ],
      [
        'Is the 90-minute cycle exact?',
        'No. Cycles average about 90 minutes but range from 70 to 110 and change through the night, so the times are a rough guide.',
      ],
      ['Why add fifteen minutes?', 'It is the average time to fall asleep. If you drop off faster or slower, shift the bedtime by the difference.'],
      ['Is this medical advice?', 'No. It is a planning aid. Talk to a doctor if you often sleep badly or feel tired despite long nights in bed.'],
    ],
    fields: [f.text('wake', 'Wake-up time (24-hour clock)', '07:00')],
    run: (v) => {
      const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(v.wake.trim());
      if (!m) return [msg('error', 'Enter the time as hours:minutes on a 24-hour clock, for example 07:00.')];
      const wake = Number(m[1]) * 60 + Number(m[2]);
      const rows = [6, 5, 4, 3].map((c) => {
        const t = mod(wake - c * 90 - 15, 1440);
        return [`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, String(c), `${c * 1.5} hours`];
      });
      return [{ kind: 'table', head: ['Go to bed at', 'Cycles', 'Sleep'], rows }];
    },
    checks: [
      { includes: ['21:45\t6\t9 hours', '23:15\t5\t7.5 hours', '00:45\t4\t6 hours', '02:15\t3\t4.5 hours'] },
      { values: { wake: '25:00' }, includes: ['24-hour clock'] },
    ],
    related: ['hours-between-times', 'time-adder'],
  }),
  TIME({
    slug: 'seconds-to-time',
    name: 'Seconds to Days, Hours and Minutes',
    title: 'Seconds to Time Converter: Days, Hours, Minutes and Seconds',
    desc: 'Convert a number of seconds to days, hours, minutes and seconds, and to a clock format such as 26:03:04. Free, private and instant.',
    lead: 'Turn a count of seconds into a readable length of time.',
    about:
      'A large count of seconds is hard to picture. The tool divides it into days of 86,400 seconds, hours of 3,600, minutes of 60 and the seconds left over, and also shows the total as a clock reading in hours, minutes and seconds that can go beyond 24 hours. It suits log files, timers, video lengths and any figure given in plain seconds.',
    steps: ['Enter the number of seconds.', 'Read the breakdown.', 'Copy the form you need.'],
    faq: [
      [
        'How many seconds are in a day?',
        'There are 86,400: 24 hours of 3,600 seconds each. A week has 604,800 seconds and an average year about 31.6 million.',
      ],
      [
        'Why can the clock show more than 24 hours?',
        'The clock format counts total hours without rolling over to days, so 93,784 seconds appears as 26:03:04, which suits timers and durations.',
      ],
      ['Can I enter decimals?', 'The tool takes whole seconds. Round a fraction first, or multiply milliseconds by 0.001 and round, to get the whole seconds.'],
      [
        'What about leap seconds?',
        'They are ignored. Every minute here has exactly 60 seconds, as in most software, so results match what programs normally report.',
      ],
    ],
    fields: [f.text('s', 'Seconds', '93784')],
    run: (v) => {
      const raw = v.s.replace(/[,\s_]/g, '');
      if (!/^\d{1,12}$/.test(raw)) return [msg('error', 'Enter a whole number of seconds, zero or more.')];
      const n = Number(raw);
      const [d, h, m, s] = [Math.floor(n / 86400), Math.floor((n % 86400) / 3600), Math.floor((n % 3600) / 60), n % 60];
      return [
        stats(
          ['Duration', [plural(d, 'day'), plural(h, 'hour'), plural(m, 'minute'), plural(s, 'second')].join(' ')],
          ['Clock', `${Math.floor(n / 3600)}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`],
          ['Minutes in total', String(Number((n / 60).toFixed(2)))],
          ['Hours in total', String(Number((n / 3600).toFixed(2)))],
        ),
      ];
    },
    checks: [
      { includes: ['Duration: 1 day 2 hours 3 minutes 4 seconds', 'Clock: 26:03:04', 'Hours in total: 26.05'] },
      { values: { s: '60' }, includes: ['Duration: 0 days 0 hours 1 minute 0 seconds'] },
      { values: { s: 'abc' }, includes: ['whole number'] },
    ],
    related: ['duration-converter', 'time-adder'],
  }),
];

export const DESIGN_E = [
  DESIGN({
    slug: 'css-grid-generator',
    name: 'CSS Grid Generator',
    title: 'CSS Grid Generator: Columns, Rows and Gap',
    desc: 'Build the CSS for a grid container with a set number of columns and rows or a responsive auto-fit layout, and a gap. Free, private and instant.',
    lead: 'Choose the columns, rows and gap and copy the CSS for a grid.',
    about:
      'CSS Grid lays items out in rows and columns at once. The fixed layout makes a set number of equal columns and rows, using fr units that share the free space. The responsive layout creates as many columns as fit, each at least a minimum width, which suits card lists that should reflow on small screens. The tool writes the container CSS and you add the content.',
    steps: ['Choose a fixed or responsive layout.', 'Set the columns, rows, minimum width and gap.', 'Copy the CSS to your container.'],
    faq: [
      [
        'What does 1fr mean?',
        'One share of the free space. Three columns of 1fr are equal width, while 2fr and 1fr give the first column twice the width of the second.',
      ],
      [
        'What does auto-fit do?',
        'It makes as many columns as fit in the container, each at least the minimum width, and stretches them to fill the line. Cards then reflow without media queries.',
      ],
      ['Grid or flexbox?', 'Use grid when you control rows and columns together, and flexbox for a single row or column of items. Many pages use both.'],
      ['Is grid supported everywhere?', 'Yes. Every current browser has supported CSS Grid, including the gap property, for several years.'],
    ],
    fields: [
      f.select('mode', 'Layout', 'fixed', [
        ['fixed', 'Fixed columns and rows'],
        ['auto', 'Responsive (auto-fit)'],
      ]),
      f.num('cols', 'Columns', 3, { min: 1, max: 12, step: 1 }),
      f.num('rows', 'Rows', 2, { min: 1, max: 12, step: 1 }),
      f.num('min', 'Minimum column width (px, responsive)', 200, { min: 50, max: 800, step: 10 }),
      f.num('gap', 'Gap (px)', 16, { min: 0, max: 100, step: 1 }),
    ],
    run: (v) => {
      const [c, r, mn, g] = [
        Math.min(12, Math.max(1, Math.floor(num(v.cols)) || 3)),
        Math.min(12, Math.max(1, Math.floor(num(v.rows)) || 2)),
        Math.min(800, Math.max(50, Math.floor(num(v.min)) || 200)),
        Math.min(100, Math.max(0, Math.floor(num(v.gap)) || 0)),
      ];
      const css =
        v.mode === 'auto'
          ? `display: grid;\ngrid-template-columns: repeat(auto-fit, minmax(${mn}px, 1fr));\ngap: ${g}px;`
          : `display: grid;\ngrid-template-columns: repeat(${c}, 1fr);\ngrid-template-rows: repeat(${r}, auto);\ngap: ${g}px;`;
      return [out(css, 'CSS', 5)];
    },
    checks: [
      { includes: ['display: grid;\ngrid-template-columns: repeat(3, 1fr);\ngrid-template-rows: repeat(2, auto);\ngap: 16px;'] },
      { values: { mode: 'auto', min: '240' }, includes: ['repeat(auto-fit, minmax(240px, 1fr))'] },
    ],
    related: ['css-flexbox-generator', 'aspect-ratio-calculator'],
  }),
  DESIGN({
    slug: 'golden-ratio-calculator',
    name: 'Golden Ratio Calculator',
    title: 'Golden Ratio Calculator: Layout Sizes From Any Width',
    desc: 'Work out the golden ratio partner of any length, and how to split a length into golden parts, for layouts, type and logos. Free and instant.',
    lead: 'Enter a width or height and see the sizes that follow the golden ratio.',
    about:
      'The golden ratio is about 1.618, the number you get when a whole divided by its larger part equals the larger part divided by the smaller. Designers use it to choose proportions for layouts, column widths, type scales and logos. Enter a length to get it multiplied and divided by 1.618, and the two parts of a golden split of that length.',
    steps: ['Enter a length in any unit.', 'Read the related sizes.', 'Use them for widths, heights or type sizes.'],
    faq: [
      [
        'What is the golden ratio?',
        'About 1.6180339887. Two parts are in golden proportion when the larger over the smaller equals the whole over the larger. It is also the limit of Fibonacci ratios.',
      ],
      [
        'How do I use it in a layout?',
        'Make a main column and a sidebar in the ratio 1.618 to 1, so a 960 pixel wide page splits into roughly 593 and 367 pixels.',
      ],
      [
        'Is it better than other ratios?',
        'Not provably. Many pleasing designs follow it, but many do not, so treat it as a starting point and judge the result by eye.',
      ],
      [
        'Which unit should I use?',
        'Any. The ratio does not depend on the unit, so pixels, centimetres and points all work, and the results come back in the same unit.',
      ],
    ],
    fields: [f.num('x', 'Length', 600, { min: 0, step: 1 })],
    run: (v) => {
      const x = num(v.x);
      const phi = (1 + Math.sqrt(5)) / 2;
      if (!(x >= 0)) return [msg('error', 'Enter a length of zero or more.')];
      const long = x / phi;
      return [
        stats(
          ['Length × 1.618', (x * phi).toFixed(1)],
          ['Length ÷ 1.618', long.toFixed(1)],
          ['Golden split, longer part', long.toFixed(1)],
          ['Golden split, shorter part', (x - long).toFixed(1)],
        ),
      ];
    },
    checks: [
      { includes: ['Length × 1.618: 970.8', 'Length ÷ 1.618: 370.8', 'Golden split, shorter part: 229.2'] },
      { values: { x: '960' }, includes: ['Golden split, longer part: 593.3', 'Golden split, shorter part: 366.7'] },
    ],
    related: ['aspect-ratio-calculator', 'px-to-rem'],
  }),
];

export const BUSINESS_D = [
  BUSINESS({
    slug: 'meeting-cost-calculator',
    name: 'Meeting Cost Calculator',
    title: 'Meeting Cost Calculator: What Does a Meeting Really Cost?',
    desc: 'Work out the cost of a meeting from the number of people, their average hourly cost and the length, with the yearly cost if it repeats. Free.',
    lead: 'Enter attendees, hourly cost and length to see what the meeting costs.',
    about:
      'A meeting costs the combined time of everyone in it. Multiply the attendees by their average hourly cost and by the length in hours. If the meeting repeats every week, the yearly figure shows the real price of a standing meeting. Use the average fully loaded cost of an hour, including pay and overhead, and weigh the total against what the meeting achieves.',
    steps: ['Enter the number of attendees and the hourly cost.', 'Enter the length in minutes.', 'Read the cost, per minute and per year.'],
    faq: [
      [
        'Which hourly cost should I use?',
        'The average fully loaded cost, which is pay plus benefits and overhead. A rough rule is to take salary over 2,000 hours and multiply by 1.3.',
      ],
      [
        'Is a costly meeting always bad?',
        'No. A short, decisive meeting that saves days of emails is cheap at any price. The figure is a prompt to ask whether it is worth it.',
      ],
      [
        'How is the yearly cost worked out?',
        'The cost of one meeting times 52, for a meeting held once a week all year. Change the number mentally for other rhythms.',
      ],
      [
        'How can I cut the cost?',
        'Invite fewer people, set a shorter slot, share an agenda first and end when the decisions are made, not when the time is up.',
      ],
    ],
    fields: [
      f.num('n', 'Attendees', 6, { min: 1, step: 1 }),
      f.num('rate', 'Average cost per person per hour ($)', 60, { min: 0, step: 1 }),
      f.num('min', 'Length (minutes)', 60, { min: 1, step: 5 }),
    ],
    run: (v) => {
      const [n, r, m] = [num(v.n), num(v.rate), num(v.min)];
      if (!(n >= 1) || !(r >= 0) || !(m > 0)) return [msg('error', 'Enter at least one attendee, a cost of zero or more and a length above zero.')];
      const cost = (n * r * m) / 60;
      return [
        stats(['Cost of the meeting', `$${money(cost)}`], ['Cost per minute', `$${money(cost / m)}`], ['If held weekly for a year', `$${money(cost * 52)}`]),
      ];
    },
    checks: [
      { includes: ['Cost of the meeting: $360.00', 'Cost per minute: $6.00', 'If held weekly for a year: $18,720.00'] },
      { values: { n: '0' }, includes: ['at least one attendee'] },
    ],
    related: ['hourly-to-salary-converter', 'break-even-calculator'],
  }),
];

export const SOCIAL_C = [
  SOCIAL({
    slug: 'youtube-tags-counter',
    name: 'YouTube Tags Counter',
    title: 'YouTube Tags Counter: Check the 500 Character Limit',
    desc: 'Count the characters in your YouTube tags and see how much of the 500 character limit is left, with duplicates removed. Free and private.',
    lead: 'Paste your video tags, separated by commas, and check the limit.',
    about:
      'YouTube allows up to 500 characters in the tags of a video, counted including the commas between tags. The tool splits your list at the commas, trims spaces, removes repeats and counts the characters, so you can see how much room is left before you paste the tags into the upload form. Tags matter less than titles and descriptions, so use them for common misspellings and variants.',
    steps: ['Paste your tags separated by commas.', 'Read the count and the space left.', 'Remove any over the limit.'],
    faq: [
      [
        'What is the tag limit?',
        'Five hundred characters in total across all tags of a video, with the separating commas counted. A single tag cannot be longer than 30 characters.',
      ],
      [
        'Do tags help a video rank?',
        'Only a little. YouTube says tags are most useful for misspellings of your topic. The title, thumbnail and description matter far more.',
      ],
      ['Are duplicate tags removed?', 'Yes. The tool drops repeats regardless of capitals, so you do not waste characters on the same tag twice.'],
      [
        'How are multi-word tags counted?',
        'A tag of two words has the space counted as a character. YouTube may also wrap it in quotes, which can use two more, so leave a little spare room.',
      ],
    ],
    fields: [f.area('t', 'Tags (separated by commas)', 'calculator, free tools, maths', { rows: 3 })],
    run: (v) => {
      const seen = new Set<string>();
      const tags = v.t
        .split(',')
        .map((x) => x.trim())
        .filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()));
      if (!tags.length) return [msg('info', 'Paste your tags, separated by commas.')];
      const len = tags.join(',').length;
      const long = tags.filter((x) => x.length > 30);
      return [
        stats(['Tags', String(tags.length)], ['Characters', String(len)], ['Left of 500', String(500 - len)]),
        ...(len > 500 ? [msg('error', `You are ${len - 500} characters over the limit of 500.`)] : []),
        ...(long.length ? [msg('info', `Longer than 30 characters: ${long.join(', ')}`)] : []),
        out(tags.join(', '), 'Cleaned tags', 3),
      ];
    },
    checks: [
      { includes: ['Tags: 3', 'Characters: 27', 'Left of 500: 473', 'calculator, free tools, maths'] },
      { values: { t: 'a, A, b' }, includes: ['Tags: 2'] },
      { values: { t: 'x'.repeat(40) }, includes: ['Longer than 30 characters'] },
    ],
    related: ['hashtag-formatter', 'social-character-counter'],
  }),
];

export const FILES_D = [
  FILES({
    slug: 'file-path-parser',
    name: 'File Path Parser',
    title: 'File Path Parser: Split a Path Into Folder, Name and Extension',
    desc: 'Split a Windows or Unix file path into its folder, file name, base name and extension. Free, private and instant, nothing is uploaded.',
    lead: 'Paste a file path and see its parts.',
    about:
      'A path such as /home/ana/report.final.pdf has a folder, a file name and an extension. The tool splits on the last slash or backslash to find the folder and name, then on the last dot to find the extension, so a name with several dots keeps all but the last in its base name. A hidden file such as .bashrc has no extension, by convention.',
    steps: ['Paste a file path.', 'Read the folder, name and extension.', 'Copy the part you need.'],
    faq: [
      [
        'Which separators are supported?',
        'Both forward slashes, used by Linux, macOS and the web, and backslashes, used by Windows. A path may even mix them and still splits correctly.',
      ],
      [
        'What if the name has several dots?',
        'Only the last dot starts the extension. The file archive.tar.gz has the base name archive.tar and the extension gz.',
      ],
      [
        'Does a hidden file have an extension?',
        'Not by this rule. A name that starts with a dot and has no other dot, such as .gitignore, is treated as all name with no extension.',
      ],
      ['Does the tool check the file exists?', 'No. It only reads the text you give it, so it works with any path, real or not, and never touches your files.'],
    ],
    fields: [f.text('p', 'File path', '/home/ana/report.final.pdf')],
    run: (v) => {
      const p = v.p.trim();
      if (!p) return [msg('info', 'Paste a file path.')];
      const i = Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\'));
      const dir = i > 0 ? p.slice(0, i) : i === 0 ? p[0] : '';
      const name = p.slice(i + 1);
      const dot = name.lastIndexOf('.');
      return [
        stats(
          ['Directory', dir || '(none)'],
          ['File name', name || '(none)'],
          ['Base name', dot > 0 ? name.slice(0, dot) : name || '(none)'],
          ['Extension', dot > 0 ? name.slice(dot + 1) : '(none)'],
        ),
      ];
    },
    checks: [
      { includes: ['Directory: /home/ana', 'File name: report.final.pdf', 'Base name: report.final', 'Extension: pdf'] },
      { values: { p: 'C:\\Users\\Ana\\a.txt' }, includes: ['Directory: C:\\Users\\Ana', 'Extension: txt'] },
      { values: { p: '.gitignore' }, includes: ['Extension: (none)', 'Directory: (none)'] },
    ],
    related: ['filename-sanitizer', 'file-extension-lookup'],
  }),
];

export const DATA_E = [
  DATA({
    slug: 'ascii-bar-chart',
    name: 'Text Bar Chart Generator',
    title: 'Text Bar Chart Generator: Make a Bar Chart From Numbers',
    desc: 'Turn lines of label and number pairs into a bar chart made of text characters, to paste into emails, code comments and READMEs. Free and private.',
    lead: 'Paste label and value pairs and get a bar chart you can paste anywhere.',
    about:
      'Each line holds a label, a comma and a number. The longest bar is scaled to the width you choose and the others are drawn in proportion, using a hash sign for each unit of width. Because the chart is plain text, it survives in places that cannot show images, such as terminal output, code comments, commit messages and plain text emails. Values must be zero or more.',
    steps: ['Enter label, comma, value on each line.', 'Set the width of the longest bar.', 'Copy the chart.'],
    faq: [
      [
        'How are bars scaled?',
        'The largest value gets the full width and every other bar is its share of that, rounded to a whole character, so differences smaller than one character may not show.',
      ],
      [
        'Which characters are used?',
        'A hash sign, which looks right in any font. Plain text charts use fixed-width fonts, so view the result in a code block for correct alignment.',
      ],
      ['Can I chart negative numbers?', 'No. Values must be zero or more. For data that goes below zero, use a spreadsheet chart.'],
      [
        'Where is a text chart useful?',
        'In README files, issue comments, chat messages and terminals, anywhere a small picture of numbers helps and images are not allowed.',
      ],
    ],
    fields: [
      f.area('t', 'Label, value (one per line)', 'Apples,5\nPears,3', { rows: 5, mono: true }),
      f.num('w', 'Width of the longest bar', 20, { min: 5, max: 80, step: 1 }),
    ],
    run: (v) => {
      const rows = v.t
        .split(/\r?\n/)
        .filter((l) => l.trim())
        .map((l) => {
          const i = l.lastIndexOf(',');
          return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
        });
      if (!rows.length) return [msg('info', 'Enter some label and value pairs.')];
      if (rows.some(([label, val]) => !label || !/^\d+(\.\d+)?$/.test(val)))
        return [msg('error', 'Write each line as a label, a comma and a number of zero or more, for example Apples,5.')];
      const w = Math.min(80, Math.max(5, Math.floor(num(v.w)) || 20));
      const max = Math.max(...rows.map(([, val]) => Number(val)), 0);
      const pad = Math.max(...rows.map(([label]) => label.length));
      return [
        out(
          rows.map(([label, val]) => `${label.padEnd(pad)} | ${'#'.repeat(max ? Math.round((Number(val) / max) * w) : 0)} ${val}`).join('\n'),
          'Chart',
          rows.length + 1,
        ),
      ];
    },
    checks: [{ includes: ['Apples | #################### 5', 'Pears  | ############ 3'] }, { values: { t: 'a,-1' }, includes: ['zero or more'] }],
    related: ['number-list-statistics', 'markdown-table-generator'],
  }),
];
