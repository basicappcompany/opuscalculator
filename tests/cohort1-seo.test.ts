import { describe, expect, it } from 'vitest';
import { COHORT1_SEO } from '../src/config/cohort1-seo';
import { getCalculatorBySlug, isPublished } from '../src/lib/registry';

describe('COHORT1_SEO', () => {
  it('only names live calculators and applies the wording', () => {
    for (const [slug, seo] of COHORT1_SEO) {
      const c = getCalculatorBySlug(slug);
      expect(c, slug).toBeDefined();
      expect(isPublished(c!), slug).toBe(true);
      if (seo.title) expect(c!.title).toBe(seo.title);
      if (seo.metaDescription) expect(c!.metaDescription).toBe(seo.metaDescription);
    }
  });

  it('keeps titles within 60 characters and descriptions between 120 and 155', () => {
    for (const [slug, seo] of COHORT1_SEO) {
      if (seo.title) expect(seo.title.length, `${slug} title`).toBeLessThanOrEqual(60);
      if (seo.metaDescription) {
        expect(seo.metaDescription.length, `${slug} description`).toBeGreaterThanOrEqual(120);
        expect(seo.metaDescription.length, `${slug} description`).toBeLessThanOrEqual(155);
      }
    }
  });
});
