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

export const TEXT_AB = [
  TEXT({
    slug: 'head-and-tail-lines',
    name: 'First and Last Lines Extractor',
    title: 'First and Last Lines Extractor: Keep the Top or Bottom N Lines',
    desc: 'Keep only the first or the last N lines of a text, like the head and tail commands, and see how many lines were left out. Free and instant.',
    lead: 'Paste text, choose the first or the last lines, and set how many to keep.',
    about:
      'Logs, lists and exports can run to thousands of lines when you only need the start or the end. This tool does what the head and tail commands do in a terminal. Choose first or last, enter how many lines to keep, and it shows just those lines in their original order. It also reports how many lines the text had and how many were left out. If you ask for more lines than the text holds, you simply get all of them.',
    steps: ['Paste your text.', 'Choose first or last and the number of lines.', 'Copy the lines you kept.'],
    faq: [
      [
        'Is this the same as the head and tail commands?',
        'Yes, in the browser. Choosing first works like head and choosing last works like tail, with the number of lines you set in place of the default.',
      ],
      ['What if I ask for more lines than there are?', 'You get every line. The tool never pads the text, and the count of lines left out is shown as zero.'],
      [
        'Are blank lines counted?',
        'Yes. Every line break starts a new line, so a blank line counts as a line. Use the remove empty lines tool first if you do not want that.',
      ],
      [
        'Is the original order kept?',
        'Yes. The last lines are shown in the order they appear in the text, and not reversed, so a log keeps reading from old to new.',
      ],
    ],
    fields: [
      f.area('t', 'Text', 'a\nb\nc\nd\ne', { rows: 5 }),
      f.select('m', 'Keep the', 'head', [
        ['head', 'First lines'],
        ['tail', 'Last lines'],
      ]),
      f.num('n', 'Number of lines', 2, { min: 1, max: 100000, step: 1 }),
    ],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 1) return [msg('error', 'Enter a number of lines of 1 or more.')];
      const lines = v.t.split(/\r?\n/);
      const kept = v.m === 'tail' ? lines.slice(-n) : lines.slice(0, n);
      return [
        out(kept.join('\n'), 'Lines kept', 5),
        stats(['Lines in text', String(lines.length)], ['Lines kept', String(kept.length)], ['Lines left out', String(lines.length - kept.length)]),
      ];
    },
    checks: [
      { includes: ['Lines in text: 5', 'Lines kept: 2', 'Lines left out: 3'] },
      { values: { m: 'tail', n: '1' }, includes: ['e', 'Lines kept: 1'] },
      { values: { n: '0' }, includes: ['1 or more'] },
    ],
    related: ['sort-lines', 'remove-empty-lines'],
  }),
];

