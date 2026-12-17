// Cloudflare Pages Function: the Opus Calculator MCP server at /mcp (plan/PROMPT 19, item 20.7).
//
// MCP over plain HTTP, stateless: POST one JSON-RPC message, get one JSON reply (HTTP 202 and no body for a
// notification). Read-only: it runs calculators and nothing else, stores nothing and calls no other service.
// The calculators and the protocol handler are in .mcp/mcp-core.mjs, bundled by scripts/build-mcp.ts during
// `npm run build` (generated, git-ignored), so the answers are the ones the pages show.
//
// Which calculators exist for a caller comes from /calculators.json, written by the same build as the site: the server
// cannot expose a page the site does not publish (CLAUDE.md rule 6).
//
// Limits: a 16 KB body, short values, and a best-effort per-IP rate limit that lives in one isolate's memory. That is a
// speed bump, not a guarantee: for a hard limit add a Cloudflare rate limiting rule on /mcp (README "MCP server").

import { overLimit } from '../src/mcp/rate-limit';
import { usagePoint, type UsagePoint } from '../src/mcp/usage';

// @ts-ignore the bundle is generated at build time and untyped: TypeScript errors on it before the first build and not after (so not ts-expect-error)
import * as core from '../.mcp/mcp-core.mjs';

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  /** Workers Analytics Engine dataset, bound in the Pages project (Settings, Bindings). Optional: absent means no counting. */
  MCP_STATS?: { writeDataPoint: (point: UsagePoint) => void };
}
interface Context {
  request: Request;
  env: Env;
}
interface IndexEntry {
  slug: string;
  title: string;
  category: string;
  description: string;
  url: string;
  markdown: string;
}
interface Core {
  MAX_BODY_BYTES: number;
  handleMcp: (message: unknown, index: ReadonlyMap<string, IndexEntry>) => Promise<unknown>;
}
const mcp = core as unknown as Core;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id',
};
// _headers applies to static files only, so a Function response sets its own: never cached, never indexed, never sniffed.
const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex',
  'X-Content-Type-Options': 'nosniff',
  ...CORS,
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
const rpcError = (status: number, code: number, message: string): Response => json({ jsonrpc: '2.0', id: null, error: { code, message } }, status);

// The published calculators (/calculators.json), cached for a minute per isolate.
let published: { at: number; index: Map<string, IndexEntry> } | null = null;
async function publishedIndex(request: Request, env: Env): Promise<Map<string, IndexEntry>> {
  if (published && Date.now() - published.at < 60_000) return published.index;
  const res = await env.ASSETS.fetch(new Request(new URL('/calculators.json', request.url)));
  if (!res.ok) throw new Error(`calculators.json answered ${res.status}`);
  const data = (await res.json()) as { calculators?: IndexEntry[] };
  const index = new Map((data.calculators ?? []).filter((c) => typeof c?.slug === 'string').map((c) => [c.slug, c]));
  published = { at: Date.now(), index };
  return index;
}

export const onRequestOptions = (): Response => new Response(null, { status: 204, headers: CORS });

export const onRequestGet = (): Response =>
  json(
    {
      name: 'Opus Calculator MCP server',
      transport: 'Streamable HTTP, stateless: POST one JSON-RPC message to this URL',
      tools: ['list_calculators', 'describe_calculator', 'calculate'],
      docs: 'https://opuscalculator.com/llms.txt',
    },
    405,
    { Allow: 'POST, OPTIONS' },
  );

export const onRequestPost = async ({ request, env }: Context): Promise<Response> => {
  if (overLimit(request.headers.get('CF-Connecting-IP') ?? 'unknown')) return rpcError(429, -32000, 'Too many requests. Try again in a minute.');
  const declared = Number(request.headers.get('Content-Length') ?? '0');
  if (declared > mcp.MAX_BODY_BYTES) return rpcError(413, -32600, 'Request too large.');
  const body = await request.text();
  if (body.length > mcp.MAX_BODY_BYTES) return rpcError(413, -32600, 'Request too large.');
  let message: unknown;
  try {
    message = JSON.parse(body);
  } catch {
    return rpcError(400, -32700, 'Parse error: the body is not valid JSON.');
  }
  let index: Map<string, IndexEntry>;
  try {
    index = await publishedIndex(request, env);
  } catch {
    return rpcError(503, -32000, 'The calculator index is unavailable. Try again shortly.');
  }
  const reply = await mcp.handleMcp(message, index);
  const response = reply === null ? new Response(null, { status: 202, headers: CORS }) : json(reply);
  recordUsage(env, usagePoint(message, response.status, request.headers.get('User-Agent'), index));
  return response;
};

// One count per request (see src/mcp/usage.ts). Never allowed to slow down or break an answer.
function recordUsage(env: Env, point: UsagePoint): void {
  try {
    env.MCP_STATS?.writeDataPoint(point);
  } catch {
    // counting is best effort
  }
}
