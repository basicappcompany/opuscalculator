import { selectField } from '../lib/calc-utils';
import { D, toD, type Dec } from '../lib/decimal';
import { fmtNumber } from '../lib/format';
import { defineCalculator, type Spec } from '../lib/spec';
import { field, varied } from '../lib/spec-helpers';
import type { CalculatorConfig } from '../lib/types';

/**
 * Catalog batch 33 (physics, electricity): the everyday conversions between current, voltage and the three kinds of power on an
 * AC supply: amps to watts, kW, VA; kW to amps; watts to volts; VA to watts and back; kVA to kW. Textbook relations only:
 * real power P = V·I·PF (single phase) or √3·V·I·PF (three phase, line-to-line V), apparent power S = V·I or √3·V·I,
 * reactive power Q = √(S² − P²). A DC supply has no power factor. Each page says it gives the running figure of an ideal load,
 * not wiring advice. Tier 3, so none is live until the cohort gate opens.
 */

const SQRT3 = new D(3).sqrt();
const pos = (name: string, label: string, def: number, max = 1e12) => field(name, label, def, 0.000001, max);
const pf = (def: number) => field('pf', 'Power factor (ignored for DC)', def, 0.01, 1);
const sel = (name: string, label: string, def: string, options: [string, string][]) => ({
  name,
  label,
  type: 'select' as const,
  default: def,
  unitOptions: options.map(([value, text]) => ({ value, label: text })),
  validator: selectField(options.map(([value]) => value) as [string, ...string[]]),
});
const out = (name: string, label: string, highlight = false) => ({ name, label, format: 'text' as const, ...(highlight ? { highlight: true } : {}) });
const u = (x: Dec, dp: number, unit: string): string => `${fmtNumber(x, dp)} ${unit}`;

const SUPPLY: [string, string][] = [
  ['dc', 'DC'],
  ['ac1', 'AC, single phase'],
  ['ac3', 'AC, three phase'],
];
const AC_ONLY: [string, string][] = SUPPLY.slice(1);
const SUPPLY_NAMES = ['dc', 'ac1', 'ac3'];

/** Factor linking real power to V × I: 1 for DC, PF for single phase, √3 × PF for three phase. */
const realFactor = (sup: string, factor: Dec): Dec => (sup === 'dc' ? new D(1) : sup === 'ac3' ? SQRT3.mul(factor) : factor);
/** Factor linking apparent power to V × I: √3 for three phase, otherwise 1. */
const apparentFactor = (sup: string): Dec => (sup === 'ac3' ? SQRT3 : new D(1));
/** Reactive power from apparent and real power, never negative. */
const reactive = (s: Dec, p: Dec): Dec => D.max(s.pow(2).minus(p.pow(2)), 0).sqrt();

const NOT_WIRING =
  'This is the running figure of an ideal load, not wiring advice: cable and fuse sizing must follow local rules and allow for start-up current.';

