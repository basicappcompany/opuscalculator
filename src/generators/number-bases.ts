import { z } from 'zod';
import { hash32, lcg } from '../lib/gen-utils';
import { defineCalculator, type Spec } from '../lib/spec';
import type { CalculatorConfig, Scenario } from '../lib/types';

/**
 * Number-base pages (conversion, tier 3, so none is live until the cohort gate opens): the twelve ordered pairs among binary,
 * octal, decimal and hexadecimal, each showing its working (place values added up, repeated division, or regrouping bits), and
 * text to and from binary (ASCII). Non-negative whole numbers up to 64 digits, exact BigInt arithmetic, no floating point.
 * These sit beside the all-in-one `binary-converter`: a dedicated page answers "hex to decimal" with the steps for that pair.
 */

type Base = 2 | 8 | 10 | 16;
interface BaseInfo {
  base: Base;
  slug: string;
  name: string;
  digits: RegExp;
  label: string;
  fact: string;
}

const BASES: Record<string, BaseInfo> = {
  binary: {
    base: 2,
    slug: 'binary',
    name: 'binary',
    digits: /^[01]+$/,
    label: 'Binary number (digits 0 and 1)',
    fact: 'Binary uses only the digits 0 and 1, and each place is worth twice the one to its right.',
  },
  octal: {
    base: 8,
    slug: 'octal',
    name: 'octal',
    digits: /^[0-7]+$/,
    label: 'Octal number (digits 0 to 7)',
    fact: 'Octal uses the digits 0 to 7, each place is worth eight times the one to its right, and one octal digit is exactly three bits.',
  },
  decimal: {
    base: 10,
    slug: 'decimal',
    name: 'decimal',
    digits: /^[0-9]+$/,
    label: 'Decimal number (digits 0 to 9)',
    fact: 'Decimal uses the digits 0 to 9, with each place worth ten times the one to its right.',
  },
  hex: {
    base: 16,
    slug: 'hex',
    name: 'hexadecimal',
    digits: /^[0-9a-fA-F]+$/,
    label: 'Hexadecimal number (digits 0 to 9 and A to F)',
    fact: 'Hexadecimal uses the digits 0 to 9 and A to F, each place is worth sixteen times the one to its right, and one hex digit is exactly four bits.',
  },
};
const PAIRS: [string, string][] = [
  ['binary', 'decimal'],
  ['decimal', 'binary'],
  ['hex', 'decimal'],
  ['decimal', 'hex'],
  ['binary', 'hex'],
  ['hex', 'binary'],
  ['octal', 'decimal'],
  ['decimal', 'octal'],
  ['octal', 'binary'],
  ['binary', 'octal'],
  ['octal', 'hex'],
  ['hex', 'octal'],
];
/** The typed value for each page, decimal inside, written in the source base: different on every page so the intros differ. */
const DEFAULTS: Record<string, string> = {
  'binary>decimal': '101101',
  'decimal>binary': '202',
  'hex>decimal': '1F4',
  'decimal>hex': '3054',
  'binary>hex': '10111110',
  'hex>binary': '3A7',
  'octal>decimal': '755',
  'decimal>octal': '493',
  'octal>binary': '1750',
  'binary>octal': '11110100',
  'octal>hex': '3777',
  'hex>octal': '2BC',
};

/** Known answers, worked out by hand (three per page): [typed value, expected result]. */
const KNOWN: Record<string, [string, string][]> = {
  'binary>decimal': [
    ['101101', '45'],
    ['11111111', '255'],
    ['1000000000', '512'],
  ],
  'decimal>binary': [
    ['202', '11001010'],
    ['255', '11111111'],
    ['1024', '10000000000'],
  ],
  'hex>decimal': [
    ['1F4', '500'],
    ['FF', '255'],
    ['10000', '65,536'],
  ],
  'decimal>hex': [
    ['3054', 'BEE'],
    ['255', 'FF'],
    ['4096', '1000'],
  ],
  'binary>hex': [
    ['10111110', 'BE'],
    ['11111111', 'FF'],
    ['100000000', '100'],
  ],
  'hex>binary': [
    ['3A7', '1110100111'],
    ['FF', '11111111'],
    ['10', '10000'],
  ],
  'octal>decimal': [
    ['755', '493'],
    ['777', '511'],
    ['100', '64'],
  ],
  'decimal>octal': [
    ['493', '755'],
    ['511', '777'],
    ['64', '100'],
  ],
  'octal>binary': [
    ['1750', '1111101000'],
    ['17', '1111'],
    ['7', '111'],
  ],
  'binary>octal': [
    ['11110100', '364'],
    ['1111', '17'],
    ['100000', '40'],
  ],
  'octal>hex': [
    ['3777', '7FF'],
    ['377', 'FF'],
    ['10', '8'],
  ],
  'hex>octal': [
    ['2BC', '1274'],
    ['FF', '377'],
    ['8', '10'],
  ],
};

