import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const TEXT = makeTool('text');
const DEV = makeTool('developer');
const DATA = makeTool('data');
const TIME = makeTool('time');
const BUSINESS = makeTool('business');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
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

export const TEXT_V = [
  TEXT({
    slug: 'line-joiner',
    name: 'Line Joiner',
    title: 'Line Joiner: Combine Lines Into One With a Separator',
    desc: 'Join many lines into a single line with a separator of your choice, such as a comma, a space or a pipe, skipping empty lines. Free and instant.',
    lead: 'Paste lines and join them into one line with the separator you choose.',
    about:
      'Lists often arrive one item per line, while a form, a query or a spreadsheet cell wants them on one line with commas between them. The tool joins your lines with any separator you type, which can be a comma and a space, a pipe, a tab written as a space, or nothing at all. It can trim spaces around each line and skip empty ones, so a stray blank line does not leave a double separator behind. The order of the lines is kept.',
    steps: ['Paste your lines.', 'Type the separator.', 'Copy the single line.'],
    faq: [
      [
        'Can I use no separator?',
        'Yes. Clear the separator box and the lines are joined directly, one after the other, which is handy for rebuilding a wrapped word or a long code.',
      ],
      ['What happens to empty lines?', 'They are skipped when the skip option is on, so two blank lines in a row do not produce two separators in the output.'],
      ['Does it trim spaces?', 'Spaces at the start and end of each line are removed first, so the separator is the only space between items.'],
      ['How do I go back to lines?', 'Use the split text tool with the same separator, which cuts the single line back into one item per line.'],
    ],
    fields: [f.area('t', 'Lines', 'apple\nbanana\ncherry', { rows: 5 }), f.text('s', 'Separator', ', ')],
    run: (v) => [
      out(
        v.t
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .join(v.s),
        'Joined line',
        3,
      ),
    ],
    checks: [{ includes: ['apple, banana, cherry'] }, { values: { s: '|', t: 'a\n\nb' }, includes: ['a|b'] }],
    related: ['split-text', 'remove-line-breaks'],
  }),
];

const parseBase = (s: string, base: 2 | 16): bigint | null => {
  const t = s
    .trim()
    .replace(/^0[bx]/i, '')
    .replace(/[\s_]/g, '');
  const ok = base === 2 ? /^[01]+$/ : /^[0-9a-f]+$/i;
  return ok.test(t) ? BigInt(`${base === 2 ? '0b' : '0x'}${t}`) : null;
};
const calc = (a: bigint, b: bigint, op: string, base: 2 | 16): Block[] => {
  if (op === 'div') {
    if (b === 0n) return [msg('error', 'You cannot divide by zero.')];
    return [
      stats(
        [`Quotient (${base === 2 ? 'binary' : 'hex'})`, (a / b).toString(base)],
        ['Quotient (decimal)', (a / b).toString()],
        [`Remainder (${base === 2 ? 'binary' : 'hex'})`, (a % b).toString(base)],
      ),
    ];
  }
  const r = op === 'add' ? a + b : op === 'sub' ? a - b : a * b;
  return [stats([`Result (${base === 2 ? 'binary' : 'hex'})`, r.toString(base)], ['Result (decimal)', r.toString()])];
};
const OPS: [string, string][] = [
  ['add', 'Add'],
  ['sub', 'Subtract'],
  ['mul', 'Multiply'],
  ['div', 'Divide'],
];

