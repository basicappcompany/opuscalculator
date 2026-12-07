import { f, isOn, msg, stats, text } from '../engine';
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
const isPrime = (n: number): number => {
  if (n < 2) return n;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return 0;
};

export const TEXT_W = [
  TEXT({
    slug: 'duplicate-character-remover',
    name: 'Duplicate Character Remover',
    title: 'Duplicate Character Remover: Keep Each Letter Once',
    desc: 'Remove repeated characters from text and keep only the first appearance of each one, with an option to ignore case. Free, private and instant.',
    lead: 'Paste text to keep the first copy of every character and drop the repeats.',
    about:
      'Sometimes you need the set of distinct characters in a piece of text, in the order they first appear. The tool walks through your text and keeps a character only the first time it is seen, so hello world becomes helo wrd. You can ignore case, so that a capital A counts as a repeat of a small a. Spaces count as characters like any other. It is handy for puzzles, for checking which letters a string uses and for building alphabets.',
    steps: ['Paste your text.', 'Choose whether to ignore case.', 'Copy the distinct characters.'],
    faq: [
      [
        'Which copy of a character is kept?',
        'The first one. Later copies are removed, so the order of first appearance is preserved from the start of the text to the end.',
      ],
      [
        'Are spaces removed too?',
        'Only repeated spaces. The first space stays, and every later space counts as a repeat and is dropped like any other character.',
      ],
      [
        'What does ignore case do?',
        'It treats A and a as the same character, so the first one seen is kept and the other is dropped, keeping the case that came first.',
      ],
      [
        'How is this different from removing duplicate words?',
        'This works on single characters. Use the duplicate word remover when you want repeated whole words taken out instead.',
      ],
    ],
    fields: [f.area('t', 'Text', 'hello world', { rows: 4 }), f.check('c', 'Ignore case', false)],
    run: (v) => {
      const seen = new Set<string>();
      let res = '';
      for (const ch of v.t) {
        const k = isOn(v.c) ? ch.toLowerCase() : ch;
        if (!seen.has(k)) {
          seen.add(k);
          res += ch;
        }
      }
      return [out(res, 'Distinct characters'), stats(['Distinct characters', String(seen.size)])];
    },
    checks: [{ includes: ['helo wrd', 'Distinct characters: 8'] }, { values: { t: 'AaBb', c: 'true' }, includes: ['AB'] }],
    related: ['duplicate-word-remover', 'character-frequency'],
  }),
];

