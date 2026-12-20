import { describe, expect, it } from 'vitest';
import { COHORT2_REFERENCES } from '../src/config/cohort2-references';
import { referenceProblems } from '../src/lib/references';
import { registry } from '../src/lib/registry';

describe('cohort 2 references (status item 20.30)', () => {
  const bySlug = new Map(registry.valid.map((c) => [c.slug, c]));

  it('every entry is a real tier 2 calculator, and the source reached the calculator', () => {
    for (const [slug, refs] of COHORT2_REFERENCES) {
      const calc = bySlug.get(slug);
      expect(calc, `${slug} is not in the registry`).toBeDefined();
      expect(calc?.tier, `${slug} is not tier 2`).toBe(2);
      expect(refs.length, `${slug} has no reference`).toBeGreaterThan(0);
      for (const r of refs) expect(calc?.references, `${slug} lost ${r.url}`).toContainEqual(r);
    }
  });

  it('every reference passes the reference rules and no page lists the same source twice', () => {
    for (const [slug, refs] of COHORT2_REFERENCES) {
      for (const r of refs) expect(referenceProblems(r), `${slug}: ${r.url}`).toEqual([]);
      expect(new Set(refs.map((r) => r.url)).size, `${slug} lists a source twice`).toBe(refs.length);
    }
  });
});