export const DEVELOPER_T = [
  DEV({
    slug: 'binary-calculator',
    name: 'Binary Calculator',
    title: 'Binary Calculator: Add, Subtract, Multiply and Divide Binary',
    desc: 'Add, subtract, multiply or divide two binary numbers of any length and see the answer in binary and decimal. Free, private and instant.',
    lead: 'Enter two binary numbers and choose an operation to get the result.',
    about:
      'Binary numbers use only the digits 0 and 1, and they are how computers store every value. Arithmetic works as in decimal, but a column carries over when it reaches 2 and not 10, so 1 plus 1 is 10. The tool takes two binary numbers of any length, applies the operation you choose and shows the result in binary and in decimal. Subtraction can give a negative number, shown with a minus sign, and division gives a whole quotient and a remainder.',
    steps: ['Enter the two binary numbers.', 'Choose the operation.', 'Read the result in binary and decimal.'],
    faq: [
      [
        'How does binary addition work?',
        'Like decimal addition, column by column, but 1 plus 1 gives 0 and a carry of 1 to the next column, since two is written as 10.',
      ],
      ['What is 1011 plus 110?', 'It is 10001. In decimal that is 11 plus 6, which equals 17, and the tool shows both forms so you can check the answer.'],
      [
        'Are negative results shown?',
        "Yes, with a minus sign in front. Computers store negative numbers with two's complement, which depends on the bit width and is not shown here.",
      ],
      ['How long can the numbers be?', 'Very long. The tool uses exact whole-number arithmetic, so there is no rounding, however many digits you enter.'],
    ],
    fields: [f.text('a', 'First binary number', '1011'), f.select('op', 'Operation', 'add', OPS), f.text('b', 'Second binary number', '110')],
    run: (v) => {
      const [a, b] = [parseBase(v.a, 2), parseBase(v.b, 2)];
      if (a === null || b === null) return [msg('error', 'Use only the digits 0 and 1 in both numbers.')];
      return calc(a, b, v.op, 2);
    },
    checks: [
      { includes: ['Result (binary): 10001', 'Result (decimal): 17'] },
      { values: { op: 'sub' }, includes: ['Result (binary): 101', 'Result (decimal): 5'] },
      { values: { op: 'div', b: '10' }, includes: ['Quotient (binary): 101', 'Remainder (binary): 1'] },
      { values: { a: '12' }, includes: ['digits 0 and 1'] },
    ],
    related: ['decimal-to-binary-converter', 'bitwise-calculator'],
  }),
  DEV({
    slug: 'hex-calculator',
    name: 'Hex Calculator',
    title: 'Hex Calculator: Add, Subtract, Multiply and Divide Hexadecimal',
    desc: 'Add, subtract, multiply or divide two hexadecimal numbers of any length and see the answer in hex and decimal. Free, private and instant.',
    lead: 'Enter two hexadecimal numbers and choose an operation to get the result.',
    about:
      'Hexadecimal uses sixteen digits, 0 to 9 and a to f, and programmers use it for memory addresses, colours and byte values because two hex digits describe one byte exactly. Arithmetic works as in decimal, but a column carries at 16, so f plus 1 is 10. The tool takes two hex numbers of any length, applies the operation and gives the result in hex and in decimal. An optional 0x prefix is accepted, and division gives a whole quotient and remainder.',
    steps: ['Enter the two hex numbers.', 'Choose the operation.', 'Read the result in hex and decimal.'],
    faq: [
      [
        'What is ff plus 1?',
        'It is 100 in hexadecimal, which is 256 in decimal. The digit f is fifteen, so adding one carries into the next column, as nine plus one does in decimal.',
      ],
      [
        'Do I need the 0x prefix?',
        'No, it is accepted but not needed. Spaces and underscores inside the number are ignored too, so you can paste bytes in groups.',
      ],
      ['Is the case of the letters important?', 'No. A to F and a to f mean the same, and results are shown in lower case.'],
      [
        'Why is hex used in programming?',
        'Because one hex digit stands for exactly four bits, so two digits make a byte, and binary values become short and easy to read.',
      ],
    ],
    fields: [f.text('a', 'First hex number', 'ff'), f.select('op', 'Operation', 'add', OPS), f.text('b', 'Second hex number', '1')],
    run: (v) => {
      const [a, b] = [parseBase(v.a, 16), parseBase(v.b, 16)];
      if (a === null || b === null) return [msg('error', 'Use only the digits 0 to 9 and the letters a to f in both numbers.')];
      return calc(a, b, v.op, 16);
    },
    checks: [
      { includes: ['Result (hex): 100', 'Result (decimal): 256'] },
      { values: { op: 'mul', a: 'a', b: 'b' }, includes: ['Result (hex): 6e', 'Result (decimal): 110'] },
      { values: { a: 'xyz' }, includes: ['0 to 9 and the letters a to f'] },
    ],
    related: ['binary-calculator', 'hex-xor-calculator'],
  }),
];

