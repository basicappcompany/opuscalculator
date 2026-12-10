/**
 * Small made-up files for the file tools' known-answer checks and tests: a JPEG that carries EXIF (camera, settings and a GPS
 * position) and a PNG that carries text chunks. Nothing here is a real person's photo. The EXIF block is written by hand to the
 * TIFF layout the specification describes, in either byte order, so the viewer's reading can be checked against known values.
 */
import { encodeFile, encodePixels } from './file-value';

type Ent = { tag: number; type: number; count: number; data: number[] };

const asc = (s: string): number[] => [...s].map((c) => c.charCodeAt(0)).concat(0);

function writer(le: boolean) {
  const u16 = (n: number): number[] => (le ? [n & 255, (n >> 8) & 255] : [(n >> 8) & 255, n & 255]);
  const u32 = (n: number): number[] =>
    le ? [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255] : [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  return { u16, u32 };
}

/** One image file directory followed by its out-of-line data, placed at `at` bytes after the start of the TIFF header. */
function ifd(ents: Ent[], at: number, le: boolean): number[] {
  const { u16, u32 } = writer(le);
  const head = 2 + ents.length * 12 + 4;
  const out: number[] = [...u16(ents.length)];
  const data: number[] = [];
  for (const e of ents) {
    out.push(...u16(e.tag), ...u16(e.type), ...u32(e.count));
    if (e.data.length <= 4) out.push(...e.data, ...Array<number>(4 - e.data.length).fill(0));
    else {
      out.push(...u32(at + head + data.length));
      data.push(...e.data, ...(e.data.length % 2 ? [0] : []));
    }
  }
  out.push(0, 0, 0, 0);
  return [...out, ...data];
}

export function exifBlock(le: boolean): number[] {
  const { u16, u32 } = writer(le);
  const rat = (n: number, d: number): number[] => [...u32(n), ...u32(d)];
  const ifd0 = (exifAt: number, gpsAt: number): Ent[] => [
    { tag: 0x010f, type: 2, count: 8, data: asc('TestCam') },
    { tag: 0x0110, type: 2, count: 4, data: asc('T-1') },
    { tag: 0x0112, type: 3, count: 1, data: u16(6) },
    { tag: 0x0132, type: 2, count: 20, data: asc('2026:12:09 14:30:00') },
    { tag: 0x8769, type: 4, count: 1, data: u32(exifAt) },
    { tag: 0x8825, type: 4, count: 1, data: u32(gpsAt) },
  ];
  const exif: Ent[] = [
    { tag: 0x829a, type: 5, count: 1, data: rat(1, 250) },
    { tag: 0x829d, type: 5, count: 1, data: rat(18, 10) },
    { tag: 0x8827, type: 3, count: 1, data: u16(200) },
    { tag: 0x9003, type: 2, count: 20, data: asc('2026:12:09 14:29:58') },
    { tag: 0x920a, type: 5, count: 1, data: rat(35, 1) },
  ];
  const gps: Ent[] = [
    { tag: 1, type: 2, count: 2, data: asc('N') },
    { tag: 2, type: 5, count: 3, data: [...rat(51, 1), ...rat(30, 1), ...rat(0, 1)] },
    { tag: 3, type: 2, count: 2, data: asc('W') },
    { tag: 4, type: 5, count: 3, data: [...rat(0, 1), ...rat(7, 1), ...rat(30, 1)] },
  ];
  const len0 = ifd(ifd0(0, 0), 8, le).length;
  const exifAt = 8 + len0;
  const gpsAt = exifAt + ifd(exif, exifAt, le).length;
  return [...(le ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8), ...ifd(ifd0(exifAt, gpsAt), 8, le), ...ifd(exif, exifAt, le), ...ifd(gps, gpsAt, le)];
}

const seg = (marker: number, body: number[]): number[] => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];

export interface SampleJpeg {
  bytes: Uint8Array;
  /** Bytes taken by the EXIF segment, marker included. */
  exifSegment: number;
  /** Bytes taken by the comment segment, marker included. */
  commentSegment: number;
}

/** A JPEG skeleton (JFIF, EXIF, a comment, then a scan header, a few data bytes and the end marker). It is not a viewable picture. */
export function sampleJpeg(le = true): SampleJpeg {
  const exif = seg(0xe1, [...asc('Exif').concat(0), ...exifBlock(le)]);
  const comment = seg(0xfe, [...asc('made by a test')]);
  const jfif = seg(0xe0, [...asc('JFIF'), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const scan = [...seg(0xda, [1, 1, 0, 0, 0x3f, 0]), 1, 2, 3, 4, 5, 0xff, 0xd9];
  return { bytes: Uint8Array.from([0xff, 0xd8, ...jfif, ...exif, ...comment, ...scan]), exifSegment: exif.length, commentSegment: comment.length };
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b: number[]): number => (b.reduce((c, x) => crcTable[(c ^ x) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
const chunk = (type: string, data: number[]): number[] => {
  const body = [...[...type].map((c) => c.charCodeAt(0)), ...data];
  const n = data.length;
  const c = crc32(body);
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255, ...body, (c >>> 24) & 255, (c >>> 16) & 255, (c >>> 8) & 255, c & 255];
};

export interface SamplePng {
  bytes: Uint8Array;
  /** Bytes taken by the text chunks, length and checksum included. */
  textChunks: number;
}

/** A PNG skeleton: header chunk, two text chunks and a time chunk, a (not decodable) data chunk and the end chunk. */
export function samplePng(): SamplePng {
  const text = [...chunk('tEXt', [...asc('Author'), ...asc('Test Person').slice(0, -1)]), ...chunk('tIME', [7, 234, 12, 9, 14, 30, 0])];
  return {
    bytes: Uint8Array.from([
      0x89,
      0x50,
      0x4e,
      0x47,
      0x0d,
      0x0a,
      0x1a,
      0x0a,
      ...chunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
      ...text,
      ...chunk('IDAT', [1, 2, 3]),
      ...chunk('IEND', []),
    ]),
    textChunks: text.length,
  };
}

/** The values the checks pass to a file field. */
export const asFileValue = (name: string, type: string, bytes: Uint8Array | number[]): string => encodeFile(name, type, Uint8Array.from(bytes));

/** A picture made of known pixels, as a tool's file value with its pixel part, for known-answer checks of picture tools. */
export function pixelValue(width: number, height: number, at: (x: number, y: number) => [number, number, number, number?]): string {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [r, g, b, a = 255] = at(x, y);
      rgba.set([r, g, b, a], (y * width + x) * 4);
    }
  return encodePixels(encodeFile('sample.png', 'image/png', Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), width, height, rgba);
}

/** Several files as one value of a field that takes many (one file value per line), for the known-answer checks of such tools. */
export const asFilesValue = (files: [name: string, type: string, bytes: Uint8Array | number[]][]): string =>
  files.map(([name, type, bytes]) => asFileValue(name, type, bytes)).join('\n');