export const DEVELOPER_Z = [
  DEV({
    slug: 'decimal-to-octal-converter',
    name: 'Decimal to Octal Converter',
    title: 'Decimal to Octal Converter: Base 10 to Base 8, 2 and 16',
    desc: 'Convert a whole decimal number to octal, binary and hexadecimal, such as a number for a Unix permission. Free, private and instant.',
    lead: 'Enter a whole decimal number to see it in octal, binary and hex.',
    about:
      'Octal is the base eight system, with only the digits 0 to 7. To convert from decimal by hand, divide the number by 8 again and again, and read the remainders from the last to the first. The number 493 gives 61 remainder 5, then 7 remainder 5, then 0 remainder 7, so it is 755 in octal, the permission setting many Unix files use. The tool does the division exactly for numbers of any size and also gives the binary and hex forms.',
    steps: ['Enter a whole decimal number.', 'Read the octal value.', 'Copy the binary or hex form if needed.'],
    faq: [
      [
        'How do I convert decimal to octal by hand?',
        'Divide by 8 and note the remainder, then repeat with the quotient until it reaches zero, and read the remainders backwards to get the octal digits.',
      ],
      [
        'Why do file permissions use octal?',
        'Each octal digit is three bits, which matches the three permissions of read, write and execute for the owner, the group and everyone else.',
      ],
      ['Can I convert a decimal fraction?', 'Not here. The tool takes whole numbers of zero or more, so remove the part after the decimal point first.'],
      ['What is 8 in octal?', 'It is 10, since octal carries over at 8 as decimal does at 10. The digits 8 and 9 never appear in an octal number.'],
    ],
    fields: [f.text('n', 'Decimal number', '493')],
    run: (v) => {
      const t = v.n.trim().replace(/[\s,_]/g, '');
      if (!/^\d+$/.test(t)) return [msg('error', 'Enter a whole number of zero or more, using digits only.')];
      const n = BigInt(t);
      return [stats(['Octal', n.toString(8)], ['Binary', n.toString(2)], ['Hex', n.toString(16)])];
    },
    checks: [
      { includes: ['Octal: 755', 'Binary: 111101101', 'Hex: 1ed'] },
      { values: { n: '8' }, includes: ['Octal: 10'] },
      { values: { n: '1.5' }, includes: ['digits only'] },
    ],
    related: ['octal-to-decimal-converter', 'chmod-calculator'],
  }),
  DEV({
    slug: 'binary-to-octal-converter',
    name: 'Binary to Octal Converter',
    title: 'Binary to Octal Converter: Group Bits in Threes',
    desc: 'Convert a binary number to octal by grouping the bits in threes, and see the decimal value too. Free, private and instant.',
    lead: 'Type a binary number to see it in octal.',
    about:
      'Each octal digit stands for exactly three bits, so converting binary to octal is a matter of grouping. Split the binary number into groups of three, starting from the right and adding zeros on the left if the last group is short, then replace each group with its digit. The groups 111, 101 and 101 become 7, 5 and 5, so 111101101 is 755. The tool does the grouping, pads where needed and also shows the decimal value so that you can check the answer.',
    steps: ['Type the binary number.', 'Read the octal digits.', 'Check the decimal value if you need it.'],
    faq: [
      [
        'How do I convert binary to octal by hand?',
        'Group the bits in threes from the right, padding the left with zeros, and write the value 0 to 7 of each group. The digits together are the octal number.',
      ],
      [
        'Why groups of three?',
        'Because three bits give eight patterns, which is exactly the eight octal digits. The same idea with four bits gives hexadecimal.',
      ],
      [
        'What if the number does not divide into threes?',
        'The leftmost group is padded with zeros. A binary number of 1101 becomes 001 101, which is octal 15, and the padding changes nothing.',
      ],
      [
        'Can I paste a number with spaces?',
        'Yes. Spaces, underscores and an optional 0b prefix are removed first, so a number grouped for reading is understood as one number.',
      ],
    ],
    fields: [f.text('b', 'Binary number', '111101101')],
    run: (v) => {
      const t = v.b.trim().replace(/^0b/i, '').replace(/[\s_]/g, '');
      if (!/^[01]+$/.test(t)) return [msg('error', 'Use only the digits 0 and 1.')];
      const n = BigInt(`0b${t}`);
      return [stats(['Octal', n.toString(8).padStart(Math.ceil(t.length / 3), '0')], ['Decimal', n.toString()])];
    },
    checks: [
      { includes: ['Octal: 755', 'Decimal: 493'] },
      { values: { b: '1101' }, includes: ['Octal: 15'] },
      { values: { b: '9' }, includes: ['digits 0 and 1'] },
    ],
    related: ['decimal-to-octal-converter', 'binary-to-hex-converter'],
  }),
];

