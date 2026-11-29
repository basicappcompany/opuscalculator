import { numberField, numberListField, parseNumberList, selectField } from '../lib/calc-utils';
import { D, ZERO, toD, type Dec } from '../lib/decimal';
import { fmtCurrency, fmtFixed, fmtNumber } from '../lib/format';
import { defineCalculator, mixed, type Spec } from '../lib/spec';
import { varied } from '../lib/spec-helpers';
import type { CalculatorConfig, Scenario } from '../lib/types';

/**
 * Catalog batch 25 (sports, construction, other, statistics, everyday life, ecology): standard rulebook and textbook
 * formulas with no rate tables and no jurisdiction rules. Sports pages (fielding percentage, effective field goal
 * percentage, goals against average, BABIP, cricket run rate, bowling handicap), construction pages (beam
 * deflection, air changes per hour, ramp slope, rebar weight, drain pipe fall), other pages (RAID capacity, uptime
 * downtime, Flesch reading ease, IPv4 subnet size, raw image size), statistics pages (Poisson, chi-square goodness
 * of fit, Cohen d, Spearman rank correlation, geometric distribution), everyday pages (cost per use, daily habit
 * cost, book pages per day, driving time with stops, clock hand angle) and ecology pages (Pielou evenness, Earth
 * Overshoot Day, quadrat sampling, trophic energy transfer). Exact decimal arithmetic. Tier 3, so none is live until
 * the cohort gate opens.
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
const intText = (x: Dec): string => fmtFixed(x, 0);
const pct = (x: Dec, dp = 2): string => `${fmtFixed(x.mul(100), dp)}%`;
const PI = D.acos(-1);
const say = (keys: string[], message: string): Record<string, string> => Object.fromEntries(keys.map((k) => [k, message]));
/** Seconds as "5 min 7 s" under an hour, "2 h 3 min" from an hour up, rounded to the nearest second. */
const dur = (seconds: Dec): string => {
  const total = BigInt(seconds.toFixed(0, D.ROUND_HALF_UP));
  const h = total / 3600n;
  const m = (total % 3600n) / 60n;
  return h > 0n ? `${h} h ${m} min` : `${m} min ${total % 60n} s`;
};
const mean = (xs: Dec[]): Dec => xs.reduce((a, b) => a.plus(b), ZERO).div(xs.length);
const fact = (k: number): Dec => {
  let f = D(1);
  for (let j = 2; j <= k; j++) f = f.mul(j);
  return f;
};
/** Average ranks (1 is the smallest), ties share the mean of their positions. */
const ranks = (v: Dec[]): Dec[] => {
  const idx = v.map((_, i) => i).sort((a, b) => v[a].cmp(v[b]));
  const r: Dec[] = v.map(() => ZERO);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && v[idx[j + 1]].eq(v[idx[i]])) j++;
    const avg = D(i + j + 2).div(2);
    for (let k = i; k <= j; k++) r[idx[k]] = avg;
    i = j + 1;
  }
  return r;
};

/** Scenarios with a list of whole numbers under one input name, each list drawn from the slug seed. */
const listScen = (slug: string, count: number, size: number, lo: number, hi: number, name = 'data'): Scenario[] =>
  mixed(
    slug,
    count,
    (r) => Object.fromEntries(Array.from({ length: size }, (_, i) => [`v${i}`, Math.round(r(lo, hi))])),
    () => '',
  ).map((s) => {
    const vals = Array.from({ length: size }, (_, i) => Number(s.inputs[`v${i}`]));
    return { label: vals.join('/'), inputs: { [name]: vals.join(', ') } };
  });
/** Scenarios with two lists of the same length. */
const twoLists = (slug: string, count: number, size: number, lo1: number, hi1: number, lo2: number, hi2: number, a: string, b: string): Scenario[] =>
  mixed(
    slug,
    count,
    (r) => Object.fromEntries(Array.from({ length: size * 2 }, (_, i) => [`v${i}`, Math.round(i < size ? r(lo1, hi1) : r(lo2, hi2))])),
    () => '',
  ).map((s) => {
    const all = Array.from({ length: size * 2 }, (_, i) => Number(s.inputs[`v${i}`]));
    const xs = all.slice(0, size);
    const ys = all.slice(size);
    return { label: `${xs.join('/')} & ${ys.join('/')}`, inputs: { [a]: xs.join(', '), [b]: ys.join(', ') } };
  });

