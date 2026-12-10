import { TOOL_GROUPS, type ToolGroup, type ToolSpec } from './types';
import TEXT_TOOLS from './impl/text';
import GENERATOR_TOOLS from './impl/generators';
import DEVELOPER_TOOLS from './impl/developer';
import DATA_TOOLS from './impl/data';
import SECURITY_TOOLS from './impl/security';
import DESIGN_TOOLS from './impl/design';
import TIME_TOOLS from './impl/time';
import BUSINESS_TOOLS from './impl/business';
import SOCIAL_TOOLS from './impl/social';
import FILES_TOOLS from './impl/files';
import { waveForSlug } from './waves';

/**
 * The tools registry (ADR 006). A tool is a TypeScript object like a calculator; the widget loads its run() on demand from the
 * implementation file named by its group. Add a group file here when it exists.
 */
export const ALL_TOOLS: ToolSpec[] = [
  ...TEXT_TOOLS,
  ...GENERATOR_TOOLS,
  ...DEVELOPER_TOOLS,
  ...DATA_TOOLS,
  ...SECURITY_TOOLS,
  ...DESIGN_TOOLS,
  ...TIME_TOOLS,
  ...BUSINESS_TOOLS,
  ...SOCIAL_TOOLS,
  ...FILES_TOOLS,
];

const read = (name: string): string | undefined => (import.meta.env?.[name] ?? process.env[name]) as string | undefined;

/**
 * Rollout (CLAUDE.md rule 5 applied to tools): a tool is live only when TOOLS_WAVE is at least its wave. The default is 0, so
 * no tool page exists, is linked or is in a sitemap until the owner raises it. A tool with no wave is wave 2 if src/tools/waves.ts lists it, else wave 3.
 */
export const toolsWave = (): number => {
  const raw = read('TOOLS_WAVE');
  const n = raw === undefined || raw === '' ? 0 : Number(raw);
  return Number.isFinite(n) ? n : 0;
};
export const waveOf = (t: ToolSpec): number => waveForSlug(t.slug, t.wave);
export const isToolLive = (t: ToolSpec, wave = toolsWave()): boolean => waveOf(t) <= wave;

