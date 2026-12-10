import type { Block, RunContext, ToolField, ToolSpec, Values } from './types';

/** A small seeded generator (mulberry32), so server and test output is the same every time. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hashString = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Fixed time for the server render and the tests. */
export const FIXED_NOW = new Date('2026-12-06T09:30:00Z');

/** The context used at build time and in tests. */
export function fixedContext(slug: string, round = 0): RunContext {
  const rand = seeded(hashString(slug) + round);
  return { secure: false, rand, int: (n) => Math.floor(rand() * n), now: FIXED_NOW, round };
}

/** The build context with the clock set to a given moment, for the known-answer checks of clock tools. */
export const contextAt = (slug: string, now?: string): RunContext => ({ ...fixedContext(slug), ...(now ? { now: new Date(now) } : {}) });

/** The context used in the browser: crypto-strength numbers and the real time. */
export function liveContext(round: number): RunContext {
  const buf = new Uint32Array(1);
  const rand = (): number => {
    crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  };
  return { secure: true, rand, int: (n) => Math.floor(rand() * n), now: new Date(), round };
}

export const defaultValues = (fields: readonly ToolField[]): Values => Object.fromEntries(fields.map((f) => [f.name, f.default]));

/** Runs a tool, turning a thrown error into a message block so the widget never breaks. */
export function runTool(tool: ToolSpec, values: Values, ctx: RunContext): Block[] {
  try {
    return tool.run({ ...defaultValues(tool.fields), ...values }, ctx);
  } catch (e) {
    return [{ kind: 'message', tone: 'error', text: e instanceof Error ? e.message : 'Something went wrong with that input.' }];
  }
}

/** The result shown in the page HTML before any script runs. */
export const initialBlocks = (tool: ToolSpec): Block[] => runTool(tool, {}, fixedContext(tool.slug));

/** All the text a result block shows, for tests. */
export function blocksText(blocks: readonly Block[]): string {
  return blocks
    .map((b) => {
      switch (b.kind) {
        case 'text':
          return b.value;
        case 'stats':
          return b.items.map((i) => `${i.label}: ${i.value}`).join('\n');
        case 'table':
          return [b.head.join('\t'), ...b.rows.map((r) => r.join('\t'))].join('\n');
        case 'list':
          return b.items.join('\n');
        case 'swatch':
          return b.color;
        case 'preview':
          return b.css;
        case 'image':
          return b.alt;
        case 'pixels':
          return b.alt;
        case 'display':
          return `${b.label}: ${b.value}${
            b.note
              ? `
${b.note}`
              : ''
          }`;
        case 'message':
          return b.text;
      }
    })
    .join('\n');
}

/** Helpers every tool file uses, so the field definitions stay short. */
export const f = {
  text: (name: string, label: string, def = '', extra: Partial<ToolField> = {}): ToolField => ({ name, label, type: 'text', default: def, ...extra }),
  area: (name: string, label: string, def = '', extra: Partial<ToolField> = {}): ToolField => ({
    name,
    label,
    type: 'textarea',
    default: def,
    rows: 8,
    ...extra,
  }),
  num: (name: string, label: string, def: number | string, extra: Partial<ToolField> = {}): ToolField => ({
    name,
    label,
    type: 'number',
    default: String(def),
    ...extra,
  }),
  select: (name: string, label: string, def: string, options: readonly (readonly [string, string])[], extra: Partial<ToolField> = {}): ToolField => ({
    name,
    label,
    type: 'select',
    default: def,
    options,
    ...extra,
  }),
  /** State a clock tool keeps between ticks (when it started, the laps). Not shown; Clear changes resets it. */
  hidden: (name: string, def = ''): ToolField => ({ name, label: name, type: 'hidden', default: def }),
  /** A file chosen on the visitor's device and read there, never uploaded. Its value is encoded by file-value.ts; empty means none. */
  file: (name: string, label: string, extra: Partial<ToolField> = {}): ToolField => ({ name, label, type: 'file', default: '', ...extra }),
  check: (name: string, label: string, def = false, extra: Partial<ToolField> = {}): ToolField => ({
    name,
    label,
    type: 'checkbox',
    default: String(def),
    ...extra,
  }),
  color: (name: string, label: string, def: string, extra: Partial<ToolField> = {}): ToolField => ({ name, label, type: 'color', default: def, ...extra }),
  range: (name: string, label: string, def: number, min: number, max: number, extra: Partial<ToolField> = {}): ToolField => ({
    name,
    label,
    type: 'range',
    default: String(def),
    min,
    max,
    ...extra,
  }),
};

export const isOn = (v: string | undefined): boolean => v === 'true';
/** A finite number from a field, or throws a readable error. */
export function numberOf(values: Values, name: string, label: string): number {
  const raw = (values[name] ?? '').trim();
  const n = Number(raw);
  if (raw === '' || !Number.isFinite(n)) throw new Error(`Enter a number for ${label}.`);
  return n;
}

export const text = (value: string, extra: Partial<Extract<Block, { kind: 'text' }>> = {}): Block => ({ kind: 'text', value, copy: true, ...extra });
export const stats = (...items: [string, string][]): Block => ({ kind: 'stats', items: items.map(([label, value]) => ({ label, value })) });
export const msg = (tone: 'ok' | 'error' | 'info', t: string): Block => ({ kind: 'message', tone, text: t });
