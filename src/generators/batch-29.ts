import { numberField, numberListField, parseNumberList, selectField } from '../lib/calc-utils';
import { D, toD, type Dec } from '../lib/decimal';
import { fmtFixed } from '../lib/format';
import { defineCalculator, type Spec } from '../lib/spec';
import { varied } from '../lib/spec-helpers';
import type { CalculatorConfig, Scenario } from '../lib/types';

/**
 * Catalog batch 29: statistics and probability (test statistics for means and proportions, normal, exponential and
 * hypergeometric values, Bayes, sample size, intervals, regression summaries, ANOVA, moving averages) and
 * construction quantity estimating (flooring, gutters, insulation, stringers, joists, balusters, board and batten,
 * siding, fence panels, pavers, sheet goods, asphalt). Quantity and layout arithmetic only: no loads, spans or code
 * checks. All figures are decimal.js. The normal distribution comes from the error-function series. Tier 3, so none
 * is live until the cohort gate opens.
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
const sel = (name: string, label: string, def: string, options: [string, string][]) => ({
  name,
  label,
  type: 'select' as const,
  default: def,
  unitOptions: options.map(([value, text]) => ({ value, label: text })),
  validator: selectField(options.map(([value]) => value) as [string, ...string[]]),
});
const out = (name: string, label: string, highlight = false) => ({ name, label, format: 'text' as const, ...(highlight ? { highlight: true } : {}) });
const say = (keys: string[], message: string): Record<string, string> => Object.fromEntries(keys.map((k) => [k, message]));
const CONF: [string, string][] = [
  ['90', '90 percent'],
  ['95', '95 percent'],
  ['99', '99 percent'],
];
const Z_CRIT: Record<string, string> = { '90': '1.6448536269514722', '95': '1.959963984540054', '99': '2.5758293035489004' };
const TAILS: [string, string][] = [
  ['two', 'Two-tailed (different from)'],
  ['left', 'Left-tailed (smaller than)'],
  ['right', 'Right-tailed (larger than)'],
];

const ONE = D(1);
const SQRT2 = D(2).sqrt();
/** Error function by its Maclaurin series; exact to far more than the digits shown for |x| up to about 6. */
const erf = (x: Dec): Dec => {
  let term = x;
  let sum = x;
  const x2 = x.mul(x);
  for (let k = 1; k < 260; k++) {
    term = term.mul(x2).neg().div(k);
    sum = sum.plus(term.div(2 * k + 1));
  }
  return sum.mul(2).div(D.acos(-1).sqrt());
};
/** Standard normal distribution function, clamped beyond 8 standard deviations (error below 1e-15). */
const phi = (z: Dec): Dec => (z.gt(8) ? ONE : z.lt(-8) ? D(0) : ONE.plus(erf(z.div(SQRT2))).div(2));
/** Upper tail of the standard normal. */
const tail = (z: Dec): Dec => phi(z.neg());
/** Inverse of phi by bisection between -8 and 8. */
const invPhi = (p: Dec): Dec => {
  let lo = D(-8);
  let hi = D(8);
  for (let k = 0; k < 60; k++) {
    const mid = lo.plus(hi).div(2);
    if (phi(mid).lt(p)) lo = mid;
    else hi = mid;
  }
  return lo.plus(hi).div(2);
};
const pct4 = (x: Dec): string => `${fmtFixed(x.mul(100), 4)}%`;
const pct2 = (x: Dec): string => `${fmtFixed(x.mul(100), 2)}%`;
const ceilText = (x: Dec): string => fmtFixed(x.ceil(), 0);
const pTail = (z: Dec, mode: string): Dec => (mode === 'left' ? phi(z) : mode === 'right' ? tail(z) : tail(z.abs()).mul(2));
const verdict = (p: Dec): string => (p.lt('0.05') ? 'Reject the null hypothesis at 5%' : 'Do not reject the null hypothesis at 5%');
const SAME_COUNT = 'Successes cannot exceed the sample size';

