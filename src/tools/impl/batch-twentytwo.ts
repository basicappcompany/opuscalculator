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

export const TEXT_X = [
  TEXT({
    slug: 'text-between-markers-extractor',
    name: 'Text Between Markers Extractor',
    title: 'Text Between Markers Extractor: Pull Out Bracketed Text',
    desc: 'Extract every piece of text found between a start marker and an end marker, such as brackets, tags or quotes, one per line. Free and instant.',
    lead: 'Paste text, set a start marker and an end marker, and list what sits between them.',
    about:
      'Notes, logs and exports often hide the parts you need inside brackets, parentheses, braces or custom tags. This tool scans your text for each start marker, finds the next end marker after it and lists what lies between, one match per line, in the order found. The markers can be single characters or longer strings, such as two angle brackets or the words begin and end. A start with no end after it is ignored.',
    steps: ['Paste your text.', 'Type the start and the end marker.', 'Copy the matches from the list.'],
    faq: [
      [
        'Can the markers be longer than one character?',
        'Yes. Any string works, such as a double bracket pair or the words start and stop, as long as both markers are not empty.',
      ],
      [
        'What about nested markers?',
        'The tool pairs each start with the first end that follows it, so nested pairs are not matched as a tree. Split the text first if you need that.',
      ],
      [
        'Are the markers included in the output?',
        'No, only the text between them is listed. Add the markers back with the prefix and suffix tool if you need them in the output.',
      ],
      ['Is matching case sensitive?', 'Yes. A start marker of BEGIN will not match begin, so type the markers exactly as they appear in the text you pasted.'],
    ],
    fields: [f.area('t', 'Text', 'Order [A12] shipped, then [B7] and [C3].', { rows: 4 }), f.text('s', 'Start marker', '['), f.text('e', 'End marker', ']')],
    run: (v) => {
      if (!v.s || !v.e) return [msg('error', 'Both markers need at least one character.')];
      const res: string[] = [];
      let i = 0;
      for (;;) {
        const a = v.t.indexOf(v.s, i);
        if (a < 0) break;
        const b = v.t.indexOf(v.e, a + v.s.length);
        if (b < 0) break;
        res.push(v.t.slice(a + v.s.length, b));
        i = b + v.e.length;
      }
      return res.length
        ? [out(res.join('\n'), 'Matches', 5), stats(['Matches found', String(res.length)])]
        : [msg('info', 'No text was found between those markers.')];
    },
    checks: [
      { includes: ['A12', 'B7', 'C3', 'Matches found: 3'] },
      { values: { t: 'none' }, includes: ['No text was found'] },
      { values: { s: '' }, includes: ['at least one character'] },
    ],
    related: ['extract-quotes', 'add-prefix-suffix'],
  }),
];