export const DATA_Y = [
  DATA({
    slug: 'cone-calculator',
    name: 'Cone Calculator',
    title: 'Cone Calculator: Volume, Slant Height and Surface Area',
    desc: 'Find the volume, slant height, lateral surface area and total surface area of a cone from its radius and height. Free and instant.',
    lead: 'Enter the radius and the height of a cone to find its volume and surface area.',
    about:
      'A cone has a circular base and a point at the top. Its volume is one third of the base area times the height, so one third times pi times the radius squared times the height. The slant height, the distance along the side from the rim to the point, is the square root of radius squared plus height squared. The curved surface has an area of pi times the radius times the slant height. With a radius of 3 and a height of 4, the slant height is exactly 5.',
    steps: ['Enter the radius of the base.', 'Enter the height.', 'Read the volume, slant height and areas.'],
    faq: [
      [
        'What is the volume of a cone?',
        'One third of pi times the radius squared times the height. It is exactly one third of the cylinder with the same base and height.',
      ],
      [
        'What is the slant height?',
        'The length along the side of the cone, from the edge of the base to the tip. It is the hypotenuse of a right triangle with the radius and height as legs.',
      ],
      [
        'How is the total surface area found?',
        'Add the lateral surface, pi times the radius times the slant height, and the circular base, pi times the radius squared. The tool shows both.',
      ],
      [
        'Does height mean the slant?',
        'No. Height is measured straight up from the centre of the base to the tip. The slant height is longer and is calculated for you.',
      ],
    ],
    fields: [f.num('r', 'Radius', 3, { min: 0, step: 0.5 }), f.num('h', 'Height', 4, { min: 0, step: 0.5 })],
    run: (v) => {
      const [r, h] = [num(v.r), num(v.h)];
      if (!(r > 0) || !(h > 0)) return [msg('error', 'Enter a radius and a height above zero.')];
      const s = Math.hypot(r, h);
      return [
        stats(
          ['Volume', r4((Math.PI * r * r * h) / 3)],
          ['Slant height', r4(s)],
          ['Lateral surface area', r4(Math.PI * r * s)],
          ['Total surface area', r4(Math.PI * r * s + Math.PI * r * r)],
        ),
      ];
    },
    checks: [
      { includes: ['Volume: 37.6991', 'Slant height: 5', 'Lateral surface area: 47.1239', 'Total surface area: 75.3982'] },
      { values: { r: '0' }, includes: ['above zero'] },
    ],
    related: ['cylinder-calculator', 'sphere-calculator'],
  }),
  DATA({
    slug: 'trapezoid-area-calculator',
    name: 'Trapezoid Area Calculator',
    title: 'Trapezoid Area Calculator: Parallel Sides and Height',
    desc: 'Find the area and the midsegment of a trapezoid from its two parallel sides and its height. Free, private and instant.',
    lead: 'Enter the two parallel sides and the height of a trapezoid to find its area.',
    about:
      'A trapezoid, called a trapezium in British usage, has one pair of parallel sides, the bases. Its area is the average of the two bases times the height, the straight distance between them. For bases of 6 and 10 and a height of 4, the average base is 8 and the area is 32. That average base is the midsegment, the line that joins the midpoints of the two slanted sides, and it is parallel to the bases. The tool gives both.',
    steps: ['Enter the lengths of the two parallel sides.', 'Enter the height between them.', 'Read the area and the midsegment.'],
    faq: [
      [
        'What is the area formula?',
        'Half the sum of the two parallel sides, times the height. For bases 6 and 10 and a height of 4 that is half of 16 times 4, which is 32.',
      ],
      [
        'Which sides are the bases?',
        'The two sides that are parallel. The other two sides, the legs, are not used in the area, though they do affect the height.',
      ],
      [
        'Is the height the length of a slanted side?',
        'No. The height is the perpendicular distance between the bases. A slanted leg is longer than the height unless the trapezoid has a right angle.',
      ],
      [
        'What if the two bases are equal?',
        'Then the shape is a parallelogram, and the formula becomes the base times the height, so the same tool works for it.',
      ],
    ],
    fields: [
      f.num('a', 'Parallel side a', 6, { min: 0, step: 0.5 }),
      f.num('b', 'Parallel side b', 10, { min: 0, step: 0.5 }),
      f.num('h', 'Height', 4, { min: 0, step: 0.5 }),
    ],
    run: (v) => {
      const [a, b, h] = [num(v.a), num(v.b), num(v.h)];
      if (!(a > 0) || !(b > 0) || !(h > 0)) return [msg('error', 'Enter two sides and a height above zero.')];
      return [stats(['Area', r4(((a + b) / 2) * h)], ['Midsegment', r4((a + b) / 2)])];
    },
    checks: [{ includes: ['Area: 32', 'Midsegment: 8'] }, { values: { h: '0' }, includes: ['above zero'] }],
    related: ['triangle-area-calculator', 'rectangle-calculator'],
  }),
  DATA({
    slug: 'ellipse-calculator',
    name: 'Ellipse Calculator',
    title: 'Ellipse Calculator: Area, Circumference and Eccentricity',
    desc: 'Find the area, the approximate circumference and the eccentricity of an ellipse from its two semi-axes. Free, private and instant.',
    lead: 'Enter the two semi-axes of an ellipse to find its area and circumference.',
    about:
      "An ellipse is a stretched circle with a long axis and a short axis. Half of each is a semi-axis. The area is pi times the two semi-axes multiplied together, so semi-axes of 5 and 3 give about 47.1239. There is no simple exact formula for the circumference, so the tool uses Ramanujan's close approximation. The eccentricity, from 0 for a circle toward 1 for a very long ellipse, tells you how stretched the shape is. Planet orbits are ellipses.",
    steps: ['Enter the two semi-axes.', 'Read the area and the circumference.', 'Check the eccentricity.'],
    faq: [
      [
        'What is a semi-axis?',
        'Half the length of an axis. The semi-major axis is half of the longest width, and the semi-minor axis is half of the shortest width.',
      ],
      [
        'Why is the circumference approximate?',
        "Because it needs an elliptic integral with no closed form. Ramanujan's formula is accurate to many decimal places except for very elongated ellipses.",
      ],
      [
        'What is the eccentricity?',
        'A measure of stretch, from the square root of one minus the squared ratio of the short to the long semi-axis. A circle has an eccentricity of 0.',
      ],
      [
        'What if both semi-axes are equal?',
        'The ellipse is a circle, the area is pi times the radius squared and the circumference is exactly two times pi times the radius.',
      ],
    ],
    fields: [f.num('a', 'Semi-axis a', 5, { min: 0, step: 0.5 }), f.num('b', 'Semi-axis b', 3, { min: 0, step: 0.5 })],
    run: (v) => {
      const [a, b] = [num(v.a), num(v.b)];
      if (!(a > 0) || !(b > 0)) return [msg('error', 'Enter two semi-axes above zero.')];
      const [x, y] = a >= b ? [a, b] : [b, a];
      return [
        stats(
          ['Area', r4(Math.PI * a * b)],
          ['Circumference (approximate)', r4(Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))))],
          ['Eccentricity', r4(Math.sqrt(1 - (y / x) ** 2))],
        ),
      ];
    },
    checks: [
      { includes: ['Area: 47.1239', 'Circumference (approximate): 25.527', 'Eccentricity: 0.8'] },
      { values: { a: '2', b: '2' }, includes: ['Eccentricity: 0'] },
      { values: { a: '0' }, includes: ['above zero'] },
    ],
    related: ['circle-calculator', 'rectangle-calculator'],
  }),
];