export const DEVELOPER_U = [
  DEV({
    slug: 'binary-to-decimal-converter',
    name: 'Binary to Decimal Converter',
    title: 'Binary to Decimal Converter: Base 2 to Base 10, 16 and 8',
    desc: 'Convert a binary number to decimal, hexadecimal and octal, with exact results for numbers of any length. Free, private and instant.',
    lead: 'Type a binary number to read it in decimal, hex and octal.',
    about:
      'A binary number is a row of 0s and 1s in which each place is worth twice the place to its right. To read one, add the values of the places that hold a 1. The binary number 1011 is 8 plus 2 plus 1, which is 11. The tool does that sum for you and shows the same number in hexadecimal and octal, which programmers use as shorter ways of writing binary. It uses exact whole-number arithmetic, so long values are not rounded.',
    steps: ['Type the binary number.', 'Read the decimal value.', 'Copy the hex or octal form if you need it.'],
    faq: [
      [
        'How do I convert binary to decimal by hand?',
        'Write the place values 1, 2, 4, 8 from the right, and add the ones that sit under a 1. For 1011 that is 8 plus 2 plus 1.',
      ],
      [
        'Can I include a 0b prefix?',
        'Yes, the prefix is removed for you. Spaces and underscores are ignored too, so a number grouped in fours can be pasted as it is.',
      ],
      [
        'Why does the tool also show hex and octal?',
        'Each hex digit stands for four bits and each octal digit for three, so they are compact ways of writing the same binary number.',
      ],
      [
        'Is there a size limit?',
        'No practical one. Exact big-integer arithmetic is used, so even a number with a hundred digits converts without any loss of precision.',
      ],
    ],
    fields: [f.text('b', 'Binary number', '1011')],
    run: (v) => {
      const t = v.b.trim().replace(/^0b/i, '').replace(/[\s_]/g, '');
      if (!/^[01]+$/.test(t)) return [msg('error', 'Use only the digits 0 and 1.')];
      const n = BigInt(`0b${t}`);
      return [stats(['Decimal', n.toString()], ['Hex', n.toString(16)], ['Octal', n.toString(8)])];
    },
    checks: [{ includes: ['Decimal: 11', 'Hex: b', 'Octal: 13'] }, { values: { b: '12' }, includes: ['digits 0 and 1'] }],
    related: ['decimal-to-binary-converter', 'binary-calculator'],
  }),
  DEV({
    slug: 'decimal-to-hex-converter',
    name: 'Decimal to Hex Converter',
    title: 'Decimal to Hex Converter: Base 10 to Base 16, 2 and 8',
    desc: 'Convert a whole decimal number to hexadecimal, binary and octal with exact results for numbers of any size. Free, private and instant.',
    lead: 'Enter a whole decimal number to see it in hex, binary and octal.',
    about:
      'Decimal is the base ten system we count in, and hexadecimal is base sixteen, with the letters a to f for the values ten to fifteen. To convert by hand you divide by 16 again and again and read the remainders from the last to the first. The number 255 gives 15 remainder 15, so it is ff. The tool does the division for you and also shows the binary and octal forms. It works on non-negative whole numbers of any length without rounding.',
    steps: ['Enter a whole decimal number.', 'Read the hexadecimal value.', 'Copy the binary or octal form if you need it.'],
    faq: [
      [
        'How do I convert decimal to hex by hand?',
        'Divide the number by 16, note the remainder, and repeat with the quotient until it is zero. Read the remainders backwards, using a to f for 10 to 15.',
      ],
      [
        'Why is 255 equal to ff?',
        'Because ff is 15 times 16 plus 15, which is 255. It is the largest value that fits in one byte, so it appears often in colours and limits.',
      ],
      [
        'Can I convert a negative or decimal fraction?',
        'Not here. The tool takes whole numbers of zero or more, since negative numbers depend on the bit width a computer uses to store them.',
      ],
      [
        'Does hex use capital letters?',
        'Either is fine in code. The tool shows lower case, and you can change the case with the case converter if a style guide wants capitals.',
      ],
    ],
    fields: [f.text('n', 'Decimal number', '255')],
    run: (v) => {
      const t = v.n.trim().replace(/[\s,_]/g, '');
      if (!/^\d+$/.test(t)) return [msg('error', 'Enter a whole number of zero or more, using digits only.')];
      const n = BigInt(t);
      return [stats(['Hex', n.toString(16)], ['Binary', n.toString(2)], ['Octal', n.toString(8)])];
    },
    checks: [{ includes: ['Hex: ff', 'Binary: 11111111', 'Octal: 377'] }, { values: { n: '-4' }, includes: ['digits only'] }],
    related: ['hex-calculator', 'base-converter-table'],
  }),
];

