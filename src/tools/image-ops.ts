/**
 * Picture operations for the image tools. Each takes the pixels of a picture (red, green, blue, alpha, row by row) and returns a new
 * picture; none changes its input. They are plain functions of numbers so the known-answer tests can check them on tiny pictures
 * worked out by hand. Pixel arithmetic runs on whole numbers and ordinary numbers for speed (a picture has up to 640,000 pixels);
 * any figure shown to the visitor is formatted with decimal.js by the tool.
 */
import type { Pixels } from './file-value';

const clamp = (n: number): number => (n < 0 ? 0 : n > 255 ? 255 : Math.round(n));
const copy = (p: Pixels): Pixels => ({ width: p.width, height: p.height, data: new Uint8ClampedArray(p.data) });

/** Rec. 709 luma, the weighting most editors use for "brightness". */
export const luma = (r: number, g: number, b: number): number => r * 0.2126 + g * 0.7152 + b * 0.0722;

/** Apply a function that turns one pixel's red, green and blue into new ones. Alpha stays. */
function perPixel(p: Pixels, fn: (r: number, g: number, b: number) => [number, number, number]): Pixels {
  const out = copy(p);
  const d = out.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = fn(d[i], d[i + 1], d[i + 2]);
    d[i] = clamp(r);
    d[i + 1] = clamp(g);
    d[i + 2] = clamp(b);
  }
  return out;
}

/** Mix each channel between the original (amount 0) and the changed value (amount 100). */
const mix = (from: number, to: number, amount: number): number => from + ((to - from) * amount) / 100;

export type GrayMode = 'luma' | 'average' | 'bt601';
export function grayscale(p: Pixels, mode: GrayMode, amount: number): Pixels {
  return perPixel(p, (r, g, b) => {
    const y = mode === 'average' ? (r + g + b) / 3 : mode === 'bt601' ? r * 0.299 + g * 0.587 + b * 0.114 : luma(r, g, b);
    return [mix(r, y, amount), mix(g, y, amount), mix(b, y, amount)];
  });
}

export const invert = (p: Pixels): Pixels => perPixel(p, (r, g, b) => [255 - r, 255 - g, 255 - b]);

export function sepia(p: Pixels, amount: number): Pixels {
  return perPixel(p, (r, g, b) => [
    mix(r, 0.393 * r + 0.769 * g + 0.189 * b, amount),
    mix(g, 0.349 * r + 0.686 * g + 0.168 * b, amount),
    mix(b, 0.272 * r + 0.534 * g + 0.131 * b, amount),
  ]);
}

/** Pixels at or above the level become white and the rest black. */
export function threshold(p: Pixels, level: number): Pixels {
  return perPixel(p, (r, g, b) => {
    const v = luma(r, g, b) >= level ? 255 : 0;
    return [v, v, v];
  });
}

/** Keep only `levels` different values per channel. */
export function posterize(p: Pixels, levels: number): Pixels {
  const step = 255 / (levels - 1);
  const q = (c: number): number => Math.round(Math.round(c / step) * step);
  return perPixel(p, (r, g, b) => [q(r), q(g), q(b)]);
}

