import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import { COHORT1_EXTRAS } from '../src/config/cohort1-extras';
import { runWith } from '../src/lib/calc-utils';
import { getCalculatorBySlug, getPublishableCalculators } from '../src/lib/registry';

const calc = (slug: string, inputs: Record<string, unknown>) => runWith(getCalculatorBySlug(slug)!, inputs);

describe('Cohort 1 extras', () => {
  it('only name live calculators, and the registry carries them in the page', () => {
    const live = new Set(getPublishableCalculators().map((c) => c.slug));
    for (const [slug, extras] of COHORT1_EXTRAS) {
      expect(live.has(slug), slug).toBe(true);
      const page = getCalculatorBySlug(slug)!;
      for (const f of extras.faq ?? [])
        expect(
          page.faq.map((x) => x.question),
          slug,
        ).toContain(f.question);
      for (const a of extras.assumptions ?? []) expect(page.assumptions ?? [], slug).toContain(a);
    }
  });

  it('adds three questions to each page, and no added question appears twice on the site', () => {
    const count = new Map<string, number>();
    for (const c of getPublishableCalculators()) for (const f of c.faq) count.set(f.question, (count.get(f.question) ?? 0) + 1);
    for (const [slug, extras] of COHORT1_EXTRAS) {
      expect(extras.faq?.length ?? 0, slug).toBeGreaterThanOrEqual(3);
      const page = getCalculatorBySlug(slug)!;
      expect(new Set(page.faq.map((f) => f.question)).size, `${slug} repeats a question`).toBe(page.faq.length);
      for (const f of extras.faq ?? []) expect(count.get(f.question), f.question).toBe(1);
    }
  });

  it('every number quoted in an answer is what the calculator gives', () => {
    expect(calc('mean-median-mode-calculator', {})).toMatchObject({ mean: '6.2222', median: '6', range: '6' });
    expect(calc('mean-median-mode-calculator', { data: '4, 8, 6, 5, 3, 8, 9, 5, 8, 90' })).toMatchObject({ mean: '14.6', median: '7' });
    expect(calc('mean-median-mode-calculator', { data: '-2.5 4\n10' })).toMatchObject({ mean: '3.8333', median: '4', range: '12.5' });
    expect(calc('quadratic-formula-calculator', {})).toMatchObject({ roots: 'x₁ = 3 and x₂ = 2', vertex: '(2.5, -0.25)' });
    expect(calc('quadratic-formula-calculator', { a: 2, b: 3, c: -5 })).toMatchObject({ disc: '49', roots: 'x₁ = 1 and x₂ = -2.5' });
    expect(calc('quadratic-formula-calculator', { a: 1, b: -4, c: 4 })).toMatchObject({ disc: '0', roots: 'x = 2 (a double root)' });
    expect(calc('quadratic-formula-calculator', { a: 1, b: 2, c: 5 })).toMatchObject({ disc: '-16', roots: 'x = -1 ± 2i' });
    expect(calc('fraction-calculator', { n1: 3, d1: 4, op: 'add', n2: 5, d2: 6 })).toMatchObject({ result: '19/12', mixed: '1 7/12' });
    expect(calc('fraction-calculator', { n1: 1, d1: 2, op: 'div', n2: 1, d2: 3 })).toMatchObject({ result: '3/2', mixed: '1 1/2' });
    expect(calc('fraction-calculator', { n1: 2, d1: 3, op: 'mul', n2: 3, d2: 8 })).toMatchObject({ result: '1/4' });
    expect(calc('percentage-increase-calculator', {})).toMatchObject({ change: '25%' });
    expect(calc('percentage-increase-calculator', { from: 100, to: 80 })).toMatchObject({ change: '-20%' });
    expect(calc('percentage-increase-calculator', { from: 50, to: 100 })).toMatchObject({ change: '100%' });
    expect(calc('percentage-increase-calculator', { from: 100, to: 50 })).toMatchObject({ change: '-50%' });
    expect(calc('percentage-increase-calculator', { from: 60, to: 80 })).toMatchObject({ change: '33.3333%' });
    expect(calc('percentage-decrease-calculator', { o: 50, n: 40 })).toMatchObject({ pct: '20%' });
    expect(calc('percentage-decrease-calculator', { o: 80, n: 60 })).toMatchObject({ pct: '25%' });
    expect(calc('pythagorean-theorem-calculator', { find: 'a', a: 0, b: 8, c: 10 })).toMatchObject({ side: '6' });
    expect(calc('pythagorean-theorem-calculator', { find: 'c', a: 5, b: 7 })).toMatchObject({ side: '8.6023' });
    expect(calc('gcd-lcm-calculator', {})).toMatchObject({ gcd: '6', lcm: '144', steps: '3' });
    expect(calc('gcd-lcm-calculator', { a: 84, b: 36 })).toMatchObject({ gcd: '12', lcm: '252' });
    expect(calc('percentage-increase-calculator', { from: 20, to: 23 })).toMatchObject({ change: '15%' });
    expect(calc('percentage-increase-calculator', { from: 11, to: 13.75 })).toMatchObject({ change: '25%' });
    expect(calc('percentage-increase-calculator', { from: 5.3, to: 16.5 })).toMatchObject({ change: '211.3208%', diff: '11.2' });
    expect(calc('percentage-increase-calculator', { from: 5300000, to: 16500000 })).toMatchObject({ change: '211.3208%' });
    expect(calc('percentage-increase-calculator', { from: 40, to: 52 })).toMatchObject({ change: '30%', diff: '12' });
    expect(calc('percentage-decrease-calculator', { o: 10, n: 4 })).toMatchObject({ pct: '60%', amount: '6' });
    expect(calc('percentage-decrease-calculator', { o: 8, n: 2 })).toMatchObject({ pct: '75%' });
    expect(calc('percentage-decrease-calculator', { o: 6, n: 3 })).toMatchObject({ pct: '50%' });
    expect(calc('percentage-decrease-calculator', { o: 100, n: 33 })).toMatchObject({ pct: '67%', factor: '0.33' });
    expect(calc('percentage-decrease-calculator', { o: 250, n: 200 })).toMatchObject({ pct: '20%', amount: '50', factor: '0.8' });
    expect(calc('kg-to-pounds', { value: 1000 })).toMatchObject({ result: '2,204.6226' });
    expect(calc('kg-to-pounds', { value: 76.2 })).toMatchObject({ result: '167.99224' });
    expect(calc('kg-to-pounds', { value: 1.5 })).toMatchObject({ result: '3.3069339' });
    expect(calc('age-calculator', { birthDate: '1980-03-15', asOfDate: '2026-12-13' })).toMatchObject({ age: '46 years, 8 months, 28 days' });
    expect(calc('age-calculator', { birthDate: '1980-12-20', asOfDate: '2026-12-13' })).toMatchObject({
      age: '45 years, 11 months, 23 days',
      nextBirthday: 'Sunday, 20 Dec 2026, in 7 days',
    });
    expect(calc('age-calculator', { birthDate: '2010-07-01', asOfDate: '2027-12-31' })).toMatchObject({
      age: '17 years, 5 months, 30 days',
      nextBirthday: 'Saturday, 1 Jul 2028, in 183 days',
    });
    expect(calc('age-calculator', { birthDate: '1968-08-10', asOfDate: '2026-12-13' })).toMatchObject({ age: '58 years, 4 months, 3 days' });
    expect(calc('cm-to-inches', { centimeters: 184.5 })).toMatchObject({ inches: '72.64', feetInches: '6 ft 0.64 in' });
    expect(calc('cm-to-inches', { centimeters: 605 })).toMatchObject({ inches: '238.19', feetInches: '19 ft 10.19 in', fraction: '238 3/16 in' });
    expect(calc('cm-to-inches', { centimeters: 20 })).toMatchObject({ inches: '7.87', fraction: '7 7/8 in' });
    expect(calc('cm-to-inches', { centimeters: 5 })).toMatchObject({ inches: '1.97', fraction: '1 15/16 in' });
    // Pounds and ounces, worked by hand in the answer: the whole pounds, then the remainder times 16 (exact factor 0.45359237 kg per lb).
    const lb = new Decimal('76.2').div('0.45359237');
    expect(lb.floor().toString()).toBe('167');
    expect(lb.minus(lb.floor()).times(16).toFixed(1)).toBe('15.9');
  });
});
