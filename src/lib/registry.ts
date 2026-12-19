import { CATALOG_AUDIT } from '../config/catalog-audit';
import { COHORT1_SEO } from '../config/cohort1-seo';
import { COHORT1_PROMOTIONS } from '../config/cohort1-promotions';
import { BATCH33_REFERENCES } from '../config/batch33-references';
import { COHORT2_REFERENCES } from '../config/cohort2-references';
import { COHORT1_EXTRAS } from '../config/cohort1-extras';
import { isCohortPublished } from '../config/rollout';
import { validateAll } from './quality-gate';
import type { CalculatorConfig, Category, Tier } from './types';

export interface Registry {
  /** Every calculator that passed the quality gate, published or not. */
  readonly valid: readonly CalculatorConfig[];
  /** Calculators that failed the gate, with the reasons. They are excluded everywhere. */
  readonly excluded: readonly { slug: string; category: Category; tier: Tier; reasons: string[] }[];
}

/**
 * Pure builder, separate from the file glob so it can be tested directly.
 * - Duplicate slugs throw (a build must never silently pick one).
 * - Gate failures are logged as warnings and the calculator is excluded; the build is never failed by them.
 * - relatedSlugs that point nowhere are warned about but do not exclude the page.
 */
export function buildRegistry(configs: readonly CalculatorConfig[], warn: (message: string) => void = (m) => console.warn(m)): Registry {
  const seen = new Set<string>();
  for (const c of configs) {
    if (seen.has(c.slug)) throw new Error(`Duplicate calculator slug "${c.slug}"`);
    seen.add(c.slug);
  }

  const valid: CalculatorConfig[] = [];
  const excluded: { slug: string; category: Category; tier: Tier; reasons: string[] }[] = [];
  const results = validateAll(configs);
  for (const c of configs) {
    const result = results.get(c)!;
    if (result.pass) valid.push(c);
    else {
      excluded.push({ slug: c.slug, category: c.category, tier: c.tier, reasons: result.reasons });
      warn(
        `[registry] "${c.slug}" excluded by the quality gate: ${result.reasons.slice(0, 3).join('; ')}${result.reasons.length > 3 ? ` (+${result.reasons.length - 3} more)` : ''}`,
      );
    }
  }

  for (const c of valid) {
    const missing = c.relatedSlugs.filter((s) => !seen.has(s));
    if (missing.length) warn(`[registry] "${c.slug}" lists unknown relatedSlugs: ${missing.join(', ')}`);
  }

  return { valid, excluded };
}

const modules = import.meta.glob<{ default: CalculatorConfig }>('../calculators/*.ts', { eager: true });
// Generators (Prompt 5): each src/generators/*.ts default-exports a function returning configs.
const generatorModules = import.meta.glob<{ default: () => CalculatorConfig[] }>('../generators/*.ts', { eager: true });

export const handWritten: readonly CalculatorConfig[] = Object.values(modules).map((m) => m.default);
const generatorOfSlug = new Map<string, string>();
export const generated: readonly CalculatorConfig[] = Object.entries(generatorModules).flatMap(([path, m]) => {
  const file = path.replace(/^.*\/([^/]+)\.ts$/, '$1');
  const configs = m.default();
  for (const c of configs) generatorOfSlug.set(c.slug, file);
  return configs;
});

/** The generator file (src/generators/<name>.ts) a generated calculator comes from; undefined for a hand-written one. The browser needs it to load calculate(). */
export const generatorOf = (slug: string): string | undefined => generatorOfSlug.get(slug);

/** Attach the catalog-audit flag (if any); the config is otherwise unchanged. */
const withAudit = (c: CalculatorConfig): CalculatorConfig => {
  const audit = CATALOG_AUDIT.get(c.slug);
  return audit ? { ...c, audit } : c;
};

/** Move a calculator into Cohort 1 with its verified references (src/config/cohort1-promotions.ts). */
const withSeo = (c: CalculatorConfig): CalculatorConfig => {
  const seo = COHORT1_SEO.get(c.slug);
  return seo ? { ...c, ...seo } : c;
};

const withPromotion = (c: CalculatorConfig): CalculatorConfig => {
  const promotion = COHORT1_PROMOTIONS.get(c.slug);
  return promotion ? { ...c, tier: 1, publish: true, references: [...(c.references ?? []), ...promotion.references] } : c;
};

/** Extra questions and stated assumptions for live Cohort 1 pages (src/config/cohort1-extras.ts); the intro is never touched. */
const withExtras = (c: CalculatorConfig): CalculatorConfig => {
  const extras = COHORT1_EXTRAS.get(c.slug);
  return extras ? { ...c, faq: [...c.faq, ...(extras.faq ?? [])], assumptions: [...(c.assumptions ?? []), ...(extras.assumptions ?? [])] } : c;
};

/** Verified sources for pages that are built but not live yet (src/config/batch33-references.ts and cohort2-references.ts). */
const withBatchReferences = (c: CalculatorConfig): CalculatorConfig => {
  const refs = [...(BATCH33_REFERENCES.get(c.slug) ?? []), ...(COHORT2_REFERENCES.get(c.slug) ?? [])];
  return refs.length ? { ...c, references: [...(c.references ?? []), ...refs] } : c;
};

export const registry: Registry = buildRegistry(
  [...handWritten, ...generated].map(withAudit).map(withPromotion).map(withBatchReferences).map(withExtras).map(withSeo),
);

const bySlug = new Map(registry.valid.map((c) => [c.slug, c]));

/**
 * The one definition of "live" (CLAUDE.md rules 1, 5 and 6): the config says publish AND the flag for its
 * cohort is on. Cohort N is tier N, which is a working assumption until the build spec exists (open question 12.4).
 */
export const isPublished = (c: CalculatorConfig): boolean => c.publish && isCohortPublished(c.tier);

/** Calculators that may be rendered, linked and put in a sitemap: gate passed AND published (see isPublished). */
export function getPublishableCalculators(tier?: Tier): CalculatorConfig[] {
  return registry.valid.filter((c) => isPublished(c) && (tier === undefined || c.tier === tier));
}

/**
 * Any registered calculator, published or not. Pages must use getPublishableCalculators() for
 * routes and links (CLAUDE.md rule 6); this is for lookups where the slug is already known to be valid.
 */
export function getCalculatorBySlug(slug: string): CalculatorConfig | undefined {
  return bySlug.get(slug);
}

/** Every slug that passed the gate, including unpublished ones. Not for sitemaps or links. */
export function getAllSlugs(): string[] {
  return registry.valid.map((c) => c.slug);
}

/** Published calculators in a category by default (rule 6); pass includeUnpublished for tooling. */
export function getCalculatorsByCategory(category: Category, opts: { includeUnpublished?: boolean } = {}): CalculatorConfig[] {
  return registry.valid.filter((c) => c.category === category && (opts.includeUnpublished || isPublished(c)));
}
