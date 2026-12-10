import { describe, expect, it } from 'vitest';
import type { Pixels } from '../../src/tools/file-value';
import * as op from '../../src/tools/image-ops';

// Tiny pictures with values worked out by hand. Each operation is checked on exact pixels, and none may change its input.
const pic = (width: number, height: number, px: [number, number, number, number?][]): Pixels => ({
  width,
  height,
  data: Uint8ClampedArray.from(px.flatMap(([r, g, b, a = 255]) => [r, g, b, a])),
});
const at = (p: Pixels, i: number): number[] => Array.from(p.data.slice(i * 4, i * 4 + 4));
const flat = (w: number, h: number, c: [number, number, number, number?]): Pixels =>
  pic(
    w,
    h,
    Array.from({ length: w * h }, () => c),
  );

describe('image operations', () => {
  it('grayscale uses the chosen weighting and mixes by amount', () => {
    const p = pic(1, 1, [[230, 40, 40]]);
    expect(at(op.grayscale(p, 'luma', 100), 0)).toEqual([80, 80, 80, 255]); // 48.9 + 28.6 + 2.9 = 80.4
    expect(at(op.grayscale(p, 'average', 100), 0)).toEqual([103, 103, 103, 255]); // 310 / 3
    expect(at(op.grayscale(p, 'bt601', 100), 0)).toEqual([97, 97, 97, 255]); // 68.8 + 23.5 + 4.6 = 96.8
    expect(at(op.grayscale(p, 'luma', 0), 0)).toEqual([230, 40, 40, 255]);
    expect(at(op.grayscale(p, 'luma', 50), 0)).toEqual([155, 60, 60, 255]); // halfway between 230 and 80.4, 40 and 80.4
    expect(Array.from(p.data)).toEqual([230, 40, 40, 255]); // input untouched
  });

  it('invert, sepia, threshold and posterize', () => {
    expect(at(op.invert(pic(1, 1, [[0, 100, 255, 7]])), 0)).toEqual([255, 155, 0, 7]); // alpha kept
    expect(at(op.sepia(pic(1, 1, [[100, 100, 100]]), 100), 0)).toEqual([135, 120, 94, 255]); // 135.1, 120.3, 93.7
    expect(at(op.sepia(pic(1, 1, [[255, 255, 255]]), 100), 0)).toEqual([255, 255, 239, 255]); // blue 0.937*255
    expect(
      at(
        op.threshold(
          pic(2, 1, [
            [100, 100, 100],
            [200, 200, 200],
          ]),
          128,
        ),
        0,
      ),
    ).toEqual([0, 0, 0, 255]);
    expect(
      at(
        op.threshold(
          pic(2, 1, [
            [100, 100, 100],
            [200, 200, 200],
          ]),
          128,
        ),
        1,
      ),
    ).toEqual([255, 255, 255, 255]);
    expect(at(op.posterize(pic(1, 1, [[10, 130, 250]]), 2), 0)).toEqual([0, 255, 255, 255]);
    expect(at(op.posterize(pic(1, 1, [[10, 130, 250]]), 3), 0)).toEqual([0, 128, 255, 255]); // steps of 127.5
  });

  it('hue shift: 0 and 360 degrees change nothing, 180 turns red towards cyan, grey stays grey', () => {
    const red = pic(1, 1, [[255, 0, 0]]);
    expect(at(op.hueShift(red, 0), 0)).toEqual([255, 0, 0, 255]);
    expect(at(op.hueShift(red, 360), 0)).toEqual([255, 0, 0, 255]);
    expect(at(op.hueShift(pic(1, 1, [[90, 90, 90]]), 123), 0)).toEqual([90, 90, 90, 255]);
    const half = at(op.hueShift(red, 180), 0);
    expect(half[0]).toBe(0); // the CSS matrix at 180 degrees: (-0.574, 0.426, 0.426)... red loses all red
    expect(half[1]).toBeGreaterThan(100);
  });

  it('gamma keeps black and white and lightens the middle when above 1', () => {
    const out = op.gamma(
      pic(3, 1, [
        [0, 0, 0],
        [255, 255, 255],
        [64, 64, 64],
      ]),
      2,
    );
    expect(at(out, 0).slice(0, 3)).toEqual([0, 0, 0]);
    expect(at(out, 1).slice(0, 3)).toEqual([255, 255, 255]);
    expect(at(out, 2)[0]).toBe(128); // 255 * sqrt(64/255) = 127.8
    expect(at(op.gamma(pic(1, 1, [[64, 64, 64]]), 1), 0)[0]).toBe(64);
  });

  it('blur leaves a flat picture alone and spreads a single bright pixel evenly', () => {
    expect(at(op.blur(flat(5, 5, [40, 80, 120]), 2), 12)).toEqual([40, 80, 120, 255]);
    const dot = pic(3, 3, [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [255, 255, 255],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]);
    // a 3-wide box blur in each direction spreads the dot over a 3 by 3 block: 255 / 9 = 28.3 in each
    expect(at(op.blur(dot, 1), 4)[0]).toBe(28);
    expect(at(op.blur(dot, 1), 0)[0]).toBe(28);
  });

  it('blur does not leave dark halos around a clear edge', () => {
    const edge = pic(2, 1, [
      [200, 50, 50, 255],
      [0, 0, 0, 0],
    ]);
    const out = op.blur(edge, 1);
    expect(at(out, 0).slice(0, 3)).toEqual([200, 50, 50]); // colour comes from the opaque pixel only
    expect(at(out, 0)[3]).toBeLessThan(255);
  });

  it('sharpen leaves a flat picture alone and exaggerates a step', () => {
    expect(at(op.sharpen(flat(4, 4, [90, 90, 90]), 150, 1), 5)).toEqual([90, 90, 90, 255]);
    const step = pic(4, 1, [
      [100, 100, 100],
      [100, 100, 100],
      [150, 150, 150],
      [150, 150, 150],
    ]);
    const out = op.sharpen(step, 100, 1);
    expect(at(out, 1)[0]).toBeLessThan(100); // darker on the dark side of the step
    expect(at(out, 2)[0]).toBeGreaterThan(150); // lighter on the light side
  });

  it('edges: a flat picture has none, a step has a line along it', () => {
    expect(at(op.edges(flat(4, 4, [80, 80, 80]), 100, false), 5).slice(0, 3)).toEqual([0, 0, 0]);
    expect(at(op.edges(flat(4, 4, [80, 80, 80]), 100, true), 5).slice(0, 3)).toEqual([255, 255, 255]);
    const step = pic(
      4,
      3,
      Array.from({ length: 12 }, (_x, i): [number, number, number] => (i % 4 < 2 ? [0, 0, 0] : [255, 255, 255])),
    );
    const out = op.edges(step, 100, false);
    expect(at(out, 5)[0]).toBe(255); // next to the step
    expect(at(out, 4)[0]).toBe(0); // away from it, in the first column
  });

  it('emboss: flat areas are mid grey', () => {
    expect(at(op.emboss(flat(4, 4, [10, 200, 90]), 100), 5)).toEqual([128, 128, 128, 255]);
  });

  it('vignette keeps the centre and darkens the corners', () => {
    const out = op.vignette(flat(5, 5, [200, 200, 200]), 100, 0);
    expect(at(out, 12)[0]).toBe(200); // centre
    expect(at(out, 0)[0]).toBe(0); // a full-strength corner
    expect(at(op.vignette(flat(5, 5, [200, 200, 200]), 0, 0), 0)[0]).toBe(200);
  });

  it('colour vision: white stays white, grey stays grey, red changes', () => {
    for (const k of ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as const) {
      expect(at(op.simulateVision(pic(1, 1, [[255, 255, 255]]), k), 0).slice(0, 3)).toEqual([255, 255, 255]);
      const grey = at(op.simulateVision(pic(1, 1, [[120, 120, 120]]), k), 0);
      expect(Math.abs(grey[0] - 120)).toBeLessThanOrEqual(1);
    }
    const red = at(op.simulateVision(pic(1, 1, [[255, 0, 0]]), 'protanopia'), 0);
    expect(red[0]).toBeLessThan(120); // a red-blind eye sees red as a dark, yellowish tone
    expect(red[1]).toBeGreaterThan(red[2]);
    expect(at(op.simulateVision(pic(1, 1, [[255, 0, 0]]), 'achromatopsia'), 0)[0]).toBe(127); // luma of red in linear light, back to sRGB
  });

  it('round crop takes the centre square, clears the corners of a circle and keeps its middle', () => {
    const out = op.roundCrop(flat(30, 20, [10, 20, 30]), 50);
    expect([out.width, out.height]).toEqual([20, 20]);
    expect(at(out, 0)[3]).toBe(0); // top-left corner of the square is outside the circle
    expect(at(out, 10 * 20 + 10)).toEqual([10, 20, 30, 255]); // the middle
    const square = op.roundCrop(flat(20, 20, [10, 20, 30]), 0);
    expect(at(square, 0)[3]).toBe(255); // radius 0 keeps the corners
  });
});