export const DATA_S = [
  DATA({
    slug: 'mean-calculator',
    name: 'Mean Calculator',
    title: 'Mean Calculator: The Average of a List of Numbers',
    desc: 'Find the arithmetic mean of a list of numbers, with the sum and the count, by adding the values and dividing by how many there are. Free.',
    lead: 'Paste numbers to find their mean, also called the average.',
    about:
      'The arithmetic mean, the figure most people call the average, is the sum of the values divided by how many there are. It is the balance point of the data, so it is the right summary when values are spread fairly evenly. It is pulled up or down by very large or small values, so for skewed data such as incomes the median can be more typical. The tool shows the mean with the sum and the count so that you can check each step.',
    steps: ['Paste your numbers.', 'Read the mean, the sum and the count.', 'Compare with the median if the data has outliers.'],
    faq: [
      [
        'How do I calculate a mean by hand?',
        'Add all the numbers and divide the total by how many numbers there are. For 2, 4 and 9 the sum is 15 and the mean is 5.',
      ],
      [
        'Why is the mean affected by outliers?',
        'Every value contributes to the sum, so one extreme value shifts the total and the mean with it, while the median ignores how far out the extreme is.',
      ],
      [
        'What is the difference between mean and average?',
        'In everyday use they mean the same. Strictly, average can also refer to the median or mode, so statisticians prefer the exact name.',
      ],
      ['Can I use negative numbers or decimals?', 'Yes. Any numbers separated by spaces, commas or new lines work, and negative values simply lower the sum.'],
    ],
    fields: [f.area('n', 'Numbers', '2 4 4 4 5 5 7 9', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter at least one number.')];
      const s = n.reduce((a, b) => a + b, 0);
      return [stats(['Mean', r4(s / n.length)], ['Sum', r4(s)], ['Count', String(n.length)])];
    },
    checks: [{ includes: ['Mean: 5', 'Sum: 40', 'Count: 8'] }, { values: { n: '' }, includes: ['at least one'] }],
    related: ['median-calculator', 'weighted-mean-tool'],
  }),
  DATA({
    slug: 'probability-events-calculator',
    name: 'Probability of Events Calculator',
    title: 'Probability of Events Calculator: And, Or and Neither',
    desc: 'Work out the probability that two independent events both happen, that at least one happens, that neither happens and that exactly one does. Free.',
    lead: 'Enter the probabilities of two independent events to combine them.',
    about:
      'When two events do not affect each other, they are called independent, and their probabilities combine by simple rules. The chance that both happen is the product of the two. The chance that at least one happens is the sum minus that product. The chance that neither happens is the product of the two chances of failing. The tool applies these rules to two probabilities between 0 and 1. If the events can influence each other, other rules apply.',
    steps: ['Enter the probability of event A.', 'Enter the probability of event B.', 'Read the four combined probabilities.'],
    faq: [
      [
        'What does independent mean?',
        'That one event happening does not change the chance of the other, as with two separate coin flips. Drawing cards without replacement is not independent.',
      ],
      [
        'Why subtract the product for or?',
        'Because adding the two chances counts the case where both happen twice. Subtracting the product removes that double count.',
      ],
      ['How do I enter a percentage?', 'As a decimal between 0 and 1, so 25 percent is 0.25. Divide the percentage by 100 before you enter it.'],
      [
        'What is the chance of exactly one?',
        'The chance that A happens and B does not, plus the chance that B happens and A does not. The two cases cannot overlap.',
      ],
    ],
    fields: [
      f.num('a', 'Probability of A (0 to 1)', 0.5, { min: 0, max: 1, step: 0.05 }),
      f.num('b', 'Probability of B (0 to 1)', 0.25, { min: 0, max: 1, step: 0.05 }),
    ],
    run: (v) => {
      const [a, b] = [num(v.a), num(v.b)];
      if (!(a >= 0 && a <= 1) || !(b >= 0 && b <= 1)) return [msg('error', 'Both probabilities must be between 0 and 1.')];
      return [
        stats(
          ['Both A and B', r4(a * b)],
          ['At least one', r4(a + b - a * b)],
          ['Neither', r4((1 - a) * (1 - b))],
          ['Exactly one', r4(a * (1 - b) + b * (1 - a))],
        ),
      ];
    },
    checks: [
      { includes: ['Both A and B: 0.125', 'At least one: 0.625', 'Neither: 0.375', 'Exactly one: 0.5'] },
      { values: { a: '2' }, includes: ['between 0 and 1'] },
    ],
    related: ['binomial-probability-calculator', 'permutation-combination-calculator'],
  }),
  DATA({
    slug: 'odds-probability-converter',
    name: 'Odds and Probability Converter',
    title: 'Odds and Probability Converter: Decimal and American Odds',
    desc: 'Convert a probability to odds in favour, decimal odds and American odds, and see the implied probability. For learning, not betting advice.',
    lead: 'Enter a probability from 0 to 1 to see it written as odds.',
    about:
      'Probability and odds describe the same chance in different ways. A probability of 0.25 means one chance in four. Odds in favour compare the chance of happening with the chance of not happening, here 1 to 3. Decimal odds, common in Europe, show the total return per unit staked, here 4. American odds show plus 300, the profit on a 100 stake. The tool converts a probability to all three. It teaches the arithmetic and gives no betting advice.',
    steps: [
      'Enter a probability above 0 and below 1.',
      'Read the odds in each form.',
      'Use the arithmetic to compare how different sources quote the same chance.',
    ],
    faq: [
      [
        'How do I convert probability to odds?',
        'Divide the chance of the event by the chance it does not happen. A probability of 0.25 gives 0.25 divided by 0.75, which is one third, or 1 to 3.',
      ],
      [
        'What are decimal odds?',
        'The reciprocal of the probability. At a probability of 0.25 the decimal odds are 4, so a stake of 1 would return 4 including the stake.',
      ],
      [
        'What do plus and minus mean in American odds?',
        'A plus number is the profit on a stake of 100 for an underdog, and a minus number is the stake needed to win 100 on a favourite.',
      ],
      ['Do bookmakers odds equal true probabilities?', 'No. They include a margin, so the implied probabilities of all outcomes add up to more than 1.'],
    ],
    fields: [f.num('p', 'Probability (above 0, below 1)', 0.25, { min: 0.0001, max: 0.9999, step: 0.01 })],
    run: (v) => {
      const p = num(v.p);
      if (!(p > 0 && p < 1)) return [msg('error', 'Enter a probability above 0 and below 1.')];
      return [
        stats(
          ['Odds in favour (ratio)', r4(p / (1 - p))],
          ['Decimal odds', r4(1 / p)],
          ['American odds', p >= 0.5 ? `-${r4((100 * p) / (1 - p))}` : `+${r4((100 * (1 - p)) / p)}`],
        ),
      ];
    },
    checks: [
      { includes: ['Odds in favour (ratio): 0.3333', 'Decimal odds: 4', 'American odds: +300'] },
      { values: { p: '0.75' }, includes: ['American odds: -300'] },
      { values: { p: '1' }, includes: ['below 1'] },
    ],
    related: ['probability-events-calculator', 'percent-of-total-table'],
  }),
  DATA({
    slug: 'expected-value-calculator',
    name: 'Expected Value Calculator',
    title: 'Expected Value Calculator for a List of Outcomes',
    desc: 'Work out the expected value and variance of a set of outcomes from their values and probabilities, which must add up to 1. Free and instant.',
    lead: 'Enter each outcome as a value and a probability, one per line.',
    about:
      'The expected value is the long-run average result of a random event. Multiply each outcome by its probability and add the products. A game that pays 10 with a chance of one half and nothing otherwise has an expected value of 5. The probabilities must add up to 1. The tool also gives the variance, which measures how far outcomes typically sit from the expected value, and so how risky the game is. It is useful for decisions under uncertainty.',
    steps: [
      'Enter one outcome per line as a value, a comma and a probability.',
      'Check the probabilities add up to 1.',
      'Read the expected value and the variance.',
    ],
    faq: [
      [
        'What does expected value mean?',
        'The average you would get if you repeated the event many times. A single play can differ a lot, but the average of many plays tends towards it.',
      ],
      [
        'Must the probabilities add up to 1?',
        'Yes, since one of the outcomes must happen. The tool allows a tiny rounding error and tells you the total it found if it is wrong.',
      ],
      [
        'What is the variance for?',
        'It measures spread. Two games with the same expected value can differ in risk, and the one with the larger variance has bigger swings.',
      ],
      ['Can an outcome be negative?', 'Yes. A loss is a negative value, such as minus 5, and it lowers the expected value as you would expect.'],
    ],
    fields: [f.area('o', 'Outcomes (value, probability)', '10, 0.5\n0, 0.5', { rows: 5, mono: true })],
    run: (v) => {
      const rows = v.o
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => l.split(/[,;\s]+/).map(Number));
      if (!rows.length) return [msg('info', 'Enter at least one outcome.')];
      if (rows.some((r) => r.length !== 2 || !r.every(Number.isFinite) || r[1] < 0 || r[1] > 1))
        return [msg('error', 'Write each line as a value, a comma and a probability from 0 to 1.')];
      const total = rows.reduce((a, r) => a + r[1], 0);
      if (Math.abs(total - 1) > 1e-6) return [msg('error', `The probabilities add up to ${r4(total)}, but they must add up to 1.`)];
      const ev = rows.reduce((a, r) => a + r[0] * r[1], 0);
      return [stats(['Expected value', r4(ev)], ['Variance', r4(rows.reduce((a, r) => a + r[1] * (r[0] - ev) ** 2, 0))], ['Total probability', r4(total)])];
    },
    checks: [{ includes: ['Expected value: 5', 'Variance: 25', 'Total probability: 1'] }, { values: { o: '10, 0.5\n0, 0.4' }, includes: ['add up to 0.9'] }],
    related: ['probability-events-calculator', 'variance-calculator'],
  }),
];