export const BUSINESS_X = [
  BUSINESS({
    slug: 'dividend-yield-calculator',
    name: 'Dividend Yield Calculator',
    title: 'Dividend Yield Calculator: Annual Dividend as a Share Price %',
    desc: 'Work out the dividend yield from the annual dividend per share and the share price. For learning, not investment advice.',
    lead: 'Enter the yearly dividend per share and the share price to find the dividend yield.',
    about:
      'The dividend yield shows the yearly dividend as a percentage of the share price. Divide the annual dividend per share by the share price. A share paying 2.40 a year and priced at 60 yields 4 percent. The yield moves with the price, so it falls when the share rises and rises when it falls. A very high yield can warn that the market expects the dividend to be cut. The tool shows the arithmetic only and gives no investment advice.',
    steps: ['Enter the annual dividend per share.', 'Enter the share price.', 'Read the dividend yield and the income on 1,000.'],
    faq: [
      [
        'How is the dividend yield calculated?',
        'The annual dividend per share divided by the share price, times 100. A dividend of 2.40 on a price of 60 gives a yield of 4 percent.',
      ],
      [
        'Is a high yield always good?',
        'No. A yield that is far above the market can mean the price has fallen because the dividend is at risk, so look at whether the company can pay it.',
      ],
      [
        'Which dividend should I use?',
        'The total paid over the last twelve months, or the expected total for the next twelve, and say which, since quarterly payments need adding up.',
      ],
      [
        'Does the yield include price changes?',
        'No. It covers income only. Total return also counts the rise or fall of the share price, which can be larger than the dividend.',
      ],
    ],
    fields: [f.num('d', 'Annual dividend per share ($)', 2.4, { min: 0, step: 0.1 }), f.num('p', 'Share price ($)', 60, { min: 0, step: 1 })],
    run: (v) => {
      const [d, p] = [num(v.d), num(v.p)];
      if (!(d >= 0) || !(p > 0)) return [msg('error', 'Enter a dividend of zero or more and a price above zero.')];
      return [stats(['Dividend yield', `${r4((d / p) * 100)}%`], ['Yearly income on 1,000', money((1000 / p) * d)])];
    },
    checks: [{ includes: ['Dividend yield: 4%', 'Yearly income on 1,000: $40.00'] }, { values: { p: '0' }, includes: ['above zero'] }],
    related: ['price-to-earnings-calculator', 'earnings-per-share-calculator'],
  }),
  BUSINESS({
    slug: 'dividend-payout-ratio-calculator',
    name: 'Dividend Payout Ratio Calculator',
    title: 'Dividend Payout Ratio Calculator: Share of Profit Paid Out',
    desc: 'Work out the dividend payout ratio and the retention ratio from dividends paid and net income. Free, private and instant.',
    lead: 'Enter dividends paid and net income to see how much profit is paid out.',
    about:
      "The dividend payout ratio is the share of a company's profit that is paid to shareholders as dividends. Divide the dividends paid by net income. With 1,000,000 paid out of 4,000,000 of profit, the ratio is 25 percent, and the other 75 percent, the retention ratio, stays in the business to fund growth. Mature firms tend to pay out more and growing firms less. A ratio above 100 percent means more was paid than earned, which cannot last for long.",
    steps: ['Enter the dividends paid.', 'Enter net income.', 'Read the payout and retention ratios.'],
    faq: [
      [
        'What is a healthy payout ratio?',
        'It depends on the firm. Many mature companies pay 30 to 60 percent, while a ratio near or above 100 percent suggests the dividend may be hard to keep paying.',
      ],
      [
        'What is the retention ratio?',
        'The share of profit kept in the business, which is one minus the payout ratio. It is what funds growth without new borrowing or shares.',
      ],
      [
        'Can the ratio exceed 100 percent?',
        'Yes, when a firm pays more than it earns in a year, drawing on past profit or debt. The tool shows it, but it is a warning sign if it continues.',
      ],
      [
        'Can I use per-share figures?',
        'Yes. Dividends per share divided by earnings per share gives the same ratio, as long as both use the same share count.',
      ],
    ],
    fields: [f.num('d', 'Dividends paid ($)', 1000000, { min: 0, step: 10000 }), f.num('n', 'Net income ($)', 4000000, { min: 0, step: 10000 })],
    run: (v) => {
      const [d, n] = [num(v.d), num(v.n)];
      if (!(d >= 0) || !(n > 0)) return [msg('error', 'Enter dividends of zero or more and net income above zero.')];
      return [stats(['Payout ratio', `${r4((d / n) * 100)}%`], ['Retention ratio', `${r4((1 - d / n) * 100)}%`])];
    },
    checks: [{ includes: ['Payout ratio: 25%', 'Retention ratio: 75%'] }, { values: { n: '0' }, includes: ['above zero'] }],
    related: ['dividend-yield-calculator', 'earnings-per-share-calculator'],
  }),
  BUSINESS({
    slug: 'days-inventory-outstanding-calculator',
    name: 'Days Inventory Outstanding Calculator',
    title: 'Days Inventory Outstanding Calculator: How Long Stock Sits',
    desc: 'Work out days inventory outstanding from inventory, cost of goods sold and the days in the period. Free, private and instant.',
    lead: 'Enter inventory and cost of goods sold to see how many days stock is held.',
    about:
      'Days inventory outstanding, or DIO, is the average number of days a business holds stock before selling it. Divide inventory by the cost of goods sold and multiply by the days in the period. With 45,000 of inventory and 365,000 of goods cost over a 365 day year, DIO is 45 days. A lower figure means stock sells faster and less cash is tied up, while a very low one can mean shelves run empty. Compare with firms in the same trade.',
    steps: ['Enter the inventory value.', 'Enter the cost of goods sold and the days in the period.', 'Read the days inventory outstanding.'],
    faq: [
      [
        'How is DIO related to inventory turnover?',
        'It is the days in the period divided by the inventory turnover ratio, so both describe the same speed, one as days and one as times a year.',
      ],
      [
        'What is a good DIO?',
        'It depends on the goods. A grocery may hold stock a week or two, while a jeweller or a car maker holds it for months, so compare within the industry.',
      ],
      [
        'Which inventory figure should I use?',
        'The balance sheet figure, or the average of the opening and closing stock if inventory changed a lot during the period.',
      ],
      [
        'Why does DIO matter for cash?',
        'Money spent on stock is tied up until it sells. It is the first part of the cash conversion cycle, so shorter holding times free cash.',
      ],
    ],
    fields: [
      f.num('i', 'Inventory ($)', 45000, { min: 0, step: 1000 }),
      f.num('c', 'Cost of goods sold ($)', 365000, { min: 0, step: 1000 }),
      f.num('d', 'Days in the period', 365, { min: 1, step: 1 }),
    ],
    run: (v) => {
      const [i, c, d] = [num(v.i), num(v.c), num(v.d)];
      if (!(i >= 0) || !(c > 0) || !(d >= 1)) return [msg('error', 'Enter inventory of zero or more, cost of goods above zero and at least one day.')];
      return [stats(['Days inventory outstanding', `${r4((i / c) * d)} days`], ['Inventory turnover', r4(c / i === Infinity ? 0 : c / i)])];
    },
    checks: [{ includes: ['Days inventory outstanding: 45 days', 'Inventory turnover: 8.1111'] }, { values: { c: '0' }, includes: ['above zero'] }],
    related: ['inventory-turnover-calculator', 'cash-conversion-cycle-calculator'],
  }),
  BUSINESS({
    slug: 'debt-ratio-calculator',
    name: 'Debt Ratio Calculator',
    title: 'Debt Ratio Calculator: Total Debt to Total Assets',
    desc: "Work out the debt ratio, the share of a company's assets financed by debt, from total debt and total assets. Free and instant.",
    lead: 'Enter total debt and total assets to see how much is financed by borrowing.',
    about:
      'The debt ratio shows how much of a business is financed by debt. Divide total debt, or total liabilities, by total assets. With 400,000 of debt and 1,000,000 of assets the ratio is 0.4, or 40 percent, and the remaining 60 percent is funded by the owners. A high ratio means more risk, since interest and repayments must be met whatever sales do. What counts as high depends on the industry, with utilities and property firms carrying more debt than software firms.',
    steps: ['Enter total debt or total liabilities.', 'Enter total assets.', 'Read the debt ratio and the equity ratio.'],
    faq: [
      [
        'What is a good debt ratio?',
        'Many analysts prefer a ratio below about 0.5, but it varies by industry. Capital-heavy sectors often run higher, so compare with similar firms.',
      ],
      [
        'Is it the same as debt to equity?',
        "No. The debt ratio divides debt by assets, while debt to equity divides it by the owners' equity. Both show leverage in different ways.",
      ],
      [
        'Should I use total debt or total liabilities?',
        'Either, if you say which. Total liabilities is broader and also counts bills owed to suppliers, so the ratio comes out higher.',
      ],
      [
        'What does the equity ratio show?',
        'The share of assets funded by owners, one minus the debt ratio. A debt ratio of 40 percent means an equity ratio of 60 percent.',
      ],
    ],
    fields: [f.num('d', 'Total debt ($)', 400000, { min: 0, step: 10000 }), f.num('a', 'Total assets ($)', 1000000, { min: 0, step: 10000 })],
    run: (v) => {
      const [d, a] = [num(v.d), num(v.a)];
      if (!(d >= 0) || !(a > 0)) return [msg('error', 'Enter debt of zero or more and assets above zero.')];
      return [stats(['Debt ratio', r4(d / a)], ['Debt ratio as a percentage', `${r4((d / a) * 100)}%`], ['Equity ratio', `${r4((1 - d / a) * 100)}%`])];
    },
    checks: [{ includes: ['Debt ratio: 0.4', 'Debt ratio as a percentage: 40%', 'Equity ratio: 60%'] }, { values: { a: '0' }, includes: ['above zero'] }],
    related: ['debt-to-equity-calculator', 'current-ratio-calculator'],
  }),
];

