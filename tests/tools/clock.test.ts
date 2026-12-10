import { describe, expect, it } from 'vitest';
import { blocksText, contextAt, defaultValues, runTool } from '../../src/tools/engine';
import { ALL_TOOLS, toolRegistry } from '../../src/tools/registry';
import type { ToolSpec, Values } from '../../src/tools/types';

// A tool that ticks keeps its state in hidden fields and changes it with pure actions. These tests play a sequence of button
// presses at chosen moments and read what the display and the announcement say, with no timers and no browser.
const T0 = Date.UTC(2026, 12 - 1, 10, 10, 0, 0);
const at = (sec: number): Date => new Date(T0 + sec * 1000);
const tool = (slug: string): ToolSpec => {
  const t = ALL_TOOLS.find((x) => x.slug === slug);
  if (!t?.clock) throw new Error(`${slug} is not a clock tool`);
  return t;
};
const show = (t: ToolSpec, v: Values, when: Date): string => blocksText(runTool(t, v, contextAt(t.slug, when.toISOString())));
/** Presses buttons by id at the given seconds after T0 and returns the final values. */
function play(t: ToolSpec, steps: [number, string][], v: Values = defaultValues(t.fields)): Values {
  let cur = v;
  for (const [sec, id] of steps) cur = t.clock!.actions.find((a) => a.id === id)!.apply(cur, at(sec));
  return cur;
}
const says = (t: ToolSpec, v: Values, sec: number): string => t.clock!.announce?.(v, at(sec)) ?? '';
const active = (t: ToolSpec, v: Values, sec: number): boolean => t.clock!.active(v, at(sec));