export const TIME_S = [
  TIME({
    slug: 'hours-to-days-converter',
    name: 'Hours to Days Converter',
    title: 'Hours to Days Converter: Days, Hours and Decimal Days',
    desc: 'Convert a number of hours to days and remaining hours, and to decimal days, using 24 hours to a day. Free, private and instant.',
    lead: 'Enter a number of hours to see it as days and hours.',
    about:
      'A day has 24 hours, so converting hours to days means dividing by 24. The whole part of the answer is the number of full days and the remainder is the hours left over. One hundred hours is 4 days and 4 hours, or about 4.1667 days. The tool shows both forms, so you can use whichever suits a schedule, a deadline or a timesheet. It assumes ordinary 24 hour days, and ignores clock changes for daylight saving time.',
    steps: ['Enter the number of hours.', 'Read the days and hours.', 'Use the decimal form for calculations.'],
    faq: [
      ['How many days are 48 hours?', 'Exactly 2 days, since 48 divided by 24 is 2. A hundred hours is 4 days and 4 hours.'],
      [
        'Does it account for daylight saving?',
        'No. It treats every day as 24 hours, though on the day the clocks change a calendar day is 23 or 25 hours long.',
      ],
      ['Can I enter decimal hours?', 'Yes. Half an hour is 0.5, and the remaining hours in the result are shown with decimals too if needed.'],
      [
        'How do I convert days back to hours?',
        'Multiply the days by 24, and add the extra hours. Four days and four hours is 4 times 24 plus 4, or 100 hours.',
      ],
    ],
    fields: [f.num('h', 'Hours', 100, { min: 0, step: 1 })],
    run: (v) => {
      const h = num(v.h);
      if (!(h >= 0)) return [msg('error', 'Enter hours of zero or more.')];
      return [stats(['Days and hours', `${Math.floor(h / 24)} days ${r4(h % 24)} hours`], ['Decimal days', r4(h / 24)])];
    },
    checks: [
      { includes: ['Days and hours: 4 days 4 hours', 'Decimal days: 4.1667'] },
      { values: { h: '48' }, includes: ['2 days 0 hours'] },
      { values: { h: '-1' }, includes: ['zero or more'] },
    ],
    related: ['decimal-hours-converter', 'seconds-to-time'],
  }),
];

