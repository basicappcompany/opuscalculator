import { describe, expect, it } from 'vitest';
import { defaultInputs } from '../src/lib/calc-utils';
import { loadCalculatorConfig } from '../src/lib/config-loader';
import { generatorOf, getPublishableCalculators, registry } from '../src/lib/registry';
import { toWidgetSpec } from '../src/lib/widget-spec';

// The widget loads calculate() and the validators in the browser through this loader. Until 5 Dec 2026 it knew only the hand-written
// calculators, so typing into any generated page (all the live converters among them) threw "No calculator file for slug" and the
// result never changed. The server HTML hid it: the default result is in the page, so nothing looked wrong until someone typed.
describe('browser config loader', () => {
  const generated = registry.valid.filter((c) => generatorOf(c.slug));
  const firstOfEachGenerator = [...new Map(generated.map((c) => [generatorOf(c.slug)!, c])).values()];
  const live = getPublishableCalculators();

  it('every generated calculator names the generator file it comes from', () => {
    expect(generated.length).toBeGreaterThan(1000);
    expect(firstOfEachGenerator.length).toBeGreaterThan(20);
    for (const c of registry.valid) {
      const isHandWritten = !generatorOf(c.slug);
      // A calculator is one or the other, never neither: a slug with no source and no file of its own cannot be loaded.
      if (isHandWritten) expect(() => toWidgetSpec(c), c.slug).not.toThrow();
    }
  });

  it('loads every live calculator and gets the same default result as the page', async () => {
    expect(live.length).toBeGreaterThan(20);
    for (const c of live) {
      const loaded = await loadCalculatorConfig(c.slug, generatorOf(c.slug));
      expect(loaded.slug).toBe(c.slug);
      expect(loaded.calculate(defaultInputs(loaded)), c.slug).toEqual(toWidgetSpec(c).initialResults);
    }
  }, 120_000);

  it('loads one calculator from every generator file', async () => {
    for (const c of firstOfEachGenerator) {
      const loaded = await loadCalculatorConfig(c.slug, generatorOf(c.slug));
      expect(loaded.calculate(defaultInputs(loaded)), `${generatorOf(c.slug)}: ${c.slug}`).toEqual(toWidgetSpec(c).initialResults);
    }
  }, 120_000);

  it('a converter built on its own gives the same answers as the one built with all the others', async () => {
    const units = await import('../src/generators/units');
    const all = new Map(units.default().map((c) => [c.slug, c]));
    for (const slug of ['km-to-miles', 'gallons-to-liters', 'celsius-to-fahrenheit', 'fahrenheit-to-celsius', 'pounds-to-kg']) {
      const alone = units.buildOne(slug)!;
      for (const value of ['0', '1', '10', '37.5', '-40', '1000']) {
        expect(alone.calculate({ value }), `${slug} ${value}`).toEqual(all.get(slug)!.calculate({ value }));
      }
    }
    expect(units.buildOne('no-such-converter')).toBeUndefined();
  }, 120_000);

  it('says what is wrong when it cannot find a calculator', async () => {
    await expect(loadCalculatorConfig('km-to-miles')).rejects.toThrow('No calculator file for slug "km-to-miles"');
    await expect(loadCalculatorConfig('no-such-calculator', 'units')).rejects.toThrow('has no calculator "no-such-calculator"');
  });
});