/** One hand-written paragraph per page: different use cases and wording, so the intros stay apart (the quality gate compares them). */
const ABOUT: Record<string, string> = {
  'binary>decimal':
    'Computers keep everything as bits, and a long row of ones and zeros is hard to judge by eye. This page reads the row for you: every 1 switches on the value of its position, 1, 2, 4, 8 and upward, and the switched-on values are added together. Useful for flag registers, a byte copied from a datasheet, a sensor readout or a homework exercise.',
  'decimal>binary':
    'Give a machine an ordinary count and it needs bits. Here a whole number is halved over and over, noting whether each step leaves a remainder of one or zero, and those leftovers, read backward, are the binary digits. It is the exercise behind most first computing lessons, and a quick way to see how many bits a port number, a pixel value or a headcount really needs.',
  'hex>decimal':
    'Hexadecimal turns up in memory addresses, colour codes, error numbers and file dumps, while the quantities you reason about are usually plain counts. Type the hex digits, with A to F in either case, and each digit is weighed by its power of sixteen to give the number you would write on paper. Handy when a debugger prints a value and you want to know how many that is.',
  'decimal>hex':
    'Programmers write addresses, byte values and colour channels in hexadecimal because two digits fill one byte exactly. To produce those digits from an everyday number, divide by sixteen repeatedly and keep the remainders, writing ten to fifteen as A to F. Every division is printed, so a result can be checked line by line against your own pencil work.',
  'binary>hex':
    'Long strings of bits are tiring to copy without a slip, so engineers squeeze them into hex, one symbol for each four bits. No arithmetic is involved, only regrouping: pad the left end with zeros, cut the string into fours and name each four. The groups are shown, so you can follow a byte, a mask or a register image shrinking into a few characters.',
  'hex>binary':
    'Going the other way, each hex digit unfolds into exactly four bits, which is how you see which flags are set inside a value. The page spells out the four bits of every digit and joins them, dropping the zeros on the far left. It suits masks, permissions and hardware registers, where the position of each bit matters more than the overall size.',
  'octal>decimal':
    'Octal survives mainly in Unix file permissions, where three digits stand for owner, group and everyone else. To see the size of such a number, each digit is multiplied by a power of eight and the pieces are added up. The pieces are listed, so a short value can be checked in your head and a long one carefully, and the bits it needs are reported too.',
  'decimal>octal':
    'Octal is the base to reach for when you want the permission digits of a Unix file, or an old computer word split into threes. A whole number is divided by eight repeatedly, and the remainders, read from the last to the first, are the octal digits. Each division is written out, which makes it easy to confirm the answer with a pencil.',
  'octal>binary':
    'One octal digit is exactly three bits, so converting costs nothing but a lookup: 7 is 111, 5 is 101, 0 is 000. That is why a permission string expands so neatly into a ladder of switches. The page prints the three bits for each digit, joins them and trims the useless zeros at the left, leaving a result you can read bit by bit.',
  'binary>octal':
    'To compress bits into octal, cut the string into threes starting from the right, padding the left with zeros if the last group is short. Each triple names one digit from 0 to 7. The groups are laid out so you can watch a long string turn into a short octal number, the notation of old minicomputer listings and Unix mode bits.',
  'octal>hex':
    'Octal and hex never touch directly, because three bits and four bits do not line up, so the sensible route is through binary: spell out every octal digit, then regroup the whole string into fours. Both stages are shown. It helps when a legacy document gives a value in octal and the tool in front of you wants hexadecimal.',
  'hex>octal':
    'Converting hex to octal crosses the same bridge in the opposite direction: each hex digit becomes four bits, and the bits are cut into threes from the right to read off the octal digits. The intermediate bits are printed so you can see why the answer comes out as it does. Useful when a register map is in hex and a permission-style mask is wanted in octal.',
};

