import { TIME_A } from './batch-thirtythree';
import { TIME_Y } from './batch-twentysix';
import { TIME_X } from './batch-twentyfive';
import { TIME_W } from './batch-twentyfour';
import { TIME_V } from './batch-twentythree';
import { TIME_U } from './batch-twentytwo';
import { TIME_T } from './batch-twentyone';
import { TIME_S } from './batch-twenty';
import { TIME_R } from './batch-nineteen';
import { TIME_Q } from './batch-eighteen';
import { TIME_P } from './batch-seventeen';
import { TIME_O } from './batch-sixteen';
import { TIME_N } from './batch-fifteen';
import { TIME_M } from './batch-fourteen';
import { TIME_L } from './batch-thirteen';
import { TIME_K } from './batch-twelve';
import { TIME_J } from './batch-eleven';
import { TIME_I } from './batch-ten';
import { TIME_H } from './batch-nine';
import { TIME_G } from './batch-eight';
import { TIME_F } from './batch-seven';
import { TIME_E } from './batch-six';
import { TIME_D } from './batch-five';
import { TIME_C } from './batch-four';
import { TIME_B } from './batch-two';
import { f, isOn, msg, stats } from '../engine';
import { makeTool } from './tool-helper';

const T = makeTool('time');
const DAY = 86_400_000;
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Parses year-month-day to a UTC midnight timestamp, or null if it is not a real date. */
export function parseDay(s: string): number | null {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const x = new Date(t);
  return x.getUTCFullYear() === y && x.getUTCMonth() === mo - 1 && x.getUTCDate() === d ? t : null;
}
const iso = (t: number): string => new Date(t).toISOString().slice(0, 10);
const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? '' : 's'}`;
const BAD = 'Enter dates as year-month-day, for example 2026-12-25.';

/** Adds whole months, clamping to the end of a shorter month. */
function addMonths(t: number, n: number): number {
  const d = new Date(t);
  const total = d.getUTCFullYear() * 12 + d.getUTCMonth() + n;
  const y = Math.floor(total / 12);
  const m = ((total % 12) + 12) % 12;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last));
}

const ZONES: readonly (readonly [string, string])[] = [
  ['UTC', 'UTC'],
  ['America/Los_Angeles', 'Los Angeles'],
  ['America/Denver', 'Denver'],
  ['America/Chicago', 'Chicago'],
  ['America/New_York', 'New York'],
  ['America/Sao_Paulo', 'Sao Paulo'],
  ['Europe/London', 'London'],
  ['Europe/Paris', 'Paris and Berlin'],
  ['Europe/Moscow', 'Moscow'],
  ['Africa/Cairo', 'Cairo'],
  ['Asia/Dubai', 'Dubai'],
  ['Asia/Kolkata', 'Mumbai and Delhi'],
  ['Asia/Singapore', 'Singapore'],
  ['Asia/Tokyo', 'Tokyo'],
  ['Australia/Sydney', 'Sydney'],
  ['Pacific/Auckland', 'Auckland'],
];

function offsetMinutes(zone: string, utc: number): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(new Date(utc))
      .map((x) => [x.type, x.value]),
  );
  return (
    (Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second)) - Math.floor(utc / 1000) * 1000) / 60000
  );
}
const utcFromLocal = (local: number, zone: string): number => {
  let utc = local - offsetMinutes(zone, local) * 60000;
  utc = local - offsetMinutes(zone, utc) * 60000;
  return utc;
};
const fmtOffset = (m: number): string =>
  `UTC${m < 0 ? '-' : '+'}${String(Math.floor(Math.abs(m) / 60)).padStart(2, '0')}:${String(Math.abs(m) % 60).padStart(2, '0')}`;

export const TIME: ReturnType<typeof T>[] = [
  T({
    slug: 'date-difference',
    name: 'Date Difference Calculator',
    title: 'Date Difference Calculator: Days Between Two Dates',
    desc: 'Find the number of days, weeks, months and years between two dates, including or excluding the end date. Free, private and instant.',
    lead: 'Enter two dates and see the gap between them in days, weeks, and years, months and days.',
    about:
      'The difference is shown three ways: the total number of days, the same as whole weeks and days, and as calendar years, months and days. Calendar months have different lengths, so the last form counts whole months first and then the leftover days. Tick the option to count the end date as well when both days count, as for a hotel stay.',
    steps: ['Enter the start date.', 'Enter the end date.', 'Read the difference.'],
    faq: [
      [
        'Is the end date counted?',
        'Not by default: 1 January to 2 January is one day. Tick the option to include the end date, and the same pair gives two days.',
      ],
      ['What if the start is after the end?', 'The tool swaps them and shows the gap as positive, so you do not need to order the dates yourself.'],
      [
        'Why are months not a fixed number of days?',
        'Months run from 28 to 31 days. The calendar breakdown adds whole months from the start date and then counts the remaining days.',
      ],
      ['Does it handle leap years?', 'Yes. Dates are handled as real calendar days, so 29 February is counted in a leap year and skipped otherwise.'],
    ],
    fields: [
      f.text('a', 'Start date', '2026-01-01', { hint: 'Year-month-day' }),
      f.text('b', 'End date', '2026-12-25', { hint: 'Year-month-day' }),
      f.check('inclusive', 'Count the end date too'),
    ],
    run: (v) => {
      const x = parseDay(v.a);
      const y = parseDay(v.b);
      if (x === null || y === null) return [msg('error', BAD)];
      const [lo, hi] = x <= y ? [x, y] : [y, x];
      const days = Math.round((hi - lo) / DAY) + (isOn(v.inclusive) ? 1 : 0);
      let months = 0;
      while (addMonths(lo, months + 1) <= hi) months++;
      const rest = Math.round((hi - addMonths(lo, months)) / DAY) + (isOn(v.inclusive) ? 1 : 0);
      return [
        stats(
          ['Total days', String(days)],
          ['Weeks and days', `${plural(Math.floor(days / 7), 'week')} ${plural(days % 7, 'day')}`],
          ['Calendar', `${plural(Math.floor(months / 12), 'year')} ${plural(months % 12, 'month')} ${plural(rest, 'day')}`],
        ),
      ];
    },
    checks: [
      { includes: ['Total days: 358', 'Weeks and days: 51 weeks 1 day', 'Calendar: 0 years 11 months 24 days'] },
      { values: { inclusive: 'true' }, includes: ['Total days: 359'] },
      { values: { a: '2026-12-25', b: '2026-01-01' }, includes: ['Total days: 358'] },
      { values: { a: 'x' }, includes: ['year-month-day'] },
    ],
    wave: 1,
    related: ['date-add', 'working-days', 'day-of-week'],
    relatedCalculators: ['date-difference-calculator'],
  }),
  T({
    slug: 'date-add',
    name: 'Add or Subtract Days From a Date',
    title: 'Add or Subtract Days, Weeks and Months From a Date',
    desc: 'Add or subtract days, weeks, months or years from any date and see the new date and its weekday. Free, private and instant.',
    lead: 'Start from a date and add or subtract a number of days, weeks, months or years.',
    about:
      'Enter a starting date, a number and a unit. Use a negative number to go back in time. Days and weeks are exact; months and years follow the calendar, and when the target month is shorter the date moves to its last day, so one month after 31 January is 28 February. The weekday of the result is shown too.',
    steps: ['Enter the starting date.', 'Enter the amount and choose the unit.', 'Read the new date.'],
    faq: [
      ['Can I subtract?', 'Yes. Enter a negative number, such as -30, to count back from the starting date.'],
      [
        'What happens when adding a month to the 31st?',
        'If the next month has no 31st, the result is its last day. Adding one month to 31 January gives 28 February, or 29 in a leap year.',
      ],
      ['Does it skip weekends?', 'No. It counts every calendar day. Use the working days calculator when weekends should be left out.'],
      [
        'How do I find a date 90 days from now?',
        'Enter today as the start, 90 as the amount and days as the unit. The result and its weekday appear immediately.',
      ],
    ],
    fields: [
      f.text('date', 'Starting date', '2026-12-06', { hint: 'Year-month-day' }),
      f.num('n', 'Amount (negative to subtract)', 30, { step: 1 }),
      f.select('unit', 'Unit', 'days', [
        ['days', 'Days'],
        ['weeks', 'Weeks'],
        ['months', 'Months'],
        ['years', 'Years'],
      ]),
    ],
    run: (v) => {
      const t = parseDay(v.date);
      const n = Math.trunc(Number(v.n));
      if (t === null || !Number.isFinite(n)) return [msg('error', BAD)];
      const r = v.unit === 'weeks' ? t + n * 7 * DAY : v.unit === 'months' ? addMonths(t, n) : v.unit === 'years' ? addMonths(t, n * 12) : t + n * DAY;
      const d = new Date(r);
      return [
        stats(
          ['New date', iso(r)],
          ['Weekday', NAMES[d.getUTCDay()]],
          ['In words', `${NAMES[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`],
        ),
      ];
    },
    checks: [
      { includes: ['New date: 2027-01-05', 'Weekday: Tuesday', 'In words: Tuesday 5 January 2027'] },
      { values: { date: '2026-01-31', n: '1', unit: 'months' }, includes: ['New date: 2026-02-28'] },
      { values: { n: '-6', unit: 'days' }, includes: ['New date: 2026-11-30'] },
    ],
    related: ['date-difference', 'working-days', 'day-of-week'],
  }),
  T({
    slug: 'day-of-week',
    name: 'Day of the Week Finder',
    title: 'Day of the Week Finder: What Weekday Is a Date?',
    desc: 'Find the day of the week for any date, with the day of the year, ISO week number and whether it is a leap year. Free and instant.',
    lead: 'Enter any date to see its weekday, its day of the year and its ISO week number.',
    about:
      'The weekday is worked out from the calendar for any date in the past or future. You also get the day of the year, from 1 to 365 or 366, and the ISO 8601 week number, which counts weeks from Monday and puts week 1 as the one containing the first Thursday of the year. Business planning and many European calendars use these week numbers.',
    steps: ['Enter a date.', 'Read the weekday.', 'Use the week number for planning.'],
    faq: [
      [
        'What is the ISO week number?',
        "A week runs Monday to Sunday and week 1 is the one with the year's first Thursday. Early January days can belong to week 52 or 53 of the previous year.",
      ],
      [
        'Which years are leap years?',
        'Years divisible by 4, except century years not divisible by 400. So 2000 and 2028 are leap years, while 1900 and 2100 are not.',
      ],
      [
        'Can I use dates in the past?',
        'Yes, but the calendar used is the modern Gregorian one projected backward, so very old dates may differ from what was used at the time.',
      ],
      [
        'Why do some years have 53 weeks?',
        'A year has 53 ISO weeks when it starts on a Thursday, or on a Wednesday in a leap year. 2026 begins on a Thursday, so it has 53.',
      ],
    ],
    fields: [f.text('date', 'Date', '2026-12-25', { hint: 'Year-month-day' })],
    run: (v) => {
      const t = parseDay(v.date);
      if (t === null) return [msg('error', BAD)];
      const d = new Date(t);
      const y = d.getUTCFullYear();
      const doy = Math.round((t - Date.UTC(y, 0, 1)) / DAY) + 1;
      const thursday = t + (3 - ((d.getUTCDay() + 6) % 7)) * DAY;
      const isoYear = new Date(thursday).getUTCFullYear();
      const week = Math.floor((thursday - Date.UTC(isoYear, 0, 1)) / DAY / 7) + 1;
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      return [
        stats(
          ['Weekday', NAMES[d.getUTCDay()]],
          ['Day of the year', `${doy} of ${leap ? 366 : 365}`],
          ['ISO week', `${week} of ${isoYear}`],
          ['Leap year', leap ? 'Yes' : 'No'],
        ),
      ];
    },
    checks: [
      { includes: ['Weekday: Friday', 'Day of the year: 359 of 365', 'ISO week: 52 of 2026', 'Leap year: No'] },
      { values: { date: '2028-02-29' }, includes: ['Weekday: Tuesday', 'Leap year: Yes'] },
      { values: { date: '2027-01-01' }, includes: ['ISO week: 53 of 2026'] },
    ],
    wave: 1,
    related: ['date-difference', 'date-add'],
  }),
  T({
    slug: 'time-zone-converter',
    name: 'Time Zone Converter',
    title: 'Time Zone Converter: Convert a Time Between Cities',
    desc: 'Convert a date and time from one time zone to another, with daylight saving handled correctly for the date you choose. Free and instant.',
    lead: 'Pick a date and time in one city and see what it is in another, with daylight saving applied.',
    about:
      "Enter the local date and time and choose the city it applies to. The result shows the same moment in the target city and in UTC, with each offset. Daylight saving is applied for the date you enter, using your browser's time zone database, so a meeting in July and one in January convert correctly.",
    steps: ['Enter the date and time.', 'Choose the source and target cities.', 'Read the converted time.'],
    faq: [
      [
        'Does it handle daylight saving?',
        'Yes. The offset is looked up for the exact date, so New York is UTC-5 in winter and UTC-4 in summer and the converted time follows.',
      ],
      [
        'What if the time does not exist?',
        'When clocks jump forward, an hour is skipped. A time inside it is shifted forward to the next valid time; an hour that repeats is read as the first of the two.',
      ],
      [
        'Why are only some cities listed?',
        'The list covers the major zones in each region. Cities share a zone with their neighbours, so pick the one that has the same clock as yours.',
      ],
      [
        'How is it kept accurate?',
        'It relies on the time zone data built into your browser, which is updated with the browser when governments change their rules.',
      ],
    ],
    fields: [
      f.text('when', 'Date and time', '2026-12-06 09:30', { hint: 'Year-month-day hour:minute' }),
      f.select('from', 'From', 'America/New_York', ZONES),
      f.select('to', 'To', 'Europe/London', ZONES),
    ],
    run: (v) => {
      const m = /^(\d{4}-\d{1,2}-\d{1,2})[ T](\d{1,2}):(\d{2})$/.exec(v.when.trim());
      const day = m ? parseDay(m[1]) : null;
      if (!m || day === null || Number(m[2]) > 23 || Number(m[3]) > 59)
        return [msg('error', 'Enter the time as year-month-day hour:minute, for example 2026-12-06 09:30.')];
      const local = day + Number(m[2]) * 3600000 + Number(m[3]) * 60000;
      const utc = utcFromLocal(local, v.from);
      const show = (zone: string): string => {
        const off = offsetMinutes(zone, utc);
        return `${new Date(utc + off * 60000).toISOString().slice(0, 16).replace('T', ' ')} (${fmtOffset(off)})`;
      };
      return [
        {
          kind: 'table',
          head: ['Place', 'Time'],
          rows: [
            [ZONES.find((z) => z[0] === v.from)?.[1] ?? v.from, show(v.from)],
            [ZONES.find((z) => z[0] === v.to)?.[1] ?? v.to, show(v.to)],
            ['UTC', show('UTC')],
          ],
        },
      ];
    },
    checks: [
      { includes: ['New York\t2026-12-06 09:30 (UTC-05:00)', 'London\t2026-12-06 14:30 (UTC+00:00)'] },
      { values: { when: '2026-07-06 09:30' }, includes: ['New York\t2026-07-06 09:30 (UTC-04:00)', 'London\t2026-07-06 14:30 (UTC+01:00)'] },
      { values: { when: 'noon' }, includes: ['Enter the time as'] },
    ],
    wave: 1,
    related: ['unix-timestamp', 'date-difference'],
  }),
  T({
    slug: 'working-days',
    name: 'Working Days Calculator',
    title: 'Working Days Calculator: Business Days Between Two Dates',
    desc: 'Count the business days between two dates, leaving out weekends and any holidays you list. Free, private and instant.',
    lead: 'Count weekdays between two dates and take out any holidays you name.',
    about:
      'Every Monday to Friday between the two dates is counted, both ends included, and Saturdays and Sundays are skipped. Add public holidays as dates, one per line or separated by commas, and any that fall on a weekday are subtracted. Use it for delivery estimates, notice periods and project plans.',
    steps: ['Enter the start and end dates.', 'List any holidays.', 'Read the working days.'],
    faq: [
      [
        'Are the start and end dates counted?',
        'Yes, both ends are included when they fall on a weekday. The first of December 2026, a Tuesday, counts as a working day.',
      ],
      [
        'How do I add holidays?',
        'Enter each as year-month-day, separated by commas or new lines. Holidays that fall on a weekend change nothing, as those days are already skipped.',
      ],
      [
        'Why not include public holidays automatically?',
        'They differ by country, region and year, and some are decided late. Entering them yourself keeps the count right for your place.',
      ],
      [
        'Can I use a six-day week?',
        'Not in this tool, which assumes a Monday to Friday week. For other schedules, subtract the extra days by listing them as holidays.',
      ],
    ],
    fields: [
      f.text('a', 'Start date', '2026-12-01', { hint: 'Year-month-day' }),
      f.text('b', 'End date', '2026-12-31', { hint: 'Year-month-day' }),
      f.area('hol', 'Holidays (optional)', '2026-12-25', { rows: 3 }),
    ],
    run: (v) => {
      const x = parseDay(v.a);
      const y = parseDay(v.b);
      if (x === null || y === null) return [msg('error', BAD)];
      const [lo, hi] = x <= y ? [x, y] : [y, x];
      const hols = new Set(
        v.hol
          .split(/[\s,;]+/)
          .map(parseDay)
          .filter((t): t is number => t !== null),
      );
      let weekdays = 0;
      let removed = 0;
      for (let t = lo; t <= hi; t += DAY) {
        const d = new Date(t).getUTCDay();
        if (d === 0 || d === 6) continue;
        weekdays++;
        if (hols.has(t)) removed++;
      }
      return [
        stats(
          ['Working days', String(weekdays - removed)],
          ['Weekdays in range', String(weekdays)],
          ['Holidays removed', String(removed)],
          ['Calendar days', String(Math.round((hi - lo) / DAY) + 1)],
        ),
      ];
    },
    checks: [
      { includes: ['Working days: 22', 'Weekdays in range: 23', 'Holidays removed: 1', 'Calendar days: 31'] },
      { values: { hol: '' }, includes: ['Working days: 23'] },
    ],
    wave: 1,
    related: ['date-difference', 'date-add'],
  }),
  T({
    slug: 'duration-converter',
    name: 'Time Duration Converter',
    title: 'Time Duration Converter: Seconds to Hours, Minutes and Days',
    desc: 'Convert a number of seconds, minutes, hours or days into days, hours, minutes and seconds and into every other unit. Free and instant.',
    lead: 'Turn a duration in one unit into the others, and into days, hours, minutes and seconds.',
    about:
      'Enter an amount and its unit and see it broken down into days, hours, minutes and seconds, as well as the same length in each single unit. It is handy for video lengths, timers, logs and sums such as how many hours are in a long run. Results are exact for whole inputs and keep decimals in the single-unit table.',
    steps: ['Enter the amount.', 'Choose its unit.', 'Read the breakdown.'],
    faq: [
      ['How many seconds are in a day?', 'There are 86,400 seconds in a day: 24 hours of 60 minutes of 60 seconds. A week has 604,800 seconds.'],
      ['How is a year counted?', 'As 365 days in the table, which is 31,536,000 seconds. Real years vary, so use the date tools for exact calendar spans.'],
      ['Can I enter decimals?', 'Yes. 1.5 hours converts to 90 minutes. The breakdown into days, hours, minutes and seconds rounds to whole seconds.'],
      ['Why do I see 25 hours instead of 1 day?', 'You will not. The breakdown carries 24 hours into a day, so 90,000 seconds shows as 1 day 1 hour.'],
    ],
    fields: [
      f.num('amount', 'Amount', 3725),
      f.select('unit', 'Unit', 'seconds', [
        ['seconds', 'Seconds'],
        ['minutes', 'Minutes'],
        ['hours', 'Hours'],
        ['days', 'Days'],
        ['weeks', 'Weeks'],
      ]),
    ],
    run: (v) => {
      const per: Record<string, number> = { seconds: 1, minutes: 60, hours: 3600, days: 86400, weeks: 604800 };
      const secs = Number(v.amount) * (per[v.unit] ?? 1);
      if (!Number.isFinite(secs) || secs < 0) return [msg('error', 'Enter a number of zero or more.')];
      const total = Math.round(secs);
      const parts = [Math.floor(total / 86400), Math.floor((total % 86400) / 3600), Math.floor((total % 3600) / 60), total % 60];
      return [
        stats(
          ['Breakdown', `${plural(parts[0], 'day')} ${plural(parts[1], 'hour')} ${plural(parts[2], 'minute')} ${plural(parts[3], 'second')}`],
          ['Clock', `${String(Math.floor(total / 3600)).padStart(2, '0')}:${String(parts[2]).padStart(2, '0')}:${String(parts[3]).padStart(2, '0')}`],
        ),
        { kind: 'table', head: ['Unit', 'Value'], rows: Object.entries(per).map(([u, s]) => [u, String(Number((secs / s).toFixed(6)))]) },
      ];
    },
    checks: [
      { includes: ['Breakdown: 0 days 1 hour 2 minutes 5 seconds', 'Clock: 01:02:05', 'minutes\t62.083333'] },
      { values: { amount: '1.5', unit: 'hours' }, includes: ['minutes\t90'] },
      { values: { amount: '90000' }, includes: ['1 day 1 hour 0 minutes 0 seconds'] },
    ],
    related: ['unix-timestamp', 'date-difference'],
  }),
];

export default [
  ...TIME,
  ...TIME_B,
  ...TIME_C,
  ...TIME_D,
  ...TIME_E,
  ...TIME_F,
  ...TIME_G,
  ...TIME_H,
  ...TIME_I,
  ...TIME_J,
  ...TIME_K,
  ...TIME_L,
  ...TIME_M,
  ...TIME_N,
  ...TIME_O,
  ...TIME_P,
  ...TIME_Q,
  ...TIME_R,
  ...TIME_S,
  ...TIME_T,
  ...TIME_U,
  ...TIME_V,
  ...TIME_W,
  ...TIME_X,
  ...TIME_Y,
  ...TIME_A,
];