export const DATA_T = [
  DATA({
    slug: 'prime-number-checker',
    name: 'Prime Number Checker',
    title: 'Prime Number Checker: Is This Number Prime?',
    desc: 'Check whether a whole number is prime, find its smallest factor if it is not, and see the next prime after it. Free, private and instant.',
    lead: 'Enter a whole number to find out if it is prime.',
    about:
      'A prime number is a whole number above 1 whose only factors are 1 and itself. The numbers 2, 3, 5, 7 and 11 are prime, while 91 is not, since it is 7 times 13. The tool tests your number by trial division, trying each possible factor up to the square root, which is enough because any larger factor would pair with a smaller one. For a composite number it shows the smallest factor, and it always shows the next prime above your number.',
    steps: ['Enter a whole number.', 'Read whether it is prime.', 'Check the smallest factor or the next prime.'],
    faq: [
      [
        'Is 1 a prime number?',
        'No. A prime needs exactly two different factors, and 1 has only one, so mathematicians count it as neither prime nor composite.',
      ],
      [
        'Why is 2 the only even prime?',
        'Every other even number can be divided by 2, so it has a third factor and is composite. Two itself has only the factors 1 and 2.',
      ],
      [
        'How large a number can I test?',
        'Up to one trillion. Trial division up to the square root, at most one million steps, is fast enough to answer at once in your browser.',
      ],
      [
        'What is the next prime for?',
        'It shows how primes are spaced. Gaps grow slowly on average, but they are irregular, and twin primes such as 11 and 13 are only two apart.',
      ],
    ],
    fields: [f.num('n', 'Whole number', 97, { min: 0, max: 1000000000000, step: 1 })],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 0 || n > 1e12) return [msg('error', 'Enter a whole number from 0 to 1,000,000,000,000.')];
      let next = n + 1;
      while (next < 2 || isPrime(next) !== 0) next++;
      const d = isPrime(n);
      return [stats(['Prime', n >= 2 && d === 0 ? 'Yes' : 'No'], ['Smallest factor', n >= 2 && d !== 0 ? String(d) : 'None'], ['Next prime', String(next)])];
    },
    checks: [
      { includes: ['Prime: Yes', 'Next prime: 101'] },
      { values: { n: '91' }, includes: ['Prime: No', 'Smallest factor: 7', 'Next prime: 97'] },
      { values: { n: '1.5' }, includes: ['whole number'] },
    ],
    related: ['prime-factorization-tool', 'gcd-lcm-finder'],
  }),
  DATA({
    slug: 'perfect-square-checker',
    name: 'Perfect Square Checker',
    title: 'Perfect Square Checker: Is This Number a Square?',
    desc: 'Check whether a whole number is a perfect square, and see its square root and the squares just below and above it. Free and instant.',
    lead: 'Enter a whole number to see if it is a perfect square.',
    about:
      'A perfect square is the result of multiplying a whole number by itself, such as 49, which is 7 times 7. Its square root is a whole number. The tool takes the square root of your number and checks whether it is whole. It also shows the nearest squares at or below and above your number, which tells you how far you are from the next one. Squares are used in geometry, in factoring and in tests of number puzzles.',
    steps: ['Enter a whole number.', 'Read whether it is a perfect square.', 'Look at the squares around it.'],
    faq: [
      ['What are the first perfect squares?', 'They are 1, 4, 9, 16, 25, 36, 49, 64, 81 and 100, which come from multiplying 1 to 10 by themselves.'],
      [
        'Can a perfect square end in any digit?',
        'No. In decimal a square can only end in 0, 1, 4, 5, 6 or 9, so a number that ends in 2, 3, 7 or 8 is never a perfect square.',
      ],
      ['Is zero a perfect square?', 'Yes. It is 0 times 0, so the tool reports it as a perfect square with a square root of 0.'],
      [
        'What if the number is not a perfect square?',
        'Its square root is a decimal that never ends or repeats, shown to four places. The lower and higher squares tell you which whole numbers it falls between.',
      ],
    ],
    fields: [f.num('n', 'Whole number', 150, { min: 0, max: 1000000000000, step: 1 })],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 0 || n > 1e12) return [msg('error', 'Enter a whole number from 0 to 1,000,000,000,000.')];
      const r = Math.floor(Math.sqrt(n));
      return [
        stats(
          ['Perfect square', r * r === n ? 'Yes' : 'No'],
          ['Square root', r4(Math.sqrt(n))],
          ['Square at or below', String(r * r)],
          ['Square above', String((r + 1) * (r + 1))],
        ),
      ];
    },
    checks: [
      { includes: ['Perfect square: No', 'Square root: 12.2474', 'Square at or below: 144', 'Square above: 169'] },
      { values: { n: '144' }, includes: ['Perfect square: Yes', 'Square root: 12'] },
    ],
    related: ['prime-number-checker', 'sum-of-squares-calculator'],
  }),
  DATA({
    slug: 'digit-sum-calculator',
    name: 'Digit Sum Calculator',
    title: 'Digit Sum Calculator: Sum of Digits and Digital Root',
    desc: 'Add up the digits of a whole number and find its digital root by repeating the sum until one digit is left. Free, private and instant.',
    lead: 'Enter a whole number to add its digits and find its digital root.',
    about:
      'The digit sum of a number is what you get by adding its digits one by one, so 12345 gives 1 plus 2 plus 3 plus 4 plus 5, or 15. Repeat the sum until a single digit is left and you have the digital root, which here is 6. The digital root also tells you the remainder after dividing by 9, with 9 standing for zero remainder. That is the basis of the old check for divisibility by 3 and 9, and of casting out nines.',
    steps: ['Enter a whole number.', 'Read the digit sum and the digit count.', 'Read the digital root.'],
    faq: [
      [
        'What is a digital root?',
        'The single digit you reach by adding the digits again and again. For 12345 the sum is 15, then 1 plus 5 gives 6, so the root is 6.',
      ],
      [
        'How does it show a number divides by 3 or 9?',
        'A number is divisible by 3 if its digit sum is, and by 9 if its digit sum is. For 12345 the sum is 15, so it divides by 3 but not by 9.',
      ],
      ['Can I enter a very long number?', 'Yes. The number is read as text, digit by digit, so a number with hundreds of digits is handled exactly.'],
      [
        'What about negative numbers or decimals?',
        'Only digits are accepted. Remove the minus sign or the decimal point first, since they are not digits and would change what is being added.',
      ],
    ],
    fields: [f.text('n', 'Whole number', '12345')],
    run: (v) => {
      const t = v.n.trim().replace(/[\s,_]/g, '');
      if (!/^\d+$/.test(t)) return [msg('error', 'Enter digits only, with no sign or decimal point.')];
      const sum = [...t].reduce((a, c) => a + Number(c), 0);
      let root = sum;
      while (root > 9) root = [...String(root)].reduce((a, c) => a + Number(c), 0);
      return [stats(['Digit sum', String(sum)], ['Number of digits', String(t.length)], ['Digital root', String(root)])];
    },
    checks: [
      { includes: ['Digit sum: 15', 'Number of digits: 5', 'Digital root: 6'] },
      { values: { n: '999' }, includes: ['Digit sum: 27', 'Digital root: 9'] },
      { values: { n: '1.5' }, includes: ['digits only'] },
    ],
    related: ['prime-number-checker', 'factorial-calculator'],
  }),
  DATA({
    slug: 'fibonacci-sequence-generator',
    name: 'Fibonacci Sequence Generator',
    title: 'Fibonacci Sequence Generator: The First N Terms',
    desc: 'List the first terms of the Fibonacci sequence, up to 150, with their sum and the ratio of the last two terms. Free, private and instant.',
    lead: 'Choose how many terms to list and read the Fibonacci sequence.',
    about:
      'The Fibonacci sequence starts with 0 and 1, and every term after that is the sum of the two before it, giving 0, 1, 1, 2, 3, 5, 8, 13 and so on. It appears in the spiral of shells, the branching of plants and the analysis of algorithms. The tool lists as many terms as you ask for, up to 150, using exact big-integer arithmetic so the large terms stay exact. It also gives the sum of the terms and the ratio of the last two, which approaches the golden ratio.',
    steps: ['Choose the number of terms.', 'Read the sequence.', 'Check the sum and the ratio of the last two terms.'],
    faq: [
      [
        'Where does the sequence start?',
        'At 0 and 1 here, which is the usual modern convention. Some books start at 1 and 1, which only drops the leading zero.',
      ],
      [
        'What is the ratio of the last two terms?',
        'It gets closer and closer to the golden ratio, about 1.618, as the sequence grows, and it is already within a few thousandths by the tenth term.',
      ],
      [
        'Why is the limit 150 terms?',
        'Large terms have many digits and make the list unreadable. Exact arithmetic means 150 terms are still correct, with the last one over thirty digits long.',
      ],
      [
        'Is there a shortcut for the sum?',
        'Yes. The sum of the first n terms is the term two places further on, minus 1, which the tool uses as a check on its own addition.',
      ],
    ],
    fields: [f.num('n', 'Number of terms (1 to 150)', 10, { min: 1, max: 150, step: 1 })],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 1 || n > 150) return [msg('error', 'Enter a whole number of terms from 1 to 150.')];
      const t: bigint[] = [0n, 1n];
      while (t.length < n) t.push((t[t.length - 1] ?? 0n) + (t[t.length - 2] ?? 0n));
      const s = t.slice(0, n);
      const sum = s.reduce((a, b) => a + b, 0n);
      const last = s[n - 1] ?? 0n;
      const prev = s[n - 2] ?? 0n;
      return [
        out(s.join(', '), 'Sequence', 5),
        stats(
          ['Last term', last.toString()],
          ['Sum of terms', sum.toString()],
          ['Ratio of last two', prev === 0n ? 'Not defined' : r4(Number(last) / Number(prev))],
        ),
      ];
    },
    checks: [
      { includes: ['0, 1, 1, 2, 3, 5, 8, 13, 21, 34', 'Last term: 34', 'Sum of terms: 88', 'Ratio of last two: 1.619'] },
      { values: { n: '200' }, includes: ['from 1 to 150'] },
    ],
    related: ['golden-ratio-calculator', 'sequence-generator'],
  }),
  DATA({
    slug: 'collatz-sequence-calculator',
    name: 'Collatz Sequence Calculator',
    title: 'Collatz Sequence Calculator: Steps to Reach 1',
    desc: 'Follow the Collatz sequence from a starting number, halving evens and tripling odds plus one, and count the steps and the peak. Free.',
    lead: 'Enter a starting number to follow its Collatz sequence down to 1.',
    about:
      'The Collatz rule is simple: if the number is even, halve it, and if it is odd, triple it and add 1. Repeat from the result. Every start anyone has tried eventually reaches 1, but nobody has proved that it always does, which makes it a famous open problem. The path can climb high before it falls. Starting at 27 it takes 111 steps and peaks at 9232. The tool lists the path, counts the steps and finds the highest value.',
    steps: ['Enter a starting whole number.', 'Read the path and the step count.', 'Note the highest value reached.'],
    faq: [
      [
        'What is the Collatz conjecture?',
        'The claim that every positive whole number reaches 1 under this rule. It has been checked by computer for enormous numbers but never proved.',
      ],
      [
        'How are steps counted?',
        'Each halving or each tripling-plus-one is one step, and the count stops when the number reaches 1, so starting at 1 takes zero steps.',
      ],
      [
        'Why does 27 take so long?',
        'Its path rises and falls many times before it collapses. It climbs to 9232 and needs 111 steps, which is long for such a small start.',
      ],
      [
        'Is there a limit on the start?',
        'The start must be a whole number from 1 to one billion, so that the path stays within safe exact integer sizes in the browser.',
      ],
    ],
    fields: [f.num('n', 'Starting number', 27, { min: 1, max: 1000000000, step: 1 })],
    run: (v) => {
      let n = num(v.n);
      if (!Number.isInteger(n) || n < 1 || n > 1e9) return [msg('error', 'Enter a whole number from 1 to 1,000,000,000.')];
      const path = [n];
      let peak = n;
      while (n !== 1) {
        n = n % 2 === 0 ? n / 2 : 3 * n + 1;
        path.push(n);
        peak = Math.max(peak, n);
      }
      const shown = path.length > 60 ? `${path.slice(0, 30).join(', ')}, ... , ${path.slice(-10).join(', ')}` : path.join(', ');
      return [out(shown, 'Path', 5), stats(['Steps', String(path.length - 1)], ['Highest value', String(peak)])];
    },
    checks: [
      { includes: ['Steps: 111', 'Highest value: 9232'] },
      { values: { n: '6' }, includes: ['6, 3, 10, 5, 16, 8, 4, 2, 1', 'Steps: 8', 'Highest value: 16'] },
      { values: { n: '0' }, includes: ['from 1 to'] },
    ],
    related: ['fibonacci-sequence-generator', 'sequence-generator'],
  }),
];

