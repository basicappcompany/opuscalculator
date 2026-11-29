import { numberField, numberListField, parseNumberList, selectField } from '../lib/calc-utils';
import { D, ZERO, toD, type Dec } from '../lib/decimal';
import { fmtCurrency, fmtFixed, fmtNumber } from '../lib/format';
import { defineCalculator, mixed, type Spec } from '../lib/spec';
import { sci, varied } from '../lib/spec-helpers';
import type { CalculatorConfig, Scenario } from '../lib/types';

/**
 * Catalog batch 24 (sports, construction, statistics, other, everyday life, ecology): standard rulebook and textbook
 * calculations with no rate tables and no jurisdiction rules. Sports pages (slugging, on-base and true shooting
 * percentage, WHIP, Pythagorean expectation, golf handicap differential), construction pages (roof pitch, baseboard,
 * wallpaper, fence posts, bricks, wall R-value, wall studs), statistics pages (skewness, outliers, median absolute
 * deviation, covariance, margin of error), other pages (pixel density, download time, password entropy, video file
 * size), everyday pages (recipe scaling, typing speed, screen time over a lifetime, laundry cost) and ecology pages
 * (Simpson diversity, mark and recapture, population density, rainwater harvesting, LED savings). Exact decimal
 * arithmetic throughout. Tier 3, so none is live until the cohort gate opens.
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
const intText = (x: Dec): string => fmtFixed(x, 0);
const pct2 = (x: Dec): string => `${fmtFixed(x.mul(100), 2)}%`;
const PI = D.acos(-1);
/** Every output set to one message, for inputs that cannot be combined. */
const say = (keys: string[], message: string): Record<string, string> => Object.fromEntries(keys.map((k) => [k, message]));
/** Seconds as "5 min 7 s" under an hour, "2 h 3 min" from an hour up, rounded to the nearest second. */
const dur = (seconds: Dec): string => {
  const total = BigInt(seconds.toFixed(0, D.ROUND_HALF_UP));
  const h = total / 3600n;
  const m = (total % 3600n) / 60n;
  return h > 0n ? `${h} h ${m} min` : `${m} min ${total % 60n} s`;
};
const mean = (xs: Dec[]): Dec => xs.reduce((a, b) => a.plus(b), ZERO).div(xs.length);
const sorted = (xs: Dec[]): Dec[] => [...xs].sort((a, b) => a.cmp(b));
const median = (s: Dec[]): Dec => {
  const n = s.length;
  return n % 2 === 1 ? s[(n - 1) / 2] : s[n / 2 - 1].plus(s[n / 2]).div(2);
};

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
/** Scenarios with two paired lists of the same length, both drawn from the slug seed. */
const pairScen = (slug: string, count: number, size: number, lo: number, hi: number): Scenario[] =>
  mixed(
    slug,
    count,
    (r) => Object.fromEntries(Array.from({ length: size * 2 }, (_, i) => [`v${i}`, Math.round(r(lo, hi))])),
    () => '',
  ).map((s) => {
    const all = Array.from({ length: size * 2 }, (_, i) => Number(s.inputs[`v${i}`]));
    const xs = all.slice(0, size);
    const ys = all.slice(size);
    return { label: `${xs.join(' ')} against ${ys.join(' ')}`, inputs: { x: xs.join(', '), y: ys.join(', ') } };
  });

