import { dateField, numberField, selectField } from '../lib/calc-utils';
import { D, toD, type Dec } from '../lib/decimal';
import { fmtCurrency, fmtFixed, fmtNumber } from '../lib/format';
import { defineCalculator, type Spec } from '../lib/spec';
import { varied } from '../lib/spec-helpers';
import type { CalculatorConfig, Scenario } from '../lib/types';

/**
 * Catalog batch 30: everyday arithmetic (clock and offset conversion, layover and shift spans, day of the year,
 * essay length, study and focus planning, appliance and bulb energy, seating, fuel stops, parking, flight block time,
 * speed time saved), a few practical utilities (Unix timestamp, Elo rating, battery charge time) and sports
 * arithmetic (cycling speed from cadence, swimming, negative splits, track laps, rowing, climbing gradient, tennis
 * serve points, volleyball hitting, golf net score, league points, darts, bowling). Pure arithmetic: nothing medical,
 * nutritional, financial or legal. Dates are integer day counts; calculate() never reads the clock. Tier 3.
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
const dateIn = (name: string, label: string, def: string) => ({ name, label, type: 'date' as const, default: def, validator: dateField() });
const out = (name: string, label: string, highlight = false) => ({ name, label, format: 'text' as const, ...(highlight ? { highlight: true } : {}) });
const say = (keys: string[], message: string): Record<string, string> => Object.fromEntries(keys.map((k) => [k, message]));
const sc = (label: string, inputs: Record<string, number | string>): Scenario => ({ label, inputs });

const ZERO = D(0);
const ONE = D(1);
const pad2 = (n: Dec): string => n.toFixed(0).padStart(2, '0');
const modD = (a: Dec, m: number): Dec => {
  const r = a.mod(m);
  return r.isNeg() ? r.plus(m) : r;
};
/** Clock text HH:MM for a minute count, wrapped to one day. */
const clock = (mins: Dec): string => {
  const t = modD(mins.floor(), 1440);
  return `${pad2(t.div(60).floor())}:${pad2(t.mod(60))}`;
};
/** Whole minutes as "4 h 25 min". */
const hm = (mins: Dec): string => {
  const t = mins.toDecimalPlaces(0, D.ROUND_HALF_UP);
  return `${t.div(60).floor().toFixed(0)} h ${t.mod(60).toFixed(0)} min`;
};
const dayText = (d: Dec): string =>
  d.isZero() ? 'Same day' : d.eq(1) ? 'Next day' : d.eq(-1) ? 'Previous day' : d.gt(0) ? `${d.toFixed(0)} days later` : `${d.abs().toFixed(0)} days earlier`;
/** Seconds as m:ss.d, or h:mm:ss.d from one hour. */
const clockSec = (sec: Dec, dp = 1): string => {
  const t = sec.toDecimalPlaces(dp, D.ROUND_HALF_UP);
  const totalMin = t.div(60).floor();
  const s = t.minus(totalMin.mul(60));
  const [w, f] = s.toFixed(dp).split('.');
  const tail = `${w.padStart(2, '0')}${f ? `.${f}` : ''}`;
  if (totalMin.gte(60)) return `${totalMin.div(60).floor().toFixed(0)}:${pad2(totalMin.mod(60))}:${tail}`;
  return `${totalMin.toFixed(0)}:${tail}`;
};
const signed = (x: Dec, dp: number): string => (x.isPos() && !x.isZero() ? `+${fmtFixed(x, dp)}` : fmtFixed(x, dp));
const pctOf = (a: Dec, b: Dec, dp = 2): string => (b.isZero() ? 'n/a' : `${fmtFixed(a.div(b).mul(100), dp)}%`);
const WEEKDAYS: Record<string, string> = { '0': 'Sunday', '1': 'Monday', '2': 'Tuesday', '3': 'Wednesday', '4': 'Thursday', '5': 'Friday', '6': 'Saturday' };
const CUM_DAYS: Record<string, number> = {
  '1': 0,
  '2': 31,
  '3': 59,
  '4': 90,
  '5': 120,
  '6': 151,
  '7': 181,
  '8': 212,
  '9': 243,
  '10': 273,
  '11': 304,
  '12': 334,
};