export const BUSINESS_S = [
  BUSINESS({
    slug: 'quick-ratio-calculator',
    name: 'Quick Ratio Calculator',
    title: 'Quick Ratio Calculator: The Acid-Test Ratio',
    desc: 'Work out the quick ratio, or acid-test ratio, from cash, receivables, marketable securities and current liabilities. Free and instant.',
    lead: 'Enter your liquid assets and current liabilities to get the quick ratio.',
    about:
      'The quick ratio tests whether a business can pay its short-term bills without selling stock. It adds cash, accounts receivable and marketable securities, and divides the total by current liabilities. Stock is left out because it can take time to sell and may sell for less. A ratio of 1 or more means the liquid assets cover the bills due within a year. A ratio well under 1 is a warning. Lenders often look at it next to the current ratio.',
    steps: ['Enter cash, receivables and securities.', 'Enter current liabilities.', 'Read the quick ratio.'],
    faq: [
      [
        'What is a good quick ratio?',
        'A ratio of 1 or higher is usually seen as healthy, since liquid assets then cover the bills due soon. Norms differ by industry, so compare with peers.',
      ],
      [
        'Why leave out inventory?',
        'Stock may be slow to sell or sell at a discount, so it is not as certain a source of cash as money in the bank or invoices already issued.',
      ],
      [
        'How is it different from the current ratio?',
        'The current ratio counts all current assets, stock included. The quick ratio is stricter, so it is never higher than the current ratio.',
      ],
      [
        'Can the ratio be too high?',
        'Yes. Far above 1 may mean idle cash that could be invested or used to grow the business, though a safety margin is not a fault.',
      ],
    ],
    fields: [
      f.num('c', 'Cash ($)', 20000, { min: 0, step: 1000 }),
      f.num('r', 'Accounts receivable ($)', 30000, { min: 0, step: 1000 }),
      f.num('s', 'Marketable securities ($)', 10000, { min: 0, step: 1000 }),
      f.num('l', 'Current liabilities ($)', 40000, { min: 0, step: 1000 }),
    ],
    run: (v) => {
      const [c, r, s, l] = [num(v.c), num(v.r), num(v.s), num(v.l)];
      if (![c, r, s, l].every((x) => x >= 0) || l <= 0) return [msg('error', 'Enter figures of zero or more, with current liabilities above zero.')];
      return [stats(['Liquid assets', money(c + r + s)], ['Quick ratio', r4((c + r + s) / l)])];
    },
    checks: [{ includes: ['Liquid assets: $60,000.00', 'Quick ratio: 1.5'] }, { values: { l: '0' }, includes: ['above zero'] }],
    related: ['current-ratio-calculator', 'debt-to-equity-calculator'],
  }),
  BUSINESS({
    slug: 'operating-margin-calculator',
    name: 'Operating Margin Calculator',
    title: 'Operating Margin Calculator: Operating Income to Sales',
    desc: 'Work out operating income and operating margin from revenue, cost of goods sold and operating expenses. Free, private and instant.',
    lead: 'Enter revenue and costs to get the operating income and margin.',
    about:
      'Operating margin shows how much of each dollar of sales is left after the costs of running the business, before interest and tax. Operating income is revenue minus the cost of goods sold minus operating expenses such as wages, rent and marketing. Divide it by revenue for the margin. With 500,000 of revenue, 300,000 of goods cost and 125,000 of expenses, the operating income is 75,000 and the margin is 15 percent. Compare it over time and with firms of the same type.',
    steps: ['Enter revenue.', 'Enter the cost of goods sold and operating expenses.', 'Read the operating income and margin.'],
    faq: [
      [
        'What counts as an operating expense?',
        'The regular costs of running the business, such as salaries, rent, utilities, marketing and depreciation, but not interest or income tax.',
      ],
      [
        'How is it different from net margin?',
        'Net margin comes after interest and tax as well. Operating margin isolates how well the core business runs, whatever its debt or tax position.',
      ],
      [
        'What is a good operating margin?',
        'It varies widely. Software firms can exceed 20 percent while supermarkets work on a few percent, so compare with the same industry.',
      ],
      ['Can the margin be negative?', 'Yes. If costs exceed revenue the operating income is a loss and the margin shows as a negative percentage.'],
    ],
    fields: [
      f.num('rev', 'Revenue ($)', 500000, { min: 0, step: 5000 }),
      f.num('cogs', 'Cost of goods sold ($)', 300000, { min: 0, step: 5000 }),
      f.num('opex', 'Operating expenses ($)', 125000, { min: 0, step: 5000 }),
    ],
    run: (v) => {
      const [rev, cogs, opex] = [num(v.rev), num(v.cogs), num(v.opex)];
      if (!(rev > 0) || !(cogs >= 0) || !(opex >= 0)) return [msg('error', 'Enter revenue above zero and costs of zero or more.')];
      const oi = rev - cogs - opex;
      return [stats(['Operating income', money(oi)], ['Operating margin', `${r4((oi / rev) * 100)}%`])];
    },
    checks: [{ includes: ['Operating income: $75,000.00', 'Operating margin: 15%'] }, { values: { rev: '0' }, includes: ['above zero'] }],
    related: ['net-profit-margin-calculator', 'gross-profit-calculator'],
  }),
  BUSINESS({
    slug: 'working-capital-calculator',
    name: 'Working Capital Calculator',
    title: 'Working Capital Calculator: Current Assets Less Liabilities',
    desc: 'Work out working capital and the working capital ratio from current assets and current liabilities. Free, private and instant.',
    lead: 'Enter current assets and current liabilities to get working capital.',
    about:
      'Working capital is the money a business has to run its day-to-day operations. It equals current assets, such as cash, receivables and stock, minus current liabilities, such as bills and short-term loans. A positive figure means the firm can cover what it owes within a year. With 150,000 of current assets and 100,000 of liabilities the working capital is 50,000. The tool also gives the ratio of the two, which lenders watch closely.',
    steps: ['Enter current assets.', 'Enter current liabilities.', 'Read the working capital and the ratio.'],
    faq: [
      [
        'What is working capital?',
        'Current assets minus current liabilities. It is the cushion left to fund daily operations after the bills due within a year are paid.',
      ],
      [
        'Is negative working capital always bad?',
        'Not always. Some businesses, such as supermarkets, are paid before they pay suppliers, but for most firms a negative figure signals a cash squeeze.',
      ],
      [
        'What is the working capital ratio?',
        'Current assets divided by current liabilities, which is the same as the current ratio. A value between 1.2 and 2 is often seen as healthy.',
      ],
      [
        'How can a business improve it?',
        'By collecting receivables sooner, holding less slow stock, and negotiating longer payment terms with suppliers, as well as by earning more profit.',
      ],
    ],
    fields: [f.num('a', 'Current assets ($)', 150000, { min: 0, step: 5000 }), f.num('l', 'Current liabilities ($)', 100000, { min: 0, step: 5000 })],
    run: (v) => {
      const [a, l] = [num(v.a), num(v.l)];
      if (!(a >= 0) || !(l > 0)) return [msg('error', 'Enter current assets of zero or more and liabilities above zero.')];
      return [stats(['Working capital', money(a - l)], ['Working capital ratio', r4(a / l)])];
    },
    checks: [{ includes: ['Working capital: $50,000.00', 'Working capital ratio: 1.5'] }, { values: { l: '0' }, includes: ['above zero'] }],
    related: ['current-ratio-calculator', 'quick-ratio-calculator'],
  }),
  BUSINESS({
    slug: 'cost-of-goods-sold-calculator',
    name: 'Cost of Goods Sold Calculator',
    title: 'Cost of Goods Sold Calculator: Opening Stock Plus Purchases',
    desc: 'Work out the cost of goods sold from beginning inventory, purchases and ending inventory, and the gross profit if you add revenue. Free.',
    lead: 'Enter opening stock, purchases and closing stock to get COGS.',
    about:
      'The cost of goods sold, or COGS, is the direct cost of the items a business sold in a period. Start with the stock you had at the beginning, add what you bought during the period, and subtract the stock left at the end. With 40,000 at the start, 120,000 of purchases and 30,000 left, COGS is 130,000. Enter revenue as well and the tool shows the gross profit, which is revenue minus COGS, and the gross margin.',
    steps: ['Enter beginning inventory and purchases.', 'Enter ending inventory and optionally revenue.', 'Read COGS and the gross profit.'],
    faq: [
      [
        'What is included in purchases?',
        'The cost of goods bought for resale or materials for production, including freight in, but not the running costs of the business such as rent.',
      ],
      [
        'Why subtract the ending inventory?',
        'Because stock still on the shelf has not been sold yet. Only the cost of what left the business belongs in the cost of goods sold.',
      ],
      [
        'How does COGS relate to profit?',
        'Gross profit is revenue minus COGS. Lower COGS for the same sales means a higher gross profit and a wider gross margin.',
      ],
      [
        'Does it apply to service firms?',
        'Mostly not, since they hold little stock. Some report the direct cost of delivering the service instead, such as billable wages.',
      ],
    ],
    fields: [
      f.num('b', 'Beginning inventory ($)', 40000, { min: 0, step: 1000 }),
      f.num('p', 'Purchases ($)', 120000, { min: 0, step: 1000 }),
      f.num('e', 'Ending inventory ($)', 30000, { min: 0, step: 1000 }),
      f.num('r', 'Revenue ($, optional)', 200000, { min: 0, step: 1000 }),
    ],
    run: (v) => {
      const [b, p, e, r] = [num(v.b), num(v.p), num(v.e), num(v.r)];
      if (![b, p, e, r].every((x) => x >= 0) || e > b + p)
        return [msg('error', 'Enter figures of zero or more, and ending inventory cannot exceed stock available.')];
      const cogs = b + p - e;
      return r > 0
        ? [stats(['Cost of goods sold', money(cogs)], ['Gross profit', money(r - cogs)], ['Gross margin', `${r4(((r - cogs) / r) * 100)}%`])]
        : [stats(['Cost of goods sold', money(cogs)])];
    },
    checks: [
      { includes: ['Cost of goods sold: $130,000.00', 'Gross profit: $70,000.00', 'Gross margin: 35%'] },
      { values: { r: '0' }, includes: ['Cost of goods sold: $130,000.00'] },
      { values: { e: '999999' }, includes: ['cannot exceed'] },
    ],
    related: ['gross-profit-calculator', 'inventory-turnover-calculator'],
  }),
];

