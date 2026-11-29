import { z } from 'zod';
import { numberField, selectField } from '../lib/calc-utils';
import { D, ZERO, toD, type Dec } from '../lib/decimal';
import { fmtCurrency, fmtFixed, fmtNumber } from '../lib/format';
import { defineCalculator, mixed, type Spec } from '../lib/spec';
import { sci, varied } from '../lib/spec-helpers';
import type { CalculatorConfig } from '../lib/types';

/**
 * Catalog batch 26 (math, statistics, physics, conversion, everyday life, other): textbook formulas with no rate tables
 * and no jurisdiction rules. Math pages (permutations, combinations, Fibonacci numbers, Pascal triangle rows, kite,
 * annulus and circular segment areas, arithmetic and geometric sequences, divisors, vector length), statistics pages
 * (bingo draw odds, dice totals, the birthday problem), electrical and physics pages (kW to kVA, UPS sizing, kVA to
 * amps, AWG wire sizes, DC wire gauge, RMS voltage, gravitational potential, angular acceleration, resistor colour
 * bands), conversions (Roman numerals, 24-hour time, Wh to mAh, kW to kWh), lighting energy cost, dimensional
 * weight and TV viewing distance. Exact decimal arithmetic. Tier 3, so none is live until the cohort gate opens.
 */

const num = (name: string, label: string, def: number, min: number, max: number) => ({
  name,
  label,
  type: 'number' as const,
  default: def,
  min,
  max,
  validator: numberField({ min, max }),
});
const whole = (name: string, label: string, def: number, min: number, max: number) => ({
  name,
  label,
  type: 'number' as const,
  default: def,
  min,
  max,
  validator: numberField({ min, max, integer: true }),
});
const sciNum = (name: string, label: string, def: number, min: number, max: number) => ({
  name,
  label,
  type: 'number' as const,
  default: def,
  min,
  max,
  validator: numberField({ min, max, scientific: true }),
});
const sel = (name: string, label: string, def: string, options: [string, string][]) => ({
  name,
  label,
  type: 'select' as const,
  default: def,
  unitOptions: options.map(([value, text]) => ({ value, label: text })),
  validator: selectField(options.map(([value]) => value) as [string, ...string[]]),
});
const out = (name: string, label: string, highlight = false) => ({ name, label, format: 'text' as const, ...(highlight ? { highlight: true } : {}) });
const pct = (x: Dec, dp = 2): string => `${fmtFixed(x.mul(100), dp)}%`;
const PI = D.acos(-1);
const say = (keys: string[], message: string): Record<string, string> => Object.fromEntries(keys.map((k) => [k, message]));
const big = (b: bigint): string => b.toLocaleString('en-US');
const bi = (x: unknown): bigint => BigInt(toD(x).toFixed(0));
const bigFact = (k: bigint): bigint => {
  let f = 1n;
  for (let j = 2n; j <= k; j++) f *= j;
  return f;
};
/** Binomial coefficient by the multiplicative rule; every partial product is itself a binomial, so each division is exact. */
const choose = (a: bigint, b: bigint): bigint => {
  let r = 1n;
  for (let j = 1n; j <= b; j++) r = (r * (a - b + j)) / j;
  return r;
};

// ---- Roman numerals
const ONES = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const TENS = ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'];
const HUNDREDS = ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'];
const romanParts = (n: number): string[] =>
  ['M'.repeat(Math.floor(n / 1000)), HUNDREDS[Math.floor(n / 100) % 10], TENS[Math.floor(n / 10) % 10], ONES[n % 10]].filter((p) => p !== '');
const ROMAN_VALUE: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
const ROMAN_SHAPE = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

// ---- Resistor colour bands
const COLOURS: [string, string][] = [
  ['0', 'Black'],
  ['1', 'Brown'],
  ['2', 'Red'],
  ['3', 'Orange'],
  ['4', 'Yellow'],
  ['5', 'Green'],
  ['6', 'Blue'],
  ['7', 'Violet'],
  ['8', 'Grey'],
  ['9', 'White'],
];
const ohmText = (x: Dec): string =>
  x.gte(1000000) ? `${fmtNumber(x.div(1000000), 3)} MΩ` : x.gte(1000) ? `${fmtNumber(x.div(1000), 3)} kΩ` : `${fmtNumber(x, 3)} Ω`;

// ---- AWG
const awgDiameterMm = (n: Dec): Dec => D('0.127').mul(D(92).pow(D(36).minus(n).div(39)));
const awgAreaMm2 = (n: Dec): Dec => PI.div(4).mul(awgDiameterMm(n).pow(2));
const AWG_SIZES: [string, number][] = [
  ['18', 18],
  ['16', 16],
  ['14', 14],
  ['12', 12],
  ['10', 10],
  ['8', 8],
  ['6', 6],
  ['4', 4],
  ['2', 2],
  ['1', 1],
  ['1/0', 0],
  ['2/0', -1],
  ['3/0', -2],
  ['4/0', -3],
];
const COPPER_RHO = D('0.01724'); // ohm mm2 per metre, annealed copper at 20 C

