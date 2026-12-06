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
const money = (n: number): string =>
  `${n < 0 ? '-' : ''}$${Math.abs(n)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const commas = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const words = (s: string): string[] =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
const dateField = (name: string, label: string, def: string): ToolField => ({ name, label, type: 'date', default: def }) as ToolField;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const parseDate = (s: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCMonth() === Number(m[2]) - 1 ? d : null;
};
const isoDate = (d: Date): string => d.toISOString().slice(0, 10);

export const TEXT_T = [
  TEXT({
    slug: 'consonant-counter',
    name: 'Consonant Counter',
    title: 'Consonant Counter: Count Consonants, Vowels and Letters',
    desc: 'Count the consonants and vowels in a text, with the total number of letters, ignoring digits, spaces and punctuation. Free and instant.',
    lead: 'Paste text to see how many of its letters are consonants and how many are vowels.',
    about:
      'Every letter of the English alphabet is either a vowel or a consonant. The five vowels are a, e, i, o and u, and the other twenty-one letters are consonants, with the letter y counted as a consonant here. The tool counts both kinds in your text and the total number of letters, and ignores digits, spaces and punctuation. Word games, phonics lessons and cipher puzzles often need these counts. Accented letters are counted by their base letter.',
    steps: ['Paste your text.', 'Read the consonant, vowel and letter counts.', 'Use the ratio for puzzles, games or lessons.'],
    faq: [
      [
        'Which letters are consonants?',
        'Every letter except a, e, i, o and u. That includes y, which sometimes sounds like a vowel but is classed as a consonant by this tool.',
      ],
      [
        'Are capital letters counted?',
        'Yes. Upper and lower case letters are treated alike, so a capital A is a vowel and a capital B is a consonant in the totals.',
      ],
      ['Does it count digits and symbols?', 'No. Only letters are counted, so numbers, spaces, emoji and punctuation do not change either total.'],
      [
        'What is the usual share of consonants?',
        'In ordinary English prose roughly three letters in five are consonants, so a result far from that may point to unusual text or a code.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Hello World', { rows: 4 })],
    run: (v) => {
      const letters = [...v.t.normalize('NFD').replace(/\p{M}/gu, '')].filter((c) => /[a-z]/i.test(c));
      if (!letters.length) return [msg('info', 'Paste some text with letters.')];
      const vow = letters.filter((c) => /[aeiou]/i.test(c)).length;
      return [
        stats(
          ['Consonants', String(letters.length - vow)],
          ['Vowels', String(vow)],
          ['Letters', String(letters.length)],
          ['Consonant share', `${r4(((letters.length - vow) / letters.length) * 100)}%`],
        ),
      ];
    },
    checks: [{ includes: ['Consonants: 7', 'Vowels: 3', 'Letters: 10', 'Consonant share: 70%'] }, { values: { t: '123' }, includes: ['with letters'] }],
    related: ['vowel-counter', 'vowel-remover'],
  }),
  TEXT({
    slug: 'duplicate-word-remover',
    name: 'Duplicate Word Remover',
    title: 'Duplicate Word Remover: Keep Each Word Only Once',
    desc: 'Remove repeated words from a text, keeping the first time each word appears and the original order. Free, private and instant.',
    lead: 'Paste text and keep only the first occurrence of every word.',
    about:
      'Keyword lists, tag lines and pasted notes often repeat the same words many times. The tool goes through your text from the start, keeps each word the first time it appears and drops every later copy, so the original order is preserved. Matching ignores case by default, so The and the count as the same word, and punctuation around a word is ignored when comparing. The result is a single line of the words that remain.',
    steps: ['Paste your text.', 'Choose whether case matters.', 'Copy the shortened text.'],
    faq: [
      [
        'Which copy of a repeated word is kept?',
        'The first one. Later copies are deleted, so the order of the words that remain is the same as in your original text.',
      ],
      [
        'Is matching case sensitive?',
        'Not unless you tick the option. By default The and the are the same word, and the form that appeared first is the one kept.',
      ],
      [
        'What happens to punctuation?',
        'Punctuation around a word is ignored when comparing, so cat, and cat match, and the punctuation of the first copy stays with the word.',
      ],
      ['Can I remove duplicate lines instead?', 'Yes, with the remove duplicate lines tool, which works on whole lines instead of single words.'],
    ],
    fields: [f.area('t', 'Text', 'the cat and the dog and the bird', { rows: 4 }), f.check('cs', 'Match case', false)],
    run: (v) => {
      const seen = new Set<string>();
      let removed = 0;
      const kept: string[] = [];
      for (const w of v.t.split(/\s+/).filter(Boolean)) {
        const key = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
        const k = isOn(v.cs) ? key : key.toLowerCase();
        if (k && seen.has(k)) {
          removed++;
          continue;
        }
        if (k) seen.add(k);
        kept.push(w);
      }
      return [stats(['Words removed', String(removed)], ['Words kept', String(kept.length)]), out(kept.join(' '), 'Result', 3)];
    },
    checks: [{ includes: ['Words removed: 3', 'Words kept: 5', 'the cat and dog bird'] }, { values: { t: 'Go go GO', cs: 'true' }, includes: ['Go go GO'] }],
    related: ['remove-duplicate-lines', 'duplicate-word-finder'],
  }),
  TEXT({
    slug: 'letter-sorter',
    name: 'Letter Sorter',
    title: 'Letter Sorter: Put the Letters of Each Word in Order',
    desc: 'Sort the letters inside every word alphabetically, from a to z or from z to a, which is useful for anagram checks. Free and instant.',
    lead: 'Paste words and sort the letters inside each one.',
    about:
      'Sorting the letters of a word puts them in alphabetical order, so listen becomes eilnst. Two words are anagrams exactly when their sorted letters are the same, which makes this a quick way to check an anagram by eye or to build a key for grouping anagrams in a word list. You can sort from a to z or from z to a. Spaces and line breaks stay where they are, and capital letters sort together with their lower case forms.',
    steps: ['Paste your words.', 'Choose the order.', 'Copy the sorted words.'],
    faq: [
      [
        'How does sorting help with anagrams?',
        'Two words are anagrams when they use exactly the same letters, so their sorted forms match. Listen and silent both sort to eilnst.',
      ],
      [
        'Are capital letters sorted separately?',
        'No. Letters are compared without regard to case, so a capital A sorts beside a small a, though each keeps its original form.',
      ],
      ['What about digits and symbols?', 'They are sorted with the letters according to their position in the character set, with digits before letters.'],
      [
        'Does it sort the words themselves?',
        'No. It sorts the letters inside each word and leaves the words where they are. Use the sort words tool to reorder the words.',
      ],
    ],
    fields: [
      f.area('t', 'Words', 'hello world', { rows: 3 }),
      f.select('o', 'Order', 'asc', [
        ['asc', 'A to Z'],
        ['desc', 'Z to A'],
      ]),
    ],
    run: (v) => {
      const cmp = (a: string, b: string): number => a.toLowerCase().localeCompare(b.toLowerCase()) || a.localeCompare(b);
      return [
        out(
          v.t
            .split(/(\s+)/)
            .map((w) => (/\S/.test(w) ? [...w].sort(v.o === 'desc' ? (a, b) => cmp(b, a) : cmp).join('') : w))
            .join(''),
          'Sorted letters',
          3,
        ),
      ];
    },
    checks: [
      { includes: ['ehllo dlorw'] },
      { values: { o: 'desc' }, includes: ['ollhe wrold'] },
      { values: { t: 'listen silent' }, includes: ['eilnst eilnst'] },
    ],
    related: ['anagram-checker', 'sort-words'],
  }),
];

export const DEVELOPER_R = [
  DEV({
    slug: 'decimal-to-binary-converter',
    name: 'Decimal to Binary Converter',
    title: 'Decimal to Binary Converter With Octal and Hex',
    desc: 'Convert a whole decimal number to binary, octal and hexadecimal, with the number of bits it needs. Handles very large values. Free and instant.',
    lead: 'Enter a whole number to see it in binary, octal and hexadecimal.',
    about:
      'Computers store numbers in binary, using only the digits 0 and 1, and programmers often write the same value in octal or hexadecimal because they are shorter to read. To convert a decimal number to binary you divide by 2 again and again and read the remainders backwards. The tool does this for any whole number, even very large ones, and shows the octal and hexadecimal forms and how many bits the value needs. Negative numbers and fractions are not supported.',
    steps: ['Enter a whole number of zero or more.', 'Read the binary, octal and hexadecimal forms.', 'Copy the one you need.'],
    faq: [
      [
        'How do I convert by hand?',
        'Divide by 2 repeatedly and write down each remainder. Read the remainders from last to first, and that is the binary number.',
      ],
      [
        'Why is hexadecimal used?',
        'One hex digit stands for exactly four bits, so a long binary number becomes a short, readable string, which is why colours and memory addresses use it.',
      ],
      [
        'How many bits does a number need?',
        'The count of binary digits it has. Numbers up to 255 fit in 8 bits, up to 65,535 in 16 bits and up to 4,294,967,295 in 32 bits.',
      ],
      [
        'Can I convert negative numbers?',
        "Not here. Negative numbers are stored with a scheme such as two's complement, whose result depends on how many bits are chosen.",
      ],
    ],
    fields: [f.text('n', 'Decimal number', '255')],
    run: (v) => {
      const t = v.n.trim().replace(/[,_\s]/g, '');
      if (!/^\d+$/.test(t)) return [msg('error', 'Enter a whole number made of digits, zero or more.')];
      const b = BigInt(t);
      return [stats(['Binary', b.toString(2)], ['Octal', b.toString(8)], ['Hexadecimal', b.toString(16)], ['Bits needed', String(b.toString(2).length)])];
    },
    checks: [
      { includes: ['Binary: 11111111', 'Octal: 377', 'Hexadecimal: ff', 'Bits needed: 8'] },
      { values: { n: '0' }, includes: ['Binary: 0', 'Bits needed: 1'] },
      { values: { n: '-5' }, includes: ['whole number'] },
    ],
    related: ['base-converter-table', 'binary-text-converter'],
  }),
  DEV({
    slug: 'content-security-policy-builder',
    name: 'Content Security Policy Builder',
    title: 'Content Security Policy Builder: Write a CSP Header',
    desc: 'Build a Content-Security-Policy header from the hosts your site loads scripts, styles, images and connections from. Free, private and instant.',
    lead: 'List the outside hosts your pages use to get a ready Content-Security-Policy header.',
    about:
      'A Content Security Policy tells the browser which sources a page may load scripts, styles, images and connections from, which blocks most injected script attacks. This builder starts from a strict base of the same site only, then adds the hosts you list for each kind, blocks plugins, restricts the base address and can forbid framing. It does not allow inline scripts. Test the header in report-only mode first, since a policy that is too tight breaks pages.',
    steps: ['List the outside hosts for each kind, separated by spaces.', 'Choose the extra options.', 'Copy the header and try it in report-only mode.'],
    faq: [
      [
        'What does self mean?',
        'Only the same scheme, host and port as the page. Anything not listed, including other subdomains, is blocked unless you add its host.',
      ],
      [
        'Why test in report-only mode?',
        'The header named Content-Security-Policy-Report-Only logs violations without blocking anything, so you can find missing hosts before the policy goes live.',
      ],
      ['Are inline scripts allowed?', 'No, and that is the point. Move scripts to files, or use a nonce or hash for the few that must stay inline.'],
      [
        'What does frame-ancestors do?',
        'It controls which sites may put your page in a frame. Setting it to none stops other sites embedding your page, which defends against clickjacking.',
      ],
    ],
    fields: [
      f.text('script', 'Script hosts', 'https://cdn.example.com'),
      f.text('style', 'Style hosts', ''),
      f.text('img', 'Image hosts', 'https://images.example.com'),
      f.text('connect', 'Connection hosts (fetch, XHR)', ''),
      f.check('noframe', 'Forbid framing (frame-ancestors none)', true),
      f.check('https', 'Upgrade insecure requests', true),
    ],
    run: (v) => {
      const host = (s: string): string[] | null => {
        const t = s.split(/\s+/).filter(Boolean);
        return t.every((x) => /^(https?:\/\/)?[\w.*-]+(:\d+)?(\/\S*)?$/.test(x)) ? t : null;
      };
      const [sc, st, im, cn] = [host(v.script), host(v.style), host(v.img), host(v.connect)];
      if (!sc || !st || !im || !cn) return [msg('error', 'Each host must look like https://example.com, with no quotes or spaces inside.')];
      const d = (name: string, extra: string, more: string[]): string => `${name} ${["'self'", extra, ...more].filter(Boolean).join(' ')}`;
      const parts = [
        "default-src 'self'",
        d('script-src', '', sc),
        d('style-src', '', st),
        d('img-src', 'data:', im),
        d('connect-src', '', cn),
        "object-src 'none'",
        "base-uri 'self'",
      ];
      if (isOn(v.noframe)) parts.push("frame-ancestors 'none'");
      if (isOn(v.https)) parts.push('upgrade-insecure-requests');
      return [out(`Content-Security-Policy: ${parts.join('; ')}`, 'Header', 6)];
    },
    checks: [
      {
        includes: [
          "script-src 'self' https://cdn.example.com;",
          "img-src 'self' data: https://images.example.com;",
          "object-src 'none'",
          "frame-ancestors 'none'",
          'upgrade-insecure-requests',
        ],
      },
      { values: { script: "'unsafe-inline'" }, includes: ['https://example.com'] },
    ],
    related: ['cache-control-builder', 'http-header-parser'],
  }),
  DEV({
    slug: 'json-to-env',
    name: 'JSON to .env Converter',
    title: 'JSON to .env Converter: Turn JSON Settings Into Variables',
    desc: 'Convert a JSON object into KEY=value lines for a .env file, flattening nested keys with underscores in capitals. Free, private and instant.',
    lead: 'Paste a JSON object and get environment variable lines.',
    about:
      'Many apps read settings from environment variables, listed one per line in a .env file, while other tools keep the same settings as JSON. The tool turns a JSON object into KEY=value lines. Nested objects are flattened by joining the keys with underscores, every key is put in capitals and anything that is not a letter or digit becomes an underscore. Values that contain spaces or special characters are put in double quotes, and arrays are joined with commas.',
    steps: ['Paste your JSON object.', 'Read the variable lines.', 'Save them in a .env file, and keep the file out of version control.'],
    faq: [
      [
        'How are nested keys named?',
        'The path is joined with underscores in capitals, so a host inside db becomes DB_HOST. Keep key names short to keep variable names readable.',
      ],
      [
        'How are arrays written?',
        'Items are joined with commas on one line, so a list of two names becomes a single comma separated value that your program must split.',
      ],
      ['When are values quoted?', 'Whenever they contain a space, a hash sign, a quote or an equals sign, so that the file is read the way you meant.'],
      [
        'Should I commit a .env file?',
        'No. It usually holds secrets such as passwords and keys, so add it to .gitignore and share a template with empty values instead.',
      ],
    ],
    fields: [f.area('j', 'JSON', '{"db":{"host":"localhost","port":5432},"debug":true}', { rows: 6, mono: true })],
    run: (v) => {
      let d: unknown;
      try {
        d = JSON.parse(v.j);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      if (!d || typeof d !== 'object' || Array.isArray(d)) return [msg('error', 'The top level must be a JSON object.')];
      const lines: string[] = [];
      const walk = (x: unknown, path: string): void => {
        if (x && typeof x === 'object' && !Array.isArray(x)) {
          for (const [k, val] of Object.entries(x as Record<string, unknown>)) walk(val, path ? `${path}_${k}` : k);
          return;
        }
        const val = Array.isArray(x) ? x.map(String).join(',') : x === null ? '' : String(x);
        lines.push(`${path.replace(/[^A-Za-z0-9]+/g, '_').toUpperCase()}=${/[\s#"'=]/.test(val) ? `"${val.replace(/"/g, '\\"')}"` : val}`);
      };
      walk(d, '');
      return lines.length ? [out(lines.join('\n'), '.env', 8)] : [msg('info', 'The object is empty.')];
    },
    checks: [
      { includes: ['DB_HOST=localhost\nDB_PORT=5432\nDEBUG=true'] },
      { values: { j: '{"app name":"My App"}' }, includes: ['APP_NAME="My App"'] },
      { values: { j: '[1]' }, includes: ['JSON object'] },
    ],
    related: ['env-to-json', 'constant-case-converter'],
  }),
  DEV({
    slug: 'conventional-commit-checker',
    name: 'Conventional Commit Checker',
    title: 'Conventional Commit Checker: Is Your Commit Message Valid?',
    desc: 'Check a Git commit message against the Conventional Commits format, with type, scope, breaking change mark and header length. Free and instant.',
    lead: 'Paste a commit message header to see whether it follows the Conventional Commits format.',
    about:
      'Conventional Commits is a convention for commit messages that makes history readable and lets tools build change logs and version numbers automatically. A header looks like type, an optional scope in brackets, an optional exclamation mark for a breaking change, a colon, a space and a short description. Allowed types here are feat, fix, docs, style, refactor, perf, test, build, ci, chore and revert. The tool checks the first line of your message and keeps it to 72 characters.',
    steps: ['Paste the first line of the message.', 'Read the verdict and the parts.', 'Fix the header and check again.'],
    faq: [
      [
        'What are the common types?',
        'Feat is a new feature, fix a bug fix, docs a documentation change, and refactor, perf, test, build, ci and chore cover other work such as code upkeep.',
      ],
      [
        'What does the exclamation mark mean?',
        'It marks a breaking change, one that makes existing users change something, and tools bump the major version number when they see it.',
      ],
      [
        'Why limit the header to 72 characters?',
        'Git tools and terminals show the first line in a narrow space, and short headers read well in logs, lists and pull request titles.',
      ],
      [
        'What is the scope?',
        'An optional word in brackets that says which part of the code changed, such as auth or parser, so readers can filter history by area.',
      ],
    ],
    fields: [f.text('m', 'Commit header', 'feat(auth): add login page')],
    run: (v) => {
      const h = v.m.split(/\r?\n/)[0].trimEnd();
      const m = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(?:\(([\w./-]+)\))?(!)?: (\S.*)$/.exec(h);
      if (!m)
        return [
          stats(['Valid', 'No'], ['Header length', String(h.length)]),
          msg('error', 'Use the form type(scope): description, with one of the allowed types, a colon and a space.'),
        ];
      const tooLong = h.length > 72;
      return [
        stats(
          ['Valid', tooLong ? 'No' : 'Yes'],
          ['Type', m[1]],
          ['Scope', m[2] ?? 'None'],
          ['Breaking change', m[3] ? 'Yes' : 'No'],
          ['Header length', String(h.length)],
        ),
        ...(tooLong ? [msg('error', 'Keep the header to 72 characters or fewer.')] : []),
      ];
    },
    checks: [
      { includes: ['Valid: Yes', 'Type: feat', 'Scope: auth', 'Breaking change: No'] },
      { values: { m: 'fix!: drop old API' }, includes: ['Valid: Yes', 'Breaking change: Yes', 'Scope: None'] },
      { values: { m: 'Fixed stuff' }, includes: ['Valid: No', 'type(scope): description'] },
    ],
    related: ['git-branch-name-generator', 'semver-bump'],
  }),
];

