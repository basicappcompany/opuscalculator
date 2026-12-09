/**
 * A small QR Code encoder (ISO/IEC 18004), byte mode only, versions 1 to 15, all four error correction levels.
 * Pure and dependency-free, so a tool's run() can use it at build time and in the browser. It is checked in the tests by
 * its structure (finder patterns, format and version bits) and, when the code was written, by decoding its output with
 * an independent decoder for every version and level.
 */
export type QrLevel = 'L' | 'M' | 'Q' | 'H';

export const QR_MAX_VERSION = 15;

const LEVEL_INDEX: Record<QrLevel, number> = { L: 0, M: 1, Q: 2, H: 3 };
const FORMAT_BITS: Record<QrLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

// Index 0 is unused; the other entries are for versions 1 to 15 (more are listed so the tables read like the standard).
const ECC_PER_BLOCK = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24],
];
const NUM_BLOCKS = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18],
];

const rawModules = (ver: number): number => {
  let r = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const n = Math.floor(ver / 7) + 2;
    r -= (25 * n - 10) * n - 55;
    if (ver >= 7) r -= 36;
  }
  return r;
};

const dataCodewords = (ver: number, lvl: QrLevel): number => {
  const i = LEVEL_INDEX[lvl];
  return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[i][ver] * NUM_BLOCKS[i][ver];
};

/** How many bytes of text fit in a version at a level. */
export const byteCapacity = (ver: number, lvl: QrLevel): number => dataCodewords(ver, lvl) - (ver < 10 ? 2 : 3);

export const maxBytes = (lvl: QrLevel): number => byteCapacity(QR_MAX_VERSION, lvl);

// ---- Reed-Solomon over GF(256) with the polynomial 0x11D ---------------------------------------------------------

const gfMul = (x: number, y: number): number => {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
};

function rsDivisor(degree: number): number[] {
  const result = Array<number>(degree - 1).fill(0);
  result.push(1);
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return result;
}

function rsRemainder(data: number[], divisor: number[]): number[] {
  const result = divisor.map(() => 0);
  for (const b of data) {
    const factor = b ^ (result.shift() as number);
    result.push(0);
    divisor.forEach((coef, i) => {
      result[i] ^= gfMul(coef, factor);
    });
  }
  return result;
}

const bit = (x: number, i: number): boolean => ((x >>> i) & 1) !== 0;

// ---- The matrix ----------------------------------------------------------------------------------------------------

export interface QrCode {
  version: number;
  size: number;
  level: QrLevel;
  mask: number;
  /** modules[y][x] is true for a dark module. */
  modules: boolean[][];
}

const utf8 = (s: string): number[] => Array.from(new TextEncoder().encode(s));

