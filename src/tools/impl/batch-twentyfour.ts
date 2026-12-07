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

export const TEXT_Z = [
  TEXT({
    slug: 'text-chunker',
    name: 'Text Chunker',
    title: 'Text Chunker: Cut Text Into Pieces of a Set Length',
    desc: 'Cut a piece of text into chunks of a fixed number of characters, one chunk per line, for limits on messages, fields and prompts. Free.',
    lead: 'Paste text and choose a chunk size to cut it into equal pieces.',
    about:
      'Many systems accept only a limited number of characters at a time, such as a text message, a form field or a request to a service. This tool cuts your text into consecutive pieces of the length you choose and puts each piece on its own line. The last piece holds whatever is left over. It counts characters rather than bytes, and emoji and accented letters count as one each. Cutting is plain and exact, so it can split in the middle of a word.',
    steps: ['Paste your text.', 'Enter the chunk size in characters.', 'Copy the lines, one piece per line.'],
    faq: [
      [
        'Does it avoid splitting words?',
        'No. It cuts at exactly the chosen length, even in the middle of a word. Use the word wrap tool if you want breaks only between words.',
      ],
      ['Are spaces counted?', 'Yes. Every character counts toward the size, including spaces and line breaks, which are shown as they are in the pieces.'],
      [
        'How are emoji counted?',
        'As one character each, so a chunk is never cut through the middle of a single emoji. Joined emoji sequences count as several characters.',
      ],
      [
        'What happens to the leftover text?',
        'It forms the last chunk, which can be shorter than the others. The tool shows how many chunks were made so you can check the total.',
      ],
    ],
    fields: [f.area('t', 'Text', 'abcdefghij', { rows: 4 }), f.num('n', 'Chunk size (characters)', 3, { min: 1, max: 100000, step: 1 })],
    run: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 1) return [msg('error', 'Enter a chunk size of 1 or more.')];
      const chars = [...v.t];
      const parts: string[] = [];
      for (let i = 0; i < chars.length; i += n) parts.push(chars.slice(i, i + n).join(''));
      return [out(parts.join('\n'), 'Chunks', 5), stats(['Chunks', String(parts.length)], ['Characters', String(chars.length)])];
    },
    checks: [{ includes: ['abc', 'ghi', 'j', 'Chunks: 4', 'Characters: 10'] }, { values: { n: '0' }, includes: ['1 or more'] }],
    related: ['word-wrap-tool', 'split-text'],
  }),
];

export const DEVELOPER_X = [
  DEV({
    slug: 'bit-counter-calculator',
    name: 'Bit Counter Calculator',
    title: 'Bit Counter Calculator: Count the 1 Bits in a Number',
    desc: 'Count the set bits in a whole number, also called the population count, with its bit length and the number of zero bits. Free and instant.',
    lead: 'Enter a whole number to count how many of its bits are 1.',
    about:
      'The population count, or popcount, of a number is how many of its binary digits are 1. The number 10 is 1010 in binary, so it has two set bits. Counting bits is used in flags and bit sets, in error detection through parity, in hashing and in chess programs. The tool writes your number in binary, counts the ones and the zeros, and reports the bit length, which is the number of digits needed without leading zeros. It handles numbers of any size exactly.',
    steps: ['Enter a whole number.', 'Read the number of 1 bits.', 'Check the bit length and the zeros.'],
    faq: [
      [
        'What is a population count?',
        'The number of bits set to 1 in the binary form of a number. It is also called the Hamming weight, and many processors have an instruction for it.',
      ],
      [
        'Why does 255 have eight set bits?',
        'Because 255 is 11111111 in binary, a row of eight ones, which is two to the power of eight minus one. Every such number has all its bits set.',
      ],
      [
        'Is the count the same for negative numbers?',
        "This tool takes numbers of zero or more. A negative number depends on the width used to store it, so use the two's complement tool first.",
      ],
      ['What is parity?', 'Whether the count of 1 bits is odd or even. It is a simple check bit for detecting a single flipped bit in stored or sent data.'],
    ],
    fields: [f.text('n', 'Whole number', '10')],
    run: (v) => {
      const t = v.n.trim().replace(/[\s,_]/g, '');
      if (!/^\d+$/.test(t)) return [msg('error', 'Enter a whole number of zero or more, using digits only.')];
      const b = BigInt(t).toString(2);
      const ones = [...b].filter((c) => c === '1').length;
      return [
        stats(
          ['Binary', b],
          ['Set bits (1s)', String(ones)],
          ['Zero bits (0s)', String(b.length - ones)],
          ['Bit length', String(b.length)],
          ['Parity', ones % 2 === 0 ? 'Even' : 'Odd'],
        ),
      ];
    },
    checks: [
      { includes: ['Binary: 1010', 'Set bits (1s): 2', 'Zero bits (0s): 2', 'Bit length: 4', 'Parity: Even'] },
      { values: { n: '255' }, includes: ['Set bits (1s): 8', 'Zero bits (0s): 0'] },
      { values: { n: '-1' }, includes: ['digits only'] },
    ],
    related: ['binary-bit-viewer', 'twos-complement-calculator'],
  }),
];

