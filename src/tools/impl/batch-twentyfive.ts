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

export const TEXT_AA = [
  TEXT({
    slug: 'sentence-order-reverser',
    name: 'Sentence Order Reverser',
    title: 'Sentence Order Reverser: Flip the Order of Sentences',
    desc: 'Reverse the order of the sentences in a passage, so the last sentence comes first, keeping each sentence intact. Free, private and instant.',
    lead: 'Paste a passage to put its sentences in the opposite order.',
    about:
      'Sometimes you want a passage read from its end, to proof it sentence by sentence, to shuffle an exercise or to build a puzzle. The tool splits the text after each full stop, question mark or exclamation mark, reverses the order of the sentences and joins them again with a single space. Each sentence keeps its own words and punctuation, so only the order changes. Abbreviations that end in a full stop may be taken as the end of a sentence.',
    steps: ['Paste your passage.', 'Read the reversed order.', 'Copy the result.'],
    faq: [
      [
        'What counts as the end of a sentence?',
        'A full stop, question mark or exclamation mark followed by a space. Text without any of these is treated as a single sentence and returned as it is.',
      ],
      [
        'Are the words inside each sentence reversed?',
        'No. Only the order of the sentences changes. Use the reverse word order tool if you want the words of the whole text turned around.',
      ],
      [
        'What about abbreviations like Dr. or etc.?',
        'They end with a full stop and a space, so they can be mistaken for sentence ends. Check the result when your text contains many abbreviations.',
      ],
      [
        'Are paragraph breaks kept?',
        'Line breaks between sentences become a single space in the result, so paragraphs are merged. Split your text first if you need to keep them.',
      ],
    ],
    fields: [f.area('t', 'Passage', 'One. Two! Three?', { rows: 4 })],
    run: (v) => {
      const s = v.t
        .trim()
        .split(/(?<=[.!?])\s+/)
        .filter(Boolean);
      return [out(s.reverse().join(' '), 'Reversed passage'), stats(['Sentences', String(s.length)])];
    },
    checks: [{ includes: ['Three? Two! One.', 'Sentences: 3'] }, { values: { t: 'Only one' }, includes: ['Only one', 'Sentences: 1'] }],
    related: ['reverse-word-order', 'sentence-splitter'],
  }),
];

export const DEVELOPER_Y = [
  DEV({
    slug: 'decimal-to-bcd-converter',
    name: 'Decimal to BCD Converter',
    title: 'Decimal to BCD Converter: Binary-Coded Decimal',
    desc: 'Convert a decimal number to binary-coded decimal, where each digit is written as its own four bits, and compare it to plain binary. Free.',
    lead: 'Enter a decimal number to see each digit written as four bits.',
    about:
      'Binary-coded decimal, or BCD, writes each decimal digit as its own group of four bits, instead of converting the whole number to binary. So 259 becomes 0010 0101 1001, one group for each of 2, 5 and 9. BCD wastes some space but it keeps decimal digits separate, which is why it is used in digital clocks, calculators, meters and financial hardware where exact decimal values and easy display matter. The tool shows the BCD and the ordinary binary form side by side.',
    steps: ['Enter a whole decimal number.', 'Read the BCD, grouped by digit.', 'Compare it with the plain binary form.'],
    faq: [
      [
        'How does BCD differ from ordinary binary?',
        'Binary converts the whole number to base two, while BCD converts each digit separately. So 259 is 100000011 in binary but 0010 0101 1001 in BCD.',
      ],
      [
        'Why is BCD used?',
        'It avoids converting to and from binary when showing digits on a display, and it represents decimal fractions such as money exactly, which pure binary cannot always do.',
      ],
      [
        'Are all four-bit patterns used?',
        'No. Only 0000 to 1001 are valid digits. The patterns for 10 to 15 do not appear in correct BCD, which is why it uses more bits than binary.',
      ],
      [
        'How many bits does it take?',
        'Four for every digit, so 259 takes twelve bits, while plain binary needs only nine, which is the price of keeping the digits apart.',
      ],
    ],
    fields: [f.text('n', 'Decimal number', '259')],
    run: (v) => {
      const t = v.n.trim().replace(/[\s,_]/g, '');
      if (!/^\d+$/.test(t)) return [msg('error', 'Enter a whole number of zero or more, using digits only.')];
      const g = [...t].map((c) => Number(c).toString(2).padStart(4, '0'));
      return [
        stats(
          ['BCD (grouped)', g.join(' ')],
          ['BCD bits', String(g.length * 4)],
          ['Plain binary', BigInt(t).toString(2)],
          ['Plain binary bits', String(BigInt(t).toString(2).length)],
        ),
      ];
    },
    checks: [
      { includes: ['BCD (grouped): 0010 0101 1001', 'BCD bits: 12', 'Plain binary: 100000011', 'Plain binary bits: 9'] },
      { values: { n: 'a' }, includes: ['digits only'] },
    ],
    related: ['decimal-to-binary-converter', 'binary-to-hex-converter'],
  }),
];

