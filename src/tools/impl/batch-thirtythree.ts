import { D } from '../../lib/decimal';
import { f, msg, stats } from '../engine';
import type { Block, ToolClock, Values } from '../types';
import { makeTool } from './tool-helper';

const TIME = makeTool('time');

const p2 = (n: number): string => String(n).padStart(2, '0');
/** 4:32 under an hour, 1:04:32 from an hour up. Minutes are padded under an hour so a timer reads 05:00. */
const hms = (totalSeconds: number): string => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  return h > 0 ? `${h}:${p2(Math.floor((s % 3600) / 60))}:${p2(s % 60)}` : `${p2(Math.floor(s / 60))}:${p2(s % 60)}`;
};
/** The same with hundredths of a second, for the stopwatch. */
const hmsc = (ms: number): string => `${hms(Math.floor(ms / 1000))}.${p2(Math.floor(ms / 10) % 100)}`;
const wholeNumber = (s: string): number => (/^\d+$/.test(s.trim()) ? Number(s) : Number.NaN);

// ---------------------------------------------------------------------------------------------------------------
// Countdown timer
// ---------------------------------------------------------------------------------------------------------------
type CountdownState = { mode: 'idle' | 'running' | 'paused' | 'done'; left: number; dur: number };

const durationOf = (v: Values): number => (wholeNumber(v.h) * 3600 + wholeNumber(v.m) * 60 + wholeNumber(v.s)) * 1000;
const MAX_MS = 359_999_000;

function countdownState(v: Values, now: number): CountdownState {
  const dur = durationOf(v);
  if (v.end !== '') {
    const left = Number(v.end) - now;
    return left > 0 ? { mode: 'running', left, dur } : { mode: 'done', left: 0, dur };
  }
  if (v.left !== '') return { mode: 'paused', left: Number(v.left), dur };
  return { mode: 'idle', left: dur, dur };
}

const countdownClock: ToolClock = {
  every: 200,
  active: (v, now) => countdownState(v, now.getTime()).mode === 'running',
  announce: (v, now) => {
    const m = countdownState(v, now.getTime()).mode;
    return m === 'running' ? 'Timer running' : m === 'paused' ? 'Timer paused' : m === 'done' ? 'Time is up' : '';
  },
  actions: [
    {
      id: 'start',
      label: 'Start',
      apply: (v, now) => {
        const st = countdownState(v, now.getTime());
        if (st.mode === 'running') return v;
        if (st.mode === 'paused') return { ...v, end: String(now.getTime() + st.left), left: '' };
        return st.dur > 0 && st.dur <= MAX_MS ? { ...v, end: String(now.getTime() + st.dur), left: '' } : v;
      },
      disabled: (v, now) => {
        const st = countdownState(v, now.getTime());
        return st.mode === 'running' || (st.mode !== 'paused' && !(st.dur > 0 && st.dur <= MAX_MS));
      },
    },
    {
      id: 'pause',
      label: 'Pause',
      apply: (v, now) => {
        const st = countdownState(v, now.getTime());
        return st.mode === 'running' ? { ...v, end: '', left: String(Math.round(st.left)) } : v;
      },
      disabled: (v, now) => countdownState(v, now.getTime()).mode !== 'running',
    },
    { id: 'reset', label: 'Reset timer', apply: (v) => ({ ...v, end: '', left: '' }), disabled: (v, now) => countdownState(v, now.getTime()).mode === 'idle' },
  ],
};

// ---------------------------------------------------------------------------------------------------------------
// Stopwatch
// ---------------------------------------------------------------------------------------------------------------
const MAX_LAPS = 99;
const elapsedOf = (v: Values, now: number): number => Math.max(0, Number(v.base) + (v.start !== '' ? now - Number(v.start) : 0));
const lapsOf = (v: Values): number[] => (v.laps === '' ? [] : v.laps.split(',').map(Number));