export const DATA_W = [
  DATA({
    slug: 'pythagorean-theorem-calculator',
    name: 'Pythagorean Theorem Calculator',
    title: 'Pythagorean Theorem Calculator: Find a Missing Side',
    desc: 'Find the hypotenuse or a missing leg of a right triangle with the Pythagorean theorem, with the area and perimeter. Free and instant.',
    lead: 'Choose what to find, enter the two known sides and read the missing side.',
    about:
      'In a right triangle the square of the hypotenuse, the longest side, equals the sum of the squares of the other two sides, written a squared plus b squared equals c squared. Given any two sides you can find the third. With legs 3 and 4 the hypotenuse is 5. With a hypotenuse of 5 and one leg of 3 the other leg is 4. The tool solves either case and also gives the area and the perimeter of the triangle.',
    steps: ['Choose to find the hypotenuse or a leg.', 'Enter the two known sides.', 'Read the missing side, the area and the perimeter.'],
    faq: [
      [
        'What is the Pythagorean theorem?',
        'In a right triangle, a squared plus b squared equals c squared, where c is the hypotenuse opposite the right angle. It links the three side lengths.',
      ],
      [
        'Which side is the hypotenuse?',
        'The longest side, opposite the right angle. When solving for a leg, the hypotenuse you enter must be longer than the leg you know.',
      ],
      [
        'What are Pythagorean triples?',
        'Sets of whole numbers that satisfy the theorem, such as 3, 4, 5 and 5, 12, 13 and 8, 15, 17. Builders use 3, 4, 5 to check for a square corner.',
      ],
      [
        'Does it work for triangles without a right angle?',
        'No. For other triangles use the law of cosines, which reduces to this theorem when the angle between the two known sides is 90 degrees.',
      ],
    ],
    fields: [
      f.select('m', 'Find', 'hyp', [
        ['hyp', 'The hypotenuse (c)'],
        ['leg', 'A leg (b)'],
      ]),
      f.num('a', 'Side a (a leg)', 3, { min: 0, step: 1 }),
      f.num('b', 'Side b (a leg), or c (the hypotenuse) when finding a leg', 4, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [a, b] = [num(v.a), num(v.b)];
      if (!(a > 0) || !(b > 0)) return [msg('error', 'Enter two sides above zero.')];
      if (v.m === 'leg') {
        if (b <= a) return [msg('error', 'The hypotenuse must be longer than the leg you know.')];
        const leg = Math.sqrt(b * b - a * a);
        return [stats(['Missing leg', r4(leg)], ['Area', r4((a * leg) / 2)], ['Perimeter', r4(a + leg + b)])];
      }
      const c = Math.hypot(a, b);
      return [stats(['Hypotenuse', r4(c)], ['Area', r4((a * b) / 2)], ['Perimeter', r4(a + b + c)])];
    },
    checks: [
      { includes: ['Hypotenuse: 5', 'Area: 6', 'Perimeter: 12'] },
      { values: { m: 'leg', a: '3', b: '5' }, includes: ['Missing leg: 4', 'Area: 6'] },
      { values: { m: 'leg', a: '5', b: '3' }, includes: ['must be longer'] },
    ],
    related: ['distance-between-points-calculator', 'circle-calculator'],
  }),
  DATA({
    slug: 'quadratic-equation-solver',
    name: 'Quadratic Equation Solver',
    title: 'Quadratic Equation Solver: Roots of ax² + bx + c = 0',
    desc: 'Solve a quadratic equation from its three coefficients, with the discriminant and both roots, real or complex. Free, private and instant.',
    lead: 'Enter the coefficients a, b and c to solve the quadratic equation.',
    about:
      'A quadratic equation has the form a x squared plus b x plus c equals zero. Its solutions come from the quadratic formula: minus b, plus or minus the square root of the discriminant, all over 2a, where the discriminant is b squared minus 4ac. A positive discriminant gives two real roots, zero gives one repeated root and a negative value gives a pair of complex roots. The tool shows the discriminant and the roots, so you can see which case you are in.',
    steps: ['Enter the coefficient a, which cannot be zero.', 'Enter b and c.', 'Read the discriminant and the roots.'],
    faq: [
      [
        'What is the discriminant?',
        'The part under the square root, b squared minus 4ac. Its sign tells you whether the equation has two real roots, one repeated root or two complex roots.',
      ],
      [
        'Why can a not be zero?',
        'If a is zero the x squared term vanishes and the equation is linear, with one solution at minus c over b, so it is no longer a quadratic.',
      ],
      [
        'What are complex roots?',
        'When the discriminant is negative the square root is imaginary, so the roots are written as a real part plus or minus an imaginary part with i.',
      ],
      [
        'How can I check the roots?',
        'Substitute a root into the equation, which should give zero, or note that the roots add up to minus b over a and multiply to c over a.',
      ],
    ],
    fields: [f.num('a', 'a (not zero)', 1, { step: 1 }), f.num('b', 'b', -3, { step: 1 }), f.num('c', 'c', 2, { step: 1 })],
    run: (v) => {
      const [a, b, c] = [num(v.a), num(v.b), num(v.c)];
      if (![a, b, c].every(Number.isFinite) || a === 0) return [msg('error', 'Enter numbers, with a not equal to zero.')];
      const d = b * b - 4 * a * c;
      if (d >= 0) {
        const s = Math.sqrt(d);
        return [stats(['Discriminant', r4(d)], ['Root 1', r4((-b + s) / (2 * a))], ['Root 2', r4((-b - s) / (2 * a))])];
      }
      const re = r4(-b / (2 * a));
      const im = r4(Math.sqrt(-d) / (2 * Math.abs(a)));
      return [stats(['Discriminant', r4(d)], ['Root 1', `${re} + ${im}i`], ['Root 2', `${re} - ${im}i`])];
    },
    checks: [
      { includes: ['Discriminant: 1', 'Root 1: 2', 'Root 2: 1'] },
      { values: { a: '1', b: '0', c: '1' }, includes: ['Discriminant: -4', 'Root 1: 0 + 1i', 'Root 2: 0 - 1i'] },
      { values: { a: '0' }, includes: ['not equal to zero'] },
    ],
    related: ['pythagorean-theorem-calculator', 'slope-calculator'],
  }),
  DATA({
    slug: 'circle-calculator',
    name: 'Circle Calculator',
    title: 'Circle Calculator: Diameter, Circumference and Area',
    desc: 'Find the diameter, circumference and area of a circle from its radius, using pi to full precision. Free, private and instant.',
    lead: 'Enter the radius of a circle to find its diameter, circumference and area.',
    about:
      'A circle is fixed by its radius, the distance from the centre to the edge. The diameter is twice the radius. The circumference, the distance around the circle, is two times pi times the radius, and the area is pi times the radius squared. Pi is about 3.14159, the ratio of the circumference to the diameter of every circle. With a radius of 5 the diameter is 10, the circumference is about 31.4159 and the area about 78.5398. Use the same unit for the answers.',
    steps: ['Enter the radius.', 'Read the diameter and the circumference.', 'Read the area, in squared units.'],
    faq: [
      [
        'What is the formula for the area of a circle?',
        'Pi times the radius squared. A circle with a radius of 5 has an area of pi times 25, which is about 78.5398 square units.',
      ],
      [
        'How do I start from the diameter?',
        'Halve it to get the radius, then use the tool. A diameter of 10 is a radius of 5, giving the same results as the example.',
      ],
      [
        'What units are the answers in?',
        'The length answers use the unit of the radius, and the area uses that unit squared, so a radius in metres gives square metres.',
      ],
      [
        'Why is the area four times larger when the radius doubles?',
        'Because the radius is squared in the area formula. Doubling it multiplies the area by two squared, which is four.',
      ],
    ],
    fields: [f.num('r', 'Radius', 5, { min: 0, step: 0.5 })],
    run: (v) => {
      const r = num(v.r);
      if (!(r > 0)) return [msg('error', 'Enter a radius above zero.')];
      return [stats(['Diameter', r4(2 * r)], ['Circumference', r4(2 * Math.PI * r)], ['Area', r4(Math.PI * r * r)])];
    },
    checks: [{ includes: ['Diameter: 10', 'Circumference: 31.4159', 'Area: 78.5398'] }, { values: { r: '0' }, includes: ['above zero'] }],
    related: ['pythagorean-theorem-calculator', 'golden-ratio-calculator'],
  }),
];

export const BUSINESS_V = [
  BUSINESS({
    slug: 'price-elasticity-calculator',
    name: 'Price Elasticity of Demand Calculator',
    title: 'Price Elasticity of Demand Calculator: Midpoint Method',
    desc: 'Work out price elasticity of demand from two prices and two quantities with the midpoint method, and see if demand is elastic. Free.',
    lead: 'Enter old and new prices and quantities to see how sensitive demand is to price.',
    about:
      'Price elasticity of demand measures how much the quantity sold changes when the price changes. It is the percentage change in quantity divided by the percentage change in price. The midpoint method measures each change against the average of the old and new values, so the answer is the same whichever way the price moves. If it is below 1 in size, demand is inelastic and a price rise lifts revenue. Above 1, demand is elastic and a rise cuts revenue.',
    steps: ['Enter the old and the new price.', 'Enter the old and the new quantity sold.', 'Read the elasticity and what it means.'],
    faq: [
      [
        'What does an elasticity of minus 0.58 mean?',
        'That a 1 percent price rise cuts the quantity sold by about 0.58 percent. Demand is inelastic, because the quantity falls by less than the price rises.',
      ],
      [
        'Why is the number usually negative?',
        'Because price and quantity normally move in opposite directions. Many texts quote the absolute value, so a size of 0.58 means the same as minus 0.58.',
      ],
      [
        'Why use the midpoint method?',
        'It measures change against the average, so a rise from 10 to 12 and a fall from 12 to 10 give the same answer, which the simple method does not.',
      ],
      [
        'How does elasticity affect revenue?',
        'If demand is inelastic, raising the price raises revenue. If it is elastic, raising the price lowers revenue because the lost sales outweigh the gain per sale.',
      ],
    ],
    fields: [
      f.num('p0', 'Old price ($)', 10, { min: 0, step: 0.5 }),
      f.num('p1', 'New price ($)', 12, { min: 0, step: 0.5 }),
      f.num('q0', 'Old quantity sold', 100, { min: 0, step: 1 }),
      f.num('q1', 'New quantity sold', 90, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [p0, p1, q0, q1] = [num(v.p0), num(v.p1), num(v.q0), num(v.q1)];
      if (![p0, p1, q0, q1].every((x) => x >= 0) || p0 + p1 <= 0 || q0 + q1 <= 0)
        return [msg('error', 'Enter prices and quantities of zero or more, not both zero.')];
      if (p0 === p1) return [msg('error', 'The two prices must be different.')];
      const e = (q1 - q0) / ((q0 + q1) / 2) / ((p1 - p0) / ((p0 + p1) / 2));
      const a = Math.abs(e);
      return [stats(['Price elasticity of demand', r4(e)], ['Demand is', a > 1 ? 'Elastic' : a < 1 ? 'Inelastic' : 'Unit elastic'])];
    },
    checks: [
      { includes: ['Price elasticity of demand: -0.5789', 'Demand is: Inelastic'] },
      { values: { p1: '10' }, includes: ['must be different'] },
      { values: { q1: '40' }, includes: ['Demand is: Elastic'] },
    ],
    related: ['discount-calculator', 'break-even-calculator'],
  }),
  BUSINESS({
    slug: 'average-revenue-per-user-calculator',
    name: 'Average Revenue Per User Calculator',
    title: 'Average Revenue Per User Calculator: ARPU for a Period',
    desc: 'Work out the average revenue per user, or ARPU, by dividing the revenue of a period by the number of active users. Free and instant.',
    lead: 'Enter revenue and the number of users to find the revenue per user.',
    about:
      'Average revenue per user, or ARPU, shows how much income each active user brings in over a period. Divide the revenue for the period by the number of users in the same period. With 120,000 of revenue and 4,000 users, the ARPU is 30. Subscription services, apps and telecom firms track it to judge pricing and upgrades. It is an average, so a few big spenders can hide many users who pay little, and a segment view may tell you more.',
    steps: ['Enter the revenue for the period.', 'Enter the number of active users.', 'Read the ARPU.'],
    faq: [
      [
        'Which users should be counted?',
        'Count the active users or paying accounts for the same period as the revenue, and say which you used so that figures can be compared over time.',
      ],
      [
        'How does ARPU differ from ARPPU?',
        'ARPPU divides by paying users only. ARPU divides by all users, so for a service with free users it is lower than ARPPU.',
      ],
      [
        'Which period should I use?',
        'Use one that matches how you bill, such as a month for subscriptions, and keep it the same when you compare, since a year and a month are not comparable.',
      ],
      [
        'How can I increase ARPU?',
        'Offer higher tiers and add-ons, raise prices where value allows, and move free users to paid plans, while watching that churn does not rise.',
      ],
    ],
    fields: [f.num('r', 'Revenue for the period ($)', 120000, { min: 0, step: 1000 }), f.num('u', 'Number of users', 4000, { min: 1, step: 10 })],
    run: (v) => {
      const [r, u] = [num(v.r), num(v.u)];
      if (!(r >= 0) || !(u >= 1)) return [msg('error', 'Enter revenue of zero or more and at least one user.')];
      return [stats(['Average revenue per user', money(r / u)])];
    },
    checks: [{ includes: ['Average revenue per user: $30.00'] }, { values: { u: '0' }, includes: ['at least one user'] }],
    related: ['customer-acquisition-cost-calculator', 'revenue-per-employee-calculator'],
  }),
  BUSINESS({
    slug: 'monthly-recurring-revenue-calculator',
    name: 'Monthly Recurring Revenue Calculator',
    title: 'Monthly Recurring Revenue Calculator: MRR and ARR',
    desc: 'Work out monthly recurring revenue and annual recurring revenue from the number of subscribers and the average price. Free and instant.',
    lead: 'Enter subscribers and the average monthly price to find the MRR and ARR.',
    about:
      'Monthly recurring revenue, or MRR, is the predictable income a subscription business earns each month. Multiply the number of paying subscribers by the average monthly price. With 200 subscribers at 49 each, the MRR is 9,800. Annual recurring revenue, or ARR, is the MRR times twelve, here 117,600. Investors and owners watch both because they show the size of the business without one-off sales. Count only revenue that repeats, and not set-up fees or single purchases.',
    steps: ['Enter the number of paying subscribers.', 'Enter the average price per month.', 'Read the MRR and the ARR.'],
    faq: [
      [
        'What counts as recurring revenue?',
        'Subscription fees that repeat every period. One-off set-up fees, hardware sales and consulting are left out because they do not repeat on their own.',
      ],
      [
        'How do I treat annual plans?',
        'Divide the yearly price by 12 and count that amount in the monthly price, so that annual and monthly subscribers can be added together fairly.',
      ],
      [
        'How is ARR different from yearly revenue?',
        "ARR is a run rate, today's MRR times 12, and looks forward. Yearly revenue is what was actually received, which depends on when customers joined and left.",
      ],
      [
        'What moves MRR up or down?',
        'New subscribers and upgrades raise it, while cancellations and downgrades lower it, so growth needs new revenue to outpace what is lost.',
      ],
    ],
    fields: [f.num('n', 'Paying subscribers', 200, { min: 0, step: 1 }), f.num('p', 'Average price per month ($)', 49, { min: 0, step: 1 })],
    run: (v) => {
      const [n, p] = [num(v.n), num(v.p)];
      if (!(n >= 0) || !(p >= 0)) return [msg('error', 'Enter figures of zero or more.')];
      return [stats(['Monthly recurring revenue', money(n * p)], ['Annual recurring revenue', money(n * p * 12)])];
    },
    checks: [
      { includes: ['Monthly recurring revenue: $9,800.00', 'Annual recurring revenue: $117,600.00'] },
      { values: { n: '-1' }, includes: ['zero or more'] },
    ],
    related: ['churn-rate-calculator', 'average-revenue-per-user-calculator'],
  }),
  BUSINESS({
    slug: 'sales-growth-rate-calculator',
    name: 'Sales Growth Rate Calculator',
    title: 'Sales Growth Rate Calculator: Change Between Two Periods',
    desc: 'Work out the sales growth rate between two periods as a percentage, with the change in dollars, from earlier and later sales. Free.',
    lead: 'Enter sales for two periods to see the growth rate.',
    about:
      'The sales growth rate shows how much sales have grown or shrunk from one period to the next. Subtract the earlier sales from the later sales and divide by the earlier sales. If sales rose from 80,000 to 92,000, the change is 12,000 and the growth rate is 15 percent. A negative result means sales fell. Compare periods of the same length and the same season, since a December against a November is not a fair test for most shops.',
    steps: ['Enter the sales of the earlier period.', 'Enter the sales of the later period.', 'Read the growth rate and the change.'],
    faq: [
      [
        'How is sales growth calculated?',
        'Later sales minus earlier sales, divided by earlier sales, times 100. A rise from 80,000 to 92,000 is 12,000 divided by 80,000, or 15 percent.',
      ],
      ['Can the rate be negative?', 'Yes. If the later sales are lower the rate is negative, and a fall from 100 to 80 is a decline of 20 percent.'],
      [
        'Which periods should I compare?',
        'Compare like with like, such as the same quarter in two years, so that seasons and holidays do not distort the result.',
      ],
      [
        'How is it different from CAGR?',
        'This is the change between two periods. The compound annual growth rate smooths the change over several years into one steady yearly rate.',
      ],
    ],
    fields: [f.num('a', 'Earlier sales ($)', 80000, { min: 0, step: 1000 }), f.num('b', 'Later sales ($)', 92000, { min: 0, step: 1000 })],
    run: (v) => {
      const [a, b] = [num(v.a), num(v.b)];
      if (!(a > 0) || !(b >= 0)) return [msg('error', 'Enter earlier sales above zero and later sales of zero or more.')];
      return [stats(['Sales growth rate', `${r4(((b - a) / a) * 100)}%`], ['Change in sales', money(b - a)])];
    },
    checks: [
      { includes: ['Sales growth rate: 15%', 'Change in sales: $12,000.00'] },
      { values: { a: '100', b: '80' }, includes: ['Sales growth rate: -20%'] },
      { values: { a: '0' }, includes: ['above zero'] },
    ],
    related: ['cagr-calculator', 'percentage-difference-tool'],
  }),
];

export const TIME_W = [
  TIME({
    slug: 'days-to-hours-converter',
    name: 'Days to Hours Converter',
    title: 'Days to Hours Converter: Hours, Minutes and Seconds',
    desc: 'Convert a number of days into hours, minutes and seconds, using 24 hours to a day, with decimal days accepted. Free and instant.',
    lead: 'Enter a number of days to see it in hours, minutes and seconds.',
    about:
      'A day has 24 hours, each of 60 minutes, each of 60 seconds. So a number of days becomes hours when multiplied by 24, minutes when multiplied by 1,440 and seconds when multiplied by 86,400. Two and a half days is 60 hours, 3,600 minutes or 216,000 seconds. The tool accepts decimal days and gives all three results at once, which suits timers, schedules, shipping windows and service level targets. It treats every day as exactly 24 hours.',
    steps: ['Enter the number of days.', 'Read the hours, minutes and seconds.', 'Copy the figure you need.'],
    faq: [
      [
        'How many hours are in a day?',
        'Twenty-four. A week is therefore 168 hours, and a 365 day year is 8,760 hours, which is a figure used in uptime and energy calculations.',
      ],
      ['Can I enter part of a day?', 'Yes. Half a day is 12 hours, and a quarter of a day is 6 hours, so decimals work as you would expect.'],
      [
        'Does it consider daylight saving time?',
        'No. Every day counts as exactly 24 hours, though on the day clocks change a calendar day can be 23 or 25 hours long.',
      ],
      [
        'How do I go from hours back to days?',
        'Divide the hours by 24, or use the hours to days converter, which also shows the whole days and the hours left over.',
      ],
    ],
    fields: [f.num('d', 'Days', 2.5, { min: 0, step: 0.5 })],
    run: (v) => {
      const d = num(v.d);
      if (!(d >= 0)) return [msg('error', 'Enter days of zero or more.')];
      return [stats(['Hours', r4(d * 24)], ['Minutes', r4(d * 1440)], ['Seconds', r4(d * 86400)])];
    },
    checks: [{ includes: ['Hours: 60', 'Minutes: 3600', 'Seconds: 216000'] }, { values: { d: '-1' }, includes: ['zero or more'] }],
    related: ['hours-to-days-converter', 'seconds-to-time'],
  }),
];