const words = (s: string): string[] => s.toLowerCase().match(/[a-z0-9']+/g) ?? [];
const shingles = (s: string, k = 4): Set<string> => {
  const w = words(s);
  const out = new Set<string>();
  for (let i = 0; i + k <= w.length; i++) out.add(w.slice(i, i + k).join(' '));
  return out;
};
const jaccard = (a: Set<string>, b: Set<string>): number => {
  if (!a.size || !b.size) return 0;
  let both = 0;
  for (const x of a) if (b.has(x)) both++;
  return both / (a.size + b.size - both);
};

/** Phrases that mean a template answer was left in (jellykit's "Which files does X accept? Image." slip is the model). */
const TEMPLATE_SMELLS = [/\{\{|\}\}|%s|undefined|\[object|lorem ipsum dolor/i, /\bthis tool\b.*\bthis tool\b/i];

/** The quality gate for a tool page. Returns a list of problems; empty means it may be published. */
export function toolProblems(t: ToolSpec): string[] {
  const p: string[] = [];
  const need = (ok: boolean, msg: string) => ok || p.push(msg);
  need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug), 'slug must be lowercase words joined by hyphens');
  need(TOOL_GROUPS.includes(t.group), 'unknown group');
  need(t.title.length >= 20 && t.title.length <= 70, `title is ${t.title.length} characters (20 to 70)`);
  need(t.metaDescription.length >= 70 && t.metaDescription.length <= 165, `meta description is ${t.metaDescription.length} characters (70 to 165)`);
  need(t.h1.length >= 3 && t.h1.length <= 60, 'h1 length');
  need(words(t.lead).length >= 8 && words(t.lead).length <= 40, 'lead should be 8 to 40 words');
  need(words(t.about).length >= 35, `about is ${words(t.about).length} words (35 or more)`);
  need(t.steps.length >= 3 && t.steps.length <= 5, 'three to five steps');
  need(t.faq.length >= 4, 'at least four questions');
  const qs = new Set<string>();
  for (const q of t.faq) {
    need(!qs.has(q.question.toLowerCase()), `repeated question: ${q.question}`);
    qs.add(q.question.toLowerCase());
    need(q.question.trim().endsWith('?'), `question without a question mark: ${q.question}`);
    need(words(q.answer).length >= 10, `answer too short: ${q.question}`);
    need(!TEMPLATE_SMELLS.some((r) => r.test(q.answer)), `template text in answer: ${q.question}`);
  }
  need(t.fields.length > 0, 'no fields');
  need(new Set(t.fields.map((x) => x.name)).size === t.fields.length, 'duplicate field names');
  need(t.checks.length >= 1, 'no known-answer checks');
  need(t.fields.every((x) => x.type !== 'hidden') || Boolean(t.clock), 'hidden fields are for tools that tick');
  if (t.clock) {
    need(t.clock.every >= 50 && t.clock.every <= 60000, 'clock.every must be from 50 to 60,000 milliseconds');
    const ids = t.clock.actions.map((a) => a.id);
    need(new Set(ids).size === ids.length, 'clock action ids must be unique');
    need(
      t.clock.actions.every((a) => a.label.length >= 2 && a.label.length <= 20),
      'clock action labels are 2 to 20 characters',
    );
    need(t.clock.actions.length <= 5, 'at most five clock actions');
  }
  need(!/\bfree\b.*\bfree\b.*\bfree\b/i.test(t.metaDescription), 'meta description repeats "free"');
  return p;
}

export interface ToolRegistry {
  valid: ToolSpec[];
  invalid: { slug: string; problems: string[] }[];
}

/** Whole-registry rules: unique slug, title, description, h1; no two pages with near-identical text; related slugs exist. */
export function buildToolRegistry(tools: readonly ToolSpec[]): ToolRegistry {
  const invalid: ToolRegistry['invalid'] = [];
  const valid: ToolSpec[] = [];
  const seen = { slug: new Map<string, string>(), title: new Map<string, string>(), desc: new Map<string, string>(), h1: new Map<string, string>() };
  const answers = new Map<string, string>();
  const shingled = new Map<string, Set<string>>();
  for (const t of tools) {
    const problems = toolProblems(t);
    for (const [kind, value] of [
      ['slug', t.slug],
      ['title', t.title],
      ['desc', t.metaDescription],
      ['h1', t.h1],
    ] as const) {
      const key = value.toLowerCase();
      const prior = seen[kind].get(key);
      if (prior) problems.push(`${kind} already used by ${prior}`);
      else seen[kind].set(key, t.slug);
    }
    for (const q of t.faq) {
      const key = q.answer.toLowerCase();
      const prior = answers.get(key);
      if (prior) problems.push(`answer repeated from ${prior}: ${q.question}`);
      else answers.set(key, t.slug);
    }
    const own = shingles(`${t.lead} ${t.about}`);
    for (const [slug, other] of shingled) {
      const sim = jaccard(own, other);
      if (sim >= 0.35) problems.push(`about text is ${(sim * 100).toFixed(0)} percent the same as ${slug}`);
    }
    shingled.set(t.slug, own);
    if (problems.length) invalid.push({ slug: t.slug, problems });
    else valid.push(t);
  }
  return { valid, invalid };
}

export const toolRegistry: ToolRegistry = buildToolRegistry(ALL_TOOLS);

const bySlug = new Map(toolRegistry.valid.map((t) => [t.slug, t]));
export const getTool = (slug: string): ToolSpec | undefined => bySlug.get(slug);

/** Tools that may be rendered, linked and listed in a sitemap (rule 6: never link to one that is not live). */
export const getLiveTools = (wave = toolsWave()): ToolSpec[] => toolRegistry.valid.filter((t) => isToolLive(t, wave));
export const getLiveToolsIn = (group: ToolGroup, wave = toolsWave()): ToolSpec[] => getLiveTools(wave).filter((t) => t.group === group);

/** Up to `max` related live tools: the tool's own list first, then others in its group. */
export function relatedTools(t: ToolSpec, max = 8, wave = toolsWave()): ToolSpec[] {
  const live = new Map(getLiveTools(wave).map((x) => [x.slug, x]));
  const out: ToolSpec[] = [];
  const add = (s?: ToolSpec) => s && s.slug !== t.slug && !out.includes(s) && out.length < max && out.push(s);
  for (const s of t.related ?? []) add(live.get(s));
  for (const s of live.values()) if (s.group === t.group) add(s);
  return out;
}

export const toolPath = (slug: string): string => `/tools/${slug}/`;
export const TOOLS_HUB_PATH = '/tools/';
