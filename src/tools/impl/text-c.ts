import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('text');
const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion'];

function below1000(n: number): string {
  const parts: string[] = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ''));
  else if (n > 0) parts.push(ONES[n]);
  return parts.join(' ');
}
export function numberToWords(n: bigint): string {
  if (n === 0n) return 'zero';
  const neg = n < 0n;
  let x = neg ? -n : n;
  const groups: string[] = [];
  for (let i = 0; x > 0n; i++, x /= 1000n) {
    const g = Number(x % 1000n);
    if (g) groups.unshift(`${below1000(g)}${SCALES[i] ? ` ${SCALES[i]}` : ''}`);
  }
  return (neg ? 'minus ' : '') + groups.join(' ');
}

const ROMAN: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];
const toRoman = (n: number): string =>
  ROMAN.reduce((s, [v, r]) => {
    while (n >= v) {
      s += r;
      n -= v;
    }
    return s;
  }, '');
const fromRoman = (s: string): number => {
  let i = 0;
  let total = 0;
  for (const [v, r] of ROMAN)
    while (s.startsWith(r, i)) {
      total += v;
      i += r.length;
    }
  return i === s.length ? total : -1;
};
const letters = (s: string): string[] => [...s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')].filter((c) => /[\p{L}\p{N}]/u.test(c));

export const TEXT_C = [
  T({
    slug: 'number-to-words',
    name: 'Number to Words Converter',
    title: 'Number to Words Converter: Write Any Number in English',
    desc: 'Convert a number to words in English, up to the quadrillions, such as 1,234 to one thousand two hundred thirty-four. Free, private and instant.',
    lead: 'Type a whole number and read it as English words, as you would write it on a cheque.',
    about:
      'The number is split into groups of three digits and each group is spoken with its scale: thousand, million, billion and so on. Tens and units are joined with a hyphen, as in forty-two, and negatives start with the word minus. It is useful for cheques, contracts and anywhere a figure must also be spelled out in full to prevent mistakes.',
    steps: ['Type a whole number.', 'Read the words.', 'Copy them into your document.'],
    faq: [
      [
        'How large a number can it handle?',
        'Up to 999 quadrillion, a number with 15 digits. Larger values are reported as too big to convert, rather than being written wrongly.',
      ],
      [
        'Does it use "and"?',
        'No. It writes one hundred twenty-three, as in American usage. British usage often adds "and" after hundred, so add it by hand if you need that style.',
      ],
      ['Are commas and spaces accepted?', 'Yes. Commas, spaces and underscores used as thousands separators are ignored, so 1,234,567 works.'],
      [
        'Can it convert decimals?',
        'This tool handles whole numbers. For a cheque, write the cents as a fraction, such as 42/100, next to the converted whole part.',
      ],
    ],
    fields: [f.text('n', 'Number', '1234')],
    run: (v) => {
      const raw = v.n.replace(/[,\s_]/g, '');
      if (!/^-?\d+$/.test(raw)) return [msg('error', 'Enter a whole number, such as 1234 or -57.')];
      if (raw.replace('-', '').length > 15) return [msg('error', 'That number is too big. This tool converts up to 15 digits.')];
      return [text(numberToWords(BigInt(raw)), { label: 'In words', rows: 3 })];
    },
    checks: [
      { includes: ['one thousand two hundred thirty-four'] },
      { values: { n: '0' }, includes: ['zero'] },
      { values: { n: '1,000,000' }, includes: ['one million'] },
      { values: { n: '-115' }, includes: ['minus one hundred fifteen'] },
      { values: { n: '1000000000000000' }, includes: ['too big'] },
      { values: { n: '12.5' }, includes: ['whole number'] },
    ],
    wave: 1,
    related: ['roman-numeral-converter', 'number-bases'],
  }),
  T({
    slug: 'roman-numeral-converter',
    name: 'Roman Numeral Converter',
    title: 'Roman Numeral Converter: Numbers to Roman Numerals and Back',
    desc: 'Convert numbers from 1 to 3999 to Roman numerals and Roman numerals back to numbers, with validation. Free, private and instant.',
    lead: 'Turn a number into Roman numerals, or read a Roman numeral as a number.',
    about:
      'Roman numerals write numbers with the letters I, V, X, L, C, D and M. A smaller letter before a larger one is subtracted, so IV is four and CM is nine hundred. The standard form covers 1 to 3999. When you enter a numeral, it is checked by converting it back, so non-standard forms such as IIII are flagged instead of accepted.',
    steps: ['Type a number or a Roman numeral.', 'Read the conversion.', 'Copy it.'],
    faq: [
      [
        'Why does it stop at 3999?',
        'Standard numerals have no letter for 5000, and four M in a row would be needed for 4000. Medieval writers used a bar over a letter, which plain text cannot show.',
      ],
      [
        'Why is IIII not accepted?',
        'The standard form writes four as IV. Some clocks use IIII, but it is not the standard, so the checker flags it and shows the standard form.',
      ],
      ['What is the numeral for 2026?', 'MMXXVI: two thousands, two tens and a five and a one. Type the year to see any other.'],
      ['Is lower case accepted?', 'Yes. Letters are read as capitals, so xlii and XLII both give 42.'],
    ],
    fields: [f.text('v', 'Number or Roman numeral', '1994')],
    run: (v) => {
      const s = v.v.trim().toUpperCase();
      if (/^\d+$/.test(s)) {
        const n = Number(s);
        if (n < 1 || n > 3999) return [msg('error', 'Roman numerals cover 1 to 3999.')];
        return [stats(['Roman numeral', toRoman(n)], ['Number', String(n)])];
      }
      if (/^[IVXLCDM]+$/.test(s)) {
        const n = fromRoman(s);
        if (n < 1 || toRoman(n) !== s)
          return [msg('error', `${s} is not a standard Roman numeral${n > 0 ? `. The standard form of ${n} is ${toRoman(n)}.` : '.'}`)];
        return [stats(['Number', String(n)], ['Roman numeral', s])];
      }
      return [msg('error', 'Enter a number from 1 to 3999 or a Roman numeral using I, V, X, L, C, D and M.')];
    },
    checks: [
      { includes: ['Roman numeral: MCMXCIV'] },
      { values: { v: 'xlii' }, includes: ['Number: 42'] },
      { values: { v: '2026' }, includes: ['Roman numeral: MMXXVI'] },
      { values: { v: 'IIII' }, includes: ['The standard form of 4 is IV'] },
      { values: { v: '4000' }, includes: ['1 to 3999'] },
    ],
    related: ['number-to-words', 'number-bases'],
  }),
  T({
    slug: 'palindrome-checker',
    name: 'Palindrome Checker',
    title: 'Palindrome Checker: Does It Read the Same Backwards?',
    desc: 'Check whether a word, phrase or number is a palindrome, ignoring spaces, punctuation and capitals if you choose. Free, private and instant.',
    lead: 'Type a word or phrase and see if it reads the same forwards and backwards.',
    about:
      'A palindrome reads the same in both directions, like level or 1221. For phrases, spaces, punctuation and capitals are usually ignored, so "A man, a plan, a canal: Panama" counts. Accents can be folded too. The tool shows the cleaned text and its reverse side by side, so you can see exactly where a near miss breaks down.',
    steps: ['Type a word, phrase or number.', 'Choose whether to ignore spaces and punctuation.', 'Read the verdict and the comparison.'],
    faq: [
      [
        'Do spaces and punctuation count?',
        'By default they are ignored, which is how phrase palindromes are judged. Untick the option for a strict letter-for-letter check that includes them.',
      ],
      [
        'Are capitals and accents ignored?',
        'Capitals always are. Accents are folded to plain letters, so é matches e, which is how most word lists treat names such as Ésope.',
      ],
      [
        'Can a number be a palindrome?',
        'Yes. 12321 reads the same both ways. Palindromic numbers are a popular maths puzzle, such as finding the next palindromic year.',
      ],
      ['What about an empty text?', 'Nothing to check, so the tool asks you to type something. A single letter is a palindrome by definition.'],
    ],
    fields: [f.text('t', 'Text', 'A man, a plan, a canal: Panama'), f.check('loose', 'Ignore spaces, punctuation and capitals', true)],
    run: (v) => {
      const a = isOn(v.loose) ? letters(v.t) : [...v.t];
      if (!a.length) return [msg('info', 'Type a word, phrase or number to check.')];
      const fwd = a.join('');
      const back = [...a].reverse().join('');
      return [stats(['Palindrome', fwd === back ? 'Yes' : 'No'], ['Checked text', fwd], ['Reversed', back])];
    },
    checks: [
      { includes: ['Palindrome: Yes', 'Checked text: amanaplanacanalpanama'] },
      { values: { t: 'Hello' }, includes: ['Palindrome: No', 'Reversed: olleh'] },
      { values: { loose: 'false' }, includes: ['Palindrome: No'] },
      { values: { t: '12321' }, includes: ['Palindrome: Yes'] },
    ],
    related: ['anagram-checker', 'reverse-lines'],
  }),
  T({
    slug: 'anagram-checker',
    name: 'Anagram Checker',
    title: 'Anagram Checker: Are Two Words or Phrases Anagrams?',
    desc: 'Check whether two words or phrases are anagrams of each other, with a letter-by-letter count and any differences shown. Free and instant.',
    lead: 'Enter two words or phrases and see whether they use exactly the same letters.',
    about:
      'Two texts are anagrams when they contain the same letters the same number of times, in any order, such as listen and silent. Spaces, punctuation and capitals are ignored. If the texts do not match, the tool lists which letters are in one and missing from the other, so you can see how close you were.',
    steps: ['Type the first word or phrase.', 'Type the second.', 'Read the verdict and any differing letters.'],
    faq: [
      [
        'What is an anagram?',
        'A word or phrase made by rearranging the letters of another, using every letter exactly once. Dormitory and dirty room are a classic pair.',
      ],
      ['Are spaces counted?', 'No. Spaces and punctuation are ignored, so a phrase can be an anagram of a single word.'],
      [
        'Is a word an anagram of itself?',
        'Technically yes, as it uses the same letters, but it is usually not counted. The tool tells you when the two texts are identical.',
      ],
      ['How does it show the differences?', 'It counts each letter in both texts and lists any letter whose count differs, with the two numbers side by side.'],
    ],
    fields: [f.text('a', 'First text', 'Listen'), f.text('b', 'Second text', 'Silent')],
    run: (v) => {
      const count = (s: string): Map<string, number> => {
        const m = new Map<string, number>();
        for (const c of letters(s)) m.set(c, (m.get(c) ?? 0) + 1);
        return m;
      };
      const [x, y] = [count(v.a), count(v.b)];
      if (!x.size || !y.size) return [msg('info', 'Type something in both boxes.')];
      const diff = [...new Set([...x.keys(), ...y.keys()])]
        .sort()
        .filter((c) => (x.get(c) ?? 0) !== (y.get(c) ?? 0))
        .map((c) => [c, String(x.get(c) ?? 0), String(y.get(c) ?? 0)]);
      const same = letters(v.a).join('') === letters(v.b).join('');
      return [
        stats(['Anagrams', diff.length === 0 ? (same ? 'Yes, but the texts are identical' : 'Yes') : 'No']),
        ...(diff.length ? [{ kind: 'table', head: ['Letter', 'In first', 'In second'], rows: diff } as Block] : []),
      ];
    },
    checks: [
      { includes: ['Anagrams: Yes'] },
      { values: { a: 'Hello', b: 'World' }, includes: ['Anagrams: No', 'e\t1\t0', 'l\t2\t1'] },
      { values: { a: 'Dormitory', b: 'dirty room' }, includes: ['Anagrams: Yes'] },
      { values: { a: 'same', b: 'Same' }, includes: ['identical'] },
    ],
    related: ['palindrome-checker', 'character-frequency'],
  }),
  T({
    slug: 'character-frequency',
    name: 'Character Frequency Counter',
    title: 'Character Frequency Counter: Count Each Letter in a Text',
    desc: 'Count how often each character appears in a text, sorted by frequency, with percentages. Useful for ciphers and word games. Free and private.',
    lead: 'See how many times each character appears in your text, most common first.',
    about:
      'Every character is counted and listed with its count and its share of the whole, from most to least frequent. Frequency analysis is how simple ciphers such as the Caesar cipher are broken, since letters like e and t dominate English. You can ignore case, include or leave out spaces, and count only letters.',
    steps: ['Paste your text.', 'Choose what to count.', 'Read the table.'],
    faq: [
      [
        'Which letters are most common in English?',
        'E is the most frequent letter, followed by T, A, O, I and N. This pattern is what lets people crack simple substitution ciphers.',
      ],
      ['Does it count spaces?', 'Only if you tick the option. By default spaces and line breaks are left out so the table shows visible characters.'],
      ['Is case ignored?', 'By default yes, so A and a are one letter. Untick the option to count capitals separately.'],
      [
        'What are the percentages based on?',
        'On the total number of characters counted under your options, so they add up to about 100 percent, with rounding.',
      ],
    ],
    fields: [
      f.area('text', 'Text', 'hello world', { rows: 5 }),
      f.check('ignoreCase', 'Ignore case', true),
      f.check('lettersOnly', 'Letters and digits only'),
      f.check('spaces', 'Count spaces'),
    ],
    run: (v) => {
      let chars = [...(isOn(v.ignoreCase) ? v.text.toLowerCase() : v.text)];
      chars = isOn(v.lettersOnly)
        ? chars.filter((c) => /[\p{L}\p{N}]/u.test(c))
        : chars.filter((c) => (isOn(v.spaces) ? c !== '\n' && c !== '\r' : !/\s/.test(c)));
      if (!chars.length) return [msg('info', 'Type some text to count.')];
      const m = new Map<string, number>();
      for (const c of chars) m.set(c, (m.get(c) ?? 0) + 1);
      const rows = [...m.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([c, n]) => [c === ' ' ? '(space)' : c, String(n), `${((n / chars.length) * 100).toFixed(1)}%`]);
      return [
        stats(['Characters counted', String(chars.length)], ['Distinct', String(m.size)]),
        { kind: 'table', head: ['Character', 'Count', 'Share'], rows },
      ];
    },
    checks: [
      { includes: ['Characters counted: 10', 'Distinct: 7', 'l\t3\t30.0%', 'o\t2\t20.0%', 'd\t1\t10.0%'] },
      { values: { spaces: 'true' }, includes: ['(space)\t1\t9.1%'] },
    ],
    related: ['text-analyzer', 'caesar-cipher'],
  }),
];

export default TEXT_C;
