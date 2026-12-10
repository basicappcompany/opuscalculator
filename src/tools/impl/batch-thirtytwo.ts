import { D } from '../../lib/decimal';
import { decodeFile, type ChosenFile } from '../file-value';
import { asFileValue, sampleJpeg, samplePng } from '../file-samples';
import { f, msg, stats, text } from '../engine';
import type { Block, Values } from '../types';
import { md5, sha1, sha256 } from './developer';
import { makeTool } from './tool-helper';

const FILE = makeTool('files');

const NO_FILE = 'Choose a file to begin. It is read on your device and nothing is uploaded.';
const pick = (v: Values, name: string): ChosenFile | null => decodeFile(v[name]);
const hex2 = (n: number): string => n.toString(16).padStart(2, '0');
const hexOf = (b: Uint8Array, from = 0, to = b.length): string => Array.from(b.subarray(from, to)).map(hex2).join(' ');
const group = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const ext = (name: string): string => (name.includes('.') ? (name.split('.').pop() as string).toLowerCase() : '');
const startsWith = (b: Uint8Array, sig: (number | null)[], at = 0): boolean => sig.every((x, i) => x === null || b[at + i] === x);
const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

export interface Kind {
  name: string;
  mime: string;
  exts: string[];
  test: (b: Uint8Array) => boolean;
}
export const KINDS: Kind[] = [
  { name: 'PNG image', mime: 'image/png', exts: ['png'], test: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  { name: 'JPEG image', mime: 'image/jpeg', exts: ['jpg', 'jpeg', 'jpe', 'jfif'], test: (b) => startsWith(b, [0xff, 0xd8, 0xff]) },
  { name: 'GIF image', mime: 'image/gif', exts: ['gif'], test: (b) => startsWith(b, ascii('GIF8')) && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61 },
  { name: 'WebP image', mime: 'image/webp', exts: ['webp'], test: (b) => startsWith(b, ascii('RIFF')) && startsWith(b, ascii('WEBP'), 8) },
  { name: 'WAV audio', mime: 'audio/wav', exts: ['wav'], test: (b) => startsWith(b, ascii('RIFF')) && startsWith(b, ascii('WAVE'), 8) },
  { name: 'BMP image', mime: 'image/bmp', exts: ['bmp'], test: (b) => startsWith(b, ascii('BM')) },
  {
    name: 'TIFF image',
    mime: 'image/tiff',
    exts: ['tif', 'tiff'],
    test: (b) => startsWith(b, [0x49, 0x49, 0x2a, 0x00]) || startsWith(b, [0x4d, 0x4d, 0x00, 0x2a]),
  },
  { name: 'ICO icon', mime: 'image/x-icon', exts: ['ico'], test: (b) => startsWith(b, [0, 0, 1, 0]) },
  { name: 'PDF document', mime: 'application/pdf', exts: ['pdf'], test: (b) => startsWith(b, ascii('%PDF-')) },
  {
    name: 'ZIP archive (also DOCX, XLSX, PPTX, JAR, APK, EPUB)',
    mime: 'application/zip',
    exts: ['zip', 'docx', 'xlsx', 'pptx', 'jar', 'apk', 'epub', 'odt', 'ods'],
    test: (b) => startsWith(b, [0x50, 0x4b, 0x03, 0x04]),
  },
  { name: 'GZIP compressed data', mime: 'application/gzip', exts: ['gz', 'tgz'], test: (b) => startsWith(b, [0x1f, 0x8b]) },
  { name: '7-Zip archive', mime: 'application/x-7z-compressed', exts: ['7z'], test: (b) => startsWith(b, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]) },
  { name: 'RAR archive', mime: 'application/vnd.rar', exts: ['rar'], test: (b) => startsWith(b, ascii('Rar!')) },
  { name: 'MP3 audio', mime: 'audio/mpeg', exts: ['mp3'], test: (b) => startsWith(b, ascii('ID3')) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) },
  { name: 'MP4 or MOV video', mime: 'video/mp4', exts: ['mp4', 'm4a', 'm4v', 'mov'], test: (b) => startsWith(b, ascii('ftyp'), 4) },
  { name: 'Ogg media', mime: 'audio/ogg', exts: ['ogg', 'oga', 'ogv', 'opus'], test: (b) => startsWith(b, ascii('OggS')) },
  { name: 'FLAC audio', mime: 'audio/flac', exts: ['flac'], test: (b) => startsWith(b, ascii('fLaC')) },
  { name: 'WOFF font', mime: 'font/woff', exts: ['woff'], test: (b) => startsWith(b, ascii('wOFF')) },
  { name: 'WOFF2 font', mime: 'font/woff2', exts: ['woff2'], test: (b) => startsWith(b, ascii('wOF2')) },
  { name: 'SQLite database', mime: 'application/vnd.sqlite3', exts: ['sqlite', 'sqlite3', 'db'], test: (b) => startsWith(b, ascii('SQLite format 3')) },
  {
    name: 'Windows or DOS program',
    mime: 'application/vnd.microsoft.portable-executable',
    exts: ['exe', 'dll', 'sys'],
    test: (b) => startsWith(b, ascii('MZ')),
  },
  { name: 'ELF program (Linux)', mime: 'application/x-elf', exts: ['', 'so', 'o', 'elf'], test: (b) => startsWith(b, [0x7f, 0x45, 0x4c, 0x46]) },
  { name: 'RTF document', mime: 'application/rtf', exts: ['rtf'], test: (b) => startsWith(b, ascii('{\\rtf')) },
];

const isText = (b: Uint8Array): boolean => {
  if (b.includes(0)) return false;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(b);
    return true;
  } catch {
    return false;
  }
};

const entropy = (b: Uint8Array): number => {
  if (!b.length) return 0;
  const c = new Uint32Array(256);
  for (const x of b) c[x]++;
  let h = 0;
  for (const n of c) if (n) h -= (n / b.length) * Math.log2(n / b.length);
  return h;
};