export const SPECS: Spec[] = [
  // ================================================================ statistics and probability
  {
    slug: 't-statistic-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Hypothesis tests',
    title: 'T-Statistic Calculator for a Single Sample Mean',
    h1: 'T-Statistic Calculator',
    metaDescription:
      'Turn a sample mean, a claimed population mean, the sample standard deviation and the sample size into a t-statistic with its degrees of freedom.',
    about:
      'When the population spread is unknown and you only have a small batch of measurements, the gap between your average and a claimed value is judged with a t-statistic. It divides that gap by the standard error, which comes from the sample standard deviation. Fill in the sample average, the value being tested against, the sample standard deviation and the number of observations. The page returns the t-statistic, the standard error, the degrees of freedom and a standardised size of the gap.',
    inputs: [
      num('xbar', 'Sample mean', 52.4, -1000000000, 1000000000),
      num('mu0', 'Hypothesised mean', 50, -1000000000, 1000000000),
      num('s', 'Sample standard deviation', 6.8, 0.0001, 1000000000),
      whole('n', 'Sample size', 25, 2, 1000000),
    ],
    outputs: [
      out('t', 't-statistic', true),
      out('se', 'Standard error of the mean'),
      out('df', 'Degrees of freedom'),
      out('diff', 'Difference from the hypothesised mean'),
      out('d', 'Gap in standard deviations'),
    ],
    calculate: (i) => {
      const s = toD(i.s);
      const n = toD(i.n);
      const diff = toD(i.xbar).minus(toD(i.mu0));
      const se = s.div(n.sqrt());
      return { t: fmtFixed(diff.div(se), 4), se: fmtFixed(se, 4), df: fmtFixed(n.minus(1), 0), diff: fmtFixed(diff, 4), d: fmtFixed(diff.div(s), 3) };
    },
    formulaDescription:
      'Standard error SE = s ÷ √n. The t-statistic is t = (x̄ − μ0) ÷ SE, with n − 1 degrees of freedom. The last output divides the gap by s alone.',
    formulaLatex: 't = \\dfrac{\\bar{x}-\\mu_0}{s/\\sqrt{n}}',
    workedExample:
      'Twenty-five readings average 52.4 against a claimed 50, with s = 6.8. The standard error is 6.8 ÷ 5 = 1.3600, so t = 2.4 ÷ 1.36 = 1.7647 on 24 degrees of freedom. The gap is 0.353 standard deviations.',
    faq: [
      {
        question: 'When is a t-statistic used instead of a z-statistic?',
        answer: 'When the population standard deviation is unknown and you estimate it from the sample, which is the usual situation with small samples.',
      },
      {
        question: 'How do I turn t into a p-value?',
        answer:
          'Compare it with the t distribution for the stated degrees of freedom, using a table or software. This page stops at the statistic and the degrees of freedom.',
      },
      {
        question: 'What does a negative t mean?',
        answer: 'The sample mean is below the hypothesised mean. The size of t matters for the strength of evidence, the sign only gives direction.',
      },
    ],
    scenarios: varied(
      't-statistic-calculator',
      7,
      [
        { name: 'xbar', lo: 20, hi: 400, step: 0.1 },
        { name: 'mu0', lo: 20, hi: 400, step: 0.5 },
        { name: 's', lo: 1.5, hi: 40, step: 0.1 },
        { name: 'n', lo: 4, hi: 160, step: 1 },
      ],
      [],
      (v) => `batch of ${v.n} averaging ${v.xbar} vs ${v.mu0}`,
    ),
    introOutputs: ['t'],
    relatedSlugs: ['standard-error-calculator', 'one-sample-z-test-calculator', 'cohens-d-calculator'],
    checks: [
      { inputs: {}, expect: { t: '1.7647', se: '1.3600', df: '24', diff: '2.4000', d: '0.353' } },
      { inputs: { xbar: 47.1, mu0: 50, s: 9.5, n: 12 }, expect: { t: '-1.0575', se: '2.7424', df: '11', diff: '-2.9000', d: '-0.305' } },
      { inputs: { n: 2, s: 1.2, xbar: 3.4, mu0: 1.1 }, expect: { t: '2.7106', se: '0.8485', df: '1', diff: '2.3000', d: '1.917' } },
      { inputs: { xbar: 50, mu0: 50 }, expect: { t: '0.0000', se: '1.3600', df: '24', diff: '0.0000', d: '0.000' } },
      { inputs: { xbar: 180.25, mu0: 176, s: 14.2, n: 400 }, expect: { t: '5.9859', se: '0.7100', df: '399', diff: '4.2500', d: '0.299' } },
    ],
  },
  {
    slug: 'one-sample-z-test-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Hypothesis tests',
    title: 'One-Sample Z-Test Calculator with Known Population Spread',
    h1: 'One-Sample Z-Test Calculator',
    metaDescription:
      'Run a z-test on a sample mean when the population standard deviation is known: z-score, standard error, p-value and a 5 percent decision.',
    about:
      'A z-test fits the situation where the population standard deviation is known from long experience, such as a production line with a stable spread. You compare the average of a fresh sample with the long-run target. Enter the sample average, the target, the known standard deviation, the sample size and whether your claim is two-sided or one-sided. The page works out the standard error, the z-score and the matching p-value, and states the decision at the 5 percent level.',
    inputs: [
      num('xbar', 'Sample mean', 103.2, -1000000000, 1000000000),
      num('mu0', 'Population mean under the null hypothesis', 100, -1000000000, 1000000000),
      num('sigma', 'Known population standard deviation', 15, 0.0001, 1000000000),
      whole('n', 'Sample size', 64, 1, 100000000),
      sel('tail', 'Alternative hypothesis', 'two', TAILS),
    ],
    outputs: [out('z', 'z-score', true), out('se', 'Standard error'), out('p', 'p-value'), out('decision', 'Decision at 5 percent')],
    calculate: (i) => {
      const se = toD(i.sigma).div(toD(i.n).sqrt());
      const z = toD(i.xbar).minus(toD(i.mu0)).div(se);
      const p = pTail(z, String(i.tail));
      return { z: fmtFixed(z, 4), se: fmtFixed(se, 4), p: fmtFixed(p, 6), decision: verdict(p) };
    },
    formulaDescription:
      'SE = σ ÷ √n and z = (x̄ − μ0) ÷ SE. Left-tailed p = Φ(z), right-tailed p = 1 − Φ(z), two-tailed p = 2 × (1 − Φ(|z|)), with Φ the standard normal distribution function.',
    formulaLatex: 'z = \\dfrac{\\bar{x}-\\mu_0}{\\sigma/\\sqrt{n}}',
    workedExample:
      'A sample of 64 averages 103.2 where the target is 100 and σ = 15. SE = 15 ÷ 8 = 1.8750 and z = 3.2 ÷ 1.875 = 1.7067. The two-tailed p-value is 0.087884, so the null hypothesis is not rejected at 5 percent. A right-tailed claim gives 0.043942 and is rejected.',
    faq: [
      {
        question: 'Is a one-tailed or two-tailed test right for me?',
        answer: 'Use one-tailed only when you decided, before seeing the data, that a change in just one direction matters. Otherwise use two-tailed.',
      },
      {
        question: 'What if I do not know the population standard deviation?',
        answer: 'Use the t-statistic version with the sample standard deviation. The z-test assumes the spread is known, not estimated.',
      },
      {
        question: 'Does not rejecting the null prove it is true?',
        answer: 'No. It only says this sample does not give strong enough evidence against it at the chosen level.',
      },
    ],
    scenarios: varied(
      'one-sample-z-test-calculator',
      7,
      [
        { name: 'xbar', lo: 30, hi: 900, step: 0.1 },
        { name: 'mu0', lo: 30, hi: 900, step: 1 },
        { name: 'sigma', lo: 2, hi: 90, step: 0.5 },
        { name: 'n', lo: 9, hi: 400, step: 1 },
      ],
      [{ name: 'tail', options: ['two', 'left', 'right'] }],
      (v) => `${v.tail} test, ${v.n} units at ${v.xbar}`,
    ),
    introOutputs: ['p'],
    relatedSlugs: ['p-value-calculator', 't-statistic-calculator', 'z-score-calculator'],
    checks: [
      { inputs: {}, expect: { z: '1.7067', se: '1.8750', p: '0.087884', decision: 'Do not reject the null hypothesis at 5%' } },
      { inputs: { tail: 'right' }, expect: { z: '1.7067', se: '1.8750', p: '0.043942', decision: 'Reject the null hypothesis at 5%' } },
      { inputs: { tail: 'left' }, expect: { z: '1.7067', se: '1.8750', p: '0.956058', decision: 'Do not reject the null hypothesis at 5%' } },
      {
        inputs: { xbar: 96.1, tail: 'left', sigma: 11, n: 40 },
        expect: { z: '-2.2423', se: '1.7393', p: '0.012470', decision: 'Reject the null hypothesis at 5%' },
      },
      { inputs: { xbar: 100, tail: 'two' }, expect: { z: '0.0000', se: '1.8750', p: '1.000000', decision: 'Do not reject the null hypothesis at 5%' } },
      {
        inputs: { xbar: 51.5, mu0: 50, sigma: 4, n: 200, tail: 'two' },
        expect: { z: '5.3033', se: '0.2828', p: '0.000000', decision: 'Reject the null hypothesis at 5%' },
      },
    ],
  },
  {
    slug: 'one-proportion-z-test-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Hypothesis tests',
    title: 'One-Proportion Z-Test Calculator: Is a Rate Different from a Claim?',
    h1: 'One-Proportion Z-Test Calculator',
    metaDescription:
      'Compare an observed count of successes with a claimed proportion using the z-test for one proportion: sample rate, standard error, z and p-value.',
    about:
      'Someone claims that 55 percent of customers renew, or that a coin lands heads half the time, and you have counts that may or may not agree. This test measures how far the observed share sits from the claim in units of the standard error that the claim itself implies. Enter the number of successes, the number of trials and the claimed percentage. The page shows the observed share, the standard error under the claim, the z-score and a two-sided p-value.',
    inputs: [whole('x', 'Successes', 118, 0, 100000000), whole('n', 'Trials', 200, 1, 100000000), num('p0', 'Claimed proportion (%)', 55, 0.01, 99.99)],
    outputs: [out('phat', 'Observed share', true), out('se', 'Standard error under the claim'), out('z', 'z-score'), out('p', 'Two-sided p-value')],
    calculate: (i) => {
      const x = toD(i.x);
      const n = toD(i.n);
      if (x.gt(n)) return say(['phat', 'se', 'z', 'p'], SAME_COUNT);
      const ph = x.div(n);
      const p0 = toD(i.p0).div(100);
      const se = p0.mul(ONE.minus(p0)).div(n).sqrt();
      const z = ph.minus(p0).div(se);
      return { phat: pct2(ph), se: fmtFixed(se, 5), z: fmtFixed(z, 4), p: fmtFixed(tail(z.abs()).mul(2), 6) };
    },
    formulaDescription:
      'p̂ = x ÷ n. Standard error under the claim SE = √(p0 (1 − p0) ÷ n). z = (p̂ − p0) ÷ SE and the two-sided p-value is 2 × (1 − Φ(|z|)). The normal approximation works best when n p0 and n (1 − p0) are both at least 10.',
    formulaLatex: 'z = \\dfrac{\\hat{p}-p_0}{\\sqrt{p_0(1-p_0)/n}}',
    workedExample:
      'In 200 trials there are 118 successes, so p̂ = 59.00 percent against a claim of 55 percent. SE = √(0.55 × 0.45 ÷ 200) = 0.03518, giving z = 1.1371 and a two-sided p-value of 0.255509, which is weak evidence against the claim.',
    faq: [
      {
        question: 'Why does the standard error use the claimed proportion?',
        answer: 'A test asks what would be expected if the claim were true, so the spread is computed from the claimed rate, not from the observed one.',
      },
      {
        question: 'When is the normal approximation unreliable?',
        answer:
          'With few trials or a rate very close to 0 or 100 percent, where fewer than about 10 successes or failures are expected. An exact binomial test suits those cases.',
      },
      { question: 'Can I get a one-sided answer?', answer: 'Yes. Halve the p-value if the observed share lies in the direction you predicted in advance.' },
    ],
    scenarios: varied(
      'one-proportion-z-test-calculator',
      7,
      [
        { name: 'x', lo: 8, hi: 90, step: 1 },
        { name: 'n', lo: 120, hi: 900, step: 5 },
        { name: 'p0', lo: 3, hi: 30, step: 0.5 },
      ],
      [],
      (v) => `${v.x} of ${v.n} vs claim ${v.p0}`,
    ),
    introOutputs: ['z'],
    relatedSlugs: ['two-proportion-z-test-calculator', 'wilson-score-interval-calculator', 'binomial-probability-calculator'],
    checks: [
      { inputs: {}, expect: { phat: '59.00%', se: '0.03518', z: '1.1371', p: '0.255509' } },
      { inputs: { x: 40, n: 100, p0: 50 }, expect: { phat: '40.00%', se: '0.05000', z: '-2.0000', p: '0.045500' } },
      { inputs: { x: 0, n: 50, p0: 10 }, expect: { phat: '0.00%', se: '0.04243', z: '-2.3570', p: '0.018422' } },
      { inputs: { x: 300, n: 300, p0: 90 }, expect: { phat: '100.00%', se: '0.01732', z: '5.7735', p: '0.000000' } },
      { inputs: { x: 51, n: 80, p0: 62.5 }, expect: { phat: '63.75%', se: '0.05413', z: '0.2309', p: '0.817361' } },
      { inputs: { x: 90 }, expect: { phat: '45.00%', se: '0.03518', z: '-2.8427', p: '0.004474' } },
    ],
  },
  {
    slug: 'two-proportion-z-test-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Hypothesis tests',
    title: 'Two-Proportion Z-Test Calculator for Comparing Two Groups',
    h1: 'Two-Proportion Z-Test Calculator',
    metaDescription:
      'Test whether two groups differ in their success rate with a pooled two-proportion z-test: both rates, the difference, pooled rate, z and p-value.',
    about:
      'Two versions of a page, two clinics, two production shifts: when each group has a count of successes out of its own total, the question is whether the gap in rates is more than chance. The test pools both groups into one overall rate to estimate the noise, then expresses the gap in standard errors. Enter the successes and totals for group 1 and group 2. The page gives both rates, the gap in percentage points, the pooled rate, the z-score and a two-sided p-value.',
    inputs: [
      whole('x1', 'Group 1 successes', 84, 0, 100000000),
      whole('n1', 'Group 1 total', 210, 1, 100000000),
      whole('x2', 'Group 2 successes', 61, 0, 100000000),
      whole('n2', 'Group 2 total', 190, 1, 100000000),
    ],
    outputs: [
      out('p1', 'Group 1 rate'),
      out('p2', 'Group 2 rate'),
      out('diff', 'Difference (percentage points)'),
      out('pooled', 'Pooled rate'),
      out('z', 'z-score', true),
      out('p', 'Two-sided p-value'),
    ],
    calculate: (i) => {
      const [x1, n1, x2, n2] = [i.x1, i.n1, i.x2, i.n2].map(toD);
      if (x1.gt(n1) || x2.gt(n2)) return say(['p1', 'p2', 'diff', 'pooled', 'z', 'p'], SAME_COUNT);
      const p1 = x1.div(n1);
      const p2 = x2.div(n2);
      const pool = x1.plus(x2).div(n1.plus(n2));
      const se = pool
        .mul(ONE.minus(pool))
        .mul(ONE.div(n1).plus(ONE.div(n2)))
        .sqrt();
      const z = p1.minus(p2).div(se);
      return {
        p1: pct2(p1),
        p2: pct2(p2),
        diff: fmtFixed(p1.minus(p2).mul(100), 2),
        pooled: `${fmtFixed(pool.mul(100), 3)}%`,
        z: fmtFixed(z, 4),
        p: fmtFixed(tail(z.abs()).mul(2), 6),
      };
    },
    formulaDescription:
      'Pooled rate p = (x1 + x2) ÷ (n1 + n2). SE = √(p (1 − p) (1 ÷ n1 + 1 ÷ n2)). z = (p1 − p2) ÷ SE and the two-sided p-value is 2 × (1 − Φ(|z|)).',
    formulaLatex: 'z = \\dfrac{\\hat p_1-\\hat p_2}{\\sqrt{\\hat p(1-\\hat p)\\left(\\frac1{n_1}+\\frac1{n_2}\\right)}}',
    workedExample:
      'Group 1 has 84 of 210 (40.00 percent) and group 2 has 61 of 190 (32.11 percent). The gap is 7.89 points, the pooled rate is 36.250 percent and z = 1.6402, so the two-sided p-value is 0.100961: not significant at 5 percent.',
    faq: [
      {
        question: 'Why pool the groups?',
        answer: 'The null hypothesis says both groups share one true rate, so combining them gives the best estimate of the noise under that assumption.',
      },
      {
        question: 'How big must the groups be?',
        answer: 'Each group should expect at least about 10 successes and 10 failures for the normal approximation to be reasonable.',
      },
      {
        question: 'Does a significant gap prove one version is better?',
        answer: 'It shows the gap is unlikely to be chance alone. Whether the gap is large enough to matter in practice is a separate judgement.',
      },
    ],
    scenarios: varied(
      'two-proportion-z-test-calculator',
      7,
      [
        { name: 'x1', lo: 15, hi: 160, step: 1 },
        { name: 'n1', lo: 150, hi: 700, step: 5 },
        { name: 'x2', lo: 15, hi: 160, step: 1 },
        { name: 'n2', lo: 150, hi: 700, step: 5 },
      ],
      [],
      (v) => `${v.x1}/${v.n1} against ${v.x2}/${v.n2}`,
    ),
    introOutputs: ['diff'],
    relatedSlugs: ['one-proportion-z-test-calculator', 'p-value-calculator', 'margin-of-error-calculator'],
    checks: [
      { inputs: {}, expect: { p1: '40.00%', p2: '32.11%', diff: '7.89', pooled: '36.250%', z: '1.6402', p: '0.100961' } },
      { inputs: { x1: 50, n1: 100, x2: 50, n2: 100 }, expect: { p1: '50.00%', p2: '50.00%', diff: '0.00', pooled: '50.000%', z: '0.0000', p: '1.000000' } },
      { inputs: { x1: 9, n1: 40, x2: 31, n2: 60 }, expect: { p1: '22.50%', p2: '51.67%', diff: '-29.17', pooled: '40.000%', z: '-2.9167', p: '0.003538' } },
      { inputs: { x1: 500, n1: 1200, x2: 430, n2: 1100 }, expect: { p1: '41.67%', p2: '39.09%', diff: '2.58', pooled: '40.435%', z: '1.2573', p: '0.208629' } },
      {
        inputs: { x2: 300 },
        expect: {
          p1: 'Successes cannot exceed the sample size',
          p2: 'Successes cannot exceed the sample size',
          diff: 'Successes cannot exceed the sample size',
          pooled: 'Successes cannot exceed the sample size',
          z: 'Successes cannot exceed the sample size',
          p: 'Successes cannot exceed the sample size',
        },
      },
    ],
  },
  {
    slug: 'normal-distribution-probability-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Distributions',
    title: 'Normal Distribution Probability Calculator: Below, Above and Between',
    h1: 'Normal Distribution Probability Calculator',
    metaDescription:
      'Find the chance that a normally distributed value falls below a point, above a point or between two points, from the mean and standard deviation.',
    about:
      'Heights, test marks and measurement errors often follow a bell curve described by a mean and a standard deviation. Areas under that curve are probabilities. Give the mean, the standard deviation and two cut-off values a and b with a not larger than b. You get the z-score of each cut-off, the probability of landing below a, the probability of landing above b, and the probability of landing in the band between them, all as percentages with four decimals.',
    inputs: [
      num('mean', 'Mean', 100, -1000000000, 1000000000),
      num('sd', 'Standard deviation', 15, 0.0001, 1000000000),
      num('a', 'Lower value a', 85, -1000000000, 1000000000),
      num('b', 'Upper value b', 130, -1000000000, 1000000000),
    ],
    outputs: [
      out('za', 'z-score of a'),
      out('zb', 'z-score of b'),
      out('below', 'Chance of a value below a'),
      out('above', 'Chance of a value above b'),
      out('between', 'Chance of a value between a and b', true),
    ],
    calculate: (i) => {
      const a = toD(i.a);
      const b = toD(i.b);
      if (a.gt(b)) return say(['za', 'zb', 'below', 'above', 'between'], 'Lower value must not exceed upper value');
      const sd = toD(i.sd);
      const mean = toD(i.mean);
      const za = a.minus(mean).div(sd);
      const zb = b.minus(mean).div(sd);
      return { za: fmtFixed(za, 4), zb: fmtFixed(zb, 4), below: pct4(phi(za)), above: pct4(tail(zb)), between: pct4(phi(zb).minus(phi(za))) };
    },
    formulaDescription:
      'z = (value − mean) ÷ standard deviation. P(X < a) = Φ(za), P(X > b) = 1 − Φ(zb) and P(a < X < b) = Φ(zb) − Φ(za), where Φ(z) = ½ (1 + erf(z ÷ √2)).',
    formulaLatex: 'P(a<X<b)=\\Phi\\!\\left(\\dfrac{b-\\mu}{\\sigma}\\right)-\\Phi\\!\\left(\\dfrac{a-\\mu}{\\sigma}\\right)',
    workedExample:
      'With mean 100 and standard deviation 15, a = 85 has z = −1.0000 and b = 130 has z = 2.0000. The chance of a value below 85 is 15.8655 percent, above 130 is 2.2750 percent, and between them 81.8595 percent.',
    faq: [
      {
        question: 'What if I only need one side?',
        answer: 'Set a very low value, such as the mean minus ten standard deviations, to read the upper tail, or a very high b for the lower tail.',
      },
      {
        question: 'Is real data exactly normal?',
        answer:
          'Rarely. The normal curve is a good model when values cluster symmetrically around a centre, but heavy tails or skew make the percentages optimistic.',
      },
      {
        question: 'Why do probabilities at a single point equal zero?',
        answer: 'A continuous value has no width at one point, so only ranges carry probability. Below, above and between are all ranges.',
      },
    ],
    scenarios: varied(
      'normal-distribution-probability-calculator',
      7,
      [
        { name: 'mean', lo: 40, hi: 900, step: 0.5 },
        { name: 'sd', lo: 2, hi: 70, step: 0.5 },
      ],
      [],
      (v) => `bell centred ${v.mean} spread ${v.sd}`,
    ).map((s) => ({
      ...s,
      inputs: { ...s.inputs, a: Number(s.inputs.mean) - Number(s.inputs.sd) * 1.3, b: Number(s.inputs.mean) + Number(s.inputs.sd) * 0.7 },
    })),
    introOutputs: ['between'],
    relatedSlugs: ['z-score-to-percentile-calculator', 'inverse-normal-calculator', 'z-score-calculator'],
    checks: [
      { inputs: {}, expect: { za: '-1.0000', zb: '2.0000', below: '15.8655%', above: '2.2750%', between: '81.8595%' } },
      { inputs: { mean: 0, sd: 1, a: -1, b: 1 }, expect: { za: '-1.0000', zb: '1.0000', below: '15.8655%', above: '15.8655%', between: '68.2689%' } },
      { inputs: { mean: 72, sd: 9.5, a: 60, b: 88 }, expect: { za: '-1.2632', zb: '1.6842', below: '10.3266%', above: '4.6070%', between: '85.0663%' } },
      { inputs: { mean: 500, sd: 0.4, a: 498, b: 502 }, expect: { za: '-5.0000', zb: '5.0000', below: '0.0000%', above: '0.0000%', between: '99.9999%' } },
      {
        inputs: { mean: 100, sd: 15, a: 130, b: 85 },
        expect: {
          za: 'Lower value must not exceed upper value',
          zb: 'Lower value must not exceed upper value',
          below: 'Lower value must not exceed upper value',
          above: 'Lower value must not exceed upper value',
          between: 'Lower value must not exceed upper value',
        },
      },
    ],
  },
  {
    slug: 'z-score-to-percentile-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Distributions',
    title: 'Z-Score to Percentile Calculator for the Standard Normal Curve',
    h1: 'Z-Score to Percentile Calculator',
    metaDescription:
      'Convert a z-score into a percentile on the standard normal curve, with the upper-tail share, the share within plus or minus z and how rare it is.',
    about:
      'A z-score tells you how many standard deviations a value sits from the mean. A percentile tells you what share of a bell-shaped population falls below it. This page bridges the two. Type a z-score between minus six and plus six. You get the percentile, the share lying above, the share lying inside the symmetric band from minus z to plus z, and a plain statement of how rare a value this far out on its side would be.',
    inputs: [num('z', 'z-score', 1.64, -6, 6)],
    outputs: [
      out('pct', 'Percentile (share below)', true),
      out('right', 'Share above'),
      out('within', 'Share within plus or minus z'),
      out('odds', 'Rarity on the nearer tail'),
    ],
    calculate: (i) => {
      const z = toD(i.z);
      const left = phi(z);
      const right = tail(z);
      const near = left.lt(right) ? left : right;
      return {
        pct: pct4(left),
        right: pct4(right),
        within: pct4(ONE.minus(tail(z.abs()).mul(2))),
        odds: `1 in ${fmtFixed(ONE.div(near).toDecimalPlaces(0, D.ROUND_HALF_UP), 0)}`,
      };
    },
    formulaDescription:
      'Percentile = Φ(z) = ½ (1 + erf(z ÷ √2)). Share above = 1 − Φ(z). Share within ±|z| = 2 Φ(|z|) − 1. Rarity = 1 ÷ the smaller of the two tails.',
    formulaLatex: '\\Phi(z)=\\tfrac12\\left[1+\\operatorname{erf}\\!\\left(\\tfrac{z}{\\sqrt2}\\right)\\right]',
    workedExample:
      'A z-score of 1.64 sits at the 94.9497th percentile: 5.0503 percent of values lie above it, 89.8995 percent lie between −1.64 and +1.64, and a value this high turns up about 1 in 20 times.',
    faq: [
      {
        question: 'What z-score is the 95th percentile?',
        answer: 'About 1.645. The 97.5th percentile, used for 95 percent two-sided intervals, is about 1.96.',
      },
      {
        question: 'Does this work for any data set?',
        answer: 'Only for values that are roughly normally distributed. For skewed data the percentile of a given z-score can be quite different.',
      },
      {
        question: 'What does a negative z-score give?',
        answer: 'A percentile below 50, because the value is under the mean. The share above is then the larger one.',
      },
    ],
    scenarios: varied('z-score-to-percentile-calculator', 7, [{ name: 'z', lo: -3.4, hi: 3.4, step: 0.01 }], [], (v) => `standing at z ${v.z}`),
    introOutputs: ['pct'],
    relatedSlugs: ['normal-distribution-probability-calculator', 'inverse-normal-calculator', 'percentile-calculator'],
    checks: [
      { inputs: {}, expect: { pct: '94.9497%', right: '5.0503%', within: '89.8995%', odds: '1 in 20' } },
      { inputs: { z: 0 }, expect: { pct: '50.0000%', right: '50.0000%', within: '0.0000%', odds: '1 in 2' } },
      { inputs: { z: -2.33 }, expect: { pct: '0.9903%', right: '99.0097%', within: '98.0194%', odds: '1 in 101' } },
      { inputs: { z: 3.1 }, expect: { pct: '99.9032%', right: '0.0968%', within: '99.8065%', odds: '1 in 1,033' } },
      { inputs: { z: -0.37 }, expect: { pct: '35.5691%', right: '64.4309%', within: '28.8618%', odds: '1 in 3' } },
      { inputs: { z: 5.5 }, expect: { pct: '100.0000%', right: '0.0000%', within: '100.0000%', odds: '1 in 52,660,508' } },
    ],
  },
  {
    slug: 'inverse-normal-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Distributions',
    title: 'Inverse Normal Calculator: Value for a Given Cumulative Probability',
    h1: 'Inverse Normal Calculator',
    metaDescription: 'Find the z-score and the data value that cut off a chosen share of a normal distribution, given its mean and standard deviation.',
    about:
      'Instead of asking what share lies below a value, this page asks the reverse: which value has a given share of the population beneath it. That is how cut-off scores, reference limits and quality thresholds are set. Enter the cumulative share in percent, the mean and the standard deviation. The page returns the z-score, the matching value, the mirror value the same distance on the other side of the mean, and the share lying above the cut-off.',
    inputs: [
      num('p', 'Cumulative probability below the value (%)', 97.5, 0.001, 99.999),
      num('mean', 'Mean', 100, -1000000000, 1000000000),
      num('sd', 'Standard deviation', 15, 0.0001, 1000000000),
    ],
    outputs: [
      out('z', 'z-score', true),
      out('x', 'Value at that probability'),
      out('mirror', 'Mirror value on the other side'),
      out('right', 'Share above the value'),
    ],
    calculate: (i) => {
      const p = toD(i.p);
      const mean = toD(i.mean);
      const z = invPhi(p.div(100));
      const x = mean.plus(z.mul(toD(i.sd)));
      return { z: fmtFixed(z, 4), x: fmtFixed(x, 4), mirror: fmtFixed(mean.mul(2).minus(x), 4), right: `${fmtFixed(D(100).minus(p), 4)}%` };
    },
    formulaDescription:
      'Find z with Φ(z) = p by bisection on the normal distribution function, then x = mean + z × standard deviation. The mirror value is 2 × mean − x.',
    formulaLatex: 'x=\\mu+\\sigma\\,\\Phi^{-1}(p)',
    workedExample:
      'For the 97.5 percent point of a distribution with mean 100 and standard deviation 15, z = 1.9600 and x = 129.3995. The mirror value is 70.6005 and 2.5000 percent of values lie above 129.3995.',
    faq: [
      {
        question: 'How is this different from the percentile page?',
        answer: 'The percentile page goes from a z-score to a share. This one goes the other way, from a share to the z-score and the actual value.',
      },
      {
        question: 'What are common critical values?',
        answer: 'The 95th percentile has z of about 1.6449, the 97.5th about 1.9600 and the 99.5th about 2.5758.',
      },
      {
        question: 'What happens at 50 percent?',
        answer: 'The value equals the mean and z is zero, because half of a symmetric distribution lies on each side.',
      },
    ],
    scenarios: varied(
      'inverse-normal-calculator',
      7,
      [
        { name: 'p', lo: 1, hi: 99, step: 0.5 },
        { name: 'mean', lo: 20, hi: 800, step: 1 },
        { name: 'sd', lo: 1.5, hi: 60, step: 0.5 },
      ],
      [],
      (v) => `top ${v.p} on ${v.mean} by ${v.sd}`,
    ),
    introOutputs: ['x'],
    relatedSlugs: ['normal-distribution-probability-calculator', 'z-score-to-percentile-calculator', 'confidence-interval-calculator'],
    checks: [
      { inputs: {}, expect: { z: '1.9600', x: '129.3995', mirror: '70.6005', right: '2.5000%' } },
      { inputs: { p: 50 }, expect: { z: '0.0000', x: '100.0000', mirror: '100.0000', right: '50.0000%' } },
      { inputs: { p: 5, mean: 0, sd: 1 }, expect: { z: '-1.6449', x: '-1.6449', mirror: '1.6449', right: '95.0000%' } },
      { inputs: { p: 99.9, mean: 500, sd: 2.5 }, expect: { z: '3.0902', x: '507.7256', mirror: '492.2744', right: '0.1000%' } },
      { inputs: { p: 0.135, mean: 70, sd: 8 }, expect: { z: '-3.0000', x: '46.0002', mirror: '93.9998', right: '99.8650%' } },
    ],
  },
  {
    slug: 'exponential-distribution-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Distributions',
    title: 'Exponential Distribution Calculator: Waiting-Time Probabilities',
    h1: 'Exponential Distribution Calculator',
    metaDescription:
      'Compute the mean, median, density and the chance of waiting no more or longer than a time x for events that occur at a constant average rate.',
    about:
      'The exponential distribution models the wait until the next event when events arrive independently at a steady average rate, such as calls at a help line or failures of a part that does not wear. Enter the rate, meaning events per unit of time, and a waiting time x in the same unit. The page gives the average wait, the median wait, the chance that the event has already happened by time x, the chance it has not, and the density at x.',
    inputs: [num('rate', 'Rate (events per time unit)', 0.25, 0.0001, 100000), num('x', 'Waiting time x', 6, 0, 1000000)],
    outputs: [
      out('mean', 'Mean waiting time'),
      out('median', 'Median waiting time'),
      out('cdf', 'Chance the wait is at most x', true),
      out('surv', 'Chance the wait exceeds x'),
      out('pdf', 'Density at x'),
    ],
    calculate: (i) => {
      const rate = toD(i.rate);
      const x = toD(i.x);
      const survive = rate.mul(x).neg().exp();
      return {
        mean: fmtFixed(ONE.div(rate), 4),
        median: fmtFixed(D(2).ln().div(rate), 4),
        cdf: pct4(ONE.minus(survive)),
        surv: pct4(survive),
        pdf: fmtFixed(rate.mul(survive), 6),
      };
    },
    formulaDescription: 'Mean = 1 ÷ λ and median = ln 2 ÷ λ. P(X ≤ x) = 1 − e^(−λx), P(X > x) = e^(−λx) and the density is f(x) = λ e^(−λx).',
    formulaLatex: 'P(X\\le x)=1-e^{-\\lambda x}',
    workedExample:
      'At 0.25 events per hour the mean wait is 4.0000 hours and the median 2.7726. The chance the event happens within 6 hours is 1 − e^(−1.5) = 77.6870 percent, and the chance of waiting longer is 22.3130 percent.',
    faq: [
      {
        question: 'Why is the median smaller than the mean?',
        answer: 'The distribution is skewed with a long right tail of rare long waits, which pulls the mean up. The median is always 69.3 percent of the mean.',
      },
      {
        question: 'What is the memoryless property?',
        answer:
          'Having already waited a while does not change the chance of the event in the next moment. The remaining wait has the same distribution as a fresh one.',
      },
      {
        question: 'How is it linked to the Poisson distribution?',
        answer: 'If events follow a Poisson process with rate λ, the gaps between consecutive events are exponentially distributed with that same rate.',
      },
    ],
    scenarios: varied(
      'exponential-distribution-calculator',
      7,
      [
        { name: 'rate', lo: 0.02, hi: 8, step: 0.01 },
        { name: 'x', lo: 0.5, hi: 90, step: 0.5 },
      ],
      [],
      (v) => `rate ${v.rate} horizon ${v.x}`,
    ),
    introOutputs: ['cdf'],
    relatedSlugs: ['poisson-distribution-calculator', 'geometric-distribution-calculator', 'normal-distribution-probability-calculator'],
    checks: [
      { inputs: {}, expect: { mean: '4.0000', median: '2.7726', cdf: '77.6870%', surv: '22.3130%', pdf: '0.055783' } },
      { inputs: { rate: 2, x: 0.5 }, expect: { mean: '0.5000', median: '0.3466', cdf: '63.2121%', surv: '36.7879%', pdf: '0.735759' } },
      { inputs: { rate: 0.01, x: 250 }, expect: { mean: '100.0000', median: '69.3147', cdf: '91.7915%', surv: '8.2085%', pdf: '0.000821' } },
      { inputs: { rate: 0.25, x: 0 }, expect: { mean: '4.0000', median: '2.7726', cdf: '0.0000%', surv: '100.0000%', pdf: '0.250000' } },
      { inputs: { rate: 1.5, x: 3.2 }, expect: { mean: '0.6667', median: '0.4621', cdf: '99.1770%', surv: '0.8230%', pdf: '0.012345' } },
    ],
  },
  {
    slug: 'empirical-rule-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Distributions',
    title: 'Empirical Rule Calculator: 68-95-99.7 Ranges',
    h1: 'Empirical Rule Calculator',
    metaDescription:
      'List the ranges one, two and three standard deviations around a mean and how many values of a bell-shaped data set should fall inside each.',
    about:
      'For data that follow a bell-shaped pattern, roughly 68 percent of values sit within one standard deviation of the mean, 95 percent within two and 99.7 percent within three. This page turns that rule of thumb into numbers. Enter the mean, the standard deviation and how many values you have. It prints the three ranges and the expected number of values inside each, so you can spot a result that looks too far out.',
    inputs: [
      num('mean', 'Mean', 100, -1000000000, 1000000000),
      num('sd', 'Standard deviation', 15, 0, 1000000000),
      whole('n', 'Number of values', 500, 1, 1000000000),
    ],
    outputs: [
      out('r1', 'Range within 1 standard deviation (about 68%)'),
      out('r2', 'Range within 2 standard deviations (about 95%)'),
      out('r3', 'Range within 3 standard deviations (about 99.7%)', true),
      out('c1', 'Expected values in the first range'),
      out('c2', 'Expected values in the second range'),
      out('c3', 'Expected values in the third range'),
    ],
    calculate: (i) => {
      const mean = toD(i.mean);
      const sd = toD(i.sd);
      const n = toD(i.n);
      const band = (k: number) => `${fmtFixed(mean.minus(sd.mul(k)), 2)} to ${fmtFixed(mean.plus(sd.mul(k)), 2)}`;
      return { r1: band(1), r2: band(2), r3: band(3), c1: fmtFixed(n.mul('0.68'), 1), c2: fmtFixed(n.mul('0.95'), 1), c3: fmtFixed(n.mul('0.997'), 1) };
    },
    formulaDescription:
      'Ranges are mean ± k × standard deviation for k = 1, 2, 3, holding about 68 percent, 95 percent and 99.7 percent of the values. Expected counts multiply those shares by the number of values.',
    formulaLatex: '\\mu\\pm k\\sigma,\\quad k=1,2,3',
    workedExample:
      'With mean 100, standard deviation 15 and 500 values, about 340.0 values fall between 85.00 and 115.00, 475.0 between 70.00 and 130.00, and 498.5 between 55.00 and 145.00. Only about 1.5 of the 500 should lie outside.',
    faq: [
      {
        question: 'Is the rule exact?',
        answer: 'It uses rounded shares. The exact normal values are 68.27, 95.45 and 99.73 percent, which the rule simplifies.',
      },
      {
        question: 'When does the rule fail?',
        answer: 'For skewed or heavy-tailed data, where far more values land beyond three standard deviations than the rule predicts.',
      },
      {
        question: 'How can I use it to find outliers?',
        answer: 'A value more than three standard deviations from the mean is worth a second look in a bell-shaped set, though not automatically an error.',
      },
    ],
    scenarios: varied(
      'empirical-rule-calculator',
      7,
      [
        { name: 'mean', lo: -60, hi: 900, step: 0.5 },
        { name: 'sd', lo: 0.5, hi: 80, step: 0.25 },
        { name: 'n', lo: 20, hi: 5000, step: 10 },
      ],
      [],
      (v) => `centre ${v.mean} sd ${v.sd} over ${v.n}`,
    ),
    introOutputs: ['r2'],
    relatedSlugs: ['standard-deviation-calculator', 'chebyshev-inequality-calculator', 'normal-distribution-probability-calculator'],
    checks: [
      { inputs: {}, expect: { r1: '85.00 to 115.00', r2: '70.00 to 130.00', r3: '55.00 to 145.00', c1: '340.0', c2: '475.0', c3: '498.5' } },
      { inputs: { mean: 0, sd: 1, n: 1000 }, expect: { r1: '-1.00 to 1.00', r2: '-2.00 to 2.00', r3: '-3.00 to 3.00', c1: '680.0', c2: '950.0', c3: '997.0' } },
      { inputs: { mean: 3.5, sd: 0.25, n: 64 }, expect: { r1: '3.25 to 3.75', r2: '3.00 to 4.00', r3: '2.75 to 4.25', c1: '43.5', c2: '60.8', c3: '63.8' } },
      {
        inputs: { mean: -12, sd: 4.5, n: 12 },
        expect: { r1: '-16.50 to -7.50', r2: '-21.00 to -3.00', r3: '-25.50 to 1.50', c1: '8.2', c2: '11.4', c3: '12.0' },
      },
    ],
  },
  {
    slug: 'chebyshev-inequality-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Distributions',
    title: "Chebyshev's Inequality Calculator: Minimum Share Within k Deviations",
    h1: 'Chebyshev Inequality Calculator',
    metaDescription:
      'Use Chebyshev inequality to find the least share of any data set that lies within k standard deviations of the mean, and compare it with a normal curve.',
    about:
      'Chebyshev inequality is a guarantee that holds for every distribution with a finite spread, however lopsided: at least 1 − 1/k² of the values lie within k standard deviations of the mean. It is deliberately cautious. Enter the mean, the standard deviation and k, which must be at least 1. The page prints the interval, the guaranteed minimum share inside it, the largest possible share outside, and the share a perfectly normal distribution would put inside for comparison.',
    inputs: [
      num('mean', 'Mean', 70, -1000000000, 1000000000),
      num('sd', 'Standard deviation', 8, 0, 1000000000),
      num('k', 'Number of standard deviations k', 2.5, 1, 100),
    ],
    outputs: [
      out('lo', 'Lower end of the interval'),
      out('hi', 'Upper end of the interval'),
      out('within', 'At least this share lies inside', true),
      out('outside', 'At most this share lies outside'),
      out('normal', 'Share inside if the data were normal'),
    ],
    calculate: (i) => {
      const mean = toD(i.mean);
      const sd = toD(i.sd);
      const k = toD(i.k);
      const k2 = k.mul(k);
      return {
        lo: fmtFixed(mean.minus(k.mul(sd)), 3),
        hi: fmtFixed(mean.plus(k.mul(sd)), 3),
        within: `${fmtFixed(ONE.minus(ONE.div(k2)).mul(100), 2)}%`,
        outside: `${fmtFixed(D(100).div(k2), 2)}%`,
        normal: pct4(ONE.minus(tail(k).mul(2))),
      };
    },
    formulaDescription: 'P(|X − μ| < kσ) ≥ 1 − 1 ÷ k² for any k ≥ 1. The comparison column uses a normal curve: 2 Φ(k) − 1.',
    formulaLatex: 'P(|X-\\mu|<k\\sigma)\\ge 1-\\dfrac{1}{k^{2}}',
    workedExample:
      'For mean 70 and standard deviation 8, k = 2.5 gives the interval 50.000 to 90.000. Chebyshev guarantees at least 84.00 percent inside and at most 16.00 percent outside. A normal curve would put 98.7581 percent inside.',
    faq: [
      {
        question: 'Why is the bound so much lower than the empirical rule?',
        answer:
          'Chebyshev must hold for every possible shape, including very awkward ones, so it cannot assume the tidy bell curve behind the 95 percent rule.',
      },
      {
        question: 'Why must k be at least 1?',
        answer: 'At k = 1 the guarantee is 0 percent and tells you nothing. Below 1 the formula would give a negative share.',
      },
      {
        question: 'Is the bound ever reached?',
        answer: 'Yes, by specially built distributions that put values exactly at the interval ends, so no better universal bound is possible.',
      },
    ],
    scenarios: varied(
      'chebyshev-inequality-calculator',
      7,
      [
        { name: 'mean', lo: 10, hi: 3000, step: 5 },
        { name: 'sd', lo: 1, hi: 300, step: 0.5 },
        { name: 'k', lo: 1.2, hi: 9, step: 0.05 },
      ],
      [],
      (v) => `k of ${v.k} around ${v.mean} (sd ${v.sd})`,
    ),
    introOutputs: ['within'],
    relatedSlugs: ['empirical-rule-calculator', 'standard-deviation-calculator', 'variance-calculator'],
    checks: [
      { inputs: {}, expect: { lo: '50.000', hi: '90.000', within: '84.00%', outside: '16.00%', normal: '98.7581%' } },
      { inputs: { k: 1 }, expect: { lo: '62.000', hi: '78.000', within: '0.00%', outside: '100.00%', normal: '68.2689%' } },
      { inputs: { k: 2, mean: 0, sd: 1 }, expect: { lo: '-2.000', hi: '2.000', within: '75.00%', outside: '25.00%', normal: '95.4500%' } },
      { inputs: { k: 4, mean: 1500, sd: 120 }, expect: { lo: '1,020.000', hi: '1,980.000', within: '93.75%', outside: '6.25%', normal: '99.9937%' } },
      { inputs: { k: 1.25, mean: 33, sd: 2.4 }, expect: { lo: '30.000', hi: '36.000', within: '36.00%', outside: '64.00%', normal: '78.8700%' } },
      { inputs: { k: 30 }, expect: { lo: '-170.000', hi: '310.000', within: '99.89%', outside: '0.11%', normal: '100.0000%' } },
    ],
  },
  {
    slug: 'bayes-theorem-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Probability',
    title: 'Bayes Theorem Calculator: Updating a Probability with New Evidence',
    h1: 'Bayes Theorem Calculator',
    metaDescription:
      'Update a prior probability after a positive signal, from the signal hit rate and false alarm rate, and see the posterior and the likelihood ratio.',
    about:
      'Bayes theorem revises a belief when evidence arrives. You start with a prior chance that a hypothesis is true, then learn how often the evidence shows up when it is true and how often when it is false. Enter those three percentages. The page returns how often the evidence appears overall, the updated chance that the hypothesis is true given that the evidence appeared, the updated chance when it did not appear, and the likelihood ratio.',
    inputs: [
      num('prior', 'Prior probability of the hypothesis (%)', 2, 0, 100),
      num('sens', 'Chance of the evidence if true (%)', 92, 0, 100),
      num('fpr', 'Chance of the evidence if false (%)', 6, 0.01, 100),
    ],
    outputs: [
      out('pe', 'Overall chance of the evidence'),
      out('post', 'Probability the hypothesis is true given the evidence', true),
      out('postNot', 'Probability it is true given no evidence'),
      out('lr', 'Likelihood ratio'),
    ],
    calculate: (i) => {
      const prior = toD(i.prior).div(100);
      const sens = toD(i.sens).div(100);
      const fpr = toD(i.fpr).div(100);
      const pe = sens.mul(prior).plus(fpr.mul(ONE.minus(prior)));
      const noE = ONE.minus(pe);
      return {
        pe: pct4(pe),
        post: pct4(sens.mul(prior).div(pe)),
        postNot: noE.isZero() ? 'n/a' : pct4(ONE.minus(sens).mul(prior).div(noE)),
        lr: fmtFixed(sens.div(fpr), 3),
      };
    },
    formulaDescription:
      'P(E) = P(E|H) P(H) + P(E|not H) (1 − P(H)). Posterior P(H|E) = P(E|H) P(H) ÷ P(E). Without the evidence, P(H|not E) = (1 − P(E|H)) P(H) ÷ (1 − P(E)). Likelihood ratio = P(E|H) ÷ P(E|not H).',
    formulaLatex: 'P(H\\mid E)=\\dfrac{P(E\\mid H)\\,P(H)}{P(E)}',
    workedExample:
      'Start from a 2 percent prior. If the evidence appears 92 percent of the time when the hypothesis is true and 6 percent of the time when false, it appears 7.7200 percent of the time overall. The posterior is 0.92 × 0.02 ÷ 0.0772 = 23.8342 percent, and the likelihood ratio is 15.333.',
    faq: [
      {
        question: 'Why is the posterior so much lower than the hit rate?',
        answer: 'When the hypothesis is rare, even a small false alarm rate produces more false cases than true ones. This is the base rate effect.',
      },
      {
        question: 'What is the likelihood ratio for?',
        answer: 'It says how strongly the evidence favours the hypothesis. Multiply the prior odds by it to get the posterior odds.',
      },
      {
        question: 'Can I chain several pieces of evidence?',
        answer: 'Yes. Use the posterior from one round as the prior of the next, provided the signals are independent given the hypothesis.',
      },
    ],
    scenarios: varied(
      'bayes-theorem-calculator',
      7,
      [
        { name: 'prior', lo: 0.2, hi: 40, step: 0.1 },
        { name: 'sens', lo: 55, hi: 99, step: 1 },
        { name: 'fpr', lo: 0.5, hi: 30, step: 0.5 },
      ],
      [],
      (v) => `prior ${v.prior} hit ${v.sens} false alarm ${v.fpr}`,
    ),
    introOutputs: ['post'],
    relatedSlugs: ['probability-calculator', 'odds-calculator', 'expected-value-calculator'],
    checks: [
      { inputs: {}, expect: { pe: '7.7200%', post: '23.8342%', postNot: '0.1734%', lr: '15.333' } },
      { inputs: { prior: 50, sens: 90, fpr: 10 }, expect: { pe: '50.0000%', post: '90.0000%', postNot: '10.0000%', lr: '9.000' } },
      { inputs: { prior: 0.5, sens: 99, fpr: 1 }, expect: { pe: '1.4900%', post: '33.2215%', postNot: '0.0051%', lr: '99.000' } },
      { inputs: { prior: 30, sens: 60, fpr: 45 }, expect: { pe: '49.5000%', post: '36.3636%', postNot: '23.7624%', lr: '1.333' } },
      { inputs: { prior: 100, sens: 80, fpr: 20 }, expect: { pe: '80.0000%', post: '100.0000%', postNot: '100.0000%', lr: '4.000' } },
      { inputs: { prior: 12, sens: 85, fpr: 100 }, expect: { pe: '98.2000%', post: '10.3870%', postNot: '100.0000%', lr: '0.850' } },
    ],
  },
  {
    slug: 'sample-size-for-a-mean-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Sampling',
    title: 'Sample Size for a Mean Calculator: Observations for a Target Margin',
    h1: 'Sample Size for a Mean Calculator',
    metaDescription:
      'Work out how many measurements you need to estimate a mean within a chosen margin, from the expected standard deviation and a confidence level.',
    about:
      'Before running an experiment that estimates an average, you can calculate how many observations are needed so the interval around the result is no wider than you can tolerate. The answer depends on how variable the measurements are, how tight an interval you want, and how confident you wish to be. Enter an expected standard deviation, the margin of error in the same units and a confidence level. The page rounds the size up to a whole number.',
    inputs: [
      num('sigma', 'Expected standard deviation', 12.5, 0.0001, 1000000000),
      num('E', 'Margin of error (same units)', 2, 0.0001, 1000000000),
      sel('conf', 'Confidence level', '95', CONF),
    ],
    outputs: [
      out('n', 'Observations needed', true),
      out('raw', 'Exact value before rounding up'),
      out('z', 'Critical z-value used'),
      out('half', 'Observations if the margin were halved'),
    ],
    calculate: (i) => {
      const z = D(Z_CRIT[String(i.conf)] ?? Z_CRIT['95']);
      const e = toD(i.E);
      const sigma = toD(i.sigma);
      const raw = z.mul(sigma).div(e).pow(2);
      const half = z.mul(sigma).div(e.div(2)).pow(2);
      return { n: ceilText(raw), raw: fmtFixed(raw, 2), z: fmtFixed(z, 4), half: ceilText(half) };
    },
    formulaDescription:
      'n = (z × σ ÷ E)², rounded up. z is 1.6449, 1.9600 or 2.5758 for 90, 95 or 99 percent confidence. Halving the margin multiplies the size by four. It assumes a known or well-estimated σ and a large enough sample for the normal approximation.',
    formulaLatex: 'n=\\left\\lceil\\left(\\dfrac{z\\,\\sigma}{E}\\right)^{2}\\right\\rceil',
    workedExample:
      'With σ = 12.5, a margin of 2 and 95 percent confidence, n = (1.9600 × 12.5 ÷ 2)² = 150.06, which rounds up to 151 observations. Halving the margin to 1 would need 601.',
    faq: [
      {
        question: 'Where do I get the standard deviation before collecting data?',
        answer: 'From a pilot study, earlier research on a similar group, or a rough range estimate such as range divided by four.',
      },
      {
        question: 'Why does halving the margin quadruple the sample?',
        answer: 'The margin shrinks with the square root of n, so cutting it in half requires four times the observations.',
      },
      {
        question: 'Is this the same as the survey sample size page?',
        answer: 'No. This one is for averaging a measured quantity. The survey page works with proportions of respondents.',
      },
    ],
    scenarios: varied(
      'sample-size-for-a-mean-calculator',
      7,
      [
        { name: 'sigma', lo: 0.4, hi: 90, step: 0.1 },
        { name: 'E', lo: 0.05, hi: 8, step: 0.05 },
      ],
      [{ name: 'conf', options: ['90', '95', '99'] }],
      (v) => `sd ${v.sigma} tolerance ${v.E} at ${v.conf}`,
    ),
    introOutputs: ['n'],
    relatedSlugs: ['sample-size-calculator', 'margin-of-error-calculator', 'standard-error-calculator'],
    checks: [
      { inputs: {}, expect: { n: '151', raw: '150.06', z: '1.9600', half: '601' } },
      { inputs: { conf: '90' }, expect: { n: '106', raw: '105.69', z: '1.6449', half: '423' } },
      { inputs: { conf: '99', sigma: 4.2, E: 0.35 }, expect: { n: '956', raw: '955.43', z: '2.5758', half: '3,822' } },
      { inputs: { sigma: 30, E: 30 }, expect: { n: '4', raw: '3.84', z: '1.9600', half: '16' } },
      { inputs: { sigma: 0.8, E: 0.05, conf: '95' }, expect: { n: '984', raw: '983.41', z: '1.9600', half: '3,934' } },
    ],
  },
  {
    slug: 'wilson-score-interval-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Sampling',
    title: 'Wilson Score Interval Calculator for a Proportion',
    h1: 'Wilson Score Interval Calculator',
    metaDescription:
      'Compute the Wilson score confidence interval for a success rate and compare it with the simple Wald interval, which breaks down at small counts.',
    about:
      'A survey of 60 people found 18 who agree. What range of true agreement rates is consistent with that? The usual textbook interval can misbehave when counts are small or the rate sits near zero or one hundred percent, even spilling beyond the possible range. The Wilson score interval holds up in those cases. Enter the successes, the trials and a confidence level, and compare the Wilson bounds with the simple Wald bounds.',
    inputs: [whole('x', 'Successes', 18, 0, 100000000), whole('n', 'Trials', 60, 1, 100000000), sel('conf', 'Confidence level', '95', CONF)],
    outputs: [
      out('phat', 'Observed share'),
      out('wl', 'Wilson lower bound', true),
      out('wu', 'Wilson upper bound', true),
      out('dl', 'Simple (Wald) lower bound'),
      out('du', 'Simple (Wald) upper bound'),
    ],
    calculate: (i) => {
      const x = toD(i.x);
      const n = toD(i.n);
      if (x.gt(n)) return say(['phat', 'wl', 'wu', 'dl', 'du'], SAME_COUNT);
      const z = D(Z_CRIT[String(i.conf)] ?? Z_CRIT['95']);
      const z2 = z.mul(z);
      const p = x.div(n);
      const denom = ONE.plus(z2.div(n));
      const centre = p.plus(z2.div(n.mul(2))).div(denom);
      const half = z
        .mul(
          p
            .mul(ONE.minus(p))
            .div(n)
            .plus(z2.div(n.mul(n).mul(4)))
            .sqrt(),
        )
        .div(denom);
      const wald = z.mul(p.mul(ONE.minus(p)).div(n).sqrt());
      const clamp = (v: Dec): Dec => (v.lt(0) ? D(0) : v.gt(1) ? ONE : v);
      return {
        phat: pct2(p),
        wl: pct2(clamp(centre.minus(half))),
        wu: pct2(clamp(centre.plus(half))),
        dl: pct2(clamp(p.minus(wald))),
        du: pct2(clamp(p.plus(wald))),
      };
    },
    formulaDescription:
      'With p̂ = x ÷ n: centre = (p̂ + z² ÷ 2n) ÷ (1 + z² ÷ n) and half-width = z √(p̂(1 − p̂) ÷ n + z² ÷ 4n²) ÷ (1 + z² ÷ n). The Wald interval is p̂ ± z √(p̂(1 − p̂) ÷ n), cut to the range 0 to 100 percent.',
    formulaLatex: '\\dfrac{\\hat p+\\frac{z^2}{2n}\\pm z\\sqrt{\\frac{\\hat p(1-\\hat p)}{n}+\\frac{z^2}{4n^2}}}{1+\\frac{z^2}{n}}',
    workedExample:
      'With 18 successes in 60 trials at 95 percent confidence the observed share is 30.00 percent. The Wilson interval runs from 19.90 to 42.51 percent, while the Wald interval gives 18.40 to 41.60 percent.',
    faq: [
      {
        question: 'Why does the Wilson interval beat the Wald interval?',
        answer:
          'It keeps its stated coverage at small counts and cannot give nonsense bounds, whereas the Wald interval collapses to a single point when the count is zero.',
      },
      {
        question: 'Why is the Wilson interval not centred on the observed share?',
        answer: 'It is pulled slightly toward 50 percent, which is what makes it behave near the edges of the range.',
      },
      {
        question: 'Which confidence level should I use?',
        answer: '95 percent is the usual convention. Pick 99 percent when a wrong conclusion would be costly, accepting a wider interval.',
      },
    ],
    scenarios: varied(
      'wilson-score-interval-calculator',
      7,
      [
        { name: 'x', lo: 2, hi: 70, step: 1 },
        { name: 'n', lo: 80, hi: 900, step: 5 },
      ],
      [{ name: 'conf', options: ['90', '95', '99'] }],
      (v) => `${v.x} hits in ${v.n} at ${v.conf}`,
    ),
    introOutputs: ['wl', 'wu'],
    relatedSlugs: ['confidence-interval-calculator', 'one-proportion-z-test-calculator', 'margin-of-error-calculator'],
    checks: [
      { inputs: {}, expect: { phat: '30.00%', wl: '19.90%', wu: '42.51%', dl: '18.40%', du: '41.60%' } },
      { inputs: { x: 0, n: 40 }, expect: { phat: '0.00%', wl: '0.00%', wu: '8.76%', dl: '0.00%', du: '0.00%' } },
      { inputs: { x: 40, n: 40, conf: '99' }, expect: { phat: '100.00%', wl: '85.77%', wu: '100.00%', dl: '100.00%', du: '100.00%' } },
      { inputs: { x: 7, n: 500, conf: '90' }, expect: { phat: '1.40%', wl: '0.76%', wu: '2.56%', dl: '0.54%', du: '2.26%' } },
      { inputs: { x: 1, n: 12 }, expect: { phat: '8.33%', wl: '1.49%', wu: '35.39%', dl: '0.00%', du: '23.97%' } },
    ],
  },
  {
    slug: 'adjusted-r-squared-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Regression',
    title: 'Adjusted R-Squared Calculator with Overall F-Statistic',
    h1: 'Adjusted R-Squared Calculator',
    metaDescription:
      'Adjust R-squared for the number of predictors and observations of a regression, and get the overall F-statistic and its degrees of freedom.',
    about:
      'Plain R-squared can only rise when you add predictors to a regression, even useless ones. Adjusted R-squared charges a penalty for every extra predictor, so it rises only when a new variable improves the fit by more than chance would. Enter R-squared as a fraction between 0 and 1, the number of observations and the number of predictors. The page returns the adjusted value, the amount of shrinkage, and the F-statistic for the whole model with its degrees of freedom.',
    inputs: [
      num('r2', 'R-squared (0 to 0.9999)', 0.72, 0, 0.9999),
      whole('n', 'Observations', 48, 3, 10000000),
      whole('k', 'Predictors (not counting the intercept)', 4, 1, 1000),
    ],
    outputs: [
      out('adj', 'Adjusted R-squared', true),
      out('shrink', 'Shrinkage from R-squared'),
      out('F', 'Overall F-statistic'),
      out('df1', 'Numerator degrees of freedom'),
      out('df2', 'Denominator degrees of freedom'),
    ],
    calculate: (i) => {
      const r2 = toD(i.r2);
      const n = toD(i.n);
      const k = toD(i.k);
      const keys = ['adj', 'shrink', 'F', 'df1', 'df2'];
      if (n.lte(k.plus(1))) return say(keys, 'Needs more observations than predictors plus one');
      const df2 = n.minus(k).minus(1);
      const adj = ONE.minus(ONE.minus(r2).mul(n.minus(1)).div(df2));
      const f = r2.div(k).div(ONE.minus(r2).div(df2));
      return { adj: fmtFixed(adj, 4), shrink: fmtFixed(r2.minus(adj), 4), F: fmtFixed(f, 3), df1: fmtFixed(k, 0), df2: fmtFixed(df2, 0) };
    },
    formulaDescription:
      'Adjusted R² = 1 − (1 − R²)(n − 1) ÷ (n − k − 1). Overall F = (R² ÷ k) ÷ ((1 − R²) ÷ (n − k − 1)) with k and n − k − 1 degrees of freedom. The adjusted value can be negative for a very poor fit.',
    formulaLatex: '\\bar R^{2}=1-\\dfrac{(1-R^{2})(n-1)}{n-k-1}',
    workedExample:
      'With R² = 0.72 from 48 observations and 4 predictors, the adjusted value is 1 − 0.28 × 47 ÷ 43 = 0.6940, a shrinkage of 0.0260. The overall F is 27.643 on 4 and 43 degrees of freedom.',
    faq: [
      {
        question: 'When should I prefer adjusted R-squared?',
        answer: 'When comparing models with different numbers of predictors, because plain R-squared always favours the bigger model.',
      },
      {
        question: 'Can adjusted R-squared be negative?',
        answer: 'Yes. It happens when the model explains less than random predictors would be expected to, which is a sign of a poor fit.',
      },
      {
        question: 'How do I judge the F-statistic?',
        answer:
          'Compare it with the F distribution for the two degrees of freedom shown. Larger values mean stronger evidence that at least one predictor matters.',
      },
    ],
    scenarios: varied(
      'adjusted-r-squared-calculator',
      7,
      [
        { name: 'r2', lo: 0.12, hi: 0.96, step: 0.01 },
        { name: 'n', lo: 25, hi: 600, step: 1 },
        { name: 'k', lo: 1, hi: 9, step: 1 },
      ],
      [],
      (v) => `fit ${v.r2} over ${v.n} rows, ${v.k} variables`,
    ),
    introOutputs: ['adj'],
    relatedSlugs: ['linear-regression-calculator', 'standard-error-of-estimate-calculator', 'correlation-coefficient-calculator'],
    checks: [
      { inputs: {}, expect: { adj: '0.6940', F: '27.643', df1: '4', df2: '43', shrink: '0.0260' } },
      { inputs: { r2: 0.5, n: 10, k: 1 }, expect: { adj: '0.4375', F: '8.000', df1: '1', df2: '8', shrink: '0.0625' } },
      { inputs: { r2: 0.9, n: 200, k: 12 }, expect: { adj: '0.8936', F: '140.250', df1: '12', df2: '187', shrink: '0.0064' } },
      {
        inputs: { r2: 0.31, n: 25, k: 24 },
        expect: {
          adj: 'Needs more observations than predictors plus one',
          F: 'Needs more observations than predictors plus one',
          df1: 'Needs more observations than predictors plus one',
          df2: 'Needs more observations than predictors plus one',
          shrink: 'Needs more observations than predictors plus one',
        },
      },
      { inputs: { r2: 0, n: 30, k: 3 }, expect: { adj: '-0.1154', F: '0.000', df1: '3', df2: '26', shrink: '0.1154' } },
    ],
  },
  {
    slug: 'standard-error-of-estimate-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Regression',
    title: 'Standard Error of the Estimate Calculator for a Regression',
    h1: 'Standard Error of the Estimate Calculator',
    metaDescription: 'Find the typical size of a regression residual from the sum of squared errors, the number of observations and the number of predictors.',
    about:
      'After fitting a line or a plane to data, the standard error of the estimate tells you how far the observed points typically fall from the fitted values, in the units of the quantity you are predicting. Enter the sum of squared residuals, the number of observations and the number of predictors. The page returns the standard error, the mean squared error, the residual degrees of freedom and a rough band of two standard errors either side of a prediction.',
    inputs: [
      num('sse', 'Sum of squared residuals', 184.6, 0, 1000000000000),
      whole('n', 'Observations', 30, 3, 10000000),
      whole('k', 'Predictors (not counting the intercept)', 1, 1, 1000),
    ],
    outputs: [
      out('se', 'Standard error of the estimate', true),
      out('mse', 'Mean squared error'),
      out('df', 'Residual degrees of freedom'),
      out('band', 'Rough prediction band (plus or minus)'),
    ],
    calculate: (i) => {
      const n = toD(i.n);
      const k = toD(i.k);
      const df = n.minus(k).minus(1);
      if (df.lt(1)) return say(['se', 'mse', 'df', 'band'], 'Needs more observations than predictors plus one');
      const mse = toD(i.sse).div(df);
      const se = mse.sqrt();
      return { se: fmtFixed(se, 4), mse: fmtFixed(mse, 4), df: fmtFixed(df, 0), band: fmtFixed(se.mul(2), 4) };
    },
    formulaDescription:
      'Residual degrees of freedom = n − k − 1. MSE = SSE ÷ (n − k − 1) and the standard error of the estimate is √MSE. A rough 95 percent band for a new observation is the prediction ± 2 standard errors.',
    formulaLatex: 's_e=\\sqrt{\\dfrac{SSE}{n-k-1}}',
    workedExample:
      'A line fitted to 30 points has a residual sum of squares of 184.6. With one predictor there are 28 degrees of freedom, so MSE = 6.5929 and the standard error is 2.5677, giving a rough band of ±5.1353.',
    faq: [
      {
        question: 'Why divide by n − k − 1 and not n?',
        answer:
          'The fit used k + 1 estimated coefficients, which uses up that many degrees of freedom. Dividing by the remaining count avoids underestimating the spread.',
      },
      {
        question: 'What is a good value?',
        answer:
          'There is no universal threshold. Judge it against the scale of what you predict: a standard error of 2.6 is small if values range over hundreds.',
      },
      {
        question: 'How is it linked to R-squared?',
        answer: 'A higher R-squared corresponds to a smaller sum of squared residuals and therefore a smaller standard error, for the same data.',
      },
    ],
    scenarios: varied(
      'standard-error-of-estimate-calculator',
      7,
      [
        { name: 'sse', lo: 8, hi: 90000, step: 0.5 },
        { name: 'n', lo: 15, hi: 700, step: 1 },
        { name: 'k', lo: 1, hi: 7, step: 1 },
      ],
      [],
      (v) => `misfit ${v.sse} on ${v.n} cases, ${v.k} terms`,
    ),
    introOutputs: ['se'],
    relatedSlugs: ['adjusted-r-squared-calculator', 'linear-regression-calculator', 'standard-error-calculator'],
    checks: [
      { inputs: {}, expect: { se: '2.5677', mse: '6.5929', df: '28', band: '5.1353' } },
      { inputs: { sse: 0, n: 12, k: 2 }, expect: { se: '0.0000', mse: '0.0000', df: '9', band: '0.0000' } },
      { inputs: { sse: 5.25, n: 8, k: 1 }, expect: { se: '0.9354', mse: '0.8750', df: '6', band: '1.8708' } },
      { inputs: { sse: 9200, n: 125, k: 4 }, expect: { se: '8.7560', mse: '76.6667', df: '120', band: '17.5119' } },
    ],
  },
  {
    slug: 'moving-average-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Simple Moving Average Calculator for a Data Series',
    h1: 'Moving Average Calculator',
    metaDescription: 'Smooth a list of numbers with a simple moving average of any window length and see the first, latest and complete series of averages.',
    about:
      'A moving average replaces each point of a series with the average of the last few points, smoothing out short-term wobble so a trend is easier to see. Paste your values in time order, separated by commas or spaces, and choose how many values each average should cover. The page lists every window average in order, tells you how many there are, and highlights the first and the most recent one, which is the usual smoothed reading for a chart or a dashboard.',
    inputs: [
      { name: 'data', label: 'Values in order', type: 'text' as const, default: '12, 15, 11, 18, 21, 19, 24, 22, 27', validator: numberListField(2, 60) },
      whole('span', 'Window length', 3, 1, 60),
    ],
    outputs: [
      out('latest', 'Latest moving average', true),
      out('first', 'First moving average'),
      out('count', 'Number of averages'),
      out('series', 'All moving averages'),
    ],
    calculate: (i) => {
      const values = parseNumberList(i.data);
      const w = Number(i.span);
      if (w > values.length) return say(['latest', 'first', 'count', 'series'], 'The window is longer than the list');
      const avgs: Dec[] = [];
      for (let start = 0; start + w <= values.length; start++) {
        avgs.push(
          values
            .slice(start, start + w)
            .reduce((a, b) => a.plus(b), D(0))
            .div(w),
        );
      }
      return {
        latest: fmtFixed(avgs[avgs.length - 1], 3),
        first: fmtFixed(avgs[0], 3),
        count: fmtFixed(avgs.length, 0),
        series: avgs.map((a) => fmtFixed(a, 3)).join(', '),
      };
    },
    formulaDescription:
      'For a window of w values, each average is the sum of w consecutive values divided by w. A list of n values gives n − w + 1 averages; a window of 1 returns the data itself.',
    formulaLatex: 'MA_t=\\dfrac{1}{w}\\sum_{j=0}^{w-1}x_{t-j}',
    workedExample:
      'For 12, 15, 11, 18, 21, 19, 24, 22, 27 with a window of 3, the first average is (12 + 15 + 11) ÷ 3 = 12.667 and the last is (24 + 22 + 27) ÷ 3 = 24.333. In all there are 7 averages.',
    faq: [
      {
        question: 'How do I choose the window length?',
        answer:
          'A longer window smooths more but reacts later to genuine changes. Match it to the cycle you want to hide, such as 7 for daily data with a weekly pattern.',
      },
      {
        question: 'Why are there fewer averages than values?',
        answer: 'The first average needs a full window, so the first w − 1 points have no average of their own.',
      },
      {
        question: 'Does it weight recent values more?',
        answer: 'No. A simple moving average treats every value in the window equally. Weighted and exponential versions favour recent values.',
      },
    ],
    scenarios: [
      { label: 'sales run, window 4', inputs: { data: '210 224 198 241 256 233 270 262 281', span: 4 } },
      { label: 'rain gauge, window 2', inputs: { data: '3.2 0 5.1 7.4 1.8 0.6', span: 2 } },
      { label: 'daily steps, window 5', inputs: { data: '6400 8100 7300 9200 5800 10100 8800 7600', span: 5 } },
      { label: 'lap times, window 3', inputs: { data: '71.4 70.9 71.8 70.2 69.9 70.5 69.4', span: 3 } },
      { label: 'stock count, window 6', inputs: { data: '120 118 125 131 128 140 137 142 139 150', span: 6 } },
    ] satisfies Scenario[],
    introOutputs: ['latest'],
    relatedSlugs: ['weighted-average-calculator', 'mean-median-mode-calculator', 'standard-deviation-calculator'],
    checks: [
      { inputs: {}, expect: { latest: '24.333', first: '12.667', series: '12.667, 14.667, 16.667, 19.333, 21.333, 21.667, 24.333', count: '7' } },
      {
        inputs: { span: 1 },
        expect: { latest: '27.000', first: '12.000', series: '12.000, 15.000, 11.000, 18.000, 21.000, 19.000, 24.000, 22.000, 27.000', count: '9' },
      },
      { inputs: { span: 9 }, expect: { latest: '18.778', first: '18.778', series: '18.778', count: '1' } },
      { inputs: { data: '5.5 6.25 7 8.75', span: 2 }, expect: { latest: '7.875', first: '5.875', series: '5.875, 6.625, 7.875', count: '3' } },
      {
        inputs: { data: '100 90 80 70 60 50 40', span: 4 },
        expect: { latest: '55.000', first: '85.000', series: '85.000, 75.000, 65.000, 55.000', count: '4' },
      },
    ],
  },
  {
    slug: 'hypergeometric-distribution-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Distributions',
    title: 'Hypergeometric Distribution Calculator: Sampling Without Replacement',
    h1: 'Hypergeometric Distribution Calculator',
    metaDescription: 'Find the probability of drawing exactly, at most or at least k marked items when sampling without replacement from a finite population.',
    about:
      'Pull a hand of cards from a deck, test a few items from a small lot, or pick winners from a limited pool: once an item is drawn it cannot be drawn again, so the chances shift with every draw. The hypergeometric distribution handles this. Enter the population size, how many of them are marked, how many you draw and the count k you are curious about. You get the probability of exactly k, at most k and at least k, plus the expected count and its spread.',
    inputs: [
      whole('N', 'Population size', 52, 2, 1000),
      whole('K', 'Marked items in the population', 13, 0, 1000),
      whole('n', 'Items drawn', 5, 1, 1000),
      whole('k', 'Marked items in the draw (k)', 2, 0, 1000),
    ],
    outputs: [
      out('exact', 'Probability of exactly k', true),
      out('atmost', 'Probability of at most k'),
      out('atleast', 'Probability of at least k'),
      out('mean', 'Expected number of marked items'),
      out('sd', 'Standard deviation of the count'),
    ],
    calculate: (i) => {
      const [bigN, bigK, n, k] = [i.N, i.K, i.n, i.k].map((v) => Number(v));
      const keys = ['exact', 'atmost', 'atleast', 'mean', 'sd'];
      if (bigK > bigN || n > bigN) return say(keys, 'Successes and draws cannot exceed the population');
      const comb = (a: number, b: number): bigint => {
        if (b < 0 || b > a) return 0n;
        let r = 1n;
        for (let j = 1; j <= Math.min(b, a - b); j++) r = (r * BigInt(a - Math.min(b, a - b) + j)) / BigInt(j);
        return r;
      };
      const total = D(comb(bigN, n).toString());
      const pm = (j: number): Dec => D((comb(bigK, j) * comb(bigN - bigK, n - j)).toString()).div(total);
      let atMost = D(0);
      for (let j = 0; j <= Math.min(k, n); j++) atMost = atMost.plus(pm(j));
      let atLeast = D(0);
      for (let j = k; j <= n; j++) atLeast = atLeast.plus(pm(j));
      const share = D(bigK).div(bigN);
      const variance = D(n)
        .mul(share)
        .mul(ONE.minus(share))
        .mul(D(bigN - n))
        .div(D(bigN - 1));
      const cap = (p: Dec): Dec => (p.gt(1) ? ONE : p);
      return {
        exact: fmtFixed(k > n ? D(0) : pm(k), 6),
        atmost: fmtFixed(cap(atMost), 6),
        atleast: fmtFixed(cap(atLeast), 6),
        mean: fmtFixed(D(n).mul(share), 4),
        sd: fmtFixed(variance.sqrt(), 4),
      };
    },
    formulaDescription:
      'P(X = k) = C(K, k) × C(N − K, n − k) ÷ C(N, n). Cumulative probabilities add these terms. Mean = n K ÷ N and variance = n (K ÷ N)(1 − K ÷ N)(N − n) ÷ (N − 1). Exact big-integer counting is used for the combinations.',
    formulaLatex: 'P(X=k)=\\dfrac{\\binom{K}{k}\\binom{N-K}{n-k}}{\\binom{N}{n}}',
    workedExample:
      'Draw 5 cards from a 52-card deck holding 13 spades. The chance of exactly 2 spades is C(13,2) × C(39,3) ÷ C(52,5) = 0.274280. At most 2 spades has probability 0.907233, at least 2 has 0.367047, and on average 1.2500 spades appear.',
    faq: [
      {
        question: 'When is it different from the binomial distribution?',
        answer: 'When draws are not replaced and the sample is a noticeable share of the population. For a huge population the two agree closely.',
      },
      {
        question: 'What if k is impossible?',
        answer:
          'The exact probability is zero when k exceeds the marked items or the draw size, or would leave too few unmarked items. The page shows that without an error.',
      },
      { question: 'What are typical uses?', answer: 'Lot inspection, card and lottery odds, and capture and recapture counts in ecology.' },
    ],
    scenarios: varied(
      'hypergeometric-distribution-calculator',
      7,
      [
        { name: 'N', lo: 80, hi: 700, step: 5 },
        { name: 'K', lo: 10, hi: 70, step: 1 },
        { name: 'n', lo: 6, hi: 30, step: 1 },
        { name: 'k', lo: 0, hi: 5, step: 1 },
      ],
      [],
      (v) => `lot ${v.N} with ${v.K} marked, take ${v.n}, want ${v.k}`,
    ),
    introOutputs: ['atleast'],
    relatedSlugs: ['binomial-probability-calculator', 'probability-calculator', 'expected-value-calculator'],
    checks: [
      { inputs: {}, expect: { exact: '0.274280', atmost: '0.907233', atleast: '0.367047', mean: '1.2500', sd: '0.9295' } },
      { inputs: { k: 0 }, expect: { exact: '0.221534', atmost: '0.221534', atleast: '1.000000', mean: '1.2500', sd: '0.9295' } },
      { inputs: { N: 40, K: 8, n: 10, k: 4 }, expect: { exact: '0.074834', atmost: '0.985461', atleast: '0.089373', mean: '2.0000', sd: '1.1094' } },
      { inputs: { N: 20, K: 5, n: 3, k: 5 }, expect: { exact: '0.000000', atmost: '1.000000', atleast: '0.000000', mean: '0.7500', sd: '0.7094' } },
      { inputs: { N: 500, K: 60, n: 25, k: 6 }, expect: { exact: '0.044686', atmost: '0.978860', atleast: '0.065825', mean: '3.0000', sd: '1.5853' } },
      { inputs: { N: 10, K: 10, n: 4, k: 4 }, expect: { exact: '1.000000', atmost: '1.000000', atleast: '1.000000', mean: '4.0000', sd: '0.0000' } },
      {
        inputs: { N: 10, K: 12 },
        expect: {
          exact: 'Successes and draws cannot exceed the population',
          atmost: 'Successes and draws cannot exceed the population',
          atleast: 'Successes and draws cannot exceed the population',
          mean: 'Successes and draws cannot exceed the population',
          sd: 'Successes and draws cannot exceed the population',
        },
      },
    ],
  },
  {
    slug: 'anova-f-statistic-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Hypothesis tests',
    title: 'One-Way ANOVA F-Statistic Calculator from Sums of Squares',
    h1: 'One-Way ANOVA F-Statistic Calculator',
    metaDescription:
      'Build the one-way ANOVA table values from the between-group and within-group sums of squares: mean squares, F-statistic, eta-squared and degrees of freedom.',
    about:
      'Analysis of variance compares the averages of several groups at once by splitting the total variation into the part explained by group membership and the leftover scatter inside the groups. If you already hold those two sums of squares, this page completes the table. Enter the between-group sum of squares, the within-group sum of squares, the number of groups and the total number of observations to get the mean squares, the F-statistic, the degrees of freedom and the share of variation explained.',
    inputs: [
      num('ssb', 'Between-group sum of squares', 128.4, 0, 1000000000000),
      num('ssw', 'Within-group sum of squares', 412.6, 0.0001, 1000000000000),
      whole('g', 'Number of groups', 3, 2, 1000),
      whole('N', 'Total observations', 45, 3, 10000000),
    ],
    outputs: [
      out('F', 'F-statistic', true),
      out('msb', 'Mean square between groups'),
      out('msw', 'Mean square within groups'),
      out('eta', 'Eta-squared (share of variation explained)'),
      out('df1', 'Degrees of freedom between'),
      out('df2', 'Degrees of freedom within'),
    ],
    calculate: (i) => {
      const g = toD(i.g);
      const total = toD(i.N);
      const keys = ['F', 'msb', 'msw', 'eta', 'df1', 'df2'];
      if (total.lte(g)) return say(keys, 'Needs more observations than groups');
      const ssb = toD(i.ssb);
      const ssw = toD(i.ssw);
      const d1 = g.minus(1);
      const d2 = total.minus(g);
      const msb = ssb.div(d1);
      const msw = ssw.div(d2);
      return {
        F: fmtFixed(msb.div(msw), 4),
        msb: fmtFixed(msb, 4),
        msw: fmtFixed(msw, 4),
        eta: fmtFixed(ssb.div(ssb.plus(ssw)), 4),
        df1: fmtFixed(d1, 0),
        df2: fmtFixed(d2, 0),
      };
    },
    formulaDescription:
      'df between = g − 1 and df within = N − g. MSB = SSB ÷ df between, MSW = SSW ÷ df within, F = MSB ÷ MSW and η² = SSB ÷ (SSB + SSW). Compare F with the F distribution for the two degrees of freedom.',
    formulaLatex: 'F=\\dfrac{SSB/(g-1)}{SSW/(N-g)}',
    workedExample:
      'Three groups and 45 observations with SSB = 128.4 and SSW = 412.6 have 2 and 42 degrees of freedom. MSB = 64.2000, MSW = 9.8238, so F = 6.5351 and η² = 0.2373: about 24 percent of the variation lies between groups.',
    faq: [
      {
        question: 'What does a large F-statistic mean?',
        answer:
          'The group averages differ by more than the scatter inside the groups would lead you to expect, which is evidence that not all group means are equal.',
      },
      {
        question: 'Does ANOVA say which groups differ?',
        answer: 'No. A significant F only says at least one differs. Follow-up comparisons are needed to find which.',
      },
      {
        question: 'What assumptions does it make?',
        answer: 'Independent observations, roughly normal values inside each group and similar spread across groups.',
      },
    ],
    scenarios: varied(
      'anova-f-statistic-calculator',
      7,
      [
        { name: 'ssb', lo: 5, hi: 900, step: 0.5 },
        { name: 'ssw', lo: 40, hi: 2400, step: 0.5 },
        { name: 'g', lo: 3, hi: 7, step: 1 },
        { name: 'N', lo: 24, hi: 140, step: 1 },
      ],
      [],
      (v) => `${v.g} arms, ${v.N} subjects, between ${v.ssb} within ${v.ssw}`,
    ),
    introOutputs: ['F'],
    relatedSlugs: ['variance-calculator', 'cohens-d-calculator', 'chi-square-goodness-of-fit-calculator'],
    checks: [
      { inputs: {}, expect: { msb: '64.2000', msw: '9.8238', F: '6.5351', eta: '0.2373', df1: '2', df2: '42' } },
      { inputs: { ssb: 0, ssw: 100, g: 4, N: 40 }, expect: { msb: '0.0000', msw: '2.7778', F: '0.0000', eta: '0.0000', df1: '3', df2: '36' } },
      { inputs: { ssb: 950, ssw: 130, g: 5, N: 60 }, expect: { msb: '237.5000', msw: '2.3636', F: '100.4808', eta: '0.8796', df1: '4', df2: '55' } },
      { inputs: { ssb: 12.5, ssw: 48.75, g: 2, N: 20 }, expect: { msb: '12.5000', msw: '2.7083', F: '4.6154', eta: '0.2041', df1: '1', df2: '18' } },
    ],
  },

  // ================================================================ construction quantity estimating
  {
    slug: 'plank-flooring-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Flooring',
    title: 'Plank Flooring Calculator: Planks, Boxes and Spares for a Room',
    h1: 'Plank Flooring Calculator',
    metaDescription:
      'Count the laminate, vinyl or hardwood planks and boxes a room needs from the plank size, planks per box and an allowance for cutting waste.',
    about:
      'Strip flooring arrives in cartons, yet a room is measured in feet, so an order has to bridge the two. Here the count starts from single boards: the room footprint, enlarged by a cutting allowance, is divided by the face of one board and rounded up. Whole cartons follow, and the boards left in the last carton are reported as spares for later repairs. Type the room dimensions in feet, the board width and length in inches, the boards per carton and the allowance.',
    inputs: [
      num('L', 'Room length (ft)', 14.5, 0.1, 10000),
      num('W', 'Room width (ft)', 11.25, 0.1, 10000),
      num('pw', 'Plank width (in)', 7.5, 0.5, 60),
      num('pl', 'Plank length (in)', 48, 3, 240),
      whole('per', 'Planks per box', 10, 1, 500),
      num('waste', 'Waste allowance (%)', 8, 0, 100),
    ],
    outputs: [
      out('area', 'Room footprint (sq ft)'),
      out('rows', 'Courses across the room'),
      out('planks', 'Boards needed with allowance', true),
      out('boxes', 'Cartons to buy'),
      out('spare', 'Spare boards in the last carton'),
    ],
    calculate: (i) => {
      const area = toD(i.L).mul(toD(i.W));
      const planks = area
        .mul(144)
        .mul(ONE.plus(toD(i.waste).div(100)))
        .div(toD(i.pw).mul(toD(i.pl)))
        .ceil();
      const boxes = planks.div(toD(i.per)).ceil();
      return {
        area: fmtFixed(area, 2),
        rows: fmtFixed(toD(i.W).mul(12).div(toD(i.pw)).ceil(), 0),
        planks: fmtFixed(planks, 0),
        boxes: fmtFixed(boxes, 0),
        spare: fmtFixed(boxes.mul(toD(i.per)).minus(planks), 0),
      };
    },
    formulaDescription:
      'Area = length × width. Planks = area × 144 × (1 + waste) ÷ (plank width × plank length), rounded up. Boxes = planks ÷ planks per box, rounded up. Rows = room width in inches ÷ plank width, rounded up.',
    formulaLatex: 'N=\\left\\lceil\\dfrac{144\\,A\\,(1+w)}{b\\,\\ell}\\right\\rceil',
    workedExample:
      'A 14.5 by 11.25 ft room is 163.13 sq ft. With 7.5 by 48 inch planks and 8 percent waste the room takes 71 planks, and at 10 per box that is 8 boxes, leaving 9 spare planks. The room is 18 rows wide.',
    faq: [
      {
        question: 'How much waste should I allow?',
        answer: 'Around 5 to 10 percent for straight runs and 15 percent for diagonal or patterned layouts with many angled cuts.',
      },
      {
        question: 'Why count planks and not square feet?',
        answer: 'Offcuts from a cut plank often cannot be reused, so counting whole planks reflects how the material is really consumed.',
      },
      {
        question: 'Should I buy a few extra boxes?',
        answer: 'Keeping a spare box from the same batch helps with later repairs, because dye lots can differ between purchases.',
      },
    ],
    scenarios: varied(
      'plank-flooring-calculator',
      7,
      [
        { name: 'L', lo: 8, hi: 40, step: 0.25 },
        { name: 'W', lo: 7, hi: 28, step: 0.25 },
        { name: 'pw', lo: 3, hi: 9, step: 0.25 },
        { name: 'pl', lo: 36, hi: 72, step: 1 },
        { name: 'per', lo: 6, hi: 30, step: 1 },
        { name: 'waste', lo: 4, hi: 16, step: 1 },
      ],
      [],
      (v) => `parlour ${v.L} by ${v.W}, strips ${v.pw} by ${v.pl}`,
    ),
    introOutputs: ['planks'],
    relatedSlugs: ['tile-calculator', 'square-footage-calculator', 'baseboard-calculator'],
    checks: [
      { inputs: {}, expect: { area: '163.13', rows: '18', planks: '71', boxes: '8', spare: '9' } },
      { inputs: { waste: 0 }, expect: { area: '163.13', rows: '18', planks: '66', boxes: '7', spare: '4' } },
      { inputs: { L: 30, W: 22, pw: 5, pl: 36, per: 16, waste: 15 }, expect: { area: '660.00', rows: '53', planks: '608', boxes: '38', spare: '0' } },
      { inputs: { L: 6, W: 5, pw: 3.5, pl: 24, per: 24, waste: 5 }, expect: { area: '30.00', rows: '18', planks: '54', boxes: '3', spare: '18' } },
    ],
  },
  {
    slug: 'gutter-and-downspout-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Roofing',
    title: 'Gutter and Downspout Calculator: Sections, Hangers and Outlets',
    h1: 'Gutter and Downspout Calculator',
    metaDescription:
      'Estimate gutter sections, downspouts and hangers for a roofline from the eave length, number of separate runs and the section and hanger spacing.',
    about:
      'Gutters are sold in standard lengths and hung on brackets along the fascia, with a downspout at intervals along each run. Counting them starts from the total eave length. Enter that length, the number of separate runs the roofline breaks into, the longest distance you want between downspouts, the length of one gutter section and the spacing of the hangers. You get the sections to buy, the downspouts, the hangers and the length of the last section that will be cut off.',
    inputs: [
      num('eave', 'Total eave length to cover (ft)', 86, 1, 10000),
      whole('runs', 'Separate gutter runs', 2, 1, 100),
      num('maxsp', 'Longest distance between downspouts (ft)', 35, 5, 200),
      num('sec', 'Length of one section (ft)', 10, 2, 40),
      num('hang', 'Hanger spacing (ft)', 2, 0.5, 6),
    ],
    outputs: [out('sections', 'Gutter sections', true), out('down', 'Downspouts'), out('hangers', 'Hangers'), out('cut', 'Offcut from the last section (ft)')],
    calculate: (i) => {
      const eave = toD(i.eave);
      const runs = toD(i.runs);
      const sections = eave.div(toD(i.sec)).ceil();
      const byDistance = eave.div(toD(i.maxsp)).ceil();
      const down = byDistance.gt(runs) ? byDistance : runs;
      const hangers = runs.mul(eave.div(runs).div(toD(i.hang)).ceil().plus(1));
      return {
        sections: fmtFixed(sections, 0),
        down: fmtFixed(down, 0),
        hangers: fmtFixed(hangers, 0),
        cut: fmtFixed(sections.mul(toD(i.sec)).minus(eave), 2),
      };
    },
    formulaDescription:
      'Sections = eave length ÷ section length, rounded up. Downspouts = the larger of the number of runs and eave length ÷ longest spacing, rounded up. Hangers = runs × (run length ÷ hanger spacing, rounded up, + 1).',
    formulaLatex: 'N_{sections}=\\lceil L/s\\rceil',
    workedExample:
      '86 ft of eave in 2 runs with 10 ft sections needs 9 sections, leaving a 4.00 ft offcut. A downspout at least every 35 ft means 3 downspouts, and hangers every 2 ft come to 46.',
    faq: [
      {
        question: 'Does the count include corners and end caps?',
        answer: 'No. Add one corner piece for each turn and an end cap for each open end of a run, since these are bought separately.',
      },
      {
        question: 'How often should downspouts be placed?',
        answer: 'Practice varies with roof area and rainfall, so this page uses the spacing you enter rather than recommending one.',
      },
      {
        question: 'Why count hangers per run?',
        answer: 'Each run needs a bracket at both ends as well as along its length, so the total is higher than eave length divided by spacing.',
      },
    ],
    scenarios: varied(
      'gutter-and-downspout-calculator',
      7,
      [
        { name: 'eave', lo: 24, hi: 260, step: 2 },
        { name: 'runs', lo: 1, hi: 5, step: 1 },
        { name: 'maxsp', lo: 20, hi: 50, step: 1 },
        { name: 'sec', lo: 8, hi: 20, step: 1 },
        { name: 'hang', lo: 1.5, hi: 3, step: 0.5 },
      ],
      [],
      (v) => `roofline ${v.eave} ft in ${v.runs} runs`,
    ),
    introOutputs: ['down'],
    relatedSlugs: ['roofing-calculator', 'rafter-length-calculator', 'fence-panel-calculator'],
    checks: [
      { inputs: {}, expect: { sections: '9', down: '3', hangers: '46', cut: '4.00' } },
      { inputs: { eave: 20, runs: 1, maxsp: 40 }, expect: { sections: '2', down: '1', hangers: '11', cut: '0.00' } },
      { inputs: { eave: 140, runs: 4, maxsp: 30, sec: 8, hang: 1.5 }, expect: { sections: '18', down: '5', hangers: '100', cut: '4.00' } },
      { inputs: { eave: 40, runs: 1, maxsp: 40, sec: 10, hang: 2 }, expect: { sections: '4', down: '1', hangers: '21', cut: '0.00' } },
      { inputs: { eave: 75, runs: 1, maxsp: 25, sec: 10, hang: 3 }, expect: { sections: '8', down: '3', hangers: '26', cut: '5.00' } },
    ],
  },
  {
    slug: 'wall-insulation-batts-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Insulation',
    title: 'Wall Insulation Batts Calculator: Packs for the Stud Cavities',
    h1: 'Wall Insulation Batts Calculator',
    metaDescription:
      'Estimate how many packs of wall insulation batts to buy from the wall size, window and door openings, the share taken by framing and the pack coverage.',
    about:
      'Batts only go between the framing, so the area to fill is smaller than the wall itself. Start with the wall length and height, take away windows and doors, then remove the share of what is left that is wood. Divide by the coverage printed on a pack, add a cutting allowance and round up. Enter the wall length and height, the opening area, the framing share, the coverage per pack and the waste percentage.',
    inputs: [
      num('L', 'Total wall length (ft)', 64, 1, 10000),
      num('H', 'Wall height (ft)', 8, 1, 100),
      num('open', 'Windows and doors (sq ft)', 96, 0, 100000),
      num('frame', 'Share of the wall taken by framing (%)', 15, 0, 60),
      num('cover', 'Coverage per pack (sq ft)', 40.5, 1, 2000),
      num('waste', 'Cutting allowance (%)', 5, 0, 50),
    ],
    outputs: [
      out('gross', 'Gross wall area (sq ft)'),
      out('net', 'Area between the framing (sq ft)'),
      out('packs', 'Packs to buy', true),
      out('covered', 'Area the packs cover (sq ft)'),
    ],
    calculate: (i) => {
      const gross = toD(i.L).mul(toD(i.H));
      const open = toD(i.open);
      const clear = gross.gt(open) ? gross.minus(open) : D(0);
      const net = clear.mul(ONE.minus(toD(i.frame).div(100)));
      const packs = net
        .mul(ONE.plus(toD(i.waste).div(100)))
        .div(toD(i.cover))
        .ceil();
      return { gross: fmtFixed(gross, 2), net: fmtFixed(net, 2), packs: fmtFixed(packs, 0), covered: fmtFixed(packs.mul(toD(i.cover)), 2) };
    },
    formulaDescription:
      'Gross area = length × height. Area between framing = (gross − openings) × (1 − framing share). Packs = area × (1 + allowance) ÷ pack coverage, rounded up.',
    formulaLatex: 'N=\\left\\lceil\\dfrac{(A-A_o)(1-f)(1+w)}{c}\\right\\rceil',
    workedExample:
      '64 ft of 8 ft wall is 512.00 sq ft. Taking off 96 sq ft of openings and 15 percent framing leaves 353.60 sq ft. With a 5 percent allowance and 40.5 sq ft per pack that is 10 packs, covering 405.00 sq ft.',
    faq: [
      {
        question: 'What share of a wall is framing?',
        answer: 'Walls framed at 16 inches centres typically lose around 15 percent to studs, plates and headers, and more around many openings.',
      },
      {
        question: 'Does the page choose an R-value?',
        answer: 'No. It counts material only. The thickness and rating come from the pack you choose and from local requirements.',
      },
      {
        question: 'Why does the coverage matter?',
        answer: 'Packs state their coverage for a given width and thickness. Using the printed figure keeps the count tied to the product you will buy.',
      },
    ],
    scenarios: varied(
      'wall-insulation-batts-calculator',
      7,
      [
        { name: 'L', lo: 20, hi: 220, step: 1 },
        { name: 'H', lo: 7, hi: 12, step: 0.5 },
        { name: 'open', lo: 0, hi: 320, step: 5 },
        { name: 'frame', lo: 10, hi: 28, step: 0.5 },
        { name: 'cover', lo: 20, hi: 120, step: 0.5 },
        { name: 'waste', lo: 2, hi: 12, step: 1 },
      ],
      [],
      (v) => `${v.L} ft of ${v.H} ft studs, ${v.open} open`,
    ),
    introOutputs: ['packs'],
    relatedSlugs: ['wall-square-footage-calculator', 'wall-r-value-calculator', 'drywall-calculator'],
    checks: [
      { inputs: {}, expect: { gross: '512.00', net: '353.60', packs: '10', covered: '405.00' } },
      { inputs: { frame: 0, waste: 0 }, expect: { gross: '512.00', net: '416.00', packs: '11', covered: '445.50' } },
      { inputs: { L: 120, H: 9, open: 210, frame: 22, cover: 58.67, waste: 10 }, expect: { gross: '1,080.00', net: '678.60', packs: '13', covered: '762.71' } },
      { inputs: { L: 18, H: 8, open: 0, frame: 12.5, cover: 23.4, waste: 3 }, expect: { gross: '144.00', net: '126.00', packs: '6', covered: '140.40' } },
    ],
  },
  {
    slug: 'stair-stringer-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Stairs',
    title: 'Stair Stringer Calculator: Layout, Stringer Length and Stock Board',
    h1: 'Stair Stringer Calculator',
    metaDescription:
      'Lay out a straight stair from total rise: number of risers, exact riser height, run, the stringer length along the slope and how many stringers to cut.',
    about:
      'A flight of steps is laid out by dividing the height between two floors into equal increments. You name a preferred increment, the page settles on the nearest whole count, and each step then shares the exact leftover. The carrying beams follow the diagonal from the lower landing to the upper one. Enter the floor-to-floor height in inches, the preferred increment, the horizontal depth of a step, the width of the flight and the beam spacing. You then get the step count, the diagonal and a lumber length to buy. The same figures drive the plumb and seat cuts marked with a framing square, and the stock length leaves a little extra for squaring off both ends.',
    inputs: [
      num('rise', 'Floor-to-floor height (in)', 108, 2, 600),
      num('target', 'Preferred step height (in)', 7.25, 4, 10),
      num('tread', 'Horizontal depth of a step (in)', 10.5, 6, 16),
      num('width', 'Stair width (in)', 42, 12, 240),
      sel('sp', 'Stringer spacing', '16', [
        ['12', '12 inches apart'],
        ['16', '16 inches apart'],
        ['24', '24 inches apart'],
      ]),
    ],
    outputs: [
      out('risers', 'Count of steps'),
      out('riser', 'Exact step height (in)'),
      out('treads', 'Treads to cut'),
      out('run', 'Horizontal reach (in)'),
      out('length', 'Diagonal length of the stringer (ft)'),
      out('stock', 'Stock board length to buy (ft)', true),
      out('stringers', 'Stringers to cut'),
    ],
    calculate: (i) => {
      const rise = toD(i.rise);
      const risers = rise.div(toD(i.target)).plus('0.5').floor();
      const r = risers.lt(1) ? ONE : risers;
      const treads = r.minus(1);
      const run = treads.mul(toD(i.tread));
      const length = rise.pow(2).plus(run.pow(2)).sqrt().div(12);
      const stringers = toD(i.width).div(toD(i.sp)).ceil().plus(1);
      return {
        risers: fmtFixed(r, 0),
        riser: fmtFixed(rise.div(r), 3),
        treads: fmtFixed(treads, 0),
        run: fmtFixed(run, 2),
        length: fmtFixed(length, 2),
        stock: fmtFixed(length.div(2).ceil().mul(2), 0),
        stringers: fmtFixed(stringers, 0),
      };
    },
    formulaDescription:
      'Risers = total rise ÷ target, rounded to the nearest whole number. Riser height = rise ÷ risers. Treads = risers − 1 and run = treads × tread depth. Length along the slope = √(rise² + run²) ÷ 12. Stock board = that length rounded up to the next even foot. Stringers = width ÷ spacing, rounded up, + 1.',
    formulaLatex: '\\ell=\\sqrt{H^{2}+R^{2}}',
    workedExample:
      'A 108 in rise with a 7.25 in target gives 15 risers of exactly 7.200 in, 14 treads and a run of 147.00 in. The stringer measures 15.20 ft along the slope, so buy 16 ft boards, and 4 stringers cover a 42 in stair at 16 in spacing.',
    faq: [
      {
        question: 'Why is there one tread fewer than risers?',
        answer: 'The top step is the upper floor itself, so a stair with 15 risers has only 14 treads cut into the stringer.',
      },
      {
        question: 'Does this check strength or building rules?',
        answer: 'No. It only does the layout arithmetic. Dimensions, stringer sizing and rules are set by your local code and a qualified person.',
      },
      {
        question: 'Why round the stock board up?',
        answer: 'The board must be at least as long as the slope plus allowance for the top and bottom cuts, and lumber is sold in two-foot steps.',
      },
    ],
    scenarios: varied(
      'stair-stringer-calculator',
      5,
      [
        { name: 'rise', lo: 24, hi: 180, step: 0.5 },
        { name: 'target', lo: 6.5, hi: 8, step: 0.25 },
        { name: 'tread', lo: 9, hi: 12, step: 0.25 },
        { name: 'width', lo: 30, hi: 96, step: 1 },
      ],
      [{ name: 'sp', options: ['12', '16', '24'] }],
      (v) => `flight of ${v.rise} in, steps near ${v.target}`,
    ),
    introOutputs: ['stock'],
    relatedSlugs: ['stair-rise-and-run-calculator', 'rafter-length-calculator', 'deck-board-calculator'],
    checks: [
      { inputs: {}, expect: { risers: '15', riser: '7.200', treads: '14', run: '147.00', length: '15.20', stock: '16', stringers: '4' } },
      {
        inputs: { rise: 30, target: 7.5, tread: 11, width: 36, sp: '12' },
        expect: { risers: '4', riser: '7.500', treads: '3', run: '33.00', length: '3.72', stock: '4', stringers: '4' },
      },
      {
        inputs: { rise: 64.5, width: 60, sp: '24' },
        expect: { risers: '9', riser: '7.167', treads: '8', run: '84.00', length: '8.83', stock: '10', stringers: '4' },
      },
      { inputs: { rise: 4, target: 7.5 }, expect: { risers: '1', riser: '4.000', treads: '0', run: '0.00', length: '0.33', stock: '2', stringers: '4' } },
      {
        inputs: { rise: 156, target: 7.75, tread: 10, width: 48, sp: '16' },
        expect: { risers: '20', riser: '7.800', treads: '19', run: '190.00', length: '20.49', stock: '22', stringers: '4' },
      },
    ],
  },
  {
    slug: 'floor-joist-count-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Framing',
    title: 'Floor Joist Count Calculator for a Given Spacing',
    h1: 'Floor Joist Count Calculator',
    metaDescription:
      'Count the joists that fit along a floor or deck at 12, 16, 19.2 or 24 inch spacing, with the width of the last bay and the total lineal feet of lumber.',
    about:
      'Joists are laid out at a steady spacing from one end, with a final joist closing the far side. This page counts them. Enter the length of the floor measured along the row of joists, choose the on-centre spacing and give the length of each joist. You get the joist count including both outer joists, the number of bays between them, the width of the last bay, which is often narrower, and the total lineal feet of lumber. It is a counting aid and says nothing about sizes or spans.',
    inputs: [
      num('L', 'Length of the floor along the row of joists (ft)', 18, 1, 500),
      sel('sp', 'On-centre spacing', '16', [
        ['12', '12 inches'],
        ['16', '16 inches'],
        ['19.2', '19.2 inches'],
        ['24', '24 inches'],
      ]),
      num('jl', 'Length of each joist (ft)', 12, 1, 60),
    ],
    outputs: [
      out('joists', 'Joists needed', true),
      out('bays', 'Bays between joists'),
      out('last', 'Width of the last bay (in)'),
      out('lineal', 'Total lineal feet of joist lumber'),
    ],
    calculate: (i) => {
      const spacing = toD(i.sp);
      const total = toD(i.L).mul(12);
      const joists = total.div(spacing).ceil().plus(1);
      return {
        joists: fmtFixed(joists, 0),
        bays: fmtFixed(joists.minus(1), 0),
        last: fmtFixed(total.minus(joists.minus(2).mul(spacing)), 2),
        lineal: fmtFixed(joists.mul(toD(i.jl)), 1),
      };
    },
    formulaDescription:
      'Joists = floor length in inches ÷ spacing, rounded up, + 1. Bays = joists − 1. The last bay is the length minus (joists − 2) full spacings. Lineal feet = joists × joist length.',
    formulaLatex: 'N=\\left\\lceil L/s\\right\\rceil+1',
    workedExample:
      'An 18 ft floor at 16 in spacing is 216 in, which is 13.5 spaces, so 14 + 1 = 15 joists with 14 bays. The last bay is 216 − 13 × 16 = 8.00 in wide. With 12 ft joists the order is 180.0 lineal feet.',
    faq: [
      {
        question: 'Why does 19.2 inch spacing exist?',
        answer: 'Five bays of 19.2 inches span exactly 8 feet, which suits 4 by 8 sheets, just as 16 inch spacing does with three bays of 16 to 4 feet.',
      },
      { question: 'Does the count include rim joists?', answer: 'No. Rim and end joists are separate pieces, so add them from the perimeter.' },
      {
        question: 'Can I use this to choose the lumber size?',
        answer: 'No. Sizing depends on span, load and species and belongs with an engineer or the span tables in your local code.',
      },
    ],
    scenarios: varied(
      'floor-joist-count-calculator',
      5,
      [
        { name: 'L', lo: 6, hi: 48, step: 0.25 },
        { name: 'jl', lo: 6, hi: 20, step: 1 },
      ],
      [{ name: 'sp', options: ['12', '16', '19.2', '24'] }],
      (v) => `${v.L} ft run at ${v.sp} in centres`,
    ),
    introOutputs: ['joists'],
    relatedSlugs: ['wall-stud-calculator', 'deck-board-calculator', 'board-foot-calculator'],
    checks: [
      { inputs: {}, expect: { joists: '15', bays: '14', last: '8.00', lineal: '180.0' } },
      { inputs: { sp: '12' }, expect: { joists: '19', bays: '18', last: '12.00', lineal: '228.0' } },
      { inputs: { sp: '19.2', L: 24, jl: 14 }, expect: { joists: '16', bays: '15', last: '19.20', lineal: '224.0' } },
      { inputs: { sp: '24', L: 9.5, jl: 10 }, expect: { joists: '6', bays: '5', last: '18.00', lineal: '60.0' } },
      { inputs: { L: 16, sp: '16', jl: 8 }, expect: { joists: '13', bays: '12', last: '16.00', lineal: '104.0' } },
    ],
  },
  {
    slug: 'baluster-spacing-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Stairs',
    title: 'Baluster Spacing Calculator: Count and Even Gaps Along a Rail',
    h1: 'Baluster Spacing Calculator',
    metaDescription: 'Find how many balusters fit along a rail for a chosen largest gap, and the even gap and centre-to-centre spacing that results.',
    about:
      'Evenly spaced balusters look right only if the gap works out the same everywhere, including at the ends against the posts. The trick is to choose the number of balusters first, so that no gap is bigger than your limit, then share the leftover room equally. Enter the clear length of the rail between posts, the width of one baluster and the largest gap you want to allow. The page gives the count, the even gap, the centre-to-centre spacing and the width the balusters fill.',
    inputs: [
      num('L', 'Clear rail length between posts (in)', 94, 1, 2000),
      num('w', 'Baluster width (in)', 1.5, 0.25, 12),
      num('g', 'Largest gap allowed (in)', 3.75, 0.5, 12),
    ],
    outputs: [
      out('n', 'Balusters needed', true),
      out('gap', 'Even gap between pieces (in)'),
      out('cc', 'Centre-to-centre spacing (in)'),
      out('filled', 'Total width taken by balusters (in)'),
    ],
    calculate: (i) => {
      const length = toD(i.L);
      const w = toD(i.w);
      const g = toD(i.g);
      const raw = length.minus(g).div(w.plus(g)).ceil();
      const n = raw.lt(0) ? D(0) : raw;
      const gap = length.minus(n.mul(w)).div(n.plus(1));
      return { n: fmtFixed(n, 0), gap: fmtFixed(gap, 3), cc: fmtFixed(gap.plus(w), 3), filled: fmtFixed(n.mul(w), 2) };
    },
    formulaDescription:
      'Balusters n = (rail length − largest gap) ÷ (baluster width + largest gap), rounded up. The even gap is (rail length − n × width) ÷ (n + 1). Centre-to-centre = gap + width.',
    formulaLatex: 'n=\\left\\lceil\\dfrac{L-g}{w+g}\\right\\rceil,\\quad s=\\dfrac{L-nw}{n+1}',
    workedExample:
      'A 94 in rail with 1.5 in balusters and a 3.75 in limit needs 18 balusters. They fill 27.00 in, leaving 67 in shared among 19 gaps of 3.526 in, so the centres are 5.026 in apart.',
    faq: [
      {
        question: 'Why are there n + 1 gaps?',
        answer: 'There is a gap on each side of every baluster, including one against each post, so there is always one more gap than balusters.',
      },
      {
        question: 'What limit should I use for the gap?',
        answer: 'Use the figure your local rules and the inspector require. This page only does the arithmetic for the limit you type in.',
      },
      {
        question: 'What if the rail is on a slope?',
        answer: 'Measure along the rail, not horizontally. Then the same formulas apply, with the baluster cut to follow the angle.',
      },
    ],
    scenarios: varied(
      'baluster-spacing-calculator',
      7,
      [
        { name: 'L', lo: 30, hi: 240, step: 0.5 },
        { name: 'w', lo: 0.75, hi: 3.5, step: 0.25 },
        { name: 'g', lo: 2.5, hi: 5.5, step: 0.25 },
      ],
      [],
      (v) => `rail ${v.L} in with ${v.w} in pickets, gap max ${v.g}`,
    ),
    introOutputs: ['n'],
    relatedSlugs: ['stair-stringer-calculator', 'fence-panel-calculator', 'deck-board-calculator'],
    checks: [
      { inputs: {}, expect: { n: '18', gap: '3.526', cc: '5.026', filled: '27.00' } },
      { inputs: { L: 3, g: 3.75 }, expect: { n: '0', gap: '3.000', cc: '4.500', filled: '0.00' } },
      { inputs: { L: 48, w: 1.25, g: 4 }, expect: { n: '9', gap: '3.675', cc: '4.925', filled: '11.25' } },
      { inputs: { L: 200, w: 2, g: 3.5 }, expect: { n: '36', gap: '3.459', cc: '5.459', filled: '72.00' } },
      { inputs: { L: 36, w: 1.5, g: 3.75 }, expect: { n: '7', gap: '3.188', cc: '4.688', filled: '10.50' } },
    ],
  },
  {
    slug: 'board-and-batten-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Cladding',
    title: 'Board and Batten Calculator: Boards, Battens and Linear Feet',
    h1: 'Board and Batten Calculator',
    metaDescription:
      'Count the wide boards and narrow battens for a board and batten wall from its width and height, the board and batten widths and the planned gap.',
    about:
      'Board and batten cladding alternates wide vertical boards with narrow strips that cover the joints. Because the strips hide the gaps, the layout is flexible, which lets you spread the boards evenly across the wall instead of ending with a sliver. Enter the wall width and height, the width of a board, the width of a batten and the gap you plan between boards. The page counts boards and battens and shows the even gap that results, with linear feet of each for ordering.',
    inputs: [
      num('W', 'Wall width (ft)', 18, 1, 500),
      num('H', 'Wall height (ft)', 8, 1, 60),
      num('b', 'Board width (in)', 7.25, 2, 24),
      num('bat', 'Batten width (in)', 1.5, 0.5, 8),
      num('gap', 'Planned gap between boards (in)', 0.75, 0.25, 4),
      sel('ends', 'Battens against the corners', 'yes', [
        ['yes', 'Yes, one at each end'],
        ['no', 'No, gaps only'],
      ]),
    ],
    outputs: [
      out('boards', 'Boards', true),
      out('battens', 'Battens'),
      out('gap', 'Even gap after spreading (in)'),
      out('bl', 'Linear feet of boards'),
      out('btl', 'Linear feet of battens'),
    ],
    calculate: (i) => {
      const keys = ['boards', 'battens', 'gap', 'bl', 'btl'];
      const wall = toD(i.W).mul(12);
      const b = toD(i.b);
      const g = toD(i.gap);
      const n = wall.plus(g).div(b.plus(g)).floor();
      if (n.lt(2)) return say(keys, 'The wall is too narrow for two boards');
      const spread = wall.minus(n.mul(b)).div(n.minus(1));
      const battens = n.minus(1).plus(String(i.ends) === 'yes' ? 2 : 0);
      const height = toD(i.H);
      return {
        boards: fmtFixed(n, 0),
        battens: fmtFixed(battens, 0),
        gap: fmtFixed(spread, 3),
        bl: fmtFixed(n.mul(height), 1),
        btl: fmtFixed(battens.mul(height), 1),
      };
    },
    formulaDescription:
      'Boards n = (wall width + gap) ÷ (board width + gap), rounded down. Even gap = (wall width − n × board width) ÷ (n − 1). Battens = n − 1, plus 2 if one sits at each end. Linear feet = count × wall height.',
    formulaLatex: 'n=\\left\\lfloor\\dfrac{W+g}{b+g}\\right\\rfloor',
    workedExample:
      'An 18 ft wall (216 in) with 7.25 in boards and a 0.75 in gap fits 27 boards. Spread evenly, the gap becomes 0.779 in. With battens at both ends that is 28 battens, and an 8 ft height gives 216.0 ft of board and 224.0 ft of batten.',
    faq: [
      {
        question: 'Why round the number of boards down?',
        answer: 'Rounding down keeps every board whole and widens each gap slightly. The battens, being wider than the gap, still hide it.',
      },
      {
        question: 'Should the batten be wider than the gap?',
        answer: 'Yes, it must overlap both neighbouring boards. If the spread gap exceeds the batten width, change the planned gap or board width.',
      },
      {
        question: 'Do I need to subtract windows and doors?',
        answer: 'This page counts for a full-height wall. For openings, count the boards across the wall and reduce lengths by the height of each opening.',
      },
    ],
    scenarios: varied(
      'board-and-batten-calculator',
      7,
      [
        { name: 'W', lo: 8, hi: 60, step: 0.5 },
        { name: 'H', lo: 7, hi: 12, step: 0.5 },
        { name: 'b', lo: 5.5, hi: 11.25, step: 0.25 },
        { name: 'bat', lo: 1.5, hi: 3, step: 0.25 },
        { name: 'gap', lo: 0.5, hi: 1.5, step: 0.25 },
      ],
      [{ name: 'ends', options: ['yes', 'no'] }],
      (v) => `gable wall ${v.W} by ${v.H} ft`,
    ),
    introOutputs: ['boards'],
    relatedSlugs: ['siding-squares-calculator', 'wall-square-footage-calculator', 'baseboard-calculator'],
    checks: [
      { inputs: {}, expect: { boards: '27', battens: '28', gap: '0.779', bl: '216.0', btl: '224.0' } },
      { inputs: { ends: 'no' }, expect: { boards: '27', battens: '26', gap: '0.779', bl: '216.0', btl: '208.0' } },
      { inputs: { W: 6, H: 9, b: 11.25, bat: 2.5, gap: 1.5 }, expect: { boards: '5', battens: '6', gap: '3.938', bl: '45.0', btl: '54.0' } },
      { inputs: { W: 40, H: 10, b: 5.5, bat: 1.5, gap: 0.5, ends: 'no' }, expect: { boards: '80', battens: '79', gap: '0.506', bl: '800.0', btl: '790.0' } },
      {
        inputs: { W: 0.5, H: 8, b: 11.25, bat: 2, gap: 1 },
        expect: {
          boards: 'The wall is too narrow for two boards',
          battens: 'The wall is too narrow for two boards',
          gap: 'The wall is too narrow for two boards',
          bl: 'The wall is too narrow for two boards',
          btl: 'The wall is too narrow for two boards',
        },
      },
    ],
  },
  {
    slug: 'siding-squares-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Cladding',
    title: 'Siding Squares Calculator for Walls and Gables',
    h1: 'Siding Squares Calculator',
    metaDescription:
      'Total the siding area of a house from its perimeter, wall height and triangular gables, subtract openings and convert to squares with waste.',
    about:
      'Siding is priced and packed by the square, which is 100 square feet of wall. To find how many you need, add the main walls and the triangular gable ends, subtract the windows and doors, then allow for cutting waste. Enter the perimeter and wall height, the base, rise and number of gables, the opening area and the waste percentage. The page returns gross and net area, the exact squares, and a figure rounded up to the next quarter square for ordering.',
    inputs: [
      num('per', 'House perimeter (ft)', 156, 4, 5000),
      num('H', 'Wall height (ft)', 9, 2, 100),
      num('gb', 'Gable base (ft)', 28, 0, 200),
      num('gr', 'Gable rise (ft)', 7, 0, 60),
      whole('gn', 'Number of gables', 2, 0, 20),
      num('open', 'Windows and doors (sq ft)', 210, 0, 100000),
      num('waste', 'Waste allowance (%)', 10, 0, 50),
    ],
    outputs: [
      out('gross', 'Walls plus gables (sq ft)'),
      out('net', 'Area to side after openings (sq ft)'),
      out('sq', 'Squares with waste'),
      out('order', 'Squares to order', true),
    ],
    calculate: (i) => {
      const gables = toD(i.gb).mul(toD(i.gr)).div(2).mul(toD(i.gn));
      const gross = toD(i.per).mul(toD(i.H)).plus(gables);
      const open = toD(i.open);
      const net = gross.gt(open) ? gross.minus(open) : D(0);
      const sq = net.mul(ONE.plus(toD(i.waste).div(100))).div(100);
      return { gross: fmtFixed(gross, 2), net: fmtFixed(net, 2), sq: fmtFixed(sq, 2), order: fmtFixed(sq.mul(4).ceil().div(4), 2) };
    },
    formulaDescription:
      'Walls = perimeter × height. Each gable = ½ × base × rise. Net area = walls + gables − openings. Squares = net area × (1 + waste) ÷ 100, rounded up to the next quarter for the order.',
    formulaLatex: 'S=\\dfrac{(P\\,h+\\tfrac12 bg\\,r-A_o)(1+w)}{100}',
    workedExample:
      'A 156 ft perimeter with 9 ft walls is 1,404 sq ft, and two gables of 28 ft by 7 ft add 196 sq ft, so 1,600.00 in all. After 210 sq ft of openings, 1,390.00 sq ft remains. With 10 percent waste that is 15.29 squares, ordered as 15.50.',
    faq: [
      {
        question: 'What is a square of siding?',
        answer: 'A square covers 100 square feet of wall. Many sellers pack lap siding by the square, though some pack by the piece.',
      },
      {
        question: 'How much waste is typical?',
        answer: 'About 10 percent for plain walls, and 15 percent or more for houses with many corners, dormers or diagonal runs.',
      },
      {
        question: 'Is trim included?',
        answer: 'No. Corner posts, J-channel, starter strips and trim around openings are counted separately by their lengths.',
      },
    ],
    scenarios: varied(
      'siding-squares-calculator',
      7,
      [
        { name: 'per', lo: 80, hi: 320, step: 2 },
        { name: 'H', lo: 8, hi: 20, step: 0.5 },
        { name: 'gb', lo: 16, hi: 40, step: 1 },
        { name: 'gr', lo: 4, hi: 14, step: 0.5 },
        { name: 'gn', lo: 0, hi: 4, step: 1 },
        { name: 'open', lo: 40, hi: 520, step: 5 },
        { name: 'waste', lo: 6, hi: 18, step: 1 },
      ],
      [],
      (v) => `outline ${v.per} ft by ${v.H} ft, ${v.gn} peaks`,
    ),
    introOutputs: ['order'],
    relatedSlugs: ['board-and-batten-calculator', 'wall-square-footage-calculator', 'roofing-calculator'],
    checks: [
      { inputs: {}, expect: { gross: '1,600.00', net: '1,390.00', sq: '15.29', order: '15.50' } },
      { inputs: { gn: 0, open: 0, waste: 0 }, expect: { gross: '1,404.00', net: '1,404.00', sq: '14.04', order: '14.25' } },
      { inputs: { per: 96, H: 8, gb: 24, gr: 6, gn: 1, open: 95, waste: 12 }, expect: { gross: '840.00', net: '745.00', sq: '8.34', order: '8.50' } },
      { inputs: { per: 260, H: 18, gb: 36, gr: 11, gn: 4, open: 520, waste: 15 }, expect: { gross: '5,472.00', net: '4,952.00', sq: '56.95', order: '57.00' } },
    ],
  },
  {
    slug: 'fence-panel-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Fencing',
    title: 'Fence Panel Calculator: Panels, Posts and Even Panel Width',
    h1: 'Fence Panel Calculator',
    metaDescription: 'Count the prefabricated fence panels and posts for a straight run from its length, panel width, post thickness and any gate opening.',
    about:
      'Prefabricated panels sit between posts, and each post takes up a little of the run. To plan a straight fence, subtract the gate opening, then see how many panels plus posts fit in what remains. Enter the total run, the panel width, the post thickness and the gate width. The page counts the panels and posts, and shows the width each panel would have if you spread the run evenly instead of cutting one short panel at the end.',
    inputs: [
      num('L', 'Total run (ft)', 148, 1, 10000),
      num('pw', 'Panel width (ft)', 8, 1, 20),
      num('post', 'Post thickness (in)', 3.5, 1, 12),
      num('gate', 'Gate opening (ft, 0 for none)', 4, 0, 40),
    ],
    outputs: [
      out('panels', 'Panels', true),
      out('posts', 'Posts including gate post'),
      out('each', 'Panel width if spread evenly (ft)'),
      out('fenced', 'Run to fill with panels (ft)'),
    ],
    calculate: (i) => {
      const postFt = toD(i.post).div(12);
      const gate = toD(i.gate);
      const usable = toD(i.L).minus(gate);
      const raw = usable.minus(postFt).div(toD(i.pw).plus(postFt)).ceil();
      const n = raw.lt(1) ? ONE : raw;
      const each = usable.minus(n.plus(1).mul(postFt)).div(n);
      return { panels: fmtFixed(n, 0), posts: fmtFixed(n.plus(1).plus(gate.gt(0) ? 1 : 0), 0), each: fmtFixed(each, 2), fenced: fmtFixed(usable, 2) };
    },
    formulaDescription:
      'Run to fill = total run − gate. Panels = (run to fill − post thickness) ÷ (panel width + post thickness), rounded up. Posts = panels + 1, plus one more when a gate is fitted. Even width = (run to fill − (panels + 1) × post thickness) ÷ panels.',
    formulaLatex: 'n=\\left\\lceil\\dfrac{L-p}{w+p}\\right\\rceil',
    workedExample:
      'A 148 ft run with a 4 ft gate leaves 144.00 ft. With 8 ft panels and 3.5 in posts that takes 18 panels and 19 + 1 = 20 posts. Spreading the run evenly gives panels 7.69 ft wide.',
    faq: [
      {
        question: 'Why is the even width below the panel width?',
        answer: 'Rounding the count up means one panel too many for the length, so each is trimmed slightly or the post spacing is reduced.',
      },
      {
        question: 'Does the page cover corners or ends?',
        answer: 'Corner and end posts are counted as part of the n + 1 posts for a straight run. A fence with turns is best planned section by section.',
      },
      {
        question: 'How is this different from the fence post page?',
        answer: 'The post page spaces posts for rails. This one starts from ready-made panels of a fixed width and counts how many fit.',
      },
    ],
    scenarios: varied(
      'fence-panel-calculator',
      7,
      [
        { name: 'L', lo: 30, hi: 480, step: 1 },
        { name: 'pw', lo: 4, hi: 10, step: 0.5 },
        { name: 'post', lo: 2.5, hi: 6, step: 0.5 },
        { name: 'gate', lo: 0, hi: 12, step: 1 },
      ],
      [],
      (v) => `boundary ${v.L} ft, ${v.pw} ft sections, gate ${v.gate}`,
    ),
    introOutputs: ['panels'],
    relatedSlugs: ['fence-post-calculator', 'baluster-spacing-calculator', 'deck-board-calculator'],
    checks: [
      { inputs: {}, expect: { panels: '18', posts: '20', each: '7.69', fenced: '144.00' } },
      { inputs: { gate: 0 }, expect: { panels: '18', posts: '19', each: '7.91', fenced: '148.00' } },
      { inputs: { L: 60, pw: 6, post: 5.5, gate: 3.5 }, expect: { panels: '9', posts: '11', each: '5.77', fenced: '56.50' } },
      { inputs: { L: 40, pw: 8, post: 4, gate: 0 }, expect: { panels: '5', posts: '6', each: '7.60', fenced: '40.00' } },
      { inputs: { L: 17, pw: 8, post: 3.5, gate: 0 }, expect: { panels: '3', posts: '4', each: '5.28', fenced: '17.00' } },
    ],
  },
  {
    slug: 'paver-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Hardscape',
    title: 'Paver Calculator: Units, Base Gravel and Bedding Sand for a Patio',
    h1: 'Paver Calculator',
    metaDescription: 'Estimate the number of pavers for a patio or path, with joint width and waste, plus cubic yards of base gravel and bedding sand.',
    about:
      'A paved area needs three materials: the pavers themselves, a compacted base of gravel and a thin bed of sand to set them in. This page estimates all three. Each paver takes up its own size plus half a joint on every side, which is why a tight joint still changes the count. Enter the patio length and width, the paver size, the joint width, the waste percentage and the depths of base and sand. You get the unit count and both volumes in cubic yards.',
    inputs: [
      num('L', 'Patio length (ft)', 16, 0.5, 2000),
      num('W', 'Patio width (ft)', 12, 0.5, 2000),
      num('pl', 'Paver length (in)', 8, 2, 48),
      num('pw', 'Paver width (in)', 4, 2, 48),
      num('j', 'Joint width (in)', 0.125, 0, 2),
      num('waste', 'Waste allowance (%)', 10, 0, 50),
      num('base', 'Base gravel depth (in)', 4, 0, 24),
      num('sand', 'Bedding sand depth (in)', 1, 0, 6),
    ],
    outputs: [
      out('area', 'Patio footprint (sq ft)'),
      out('per', 'Pavers per square foot'),
      out('pavers', 'Pavers to buy', true),
      out('base', 'Base gravel (cubic yards)'),
      out('sand', 'Bedding sand (cubic yards)'),
    ],
    calculate: (i) => {
      const area = toD(i.L).mul(toD(i.W));
      const j = toD(i.j);
      const unit = toD(i.pl).plus(j).mul(toD(i.pw).plus(j)).div(144);
      const pavers = area
        .div(unit)
        .mul(ONE.plus(toD(i.waste).div(100)))
        .ceil();
      const cubic = (depth: Dec): Dec => area.mul(depth).div(12).div(27);
      return {
        area: fmtFixed(area, 2),
        per: fmtFixed(ONE.div(unit), 3),
        pavers: fmtFixed(pavers, 0),
        base: fmtFixed(cubic(toD(i.base)), 2),
        sand: fmtFixed(cubic(toD(i.sand)), 2),
      };
    },
    formulaDescription:
      'Area of one paver with its joint = (length + joint) × (width + joint) ÷ 144 sq ft. Pavers = area ÷ that × (1 + waste), rounded up. Volume in cubic yards = area × depth in inches ÷ 12 ÷ 27.',
    formulaLatex: 'N=\\left\\lceil\\dfrac{A(1+w)}{(\\ell+j)(b+j)/144}\\right\\rceil',
    workedExample:
      'A 16 by 12 ft patio is 192.00 sq ft. An 8 by 4 in paver with a 0.125 in joint covers 0.2327 sq ft, about 4.297 per square foot, so with 10 percent waste the order is 908 pavers. A 4 in base needs 2.37 cubic yards and a 1 in sand bed 0.59.',
    faq: [
      {
        question: 'Does the base depth depend on the use?',
        answer: 'It does, and this page does not set it for you. Use the depth recommended for your soil and traffic and type it in.',
      },
      {
        question: 'Why does the joint matter?',
        answer: 'Each paver occupies its size plus a share of the joint, so wider joints mean slightly fewer pavers per square foot.',
      },
      { question: 'Do I need extra for edge cuts?', answer: 'Yes. Curves and edge cuts raise waste, so use 10 to 15 percent for a pattern with many angles.' },
    ],
    scenarios: varied(
      'paver-calculator',
      7,
      [
        { name: 'L', lo: 6, hi: 60, step: 0.5 },
        { name: 'W', lo: 5, hi: 40, step: 0.5 },
        { name: 'pl', lo: 4, hi: 24, step: 0.5 },
        { name: 'pw', lo: 4, hi: 16, step: 0.5 },
        { name: 'j', lo: 0.0625, hi: 0.5, step: 0.0625 },
        { name: 'waste', lo: 5, hi: 15, step: 1 },
        { name: 'base', lo: 2, hi: 8, step: 0.5 },
      ],
      [],
      (v) => `terrace ${v.L} by ${v.W}, units ${v.pl} by ${v.pw}`,
    ),
    introOutputs: ['pavers'],
    relatedSlugs: ['gravel-calculator', 'tile-calculator', 'brick-calculator'],
    checks: [
      { inputs: {}, expect: { area: '192.00', per: '4.297', pavers: '908', base: '2.37', sand: '0.59' } },
      { inputs: { waste: 0 }, expect: { area: '192.00', per: '4.297', pavers: '825', base: '2.37', sand: '0.59' } },
      {
        inputs: { L: 30, W: 20, pl: 12, pw: 12, j: 0.25, waste: 7, base: 6, sand: 1.5 },
        expect: { area: '600.00', per: '0.960', pavers: '617', base: '11.11', sand: '2.78' },
      },
      {
        inputs: { L: 7, W: 5, pl: 16, pw: 16, j: 0.5, waste: 12, base: 0, sand: 1 },
        expect: { area: '35.00', per: '0.529', pavers: '21', base: '0.00', sand: '0.11' },
      },
    ],
  },
  {
    slug: 'plywood-sheet-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Sheet goods',
    title: 'Plywood Sheet Calculator: Sheets Needed for a Floor, Wall or Roof Deck',
    h1: 'Plywood Sheet Calculator',
    metaDescription:
      'Count how many 4 by 8, 4 by 10 or 4 by 12 sheets of plywood or OSB cover an area, with a waste allowance and the leftover after the last sheet.',
    about:
      'Subfloor and roof deck panels are made in a handful of stock formats, and the purchase depends on the plan dimensions, the format chosen and how much material the edges and cutouts consume. Give the length and width in feet, pick the format and set a loss percentage. You will see the plan dimensions multiplied out, the whole panels to purchase, what they add up to and the surplus left once the deck is closed in.',
    inputs: [
      num('L', 'Surface length (ft)', 24, 0.5, 2000),
      num('W', 'Surface width (ft)', 18, 0.5, 2000),
      sel('size', 'Panel format', '32', [
        ['32', '4 ft by 8 ft (32 sq ft)'],
        ['40', '4 ft by 10 ft (40 sq ft)'],
        ['48', '4 ft by 12 ft (48 sq ft)'],
      ]),
      num('waste', 'Loss allowance (%)', 10, 0, 50),
    ],
    outputs: [
      out('area', 'Plan size (sq ft)'),
      out('sheets', 'Panels to buy', true),
      out('covered', 'Combined panel size (sq ft)'),
      out('spare', 'Surplus once finished (sq ft)'),
    ],
    calculate: (i) => {
      const area = toD(i.L).mul(toD(i.W));
      const sheetArea = toD(i.size);
      const sheets = area
        .mul(ONE.plus(toD(i.waste).div(100)))
        .div(sheetArea)
        .ceil();
      const covered = sheets.mul(sheetArea);
      return { area: fmtFixed(area, 2), sheets: fmtFixed(sheets, 0), covered: fmtFixed(covered, 0), spare: fmtFixed(covered.minus(area), 2) };
    },
    formulaDescription: 'Area = length × width. Sheets = area × (1 + waste) ÷ area of one sheet, rounded up. Surplus = sheets × sheet area − area.',
    formulaLatex: 'N=\\left\\lceil\\dfrac{A(1+w)}{a_{sheet}}\\right\\rceil',
    workedExample:
      'A 24 by 18 ft deck is 432.00 sq ft. With 10 percent waste and 4 by 8 ft sheets the count is 432 × 1.10 ÷ 32 = 14.85, so 15 sheets covering 480 sq ft, with 48.00 sq ft of surplus. Using 4 by 10 sheets needs 12.',
    faq: [
      {
        question: 'Why might I need fewer than the page says?',
        answer: 'Careful layout, with offcuts reused as the start of the next row, can bring waste below 10 percent on simple rectangles.',
      },
      {
        question: 'Does the page work out fastening or thickness?',
        answer: 'No. It counts sheets only. Thickness and fastener patterns come from the product data and the plans.',
      },
      {
        question: 'Should I stagger the joints?',
        answer: 'Panels are normally laid with staggered end joints, which affects waste. Raise the allowance when the plan is complicated.',
      },
    ],
    scenarios: varied(
      'plywood-sheet-calculator',
      7,
      [
        { name: 'L', lo: 6, hi: 80, step: 0.5 },
        { name: 'W', lo: 5, hi: 50, step: 0.5 },
        { name: 'waste', lo: 4, hi: 18, step: 1 },
      ],
      [{ name: 'size', options: ['32', '40', '48'] }],
      (v) => `floor deck ${v.L} by ${v.W}, format ${v.size}`,
    ),
    introOutputs: ['sheets'],
    relatedSlugs: ['drywall-calculator', 'roofing-calculator', 'floor-joist-count-calculator'],
    checks: [
      { inputs: {}, expect: { area: '432.00', sheets: '15', covered: '480', spare: '48.00' } },
      { inputs: { size: '40' }, expect: { area: '432.00', sheets: '12', covered: '480', spare: '48.00' } },
      { inputs: { size: '48', L: 30, W: 26, waste: 12 }, expect: { area: '780.00', sheets: '19', covered: '912', spare: '132.00' } },
      { inputs: { L: 8, W: 4, waste: 0 }, expect: { area: '32.00', sheets: '1', covered: '32', spare: '0.00' } },
      { inputs: { L: 9, W: 6, size: '32', waste: 0 }, expect: { area: '54.00', sheets: '2', covered: '64', spare: '10.00' } },
    ],
  },
  {
    slug: 'asphalt-tonnage-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Paving',
    title: 'Asphalt Tonnage Calculator for a Driveway or Parking Area',
    h1: 'Asphalt Tonnage Calculator',
    metaDescription:
      'Convert an asphalt area and compacted thickness into volume, weight in tons and pounds, with a density choice and an allowance for waste.',
    about:
      'Asphalt is sold by the ton, but a pavement is described by its area and thickness. The bridge between them is the density of the compacted mix, close to 145 pounds per cubic foot for a dense hot mix. Enter the length, the width, the compacted thickness in inches, a density and a waste percentage for edges and loss. The page converts the volume to cubic feet and cubic yards and then to pounds and short tons of mix to order.',
    inputs: [
      num('L', 'Length (ft)', 60, 1, 20000),
      num('W', 'Width (ft)', 12, 1, 2000),
      num('t', 'Compacted thickness (in)', 3, 0.5, 24),
      sel('dens', 'Mix density', '145', [
        ['140', '140 lb per cubic ft (lighter mix)'],
        ['145', '145 lb per cubic ft (typical hot mix)'],
        ['150', '150 lb per cubic ft (dense mix)'],
      ]),
      num('waste', 'Waste allowance (%)', 5, 0, 30),
    ],
    outputs: [
      out('vol', 'Compacted volume (cubic ft)'),
      out('cy', 'Compacted volume (cubic yards)'),
      out('lb', 'Weight to order (lb)'),
      out('tons', 'Short tons to order', true),
    ],
    calculate: (i) => {
      const vol = toD(i.L).mul(toD(i.W)).mul(toD(i.t)).div(12);
      const pounds = vol.mul(toD(i.dens)).mul(ONE.plus(toD(i.waste).div(100)));
      return { vol: fmtFixed(vol, 2), cy: fmtFixed(vol.div(27), 2), lb: fmtFixed(pounds, 0), tons: fmtFixed(pounds.div(2000), 2) };
    },
    formulaDescription:
      'Volume = length × width × thickness ÷ 12. Weight = volume × density × (1 + waste). Short tons = pounds ÷ 2,000. Cubic yards = cubic feet ÷ 27.',
    formulaLatex: 'W=L\\,B\\,\\tfrac{t}{12}\\,\\rho\\,(1+w)',
    workedExample:
      'A 60 by 12 ft drive at 3 in thick is 180.00 cubic ft (6.67 cubic yards). At 145 lb per cubic ft with a 5 percent allowance the weight is 27,405 lb, which is 13.70 short tons.',
    faq: [
      {
        question: 'Is the thickness before or after compaction?',
        answer: 'Use the compacted thickness. Loose mix is thicker when laid, and suppliers account for that in their density figures.',
      },
      {
        question: 'Are these short tons or metric tonnes?',
        answer: 'Short tons of 2,000 pounds, as is common in the United States. Divide by 2,204.6 pounds instead to get metric tonnes.',
      },
      { question: 'Does this include the stone base?', answer: 'No. A gravel base is a separate quantity. The gravel and paver pages have base calculations.' },
    ],
    scenarios: varied(
      'asphalt-tonnage-calculator',
      7,
      [
        { name: 'L', lo: 20, hi: 600, step: 1 },
        { name: 'W', lo: 8, hi: 80, step: 1 },
        { name: 't', lo: 1.5, hi: 6, step: 0.25 },
        { name: 'waste', lo: 2, hi: 12, step: 1 },
      ],
      [{ name: 'dens', options: ['140', '145', '150'] }],
      (v) => `strip ${v.L} x ${v.W} ft laid ${v.t} in deep`,
    ),
    introOutputs: ['tons'],
    relatedSlugs: ['gravel-calculator', 'concrete-calculator', 'paver-calculator'],
    checks: [
      { inputs: {}, expect: { vol: '180.00', cy: '6.67', lb: '27,405', tons: '13.70' } },
      { inputs: { waste: 0 }, expect: { vol: '180.00', cy: '6.67', lb: '26,100', tons: '13.05' } },
      { inputs: { L: 200, W: 24, t: 2, dens: '140', waste: 8 }, expect: { vol: '800.00', cy: '29.63', lb: '120,960', tons: '60.48' } },
      { inputs: { L: 22, W: 10, t: 4, dens: '150', waste: 0 }, expect: { vol: '73.33', cy: '2.72', lb: '11,000', tons: '5.50' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