export const DEVELOPER_V = [
  DEV({
    slug: 'hex-to-decimal-converter',
    name: 'Hex to Decimal Converter',
    title: 'Hex to Decimal Converter: Base 16 to Base 10, 2 and 8',
    desc: 'Convert a hexadecimal number to decimal, binary and octal, with exact results for values of any length. Free, private and instant.',
    lead: 'Type a hex number such as ff to read it in decimal, binary and octal.',
    about:
      'Hexadecimal packs four bits into each digit, using 0 to 9 and then a to f for ten to fifteen. To turn it into decimal, multiply each digit by a power of 16, counting from the right, and add the results. The hex number 1f is 1 times 16 plus 15, which is 31. The tool does this for you, accepts an optional 0x prefix and shows the binary and octal forms too. It uses exact big-integer arithmetic, so even very long values keep every digit.',
    steps: ['Type the hex number.', 'Read the decimal value.', 'Copy the binary or octal form if needed.'],
    faq: [
      [
        'How do I convert hex to decimal by hand?',
        'Multiply each digit by 16 raised to its position, counting from zero on the right, and add. For 1f that is 1 times 16 plus 15, giving 31.',
      ],
      ['Do letters have to be lower case?', 'No. A to F and a to f mean the same, so you can paste a colour code or a memory address in either case.'],
      [
        'Can I paste a colour such as #ff8800?',
        'Remove the hash first. The tool reads the digits as one number, so use the colour converter if you want separate red, green and blue values.',
      ],
      [
        'Is there a limit on length?',
        'None in practice. Exact arithmetic is used, so a hash of sixty-four hex digits converts to its full decimal value without rounding.',
      ],
    ],
    fields: [f.text('h', 'Hex number', 'ff')],
    run: (v) => {
      const t = v.h.trim().replace(/^0x/i, '').replace(/[\s_]/g, '');
      if (!/^[0-9a-f]+$/i.test(t)) return [msg('error', 'Use only the digits 0 to 9 and the letters a to f.')];
      const n = BigInt(`0x${t}`);
      return [stats(['Decimal', n.toString()], ['Binary', n.toString(2)], ['Octal', n.toString(8)])];
    },
    checks: [
      { includes: ['Decimal: 255', 'Binary: 11111111', 'Octal: 377'] },
      { values: { h: '0x1F' }, includes: ['Decimal: 31'] },
      { values: { h: 'xyz' }, includes: ['letters a to f'] },
    ],
    related: ['decimal-to-hex-converter', 'hex-calculator'],
  }),
  DEV({
    slug: 'octal-to-decimal-converter',
    name: 'Octal to Decimal Converter',
    title: 'Octal to Decimal Converter: Base 8 to Base 10, 2 and 16',
    desc: 'Convert an octal number to decimal, binary and hexadecimal, such as the digits of a Unix file permission. Free, private and instant.',
    lead: 'Type an octal number such as 755 to read it in decimal, binary and hex.',
    about:
      'Octal is base eight and uses only the digits 0 to 7. Each octal digit stands for exactly three bits, which is why it is still used for Unix file permissions, where 755 means rwx for the owner and r-x for the group and others. To convert by hand, multiply each digit by a power of 8 and add. The octal number 17 is 1 times 8 plus 7, or 15. The tool does the sum and shows binary and hex as well, exactly and for any length.',
    steps: ['Type the octal number.', 'Read the decimal value.', 'Copy the binary or hex form if needed.'],
    faq: [
      [
        'Which digits are allowed in octal?',
        'Only 0 to 7. A digit 8 or 9 cannot appear, and the tool tells you if one is found, since it would mean the number is decimal.',
      ],
      [
        'Why does 755 matter on Unix?',
        'Each digit is three permission bits. Seven is read, write and execute, five is read and execute, so 755 is a common setting for programs and folders.',
      ],
      [
        'How do I convert octal to binary quickly?',
        'Replace each octal digit with its three-bit binary form. Octal 17 becomes 001 111, which is 1111, the same as the decimal value 15.',
      ],
      [
        'Is a leading zero needed?',
        'No. A leading zero is accepted, since some languages write octal that way, but the number is read the same with or without it.',
      ],
    ],
    fields: [f.text('o', 'Octal number', '755')],
    run: (v) => {
      const t = v.o.trim().replace(/^0o/i, '').replace(/[\s_]/g, '');
      if (!/^[0-7]+$/.test(t)) return [msg('error', 'Use only the digits 0 to 7.')];
      const n = BigInt(`0o${t}`);
      return [stats(['Decimal', n.toString()], ['Binary', n.toString(2)], ['Hex', n.toString(16)])];
    },
    checks: [
      { includes: ['Decimal: 493', 'Binary: 111101101', 'Hex: 1ed'] },
      { values: { o: '17' }, includes: ['Decimal: 15', 'Hex: f'] },
      { values: { o: '89' }, includes: ['digits 0 to 7'] },
    ],
    related: ['chmod-calculator', 'binary-to-decimal-converter'],
  }),
];