// ---------------------------------------------------------------------------------------------------------------
// JPEG and PNG: reading EXIF, and removing the segments that carry personal data
// ---------------------------------------------------------------------------------------------------------------
const isJpeg = (b: Uint8Array): boolean => b[0] === 0xff && b[1] === 0xd8;
const isPng = (b: Uint8Array): boolean => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface JpegSeg {
  marker: number;
  start: number;
  end: number;
}
/** The segments before the image data. The image data (from the start-of-scan marker) is returned as `rest`. */
function jpegSegments(b: Uint8Array): { segs: JpegSeg[]; rest: number } {
  const segs: JpegSeg[] = [];
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const marker = b[i + 1];
    if (marker === 0xda) break;
    if (marker === 0xff) {
      i++;
      continue;
    }
    const len = (b[i + 2] << 8) | b[i + 3];
    const end = Math.min(i + 2 + len, b.length);
    segs.push({ marker, start: i, end });
    i = end;
  }
  return { segs, rest: i };
}

const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8];
const ORIENT = [
  '',
  'Normal',
  'Mirrored',
  'Rotated 180 degrees',
  'Mirrored vertically',
  'Mirrored and rotated 90 degrees',
  'Rotate 90 degrees clockwise to view',
  'Mirrored and rotated 270 degrees',
  'Rotate 270 degrees clockwise to view',
];

