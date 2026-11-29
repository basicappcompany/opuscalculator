import { numberField, numberListField, parseNumberList, selectField } from '../lib/calc-utils';
import { D, ONE, ZERO, toD, type Dec } from '../lib/decimal';
import { fmtCurrency, fmtFixed, fmtNumber } from '../lib/format';
import { defineCalculator, mixed, type Spec } from '../lib/spec';
import { varied } from '../lib/spec-helpers';
import type { CalculatorConfig, Scenario } from '../lib/types';

/**
 * Catalog batch 23 (statistics, sports, construction, everyday life, other): standard textbook and rulebook
 * calculations with no rate tables and no jurisdiction rules. Statistics pages (coefficient of variation, standard
 * error, mean absolute deviation, geometric, harmonic and root mean square, correlation, regression, binomial
 * probability, expected value), sports pages (batting, earned run average, winning percentage, race time
 * prediction, Cooper test, passer rating), construction pages (board feet, rafters, stairs, drywall, deck boards,
 * concrete blocks), everyday and other pages (reading and speaking time, cost per mile, fuel economy from a fill-up,
 * dilution, meetings, audiobooks, binge watching). Exact decimal arithmetic throughout. Tier 3, so none is live
 * until the cohort gate opens.
 */

const PI = D.acos(-1);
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
const list = (name: string, label: string, def: string, min: number, max = 2000) => ({
  name,
  label,
  type: 'text' as const,
  default: def,
  validator: numberListField(min, max),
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
const n4 = (x: Dec): string => fmtNumber(x, 4);
const degrees = (rad: Dec): Dec => rad.mul(180).div(PI);
const intText = (x: Dec): string => x.toFixed(0, D.ROUND_HALF_UP);
/** Minutes as "7 h 5 min" or "42 min", rounded to the nearest minute. */
const hm = (minutes: Dec): string => {
  const total = BigInt(minutes.toFixed(0, D.ROUND_HALF_UP));
  const h = total / 60n;
  return `${h} h ${total % 60n} min`;
};
/** Seconds as "5 min 7 s" under an hour, "2 h 3 min" from an hour up, rounded to the nearest second. */
const dur = (seconds: Dec): string => {
  const total = BigInt(seconds.toFixed(0, D.ROUND_HALF_UP));
  const h = total / 3600n;
  const m = (total % 3600n) / 60n;
  return h > 0n ? `${h} h ${m} min` : `${m} min ${total % 60n} s`;
};
/** Seconds as h:mm:ss or m:ss. */
const clock = (seconds: Dec, withHours: boolean): string => {
  const total = BigInt(seconds.toFixed(0, D.ROUND_HALF_UP));
  const h = total / 3600n;
  const m = (total % 3600n) / 60n;
  const s = total % 60n;
  const two = (v: bigint) => String(v).padStart(2, '0');
  return withHours ? `${h}:${two(m)}:${two(s)}` : `${(total / 60n).toString()}:${two(s)}`;
};
const mean = (xs: Dec[]): Dec => xs.reduce((a, b) => a.plus(b), ZERO).div(xs.length);
const sumSq = (xs: Dec[], about: Dec): Dec => xs.reduce((a, b) => a.plus(b.minus(about).pow(2)), ZERO);

/** Scenarios whose data is a list of whole numbers drawn from the slug seed. */
const dataScen = (slug: string, count: number, size: number, lo: number, hi: number): Scenario[] =>
  mixed(
    slug,
    count,
    (r) => Object.fromEntries(Array.from({ length: size }, (_, i) => [`v${i}`, Math.round(r(lo, hi))])),
    () => '',
  ).map((s) => {
    const vals = Array.from({ length: size }, (_, i) => Number(s.inputs[`v${i}`]));
    return { label: vals.join(' '), inputs: { data: vals.join(', ') } };
  });
/** Scenarios with two paired lists: x is 1 to size, y is drawn from the slug seed. */
const pairScen = (
  slug: string,
  count: number,
  size: number,
  lo: number,
  hi: number,
  extra?: (r: (a: number, b: number) => number) => Record<string, number>,
): Scenario[] =>
  mixed(
    slug,
    count,
    (r) => ({
      ...Object.fromEntries(Array.from({ length: size }, (_, i) => [`v${i}`, Math.round(r(lo, hi))])),
      ...(extra ? extra(r) : {}),
    }),
    () => '',
  ).map((s) => {
    const ys = Array.from({ length: size }, (_, i) => Number(s.inputs[`v${i}`]));
    const inputs: Record<string, string | number> = { x: Array.from({ length: size }, (_, i) => i + 1).join(', '), y: ys.join(', ') };
    for (const [k, v] of Object.entries(s.inputs)) if (!/^v\d+$/.test(k)) inputs[k] = v;
    return { label: `y ${ys.join(' ')}`, inputs };
  });

export const SPECS: Spec[] = [
  // ---------------------------------------------------------------- statistics
  {
    slug: 'coefficient-of-variation-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Coefficient of Variation Calculator: Relative Spread of a Data Set',
    h1: 'Coefficient of Variation Calculator',
    metaDescription:
      'Find the coefficient of variation of a list of numbers: the standard deviation as a percentage of the mean, for a sample and for a whole population.',
    about:
      'The coefficient of variation divides the standard deviation by the mean, so it measures spread relative to size. That makes it the fair way to compare how consistent two data sets are when they use different units or very different averages, such as the weights of mice against the weights of elephants. Paste your numbers and read the mean, the sample and population standard deviations and both coefficients as percentages. A mean of zero makes the ratio meaningless, and the page says so.',
    inputs: [list('data', 'Data (separate numbers with commas or spaces)', '2, 4, 4, 4, 5, 5, 7, 9', 2)],
    outputs: [
      out('cv', 'Coefficient of variation (sample)', true),
      out('cvp', 'Coefficient of variation (population)'),
      out('mean', 'Mean'),
      out('sd', 'Sample standard deviation'),
      out('sdp', 'Population standard deviation'),
    ],
    calculate: (i) => {
      const xs = parseNumberList(i.data);
      const n = xs.length;
      const m = mean(xs);
      const ss = sumSq(xs, m);
      const sd = ss.div(n - 1).sqrt();
      const sdp = ss.div(n).sqrt();
      const none = 'Undefined (the mean is 0)';
      return {
        cv: m.isZero() ? none : `${fmtFixed(sd.div(m.abs()).mul(100), 4)}%`,
        cvp: m.isZero() ? none : `${fmtFixed(sdp.div(m.abs()).mul(100), 4)}%`,
        mean: n4(m),
        sd: n4(sd),
        sdp: n4(sdp),
      };
    },
    formulaDescription:
      'CV = standard deviation ÷ |mean| × 100%. The sample version uses s = √(Σ(x − mean)² ÷ (n − 1)); the population version divides by n instead.',
    formulaLatex: 'CV = \\dfrac{\\sigma}{|\\mu|} \\times 100\\%',
    workedExample:
      'For 2, 4, 4, 4, 5, 5, 7, 9 the mean is 5 and the squared deviations add to 32. The population standard deviation is √(32 ÷ 8) = 2, so its CV is 40%. The sample standard deviation is √(32 ÷ 7) = 2.1381, so the sample CV is 42.7618%.',
    faq: [
      {
        question: 'When should I use the coefficient of variation?',
        answer: 'When you compare the variability of data sets with different units or very different means, because it removes the scale.',
      },
      {
        question: 'Why is it undefined when the mean is zero?',
        answer: 'It divides by the mean, and a data set centred on zero has no scale to compare the spread against.',
      },
      {
        question: 'Sample or population?',
        answer: 'Use the sample figure when your numbers are a sample of a larger group, and the population figure when they are every value there is.',
      },
    ],
    scenarios: dataScen('coefficient-of-variation-calculator', 14, 6, 120, 940),
    introOutputs: ['cv'],
    relatedSlugs: ['standard-deviation-calculator', 'variance-calculator', 'mean-median-mode-calculator'],
    checks: [
      { inputs: {}, expect: { cv: '42.7618%', cvp: '40.0000%', mean: '5', sd: '2.1381', sdp: '2' } },
      { inputs: { data: '10, 20, 30' }, expect: { cv: '50.0000%', cvp: '40.8248%', mean: '20', sd: '10', sdp: '8.165' } },
      { inputs: { data: '5 5 5' }, expect: { cv: '0.0000%', cvp: '0.0000%', mean: '5', sd: '0', sdp: '0' } },
      { inputs: { data: '-1, 1' }, expect: { cv: 'Undefined (the mean is 0)', cvp: 'Undefined (the mean is 0)' } },
    ],
  },
  {
    slug: 'standard-error-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Inference',
    title: 'Standard Error Calculator: Standard Error of the Mean',
    h1: 'Standard Error Calculator',
    metaDescription:
      'Calculate the standard error of the mean from a standard deviation and a sample size, with the 95 percent margin of error and the sample size needed to halve it.',
    about:
      'The standard error of the mean tells you how far a sample average is likely to sit from the true average of the whole population. It shrinks as the sample grows, but only with the square root of the sample size, so four times the data buys half the error. Enter the standard deviation and the sample size to get the standard error, the 95 percent margin of error using the normal critical value 1.96, and the sample size you would need to cut the error in half.',
    inputs: [num('s', 'Standard deviation', 15, 0, 1e9), whole('n', 'Sample size', 36, 2, 1e9)],
    outputs: [out('se', 'Standard error of the mean', true), out('moe', '95% margin of error'), out('half', 'Sample size to halve the error')],
    calculate: (i) => {
      const s = toD(i.s);
      const n = toD(i.n);
      const se = s.div(n.sqrt());
      return { se: n4(se), moe: n4(se.mul('1.959963984540054')), half: intText(n.mul(4)) };
    },
    formulaDescription: 'SE = s ÷ √n. The 95% margin of error is 1.96 × SE. Halving the error needs four times the sample size, because SE falls with √n.',
    formulaLatex: 'SE = \\dfrac{s}{\\sqrt{n}}',
    workedExample:
      'A standard deviation of 15 from 36 observations gives SE = 15 ÷ 6 = 2.5. The 95% margin of error is 1.96 × 2.5 = 4.8999, and 144 observations would bring the error down to 1.25.',
    faq: [
      {
        question: 'Standard error or standard deviation?',
        answer: 'The standard deviation describes the spread of individual values; the standard error describes the uncertainty of the sample mean.',
      },
      {
        question: 'Why does the error shrink so slowly?',
        answer: 'It falls with the square root of the sample size, so each extra bit of precision costs more data than the last.',
      },
      {
        question: 'Is 1.96 right for small samples?',
        answer: 'It is the normal value. For a sample under about 30 a t value is larger, so the true margin is somewhat wider.',
      },
    ],
    scenarios: varied(
      'standard-error-calculator',
      14,
      [
        { name: 's', lo: 1.5, hi: 75, step: 0.5 },
        { name: 'n', lo: 6, hi: 880, step: 1 },
      ],
      [],
      (v) => `deviation ${v.s} from ${v.n} observations`,
    ),
    introOutputs: ['se'],
    relatedSlugs: ['confidence-interval-calculator', 'sample-size-calculator', 'standard-deviation-calculator'],
    checks: [
      { inputs: {}, expect: { se: '2.5', moe: '4.8999', half: '144' } },
      { inputs: { s: 10, n: 100 }, expect: { se: '1', moe: '1.96', half: '400' } },
      { inputs: { s: 7.5, n: 25 }, expect: { se: '1.5', moe: '2.9399', half: '100' } },
    ],
  },
  {
    slug: 'mean-absolute-deviation-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Mean Absolute Deviation Calculator: Around the Mean and the Median',
    h1: 'Mean Absolute Deviation Calculator',
    metaDescription:
      'Calculate the mean absolute deviation of a data set around its mean and around its median: the average distance of the values from the centre.',
    about:
      'The mean absolute deviation is the average distance between each value and the centre of the data, ignoring direction. Unlike the standard deviation it does not square the gaps, so a single wild value pulls it less, and it is read in the same units as the data. Paste your numbers to see the mean, the median and the mean absolute deviation measured from each of them, which is the version taught in school and the one used in forecasting error checks.',
    inputs: [list('data', 'Data (separate numbers with commas or spaces)', '1, 2, 4, 8, 10', 1)],
    outputs: [
      out('mad', 'Mean absolute deviation about the mean', true),
      out('madm', 'Mean absolute deviation about the median'),
      out('mean', 'Mean'),
      out('median', 'Median'),
    ],
    calculate: (i) => {
      const xs = parseNumberList(i.data).sort((a, b) => a.cmp(b));
      const n = xs.length;
      const m = mean(xs);
      const mid = n % 2 ? xs[(n - 1) / 2] : xs[n / 2 - 1].plus(xs[n / 2]).div(2);
      const about = (c: Dec) => xs.reduce((a, b) => a.plus(b.minus(c).abs()), ZERO).div(n);
      return { mad: n4(about(m)), madm: n4(about(mid)), mean: n4(m), median: n4(mid) };
    },
    formulaDescription:
      'MAD = Σ|x − centre| ÷ n, where the centre is the mean (usual) or the median. The median version is never larger than the mean version.',
    formulaLatex: 'MAD = \\dfrac{1}{n}\\sum_{i=1}^{n}|x_i - \\bar{x}|',
    workedExample:
      'For 1, 2, 4, 8 and 10 the mean is 5 and the distances are 4, 3, 1, 3 and 5, which add to 16, so MAD = 16 ÷ 5 = 3.2. The median is 4, the distances from it are 3, 2, 0, 4 and 6, they add to 15 and that MAD is 3.',
    faq: [
      {
        question: 'How is it different from the standard deviation?',
        answer: 'The standard deviation squares the gaps, which weights big gaps more; the mean absolute deviation weights them equally.',
      },
      {
        question: 'Why two centres?',
        answer: 'The mean is the common choice, while the median gives the smallest possible average distance, so it is the robust one.',
      },
      {
        question: 'Is it the same as the median absolute deviation?',
        answer: 'No. That one takes the median of the distances instead of their average and is a separate measure.',
      },
    ],
    scenarios: dataScen('mean-absolute-deviation-calculator', 14, 7, 210, 990),
    introOutputs: ['mad'],
    relatedSlugs: ['standard-deviation-calculator', 'variance-calculator', 'quartile-calculator'],
    checks: [
      { inputs: {}, expect: { mad: '3.2', madm: '3', mean: '5', median: '4' } },
      { inputs: { data: '1 2 3 4 5' }, expect: { mad: '1.2', madm: '1.2', mean: '3', median: '3' } },
      { inputs: { data: '10 10 10' }, expect: { mad: '0', madm: '0', mean: '10', median: '10' } },
      { inputs: { data: '1, 9' }, expect: { mad: '4', madm: '4', mean: '5', median: '5' } },
    ],
  },
  {
    slug: 'geometric-mean-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Geometric Mean Calculator: The Typical Value of Growth Factors',
    h1: 'Geometric Mean Calculator',
    metaDescription: 'Calculate the geometric mean of a list of positive numbers, with the arithmetic mean for comparison and the product of the values.',
    about:
      'The geometric mean multiplies the values together and takes the nth root, which makes it the right average for things that compound, such as growth factors, price ratios and index numbers. A plain average overstates them, because it ignores that each change builds on the last. Paste positive numbers and read the geometric mean next to the arithmetic mean and the product. Zero or negative values have no geometric mean and the page tells you so.',
    inputs: [list('data', 'Positive numbers (commas or spaces)', '1, 3, 9, 27', 2, 500)],
    outputs: [out('gm', 'Geometric mean', true), out('am', 'Arithmetic mean'), out('product', 'Product of the values')],
    calculate: (i) => {
      const xs = parseNumberList(i.data);
      if (xs.some((x) => x.lte(0))) return { gm: 'Needs positive numbers', am: n4(mean(xs)), product: 'Needs positive numbers' };
      const n = xs.length;
      const logSum = xs.reduce((a, b) => a.plus(D.ln(b)), ZERO);
      return {
        gm: n4(D.exp(logSum.div(n))),
        am: n4(mean(xs)),
        product: fmtNumber(
          xs.reduce((a, b) => a.mul(b), ONE),
          4,
        ),
      };
    },
    formulaDescription:
      'Geometric mean = (x₁ × x₂ × … × xₙ)^(1/n), computed through logarithms: exp(mean of ln x). It is never larger than the arithmetic mean.',
    formulaLatex: 'GM = \\left(\\prod_{i=1}^{n} x_i\\right)^{1/n}',
    workedExample:
      'For 1, 3, 9 and 27 the product is 729 and the fourth root is 5.1962, against an arithmetic mean of 10. For 2 and 8 the geometric mean is 4, since 2 × 8 = 16 and √16 = 4.',
    faq: [
      {
        question: 'When is the geometric mean the right average?',
        answer: 'For quantities that multiply: growth rates, investment returns written as factors, ratios and index numbers.',
      },
      { question: 'How do I average percentage returns?', answer: 'Convert each to a factor (a 5% gain is 1.05), take the geometric mean and subtract 1.' },
      {
        question: 'Why must the numbers be positive?',
        answer: 'The logarithm of zero or a negative number does not exist, so there is no real nth root of such a product.',
      },
    ],
    scenarios: dataScen('geometric-mean-calculator', 14, 4, 112, 890),
    introOutputs: ['gm'],
    relatedSlugs: ['harmonic-mean-calculator', 'mean-median-mode-calculator', 'weighted-average-calculator'],
    checks: [
      { inputs: {}, expect: { gm: '5.1962', am: '10', product: '729' } },
      { inputs: { data: '2, 8' }, expect: { gm: '4', am: '5', product: '16' } },
      { inputs: { data: '5, 20, 100, 1' }, expect: { gm: '10', am: '31.5', product: '10,000' } },
      { inputs: { data: '4, 0, 9' }, expect: { gm: 'Needs positive numbers' } },
    ],
  },
  {
    slug: 'harmonic-mean-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Harmonic Mean Calculator: Average Rates and Speeds',
    h1: 'Harmonic Mean Calculator',
    metaDescription:
      'Calculate the harmonic mean of a list of positive numbers, the right average for rates such as speeds over equal distances, with the sum of reciprocals.',
    about:
      'The harmonic mean is the average to use when the numbers are rates and the same amount of work, distance or money is spent at each one. Driving half a trip at 40 and half at 60 does not average 50, because you spend longer at the slower speed. Paste your positive rates to get the harmonic mean, the sum of their reciprocals and the arithmetic mean for contrast, which is always at least as large.',
    inputs: [list('data', 'Positive rates (commas or spaces)', '40, 60', 2, 500)],
    outputs: [out('hm', 'Harmonic mean', true), out('am', 'Arithmetic mean'), out('recip', 'Sum of reciprocals')],
    calculate: (i) => {
      const xs = parseNumberList(i.data);
      if (xs.some((x) => x.lte(0))) return { hm: 'Needs positive numbers', am: n4(mean(xs)), recip: 'Needs positive numbers' };
      const r = xs.reduce((a, b) => a.plus(ONE.div(b)), ZERO);
      return { hm: n4(new D(xs.length).div(r)), am: n4(mean(xs)), recip: fmtNumber(r, 6) };
    },
    formulaDescription: 'Harmonic mean = n ÷ (1/x₁ + 1/x₂ + … + 1/xₙ). For two numbers a and b it equals 2ab ÷ (a + b).',
    formulaLatex: 'H = \\dfrac{n}{\\sum_{i=1}^{n} \\frac{1}{x_i}}',
    workedExample:
      'Two equal legs at 40 and 60 km/h: the reciprocals add to 1/40 + 1/60 = 1/24, so H = 2 ÷ (1/24) = 48 km/h, not 50. For 1, 2 and 4 the reciprocals add to 1.75 and H = 3 ÷ 1.75 = 1.7143.',
    faq: [
      {
        question: 'When do I use the harmonic mean?',
        answer: 'For averaging rates over equal amounts: speeds over equal distances, prices per unit over equal spending, and ratios such as the F1 score.',
      },
      {
        question: 'Why is it smaller than the arithmetic mean?',
        answer: 'It weights small values more heavily, because their reciprocals are large. The two are equal only when all values are equal.',
      },
      { question: 'What about equal times instead of equal distances?', answer: 'Then the plain arithmetic mean of the speeds is the right average.' },
    ],
    scenarios: dataScen('harmonic-mean-calculator', 14, 3, 105, 960),
    introOutputs: ['hm'],
    relatedSlugs: ['geometric-mean-calculator', 'average-speed-calculator', 'weighted-average-calculator'],
    checks: [
      { inputs: {}, expect: { hm: '48', am: '50', recip: '0.041667' } },
      { inputs: { data: '1, 2, 4' }, expect: { hm: '1.7143', am: '2.3333', recip: '1.75' } },
      { inputs: { data: '10, 10, 10' }, expect: { hm: '10', am: '10', recip: '0.3' } },
      { inputs: { data: '5, -5' }, expect: { hm: 'Needs positive numbers' } },
    ],
  },
  {
    slug: 'root-mean-square-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Root Mean Square Calculator: RMS of a List of Values',
    h1: 'Root Mean Square Calculator',
    metaDescription: 'Calculate the root mean square (RMS) of a list of numbers, with the arithmetic mean and the mean of the squares.',
    about:
      'The root mean square squares every value, averages the squares and takes the square root of the result. It measures the typical size of the values while ignoring their signs, which is why it describes alternating signals, errors and residuals so well, where the plain mean can cancel out to zero. Paste your numbers to get the RMS, the mean, the mean of the squares and the count. For a data set with a mean of zero, the RMS equals the population standard deviation.',
    inputs: [list('data', 'Values (commas or spaces)', '1, 7, 5, 5', 1)],
    outputs: [out('rms', 'Root mean square', true), out('ms', 'Mean of the squares'), out('mean', 'Arithmetic mean'), out('n', 'Number of values')],
    calculate: (i) => {
      const xs = parseNumberList(i.data);
      const ms = xs.reduce((a, b) => a.plus(b.mul(b)), ZERO).div(xs.length);
      return { rms: n4(ms.sqrt()), ms: n4(ms), mean: n4(mean(xs)), n: String(xs.length) };
    },
    formulaDescription: 'RMS = √((x₁² + x₂² + … + xₙ²) ÷ n). It is at least as large as the absolute value of the arithmetic mean.',
    formulaLatex: 'x_{rms} = \\sqrt{\\dfrac{1}{n}\\sum_{i=1}^{n} x_i^2}',
    workedExample:
      'For 1, 7, 5 and 5 the squares are 1, 49, 25 and 25, which add to 100. The mean of the squares is 25 and the RMS is 5, while the plain mean is 4.5. For −3 and 3 the mean is 0 but the RMS is 3.',
    faq: [
      {
        question: 'Why use RMS instead of the mean?',
        answer: 'Positive and negative values cancel in the mean. Squaring first keeps every value contributing to the size.',
      },
      {
        question: 'What is RMS used for?',
        answer: 'Alternating electrical signals, the error of a forecast or fit (RMSE), and the speed of gas molecules among others.',
      },
      { question: 'How is it related to the standard deviation?', answer: 'The RMS of the deviations from the mean is the population standard deviation.' },
    ],
    scenarios: dataScen('root-mean-square-calculator', 14, 5, -480, 670),
    introOutputs: ['rms'],
    relatedSlugs: ['standard-deviation-calculator', 'mean-median-mode-calculator', 'variance-calculator'],
    checks: [
      { inputs: {}, expect: { rms: '5', ms: '25', mean: '4.5', n: '4' } },
      { inputs: { data: '-3, 3' }, expect: { rms: '3', ms: '9', mean: '0', n: '2' } },
      { inputs: { data: '2, 4, 6' }, expect: { rms: '4.3205', ms: '18.6667', mean: '4', n: '3' } },
    ],
  },
  {
    slug: 'correlation-coefficient-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Relationships',
    title: 'Correlation Coefficient Calculator: Pearson r and r Squared',
    h1: 'Correlation Coefficient Calculator',
    metaDescription:
      'Calculate the Pearson correlation coefficient r and r squared for two lists of paired values, with a plain-language reading of the strength and direction.',
    about:
      'The Pearson correlation coefficient measures how closely two sets of paired numbers follow a straight line. It runs from −1, a perfect downhill line, through 0, no straight-line relationship, to +1, a perfect uphill line. Enter the x values and the matching y values in the same order. The page returns r, r squared (the share of the variation in y that a straight line on x explains), the number of pairs and a plain reading. Correlation alone never proves that one thing causes the other.',
    inputs: [list('x', 'X values (commas or spaces)', '1, 2, 3, 4, 5', 3), list('y', 'Y values, same count and order', '2, 4, 5, 4, 5', 3)],
    outputs: [out('r', 'Correlation coefficient r', true), out('r2', 'r squared'), out('n', 'Number of pairs'), out('reading', 'Strength and direction')],
    calculate: (i) => {
      const xs = parseNumberList(i.x);
      const ys = parseNumberList(i.y);
      if (xs.length !== ys.length) return { r: 'The lists need the same number of values', r2: '', n: '', reading: '' };
      const mx = mean(xs);
      const my = mean(ys);
      let sxy = ZERO;
      for (let k = 0; k < xs.length; k++) sxy = sxy.plus(xs[k].minus(mx).mul(ys[k].minus(my)));
      const sxx = sumSq(xs, mx);
      const syy = sumSq(ys, my);
      if (sxx.isZero() || syy.isZero()) return { r: 'Undefined (one list does not vary)', r2: '', n: String(xs.length), reading: '' };
      const r = sxy.div(sxx.mul(syy).sqrt());
      const a = r.abs();
      const kind = a.gte('0.9999999999') ? 'Perfect' : a.lt('0.3') ? 'Weak' : a.lt('0.7') ? 'Moderate' : 'Strong';
      return { r: n4(r), r2: n4(r.mul(r)), n: String(xs.length), reading: `${kind} ${r.isNeg() ? 'negative' : 'positive'}` };
    },
    formulaDescription:
      'r = Σ(x − x̄)(y − ȳ) ÷ √(Σ(x − x̄)² × Σ(y − ȳ)²). Readings used here: under 0.3 weak, 0.3 to 0.7 moderate, above 0.7 strong, and 1 perfect.',
    formulaLatex: 'r = \\dfrac{\\sum (x_i-\\bar{x})(y_i-\\bar{y})}{\\sqrt{\\sum (x_i-\\bar{x})^2 \\sum (y_i-\\bar{y})^2}}',
    workedExample:
      'For x = 1 to 5 and y = 2, 4, 5, 4, 5 the means are 3 and 4, the cross products add to 6 and the sums of squares are 10 and 6. So r = 6 ÷ √60 = 0.7746 and r squared is 0.6: 60% of the variation in y follows the line.',
    faq: [
      {
        question: 'Does a high r mean one thing causes the other?',
        answer: 'No. Two variables can move together because of a third, or by chance, especially in small samples.',
      },
      { question: 'What does r squared mean?', answer: 'The share of the variation in y that the best straight line on x accounts for.' },
      { question: 'Can r be 0 with a clear pattern?', answer: 'Yes. r only measures straight-line association, so a perfect U shape can give r near 0.' },
    ],
    scenarios: pairScen('correlation-coefficient-calculator', 14, 6, 130, 920),
    introOutputs: ['r'],
    relatedSlugs: ['linear-regression-calculator', 'standard-deviation-calculator', 'z-score-calculator'],
    checks: [
      { inputs: {}, expect: { r: '0.7746', r2: '0.6', n: '5', reading: 'Strong positive' } },
      { inputs: { x: '1, 2, 3', y: '2, 4, 6' }, expect: { r: '1', r2: '1', n: '3', reading: 'Perfect positive' } },
      { inputs: { x: '1, 2, 3', y: '3, 2, 1' }, expect: { r: '-1', r2: '1', n: '3', reading: 'Perfect negative' } },
      { inputs: { x: '1, 2, 3', y: '5, 5, 5' }, expect: { r: 'Undefined (one list does not vary)' } },
    ],
  },
  {
    slug: 'linear-regression-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Relationships',
    title: 'Linear Regression Calculator: Line of Best Fit and Prediction',
    h1: 'Linear Regression Calculator',
    metaDescription:
      'Find the least-squares line of best fit for paired data: slope, intercept, equation and r squared, with a predicted y for any x you choose.',
    about:
      'Linear regression draws the straight line that sits as close as possible to your points, in the sense that it makes the sum of the squared vertical gaps as small as it can be. Enter the x values and the matching y values, plus an x to predict from. You get the slope, the intercept, the equation y = mx + b, the r squared that says how much of the variation the line explains, and the predicted y. Predictions far outside the range of your data are unreliable.',
    inputs: [
      list('x', 'X values (commas or spaces)', '1, 2, 3, 4, 5', 2),
      list('y', 'Y values, same count and order', '2, 4, 5, 4, 5', 2),
      num('x0', 'Predict y at x =', 6, -1e9, 1e9),
    ],
    outputs: [out('slope', 'Slope (m)'), out('intercept', 'Intercept (b)'), out('eq', 'Equation', true), out('r2', 'r squared'), out('pred', 'Predicted y')],
    calculate: (i) => {
      const xs = parseNumberList(i.x);
      const ys = parseNumberList(i.y);
      if (xs.length !== ys.length) return { slope: 'The lists need the same number of values', intercept: '', eq: '', r2: '', pred: '' };
      const mx = mean(xs);
      const my = mean(ys);
      let sxy = ZERO;
      for (let k = 0; k < xs.length; k++) sxy = sxy.plus(xs[k].minus(mx).mul(ys[k].minus(my)));
      const sxx = sumSq(xs, mx);
      const syy = sumSq(ys, my);
      if (sxx.isZero()) return { slope: 'Undefined (all x values are equal)', intercept: '', eq: '', r2: '', pred: '' };
      const m = sxy.div(sxx);
      const b = my.minus(m.mul(mx));
      const r2 = syy.isZero() ? ONE : sxy.mul(sxy).div(sxx.mul(syy));
      return {
        slope: n4(m),
        intercept: n4(b),
        eq: `y = ${n4(m)}x ${b.isNeg() ? '−' : '+'} ${n4(b.abs())}`,
        r2: n4(r2),
        pred: n4(m.mul(toD(i.x0)).plus(b)),
      };
    },
    formulaDescription: 'Slope m = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)². Intercept b = ȳ − m x̄. r² = [Σ(x − x̄)(y − ȳ)]² ÷ (Σ(x − x̄)² × Σ(y − ȳ)²).',
    formulaLatex: 'm = \\dfrac{\\sum (x_i-\\bar{x})(y_i-\\bar{y})}{\\sum (x_i-\\bar{x})^2},\\quad b = \\bar{y} - m\\bar{x}',
    workedExample:
      'For x = 1 to 5 and y = 2, 4, 5, 4, 5 the cross products add to 6 and the x deviations square to 10, so m = 0.6. The means are 3 and 4, so b = 4 − 0.6 × 3 = 2.2. At x = 6 the line predicts 0.6 × 6 + 2.2 = 5.8, and r squared is 0.6.',
    faq: [
      {
        question: 'What does least squares mean?',
        answer: 'The line is chosen so the sum of the squared vertical distances from the points to the line is as small as possible.',
      },
      {
        question: 'Can I trust a prediction outside my data?',
        answer: 'Treat it with care. The straight-line pattern may not continue beyond the range you measured.',
      },
      { question: 'What if r squared is low?', answer: 'The points scatter widely around the line, so x explains little of y and predictions will be rough.' },
    ],
    scenarios: pairScen('linear-regression-calculator', 14, 6, 140, 880, (r) => ({ x0: Math.round(r(70, 190)) })),
    introOutputs: ['eq'],
    relatedSlugs: ['correlation-coefficient-calculator', 'standard-error-calculator', 'z-score-calculator'],
    checks: [
      { inputs: {}, expect: { slope: '0.6', intercept: '2.2', eq: 'y = 0.6x + 2.2', r2: '0.6', pred: '5.8' } },
      { inputs: { x: '0, 1, 2', y: '1, 3, 5', x0: 10 }, expect: { slope: '2', intercept: '1', eq: 'y = 2x + 1', r2: '1', pred: '21' } },
      { inputs: { x: '1, 2, 3, 4', y: '8, 6, 4, 2', x0: 0 }, expect: { slope: '-2', intercept: '10', eq: 'y = -2x + 10', r2: '1', pred: '10' } },
    ],
  },
  {
    slug: 'binomial-probability-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Probability',
    title: 'Binomial Probability Calculator: Exactly, At Most and At Least k',
    h1: 'Binomial Probability Calculator',
    metaDescription:
      'Calculate binomial probabilities for n trials with success chance p: exactly k successes, at most k, at least k, plus the mean and standard deviation.',
    about:
      'A binomial experiment repeats the same yes-or-no trial a fixed number of times, each trial independent and each with the same chance of success. Think coin flips, free throws, defective parts in a batch or customers who respond to an offer. Enter the number of trials, the success chance in percent and the number of successes k to get the probability of exactly k, of k or fewer and of k or more, along with the expected number of successes and the standard deviation.',
    inputs: [
      whole('n', 'Number of trials (n)', 10, 1, 500),
      num('p', 'Chance of success per trial (%)', 50, 0, 100),
      whole('k', 'Number of successes (k)', 5, 0, 500),
    ],
    outputs: [
      out('eq', 'Probability of exactly k', true),
      out('le', 'Probability of k or fewer'),
      out('ge', 'Probability of k or more'),
      out('mean', 'Expected successes (mean)'),
      out('sd', 'Standard deviation'),
    ],
    calculate: (i) => {
      const n = Number(toD(i.n).toFixed(0));
      const k = Number(toD(i.k).toFixed(0));
      const p = toD(i.p).div(100);
      const q = ONE.minus(p);
      if (k > n) return { eq: 'k cannot be larger than n', le: '', ge: '', mean: '', sd: '' };
      let c = ONE;
      let le = ZERO;
      let ge = ZERO;
      let eq = ZERO;
      for (let j = 0; j <= n; j++) {
        const pmf = c.mul(p.pow(j)).mul(q.pow(n - j));
        if (j === k) eq = pmf;
        if (j <= k) le = le.plus(pmf);
        if (j >= k) ge = ge.plus(pmf);
        c = c.mul(n - j).div(j + 1);
      }
      return {
        eq: fmtFixed(eq, 6),
        le: fmtFixed(le, 6),
        ge: fmtFixed(ge, 6),
        mean: n4(p.mul(n)),
        sd: n4(p.mul(q).mul(n).sqrt()),
      };
    },
    formulaDescription:
      'P(X = k) = C(n, k) × pᵏ × (1 − p)ⁿ⁻ᵏ, where C(n, k) = n! ÷ (k!(n − k)!). Mean = n p; standard deviation = √(n p (1 − p)). The cumulative values add the exact probabilities up or down from k.',
    formulaLatex: 'P(X=k) = \\binom{n}{k} p^k (1-p)^{n-k}',
    workedExample:
      'Ten fair coin flips, k = 5: C(10, 5) = 252, so P = 252 ÷ 1024 = 0.246094. Five or fewer heads is 638 ÷ 1024 = 0.623047. The mean is 5 heads and the standard deviation is √2.5 = 1.5811.',
    faq: [
      {
        question: 'What makes an experiment binomial?',
        answer: 'A fixed number of independent trials, two outcomes each, and the same success chance every time.',
      },
      {
        question: 'What if I sample without replacement?',
        answer:
          'Then the trials are not independent, and the hypergeometric distribution is exact. The binomial is close when the sample is small against the population.',
      },
      { question: 'How do I get "more than k"?', answer: 'Subtract the probability of k or fewer from 1.' },
    ],
    scenarios: mixed(
      'binomial-probability-calculator',
      14,
      (r) => {
        const n = Math.round(r(4, 38));
        return { n, p: Math.round(r(8, 92)), k: Math.max(0, Math.round(n * (r(10, 90) / 100))) };
      },
      (v) => `${v.k} of ${v.n} at ${v.p}%`,
    ),
    introOutputs: ['eq', 'le'],
    relatedSlugs: ['probability-calculator', 'factorial-calculator', 'odds-calculator'],
    checks: [
      { inputs: {}, expect: { eq: '0.246094', le: '0.623047', ge: '0.623047', mean: '5', sd: '1.5811' } },
      { inputs: { n: 5, p: 20, k: 2 }, expect: { eq: '0.204800', le: '0.942080', ge: '0.262720', mean: '1', sd: '0.8944' } },
      { inputs: { n: 1, p: 30, k: 0 }, expect: { eq: '0.700000', le: '0.700000', ge: '1.000000', mean: '0.3', sd: '0.4583' } },
      { inputs: { n: 4, p: 50, k: 6 }, expect: { eq: 'k cannot be larger than n' } },
    ],
  },
  {
    slug: 'expected-value-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Probability',
    title: 'Expected Value Calculator: Mean, Variance and Spread of Outcomes',
    h1: 'Expected Value Calculator',
    metaDescription:
      'Calculate the expected value of a discrete random variable from its outcomes and their probabilities, with the variance and standard deviation.',
    about:
      'The expected value is the long-run average of an uncertain result: each outcome weighted by how likely it is. It is how you compare bets, games, investments with several possible payoffs and any decision where the result is not certain. List the outcomes (use negative numbers for losses) and the matching probabilities in percent, which must add to 100. You get the expected value, the expected value of the squares, the variance and the standard deviation that says how widely the result swings.',
    inputs: [
      list('x', 'Outcomes (commas or spaces)', '0, 1, 2, 3', 1, 200),
      list('p', 'Probabilities in %, same order, adding to 100', '10, 40, 30, 20', 1, 200),
    ],
    outputs: [out('ev', 'Expected value', true), out('ex2', 'Expected value of the squares'), out('var', 'Variance'), out('sd', 'Standard deviation')],
    calculate: (i) => {
      const xs = parseNumberList(i.x);
      const ps = parseNumberList(i.p);
      if (xs.length !== ps.length) return { ev: 'Give one probability for each outcome', ex2: '', var: '', sd: '' };
      const total = ps.reduce((a, b) => a.plus(b), ZERO);
      if (!total.eq(100)) return { ev: `The probabilities must add to 100 (they add to ${n4(total)})`, ex2: '', var: '', sd: '' };
      let ev = ZERO;
      let ex2 = ZERO;
      for (let k = 0; k < xs.length; k++) {
        ev = ev.plus(xs[k].mul(ps[k]).div(100));
        ex2 = ex2.plus(xs[k].mul(xs[k]).mul(ps[k]).div(100));
      }
      const v = ex2.minus(ev.mul(ev));
      return { ev: n4(ev), ex2: n4(ex2), var: n4(v), sd: n4(v.sqrt()) };
    },
    formulaDescription: 'E[X] = Σ x × p. Variance = E[X²] − (E[X])², where E[X²] = Σ x² × p. The standard deviation is the square root of the variance.',
    formulaLatex: 'E[X] = \\sum_i x_i\\,p_i',
    workedExample:
      'Outcomes 0, 1, 2, 3 with probabilities 10%, 40%, 30%, 20%: E[X] = 0 + 0.4 + 0.6 + 0.6 = 1.6. E[X²] = 0 + 0.4 + 1.2 + 1.8 = 3.4, so the variance is 3.4 − 1.6² = 0.84 and the standard deviation is 0.9165.',
    faq: [
      {
        question: 'Does expected value mean the most likely outcome?',
        answer: 'No. It is the probability-weighted average, which may not even be a possible single outcome.',
      },
      { question: 'How do I enter a loss?', answer: 'As a negative outcome, for example −10 for losing 10.' },
      {
        question: 'Why do the probabilities have to add to 100?',
        answer: 'The list must cover every possible outcome, so the chances of all of them together are certain.',
      },
    ],
    scenarios: mixed(
      'expected-value-calculator',
      14,
      (r) => ({ a: Math.round(r(-60, 10)), b: Math.round(r(0, 40)), c: Math.round(r(20, 90)), d: Math.round(r(50, 300)), s: Math.floor(r(0, 4.99)) }),
      () => '',
    ).map((s) => {
      const sets = ['10, 20, 30, 40', '25, 25, 25, 25', '40, 30, 20, 10', '5, 15, 35, 45', '50, 20, 20, 10'];
      const vals = [s.inputs.a, s.inputs.b, s.inputs.c, s.inputs.d];
      return {
        label: `${vals.join(' ')} weighted ${sets[Number(s.inputs.s)].replace(/, /g, ' ')}`,
        inputs: { x: vals.join(', '), p: sets[Number(s.inputs.s)] },
      };
    }),
    introOutputs: ['ev'],
    relatedSlugs: ['probability-calculator', 'variance-calculator', 'weighted-average-calculator'],
    checks: [
      { inputs: {}, expect: { ev: '1.6', ex2: '3.4', var: '0.84', sd: '0.9165' } },
      { inputs: { x: '-10, 50', p: '90, 10' }, expect: { ev: '-4', ex2: '340', var: '324', sd: '18' } },
      { inputs: { x: '5, 10', p: '50, 50' }, expect: { ev: '7.5', var: '6.25', sd: '2.5' } },
      { inputs: { x: '1, 2', p: '30, 30' }, expect: { ev: 'The probabilities must add to 100 (they add to 60)' } },
    ],
  },
  // ---------------------------------------------------------------- sports
  {
    slug: 'batting-average-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Baseball',
    title: 'Batting Average Calculator: AVG, OBP, SLG and OPS',
    h1: 'Batting Average Calculator',
    metaDescription: 'Calculate a baseball batting average, on-base percentage, slugging percentage and OPS from hits, at-bats, walks and extra-base hits.',
    about:
      'A batting average is hits divided by at-bats, but a hitter is judged on more. On-base percentage adds walks and hit-by-pitch to show how often he reaches base, slugging percentage weights hits by the bases they earn, and OPS adds those two together. Enter the season line of a player: at-bats, hits, doubles, triples, home runs, walks, hit-by-pitch and sacrifice flies. The page returns all four rates in the usual three-decimal baseball style.',
    inputs: [
      whole('ab', 'At-bats', 500, 1, 2000),
      whole('h', 'Hits', 150, 0, 2000),
      whole('d', 'Doubles', 30, 0, 1000),
      whole('t', 'Triples', 3, 0, 500),
      whole('hr', 'Home runs', 20, 0, 500),
      whole('bb', 'Walks', 60, 0, 1000),
      whole('hbp', 'Hit by pitch', 5, 0, 200),
      whole('sf', 'Sacrifice flies', 5, 0, 200),
    ],
    outputs: [
      out('avg', 'Batting average (AVG)', true),
      out('obp', 'On-base percentage (OBP)'),
      out('slg', 'Slugging percentage (SLG)'),
      out('ops', 'OPS'),
      out('tb', 'Total bases'),
    ],
    calculate: (i) => {
      const ab = toD(i.ab);
      const h = toD(i.h);
      const extra = toD(i.d).plus(toD(i.t).mul(2)).plus(toD(i.hr).mul(3));
      if (h.gt(ab) || toD(i.d).plus(toD(i.t)).plus(toD(i.hr)).gt(h))
        return { avg: 'Check the numbers: hits cannot exceed at-bats, and extra-base hits cannot exceed hits', obp: '', slg: '', ops: '', tb: '' };
      const tb = h.plus(extra);
      const obpDen = ab.plus(toD(i.bb)).plus(toD(i.hbp)).plus(toD(i.sf));
      const obp = h.plus(toD(i.bb)).plus(toD(i.hbp)).div(obpDen);
      const slg = tb.div(ab);
      return { avg: fmtFixed(h.div(ab), 3), obp: fmtFixed(obp, 3), slg: fmtFixed(slg, 3), ops: fmtFixed(obp.plus(slg), 3), tb: intText(tb) };
    },
    formulaDescription:
      'AVG = H ÷ AB. OBP = (H + BB + HBP) ÷ (AB + BB + HBP + SF). Total bases = H + 2B + 2 × 3B + 3 × HR (singles count 1 through H). SLG = TB ÷ AB. OPS = OBP + SLG.',
    formulaLatex: 'AVG = \\dfrac{H}{AB}',
    workedExample:
      '500 at-bats and 150 hits give .300. With 60 walks, 5 hit-by-pitch and 5 sacrifice flies, OBP = 215 ÷ 570 = .377. Total bases are 150 + 30 + 6 + 60 = 246, so SLG = 246 ÷ 500 = .492 and OPS = .377 + .492 = .869.',
    faq: [
      {
        question: 'Why do walks not count in the batting average?',
        answer: 'A walk is not an at-bat. That is why on-base percentage exists: it credits a hitter for reaching base without a hit.',
      },
      {
        question: 'What is a good OPS?',
        answer: 'Around .700 is typical for a regular player and .900 or more marks a star, though the league average changes from season to season.',
      },
      { question: 'Do sacrifice flies count as at-bats?', answer: 'No. They count in the OBP denominator but not as at-bats.' },
    ],
    scenarios: mixed(
      'batting-average-calculator',
      14,
      (r) => {
        const ab = Math.round(r(120, 640));
        const h = Math.round(ab * (r(18, 36) / 100));
        return {
          ab,
          h,
          d: Math.round(h * 0.2),
          t: Math.round(h * 0.02),
          hr: Math.round((h * r(2, 18)) / 100),
          bb: Math.round(r(10, 90)),
          hbp: Math.round(r(0, 12)),
          sf: Math.round(r(0, 9)),
        };
      },
      (v) => `${v.h} hits in ${v.ab} at-bats`,
    ),
    introOutputs: ['avg', 'ops'],
    relatedSlugs: ['winning-percentage-calculator', 'earned-run-average-calculator', 'weighted-average-calculator'],
    checks: [
      { inputs: {}, expect: { avg: '0.300', obp: '0.377', slg: '0.492', ops: '0.869', tb: '246' } },
      { inputs: { ab: 100, h: 25, d: 5, t: 0, hr: 5, bb: 10, hbp: 0, sf: 0 }, expect: { avg: '0.250', obp: '0.318', slg: '0.450', ops: '0.768', tb: '45' } },
      { inputs: { ab: 10, h: 10, d: 0, t: 0, hr: 0, bb: 0, hbp: 0, sf: 0 }, expect: { avg: '1.000', obp: '1.000', slg: '1.000', ops: '2.000', tb: '10' } },
    ],
  },
  {
    slug: 'earned-run-average-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Baseball',
    title: 'Earned Run Average Calculator: ERA, WHIP and Strikeouts per 9',
    h1: 'Earned Run Average Calculator',
    metaDescription:
      'Calculate a pitcher earned run average (ERA), WHIP and strikeouts per nine innings from earned runs, innings pitched, hits, walks and strikeouts.',
    about:
      'Earned run average is the number of earned runs a pitcher allows per nine innings, so a lower number is better. Innings are counted in thirds, and baseball writes a third as .1 and two thirds as .2, so 180.1 means 180 innings and one out. Enter the full innings, the extra outs, and the earned runs, hits, walks and strikeouts. The page returns ERA, WHIP (walks plus hits per inning pitched) and strikeouts per nine innings.',
    inputs: [
      whole('er', 'Earned runs', 60, 0, 500),
      whole('ip', 'Full innings pitched', 180, 0, 600),
      whole('outs', 'Extra outs (0, 1 or 2)', 1, 0, 2),
      whole('h', 'Hits allowed', 160, 0, 800),
      whole('bb', 'Walks', 50, 0, 400),
      whole('so', 'Strikeouts', 200, 0, 600),
    ],
    outputs: [out('era', 'ERA', true), out('whip', 'WHIP'), out('k9', 'Strikeouts per 9 innings'), out('ipt', 'Innings pitched (baseball notation)')],
    calculate: (i) => {
      const outsTotal = toD(i.ip).mul(3).plus(toD(i.outs));
      if (outsTotal.isZero()) return { era: 'Enter at least one out', whip: '', k9: '', ipt: '' };
      const innings = outsTotal.div(3);
      return {
        era: fmtFixed(toD(i.er).mul(9).div(innings), 2),
        whip: fmtFixed(toD(i.h).plus(toD(i.bb)).div(innings), 2),
        k9: fmtFixed(toD(i.so).mul(9).div(innings), 2),
        ipt: `${toD(i.ip).toFixed(0)}.${toD(i.outs).toFixed(0)}`,
      };
    },
    formulaDescription:
      'ERA = 9 × earned runs ÷ innings pitched. WHIP = (hits + walks) ÷ innings pitched. K/9 = 9 × strikeouts ÷ innings pitched. Innings = (3 × full innings + extra outs) ÷ 3.',
    formulaLatex: 'ERA = \\dfrac{9 \\times ER}{IP}',
    workedExample:
      '60 earned runs over 180 innings and 1 out is 541 outs, or 180.333 innings. ERA = 540 ÷ 180.333 = 2.99, WHIP = 210 ÷ 180.333 = 1.16 and strikeouts per nine are 9.98.',
    faq: [
      { question: 'What counts as an earned run?', answer: 'A run that scores without the help of a defensive error or a passed ball. The scorer decides.' },
      {
        question: 'What is a good ERA?',
        answer: 'Below 3.00 is excellent in most eras and about 4.00 is around league average, but the league average moves with the run environment.',
      },
      { question: 'How do I write 180 and one third innings?', answer: 'Enter 180 full innings and 1 extra out. Baseball notation prints it as 180.1.' },
    ],
    scenarios: mixed(
      'earned-run-average-calculator',
      14,
      (r) => {
        const ip = Math.round(r(35, 215));
        return {
          er: Math.round(ip * (r(25, 60) / 100)),
          ip,
          outs: Math.floor(r(0, 2.99)),
          h: Math.round((ip * r(70, 110)) / 100),
          bb: Math.round(r(12, 75)),
          so: Math.round((ip * r(55, 120)) / 100),
        };
      },
      (v) => `${v.er} earned runs, ${v.ip}.${v.outs} innings`,
    ),
    introOutputs: ['era', 'whip'],
    relatedSlugs: ['batting-average-calculator', 'winning-percentage-calculator', 'average-speed-calculator'],
    checks: [
      { inputs: {}, expect: { era: '2.99', whip: '1.16', k9: '9.98', ipt: '180.1' } },
      { inputs: { er: 3, ip: 9, outs: 0, h: 6, bb: 2, so: 9 }, expect: { era: '3.00', whip: '0.89', k9: '9.00', ipt: '9.0' } },
      { inputs: { er: 1, ip: 0, outs: 1, h: 0, bb: 0, so: 0 }, expect: { era: '27.00', whip: '0.00', k9: '0.00', ipt: '0.1' } },
      { inputs: { er: 1, ip: 0, outs: 0, h: 0, bb: 0, so: 0 }, expect: { era: 'Enter at least one out' } },
    ],
  },
  {
    slug: 'winning-percentage-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Team records',
    title: 'Winning Percentage Calculator: Win Pct and Projected Wins',
    h1: 'Winning Percentage Calculator',
    metaDescription: 'Calculate a team winning percentage from wins, losses and ties, and project the wins over a full season of any length.',
    about:
      'Winning percentage is the share of games a team has won, written as a decimal in baseball, basketball and hockey standings and as a percent elsewhere. Leagues treat ties differently: football counts a tie as half a win and half a loss, while some tables ignore ties completely. Enter the record so far, choose how ties count and give the length of the season. The page returns the winning percentage, the games played and the number of wins a team on that pace would finish with.',
    inputs: [
      whole('w', 'Wins', 95, 0, 2000),
      whole('l', 'Losses', 67, 0, 2000),
      whole('t', 'Ties', 0, 0, 500),
      whole('season', 'Games in a season', 162, 1, 500),
      sel('mode', 'How ties count', 'half', [
        ['half', 'Half a win each'],
        ['ignore', 'Ignored'],
      ]),
    ],
    outputs: [
      out('pct', 'Winning percentage', true),
      out('pc', 'As a percent'),
      out('gp', 'Games played'),
      out('rec', 'Record'),
      out('proj', 'Projected wins over a full season'),
    ],
    calculate: (i) => {
      const w = toD(i.w);
      const l = toD(i.l);
      const t = toD(i.t);
      const base = i.mode === 'half' ? w.plus(l).plus(t) : w.plus(l);
      if (base.isZero()) return { pct: 'Enter at least one game', pc: '', gp: '0', rec: '', proj: '' };
      const win = i.mode === 'half' ? w.plus(t.div(2)) : w;
      const pct = win.div(base);
      return {
        pct: fmtFixed(pct, 3),
        pc: `${fmtFixed(pct.mul(100), 2)}%`,
        gp: intText(w.plus(l).plus(t)),
        rec: t.isZero() ? `${w.toFixed(0)}-${l.toFixed(0)}` : `${w.toFixed(0)}-${l.toFixed(0)}-${t.toFixed(0)}`,
        proj: fmtFixed(pct.mul(toD(i.season)), 1),
      };
    },
    formulaDescription:
      'Winning percentage = (wins + ½ × ties) ÷ (wins + losses + ties), or wins ÷ (wins + losses) when ties are ignored. Projected wins = percentage × games in the season.',
    formulaLatex: 'PCT = \\dfrac{W + \\tfrac{1}{2}T}{W + L + T}',
    workedExample:
      'A 95-67 record is 95 ÷ 162 = .586, or 58.64%, and projects to 95.0 wins over 162 games. A 10-5-1 record with ties as half wins is 10.5 ÷ 16 = .656; with ties ignored it is 10 ÷ 15 = .667.',
    faq: [
      {
        question: 'Why do some leagues ignore ties?',
        answer: 'Standings rules differ. NHL and MLB seldom have ties, while the NFL counts them as half a win.',
      },
      { question: 'How is it written?', answer: 'Baseball drops the leading zero (.586). Percent form reads 58.6%.' },
      {
        question: 'Is the projection reliable early in a season?',
        answer: 'Not very. A short record swings a lot, and a team usually drifts toward the middle of the league over a full year.',
      },
    ],
    scenarios: mixed(
      'winning-percentage-calculator',
      14,
      (r) => ({ w: Math.round(r(8, 98)), l: Math.round(r(8, 98)), t: Math.round(r(0, 3)), season: Math.round(r(15, 90)), mode: 0 }),
      () => '',
    ).map((s) => ({
      label: `${s.inputs.w}-${s.inputs.l}-${s.inputs.t} in a ${s.inputs.season}-game year`,
      inputs: { w: s.inputs.w, l: s.inputs.l, t: s.inputs.t, season: s.inputs.season, mode: 'half' },
    })),
    introOutputs: ['pct', 'proj'],
    relatedSlugs: ['batting-average-calculator', 'earned-run-average-calculator', 'percentage-calculator'],
    checks: [
      { inputs: {}, expect: { pct: '0.586', pc: '58.64%', gp: '162', rec: '95-67', proj: '95.0' } },
      { inputs: { w: 10, l: 5, t: 1, season: 17, mode: 'half' }, expect: { pct: '0.656', pc: '65.63%', gp: '16', rec: '10-5-1', proj: '11.2' } },
      { inputs: { w: 10, l: 5, t: 1, season: 17, mode: 'ignore' }, expect: { pct: '0.667', pc: '66.67%', gp: '16', proj: '11.3' } },
      { inputs: { w: 0, l: 0, t: 0 }, expect: { pct: 'Enter at least one game' } },
    ],
  },
  {
    slug: 'race-time-predictor-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Running',
    title: 'Race Time Predictor: Predict a Finish Time at Another Distance',
    h1: 'Race Time Predictor',
    metaDescription: 'Predict your finish time at a new race distance from a recent result using the Riegel formula, with pace per kilometre and per mile.',
    about:
      'Peter Riegel noticed that endurance efforts get slower per kilometre as the event gets longer, with a fatigue exponent of about 1.06, and his formula became the most widely used way to forecast a result at a new event length. Give a recent result, with its distance in kilometres and its finishing clock, then the new event length. A forecast appears at once, with the speed it implies and the splits. Fitness, course and weather decide how close reality comes.',
    inputs: [
      num('d1', 'Known race distance (km)', 5, 0.1, 500),
      whole('h', 'Known time, hours', 0, 0, 99),
      whole('m', 'Known time, minutes', 25, 0, 59),
      whole('s', 'Known time, seconds', 0, 0, 59),
      num('d2', 'Distance to predict (km)', 10, 0.1, 500),
    ],
    outputs: [out('time', 'Predicted finish time', true), out('pkm', 'Pace per km'), out('pmi', 'Pace per mile'), out('speed', 'Average speed')],
    calculate: (i) => {
      const t1 = toD(i.h).mul(3600).plus(toD(i.m).mul(60)).plus(toD(i.s));
      if (t1.isZero()) return { time: 'Enter the time of your race', pkm: '', pmi: '', speed: '' };
      const d2 = toD(i.d2);
      const t2 = t1.mul(d2.div(toD(i.d1)).pow('1.06'));
      return {
        time: clock(t2, true),
        pkm: `${clock(t2.div(d2), false)} per km`,
        pmi: `${clock(t2.div(d2).mul('1.609344'), false)} per mile`,
        speed: `${fmtFixed(d2.div(t2).mul(3600), 2)} km/h`,
      };
    },
    formulaDescription:
      'Riegel: T₂ = T₁ × (D₂ ÷ D₁)^1.06. Pace = time ÷ distance; one mile is 1.609344 km. The exponent is an average for trained runners, so a very long target distance usually runs slower than predicted.',
    formulaLatex: 'T_2 = T_1 \\left(\\dfrac{D_2}{D_1}\\right)^{1.06}',
    workedExample:
      'A 25:00 5 km is 1500 s. For 10 km the ratio is 2 and 2^1.06 = 2.0849, so T₂ = 3127 s = 0:52:07. That is 5:13 per km, 8:23 per mile and 11.51 km/h. A 1:00:00 10 km predicts 4:36:01 for a marathon.',
    faq: [
      {
        question: 'How accurate is the Riegel formula?',
        answer:
          'It works best between about 5 km and a half marathon from a well-paced race. Predicting a marathon from a 5 km usually comes out too fast without marathon training.',
      },
      {
        question: 'Why an exponent of 1.06?',
        answer: 'It is Riegel original fit to record performances. A perfectly even effort would use 1.0, and fatigue makes real times grow faster.',
      },
      { question: 'Which distances can I enter?', answer: 'Any in kilometres. Use 21.0975 for a half marathon and 42.195 for a marathon.' },
    ],
    scenarios: mixed(
      'race-time-predictor-calculator',
      22,
      (r) => ({ d1: Math.round(r(3, 12) * 2) / 2, h: 0, m: Math.round(r(17, 58)), s: Math.round(r(0, 59)), d2: Math.round(r(10, 45) * 2) / 2 }),
      (v) => `${v.d1} km, ${Number(v.m) * 60 + Number(v.s)} s, ${v.d2} km`,
    ),
    introOutputs: ['time', 'speed'],
    relatedSlugs: ['running-pace-calculator', 'average-speed-calculator', 'heart-rate-zone-calculator'],
    checks: [
      { inputs: {}, expect: { time: '0:52:07', pkm: '5:13 per km', pmi: '8:23 per mile', speed: '11.51 km/h' } },
      { inputs: { d1: 5, h: 0, m: 20, s: 0, d2: 21.0975 }, expect: { time: '1:32:00' } },
      { inputs: { d1: 10, h: 1, m: 0, s: 0, d2: 42.195 }, expect: { time: '4:36:01' } },
      { inputs: { d1: 5, h: 0, m: 0, s: 0, d2: 10 }, expect: { time: 'Enter the time of your race' } },
    ],
  },
  {
    slug: 'cooper-test-vo2-max-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Fitness testing',
    title: 'Cooper Test VO2 Max Calculator: Estimate From a 12-Minute Run',
    h1: 'Cooper Test VO2 Max Calculator',
    metaDescription: 'Estimate your VO2 max from the distance covered in the Cooper 12-minute run, with METs, miles and your average pace per kilometre.',
    about:
      'The Cooper test asks you to run or walk as far as you can in twelve minutes, ideally on a flat track. Kenneth Cooper found that the distance tracks aerobic capacity closely, and his regression turns metres covered into an estimate of VO2 max, the most oxygen your body can use per kilogram each minute. Enter the distance in metres. You get the estimated VO2 max, its value in METs, the distance in miles and the average pace. A laboratory test is the only exact measure.',
    inputs: [num('d', 'Distance covered in 12 minutes (m)', 2400, 600, 6000)],
    outputs: [out('vo2', 'Estimated VO2 max (mL/kg/min)', true), out('mets', 'METs'), out('miles', 'Distance in miles'), out('pace', 'Average pace')],
    calculate: (i) => {
      const d = toD(i.d);
      const vo2 = d.minus('504.9').div('44.73');
      return {
        vo2: fmtFixed(vo2, 1),
        mets: fmtFixed(vo2.div('3.5'), 1),
        miles: fmtFixed(d.div('1609.344'), 2),
        pace: `${clock(toD(720000).div(d), false)} per km`,
      };
    },
    formulaDescription:
      'VO2 max = (distance in metres − 504.9) ÷ 44.73, in mL per kg per minute. One MET is 3.5 mL/kg/min. Pace per km = 720 s × 1000 ÷ distance in metres.',
    formulaLatex: 'VO_2\\,max = \\dfrac{d - 504.9}{44.73}',
    workedExample:
      'Covering 2,400 m in 12 minutes gives (2400 − 504.9) ÷ 44.73 = 42.4 mL/kg/min, or 12.1 METs. That is 1.49 miles at 5:00 per km. At 3,000 m the estimate rises to 55.8.',
    faq: [
      { question: 'How should I run the test?', answer: 'Warm up, then run as far as you can in exactly 12 minutes on a flat course or track, pacing evenly.' },
      {
        question: 'How accurate is the estimate?',
        answer: 'It is a field estimate from a regression and can be off by several points for an individual. Pacing and conditions matter.',
      },
      {
        question: 'What does VO2 max tell me?',
        answer:
          'The ceiling of your aerobic engine. It is one measure of fitness, not a diagnosis, and a doctor should clear you before a hard test if you have health concerns.',
      },
    ],
    scenarios: varied('cooper-test-vo2-max-calculator', 10, [{ name: 'd', lo: 1400, hi: 3700, step: 10 }], [], (v) => `${v.d} m covered`),
    introOutputs: ['vo2', 'pace'],
    relatedSlugs: ['running-pace-calculator', 'heart-rate-zone-calculator', 'max-heart-rate-calculator'],
    checks: [
      { inputs: {}, expect: { vo2: '42.4', mets: '12.1', miles: '1.49', pace: '5:00 per km' } },
      { inputs: { d: 3000 }, expect: { vo2: '55.8', mets: '15.9', miles: '1.86', pace: '4:00 per km' } },
      { inputs: { d: 1800 }, expect: { vo2: '29.0', mets: '8.3', miles: '1.12', pace: '6:40 per km' } },
    ],
  },
  {
    slug: 'passer-rating-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'American football',
    title: 'Passer Rating Calculator: NFL Quarterback Rating',
    h1: 'Passer Rating Calculator',
    metaDescription: 'Calculate the NFL passer rating from completions, attempts, passing yards, touchdowns and interceptions, with the four components shown.',
    about:
      'The NFL passer rating combines four numbers into one score between 0 and 158.3: completion percentage, yards per attempt, touchdowns per attempt and interceptions per attempt. Each is converted to a value between 0 and 2.375, the four values are added, and the sum is scaled by 100 over 6. A rating of 158.3 is a perfect game. Enter the passing line for a game or a season to see the rating and how much each part contributes.',
    inputs: [
      whole('c', 'Completions', 300, 0, 1000),
      whole('a', 'Attempts', 450, 1, 1000),
      whole('y', 'Passing yards', 3600, -100, 10000),
      whole('td', 'Touchdown passes', 25, 0, 100),
      whole('int', 'Interceptions', 10, 0, 100),
    ],
    outputs: [
      out('rating', 'Passer rating', true),
      out('ca', 'Completion component'),
      out('ya', 'Yardage component'),
      out('tda', 'Touchdown component'),
      out('ia', 'Interception component'),
    ],
    calculate: (i) => {
      const a = toD(i.a);
      const clamp = (x: Dec): Dec => (x.lt(0) ? ZERO : x.gt('2.375') ? new D('2.375') : x);
      if (toD(i.c).gt(a)) return { rating: 'Completions cannot exceed attempts', ca: '', ya: '', tda: '', ia: '' };
      const p1 = clamp(toD(i.c).div(a).minus('0.3').mul(5));
      const p2 = clamp(toD(i.y).div(a).minus(3).mul('0.25'));
      const p3 = clamp(toD(i.td).div(a).mul(20));
      const p4 = clamp(new D('2.375').minus(toD(i.int).div(a).mul(25)));
      return {
        rating: fmtFixed(p1.plus(p2).plus(p3).plus(p4).div(6).mul(100), 1),
        ca: fmtFixed(p1, 2),
        ya: fmtFixed(p2, 2),
        tda: fmtFixed(p3, 2),
        ia: fmtFixed(p4, 2),
      };
    },
    formulaDescription:
      'a = (C ÷ A − 0.3) × 5; b = (Y ÷ A − 3) × 0.25; c = (TD ÷ A) × 20; d = 2.375 − (INT ÷ A) × 25. Each value is limited to the range 0 to 2.375. Rating = (a + b + c + d) ÷ 6 × 100.',
    formulaLatex: 'Rating = \\dfrac{a+b+c+d}{6}\\times 100',
    workedExample:
      '300 of 450 for 3,600 yards, 25 touchdowns and 10 interceptions: a = 1.83, b = 1.25, c = 1.11, d = 1.82. The sum is 6.0139, so the rating is 6.0139 ÷ 6 × 100 = 100.2. A perfect 158.3 needs 77.5% completions, 12.5 yards per attempt, a touchdown on 11.9% of passes and no interceptions.',
    faq: [
      { question: 'What is the highest possible rating?', answer: '158.3, from every component at its cap of 2.375.' },
      { question: 'Why can the rating be 0?', answer: 'Each component is floored at zero, so a game with poor numbers in all four categories scores 0.0.' },
      { question: 'Is it the same as the ESPN QBR?', answer: 'No. QBR is a different, proprietary measure. This page uses the traditional NFL formula.' },
    ],
    scenarios: mixed(
      'passer-rating-calculator',
      14,
      (r) => {
        const a = Math.round(r(18, 62));
        return { a, c: Math.round(a * (r(48, 78) / 100)), y: Math.round(a * r(5.2, 10.8)), td: Math.round(r(0, 5)), int: Math.round(r(0, 3)) };
      },
      (v) => `${v.c} of ${v.a}, ${v.y} yd`,
    ),
    introOutputs: ['rating'],
    relatedSlugs: ['batting-average-calculator', 'winning-percentage-calculator', 'percentage-calculator'],
    checks: [
      { inputs: {}, expect: { rating: '100.2', ca: '1.83', ya: '1.25', tda: '1.11', ia: '1.82' } },
      { inputs: { c: 124, a: 160, y: 2000, td: 19, int: 0 }, expect: { rating: '158.3', ca: '2.38', ya: '2.38', tda: '2.38', ia: '2.38' } },
      { inputs: { c: 10, a: 40, y: 50, td: 0, int: 4 }, expect: { rating: '0.0', ca: '0.00', ya: '0.00', tda: '0.00', ia: '0.00' } },
    ],
  },
  // ---------------------------------------------------------------- construction
  {
    slug: 'board-foot-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Lumber',
    title: 'Board Foot Calculator: Lumber Volume and Cost',
    h1: 'Board Foot Calculator',
    metaDescription:
      'Calculate the board feet in lumber from thickness, width and length, for any number of pieces, and the cost at your price per board foot.',
    about:
      'Hardwood and rough lumber are sold by the board foot, a volume of 144 cubic inches: a board one foot long, one foot wide and one inch thick. Enter the nominal thickness and width in inches, the length in feet and the number of pieces to get the board feet in each piece and in the whole order, the volume in cubic feet and the cost at your price. Use the dimensions the mill quotes, since sellers price by nominal size.',
    inputs: [
      num('t', 'Thickness (in)', 2, 0.1, 40),
      num('w', 'Width (in)', 6, 0.1, 60),
      num('l', 'Length (ft)', 8, 0.1, 40),
      whole('qty', 'Number of pieces', 10, 1, 10000),
      num('price', 'Price per board foot ($)', 4.5, 0, 10000),
    ],
    outputs: [out('each', 'Board feet per piece'), out('bf', 'Total board feet', true), out('cf', 'Cubic feet'), out('cost', 'Total cost')],
    calculate: (i) => {
      const each = toD(i.t).mul(toD(i.w)).mul(toD(i.l)).div(12);
      const bf = each.mul(toD(i.qty));
      return { each: fmtNumber(each, 2), bf: fmtNumber(bf, 2), cf: fmtNumber(bf.div(12), 3), cost: fmtCurrency(bf.mul(toD(i.price))) };
    },
    formulaDescription:
      'Board feet = thickness (in) × width (in) × length (ft) ÷ 12. One board foot = 144 cubic inches = 1/12 of a cubic foot. Cost = board feet × price.',
    formulaLatex: 'BF = \\dfrac{T \\times W \\times L}{12}',
    workedExample:
      'A 2 × 6 board 8 feet long holds 2 × 6 × 8 ÷ 12 = 8 board feet. Ten of them make 80 board feet, or 6.667 cubic feet, and at $4.50 per board foot cost $360.00.',
    faq: [
      {
        question: 'Why use nominal sizes?',
        answer: 'Lumber is priced by the size it is sold as, not the smaller size it dries and planes to, so enter the nominal dimensions for cost.',
      },
      { question: 'How many board feet are in a 2x4?', answer: 'An 8-foot 2 × 4 is 2 × 4 × 8 ÷ 12 = 5.33 board feet.' },
      { question: 'What if the length is in inches?', answer: 'Divide by 12 first, or use the formula T × W × L(in) ÷ 144.' },
    ],
    scenarios: varied(
      'board-foot-calculator',
      14,
      [
        { name: 't', lo: 0.75, hi: 8, step: 0.25 },
        { name: 'w', lo: 3, hi: 14, step: 0.5 },
        { name: 'l', lo: 4, hi: 16, step: 1 },
        { name: 'qty', lo: 2, hi: 60, step: 1 },
        { name: 'price', lo: 2, hi: 14, step: 0.25 },
      ],
      [],
      (v) => `${v.qty} boards ${v.t} by ${v.w} by ${v.l}`,
    ),
    introOutputs: ['bf', 'cost'],
    relatedSlugs: ['concrete-calculator', 'tile-calculator', 'paint-calculator'],
    checks: [
      { inputs: {}, expect: { each: '8', bf: '80', cf: '6.667', cost: '$360.00' } },
      { inputs: { t: 1, w: 12, l: 10, qty: 1, price: 3 }, expect: { each: '10', bf: '10', cf: '0.833', cost: '$30.00' } },
      { inputs: { t: 4, w: 4, l: 8, qty: 3, price: 0 }, expect: { each: '10.67', bf: '32', cf: '2.667', cost: '$0.00' } },
    ],
  },
  {
    slug: 'rafter-length-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Roofing',
    title: 'Rafter Length Calculator: Common Rafter From Span and Pitch',
    h1: 'Rafter Length Calculator',
    metaDescription:
      'Calculate the length of a common rafter from the building span, the roof pitch and the overhang, with the roof angle and the pitch factor.',
    about:
      'Framing a gable means cutting rafters that bridge the top of a wall plate and the ridge. Each one is the hypotenuse of a right triangle: half the span, plus any tail that hangs over the plate, is the base, and the height is whatever the chosen slope gains over that base. Key in the width between the outside plates, the slope written as a rise over 12, and the tail projection. The tool gives the rafter in decimal feet and in feet with inches, the angle of the roof and the multiplier used. The ridge board needs its own allowance.',
    inputs: [
      num('span', 'Building span (ft)', 24, 1, 200),
      num('pitch', 'Pitch: rise per 12 in of run (in)', 6, 0, 36),
      num('over', 'Horizontal overhang (ft)', 1, 0, 10),
    ],
    outputs: [out('len', 'Rafter length (ft)', true), out('ftin', 'Rafter length (ft and in)'), out('angle', 'Roof angle'), out('factor', 'Pitch factor')],
    calculate: (i) => {
      const pitch = toD(i.pitch);
      const factor = ONE.plus(pitch.div(12).pow(2)).sqrt();
      const run = toD(i.span).div(2).plus(toD(i.over));
      const len = run.mul(factor);
      const feet = len.floor();
      return {
        len: fmtNumber(len, 3),
        ftin: `${feet.toFixed(0)} ft ${fmtFixed(len.minus(feet).mul(12), 2)} in`,
        angle: `${fmtFixed(degrees(D.atan(pitch.div(12))), 2)}°`,
        factor: fmtNumber(factor, 4),
      };
    },
    formulaDescription: 'Pitch factor = √(1 + (rise ÷ 12)²). Rafter length = (span ÷ 2 + overhang) × pitch factor. Roof angle = arctan(rise ÷ 12).',
    formulaLatex: 'L = \\left(\\dfrac{span}{2} + overhang\\right)\\sqrt{1 + \\left(\\dfrac{rise}{12}\\right)^2}',
    workedExample:
      'A 24-foot span with a 6/12 pitch and a 1-foot overhang: the run is 12 + 1 = 13 ft and the pitch factor is √1.25 = 1.118. The rafter is 13 × 1.118 = 14.534 ft, or 14 ft 6.41 in, on a 26.57° roof.',
    faq: [
      { question: 'What does a 6/12 pitch mean?', answer: 'The roof rises 6 inches for every 12 inches it runs horizontally.' },
      { question: 'Is the ridge board included?', answer: 'No. Subtract half the ridge board thickness from the run if the rafters butt against it.' },
      { question: 'Does it cover hip and valley rafters?', answer: 'No. Those run on a diagonal and are longer, so this page is for common rafters only.' },
    ],
    scenarios: varied(
      'rafter-length-calculator',
      24,
      [
        { name: 'span', lo: 10, hi: 44, step: 1 },
        { name: 'pitch', lo: 2, hi: 14, step: 0.5 },
        { name: 'over', lo: 0, hi: 3, step: 0.25 },
      ],
      [],
      (v) => `span ${v.span} pitch ${v.pitch} over ${v.over}`,
    ),
    introOutputs: ['len'],
    relatedSlugs: ['roofing-calculator', 'square-footage-calculator', 'concrete-calculator'],
    checks: [
      { inputs: {}, expect: { len: '14.534', ftin: '14 ft 6.41 in', angle: '26.57°', factor: '1.118' } },
      { inputs: { span: 20, pitch: 12, over: 0 }, expect: { len: '14.142', ftin: '14 ft 1.71 in', angle: '45.00°', factor: '1.4142' } },
      { inputs: { span: 30, pitch: 4, over: 2 }, expect: { len: '17.92', ftin: '17 ft 11.03 in', angle: '18.43°', factor: '1.0541' } },
    ],
  },
  {
    slug: 'stair-rise-and-run-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Stairs',
    title: 'Stair Rise and Run Calculator: Risers, Treads and Stringer',
    h1: 'Stair Rise and Run Calculator',
    metaDescription: 'Work out the number of risers, the exact riser height, the total run, the stair angle and the stringer length from the total rise.',
    about:
      'To lay out a staircase, divide the total rise, the vertical distance between the two finished floors, into equal steps. Pick the riser height you would like and the page rounds to a whole number of risers, then spreads the rise evenly so every step is identical. A staircase always has one fewer tread than risers because the top floor acts as the last tread. Enter the rise, a target riser and the tread depth to get the counts, the total run, the angle and the stringer length. Check the result against your local building code.',
    inputs: [
      num('rise', 'Total rise, floor to floor (in)', 108, 1, 400),
      num('target', 'Target riser height (in)', 7, 3, 10),
      num('depth', 'Tread depth (in)', 10, 5, 20),
    ],
    outputs: [
      out('n', 'Number of risers', true),
      out('riser', 'Exact riser height (in)'),
      out('treads', 'Number of treads'),
      out('run', 'Total run (in)'),
      out('angle', 'Stair angle'),
      out('stringer', 'Stringer length (in)'),
    ],
    calculate: (i) => {
      const rise = toD(i.rise);
      let n = rise.div(toD(i.target)).toDecimalPlaces(0, D.ROUND_HALF_UP);
      if (n.lt(1)) n = ONE;
      const riser = rise.div(n);
      const treads = n.minus(1);
      const run = treads.mul(toD(i.depth));
      return {
        n: intText(n),
        riser: fmtFixed(riser, 2),
        treads: intText(treads),
        run: fmtNumber(run, 2),
        angle: `${fmtFixed(degrees(D.atan(riser.div(toD(i.depth)))), 2)}°`,
        stringer: fmtFixed(rise.pow(2).plus(run.pow(2)).sqrt(), 2),
      };
    },
    formulaDescription:
      'Risers = round(total rise ÷ target riser). Exact riser = total rise ÷ risers. Treads = risers − 1. Total run = treads × tread depth. Angle = arctan(riser ÷ tread). Stringer = √(rise² + run²).',
    formulaLatex: 'n = \\mathrm{round}\\!\\left(\\dfrac{H}{r_{target}}\\right),\\quad L = \\sqrt{H^2 + R^2}',
    workedExample:
      'A total rise of 108 in at a 7 in target gives 108 ÷ 7 = 15.4, so 15 risers of 7.2 in. That leaves 14 treads of 10 in, a 140 in run, a 35.75° angle and a stringer of √(108² + 140²) = 176.82 in.',
    faq: [
      { question: 'Why one fewer tread than risers?', answer: 'The upper floor serves as the top step, so the last riser has no tread of its own.' },
      {
        question: 'What are normal riser and tread sizes?',
        answer: 'Many residential codes limit risers to about 7.75 inches and require treads of at least 10 inches, but codes differ, so check yours.',
      },
      {
        question: 'Do I include the flooring thickness?',
        answer: 'Measure the total rise between finished floor surfaces, so it already includes any flooring.',
      },
    ],
    scenarios: varied(
      'stair-rise-and-run-calculator',
      14,
      [
        { name: 'rise', lo: 30, hi: 160, step: 1 },
        { name: 'target', lo: 6.5, hi: 7.75, step: 0.25 },
        { name: 'depth', lo: 9, hi: 12, step: 0.25 },
      ],
      [],
      (v) => `rise ${v.rise} in, riser ${v.target} in, tread ${v.depth} in`,
    ),
    introOutputs: ['n', 'riser'],
    relatedSlugs: ['rafter-length-calculator', 'concrete-calculator', 'square-footage-calculator'],
    checks: [
      { inputs: {}, expect: { n: '15', riser: '7.20', treads: '14', run: '140', angle: '35.75°', stringer: '176.82' } },
      { inputs: { rise: 56, target: 7, depth: 11 }, expect: { n: '8', riser: '7.00', treads: '7', run: '77', angle: '32.47°', stringer: '95.21' } },
      { inputs: { rise: 100, target: 7.5, depth: 10 }, expect: { n: '13', riser: '7.69', treads: '12', run: '120', angle: '37.57°', stringer: '156.20' } },
    ],
  },
  {
    slug: 'drywall-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Interior finishing',
    title: 'Drywall Calculator: How Many Sheets for a Room',
    h1: 'Drywall Calculator',
    metaDescription: 'Estimate how many drywall sheets a room needs from its size, doors, windows and waste, for 4 by 8, 4 by 10 or 4 by 12 sheets.',
    about:
      'Drywall comes in standard panels, and the number you buy depends on the wall and ceiling area minus the openings, plus an allowance for cuts and mistakes. Enter the room length, width and height, how many doors and windows it has, whether the ceiling is included, the sheet size and a waste percentage. The page assumes a door opening of 21 square feet (3 by 7 feet) and a window of 15 square feet (3 by 5 feet), then returns the area to cover and the number of whole sheets to buy.',
    inputs: [
      num('l', 'Room length (ft)', 12, 1, 100),
      num('w', 'Room width (ft)', 10, 1, 100),
      num('h', 'Ceiling height (ft)', 8, 4, 30),
      whole('doors', 'Doors', 1, 0, 30),
      whole('windows', 'Windows', 2, 0, 50),
      sel('ceiling', 'Board the ceiling too', 'yes', [
        ['yes', 'Yes'],
        ['no', 'No, walls only'],
      ]),
      sel('sheet', 'Sheet size', '32', [
        ['32', '4 ft x 8 ft'],
        ['40', '4 ft x 10 ft'],
        ['48', '4 ft x 12 ft'],
      ]),
      num('waste', 'Waste allowance (%)', 10, 0, 50),
    ],
    outputs: [
      out('walls', 'Wall area (sq ft)'),
      out('ceil', 'Ceiling area (sq ft)'),
      out('open', 'Openings (sq ft)'),
      out('total', 'Area with waste (sq ft)'),
      out('sheets', 'Sheets to buy', true),
    ],
    calculate: (i) => {
      const l = toD(i.l);
      const w = toD(i.w);
      const walls = l.plus(w).mul(2).mul(toD(i.h));
      const ceil = i.ceiling === 'yes' ? l.mul(w) : ZERO;
      const open = toD(i.doors).mul(21).plus(toD(i.windows).mul(15));
      const net = D.max(walls.plus(ceil).minus(open), ZERO);
      const total = net.mul(ONE.plus(toD(i.waste).div(100)));
      return {
        walls: fmtNumber(walls, 2),
        ceil: fmtNumber(ceil, 2),
        open: fmtNumber(open, 2),
        total: fmtNumber(total, 2),
        sheets: intText(total.div(toD(i.sheet)).ceil()),
      };
    },
    formulaDescription:
      'Walls = 2 × (length + width) × height. Ceiling = length × width. Openings = 21 sq ft per door + 15 sq ft per window. Sheets = ceiling of (area − openings) × (1 + waste) ÷ sheet area (32, 40 or 48 sq ft).',
    formulaLatex: 'N = \\left\\lceil \\dfrac{(A_{walls} + A_{ceiling} - A_{openings})(1 + w)}{A_{sheet}} \\right\\rceil',
    workedExample:
      'A 12 × 10 ft room with 8 ft walls: walls 352 sq ft, ceiling 120 sq ft, one door and two windows remove 51 sq ft. 421 sq ft plus 10% is 463.1 sq ft, and ÷ 32 = 14.47, so buy 15 sheets of 4 × 8.',
    faq: [
      {
        question: 'What size sheet should I buy?',
        answer: 'Longer sheets mean fewer joints, but 4 × 12 panels are heavy and hard to carry. 4 × 8 is the easiest to handle.',
      },
      {
        question: 'How much waste should I allow?',
        answer: 'About 10 percent is typical for a simple room, and 15 percent or more for many corners and cut-outs.',
      },
      {
        question: 'Does it include compound, tape and screws?',
        answer: 'No. This counts the panels only. Joint compound, tape and fasteners depend on the finish level you choose.',
      },
    ],
    scenarios: varied(
      'drywall-calculator',
      14,
      [
        { name: 'l', lo: 9, hi: 30, step: 1 },
        { name: 'w', lo: 8, hi: 26, step: 1 },
        { name: 'h', lo: 8, hi: 12, step: 0.5 },
        { name: 'doors', lo: 0, hi: 3, step: 1 },
        { name: 'windows', lo: 0, hi: 5, step: 1 },
      ],
      [{ name: 'sheet', options: ['32', '40', '48'] }],
      (v) => `${v.l}x${v.w}x${v.h} d${v.doors} w${v.windows}`,
    ),
    introOutputs: ['sheets', 'total'],
    relatedSlugs: ['wall-square-footage-calculator', 'paint-calculator', 'square-footage-calculator'],
    checks: [
      { inputs: {}, expect: { walls: '352', ceil: '120', open: '51', total: '463.1', sheets: '15' } },
      {
        inputs: { l: 10, w: 10, h: 8, doors: 0, windows: 0, ceiling: 'no', sheet: '32', waste: 0 },
        expect: { walls: '320', ceil: '0', open: '0', total: '320', sheets: '10' },
      },
      { inputs: { l: 10, w: 10, h: 8, doors: 0, windows: 0, ceiling: 'no', sheet: '48', waste: 0 }, expect: { total: '320', sheets: '7' } },
    ],
  },
  {
    slug: 'deck-board-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Decks',
    title: 'Deck Board Calculator: How Many Boards for a Deck',
    h1: 'Deck Board Calculator',
    metaDescription: 'Work out how many deck boards a deck needs from its size, board width, gap between boards, board length and waste.',
    about:
      'Decking is laid in rows across the width of the deck, each board running along its length, with a small gap between boards so that water drains and the wood can swell. Enter the deck length and width in feet, choose the board width, the gap and the length of board you will buy, and a waste allowance for cuts. The page counts the rows, the total board length including waste and the number of boards to purchase, along with the deck area. Joists, fasteners and the border pattern are not included.',
    inputs: [
      num('len', 'Deck length, the way boards run (ft)', 16, 1, 100),
      num('wid', 'Deck width (ft)', 12, 1, 100),
      sel('bw', 'Board width (actual)', '5.5', [
        ['5.5', '5.5 in (2x6 or 5/4x6)'],
        ['3.5', '3.5 in (2x4)'],
        ['7.25', '7.25 in (2x8)'],
      ]),
      num('gap', 'Gap between boards (in)', 0.125, 0, 1),
      sel('bl', 'Board length to buy', '8', [
        ['8', '8 ft'],
        ['10', '10 ft'],
        ['12', '12 ft'],
        ['16', '16 ft'],
        ['20', '20 ft'],
      ]),
      num('waste', 'Waste allowance (%)', 10, 0, 50),
    ],
    outputs: [out('rows', 'Rows of boards'), out('lf', 'Board length with waste (ft)'), out('boards', 'Boards to buy', true), out('area', 'Deck area (sq ft)')],
    calculate: (i) => {
      const rows = toD(i.wid)
        .mul(12)
        .div(toD(i.bw).plus(toD(i.gap)))
        .ceil();
      const lf = rows.mul(toD(i.len)).mul(ONE.plus(toD(i.waste).div(100)));
      return {
        rows: intText(rows),
        lf: fmtNumber(lf, 2),
        boards: intText(lf.div(toD(i.bl)).ceil()),
        area: fmtNumber(toD(i.len).mul(toD(i.wid)), 2),
      };
    },
    formulaDescription:
      'Rows = ceiling of (width × 12 ÷ (board width + gap)). Board length = rows × deck length × (1 + waste). Boards = ceiling of board length ÷ length of one board.',
    formulaLatex: 'rows = \\left\\lceil \\dfrac{12\\,W}{b + g} \\right\\rceil',
    workedExample:
      'A deck 16 ft long and 12 ft wide with 5.5 in boards and a 1/8 in gap: 144 ÷ 5.625 = 25.6, so 26 rows. 26 × 16 = 416 ft, plus 10% waste is 457.6 ft, and ÷ 8 ft boards gives 57.2, so buy 58 boards.',
    faq: [
      {
        question: 'Why does 2x6 decking measure 5.5 inches?',
        answer: 'Nominal lumber sizes are larger than the finished size. A 2 × 6 is actually 1.5 by 5.5 inches.',
      },
      {
        question: 'What gap should I leave?',
        answer:
          'Pressure-treated wood shrinks as it dries and often goes down with a gap of about 1/8 in, while kiln-dried and composite boards follow the maker spacing guide.',
      },
      { question: 'Does it include joists?', answer: 'No. Joists, posts and the frame are separate counts.' },
    ],
    scenarios: varied(
      'deck-board-calculator',
      14,
      [
        { name: 'len', lo: 8, hi: 32, step: 1 },
        { name: 'wid', lo: 6, hi: 20, step: 1 },
        { name: 'gap', lo: 0.0625, hi: 0.25, step: 0.0625 },
        { name: 'waste', lo: 5, hi: 15, step: 1 },
      ],
      [
        { name: 'bw', options: ['5.5', '3.5', '7.25'] },
        { name: 'bl', options: ['8', '10', '12', '16', '20'] },
      ],
      (v) => `${v.len}x${v.wid} boards ${v.bw}`,
    ),
    introOutputs: ['boards'],
    relatedSlugs: ['square-footage-calculator', 'board-foot-calculator', 'concrete-calculator'],
    checks: [
      { inputs: {}, expect: { rows: '26', lf: '457.6', boards: '58', area: '192' } },
      { inputs: { len: 10, wid: 10, bw: '3.5', gap: 0.25, bl: '10', waste: 0 }, expect: { rows: '32', lf: '320', boards: '32', area: '100' } },
      { inputs: { len: 20, wid: 8, bw: '5.5', gap: 0.125, bl: '16', waste: 5 }, expect: { rows: '18', lf: '378', boards: '24', area: '160' } },
    ],
  },
  {
    slug: 'concrete-block-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Masonry',
    title: 'Concrete Block Calculator: Blocks for a Wall and Their Cost',
    h1: 'Concrete Block Calculator',
    metaDescription:
      'Count the concrete blocks a wall needs from its length, height, openings and block size, with a waste allowance and the cost of the blocks.',
    about:
      'A masonry wall is a grid of blocks, so the count comes from dividing the wall face area by the face area of one block. Block sizes are quoted by their nominal dimensions, which already include the mortar joint, so the usual 16 by 8 inch block covers 128 square inches of wall. Enter the wall length and height, the area of any openings, the block size, a waste allowance and the price per block. You get the net area, the blocks needed with waste and the total cost of the blocks.',
    inputs: [
      num('l', 'Wall length (ft)', 40, 1, 1000),
      num('h', 'Wall height (ft)', 8, 1, 100),
      num('open', 'Openings to deduct (sq ft)', 40, 0, 10000),
      sel('size', 'Block face (nominal)', '128', [
        ['128', '16 x 8 in'],
        ['96', '16 x 6 in'],
        ['64', '16 x 4 in'],
      ]),
      num('waste', 'Waste allowance (%)', 5, 0, 50),
      num('price', 'Price per block ($)', 2.85, 0, 1000),
    ],
    outputs: [out('area', 'Net wall area (sq ft)'), out('exact', 'Blocks without waste'), out('blocks', 'Blocks to buy', true), out('cost', 'Cost of blocks')],
    calculate: (i) => {
      const area = D.max(toD(i.l).mul(toD(i.h)).minus(toD(i.open)), ZERO);
      const exact = area.mul(144).div(toD(i.size));
      const blocks = exact.mul(ONE.plus(toD(i.waste).div(100))).ceil();
      return { area: fmtNumber(area, 2), exact: fmtNumber(exact, 2), blocks: intText(blocks), cost: fmtCurrency(blocks.mul(toD(i.price))) };
    },
    formulaDescription:
      'Net area = length × height − openings. Blocks = net area × 144 ÷ block face in square inches, plus waste, rounded up. One 16 × 8 in block covers 128 sq in, so about 1.125 blocks cover each square foot.',
    formulaLatex: 'N = \\left\\lceil \\dfrac{144\\,A}{a_{block}}(1 + w) \\right\\rceil',
    workedExample:
      'A 40 × 8 ft wall has 320 sq ft; minus 40 sq ft of openings leaves 280. 280 × 144 ÷ 128 = 315 blocks, plus 5% is 330.75, so buy 331. At $2.85 each the blocks cost $943.35.',
    faq: [
      {
        question: 'Why 16 by 8 when the block measures 15.625 by 7.625?',
        answer: 'The nominal size includes a 3/8 in mortar joint, so the wall repeats every 16 by 8 inches.',
      },
      {
        question: 'Does it include mortar, rebar or fill?',
        answer: 'No. Mortar, reinforcing steel and grout fill are separate quantities and depend on your design.',
      },
      { question: 'How much waste is normal?', answer: 'About 5 percent covers breakage and cuts on a plain wall. Allow more for many corners and openings.' },
    ],
    scenarios: varied(
      'concrete-block-calculator',
      14,
      [
        { name: 'l', lo: 10, hi: 80, step: 1 },
        { name: 'h', lo: 3, hi: 12, step: 1 },
        { name: 'open', lo: 0, hi: 60, step: 5 },
        { name: 'waste', lo: 3, hi: 12, step: 1 },
        { name: 'price', lo: 1.5, hi: 4.5, step: 0.05 },
      ],
      [{ name: 'size', options: ['128', '96', '64'] }],
      (v) => `wall ${v.l} ft long by ${v.h} ft high`,
    ),
    introOutputs: ['blocks', 'cost'],
    relatedSlugs: ['concrete-calculator', 'wall-square-footage-calculator', 'gravel-calculator'],
    checks: [
      { inputs: {}, expect: { area: '280', exact: '315', blocks: '331', cost: '$943.35' } },
      { inputs: { l: 20, h: 8, open: 0, size: '64', waste: 0, price: 1.5 }, expect: { area: '160', exact: '360', blocks: '360', cost: '$540.00' } },
      { inputs: { l: 30, h: 4, open: 10, size: '96', waste: 10, price: 0 }, expect: { area: '110', exact: '165', blocks: '182', cost: '$0.00' } },
    ],
  },
  // ---------------------------------------------------------------- everyday life
  {
    slug: 'reading-time-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Time and productivity',
    title: 'Reading Time Calculator: How Long Does a Text Take to Read',
    h1: 'Reading Time Calculator',
    metaDescription: 'Estimate the reading time of an article or book from its word count and your reading speed, with slow and fast readers compared.',
    about:
      'Reading time is the word count divided by how many words you read each minute. Studies of adult silent reading on paper put the average near 238 words per minute for non-fiction, though careful study material is slower and skimming is much faster. Enter the number of words and your own speed. The page returns the time to read at your pace, the time at a slow 200 words per minute and a fast 300, and the length in 250-word pages.',
    inputs: [whole('words', 'Number of words', 2380, 1, 10000000), num('wpm', 'Your reading speed (words per minute)', 238, 20, 2000)],
    outputs: [
      out('time', 'Reading time at your speed', true),
      out('slow', 'At 200 words per minute'),
      out('fast', 'At 300 words per minute'),
      out('pages', 'Pages of 250 words'),
    ],
    calculate: (i) => {
      const words = toD(i.words);
      return {
        time: dur(words.div(toD(i.wpm)).mul(60)),
        slow: dur(words.div(200).mul(60)),
        fast: dur(words.div(300).mul(60)),
        pages: fmtNumber(words.div(250), 1),
      };
    },
    formulaDescription: 'Reading time (minutes) = words ÷ words per minute. Pages = words ÷ 250.',
    formulaLatex: 't = \\dfrac{words}{wpm}',
    workedExample:
      '2,380 words at 238 words per minute is exactly 10 minutes. At 200 words per minute it takes 11 min 54 s and at 300 it takes 7 min 56 s. The text is 9.5 pages of 250 words. A 90,000-word novel at 250 words per minute takes 6 hours.',
    faq: [
      {
        question: 'What is an average reading speed?',
        answer: 'Around 200 to 250 words per minute for adults reading non-fiction silently. Reading aloud is slower and skimming is faster.',
      },
      {
        question: 'How do I find my own speed?',
        answer: 'Time yourself reading a passage of known length at your normal pace and divide the words by the minutes.',
      },
      {
        question: 'Does it work for e-books and screens?',
        answer: 'Yes, but reading on a screen is often a little slower than on paper, so use a lower speed if you find that.',
      },
    ],
    scenarios: varied(
      'reading-time-calculator',
      14,
      [
        { name: 'words', lo: 300, hi: 120000, step: 50 },
        { name: 'wpm', lo: 150, hi: 380, step: 5 },
      ],
      [],
      (v) => `${v.words} words read at ${v.wpm} a minute`,
    ),
    introOutputs: ['time'],
    relatedSlugs: ['speaking-time-calculator', 'time-calculator', 'audiobook-speed-calculator'],
    checks: [
      { inputs: {}, expect: { time: '10 min 0 s', slow: '11 min 54 s', fast: '7 min 56 s', pages: '9.5' } },
      { inputs: { words: 90000, wpm: 250 }, expect: { time: '6 h 0 min', slow: '7 h 30 min', fast: '5 h 0 min', pages: '360' } },
      { inputs: { words: 500, wpm: 238 }, expect: { time: '2 min 6 s', slow: '2 min 30 s', fast: '1 min 40 s', pages: '2' } },
    ],
  },
  {
    slug: 'speaking-time-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Time and productivity',
    title: 'Speaking Time Calculator: Words Needed for a Speech',
    h1: 'Speaking Time Calculator',
    metaDescription: 'Work out how many words a speech or presentation needs for a given length, allowing for your speaking pace and pauses.',
    about:
      'A speaker delivers about 130 words a minute in a prepared talk, slower than the 150 or so of casual conversation, because of pauses, emphasis and breath. Turn the question around from reading time: you know how long you have been given and need to know how much to write. Enter the minutes available, your pace and the share of the time you expect to spend in pauses or on slides. The page gives the word count to aim for, the counts at a slow and a fast pace and the length in pages.',
    inputs: [
      num('min', 'Time available (minutes)', 10, 0.5, 600),
      num('wpm', 'Speaking pace (words per minute)', 130, 60, 250),
      num('pause', 'Share of time in pauses (%)', 10, 0, 60),
    ],
    outputs: [
      out('words', 'Words to write', true),
      out('slow', 'At 110 words per minute'),
      out('fast', 'At 160 words per minute'),
      out('pages', 'Pages of 500 words'),
    ],
    calculate: (i) => {
      const talk = toD(i.min).mul(ONE.minus(toD(i.pause).div(100)));
      return {
        words: intText(talk.mul(toD(i.wpm))),
        slow: intText(talk.mul(110)),
        fast: intText(talk.mul(160)),
        pages: fmtNumber(talk.mul(toD(i.wpm)).div(500), 1),
      };
    },
    formulaDescription: 'Words = minutes × (1 − pause share) × words per minute. Pages = words ÷ 500.',
    formulaLatex: 'words = t \\times (1 - p) \\times wpm',
    workedExample:
      'A 10-minute talk at 130 words per minute with 10% of the time in pauses has 9 minutes of speech: 9 × 130 = 1,170 words. At 110 words per minute it would be 990 and at 160 it would be 1,440.',
    faq: [
      {
        question: 'What speaking pace is normal?',
        answer: 'About 120 to 150 words per minute for a presentation, and a little slower for a formal speech with a large audience.',
      },
      {
        question: 'Why leave room for pauses?',
        answer: 'Pauses, laughter, slides and a drink of water all take time that no words fill, so planning for them stops you running over.',
      },
      {
        question: 'How do I count my own pace?',
        answer: 'Record yourself reading a known passage aloud as you would present it, then divide the words by the minutes.',
      },
    ],
    scenarios: varied(
      'speaking-time-calculator',
      14,
      [
        { name: 'min', lo: 2, hi: 90, step: 0.5 },
        { name: 'wpm', lo: 100, hi: 170, step: 5 },
        { name: 'pause', lo: 0, hi: 30, step: 5 },
      ],
      [],
      (v) => `${v.min} minutes at ${v.wpm} with ${v.pause}% pauses`,
    ),
    introOutputs: ['words'],
    relatedSlugs: ['reading-time-calculator', 'time-calculator', 'audiobook-speed-calculator'],
    checks: [
      { inputs: {}, expect: { words: '1170', slow: '990', fast: '1440', pages: '2.3' } },
      { inputs: { min: 5, wpm: 150, pause: 0 }, expect: { words: '750', slow: '550', fast: '800', pages: '1.5' } },
      { inputs: { min: 20, wpm: 130, pause: 25 }, expect: { words: '1950', slow: '1650', fast: '2400', pages: '3.9' } },
    ],
  },
  {
    slug: 'cost-per-mile-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Travel costs',
    title: 'Cost Per Mile Calculator: Total Cost Divided by Distance',
    h1: 'Cost Per Mile Calculator',
    metaDescription: 'Calculate the cost per mile and per kilometre of a trip, a vehicle or a delivery from the total cost and the distance travelled.',
    about:
      'Cost per mile is the total you spent divided by the miles you covered. It is the number to compare when you price a trip, claim a mileage allowance, decide between two vehicles or work out whether a delivery job pays. Add every cost that belongs to the distance, such as fuel, tolls, maintenance and depreciation, and enter the miles. You get the cost per mile, the cost per kilometre and the cost of 100 miles for a quick feel for scale.',
    inputs: [num('cost', 'Total cost ($)', 245, 0, 1e9), num('miles', 'Distance (miles)', 700, 0.1, 1e7)],
    outputs: [out('pm', 'Cost per mile', true), out('pkm', 'Cost per kilometre'), out('p100', 'Cost per 100 miles')],
    calculate: (i) => {
      const cost = toD(i.cost);
      const pm = cost.div(toD(i.miles));
      return { pm: fmtCurrency(pm), pkm: fmtCurrency(pm.div('1.609344')), p100: fmtCurrency(pm.mul(100)) };
    },
    formulaDescription: 'Cost per mile = total cost ÷ miles. Cost per kilometre = cost per mile ÷ 1.609344. Cost per 100 miles = cost per mile × 100.',
    formulaLatex: 'c = \\dfrac{total\\ cost}{miles}',
    workedExample: '$245 over 700 miles is $0.35 per mile, or $35.00 for 100 miles and $0.22 per kilometre. $1,200 over 3,000 miles is $0.40 per mile.',
    faq: [
      {
        question: 'What should I include in the total?',
        answer: 'Everything that scales with distance: fuel, oil, tyres, servicing, tolls and, for a full cost, depreciation and insurance.',
      },
      {
        question: 'How does it differ from fuel cost per mile?',
        answer: 'Fuel is only one part. Fuel per mile is price per gallon divided by miles per gallon, while this page covers whatever total you enter.',
      },
      { question: 'Can I use kilometres?', answer: 'Enter the distance in miles, or read the per-kilometre line, which converts the rate for you.' },
    ],
    scenarios: varied(
      'cost-per-mile-calculator',
      14,
      [
        { name: 'cost', lo: 30, hi: 6800, step: 5 },
        { name: 'miles', lo: 80, hi: 14500, step: 10 },
      ],
      [],
      (v) => `$${v.cost} over ${v.miles} miles`,
    ),
    introOutputs: ['pm'],
    relatedSlugs: ['trip-fuel-cost-calculator', 'mpg-calculator', 'average-speed-calculator'],
    checks: [
      { inputs: {}, expect: { pm: '$0.35', pkm: '$0.22', p100: '$35.00' } },
      { inputs: { cost: 1200, miles: 3000 }, expect: { pm: '$0.40', pkm: '$0.25', p100: '$40.00' } },
      { inputs: { cost: 90, miles: 1200 }, expect: { pm: '$0.08', pkm: '$0.05', p100: '$7.50' } },
    ],
  },
  {
    slug: 'mpg-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Travel costs',
    title: 'MPG Calculator: Fuel Economy From a Fill-Up',
    h1: 'MPG Calculator',
    metaDescription: 'Calculate miles per gallon from your odometer readings and the fuel you added, with litres per 100 km and kilometres per litre.',
    about:
      'The most honest fuel economy figure is your own. Fill the tank, note the odometer, drive normally, then fill it again and record how much fuel it took and how far you went. Enter the two odometer readings and the gallons added at the second fill-up. The page returns your miles per gallon (US gallons) and the same economy in litres per 100 kilometres and kilometres per litre, which is how most of the world quotes it, plus the miles a tank of that size would cover.',
    inputs: [
      num('start', 'Odometer at first fill-up (miles)', 45210, 0, 10000000),
      num('end', 'Odometer at second fill-up (miles)', 45530, 0, 10000000),
      num('gal', 'Fuel added at second fill-up (US gallons)', 10, 0.1, 1000),
    ],
    outputs: [
      out('mpg', 'Miles per gallon (US)', true),
      out('l100', 'Litres per 100 km'),
      out('kml', 'Kilometres per litre'),
      out('dist', 'Distance driven (miles)'),
    ],
    calculate: (i) => {
      const dist = toD(i.end).minus(toD(i.start));
      if (dist.lte(0)) return { mpg: 'The second reading must be higher than the first', l100: '', kml: '', dist: '' };
      const gal = toD(i.gal);
      const km = dist.mul('1.609344');
      const litres = gal.mul('3.785411784');
      return {
        mpg: fmtFixed(dist.div(gal), 2),
        l100: fmtFixed(litres.div(km).mul(100), 2),
        kml: fmtFixed(km.div(litres), 2),
        dist: fmtNumber(dist, 1),
      };
    },
    formulaDescription:
      'MPG = miles driven ÷ gallons used. L/100 km = litres ÷ kilometres × 100, using 1 US gallon = 3.785411784 litres and 1 mile = 1.609344 km. km/L = kilometres ÷ litres.',
    formulaLatex: 'MPG = \\dfrac{miles}{gallons}',
    workedExample:
      'Odometer readings of 45,210 and 45,530 mean 320 miles, and 10 gallons were added, so the car does 32.00 MPG. In metric terms that is 7.35 litres per 100 km, or 13.60 kilometres per litre.',
    faq: [
      {
        question: 'Why fill to the same point each time?',
        answer:
          'Fuel pumps cut off at slightly different levels, so the cleanest figure comes from filling the same way both times and averaging several tanks.',
      },
      {
        question: 'Is this a US or an imperial gallon?',
        answer: 'US gallons (3.785 litres). An imperial gallon is 4.546 litres, so the same car shows a higher MPG on that scale.',
      },
      {
        question: 'What is a good figure?',
        answer: 'Around 25 to 35 MPG is common for a modern petrol car. Your result varies with speed, load, weather and driving style.',
      },
    ],
    scenarios: mixed(
      'mpg-calculator',
      14,
      (r) => {
        const start = Math.round(r(1000, 190000));
        const dist = Math.round(r(160, 540));
        return { start, end: start + dist, gal: Math.round((dist / r(18, 45)) * 10) / 10 };
      },
      (v) => `${v.end - v.start} on ${v.gal}`,
    ),
    introOutputs: ['mpg', 'l100'],
    relatedSlugs: ['fuel-economy-converter', 'cost-per-mile-calculator', 'trip-fuel-cost-calculator'],
    checks: [
      { inputs: {}, expect: { mpg: '32.00', l100: '7.35', kml: '13.60', dist: '320' } },
      { inputs: { start: 0, end: 450, gal: 15 }, expect: { mpg: '30.00', l100: '7.84', kml: '12.75', dist: '450' } },
      { inputs: { start: 1000, end: 1100, gal: 4 }, expect: { mpg: '25.00', l100: '9.41', kml: '10.63', dist: '100' } },
      { inputs: { start: 500, end: 400, gal: 4 }, expect: { mpg: 'The second reading must be higher than the first' } },
    ],
  },
  {
    slug: 'dilution-ratio-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Home and cleaning',
    title: 'Dilution Ratio Calculator: Concentrate and Water Amounts',
    h1: 'Dilution Ratio Calculator',
    metaDescription:
      'Work out how much concentrate and how much water to mix for a dilution ratio such as 1:10, for any final volume, with the resulting strength.',
    about:
      'Cleaners, car-care products, garden sprays, hair dyes and concentrates of all kinds say how much to dilute them as a ratio, such as 1:10. Read it as one part concentrate to ten parts water, which makes eleven parts in total. Enter the number of parts of water and the final volume you want in any unit. The page returns the amount of concentrate, the amount of water and the strength of the mixture as a share of the concentrate. Always follow the safety instructions on the product label.',
    inputs: [num('parts', 'Parts of water per 1 part concentrate', 10, 0, 10000), num('vol', 'Final volume wanted (any unit, such as mL)', 500, 0.001, 1e9)],
    outputs: [out('conc', 'Concentrate to use', true), out('water', 'Water to add'), out('strength', 'Strength of the mix')],
    calculate: (i) => {
      const parts = toD(i.parts);
      const vol = toD(i.vol);
      const total = ONE.plus(parts);
      return { conc: fmtNumber(vol.div(total), 2), water: fmtNumber(vol.mul(parts).div(total), 2), strength: `${fmtNumber(ONE.div(total).mul(100), 2)}%` };
    },
    formulaDescription: 'For a ratio 1:N, concentrate = volume ÷ (1 + N), water = volume × N ÷ (1 + N), and strength = 100 ÷ (1 + N) percent.',
    formulaLatex: 'V_{conc} = \\dfrac{V}{1 + N}',
    workedExample:
      'A 1:10 dilution to make 500 mL needs 500 ÷ 11 = 45.45 mL of concentrate and 454.55 mL of water, and the mix is 9.09% concentrate. A 1:4 mix of 1,000 mL is 200 mL concentrate and 800 mL water, 20% strength.',
    faq: [
      {
        question: 'Does 1:10 mean 11 parts in total?',
        answer:
          'Yes in this page: one part of product plus ten parts of water. Some labels write 1:10 to mean one part in ten total, so check the product wording.',
      },
      { question: 'Does the unit matter?', answer: 'No. The answer is in the same unit you enter, whether millilitres, ounces, litres or cups.' },
      { question: 'Can I dilute to a percentage?', answer: 'Yes. A 10% solution is a 1:9 ratio, because the concentrate is one part in ten in total.' },
    ],
    scenarios: varied(
      'dilution-ratio-calculator',
      14,
      [
        { name: 'parts', lo: 1, hi: 60, step: 1 },
        { name: 'vol', lo: 100, hi: 5000, step: 25 },
      ],
      [],
      (v) => `1:${v.parts} making ${v.vol} units`,
    ),
    introOutputs: ['conc', 'water'],
    relatedSlugs: ['unit-price-calculator', 'percentage-calculator', 'mulch-calculator'],
    checks: [
      { inputs: {}, expect: { conc: '45.45', water: '454.55', strength: '9.09%' } },
      { inputs: { parts: 4, vol: 1000 }, expect: { conc: '200', water: '800', strength: '20%' } },
      { inputs: { parts: 1, vol: 250 }, expect: { conc: '125', water: '125', strength: '50%' } },
    ],
  },
  // ---------------------------------------------------------------- other
  {
    slug: 'meeting-cost-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Work',
    title: 'Meeting Cost Calculator: What a Meeting Costs in Time and Pay',
    h1: 'Meeting Cost Calculator',
    metaDescription:
      'Estimate what a meeting costs from the number of attendees, their average hourly cost and the length, per meeting, per month and per year.',
    about:
      'A meeting spends the paid time of everyone in the room. Multiply the number of attendees by their average hourly cost and the length of the meeting and you have its price, which makes it easier to ask whether each one is worth it. Enter the number of people, the average hourly cost of an attendee including overheads if you know them, the minutes and how many times a month the meeting repeats. The page returns the cost of one meeting, the cost per minute, the monthly bill and the cost over a year.',
    inputs: [
      whole('people', 'Attendees', 8, 1, 10000),
      num('rate', 'Average cost per attendee per hour ($)', 45, 0, 100000),
      num('min', 'Length of the meeting (minutes)', 60, 1, 1440),
      num('per', 'Meetings per month', 4, 0, 200),
    ],
    outputs: [out('one', 'Cost of one meeting', true), out('minute', 'Cost per minute'), out('month', 'Cost per month'), out('year', 'Cost per year')],
    calculate: (i) => {
      const hours = toD(i.min).div(60);
      const one = toD(i.people).mul(toD(i.rate)).mul(hours);
      const month = one.mul(toD(i.per));
      return { one: fmtCurrency(one), minute: fmtCurrency(one.div(toD(i.min))), month: fmtCurrency(month), year: fmtCurrency(month.mul(12)) };
    },
    formulaDescription:
      'Cost of one meeting = attendees × hourly cost × minutes ÷ 60. Cost per minute = cost ÷ minutes. Monthly cost = cost × meetings per month. Yearly cost = monthly cost × 12.',
    formulaLatex: 'C = n \\times r \\times \\dfrac{t}{60}',
    workedExample:
      'Eight people at $45 an hour in a 60-minute meeting cost 8 × 45 × 1 = $360.00, or $6.00 a minute. Held four times a month it is $1,440.00, and $17,280.00 over a year.',
    faq: [
      {
        question: 'What hourly cost should I use?',
        answer: 'Salary divided by the hours worked in a year is a start. Adding benefits and overheads gives a fuller figure, often 1.2 to 1.4 times pay.',
      },
      {
        question: 'Does it count the cost of switching tasks?',
        answer: 'No. Interruptions and lost focus add to the real price but are hard to measure, so this is a floor, not a ceiling.',
      },
      {
        question: 'Why work out the cost at all?',
        answer: 'Seeing the price makes it easier to shorten a meeting, cut the invite list or replace a recurring meeting with a message.',
      },
    ],
    scenarios: varied(
      'meeting-cost-calculator',
      14,
      [
        { name: 'people', lo: 2, hi: 40, step: 1 },
        { name: 'rate', lo: 15, hi: 160, step: 5 },
        { name: 'min', lo: 10, hi: 150, step: 5 },
        { name: 'per', lo: 1, hi: 22, step: 1 },
      ],
      [],
      (v) => `${v.people} people for ${v.min} minutes, ${v.per} times a month`,
    ),
    introOutputs: ['one', 'year'],
    relatedSlugs: ['time-calculator', 'hours-calculator', 'weighted-average-calculator'],
    checks: [
      { inputs: {}, expect: { one: '$360.00', minute: '$6.00', month: '$1,440.00', year: '$17,280.00' } },
      { inputs: { people: 3, rate: 100, min: 30, per: 2 }, expect: { one: '$150.00', minute: '$5.00', month: '$300.00', year: '$3,600.00' } },
      { inputs: { people: 5, rate: 60, min: 20, per: 10 }, expect: { one: '$100.00', minute: '$5.00', month: '$1,000.00', year: '$12,000.00' } },
    ],
  },
  {
    slug: 'audiobook-speed-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Media time',
    title: 'Audiobook Speed Calculator: Listening Time at Faster Speeds',
    h1: 'Audiobook Speed Calculator',
    metaDescription:
      'Work out how long an audiobook takes at 1.25x, 1.5x, 2x or any playback speed, how much time you save and how many days it takes to finish.',
    about:
      'Narration apps let you speed up playback, and each notch saves real listening time: at 1.5 times, a book finishes in two thirds of its printed running time. Type the length shown in your library, pick a playback rate and say how long you listen on a typical day. The result shows the new running time, the time you save against normal playback and the number of days to reach the last chapter.',
    inputs: [
      whole('h', 'Book length, hours', 10, 0, 200),
      whole('m', 'Book length, minutes', 30, 0, 59),
      sel('speed', 'Playback speed', '1.5', [
        ['1', '1x'],
        ['1.25', '1.25x'],
        ['1.5', '1.5x'],
        ['1.75', '1.75x'],
        ['2', '2x'],
        ['2.5', '2.5x'],
        ['3', '3x'],
      ]),
      num('daily', 'Hours you listen per day', 1.5, 0.1, 24),
    ],
    outputs: [out('time', 'Listening time at this speed', true), out('saved', 'Time saved'), out('days', 'Days to finish')],
    calculate: (i) => {
      const total = toD(i.h).mul(60).plus(toD(i.m));
      const at = total.div(toD(i.speed));
      return { time: hm(at), saved: hm(total.minus(at)), days: intText(at.div(toD(i.daily).mul(60)).ceil()) };
    },
    formulaDescription:
      'Listening time = book length ÷ playback speed. Time saved = book length − listening time. Days = ceiling of listening time ÷ daily listening time.',
    formulaLatex: 't = \\dfrac{L}{s}',
    workedExample:
      'A 10 h 30 min book is 630 minutes. At 1.5x it takes 630 ÷ 1.5 = 420 minutes, or 7 h 0 min, saving 3 h 30 min. Listening 1.5 hours a day finishes it in 420 ÷ 90 = 4.67, so 5 days.',
    faq: [
      {
        question: 'Is 1.5x comprehension-friendly?',
        answer:
          'Many listeners find 1.25x to 1.5x comfortable for narration, and faster speeds suit familiar material. Dense non-fiction usually needs a lower speed.',
      },
      {
        question: 'Does the saving grow with speed?',
        answer: 'It grows but with diminishing returns: 1.5x saves a third of the time and 2x saves half, while 3x saves two thirds.',
      },
      { question: 'Where do I find the length?', answer: 'The store page or the player shows it in hours and minutes. Enter it exactly as shown.' },
    ],
    scenarios: mixed(
      'audiobook-speed-calculator',
      14,
      (r) => ({ h: Math.round(r(3, 38)), m: Math.round(r(0, 59)), speed: Math.floor(r(0, 6.99)), daily: Math.round(r(0.5, 4) * 4) / 4 }),
      () => '',
    ).map((s) => {
      const speeds = ['1', '1.25', '1.5', '1.75', '2', '2.5', '3'];
      return {
        label: `${Number(s.inputs.h) * 60 + Number(s.inputs.m)} at ${speeds[Number(s.inputs.speed)]}x daily ${s.inputs.daily}`,
        inputs: { h: s.inputs.h, m: s.inputs.m, speed: speeds[Number(s.inputs.speed)], daily: s.inputs.daily },
      };
    }),
    introOutputs: ['time', 'saved'],
    relatedSlugs: ['reading-time-calculator', 'time-calculator', 'speaking-time-calculator'],
    checks: [
      { inputs: {}, expect: { time: '7 h 0 min', saved: '3 h 30 min', days: '5' } },
      { inputs: { h: 12, m: 0, speed: '2', daily: 1 }, expect: { time: '6 h 0 min', saved: '6 h 0 min', days: '6' } },
      { inputs: { h: 8, m: 20, speed: '1.25', daily: 2 }, expect: { time: '6 h 40 min', saved: '1 h 40 min', days: '4' } },
    ],
  },
  {
    slug: 'binge-watching-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Media time',
    title: 'Binge Watching Calculator: How Long Does a Series Take',
    h1: 'Binge Watching Calculator',
    metaDescription:
      'Work out how many hours a TV series takes to watch from the episode count and length, and how many days it takes at your daily viewing time.',
    about:
      'Before you press play on a new show, it helps to know how much of your life it will swallow. The running time is the number of episodes multiplied by the length of one, and this page turns that into hours, into whole days of the clock and into the evenings it will occupy. Enter the episode count, the length of an episode and your usual nightly viewing. Combine several seasons by adding their episodes together.',
    inputs: [
      whole('eps', 'Number of episodes', 62, 1, 5000),
      num('len', 'Minutes per episode', 45, 1, 600),
      num('daily', 'Hours you watch per day', 2.5, 0.1, 24),
    ],
    outputs: [out('total', 'Total viewing time', true), out('days24', 'In full 24-hour days'), out('days', 'Days to finish at your pace')],
    calculate: (i) => {
      const minutes = toD(i.eps).mul(toD(i.len));
      return {
        total: hm(minutes),
        days24: fmtFixed(minutes.div(1440), 2),
        days: intText(minutes.div(toD(i.daily).mul(60)).ceil()),
      };
    },
    formulaDescription:
      'Total minutes = episodes × minutes per episode. Days at your pace = ceiling of total minutes ÷ (daily hours × 60). Full days = total minutes ÷ 1,440.',
    formulaLatex: 'T = n \\times \\ell',
    workedExample:
      '62 episodes of 45 minutes are 2,790 minutes, or 46 h 30 min. That is 1.94 full days of 24 hours. At 2.5 hours a day it takes 46.5 ÷ 2.5 = 18.6, so 19 days.',
    faq: [
      {
        question: 'Do I count the credits?',
        answer: 'Use the runtime shown by the service, which includes credits. Skipping intros and recaps shortens the real time a little.',
      },
      {
        question: 'How do I add several seasons?',
        answer: 'Add the episodes of all the seasons together, or use the average episode length for the whole series.',
      },
      { question: 'Can it work for films?', answer: 'Yes. Enter the number of films as episodes and the average runtime in minutes.' },
    ],
    scenarios: varied(
      'binge-watching-calculator',
      14,
      [
        { name: 'eps', lo: 6, hi: 260, step: 1 },
        { name: 'len', lo: 20, hi: 70, step: 1 },
        { name: 'daily', lo: 0.5, hi: 6, step: 0.25 },
      ],
      [],
      (v) => `${v.eps} by ${v.len} daily ${v.daily}`,
    ),
    introOutputs: ['total', 'days24'],
    relatedSlugs: ['audiobook-speed-calculator', 'time-calculator', 'hours-calculator'],
    checks: [
      { inputs: {}, expect: { total: '46 h 30 min', days24: '1.94', days: '19' } },
      { inputs: { eps: 10, len: 50, daily: 2 }, expect: { total: '8 h 20 min', days24: '0.35', days: '5' } },
      { inputs: { eps: 8, len: 30, daily: 4 }, expect: { total: '4 h 0 min', days24: '0.17', days: '1' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