export const TIME_Y = [
  TIME({
    slug: 'hours-to-minutes-converter',
    name: 'Hours to Minutes Converter',
    title: 'Hours to Minutes Converter: Minutes and Seconds in Hours',
    desc: 'Convert hours into minutes and seconds, using 60 minutes to the hour, with decimal and clock-style hours accepted. Free and instant.',
    lead: 'Enter a number of hours to see it in minutes and seconds.',
    about:
      'An hour has 60 minutes and each minute 60 seconds, so hours become minutes when multiplied by 60 and seconds when multiplied by 3,600. Two and a half hours is 150 minutes or 9,000 seconds. The tool takes decimal hours, as used on timesheets and invoices, and shows the minutes and seconds at once. A decimal such as 1.25 means one hour and a quarter, which is 1 hour 15 minutes, and not 1 hour 25 minutes, a common slip when reading decimals as clock times.',
    steps: ['Enter the number of hours.', 'Read the minutes and the seconds.', 'Copy the figure you need.'],
    faq: [
      [
        'Is 1.25 hours the same as 1 hour 25 minutes?',
        'No. The decimal part is a fraction of an hour, so 0.25 is 15 minutes, and 1.25 hours is 1 hour 15 minutes, or 75 minutes in total.',
      ],
      ['How many minutes is 0.1 of an hour?', 'Six minutes. Each tenth of an hour is 6 minutes, which is why some professions bill in tenths of an hour.'],
      ['How many seconds are in an hour?', 'Three thousand six hundred, which is 60 minutes of 60 seconds each. A day is therefore 86,400 seconds.'],
      [
        'How do I convert back to hours?',
        'Divide the minutes by 60. The minutes to hours converter also shows the clock form, with whole hours and the minutes that remain.',
      ],
    ],
    fields: [f.num('h', 'Hours', 2.5, { min: 0, step: 0.25 })],
    run: (v) => {
      const h = num(v.h);
      if (!(h >= 0)) return [msg('error', 'Enter hours of zero or more.')];
      return [stats(['Minutes', r4(h * 60)], ['Seconds', r4(h * 3600)])];
    },
    checks: [
      { includes: ['Minutes: 150', 'Seconds: 9000'] },
      { values: { h: '1.25' }, includes: ['Minutes: 75'] },
      { values: { h: '-1' }, includes: ['zero or more'] },
    ],
    related: ['minutes-to-hours-converter', 'decimal-hours-converter'],
  }),
  TIME({
    slug: 'weeks-to-months-converter',
    name: 'Weeks to Months Converter',
    title: 'Weeks to Months Converter: Months and Years in Weeks',
    desc: 'Convert a number of weeks into months and years using the average month of 30.4375 days and year of 365.25 days. Free and instant.',
    lead: 'Enter a number of weeks to see the average number of months and years.',
    about:
      'A week is exactly 7 days, but a month varies from 28 to 31 days, so a conversion needs the average. Over a long run a month averages 30.4375 days and a year 365.25 days. Twenty-six weeks is 182 days, which is about 5.98 months or 0.498 of a year. The tool gives months and years for any number of weeks, which helps with pregnancy, project plans, leases and training schedules. For exact calendar dates use the date add tool instead.',
    steps: ['Enter the number of weeks.', 'Read the months and years.', 'Use the date add tool for exact dates.'],
    faq: [
      [
        'How many weeks are in a month?',
        'On average 4.348, which is 30.4375 days divided by 7. Many people round to four, but that makes twelve months only 48 weeks, not 52.',
      ],
      [
        'How many weeks are in a year?',
        'Fifty-two weeks and one or two days, so 52.18 on average. Fifty-two weeks is 364 days, which is a day or two short of a year.',
      ],
      [
        'Why is the answer not a whole number?',
        'Because weeks and months do not divide evenly. The decimal part is the part of a month that is left, and 0.5 of a month is about 15 days.',
      ],
      [
        'Is it exact for a given date?',
        'No. It is an average. A pregnancy of 40 weeks is 280 days, close to 9.2 months, though calendar months give 9 months and about a week.',
      ],
    ],
    fields: [f.num('w', 'Weeks', 26, { min: 0, step: 1 })],
    run: (v) => {
      const w = num(v.w);
      if (!(w >= 0)) return [msg('error', 'Enter weeks of zero or more.')];
      return [stats(['Days', r4(w * 7)], ['Months', r4((w * 7) / 30.4375)], ['Years', r4((w * 7) / 365.25)])];
    },
    checks: [{ includes: ['Days: 182', 'Months: 5.9795', 'Years: 0.4983'] }, { values: { w: '-1' }, includes: ['zero or more'] }],
    related: ['weeks-to-days-converter', 'months-to-days-converter'],
  }),
];
