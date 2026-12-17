import { describe, expect, it } from 'vitest';
import { classifyCaller, usagePoint } from '../src/mcp/usage';

const published = new Map<string, unknown>([['bmi-calculator', {}]]);

describe('classifyCaller', () => {
  it('tells health checks from crawlers, clients, scripts and browsers', () => {
    expect(classifyCaller('Mozilla/5.0+(compatible; UptimeRobot/2.0; http://www.uptimerobot.com/)')).toBe('checker');
    expect(classifyCaller('mcpbeat/0.1 (+https://mcpbeat.com/bot/; liveness check)')).toBe('checker');
    expect(classifyCaller('Glama/1.0 (+https://glama.ai/bot)')).toBe('checker');
    expect(classifyCaller('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe('search-bot');
    expect(classifyCaller('claude-code/2.1 (cli)')).toBe('ai-client');
    expect(classifyCaller('python-requests/2.33.0')).toBe('script');
    expect(classifyCaller('node')).toBe('script');
    expect(classifyCaller('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36')).toBe('browser');
    expect(classifyCaller('')).toBe('unknown');
    expect(classifyCaller(null)).toBe('unknown');
  });
});

describe('usagePoint', () => {
  it('records a tool call with a published calculator', () => {
    const p = usagePoint(
      { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'calculate', arguments: { slug: 'bmi-calculator', weight: 80 } } },
      200,
      'node',
      published,
    );
    expect(p.blobs).toEqual(['tools/call', 'calculate', 'bmi-calculator', 'script', '200']);
    expect(p.doubles).toEqual([1]);
  });

  it('drops free text: an unknown slug, tool or method is not kept', () => {
    const p = usagePoint({ method: 'tools/call', params: { name: 'secret@example.com', arguments: { slug: 'my-private-thing' } } }, 200, 'x', published);
    expect(p.blobs.slice(0, 3)).toEqual(['tools/call', '', '']);
    expect(usagePoint({ method: 'evil/stuff' }, 200, null, published).blobs[0]).toBe('other');
    expect(usagePoint('not an object', 400, null, published).blobs[0]).toBe('none');
  });

  it('never carries the input values or the User-Agent text', () => {
    const p = usagePoint(
      { method: 'tools/call', params: { name: 'calculate', arguments: { slug: 'bmi-calculator', weight: 123456 } } },
      200,
      'Mozilla/5.0 secret-agent-string',
      published,
    );
    expect(JSON.stringify(p)).not.toContain('123456');
    expect(JSON.stringify(p)).not.toContain('secret-agent-string');
  });
});
