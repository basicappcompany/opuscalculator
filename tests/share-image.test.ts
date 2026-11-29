import { describe, expect, it } from 'vitest';
import { fitSize, layoutResultImage, wrapText, type CardInput, type Font, type Measure } from '../src/lib/share-image';

// A fixed-width fake font: every character is half the font size wide, so wrapping is exact and needs no browser.
const measure: Measure = (text, font) => Array.from(text).length * font.size * 0.5;
const f = (size: number, weight: number | string = 400): Font => ({ family: 'x', weight, size });

describe('wrapText', () => {
  it('keeps short text on one line and collapses whitespace', () => {
    expect(wrapText('  a   b ', 100, f(10), measure, 2)).toEqual(['a b']);
    expect(wrapText('', 100, f(10), measure, 2)).toEqual([]);
  });
  it('wraps at word boundaries', () => {
    expect(wrapText('one two three four', 50, f(10), measure, 5)).toEqual(['one two', 'three four']);
  });
  it('breaks a token wider than a line by characters', () => {
    expect(wrapText('1234567890123', 25, f(10), measure, 5)).toEqual(['12345', '67890', '123']);
  });
  it('cuts cleanly with an ellipsis when there are too many lines', () => {
    const lines = wrapText('one two three four five six', 50, f(10), measure, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]?.endsWith('…')).toBe(true);
    for (const l of lines) expect(measure(l, f(10))).toBeLessThanOrEqual(50);
  });
});

describe('fitSize', () => {
  it('leaves a fitting value alone and shrinks a long one, never below half', () => {
    expect(fitSize('123', 100, f(20), measure)).toBe(20);
    expect(fitSize('1234567890', 50, f(20), measure)).toBe(10);
    expect(fitSize('1'.repeat(100), 50, f(20), measure)).toBe(10);
  });
});

const input = (rows: CardInput['rows'], title = 'Mortgage calculator'): CardInput => ({
  title,
  rows,
  note: 'Exact decimal arithmetic',
  address: 'opuscalculator.com/calculators/mortgage-calculator/',
  brand: 'Opus Calculator',
  cardWidth: 400,
  padding: 24,
  margin: 32,
  shadow: 6,
  textFont: f(14, 500),
  noteFont: f(12, 700),
});

describe('layoutResultImage', () => {
  const rows: CardInput['rows'] = [
    { label: 'Monthly payment', value: '$1,896.20', kind: 'headline', labelFont: f(14), valueFont: f(36, 800) },
    { label: 'Total interest', value: '$382,633.12', kind: 'detail', labelFont: f(14), valueFont: f(18, 800) },
  ];
  it('puts every string of the card in the picture, inside the canvas', () => {
    const layout = layoutResultImage(input(rows), measure);
    const text = layout.ops.map((o) => (o.type === 'text' ? o.text : ''));
    for (const s of ['Mortgage calculator', 'Monthly payment', '$1,896.20', 'Total interest', '$382,633.12', 'Exact decimal arithmetic', 'Opus Calculator']) {
      expect(text).toContain(s);
    }
    for (const o of layout.ops) if (o.type === 'text') expect(o.y).toBeLessThanOrEqual(layout.height);
    expect(layout.card.y + layout.card.h).toBeLessThan(layout.height);
    expect(layout.width).toBe(464);
  });
  it('handles a very long number and a very long label without overflowing the card', () => {
    const long: CardInput['rows'] = [
      {
        label: 'A very long label that keeps going and going for several lines of text in the card',
        value: '9'.repeat(60),
        kind: 'headline',
        labelFont: f(14),
        valueFont: f(36, 800),
      },
      { label: 'Another long detail label that cannot sit beside its value', value: '1'.repeat(40), kind: 'detail', labelFont: f(14), valueFont: f(18, 800) },
    ];
    const layout = layoutResultImage(input(long, 'T'.repeat(200)), measure);
    for (const o of layout.ops) {
      if (o.type !== 'text' || o.role === 'footer') continue;
      expect(measure(o.text, o.font)).toBeLessThanOrEqual(401);
    }
    expect(layout.ops.filter((o) => o.type === 'text' && o.role === 'caption')).toHaveLength(2);
  });
});
