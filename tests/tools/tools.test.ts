import { describe, expect, it } from 'vitest';
import { blocksText, contextAt, fixedContext, runTool, defaultValues, initialBlocks } from '../../src/tools/engine';
import { ALL_TOOLS, buildToolRegistry, getLiveTools, isToolLive, toolRegistry, toolProblems, relatedTools } from '../../src/tools/registry';
import { WAVE_2_SLUGS } from '../../src/tools/waves';
import { waveOf } from '../../src/tools/registry';
import { LOADED_GROUPS, loadTool } from '../../src/tools/loader';
import { TOOL_GROUPS } from '../../src/tools/types';

describe('tools registry', () => {
  it('every tool passes the quality gate and the whole-registry rules', () => {
    expect(toolRegistry.invalid, JSON.stringify(toolRegistry.invalid, null, 1)).toEqual([]);
    expect(toolRegistry.valid.length).toBe(ALL_TOOLS.length);
  });

  it('every group that has a tool has a loader the widget can use', () => {
    for (const g of new Set(ALL_TOOLS.map((t) => t.group))) expect(LOADED_GROUPS, g).toContain(g);
    for (const t of ALL_TOOLS) expect(TOOL_GROUPS).toContain(t.group);
  });

  it('every group has at least one tool (a group file left out of the registry fails here)', () => {
    for (const g of TOOL_GROUPS) expect(ALL_TOOLS.filter((t) => t.group === g).length, g).toBeGreaterThan(0);
  });

  it('the browser loader finds every tool by slug in its group file', async () => {
    for (const t of ALL_TOOLS) expect((await loadTool(t.slug, t.group)).slug).toBe(t.slug);
  });

  it('known answers: every check of every tool shows what it must', () => {
    for (const t of ALL_TOOLS) {
      expect(t.checks.length, t.slug).toBeGreaterThan(0);
      for (const c of t.checks) {
        const text = blocksText(runTool(t, c.values ?? {}, contextAt(t.slug, c.now)));
        for (const want of c.includes) expect(text, `${t.slug} ${JSON.stringify(c.values ?? {})}`).toContain(want);
      }
    }
  });

  it('the default result never errors and is the same every time (rule 2: it is in the page HTML)', () => {
    for (const t of ALL_TOOLS) {
      const a = initialBlocks(t);
      expect(
        a.some((b) => b.kind === 'message' && b.tone === 'error'),
        t.slug,
      ).toBe(false);
      expect(JSON.stringify(a), t.slug).toBe(JSON.stringify(initialBlocks(t)));
    }
  });

  it('a field has a default and select defaults are among their options', () => {
    for (const t of ALL_TOOLS) {
      expect(Object.keys(defaultValues(t.fields)).length).toBe(t.fields.length);
      for (const f of t.fields)
        if (f.type === 'select')
          expect(
            f.options?.map((o) => o[0]),
            `${t.slug}.${f.name}`,
          ).toContain(f.default);
    }
  });

  it('rejects a thin or templated page', () => {
    const base = ALL_TOOLS[0];
    expect(toolProblems({ ...base, about: 'Too short.' }).join(' ')).toContain('about is');
    expect(toolProblems({ ...base, faq: base.faq.slice(0, 2) }).join(' ')).toContain('at least four questions');
    expect(toolProblems({ ...base, faq: base.faq.map((f) => ({ ...f, answer: 'Image.' })) }).join(' ')).toContain('answer too short');
    const dup = buildToolRegistry([base, { ...base, slug: 'other-slug' }]);
    expect(dup.invalid[0].problems.join(' ')).toMatch(/already used|repeated/);
  });
});

describe('tools rollout (rule 5 and 6)', () => {
  it('nothing is live by default, so no page, link or sitemap entry exists', () => {
    expect(getLiveTools(0)).toEqual([]);
  });
  it('wave 1 lists only wave 1 tools, and wave 3 lists all', () => {
    const w1 = getLiveTools(1);
    expect(w1.length).toBeGreaterThan(0);
    for (const t of w1) expect(t.wave).toBe(1);
    expect(getLiveTools(3).length).toBe(ALL_TOOLS.length);
    expect(isToolLive({ ...ALL_TOOLS[0], wave: undefined }, 2)).toBe(false);
  });
  it('related tools are live ones only', () => {
    for (const t of ALL_TOOLS) for (const r of relatedTools(t, 20, 1)) expect(r.wave).toBe(1);
  });
});

describe('tool waves', () => {
  it('every wave 2 slug is a real tool, listed once, and not already wave 1', () => {
    const slugs = new Set(ALL_TOOLS.map((t) => t.slug));
    expect(new Set(WAVE_2_SLUGS).size).toBe(WAVE_2_SLUGS.length);
    for (const s of WAVE_2_SLUGS) {
      expect(slugs.has(s), `${s} is not a tool`).toBe(true);
      expect(ALL_TOOLS.find((t) => t.slug === s)?.wave, `${s} is wave 1 and also listed for wave 2`).toBeUndefined();
    }
  });

  it('waves 1, 2 and 3 all have tools, so raising TOOLS_WAVE by one always changes something', () => {
    for (const w of [1, 2, 3]) expect(ALL_TOOLS.filter((t) => waveOf(t) === w).length, `wave ${w}`).toBeGreaterThan(0);
    expect(ALL_TOOLS.filter((t) => waveOf(t) === 2).length).toBe(WAVE_2_SLUGS.length);
  });
});