const group = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const upper = (s: string): string => s.toUpperCase();
/** Value of one digit character, 0 to 15, by lookup, as item 11.10 requires. */
const digitValue = (ch: string): bigint => BigInt('0123456789abcdef'.indexOf(ch.toLowerCase()));
/** A string of bits as a BigInt. */
const fromBits = (bits: string): bigint => BigInt(`0b${bits}`);
const digitOf = (n: bigint): string => n.toString(36).toUpperCase();

/** Digits typed by the visitor, tidied: spaces and underscores dropped, a 0b, 0o or 0x prefix allowed. */
function tidy(raw: string, info: BaseInfo): string {
  let s = raw.replace(/[\s_]/g, '');
  const prefix = { 2: /^0b/i, 8: /^0o/i, 16: /^0x/i, 10: /^$/ }[info.base];
  s = s.replace(prefix, '');
  return s;
}

function parse(digits: string, base: Base): bigint {
  let n = 0n;
  const b = BigInt(base);
  for (const ch of digits) n = n * b + digitValue(ch);
  return n;
}

/** Place values added up: 32 + 8 + 4 + 1 = 45. At most eight terms are written out. */
function expansion(digits: string, base: Base, value: bigint): string {
  const b = BigInt(base);
  const terms: string[] = [];
  const last = digits.length - 1;
  let place = 1n;
  const places: bigint[] = [];
  for (let k = 0; k < digits.length; k++) {
    places.unshift(place);
    place *= b;
  }
  for (let k = 0; k <= last; k++) {
    const d = digitValue(digits[k]);
    if (d === 0n) continue;
    terms.push(base === 2 ? `${places[k]}` : `${d} × ${places[k]}`);
  }
  const shown = terms.length > 8 ? `${terms.slice(0, 8).join(' + ')} + …` : terms.join(' + ');
  return `${shown || '0'} = ${group(value.toString())}`;
}

/** Repeated division, remainders read from the last to the first. At most ten steps are written out. */
function division(value: bigint, base: Base): string {
  if (value === 0n) return 'Zero is 0 in every base.';
  const b = BigInt(base);
  const steps: string[] = [];
  let n = value;
  while (n > 0n) {
    const q = n / b;
    const r = n % b;
    steps.push(`${group(n.toString())} ÷ ${base} = ${group(q.toString())} remainder ${r}${base === 16 ? ` (${digitOf(r)})` : ''}`);
    n = q;
  }
  const shown = steps.length > 10 ? `${steps.slice(0, 10).join('; ')}; … (${steps.length} steps in all)` : steps.join('; ');
  return `${shown}. Reading the remainders from the last step back to the first gives ${upper(value.toString(base))}.`;
}

const chunk = (s: string, size: number): string[] => {
  const padded = s.padStart(Math.ceil(s.length / size) * size, '0');
  return padded.match(new RegExp(`.{${size}}`, 'g')) ?? [];
};
const cap = (items: string[], n = 16): string => (items.length > n ? `${items.slice(0, n).join(' ')} …` : items.join(' '));

/** Regrouping bits: binary to hex or octal in groups of four or three, and back; octal and hex go through binary. */
function regroup(digits: string, from: Base, to: Base): string {
  if (from === 2) {
    const size = to === 16 ? 4 : 3;
    const groups = chunk(digits, size);
    const mapped = groups.map((g) => upper(fromBits(g).toString(to)));
    return `Group the bits in ${size === 4 ? 'fours' : 'threes'} from the right, adding zeros on the left if needed: ${cap(groups)}. Each group is one ${to === 16 ? 'hex' : 'octal'} digit: ${cap(mapped)}.`;
  }
  const size = from === 16 ? 4 : 3;
  const bits = [...digits].map((ch) => digitValue(ch).toString(2).padStart(size, '0'));
  if (to === 2) {
    const joined = bits.join('').replace(/^0+(?=.)/, '');
    return `Each ${from === 16 ? 'hex' : 'octal'} digit is ${size} bits: ${cap(bits)}. Joined, and with leading zeros dropped, that is ${joined}.`;
  }
  const all = bits.join('');
  const size2 = to === 16 ? 4 : 3;
  const groups = chunk(all.replace(/^0+(?=.)/, ''), size2);
  const mapped = groups.map((g) => upper(fromBits(g).toString(to)));
  return `Write each ${from === 16 ? 'hex' : 'octal'} digit as ${size} bits: ${cap(bits)}. Regroup the bits in ${size2 === 4 ? 'fours' : 'threes'} from the right: ${cap(groups)}. Each group is one ${to === 16 ? 'hex' : 'octal'} digit: ${cap(mapped)}.`;
}

