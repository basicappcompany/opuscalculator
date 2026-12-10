import type { ToolClock, ToolField, ToolGroup, ToolSpec, Values, Block, RunContext } from '../types';

/** Compact way to write a tool: the FAQ is a list of [question, answer] pairs and the h1 defaults to the name. */
export interface ToolInput {
  slug: string;
  name: string;
  title: string;
  desc: string;
  lead: string;
  about: string;
  steps: string[];
  faq: [string, string][];
  fields: ToolField[];
  run: (v: Values, ctx: RunContext) => Block[];
  checks: ToolSpec['checks'];
  h1?: string;
  wave?: 1 | 2 | 3;
  related?: string[];
  relatedCalculators?: string[];
  keywords?: string[];
  regenerate?: boolean;
  /** For a tool that ticks (timer, stopwatch, world clock). See ToolClock. */
  clock?: ToolClock;
}

export const makeTool =
  (group: ToolGroup) =>
  (o: ToolInput): ToolSpec => ({
    slug: o.slug,
    group,
    name: o.name,
    title: o.title,
    metaDescription: o.desc,
    h1: o.h1 ?? o.name,
    lead: o.lead,
    about: o.about,
    steps: o.steps,
    faq: o.faq.map(([question, answer]) => ({ question, answer })),
    fields: o.fields,
    run: o.run,
    checks: o.checks,
    ...(o.wave ? { wave: o.wave } : {}),
    ...(o.related ? { related: o.related } : {}),
    ...(o.relatedCalculators ? { relatedCalculators: o.relatedCalculators } : {}),
    ...(o.keywords ? { keywords: o.keywords } : {}),
    ...(o.regenerate ? { regenerate: true } : {}),
    ...(o.clock ? { clock: o.clock } : {}),
  });