export const DATA_X = [
  DATA({
    slug: 'triangle-area-calculator',
    name: 'Triangle Area Calculator',
    title: 'Triangle Area Calculator: From Three Sides With Heron',
    desc: "Find the area and perimeter of a triangle from its three side lengths using Heron's formula, and see whether it is scalene or isosceles. Free.",
    lead: 'Enter the three side lengths to find the area of the triangle.',
    about:
      "Heron's formula gives the area of any triangle from its three sides, with no need for the height. Add the sides and halve the total to get the semi-perimeter s, then take the square root of s times s minus a, times s minus b, times s minus c. For sides of 3, 4 and 5, s is 6 and the area is the square root of 36, which is 6. The tool first checks that the sides can form a triangle, then also names its type by side length.",
    steps: ['Enter the three side lengths.', 'Read the area and the perimeter.', 'Check the type of triangle.'],
    faq: [
      [
        "What is Heron's formula?",
        'Area equals the square root of s times s minus a, times s minus b, times s minus c, where s is half the perimeter. It works for every triangle.',
      ],
      [
        'When can three lengths form a triangle?',
        'When the two shorter sides add up to more than the longest. Lengths of 2, 3 and 6 cannot meet, so the tool reports that no triangle exists.',
      ],
      [
        'What are the types by sides?',
        'Equilateral has three equal sides, isosceles has two equal sides and scalene has none equal. The tool names the one that fits your lengths.',
      ],
      [
        'What units does the area use?',
        'The square of the unit of the sides. Sides in centimetres give an area in square centimetres, and the perimeter stays in centimetres.',
      ],
    ],
    fields: [f.num('a', 'Side a', 3, { min: 0, step: 1 }), f.num('b', 'Side b', 4, { min: 0, step: 1 }), f.num('c', 'Side c', 5, { min: 0, step: 1 })],
    run: (v) => {
      const [a, b, c] = [num(v.a), num(v.b), num(v.c)];
      if (!(a > 0) || !(b > 0) || !(c > 0)) return [msg('error', 'Enter three sides above zero.')];
      const [x, y, z] = [a, b, c].sort((p, q) => p - q);
      if ((x ?? 0) + (y ?? 0) <= (z ?? 0))
        return [msg('error', 'These lengths cannot form a triangle, because the two shorter sides must add up to more than the longest.')];
      const s = (a + b + c) / 2;
      const kind = a === b && b === c ? 'Equilateral' : a === b || b === c || a === c ? 'Isosceles' : 'Scalene';
      return [stats(['Area', r4(Math.sqrt(s * (s - a) * (s - b) * (s - c)))], ['Perimeter', r4(a + b + c)], ['Type', kind])];
    },
    checks: [
      { includes: ['Area: 6', 'Perimeter: 12', 'Type: Scalene'] },
      { values: { a: '2', b: '2', c: '2' }, includes: ['Area: 1.7321', 'Type: Equilateral'] },
      { values: { a: '2', b: '3', c: '6' }, includes: ['cannot form a triangle'] },
    ],
    related: ['pythagorean-theorem-calculator', 'rectangle-calculator'],
  }),
  DATA({
    slug: 'rectangle-calculator',
    name: 'Rectangle Calculator',
    title: 'Rectangle Calculator: Area, Perimeter and Diagonal',
    desc: 'Find the area, perimeter and diagonal of a rectangle from its length and width, and check whether it is a square. Free and instant.',
    lead: 'Enter the length and the width to find the area, perimeter and diagonal.',
    about:
      'A rectangle has four right angles and opposite sides of equal length. Its area is the length times the width, its perimeter is twice the sum of the two, and its diagonal, which joins opposite corners, follows from the Pythagorean theorem as the square root of length squared plus width squared. For a rectangle 8 long and 5 wide the area is 40, the perimeter 26 and the diagonal about 9.434. When the two sides are equal the shape is a square, which the tool notes.',
    steps: ['Enter the length.', 'Enter the width.', 'Read the area, perimeter and diagonal.'],
    faq: [
      [
        'What is the area of a rectangle?',
        'Length times width. A rectangle that is 8 long and 5 wide has an area of 40 square units, whatever unit the sides are measured in.',
      ],
      [
        'How is the diagonal found?',
        'With the Pythagorean theorem, since the diagonal is the hypotenuse of a right triangle whose legs are the length and the width of the rectangle.',
      ],
      [
        'Is a square a rectangle?',
        'Yes, a rectangle whose four sides are equal. The tool tells you when your length and width match, so the shape is also a square.',
      ],
      [
        'What units do the answers use?',
        'Length, perimeter and diagonal use the unit you entered, and the area uses that unit squared, such as square metres for sides in metres.',
      ],
    ],
    fields: [f.num('l', 'Length', 8, { min: 0, step: 0.5 }), f.num('w', 'Width', 5, { min: 0, step: 0.5 })],
    run: (v) => {
      const [l, w] = [num(v.l), num(v.w)];
      if (!(l > 0) || !(w > 0)) return [msg('error', 'Enter a length and a width above zero.')];
      return [stats(['Area', r4(l * w)], ['Perimeter', r4(2 * (l + w))], ['Diagonal', r4(Math.hypot(l, w))], ['Shape', l === w ? 'Square' : 'Rectangle'])];
    },
    checks: [
      { includes: ['Area: 40', 'Perimeter: 26', 'Diagonal: 9.434', 'Shape: Rectangle'] },
      { values: { l: '3', w: '3' }, includes: ['Shape: Square'] },
      { values: { l: '0' }, includes: ['above zero'] },
    ],
    related: ['triangle-area-calculator', 'circle-calculator'],
  }),
  DATA({
    slug: 'sphere-calculator',
    name: 'Sphere Calculator',
    title: 'Sphere Calculator: Surface Area, Volume and Diameter',
    desc: 'Find the diameter, surface area and volume of a sphere from its radius, using pi to full precision. Free, private and instant.',
    lead: 'Enter the radius of a sphere to find its surface area and volume.',
    about:
      'A sphere is the set of points at a fixed distance, the radius, from a centre. Its surface area is four times pi times the radius squared, and its volume is four thirds times pi times the radius cubed. The diameter is twice the radius. For a radius of 3 the surface area is about 113.0973, and the volume is also 113.0973, which is a coincidence that happens only at that radius, since the two formulas grow differently. Use the same unit for the radius and read the areas as squared and the volume as cubed.',
    steps: ['Enter the radius.', 'Read the diameter and the surface area.', 'Read the volume, in cubed units.'],
    faq: [
      [
        'What is the formula for the volume of a sphere?',
        'Four thirds times pi times the radius cubed. A sphere with a radius of 3 has a volume of 36 pi, or about 113.0973 cubic units.',
      ],
      [
        'What is the surface area formula?',
        'Four times pi times the radius squared, which is exactly four times the area of a circle with the same radius, as Archimedes showed.',
      ],
      [
        'Why are the area and volume equal at a radius of 3?',
        'Because the ratio of volume to surface area is the radius divided by three, so at a radius of 3 they are equal in number, though in different units.',
      ],
      [
        'What units are the answers in?',
        'The diameter is in the unit of the radius, the surface area in squared units and the volume in cubed units, such as litres if you convert from cubic decimetres.',
      ],
    ],
    fields: [f.num('r', 'Radius', 3, { min: 0, step: 0.5 })],
    run: (v) => {
      const r = num(v.r);
      if (!(r > 0)) return [msg('error', 'Enter a radius above zero.')];
      return [stats(['Diameter', r4(2 * r)], ['Surface area', r4(4 * Math.PI * r * r)], ['Volume', r4((4 / 3) * Math.PI * r ** 3)])];
    },
    checks: [
      { includes: ['Diameter: 6', 'Surface area: 113.0973', 'Volume: 113.0973'] },
      { values: { r: '1' }, includes: ['Volume: 4.1888'] },
      { values: { r: '0' }, includes: ['above zero'] },
    ],
    related: ['circle-calculator', 'cylinder-calculator'],
  }),
  DATA({
    slug: 'cylinder-calculator',
    name: 'Cylinder Calculator',
    title: 'Cylinder Calculator: Volume and Surface Area',
    desc: 'Find the volume, lateral surface area and total surface area of a cylinder from its radius and height. Free, private and instant.',
    lead: 'Enter the radius and the height of a cylinder to find its volume and surface area.',
    about:
      'A cylinder has two equal circular ends joined by a curved side. Its volume is the area of the base, pi times the radius squared, times the height. The curved side, called the lateral surface, has an area of two times pi times the radius times the height, since it unrolls into a rectangle. Add the two circular ends, each pi times the radius squared, to get the total surface area. With a radius of 2 and a height of 5 the volume is about 62.8319.',
    steps: ['Enter the radius of the base.', 'Enter the height.', 'Read the volume and the surface areas.'],
    faq: [
      [
        'What is the volume formula?',
        'Pi times the radius squared times the height. A cylinder with radius 2 and height 5 holds pi times 4 times 5, which is about 62.8319 cubic units.',
      ],
      [
        'What is the lateral surface area?',
        'The area of the curved side alone, two times pi times the radius times the height. It is the label area of a can, without the top and bottom.',
      ],
      [
        'How do I include the ends?',
        'Add two circles, each pi times the radius squared, to the lateral area. The total surface area result already includes both ends.',
      ],
      ['How do I use the diameter?', 'Halve it to get the radius before you enter it. A can that is 4 wide has a radius of 2.'],
    ],
    fields: [f.num('r', 'Radius', 2, { min: 0, step: 0.5 }), f.num('h', 'Height', 5, { min: 0, step: 0.5 })],
    run: (v) => {
      const [r, h] = [num(v.r), num(v.h)];
      if (!(r > 0) || !(h > 0)) return [msg('error', 'Enter a radius and a height above zero.')];
      const lat = 2 * Math.PI * r * h;
      return [stats(['Volume', r4(Math.PI * r * r * h)], ['Lateral surface area', r4(lat)], ['Total surface area', r4(lat + 2 * Math.PI * r * r)])];
    },
    checks: [
      { includes: ['Volume: 62.8319', 'Lateral surface area: 62.8319', 'Total surface area: 87.9646'] },
      { values: { h: '0' }, includes: ['above zero'] },
    ],
    related: ['sphere-calculator', 'circle-calculator'],
  }),
];