export const SPECS: Spec[] = [
  // ---------------------------------------------------------------- math
  {
    slug: 'permutations-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Counting',
    title: 'Permutations Calculator: nPr With or Without Repeats',
    h1: 'Permutations Calculator',
    metaDescription:
      'Count ordered arrangements of r items taken from n, with or without repeats, next to the unordered selections and the digits in the answer.',
    about:
      'A permutation counts the ways to line up r items chosen from n when the order of the line matters, so ABC and CBA are different arrangements. Pick whether an item may be used twice, enter n and r, and the page gives the arrangement count as an exact integer rather than a rounded power of ten. It also shows how many unordered groups of the same size exist, which is the figure you divide by to see how much the ordering inflates the count.',
    inputs: [
      whole('n', 'Items to choose from (n)', 12, 1, 100),
      whole('r', 'Items in each arrangement (r)', 5, 0, 100),
      sel('rep', 'Can an item repeat?', 'no', [
        ['no', 'No, each item once'],
        ['yes', 'Yes, items may repeat'],
      ]),
    ],
    outputs: [
      out('perm', 'Ordered arrangements', true),
      out('comb', 'Unordered selections of the same size'),
      out('rfact', 'Orderings of one group (r!)'),
      out('digits', 'Digits in the answer'),
    ],
    calculate: (i) => {
      const keys = ['perm', 'comb', 'rfact', 'digits'];
      const n = bi(i.n);
      const r = bi(i.r);
      const rep = String(i.rep) === 'yes';
      if (!rep && r > n) return say(keys, 'r cannot be more than n when items are used once');
      const perm = rep ? n ** r : choose(n, r) * bigFact(r);
      const comb = rep ? choose(n + r - 1n, r) : choose(n, r);
      return { perm: big(perm), comb: big(comb), rfact: big(bigFact(r)), digits: String(perm.toString().length) };
    },
    formulaDescription:
      'Without repeats, nPr = n! ÷ (n − r)!. With repeats allowed, the count is n^r. Unordered groups: C(n, r), or C(n + r − 1, r) when repeats are allowed.',
    formulaLatex: '{}_nP_r = \\dfrac{n!}{(n-r)!}',
    workedExample:
      'Seating 5 people in a row from a pool of 12 gives 12 × 11 × 10 × 9 × 8 = 95,040 arrangements. Each group of 5 can be ordered in 5! = 120 ways, so there are 95,040 ÷ 120 = 792 distinct groups.',
    faq: [
      {
        question: 'When do I use a permutation rather than a combination?',
        answer: 'Use a permutation when the order matters, such as a podium or a code, and a combination when only membership matters, such as a committee.',
      },
      {
        question: 'What does allowing repeats change?',
        answer: 'Every position can take any of the n items, so the count is n multiplied by itself r times. A four-digit PIN is 10 to the power 4.',
      },
      {
        question: 'Why is 0! equal to 1?',
        answer: 'There is exactly one way to arrange nothing, and defining it so makes the formulas work at r = 0 and r = n.',
      },
    ],
    scenarios: varied(
      'permutations-calculator',
      14,
      [
        { name: 'n', lo: 8, hi: 60, step: 1 },
        { name: 'r', lo: 2, hi: 7, step: 1 },
      ],
      [{ name: 'rep', options: ['no', 'yes'] }],
      (v) => `${v.r} of ${v.n} repeat ${v.rep}`,
    ),
    introOutputs: ['perm'],
    relatedSlugs: ['combinations-calculator', 'factorial-calculator', 'probability-calculator'],
    checks: [
      { inputs: {}, expect: { perm: '95,040', comb: '792', rfact: '120', digits: '5' } },
      { inputs: { n: 10, r: 3, rep: 'yes' }, expect: { perm: '1,000', comb: '220', rfact: '6', digits: '4' } },
      { inputs: { n: 52, r: 5 }, expect: { perm: '311,875,200', comb: '2,598,960', rfact: '120', digits: '9' } },
      { inputs: { n: 30, r: 30 }, expect: { perm: '265,252,859,812,191,058,636,308,480,000,000', comb: '1', digits: '33' } },
      { inputs: { n: 4, r: 6 }, expect: { perm: 'r cannot be more than n when items are used once' } },
    ],
  },
  {
    slug: 'combinations-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Counting',
    title: 'Combinations Calculator: nCr Selections and Odds',
    h1: 'Combinations Calculator',
    metaDescription:
      'Count the ways to choose r items from n when order is ignored, with the one-in-N odds of a single pick and the ordered count for comparison.',
    about:
      'A combination is a selection where only membership counts, like the six balls of a lottery draw or a hand of cards. The count grows fast, which is why lottery odds are so long. Enter the size of the pool and the number you pick. The page returns the exact number of possible selections, expresses the chance that one random pick matches as one in that many, and gives the larger figure you would get if the order of the picks also mattered.',
    inputs: [whole('n', 'Pool size (n)', 49, 1, 200), whole('r', 'Picks (r)', 6, 0, 200)],
    outputs: [
      out('comb', 'Possible selections', true),
      out('odds', 'Chance that one random pick matches'),
      out('ordered', 'Ordered sequences of the same size'),
    ],
    calculate: (i) => {
      const keys = ['comb', 'odds', 'ordered'];
      const n = bi(i.n);
      const r = bi(i.r);
      if (r > n) return say(keys, 'Picks cannot be more than the pool size');
      const c = choose(n, r);
      return { comb: big(c), odds: `1 in ${big(c)}`, ordered: big(c * bigFact(r)) };
    },
    formulaDescription: 'C(n, r) = n! ÷ (r! × (n − r)!). Ordered sequences = C(n, r) × r!.',
    formulaLatex: '\\binom{n}{r} = \\dfrac{n!}{r!\\,(n-r)!}',
    workedExample:
      'Choosing 6 numbers from 49 gives 49 × 48 × 47 × 46 × 45 × 44 ÷ 720 = 13,983,816 selections, so a single random ticket matches with odds of 1 in 13,983,816. If the order of the six also counted there would be 10,068,347,520 sequences.',
    faq: [
      {
        question: 'Is choosing r the same as leaving out n − r?',
        answer: 'Yes. Every selection of r items fixes a selection of the n − r left behind, so C(n, r) equals C(n, n − r).',
      },
      {
        question: 'Does this give the chance of winning a prize?',
        answer: 'It gives the chance of matching every number. Lower prizes need counts of partial matches, which this page does not do.',
      },
      {
        question: 'What if a pick may repeat?',
        answer: 'Then the count is C(n + r − 1, r). The permutations page has that option.',
      },
    ],
    scenarios: varied(
      'combinations-calculator',
      14,
      [
        { name: 'n', lo: 20, hi: 90, step: 1 },
        { name: 'r', lo: 2, hi: 9, step: 1 },
      ],
      [],
      (v) => `pick ${v.r} from ${v.n}`,
    ),
    introOutputs: ['odds'],
    relatedSlugs: ['permutations-calculator', 'factorial-calculator', 'binomial-probability-calculator'],
    checks: [
      { inputs: {}, expect: { comb: '13,983,816', odds: '1 in 13,983,816', ordered: '10,068,347,520' } },
      { inputs: { n: 5, r: 2 }, expect: { comb: '10', odds: '1 in 10', ordered: '20' } },
      { inputs: { n: 40, r: 0 }, expect: { comb: '1', odds: '1 in 1', ordered: '1' } },
      { inputs: { n: 60, r: 10 }, expect: { comb: '75,394,027,566', ordered: '273,589,847,231,500,800' } },
      { inputs: { n: 3, r: 5 }, expect: { comb: 'Picks cannot be more than the pool size' } },
    ],
  },
  {
    slug: 'fibonacci-number-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Sequences',
    title: 'Fibonacci Number Calculator: The nth Term and the Golden Ratio',
    h1: 'Fibonacci Number Calculator',
    metaDescription:
      'Find the nth Fibonacci number exactly, with the next term, the running total, the digit count and how close the ratio is to the golden ratio.',
    about:
      'Each Fibonacci number is the sum of the two before it, starting 0, 1, 1, 2, 3, 5. The terms explode quickly: the 300th has 63 digits, far more than a spreadsheet keeps exactly. This page builds the sequence with whole-number arithmetic so every digit is right. Enter the position n. You get that term, the term after it, the total of the first n terms and the ratio of neighbours, which settles toward the golden ratio, about 1.618034.',
    inputs: [whole('n', 'Position n (0 to 300)', 50, 0, 300)],
    outputs: [
      out('fn', 'Fibonacci number F(n)', true),
      out('nxt', 'Next term F(n + 1)'),
      out('ratio', 'Ratio F(n + 1) ÷ F(n)'),
      out('sm', 'Sum of F(1) to F(n)'),
      out('digits', 'Digits in F(n)'),
    ],
    calculate: (i) => {
      const n = Number(toD(i.n).toFixed(0));
      let a = 0n;
      let b = 1n;
      for (let k = 0; k < n; k++) [a, b] = [b, a + b];
      // After the loop a = F(n), b = F(n + 1); one more step gives F(n + 2).
      const f2 = a + b;
      return {
        fn: big(a),
        nxt: big(b),
        ratio: n === 0 ? 'Undefined at n = 0' : fmtFixed(D(b.toString()).div(D(a.toString())), 10),
        sm: big(f2 - 1n),
        digits: String(a.toString().length),
      };
    },
    formulaDescription:
      'F(0) = 0, F(1) = 1, F(n) = F(n − 1) + F(n − 2). The sum F(1) + … + F(n) equals F(n + 2) − 1. The ratio F(n + 1) ÷ F(n) tends to φ = (1 + √5) ÷ 2.',
    formulaLatex: 'F_n = F_{n-1} + F_{n-2}',
    workedExample:
      'F(50) = 12,586,269,025 and F(51) = 20,365,011,074. Their ratio is 1.6180339887, matching the golden ratio to ten places. The first 50 terms add up to F(52) − 1 = 32,951,280,098.',
    faq: [
      {
        question: 'Where does the golden ratio come from?',
        answer: 'If the ratio of neighbours settles to a number x, then x = 1 + 1 ÷ x, whose positive root is (1 + √5) ÷ 2.',
      },
      { question: 'Does the sequence start at 0 or 1?', answer: 'Both conventions are used. This page uses F(0) = 0 and F(1) = 1, so F(2) = 1.' },
      {
        question: 'Why does the page stop at 300?',
        answer: 'Terms beyond that run to more than 60 digits. The limit keeps the result readable while staying exact.',
      },
    ],
    scenarios: varied('fibonacci-number-calculator', 14, [{ name: 'n', lo: 12, hi: 260, step: 1 }], [], (v) => `term ${v.n}`),
    introOutputs: ['digits'],
    relatedSlugs: ['factorial-calculator', 'gcd-lcm-calculator', 'prime-factorization-calculator'],
    checks: [
      { inputs: {}, expect: { fn: '12,586,269,025', nxt: '20,365,011,074', ratio: '1.6180339887', sm: '32,951,280,098', digits: '11' } },
      { inputs: { n: 10 }, expect: { fn: '55', nxt: '89', ratio: '1.6181818182', sm: '143', digits: '2' } },
      { inputs: { n: 0 }, expect: { fn: '0', nxt: '1', ratio: 'Undefined at n = 0', sm: '0', digits: '1' } },
      { inputs: { n: 100 }, expect: { fn: '354,224,848,179,261,915,075', sm: '927,372,692,193,078,999,175', digits: '21' } },
    ],
  },
  {
    slug: 'pascals-triangle-row-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Counting',
    title: 'Pascal Triangle Row Calculator: Binomial Coefficients of Row n',
    h1: 'Pascal Triangle Row Calculator',
    metaDescription: 'List every entry of row n of Pascal triangle, with the row total, the largest entry and the number of entries.',
    about:
      'Row n of Pascal triangle holds the coefficients you get when expanding (a + b) raised to the power n, and the same numbers count the ways to choose k items from n. Each entry is the sum of the two above it. Enter a row number counted from zero. The page prints the whole row, the total, which is always a power of two, and the biggest entry in the middle, so you can read off coefficients without building the triangle line by line.',
    inputs: [whole('n', 'Row number n (0 to 25)', 10, 0, 25)],
    outputs: [out('row', 'Entries of the row', true), out('sm', 'Sum of the row'), out('mx', 'Largest entry'), out('cnt', 'Number of entries')],
    calculate: (i) => {
      const n = bi(i.n);
      const row: bigint[] = [1n];
      for (let k = 0n; k < n; k++) row.push((row[Number(k)] * (n - k)) / (k + 1n));
      const total = row.reduce((a, b) => a + b, 0n);
      const mx = row.reduce((a, b) => (b > a ? b : a), 0n);
      return { row: row.map(big).join(', '), sm: big(total), mx: big(mx), cnt: String(row.length) };
    },
    formulaDescription: 'Entry k of row n is C(n, k) = n! ÷ (k! (n − k)!). Each entry equals the two above it added together, and a row sums to 2^n.',
    formulaLatex: '(a+b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^{k}',
    workedExample:
      'Row 10 is 1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1. It has 11 entries that add to 2^10 = 1,024, and the middle entry 252 is the largest. So (a + b)^10 starts a^10 + 10a^9 b + 45a^8 b^2.',
    faq: [
      { question: 'Is the top of the triangle row 0 or row 1?', answer: 'Row 0 is the single 1 at the top. Row n therefore has n + 1 entries.' },
      {
        question: 'Why does every row add to a power of two?',
        answer: 'Put a = b = 1 in the binomial expansion: the entries are the coefficients, and (1 + 1)^n = 2^n.',
      },
      {
        question: 'How do I read a probability from it?',
        answer: 'For n fair coin flips, entry k divided by 2^n is the chance of exactly k heads.',
      },
    ],
    scenarios: varied('pascals-triangle-row-calculator', 14, [{ name: 'n', lo: 4, hi: 24, step: 1 }], [], (v) => `row ${v.n}`),
    introOutputs: ['mx'],
    relatedSlugs: ['combinations-calculator', 'binomial-probability-calculator', 'factorial-calculator'],
    checks: [
      { inputs: {}, expect: { row: '1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1', sm: '1,024', mx: '252', cnt: '11' } },
      { inputs: { n: 0 }, expect: { row: '1', sm: '1', mx: '1', cnt: '1' } },
      { inputs: { n: 6 }, expect: { row: '1, 6, 15, 20, 15, 6, 1', sm: '64', mx: '20', cnt: '7' } },
      { inputs: { n: 25 }, expect: { sm: '33,554,432', mx: '5,200,300', cnt: '26' } },
    ],
  },
  {
    slug: 'kite-area-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Plane shapes',
    title: 'Kite Area Calculator: Diagonals, Side Lengths and Perimeter',
    h1: 'Kite Area Calculator',
    metaDescription: 'Find the area of a kite from its two diagonals, then the lengths of its two side pairs and the perimeter from where the diagonals cross.',
    about:
      'A kite has two pairs of equal sides that meet at the ends of a long axis, and its diagonals cross at right angles. That makes the area simple: half the product of the diagonals. The sides need one more fact, namely where along the main diagonal the cross diagonal meets it. Enter both diagonals and the distance from the nearer end of the main diagonal to the crossing, and the page returns the area, both side lengths and the perimeter.',
    inputs: [
      num('d1', 'Main diagonal (cm)', 10, 0.1, 100000),
      num('d2', 'Cross diagonal (cm)', 6, 0.1, 100000),
      num('p', 'Crossing distance from the near end of the main diagonal (cm)', 3, 0.05, 100000),
    ],
    outputs: [out('area', 'Area (cm2)', true), out('short', 'Each short side (cm)'), out('long', 'Each long side (cm)'), out('perim', 'Perimeter (cm)')],
    calculate: (i) => {
      const d1 = toD(i.d1);
      const d2 = toD(i.d2);
      const p = toD(i.p);
      if (p.gte(d1)) return say(['area', 'short', 'long', 'perim'], 'The crossing distance must be shorter than the main diagonal');
      const half = d2.div(2);
      const sh = half.pow(2).plus(p.pow(2)).sqrt();
      const lg = half.pow(2).plus(d1.minus(p).pow(2)).sqrt();
      return { area: fmtFixed(d1.mul(d2).div(2), 2), short: fmtFixed(sh, 2), long: fmtFixed(lg, 2), perim: fmtFixed(sh.plus(lg).mul(2), 2) };
    },
    formulaDescription:
      'Area = d1 × d2 ÷ 2. With the cross diagonal meeting the main one at distance p from the near end, short side = √((d2 ÷ 2)² + p²), long side = √((d2 ÷ 2)² + (d1 − p)²), perimeter = 2 × (short + long).',
    formulaLatex: 'A = \\dfrac{d_1\\,d_2}{2}',
    workedExample:
      'Diagonals of 10 and 6 cm give an area of 10 × 6 ÷ 2 = 30 cm2. If the crossing is 3 cm from the near end, the short side is √(3² + 3²) = 4.24 cm and the long side is √(3² + 7²) = 7.62 cm, so the perimeter is 2 × 11.86 = 23.72 cm.',
    faq: [
      {
        question: 'Why is the area half the product of the diagonals?',
        answer:
          'The diagonals meet at right angles, so the kite splits into two triangles on the main diagonal, each with that diagonal as base and half the cross diagonal as height.',
      },
      {
        question: 'Is a rhombus a kite?',
        answer: 'Yes, a special one with four equal sides. Set the crossing distance to half the main diagonal and the two side lengths come out equal.',
      },
      {
        question: 'Which diagonal is the main one?',
        answer: 'The main diagonal is the axis of symmetry. The cross diagonal is cut in half by it.',
      },
    ],
    scenarios: varied(
      'kite-area-calculator',
      8,
      [
        { name: 'd1', lo: 23, hi: 190, step: 1 },
        { name: 'd2', lo: 17, hi: 140, step: 1 },
        { name: 'p', lo: 6, hi: 21, step: 1 },
      ],
      [],
      (v) => `diagonals ${v.d1} and ${v.d2}, crossing ${v.p}`,
    ),
    introOutputs: ['area'],
    relatedSlugs: ['rhombus-area-perimeter-calculator', 'trapezoid-area-perimeter-calculator', 'parallelogram-area-perimeter-calculator'],
    checks: [
      { inputs: {}, expect: { area: '30.00', short: '4.24', long: '7.62', perim: '23.72' } },
      { inputs: { d1: 20, d2: 12, p: 5 }, expect: { area: '120.00', short: '7.81', long: '16.16', perim: '47.93' } },
      { inputs: { d1: 8, d2: 8, p: 4 }, expect: { area: '32.00', short: '5.66', long: '5.66', perim: '22.63' } },
      { inputs: { d1: 6, d2: 5, p: 6 }, expect: { area: 'The crossing distance must be shorter than the main diagonal' } },
    ],
  },
  {
    slug: 'annulus-area-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Plane shapes',
    title: 'Annulus Area Calculator: Area of a Ring Between Two Circles',
    h1: 'Annulus Area Calculator',
    metaDescription: 'Calculate the area of a flat ring from its outer and inner radius, with the ring width and both circumferences.',
    about:
      'An annulus is the flat region between two circles that share a centre, like a washer, a running track or the cross-section of a pipe wall. Its area is the big disc minus the hole. Enter the outer radius and the inner radius in the same unit. The page gives the area of the ring, how wide the ring is, and the length around the outside and around the inside, which is handy for gaskets, edging and pipe lagging.',
    inputs: [num('R', 'Outer radius (cm)', 13.5, 0.01, 100000), num('r', 'Inner radius (cm)', 8, 0, 100000)],
    outputs: [
      out('area', 'Ring area (cm2)', true),
      out('width', 'Ring width (cm)'),
      out('outer', 'Outer circumference (cm)'),
      out('inner', 'Inner circumference (cm)'),
    ],
    calculate: (i) => {
      const R = toD(i.R);
      const r = toD(i.r);
      if (r.gte(R)) return say(['area', 'width', 'outer', 'inner'], 'The inner radius must be smaller than the outer radius');
      return {
        area: fmtFixed(PI.mul(R.pow(2).minus(r.pow(2))), 2),
        width: fmtNumber(R.minus(r), 2),
        outer: fmtFixed(PI.mul(R).mul(2), 2),
        inner: fmtFixed(PI.mul(r).mul(2), 2),
      };
    },
    formulaDescription: 'Area = π × (R² − r²) = π × (R − r) × (R + r). Width = R − r. Circumferences are 2πR and 2πr.',
    formulaLatex: 'A = \\pi\\,(R^{2} - r^{2})',
    workedExample:
      'A ring with outer radius 10 and inner radius 6 has area π × (100 − 36) = 201.06, a width of 4 and circumferences of 62.83 and 37.70. The ring covers 64 percent of the outer disc.',
    faq: [
      {
        question: 'Can I enter diameters instead?',
        answer: 'Halve each diameter first. The formula uses radii, and the area scales with the square, so a mix-up gives a figure four times too large.',
      },
      {
        question: 'What if the inner radius is zero?',
        answer: 'The hole disappears and the ring becomes a plain disc with area πR².',
      },
      {
        question: 'Is there a shortcut using the mean radius?',
        answer: 'Yes. The area equals the ring width times the circumference at the mean radius, 2π × (R + r) ÷ 2.',
      },
    ],
    scenarios: varied(
      'annulus-area-calculator',
      14,
      [
        { name: 'R', lo: 6, hi: 40, step: 0.5 },
        { name: 'r', lo: 1, hi: 5, step: 0.5 },
      ],
      [],
      (v) => `ring ${v.R} out ${v.r} in`,
    ),
    introOutputs: ['area'],
    relatedSlugs: ['circle-area-circumference-calculator', 'sector-area-arc-length-calculator', 'ellipse-area-perimeter-calculator'],
    checks: [
      { inputs: {}, expect: { area: '371.49', width: '5.5', outer: '84.82', inner: '50.27' } },
      { inputs: { R: 10, r: 6 }, expect: { area: '201.06', width: '4', outer: '62.83', inner: '37.70' } },
      { inputs: { R: 5, r: 0 }, expect: { area: '78.54', width: '5', outer: '31.42', inner: '0.00' } },
      { inputs: { R: 4, r: 4 }, expect: { area: 'The inner radius must be smaller than the outer radius' } },
    ],
  },
  {
    slug: 'circular-segment-area-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Plane shapes',
    title: 'Circular Segment Area Calculator from Radius and Chord',
    h1: 'Circular Segment Area Calculator',
    metaDescription: 'Find the area, arc length, central angle and height of a circle segment cut off by a chord, from the radius and the chord length.',
    about:
      'A circular segment is the cap left when a straight chord slices across a circle, like the surface of liquid in a part-full round tank or a window with an arched top. The chord and radius fix the angle at the centre, and from the angle follow the curved edge, the area and the height of the cap. Enter the radius and the chord. A chord equal to the diameter gives a half circle.',
    inputs: [num('r', 'Circle radius (cm)', 10, 0.01, 100000), num('c', 'Chord length (cm)', 12, 0.01, 200000)],
    outputs: [out('area', 'Segment area (cm2)', true), out('deg', 'Central angle (degrees)'), out('arc', 'Arc length (cm)'), out('h', 'Segment height (cm)')],
    calculate: (i) => {
      const r = toD(i.r);
      const c = toD(i.c);
      if (c.gt(r.mul(2))) return say(['area', 'deg', 'arc', 'h'], 'The chord cannot be longer than the diameter');
      const theta = D(2).mul(c.div(r.mul(2)).asin());
      return {
        area: fmtFixed(
          r
            .pow(2)
            .div(2)
            .mul(theta.minus(D.sin(theta))),
          2,
        ),
        deg: fmtFixed(theta.mul(180).div(PI), 2),
        arc: fmtFixed(r.mul(theta), 2),
        h: fmtFixed(r.minus(r.pow(2).minus(c.pow(2).div(4)).sqrt()), 2),
      };
    },
    formulaDescription: 'Central angle θ = 2 × arcsin(c ÷ 2r) in radians. Area = r² ÷ 2 × (θ − sin θ). Arc = r × θ. Height = r − √(r² − c² ÷ 4).',
    formulaLatex: 'A = \\dfrac{r^{2}}{2}\\,(\\theta - \\sin\\theta)',
    workedExample:
      'A chord of 12 in a circle of radius 10 gives θ = 2 × arcsin(0.6) = 1.2870 rad, or 73.74 degrees. The area is 50 × (1.2870 − 0.96) = 16.35, the arc is 12.87 and the cap is 10 − 8 = 2.00 high.',
    faq: [
      {
        question: 'How is a segment different from a sector?',
        answer:
          'A sector reaches the centre with two radii. A segment is bounded by one chord and the arc above it, so it is the sector minus the triangle under the chord.',
      },
      {
        question: 'What if I know the height instead of the chord?',
        answer: 'Use c = 2 × √(2rh − h²), then enter that chord here.',
      },
      {
        question: 'Does it handle a cap bigger than half the circle?',
        answer: 'This page returns the smaller cap. For the larger one subtract the result from the area of the full circle.',
      },
    ],
    scenarios: varied(
      'circular-segment-area-calculator',
      8,
      [
        { name: 'r', lo: 31, hi: 260, step: 1 },
        { name: 'c', lo: 12, hi: 61, step: 1 },
      ],
      [],
      (v) => `cap on a ${v.c} chord of a ${v.r} circle`,
    ),
    introOutputs: ['area'],
    relatedSlugs: ['sector-area-arc-length-calculator', 'circle-area-circumference-calculator', 'annulus-area-calculator'],
    checks: [
      { inputs: {}, expect: { area: '16.35', deg: '73.74', arc: '12.87', h: '2.00' } },
      { inputs: { r: 5, c: 5 }, expect: { area: '2.26', deg: '60.00', arc: '5.24', h: '0.67' } },
      { inputs: { r: 4, c: 8 }, expect: { area: '25.13', deg: '180.00', arc: '12.57', h: '4.00' } },
      { inputs: { r: 7.5, c: 9.3 }, expect: { area: '10.25', deg: '76.63', arc: '10.03', h: '1.62' } },
      { inputs: { r: 3, c: 7 }, expect: { area: 'The chord cannot be longer than the diameter' } },
    ],
  },
  {
    slug: 'arithmetic-sequence-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Sequences',
    title: 'Arithmetic Sequence Calculator: nth Term and Sum',
    h1: 'Arithmetic Sequence Calculator',
    metaDescription: 'Find the nth term, the sum of the first n terms and the average of an arithmetic sequence from its first term and common difference.',
    about:
      'In an arithmetic sequence every term is the previous one plus the same step, such as 7, 11.5, 16 and so on. Knowing the first term and the step is enough to jump to any position without listing what comes before. Enter the first term, the common difference, which may be negative, and how many terms you want. The page returns the last term, the total of all the terms, their average and the first few terms for a quick look.',
    inputs: [num('a1', 'First term', 7, -1000000, 1000000), num('d', 'Common difference', 4.5, -100000, 100000), whole('n', 'Number of terms', 40, 1, 100000)],
    outputs: [
      out('nth', 'Last term (the nth term)', true),
      out('sum', 'Sum of the terms'),
      out('mean', 'Average of the terms'),
      out('first', 'First six terms'),
    ],
    calculate: (i) => {
      const a1 = toD(i.a1);
      const d = toD(i.d);
      const n = toD(i.n);
      const an = a1.plus(n.minus(1).mul(d));
      const sum = n.mul(a1.mul(2).plus(n.minus(1).mul(d))).div(2);
      const shown = Math.min(Number(n.toFixed(0)), 6);
      const first = Array.from({ length: shown }, (_, k) => fmtNumber(a1.plus(D(k).mul(d)), 4)).join(', ');
      return { nth: fmtNumber(an, 4), sum: fmtNumber(sum, 4), mean: fmtNumber(sum.div(n), 4), first };
    },
    formulaDescription: 'nth term = a1 + (n − 1) × d. Sum = n ÷ 2 × (2 a1 + (n − 1) d), which is n times the average of the first and last terms.',
    formulaLatex: 'S_n = \\dfrac{n}{2}\\,\\bigl(2a_1 + (n-1)d\\bigr)',
    workedExample:
      'Starting at 7 and adding 4.5 each time, the 40th term is 7 + 39 × 4.5 = 182.5. The sum is 40 ÷ 2 × (14 + 175.5) = 3,790 and the average of the terms is 94.75, halfway between 7 and 182.5.',
    faq: [
      {
        question: 'How do I find the difference from two terms?',
        answer: 'Subtract the earlier term from the later one and divide by the number of steps between them.',
      },
      {
        question: 'Can the difference be negative?',
        answer: 'Yes. A negative step makes the sequence fall, so the last term is smaller than the first.',
      },
      {
        question: 'Why is the sum the count times the average?',
        answer: 'Pair the first term with the last, the second with the second last and so on. Every pair adds to the same figure.',
      },
    ],
    scenarios: varied(
      'arithmetic-sequence-calculator',
      14,
      [
        { name: 'a1', lo: -60, hi: 90, step: 0.5 },
        { name: 'd', lo: -9, hi: 12, step: 0.25 },
        { name: 'n', lo: 5, hi: 120, step: 1 },
      ],
      [],
      (v) => `start ${v.a1} step ${v.d} x${v.n}`,
    ),
    introOutputs: ['sum'],
    relatedSlugs: ['geometric-sequence-calculator', 'mean-median-mode-calculator', 'fibonacci-number-calculator'],
    checks: [
      { inputs: {}, expect: { nth: '182.5', sum: '3,790', mean: '94.75', first: '7, 11.5, 16, 20.5, 25, 29.5' } },
      { inputs: { a1: 100, d: -7.25, n: 4 }, expect: { nth: '78.25', sum: '356.5', mean: '89.125', first: '100, 92.75, 85.5, 78.25' } },
      { inputs: { a1: 3, d: 0, n: 1 }, expect: { nth: '3', sum: '3', mean: '3', first: '3' } },
      { inputs: { a1: -12.5, d: 2.75, n: 25 }, expect: { nth: '53.5', sum: '512.5', mean: '20.5', first: '-12.5, -9.75, -7, -4.25, -1.5, 1.25' } },
    ],
  },
  {
    slug: 'geometric-sequence-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Sequences',
    title: 'Geometric Sequence Calculator: nth Term, Sum and Infinite Sum',
    h1: 'Geometric Sequence Calculator',
    metaDescription:
      'Find the nth term and the sum of a geometric sequence from the first term and common ratio, plus the infinite sum when the ratio is below 1.',
    about:
      'A geometric sequence multiplies by the same ratio at every step, so it doubles, halves or flips sign in a regular pattern. Compound growth, bouncing balls and repeating decimals all follow it. Enter the first term, the ratio and the number of terms. The page gives the last term, the total, and the sum of the endless series when the ratio is between minus one and one, where the terms shrink fast enough for the total to settle on a limit.',
    inputs: [num('a1', 'First term', 3, -1000000, 1000000), num('r', 'Common ratio', 1.5, -10, 10), whole('n', 'Number of terms', 12, 1, 20)],
    outputs: [
      out('nth', 'Last term (the nth term)', true),
      out('sum', 'Sum of the terms'),
      out('inf', 'Sum of the infinite series'),
      out('first', 'First six terms'),
    ],
    calculate: (i) => {
      const a1 = toD(i.a1);
      const r = toD(i.r);
      const n = Number(toD(i.n).toFixed(0));
      const an = a1.mul(r.pow(n - 1));
      const sum = r.eq(1) ? a1.mul(n) : a1.mul(D(1).minus(r.pow(n))).div(D(1).minus(r));
      const first = Array.from({ length: Math.min(n, 6) }, (_, k) => fmtNumber(a1.mul(r.pow(k)), 4)).join(', ');
      return {
        nth: fmtNumber(an, 4),
        sum: fmtNumber(sum, 4),
        inf: r.abs().lt(1) ? fmtNumber(a1.div(D(1).minus(r)), 4) : 'Does not converge',
        first,
      };
    },
    formulaDescription: 'nth term = a1 × r^(n − 1). Sum = a1 × (1 − r^n) ÷ (1 − r), or n × a1 when r = 1. The infinite sum is a1 ÷ (1 − r) for |r| below 1.',
    formulaLatex: 'S_n = a_1\\,\\dfrac{1 - r^{n}}{1 - r}',
    workedExample:
      'Starting at 3 with ratio 1.5, the 12th term is 3 × 1.5^11 = 259.4927. The twelve terms add to 3 × (1 − 129.7463) ÷ (1 − 1.5) = 772.478. Because the ratio is above 1, the infinite series does not converge.',
    faq: [
      {
        question: 'When does the infinite series have a sum?',
        answer: 'Only when the ratio lies strictly between −1 and 1. Then the terms shrink to zero and the total approaches a1 ÷ (1 − r).',
      },
      {
        question: 'What does a negative ratio do?',
        answer: 'The terms alternate in sign, growing in size if the ratio is below −1 and shrinking if it lies between −1 and 0.',
      },
      {
        question: 'Why is the number of terms limited to 20?',
        answer: 'Large ratios multiply out to numbers with dozens of digits. The limit keeps every digit exact in the result.',
      },
    ],
    scenarios: varied(
      'geometric-sequence-calculator',
      14,
      [
        { name: 'a1', lo: 1, hi: 90, step: 1 },
        { name: 'r', lo: 0.4, hi: 3.2, step: 0.1 },
        { name: 'n', lo: 5, hi: 16, step: 1 },
      ],
      [],
      (v) => `${v.a1} times ${v.r} for ${v.n}`,
    ),
    introOutputs: ['nth'],
    relatedSlugs: ['arithmetic-sequence-calculator', 'geometric-mean-calculator', 'fibonacci-number-calculator'],
    checks: [
      { inputs: {}, expect: { nth: '259.4927', sum: '772.478', inf: 'Does not converge', first: '3, 4.5, 6.75, 10.125, 15.1875, 22.7813' } },
      { inputs: { a1: 64, r: 0.5, n: 10 }, expect: { nth: '0.125', sum: '127.875', inf: '128', first: '64, 32, 16, 8, 4, 2' } },
      { inputs: { a1: 5, r: 1, n: 7 }, expect: { nth: '5', sum: '35', inf: 'Does not converge' } },
      { inputs: { a1: 2, r: -3, n: 9 }, expect: { nth: '13,122', sum: '9,842', first: '2, -6, 18, -54, 162, -486' } },
      { inputs: { a1: 1000, r: -0.8, n: 15 }, expect: { nth: '43.9805', sum: '575.1024', inf: '555.5556' } },
    ],
  },
  {
    slug: 'number-of-divisors-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number theory',
    title: 'Number of Divisors Calculator: Divisor List, Count and Sum',
    h1: 'Number of Divisors Calculator',
    metaDescription: 'List the divisors of a whole number, count them, add them up and see whether the number is perfect, abundant or deficient.',
    about:
      'The divisors of a whole number are every smaller number that divides it with no remainder, plus the number itself. Counting them and adding them tells you a lot: numbers with many divisors make good calendars and good packaging sizes, and comparing the sum of the proper divisors with the number sorts it into perfect, abundant or deficient. Enter a whole number up to one billion. The page factors it exactly, lists the divisors in order and gives the count, the sum and the class.',
    inputs: [whole('n', 'Whole number', 360, 1, 1000000000)],
    outputs: [
      out('count', 'Number of divisors', true),
      out('sum', 'Sum of all divisors'),
      out('list', 'Divisors in order'),
      out('kind', 'Perfect, abundant or deficient'),
    ],
    calculate: (i) => {
      const n = bi(i.n);
      const f: [bigint, bigint][] = [];
      let m = n;
      for (let p = 2n; p * p <= m; p++) {
        let e = 0n;
        while (m % p === 0n) {
          m /= p;
          e++;
        }
        if (e > 0n) f.push([p, e]);
      }
      if (m > 1n) f.push([m, 1n]);
      let tau = 1n;
      let sigma = 1n;
      let ds: bigint[] = [1n];
      for (const [p, e] of f) {
        tau *= e + 1n;
        sigma *= (p ** (e + 1n) - 1n) / (p - 1n);
        const next: bigint[] = [];
        for (const d of ds) for (let k = 0n; k <= e; k++) next.push(d * p ** k);
        ds = next;
      }
      ds.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      const proper = sigma - n;
      const kind = proper === n ? 'Perfect' : proper > n ? 'Abundant' : 'Deficient';
      const shown = ds.slice(0, 40).map(big).join(', ');
      return {
        count: big(tau),
        sum: big(sigma),
        list: ds.length > 40 ? `${shown} and ${ds.length - 40} more` : shown,
        kind: `${kind} (proper divisors sum to ${big(proper)})`,
      };
    },
    formulaDescription:
      'Write n as a product of prime powers p^e. The count of divisors is the product of (e + 1) and their sum is the product of (p^(e + 1) − 1) ÷ (p − 1). A number is perfect, abundant or deficient as its proper divisors add to exactly, more than or less than n.',
    formulaLatex: '\\tau(n) = \\prod (e_i + 1)',
    workedExample:
      '360 = 2^3 × 3^2 × 5, so it has (3 + 1)(2 + 1)(1 + 1) = 24 divisors that add to 15 × 13 × 6 = 1,170. The proper divisors total 1,170 − 360 = 810, which exceeds 360, so 360 is abundant.',
    faq: [
      { question: 'What is a perfect number?', answer: 'One that equals the sum of its proper divisors. 6 and 28 are the first two, 496 the third.' },
      {
        question: 'Why list only 40 divisors?',
        answer: 'Numbers near a billion can have well over a thousand. The count and sum are still exact for every divisor.',
      },
      {
        question: 'How can a prime be recognised from this page?',
        answer: 'A prime has exactly two divisors, 1 and itself, so the count reads 2 and the sum is the prime plus one.',
      },
    ],
    scenarios: varied('number-of-divisors-calculator', 14, [{ name: 'n', lo: 150, hi: 880000, step: 1 }], [], (v) => `divisors of ${v.n}`),
    introOutputs: ['count'],
    relatedSlugs: ['prime-factorization-calculator', 'gcd-lcm-calculator', 'factorial-calculator'],
    checks: [
      {
        inputs: {},
        expect: {
          count: '24',
          sum: '1,170',
          list: '1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 60, 72, 90, 120, 180, 360',
          kind: 'Abundant (proper divisors sum to 810)',
        },
      },
      { inputs: { n: 28 }, expect: { count: '6', sum: '56', list: '1, 2, 4, 7, 14, 28', kind: 'Perfect (proper divisors sum to 28)' } },
      { inputs: { n: 97 }, expect: { count: '2', sum: '98', list: '1, 97', kind: 'Deficient (proper divisors sum to 1)' } },
      { inputs: { n: 1 }, expect: { count: '1', sum: '1', list: '1', kind: 'Deficient (proper divisors sum to 0)' } },
      { inputs: { n: 1000000000 }, expect: { count: '100', sum: '2,497,558,338', kind: 'Abundant (proper divisors sum to 1,497,558,338)' } },
      { inputs: { n: 735134400 }, expect: { count: '1,344', sum: '3,809,756,160', kind: 'Abundant (proper divisors sum to 3,074,621,760)' } },
    ],
  },
  {
    slug: 'vector-magnitude-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Vectors',
    title: 'Vector Magnitude Calculator: Length, Unit Vector and Direction Angles',
    h1: 'Vector Magnitude Calculator',
    metaDescription: 'Find the length of a 3D vector from its components, with the unit vector, the angle to each axis and the sum of squares.',
    about:
      'The magnitude of a vector is its length, found by applying Pythagoras in three dimensions. Dividing each component by that length gives the unit vector, a pointer of length one that keeps the direction. Enter the x, y and z components, using zero for a flat two-dimensional vector. The page returns the length, the unit vector and the angle the vector makes with each of the three coordinate axes, which are the direction angles used in mechanics and graphics.',
    inputs: [num('x', 'x component', 2, -1000000, 1000000), num('y', 'y component', -3, -1000000, 1000000), num('z', 'z component', 6, -1000000, 1000000)],
    outputs: [out('mag', 'Magnitude', true), out('unit', 'Unit vector'), out('ang', 'Angles to the x, y and z axes'), out('sq', 'Sum of squares')],
    calculate: (i) => {
      const x = toD(i.x);
      const y = toD(i.y);
      const z = toD(i.z);
      const sq = x.pow(2).plus(y.pow(2)).plus(z.pow(2));
      if (sq.isZero()) return say(['mag', 'unit', 'ang', 'sq'], 'The zero vector has no direction');
      const m = sq.sqrt();
      const deg = (c: Dec): string => `${fmtFixed(D.acos(c.div(m)).mul(180).div(PI), 2)}°`;
      const u = (c: Dec): string => fmtFixed(c.div(m), 4);
      return { mag: fmtNumber(m, 4), unit: `(${u(x)}, ${u(y)}, ${u(z)})`, ang: `${deg(x)}, ${deg(y)}, ${deg(z)}`, sq: fmtNumber(sq, 4) };
    },
    formulaDescription: '|v| = √(x² + y² + z²). Unit vector = (x, y, z) ÷ |v|. The angle to the x axis is arccos(x ÷ |v|), and likewise for y and z.',
    formulaLatex: '|\\vec v| = \\sqrt{x^{2}+y^{2}+z^{2}}',
    workedExample:
      'The vector (2, −3, 6) has squares 4 + 9 + 36 = 49, so its length is 7. The unit vector is (0.2857, −0.4286, 0.8571), and the angles to the axes are 73.40, 115.38 and 31.00 degrees.',
    faq: [
      {
        question: 'How do I use it for two dimensions?',
        answer: 'Leave z at zero. The angle to the z axis then reads 90 degrees, which is correct for a vector lying flat.',
      },
      {
        question: 'Why can the three angles not be chosen freely?',
        answer: 'The squared cosines of the direction angles always add to 1, so two of them determine the third up to sign.',
      },
      { question: 'Is a unit vector always length 1?', answer: 'Yes, by construction. It records direction only, which makes it useful for projections.' },
    ],
    scenarios: varied(
      'vector-magnitude-calculator',
      8,
      [
        { name: 'x', lo: -190, hi: 190, step: 1 },
        { name: 'y', lo: -190, hi: 190, step: 1 },
        { name: 'z', lo: -190, hi: 190, step: 1 },
      ],
      [],
      (v) => `x ${v.x} y ${v.y} z ${v.z}`,
    ),
    introOutputs: ['mag'],
    relatedSlugs: ['dot-product-calculator', 'pythagorean-theorem-calculator', 'right-triangle-calculator'],
    checks: [
      { inputs: {}, expect: { mag: '7', unit: '(0.2857, -0.4286, 0.8571)', ang: '73.40°, 115.38°, 31.00°', sq: '49' } },
      { inputs: { x: 3, y: 4, z: 0 }, expect: { mag: '5', unit: '(0.6000, 0.8000, 0.0000)', ang: '53.13°, 36.87°, 90.00°', sq: '25' } },
      { inputs: { x: 1, y: 1, z: 1 }, expect: { mag: '1.7321', unit: '(0.5774, 0.5774, 0.5774)', ang: '54.74°, 54.74°, 54.74°', sq: '3' } },
      { inputs: { x: -5, y: 12, z: 84 }, expect: { mag: '85', unit: '(-0.0588, 0.1412, 0.9882)', ang: '93.37°, 81.88°, 8.80°', sq: '7,225' } },
      { inputs: { x: 0, y: 0, z: 0 }, expect: { mag: 'The zero vector has no direction' } },
    ],
  },

  // ---------------------------------------------------------------- statistics
  {
    slug: 'bingo-draw-odds-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Games of chance',
    title: 'Bingo Draw Odds Calculator: Chance Your Numbers Have Been Called',
    h1: 'Bingo Draw Odds Calculator',
    metaDescription:
      'Work out the chance that all of the numbers you need have been called after a set number of balls, and the expected number of draws to get them.',
    about:
      'Bingo balls are drawn without replacement from a fixed pool, so the chance that every number on a line has appeared grows as the draw goes on, but never as fast as people expect. Enter the size of the ball pool, how many balls have been called and how many specific numbers you are waiting for. The page gives the chance that all of them are out, the chance for any single one, and the expected number of draws before the last of your numbers appears.',
    inputs: [whole('N', 'Balls in the pool', 75, 5, 200), whole('k', 'Balls called so far', 30, 0, 200), whole('m', 'Numbers you need', 5, 1, 200)],
    outputs: [
      out('p', 'Chance all your numbers are called', true),
      out('single', 'Chance one given number is called'),
      out('exp', 'Expected draws until all are called'),
      out('expc', 'Expected count of your numbers called'),
    ],
    calculate: (i) => {
      const keys = ['p', 'single', 'exp', 'expc'];
      const N = toD(i.N);
      const k = toD(i.k);
      const m = toD(i.m);
      if (k.gt(N)) return say(keys, 'Balls called cannot be more than the pool');
      if (m.gt(N)) return say(keys, 'You cannot need more numbers than the pool holds');
      let p = D(1);
      if (m.gt(k)) p = ZERO;
      else for (let j = 0; D(j).lt(m); j++) p = p.mul(k.minus(j)).div(N.minus(j));
      return {
        p: pct(p, 4),
        single: pct(k.div(N)),
        exp: fmtFixed(m.mul(N.plus(1)).div(m.plus(1)), 2),
        expc: fmtFixed(m.mul(k).div(N), 2),
      };
    },
    formulaDescription:
      'Chance all m numbers are among the first k of N balls = (k ÷ N) × ((k − 1) ÷ (N − 1)) × … for m factors. Expected draws until all m appear = m × (N + 1) ÷ (m + 1).',
    formulaLatex: 'P = \\dfrac{\\binom{N-m}{k-m}}{\\binom{N}{k}}',
    workedExample:
      'In a 75-ball game with 30 balls called, the chance that all 5 numbers of a line are out is (30 × 29 × 28 × 27 × 26) ÷ (75 × 74 × 73 × 72 × 71) = 0.83 percent. A single number has been called with probability 30 ÷ 75 = 40 percent. On average the fifth number arrives at draw 5 × 76 ÷ 6 = 63.33.',
    faq: [
      {
        question: 'Does the order of the draw matter?',
        answer: 'No. Only which balls are in the first k counts, so every set of k balls is equally likely.',
      },
      {
        question: 'Why are odds worse than the single-number chance suggests?',
        answer: 'You need several independent-looking events together. Multiplying forty percent for each number gives a much smaller figure.',
      },
      {
        question: 'Can I use it for a card with a full house?',
        answer: 'Yes. Set the numbers needed to the count on the card, such as 24 for a 75-ball card with a free centre.',
      },
    ],
    scenarios: varied(
      'bingo-draw-odds-calculator',
      14,
      [
        { name: 'N', lo: 60, hi: 90, step: 5 },
        { name: 'k', lo: 10, hi: 58, step: 1 },
        { name: 'm', lo: 3, hi: 8, step: 1 },
      ],
      [],
      (v) => `${v.m} needed after ${v.k} of ${v.N}`,
    ),
    introOutputs: ['p'],
    relatedSlugs: ['combinations-calculator', 'probability-calculator', 'dice-roller'],
    checks: [
      { inputs: {}, expect: { p: '0.8257%', single: '40.00%', exp: '63.33', expc: '2.00' } },
      { inputs: { N: 90, k: 75, m: 15 }, expect: { p: '4.9787%', single: '83.33%', exp: '85.31', expc: '12.50' } },
      { inputs: { N: 75, k: 75, m: 24 }, expect: { p: '100.0000%', single: '100.00%', exp: '72.96', expc: '24.00' } },
      { inputs: { N: 75, k: 4, m: 5 }, expect: { p: '0.0000%', single: '5.33%', exp: '63.33', expc: '0.27' } },
      { inputs: { N: 50, k: 20, m: 3 }, expect: { p: '5.8163%', single: '40.00%', exp: '38.25', expc: '1.20' } },
      { inputs: { N: 40, k: 50, m: 3 }, expect: { p: 'Balls called cannot be more than the pool' } },
    ],
  },
  {
    slug: 'dice-sum-probability-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Games of chance',
    title: 'Dice Sum Probability Calculator: Odds of a Total on Several Dice',
    h1: 'Dice Sum Probability Calculator',
    metaDescription: 'Find the exact number of ways to roll a chosen total with several dice, the probability of that total and of at least that total.',
    about:
      'With one die every face is equally likely, but with two or more the totals bunch around the middle, since there are many more ways to make seven than to make twelve. This page counts the ways exactly. Enter how many dice you roll, how many faces each has and the total you are after. It returns the number of combinations that make the total, the number of equally likely outcomes, the chance of that exact total and the chance of reaching it or beating it.',
    inputs: [whole('n', 'Number of dice', 4, 1, 20), whole('s', 'Faces on each die', 6, 2, 30), whole('t', 'Target total', 14, 0, 600)],
    outputs: [
      out('ways', 'Ways to roll the total', true),
      out('total', 'Equally likely outcomes'),
      out('p', 'Chance of exactly that total'),
      out('ge', 'Chance of that total or higher'),
      out('mean', 'Average total'),
    ],
    calculate: (i) => {
      const n = Number(toD(i.n).toFixed(0));
      const s = Number(toD(i.s).toFixed(0));
      const t = Number(toD(i.t).toFixed(0));
      let ways: bigint[] = [1n];
      for (let d = 0; d < n; d++) {
        const next: bigint[] = Array.from({ length: ways.length + s }, () => 0n);
        ways.forEach((c, tot) => {
          for (let f = 1; f <= s; f++) next[tot + f] += c;
        });
        ways = next;
      }
      const total = BigInt(s) ** BigInt(n);
      const hit = t < ways.length ? ways[t] : 0n;
      const atLeast = ways.slice(t).reduce((a, b) => a + b, 0n);
      return {
        ways: big(hit),
        total: big(total),
        p: pct(D(hit.toString()).div(D(total.toString())), 4),
        ge: pct(D(atLeast.toString()).div(D(total.toString())), 4),
        mean: fmtNumber(
          D(n)
            .mul(s + 1)
            .div(2),
          2,
        ),
      };
    },
    formulaDescription:
      'The number of ways to reach a total is found by adding one die at a time: ways(total, d dice) = the sum of ways(total − face, d − 1 dice) over every face. Probability = ways ÷ faces^dice. The average total is dice × (faces + 1) ÷ 2.',
    formulaLatex: 'P(T = t) = \\dfrac{W(t)}{s^{\\,n}}',
    workedExample:
      'Four six-sided dice have 6^4 = 1,296 equally likely outcomes. Exactly 146 of them add to 14, so the chance is 146 ÷ 1,296 = 11.27 percent. Totals of 14 or more occur 55.63 percent of the time, and the average total is 14.',
    faq: [
      {
        question: 'Why is seven the most common total on two dice?',
        answer: 'Six of the 36 outcomes make seven, more than any other total, because every face on the first die has exactly one partner on the second.',
      },
      {
        question: 'Does the chance of the highest total equal the lowest?',
        answer: 'Yes. The distribution is symmetric about the average, so all ones is exactly as likely as all maximum faces.',
      },
      {
        question: 'What if the target is impossible?',
        answer: 'A total below the number of dice or above the maximum has no ways, so the chance of exactly that total reads 0 percent.',
      },
    ],
    scenarios: varied(
      'dice-sum-probability-calculator',
      14,
      [
        { name: 'n', lo: 2, hi: 9, step: 1 },
        { name: 's', lo: 4, hi: 20, step: 1 },
        { name: 't', lo: 5, hi: 40, step: 1 },
      ],
      [],
      (v) => `${v.n}d${v.s} reach ${v.t}`,
    ),
    introOutputs: ['p'],
    relatedSlugs: ['dice-roller', 'combinations-calculator', 'probability-calculator'],
    checks: [
      { inputs: {}, expect: { ways: '146', total: '1,296', p: '11.2654%', ge: '55.6327%', mean: '14' } },
      { inputs: { n: 2, s: 6, t: 7 }, expect: { ways: '6', total: '36', p: '16.6667%', ge: '58.3333%', mean: '7' } },
      { inputs: { n: 3, s: 6, t: 3 }, expect: { ways: '1', total: '216', p: '0.4630%', ge: '100.0000%', mean: '10.5' } },
      { inputs: { n: 3, s: 20, t: 70 }, expect: { ways: '0', total: '8,000', p: '0.0000%', ge: '0.0000%', mean: '31.5' } },
      { inputs: { n: 10, s: 6, t: 35 }, expect: { ways: '4,395,456', total: '60,466,176', p: '7.2693%', ge: '53.6346%', mean: '35' } },
      { inputs: { n: 5, s: 8, t: 20 }, expect: { ways: '2,226', total: '32,768', p: '6.7932%', ge: '71.5637%', mean: '22.5' } },
    ],
  },
  {
    slug: 'birthday-problem-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Probability puzzles',
    title: 'Birthday Problem Calculator: Chance of a Shared Birthday',
    h1: 'Birthday Problem Calculator',
    metaDescription:
      'Calculate the probability that two people in a group share a birthday, the expected number of matching pairs and the group size for 50 and 99 percent.',
    about:
      'Most people guess that you need a very large crowd before two of them share a birthday, yet the odds pass fifty-fifty with only 23. The reason is that a group has many pairs, and any of them can match. Enter the group size and, if you like, a different number of equally likely days, such as a class with dates drawn from a smaller set. The page returns the chance of at least one match, the expected number of matching pairs and the group sizes that reach 50 and 99 percent.',
    inputs: [whole('n', 'People in the group', 23, 2, 1000), whole('d', 'Equally likely days in a year', 365, 2, 1000)],
    outputs: [
      out('p', 'Chance of at least one shared day', true),
      out('pairs', 'Expected number of matching pairs'),
      out('half', 'Smallest group with a 50 percent chance'),
      out('ninety', 'Smallest group with a 99 percent chance'),
    ],
    calculate: (i) => {
      const n = Number(toD(i.n).toFixed(0));
      const d = Number(toD(i.d).toFixed(0));
      const days = D(d);
      // Probability that k people all have different days, built up one person at a time.
      const noMatch = (k: number): Dec => {
        let q = D(1);
        for (let j = 0; j < k && q.gt(0); j++) q = q.mul(days.minus(j)).div(days);
        return q;
      };
      const reach = (target: Dec): number => {
        let q = D(1);
        for (let k = 1; k <= d + 1; k++) {
          q = q.mul(D(Math.max(d - (k - 1), 0))).div(days);
          if (D(1).minus(q).gte(target)) return k;
        }
        return d + 1;
      };
      return {
        p: pct(D(1).minus(noMatch(n)), 4),
        pairs: fmtFixed(
          D(n)
            .mul(n - 1)
            .div(2)
            .div(days),
          2,
        ),
        half: String(reach(D('0.5'))),
        ninety: String(reach(D('0.99'))),
      };
    },
    formulaDescription:
      'P(no shared day) = (d ÷ d) × ((d − 1) ÷ d) × … × ((d − n + 1) ÷ d). P(at least one) = 1 minus that. Expected matching pairs = n(n − 1) ÷ (2d).',
    formulaLatex: 'P = 1 - \\prod_{j=0}^{n-1}\\dfrac{d-j}{d}',
    workedExample:
      'With 23 people and 365 days, the chance that all differ is 0.4927, so the chance of a match is 50.73 percent. The 253 pairs each match with probability 1 ÷ 365, an expected 0.69 pairs. The smallest group above 99 percent has 57 people.',
    faq: [
      {
        question: 'Does it allow for leap days or uneven birth rates?',
        answer: 'No. It assumes every day is equally likely, which slightly understates the true chance because real birthdays cluster.',
      },
      {
        question: 'Why is the answer so surprising?',
        answer: 'People compare one other person with themselves. A group of 23 contains 253 distinct pairs, and any of those could match.',
      },
      {
        question: 'What if the group is larger than the number of days?',
        answer: 'A match is then certain, by the pigeonhole principle, and the chance reads 100 percent.',
      },
    ],
    scenarios: varied(
      'birthday-problem-calculator',
      14,
      [
        { name: 'n', lo: 12, hi: 70, step: 1 },
        { name: 'd', lo: 200, hi: 400, step: 5 },
      ],
      [],
      (v) => `${v.n} people over ${v.d} days`,
    ),
    introOutputs: ['p'],
    relatedSlugs: ['probability-calculator', 'combinations-calculator', 'binomial-probability-calculator'],
    checks: [
      { inputs: {}, expect: { p: '50.7297%', pairs: '0.69', half: '23', ninety: '57' } },
      { inputs: { n: 50 }, expect: { p: '97.0374%', pairs: '3.36', half: '23', ninety: '57' } },
      { inputs: { n: 10 }, expect: { p: '11.6948%', pairs: '0.12' } },
      { inputs: { n: 30, d: 100 }, expect: { p: '99.2209%', pairs: '4.35', half: '13', ninety: '30' } },
      { inputs: { n: 366 }, expect: { p: '100.0000%', pairs: '183.00' } },
      { inputs: { n: 5, d: 12 }, expect: { p: '61.8056%', pairs: '0.83', half: '5', ninety: '10' } },
    ],
  },

  // ---------------------------------------------------------------- physics and electrical
  {
    slug: 'kw-to-kva-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electrical sizing',
    title: 'kW to kVA Calculator with Power Factor and Reserve Margin',
    h1: 'kW to kVA Calculator',
    metaDescription:
      'Convert real power in kW to apparent power in kVA using the power factor, with the reactive kVAr and a generator or transformer rating with spare capacity.',
    about:
      'Kilowatts measure the power a load turns into useful work, while kilovolt-amperes measure what the supply must deliver, and the two differ by the power factor. A motor drawing 75 kW at a power factor of 0.85 loads a generator with more than 75 kVA. Enter the real power, the power factor and the spare capacity you want to leave. The page returns the apparent power, the reactive part and a rating that includes the margin, which is the size you would look for on a data plate.',
    inputs: [num('kw', 'Real power (kW)', 75, 0.01, 1000000), num('pf', 'Power factor', 0.85, 0.1, 1), num('res', 'Spare capacity (%)', 20, 0, 100)],
    outputs: [out('kva', 'Apparent power (kVA)', true), out('kvar', 'Reactive power (kVAr)'), out('sized', 'Rating with spare capacity (kVA)')],
    calculate: (i) => {
      const kw = toD(i.kw);
      const kva = kw.div(toD(i.pf));
      return {
        kva: fmtFixed(kva, 2),
        kvar: fmtFixed(kva.pow(2).minus(kw.pow(2)).sqrt(), 2),
        sized: fmtFixed(kva.mul(D(1).plus(toD(i.res).div(100))), 2),
      };
    },
    formulaDescription: 'kVA = kW ÷ power factor. Reactive power kVAr = √(kVA² − kW²). Rating with margin = kVA × (1 + spare capacity ÷ 100).',
    formulaLatex: 'S = \\dfrac{P}{\\cos\\varphi}',
    workedExample:
      '75 kW at a power factor of 0.85 is 75 ÷ 0.85 = 88.24 kVA. The reactive part is √(88.24² − 75²) = 46.48 kVAr. With 20 percent spare capacity the supply should be rated about 105.88 kVA.',
    faq: [
      {
        question: 'Why is kVA bigger than kW?',
        answer:
          'Reactive current flows to and fro without doing work yet still loads cables and windings, so the supply must carry more than the real power alone.',
      },
      {
        question: 'What power factor should I use?',
        answer: 'Use the figure on the equipment plate or measured at the load. Resistive heaters are near 1, induction motors often 0.8 to 0.9.',
      },
      {
        question: 'Is the margin a standard figure?',
        answer: 'No. Ten to twenty-five percent is common for planning, but follow the supplier guidance for starting currents and future growth.',
      },
    ],
    scenarios: varied(
      'kw-to-kva-calculator',
      14,
      [
        { name: 'kw', lo: 12, hi: 900, step: 1 },
        { name: 'pf', lo: 0.7, hi: 0.98, step: 0.01 },
        { name: 'res', lo: 5, hi: 30, step: 5 },
      ],
      [],
      (v) => `${v.kw} kW at ${v.pf} plus ${v.res}%`,
    ),
    introOutputs: ['kva'],
    relatedSlugs: ['power-factor-calculator', 'watts-to-amps-calculator', 'electrical-power-calculator'],
    checks: [
      { inputs: {}, expect: { kva: '88.24', kvar: '46.48', sized: '105.88' } },
      { inputs: { kw: 30, pf: 0.8, res: 25 }, expect: { kva: '37.50', kvar: '22.50', sized: '46.88' } },
      { inputs: { kw: 10, pf: 1, res: 0 }, expect: { kva: '10.00', kvar: '0.00', sized: '10.00' } },
      { inputs: { kw: 450, pf: 0.92, res: 15 }, expect: { kva: '489.13', kvar: '191.70', sized: '562.50' } },
    ],
  },
  {
    slug: 'ups-sizing-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electrical sizing',
    title: 'UPS Sizing Calculator: VA Rating and Battery Runtime',
    h1: 'UPS Sizing Calculator',
    metaDescription:
      'Size an uninterruptible power supply from the connected load in watts, the UPS power factor and headroom, and estimate runtime from the battery energy.',
    about:
      'A UPS is sold by its VA rating, but the load is measured in watts, and the two are tied together by the power factor of the UPS. Pick one too small and it trips on overload; pick one with no headroom and it cannot grow with your equipment. Enter the total load, the UPS power factor, the headroom you want and the usable battery energy with its conversion efficiency. The page gives the VA and watt rating to look for and a runtime estimate at the present load.',
    inputs: [
      num('w', 'Connected load (W)', 640, 1, 100000),
      num('pf', 'UPS power factor', 0.9, 0.5, 1),
      num('h', 'Headroom (%)', 25, 0, 100),
      num('wh', 'Battery energy (Wh)', 576, 1, 1000000),
      num('eff', 'Inverter efficiency (%)', 85, 50, 100),
    ],
    outputs: [out('va', 'Minimum UPS rating (VA)', true), out('need', 'Minimum power rating (W)'), out('run', 'Estimated runtime (minutes)')],
    calculate: (i) => {
      const w = toD(i.w);
      const need = w.mul(D(1).plus(toD(i.h).div(100)));
      return {
        va: fmtFixed(need.div(toD(i.pf)), 0),
        need: fmtFixed(need, 0),
        run: fmtFixed(toD(i.wh).mul(toD(i.eff)).div(100).div(w).mul(60), 1),
      };
    },
    formulaDescription:
      'Required watts = load × (1 + headroom ÷ 100). Required VA = required watts ÷ UPS power factor. Runtime in minutes = battery Wh × efficiency ÷ load × 60.',
    formulaLatex: 'VA = \\dfrac{W\\,(1+h)}{PF}',
    workedExample:
      'A 640 W load with 25 percent headroom needs 800 W of capacity. At a power factor of 0.9 that is 800 ÷ 0.9 = 889 VA. A 576 Wh battery at 85 percent efficiency runs the load for 576 × 0.85 ÷ 640 × 60 = 45.9 minutes.',
    faq: [
      {
        question: 'Is runtime a guarantee?',
        answer: 'No. Battery capacity falls with age, cold and high discharge rates, so treat the estimate as an upper figure for a new battery.',
      },
      {
        question: 'Should I size on VA or on watts?',
        answer: 'Both must be within the limits on the data plate. The watt rating is often the tighter limit on modern units with a power factor below 1.',
      },
      {
        question: 'What headroom is sensible?',
        answer: 'Twenty to thirty percent leaves room for load growth and surges. A UPS running near its limit also tends to run hot.',
      },
    ],
    scenarios: varied(
      'ups-sizing-calculator',
      14,
      [
        { name: 'w', lo: 90, hi: 1400, step: 10 },
        { name: 'pf', lo: 0.6, hi: 1, step: 0.05 },
        { name: 'h', lo: 10, hi: 40, step: 5 },
        { name: 'wh', lo: 200, hi: 1500, step: 10 },
        { name: 'eff', lo: 75, hi: 92, step: 1 },
      ],
      [],
      (v) => `${v.w} W on ${v.wh} Wh at pf ${v.pf}`,
    ),
    introOutputs: ['va'],
    relatedSlugs: ['battery-life-calculator', 'watts-to-amps-calculator', 'power-factor-calculator'],
    checks: [
      { inputs: {}, expect: { va: '889', need: '800', run: '45.9' } },
      { inputs: { w: 120, pf: 0.6, h: 30, wh: 96, eff: 80 }, expect: { va: '260', need: '156', run: '38.4' } },
      { inputs: { w: 1500, pf: 1, h: 0, wh: 1200, eff: 90 }, expect: { va: '1,500', need: '1,500', run: '43.2' } },
      { inputs: { w: 300, pf: 0.7, h: 20, wh: 432, eff: 85 }, expect: { va: '514', need: '360', run: '73.4' } },
    ],
  },
  {
    slug: 'kva-to-amps-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electrical sizing',
    title: 'kVA to Amps Calculator for Single and Three Phase',
    h1: 'kVA to Amps Calculator',
    metaDescription:
      'Convert apparent power in kVA to line current in amps for single phase or three phase supplies, with the real power in kW at a given power factor.',
    about:
      'Transformers and generators are rated in kVA, but cables and breakers are chosen by current, so you often need to go from one to the other. The conversion depends on the supply: a single phase circuit divides the power by the voltage, while a balanced three phase circuit divides by the line voltage times the square root of three. Enter the kVA rating, the voltage, the type of supply and the power factor of the load. You get the full load current and the real power.',
    inputs: [
      num('kva', 'Apparent power (kVA)', 50, 0.01, 1000000),
      num('v', 'Line voltage (V)', 400, 1, 100000),
      sel('ph', 'Supply type', '3', [
        ['1', 'Single phase'],
        ['3', 'Three phase'],
      ]),
      num('pf', 'Power factor', 0.8, 0.1, 1),
    ],
    outputs: [out('amps', 'Line current (A)', true), out('kw', 'Real power (kW)'), out('perkw', 'Amps per kW')],
    calculate: (i) => {
      const kva = toD(i.kva);
      const v = toD(i.v);
      const amps = String(i.ph) === '1' ? kva.mul(1000).div(v) : kva.mul(1000).div(D(3).sqrt().mul(v));
      const kw = kva.mul(toD(i.pf));
      return { amps: fmtFixed(amps, 2), kw: fmtFixed(kw, 2), perkw: fmtFixed(amps.div(kw), 3) };
    },
    formulaDescription: 'Single phase: I = kVA × 1000 ÷ V. Balanced three phase: I = kVA × 1000 ÷ (√3 × V line to line). Real power kW = kVA × power factor.',
    formulaLatex: 'I = \\dfrac{S\\times 1000}{\\sqrt{3}\\,V_{LL}}',
    workedExample:
      'A 50 kVA three phase supply at 400 V line to line carries 50,000 ÷ (1.732 × 400) = 72.17 A. At a power factor of 0.8 the real power is 40 kW, which is 1.804 A for every kW.',
    faq: [
      {
        question: 'Which voltage goes in for three phase?',
        answer: 'The line to line voltage, such as 400 V on a 230 V per phase system. The line to neutral value would give the wrong current.',
      },
      {
        question: 'Is the answer the cable rating?',
        answer: 'It is the full load current. Cable and breaker choice also depends on installation method, grouping and local wiring rules.',
      },
      {
        question: 'Does the power factor change the current?',
        answer: 'Not in this conversion, because kVA already includes the reactive part. It only sets the real power in kW.',
      },
    ],
    scenarios: varied(
      'kva-to-amps-calculator',
      14,
      [
        { name: 'kva', lo: 5, hi: 800, step: 5 },
        { name: 'v', lo: 120, hi: 690, step: 1 },
        { name: 'pf', lo: 0.7, hi: 1, step: 0.05 },
      ],
      [{ name: 'ph', options: ['1', '3'] }],
      (v) => `${v.kva} kVA ${v.v} V ${v.ph} phase`,
    ),
    introOutputs: ['amps'],
    relatedSlugs: ['kw-to-kva-calculator', 'watts-to-amps-calculator', 'voltage-drop-calculator'],
    checks: [
      { inputs: {}, expect: { amps: '72.17', kw: '40.00', perkw: '1.804' } },
      { inputs: { kva: 10, v: 230, ph: '1', pf: 0.9 }, expect: { amps: '43.48', kw: '9.00', perkw: '4.831' } },
      { inputs: { kva: 150, v: 415, ph: '3', pf: 0.85 }, expect: { amps: '208.68', kw: '127.50', perkw: '1.637' } },
      { inputs: { kva: 2.5, v: 120, ph: '1', pf: 1 }, expect: { amps: '20.83', kw: '2.50', perkw: '8.333' } },
    ],
  },
  {
    slug: 'awg-wire-diameter-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Wire',
    title: 'AWG Wire Diameter Calculator: Gauge, Area and Resistance',
    h1: 'AWG Wire Diameter Calculator',
    metaDescription:
      'Convert an American Wire Gauge number to the wire diameter in mm and inches, the copper cross-section area and the resistance per kilometre.',
    about:
      'American Wire Gauge numbers run backwards: a bigger number means thinner wire. The scale is built so that each step changes the diameter by the same ratio, and 36 steps between 4/0 and 36 AWG span a factor of 92, which lets the diameter be written as a single formula. Enter the gauge number, using 0 for 1/0 and negative numbers for 2/0 to 4/0. The page returns the diameter in millimetres and inches, the area of the copper and its resistance per kilometre at 20 degrees Celsius.',
    inputs: [whole('n', 'AWG number (1/0 = 0, 2/0 = -1, 3/0 = -2, 4/0 = -3)', 12, -3, 40)],
    outputs: [
      out('mm', 'Diameter (mm)', true),
      out('inch', 'Diameter (inches)'),
      out('area', 'Cross-section area (mm2)'),
      out('ohm', 'Copper resistance (ohm per km)'),
    ],
    calculate: (i) => {
      const n = toD(i.n);
      const d = awgDiameterMm(n);
      const area = awgAreaMm2(n);
      return {
        mm: fmtFixed(d, 3),
        inch: fmtFixed(d.div('25.4'), 4),
        area: fmtFixed(area, 4),
        ohm: fmtFixed(COPPER_RHO.mul(1000).div(area), 2),
      };
    },
    formulaDescription:
      'Diameter in mm = 0.127 × 92^((36 − n) ÷ 39). Area = π ÷ 4 × d². Resistance per km = 17.24 ÷ area in mm2 for annealed copper (resistivity 0.01724 ohm mm2 per m).',
    formulaLatex: 'd = 0.127\\cdot 92^{\\,(36-n)/39}\\ \\text{mm}',
    workedExample:
      '12 AWG has a diameter of 0.127 × 92^(24 ÷ 39) = 2.053 mm, or 0.0808 inch. The copper area is π ÷ 4 × 2.0525² = 3.3088 mm2, and a kilometre of it resists 17.24 ÷ 3.3088 = 5.21 ohm.',
    faq: [
      {
        question: 'Why does a bigger gauge number mean a thinner wire?',
        answer: 'The scale counts the drawing steps through dies. Each extra step makes the wire thinner, so fine wire has the high numbers.',
      },
      { question: 'How do I enter 2/0 or 4/0?', answer: 'Use minus one for 2/0, minus two for 3/0 and minus three for 4/0. 1/0 is zero.' },
      {
        question: 'Do three gauge steps double the area?',
        answer: 'Roughly. Every 3 gauge steps change the area by a factor of about 2, and every 10 steps change the diameter by about 3.16 times.',
      },
    ],
    scenarios: varied('awg-wire-diameter-calculator', 14, [{ name: 'n', lo: -3, hi: 40, step: 1 }], [], (v) => `gauge ${v.n}`),
    introOutputs: ['area'],
    relatedSlugs: ['wire-resistance-calculator', 'voltage-drop-calculator', 'ohms-law-calculator'],
    checks: [
      { inputs: {}, expect: { mm: '2.053', inch: '0.0808', area: '3.3088', ohm: '5.21' } },
      { inputs: { n: 10 }, expect: { mm: '2.588', inch: '0.1019', area: '5.2612', ohm: '3.28' } },
      { inputs: { n: 40 }, expect: { mm: '0.080', inch: '0.0031', area: '0.0050', ohm: '3,440.87' } },
      { inputs: { n: 0 }, expect: { mm: '8.251', inch: '0.3249', area: '53.4751', ohm: '0.32' } },
      { inputs: { n: -3 }, expect: { mm: '11.684', inch: '0.4600', area: '107.2193', ohm: '0.16' } },
      { inputs: { n: 18 }, expect: { mm: '1.024', inch: '0.0403', area: '0.8230', ohm: '20.95' } },
    ],
  },
  {
    slug: 'dc-wire-size-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Wire',
    title: 'DC Wire Size Calculator: AWG for a Low-Voltage Run',
    h1: 'DC Wire Size Calculator',
    metaDescription:
      'Find the copper wire size in mm2 and the smallest standard AWG gauge for a 12 V, 24 V or 48 V run from the current, length and allowed voltage drop.',
    about:
      'On a low-voltage circuit such as a camper, a boat or a solar array, a volt lost in the wiring is a large share of the supply, so the wire is picked to hold the drop to a few percent. Enter the load current, the one-way length of the run, the system voltage and the drop you will accept. The page works out the copper area needed for the round trip, names the smallest standard AWG size that is at least that large, and shows the drop you really get with it. This is a voltage-drop check only, not a safety rating.',
    inputs: [
      num('i', 'Current (A)', 20, 0.1, 500),
      num('l', 'One-way length (m)', 6, 0.1, 500),
      num('v', 'System voltage (V)', 12, 1, 1000),
      num('drop', 'Allowed voltage drop (%)', 3, 0.1, 20),
    ],
    outputs: [
      out('area', 'Minimum copper area (mm2)', true),
      out('awg', 'Smallest standard AWG size'),
      out('awgarea', 'Area of that size (mm2)'),
      out('dropv', 'Actual voltage drop (V)'),
      out('droppct', 'Actual drop as a share of supply'),
    ],
    calculate: (i) => {
      const cur = toD(i.i);
      const len = toD(i.l);
      const v = toD(i.v);
      const need = D(2)
        .mul(len)
        .mul(cur)
        .mul(COPPER_RHO)
        .div(v.mul(toD(i.drop)).div(100));
      for (const [name, n] of AWG_SIZES) {
        const a = awgAreaMm2(D(n));
        if (a.gte(need)) {
          const dv = D(2).mul(len).mul(cur).mul(COPPER_RHO).div(a);
          return { area: fmtFixed(need, 2), awg: name, awgarea: fmtFixed(a, 2), dropv: fmtFixed(dv, 2), droppct: pct(dv.div(v)) };
        }
      }
      return say(['area', 'awg', 'awgarea', 'dropv', 'droppct'], `Needs ${fmtFixed(need, 1)} mm2, more than 4/0 AWG: split the run or raise the voltage`);
    },
    formulaDescription:
      'Area (mm2) = 2 × length × current × 0.01724 ÷ allowed voltage drop in volts, the factor 2 covering the outbound and return conductors. The AWG size is the smallest on the list 18 to 1, 1/0 to 4/0 with area at least that large.',
    formulaLatex: 'A = \\dfrac{2\\,L\\,I\\,\\rho}{\\Delta V}',
    workedExample:
      '20 A over 6 m at 12 V with a 3 percent allowance (0.36 V) needs 2 × 6 × 20 × 0.01724 ÷ 0.36 = 11.49 mm2. The next standard size is 6 AWG at 13.30 mm2, which drops 0.31 V, or 2.59 percent.',
    faq: [
      {
        question: 'Is a lower drop always better?',
        answer:
          'It wastes less power but needs thicker, dearer wire. Three percent is a common target for lighting and electronics, ten for motors in short bursts.',
      },
      {
        question: 'Is the wire safe at that current?',
        answer:
          'Not necessarily. Heating limits depend on insulation and installation and are set out in wiring standards. Check them separately from voltage drop.',
      },
      {
        question: 'Why double the length?',
        answer: 'Current flows out through one conductor and back through the other, so the resistance counted is that of twice the one-way distance.',
      },
    ],
    scenarios: varied(
      'dc-wire-size-calculator',
      8,
      [
        { name: 'i', lo: 2, hi: 60, step: 1 },
        { name: 'l', lo: 1, hi: 12, step: 0.5 },
        { name: 'v', lo: 12, hi: 48, step: 12 },
        { name: 'drop', lo: 2, hi: 5, step: 0.5 },
      ],
      [],
      (v) => `${v.i} A, ${v.l} m run, ${v.v} V bus`,
    ),
    introOutputs: ['awg'],
    relatedSlugs: ['voltage-drop-calculator', 'awg-wire-diameter-calculator', 'wire-resistance-calculator'],
    checks: [
      { inputs: {}, expect: { area: '11.49', awg: '6', awgarea: '13.30', dropv: '0.31', droppct: '2.59%' } },
      { inputs: { i: 5, l: 3, v: 24, drop: 5 }, expect: { area: '0.43', awg: '18', awgarea: '0.82', dropv: '0.63', droppct: '2.62%' } },
      { inputs: { i: 200, l: 10, v: 48, drop: 2 }, expect: { area: '71.83', awg: '3/0', awgarea: '85.03', dropv: '0.81', droppct: '1.69%' } },
      { inputs: { i: 30, l: 4.5, v: 12, drop: 2 }, expect: { area: '19.40', awg: '4', awgarea: '21.15', dropv: '0.22', droppct: '1.83%' } },
    ],
  },
  {
    slug: 'rms-voltage-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'AC circuits',
    title: 'RMS Voltage Calculator: Peak, Peak-to-Peak and RMS of a Sine Wave',
    h1: 'RMS Voltage Calculator',
    metaDescription: 'Convert between peak, peak-to-peak and RMS voltage of a sine wave, with the rectified average and the power delivered into a resistor.',
    about:
      'An alternating voltage swings up and down, so quoting one number for it needs care. The RMS value is the steady voltage that would heat a resistor equally, which is why mains is quoted as 230 V even though the peak is about 325 V. Choose which value you know, type it, and add the resistance of the load. The page gives the other forms for a pure sine wave, the average of the rectified waveform and the power the load dissipates.',
    inputs: [
      sel('known', 'The value you know', 'peak', [
        ['peak', 'Peak voltage'],
        ['pp', 'Peak-to-peak voltage'],
        ['rms', 'RMS voltage'],
      ]),
      num('val', 'Voltage (V)', 311, 0.001, 1000000),
      num('r', 'Load resistance (ohm)', 100, 0.001, 10000000),
    ],
    outputs: [
      out('rms', 'RMS voltage (V)', true),
      out('peak', 'Peak voltage (V)'),
      out('pp', 'Peak-to-peak voltage (V)'),
      out('avg', 'Average of the rectified wave (V)'),
      out('power', 'Power in the load (W)'),
    ],
    calculate: (i) => {
      const val = toD(i.val);
      const s2 = D(2).sqrt();
      const kind = String(i.known);
      const peak = kind === 'peak' ? val : kind === 'pp' ? val.div(2) : val.mul(s2);
      const rms = peak.div(s2);
      return {
        rms: fmtFixed(rms, 2),
        peak: fmtFixed(peak, 2),
        pp: fmtFixed(peak.mul(2), 2),
        avg: fmtFixed(peak.mul(2).div(PI), 2),
        power: fmtFixed(peak.pow(2).div(toD(i.r).mul(2)), 2),
      };
    },
    formulaDescription:
      'For a sine wave, Vrms = Vpeak ÷ √2, Vpp = 2 × Vpeak, and the average of the rectified wave is 2 × Vpeak ÷ π. Power in a resistor = Vrms² ÷ R.',
    formulaLatex: 'V_{rms} = \\dfrac{V_{peak}}{\\sqrt{2}}',
    workedExample:
      'A 311 V peak sine wave has an RMS value of 311 ÷ 1.4142 = 219.91 V and spans 622 V peak to peak. Its rectified average is 2 × 311 ÷ π = 197.99 V. Across a 100 ohm resistor it delivers 219.91² ÷ 100 = 483.61 W.',
    faq: [
      {
        question: 'Does this work for square or triangle waves?',
        answer: 'No. The factors here are for a sine wave. Other shapes have different ratios between peak and RMS.',
      },
      {
        question: 'Why use RMS at all?',
        answer: 'It lets alternating and direct supplies be compared by the heat they produce, so 230 V RMS heats a lamp like 230 V DC.',
      },
      {
        question: 'Is a multimeter reading RMS?',
        answer: 'Basic meters read the average and scale it for a sine wave. True RMS meters measure the real value and stay accurate on distorted waves.',
      },
    ],
    scenarios: varied(
      'rms-voltage-calculator',
      14,
      [
        { name: 'val', lo: 5, hi: 400, step: 1 },
        { name: 'r', lo: 4, hi: 250, step: 1 },
      ],
      [{ name: 'known', options: ['peak', 'pp', 'rms'] }],
      (v) => `${v.val} V ${v.known} into ${v.r} ohm`,
    ),
    introOutputs: ['rms'],
    relatedSlugs: ['ohms-law-calculator', 'electrical-power-calculator', 'voltage-divider-calculator'],
    checks: [
      { inputs: {}, expect: { rms: '219.91', peak: '311.00', pp: '622.00', avg: '197.99', power: '483.61' } },
      { inputs: { known: 'rms', val: 230, r: 50 }, expect: { rms: '230.00', peak: '325.27', pp: '650.54', avg: '207.07', power: '1,058.00' } },
      { inputs: { known: 'pp', val: 10, r: 8 }, expect: { rms: '3.54', peak: '5.00', pp: '10.00', avg: '3.18', power: '1.56' } },
      { inputs: { known: 'peak', val: 170, r: 12 }, expect: { rms: '120.21', peak: '170.00', pp: '340.00', avg: '108.23', power: '1,204.17' } },
    ],
  },
  {
    slug: 'gravitational-potential-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Gravitation',
    title: 'Gravitational Potential Calculator: Potential and Energy Near a Planet',
    h1: 'Gravitational Potential Calculator',
    metaDescription: 'Compute the gravitational potential at a distance from a mass, the potential energy of a test mass there and the field strength.',
    about:
      'Gravitational potential is the work per kilogram needed to bring a small mass from infinitely far away to a point near a body. It is negative, because gravity pulls inwards, and it deepens as you get closer. Enter the mass of the attracting body, the distance from its centre and the mass of a test object. Use scientific notation such as 5.972e24 for planets. The page returns the potential in joules per kilogram, the potential energy of the object and the strength of the gravitational field.',
    inputs: [
      sciNum('M', 'Mass of the body (kg)', 5.972e24, 1, 1e45),
      sciNum('r', 'Distance from its centre (m)', 6.371e6, 1, 1e20),
      num('m', 'Test mass (kg)', 1000, 0.000001, 1e15),
    ],
    outputs: [out('V', 'Gravitational potential (J/kg)', true), out('U', 'Potential energy of the test mass (J)'), out('g', 'Field strength (m/s2)')],
    calculate: (i) => {
      const G = D('6.6743e-11');
      const M = toD(i.M);
      const r = toD(i.r);
      const V = G.mul(M).div(r).neg();
      return { V: sci(V, 3), U: sci(V.mul(toD(i.m)), 3), g: fmtFixed(G.mul(M).div(r.pow(2)), 3) };
    },
    formulaDescription: 'Potential V = −G M ÷ r. Potential energy U = m × V. Field strength g = G M ÷ r². Here G = 6.6743 × 10⁻¹¹ N m2 per kg2.',
    formulaLatex: 'V = -\\dfrac{G\\,M}{r}',
    workedExample:
      'At the surface of the Earth, M = 5.972 × 10^24 kg and r = 6.371 × 10^6 m, the potential is −6.6743 × 10⁻¹¹ × 5.972 × 10^24 ÷ 6.371 × 10^6 = −6.256 × 10^7 J/kg. A 1,000 kg object has −6.256 × 10^10 J, and the field strength is 9.820 m/s2.',
    faq: [
      {
        question: 'Why is the potential negative?',
        answer: 'Zero is defined at infinity. A mass nearer the body has given up energy on the way in, so its potential is below zero.',
      },
      {
        question: 'How do I get the energy to climb to a new height?',
        answer: 'Subtract the potential at the start from the potential at the end, then multiply by the mass.',
      },
      {
        question: 'Is the field strength the same as g at the surface?',
        answer: 'Yes, for a non-rotating spherical body. The Earth gives 9.82 m/s2 here; measured values vary a little with latitude and altitude.',
      },
    ],
    scenarios: mixed(
      'gravitational-potential-calculator',
      14,
      (r) => ({ Mm: Math.round(r(11, 99)) / 10, Me: Math.round(r(20, 30)), rm: Math.round(r(11, 99)) / 10, re: Math.round(r(5, 9)), m: Math.round(r(2, 900)) }),
      () => '',
    ).map((s) => ({
      label: `${s.inputs.Mm}e${s.inputs.Me} kg at ${s.inputs.rm}e${s.inputs.re} m`,
      inputs: { M: `${s.inputs.Mm}e${s.inputs.Me}`, r: `${s.inputs.rm}e${s.inputs.re}`, m: s.inputs.m },
    })),
    introOutputs: ['V'],
    relatedSlugs: ['gravitational-force-calculator', 'potential-energy-calculator', 'escape-velocity-calculator'],
    checks: [
      { inputs: {}, expect: { V: '-6.256 × 10^7', U: '-6.256 × 10^10', g: '9.820' } },
      { inputs: { M: '7.342e22', r: '1.7374e6', m: 250 }, expect: { V: '-2.820 × 10^6', U: '-7.051 × 10^8', g: '1.623' } },
      { inputs: { M: '1.989e30', r: '6.957e8', m: 1 }, expect: { V: '-1.908 × 10^11', U: '-1.908 × 10^11', g: '274.281' } },
      { inputs: { M: '6.417e23', r: '3.3895e6', m: 12.5 }, expect: { V: '-1.264 × 10^7', U: '-1.579 × 10^8', g: '3.728' } },
    ],
  },
  {
    slug: 'angular-acceleration-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Rotation',
    title: 'Angular Acceleration Calculator from RPM Change',
    h1: 'Angular Acceleration Calculator',
    metaDescription:
      'Find angular acceleration in rad/s2 from a start and end speed in rpm and the time taken, with revolutions turned and the tangential acceleration at a radius.',
    about:
      'A flywheel spinning up, a fan slowing to a stop and a centrifuge ramping to speed all change their rotation rate, and angular acceleration measures how quickly. Speeds are usually quoted in revolutions per minute, so the page converts to radians per second first. Enter the starting and final speed, the time the change takes and a radius to look at. The result is the angular acceleration, the same rate in rpm per second, the number of turns made during the change and the acceleration of a point at your chosen radius along its path.',
    inputs: [
      num('w0', 'Starting speed (rpm)', 120, 0, 1000000),
      num('w1', 'Final speed (rpm)', 960, 0, 1000000),
      num('t', 'Time taken (s)', 8, 0.001, 1000000),
      num('r', 'Radius of the point (m)', 0.35, 0.001, 1000),
    ],
    outputs: [
      out('alpha', 'Angular acceleration (rad/s2)', true),
      out('rpmps', 'Change in speed (rpm per second)'),
      out('revs', 'Revolutions during the change'),
      out('at', 'Tangential acceleration at that radius (m/s2)'),
    ],
    calculate: (i) => {
      const w0 = toD(i.w0);
      const w1 = toD(i.w1);
      const t = toD(i.t);
      const alpha = w1.minus(w0).mul(2).mul(PI).div(60).div(t);
      return {
        alpha: fmtFixed(alpha, 3),
        rpmps: fmtFixed(w1.minus(w0).div(t), 2),
        revs: fmtFixed(w0.plus(w1).div(2).div(60).mul(t), 2),
        at: fmtFixed(alpha.mul(toD(i.r)), 3),
      };
    },
    formulaDescription: 'α = (ω₁ − ω₀) ÷ t with ω = 2π × rpm ÷ 60. Turns = average rpm ÷ 60 × t. Tangential acceleration = α × r.',
    formulaLatex: '\\alpha = \\dfrac{\\omega_1-\\omega_0}{t}',
    workedExample:
      'Going from 120 to 960 rpm in 8 s is a gain of 840 rpm, which is 840 × 2π ÷ 60 = 87.96 rad/s. Divide by 8 s for α = 10.996 rad/s2, or 105 rpm per second. The shaft turns 540 ÷ 60 × 8 = 72 times, and a point 0.35 m out accelerates at 3.848 m/s2.',
    faq: [
      { question: 'What does a negative result mean?', answer: 'The rotation is slowing. The sign shows the direction of the change relative to the spin.' },
      {
        question: 'Does it assume constant acceleration?',
        answer: 'Yes. The number of turns uses the average speed, which is exact only when the acceleration is steady.',
      },
      {
        question: 'Is tangential acceleration the whole story at the rim?',
        answer: 'No. A point on a spinning wheel also has centripetal acceleration towards the axis. This page gives only the part along the path.',
      },
    ],
    scenarios: varied(
      'angular-acceleration-calculator',
      14,
      [
        { name: 'w0', lo: 0, hi: 900, step: 10 },
        { name: 'w1', lo: 1000, hi: 4000, step: 10 },
        { name: 't', lo: 2, hi: 30, step: 0.5 },
        { name: 'r', lo: 0.05, hi: 1, step: 0.05 },
      ],
      [],
      (v) => `${v.w0} to ${v.w1} rpm in ${v.t} s`,
    ),
    introOutputs: ['alpha'],
    relatedSlugs: ['angular-velocity-calculator', 'centripetal-force-calculator', 'frequency-period-calculator'],
    checks: [
      { inputs: {}, expect: { alpha: '10.996', rpmps: '105.00', revs: '72.00', at: '3.848' } },
      { inputs: { w0: 1500, w1: 0, t: 12, r: 0.1 }, expect: { alpha: '-13.090', rpmps: '-125.00', revs: '150.00', at: '-1.309' } },
      { inputs: { w0: 0, w1: 3000, t: 5, r: 0.04 }, expect: { alpha: '62.832', rpmps: '600.00', revs: '125.00', at: '2.513' } },
      { inputs: { w0: 600, w1: 600, t: 10, r: 2 }, expect: { alpha: '0.000', rpmps: '0.00', revs: '100.00', at: '0.000' } },
    ],
  },
  {
    slug: 'resistor-color-code-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electronics',
    title: 'Resistor Color Code Calculator for 4-Band Resistors',
    h1: 'Resistor Color Code Calculator',
    metaDescription: 'Read the resistance of a 4-band resistor from its colour bands, with the tolerance and the minimum and maximum value the part can have.',
    about:
      'A through-hole resistor carries its value as coloured rings: the first two bands are digits, the third is a power of ten and the fourth is the tolerance. Choose the colour of each band as you see it, starting from the end where the bands are bunched together. The page returns the resistance with the right prefix, the digits and multiplier it was read from, and the lowest and highest value the resistor may have within its tolerance, which is what matters when you design with it.',
    inputs: [
      sel('b1', 'Band 1 (first digit)', '4', COLOURS),
      sel('b2', 'Band 2 (second digit)', '7', COLOURS),
      sel('m', 'Band 3 (multiplier)', '2', [...COLOURS, ['-1', 'Gold (x 0.1)'], ['-2', 'Silver (x 0.01)']]),
      sel('t', 'Band 4 (tolerance)', '5', [
        ['1', 'Brown (1 percent)'],
        ['2', 'Red (2 percent)'],
        ['0.5', 'Green (0.5 percent)'],
        ['5', 'Gold (5 percent)'],
        ['10', 'Silver (10 percent)'],
      ]),
    ],
    outputs: [
      out('ohms', 'Resistance', true),
      out('lo', 'Lowest value within tolerance'),
      out('hi', 'Highest value within tolerance'),
      out('digits', 'Digits and multiplier'),
    ],
    calculate: (i) => {
      const base = toD(i.b1).mul(10).plus(toD(i.b2));
      const mult = toD(i.m);
      const ohms = base.mul(D(10).pow(mult));
      const tol = toD(i.t).div(100);
      return {
        ohms: ohmText(ohms),
        lo: ohmText(ohms.mul(D(1).minus(tol))),
        hi: ohmText(ohms.mul(D(1).plus(tol))),
        digits: `${base.toFixed(0)} × 10^${mult.toFixed(0)}`,
      };
    },
    formulaDescription:
      'Resistance = (10 × first digit + second digit) × 10^(multiplier band). The tolerance gives a range of resistance × (1 − tolerance) to resistance × (1 + tolerance).',
    formulaLatex: 'R = (10 d_1 + d_2)\\times 10^{m}',
    workedExample:
      'Yellow, violet, red, gold reads 4 and 7 for 47, a multiplier of 10^2 for 4,700 ohm, written 4.7 kΩ. A gold band is plus or minus 5 percent, so the part measures between 4.465 kΩ and 4.935 kΩ.',
    faq: [
      {
        question: 'Which end do I read from?',
        answer: 'Start with the band closest to an edge. The tolerance band is usually set apart from the others and is often gold or silver.',
      },
      { question: 'What about 5-band resistors?', answer: 'They add a third digit before the multiplier. This page covers the common four-band type only.' },
      {
        question: 'Why does a 4.7 kΩ resistor measure slightly off?',
        answer: 'Within the tolerance band any value is acceptable, and temperature, a meter in circuit and contact resistance all add small errors.',
      },
    ],
    scenarios: varied(
      'resistor-color-code-calculator',
      14,
      [],
      [
        { name: 'b1', options: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] },
        { name: 'b2', options: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] },
        { name: 'm', options: ['0', '1', '2', '3', '4', '5', '6', '-1'] },
        { name: 't', options: ['1', '2', '5', '10', '0.5'] },
      ],
      (v) => `bands ${v.b1}${v.b2} e${v.m} ${v.t}%`,
    ),
    introOutputs: ['ohms'],
    relatedSlugs: ['ohms-law-calculator', 'led-resistor-calculator', 'resistor-network-calculator'],
    checks: [
      { inputs: {}, expect: { ohms: '4.7 kΩ', lo: '4.465 kΩ', hi: '4.935 kΩ', digits: '47 × 10^2' } },
      { inputs: { b1: '1', b2: '0', m: '3', t: '5' }, expect: { ohms: '10 kΩ', lo: '9.5 kΩ', hi: '10.5 kΩ', digits: '10 × 10^3' } },
      { inputs: { b1: '2', b2: '2', m: '1', t: '10' }, expect: { ohms: '220 Ω', lo: '198 Ω', hi: '242 Ω', digits: '22 × 10^1' } },
      { inputs: { b1: '5', b2: '6', m: '-1', t: '1' }, expect: { ohms: '5.6 Ω', lo: '5.544 Ω', hi: '5.656 Ω', digits: '56 × 10^-1' } },
      { inputs: { b1: '1', b2: '5', m: '6', t: '2' }, expect: { ohms: '15 MΩ', lo: '14.7 MΩ', hi: '15.3 MΩ', digits: '15 × 10^6' } },
      { inputs: { b1: '3', b2: '3', m: '0', t: '0.5' }, expect: { ohms: '33 Ω', lo: '32.835 Ω', hi: '33.165 Ω', digits: '33 × 10^0' } },
    ],
  },

  // ---------------------------------------------------------------- conversion
  {
    slug: 'roman-numeral-converter',
    category: 'conversion',
    tier: 3,
    subCluster: 'Number systems',
    title: 'Roman Numeral Converter: Numbers to Numerals and Back',
    h1: 'Roman Numeral Converter',
    metaDescription: 'Convert a number from 1 to 3999 to a Roman numeral with its place-value breakdown, and read a Roman numeral back as a number.',
    about:
      'Roman numerals write numbers with the letters I, V, X, L, C, D and M, adding the values except where a smaller letter sits in front of a larger one, which means subtract. The standard form uses at most three of a letter in a row and can reach 3,999. Type a number to see its numeral, split by thousands, hundreds, tens and ones. Type a numeral in the second box to read its value; non-standard spellings such as IIII are flagged, since they are not the usual form.',
    inputs: [
      whole('num', 'Number (1 to 3999)', 1994, 1, 3999),
      { name: 'roman', label: 'Roman numeral to read', type: 'text' as const, default: 'MMXXVI', validator: z.string().max(20) },
    ],
    outputs: [out('toRoman', 'Roman numeral for the number', true), out('parts', 'Built from the places'), out('value', 'Number for the numeral')],
    calculate: (i) => {
      const n = Number(toD(i.num).toFixed(0));
      const parts = romanParts(n);
      const text = String(i.roman ?? '')
        .trim()
        .toUpperCase();
      let value: string;
      if (text === '') value = 'Enter a numeral';
      else if (!ROMAN_SHAPE.test(text)) value = 'Not a standard numeral';
      else {
        let total = 0;
        for (let k = 0; k < text.length; k++) {
          const v = ROMAN_VALUE[text[k]];
          total += k + 1 < text.length && ROMAN_VALUE[text[k + 1]] > v ? -v : v;
        }
        value = String(total);
      }
      return { toRoman: parts.join(''), parts: parts.join(' + '), value };
    },
    formulaDescription:
      'Write each decimal place on its own with the symbols I, V, X (ones), X, L, C (tens), C, D, M (hundreds) and M (thousands). A smaller symbol before a larger one is subtracted: IV = 4, IX = 9, XL = 40, XC = 90, CD = 400, CM = 900.',
    formulaLatex: '1994 = 1000 + 900 + 90 + 4',
    workedExample:
      '1,994 splits into 1,000 + 900 + 90 + 4, written M, CM, XC and IV, so the numeral is MCMXCIV. Reading MMXXVI backwards gives 1,000 + 1,000 + 10 + 10 + 5 + 1 = 2,026.',
    faq: [
      {
        question: 'Why does the converter stop at 3,999?',
        answer: 'The standard system has no single letter above M for 1,000, so 4,000 would need four Ms in a row or an overline, which the usual form avoids.',
      },
      { question: 'Is there a Roman zero?', answer: 'No. The system had no symbol for zero, so the converter starts at 1.' },
      {
        question: 'Why is IIII not accepted?',
        answer: 'It appears on some clock faces, but standard numerals write four as IV. The reader here accepts only the standard subtractive form.',
      },
    ],
    scenarios: mixed(
      'roman-numeral-converter',
      14,
      (r) => ({ n: Math.round(r(12, 3990)), k: Math.round(r(12, 3990)) }),
      () => '',
    ).map((s) => {
      const a = Number(s.inputs.n);
      const b = Number(s.inputs.k);
      return { label: `${a} and ${romanParts(b).join('')}`, inputs: { num: a, roman: romanParts(b).join('') } };
    }),
    introOutputs: ['toRoman', 'value'],
    relatedSlugs: ['binary-converter', 'decimal-to-fraction-calculator', 'factorial-calculator'],
    checks: [
      { inputs: {}, expect: { toRoman: 'MCMXCIV', parts: 'M + CM + XC + IV', value: '2026' } },
      { inputs: { num: 3999, roman: 'xlii' }, expect: { toRoman: 'MMMCMXCIX', parts: 'MMM + CM + XC + IX', value: '42' } },
      { inputs: { num: 4, roman: 'IIII' }, expect: { toRoman: 'IV', parts: 'IV', value: 'Not a standard numeral' } },
      { inputs: { num: 1888, roman: 'MCMXC' }, expect: { toRoman: 'MDCCCLXXXVIII', parts: 'M + DCCC + LXXX + VIII', value: '1990' } },
      { inputs: { num: 1, roman: '  ' }, expect: { toRoman: 'I', value: 'Enter a numeral' } },
    ],
  },
  {
    slug: 'military-time-converter',
    category: 'conversion',
    tier: 3,
    subCluster: 'Time',
    title: 'Military Time Converter: 12-Hour Clock to 24-Hour Time',
    h1: 'Military Time Converter',
    metaDescription:
      'Convert a 12-hour clock time with AM or PM to 24-hour military time, in colon and four-digit form, with minutes since and until midnight.',
    about:
      'The 24-hour clock, called military time in the United States, numbers the hours from 00 to 23 so that no AM or PM is needed. The rule has two special cases that trip people up: 12 AM is hour 00 at the start of the day, and 12 PM is hour 12 at noon. Enter the hour, the minutes and the period. The page gives the time with a colon, the four-digit form used on orders and logs, and how many minutes have passed since midnight and how many remain until the next one.',
    inputs: [
      whole('h', 'Hour on the clock (1 to 12)', 8, 1, 12),
      whole('m', 'Minutes (0 to 59)', 45, 0, 59),
      sel('per', 'AM or PM', 'PM', [
        ['AM', 'AM'],
        ['PM', 'PM'],
      ]),
    ],
    outputs: [
      out('t', '24-hour time', true),
      out('compact', 'Four-digit form'),
      out('since', 'Minutes since midnight'),
      out('until', 'Minutes until midnight'),
    ],
    calculate: (i) => {
      const h = Number(toD(i.h).toFixed(0));
      const m = Number(toD(i.m).toFixed(0));
      const h24 = (h % 12) + (String(i.per) === 'PM' ? 12 : 0);
      const hh = String(h24).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      const since = h24 * 60 + m;
      return { t: `${hh}:${mm}`, compact: `${hh}${mm}`, since: since.toLocaleString('en-US'), until: (1440 - since).toLocaleString('en-US') };
    },
    formulaDescription:
      'Hour in 24-hour time = (hour mod 12) for AM, or (hour mod 12) + 12 for PM. Minutes are unchanged. Minutes since midnight = hour × 60 + minutes.',
    formulaLatex: 'H_{24} = (H \\bmod 12) + 12\\,[\\text{PM}]',
    workedExample:
      '8:45 PM is hour 8 + 12 = 20, so the time is 20:45, or 2045. That is 20 × 60 + 45 = 1,245 minutes after midnight and 195 minutes before the next one.',
    faq: [
      {
        question: 'Is 12 AM midnight or noon?',
        answer: 'Midnight. 12 AM is 00:00 and 12 PM is 12:00, noon. The two readings of twelve are the usual cause of mistakes.',
      },
      { question: 'Is 2400 a valid time?', answer: 'Some systems write 2400 for the end of a day, but 0000 for the start of the next. This page uses 0000.' },
      {
        question: 'How is military time spoken?',
        answer: 'Each digit pair is said as a number, so 1430 is fourteen thirty. On the hour it is said as hundred, so 1500 is fifteen hundred.',
      },
    ],
    scenarios: varied(
      'military-time-converter',
      14,
      [
        { name: 'h', lo: 1, hi: 12, step: 1 },
        { name: 'm', lo: 0, hi: 59, step: 1 },
      ],
      [{ name: 'per', options: ['AM', 'PM'] }],
      (v) => `${v.h}.${String(v.m).padStart(2, '0')} ${v.per}`,
    ),
    introOutputs: ['t'],
    relatedSlugs: ['time-duration-calculator', 'hours-calculator', 'clock-hand-angle-calculator'],
    checks: [
      { inputs: {}, expect: { t: '20:45', compact: '2045', since: '1,245', until: '195' } },
      { inputs: { h: 12, m: 0, per: 'AM' }, expect: { t: '00:00', compact: '0000', since: '0', until: '1,440' } },
      { inputs: { h: 12, m: 30, per: 'PM' }, expect: { t: '12:30', compact: '1230', since: '750', until: '690' } },
      { inputs: { h: 11, m: 59, per: 'PM' }, expect: { t: '23:59', compact: '2359', since: '1,439', until: '1' } },
      { inputs: { h: 6, m: 5, per: 'AM' }, expect: { t: '06:05', compact: '0605', since: '365', until: '1,075' } },
    ],
  },
  {
    slug: 'wh-to-mah-calculator',
    category: 'conversion',
    tier: 3,
    subCluster: 'Battery capacity',
    title: 'Wh to mAh Calculator for Batteries and Power Banks',
    h1: 'Wh to mAh Calculator',
    metaDescription:
      'Convert battery energy in watt-hours to milliamp-hours at the cell voltage, and find the usable mAh at a 5 V output after conversion losses.',
    about:
      'Watt-hours measure the energy in a battery, milliamp-hours measure the charge, and the link between them is the voltage. A power bank sold as 15,000 mAh holds that charge at the cell voltage, around 3.7 V, not at the 5 V of a USB port, so the figure overstates what your phone can draw. Enter the energy, the cell voltage, the output voltage and the efficiency of the converter. The page gives the rated mAh, the amp-hours and the mAh you can really take out at the output voltage.',
    inputs: [
      num('wh', 'Battery energy (Wh)', 55.5, 0.01, 100000),
      num('vc', 'Cell voltage (V)', 3.7, 0.5, 100),
      num('vo', 'Output voltage (V)', 5, 0.5, 100),
      num('eff', 'Converter efficiency (%)', 85, 10, 100),
    ],
    outputs: [out('mah', 'Rated capacity (mAh)', true), out('ah', 'Rated capacity (Ah)'), out('usable', 'Usable at the output voltage (mAh)')],
    calculate: (i) => {
      const wh = toD(i.wh);
      const mah = wh.div(toD(i.vc)).mul(1000);
      return { mah: fmtFixed(mah, 0), ah: fmtFixed(mah.div(1000), 2), usable: fmtFixed(wh.mul(toD(i.eff)).div(100).div(toD(i.vo)).mul(1000), 0) };
    },
    formulaDescription: 'mAh = Wh ÷ cell volts × 1000. Usable mAh at the output = Wh × efficiency ÷ output volts × 1000.',
    formulaLatex: 'mAh = \\dfrac{Wh}{V}\\times 1000',
    workedExample:
      '55.5 Wh at a 3.7 V cell is 55.5 ÷ 3.7 × 1000 = 15,000 mAh, or 15 Ah. At a 5 V output and 85 percent efficiency, you can take out 55.5 × 0.85 ÷ 5 × 1000 = 9,435 mAh.',
    faq: [
      {
        question: 'Why do power banks give less than the rated mAh?',
        answer: 'The rating is at cell voltage. Stepping up to 5 V needs less charge but wastes some energy as heat, and both lower the usable figure.',
      },
      {
        question: 'What voltage is a lithium cell?',
        answer: 'Most are rated 3.6 to 3.85 V nominal, charging to about 4.2 to 4.4 V. Use the nominal value printed on the pack.',
      },
      {
        question: 'Can I use it for a laptop battery?',
        answer: 'Yes. A pack in watt-hours divided by its nominal voltage gives the mAh, though laptop packs are normally sold in Wh.',
      },
    ],
    scenarios: varied(
      'wh-to-mah-calculator',
      14,
      [
        { name: 'wh', lo: 8, hi: 140, step: 0.1 },
        { name: 'vc', lo: 3.6, hi: 3.85, step: 0.05 },
        { name: 'eff', lo: 70, hi: 95, step: 1 },
      ],
      [],
      (v) => `${v.wh} Wh at ${v.vc} V, ${v.eff}%`,
    ),
    introOutputs: ['mah'],
    relatedSlugs: ['battery-life-calculator', 'watts-to-amps-calculator', 'electrical-power-calculator'],
    checks: [
      { inputs: {}, expect: { mah: '15,000', ah: '15.00', usable: '9,435' } },
      { inputs: { wh: 11.1, vc: 3.7, vo: 5, eff: 90 }, expect: { mah: '3,000', ah: '3.00', usable: '1,998' } },
      { inputs: { wh: 74, vc: 3.85, vo: 5, eff: 80 }, expect: { mah: '19,221', ah: '19.22', usable: '11,840' } },
      { inputs: { wh: 18.5, vc: 3.6, vo: 5, eff: 100 }, expect: { mah: '5,139', ah: '5.14', usable: '3,700' } },
    ],
  },
  {
    slug: 'kw-to-kwh-calculator',
    category: 'conversion',
    tier: 3,
    subCluster: 'Energy',
    title: 'kW to kWh Calculator: Power Over Time as Energy',
    h1: 'kW to kWh Calculator',
    metaDescription: 'Turn a power in kW and hours of use into energy in kWh per day, week, month and year.',
    about:
      'Kilowatts say how fast a machine uses energy at an instant, and kilowatt-hours say how much it used over a period, which is what the electricity meter counts. The two are tied by time: multiply the power by the hours it runs. Enter the power, the hours it runs on a day of use and the number of days a week. The page gives the energy for a day, a week, a month and a year, using 52 weeks and a month as a twelfth of the year.',
    inputs: [num('kw', 'Power (kW)', 2.4, 0.001, 100000), num('h', 'Hours per day of use', 5.5, 0.01, 24), whole('d', 'Days of use per week', 5, 1, 7)],
    outputs: [
      out('day', 'Energy per day of use (kWh)', true),
      out('week', 'Energy per week (kWh)'),
      out('month', 'Energy per month (kWh)'),
      out('year', 'Energy per year (kWh)'),
    ],
    calculate: (i) => {
      const day = toD(i.kw).mul(toD(i.h));
      const week = day.mul(toD(i.d));
      const year = week.mul(52);
      return { day: fmtNumber(day, 2), week: fmtNumber(week, 2), month: fmtNumber(year.div(12), 2), year: fmtNumber(year, 2) };
    },
    formulaDescription: 'Energy (kWh) = power (kW) × time (h). Week = day × days per week, year = week × 52, month = year ÷ 12.',
    formulaLatex: 'E = P \\times t',
    workedExample:
      'A 2.4 kW heater run 5.5 hours a day uses 2.4 × 5.5 = 13.2 kWh a day. Over 5 days that is 66 kWh a week, 3,432 kWh over 52 weeks, and 286 kWh a month.',
    faq: [
      {
        question: 'Is a kW the same as a kWh?',
        answer: 'No. A kilowatt is a rate, like speed, and a kilowatt-hour is an amount, like distance. A 1 kW heater running for an hour uses 1 kWh.',
      },
      { question: 'How do I put a price on it?', answer: 'Multiply the kWh by your tariff per kWh. The lighting cost page does that for lamps.' },
      {
        question: 'What if the load cycles on and off?',
        answer: 'Use the average running time, such as the share of each hour the compressor is on, as the hours of use.',
      },
    ],
    scenarios: varied(
      'kw-to-kwh-calculator',
      14,
      [
        { name: 'kw', lo: 0.3, hi: 40, step: 0.1 },
        { name: 'h', lo: 0.5, hi: 20, step: 0.5 },
        { name: 'd', lo: 1, hi: 7, step: 1 },
      ],
      [],
      (v) => `${v.kw} kW x ${v.h} h x ${v.d} days`,
    ),
    introOutputs: ['year'],
    relatedSlugs: ['electricity-cost-calculator', 'electrical-power-calculator', 'kwh-to-joules'],
    checks: [
      { inputs: {}, expect: { day: '13.2', week: '66', month: '286', year: '3,432' } },
      { inputs: { kw: 0.75, h: 24, d: 7 }, expect: { day: '18', week: '126', month: '546', year: '6,552' } },
      { inputs: { kw: 15, h: 0.5, d: 3 }, expect: { day: '7.5', week: '22.5', month: '97.5', year: '1,170' } },
      { inputs: { kw: 1, h: 1, d: 7 }, expect: { day: '1', week: '7', month: '30.33', year: '364' } },
    ],
  },

  // ---------------------------------------------------------------- everyday life and other
  {
    slug: 'lighting-energy-cost-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Home energy',
    title: 'Lighting Energy Cost Calculator: Lamps, Hours and Price per kWh',
    h1: 'Lighting Energy Cost Calculator',
    metaDescription:
      'Work out the yearly kWh and cost of running a number of lamps from their wattage, the hours they are on each day and your electricity price.',
    about:
      'The cost of lighting is the wattage of every lamp, times the hours it burns, times the price of a unit of electricity, so a few watts saved on many lamps adds up. Enter how many lamps share the same rating, the watts of each, the hours a day they are on and what you pay per kilowatt-hour. The page returns the energy used in a year, the yearly cost, the cost per day and per month, and the cost of keeping one lamp lit, which you can set against the price of a more efficient bulb.',
    inputs: [
      whole('n', 'Number of lamps', 24, 1, 100000),
      num('w', 'Watts per lamp', 9, 0.1, 5000),
      num('h', 'Hours on per day', 6.5, 0.01, 24),
      num('price', 'Electricity price per kWh ($)', 0.17, 0, 10),
    ],
    outputs: [
      out('cost', 'Cost per year', true),
      out('kwh', 'Energy per year (kWh)'),
      out('month', 'Cost per month'),
      out('day', 'Cost per day'),
      out('lamp', 'Cost per lamp per year'),
    ],
    calculate: (i) => {
      const n = toD(i.n);
      const kwh = n.mul(toD(i.w)).mul(toD(i.h)).mul(365).div(1000);
      const cost = kwh.mul(toD(i.price));
      return {
        cost: fmtCurrency(cost),
        kwh: fmtFixed(kwh, 1),
        month: fmtCurrency(cost.div(12)),
        day: fmtCurrency(cost.div(365)),
        lamp: fmtCurrency(cost.div(n)),
      };
    },
    formulaDescription: 'kWh per year = lamps × watts × hours per day × 365 ÷ 1000. Cost = kWh × price per kWh. Per month = cost ÷ 12, per day = cost ÷ 365.',
    formulaLatex: 'C = \\dfrac{N\\,W\\,h\\cdot 365}{1000}\\,p',
    workedExample:
      '24 lamps of 9 W on 6.5 hours a day use 24 × 9 × 6.5 × 365 ÷ 1000 = 512.5 kWh a year. At $0.17 per kWh that costs $87.12 a year, $7.26 a month, $0.24 a day and $3.63 per lamp.',
    faq: [
      {
        question: 'Do dimmers lower the cost?',
        answer: 'Yes, roughly in proportion to the light output. Use the average wattage over the hours if you dim for part of the evening.',
      },
      {
        question: 'What about a driver or transformer?',
        answer: 'Use the total input wattage that the whole fitting draws, which can be a little above the lamp rating printed on the bulb.',
      },
      {
        question: 'How do I compare an old lamp with an LED?',
        answer: 'Run the page twice with each wattage and subtract the yearly costs. Divide the price of the new bulb by that saving for the payback time.',
      },
    ],
    scenarios: varied(
      'lighting-energy-cost-calculator',
      14,
      [
        { name: 'n', lo: 4, hi: 200, step: 1 },
        { name: 'w', lo: 4, hi: 100, step: 1 },
        { name: 'h', lo: 1, hi: 14, step: 0.5 },
        { name: 'price', lo: 0.08, hi: 0.4, step: 0.01 },
      ],
      [],
      (v) => `${v.n} lamps of ${v.w} W, ${v.h} h at ${v.price}`,
    ),
    introOutputs: ['cost'],
    relatedSlugs: ['led-bulb-savings-calculator', 'electricity-cost-calculator', 'kw-to-kwh-calculator'],
    checks: [
      { inputs: {}, expect: { cost: '$87.12', kwh: '512.5', month: '$7.26', day: '$0.24', lamp: '$3.63' } },
      { inputs: { n: 8, w: 60, h: 4, price: 0.31 }, expect: { cost: '$217.25', kwh: '700.8', month: '$18.10', day: '$0.60', lamp: '$27.16' } },
      { inputs: { n: 120, w: 14, h: 10, price: 0.12 }, expect: { cost: '$735.84', kwh: '6,132.0', month: '$61.32', day: '$2.02', lamp: '$6.13' } },
      { inputs: { n: 1, w: 100, h: 24, price: 0.2 }, expect: { cost: '$175.20', kwh: '876.0', month: '$14.60', day: '$0.48', lamp: '$175.20' } },
    ],
  },
  {
    slug: 'dimensional-weight-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Shipping',
    title: 'Dimensional Weight Calculator: Volumetric vs Actual Weight',
    h1: 'Dimensional Weight Calculator',
    metaDescription:
      'Work out the dimensional (volumetric) weight of a parcel from its size and the carrier divisor, and the billable weight against the actual weight.',
    about:
      'Couriers charge for the space a parcel takes as well as for what it weighs, so a big, light box can cost more than a small, heavy one. The space is turned into a weight by dividing the volume by a divisor that the carrier sets, and the bill uses whichever of the two weights is larger. Enter the length, width and height in centimetres, the divisor from your carrier terms and the real weight. The page shows the dimensional weight, the billable weight and which of the two decides the price.',
    inputs: [
      num('l', 'Length (cm)', 60, 1, 1000),
      num('w', 'Width (cm)', 40, 1, 1000),
      num('h', 'Height (cm)', 35, 1, 1000),
      sel('div', 'Carrier divisor (cm3 per kg)', '5000', [
        ['4000', '4000'],
        ['5000', '5000'],
        ['6000', '6000'],
      ]),
      num('act', 'Actual weight (kg)', 11.5, 0.01, 10000),
    ],
    outputs: [out('dim', 'Dimensional weight (kg)', true), out('bill', 'Billable weight (kg)'), out('m3', 'Volume (m3)'), out('which', 'Which weight applies')],
    calculate: (i) => {
      const vol = toD(i.l).mul(toD(i.w)).mul(toD(i.h));
      const dim = vol.div(toD(i.div));
      const act = toD(i.act);
      return {
        dim: fmtFixed(dim, 2),
        bill: fmtFixed(D.max(dim, act), 2),
        m3: fmtFixed(vol.div(1000000), 3),
        which: dim.gt(act) ? 'Dimensional weight is higher' : act.gt(dim) ? 'Actual weight is higher' : 'The two are equal',
      };
    },
    formulaDescription: 'Dimensional weight (kg) = length × width × height (cm) ÷ divisor. Billable weight = the larger of the dimensional and actual weights.',
    formulaLatex: 'W_{dim} = \\dfrac{L\\times W\\times H}{D}',
    workedExample:
      'A 60 × 40 × 35 cm box has a volume of 84,000 cm3. With a divisor of 5,000 the dimensional weight is 16.80 kg. The parcel weighs 11.5 kg, so the billable weight is 16.80 kg and dimensional weight applies.',
    faq: [
      {
        question: 'Which divisor should I use?',
        answer: 'Use the one in your carrier price terms. Common values are 4,000, 5,000 and 6,000 cm3 per kg; some carriers use inches and pounds instead.',
      },
      {
        question: 'Do I measure the box or the contents?',
        answer: 'Measure the outer box at its widest points, including any bulge, since that is the space it takes in the vehicle.',
      },
      {
        question: 'Is the billable weight rounded?',
        answer: 'Often up to the next half kilogram or kilogram. This page shows the exact figure, so round as your carrier does.',
      },
    ],
    scenarios: varied(
      'dimensional-weight-calculator',
      14,
      [
        { name: 'l', lo: 20, hi: 120, step: 1 },
        { name: 'w', lo: 15, hi: 80, step: 1 },
        { name: 'h', lo: 10, hi: 70, step: 1 },
        { name: 'act', lo: 1, hi: 40, step: 0.5 },
      ],
      [{ name: 'div', options: ['4000', '5000', '6000'] }],
      (v) => `${v.l}x${v.w}x${v.h} at ${v.div}, ${v.act} kg`,
    ),
    introOutputs: ['bill'],
    relatedSlugs: ['volume-calculator', 'area-calculator', 'aspect-ratio-calculator'],
    checks: [
      { inputs: {}, expect: { dim: '16.80', bill: '16.80', m3: '0.084', which: 'Dimensional weight is higher' } },
      { inputs: { l: 30, w: 20, h: 10, div: '5000', act: 2.4 }, expect: { dim: '1.20', bill: '2.40', m3: '0.006', which: 'Actual weight is higher' } },
      { inputs: { l: 100, w: 50, h: 50, div: '6000', act: 35 }, expect: { dim: '41.67', bill: '41.67', m3: '0.250', which: 'Dimensional weight is higher' } },
      { inputs: { l: 50, w: 40, h: 30, div: '6000', act: 10 }, expect: { dim: '10.00', bill: '10.00', m3: '0.060', which: 'The two are equal' } },
    ],
  },
  {
    slug: 'tv-viewing-distance-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Home cinema',
    title: 'TV Viewing Distance Calculator: Screen Size to Seating Distance',
    h1: 'TV Viewing Distance Calculator',
    metaDescription:
      'Find the screen width and height from the diagonal and aspect ratio, and the seating distance for a 30 or 40 degree view and for pixels to blend.',
    about:
      'How far to sit from a screen depends on how much of your view it should fill and on whether you want to see the pixels. Cinema guidance talks about the angle the screen spans: about 30 degrees is comfortable, and 40 degrees feels immersive. Enter the diagonal, the shape of the screen and its horizontal resolution. The page returns the width and height in inches, the distances in feet for each viewing angle, and the distance beyond which the eye can no longer pick out single pixels.',
    inputs: [
      num('diag', 'Screen diagonal (inches)', 55, 10, 200),
      sel('ar', 'Aspect ratio', '16:9', [
        ['16:9', '16:9'],
        ['21:9', '21:9'],
        ['4:3', '4:3'],
      ]),
      sel('hres', 'Horizontal resolution', '1920', [
        ['1920', '1920 pixels (Full HD)'],
        ['3840', '3840 pixels (4K)'],
        ['7680', '7680 pixels (8K)'],
      ]),
    ],
    outputs: [
      out('width', 'Screen width (inches)'),
      out('height', 'Screen height (inches)'),
      out('d30', 'Distance for a 30 degree view (feet)', true),
      out('d40', 'Distance for a 40 degree view (feet)'),
      out('dpix', 'Distance where pixels blend (feet)'),
    ],
    calculate: (i) => {
      const [aw, ah] = String(i.ar) === '21:9' ? [21, 9] : String(i.ar) === '4:3' ? [4, 3] : [16, 9];
      const diag = toD(i.diag);
      const norm = D(aw * aw + ah * ah).sqrt();
      const width = diag.mul(aw).div(norm);
      const height = diag.mul(ah).div(norm);
      const rad = (deg: Dec): Dec => deg.mul(PI).div(180);
      const half = (deg: number): Dec => D.tan(rad(D(deg).div(2)));
      const d30 = width.div(half(30).mul(2));
      const d40 = width.div(half(40).mul(2));
      const pitch = width.div(toD(i.hres));
      const dpix = pitch.div(D.tan(rad(D(1).div(60))));
      const ft = (x: Dec): string => fmtFixed(x.div(12), 1);
      return { width: fmtFixed(width, 1), height: fmtFixed(height, 1), d30: ft(d30), d40: ft(d40), dpix: ft(dpix) };
    },
    formulaDescription:
      'Width = diagonal × aspect width ÷ √(aw² + ah²), and likewise for height. Distance for a viewing angle θ = width ÷ (2 × tan(θ ÷ 2)). Pixels blend at one arc minute: distance = pixel pitch ÷ tan(1 arc minute).',
    formulaLatex: 'd = \\dfrac{W}{2\\tan(\\theta/2)}',
    workedExample:
      'A 55 inch 16:9 screen is 47.9 inches wide and 27.0 inches tall. For a 30 degree view sit 47.94 ÷ (2 × tan 15°) = 89.5 inches, or 7.5 feet, away; for 40 degrees, 5.5 feet. At 1920 pixels across, single pixels blur together beyond 7.2 feet.',
    faq: [
      {
        question: 'Why one arc minute?',
        answer: 'It is the usual figure for the finest detail a person with normal vision can resolve, so pixels smaller than that cannot be told apart.',
      },
      {
        question: 'Should I sit at the 30 or the 40 degree distance?',
        answer:
          'Thirty degrees suits mixed viewing and a shared sofa. Forty is nearer to cinema and is best for film and games when the picture is sharp enough.',
      },
      {
        question: 'Does a 4K set let me sit nearer?',
        answer: 'Yes. With four times the pixels the same screen can be viewed from about half the distance before single pixels show.',
      },
    ],
    scenarios: varied(
      'tv-viewing-distance-calculator',
      14,
      [{ name: 'diag', lo: 24, hi: 98, step: 1 }],
      [
        { name: 'ar', options: ['16:9', '21:9', '4:3'] },
        { name: 'hres', options: ['1920', '3840', '7680'] },
      ],
      (v) => `${v.diag} inch ${v.ar} ${v.hres} wide`,
    ),
    introOutputs: ['d30'],
    relatedSlugs: ['aspect-ratio-calculator', 'pixel-density-calculator', 'right-triangle-calculator'],
    checks: [
      { inputs: {}, expect: { width: '47.9', height: '27.0', d30: '7.5', d40: '5.5', dpix: '7.2' } },
      { inputs: { diag: 65, ar: '16:9', hres: '3840' }, expect: { width: '56.7', height: '31.9', d30: '8.8', d40: '6.5', dpix: '4.2' } },
      { inputs: { diag: 34, ar: '21:9', hres: '3840' }, expect: { width: '31.3', height: '13.4', d30: '4.9', d40: '3.6', dpix: '2.3' } },
      { inputs: { diag: 24, ar: '4:3', hres: '1920' }, expect: { width: '19.2', height: '14.4', d30: '3.0', d40: '2.2', dpix: '2.9' } },
      { inputs: { diag: 85, ar: '16:9', hres: '7680' }, expect: { width: '74.1', height: '41.7', d30: '11.5', d40: '8.5', dpix: '2.8' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
