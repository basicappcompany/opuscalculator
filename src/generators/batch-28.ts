import { numberField, selectField } from '../lib/calc-utils';
import { D, toD, type Dec } from '../lib/decimal';
import { fmtFixed } from '../lib/format';
import { defineCalculator, type Spec } from '../lib/spec';
import { varied } from '../lib/spec-helpers';
import type { CalculatorConfig } from '../lib/types';

/**
 * Catalog batch 28 (classical physics outside chemistry and medicine): contact and friction forces, springs,
 * momentum and collisions, rockets, simple machines, fluid flow, lenses and light at an interface, heat transfer,
 * ideal-gas processes, wave quantities, inductors, electric and magnetic fields, and a few astronomy relations.
 * Every figure is decimal.js arithmetic from textbook formulas with CODATA or SI constants. Tier 3, so none is
 * live until the cohort gate opens.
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
const sel = (name: string, label: string, def: string, options: [string, string][]) => ({
  name,
  label,
  type: 'select' as const,
  default: def,
  unitOptions: options.map(([value, text]) => ({ value, label: text })),
  validator: selectField(options.map(([value]) => value) as [string, ...string[]]),
});
const out = (name: string, label: string, highlight = false) => ({ name, label, format: 'text' as const, ...(highlight ? { highlight: true } : {}) });

const PI = D.acos(-1);
const G0 = D('9.80665');
const C = D('299792458');
const MU0 = D('1.25663706212e-6');
const K_E = D('8.9875517923e9');
const G_NEWTON = D('6.6743e-11');
const R_GAS = D('8.314462618');
const sinDeg = (deg: Dec): Dec => deg.mul(PI).div(180).sin();
const cosDeg = (deg: Dec): Dec => deg.mul(PI).div(180).cos();
const say = (keys: string[], message: string): Record<string, string> => Object.fromEntries(keys.map((k) => [k, message]));
const recip = (x: Dec): Dec => (x.isZero() ? D(0) : D(1).div(x));

/** Light travel time in the largest unit that keeps the number readable. */
const duration = (s: Dec): string => {
  if (s.lt(60)) return `${fmtFixed(s, 3)} seconds`;
  if (s.lt(3600)) return `${fmtFixed(s.div(60), 2)} minutes`;
  if (s.lt(86400)) return `${fmtFixed(s.div(3600), 2)} hours`;
  if (s.lt(31557600)) return `${fmtFixed(s.div(86400), 2)} days`;
  return `${fmtFixed(s.div(31557600), 3)} years`;
};
const DISTANCE_UNIT: Record<string, string> = { km: '1000', au: '149597870700', ly: '9460730472580800', mkm: '1e9' };

