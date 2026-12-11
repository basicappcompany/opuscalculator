import type { APIRoute } from 'astro';
import { llmsTxt } from '../lib/markdown';
import { getPublishableCalculators } from '../lib/registry';
import { absoluteUrl } from '../lib/seo';
import { getLiveTools } from '../tools/registry';

// What the site is, one line per published calculator and one per live tool, for AI assistants and agents (plan/PROMPT 19).
// Published calculators and live tools only (CLAUDE.md rule 6), so switching a cohort or a tool wave on adds its pages here in the same build.
export const GET: APIRoute = () =>
  new Response(
    llmsTxt(getPublishableCalculators(), {
      mcpUrl: absoluteUrl('/mcp'),
      tools: getLiveTools().map((t) => ({ slug: t.slug, name: t.name, lead: t.lead })),
    }),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