function readExif(b: Uint8Array, base: number): string[][] {
  const le = b[base] === 0x49;
  const need = (o: number, n: number): void => {
    if (o < 0 || o + n > b.length) throw new RangeError('damaged');
  };
  const u16 = (o: number): number => (need(o, 2), le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
  const u32 = (o: number): number => (
    need(o, 4),
    le ? b[o] + b[o + 1] * 256 + b[o + 2] * 65536 + b[o + 3] * 16777216 : b[o] * 16777216 + b[o + 1] * 65536 + b[o + 2] * 256 + b[o + 3]
  );
  type Entry = { type: number; count: number; at: number };
  const readIfd = (off: number): Map<number, Entry> => {
    const m = new Map<number, Entry>();
    const n = u16(base + off);
    for (let i = 0; i < Math.min(n, 200); i++) {
      const e = base + off + 2 + i * 12;
      const type = u16(e + 2);
      const count = u32(e + 4);
      const size = (SIZE[type] ?? 1) * count;
      m.set(u16(e), { type, count, at: size <= 4 ? e + 8 : base + u32(e + 8) });
    }
    return m;
  };
  const str = (e?: Entry): string => {
    if (!e || e.type !== 2) return '';
    const n = Math.min(e.count, 200);
    need(e.at, n);
    return String.fromCharCode(...b.subarray(e.at, e.at + n))
      .replace(/\0.*$/s, '')
      .trim();
  };
  const num = (e?: Entry, i = 0): number | null =>
    e && (e.type === 3 || e.type === 4) && i < e.count ? (e.type === 3 ? u16(e.at + i * 2) : u32(e.at + i * 4)) : null;
  const rat = (e?: Entry, i = 0): [number, number] | null => (e && e.type === 5 && i < e.count ? [u32(e.at + i * 8), u32(e.at + i * 8 + 4)] : null);
  const rows: string[][] = [];
  const add = (k: string, v: string): void => {
    if (v) rows.push([k, v]);
  };
  const ifd0 = readIfd(u32(base + 4));
  add('Camera maker', str(ifd0.get(0x010f)));
  add('Camera model', str(ifd0.get(0x0110)));
  add('Software', str(ifd0.get(0x0131)));
  add('Date and time', str(ifd0.get(0x0132)));
  const o = num(ifd0.get(0x0112));
  if (o !== null) add('Orientation', `${ORIENT[o] ?? 'Unknown'} (${o})`);
  const exifPtr = num(ifd0.get(0x8769));
  if (exifPtr !== null) {
    const x = readIfd(exifPtr);
    add('Date taken', str(x.get(0x9003)));
    const t = rat(x.get(0x829a));
    if (t && t[1]) add('Exposure time', t[0] === 1 ? `1/${t[1]} s` : `${new D(t[0]).div(t[1]).toSignificantDigits(4).toString()} s`);
    const fn = rat(x.get(0x829d));
    if (fn && fn[1]) add('Aperture', `f/${new D(fn[0]).div(fn[1]).toDecimalPlaces(1).toString()}`);
    const iso = num(x.get(0x8827));
    if (iso !== null) add('ISO', String(iso));
    const fl = rat(x.get(0x920a));
    if (fl && fl[1]) add('Focal length', `${new D(fl[0]).div(fl[1]).toDecimalPlaces(1).toString()} mm`);
    const w = num(x.get(0xa002));
    const h = num(x.get(0xa003));
    if (w !== null && h !== null) add('Image size in EXIF', `${w} x ${h}`);
  }
  const gpsPtr = num(ifd0.get(0x8825));
  if (gpsPtr !== null) {
    const g = readIfd(gpsPtr);
    const dms = (e?: Entry): InstanceType<typeof D> | null => {
      const p = [0, 1, 2].map((i) => rat(e, i));
      if (p.some((x) => !x || !x[1])) return null;
      const [d, m, s] = p as [number, number][];
      return new D(d[0]).div(d[1]).plus(new D(m[0]).div(m[1]).div(60)).plus(new D(s[0]).div(s[1]).div(3600));
    };
    const lat = dms(g.get(2));
    const lon = dms(g.get(4));
    if (lat && lon) {
      const la = str(g.get(1)) === 'S' ? lat.negated() : lat;
      const lo = str(g.get(3)) === 'W' ? lon.negated() : lon;
      add('GPS position', `${la.toFixed(6)}, ${lo.toFixed(6)}`);
      add('Map', `https://www.openstreetmap.org/?mlat=${la.toFixed(6)}&mlon=${lo.toFixed(6)}`);
    }
  }
  return rows;
}

function exifRows(b: Uint8Array): { rows: string[][] } | { error: string } {
  if (!isJpeg(b)) return { error: 'This is not a JPEG file. EXIF is read from .jpg and .jpeg photos here.' };
  const { segs } = jpegSegments(b);
  const app1 = segs.find((s) => s.marker === 0xe1 && startsWith(b, [0x45, 0x78, 0x69, 0x66, 0, 0], s.start + 4));
  if (!app1) return { rows: [] };
  try {
    return { rows: readExif(b, app1.start + 10) };
  } catch {
    return { error: 'The EXIF block in this file is damaged or cut short, so it could not be read.' };
  }
}

const concat = (parts: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

const b64 = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};

/** The orientation number (1 to 8) stored in a JPEG's EXIF, or null. */
function orientationOf(b: Uint8Array): number | null {
  const r = exifRows(b);
  if (!('rows' in r)) return null;
  const row = r.rows.find((x) => x[0] === 'Orientation');
  const m = row ? /\((\d)\)$/.exec(row[1]) : null;
  return m ? Number(m[1]) : null;
}

/** A 36-byte EXIF segment that holds only the orientation tag, so a cleaned photo still shows the right way up. */
const orientationSegment = (o: number): Uint8Array =>
  Uint8Array.from([
    0xff,
    0xe1,
    0,
    34,
    0x45,
    0x78,
    0x69,
    0x66,
    0,
    0,
    0x49,
    0x49,
    0x2a,
    0,
    8,
    0,
    0,
    0,
    1,
    0,
    0x12,
    0x01,
    3,
    0,
    1,
    0,
    0,
    0,
    o,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
  ]);

/** Removes everything that can identify a person or place and keeps what the picture needs to display correctly. */
function stripMetadata(b: Uint8Array, keepOrientation: boolean): { out: Uint8Array; removed: string[]; kept: string; mime: string } | string {
  if (isJpeg(b)) {
    const { segs } = jpegSegments(b);
    const parts: Uint8Array[] = [b.subarray(0, 2)];
    const removed: string[] = [];
    const orient = keepOrientation ? orientationOf(b) : null;
    const extra = orient !== null && orient !== 1 ? orientationSegment(orient) : null;
    let placed = false;
    let at = 2;
    for (const s of segs) {
      // The JFIF header (APP0) must come first, so the orientation block goes after it.
      if (extra && !placed && s.marker !== 0xe0) {
        parts.push(extra);
        placed = true;
      }
      parts.push(b.subarray(at, s.start));
      at = s.end;
      const isIcc = s.marker === 0xe2 && startsWith(b, ascii('ICC_PROFILE'), s.start + 4);
      // Keep the picture's own tables (below APP1), the Adobe colour marker (APP14) and an ICC colour profile.
      const keep = s.marker < 0xe1 || s.marker === 0xee || isIcc;
      if (keep) parts.push(b.subarray(s.start, s.end));
      else {
        const what =
          s.marker === 0xe1
            ? startsWith(b, ascii('Exif'), s.start + 4)
              ? 'EXIF (camera, date, GPS)'
              : 'XMP (editing history)'
            : s.marker === 0xed
              ? 'Photoshop or IPTC (captions, author)'
              : s.marker === 0xfe
                ? 'Comment'
                : `Application data (APP${s.marker - 0xe0})`;
        removed.push(`${what}, ${s.end - s.start} bytes`);
      }
    }
    if (extra && !placed) parts.push(extra);
    parts.push(b.subarray(at));
    return { out: concat(parts), removed, kept: extra ? `orientation only (${orient})` : 'nothing', mime: 'image/jpeg' };
  }
  if (isPng(b)) {
    const DROP = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);
    const parts: Uint8Array[] = [b.subarray(0, 8)];
    const removed: string[] = [];
    let i = 8;
    while (i + 12 <= b.length) {
      const len = b[i] * 16777216 + b[i + 1] * 65536 + b[i + 2] * 256 + b[i + 3];
      const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
      const end = Math.min(i + 12 + len, b.length);
      if (DROP.has(type)) removed.push(`${type} chunk, ${end - i} bytes`);
      else parts.push(b.subarray(i, end));
      i = end;
    }
    return { out: concat(parts), removed, kept: 'nothing', mime: 'image/png' };
  }
  return 'Only JPEG and PNG pictures are supported. Choose a .jpg, .jpeg or .png file.';
}

const jpg = sampleJpeg(true);
const png = samplePng();
const JPG_VALUE = asFileValue('photo.jpg', 'image/jpeg', jpg.bytes);
const PNG_VALUE = asFileValue('shot.png', 'image/png', png.bytes);
const HELLO = asFileValue('hello.txt', 'text/plain', Uint8Array.from(ascii('hello')));