const stopwatchClock: ToolClock = {
  every: 50,
  active: (v) => v.start !== '',
  announce: (v, now) => {
    const laps = lapsOf(v);
    if (v.start !== '') return laps.length ? `Lap ${laps.length}: ${hmsc(laps[laps.length - 1] - (laps[laps.length - 2] ?? 0))}` : 'Stopwatch running';
    return elapsedOf(v, now.getTime()) > 0 ? `Stopped at ${hmsc(elapsedOf(v, now.getTime()))}` : '';
  },
  actions: [
    { id: 'start', label: 'Start', apply: (v, now) => (v.start === '' ? { ...v, start: String(now.getTime()) } : v), disabled: (v) => v.start !== '' },
    {
      id: 'stop',
      label: 'Stop',
      apply: (v, now) => (v.start === '' ? v : { ...v, base: String(elapsedOf(v, now.getTime())), start: '' }),
      disabled: (v) => v.start === '',
    },
    {
      id: 'lap',
      label: 'Lap',
      apply: (v, now) =>
        v.start === '' || lapsOf(v).length >= MAX_LAPS
          ? v
          : { ...v, laps: v.laps === '' ? String(elapsedOf(v, now.getTime())) : `${v.laps},${elapsedOf(v, now.getTime())}` },
      disabled: (v) => v.start === '' || lapsOf(v).length >= MAX_LAPS,
    },
    {
      id: 'reset',
      label: 'Reset',
      apply: (v) => ({ ...v, start: '', base: '0', laps: '' }),
      disabled: (v, now) => v.start === '' && elapsedOf(v, now.getTime()) === 0 && v.laps === '',
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------
// Pomodoro timer
// ---------------------------------------------------------------------------------------------------------------
interface Segment {
  kind: 'focus' | 'short' | 'long';
  ms: number;
  /** Which focus session in the round this is, for a focus segment. */
  n: number;
}

function pomodoroPlan(v: Values): { segs: Segment[]; rounds: number } | string {
  const work = wholeNumber(v.work);
  const short = wholeNumber(v.short);
  const long = wholeNumber(v.long);
  const rounds = wholeNumber(v.rounds);
  if (![work, short, long].every((n) => n >= 1 && n <= 180)) return 'Use whole minutes from 1 to 180 for the focus time and both breaks.';
  if (!(rounds >= 1 && rounds <= 12)) return 'Use from 1 to 12 focus sessions before the long break.';
  const segs: Segment[] = [];
  for (let i = 1; i <= rounds; i++)
    segs.push({ kind: 'focus', ms: work * 60000, n: i }, i < rounds ? { kind: 'short', ms: short * 60000, n: i } : { kind: 'long', ms: long * 60000, n: i });
  return { segs, rounds };
}

function pomodoroAt(plan: { segs: Segment[]; rounds: number }, elapsed: number): { seg: Segment; left: number; done: number; next: Segment } {
  const cycle = plan.segs.reduce((s, x) => s + x.ms, 0);
  const cycles = Math.floor(elapsed / cycle);
  let pos = elapsed % cycle;
  let done = cycles * plan.rounds;
  for (let i = 0; i < plan.segs.length; i++) {
    const seg = plan.segs[i];
    if (pos < seg.ms) return { seg, left: seg.ms - pos, done, next: plan.segs[(i + 1) % plan.segs.length] };
    pos -= seg.ms;
    if (seg.kind === 'focus') done++;
  }
  return { seg: plan.segs[0], left: plan.segs[0].ms, done, next: plan.segs[1] ?? plan.segs[0] };
}

const phaseName = (s: Segment, rounds: number): string =>
  s.kind === 'focus' ? `Focus ${s.n} of ${rounds}` : s.kind === 'short' ? 'Short break' : 'Long break';

const pomodoroClock: ToolClock = {
  every: 250,
  active: (v) => v.start !== '',
  announce: (v, now) => {
    const plan = pomodoroPlan(v);
    if (typeof plan === 'string') return '';
    if (v.start === '') return Number(v.base) > 0 ? 'Timer paused' : '';
    return phaseName(pomodoroAt(plan, elapsedOf(v, now.getTime())).seg, plan.rounds);
  },
  actions: [
    { id: 'start', label: 'Start', apply: (v, now) => (v.start === '' ? { ...v, start: String(now.getTime()) } : v), disabled: (v) => v.start !== '' },
    {
      id: 'pause',
      label: 'Pause',
      apply: (v, now) => (v.start === '' ? v : { ...v, base: String(elapsedOf(v, now.getTime())), start: '' }),
      disabled: (v) => v.start === '',
    },
    { id: 'reset', label: 'Reset timer', apply: (v) => ({ ...v, start: '', base: '0' }), disabled: (v) => v.start === '' && Number(v.base) === 0 },
  ],
};

// ---------------------------------------------------------------------------------------------------------------
// World clock
// ---------------------------------------------------------------------------------------------------------------
function clockRows(zones: string[], at: Date, h24: boolean): string[][] | string {
  const bad: string[] = [];
  const rows: string[][] = [];
  for (const z of zones) {
    try {
      const time = new Intl.DateTimeFormat('en-GB', {
        timeZone: z,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: h24 ? 'h23' : 'h12',
      }).format(at);
      const date = new Intl.DateTimeFormat('en-GB', { timeZone: z, weekday: 'short', day: 'numeric', month: 'short' }).format(at);
      const off =
        new Intl.DateTimeFormat('en-GB', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? '';
      rows.push([z, time.toUpperCase(), date, off.replace('GMT', 'UTC') === 'UTC' ? 'UTC+0' : off.replace('GMT', 'UTC')]);
    } catch {
      bad.push(z);
    }
  }
  return bad.length ? `Not a time zone name: ${bad.join(', ')}. Use names such as Europe/London or America/New_York.` : rows;
}

// ---------------------------------------------------------------------------------------------------------------
// Event countdown
// ---------------------------------------------------------------------------------------------------------------
function targetMs(when: string, zone: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(when);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const t = zone === 'local' ? new Date(y, mo - 1, d, h, mi).getTime() : Date.UTC(y, mo - 1, d, h, mi);
  return Number.isNaN(t) ? null : t;
}

const T0 = Date.UTC(2026, 11, 10, 10, 0, 0);
const iso = (ms: number): string => new Date(ms).toISOString();

export const TIME_A = [
  TIME({
    slug: 'countdown-timer',
    name: 'Countdown Timer',
    title: 'Countdown Timer: Set Hours, Minutes and Seconds Online',
    desc: 'A simple online countdown timer: set hours, minutes and seconds, then start, pause and reset. Keeps correct time even in a background tab.',
    lead: 'Set the time, press Start, and watch it count down with pause and reset.',
    about:
      'Set the hours, minutes and seconds, press Start, and the display counts down to zero. Pause stops it where it is and Start carries on from there, while Reset clears it. The remaining time is worked out from the clock rather than by counting ticks, so the timer stays right even when the browser slows a tab in the background. The page announces only when the timer starts, pauses or finishes.',
    steps: [
      'Enter the hours, minutes and seconds.',
      'Press Start. Use Pause to stop and Start again to carry on.',
      'When the display reaches zero the page says that time is up.',
    ],
    faq: [
      [
        'Does it keep counting if I switch tabs?',
        'Yes. The time left is calculated from the clock each time the display updates, so a tab that the browser has slowed down is still correct as soon as you look at it again.',
      ],
      [
        'Will it make a sound when time is up?',
        'No. It shows the result on the page and announces it to screen readers, but plays no sound, so keep the tab visible or set a phone alarm if you must be told while away.',
      ],
      [
        'What happens if I close the page?',
        'The timer is forgotten. Nothing is saved on your device or sent anywhere, so closing, reloading or leaving the page resets it to the time you entered.',
      ],
      ['How long can a timer be?', 'Up to 99 hours, 59 minutes and 59 seconds. A timer of zero cannot be started, so enter at least one second.'],
      [
        'Why does the last second show as 00:01 for a moment?',
        'The display rounds up, so a timer with half a second left still shows one second. It reaches 00:00 exactly when time is up, which is how kitchen and sports timers behave.',
      ],
    ],
    fields: [
      f.num('h', 'Hours', 0, { min: 0, max: 99, step: 1 }),
      f.num('m', 'Minutes', 5, { min: 0, max: 999, step: 1 }),
      f.num('s', 'Seconds', 0, { min: 0, max: 999, step: 1 }),
      f.hidden('end'),
      f.hidden('left'),
    ],
    clock: countdownClock,
    run: (v, ctx) => {
      const st = countdownState(v, ctx.now.getTime());
      if (st.mode === 'idle' || st.mode === 'done') {
        if (Number.isNaN(st.dur)) return [msg('error', 'Use whole numbers of hours, minutes and seconds, zero or more.')];
        if (st.dur > MAX_MS) return [msg('error', 'The longest timer is 99 hours, 59 minutes and 59 seconds.')];
      }
      const out: Block[] = [
        {
          kind: 'display',
          label: 'Time left',
          value: hms(Math.ceil(st.left / 1000)),
          note:
            st.mode === 'running'
              ? 'Running'
              : st.mode === 'paused'
                ? 'Paused'
                : st.mode === 'done'
                  ? 'Time is up'
                  : st.dur > 0
                    ? 'Ready'
                    : 'Set at least one second',
        },
      ];
      if (st.mode === 'done') out.push(msg('ok', 'Time is up. Press Start to run it again, or Reset timer to clear it.'));
      if (st.dur > 0) out.push(stats(['Set for', hms(Math.round(st.dur / 1000))]));
      return out;
    },
    checks: [
      { includes: ['Time left: 05:00', 'Ready', 'Set for: 05:00'] },
      { values: { end: String(T0 + 272000) }, now: iso(T0), includes: ['Time left: 04:32', 'Running'] },
      { values: { end: String(T0 + 272000) }, now: iso(T0 + 271500), includes: ['Time left: 00:01'] },
      { values: { end: String(T0 + 272000) }, now: iso(T0 + 273000), includes: ['Time left: 00:00', 'Time is up'] },
      { values: { left: '90000' }, includes: ['Time left: 01:30', 'Paused'] },
      { values: { h: '1', m: '30', s: '5' }, includes: ['Time left: 1:30:05'] },
      { values: { m: '-1' }, includes: ['whole numbers'] },
      { values: { h: '100' }, includes: ['longest timer'] },
      { values: { m: '0' }, includes: ['Set at least one second'] },
    ],
    related: ['pomodoro-timer', 'stopwatch', 'countdown-days'],
  }),
  TIME({
    slug: 'stopwatch',
    name: 'Online Stopwatch',
    title: 'Online Stopwatch With Lap Times and Splits',
    desc: 'A stopwatch with hundredths of a second, lap times, running totals and the fastest and slowest lap. Start, stop, lap and reset in your browser.',
    lead: 'Press Start to time something, record laps as you go, and read each lap and the running total.',
    about:
      'A stopwatch counts up from zero while it runs. Press Lap to record a split without stopping, and the table lists every lap time next to the total so far, with the fastest and slowest lap picked out. The elapsed time comes from the clock, not from counting updates, so it stays accurate if the tab slows down. Stop freezes the time and Start resumes it, and Reset clears everything.',
    steps: [
      'Press Start when the thing you are timing begins.',
      'Press Lap at each split. The newest lap is at the top of the table.',
      'Press Stop to freeze the time, or Reset to start over.',
    ],
    faq: [
      [
        'What is the difference between a lap and a total?',
        'A lap time is the time since the previous lap, or since the start for the first one. The total is the time since the start, so the last lap in the table has a total equal to the time on the display.',
      ],
      [
        'How accurate is it?',
        'The display updates about twenty times a second and shows hundredths. The reading depends on your device clock and on how quickly you press, so treat it as good to a few hundredths, not as a timing system.',
      ],
      ['How many laps can it record?', 'Up to 99. After that the Lap button does nothing, so press Reset to begin a new set.'],
      [
        'Does it keep running if I leave the tab?',
        'Yes, while the page stays open. The time is calculated from the clock, so it is correct when you come back, but closing or reloading the page loses it, because nothing is stored.',
      ],
    ],
    fields: [f.hidden('start'), f.hidden('base', '0'), f.hidden('laps')],
    clock: stopwatchClock,
    run: (v, ctx) => {
      const elapsed = elapsedOf(v, ctx.now.getTime());
      const laps = lapsOf(v);
      const out: Block[] = [{ kind: 'display', label: 'Elapsed', value: hmsc(elapsed), note: v.start !== '' ? 'Running' : elapsed > 0 ? 'Stopped' : 'Ready' }];
      if (laps.length) {
        const times = laps.map((c, i) => c - (laps[i - 1] ?? 0));
        out.push(stats(['Laps', String(laps.length)], ['Fastest lap', hmsc(Math.min(...times))], ['Slowest lap', hmsc(Math.max(...times))]));
        out.push({ kind: 'table', head: ['Lap', 'Lap time', 'Total'], rows: laps.map((c, i) => [`Lap ${i + 1}`, hmsc(times[i]), hmsc(c)]).reverse() });
      }
      return out;
    },
    checks: [
      { includes: ['Elapsed: 00:00.00', 'Ready'] },
      { values: { start: String(T0), base: '0' }, now: iso(T0 + 65432), includes: ['Elapsed: 01:05.43', 'Running'] },
      { values: { base: '12345' }, includes: ['Elapsed: 00:12.34', 'Stopped'] },
      { values: { base: '3601000' }, includes: ['Elapsed: 1:00:01.00'] },
      {
        values: { base: '25000', laps: '10000,25000' },
        includes: ['Laps: 2', 'Fastest lap: 00:10.00', 'Slowest lap: 00:15.00', 'Lap 2\t00:15.00\t00:25.00', 'Lap 1\t00:10.00\t00:10.00'],
      },
    ],
    related: ['countdown-timer', 'pomodoro-timer', 'time-adder'],
  }),
  TIME({
    slug: 'pomodoro-timer',
    name: 'Pomodoro Timer',
    title: 'Pomodoro Timer: Focus Sessions, Short and Long Breaks',
    desc: 'A Pomodoro timer that moves on its own from focus to short break to long break. Set the lengths, start, pause and see your finished sessions.',
    lead: 'Set your focus and break lengths, press Start, and the timer moves through the cycle for you.',
    about:
      'The Pomodoro technique alternates a block of focused work with a short rest, and after several rounds a longer one. This timer runs that cycle for you: it counts down the focus time, switches to a short break, repeats, and after your chosen number of focus sessions switches to the long break before starting again. The display shows the time left in the current phase, and a count of the focus sessions you have finished.',
    steps: [
      'Set the focus length, the two break lengths and the number of focus sessions before the long break.',
      'Press Start. The timer changes phase by itself.',
      'Pause to step away, or Reset timer to begin a fresh round.',
    ],
    faq: [
      [
        'What are the usual lengths?',
        'The classic setting is twenty-five minutes of focus, a five-minute short break and, after four focus sessions, a fifteen-minute long break. Those are the defaults here, and you can change any of them.',
      ],
      [
        'Does it play a sound when a phase ends?',
        'No. The page shows the new phase and announces it to screen readers, but makes no sound, so keep the tab visible or add a phone alarm if you want an audible nudge.',
      ],
      [
        'What happens when the long break ends?',
        'The cycle begins again at focus session one, and the counter of finished focus sessions keeps adding up, so you can see how many you completed in the whole sitting.',
      ],
      [
        'How is this different from the Pomodoro planner?',
        'The planner works out a schedule of start and end times in advance. This timer is the live version: it runs on the page, counts down and moves between phases as time passes.',
      ],
      [
        'Is my progress saved?',
        'No. Nothing is stored or sent anywhere, so closing or reloading the page clears the session count and starts the timer from the beginning.',
      ],
    ],
    fields: [
      f.num('work', 'Focus (minutes)', 25, { min: 1, max: 180, step: 1 }),
      f.num('short', 'Short break (minutes)', 5, { min: 1, max: 180, step: 1 }),
      f.num('long', 'Long break (minutes)', 15, { min: 1, max: 180, step: 1 }),
      f.num('rounds', 'Focus sessions before the long break', 4, { min: 1, max: 12, step: 1 }),
      f.hidden('start'),
      f.hidden('base', '0'),
    ],
    clock: pomodoroClock,
    run: (v, ctx) => {
      const plan = pomodoroPlan(v);
      if (typeof plan === 'string') return [msg('error', plan)];
      const at = pomodoroAt(plan, elapsedOf(v, ctx.now.getTime()));
      const running = v.start !== '';
      return [
        {
          kind: 'display',
          label: phaseName(at.seg, plan.rounds),
          value: hms(Math.ceil(at.left / 1000)),
          note: running ? 'Running' : Number(v.base) > 0 ? 'Paused' : 'Ready',
        },
        stats(['Focus sessions finished', String(at.done)], ['Next', phaseName(at.next, plan.rounds)]),
      ];
    },
    checks: [
      { includes: ['Focus 1 of 4: 25:00', 'Ready', 'Focus sessions finished: 0', 'Next: Short break'] },
      { values: { base: String(26 * 60000) }, includes: ['Short break: 04:00', 'Paused', 'Focus sessions finished: 1', 'Next: Focus 2 of 4'] },
      {
        values: { start: String(T0), base: '0' },
        now: iso(T0 + 100 * 60000),
        includes: ['Focus 4 of 4: 15:00', 'Running', 'Focus sessions finished: 3', 'Next: Long break'],
      },
      { values: { base: String(120 * 60000) }, includes: ['Long break: 10:00', 'Focus sessions finished: 4', 'Next: Focus 1 of 4'] },
      { values: { base: String(131 * 60000) }, includes: ['Focus 1 of 4: 24:00', 'Focus sessions finished: 4'] },
      { values: { work: '0' }, includes: ['whole minutes from 1 to 180'] },
      { values: { rounds: '13' }, includes: ['from 1 to 12'] },
    ],
    related: ['pomodoro-planner', 'countdown-timer', 'stopwatch'],
  }),
  TIME({
    slug: 'world-clock',
    name: 'World Clock',
    title: 'World Clock: Live Time in Several Cities and Time Zones',
    desc: 'See the current time, date and UTC offset in up to eight time zones at once, updating every second. Choose a 12-hour or 24-hour display.',
    lead: 'List the time zones you care about and read the time in each one, updating every second.',
    about:
      'A world clock shows what time it is in several places at once, which helps when you schedule a call across continents or wonder whether a colleague is awake. List up to eight time zones by name, one per line, and the table shows the current time, the date and the offset from UTC for each, refreshed every second. Daylight saving is handled for you, because the names stand for places and not for fixed offsets.',
    steps: [
      'List one time zone name per line, such as Europe/London.',
      'Choose a 24-hour or 12-hour display.',
      'Read the time, date and UTC offset for each zone. The table updates every second.',
    ],
    faq: [
      [
        'Which names can I use?',
        'Use the names from the standard time zone database, written as region and city, such as Asia/Tokyo, America/Chicago or Europe/Paris. UTC is accepted too. A name it does not know is listed in the message.',
      ],
      [
        'Why does it use city names and not offsets?',
        'A fixed offset ignores daylight saving. A name such as America/New_York knows when its clocks change, so the time and the offset shown are right in both winter and summer.',
      ],
      [
        'Where does the time come from?',
        'From your device clock, converted to each zone by your browser. If your device clock is wrong, every row is wrong by the same amount, so check it first if a time looks off.',
      ],
      [
        'Why does the page show an example time at first?',
        'The page is built ahead of time, so before it loads in your browser it shows a fixed example moment. The moment it loads, the table switches to the real time and the example note disappears.',
      ],
    ],
    fields: [
      f.area('z', 'Time zones (one per line, up to 8)', 'UTC\nAmerica/New_York\nEurope/London\nAsia/Kolkata\nAsia/Tokyo\nAustralia/Sydney', {
        rows: 6,
        mono: true,
      }),
      f.check('h24', '24-hour clock', true),
    ],
    clock: { every: 1000, active: () => true, actions: [] },
    run: (v, ctx) => {
      const zones = v.z
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      if (!zones.length) return [msg('error', 'List at least one time zone, such as Europe/London.')];
      if (zones.length > 8) return [msg('error', 'List at most eight time zones.')];
      const rows = clockRows(zones, ctx.now, v.h24 === 'true');
      if (typeof rows === 'string') return [msg('error', rows)];
      const out: Block[] = [{ kind: 'table', head: ['Time zone', 'Time', 'Date', 'Offset'], rows }];
      if (!ctx.secure) out.push(msg('info', 'This is a fixed example moment, not the real time. The table shows the real time as soon as the page loads.'));
      return out;
    },
    checks: [
      {
        now: '2026-12-10T12:00:00Z',
        includes: [
          'UTC\t12:00:00\tThu 10 Dec\tUTC+0',
          'America/New_York\t07:00:00\tThu 10 Dec\tUTC-5',
          'Europe/London\t12:00:00',
          'Asia/Kolkata\t17:30:00\tThu 10 Dec\tUTC+5:30',
          'Asia/Tokyo\t21:00:00',
          'Australia/Sydney\t23:00:00\tThu 10 Dec\tUTC+11',
          'fixed example moment',
        ],
      },
      { now: '2026-12-10T23:30:00Z', includes: ['Asia/Tokyo\t08:30:00\tFri 11 Dec', 'America/New_York\t18:30:00\tThu 10 Dec'] },
      { values: { z: 'Europe/London', h24: 'false' }, now: '2026-12-10T15:05:09Z', includes: ['Europe/London\t03:05:09 PM'] },
      { values: { z: 'Mars/Olympus' }, includes: ['Not a time zone name: Mars/Olympus'] },
      { values: { z: '' }, includes: ['at least one time zone'] },
      { values: { z: 'UTC\nUTC\nUTC\nUTC\nUTC\nUTC\nUTC\nUTC\nUTC' }, includes: ['at most eight'] },
    ],
    related: ['time-zone-converter', 'daylight-saving-dates', 'am-pm-converter'],
  }),
  TIME({
    slug: 'event-countdown',
    name: 'Event Countdown',
    title: 'Event Countdown: Days, Hours and Seconds Until a Date',
    desc: 'Count down to a launch, a holiday, a wedding or a deadline in days, hours, minutes and seconds, updating live. After the date it counts up.',
    lead: 'Choose the date and time of an event and see exactly how long is left, ticking every second.',
    about:
      'Pick the date and time of something you are looking forward to, or dreading, and this countdown shows the time left as days, hours, minutes and seconds, updating live. Choose whether the moment is in UTC or in your own time zone: UTC is best for a global launch, and your own zone for a local party. When the moment has passed, the same display counts up and tells you how long ago it was.',
    steps: [
      'Type the name of the event.',
      'Choose the date and time, and whether it is in UTC or in your own time zone.',
      'Read the time left. It updates every second, and counts up once the date has passed.',
    ],
    faq: [
      [
        'Should I choose UTC or my own time zone?',
        'Choose your own zone for something local, such as a party, which happens at the same clock time for you. Choose UTC for an event that happens at one absolute moment for everybody, such as a worldwide release.',
      ],
      [
        'What if the clock change falls before the event?',
        'In your own time zone the event stays at the clock time you typed, so the number of hours left already includes any daylight saving change on the way. UTC has no clock changes.',
      ],
      [
        'What happens after the date passes?',
        'The display switches to counting up and its label changes to time since the event, so you can see how long ago it was without changing anything.',
      ],
      [
        'Can I share my countdown?',
        'The page does not store or send anything, so there is no link to share. Tell the other person the date and time and the zone, and they can enter the same values.',
      ],
    ],
    fields: [
      f.text('name', 'Event', 'New Year 2027'),
      { ...f.text('when', 'Date and time', '2027-01-01T00:00'), type: 'datetime-local' },
      f.select('zone', 'Time zone of the event', 'utc', [
        ['utc', 'UTC'],
        ['local', 'My own time zone'],
      ]),
    ],
    clock: { every: 250, active: () => true, actions: [] },
    run: (v, ctx) => {
      const t = targetMs(v.when, v.zone);
      if (t === null) return [msg('error', 'Enter the date and time as year-month-day and hours:minutes, such as 2027-01-01T00:00.')];
      const diff = t - ctx.now.getTime();
      const secs = diff > 0 ? Math.ceil(diff / 1000) : Math.floor(-diff / 1000);
      const d = Math.floor(secs / 86400);
      const h = Math.floor((secs % 86400) / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = secs % 60;
      const future = diff > 0;
      const name = v.name.trim() || 'the event';
      return [
        {
          kind: 'display',
          label: future ? `Time until ${name}` : `Time since ${name}`,
          value: `${d}d ${p2(h)}:${p2(m)}:${p2(s)}`,
          note: future ? `${d} days, ${h} hours, ${m} minutes, ${s} seconds to go` : 'This moment has passed.',
        },
        stats(['Total days', new D(secs).div(86400).toFixed(2)], ['Total hours', String(Math.floor(secs / 3600))]),
      ];
    },
    checks: [
      {
        now: '2026-12-10T12:00:00Z',
        includes: ['Time until New Year 2027: 21d 12:00:00', '21 days, 12 hours, 0 minutes, 0 seconds to go', 'Total days: 21.50', 'Total hours: 516'],
      },
      { now: '2027-01-02T01:02:03Z', includes: ['Time since New Year 2027: 1d 01:02:03', 'This moment has passed'] },
      { now: '2026-12-31T23:59:59.400Z', includes: ['0d 00:00:01'] },
      { values: { when: 'soon' }, includes: ['year-month-day'] },
    ],
    related: ['countdown-days', 'next-birthday-countdown', 'world-clock'],
  }),
];