export const SPECS: Spec[] = [
  // ================================================================ everyday life
  {
    slug: 'utc-offset-time-converter-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Clock and time zones',
    title: 'UTC Offset Time Converter: Clock Time in Another Zone',
    h1: 'UTC Offset Time Converter',
    metaDescription: 'Convert a clock time between two places by their offsets from UTC, with the hour difference and whether the date moves a day.',
    about:
      'Scheduling a call across continents is easier when each place is described by its offset from UTC rather than by a city name. Type the clock time where you are, the offset of that place and the offset of the other place, using decimals for half and quarter hours such as 5.5 or 5.75. The page gives the matching clock time there, tells you if the date shifts and shows the gap in hours. Daylight saving is yours to include in the offsets.',
    inputs: [
      whole('h', 'Hour (0 to 23)', 14, 0, 23),
      whole('m', 'Minute (0 to 59)', 30, 0, 59),
      num('from', 'Offset of the starting place (hours from UTC)', -5, -12, 14),
      num('to', 'Offset of the other place (hours from UTC)', 5.5, -12, 14),
    ],
    outputs: [out('time', 'Clock time there', true), out('day', 'Date there'), out('diff', 'Difference (other place minus start)')],
    calculate: (i) => {
      const gap = toD(i.to).minus(toD(i.from)).mul(60);
      const t = toD(i.h).mul(60).plus(toD(i.m)).plus(gap);
      return { time: clock(t), day: dayText(t.div(1440).floor()), diff: `${fmtNumber(gap.div(60), 2)} h` };
    },
    formulaDescription:
      'Minutes = hour × 60 + minute + (offset there − offset here) × 60. The clock reads that value modulo 1,440, and the date moves by the whole days dropped.',
    workedExample:
      'It is 14:30 at UTC−5. At UTC+5.5 the gap is 10.5 hours, so the total is 870 + 630 = 1,500 minutes, which is 1,440 + 60: 01:00 on the next day.',
    faq: [
      {
        question: 'How do I write an offset such as UTC+5:45?',
        answer: 'Use decimals: 5.75 for 5 hours 45 minutes, and -3.5 for UTC minus 3 hours 30 minutes.',
      },
      {
        question: 'Does it handle daylight saving?',
        answer: 'Only if you enter the offset currently in force. The page does not look up rules for any region.',
      },
      {
        question: 'Why does the date change?',
        answer: 'When the result passes midnight in either direction the date there differs from yours by one day, or occasionally two.',
      },
    ],
    introOutputs: ['time'],
    scenarios: varied(
      'utc-offset-time-converter-calculator',
      7,
      [
        { name: 'h', lo: 0, hi: 23, step: 1 },
        { name: 'm', lo: 0, hi: 55, step: 5 },
        { name: 'from', lo: -10, hi: 12, step: 0.5 },
        { name: 'to', lo: -10, hi: 12, step: 0.5 },
      ],
      [],
      (v) => `${v.h}:${String(v.m).padStart(2, '0')} at ${v.from} to ${v.to}`,
    ),
    relatedSlugs: ['time-calculator', 'military-time-converter', 'flight-block-time-calculator'],
    checks: [
      { inputs: {}, expect: { time: '01:00', day: 'Next day', diff: '10.5 h' } },
      { inputs: { h: 23, m: 45, from: 0, to: 9 }, expect: { time: '08:45', day: 'Next day', diff: '9 h' } },
      { inputs: { h: 1, m: 10, from: 8, to: -7 }, expect: { time: '10:10', day: 'Previous day', diff: '-15 h' } },
      { inputs: { h: 12, m: 0, from: -12, to: 14 }, expect: { time: '14:00', day: 'Next day', diff: '26 h' } },
      { inputs: { h: 0, m: 5, from: -3.5, to: 5.75 }, expect: { time: '09:20', day: 'Same day', diff: '9.25 h' } },
    ],
  },
  {
    slug: 'layover-time-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Travel arithmetic',
    title: 'Layover Time Calculator: Gap Between Arrival and Departure',
    h1: 'Layover Time Calculator',
    metaDescription: 'Find the length of a connection from arrival and departure clock times, including overnight stops, and how much margin is left.',
    about:
      'A connection that looks generous on the ticket can shrink once you subtract the minimum you need to change terminals. Enter the clock time you land, the clock time the next leg leaves, how many days later that departure is, and the shortest transfer you would be comfortable with. The calculator returns the full wait, the same in minutes and the margin above or below your minimum. Use local clock times at the connecting airport for both.',
    inputs: [
      whole('ah', 'Arrival hour (0 to 23)', 13, 0, 23),
      whole('am', 'Arrival minute (0 to 59)', 25, 0, 59),
      whole('dh', 'Departure hour (0 to 23)', 17, 0, 23),
      whole('dm', 'Departure minute (0 to 59)', 50, 0, 59),
      whole('days', 'Departure falls this many days later', 0, 0, 3),
      whole('min', 'Shortest transfer you need (minutes)', 90, 0, 1440),
    ],
    outputs: [out('layover', 'Layover', true), out('mins', 'Layover in minutes'), out('margin', 'Margin against your minimum')],
    calculate: (i) => {
      const total = toD(i.days).mul(1440).plus(toD(i.dh).mul(60)).plus(toD(i.dm)).minus(toD(i.ah).mul(60)).minus(toD(i.am));
      if (total.isNeg()) return say(['layover', 'mins', 'margin'], 'Departure is before arrival: raise the days later');
      const spare = total.minus(toD(i.min));
      return {
        layover: hm(total),
        mins: fmtFixed(total, 0),
        margin: spare.isNeg() ? `Short by ${fmtFixed(spare.abs(), 0)} min` : `${fmtFixed(spare, 0)} min to spare`,
      };
    },
    formulaDescription:
      'Layover = days × 1,440 + departure minutes − arrival minutes, where a clock time is hour × 60 + minute. Margin = layover − the shortest transfer you need.',
    workedExample:
      'Landing at 13:25 (805 minutes) and leaving at 17:50 (1,070 minutes) is a wait of 265 minutes, or 4 h 25 min. Against a 90 minute minimum that leaves 175 minutes to spare.',
    faq: [
      {
        question: 'What if the next flight leaves after midnight?',
        answer: 'Enter its clock time and set the days later to 1. The wait then counts the night.',
      },
      {
        question: 'Do both times need the same zone?',
        answer: 'Yes. Use local time at the connecting airport for both, which is how itineraries are normally printed.',
      },
      {
        question: 'What minimum should I use?',
        answer: 'Use what the airline or airport publishes for your connection, then add your own cushion for queues and delays.',
      },
    ],
    introOutputs: ['mins'],
    scenarios: [
      sc('land 06:10, leave 07:55', { ah: 6, am: 10, dh: 7, dm: 55, days: 0, min: 60 }),
      sc('land 22:40, leave 06:15 next morning', { ah: 22, am: 40, dh: 6, dm: 15, days: 1, min: 120 }),
      sc('land 11:05, leave 11:50', { ah: 11, am: 5, dh: 11, dm: 50, days: 0, min: 75 }),
      sc('land 15:35, leave 09:20 two days on', { ah: 15, am: 35, dh: 9, dm: 20, days: 2, min: 180 }),
      sc('land 19:15, leave 21:05', { ah: 19, am: 15, dh: 21, dm: 5, days: 0, min: 105 }),
      sc('land 03:55, leave 13:40', { ah: 3, am: 55, dh: 13, dm: 40, days: 0, min: 90 }),
    ],
    relatedSlugs: ['time-duration-calculator', 'flight-block-time-calculator', 'time-calculator'],
    checks: [
      { inputs: {}, expect: { layover: '4 h 25 min', mins: '265', margin: '175 min to spare' } },
      { inputs: { ah: 22, am: 40, dh: 6, dm: 15, days: 1, min: 120 }, expect: { layover: '7 h 35 min', mins: '455', margin: '335 min to spare' } },
      { inputs: { ah: 11, am: 5, dh: 11, dm: 50, min: 75 }, expect: { layover: '0 h 45 min', mins: '45', margin: 'Short by 30 min' } },
      {
        inputs: { ah: 17, am: 0, dh: 9, dm: 0, days: 0, min: 60 },
        expect: {
          layover: 'Departure is before arrival: raise the days later',
          mins: 'Departure is before arrival: raise the days later',
          margin: 'Departure is before arrival: raise the days later',
        },
      },
      { inputs: { ah: 0, am: 0, dh: 0, dm: 0, days: 2, min: 0 }, expect: { layover: '48 h 0 min', mins: '2,880', margin: '2,880 min to spare' } },
    ],
  },
  {
    slug: 'shift-pay-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Work hours arithmetic',
    title: 'Shift Pay Calculator for Overnight and Long Shifts',
    h1: 'Shift Pay Calculator',
    metaDescription: 'Work out paid hours and gross pay for one shift from start and end clock times, an unpaid break and an overtime multiplier.',
    about:
      'Shifts that cross midnight are awkward to add up by hand. Enter the start and end clock times, the unpaid break, your hourly rate, the number of paid hours after which the premium rate applies and the premium multiplier you have been told. The page measures the span, removes the break, splits paid hours into regular and premium and multiplies. It is plain arithmetic on the numbers you supply, not advice on what an employer owes or on any deduction.',
    inputs: [
      whole('sh', 'Start hour (0 to 23)', 21, 0, 23),
      whole('sm', 'Start minute (0 to 59)', 15, 0, 59),
      whole('eh', 'End hour (0 to 23)', 7, 0, 23),
      whole('em', 'End minute (0 to 59)', 45, 0, 59),
      whole('brk', 'Unpaid break (minutes)', 45, 0, 1440),
      num('rate', 'Hourly rate ($)', 19.4, 0, 100000),
      num('thr', 'Paid hours before the premium rate', 8, 0, 24),
      num('mult', 'Premium multiplier', 1.5, 1, 5),
    ],
    outputs: [out('pay', 'Gross pay for the shift', true), out('span', 'Start to end'), out('paid', 'Paid hours'), out('ot', 'Hours at the premium rate')],
    calculate: (i) => {
      const dur = modD(toD(i.eh).mul(60).plus(toD(i.em)).minus(toD(i.sh).mul(60)).minus(toD(i.sm)), 1440);
      const paidMin = dur.minus(toD(i.brk));
      if (paidMin.isNeg()) return say(['pay', 'span', 'paid', 'ot'], 'The break is longer than the shift');
      const hours = paidMin.div(60);
      const ot = D.max(ZERO, hours.minus(toD(i.thr)));
      const rate = toD(i.rate);
      const pay = hours
        .minus(ot)
        .mul(rate)
        .plus(ot.mul(rate).mul(toD(i.mult)));
      return { pay: fmtCurrency(pay), span: hm(dur), paid: fmtFixed(hours, 2), ot: fmtFixed(ot, 2) };
    },
    formulaDescription:
      'Span = (end − start) modulo 24 hours. Paid hours = span − break. Premium hours = paid hours above the threshold. Pay = regular hours × rate + premium hours × rate × multiplier.',
    workedExample:
      'A shift from 21:15 to 07:45 spans 10 h 30 min. A 45 minute break leaves 9.75 paid hours; with an 8 hour threshold, 1.75 hours earn the premium. At $19.40 and 1.5 times: 8 × 19.40 + 1.75 × 29.10 = $155.20 + $50.93 = $206.13.',
    faq: [
      {
        question: 'Does it work out tax or social charges?',
        answer: 'No. It returns gross pay for the figures you enter and says nothing about deductions or what any rule requires.',
      },
      {
        question: 'What if start and end are the same time?',
        answer: 'The span is zero. A full 24 hour shift is not assumed, so enter the end a minute earlier if you worked all day.',
      },
      { question: 'Can I turn the premium off?', answer: 'Yes. Set the multiplier to 1 or the threshold to 24.' },
    ],
    introOutputs: ['pay'],
    scenarios: varied(
      'shift-pay-calculator',
      6,
      [
        { name: 'sh', lo: 4, hi: 22, step: 1 },
        { name: 'sm', lo: 0, hi: 45, step: 15 },
        { name: 'eh', lo: 4, hi: 22, step: 1 },
        { name: 'em', lo: 0, hi: 45, step: 15 },
        { name: 'brk', lo: 0, hi: 60, step: 15 },
        { name: 'rate', lo: 11, hi: 42, step: 0.25 },
        { name: 'thr', lo: 7, hi: 10, step: 0.5 },
        { name: 'mult', lo: 1.25, hi: 2, step: 0.25 },
      ],
      [],
      (v) => `${v.sh}:${String(v.sm).padStart(2, '0')} to ${v.eh}:${String(v.em).padStart(2, '0')} paid ${v.rate}`,
    ),
    relatedSlugs: ['time-card-calculator', 'hours-calculator', 'hourly-to-salary-calculator'],
    checks: [
      { inputs: {}, expect: { pay: '$206.13', span: '10 h 30 min', paid: '9.75', ot: '1.75' } },
      {
        inputs: { sh: 9, sm: 0, eh: 17, em: 30, brk: 30, rate: 15, thr: 8, mult: 1.5 },
        expect: { pay: '$120.00', span: '8 h 30 min', paid: '8.00', ot: '0.00' },
      },
      {
        inputs: { sh: 22, sm: 0, eh: 6, em: 0, brk: 0, rate: 24.5, thr: 7.5, mult: 2 },
        expect: { pay: '$208.25', span: '8 h 0 min', paid: '8.00', ot: '0.50' },
      },
      {
        inputs: { sh: 8, sm: 0, eh: 8, em: 0 },
        expect: {
          pay: 'The break is longer than the shift',
          span: 'The break is longer than the shift',
          paid: 'The break is longer than the shift',
          ot: 'The break is longer than the shift',
        },
      },
      {
        inputs: { sh: 10, sm: 0, eh: 10, em: 20, brk: 45 },
        expect: {
          pay: 'The break is longer than the shift',
          span: 'The break is longer than the shift',
          paid: 'The break is longer than the shift',
          ot: 'The break is longer than the shift',
        },
      },
      {
        inputs: { sh: 6, sm: 30, eh: 19, em: 10, brk: 60, rate: 12.75, thr: 10, mult: 1.25 },
        expect: { pay: '$154.06', span: '12 h 40 min', paid: '11.67', ot: '1.67' },
      },
    ],
  },
  {
    slug: 'day-of-year-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Dates',
    title: 'Day of the Year Calculator (Ordinal Date)',
    h1: 'Day of the Year Calculator',
    metaDescription: 'Find which day of the year a date is, how many days remain, how much of the year has passed and whether it is a leap year.',
    about:
      'Logistics, farming and software logs often number days from 1 January instead of naming months. Pick a date and the calculator gives its ordinal number, the days left until 31 December, the share of the year already used and whether that year has 365 or 366 days. Leap years follow the Gregorian rule: divisible by 4, except centuries that are not divisible by 400. Everything is whole-day counting with no time of day involved, which suits shipping schedules, crop calendars, lab logbooks and programmers who store dates as a year plus an ordinal.',
    inputs: [dateIn('date', 'Date', '2026-11-29')],
    outputs: [out('doy', 'Day number', true), out('left', 'Days remaining in the year'), out('share', 'Share of the year elapsed'), out('kind', 'Year length')],
    calculate: (i) => {
      const [y, m, d] = String(i.date)
        .split('-')
        .map((p) => toD(p));
      const leap = (y.mod(4).isZero() && !y.mod(100).isZero()) || y.mod(400).isZero();
      const doy = D(CUM_DAYS[m.toFixed(0)])
        .plus(d)
        .plus(leap && m.gt(2) ? 1 : 0);
      const len = D(leap ? 366 : 365);
      return { doy: fmtFixed(doy, 0), left: fmtFixed(len.minus(doy), 0), share: pctOf(doy, len), kind: leap ? 'Leap year, 366 days' : 'Common year, 365 days' };
    },
    formulaDescription:
      'Day number = days in the earlier months + day of the month, plus 1 after February in a leap year. Remaining days = year length − day number.',
    workedExample:
      'For 29 November 2026: months January to October add up to 304 days, plus 29 gives day 333 of a 365 day year. That leaves 32 days, and 333 ÷ 365 is 91.23% of the year.',
    faq: [
      { question: 'Is 1 January day 0 or day 1?', answer: 'Day 1. This follows the ordinal date convention used in ISO 8601.' },
      { question: 'Is the year 1900 a leap year?', answer: 'No. Century years must be divisible by 400, so 1900 had 365 days and 2000 had 366.' },
      { question: 'Is this the same as the week number?', answer: 'No. This counts days from 1 January; the week number page groups days into ISO weeks.' },
    ],
    introOutputs: ['doy'],
    scenarios: [
      sc('1 March 2024', { date: '2024-03-01' }),
      sc('31 December 2100', { date: '2100-12-31' }),
      sc('15 July 1987', { date: '1987-07-15' }),
      sc('29 February 2000', { date: '2000-02-29' }),
      sc('9 October 2033', { date: '2033-10-09' }),
      sc('2 January 1900', { date: '1900-01-02' }),
      sc('18 August 1962', { date: '1962-08-18' }),
    ],
    relatedSlugs: ['week-number-calculator', 'leap-year-calculator', 'date-difference-calculator'],
    checks: [
      { inputs: {}, expect: { doy: '333', left: '32', share: '91.23%', kind: 'Common year, 365 days' } },
      { inputs: { date: '2024-03-01' }, expect: { doy: '61', left: '305', share: '16.67%', kind: 'Leap year, 366 days' } },
      { inputs: { date: '2100-12-31' }, expect: { doy: '365', left: '0', share: '100.00%', kind: 'Common year, 365 days' } },
      { inputs: { date: '2000-02-29' }, expect: { doy: '60', left: '306', share: '16.39%', kind: 'Leap year, 366 days' } },
      { inputs: { date: '1900-01-01' }, expect: { doy: '1', left: '364', share: '0.27%', kind: 'Common year, 365 days' } },
      { inputs: { date: '2033-10-09' }, expect: { doy: '282', left: '83', share: '77.26%', kind: 'Common year, 365 days' } },
    ],
  },
  {
    slug: 'word-count-to-pages-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Study and writing',
    title: 'Word Count to Pages Calculator for Essays and Reports',
    h1: 'Word Count to Pages Calculator',
    metaDescription: 'Convert an essay word count into pages from the words that fit on one page, with full pages, leftover words and writing time.',
    about:
      'A brief that asks for five pages and a draft counted in words never quite match until you convert. Enter the length of your text, the number of words that fit on one page with your font, margins and spacing, and how many words you write in an hour. The calculator returns the page count, the full pages plus the words spilling onto the next one and the time the whole piece takes. Check the page capacity against a test page in your own file.',
    inputs: [
      whole('words', 'Word count', 1850, 1, 10000000),
      whole('wpp', 'Words that fit on one page', 275, 1, 5000),
      whole('wph', 'Words you write per hour', 450, 1, 20000),
    ],
    outputs: [out('pages', 'Pages', true), out('split', 'Full pages and leftover words'), out('time', 'Writing time')],
    calculate: (i) => {
      const w = toD(i.words);
      const p = toD(i.wpp);
      const full = w.div(p).floor();
      return {
        pages: fmtFixed(w.div(p), 2),
        split: `${fmtFixed(full, 0)} full pages and ${fmtFixed(w.minus(full.mul(p)), 0)} words`,
        time: hm(w.div(toD(i.wph)).mul(60)),
      };
    },
    formulaDescription:
      'Pages = words ÷ words per page. Full pages are the whole number part and leftover words = words − full pages × words per page. Writing time = words ÷ words per hour.',
    workedExample:
      '1,850 words at 275 words per page is 6.73 pages: 6 full pages and 200 words. At 450 words an hour the writing takes 4.11 hours, shown as 4 h 7 min.',
    faq: [
      {
        question: 'How many words fit on a page?',
        answer: 'It depends on font, size, margins and line spacing. A test page in your own document gives the figure to enter here.',
      },
      {
        question: 'Does this count headings and references?',
        answer: 'Only if their words are in the number you type. Many courses exclude references, so check the brief.',
      },
      {
        question: 'Is the writing time realistic?',
        answer: 'It is only as good as your hourly rate. Include research and editing by lowering the words per hour.',
      },
    ],
    introOutputs: ['pages'],
    scenarios: varied(
      'word-count-to-pages-calculator',
      6,
      [
        { name: 'words', lo: 300, hi: 24000, step: 10 },
        { name: 'wpp', lo: 230, hi: 560, step: 5 },
        { name: 'wph', lo: 180, hi: 900, step: 10 },
      ],
      [],
      (v) => `${v.words} words, ${v.wpp} a page`,
    ),
    relatedSlugs: ['reading-time-calculator', 'speaking-time-calculator', 'book-pages-per-day-calculator'],
    checks: [
      { inputs: {}, expect: { pages: '6.73', split: '6 full pages and 200 words', time: '4 h 7 min' } },
      { inputs: { words: 275, wpp: 275, wph: 450 }, expect: { pages: '1.00', split: '1 full pages and 0 words', time: '0 h 37 min' } },
      { inputs: { words: 12000, wpp: 500, wph: 300 }, expect: { pages: '24.00', split: '24 full pages and 0 words', time: '40 h 0 min' } },
      { inputs: { words: 1, wpp: 1, wph: 1 }, expect: { pages: '1.00', split: '1 full pages and 0 words', time: '1 h 0 min' } },
      { inputs: { words: 5400, wpp: 330, wph: 275 }, expect: { pages: '16.36', split: '16 full pages and 120 words', time: '19 h 38 min' } },
    ],
  },
  {
    slug: 'exam-study-planner-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Study and writing',
    title: 'Exam Study Planner: Hours Per Day Before the Deadline',
    h1: 'Exam Study Planner',
    metaDescription: 'Spread study topics over the days left, with a spare-time buffer, to see the hours needed in total and per study day.',
    about:
      'Revision gets easier to face once it is a daily number. List how many topics you must cover and the hours each deserves, then say how many days remain and how many of every seven you will actually study. A buffer percentage reserves time for topics that run long. The calculator gives total hours, hours with the buffer, the count of study days it assumes and the hours per study day. Part days are dropped, which keeps the plan on the cautious side.',
    inputs: [
      whole('topics', 'Number of topics', 14, 1, 1000),
      num('hpt', 'Hours per topic', 3.5, 0.1, 200),
      whole('days', 'Days until the exam', 18, 1, 1000),
      whole('spw', 'Study days per week', 5, 1, 7),
      num('buf', 'Spare-time buffer (%)', 10, 0, 100),
    ],
    outputs: [
      out('perday', 'Hours per study day', true),
      out('total', 'Hours for the topics'),
      out('buffered', 'Hours with the buffer'),
      out('sdays', 'Study days available'),
    ],
    calculate: (i) => {
      const total = toD(i.topics).mul(toD(i.hpt));
      const buffered = total.mul(ONE.plus(toD(i.buf).div(100)));
      const sdays = toD(i.days).mul(toD(i.spw)).div(7).floor();
      if (sdays.isZero()) return say(['perday', 'total', 'buffered', 'sdays'], 'Fewer than one study day fits: add days or study days a week');
      return { perday: fmtFixed(buffered.div(sdays), 2), total: fmtFixed(total, 2), buffered: fmtFixed(buffered, 2), sdays: fmtFixed(sdays, 0) };
    },
    formulaDescription:
      'Total hours = topics × hours per topic. With buffer = total × (1 + buffer ÷ 100). Study days = whole part of days × study days per week ÷ 7. Hours per day = buffered hours ÷ study days.',
    workedExample:
      '14 topics at 3.5 hours need 49 hours, or 53.9 with a 10% buffer. Over 18 days at 5 days a week there are 12 whole study days, so 4.49 hours each study day.',
    faq: [
      {
        question: 'Why are part study days dropped?',
        answer: 'Rounding down avoids a plan that quietly depends on a day you may not get. The result is a little higher, not lower, than the average.',
      },
      {
        question: 'How big should the buffer be?',
        answer: 'Ten to twenty percent is common. Use more for subjects you find harder or topics you have not met.',
      },
      { question: 'Does it choose which topic goes on which day?', answer: 'No. It only gives the daily workload; ordering is up to you.' },
    ],
    introOutputs: ['perday'],
    scenarios: varied(
      'exam-study-planner-calculator',
      7,
      [
        { name: 'topics', lo: 5, hi: 60, step: 1 },
        { name: 'hpt', lo: 1, hi: 9, step: 0.25 },
        { name: 'days', lo: 20, hi: 120, step: 1 },
        { name: 'spw', lo: 3, hi: 7, step: 1 },
        { name: 'buf', lo: 5, hi: 35, step: 5 },
      ],
      [],
      (v) => `${v.topics} topics over ${v.days} days`,
    ),
    relatedSlugs: ['pomodoro-session-planner-calculator', 'final-grade-calculator', 'book-pages-per-day-calculator'],
    checks: [
      { inputs: {}, expect: { perday: '4.49', total: '49.00', buffered: '53.90', sdays: '12' } },
      {
        inputs: { topics: 1, hpt: 0.5, days: 1, spw: 1, buf: 0 },
        expect: {
          perday: 'Fewer than one study day fits: add days or study days a week',
          total: 'Fewer than one study day fits: add days or study days a week',
          buffered: 'Fewer than one study day fits: add days or study days a week',
          sdays: 'Fewer than one study day fits: add days or study days a week',
        },
      },
      { inputs: { topics: 40, hpt: 2.25, days: 60, spw: 6, buf: 20 }, expect: { perday: '2.12', total: '90.00', buffered: '108.00', sdays: '51' } },
      { inputs: { topics: 9, hpt: 4, days: 6, spw: 7, buf: 15 }, expect: { perday: '6.90', total: '36.00', buffered: '41.40', sdays: '6' } },
      {
        inputs: { topics: 3, hpt: 2, days: 3, spw: 2, buf: 10 },
        expect: {
          perday: 'Fewer than one study day fits: add days or study days a week',
          total: 'Fewer than one study day fits: add days or study days a week',
          buffered: 'Fewer than one study day fits: add days or study days a week',
          sdays: 'Fewer than one study day fits: add days or study days a week',
        },
      },
    ],
  },
  {
    slug: 'pomodoro-session-planner-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Study and writing',
    title: 'Pomodoro Session Planner: Focus Blocks, Breaks and Finish Time',
    h1: 'Pomodoro Session Planner',
    metaDescription: 'Turn a focus target in minutes into work blocks and breaks, with total elapsed time and the clock time you will finish.',
    about:
      'Timed focus blocks only help if you know where the afternoon ends up. Give the total minutes of focused work you want, the block length, the short break between blocks, the longer break and how many blocks come before it, and the time you start. The page counts the blocks, adds the breaks, reports elapsed time and shows the finish clock time. The final block is shortened if the target does not divide evenly, and there is no break after the last one.',
    inputs: [
      whole('focus', 'Focus time wanted (minutes)', 240, 1, 3000),
      whole('len', 'Block length (minutes)', 25, 1, 240),
      whole('short', 'Short break (minutes)', 5, 0, 120),
      whole('long', 'Long break (minutes)', 15, 0, 240),
      whole('every', 'Long break after every this many blocks', 4, 1, 20),
      whole('sh', 'Start hour (0 to 23)', 9, 0, 23),
      whole('sm', 'Start minute (0 to 59)', 0, 0, 59),
    ],
    outputs: [out('finish', 'Finish time', true), out('blocks', 'Focus blocks'), out('breaks', 'Breaks'), out('elapsed', 'Elapsed time')],
    calculate: (i) => {
      const blocks = toD(i.focus).div(toD(i.len)).ceil();
      const gaps = blocks.minus(1);
      const longs = gaps.div(toD(i.every)).floor();
      const shorts = gaps.minus(longs);
      const breakMin = shorts.mul(toD(i.short)).plus(longs.mul(toD(i.long)));
      const elapsed = toD(i.focus).plus(breakMin);
      const start = toD(i.sh).mul(60).plus(toD(i.sm));
      return {
        finish: clock(start.plus(elapsed)),
        blocks: fmtFixed(blocks, 0),
        breaks: `${fmtFixed(shorts, 0)} short, ${fmtFixed(longs, 0)} long`,
        elapsed: hm(elapsed),
      };
    },
    formulaDescription:
      'Blocks = focus minutes ÷ block length, rounded up. Breaks sit between blocks: blocks − 1 of them, of which the whole part of that ÷ the long-break interval are long. Elapsed = focus + all breaks.',
    workedExample:
      '240 minutes in 25 minute blocks is 10 blocks with 9 breaks between them, 2 of them long (after blocks 4 and 8) and 7 short: 7 × 5 + 2 × 15 = 65 minutes. Elapsed time is 305 minutes (5 h 5 min), so a 09:00 start ends at 14:05.',
    faq: [
      { question: 'Is a break counted after the last block?', answer: 'No. The finish time is when the last block ends.' },
      {
        question: 'What if the target is not a multiple of the block length?',
        answer: 'The last block is simply shorter. Elapsed time uses your exact focus total, not full blocks.',
      },
      { question: 'Can I plan without long breaks?', answer: 'Set the long break equal to the short one, or raise the interval above the number of blocks.' },
    ],
    introOutputs: ['finish'],
    scenarios: varied(
      'pomodoro-session-planner-calculator',
      7,
      [
        { name: 'focus', lo: 90, hi: 600, step: 10 },
        { name: 'len', lo: 20, hi: 55, step: 5 },
        { name: 'short', lo: 3, hi: 10, step: 1 },
        { name: 'long', lo: 12, hi: 30, step: 3 },
        { name: 'every', lo: 2, hi: 5, step: 1 },
        { name: 'sh', lo: 6, hi: 18, step: 1 },
        { name: 'sm', lo: 0, hi: 55, step: 5 },
      ],
      [],
      (v) => `${v.focus} focus minutes from ${v.sh}:${String(v.sm).padStart(2, '0')}`,
    ),
    relatedSlugs: ['exam-study-planner-calculator', 'time-calculator', 'time-duration-calculator'],
    checks: [
      { inputs: {}, expect: { finish: '14:05', blocks: '10', breaks: '7 short, 2 long', elapsed: '5 h 5 min' } },
      {
        inputs: { focus: 25, len: 25, short: 5, long: 15, every: 4, sh: 0, sm: 0 },
        expect: { finish: '00:25', blocks: '1', breaks: '0 short, 0 long', elapsed: '0 h 25 min' },
      },
      {
        inputs: { focus: 100, len: 25, short: 5, long: 15, every: 4, sh: 13, sm: 40 },
        expect: { finish: '15:35', blocks: '4', breaks: '3 short, 0 long', elapsed: '1 h 55 min' },
      },
      {
        inputs: { focus: 530, len: 45, short: 10, long: 30, every: 2, sh: 21, sm: 15 },
        expect: { finish: '09:35', blocks: '12', breaks: '6 short, 5 long', elapsed: '12 h 20 min' },
      },
      {
        inputs: { focus: 60, len: 20, short: 0, long: 0, every: 3, sh: 7, sm: 5 },
        expect: { finish: '08:05', blocks: '3', breaks: '2 short, 0 long', elapsed: '1 h 0 min' },
      },
    ],
  },
  {
    slug: 'appliance-energy-cost-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Household energy',
    title: 'Appliance Energy Cost Calculator: Power Draw to Monthly Cost',
    h1: 'Appliance Energy Cost Calculator',
    metaDescription: 'Estimate the kilowatt-hours an appliance uses per day, month and year from its wattage and hours, and what that costs per kWh.',
    about:
      'The label on a heater, fan or gaming console gives watts, and your bill is priced per kilowatt-hour, so the two have to be joined. Enter the wattage, the hours it runs on a typical day, how many days a month you use it and your price per kWh. The result lists daily and monthly energy, the monthly cost and a yearly cost assuming twelve identical months. Appliances that cycle on and off draw less than their label, so enter the average watts if you know it.',
    inputs: [
      num('watts', 'Power draw (watts)', 1500, 0.1, 1000000),
      num('hpd', 'Hours of use per day', 2.5, 0.01, 24),
      whole('dpm', 'Days of use per month', 30, 1, 31),
      num('price', 'Price per kWh ($)', 0.17, 0, 100),
    ],
    outputs: [out('cm', 'Cost per month', true), out('kwhd', 'Energy per day (kWh)'), out('kwhm', 'Energy per month (kWh)'), out('cy', 'Cost per year')],
    calculate: (i) => {
      const day = toD(i.watts).mul(toD(i.hpd)).div(1000);
      const month = day.mul(toD(i.dpm));
      const price = toD(i.price);
      return { cm: fmtCurrency(month.mul(price)), kwhd: fmtFixed(day, 2), kwhm: fmtFixed(month, 2), cy: fmtCurrency(month.mul(12).mul(price)) };
    },
    formulaDescription:
      'kWh per day = watts × hours ÷ 1,000. Per month multiply by the days of use. Cost = kWh × price per kWh. The yearly figure is twelve times the monthly energy.',
    workedExample:
      'A 1,500 W heater for 2.5 hours a day uses 3.75 kWh. Over 30 days that is 112.5 kWh, which at $0.17 per kWh costs $19.13 a month (19.125 rounded) and $229.50 over twelve months.',
    faq: [
      { question: 'Where do I find the wattage?', answer: 'On the rating plate or in the manual. Plug-in meters give a truer average for devices that cycle.' },
      {
        question: 'Why is my bill different?',
        answer: 'Bills add fixed charges, tiered prices and taxes that this page does not model. It prices energy at one flat rate.',
      },
      { question: 'What about standby power?', answer: 'Run the page a second time with the standby watts and 24 hours a day, then add the results.' },
    ],
    introOutputs: ['cm'],
    scenarios: varied(
      'appliance-energy-cost-calculator',
      7,
      [
        { name: 'watts', lo: 8, hi: 3400, step: 1 },
        { name: 'hpd', lo: 0.25, hi: 14, step: 0.25 },
        { name: 'dpm', lo: 8, hi: 31, step: 1 },
        { name: 'price', lo: 0.08, hi: 0.46, step: 0.01 },
      ],
      [],
      (v) => `${v.watts} W for ${v.hpd} h a day`,
    ),
    relatedSlugs: ['lighting-energy-cost-calculator', 'laundry-cost-calculator', 'led-bulb-equivalent-calculator'],
    checks: [
      { inputs: {}, expect: { cm: '$19.13', kwhd: '3.75', kwhm: '112.50', cy: '$229.50' } },
      { inputs: { watts: 60, hpd: 24, dpm: 31, price: 0.31 }, expect: { cm: '$13.84', kwhd: '1.44', kwhm: '44.64', cy: '$166.06' } },
      { inputs: { watts: 2400, hpd: 0.5, dpm: 12, price: 0.1 }, expect: { cm: '$1.44', kwhd: '1.20', kwhm: '14.40', cy: '$17.28' } },
      { inputs: { watts: 7.5, hpd: 0.25, dpm: 1, price: 0 }, expect: { cm: '$0.00', kwhd: '0.00', kwhm: '0.00', cy: '$0.00' } },
      { inputs: { watts: 850, hpd: 6, dpm: 20, price: 0.2275 }, expect: { cm: '$23.21', kwhd: '5.10', kwhm: '102.00', cy: '$278.46' } },
    ],
  },
  {
    slug: 'led-bulb-equivalent-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Household energy',
    title: 'LED Bulb Wattage Equivalent Calculator',
    h1: 'LED Bulb Wattage Equivalent Calculator',
    metaDescription: 'From the lumens you need, find the LED wattage and the old incandescent wattage that gives the same brightness, and the watts saved.',
    about:
      'Old bulbs were bought by watts, new ones by lumens, which is why a 60 W habit feels hard to translate. Enter the brightness in lumens you want and the light output per watt, called efficacy, for the LED and for the old filament bulb. The calculator returns the LED wattage, the incandescent wattage that matches, the watts saved and the percentage reduction. Efficacy figures come from the packaging, and the defaults are typical values rather than a particular brand.',
    inputs: [
      whole('lm', 'Brightness wanted (lumens)', 800, 10, 100000),
      num('led', 'LED efficacy (lumens per watt)', 100, 10, 300),
      num('old', 'Old bulb efficacy (lumens per watt)', 13.5, 5, 40),
    ],
    outputs: [
      out('ledw', 'LED wattage', true),
      out('oldw', 'Old bulb wattage for the same light'),
      out('saved', 'Watts saved'),
      out('cut', 'Reduction in power'),
    ],
    calculate: (i) => {
      const lm = toD(i.lm);
      const ledW = lm.div(toD(i.led));
      const oldW = lm.div(toD(i.old));
      return {
        ledw: `${fmtFixed(ledW, 2)} W`,
        oldw: `${fmtFixed(oldW, 2)} W`,
        saved: `${fmtFixed(oldW.minus(ledW), 2)} W`,
        cut: pctOf(oldW.minus(ledW), oldW),
      };
    },
    formulaDescription:
      'Watts = lumens ÷ efficacy in lumens per watt, computed once for the LED and once for the old bulb. Reduction = (old watts − LED watts) ÷ old watts.',
    workedExample:
      '800 lumens from an LED at 100 lm/W needs 8.00 W. A filament bulb at 13.5 lm/W needs 59.26 W for the same light. The saving is 51.26 W, an 86.50% reduction.',
    faq: [
      { question: 'Is 800 lumens always a 60 W bulb?', answer: 'It is the common rule of thumb, which matches an efficacy near 13.5 lumens per watt.' },
      {
        question: 'Does colour temperature change the number?',
        answer: 'Not the lumens, but warmer white often has slightly lower efficacy. Check the pack for the exact figure.',
      },
      {
        question: 'Does it give the running cost?',
        answer: 'No. Put the LED wattage in the appliance energy cost page with your hours of use and price per kWh.',
      },
    ],
    introOutputs: ['ledw'],
    scenarios: varied(
      'led-bulb-equivalent-calculator',
      7,
      [
        { name: 'lm', lo: 220, hi: 6000, step: 10 },
        { name: 'led', lo: 70, hi: 160, step: 5 },
        { name: 'old', lo: 11, hi: 17, step: 0.5 },
      ],
      [],
      (v) => `${v.lm} lm, LED ${v.led}`,
    ),
    relatedSlugs: ['led-bulb-savings-calculator', 'lighting-energy-cost-calculator', 'appliance-energy-cost-calculator'],
    checks: [
      { inputs: {}, expect: { ledw: '8.00 W', oldw: '59.26 W', saved: '51.26 W', cut: '86.50%' } },
      { inputs: { lm: 450, led: 80, old: 12 }, expect: { ledw: '5.63 W', oldw: '37.50 W', saved: '31.88 W', cut: '85.00%' } },
      { inputs: { lm: 1600, led: 130, old: 15 }, expect: { ledw: '12.31 W', oldw: '106.67 W', saved: '94.36 W', cut: '88.46%' } },
      { inputs: { lm: 250, led: 60, old: 11.5 }, expect: { ledw: '4.17 W', oldw: '21.74 W', saved: '17.57 W', cut: '80.83%' } },
      { inputs: { lm: 5000, led: 150, old: 16 }, expect: { ledw: '33.33 W', oldw: '312.50 W', saved: '279.17 W', cut: '89.33%' } },
    ],
  },
  {
    slug: 'party-table-seating-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Event planning',
    title: 'Party Table Seating Calculator: Tables and Chairs for Guests',
    h1: 'Party Table Seating Calculator',
    metaDescription: 'Work out how many tables and chairs a guest list needs, with a separate head table and a spare-chair allowance.',
    about:
      'Hire companies price by the table and the chair, so the guest count has to be converted before you call. Enter the guests expected, how many sit at a separate head table, how many seats each ordinary table has and what percentage of spare chairs you want for late additions. The result is the number of guest tables, the empty seats left over and the chairs to order. The head table itself is counted separately, so tables listed here are guest tables only.',
    inputs: [
      whole('guests', 'Guests expected', 134, 1, 100000),
      whole('head', 'Guests at the head table', 6, 0, 100000),
      whole('seats', 'Seats per table', 10, 1, 100),
      num('spare', 'Spare chairs (%)', 4, 0, 100),
    ],
    outputs: [out('tables', 'Guest tables', true), out('empty', 'Empty seats at the tables'), out('chairs', 'Chairs to order')],
    calculate: (i) => {
      const rest = D.max(ZERO, toD(i.guests).minus(toD(i.head)));
      const tables = rest.div(toD(i.seats)).ceil();
      return {
        tables: fmtFixed(tables, 0),
        empty: fmtFixed(tables.mul(toD(i.seats)).minus(rest), 0),
        chairs: fmtFixed(
          toD(i.guests)
            .mul(ONE.plus(toD(i.spare).div(100)))
            .ceil(),
          0,
        ),
      };
    },
    formulaDescription:
      'Guests at ordinary tables = guests − head table. Tables = that ÷ seats per table, rounded up. Empty seats = tables × seats − guests seated. Chairs = guests × (1 + spare ÷ 100), rounded up.',
    workedExample:
      '134 guests with 6 at the head table leaves 128. At 10 per table that is 12.8, so 13 tables and 2 empty seats. With 4% spare, 134 × 1.04 = 139.36, so order 140 chairs.',
    faq: [
      {
        question: 'Should I round tables up?',
        answer: 'Yes. A table with a few empty places is better than guests standing, which is why the result is always rounded up.',
      },
      {
        question: 'Are round and long tables different?',
        answer: 'Only in how many people fit. Enter the seat count your venue states for the table type you hire.',
      },
      { question: 'Do I count the hosts?', answer: 'Include everyone who needs a seat in the guest count, hosts and children as well.' },
    ],
    introOutputs: ['tables'],
    scenarios: varied(
      'party-table-seating-calculator',
      7,
      [
        { name: 'guests', lo: 24, hi: 480, step: 1 },
        { name: 'head', lo: 0, hi: 12, step: 1 },
        { name: 'seats', lo: 6, hi: 12, step: 1 },
        { name: 'spare', lo: 0, hi: 10, step: 1 },
      ],
      [],
      (v) => `${v.guests} guests, tables of ${v.seats}`,
    ),
    relatedSlugs: ['party-drink-calculator', 'pizza-party-calculator', 'bbq-party-calculator'],
    checks: [
      { inputs: {}, expect: { tables: '13', empty: '2', chairs: '140' } },
      { inputs: { guests: 40, head: 0, seats: 8, spare: 0 }, expect: { tables: '5', empty: '0', chairs: '40' } },
      { inputs: { guests: 7, head: 10, seats: 6, spare: 5 }, expect: { tables: '0', empty: '0', chairs: '8' } },
      { inputs: { guests: 215, head: 12, seats: 12, spare: 7 }, expect: { tables: '17', empty: '1', chairs: '231' } },
      { inputs: { guests: 1, head: 0, seats: 1, spare: 100 }, expect: { tables: '1', empty: '0', chairs: '2' } },
    ],
  },
  {
    slug: 'fuel-stops-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Travel arithmetic',
    title: 'Fuel Stops Calculator: Range and Refuelling Stops on a Trip',
    h1: 'Fuel Stops Calculator',
    metaDescription: 'Find how far a tank takes you with a safety reserve and how many refuelling stops a trip distance needs, in miles and gallons.',
    about:
      'On a long haul the question is how often the gauge will force you off the road. Say how big the tank is, what economy the car returns, how much of the tank you refuse to touch, how long the journey is and how full you set off. The result counts the refills, shows what a full tank carries you and what the starting tank carries you, and totals the fuel burned. Load, speed and weather move real consumption, so read the answer as a plan, not a promise.',
    inputs: [
      num('tank', 'Tank size (gallons)', 14.5, 1, 1000),
      num('mpg', 'Fuel economy (miles per gallon)', 31, 1, 1000),
      num('res', 'Reserve kept in the tank (%)', 15, 0, 90),
      num('dist', 'Trip distance (miles)', 1240, 1, 1000000),
      num('fill', 'Tank filled at the start (%)', 100, 0, 100),
    ],
    outputs: [
      out('stops', 'Refuelling stops', true),
      out('full', 'Range of a full tank (miles)'),
      out('first', 'Range of the first tank (miles)'),
      out('fuel', 'Fuel for the trip (gallons)'),
    ],
    calculate: (i) => {
      const tank = toD(i.tank);
      const mpg = toD(i.mpg);
      const full = tank.mul(ONE.minus(toD(i.res).div(100))).mul(mpg);
      const first = D.max(ZERO, tank.mul(toD(i.fill).div(100)).minus(tank.mul(toD(i.res).div(100)))).mul(mpg);
      const dist = toD(i.dist);
      const stops = dist.lte(first) ? ZERO : dist.minus(first).div(full).ceil();
      return { stops: fmtFixed(stops, 0), full: fmtFixed(full, 1), first: fmtFixed(first, 1), fuel: fmtFixed(dist.div(mpg), 2) };
    },
    formulaDescription:
      'Usable fuel = tank × (1 − reserve). Full-tank range = usable fuel × mpg. First-tank range uses the starting fill. Stops = (distance − first range) ÷ full-tank range, rounded up, or 0 if the first tank is enough.',
    workedExample:
      'A 14.5 gallon tank at 31 mpg with a 15% reserve gives 14.5 × 0.85 × 31 = 382.1 miles per tank. A 1,240 mile trip from full needs (1,240 − 382.1) ÷ 382.1 = 2.25, so 3 stops, burning 40.00 gallons.',
    faq: [
      {
        question: 'Why keep a reserve?',
        answer: 'Fuel stations can be further apart than expected and gauges are approximate. A reserve of 10 to 20 percent is a common choice.',
      },
      { question: 'Does this work for litres and kilometres?', answer: 'Not directly. Use consistent units: tank in gallons with miles per gallon.' },
      {
        question: 'Does it say where to stop?',
        answer: 'No. It counts stops, the last of which is the final refill before the destination, not a route plan.',
      },
    ],
    introOutputs: ['stops'],
    scenarios: [
      sc('small tank 9.2, set off full', { tank: 9.2, mpg: 44, res: 10, dist: 410, fill: 100 }),
      sc('big tank 21, set off 60 full', { tank: 21, mpg: 17, res: 20, dist: 2350, fill: 60 }),
      sc('mid tank 16.5, set off 85 full', { tank: 16.5, mpg: 26, res: 12, dist: 780, fill: 85 }),
      sc('tank 12, long 1610 leg', { tank: 12, mpg: 33, res: 15, dist: 1610, fill: 100 }),
      sc('truck tank 26, half empty start', { tank: 26, mpg: 14, res: 25, dist: 3090, fill: 50 }),
      sc('tank 13.2, short hop', { tank: 13.2, mpg: 38, res: 10, dist: 295, fill: 70 }),
    ],
    relatedSlugs: ['trip-fuel-cost-calculator', 'road-trip-driving-time-calculator', 'mpg-calculator'],
    checks: [
      { inputs: {}, expect: { stops: '3', full: '382.1', first: '382.1', fuel: '40.00' } },
      { inputs: { tank: 9.2, mpg: 44, res: 10, dist: 410, fill: 100 }, expect: { stops: '1', full: '364.3', first: '364.3', fuel: '9.32' } },
      { inputs: { tank: 21, mpg: 17, res: 20, dist: 2350, fill: 60 }, expect: { stops: '8', full: '285.6', first: '142.8', fuel: '138.24' } },
      { inputs: { tank: 16.5, mpg: 26, res: 12, dist: 300, fill: 85 }, expect: { stops: '0', full: '377.5', first: '313.2', fuel: '11.54' } },
      { inputs: { tank: 12, mpg: 33, res: 90, dist: 50, fill: 100 }, expect: { stops: '1', full: '39.6', first: '39.6', fuel: '1.52' } },
      { inputs: { tank: 10, mpg: 30, res: 20, dist: 100, fill: 10 }, expect: { stops: '1', full: '240.0', first: '0.0', fuel: '3.33' } },
    ],
  },
  {
    slug: 'parking-fee-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Travel arithmetic',
    title: 'Parking Fee Calculator with a Daily Maximum',
    h1: 'Parking Fee Calculator',
    metaDescription: 'Estimate a parking charge from time parked, a first-hour price, a price for each extra started hour and a daily maximum.',
    about:
      'Car parks usually charge a first-hour price, then a rate for every further hour or part of one, and stop at a daily cap. Enter how long you stay in hours and minutes together with the three prices from the tariff board. Each started hour is billed in full. Stays over 24 hours are charged as complete capped days plus the remainder, itself capped. The page returns the total and shows how many days and billed hours it used, so you can compare two car parks.',
    inputs: [
      whole('h', 'Hours parked', 6, 0, 2000),
      whole('m', 'Extra minutes parked', 20, 0, 59),
      num('first', 'First hour ($)', 6.5, 0, 10000),
      num('add', 'Each further started hour ($)', 3.25, 0, 10000),
      num('cap', 'Daily maximum ($)', 28, 0, 100000),
    ],
    outputs: [out('fee', 'Parking fee', true), out('billed', 'Billing used')],
    calculate: (i) => {
      const mins = toD(i.h).mul(60).plus(toD(i.m));
      const days = mins.div(1440).floor();
      const rem = mins.minus(days.mul(1440));
      const hours = rem.div(60).ceil();
      const cap = toD(i.cap);
      const last = rem.isZero() ? ZERO : D.min(cap, toD(i.first).plus(hours.minus(1).mul(toD(i.add))));
      return { fee: fmtCurrency(days.mul(cap).plus(last)), billed: `${fmtFixed(days, 0)} capped days and ${fmtFixed(hours, 0)} billed hours` };
    },
    formulaDescription:
      'Whole days = minutes ÷ 1,440, each charged at the daily maximum. For the remainder: started hours = remainder ÷ 60 rounded up, fee = first hour + (started hours − 1) × further rate, never above the maximum.',
    workedExample:
      '6 h 20 min is 7 started hours: 6.50 + 6 × 3.25 = $26.00, under the $28 cap. A 30 hour stay is one capped day ($28) plus 6 started hours (6.50 + 5 × 3.25 = $22.75), so $50.75.',
    faq: [
      {
        question: 'What about a grace period?',
        answer: 'Add the grace minutes to your tariff reading yourself, or subtract them from the minutes you enter, as the car park states.',
      },
      { question: 'Why can a longer stay cost the same?', answer: 'Once the daily maximum applies, extra hours that day add nothing.' },
      { question: 'Can it model a flat evening rate?', answer: 'Not directly. Calculate that period separately and add it.' },
    ],
    introOutputs: ['fee'],
    scenarios: varied(
      'parking-fee-calculator',
      7,
      [
        { name: 'h', lo: 1, hi: 60, step: 1 },
        { name: 'm', lo: 1, hi: 59, step: 1 },
        { name: 'first', lo: 3, hi: 12, step: 0.25 },
        { name: 'add', lo: 1, hi: 6, step: 0.25 },
        { name: 'cap', lo: 15, hi: 45, step: 0.5 },
      ],
      [],
      (v) => `parked ${v.h} h ${v.m} min, cap ${v.cap}`,
    ),
    relatedSlugs: ['cost-per-use-calculator', 'trip-fuel-cost-calculator', 'time-duration-calculator'],
    checks: [
      { inputs: {}, expect: { fee: '$26.00', billed: '0 capped days and 7 billed hours' } },
      { inputs: { h: 0, m: 0 }, expect: { fee: '$0.00', billed: '0 capped days and 0 billed hours' } },
      { inputs: { h: 30, m: 0, first: 6.5, add: 3.25, cap: 28 }, expect: { fee: '$50.75', billed: '1 capped days and 6 billed hours' } },
      { inputs: { h: 1, m: 0 }, expect: { fee: '$6.50', billed: '0 capped days and 1 billed hours' } },
      { inputs: { h: 2, m: 1, first: 4, add: 2.5, cap: 9 }, expect: { fee: '$9.00', billed: '0 capped days and 3 billed hours' } },
      { inputs: { h: 50, m: 15, first: 5, add: 2, cap: 22.5 }, expect: { fee: '$54.00', billed: '2 capped days and 3 billed hours' } },
    ],
  },
  {
    slug: 'flight-block-time-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Travel arithmetic',
    title: 'Flight Block Time Calculator: Airborne Time and Local Arrival',
    h1: 'Flight Block Time Calculator',
    metaDescription: 'Estimate airborne time and block time from route distance and cruise speed, then the local arrival clock time across time zones.',
    about:
      'A schedule gives departure and arrival, but you may want to sanity-check a route yourself. Enter the distance in miles, the average speed in miles per hour, the minutes allowed for taxi, climb and approach, the departure clock time and the time zone shift from origin to destination. The calculator returns the airborne time, block time from pushback to gate, and the arrival time on the destination clock, with a note when it falls on another day. Winds are ignored, so use an average speed that already reflects them.',
    inputs: [
      whole('dist', 'Route distance (miles)', 2150, 1, 20000),
      whole('speed', 'Average ground speed (mph)', 500, 50, 1000),
      whole('allow', 'Taxi, climb and approach allowance (minutes)', 35, 0, 240),
      whole('dh', 'Departure hour (0 to 23)', 8, 0, 23),
      whole('dm', 'Departure minute (0 to 59)', 40, 0, 59),
      num('tz', 'Time zone shift, destination minus origin (hours)', -3, -12, 14),
    ],
    outputs: [out('arrive', 'Arrival clock time', true), out('day', 'Arrival date'), out('air', 'Airborne time'), out('block', 'Block time')],
    calculate: (i) => {
      const air = toD(i.dist).div(toD(i.speed)).mul(60).toDecimalPlaces(0, D.ROUND_HALF_UP);
      const block = air.plus(toD(i.allow));
      const t = toD(i.dh).mul(60).plus(toD(i.dm)).plus(block).plus(toD(i.tz).mul(60));
      return { arrive: clock(t), day: dayText(t.div(1440).floor()), air: hm(air), block: hm(block) };
    },
    formulaDescription:
      'Airborne minutes = distance ÷ speed × 60, rounded to whole minutes. Block = airborne + allowance. Arrival = departure minutes + block + zone shift × 60, shown modulo 24 hours with the day change.',
    workedExample:
      '2,150 miles at 500 mph is 4.3 hours, 258 minutes. Adding 35 minutes gives a block of 293 minutes (4 h 53 min). Leaving 08:40 and crossing 3 zones west arrives at 08:40 + 293 − 180 = 633 minutes, 10:33 local.',
    faq: [
      { question: 'Should the zone shift be negative going west?', answer: 'Yes, as the arrival zone clocks are behind. Going east it is positive.' },
      {
        question: 'Why is block time longer than flying time?',
        answer: 'Block time covers the taxi and manoeuvring on the ground as well as the airborne part.',
      },
      {
        question: 'How accurate is the speed figure?',
        answer: 'Headwinds and tailwinds change ground speed by tens of miles per hour. Use an average from similar flights.',
      },
    ],
    introOutputs: ['arrive'],
    scenarios: varied(
      'flight-block-time-calculator',
      7,
      [
        { name: 'dist', lo: 300, hi: 7800, step: 10 },
        { name: 'speed', lo: 380, hi: 560, step: 5 },
        { name: 'allow', lo: 20, hi: 60, step: 5 },
        { name: 'dh', lo: 0, hi: 23, step: 1 },
        { name: 'dm', lo: 0, hi: 55, step: 5 },
        { name: 'tz', lo: -8, hi: 9, step: 1 },
      ],
      [],
      (v) => `${v.dist} miles at ${v.speed}, zone ${v.tz}`,
    ),
    relatedSlugs: ['layover-time-calculator', 'utc-offset-time-converter-calculator', 'speed-distance-time-calculator'],
    checks: [
      { inputs: {}, expect: { arrive: '10:33', day: 'Same day', air: '4 h 18 min', block: '4 h 53 min' } },
      {
        inputs: { dist: 300, speed: 380, allow: 20, dh: 23, dm: 55, tz: 0 },
        expect: { arrive: '01:02', day: 'Next day', air: '0 h 47 min', block: '1 h 7 min' },
      },
      {
        inputs: { dist: 7800, speed: 545, allow: 45, dh: 22, dm: 10, tz: 9 },
        expect: { arrive: '22:14', day: 'Next day', air: '14 h 19 min', block: '15 h 4 min' },
      },
      {
        inputs: { dist: 5600, speed: 470, allow: 30, dh: 1, dm: 20, tz: -8 },
        expect: { arrive: '05:45', day: 'Same day', air: '11 h 55 min', block: '12 h 25 min' },
      },
      { inputs: { dist: 1, speed: 1000, allow: 0, dh: 0, dm: 0, tz: 14 }, expect: { arrive: '14:00', day: 'Same day', air: '0 h 0 min', block: '0 h 0 min' } },
    ],
  },
  {
    slug: 'speed-time-saved-calculator',
    category: 'everyday-life',
    tier: 3,
    subCluster: 'Travel arithmetic',
    title: 'Speed Time Saved Calculator: Is Going Faster Worth It?',
    h1: 'Speed Time Saved Calculator',
    metaDescription: 'Compare two travel speeds over the same distance to see the trip time at each and the minutes saved by going faster.',
    about:
      'Driving ten miles an hour faster feels like a big gain, but the minutes saved shrink as speed rises. Give a distance and two speeds in the same units. The page works out the time at each, the minutes saved by the faster one and the percentage of the trip time that disappears. Use it for cycling, running or any steady-speed journey, not only driving, and add any stops separately because they cost the same at either speed.',
    inputs: [
      num('dist', 'Distance (miles)', 140, 0.1, 1000000),
      num('slow', 'Slower speed (mph)', 65, 0.1, 10000),
      num('fast', 'Faster speed (mph)', 75, 0.1, 10000),
    ],
    outputs: [
      out('saved', 'Minutes saved', true),
      out('slowt', 'Time at the slower speed'),
      out('fastt', 'Time at the faster speed'),
      out('cut', 'Share of trip time removed'),
    ],
    calculate: (i) => {
      const dist = toD(i.dist);
      const slowMin = dist.div(toD(i.slow)).mul(60);
      const fastMin = dist.div(toD(i.fast)).mul(60);
      return { saved: fmtFixed(slowMin.minus(fastMin), 2), slowt: hm(slowMin), fastt: hm(fastMin), cut: pctOf(slowMin.minus(fastMin), slowMin) };
    },
    formulaDescription:
      'Time in minutes = distance ÷ speed × 60 at each speed. Saved = slower-speed time − faster-speed time. Share removed = saved ÷ slower-speed time.',
    workedExample:
      '140 miles at 65 mph takes 129.23 minutes (2 h 9 min); at 75 mph it takes 112 minutes (1 h 52 min). The faster pace saves 17.23 minutes, 13.33% of the trip time.',
    faq: [
      {
        question: 'Does it include fuel or safety?',
        answer: 'No. It only compares travel time. Higher speeds also use more fuel and may be above the legal limit.',
      },
      { question: 'Can I use kilometres?', answer: 'Yes, as long as distance and both speeds use the same unit, such as km and km/h.' },
      { question: 'Why are the savings small on short trips?', answer: 'The difference scales with distance, so a few miles save only seconds.' },
    ],
    introOutputs: ['saved'],
    scenarios: varied(
      'speed-time-saved-calculator',
      7,
      [
        { name: 'dist', lo: 12, hi: 2400, step: 1 },
        { name: 'slow', lo: 25, hi: 70, step: 1 },
        { name: 'fast', lo: 72, hi: 130, step: 1 },
      ],
      [],
      (v) => `${v.dist} miles, ${v.slow} versus ${v.fast}`,
    ),
    relatedSlugs: ['speed-distance-time-calculator', 'average-speed-calculator', 'road-trip-driving-time-calculator'],
    checks: [
      { inputs: {}, expect: { saved: '17.23', slowt: '2 h 9 min', fastt: '1 h 52 min', cut: '13.33%' } },
      { inputs: { dist: 12, slow: 30, fast: 60 }, expect: { saved: '12.00', slowt: '0 h 24 min', fastt: '0 h 12 min', cut: '50.00%' } },
      { inputs: { dist: 2400, slow: 50, fast: 120 }, expect: { saved: '1,680.00', slowt: '48 h 0 min', fastt: '20 h 0 min', cut: '58.33%' } },
      { inputs: { dist: 1, slow: 1, fast: 1 }, expect: { saved: '0.00', slowt: '1 h 0 min', fastt: '1 h 0 min', cut: '0.00%' } },
      { inputs: { dist: 88.5, slow: 61.5, fast: 48 }, expect: { saved: '-24.28', slowt: '1 h 26 min', fastt: '1 h 51 min', cut: '-28.13%' } },
    ],
  },

  // ================================================================ other
  {
    slug: 'unix-timestamp-converter-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Developer utilities',
    title: 'Unix Timestamp Converter: Epoch Seconds to a UTC Date',
    h1: 'Unix Timestamp Converter',
    metaDescription: 'Convert a Unix timestamp in seconds or milliseconds into a UTC calendar date, clock time and weekday using whole-day arithmetic.',
    about:
      'Logs, databases and APIs often store time as the count of seconds since 1 January 1970 UTC. Paste a timestamp, choose seconds or milliseconds and the page returns the calendar date, the time of day and the weekday in UTC. It splits the count into whole days and a remainder, then converts the day number to a civil date with integer rules, so it never depends on the clock of your device or on local time zones. Fractions of a second are dropped.',
    inputs: [
      num('ts', 'Timestamp', 1800000000, 0, 32503679999999),
      sel('unit', 'Unit', 's', [
        ['s', 'Seconds'],
        ['ms', 'Milliseconds'],
      ]),
    ],
    outputs: [out('date', 'UTC date', true), out('time', 'UTC time'), out('weekday', 'Weekday')],
    calculate: (i) => {
      const secs = (i.unit === 'ms' ? toD(i.ts).div(1000) : toD(i.ts)).floor();
      const days = secs.div(86400).floor();
      const rem = secs.minus(days.mul(86400));
      const z = days.plus(719468);
      const era = z.div(146097).floor();
      const doe = z.minus(era.mul(146097));
      const yoe = doe.minus(doe.div(1460).floor()).plus(doe.div(36524).floor()).minus(doe.div(146096).floor()).div(365).floor();
      const doy = doe.minus(yoe.mul(365).plus(yoe.div(4).floor()).minus(yoe.div(100).floor()));
      const mp = doy.mul(5).plus(2).div(153).floor();
      const day = doy.minus(mp.mul(153).plus(2).div(5).floor()).plus(1);
      const month = mp.lt(10) ? mp.plus(3) : mp.minus(9);
      const year = yoe.plus(era.mul(400)).plus(month.lte(2) ? 1 : 0);
      const hh = rem.div(3600).floor();
      const mm = rem.minus(hh.mul(3600)).div(60).floor();
      const ss = rem.minus(hh.mul(3600)).minus(mm.mul(60));
      return {
        date: `${year.toFixed(0).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`,
        time: `${pad2(hh)}:${pad2(mm)}:${pad2(ss)}`,
        weekday: WEEKDAYS[modD(days.plus(4), 7).toFixed(0)],
      };
    },
    formulaDescription:
      'Seconds = timestamp (or timestamp ÷ 1,000 for milliseconds, rounded down). Days = seconds ÷ 86,400 rounded down and the rest is the time of day. The day number is converted to year, month and day with the standard proleptic Gregorian integer algorithm. Day 0 was a Thursday.',
    workedExample:
      '1,800,000,000 seconds is 20,833 whole days (1,799,971,200 seconds) plus 28,800 seconds. Day 20,833 is 15 January 2027, and 28,800 seconds is 08:00:00, so the moment is Friday 15 January 2027 08:00:00 UTC.',
    faq: [
      {
        question: 'Seconds or milliseconds?',
        answer: 'Ten-digit values are almost always seconds today and thirteen-digit values are milliseconds. Pick the matching unit.',
      },
      {
        question: 'Does it apply my time zone?',
        answer: 'No. The answer is in UTC. Add your zone offset with the UTC offset converter if you need local time.',
      },
      { question: 'What about leap seconds?', answer: 'Unix time ignores them, and so does this page.' },
    ],
    introOutputs: ['date'],
    scenarios: [
      sc('0 seconds', { ts: 0, unit: 's' }),
      sc('951782400 seconds', { ts: 951782400, unit: 's' }),
      sc('1234567890123 milliseconds', { ts: 1234567890123, unit: 'ms' }),
      sc('2147483647 seconds', { ts: 2147483647, unit: 's' }),
      sc('4102444799 seconds', { ts: 4102444799, unit: 's' }),
      sc('1709251199999 milliseconds', { ts: 1709251199999, unit: 'ms' }),
    ],
    relatedSlugs: ['day-of-week-calculator', 'utc-offset-time-converter-calculator', 'day-of-year-calculator'],
    checks: [
      { inputs: {}, expect: { date: '2027-01-15', time: '08:00:00', weekday: 'Friday' } },
      { inputs: { ts: 0 }, expect: { date: '1970-01-01', time: '00:00:00', weekday: 'Thursday' } },
      { inputs: { ts: 951782400 }, expect: { date: '2000-02-29', time: '00:00:00', weekday: 'Tuesday' } },
      { inputs: { ts: 1234567890123, unit: 'ms' }, expect: { date: '2009-02-13', time: '23:31:30', weekday: 'Friday' } },
      { inputs: { ts: 2147483647 }, expect: { date: '2038-01-19', time: '03:14:07', weekday: 'Tuesday' } },
      { inputs: { ts: 4102444799 }, expect: { date: '2099-12-31', time: '23:59:59', weekday: 'Thursday' } },
      { inputs: { ts: 1709251199999, unit: 'ms' }, expect: { date: '2024-02-29', time: '23:59:59', weekday: 'Thursday' } },
      { inputs: { ts: 32503679999 }, expect: { date: '2999-12-31', time: '23:59:59', weekday: 'Tuesday' } },
    ],
  },
  {
    slug: 'elo-rating-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Games and ratings',
    title: 'Elo Rating Calculator: Expected Score and New Ratings',
    h1: 'Elo Rating Calculator',
    metaDescription: 'Calculate each player expected score from two Elo ratings and the new ratings after a win, draw or loss for a chosen K-factor.',
    about:
      'The Elo system turns a rating gap into an expected score between 0 and 1, then moves both ratings by how far the real result differs. Enter the two ratings, what happened to the first player and the K-factor, the largest swing one game can cause. The page shows the first players expected score as a percentage, both new ratings and the points exchanged. Organisations pick different K-factors, so use the one your league or club publishes.',
    inputs: [
      num('ra', 'Rating of player A', 1650, 0, 4000),
      num('rb', 'Rating of player B', 1580, 0, 4000),
      sel('res', 'Result for player A', 'win', [
        ['win', 'Win'],
        ['draw', 'Draw'],
        ['loss', 'Loss'],
      ]),
      num('k', 'K-factor', 24, 1, 100),
    ],
    outputs: [out('exp', 'Expected score of A', true), out('na', 'New rating of A'), out('nb', 'New rating of B'), out('chg', 'Points moved')],
    calculate: (i) => {
      const ra = toD(i.ra);
      const rb = toD(i.rb);
      const e = ONE.div(ONE.plus(D(10).pow(rb.minus(ra).div(400))));
      const s = i.res === 'win' ? ONE : i.res === 'draw' ? D('0.5') : ZERO;
      const delta = toD(i.k).mul(s.minus(e));
      return { exp: pctOf(e, ONE), na: fmtFixed(ra.plus(delta), 2), nb: fmtFixed(rb.minus(delta), 2), chg: signed(delta, 2) };
    },
    formulaDescription:
      'Expected score E = 1 ÷ (1 + 10^((B − A) ÷ 400)). New rating of A = A + K × (S − E), where S is 1 for a win, 0.5 for a draw and 0 for a loss. B moves by the opposite amount.',
    workedExample:
      'A (1650) beats B (1580) with K = 24. E = 1 ÷ (1 + 10^(−0.175)) = 0.5994, so A was expected to score 59.94%. The gain is 24 × (1 − 0.5994) = 9.61 points: A moves to 1,659.61 and B drops to 1,570.39.',
    faq: [
      {
        question: 'What does a 60% expected score mean?',
        answer: 'Over many games the stronger player would score about 0.60 points per game, counting a draw as half a point.',
      },
      { question: 'What K-factor should I use?', answer: 'Use the figure your league states. Larger values make ratings react faster to each game.' },
      { question: 'Do both players always move by the same amount?', answer: 'Yes in this simple form, which keeps the total rating of the pair unchanged.' },
    ],
    introOutputs: ['exp'],
    scenarios: varied(
      'elo-rating-calculator',
      7,
      [
        { name: 'ra', lo: 900, hi: 2700, step: 1 },
        { name: 'rb', lo: 900, hi: 2700, step: 1 },
        { name: 'k', lo: 10, hi: 40, step: 1 },
      ],
      [{ name: 'res', options: ['win', 'draw', 'loss'] }],
      (v) => `${v.ra} against ${v.rb}, ${v.res}`,
    ),
    relatedSlugs: ['winning-percentage-calculator', 'pythagorean-expectation-calculator', 'league-points-calculator'],
    checks: [
      { inputs: {}, expect: { exp: '59.94%', na: '1,659.61', nb: '1,570.39', chg: '+9.61' } },
      { inputs: { res: 'draw' }, expect: { exp: '59.94%', na: '1,647.61', nb: '1,582.39', chg: '-2.39' } },
      { inputs: { res: 'loss' }, expect: { exp: '59.94%', na: '1,635.61', nb: '1,594.39', chg: '-14.39' } },
      { inputs: { ra: 2400, rb: 1500, res: 'loss', k: 32 }, expect: { exp: '99.44%', na: '2,368.18', nb: '1,531.82', chg: '-31.82' } },
      { inputs: { ra: 1500, rb: 1500, res: 'win', k: 16 }, expect: { exp: '50.00%', na: '1,508.00', nb: '1,492.00', chg: '+8.00' } },
      { inputs: { ra: 0, rb: 4000, res: 'win', k: 100 }, expect: { exp: '0.00%', na: '100.00', nb: '3,900.00', chg: '+100.00' } },
    ],
  },
  {
    slug: 'battery-charge-time-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Everyday electronics',
    title: 'Battery Charge Time Calculator for Phones and Gadgets',
    h1: 'Battery Charge Time Calculator',
    metaDescription: 'Estimate how long a battery takes to charge from one level to another from its capacity, the charging current and efficiency.',
    about:
      'Manufacturers quote capacity in milliamp-hours and chargers in milliamps, so the time is a division once you allow for losses. Enter the battery capacity, the charge level you start at, the level you stop at, the current the charger supplies and an efficiency figure that covers heat and conversion losses. The result is the charge added, the time in hours and in hours and minutes. Real charging slows near full as the charger tapers, so the answer is a lower estimate for high targets.',
    inputs: [
      whole('cap', 'Battery capacity (mAh)', 4500, 50, 1000000),
      num('from', 'Start level (%)', 15, 0, 100),
      num('to', 'Target level (%)', 80, 0, 100),
      whole('cur', 'Charging current (mA)', 2000, 10, 1000000),
      num('eff', 'Charging efficiency (%)', 85, 10, 100),
    ],
    outputs: [out('time', 'Charging time', true), out('hours', 'Hours'), out('added', 'Charge added')],
    calculate: (i) => {
      const gap = toD(i.to).minus(toD(i.from));
      if (gap.lte(0)) return say(['time', 'hours', 'added'], 'The target level must be above the start level');
      const added = toD(i.cap).mul(gap).div(100);
      const hours = added.div(toD(i.cur).mul(toD(i.eff)).div(100));
      return { time: hm(hours.mul(60)), hours: fmtFixed(hours, 2), added: `${fmtFixed(added, 0)} mAh` };
    },
    formulaDescription:
      'Charge added = capacity × (target − start) ÷ 100. Effective current = charging current × efficiency ÷ 100. Time in hours = charge added ÷ effective current.',
    workedExample:
      'Going from 15% to 80% of 4,500 mAh adds 2,925 mAh. A 2,000 mA charger at 85% efficiency delivers 1,700 mA, so the time is 1.72 hours, which is 1 h 43 min.',
    faq: [
      {
        question: 'Why does the last 20% take longer?',
        answer: 'Most chargers reduce current as the cell fills. The estimate assumes a steady current, so treat it as optimistic for targets near 100%.',
      },
      { question: 'What efficiency should I enter?', answer: 'Between 80 and 90 percent is a common range for lithium cells with a decent charger.' },
      { question: 'Can I use ampere-hours?', answer: 'Multiply by 1,000 to get milliamp-hours first, and do the same for the charger current in amperes.' },
    ],
    introOutputs: ['time'],
    scenarios: varied(
      'battery-charge-time-calculator',
      7,
      [
        { name: 'cap', lo: 800, hi: 9800, step: 10 },
        { name: 'from', lo: 2, hi: 40, step: 1 },
        { name: 'to', lo: 55, hi: 100, step: 1 },
        { name: 'cur', lo: 500, hi: 3400, step: 50 },
        { name: 'eff', lo: 70, hi: 92, step: 1 },
      ],
      [],
      (v) => `${v.cap} mAh from ${v.from} to ${v.to} percent`,
    ),
    relatedSlugs: ['download-time-calculator', 'ohms-law-calculator', 'appliance-energy-cost-calculator'],
    checks: [
      { inputs: {}, expect: { time: '1 h 43 min', hours: '1.72', added: '2,925 mAh' } },
      { inputs: { cap: 3000, from: 0, to: 100, cur: 1500, eff: 90 }, expect: { time: '2 h 13 min', hours: '2.22', added: '3,000 mAh' } },
      {
        inputs: { cap: 800, from: 50, to: 50 },
        expect: {
          time: 'The target level must be above the start level',
          hours: 'The target level must be above the start level',
          added: 'The target level must be above the start level',
        },
      },
      { inputs: { cap: 9800, from: 2, to: 60, cur: 3400, eff: 70 }, expect: { time: '2 h 23 min', hours: '2.39', added: '5,684 mAh' } },
      { inputs: { cap: 50, from: 10, to: 20, cur: 1000000, eff: 100 }, expect: { time: '0 h 0 min', hours: '0.00', added: '5 mAh' } },
    ],
  },

  // ================================================================ sports
  {
    slug: 'cycling-speed-from-cadence-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Cycling',
    title: 'Cycling Speed from Cadence and Gearing Calculator',
    h1: 'Cycling Speed from Cadence Calculator',
    metaDescription:
      'Find bicycle speed from pedalling cadence, chainring and sprocket tooth counts and wheel circumference, plus the distance per pedal turn.',
    about:
      'Your speed on a bike follows from how fast you spin the pedals and how the gears turn that spin into wheel rotation. Enter the teeth on the front chainring and the rear sprocket, the rolling circumference of the wheel in millimetres and your cadence in revolutions per minute. The calculator gives the gear ratio, the distance rolled per pedal turn, called development, and the speed in kilometres and miles per hour. Compare gear combinations before you buy a new cassette.',
    inputs: [
      whole('front', 'Chainring teeth', 50, 10, 80),
      whole('rear', 'Rear sprocket teeth', 17, 5, 60),
      whole('circ', 'Wheel circumference (mm)', 2105, 800, 3000),
      num('rpm', 'Cadence (rpm)', 90, 1, 250),
    ],
    outputs: [out('kmh', 'Speed (km/h)', true), out('mph', 'Speed (mph)'), out('ratio', 'Gear ratio'), out('dev', 'Distance per pedal turn (m)')],
    calculate: (i) => {
      const ratio = toD(i.front).div(toD(i.rear));
      const dev = ratio.mul(toD(i.circ)).div(1000);
      const kmh = dev.mul(toD(i.rpm)).mul(60).div(1000);
      return { kmh: fmtFixed(kmh, 2), mph: fmtFixed(kmh.div('1.609344'), 2), ratio: fmtFixed(ratio, 3), dev: fmtFixed(dev, 2) };
    },
    formulaDescription:
      'Gear ratio = chainring teeth ÷ sprocket teeth. Development = ratio × circumference. Speed in km/h = development in metres × rpm × 60 ÷ 1,000. One mile is 1.609344 km.',
    workedExample:
      'A 50 tooth ring with a 17 tooth sprocket gives a ratio of 2.941. With a 2,105 mm wheel each pedal turn rolls 6.19 m, and at 90 rpm the speed is 6.19 × 90 × 60 ÷ 1,000 = 33.43 km/h, or 20.77 mph.',
    faq: [
      {
        question: 'Where do I find the wheel circumference?',
        answer: 'Roll the wheel one full turn on the floor and measure it, or use the tyre size chart. A 700x25 road wheel is about 2,105 mm.',
      },
      {
        question: 'Is this the same as gear inches?',
        answer: 'It is related. Gear inches multiply the ratio by wheel diameter in inches; development uses the circumference in metres.',
      },
      { question: 'Does it include slip or wind?', answer: 'No. It is the speed the gearing allows, not what a headwind or hill will let you hold.' },
    ],
    introOutputs: ['kmh'],
    scenarios: varied(
      'cycling-speed-from-cadence-calculator',
      7,
      [
        { name: 'front', lo: 28, hi: 56, step: 1 },
        { name: 'rear', lo: 11, hi: 34, step: 1 },
        { name: 'circ', lo: 1900, hi: 2290, step: 5 },
        { name: 'rpm', lo: 60, hi: 125, step: 1 },
      ],
      [],
      (v) => `${v.front}x${v.rear}, ${v.rpm} rpm`,
    ),
    relatedSlugs: ['gear-ratio-calculator', 'average-speed-calculator', 'climb-gradient-and-vam-calculator'],
    checks: [
      { inputs: {}, expect: { kmh: '33.43', mph: '20.77', ratio: '2.941', dev: '6.19' } },
      { inputs: { front: 39, rear: 25, circ: 2136, rpm: 70 }, expect: { kmh: '14.00', mph: '8.70', ratio: '1.560', dev: '3.33' } },
      { inputs: { front: 53, rear: 11, circ: 2096, rpm: 110 }, expect: { kmh: '66.65', mph: '41.42', ratio: '4.818', dev: '10.10' } },
      { inputs: { front: 10, rear: 60, circ: 800, rpm: 1 }, expect: { kmh: '0.01', mph: '0.00', ratio: '0.167', dev: '0.13' } },
      { inputs: { front: 34, rear: 34, circ: 2290, rpm: 85 }, expect: { kmh: '11.68', mph: '7.26', ratio: '1.000', dev: '2.29' } },
    ],
  },
  {
    slug: 'swimming-pace-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Swimming',
    title: 'Swimming Pace Calculator per 100 Metres and per Length',
    h1: 'Swimming Pace Calculator',
    metaDescription: 'Turn a swim distance and total time into pace per 100 metres, pace per pool length, speed in metres per second and number of lengths.',
    about:
      'Swim sets are written per 100 metres, but a stopwatch gives you the whole session. Enter the distance covered, the total time in minutes and seconds and the length of the pool. The page returns the pace per 100 metres, the average time for each length, the speed in metres per second and how many lengths you swam. It suits steady swims; if you rested between repeats, enter only the swimming time for an honest pace.',
    inputs: [
      whole('dist', 'Distance swum (metres)', 1500, 25, 100000),
      whole('mm', 'Minutes', 24, 0, 2000),
      num('ss', 'Seconds', 36, 0, 59.9),
      whole('pool', 'Pool length (metres)', 25, 10, 100),
    ],
    outputs: [out('p100', 'Pace per 100 m', true), out('plen', 'Time per length'), out('ms', 'Speed (m/s)'), out('lens', 'Lengths swum')],
    calculate: (i) => {
      const total = toD(i.mm).mul(60).plus(toD(i.ss));
      if (total.lte(0)) return say(['p100', 'plen', 'ms', 'lens'], 'Enter a time above zero');
      const dist = toD(i.dist);
      const lens = dist.div(toD(i.pool));
      return { p100: clockSec(total.div(dist).mul(100)), plen: clockSec(total.div(lens)), ms: fmtFixed(dist.div(total), 2), lens: fmtNumber(lens, 2) };
    },
    formulaDescription:
      'Total seconds = minutes × 60 + seconds. Pace per 100 m = total ÷ distance × 100. Lengths = distance ÷ pool length. Time per length = total ÷ lengths. Speed = distance ÷ total seconds.',
    workedExample:
      '1,500 m in 24:36 is 1,476 seconds. Pace per 100 m is 1,476 ÷ 1,500 × 100 = 98.4 s, or 1:38.4. In a 25 m pool that is 60 lengths of 24.6 s each, at 1.02 m/s.',
    faq: [
      { question: 'Why do I need the pool length?', answer: 'Only for the per-length lines. The pace per 100 m depends on distance and time alone.' },
      {
        question: 'Is a yard pool the same?',
        answer: 'Enter yards for the distance and pool length and read the pace per 100 yards, though the label says metres.',
      },
      { question: 'Should turns count?', answer: 'Yes, they are part of the time. Pushing off the wall makes pool pace faster than open water pace.' },
    ],
    introOutputs: ['p100'],
    scenarios: varied(
      'swimming-pace-calculator',
      7,
      [
        { name: 'dist', lo: 200, hi: 4000, step: 25 },
        { name: 'mm', lo: 4, hi: 85, step: 1 },
        { name: 'ss', lo: 0, hi: 58, step: 1 },
        { name: 'pool', lo: 20, hi: 50, step: 5 },
      ],
      [],
      (v) => `${v.dist} m in ${v.mm}:${String(v.ss).padStart(2, '0')}`,
    ),
    relatedSlugs: ['running-pace-calculator', 'track-lap-time-calculator', 'rowing-split-calculator'],
    checks: [
      { inputs: {}, expect: { p100: '1:38.4', plen: '0:24.6', ms: '1.02', lens: '60' } },
      { inputs: { dist: 100, mm: 1, ss: 30, pool: 50 }, expect: { p100: '1:30.0', plen: '0:45.0', ms: '1.11', lens: '2' } },
      { inputs: { dist: 3800, mm: 70, ss: 5.5, pool: 25 }, expect: { p100: '1:50.7', plen: '0:27.7', ms: '0.90', lens: '152' } },
      {
        inputs: { dist: 400, mm: 0, ss: 0 },
        expect: { p100: 'Enter a time above zero', plen: 'Enter a time above zero', ms: 'Enter a time above zero', lens: 'Enter a time above zero' },
      },
      { inputs: { dist: 750, mm: 13, ss: 59.9, pool: 20 }, expect: { p100: '1:52.0', plen: '0:22.4', ms: '0.89', lens: '37.5' } },
      { inputs: { dist: 25, mm: 0, ss: 14, pool: 10 }, expect: { p100: '0:56.0', plen: '0:05.6', ms: '1.79', lens: '2.5' } },
    ],
  },
  {
    slug: 'negative-split-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Running',
    title: 'Negative Split Calculator: Plan a Faster Second Half',
    h1: 'Negative Split Calculator',
    metaDescription: 'Plan a run where the second half is quicker than the first: paces per kilometre, halfway time and finish from a goal time.',
    about:
      'Finishing the back half of a race quicker than the front half is called a negative split. Type the course length in kilometres, the finishing clock you are chasing and by how many seconds per kilometre the second half should beat the first. Two constant speeds are solved so the halves average out to the goal. You get the opening speed, the closing speed, the time to be showing at the midpoint and the flat average. Hills, wind and tiredness are outside the model.',
    inputs: [
      num('dist', 'Race distance (km)', 10, 1, 1000),
      whole('mm', 'Goal time, minutes', 47, 0, 5000),
      num('ss', 'Goal time, seconds', 30, 0, 59.9),
      num('gain', 'Second half faster by (seconds per km)', 6, 0, 120),
    ],
    outputs: [
      out('first', 'First-half pace per km', true),
      out('second', 'Second-half pace per km'),
      out('half', 'Time at halfway'),
      out('avg', 'Average pace per km'),
    ],
    calculate: (i) => {
      const dist = toD(i.dist);
      const total = toD(i.mm).mul(60).plus(toD(i.ss));
      const avg = total.div(dist);
      const gain = toD(i.gain);
      const p1 = avg.plus(gain.div(2));
      const p2 = avg.minus(gain.div(2));
      if (total.lte(0) || p2.lte(0)) return say(['first', 'second', 'half', 'avg'], 'Enter a goal time above zero and a smaller gain');
      return { first: clockSec(p1, 0), second: clockSec(p2, 0), half: clockSec(p1.mul(dist).div(2), 0), avg: clockSec(avg, 0) };
    },
    formulaDescription:
      'Average pace = goal time ÷ distance. With the second half g seconds per km faster, the first-half pace is average + g ÷ 2 and the second-half pace is average − g ÷ 2. Halfway time = first-half pace × distance ÷ 2.',
    workedExample:
      '10 km in 47:30 (2,850 s) averages 285 s per km. With a 6 s per km gain the halves run at 288 s (4:48) and 282 s (4:42). Halfway at 5 km the clock reads 5 × 288 = 1,440 s, which is 24:00.',
    faq: [
      {
        question: 'How big a gain is sensible?',
        answer: 'A few seconds per kilometre is typical. Large gains need a very cautious start and are harder to execute.',
      },
      {
        question: 'Does the pace shift suddenly at halfway?',
        answer: 'In this model, yes. In a race you would ease across the middle; the two paces describe each half on average.',
      },
      { question: 'Can I use miles?', answer: 'Yes. Enter the distance in miles and read the paces as seconds per mile.' },
    ],
    introOutputs: ['first'],
    scenarios: varied(
      'negative-split-calculator',
      7,
      [
        { name: 'dist', lo: 5, hi: 42, step: 0.5 },
        { name: 'mm', lo: 20, hi: 238, step: 1 },
        { name: 'ss', lo: 0, hi: 58, step: 1 },
        { name: 'gain', lo: 2, hi: 14, step: 1 },
      ],
      [],
      (v) => `goal ${v.mm}m${String(v.ss).padStart(2, '0')}s, quicker by ${v.gain}`,
    ).slice(0, 5),
    relatedSlugs: ['running-pace-calculator', 'race-time-predictor-calculator', 'track-lap-time-calculator'],
    checks: [
      { inputs: {}, expect: { first: '4:48', second: '4:42', half: '24:00', avg: '4:45' } },
      { inputs: { dist: 21.1, mm: 100, ss: 0, gain: 10 }, expect: { first: '4:49', second: '4:39', half: '50:53', avg: '4:44' } },
      { inputs: { dist: 42.2, mm: 215, ss: 30, gain: 4 }, expect: { first: '5:08', second: '5:04', half: '1:48:27', avg: '5:06' } },
      {
        inputs: { dist: 5, mm: 0, ss: 10, gain: 60 },
        expect: {
          first: 'Enter a goal time above zero and a smaller gain',
          second: 'Enter a goal time above zero and a smaller gain',
          half: 'Enter a goal time above zero and a smaller gain',
          avg: 'Enter a goal time above zero and a smaller gain',
        },
      },
      { inputs: { dist: 5, mm: 20, ss: 0, gain: 0 }, expect: { first: '4:00', second: '4:00', half: '10:00', avg: '4:00' } },
      {
        inputs: { dist: 1, mm: 0, ss: 0, gain: 0 },
        expect: {
          first: 'Enter a goal time above zero and a smaller gain',
          second: 'Enter a goal time above zero and a smaller gain',
          half: 'Enter a goal time above zero and a smaller gain',
          avg: 'Enter a goal time above zero and a smaller gain',
        },
      },
    ],
  },
  {
    slug: 'track-lap-time-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Running',
    title: 'Track Lap Time Calculator: Laps and Lap Time for a Goal',
    h1: 'Track Lap Time Calculator',
    metaDescription: 'Given a distance, a track length and a target time, find the time per lap, the number of laps and the pace per kilometre.',
    about:
      'Training on an athletics track means counting laps and glancing at a watch. Enter the distance you plan to run, the length of one lap, usually 400 metres, and the finishing time you want. The calculator returns how many laps that is, the target time for every lap and the equivalent pace per kilometre. Lane choice changes the real distance of a lap, so inner-lane and outer-lane runners may want to adjust the lap length they enter.',
    inputs: [
      whole('dist', 'Distance (metres)', 5000, 100, 100000),
      whole('lap', 'Lap length (metres)', 400, 100, 1000),
      whole('mm', 'Target time, minutes', 19, 0, 2000),
      num('ss', 'Target time, seconds', 40, 0, 59.9),
    ],
    outputs: [out('lap', 'Time per lap', true), out('laps', 'Laps'), out('pk', 'Pace per km'), out('p100', 'Time per 100 m')],
    calculate: (i) => {
      const total = toD(i.mm).mul(60).plus(toD(i.ss));
      if (total.lte(0)) return say(['lap', 'laps', 'pk', 'p100'], 'Enter a time above zero');
      const dist = toD(i.dist);
      const laps = dist.div(toD(i.lap));
      return { lap: clockSec(total.div(laps)), laps: fmtNumber(laps, 2), pk: clockSec(total.div(dist).mul(1000)), p100: clockSec(total.div(dist).mul(100)) };
    },
    formulaDescription:
      'Laps = distance ÷ lap length. Time per lap = target time ÷ laps. Pace per km = target time ÷ distance × 1,000, and per 100 m is target time ÷ distance × 100.',
    workedExample:
      '5,000 m on a 400 m track is 12.5 laps. A 19:40 target (1,180 s) means 94.4 s per lap, 1:34.4. The pace is 236 s per km, 3:56.0, and 23.6 s per 100 m.',
    faq: [
      {
        question: 'What if the distance is not a whole number of laps?',
        answer: 'The laps figure keeps the fraction, so 12.5 laps means twelve and a half. Start at the matching stagger.',
      },
      { question: 'Do outer lanes add distance?', answer: 'Yes, a little on each bend. For precision enter a longer lap length for the lane you use.' },
      { question: 'Can I use it for the mile?', answer: 'Yes. Enter 1,609 metres and the laps come to about 4.02.' },
    ],
    introOutputs: ['lap'],
    scenarios: varied(
      'track-lap-time-calculator',
      7,
      [
        { name: 'dist', lo: 800, hi: 12000, step: 100 },
        { name: 'lap', lo: 200, hi: 500, step: 50 },
        { name: 'mm', lo: 2, hi: 60, step: 1 },
        { name: 'ss', lo: 0, hi: 58, step: 1 },
      ],
      [],
      (v) => `${v.dist} m, ${v.lap} m laps, ${v.mm}:${String(v.ss).padStart(2, '0')}`,
    ),
    relatedSlugs: ['running-pace-calculator', 'negative-split-calculator', 'swimming-pace-calculator'],
    checks: [
      { inputs: {}, expect: { lap: '1:34.4', laps: '12.5', pk: '3:56.0', p100: '0:23.6' } },
      { inputs: { dist: 800, lap: 400, mm: 2, ss: 5 }, expect: { lap: '1:02.5', laps: '2', pk: '2:36.3', p100: '0:15.6' } },
      { inputs: { dist: 1609, lap: 400, mm: 5, ss: 30.5 }, expect: { lap: '1:22.2', laps: '4.02', pk: '3:25.4', p100: '0:20.5' } },
      { inputs: { dist: 10000, lap: 250, mm: 60, ss: 0 }, expect: { lap: '1:30.0', laps: '40', pk: '6:00.0', p100: '0:36.0' } },
      {
        inputs: { dist: 1500, lap: 400, mm: 0, ss: 0 },
        expect: { lap: 'Enter a time above zero', laps: 'Enter a time above zero', pk: 'Enter a time above zero', p100: 'Enter a time above zero' },
      },
      { inputs: { dist: 12000, lap: 500, mm: 62, ss: 17 }, expect: { lap: '2:35.7', laps: '24', pk: '5:11.4', p100: '0:31.1' } },
    ],
  },
  {
    slug: 'rowing-split-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Rowing',
    title: 'Rowing Split Calculator: 500 m Split, Watts and Speed',
    h1: 'Rowing Split Calculator',
    metaDescription: 'Convert a rowing distance and time into the split per 500 metres, the power in watts from the ergometer formula and speed.',
    about:
      'Rowing machines display a split, the time taken for 500 metres, rather than a speed. Enter the distance of your piece and its time in minutes and seconds with a decimal for tenths. The page gives the average split, the speed in metres per second and the power implied by the standard ergometer relation between pace and watts. Power rises with the cube of speed, so a few seconds off a split is a big jump in watts. Machine readouts may differ slightly from the formula.',
    inputs: [whole('dist', 'Distance (metres)', 2000, 100, 100000), whole('mm', 'Minutes', 7, 0, 2000), num('ss', 'Seconds', 5.4, 0, 59.9)],
    outputs: [out('split', 'Split per 500 m', true), out('watts', 'Power (watts)'), out('ms', 'Speed (m/s)')],
    calculate: (i) => {
      const total = toD(i.mm).mul(60).plus(toD(i.ss));
      if (total.lte(0)) return say(['split', 'watts', 'ms'], 'Enter a time above zero');
      const dist = toD(i.dist);
      const secPerMetre = total.div(dist);
      const watts = D('2.8').div(secPerMetre.pow(3));
      return { split: clockSec(secPerMetre.mul(500)), watts: fmtFixed(watts, 1), ms: fmtFixed(dist.div(total), 2) };
    },
    formulaDescription:
      'Split = total seconds ÷ distance × 500. With pace p in seconds per metre, power in watts = 2.80 ÷ p³. Speed = distance ÷ total seconds.',
    workedExample:
      '2,000 m in 7:05.4 is 425.4 s. The split is 425.4 ÷ 2,000 × 500 = 106.35 s, shown as 1:46.4. The pace is 0.2127 s per metre, so power is 2.80 ÷ 0.2127³ = 291.0 W, at 4.70 m/s.',
    faq: [
      {
        question: 'Is the wattage exact?',
        answer: 'It is the usual published conversion between pace and power. Different machines and settings can show slightly different numbers.',
      },
      {
        question: 'Why does power change so fast with pace?',
        answer: 'Drag grows with the cube of speed, so 2 percent faster needs about 6 percent more watts.',
      },
      { question: 'Can I enter a split directly?', answer: 'Enter 500 metres and the time for that distance to see the same split and watts.' },
    ],
    introOutputs: ['split'],
    scenarios: varied(
      'rowing-split-calculator',
      7,
      [
        { name: 'dist', lo: 500, hi: 10000, step: 100 },
        { name: 'mm', lo: 1, hi: 42, step: 1 },
        { name: 'ss', lo: 0.5, hi: 58.5, step: 0.5 },
      ],
      [],
      (v) => `${v.dist} m in ${v.mm}:${String(v.ss).padStart(4, '0')}`,
    ),
    relatedSlugs: ['swimming-pace-calculator', 'running-pace-calculator', 'cycling-speed-from-cadence-calculator'],
    checks: [
      { inputs: {}, expect: { split: '1:46.4', watts: '291.0', ms: '4.70' } },
      { inputs: { dist: 500, mm: 1, ss: 40 }, expect: { split: '1:40.0', watts: '350.0', ms: '5.00' } },
      { inputs: { dist: 6000, mm: 24, ss: 0 }, expect: { split: '2:00.0', watts: '202.5', ms: '4.17' } },
      { inputs: { dist: 10000, mm: 41, ss: 58.5 }, expect: { split: '2:05.9', watts: '175.3', ms: '3.97' } },
      { inputs: { dist: 2000, mm: 0, ss: 0 }, expect: { split: 'Enter a time above zero', watts: 'Enter a time above zero', ms: 'Enter a time above zero' } },
    ],
  },
  {
    slug: 'climb-gradient-and-vam-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Cycling',
    title: 'Climb Gradient and VAM Calculator for Hill Climbs',
    h1: 'Climb Gradient and VAM Calculator',
    metaDescription: 'From elevation gain, road distance and time, find the average gradient, vertical ascent speed (VAM) and climbing speed along the road.',
    about:
      'Cyclists and hill runners describe a climb by its steepness and by how quickly they gain height. Enter the elevation gained in metres, the distance along the road in kilometres and the time in minutes and seconds. The calculator converts road distance to horizontal distance, returns the average gradient as a percentage, the vertical metres gained per hour, known as VAM, and the speed along the road. It treats the climb as one straight slope, so a ramp in the middle hides inside the average.',
    inputs: [
      num('gain', 'Elevation gain (m)', 640, 1, 10000),
      num('dist', 'Road distance (km)', 8.5, 0.1, 1000),
      whole('mm', 'Minutes', 52, 0, 2000),
      num('ss', 'Seconds', 30, 0, 59.9),
    ],
    outputs: [out('grade', 'Average gradient', true), out('vam', 'Vertical speed (m per hour)'), out('speed', 'Speed along the road (km/h)')],
    calculate: (i) => {
      const gain = toD(i.gain);
      const road = toD(i.dist).mul(1000);
      const total = toD(i.mm).mul(60).plus(toD(i.ss));
      if (gain.gte(road)) return say(['grade', 'vam', 'speed'], 'The gain must be smaller than the road distance');
      if (total.lte(0)) return say(['grade', 'vam', 'speed'], 'Enter a time above zero');
      const run = road.pow(2).minus(gain.pow(2)).sqrt();
      const hours = total.div(3600);
      return { grade: `${fmtFixed(gain.div(run).mul(100), 2)}%`, vam: fmtFixed(gain.div(hours), 0), speed: fmtFixed(toD(i.dist).div(hours), 2) };
    },
    formulaDescription:
      'Horizontal run = √(road² − gain²), both in metres. Gradient = gain ÷ run × 100. VAM = gain ÷ hours. Speed = road distance in km ÷ hours.',
    workedExample:
      '640 m of gain over 8.5 km of road: the run is √(8,500² − 640²) = 8,476.1 m, so the gradient is 7.55%. In 52:30 (0.875 h) VAM is 640 ÷ 0.875 = 731 m per hour and the speed is 9.71 km/h.',
    faq: [
      {
        question: 'Is gradient measured on the road or the map?',
        answer: 'By convention on the horizontal run, which is what this page uses after converting the road distance.',
      },
      { question: 'What is a good VAM?', answer: 'It depends on the rider and climb length. Use it to compare your own efforts on similar climbs.' },
      { question: 'Do I need exact elevation?', answer: 'Small errors in the gain move the gradient directly, so use a reliable altimeter or a map figure.' },
    ],
    introOutputs: ['grade'],
    scenarios: varied(
      'climb-gradient-and-vam-calculator',
      7,
      [
        { name: 'gain', lo: 120, hi: 1800, step: 5 },
        { name: 'dist', lo: 3, hi: 22, step: 0.1 },
        { name: 'mm', lo: 12, hi: 118, step: 1 },
        { name: 'ss', lo: 0, hi: 58, step: 1 },
      ],
      [],
      (v) => `${v.gain} m up over ${v.dist} km`,
    ),
    relatedSlugs: ['cycling-speed-from-cadence-calculator', 'average-speed-calculator', 'running-pace-calculator'],
    checks: [
      { inputs: {}, expect: { grade: '7.55%', vam: '731', speed: '9.71' } },
      { inputs: { gain: 100, dist: 1, mm: 10, ss: 0 }, expect: { grade: '10.05%', vam: '600', speed: '6.00' } },
      { inputs: { gain: 1800, dist: 22, mm: 118, ss: 0 }, expect: { grade: '8.21%', vam: '915', speed: '11.19' } },
      {
        inputs: { gain: 1000, dist: 1, mm: 10, ss: 0 },
        expect: {
          grade: 'The gain must be smaller than the road distance',
          vam: 'The gain must be smaller than the road distance',
          speed: 'The gain must be smaller than the road distance',
        },
      },
      {
        inputs: { gain: 300, dist: 5, mm: 0, ss: 0 },
        expect: { grade: 'Enter a time above zero', vam: 'Enter a time above zero', speed: 'Enter a time above zero' },
      },
    ],
  },
  {
    slug: 'tennis-serve-points-won-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Racket sports',
    title: 'Tennis Serve Points Won Calculator: First and Second Serve',
    h1: 'Tennis Serve Points Won Calculator',
    metaDescription: 'Work out first-serve percentage, points won behind the first and second serve, and total service points won from match counts.',
    about:
      'Match statistics list serve numbers as counts, and the percentages that coaches use take a little work. Enter the number of service points played, how many first serves landed in, the points won after a first serve and the points won after a second serve. The calculator returns first-serve percentage, points won on each serve and the share of all service points won. It checks that your counts fit together, because points won cannot exceed points played.',
    inputs: [
      whole('sp', 'Service points played', 78, 1, 1000),
      whole('fin', 'First serves in', 49, 0, 1000),
      whole('w1', 'Points won when the first serve was in', 36, 0, 1000),
      whole('w2', 'Points won on second serve', 15, 0, 1000),
    ],
    outputs: [
      out('total', 'Service points won', true),
      out('first', 'First serve in'),
      out('w1p', 'Won behind first serve'),
      out('w2p', 'Won behind second serve'),
    ],
    calculate: (i) => {
      const sp = toD(i.sp);
      const fin = toD(i.fin);
      const second = sp.minus(fin);
      const w1 = toD(i.w1);
      const w2 = toD(i.w2);
      if (fin.gt(sp) || w1.gt(fin) || w2.gt(second)) return say(['total', 'first', 'w1p', 'w2p'], 'Points won cannot exceed the serves they came from');
      return { total: pctOf(w1.plus(w2), sp), first: pctOf(fin, sp), w1p: pctOf(w1, fin), w2p: pctOf(w2, second) };
    },
    formulaDescription:
      'First serve in % = first serves in ÷ service points. Second serves = service points − first serves in. Won on first = points won ÷ first serves in. Total won = (won on first + won on second) ÷ service points.',
    workedExample:
      'Of 78 service points, 49 first serves went in (62.82%), leaving 29 second serves. Winning 36 and 15 of them gives 73.47% behind the first serve, 51.72% behind the second and 51 ÷ 78 = 65.38% overall.',
    faq: [
      { question: 'Do double faults count as second serves?', answer: 'Yes. A point lost on a double fault is a second-serve point not won.' },
      {
        question: 'What counts as the second serve count?',
        answer: 'Service points minus first serves in, since every missed first serve brings a second one.',
      },
      { question: 'Why does it show n/a?', answer: 'A percentage behind a serve that never happened has no denominator, so it is reported as not available.' },
    ],
    introOutputs: ['total'],
    scenarios: [
      sc('41 points, 27 first serves in', { sp: 41, fin: 27, w1: 21, w2: 6 }),
      sc('96 points, 58 first serves in', { sp: 96, fin: 58, w1: 40, w2: 21 }),
      sc('64 points, 44 first serves in', { sp: 64, fin: 44, w1: 31, w2: 9 }),
      sc('112 points, 61 first serves in', { sp: 112, fin: 61, w1: 45, w2: 29 }),
      sc('35 points, 19 first serves in', { sp: 35, fin: 19, w1: 12, w2: 7 }),
      sc('87 points, 52 first serves in', { sp: 87, fin: 52, w1: 38, w2: 18 }),
    ],
    relatedSlugs: ['winning-percentage-calculator', 'volleyball-hitting-percentage-calculator', 'elo-rating-calculator'],
    checks: [
      { inputs: {}, expect: { total: '65.38%', first: '62.82%', w1p: '73.47%', w2p: '51.72%' } },
      { inputs: { sp: 41, fin: 27, w1: 21, w2: 6 }, expect: { total: '65.85%', first: '65.85%', w1p: '77.78%', w2p: '42.86%' } },
      { inputs: { sp: 10, fin: 10, w1: 7, w2: 0 }, expect: { total: '70.00%', first: '100.00%', w1p: '70.00%', w2p: 'n/a' } },
      { inputs: { sp: 10, fin: 0, w1: 0, w2: 4 }, expect: { total: '40.00%', first: '0.00%', w1p: 'n/a', w2p: '40.00%' } },
      {
        inputs: { sp: 10, fin: 5, w1: 6, w2: 1 },
        expect: {
          total: 'Points won cannot exceed the serves they came from',
          first: 'Points won cannot exceed the serves they came from',
          w1p: 'Points won cannot exceed the serves they came from',
          w2p: 'Points won cannot exceed the serves they came from',
        },
      },
      { inputs: { sp: 1, fin: 0, w1: 0, w2: 0 }, expect: { total: '0.00%', first: '0.00%', w1p: 'n/a', w2p: '0.00%' } },
    ],
  },
  {
    slug: 'volleyball-hitting-percentage-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Racket sports',
    title: 'Volleyball Hitting Percentage Calculator (Attack Efficiency)',
    h1: 'Volleyball Hitting Percentage Calculator',
    metaDescription: 'Compute hitting percentage from kills, attack errors and total attempts, plus the kill rate and error rate behind it.',
    about:
      'Volleyball box scores list kills, errors and attempts, and the standard measure of an attacker is hitting percentage. Enter the kills, the attack errors and the total attempts. The page subtracts errors from kills, divides by attempts and shows the result as a decimal such as 0.323, alongside the kill percentage and error percentage. A result can be negative when errors outnumber kills. Blocked attacks are normally counted as errors by the scorer.',
    inputs: [whole('k', 'Kills', 14, 0, 10000), whole('e', 'Attack errors', 4, 0, 10000), whole('a', 'Total attempts', 31, 1, 10000)],
    outputs: [out('hit', 'Hitting percentage', true), out('killp', 'Kill percentage'), out('errp', 'Error percentage')],
    calculate: (i) => {
      const k = toD(i.k);
      const e = toD(i.e);
      const a = toD(i.a);
      if (k.plus(e).gt(a)) return say(['hit', 'killp', 'errp'], 'Kills plus errors cannot exceed attempts');
      return { hit: fmtFixed(k.minus(e).div(a), 3), killp: pctOf(k, a), errp: pctOf(e, a) };
    },
    formulaDescription:
      'Hitting percentage = (kills − errors) ÷ total attempts, shown as a decimal. Kill percentage = kills ÷ attempts and error percentage = errors ÷ attempts.',
    workedExample: '14 kills and 4 errors in 31 attempts: (14 − 4) ÷ 31 = 0.323. The kill percentage is 45.16% and the error percentage is 12.90%.',
    faq: [
      {
        question: 'What is a good hitting percentage?',
        answer: 'Above 0.300 is generally strong at high levels, and 0.200 is a common benchmark. It varies by position and level.',
      },
      { question: 'Can it be negative?', answer: 'Yes. If errors exceed kills the result is below zero.' },
      { question: 'Are attempts the same as swings?', answer: 'Attempts include kills, errors and attacks that were defended and stayed in play.' },
    ],
    introOutputs: ['hit'],
    scenarios: [
      sc('22 kills, 6 errors, 49 attempts', { k: 22, e: 6, a: 49 }),
      sc('9 kills, 7 errors, 33 attempts', { k: 9, e: 7, a: 33 }),
      sc('31 kills, 8 errors, 64 attempts', { k: 31, e: 8, a: 64 }),
      sc('5 kills, 1 error, 12 attempts', { k: 5, e: 1, a: 12 }),
      sc('17 kills, 12 errors, 52 attempts', { k: 17, e: 12, a: 52 }),
      sc('26 kills, 3 errors, 55 attempts', { k: 26, e: 3, a: 55 }),
    ],
    relatedSlugs: ['tennis-serve-points-won-calculator', 'effective-field-goal-percentage-calculator', 'winning-percentage-calculator'],
    checks: [
      { inputs: {}, expect: { hit: '0.323', killp: '45.16%', errp: '12.90%' } },
      { inputs: { k: 9, e: 7, a: 33 }, expect: { hit: '0.061', killp: '27.27%', errp: '21.21%' } },
      { inputs: { k: 0, e: 5, a: 5 }, expect: { hit: '-1.000', killp: '0.00%', errp: '100.00%' } },
      {
        inputs: { k: 10, e: 5, a: 14 },
        expect: {
          hit: 'Kills plus errors cannot exceed attempts',
          killp: 'Kills plus errors cannot exceed attempts',
          errp: 'Kills plus errors cannot exceed attempts',
        },
      },
      { inputs: { k: 0, e: 0, a: 1 }, expect: { hit: '0.000', killp: '0.00%', errp: '0.00%' } },
      { inputs: { k: 31, e: 8, a: 64 }, expect: { hit: '0.359', killp: '48.44%', errp: '12.50%' } },
    ],
  },
  {
    slug: 'golf-net-score-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Golf',
    title: 'Golf Net Score Calculator: Gross Score Minus Handicap',
    h1: 'Golf Net Score Calculator',
    metaDescription: 'Subtract a course handicap from a gross score for an 18 hole round and see the net score and how far it is from par.',
    about:
      'In a handicap competition the number that counts is the net score, your strokes minus the shots your handicap gives you. Enter your gross total, the course handicap you were given for that day and the par of the course. The result shows the net score, the net score against par, the gross score against par and the average strokes per hole. Use the course handicap on your card, not the index, since it already accounts for the tees played.',
    inputs: [
      whole('gross', 'Gross strokes for 18 holes', 94, 18, 250),
      whole('hcp', 'Course handicap', 18, 0, 54),
      whole('par', 'Par of the course', 72, 54, 80),
    ],
    outputs: [
      out('net', 'Net score', true),
      out('netpar', 'Net against par'),
      out('grosspar', 'Gross against par'),
      out('perhole', 'Strokes per hole (gross)'),
    ],
    calculate: (i) => {
      const gross = toD(i.gross);
      const net = gross.minus(toD(i.hcp));
      const par = toD(i.par);
      const toPar = (x: Dec): string => (x.isZero() ? 'Even' : signed(x, 0));
      return { net: fmtFixed(net, 0), netpar: toPar(net.minus(par)), grosspar: toPar(gross.minus(par)), perhole: fmtFixed(gross.div(18), 2) };
    },
    formulaDescription: 'Net score = gross strokes − course handicap. Against par = score − par. Strokes per hole = gross ÷ 18.',
    workedExample: 'A gross 94 with a course handicap of 18 gives a net 76. On a par 72 course that is +4 net and +22 gross, at 5.22 strokes per hole.',
    faq: [
      {
        question: 'Is the handicap index the same as the course handicap?',
        answer: 'No. The course handicap adjusts your index for the difficulty of the tees and course, so use that figure.',
      },
      {
        question: 'Does this follow competition caps on a hole score?',
        answer: 'No. It uses your total, so apply any per-hole maximum before adding your strokes.',
      },
      {
        question: 'What about Stableford?',
        answer: 'Stableford scores each hole on its own and needs hole by hole data, which this total-score page does not use.',
      },
    ],
    introOutputs: ['net'],
    scenarios: [
      sc('gross 81, handicap 9, par 71', { gross: 81, hcp: 9, par: 71 }),
      sc('gross 103, handicap 27, par 72', { gross: 103, hcp: 27, par: 72 }),
      sc('gross 76, handicap 4, par 70', { gross: 76, hcp: 4, par: 70 }),
      sc('gross 88, handicap 16, par 73', { gross: 88, hcp: 16, par: 73 }),
      sc('gross 112, handicap 36, par 72', { gross: 112, hcp: 36, par: 72 }),
      sc('gross 69, handicap 2, par 72', { gross: 69, hcp: 2, par: 72 }),
    ],
    relatedSlugs: ['golf-handicap-differential-calculator', 'bowling-handicap-calculator', 'average-speed-calculator'],
    checks: [
      { inputs: {}, expect: { net: '76', netpar: '+4', grosspar: '+22', perhole: '5.22' } },
      { inputs: { gross: 69, hcp: 2, par: 72 }, expect: { net: '67', netpar: '-5', grosspar: '-3', perhole: '3.83' } },
      { inputs: { gross: 72, hcp: 0, par: 72 }, expect: { net: '72', netpar: 'Even', grosspar: 'Even', perhole: '4.00' } },
      { inputs: { gross: 112, hcp: 36, par: 72 }, expect: { net: '76', netpar: '+4', grosspar: '+40', perhole: '6.22' } },
      { inputs: { gross: 18, hcp: 54, par: 80 }, expect: { net: '-36', netpar: '-116', grosspar: '-62', perhole: '1.00' } },
    ],
  },
  {
    slug: 'league-points-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'League tables',
    title: 'League Points Calculator: Table Points and Season Projection',
    h1: 'League Points Calculator',
    metaDescription: 'Turn wins, draws and losses into table points, points per game, a projected season total and the maximum still possible.',
    about:
      'League tables award points for results, and projecting the end of the season takes a few steps. Enter wins, draws and losses so far, the points a win and a draw earn in your competition and how many games remain. The calculator returns current points, games played, points per game, a projected final total at that rate and the ceiling if every remaining game is won. Projections assume the pace continues, so they are a guide rather than a forecast.',
    inputs: [
      whole('w', 'Wins', 14, 0, 1000),
      whole('d', 'Draws', 6, 0, 1000),
      whole('l', 'Losses', 5, 0, 1000),
      whole('pw', 'Points for a win', 3, 1, 10),
      whole('pd', 'Points for a draw', 1, 0, 10),
      whole('rem', 'Games remaining', 13, 0, 1000),
    ],
    outputs: [
      out('pts', 'Points now', true),
      out('played', 'Games played'),
      out('ppg', 'Points per game'),
      out('proj', 'Projected final points'),
      out('max', 'Maximum possible'),
    ],
    calculate: (i) => {
      const pts = toD(i.w)
        .mul(toD(i.pw))
        .plus(toD(i.d).mul(toD(i.pd)));
      const played = toD(i.w).plus(toD(i.d)).plus(toD(i.l));
      const rem = toD(i.rem);
      const max = pts.plus(rem.mul(toD(i.pw)));
      if (played.isZero()) return { pts: fmtFixed(pts, 0), played: '0', ppg: 'n/a', proj: 'n/a', max: fmtFixed(max, 0) };
      const ppg = pts.div(played);
      return { pts: fmtFixed(pts, 0), played: fmtFixed(played, 0), ppg: fmtFixed(ppg, 2), proj: fmtFixed(pts.plus(ppg.mul(rem)), 2), max: fmtFixed(max, 0) };
    },
    formulaDescription:
      'Points = wins × points per win + draws × points per draw. Points per game = points ÷ games played. Projection = points + points per game × games remaining. Maximum = points + games remaining × points per win.',
    workedExample:
      '14 wins, 6 draws and 5 losses at 3 and 1 points is 48 points from 25 games, 1.92 per game. With 13 games left the projection is 48 + 1.92 × 13 = 72.96, and the ceiling is 48 + 39 = 87.',
    faq: [
      { question: 'Does it use goal difference?', answer: 'No. It only counts points. Tie-breaks are decided by rules that differ between competitions.' },
      {
        question: 'Can I use it for other sports?',
        answer: 'Yes. Set the points for a win and a draw to your competition, for example 2 and 1, or 2 and 0 where draws do not exist.',
      },
      { question: 'Why can the projection be a fraction?', answer: 'It extends an average rate, so it is not a real points total until the games are played.' },
    ],
    introOutputs: ['proj'],
    scenarios: [
      sc('W9 D8 L11, 10 left', { w: 9, d: 8, l: 11, pw: 3, pd: 1, rem: 10 }),
      sc('W22 D5 L2, 9 left', { w: 22, d: 5, l: 2, pw: 3, pd: 1, rem: 9 }),
      sc('W31 D0 L14, 37 left, 2 for a win', { w: 31, d: 0, l: 14, pw: 2, pd: 0, rem: 37 }),
      sc('W4 D12 L7, 15 left', { w: 4, d: 12, l: 7, pw: 3, pd: 1, rem: 15 }),
      sc('W17 D7 L8, 6 left', { w: 17, d: 7, l: 8, pw: 3, pd: 1, rem: 6 }),
      sc('W2 D3 L9, 24 left', { w: 2, d: 3, l: 9, pw: 3, pd: 1, rem: 24 }),
    ],
    relatedSlugs: ['winning-percentage-calculator', 'pythagorean-expectation-calculator', 'elo-rating-calculator'],
    checks: [
      { inputs: {}, expect: { pts: '48', played: '25', ppg: '1.92', proj: '72.96', max: '87' } },
      { inputs: { w: 0, d: 0, l: 0, rem: 38 }, expect: { pts: '0', played: '0', ppg: 'n/a', proj: 'n/a', max: '114' } },
      { inputs: { w: 31, d: 0, l: 14, pw: 2, pd: 0, rem: 37 }, expect: { pts: '62', played: '45', ppg: '1.38', proj: '112.98', max: '136' } },
      { inputs: { w: 2, d: 3, l: 9, rem: 24 }, expect: { pts: '9', played: '14', ppg: '0.64', proj: '24.43', max: '81' } },
      { inputs: { w: 20, d: 10, l: 2, rem: 0 }, expect: { pts: '70', played: '32', ppg: '2.19', proj: '70.00', max: '70' } },
      { inputs: { w: 9, d: 8, l: 11, rem: 10 }, expect: { pts: '35', played: '28', ppg: '1.25', proj: '47.50', max: '65' } },
    ],
  },
  {
    slug: 'darts-three-dart-average-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Darts',
    title: 'Darts Three-Dart Average Calculator',
    h1: 'Darts Three-Dart Average Calculator',
    metaDescription: 'Compute a darts three-dart average from points scored and darts thrown, with the average per dart and darts needed for a 501 leg.',
    about:
      'The three-dart average is the standard way to compare darts players: the average points scored by a visit of three darts. Enter the total points you scored and the number of darts thrown, and the page gives the average per visit, the average per dart, the number of visits and a rough count of darts a 501 leg would take at that rate. The 501 figure ignores the need to finish on a double, so real legs run longer than the arithmetic suggests.',
    inputs: [whole('pts', 'Points scored', 1845, 0, 1000000), whole('darts', 'Darts thrown', 111, 1, 100000)],
    outputs: [
      out('avg', 'Three-dart average', true),
      out('per', 'Average per dart'),
      out('visits', 'Visits of three darts'),
      out('leg', 'Darts for 501 at this rate'),
    ],
    calculate: (i) => {
      const pts = toD(i.pts);
      const darts = toD(i.darts);
      const per = pts.div(darts);
      return {
        avg: fmtFixed(per.mul(3), 2),
        per: fmtFixed(per, 2),
        visits: fmtNumber(darts.div(3), 2),
        leg: per.isZero() ? 'n/a' : fmtFixed(D(501).div(per).ceil(), 0),
      };
    },
    formulaDescription:
      'Average per dart = points ÷ darts. Three-dart average = average per dart × 3. Visits = darts ÷ 3. Darts for 501 = 501 ÷ average per dart, rounded up.',
    workedExample:
      '1,845 points from 111 darts is 16.62 per dart, a three-dart average of 49.86 over 37 visits. At that rate 501 takes 501 ÷ 16.62 = 30.14, so 31 darts.',
    faq: [
      {
        question: 'What is a good average?',
        answer: 'Pub and league players vary widely. Professional averages are above 90, which gives a sense of the scale.',
      },
      {
        question: 'Are bust visits counted?',
        answer: 'Count the darts thrown, but only count scored points. A bust scores nothing, which lowers the average.',
      },
      {
        question: 'Why does a leg take more darts than the page says?',
        answer: 'The last darts must hit a double, and failed attempts at it add throws that scoring averages do not show.',
      },
    ],
    introOutputs: ['avg'],
    scenarios: varied(
      'darts-three-dart-average-calculator',
      7,
      [
        { name: 'pts', lo: 400, hi: 9000, step: 1 },
        { name: 'darts', lo: 60, hi: 420, step: 1 },
      ],
      [],
      (v) => `${v.pts} points off ${v.darts} darts`,
    ),
    relatedSlugs: ['bowling-average-calculator', 'batting-average-calculator', 'winning-percentage-calculator'],
    checks: [
      { inputs: {}, expect: { avg: '49.86', per: '16.62', visits: '37', leg: '31' } },
      { inputs: { pts: 0, darts: 3 }, expect: { avg: '0.00', per: '0.00', visits: '1', leg: 'n/a' } },
      { inputs: { pts: 501, darts: 45 }, expect: { avg: '33.40', per: '11.13', visits: '15', leg: '46' } },
      { inputs: { pts: 7777, darts: 250 }, expect: { avg: '93.32', per: '31.11', visits: '83.33', leg: '17' } },
      { inputs: { pts: 60, darts: 1 }, expect: { avg: '180.00', per: '60.00', visits: '0.33', leg: '9' } },
    ],
  },
  {
    slug: 'bowling-average-calculator',
    category: 'sports',
    tier: 3,
    subCluster: 'Bowling',
    title: 'Bowling Average Calculator and Target Score Planner',
    h1: 'Bowling Average Calculator',
    metaDescription: 'Find a ten-pin bowling average from total pins and games, and the score per game needed to reach a target average.',
    about:
      'A bowling average is the total pinfall divided by the games bowled, usually rounded down in leagues but shown here to two decimals. Enter your pins, the games and, if you are chasing a goal, the target average and how many more games you will bowl. The page returns the current average and the average you need in the next games, and says whether that is within a perfect 300. Leagues have their own rules for rounding and for handicap, so check yours.',
    inputs: [
      whole('pins', 'Total pins', 3812, 0, 1000000),
      whole('games', 'Games bowled', 21, 1, 10000),
      num('target', 'Target average', 185, 1, 300),
      whole('more', 'Further games to bowl', 3, 1, 1000),
    ],
    outputs: [out('avg', 'Current average', true), out('need', 'Needed per game'), out('ok', 'Reachable')],
    calculate: (i) => {
      const games = toD(i.games);
      const more = toD(i.more);
      const need = toD(i.target).mul(games.plus(more)).minus(toD(i.pins)).div(more);
      return {
        avg: fmtFixed(toD(i.pins).div(games), 2),
        need: fmtFixed(need, 2),
        ok: need.gt(300) ? 'No, it is above a perfect 300' : need.isNeg() ? 'Already above target' : 'Yes, within 300',
      };
    },
    formulaDescription:
      'Average = total pins ÷ games. Needed per game = (target × (games + further games) − total pins) ÷ further games. A single game cannot exceed 300.',
    workedExample:
      '3,812 pins in 21 games is an average of 181.52. To reach 185 after 3 more games you need (185 × 24 − 3,812) ÷ 3 = 209.33 per game, which is within 300.',
    faq: [
      {
        question: 'Does the average round down?',
        answer: 'Many leagues truncate to a whole number. This page shows two decimals so you can see how close you are.',
      },
      {
        question: 'Can the needed score be negative?',
        answer: 'Yes, which means your average will stay above the target even if you bowl nothing, and the page says so.',
      },
      {
        question: 'Does it include handicap?',
        answer: 'No. Handicap is calculated from the average by rules that differ per league; see the bowling handicap page.',
      },
    ],
    introOutputs: ['avg'],
    scenarios: [
      sc('2214 pins, 12 games', { pins: 2214, games: 12, target: 190, more: 4 }),
      sc('6509 pins, 36 games', { pins: 6509, games: 36, target: 185, more: 6 }),
      sc('938 pins, 6 games', { pins: 938, games: 6, target: 170, more: 3 }),
      sc('10240 pins, 54 games', { pins: 10240, games: 54, target: 195, more: 9 }),
      sc('3057 pins, 18 games', { pins: 3057, games: 18, target: 180, more: 5 }),
      sc('7788 pins, 45 games', { pins: 7788, games: 45, target: 172, more: 3 }),
    ],
    relatedSlugs: ['bowling-handicap-calculator', 'darts-three-dart-average-calculator', 'batting-average-calculator'],
    checks: [
      { inputs: {}, expect: { avg: '181.52', need: '209.33', ok: 'Yes, within 300' } },
      { inputs: { pins: 2214, games: 12, target: 190, more: 4 }, expect: { avg: '184.50', need: '206.50', ok: 'Yes, within 300' } },
      { inputs: { pins: 900, games: 4, target: 100, more: 2 }, expect: { avg: '225.00', need: '-150.00', ok: 'Already above target' } },
      { inputs: { pins: 1000, games: 5, target: 299, more: 1 }, expect: { avg: '200.00', need: '794.00', ok: 'No, it is above a perfect 300' } },
      { inputs: { pins: 1000, games: 5, target: 299, more: 2 }, expect: { avg: '200.00', need: '546.50', ok: 'No, it is above a perfect 300' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