export const SPECS: Spec[] = [
  // ---------------------------------------------------------------- sports
  {
    slug: 'slugging-percentage-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Baseball statistics',
    title: 'Slugging Percentage Calculator: Total Bases per At Bat',
    h1: 'Slugging Percentage Calculator',
    metaDescription:
      'Work out a hitter slugging percentage from singles, doubles, triples, home runs and at bats, with total bases, batting average and isolated power.',
    about:
      'Slugging percentage measures power rather than contact: it counts how many bases a hitter earns for every official at bat, so a home run is worth four singles. Type the hits by kind and the at bats from a box score or a season line. The page adds up the total bases, divides by at bats and also gives batting average and isolated power, the gap between the two that isolates extra-base hits. Walks and sacrifices are not at bats, so leave them out.',
    inputs: [
      whole('b1', 'Singles', 98, 0, 400),
      whole('b2', 'Doubles', 31, 0, 100),
      whole('b3', 'Triples', 3, 0, 40),
      whole('hr', 'Home runs', 27, 0, 100),
      whole('ab', 'At bats', 560, 1, 1000),
    ],
    outputs: [
      out('slg', 'Slugging percentage', true),
      out('tb', 'Total bases'),
      out('hits', 'Hits'),
      out('avg', 'Batting average'),
      out('iso', 'Isolated power'),
    ],
    calculate: (i) => {
      const hits = toD(i.b1).plus(toD(i.b2)).plus(toD(i.b3)).plus(toD(i.hr));
      const ab = toD(i.ab);
      if (hits.gt(ab)) return say(['slg', 'tb', 'hits', 'avg', 'iso'], 'Hits cannot be more than at bats');
      const tb = toD(i.b1).plus(toD(i.b2).mul(2)).plus(toD(i.b3).mul(3)).plus(toD(i.hr).mul(4));
      return {
        slg: fmtFixed(tb.div(ab), 3),
        tb: intText(tb),
        hits: intText(hits),
        avg: fmtFixed(hits.div(ab), 3),
        iso: fmtFixed(tb.div(ab).minus(hits.div(ab)), 3),
      };
    },
    formulaDescription: 'SLG = (1B + 2 × 2B + 3 × 3B + 4 × HR) ÷ AB. Batting average = H ÷ AB, and isolated power = SLG − AVG.',
    formulaLatex: 'SLG = \\dfrac{1B + 2\\cdot 2B + 3\\cdot 3B + 4\\cdot HR}{AB}',
    workedExample:
      '98 singles, 31 doubles, 3 triples and 27 home runs are 98 + 62 + 9 + 108 = 277 total bases. Over 560 at bats that is 277 ÷ 560 = 0.495. The 159 hits give an average of 0.284, so isolated power is 0.211.',
    faq: [
      {
        question: 'Why are walks left out?',
        answer: 'A walk is not an official at bat, so it adds nothing to the slugging denominator. On-base percentage is the statistic that rewards walks.',
      },
      {
        question: 'Can slugging percentage be above 1?',
        answer: 'Yes. It is bases per at bat, not a share of at bats, and a hitter who averages more than one base per at bat has a figure above 1.000.',
      },
      {
        question: 'What is isolated power?',
        answer: 'It is slugging percentage minus batting average, which leaves only the extra bases a hitter earns beyond singles.',
      },
    ],
    scenarios: varied(
      'slugging-percentage-calculator',
      14,
      [
        { name: 'b1', lo: 40, hi: 150, step: 1 },
        { name: 'b2', lo: 5, hi: 45, step: 1 },
        { name: 'b3', lo: 0, hi: 8, step: 1 },
        { name: 'hr', lo: 0, hi: 50, step: 1 },
        { name: 'ab', lo: 520, hi: 700, step: 1 },
      ],
      [],
      (v) => `${v.b1}-${v.b2}-${v.b3}-${v.hr} in ${v.ab} AB`,
    ),
    introOutputs: ['slg'],
    relatedSlugs: ['batting-average-calculator', 'earned-run-average-calculator', 'winning-percentage-calculator'],
    checks: [
      { inputs: {}, expect: { slg: '0.495', tb: '277', hits: '159', avg: '0.284', iso: '0.211' } },
      { inputs: { b1: 0, b2: 0, b3: 0, hr: 0, ab: 100 }, expect: { slg: '0.000', tb: '0', hits: '0', avg: '0.000', iso: '0.000' } },
      { inputs: { b1: 0, b2: 0, b3: 0, hr: 10, ab: 40 }, expect: { slg: '1.000', tb: '40', hits: '10', avg: '0.250', iso: '0.750' } },
    ],
  },
  {
    slug: 'on-base-percentage-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Baseball statistics',
    title: 'On-Base Percentage Calculator: How Often a Hitter Reaches Base',
    h1: 'On-Base Percentage Calculator',
    metaDescription:
      'Calculate on-base percentage from hits, walks, hit by pitch, at bats and sacrifice flies, with the times on base and the plate appearances that count.',
    about:
      'On-base percentage answers a simple question: how often does this hitter avoid making an out? Unlike batting average it credits a walk and a hit by pitch, which is why front offices prize it. Enter a season line or a single game. The page divides the times on base by the plate appearances that count, which are at bats plus walks, hit by pitch and sacrifice flies. Sacrifice bunts and catcher interference are not in the formula.',
    inputs: [
      whole('h', 'Hits', 172, 0, 400),
      whole('bb', 'Walks', 64, 0, 300),
      whole('hbp', 'Hit by pitch', 5, 0, 60),
      whole('ab', 'At bats', 590, 1, 1000),
      whole('sf', 'Sacrifice flies', 6, 0, 40),
    ],
    outputs: [out('obp', 'On-base percentage', true), out('times', 'Times on base'), out('pa', 'Plate appearances counted')],
    calculate: (i) => {
      const h = toD(i.h);
      if (h.gt(toD(i.ab))) return say(['obp', 'times', 'pa'], 'Hits cannot be more than at bats');
      const times = h.plus(toD(i.bb)).plus(toD(i.hbp));
      const pa = toD(i.ab).plus(toD(i.bb)).plus(toD(i.hbp)).plus(toD(i.sf));
      return { obp: fmtFixed(times.div(pa), 3), times: intText(times), pa: intText(pa) };
    },
    formulaDescription: 'OBP = (H + BB + HBP) ÷ (AB + BB + HBP + SF).',
    formulaLatex: 'OBP = \\dfrac{H + BB + HBP}{AB + BB + HBP + SF}',
    workedExample:
      '172 hits, 64 walks and 5 hit by pitch put the hitter on base 241 times. The denominator is 590 + 64 + 5 + 6 = 665, so OBP = 241 ÷ 665 = 0.362.',
    faq: [
      {
        question: 'Why is a sacrifice fly in the denominator but not the numerator?',
        answer: 'It is a plate appearance that did not reach base, so it counts against the hitter in the denominator only.',
      },
      {
        question: 'What is a good on-base percentage?',
        answer: 'Around 0.320 is typical for a regular big-league hitter, 0.370 is excellent and 0.400 is elite.',
      },
      { question: 'Does a sacrifice bunt count?', answer: 'No. The official formula leaves sacrifice bunts out of both parts.' },
    ],
    scenarios: varied(
      'on-base-percentage-calculator',
      14,
      [
        { name: 'h', lo: 90, hi: 230, step: 1 },
        { name: 'bb', lo: 20, hi: 120, step: 1 },
        { name: 'hbp', lo: 0, hi: 15, step: 1 },
        { name: 'ab', lo: 450, hi: 650, step: 1 },
        { name: 'sf', lo: 0, hi: 10, step: 1 },
      ],
      [],
      (v) => `H${v.h} BB${v.bb} HBP${v.hbp} over AB${v.ab} SF${v.sf}`,
    ),
    introOutputs: ['obp'],
    relatedSlugs: ['batting-average-calculator', 'slugging-percentage-calculator', 'winning-percentage-calculator'],
    checks: [
      { inputs: {}, expect: { obp: '0.362', times: '241', pa: '665' } },
      { inputs: { h: 100, bb: 0, hbp: 0, ab: 400, sf: 0 }, expect: { obp: '0.250', times: '100', pa: '400' } },
      { inputs: { h: 150, bb: 80, hbp: 10, ab: 500, sf: 10 }, expect: { obp: '0.400', times: '240', pa: '600' } },
    ],
  },
  {
    slug: 'whip-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Baseball statistics',
    title: 'WHIP Calculator: Walks Plus Hits per Inning Pitched',
    h1: 'WHIP Calculator',
    metaDescription: 'Calculate a pitcher WHIP from walks, hits and innings pitched, including the one-third and two-thirds innings written as .1 and .2.',
    about:
      'WHIP counts the baserunners a pitcher allows through walks and hits, spread over the innings thrown. A lower number means fewer runners, and a figure near 1.00 marks an ace. Baseball writes partial innings as .1 and .2 for one and two outs, which are really thirds, so this page takes whole innings and the extra outs separately and does the thirds exactly. The result also shows baserunners allowed per nine innings, the pace over a full game.',
    inputs: [
      whole('bb', 'Walks allowed', 52, 0, 500),
      whole('h', 'Hits allowed', 168, 0, 500),
      whole('ip', 'Whole innings pitched', 195, 1, 400),
      whole('outs', 'Extra outs (0, 1 or 2)', 1, 0, 2),
    ],
    outputs: [
      out('whip', 'WHIP', true),
      out('runners', 'Baserunners allowed'),
      out('per9', 'Baserunners per nine innings'),
      out('ipn', 'Innings in baseball notation'),
    ],
    calculate: (i) => {
      const ip = toD(i.ip).plus(toD(i.outs).div(3));
      const runners = toD(i.bb).plus(toD(i.h));
      return {
        whip: fmtFixed(runners.div(ip), 3),
        runners: intText(runners),
        per9: fmtFixed(runners.mul(9).div(ip), 3),
        ipn: `${intText(toD(i.ip))}.${intText(toD(i.outs))}`,
      };
    },
    formulaDescription:
      'WHIP = (walks + hits) ÷ innings pitched, where innings = whole innings + extra outs ÷ 3. Per nine innings = 9 × (walks + hits) ÷ innings.',
    formulaLatex: 'WHIP = \\dfrac{BB + H}{IP}',
    workedExample:
      '52 walks and 168 hits are 220 baserunners. 195 innings and one out are 195⅓ innings, so WHIP = 220 ÷ 195.333 = 1.126 and the pace is 10.137 runners per nine innings.',
    faq: [
      { question: 'What counts as a good WHIP?', answer: 'Below 1.20 is very good for a starter and below 1.00 is exceptional. Above 1.40 is poor.' },
      {
        question: 'Why do the innings use thirds?',
        answer: 'Each out is a third of an inning. Writing 195.1 means 195 innings and one out, not 195.1 innings, so it has to be converted.',
      },
      {
        question: 'Are hit batters and errors included?',
        answer: 'No. Only walks and hits count, so a runner who reaches on an error or a hit by pitch does not raise WHIP.',
      },
    ],
    scenarios: varied(
      'whip-calculator',
      14,
      [
        { name: 'bb', lo: 15, hi: 90, step: 1 },
        { name: 'h', lo: 70, hi: 230, step: 1 },
        { name: 'ip', lo: 40, hi: 230, step: 1 },
        { name: 'outs', lo: 0, hi: 2, step: 1 },
      ],
      [],
      (v) => `${v.ip}.${v.outs} IP, ${v.bb} walks, ${v.h} hits`,
    ),
    introOutputs: ['whip', 'per9'],
    relatedSlugs: ['earned-run-average-calculator', 'batting-average-calculator', 'winning-percentage-calculator'],
    checks: [
      { inputs: {}, expect: { whip: '1.126', runners: '220', per9: '10.137', ipn: '195.1' } },
      { inputs: { bb: 0, h: 0, ip: 9, outs: 0 }, expect: { whip: '0.000', runners: '0', per9: '0.000', ipn: '9.0' } },
      { inputs: { bb: 30, h: 90, ip: 100, outs: 0 }, expect: { whip: '1.200', runners: '120', per9: '10.800' } },
    ],
  },
  {
    slug: 'true-shooting-percentage-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Basketball statistics',
    title: 'True Shooting Percentage Calculator for Basketball',
    h1: 'True Shooting Percentage Calculator',
    metaDescription:
      'Calculate true shooting percentage from points, field goal attempts and free throw attempts, plus the points a player scores per shooting attempt.',
    about:
      'True shooting percentage folds two-point shots, three-pointers and free throws into one efficiency figure, which field goal percentage cannot do because a three is worth more than a two and free throws cost no possession. The formula weights a free throw trip as 0.44 of a shot attempt to allow for and-ones and technicals. Enter season or game totals for points, field goal attempts and free throw attempts to see the share and the points per attempt.',
    inputs: [
      whole('pts', 'Points scored', 1812, 0, 5000),
      whole('fga', 'Field goal attempts', 1320, 1, 3000),
      whole('fta', 'Free throw attempts', 410, 0, 1500),
    ],
    outputs: [out('ts', 'True shooting percentage', true), out('tsa', 'True shooting attempts'), out('ppa', 'Points per shooting attempt')],
    calculate: (i) => {
      const tsa = toD(i.fga).plus(toD(i.fta).mul('0.44'));
      return { ts: pct2(toD(i.pts).div(tsa.mul(2))), tsa: fmtFixed(tsa, 2), ppa: fmtFixed(toD(i.pts).div(tsa), 4) };
    },
    formulaDescription: 'TS% = points ÷ (2 × (FGA + 0.44 × FTA)). Points per shooting attempt = points ÷ (FGA + 0.44 × FTA).',
    formulaLatex: 'TS\\% = \\dfrac{PTS}{2\\,(FGA + 0.44\\,FTA)}',
    workedExample:
      '1,320 field goal attempts and 410 free throw attempts make 1,320 + 180.4 = 1,500.4 shooting attempts. 1,812 points ÷ (2 × 1,500.4) = 60.38%, or 1.2077 points per attempt.',
    faq: [
      {
        question: 'Why 0.44?',
        answer:
          'About 44 percent of free throw attempts end a possession, because the rest come in pairs after a foul on a made shot or in technical situations. The factor estimates the possessions a free throw trip uses.',
      },
      {
        question: 'What is a good true shooting percentage?',
        answer: 'The league average is usually near 57 to 58 percent in recent seasons, and above 62 percent is very efficient.',
      },
      {
        question: 'How is it different from effective field goal percentage?',
        answer: 'Effective field goal percentage values threes but ignores free throws. True shooting includes both.',
      },
    ],
    scenarios: varied(
      'true-shooting-percentage-calculator',
      14,
      [
        { name: 'pts', lo: 300, hi: 2400, step: 1 },
        { name: 'fga', lo: 300, hi: 1900, step: 1 },
        { name: 'fta', lo: 50, hi: 700, step: 1 },
      ],
      [],
      (v) => `${v.pts} pts on ${v.fga}/${v.fta}`,
    ),
    introOutputs: ['ts'],
    relatedSlugs: ['winning-percentage-calculator', 'batting-average-calculator', 'passer-rating-calculator'],
    checks: [
      { inputs: {}, expect: { ts: '60.38%', tsa: '1,500.40', ppa: '1.2077' } },
      { inputs: { pts: 100, fga: 50, fta: 0 }, expect: { ts: '100.00%', tsa: '50.00', ppa: '2.0000' } },
      { inputs: { pts: 25, fga: 18, fta: 5 }, expect: { ts: '61.88%', tsa: '20.20', ppa: '1.2376' } },
    ],
  },
  {
    slug: 'pythagorean-expectation-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Team records',
    title: 'Pythagorean Expectation Calculator: Expected Wins from Runs',
    h1: 'Pythagorean Expectation Calculator',
    metaDescription: 'Estimate a team expected winning percentage and wins from runs scored and runs allowed with the Pythagorean expectation formula.',
    about:
      'Bill James noticed that a team record tracks its scoring margin more closely than its luck in close games, and wrote the relationship as a ratio of squared runs. The estimate tells you whether a team has been fortunate or unlucky: a club winning far more than this page predicts has probably benefited from close results. Choose the classic exponent of 2 or the 1.83 exponent fitted to modern baseball, enter the runs and the season length and read the expected record.',
    inputs: [
      whole('rs', 'Runs scored', 780, 1, 5000),
      whole('ra', 'Runs allowed', 690, 1, 5000),
      whole('g', 'Games in the season', 162, 1, 200),
      sel('x', 'Exponent', '2', [
        ['2', '2 (classic)'],
        ['1.83', '1.83 (modern baseball fit)'],
      ]),
    ],
    outputs: [out('pct', 'Expected winning percentage', true), out('w', 'Expected wins'), out('l', 'Expected losses')],
    calculate: (i) => {
      const x = toD(i.x);
      const rs = toD(i.rs).pow(x);
      const ra = toD(i.ra).pow(x);
      const p = rs.div(rs.plus(ra));
      const g = toD(i.g);
      return { pct: fmtFixed(p, 3), w: fmtFixed(p.mul(g), 1), l: fmtFixed(g.minus(p.mul(g)), 1) };
    },
    formulaDescription: 'Expected win share = RS^x ÷ (RS^x + RA^x), with x = 2 or 1.83. Expected wins = share × games played.',
    formulaLatex: 'W\\% = \\dfrac{RS^{x}}{RS^{x} + RA^{x}}',
    workedExample:
      'With 780 runs scored and 690 allowed and x = 2, the share is 608,400 ÷ (608,400 + 476,100) = 0.561. Over 162 games that is 90.9 wins and 71.1 losses.',
    faq: [
      {
        question: 'Why is it called Pythagorean?',
        answer: 'The squares of runs scored and allowed echo the squares in the Pythagorean theorem, which is the only link; no triangle is involved.',
      },
      {
        question: 'How accurate is it?',
        answer:
          'Over a full baseball season most teams land within about four wins of the estimate. Large gaps usually point to luck in one-run games or to bullpen quality.',
      },
      {
        question: 'Does it work for other sports?',
        answer: 'Yes with different exponents, for example about 13.9 in basketball and 2.37 in football, but this page offers the two baseball values.',
      },
    ],
    scenarios: varied(
      'pythagorean-expectation-calculator',
      14,
      [
        { name: 'rs', lo: 450, hi: 1000, step: 1 },
        { name: 'ra', lo: 450, hi: 1000, step: 1 },
        { name: 'g', lo: 60, hi: 162, step: 1 },
      ],
      [{ name: 'x', options: ['2', '1.83'] }],
      (v) => `${v.rs} for and ${v.ra} against, ${v.g} games, exponent ${v.x}`,
    ),
    introOutputs: ['pct', 'w'],
    relatedSlugs: ['winning-percentage-calculator', 'batting-average-calculator', 'earned-run-average-calculator'],
    checks: [
      { inputs: {}, expect: { pct: '0.561', w: '90.9', l: '71.1' } },
      { inputs: { x: '1.83' }, expect: { pct: '0.556', w: '90.0', l: '72.0' } },
      { inputs: { rs: 900, ra: 600, g: 100 }, expect: { pct: '0.692', w: '69.2', l: '30.8' } },
      { inputs: { rs: 700, ra: 700 }, expect: { pct: '0.500', w: '81.0', l: '81.0' } },
    ],
  },
  {
    slug: 'golf-handicap-differential-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Golf',
    title: 'Golf Handicap Differential Calculator and Course Handicap',
    h1: 'Golf Handicap Differential Calculator',
    metaDescription:
      'Turn an adjusted gross score, course rating and slope into a World Handicap System score differential, and a handicap index into a course handicap.',
    about:
      'Every round you post is converted into a score differential, which compares your score with what a scratch golfer would shoot on that course and corrects for how hard the tees are for a bogey golfer. Your handicap index is built from your best differentials. Enter an adjusted gross score, the course rating and the slope rating from the scorecard. Add your index and the par to see how many strokes you receive at that course.',
    inputs: [
      whole('ags', 'Adjusted gross score', 91, 40, 200),
      num('cr', 'Course rating', 71.4, 55, 85),
      whole('slope', 'Slope rating', 128, 55, 155),
      num('ix', 'Handicap index', 14.2, -10, 54),
      whole('par', 'Par', 72, 54, 80),
    ],
    outputs: [out('diff', 'Score differential', true), out('ch', 'Course handicap')],
    calculate: (i) => {
      const slope = toD(i.slope);
      const diff = toD(i.ags).minus(toD(i.cr)).mul(113).div(slope);
      const ch = toD(i.ix)
        .mul(slope)
        .div(113)
        .plus(toD(i.cr).minus(toD(i.par)));
      return { diff: fmtFixed(diff, 1), ch: intText(ch) };
    },
    formulaDescription:
      'Differential = (adjusted gross score − course rating) × 113 ÷ slope rating, to one decimal. Course handicap = index × slope ÷ 113 + (course rating − par), to the nearest whole stroke.',
    formulaLatex: 'SD = \\dfrac{(AGS - CR)\\times 113}{Slope}',
    workedExample:
      'A 91 on a course rated 71.4 with slope 128 gives (91 − 71.4) × 113 ÷ 128 = 17.3. A 14.2 index on that course is 14.2 × 128 ÷ 113 + (71.4 − 72) = 15.48, so 15 strokes.',
    faq: [
      { question: 'What is 113?', answer: 'It is the slope rating of a course of standard difficulty, which scales every course back to that reference.' },
      {
        question: 'Is my handicap index the same as a differential?',
        answer: 'No. The index averages your best eight of your last twenty differentials, so one round never sets it.',
      },
      {
        question: 'What is an adjusted gross score?',
        answer: 'It is your gross score with any hole capped at net double bogey, which limits the damage of one blow-up hole.',
      },
    ],
    scenarios: varied(
      'golf-handicap-differential-calculator',
      14,
      [
        { name: 'ags', lo: 70, hi: 120, step: 1 },
        { name: 'cr', lo: 66, hi: 75, step: 0.1 },
        { name: 'slope', lo: 105, hi: 145, step: 1 },
        { name: 'ix', lo: 2, hi: 30, step: 0.1 },
        { name: 'par', lo: 70, hi: 72, step: 1 },
      ],
      [],
      (v) => `${v.ags} on ${v.cr}/${v.slope}, index ${v.ix}`,
    ),
    introOutputs: ['diff', 'ch'],
    relatedSlugs: ['winning-percentage-calculator', 'running-pace-calculator', 'batting-average-calculator'],
    checks: [
      { inputs: {}, expect: { diff: '17.3', ch: '15' } },
      { inputs: { ags: 80, cr: 70, slope: 113, ix: 5, par: 72 }, expect: { diff: '10.0', ch: '3' } },
      { inputs: { ags: 100, cr: 72.5, slope: 140, ix: 20.5, par: 71 }, expect: { diff: '22.2', ch: '27' } },
    ],
  },

  // ---------------------------------------------------------------- construction
  {
    slug: 'roof-pitch-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Roofing',
    title: 'Roof Pitch Calculator: Pitch, Angle and Slope Percent',
    h1: 'Roof Pitch Calculator',
    metaDescription:
      'Convert a roof rise and run into the pitch written as rise in 12, the angle in degrees, the slope percent and the length factor for rafters.',
    about:
      'Roofers speak in pitch, such as 7 in 12, a shorthand carpenters scratch on trusses and underlayment rolls, while shingle makers, solar installers and building codes may want degrees or a percent slope. Measure how far the roof climbs over a horizontal distance, in any one unit, and enter the two numbers. Gutters, dormers, snow load, attic ventilation and solar arrays all depend on it, and steeper roofs shed water faster but cost more to shingle and walk on. The page restates the roof as a pitch over a 12 inch run, as an angle from horizontal and as a percent grade, and gives the factor that turns a horizontal span into the real length of the sloped surface, which is handy for ordering sheathing, flashing and ridge capping.',
    inputs: [num('rise', 'Rise', 7, 0.01, 1000), num('run', 'Run', 12, 0.01, 1000)],
    outputs: [out('pitch', 'Pitch', true), out('angle', 'Angle'), out('slope', 'Slope percent'), out('factor', 'Length factor of the sloped surface')],
    calculate: (i) => {
      const rise = toD(i.rise);
      const run = toD(i.run);
      const ratio = rise.div(run);
      const angle = ratio.atan().mul(180).div(PI);
      return {
        pitch: `${fmtNumber(rise.mul(12).div(run), 2)}:12`,
        angle: `${fmtFixed(angle, 2)}°`,
        slope: `${fmtFixed(ratio.mul(100), 2)}%`,
        factor: fmtFixed(rise.pow(2).plus(run.pow(2)).sqrt().div(run), 3),
      };
    },
    formulaDescription: 'Pitch = rise × 12 ÷ run. Angle = arctan(rise ÷ run). Slope percent = rise ÷ run × 100. Length factor = √(rise² + run²) ÷ run.',
    formulaLatex: '\\theta = \\arctan\\!\\left(\\dfrac{\\text{rise}}{\\text{run}}\\right)',
    workedExample:
      'A rise of 7 over a run of 12 is a 7 in 12 pitch. arctan(7 ÷ 12) = 30.26°, the slope is 58.33% and the sloped length is √193 ÷ 12 = 1.158 times the horizontal run.',
    faq: [
      {
        question: 'What pitch is a low-slope roof?',
        answer: 'Under 3 in 12 is generally called low slope and needs a membrane or standing-seam metal rather than ordinary shingles.',
      },
      {
        question: 'Why is a 12 inch run the standard?',
        answer: 'Framing squares are marked in inches and a 12 inch run makes the rise read directly as the pitch.',
      },
      {
        question: 'How do I use the length factor?',
        answer: 'Multiply a horizontal span by the factor to get the length of a rafter or the sloped surface to cover.',
      },
    ],
    scenarios: varied(
      'roof-pitch-calculator',
      14,
      [
        { name: 'rise', lo: 1, hi: 24, step: 0.25 },
        { name: 'run', lo: 6, hi: 40, step: 0.25 },
      ],
      [],
      (v) => `${v.rise}/${v.run}`,
    ),
    introOutputs: ['pitch'],
    relatedSlugs: ['rafter-length-calculator', 'stair-rise-and-run-calculator', 'square-footage-calculator'],
    checks: [
      { inputs: {}, expect: { pitch: '7:12', angle: '30.26°', slope: '58.33%', factor: '1.158' } },
      { inputs: { rise: 4 }, expect: { pitch: '4:12', angle: '18.43°', slope: '33.33%', factor: '1.054' } },
      { inputs: { rise: 12 }, expect: { pitch: '12:12', angle: '45.00°', slope: '100.00%', factor: '1.414' } },
      { inputs: { rise: 9, run: 8 }, expect: { pitch: '13.5:12', angle: '48.37°', slope: '112.50%', factor: '1.505' } },
    ],
  },
  {
    slug: 'baseboard-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Trim and finish',
    title: 'Baseboard Calculator: Trim Length and Boards for a Room',
    h1: 'Baseboard Calculator',
    metaDescription:
      'Work out how many linear feet of baseboard a room needs and how many boards to buy, after subtracting the doorways and adding waste for miter cuts.',
    about:
      'Baseboard runs along the floor on every wall except where a door opens, so the amount to buy is the room perimeter minus the doorway widths, plus a little extra for mitered corners and bad cuts. Measure the length and width of a rectangular room, count the doorways and note the width of a typical door. Pick the board length sold at your store and a waste allowance. The page returns the trim length, the length with waste and the number of boards to buy.',
    inputs: [
      num('len', 'Room length (ft)', 14.5, 1, 200),
      num('wid', 'Room width (ft)', 12.25, 1, 200),
      whole('doors', 'Doorways', 2, 0, 20),
      num('dw', 'Doorway width (in)', 32, 1, 120),
      num('board', 'Board length (ft)', 8, 1, 20),
      num('waste', 'Waste allowance (%)', 10, 0, 50),
    ],
    outputs: [out('net', 'Trim length needed (ft)', true), out('gross', 'With waste (ft)'), out('boards', 'Boards to buy')],
    calculate: (i) => {
      const perimeter = toD(i.len).plus(toD(i.wid)).mul(2);
      const net = D.max(ZERO, perimeter.minus(toD(i.doors).mul(toD(i.dw)).div(12)));
      const gross = net.mul(toD(i.waste).div(100).plus(1));
      return { net: fmtNumber(net, 2), gross: fmtNumber(gross, 2), boards: intText(gross.div(toD(i.board)).ceil()) };
    },
    formulaDescription:
      'Trim length = 2 × (length + width) − doorways × doorway width ÷ 12. With waste = trim × (1 + waste%). Boards = ceiling of that ÷ board length.',
    formulaLatex: 'L = 2\\,(\\ell + w) - \\dfrac{n \\cdot d}{12}',
    workedExample:
      'A 14.5 by 12.25 ft room has a 53.5 ft perimeter. Two 32 inch doorways take away 5.33 ft, leaving 48.17 ft. With 10% waste that is 52.98 ft, or 7 boards of 8 ft.',
    faq: [
      {
        question: 'How much waste should I allow?',
        answer: 'Ten percent covers a simple rectangular room. Use 15 percent when there are many corners or the trim has a pattern.',
      },
      {
        question: 'Do closets count?',
        answer: 'Add the closet walls to the perimeter by measuring them as a separate room, and subtract a doorway only where trim stops.',
      },
      { question: 'Why round up the boards?', answer: 'Boards are sold whole, and the leftover pieces are what you use for short runs.' },
    ],
    scenarios: varied(
      'baseboard-calculator',
      14,
      [
        { name: 'len', lo: 8, hi: 30, step: 0.25 },
        { name: 'wid', lo: 8, hi: 24, step: 0.25 },
        { name: 'doors', lo: 1, hi: 4, step: 1 },
        { name: 'dw', lo: 24, hi: 42, step: 1 },
        { name: 'waste', lo: 5, hi: 20, step: 1 },
      ],
      [{ name: 'board', options: ['8', '12', '16'] }],
      (v) => `${v.len}x${v.wid} d${v.doors} s${v.board}`,
    ),
    introOutputs: ['boards'],
    relatedSlugs: ['square-footage-calculator', 'drywall-calculator', 'paint-calculator'],
    checks: [
      { inputs: {}, expect: { net: '48.17', gross: '52.98', boards: '7' } },
      { inputs: { len: 10, wid: 10, doors: 1, dw: 36, board: 12, waste: 0 }, expect: { net: '37', gross: '37', boards: '4' } },
      { inputs: { len: 20, wid: 15, doors: 3, dw: 30, board: 16, waste: 12 }, expect: { net: '62.5', gross: '70', boards: '5' } },
    ],
  },
  {
    slug: 'wallpaper-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Trim and finish',
    title: 'Wallpaper Calculator: How Many Rolls You Need',
    h1: 'Wallpaper Calculator',
    metaDescription:
      'Calculate how many rolls of wallpaper a room needs from the wall width, ceiling height, roll size and pattern repeat, using strips cut from each roll.',
    about:
      'Wallpaper is hung in vertical strips, and each strip must be longer than the wall so the pattern can line up at the ceiling and the paper can be trimmed. That means the usable strips per roll depend on the pattern repeat, not just on the roll area. Enter the combined width of the walls to cover, the ceiling height, the roll width and length and the repeat. The page allows 6 inches for trimming, counts the strips and tells you how many rolls to buy.',
    inputs: [
      num('width', 'Total wall width to cover (ft)', 46, 1, 500),
      num('height', 'Wall height (ft)', 8, 1, 30),
      num('rw', 'Roll width (in)', 20.5, 10, 60),
      num('rl', 'Roll length (ft)', 33, 10, 100),
      num('repeat', 'Pattern repeat (in)', 12, 0, 40),
    ],
    outputs: [out('rolls', 'Rolls to buy', true), out('strips', 'Strips needed'), out('cut', 'Length of each strip'), out('per', 'Strips from one roll')],
    calculate: (i) => {
      const strips = toD(i.width).mul(12).div(toD(i.rw)).ceil();
      const cut = toD(i.height).mul(12).plus(6).plus(toD(i.repeat));
      const per = toD(i.rl).mul(12).div(cut).floor();
      if (per.isZero()) return say(['rolls', 'strips', 'cut', 'per'], 'The wall is taller than one roll');
      return { rolls: intText(strips.div(per).ceil()), strips: intText(strips), cut: `${fmtNumber(cut, 2)} in`, per: intText(per) };
    },
    formulaDescription:
      'Strips = ceiling of (wall width × 12 ÷ roll width). Strip length = wall height × 12 + 6 + pattern repeat. Strips per roll = floor of (roll length × 12 ÷ strip length). Rolls = ceiling of strips ÷ strips per roll.',
    formulaLatex: 'R = \\left\\lceil \\dfrac{S}{\\lfloor 12\\,\\ell_r / c \\rfloor} \\right\\rceil',
    workedExample:
      '46 ft of wall in 20.5 inch paper needs ceiling(552 ÷ 20.5) = 27 strips. Each is 96 + 6 + 12 = 114 in, so a 33 ft roll (396 in) gives 3 strips and the room takes 9 rolls.',
    faq: [
      {
        question: 'Why add the pattern repeat?',
        answer: 'Each strip may start anywhere in the pattern, so allow one repeat of extra paper per strip to match neighbouring strips.',
      },
      {
        question: 'Should I subtract windows and doors?',
        answer: 'Rolls are used by strips, so subtract only whole strips that fall over large openings. Small openings save nothing in practice.',
      },
      { question: 'Why buy a spare roll?', answer: 'Dye lots differ between runs, so a roll bought later may not match. Buy all the paper in one batch.' },
    ],
    scenarios: varied(
      'wallpaper-calculator',
      14,
      [
        { name: 'width', lo: 14, hi: 120, step: 1 },
        { name: 'height', lo: 7, hi: 12, step: 0.5 },
        { name: 'rw', lo: 20, hi: 27, step: 0.5 },
        { name: 'rl', lo: 27, hi: 33, step: 1 },
        { name: 'repeat', lo: 0, hi: 24, step: 1 },
      ],
      [],
      (v) => `w${v.width} h${v.height} r${v.rw}/${v.repeat}`,
    ),
    introOutputs: ['rolls'],
    relatedSlugs: ['wall-square-footage-calculator', 'paint-calculator', 'drywall-calculator'],
    checks: [
      { inputs: {}, expect: { rolls: '9', strips: '27', cut: '114 in', per: '3' } },
      { inputs: { width: 30, repeat: 0 }, expect: { rolls: '6', strips: '18', cut: '102 in', per: '3' } },
      { inputs: { height: 10, repeat: 24 }, expect: { rolls: '14', strips: '27', cut: '150 in', per: '2' } },
    ],
  },
  {
    slug: 'fence-post-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Outdoor and landscaping',
    title: 'Fence Post Calculator: Posts, Rails and Pickets',
    h1: 'Fence Post Calculator',
    metaDescription:
      'Estimate the posts, rails and pickets for a straight fence run from its length, the post spacing, the number of gates and the picket width and gap.',
    about:
      'A fence run needs one more post than it has sections, and every gate adds a post because the opening needs a hinge post and a latch post. Rails run between posts and pickets fill each section at a fixed pitch. Give the length of the fence line, how far apart the posts go, the gates, the rails per section and the picket size. The page returns the sections, posts, rails and pickets. For a closed loop subtract one post, and add corner posts yourself.',
    inputs: [
      num('len', 'Fence length (ft)', 180, 1, 5000),
      num('space', 'Post spacing (ft)', 8, 2, 20),
      whole('gates', 'Gates', 1, 0, 20),
      whole('rails', 'Rails per section', 3, 1, 6),
      num('pw', 'Picket width (in)', 5.5, 0.5, 12),
      num('gap', 'Gap between pickets (in)', 0.5, 0, 6),
    ],
    outputs: [out('posts', 'Posts', true), out('sections', 'Sections'), out('railsn', 'Rails'), out('pickets', 'Pickets')],
    calculate: (i) => {
      const sections = toD(i.len).div(toD(i.space)).ceil();
      return {
        posts: intText(sections.plus(1).plus(toD(i.gates))),
        sections: intText(sections),
        railsn: intText(sections.mul(toD(i.rails))),
        pickets: intText(
          toD(i.len)
            .mul(12)
            .div(toD(i.pw).plus(toD(i.gap)))
            .ceil(),
        ),
      };
    },
    formulaDescription:
      'Sections = ceiling of length ÷ spacing. Posts = sections + 1 + gates. Rails = sections × rails per section. Pickets = ceiling of length × 12 ÷ (picket width + gap).',
    formulaLatex: 'P = \\lceil L / s \\rceil + 1 + g',
    workedExample:
      '180 ft at 8 ft spacing is 23 sections, so 24 posts plus 1 for the gate is 25. Three rails per section is 69 rails, and 5.5 inch pickets with a 0.5 inch gap at a 6 inch pitch need 2,160 ÷ 6 = 360.',
    faq: [
      { question: 'What spacing should I use?', answer: 'Six to eight feet is common for wood. Closer spacing makes a stiffer fence and shorter rails.' },
      {
        question: 'Do corners need extra posts?',
        answer:
          'A corner is shared by two runs, so a straight-line count is right for each run. Count each run separately and add one post per corner removed.',
      },
      {
        question: 'How deep do posts go?',
        answer: 'A common rule is one third of the post length in the ground, and below the local frost line where freezing is a risk.',
      },
    ],
    scenarios: varied(
      'fence-post-calculator',
      14,
      [
        { name: 'len', lo: 40, hi: 600, step: 1 },
        { name: 'space', lo: 5, hi: 10, step: 0.5 },
        { name: 'gates', lo: 0, hi: 3, step: 1 },
        { name: 'pw', lo: 3.5, hi: 7.5, step: 0.5 },
      ],
      [],
      (v) => `${v.len} ft every ${v.space}, ${v.gates} gates, ${v.pw} in boards`,
    ),
    introOutputs: ['posts', 'pickets'],
    relatedSlugs: ['concrete-calculator', 'deck-board-calculator', 'square-footage-calculator'],
    checks: [
      { inputs: {}, expect: { posts: '25', sections: '23', railsn: '69', pickets: '360' } },
      { inputs: { len: 64, gates: 0 }, expect: { posts: '9', sections: '8', railsn: '24', pickets: '128' } },
      { inputs: { len: 100, space: 6, gates: 2, pw: 3.5, gap: 1.5 }, expect: { posts: '20', sections: '17', railsn: '51', pickets: '240' } },
    ],
  },
  {
    slug: 'brick-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Masonry',
    title: 'Brick Calculator: Bricks Needed for a Wall',
    h1: 'Brick Calculator',
    metaDescription:
      'Count the bricks for a wall from its length, height, openings, brick size, mortar joint and waste allowance, with bricks per square foot.',
    about:
      'A brick wall is a grid in which each brick and its mortar joint occupy a small rectangle, so the count is the wall area divided by that rectangle. The default is the common modular brick, 7⅝ inches long and 2¼ inches high, laid with a ⅜ inch joint, which gives about 6.86 bricks per square foot. Subtract the window and door area, add a waste allowance for cuts and breakage, and the page rounds up to whole bricks. Change the size for other brick types.',
    inputs: [
      num('len', 'Wall length (ft)', 30, 1, 1000),
      num('ht', 'Wall height (ft)', 8, 1, 100),
      num('open', 'Openings area (sq ft)', 40, 0, 5000),
      num('bl', 'Brick length (in)', 7.625, 1, 20),
      num('bh', 'Brick height (in)', 2.25, 1, 10),
      num('joint', 'Mortar joint (in)', 0.375, 0, 2),
      num('waste', 'Waste allowance (%)', 5, 0, 30),
    ],
    outputs: [out('bricks', 'Bricks to buy', true), out('area', 'Wall area to lay (sq ft)'), out('per', 'Bricks per square foot')],
    calculate: (i) => {
      const area = D.max(ZERO, toD(i.len).mul(toD(i.ht)).minus(toD(i.open)));
      const pl = toD(i.bl).plus(toD(i.joint));
      const ph = toD(i.bh).plus(toD(i.joint));
      const waste = toD(i.waste).div(100).plus(1);
      return {
        bricks: fmtFixed(area.mul(144).mul(waste).div(pl.mul(ph)).ceil(), 0),
        area: fmtNumber(area, 2),
        per: fmtFixed(toD(144).div(pl.mul(ph)), 2),
      };
    },
    formulaDescription:
      'Bricks per square foot = 144 ÷ ((brick length + joint) × (brick height + joint)). Bricks = ceiling of net area × bricks per square foot × (1 + waste%).',
    formulaLatex: 'N = \\dfrac{144\\,A\\,(1+w)}{(\\ell + j)(h + j)}',
    workedExample:
      'A 30 by 8 ft wall less 40 sq ft of openings is 200 sq ft. Each brick plus joint takes 8 × 2.625 = 21 sq in, so 200 × 144 ÷ 21 = 1,371.4 bricks, and 5% waste makes 1,440.',
    faq: [
      {
        question: 'What is a modular brick?',
        answer: 'The US modular size is 7⅝ by 2¼ by 3⅝ inches, chosen so that with a ⅜ inch joint three courses make 8 inches.',
      },
      { question: 'Does this count double walls?', answer: 'No. A wall two bricks thick needs twice the count. Multiply the result by the number of wythes.' },
      { question: 'How much mortar do I need?', answer: 'Plan on roughly 7 cubic feet of mortar for every 1,000 bricks laid with a ⅜ inch joint.' },
    ],
    scenarios: varied(
      'brick-calculator',
      14,
      [
        { name: 'len', lo: 10, hi: 120, step: 1 },
        { name: 'ht', lo: 3, hi: 14, step: 0.5 },
        { name: 'open', lo: 0, hi: 90, step: 1 },
        { name: 'waste', lo: 3, hi: 15, step: 1 },
      ],
      [],
      (v) => `${v.len} by ${v.ht} ft less ${v.open} sq ft, waste ${v.waste}%`,
    ),
    introOutputs: ['bricks', 'area'],
    relatedSlugs: ['concrete-block-calculator', 'tile-calculator', 'square-footage-calculator'],
    checks: [
      { inputs: {}, expect: { bricks: '1,440', area: '200', per: '6.86' } },
      { inputs: { len: 20, ht: 10, open: 0, waste: 10 }, expect: { bricks: '1,509', area: '200', per: '6.86' } },
      { inputs: { len: 25, ht: 4, open: 0, bl: 9, bh: 3, joint: 0.5, waste: 0 }, expect: { bricks: '434', area: '100', per: '4.33' } },
    ],
  },
  {
    slug: 'wall-r-value-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Insulation and energy',
    title: 'Wall R-Value Calculator: Total R, U-Factor and Heat Loss',
    h1: 'Wall R-Value Calculator',
    metaDescription:
      'Add up the R-value of a wall from its insulation thickness, the R per inch and the other layers, then get the U-factor and the heat lost through the wall.',
    about:
      'The R-value of a wall is the sum of the resistances of every layer heat has to cross, including the thin films of still air on both faces. Insulation usually dominates, with its R per inch multiplied by its thickness. The default of 2.91 for the other layers is drywall 0.45, sheathing 1.0, siding 0.61 and the inside and outside air films 0.68 and 0.17. Enter the wall area and the temperature difference to turn the total into the heat flowing out in BTU per hour.',
    inputs: [
      num('t', 'Insulation thickness (in)', 3.5, 0, 24),
      num('rpi', 'Insulation R per inch', 3.7, 0.5, 8),
      num('other', 'Other layers combined (R)', 2.91, 0, 20),
      num('area', 'Wall area (sq ft)', 120, 1, 10000),
      num('dt', 'Temperature difference (°F)', 40, 1, 200),
    ],
    outputs: [out('r', 'Total R-value', true), out('u', 'U-factor'), out('loss', 'Heat loss (BTU per hour)')],
    calculate: (i) => {
      const r = toD(i.t).mul(toD(i.rpi)).plus(toD(i.other));
      return { r: fmtNumber(r, 2), u: fmtFixed(toD(1).div(r), 4), loss: fmtFixed(toD(i.area).mul(toD(i.dt)).div(r), 1) };
    },
    formulaDescription: 'Total R = thickness × R per inch + other layers. U = 1 ÷ R. Heat loss in BTU per hour = U × area × temperature difference.',
    formulaLatex: 'Q = \\dfrac{A\\,\\Delta T}{R_{total}}',
    workedExample:
      '3.5 inches of 3.7 R per inch insulation is 12.95, and the other layers add 2.91, so the wall is R-15.86 and U = 0.0631. Across 120 sq ft with a 40°F difference, 120 × 40 ÷ 15.86 = 302.6 BTU per hour.',
    faq: [
      {
        question: 'Why do air films have an R-value?',
        answer: 'A thin layer of still air clings to each face and resists heat flow a little, worth about 0.85 together on a wall.',
      },
      {
        question: 'Does framing change the result?',
        answer: 'Yes. Studs conduct heat better than insulation, so a real wall is lower than this cavity figure, often by 10 to 25 percent.',
      },
      { question: 'Is a higher R better?', answer: 'Yes, for heat flow. The U-factor is its inverse, and a lower U-factor means less heat loss.' },
    ],
    scenarios: varied(
      'wall-r-value-calculator',
      14,
      [
        { name: 't', lo: 1.5, hi: 9.5, step: 0.5 },
        { name: 'rpi', lo: 2.5, hi: 6.5, step: 0.1 },
        { name: 'area', lo: 40, hi: 900, step: 1 },
        { name: 'dt', lo: 10, hi: 70, step: 1 },
      ],
      [],
      (v) => `${v.t} in at R${v.rpi}/in, ${v.area} sq ft at ${v.dt}°F`,
    ),
    introOutputs: ['r', 'loss'],
    relatedSlugs: ['drywall-calculator', 'electricity-cost-calculator', 'square-footage-calculator'],
    checks: [
      { inputs: {}, expect: { r: '15.86', u: '0.0631', loss: '302.6' } },
      { inputs: { t: 5.5, rpi: 3.2, other: 3, area: 100, dt: 30 }, expect: { r: '20.6', u: '0.0485', loss: '145.6' } },
      { inputs: { t: 0, area: 50, dt: 20 }, expect: { r: '2.91', u: '0.3436', loss: '343.6' } },
    ],
  },
  {
    slug: 'wall-stud-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Framing',
    title: 'Wall Stud Calculator: Studs and Plates for a Framed Wall',
    h1: 'Wall Stud Calculator',
    metaDescription: 'Estimate the studs and plate lumber for a framed wall from its length, the stud spacing, the corners and the window and door openings.',
    about:
      'A framed wall needs a stud every 16 or 24 inches on centre, plus one at the end, and the extra studs that frame corners and openings. The usual allowance is two extra studs for each corner and four for each window or door, covering the king and jack studs on both sides. The wall also has one bottom plate and a doubled top plate, so the plate lumber is three times the wall length. Pick the plate board length to get the number of boards.',
    inputs: [
      num('len', 'Wall length (ft)', 32, 1, 500),
      sel('space', 'Stud spacing', '16', [
        ['12', '12 in on centre'],
        ['16', '16 in on centre'],
        ['24', '24 in on centre'],
      ]),
      whole('corners', 'Corners', 2, 0, 40),
      whole('open', 'Windows and doors', 3, 0, 60),
      sel('plate', 'Plate board length', '16', [
        ['8', '8 ft'],
        ['12', '12 ft'],
        ['16', '16 ft'],
      ]),
    ],
    outputs: [out('studs', 'Studs', true), out('plateft', 'Plate length (ft)'), out('plates', 'Plate boards')],
    calculate: (i) => {
      const base = toD(i.len).mul(12).div(toD(i.space)).ceil().plus(1);
      const plateFt = toD(i.len).mul(3);
      return {
        studs: intText(base.plus(toD(i.corners).mul(2)).plus(toD(i.open).mul(4))),
        plateft: fmtNumber(plateFt, 2),
        plates: intText(plateFt.div(toD(i.plate)).ceil()),
      };
    },
    formulaDescription:
      'Studs = ceiling of length × 12 ÷ spacing + 1 + 2 per corner + 4 per opening. Plate length = 3 × wall length, and boards = ceiling of plate length ÷ board length.',
    formulaLatex: 'N = \\lceil 12L / s \\rceil + 1 + 2c + 4o',
    workedExample:
      'A 32 ft wall at 16 inch spacing needs ceiling(384 ÷ 16) + 1 = 25 studs. Two corners add 4 and three openings add 12, so 41 studs. The plates total 96 ft, which is 6 boards of 16 ft.',
    faq: [
      {
        question: '16 or 24 inch spacing?',
        answer:
          'Sixteen inches is the default for load-bearing walls. Twenty-four inches saves lumber and leaves more room for insulation where the code allows it.',
      },
      {
        question: 'Why is the top plate doubled?',
        answer: 'The second plate ties the wall corners and joins the wall sections together, and spreads loads from above.',
      },
      {
        question: 'Does this include cripples and headers?',
        answer: 'No. Headers and the short cripple studs above and below openings are extra, so add a few studs for each large opening.',
      },
    ],
    scenarios: varied(
      'wall-stud-calculator',
      14,
      [
        { name: 'len', lo: 6, hi: 90, step: 0.5 },
        { name: 'corners', lo: 0, hi: 4, step: 1 },
        { name: 'open', lo: 0, hi: 8, step: 1 },
      ],
      [
        { name: 'space', options: ['12', '16', '24'] },
        { name: 'plate', options: ['8', '12', '16'] },
      ],
      (v) => `${v.len}ft ${v.space}oc c${v.corners} o${v.open}`,
    ),
    introOutputs: ['studs'],
    relatedSlugs: ['drywall-calculator', 'board-foot-calculator', 'wall-square-footage-calculator'],
    checks: [
      { inputs: {}, expect: { studs: '41', plateft: '96', plates: '6' } },
      { inputs: { len: 20, space: '24', corners: 0, open: 0 }, expect: { studs: '11', plateft: '60', plates: '4' } },
      { inputs: { len: 17.5, space: '12', corners: 1, open: 2, plate: '8' }, expect: { studs: '29', plateft: '52.5', plates: '7' } },
    ],
  },

  // ---------------------------------------------------------------- statistics
  {
    slug: 'skewness-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Skewness Calculator: How Lopsided Is Your Data',
    h1: 'Skewness Calculator',
    metaDescription:
      'Calculate the skewness of a list of numbers, both the moment coefficient and the sample-adjusted version, and see which way the tail leans.',
    about:
      'Skewness tells you whether a distribution leans to one side. A positive value means a long tail of large values to the right, as with incomes or house prices; a negative value means a tail to the left, as with exam scores that pile up near the maximum. Paste your numbers and read two figures: the moment coefficient g1 and the sample-adjusted G1 that spreadsheets report. The page also names the shape in words. At least three values are needed.',
    inputs: [list('data', 'Data (separate numbers with commas or spaces)', '2, 3, 3, 4, 5, 6, 9, 14', 3)],
    outputs: [out('g1', 'Skewness (g1)', true), out('adj', 'Sample-adjusted skewness (G1)'), out('mean', 'Mean'), out('shape', 'Shape')],
    calculate: (i) => {
      const xs = parseNumberList(i.data);
      const n = xs.length;
      const m = mean(xs);
      const m2 = xs.reduce((a, b) => a.plus(b.minus(m).pow(2)), ZERO).div(n);
      const m3 = xs.reduce((a, b) => a.plus(b.minus(m).pow(3)), ZERO).div(n);
      if (m2.isZero()) return { g1: 'Undefined (all values are equal)', adj: 'Undefined (all values are equal)', mean: n4(m), shape: 'No spread' };
      const g1 = m3.div(m2.mul(m2.sqrt()));
      const adj = g1
        .mul(
          toD(n)
            .mul(n - 1)
            .sqrt(),
        )
        .div(n - 2);
      const a = g1.abs();
      const dir = g1.isNegative() ? 'left' : 'right';
      const shape = a.lt('0.5') ? 'Approximately symmetric' : a.lt(1) ? `Moderately skewed to the ${dir}` : `Highly skewed to the ${dir}`;
      return { g1: fmtFixed(g1, 4), adj: fmtFixed(adj, 4), mean: n4(m), shape };
    },
    formulaDescription: 'g1 = m3 ÷ m2^(3/2), where m2 and m3 are the average squared and cubed deviations from the mean. G1 = g1 × √(n(n − 1)) ÷ (n − 2).',
    formulaLatex: 'g_1 = \\dfrac{\\tfrac1n\\sum (x_i-\\bar x)^3}{\\left(\\tfrac1n\\sum (x_i-\\bar x)^2\\right)^{3/2}}',
    workedExample:
      'For 2, 3, 3, 4, 5, 6, 9, 14 the mean is 5.75. The moment coefficient is g1 = 1.1910 and the adjustment for n = 8 gives G1 = 1.4854, so the data are highly skewed to the right.',
    faq: [
      {
        question: 'What do the sizes mean?',
        answer: 'Under 0.5 in size is roughly symmetric, 0.5 to 1 is moderately skewed and above 1 is highly skewed, as a rule of thumb.',
      },
      {
        question: 'Which version should I report?',
        answer: 'Spreadsheets and most statistics packages report the adjusted G1 for a sample. g1 suits a whole population.',
      },
      { question: 'Does zero skew mean a normal distribution?', answer: 'No. It only means the tails balance. Many other shapes are symmetric.' },
    ],
    scenarios: dataScen('skewness-calculator', 14, 7, 3, 480),
    introOutputs: ['g1'],
    relatedSlugs: ['standard-deviation-calculator', 'variance-calculator', 'z-score-calculator'],
    checks: [
      { inputs: {}, expect: { g1: '1.1910', adj: '1.4854', mean: '5.75', shape: 'Highly skewed to the right' } },
      { inputs: { data: '1, 2, 3, 4, 5' }, expect: { g1: '0.0000', adj: '0.0000', mean: '3', shape: 'Approximately symmetric' } },
      { inputs: { data: '9, 8, 8, 7, 3' }, expect: { g1: '-1.1702', adj: '-1.7444', mean: '7', shape: 'Highly skewed to the left' } },
    ],
  },
  {
    slug: 'outlier-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Outlier Calculator: Find Outliers with the IQR Fences',
    h1: 'Outlier Calculator',
    metaDescription:
      'Find the outliers in a data set with the 1.5 times interquartile range rule: the quartiles, the lower and upper fences and the values outside them.',
    about:
      'The interquartile range rule marks a value as an outlier when it lies more than one and a half interquartile ranges below the first quartile or above the third. Paste a list of numbers and the page sorts it, splits it at the median, finds each quartile as the median of its half, builds the two fences and lists everything outside them. You can change the 1.5 multiplier to 3 to find only the extreme outliers. At least four values are needed.',
    inputs: [
      list('data', 'Data (separate numbers with commas or spaces)', '3, 5, 7, 8, 9, 11, 12, 13, 14, 15, 41', 4),
      num('k', 'Fence multiplier', 1.5, 0.5, 10),
    ],
    outputs: [
      out('out', 'Outliers', true),
      out('count', 'Number of outliers'),
      out('q1', 'First quartile'),
      out('q3', 'Third quartile'),
      out('iqr', 'Interquartile range'),
      out('lo', 'Lower fence'),
      out('hi', 'Upper fence'),
    ],
    calculate: (i) => {
      const s = sorted(parseNumberList(i.data));
      const n = s.length;
      const q1 = median(s.slice(0, Math.floor(n / 2)));
      const q3 = median(s.slice(Math.ceil(n / 2)));
      const iqr = q3.minus(q1);
      const k = toD(i.k);
      const lo = q1.minus(iqr.mul(k));
      const hi = q3.plus(iqr.mul(k));
      const found = s.filter((x) => x.lt(lo) || x.gt(hi));
      return {
        out: found.length ? found.map(n4).join(', ') : 'None',
        count: String(found.length),
        q1: n4(q1),
        q3: n4(q3),
        iqr: n4(iqr),
        lo: n4(lo),
        hi: n4(hi),
      };
    },
    formulaDescription:
      'Q1 and Q3 are the medians of the lower and upper halves of the sorted data, leaving out the middle value when n is odd. Fences are Q1 − k × IQR and Q3 + k × IQR with k = 1.5.',
    formulaLatex: '[\\,Q_1 - k\\,\\mathrm{IQR},\\; Q_3 + k\\,\\mathrm{IQR}\\,]',
    workedExample:
      'For 3, 5, 7, 8, 9, 11, 12, 13, 14, 15, 41 the quartiles are 7 and 14, so IQR = 7. The fences are 7 − 10.5 = −3.5 and 14 + 10.5 = 24.5, and 41 lies above the upper fence.',
    faq: [
      { question: 'Why 1.5?', answer: 'John Tukey picked it as a rule of thumb: for a normal distribution it flags about 0.7 percent of values.' },
      {
        question: 'Should I delete outliers?',
        answer: 'Not automatically. Check whether the value is an error, then decide. Real extreme values are information.',
      },
      {
        question: 'Why might the quartiles differ from my software?',
        answer: 'There are several quartile methods. This page uses the median of each half, leaving out the middle value for an odd count.',
      },
    ],
    scenarios: mixed(
      'outlier-calculator',
      14,
      (r) => {
        const base = Math.round(r(20, 90));
        return { a: base, b: base + 3, c: base + 7, d: base + 12, e: base + 18, f: base + 25, g: Math.round(r(160, 400)) };
      },
      () => '',
    ).map((s) => {
      const v = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((k) => Number(s.inputs[k]));
      return { label: `${v.slice(0, 6).join(' ')} then ${v[6]}`, inputs: { data: v.join(', ') } };
    }),
    introOutputs: ['out'],
    relatedSlugs: ['quartile-calculator', 'percentile-calculator', 'standard-deviation-calculator'],
    checks: [
      { inputs: {}, expect: { out: '41', count: '1', q1: '7', q3: '14', iqr: '7', lo: '-3.5', hi: '24.5' } },
      { inputs: { data: '1, 2, 3, 4' }, expect: { out: 'None', count: '0', q1: '1.5', q3: '3.5', iqr: '2', lo: '-1.5', hi: '6.5' } },
      { inputs: { data: '2, 4, 4, 5, 6, 7, 30, -20' }, expect: { out: '-20, 30', count: '2', q1: '3', q3: '6.5', iqr: '3.5', lo: '-2.25', hi: '11.75' } },
    ],
  },
  {
    slug: 'median-absolute-deviation-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Descriptive statistics',
    title: 'Median Absolute Deviation Calculator (MAD) with Modified Z-Scores',
    h1: 'Median Absolute Deviation Calculator',
    metaDescription:
      'Calculate the median absolute deviation of a data set, the scaled MAD comparable to a standard deviation and the count of outliers by modified z-score.',
    about:
      'The median absolute deviation measures spread the way the median measures the centre: it is robust, so a single wild value barely moves it, where the standard deviation can be dragged far off. Find the median, take each value distance from it and then take the median of those distances. Multiplying by 1.4826 puts the result on the same scale as a standard deviation for normal data. The page also counts the values whose modified z-score exceeds 3.5, the usual outlier cut.',
    inputs: [list('data', 'Data (separate numbers with commas or spaces)', '1, 2, 3, 4, 5, 6, 100', 2)],
    outputs: [
      out('mad', 'Median absolute deviation', true),
      out('med', 'Median'),
      out('scaled', 'Scaled MAD (× 1.4826)'),
      out('out', 'Values with modified z above 3.5'),
    ],
    calculate: (i) => {
      const xs = parseNumberList(i.data);
      const med = median(sorted(xs));
      const mad = median(sorted(xs.map((x) => x.minus(med).abs())));
      const out = mad.isZero() ? 'Not defined (MAD is 0)' : String(xs.filter((x) => x.minus(med).abs().mul('0.6745').div(mad).gt('3.5')).length);
      return { mad: n4(mad), med: n4(med), scaled: n4(mad.mul('1.4826')), out };
    },
    formulaDescription: 'MAD = median(|xᵢ − median|). Scaled MAD = 1.4826 × MAD. Modified z-score = 0.6745 × (xᵢ − median) ÷ MAD.',
    formulaLatex: '\\mathrm{MAD} = \\operatorname{median}\\left(\\left|x_i - \\operatorname{median}(x)\\right|\\right)',
    workedExample:
      'For 1, 2, 3, 4, 5, 6, 100 the median is 4 and the distances are 3, 2, 1, 0, 1, 2, 96, whose median is 2. The scaled MAD is 2.9652, and 100 has a modified z of 0.6745 × 96 ÷ 2 = 32.4.',
    faq: [
      {
        question: 'Why use MAD instead of the standard deviation?',
        answer: 'The standard deviation squares every distance, so one extreme value dominates it. The MAD ignores how far out an outlier is.',
      },
      {
        question: 'Why 1.4826?',
        answer: 'It is 1 ÷ the 75th percentile of the standard normal distribution, which makes the scaled MAD match the standard deviation for normal data.',
      },
      {
        question: 'What if the MAD is zero?',
        answer: 'More than half the values equal the median, so the modified z-score cannot be computed and the page says so.',
      },
    ],
    scenarios: dataScen('median-absolute-deviation-calculator', 14, 7, 5, 520),
    introOutputs: ['mad', 'scaled'],
    relatedSlugs: ['standard-deviation-calculator', 'mean-median-mode-calculator', 'z-score-calculator'],
    checks: [
      { inputs: {}, expect: { mad: '2', med: '4', scaled: '2.9652', out: '1' } },
      { inputs: { data: '10, 12, 12, 13, 15, 16' }, expect: { mad: '1.5', med: '12.5', scaled: '2.2239', out: '0' } },
      { inputs: { data: '5, 5, 5, 5' }, expect: { mad: '0', med: '5', scaled: '0', out: 'Not defined (MAD is 0)' } },
    ],
  },
  {
    slug: 'covariance-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Relationships',
    title: 'Covariance Calculator: Sample and Population Covariance',
    h1: 'Covariance Calculator',
    metaDescription: 'Calculate the sample and population covariance of two paired lists of numbers, with the mean of each list.',
    about:
      'Covariance shows whether two variables move together. A positive value means that when one is above its average the other tends to be above its own, and a negative value means they move in opposite directions. Unlike correlation it keeps the units of both variables, so its size cannot be read on its own. Enter the two lists in matching order, one pair per position, and the page returns the sample covariance, dividing by n − 1, and the population covariance, dividing by n.',
    inputs: [list('x', 'First list (x)', '2, 4, 6, 8, 10', 2), list('y', 'Second list (y, same length)', '3, 7, 8, 12, 15', 2)],
    outputs: [out('sample', 'Sample covariance', true), out('pop', 'Population covariance'), out('mx', 'Mean of x'), out('my', 'Mean of y')],
    calculate: (i) => {
      const xs = parseNumberList(i.x);
      const ys = parseNumberList(i.y);
      if (xs.length !== ys.length) return say(['sample', 'pop', 'mx', 'my'], 'The two lists need the same number of values');
      const mx = mean(xs);
      const my = mean(ys);
      const s = xs.reduce((a, x, k) => a.plus(x.minus(mx).mul(ys[k].minus(my))), ZERO);
      return { sample: n4(s.div(xs.length - 1)), pop: n4(s.div(xs.length)), mx: n4(mx), my: n4(my) };
    },
    formulaDescription: 'Sample covariance = Σ(xᵢ − x̄)(yᵢ − ȳ) ÷ (n − 1). Population covariance divides by n instead.',
    formulaLatex: 'q_{xy} = \\dfrac{\\sum (x_i-\\bar x)(y_i-\\bar y)}{n-1}',
    workedExample:
      'The pairs (2,3), (4,7), (6,8), (8,12), (10,15) have means 6 and 9. The products of deviations add to 58, so the sample covariance is 58 ÷ 4 = 14.5 and the population covariance is 58 ÷ 5 = 11.6.',
    faq: [
      {
        question: 'What is the difference from correlation?',
        answer: 'Correlation is covariance divided by both standard deviations, which fixes it between −1 and 1 and removes the units.',
      },
      { question: 'Can covariance be negative?', answer: 'Yes. A negative value means the variables tend to move in opposite directions.' },
      { question: 'What does zero mean?', answer: 'No linear relationship in the data. A curved relationship can still have zero covariance.' },
    ],
    scenarios: pairScen('covariance-calculator', 14, 5, 12, 480),
    introOutputs: ['sample'],
    relatedSlugs: ['correlation-coefficient-calculator', 'linear-regression-calculator', 'variance-calculator'],
    checks: [
      { inputs: {}, expect: { sample: '14.5', pop: '11.6', mx: '6', my: '9' } },
      { inputs: { x: '1, 2, 3', y: '3, 2, 1' }, expect: { sample: '-1', pop: '-0.6667', mx: '2', my: '2' } },
      { inputs: { x: '10, 20, 30, 40', y: '5, 5, 5, 5' }, expect: { sample: '0', pop: '0', mx: '25', my: '5' } },
      { inputs: { x: '1, 2, 3', y: '1, 2' }, expect: { sample: 'The two lists need the same number of values' } },
    ],
  },
  {
    slug: 'margin-of-error-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Inference',
    title: 'Margin of Error Calculator for a Survey Proportion',
    h1: 'Margin of Error Calculator',
    metaDescription:
      'Calculate the margin of error of a survey percentage from the sample size and confidence level, with the finite population correction and the interval.',
    about:
      'When a poll says 54 percent with a margin of error of 3 points, the true figure is probably between 51 and 57. The margin shrinks as the sample grows and widens when the answers are split evenly or when you want more confidence. Enter the percentage that gave the answer, the number of people surveyed and a confidence level. If the sample is a large share of a small population, fill in the population size to apply the finite population correction.',
    inputs: [
      sel('conf', 'Confidence level', '95', [
        ['90', '90%'],
        ['95', '95%'],
        ['99', '99%'],
      ]),
      num('p', 'Sample percentage (%)', 54, 0, 100),
      whole('n', 'Sample size', 1200, 2, 10000000),
      whole('pop', 'Population size (0 if very large)', 0, 0, 1000000000),
    ],
    outputs: [
      out('moe', 'Margin of error', true),
      out('lo', 'Lower end of the interval'),
      out('hi', 'Upper end of the interval'),
      out('z', 'Critical value (z)'),
    ],
    calculate: (i) => {
      const z = toD({ '90': '1.6448536269514722', '95': '1.959963984540054', '99': '2.5758293035489004' }[String(i.conf)]);
      const p = toD(i.p).div(100);
      const n = toD(i.n);
      const pop = toD(i.pop);
      if (!pop.isZero() && pop.lt(n)) return say(['moe', 'lo', 'hi', 'z'], 'The population cannot be smaller than the sample');
      let moe = z.mul(p.mul(toD(1).minus(p)).div(n).sqrt());
      if (!pop.isZero()) moe = moe.mul(pop.minus(n).div(pop.minus(1)).sqrt());
      return {
        moe: `${fmtFixed(moe.mul(100), 2)} percentage points`,
        lo: `${fmtFixed(p.minus(moe).mul(100), 2)}%`,
        hi: `${fmtFixed(p.plus(moe).mul(100), 2)}%`,
        z: fmtNumber(z, 3),
      };
    },
    formulaDescription:
      'Margin = z × √(p(1 − p) ÷ n), times √((N − n) ÷ (N − 1)) when a population size N is given. z is 1.645, 1.96 or 2.576 for 90, 95 and 99 percent.',
    formulaLatex: 'E = z\\sqrt{\\dfrac{p(1-p)}{n}}',
    workedExample:
      'A poll of 1,200 people finds 54%. √(0.54 × 0.46 ÷ 1,200) = 0.01439, and at 95% confidence z = 1.96 gives a margin of 2.82 points, so the interval is 51.18% to 56.82%.',
    faq: [
      {
        question: 'Why is the margin largest at 50 percent?',
        answer: 'The product p(1 − p) is greatest when the answers are split evenly, so pollsters quote the worst case at 50 percent.',
      },
      {
        question: 'Does the population size matter?',
        answer: 'Only when the sample is a sizeable share of it, over about 5 percent. Otherwise leave it at zero.',
      },
      { question: 'Does the margin include bias?', answer: 'No. It covers random sampling error only, not a biased sample or poor wording of questions.' },
    ],
    scenarios: varied(
      'margin-of-error-calculator',
      14,
      [
        { name: 'p', lo: 5, hi: 95, step: 0.5 },
        { name: 'n', lo: 150, hi: 4200, step: 10 },
      ],
      [{ name: 'conf', options: ['90', '95', '99'] }],
      (v) => `${v.p}% of ${v.n} at ${v.conf}%`,
    ),
    introOutputs: ['moe'],
    relatedSlugs: ['confidence-interval-calculator', 'sample-size-calculator', 'standard-error-calculator'],
    checks: [
      { inputs: {}, expect: { moe: '2.82 percentage points', lo: '51.18%', hi: '56.82%', z: '1.96' } },
      { inputs: { conf: '90', p: 50, n: 400 }, expect: { moe: '4.11 percentage points', lo: '45.89%', hi: '54.11%', z: '1.645' } },
      { inputs: { conf: '99', p: 30, n: 800, pop: 5000 }, expect: { moe: '3.83 percentage points', lo: '26.17%', hi: '33.83%', z: '2.576' } },
    ],
  },

  // ---------------------------------------------------------------- other
  {
    slug: 'pixel-density-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Screens and devices',
    title: 'Pixel Density Calculator: PPI of a Screen',
    h1: 'Pixel Density Calculator',
    metaDescription:
      'Calculate the pixels per inch of a screen from its resolution and diagonal size, with the dot pitch in millimetres and the megapixel count.',
    about:
      'Pixel density, written PPI, says how sharp a screen looks at a given size: the same resolution on a bigger panel spreads the pixels thinner. It is the diagonal length in pixels, found with the Pythagorean theorem, divided by the diagonal in inches. Type the resolution as width and height in pixels and the advertised diagonal. The page returns the density, the diagonal in pixels, the distance between pixel centres and the total pixels in millions.',
    inputs: [whole('w', 'Width (pixels)', 2560, 1, 20000), whole('h', 'Height (pixels)', 1440, 1, 20000), num('d', 'Diagonal size (in)', 27, 0.5, 300)],
    outputs: [out('ppi', 'Pixels per inch', true), out('diag', 'Diagonal in pixels'), out('pitch', 'Dot pitch'), out('mp', 'Total pixels (millions)')],
    calculate: (i) => {
      const w = toD(i.w);
      const h = toD(i.h);
      const diag = w.pow(2).plus(h.pow(2)).sqrt();
      const ppi = diag.div(toD(i.d));
      return { ppi: fmtFixed(ppi, 1), diag: fmtFixed(diag, 2), pitch: `${fmtFixed(toD('25.4').div(ppi), 3)} mm`, mp: fmtFixed(w.mul(h).div(1000000), 2) };
    },
    formulaDescription: 'PPI = √(width² + height²) ÷ diagonal in inches. Dot pitch = 25.4 mm ÷ PPI.',
    formulaLatex: 'PPI = \\dfrac{\\sqrt{w^2 + h^2}}{d}',
    workedExample:
      'A 2560 by 1440 screen has a diagonal of √(6,553,600 + 2,073,600) = 2,937.21 pixels. Over 27 inches that is 108.8 PPI, a dot pitch of 0.233 mm and 3.69 million pixels.',
    faq: [
      {
        question: 'What PPI looks sharp?',
        answer: 'About 220 PPI is where a phone held close looks smooth to most eyes, while a desktop monitor at arm length looks sharp at around 110 to 140.',
      },
      { question: 'Is PPI the same as DPI?', answer: 'PPI counts pixels on a screen and DPI counts printed dots, though the two terms are often mixed up.' },
      { question: 'Does the aspect ratio matter?', answer: 'It is already in the width and height, so you only need those two and the diagonal.' },
    ],
    scenarios: varied(
      'pixel-density-calculator',
      14,
      [
        { name: 'w', lo: 800, hi: 5120, step: 10 },
        { name: 'h', lo: 480, hi: 2880, step: 10 },
        { name: 'd', lo: 4.5, hi: 43, step: 0.5 },
      ],
      [],
      (v) => `${v.w}x${v.h} on ${v.d} in`,
    ),
    introOutputs: ['ppi'],
    relatedSlugs: ['aspect-ratio-calculator', 'pythagorean-theorem-calculator', 'square-footage-calculator'],
    checks: [
      { inputs: {}, expect: { ppi: '108.8', diag: '2,937.21', pitch: '0.233 mm', mp: '3.69' } },
      { inputs: { w: 1920, h: 1080, d: 24 }, expect: { ppi: '91.8', diag: '2,202.91', pitch: '0.277 mm', mp: '2.07' } },
      { inputs: { w: 3840, h: 2160, d: 27 }, expect: { ppi: '163.2', diag: '4,405.81', pitch: '0.156 mm', mp: '8.29' } },
    ],
  },
  {
    slug: 'download-time-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Computing',
    title: 'Download Time Calculator: How Long a File Will Take',
    h1: 'Download Time Calculator',
    metaDescription:
      'Work out how long a download or upload takes from the file size and your connection speed in megabits per second, with the speed in megabytes per second.',
    about:
      'Internet speeds are sold in megabits per second while files are measured in megabytes, and a byte is eight bits, so a 100 Mbps line moves at most 12.5 megabytes each second. Choose the file size and its unit and enter your connection speed. The page converts the size to megabits, divides by the speed and shows the time in minutes and seconds, the seconds themselves and the transfer rate in megabytes per second. Real downloads run slower than the rated speed because of overhead and busy servers.',
    inputs: [
      num('size', 'File size', 45, 0.001, 1000000),
      sel('unit', 'Size unit', 'GB', [
        ['MB', 'Megabytes (MB)'],
        ['GB', 'Gigabytes (GB)'],
        ['TB', 'Terabytes (TB)'],
      ]),
      num('speed', 'Connection speed (Mbps)', 300, 0.01, 100000),
    ],
    outputs: [out('time', 'Download time', true), out('secs', 'Seconds'), out('mbs', 'Speed in megabytes per second')],
    calculate: (i) => {
      const mult = ({ MB: '1', GB: '1000', TB: '1000000' } as Record<string, string>)[String(i.unit)];
      const megabits = toD(i.size).mul(mult).mul(8);
      const secs = megabits.div(toD(i.speed));
      return { time: dur(secs), secs: fmtFixed(secs, 0), mbs: fmtNumber(toD(i.speed).div(8), 2) };
    },
    formulaDescription: 'Time in seconds = file size in MB × 8 ÷ speed in Mbps, with 1 GB = 1,000 MB and 1 TB = 1,000,000 MB. Megabytes per second = Mbps ÷ 8.',
    formulaLatex: 't = \\dfrac{8\\,S_{MB}}{v_{Mbps}}',
    workedExample:
      '45 GB is 45,000 MB, or 360,000 megabits. At 300 Mbps the transfer takes 360,000 ÷ 300 = 1,200 seconds, which is 20 minutes, at 37.5 megabytes per second.',
    faq: [
      {
        question: 'Why is my real download slower?',
        answer: 'Protocol overhead, Wi-Fi quality, a busy server and other devices on the line all take a share of the rated speed.',
      },
      {
        question: 'Megabit or megabyte?',
        answer: 'A lowercase b is a bit and an uppercase B is a byte. Speeds use megabits, file sizes use megabytes, and there are 8 bits in a byte.',
      },
      { question: 'Are GB here 1,000 or 1,024 MB?', answer: 'Decimal, 1,000 MB, as storage makers and most download pages quote them.' },
    ],
    scenarios: varied(
      'download-time-calculator',
      14,
      [
        { name: 'size', lo: 0.5, hi: 480, step: 0.5 },
        { name: 'speed', lo: 5, hi: 940, step: 5 },
      ],
      [{ name: 'unit', options: ['MB', 'GB', 'TB'] }],
      (v) => `${v.size} ${v.unit} over ${v.speed} Mbps`,
    ),
    introOutputs: ['time'],
    relatedSlugs: ['time-calculator', 'video-file-size-calculator', 'hours-calculator'],
    checks: [
      { inputs: {}, expect: { time: '20 min 0 s', secs: '1,200', mbs: '37.5' } },
      { inputs: { size: 4.7, speed: 40 }, expect: { time: '15 min 40 s', secs: '940', mbs: '5' } },
      { inputs: { size: 2, unit: 'TB', speed: 1000 }, expect: { time: '4 h 26 min', secs: '16,000', mbs: '125' } },
    ],
  },
  {
    slug: 'password-entropy-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Computing',
    title: 'Password Entropy Calculator: Bits and Time to Guess',
    h1: 'Password Entropy Calculator',
    metaDescription:
      'Calculate the entropy in bits of a random password from its length and character set, the number of combinations and the average time to guess it.',
    about:
      'Entropy counts how many yes-or-no guesses it takes to pin down a secret, so each extra bit doubles the work for an attacker. For a password chosen at random from a character set, the entropy is its length times the base-2 logarithm of the set size. Choose a length, the characters it may contain and an attack speed. The page gives the bits, the number of possible passwords and the average time to find it, which is half the search space. It applies only to randomly generated passwords, not to words a person invents.',
    inputs: [
      whole('len', 'Password length (characters)', 12, 1, 128),
      sel('pool', 'Characters used', '94', [
        ['10', 'Digits only (10)'],
        ['26', 'Lowercase letters (26)'],
        ['52', 'Upper and lowercase letters (52)'],
        ['62', 'Letters and digits (62)'],
        ['94', 'Letters, digits and symbols (94)'],
      ]),
      sel('rate', 'Attacker speed', '10000000000', [
        ['1000', '1 thousand guesses per second (online)'],
        ['1000000000', '1 billion guesses per second'],
        ['10000000000', '10 billion guesses per second'],
        ['1000000000000', '1 trillion guesses per second'],
      ]),
    ],
    outputs: [out('bits', 'Entropy (bits)', true), out('combos', 'Possible passwords'), out('time', 'Average time to guess')],
    calculate: (i) => {
      const pool = toD(i.pool);
      const len = toD(i.len);
      const combos = pool.pow(len);
      const secs = combos.div(2).div(toD(i.rate));
      let time: string;
      if (secs.lt(60)) time = `${fmtFixed(secs, 2)} seconds`;
      else if (secs.lt(3600)) time = `${fmtFixed(secs.div(60), 2)} minutes`;
      else if (secs.lt(86400)) time = `${fmtFixed(secs.div(3600), 2)} hours`;
      else if (secs.lt('31557600')) time = `${fmtFixed(secs.div(86400), 2)} days`;
      else {
        const years = secs.div('31557600');
        time = years.lt(1000000) ? `${fmtFixed(years, 0)} years` : `${sci(years, 3)} years`;
      }
      return { bits: fmtFixed(len.mul(pool.log(2)), 2), combos: sci(combos, 3), time };
    },
    formulaDescription:
      'Entropy = length × log₂(character set size). Combinations = set size ^ length. Average time to guess = combinations ÷ 2 ÷ guesses per second.',
    formulaLatex: 'H = L \\log_2 N',
    workedExample:
      '12 characters from 94 symbols give 12 × log₂ 94 = 78.66 bits and 94¹² = 4.759 × 10²³ passwords. At 10 billion guesses per second, half that space takes about 754,000 years.',
    faq: [
      {
        question: 'How many bits are enough?',
        answer: 'Around 60 bits resists online guessing, and 80 bits or more is comfortable against offline attacks on a properly hashed password.',
      },
      {
        question: 'Does it work for passphrases?',
        answer: 'Yes, if the words are chosen at random from a list. Treat the word list size as the set and the number of words as the length.',
      },
      {
        question: 'Is a longer or a more complex password better?',
        answer: 'Length wins. Each added character multiplies the work, while a bigger set adds only a little per character.',
      },
    ],
    scenarios: varied(
      'password-entropy-calculator',
      14,
      [{ name: 'len', lo: 4, hi: 40, step: 1 }],
      [
        { name: 'pool', options: ['10', '26', '52', '62', '94'] },
        { name: 'rate', options: ['1000', '1000000000', '10000000000', '1000000000000'] },
      ],
      (v) => `${v.len} chars from ${v.pool} at ${v.rate}/s`,
    ),
    introOutputs: ['bits', 'time'],
    relatedSlugs: ['hours-calculator', 'time-calculator', 'download-time-calculator'],
    checks: [
      { inputs: {}, expect: { bits: '78.66', combos: '4.759 × 10^23', time: '754,050 years' } },
      { inputs: { len: 8, pool: '26', rate: '1000000000' }, expect: { bits: '37.60', combos: '2.088 × 10^11', time: '1.74 minutes' } },
      { inputs: { len: 16, pool: '62', rate: '1000000000000' }, expect: { bits: '95.27', combos: '4.767 × 10^28', time: '7.553 × 10^8 years' } },
    ],
  },
  {
    slug: 'video-file-size-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Computing',
    title: 'Video File Size Calculator: Size from Bitrate and Length',
    h1: 'Video File Size Calculator',
    metaDescription: 'Estimate the size of a video file from its video bitrate, audio bitrate and duration, in megabytes, gigabytes and gibibytes.',
    about:
      'A compressed video file is the bitrate multiplied by the running time, with the video and audio streams added together and the bits divided by eight to make bytes. Enter the video bitrate in megabits per second, the audio bitrate in kilobits per second and the length in minutes. The page shows the size in decimal megabytes and gigabytes, as storage labels and download pages quote it, and in gibibytes, the binary unit that operating systems often display. It estimates a constant bitrate; variable bitrate files differ.',
    inputs: [
      num('v', 'Video bitrate (Mbps)', 8, 0.01, 1000),
      num('a', 'Audio bitrate (kbps)', 192, 0, 5000),
      num('min', 'Duration (minutes)', 95, 0.1, 100000),
    ],
    outputs: [out('gb', 'Size in gigabytes', true), out('mb', 'Size in megabytes'), out('gib', 'Size in gibibytes')],
    calculate: (i) => {
      const bits = toD(i.v).mul(1000000).plus(toD(i.a).mul(1000)).mul(toD(i.min).mul(60));
      const bytes = bits.div(8);
      return { gb: fmtNumber(bytes.div(1e9), 2), mb: fmtNumber(bytes.div(1e6), 2), gib: fmtNumber(bytes.div(1073741824), 2) };
    },
    formulaDescription: 'Bytes = (video bits per second + audio bits per second) × seconds ÷ 8. 1 GB = 10⁹ bytes and 1 GiB = 2³⁰ bytes.',
    formulaLatex: 'S = \\dfrac{(b_v + b_a)\\,t}{8}',
    workedExample:
      '8 Mbps of video and 192 kbps of audio is 8,192,000 bits per second. Over 95 minutes (5,700 s) that is 46,694,400,000 bits, or 5,836,800,000 bytes: 5,836.8 MB, 5.84 GB or 5.44 GiB.',
    faq: [
      { question: 'What bitrate is typical?', answer: 'About 5 Mbps for 1080p streaming, 8 to 16 Mbps for good 1080p files and 25 Mbps or more for 4K.' },
      {
        question: 'Why does my file differ?',
        answer:
          'Variable bitrate encoders use more bits on busy scenes and fewer on still ones, so the real file averages differently, and containers add a little overhead.',
      },
      {
        question: 'GB or GiB?',
        answer: 'A gigabyte is a billion bytes. A gibibyte is 1,073,741,824 bytes, about 7 percent larger, and is what some operating systems label as GB.',
      },
    ],
    scenarios: varied(
      'video-file-size-calculator',
      14,
      [
        { name: 'v', lo: 1, hi: 60, step: 0.5 },
        { name: 'a', lo: 64, hi: 640, step: 32 },
        { name: 'min', lo: 3, hi: 240, step: 1 },
      ],
      [],
      (v) => `${v.v} Mbps and ${v.a} kbps for ${v.min} min`,
    ),
    introOutputs: ['gb'],
    relatedSlugs: ['download-time-calculator', 'time-calculator', 'aspect-ratio-calculator'],
    checks: [
      { inputs: {}, expect: { gb: '5.84', mb: '5,836.8', gib: '5.44' } },
      { inputs: { v: 4.5, a: 128, min: 42 }, expect: { gb: '1.46', mb: '1,457.82', gib: '1.36' } },
      { inputs: { v: 25, a: 256, min: 150 }, expect: { gb: '28.41', mb: '28,413', gib: '26.46' } },
    ],
  },

  // ---------------------------------------------------------------- everyday life
  {
    slug: 'recipe-scaling-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Cooking and home',
    title: 'Recipe Scaling Calculator: Resize a Recipe for More or Fewer Servings',
    h1: 'Recipe Scaling Calculator',
    metaDescription: 'Scale up or down the ingredient amounts of a recipe from the servings it makes to the servings you need, with the scaling factor.',
    about:
      'To cook for a different number of people, multiply every ingredient by the same factor: the servings you want divided by the servings the recipe makes. Enter both numbers and up to three ingredient amounts in whatever unit the recipe uses, whether cups, grams or spoons, and the page returns the new amounts. Remember that salt, spices and raising agents do not always scale in step, and a larger pan or a longer bake may be needed when you double a baked dish.',
    inputs: [
      num('from', 'Servings the recipe makes', 4, 0.5, 1000),
      num('to', 'Servings you want', 10, 0.5, 1000),
      num('a1', 'Ingredient 1 amount', 1.5, 0, 100000),
      num('a2', 'Ingredient 2 amount', 0.75, 0, 100000),
      num('a3', 'Ingredient 3 amount', 2, 0, 100000),
    ],
    outputs: [out('f', 'Scaling factor', true), out('n1', 'Ingredient 1, scaled'), out('n2', 'Ingredient 2, scaled'), out('n3', 'Ingredient 3, scaled')],
    calculate: (i) => {
      const from = toD(i.from);
      const to = toD(i.to);
      const scale = (a: unknown): string => fmtNumber(toD(a).mul(to).div(from), 4);
      return { f: n4(to.div(from)), n1: scale(i.a1), n2: scale(i.a2), n3: scale(i.a3) };
    },
    formulaDescription: 'Scaling factor = servings wanted ÷ servings the recipe makes. New amount = old amount × servings wanted ÷ servings made.',
    formulaLatex: 'a_{new} = a \\times \\dfrac{S_{want}}{S_{made}}',
    workedExample: 'A recipe for 4 resized to 10 has a factor of 10 ÷ 4 = 2.5. 1.5 of the first ingredient becomes 3.75, 0.75 becomes 1.875 and 2 becomes 5.',
    faq: [
      {
        question: 'Do spices scale exactly?',
        answer: 'Not always. Strong flavours such as salt, chili and spices are best scaled to about three quarters when doubling, then adjusted by taste.',
      },
      {
        question: 'What about the pan size?',
        answer: 'Keep the depth of food the same. A double batch needs a pan with twice the area, or two pans, and the cooking time may change.',
      },
      {
        question: 'Can I scale down?',
        answer: 'Yes. A factor below 1 shrinks the recipe, for instance 0.5 for half. Eggs and other whole items may need rounding.',
      },
    ],
    scenarios: varied(
      'recipe-scaling-calculator',
      14,
      [
        { name: 'from', lo: 2, hi: 12, step: 1 },
        { name: 'to', lo: 1, hi: 40, step: 1 },
        { name: 'a1', lo: 0.25, hi: 6, step: 0.25 },
      ],
      [],
      (v) => `${v.from} to ${v.to} servings, ${v.a1} first ingredient`,
    ),
    introOutputs: ['f', 'n1'],
    relatedSlugs: ['pizza-party-calculator', 'pancake-calculator', 'unit-price-calculator'],
    checks: [
      { inputs: {}, expect: { f: '2.5', n1: '3.75', n2: '1.875', n3: '5' } },
      { inputs: { from: 6, to: 4, a1: 3, a2: 1.5, a3: 4 }, expect: { f: '0.6667', n1: '2', n2: '1', n3: '2.6667' } },
      { inputs: { from: 12, to: 3, a1: 2, a2: 1.5, a3: 0.5 }, expect: { f: '0.25', n1: '0.5', n2: '0.375', n3: '0.125' } },
    ],
  },
  {
    slug: 'typing-speed-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Work and study',
    title: 'Typing Speed Calculator: Words per Minute and Accuracy',
    h1: 'Typing Speed Calculator',
    metaDescription:
      'Calculate gross and net typing speed in words per minute from the characters typed, the time taken and the errors, with accuracy as a percentage.',
    about:
      'Typing tests count a word as five characters, including spaces and punctuation, so speed does not depend on whether you typed short or long words. Gross speed ignores mistakes, while net speed takes off one word per minute for each uncorrected error. Enter the characters you typed, the time in seconds and the errors you left in. The page gives gross and net words per minute, the total words and a character accuracy figure so you can see whether speed is costing you precision.',
    inputs: [
      whole('chars', 'Characters typed (with spaces)', 1625, 1, 200000),
      whole('secs', 'Time taken (seconds)', 300, 1, 36000),
      whole('err', 'Uncorrected errors', 7, 0, 5000),
    ],
    outputs: [
      out('net', 'Net speed (words per minute)', true),
      out('gross', 'Gross speed (words per minute)'),
      out('acc', 'Accuracy'),
      out('words', 'Words typed'),
    ],
    calculate: (i) => {
      const chars = toD(i.chars);
      const minutes = toD(i.secs).div(60);
      const words = chars.div(5);
      const gross = words.div(minutes);
      const net = D.max(ZERO, gross.minus(toD(i.err).div(minutes)));
      return {
        net: fmtFixed(net, 1),
        gross: fmtFixed(gross, 1),
        acc: `${fmtFixed(
          D.max(ZERO, chars.minus(toD(i.err)))
            .div(chars)
            .mul(100),
          2,
        )}%`,
        words: fmtNumber(words, 1),
      };
    },
    formulaDescription:
      'Words = characters ÷ 5. Gross WPM = words ÷ minutes. Net WPM = gross WPM − errors ÷ minutes. Accuracy = (characters − errors) ÷ characters.',
    formulaLatex: 'WPM_{net} = \\dfrac{C/5 - E}{t}',
    workedExample:
      '1,625 characters are 325 words. In 300 seconds, or 5 minutes, the gross speed is 65 WPM. Seven errors cost 1.4 WPM, so the net speed is 63.6 WPM at 99.57% accuracy.',
    faq: [
      {
        question: 'Why five characters per word?',
        answer: 'It is the convention that makes tests comparable: a standard word is five keystrokes, spaces included.',
      },
      { question: 'What is a good typing speed?', answer: 'The average adult types about 40 WPM, a trained typist 60 to 80 and a fast one over 100.' },
      { question: 'Gross or net?', answer: 'Net is the fairer score because it penalises errors, and most typing tests and employers quote it.' },
    ],
    scenarios: varied(
      'typing-speed-calculator',
      14,
      [
        { name: 'chars', lo: 400, hi: 3000, step: 5 },
        { name: 'secs', lo: 60, hi: 600, step: 5 },
        { name: 'err', lo: 0, hi: 30, step: 1 },
      ],
      [],
      (v) => `${v.chars} keys in ${v.secs} s with ${v.err} slips`,
    ),
    introOutputs: ['net', 'acc'],
    relatedSlugs: ['reading-time-calculator', 'speaking-time-calculator', 'time-calculator'],
    checks: [
      { inputs: {}, expect: { net: '63.6', gross: '65.0', acc: '99.57%', words: '325' } },
      { inputs: { chars: 900, secs: 120, err: 0 }, expect: { net: '90.0', gross: '90.0', acc: '100.00%', words: '180' } },
      { inputs: { chars: 2400, secs: 240, err: 12 }, expect: { net: '117.0', gross: '120.0', acc: '99.50%', words: '480' } },
    ],
  },
  {
    slug: 'screen-time-lifetime-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Time and habits',
    title: 'Screen Time Lifetime Calculator: Years Spent Looking at Screens',
    h1: 'Screen Time Lifetime Calculator',
    metaDescription:
      'Turn daily screen hours into hours per year, full days per year and the years of your remaining life spent on a screen, as a share of waking time.',
    about:
      'Scrolling, streaming and spreadsheets quietly fill decades. A few hours of phone, television and laptop a day sounds modest until it is multiplied by 365 and by the years left to live. Enter the hours you spend looking at screens each day, your age and the age you expect to reach. The page gives the hours and full days per year, the total hours until that age, the same total expressed as years of nonstop viewing and the slice of your 16 waking hours that glowing rectangles claim.',
    inputs: [num('hours', 'Screen hours per day', 4.8, 0.1, 24), whole('age', 'Your age', 30, 0, 110), whole('end', 'Age you expect to reach', 80, 1, 120)],
    outputs: [
      out('years', 'Years of nonstop screen time ahead', true),
      out('hy', 'Hours per year'),
      out('dy', 'Full days per year'),
      out('total', 'Hours until that age'),
      out('share', 'Share of waking hours'),
    ],
    calculate: (i) => {
      const left = toD(i.end).minus(toD(i.age));
      if (left.lte(0)) return say(['years', 'hy', 'dy', 'total', 'share'], 'The age you expect to reach must be above your age');
      const hy = toD(i.hours).mul(365);
      const total = hy.mul(left);
      return {
        years: fmtNumber(total.div(8760), 2),
        hy: fmtNumber(hy, 1),
        dy: fmtNumber(hy.div(24), 2),
        total: fmtNumber(total, 0),
        share: `${fmtFixed(toD(i.hours).div(16).mul(100), 2)}%`,
      };
    },
    formulaDescription:
      'Hours per year = daily hours × 365. Hours ahead = hours per year × (end age − age). Years of nonstop viewing = hours ahead ÷ 8,760. Share of waking time = daily hours ÷ 16.',
    formulaLatex: 'Y = \\dfrac{h \\times 365 \\times (a_{end} - a)}{8760}',
    workedExample:
      '4.8 hours a day is 1,752 hours a year, or 73 full days. Over the 50 years from 30 to 80 that is 87,600 hours, exactly 10 years of nonstop viewing, and 30% of a 16-hour waking day.',
    faq: [
      {
        question: 'Why 16 waking hours?',
        answer: 'It assumes about eight hours of sleep, a common figure. Change the daily hours to compare with your own routine.',
      },
      {
        question: 'Is screen time all bad?',
        answer: 'No. Work, study and calls count too. The point is to see how large the number is and decide what share you want to keep.',
      },
      { question: 'Do leap years matter?', answer: 'A 365-day year is used for simplicity. Leap years would add about a quarter of a day per year.' },
    ],
    scenarios: varied(
      'screen-time-lifetime-calculator',
      14,
      [
        { name: 'hours', lo: 1, hi: 11, step: 0.25 },
        { name: 'age', lo: 12, hi: 70, step: 1 },
        { name: 'end', lo: 75, hi: 95, step: 1 },
      ],
      [],
      (v) => `${v.hours}h/${v.age}-${v.end}`,
    ),
    introOutputs: ['years'],
    relatedSlugs: ['hours-calculator', 'time-calculator', 'binge-watching-calculator'],
    checks: [
      { inputs: {}, expect: { years: '10', hy: '1,752', dy: '73', total: '87,600', share: '30.00%' } },
      { inputs: { hours: 2, age: 18, end: 82 }, expect: { years: '5.33', hy: '730', dy: '30.42', total: '46,720', share: '12.50%' } },
      { inputs: { hours: 7, age: 45, end: 85 }, expect: { years: '11.67', hy: '2,555', dy: '106.46', total: '102,200', share: '43.75%' } },
    ],
  },
  {
    slug: 'laundry-cost-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Household costs',
    title: 'Laundry Cost Calculator: Cost per Load and per Year',
    h1: 'Laundry Cost Calculator',
    metaDescription:
      'Work out what a load of laundry costs from electricity for the washer and dryer, water and detergent, and the total per week and per year.',
    about:
      'A load of laundry uses four things you pay for: electricity for the washer motor and heater, electricity for the dryer, the water and the detergent. Enter your own figures from the appliance label and your bills, with water in US gallons, and the page adds them into a cost per load. It then multiplies by the loads you do each week for weekly and yearly totals. Set the dryer to zero to see the saving from hanging clothes on a line.',
    inputs: [
      whole('loads', 'Loads per week', 5, 1, 100),
      num('wash', 'Washer energy per load (kWh)', 0.9, 0, 10),
      num('dry', 'Dryer energy per load (kWh)', 2.4, 0, 15),
      num('kwh', 'Electricity price ($ per kWh)', 0.16, 0, 5),
      num('gal', 'Water per load (gallons)', 20, 0, 100),
      num('water', 'Water price ($ per 1,000 gallons)', 5.5, 0, 100),
      num('det', 'Detergent per load ($)', 0.25, 0, 10),
    ],
    outputs: [out('load', 'Cost per load', true), out('week', 'Cost per week'), out('year', 'Cost per year')],
    calculate: (i) => {
      const load = toD(i.wash)
        .plus(toD(i.dry))
        .mul(toD(i.kwh))
        .plus(toD(i.gal).mul(toD(i.water)).div(1000))
        .plus(toD(i.det));
      const week = load.mul(toD(i.loads));
      return { load: fmtCurrency(load), week: fmtCurrency(week), year: fmtCurrency(week.mul(52)) };
    },
    formulaDescription:
      'Cost per load = (washer kWh + dryer kWh) × electricity price + gallons × water price ÷ 1,000 + detergent. Per week = per load × loads. Per year = per week × 52.',
    formulaLatex: 'C = (E_w + E_d)\\,p_e + \\dfrac{V\\,p_w}{1000} + c_d',
    workedExample:
      '(0.9 + 2.4) kWh at $0.16 is $0.528, 20 gallons at $5.50 per 1,000 is $0.11 and detergent is $0.25. That is $0.888 a load, $4.44 a week and $230.88 a year for 5 loads a week.',
    faq: [
      {
        question: 'Where do I find the energy per load?',
        answer:
          'The yellow EnergyGuide label or the manual gives kWh per year. Divide by the loads per year, or multiply a dryer rating in kilowatts by hours of use.',
      },
      { question: 'Is the dryer the biggest cost?', answer: 'Usually yes. A dryer often uses two to three times the energy of a washer.' },
      {
        question: 'Does cold water save money?',
        answer: 'Yes, because heating water is the largest part of a washer energy use. Enter the lower kWh figure to see the difference.',
      },
    ],
    scenarios: varied(
      'laundry-cost-calculator',
      14,
      [
        { name: 'loads', lo: 1, hi: 14, step: 1 },
        { name: 'wash', lo: 0.2, hi: 1.6, step: 0.1 },
        { name: 'dry', lo: 0, hi: 4, step: 0.1 },
        { name: 'kwh', lo: 0.08, hi: 0.4, step: 0.01 },
        { name: 'gal', lo: 12, hi: 40, step: 1 },
      ],
      [],
      (v) => `${v.loads} loads, ${v.wash}+${v.dry} kWh at ${v.kwh}, ${v.gal} gal`,
    ),
    introOutputs: ['load', 'year'],
    relatedSlugs: ['electricity-cost-calculator', 'unit-price-calculator', 'water-demand-calculator'],
    checks: [
      { inputs: {}, expect: { load: '$0.89', week: '$4.44', year: '$230.88' } },
      { inputs: { loads: 3, wash: 0.5, dry: 0, kwh: 0.2, gal: 15, water: 4, det: 0.1 }, expect: { load: '$0.26', week: '$0.78', year: '$40.56' } },
      { inputs: { loads: 10, wash: 1.2, dry: 3, kwh: 0.25, gal: 30, water: 8, det: 0.4 }, expect: { load: '$1.69', week: '$16.90', year: '$878.80' } },
    ],
  },

  // ---------------------------------------------------------------- ecology
  {
    slug: 'simpson-diversity-index-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Biodiversity',
    title: 'Simpson Diversity Index Calculator: D, 1 − D and Inverse',
    h1: 'Simpson Diversity Index Calculator',
    metaDescription: 'Calculate the Simpson diversity index from species counts: the dominance D, the Gini-Simpson index 1 − D and the inverse Simpson index.',
    about:
      'The Simpson index asks a simple question: if you pick two individuals at random from a community, how likely are they to be the same species? A community dominated by one species gives a high chance, so low diversity. Count the individuals of each species in a sample and enter the counts. The page reports the dominance D, the diversity 1 − D, the chance two random picks differ, and the inverse Simpson index, which behaves like an effective number of equally common species.',
    inputs: [list('counts', 'Individuals counted per species (comma or space separated)', '24, 15, 9, 7, 3, 2', 1)],
    outputs: [
      out('div', 'Simpson diversity (1 − D)', true),
      out('d', 'Dominance (D)'),
      out('inv', 'Inverse Simpson (1 ÷ D)'),
      out('n', 'Individuals counted'),
      out('s', 'Species present'),
    ],
    calculate: (i) => {
      const c = parseNumberList(i.counts);
      if (c.some((x) => x.isNegative() || !x.isInteger())) return say(['div', 'd', 'inv', 'n', 's'], 'Counts must be whole numbers, zero or more');
      const n = c.reduce((a, b) => a.plus(b), ZERO);
      if (n.lt(2)) return say(['div', 'd', 'inv', 'n', 's'], 'Count at least two individuals in total');
      const d = c.reduce((a, b) => a.plus(b.mul(b.minus(1))), ZERO).div(n.mul(n.minus(1)));
      return {
        div: fmtFixed(toD(1).minus(d), 4),
        d: fmtFixed(d, 4),
        inv: d.isZero() ? 'Undefined (every individual is a different species)' : fmtFixed(toD(1).div(d), 4),
        n: intText(n),
        s: String(c.filter((x) => x.gt(0)).length),
      };
    },
    formulaDescription: 'D = Σ nᵢ(nᵢ − 1) ÷ (N(N − 1)), where nᵢ is the count of species i and N the total. Diversity = 1 − D and the inverse index is 1 ÷ D.',
    formulaLatex: 'D = \\dfrac{\\sum n_i (n_i - 1)}{N(N-1)}',
    workedExample:
      'Counts of 24, 15, 9, 7, 3 and 2 total N = 60. The sum of n(n − 1) is 884 and N(N − 1) is 3,540, so D = 0.2497, diversity is 0.7503 and the inverse index is 4.0045.',
    faq: [
      {
        question: 'What range does 1 − D have?',
        answer: 'It runs from 0, one species only, towards 1, many equally common species. It never quite reaches 1.',
      },
      {
        question: 'How is it different from Shannon?',
        answer: 'Simpson weights common species heavily and is less sensitive to rare ones, where Shannon counts rare species more.',
      },
      { question: 'Why n(n − 1)?', answer: 'It is the version for sampling without replacement, which is how real field counts work.' },
    ],
    scenarios: mixed(
      'simpson-diversity-index-calculator',
      14,
      (r) => ({ a: Math.round(r(18, 90)), b: Math.round(r(12, 60)), c: Math.round(r(8, 40)), d: Math.round(r(4, 25)), e: Math.round(r(1, 12)) }),
      () => '',
    ).map((s) => {
      const v = ['a', 'b', 'c', 'd', 'e'].map((k) => Number(s.inputs[k]));
      return { label: `counts ${v.join('/')}`, inputs: { counts: v.join(', ') } };
    }),
    introOutputs: ['div', 'inv'],
    relatedSlugs: ['shannon-diversity-index-calculator', 'carrying-capacity-calculator', 'tree-benefits-calculator'],
    checks: [
      { inputs: {}, expect: { div: '0.7503', d: '0.2497', inv: '4.0045', n: '60', s: '6' } },
      { inputs: { counts: '10, 10' }, expect: { div: '0.5263', d: '0.4737', inv: '2.1111', n: '20', s: '2' } },
      { inputs: { counts: '5, 1, 1, 1, 0, 8' }, expect: { div: '0.6833', d: '0.3167', inv: '3.1579', n: '16', s: '5' } },
    ],
  },
  {
    slug: 'mark-recapture-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Population ecology',
    title: 'Mark and Recapture Calculator: Lincoln-Petersen Population Estimate',
    h1: 'Mark and Recapture Calculator',
    metaDescription: 'Estimate an animal population size from a mark and recapture survey with the Lincoln-Petersen and Chapman estimators.',
    about:
      'To count animals you cannot see all at once, catch some, mark them and release them. Later catch a second sample and see what share of it carries a mark. If a fifth of the second sample is marked, the marked animals are probably about a fifth of the whole population. That ratio gives the Lincoln-Petersen estimate. The Chapman version adds one to each count and is less biased for small samples, so it is the one to quote. Enter the three counts from your survey.',
    inputs: [
      whole('m', 'Animals marked in the first sample', 120, 1, 1000000),
      whole('c', 'Animals caught in the second sample', 90, 1, 1000000),
      whole('r', 'Marked animals recaptured', 15, 1, 1000000),
    ],
    outputs: [out('chap', 'Chapman estimate', true), out('lp', 'Lincoln-Petersen estimate'), out('rate', 'Share of the second sample marked')],
    calculate: (i) => {
      const m = toD(i.m);
      const c = toD(i.c);
      const r = toD(i.r);
      if (r.gt(m) || r.gt(c)) return say(['chap', 'lp', 'rate'], 'Recaptures cannot be more than the animals marked or caught');
      return {
        chap: fmtFixed(m.plus(1).mul(c.plus(1)).div(r.plus(1)).minus(1), 2),
        lp: fmtFixed(m.mul(c).div(r), 2),
        rate: pct2(r.div(c)),
      };
    },
    formulaDescription:
      'Lincoln-Petersen: N = M × C ÷ R. Chapman: N = (M + 1)(C + 1) ÷ (R + 1) − 1, where M is the number marked, C the second catch and R the marked animals recaptured.',
    formulaLatex: '\\hat N = \\dfrac{(M+1)(C+1)}{R+1} - 1',
    workedExample:
      'Marking 120 animals and catching 90 later, of which 15 are marked, gives 120 × 90 ÷ 15 = 720 by Lincoln-Petersen. Chapman gives 121 × 91 ÷ 16 − 1 = 687.19, and 16.67% of the second sample was marked.',
    faq: [
      {
        question: 'What assumptions does it make?',
        answer: 'The population is closed, marks are not lost, marking does not change survival and every animal is equally likely to be caught.',
      },
      { question: 'Why is the Chapman estimate lower?', answer: 'It corrects the upward bias the simple ratio has when few marked animals are recaptured.' },
      {
        question: 'How many recaptures do I need?',
        answer: 'At least a handful, and ideally more than ten. With very few recaptures any estimate is unreliable.',
      },
    ],
    scenarios: varied(
      'mark-recapture-calculator',
      14,
      [
        { name: 'm', lo: 30, hi: 500, step: 5 },
        { name: 'c', lo: 30, hi: 400, step: 5 },
        { name: 'r', lo: 4, hi: 28, step: 1 },
      ],
      [],
      (v) => `${v.m} marked, ${v.c} caught, ${v.r} recaught`,
    ),
    introOutputs: ['chap', 'lp'],
    relatedSlugs: ['carrying-capacity-calculator', 'logistic-growth-calculator', 'sample-size-calculator'],
    checks: [
      { inputs: {}, expect: { chap: '687.19', lp: '720.00', rate: '16.67%' } },
      { inputs: { m: 50, c: 40, r: 8 }, expect: { chap: '231.33', lp: '250.00', rate: '20.00%' } },
      { inputs: { m: 200, c: 150, r: 30 }, expect: { chap: '978.06', lp: '1,000.00', rate: '20.00%' } },
    ],
  },
  {
    slug: 'population-density-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Population ecology',
    title: 'Population Density Calculator: Individuals per Area',
    h1: 'Population Density Calculator',
    metaDescription:
      'Calculate the density of animals or plants in a habitat per square kilometre, hectare and acre, and the average area available to each individual.',
    about:
      'Ecologists describe how crowded a species is as a density: the number of individuals divided by the area they occupy. Enter the count from a survey and the size of the study area in square kilometres, hectares, acres or square metres. The page restates the density per square kilometre, per hectare and per acre so you can compare it with published figures in any unit, and gives the average area each individual has, which hints at territory size.',
    inputs: [
      whole('count', 'Individuals counted', 340, 1, 1000000000),
      num('area', 'Area surveyed', 12.5, 0.0001, 100000000),
      sel('unit', 'Area unit', 'km2', [
        ['km2', 'Square kilometres'],
        ['ha', 'Hectares'],
        ['acre', 'Acres'],
        ['m2', 'Square metres'],
      ]),
    ],
    outputs: [out('km', 'Per square kilometre', true), out('ha', 'Per hectare'), out('acre', 'Per acre'), out('each', 'Area per individual (square metres)')],
    calculate: (i) => {
      const m2 = toD(i.area).mul(({ km2: '1000000', ha: '10000', acre: '4046.8564224', m2: '1' } as Record<string, string>)[String(i.unit)]);
      const n = toD(i.count);
      return {
        km: fmtNumber(n.mul(1000000).div(m2), 3),
        ha: fmtNumber(n.mul(10000).div(m2), 3),
        acre: fmtNumber(n.mul('4046.8564224').div(m2), 3),
        each: fmtNumber(m2.div(n), 2),
      };
    },
    formulaDescription:
      'Density = individuals ÷ area. 1 km² = 1,000,000 m², 1 ha = 10,000 m² and 1 acre = 4,046.8564224 m². Area per individual = area in m² ÷ individuals.',
    formulaLatex: '\\rho = \\dfrac{N}{A}',
    workedExample:
      '340 animals on 12.5 km² is 340 ÷ 12.5 = 27.2 per km², 0.272 per hectare and 0.11 per acre. Each has on average 12,500,000 ÷ 340 = 36,764.71 m².',
    faq: [
      {
        question: 'Is it the same as abundance?',
        answer: 'No. Abundance is the total count, and density relates that count to the area so places of different sizes can be compared.',
      },
      {
        question: 'Crude or ecological density?',
        answer: 'This page gives crude density, using the whole survey area. Ecological density uses only the habitat the species can actually use.',
      },
      { question: 'Does it work for plants?', answer: 'Yes. Count plants in sample plots, add the plot areas and enter the total.' },
    ],
    scenarios: varied(
      'population-density-calculator',
      14,
      [
        { name: 'count', lo: 12, hi: 4800, step: 1 },
        { name: 'area', lo: 0.4, hi: 340, step: 0.1 },
      ],
      [{ name: 'unit', options: ['km2', 'ha', 'acre', 'm2'] }],
      (v) => `${v.count} on ${v.area} ${v.unit}`,
    ),
    introOutputs: ['km', 'each'],
    relatedSlugs: ['carrying-capacity-calculator', 'mark-recapture-calculator', 'logistic-growth-calculator'],
    checks: [
      { inputs: {}, expect: { km: '27.2', ha: '0.272', acre: '0.11', each: '36,764.71' } },
      { inputs: { count: 72, area: 9, unit: 'ha' }, expect: { km: '800', ha: '8', acre: '3.237', each: '1,250' } },
      { inputs: { count: 25, area: 40, unit: 'acre' }, expect: { km: '154.441', ha: '1.544', acre: '0.625', each: '6,474.97' } },
    ],
  },
  {
    slug: 'rainwater-harvesting-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Water and energy',
    title: 'Rainwater Harvesting Calculator: Gallons from Your Roof',
    h1: 'Rainwater Harvesting Calculator',
    metaDescription:
      'Estimate how much rainwater a roof can collect in a year from the roof area, the annual rainfall and the collection efficiency, in gallons and litres.',
    about:
      'Each inch of rain falling on one square foot of roof yields about 0.623 gallons, so the yearly harvest is the catchment area times the rainfall times that factor, reduced by what is lost to splash, first flush diversion, evaporation and overflow. Enter the roof footprint, the annual rainfall from a local weather source and an efficiency, typically 75 to 90 percent. The page returns the gallons collected each year, the average per month and the volume in litres.',
    inputs: [
      num('area', 'Roof catchment area (sq ft)', 1800, 1, 1000000),
      num('rain', 'Annual rainfall (in)', 42, 0.1, 500),
      num('eff', 'Collection efficiency (%)', 85, 1, 100),
    ],
    outputs: [out('year', 'Gallons per year', true), out('month', 'Gallons per month, on average'), out('litres', 'Litres per year')],
    calculate: (i) => {
      const gal = toD(i.area).mul(toD(i.rain)).mul('0.623').mul(toD(i.eff).div(100));
      return { year: fmtFixed(gal, 0), month: fmtFixed(gal.div(12), 0), litres: fmtFixed(gal.mul('3.785411784'), 0) };
    },
    formulaDescription: 'Gallons per year = roof area in sq ft × rainfall in inches × 0.623 × efficiency. One US gallon is 3.785411784 litres.',
    formulaLatex: 'V = A \\times R \\times 0.623 \\times \\eta',
    workedExample:
      '1,800 sq ft with 42 inches of rain is 75,600 sq ft-inches. At 0.623 gallons each that is 47,098.8 gallons, and 85% efficiency leaves 40,033.98, about 3,336 a month or 151,545 litres.',
    faq: [
      {
        question: 'Where does 0.623 come from?',
        answer:
          'One cubic foot holds 7.48 gallons and one inch is a twelfth of a foot, so a square foot under one inch of rain holds 7.48 ÷ 12 = 0.623 gallons.',
      },
      {
        question: 'Is the roof area the footprint?',
        answer: 'Yes. Use the horizontal area the roof covers, not the sloped surface, because rain falls vertically.',
      },
      { question: 'Is harvested water safe to drink?', answer: 'Not without filtering and disinfection. It suits gardens, toilets and washing as collected.' },
    ],
    scenarios: varied(
      'rainwater-harvesting-calculator',
      14,
      [
        { name: 'area', lo: 300, hi: 5200, step: 10 },
        { name: 'rain', lo: 8, hi: 95, step: 0.5 },
        { name: 'eff', lo: 60, hi: 95, step: 1 },
      ],
      [],
      (v) => `${v.area} sq ft, ${v.rain} in, ${v.eff}% captured`,
    ),
    introOutputs: ['year', 'litres'],
    relatedSlugs: ['water-demand-calculator', 'tap-water-vs-bottled-calculator', 'solar-panel-calculator'],
    checks: [
      { inputs: {}, expect: { year: '40,034', month: '3,336', litres: '151,545' } },
      { inputs: { area: 1200, rain: 30, eff: 80 }, expect: { year: '17,942', month: '1,495', litres: '67,919' } },
      { inputs: { area: 2500, rain: 55, eff: 90 }, expect: { year: '77,096', month: '6,425', litres: '291,841' } },
    ],
  },
  {
    slug: 'led-bulb-savings-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Water and energy',
    title: 'LED Bulb Savings Calculator: Energy, Money and CO2',
    h1: 'LED Bulb Savings Calculator',
    metaDescription:
      'Calculate the yearly energy, money and carbon saved by replacing old bulbs with LEDs from the wattages, hours of use and electricity price.',
    about:
      'An LED gives the same light as an older bulb for a fraction of the power, and the saving is the watt difference times the hours the bulb is on. Enter how many bulbs you will replace, the watts of the old and new ones, the hours each runs per day and your price per kilowatt-hour. A grid emissions figure turns the saved energy into kilograms of carbon dioxide; use your supplier value if you know it. The bulb purchase price is not included.',
    inputs: [
      whole('n', 'Bulbs replaced', 20, 1, 10000),
      num('old', 'Old bulb power (W)', 60, 1, 1000),
      num('led', 'LED power (W)', 9, 0.5, 500),
      num('h', 'Hours on per day', 3, 0.1, 24),
      num('price', 'Electricity price ($ per kWh)', 0.14, 0, 5),
      num('co2', 'Grid emissions (kg CO2 per kWh)', 0.4, 0, 2),
    ],
    outputs: [
      out('money', 'Money saved per year', true),
      out('kwh', 'Energy saved per year (kWh)'),
      out('co2', 'CO2 avoided per year (kg)'),
      out('cut', 'Reduction in lighting energy'),
    ],
    calculate: (i) => {
      const old = toD(i.old);
      const led = toD(i.led);
      if (led.gte(old)) return say(['money', 'kwh', 'co2', 'cut'], 'The LED must use less power than the old bulb');
      const kwh = toD(i.n).mul(old.minus(led)).mul(toD(i.h)).mul(365).div(1000);
      return {
        money: fmtCurrency(kwh.mul(toD(i.price))),
        kwh: fmtNumber(kwh, 2),
        co2: fmtNumber(kwh.mul(toD(i.co2)), 2),
        cut: `${fmtFixed(old.minus(led).div(old).mul(100), 2)}%`,
      };
    },
    formulaDescription:
      'Energy saved in kWh per year = bulbs × (old watts − LED watts) × hours per day × 365 ÷ 1,000. Money = kWh × price. CO2 = kWh × emission factor.',
    formulaLatex: 'E = \\dfrac{n\\,(P_{old} - P_{LED})\\,h \\times 365}{1000}',
    workedExample:
      '20 bulbs going from 60 W to 9 W for 3 hours a day save 20 × 51 × 3 × 365 ÷ 1,000 = 1,116.9 kWh. At $0.14 that is $156.37, and at 0.4 kg per kWh it avoids 446.76 kg of CO2.',
    faq: [
      {
        question: 'Do LEDs save on cooling too?',
        answer:
          'In a warm climate yes, because old bulbs turn most of their power into heat. In a cold climate the saved heat is partly replaced by the heating system.',
      },
      { question: 'What wattage replaces a 60 W bulb?', answer: 'Look at the lumens: about 800 lumens, which an LED of 8 to 10 W provides.' },
      {
        question: 'Is it worth replacing bulbs that are rarely on?',
        answer: 'The savings scale with hours, so start with the lights on longest, such as the kitchen and living room.',
      },
    ],
    scenarios: varied(
      'led-bulb-savings-calculator',
      14,
      [
        { name: 'n', lo: 3, hi: 80, step: 1 },
        { name: 'old', lo: 40, hi: 150, step: 5 },
        { name: 'led', lo: 5, hi: 20, step: 1 },
        { name: 'h', lo: 0.5, hi: 12, step: 0.5 },
        { name: 'price', lo: 0.08, hi: 0.4, step: 0.01 },
      ],
      [],
      (v) => `${v.n}x${v.old}-${v.led}W ${v.h}h@${v.price}`,
    ),
    introOutputs: ['money'],
    relatedSlugs: ['electricity-cost-calculator', 'solar-panel-calculator', 'tap-water-vs-bottled-calculator'],
    checks: [
      { inputs: {}, expect: { money: '$156.37', kwh: '1,116.9', co2: '446.76', cut: '85.00%' } },
      { inputs: { n: 8, old: 75, led: 10, h: 5, price: 0.2, co2: 0.5 }, expect: { money: '$189.80', kwh: '949', co2: '474.5', cut: '86.67%' } },
      { inputs: { n: 40, old: 100, led: 14, h: 1.5, price: 0.12, co2: 0.3 }, expect: { money: '$226.01', kwh: '1,883.4', co2: '565.02', cut: '86.00%' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