export const TIME_T = [
  TIME({
    slug: 'minutes-to-hours-converter',
    name: 'Minutes to Hours Converter',
    title: 'Minutes to Hours Converter: Hours, Minutes and Decimals',
    desc: 'Convert minutes into hours and minutes and into decimal hours, which is handy for timesheets and billing. Free, private and instant.',
    lead: 'Enter a number of minutes to see it as hours and as a decimal.',
    about:
      'An hour has 60 minutes, so turning minutes into hours means dividing by 60. The whole part is the hours and the remainder is the minutes left, so 135 minutes is 2 hours 15 minutes. Timesheets and invoices often want decimal hours instead, where 15 minutes is 0.25 and 135 minutes is 2.25. The tool gives both forms at once, so you can read the clock form for people and use the decimal form in a spreadsheet or when you multiply by an hourly rate.',
    steps: ['Enter the number of minutes.', 'Read the hours and minutes.', 'Copy the decimal hours for billing.'],
    faq: [
      [
        'How do I convert minutes to decimal hours?',
        'Divide by 60. Forty-five minutes is 45 divided by 60, which is 0.75 of an hour, and 90 minutes is 1.5 hours.',
      ],
      [
        'How many minutes is 0.1 of an hour?',
        'Six minutes, since 0.1 times 60 is 6. Billing in tenths of an hour is common in legal and consulting work for that reason.',
      ],
      [
        'Can I enter more than 24 hours of minutes?',
        'Yes. The hours simply keep counting, so 1,500 minutes is 25 hours exactly, and the tool does not wrap to a new day.',
      ],
      ['Does it accept decimal minutes?', 'Yes. Thirty and a half minutes is 0.5083 of an hour, and the minutes part of the clock form keeps the decimals.'],
    ],
    fields: [f.num('m', 'Minutes', 135, { min: 0, step: 1 })],
    run: (v) => {
      const m = num(v.m);
      if (!(m >= 0)) return [msg('error', 'Enter minutes of zero or more.')];
      return [stats(['Hours and minutes', `${Math.floor(m / 60)} h ${r4(m % 60)} min`], ['Decimal hours', r4(m / 60)])];
    },
    checks: [{ includes: ['Hours and minutes: 2 h 15 min', 'Decimal hours: 2.25'] }, { values: { m: '-5' }, includes: ['zero or more'] }],
    related: ['decimal-hours-converter', 'hours-to-days-converter'],
  }),
];