export const BUSINESS_R = [
  BUSINESS({
    slug: 'average-order-value-calculator',
    name: 'Average Order Value Calculator',
    title: 'Average Order Value Calculator: Revenue per Order',
    desc: 'Work out the average order value of a shop by dividing total revenue by the number of orders, and see the effect of a rise. Free and instant.',
    lead: 'Enter total revenue and the number of orders to see the average order value.',
    about:
      'Average order value, or AOV, is the typical amount a customer spends per order. It is total revenue divided by the number of orders in the same period. With 50,000 of revenue from 400 orders, the AOV is 125. Raising it, by bundles, free shipping thresholds or upsells, is often cheaper than finding new customers. The tool shows the AOV and what the revenue would be with the same orders at an AOV that is 10 percent higher.',
    steps: ['Enter the total revenue.', 'Enter the number of orders.', 'Read the average order value.'],
    faq: [
      [
        'How do I raise the average order value?',
        'Offer bundles and add-ons, set a free shipping threshold a little above the current average, and recommend related items at checkout.',
      ],
      ['Should refunds be included?', 'Use net revenue, after refunds and discounts, so that the figure reflects what customers really paid.'],
      ['Is a higher AOV always better?', 'Not if it lowers the number of orders or the conversion rate. Compare total revenue and profit, not the AOV alone.'],
      [
        'Which period should I use?',
        'Use the same period for revenue and orders, and compare like with like, since seasons and promotions can change the figure a lot.',
      ],
    ],
    fields: [f.num('rev', 'Total revenue ($)', 50000, { min: 0, step: 100 }), f.num('n', 'Number of orders', 400, { min: 1, step: 1 })],
    run: (v) => {
      const [rev, n] = [num(v.rev), num(v.n)];
      if (!(rev >= 0) || !(n >= 1)) return [msg('error', 'Enter revenue of zero or more and at least one order.')];
      return [stats(['Average order value', money(rev / n)], ['Revenue with a 10% higher AOV', money(rev * 1.1)])];
    },
    checks: [
      { includes: ['Average order value: $125.00', 'Revenue with a 10% higher AOV: $55,000.00'] },
      { values: { n: '0' }, includes: ['at least one order'] },
    ],
    related: ['conversion-rate-calculator', 'roas-calculator'],
  }),
  BUSINESS({
    slug: 'asset-turnover-ratio-calculator',
    name: 'Asset Turnover Ratio Calculator',
    title: 'Asset Turnover Ratio Calculator: Sales per Dollar of Assets',
    desc: 'Work out the asset turnover ratio from revenue and the opening and closing total assets, showing how efficiently a firm uses its assets. Free.',
    lead: 'Enter revenue and the assets at the start and the end of the year.',
    about:
      'The asset turnover ratio shows how much revenue a company earns for each dollar of assets. It is revenue divided by the average of the opening and closing total assets. A ratio of 1.2 means 1.20 of sales for each dollar of assets. Shops and distributors turn assets over quickly, while utilities and manufacturers with heavy equipment turn over slowly, so compare firms in the same industry. A rising ratio suggests the business is using its assets more productively.',
    steps: ['Enter the revenue for the year.', 'Enter total assets at the start and the end.', 'Read the ratio and compare with the industry.'],
    faq: [
      [
        'What is a good asset turnover?',
        'It depends on the industry. Retail often runs above 2, while capital-heavy industries such as utilities can be well below 1, so compare similar firms.',
      ],
      [
        'Why use the average of the assets?',
        'Assets change during the year, so the average of the start and end matches the revenue earned over the whole year more fairly.',
      ],
      [
        'How is it different from return on assets?',
        'Asset turnover is about sales per dollar of assets. Return on assets uses profit, so it also reflects how much of each sale is kept.',
      ],
      [
        'How can a business raise the ratio?',
        'By selling more from the same assets, or by cutting idle ones such as excess stock, unused equipment and slow-paying receivables.',
      ],
    ],
    fields: [
      f.num('rev', 'Revenue ($)', 1200000, { min: 0, step: 10000 }),
      f.num('a0', 'Total assets at the start ($)', 900000, { min: 0, step: 10000 }),
      f.num('a1', 'Total assets at the end ($)', 1100000, { min: 0, step: 10000 }),
    ],
    run: (v) => {
      const [rev, a0, a1] = [num(v.rev), num(v.a0), num(v.a1)];
      if (!(rev >= 0) || !(a0 >= 0) || !(a1 >= 0) || a0 + a1 <= 0) return [msg('error', 'Enter figures of zero or more, with assets that are not both zero.')];
      const avg = (a0 + a1) / 2;
      return [stats(['Average total assets', money(avg)], ['Asset turnover ratio', r4(rev / avg)])];
    },
    checks: [{ includes: ['Average total assets: $1,000,000.00', 'Asset turnover ratio: 1.2'] }, { values: { a0: '0', a1: '0' }, includes: ['not both zero'] }],
    related: ['return-on-equity-calculator', 'inventory-turnover-calculator'],
  }),
];