export const DATA_U = [
  DATA({
    slug: 'arithmetic-sequence-calculator',
    name: 'Arithmetic Sequence Calculator',
    title: 'Arithmetic Sequence Calculator: Nth Term and Sum',
    desc: 'Find the nth term and the sum of the first n terms of an arithmetic sequence from its first term and common difference. Free and instant.',
    lead: 'Enter the first term, the common difference and n to find the nth term and the sum.',
    about:
      'In an arithmetic sequence each term is the one before it plus a fixed amount called the common difference. Starting at 3 with a difference of 4 gives 3, 7, 11, 15 and so on. The nth term is the first term plus n minus 1 times the difference. The sum of the first n terms is n times the first and last terms added, divided by two. The tool applies both formulas and lists the first terms so that you can see the pattern.',
    steps: ['Enter the first term and the common difference.', 'Enter how many terms, n.', 'Read the nth term, the sum and the list.'],
    faq: [
      [
        'What is the formula for the nth term?',
        'The first term plus n minus 1 times the common difference. With a first term of 3 and a difference of 4, the tenth term is 3 plus 36, or 39.',
      ],
      [
        'How is the sum found?',
        'Average the first and last terms and multiply by n. This is the trick the young Gauss is said to have used to add the numbers from 1 to 100.',
      ],
      [
        'Can the difference be negative?',
        'Yes. A negative difference gives a falling sequence such as 20, 17, 14, and the sum is still found with the same formula.',
      ],
      [
        'What if the difference is zero?',
        'Then every term equals the first term, and the sum is simply n times that term. The tool handles it without any special case.',
      ],
    ],
    fields: [
      f.num('a', 'First term', 3, { step: 1 }),
      f.num('d', 'Common difference', 4, { step: 1 }),
      f.num('n', 'Number of terms, n', 10, { min: 1, max: 1000, step: 1 }),
    ],
    run: (v) => {
      const [a, d, n] = [num(v.a), num(v.d), num(v.n)];
      if (!Number.isFinite(a) || !Number.isFinite(d) || !Number.isInteger(n) || n < 1 || n > 1000)
        return [msg('error', 'Enter numbers, with n a whole number from 1 to 1000.')];
      const last = a + (n - 1) * d;
      const first = Array.from({ length: Math.min(n, 8) }, (_, i) => r4(a + i * d)).join(', ');
      return [stats(['Nth term', r4(last)], ['Sum of n terms', r4((n * (a + last)) / 2)]), out(n > 8 ? `${first}, ...` : first, 'First terms', 2)];
    },
    checks: [{ includes: ['Nth term: 39', 'Sum of n terms: 210', '3, 7, 11, 15'] }, { values: { n: '0' }, includes: ['from 1 to 1000'] }],
    related: ['geometric-sequence-calculator', 'sequence-generator'],
  }),
  DATA({
    slug: 'geometric-sequence-calculator',
    name: 'Geometric Sequence Calculator',
    title: 'Geometric Sequence Calculator: Nth Term and Sum',
    desc: 'Find the nth term and the sum of the first n terms of a geometric sequence from its first term and common ratio. Free, private and instant.',
    lead: 'Enter the first term, the common ratio and n to find the nth term and the sum.',
    about:
      'In a geometric sequence each term is the one before it multiplied by a fixed number called the common ratio. Starting at 2 with a ratio of 3 gives 2, 6, 18, 54 and 162. The nth term is the first term times the ratio raised to the power n minus 1. The sum of the first n terms is the first term times one minus the ratio to the n, over one minus the ratio. Growth at a steady percentage, as with compound interest, follows this pattern.',
    steps: ['Enter the first term and the common ratio.', 'Enter how many terms, n.', 'Read the nth term, the sum and the list.'],
    faq: [
      [
        'What is the formula for the nth term?',
        'The first term times the ratio to the power n minus 1. With a first term of 2 and a ratio of 3, the fifth term is 2 times 81, or 162.',
      ],
      [
        'What happens when the ratio is 1?',
        'Every term equals the first term, so the sum is just n times the first term. The usual sum formula would divide by zero, so the tool handles it separately.',
      ],
      [
        'Can the ratio be a fraction or negative?',
        'Yes. A fraction between 0 and 1 makes the terms shrink, and a negative ratio makes them alternate between positive and negative.',
      ],
      [
        'How does this relate to compound interest?',
        'A balance that grows by a fixed percentage each period is a geometric sequence, with a ratio of one plus the rate for that period.',
      ],
    ],
    fields: [
      f.num('a', 'First term', 2, { step: 1 }),
      f.num('r', 'Common ratio', 3, { step: 0.5 }),
      f.num('n', 'Number of terms, n', 5, { min: 1, max: 100, step: 1 }),
    ],
    run: (v) => {
      const [a, r, n] = [num(v.a), num(v.r), num(v.n)];
      if (!Number.isFinite(a) || !Number.isFinite(r) || !Number.isInteger(n) || n < 1 || n > 100)
        return [msg('error', 'Enter numbers, with n a whole number from 1 to 100.')];
      const last = a * r ** (n - 1);
      const sum = r === 1 ? a * n : (a * (1 - r ** n)) / (1 - r);
      if (!Number.isFinite(last) || !Number.isFinite(sum)) return [msg('error', 'The result is too large to show. Try a smaller ratio or fewer terms.')];
      const first = Array.from({ length: Math.min(n, 8) }, (_, i) => r4(a * r ** i)).join(', ');
      return [stats(['Nth term', r4(last)], ['Sum of n terms', r4(sum)]), out(n > 8 ? `${first}, ...` : first, 'First terms', 2)];
    },
    checks: [
      { includes: ['Nth term: 162', 'Sum of n terms: 242', '2, 6, 18, 54, 162'] },
      { values: { r: '1', n: '4' }, includes: ['Sum of n terms: 8'] },
      { values: { n: '0' }, includes: ['from 1 to 100'] },
    ],
    related: ['arithmetic-sequence-calculator', 'cagr-calculator'],
  }),
  DATA({
    slug: 'midpoint-calculator',
    name: 'Midpoint Calculator',
    title: 'Midpoint Calculator: Halfway Between Two Points',
    desc: 'Find the midpoint of the line segment between two points on a plane by averaging their x and y coordinates. Free, private and instant.',
    lead: 'Enter the coordinates of two points to find the point halfway between them.',
    about:
      'The midpoint of a line segment is the point exactly halfway between its two ends. To find it, average the x coordinates and average the y coordinates separately. For the points (1, 2) and (7, 10), the midpoint is (4, 6), since 1 plus 7 over 2 is 4 and 2 plus 10 over 2 is 6. The midpoint is used in geometry, in drawing and layout, and in finding the centre of a circle from the ends of its diameter.',
    steps: ['Enter x and y for the first point.', 'Enter x and y for the second point.', 'Read the midpoint.'],
    faq: [
      [
        'What is the midpoint formula?',
        'Add the two x values and halve the result, then do the same with the two y values. The pair of answers is the midpoint.',
      ],
      ['Does the order of the points matter?', 'No. Averaging is the same whichever point comes first, so swapping the two points gives the same midpoint.'],
      [
        'How can I find the centre of a circle with it?',
        'If you know the two ends of a diameter, their midpoint is the centre of the circle, and half the distance between them is its radius.',
      ],
      ['Can I use negative or decimal coordinates?', 'Yes. Any numbers work, and the midpoint can have negative or decimal values, such as (-1.5, 2.25).'],
    ],
    fields: [
      f.num('x1', 'x of point 1', 1, { step: 1 }),
      f.num('y1', 'y of point 1', 2, { step: 1 }),
      f.num('x2', 'x of point 2', 7, { step: 1 }),
      f.num('y2', 'y of point 2', 10, { step: 1 }),
    ],
    run: (v) => {
      const [x1, y1, x2, y2] = [num(v.x1), num(v.y1), num(v.x2), num(v.y2)];
      if (![x1, y1, x2, y2].every(Number.isFinite)) return [msg('error', 'Enter a number in each box.')];
      return [stats(['Midpoint', `(${r4((x1 + x2) / 2)}, ${r4((y1 + y2) / 2)})`])];
    },
    checks: [{ includes: ['Midpoint: (4, 6)'] }, { values: { x1: '-3', x2: '0' }, includes: ['Midpoint: (-1.5, 6)'] }],
    related: ['distance-between-points-calculator', 'slope-calculator'],
  }),
  DATA({
    slug: 'distance-between-points-calculator',
    name: 'Distance Between Points Calculator',
    title: 'Distance Between Points Calculator: Straight-Line Length',
    desc: 'Find the straight-line distance between two points on a plane with the Pythagorean theorem, with the x and y differences. Free and instant.',
    lead: 'Enter the coordinates of two points to find the distance between them.',
    about:
      'The distance between two points on a plane comes from the Pythagorean theorem. Take the difference in x and the difference in y, square each, add them and take the square root. For the points (0, 0) and (3, 4) the differences are 3 and 4, and the distance is the square root of 25, which is 5. The tool shows both differences and the distance, and it works with negative and decimal coordinates. It measures a straight line on a flat plane, not a route.',
    steps: ['Enter x and y for the first point.', 'Enter x and y for the second point.', 'Read the distance and the differences.'],
    faq: [
      [
        'What is the distance formula?',
        'The square root of the squared x difference plus the squared y difference. It is the Pythagorean theorem applied to the right triangle between the points.',
      ],
      [
        'Does the order of the points matter?',
        'No. The differences are squared, so the sign disappears and the distance is the same whichever point you call the first.',
      ],
      [
        'Is this the distance between two places on a map?',
        'Only for small areas treated as flat. On a globe, the curve of the earth matters, and a great-circle formula using latitude and longitude is needed.',
      ],
      [
        'What units does the answer use?',
        'The same units as the coordinates. If the coordinates are in metres the distance is in metres, and the tool adds no unit of its own.',
      ],
    ],
    fields: [
      f.num('x1', 'x of point 1', 0, { step: 1 }),
      f.num('y1', 'y of point 1', 0, { step: 1 }),
      f.num('x2', 'x of point 2', 3, { step: 1 }),
      f.num('y2', 'y of point 2', 4, { step: 1 }),
    ],
    run: (v) => {
      const [x1, y1, x2, y2] = [num(v.x1), num(v.y1), num(v.x2), num(v.y2)];
      if (![x1, y1, x2, y2].every(Number.isFinite)) return [msg('error', 'Enter a number in each box.')];
      const [dx, dy] = [x2 - x1, y2 - y1];
      return [stats(['Distance', r4(Math.hypot(dx, dy))], ['Difference in x', r4(dx)], ['Difference in y', r4(dy)])];
    },
    checks: [{ includes: ['Distance: 5', 'Difference in x: 3', 'Difference in y: 4'] }, { values: { x2: '1', y2: '1' }, includes: ['Distance: 1.4142'] }],
    related: ['midpoint-calculator', 'slope-calculator'],
  }),
];

