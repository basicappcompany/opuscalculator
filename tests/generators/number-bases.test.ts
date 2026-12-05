import { describe, expect, it } from 'vitest';
import generate from '../../src/generators/number-bases';
import { runWith } from '../../src/lib/calc-utils';

const configs = generate();
const by = (slug: string) => {
  const c = configs.find((x) => x.slug === slug);
  if (!c) throw new Error(`no page ${slug}`);
  return c;
};
const run = (slug: string, x: string) => runWith(by(slug), { x });

describe('number-base pages', () => {
  it('has the twelve ordered pairs among binary, octal, decimal and hex, plus the two text pages', () => {
    expect(configs).toHaveLength(14);
    for (const a of ['binary', 'octal', 'decimal', 'hex'])
      for (const b of ['binary', 'octal', 'decimal', 'hex'])
        if (a !== b)
          expect(
            configs.some((c) => c.slug === `${a}-to-${b}-converter`),
            `${a} to ${b}`,
          ).toBe(true);
  });

  it('shows the working for each way of converting', () => {
    expect(run('binary-to-decimal-converter', '101101').working).toBe('32 + 8 + 4 + 1 = 45');
    expect(run('hex-to-decimal-converter', '1F4').working).toBe('1 × 256 + 15 × 16 + 4 × 1 = 500');
    expect(run('decimal-to-hex-converter', '255').working).toBe(
      '255 ÷ 16 = 15 remainder 15 (F); 15 ÷ 16 = 0 remainder 15 (F). Reading the remainders from the last step back to the first gives FF.',
    );
    expect(run('binary-to-hex-converter', '10111110').working).toContain('1011 1110');
    expect(run('binary-to-hex-converter', '10111110').working).toContain('B E');
    expect(run('hex-to-binary-converter', 'FF').working).toContain('1111 1111');
    expect(run('octal-to-hex-converter', '377').result).toBe('FF');
  });

  it('accepts prefixes, spaces, underscores and either case, and rejects digits outside the base', () => {
    expect(run('hex-to-decimal-converter', '0xff').result).toBe('255');
    expect(run('binary-to-decimal-converter', '0b1111 0000').result).toBe('240');
    expect(run('binary-to-decimal-converter', '1111_0000').result).toBe('240');
    expect(run('binary-to-decimal-converter', '102').result).toBe('That is not a valid number in this base');
    expect(run('octal-to-decimal-converter', '8').result).toBe('That is not a valid number in this base');
    expect(run('hex-to-decimal-converter', '').result).toBe('That is not a valid number in this base');
    expect(run('hex-to-decimal-converter', 'G1').result).toBe('That is not a valid number in this base');
  });

  it('is exact for large numbers, up to 64 digits, and refuses more', () => {
    expect(run('hex-to-decimal-converter', 'FFFFFFFFFFFFFFFF').result).toBe('18,446,744,073,709,551,615');
    expect(run('decimal-to-hex-converter', '18446744073709551616').result).toBe('10000000000000000');
    const ok = '1'.repeat(64);
    expect(run('binary-to-decimal-converter', ok).result).toBe('18,446,744,073,709,551,615');
    expect(run('binary-to-decimal-converter', `${ok}1`).result).toBe('That is not a valid number in this base');
  });

  it('handles zero, and a long division is cut short with its step count', () => {
    expect(run('decimal-to-binary-converter', '0').result).toBe('0');
    expect(run('decimal-to-binary-converter', '0').working).toBe('Zero is 0 in every base.');
    expect(run('decimal-to-binary-converter', '0').bits).toBe('1 bit');
    expect(run('decimal-to-binary-converter', '1000000').working).toContain('(20 steps in all)');
  });

  it('every page converts back to what it started with', () => {
    const pairs = configs.filter((c) => /^(binary|octal|decimal|hex)-to-(binary|octal|decimal|hex)-converter$/.test(c.slug));
    for (const c of pairs) {
      const [from, , to] = c.slug.split('-');
      const sample = String(c.inputs[0].default);
      const forward = String(runWith(c, { x: sample }).result).replace(/,/g, '');
      const back = by(`${to}-to-${from}-converter`);
      const again = String(runWith(back, { x: forward }).result).replace(/,/g, '');
      expect(again.replace(/^0+(?=.)/, ''), c.slug).toBe(sample.toUpperCase().replace(/^0+(?=.)/, ''));
    }
  });

  it('text pages round-trip ASCII and refuse anything else', () => {
    const bin = String(runWith(by('text-to-binary-converter'), { x: 'Hello, World!' }).bin);
    expect(bin.split(' ')).toHaveLength(13);
    expect(runWith(by('binary-to-text-converter'), { x: bin }).text).toBe('Hello, World!');
    expect(runWith(by('text-to-binary-converter'), { x: 'café' }).bin).toContain('ASCII');
    expect(runWith(by('binary-to-text-converter'), { x: '0100100' }).text).toContain('whole groups of 8');
    expect(runWith(by('binary-to-text-converter'), { x: '11111111' }).text).toContain('outside ASCII');
  });
});