export const SPECS: Spec[] = [
  // ---------------------------------------------------------------- sports
  {
    slug: 'fielding-percentage-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Baseball statistics',
    title: 'Fielding Percentage Calculator: Putouts, Assists and Errors',
    h1: 'Fielding Percentage Calculator',
    metaDescription: 'Work out a fielder fielding percentage from putouts, assists and errors, with total chances and the error rate per chance.',
    about:
      'Fielding percentage is the share of defensive chances a player handles without an error. A chance is any putout, assist or error, so the figure rewards clean glovework but says nothing about range, because a ball a fielder never reaches is not a chance. Enter the season or game totals for one player or for a whole team. The page adds putouts and assists, divides by all chances and also shows how often an error occurred.',
    inputs: [whole('po', 'Putouts', 312, 0, 2000), whole('a', 'Assists', 148, 0, 1000), whole('e', 'Errors', 9, 0, 100)],
    outputs: [out('fpct', 'Fielding percentage', true), out('chances', 'Total chances'), out('errrate', 'Error rate per chance')],
    calculate: (i) => {
      const po = toD(i.po);
      const a = toD(i.a);
      const e = toD(i.e);
      const chances = po.plus(a).plus(e);
      if (chances.isZero()) return say(['fpct', 'chances', 'errrate'], 'Enter at least one chance');
      return { fpct: fmtFixed(po.plus(a).div(chances), 3), chances: intText(chances), errrate: pct(e.div(chances)) };
    },
    formulaDescription: 'Fielding percentage = (putouts + assists) ÷ (putouts + assists + errors).',
    formulaLatex: 'FPCT = \\dfrac{PO + A}{PO + A + E}',
    workedExample:
      '312 putouts and 148 assists are 460 clean plays. With 9 errors the chances total 469, so FPCT = 460 ÷ 469 = 0.981 and 9 ÷ 469 = 1.92% of chances ended in an error.',
    faq: [
      {
        question: 'What counts as a chance?',
        answer: 'Every putout, assist and error. A play the fielder never reaches is not a chance, which is why range is not part of this statistic.',
      },
      {
        question: 'What is a good fielding percentage?',
        answer: 'Major league shortstops usually land near 0.975 and first basemen near 0.995, because position changes how many hard plays each one gets.',
      },
      {
        question: 'Does a double play count twice?',
        answer: 'Each fielder who takes part is credited with their own putout or assist, so the totals add up per player, not per play.',
      },
    ],
    scenarios: varied(
      'fielding-percentage-calculator',
      14,
      [
        { name: 'po', lo: 90, hi: 640, step: 1 },
        { name: 'a', lo: 20, hi: 410, step: 1 },
        { name: 'e', lo: 0, hi: 24, step: 1 },
      ],
      [],
      (v) => `PO${v.po} A${v.a} E${v.e}`,
    ),
    introOutputs: ['fpct'],
    relatedSlugs: ['batting-average-calculator', 'earned-run-average-calculator', 'whip-calculator'],
    checks: [
      { inputs: {}, expect: { fpct: '0.981', chances: '469', errrate: '1.92%' } },
      { inputs: { po: 50, a: 20, e: 0 }, expect: { fpct: '1.000', chances: '70', errrate: '0.00%' } },
      { inputs: { po: 100, a: 60, e: 12 }, expect: { fpct: '0.930', chances: '172', errrate: '6.98%' } },
      { inputs: { po: 0, a: 0, e: 0 }, expect: { fpct: 'Enter at least one chance' } },
    ],
  },
  {
    slug: 'effective-field-goal-percentage-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Basketball statistics',
    title: 'Effective Field Goal Percentage Calculator for Basketball',
    h1: 'Effective Field Goal Percentage Calculator',
    metaDescription: 'Calculate eFG% from field goals made, three pointers made and attempts, with points per shot and the count of two pointers.',
    about:
      'Effective field goal percentage corrects ordinary shooting percentage for the extra point a three is worth. Without the correction a player who hits 40 percent from deep looks worse than one who hits 45 percent inside the arc, although the first scores more per shot. Enter total field goals made, how many of them were threes and total attempts. Free throws are left out on purpose; true shooting percentage is the statistic that adds them.',
    inputs: [
      whole('fg', 'Field goals made', 412, 0, 1500),
      whole('three', 'Of which three pointers', 118, 0, 600),
      whole('fga', 'Field goal attempts', 905, 1, 3000),
    ],
    outputs: [
      out('efg', 'Effective field goal percentage', true),
      out('twos', 'Two pointers made'),
      out('pts', 'Points from field goals'),
      out('pps', 'Points per shot attempt'),
    ],
    calculate: (i) => {
      const fg = toD(i.fg);
      const three = toD(i.three);
      const fga = toD(i.fga);
      if (three.gt(fg)) return say(['efg', 'twos', 'pts', 'pps'], 'Three pointers cannot be more than field goals made');
      if (fg.gt(fga)) return say(['efg', 'twos', 'pts', 'pps'], 'Field goals made cannot be more than attempts');
      const pts = fg.mul(2).plus(three);
      return { efg: pct(fg.plus(three.div(2)).div(fga)), twos: intText(fg.minus(three)), pts: intText(pts), pps: fmtFixed(pts.div(fga), 3) };
    },
    formulaDescription: 'eFG% = (FG + 0.5 × 3P) ÷ FGA. Points from field goals = 2 × FG + 3P.',
    formulaLatex: 'eFG\\% = \\dfrac{FG + 0.5\\cdot 3P}{FGA}',
    workedExample:
      '412 made field goals include 118 threes, so the weighted makes are 412 + 59 = 471. Over 905 attempts eFG% = 471 ÷ 905 = 52.04%. The same shots scored 2 × 412 + 118 = 942 points, or 1.041 per attempt.',
    faq: [
      {
        question: 'How is it different from field goal percentage?',
        answer: 'Field goal percentage treats every make alike. The effective version gives a made three one and a half times the credit of a made two.',
      },
      {
        question: 'Why are free throws missing?',
        answer: 'The statistic describes shot selection and shot making from the floor. True shooting percentage includes free throws.',
      },
      {
        question: 'What is a strong eFG%?',
        answer: 'About 50 percent is near the league middle in the modern game, and 57 percent or more marks an elite scorer.',
      },
    ],
    scenarios: varied(
      'effective-field-goal-percentage-calculator',
      14,
      [
        { name: 'fg', lo: 260, hi: 640, step: 1 },
        { name: 'three', lo: 20, hi: 210, step: 1 },
        { name: 'fga', lo: 700, hi: 1500, step: 1 },
      ],
      [],
      (v) => `${v.fg}/${v.fga} incl ${v.three} threes`,
    ),
    introOutputs: ['efg'],
    relatedSlugs: ['true-shooting-percentage-calculator', 'winning-percentage-calculator', 'pythagorean-expectation-calculator'],
    checks: [
      { inputs: {}, expect: { efg: '52.04%', twos: '294', pts: '942', pps: '1.041' } },
      { inputs: { fg: 10, three: 0, fga: 20 }, expect: { efg: '50.00%', twos: '10', pts: '20', pps: '1.000' } },
      { inputs: { fg: 45, three: 20, fga: 90 }, expect: { efg: '61.11%', twos: '25', pts: '110', pps: '1.222' } },
      { inputs: { fg: 5, three: 8, fga: 20 }, expect: { efg: 'Three pointers cannot be more than field goals made' } },
    ],
  },
  {
    slug: 'goals-against-average-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Hockey statistics',
    title: 'Goals Against Average Calculator with Save Percentage',
    h1: 'Goals Against Average Calculator',
    metaDescription: 'Calculate a hockey goaltender goals against average and save percentage from goals allowed, shots faced and minutes played.',
    about:
      'Goals against average puts a goaltender record on a per-game footing: how many goals get past them in 60 minutes of play. Because it depends on how many shots the team in front allows, pair it with save percentage, which looks only at the shots that reached the net. Enter goals allowed, shots against and the minutes the goaltender was on the ice. Empty-net goals against are normally included in the goals count.',
    inputs: [whole('ga', 'Goals against', 48, 0, 400), whole('sa', 'Shots against', 1344, 1, 5000), whole('mins', 'Minutes played', 2460, 1, 5000)],
    outputs: [out('gaa', 'Goals against average', true), out('svp', 'Save percentage'), out('saves', 'Saves'), out('sp60', 'Shots against per 60 minutes')],
    calculate: (i) => {
      const ga = toD(i.ga);
      const sa = toD(i.sa);
      const mins = toD(i.mins);
      if (ga.gt(sa)) return say(['gaa', 'svp', 'saves', 'sp60'], 'Goals against cannot be more than shots against');
      return {
        gaa: fmtFixed(ga.mul(60).div(mins), 2),
        svp: fmtFixed(sa.minus(ga).div(sa), 3),
        saves: intText(sa.minus(ga)),
        sp60: fmtFixed(sa.mul(60).div(mins), 2),
      };
    },
    formulaDescription: 'GAA = goals against × 60 ÷ minutes played. Save percentage = (shots against − goals against) ÷ shots against.',
    formulaLatex: 'GAA = \\dfrac{GA \\times 60}{MIN}',
    workedExample:
      '48 goals in 2,460 minutes give 48 × 60 ÷ 2,460 = 1.17. Of 1,344 shots 1,296 were saved, so the save percentage is 1,296 ÷ 1,344 = 0.964, and the team allowed 1,344 × 60 ÷ 2,460 = 32.78 shots per 60 minutes.',
    faq: [
      {
        question: 'Why use 60 minutes?',
        answer: 'A regulation game is 60 minutes, so the figure reads as goals allowed in a full game regardless of how many minutes the goaltender played.',
      },
      {
        question: 'Which is the better measure, GAA or save percentage?',
        answer: 'Save percentage isolates the goaltender from team defence, while GAA also reflects how many shots the skaters allow. Use both.',
      },
      { question: 'Are shootout goals included?', answer: 'Official statistics leave shootout attempts out of both goals against and shots against.' },
    ],
    scenarios: varied(
      'goals-against-average-calculator',
      14,
      [
        { name: 'ga', lo: 18, hi: 130, step: 1 },
        { name: 'sa', lo: 640, hi: 2100, step: 1 },
        { name: 'mins', lo: 1180, hi: 3900, step: 1 },
      ],
      [],
      (v) => `${v.ga}GA ${v.sa}SA ${v.mins}min`,
    ),
    introOutputs: ['gaa'],
    relatedSlugs: ['earned-run-average-calculator', 'whip-calculator', 'winning-percentage-calculator'],
    checks: [
      { inputs: {}, expect: { gaa: '1.17', svp: '0.964', saves: '1,296', sp60: '32.78' } },
      { inputs: { ga: 0, sa: 30, mins: 60 }, expect: { gaa: '0.00', svp: '1.000', saves: '30', sp60: '30.00' } },
      { inputs: { ga: 3, sa: 29, mins: 65 }, expect: { gaa: '2.77', svp: '0.897', saves: '26', sp60: '26.77' } },
      { inputs: { ga: 5, sa: 4, mins: 60 }, expect: { gaa: 'Goals against cannot be more than shots against' } },
    ],
  },
  {
    slug: 'babip-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Baseball statistics',
    title: 'BABIP Calculator: Batting Average on Balls in Play',
    h1: 'BABIP Calculator',
    metaDescription: 'Calculate BABIP, the batting average on balls in play, from hits, home runs, at bats, strikeouts and sacrifice flies.',
    about:
      'BABIP asks how often a ball that stays in the park falls for a hit. Home runs and strikeouts are removed because the defence cannot influence them, which leaves only the batted balls fielders can reach. A figure far from a hitter long-run level, and from the league norm near 0.300, is often a sign of luck rather than skill, so analysts use it to judge whether a hot or cold streak is likely to last. Enter the season totals.',
    inputs: [
      whole('h', 'Hits', 165, 0, 400),
      whole('hr', 'Home runs', 24, 0, 100),
      whole('ab', 'At bats', 580, 1, 1000),
      whole('k', 'Strikeouts', 130, 0, 500),
      whole('sf', 'Sacrifice flies', 5, 0, 40),
    ],
    outputs: [out('babip', 'BABIP', true), out('bip', 'Balls in play'), out('hbip', 'Hits on balls in play')],
    calculate: (i) => {
      const h = toD(i.h);
      const hr = toD(i.hr);
      const keys = ['babip', 'bip', 'hbip'];
      if (hr.gt(h)) return say(keys, 'Home runs cannot be more than hits');
      if (h.gt(toD(i.ab))) return say(keys, 'Hits cannot be more than at bats');
      const bip = toD(i.ab).minus(toD(i.k)).minus(hr).plus(toD(i.sf));
      if (bip.lte(0)) return say(keys, 'No balls in play: strikeouts and home runs use up every at bat');
      return { babip: fmtFixed(h.minus(hr).div(bip), 3), bip: intText(bip), hbip: intText(h.minus(hr)) };
    },
    formulaDescription: 'BABIP = (H − HR) ÷ (AB − K − HR + SF).',
    formulaLatex: 'BABIP = \\dfrac{H - HR}{AB - K - HR + SF}',
    workedExample: '165 hits less 24 home runs leave 141 hits on balls in play. The denominator is 580 − 130 − 24 + 5 = 431, so BABIP = 141 ÷ 431 = 0.327.',
    faq: [
      {
        question: 'What is a normal BABIP?',
        answer:
          'The league average sits near 0.300. Fast runners and hard hitters can hold a higher figure for years, so compare a player with their own history first.',
      },
      { question: 'Why remove home runs?', answer: 'A home run leaves the field of play, so no fielder had a chance to make a play on it.' },
      {
        question: 'Is a high BABIP always luck?',
        answer: 'No. Line-drive hitters and fast batters sustain high values. A large gap above a hitter career norm is the sign of luck.',
      },
    ],
    scenarios: varied(
      'babip-calculator',
      14,
      [
        { name: 'h', lo: 100, hi: 210, step: 1 },
        { name: 'hr', lo: 4, hi: 48, step: 1 },
        { name: 'ab', lo: 430, hi: 660, step: 1 },
        { name: 'k', lo: 40, hi: 200, step: 1 },
        { name: 'sf', lo: 0, hi: 9, step: 1 },
      ],
      [],
      (v) => `${v.h}H ${v.hr}HR ${v.k}K in ${v.ab}`,
    ),
    introOutputs: ['babip'],
    relatedSlugs: ['batting-average-calculator', 'slugging-percentage-calculator', 'on-base-percentage-calculator'],
    checks: [
      { inputs: {}, expect: { babip: '0.327', bip: '431', hbip: '141' } },
      { inputs: { h: 100, hr: 0, ab: 400, k: 100, sf: 0 }, expect: { babip: '0.333', bip: '300', hbip: '100' } },
      { inputs: { h: 120, hr: 30, ab: 500, k: 90, sf: 10 }, expect: { babip: '0.231', bip: '390', hbip: '90' } },
      { inputs: { h: 20, hr: 25, ab: 100, k: 10, sf: 0 }, expect: { babip: 'Home runs cannot be more than hits' } },
    ],
  },
  {
    slug: 'cricket-run-rate-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Cricket statistics',
    title: 'Cricket Run Rate Calculator: Current and Required Rate',
    h1: 'Cricket Run Rate Calculator',
    metaDescription: 'Work out the current and required run rate in a limited overs cricket innings from runs, overs and balls bowled, and the target.',
    about:
      'Run rate is runs per over, and a chasing side watches two of them: the rate it has scored at so far and the rate it needs from here to reach the target. Enter the runs scored, the overs completed and the balls bowled in the current over (0 to 5), the target and the length of the innings. The page shows the current rate, the runs and balls still available, the required rate and the total the innings is heading for at the current rate.',
    inputs: [
      whole('runs', 'Runs scored', 187, 0, 800),
      whole('overs', 'Completed overs', 31, 0, 50),
      whole('balls', 'Balls in current over (0 to 5)', 2, 0, 5),
      whole('target', 'Runs needed to win', 301, 1, 800),
      whole('total', 'Overs in the innings', 50, 1, 50),
    ],
    outputs: [
      out('crr', 'Current run rate', true),
      out('need', 'Runs still needed'),
      out('rem', 'Balls remaining'),
      out('rrr', 'Required run rate'),
      out('proj', 'Projected total at the current rate'),
    ],
    calculate: (i) => {
      const keys = ['crr', 'need', 'rem', 'rrr', 'proj'];
      const bowled = toD(i.overs).mul(6).plus(toD(i.balls));
      const all = toD(i.total).mul(6);
      if (bowled.gt(all)) return say(keys, 'More balls bowled than the innings allows');
      if (bowled.isZero()) return say(keys, 'Enter at least one ball bowled');
      const runs = toD(i.runs);
      const need = D.max(toD(i.target).minus(runs), ZERO);
      const rem = all.minus(bowled);
      return {
        crr: fmtFixed(runs.mul(6).div(bowled), 2),
        need: intText(need),
        rem: intText(rem),
        rrr: need.isZero() ? '0.00' : rem.isZero() ? 'No balls left' : fmtFixed(need.mul(6).div(rem), 2),
        proj: fmtFixed(runs.mul(all).div(bowled), 1),
      };
    },
    formulaDescription:
      'Current rate = runs × 6 ÷ balls bowled. Required rate = (target − runs) × 6 ÷ balls remaining. Projected total = current rate × overs in the innings.',
    formulaLatex: 'RRR = \\dfrac{(T - R)\\times 6}{B_{left}}',
    workedExample:
      '187 runs after 31 overs and 2 balls (188 balls) is 187 × 6 ÷ 188 = 5.97 an over. To reach 301 the side needs 114 more from 300 − 188 = 112 balls, which is 114 × 6 ÷ 112 = 6.11 an over. At 5.97 the innings would finish on 298.4.',
    faq: [
      {
        question: 'Why count balls instead of decimal overs?',
        answer: 'An over has six balls, so 31.2 overs means 31 overs and 2 balls, not 31.2 tenths. Counting balls avoids that confusion.',
      },
      {
        question: 'What is net run rate?',
        answer: 'It is a tournament tie-breaker: a team own run rate across the competition minus the rate it conceded. This page covers one innings only.',
      },
      {
        question: 'Does the target include the first run?',
        answer: 'Enter the number of runs the chasing side must score to win, which is one more than the first innings total.',
      },
    ],
    scenarios: varied(
      'cricket-run-rate-calculator',
      14,
      [
        { name: 'runs', lo: 22, hi: 290, step: 1 },
        { name: 'overs', lo: 5, hi: 44, step: 1 },
        { name: 'balls', lo: 0, hi: 5, step: 1 },
        { name: 'target', lo: 160, hi: 390, step: 1 },
      ],
      [],
      (v) => `${v.runs} after ${v.overs}.${v.balls} chasing ${v.target}`,
    ),
    introOutputs: ['crr'],
    relatedSlugs: ['winning-percentage-calculator', 'batting-average-calculator', 'earned-run-average-calculator'],
    checks: [
      { inputs: {}, expect: { crr: '5.97', need: '114', rem: '112', rrr: '6.11', proj: '298.4' } },
      { inputs: { runs: 0, overs: 0, balls: 1, target: 100, total: 20 }, expect: { crr: '0.00', need: '100', rem: '119', rrr: '5.04', proj: '0.0' } },
      { inputs: { runs: 120, overs: 20, balls: 0, target: 300, total: 50 }, expect: { crr: '6.00', need: '180', rem: '180', rrr: '6.00', proj: '300.0' } },
      { inputs: { runs: 10, overs: 0, balls: 0 }, expect: { crr: 'Enter at least one ball bowled' } },
    ],
  },
  {
    slug: 'bowling-handicap-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Bowling',
    title: 'Bowling Handicap Calculator: League Average and Handicap Score',
    h1: 'Bowling Handicap Calculator',
    metaDescription:
      'Work out a bowler league average from total pins and games, then the handicap from a basis score and percentage, and a handicapped game score.',
    about:
      'League bowling lets players of different skill compete by giving the weaker bowler extra pins. The average is total pins divided by games, with the fraction dropped. The handicap is a set percentage of the gap between a basis score the league chooses and that average, and it is never below zero. Enter the pins and games, the league basis score and percentage, and a single game to see its handicapped score. Leagues differ, so use the figures from your own league rules.',
    inputs: [
      whole('pins', 'Total pins', 5247, 1, 100000),
      whole('games', 'Games bowled', 27, 1, 1000),
      whole('basis', 'Basis score', 220, 100, 300),
      num('pct', 'Handicap percentage', 90, 1, 100),
      whole('game', 'One game score', 187, 0, 300),
    ],
    outputs: [
      out('avg', 'League average', true),
      out('exact', 'Average before dropping the fraction'),
      out('hdcp', 'Handicap'),
      out('hgame', 'Handicapped game score'),
    ],
    calculate: (i) => {
      const exact = toD(i.pins).div(toD(i.games));
      const avg = exact.floor();
      const hdcp = D.max(toD(i.basis).minus(avg).mul(toD(i.pct)).div(100), ZERO).floor();
      return { avg: intText(avg), exact: fmtFixed(exact, 2), hdcp: intText(hdcp), hgame: intText(toD(i.game).plus(hdcp)) };
    },
    formulaDescription: 'Average = ⌊pins ÷ games⌋. Handicap = ⌊(basis − average) × percentage⌋, not below zero. Handicapped score = game score + handicap.',
    formulaLatex: 'H = \\left\\lfloor (B - \\bar{x})\\,p \\right\\rfloor',
    workedExample:
      '5,247 pins in 27 games is 194.33, so the average is 194. Against a basis of 220 at 90 percent the handicap is (220 − 194) × 0.9 = 23.4, which drops to 23. A scratch 187 becomes 187 + 23 = 210.',
    faq: [
      {
        question: 'What is a basis score?',
        answer: 'It is a figure set by the league, often 200 to 230, that sets the level a bowler with no handicap would be measured against.',
      },
      {
        question: 'Why is the handicap never negative?',
        answer: 'In most leagues a bowler above the basis simply gets no handicap rather than giving pins away.',
      },
      { question: 'Are fractions rounded?', answer: 'Many leagues drop the fraction, as here, but some round. Follow your league rules.' },
    ],
    scenarios: varied(
      'bowling-handicap-calculator',
      14,
      [
        { name: 'pins', lo: 1800, hi: 9200, step: 1 },
        { name: 'games', lo: 9, hi: 45, step: 1 },
        { name: 'basis', lo: 200, hi: 240, step: 5 },
        { name: 'pct', lo: 60, hi: 100, step: 5 },
        { name: 'game', lo: 110, hi: 260, step: 1 },
      ],
      [],
      (v) => `${v.pins} pins/${v.games}g basis ${v.basis}@${v.pct}%`,
    ),
    introOutputs: ['hdcp'],
    relatedSlugs: ['winning-percentage-calculator', 'batting-average-calculator', 'golf-handicap-differential-calculator'],
    checks: [
      { inputs: {}, expect: { avg: '194', exact: '194.33', hdcp: '23', hgame: '210' } },
      { inputs: { pins: 3680, games: 20, basis: 210, pct: 100, game: 160 }, expect: { avg: '184', exact: '184.00', hdcp: '26', hgame: '186' } },
      { inputs: { pins: 4421, games: 21, basis: 230, pct: 80, game: 205 }, expect: { avg: '210', exact: '210.52', hdcp: '16', hgame: '221' } },
      { inputs: { pins: 7050, games: 30, basis: 220, pct: 90, game: 215 }, expect: { avg: '235', exact: '235.00', hdcp: '0', hgame: '215' } },
    ],
  },

  // ---------------------------------------------------------------- construction
  {
    slug: 'beam-deflection-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Structural',
    title: 'Beam Deflection Calculator: Simply Supported, Uniform Load',
    h1: 'Beam Deflection Calculator',
    metaDescription: 'Find the maximum deflection, bending moment and support reaction of a simply supported beam under a uniform load, checked against L/360.',
    about:
      'A floor beam can be strong enough not to break and still sag enough to crack plaster or feel bouncy, so designers check deflection as well as strength. For a beam resting on two supports and carrying an evenly spread load, the largest deflection sits at mid-span and follows a closed formula. Enter the load per metre, the span, the stiffness of the material (Young modulus) and the second moment of area of the section. The result is compared with the common serviceability limit of span over 360. This is a first check, not a structural design.',
    inputs: [
      num('w', 'Uniform load (kN/m)', 5, 0.01, 500),
      num('L', 'Span (m)', 4, 0.1, 30),
      num('E', 'Young modulus (GPa)', 200, 0.1, 500),
      num('I', 'Second moment of area (cm4)', 8000, 1, 10000000),
    ],
    outputs: [
      out('defl', 'Maximum deflection (mm)', true),
      out('ratio', 'Span to deflection'),
      out('verdict', 'Against the L/360 limit'),
      out('moment', 'Maximum moment (kN·m)'),
      out('react', 'Reaction at each support (kN)'),
    ],
    calculate: (i) => {
      const w = toD(i.w);
      const L = toD(i.L);
      const wN = w.mul(1000);
      const EPa = toD(i.E).mul('1e9');
      const Im = toD(i.I).mul('1e-8');
      const dMm = D(5).mul(wN).mul(L.pow(4)).div(D(384).mul(EPa).mul(Im)).mul(1000);
      const limit = L.mul(1000).div(360);
      return {
        defl: fmtFixed(dMm, 2),
        ratio: `L / ${fmtNumber(L.mul(1000).div(dMm), 0)}`,
        verdict: dMm.lte(limit) ? `Within L/360 (${fmtFixed(limit, 2)} mm)` : `Over L/360 (${fmtFixed(limit, 2)} mm)`,
        moment: fmtFixed(w.mul(L).mul(L).div(8), 2),
        react: fmtFixed(w.mul(L).div(2), 2),
      };
    },
    formulaDescription: 'Maximum deflection δ = 5 w L⁴ ÷ (384 E I) at mid-span. Maximum moment = w L² ÷ 8. Each reaction = w L ÷ 2.',
    formulaLatex: '\\delta = \\dfrac{5\\,w\\,L^{4}}{384\\,E\\,I}',
    workedExample:
      '5 kN/m over 4 m on a steel section with E = 200 GPa and I = 8,000 cm4 gives δ = 5 × 5,000 × 256 ÷ (384 × 200×10⁹ × 8×10⁻⁵) = 1.04 mm, which is L / 3,840 and well inside the 11.11 mm limit of L/360. The moment is 5 × 16 ÷ 8 = 10 kN·m and each reaction is 10 kN.',
    faq: [
      {
        question: 'Does the load include the weight of the beam?',
        answer: 'It should. Add the self-weight of the beam to the dead and live load per metre before entering it.',
      },
      {
        question: 'Why L/360?',
        answer:
          'It is a common limit for floors that carry plaster or finishes. Roofs, cantilevers and other uses have their own limits in the governing code.',
      },
      {
        question: 'Is this enough to size a beam?',
        answer: 'No. It checks deflection for one load case. Strength, shear, bearing and load combinations need a qualified engineer.',
      },
    ],
    scenarios: varied(
      'beam-deflection-calculator',
      14,
      [
        { name: 'w', lo: 1.5, hi: 24, step: 0.5 },
        { name: 'L', lo: 2, hi: 8, step: 0.25 },
        { name: 'E', lo: 9, hi: 210, step: 1 },
        { name: 'I', lo: 900, hi: 64000, step: 100 },
      ],
      [],
      (v) => `${v.w}kN/m ${v.L}m E${v.E} I${v.I}`,
    ),
    introOutputs: ['defl'],
    relatedSlugs: ['rafter-length-calculator', 'wall-r-value-calculator', 'concrete-calculator'],
    checks: [
      { inputs: {}, expect: { defl: '1.04', ratio: 'L / 3,840', verdict: 'Within L/360 (11.11 mm)', moment: '10.00', react: '10.00' } },
      {
        inputs: { w: 12, L: 3, E: 10, I: 20000 },
        expect: { defl: '6.33', ratio: 'L / 474', verdict: 'Within L/360 (8.33 mm)', moment: '13.50', react: '18.00' },
      },
      {
        inputs: { w: 2.5, L: 6, E: 70, I: 3500 },
        expect: { defl: '17.22', ratio: 'L / 348', verdict: 'Over L/360 (16.67 mm)', moment: '11.25', react: '7.50' },
      },
    ],
  },
  {
    slug: 'air-changes-per-hour-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Ventilation',
    title: 'Air Changes per Hour Calculator for Room Ventilation',
    h1: 'Air Changes per Hour Calculator',
    metaDescription: 'Calculate air changes per hour from a ventilation airflow and room volume, with the minutes needed to replace the air once.',
    about:
      'Air changes per hour, usually written ACH, says how many times the air in a room is replaced in one hour by fresh or filtered air. It is the standard way to compare an extractor fan, a heat recovery unit or an air cleaner against the size of the room it serves. Enter the airflow in litres per second and the volume of the room in cubic metres. The page converts the airflow to cubic metres per hour and divides by the room volume.',
    inputs: [num('flow', 'Airflow (L/s)', 52, 0.1, 5000), num('vol', 'Room volume (m3)', 118, 1, 100000)],
    outputs: [out('ach', 'Air changes per hour', true), out('mins', 'Minutes to replace the air once'), out('m3h', 'Airflow (m3/h)')],
    calculate: (i) => {
      const m3h = toD(i.flow).mul('3.6');
      const ach = m3h.div(toD(i.vol));
      return { ach: fmtFixed(ach, 2), mins: fmtFixed(D(60).div(ach), 2), m3h: fmtFixed(m3h, 1) };
    },
    formulaDescription: 'ACH = airflow in m3/h ÷ room volume in m3, where m3/h = L/s × 3.6.',
    formulaLatex: 'ACH = \\dfrac{3.6\\,Q_{L/s}}{V}',
    workedExample:
      '52 L/s is 52 × 3.6 = 187.2 m3/h. In a room of 118 m3 that is 187.2 ÷ 118 = 1.59 air changes per hour, so the air is replaced once every 60 ÷ 1.59 = 37.82 minutes.',
    faq: [
      {
        question: 'How many air changes does a room need?',
        answer: 'It depends on use and on the governing standard, from about 0.5 an hour for a living room to ten or more for a commercial kitchen.',
      },
      {
        question: 'Does a complete change clear every pollutant?',
        answer: 'No. Mixing is never perfect, so after one nominal change about two thirds of the original air has been replaced, not all of it.',
      },
      { question: 'How do I find airflow from ACH?', answer: 'Multiply the target ACH by the room volume and divide by 3.6 to get litres per second.' },
    ],
    scenarios: varied(
      'air-changes-per-hour-calculator',
      14,
      [
        { name: 'flow', lo: 6, hi: 260, step: 0.5 },
        { name: 'vol', lo: 22, hi: 640, step: 1 },
      ],
      [],
      (v) => `${v.flow} L/s into ${v.vol} m3`,
    ),
    introOutputs: ['ach'],
    relatedSlugs: ['wall-r-value-calculator', 'concrete-calculator', 'paint-calculator'],
    checks: [
      { inputs: {}, expect: { ach: '1.59', mins: '37.82', m3h: '187.2' } },
      { inputs: { flow: 120, vol: 45 }, expect: { ach: '9.60', mins: '6.25', m3h: '432.0' } },
      { inputs: { flow: 8.5, vol: 60 }, expect: { ach: '0.51', mins: '117.65', m3h: '30.6' } },
    ],
  },
  {
    slug: 'ramp-slope-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Access',
    title: 'Ramp Slope Calculator: Ratio, Grade and Angle',
    h1: 'Ramp Slope Calculator',
    metaDescription: 'Turn a ramp rise and run into a slope ratio, percent grade, angle in degrees and sloped surface length.',
    about:
      'A ramp is described by how far it climbs for each unit it runs forward. The same slope can be written as a ratio such as 1:12, a percent grade or an angle, and building rules, product sheets and tape measures each use a different one. Enter the vertical rise and the horizontal run in the same unit. The page gives all three forms of the slope and the length of the sloped surface, which is what a board or a handrail has to cover.',
    inputs: [num('rise', 'Rise (cm)', 45, 0.1, 10000), num('run', 'Run (cm)', 540, 0.1, 100000)],
    outputs: [out('ratio', 'Slope ratio', true), out('grade', 'Grade'), out('angle', 'Angle (degrees)'), out('len', 'Sloped length (cm)')],
    calculate: (i) => {
      const rise = toD(i.rise);
      const run = toD(i.run);
      return {
        ratio: `1 : ${fmtNumber(run.div(rise), 2)}`,
        grade: pct(rise.div(run)),
        angle: fmtFixed(D.atan(rise.div(run)).mul(180).div(PI), 2),
        len: fmtFixed(rise.mul(rise).plus(run.mul(run)).sqrt(), 2),
      };
    },
    formulaDescription: 'Ratio = 1 : run ÷ rise. Grade = rise ÷ run × 100. Angle = arctan(rise ÷ run). Sloped length = √(rise² + run²).',
    formulaLatex: '\\theta = \\arctan\\!\\left(\\dfrac{rise}{run}\\right)',
    workedExample:
      'A rise of 45 cm over a run of 540 cm is a ratio of 1 : 12, a grade of 45 ÷ 540 = 8.33% and an angle of arctan(0.0833) = 4.76 degrees. The sloped surface is √(45² + 540²) = 541.87 cm long.',
    faq: [
      {
        question: 'What slope is allowed for a wheelchair ramp?',
        answer:
          'Many accessibility standards set a maximum of 1:12, which is a grade of 8.33 percent, but the figure differs by country and use. Check the local rule.',
      },
      {
        question: 'Is the run the same as the sloped length?',
        answer: 'No. The run is the horizontal distance and the sloped length is the longer hypotenuse. At gentle slopes they differ by only a few percent.',
      },
      { question: 'How do I convert a grade to degrees?', answer: 'Take the arctangent of the grade divided by 100. A 10 percent grade is 5.71 degrees.' },
    ],
    scenarios: varied(
      'ramp-slope-calculator',
      14,
      [
        { name: 'rise', lo: 8, hi: 110, step: 0.5 },
        { name: 'run', lo: 90, hi: 1500, step: 0.5 },
      ],
      [],
      (v) => `${v.rise} up over ${v.run}`,
    ),
    introOutputs: ['ratio'],
    relatedSlugs: ['roof-pitch-calculator', 'stair-rise-and-run-calculator', 'rafter-length-calculator'],
    checks: [
      { inputs: {}, expect: { ratio: '1 : 12', grade: '8.33%', angle: '4.76', len: '541.87' } },
      { inputs: { rise: 30, run: 300 }, expect: { ratio: '1 : 10', grade: '10.00%', angle: '5.71', len: '301.50' } },
      { inputs: { rise: 76, run: 911 }, expect: { ratio: '1 : 11.99', grade: '8.34%', angle: '4.77', len: '914.16' } },
    ],
  },
  {
    slug: 'rebar-weight-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Reinforcement',
    title: 'Rebar Weight Calculator by Bar Diameter and Length',
    h1: 'Rebar Weight Calculator',
    metaDescription: 'Calculate the weight of reinforcing bar from its diameter, length and number of bars, with the weight per metre and cross-section area.',
    about:
      'Rebar is sold, hauled and priced by weight, so a take-off from the drawings needs a weight for each bar size. A round bar of steel weighs its cross-section area times its length times the density of steel, which for reinforcing steel is taken as 7,850 kg per cubic metre. Enter the nominal diameter in millimetres, the length of one bar and how many bars you need. The page returns the weight per metre, the total in kilograms and pounds, and the cross-section area.',
    inputs: [
      num('d', 'Bar diameter (mm)', 16, 4, 80),
      num('len', 'Length of one bar (m)', 12, 0.1, 30),
      whole('n', 'Number of bars', 25, 1, 100000),
      num('rho', 'Steel density (kg/m3)', 7850, 7000, 8500),
    ],
    outputs: [
      out('kgm', 'Weight per metre (kg/m)', true),
      out('total', 'Total weight (kg)'),
      out('lb', 'Total weight (lb)'),
      out('area', 'Cross-section area (mm2)'),
    ],
    calculate: (i) => {
      const d = toD(i.d);
      const area = PI.div(4).mul(d).mul(d);
      const kgm = area.mul(toD(i.rho)).div('1e6');
      const total = kgm.mul(toD(i.len)).mul(toD(i.n));
      return { kgm: fmtFixed(kgm, 3), total: fmtFixed(total, 2), lb: fmtFixed(total.mul('2.2046226218'), 1), area: fmtFixed(area, 2) };
    },
    formulaDescription: 'Weight per metre = π ÷ 4 × d² × density, with d in metres. Total = weight per metre × length × number of bars.',
    formulaLatex: 'w = \\dfrac{\\pi}{4}\\,d^{2}\\,\\rho',
    workedExample:
      'A 16 mm bar has a cross-section of π ÷ 4 × 16² = 201.06 mm2. At 7,850 kg/m3 that is 1.578 kg per metre. Twenty-five bars of 12 m weigh 1.578 × 12 × 25 = 473.50 kg, or 1,043.9 lb.',
    faq: [
      {
        question: 'Is there a shortcut formula?',
        answer: 'Yes. Weight per metre is about d² ÷ 162 kg for a diameter d in millimetres, which is the same calculation with the density folded in.',
      },
      {
        question: 'Does the real bar weigh exactly this?',
        answer: 'Real bars have ribs and rolling tolerances, so the delivered weight can differ by a few percent. Nominal weight is used for estimating.',
      },
      {
        question: 'Should I add wastage and laps?',
        answer: 'Yes. Add the lap lengths and cutting waste to the bar length before entering it, because they are bought too.',
      },
    ],
    scenarios: varied(
      'rebar-weight-calculator',
      14,
      [
        { name: 'd', lo: 6, hi: 40, step: 1 },
        { name: 'len', lo: 3, hi: 18, step: 0.5 },
        { name: 'n', lo: 4, hi: 640, step: 1 },
      ],
      [],
      (v) => `${v.n} x ${v.d} mm x ${v.len} m`,
    ),
    introOutputs: ['total'],
    relatedSlugs: ['concrete-calculator', 'concrete-block-calculator', 'board-foot-calculator'],
    checks: [
      { inputs: {}, expect: { kgm: '1.578', total: '473.50', lb: '1,043.9', area: '201.06' } },
      { inputs: { d: 10, len: 6, n: 40 }, expect: { kgm: '0.617', total: '147.97', lb: '326.2', area: '78.54' } },
      { inputs: { d: 32, len: 9, n: 8 }, expect: { kgm: '6.313', total: '454.56', lb: '1,002.1', area: '804.25' } },
    ],
  },
  {
    slug: 'drain-pipe-fall-calculator',
    category: 'construction',
    tier: 3,
    subCluster: 'Drainage',
    title: 'Drain Pipe Fall Calculator: Gradient and Invert Level',
    h1: 'Drain Pipe Fall Calculator',
    metaDescription: 'Find the total fall of a drain run from its length and gradient, with the percent grade and the invert level at the lower end.',
    about:
      'A gravity drain only works if it falls steadily towards the outlet. Drain gradients are written as 1 in N, meaning one unit of fall for every N units of length, so a 1 in 60 drain drops 1 metre over 60 metres. Enter the length of the run, the gradient as N and the level of the pipe at the upper end. The page gives the total fall in millimetres, the same gradient as a percent and the level at the lower end, which you can set out with a level.',
    inputs: [
      num('len', 'Length of run (m)', 18, 0.5, 2000),
      num('n', 'Gradient 1 in', 60, 5, 1000),
      num('start', 'Invert level at the top (m)', 12.45, -1000, 10000),
    ],
    outputs: [out('fall', 'Total fall (mm)', true), out('grade', 'Gradient as a percent'), out('end', 'Invert level at the bottom (m)')],
    calculate: (i) => {
      const fall = toD(i.len).div(toD(i.n));
      return { fall: fmtNumber(fall.mul(1000), 0), grade: pct(D(1).div(toD(i.n))), end: fmtFixed(toD(i.start).minus(fall), 3) };
    },
    formulaDescription: 'Fall = length ÷ N for a gradient of 1 in N. Percent = 100 ÷ N. Bottom level = top level − fall.',
    formulaLatex: 'fall = \\dfrac{L}{N}',
    workedExample:
      'An 18 m run laid at 1 in 60 falls 18 ÷ 60 = 0.300 m, which is 300 mm. The gradient is 100 ÷ 60 = 1.67 percent, so a top invert at 12.450 m reaches 12.150 m at the lower end.',
    faq: [
      {
        question: 'What gradient should a drain have?',
        answer:
          'It depends on pipe size and the governing rule. A common range for small domestic drains is 1 in 40 to 1 in 80, but follow the code that applies to you.',
      },
      {
        question: 'Can a drain be too steep?',
        answer: 'Yes, in the sense that water can run ahead of solids. Very steep runs are normally broken with a backdrop or a drop manhole.',
      },
      { question: 'What is an invert level?', answer: 'It is the level of the lowest point on the inside of the pipe, which is the surface the flow runs on.' },
    ],
    scenarios: varied(
      'drain-pipe-fall-calculator',
      14,
      [
        { name: 'len', lo: 6, hi: 95, step: 0.5 },
        { name: 'n', lo: 38, hi: 130, step: 1 },
        { name: 'start', lo: 1, hi: 60, step: 0.05 },
      ],
      [],
      (v) => `${v.len} m at 1:${v.n} from ${v.start}`,
    ),
    introOutputs: ['fall'],
    relatedSlugs: ['roof-pitch-calculator', 'concrete-calculator', 'gravel-calculator'],
    checks: [
      { inputs: {}, expect: { fall: '300', grade: '1.67%', end: '12.150' } },
      { inputs: { len: 25, n: 80, start: 3.1 }, expect: { fall: '313', grade: '1.25%', end: '2.788' } },
      { inputs: { len: 40, n: 100, start: 0.5 }, expect: { fall: '400', grade: '1.00%', end: '0.100' } },
    ],
  },

  // ---------------------------------------------------------------- other
  {
    slug: 'raid-capacity-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Storage',
    title: 'RAID Capacity Calculator: Usable Space for RAID 0, 1, 5, 6 and 10',
    h1: 'RAID Capacity Calculator',
    metaDescription: 'Calculate usable storage, efficiency and fault tolerance for a RAID 0, 1, 5, 6 or 10 array from the drive count and drive size.',
    about:
      'A RAID array trades raw disk space for protection or speed, so the usable capacity is always at most the sum of the drives. RAID 0 stripes with no protection, RAID 1 mirrors, RAID 5 gives up one drive to parity, RAID 6 gives up two and RAID 10 mirrors pairs and stripes across them. Pick the level, enter the number of identical drives and the size of each, and the page returns the usable space, the raw space and the share you keep. Real arrays also lose a little to formatting and metadata.',
    inputs: [
      sel('level', 'RAID level', '5', [
        ['0', 'RAID 0'],
        ['1', 'RAID 1'],
        ['5', 'RAID 5'],
        ['6', 'RAID 6'],
        ['10', 'RAID 10'],
      ]),
      whole('n', 'Number of drives', 6, 2, 64),
      num('size', 'Size of each drive (TB)', 8, 0.1, 100),
    ],
    outputs: [out('usable', 'Usable capacity (TB)', true), out('raw', 'Raw capacity (TB)'), out('eff', 'Share kept'), out('tol', 'Drive failures survived')],
    calculate: (i) => {
      const keys = ['usable', 'raw', 'eff', 'tol'];
      const level = String(i.level);
      const n = Number(i.n);
      const s = toD(i.size);
      const min = level === '0' || level === '1' ? 2 : level === '5' ? 3 : 4;
      if (n < min) return say(keys, `RAID ${level} needs at least ${min} drives`);
      if (level === '10' && n % 2 !== 0) return say(keys, 'RAID 10 needs an even number of drives');
      const drives = D(n);
      const usable =
        level === '0'
          ? drives.mul(s)
          : level === '1'
            ? s
            : level === '5'
              ? drives.minus(1).mul(s)
              : level === '6'
                ? drives.minus(2).mul(s)
                : drives.div(2).mul(s);
      const tol =
        level === '0' ? 'None' : level === '1' ? `Up to ${n - 1} drives` : level === '5' ? '1 drive' : level === '6' ? '2 drives' : '1 per mirrored pair';
      return { usable: fmtNumber(usable, 2), raw: fmtNumber(drives.mul(s), 2), eff: pct(usable.div(drives.mul(s))), tol };
    },
    formulaDescription: 'RAID 0: n × s. RAID 1: s. RAID 5: (n − 1) × s. RAID 6: (n − 2) × s. RAID 10: n ÷ 2 × s, with n drives of size s.',
    formulaLatex: 'C_{RAID5} = (n - 1)\\,s',
    workedExample:
      'Six 8 TB drives hold 48 TB raw. In RAID 5 one drive of space goes to parity, so usable capacity is 5 × 8 = 40 TB, a share of 83.33 percent, and the array survives one failed drive.',
    faq: [
      {
        question: 'Is RAID a backup?',
        answer:
          'No. It keeps a system running through a drive failure, but deleted files, corruption and fire hit every drive at once. Keep a separate backup.',
      },
      {
        question: 'Why is my usable space lower than shown?',
        answer:
          'Manufacturers count a terabyte as 10^12 bytes while operating systems often report in 2^40, and the file system and the array keep some space for metadata.',
      },
      {
        question: 'What happens with mixed drive sizes?',
        answer: 'Most arrays treat every drive as the size of the smallest one, so enter the smallest size.',
      },
    ],
    scenarios: varied(
      'raid-capacity-calculator',
      14,
      [
        { name: 'n', lo: 6, hi: 24, step: 2 },
        { name: 'size', lo: 2, hi: 28, step: 0.5 },
      ],
      [{ name: 'level', options: ['5', '6', '10', '0'] }],
      (v) => `${v.n} x ${v.size} TB R${v.level}`,
    ),
    introOutputs: ['usable'],
    relatedSlugs: ['download-time-calculator', 'video-file-size-calculator', 'password-entropy-calculator'],
    checks: [
      { inputs: {}, expect: { usable: '40', raw: '48', eff: '83.33%', tol: '1 drive' } },
      { inputs: { level: '6', n: 8, size: 4 }, expect: { usable: '24', raw: '32', eff: '75.00%', tol: '2 drives' } },
      { inputs: { level: '10', n: 4, size: 10 }, expect: { usable: '20', raw: '40', eff: '50.00%', tol: '1 per mirrored pair' } },
      { inputs: { level: '1', n: 2, size: 6 }, expect: { usable: '6', raw: '12', eff: '50.00%', tol: 'Up to 1 drives' } },
      { inputs: { level: '5', n: 2, size: 6 }, expect: { usable: 'RAID 5 needs at least 3 drives' } },
    ],
  },
  {
    slug: 'uptime-downtime-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Operations',
    title: 'Uptime and Downtime Calculator: What 99.9 Percent Availability Allows',
    h1: 'Uptime and Downtime Calculator',
    metaDescription: 'Convert an availability percentage such as 99.9 or 99.99 into the downtime allowed per year, month, week and day.',
    about:
      'A service level agreement states availability as a percentage, and the difference between 99.9 and 99.99 is the difference between most of a working day and under an hour of downtime in a year. Enter the availability and the page converts the unavailable share into time. A year is taken as 365 days, a month as 30 days and a week as 7 days. Planned maintenance windows are counted as downtime unless your agreement excludes them.',
    inputs: [num('avail', 'Availability (%)', 99.95, 90, 100)],
    outputs: [out('year', 'Allowed downtime per year', true), out('month', 'Per 30-day month'), out('week', 'Per week'), out('day', 'Per day')],
    calculate: (i) => {
      const down = D(1).minus(toD(i.avail).div(100));
      return { year: dur(down.mul(31536000)), month: dur(down.mul(2592000)), week: dur(down.mul(604800)), day: dur(down.mul(86400)) };
    },
    formulaDescription: 'Downtime = (1 − availability ÷ 100) × the length of the period. A year is 365 days, a month 30 days.',
    formulaLatex: 'T_{down} = \\left(1 - \\dfrac{A}{100}\\right) T_{period}',
    workedExample:
      'An availability of 99.95 percent leaves 0.05 percent for downtime. Over 365 days that is 0.0005 × 31,536,000 s = 15,768 s, or 4 h 22 min a year; over a 30-day month it is 21 min 36 s.',
    faq: [
      {
        question: 'What is "five nines"?',
        answer: 'It means 99.999 percent availability, which allows roughly 5 minutes and 15 seconds of downtime in a year.',
      },
      {
        question: 'Is availability the same as uptime?',
        answer:
          'In practice yes. Both are the share of time a service works, although a contract defines what counts as working and which outages are excluded.',
      },
      {
        question: 'How do I combine two services?',
        answer: 'Services needed together multiply their availabilities, so two services at 99.9 percent give about 99.8 percent together.',
      },
    ],
    scenarios: varied('uptime-downtime-calculator', 14, [{ name: 'avail', lo: 98.5, hi: 99.99, step: 0.01 }], [], (v) => `${v.avail}% availability`),
    introOutputs: ['year'],
    relatedSlugs: ['download-time-calculator', 'raid-capacity-calculator', 'meeting-cost-calculator'],
    checks: [
      { inputs: {}, expect: { year: '4 h 22 min', month: '21 min 36 s', week: '5 min 2 s', day: '0 min 43 s' } },
      { inputs: { avail: 99.9 }, expect: { year: '8 h 45 min', month: '43 min 12 s', week: '10 min 5 s', day: '1 min 26 s' } },
      { inputs: { avail: 99.999 }, expect: { year: '5 min 15 s', month: '0 min 26 s', week: '0 min 6 s', day: '0 min 1 s' } },
      { inputs: { avail: 100 }, expect: { year: '0 min 0 s', month: '0 min 0 s', week: '0 min 0 s', day: '0 min 0 s' } },
    ],
  },
  {
    slug: 'flesch-reading-ease-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Writing',
    title: 'Flesch Reading Ease Calculator with Grade Level',
    h1: 'Flesch Reading Ease Calculator',
    metaDescription: 'Calculate the Flesch Reading Ease score and the Flesch-Kincaid grade level from word, sentence and syllable counts.',
    about:
      'The Flesch Reading Ease score rates how easy a text is to read from just two ratios: words per sentence and syllables per word. Short sentences and short words score high; long sentences full of long words score low. Count the words, sentences and syllables in a passage with any word processor, and enter them here. The page returns the 0 to 100 score with its plain-language band, and the Flesch-Kincaid grade level, which expresses the same ratios as a United States school grade.',
    inputs: [whole('words', 'Words', 240, 1, 100000), whole('sentences', 'Sentences', 14, 1, 20000), whole('syll', 'Syllables', 355, 1, 300000)],
    outputs: [out('fre', 'Reading ease score', true), out('band', 'Reading band'), out('fk', 'Flesch-Kincaid grade level'), out('asl', 'Words per sentence')],
    calculate: (i) => {
      const keys = ['fre', 'band', 'fk', 'asl'];
      const w = toD(i.words);
      const s = toD(i.sentences);
      const y = toD(i.syll);
      if (s.gt(w)) return say(keys, 'Sentences cannot be more than words');
      if (y.lt(w)) return say(keys, 'Syllables cannot be fewer than words');
      const asl = w.div(s);
      const asw = y.div(w);
      const fre = D('206.835').minus(D('1.015').mul(asl)).minus(D('84.6').mul(asw));
      const fk = D('0.39').mul(asl).plus(D('11.8').mul(asw)).minus('15.59');
      const band = fre.gte(90)
        ? 'Very easy (about grade 5)'
        : fre.gte(80)
          ? 'Easy (about grade 6)'
          : fre.gte(70)
            ? 'Fairly easy (about grade 7)'
            : fre.gte(60)
              ? 'Plain English (grades 8 to 9)'
              : fre.gte(50)
                ? 'Fairly difficult (grades 10 to 12)'
                : fre.gte(30)
                  ? 'Difficult (college level)'
                  : 'Very difficult (graduate level)';
      return { fre: fmtFixed(fre, 1), band, fk: fmtFixed(fk, 2), asl: fmtFixed(asl, 2) };
    },
    formulaDescription:
      'Reading ease = 206.835 − 1.015 × (words ÷ sentences) − 84.6 × (syllables ÷ words). Grade = 0.39 × (words ÷ sentences) + 11.8 × (syllables ÷ words) − 15.59.',
    formulaLatex: 'RE = 206.835 - 1.015\\,\\dfrac{W}{S} - 84.6\\,\\dfrac{Y}{W}',
    workedExample:
      '240 words in 14 sentences is 17.14 words per sentence, and 355 syllables is 1.479 per word. The score is 206.835 − 17.4 − 125.14 = 64.3, which is plain English. The grade level is 6.69 + 17.45 − 15.59 = 8.55.',
    faq: [
      { question: 'What is a good score?', answer: 'Between 60 and 70 suits a general audience. Web copy aimed at everyone usually targets 60 or more.' },
      {
        question: 'Can the score go below zero?',
        answer: 'Yes. A single very long sentence of long words can score below 0, which is why the scale is only a guide.',
      },
      {
        question: 'Does it work for other languages?',
        answer: 'The constants were fitted to English. Other languages have their own versions of the formula.',
      },
    ],
    scenarios: mixed(
      'flesch-reading-ease-calculator',
      14,
      (r) => {
        const words = Math.round(r(90, 460));
        return { words, sentences: Math.round(r(5, 34)), syll: Math.round(words * r(1.2, 1.8)) };
      },
      (v) => `${v.words}w ${v.sentences}s ${v.syll}y`,
    ),
    introOutputs: ['fre'],
    relatedSlugs: ['reading-time-calculator', 'speaking-time-calculator', 'password-entropy-calculator'],
    checks: [
      { inputs: {}, expect: { fre: '64.3', band: 'Plain English (grades 8 to 9)', fk: '8.55', asl: '17.14' } },
      { inputs: { words: 100, sentences: 5, syll: 160 }, expect: { fre: '51.2', band: 'Fairly difficult (grades 10 to 12)', fk: '11.09', asl: '20.00' } },
      { inputs: { words: 180, sentences: 18, syll: 230 }, expect: { fre: '88.6', band: 'Easy (about grade 6)', fk: '3.39', asl: '10.00' } },
      { inputs: { words: 100, sentences: 5, syll: 90 }, expect: { fre: 'Syllables cannot be fewer than words' } },
    ],
  },
  {
    slug: 'ipv4-subnet-size-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Networking',
    title: 'IPv4 Subnet Size Calculator: Hosts, Mask and Subnet Count',
    h1: 'IPv4 Subnet Size Calculator',
    metaDescription:
      'Turn an IPv4 prefix length into the subnet mask, wildcard mask, number of addresses and usable hosts, plus how many fit in a larger block.',
    about:
      'An IPv4 address has 32 bits, and a prefix length such as /26 says how many of them name the network, leaving the rest for hosts. Each extra prefix bit halves the block. Enter the prefix length you plan to use and, optionally, the size of the larger block you are splitting. The page returns the dotted subnet mask, the wildcard mask used in access lists, the total addresses, the usable host addresses (the first is the network address and the last the broadcast) and how many subnets of this size fit in the parent block.',
    inputs: [whole('prefix', 'Subnet prefix length (/n)', 26, 1, 32), whole('parent', 'Parent block prefix length (/n)', 16, 0, 32)],
    outputs: [
      out('mask', 'Subnet mask', true),
      out('wild', 'Wildcard mask'),
      out('addr', 'Total addresses'),
      out('hosts', 'Usable host addresses'),
      out('count', 'Subnets inside the parent block'),
    ],
    calculate: (i) => {
      const keys = ['mask', 'wild', 'addr', 'hosts', 'count'];
      const p = Number(i.prefix);
      const par = Number(i.parent);
      if (par > p) return say(keys, 'The parent block must be larger than the subnet (a smaller prefix number)');
      const full = 0xffffffffn;
      const m = (full << BigInt(32 - p)) & full;
      const octets = (v: bigint) => [24n, 16n, 8n, 0n].map((s) => String((v >> s) & 255n)).join('.');
      const addr = 1n << BigInt(32 - p);
      const hosts = p <= 30 ? addr - 2n : p === 31 ? 2n : 1n;
      return {
        mask: octets(m),
        wild: octets(full ^ m),
        addr: fmtNumber(D(addr.toString()), 0),
        hosts: fmtNumber(D(hosts.toString()), 0),
        count: fmtNumber(D((1n << BigInt(p - par)).toString()), 0),
      };
    },
    formulaDescription: 'Addresses = 2^(32 − prefix). Usable hosts = addresses − 2 for prefixes up to /30. Subnets in the parent = 2^(prefix − parent prefix).',
    formulaLatex: 'N_{addr} = 2^{32-p}',
    workedExample:
      'A /26 leaves 6 host bits, so it holds 2^6 = 64 addresses and 62 usable hosts, with mask 255.255.255.192 and wildcard 0.0.0.63. Inside a /16 there are 2^(26 − 16) = 1,024 such subnets.',
    faq: [
      {
        question: 'Why subtract two?',
        answer:
          'The first address names the network and the last is the broadcast address, so neither can be given to a host. A /31 point-to-point link and a /32 host route are special cases.',
      },
      { question: 'Does this work for IPv6?', answer: 'No. IPv6 uses 128-bit addresses and a standard /64 subnet holds 2^64 addresses.' },
      {
        question: 'What is the wildcard mask?',
        answer: 'It is the subnet mask with every bit flipped. Access lists on some routers use it to say which address bits may vary.',
      },
    ],
    scenarios: mixed(
      'ipv4-subnet-size-calculator',
      14,
      (r) => {
        const prefix = Math.round(r(18, 30));
        return { prefix, parent: prefix - Math.round(r(2, 10)) };
      },
      (v) => `/${v.prefix} in /${v.parent}`,
    ),
    introOutputs: ['hosts'],
    relatedSlugs: ['download-time-calculator', 'password-entropy-calculator', 'pixel-density-calculator'],
    checks: [
      { inputs: {}, expect: { mask: '255.255.255.192', wild: '0.0.0.63', addr: '64', hosts: '62', count: '1,024' } },
      { inputs: { prefix: 24, parent: 8 }, expect: { mask: '255.255.255.0', wild: '0.0.0.255', addr: '256', hosts: '254', count: '65,536' } },
      { inputs: { prefix: 31, parent: 24 }, expect: { mask: '255.255.255.254', wild: '0.0.0.1', addr: '2', hosts: '2', count: '128' } },
      { inputs: { prefix: 16, parent: 16 }, expect: { mask: '255.255.0.0', wild: '0.0.255.255', addr: '65,536', hosts: '65,534', count: '1' } },
    ],
  },
  {
    slug: 'raw-image-size-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Digital media',
    title: 'Raw Image Size Calculator: Uncompressed Bitmap File Size',
    h1: 'Raw Image Size Calculator',
    metaDescription: 'Calculate the uncompressed size of an image from its width, height, colour channels and bit depth, in bytes, megabytes and mebibytes.',
    about:
      'Before compression, an image needs one number for each channel of each pixel, so its raw size follows directly from the pixel dimensions, the channel count and the bit depth. That figure is what a camera sensor, a scanner or a graphics card has to move, and the starting point for judging how much a JPEG or PNG saves. Enter the width and height in pixels, choose grayscale, RGB or RGB with transparency, and choose 8 or 16 bits per channel.',
    inputs: [
      whole('w', 'Width (pixels)', 4000, 1, 100000),
      whole('h', 'Height (pixels)', 3000, 1, 100000),
      sel('ch', 'Channels', '3', [
        ['1', 'Grayscale (1)'],
        ['3', 'RGB (3)'],
        ['4', 'RGB with transparency (4)'],
      ]),
      sel('bits', 'Bits per channel', '8', [
        ['8', '8 bits'],
        ['16', '16 bits'],
      ]),
    ],
    outputs: [out('bytes', 'Size in bytes', true), out('mb', 'Megabytes (10^6 bytes)'), out('mib', 'Mebibytes (2^20 bytes)'), out('mp', 'Megapixels')],
    calculate: (i) => {
      const px = toD(i.w).mul(toD(i.h));
      const bytes = px.mul(toD(i.ch)).mul(toD(i.bits)).div(8);
      return { bytes: fmtNumber(bytes, 0), mb: fmtFixed(bytes.div('1e6'), 2), mib: fmtFixed(bytes.div(1048576), 2), mp: fmtFixed(px.div('1e6'), 2) };
    },
    formulaDescription: 'Bytes = width × height × channels × bits per channel ÷ 8. 1 MB = 10^6 bytes and 1 MiB = 1,048,576 bytes.',
    formulaLatex: 'B = \\dfrac{W \\times H \\times c \\times b}{8}',
    workedExample:
      'A 4,000 × 3,000 image is 12 megapixels. With 3 channels at 8 bits each it needs 12,000,000 × 3 = 36,000,000 bytes, which is 36.00 MB or 34.33 MiB.',
    faq: [
      {
        question: 'Why is a JPEG so much smaller?',
        answer: 'JPEG discards detail the eye barely notices and stores the rest compactly, so a photo often shrinks to a tenth of its raw size or less.',
      },
      {
        question: 'Why do MB and MiB differ?',
        answer: 'A megabyte counts 1,000,000 bytes, while a mebibyte counts 1,048,576, so the same file shows a smaller figure in mebibytes.',
      },
      {
        question: 'Does a raw camera file match this size?',
        answer: 'Not exactly. Camera raw files hold one sample per pixel at 12 to 14 bits and use light compression, so they differ from this calculation.',
      },
    ],
    scenarios: varied(
      'raw-image-size-calculator',
      14,
      [
        { name: 'w', lo: 640, hi: 8200, step: 1 },
        { name: 'h', lo: 480, hi: 6100, step: 1 },
      ],
      [
        { name: 'ch', options: ['1', '3', '4'] },
        { name: 'bits', options: ['8', '16'] },
      ],
      (v) => `${v.w}x${v.h} c${v.ch} b${v.bits}`,
    ),
    introOutputs: ['mb'],
    relatedSlugs: ['video-file-size-calculator', 'pixel-density-calculator', 'download-time-calculator'],
    checks: [
      { inputs: {}, expect: { bytes: '36,000,000', mb: '36.00', mib: '34.33', mp: '12.00' } },
      { inputs: { w: 1920, h: 1080, ch: '4', bits: '16' }, expect: { bytes: '16,588,800', mb: '16.59', mib: '15.82', mp: '2.07' } },
      { inputs: { w: 640, h: 480, ch: '1', bits: '8' }, expect: { bytes: '307,200', mb: '0.31', mib: '0.29', mp: '0.31' } },
    ],
  },

  // ---------------------------------------------------------------- statistics
  {
    slug: 'poisson-distribution-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Probability distributions',
    title: 'Poisson Distribution Calculator: Probability of k Events',
    h1: 'Poisson Distribution Calculator',
    metaDescription: 'Calculate the exact Poisson probability of k events, and the probability of at most or more than k, from the average rate lambda.',
    about:
      'The Poisson distribution describes how many times something happens in a fixed interval when events arrive independently at a steady average rate: calls to a help line in an hour, typos on a page, cars past a point in a minute. You supply the average number of events per interval, lambda, and the count k you are interested in. The page returns the probability of exactly k events, of k or fewer, and of more than k. The mean and the variance of a Poisson variable are both equal to lambda.',
    inputs: [num('lambda', 'Average events per interval (λ)', 3.2, 0.01, 100), whole('k', 'Number of events (k)', 5, 0, 200)],
    outputs: [out('eq', 'P(X = k)', true), out('le', 'P(X ≤ k)'), out('gt', 'P(X > k)')],
    calculate: (i) => {
      const lam = toD(i.lambda);
      const k = Number(i.k);
      const e = lam.neg().exp();
      let cum = ZERO;
      let pk = ZERO;
      let term = e;
      for (let j = 0; j <= k; j++) {
        if (j > 0) term = term.mul(lam).div(j);
        cum = cum.plus(term);
        pk = term;
      }
      return { eq: fmtFixed(pk, 5), le: fmtFixed(cum, 5), gt: fmtFixed(D(1).minus(cum), 5) };
    },
    formulaDescription: 'P(X = k) = e^(−λ) × λ^k ÷ k!. The cumulative probability is the sum of this over 0 to k.',
    formulaLatex: 'P(X=k) = \\dfrac{e^{-\\lambda}\\lambda^{k}}{k!}',
    workedExample:
      'With an average of 3.2 events, P(X = 5) = e^(−3.2) × 3.2^5 ÷ 120 = 0.11398. Adding the terms for 0 to 5 gives P(X ≤ 5) = 0.89459, so P(X > 5) = 0.10541.',
    faq: [
      {
        question: 'When is a Poisson model appropriate?',
        answer:
          'When events are independent, the average rate is steady, and two events cannot happen at exactly the same instant. Clustered events break the assumption.',
      },
      {
        question: 'How is it related to the binomial?',
        answer: 'For many trials with a small chance each, a binomial distribution is close to a Poisson with lambda equal to trials times chance.',
      },
      { question: 'What if my interval is different?', answer: 'Scale lambda to match. If calls average 3.2 an hour, the average over 30 minutes is 1.6.' },
    ],
    scenarios: varied(
      'poisson-distribution-calculator',
      14,
      [
        { name: 'lambda', lo: 0.4, hi: 18, step: 0.1 },
        { name: 'k', lo: 0, hi: 26, step: 1 },
      ],
      [],
      (v) => `λ=${v.lambda}, k=${v.k}`,
    ),
    introOutputs: ['eq'],
    relatedSlugs: ['binomial-probability-calculator', 'expected-value-calculator', 'probability-calculator'],
    checks: [
      { inputs: {}, expect: { eq: '0.11398', le: '0.89459', gt: '0.10541' } },
      { inputs: { lambda: 0.5, k: 0 }, expect: { eq: '0.60653', le: '0.60653', gt: '0.39347' } },
      { inputs: { lambda: 12, k: 15 }, expect: { eq: '0.07239', le: '0.84442', gt: '0.15558' } },
    ],
  },
  {
    slug: 'chi-square-goodness-of-fit-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Hypothesis tests',
    title: 'Chi-Square Goodness of Fit Calculator',
    h1: 'Chi-Square Goodness of Fit Calculator',
    metaDescription: 'Compute the chi-square statistic, degrees of freedom and reduced chi-square from observed and expected category counts.',
    about:
      'A chi-square goodness of fit test asks whether counts in categories match the counts a theory predicts: a die that should land equally often on each face, a genetic cross with a 9:3:3:1 ratio, a survey that should mirror a population. Enter the observed counts and the expected counts in the same category order. The page adds up (observed − expected)² ÷ expected for every category and reports the statistic, the degrees of freedom (categories minus 1) and the statistic per degree of freedom. Compare the statistic with a critical value for your significance level.',
    inputs: [list('obs', 'Observed counts', '18, 22, 20, 19, 25, 16', 2), list('exp', 'Expected counts (same order)', '20, 20, 20, 20, 20, 20', 2)],
    outputs: [out('chi', 'Chi-square statistic', true), out('df', 'Degrees of freedom'), out('red', 'Chi-square per degree of freedom')],
    calculate: (i) => {
      const keys = ['chi', 'df', 'red'];
      const o = parseNumberList(i.obs);
      const e = parseNumberList(i.exp);
      if (o.length !== e.length) return say(keys, 'Both lists need the same number of categories');
      if (e.some((x) => x.lte(0))) return say(keys, 'Every expected count must be above zero');
      if (o.some((x) => x.lt(0))) return say(keys, 'Observed counts cannot be negative');
      const chi = o.reduce((a, x, k) => a.plus(x.minus(e[k]).pow(2).div(e[k])), ZERO);
      const df = o.length - 1;
      return { chi: fmtFixed(chi, 4), df: String(df), red: fmtFixed(chi.div(df), 4) };
    },
    formulaDescription: 'χ² = Σ (Oᵢ − Eᵢ)² ÷ Eᵢ with degrees of freedom k − 1 for k categories.',
    formulaLatex: '\\chi^2 = \\sum \\dfrac{(O_i - E_i)^2}{E_i}',
    workedExample:
      'A six-sided die rolled 120 times should show each face 20 times. Observed 18, 22, 20, 19, 25 and 16 give squared gaps 4, 4, 0, 1, 25 and 16, which sum to 50, and 50 ÷ 20 = 2.5. With 5 degrees of freedom the statistic per degree is 0.5.',
    faq: [
      { question: 'Should the totals match?', answer: 'Yes, for a standard test the expected counts should add up to the same total as the observed counts.' },
      {
        question: 'How big may expected counts be?',
        answer: 'The usual rule of thumb is that every expected count should be at least 5 for the chi-square approximation to hold.',
      },
      {
        question: 'How do I get the p-value?',
        answer:
          'Compare the statistic with the chi-square distribution for the degrees of freedom. A statistic far above the degrees of freedom suggests the model does not fit.',
      },
    ],
    scenarios: twoLists('chi-square-goodness-of-fit-calculator', 14, 5, 12, 64, 26, 44, 'obs', 'exp'),
    introOutputs: ['chi'],
    relatedSlugs: ['variance-calculator', 'z-score-calculator', 'expected-value-calculator'],
    checks: [
      { inputs: {}, expect: { chi: '2.5000', df: '5', red: '0.5000' } },
      { inputs: { obs: '45, 35, 20', exp: '40, 40, 20' }, expect: { chi: '1.2500', df: '2', red: '0.6250' } },
      { inputs: { obs: '12, 8, 10, 10', exp: '10, 10, 10, 10' }, expect: { chi: '0.8000', df: '3', red: '0.2667' } },
      { inputs: { obs: '12, 8, 10', exp: '10, 10' }, expect: { chi: 'Both lists need the same number of categories' } },
    ],
  },
  {
    slug: 'cohens-d-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Effect size',
    title: 'Cohen d Calculator: Effect Size for Two Groups',
    h1: 'Cohen d Calculator',
    metaDescription: 'Calculate Cohen d and Hedges g effect sizes from the means, standard deviations and sample sizes of two groups.',
    about:
      'A significance test says whether two groups differ; an effect size says how much. Cohen d expresses the gap between two means in units of their pooled standard deviation, so it can be compared across studies that used different scales. Enter the mean, standard deviation and size of each group. The page pools the two standard deviations, returns d, applies the small-sample correction that gives Hedges g, and labels the size using the conventional cut-offs of 0.2, 0.5 and 0.8.',
    inputs: [
      num('m1', 'Group 1 mean', 78.4, -1000000, 1000000),
      num('s1', 'Group 1 standard deviation', 9.2, 0.0001, 1000000),
      whole('n1', 'Group 1 size', 32, 2, 100000),
      num('m2', 'Group 2 mean', 72.1, -1000000, 1000000),
      num('s2', 'Group 2 standard deviation', 10.5, 0.0001, 1000000),
      whole('n2', 'Group 2 size', 35, 2, 100000),
    ],
    outputs: [out('d', "Cohen's d", true), out('g', "Hedges' g"), out('sp', 'Pooled standard deviation'), out('size', 'Conventional size')],
    calculate: (i) => {
      const n1 = toD(i.n1);
      const n2 = toD(i.n2);
      const s1 = toD(i.s1);
      const s2 = toD(i.s2);
      const sp = n1
        .minus(1)
        .mul(s1.pow(2))
        .plus(n2.minus(1).mul(s2.pow(2)))
        .div(n1.plus(n2).minus(2))
        .sqrt();
      const d = toD(i.m1).minus(toD(i.m2)).div(sp);
      const g = d.mul(D(1).minus(D(3).div(n1.plus(n2).mul(4).minus(9))));
      const a = d.abs();
      const size = a.lt('0.2') ? 'Negligible' : a.lt('0.5') ? 'Small' : a.lt('0.8') ? 'Medium' : 'Large';
      return { d: fmtFixed(d, 3), g: fmtFixed(g, 3), sp: fmtFixed(sp, 4), size };
    },
    formulaDescription: 'Pooled SD = √[((n₁ − 1)s₁² + (n₂ − 1)s₂²) ÷ (n₁ + n₂ − 2)]. d = (m₁ − m₂) ÷ pooled SD. g = d × (1 − 3 ÷ (4(n₁ + n₂) − 9)).',
    formulaLatex: 'd = \\dfrac{m_1 - m_2}{s_p}',
    workedExample:
      'Means of 78.4 and 72.1 with standard deviations 9.2 and 10.5 and sizes 32 and 35 give a pooled SD of 9.9013. Then d = 6.3 ÷ 9.9013 = 0.636, a medium effect, and the correction gives g = 0.629.',
    faq: [
      {
        question: 'What do 0.2, 0.5 and 0.8 mean?',
        answer: 'Cohen suggested them as rough labels for small, medium and large effects. Judge an effect against what is normal in your own field.',
      },
      { question: 'When should I use Hedges g?', answer: 'With small samples, because d overstates the effect slightly. The two converge as the groups grow.' },
      { question: 'Does the sign matter?', answer: 'The sign shows which group is higher. The size label uses the absolute value.' },
    ],
    scenarios: varied(
      'cohens-d-calculator',
      14,
      [
        { name: 'm1', lo: 40, hi: 115, step: 0.1 },
        { name: 's1', lo: 4, hi: 22, step: 0.1 },
        { name: 'n1', lo: 12, hi: 90, step: 1 },
        { name: 'm2', lo: 35, hi: 110, step: 0.1 },
        { name: 's2', lo: 4, hi: 22, step: 0.1 },
        { name: 'n2', lo: 12, hi: 90, step: 1 },
      ],
      [],
      (v) => `${v.m1}±${v.s1} (${v.n1}) v ${v.m2}±${v.s2} (${v.n2})`,
    ),
    introOutputs: ['d'],
    relatedSlugs: ['standard-deviation-calculator', 'z-score-calculator', 'confidence-interval-calculator'],
    checks: [
      { inputs: {}, expect: { d: '0.636', g: '0.629', sp: '9.9013', size: 'Medium' } },
      { inputs: { m1: 50, s1: 10, n1: 20, m2: 50, s2: 10, n2: 20 }, expect: { d: '0.000', g: '0.000', sp: '10.0000', size: 'Negligible' } },
      { inputs: { m1: 12.5, s1: 2.1, n1: 15, m2: 10.2, s2: 2.6, n2: 18 }, expect: { d: '0.963', g: '0.940', sp: '2.3872', size: 'Large' } },
    ],
  },
  {
    slug: 'spearman-rank-correlation-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Relationships',
    title: 'Spearman Rank Correlation Calculator',
    h1: 'Spearman Rank Correlation Calculator',
    metaDescription: 'Calculate the Spearman rank correlation coefficient of two paired lists, with ties handled by average ranks.',
    about:
      'Spearman correlation measures whether two variables rise and fall together without assuming the relationship is a straight line. It replaces each value by its rank within its own list and then correlates the ranks, so it picks up any steadily rising or falling pattern and is not thrown off by one extreme value. Enter the two lists in matching order. Tied values share the average of the ranks they occupy. A result of 1 means the order is identical, −1 means it is exactly reversed and 0 means no consistent order.',
    inputs: [
      list('x', 'First list (x)', '86, 97, 99, 100, 101, 103, 106, 110, 112, 113', 3),
      list('y', 'Second list (y, same length)', '2, 20, 28, 27, 50, 29, 7, 17, 6, 12', 3),
    ],
    outputs: [out('rho', 'Spearman rho', true), out('n', 'Number of pairs'), out('strength', 'Strength and direction')],
    calculate: (i) => {
      const keys = ['rho', 'n', 'strength'];
      const xs = parseNumberList(i.x);
      const ys = parseNumberList(i.y);
      if (xs.length !== ys.length) return say(keys, 'The two lists need the same number of values');
      const rx = ranks(xs);
      const ry = ranks(ys);
      const mx = mean(rx);
      const my = mean(ry);
      const sab = rx.reduce((a, v, k) => a.plus(v.minus(mx).mul(ry[k].minus(my))), ZERO);
      const saa = rx.reduce((a, v) => a.plus(v.minus(mx).pow(2)), ZERO);
      const sbb = ry.reduce((a, v) => a.plus(v.minus(my).pow(2)), ZERO);
      if (saa.isZero() || sbb.isZero()) return say(keys, 'Every value in a list is the same, so ranks cannot be compared');
      const rho = sab.div(saa.mul(sbb).sqrt());
      const a = rho.abs();
      const word = a.lt('0.2') ? 'Very weak' : a.lt('0.4') ? 'Weak' : a.lt('0.6') ? 'Moderate' : a.lt('0.8') ? 'Strong' : 'Very strong';
      return { rho: fmtFixed(rho, 4), n: String(xs.length), strength: `${word} ${rho.isNegative() ? 'negative' : 'positive'}` };
    },
    formulaDescription:
      'Rank each list (ties get the average rank), then rho is the Pearson correlation of the two rank lists. Without ties rho = 1 − 6 Σd² ÷ (n(n² − 1)).',
    formulaLatex: '\\rho = 1 - \\dfrac{6\\sum d_i^2}{n(n^2-1)}',
    workedExample:
      'Ten pairs, with x increasing and y scattered, rank to a Pearson correlation of −0.1758 on the ranks. The result is a very weak negative association: higher x does not reliably go with higher or lower y.',
    faq: [
      {
        question: 'When should I use Spearman instead of Pearson?',
        answer: 'When the relationship is curved but steadily rising or falling, when the data are ranks, or when outliers would dominate a Pearson result.',
      },
      { question: 'How are ties handled?', answer: 'Tied values each receive the average of the positions they share, which is the standard correction.' },
      { question: 'Does a high rho prove one variable causes the other?', answer: 'No. It shows the two move together in order, not why.' },
    ],
    scenarios: twoLists('spearman-rank-correlation-calculator', 14, 8, 4, 190, 3, 410, 'x', 'y'),
    introOutputs: ['rho'],
    relatedSlugs: ['correlation-coefficient-calculator', 'covariance-calculator', 'linear-regression-calculator'],
    checks: [
      { inputs: {}, expect: { rho: '-0.1758', n: '10', strength: 'Very weak negative' } },
      { inputs: { x: '1, 2, 3, 4, 5', y: '5, 6, 7, 8, 7' }, expect: { rho: '0.8208', n: '5', strength: 'Very strong positive' } },
      { inputs: { x: '3, 1, 2, 4', y: '9, 7, 5, 1' }, expect: { rho: '-0.4000', n: '4', strength: 'Moderate negative' } },
      { inputs: { x: '1, 2, 3', y: '4, 4, 4' }, expect: { rho: 'Every value in a list is the same, so ranks cannot be compared' } },
    ],
  },
  {
    slug: 'geometric-distribution-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Probability distributions',
    title: 'Geometric Distribution Calculator: Trials Until First Success',
    h1: 'Geometric Distribution Calculator',
    metaDescription:
      'Calculate the probability that the first success comes on trial k, within k trials, the expected number of trials and the trials for a 95 percent chance.',
    about:
      'The geometric distribution answers a waiting question: if each independent attempt succeeds with probability p, on which attempt does the first success arrive? It fits rolling a die until a six appears, calling until someone answers or testing parts until one fails. Enter the chance of success on one attempt and the attempt number k. The page returns the probability that the first success happens exactly on attempt k, the probability that it has happened by then, the average number of attempts, and how many attempts you need to be 95 percent sure of at least one success.',
    inputs: [num('p', 'Chance of success per trial (0 to 1)', 0.15, 0.001, 0.99), whole('k', 'Trial number (k)', 6, 1, 1000)],
    outputs: [
      out('eq', 'P(first success on trial k)', true),
      out('cum', 'P(first success by trial k)'),
      out('mean', 'Expected number of trials'),
      out('n95', 'Trials for a 95% chance'),
    ],
    calculate: (i) => {
      const p = toD(i.p);
      const q = D(1).minus(p);
      const k = Number(i.k);
      return {
        eq: fmtFixed(q.pow(k - 1).mul(p), 5),
        cum: fmtFixed(D(1).minus(q.pow(k)), 5),
        mean: fmtFixed(D(1).div(p), 2),
        n95: intText(D('0.05').ln().div(q.ln()).ceil()),
      };
    },
    formulaDescription: 'P(first success on k) = (1 − p)^(k − 1) × p. P(by k) = 1 − (1 − p)^k. Mean = 1 ÷ p. Trials for 95% = ⌈ln 0.05 ÷ ln(1 − p)⌉.',
    formulaLatex: 'P(X=k) = (1-p)^{k-1}\\,p',
    workedExample:
      'With p = 0.15 the first success comes on trial 6 with probability 0.85^5 × 0.15 = 0.06656. By trial 6 the chance is 1 − 0.85^6 = 0.62285, the average wait is 1 ÷ 0.15 = 6.67 trials, and 19 trials give a 95 percent chance.',
    faq: [
      {
        question: 'Why is the average wait 1 ÷ p?',
        answer: 'If each trial succeeds one time in 6.67, it takes about 6.67 trials on average, which is the mean of the distribution.',
      },
      {
        question: 'Is the geometric distribution memoryless?',
        answer: 'Yes. Having failed several times does not change the chance on the next trial, which is why the gambler fallacy is wrong.',
      },
      {
        question: 'Does it count failures or trials?',
        answer: 'This page counts trials including the successful one. Some textbooks count only the failures before it, which shifts k by one.',
      },
    ],
    scenarios: varied(
      'geometric-distribution-calculator',
      14,
      [
        { name: 'p', lo: 0.02, hi: 0.6, step: 0.01 },
        { name: 'k', lo: 1, hi: 40, step: 1 },
      ],
      [],
      (v) => `p=${v.p}, trial ${v.k}`,
    ),
    introOutputs: ['eq'],
    relatedSlugs: ['binomial-probability-calculator', 'expected-value-calculator', 'poisson-distribution-calculator'],
    checks: [
      { inputs: {}, expect: { eq: '0.06656', cum: '0.62285', mean: '6.67', n95: '19' } },
      { inputs: { p: 0.5, k: 1 }, expect: { eq: '0.50000', cum: '0.50000', mean: '2.00', n95: '5' } },
      { inputs: { p: 0.04, k: 20 }, expect: { eq: '0.01842', cum: '0.55800', mean: '25.00', n95: '74' } },
    ],
  },

  // ---------------------------------------------------------------- everyday life
  {
    slug: 'cost-per-use-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Buying decisions',
    title: 'Cost per Use Calculator: What Each Use of a Purchase Really Costs',
    h1: 'Cost per Use Calculator',
    metaDescription:
      'Divide the price of an item, less resale value and plus upkeep, by the number of uses to get its cost per use and the uses needed for a target.',
    about:
      'A $190 jacket worn 60 times costs less per wear than a $60 one worn twice. Cost per use turns the sticker price into what each use costs once you count how long you will keep the item, what it costs to maintain and what you could sell it for. Enter the purchase price, the resale value you expect, total upkeep over its life and the number of uses. Add a target cost per use to see how many uses it takes to get there.',
    inputs: [
      num('price', 'Purchase price ($)', 189, 0.01, 10000000),
      num('resale', 'Resale value at the end ($)', 40, 0, 10000000),
      num('upkeep', 'Upkeep over its life ($)', 22, 0, 10000000),
      whole('uses', 'Number of uses', 60, 1, 1000000),
      num('target', 'Target cost per use ($)', 2.5, 0.01, 100000),
    ],
    outputs: [out('cpu', 'Cost per use', true), out('net', 'Net cost over its life'), out('need', 'Uses needed to reach the target')],
    calculate: (i) => {
      const net = toD(i.price).minus(toD(i.resale)).plus(toD(i.upkeep));
      if (net.lte(0)) return say(['cpu', 'net', 'need'], 'Resale value is as large as the price plus upkeep, so there is no net cost');
      return { cpu: fmtCurrency(net.div(toD(i.uses))), net: fmtCurrency(net), need: intText(net.div(toD(i.target)).ceil()) };
    },
    formulaDescription: 'Net cost = price − resale value + upkeep. Cost per use = net cost ÷ uses. Uses for a target = ⌈net cost ÷ target⌉.',
    formulaLatex: 'c = \\dfrac{P - R + M}{n}',
    workedExample:
      '$189 less $40 resale plus $22 upkeep is $171 net. Over 60 uses that is $171 ÷ 60 = $2.85 each. To get down to $2.50 a use takes 171 ÷ 2.5 = 68.4, so 69 uses.',
    faq: [
      { question: 'Should I include running costs?', answer: 'Yes where they matter. Include repairs, cleaning, batteries or servicing in the upkeep figure.' },
      { question: 'What if I expect no resale value?', answer: 'Enter 0. That is the safe assumption for most clothing and worn goods.' },
      {
        question: 'Is a lower cost per use always better?',
        answer: 'It is a useful guide, but it assumes you really will make all the uses. An item that sits unused has an infinite cost per use.',
      },
    ],
    scenarios: varied(
      'cost-per-use-calculator',
      14,
      [
        { name: 'price', lo: 140, hi: 2400, step: 5 },
        { name: 'resale', lo: 0, hi: 120, step: 5 },
        { name: 'upkeep', lo: 0, hi: 210, step: 5 },
        { name: 'uses', lo: 8, hi: 480, step: 1 },
        { name: 'target', lo: 0.5, hi: 15, step: 0.25 },
      ],
      [],
      (v) => `$${v.price} over ${v.uses} uses`,
    ),
    introOutputs: ['cpu'],
    relatedSlugs: ['unit-price-calculator', 'cost-per-mile-calculator', 'laundry-cost-calculator'],
    checks: [
      { inputs: {}, expect: { cpu: '$2.85', net: '$171.00', need: '69' } },
      { inputs: { price: 1200, resale: 300, upkeep: 150, uses: 200, target: 3 }, expect: { cpu: '$5.25', net: '$1,050.00', need: '350' } },
      { inputs: { price: 60, resale: 0, upkeep: 0, uses: 10, target: 10 }, expect: { cpu: '$6.00', net: '$60.00', need: '6' } },
      {
        inputs: { price: 50, resale: 80, upkeep: 0, uses: 10, target: 1 },
        expect: { cpu: 'Resale value is as large as the price plus upkeep, so there is no net cost' },
      },
    ],
  },
  {
    slug: 'daily-habit-cost-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Spending habits',
    title: 'Daily Habit Cost Calculator: What a Small Regular Spend Adds Up To',
    h1: 'Daily Habit Cost Calculator',
    metaDescription:
      'Add up what a regular purchase such as a daily coffee costs per month, per year and over decades, and what the same money could grow to if saved.',
    about:
      'A small purchase repeated often is a large purchase in disguise. Enter the price of one occasion, how many times a week it happens and how many years you want to look ahead. The page multiplies it out to a monthly, yearly and total cost. If you also enter a yearly return, it shows what the same yearly amount would reach if put aside at the end of each year and left to grow, to compare the two choices. The return is an assumption you choose, not a prediction.',
    inputs: [
      num('cost', 'Cost each time ($)', 4.75, 0.01, 100000),
      whole('week', 'Times per week', 5, 1, 50),
      whole('years', 'Years', 10, 1, 80),
      num('rate', 'Yearly return if saved (%)', 5, 0, 30),
    ],
    outputs: [out('year', 'Cost per year', true), out('month', 'Cost per month'), out('total', 'Total over the years'), out('fv', 'Value if saved instead')],
    calculate: (i) => {
      const yearly = toD(i.cost).mul(toD(i.week)).mul(52);
      const years = Number(i.years);
      const r = toD(i.rate).div(100);
      const fv = r.isZero() ? yearly.mul(years) : yearly.mul(D(1).plus(r).pow(years).minus(1)).div(r);
      return { year: fmtCurrency(yearly), month: fmtCurrency(yearly.div(12)), total: fmtCurrency(yearly.mul(years)), fv: fmtCurrency(fv) };
    },
    formulaDescription:
      'Per year = cost × times per week × 52. Value if saved = yearly amount × ((1 + r)^years − 1) ÷ r, with deposits at the end of each year.',
    formulaLatex: 'FV = A\\,\\dfrac{(1+r)^{n}-1}{r}',
    workedExample:
      '$4.75 five times a week is 4.75 × 5 × 52 = $1,235.00 a year, or $102.92 a month, and $12,350.00 over 10 years. Saving $1,235 at the end of each year at 5 percent grows to 1,235 × (1.05^10 − 1) ÷ 0.05 = $15,533.70.',
    faq: [
      {
        question: 'Is the saved value guaranteed?',
        answer: 'No. It shows what the arithmetic gives at the rate you type. Real returns vary and can be negative.',
      },
      { question: 'Should I stop the habit?', answer: 'The page only counts the cost. Whether the habit is worth it is your decision.' },
      { question: 'How are weeks counted?', answer: 'A year has 52 weeks here, so a habit done every day (7 times a week) counts 364 times a year.' },
    ],
    scenarios: varied(
      'daily-habit-cost-calculator',
      14,
      [
        { name: 'cost', lo: 1.5, hi: 42, step: 0.25 },
        { name: 'week', lo: 1, hi: 7, step: 1 },
        { name: 'years', lo: 2, hi: 40, step: 1 },
        { name: 'rate', lo: 0, hi: 9, step: 0.5 },
      ],
      [],
      (v) => `$${v.cost} x${v.week}/wk for ${v.years}y at ${v.rate}%`,
    ),
    introOutputs: ['total'],
    relatedSlugs: ['cost-per-use-calculator', 'cost-per-mile-calculator', 'laundry-cost-calculator'],
    checks: [
      { inputs: {}, expect: { year: '$1,235.00', month: '$102.92', total: '$12,350.00', fv: '$15,533.70' } },
      { inputs: { cost: 12, week: 2, years: 5, rate: 0 }, expect: { year: '$1,248.00', month: '$104.00', total: '$6,240.00', fv: '$6,240.00' } },
      { inputs: { cost: 3.2, week: 7, years: 20, rate: 7 }, expect: { year: '$1,164.80', month: '$97.07', total: '$23,296.00', fv: '$47,751.55' } },
    ],
  },
  {
    slug: 'book-pages-per-day-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Reading goals',
    title: 'Book Pages per Day Calculator: Finish a Book by a Deadline',
    h1: 'Book Pages per Day Calculator',
    metaDescription: 'Work out how many pages a day you must read to finish a book by a deadline, with the minutes a day at your reading speed.',
    about:
      'Finishing a book for a book club, a course or a library due date is a simple division, but it is easy to get wrong in your head when you are partway through. Enter the total pages, the pages you have already read, the days you have left and how many pages you read in an hour. The page returns the pages needed each day, rounded up to whole pages for a daily target, the daily minutes that takes at your pace and how far through the book you already are.',
    inputs: [
      whole('total', 'Pages in the book', 412, 1, 20000),
      whole('read', 'Pages already read', 118, 0, 20000),
      whole('days', 'Days left', 17, 1, 3650),
      num('speed', 'Reading speed (pages per hour)', 40, 1, 500),
    ],
    outputs: [out('ppd', 'Pages per day', true), out('daily', 'Whole pages to read each day'), out('mins', 'Minutes per day'), out('done', 'Already read')],
    calculate: (i) => {
      const total = toD(i.total);
      const read = toD(i.read);
      if (read.gte(total)) return say(['ppd', 'daily', 'mins', 'done'], 'You have already reached the last page');
      const ppd = total.minus(read).div(toD(i.days));
      return {
        ppd: fmtFixed(ppd, 1),
        daily: intText(ppd.ceil()),
        mins: fmtFixed(ppd.div(toD(i.speed)).mul(60), 0),
        done: `${fmtFixed(read.div(total).mul(100), 1)}%`,
      };
    },
    formulaDescription: 'Pages per day = (total pages − pages read) ÷ days left. Minutes per day = pages per day ÷ speed × 60.',
    formulaLatex: 'p = \\dfrac{T - R}{d}',
    workedExample:
      '412 pages with 118 read leaves 294. Over 17 days that is 294 ÷ 17 = 17.3 pages a day, so aim for 18 whole pages. At 40 pages an hour, 17.3 pages take 17.3 ÷ 40 × 60 = 26 minutes. You are 118 ÷ 412 = 28.6% through.',
    faq: [
      { question: 'How do I find my reading speed?', answer: 'Time yourself over 10 pages and divide. Fiction usually goes faster than technical reading.' },
      { question: 'Should I count the day I start?', answer: 'Count a day only if you will read that day, and include a spare day as a buffer.' },
      { question: 'What about an audiobook?', answer: 'Use the audiobook speed page, which works in hours of listening instead of pages.' },
    ],
    scenarios: mixed(
      'book-pages-per-day-calculator',
      14,
      (r) => {
        const total = Math.round(r(160, 900));
        return { total, read: Math.round(total * r(0, 0.7)), days: Math.round(r(5, 60)), speed: Math.round(r(18, 70)) };
      },
      (v) => `${v.read}/${v.total} pages, ${v.days} d`,
    ),
    introOutputs: ['ppd'],
    relatedSlugs: ['reading-time-calculator', 'audiobook-speed-calculator', 'speaking-time-calculator'],
    checks: [
      { inputs: {}, expect: { ppd: '17.3', daily: '18', mins: '26', done: '28.6%' } },
      { inputs: { total: 300, read: 0, days: 30, speed: 60 }, expect: { ppd: '10.0', daily: '10', mins: '10', done: '0.0%' } },
      { inputs: { total: 655, read: 420, days: 12, speed: 25 }, expect: { ppd: '19.6', daily: '20', mins: '47', done: '64.1%' } },
      { inputs: { total: 200, read: 200, days: 5, speed: 30 }, expect: { ppd: 'You have already reached the last page' } },
    ],
  },
  {
    slug: 'road-trip-driving-time-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Travel',
    title: 'Road Trip Driving Time Calculator with Rest Stops',
    h1: 'Road Trip Driving Time Calculator',
    metaDescription: 'Estimate the total time of a road trip from distance, average speed and rest stops taken at regular intervals.',
    about:
      'A map app gives the time behind the wheel but not the time you actually spend getting there. If you stop for a break every couple of hours, those breaks add up. Enter the distance, your average moving speed, how long you drive between stops and the length of each stop. The page works out the driving time, how many stops you will make, the time spent stopped and the total from door to door. A stop is counted only if there is driving left after it.',
    inputs: [
      num('dist', 'Distance (km)', 640, 1, 50000),
      num('speed', 'Average moving speed (km/h)', 95, 5, 200),
      num('every', 'Drive between stops (hours)', 2.5, 0.25, 12),
      num('stop', 'Length of each stop (minutes)', 20, 0, 480),
    ],
    outputs: [out('drive', 'Driving time', true), out('stops', 'Number of stops'), out('stopped', 'Time stopped'), out('total', 'Total trip time')],
    calculate: (i) => {
      const dr = toD(i.dist).div(toD(i.speed));
      const stops = dr.div(toD(i.every)).ceil().minus(1);
      const stopSec = stops.mul(toD(i.stop)).mul(60);
      return { drive: dur(dr.mul(3600)), stops: intText(stops), stopped: dur(stopSec), total: dur(dr.mul(3600).plus(stopSec)) };
    },
    formulaDescription: 'Driving time = distance ÷ speed. Stops = ⌈driving time ÷ interval⌉ − 1. Total = driving time + stops × stop length.',
    formulaLatex: 'T = \\dfrac{d}{v} + n_{stops}\\,t_{stop}',
    workedExample:
      '640 km at 95 km/h is 6.74 hours, or 6 h 44 min. Driving 2.5 hours between stops needs ⌈6.74 ÷ 2.5⌉ − 1 = 2 stops, which at 20 minutes each add 40 minutes, so the trip takes 7 h 24 min.',
    faq: [
      {
        question: 'What speed should I use?',
        answer: 'Use the average including slow stretches and towns, not the speed limit. It is usually 10 to 20 percent below the limit on a mixed route.',
      },
      {
        question: 'How often should a driver rest?',
        answer: 'Many safety bodies advise a break about every two hours. Rules for professional drivers are set by law and differ by country.',
      },
      { question: 'Does it include traffic?', answer: 'No. Lower your average speed to allow for expected congestion.' },
    ],
    scenarios: varied(
      'road-trip-driving-time-calculator',
      14,
      [
        { name: 'dist', lo: 90, hi: 1900, step: 5 },
        { name: 'speed', lo: 48, hi: 112, step: 1 },
        { name: 'every', lo: 1.5, hi: 4.5, step: 0.5 },
        { name: 'stop', lo: 5, hi: 50, step: 5 },
      ],
      [],
      (v) => `${v.dist} km @${v.speed}, stop ${v.stop} min / ${v.every} h`,
    ),
    introOutputs: ['total'],
    relatedSlugs: ['trip-fuel-cost-calculator', 'cost-per-mile-calculator', 'time-duration-calculator'],
    checks: [
      { inputs: {}, expect: { drive: '6 h 44 min', stops: '2', stopped: '40 min 0 s', total: '7 h 24 min' } },
      { inputs: { dist: 120, speed: 60, every: 3, stop: 15 }, expect: { drive: '2 h 0 min', stops: '0', stopped: '0 min 0 s', total: '2 h 0 min' } },
      { inputs: { dist: 1500, speed: 80, every: 4, stop: 30 }, expect: { drive: '18 h 45 min', stops: '4', stopped: '2 h 0 min', total: '20 h 45 min' } },
    ],
  },
  {
    slug: 'clock-hand-angle-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Time puzzles',
    title: 'Clock Hand Angle Calculator: Angle Between Hour and Minute Hands',
    h1: 'Clock Hand Angle Calculator',
    metaDescription: 'Find the angle between the hour hand and the minute hand of an analogue clock at any time, with the position of each hand.',
    about:
      'At 3:00 the hands of a clock are at right angles, but at 3:40 the hour hand has drifted most of the way to 4, so the angle is not obvious. The minute hand moves 6 degrees a minute and the hour hand 0.5 degrees a minute, so the angle at any time follows from two short formulas. Enter the hour and the minute. The page gives the smaller angle between the hands, the larger angle around the other side and the position of each hand measured clockwise from 12.',
    inputs: [whole('hour', 'Hour (1 to 12)', 3, 1, 12), whole('minute', 'Minute (0 to 59)', 40, 0, 59)],
    outputs: [
      out('small', 'Smaller angle (degrees)', true),
      out('large', 'Larger angle (degrees)'),
      out('hourhand', 'Hour hand from 12 (degrees)'),
      out('minhand', 'Minute hand from 12 (degrees)'),
    ],
    calculate: (i) => {
      const h = toD(i.hour).mod(12);
      const m = toD(i.minute);
      const hh = h.mul(30).plus(m.div(2));
      const mm = m.mul(6);
      const d = hh.minus(mm).abs();
      const small = D.min(d, D(360).minus(d));
      return { small: fmtNumber(small, 1), large: fmtNumber(D(360).minus(small), 1), hourhand: fmtNumber(hh, 1), minhand: fmtNumber(mm, 1) };
    },
    formulaDescription:
      'Hour hand = 30 × (hour mod 12) + 0.5 × minutes. Minute hand = 6 × minutes. The smaller angle is the gap, or 360° minus the gap if it is over 180°.',
    formulaLatex: '\\theta = \\left|30H - 5.5M\\right|',
    workedExample:
      'At 3:40 the hour hand is at 3 × 30 + 20 = 110 degrees and the minute hand at 40 × 6 = 240 degrees. The gap is 130 degrees, so the smaller angle is 130 and the larger is 230.',
    faq: [
      { question: 'How often do the hands overlap?', answer: 'Eleven times in 12 hours, about every 65 minutes and 27 seconds, not once an hour.' },
      {
        question: 'Why 5.5 in the short formula?',
        answer: 'The minute hand gains 6 − 0.5 = 5.5 degrees a minute on the hour hand, so the angle is the absolute value of 30H − 5.5M.',
      },
      { question: 'Does it work for a 24-hour clock?', answer: 'Enter the hour on a 12-hour dial. 15:00 is 3 and 00:00 is 12.' },
    ],
    scenarios: varied(
      'clock-hand-angle-calculator',
      14,
      [
        { name: 'hour', lo: 1, hi: 12, step: 1 },
        { name: 'minute', lo: 0, hi: 59, step: 1 },
      ],
      [],
      (v) => `${v.hour}:${String(v.minute).padStart(2, '0')}`,
    ),
    introOutputs: ['small'],
    relatedSlugs: ['time-duration-calculator', 'day-of-week-calculator', 'hours-calculator'],
    checks: [
      { inputs: {}, expect: { small: '130', large: '230', hourhand: '110', minhand: '240' } },
      { inputs: { hour: 12, minute: 0 }, expect: { small: '0', large: '360', hourhand: '0', minhand: '0' } },
      { inputs: { hour: 7, minute: 15 }, expect: { small: '127.5', large: '232.5', hourhand: '217.5', minhand: '90' } },
    ],
  },

  // ---------------------------------------------------------------- ecology
  {
    slug: 'pielou-evenness-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Biodiversity',
    title: 'Pielou Evenness Calculator: How Evenly Species Share a Community',
    h1: 'Pielou Evenness Calculator',
    metaDescription: 'Calculate Pielou evenness J from species counts, using the Shannon index and species richness.',
    about:
      'Two communities can have the same number of species and still differ sharply: in one, every species is about equally common; in the other, one species makes up almost everything. Pielou evenness captures that difference. It divides the Shannon diversity of the sample by the largest value it could take for the same number of species, which gives a figure between 0 (one species dominates) and 1 (all species equally abundant). Enter the count of individuals for each species.',
    inputs: [list('counts', 'Individuals counted per species', '40, 25, 20, 10, 5', 2)],
    outputs: [out('j', 'Pielou evenness (J)', true), out('h', 'Shannon index H′'), out('hmax', 'Maximum possible H′ (ln S)'), out('s', 'Species richness (S)')],
    calculate: (i) => {
      const keys = ['j', 'h', 'hmax', 's'];
      const c = parseNumberList(i.counts);
      if (c.some((x) => x.lte(0))) return say(keys, 'Every species needs a count above zero');
      const n = c.reduce((a, b) => a.plus(b), ZERO);
      const h = c.reduce((a, x) => a.minus(x.div(n).mul(x.div(n).ln())), ZERO);
      const hmax = D(c.length).ln();
      return { j: fmtFixed(h.div(hmax), 4), h: fmtFixed(h, 4), hmax: fmtFixed(hmax, 4), s: String(c.length) };
    },
    formulaDescription: 'H′ = −Σ pᵢ ln pᵢ with pᵢ the share of species i. J = H′ ÷ ln S, where S is the number of species.',
    formulaLatex: "J = \\dfrac{H'}{\\ln S}",
    workedExample:
      'Counts of 40, 25, 20, 10 and 5 give shares 0.40, 0.25, 0.20, 0.10 and 0.05, so H′ = 1.4150. With 5 species the maximum is ln 5 = 1.6094, and J = 1.4150 ÷ 1.6094 = 0.8792.',
    faq: [
      { question: 'What does J = 1 mean?', answer: 'Every species has exactly the same number of individuals.' },
      {
        question: 'Why use the natural logarithm?',
        answer: 'It is the usual convention. Any base works as long as the same one is used for H′ and the maximum, because J is a ratio.',
      },
      { question: 'What about species with a count of zero?', answer: 'Leave them out. A species not present does not count towards richness here.' },
    ],
    scenarios: listScen('pielou-evenness-calculator', 14, 6, 2, 140, 'counts'),
    introOutputs: ['j'],
    relatedSlugs: ['shannon-diversity-index-calculator', 'simpson-diversity-index-calculator', 'population-density-calculator'],
    checks: [
      { inputs: {}, expect: { j: '0.8792', h: '1.4150', hmax: '1.6094', s: '5' } },
      { inputs: { counts: '10, 10, 10, 10' }, expect: { j: '1.0000', h: '1.3863', hmax: '1.3863', s: '4' } },
      { inputs: { counts: '90, 5, 3, 2' }, expect: { j: '0.3088', h: '0.4280', hmax: '1.3863', s: '4' } },
      { inputs: { counts: '5, 0, 3' }, expect: { j: 'Every species needs a count above zero' } },
    ],
  },
  {
    slug: 'earth-overshoot-day-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Footprint',
    title: 'Earth Overshoot Day Calculator: When a Year of Resources Runs Out',
    h1: 'Earth Overshoot Day Calculator',
    metaDescription:
      'Find the date a population uses up a full year of its ecological budget, from its footprint and biocapacity, with the number of Earths needed.',
    about:
      'Overshoot day is the day of the year when demand on nature, measured as ecological footprint, has used everything the ecosystems in that area can renew in a full year, measured as biocapacity. After that date the population is living on stored reserves or on other places. Enter the footprint and the biocapacity in the same unit, such as global hectares per person. The page gives the day of the year and the date, the number of Earths needed if everyone lived at that footprint, and the share of demand that biocapacity covers.',
    inputs: [num('fp', 'Ecological footprint (gha per person)', 2.6, 0.01, 100), num('bio', 'Biocapacity (gha per person)', 1.6, 0.01, 100)],
    outputs: [
      out('date', 'Overshoot date', true),
      out('day', 'Day of the year'),
      out('earths', 'Number of planets needed'),
      out('cover', 'Demand covered by biocapacity'),
    ],
    calculate: (i) => {
      const fp = toD(i.fp);
      const bio = toD(i.bio);
      const keys = ['date', 'day', 'earths', 'cover'];
      if (bio.gte(fp)) return say(keys, 'No overshoot: biocapacity covers the footprint');
      const day = Number(bio.div(fp).mul(365).ceil().toFixed(0));
      const months: [string, number][] = [
        ['January', 31],
        ['February', 28],
        ['March', 31],
        ['April', 30],
        ['May', 31],
        ['June', 30],
        ['July', 31],
        ['August', 31],
        ['September', 30],
        ['October', 31],
        ['November', 30],
        ['December', 31],
      ];
      let left = day;
      let name = 'December';
      for (const [m, len] of months) {
        if (left <= len) {
          name = m;
          break;
        }
        left -= len;
      }
      return { date: `${left} ${name}`, day: String(day), earths: fmtFixed(fp.div(bio), 2), cover: `${fmtFixed(bio.div(fp).mul(100), 1)}%` };
    },
    formulaDescription: 'Overshoot day = ⌈365 × biocapacity ÷ footprint⌉, counted from 1 January in a 365-day year. Planets needed = footprint ÷ biocapacity.',
    formulaLatex: 'D = \\left\\lceil 365\\,\\dfrac{B}{F} \\right\\rceil',
    workedExample:
      'With a footprint of 2.6 and a biocapacity of 1.6, the budget lasts 365 × 1.6 ÷ 2.6 = 224.6 days, so it runs out on day 225, which is 13 August. Living at that footprint takes 2.6 ÷ 1.6 = 1.63 planets, and nature covers 61.5% of demand.',
    faq: [
      {
        question: 'Where do footprint figures come from?',
        answer:
          'Organisations such as the Global Footprint Network publish national and world figures. Enter whichever source you trust, in the same unit for both numbers.',
      },
      {
        question: 'Why is the day rounded up?',
        answer: 'The budget is used up during the day on which the fraction ends, so the first day with no budget left is the next whole day.',
      },
      { question: 'What if biocapacity is larger?', answer: 'Then the area is not in overshoot and there is no date.' },
    ],
    scenarios: varied(
      'earth-overshoot-day-calculator',
      14,
      [
        { name: 'fp', lo: 1.2, hi: 9.5, step: 0.1 },
        { name: 'bio', lo: 0.4, hi: 1.1, step: 0.1 },
      ],
      [],
      (v) => `${v.fp} used, ${v.bio} renewed`,
    ),
    introOutputs: ['date'],
    relatedSlugs: ['flight-carbon-footprint-calculator', 'carrying-capacity-calculator', 'kaya-identity-calculator'],
    checks: [
      { inputs: {}, expect: { date: '13 August', day: '225', earths: '1.63', cover: '61.5%' } },
      { inputs: { fp: 4.1, bio: 2 }, expect: { date: '28 June', day: '179', earths: '2.05', cover: '48.8%' } },
      { inputs: { fp: 1.5, bio: 1.8 }, expect: { date: 'No overshoot: biocapacity covers the footprint' } },
    ],
  },
  {
    slug: 'quadrat-sampling-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Field methods',
    title: 'Quadrat Sampling Calculator: Estimate a Population from Plots',
    h1: 'Quadrat Sampling Calculator',
    metaDescription: 'Estimate population density and total population of an area from organism counts in sample quadrats, with the standard error.',
    about:
      'Counting every plant or animal in a habitat is rarely possible, so field ecologists count inside small square plots called quadrats placed at random and scale up. Enter the count from each quadrat, the area of one quadrat and the total area of the habitat. The page averages the counts to get density, multiplies by the habitat area for a population estimate and gives the standard error of the mean count, which shrinks as you sample more quadrats. Random placement matters more than the number of plots.',
    inputs: [
      list('counts', 'Count in each quadrat', '4, 7, 3, 6, 5, 9, 2', 2),
      num('qarea', 'Area of one quadrat (m2)', 1, 0.001, 10000),
      num('area', 'Total habitat area (m2)', 2400, 0.01, 1000000000),
    ],
    outputs: [
      out('dens', 'Density (per m2)', true),
      out('pop', 'Estimated population'),
      out('se', 'Standard error of the mean count'),
      out('rel', 'Standard error as a share of the mean'),
    ],
    calculate: (i) => {
      const keys = ['dens', 'pop', 'se', 'rel'];
      const c = parseNumberList(i.counts);
      if (c.some((x) => x.lt(0))) return say(keys, 'Counts cannot be negative');
      const m = mean(c);
      if (m.isZero()) return say(keys, 'Every quadrat is empty, so there is nothing to scale up');
      const variance = c.reduce((a, x) => a.plus(x.minus(m).pow(2)), ZERO).div(c.length - 1);
      const se = variance.div(c.length).sqrt();
      const dens = m.div(toD(i.qarea));
      return { dens: fmtFixed(dens, 3), pop: fmtNumber(dens.mul(toD(i.area)), 0), se: fmtFixed(se, 3), rel: `${fmtFixed(se.div(m).mul(100), 1)}%` };
    },
    formulaDescription: 'Density = mean count ÷ quadrat area. Population = density × habitat area. SE = s ÷ √n, with s the sample standard deviation.',
    formulaLatex: 'N = \\dfrac{\\bar{x}}{a_q}\\,A',
    workedExample:
      'Seven 1 m2 quadrats with counts 4, 7, 3, 6, 5, 9 and 2 average 5.143 per quadrat, so the density is 5.143 per m2. Over 2,400 m2 that is about 12,343 individuals. The standard error of the mean is 0.911, or 17.7% of the mean.',
    faq: [
      {
        question: 'How many quadrats do I need?',
        answer: 'Enough that the standard error is small relative to the mean. Keep sampling until adding plots no longer changes the mean much.',
      },
      {
        question: 'What if the organisms are clumped?',
        answer: 'Clumping raises the variance, so more quadrats are needed. A systematic or stratified layout can help.',
      },
      { question: 'Can I count percentage cover instead?', answer: 'Yes. Enter the cover percentage for each quadrat and read the mean as the average cover.' },
    ],
    scenarios: mixed(
      'quadrat-sampling-calculator',
      14,
      (r) => ({
        v0: Math.round(r(1, 18)),
        v1: Math.round(r(0, 18)),
        v2: Math.round(r(0, 18)),
        v3: Math.round(r(0, 18)),
        v4: Math.round(r(0, 18)),
        area: Math.round(r(500, 9000) / 50) * 50,
        qarea: [0.25, 0.5, 1, 2][Math.floor(r(0, 3.99))],
      }),
      () => '',
    ).map((s) => {
      const c = [0, 1, 2, 3, 4].map((k) => Number(s.inputs[`v${k}`]));
      return { label: `${c.join('-')} on ${s.inputs.area}`, inputs: { counts: c.join(', '), qarea: s.inputs.qarea, area: s.inputs.area } };
    }),
    introOutputs: ['pop'],
    relatedSlugs: ['population-density-calculator', 'mark-recapture-calculator', 'standard-error-calculator'],
    checks: [
      { inputs: {}, expect: { dens: '5.143', pop: '12,343', se: '0.911', rel: '17.7%' } },
      { inputs: { counts: '12, 8, 15, 10', qarea: 0.25, area: 5000 }, expect: { dens: '45.000', pop: '225,000', se: '1.493', rel: '13.3%' } },
      { inputs: { counts: '0, 2, 1, 3, 0, 4', qarea: 4, area: 12000 }, expect: { dens: '0.417', pop: '5,000', se: '0.667', rel: '40.0%' } },
      { inputs: { counts: '0, 0, 0' }, expect: { dens: 'Every quadrat is empty, so there is nothing to scale up' } },
    ],
  },
  {
    slug: 'trophic-energy-transfer-calculator',
    category: 'ecology',
    tier: 3,
    subCluster: 'Energy flow',
    title: 'Trophic Energy Transfer Calculator: Energy at Each Level of a Food Chain',
    h1: 'Trophic Energy Transfer Calculator',
    metaDescription:
      'Calculate the energy available at each trophic level of a food chain from the producer energy and the transfer efficiency, such as the 10 percent rule.',
    about:
      'Only a fraction of the energy stored at one trophic level reaches the next: most is used for living and lost as heat. A common teaching figure is 10 percent, though real ecosystems range from about 5 to 20 percent. That repeated loss is why food chains rarely have more than four or five levels and why top predators are rare. Enter the energy captured by producers, the transfer efficiency and the level you want. The page also lists the energy at levels 2 to 5.',
    inputs: [
      num('e0', 'Producer energy (kcal per m2 per year)', 20000, 1, 100000000),
      num('eff', 'Transfer efficiency (%)', 10, 0.1, 100),
      whole('level', 'Trophic level of interest (2 to 5)', 4, 2, 5),
    ],
    outputs: [
      out('at', 'Energy at that level', true),
      out('l2', 'Level 2 (primary consumers)'),
      out('l3', 'Level 3 (secondary consumers)'),
      out('l4', 'Level 4 (tertiary consumers)'),
      out('l5', 'Level 5'),
    ],
    calculate: (i) => {
      const e0 = toD(i.e0);
      const f = toD(i.eff).div(100);
      const at = (k: number): string => fmtNumber(e0.mul(f.pow(k)), 2);
      return { at: at(Number(i.level) - 1), l2: at(1), l3: at(2), l4: at(3), l5: at(4) };
    },
    formulaDescription: 'Energy at level n = producer energy × efficiency^(n − 1), with efficiency written as a fraction.',
    formulaLatex: 'E_n = E_1\\,\\eta^{\\,n-1}',
    workedExample:
      '20,000 kcal captured by producers with 10 percent transfer gives 2,000 at level 2, 200 at level 3, 20 at level 4 and 2 at level 5. The fourth level holds 0.1 percent of the producer energy.',
    faq: [
      {
        question: 'Is 10 percent a law?',
        answer: 'No. It is a rule of thumb. Efficiency depends on the organisms: cold-blooded animals pass on more than warm-blooded ones.',
      },
      {
        question: 'Why are top predators rare?',
        answer: 'The energy reaching them is a tiny fraction of the producer base, which can support only a few large individuals.',
      },
      { question: 'Does this work with biomass?', answer: 'Roughly. Biomass tracks energy loosely, so the same calculation gives a rough pyramid of biomass.' },
    ],
    scenarios: varied(
      'trophic-energy-transfer-calculator',
      14,
      [
        { name: 'e0', lo: 2000, hi: 900000, step: 1000 },
        { name: 'eff', lo: 4, hi: 22, step: 1 },
        { name: 'level', lo: 2, hi: 5, step: 1 },
      ],
      [],
      (v) => `${v.e0} kcal, ${v.eff}% to level ${v.level}`,
    ),
    introOutputs: ['at'],
    relatedSlugs: ['carrying-capacity-calculator', 'logistic-growth-calculator', 'lotka-volterra-calculator'],
    checks: [
      { inputs: {}, expect: { at: '20', l2: '2,000', l3: '200', l4: '20', l5: '2' } },
      { inputs: { e0: 500000, eff: 15, level: 3 }, expect: { at: '11,250', l2: '75,000', l3: '11,250', l4: '1,687.5', l5: '253.13' } },
      { inputs: { e0: 8000, eff: 8, level: 5 }, expect: { at: '0.33', l2: '640', l3: '51.2', l4: '4.1', l5: '0.33' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