/** Turn the hues by an angle, with the same matrix as the CSS hue-rotate filter. */
export function hueShift(p: Pixels, degrees: number): Pixels {
  const a = (degrees * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const m = [
    0.213 + c * 0.787 - s * 0.213,
    0.715 - c * 0.715 - s * 0.715,
    0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143,
    0.715 + c * 0.285 + s * 0.14,
    0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787,
    0.715 - c * 0.715 + s * 0.715,
    0.072 + c * 0.928 + s * 0.072,
  ];
  return perPixel(p, (r, g, b) => [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b]);
}

/** Gamma above 1 lightens the middle tones, below 1 darkens them; black and white stay. */
export function gamma(p: Pixels, g: number): Pixels {
  const lut = Array.from({ length: 256 }, (_x, i) => clamp(255 * Math.pow(i / 255, 1 / g)));
  return perPixel(p, (r, gg, b) => [lut[r], lut[gg], lut[b]]);
}

/** Box blur by a radius in pixels, on premultiplied colour so that clear edges do not leave dark halos. */
export function blur(p: Pixels, radius: number): Pixels {
  const { width: w, height: h } = p;
  const n = w * h;
  let cur: Float32Array = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = p.data[i * 4 + 3] / 255;
    cur[i * 4] = p.data[i * 4] * a;
    cur[i * 4 + 1] = p.data[i * 4 + 1] * a;
    cur[i * 4 + 2] = p.data[i * 4 + 2] * a;
    cur[i * 4 + 3] = p.data[i * 4 + 3];
  }
  const pass = (src: Float32Array, horizontal: boolean): Float32Array => {
    const dst = new Float32Array(src.length);
    const lines = horizontal ? h : w;
    const len = horizontal ? w : h;
    for (let line = 0; line < lines; line++) {
      for (let ch = 0; ch < 4; ch++) {
        const at = (k: number): number => (horizontal ? (line * w + k) * 4 + ch : (k * w + line) * 4 + ch);
        // A running sum over the window, with the edge pixel repeated beyond the picture.
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += src[at(Math.min(len - 1, Math.max(0, k)))];
        for (let k = 0; k < len; k++) {
          dst[at(k)] = sum / (radius * 2 + 1);
          sum += src[at(Math.min(len - 1, k + radius + 1))] - src[at(Math.max(0, k - radius))];
        }
      }
    }
    return dst;
  };
  cur = pass(pass(cur, true), false);
  const out = copy(p);
  for (let i = 0; i < n; i++) {
    const a = cur[i * 4 + 3];
    out.data[i * 4 + 3] = clamp(a);
    const k = a > 0 ? 255 / a : 0;
    out.data[i * 4] = clamp(cur[i * 4] * k);
    out.data[i * 4 + 1] = clamp(cur[i * 4 + 1] * k);
    out.data[i * 4 + 2] = clamp(cur[i * 4 + 2] * k);
  }
  return out;
}

/** Unsharp mask: add back some of the difference between the picture and a blurred copy of it. */
export function sharpen(p: Pixels, amount: number, radius: number): Pixels {
  const soft = blur(p, radius);
  const out = copy(p);
  for (let i = 0; i < out.data.length; i += 4) {
    for (let k = 0; k < 3; k++) out.data[i + k] = clamp(p.data[i + k] + ((p.data[i + k] - soft.data[i + k]) * amount) / 100);
  }
  return out;
}

/** The luma of every pixel with transparency laid over white, row by row, as numbers for the edge filters. */
function lumaGrid(p: Pixels): Float32Array {
  const g = new Float32Array(p.width * p.height);
  for (let i = 0; i < g.length; i++) {
    const a = p.data[i * 4 + 3] / 255;
    g[i] = luma(p.data[i * 4] * a + 255 * (1 - a), p.data[i * 4 + 1] * a + 255 * (1 - a), p.data[i * 4 + 2] * a + 255 * (1 - a));
  }
  return g;
}

function convolve(p: Pixels, kernel: number[], offset: number, divisor: number): Float32Array {
  const { width: w, height: h } = p;
  const g = lumaGrid(p);
  const out = new Float32Array(g.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let ky = -1; ky <= 1; ky++)
        for (let kx = -1; kx <= 1; kx++) {
          const sx = Math.min(w - 1, Math.max(0, x + kx));
          const sy = Math.min(h - 1, Math.max(0, y + ky));
          sum += g[sy * w + sx] * kernel[(ky + 1) * 3 + kx + 1];
        }
      out[y * w + x] = sum / divisor + offset;
    }
  }
  return out;
}

function fromGray(p: Pixels, v: Float32Array, keepAlpha: boolean): Pixels {
  const out = copy(p);
  for (let i = 0; i < v.length; i++) {
    const c = clamp(v[i]);
    out.data[i * 4] = c;
    out.data[i * 4 + 1] = c;
    out.data[i * 4 + 2] = c;
    out.data[i * 4 + 3] = keepAlpha ? p.data[i * 4 + 3] : 255;
  }
  return out;
}

