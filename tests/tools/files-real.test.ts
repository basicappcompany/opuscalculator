import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { blocksText, fixedContext, runTool } from '../../src/tools/engine';
import { asFileValue } from '../../src/tools/file-samples';
import { ALL_TOOLS } from '../../src/tools/registry';

// Pictures written by Pillow (not by our code), so the viewer and the remover are checked against an independent writer.
const dir = new URL('../fixtures/files/', import.meta.url);
const bytes = (n: string): Uint8Array => new Uint8Array(readFileSync(new URL(n, dir)));
const run = (slug: string, v: Record<string, string>) => {
  const t = ALL_TOOLS.find((x) => x.slug === slug);
  if (!t) throw new Error(`no tool ${slug}`);
  return runTool(t, v, fixedContext(slug));
};

describe('file tools on real files', () => {
  it('reads the EXIF that Pillow wrote, GPS included', () => {
    const out = blocksText(run('jpeg-exif-viewer', { file: asFileValue('exif.jpg', 'image/jpeg', bytes('exif.jpg')) }));
    for (const want of ['Pillow Cam', 'Model-9', 'pytest 1.0', 'Rotated 180 degrees (3)', '1/125 s', 'f/2.8', 'ISO\t400', '42.5 mm', '-33.870094, 151.210000'])
      expect(out).toContain(want);
  });

  const stripped = (file: string, type: string, extra: Record<string, string> = {}): Buffer => {
    const blocks = run('image-metadata-remover', { file: asFileValue(file, type, bytes(file)), ...extra });
    const img = blocks.find((b) => b.kind === 'image');
    if (img?.kind !== 'image') throw new Error('no picture block');
    return Buffer.from(img.src.split(',')[1], 'base64');
  };

  it('strips a JPEG to exactly the bytes of the same picture saved without metadata', () => {
    expect(stripped('exif.jpg', 'image/jpeg', { keep: 'false' }).equals(Buffer.from(bytes('plain.jpg')))).toBe(true);
  });

  it('by default keeps only a 36-byte orientation block, right after the JFIF header', () => {
    const plain = Buffer.from(bytes('plain.jpg'));
    const out = stripped('exif.jpg', 'image/jpeg');
    expect(out.length).toBe(plain.length + 36);
    // JPEG start, then the picture's own JFIF header (marker 0xFFE0, 16 bytes of data), then our block, then the rest.
    const jfifEnd = 2 + 2 + plain.readUInt16BE(4);
    expect(out.subarray(0, jfifEnd).equals(plain.subarray(0, jfifEnd))).toBe(true);
    expect(out.subarray(jfifEnd, jfifEnd + 4).toString('hex')).toBe('ffe10022');
    expect(out.subarray(jfifEnd + 36).equals(plain.subarray(jfifEnd))).toBe(true);
    expect(out.includes('Pillow Cam')).toBe(false);
    expect(blocksText(run('jpeg-exif-viewer', { file: asFileValue('clean.jpg', 'image/jpeg', new Uint8Array(out)) }))).toContain('Rotated 180 degrees (3)');
    expect(blocksText(run('jpeg-exif-viewer', { file: asFileValue('clean.jpg', 'image/jpeg', new Uint8Array(out)) }))).not.toContain('GPS');
  });

  it('removes the PNG text chunks and leaves the image chunks', () => {
    const blocks = run('image-metadata-remover', { file: asFileValue('text.png', 'image/png', bytes('text.png')) });
    const img = blocks.find((b) => b.kind === 'image');
    if (img?.kind !== 'image') throw new Error('no picture block');
    const out = Buffer.from(img.src.split(',')[1], 'base64');
    expect(out.includes('tEXt')).toBe(false);
    expect(out.includes('IDAT')).toBe(true);
    expect(out.length).toBe(bytes('text.png').length - 57);
  });

  it('hashes like node:crypto', () => {
    const b = bytes('exif.jpg');
    const out = blocksText(run('file-hash-calculator', { file: asFileValue('exif.jpg', 'image/jpeg', b) }));
    expect(out).toContain(createHash('sha256').update(b).digest('hex'));
    const md5 = blocksText(run('file-hash-calculator', { file: asFileValue('exif.jpg', 'image/jpeg', b), algo: 'md5' }));
    expect(md5).toContain(createHash('md5').update(b).digest('hex'));
  });
});
