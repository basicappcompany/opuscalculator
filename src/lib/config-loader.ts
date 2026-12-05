import type { CalculatorConfig } from './types';

/**
 * Browser-side loader. `import.meta.glob` without `eager` makes one lazy chunk per file, so a page downloads only the code it needs,
 * never the whole catalogue. Do not import the registry from client code: it pulls in every calculator.
 *
 * A hand-written calculator is one file (src/calculators/<slug>.ts). A generated one has no file of its own: it is one config out of
 * the list its generator returns (src/generators/<source>.ts), so the page passes the generator's name (`source`) and this loads that
 * chunk and picks the slug out of it.
 */
const handWritten = import.meta.glob<{ default: CalculatorConfig }>('../calculators/*.ts');

type GeneratorModule = {
  default: () => CalculatorConfig[];
  /** Optional: build just one calculator. A generator with hundreds of pages (units) offers it so a page does not build them all. */
  buildOne?: (slug: string) => CalculatorConfig | undefined;
};
const generators = import.meta.glob<GeneratorModule>('../generators/*.ts');

/** A generator's whole list, built once however many of its calculators are asked for. */
const lists = new Map<string, Map<string, CalculatorConfig>>();
/** Each calculator is loaded once per page, however often the widget asks (every keystroke, a currency change, a clicked row). */
const loaded = new Map<string, Promise<CalculatorConfig>>();

async function load(slug: string, source: string | undefined): Promise<CalculatorConfig> {
  const own = handWritten[`../calculators/${slug}.ts`];
  if (own) return (await own()).default;

  const importer = source ? generators[`../generators/${source}.ts`] : undefined;
  if (!source || !importer) throw new Error(`No calculator file for slug "${slug}"`);
  const module = await importer();
  const one = module.buildOne?.(slug);
  if (one) return one;
  let list = lists.get(source);
  if (!list) {
    list = new Map(module.default().map((c) => [c.slug, c]));
    lists.set(source, list);
  }
  const config = list.get(slug);
  if (!config) throw new Error(`Generator "${source}" has no calculator "${slug}"`);
  return config;
}

export function loadCalculatorConfig(slug: string, source?: string): Promise<CalculatorConfig> {
  const key = `${source ?? ''}:${slug}`;
  let pending = loaded.get(key);
  if (!pending) {
    pending = load(slug, source);
    loaded.set(key, pending);
    // A failure is not kept: the next call tries again (a chunk that failed to download may succeed on a retry).
    pending.catch(() => loaded.delete(key));
  }
  return pending;
}
