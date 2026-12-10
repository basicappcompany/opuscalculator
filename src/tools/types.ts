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

export type FieldType = 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'color' | 'range' | 'date' | 'datetime-local' | 'time' | 'file';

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
  /** Shows a "Generate again" button (generators). */
  regenerate?: boolean;
  /** Related tool slugs, used before the automatic ones. Unpublished ones are skipped. */
  related?: string[];
  /** Related calculator slugs (live ones only are linked). */
  relatedCalculators?: string[];
  /** Rollout wave: published when TOOLS_WAVE is at least this. Wave 1 is the first small batch. */
  wave?: 1 | 2 | 3;
  /** Known answers: input overrides and the text that must appear in the result. Run by the tests. */
  checks: { values?: Values; includes: string[] }[];
  /** Search words the card and the palette also match. */
  keywords?: string[];
}
