import { numberField, selectField } from '../lib/calc-utils';
import { D, toD, type Dec } from '../lib/decimal';
import { fmtFixed, fmtNumber } from '../lib/format';
import { defineCalculator, type Spec } from '../lib/spec';
import type { CalculatorConfig, Scenario } from '../lib/types';

/**
 * Catalog batch 32: more unit families (torque, force, power, rotation rate, density, viscosity, magnetic flux
 * density, illuminance, luminance, volumetric flow, paper sizes, typographic units), calculus and series arithmetic
 * (polynomial derivative and integral, Taylor partial sums, series tests, arithmetic-geometric sums, partial
 * fractions, polynomial division, remainder theorem, cubic roots, logarithm laws, exponential growth, interpolation,
 * rounding modes, binomial terms, rational sequence limits) and school scoring arithmetic (letter bands, class rank,
 * curving, standard scores, GPA rescaling, points totals). Every factor is a stated definition; the page says which.
 * Nothing medical, nutritional, financial or legal. Tier 3.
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
const sc = (label: string, inputs: Record<string, number | string>): Scenario => ({ label, inputs });

const ZERO = D(0);
const ONE = D(1);
const PI = D('3.14159265358979323846264338327950288419716939937510');
const group = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/** Six significant figures, plain notation, thousands separators, trailing zeros dropped. */
const sig = (x: Dec, n = 6): string => {
  if (x.isZero()) return '0';
  const s = x.toSignificantDigits(n, D.ROUND_HALF_UP).toFixed();
  const neg = s.startsWith('-');
  const [int, frac] = (neg ? s.slice(1) : s).split('.');
  return `${neg ? '-' : ''}${group(int)}${frac ? `.${frac}` : ''}`;
};
const big = (v: unknown): bigint => BigInt(toD(v).toFixed(0));
const groupBig = (n: bigint): string => fmtFixed(D(n.toString()), 0);
const parseF = (s: string): Dec => s.split('*').reduce((acc, t) => acc.mul(t === 'PI' ? PI : D(t)), ONE);

/** Polynomial text from coefficients, highest power first, four decimals at most. */
const polyStr = (cs: Dec[]): string => {
  const n = cs.length;
  let s = '';
  cs.forEach((c, idx) => {
    const deg = n - 1 - idx;
    const t = fmtNumber(c, 4);
    if (t === '0') return;
    const neg = t.startsWith('-');
    let a = neg ? t.slice(1) : t;
    if (deg > 0 && a === '1') a = '';
    const body = a + (deg === 0 ? '' : deg === 1 ? 'x' : `x^${deg}`);
    s += s === '' ? `${neg ? '-' : ''}${body}` : `${neg ? ' - ' : ' + '}${body}`;
  });
  return s === '' ? '0' : s;
};

type UnitRow = [string, string, string, string];

/** A multi-unit converter: every unit is a factor num/den to the base unit, taken from the stated definitions. */
function converter(o: {
  slug: string;
  subCluster: string;
  title: string;
  h1: string;
  metaDescription: string;
  about: string;
  units: UnitRow[];
  defValue: number;
  defUnit: string;
  formulaDescription: string;
  workedExample: string;
  faq: Spec['faq'];
  introOutputs: string[];
  scenarios: Scenario[];
  relatedSlugs: string[];
  checks: Spec['checks'];
  amountLabel?: string;
}): Spec {
  const { units } = o;
  return {
    slug: o.slug,
    category: 'conversion',
    tier: 3,
    subCluster: o.subCluster,
    title: o.title,
    h1: o.h1,
    metaDescription: o.metaDescription,
    about: o.about,
    inputs: [
      num('value', o.amountLabel ?? 'Amount', o.defValue, 0, 1e15),
      sel(
        'unit',
        'Unit entered',
        o.defUnit,
        units.map(([k, l]) => [k, l]),
      ),
    ],
    outputs: units.map(([k, l], idx) => out(k, l, idx === 0)),
    calculate: (i) => {
      const from = units.find(([k]) => k === i.unit) ?? units[0];
      const base = toD(i.value).mul(parseF(from[2])).div(parseF(from[3]));
      return Object.fromEntries(units.map(([k, , n, d]) => [k, sig(base.mul(parseF(d)).div(parseF(n)))]));
    },
    formulaDescription: o.formulaDescription,
    workedExample: o.workedExample,
    faq: o.faq,
    introOutputs: o.introOutputs,
    scenarios: o.scenarios,
    relatedSlugs: o.relatedSlugs,
    checks: o.checks,
  };
}

