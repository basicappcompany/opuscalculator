import { describe, expect, it } from 'vitest';
import { toolsForCalculator } from '../../src/tools/contextual';
import { getLiveTools, toolRegistry } from '../../src/tools/registry';

describe('tools that go with a calculator', () => {
  it('matches whole words of the slug', () => {
    expect(toolsForCalculator('business-days-calculator', 4, 1)[0]).toBe('working-days');
    expect(toolsForCalculator('days-between-dates-calculator', 4, 1)).toContain('date-difference');
    expect(toolsForCalculator('megabytes-to-kilobytes', 4, 1)).toEqual(['file-size-converter', 'download-time-calculator']);
    expect(toolsForCalculator('dice-sum-probability-calculator', 4, 1)).toContain('dice-roller');
    // "percentage" contains "age" and "mortgage" contains "age": neither is a date calculator
    expect(toolsForCalculator('percentage-calculator', 4, 1)).toEqual([]);
    // unit conversions, a capacitor "combination" and a clock-hand angle are not dates, chance or time zones
    for (const slug of [
      'seconds-to-days',
      'days-to-weeks',
      'capacitor-combination-calculator',
      'clock-hand-angle-calculator',
      'hamming-code-parity-bits-calculator',
      'birthday-problem-calculator',
    ])
      expect(toolsForCalculator(slug, 4, 1)).toEqual([]);
    expect(toolsForCalculator('mortgage-calculator', 4, 1)).toEqual([]);
  });

  it('returns nothing while no tool is live (rule 6), and never more than the cap', () => {
    expect(toolsForCalculator('business-days-calculator', 4, 0)).toEqual([]);
    expect(toolsForCalculator('days-between-dates-calculator', 2, 3)).toHaveLength(2);
  });

  it('only names tools that exist and are live in wave 1', () => {
    const all = new Set(toolRegistry.valid.map((t) => t.slug));
    const wave1 = new Set(getLiveTools(1).map((t) => t.slug));
    const sample = [
      'business-days-calculator',
      'days-to-weeks',
      'gigabytes-to-megabytes',
      'coin-flip-probability',
      'invoice-vat-calculator',
      'roman-numeral-converter',
      'time-zone-converter',
    ];
    for (const slug of sample)
      for (const t of toolsForCalculator(slug, 8, 1)) {
        expect(all.has(t)).toBe(true);
        expect(wave1.has(t)).toBe(true);
      }
  });
});
