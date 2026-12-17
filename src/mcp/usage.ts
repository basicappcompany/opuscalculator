/**
 * Usage counts for the MCP endpoint, so real use can be told from health checks and crawlers.
 *
 * One Workers Analytics Engine data point per request: which JSON-RPC method, which tool, which published calculator,
 * what kind of caller (from the User-Agent) and the HTTP status. Nothing else: no IP address, no input values, no
 * User-Agent text, no identifier. The binding is optional: with no `MCP_STATS` binding nothing is written.
 */

export type CallerKind = 'checker' | 'search-bot' | 'ai-client' | 'script' | 'browser' | 'unknown';

/** Services that only ask "is the server up?" (uptime monitors and MCP directory liveness checks). */
const CHECKERS = /uptimerobot|mcpbeat|sentineloracle|glama|contextdog|ainet-probe|alalanet|pingdom|statuscake|betterstack|better uptime|site24x7/i;
const SEARCH_BOTS = /googlebot|googleother|bingbot|applebot|keenablebot|duckduckbot|yandex|baiduspider|semrush|ahrefs|bytespider|gptbot|claudebot|perplexity/i;
const AI_CLIENTS =
  /claude|anthropic|openai|chatgpt|cursor|vscode|copilot|cline|windsurf|zed|goose|mcp-remote|modelcontextprotocol|mcp-client|fastmcp|continue/i;
const SCRIPTS = /^(node|undici|python|curl|wget|go-http|java|okhttp|axios|aiohttp|httpx|deno|bun)\b|python-requests|node-fetch/i;

/** Sort a User-Agent into a coarse kind. Checks run in this order, so a checker that says "Mozilla" is still a checker. */
export function classifyCaller(userAgent: string | null | undefined): CallerKind {
  const ua = (userAgent ?? '').trim();
  if (!ua) return 'unknown';
  if (CHECKERS.test(ua)) return 'checker';
  if (SEARCH_BOTS.test(ua)) return 'search-bot';
  if (AI_CLIENTS.test(ua)) return 'ai-client';
  if (SCRIPTS.test(ua)) return 'script';
  if (/^mozilla\//i.test(ua)) return 'browser';
  return 'unknown';
}

export interface UsagePoint {
  /** [method, tool, calculator slug, caller kind, HTTP status] */
  blobs: [string, string, string, string, string];
  doubles: [number];
  indexes: [string];
}

const METHODS = new Set(['initialize', 'ping', 'tools/list', 'tools/call', 'notifications/initialized']);
const TOOLS = new Set(['list_calculators', 'describe_calculator', 'calculate']);

/**
 * Build the data point for one request. Only values from fixed lists, or a slug that the site publishes, are kept, so a
 * caller cannot put free text or personal data into the counts.
 */
export function usagePoint(message: unknown, status: number, userAgent: string | null | undefined, published: ReadonlyMap<string, unknown>): UsagePoint {
  const m = message && typeof message === 'object' && !Array.isArray(message) ? (message as Record<string, unknown>) : {};
  const method = typeof m.method === 'string' && METHODS.has(m.method) ? m.method : m.method === undefined ? 'none' : 'other';
  const params = m.params && typeof m.params === 'object' ? (m.params as Record<string, unknown>) : {};
  const tool = method === 'tools/call' && typeof params.name === 'string' && TOOLS.has(params.name) ? params.name : '';
  const args = params.arguments && typeof params.arguments === 'object' ? (params.arguments as Record<string, unknown>) : {};
  const slug = tool && typeof args.slug === 'string' && published.has(args.slug) ? args.slug : '';
  return { blobs: [method, tool, slug, classifyCaller(userAgent), String(status)], doubles: [1], indexes: [method] };
}
