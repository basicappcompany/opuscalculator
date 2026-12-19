import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const TEXT = makeTool('text');
const DEV = makeTool('developer');
const DATA = makeTool('data');
const TIME = makeTool('time');
const BUSINESS = makeTool('business');
const out = (value: string, label = 'Result', rows = 4): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string =>
  `${n < 0 ? '-' : ''}$${Math.abs(n)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};

export const TEXT_Y = [
  TEXT({
    slug: 'emoji-remover',
    name: 'Emoji Remover',
    title: 'Emoji Remover: Strip Emoji and Pictographs From Text',
    desc: 'Remove emoji and other pictographs from text, tidy the spaces they leave behind and see how many were taken out. Free, private and instant.',
    lead: 'Paste text to strip out every emoji and keep the words.',
    about:
      'Emoji are fine in chat but they can break a spreadsheet import, confuse an older database or look out of place in a formal document. The tool finds every emoji and pictograph in your text, including those with skin tone or variation marks, and takes them out. The gaps they leave are tidied, so a smile between two words does not leave a double space behind. Letters, digits, punctuation and line breaks are kept exactly as they were.',
    steps: ['Paste your text.', 'Read the cleaned text and the count removed.', 'Copy the result.'],
    faq: [
      [
        'Are plain symbols such as the copyright sign removed?',
        'Only if they are treated as pictographs. Ordinary punctuation, currency signs and letters are always kept, so prices and sentences stay as written.',
      ],
      [
        'What about emoji built from several parts?',
        'Skin tone and joined emoji are removed as one, but a few joined sequences may leave a stray joiner, which is invisible and harmless in most text.',
      ],
      [
        'Does it change my line breaks?',
        'No. Lines stay where they are, and only repeated spaces within each line are collapsed to one after the emoji are taken out.',
      ],
      [
        'Can I count emoji instead of removing them?',
        'Yes, the emoji counter tool lists and counts them without changing your text, which helps when you only need a total.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Hi \u{1F600} there \u{1F389}', { rows: 4 })],
    run: (v) => {
      const re = /\p{Extended_Pictographic}(?:\uFE0F|\u200D|[\u{1F3FB}-\u{1F3FF}])*/gu;
      const n = (v.t.match(re) ?? []).length;
      const res = v.t
        .replace(re, '')
        .split(/\r?\n/)
        .map((l) => l.replace(/[ \t]{2,}/g, ' ').trim())
        .join('\n');
      return [out(res, 'Cleaned text'), stats(['Emoji removed', String(n)])];
    },
    checks: [{ includes: ['Hi there', 'Emoji removed: 2'] }, { values: { t: 'plain' }, includes: ['plain', 'Emoji removed: 0'] }],
    related: ['emoji-counter', 'text-cleaner'],
  }),
];

const toBits = (n: bigint, bits: number): bigint => (n < 0n ? (1n << BigInt(bits)) + n : n);

export const DEVELOPER_W = [
  DEV({
    slug: 'twos-complement-calculator',
    name: "Two's Complement Calculator",
    title: "Two's Complement Calculator: Signed Integers in Binary",
    desc: "Write a signed whole number in two's complement binary and hex for a chosen bit width, and see the range that width can hold. Free.",
    lead: "Enter a signed whole number and a bit width to see its two's complement form.",
    about:
      "Computers store negative whole numbers in two's complement. The top bit is the sign, and a negative number is written as two to the power of the width, minus its size. In 8 bits, minus 5 is 256 minus 5, which is 251, or 11111011. The tool does this for the width you choose, shows the binary and hex forms, and tells you the range that width can hold. A number outside that range does not fit and is reported rather than wrapped.",
    steps: ['Enter a signed whole number.', 'Choose the bit width.', 'Read the binary and hex forms and the range.'],
    faq: [
      [
        "How do I find the two's complement by hand?",
        'Write the positive number in binary, flip every bit, and add 1. For 5 that is 00000101, then 11111010, then 11111011, which is minus 5 in 8 bits.',
      ],
      [
        'What range does a width hold?',
        'From minus two to the power of width minus one, up to that power minus one. For 8 bits that is minus 128 to 127, which the tool shows for each width.',
      ],
      [
        'Why is the range not symmetric?',
        'Zero takes one of the non-negative patterns, so there is one more negative value than positive. In 8 bits minus 128 exists but plus 128 does not.',
      ],
      [
        'Why use it at all?',
        'Because addition and subtraction then work with the same circuit for signed and unsigned numbers, which keeps processors simple and fast.',
      ],
    ],
    fields: [
      f.text('n', 'Signed whole number', '-5'),
      f.select('b', 'Bit width', '8', [
        ['4', '4 bits'],
        ['8', '8 bits'],
        ['16', '16 bits'],
        ['32', '32 bits'],
      ]),
    ],
    run: (v) => {
      const t = v.n.trim();
      if (!/^-?\d+$/.test(t)) return [msg('error', 'Enter a whole number, with a minus sign if it is negative.')];
      const bits = Number(v.b);
      const n = BigInt(t);
      const hi = (1n << BigInt(bits - 1)) - 1n;
      const lo = -(1n << BigInt(bits - 1));
      if (n < lo || n > hi) return [msg('error', `${t} does not fit in ${bits} bits. The range is ${lo} to ${hi}.`)];
      const u = toBits(n, bits);
      return [stats(['Binary', u.toString(2).padStart(bits, '0')], ['Hex', u.toString(16).padStart(bits / 4, '0')], ['Range', `${lo} to ${hi}`])];
    },
    checks: [
      { includes: ['Binary: 11111011', 'Hex: fb', 'Range: -128 to 127'] },
      { values: { n: '5' }, includes: ['Binary: 00000101'] },
      { values: { n: '200' }, includes: ['does not fit in 8 bits'] },
    ],
    related: ['bitwise-calculator', 'binary-calculator'],
  }),
  DEV({
    slug: 'binary-to-hex-converter',
    name: 'Binary to Hex Converter',
    title: 'Binary to Hex Converter: Group Bits Into Hex Digits',
    desc: 'Convert a binary number to hexadecimal by grouping the bits in fours, and see the decimal value as well. Free, private and instant.',
    lead: 'Type a binary number to see it as hexadecimal.',
    about:
      'Hexadecimal is a short way of writing binary. Each hex digit stands for exactly four bits, so you split the binary number into groups of four from the right and replace each group with its digit. The group 1010 is a and 1011 is b, so 10101011 is ab. The tool pads the left side with zeros when the length is not a multiple of four, keeps leading zeros you typed, and also shows the decimal value for a quick check.',
    steps: ['Type the binary number.', 'Read the hex digits.', 'Check the decimal value if you need it.'],
    faq: [
      [
        'How do I convert binary to hex by hand?',
        'Split the bits into groups of four starting from the right, adding zeros on the left if needed, and replace each group with its hex digit from 0 to f.',
      ],
      [
        'Why groups of four?',
        'Because four bits give sixteen patterns, exactly the sixteen hex digits. That clean fit is why hex is the usual short form of binary.',
      ],
      [
        'Are leading zeros kept?',
        'Yes. A byte written as 00001111 becomes 0f and not f, which matters for fixed-width values such as colours and memory dumps.',
      ],
      ['Can I paste spaced groups?', 'Yes. Spaces, underscores and an optional 0b prefix are removed first, so 1010 1011 is read as one number.'],
    ],
    fields: [f.text('b', 'Binary number', '10101011')],
    run: (v) => {
      const t = v.b.trim().replace(/^0b/i, '').replace(/[\s_]/g, '');
      if (!/^[01]+$/.test(t)) return [msg('error', 'Use only the digits 0 and 1.')];
      const n = BigInt(`0b${t}`);
      return [stats(['Hex', n.toString(16).padStart(Math.ceil(t.length / 4), '0')], ['Decimal', n.toString()])];
    },
    checks: [
      { includes: ['Hex: ab', 'Decimal: 171'] },
      { values: { b: '00001111' }, includes: ['Hex: 0f'] },
      { values: { b: '102' }, includes: ['digits 0 and 1'] },
    ],
    related: ['hex-to-binary-converter', 'binary-to-decimal-converter'],
  }),
  DEV({
    slug: 'hex-to-binary-converter',
    name: 'Hex to Binary Converter',
    title: 'Hex to Binary Converter: Expand Each Hex Digit to Bits',
    desc: 'Convert a hexadecimal number to binary by turning each digit into four bits, with the bits shown in groups. Free, private and instant.',
    lead: 'Type a hex number to see it as binary.',
    about:
      'Each hexadecimal digit expands to exactly four binary digits, so the conversion needs no arithmetic at all. The digit a is 1010, the digit 3 is 0011 and f is 1111. Put the groups side by side and you have the binary number, so a3 is 10100011. The tool keeps the leading zeros of each digit, shows the result in groups of four so it is easy to read, and accepts an optional 0x prefix, spaces and underscores in the input.',
    steps: ['Type the hex number.', 'Read the binary digits.', 'Use the grouped form for easy reading.'],
    faq: [
      [
        'How do I convert hex to binary by hand?',
        'Replace each hex digit with its four-bit pattern from a table, so 3 becomes 0011 and a becomes 1010, then join the groups in order.',
      ],
      [
        'Why are leading zeros kept?',
        'Because each digit is exactly four bits wide. Dropping the zeros of the first digit would change the width, which matters for fixed-size fields.',
      ],
      ['Can I use upper or lower case?', 'Both work. A to F and a to f mean the same digits, and the binary result is identical whichever you type.'],
      [
        'How is this different from hex to decimal?',
        'Binary keeps the bit pattern visible, which is useful for flags and masks, while decimal gives the numeric value for use in calculations.',
      ],
    ],
    fields: [f.text('h', 'Hex number', 'a3')],
    run: (v) => {
      const t = v.h.trim().replace(/^0x/i, '').replace(/[\s_]/g, '');
      if (!/^[0-9a-f]+$/i.test(t)) return [msg('error', 'Use only the digits 0 to 9 and the letters a to f.')];
      const g = [...t].map((c) => parseInt(c, 16).toString(2).padStart(4, '0'));
      return [stats(['Binary', g.join('')], ['Binary (grouped)', g.join(' ')])];
    },
    checks: [
      { includes: ['Binary: 10100011', 'Binary (grouped): 1010 0011'] },
      { values: { h: '0x0F' }, includes: ['Binary: 00001111'] },
      { values: { h: 'g' }, includes: ['letters a to f'] },
    ],
    related: ['binary-to-hex-converter', 'hex-to-decimal-converter'],
  }),
];

export const DATA_V = [
  DATA({
    slug: 'standard-deviation-calculator',
    name: 'Standard Deviation Calculator',
    title: 'Standard Deviation Calculator: Population and Sample',
    desc: 'Work out the population and sample standard deviation of a list of numbers, with the mean and the count. Free, private and instant.',
    lead: 'Paste numbers to find their standard deviation, as a population and as a sample.',
    about:
      "The standard deviation tells you how far values typically sit from their mean. A small value means the numbers cluster tightly and a large one means they are spread out. Take each value's distance from the mean, square it, average the squares and take the square root. For a whole population you divide by the count, and for a sample by one less than the count. The tool gives both, together with the mean and the number of values.",
    steps: ['Paste your numbers.', 'Read the mean and both standard deviations.', 'Choose the sample figure if your data is a sample.'],
    faq: [
      [
        'What is the difference between population and sample?',
        'Use the population figure when you have every value, and the sample figure when the values are a sample of a larger group, because it corrects for the missing ones.',
      ],
      [
        'Why divide by one less for a sample?',
        'A sample sits closer to its own mean than to the true mean, so dividing by n minus 1 corrects the bias and gives a better estimate of the spread.',
      ],
      [
        'What does a standard deviation of 2 mean?',
        'That values typically lie about 2 units from the mean, in the same units as the data. Roughly two thirds of a bell-shaped set lie within one deviation.',
      ],
      [
        'Can the standard deviation be zero?',
        'Only when every value is the same. Then nothing is spread out, so the deviation is zero and the sample figure needs at least two values.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '2 4 4 4 5 5 7 9', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter at least one number.')];
      const mean = n.reduce((a, b) => a + b, 0) / n.length;
      const ss = n.reduce((a, b) => a + (b - mean) ** 2, 0);
      return [
        stats(
          ['Count', String(n.length)],
          ['Mean', r4(mean)],
          ['Population standard deviation', r4(Math.sqrt(ss / n.length))],
          ['Sample standard deviation', n.length > 1 ? r4(Math.sqrt(ss / (n.length - 1))) : 'Needs two values'],
        ),
      ];
    },
    checks: [
      { includes: ['Count: 8', 'Mean: 5', 'Population standard deviation: 2', 'Sample standard deviation: 2.1381'] },
      { values: { n: '5' }, includes: ['Needs two values'] },
      { values: { n: '1 x' }, includes: ['not a number'] },
    ],
    related: ['variance-calculator', 'coefficient-of-variation'],
  }),
  DATA({
    slug: 'nth-root-calculator',
    name: 'Nth Root Calculator',
    title: 'Nth Root Calculator: Square, Cube and Higher Roots',
    desc: 'Find the nth root of a number, such as the square root, cube root or fourth root, and check it by raising the answer back to the power. Free.',
    lead: 'Enter a number and a root index to find the nth root.',
    about:
      'The nth root of a number is the value that gives the number when multiplied by itself n times. The square root of 81 is 9, and its fourth root is 3, since 3 times 3 times 3 times 3 is 81. The tool takes any root index from 2 to 100. An even root of a negative number has no real answer, but an odd root does, so the cube root of minus 27 is minus 3. It also raises the answer back to the power as a check.',
    steps: ['Enter the number.', 'Enter the root index, n.', 'Read the root and the check.'],
    faq: [
      [
        'What is the difference between a square root and a cube root?',
        'A square root is the value that multiplied by itself gives the number, and a cube root is the value that must be used three times to give it.',
      ],
      [
        'Why can I not take an even root of a negative number?',
        'Any real number multiplied by itself an even number of times is positive, so no real value gives a negative result. Complex numbers are needed.',
      ],
      [
        'Is the nth root the same as a power of one over n?',
        'Yes. The nth root of x equals x raised to the power of 1 over n, which is how the tool and most calculators compute it.',
      ],
      [
        'Why is the check not exactly the original?',
        'Roots are often decimals that never end, so the answer is rounded to four places and raising it back may differ slightly from the number you typed.',
      ],
    ],
    fields: [f.num('x', 'Number', 81, { step: 1 }), f.num('n', 'Root index, n (2 to 100)', 4, { min: 2, max: 100, step: 1 })],
    run: (v) => {
      const [x, n] = [num(v.x), num(v.n)];
      if (!Number.isFinite(x) || !Number.isInteger(n) || n < 2 || n > 100) return [msg('error', 'Enter a number and a whole root index from 2 to 100.')];
      if (x < 0 && n % 2 === 0) return [msg('error', 'An even root of a negative number is not a real number.')];
      const root = (x < 0 ? -1 : 1) * Math.abs(x) ** (1 / n);
      return [stats(['Root', r4(root)], ['Check (root to the power n)', r4(Number(root.toFixed(4)) ** n)])];
    },
    checks: [
      { includes: ['Root: 3', 'Check (root to the power n): 81'] },
      { values: { x: '-27', n: '3' }, includes: ['Root: -3'] },
      { values: { x: '-4', n: '2' }, includes: ['not a real number'] },
    ],
    related: ['harmonic-mean-calculator', 'geometric-mean-calculator'],
  }),
  DATA({
    slug: 'logarithm-calculator',
    name: 'Logarithm Calculator',
    title: 'Logarithm Calculator: Any Base, Natural Log, Log 2 and 10',
    desc: 'Find the logarithm of a positive number to any base, along with the natural log, the base 2 log and the base 10 log. Free and instant.',
    lead: 'Enter a positive number and a base to find the logarithm.',
    about:
      'A logarithm answers the question: to what power must the base be raised to give this number? The base 10 logarithm of 1000 is 3, since 10 to the power 3 is 1000. Logarithms turn multiplication into addition, which is why they appear in decibels, earthquake scales, acidity and the growth of compound interest. The tool gives the logarithm to the base you choose, plus the natural log, the base 2 log and the base 10 log.',
    steps: ['Enter a positive number.', 'Enter the base, which must be positive and not 1.', 'Read the four logarithms.'],
    faq: [
      [
        'What is a natural logarithm?',
        'A logarithm to the base e, which is about 2.71828. It is written ln and is the natural choice in growth and decay and in calculus.',
      ],
      [
        'Why must the number be positive?',
        'No real power of a positive base gives zero or a negative number, so the logarithm of such a value is not a real number.',
      ],
      [
        'Why can the base not be 1?',
        'Because 1 raised to any power is 1, so it can never reach another number. The base must be positive and different from 1.',
      ],
      [
        'How do I change the base?',
        'Divide the logarithm of the number by the logarithm of the new base, using any common base for both. The tool does this to give your base.',
      ],
    ],
    fields: [f.num('x', 'Number (above 0)', 1000, { min: 0, step: 1 }), f.num('b', 'Base (above 0, not 1)', 10, { min: 0, step: 1 })],
    run: (v) => {
      const [x, b] = [num(v.x), num(v.b)];
      if (!(x > 0)) return [msg('error', 'The number must be above zero.')];
      if (!(b > 0) || b === 1) return [msg('error', 'The base must be above zero and not 1.')];
      return [
        stats(
          ['Log to your base', r4(Math.log(x) / Math.log(b))],
          ['Natural log (ln)', r4(Math.log(x))],
          ['Log base 2', r4(Math.log2(x))],
          ['Log base 10', r4(Math.log10(x))],
        ),
      ];
    },
    checks: [
      { includes: ['Log to your base: 3', 'Natural log (ln): 6.9078', 'Log base 2: 9.9658', 'Log base 10: 3'] },
      { values: { x: '0' }, includes: ['above zero'] },
      { values: { b: '1' }, includes: ['not 1'] },
    ],
    related: ['nth-root-calculator', 'shannon-entropy-calculator'],
  }),
  DATA({
    slug: 'triangular-number-checker',
    name: 'Triangular Number Checker',
    title: 'Triangular Number Checker: Is It 1, 3, 6, 10, 15, 21?',
    desc: 'Check whether a whole number is triangular, find its position in the sequence and see the triangular numbers around it. Free and instant.',
    lead: 'Enter a whole number to see if it is a triangular number.',
    about:
      'A triangular number counts the dots in a triangle with rows of 1, 2, 3 and so on. The sequence runs 1, 3, 6, 10, 15, 21, 28. The kth triangular number is k times k plus 1, divided by 2, which is also the sum of the whole numbers from 1 to k. To test a number n, the tool solves that formula for k and checks whether the answer is whole. It shows the position and the triangular numbers on each side of your number.',
    steps: ['Enter a whole number.', 'Read whether it is triangular and where it sits.', 'Look at the numbers on either side.'],
    faq: [
      [
        'What is the formula for a triangular number?',
        'The kth triangular number is k times k plus 1, divided by 2. For k equal to 6 that is 6 times 7 over 2, which is 21.',
      ],
      [
        'How is a triangular number related to a sum?',
        'It is the sum of the whole numbers from 1 up to k. The sum 1 plus 2 plus 3 plus 4 plus 5 plus 6 is 21, the sixth triangular number.',
      ],
      ['Is zero triangular?', 'Yes, as the zeroth term, an empty triangle with no dots. The tool counts it, and gives its position as 0.'],
      [
        'Where do triangular numbers appear?',
        'In handshake problems, since n people make a triangular number of handshakes, in bowling pin layouts and in the counting of pairs.',
      ],
    ],
    fields: [f.num('n', 'Whole number', 21, { min: 0, max: 1000000000000, step: 1 })],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 0 || n > 1e12) return [msg('error', 'Enter a whole number from 0 to 1,000,000,000,000.')];
      let k = Math.floor((Math.sqrt(8 * n + 1) - 1) / 2);
      while ((k * (k + 1)) / 2 > n) k--;
      while (((k + 1) * (k + 2)) / 2 <= n) k++;
      const t = (k * (k + 1)) / 2;
      return [
        stats(
          ['Triangular number', t === n ? 'Yes' : 'No'],
          ['Position', t === n ? String(k) : 'None'],
          ['Triangular number at or below', String(t)],
          ['Next triangular number', String(((k + 1) * (k + 2)) / 2)],
        ),
      ];
    },
    checks: [
      { includes: ['Triangular number: Yes', 'Position: 6', 'Next triangular number: 28'] },
      { values: { n: '20' }, includes: ['Triangular number: No', 'Position: None', 'Triangular number at or below: 15', 'Next triangular number: 21'] },
      { values: { n: '-1' }, includes: ['whole number from 0'] },
    ],
    related: ['perfect-square-checker', 'sum-and-product-calculator'],
  }),
];

export const BUSINESS_U = [
  BUSINESS({
    slug: 'customer-acquisition-cost-calculator',
    name: 'Customer Acquisition Cost Calculator',
    title: 'Customer Acquisition Cost Calculator: CAC and LTV Ratio',
    desc: 'Work out the customer acquisition cost from sales and marketing spend and new customers, and compare it with lifetime value. Free.',
    lead: 'Enter spend and new customers to see what each customer costs to win.',
    about:
      'Customer acquisition cost, or CAC, is what it costs on average to win one new customer. Divide the total sales and marketing spend for a period by the number of customers gained in the same period. With 50,000 spent and 400 new customers, the CAC is 125. It means more next to the lifetime value of a customer. A common rule of thumb is that lifetime value should be at least three times the CAC, otherwise growth may not pay for itself.',
    steps: ['Enter sales and marketing spend.', 'Enter new customers won in the same period.', 'Enter lifetime value to see the ratio, or leave it at zero.'],
    faq: [
      [
        'What should be included in the spend?',
        'Advertising, sales salaries, commissions, tools and the cost of marketing staff, for the same period in which the customers were gained.',
      ],
      [
        'What is a healthy LTV to CAC ratio?',
        'Many businesses aim for 3 or more, so each customer returns at least three times what it cost to win them, though the right figure depends on margins.',
      ],
      [
        'Should free or organic customers count?',
        'Blended CAC counts all new customers, which lowers the figure. Paid CAC counts only customers won through paid channels, and is the stricter measure.',
      ],
      [
        'Why does the period matter?',
        'Spend and customers must cover the same period, and sales cycles can lag, so a longer period often gives a steadier figure than a single month.',
      ],
    ],
    fields: [
      f.num('s', 'Sales and marketing spend ($)', 50000, { min: 0, step: 1000 }),
      f.num('n', 'New customers', 400, { min: 1, step: 1 }),
      f.num('l', 'Customer lifetime value ($, optional)', 500, { min: 0, step: 10 }),
    ],
    run: (v) => {
      const [s, n, l] = [num(v.s), num(v.n), num(v.l)];
      if (!(s >= 0) || !(n >= 1) || !(l >= 0)) return [msg('error', 'Enter spend of zero or more and at least one new customer.')];
      const cac = s / n;
      return l > 0 && cac > 0
        ? [stats(['Customer acquisition cost', money(cac)], ['LTV to CAC ratio', r4(l / cac)])]
        : [stats(['Customer acquisition cost', money(cac)])];
    },
    checks: [
      { includes: ['Customer acquisition cost: $125.00', 'LTV to CAC ratio: 4'] },
      { values: { l: '0' }, includes: ['Customer acquisition cost: $125.00'] },
      { values: { n: '0' }, includes: ['at least one new customer'] },
    ],
    related: ['customer-lifetime-value-calculator', 'roas-calculator'],
  }),
  BUSINESS({
    slug: 'churn-rate-calculator',
    name: 'Churn Rate Calculator',
    title: 'Churn Rate Calculator: Customers Lost and Retention Rate',
    desc: 'Work out the churn rate and retention rate from the customers at the start and the number lost, and see the yearly effect. Free.',
    lead: 'Enter customers at the start and how many were lost to find the churn rate.',
    about:
      'Churn is the share of customers who leave in a period, and retention is the share who stay. Divide the customers lost by the customers you had at the start. If you began with 1,000 customers and lost 50, churn is 5 percent and retention is 95 percent. A small monthly churn compounds quickly. At 5 percent a month, a business keeps only about 54 percent of its customers over a year. The tool shows that yearly effect for a monthly rate.',
    steps: ['Enter customers at the start of the period.', 'Enter customers lost during the period.', 'Read the churn, the retention and the yearly effect.'],
    faq: [
      [
        'Should new customers be counted?',
        'No. Count only customers who were there at the start, and those of them who left, so customers gained during the period do not hide the losses.',
      ],
      [
        'What is a good churn rate?',
        'It depends on the business. Consumer subscriptions often see a few percent a month, while enterprise software aims for much less, so compare with your own sector.',
      ],
      [
        'How is the yearly figure found?',
        'Retention is raised to the power of 12 for a monthly rate, and churn is one minus that. The tool assumes the period you entered is one month.',
      ],
      [
        'How can I reduce churn?',
        'Improve onboarding, fix the reasons customers give for leaving, reward long-term customers and contact those whose use is falling before they cancel.',
      ],
    ],
    fields: [f.num('s', 'Customers at the start', 1000, { min: 1, step: 10 }), f.num('l', 'Customers lost', 50, { min: 0, step: 1 })],
    run: (v) => {
      const [s, l] = [num(v.s), num(v.l)];
      if (!(s >= 1) || !(l >= 0) || l > s) return [msg('error', 'Enter at least one starting customer, and a loss between zero and that number.')];
      const churn = l / s;
      return [
        stats(
          ['Churn rate', `${r4(churn * 100)}%`],
          ['Retention rate', `${r4((1 - churn) * 100)}%`],
          ['Yearly churn if this is monthly', `${r4((1 - (1 - churn) ** 12) * 100)}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Churn rate: 5%', 'Retention rate: 95%', 'Yearly churn if this is monthly: 45.964%'] },
      { values: { l: '2000' }, includes: ['between zero and that number'] },
    ],
    related: ['customer-lifetime-value-calculator', 'employee-turnover-calculator'],
  }),
  BUSINESS({
    slug: 'net-promoter-score-calculator',
    name: 'Net Promoter Score Calculator',
    title: 'Net Promoter Score Calculator: NPS From Survey Counts',
    desc: 'Work out the net promoter score from the number of promoters, passives and detractors in a survey. Free, private and instant.',
    lead: 'Enter how many respondents are promoters, passives and detractors to get the NPS.',
    about:
      'The net promoter score summarises how likely customers are to recommend you, from a single question scored 0 to 10. Promoters score 9 or 10, passives 7 or 8 and detractors 0 to 6. The score is the percentage of promoters minus the percentage of detractors, so it runs from minus 100 to 100. With 60 promoters, 25 passives and 15 detractors out of 100, the score is 45. The tool shows the three shares as well.',
    steps: ['Enter the number of promoters.', 'Enter the number of passives and detractors.', 'Read the score and the shares.'],
    faq: [
      [
        'How is the NPS calculated?',
        'Take the percentage of promoters and subtract the percentage of detractors. Passives count in the total but do not change the difference.',
      ],
      [
        'What is a good NPS?',
        'Anything above zero means more promoters than detractors, and above 50 is often called excellent, but norms vary by industry, so compare with peers.',
      ],
      [
        'Which scores make a promoter?',
        'A 9 or 10 on the zero to ten scale. Scores of 7 and 8 are passives, and 0 to 6 are detractors, as in the standard method.',
      ],
      [
        'Can the score be negative?',
        'Yes, whenever detractors outnumber promoters. The lowest possible score is minus 100, when every respondent is a detractor.',
      ],
    ],
    fields: [
      f.num('p', 'Promoters (9 to 10)', 60, { min: 0, step: 1 }),
      f.num('a', 'Passives (7 to 8)', 25, { min: 0, step: 1 }),
      f.num('d', 'Detractors (0 to 6)', 15, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [p, a, d] = [num(v.p), num(v.a), num(v.d)];
      const t = p + a + d;
      if (![p, a, d].every((x) => Number.isInteger(x) && x >= 0) || t < 1)
        return [msg('error', 'Enter whole numbers of zero or more, with at least one response.')];
      return [
        stats(
          ['Net Promoter Score', r4(((p - d) / t) * 100)],
          ['Promoters', `${r4((p / t) * 100)}%`],
          ['Passives', `${r4((a / t) * 100)}%`],
          ['Detractors', `${r4((d / t) * 100)}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Net Promoter Score: 45', 'Promoters: 60%', 'Passives: 25%', 'Detractors: 15%'] },
      { values: { p: '0', a: '0', d: '0' }, includes: ['at least one response'] },
    ],
    related: ['conversion-rate-calculator', 'churn-rate-calculator'],
  }),
];

export const TIME_V = [
  TIME({
    slug: 'days-to-years-converter',
    name: 'Days to Years Converter',
    title: 'Days to Years Converter: Years, Months and Weeks',
    desc: 'Convert a number of days into years, months and weeks, using the average length of a year and month. Free, private and instant.',
    lead: 'Enter a number of days to see it in years, months and weeks.',
    about:
      'Days convert to longer units by dividing by the average length of each. A year is taken as 365.25 days, which allows for leap years, a month as one twelfth of that, or 30.4375 days, and a week as 7 days. A thousand days is about 2.74 years, 32.85 months or 142.86 weeks. The answers are averages, so they are right for planning and estimates but not for exact calendar dates. Use the date difference tool when you need whole calendar months.',
    steps: ['Enter the number of days.', 'Read the years, months and weeks.', 'Use the date difference tool for exact calendar months.'],
    faq: [
      [
        'Why is a year 365.25 days?',
        'Because most years have 365 days and every fourth has 366, so the long-run average is 365.25. The tool uses it so that long spans come out right.',
      ],
      [
        'Why is a month 30.4375 days?',
        'It is the average year divided by twelve. Real months have 28 to 31 days, so a count of days converted this way is an estimate.',
      ],
      [
        'Is the answer exact for dates?',
        'No. For the true number of calendar months and years between two dates, use the date difference tool, which counts from the real calendar.',
      ],
      [
        'How do I convert years back to days?',
        'Multiply by 365.25 for an average, or count the actual days between two dates if you need the exact figure for a given period.',
      ],
    ],
    fields: [f.num('d', 'Days', 1000, { min: 0, step: 1 })],
    run: (v) => {
      const d = num(v.d);
      if (!(d >= 0)) return [msg('error', 'Enter days of zero or more.')];
      return [stats(['Years', r4(d / 365.25)], ['Months', r4(d / 30.4375)], ['Weeks', r4(d / 7)])];
    },
    checks: [{ includes: ['Years: 2.7379', 'Months: 32.8542', 'Weeks: 142.8571'] }, { values: { d: '-1' }, includes: ['zero or more'] }],
    related: ['weeks-to-days-converter', 'date-difference'],
  }),
];