function working(digits: string, from: Base, to: Base, value: bigint): string {
  if (to === 10) return expansion(digits, from, value);
  if (from === 10) return division(value, to);
  return regroup(digits, from, to);
}

const out = (name: string, label: string, highlight = false) => ({ name, label, format: 'text' as const, ...(highlight ? { highlight: true } : {}) });
const BAD = 'That is not a valid number in this base';

function pairCalculate(src: BaseInfo, dst: BaseInfo): CalculatorConfig['calculate'] {
  return (i) => {
    const digits = tidy(String(i.x ?? ''), src);
    if (!digits || digits.length > 64 || !src.digits.test(digits)) return { result: BAD, dec: '', bits: '', working: '' };
    const value = parse(digits, src.base);
    const shown = dst.base === 10 ? group(value.toString()) : upper(value.toString(dst.base));
    const bitCount = value === 0n ? 1 : value.toString(2).length;
    return {
      result: shown,
      dec: group(value.toString()),
      bits: `${bitCount} ${bitCount === 1 ? 'bit' : 'bits'}`,
      working: working(upper(digits), src.base, dst.base, value),
    };
  };
}

/** Scenario values, written in the source base, specific to each page (seeded by its slug). */
function scenariosFor(slug: string, src: BaseInfo): Scenario[] {
  const next = lcg(hash32(slug));
  const seen = new Set<string>();
  const list: Scenario[] = [];
  const ranges = [255, 1023, 4095, 65535, 999999, 16777215];
  while (list.length < 10) {
    const n = BigInt(2 + (next() % ranges[list.length % ranges.length]));
    const text = upper(n.toString(src.base));
    if (seen.has(text)) continue;
    seen.add(text);
    list.push({ label: text, inputs: { x: text } });
  }
  return list;
}

function specForPair(fromKey: string, toKey: string): Spec {
  const src = BASES[fromKey];
  const dst = BASES[toKey];
  const slug = `${src.slug}-to-${dst.slug}-converter`;
  const key = `${fromKey}>${toKey}`;
  const sample = DEFAULTS[key];
  const run = pairCalculate(src, dst);
  const sampleOut = run({ x: sample });
  const sampleWork = String(sampleOut.working);
  const toDec = dst.base === 10;
  const fromDec = src.base === 10;
  const method = toDec
    ? `To read it as decimal, multiply each digit by the value of its place and add the results; zeros add nothing.`
    : fromDec
      ? `To write a decimal number in ${dst.name}, divide by ${dst.base} again and again and read the remainders from the last to the first.`
      : src.base === 2 || dst.base === 2
        ? `Because ${src.base === 2 ? dst.base : src.base} is a power of two, the conversion is only regrouping bits, with no arithmetic at all.`
        : `Octal and hexadecimal both group bits, so the quickest route goes through binary: spell out the bits, then regroup them.`;
  return {
    slug,
    category: 'conversion',
    tier: 3,
    subCluster: 'number systems',
    title: `${src.name === 'hexadecimal' ? 'Hex' : capitalise(src.name)} to ${dst.name === 'hexadecimal' ? 'Hex' : capitalise(dst.name)} Converter with Steps`,
    h1: `${src.name === 'hexadecimal' ? 'Hex' : capitalise(src.name)} to ${dst.name === 'hexadecimal' ? 'Hex' : capitalise(dst.name)} Converter`,
    metaDescription: `Convert a ${src.name} number to ${dst.name} and see the working, the decimal value and the bits needed. Whole numbers up to 64 digits.`,
    about: ABOUT[key],
    inputs: [{ name: 'x', label: src.label, type: 'text' as const, default: sample, validator: z.string().trim().min(1).max(90) }],
    outputs: [out('result', `${capitalise(dst.name)} result`, true), out('dec', 'Decimal value'), out('bits', 'Bits needed'), out('working', 'Working')],
    calculate: run,
    formulaDescription: toDec
      ? 'A number with digits dₖ…d₀ in base b has the value Σ dᵢ bⁱ. Each digit is multiplied by its place value and the products are added, in exact integer arithmetic.'
      : fromDec
        ? `Divide the number by ${dst.base} repeatedly. The remainders, read from the last division to the first, are the digits in base ${dst.base}. All arithmetic is exact integer arithmetic.`
        : 'Binary, octal and hexadecimal are all bases that are powers of two, so the digits regroup directly: three bits make an octal digit and four bits make a hex digit.',
    formulaLatex: toDec ? 'N = \\sum_{i} d_{i}\\, b^{i}' : undefined,
    workedExample: `${sample} in ${src.name} is ${sampleOut.result} in ${dst.name} (decimal ${sampleOut.dec}). ${sampleWork}`,
    faq: [
      {
        question: `How do I convert ${src.name} to ${dst.name} by hand?`,
        answer: `${method} For example, ${sample} in ${src.name} becomes ${sampleOut.result} in ${dst.name}.`,
      },
      {
        question: `Does the ${src.name} to ${dst.name} converter accept negative numbers or fractions?`,
        answer: 'No. It converts whole numbers from zero up, up to 64 digits, exactly. A prefix such as 0x or 0b is allowed and spaces are ignored.',
      },
      {
        question: `How many bits does ${sample} need?`,
        answer: `The ${src.name} number ${sample} has the decimal value ${sampleOut.dec} and needs ${sampleOut.bits}.`,
      },
    ],
    introOutputs: ['result', 'dec'],
    scenarios: scenariosFor(slug, src),
    relatedSlugs: ['binary-converter', `${dst.slug}-to-${src.slug}-converter`],
    checks: KNOWN[key].map(([x, result]) => ({ inputs: { x }, expect: { result } })),
    lastUpdated: '2026-12-05',
  };
}