export const SPECS: Spec[] = [
  {
    slug: 'amps-to-watts-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'Amps to Watts Calculator: DC, Single-Phase and Three-Phase',
    h1: 'Amps to Watts Calculator',
    metaDescription:
      'Turn a current in amps into power in watts from the voltage and, for AC, the power factor, for DC, single-phase and three-phase supplies.',
    about:
      'A current only becomes a power once the voltage is known. On a DC supply the watts are the amps times the volts. On an AC supply the power factor takes a share, and a three-phase supply adds the square root of three when the voltage is measured between two lines. Choose the supply, enter the current, the voltage and the power factor, and the page shows the real power and the apparent power beside it.',
    inputs: [sel('sup', 'Supply', 'ac1', SUPPLY), pos('i', 'Current (A)', 10, 1e9), pos('v', 'Voltage (V)', 230, 1e9), pf(0.9)],
    outputs: [out('w', 'Real power', true), out('va', 'Apparent power')],
    calculate: (x) => {
      const sup = String(x.sup);
      const iv = toD(x.i).mul(toD(x.v));
      return { w: u(iv.mul(realFactor(sup, toD(x.pf))), 2, 'W'), va: u(iv.mul(apparentFactor(sup)), 2, 'VA') };
    },
    formulaDescription:
      'DC: P = V × I. Single-phase AC: P = V × I × PF. Three-phase AC: P = √3 × V(line) × I × PF. The apparent power is V × I, or √3 × V × I for three phase, and equals the watts when the power factor is 1.',
    formulaLatex: 'P = V\\,I\\cos\\varphi',
    workedExample:
      'A single-phase load drawing 10 A at 230 V with a power factor of 0.9 uses P = 230 × 10 × 0.9 = 2,070 W, from an apparent power of 2,300 VA.',
    faq: [
      {
        question: 'Why is a power factor needed?',
        answer: 'On AC, current and voltage can be out of step, so part of the current does no useful work. The power factor is the useful share.',
      },
      {
        question: 'What voltage do I enter for three phase?',
        answer: 'The line-to-line voltage, such as 400 V on many supplies, not the 230 V between a line and neutral.',
      },
      { question: 'Can I use this to pick a cable or fuse?', answer: NOT_WIRING },
    ],
    scenarios: varied(
      'amps-to-watts-calculator',
      12,
      [
        { name: 'i', lo: 0.5, hi: 200, step: 0.5 },
        { name: 'v', lo: 5, hi: 690, step: 1 },
        { name: 'pf', lo: 0.5, hi: 1, step: 0.01 },
      ],
      [{ name: 'sup', options: SUPPLY_NAMES }],
      (v) => `${v.sup}: ${v.i} A at ${v.v} V, pf ${v.pf}`,
    ),
    introOutputs: ['w'],
    relatedSlugs: ['watts-to-amps-calculator', 'electrical-power-calculator', 'power-factor-calculator'],
    checks: [
      { inputs: {}, expect: { w: '2,070 W', va: '2,300 VA' } },
      { inputs: { sup: 'dc', i: 5, v: 12 }, expect: { w: '60 W', va: '60 VA' } },
      { inputs: { sup: 'ac3', i: 25, v: 400, pf: 0.85 }, expect: { w: '14,722.43 W', va: '17,320.51 VA' } },
    ],
  },
  {
    slug: 'amps-to-kw-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'Amps to kW Calculator: Motor and Supply Power from Current',
    h1: 'Amps to kW Calculator',
    metaDescription: 'Convert amps to kilowatts for a motor or a supply, with voltage and power factor, and see the kVA the supply has to deliver.',
    about:
      'Equipment plates and meters often give the current, while capacity is quoted in kilowatts. This page converts one to the other for a chosen supply. It shows the real power in kilowatts, which is what turns into work or heat, and the apparent power in kilovolt-amperes, which is what the supply has to deliver. The gap between the two is the power factor, so a motor running at 0.8 needs a bigger supply than its kilowatts suggest.',
    inputs: [sel('sup', 'Supply', 'ac3', SUPPLY), pos('i', 'Current (A)', 32, 1e9), pos('v', 'Voltage (V)', 400, 1e9), pf(0.8)],
    outputs: [out('kw', 'Real power', true), out('kva', 'Apparent power')],
    calculate: (x) => {
      const sup = String(x.sup);
      const iv = toD(x.i).mul(toD(x.v)).div(1000);
      return { kw: u(iv.mul(realFactor(sup, toD(x.pf))), 2, 'kW'), kva: u(iv.mul(apparentFactor(sup)), 2, 'kVA') };
    },
    formulaDescription:
      'kW = V × I × PF ÷ 1,000 for single-phase AC, √3 × V × I × PF ÷ 1,000 for three-phase AC with line-to-line voltage, and V × I ÷ 1,000 for DC. The kVA is the same without the power factor.',
    formulaLatex: 'P_{kW} = \\dfrac{\\sqrt{3}\\,V\\,I\\cos\\varphi}{1000}',
    workedExample:
      'A three-phase motor drawing 32 A at 400 V with a power factor of 0.8: P = √3 × 400 × 32 × 0.8 ÷ 1,000 = 17.74 kW, from 22.17 kVA of apparent power.',
    faq: [
      { question: 'Is kW the same as kVA?', answer: 'Only when the power factor is 1. Otherwise kW is the power factor times the kVA.' },
      {
        question: 'Does the current on a motor plate give the shaft power?',
        answer: 'No. The result is the electrical power drawn. The shaft power is lower by the motor efficiency.',
      },
      { question: 'Which voltage goes in for a three-phase motor?', answer: 'The line-to-line voltage written on the plate or measured between two lines.' },
    ],
    scenarios: varied(
      'amps-to-kw-calculator',
      12,
      [
        { name: 'i', lo: 1, hi: 400, step: 1 },
        { name: 'v', lo: 24, hi: 690, step: 1 },
        { name: 'pf', lo: 0.6, hi: 1, step: 0.01 },
      ],
      [{ name: 'sup', options: SUPPLY_NAMES }],
      (v) => `${v.sup} at ${v.i} A, ${v.v} V, pf ${v.pf}`,
    ),
    introOutputs: ['kw'],
    relatedSlugs: ['amps-to-watts-calculator', 'kw-to-kva-calculator', 'kva-to-amps-calculator'],
    checks: [
      { inputs: {}, expect: { kw: '17.74 kW', kva: '22.17 kVA' } },
      { inputs: { sup: 'ac1', i: 16, v: 230, pf: 1 }, expect: { kw: '3.68 kW', kva: '3.68 kVA' } },
      { inputs: { sup: 'dc', i: 100, v: 48 }, expect: { kw: '4.8 kW', kva: '4.8 kVA' } },
    ],
  },
  {
    slug: 'amps-to-va-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'Amps to VA Calculator: Apparent Power from Current and Voltage',
    h1: 'Amps to VA Calculator',
    metaDescription: 'Convert amps to volt-amperes (VA and kVA) for a single-phase or three-phase AC supply from the current and the voltage.',
    about:
      'Volt-amperes measure how much a supply has to deliver, whatever part of it ends up as useful work. Multiply the current by the voltage and you have the apparent power of a single-phase supply; a three-phase supply adds a factor of the square root of three. No power factor is needed here, which is why transformers, generators and uninterruptible power supplies are rated in VA or kVA rather than in watts.',
    inputs: [sel('sup', 'Supply', 'ac1', AC_ONLY), pos('i', 'Current (A)', 16, 1e9), pos('v', 'Voltage (V)', 120, 1e9)],
    outputs: [out('va', 'Apparent power', true), out('kva', 'In kilovolt-amperes')],
    calculate: (x) => {
      const s = toD(x.i)
        .mul(toD(x.v))
        .mul(apparentFactor(String(x.sup)));
      return { va: u(s, 2, 'VA'), kva: u(s.div(1000), 3, 'kVA') };
    },
    formulaDescription:
      'Single phase: S = V × I. Three phase: S = √3 × V(line) × I. One kilovolt-ampere is 1,000 VA. The power factor does not enter the apparent power.',
    formulaLatex: 'S = V\\,I \\quad\\text{or}\\quad S = \\sqrt{3}\\,V\\,I',
    workedExample:
      'A 16 A single-phase circuit at 120 V carries S = 120 × 16 = 1,920 VA, which is 1.92 kVA. A 20 A three-phase feed at 400 V carries √3 × 400 × 20 = 13,856.41 VA.',
    faq: [
      {
        question: 'Why do generators and UPS units use VA?',
        answer: 'Because their limit is the current they can deliver at a voltage, whatever the power factor of the load turns out to be.',
      },
      { question: 'How do I get watts from VA?', answer: 'Multiply by the power factor of the load. A power factor of 0.8 turns 1,000 VA into 800 W.' },
      { question: 'Why is there no DC option?', answer: 'On DC the volt-amperes and the watts are the same number, so the amps to watts page covers it.' },
    ],
    scenarios: varied(
      'amps-to-va-calculator',
      12,
      [
        { name: 'i', lo: 0.5, hi: 500, step: 0.5 },
        { name: 'v', lo: 12, hi: 690, step: 1 },
      ],
      [{ name: 'sup', options: ['ac1', 'ac3'] }],
      (v) => `${v.sup}: ${v.i} A at ${v.v} V`,
    ),
    introOutputs: ['va'],
    relatedSlugs: ['amps-to-watts-calculator', 'kva-to-amps-calculator', 'power-factor-calculator'],
    checks: [
      { inputs: {}, expect: { va: '1,920 VA', kva: '1.92 kVA' } },
      { inputs: { sup: 'ac3', i: 20, v: 400 }, expect: { va: '13,856.41 VA', kva: '13.856 kVA' } },
      { inputs: { i: 8.5, v: 230 }, expect: { va: '1,955 VA', kva: '1.955 kVA' } },
    ],
  },
  {
    slug: 'kw-to-amps-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'kW to Amps Calculator: Current from Power for DC and AC',
    h1: 'kW to Amps Calculator',
    metaDescription: 'Convert kilowatts to amps for a DC, single-phase or three-phase supply from the voltage and power factor, with the kVA drawn.',
    about:
      'Equipment is often rated in kilowatts while the supply is described by its voltage, so the useful question is how much current that rating will draw. Divide the power by the voltage and, on AC, by the power factor; a three-phase supply also divides by the square root of three. The page returns the current in amps and the apparent power in kilovolt-amperes, so you can see how far the supply has to be loaded.',
    inputs: [sel('sup', 'Supply', 'ac3', SUPPLY), pos('kw', 'Power (kW)', 15, 1e9), pos('v', 'Voltage (V)', 400, 1e9), pf(0.85)],
    outputs: [out('i', 'Current', true), out('kva', 'Apparent power')],
    calculate: (x) => {
      const sup = String(x.sup);
      const w = toD(x.kw).mul(1000);
      const f = realFactor(sup, toD(x.pf));
      return { i: u(w.div(toD(x.v).mul(f)), 2, 'A'), kva: u(w.div(f).mul(apparentFactor(sup)).div(1000), 2, 'kVA') };
    },
    formulaDescription:
      'DC: I = P ÷ V. Single-phase AC: I = P ÷ (V × PF). Three-phase AC: I = P ÷ (√3 × V(line) × PF), with P in watts. The apparent power is P ÷ PF for a single phase and √3 × V × I for three phase.',
    formulaLatex: 'I = \\dfrac{1000\\,P_{kW}}{\\sqrt{3}\\,V\\cos\\varphi}',
    workedExample: 'A 15 kW three-phase load at 400 V with a power factor of 0.85 draws I = 15,000 ÷ (√3 × 400 × 0.85) = 25.47 A, which is 17.65 kVA.',
    faq: [
      {
        question: 'Is the current the same on all three lines?',
        answer: 'For a balanced three-phase load, yes. An unbalanced load needs each line worked out on its own.',
      },
      {
        question: 'What happens to the current if the power factor falls?',
        answer: 'It rises. The same kilowatts at a power factor of 0.7 need about 21 percent more current than at 0.85.',
      },
      { question: 'Can I use this to choose a breaker?', answer: NOT_WIRING },
    ],
    scenarios: varied(
      'kw-to-amps-calculator',
      12,
      [
        { name: 'kw', lo: 0.1, hi: 500, step: 0.1 },
        { name: 'v', lo: 12, hi: 690, step: 1 },
        { name: 'pf', lo: 0.6, hi: 1, step: 0.01 },
      ],
      [{ name: 'sup', options: SUPPLY_NAMES }],
      (v) => `${v.kw} kW, ${v.sup} at ${v.v} V, pf ${v.pf}`,
    ),
    introOutputs: ['i'],
    relatedSlugs: ['watts-to-amps-calculator', 'kva-to-amps-calculator', 'amps-to-kw-calculator'],
    checks: [
      { inputs: {}, expect: { i: '25.47 A', kva: '17.65 kVA' } },
      { inputs: { sup: 'dc', kw: 1.2, v: 24 }, expect: { i: '50 A', kva: '1.2 kVA' } },
      { inputs: { sup: 'ac1', kw: 3, v: 230, pf: 0.95 }, expect: { i: '13.73 A', kva: '3.16 kVA' } },
    ],
  },
  {
    slug: 'watts-to-volts-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'Watts to Volts Calculator: Voltage from Power and Current',
    h1: 'Watts to Volts Calculator',
    metaDescription: 'Find the voltage from a power in watts and a current in amps for a DC, single-phase or three-phase supply, allowing for power factor.',
    about:
      'When you know how much power a device uses and how much current it draws, the voltage follows. On a DC supply it is the watts divided by the amps. On AC the power factor must be allowed for, and on three phase the answer is the line-to-line voltage. This is handy for checking a nameplate, or for spotting a reading that does not add up, such as a power too high for the stated current and voltage.',
    inputs: [sel('sup', 'Supply', 'ac1', SUPPLY), pos('p', 'Power (W)', 1150, 1e12), pos('i', 'Current (A)', 5, 1e9), pf(0.92)],
    outputs: [out('v', 'Voltage', true), out('va', 'Apparent power')],
    calculate: (x) => {
      const sup = String(x.sup);
      const v = toD(x.p).div(toD(x.i).mul(realFactor(sup, toD(x.pf))));
      return { v: u(v, 2, 'V'), va: u(v.mul(toD(x.i)).mul(apparentFactor(sup)), 2, 'VA') };
    },
    formulaDescription:
      'DC: V = P ÷ I. Single-phase AC: V = P ÷ (I × PF). Three-phase AC: V(line) = P ÷ (√3 × I × PF). The apparent power is then V × I, or √3 × V × I for three phase.',
    formulaLatex: 'V = \\dfrac{P}{I\\cos\\varphi}',
    workedExample:
      'A single-phase device using 1,150 W at 5 A with a power factor of 0.92 is on V = 1,150 ÷ (5 × 0.92) = 250 V, which is 1,250 VA of apparent power.',
    faq: [
      {
        question: 'Why is the voltage higher when the power factor is lower?',
        answer: 'For the same watts and amps, a lower power factor means the volts must be higher to make the numbers agree.',
      },
      {
        question: 'What if the result is far from my supply voltage?',
        answer: 'Then one of the three readings is off, or the load is not the simple kind this formula assumes, such as a motor at start-up.',
      },
      { question: 'Is the three-phase result line-to-line?', answer: 'Yes. Divide by the square root of three to get the voltage between a line and neutral.' },
    ],
    scenarios: varied(
      'watts-to-volts-calculator',
      12,
      [
        { name: 'p', lo: 10, hi: 90000, step: 10 },
        { name: 'i', lo: 0.5, hi: 200, step: 0.5 },
        { name: 'pf', lo: 0.6, hi: 1, step: 0.01 },
      ],
      [{ name: 'sup', options: SUPPLY_NAMES }],
      (v) => `${v.sup}: ${v.p} W at ${v.i} A, pf ${v.pf}`,
    ),
    introOutputs: ['v'],
    relatedSlugs: ['ohms-law-calculator', 'watts-to-amps-calculator', 'electrical-power-calculator'],
    checks: [
      { inputs: {}, expect: { v: '250 V', va: '1,250 VA' } },
      { inputs: { sup: 'dc', p: 60, i: 5 }, expect: { v: '12 V', va: '60 VA' } },
      { inputs: { sup: 'ac3', p: 15000, i: 25, pf: 0.85 }, expect: { v: '407.54 V', va: '17,647.06 VA' } },
    ],
  },
  {
    slug: 'va-to-watts-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'VA to Watts Calculator: Real Power from Apparent Power',
    h1: 'VA to Watts Calculator',
    metaDescription: 'Convert volt-amperes to watts with the power factor, and see the reactive power in vars that makes up the difference.',
    about:
      'A supply rated in volt-amperes can only deliver as many watts as the power factor of the load allows. Multiply the VA by the power factor to get the real power, the part that heats, lights or turns something. What is left over circulates between the supply and the load as reactive power, measured in vars. The page gives all three, which is useful when matching a load to a UPS or a generator.',
    inputs: [pos('va', 'Apparent power (VA)', 2500, 1e12), field('pf', 'Power factor', 0.8, 0.01, 1)],
    outputs: [out('w', 'Real power', true), out('kw', 'In kilowatts'), out('var', 'Reactive power')],
    calculate: (x) => {
      const s = toD(x.va);
      const p = s.mul(toD(x.pf));
      return { w: u(p, 2, 'W'), kw: u(p.div(1000), 3, 'kW'), var: u(reactive(s, p), 2, 'var') };
    },
    formulaDescription:
      'P = S × PF, where S is the apparent power in VA. The reactive power is Q = √(S² − P²). At a power factor of 1 the watts equal the VA and Q is zero.',
    formulaLatex: 'P = S\\cos\\varphi,\\quad Q = \\sqrt{S^{2}-P^{2}}',
    workedExample: 'A 2,500 VA unit feeding a load with a power factor of 0.8 can deliver P = 2,500 × 0.8 = 2,000 W, with Q = √(2,500² − 2,000²) = 1,500 var.',
    faq: [
      {
        question: 'Why do UPS units quote both VA and watts?',
        answer: 'The VA is the current limit and the watts is the power limit. The ratio between them is the power factor they assume.',
      },
      {
        question: 'What is a var?',
        answer: 'The unit of reactive power: the part of the apparent power that is stored and returned by inductors and capacitors, not used up.',
      },
      {
        question: 'What power factor should I use if I do not know it?',
        answer: 'Read it from the nameplate or the supply datasheet. Guessing can overstate the usable watts.',
      },
    ],
    scenarios: varied(
      'va-to-watts-calculator',
      12,
      [
        { name: 'va', lo: 50, hi: 150000, step: 50 },
        { name: 'pf', lo: 0.5, hi: 1, step: 0.01 },
      ],
      [],
      (v) => `${v.va} VA at pf ${v.pf}`,
    ),
    introOutputs: ['w'],
    relatedSlugs: ['watts-to-va-calculator', 'power-factor-calculator', 'kva-to-kw-calculator'],
    checks: [
      { inputs: {}, expect: { w: '2,000 W', kw: '2 kW', var: '1,500 var' } },
      { inputs: { va: 1000, pf: 1 }, expect: { w: '1,000 W', kw: '1 kW', var: '0 var' } },
      { inputs: { va: 650, pf: 0.6 }, expect: { w: '390 W', kw: '0.39 kW', var: '520 var' } },
    ],
  },
  {
    slug: 'watts-to-va-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'Watts to VA Calculator: Apparent Power the Supply Must Carry',
    h1: 'Watts to VA Calculator',
    metaDescription: 'Convert watts to volt-amperes with the power factor, plus the kVA and the reactive power, to size a UPS or generator.',
    about:
      'A load that uses a given number of watts asks its supply for more volt-amperes whenever its power factor is below one. Divide the watts by the power factor to get the apparent power the supply has to carry. The page also gives the same figure in kilovolt-amperes and the reactive power in vars. Use it when a unit is rated in VA but your equipment is listed in watts.',
    inputs: [pos('w', 'Real power (W)', 1800, 1e12), field('pf', 'Power factor', 0.9, 0.01, 1)],
    outputs: [out('va', 'Apparent power', true), out('kva', 'In kilovolt-amperes'), out('var', 'Reactive power')],
    calculate: (x) => {
      const p = toD(x.w);
      const s = p.div(toD(x.pf));
      return { va: u(s, 2, 'VA'), kva: u(s.div(1000), 3, 'kVA'), var: u(reactive(s, p), 2, 'var') };
    },
    formulaDescription: 'S = P ÷ PF. The reactive power is Q = √(S² − P²). At a power factor of 1 the VA equal the watts and Q is zero.',
    formulaLatex: 'S = \\dfrac{P}{\\cos\\varphi}',
    workedExample: 'A load using 1,800 W with a power factor of 0.9 needs S = 1,800 ÷ 0.9 = 2,000 VA, which is 2 kVA, with 871.78 var of reactive power.',
    faq: [
      {
        question: 'Why must the VA rating be at least the watts?',
        answer: 'The power factor cannot exceed one, so the apparent power is never smaller than the real power.',
      },
      {
        question: 'Should I leave headroom when choosing a unit?',
        answer: 'Usually yes, because loads change and some draw more at start-up. The result here is the running figure only.',
      },
      {
        question: 'What is the power factor of a simple heater?',
        answer: 'Close to one, since it is almost purely resistive. Motors and many power supplies are lower.',
      },
    ],
    scenarios: varied(
      'watts-to-va-calculator',
      12,
      [
        { name: 'w', lo: 20, hi: 120000, step: 10 },
        { name: 'pf', lo: 0.5, hi: 1, step: 0.01 },
      ],
      [],
      (v) => `${v.w} W at pf ${v.pf}`,
    ),
    introOutputs: ['va'],
    relatedSlugs: ['va-to-watts-calculator', 'power-factor-calculator', 'kw-to-kva-calculator'],
    checks: [
      { inputs: {}, expect: { va: '2,000 VA', kva: '2 kVA', var: '871.78 var' } },
      { inputs: { w: 500, pf: 1 }, expect: { va: '500 VA', kva: '0.5 kVA', var: '0 var' } },
      { inputs: { w: 600, pf: 0.6 }, expect: { va: '1,000 VA', kva: '1 kVA', var: '800 var' } },
    ],
  },
  {
    slug: 'kva-to-kw-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electricity',
    title: 'kVA to kW Calculator: Usable Power from a Rating',
    h1: 'kVA to kW Calculator',
    metaDescription: 'Convert kVA to kW from the power factor, and see the kvar left over, to find how much real power a transformer or generator gives.',
    about:
      'Transformers and generators are rated in kilovolt-amperes, but the work you can get out of them is in kilowatts. The link is the power factor of the load: kilowatts equal kVA times the power factor. The remainder is reactive power in kilovolt-amperes reactive, or kvar. Enter the rating and the expected power factor to see how much real power it can supply before its current limit is reached.',
    inputs: [pos('kva', 'Apparent power (kVA)', 50, 1e9), field('pf', 'Power factor', 0.85, 0.01, 1)],
    outputs: [out('kw', 'Real power', true), out('kvar', 'Reactive power')],
    calculate: (x) => {
      const s = toD(x.kva);
      const p = s.mul(toD(x.pf));
      return { kw: u(p, 2, 'kW'), kvar: u(reactive(s, p), 2, 'kvar') };
    },
    formulaDescription: 'kW = kVA × PF. The reactive power is kvar = √(kVA² − kW²). A power factor of 1 gives kW equal to kVA.',
    formulaLatex: 'P_{kW} = S_{kVA}\\cos\\varphi',
    workedExample: 'A 50 kVA generator feeding a load with a power factor of 0.85 can supply 50 × 0.85 = 42.5 kW, alongside 26.34 kvar of reactive power.',
    faq: [
      {
        question: 'Why is the kW lower than the kVA?',
        answer: 'Because the power factor is below one. The difference is reactive power that the supply carries but the load does not use up.',
      },
      {
        question: 'What power factor do generator makers assume?',
        answer: 'Many quote 0.8 for their kW rating, but it is on the data plate, and that is the figure to use.',
      },
      {
        question: 'Does a lower power factor shrink the usable kW?',
        answer: 'Yes. The same kVA rating gives fewer kilowatts, so improving the power factor frees capacity.',
      },
    ],
    scenarios: varied(
      'kva-to-kw-calculator',
      12,
      [
        { name: 'kva', lo: 1, hi: 2500, step: 0.5 },
        { name: 'pf', lo: 0.5, hi: 1, step: 0.01 },
      ],
      [],
      (v) => `${v.kva} kVA at pf ${v.pf}`,
    ),
    introOutputs: ['kw'],
    relatedSlugs: ['kw-to-kva-calculator', 'va-to-watts-calculator', 'kva-to-amps-calculator'],
    checks: [
      { inputs: {}, expect: { kw: '42.5 kW', kvar: '26.34 kvar' } },
      { inputs: { kva: 100, pf: 0.8 }, expect: { kw: '80 kW', kvar: '60 kvar' } },
      { inputs: { kva: 12, pf: 1 }, expect: { kw: '12 kW', kvar: '0 kvar' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