export const SPECS: Spec[] = [
  // ================================================================ unit families
  converter({
    slug: 'torque-converter-calculator',
    subCluster: 'Torque',
    title: 'Torque Converter: N·m, kgf·m, lbf·ft, lbf·in and ozf·in',
    h1: 'Torque Unit Converter',
    metaDescription:
      'Convert a torque between newton metres, kilogram-force metres, pound-force feet and inches and ounce-force inches, using exact definitions.',
    about:
      'A torque is a force acting at a distance, so its unit is a force unit times a length unit and the conversion has two factors folded together. The newton metre is the SI form. Workshop manuals often print pound-force feet or inches, small fasteners use ounce-force inches and older metric specifications used kilogram-force. This page fixes the gravity behind the kilogram-force at the standard 9.80665 m/s², the pound at 0.45359237 kg and the foot at 0.3048 m, then lists the same torque in eight units at once.',
    units: [
      ['nm', 'Newton metres (N·m)', '1', '1'],
      ['ncm', 'Newton centimetres (N·cm)', '1', '100'],
      ['knm', 'Kilonewton metres (kN·m)', '1000', '1'],
      ['kgfm', 'Kilogram-force metres (kgf·m)', '196133', '20000'],
      ['kgfcm', 'Kilogram-force centimetres (kgf·cm)', '196133', '2000000'],
      ['lbfft', 'Pound-force feet (lbf·ft)', '3389544870828501', '2500000000000000'],
      ['lbfin', 'Pound-force inches (lbf·in)', '1129848290276167', '10000000000000000'],
      ['ozfin', 'Ounce-force inches (ozf·in)', '1129848290276167', '160000000000000000'],
    ],
    defValue: 45,
    defUnit: 'lbfft',
    amountLabel: 'Torque',
    formulaDescription:
      'Newton metres = torque × factor, where 1 kgf·m = 9.80665 N·m, 1 lbf·ft = 0.45359237 × 9.80665 × 0.3048 N·m, 1 lbf·in = 1 lbf·ft ÷ 12 and 1 ozf·in = 1 lbf·in ÷ 16. Each result divides the newton-metre value by that unit factor.',
    workedExample:
      'A wheel nut specified at 45 lbf·ft equals 45 × 1.3558179483 = 61.0118 N·m, which is 6.22147 kgf·m, or 540 lbf·in, or 8,640 ozf·in because there are 12 inches in a foot and 16 ounces in a pound.',
    faq: [
      {
        question: 'Is kilogram-force a true SI unit?',
        answer: 'No. It is the weight of one kilogram under standard gravity, 9.80665 newtons, and survives mainly in older specifications.',
      },
      {
        question: 'Why are lbf·ft and ft·lbf the same here?',
        answer: 'Torque and work share the same unit shape. Writing foot-pounds for torque is common, and the number is identical.',
      },
      { question: 'Does the page apply any tolerance?', answer: 'No. It converts the value exactly and shows six significant figures.' },
    ],
    introOutputs: ['nm'],
    scenarios: [
      sc('120 N·m', { value: 120, unit: 'nm' }),
      sc('3.5 kgf·cm', { value: 3.5, unit: 'kgfcm' }),
      sc('18 ozf·in', { value: 18, unit: 'ozfin' }),
      sc('0.85 kN·m', { value: 0.85, unit: 'knm' }),
      sc('96 lbf·in', { value: 96, unit: 'lbfin' }),
    ],
    relatedSlugs: ['force-converter-calculator', 'torque-calculator', 'power-unit-converter-calculator'],
    checks: [
      {
        inputs: {},
        expect: { nm: '61.0118', ncm: '6,101.18', knm: '0.0610118', kgfm: '6.22147', kgfcm: '622.147', lbfft: '45', lbfin: '540', ozfin: '8,640' },
      },
      {
        inputs: { value: 120, unit: 'nm' },
        expect: { nm: '120', ncm: '12,000', knm: '0.12', kgfm: '12.2366', kgfcm: '1,223.66', lbfft: '88.5075', lbfin: '1,062.09', ozfin: '16,993.4' },
      },
      {
        inputs: { value: 3.5, unit: 'kgfcm' },
        expect: { nm: '0.343233', ncm: '34.3233', knm: '0.000343233', kgfm: '0.035', kgfcm: '3.5', lbfft: '0.253155', lbfin: '3.03787', ozfin: '48.6059' },
      },
      { inputs: { value: 0, unit: 'nm' }, expect: { nm: '0', ncm: '0', knm: '0', kgfm: '0', kgfcm: '0', lbfft: '0', lbfin: '0', ozfin: '0' } },
      {
        inputs: { value: 18, unit: 'ozfin' },
        expect: { nm: '0.127108', ncm: '12.7108', knm: '0.000127108', kgfm: '0.0129614', kgfcm: '1.29614', lbfft: '0.09375', lbfin: '1.125', ozfin: '18' },
      },
    ],
  }),
  converter({
    slug: 'force-converter-calculator',
    subCluster: 'Force',
    title: 'Force Converter: Newtons, kgf, Pounds-Force, Poundals and Dynes',
    h1: 'Force Unit Converter',
    metaDescription: 'Convert a force between newtons, kilonewtons, kilogram-force, pound-force, ounce-force, poundals and dynes from stated definitions.',
    about:
      'Seven force units are in everyday use across metric, engineering and old CGS texts, and they are defined from different starting points. The newton is mass times acceleration in SI. The kilogram-force and pound-force are the weight of a standard mass under standard gravity, 9.80665 m/s². The poundal is the force that gives one pound an acceleration of one foot per second squared and the dyne is the CGS unit of one gram centimetre per second squared. Pick the unit you hold and read the rest, whether the load sits on a bolt, a cable, a spring balance or a test rig.',
    units: [
      ['n', 'Newtons (N)', '1', '1'],
      ['kn', 'Kilonewtons (kN)', '1000', '1'],
      ['kgf', 'Kilogram-force (kgf)', '196133', '20000'],
      ['lbf', 'Pound-force (lbf)', '8896443230521', '2000000000000'],
      ['ozf', 'Ounce-force (ozf)', '8896443230521', '32000000000000'],
      ['pdl', 'Poundals (pdl)', '17281869297', '125000000000'],
      ['dyn', 'Dynes (dyn)', '1', '100000'],
    ],
    defValue: 750,
    defUnit: 'kgf',
    amountLabel: 'Force',
    formulaDescription:
      'Newtons = force × factor, with 1 kgf = 9.80665 N, 1 lbf = 0.45359237 × 9.80665 N = 4.4482216152605 N, 1 ozf = 1 lbf ÷ 16, 1 pdl = 0.45359237 × 0.3048 N and 1 dyn = 0.00001 N.',
    workedExample: 'A load of 750 kgf is 750 × 9.80665 = 7,354.99 N, or 7.35499 kN. In pound-force that is 1,653.47 lbf, which is also 26,455.5 ozf.',
    faq: [
      {
        question: 'Is weight the same as mass?',
        answer: 'No. A kilogram measures mass and a kilogram-force measures the pull of gravity on it, which is why the factor 9.80665 appears.',
      },
      {
        question: 'Why do pound-force and pound differ?',
        answer: 'A pound is a mass of 0.45359237 kg. A pound-force is the weight of that mass under standard gravity.',
      },
      { question: 'Is the poundal still used?', answer: 'Rarely. It appears in textbooks on absolute foot-pound-second units.' },
    ],
    introOutputs: ['lbf'],
    scenarios: [
      sc('2.2 kN', { value: 2.2, unit: 'kn' }),
      sc('64 ozf', { value: 64, unit: 'ozf' }),
      sc('90 pdl', { value: 90, unit: 'pdl' }),
      sc('15 N', { value: 15, unit: 'n' }),
      sc('430 lbf', { value: 430, unit: 'lbf' }),
    ],
    relatedSlugs: ['torque-converter-calculator', 'force-calculator', 'power-unit-converter-calculator'],
    checks: [
      { inputs: {}, expect: { n: '7,354.99', kn: '7.35499', kgf: '750', lbf: '1,653.47', ozf: '26,455.5', pdl: '53,198.7', dyn: '735,499,000' } },
      {
        inputs: { value: 2.2, unit: 'kn' },
        expect: { n: '2,200', kn: '2.2', kgf: '224.338', lbf: '494.58', ozf: '7,913.27', pdl: '15,912.6', dyn: '220,000,000' },
      },
      { inputs: { value: 64, unit: 'ozf' }, expect: { n: '17.7929', kn: '0.0177929', kgf: '1.81437', lbf: '4', ozf: '64', pdl: '128.696', dyn: '1,779,290' } },
      {
        inputs: { value: 1, unit: 'dyn' },
        expect: { n: '0.00001', kn: '0.00000001', kgf: '0.00000101972', lbf: '0.00000224809', ozf: '0.0000359694', pdl: '0.0000723301', dyn: '1' },
      },
      {
        inputs: { value: 90, unit: 'pdl' },
        expect: { n: '12.4429', kn: '0.0124429', kgf: '1.26883', lbf: '2.79729', ozf: '44.7566', pdl: '90', dyn: '1,244,290' },
      },
    ],
  }),
  converter({
    slug: 'power-unit-converter-calculator',
    subCluster: 'Power',
    title: 'Power Unit Converter: Watts, Horsepower, PS, BTU per Hour',
    h1: 'Power Unit Converter',
    metaDescription: 'Convert power between watts, kilowatts, mechanical and metric horsepower, foot-pounds per second, BTU per hour and kgf·m/s.',
    about:
      'Engine, motor and heating ratings quote power in different units, and two of them are both called horsepower. The mechanical horsepower of 550 foot-pounds-force per second is about 745.7 watts, while the metric horsepower, PS or CV, is 75 kilogram-force metres per second, exactly 735.49875 watts. Heating equipment is rated in BTU per hour, using the international table BTU of 1,055.05585262 joules. Choose the unit you have and the other six follow, each from a stated definition, so a motor nameplate, a boiler label and a spec sheet can be compared directly.',
    units: [
      ['w', 'Watts (W)', '1', '1'],
      ['kw', 'Kilowatts (kW)', '1000', '1'],
      ['hp', 'Mechanical horsepower (hp)', '37284993579113511', '50000000000000'],
      ['ps', 'Metric horsepower (PS)', '588399', '800'],
      ['ftlbfs', 'Foot-pounds-force per second (ft·lbf/s)', '3389544870828501', '2500000000000000'],
      ['btuh', 'BTU (IT) per hour', '52752792631', '180000000000'],
      ['kgfms', 'Kilogram-force metres per second (kgf·m/s)', '196133', '20000'],
    ],
    defValue: 150,
    defUnit: 'ps',
    amountLabel: 'Power',
    formulaDescription:
      'Watts = power × factor, with 1 hp = 550 × 0.3048 × 4.4482216152605 W, 1 PS = 75 × 9.80665 W = 735.49875 W, 1 ft·lbf/s = 0.3048 × 4.4482216152605 W, 1 BTU(IT)/h = 1,055.05585262 ÷ 3,600 W and 1 kgf·m/s = 9.80665 W.',
    workedExample:
      'A 150 PS engine delivers 150 × 735.49875 = 110,325 W, or 110.325 kW. In mechanical horsepower that is 147.948 hp, a little under the metric figure because the mechanical unit is larger.',
    faq: [
      {
        question: 'Which horsepower is on my spec sheet?',
        answer: 'European and Japanese ratings usually use PS or CV, American ratings mechanical hp, and the two differ by about 1.4 percent.',
      },
      { question: 'Which BTU is used?', answer: 'The international table BTU of 1,055.05585262 J. Other BTU definitions differ by a fraction of a percent.' },
      { question: 'Is electrical horsepower included?', answer: 'No. The 746 W electrical value is a rounded convention and is not listed.' },
    ],
    introOutputs: ['kw'],
    scenarios: [
      sc('3.2 kW', { value: 3.2, unit: 'kw' }),
      sc('12000 BTU/h', { value: 12000, unit: 'btuh' }),
      sc('1 hp', { value: 1, unit: 'hp' }),
      sc('480 ft·lbf/s', { value: 480, unit: 'ftlbfs' }),
      sc('36 kgf·m/s', { value: 36, unit: 'kgfms' }),
    ],
    relatedSlugs: ['torque-converter-calculator', 'power-calculator', 'engine-power-calculator'],
    checks: [
      { inputs: {}, expect: { w: '110,325', kw: '110.325', hp: '147.948', ps: '150', ftlbfs: '81,371.4', btuh: '376,444', kgfms: '11,250' } },
      {
        inputs: { value: 3.2, unit: 'kw' },
        expect: { w: '3,200', kw: '3.2', hp: '4.29127', ps: '4.35079', ftlbfs: '2,360.2', btuh: '10,918.9', kgfms: '326.309' },
      },
      {
        inputs: { value: 12000, unit: 'btuh' },
        expect: { w: '3,516.85', kw: '3.51685', hp: '4.71618', ps: '4.78159', ftlbfs: '2,593.9', btuh: '12,000', kgfms: '358.619' },
      },
      { inputs: { value: 1, unit: 'hp' }, expect: { w: '745.7', kw: '0.7457', hp: '1', ps: '1.01387', ftlbfs: '550', btuh: '2,544.43', kgfms: '76.0402' } },
      {
        inputs: { value: 480, unit: 'ftlbfs' },
        expect: { w: '650.793', kw: '0.650793', hp: '0.872727', ps: '0.884832', ftlbfs: '480', btuh: '2,220.6', kgfms: '66.3624' },
      },
    ],
  }),
  converter({
    slug: 'rotational-speed-converter-calculator',
    subCluster: 'Rotation',
    title: 'Rotational Speed Converter: rpm, rad/s, Degrees per Second',
    h1: 'Rotational Speed Converter',
    metaDescription:
      'Convert a spin rate between revolutions per minute, revolutions per second, radians per second, degrees per second and revolutions per hour.',
    about:
      'A turning shaft, wheel or record can be rated by how many turns it makes or by how much angle it sweeps, and each field has a favourite unit. One revolution is a full 360 degrees, which is 2π radians, so the factors come straight from the circle. Machine data sheets give rpm, physics problems want radians per second and turntable or camera mounts often use degrees per second. Enter one rate and the other four appear, with the radian figures using pi to forty digits.',
    units: [
      ['rpm', 'Revolutions per minute (rpm)', '1', '60'],
      ['rps', 'Revolutions per second (rev/s)', '1', '1'],
      ['rads', 'Radians per second (rad/s)', '1', '2*PI'],
      ['degs', 'Degrees per second (deg/s)', '1', '360'],
      ['revh', 'Revolutions per hour (rev/h)', '1', '3600'],
    ],
    defValue: 3450,
    defUnit: 'rpm',
    amountLabel: 'Rate',
    formulaDescription:
      'Revolutions per second = rpm ÷ 60 = rad/s ÷ 2π = deg/s ÷ 360 = rev/h ÷ 3,600. Every result multiplies revolutions per second by the matching factor.',
    workedExample: 'A motor at 3,450 rpm turns 3,450 ÷ 60 = 57.5 times a second. In radians that is 57.5 × 2π = 361.283 rad/s, and in degrees 20,700 deg/s.',
    faq: [
      {
        question: 'Is rpm the same as hertz?',
        answer: 'They measure the same thing in different units. One hertz is one cycle a second, so 60 rpm equals 1 Hz.',
      },
      { question: 'Why use radians?', answer: 'Formulas for rotation, such as speed equals radius times angular speed, only work cleanly with radians.' },
      { question: 'How is pi handled?', answer: 'The page carries pi to forty digits, far past the six figures shown.' },
    ],
    introOutputs: ['rads'],
    scenarios: [
      sc('12.5 rad/s', { value: 12.5, unit: 'rads' }),
      sc('540 deg/s', { value: 540, unit: 'degs' }),
      sc('7 rev/h', { value: 7, unit: 'revh' }),
      sc('0.25 rev/s', { value: 0.25, unit: 'rps' }),
      sc('78 rpm', { value: 78, unit: 'rpm' }),
    ],
    relatedSlugs: ['angle-converter-calculator', 'angular-velocity-calculator', 'frequency-period-calculator'],
    checks: [
      { inputs: {}, expect: { rpm: '3,450', rps: '57.5', rads: '361.283', degs: '20,700', revh: '207,000' } },
      { inputs: { value: 12.5, unit: 'rads' }, expect: { rpm: '119.366', rps: '1.98944', rads: '12.5', degs: '716.197', revh: '7,161.97' } },
      { inputs: { value: 540, unit: 'degs' }, expect: { rpm: '90', rps: '1.5', rads: '9.42478', degs: '540', revh: '5,400' } },
      { inputs: { value: 7, unit: 'revh' }, expect: { rpm: '0.116667', rps: '0.00194444', rads: '0.0122173', degs: '0.7', revh: '7' } },
      { inputs: { value: 0.25, unit: 'rps' }, expect: { rpm: '15', rps: '0.25', rads: '1.5708', degs: '90', revh: '900' } },
    ],
  }),
  converter({
    slug: 'density-unit-converter-calculator',
    subCluster: 'Density',
    title: 'Density Unit Converter: kg/m³, g/cm³, lb/ft³, lb/in³, lb/gal',
    h1: 'Density Unit Converter',
    metaDescription: 'Convert a density between kg/m³, g/cm³, kg/L, lb/ft³, lb/in³, lb per US gallon and oz/in³ using exact length and mass definitions.',
    about:
      'Density is mass divided by volume, so every unit pairs a mass unit with a volume unit and conversions multiply two factors. Material tables give grams per cubic centimetre, plant data use kilograms per cubic metre and American trade sheets quote pounds per cubic foot or per gallon. The page uses the pound as exactly 0.45359237 kg, the inch as 0.0254 m and the US liquid gallon as 3.785411784 litres. Water near 4 degrees Celsius is close to 1 g/cm³, which makes a handy sanity check.',
    units: [
      ['kgm3', 'Kilograms per cubic metre (kg/m³)', '1', '1'],
      ['gcm3', 'Grams per cubic centimetre (g/cm³)', '1000', '1'],
      ['kgl', 'Kilograms per litre (kg/L)', '1000', '1'],
      ['lbft3', 'Pounds per cubic foot (lb/ft³)', '28349523125', '1769802912'],
      ['lbin3', 'Pounds per cubic inch (lb/in³)', '56699046250', '2048383'],
      ['lbgal', 'Pounds per US gallon (lb/gal)', '736351250', '6145149'],
      ['ozin3', 'Ounces per cubic inch (oz/in³)', '28349523125', '16387064'],
    ],
    defValue: 7.85,
    defUnit: 'gcm3',
    amountLabel: 'Density',
    formulaDescription:
      'kg/m³ = density × factor, with 1 g/cm³ = 1,000, 1 lb/ft³ = 0.45359237 ÷ 0.3048³, 1 lb/in³ = 0.45359237 ÷ 0.0254³, 1 lb/gal = 0.45359237 ÷ 0.003785411784 and 1 oz/in³ = 1 lb/in³ ÷ 16.',
    workedExample:
      'Structural steel near 7.85 g/cm³ is 7,850 kg/m³. In pounds per cubic foot that is 490.059 and in pounds per cubic inch 0.283599, the figure used in many machining handbooks.',
    faq: [
      { question: 'Is g/cm³ the same as kg/L?', answer: 'Yes. Both equal 1,000 kg/m³, so the page shows the same number for each.' },
      { question: 'Which gallon is used?', answer: 'The US liquid gallon of 231 cubic inches. The imperial gallon is about 20 percent larger.' },
      { question: 'Does temperature matter?', answer: 'It changes real densities, but a unit conversion does not depend on it.' },
    ],
    introOutputs: ['lbft3'],
    scenarios: [
      sc('62.4 lb/ft³', { value: 62.4, unit: 'lbft3' }),
      sc('8.34 lb/gal', { value: 8.34, unit: 'lbgal' }),
      sc('0.0975 lb/in³', { value: 0.0975, unit: 'lbin3' }),
      sc('1.2 kg/m³', { value: 1.2, unit: 'kgm3' }),
      sc('19.3 g/cm³', { value: 19.3, unit: 'gcm3' }),
    ],
    relatedSlugs: ['density-calculator', 'area-converter', 'dynamic-viscosity-converter-calculator'],
    checks: [
      { inputs: {}, expect: { kgm3: '7,850', gcm3: '7.85', kgl: '7.85', lbft3: '490.059', lbin3: '0.283599', lbgal: '65.5114', ozin3: '4.53759' } },
      {
        inputs: { value: 62.4, unit: 'lbft3' },
        expect: { kgm3: '999.552', gcm3: '0.999552', kgl: '0.999552', lbft3: '62.4', lbin3: '0.0361111', lbgal: '8.34167', ozin3: '0.577778' },
      },
      {
        inputs: { value: 8.34, unit: 'lbgal' },
        expect: { kgm3: '999.352', gcm3: '0.999352', kgl: '0.999352', lbft3: '62.3875', lbin3: '0.0361039', lbgal: '8.34', ozin3: '0.577662' },
      },
      {
        inputs: { value: 0.0975, unit: 'lbin3' },
        expect: { kgm3: '2,698.79', gcm3: '2.69879', kgl: '2.69879', lbft3: '168.48', lbin3: '0.0975', lbgal: '22.5225', ozin3: '1.56' },
      },
      {
        inputs: { value: 1.2, unit: 'kgm3' },
        expect: { kgm3: '1.2', gcm3: '0.0012', kgl: '0.0012', lbft3: '0.0749136', lbin3: '0.0000433528', lbgal: '0.0100145', ozin3: '0.000693644' },
      },
    ],
  }),
  converter({
    slug: 'dynamic-viscosity-converter-calculator',
    subCluster: 'Viscosity',
    title: 'Dynamic Viscosity Converter: Pa·s, Poise, cP and lb/(ft·s)',
    h1: 'Dynamic Viscosity Converter',
    metaDescription:
      'Convert dynamic viscosity between pascal seconds, poise, centipoise, pounds per foot second and per foot hour, and pound-force seconds per square foot.',
    about:
      'Dynamic viscosity measures how strongly a fluid resists shearing. Its SI unit is the pascal second, the CGS unit is the poise and the centipoise, one hundredth of a poise, is the figure printed on most oil and liquid data sheets. Engineering handbooks in inch-pound units use pounds per foot second, per foot hour or pound-force seconds per square foot. One centipoise equals one millipascal second, so a thin fluid like water sits near 1. The page works from exact definitions of the pound and the foot.',
    units: [
      ['pas', 'Pascal seconds (Pa·s)', '1', '1'],
      ['p', 'Poise (P)', '1', '10'],
      ['cp', 'Centipoise (cP)', '1', '1000'],
      ['lbfts', 'Pounds per foot second (lb/(ft·s))', '45359237', '30480000'],
      ['lbfth', 'Pounds per foot hour (lb/(ft·h))', '45359237', '109728000000'],
      ['lbfsft2', 'Pound-force seconds per square foot (lbf·s/ft²)', '8896443230521', '185806080000'],
    ],
    defValue: 85,
    defUnit: 'cp',
    amountLabel: 'Viscosity',
    formulaDescription:
      'Pa·s = viscosity × factor, with 1 P = 0.1 Pa·s, 1 cP = 0.001 Pa·s, 1 lb/(ft·s) = 0.45359237 ÷ 0.3048 Pa·s, 1 lb/(ft·h) = that ÷ 3,600 and 1 lbf·s/ft² = 4.4482216152605 ÷ 0.09290304 Pa·s.',
    workedExample: 'A lubricating oil at 85 cP has 85 × 0.001 = 0.085 Pa·s, equal to 0.85 poise. In inch-pound units that is 0.0571174 lb/(ft·s).',
    faq: [
      {
        question: 'What is the difference from kinematic viscosity?',
        answer: 'Kinematic viscosity divides the dynamic value by density and is quoted in stokes or square metres per second.',
      },
      { question: 'Is cP the same as mPa·s?', answer: 'Yes. One centipoise is exactly one millipascal second.' },
      { question: 'Does viscosity depend on temperature?', answer: 'Strongly, but a unit conversion does not. Quote the temperature with the figure itself.' },
    ],
    introOutputs: ['pas'],
    scenarios: [
      sc('0.0012 Pa·s', { value: 0.0012, unit: 'pas' }),
      sc('2.4 P', { value: 2.4, unit: 'p' }),
      sc('0.00067 lb/(ft·s)', { value: 0.00067, unit: 'lbfts' }),
      sc('150 lbf·s/ft²', { value: 150, unit: 'lbfsft2' }),
      sc('1500 cP', { value: 1500, unit: 'cp' }),
    ],
    relatedSlugs: ['density-unit-converter-calculator', 'flow-rate-calculator', 'volumetric-flow-converter-calculator'],
    checks: [
      { inputs: {}, expect: { pas: '0.085', p: '0.85', cp: '85', lbfts: '0.0571174', lbfth: '205.623', lbfsft2: '0.00177526' } },
      {
        inputs: { value: 0.0012, unit: 'pas' },
        expect: { pas: '0.0012', p: '0.012', cp: '1.2', lbfts: '0.000806363', lbfth: '2.90291', lbfsft2: '0.0000250625' },
      },
      { inputs: { value: 2.4, unit: 'p' }, expect: { pas: '0.24', p: '2.4', cp: '240', lbfts: '0.161273', lbfth: '580.581', lbfsft2: '0.0050125' } },
      {
        inputs: { value: 0.00067, unit: 'lbfts' },
        expect: { pas: '0.00099707', p: '0.0099707', cp: '0.99707', lbfts: '0.00067', lbfth: '2.412', lbfsft2: '0.0000208242' },
      },
      {
        inputs: { value: 150, unit: 'lbfsft2' },
        expect: { pas: '7,182.04', p: '71,820.4', cp: '7,182,040', lbfts: '4,826.11', lbfth: '17,374,000', lbfsft2: '150' },
      },
    ],
  }),
  converter({
    slug: 'magnetic-flux-density-converter-calculator',
    subCluster: 'Magnetism',
    title: 'Magnetic Flux Density Converter: Tesla, Gauss, Microtesla, Nanotesla',
    h1: 'Magnetic Flux Density Converter',
    metaDescription: 'Convert magnetic flux density between tesla, millitesla, microtesla, nanotesla, gauss and kilogauss using the exact SI and CGS relation.',
    about:
      'Magnetic flux density, the B field, is quoted in tesla in SI and in gauss in the older CGS system, and the two differ by a clean factor of ten thousand. Everyday magnets and field maps use the smaller steps: a fridge magnet is a few millitesla, the field at the earth surface is a few tens of microtesla and magnetometers read nanotesla. This converter lists six steps at once, so a sensor in microtesla can be compared with a data sheet in gauss without moving a decimal point by hand, a slip that is easy to make with four zeros in the factor, and without a table of constants beside you.',
    units: [
      ['t', 'Tesla (T)', '1', '1'],
      ['mt', 'Millitesla (mT)', '1', '1000'],
      ['ut', 'Microtesla (µT)', '1', '1000000'],
      ['nt', 'Nanotesla (nT)', '1', '1000000000'],
      ['g', 'Gauss (G)', '1', '10000'],
      ['kg', 'Kilogauss (kG)', '1', '10'],
    ],
    defValue: 45,
    defUnit: 'ut',
    amountLabel: 'Flux density',
    formulaDescription: 'Tesla = value × factor, with 1 mT = 10⁻³ T, 1 µT = 10⁻⁶ T, 1 nT = 10⁻⁹ T, 1 G = 10⁻⁴ T and 1 kG = 0.1 T.',
    workedExample:
      'A field of 45 µT is 0.000045 T, or 45,000 nT. Because 1 gauss is 100 µT, the same field is 0.45 G, a typical figure for the earth surface field.',
    faq: [
      { question: 'Is gauss an SI unit?', answer: 'No. It belongs to the CGS system, though it remains common for permanent magnets and field meters.' },
      { question: 'Does this cover magnetic field strength H?', answer: 'No. H is measured in amperes per metre or oersted, a different quantity.' },
      { question: 'What is gamma?', answer: 'An old geophysics name for the nanotesla, so the nanotesla row covers it.' },
    ],
    introOutputs: ['g'],
    scenarios: [
      sc('1.5 T', { value: 1.5, unit: 't' }),
      sc('3200 G', { value: 3200, unit: 'g' }),
      sc('62000 nT', { value: 62000, unit: 'nt' }),
      sc('0.8 kG', { value: 0.8, unit: 'kg' }),
      sc('14 mT', { value: 14, unit: 'mt' }),
    ],
    relatedSlugs: ['magnetic-flux-calculator', 'magnetic-force-calculator', 'illuminance-converter-calculator'],
    checks: [
      { inputs: {}, expect: { t: '0.000045', mt: '0.045', ut: '45', nt: '45,000', g: '0.45', kg: '0.00045' } },
      { inputs: { value: 1.5, unit: 't' }, expect: { t: '1.5', mt: '1,500', ut: '1,500,000', nt: '1,500,000,000', g: '15,000', kg: '15' } },
      { inputs: { value: 3200, unit: 'g' }, expect: { t: '0.32', mt: '320', ut: '320,000', nt: '320,000,000', g: '3,200', kg: '3.2' } },
      { inputs: { value: 62000, unit: 'nt' }, expect: { t: '0.000062', mt: '0.062', ut: '62', nt: '62,000', g: '0.62', kg: '0.00062' } },
      { inputs: { value: 0.8, unit: 'kg' }, expect: { t: '0.08', mt: '80', ut: '80,000', nt: '80,000,000', g: '800', kg: '0.8' } },
    ],
  }),
  converter({
    slug: 'illuminance-converter-calculator',
    subCluster: 'Light',
    title: 'Illuminance Converter: Lux, Foot-Candles, Phot and Lumens per Square Inch',
    h1: 'Illuminance Converter',
    metaDescription: 'Convert illuminance between lux, kilolux, foot-candles, phot and lumens per square inch from the exact foot and inch definitions.',
    about:
      'Illuminance is how much luminous flux lands on a surface, one lumen per square metre being a lux. American lighting guides give foot-candles, one lumen per square foot, while older CGS tables use the phot, a lumen per square centimetre. The factor between lux and foot-candles is therefore the number of square feet in a square metre, 10.7639. Enter the reading from your meter, a lighting standard or a product sheet and the page shows the four other expressions of the same light level, from a dim room to bright daylight on an outdoor surface.',
    units: [
      ['lx', 'Lux (lx)', '1', '1'],
      ['klx', 'Kilolux (klx)', '1000', '1'],
      ['fc', 'Foot-candles (fc)', '1562500', '145161'],
      ['ph', 'Phot (ph)', '10000', '1'],
      ['lmin2', 'Lumens per square inch (lm/in²)', '25000000', '16129'],
    ],
    defValue: 50,
    defUnit: 'fc',
    amountLabel: 'Illuminance',
    formulaDescription: 'Lux = value × factor, with 1 klx = 1,000 lx, 1 fc = 1 ÷ 0.09290304 lx, 1 ph = 10,000 lx and 1 lm/in² = 1 ÷ 0.00064516 lx.',
    workedExample: 'A workbench at 50 foot-candles receives 50 ÷ 0.09290304 = 538.196 lux, which is 0.538196 klux, or 0.0538196 phot.',
    faq: [
      {
        question: 'How is lux different from lumen?',
        answer: 'A lumen counts total light output. A lux counts that light spread over each square metre of the surface it lands on.',
      },
      { question: 'Is 1 fc exactly 10.764 lx?', answer: 'It is 10.7639104167 lx, the reciprocal of a square foot in square metres.' },
      { question: 'Is luminance included?', answer: 'No. Surface brightness has its own units and its own converter.' },
    ],
    introOutputs: ['lx'],
    scenarios: [
      sc('500 lx', { value: 500, unit: 'lx' }),
      sc('0.35 ph', { value: 0.35, unit: 'ph' }),
      sc('12.5 klx', { value: 12.5, unit: 'klx' }),
      sc('20 lm/in²', { value: 20, unit: 'lmin2' }),
      sc('8 fc', { value: 8, unit: 'fc' }),
    ],
    relatedSlugs: ['luminance-converter-calculator', 'daily-light-integral-calculator', 'area-converter'],
    checks: [
      { inputs: {}, expect: { lx: '538.196', klx: '0.538196', fc: '50', ph: '0.0538196', lmin2: '0.347222' } },
      { inputs: { value: 500, unit: 'lx' }, expect: { lx: '500', klx: '0.5', fc: '46.4515', ph: '0.05', lmin2: '0.32258' } },
      { inputs: { value: 0.35, unit: 'ph' }, expect: { lx: '3,500', klx: '3.5', fc: '325.161', ph: '0.35', lmin2: '2.25806' } },
      { inputs: { value: 12.5, unit: 'klx' }, expect: { lx: '12,500', klx: '12.5', fc: '1,161.29', ph: '1.25', lmin2: '8.0645' } },
      { inputs: { value: 20, unit: 'lmin2' }, expect: { lx: '31,000.1', klx: '31.0001', fc: '2,880', ph: '3.10001', lmin2: '20' } },
    ],
  }),
  converter({
    slug: 'luminance-converter-calculator',
    subCluster: 'Light',
    title: 'Luminance Converter: cd/m² (Nit), Stilb, Lambert, Foot-Lambert',
    h1: 'Luminance Converter',
    metaDescription: 'Convert surface luminance between candelas per square metre, per square foot and inch, stilbs, lamberts and foot-lamberts.',
    about:
      'Luminance describes how bright a surface looks in a given direction: a display, a sky or a sheet of paper. The SI unit is the candela per square metre, informally the nit. Cinema standards still quote the foot-lambert, a perfectly diffusing surface emitting one lumen per square foot, which is one over pi candelas per square foot. The lambert and the stilb come from the CGS system. Because lamberts and foot-lamberts divide by pi, those two factors use pi to forty digits, and a spec in one unit can be checked against a measurement in another.',
    units: [
      ['cdm2', 'Candelas per square metre (cd/m²)', '1', '1'],
      ['kcdm2', 'Kilocandelas per square metre (kcd/m²)', '1000', '1'],
      ['cdft2', 'Candelas per square foot (cd/ft²)', '1562500', '145161'],
      ['cdin2', 'Candelas per square inch (cd/in²)', '25000000', '16129'],
      ['sb', 'Stilbs (sb)', '10000', '1'],
      ['lam', 'Lamberts (L)', '10000', 'PI'],
      ['ftl', 'Foot-lamberts (fL)', '1', 'PI*0.09290304'],
    ],
    defValue: 120,
    defUnit: 'cdm2',
    amountLabel: 'Luminance',
    formulaDescription:
      'cd/m² = value × factor, with 1 kcd/m² = 1,000, 1 cd/ft² = 1 ÷ 0.09290304, 1 cd/in² = 1 ÷ 0.00064516, 1 sb = 10,000, 1 L = 10,000 ÷ π and 1 fL = 1 ÷ (π × 0.09290304).',
    workedExample: 'A monitor at 120 cd/m² is 120 × π × 0.09290304 = 35.0236 foot-lamberts. In candelas per square foot the same brightness is 11.1484.',
    faq: [
      { question: 'What is a nit?', answer: 'A nickname for one candela per square metre, common in display specifications.' },
      {
        question: 'Why does pi appear?',
        answer: 'The lambert and foot-lambert are defined for a diffuse surface, which spreads flux over a half-sphere, giving a factor of pi.',
      },
      {
        question: 'Is this the same as illuminance?',
        answer: 'No. Illuminance is light arriving on a surface and luminance is light leaving it toward the eye.',
      },
    ],
    introOutputs: ['ftl'],
    scenarios: [
      sc('30 fL', { value: 30, unit: 'ftl' }),
      sc('0.5 sb', { value: 0.5, unit: 'sb' }),
      sc('2 L', { value: 2, unit: 'lam' }),
      sc('4.5 cd/ft²', { value: 4.5, unit: 'cdft2' }),
      sc('1000 cd/m²', { value: 1000, unit: 'cdm2' }),
    ],
    relatedSlugs: ['illuminance-converter-calculator', 'pixel-density-calculator', 'area-converter'],
    checks: [
      { inputs: {}, expect: { cdm2: '120', kcdm2: '0.12', cdft2: '11.1484', cdin2: '0.0774192', sb: '0.012', lam: '0.0376991', ftl: '35.0236' } },
      {
        inputs: { value: 30, unit: 'ftl' },
        expect: { cdm2: '102.788', kcdm2: '0.102788', cdft2: '9.5493', cdin2: '0.0663146', sb: '0.0102788', lam: '0.0322917', ftl: '30' },
      },
      {
        inputs: { value: 0.5, unit: 'sb' },
        expect: { cdm2: '5,000', kcdm2: '5', cdft2: '464.515', cdin2: '3.2258', sb: '0.5', lam: '1.5708', ftl: '1,459.32' },
      },
      {
        inputs: { value: 2, unit: 'lam' },
        expect: { cdm2: '6,366.2', kcdm2: '6.3662', cdft2: '591.439', cdin2: '4.10722', sb: '0.63662', lam: '2', ftl: '1,858.06' },
      },
      {
        inputs: { value: 4.5, unit: 'cdft2' },
        expect: { cdm2: '48.4376', kcdm2: '0.0484376', cdft2: '4.5', cdin2: '0.03125', sb: '0.00484376', lam: '0.0152171', ftl: '14.1372' },
      },
    ],
  }),
  converter({
    slug: 'volumetric-flow-converter-calculator',
    subCluster: 'Flow',
    title: 'Volumetric Flow Converter: L/s, m³/h, US gpm, UK gpm and CFM',
    h1: 'Volumetric Flow Rate Converter',
    metaDescription:
      'Convert a volume flow rate between litres per second and minute, cubic metres per hour and second, US and imperial gallons per minute, and CFM.',
    about:
      'Pumps are rated in gallons per minute, ventilation fans in cubic feet per minute, plant specifications in cubic metres per hour and lab pipettes in litres per minute. All of them are a volume per unit time, so the conversion multiplies a volume factor by a time factor. The page uses the US liquid gallon of 3.785411784 litres, the imperial gallon of 4.54609 litres and the cubic foot of 28.316846592 litres, and returns seven expressions of the same flow, so a pump curve in gallons, a duct in cubic feet and a plant sheet in cubic metres line up.',
    units: [
      ['ls', 'Litres per second (L/s)', '1', '1'],
      ['lmin', 'Litres per minute (L/min)', '1', '60'],
      ['m3h', 'Cubic metres per hour (m³/h)', '5', '18'],
      ['m3s', 'Cubic metres per second (m³/s)', '1000', '1'],
      ['usgpm', 'US gallons per minute (gpm)', '157725491', '2500000000'],
      ['ukgpm', 'Imperial gallons per minute', '454609', '6000000'],
      ['cfm', 'Cubic feet per minute (CFM)', '18435447', '39062500'],
    ],
    defValue: 85,
    defUnit: 'usgpm',
    amountLabel: 'Flow rate',
    formulaDescription:
      'L/s = flow × factor, with 1 L/min = 1 ÷ 60, 1 m³/h = 1,000 ÷ 3,600, 1 m³/s = 1,000, 1 US gpm = 3.785411784 ÷ 60, 1 imperial gpm = 4.54609 ÷ 60 and 1 CFM = 28.316846592 ÷ 60.',
    workedExample: 'A pump rated at 85 US gpm moves 85 × 3.785411784 ÷ 60 = 5.36267 L/s, which is 321.76 L/min, or 19.3056 m³/h.',
    faq: [
      { question: 'Why do US and imperial gpm differ?', answer: 'The gallons differ in size. The imperial gallon is about 20 percent larger than the US one.' },
      { question: 'Is CFM a volume flow?', answer: 'Yes. It is cubic feet per minute, usually of air, and it is independent of the fan pressure.' },
      { question: 'Does density matter?', answer: 'Not for volume flow. A mass flow rate would need the density of the fluid.' },
    ],
    introOutputs: ['m3h'],
    scenarios: [
      sc('1200 CFM', { value: 1200, unit: 'cfm' }),
      sc('2.5 m³/s', { value: 2.5, unit: 'm3s' }),
      sc('340 L/min', { value: 340, unit: 'lmin' }),
      sc('18 imperial gpm', { value: 18, unit: 'ukgpm' }),
      sc('4.2 L/s', { value: 4.2, unit: 'ls' }),
    ],
    relatedSlugs: ['flow-rate-calculator', 'dynamic-viscosity-converter-calculator', 'density-unit-converter-calculator'],
    checks: [
      { inputs: {}, expect: { ls: '5.36267', lmin: '321.76', m3h: '19.3056', m3s: '0.00536267', usgpm: '85', ukgpm: '70.7773', cfm: '11.3628' } },
      {
        inputs: { value: 1200, unit: 'cfm' },
        expect: { ls: '566.337', lmin: '33,980.2', m3h: '2,038.81', m3s: '0.566337', usgpm: '8,976.62', ukgpm: '7,474.6', cfm: '1,200' },
      },
      {
        inputs: { value: 2.5, unit: 'm3s' },
        expect: { ls: '2,500', lmin: '150,000', m3h: '9,000', m3s: '2.5', usgpm: '39,625.8', ukgpm: '32,995.4', cfm: '5,297.2' },
      },
      {
        inputs: { value: 340, unit: 'lmin' },
        expect: { ls: '5.66667', lmin: '340', m3h: '20.4', m3s: '0.00566667', usgpm: '89.8185', ukgpm: '74.7895', cfm: '12.007' },
      },
      {
        inputs: { value: 18, unit: 'ukgpm' },
        expect: { ls: '1.36383', lmin: '81.8296', m3h: '4.90978', m3s: '0.00136383', usgpm: '21.6171', ukgpm: '18', cfm: '2.88979' },
      },
    ],
  }),
  {
    slug: 'paper-size-dimensions-calculator',
    category: 'conversion',
    tier: 3,
    subCluster: 'Paper',
    title: 'Paper Size Dimensions: A, B and US Sizes in mm, Inches, Points and Pixels',
    h1: 'Paper Size Dimensions Calculator',
    metaDescription:
      'Look up the width and height of A0 to A8, B4, B5, Letter, Legal, Tabloid and Executive sheets in mm, inches, points and pixels at your resolution.',
    about:
      'A sheet size is defined in millimetres for the ISO series and in inches for the American ones, yet layout software wants points and screens want pixels. Choose a paper, an orientation and a resolution and the page gives the sheet in millimetres, inches, PostScript points of 1/72 inch, the pixel grid at that resolution and the area in square metres. The ISO sizes follow the A0 rule of one square metre with a ratio of the square root of two, rounded to whole millimetres.',
    inputs: [
      sel('size', 'Paper size', 'a4', [
        ['a0', 'A0'],
        ['a1', 'A1'],
        ['a2', 'A2'],
        ['a3', 'A3'],
        ['a4', 'A4'],
        ['a5', 'A5'],
        ['a6', 'A6'],
        ['a7', 'A7'],
        ['a8', 'A8'],
        ['b4', 'B4 (ISO)'],
        ['b5', 'B5 (ISO)'],
        ['letter', 'US Letter'],
        ['legal', 'US Legal'],
        ['tabloid', 'US Tabloid'],
        ['executive', 'US Executive'],
      ]),
      sel('orient', 'Orientation', 'port', [
        ['port', 'Portrait'],
        ['land', 'Landscape'],
      ]),
      whole('dpi', 'Resolution (pixels per inch)', 300, 36, 2400),
    ],
    outputs: [
      out('mm', 'Size in millimetres', true),
      out('in', 'Size in inches'),
      out('pt', 'Size in points'),
      out('px', 'Size in pixels'),
      out('area', 'Area (m²)'),
    ],
    calculate: (i) => {
      const table: Record<string, [string, string]> = {
        a0: ['841', '1189'],
        a1: ['594', '841'],
        a2: ['420', '594'],
        a3: ['297', '420'],
        a4: ['210', '297'],
        a5: ['148', '210'],
        a6: ['105', '148'],
        a7: ['74', '105'],
        a8: ['52', '74'],
        b4: ['250', '353'],
        b5: ['176', '250'],
        letter: ['215.9', '279.4'],
        legal: ['215.9', '355.6'],
        tabloid: ['279.4', '431.8'],
        executive: ['184.15', '266.7'],
      };
      const [pw, ph] = table[String(i.size)] ?? table.a4;
      const land = i.orient === 'land';
      const w = D(land ? ph : pw);
      const h = D(land ? pw : ph);
      const wi = w.div('25.4');
      const hi = h.div('25.4');
      const dpi = toD(i.dpi);
      return {
        mm: `${fmtNumber(w, 2)} × ${fmtNumber(h, 2)}`,
        in: `${fmtNumber(wi, 3)} × ${fmtNumber(hi, 3)}`,
        pt: `${fmtNumber(wi.mul(72), 1)} × ${fmtNumber(hi.mul(72), 1)}`,
        px: `${fmtFixed(wi.mul(dpi), 0)} × ${fmtFixed(hi.mul(dpi), 0)}`,
        area: fmtFixed(w.mul(h).div(1000000), 4),
      };
    },
    formulaDescription:
      'Inches = millimetres ÷ 25.4. Points = inches × 72. Pixels = inches × resolution. Area = width × height ÷ 1,000,000 in square metres. Sheet sizes are the standard tabulated values, with A(n+1) the half of A(n) rounded down to whole millimetres.',
    workedExample:
      'A4 is 210 × 297 mm. Dividing by 25.4 gives 8.268 × 11.693 inches, and multiplying by 72 gives 595.3 × 841.9 points. At 300 pixels per inch the sheet is 2,480 × 3,508 pixels, covering 0.0624 square metres.',
    faq: [
      {
        question: 'Why is A4 not exactly 8.27 inches?',
        answer: 'It is defined in millimetres, so the inch value is a conversion and ends in a repeating decimal that is rounded for display.',
      },
      { question: 'Are pixel sizes whole numbers?', answer: 'Image software rounds to a whole pixel, so the page does the same.' },
      { question: 'Does the page include margins?', answer: 'No. These are full sheet sizes, and the printable area is smaller by the printer margins.' },
    ],
    introOutputs: ['mm'],
    scenarios: [
      sc('Letter landscape at 96', { size: 'letter', orient: 'land', dpi: 96 }),
      sc('A0 at 150', { size: 'a0', orient: 'port', dpi: 150 }),
      sc('A8 at 600', { size: 'a8', orient: 'port', dpi: 600 }),
      sc('Executive landscape at 72', { size: 'executive', orient: 'land', dpi: 72 }),
      sc('B5 at 1200', { size: 'b5', orient: 'port', dpi: 1200 }),
    ],
    relatedSlugs: ['typography-unit-converter-calculator', 'megapixels-to-resolution-calculator', 'pixel-density-calculator'],
    checks: [
      { inputs: {}, expect: { mm: '210 × 297', in: '8.268 × 11.693', pt: '595.3 × 841.9', px: '2,480 × 3,508', area: '0.0624' } },
      {
        inputs: { size: 'letter', orient: 'land', dpi: 96 },
        expect: { mm: '279.4 × 215.9', in: '11 × 8.5', pt: '792 × 612', px: '1,056 × 816', area: '0.0603' },
      },
      { inputs: { size: 'a0', dpi: 150 }, expect: { mm: '841 × 1,189', in: '33.11 × 46.811', pt: '2,383.9 × 3,370.4', px: '4,967 × 7,022', area: '0.9999' } },
      { inputs: { size: 'a8', dpi: 600 }, expect: { mm: '52 × 74', in: '2.047 × 2.913', pt: '147.4 × 209.8', px: '1,228 × 1,748', area: '0.0038' } },
      {
        inputs: { size: 'executive', orient: 'land', dpi: 72 },
        expect: { mm: '266.7 × 184.15', in: '10.5 × 7.25', pt: '756 × 522', px: '756 × 522', area: '0.0491' },
      },
    ],
  },
  {
    slug: 'typography-unit-converter-calculator',
    category: 'conversion',
    tier: 3,
    subCluster: 'Typography',
    title: 'Typography Unit Converter: Points, Picas, Pixels, em and mm',
    h1: 'Typography Unit Converter',
    metaDescription: 'Convert between points, picas, CSS pixels, inches, millimetres, centimetres and Q, and see the size in em for a chosen base font size.',
    about:
      'Print and screen design count in different units. The desktop-publishing point is 1/72 of an inch, a pica is twelve points, the CSS pixel is fixed at 1/96 of an inch and a Japanese Q is a quarter of a millimetre. An em is not a fixed length at all but the size of the current font, so the page asks for the base size in pixels before it expresses a length in em. Enter a length in any unit and read the same length in the other five and in em.',
    inputs: [
      num('value', 'Length', 12, 0, 1e9),
      sel('unit', 'Unit entered', 'pt', [
        ['pt', 'Points (pt)'],
        ['pica', 'Picas'],
        ['px', 'CSS pixels (px)'],
        ['in', 'Inches'],
        ['mm', 'Millimetres'],
        ['cm', 'Centimetres'],
        ['q', 'Q (quarter millimetre)'],
      ]),
      num('base', 'Base font size (px)', 16, 1, 1000),
    ],
    outputs: [
      out('pt', 'Points', true),
      out('pica', 'Picas'),
      out('px', 'CSS pixels'),
      out('mm', 'Millimetres'),
      out('in', 'Inches'),
      out('em', 'Length in em'),
    ],
    calculate: (i) => {
      const f: Record<string, [string, string]> = {
        pt: ['254', '720'],
        pica: ['254', '60'],
        px: ['254', '960'],
        in: ['254', '10'],
        mm: ['1', '1'],
        cm: ['10', '1'],
        q: ['1', '4'],
      };
      const [fn, fd] = f[String(i.unit)] ?? f.pt;
      const mm = toD(i.value).mul(fn).div(fd);
      const as = (k: string): Dec => mm.mul(f[k][1]).div(f[k][0]);
      return {
        pt: fmtNumber(as('pt'), 4),
        pica: fmtNumber(as('pica'), 4),
        px: fmtNumber(as('px'), 4),
        mm: fmtNumber(mm, 4),
        in: fmtNumber(as('in'), 4),
        em: fmtNumber(as('px').div(toD(i.base)), 4),
      };
    },
    formulaDescription:
      '1 in = 25.4 mm = 72 pt = 96 px. 1 pica = 12 pt. 1 Q = 0.25 mm. Millimetres = length × millimetres per unit. Length in em = length in pixels ÷ base font size in pixels.',
    workedExample: '12 pt is 12 ÷ 72 = 0.1667 inches, 4.2333 mm and 12 × 96 ÷ 72 = 16 px, which is 1 pica. Against a 16 px base font it equals exactly 1 em.',
    faq: [
      {
        question: 'Is a CSS pixel a screen pixel?',
        answer: 'No. It is a fixed 1/96 inch reference unit, and the device may scale it to its own physical pixels.',
      },
      {
        question: 'What is the difference between em and rem?',
        answer: 'An em follows the font size of the element, a rem follows the root. With the same base value the arithmetic here is identical.',
      },
      {
        question: 'Is the point always 1/72 inch?',
        answer: 'This page uses the desktop-publishing point. Older traditional printing points were slightly different.',
      },
    ],
    introOutputs: ['pica'],
    scenarios: [
      sc('3 pica on 18 px', { value: 3, unit: 'pica', base: 18 }),
      sc('2.5 cm on 16 px', { value: 2.5, unit: 'cm', base: 16 }),
      sc('20 px on 10 px', { value: 20, unit: 'px', base: 10 }),
      sc('0.75 in on 14 px', { value: 0.75, unit: 'in', base: 14 }),
      sc('5 Q on 12 px', { value: 5, unit: 'q', base: 12 }),
    ],
    relatedSlugs: ['paper-size-dimensions-calculator', 'distance-converter', 'pixel-density-calculator'],
    checks: [
      { inputs: {}, expect: { pt: '12', pica: '1', px: '16', mm: '4.2333', in: '0.1667', em: '1' } },
      { inputs: { value: 3, unit: 'pica', base: 18 }, expect: { pt: '36', pica: '3', px: '48', mm: '12.7', in: '0.5', em: '2.6667' } },
      { inputs: { value: 2.5, unit: 'cm', base: 16 }, expect: { pt: '70.8661', pica: '5.9055', px: '94.4882', mm: '25', in: '0.9843', em: '5.9055' } },
      { inputs: { value: 20, unit: 'px', base: 10 }, expect: { pt: '15', pica: '1.25', px: '20', mm: '5.2917', in: '0.2083', em: '2' } },
      { inputs: { value: 0.75, unit: 'in', base: 14 }, expect: { pt: '54', pica: '4.5', px: '72', mm: '19.05', in: '0.75', em: '5.1429' } },
      { inputs: { value: 5, unit: 'q', base: 12 }, expect: { pt: '3.5433', pica: '0.2953', px: '4.7244', mm: '1.25', in: '0.0492', em: '0.3937' } },
    ],
  },

  // ================================================================ calculus and series
  {
    slug: 'polynomial-derivative-integral-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Calculus',
    title: 'Derivative and Integral of a Cubic Polynomial: Slope and Area',
    h1: 'Polynomial Derivative and Integral Calculator',
    metaDescription: 'Differentiate and integrate a cubic polynomial term by term, with the slope at a point and the exact area between two limits.',
    about:
      'A polynomial can be handled one term at a time with the power rule. The derivative brings each exponent down and lowers it by one, the antiderivative raises it by one and divides by the new exponent. Enter the four coefficients of a cubic, a point to read the value and slope, and two limits for the definite integral. The page prints both formulas, the function value, the slope of the tangent and the signed area under the curve between the limits. Leave leading coefficients at zero for a lower degree.',
    inputs: [
      num('a3', 'Coefficient of x³', 2, -1000, 1000),
      num('a2', 'Coefficient of x²', -3, -1000, 1000),
      num('a1', 'Coefficient of x', 5, -1000, 1000),
      num('a0', 'Constant term', -7, -1000, 1000),
      num('x', 'Point x', 1.5, -100, 100),
      num('lo', 'Lower limit', 0, -100, 100),
      num('hi', 'Upper limit', 3, -100, 100),
    ],
    outputs: [
      out('deriv', 'Derivative', true),
      out('anti', 'Antiderivative'),
      out('value', 'Value of the polynomial at x'),
      out('slope', 'Slope at x'),
      out('area', 'Signed area between the limits'),
    ],
    calculate: (i) => {
      const a3 = toD(i.a3);
      const a2 = toD(i.a2);
      const a1 = toD(i.a1);
      const a0 = toD(i.a0);
      const x = toD(i.x);
      const F = (t: Dec): Dec =>
        a3
          .div(4)
          .mul(t.pow(4))
          .plus(a2.div(3).mul(t.pow(3)))
          .plus(a1.div(2).mul(t.pow(2)))
          .plus(a0.mul(t));
      return {
        deriv: polyStr([a3.mul(3), a2.mul(2), a1]),
        anti: `${polyStr([a3.div(4), a2.div(3), a1.div(2), a0, ZERO])} + C`,
        value: fmtNumber(
          a3
            .mul(x.pow(3))
            .plus(a2.mul(x.pow(2)))
            .plus(a1.mul(x))
            .plus(a0),
          4,
        ),
        slope: fmtNumber(a3.mul(3).mul(x.pow(2)).plus(a2.mul(2).mul(x)).plus(a1), 4),
        area: fmtNumber(F(toD(i.hi)).minus(F(toD(i.lo))), 4),
      };
    },
    formulaDescription:
      'For P(x) = a₃x³ + a₂x² + a₁x + a₀: P′(x) = 3a₃x² + 2a₂x + a₁ and ∫P dx = a₃x⁴/4 + a₂x³/3 + a₁x²/2 + a₀x + C. The area from L to U is F(U) − F(L) with F the antiderivative.',
    workedExample:
      'Take 2x³ − 3x² + 5x − 7. Its derivative is 6x² − 6x + 5, which equals 9.5 at x = 1.5. The antiderivative is 0.5x⁴ − x³ + 2.5x² − 7x. Evaluated at 3 it is 40.5 − 27 + 22.5 − 21 = 15 and at 0 it is 0, so the area is 15.',
    faq: [
      { question: 'What does a negative area mean?', answer: 'The integral is signed. Parts of the curve below the axis subtract from the total.' },
      { question: 'Can the limits be reversed?', answer: 'Yes. Swapping them changes the sign of the result.' },
      { question: 'Why is there a plus C?', answer: 'Every antiderivative can differ by a constant, which cancels in the definite integral.' },
    ],
    introOutputs: ['slope'],
    scenarios: [
      sc('x³ − 4x on −1 to 2', { a3: 1, a2: 0, a1: -4, a0: 0, x: 2, lo: -1, hi: 2 }),
      sc('constant 5', { a3: 0, a2: 0, a1: 0, a0: 5, x: 9, lo: 1, hi: 4 }),
      sc('−0.5x³ + 1.2x² − 3x + 2.4', { a3: -0.5, a2: 1.2, a1: -3, a0: 2.4, x: -2, lo: -2, hi: 1 }),
      sc('6x³ + 3x² + x + 1', { a3: 6, a2: 3, a1: 1, a0: 1, x: 0, lo: 0, hi: 1 }),
      sc('x³ + 8x on 2 to 5', { a3: 1, a2: 0, a1: 8, a0: 0, x: 3, lo: 2, hi: 5 }),
    ],
    relatedSlugs: ['polynomial-long-division-calculator', 'remainder-theorem-calculator', 'taylor-series-partial-sum-calculator'],
    checks: [
      { inputs: {}, expect: { deriv: '6x^2 - 6x + 5', anti: '0.5x^4 - x^3 + 2.5x^2 - 7x + C', value: '0.5', slope: '9.5', area: '15' } },
      {
        inputs: { a3: 1, a2: 0, a1: -4, a0: 0, x: 2, lo: -1, hi: 2 },
        expect: { deriv: '3x^2 - 4', anti: '0.25x^4 - 2x^2 + C', value: '0', slope: '8', area: '-2.25' },
      },
      { inputs: { a3: 0, a2: 0, a1: 0, a0: 5, x: 9, lo: 1, hi: 4 }, expect: { deriv: '0', anti: '5x + C', value: '5', slope: '0', area: '15' } },
      {
        inputs: { a3: -0.5, a2: 1.2, a1: -3, a0: 2.4, x: -2, lo: -2, hi: 1 },
        expect: { deriv: '-1.5x^2 + 2.4x - 3', anti: '-0.125x^4 + 0.4x^3 - 1.5x^2 + 2.4x + C', value: '17.2', slope: '-13.8', area: '17.175' },
      },
      {
        inputs: { a3: 6, a2: 3, a1: 1, a0: 1, x: 0, lo: 0, hi: 1 },
        expect: { deriv: '18x^2 + 6x + 1', anti: '1.5x^4 + x^3 + 0.5x^2 + x + C', value: '1', slope: '1', area: '4' },
      },
    ],
  },
  {
    slug: 'taylor-series-partial-sum-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Series',
    title: 'Taylor Series Partial Sums: e^x, sin x, cos x and ln(1 + x)',
    h1: 'Taylor Series Partial Sum Calculator',
    metaDescription:
      'Add the first terms of the Maclaurin series of e^x, sin x, cos x or ln(1 + x) and compare the partial sum with the exact value and error.',
    about:
      'A Maclaurin series rebuilds a function from its derivatives at zero, and cutting it short gives a polynomial that is close near the origin and drifts farther away. Choose a function, a value of x and how many terms to add. The page shows the partial sum, the exact value computed independently, the absolute error and the last term added, so you can watch how quickly the series settles. The logarithm series only converges for x between −1 and 1, and slowly at the edges.',
    inputs: [
      sel('fn', 'Function', 'exp', [
        ['exp', 'e^x'],
        ['sin', 'sin x (radians)'],
        ['cos', 'cos x (radians)'],
        ['ln', 'ln(1 + x)'],
      ]),
      num('x', 'Value of x', 1.5, -10, 10),
      whole('n', 'Number of terms', 6, 1, 40),
    ],
    outputs: [out('sum', 'Partial sum', true), out('exact', 'Exact value'), out('err', 'Absolute error'), out('last', 'Last term added')],
    calculate: (i) => {
      const x = toD(i.x);
      const n = Number(i.n);
      const keys = ['sum', 'exact', 'err', 'last'];
      if (i.fn === 'ln' && (x.lte(-1) || x.gt(1))) return say(keys, 'The ln(1 + x) series needs x above -1 and at most 1');
      const terms: Dec[] = [];
      let t = ZERO;
      for (let k = 0; k < n; k += 1) {
        if (i.fn === 'exp') t = k === 0 ? ONE : t.mul(x).div(k);
        else if (i.fn === 'sin') t = k === 0 ? x : t.mul(x.pow(2).neg()).div(2 * k * (2 * k + 1));
        else if (i.fn === 'cos') t = k === 0 ? ONE : t.mul(x.pow(2).neg()).div((2 * k - 1) * (2 * k));
        else
          t =
            k === 0
              ? x
              : t
                  .mul(x.neg())
                  .mul(k)
                  .div(k + 1);
        terms.push(t);
      }
      const exact = i.fn === 'exp' ? x.exp() : i.fn === 'sin' ? x.sin() : i.fn === 'cos' ? x.cos() : ONE.plus(x).ln();
      const sum = terms.reduce((a, b) => a.plus(b), ZERO);
      return { sum: fmtFixed(sum, 8), exact: fmtFixed(exact, 8), err: fmtFixed(exact.minus(sum).abs(), 8), last: fmtFixed(terms[terms.length - 1], 8) };
    },
    formulaDescription:
      'e^x = Σ xᵏ/k!. sin x = Σ (−1)ᵏ x²ᵏ⁺¹/(2k+1)!. cos x = Σ (−1)ᵏ x²ᵏ/(2k)!. ln(1 + x) = Σ (−1)ᵏ⁺¹ xᵏ/k for k from 1. The partial sum adds the first n terms; the error is the distance to the exact value.',
    workedExample:
      'For e^1.5 with six terms: 1 + 1.5 + 1.125 + 0.5625 + 0.2109375 + 0.06328125 = 4.46171875. The exact value is 4.48168907, so the error is 0.01997032 and the next term would add 0.0158.',
    faq: [
      {
        question: 'Why does the error shrink with more terms?',
        answer: 'For these series, inside the interval of convergence, each added term is smaller than the last and the remainder falls toward zero.',
      },
      {
        question: 'What if x is large?',
        answer: 'The sine, cosine and exponential series always converge but need many terms for large x. Increase the term count to see it.',
      },
      { question: 'Are the angles in degrees?', answer: 'No. Sine and cosine use radians.' },
    ],
    introOutputs: ['err'],
    scenarios: [
      sc('sin 2 with 5 terms', { fn: 'sin', x: 2, n: 5 }),
      sc('cos −1.2 with 4 terms', { fn: 'cos', x: -1.2, n: 4 }),
      sc('ln 1.5 with 8 terms', { fn: 'ln', x: 0.5, n: 8 }),
      sc('e^−2 with 12 terms', { fn: 'exp', x: -2, n: 12 }),
      sc('e^4.4 with 15 terms', { fn: 'exp', x: 4.4, n: 15 }),
    ],
    relatedSlugs: ['series-convergence-calculator', 'polynomial-derivative-integral-calculator', 'logarithm-laws-calculator'],
    checks: [
      { inputs: {}, expect: { sum: '4.46171875', exact: '4.48168907', err: '0.01997032', last: '0.06328125' } },
      { inputs: { fn: 'sin', x: 2, n: 5 }, expect: { sum: '0.90934744', exact: '0.90929743', err: '0.00005002', last: '0.00141093' } },
      { inputs: { fn: 'cos', x: -1.2, n: 4 }, expect: { sum: '0.36225280', exact: '0.36235775', err: '0.00010495', last: '-0.00414720' } },
      { inputs: { fn: 'ln', x: 0.5, n: 8 }, expect: { sum: '0.40531529', exact: '0.40546511', err: '0.00014982', last: '-0.00048828' } },
      { inputs: { fn: 'exp', x: -2, n: 12 }, expect: { sum: '0.13532788', exact: '0.13533528', err: '0.00000740', last: '-0.00005131' } },
      { inputs: { fn: 'sin', x: 0, n: 3 }, expect: { sum: '0.00000000', exact: '0.00000000', err: '0.00000000', last: '0.00000000' } },
      { inputs: { fn: 'ln', x: 1, n: 10 }, expect: { sum: '0.64563492', exact: '0.69314718', err: '0.04751226', last: '-0.10000000' } },
    ],
  },
  {
    slug: 'series-convergence-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Series',
    title: 'Series Convergence Test: Geometric and p-Series, Sum and Bounds',
    h1: 'Geometric and p-Series Convergence Calculator',
    metaDescription: 'Decide whether a geometric series or a p-series converges, with the partial sum, the infinite sum or integral-test bounds on it.',
    about:
      'Two families settle most convergence questions in a first course. A geometric series, first term times powers of a ratio, converges exactly when the ratio has size below one and then has the sum a over one minus r. A p-series adds a over k to the power p and converges exactly when p exceeds one. Pick the family, give the first term and the ratio or exponent, and choose how many terms to add. The page states the verdict, the partial sum and either the exact total or a bracket from the integral test.',
    inputs: [
      sel('kind', 'Series type', 'geo', [
        ['geo', 'Geometric: a, ar, ar², …'],
        ['p', 'p-series: a/1ᵖ + a/2ᵖ + …'],
      ]),
      num('a', 'First term or scale a', 3, 0.001, 1000),
      num('par', 'Ratio r or exponent p', -0.4, -10, 10),
      whole('n', 'Terms added', 10, 1, 60),
    ],
    outputs: [out('verdict', 'Verdict', true), out('partial', 'Partial sum'), out('total', 'Infinite sum')],
    calculate: (i) => {
      const a = toD(i.a);
      const par = toD(i.par);
      const n = Number(i.n);
      if (i.kind === 'geo') {
        const partial = par.eq(1) ? a.mul(n) : a.mul(ONE.minus(par.pow(n))).div(ONE.minus(par));
        const conv = par.abs().lt(1);
        return {
          verdict: conv ? 'Converges (|r| < 1)' : 'Diverges (|r| ≥ 1)',
          partial: fmtFixed(partial, 6),
          total: conv ? fmtFixed(a.div(ONE.minus(par)), 6) : 'No finite sum',
        };
      }
      if (par.lte(0)) return say(['verdict', 'partial', 'total'], 'Use an exponent p above 0 for a p-series');
      let partial = ZERO;
      for (let k = 1; k <= n; k += 1) partial = partial.plus(a.div(D(k).pow(par)));
      if (par.gt(1)) {
        const lo = partial.plus(a.mul(D(n + 1).pow(ONE.minus(par))).div(par.minus(1)));
        const hi = partial.plus(a.mul(D(n).pow(ONE.minus(par))).div(par.minus(1)));
        return { verdict: 'Converges (p > 1)', partial: fmtFixed(partial, 6), total: `${fmtFixed(lo, 6)} to ${fmtFixed(hi, 6)}` };
      }
      return { verdict: 'Diverges (p ≤ 1)', partial: fmtFixed(partial, 6), total: 'No finite sum' };
    },
    formulaDescription:
      'Geometric: partial sum = a(1 − rⁿ)/(1 − r); infinite sum = a/(1 − r) when |r| < 1. p-series: partial sum = Σ a/kᵖ; for p > 1 the integral test gives S + a(n+1)^(1−p)/(p−1) ≤ total ≤ S + a·n^(1−p)/(p−1), where S is the partial sum.',
    workedExample:
      'For a = 3 and r = −0.4, |r| < 1 so the series converges. Ten terms add to 3(1 − 0.4¹⁰)/1.4 = 2.142632 and the infinite sum is 3 ÷ 1.4 = 2.142857.',
    faq: [
      {
        question: 'Why is the harmonic series divergent?',
        answer: 'It is the p-series with p = 1. The terms shrink to zero but not fast enough, so the sum grows without bound, if slowly.',
      },
      {
        question: 'Does the p-series bracket give the exact sum?',
        answer: 'No, only bounds. The exact total of a p-series is a special constant for most p, such as pi squared over six for p = 2.',
      },
      { question: 'What if r equals 1 or minus 1?', answer: 'Both diverge: r = 1 grows linearly and r = −1 keeps flipping between two values.' },
    ],
    introOutputs: ['total'],
    scenarios: [
      sc('2/k² with 50 terms', { kind: 'p', a: 2, par: 2, n: 50 }),
      sc('harmonic, 20 terms', { kind: 'p', a: 1, par: 1, n: 20 }),
      sc('5 × 1.5ᵏ, 8 terms', { kind: 'geo', a: 5, par: 1.5, n: 8 }),
      sc('1/k³ with 10 terms', { kind: 'p', a: 1, par: 3, n: 10 }),
      sc('8 × 0.75ᵏ, 25 terms', { kind: 'geo', a: 8, par: 0.75, n: 25 }),
    ],
    relatedSlugs: ['arithmetic-geometric-series-calculator', 'taylor-series-partial-sum-calculator', 'half-life-calculator'],
    checks: [
      { inputs: {}, expect: { verdict: 'Converges (|r| < 1)', partial: '2.142632', total: '2.142857' } },
      { inputs: { kind: 'p', a: 2, par: 2, n: 50 }, expect: { verdict: 'Converges (p > 1)', partial: '3.250265', total: '3.289481 to 3.290265' } },
      { inputs: { kind: 'p', a: 1, par: 1, n: 20 }, expect: { verdict: 'Diverges (p ≤ 1)', partial: '3.597740', total: 'No finite sum' } },
      { inputs: { kind: 'geo', a: 5, par: 1.5, n: 8 }, expect: { verdict: 'Diverges (|r| ≥ 1)', partial: '246.289063', total: 'No finite sum' } },
      { inputs: { kind: 'geo', a: 4, par: 1, n: 7 }, expect: { verdict: 'Diverges (|r| ≥ 1)', partial: '28.000000', total: 'No finite sum' } },
      { inputs: { kind: 'p', a: 1, par: 3, n: 10 }, expect: { verdict: 'Converges (p > 1)', partial: '1.197532', total: '1.201664 to 1.202532' } },
    ],
  },
  {
    slug: 'arithmetic-geometric-series-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Series',
    title: 'Arithmetic-Geometric Series Sum: Finite and Infinite',
    h1: 'Arithmetic-Geometric Series Calculator',
    metaDescription: 'Sum the series whose k-th term is (a + kd) rᵏ, both the first n terms and the infinite sum when the ratio is below one.',
    about:
      'Multiply an arithmetic progression by powers of a factor and every item becomes (a + kd)rᵏ. Sums of this shape appear when an expected waiting time is worked out, or when payments that grow by a fixed step are discounted at a constant factor. Give a start a, a step d, a factor r and a count n, with k running from 0. The page adds those n items exactly, shows the final item and, when |r| is below 1, the limit of the endless total from a closed form.',
    inputs: [
      num('a', 'Starting value a', 3, -1000, 1000),
      num('d', 'Step d', 2, -1000, 1000),
      num('r', 'Ratio r', 0.5, -3, 3),
      whole('n', 'Terms added', 12, 1, 100),
    ],
    outputs: [out('finite', 'Total of the first n items', true), out('last', 'Final item'), out('infinite', 'Endless total')],
    calculate: (i) => {
      const a = toD(i.a);
      const d = toD(i.d);
      const r = toD(i.r);
      const n = Number(i.n);
      let pw = ONE;
      let sum = ZERO;
      let last = ZERO;
      for (let k = 0; k < n; k += 1) {
        last = a.plus(d.mul(k)).mul(pw);
        sum = sum.plus(last);
        pw = pw.mul(r);
      }
      const q = ONE.minus(r);
      return {
        finite: fmtFixed(sum, 4),
        last: fmtFixed(last, 4),
        infinite: r.abs().lt(1) ? fmtFixed(a.div(q).plus(d.mul(r).div(q.pow(2))), 4) : 'No finite sum (needs |r| < 1)',
      };
    },
    formulaDescription: 'The k-th term is (a + kd)rᵏ for k = 0, 1, 2, … . For |r| < 1 the infinite sum is a/(1 − r) + d·r/(1 − r)².',
    workedExample:
      'With a = 3, d = 2, r = 0.5 the terms are 3, 2.5, 2, 1.5, 1.0625, … Twelve terms give 9.9858. The closed form gives 3 ÷ 0.5 + 2 × 0.5 ÷ 0.25 = 6 + 4 = 10, so the series is nearly done after twelve terms.',
    faq: [
      {
        question: 'Where does the closed form come from?',
        answer: 'Multiply the sum by r and subtract. The remainder splits into a geometric series and one more geometric series for the steps.',
      },
      { question: 'What if d is zero?', answer: 'The series is plainly geometric and the formula reduces to a over one minus r.' },
      { question: 'Why the limit on r?', answer: 'Outside |r| < 1 the terms do not shrink to zero, so no infinite sum exists.' },
    ],
    introOutputs: ['last'],
    scenarios: [
      sc('start 1 step 1 factor 2 count 6', { a: 1, d: 1, r: 2, n: 6 }),
      sc('start 5 step −1 factor −0.5 count 9', { a: 5, d: -1, r: -0.5, n: 9 }),
      sc('start 2 step 0 factor 0.9 count 30', { a: 2, d: 0, r: 0.9, n: 30 }),
      sc('start 4 step 3 factor 1 count 5', { a: 4, d: 3, r: 1, n: 5 }),
      sc('start 7 step 0.5 factor 0.8 count 40', { a: 7, d: 0.5, r: 0.8, n: 40 }),
    ],
    relatedSlugs: ['series-convergence-calculator', 'taylor-series-partial-sum-calculator', 'binomial-expansion-term-calculator'],
    checks: [
      { inputs: {}, expect: { finite: '9.9858', last: '0.0122', infinite: '10.0000' } },
      { inputs: { a: 1, d: 1, r: 2, n: 6 }, expect: { finite: '321.0000', last: '192.0000', infinite: 'No finite sum (needs |r| < 1)' } },
      { inputs: { a: 5, d: -1, r: -0.5, n: 9 }, expect: { finite: '3.5508', last: '-0.0117', infinite: '3.5556' } },
      { inputs: { a: 2, d: 0, r: 0.9, n: 30 }, expect: { finite: '19.1522', last: '0.0942', infinite: '20.0000' } },
      { inputs: { a: 4, d: 3, r: 1, n: 5 }, expect: { finite: '50.0000', last: '16.0000', infinite: 'No finite sum (needs |r| < 1)' } },
    ],
  },
  {
    slug: 'partial-fractions-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Algebra',
    title: 'Partial Fractions Calculator: (px + q) over (x − a)(x − b)',
    h1: 'Partial Fractions Calculator',
    metaDescription: 'Split a rational function with a linear numerator and two linear factors into partial fractions, including the repeated-root case.',
    about:
      'Splitting a fraction into simpler pieces makes it easy to integrate or expand. For a numerator px plus q over the product of x minus a and x minus b, distinct roots give two terms with constants found by covering up each factor and evaluating at its root. A repeated root needs a square in the second denominator. Enter p, q and the two roots and the page returns both constants and the sum written out, dropping any term whose constant turns out to be zero.',
    inputs: [
      num('p', 'Numerator coefficient p', 3, -1000, 1000),
      num('q', 'Numerator constant q', 5, -1000, 1000),
      num('a', 'First root a', 2, -1000, 1000),
      num('b', 'Second root b', -1, -1000, 1000),
    ],
    outputs: [out('expr', 'Partial fractions', true), out('A', 'Constant A'), out('B', 'Constant B')],
    calculate: (i) => {
      const p = toD(i.p);
      const q = toD(i.q);
      const a = toD(i.a);
      const b = toD(i.b);
      const fac = (r: Dec, power: number): string => {
        const base = r.isZero() ? 'x' : r.gt(0) ? `(x - ${fmtNumber(r, 4)})` : `(x + ${fmtNumber(r.neg(), 4)})`;
        return power === 2 ? (r.isZero() ? 'x^2' : `${base}^2`) : base;
      };
      const join = (terms: [Dec, string][]): string => {
        let s = '';
        for (const [c, f] of terms) {
          if (c.isZero()) continue;
          const t = `${fmtNumber(c.abs(), 4)}/${f}`;
          s += s === '' ? `${c.isNeg() ? '-' : ''}${t}` : `${c.isNeg() ? ' - ' : ' + '}${t}`;
        }
        return s === '' ? '0' : s;
      };
      if (a.eq(b)) {
        const A = p;
        const B = p.mul(a).plus(q);
        return {
          A: fmtNumber(A, 4),
          B: fmtNumber(B, 4),
          expr: join([
            [A, fac(a, 1)],
            [B, fac(a, 2)],
          ]),
        };
      }
      const A = p.mul(a).plus(q).div(a.minus(b));
      const B = p.mul(b).plus(q).div(b.minus(a));
      return {
        A: fmtNumber(A, 4),
        B: fmtNumber(B, 4),
        expr: join([
          [A, fac(a, 1)],
          [B, fac(b, 1)],
        ]),
      };
    },
    formulaDescription:
      'Distinct roots: (px + q)/((x − a)(x − b)) = A/(x − a) + B/(x − b) with A = (pa + q)/(a − b) and B = (pb + q)/(b − a). Repeated root: (px + q)/(x − a)² = p/(x − a) + (pa + q)/(x − a)².',
    workedExample:
      'For (3x + 5)/((x − 2)(x + 1)) the roots are 2 and −1. A = (3 × 2 + 5)/3 = 3.6667 and B = (3 × (−1) + 5)/(−3) = −0.6667, so the fraction equals 3.6667/(x − 2) − 0.6667/(x + 1).',
    faq: [
      { question: 'How do I check the answer?', answer: 'Recombine the two fractions over the common denominator. The numerator must come back to px + q.' },
      {
        question: 'What about a quadratic that does not factor?',
        answer: 'This page needs real linear factors. An irreducible quadratic uses a different setup.',
      },
      {
        question: 'Why does a term sometimes vanish?',
        answer: 'If the numerator shares a factor with the denominator, that factor cancels and its constant is zero.',
      },
    ],
    introOutputs: ['expr'],
    scenarios: [
      sc('(2x + 1)/(x − 3)²', { p: 2, q: 1, a: 3, b: 3 }),
      sc('x/(x(x − 4))', { p: 1, q: 0, a: 0, b: 4 }),
      sc('6/((x + 2)(x − 1.5))', { p: 0, q: 6, a: -2, b: 1.5 }),
      sc('(2x − 4)/((x − 2)(x − 7))', { p: 2, q: -4, a: 2, b: 7 }),
      sc('(7x − 2)/((x + 5)(x − 8))', { p: 7, q: -2, a: -5, b: 8 }),
    ],
    relatedSlugs: ['polynomial-long-division-calculator', 'remainder-theorem-calculator', 'polynomial-derivative-integral-calculator'],
    checks: [
      { inputs: {}, expect: { A: '3.6667', B: '-0.6667', expr: '3.6667/(x - 2) - 0.6667/(x + 1)' } },
      { inputs: { p: 2, q: 1, a: 3, b: 3 }, expect: { A: '2', B: '7', expr: '2/(x - 3) + 7/(x - 3)^2' } },
      { inputs: { p: 1, q: 0, a: 0, b: 4 }, expect: { A: '0', B: '1', expr: '1/(x - 4)' } },
      { inputs: { p: 0, q: 6, a: -2, b: 1.5 }, expect: { A: '-1.7143', B: '1.7143', expr: '-1.7143/(x + 2) + 1.7143/(x - 1.5)' } },
      { inputs: { p: 2, q: -4, a: 2, b: 7 }, expect: { A: '0', B: '2', expr: '2/(x - 7)' } },
    ],
  },
  {
    slug: 'polynomial-long-division-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Algebra',
    title: 'Polynomial Long Division: Quotient and Remainder of a Cubic',
    h1: 'Polynomial Long Division Calculator',
    metaDescription: 'Divide a cubic polynomial by a linear, quadratic or constant divisor and read the quotient and the remainder as polynomials.',
    about:
      'Polynomial division mirrors schoolbook division of integers. Take the highest power in what remains, divide it by the highest power of the divisor, write the result in the quotient, multiply back and subtract; stop when the leftover has a smaller degree than the divisor. Type the four dividend coefficients and up to three divisor coefficients, with zeros in the unused high places. Quotient and remainder print with coefficients rounded to four decimals, and a remainder of 0 shows that the divisor is a factor.',
    inputs: [
      num('a3', 'Dividend: x³ coefficient', 2, -1000, 1000),
      num('a2', 'Dividend: x² coefficient', -5, -1000, 1000),
      num('a1', 'Dividend: x coefficient', 3, -1000, 1000),
      num('a0', 'Dividend: constant', 7, -1000, 1000),
      num('b2', 'Divisor: x² coefficient', 0, -1000, 1000),
      num('b1', 'Divisor: x coefficient', 1, -1000, 1000),
      num('b0', 'Divisor: constant', -2, -1000, 1000),
    ],
    outputs: [out('quot', 'Quotient', true), out('rem', 'Remainder')],
    calculate: (i) => {
      const r = [toD(i.a3), toD(i.a2), toD(i.a1), toD(i.a0)];
      const dv = [toD(i.b2), toD(i.b1), toD(i.b0)];
      while (dv.length > 0 && dv[0].isZero()) dv.shift();
      if (dv.length === 0) return say(['quot', 'rem'], 'Divisor cannot be zero');
      const m = dv.length;
      if (r.length < m) return { quot: '0', rem: polyStr(r) };
      const q: Dec[] = [];
      for (let k = 0; k <= r.length - m; k += 1) {
        const c = r[k].div(dv[0]);
        q.push(c);
        for (let j = 0; j < m; j += 1) r[k + j] = r[k + j].minus(c.mul(dv[j]));
      }
      return { quot: polyStr(q), rem: m > 1 ? polyStr(r.slice(r.length - m + 1)) : '0' };
    },
    formulaDescription:
      'Dividend = quotient × divisor + remainder, with the remainder of lower degree than the divisor. Each step divides the leading coefficient of what is left by the leading coefficient of the divisor and subtracts that multiple of the divisor.',
    workedExample:
      'Divide 2x³ − 5x² + 3x + 7 by x − 2. The first quotient term is 2x²; subtracting leaves −x² + 3x, then −x gives x + 7, then +1 leaves 9. The quotient is 2x² − x + 1 with remainder 9.',
    faq: [
      { question: 'What if the divisor has a higher degree?', answer: 'Then the quotient is zero and the whole dividend is the remainder.' },
      { question: 'How can I check the result?', answer: 'Multiply the quotient by the divisor and add the remainder. You must recover the dividend.' },
      { question: 'Is synthetic division the same?', answer: 'It is a shortcut for dividing by x minus a constant and gives the same quotient and remainder.' },
    ],
    introOutputs: ['rem'],
    scenarios: [
      sc('6x³ + x² − 4x + 3 by 2x² + x + 1', { a3: 6, a2: 1, a1: -4, a0: 3, b2: 2, b1: 1, b0: 1 }),
      sc('x³ − 8 by x² + 2x + 4', { a3: 1, a2: 0, a1: 0, a0: -8, b2: 1, b1: 2, b0: 4 }),
      sc('3x + 2 by x²', { a3: 0, a2: 0, a1: 3, a0: 2, b2: 1, b1: 0, b0: 0 }),
      sc('4x³ + x² + x + 1 by 2', { a3: 4, a2: 1, a1: 1, a0: 1, b2: 0, b1: 0, b0: 2 }),
      sc('9x³ − 7x + 12 by 3x + 4', { a3: 9, a2: 0, a1: -7, a0: 12, b2: 0, b1: 3, b0: 4 }),
    ],
    relatedSlugs: ['remainder-theorem-calculator', 'partial-fractions-calculator', 'polynomial-derivative-integral-calculator'],
    checks: [
      { inputs: {}, expect: { quot: '2x^2 - x + 1', rem: '9' } },
      { inputs: { a3: 6, a2: 1, a1: -4, a0: 3, b2: 2, b1: 1, b0: 1 }, expect: { quot: '3x - 1', rem: '-6x + 4' } },
      { inputs: { a3: 1, a2: 0, a1: 0, a0: -8, b2: 1, b1: 2, b0: 4 }, expect: { quot: 'x - 2', rem: '0' } },
      { inputs: { a3: 0, a2: 0, a1: 3, a0: 2, b2: 1, b1: 0, b0: 0 }, expect: { quot: '0', rem: '3x + 2' } },
      { inputs: { a3: 4, a2: 1, a1: 1, a0: 1, b2: 0, b1: 0, b0: 2 }, expect: { quot: '2x^3 + 0.5x^2 + 0.5x + 0.5', rem: '0' } },
      { inputs: { a3: 1, a2: 1, a1: 1, a0: 1, b2: 0, b1: 0, b0: 0 }, expect: { quot: 'Divisor cannot be zero', rem: 'Divisor cannot be zero' } },
    ],
  },
  {
    slug: 'remainder-theorem-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Algebra',
    title: 'Remainder Theorem Calculator: Synthetic Division by (x − c)',
    h1: 'Remainder Theorem Calculator',
    metaDescription: 'Find the remainder when a cubic is divided by x − c, the quotient from synthetic division and whether x − c is a factor.',
    about:
      'Evaluating a polynomial at one number gives the same value as the leftover from dividing by x minus that number, so a remainder can be found by substitution alone. The page uses the compact table method: copy the first coefficient, multiply by c, add the next coefficient and repeat. The bottom row holds the quotient coefficients, then the remainder. A remainder of zero proves x − c is a factor, which makes this a fast test for candidate roots of a cubic.',
    inputs: [
      num('a3', 'x³ coefficient', 3, -1000, 1000),
      num('a2', 'x² coefficient', -4, -1000, 1000),
      num('a1', 'x coefficient', 0, -1000, 1000),
      num('a0', 'Constant term', -5, -1000, 1000),
      num('c', 'Value c in (x − c)', 2, -1000, 1000),
    ],
    outputs: [out('rem', 'Remainder P(c)', true), out('quot', 'Quotient'), out('factor', 'Factor test')],
    calculate: (i) => {
      const cs = [toD(i.a3), toD(i.a2), toD(i.a1), toD(i.a0)];
      const c = toD(i.c);
      const acc = [cs[0]];
      for (let k = 1; k < 4; k += 1) acc.push(cs[k].plus(acc[k - 1].mul(c)));
      const rem = acc[3];
      return {
        rem: fmtNumber(rem, 4),
        quot: polyStr(acc.slice(0, 3)),
        factor: rem.isZero() ? 'Yes: x - c divides it exactly' : 'No: the remainder is not zero',
      };
    },
    formulaDescription:
      'Synthetic division: bring down a₃, then each next number is aₖ plus c times the number before. The last number is the remainder P(c) and the earlier ones are the quotient coefficients.',
    workedExample:
      'For 3x³ − 4x² + 0x − 5 and c = 2: bring down 3, then −4 + 6 = 2, then 0 + 4 = 4, then −5 + 8 = 3. The quotient is 3x² + 2x + 4 with remainder 3, which is also P(2) = 24 − 16 − 5.',
    faq: [
      { question: 'What if the divisor is x plus 3?', answer: 'Write it as x minus (−3) and enter c = −3.' },
      { question: 'Can I use this for the rational root test?', answer: 'Yes. Try each candidate c. A zero remainder means you found a root.' },
      { question: 'Does a lower degree polynomial work?', answer: 'Yes. Leave the leading coefficients at zero.' },
    ],
    introOutputs: ['rem'],
    scenarios: [
      sc('x³ − 6x² + 11x − 6 at 3', { a3: 1, a2: -6, a1: 11, a0: -6, c: 3 }),
      sc('2x³ + x² − 13x + 6 at −0.5', { a3: 2, a2: 1, a1: -13, a0: 6, c: -0.5 }),
      sc('2x² − 7x + 1 at 4', { a3: 0, a2: 2, a1: -7, a0: 1, c: 4 }),
      sc('5x³ at 1.5', { a3: 5, a2: 0, a1: 0, a0: 0, c: 1.5 }),
      sc('x³ + 4x² − 9x + 2 at −7', { a3: 1, a2: 4, a1: -9, a0: 2, c: -7 }),
    ],
    relatedSlugs: ['polynomial-long-division-calculator', 'cubic-equation-roots-calculator', 'partial-fractions-calculator'],
    checks: [
      { inputs: {}, expect: { rem: '3', quot: '3x^2 + 2x + 4', factor: 'No: the remainder is not zero' } },
      { inputs: { a3: 1, a2: -6, a1: 11, a0: -6, c: 3 }, expect: { rem: '0', quot: 'x^2 - 3x + 2', factor: 'Yes: x - c divides it exactly' } },
      { inputs: { a3: 2, a2: 1, a1: -13, a0: 6, c: -0.5 }, expect: { rem: '12.5', quot: '2x^2 - 13', factor: 'No: the remainder is not zero' } },
      { inputs: { a3: 0, a2: 2, a1: -7, a0: 1, c: 4 }, expect: { rem: '5', quot: '2x + 1', factor: 'No: the remainder is not zero' } },
      { inputs: { a3: 5, a2: 0, a1: 0, a0: 0, c: 1.5 }, expect: { rem: '16.875', quot: '5x^2 + 7.5x + 11.25', factor: 'No: the remainder is not zero' } },
    ],
  },
  {
    slug: 'cubic-equation-roots-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Algebra',
    title: 'Cubic Equation Solver: Real and Complex Roots by Formula',
    h1: 'Cubic Equation Roots Calculator',
    metaDescription: 'Solve ax³ + bx² + cx + d = 0 with the discriminant, Cardano and trigonometric formulas, listing all three roots, real or complex.',
    about:
      'Every cubic has three roots counting multiplicity, and the discriminant tells which kind they are. A positive value means three different real roots, found with a cosine formula, zero means a repeated root and a negative value means one real root and a conjugate pair of complex ones, found with Cardano. Enter the four coefficients with a not equal to zero. The page shifts the equation to remove the squared term, applies the matching formula with forty-digit arithmetic and prints the roots to six decimals.',
    inputs: [
      num('a', 'Coefficient a (x³)', 2, -1000, 1000),
      num('b', 'Coefficient b (x²)', -3, -1000, 1000),
      num('c', 'Coefficient c (x)', -11, -1000, 1000),
      num('d', 'Constant d', 6, -1000, 1000),
    ],
    outputs: [out('nature', 'Nature of the roots', true), out('r1', 'Root 1'), out('r2', 'Root 2'), out('r3', 'Root 3')],
    calculate: (i) => {
      const keys = ['nature', 'r1', 'r2', 'r3'];
      const a = toD(i.a);
      const b = toD(i.b);
      const c = toD(i.c);
      const d = toD(i.d);
      if (a.isZero()) return say(keys, 'Coefficient a must not be zero');
      const disc = a
        .mul(b)
        .mul(c)
        .mul(d)
        .mul(18)
        .minus(b.pow(3).mul(d).mul(4))
        .plus(b.pow(2).mul(c.pow(2)))
        .minus(a.mul(c.pow(3)).mul(4))
        .minus(a.pow(2).mul(d.pow(2)).mul(27));
      const p = a.mul(c).mul(3).minus(b.pow(2)).div(a.pow(2).mul(3));
      const q = b.pow(3).mul(2).minus(a.mul(b).mul(c).mul(9)).plus(a.pow(2).mul(d).mul(27)).div(a.pow(3).mul(27));
      const shift = b.div(a.mul(3));
      const real = (roots: Dec[]): string[] => roots.sort((x, y) => x.cmp(y)).map((r) => fmtFixed(r, 6));
      if (disc.gt(0)) {
        const rad = p.div(-3).sqrt().mul(2);
        const arg = D.max(D(-1), D.min(ONE, q.mul(3).div(p.mul(2)).mul(D(-3).div(p).sqrt())));
        const theta = arg.acos().div(3);
        const roots = [0, 1, 2].map((k) => rad.mul(theta.minus(PI.mul(2).mul(k).div(3)).cos()).minus(shift));
        const [r1, r2, r3] = real(roots);
        return { nature: 'Three distinct real roots', r1, r2, r3 };
      }
      if (disc.isZero()) {
        if (p.isZero()) {
          const t = fmtFixed(shift.neg(), 6);
          return { nature: 'One real root of multiplicity three', r1: t, r2: t, r3: t };
        }
        const [r1, r2, r3] = real([q.mul(3).div(p).minus(shift), q.mul(-3).div(p.mul(2)).minus(shift), q.mul(-3).div(p.mul(2)).minus(shift)]);
        return { nature: 'A repeated real root and a simple one', r1, r2, r3 };
      }
      const s = D.max(ZERO, q.pow(2).div(4).plus(p.pow(3).div(27))).sqrt();
      const u = q.neg().div(2).plus(s).cbrt();
      const v = q.neg().div(2).minus(s).cbrt();
      const reRoot = u.plus(v).minus(shift);
      const reC = u.plus(v).div(-2).minus(shift);
      const im = u.minus(v).abs().mul(D(3).sqrt()).div(2);
      const cx = (sign: string): string => `${fmtFixed(reC, 6)} ${sign} ${fmtFixed(im, 6)}i`;
      return { nature: 'One real root and two complex roots', r1: fmtFixed(reRoot, 6), r2: cx('+'), r3: cx('-') };
    },
    formulaDescription:
      'Discriminant Δ = 18abcd − 4b³d + b²c² − 4ac³ − 27a²d². Substitute x = t − b/(3a) to get t³ + pt + q = 0. If Δ > 0, tₖ = 2√(−p/3)·cos(⅓·arccos(3q/(2p)·√(−3/p)) − 2πk/3). If Δ < 0, t = ∛(−q/2 + √(q²/4 + p³/27)) + ∛(−q/2 − √(q²/4 + p³/27)).',
    workedExample:
      'For 2x³ − 3x² − 11x + 6 the discriminant is positive, so there are three distinct real roots. The cosine formula gives −2, 0.5 and 3, and indeed 2(x + 2)(x − 0.5)(x − 3) multiplies back to the equation.',
    faq: [
      { question: 'Is there always a real root?', answer: 'Yes. A cubic goes to opposite infinities at the two ends, so it crosses the axis at least once.' },
      {
        question: 'Why does the discriminant matter?',
        answer: 'Its sign selects between three real roots and one real plus a complex pair, which need different formulas.',
      },
      { question: 'Are the roots exact?', answer: 'They are computed to forty digits and shown to six decimals.' },
    ],
    introOutputs: ['nature'],
    scenarios: [
      sc('x³ − 4x² − 11x + 30', { a: 1, b: -4, c: -11, d: 30 }),
      sc('x³ − 3x + 2', { a: 1, b: 0, c: -3, d: 2 }),
      sc('(x − 2)³', { a: 1, b: -6, c: 12, d: -8 }),
      sc('x³ + x² + 3x − 5', { a: 1, b: 1, c: 3, d: -5 }),
      sc('x³ − 3x + 1', { a: 1, b: 0, c: -3, d: 1 }),
    ],
    relatedSlugs: ['remainder-theorem-calculator', 'polynomial-long-division-calculator', 'partial-fractions-calculator'],
    checks: [
      { inputs: {}, expect: { nature: 'Three distinct real roots', r1: '-2.000000', r2: '0.500000', r3: '3.000000' } },
      { inputs: { a: 1, b: -4, c: -11, d: 30 }, expect: { nature: 'Three distinct real roots', r1: '-3.000000', r2: '2.000000', r3: '5.000000' } },
      { inputs: { a: 1, b: 0, c: -3, d: 2 }, expect: { nature: 'A repeated real root and a simple one', r1: '-2.000000', r2: '1.000000', r3: '1.000000' } },
      { inputs: { a: 1, b: -6, c: 12, d: -8 }, expect: { nature: 'One real root of multiplicity three', r1: '2.000000', r2: '2.000000', r3: '2.000000' } },
      {
        inputs: { a: 1, b: 1, c: 3, d: -5 },
        expect: { nature: 'One real root and two complex roots', r1: '1.000000', r2: '-1.000000 + 2.000000i', r3: '-1.000000 - 2.000000i' },
      },
      { inputs: { a: 1, b: 0, c: -3, d: 1 }, expect: { nature: 'Three distinct real roots', r1: '-1.879385', r2: '0.347296', r3: '1.532089' } },
      {
        inputs: { a: 1, b: 0, c: 3, d: -4 },
        expect: { nature: 'One real root and two complex roots', r1: '1.000000', r2: '-0.500000 + 1.936492i', r3: '-0.500000 - 1.936492i' },
      },
      {
        inputs: { a: 0, b: 1, c: 1, d: 1 },
        expect: {
          nature: 'Coefficient a must not be zero',
          r1: 'Coefficient a must not be zero',
          r2: 'Coefficient a must not be zero',
          r3: 'Coefficient a must not be zero',
        },
      },
    ],
  },
  {
    slug: 'logarithm-laws-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Logarithms',
    title: 'Logarithm Laws Calculator: Product, Quotient and Power Rules',
    h1: 'Logarithm Laws Calculator',
    metaDescription: 'Check the product, quotient and power rules of logarithms numerically for any base, using the change-of-base formula.',
    about:
      'Taking a logarithm converts multiplication into addition, division into subtraction and exponentiation into multiplication. Choose a base, pick two positive numbers x and y and an exponent k. Each logarithm is found by dividing natural logs, then the logs of xy, x ÷ y and xᵏ are evaluated straight from the numbers, so you can compare them with the sum, the difference and k times the first. They match to every shown digit, which is why slide rules and printed log tables once worked.',
    inputs: [
      num('b', 'Base b (not 1)', 2, 0.0001, 1000000),
      num('x', 'Number x', 40, 0.0001, 1000000000),
      num('y', 'Number y', 5, 0.0001, 1000000000),
      num('k', 'Exponent k', 3, -50, 50),
    ],
    outputs: [
      out('pow', 'log of x to the power k', true),
      out('lx', 'log of x'),
      out('ly', 'log of y'),
      out('prod', 'log of x times y'),
      out('quot', 'log of x divided by y'),
    ],
    calculate: (i) => {
      const lnb = toD(i.b).ln();
      const keys = ['pow', 'lx', 'ly', 'prod', 'quot'];
      if (lnb.isZero()) return say(keys, 'The base must not equal 1');
      const x = toD(i.x);
      const y = toD(i.y);
      const L = (v: Dec): Dec => v.ln().div(lnb);
      return {
        pow: fmtFixed(L(x.pow(toD(i.k))), 6),
        lx: fmtFixed(L(x), 6),
        ly: fmtFixed(L(y), 6),
        prod: fmtFixed(L(x.mul(y)), 6),
        quot: fmtFixed(L(x.div(y)), 6),
      };
    },
    formulaDescription:
      'log_b(v) = ln(v) ÷ ln(b). Product rule: log_b(xy) = log_b x + log_b y. Quotient rule: log_b(x/y) = log_b x − log_b y. Power rule: log_b(xᵏ) = k·log_b x.',
    workedExample:
      'In base 2, log 40 = 5.321928 and log 5 = 2.321928. Their sum 7.643856 equals log 200, their difference 3 equals log 8 and three times 5.321928 is 15.965784, the log of 40³ = 64,000.',
    faq: [
      { question: 'Why must x and y be positive?', answer: 'The real logarithm is defined only for positive numbers.' },
      { question: 'Why can the base not be 1?', answer: 'Every power of 1 is 1, so no exponent can reach other numbers and the ratio would divide by zero.' },
      { question: 'Can the base be below 1?', answer: 'Yes. The logarithms simply change sign compared with the matching base above 1.' },
    ],
    introOutputs: ['prod'],
    scenarios: [
      sc('base 10: 1000 and 0.01', { b: 10, x: 1000, y: 0.01, k: 0.5 }),
      sc('base 3: 81 and 27', { b: 3, x: 81, y: 27, k: 2 }),
      sc('base 0.5: 8 and 2', { b: 0.5, x: 8, y: 2, k: 4 }),
      sc('base 7.5: 123.4 and 0.37', { b: 7.5, x: 123.4, y: 0.37, k: 1.5 }),
      sc('base 12: 5000 and 36', { b: 12, x: 5000, y: 36, k: -2 }),
    ],
    relatedSlugs: ['logarithm-calculator', 'exponential-growth-decay-formula-calculator', 'taylor-series-partial-sum-calculator'],
    checks: [
      { inputs: {}, expect: { lx: '5.321928', ly: '2.321928', prod: '7.643856', quot: '3.000000', pow: '15.965784' } },
      { inputs: { b: 10, x: 1000, y: 0.01, k: 0.5 }, expect: { lx: '3.000000', ly: '-2.000000', prod: '1.000000', quot: '5.000000', pow: '1.500000' } },
      { inputs: { b: 3, x: 81, y: 27, k: 2 }, expect: { lx: '4.000000', ly: '3.000000', prod: '7.000000', quot: '1.000000', pow: '8.000000' } },
      { inputs: { b: 0.5, x: 8, y: 2, k: 4 }, expect: { lx: '-3.000000', ly: '-1.000000', prod: '-4.000000', quot: '-2.000000', pow: '-12.000000' } },
      { inputs: { b: 7.5, x: 123.4, y: 0.37, k: 1.5 }, expect: { lx: '2.389907', ly: '-0.493449', prod: '1.896458', quot: '2.883356', pow: '3.584861' } },
    ],
  },
  {
    slug: 'exponential-growth-decay-formula-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Exponentials',
    title: 'Exponential Growth and Decay Formula: N(t) = N₀e^(±kt)',
    h1: 'Exponential Growth and Decay Calculator',
    metaDescription:
      'Evaluate N(t) = N0 e^(kt) or N0 e^(−kt) for a continuous rate k, with the multiplier, the doubling or halving time and the time constant.',
    about:
      'Proportional change means the rate of change of an amount is a constant multiple of the amount itself, which gives N(t) = N₀·e^(±kt). Use it as a bare formula with no particular substance in mind: choose growth or decay, type the starting value, the continuous rate k and the elapsed time. Out come the final value, the overall multiplier, the time needed to double or halve, ln 2 ÷ k, and the time constant 1 ÷ k, the span in which the amount changes by a factor of e.',
    inputs: [
      sel('mode', 'Behaviour', 'grow', [
        ['grow', 'Growth'],
        ['decay', 'Decay'],
      ]),
      num('n0', 'Starting amount N₀', 250, 0, 1000000000),
      num('k', 'Continuous rate k (per unit time)', 0.35, 0.000001, 10),
      num('t', 'Elapsed time t', 4, 0, 100),
    ],
    outputs: [out('nt', 'Amount N(t)', true), out('factor', 'Multiplier e^(±kt)'), out('time', 'Doubling or halving time'), out('tau', 'Time constant 1/k')],
    calculate: (i) => {
      const k = toD(i.k);
      const t = toD(i.t);
      if (k.mul(t).gt(60))
        return {
          nt: 'k × t is too large to display',
          factor: 'k × t is too large to display',
          time: fmtFixed(D(2).ln().div(k), 6),
          tau: fmtFixed(ONE.div(k), 6),
        };
      const f = (i.mode === 'decay' ? k.mul(t).neg() : k.mul(t)).exp();
      return { nt: fmtFixed(toD(i.n0).mul(f), 6), factor: fmtFixed(f, 6), time: fmtFixed(D(2).ln().div(k), 6), tau: fmtFixed(ONE.div(k), 6) };
    },
    formulaDescription: 'N(t) = N₀·e^(kt) for growth and N₀·e^(−kt) for decay. Doubling or halving time = ln 2 ÷ k. Time constant = 1 ÷ k.',
    workedExample:
      'Start at 250 with k = 0.35 for 4 units. The exponent is 1.4, e^1.4 = 4.0552, so the amount becomes 250 × 4.0552 = 1,013.799992. Doubling takes ln 2 ÷ 0.35 = 1.980421 units and the time constant is 2.857143.',
    faq: [
      {
        question: 'How does k relate to a percentage rate?',
        answer: 'A continuous rate k corresponds to a per-period growth of e^k − 1, a bit above k for small values.',
      },
      {
        question: 'Why is the halving time independent of the amount?',
        answer: 'The decay is proportional, so every halving takes the same time wherever you start.',
      },
      { question: 'What does the size limit mean?', answer: 'Beyond k × t of 60 the multiplier is astronomically large, so the page declines to print it.' },
    ],
    introOutputs: ['nt'],
    scenarios: [
      sc('decay from 1000 at 0.1 for 5', { mode: 'decay', n0: 1000, k: 0.1, t: 5 }),
      sc('growth from 0.5 at 2 for 1.2', { mode: 'grow', n0: 0.5, k: 2, t: 1.2 }),
      sc('decay from 80 at 0.0231 for 30', { mode: 'decay', n0: 80, k: 0.0231, t: 30 }),
      sc('growth from 10 at 0.693147 for 0', { mode: 'grow', n0: 10, k: 0.693147, t: 0 }),
      sc('growth from 3.2 at 0.8 for 6.5', { mode: 'grow', n0: 3.2, k: 0.8, t: 6.5 }),
    ],
    relatedSlugs: ['half-life-calculator', 'logarithm-laws-calculator', 'logistic-growth-calculator'],
    checks: [
      { inputs: {}, expect: { nt: '1,013.799992', factor: '4.055200', time: '1.980421', tau: '2.857143' } },
      { inputs: { mode: 'decay', n0: 1000, k: 0.1, t: 5 }, expect: { nt: '606.530660', factor: '0.606531', time: '6.931472', tau: '10.000000' } },
      { inputs: { mode: 'grow', n0: 0.5, k: 2, t: 1.2 }, expect: { nt: '5.511588', factor: '11.023176', time: '0.346574', tau: '0.500000' } },
      { inputs: { mode: 'decay', n0: 80, k: 0.0231, t: 30 }, expect: { nt: '40.005888', factor: '0.500074', time: '30.006371', tau: '43.290043' } },
      { inputs: { mode: 'grow', n0: 10, k: 0.693147, t: 0 }, expect: { nt: '10.000000', factor: '1.000000', time: '1.000000', tau: '1.442695' } },
    ],
  },
  {
    slug: 'linear-interpolation-extrapolation-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Numerical methods',
    title: 'Linear Interpolation and Extrapolation Calculator from Two Points',
    h1: 'Linear Interpolation Calculator',
    metaDescription:
      'Estimate y at any x from two known points on a straight line, with the slope, the intercept and a note whether it is interpolation or extrapolation.',
    about:
      'When two points are known and a value in between is needed, the straight line through them gives the estimate. Enter the two known points and the x you want. The page returns y from the line, the slope and the intercept, and states whether x lies between the points, which is interpolation, or beyond them, which is extrapolation and usually less reliable. It suits reading a table at an in-between row, filling a gap in measurements and checking a lookup chart.',
    inputs: [
      num('x1', 'First point: x', 2, -1000000, 1000000),
      num('y1', 'First point: y', 8.5, -1000000, 1000000),
      num('x2', 'Second point: x', 6, -1000000, 1000000),
      num('y2', 'Second point: y', 20.1, -1000000, 1000000),
      num('x', 'Target x', 3.7, -1000000, 1000000),
    ],
    outputs: [out('y', 'Estimated y', true), out('slope', 'Slope'), out('icpt', 'Intercept'), out('kind', 'Kind of estimate')],
    calculate: (i) => {
      const x1 = toD(i.x1);
      const x2 = toD(i.x2);
      if (x1.eq(x2)) return say(['y', 'slope', 'icpt', 'kind'], 'The two x values must differ');
      const y1 = toD(i.y1);
      const x = toD(i.x);
      const slope = toD(i.y2).minus(y1).div(x2.minus(x1));
      const lo = D.min(x1, x2);
      const hi = D.max(x1, x2);
      return {
        y: fmtFixed(y1.plus(slope.mul(x.minus(x1))), 6),
        slope: fmtFixed(slope, 6),
        icpt: fmtFixed(y1.minus(slope.mul(x1)), 6),
        kind: x.gte(lo) && x.lte(hi) ? 'Interpolation: x lies between the two points' : 'Extrapolation: x lies outside the two points',
      };
    },
    formulaDescription: 'Slope m = (y₂ − y₁) ÷ (x₂ − x₁). Estimated y = y₁ + m(x − x₁). Intercept = y₁ − m·x₁.',
    workedExample:
      'Through (2, 8.5) and (6, 20.1) the slope is 11.6 ÷ 4 = 2.9. At x = 3.7 the estimate is 8.5 + 2.9 × 1.7 = 13.43 and the intercept is 8.5 − 5.8 = 2.7. Since 3.7 sits between 2 and 6 this is interpolation.',
    faq: [
      {
        question: 'Is the estimate exact?',
        answer: 'Only if the true relationship is a straight line between the points. Curved data gives an approximation.',
      },
      {
        question: 'Why is extrapolation riskier?',
        answer: 'Nothing constrains the trend outside the known range, so small errors in the points grow with distance.',
      },
      { question: 'Can the points be in any order?', answer: 'Yes. The line and the between-or-outside test do not depend on order.' },
    ],
    introOutputs: ['y'],
    scenarios: [
      sc('(0, 100) and (10, 60) at 12', { x1: 0, y1: 100, x2: 10, y2: 60, x: 12 }),
      sc('(−5, 3) and (5, −7) at 0', { x1: -5, y1: 3, x2: 5, y2: -7, x: 0 }),
      sc('flat line at 20', { x1: 1.5, y1: 4.25, x2: 9.5, y2: 4.25, x: 20 }),
      sc('(40, 0.128) and (60, 0.311) at 75', { x1: 40, y1: 0.128, x2: 60, y2: 0.311, x: 75 }),
      sc('(250, 18) and (400, 9) at 310', { x1: 250, y1: 18, x2: 400, y2: 9, x: 310 }),
    ],
    relatedSlugs: ['polynomial-derivative-integral-calculator', 'midpoint-calculator', 'distance-between-two-points-calculator'],
    checks: [
      { inputs: {}, expect: { y: '13.430000', slope: '2.900000', icpt: '2.700000', kind: 'Interpolation: x lies between the two points' } },
      {
        inputs: { x1: 0, y1: 100, x2: 10, y2: 60, x: 12 },
        expect: { y: '52.000000', slope: '-4.000000', icpt: '100.000000', kind: 'Extrapolation: x lies outside the two points' },
      },
      {
        inputs: { x1: -5, y1: 3, x2: 5, y2: -7, x: 0 },
        expect: { y: '-2.000000', slope: '-1.000000', icpt: '-2.000000', kind: 'Interpolation: x lies between the two points' },
      },
      {
        inputs: { x1: 1.5, y1: 4.25, x2: 9.5, y2: 4.25, x: 20 },
        expect: { y: '4.250000', slope: '0.000000', icpt: '4.250000', kind: 'Extrapolation: x lies outside the two points' },
      },
      {
        inputs: { x1: 40, y1: 0.128, x2: 60, y2: 0.311, x: 75 },
        expect: { y: '0.448250', slope: '0.009150', icpt: '-0.238000', kind: 'Extrapolation: x lies outside the two points' },
      },
    ],
  },
  {
    slug: 'rounding-modes-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Rounding',
    title: 'Rounding Modes Calculator: Half-Up, Half-Even, Floor, Ceiling and More',
    h1: 'Rounding Modes Calculator',
    metaDescription:
      'Round a number to a chosen number of decimals in seven modes side by side: half up, half even, half down, floor, ceiling, truncate and away from zero.',
    about:
      'Rounding looks simple until a number sits exactly halfway. Different rules send 2.5 to 3, to 2 or to some other neighbour, and negative numbers add another split between rounding toward zero and toward minus infinity. Enter a value and the decimals to keep. The page prints the result of seven standard modes together, so you can see where they agree and where they diverge. Ties are exact because the value is held as a decimal, not as a binary float.',
    inputs: [num('value', 'Number to round', -2.675, -1000000000, 1000000000), whole('dp', 'Decimal places', 2, 0, 8)],
    outputs: [
      out('hup', 'Half up (ties away from zero)', true),
      out('hev', 'Half even (banker rounding)'),
      out('hdn', 'Half down (ties toward zero)'),
      out('flo', 'Floor (toward minus infinity)'),
      out('cei', 'Ceiling (toward plus infinity)'),
      out('tru', 'Truncate (toward zero)'),
      out('awa', 'Away from zero'),
    ],
    calculate: (i) => {
      const v = toD(i.value);
      const dp = Number(i.dp);
      const r = (mode: Parameters<Dec['toDecimalPlaces']>[1]): string => fmtFixed(v.toDecimalPlaces(dp, mode), dp);
      return {
        hup: r(D.ROUND_HALF_UP),
        hev: r(D.ROUND_HALF_EVEN),
        hdn: r(D.ROUND_HALF_DOWN),
        flo: r(D.ROUND_FLOOR),
        cei: r(D.ROUND_CEIL),
        tru: r(D.ROUND_DOWN),
        awa: r(D.ROUND_UP),
      };
    },
    formulaDescription:
      'Each mode picks one of the two neighbours at the chosen precision. Half up, half even and half down differ only on exact ties. Floor and ceiling go toward minus and plus infinity, truncate toward zero and away-from-zero the other way.',
    workedExample:
      'Round −2.675 to 2 places. The neighbours are −2.68 and −2.67 and the value is an exact tie. Half up and half even give −2.68 (the even last digit is 8), half down gives −2.67, floor gives −2.68, ceiling and truncate give −2.67 and away from zero gives −2.68.',
    faq: [
      {
        question: 'Why does a calculator show 2.67 for 2.675?',
        answer: 'Many programs hold 2.675 as a binary float slightly below the tie. This page keeps the exact decimal.',
      },
      {
        question: 'Which mode is standard?',
        answer: 'Half up is taught in school, half even is the IEEE default and avoids a drift when many rounded values are added.',
      },
      { question: 'Does it round to significant figures?', answer: 'No. It rounds to a fixed number of decimals.' },
    ],
    introOutputs: ['hev'],
    scenarios: [
      sc('2.5 to 0 places', { value: 2.5, dp: 0 }),
      sc('1234.5678 to 1 place', { value: 1234.5678, dp: 1 }),
      sc('0.125 to 2 places', { value: 0.125, dp: 2 }),
      sc('−0.0004 to 3 places', { value: -0.0004, dp: 3 }),
      sc('−7.35 to 1 place', { value: -7.35, dp: 1 }),
    ],
    relatedSlugs: ['significant-figures-calculator', 'decimal-to-fraction-calculator', 'logarithm-laws-calculator'],
    checks: [
      { inputs: {}, expect: { hup: '-2.68', hev: '-2.68', hdn: '-2.67', flo: '-2.68', cei: '-2.67', tru: '-2.67', awa: '-2.68' } },
      { inputs: { value: 2.5, dp: 0 }, expect: { hup: '3', hev: '2', hdn: '2', flo: '2', cei: '3', tru: '2', awa: '3' } },
      {
        inputs: { value: 1234.5678, dp: 1 },
        expect: { hup: '1,234.6', hev: '1,234.6', hdn: '1,234.6', flo: '1,234.5', cei: '1,234.6', tru: '1,234.5', awa: '1,234.6' },
      },
      { inputs: { value: 0.125, dp: 2 }, expect: { hup: '0.13', hev: '0.12', hdn: '0.12', flo: '0.12', cei: '0.13', tru: '0.12', awa: '0.13' } },
      { inputs: { value: -0.0004, dp: 3 }, expect: { hup: '0.000', hev: '0.000', hdn: '0.000', flo: '-0.001', cei: '0.000', tru: '0.000', awa: '-0.001' } },
      { inputs: { value: 7, dp: 4 }, expect: { hup: '7.0000', hev: '7.0000', hdn: '7.0000', flo: '7.0000', cei: '7.0000', tru: '7.0000', awa: '7.0000' } },
    ],
  },
  {
    slug: 'binomial-expansion-term-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Algebra',
    title: 'Binomial Expansion Term Calculator: (ax + b)^n',
    h1: 'Binomial Expansion Term Calculator',
    metaDescription:
      'Find the coefficient of any x^k term in (ax + b)^n, the whole expansion for small n and the sum of all coefficients, with exact integers.',
    about:
      'Raising a two-part expression to a whole power produces a list of terms, and this page picks out the one you ask for. For (ax + b)^n the x^k term carries C(n, k) × a^k × b^(n−k), where C counts the ways to choose k of the n brackets. Supply whole numbers a and b, the power n and the exponent k you want. You get that coefficient, how the term is written, the total of all coefficients, which equals (a + b)^n, and for powers up to eight the entire expansion. Large products stay exact because they use big integers.',
    inputs: [
      whole('a', 'Coefficient a of x', 2, -20, 20),
      whole('b', 'Constant b', -3, -20, 20),
      whole('n', 'Power n', 5, 0, 30),
      whole('k', 'Term x^k, k =', 2, 0, 30),
    ],
    outputs: [out('coef', 'Coefficient of x^k', true), out('term', 'The term'), out('sumc', 'Sum of all coefficients'), out('expansion', 'Full expansion')],
    calculate: (i) => {
      const a = big(i.a);
      const b = big(i.b);
      const n = big(i.n);
      const k = big(i.k);
      const keys = ['coef', 'term', 'sumc', 'expansion'];
      if (k > n) return say(keys, 'k cannot exceed n');
      const comb = (nn: bigint, kk: bigint): bigint => {
        let c = 1n;
        for (let j = 0n; j < kk; j += 1n) c = (c * (nn - j)) / (j + 1n);
        return c;
      };
      const coefAt = (p: bigint): bigint => comb(n, p) * a ** p * b ** (n - p);
      const termText = (c: bigint, p: bigint): { neg: boolean; body: string } => {
        const ac = c < 0n ? -c : c;
        const body = (ac === 1n && p > 0n ? '' : groupBig(ac)) + (p === 0n ? '' : p === 1n ? 'x' : `x^${p}`);
        return { neg: c < 0n, body };
      };
      const c = coefAt(k);
      const t = termText(c, k);
      let expansion = 'Too long to list (n above 8)';
      if (n <= 8n) {
        let s = '';
        for (let p = n; p >= 0n; p -= 1n) {
          const cp = coefAt(p);
          if (cp === 0n) continue;
          const tt = termText(cp, p);
          s += s === '' ? `${tt.neg ? '-' : ''}${tt.body}` : `${tt.neg ? ' - ' : ' + '}${tt.body}`;
        }
        expansion = s === '' ? '0' : s;
      }
      return { coef: groupBig(c), term: c === 0n ? '0' : `${t.neg ? '-' : ''}${t.body}`, sumc: groupBig((a + b) ** n), expansion };
    },
    formulaDescription:
      '(ax + b)ⁿ = Σ C(n, k) aᵏ bⁿ⁻ᵏ xᵏ for k from 0 to n, with C(n, k) = n! ÷ (k!(n − k)!). Setting x = 1 shows the coefficients add to (a + b)ⁿ.',
    workedExample:
      'In (2x − 3)⁵ the x² term has C(5, 2) = 10, a² = 4 and b³ = −27, so the coefficient is 10 × 4 × (−27) = −1,080. The full expansion is 32x^5 − 240x^4 + 720x^3 − 1,080x^2 + 810x − 243 and the coefficients add to (2 − 3)⁵ = −1.',
    faq: [
      { question: 'How do I get the x⁰ term?', answer: 'Set k = 0. The coefficient is then bⁿ.' },
      { question: 'Why can the sum of coefficients be negative?', answer: 'It equals (a + b)ⁿ, which is negative when a + b is negative and n is odd.' },
      { question: 'What if a or b is zero?', answer: 'Terms that carry a zero factor vanish, and the expansion shrinks to a single term.' },
    ],
    introOutputs: ['coef'],
    scenarios: [
      sc('a 1, b 1, n 10, k 5', { a: 1, b: 1, n: 10, k: 5 }),
      sc('a 3, b 2, n 4, k 0', { a: 3, b: 2, n: 4, k: 0 }),
      sc('a −1, b 5, n 7, k 7', { a: -1, b: 5, n: 7, k: 7 }),
      sc('a 5, b −2, n 20, k 13', { a: 5, b: -2, n: 20, k: 13 }),
      sc('a 4, b 7, n 8, k 3', { a: 4, b: 7, n: 8, k: 3 }),
    ],
    relatedSlugs: ['pascals-triangle-row-calculator', 'series-convergence-calculator', 'polynomial-long-division-calculator'],
    checks: [
      { inputs: {}, expect: { coef: '-1,080', term: '-1,080x^2', sumc: '-1', expansion: '32x^5 - 240x^4 + 720x^3 - 1,080x^2 + 810x - 243' } },
      { inputs: { a: 1, b: 1, n: 10, k: 5 }, expect: { coef: '252', term: '252x^5', sumc: '1,024', expansion: 'Too long to list (n above 8)' } },
      { inputs: { a: 3, b: 2, n: 4, k: 0 }, expect: { coef: '16', term: '16', sumc: '625', expansion: '81x^4 + 216x^3 + 216x^2 + 96x + 16' } },
      {
        inputs: { a: -1, b: 5, n: 7, k: 7 },
        expect: { coef: '-1', term: '-x^7', sumc: '16,384', expansion: '-x^7 + 35x^6 - 525x^5 + 4,375x^4 - 21,875x^3 + 65,625x^2 - 109,375x + 78,125' },
      },
      {
        inputs: { a: 5, b: -2, n: 20, k: 13 },
        expect: { coef: '-12,112,500,000,000,000', term: '-12,112,500,000,000,000x^13', sumc: '3,486,784,401', expansion: 'Too long to list (n above 8)' },
      },
      {
        inputs: { a: 1, b: 1, n: 3, k: 4 },
        expect: { coef: 'k cannot exceed n', term: 'k cannot exceed n', sumc: 'k cannot exceed n', expansion: 'k cannot exceed n' },
      },
      { inputs: { a: 0, b: 4, n: 3, k: 2 }, expect: { coef: '0', term: '0', sumc: '64', expansion: '64' } },
    ],
  },
  {
    slug: 'rational-sequence-limit-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Calculus',
    title: 'Limit of a Rational Sequence as n Grows: Quadratic over Quadratic',
    h1: 'Rational Sequence Limit Calculator',
    metaDescription:
      'Find the limit as n tends to infinity of a quadratic polynomial over a quadratic polynomial by comparing leading terms, and check a large term.',
    about:
      'For a sequence given by one polynomial in n over another, only the highest powers matter once n is large. If the denominator has the higher degree the terms shrink to zero. If the degrees are equal the limit is the ratio of the leading coefficients. If the numerator has the higher degree the terms run off to plus or minus infinity. Enter up to three coefficients for each polynomial, using zero for missing powers. The page states the limit, the reason and the actual term at n equal to one million.',
    inputs: [
      num('n2', 'Numerator: n² coefficient', 4, -1000, 1000),
      num('n1', 'Numerator: n coefficient', -3, -1000, 1000),
      num('n0', 'Numerator: constant', 7, -1000, 1000),
      num('d2', 'Denominator: n² coefficient', 9, -1000, 1000),
      num('d1', 'Denominator: n coefficient', 2, -1000, 1000),
      num('d0', 'Denominator: constant', -1, -1000, 1000),
    ],
    outputs: [out('limit', 'Limit as n grows', true), out('why', 'Reason'), out('big', 'Term at n = 1,000,000')],
    calculate: (i) => {
      const n = [toD(i.n2), toD(i.n1), toD(i.n0)];
      const d = [toD(i.d2), toD(i.d1), toD(i.d0)];
      const lead = (c: Dec[]): { deg: number; v: Dec } => {
        const idx = c.findIndex((v) => !v.isZero());
        return idx < 0 ? { deg: -1, v: ZERO } : { deg: 2 - idx, v: c[idx] };
      };
      const ln = lead(n);
      const ld = lead(d);
      if (ld.deg < 0) return say(['limit', 'why', 'big'], 'The denominator is zero');
      const N = D(1000000);
      const num_ = n[0].mul(N).mul(N).plus(n[1].mul(N)).plus(n[2]);
      const den = d[0].mul(N).mul(N).plus(d[1].mul(N)).plus(d[2]);
      const bigTerm = den.isZero() ? 'undefined' : fmtFixed(num_.div(den), 6);
      if (ln.deg < ld.deg) return { limit: '0', why: 'Denominator degree is higher', big: bigTerm };
      if (ln.deg === ld.deg) return { limit: fmtNumber(ln.v.div(ld.v), 6), why: 'Degrees match: ratio of leading coefficients', big: bigTerm };
      return { limit: ln.v.div(ld.v).isNeg() ? 'Diverges to -∞' : 'Diverges to +∞', why: 'Numerator degree is higher', big: bigTerm };
    },
    formulaDescription:
      'Let the leading terms be p·nᵐ over q·nʲ. If m < j the limit is 0; if m = j it is p ÷ q; if m > j the sequence diverges to +∞ when p ÷ q is positive and to −∞ when it is negative.',
    workedExample:
      'For (4n² − 3n + 7) ÷ (9n² + 2n − 1) both degrees are 2, so the limit is 4 ÷ 9 = 0.444444. At n = 1,000,000 the term is also 0.444444 to six places, so the sequence has already settled.',
    faq: [
      {
        question: 'Does this work for functions as x grows?',
        answer: 'Yes. The same comparison of leading terms gives the limit at infinity of a rational function.',
      },
      {
        question: 'What if the denominator is zero at one n?',
        answer: 'The tested term at one million is reported as undefined in that rare case. The limit is unaffected.',
      },
      { question: 'Why does the constant not matter?', answer: 'For large n it is dwarfed by the higher powers, so only the leading terms decide the limit.' },
    ],
    introOutputs: ['limit'],
    scenarios: [
      sc('(5n + 3)/(2n² + 1)', { n2: 0, n1: 5, n0: 3, d2: 2, d1: 0, d0: 1 }),
      sc('(3n² + n)/(2n + 9)', { n2: 3, n1: 1, n0: 0, d2: 0, d1: 2, d0: 9 }),
      sc('(−6n² + 1)/(4n + 3)', { n2: -6, n1: 0, n0: 1, d2: 0, d1: 4, d0: 3 }),
      sc('8/n²', { n2: 0, n1: 0, n0: 8, d2: 1, d1: 0, d0: 0 }),
      sc('n²/(5 − n²)', { n2: 1, n1: 0, n0: 0, d2: -1, d1: 0, d0: 5 }),
    ],
    relatedSlugs: ['series-convergence-calculator', 'polynomial-long-division-calculator', 'polynomial-derivative-integral-calculator'],
    checks: [
      { inputs: {}, expect: { limit: '0.444444', big: '0.444444', why: 'Degrees match: ratio of leading coefficients' } },
      { inputs: { n2: 0, n1: 5, n0: 3, d2: 2, d1: 0, d0: 1 }, expect: { limit: '0', big: '0.000003', why: 'Denominator degree is higher' } },
      { inputs: { n2: 3, n1: 1, n0: 0, d2: 0, d1: 2, d0: 9 }, expect: { limit: 'Diverges to +∞', big: '1,499,993.750028', why: 'Numerator degree is higher' } },
      {
        inputs: { n2: -6, n1: 0, n0: 1, d2: 0, d1: 4, d0: 3 },
        expect: { limit: 'Diverges to -∞', big: '-1,499,998.875001', why: 'Numerator degree is higher' },
      },
      {
        inputs: { n2: 2, n1: 2, n0: 2, d2: 0, d1: 0, d0: 0 },
        expect: { limit: 'The denominator is zero', big: 'The denominator is zero', why: 'The denominator is zero' },
      },
      { inputs: { n2: 0, n1: 0, n0: 8, d2: 1, d1: 0, d0: 0 }, expect: { limit: '0', big: '0.000000', why: 'Denominator degree is higher' } },
      { inputs: { n2: 1, n1: 0, n0: 0, d2: -1, d1: 0, d0: 5 }, expect: { limit: '-1', big: '-1.000000', why: 'Degrees match: ratio of leading coefficients' } },
    ],
  },

  // ================================================================ school scoring
  {
    slug: 'percentage-to-letter-grade-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Education',
    title: 'Percentage to Letter Grade Calculator: A+ to F Scale',
    h1: 'Percentage to Letter Grade Calculator',
    metaDescription:
      'Turn points earned out of points possible into a percentage, a letter from A+ to F, the 4.0 value and the points needed for the next letter.',
    about:
      'Schools publish a table that maps a percentage to a letter, and the table differs between institutions. This page uses one stated scale: A+ from 97, A from 93, A− from 90, B+ from 87, B from 83, B− from 80, C+ from 77, C from 73, C− from 70, D+ from 67, D from 63, D− from 60 and F below 60, with the usual 4.0 values attached. Enter the points you earned and the points possible and read the letter and how far the next band is. Check your own syllabus for its cutoffs.',
    inputs: [num('earned', 'Points earned', 172, 0, 2000000), num('possible', 'Points possible', 200, 0.01, 1000000)],
    outputs: [
      out('letter', 'Letter grade', true),
      out('pct', 'Percentage'),
      out('gpa', 'Value on the 4.0 scale'),
      out('next', 'Next band up'),
      out('need', 'Extra points for the next band'),
    ],
    calculate: (i) => {
      const e = toD(i.earned);
      const p = toD(i.possible);
      const pct = e.div(p).mul(100);
      const bands: [number, string, string][] = [
        [97, 'A+', '4.0'],
        [93, 'A', '4.0'],
        [90, 'A-', '3.7'],
        [87, 'B+', '3.3'],
        [83, 'B', '3.0'],
        [80, 'B-', '2.7'],
        [77, 'C+', '2.3'],
        [73, 'C', '2.0'],
        [70, 'C-', '1.7'],
        [67, 'D+', '1.3'],
        [63, 'D', '1.0'],
        [60, 'D-', '0.7'],
        [0, 'F', '0.0'],
      ];
      const idx = Math.max(
        0,
        bands.findIndex(([c]) => pct.gte(c)),
      );
      const [, letter, gpa] = bands[idx];
      const higher = idx > 0 ? bands[idx - 1] : undefined;
      return {
        letter,
        pct: `${fmtFixed(pct, 2)}%`,
        gpa,
        next: higher ? higher[1] : 'Already at the top band',
        need: higher ? fmtFixed(D.max(ZERO, D(higher[0]).mul(p).div(100).minus(e)), 2) : '0',
      };
    },
    formulaDescription:
      'Percentage = earned ÷ possible × 100. The letter is the first band on the stated scale whose cutoff the percentage reaches. Extra points = next cutoff × possible ÷ 100 − earned.',
    workedExample:
      '172 out of 200 is 86.00%. That reaches the B band, which starts at 83 and is worth 3.0, and falls short of B+ at 87. Reaching 87% of 200 takes 174 points, so 2.00 more are needed.',
    faq: [
      {
        question: 'Are the cutoffs universal?',
        answer: 'No. Many schools drop the plus and minus bands or move the lines, so use this as an illustration of your own table.',
      },
      { question: 'Is a percentage above 100 allowed?', answer: 'Yes, extra credit can push the points earned above the points possible.' },
      {
        question: 'Is the comparison done before rounding?',
        answer: 'Yes. A percentage of 86.996 shows as 87.00% but is still treated as below an 87 cutoff.',
      },
    ],
    introOutputs: ['letter'],
    scenarios: [
      sc('198 of 200', { earned: 198, possible: 200 }),
      sc('59 of 100', { earned: 59, possible: 100 }),
      sc('45 of 60', { earned: 45, possible: 60 }),
      sc('93 of 100', { earned: 93, possible: 100 }),
      sc('318 of 425', { earned: 318, possible: 425 }),
    ],
    relatedSlugs: ['gpa-calculator', 'final-grade-calculator', 'gpa-scale-converter-calculator'],
    checks: [
      { inputs: {}, expect: { pct: '86.00%', letter: 'B', gpa: '3.0', next: 'B+', need: '2.00' } },
      { inputs: { earned: 198, possible: 200 }, expect: { pct: '99.00%', letter: 'A+', gpa: '4.0', next: 'Already at the top band', need: '0' } },
      { inputs: { earned: 59, possible: 100 }, expect: { pct: '59.00%', letter: 'F', gpa: '0.0', next: 'D-', need: '1.00' } },
      { inputs: { earned: 45, possible: 60 }, expect: { pct: '75.00%', letter: 'C', gpa: '2.0', next: 'C+', need: '1.20' } },
      { inputs: { earned: 93, possible: 100 }, expect: { pct: '93.00%', letter: 'A', gpa: '4.0', next: 'A+', need: '4.00' } },
      { inputs: { earned: 105, possible: 100 }, expect: { pct: '105.00%', letter: 'A+', gpa: '4.0', next: 'Already at the top band', need: '0' } },
    ],
  },
  {
    slug: 'class-rank-percentile-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Education',
    title: 'Class Rank Percentile Calculator: Top Percent and Decile',
    h1: 'Class Rank Percentile Calculator',
    metaDescription: 'Turn a class rank and class size into the top percent, the percentile of classmates ranked below you and the decile.',
    about:
      'A rank like 14 out of 212 means little until it is placed on a common scale. Two views are in use. The top percent divides your rank by the class size, so 1 out of 100 is the top 1 percent. The percentile counts the share of the class ranked below you, rank subtracted from the size and divided by the size. Enter the two numbers. The page returns both, the count of students ahead and the decile, from 1 for the top tenth to 10 for the bottom tenth.',
    inputs: [whole('rank', 'Your rank', 14, 1, 100000), whole('size', 'Class size', 212, 1, 100000)],
    outputs: [
      out('top', 'Top percent', true),
      out('pct', 'Percentile (share ranked below)'),
      out('ahead', 'Students ranked above you'),
      out('decile', 'Decile'),
    ],
    calculate: (i) => {
      const r = toD(i.rank);
      const n = toD(i.size);
      if (r.gt(n)) return say(['top', 'pct', 'ahead', 'decile'], 'Rank cannot exceed the class size');
      return {
        top: `${fmtFixed(r.div(n).mul(100), 2)}%`,
        pct: fmtFixed(n.minus(r).div(n).mul(100), 2),
        ahead: fmtFixed(r.minus(1), 0),
        decile: r.mul(10).div(n).ceil().toFixed(0),
      };
    },
    formulaDescription:
      'Top percent = rank ÷ size × 100. Percentile = (size − rank) ÷ size × 100. Students above = rank − 1. Decile = rank × 10 ÷ size, rounded up.',
    workedExample:
      'Rank 14 in a class of 212 gives 14 ÷ 212 = 6.60% for the top percent. Then (212 − 14) ÷ 212 = 93.40 for the percentile, with 13 students ahead, and 14 × 10 ÷ 212 = 0.66 rounds up to decile 1.',
    faq: [
      {
        question: 'What happens with ties?',
        answer: 'Schools handle tied ranks differently. Use the rank the school reports and the page treats it as one position.',
      },
      { question: 'Why can the percentile reach zero?', answer: 'The last student has nobody ranked below, so the share is 0.' },
      { question: 'Is this the same as a test percentile?', answer: 'It uses the same idea but describes position in one class, not a national sample.' },
    ],
    introOutputs: ['pct'],
    scenarios: [
      sc('1 of 30', { rank: 1, size: 30 }),
      sc('30 of 30', { rank: 30, size: 30 }),
      sc('51 of 403', { rank: 51, size: 403 }),
      sc('7 of 18', { rank: 7, size: 18 }),
      sc('160 of 1250', { rank: 160, size: 1250 }),
    ],
    relatedSlugs: ['percentile-calculator', 'z-score-to-percentile-calculator', 'standard-score-converter-calculator'],
    checks: [
      { inputs: {}, expect: { top: '6.60%', pct: '93.40', ahead: '13', decile: '1' } },
      { inputs: { rank: 1, size: 30 }, expect: { top: '3.33%', pct: '96.67', ahead: '0', decile: '1' } },
      { inputs: { rank: 30, size: 30 }, expect: { top: '100.00%', pct: '0.00', ahead: '29', decile: '10' } },
      { inputs: { rank: 51, size: 403 }, expect: { top: '12.66%', pct: '87.34', ahead: '50', decile: '2' } },
      {
        inputs: { rank: 5, size: 4 },
        expect: {
          top: 'Rank cannot exceed the class size',
          pct: 'Rank cannot exceed the class size',
          ahead: 'Rank cannot exceed the class size',
          decile: 'Rank cannot exceed the class size',
        },
      },
    ],
  },
  {
    slug: 'grade-curve-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Education',
    title: 'Grade Curve Calculator: Flat Bonus, Scale to Top, Shift Mean, Square Root',
    h1: 'Grade Curve Calculator',
    metaDescription:
      'Compare four common ways of curving a test score: add points, scale the top score to 100, shift the class mean, or take a square-root curve.',
    about:
      'Curving moves scores up by a rule the teacher announces, and the rules treat students differently. Adding a fixed bonus lifts everyone equally. Scaling by the best score multiplies, so high scores gain little and low ones more in points. Shifting the mean moves the whole class by the gap between the target and the actual average. A square-root curve, ten times the root of the score, helps low scores most. Give the raw score out of 100 with the class figures and all four curved scores appear, capped at 100.',
    inputs: [
      num('score', 'Raw score (out of 100)', 61, 0, 100),
      num('top', 'Highest score in the class', 88, 0.01, 100),
      num('mean', 'Class average', 54, 0, 100),
      num('target', 'Target average', 70, 0, 100),
      num('bonus', 'Flat bonus points', 5, 0, 100),
    ],
    outputs: [
      out('flat', 'Score with the flat bonus', true),
      out('scaled', 'Scaled so the top score is 100'),
      out('shift', 'Shifted to the target average'),
      out('root', 'Square-root curve'),
    ],
    calculate: (i) => {
      const s = toD(i.score);
      const cap = (v: Dec): Dec => D.max(ZERO, D.min(D(100), v));
      return {
        flat: fmtFixed(cap(s.plus(toD(i.bonus))), 2),
        scaled: fmtFixed(cap(s.div(toD(i.top)).mul(100)), 2),
        shift: fmtFixed(cap(s.plus(toD(i.target)).minus(toD(i.mean))), 2),
        root: fmtFixed(cap(s.sqrt().mul(10)), 2),
      };
    },
    formulaDescription:
      'Flat: score + bonus. Scaled: score ÷ top score × 100. Shift: score + (target average − class average). Square root: 10 × √score. Every result is limited to the range 0 to 100.',
    workedExample:
      'A raw 61 with a top of 88, a class average of 54, a target of 70 and a 5 point bonus gives 66.00 flat, 61 ÷ 88 × 100 = 69.32 scaled, 61 + 16 = 77.00 shifted and 10 × √61 = 78.10 on the root curve.',
    faq: [
      {
        question: 'Which curve is fairest?',
        answer: 'It depends on the aim. A flat bonus preserves gaps, scaling preserves ratios and the root curve compresses the lower end.',
      },
      {
        question: 'Why are scores capped at 100?',
        answer: 'Most grade books stop at 100, so the page does the same. Remove the cap in your own sheet if extra credit is allowed.',
      },
      {
        question: 'Can a curve lower a score?',
        answer: 'The shift method can, if the class average is above the target. Scaling and the root curve never lower a score.',
      },
    ],
    introOutputs: ['root'],
    scenarios: [
      sc('98 with top 99', { score: 98, top: 99, mean: 80, target: 85, bonus: 10 }),
      sc('0 with top 60', { score: 0, top: 60, mean: 40, target: 75, bonus: 3 }),
      sc('36 with top 72', { score: 36, top: 72, mean: 50, target: 50, bonus: 0 }),
      sc('20 with top 50', { score: 20, top: 50, mean: 70, target: 60, bonus: 2.5 }),
      sc('47 with top 69', { score: 47, top: 69, mean: 52, target: 68, bonus: 4 }),
    ],
    relatedSlugs: ['percentage-to-letter-grade-calculator', 'final-grade-calculator', 'standard-score-converter-calculator'],
    checks: [
      { inputs: {}, expect: { flat: '66.00', scaled: '69.32', shift: '77.00', root: '78.10' } },
      { inputs: { score: 98, top: 99, mean: 80, target: 85, bonus: 10 }, expect: { flat: '100.00', scaled: '98.99', shift: '100.00', root: '98.99' } },
      { inputs: { score: 0, top: 60, mean: 40, target: 75, bonus: 3 }, expect: { flat: '3.00', scaled: '0.00', shift: '35.00', root: '0.00' } },
      { inputs: { score: 36, top: 72, mean: 50, target: 50, bonus: 0 }, expect: { flat: '36.00', scaled: '50.00', shift: '36.00', root: '60.00' } },
      { inputs: { score: 20, top: 50, mean: 70, target: 60, bonus: 2.5 }, expect: { flat: '22.50', scaled: '40.00', shift: '10.00', root: '44.72' } },
    ],
  },
  {
    slug: 'standard-score-converter-calculator',
    category: 'statistics',
    tier: 3,
    subCluster: 'Standard scores',
    title: 'Standard Score Converter: z, T-Score, Stanine, IQ-Scale, SAT-Scale and NCE',
    h1: 'Standard Score Converter',
    metaDescription:
      'Convert a raw score with a known mean and standard deviation to a z-score, T-score, stanine, mean-100 scale score, 500-100 scale score and NCE.',
    about:
      'Different tests report the same standing on different rulers. A standard score first measures a result in deviations from the group average, then relabels that distance on a ruler with a chosen centre and spread. The T ruler is centred at 50 with spread 10, the deviation-IQ ruler at 100 with 15, the admission-test ruler at 500 with 100 and the normal curve equivalent at 50 with 21.06. A stanine collapses the result to a whole band from 1 to 9. Supply the raw result, the group average and its spread.',
    inputs: [
      num('raw', 'Raw score', 118, -1000000, 1000000),
      num('mean', 'Mean of the group', 100, -1000000, 1000000),
      num('sd', 'Standard deviation', 15, 0.0001, 1000000),
    ],
    outputs: [
      out('z', 'z-score', true),
      out('t', 'T-score (mean 50, SD 10)'),
      out('iq', 'Scale with mean 100, SD 15'),
      out('sat', 'Scale with mean 500, SD 100'),
      out('nce', 'Normal curve equivalent'),
      out('stanine', 'Stanine'),
    ],
    calculate: (i) => {
      const z = toD(i.raw).minus(toD(i.mean)).div(toD(i.sd));
      const stn = D.max(ONE, D.min(D(9), z.mul(2).plus('5.5').floor()));
      return {
        z: fmtFixed(z, 3),
        t: fmtFixed(z.mul(10).plus(50), 1),
        iq: fmtFixed(z.mul(15).plus(100), 1),
        sat: fmtFixed(z.mul(100).plus(500), 0),
        nce: fmtFixed(z.mul('21.06').plus(50), 1),
        stanine: stn.toFixed(0),
      };
    },
    formulaDescription:
      'z = (raw − mean) ÷ SD. T = 50 + 10z. Mean-100 scale = 100 + 15z. Mean-500 scale = 500 + 100z. NCE = 50 + 21.06z. Stanine = 2z + 5, rounded half up and limited to 1 through 9.',
    workedExample:
      'A raw 118 with mean 100 and deviation 15 gives z = 1.2. The T-score is 62.0, the mean-100 scale gives 118.0, the mean-500 scale gives 620, the NCE is 75.3 and the stanine is floor(2 × 1.2 + 5.5) = 7.',
    faq: [
      {
        question: 'Does this assume a normal distribution?',
        answer: 'The arithmetic does not, but the scales were designed for roughly bell-shaped scores and stanines assume it.',
      },
      { question: 'Why is the stanine capped?', answer: 'By definition it runs from 1 to 9, so extreme z-scores collapse to the end bands.' },
      { question: 'Can I get the percentile?', answer: 'Not here. Convert the z-score with the z-score to percentile page.' },
    ],
    introOutputs: ['t'],
    scenarios: [
      sc('65 with mean 80, SD 12', { raw: 65, mean: 80, sd: 12 }),
      sc('500 with mean 500, SD 100', { raw: 500, mean: 500, sd: 100 }),
      sc('42 with mean 30, SD 4.5', { raw: 42, mean: 30, sd: 4.5 }),
      sc('14 with mean 21.5, SD 3.2', { raw: 14, mean: 21.5, sd: 3.2 }),
      sc('83 with mean 71, SD 8.4', { raw: 83, mean: 71, sd: 8.4 }),
    ],
    relatedSlugs: ['z-score-to-percentile-calculator', 'percentile-calculator', 'grade-curve-calculator'],
    checks: [
      { inputs: {}, expect: { z: '1.200', t: '62.0', iq: '118.0', sat: '620', nce: '75.3', stanine: '7' } },
      { inputs: { raw: 65, mean: 80, sd: 12 }, expect: { z: '-1.250', t: '37.5', iq: '81.3', sat: '375', nce: '23.7', stanine: '3' } },
      { inputs: { raw: 500, mean: 500, sd: 100 }, expect: { z: '0.000', t: '50.0', iq: '100.0', sat: '500', nce: '50.0', stanine: '5' } },
      { inputs: { raw: 42, mean: 30, sd: 4.5 }, expect: { z: '2.667', t: '76.7', iq: '140.0', sat: '767', nce: '106.2', stanine: '9' } },
      { inputs: { raw: 14, mean: 21.5, sd: 3.2 }, expect: { z: '-2.344', t: '26.6', iq: '64.8', sat: '266', nce: '0.6', stanine: '1' } },
      { inputs: { raw: 60, mean: 70, sd: 10 }, expect: { z: '-1.000', t: '40.0', iq: '85.0', sat: '400', nce: '28.9', stanine: '3' } },
    ],
  },
  {
    slug: 'gpa-scale-converter-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Education',
    title: 'GPA Scale Converter: 4.0, 5.0, 10-Point and Percentage',
    h1: 'GPA Scale Converter',
    metaDescription: 'Rescale a grade average between the 4.0, 5.0, 10-point and 100-point scales by simple proportion.',
    about:
      'Grade averages come on scales of four, five, ten and one hundred, and a quick comparison scales the figure by the ratio of the tops of the two scales. Choose the scale you have, enter the value and the other three follow in proportion. This is a plain proportional rescale and not an official transcript conversion. Admissions offices and credential evaluators use their own tables, and the real relation between a percentage and a four-point value is not a straight line, so treat the numbers as a first estimate.',
    inputs: [
      num('value', 'Grade average', 3.4, 0, 100),
      sel('scale', 'Scale it is on', '4', [
        ['4', '4.0 scale'],
        ['5', '5.0 scale'],
        ['10', '10-point scale'],
        ['100', 'Percentage (100)'],
      ]),
    ],
    outputs: [out('s4', 'On the 4.0 scale', true), out('s5', 'On the 5.0 scale'), out('s10', 'On the 10-point scale'), out('s100', 'As a percentage')],
    calculate: (i) => {
      const v = toD(i.value);
      const mx = toD(i.scale);
      if (v.gt(mx)) return say(['s4', 's5', 's10', 's100'], 'Value is above the top of the chosen scale');
      const f = v.div(mx);
      return { s4: fmtFixed(f.mul(4), 2), s5: fmtFixed(f.mul(5), 2), s10: fmtFixed(f.mul(10), 2), s100: fmtFixed(f.mul(100), 1) };
    },
    formulaDescription: 'Fraction = value ÷ top of its scale. Each result = fraction × top of the target scale.',
    workedExample: 'A 3.4 on the 4.0 scale is 3.4 ÷ 4 = 0.85 of the maximum. That is 4.25 on a 5.0 scale, 8.50 on a 10-point scale and 85.0 percent.',
    faq: [
      {
        question: 'Is this how universities convert grades?',
        answer: 'No. Institutions use their own published tables, which are not proportional. Use this only for a rough sense of scale.',
      },
      {
        question: 'Why is a value above the scale rejected?',
        answer: 'A figure above the top of the chosen scale has no meaning on it, so the page reports an error instead.',
      },
      { question: 'What is a 5.0 scale?', answer: 'Some schools weight honours courses up to 5.0. The proportion here ignores weighting and simply rescales.' },
    ],
    introOutputs: ['s10'],
    scenarios: [
      sc('8.2 of 10', { value: 8.2, scale: '10' }),
      sc('87 percent', { value: 87, scale: '100' }),
      sc('4.6 of 5', { value: 4.6, scale: '5' }),
      sc('2.75 of 4', { value: 2.75, scale: '4' }),
      sc('6.35 of 10', { value: 6.35, scale: '10' }),
    ],
    relatedSlugs: ['gpa-calculator', 'percentage-to-letter-grade-calculator', 'final-grade-calculator'],
    checks: [
      { inputs: {}, expect: { s4: '3.40', s5: '4.25', s10: '8.50', s100: '85.0' } },
      { inputs: { value: 8.2, scale: '10' }, expect: { s4: '3.28', s5: '4.10', s10: '8.20', s100: '82.0' } },
      { inputs: { value: 87, scale: '100' }, expect: { s4: '3.48', s5: '4.35', s10: '8.70', s100: '87.0' } },
      { inputs: { value: 4.6, scale: '5' }, expect: { s4: '3.68', s5: '4.60', s10: '9.20', s100: '92.0' } },
      {
        inputs: { value: 4.2, scale: '4' },
        expect: {
          s4: 'Value is above the top of the chosen scale',
          s5: 'Value is above the top of the chosen scale',
          s10: 'Value is above the top of the chosen scale',
          s100: 'Value is above the top of the chosen scale',
        },
      },
      { inputs: { value: 0, scale: '10' }, expect: { s4: '0.00', s5: '0.00', s10: '0.00', s100: '0.0' } },
    ],
  },
  {
    slug: 'points-based-grade-total-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Education',
    title: 'Points-Based Grade Total: Six Scores with Lowest Dropped',
    h1: 'Points-Based Grade Total Calculator',
    metaDescription: 'Total six equal-weight assignment scores out of the same maximum, drop the lowest one or two, and see the points and the percentage.',
    about:
      'Some courses count raw points rather than weighted categories, and many let you drop the weakest scores. Enter six scores that share the same maximum and choose whether to drop none, the lowest one or the lowest two. The page adds the scores that remain, divides by the points those assignments could have earned and gives the percentage. It also reports how many points the dropped scores held. Scores that are tied for lowest are interchangeable, so the total does not depend on which one is removed, and every score keeps the same weight in the total.',
    inputs: [
      num('s1', 'Score 1', 18, 0, 1000000),
      num('s2', 'Score 2', 15, 0, 1000000),
      num('s3', 'Score 3', 20, 0, 1000000),
      num('s4', 'Score 4', 9, 0, 1000000),
      num('s5', 'Score 5', 17, 0, 1000000),
      num('s6', 'Score 6', 14, 0, 1000000),
      num('max', 'Maximum for each score', 20, 0.01, 1000000),
      sel('drop', 'Lowest scores dropped', '1', [
        ['0', 'None'],
        ['1', 'Lowest one'],
        ['2', 'Lowest two'],
      ]),
    ],
    outputs: [out('pct', 'Percentage', true), out('total', 'Points counted'), out('possible', 'Points possible'), out('dropped', 'Points in dropped scores')],
    calculate: (i) => {
      const scores = [i.s1, i.s2, i.s3, i.s4, i.s5, i.s6].map((v) => toD(v)).sort((x, y) => x.cmp(y));
      const drop = Number(i.drop);
      const kept = scores.slice(drop);
      const total = kept.reduce((a, b) => a.plus(b), ZERO);
      const possible = toD(i.max).mul(kept.length);
      const gone = scores.slice(0, drop).reduce((a, b) => a.plus(b), ZERO);
      return { total: fmtFixed(total, 2), possible: fmtFixed(possible, 2), pct: `${fmtFixed(total.div(possible).mul(100), 2)}%`, dropped: fmtFixed(gone, 2) };
    },
    formulaDescription: 'Sort the six scores, remove the lowest d of them, then Percentage = sum of the kept scores ÷ (maximum × number kept) × 100.',
    workedExample:
      'Scores 18, 15, 20, 9, 17 and 14 out of 20, dropping the lowest, remove the 9. The remaining five add to 84 out of 100 possible, which is 84.00%. The dropped score held 9 points.',
    faq: [
      {
        question: 'What if the assignments have different maxima?',
        answer: 'This page assumes one shared maximum. For mixed maxima, total the points earned and the points possible separately.',
      },
      { question: 'Does dropping always help?', answer: 'Removing the lowest score never lowers the percentage when all scores share one maximum.' },
      { question: 'Can a score exceed the maximum?', answer: 'Yes. Extra credit is allowed and simply raises the percentage.' },
    ],
    introOutputs: ['pct'],
    scenarios: [
      sc('all kept', { s1: 18, s2: 15, s3: 20, s4: 9, s5: 17, s6: 14, max: 20, drop: '0' }),
      sc('six perfect, two dropped', { s1: 20, s2: 20, s3: 20, s4: 20, s5: 20, s6: 20, max: 20, drop: '2' }),
      sc('out of 15, two dropped', { s1: 0, s2: 0, s3: 7.5, s4: 12.25, s5: 3, s6: 9, max: 15, drop: '2' }),
      sc('out of 100, one dropped', { s1: 100, s2: 85, s3: 92, s4: 77, s5: 64, s6: 90, max: 100, drop: '1' }),
      sc('out of 40, one dropped', { s1: 31, s2: 38, s3: 27, s4: 35, s5: 22, s6: 36, max: 40, drop: '1' }),
    ],
    relatedSlugs: ['percentage-to-letter-grade-calculator', 'final-grade-calculator', 'gpa-calculator'],
    checks: [
      { inputs: {}, expect: { total: '84.00', possible: '100.00', pct: '84.00%', dropped: '9.00' } },
      { inputs: { drop: '0' }, expect: { total: '93.00', possible: '120.00', pct: '77.50%', dropped: '0.00' } },
      {
        inputs: { s1: 20, s2: 20, s3: 20, s4: 20, s5: 20, s6: 20, max: 20, drop: '2' },
        expect: { total: '80.00', possible: '80.00', pct: '100.00%', dropped: '40.00' },
      },
      {
        inputs: { s1: 0, s2: 0, s3: 7.5, s4: 12.25, s5: 3, s6: 9, max: 15, drop: '2' },
        expect: { total: '31.75', possible: '60.00', pct: '52.92%', dropped: '0.00' },
      },
      {
        inputs: { s1: 100, s2: 85, s3: 92, s4: 77, s5: 64, s6: 90, max: 100, drop: '1' },
        expect: { total: '444.00', possible: '500.00', pct: '88.80%', dropped: '64.00' },
      },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