const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const ascii = (text: string): string[] => [...text].map((ch) => ch.charCodeAt(0).toString(2).padStart(8, '0'));

export const TEXT_SPECS: Spec[] = [
  {
    slug: 'text-to-binary-converter',
    category: 'conversion',
    tier: 3,
    subCluster: 'number systems',
    title: 'Text to Binary Converter: ASCII Characters as 8-Bit Codes',
    h1: 'Text to Binary Converter',
    metaDescription:
      'Turn plain text into binary, one 8-bit ASCII code per character, with the decimal and hex code of each. Letters, digits and common symbols.',
    about:
      'A computer never stores letters, only numbers, and the old standard that fixed those numbers is ASCII. Type a word here and each character is swapped for its code, then written in eight bits, so Hi turns into 01001000 01101001. The decimal and hex code of every character appear alongside, a convenient way to learn how text sits in memory or to test a tiny encoding by hand.',
    inputs: [{ name: 'x', label: 'Text (ASCII characters only)', type: 'text' as const, default: 'Hello', validator: z.string().min(1).max(60) }],
    outputs: [out('bin', 'Binary', true), out('dec', 'Decimal codes'), out('hex', 'Hex codes'), out('count', 'Size')],
    calculate: (i) => {
      const text = String(i.x ?? '');
      if (!text || [...text].some((ch) => ch.charCodeAt(0) > 127)) return { bin: 'Use ASCII characters only (codes 0 to 127)', dec: '', hex: '', count: '' };
      const codes = [...text].map((ch) => ch.charCodeAt(0));
      return {
        bin: ascii(text).join(' '),
        dec: codes.join(' '),
        hex: codes.map((c) => c.toString(16).toUpperCase().padStart(2, '0')).join(' '),
        count: `${codes.length} ${codes.length === 1 ? 'character' : 'characters'}, ${codes.length * 8} bits`,
      };
    },
    formulaDescription:
      'Each character is replaced by its ASCII code, a number from 0 to 127, written as eight binary digits with leading zeros. For example H is 72, which is 01001000.',
    workedExample: 'The word Hi is the two codes 72 and 105. In binary that is 01001000 and 01101001, so the text is 16 bits long.',
    faq: [
      {
        question: 'What about accented letters and emoji?',
        answer: 'They are outside ASCII and need more than one byte in UTF-8. This page covers codes 0 to 127 only.',
      },
      { question: 'Why eight bits per character?', answer: 'ASCII needs seven bits, and the eighth is kept as zero so that each character fills one byte.' },
      { question: 'Are upper and lower case different?', answer: 'Yes. A is 65 and a is 97, which differ by exactly 32, a single bit.' },
    ],
    introOutputs: ['bin'],
    scenarios: ['Hi', 'Hello', 'Calc', 'A1', 'Code 42', 'Wi-Fi', 'ok?', 'Go!', 'Sum', 'x+y'].map((x) => ({ label: `"${x}"`, inputs: { x } })),
    relatedSlugs: ['binary-to-text-converter', 'binary-converter', 'binary-to-decimal-converter'],
    checks: [
      { inputs: { x: 'Hi' }, expect: { bin: '01001000 01101001', dec: '72 105', hex: '48 69', count: '2 characters, 16 bits' } },
      { inputs: { x: 'A' }, expect: { bin: '01000001', dec: '65', hex: '41', count: '1 character, 8 bits' } },
      { inputs: { x: 'a1' }, expect: { bin: '01100001 00110001', dec: '97 49', hex: '61 31', count: '2 characters, 16 bits' } },
    ],
    lastUpdated: '2026-12-05',
  },
  {
    slug: 'binary-to-text-converter',
    category: 'conversion',
    tier: 3,
    subCluster: 'number systems',
    title: 'Binary to Text Converter: Read 8-Bit ASCII Codes',
    h1: 'Binary to Text Converter',
    metaDescription: 'Decode binary into plain text by reading it eight bits at a time as ASCII codes, with the decimal code of each character.',
    about:
      'Messages sent as ones and zeros are decoded eight bits at a time. Paste the bits, with or without gaps between the bytes, and the page slices them into groups of eight, reads each group as an ASCII code from 0 to 127 and prints the matching letter, digit or symbol. The decimal code of every byte is listed as well, which lets you follow how the message was assembled. If the length is not a whole number of bytes, or a code lies beyond the ASCII range, you are told rather than shown a wrong answer.',
    inputs: [
      {
        name: 'x',
        label: 'Binary (groups of 8 bits)',
        type: 'text' as const,
        default: '01001111 01110000 01110101 01110011',
        validator: z.string().trim().min(1).max(600),
      },
    ],
    outputs: [out('text', 'Text', true), out('dec', 'Decimal codes'), out('count', 'Size')],
    calculate: (i) => {
      const bits = String(i.x ?? '').replace(/\s+/g, '');
      if (!/^[01]+$/.test(bits) || bits.length % 8 !== 0) return { text: 'Enter only 0 and 1, in whole groups of 8 bits', dec: '', count: '' };
      const codes = (bits.match(/.{8}/g) ?? []).map((b) => Number(fromBits(b)));
      if (codes.some((c) => c > 127)) return { text: 'Codes above 127 are outside ASCII', dec: codes.join(' '), count: '' };
      return {
        text: codes.map((c) => String.fromCharCode(c)).join(''),
        dec: codes.join(' '),
        count: `${codes.length} ${codes.length === 1 ? 'character' : 'characters'}, ${bits.length} bits`,
      };
    },
    formulaDescription:
      'The bits are split into bytes of eight. Each byte is read as a binary number from 0 to 127 and replaced by the ASCII character with that code.',
    workedExample: 'The bytes 01001111 01110000 01110101 01110011 are 79, 112, 117 and 115, which are the letters O, p, u and s, so the message reads Opus.',
    faq: [
      {
        question: 'Do I need spaces between the bytes?',
        answer: 'No. Spaces are ignored, so a long unbroken string of bits works as long as the length is a multiple of eight.',
      },
      {
        question: 'Why does a code above 127 not decode?',
        answer: 'ASCII stops at 127. Larger values belong to other character sets or to multi-byte UTF-8, which this page does not read.',
      },
      {
        question: 'Can binary hold anything other than text?',
        answer: 'Yes. The same bits could be a number, a colour or part of an image. The page assumes plain ASCII text.',
      },
    ],
    introOutputs: ['text'],
    scenarios: ['Yes', 'Pi', 'Zed', 'Bye', '2026', 'Fox', 'Max 9', 'Ray'].map((w) => {
      const x = ascii(w).join(' ');
      return { label: x, inputs: { x } };
    }),
    relatedSlugs: ['text-to-binary-converter', 'binary-converter', 'binary-to-decimal-converter'],
    checks: [
      { inputs: {}, expect: { text: 'Opus', dec: '79 112 117 115', count: '4 characters, 32 bits' } },
      { inputs: { x: '01001000 01101001' }, expect: { text: 'Hi', dec: '72 105', count: '2 characters, 16 bits' } },
      { inputs: { x: '00110100 00110010' }, expect: { text: '42', dec: '52 50', count: '2 characters, 16 bits' } },
    ],
    lastUpdated: '2026-12-05',
  },
];

export const SPECS: Spec[] = [...PAIRS.map(([a, b]) => specForPair(a, b)), ...TEXT_SPECS];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