export const BUSINESS_W = [
  BUSINESS({
    slug: 'margin-of-safety-calculator',
    name: 'Margin of Safety Calculator',
    title: 'Margin of Safety Calculator: Sales Above Break-Even',
    desc: 'Work out the margin of safety, how far sales can fall before a loss, in dollars and as a percentage of sales. Free, private and instant.',
    lead: 'Enter actual sales and break-even sales to see how much room you have.',
    about:
      'The margin of safety shows how far sales can drop before a business starts making a loss. It is actual or expected sales minus break-even sales. Divided by actual sales it gives a percentage. With sales of 150,000 and a break-even point of 100,000, the margin is 50,000, or one third of sales. A wide margin means the business can ride out a bad month. A narrow one means a small dip can push it into a loss, which is a signal to cut fixed costs.',
    steps: ['Enter actual or expected sales.', 'Enter break-even sales.', 'Read the margin of safety.'],
    faq: [
      [
        'What is a good margin of safety?',
        'A higher figure is safer. Many owners like 20 percent or more, but the right level depends on how steady sales are, so a seasonal firm needs more.',
      ],
      [
        'How do I find break-even sales?',
        'Divide fixed costs by the contribution margin ratio, or use the break-even calculator, which gives the point at which revenue just covers all costs.',
      ],
      [
        'What if sales are below break-even?',
        'The margin is negative, which means the business is making a loss at that level of sales, and the tool shows the shortfall as a minus figure.',
      ],
      [
        'How can I widen it?',
        'Raise sales, raise prices, lower variable costs or cut fixed costs, since each of them moves the break-even point down or sales up.',
      ],
    ],
    fields: [f.num('s', 'Actual or expected sales ($)', 150000, { min: 0, step: 1000 }), f.num('b', 'Break-even sales ($)', 100000, { min: 0, step: 1000 })],
    run: (v) => {
      const [s, b] = [num(v.s), num(v.b)];
      if (!(s > 0) || !(b >= 0)) return [msg('error', 'Enter sales above zero and break-even sales of zero or more.')];
      return [stats(['Margin of safety', money(s - b)], ['As a share of sales', `${r4(((s - b) / s) * 100)}%`])];
    },
    checks: [{ includes: ['Margin of safety: $50,000.00', 'As a share of sales: 33.3333%'] }, { values: { s: '0' }, includes: ['above zero'] }],
    related: ['break-even-calculator', 'contribution-margin-calculator'],
  }),
  BUSINESS({
    slug: 'earnings-per-share-calculator',
    name: 'Earnings Per Share Calculator',
    title: 'Earnings Per Share Calculator: Profit Per Share',
    desc: 'Work out earnings per share from net income, preferred dividends and the weighted average number of shares. Free, private and instant.',
    lead: 'Enter net income, preferred dividends and shares to find the earnings per share.',
    about:
      'Earnings per share, or EPS, is the profit that belongs to each ordinary share. Take net income, subtract any dividends paid to preferred shareholders, and divide by the weighted average number of ordinary shares outstanding. With net income of 5,000,000, preferred dividends of 500,000 and 1,500,000 shares, EPS is 3. It is one of the most quoted figures in company reports. It is the base of the price to earnings ratio, so the two are used together.',
    steps: ['Enter net income.', 'Enter preferred dividends and the average shares outstanding.', 'Read the earnings per share.'],
    faq: [
      [
        'Why subtract preferred dividends?',
        'Because preferred shareholders are paid first, so only the income left over belongs to the ordinary shareholders whose share count you divide by.',
      ],
      [
        'What is the weighted average number of shares?',
        'The average number outstanding over the year, weighted by how long each count lasted, so shares issued late in the year count for less.',
      ],
      [
        'What is diluted EPS?',
        'EPS recalculated as if options, convertible bonds and similar claims were turned into shares, which shows the worst case for a shareholder.',
      ],
      ['Can EPS be negative?', 'Yes. When the company makes a loss the figure is negative, and the tool shows it with a minus sign.'],
    ],
    fields: [
      f.num('n', 'Net income ($)', 5000000, { step: 100000 }),
      f.num('p', 'Preferred dividends ($)', 500000, { min: 0, step: 10000 }),
      f.num('s', 'Weighted average shares', 1500000, { min: 1, step: 10000 }),
    ],
    run: (v) => {
      const [n, p, s] = [num(v.n), num(v.p), num(v.s)];
      if (!Number.isFinite(n) || !(p >= 0) || !(s >= 1)) return [msg('error', 'Enter income, dividends of zero or more and at least one share.')];
      return [stats(['Earnings per share', money((n - p) / s)], ['Earnings for ordinary shareholders', money(n - p)])];
    },
    checks: [
      { includes: ['Earnings per share: $3.00', 'Earnings for ordinary shareholders: $4,500,000.00'] },
      { values: { s: '0' }, includes: ['at least one share'] },
    ],
    related: ['price-to-earnings-calculator', 'return-on-equity-calculator'],
  }),
  BUSINESS({
    slug: 'price-to-earnings-calculator',
    name: 'Price to Earnings Ratio Calculator',
    title: 'Price to Earnings Ratio Calculator: P/E and Earnings Yield',
    desc: 'Work out the price to earnings ratio and the earnings yield from a share price and earnings per share. For learning, not advice.',
    lead: 'Enter a share price and the earnings per share to find the P/E ratio.',
    about:
      'The price to earnings ratio, or P/E, compares a share price with the profit earned per share. A share priced at 60 with earnings of 3 per share has a P/E of 20, meaning investors pay 20 for each 1 of yearly earnings. The earnings yield is the inverse, here 5 percent. A high P/E can mean investors expect growth, or that the share is expensive, and a low one the reverse. The ratio is one input among many, and this tool gives the arithmetic only, not investment advice.',
    steps: ['Enter the share price.', 'Enter the earnings per share.', 'Read the P/E and the earnings yield.'],
    faq: [
      [
        'What is a normal P/E ratio?',
        'It varies by market and sector. Long-run averages for broad stock markets are often quoted in the high teens, but growth companies can be far higher.',
      ],
      [
        'What is the earnings yield?',
        "Earnings per share divided by the price, which is the P/E turned upside down. It lets you compare a share's earnings with the interest on a bond.",
      ],
      [
        'What if earnings are negative?',
        'The P/E is not meaningful, since a loss gives a negative ratio with no useful reading, so the tool asks for earnings above zero.',
      ],
      [
        'Is a low P/E a bargain?',
        'Not necessarily. A low ratio can reflect expected falls in profit or higher risk, so compare it with similar companies and with the past of the same firm.',
      ],
    ],
    fields: [f.num('p', 'Share price ($)', 60, { min: 0, step: 1 }), f.num('e', 'Earnings per share ($)', 3, { min: 0, step: 0.1 })],
    run: (v) => {
      const [p, e] = [num(v.p), num(v.e)];
      if (!(p > 0) || !(e > 0)) return [msg('error', 'Enter a share price and earnings per share above zero.')];
      return [stats(['Price to earnings ratio', r4(p / e)], ['Earnings yield', `${r4((e / p) * 100)}%`])];
    },
    checks: [{ includes: ['Price to earnings ratio: 20', 'Earnings yield: 5%'] }, { values: { e: '0' }, includes: ['above zero'] }],
    related: ['earnings-per-share-calculator', 'roi-quick-calculator'],
  }),
  BUSINESS({
    slug: 'return-on-assets-calculator',
    name: 'Return on Assets Calculator',
    title: 'Return on Assets Calculator: Profit From Each Dollar of Assets',
    desc: 'Work out the return on assets from net income and the opening and closing total assets, showing how well assets earn profit. Free.',
    lead: 'Enter net income and the assets at the start and end of the year to get ROA.',
    about:
      'Return on assets, or ROA, shows how much profit a business earns from each dollar of assets it owns. Divide net income by the average of the opening and closing total assets. With net income of 80,000 and average assets of 1,000,000, ROA is 8 percent. It is a measure of efficiency that can be compared across firms of different sizes, though only within the same industry, since a bank and a factory hold very different amounts of assets.',
    steps: ['Enter net income for the year.', 'Enter total assets at the start and the end.', 'Read the return on assets.'],
    faq: [
      [
        'What is a good ROA?',
        'Above 5 percent is often seen as good, but it depends on the industry. Asset-heavy businesses such as utilities usually have lower figures than software firms.',
      ],
      [
        'Why use the average of the assets?',
        'Assets change during the year, so the average of the start and end matches the profit earned over the whole year more fairly.',
      ],
      [
        'How is ROA different from ROE?',
        "ROA divides profit by all assets, while return on equity divides it by shareholders' equity only, so debt makes ROE higher than ROA.",
      ],
      [
        'How can a business raise its ROA?',
        'By earning more profit from the same assets, or by selling or retiring assets that earn little, such as idle equipment or excess stock.',
      ],
    ],
    fields: [
      f.num('n', 'Net income ($)', 80000, { step: 1000 }),
      f.num('a0', 'Total assets at the start ($)', 900000, { min: 0, step: 10000 }),
      f.num('a1', 'Total assets at the end ($)', 1100000, { min: 0, step: 10000 }),
    ],
    run: (v) => {
      const [n, a0, a1] = [num(v.n), num(v.a0), num(v.a1)];
      if (!Number.isFinite(n) || !(a0 >= 0) || !(a1 >= 0) || a0 + a1 <= 0)
        return [msg('error', 'Enter income, and assets of zero or more that are not both zero.')];
      const avg = (a0 + a1) / 2;
      return [stats(['Average total assets', money(avg)], ['Return on assets', `${r4((n / avg) * 100)}%`])];
    },
    checks: [{ includes: ['Average total assets: $1,000,000.00', 'Return on assets: 8%'] }, { values: { a0: '0', a1: '0' }, includes: ['not both zero'] }],
    related: ['return-on-equity-calculator', 'asset-turnover-ratio-calculator'],
  }),
];