export const DATA_Q = [
  DATA({
    slug: 'proportion-solver',
    name: 'Proportion Solver',
    title: 'Proportion Solver: Find the Missing Number in a : b = c : x',
    desc: 'Solve a proportion by cross multiplication: if a is to b, then c is to what? Shows the answer and the steps. Free, private and instant.',
    lead: 'Enter three numbers of a proportion to find the fourth.',
    about:
      'A proportion says that two ratios are equal, such as 2 is to 3 as 10 is to x. It is the tool behind scaling recipes, reading maps and converting units. To solve it, multiply the two numbers on the diagonal that are both known and divide by the remaining known number: x equals b times c divided by a. With 2, 3 and 10 the missing number is 15. The first number must not be zero.',
    steps: ['Enter a, b and c.', 'Read the missing number x.', 'Check it by dividing both ratios.'],
    faq: [
      [
        'What does a proportion mean?',
        'That two ratios are equal. If 2 pencils cost 3 dollars, then 10 pencils cost the same ratio, and the missing price follows from the proportion.',
      ],
      [
        'What is cross multiplication?',
        'Multiplying the numerator of each ratio by the denominator of the other. In a over b equals c over x, the cross products a times x and b times c are equal.',
      ],
      [
        'Can I use it for recipes?',
        'Yes. If a recipe for 4 people uses 300 grams, set a to 4, b to 300 and c to the new number of people to get the new weight.',
      ],
      [
        'Does it work with decimals?',
        'Yes, with any numbers except a zero for a, since the proportion cannot be solved when the first ratio has nothing in its first place.',
      ],
    ],
    fields: [f.num('a', 'a', 2, { step: 1 }), f.num('b', 'b', 3, { step: 1 }), f.num('c', 'c', 10, { step: 1 })],
    run: (v) => {
      const [a, b, c] = [num(v.a), num(v.b), num(v.c)];
      if (![a, b, c].every(Number.isFinite) || a === 0) return [msg('error', 'Enter three numbers, with a that is not zero.')];
      return [stats(['Answer (x)', r4((b * c) / a)], ['Working', `x = (${r4(b)} × ${r4(c)}) ÷ ${r4(a)}`])];
    },
    checks: [{ includes: ['Answer (x): 15', 'Working: x = (3 × 10) ÷ 2'] }, { values: { a: '0' }, includes: ['not zero'] }],
    related: ['ratio-simplifier', 'unit-price-comparison'],
  }),
  DATA({
    slug: 'slope-calculator',
    name: 'Slope Calculator',
    title: 'Slope Calculator: Slope, Equation, Distance and Midpoint',
    desc: 'Work out the slope, line equation, y-intercept, distance and midpoint between two points on a plane. Free, private and instant.',
    lead: 'Enter two points to get the slope and the equation of the line through them.',
    about:
      'The slope of a line measures how steeply it rises, as the change in y divided by the change in x between two points. From the slope and one point you can write the line as y equals mx plus b, where b is the value of y when x is zero. The tool also gives the straight-line distance between the points and their midpoint. A vertical line has an undefined slope and the equation x equals a constant.',
    steps: ['Enter x and y for the first point.', 'Enter x and y for the second point.', 'Read the slope, equation, distance and midpoint.'],
    faq: [
      [
        'What does a slope of zero mean?',
        'The line is flat, with the same y value everywhere. Its equation is y equals a constant, and it is parallel to the x axis.',
      ],
      [
        'Why is a vertical line undefined?',
        'Because the change in x is zero, and dividing by zero has no value. Such a line is written as x equals a constant instead.',
      ],
      ['How is the distance found?', 'With the Pythagorean theorem: the square root of the squared change in x plus the squared change in y.'],
      ['What is the midpoint?', 'The point exactly halfway between the two, found by averaging the x values and averaging the y values.'],
    ],
    fields: [f.num('x1', 'x1', 1, { step: 1 }), f.num('y1', 'y1', 2, { step: 1 }), f.num('x2', 'x2', 3, { step: 1 }), f.num('y2', 'y2', 6, { step: 1 })],
    run: (v) => {
      const [x1, y1, x2, y2] = [num(v.x1), num(v.y1), num(v.x2), num(v.y2)];
      if (![x1, y1, x2, y2].every(Number.isFinite)) return [msg('error', 'Enter four numbers.')];
      if (x1 === x2 && y1 === y2) return [msg('error', 'The two points must be different.')];
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const mid = `(${r4((x1 + x2) / 2)}, ${r4((y1 + y2) / 2)})`;
      if (x1 === x2) return [stats(['Slope', 'Undefined (vertical line)'], ['Equation', `x = ${r4(x1)}`], ['Distance', r4(dist)], ['Midpoint', mid])];
      const m = (y2 - y1) / (x2 - x1);
      const b = y1 - m * x1;
      const eq =
        m === 0
          ? `y = ${r4(b)}`
          : `y = ${r4(m) === '1' ? '' : r4(m) === '-1' ? '-' : r4(m)}x${Math.abs(b) < 1e-12 ? '' : b < 0 ? ` - ${r4(-b)}` : ` + ${r4(b)}`}`;
      return [stats(['Slope', r4(m)], ['Y-intercept', r4(b)], ['Equation', eq], ['Distance', r4(dist)], ['Midpoint', mid])];
    },
    checks: [
      { includes: ['Slope: 2', 'Y-intercept: 0', 'Equation: y = 2x', 'Distance: 4.4721', 'Midpoint: (2, 4)'] },
      { values: { x2: '1', y2: '9' }, includes: ['Undefined (vertical line)', 'Equation: x = 1'] },
      { values: { x1: '0', y1: '1', x2: '2', y2: '0' }, includes: ['Equation: y = -0.5x + 1'] },
    ],
    related: ['linear-regression-calculator', 'pearson-correlation-calculator'],
  }),
  DATA({
    slug: 'sum-of-squares-calculator',
    name: 'Sum of Squares Calculator',
    title: 'Sum of Squares Calculator: Raw and Around the Mean',
    desc: 'Work out the sum of squares of a list of numbers, both the raw sum of squared values and the sum of squared deviations from the mean. Free.',
    lead: 'Paste numbers to get their sum, the sum of squares and the sum of squared deviations.',
    about:
      "Two different quantities are called a sum of squares. The raw sum of squares adds up each value multiplied by itself. The sum of squared deviations, the one used in variance and regression, adds up each value's squared distance from the mean. For 1, 2, 3 and 4 the raw sum is 30 and the squared deviations add up to 5. Dividing the second by the count, or by the count minus one, gives the variance.",
    steps: ['Paste your numbers.', 'Read both sums of squares.', 'Divide the deviation sum by n or n minus 1 for the variance.'],
    faq: [
      [
        'Which sum of squares is used in statistics?',
        'Usually the sum of squared deviations from the mean, since it measures spread. The raw sum is common in algebra, signal power and least squares formulas.',
      ],
      ['How does it relate to variance?', 'Variance is the sum of squared deviations divided by n for a population or by n minus 1 for a sample.'],
      [
        'Is there a shortcut formula?',
        'Yes. The sum of squared deviations equals the raw sum of squares minus the squared sum divided by n, which is easier to compute by hand.',
      ],
      ['Can the sum of squares be negative?', 'Never. Each term is a square, so the total is zero or more, and zero only when every deviation is zero.'],
    ],
    fields: [f.area('n', 'Numbers', '1 2 3 4', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter at least one number.')];
      const m = n.reduce((a, b) => a + b, 0) / n.length;
      return [
        stats(
          ['Count', String(n.length)],
          ['Sum', r4(n.reduce((a, b) => a + b, 0))],
          ['Sum of squares', r4(n.reduce((a, b) => a + b * b, 0))],
          ['Sum of squared deviations', r4(n.reduce((a, b) => a + (b - m) ** 2, 0))],
        ),
      ];
    },
    checks: [{ includes: ['Count: 4', 'Sum: 10', 'Sum of squares: 30', 'Sum of squared deviations: 5'] }, { values: { n: '' }, includes: ['at least one'] }],
    related: ['variance-calculator', 'rms-calculator'],
  }),
];

export const SECURITY_Q = [
  SECURITY({
    slug: 'ssh-keygen-command-builder',
    name: 'SSH Keygen Command Builder',
    title: 'SSH Keygen Command Builder: Make a New SSH Key Pair',
    desc: 'Build an ssh-keygen command for an Ed25519, RSA or ECDSA key with a comment and a file name. Free, private and instant.',
    lead: 'Choose a key type and a label to get the ssh-keygen command.',
    about:
      'SSH keys let you sign in to servers and Git hosts without typing a password. The ssh-keygen program makes a pair of files: a private key you must keep secret and a public key you share. Ed25519 is the modern default, short and fast, while RSA with at least 3072 bits suits older systems. The tool writes the command with a comment, usually your email, and a file name. It only prints text and never creates a key itself.',
    steps: ['Choose the key type.', 'Enter a comment and the file path.', 'Run the command in your terminal and set a passphrase when asked.'],
    faq: [
      [
        'Which key type should I choose?',
        'Ed25519 for almost everything, since it is small, quick and strong. Use RSA with 4096 bits only when a system does not accept Ed25519.',
      ],
      [
        'Should I set a passphrase?',
        'Yes. The passphrase protects the private key if the file is stolen, and an agent can remember it so you do not retype it each time.',
      ],
      [
        'Which file do I share?',
        'Only the public key, with the ending .pub. Never share the private key file, which has no ending, and never paste it into a chat or a form.',
      ],
      [
        'What is the comment for?',
        'A label stored in the public key that helps you recognise it later, such as an email address or a machine name. It has no effect on security.',
      ],
    ],
    fields: [
      f.select('t', 'Key type', 'ed25519', [
        ['ed25519', 'Ed25519 (recommended)'],
        ['rsa', 'RSA, 4096 bits'],
        ['ecdsa', 'ECDSA, 521 bits'],
      ]),
      f.text('c', 'Comment', 'you@example.com'),
      f.text('p', 'File path', '~/.ssh/id_ed25519'),
    ],
    run: (v) => {
      if (/["`$\\]/.test(v.c) || /["`$\\\s]/.test(v.p)) return [msg('error', 'Remove quotes, backslashes, dollar signs and, in the path, spaces.')];
      const bits = v.t === 'rsa' ? ' -b 4096' : v.t === 'ecdsa' ? ' -b 521' : '';
      return [out(`ssh-keygen -t ${v.t}${bits}${v.c.trim() ? ` -C "${v.c.trim()}"` : ''}${v.p.trim() ? ` -f ${v.p.trim()}` : ''}`, 'Command', 2)];
    },
    checks: [
      { includes: ['ssh-keygen -t ed25519 -C "you@example.com" -f ~/.ssh/id_ed25519'] },
      { values: { t: 'rsa', p: '~/.ssh/id_rsa' }, includes: ['ssh-keygen -t rsa -b 4096 -C'] },
      { values: { c: 'a"b' }, includes: ['Remove quotes'] },
    ],
    related: ['openssl-command-builder', 'api-key-generator'],
  }),
  SECURITY({
    slug: 'openssl-command-builder',
    name: 'OpenSSL Command Builder',
    title: 'OpenSSL Command Builder for Keys, Random Bytes and Hashes',
    desc: 'Build common OpenSSL commands: random bytes, a private key, a certificate request, a self-signed certificate, a file hash and a certificate check.',
    lead: 'Pick a task to get the matching OpenSSL command line.',
    about:
      'OpenSSL is the standard command line tool for keys, certificates, random data and hashes, and its options are hard to remember. This builder writes the usual command for seven common tasks: random bytes in hex or Base64, a new RSA private key, a certificate signing request, a self-signed certificate, a file hash and a readable view of a certificate. It prints the text only and runs nothing. Keep private key files secret and out of version control.',
    steps: ['Choose the task.', 'Set the size, the key bits or the days, where the task uses them.', 'Copy the command into your terminal.'],
    faq: [
      [
        'How many random bytes should I generate?',
        'Thirty-two bytes, which is 256 bits, is a good size for keys and tokens, and the hex form of it is 64 characters long.',
      ],
      [
        'What is a self-signed certificate?',
        'A certificate signed by its own key rather than by a trusted authority. Browsers warn about it, so use it for testing and internal services only.',
      ],
      [
        'What is a certificate signing request?',
        'A file you send to a certificate authority that contains your public key and details, so that it can issue a signed certificate for your domain.',
      ],
      ['Which key size is safe?', 'Use at least 2048 bits for RSA, and 3072 or 4096 for long-lived keys. Smaller sizes are no longer considered safe.'],
    ],
    fields: [
      f.select('task', 'Task', 'randhex', [
        ['randhex', 'Random bytes (hex)'],
        ['randb64', 'Random bytes (Base64)'],
        ['genrsa', 'New RSA private key'],
        ['csr', 'Certificate signing request'],
        ['selfsigned', 'Self-signed certificate'],
        ['sha256', 'SHA-256 hash of a file'],
        ['inspect', 'Read a certificate'],
      ]),
      f.num('n', 'Random bytes', 32, { min: 1, max: 1024, step: 1 }),
      f.select('bits', 'RSA key bits', '4096', [
        ['2048', '2048'],
        ['3072', '3072'],
        ['4096', '4096'],
      ]),
      f.num('days', 'Certificate days', 365, { min: 1, max: 3650, step: 1 }),
    ],
    run: (v) => {
      const [n, days] = [num(v.n), num(v.days)];
      if (!Number.isInteger(n) || n < 1 || n > 1024 || !Number.isInteger(days) || days < 1 || days > 3650)
        return [msg('error', 'Use 1 to 1024 random bytes and 1 to 3650 days.')];
      const c: Record<string, string> = {
        randhex: `openssl rand -hex ${n}`,
        randb64: `openssl rand -base64 ${n}`,
        genrsa: `openssl genrsa -out key.pem ${v.bits}`,
        csr: 'openssl req -new -key key.pem -out request.csr',
        selfsigned: `openssl req -x509 -newkey rsa:${v.bits} -keyout key.pem -out cert.pem -sha256 -days ${days} -nodes`,
        sha256: 'openssl dgst -sha256 file.bin',
        inspect: 'openssl x509 -in cert.pem -text -noout',
      };
      return [out(c[v.task] ?? c.randhex, 'Command', 2)];
    },
    checks: [
      { includes: ['openssl rand -hex 32'] },
      {
        values: { task: 'selfsigned', days: '30', bits: '2048' },
        includes: ['openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -sha256 -days 30 -nodes'],
      },
      { values: { task: 'genrsa' }, includes: ['openssl genrsa -out key.pem 4096'] },
      { values: { n: '0' }, includes: ['1 to 1024'] },
    ],
    related: ['ssh-keygen-command-builder', 'hash-generator'],
  }),
];

export const TIME_Q = [
  TIME({
    slug: 'next-birthday-countdown',
    name: 'Next Birthday Countdown',
    title: 'Next Birthday Countdown: Days Until Your Birthday',
    desc: 'Enter a date of birth to see how many days are left until the next birthday, the weekday it falls on and the age you will turn. Free and instant.',
    lead: 'Enter a birth date to count the days to the next birthday.',
    about:
      'The next birthday is the first date on or after today that has the same month and day as the birth date. The tool counts the whole days until then, tells you which weekday it falls on and the age that will be reached. If today is the birthday the count is zero. People born on 29 February celebrate on 28 February in years that are not leap years. All dates are worked out in universal time, so a result may be off by a day close to midnight.',
    steps: ['Enter the date of birth.', 'Read the days to go and the weekday.', 'Plan the celebration.'],
    faq: [
      [
        'What if I was born on 29 February?',
        'In years that are not leap years the tool uses 28 February. Some countries legally treat 1 March as the day, so check local rules if it matters.',
      ],
      [
        'Does it count today?',
        'If today is the birthday the result is zero days. Otherwise the count is the number of midnights between today and the birthday.',
      ],
      ['Which time zone is used?', 'Universal time, so close to midnight the result may differ by one day from your local calendar.'],
      [
        'How is the age worked out?',
        'It is the number of years from the birth year to the year of the next birthday, which is the age you will have on that day.',
      ],
    ],
    fields: [dateField('d', 'Date of birth', '1990-12-25')],
    run: (v, ctx) => {
      const dob = parseDate(v.d);
      if (!dob) return [msg('error', 'Enter a valid date of birth.')];
      const today = new Date(Date.UTC(ctx.now.getUTCFullYear(), ctx.now.getUTCMonth(), ctx.now.getUTCDate()));
      if (dob > today) return [msg('error', 'The date of birth must be in the past.')];
      const leap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      const at = (y: number): Date =>
        dob.getUTCMonth() === 1 && dob.getUTCDate() === 29 && !leap(y)
          ? new Date(Date.UTC(y, 1, 28))
          : new Date(Date.UTC(y, dob.getUTCMonth(), dob.getUTCDate()));
      let next = at(today.getUTCFullYear());
      if (next < today) next = at(today.getUTCFullYear() + 1);
      return [
        stats(
          ['Next birthday', `${isoDate(next)} (${DAYS[next.getUTCDay()]})`],
          ['Days to go', String(Math.round((next.getTime() - today.getTime()) / 86400000))],
          ['Turning', String(next.getUTCFullYear() - dob.getUTCFullYear())],
        ),
      ];
    },
    checks: [
      { includes: ['Next birthday: 2026-12-25 (Friday)', 'Days to go: 19', 'Turning: 36'] },
      { values: { d: '2000-12-06' }, includes: ['Days to go: 0', 'Turning: 26'] },
      { values: { d: '2030-01-01' }, includes: ['in the past'] },
    ],
    related: ['age-on-date-calculator', 'countdown-days'],
  }),
  TIME({
    slug: 'friday-13th-finder',
    name: 'Friday the 13th Finder',
    title: 'Friday the 13th Finder: Every Unlucky Date in a Year',
    desc: 'List every Friday the 13th in a year, from 1583 to 9999. Every year has at least one and at most three. Free, private and instant.',
    lead: 'Enter a year to see the months in which the 13th falls on a Friday.',
    about:
      'In the Gregorian calendar the 13th of a month falls on a Friday between one and three times a year. The pattern repeats every 400 years, and over that cycle the 13th is a Friday slightly more often than any other weekday. Some people consider the date unlucky, a belief called paraskevidekatriaphobia. The tool checks the 13th of each month in the year you enter and lists those that are Fridays, with the total.',
    steps: ['Enter a year.', 'Read the list of dates.', 'Plan around them, or enjoy them.'],
    faq: [
      [
        'How many Friday the 13ths can a year have?',
        'At least one and at most three. A year with three has its first one in February, March and November, as 2026 does.',
      ],
      [
        'Why is the 13th a Friday so often?',
        'The calendar repeats every 400 years, and over that cycle the 13th falls on Friday 688 times, slightly more than on any other day of the week.',
      ],
      [
        'Is there a rule for when it happens?',
        'A month has a Friday the 13th when it starts on a Sunday. Any year with a month that starts on Sunday has at least one.',
      ],
      [
        'Why does the year start at 1583?',
        'The Gregorian calendar was introduced in 1582, so earlier dates fall under the older Julian calendar, which this tool does not use.',
      ],
    ],
    fields: [f.num('y', 'Year', 2026, { min: 1583, max: 9999, step: 1 })],
    run: (v) => {
      const y = num(v.y);
      if (!Number.isInteger(y) || y < 1583 || y > 9999) return [msg('error', 'Enter a year from 1583 to 9999.')];
      const hits = Array.from({ length: 12 }, (_x, m) => new Date(Date.UTC(y, m, 13)))
        .filter((d) => d.getUTCDay() === 5)
        .map(isoDate);
      return [stats(['Friday the 13ths', String(hits.length)]), { kind: 'list', label: 'Dates', items: hits, copy: true }];
    },
    checks: [
      { includes: ['Friday the 13ths: 3', '2026-02-13', '2026-03-13', '2026-11-13'] },
      { values: { y: '2027' }, includes: ['Friday the 13ths: 1', '2027-08-13'] },
      { values: { y: '1500' }, includes: ['1583 to 9999'] },
    ],
    related: ['day-of-week', 'weekday-finder'],
  }),
  TIME({
    slug: 'age-in-seconds-calculator',
    name: 'Age in Seconds Calculator',
    title: 'Age in Seconds Calculator: How Many Seconds Old Are You?',
    desc: 'Find your age in seconds, minutes, hours, days and weeks from your date of birth, counted to the current moment. Free, private and instant.',
    lead: 'Enter your date of birth to see how many seconds you have been alive.',
    about:
      'Age in years hides how long a life really is. The tool counts the time from the start of your birth date, in universal time, to the present moment and shows it in seconds, minutes, hours, days and weeks. A person who is 26 has lived over 800 million seconds. The count is exact for the date but not for the hour of birth, which the tool does not ask for, so it can be off by up to a day.',
    steps: ['Enter your date of birth.', 'Read the totals.', 'Share a milestone, such as the one billionth second.'],
    faq: [
      ['When is a billion seconds?', 'A billion seconds is about 31.7 years, so people pass that milestone around the age of 31 and a half years old.'],
      [
        'Why might my result be slightly off?',
        'The tool starts at the beginning of your birth date in universal time and does not know your time of birth or time zone, so it can differ by up to a day.',
      ],
      ['Does it include leap years?', 'Yes. The count uses actual calendar days, so every 29 February that has passed since the birth date is included.'],
      [
        'Does the number update on screen?',
        'It is worked out when the page loads or when you change the date. Reload the page, or change the date, to see a newer count.',
      ],
    ],
    fields: [dateField('d', 'Date of birth', '2000-01-01')],
    run: (v, ctx) => {
      const dob = parseDate(v.d);
      if (!dob) return [msg('error', 'Enter a valid date of birth.')];
      const s = Math.floor((ctx.now.getTime() - dob.getTime()) / 1000);
      if (s < 0) return [msg('error', 'The date of birth must be in the past.')];
      return [
        stats(
          ['Seconds', commas(s)],
          ['Minutes', commas(Math.floor(s / 60))],
          ['Hours', commas(Math.floor(s / 3600))],
          ['Days', commas(Math.floor(s / 86400))],
          ['Weeks', commas(Math.floor(s / 604800))],
        ),
      ];
    },
    checks: [{ includes: ['Seconds: 849,864,600', 'Days: 9,836'] }, { values: { d: '2999-01-01' }, includes: ['in the past'] }],
    related: ['next-birthday-countdown', 'age-on-date-calculator'],
  }),
];

const TW = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96];

export const DESIGN_Q = [
  DESIGN({
    slug: 'tailwind-spacing-converter',
    name: 'Tailwind Spacing Converter',
    title: 'Tailwind Spacing Converter: Pixels to Tailwind Classes',
    desc: 'Convert a pixel value to the Tailwind CSS spacing scale and rem, and see the class to use, such as p-4 for 16 pixels. Free and instant.',
    lead: 'Enter a pixel value to find the matching Tailwind spacing number.',
    about:
      'Tailwind CSS sizes padding, margin, gap, width and height on a scale where each step is a quarter of a rem, so the number 4 stands for 1 rem, which is 16 pixels at the default font size. The tool divides your pixel value by 4 to find the scale number and tells you whether that number exists in the default scale. If it does you get a class such as p-4. If not, it suggests an arbitrary value written in square brackets, such as p-[18px].',
    steps: ['Enter a pixel value.', 'Read the scale number and rem value.', 'Use the class or the arbitrary value.'],
    faq: [
      [
        'How does the Tailwind scale work?',
        'Each unit is 0.25 rem, or 4 pixels at the default size. So 1 is 4 pixels, 2 is 8 pixels, 4 is 16 pixels and 8 is 32 pixels.',
      ],
      [
        'What if the number is not on the scale?',
        'Use an arbitrary value in square brackets, such as p-[18px], or extend the theme in your configuration so the value gets a name.',
      ],
      ['Does this assume a 16 pixel root?', 'Yes. If you change the root font size, the pixel sizes change but the scale numbers stay tied to rem.'],
      [
        'Which prefixes use this scale?',
        'Padding, margin, gap, width, height, inset, translate and space utilities all use it, so p-4, m-4, gap-4 and w-4 are all 1 rem.',
      ],
    ],
    fields: [f.num('px', 'Pixels', 16, { min: 0, step: 1 })],
    run: (v) => {
      const px = num(v.px);
      if (!(px >= 0)) return [msg('error', 'Enter a pixel value of zero or more.')];
      const s = px / 4;
      return [stats(['Scale value', r4(s)], ['Rem', `${r4(px / 16)}rem`], ['Class', TW.includes(s) ? `p-${r4(s)}` : `p-[${r4(px)}px]`])];
    },
    checks: [
      { includes: ['Scale value: 4', 'Rem: 1rem', 'Class: p-4'] },
      { values: { px: '18' }, includes: ['Class: p-[18px]'] },
      { values: { px: '2' }, includes: ['Class: p-0.5'] },
    ],
    related: ['px-to-rem', 'em-to-px-converter'],
  }),
  DESIGN({
    slug: 'viewport-units-calculator',
    name: 'Viewport Units Calculator',
    title: 'Viewport Units Calculator: Pixels to vw and vh',
    desc: 'Convert a pixel size to viewport width and height units, vw and vh, for a given screen size. Free, private and instant.',
    lead: 'Enter a size in pixels and a viewport to get the same size in vw and vh.',
    about:
      'The viewport units vw and vh are CSS lengths that scale with the browser window: 1vw is one percent of the viewport width and 1vh is one percent of its height. They suit full-screen sections and fluid type. To turn a design measurement in pixels into viewport units, divide the pixels by the viewport size and multiply by 100. The tool does this for the screen size you give. Mobile browser bars change the real height, so also consider the dynamic units.',
    steps: ['Enter the size in pixels.', 'Enter the viewport width and height of your design.', 'Read the vw and vh values.'],
    faq: [
      ['What are vw and vh?', 'One percent of the width and one percent of the height of the browser viewport. A box of 50vw is half as wide as the window.'],
      [
        'Why does 100vh cause trouble on phones?',
        'Mobile browsers show and hide their address bars, so 100vh can be taller than the visible area. The dynamic unit dvh follows the visible height instead.',
      ],
      [
        'Should I use viewport units for text?',
        'Carefully. Pure vw text does not zoom with the browser setting, so combine it with a fixed part using clamp, as the clamp tools here show.',
      ],
      ['What is vmin?', 'One percent of the smaller of the viewport width and height, which keeps a square element on screen whatever the orientation.'],
    ],
    fields: [
      f.num('px', 'Size (px)', 200, { min: 0, step: 1 }),
      f.num('w', 'Viewport width (px)', 1440, { min: 1, step: 1 }),
      f.num('h', 'Viewport height (px)', 900, { min: 1, step: 1 }),
    ],
    run: (v) => {
      const [px, w, h] = [num(v.px), num(v.w), num(v.h)];
      if (!(px >= 0) || !(w >= 1) || !(h >= 1)) return [msg('error', 'Enter a size of zero or more and a viewport of at least 1 pixel each way.')];
      return [stats(['vw', r4((px / w) * 100)], ['vh', r4((px / h) * 100)], ['vmin', r4((px / Math.min(w, h)) * 100)])];
    },
    checks: [{ includes: ['vw: 13.8889', 'vh: 22.2222', 'vmin: 22.2222'] }, { values: { w: '0' }, includes: ['at least 1 pixel'] }],
    related: ['px-to-rem', 'pixels-to-percent'],
  }),
];

export const BUSINESS_P = [
  BUSINESS({
    slug: 'freelance-hourly-rate-calculator',
    name: 'Freelance Hourly Rate Calculator',
    title: 'Freelance Hourly Rate Calculator: What Should You Charge?',
    desc: 'Work out the hourly rate a freelancer needs from the income wanted, business costs, billable hours, weeks worked and tax. Free and instant.',
    lead: 'Enter the income you want and your costs to see the hourly rate to charge.',
    about:
      'A freelancer cannot bill every hour of the working week, because time also goes to finding clients, invoicing and learning. The right hourly rate starts from the income you want after tax, adds business costs, grosses up for tax and divides by the hours you can realistically bill in a year. For 60,000 wanted, 6,000 of costs, 25 billable hours a week over 46 weeks and a 20 percent tax rate, the rate is about 71.74. Check the figure against the market.',
    steps: ['Enter the yearly income you want and your costs.', 'Enter billable hours a week, weeks worked and the tax rate.', 'Read the hourly rate.'],
    faq: [
      [
        'Why so few billable hours?',
        'Selling, admin, accounts and training are unpaid. Many freelancers bill only 20 to 30 of 40 working hours, so plan on the lower figure.',
      ],
      [
        'Should costs be included?',
        'Yes. Software, equipment, insurance, a workspace and the accountant all come out of what you earn, so they need to be covered by the rate.',
      ],
      [
        'How is tax handled?',
        'The tool grosses up the amount needed by dividing by one minus the tax rate, so what remains after tax equals your target. Use your own effective rate.',
      ],
      [
        'Is the result a price I must charge?',
        'No. It is a floor to cover your goals. Market rates, your skill and the value to the client may justify a higher price, or limit it.',
      ],
    ],
    fields: [
      f.num('inc', 'Income you want ($ a year)', 60000, { min: 0, step: 1000 }),
      f.num('cost', 'Business costs ($ a year)', 6000, { min: 0, step: 500 }),
      f.num('hpw', 'Billable hours per week', 25, { min: 1, max: 80, step: 1 }),
      f.num('wks', 'Weeks worked per year', 46, { min: 1, max: 52, step: 1 }),
      f.num('tax', 'Tax rate (%)', 20, { min: 0, max: 90, step: 1 }),
    ],
    run: (v) => {
      const [inc, cost, hpw, wks, tax] = [num(v.inc), num(v.cost), num(v.hpw), num(v.wks), num(v.tax)];
      if (!(inc >= 0) || !(cost >= 0) || !(hpw >= 1 && hpw <= 80) || !(wks >= 1 && wks <= 52) || !(tax >= 0 && tax < 100))
        return [msg('error', 'Enter positive amounts, 1 to 80 hours a week, 1 to 52 weeks and a tax rate below 100.')];
      const gross = (inc + cost) / (1 - tax / 100);
      return [stats(['Hourly rate', money(gross / (hpw * wks))], ['Billable hours per year', String(hpw * wks)], ['Gross income needed', money(gross)])];
    },
    checks: [
      { includes: ['Hourly rate: $71.74', 'Billable hours per year: 1150', 'Gross income needed: $82,500.00'] },
      { values: { tax: '100' }, includes: ['below 100'] },
    ],
    related: ['hourly-to-annual-salary', 'salary-to-hourly-converter'],
  }),
  BUSINESS({
    slug: 'contribution-margin-calculator',
    name: 'Contribution Margin Calculator',
    title: 'Contribution Margin Calculator With Break-Even Units',
    desc: 'Work out the contribution margin per unit, the contribution margin ratio and the break-even units from price, variable cost and fixed costs. Free.',
    lead: 'Enter the price, the variable cost per unit and the fixed costs.',
    about:
      'The contribution margin is what each sale adds towards covering fixed costs and profit. It is the selling price minus the variable cost of making and delivering one unit. Divide it by the price for the ratio. Fixed costs divided by the margin per unit give the number of units to sell to break even. With a price of 50, a variable cost of 30 and fixed costs of 10,000, each unit contributes 20 and 500 units are needed.',
    steps: ['Enter the price and variable cost per unit.', 'Enter your fixed costs for the period.', 'Read the margin, the ratio and the break-even units.'],
    faq: [
      [
        'What is a variable cost?',
        'A cost that rises with each unit sold, such as materials, packaging, shipping and payment fees. Rent and salaries are fixed and are entered separately.',
      ],
      [
        'What does the ratio tell me?',
        'The share of each sale that is left after variable costs. A ratio of 40 percent means 40 cents of each dollar helps pay fixed costs.',
      ],
      [
        'What if the margin is zero or negative?',
        'Then every sale loses money or adds nothing, and break-even is impossible. Raise the price or cut the variable cost first.',
      ],
      [
        'How is it different from gross margin?',
        'Gross margin uses the cost of goods sold, which can include some fixed production costs. Contribution margin counts only truly variable costs.',
      ],
    ],
    fields: [
      f.num('p', 'Price per unit ($)', 50, { min: 0, step: 1 }),
      f.num('v', 'Variable cost per unit ($)', 30, { min: 0, step: 1 }),
      f.num('fx', 'Fixed costs ($)', 10000, { min: 0, step: 100 }),
    ],
    run: (v) => {
      const [p, vc, fx] = [num(v.p), num(v.v), num(v.fx)];
      if (!(p > 0) || !(vc >= 0) || !(fx >= 0)) return [msg('error', 'Enter a price above zero and costs of zero or more.')];
      const cm = p - vc;
      return [
        stats(
          ['Contribution margin per unit', money(cm)],
          ['Contribution margin ratio', `${r4((cm / p) * 100)}%`],
          ['Break-even units', cm > 0 ? String(Math.ceil(fx / cm - 1e-9)) : 'Not reachable'],
        ),
      ];
    },
    checks: [
      { includes: ['Contribution margin per unit: $20.00', 'Contribution margin ratio: 40%', 'Break-even units: 500'] },
      { values: { v: '60' }, includes: ['Break-even units: Not reachable'] },
    ],
    related: ['break-even-calculator', 'price-from-margin-calculator'],
  }),
  BUSINESS({
    slug: 'days-sales-outstanding-calculator',
    name: 'Days Sales Outstanding Calculator',
    title: 'Days Sales Outstanding (DSO) Calculator for Receivables',
    desc: 'Work out days sales outstanding, the average number of days it takes to collect payment, from receivables, credit sales and the period length.',
    lead: 'Enter accounts receivable and credit sales to see how many days customers take to pay.',
    about:
      'Days sales outstanding, or DSO, shows how long on average a business waits to be paid after a sale on credit. It is accounts receivable divided by credit sales for the period, multiplied by the number of days in the period. A lower figure means cash comes in faster. With 50,000 owed and 600,000 of credit sales over a year, DSO is about 30.4 days. Compare it with your stated payment terms to see how many customers pay late.',
    steps: ['Enter accounts receivable and credit sales.', 'Enter the days in the period.', 'Compare the result with your payment terms.'],
    faq: [
      [
        'What is a good DSO?',
        'It depends on your terms. A DSO close to your payment terms, such as 30 days, is healthy, and one far above it points to late-paying customers.',
      ],
      [
        'Should I use all sales or only credit sales?',
        'Only credit sales. Cash sales are paid at once and would make the result look better than it really is.',
      ],
      [
        'How can I lower DSO?',
        'Invoice promptly, set clear terms, send reminders, offer discounts for early payment and charge late fees where the contract allows.',
      ],
      [
        'Which period should I use?',
        'Use matching figures: receivables at the end of the period and credit sales for the whole period, with 365 days for a year or 90 for a quarter.',
      ],
    ],
    fields: [
      f.num('ar', 'Accounts receivable ($)', 50000, { min: 0, step: 1000 }),
      f.num('cs', 'Credit sales in the period ($)', 600000, { min: 1, step: 1000 }),
      f.num('d', 'Days in the period', 365, { min: 1, max: 366, step: 1 }),
    ],
    run: (v) => {
      const [ar, cs, d] = [num(v.ar), num(v.cs), num(v.d)];
      if (!(ar >= 0) || !(cs > 0) || !(d >= 1 && d <= 366))
        return [msg('error', 'Enter receivables of zero or more, credit sales above zero and 1 to 366 days.')];
      return [stats(['Days sales outstanding', `${r4((ar / cs) * d)} days`])];
    },
    checks: [{ includes: ['Days sales outstanding: 30.4167 days'] }, { values: { cs: '0' }, includes: ['above zero'] }],
    related: ['late-fee-calculator', 'payment-due-date-calculator'],
  }),
  BUSINESS({
    slug: 'debt-to-equity-calculator',
    name: 'Debt-to-Equity Ratio Calculator',
    title: 'Debt-to-Equity Ratio Calculator for a Balance Sheet',
    desc: 'Work out the debt-to-equity ratio and the share of debt in total capital from total liabilities and shareholders equity. Free and instant.',
    lead: 'Enter total liabilities and shareholders equity to see how much a business relies on debt.',
    about:
      'The debt-to-equity ratio compares what a business owes with what its owners have put in. It is total liabilities divided by shareholders equity. A ratio of 0.8 means 80 cents of debt for every dollar of equity. A higher ratio means more borrowing, which can raise returns in good times but adds risk when income falls. What counts as high depends on the industry: utilities carry much more debt than software firms. Equity must be above zero.',
    steps: ['Enter total liabilities.', 'Enter shareholders equity.', 'Read the ratio and compare it with your industry.'],
    faq: [
      [
        'What is a good ratio?',
        'Many analysts see 1 or below as conservative and above 2 as aggressive, but capital-heavy industries often run higher without trouble.',
      ],
      [
        'Which debts count?',
        'This tool uses total liabilities from the balance sheet. Some analysts use only interest-bearing debt, which gives a lower and narrower ratio.',
      ],
      [
        'What if equity is negative?',
        'Then the ratio has no useful meaning, since the business owes more than it owns. Look at the liabilities and the cash flow directly.',
      ],
      [
        'What does debt to total capital show?',
        'The share of funding that comes from liabilities, from 0 to 100 percent, which many find easier to read than a ratio.',
      ],
    ],
    fields: [f.num('l', 'Total liabilities ($)', 80000, { min: 0, step: 1000 }), f.num('e', 'Shareholders equity ($)', 100000, { min: 1, step: 1000 })],
    run: (v) => {
      const [l, e] = [num(v.l), num(v.e)];
      if (!(l >= 0) || !(e > 0)) return [msg('error', 'Enter liabilities of zero or more and equity above zero.')];
      return [stats(['Debt-to-equity ratio', r4(l / e)], ['Debt to total capital', `${r4((l / (l + e)) * 100)}%`])];
    },
    checks: [{ includes: ['Debt-to-equity ratio: 0.8', 'Debt to total capital: 44.4444%'] }, { values: { e: '0' }, includes: ['above zero'] }],
    related: ['current-ratio-calculator', 'net-profit-margin-calculator'],
  }),
  BUSINESS({
    slug: 'roas-calculator',
    name: 'ROAS Calculator',
    title: 'ROAS Calculator: Return on Ad Spend and Break-Even ROAS',
    desc: 'Work out return on ad spend from ad revenue and spend, the break-even ROAS for your profit margin and the profit after ads. Free and instant.',
    lead: 'Enter the revenue your ads brought in, the spend and your margin.',
    about:
      'Return on ad spend, or ROAS, is the revenue earned for each dollar spent on advertising: revenue divided by spend. A ROAS of 4 means four dollars of sales per dollar of ads. Revenue is not profit, though. The break-even ROAS is one divided by your profit margin on the sale, and below it the ads lose money. With a 30 percent margin, break-even is 3.33. The tool shows ROAS, the break-even level and the profit left after the ad spend.',
    steps: ['Enter the revenue from the ads and the spend.', 'Enter your profit margin on those sales.', 'Compare ROAS with the break-even ROAS.'],
    faq: [
      [
        'What is a good ROAS?',
        'It depends on your margin. A ROAS of 4 is common as a target, but a business with a high margin can profit at 2, and one with a thin margin may need 6.',
      ],
      [
        'What is break-even ROAS?',
        'The ROAS at which the margin on the sales exactly pays for the ad spend. It is one divided by the margin written as a fraction.',
      ],
      [
        'How is ROAS different from ROI?',
        'ROAS uses revenue and ignores costs of goods, while return on investment uses profit. A high ROAS can still be a loss if the margin is low.',
      ],
      ['Which margin should I use?', 'The margin after the cost of goods and fees but before ad spend, since the ad cost is what this calculation tests.'],
    ],
    fields: [
      f.num('rev', 'Revenue from ads ($)', 20000, { min: 0, step: 100 }),
      f.num('sp', 'Ad spend ($)', 5000, { min: 0.01, step: 100 }),
      f.num('m', 'Profit margin on sales (%)', 30, { min: 0.1, max: 100, step: 1 }),
    ],
    run: (v) => {
      const [rev, sp, m] = [num(v.rev), num(v.sp), num(v.m)];
      if (!(rev >= 0) || !(sp > 0) || !(m > 0 && m <= 100))
        return [msg('error', 'Enter revenue of zero or more, spend above zero and a margin from above 0 to 100.')];
      return [stats(['ROAS', r4(rev / sp)], ['Break-even ROAS', r4(100 / m)], ['Profit after ad spend', money(rev * (m / 100) - sp)])];
    },
    checks: [{ includes: ['ROAS: 4', 'Break-even ROAS: 3.3333', 'Profit after ad spend: $1,000.00'] }, { values: { sp: '0' }, includes: ['spend above zero'] }],
    related: ['ad-metrics-calculator', 'conversion-rate-calculator'],
  }),
];

export const FILES_O = [
  FILES({
    slug: 'file-name-length-checker',
    name: 'File Name Length Checker',
    title: 'File Name Length Checker: Characters, Bytes and Illegal Characters',
    desc: 'Check a file name against the 255 character and 255 byte limits and for characters that Windows does not allow. Free, private and instant.',
    lead: 'Type a file name to check its length and whether every system will accept it.',
    about:
      'Operating systems limit how long a file name can be, and a name that works on one computer may fail on another when you copy, sync or zip files. Windows allows 255 characters per name, while Linux and macOS formats limit a name to 255 bytes, and accented letters and emoji use two to four bytes each. Windows also forbids the characters less-than, greater-than, colon, double quote, slash, backslash, bar, question mark and asterisk. The tool reports all of these.',
    steps: ['Type or paste the file name.', 'Read the length in characters and bytes.', 'Shorten or rename it if a check fails.'],
    faq: [
      [
        'Why count bytes as well as characters?',
        'Many file systems store names in UTF-8 and cap them at 255 bytes. A name full of accented letters or emoji can pass the character limit and fail the byte limit.',
      ],
      [
        'Which characters are not allowed on Windows?',
        'Less-than, greater-than, colon, double quote, forward slash, backslash, vertical bar, question mark and asterisk, plus control characters and names ending in a space or a dot.',
      ],
      [
        'What about the full path length?',
        'Windows traditionally limits a whole path to 260 characters, so a deep folder structure can hit a limit even when each name is short.',
      ],
      ['Are some names reserved?', 'Windows reserves names such as CON, PRN, AUX, NUL and COM1 to COM9, even with an extension, so avoid them for files.'],
    ],
    fields: [f.text('n', 'File name', 'report.final.v2.docx')],
    run: (v) => {
      const n = v.n;
      if (!n) return [msg('info', 'Type a file name.')];
      const chars = [...n].length;
      const bytes = new TextEncoder().encode(n).length;
      const bad = [...new Set(n.match(/[<>:"/\\|?*\u0000-\u001f]/g) ?? [])];
      const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(n);
      return [
        stats(
          ['Characters', String(chars)],
          ['Bytes (UTF-8)', String(bytes)],
          ['Within 255 characters and 255 bytes', chars <= 255 && bytes <= 255 ? 'Yes' : 'No'],
          ['Characters Windows rejects', bad.length ? bad.join(' ') : 'None'],
          ['Reserved Windows name', reserved ? 'Yes' : 'No'],
          ['Ends in a space or dot', /[ .]$/.test(n) ? 'Yes' : 'No'],
        ),
      ];
    },
    checks: [
      { includes: ['Characters: 20', 'Bytes (UTF-8): 20', 'Within 255 characters and 255 bytes: Yes', 'Characters Windows rejects: None'] },
      { values: { n: 'a:b?.txt' }, includes: ['Characters Windows rejects: : ?'] },
      { values: { n: 'é' }, includes: ['Characters: 1', 'Bytes (UTF-8): 2'] },
      { values: { n: 'NUL.txt' }, includes: ['Reserved Windows name: Yes'] },
    ],
    related: ['filename-sanitizer', 'string-byte-length'],
  }),
];

export const SOCIAL_H = [
  SOCIAL({
    slug: 'social-image-sizes',
    name: 'Social Media Image Sizes',
    title: 'Social Media Image Sizes: Recommended Pixels for Each Platform',
    desc: 'A reference table of the commonly recommended image and video sizes for Instagram, Facebook, X, LinkedIn, YouTube, TikTok and Pinterest. Free.',
    lead: 'Look up the recommended pixel size for a post, cover or thumbnail on each platform.',
    about:
      'Each social network crops and scales images in its own way, so uploading the recommended size avoids blurry pictures and cut-off edges. The table lists the commonly published sizes for posts, covers, thumbnails and vertical video on seven platforms, with the width and height in pixels and the aspect ratio. Platforms change these specifications from time to time, so check the official help page before a large campaign. Type in the filter to narrow the list to one network.',
    steps: ['Leave the filter empty to see every size, or type a platform name.', 'Find the format you need.', 'Export your image at that size.'],
    faq: [
      [
        'Why do platforms recommend sizes?',
        'They resize and compress what you upload. Starting at the recommended size gives the sharpest result and shows the whole picture without unexpected cropping.',
      ],
      [
        'Should I upload larger images?',
        'Usually at the same ratio. A larger image at the right ratio is downscaled cleanly, while the wrong ratio gets cropped whatever its size.',
      ],
      [
        'Do these sizes change?',
        "Yes, from time to time as layouts change. The figures here are commonly published recommendations, so confirm with the platform's own help pages.",
      ],
      [
        'What is the safe zone?',
        'The central area that stays visible after cropping and under overlays. Keep faces, text and logos away from the edges, particularly on covers and vertical video.',
      ],
    ],
    fields: [f.text('q', 'Filter by platform or format', '')],
    run: (v) => {
      const rows: string[][] = [
        ['Instagram', 'Square post', '1080 × 1080', '1:1'],
        ['Instagram', 'Portrait post', '1080 × 1350', '4:5'],
        ['Instagram', 'Story or Reel', '1080 × 1920', '9:16'],
        ['Facebook', 'Link or shared image', '1200 × 630', '1.91:1'],
        ['Facebook', 'Cover photo', '820 × 312', '2.63:1'],
        ['X', 'In-stream image', '1600 × 900', '16:9'],
        ['X', 'Header photo', '1500 × 500', '3:1'],
        ['LinkedIn', 'Shared image', '1200 × 627', '1.91:1'],
        ['LinkedIn', 'Company banner', '1584 × 396', '4:1'],
        ['YouTube', 'Thumbnail', '1280 × 720', '16:9'],
        ['YouTube', 'Channel banner', '2560 × 1440', '16:9'],
        ['TikTok', 'Video', '1080 × 1920', '9:16'],
        ['Pinterest', 'Standard pin', '1000 × 1500', '2:3'],
      ];
      const q = v.q.trim().toLowerCase();
      const hit = rows.filter((r) => !q || r.join(' ').toLowerCase().includes(q));
      return hit.length ? [{ kind: 'table', head: ['Platform', 'Format', 'Size (px)', 'Ratio'], rows: hit }] : [msg('info', 'Nothing matches that filter.')];
    },
    checks: [
      { includes: ['Instagram\tSquare post\t1080 × 1080\t1:1', 'TikTok\tVideo\t1080 × 1920\t9:16'] },
      { values: { q: 'youtube' }, includes: ['YouTube\tThumbnail\t1280 × 720\t16:9'] },
      { values: { q: 'zzz' }, includes: ['Nothing matches'] },
    ],
    related: ['post-length-checker', 'aspect-ratio-calculator'],
  }),
];