/** Sobel edge strength: bright lines where the brightness changes quickly. `dark` draws dark lines on white. */
export function edges(p: Pixels, strength: number, dark: boolean): Pixels {
  const gx = convolve(p, [-1, 0, 1, -2, 0, 2, -1, 0, 1], 0, 1);
  const gy = convolve(p, [-1, -2, -1, 0, 0, 0, 1, 2, 1], 0, 1);
  const v = new Float32Array(gx.length);
  for (let i = 0; i < v.length; i++) {
    const m = Math.min(255, (Math.hypot(gx[i], gy[i]) * strength) / 100);
    v[i] = dark ? 255 - m : m;
  }
  return fromGray(p, v, false);
}

/** Relief look: mid grey with raised and sunken edges, lit from the top left. The kernel sums to zero, so flat areas stay at 128. */
export function emboss(p: Pixels, strength: number): Pixels {
  const k = [-2, -1, 0, -1, 0, 1, 0, 1, 2].map((x) => (x * strength) / 100);
  return fromGray(p, convolve(p, k, 128, 1), false);
}

/** Darken towards the corners. `size` is how far from the centre the darkening starts, in percent of the way to the corner. */
export function vignette(p: Pixels, strength: number, size: number): Pixels {
  const { width: w, height: h } = p;
  const out = copy(p);
  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  const far = Math.hypot(cx, cy) || 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - cx, y - cy) / far;
      const t = Math.min(1, Math.max(0, (d - size / 100) / (1 - size / 100 || 1)));
      const f = 1 - (strength / 100) * t * t * (3 - 2 * t);
      const i = (y * w + x) * 4;
      out.data[i] = clamp(p.data[i] * f);
      out.data[i + 1] = clamp(p.data[i + 1] * f);
      out.data[i + 2] = clamp(p.data[i + 2] * f);
    }
  return out;
}

export type Vision = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';
/** Machado, Oliveira and Fernandes (2009) matrices for full severity, applied in linear light. Each row sums to 1, so white stays white. */
const VISION: Record<Exclude<Vision, 'achromatopsia'>, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
const toLinear = Array.from({ length: 256 }, (_x, i) => {
  const s = i / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
});
const fromLinear = (l: number): number => {
  const c = Math.min(1, Math.max(0, l));
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
};
export function simulateVision(p: Pixels, kind: Vision): Pixels {
  const m = kind === 'achromatopsia' ? null : VISION[kind];
  return perPixel(p, (r, g, b) => {
    const lr = toLinear[r];
    const lg = toLinear[g];
    const lb = toLinear[b];
    if (!m) {
      const y = fromLinear(0.2126 * lr + 0.7152 * lg + 0.0722 * lb);
      return [y, y, y];
    }
    return [fromLinear(m[0] * lr + m[1] * lg + m[2] * lb), fromLinear(m[3] * lr + m[4] * lg + m[5] * lb), fromLinear(m[6] * lr + m[7] * lg + m[8] * lb)];
  });
}

/** Crop to the largest centred square, then clear everything outside a circle (radius 50) or a rounded square (radius under 50), in percent of the side. */
export function roundCrop(p: Pixels, radiusPercent: number): Pixels {
  const side = Math.min(p.width, p.height);
  const x0 = Math.floor((p.width - side) / 2);
  const y0 = Math.floor((p.height - side) / 2);
  const out: Pixels = { width: side, height: side, data: new Uint8ClampedArray(side * side * 4) };
  const r = (side * radiusPercent) / 100;
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      // Signed distance from the pixel centre to the edge of the rounded square: negative inside, positive outside.
      const qx = Math.abs(x + 0.5 - side / 2) - (side / 2 - r);
      const qy = Math.abs(y + 0.5 - side / 2) - (side / 2 - r);
      const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
      const cover = Math.min(1, Math.max(0, 0.5 - sd));
      const from = ((y0 + y) * p.width + x0 + x) * 4;
      const to = (y * side + x) * 4;
      out.data[to] = p.data[from];
      out.data[to + 1] = p.data[from + 1];
      out.data[to + 2] = p.data[from + 2];
      out.data[to + 3] = clamp(p.data[from + 3] * cover);
    }
  return out;
}