export const TIME_X = [
  TIME({
    slug: 'months-to-days-converter',
    name: 'Months to Days Converter',
    title: 'Months to Days Converter: Days, Weeks and Hours',
    desc: 'Convert a number of months into days, weeks and hours using the average month of 30.4375 days. Free, private and instant.',
    lead: 'Enter a number of months to see the average number of days, weeks and hours.',
    about:
      'Months are not all the same length, so a conversion to days needs an average. A year of 365.25 days has an average month of 30.4375 days, which allows for leap years. Six months is then 182.625 days, about 26 weeks. The tool gives the days, weeks and hours for any number of months. It suits budgets, contracts, notice periods and estimates. For the exact number of days between two real dates, which depends on which months are involved, use the date difference tool.',
    steps: ['Enter the number of months.', 'Read the average days, weeks and hours.', 'Use the date difference tool for exact dates.'],
    faq: [
      ['How many days are in a month?', 'Between 28 and 31 in the calendar. The average over a long run is 30.4375 days, which is the figure the tool uses.'],
      ['Is six months always 182 days?', 'Not exactly. Depending on which months, six months can be from 181 to 184 days. The average is 182.625 days.'],
      ['Can I enter part of a month?', 'Yes. One and a half months is 45.6563 days, and the tool accepts any decimal value from zero upwards.'],
      [
        'When should I not use this?',
        'When an exact date matters, such as a legal deadline or a billing date. Count real calendar days in that case, with the date add tool.',
      ],
    ],
    fields: [f.num('m', 'Months', 6, { min: 0, step: 0.5 })],
    run: (v) => {
      const m = num(v.m);
      if (!(m >= 0)) return [msg('error', 'Enter months of zero or more.')];
      const d = m * 30.4375;
      return [stats(['Days', r4(d)], ['Weeks', r4(d / 7)], ['Hours', r4(d * 24)])];
    },
    checks: [{ includes: ['Days: 182.625', 'Weeks: 26.0893', 'Hours: 4383'] }, { values: { m: '-1' }, includes: ['zero or more'] }],
    related: ['days-to-years-converter', 'date-add'],
  }),
  TIME({
    slug: 'years-to-days-converter',
    name: 'Years to Days Converter',
    title: 'Years to Days Converter: Days, Weeks and Hours in Years',
    desc: 'Convert a number of years into days, weeks and hours using the average year of 365.25 days. Free, private and instant.',
    lead: 'Enter a number of years to see the average number of days, weeks and hours.',
    about:
      'A calendar year has 365 days, or 366 in a leap year, and the long-run average is 365.25 days. Multiplying years by that figure gives a good estimate over several years. Two years is 730.5 days, which is about 104.4 weeks or 17,532 hours. The tool shows the days, weeks and hours for any number of years, including parts of a year. For the exact count between two dates, which depends on the leap days in between, use the date difference tool.',
    steps: ['Enter the number of years.', 'Read the average days, weeks and hours.', 'Use the date difference tool for exact dates.'],
    faq: [
      [
        'Why use 365.25 and not 365?',
        'Because every fourth year has an extra day. Over four years that adds one day, so the average year is 365.25 days long.',
      ],
      [
        'How many days are in ten years?',
        'On average 3,652.5, though the real count is 3,652 or 3,653 depending on how many leap days fall in those ten years.',
      ],
      [
        'Are hours worked in a year the same?',
        'No. This is calendar time. Working hours depend on days off and holidays, for which the working days tool is the better choice.',
      ],
      ['Can I enter part of a year?', 'Yes. Half a year is 182.625 days, and the tool accepts any decimal value from zero upwards.'],
    ],
    fields: [f.num('y', 'Years', 2, { min: 0, step: 0.5 })],
    run: (v) => {
      const y = num(v.y);
      if (!(y >= 0)) return [msg('error', 'Enter years of zero or more.')];
      const d = y * 365.25;
      return [stats(['Days', r4(d)], ['Weeks', r4(d / 7)], ['Hours', r4(d * 24)])];
    },
    checks: [{ includes: ['Days: 730.5', 'Weeks: 104.3571', 'Hours: 17532'] }, { values: { y: '-1' }, includes: ['zero or more'] }],
    related: ['months-to-days-converter', 'leap-year-checker'],
  }),
];