export const FILES_P = [
  FILE({
    slug: 'file-hash-calculator',
    name: 'File Hash Calculator',
    title: 'File Hash Calculator: SHA-256, SHA-1 and MD5 of a File',
    desc: 'Get the SHA-256, SHA-1 or MD5 hash of any file on your device and compare it with the published value to check a download. Nothing is uploaded.',
    lead: 'Choose a file to get its checksum, and paste the published one to confirm they match.',
    about:
      'A hash is a short fingerprint of a file: change a single byte and the hash changes completely. Software sites publish the hash of each download so that you can check the file arrived intact and was not swapped on the way. Choose a file and an algorithm, and the tool reads it on your device and shows the hash. Paste the published hash and it tells you whether they match.',
    steps: [
      'Choose the file to check.',
      'Pick SHA-256, SHA-1 or MD5, the one the download page lists.',
      'Paste the published hash to compare, or copy the result.',
    ],
    faq: [
      [
        'Which algorithm should I use?',
        'Use whichever the download page publishes. SHA-256 is the standard choice. MD5 and SHA-1 are still common for spotting damage but can be forged, so they do not prove a file is safe.',
      ],
      [
        'Is my file uploaded?',
        'No. The browser reads the file on your device and the hash is worked out here. This is why the file size is limited to 5 MB, which keeps the page quick.',
      ],
      [
        'Why does my hash not match?',
        'The file may be damaged, incomplete or different from the one that was hashed. Download it again over a stable connection, and check that you chose the same algorithm and copied the whole value.',
      ],
      [
        'Does a matching hash mean the file is safe?',
        'It means the file is identical to the one the publisher hashed. It says nothing about whether that file is harmless, and the hash is only trustworthy if it came from the publisher over a secure page.',
      ],
    ],
    fields: [
      f.file('file', 'File'),
      f.select('algo', 'Algorithm', 'sha256', [
        ['sha256', 'SHA-256'],
        ['sha1', 'SHA-1'],
        ['md5', 'MD5'],
      ]),
      f.text('want', 'Published hash to compare (optional)', '', { mono: true }),
    ],
    run: (v) => {
      const file = pick(v, 'file');
      if (!file) return [msg('info', NO_FILE)];
      const bytes = Array.from(file.bytes);
      const hash = v.algo === 'md5' ? md5(bytes) : v.algo === 'sha1' ? sha1(bytes) : sha256(bytes);
      const out: Block[] = [
        stats(
          ['File', file.name],
          ['Size', `${group(file.bytes.length)} bytes`],
          ['Algorithm', v.algo === 'md5' ? 'MD5' : v.algo === 'sha1' ? 'SHA-1' : 'SHA-256'],
        ),
        text(hash, { label: 'Hash', copy: true, mono: true, rows: 2 }),
      ];
      const want = v.want.replace(/\s+/g, '').toLowerCase();
      if (want)
        out.push(
          want === hash
            ? msg('ok', 'The hash matches. The file is identical to the one that was hashed.')
            : msg('error', 'The hash does not match. The file differs from the one that was hashed, or you chose a different algorithm.'),
        );
      return out;
    },
    checks: [
      { values: { file: HELLO }, includes: ['2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824', 'File: hello.txt', 'Size: 5 bytes'] },
      { values: { file: HELLO, algo: 'md5' }, includes: ['5d41402abc4b2a76b9719d911017c592'] },
      { values: { file: HELLO, algo: 'sha1' }, includes: ['aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d'] },
      { values: { file: HELLO, algo: 'md5', want: '5D41402ABC4B2A76B9719D911017C592' }, includes: ['The hash matches'] },
      { values: { file: HELLO, want: 'abc' }, includes: ['does not match'] },
      { includes: ['Choose a file to begin'] },
    ],
    related: ['hash-generator', 'hash-type-identifier', 'file-compare-tool'],
  }),
  FILE({
    slug: 'file-type-detector',
    name: 'File Type Detector',
    title: 'File Type Detector: Find a File’s Real Type From Its Bytes',
    desc: 'Find out what a file really is by reading its first bytes, and see whether its extension agrees. Works on your device, nothing is uploaded.',
    lead: 'Choose a file to see its real type, whatever its name says.',
    about:
      'A file name can say anything, and renaming a file does not change what is inside it. Most formats begin with a fixed signature, sometimes called magic bytes, that identifies them: a PNG starts with the letters PNG, a PDF with %PDF. The tool reads the start of your file, matches it against a list of common formats, and tells you whether the extension in the name agrees.',
    steps: ['Choose a file.', 'Read the detected type and the first bytes.', 'Check whether the extension matches, and rename the file if it does not.'],
    faq: [
      [
        'How does the detection work?',
        'It compares the first bytes of the file with the fixed signatures that formats begin with. If none matches and the content is valid text, it reports plain text, and otherwise says the type is unknown.',
      ],
      [
        'Why is a Word file reported as a ZIP?',
        'Modern Office files, along with JAR, APK and EPUB, are ZIP archives holding XML and other parts. The signature cannot tell them apart, so the tool lists them together and accepts their usual extensions.',
      ],
      [
        'What if the extension does not match?',
        'Either the file was renamed or it was saved wrongly. Programs may refuse to open it or open it with the wrong tool, so rename it to a suitable extension, and be careful with a program disguised as a document.',
      ],
      [
        'Can it detect every format?',
        'No. It knows about two dozen common ones. A format it does not list is reported as unknown, which is not proof of anything wrong.',
      ],
    ],
    fields: [f.file('file', 'File')],
    run: (v) => {
      const file = pick(v, 'file');
      if (!file) return [msg('info', NO_FILE)];
      const b = file.bytes;
      const kind = KINDS.find((k) => k.test(b));
      const e = ext(file.name);
      const detected = kind ? kind.name : b.length === 0 ? 'Empty file' : isText(b) ? 'Plain text (no signature)' : 'Unknown binary data';
      const rows: [string, string][] = [
        ['File', file.name],
        ['Size', `${group(b.length)} bytes`],
        ['Detected type', detected],
        ['MIME type', kind ? kind.mime : isText(b) ? 'text/plain' : 'application/octet-stream'],
        ['Extension in the name', e ? `.${e}` : 'none'],
        ['First bytes', hexOf(b, 0, 16)],
      ];
      const out: Block[] = [stats(...rows)];
      if (kind && e && !kind.exts.includes(e))
        out.push(
          msg(
            'error',
            `The name ends in .${e}, but the contents look like ${kind.name}. Usual extensions: ${kind.exts
              .filter(Boolean)
              .map((x) => `.${x}`)
              .join(', ')}.`,
          ),
        );
      else if (kind) out.push(msg('ok', 'The extension agrees with the contents.'));
      else out.push(msg('info', 'No signature from the list matched, so the extension could not be checked.'));
      return out;
    },
    checks: [
      {
        values: { file: PNG_VALUE },
        includes: ['Detected type: PNG image', 'MIME type: image/png', 'First bytes: 89 50 4e 47 0d 0a 1a 0a', 'The extension agrees'],
      },
      {
        values: { file: asFileValue('report.pdf', '', Uint8Array.from(ascii('%PDF-1.7 test'))) },
        includes: ['Detected type: PDF document', 'The extension agrees'],
      },
      { values: { file: asFileValue('notes.txt', '', Uint8Array.from(ascii('GIF89a....'))) }, includes: ['Detected type: GIF image', 'The name ends in .txt'] },
      { values: { file: HELLO }, includes: ['Detected type: Plain text (no signature)', 'could not be checked'] },
      { values: { file: asFileValue('x.bin', '', Uint8Array.from([0, 1, 2, 3])) }, includes: ['Unknown binary data'] },
      { includes: ['Choose a file to begin'] },
    ],
    related: ['file-extension-lookup', 'mime-type-lookup', 'file-inspector'],
  }),
  FILE({
    slug: 'file-inspector',
    name: 'File Inspector',
    title: 'File Inspector: Size, Type, Entropy and Line Endings',
    desc: 'Inspect any file on your device: exact size in every unit, whether it is text, its line endings, a randomness score and the most common byte.',
    lead: 'Choose a file to get its size, whether it is text, its line endings and how random its bytes are.',
    about:
      'Before you open, share or process a file it helps to know what it is. This inspector reads the file on your device and reports its exact size in bytes and in common units, whether it is valid text or binary, and, for text, the number of lines, the line-ending style and whether it starts with a byte order mark. The entropy score from 0 to 8 shows how random the bytes look: compressed or encrypted data scores close to 8.',
    steps: ['Choose a file.', 'Read the size, type and text details.', 'Use the entropy score to judge whether the content is already compressed.'],
    faq: [
      [
        'What does the entropy score mean?',
        'It is the average number of bits needed per byte. Plain text scores around 4 to 5, and data that is already compressed or encrypted scores close to 8, which is why compressing it again saves almost nothing.',
      ],
      [
        'How is a file judged to be text?',
        'It must contain no zero bytes and must be valid UTF-8. A file in another encoding, or any binary format, is reported as binary even if parts of it look readable.',
      ],
      [
        'What are the line-ending styles?',
        'Windows files end lines with a carriage return and a line feed, Unix and modern Mac files use a line feed alone, and very old Mac files used a carriage return. Mixed files, which cause odd diffs, are reported as mixed.',
      ],
      [
        'Why are there two sizes in kilobytes?',
        'A kilobyte is 1,000 bytes, as disks and downloads are sold, while a kibibyte is 1,024 bytes, as many systems measure memory and files. The tool shows both so you can match whichever you need.',
      ],
    ],
    fields: [f.file('file', 'File')],
    run: (v) => {
      const file = pick(v, 'file');
      if (!file) return [msg('info', NO_FILE)];
      const b = file.bytes;
      const n = b.length;
      const textual = n > 0 && isText(b);
      const rows: [string, string][] = [
        ['File', file.name],
        ['Size', `${group(n)} bytes`],
        ['In kilobytes (1,000)', new D(n).div(1000).toDecimalPlaces(3).toString()],
        ['In kibibytes (1,024)', new D(n).div(1024).toDecimalPlaces(3).toString()],
        ['In megabytes (1,000,000)', new D(n).div(1000000).toDecimalPlaces(4).toString()],
        ['Content', n === 0 ? 'Empty' : textual ? 'Text (valid UTF-8)' : 'Binary'],
        ['Entropy', `${entropy(b).toFixed(2)} bits per byte`],
      ];
      if (textual) {
        const s = new TextDecoder().decode(b);
        const crlf = (s.match(/\r\n/g) ?? []).length;
        const lf = (s.match(/(?<!\r)\n/g) ?? []).length;
        const cr = (s.match(/\r(?!\n)/g) ?? []).length;
        const kinds = [crlf ? 'Windows (CRLF)' : '', lf ? 'Unix (LF)' : '', cr ? 'Old Mac (CR)' : ''].filter(Boolean);
        rows.push(
          ['Lines', String(crlf + lf + cr + (s.length && !/[\r\n]$/.test(s) ? 1 : 0))],
          ['Line endings', kinds.length === 0 ? 'none' : kinds.length === 1 ? kinds[0] : `Mixed (${kinds.join(' and ')})`],
          ['Byte order mark', b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 'Yes (UTF-8)' : 'No'],
          ['Characters', String([...s].length)],
        );
      }
      const counts = new Uint32Array(256);
      for (const x of b) counts[x]++;
      let top = 0;
      for (let i = 1; i < 256; i++) if (counts[i] > counts[top]) top = i;
      if (n) rows.push(['Most common byte', `0x${hex2(top)} (${group(counts[top])} times)`]);
      return [stats(...rows)];
    },
    checks: [
      {
        values: { file: asFileValue('a.txt', '', Uint8Array.from(ascii('one\r\ntwo\r\nthree'))) },
        includes: ['Size: 15 bytes', 'Content: Text (valid UTF-8)', 'Lines: 3', 'Line endings: Windows (CRLF)', 'Most common byte: 0x65 (3 times)'],
      },
      {
        values: { file: asFileValue('a.txt', '', Uint8Array.from(ascii('a\nb\r\nc\n'))) },
        includes: ['Line endings: Mixed (Windows (CRLF) and Unix (LF))', 'Lines: 3'],
      },
      {
        values: { file: HELLO },
        includes: ['In kilobytes (1,000): 0.005', 'In kibibytes (1,024): 0.005', 'Entropy: 1.92 bits per byte', 'Byte order mark: No'],
      },
      { values: { file: asFileValue('b.bin', '', Uint8Array.from([0, 255, 0, 255])) }, includes: ['Content: Binary', 'Entropy: 1.00 bits per byte'] },
      { values: { file: asFileValue('e.txt', '', new Uint8Array()) }, includes: ['Content: Empty', 'Size: 0 bytes'] },
      { includes: ['Choose a file to begin'] },
    ],
    related: ['file-type-detector', 'file-hex-viewer', 'file-size-converter'],
  }),
  FILE({
    slug: 'file-hex-viewer',
    name: 'File Hex Viewer',
    title: 'File Hex Viewer: See the Raw Bytes of a File',
    desc: 'View the bytes of any file as a hex dump with offsets and the matching text, starting wherever you choose. Read on your device, nothing is uploaded.',
    lead: 'Choose a file to see its bytes in hexadecimal beside the text they spell.',
    about:
      'A hex dump shows a file as it really is: each byte written as two hexadecimal digits, sixteen to a row, with the byte offset on the left and the printable characters on the right. It is how you spot a file header, a hidden string, a byte order mark or the damage in a corrupted file. Choose a file, then set where to start and how many bytes to show.',
    steps: ['Choose a file.', 'Set the offset to start from and how many bytes to show.', 'Read the dump, or copy it to share.'],
    faq: [
      [
        'How do I read a row?',
        'The first column is the position of the row’s first byte in hexadecimal, then sixteen bytes in pairs of digits, then the same bytes as text, with a dot standing in for anything that is not a printable character.',
      ],
      [
        'Why can I not see the whole file?',
        'A dump of a large file is unreadable, so the tool shows up to 1,024 bytes at a time. Change the offset to move through the file, adding the length each time.',
      ],
      [
        'Is the offset in decimal or hex?',
        'You enter it in decimal, and the left column of the dump shows it in hexadecimal, as hex editors do. Byte 256 is therefore shown as 00000100.',
      ],
      [
        'What are the first bytes of a file for?',
        'Many formats begin with a fixed signature, such as PNG or the letters MZ of a Windows program, so the first row tells you what the file really is, whatever its name says.',
      ],
    ],
    fields: [
      f.file('file', 'File'),
      f.num('off', 'Start at byte (decimal)', 0, { min: 0, step: 1 }),
      f.num('len', 'Bytes to show (up to 1,024)', 256, { min: 1, max: 1024, step: 1 }),
    ],
    run: (v) => {
      const file = pick(v, 'file');
      if (!file) return [msg('info', NO_FILE)];
      const off = Number(v.off);
      const len = Number(v.len);
      if (!Number.isInteger(off) || off < 0) return [msg('error', 'Start at a whole number of bytes, zero or more.')];
      if (!Number.isInteger(len) || len < 1 || len > 1024) return [msg('error', 'Show from 1 to 1,024 bytes.')];
      if (off >= file.bytes.length) return [msg('error', `The file has only ${group(file.bytes.length)} bytes, so there is nothing at byte ${group(off)}.`)];
      const end = Math.min(off + len, file.bytes.length);
      const lines: string[] = [];
      for (let i = off; i < end; i += 16) {
        const row = file.bytes.subarray(i, Math.min(i + 16, end));
        const hex = Array.from(row, hex2);
        const left = hex.slice(0, 8).join(' ').padEnd(23);
        const right = hex.slice(8).join(' ').padEnd(23);
        lines.push(
          `${i.toString(16).padStart(8, '0')}  ${left}  ${right}  |${Array.from(row, (c) => (c >= 32 && c < 127 ? String.fromCharCode(c) : '.')).join('')}|`,
        );
      }
      return [
        stats(['File', file.name], ['File size', `${group(file.bytes.length)} bytes`], ['Showing', `bytes ${group(off)} to ${group(end - 1)}`]),
        text(lines.join('\n'), { label: 'Hex dump', mono: true, copy: true, rows: Math.min(lines.length + 1, 18) }),
      ];
    },
    checks: [
      {
        values: { file: asFileValue('a.bin', '', Uint8Array.from([...ascii('Hello, World!'), 0, 10, 255])) },
        includes: ['00000000  48 65 6c 6c 6f 2c 20 57  6f 72 6c 64 21 00 0a ff  |Hello, World!...|', 'Showing: bytes 0 to 15'],
      },
      {
        values: { file: asFileValue('a.bin', '', Uint8Array.from(Array.from({ length: 40 }, (_, i) => i + 48))), off: '16', len: '8' },
        includes: ['00000010  40 41 42 43 44 45 46 47', 'Showing: bytes 16 to 23'],
      },
      { values: { file: HELLO, off: '99' }, includes: ['nothing at byte 99'] },
      { values: { file: HELLO, len: '0' }, includes: ['1 to 1,024'] },
      { includes: ['Choose a file to begin'] },
    ],
    related: ['file-inspector', 'file-type-detector', 'hex-dump-viewer'],
  }),
  FILE({
    slug: 'file-compare-tool',
    name: 'File Compare Tool',
    title: 'File Compare Tool: Are Two Files Byte for Byte the Same?',
    desc: 'Compare two files on your device and see whether they are identical, where they first differ and how many bytes differ. Nothing is uploaded.',
    lead: 'Choose two files to find out whether they are identical, and where they first differ.',
    about:
      'Two files can have the same name and size and still differ by one byte, or have different names and be exact copies. This tool reads both files on your device and compares them byte for byte. If they are the same it says so and shows their shared hash. If not, it reports the position of the first difference, the values there, the size difference and, when the sizes match, how many bytes are different.',
    steps: ['Choose the first file.', 'Choose the second file.', 'Read whether they match, and where they first differ if not.'],
    faq: [
      [
        'Does it compare the contents or just the names?',
        'The contents. Every byte is compared, so a copy with a different name is reported as identical, and a file that differs by a single byte is reported as different.',
      ],
      [
        'What if the files have different sizes?',
        'They cannot be identical. The tool reports both sizes and the first byte where they differ, which is often where a change was inserted or the file was cut short.',
      ],
      [
        'Can it compare two text documents line by line?',
        'No, it compares raw bytes, so it will not show which words changed. For that, paste both texts into a text comparison tool, which marks added and removed lines.',
      ],
      [
        'Why is there a size limit?',
        'Both files are read into the page on your device, and each is limited to 5 MB. This keeps the comparison fast and avoids using too much memory.',
      ],
    ],
    fields: [f.file('a', 'First file'), f.file('b', 'Second file')],
    run: (v) => {
      const a = pick(v, 'a');
      const b = pick(v, 'b');
      if (!a || !b) return [msg('info', 'Choose both files to compare them. They are read on your device and nothing is uploaded.')];
      const n = Math.min(a.bytes.length, b.bytes.length);
      let first = -1;
      let diff = 0;
      for (let i = 0; i < n; i++)
        if (a.bytes[i] !== b.bytes[i]) {
          if (first < 0) first = i;
          diff++;
        }
      const same = first < 0 && a.bytes.length === b.bytes.length;
      const rows: [string, string][] = [
        ['First file', `${a.name} (${group(a.bytes.length)} bytes)`],
        ['Second file', `${b.name} (${group(b.bytes.length)} bytes)`],
      ];
      if (same) return [msg('ok', 'The files are identical, byte for byte.'), stats(...rows, ['SHA-256 of both', sha256(Array.from(a.bytes))])];
      if (first >= 0)
        rows.push(
          ['First difference at byte', `${group(first)} (0x${first.toString(16)})`],
          ['Values there', `0x${hex2(a.bytes[first])} and 0x${hex2(b.bytes[first])}`],
        );
      else rows.push(['First difference at byte', `${group(n)} (the shorter file ends there)`]);
      rows.push(['Size difference', `${group(Math.abs(a.bytes.length - b.bytes.length))} bytes`], ['Differing bytes in the shared length', group(diff)]);
      return [msg('error', 'The files are different.'), stats(...rows)];
    },
    checks: [
      {
        values: { a: HELLO, b: asFileValue('copy.txt', '', Uint8Array.from(ascii('hello'))) },
        includes: ['The files are identical', 'SHA-256 of both: 2cf24dba'],
      },
      {
        values: { a: HELLO, b: asFileValue('other.txt', '', Uint8Array.from(ascii('hellO'))) },
        includes: [
          'The files are different',
          'First difference at byte: 4 (0x4)',
          'Values there: 0x6f and 0x4f',
          'Differing bytes in the shared length: 1',
          'Size difference: 0 bytes',
        ],
      },
      {
        values: { a: HELLO, b: asFileValue('long.txt', '', Uint8Array.from(ascii('hello world'))) },
        includes: ['the shorter file ends there', 'Size difference: 6 bytes'],
      },
      { values: { a: HELLO }, includes: ['Choose both files'] },
      { includes: ['Choose both files'] },
    ],
    related: ['file-hash-calculator', 'file-inspector', 'text-diff'],
  }),
  FILE({
    slug: 'jpeg-exif-viewer',
    name: 'JPEG EXIF Viewer',
    title: 'JPEG EXIF Viewer: Camera, Date and GPS Location in a Photo',
    desc: 'See the hidden EXIF data in a JPEG photo: camera, date taken, exposure settings and the GPS location, if any. Read on your device, never uploaded.',
    lead: 'Choose a JPEG photo to see what its hidden data says about the camera, the time and the place.',
    about:
      'Most phone and camera photos carry a block of hidden data called EXIF: the make and model of the camera, the date and time, the exposure settings and often the GPS position where the photo was taken. That is useful for photographers and a privacy risk when you share a picture. Choose a JPEG and the tool reads that block on your device and lists the values, and warns you if the photo contains a location.',
    steps: [
      'Choose a JPEG photo (.jpg or .jpeg).',
      'Read the table of camera details and look for a GPS position.',
      'If there is a location you do not want to share, strip it with the image metadata remover.',
    ],
    faq: [
      [
        'What is EXIF?',
        'EXIF is a standard way of storing details inside an image file. Cameras write the settings used for each shot, and phones add the time and, if location is on, the GPS position.',
      ],
      [
        'Is my photo uploaded?',
        'No. The file is read by your browser on your device and the table is built there. Nothing is sent or stored, which matters for a photo that may show where you live.',
      ],
      [
        'Why is there no data in my photo?',
        'Many apps and websites strip EXIF when you upload or edit a picture, and screenshots and downloaded images often never had it. A photo with no data shows an empty result, not an error.',
      ],
      [
        'Does the location come from the picture?',
        'It is written into the file by the camera app as numbers, so it can be read exactly. The map link in the table opens that point, which is why sharing the original file can reveal where you were.',
      ],
    ],
    fields: [f.file('file', 'JPEG photo', { accept: 'image/jpeg,.jpg,.jpeg' })],
    run: (v) => {
      const file = pick(v, 'file');
      if (!file) return [msg('info', NO_FILE)];
      const r = exifRows(file.bytes);
      if ('error' in r) return [msg('error', r.error)];
      if (!r.rows.length) return [msg('ok', 'No EXIF data found in this JPEG, so it carries no camera details or location.')];
      const out: Block[] = [];
      if (r.rows.some((x) => x[0] === 'GPS position'))
        out.push(msg('error', 'This photo contains a GPS location. Anyone who gets the original file can see where it was taken.'));
      out.push({ kind: 'table', head: ['Field', 'Value'], rows: r.rows });
      return out;
    },
    checks: [
      {
        values: { file: JPG_VALUE },
        includes: [
          'contains a GPS location',
          'Camera maker\tTestCam',
          'Camera model\tT-1',
          'Date and time\t2026:12:09 14:30:00',
          'Orientation\tRotate 90 degrees clockwise to view (6)',
          'Date taken\t2026:12:09 14:29:58',
          'Exposure time\t1/250 s',
          'Aperture\tf/1.8',
          'ISO\t200',
          'Focal length\t35 mm',
          'GPS position\t51.500000, -0.125000',
          'mlat=51.500000&mlon=-0.125000',
        ],
      },
      {
        values: { file: asFileValue('big.jpg', 'image/jpeg', sampleJpeg(false).bytes) },
        includes: ['Camera maker\tTestCam', 'Aperture\tf/1.8', 'GPS position\t51.500000, -0.125000'],
      },
      {
        values: { file: asFileValue('plain.jpg', 'image/jpeg', Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0, 2, 0xff, 0xd9])) },
        includes: ['No EXIF data found'],
      },
      { values: { file: PNG_VALUE }, includes: ['not a JPEG'] },
      { values: { file: asFileValue('cut.jpg', 'image/jpeg', sampleJpeg(true).bytes.subarray(0, 60)) }, includes: ['damaged or cut short'] },
      { includes: ['Choose a file to begin'] },
    ],
    related: ['image-metadata-remover', 'file-type-detector', 'file-hex-viewer'],
  }),
  FILE({
    slug: 'image-metadata-remover',
    name: 'Image Metadata Remover',
    title: 'Image Metadata Remover: Strip EXIF and GPS From a Photo',
    desc: 'Remove the hidden EXIF, GPS, author and comment data from a JPEG or PNG and download a clean copy. Done on your device, nothing is uploaded.',
    lead: 'Choose a JPEG or PNG to get a copy with the hidden location, camera and author data removed.',
    about:
      'Photos can give away more than the picture shows: the camera, the time, who edited it and the exact place it was taken. Before you post a photo, you can strip that data. Choose a JPEG or PNG and the tool removes the EXIF, XMP, Photoshop and comment data and the text and time chunks of a PNG, and leaves the pixels untouched, so the picture is not re-compressed and loses no quality.',
    steps: [
      'Choose a JPEG or PNG picture.',
      'Check the list of what was removed and the size saved.',
      'Download the clean copy and use that one when you share.',
    ],
    faq: [
      [
        'Does it change how the picture looks?',
        'The pixels are not touched, because the tool only drops the data blocks around them. Phone photos are often stored sideways and turned by an orientation tag, so by default a tiny block holding only that tag is kept and the picture still shows upright. Untick the box to remove it too.',
      ],
      [
        'What is kept?',
        'Everything needed to show the picture correctly: the image data, its size and tables, the colour profile and, for a PNG, the transparency and palette. Only identifying data is dropped.',
      ],
      ['Is my photo uploaded?', 'No. It is read, cleaned and offered for download entirely in your browser, and nothing leaves your device.'],
      [
        'How can I check that it worked?',
        'Run the cleaned file through the JPEG EXIF viewer. A clean photo shows no EXIF data, and the file is a little smaller than the original by the amount listed as removed.',
      ],
    ],
    fields: [
      f.file('file', 'JPEG or PNG picture', { accept: 'image/jpeg,image/png,.jpg,.jpeg,.png' }),
      f.check('keep', 'Keep the orientation so the picture is not turned sideways', true),
    ],
    run: (v) => {
      const file = pick(v, 'file');
      if (!file) return [msg('info', NO_FILE)];
      const r = stripMetadata(file.bytes, v.keep === 'true');
      if (typeof r === 'string') return [msg('error', r)];
      const clean = `clean-${file.name.replace(/[^\w.-]+/g, '_')}`;
      const out: Block[] = [
        stats(
          ['Format', r.mime === 'image/png' ? 'PNG' : 'JPEG'],
          ['Original size', `${group(file.bytes.length)} bytes`],
          ['Clean size', `${group(r.out.length)} bytes`],
          ['Removed', `${group(file.bytes.length - r.out.length)} bytes`],
          ['Kept', r.kept],
        ),
      ];
      out.push(
        r.removed.length
          ? { kind: 'list', label: 'What was removed', items: r.removed }
          : msg('ok', 'This picture had no metadata to remove. The copy is identical.'),
      );
      out.push({ kind: 'image', src: `data:${r.mime};base64,${b64(r.out)}`, alt: `Clean copy of ${file.name}`, download: { name: clean } });
      return out;
    },
    checks: [
      {
        values: { file: JPG_VALUE },
        includes: [
          'Format: JPEG',
          `Removed: ${group(jpg.exifSegment + jpg.commentSegment - 36)} bytes`,
          'Kept: orientation only (6)',
          'EXIF (camera, date, GPS)',
          `Comment, ${jpg.commentSegment} bytes`,
        ],
      },
      { values: { file: JPG_VALUE, keep: 'false' }, includes: [`Removed: ${group(jpg.exifSegment + jpg.commentSegment)} bytes`, 'Kept: nothing'] },
      { values: { file: PNG_VALUE }, includes: ['Format: PNG', `Removed: ${group(png.textChunks)} bytes`, 'tEXt chunk', 'tIME chunk'] },
      {
        values: { file: asFileValue('clean.jpg', 'image/jpeg', Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0, 2, 0xff, 0xd9])) },
        includes: ['no metadata to remove'],
      },
      { values: { file: HELLO }, includes: ['Only JPEG and PNG'] },
      { includes: ['Choose a file to begin'] },
    ],
    related: ['jpeg-exif-viewer', 'file-hash-calculator', 'filename-sanitizer'],
  }),
];
