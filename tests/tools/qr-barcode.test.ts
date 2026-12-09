import { describe, expect, it } from 'vitest';
import { code128, ean13FromDigits, gs1CheckDigit, upcaFromDigits } from '../../src/tools/barcode';
import { byteCapacity, encodeQr, maxBytes } from '../../src/tools/qr';

// The QR encoder and the barcode encoders were also checked, when written, by decoding their pictures with jsQR (every version
// and level, at and just under capacity) and ZXing (Code 128 with all 95 characters, EAN-13, UPC-A). Those decoders are not
// dependencies, so these tests pin what the standards fix: capacities, finder patterns, check digits and symbol widths.

describe('QR encoder', () => {
  it('has the byte capacities the standard lists', () => {
    expect([byteCapacity(1, 'L'), byteCapacity(1, 'M'), byteCapacity(1, 'Q'), byteCapacity(1, 'H')]).toEqual([17, 14, 11, 7]);
    expect([byteCapacity(2, 'L'), byteCapacity(3, 'M'), byteCapacity(5, 'M'), byteCapacity(9, 'M')]).toEqual([32, 42, 84, 180]);
    expect(maxBytes('M')).toBe(412);
  });

  it('picks the smallest version and draws three finder patterns and the dark module', () => {
    const c = encodeQr('HELLO', 'L');
    expect(c.version).toBe(1);
    expect(c.size).toBe(21);
    for (const [ox, oy] of [
      [0, 0],
      [14, 0],
      [0, 14],
    ]) {
      for (let d = 0; d < 7; d++) {
        expect(c.modules[oy][ox + d], 'top row of a finder').toBe(true);
        expect(c.modules[oy + 6][ox + d]).toBe(true);
      }
      expect(c.modules[oy + 3][ox + 3]).toBe(true);
      expect(c.modules[oy + 1][ox + 1]).toBe(false);
    }
    expect(c.modules[c.size - 8][8]).toBe(true);
    expect(encodeQr('x'.repeat(17), 'L').version).toBe(1);
    expect(encodeQr('x'.repeat(18), 'L').version).toBe(2);
  });

  it('is deterministic and refuses text that does not fit', () => {
    expect(encodeQr('https://opuscalculator.com/', 'Q').modules).toEqual(encodeQr('https://opuscalculator.com/', 'Q').modules);
    expect(() => encodeQr('x'.repeat(maxBytes('L') + 1), 'L')).toThrow('Too long');
  });
});

describe('barcodes', () => {
  it('computes the GS1 check digit on known numbers', () => {
    expect(gs1CheckDigit('590123412345')).toBe(7);
    expect(gs1CheckDigit('400638133393')).toBe(1);
    expect(gs1CheckDigit('03600029145')).toBe(2);
  });

  it('draws EAN-13 and UPC-A as 95 modules between guards, and rejects a wrong check digit', () => {
    const e = ean13FromDigits('590123412345').modules;
    expect(e).toHaveLength(95);
    expect(e.startsWith('101')).toBe(true);
    expect(e.endsWith('101')).toBe(true);
    expect(e.slice(45, 50)).toBe('01010');
    expect(upcaFromDigits('03600029145').modules).toHaveLength(95);
    expect(() => ean13FromDigits('5901234123458')).toThrow('should be 7');
  });

  it('makes every Code 128 symbol 11 modules wide and the stop 13, for all 95 characters', () => {
    const all = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
    expect(code128(all).modules).toHaveLength(11 * (95 + 2) + 13);
    expect(code128('A').detail['Check value']).toBe('34');
    expect(() => code128('é')).toThrow('plain keyboard characters');
  });
});