export const SPECS: Spec[] = [
  // ---------------------------------------------------------------- forces and contact
  {
    slug: 'normal-force-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Forces',
    title: 'Normal Force Calculator for a Block on a Flat Surface',
    h1: 'Normal Force Calculator',
    metaDescription: 'Find the normal force on a block resting on level ground while a slanted push or pull acts on it, and see whether it stays in contact.',
    about:
      'The normal force is the push a surface returns, perpendicular to itself, to stop an object sinking in. On level ground it equals the weight only when nothing else acts vertically. A rope angled upward lightens the contact, and a push angled downward adds to it. Enter the mass, the applied force, its angle above the horizontal and whether you pull or push. The page shows the weight, the vertical share of the force and the resulting contact force.',
    inputs: [
      num('m', 'Mass (kg)', 18, 0.001, 1000000),
      num('F', 'Applied force (N)', 65, 0, 10000000),
      num('phi', 'Angle from horizontal (degrees)', 30, 0, 90),
      sel('mode', 'Direction of the force', 'pull', [
        ['pull', 'Pulling upward at an angle'],
        ['push', 'Pushing downward at an angle'],
      ]),
    ],
    outputs: [
      out('normal', 'Normal force (N)', true),
      out('weight', 'Weight (N)'),
      out('vert', 'Vertical part of the applied force (N)'),
      out('ratio', 'Normal force as a multiple of weight'),
      out('state', 'Contact'),
    ],
    calculate: (i) => {
      const w = toD(i.m).mul(G0);
      const vert = toD(i.F).mul(sinDeg(toD(i.phi)));
      let n = String(i.mode) === 'push' ? w.plus(vert) : w.minus(vert);
      let state = 'Stays in contact';
      if (n.isNeg()) {
        n = D(0);
        state = 'Lifts off the surface';
      }
      return { normal: fmtFixed(n, 2), weight: fmtFixed(w, 2), vert: fmtFixed(vert, 2), ratio: fmtFixed(n.div(w), 3), state };
    },
    formulaDescription:
      'Weight W = m × 9.80665. The vertical part of the applied force is F × sin(angle). Pulling up: N = W − F sin(angle). Pushing down: N = W + F sin(angle). If the pull would make N negative, the object leaves the surface and N is zero.',
    formulaLatex: 'N = mg \\mp F\\sin\\varphi',
    workedExample:
      'An 18 kg crate weighs 176.52 N. Dragged by a rope 30 degrees above horizontal with 65 N, the vertical part is 32.50 N, so the ground pushes back with 144.02 N, which is 0.816 of the weight. Pushing with the same force downward gives 209.02 N instead.',
    faq: [
      {
        question: 'Why is the normal force not always equal to the weight?',
        answer: 'It matches the weight only when the other vertical forces cancel. Any upward or downward component of an applied force changes it.',
      },
      {
        question: 'Does the normal force matter for friction?',
        answer: 'Yes. Sliding friction is the friction coefficient multiplied by the normal force, so a lighter contact means less friction to overcome.',
      },
      {
        question: 'What does it mean when the page says the object lifts off?',
        answer: 'The upward part of the applied force exceeds the weight, so the surface has nothing left to hold up and the contact force drops to zero.',
      },
    ],
    scenarios: varied(
      'normal-force-calculator',
      7,
      [
        { name: 'm', lo: 3, hi: 240, step: 0.5 },
        { name: 'F', lo: 10, hi: 900, step: 5 },
        { name: 'phi', lo: 5, hi: 80, step: 5 },
      ],
      [{ name: 'mode', options: ['pull', 'push'] }],
      (v) => `${v.m} kg crate ${v.mode} ${v.F} N at ${v.phi}`,
    ),
    introOutputs: ['ratio'],
    relatedSlugs: ['friction-force-calculator', 'inclined-plane-calculator', 'weight-calculator'],
    checks: [
      { inputs: {}, expect: { weight: '176.52', vert: '32.50', normal: '144.02', ratio: '0.816', state: 'Stays in contact' } },
      { inputs: { mode: 'push' }, expect: { weight: '176.52', vert: '32.50', normal: '209.02', ratio: '1.184', state: 'Stays in contact' } },
      { inputs: { F: 300, phi: 60 }, expect: { weight: '176.52', vert: '259.81', normal: '0.00', ratio: '0.000', state: 'Lifts off the surface' } },
      {
        inputs: { m: 2.5, F: 40, phi: 90, mode: 'push' },
        expect: { weight: '24.52', vert: '40.00', normal: '64.52', ratio: '2.632', state: 'Stays in contact' },
      },
      { inputs: { F: 0 }, expect: { weight: '176.52', vert: '0.00', normal: '176.52', ratio: '1.000', state: 'Stays in contact' } },
    ],
  },
  {
    slug: 'friction-coefficient-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Forces',
    title: 'Friction Coefficient Calculator from Force and Normal Force',
    h1: 'Friction Coefficient Calculator',
    metaDescription:
      'Divide a measured friction force by the normal force to get the coefficient of friction and the tilt angle at which a block begins to slide.',
    about:
      'The coefficient of friction summarises how grippy two surfaces are against each other. You find it by pulling a block along a table, reading the pull needed to keep it moving, and dividing that pull by how hard the block presses down. Type both forces in newtons. The page returns the coefficient, the tilt angle at which a block of this material would start slipping on a ramp, and the friction expressed as a share of the load.',
    inputs: [num('f', 'Friction force (N)', 34.5, 0, 100000000), num('n', 'Normal force (N)', 118, 0.001, 100000000)],
    outputs: [out('mu', 'Coefficient of friction', true), out('angle', 'Angle at which it slips (degrees)'), out('pct', 'Friction as percent of normal force')],
    calculate: (i) => {
      const mu = toD(i.f).div(toD(i.n));
      return { mu: fmtFixed(mu, 4), angle: fmtFixed(mu.atan().mul(180).div(PI), 2), pct: fmtFixed(mu.mul(100), 1) };
    },
    formulaDescription: 'μ = F_friction ÷ N. A block on a ramp starts to slide when tan(angle) = μ, so the slipping angle is arctan(μ).',
    formulaLatex: '\\mu = \\dfrac{F_f}{N}, \\quad \\theta = \\arctan\\mu',
    workedExample:
      'A 34.5 N pull keeps a block moving while it presses on the table with 118 N. The coefficient is 34.5 ÷ 118 = 0.2924, which is 29.2 percent of the load, and a ramp of that material would begin to slip at 16.30 degrees.',
    faq: [
      {
        question: 'Can the coefficient be larger than 1?',
        answer: 'Yes. Rubber on dry concrete, or soft tyre compounds on a racing surface, can grip harder than their own load, giving values above one.',
      },
      {
        question: 'Is static the same as kinetic friction?',
        answer:
          'No. The force to start a block moving is usually larger than the force to keep it moving, so the two coefficients differ. Use the matching measurement.',
      },
      {
        question: 'Does contact area change the coefficient?',
        answer: 'In the simple model it does not. The coefficient depends on the two materials and their condition, not on how much surface touches.',
      },
    ],
    scenarios: varied(
      'friction-coefficient-calculator',
      7,
      [
        { name: 'f', lo: 2, hi: 480, step: 0.5 },
        { name: 'n', lo: 20, hi: 900, step: 0.5 },
      ],
      [],
      (v) => `drag ${v.f} over ${v.n}`,
    ),
    introOutputs: ['angle'],
    relatedSlugs: ['friction-force-calculator', 'normal-force-calculator', 'inclined-plane-calculator'],
    checks: [
      { inputs: {}, expect: { mu: '0.2924', angle: '16.30', pct: '29.2' } },
      { inputs: { f: 20, n: 20 }, expect: { mu: '1.0000', angle: '45.00', pct: '100.0' } },
      { inputs: { f: 3.2, n: 96.5 }, expect: { mu: '0.0332', angle: '1.90', pct: '3.3' } },
      { inputs: { f: 250, n: 180 }, expect: { mu: '1.3889', angle: '54.25', pct: '138.9' } },
    ],
  },

  // ---------------------------------------------------------------- springs
  {
    slug: 'spring-mass-period-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Waves',
    title: 'Spring-Mass Oscillation Period and Frequency Calculator',
    h1: 'Spring-Mass Oscillation Calculator',
    metaDescription:
      'Find the period, frequency, angular frequency, top speed and peak acceleration of a mass bouncing on a spring from its mass, stiffness and amplitude.',
    about:
      'A weight hanging from a spring, or sliding on a frictionless track while attached to one, swings back and forth in simple harmonic motion. The rhythm depends only on the mass and the spring stiffness, not on how far it is pulled. Enter the mass, the spring constant and the amplitude of the swing. The page gives the time for one full cycle, how many cycles fit in a second, and the maximum speed and acceleration reached during each one.',
    inputs: [num('m', 'Mass (kg)', 0.45, 0.0001, 100000), num('k', 'Spring constant (N/m)', 120, 0.001, 10000000), num('a', 'Amplitude (cm)', 8, 0.01, 10000)],
    outputs: [
      out('T', 'Period (s)', true),
      out('f', 'Frequency (Hz)'),
      out('w', 'Angular frequency (rad/s)'),
      out('vmax', 'Maximum speed (m/s)'),
      out('amax', 'Maximum acceleration (m/s2)'),
    ],
    calculate: (i) => {
      const w = toD(i.k).div(toD(i.m)).sqrt();
      const period = PI.mul(2).div(w);
      const amp = toD(i.a).div(100);
      return {
        T: fmtFixed(period, 4),
        f: fmtFixed(D(1).div(period), 3),
        w: fmtFixed(w, 3),
        vmax: fmtFixed(amp.mul(w), 3),
        amax: fmtFixed(amp.mul(w.pow(2)), 3),
      };
    },
    formulaDescription: 'ω = √(k ÷ m), period T = 2π ÷ ω, frequency f = 1 ÷ T. With amplitude A the top speed is A × ω and the peak acceleration is A × ω².',
    formulaLatex: 'T = 2\\pi\\sqrt{\\dfrac{m}{k}}',
    workedExample:
      'A 0.45 kg mass on a 120 N/m spring has ω = √(120 ÷ 0.45) = 16.330 rad/s. One cycle takes 0.3848 s, so the frequency is 2.599 Hz. With an 8 cm amplitude the top speed is 1.306 m/s and the peak acceleration 21.333 m/s2.',
    faq: [
      {
        question: 'Does the amplitude change the period?',
        answer: 'Not for an ideal spring. A bigger swing travels farther but also moves faster, so each cycle takes the same time.',
      },
      {
        question: 'What happens if I hang the mass vertically?',
        answer: 'Gravity only shifts the rest position lower. The period stays 2π√(m/k), because the spring force still grows linearly with stretch.',
      },
      {
        question: 'How do I get a longer period?',
        answer: 'Add mass or use a softer spring. The period grows with the square root of the mass and shrinks with the square root of stiffness.',
      },
    ],
    scenarios: varied(
      'spring-mass-period-calculator',
      7,
      [
        { name: 'm', lo: 0.05, hi: 18, step: 0.05 },
        { name: 'k', lo: 8, hi: 2400, step: 4 },
        { name: 'a', lo: 1, hi: 40, step: 0.5 },
      ],
      [],
      (v) => `bob ${v.m} spring ${v.k} swing ${v.a}`,
    ),
    introOutputs: ['T'],
    relatedSlugs: ['hookes-law-calculator', 'spring-combination-calculator', 'pendulum-period-calculator'],
    checks: [
      { inputs: {}, expect: { T: '0.3848', f: '2.599', w: '16.330', vmax: '1.306', amax: '21.333' } },
      { inputs: { m: 1, k: 39.4784176 }, expect: { T: '1.0000', f: '1.000', w: '6.283', vmax: '0.503', amax: '3.158' } },
      { inputs: { m: 12, k: 3500, a: 2.5 }, expect: { T: '0.3679', f: '2.718', w: '17.078', vmax: '0.427', amax: '7.292' } },
      { inputs: { m: 0.02, k: 15, a: 30 }, expect: { T: '0.2294', f: '4.359', w: '27.386', vmax: '8.216', amax: '225.000' } },
    ],
  },
  {
    slug: 'spring-combination-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Forces',
    title: 'Springs in Series and Parallel Calculator',
    h1: 'Springs in Series and Parallel Calculator',
    metaDescription: 'Combine three springs into one equivalent stiffness, in series or in parallel, and see how far each arrangement stretches under a load.',
    about:
      'Springs can be hooked end to end or side by side, and the two layouts behave in opposite ways. End to end, the chain is softer than its softest member because the same pull passes through each one. Side by side, the load is shared and the stiffnesses simply add. Enter three spring constants and a hanging load. The page lists both equivalent stiffnesses and the resulting stretch for each layout in centimetres.',
    inputs: [
      num('k1', 'Spring 1 stiffness (N/m)', 150, 0.001, 10000000),
      num('k2', 'Spring 2 stiffness (N/m)', 300, 0.001, 10000000),
      num('k3', 'Spring 3 stiffness (N/m)', 600, 0.001, 10000000),
      num('load', 'Load (N)', 40, 0, 10000000),
    ],
    outputs: [
      out('series', 'Equivalent stiffness in series (N/m)', true),
      out('parallel', 'Equivalent stiffness in parallel (N/m)'),
      out('xs', 'Stretch in series (cm)'),
      out('xp', 'Stretch in parallel (cm)'),
    ],
    calculate: (i) => {
      const [k1, k2, k3, load] = [i.k1, i.k2, i.k3, i.load].map(toD);
      const series = D(1).div(D(1).div(k1).plus(D(1).div(k2)).plus(D(1).div(k3)));
      const parallel = k1.plus(k2).plus(k3);
      return {
        series: fmtFixed(series, 2),
        parallel: fmtFixed(parallel, 2),
        xs: fmtFixed(load.div(series).mul(100), 2),
        xp: fmtFixed(load.div(parallel).mul(100), 2),
      };
    },
    formulaDescription: 'In series 1 ÷ k = 1 ÷ k1 + 1 ÷ k2 + 1 ÷ k3. In parallel k = k1 + k2 + k3. The stretch under a load is x = F ÷ k.',
    formulaLatex: '\\dfrac{1}{k_s} = \\sum \\dfrac{1}{k_i}, \\quad k_p = \\sum k_i',
    workedExample:
      'Springs of 150, 300 and 600 N/m in series give 1 ÷ (0.006667 + 0.003333 + 0.001667) = 85.71 N/m, stretching 46.67 cm under 40 N. Side by side they add to 1,050.00 N/m and stretch only 3.81 cm.',
    faq: [
      {
        question: 'Why is a series chain softer than any single spring?',
        answer: 'Each spring carries the full load and stretches by its own share, and the stretches add up, so the chain gives more for the same force.',
      },
      {
        question: 'Which layout do vehicle suspensions use?',
        answer: 'Mostly parallel arrangements, so the stiffness adds. Series stacks appear when a designer wants a long, soft travel from a short unit.',
      },
      {
        question: 'Does this assume the springs are weightless?',
        answer: 'Yes. Spring mass is ignored, and so is any stretch beyond the linear range of Hooke law.',
      },
    ],
    scenarios: varied(
      'spring-combination-calculator',
      7,
      [
        { name: 'k1', lo: 20, hi: 900, step: 5 },
        { name: 'k2', lo: 30, hi: 1500, step: 5 },
        { name: 'k3', lo: 50, hi: 2600, step: 10 },
        { name: 'load', lo: 5, hi: 380, step: 5 },
      ],
      [],
      (v) => `trio ${v.k1}/${v.k2}/${v.k3} hang ${v.load}`,
    ),
    introOutputs: ['series'],
    relatedSlugs: ['hookes-law-calculator', 'spring-mass-period-calculator', 'capacitor-combination-calculator'],
    checks: [
      { inputs: {}, expect: { series: '85.71', parallel: '1,050.00', xs: '46.67', xp: '3.81' } },
      { inputs: { k1: 100, k2: 100, k3: 100, load: 30 }, expect: { series: '33.33', parallel: '300.00', xs: '90.00', xp: '10.00' } },
      { inputs: { k1: 2.5, k2: 80, k3: 410, load: 7 }, expect: { series: '2.41', parallel: '492.50', xs: '290.46', xp: '1.42' } },
      { inputs: { k1: 1200, k2: 900, k3: 450, load: 1500 }, expect: { series: '240.00', parallel: '2,550.00', xs: '625.00', xp: '58.82' } },
    ],
  },

  // ---------------------------------------------------------------- momentum, collisions, rockets
  {
    slug: 'angular-momentum-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Rotation',
    title: 'Angular Momentum of a Moving Particle Calculator',
    h1: 'Angular Momentum Calculator',
    metaDescription: 'Compute the angular momentum of a point mass moving past a pivot from its mass, speed, distance and the angle between them.',
    about:
      'A body moving past a point carries angular momentum about that point, even if it travels in a straight line. The value grows with the mass, the speed and the lever arm, and it is largest when the motion is perpendicular to the line from the pivot. Enter the mass, speed, distance from the pivot and the angle between the position and velocity directions. The page reports the angular momentum, the equivalent moment of inertia and the angular rate about the pivot.',
    inputs: [
      num('m', 'Mass (kg)', 0.8, 0.0001, 100000000),
      num('v', 'Speed (m/s)', 14, 0, 100000),
      num('r', 'Distance from pivot (m)', 2.5, 0.0001, 10000000),
      num('ang', 'Angle between position and velocity (degrees)', 70, 0, 180),
    ],
    outputs: [out('L', 'Angular momentum (kg m2/s)', true), out('I', 'Moment of inertia m r2 (kg m2)'), out('w', 'Angular rate about the pivot (rad/s)')],
    calculate: (i) => {
      const [m, v, r] = [i.m, i.v, i.r].map(toD);
      const L = m
        .mul(v)
        .mul(r)
        .mul(sinDeg(toD(i.ang)));
      const inertia = m.mul(r.pow(2));
      return { L: fmtFixed(L, 3), I: fmtFixed(inertia, 3), w: fmtFixed(L.div(inertia), 3) };
    },
    formulaDescription:
      'L = m × v × r × sin(angle). The same quantity equals I × ω with I = m r², so ω = L ÷ (m r²). The angle is measured between the position vector and the velocity.',
    formulaLatex: 'L = m\\,v\\,r\\sin\\theta',
    workedExample:
      'A 0.8 kg ball moving at 14 m/s, 2.5 m from the pivot with 70 degrees between the two directions, has L = 0.8 × 14 × 2.5 × 0.9397 = 26.311 kg m2/s. Its m r2 is 5.000 kg m2, so it sweeps around the pivot at 5.262 rad/s.',
    faq: [
      {
        question: 'Can a straight-line mover have angular momentum?',
        answer: 'Yes. Angular momentum depends on the chosen point. A car passing a lamp post has some about that post, which stays constant if no force acts.',
      },
      {
        question: 'Why is it zero at 0 or 180 degrees?',
        answer: 'Then the motion points straight toward or away from the pivot, so there is no sideways component and no swirl around it.',
      },
      {
        question: 'Is angular momentum conserved?',
        answer: 'It is whenever no outside torque acts, which is why a skater spins faster on pulling in their arms.',
      },
    ],
    scenarios: varied(
      'angular-momentum-calculator',
      7,
      [
        { name: 'm', lo: 0.1, hi: 2400, step: 0.05 },
        { name: 'v', lo: 1, hi: 90, step: 0.5 },
        { name: 'r', lo: 0.3, hi: 140, step: 0.1 },
        { name: 'ang', lo: 15, hi: 165, step: 5 },
      ],
      [],
      (v) => `pass ${v.m}/${v.v}/${v.r}/${v.ang}`,
    ),
    introOutputs: ['w'],
    relatedSlugs: ['moment-of-inertia-calculator', 'angular-velocity-calculator', 'momentum-calculator'],
    checks: [
      { inputs: {}, expect: { L: '26.311', I: '5.000', w: '5.262' } },
      { inputs: { ang: 90 }, expect: { L: '28.000', I: '5.000', w: '5.600' } },
      { inputs: { m: 1500, v: 29.5, r: 60, ang: 35 }, expect: { L: '1,522,845.439', I: '5,400,000.000', w: '0.282' } },
      { inputs: { m: 0.15, v: 40, r: 0.9, ang: 0 }, expect: { L: '0.000', I: '0.122', w: '0.000' } },
      { inputs: { ang: 180 }, expect: { L: '0.000', I: '5.000', w: '0.000' } },
    ],
  },
  {
    slug: 'perfectly-inelastic-collision-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Energy and work',
    title: 'Perfectly Inelastic Collision Calculator: Final Speed and Energy Lost',
    h1: 'Perfectly Inelastic Collision Calculator',
    metaDescription: 'Find the shared final velocity when two bodies stick together on impact, plus the kinetic energy before, after and lost.',
    about:
      'Railway wagons that couple on impact, a dart sticking into a melon and a crash where two cars crumple together all end with the bodies travelling as one lump. Total push is preserved but the lump moves slower than the faster body did, and the missing movement energy is spent crushing metal and warming it. Use a minus sign for a body heading the other way. Results show the lump speed and an account of the energy in kilojoules.',
    inputs: [
      num('m1', 'Mass 1 (kg)', 1200, 0.0001, 100000000),
      num('v1', 'Velocity 1 (m/s)', 18, -100000, 100000),
      num('m2', 'Mass 2 (kg)', 950, 0.0001, 100000000),
      num('v2', 'Velocity 2 (m/s)', -4, -100000, 100000),
    ],
    outputs: [
      out('v', 'Joint velocity after impact (m/s)', true),
      out('ke0', 'Kinetic energy before (kJ)'),
      out('ke1', 'Kinetic energy after (kJ)'),
      out('lost', 'Energy lost (kJ)'),
      out('pct', 'Share of energy lost (%)'),
    ],
    calculate: (i) => {
      const [m1, v1, m2, v2] = [i.m1, i.v1, i.m2, i.v2].map(toD);
      const v = m1.mul(v1).plus(m2.mul(v2)).div(m1.plus(m2));
      const ke0 = m1
        .mul(v1.pow(2))
        .plus(m2.mul(v2.pow(2)))
        .div(2);
      const ke1 = m1.plus(m2).mul(v.pow(2)).div(2);
      const lost = ke0.minus(ke1);
      return {
        v: fmtFixed(v, 3),
        ke0: fmtFixed(ke0.div(1000), 2),
        ke1: fmtFixed(ke1.div(1000), 2),
        lost: fmtFixed(lost.div(1000), 2),
        pct: ke0.isZero() ? '0.00' : fmtFixed(lost.div(ke0).mul(100), 2),
      };
    },
    formulaDescription:
      'v = (m1 v1 + m2 v2) ÷ (m1 + m2). Kinetic energy before = ½ m1 v1² + ½ m2 v2²; after = ½ (m1 + m2) v². The difference is lost to heat, sound and deformation.',
    formulaLatex: 'v_f = \\dfrac{m_1 v_1 + m_2 v_2}{m_1 + m_2}',
    workedExample:
      'A 1,200 kg van at 18 m/s meets a 950 kg van at −4 m/s and they lock. Momentum 21,600 − 3,800 = 17,800 over 2,150 kg gives 8.279 m/s. Energy falls from 202.00 kJ to 73.68 kJ, so 128.32 kJ, or 63.52 percent, is lost.',
    faq: [
      {
        question: 'Why is energy lost but momentum is not?',
        answer: 'Momentum is conserved when no outside force acts. Energy changes form, and the locked bodies cannot hand it back as motion.',
      },
      {
        question: 'When is the loss total?',
        answer: 'When the bodies carry equal and opposite momentum, they stop completely and all the kinetic energy is lost.',
      },
      {
        question: 'How does this differ from an elastic collision?',
        answer:
          'In an elastic one the bodies bounce apart and the kinetic energy stays the same. Here they stay together and the largest possible share is lost.',
      },
    ],
    scenarios: varied(
      'perfectly-inelastic-collision-calculator',
      7,
      [
        { name: 'm1', lo: 40, hi: 9000, step: 10 },
        { name: 'v1', lo: 2, hi: 40, step: 0.5 },
        { name: 'm2', lo: 30, hi: 7000, step: 10 },
        { name: 'v2', lo: -25, hi: 12, step: 0.5 },
      ],
      [],
      (v) => `lock ${v.m1}@${v.v1} and ${v.m2}@${v.v2}`,
    ),
    introOutputs: ['pct'],
    relatedSlugs: ['elastic-collision-calculator', 'momentum-calculator', 'kinetic-energy-calculator'],
    checks: [
      { inputs: {}, expect: { v: '8.279', ke0: '202.00', ke1: '73.68', lost: '128.32', pct: '63.52' } },
      { inputs: { m1: 5, v1: 3, m2: 5, v2: -3 }, expect: { v: '0.000', ke0: '0.05', ke1: '0.00', lost: '0.05', pct: '100.00' } },
      { inputs: { m1: 40, v1: 7.5, m2: 2200, v2: 0 }, expect: { v: '0.134', ke0: '1.13', ke1: '0.02', lost: '1.10', pct: '98.21' } },
      { inputs: { m1: 0.3, v1: -12, m2: 0.9, v2: 5 }, expect: { v: '0.750', ke0: '0.03', ke1: '0.00', lost: '0.03', pct: '98.97' } },
    ],
  },
  {
    slug: 'rocket-equation-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Energy and work',
    title: 'Rocket Equation Calculator: Delta-v from Mass Ratio',
    h1: 'Rocket Equation Calculator',
    metaDescription: 'Use the Tsiolkovsky rocket equation to find the velocity change from exhaust speed and the loaded and empty masses.',
    about:
      'A rocket gains speed by throwing mass backward, and the ideal speed gain follows from just three numbers: how fast the exhaust leaves, the mass at lift-off and the mass once the propellant is burned. Because the relation is logarithmic, doubling the fuel does not double the speed gain. Enter the exhaust velocity and both masses. The page returns the velocity change, the mass ratio, the share of the vehicle that was propellant and the specific impulse in seconds.',
    inputs: [
      num('ve', 'Exhaust velocity (m/s)', 3100, 1, 100000),
      num('m0', 'Initial mass with propellant (kg)', 54000, 0.001, 100000000000),
      num('mf', 'Final mass, propellant burned (kg)', 21500, 0.001, 100000000000),
    ],
    outputs: [
      out('dv', 'Velocity change (m/s)', true),
      out('ratio', 'Mass ratio'),
      out('frac', 'Propellant share of initial mass (%)'),
      out('isp', 'Specific impulse (s)'),
    ],
    calculate: (i) => {
      const [ve, m0, mf] = [i.ve, i.m0, i.mf].map(toD);
      if (mf.gt(m0)) return say(['dv', 'ratio', 'frac', 'isp'], 'Final mass must not exceed the initial mass');
      return {
        dv: fmtFixed(ve.mul(m0.div(mf).ln()), 1),
        ratio: fmtFixed(m0.div(mf), 4),
        frac: fmtFixed(m0.minus(mf).div(m0).mul(100), 2),
        isp: fmtFixed(ve.div(G0), 1),
      };
    },
    formulaDescription:
      'Δv = v_e × ln(m0 ÷ mf). Specific impulse Isp = v_e ÷ 9.80665. Gravity, drag and steering losses are not included, so real flights need more.',
    formulaLatex: '\\Delta v = v_e \\ln\\dfrac{m_0}{m_f}',
    workedExample:
      'With v_e = 3,100 m/s, a start mass of 54,000 kg and a burnt-out mass of 21,500 kg, the mass ratio is 2.5116 and Δv = 3,100 × ln 2.5116 = 2,854.9 m/s. Propellant is 60.19 percent of the start mass and Isp is 316.1 s.',
    faq: [
      {
        question: 'Why is more fuel not proportionally better?',
        answer:
          'Extra fuel must itself be accelerated, so each added kilogram buys less speed than the one before it. This is the tyranny of the rocket equation.',
      },
      {
        question: 'Is the result the speed the rocket reaches?',
        answer:
          'It is the ideal velocity change in empty space. Reaching orbit also needs to cover gravity and air-drag losses, typically a couple of kilometres per second.',
      },
      {
        question: 'How do stages help?',
        answer: 'Dropping empty tanks lowers the final mass for the next burn, so the logarithms of each stage add up to more than one big stage could give.',
      },
    ],
    scenarios: varied(
      'rocket-equation-calculator',
      7,
      [
        { name: 've', lo: 1800, hi: 4600, step: 50 },
        { name: 'm0', lo: 800, hi: 480000, step: 100 },
        { name: 'mf', lo: 150, hi: 90000, step: 50 },
      ],
      [],
      (v) => `burn ${v.ve} from ${v.m0} to ${v.mf}`,
    ),
    introOutputs: ['dv'],
    relatedSlugs: ['escape-velocity-calculator', 'momentum-calculator', 'impulse-calculator'],
    checks: [
      { inputs: {}, expect: { dv: '2,854.9', ratio: '2.5116', frac: '60.19', isp: '316.1' } },
      { inputs: { ve: 4400, m0: 1000, mf: 500 }, expect: { dv: '3,049.8', ratio: '2.0000', frac: '50.00', isp: '448.7' } },
      { inputs: { ve: 2500, m0: 120, mf: 119 }, expect: { dv: '20.9', ratio: '1.0084', frac: '0.83', isp: '254.9' } },
      { inputs: { ve: 9800, m0: 5000000.0, mf: 400000.0 }, expect: { dv: '24,752.1', ratio: '12.5000', frac: '92.00', isp: '999.3' } },
    ],
  },
  {
    slug: 'ballistic-pendulum-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Energy and work',
    title: 'Ballistic Pendulum Calculator: Projectile Speed from the Swing Height',
    h1: 'Ballistic Pendulum Calculator',
    metaDescription: 'Recover the speed of a bullet from the mass of the block it embeds in and the height the block swings up.',
    about:
      'A ballistic pendulum measures a projectile speed that is too fast to time directly. The bullet lodges in a hanging block, and the pair swings upward. Energy conservation during the swing gives the speed just after impact, and momentum conservation during the impact gives the bullet speed. Enter the bullet mass in grams, the block mass in kilograms and the rise in centimetres to get the speed, the bullet energy and how much is lost.',
    inputs: [
      num('mb', 'Bullet mass (g)', 12, 0.01, 100000),
      num('M', 'Block mass (kg)', 2.4, 0.001, 100000),
      num('h', 'Rise of the block (cm)', 9.5, 0.01, 100000),
    ],
    outputs: [
      out('v', 'Bullet speed before impact (m/s)', true),
      out('vb', 'Speed of block and bullet just after (m/s)'),
      out('ke', 'Kinetic energy of the bullet (J)'),
      out('lost', 'Energy lost in the impact (%)'),
    ],
    calculate: (i) => {
      const mb = toD(i.mb).div(1000);
      const block = toD(i.M);
      const vb = G0.mul(2).mul(toD(i.h).div(100)).sqrt();
      const v = mb.plus(block).div(mb).mul(vb);
      return {
        v: fmtFixed(v, 1),
        vb: fmtFixed(vb, 3),
        ke: fmtFixed(mb.mul(v.pow(2)).div(2), 1),
        lost: fmtFixed(
          D(1)
            .minus(mb.div(mb.plus(block)))
            .mul(100),
          2,
        ),
      };
    },
    formulaDescription: 'Just after impact v′ = √(2 g h). Momentum conservation gives v = (m + M) ÷ m × v′. The fraction of energy lost is 1 − m ÷ (m + M).',
    formulaLatex: 'v = \\dfrac{m+M}{m}\\sqrt{2gh}',
    workedExample:
      'A 12 g bullet buries itself in a 2.4 kg block that rises 9.5 cm. The block leaves at √(2 × 9.80665 × 0.095) = 1.365 m/s, so the bullet moved at 201 × 1.365 = 274.4 m/s with 451.7 J of energy, and 99.50 percent of it vanished in the impact.',
    faq: [
      {
        question: 'Why can I not use energy conservation for the whole event?',
        answer: 'The bullet lodging in the block is violently inelastic, so most energy turns to heat. Only the swing afterward conserves mechanical energy.',
      },
      {
        question: 'Does the pendulum string length matter?',
        answer: 'Only through the height gained. If you measure the rise directly, the length drops out of the calculation.',
      },
      {
        question: 'Why is nearly all the energy lost?',
        answer: 'When the block is much heavier than the bullet, almost all the bullet energy is spent deforming material and heating it.',
      },
    ],
    scenarios: varied(
      'ballistic-pendulum-calculator',
      7,
      [
        { name: 'mb', lo: 2, hi: 60, step: 0.5 },
        { name: 'M', lo: 0.4, hi: 18, step: 0.1 },
        { name: 'h', lo: 0.8, hi: 30, step: 0.1 },
      ],
      [],
      (v) => `slug ${v.mb} g in ${v.M} kg rises ${v.h}`,
    ),
    introOutputs: ['v'],
    relatedSlugs: ['perfectly-inelastic-collision-calculator', 'pendulum-period-calculator', 'kinetic-energy-calculator'],
    checks: [
      { inputs: {}, expect: { vb: '1.365', v: '274.4', ke: '451.7', lost: '99.50' } },
      { inputs: { mb: 9, M: 0.5, h: 6 }, expect: { vb: '1.085', v: '61.4', ke: '16.9', lost: '98.23' } },
      { inputs: { mb: 45, M: 14, h: 21.5 }, expect: { vb: '2.053', v: '640.9', ke: '9,242.5', lost: '99.68' } },
      { inputs: { mb: 3.5, M: 1.2, h: 1 }, expect: { vb: '0.443', v: '152.3', ke: '40.6', lost: '99.71' } },
    ],
  },
  {
    slug: 'work-energy-theorem-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Energy and work',
    title: 'Work-Energy Theorem Calculator: Final Speed After Net Work',
    h1: 'Work-Energy Theorem Calculator',
    metaDescription: 'Apply the work-energy theorem to find the final speed of an object from its mass, starting speed and the net work done on it.',
    about:
      'The work-energy theorem says the net work done on an object equals the change in its kinetic energy. Positive work speeds it up and negative work, such as braking, slows it down. Enter the mass, the speed at the start and the total work in joules. The page gives the energy before and after and the speed at the end in metres per second and kilometres per hour, and it warns when the braking work is enough to stop the object first.',
    inputs: [
      num('m', 'Mass (kg)', 850, 0.0001, 1000000000),
      num('v0', 'Initial speed (m/s)', 12, 0, 1000000),
      num('w', 'Net work (J)', 45000, -1000000000000, 1000000000000),
    ],
    outputs: [
      out('v', 'Final speed (m/s)', true),
      out('kmh', 'Final speed (km/h)'),
      out('ke0', 'Initial kinetic energy (J)'),
      out('ke1', 'Final kinetic energy (J)'),
    ],
    calculate: (i) => {
      const [m, v0, w] = [i.m, i.v0, i.w].map(toD);
      const ke0 = m.mul(v0.pow(2)).div(2);
      const ke1 = ke0.plus(w);
      if (ke1.isNeg()) {
        const stop = 'Stops before the work is finished';
        return { v: stop, kmh: stop, ke0: fmtFixed(ke0, 1), ke1: stop };
      }
      const v = ke1.mul(2).div(m).sqrt();
      return { v: fmtFixed(v, 3), kmh: fmtFixed(v.mul('3.6'), 2), ke0: fmtFixed(ke0, 1), ke1: fmtFixed(ke1, 1) };
    },
    formulaDescription:
      'W_net = ΔKE = ½ m v² − ½ m v0². Solving for the final speed gives v = √(2 × (½ m v0² + W_net) ÷ m), provided the energy stays above zero.',
    formulaLatex: 'W_{net} = \\tfrac{1}{2}mv^{2} - \\tfrac{1}{2}mv_0^{2}',
    workedExample:
      'An 850 kg car at 12 m/s holds 61,200.0 J of kinetic energy. After 45,000 J of net work it holds 106,200.0 J, so v = √(2 × 106,200 ÷ 850) = 15.808 m/s, or 56.91 km/h.',
    faq: [
      {
        question: 'What counts as net work?',
        answer: 'The sum of the work done by every force, including friction and drag, which do negative work. Forces perpendicular to motion do none.',
      },
      {
        question: 'What if the work is negative and large?',
        answer:
          'If it exceeds the starting kinetic energy the object stops before the work is finished, and the page reports that instead of an impossible speed.',
      },
      {
        question: 'Does the theorem apply to variable forces?',
        answer: 'Yes. Net work is the integral of force over distance, and it still equals the change in kinetic energy.',
      },
    ],
    scenarios: varied(
      'work-energy-theorem-calculator',
      7,
      [
        { name: 'm', lo: 0.05, hi: 3200, step: 0.05 },
        { name: 'v0', lo: 0.5, hi: 45, step: 0.5 },
        { name: 'w', lo: 40, hi: 800000, step: 20 },
      ],
      [],
      (v) => `body ${v.m} start ${v.v0} adds ${v.w}`,
    ),
    introOutputs: ['kmh'],
    relatedSlugs: ['work-calculator', 'kinetic-energy-calculator', 'stopping-distance-calculator'],
    checks: [
      { inputs: {}, expect: { ke0: '61,200.0', ke1: '106,200.0', v: '15.808', kmh: '56.91' } },
      { inputs: { w: 0 }, expect: { ke0: '61,200.0', ke1: '61,200.0', v: '12.000', kmh: '43.20' } },
      { inputs: { m: 0.145, v0: 38, w: -60 }, expect: { ke0: '104.7', ke1: '44.7', v: '24.828', kmh: '89.38' } },
      {
        inputs: { m: 70, v0: 6, w: -3000 },
        expect: { ke0: '1,260.0', ke1: 'Stops before the work is finished', v: 'Stops before the work is finished', kmh: 'Stops before the work is finished' },
      },
      { inputs: { m: 2000, v0: 0, w: 1200000.0 }, expect: { ke0: '0.0', ke1: '1,200,000.0', v: '34.641', kmh: '124.71' } },
    ],
  },

  // ---------------------------------------------------------------- machines and fluids
  {
    slug: 'wheel-and-axle-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Machines',
    title: 'Wheel and Axle Calculator: Mechanical Advantage and Effort',
    h1: 'Wheel and Axle Calculator',
    metaDescription: 'Work out the ideal and real mechanical advantage of a wheel and axle and the effort needed to move a load, allowing for friction losses.',
    about:
      'A wheel and axle is a large wheel fixed to a smaller shaft, like a windlass, a door knob or a screwdriver handle. A small force at the rim turns the shaft against a bigger load because the rim moves a longer distance. Enter the wheel radius, the axle radius, the load and an efficiency to allow for friction. The page returns the ideal and actual mechanical advantage with the effort each would need at the rim.',
    inputs: [
      num('R', 'Wheel radius (cm)', 36, 0.01, 100000),
      num('r', 'Axle radius (cm)', 4.5, 0.01, 100000),
      num('load', 'Load at the axle (N)', 500, 0, 1000000000),
      num('eff', 'Efficiency (%)', 85, 1, 100),
    ],
    outputs: [
      out('ma', 'Ideal mechanical advantage', true),
      out('ama', 'Actual mechanical advantage'),
      out('ideal', 'Ideal effort at the rim (N)'),
      out('real', 'Real effort at the rim (N)'),
    ],
    calculate: (i) => {
      const ma = toD(i.R).div(toD(i.r));
      const load = toD(i.load);
      const actual = ma.mul(toD(i.eff)).div(100);
      return { ma: fmtFixed(ma, 3), ama: fmtFixed(actual, 3), ideal: fmtFixed(load.div(ma), 2), real: fmtFixed(load.div(actual), 2) };
    },
    formulaDescription: 'Ideal mechanical advantage = wheel radius ÷ axle radius. Actual = ideal × efficiency. Effort = load ÷ mechanical advantage.',
    formulaLatex: 'MA = \\dfrac{R}{r}, \\quad F_{effort} = \\dfrac{F_{load}}{MA}',
    workedExample:
      'A 36 cm wheel on a 4.5 cm axle has an ideal advantage of 8.000. Lifting a 500 N load takes 62.50 N in theory. At 85 percent efficiency the actual advantage is 6.800 and the real effort is 73.53 N.',
    faq: [
      {
        question: 'What do I give up in exchange for the lower force?',
        answer: 'Distance. The rim must travel R ÷ r times farther than the load moves, so the work in and the work out stay equal in the ideal case.',
      },
      {
        question: 'Can the advantage be below one?',
        answer: 'Yes. If the axle is the driving part and the wheel the load, as in a bicycle crank turning a wheel, speed is gained and force is lost.',
      },
      {
        question: 'Where does the efficiency come from?',
        answer: 'It reflects bearing friction and rope stiffness. A well-lubricated windlass may reach 90 percent, while a worn one is much lower.',
      },
    ],
    scenarios: varied(
      'wheel-and-axle-calculator',
      7,
      [
        { name: 'R', lo: 8, hi: 90, step: 0.5 },
        { name: 'r', lo: 1, hi: 7, step: 0.25 },
        { name: 'load', lo: 40, hi: 3200, step: 10 },
        { name: 'eff', lo: 55, hi: 98, step: 1 },
      ],
      [],
      (v) => `drum ${v.R}:${v.r} hoist ${v.load} at ${v.eff}`,
    ),
    introOutputs: ['real'],
    relatedSlugs: ['lever-calculator', 'pulley-system-calculator', 'gear-ratio-calculator'],
    checks: [
      { inputs: {}, expect: { ma: '8.000', ama: '6.800', ideal: '62.50', real: '73.53' } },
      { inputs: { eff: 100 }, expect: { ma: '8.000', ama: '8.000', ideal: '62.50', real: '62.50' } },
      { inputs: { R: 60, r: 1.5, load: 2400, eff: 62.5 }, expect: { ma: '40.000', ama: '25.000', ideal: '60.00', real: '96.00' } },
      { inputs: { R: 12, r: 10, load: 80, eff: 90 }, expect: { ma: '1.200', ama: '1.080', ideal: '66.67', real: '74.07' } },
    ],
  },
  {
    slug: 'torricelli-law-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Fluids',
    title: "Torricelli's Law Calculator: Speed and Flow from a Tank Hole",
    h1: 'Torricelli Law Calculator',
    metaDescription:
      'Find the speed of liquid leaving a hole in the side of a tank and the flow rate, using the depth above the hole and a discharge coefficient.',
    about:
      'When liquid drains through a small hole below the surface, it leaves at the speed a stone would reach after falling the same depth. This is Torricelli law, and it follows from energy conservation. Real jets are a little narrower and slower than the ideal one, which is captured by a discharge coefficient. Enter the depth above the hole, the hole diameter in millimetres and the coefficient. The page gives the exit speed and the flow in litres per second.',
    inputs: [
      num('h', 'Depth above the hole (m)', 3.2, 0.001, 10000),
      num('dia', 'Hole diameter (mm)', 12, 0.1, 10000),
      num('cd', 'Discharge coefficient', 0.62, 0.01, 1),
    ],
    outputs: [out('v', 'Exit speed (m/s)', true), out('ideal', 'Ideal flow rate (L/s)'), out('real', 'Flow rate with the coefficient (L/s)')],
    calculate: (i) => {
      const v = G0.mul(2).mul(toD(i.h)).sqrt();
      const area = PI.mul(toD(i.dia).div(2000).pow(2));
      const flow = area.mul(v).mul(1000);
      return { v: fmtFixed(v, 3), ideal: fmtFixed(flow, 3), real: fmtFixed(flow.mul(toD(i.cd)), 3) };
    },
    formulaDescription:
      'v = √(2 g h). Ideal flow Q = A × v, with A = π (d ÷ 2)². The measured flow is Cd × A × v, where Cd is about 0.6 for a sharp-edged hole and up to 0.97 for a rounded nozzle.',
    formulaLatex: 'v = \\sqrt{2gh}, \\quad Q = C_d A v',
    workedExample:
      'Water 3.2 m above a 12 mm hole leaves at √(2 × 9.80665 × 3.2) = 7.922 m/s. The hole area is 1.131 × 10⁻⁴ m2, so the ideal flow is 0.896 L/s and with Cd = 0.62 it is 0.556 L/s.',
    faq: [
      {
        question: 'Does the density of the liquid matter?',
        answer: 'No. Heavier liquid has more pressure at depth but also more inertia, and the two cancel, so the exit speed depends only on the depth.',
      },
      {
        question: 'Why is the real flow smaller?',
        answer: 'The jet contracts just outside the hole to a narrower section, and friction takes a little energy, so the coefficient is always below one.',
      },
      {
        question: 'Does the speed stay constant as the tank drains?',
        answer: 'No. It falls as the level drops, so this page describes one instant for the depth you enter.',
      },
    ],
    scenarios: varied(
      'torricelli-law-calculator',
      7,
      [
        { name: 'h', lo: 0.3, hi: 24, step: 0.1 },
        { name: 'dia', lo: 3, hi: 60, step: 0.5 },
        { name: 'cd', lo: 0.55, hi: 0.98, step: 0.01 },
      ],
      [],
      (v) => `hole ${v.dia} under ${v.h} cd ${v.cd}`,
    ),
    introOutputs: ['real'],
    relatedSlugs: ['bernoulli-equation-calculator', 'flow-rate-calculator', 'hydrostatic-pressure-calculator'],
    checks: [
      { inputs: {}, expect: { v: '7.922', ideal: '0.896', real: '0.556' } },
      { inputs: { cd: 1 }, expect: { v: '7.922', ideal: '0.896', real: '0.896' } },
      { inputs: { h: 0.4, dia: 25, cd: 0.97 }, expect: { v: '2.801', ideal: '1.375', real: '1.334' } },
      { inputs: { h: 18, dia: 4, cd: 0.6 }, expect: { v: '18.789', ideal: '0.236', real: '0.142' } },
    ],
  },
  {
    slug: 'bernoulli-equation-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Fluids',
    title: 'Bernoulli Equation Calculator: Pressure Between Two Points in a Flow',
    h1: 'Bernoulli Equation Calculator',
    metaDescription: 'Use Bernoulli equation to find the pressure at a second point in a moving fluid from the speed and height at both points.',
    about:
      'Bernoulli equation balances pressure, motion and height along a streamline of smooth, steady flow. Where the fluid speeds up, the pressure drops, and where it rises, the pressure drops too. Enter the pressure, speed and height at point 1, then the speed and height at point 2, along with the fluid density. The page returns the pressure at point 2 and splits the change into the part caused by the speed difference and the part caused by the height difference.',
    inputs: [
      num('p1', 'Pressure at point 1 (kPa)', 180, -100000, 1000000),
      num('v1', 'Speed at point 1 (m/s)', 1.5, 0, 10000),
      num('h1', 'Height of point 1 (m)', 0, -10000, 100000),
      num('v2', 'Speed at point 2 (m/s)', 4, 0, 10000),
      num('h2', 'Height of point 2 (m)', 3, -10000, 100000),
      num('rho', 'Fluid density (kg/m3)', 998, 0.01, 30000),
    ],
    outputs: [out('p2', 'Pressure at point 2 (kPa)', true), out('dyn', 'Change from speed (kPa)'), out('hyd', 'Change from height (kPa)')],
    calculate: (i) => {
      const [p1, v1, h1, v2, h2, rho] = [i.p1, i.v1, i.h1, i.v2, i.h2, i.rho].map(toD);
      const dyn = rho.mul(v1.pow(2).minus(v2.pow(2))).div(2);
      const hyd = rho.mul(G0).mul(h1.minus(h2));
      return { p2: fmtFixed(p1.mul(1000).plus(dyn).plus(hyd).div(1000), 2), dyn: fmtFixed(dyn.div(1000), 2), hyd: fmtFixed(hyd.div(1000), 2) };
    },
    formulaDescription:
      'p1 + ½ ρ v1² + ρ g h1 = p2 + ½ ρ v2² + ρ g h2, so p2 = p1 + ½ ρ (v1² − v2²) + ρ g (h1 − h2). It assumes steady, incompressible flow without friction or pumps.',
    formulaLatex: 'p_1 + \\tfrac{1}{2}\\rho v_1^{2} + \\rho g h_1 = p_2 + \\tfrac{1}{2}\\rho v_2^{2} + \\rho g h_2',
    workedExample:
      'Water of density 998 kg/m3 at 180 kPa moves at 1.5 m/s, then climbs 3 m into a narrower section running at 4 m/s. The speed term removes 6.86 kPa and the height term removes 29.36 kPa, leaving 143.78 kPa.',
    faq: [
      {
        question: 'When does the equation fail?',
        answer:
          'In turbulent flow, with strong friction, with compressible gases near the speed of sound, or when a pump or turbine adds or removes energy between the points.',
      },
      {
        question: 'Can I use it for air?',
        answer:
          'At speeds well below about 100 m/s, air behaves as nearly incompressible, so yes, using a density near 1.2 kg/m3. The height term is then tiny.',
      },
      {
        question: 'Why does a narrow section have lower pressure?',
        answer: 'Continuity forces the fluid to move faster there, and the extra kinetic energy per unit volume comes at the expense of pressure.',
      },
    ],
    scenarios: varied(
      'bernoulli-equation-calculator',
      7,
      [
        { name: 'p1', lo: 110, hi: 520, step: 5 },
        { name: 'v1', lo: 0.2, hi: 3, step: 0.1 },
        { name: 'h1', lo: 0, hi: 15, step: 0.5 },
        { name: 'v2', lo: 3, hi: 12, step: 0.5 },
        { name: 'h2', lo: 0, hi: 15, step: 0.5 },
      ],
      [],
      (v) => `line ${v.p1} kPa, ${v.h1} to ${v.h2} m`,
    ),
    introOutputs: ['p2'],
    relatedSlugs: ['torricelli-law-calculator', 'hydrostatic-pressure-calculator', 'flow-rate-calculator'],
    checks: [
      { inputs: {}, expect: { p2: '143.78', dyn: '-6.86', hyd: '-29.36' } },
      { inputs: { v2: 1.5, h2: 0 }, expect: { p2: '180.00', dyn: '0.00', hyd: '0.00' } },
      { inputs: { p1: 300, v1: 0.5, h1: 12, v2: 6, h2: 0, rho: 1000 }, expect: { p2: '399.80', dyn: '-17.88', hyd: '117.68' } },
      { inputs: { p1: 101.3, v1: 2, h1: 0, v2: 45, h2: 0, rho: 1.2 }, expect: { p2: '100.09', dyn: '-1.21', hyd: '0.00' } },
    ],
  },

  // ---------------------------------------------------------------- optics
  {
    slug: 'lensmaker-equation-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Waves and optics',
    title: 'Lensmaker Equation Calculator: Focal Length from Curvature',
    h1: 'Lensmaker Equation Calculator',
    metaDescription: 'Find the focal length and power of a thin lens in air from its refractive index and the radii of its two curved surfaces.',
    about:
      'How strongly a lens bends light is set by the glass and by how curved its two faces are. The lensmaker equation joins them in a single formula for a thin lens in air. Enter the refractive index and the radius of each surface in centimetres, using the sign convention where a surface bulging toward the incoming light counts as positive. Use zero for a flat face. The page returns the focal length, the power in dioptres and whether the lens converges or diverges.',
    inputs: [
      num('n', 'Refractive index of the glass', 1.52, 1.0001, 4),
      num('r1', 'Radius of the first surface (cm, 0 = flat)', 20, -100000, 100000),
      num('r2', 'Radius of the second surface (cm, 0 = flat)', -25, -100000, 100000),
    ],
    outputs: [out('f', 'Focal length (cm)', true), out('pw', 'Power (dioptres)'), out('kind', 'Type of lens')],
    calculate: (i) => {
      const power = toD(i.n)
        .minus(1)
        .mul(recip(toD(i.r1)).minus(recip(toD(i.r2))));
      if (power.isZero()) return { f: 'Infinite (no focusing)', pw: '0.000', kind: 'Neither: parallel faces or equal curves' };
      return {
        f: fmtFixed(D(1).div(power), 3),
        pw: fmtFixed(power.mul(100), 3),
        kind: power.gt(0) ? 'Converging (thicker at the middle)' : 'Diverging (thinner at the middle)',
      };
    },
    formulaDescription:
      '1 ÷ f = (n − 1) × (1 ÷ R1 − 1 ÷ R2) for a thin lens in air. Power in dioptres is 100 ÷ f with f in centimetres. A flat surface has an infinite radius, so its term is zero.',
    formulaLatex: '\\dfrac{1}{f} = (n-1)\\left(\\dfrac{1}{R_1} - \\dfrac{1}{R_2}\\right)',
    workedExample:
      'Crown glass with n = 1.52, a first radius of +20 cm and a second of −25 cm gives 1 ÷ f = 0.52 × (0.05 + 0.04) = 0.0468 per cm. So f = 21.368 cm and the power is 4.680 dioptres, a converging lens.',
    faq: [
      {
        question: 'How does the sign convention work?',
        answer:
          'A surface whose centre of curvature lies on the far side of the lens, away from the light source, has a positive radius. A biconvex lens has a positive first radius and a negative second one.',
      },
      {
        question: 'Does this work for a thick lens?',
        answer: 'Only approximately. It treats the lens as having no thickness, which is fine when the thickness is small next to the radii.',
      },
      {
        question: 'What if the lens sits in water?',
        answer: 'Replace n by the glass index divided by the water index. The lens bends light less, so the focal length grows.',
      },
    ],
    scenarios: varied(
      'lensmaker-equation-calculator',
      7,
      [
        { name: 'n', lo: 1.45, hi: 1.9, step: 0.01 },
        { name: 'r1', lo: 4, hi: 90, step: 0.5 },
        { name: 'r2', lo: -90, hi: -4, step: 0.5 },
      ],
      [],
      (v) => `glass ${v.n} curves ${v.r1}/${v.r2}`,
    ),
    introOutputs: ['pw'],
    relatedSlugs: ['thin-lens-calculator', 'mirror-equation-calculator', 'magnifying-glass-calculator'],
    checks: [
      { inputs: {}, expect: { f: '21.368', pw: '4.680', kind: 'Converging (thicker at the middle)' } },
      { inputs: { r1: -15, r2: 15 }, expect: { f: '-14.423', pw: '-6.933', kind: 'Diverging (thinner at the middle)' } },
      { inputs: { n: 1.5, r1: 0, r2: -30 }, expect: { f: '60.000', pw: '1.667', kind: 'Converging (thicker at the middle)' } },
      { inputs: { n: 1.65, r1: 12, r2: 18 }, expect: { f: '55.385', pw: '1.806', kind: 'Converging (thicker at the middle)' } },
      { inputs: { r1: 0, r2: 0 }, expect: { f: 'Infinite (no focusing)', pw: '0.000', kind: 'Neither: parallel faces or equal curves' } },
    ],
  },
  {
    slug: 'magnifying-glass-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Waves and optics',
    title: 'Magnifying Glass Calculator: Angular Magnification from Focal Length',
    h1: 'Magnifying Glass Calculator',
    metaDescription: 'Find the angular magnification of a simple magnifier for a relaxed eye and for the image at your near point, and its power in dioptres.',
    about:
      'A simple magnifier is a single converging lens held close to the eye. It makes an object look larger by letting you bring it nearer than your normal reading distance while the eye still sees a sharp image. How much larger depends on the focal length of the lens and on your near point, the closest distance you can focus. Enter both in centimetres. The page gives the magnification for a relaxed eye, the stronger value with the image at the near point, and the lens power.',
    inputs: [num('f', 'Focal length (cm)', 6.5, 0.1, 10000), num('np', 'Near point of the eye (cm)', 25, 5, 200)],
    outputs: [out('near', 'Magnification, image at the near point', true), out('relaxed', 'Magnification, relaxed eye'), out('pw', 'Lens power (dioptres)')],
    calculate: (i) => {
      const f = toD(i.f);
      const n = toD(i.np);
      return { near: fmtFixed(n.div(f).plus(1), 2), relaxed: fmtFixed(n.div(f), 2), pw: fmtFixed(D(100).div(f), 2) };
    },
    formulaDescription:
      'Relaxed eye: M = N ÷ f. Image at the near point: M = N ÷ f + 1. Here N is the near point distance, 25 cm for a standard eye, and f the focal length. Power is 100 ÷ f in dioptres.',
    formulaLatex: 'M = \\dfrac{N}{f} + 1',
    workedExample:
      'A lens of focal length 6.5 cm with the standard 25 cm near point magnifies 25 ÷ 6.5 = 3.85 times for a relaxed eye and 4.85 times when the image sits at the near point. Its power is 15.38 dioptres.',
    faq: [
      {
        question: 'Why are there two answers?',
        answer:
          'Where the virtual image forms changes the angle it fills. Placing it at infinity is more comfortable, while placing it at the near point gives one extra unit of magnification.',
      },
      {
        question: 'Why does a stronger lens have a shorter focal length?',
        answer: 'Power is the reciprocal of focal length, so a tighter focus means a larger power and more magnification.',
      },
      {
        question: 'Does the eye see something bigger or just closer?',
        answer: 'It sees a larger angle. The image size on the retina grows by the angular magnification.',
      },
    ],
    scenarios: varied(
      'magnifying-glass-calculator',
      7,
      [
        { name: 'f', lo: 1.5, hi: 45, step: 0.25 },
        { name: 'np', lo: 12, hi: 60, step: 1 },
      ],
      [],
      (v) => `loupe ${v.f} eye ${v.np}`,
    ),
    introOutputs: ['near'],
    relatedSlugs: ['lensmaker-equation-calculator', 'thin-lens-calculator', 'telescope-magnification-calculator'],
    checks: [
      { inputs: {}, expect: { relaxed: '3.85', near: '4.85', pw: '15.38' } },
      { inputs: { f: 2.5 }, expect: { relaxed: '10.00', near: '11.00', pw: '40.00' } },
      { inputs: { f: 12, np: 20 }, expect: { relaxed: '1.67', near: '2.67', pw: '8.33' } },
      { inputs: { f: 25, np: 25 }, expect: { relaxed: '1.00', near: '2.00', pw: '4.00' } },
    ],
  },
  {
    slug: 'critical-angle-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Waves and optics',
    title: 'Critical Angle Calculator for Total Internal Reflection',
    h1: 'Critical Angle Calculator',
    metaDescription: 'Compute the critical angle between two transparent materials and find out whether light can be totally reflected at their boundary.',
    about:
      'Inside a diamond, a prism or an optical fibre, a ray meeting the wall from within escapes only if it is steep enough. Past a threshold tilt the ray cannot leave at all and bounces back inside, which gives gems their fire and lets a fibre carry a signal round bends. The threshold depends only on how optically dense each side is. Provide the density index of both sides below. You get the threshold tilt, the ratio behind it and a verdict on whether trapping can happen.',
    inputs: [num('n1', 'Refractive index of the denser material', 1.62, 1, 10), num('n2', 'Refractive index of the other material', 1, 1, 10)],
    outputs: [out('angle', 'Critical angle (degrees)', true), out('ratio', 'Index ratio n2 ÷ n1'), out('status', 'Result')],
    calculate: (i) => {
      const n1 = toD(i.n1);
      const n2 = toD(i.n2);
      const ratio = n2.div(n1);
      if (n2.gte(n1)) return { angle: 'No total internal reflection', ratio: fmtFixed(ratio, 4), status: 'No total internal reflection' };
      return { angle: fmtFixed(ratio.asin().mul(180).div(PI), 2), ratio: fmtFixed(ratio, 4), status: 'Total internal reflection beyond this angle' };
    },
    formulaDescription:
      'sin(θc) = n2 ÷ n1, valid only when n1 is larger than n2. Light hitting the boundary at more than θc from the normal is totally reflected.',
    formulaLatex: '\\theta_c = \\arcsin\\dfrac{n_2}{n_1}',
    workedExample:
      'Dense flint glass with n = 1.62 next to air with n = 1 gives a ratio of 0.6173, so θc = arcsin 0.6173 = 38.12 degrees. Any ray striking the inside surface at a wider angle stays inside the glass.',
    faq: [
      {
        question: 'Why is there no critical angle going into a denser material?',
        answer: 'Light then bends toward the normal and always has a refracted ray, so every incident angle gets through partly.',
      },
      {
        question: 'Why does diamond sparkle so much?',
        answer:
          'Its index of about 2.42 gives a small critical angle near 24.4 degrees, so a cut stone traps light by repeated total reflection before sending it back to the viewer.',
      },
      {
        question: 'How is this used in fibre optics?',
        answer: 'A glass core is wrapped in a cladding of slightly lower index. Light stays in the core by total reflection and can travel kilometres.',
      },
    ],
    scenarios: varied(
      'critical-angle-calculator',
      7,
      [
        { name: 'n1', lo: 1.35, hi: 2.6, step: 0.01 },
        { name: 'n2', lo: 1, hi: 1.3, step: 0.01 },
      ],
      [],
      (v) => `from ${v.n1} to ${v.n2}`,
    ),
    introOutputs: ['angle'],
    relatedSlugs: ['snells-law-calculator', 'brewster-angle-calculator', 'refractive-index-calculator'],
    checks: [
      { inputs: {}, expect: { angle: '38.12', ratio: '0.6173', status: 'Total internal reflection beyond this angle' } },
      { inputs: { n1: 2.42 }, expect: { angle: '24.41', ratio: '0.4132', status: 'Total internal reflection beyond this angle' } },
      { inputs: { n1: 1.33, n2: 1.0003 }, expect: { angle: '48.77', ratio: '0.7521', status: 'Total internal reflection beyond this angle' } },
      { inputs: { n1: 1.5, n2: 1.5 }, expect: { angle: 'No total internal reflection', ratio: '1.0000', status: 'No total internal reflection' } },
      { inputs: { n1: 1.4, n2: 1.5 }, expect: { angle: 'No total internal reflection', ratio: '1.0714', status: 'No total internal reflection' } },
    ],
  },
  {
    slug: 'refractive-index-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Waves and optics',
    title: 'Refractive Index Calculator from the Speed of Light in a Material',
    h1: 'Refractive Index Calculator',
    metaDescription: 'Turn the speed of light in a material into its refractive index, and see the shorter wavelength inside it and the unchanged frequency.',
    about:
      'Light slows down inside glass, water and other transparent materials, and the refractive index tells you by how much: it is the speed in a vacuum divided by the speed in the material. While light slows, its frequency stays fixed and its wavelength shrinks by the same factor. Enter the measured speed in units of 10^8 metres per second and the vacuum wavelength in nanometres. The page gives the index, the wavelength inside the material and the frequency in terahertz.',
    inputs: [num('v', 'Speed of light in the material (10^8 m/s)', 1.97, 0.1, 2.99792458), num('wl', 'Wavelength in vacuum (nm)', 589, 1, 100000)],
    outputs: [out('n', 'Refractive index', true), out('wlm', 'Wavelength inside the material (nm)'), out('freq', 'Frequency (THz)')],
    calculate: (i) => {
      const n = C.div(toD(i.v).mul('1e8'));
      const wl = toD(i.wl);
      return { n: fmtFixed(n, 4), wlm: fmtFixed(wl.div(n), 1), freq: fmtFixed(C.div(wl.mul('1e-9')).div('1e12'), 2) };
    },
    formulaDescription:
      'n = c ÷ v with c = 299,792,458 m/s. Inside the material λ = λ0 ÷ n. The frequency f = c ÷ λ0 is the same in vacuum and in the material.',
    formulaLatex: 'n = \\dfrac{c}{v}, \\quad \\lambda = \\dfrac{\\lambda_0}{n}',
    workedExample:
      'If light travels at 1.97 × 10^8 m/s in a plastic, n = 2.99792458 ÷ 1.97 = 1.5218. Yellow light of 589 nm in vacuum shrinks to 387.0 nm inside it, while its frequency stays 508.99 THz.',
    faq: [
      {
        question: 'Can the index be below one?',
        answer: 'For ordinary phase speed no, because light is never faster than c in a material. The page limits the speed to the vacuum value.',
      },
      {
        question: 'Why does the colour not change in glass?',
        answer: 'Colour follows the frequency, which does not change at the boundary. Only the wavelength and the speed change.',
      },
      {
        question: 'Does the index depend on wavelength?',
        answer: 'Slightly. This spreading, called dispersion, is why a prism splits white light into a spectrum.',
      },
    ],
    scenarios: varied(
      'refractive-index-calculator',
      7,
      [
        { name: 'v', lo: 1.2, hi: 2.9, step: 0.01 },
        { name: 'wl', lo: 380, hi: 1600, step: 5 },
      ],
      [],
      (v) => `slowed to ${v.v} at ${v.wl} nm`,
    ),
    introOutputs: ['wlm'],
    relatedSlugs: ['snells-law-calculator', 'critical-angle-calculator', 'photon-energy-calculator'],
    checks: [
      { inputs: {}, expect: { n: '1.5218', wlm: '387.0', freq: '508.99' } },
      { inputs: { v: 2.99792458 }, expect: { n: '1.0000', wlm: '589.0', freq: '508.99' } },
      { inputs: { v: 2.25, wl: 532 }, expect: { n: '1.3324', wlm: '399.3', freq: '563.52' } },
      { inputs: { v: 1.24, wl: 1550 }, expect: { n: '2.4177', wlm: '641.1', freq: '193.41' } },
    ],
  },
  {
    slug: 'fresnel-reflectance-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Waves and optics',
    title: 'Fresnel Reflectance Calculator for Light at Normal Incidence',
    h1: 'Fresnel Reflectance Calculator',
    metaDescription: 'Find the share of light reflected and transmitted when it strikes an interface head-on, and the loss through a plate with two surfaces.',
    about:
      'Even perfectly clear glass reflects a little light, which is why windows show faint ghost images. When a beam arrives straight on at a boundary between two materials, the reflected share depends only on the two refractive indices. The bigger the contrast, the stronger the reflection. Enter the index of the starting material and of the second one. The page gives the reflected and transmitted percentages and the transmission of a thin clear plate that has two such surfaces.',
    inputs: [num('n1', 'Index of the first material', 1, 1, 10), num('n2', 'Index of the second material', 1.52, 1, 10)],
    outputs: [out('R', 'Reflected share (%)', true), out('T', 'Transmitted share (%)'), out('plate', 'Through a plate with two surfaces (%)')],
    calculate: (i) => {
      const n1 = toD(i.n1);
      const n2 = toD(i.n2);
      const r = n1.minus(n2).div(n1.plus(n2)).pow(2);
      return { R: fmtFixed(r.mul(100), 2), T: fmtFixed(D(1).minus(r).mul(100), 2), plate: fmtFixed(D(1).minus(r).pow(2).mul(100), 2) };
    },
    formulaDescription:
      'R = ((n1 − n2) ÷ (n1 + n2))². Transmission T = 1 − R. A plate with two identical surfaces transmits (1 − R)², ignoring absorption and repeated internal reflections.',
    formulaLatex: 'R = \\left(\\dfrac{n_1 - n_2}{n_1 + n_2}\\right)^{2}',
    workedExample:
      'Air (1.00) meeting glass (1.52) gives R = (0.52 ÷ 2.52)² = 4.26 percent, so 95.74 percent enters. A plate with two such surfaces passes 91.67 percent, which is why uncoated lens elements lose a visible amount of light.',
    faq: [
      {
        question: 'Why do anti-reflection coatings work?',
        answer: 'A thin layer of a material with an intermediate index and a quarter-wavelength thickness makes the reflections from its two faces cancel.',
      },
      {
        question: 'Does the answer change if light goes the other way?',
        answer: 'No. The formula is symmetric in the two indices, so glass to air reflects the same share as air to glass at normal incidence.',
      },
      {
        question: 'What about light that arrives at an angle?',
        answer:
          'The reflected share then depends on the angle and polarization, and rises sharply near grazing incidence. This page covers head-on light only.',
      },
    ],
    scenarios: varied(
      'fresnel-reflectance-calculator',
      7,
      [
        { name: 'n1', lo: 1, hi: 1.6, step: 0.01 },
        { name: 'n2', lo: 1.3, hi: 4, step: 0.02 },
      ],
      [],
      (v) => `meet ${v.n1} then ${v.n2}`,
    ),
    introOutputs: ['plate'],
    relatedSlugs: ['brewster-angle-calculator', 'snells-law-calculator', 'critical-angle-calculator'],
    checks: [
      { inputs: {}, expect: { R: '4.26', T: '95.74', plate: '91.67' } },
      { inputs: { n1: 1.0, n2: 2.42 }, expect: { R: '17.24', T: '82.76', plate: '68.49' } },
      { inputs: { n1: 1.33, n2: 1.52 }, expect: { R: '0.44', T: '99.56', plate: '99.11' } },
      { inputs: { n1: 1.5, n2: 1.5 }, expect: { R: '0.00', T: '100.00', plate: '100.00' } },
    ],
  },

  // ---------------------------------------------------------------- heat and thermodynamics
  {
    slug: 'newtons-law-of-cooling-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Thermodynamics',
    title: 'Law of Cooling Calculator: Temperature Over Time',
    h1: 'Newton Law of Cooling Calculator',
    metaDescription:
      'Predict the temperature of a cooling or warming object after a set time and how long it takes to reach a target, using the exponential cooling law.',
    about:
      'A hot drink, an engine block or a cooling steel part loses heat at a rate proportional to how much hotter it is than its surroundings, so the gap shrinks exponentially. The same law covers warming of something cold. Enter the starting temperature, the surrounding temperature, the cooling constant in reciprocal minutes and the time elapsed. You also pick a target temperature. The page gives the temperature after that time, the minutes to reach the target and the half-life of the temperature gap.',
    inputs: [
      num('t0', 'Starting temperature (°C)', 92, -273, 5000),
      num('te', 'Surrounding temperature (°C)', 21, -273, 5000),
      num('k', 'Cooling constant (1/min)', 0.035, 0.0001, 10),
      num('t', 'Time elapsed (min)', 20, 0, 1000000),
      num('target', 'Target temperature (°C)', 45, -273, 5000),
    ],
    outputs: [
      out('T', 'Temperature after the time (°C)', true),
      out('reach', 'Minutes to reach the target'),
      out('half', 'Half-life of the temperature gap (min)'),
    ],
    calculate: (i) => {
      const [t0, te, k, t, tg] = [i.t0, i.te, i.k, i.t, i.target].map(toD);
      const temp = te.plus(t0.minus(te).mul(k.mul(t).neg().exp()));
      let reach: string;
      if (t0.eq(te)) reach = 'Already at room temperature';
      else if (tg.eq(te) || tg.minus(te).mul(t0.minus(te)).lte(0) || tg.minus(te).abs().gt(t0.minus(te).abs())) reach = 'Never reached on this path';
      else reach = fmtFixed(t0.minus(te).div(tg.minus(te)).ln().div(k), 1);
      return { T: fmtFixed(temp, 2), reach, half: fmtFixed(D(2).ln().div(k), 1) };
    },
    formulaDescription:
      'T(t) = T_env + (T0 − T_env) × e^(−k t). The time to reach T_target is ln((T0 − T_env) ÷ (T_target − T_env)) ÷ k, and the gap halves every ln 2 ÷ k.',
    formulaLatex: 'T(t) = T_{env} + (T_0 - T_{env})\\,e^{-kt}',
    workedExample:
      'Coffee at 92 °C in a 21 °C room with k = 0.035 per minute has a gap of 71 degrees. After 20 minutes it is 21 + 71 × e^(−0.7) = 56.26 °C. It reaches 45 °C after 31.0 minutes, and the gap halves every 19.8 minutes.',
    faq: [
      {
        question: 'How do I find the cooling constant?',
        answer: 'Measure the temperature at two times, then take k as the natural log of the ratio of the two gaps, divided by the time between them.',
      },
      {
        question: 'Why does it never reach room temperature?',
        answer: 'The gap shrinks by a fixed fraction each minute but never hits zero, so the object only approaches the room value.',
      },
      {
        question: 'Is the law exact?',
        answer:
          'It is a good approximation for small temperature differences and for forced convection. Large differences with radiation cool faster than predicted.',
      },
    ],
    scenarios: varied(
      'newtons-law-of-cooling-calculator',
      7,
      [
        { name: 't0', lo: 55, hi: 240, step: 1 },
        { name: 'te', lo: 5, hi: 30, step: 1 },
        { name: 'k', lo: 0.004, hi: 0.2, step: 0.002 },
        { name: 't', lo: 2, hi: 150, step: 1 },
        { name: 'target', lo: 32, hi: 50, step: 1 },
      ],
      [],
      (v) => `start ${v.t0}, k ${v.k}, wait ${v.t}`,
    ),
    introOutputs: ['T'],
    relatedSlugs: ['heat-conduction-calculator', 'convection-heat-transfer-calculator', 'specific-heat-calculator'],
    checks: [
      { inputs: {}, expect: { T: '56.26', reach: '31.0', half: '19.8' } },
      { inputs: { t: 0 }, expect: { T: '92.00', reach: '31.0', half: '19.8' } },
      { inputs: { t0: 5, te: 22, k: 0.08, t: 15, target: 15 }, expect: { T: '16.88', reach: '11.1', half: '8.7' } },
      { inputs: { target: 95 }, expect: { T: '56.26', reach: 'Never reached on this path', half: '19.8' } },
      { inputs: { t0: 60, te: 60, k: 0.1, t: 10, target: 60 }, expect: { T: '60.00', reach: 'Already at room temperature', half: '6.9' } },
    ],
  },
  {
    slug: 'convection-heat-transfer-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Thermodynamics',
    title: 'Convection Heat Transfer Calculator: Heat Flow from a Surface to a Fluid',
    h1: 'Convection Heat Transfer Calculator',
    metaDescription: 'Compute the heat flow between a surface and the air or liquid moving past it from the film coefficient, area and temperatures.',
    about:
      'A warm radiator, a hot pipe or a cold window pane exchanges heat with the fluid moving past it, and the rate follows a simple product: a film coefficient, the surface area and the temperature difference between surface and fluid. Enter the coefficient in watts per square metre per kelvin, the area, both temperatures and the time. The page returns the heat flow in watts, the energy moved over that time in kilowatt hours and the thermal resistance of the film.',
    inputs: [
      num('h', 'Film coefficient (W/m2K)', 15, 0.01, 100000),
      num('A', 'Surface area (m2)', 2.4, 0.0001, 1000000),
      num('ts', 'Surface temperature (°C)', 45, -273, 5000),
      num('tf', 'Fluid temperature (°C)', 20, -273, 5000),
      num('hrs', 'Duration (hours)', 8, 0, 100000),
    ],
    outputs: [out('Q', 'Heat flow, surface to fluid (W)', true), out('kwh', 'Energy over the duration (kWh)'), out('R', 'Film thermal resistance (K/W)')],
    calculate: (i) => {
      const [h, a, ts, tf, hrs] = [i.h, i.A, i.ts, i.tf, i.hrs].map(toD);
      const q = h.mul(a).mul(ts.minus(tf));
      return { Q: fmtFixed(q, 1), kwh: fmtFixed(q.mul(hrs).div(1000), 3), R: fmtFixed(D(1).div(h.mul(a)), 4) };
    },
    formulaDescription:
      'Q = h × A × (T_surface − T_fluid), a positive value meaning heat leaves the surface. The film resistance is 1 ÷ (h A). Natural convection in air is roughly 5 to 25 W/m2K, forced air 25 to 250, and water far higher.',
    formulaLatex: 'Q = h\\,A\\,(T_s - T_\\infty)',
    workedExample:
      'A 2.4 m2 panel at 45 °C in 20 °C air with h = 15 W/m2K loses 15 × 2.4 × 25 = 900.0 W. Over 8 hours that is 7.200 kWh, and the film resistance is 0.0278 K/W.',
    faq: [
      {
        question: 'What is the film coefficient?',
        answer:
          'It lumps together the fluid, its speed and the geometry. Faster flow or a denser fluid raises it and so raises the heat flow for the same temperatures.',
      },
      {
        question: 'What does a negative result mean?',
        answer: 'The fluid is hotter than the surface, so heat flows into the surface instead of out of it.',
      },
      {
        question: 'Does this include radiation?',
        answer: 'No. Hot surfaces also radiate, and for a surface well above room temperature the radiated part can match the convective one.',
      },
    ],
    scenarios: varied(
      'convection-heat-transfer-calculator',
      7,
      [
        { name: 'h', lo: 4, hi: 800, step: 1 },
        { name: 'A', lo: 0.1, hi: 40, step: 0.1 },
        { name: 'ts', lo: 25, hi: 180, step: 1 },
        { name: 'tf', lo: -15, hi: 24, step: 1 },
        { name: 'hrs', lo: 0.25, hi: 48, step: 0.25 },
      ],
      [],
      (v) => `film ${v.h} over ${v.A} m2, ${v.ts} to ${v.tf}`,
    ),
    introOutputs: ['kwh'],
    relatedSlugs: ['heat-conduction-calculator', 'newtons-law-of-cooling-calculator', 'stefan-boltzmann-calculator'],
    checks: [
      { inputs: {}, expect: { Q: '900.0', kwh: '7.200', R: '0.0278' } },
      { inputs: { ts: 10 }, expect: { Q: '-360.0', kwh: '-2.880', R: '0.0278' } },
      { inputs: { h: 450, A: 0.35, ts: 96, tf: 18, hrs: 0.5 }, expect: { Q: '12,285.0', kwh: '6.143', R: '0.0063' } },
      { inputs: { ts: 20 }, expect: { Q: '0.0', kwh: '0.000', R: '0.0278' } },
    ],
  },
  {
    slug: 'composite-wall-heat-transfer-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Thermodynamics',
    title: 'Composite Wall Heat Transfer Calculator: Three Layers in Series',
    h1: 'Composite Wall Heat Transfer Calculator',
    metaDescription: 'Find the total thermal resistance, heat loss and temperatures at the joints of a wall built from three layers of different materials.',
    about:
      'Heat crossing a wall passes through each layer in turn, so the layers behave like resistors in series: the thermal resistances of the slabs simply add. Enter the wall area, the temperatures on the two faces, and the thickness in millimetres and conductivity of each of three layers. The page returns the total resistance, the transmittance of the build-up, the heat flow in watts and the temperatures where layer one meets layer two and where layer two meets layer three.',
    inputs: [
      num('A', 'Wall area (m2)', 12, 0.01, 1000000),
      num('ti', 'Temperature on the warm face (°C)', 21, -273, 5000),
      num('to', 'Temperature on the other face (°C)', -5, -273, 5000),
      num('t1', 'Layer 1 thickness (mm)', 12.5, 0.01, 10000),
      num('k1', 'Layer 1 conductivity (W/mK)', 0.25, 0.001, 500),
      num('t2', 'Layer 2 thickness (mm)', 100, 0.01, 10000),
      num('k2', 'Layer 2 conductivity (W/mK)', 0.035, 0.001, 500),
      num('t3', 'Layer 3 thickness (mm)', 102, 0.01, 10000),
      num('k3', 'Layer 3 conductivity (W/mK)', 0.77, 0.001, 500),
    ],
    outputs: [
      out('Q', 'Heat flow through the wall (W)', true),
      out('R', 'Total resistance (m2K/W)'),
      out('U', 'Transmittance (W/m2K)'),
      out('j1', 'Temperature between layers 1 and 2 (°C)'),
      out('j2', 'Temperature between layers 2 and 3 (°C)'),
    ],
    calculate: (i) => {
      const [area, ti, to] = [i.A, i.ti, i.to].map(toD);
      const r1 = toD(i.t1).div(1000).div(toD(i.k1));
      const r2 = toD(i.t2).div(1000).div(toD(i.k2));
      const r3 = toD(i.t3).div(1000).div(toD(i.k3));
      const total = r1.plus(r2).plus(r3);
      const flux = ti.minus(to).div(total);
      return {
        Q: fmtFixed(flux.mul(area), 1),
        R: fmtFixed(total, 4),
        U: fmtFixed(D(1).div(total), 3),
        j1: fmtFixed(ti.minus(flux.mul(r1)), 2),
        j2: fmtFixed(ti.minus(flux.mul(r1.plus(r2))), 2),
      };
    },
    formulaDescription:
      'Each layer has resistance R = thickness ÷ conductivity. R_total = R1 + R2 + R3, U = 1 ÷ R_total, heat flux q = ΔT ÷ R_total and Q = q × area. The temperature drop across a layer is q × R of that layer. Surface films are not included.',
    formulaLatex: 'q = \\dfrac{T_i - T_o}{\\sum t_j / k_j}',
    workedExample:
      'Plasterboard 12.5 mm (0.25), mineral wool 100 mm (0.035) and brick 102 mm (0.77) give resistances 0.05, 2.857 and 0.132, a total of 3.0396 m2K/W. With 26 K across 12 m2 the loss is 102.6 W, and the joints sit at 20.57 °C and −3.87 °C.',
    faq: [
      {
        question: 'Which layer matters most?',
        answer: 'The one with the largest resistance, usually the insulation. In the example it carries almost all of the temperature drop.',
      },
      {
        question: 'Are air films and cavities counted?',
        answer: 'No. Real walls have still-air films on both faces and sometimes cavities, so a real U-value is a bit lower than the figure here.',
      },
      {
        question: 'Can I add a fourth layer?',
        answer: 'Not here, but you can add its thickness divided by its conductivity to the total resistance by hand, or merge two thin layers into one.',
      },
    ],
    scenarios: varied(
      'composite-wall-heat-transfer-calculator',
      7,
      [
        { name: 'A', lo: 2, hi: 80, step: 0.5 },
        { name: 'ti', lo: 18, hi: 26, step: 0.5 },
        { name: 'to', lo: -25, hi: 12, step: 0.5 },
        { name: 't1', lo: 6, hi: 25, step: 0.5 },
        { name: 't2', lo: 30, hi: 220, step: 5 },
        { name: 't3', lo: 80, hi: 300, step: 5 },
      ],
      [],
      (v) => `panel ${v.A} m2 from ${v.ti} to ${v.to}`,
    ),
    introOutputs: ['U'],
    relatedSlugs: ['heat-conduction-calculator', 'wall-r-value-calculator', 'convection-heat-transfer-calculator'],
    checks: [
      { inputs: {}, expect: { R: '3.0396', U: '0.329', Q: '102.6', j1: '20.57', j2: '-3.87' } },
      { inputs: { to: 21 }, expect: { R: '3.0396', U: '0.329', Q: '0.0', j1: '21.00', j2: '21.00' } },
      {
        inputs: { A: 3, ti: 60, to: 20, t1: 5, k1: 205, t2: 2, k2: 0.5, t3: 5, k3: 205 },
        expect: { R: '0.0040', U: '246.988', Q: '29,638.6', j1: '59.76', j2: '20.24' },
      },
      { inputs: { ti: -10, to: 15 }, expect: { R: '3.0396', U: '0.329', Q: '-98.7', j1: '-9.59', j2: '13.91' } },
    ],
  },
  {
    slug: 'adiabatic-process-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Thermodynamics',
    title: 'Adiabatic Process Calculator for an Ideal Gas',
    h1: 'Adiabatic Process Calculator',
    metaDescription: 'Find the final pressure, final temperature and work for an ideal gas compressed or expanded without heat exchange.',
    about:
      'An adiabatic change happens so fast, or inside such good insulation, that no heat enters or leaves the gas. A bicycle pump heating up during compression and the cooling of air as it rises are everyday examples. Enter the starting pressure, volume and temperature, the final volume and the type of gas, which sets the heat capacity ratio. The page returns the final pressure and temperature and the work done on the gas, with a negative sign meaning the gas did work on its surroundings.',
    inputs: [
      num('p1', 'Initial pressure (kPa)', 100, 0.001, 100000000),
      num('v1', 'Initial volume (L)', 8, 0.0001, 100000000),
      num('v2', 'Final volume (L)', 2, 0.0001, 100000000),
      sel('g', 'Type of gas', '1.4', [
        ['1.4', 'Diatomic, such as air (γ = 1.4)'],
        ['1.667', 'Monatomic, such as helium (γ = 1.667)'],
        ['1.333', 'Polyatomic, such as steam (γ = 1.333)'],
      ]),
      num('t1', 'Initial temperature (K)', 300, 1, 100000),
    ],
    outputs: [out('p2', 'Final pressure (kPa)', true), out('t2', 'Final temperature (K)'), out('w', 'Work done on the gas (J)')],
    calculate: (i) => {
      const [p1, v1, v2, g, t1] = [i.p1, i.v1, i.v2, i.g, i.t1].map(toD);
      const ratio = v1.div(v2);
      const p2 = p1.mul(ratio.pow(g));
      return {
        p2: fmtFixed(p2, 2),
        t2: fmtFixed(t1.mul(ratio.pow(g.minus(1))), 2),
        w: fmtFixed(p2.mul(v2).minus(p1.mul(v1)).div(g.minus(1)), 1),
      };
    },
    formulaDescription:
      'P V^γ is constant, so P2 = P1 × (V1 ÷ V2)^γ and T2 = T1 × (V1 ÷ V2)^(γ − 1). Work done on the gas = (P2 V2 − P1 V1) ÷ (γ − 1). With pressure in kPa and volume in litres the work comes out in joules.',
    formulaLatex: 'P_1V_1^{\\gamma} = P_2V_2^{\\gamma}',
    workedExample:
      'Air at 100 kPa, 8 L and 300 K squeezed to 2 L has a volume ratio of 4. The pressure rises to 100 × 4^1.4 = 696.44 kPa, the temperature to 522.33 K, and 1,482.2 J of work is done on the gas.',
    faq: [
      {
        question: 'Why does compressing a gas heat it?',
        answer: 'The work done on the gas has nowhere to go, because no heat escapes, so it all becomes internal energy and the temperature climbs.',
      },
      {
        question: 'How does it differ from an isothermal change?',
        answer:
          'In an isothermal change heat flows out to hold the temperature, so the pressure rises less. Adiabatic curves are steeper on a pressure-volume diagram.',
      },
      {
        question: 'What is gamma?',
        answer:
          'The ratio of the heat capacity at constant pressure to that at constant volume. It is about 1.67 for single atoms and 1.4 for air at room temperature.',
      },
    ],
    scenarios: varied(
      'adiabatic-process-calculator',
      7,
      [
        { name: 'p1', lo: 80, hi: 900, step: 5 },
        { name: 'v1', lo: 0.5, hi: 60, step: 0.5 },
        { name: 'v2', lo: 0.1, hi: 40, step: 0.1 },
        { name: 't1', lo: 250, hi: 700, step: 5 },
      ],
      [{ name: 'g', options: ['1.4', '1.667', '1.333'] }],
      (v) => `pump ${v.v1} to ${v.v2} gamma ${v.g}`,
    ),
    introOutputs: ['t2'],
    relatedSlugs: ['ideal-gas-law-calculator', 'isothermal-work-calculator', 'carnot-efficiency-calculator'],
    checks: [
      { inputs: {}, expect: { p2: '696.44', t2: '522.33', w: '1,482.2' } },
      { inputs: { g: '1.667' }, expect: { p2: '1,008.40', t2: '756.30', w: '1,824.3' } },
      { inputs: { v2: 24, g: '1.333', t1: 450 }, expect: { p2: '23.12', t2: '312.13', w: '-736.1' } },
      { inputs: { p1: 250, v1: 1.2, v2: 0.15, t1: 288 }, expect: { p2: '4,594.79', t2: '661.65', w: '973.0' } },
    ],
  },
  {
    slug: 'isothermal-work-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Thermodynamics',
    title: 'Isothermal Expansion and Compression Work Calculator',
    h1: 'Isothermal Work Calculator',
    metaDescription: 'Calculate the work done by an ideal gas that expands or is compressed at a constant temperature, with its starting and final pressure.',
    about:
      'When a gas changes volume slowly enough to stay at the same temperature, its pressure falls as it grows and the work it does depends on the logarithm of the volume ratio. A piston in a heat bath is the classic picture. Enter the amount of gas in moles, the temperature and the two volumes in litres. The page gives the work done by the gas, positive for expansion and negative for compression, together with the pressure at the beginning and at the end.',
    inputs: [
      num('n', 'Amount of gas (mol)', 0.75, 0.0001, 100000),
      num('T', 'Temperature (K)', 320, 1, 100000),
      num('v1', 'Initial volume (L)', 4, 0.0001, 100000000),
      num('v2', 'Final volume (L)', 11, 0.0001, 100000000),
    ],
    outputs: [out('w', 'Work done by the gas (J)', true), out('p1', 'Initial pressure (kPa)'), out('p2', 'Final pressure (kPa)')],
    calculate: (i) => {
      const [n, t, v1, v2] = [i.n, i.T, i.v1, i.v2].map(toD);
      const nrt = n.mul(R_GAS).mul(t);
      return {
        w: fmtFixed(nrt.mul(v2.div(v1).ln()), 1),
        p1: fmtFixed(nrt.div(v1.div(1000)).div(1000), 2),
        p2: fmtFixed(nrt.div(v2.div(1000)).div(1000), 2),
      };
    },
    formulaDescription:
      'W = n R T × ln(V2 ÷ V1) with R = 8.314462618 J/mol K. The internal energy of an ideal gas does not change at constant temperature, so the heat absorbed equals the work. Pressures come from P = n R T ÷ V.',
    formulaLatex: 'W = nRT\\ln\\dfrac{V_2}{V_1}',
    workedExample:
      'For 0.75 mol at 320 K, n R T = 1,995.47 J. Expanding from 4 L to 11 L gives W = 1,995.47 × ln 2.75 = 2,018.6 J. The pressure falls from 498.87 kPa to 181.41 kPa.',
    faq: [
      {
        question: 'Where does the energy come from?',
        answer: 'From heat flowing in from the surroundings. In an isothermal expansion the gas absorbs exactly as much heat as the work it performs.',
      },
      {
        question: 'Why is the answer negative for compression?',
        answer: 'The gas does negative work because the surroundings do work on it, and the same amount of heat is released to the bath.',
      },
      {
        question: 'Is this reversible?',
        answer: 'The formula assumes slow, reversible steps. A sudden expansion against lower pressure does less work.',
      },
    ],
    scenarios: varied(
      'isothermal-work-calculator',
      7,
      [
        { name: 'n', lo: 0.02, hi: 18, step: 0.01 },
        { name: 'T', lo: 240, hi: 900, step: 5 },
        { name: 'v1', lo: 0.3, hi: 80, step: 0.1 },
        { name: 'v2', lo: 0.3, hi: 80, step: 0.1 },
      ],
      [],
      (v) => `bath ${v.T} K, ${v.v1} to ${v.v2}`,
    ),
    introOutputs: ['w'],
    relatedSlugs: ['adiabatic-process-calculator', 'ideal-gas-law-calculator', 'work-calculator'],
    checks: [
      { inputs: {}, expect: { w: '2,018.6', p1: '498.87', p2: '181.41' } },
      { inputs: { v2: 1 }, expect: { w: '-2,766.3', p1: '498.87', p2: '1,995.47' } },
      { inputs: { n: 2, T: 273.15, v1: 10, v2: 10.5 }, expect: { w: '221.6', p1: '454.22', p2: '432.59' } },
      { inputs: { n: 0.05, T: 900, v1: 0.5, v2: 40 }, expect: { w: '1,639.5', p1: '748.30', p2: '9.35' } },
    ],
  },

  // ---------------------------------------------------------------- waves
  {
    slug: 'angular-frequency-wave-number-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Waves',
    title: 'Angular Frequency and Wave Number Calculator',
    h1: 'Angular Frequency and Wave Number Calculator',
    metaDescription: 'Convert a wave frequency and speed into wavelength, wave number, angular frequency and period, the quantities used in wave equations.',
    about:
      'Wave equations are usually written with angular frequency and wave number rather than frequency and wavelength. They carry the same information, multiplied by two pi, and they appear in the phase of a travelling wave as k x minus omega t. Enter the frequency in hertz and the speed of the wave in metres per second. The page gives the wavelength, the wave number in radians per metre, the angular frequency in radians per second and the period in milliseconds.',
    inputs: [num('f', 'Frequency (Hz)', 262, 0.0001, 1000000000000), num('v', 'Wave speed (m/s)', 343, 0.0001, 299792458)],
    outputs: [out('w', 'Angular frequency ω (rad/s)', true), out('k', 'Wave number k (rad/m)'), out('lam', 'Wavelength (m)'), out('T', 'Period (ms)')],
    calculate: (i) => {
      const f = toD(i.f);
      const lam = toD(i.v).div(f);
      return {
        w: fmtFixed(PI.mul(2).mul(f), 2),
        k: fmtFixed(PI.mul(2).div(lam), 3),
        lam: fmtFixed(lam, 4),
        T: fmtFixed(D(1000).div(f), 3),
      };
    },
    formulaDescription: 'ω = 2π f, k = 2π ÷ λ, λ = v ÷ f, T = 1 ÷ f. Dividing ω by k also returns the wave speed: v = ω ÷ k.',
    formulaLatex: '\\omega = 2\\pi f, \\quad k = \\dfrac{2\\pi}{\\lambda} = \\dfrac{\\omega}{v}',
    workedExample:
      'Middle C at 262 Hz in air at 343 m/s has a wavelength of 343 ÷ 262 = 1.3092 m. Then ω = 2π × 262 = 1,646.19 rad/s, k = 4.799 rad/m and one period lasts 3.817 ms.',
    faq: [
      {
        question: 'Why use radians per second instead of hertz?',
        answer: 'Radians make derivatives of sine waves clean, with no factor of two pi, so equations for oscillators and waves come out simpler.',
      },
      {
        question: 'Does the wave number count waves per metre?',
        answer: 'The spectroscopist wave number does, as 1 ÷ λ. The physics wave number k includes the extra factor of 2π, so it counts radians per metre.',
      },
      {
        question: 'Can I use this for light?',
        answer: 'Yes. Set the speed to 299,792,458 m/s for light in vacuum and enter the frequency in hertz.',
      },
    ],
    scenarios: varied(
      'angular-frequency-wave-number-calculator',
      7,
      [
        { name: 'f', lo: 20, hi: 9000, step: 1 },
        { name: 'v', lo: 1.5, hi: 5200, step: 0.5 },
      ],
      [],
      (v) => `tone ${v.f} Hz travelling ${v.v}`,
    ),
    introOutputs: ['k'],
    relatedSlugs: ['wave-speed-calculator', 'frequency-period-calculator', 'wavelength-calculator'],
    checks: [
      { inputs: {}, expect: { lam: '1.3092', k: '4.799', w: '1,646.19', T: '3.817' } },
      { inputs: { f: 1, v: 3 }, expect: { lam: '3.0000', k: '2.094', w: '6.28', T: '1,000.000' } },
      { inputs: { f: 500000, v: 299792458 }, expect: { lam: '599.5849', k: '0.010', w: '3,141,592.65', T: '0.002' } },
      { inputs: { f: 0.25, v: 1.8 }, expect: { lam: '7.2000', k: '0.873', w: '1.57', T: '4,000.000' } },
    ],
  },

  // ---------------------------------------------------------------- electricity and magnetism
  {
    slug: 'inductor-combination-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'Inductors in Series and Parallel Calculator',
    h1: 'Inductors in Series and Parallel Calculator',
    metaDescription: 'Find the total inductance of three coils connected in series or in parallel, plus the energy each arrangement stores at a given current.',
    about:
      'Coils combine in a way that mirrors resistors: end to end their inductances add, while side by side the reciprocals add. This holds when the magnetic fields of the coils do not overlap, so there is no mutual coupling between them. Enter three inductances in millihenries and the current in amperes. The page gives the total for each wiring and the energy stored in the magnetic field of each, in millijoules.',
    inputs: [
      num('l1', 'Inductor 1 (mH)', 4.7, 0.0001, 1000000),
      num('l2', 'Inductor 2 (mH)', 10, 0.0001, 1000000),
      num('l3', 'Inductor 3 (mH)', 22, 0.0001, 1000000),
      num('i', 'Current (A)', 2, 0, 100000),
    ],
    outputs: [
      out('s', 'Series inductance (mH)', true),
      out('p', 'Parallel inductance (mH)'),
      out('es', 'Energy stored in series (mJ)'),
      out('ep', 'Energy stored in parallel (mJ)'),
    ],
    calculate: (i) => {
      const [l1, l2, l3, cur] = [i.l1, i.l2, i.l3, i.i].map(toD);
      const series = l1.plus(l2).plus(l3);
      const parallel = D(1).div(D(1).div(l1).plus(D(1).div(l2)).plus(D(1).div(l3)));
      const energy = (l: Dec): Dec => l.mul(cur.pow(2)).div(2);
      return { s: fmtFixed(series, 3), p: fmtFixed(parallel, 3), es: fmtFixed(energy(series), 2), ep: fmtFixed(energy(parallel), 2) };
    },
    formulaDescription:
      'Series: L = L1 + L2 + L3. Parallel: 1 ÷ L = 1 ÷ L1 + 1 ÷ L2 + 1 ÷ L3. Stored energy E = ½ L I². With L in millihenries the energy comes out in millijoules.',
    formulaLatex: 'L_s = \\sum L_i, \\quad \\dfrac{1}{L_p} = \\sum \\dfrac{1}{L_i}',
    workedExample:
      'Coils of 4.7, 10 and 22 mH give 36.700 mH in series and 1 ÷ (0.2128 + 0.1 + 0.04545) = 2.792 mH in parallel. At 2 A they store 73.40 mJ and 5.58 mJ.',
    faq: [
      {
        question: 'What if the coils are close together?',
        answer: 'Their fields link, adding or subtracting mutual inductance. This page assumes shielded or well-separated coils.',
      },
      {
        question: 'Why is the parallel value smaller than the smallest coil?',
        answer:
          'The current splits between branches, so each coil sees less of the change, and the total opposes the change in current less than any single branch would.',
      },
      {
        question: 'How does it compare with capacitors?',
        answer: 'The rules are the reverse: capacitances add in parallel, and inductances add in series, like resistances.',
      },
    ],
    scenarios: varied(
      'inductor-combination-calculator',
      7,
      [
        { name: 'l1', lo: 0.1, hi: 90, step: 0.1 },
        { name: 'l2', lo: 0.5, hi: 220, step: 0.1 },
        { name: 'l3', lo: 1, hi: 470, step: 0.5 },
        { name: 'i', lo: 0.1, hi: 12, step: 0.1 },
      ],
      [],
      (v) => `coils ${v.l1}-${v.l2}-${v.l3} carrying ${v.i}`,
    ),
    introOutputs: ['p'],
    relatedSlugs: ['capacitor-combination-calculator', 'rl-time-constant-calculator', 'solenoid-inductance-calculator'],
    checks: [
      { inputs: {}, expect: { s: '36.700', p: '2.792', es: '73.40', ep: '5.58' } },
      { inputs: { l1: 10, l2: 10, l3: 10, i: 1 }, expect: { s: '30.000', p: '3.333', es: '15.00', ep: '1.67' } },
      { inputs: { l1: 0.33, l2: 150, l3: 2.2, i: 0.5 }, expect: { s: '152.530', p: '0.286', es: '19.07', ep: '0.04' } },
      { inputs: { l1: 100, l2: 47, l3: 68, i: 8 }, expect: { s: '215.000', p: '21.747', es: '6,880.00', ep: '695.92' } },
    ],
  },
  {
    slug: 'rl-time-constant-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'RL Circuit Time Constant and Current Rise Calculator',
    h1: 'RL Time Constant Calculator',
    metaDescription:
      'Find the time constant of a resistor and inductor in series, the final current and the current after a chosen time on switching on a DC supply.',
    about:
      'When a coil is connected to a battery, the current does not jump to its final value. The inductor resists the change, and the current climbs along an exponential curve toward the value the resistor allows. The speed of that climb is set by the inductance divided by the resistance. Enter the resistance, the inductance in millihenries, the supply voltage and a time in milliseconds. The page gives the time constant, the final current, the current at your chosen time and the time to reach 99 percent.',
    inputs: [
      num('R', 'Resistance (Ω)', 47, 0.0001, 100000000),
      num('L', 'Inductance (mH)', 120, 0.0001, 100000000),
      num('V', 'Supply voltage (V)', 12, 0, 1000000),
      num('t', 'Time after switching on (ms)', 5, 0, 100000000),
    ],
    outputs: [
      out('tau', 'Time constant (ms)', true),
      out('imax', 'Final current (mA)'),
      out('it', 'Current at the chosen time (mA)'),
      out('t99', 'Time to reach 99% (ms)'),
    ],
    calculate: (i) => {
      const [r, l, v, t] = [i.R, i.L, i.V, i.t].map(toD);
      const tau = l.div(r);
      const final = v.div(r).mul(1000);
      return {
        tau: fmtFixed(tau, 3),
        imax: fmtFixed(final, 1),
        it: fmtFixed(final.mul(D(1).minus(t.div(tau).neg().exp())), 2),
        t99: fmtFixed(tau.mul(D(100).ln()), 2),
      };
    },
    formulaDescription:
      'τ = L ÷ R. The current is I(t) = (V ÷ R) × (1 − e^(−t ÷ τ)). It reaches 63.2 percent of the final value after one τ and 99 percent after τ × ln 100, about 4.6 τ.',
    formulaLatex: 'I(t) = \\dfrac{V}{R}\\left(1 - e^{-t/\\tau}\\right), \\quad \\tau = \\dfrac{L}{R}',
    workedExample:
      'A 120 mH coil with 47 Ω and 12 V has τ = 120 ÷ 47 = 2.553 ms. The final current is 255.3 mA, after 5 ms it has reached 219.30 mA, and 99 percent of the final value is reached after 11.76 ms.',
    faq: [
      {
        question: 'What happens when the supply is switched off?',
        answer: 'The current decays along the mirror curve, I = I0 × e^(−t ÷ τ), with the same time constant. A flyback diode gives the current a safe path.',
      },
      {
        question: 'Does the coil resistance count?',
        answer: 'Yes. Add the winding resistance to R, since it sits in series and sets the final current together with any resistor.',
      },
      {
        question: 'How does it compare with an RC circuit?',
        answer:
          'Both rise along the same exponential shape. For the RC circuit the time constant is R times C, here it is L divided by R, so more inductance slows it down.',
      },
    ],
    scenarios: varied(
      'rl-time-constant-calculator',
      7,
      [
        { name: 'R', lo: 2, hi: 900, step: 1 },
        { name: 'L', lo: 5, hi: 1800, step: 5 },
        { name: 'V', lo: 3, hi: 48, step: 0.5 },
        { name: 't', lo: 0.5, hi: 120, step: 0.5 },
      ],
      [],
      (v) => `coil ${v.L} mH on ${v.R} after ${v.t} ms`,
    ),
    introOutputs: ['it'],
    relatedSlugs: ['rc-time-constant-calculator', 'solenoid-inductance-calculator', 'inductor-combination-calculator'],
    checks: [
      { inputs: {}, expect: { tau: '2.553', imax: '255.3', it: '219.30', t99: '11.76' } },
      { inputs: { t: 0 }, expect: { tau: '2.553', imax: '255.3', it: '0.00', t99: '11.76' } },
      { inputs: { R: 1000, L: 2500, V: 5, t: 10 }, expect: { tau: '2.500', imax: '5.0', it: '4.91', t99: '11.51' } },
      { inputs: { R: 0.8, L: 15, V: 24, t: 40 }, expect: { tau: '18.750', imax: '30,000.0', it: '26,446.75', t99: '86.35' } },
    ],
  },
  {
    slug: 'solenoid-inductance-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Magnetism',
    title: 'Solenoid Inductance Calculator from Turns and Dimensions',
    h1: 'Solenoid Inductance Calculator',
    metaDescription:
      'Work out the inductance of a long air or iron-core solenoid from its turns, length, diameter and core permeability, and the energy it stores.',
    about:
      'A long coil of wire wound on a form stores energy in its magnetic field, and how much it resists changes in current is its inductance. It grows with the square of the number of turns and with the cross-section, shrinks with length, and is multiplied by the relative permeability of any core. Enter the turns, length and diameter in centimetres, the core permeability and a current. The page returns the inductance in millihenries, the stored energy and the turn density.',
    inputs: [
      num('N', 'Number of turns', 400, 1, 10000000),
      num('len', 'Coil length (cm)', 12, 0.01, 100000),
      num('dia', 'Coil diameter (cm)', 3, 0.01, 100000),
      num('mur', 'Relative permeability of the core', 1, 1, 1000000),
      num('I', 'Current (A)', 1.5, 0, 100000),
    ],
    outputs: [out('L', 'Inductance (mH)', true), out('E', 'Stored energy (mJ)'), out('n', 'Turns per metre')],
    calculate: (i) => {
      const [n, len, dia, mur, cur] = [i.N, i.len, i.dia, i.mur, i.I].map(toD);
      const lengthM = len.div(100);
      const area = PI.mul(dia.div(200).pow(2));
      const ind = MU0.mul(mur).mul(n.pow(2)).mul(area).div(lengthM);
      return { L: fmtFixed(ind.mul(1000), 4), E: fmtFixed(ind.mul(cur.pow(2)).div(2).mul(1000), 4), n: fmtFixed(n.div(lengthM), 1) };
    },
    formulaDescription:
      'L = μ0 × μr × N² × A ÷ l, with μ0 = 1.25663706212 × 10⁻⁶ H/m, A = π (d ÷ 2)² and l the coil length. Energy E = ½ L I². Accurate when the coil is much longer than it is wide.',
    formulaLatex: 'L = \\dfrac{\\mu_0\\mu_r N^{2} A}{\\ell}',
    workedExample:
      'A 400-turn air coil, 12 cm long and 3 cm across, has an area of 7.069 × 10⁻⁴ m2, so L = 1.2566 × 10⁻⁶ × 160,000 × 7.069 × 10⁻⁴ ÷ 0.12 = 1.1844 mH. At 1.5 A it stores 1.3324 mJ, with 3,333.3 turns per metre.',
    faq: [
      {
        question: 'What does an iron core do?',
        answer: 'It multiplies the inductance by its relative permeability, which can be hundreds or thousands, until the core saturates at high current.',
      },
      {
        question: 'Why does the length enter in the denominator?',
        answer: 'For the same turns, a longer coil spreads the field over more space and links less flux per turn.',
      },
      {
        question: 'How accurate is it for a short, fat coil?',
        answer:
          'Less accurate. The formula assumes a long solenoid, and fringing at the ends reduces the true inductance for a coil whose length is not several times its diameter.',
      },
    ],
    scenarios: varied(
      'solenoid-inductance-calculator',
      7,
      [
        { name: 'N', lo: 30, hi: 4800, step: 10 },
        { name: 'len', lo: 2, hi: 60, step: 0.5 },
        { name: 'dia', lo: 0.5, hi: 9, step: 0.1 },
        { name: 'mur', lo: 1, hi: 600, step: 1 },
        { name: 'I', lo: 0.1, hi: 6, step: 0.1 },
      ],
      [],
      (v) => `winding ${v.N} turns, core ${v.mur}`,
    ),
    introOutputs: ['L'],
    relatedSlugs: ['solenoid-field-calculator', 'inductor-combination-calculator', 'rl-time-constant-calculator'],
    checks: [
      { inputs: {}, expect: { L: '1.1844', E: '1.3324', n: '3,333.3' } },
      { inputs: { mur: 800 }, expect: { L: '947.4820', E: '1,065.9173', n: '3,333.3' } },
      { inputs: { N: 2500, len: 30, dia: 6, mur: 1, I: 0.2 }, expect: { L: '74.0220', E: '1.4804', n: '8,333.3' } },
      { inputs: { N: 60, len: 4, dia: 1, mur: 1, I: 3 }, expect: { L: '0.0089', E: '0.0400', n: '1,500.0' } },
    ],
  },
  {
    slug: 'electric-field-point-charge-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'Electric Field of a Point Charge Calculator',
    h1: 'Electric Field of a Point Charge Calculator',
    metaDescription:
      'Calculate the electric field strength and electric potential at a distance from a point charge, and the force on a small test charge placed there.',
    about:
      'Every charge sets up an electric field around it that falls off with the square of the distance, and a potential that falls off with the distance itself. A second charge placed in that field feels a push or a pull. Enter the source charge and a test charge in nanocoulombs and the distance in centimetres. Use a negative sign for negative charge. The page gives the field magnitude, the potential, the force on the test charge in micronewtons and whether it is attracted or repelled.',
    inputs: [
      num('q', 'Source charge (nC)', 25, -1000000000, 1000000000),
      num('r', 'Distance (cm)', 40, 0.001, 10000000),
      num('qt', 'Test charge (nC)', 3, -1000000000, 1000000000),
    ],
    outputs: [out('E', 'Field strength (N/C)', true), out('V', 'Potential (V)'), out('F', 'Force on the test charge (µN)'), out('kind', 'Nature of the force')],
    calculate: (i) => {
      const q = toD(i.q).mul('1e-9');
      const r = toD(i.r).div(100);
      const qt = toD(i.qt).mul('1e-9');
      const field = K_E.mul(q.abs()).div(r.pow(2));
      const product = q.mul(qt);
      return {
        E: fmtFixed(field, 2),
        V: fmtFixed(K_E.mul(q).div(r), 2),
        F: fmtFixed(field.mul(qt.abs()).mul('1e6'), 3),
        kind: product.gt(0) ? 'Repulsive' : product.lt(0) ? 'Attractive' : 'None',
      };
    },
    formulaDescription:
      'E = k |q| ÷ r², V = k q ÷ r and F = |q_test| × E, with k = 8.9875517923 × 10⁹ N m2/C2. The field points away from a positive source and toward a negative one.',
    formulaLatex: 'E = \\dfrac{kq}{r^{2}}, \\quad V = \\dfrac{kq}{r}',
    workedExample:
      'A 25 nC charge at 40 cm gives E = 8.98755 × 10⁹ × 25 × 10⁻⁹ ÷ 0.16 = 1,404.30 N/C and a potential of 561.72 V. A 3 nC test charge of the same sign feels 4.213 µN, a repulsion.',
    faq: [
      {
        question: 'Why is potential a plain number while the field has a direction?',
        answer:
          'Potential is an energy per charge and has no direction, so it carries only a sign, while the field is a vector pointing away from or toward the source.',
      },
      {
        question: 'What happens at very small distances?',
        answer: 'The field grows without limit for a perfect point charge, but real charges have a size, so the formula only holds outside the object.',
      },
      {
        question: 'How does this relate to Coulomb law?',
        answer: 'The force between two charges is the second charge times the field of the first, so the two descriptions give the same answer.',
      },
    ],
    scenarios: varied(
      'electric-field-point-charge-calculator',
      7,
      [
        { name: 'q', lo: -90, hi: 140, step: 0.5 },
        { name: 'r', lo: 1, hi: 220, step: 0.5 },
        { name: 'qt', lo: -30, hi: 60, step: 0.5 },
      ],
      [],
      (v) => `source ${v.q} nC at ${v.r} cm`,
    ),
    introOutputs: ['V'],
    relatedSlugs: ['coulombs-law-calculator', 'capacitor-energy-calculator', 'magnetic-flux-calculator'],
    checks: [
      { inputs: {}, expect: { E: '1,404.30', V: '561.72', F: '4.213', kind: 'Repulsive' } },
      { inputs: { q: -25 }, expect: { E: '1,404.30', V: '-561.72', F: '4.213', kind: 'Attractive' } },
      { inputs: { q: 8, r: 2.5, qt: -1.5 }, expect: { E: '115,040.66', V: '2,876.02', F: '172.561', kind: 'Attractive' } },
      { inputs: { q: 0.6, r: 150, qt: 40 }, expect: { E: '2.40', V: '3.60', F: '0.096', kind: 'Repulsive' } },
    ],
  },
  {
    slug: 'magnetic-flux-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Magnetism',
    title: 'Magnetic Flux Calculator: Field, Area and Angle',
    h1: 'Magnetic Flux Calculator',
    metaDescription:
      'Find the magnetic flux through a loop or coil from the field strength, the area and the tilt of the loop, with the flux linkage for several turns.',
    about:
      'Magnetic flux measures how much of a magnetic field passes through a surface. It is the field strength times the area, reduced by the cosine of the angle between the field and the normal to the surface, so a loop face-on to the field catches the most and one edge-on catches none. Enter the field in millitesla, the area in square centimetres, the angle and the number of turns. The page returns the flux, the flux linkage of the whole coil and the maximum possible flux.',
    inputs: [
      num('B', 'Magnetic field (mT)', 85, 0, 1000000),
      num('A', 'Loop area (cm2)', 120, 0.01, 100000000),
      num('ang', 'Angle between field and loop normal (degrees)', 35, 0, 90),
      num('N', 'Number of turns', 50, 1, 1000000),
    ],
    outputs: [out('phi', 'Magnetic flux (mWb)', true), out('link', 'Flux linkage of the coil (mWb)'), out('mx', 'Maximum flux at zero angle (mWb)')],
    calculate: (i) => {
      const b = toD(i.B).div(1000);
      const area = toD(i.A).div(10000);
      const maxFlux = b.mul(area);
      const flux = maxFlux.mul(cosDeg(toD(i.ang)));
      return { phi: fmtFixed(flux.mul(1000), 4), link: fmtFixed(flux.mul(toD(i.N)).mul(1000), 3), mx: fmtFixed(maxFlux.mul(1000), 4) };
    },
    formulaDescription:
      'Φ = B × A × cos(angle), measured in webers. The flux linkage of a coil with N turns is N × Φ. By Faraday law, the voltage induced in the coil equals the rate of change of this linkage.',
    formulaLatex: '\\Phi = B A \\cos\\theta',
    workedExample:
      'A 85 mT field through a 120 cm2 loop gives a maximum of 1.0200 mWb. Tilted 35 degrees from face-on, the flux is 1.0200 × 0.8192 = 0.8355 mWb, and for 50 turns the linkage is 41.777 mWb.',
    faq: [
      {
        question: 'What is the angle measured against?',
        answer: 'The line perpendicular to the loop, not the loop plane. At zero degrees the field hits the loop face-on.',
      },
      {
        question: 'Why does flux matter?',
        answer: 'A changing flux induces a voltage, which is how generators, transformers and induction cooktops work.',
      },
      {
        question: 'How do I convert to other units?',
        answer: 'One milliweber is 0.001 Wb, which equals 100,000 maxwells in the older CGS system.',
      },
    ],
    scenarios: varied(
      'magnetic-flux-calculator',
      7,
      [
        { name: 'B', lo: 0.5, hi: 1800, step: 0.5 },
        { name: 'A', lo: 2, hi: 3500, step: 1 },
        { name: 'ang', lo: 0, hi: 85, step: 5 },
        { name: 'N', lo: 1, hi: 1200, step: 1 },
      ],
      [],
      (v) => `loop ${v.A} tilted ${v.ang} in ${v.B}`,
    ),
    introOutputs: ['link'],
    relatedSlugs: ['induced-emf-calculator', 'solenoid-field-calculator', 'magnetic-force-calculator'],
    checks: [
      { inputs: {}, expect: { phi: '0.8355', link: '41.777', mx: '1.0200' } },
      { inputs: { ang: 0 }, expect: { phi: '1.0200', link: '51.000', mx: '1.0200' } },
      { inputs: { ang: 90 }, expect: { phi: '0.0000', link: '0.000', mx: '1.0200' } },
      { inputs: { B: 0.5, A: 2500, ang: 75, N: 1 }, expect: { phi: '0.0324', link: '0.032', mx: '0.1250' } },
      { inputs: { B: 1500, A: 15, ang: 60, N: 800 }, expect: { phi: '1.1250', link: '900.000', mx: '2.2500' } },
    ],
  },
  {
    slug: 'parallel-wires-force-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Magnetism',
    title: 'Force Between Two Parallel Current-Carrying Wires Calculator',
    h1: 'Force Between Parallel Wires Calculator',
    metaDescription: 'Calculate the magnetic force per metre and total force between two long parallel wires, and whether they attract or repel.',
    about:
      'Two wires carrying current act on each other through their magnetic fields, even with nothing touching. When the currents run the same way the wires are pulled together, and when they run in opposite directions they are pushed apart. The force grows with both currents and falls with the gap between them. Enter the two currents, the gap in millimetres, the length of wire and the relative direction. The page returns the force per metre, the total force and the behaviour.',
    inputs: [
      num('i1', 'Current in wire 1 (A)', 120, 0, 10000000),
      num('i2', 'Current in wire 2 (A)', 80, 0, 10000000),
      num('dist', 'Distance between the wires (mm)', 25, 0.01, 1000000),
      num('length', 'Length of wire (m)', 3, 0.001, 1000000),
      sel('dir', 'Direction of the currents', 'same', [
        ['same', 'Same direction'],
        ['opposite', 'Opposite directions'],
      ]),
    ],
    outputs: [out('F', 'Total force (N)', true), out('per', 'Force per metre (mN/m)'), out('kind', 'Behaviour')],
    calculate: (i) => {
      const per = MU0.mul(toD(i.i1))
        .mul(toD(i.i2))
        .div(PI.mul(2).mul(toD(i.dist).div(1000)));
      return {
        F: fmtFixed(per.mul(toD(i.length)), 4),
        per: fmtFixed(per.mul(1000), 3),
        kind: String(i.dir) === 'opposite' ? 'Repel each other' : 'Attract each other',
      };
    },
    formulaDescription:
      'F ÷ L = μ0 × I1 × I2 ÷ (2π d), with μ0 = 1.25663706212 × 10⁻⁶ H/m. Total force = (F ÷ L) × length. This is accurate for long straight wires whose gap is small compared with their length.',
    formulaLatex: '\\dfrac{F}{L} = \\dfrac{\\mu_0 I_1 I_2}{2\\pi d}',
    workedExample:
      'Currents of 120 A and 80 A in the same direction, 25 mm apart, give a force of 76.800 mN per metre. Over 3 m of wire the total is 0.2304 N and the wires are drawn together.',
    faq: [
      {
        question: 'How was this once used to define the ampere?',
        answer:
          'Until 2019 one ampere was defined as the current that gives 2 × 10⁻⁷ newtons per metre between two wires one metre apart. The ampere is now tied to the elementary charge instead.',
      },
      {
        question: 'Why do bus bars need bracing?',
        answer:
          'During a short circuit the currents reach tens of thousands of amperes and the force between neighbouring conductors grows with their product, enough to bend rigid copper bars.',
      },
      {
        question: 'Does the wire thickness matter?',
        answer: 'Not for round wires when the distance is measured between their centres and the gap is much larger than the diameter.',
      },
    ],
    scenarios: varied(
      'parallel-wires-force-calculator',
      7,
      [
        { name: 'i1', lo: 5, hi: 2400, step: 5 },
        { name: 'i2', lo: 5, hi: 1800, step: 5 },
        { name: 'dist', lo: 3, hi: 400, step: 1 },
        { name: 'length', lo: 0.5, hi: 40, step: 0.5 },
      ],
      [{ name: 'dir', options: ['same', 'opposite'] }],
      (v) => `busbar ${v.i1}/${v.i2} A, ${v.dist} mm, ${v.dir}`,
    ),
    introOutputs: ['per'],
    relatedSlugs: ['straight-wire-field-calculator', 'magnetic-force-calculator', 'solenoid-field-calculator'],
    checks: [
      { inputs: {}, expect: { F: '0.2304', per: '76.800', kind: 'Attract each other' } },
      { inputs: { dir: 'opposite' }, expect: { F: '0.2304', per: '76.800', kind: 'Repel each other' } },
      { inputs: { i1: 5, i2: 5, dist: 2, length: 0.5 }, expect: { F: '0.0013', per: '2.500', kind: 'Attract each other' } },
      { inputs: { i1: 1500, i2: 900, dist: 300, length: 25, dir: 'opposite' }, expect: { F: '22.5000', per: '900.000', kind: 'Repel each other' } },
    ],
  },

  // ---------------------------------------------------------------- astronomy
  {
    slug: 'surface-gravity-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Gravity',
    title: 'Surface Gravity Calculator for a Planet or Moon',
    h1: 'Surface Gravity Calculator',
    metaDescription:
      'Find the gravitational acceleration at the surface of a planet or moon from its mass and radius in Earth units, and the weight of a 70 kg person.',
    about:
      'The pull you feel standing on a world depends on how much mass it has and how far you are from its centre. A planet twice as massive but also larger can end up with only slightly more surface gravity than Earth. Enter the mass as a multiple of the Earth mass and the radius as a multiple of the Earth radius. The page gives the surface gravity, its ratio to standard gravity and the weight a 70 kilogram person would register there.',
    inputs: [num('M', 'Mass (Earth masses)', 1.9, 0.00001, 100000), num('R', 'Radius (Earth radii)', 1.4, 0.001, 1000)],
    outputs: [out('g', 'Surface gravity (m/s2)', true), out('rel', 'Compared with standard gravity'), out('wt', 'Weight of a 70 kg person (N)')],
    calculate: (i) => {
      const g = G_NEWTON.mul('5.972e24')
        .mul(toD(i.M))
        .div(D('6371000').mul(toD(i.R)).pow(2));
      return { g: fmtFixed(g, 3), rel: fmtFixed(g.div(G0), 3), wt: fmtFixed(g.mul(70), 1) };
    },
    formulaDescription:
      'g = G M ÷ r², with G = 6.6743 × 10⁻¹¹, M in kilograms and r in metres. Earth mass 5.972 × 10²⁴ kg and Earth radius 6,371 km are the units. Standard gravity is 9.80665 m/s2.',
    formulaLatex: 'g = \\dfrac{GM}{r^{2}}',
    workedExample:
      'A super-Earth with 1.9 Earth masses and 1.4 Earth radii has g = 9.819 × 1.9 ÷ 1.96 = 9.519 m/s2, which is 0.971 of standard gravity. A 70 kg person would weigh 666.4 N there.',
    faq: [
      {
        question: 'Why does a heavier planet not always have stronger gravity?',
        answer:
          'Gravity depends on mass divided by radius squared. A planet with a lot of low-density material is big and spread out, so the extra radius offsets the mass.',
      },
      {
        question: 'Does this give the weight at the equator of a spinning planet?',
        answer: 'Not exactly. Rotation reduces the effective gravity a little at the equator, by under one percent for Earth.',
      },
      {
        question: 'How do I use it for a moon?',
        answer:
          'Enter the moon mass and radius as fractions of the Earth values. Our Moon is 0.0123 Earth masses and 0.2727 Earth radii, giving about 1.62 m/s2.',
      },
    ],
    scenarios: varied(
      'surface-gravity-calculator',
      7,
      [
        { name: 'M', lo: 0.005, hi: 320, step: 0.005 },
        { name: 'R', lo: 0.12, hi: 11.5, step: 0.01 },
      ],
      [],
      (v) => `world ${v.M} mass, ${v.R} radius`,
    ),
    introOutputs: ['g'],
    relatedSlugs: ['gravitational-force-calculator', 'escape-velocity-calculator', 'weight-calculator'],
    checks: [
      { inputs: {}, expect: { g: '9.519', rel: '0.971', wt: '666.4' } },
      { inputs: { M: 1, R: 1 }, expect: { g: '9.820', rel: '1.001', wt: '687.4' } },
      { inputs: { M: 0.0123, R: 0.2727 }, expect: { g: '1.624', rel: '0.166', wt: '113.7' } },
      { inputs: { M: 317.8, R: 11.2 }, expect: { g: '24.879', rel: '2.537', wt: '1,741.5' } },
    ],
  },
  {
    slug: 'light-travel-time-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Gravity',
    title: 'Light Travel Time Calculator: How Long Light Takes to Cover a Distance',
    h1: 'Light Travel Time Calculator',
    metaDescription:
      'Find how long light or a radio signal takes to cross a distance in kilometres, astronomical units or light years, one way and round trip.',
    about:
      'Light covers about 300,000 kilometres every second, which is fast on the scale of a room and slow on the scale of the solar system. The delay matters for spacecraft commands, radio astronomy and for understanding that the stars are seen as they were years ago. Enter a distance and pick its unit. The page gives the one-way time and the round-trip time in a sensible unit, along with the delay in seconds.',
    inputs: [
      num('dist', 'Distance', 2.7, 0.000001, 1000000000000),
      sel('unit', 'Unit of distance', 'au', [
        ['km', 'Kilometres'],
        ['mkm', 'Million kilometres'],
        ['au', 'Astronomical units'],
        ['ly', 'Light years'],
      ]),
    ],
    outputs: [out('one', 'One-way travel time', true), out('rt', 'Round-trip time'), out('sec', 'One-way delay (seconds)')],
    calculate: (i) => {
      const metres = toD(i.dist).mul(D(DISTANCE_UNIT[String(i.unit)] ?? DISTANCE_UNIT.au));
      const s = metres.div(C);
      return { one: duration(s), rt: duration(s.mul(2)), sec: fmtFixed(s, 3) };
    },
    formulaDescription:
      'Time = distance ÷ c with c = 299,792,458 m/s. One astronomical unit is 149,597,870,700 m and a light year is 9,460,730,472,580,800 m, exactly one Julian year of light travel.',
    formulaLatex: 't = \\dfrac{d}{c}',
    workedExample:
      'At 2.7 astronomical units, the distance is 4.039 × 10¹¹ m. Light needs 1,347.313 seconds, which is 22.46 minutes one way, so a command and its reply take 44.91 minutes.',
    faq: [
      {
        question: 'Why is a light year exactly one year of travel?',
        answer: 'It is defined as the distance light covers in one Julian year of 365.25 days, so entering 1 light year returns exactly one year.',
      },
      {
        question: 'Does the signal travel at this speed in air or fibre?',
        answer: 'In vacuum, yes. In glass fibre it is about a third slower, and in air very slightly slower than the vacuum value.',
      },
      {
        question: 'How far away is the Moon in light time?',
        answer: 'About 1.28 seconds. Enter 384,400 kilometres to see it.',
      },
    ],
    scenarios: varied(
      'light-travel-time-calculator',
      7,
      [{ name: 'dist', lo: 0.3, hi: 2400, step: 0.05 }],
      [{ name: 'unit', options: ['km', 'mkm', 'au', 'ly'] }],
      (v) => `signal over ${v.dist} ${v.unit}`,
    ),
    introOutputs: ['one'],
    relatedSlugs: ['surface-gravity-calculator', 'speed-distance-time-calculator', 'wavelength-calculator'],
    checks: [
      { inputs: {}, expect: { one: '22.46 minutes', rt: '44.91 minutes', sec: '1,347.313' } },
      { inputs: { dist: 1, unit: 'ly' }, expect: { one: '1.000 years', rt: '2.000 years', sec: '31,557,600.000' } },
      { inputs: { dist: 384400, unit: 'km' }, expect: { one: '1.282 seconds', rt: '2.564 seconds', sec: '1.282' } },
      { inputs: { dist: 227.9, unit: 'mkm' }, expect: { one: '12.67 minutes', rt: '25.34 minutes', sec: '760.193' } },
      { inputs: { dist: 4.24, unit: 'ly' }, expect: { one: '4.240 years', rt: '8.480 years', sec: '133,804,224.000' } },
    ],
  },
  {
    slug: 'synodic-period-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Gravity',
    title: 'Synodic Period Calculator: Time Between Alignments of Two Orbits',
    h1: 'Synodic Period Calculator',
    metaDescription: 'Compute how often one orbiting body laps another, as seen from the same starting alignment, from the two orbital periods.',
    about:
      'Two planets orbiting the same star line up again only when the faster one has gained a full lap on the slower. The time between repeated alignments, such as one opposition of Mars to the next, is the synodic period, and it is longer than either orbit. Enter the two orbital periods in days. The page gives the synodic period in days and years and the number of laps the faster body makes between alignments.',
    inputs: [num('p1', 'Orbital period 1 (days)', 365.25, 0.01, 100000000), num('p2', 'Orbital period 2 (days)', 224.7, 0.01, 100000000)],
    outputs: [out('days', 'Synodic period (days)', true), out('years', 'Synodic period (years)'), out('laps', 'Laps of the faster body')],
    calculate: (i) => {
      const p1 = toD(i.p1);
      const p2 = toD(i.p2);
      if (p1.eq(p2)) return say(['days', 'years', 'laps'], 'Equal periods never lap');
      const s = p1.mul(p2).div(p1.minus(p2).abs());
      return { days: fmtFixed(s, 2), years: fmtFixed(s.div('365.25'), 3), laps: fmtFixed(s.div(p1.lt(p2) ? p1 : p2), 3) };
    },
    formulaDescription:
      '1 ÷ S = |1 ÷ P1 − 1 ÷ P2|, which is S = P1 × P2 ÷ |P1 − P2|. Both periods must use the same unit. The faster body completes S ÷ P_short laps in that time.',
    formulaLatex: 'S = \\dfrac{P_1 P_2}{|P_1 - P_2|}',
    workedExample:
      'Earth takes 365.25 days and Venus 224.7 days. S = 365.25 × 224.7 ÷ 140.55 = 583.93 days, or 1.599 years. In that time Venus makes 2.599 laps.',
    faq: [
      {
        question: 'Why is it longer than both orbital periods?',
        answer: 'The faster body has to gain a whole lap, and it only gains at the difference between the two angular rates, which is slower than either rate.',
      },
      {
        question: 'What are the typical uses?',
        answer: 'Planning launch windows, predicting oppositions and conjunctions, and timing observation seasons for a planet.',
      },
      {
        question: 'What if the periods are almost equal?',
        answer: 'The synodic period becomes huge, and when they match exactly the bodies never lap each other, so the page says so.',
      },
    ],
    scenarios: varied(
      'synodic-period-calculator',
      7,
      [
        { name: 'p1', lo: 80, hi: 900, step: 0.5 },
        { name: 'p2', lo: 900, hi: 11000, step: 1 },
      ],
      [],
      (v) => `pair ${v.p1} and ${v.p2}`,
    ),
    introOutputs: ['years'],
    relatedSlugs: ['orbital-period-calculator', 'light-travel-time-calculator', 'surface-gravity-calculator'],
    checks: [
      { inputs: {}, expect: { days: '583.93', years: '1.599', laps: '2.599' } },
      { inputs: { p1: 365.25, p2: 686.98 }, expect: { days: '779.91', years: '2.135', laps: '2.135' } },
      { inputs: { p1: 87.97, p2: 224.7 }, expect: { days: '144.57', years: '0.396', laps: '1.643' } },
      { inputs: { p1: 4332.59, p2: 10759.22 }, expect: { days: '7,253.46', years: '19.859', laps: '1.674' } },
      { inputs: { p1: 100, p2: 100 }, expect: { days: 'Equal periods never lap', years: 'Equal periods never lap', laps: 'Equal periods never lap' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