export function encodeQr(text: string, level: QrLevel): QrCode {
  const bytes = utf8(text);
  let ver = 1;
  while (ver <= QR_MAX_VERSION && byteCapacity(ver, level) < bytes.length) ver++;
  if (ver > QR_MAX_VERSION) throw new Error(`Too long: at level ${level} the text can be at most ${maxBytes(level)} bytes.`);

  // Bit stream: mode 0100, character count, the bytes, a terminator, padding to whole bytes and the alternating pad bytes.
  const bits: number[] = [];
  const push = (value: number, len: number): void => {
    for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, ver < 10 ? 8 : 16);
  bytes.forEach((b) => push(b, 8));
  const capBits = dataCodewords(ver, level) * 8;
  push(0, Math.min(4, capBits - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capBits; pad ^= 0xec ^ 0x11) push(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  // Split into blocks, add error correction to each, and interleave.
  const li = LEVEL_INDEX[level];
  const numBlocks = NUM_BLOCKS[li][ver];
  const blockEcc = ECC_PER_BLOCK[li][ver];
  const raw = Math.floor(rawModules(ver) / 8);
  const numShort = numBlocks - (raw % numBlocks);
  const shortLen = Math.floor(raw / numBlocks);
  const div = rsDivisor(blockEcc);
  const blocks: number[][] = [];
  for (let i = 0, k = 0; i < numBlocks; i++) {
    const dat = data.slice(k, k + shortLen - blockEcc + (i < numShort ? 0 : 1));
    k += dat.length;
    const ecc = rsRemainder(dat, div);
    if (i < numShort) dat.push(0);
    blocks.push(dat.concat(ecc));
  }
  const all: number[] = [];
  for (let i = 0; i < blocks[0].length; i++)
    blocks.forEach((block, j) => {
      if (i !== shortLen - blockEcc || j >= numShort) all.push(block[i]);
    });

  const size = ver * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const isFn: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const setFn = (x: number, y: number, dark: boolean): void => {
    modules[y][x] = dark;
    isFn[y][x] = true;
  };

  const drawFormat = (mask: number): void => {
    const d = (FORMAT_BITS[level] << 3) | mask;
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bitsF = ((d << 10) | rem) ^ 0x5412;
    for (let i = 0; i <= 5; i++) setFn(8, i, bit(bitsF, i));
    setFn(8, 7, bit(bitsF, 6));
    setFn(8, 8, bit(bitsF, 7));
    setFn(7, 8, bit(bitsF, 8));
    for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(bitsF, i));
    for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(bitsF, i));
    for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(bitsF, i));
    setFn(8, size - 8, true);
  };

  // Function patterns: timing, finders with separators, alignment, format and version areas.
  for (let i = 0; i < size; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }
  const finder = (cx: number, cy: number): void => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, dist !== 2 && dist !== 4);
      }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  const align: number[] = [];
  if (ver > 1) {
    const n = Math.floor(ver / 7) + 2;
    const step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
    align.push(6);
    for (let pos = size - 7; align.length < n; pos -= step) align.splice(1, 0, pos);
  }
  align.forEach((ax, i) =>
    align.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setFn(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }),
  );
  drawFormat(0);
  if (ver >= 7) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const vb = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(a, b, bit(vb, i));
      setFn(b, a, bit(vb, i));
    }
  }

  // Codewords in the zigzag order.
  let idx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFn[y][x] && idx < all.length * 8) {
          modules[y][x] = bit(all[idx >>> 3], 7 - (idx & 7));
          idx++;
        }
      }
  }

  const applyMask = (m: number): void => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const inv =
          m === 0
            ? (x + y) % 2 === 0
            : m === 1
              ? y % 2 === 0
              : m === 2
                ? x % 3 === 0
                : m === 3
                  ? (x + y) % 3 === 0
                  : m === 4
                    ? (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0
                    : m === 5
                      ? ((x * y) % 2) + ((x * y) % 3) === 0
                      : m === 6
                        ? (((x * y) % 2) + ((x * y) % 3)) % 2 === 0
                        : (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
        if (!isFn[y][x] && inv) modules[y][x] = !modules[y][x];
      }
  };

  const penalty = (): number => {
    let p = 0;
    const line = (get: (i: number) => boolean): void => {
      let run = 1;
      for (let i = 1; i < size; i++) {
        if (get(i) === get(i - 1)) {
          run++;
          if (run === 5) p += 3;
          else if (run > 5) p++;
        } else run = 1;
      }
      const s = Array.from({ length: size }, (_, i) => (get(i) ? '1' : '0')).join('');
      for (const pat of ['00001011101', '10111010000']) {
        let at = s.indexOf(pat);
        while (at !== -1) {
          p += 40;
          at = s.indexOf(pat, at + 1);
        }
      }
    };
    for (let y = 0; y < size; y++) line((i) => modules[y][i]);
    for (let x = 0; x < size; x++) line((i) => modules[i][x]);
    for (let y = 0; y < size - 1; y++)
      for (let x = 0; x < size - 1; x++)
        if (modules[y][x] === modules[y][x + 1] && modules[y][x] === modules[y + 1][x] && modules[y][x] === modules[y + 1][x + 1]) p += 3;
    const dark = modules.reduce((s, r) => s + r.filter(Boolean).length, 0);
    const total = size * size;
    p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
    return p;
  };

  let best = 0;
  let bestPenalty = Infinity;
  for (let m = 0; m < 8; m++) {
    applyMask(m);
    drawFormat(m);
    const pen = penalty();
    if (pen < bestPenalty) {
      best = m;
      bestPenalty = pen;
    }
    applyMask(m);
  }
  applyMask(best);
  drawFormat(best);
  return { version: ver, size, level, mask: best, modules };
}

/** The code as an SVG picture with the four-module quiet zone the standard asks for. */
export function qrSvg(code: QrCode, dark = '#000000', light = '#ffffff'): string {
  const q = 4;
  const n = code.size + q * 2;
  let path = '';
  code.modules.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) path += `M${x + q},${y + q}h1v1h-1z`;
    }),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${n * 8}" height="${n * 8}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${light}"/><path d="${path}" fill="${dark}"/></svg>`;
}

export const svgDataUri = (svg: string): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