export const BUSINESS_T = [
  BUSINESS({
    slug: 'cash-conversion-cycle-calculator',
    name: 'Cash Conversion Cycle Calculator',
    title: 'Cash Conversion Cycle Calculator: Days Cash Is Tied Up',
    desc: 'Work out the cash conversion cycle from days inventory outstanding, days sales outstanding and days payable outstanding. Free and instant.',
    lead: 'Enter the three day counts to see how long cash is tied up in operations.',
    about:
      'The cash conversion cycle measures the days between paying for stock and collecting cash from customers. It is the days inventory is held, plus the days customers take to pay, minus the days you take to pay suppliers. With 45 days of stock, 30 days of receivables and 40 days of payables, the cycle is 35 days. A shorter cycle means cash comes back sooner and less outside funding is needed. A negative cycle means suppliers fund the business.',
    steps: ['Enter days inventory outstanding.', 'Enter days sales outstanding and days payable outstanding.', 'Read the cash conversion cycle.'],
    faq: [
      [
        'What are the three parts?',
        'Days inventory outstanding is how long stock sits before it is sold, days sales outstanding is how long customers take to pay, and days payable outstanding is how long you take to pay suppliers.',
      ],
      [
        'Why subtract the payables days?',
        'Because time you take to pay suppliers is a loan, which gives you the use of their money while your own cash is tied up in stock and receivables.',
      ],
      [
        'Can the cycle be negative?',
        'Yes. Retailers that sell quickly and pay suppliers slowly can collect cash before they pay for the goods, which is a sign of strong working capital.',
      ],
      [
        'How can I shorten the cycle?',
        'Sell stock faster, collect invoices sooner or negotiate longer payment terms with suppliers, taking care not to harm supplier relations or lose sales.',
      ],
    ],
    fields: [
      f.num('dio', 'Days inventory outstanding', 45, { min: 0, step: 1 }),
      f.num('dso', 'Days sales outstanding', 30, { min: 0, step: 1 }),
      f.num('dpo', 'Days payable outstanding', 40, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [i, s, p] = [num(v.dio), num(v.dso), num(v.dpo)];
      if (![i, s, p].every((x) => x >= 0)) return [msg('error', 'Enter day counts of zero or more.')];
      return [stats(['Cash conversion cycle', `${r4(i + s - p)} days`])];
    },
    checks: [
      { includes: ['Cash conversion cycle: 35 days'] },
      { values: { dpo: '100' }, includes: ['Cash conversion cycle: -25 days'] },
      { values: { dio: '-1' }, includes: ['zero or more'] },
    ],
    related: ['days-sales-outstanding-calculator', 'days-payable-outstanding-calculator'],
  }),
  BUSINESS({
    slug: 'days-payable-outstanding-calculator',
    name: 'Days Payable Outstanding Calculator',
    title: 'Days Payable Outstanding Calculator: How Fast You Pay',
    desc: 'Work out days payable outstanding from accounts payable, cost of goods sold and the number of days in the period. Free and instant.',
    lead: 'Enter accounts payable and cost of goods sold to see how long you take to pay suppliers.',
    about:
      'Days payable outstanding, or DPO, shows the average number of days a business takes to pay its suppliers. It is accounts payable divided by the cost of goods sold, multiplied by the days in the period. With 50,000 owed to suppliers and 365,000 of goods cost over a 365 day year, DPO is 50 days. A higher figure keeps cash in the business longer, but paying very late can damage supplier trust and lose early payment discounts.',
    steps: ['Enter accounts payable.', 'Enter cost of goods sold and the days in the period.', 'Read the days payable outstanding.'],
    faq: [
      [
        'What period should I use?',
        'Match the cost of goods sold to the period, and enter 365 for a year, 90 for a quarter or 30 for a month, so the answer is in days.',
      ],
      [
        'Is a higher DPO better?',
        'It keeps cash longer, which helps, but paying far beyond agreed terms strains supplier relations and may cost you discounts or supply.',
      ],
      [
        'Which payables figure should I use?',
        'Use accounts payable from the balance sheet, or the average of the opening and closing balances if payables moved a lot during the period.',
      ],
      [
        'How does it fit the cash conversion cycle?',
        'It is the part that is subtracted, since the days you take to pay suppliers offset the days your cash is tied up in stock and receivables.',
      ],
    ],
    fields: [
      f.num('ap', 'Accounts payable ($)', 50000, { min: 0, step: 1000 }),
      f.num('cogs', 'Cost of goods sold ($)', 365000, { min: 0, step: 1000 }),
      f.num('d', 'Days in the period', 365, { min: 1, step: 1 }),
    ],
    run: (v) => {
      const [ap, cogs, d] = [num(v.ap), num(v.cogs), num(v.d)];
      if (!(ap >= 0) || !(cogs > 0) || !(d >= 1)) return [msg('error', 'Enter payables of zero or more, cost of goods above zero and at least one day.')];
      return [stats(['Days payable outstanding', `${r4((ap / cogs) * d)} days`], ['Average daily cost of goods', money(cogs / d)])];
    },
    checks: [
      { includes: ['Days payable outstanding: 50 days', 'Average daily cost of goods: $1,000.00'] },
      { values: { cogs: '0' }, includes: ['above zero'] },
    ],
    related: ['cash-conversion-cycle-calculator', 'days-sales-outstanding-calculator'],
  }),
];

export const TIME_U = [
  TIME({
    slug: 'weeks-to-days-converter',
    name: 'Weeks to Days Converter',
    title: 'Weeks to Days Converter: Days, Hours and Minutes',
    desc: 'Convert a number of weeks into days, hours and minutes, using 7 days to a week, with decimal weeks accepted. Free, private and instant.',
    lead: 'Enter a number of weeks to see how many days and hours it is.',
    about:
      'A week has seven days, so converting weeks to days is a multiplication by 7. Three and a half weeks is 24.5 days, which is 24 days and 12 hours, or 588 hours. The tool accepts decimal weeks and shows the result in days, hours and minutes, which is useful for project schedules, pregnancy and notice periods, and delivery estimates. It counts calendar days, so weekends are included. Use the working days tool for business days only.',
    steps: ['Enter the number of weeks.', 'Read the days and the hours.', 'Use the working days tool if you need business days.'],
    faq: [
      [
        'How many days are 12 weeks?',
        'Exactly 84 days, since 12 times 7 is 84. A pregnancy of 40 weeks is 280 days, which is a figure doctors often use for the due date.',
      ],
      ['Are weekends included?', 'Yes, every day counts. A week is seven calendar days, so only the working days tool leaves out Saturdays and Sundays.'],
      [
        'Can I enter part of a week?',
        'Yes. Half a week is 3.5 days, which the tool shows as 3 days and 12 hours, and a quarter of a week is 1 day and 18 hours.',
      ],
      [
        'Does it allow for daylight saving?',
        'No. It treats every day as exactly 24 hours, though the day the clocks change is 23 or 25 hours long in places that observe it.',
      ],
    ],
    fields: [f.num('w', 'Weeks', 3.5, { min: 0, step: 0.5 })],
    run: (v) => {
      const w = num(v.w);
      if (!(w >= 0)) return [msg('error', 'Enter weeks of zero or more.')];
      const days = w * 7;
      return [
        stats(
          ['Days', r4(days)],
          ['Days and hours', `${Math.floor(days)} days ${r4((days % 1) * 24)} hours`],
          ['Hours', r4(days * 24)],
          ['Minutes', r4(days * 1440)],
        ),
      ];
    },
    checks: [
      { includes: ['Days: 24.5', 'Days and hours: 24 days 12 hours', 'Hours: 588', 'Minutes: 35280'] },
      { values: { w: '-1' }, includes: ['zero or more'] },
    ],
    related: ['hours-to-days-converter', 'working-days'],
  }),
  TIME({
    slug: 'average-speed-calculator',
    name: 'Average Speed Calculator',
    title: 'Average Speed Calculator: Distance Divided by Time',
    desc: 'Work out average speed and pace from a distance and the time taken, entered as hours and minutes. Free, private and instant.',
    lead: 'Enter a distance and the time taken to find the average speed and the pace.',
    about:
      'Average speed is the total distance divided by the total time, however much the speed varied on the way. Covering 150 kilometres in 2 hours 30 minutes gives 60 kilometres per hour. The tool also gives the pace, the time needed for each unit of distance, which runners and cyclists prefer. At 60 per hour the pace is 1 minute for each kilometre. Use any distance unit you like, as long as you keep it the same for the answer.',
    steps: ['Enter the distance.', 'Enter the time as hours and minutes.', 'Read the speed and the pace.'],
    faq: [
      [
        'How is average speed calculated?',
        'Divide the total distance by the total time. A trip of 150 kilometres taking 2.5 hours has an average speed of 60 kilometres per hour.',
      ],
      [
        'Is it the same as the average of the speeds?',
        'No. If you drive at two different speeds for equal distances, the average speed is the harmonic mean of the two, not the plain average.',
      ],
      [
        'What is pace?',
        'The time taken to cover one unit of distance, such as minutes per kilometre. It is the inverse of speed, and runners use it more than speed.',
      ],
      [
        'What units does the speed use?',
        'Your distance unit per hour. Enter kilometres to get kilometres per hour, or miles to get miles per hour, and the pace follows the same unit.',
      ],
    ],
    fields: [
      f.num('d', 'Distance', 150, { min: 0, step: 1 }),
      f.num('h', 'Hours', 2, { min: 0, step: 1 }),
      f.num('m', 'Minutes', 30, { min: 0, max: 59, step: 1 }),
    ],
    run: (v) => {
      const [d, h, m] = [num(v.d), num(v.h), num(v.m)];
      if (!(d >= 0) || !(h >= 0) || !(m >= 0) || h * 60 + m <= 0) return [msg('error', 'Enter a distance of zero or more and a time above zero.')];
      const mins = h * 60 + m;
      const pace = d > 0 ? mins / d : 0;
      return [
        stats(
          ['Average speed (per hour)', r4((d / mins) * 60)],
          ['Pace (minutes per unit)', d > 0 ? `${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, '0')}` : 'Not defined'],
        ),
      ];
    },
    checks: [
      { includes: ['Average speed (per hour): 60', 'Pace (minutes per unit): 1:00'] },
      { values: { d: '10', h: '1', m: '0' }, includes: ['Average speed (per hour): 10', 'Pace (minutes per unit): 6:00'] },
      { values: { h: '0', m: '0' }, includes: ['time above zero'] },
    ],
    related: ['seconds-to-time', 'minutes-to-hours-converter'],
  }),
];
