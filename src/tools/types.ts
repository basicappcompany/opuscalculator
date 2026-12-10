import type { FaqEntry } from '../lib/types';

/** The groups of the /tools section. Each has its own implementation file, loaded on demand by the widget. */
export const TOOL_GROUPS = ['text', 'generators', 'developer', 'data', 'security', 'business', 'social', 'design', 'time', 'files'] as const;
export type ToolGroup = (typeof TOOL_GROUPS)[number];

export const TOOL_GROUP_LABELS: Record<ToolGroup, string> = {
  text: 'Text tools',
  generators: 'Generators',
  developer: 'Developer tools',
  data: 'Data tools',
  security: 'Security tools',
  business: 'Business tools',
  social: 'Social media tools',
  design: 'Design tools',
  time: 'Time and date tools',
  files: 'File tools',
};

export const TOOL_GROUP_BLURBS: Record<ToolGroup, string> = {
  text: 'Count, clean, convert and compare text without sending it anywhere.',
  generators: 'Passwords, codes, random picks and placeholder content, made in your browser.',
  developer: 'Format, encode, decode and test the small things developers check every day.',
  data: 'Convert and tidy JSON, CSV, YAML and other structured data.',
  security: 'Hashes, tokens and keys made on your device.',
  business: 'Invoices, quotes, markup, margin and campaign maths for small businesses.',
  social: 'Caption helpers, hashtag tools and share-link builders.',
  design: 'Colours, gradients, shadows and sizes for designers and front-end work.',
  time: 'Timers, clocks and date arithmetic.',
  files: 'Inspect and compare files on your device. Nothing is uploaded.',
};

export type FieldType = 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'color' | 'range' | 'date' | 'datetime-local' | 'time' | 'file' | 'hidden';

export interface ToolField {
  name: string;
  label: string;
  type: FieldType;
  /** Always a string (a checkbox is 'true' or 'false'), so the widget and the tests handle one shape. */
  default: string;
  options?: readonly (readonly [string, string])[];
  placeholder?: string;
  hint?: string;
  rows?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Monospace text, for code and data. */
  mono?: boolean;
  /** For a file field: the kinds of file the picker offers, as in the HTML accept attribute. */
  accept?: string;
  /** For a file field that takes a picture: also give run() the picture's pixels (see decodePixels in file-value.ts). */
  pixels?: boolean;
  /** With `pixels`: the longest side, in pixels, of the copy the tool gets (default 256, at most 1024). Tools that give a picture back use more. */
  pixelSide?: number;
  /** For a file field: the visitor may choose several files (up to 30, 10 MB together). Read them with decodeFiles in file-value.ts. */
  multiple?: boolean;
}

/** What a tool shows. Every block is plain data: the widget renders it, never raw HTML from a tool. */
export type Block =
  | { kind: 'text'; label?: string; value: string; copy?: boolean; mono?: boolean; rows?: number; download?: { name: string; type: string } }
  | { kind: 'stats'; items: { label: string; value: string }[] }
  | { kind: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { kind: 'list'; label?: string; items: string[]; copy?: boolean }
  | { kind: 'swatch'; color: string; label?: string }
  | { kind: 'preview'; css: string; label?: string; text?: string }
  | { kind: 'image'; src: string; alt: string; download?: { name: string } }
  /** A picture made by a tool from pixels (red, green, blue, alpha, row by row). The widget draws it on a canvas and offers a PNG download. */
  | { kind: 'pixels'; width: number; height: number; data: Uint8ClampedArray; alt: string; download?: { name: string } }
  /** One large figure, such as the time left on a timer. */
  | { kind: 'display'; label: string; value: string; note?: string }
  | { kind: 'message'; tone: 'ok' | 'error' | 'info'; text: string };

/** What a tool's run() may use. On the server and in tests `secure` is false and rand() is seeded, so output is the same every time. */
export interface RunContext {
  secure: boolean;
  /** A number in [0, 1). Crypto-strength in the browser, a fixed seed on the server and in tests. */
  rand(): number;
  /** An integer in [0, n). */
  int(n: number): number;
  /** The current time. A fixed date on the server and in tests. */
  now: Date;
  /** How many times "Generate again" was pressed. */
  round: number;
}

export type Values = Record<string, string>;

/** A button on a clock tool. It returns the new values, so it stays a pure function of the values and the time. */
export interface ClockAction {
  id: string;
  /** The button text, for example "Start". Kept short and the same in every state, so the button the visitor pressed stays where it is. */
  label: string;
  apply(values: Values, now: Date): Values;
  /** True when pressing it would do nothing. The button is marked aria-disabled but stays focusable. */
  disabled?(values: Values, now: Date): boolean;
}

/**
 * A tool that changes with time (timer, stopwatch, world clock). run() is still pure: it is called again every `every`
 * milliseconds with the real time while `active()` is true. Anything that must outlive a tick (when the timer started, the laps)
 * lives in hidden fields, and the actions change those. Nothing is stored: closing the page forgets it.
 */
export interface ToolClock {
  /** Milliseconds between updates while active, from 50 to 60,000. */
  every: number;
  /** True while the display is moving. When it turns false the widget stops ticking after one last update. */
  active(values: Values, now: Date): boolean;
  /**
   * What a screen reader hears. The result area is silent on a clock tool, so this is the only announcement. It must stay the
   * same from one tick to the next and change only for a real event (started, paused, time is up, lap recorded).
   */
  announce?(values: Values, now: Date): string;
  actions: ClockAction[];
}

export interface ToolSpec {
  slug: string;
  group: ToolGroup;
  /** Short name used in cards and breadcrumbs, for example "Word Counter". */
  name: string;
  /** Page title (without the site name). */
  title: string;
  metaDescription: string;
  h1: string;
  /** One sentence that answers "what does this do". Shown under the heading. */
  lead: string;
  /** Two or three sentences of plain explanation, written for this tool. */
  about: string;
  /** Three to five short steps. */
  steps: string[];
  faq: FaqEntry[];
  fields: ToolField[];
  run(values: Values, ctx: RunContext): Block[];
  /** Present on tools that tick. See ToolClock. */
  clock?: ToolClock;
  /** Shows a "Generate again" button (generators). */
  regenerate?: boolean;
  /** Related tool slugs, used before the automatic ones. Unpublished ones are skipped. */
  related?: string[];
  /** Related calculator slugs (live ones only are linked). */
  relatedCalculators?: string[];
  /** Rollout wave: published when TOOLS_WAVE is at least this. Wave 1 is the first small batch. */
  wave?: 1 | 2 | 3;
  /** Known answers: input overrides and the text that must appear in the result. Run by the tests. */
  checks: { values?: Values; includes: string[]; /** The clock for this check, as an ISO date and time. Defaults to the fixed build time. */ now?: string }[];
  /** Search words the card and the palette also match. */
  keywords?: string[];
}