describe('clock tools', () => {
  it('all five are in the valid registry', () => {
    for (const s of ['countdown-timer', 'stopwatch', 'pomodoro-timer', 'world-clock', 'event-countdown'])
      expect(
        toolRegistry.valid.some((t) => t.slug === s),
        s,
      ).toBe(true);
  });

  it('actions and display are pure: the same values and time always give the same result', () => {
    const t = tool('countdown-timer');
    const a = play(t, [[0, 'start']]);
    expect(play(t, [[0, 'start']])).toEqual(a);
    expect(show(t, a, at(10))).toBe(show(t, a, at(10)));
    expect(defaultValues(t.fields)).toEqual({ h: '0', m: '5', s: '0', end: '', left: '' });
  });

  it('countdown: start, tick, pause, resume, finish, restart, reset', () => {
    const t = tool('countdown-timer');
    let v = play(t, [[0, 'start']]);
    expect(active(t, v, 0)).toBe(true);
    expect(show(t, v, at(60))).toContain('Time left: 04:00');
    expect(says(t, v, 0)).toBe('Timer running');
    expect(says(t, v, 59)).toBe(says(t, v, 1)); // the announcement does not change between ticks
    v = play(t, [[90, 'pause']], v); // paused with 3:30 left
    expect(active(t, v, 95)).toBe(false);
    expect(show(t, v, at(500))).toContain('Time left: 03:30'); // time passing while paused changes nothing
    expect(says(t, v, 95)).toBe('Timer paused');
    v = play(t, [[600, 'start']], v); // resumes with the same 3:30
    expect(show(t, v, at(630))).toContain('Time left: 03:00');
    expect(active(t, v, 600 + 209)).toBe(true);
    expect(active(t, v, 600 + 211)).toBe(false); // finished: ticking stops
    expect(show(t, v, at(600 + 211))).toContain('Time is up');
    expect(says(t, v, 600 + 211)).toBe('Time is up');
    v = play(t, [[900, 'start']], v); // Start after finishing runs the full time again
    expect(show(t, v, at(900))).toContain('Time left: 05:00');
    v = play(t, [[910, 'reset']], v);
    expect(v.end).toBe('');
    expect(v.left).toBe('');
    expect(show(t, v, at(911))).toContain('Ready');
  });

  it('countdown buttons disable when they would do nothing, and refuse a zero or oversize time', () => {
    const t = tool('countdown-timer');
    const by = (id: string) => t.clock!.actions.find((a) => a.id === id)!;
    const idle = defaultValues(t.fields);
    expect(by('start').disabled!(idle, at(0))).toBe(false);
    expect(by('pause').disabled!(idle, at(0))).toBe(true);
    expect(by('reset').disabled!(idle, at(0))).toBe(true);
    const zero = { ...idle, m: '0' };
    expect(by('start').disabled!(zero, at(0))).toBe(true);
    expect(by('start').apply(zero, at(0))).toEqual(zero);
    const huge = { ...idle, h: '100' };
    expect(by('start').disabled!(huge, at(0))).toBe(true);
    const running = play(t, [[0, 'start']]);
    expect(by('start').disabled!(running, at(1))).toBe(true);
    expect(by('start').apply(running, at(1))).toEqual(running); // a second press changes nothing
  });

  it('stopwatch: start, lap, stop, resume, reset', () => {
    const t = tool('stopwatch');
    let v = play(t, [
      [0, 'start'],
      [10, 'lap'],
      [25, 'lap'],
    ]);
    expect(says(t, v, 30)).toBe('Lap 2: 00:15.00');
    expect(show(t, v, at(30.5))).toContain('Elapsed: 00:30.50');
    v = play(t, [[40, 'stop']], v);
    expect(says(t, v, 99)).toBe('Stopped at 00:40.00');
    expect(show(t, v, at(500))).toContain('Elapsed: 00:40.00'); // frozen
    expect(active(t, v, 99)).toBe(false);
    v = play(t, [[100, 'start']], v); // resumes from 40 s
    expect(show(t, v, at(115))).toContain('Elapsed: 00:55.00');
    const out = show(t, v, at(115));
    expect(out).toContain('Lap 2\t00:15.00\t00:25.00');
    expect(out).toContain('Fastest lap: 00:10.00');
    v = play(
      t,
      [
        [120, 'stop'],
        [121, 'reset'],
      ],
      v,
    );
    expect(v).toEqual({ start: '', base: '0', laps: '' });
  });

  it('stopwatch stops at 99 laps and cannot lap while stopped', () => {
    const t = tool('stopwatch');
    const lap = t.clock!.actions.find((a) => a.id === 'lap')!;
    expect(lap.disabled!(defaultValues(t.fields), at(0))).toBe(true);
    let v = play(t, [[0, 'start']]);
    for (let i = 1; i <= 120; i++) v = lap.apply(v, at(i));
    expect(v.laps.split(',')).toHaveLength(99);
    expect(lap.disabled!(v, at(200))).toBe(true);
  });

  it('pomodoro moves through focus, short break, focus, ... long break by itself', () => {
    const t = tool('pomodoro-timer');
    const v = play(t, [[0, 'start']]);
    const phase = (min: number) => says(t, v, min * 60);
    expect([phase(0), phase(24), phase(26), phase(31), phase(56), phase(70), phase(87), phase(91), phase(116), phase(131)]).toEqual([
      'Focus 1 of 4',
      'Focus 1 of 4',
      'Short break',
      'Focus 2 of 4',
      'Short break',
      'Focus 3 of 4',
      'Short break',
      'Focus 4 of 4',
      'Long break',
      'Focus 1 of 4',
    ]);
    expect(show(t, v, at(26 * 60))).toContain('Short break: 04:00');
    const paused = play(t, [[26 * 60, 'pause']], v);
    expect(says(t, paused, 99999)).toBe('Timer paused');
    expect(show(t, paused, at(99999))).toContain('Short break: 04:00');
  });

  it('world clock and event countdown tick all the time and have no buttons', () => {
    for (const s of ['world-clock', 'event-countdown']) {
      const t = tool(s);
      expect(t.clock!.actions).toHaveLength(0);
      expect(t.clock!.active(defaultValues(t.fields), at(0))).toBe(true);
      expect(t.clock!.every).toBeGreaterThanOrEqual(50);
    }
  });

  it('only clock tools have hidden fields, and every field of a clock tool has a default', () => {
    for (const t of ALL_TOOLS) {
      if (!t.clock)
        expect(
          t.fields.some((f) => f.type === 'hidden'),
          t.slug,
        ).toBe(false);
      else for (const f of t.fields) expect(typeof f.default, `${t.slug} ${f.name}`).toBe('string');
    }
  });
});
