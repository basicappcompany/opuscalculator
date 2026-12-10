import { D } from '../../lib/decimal';
import { decodeFiles, type ChosenFile } from '../file-value';
import { asFilesValue } from '../file-samples';
import { f, msg, stats } from '../engine';
import type { Block, Values } from '../types';
import { md5, sha1, sha256 } from './developer';
import { KINDS } from './batch-thirtytwo';
import { makeTool } from './tool-helper';

const FILE = makeTool('files');

const NO_FILES = 'Choose your files to begin. They are read on your device and nothing is uploaded.';
const ONE_FILE = 'Choose two or more files to compare. Hold Ctrl or Shift (Command on a Mac) in the file window to pick several.';
const group = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** 1,234 bytes shown as 1.2 KB, in steps of 1,024, worked out in decimals. */
function human(n: number): string {
  if (n < 1024) return `${group(n)} bytes`;
  const units = ['KB', 'MB', 'GB'];
  let v = new D(n).div(1024);
  let u = 0;
  while (v.gte(1024) && u < units.length - 1) {
    v = v.div(1024);
    u++;
  }
  return `${v.toFixed(1)} ${units[u]}`;
}

const bytesList = (b: Uint8Array): number[] => Array.from(b);

/** Hashing is the slow part and every change of an option runs the tool again, so a file is hashed once per exact content. */
const memo = new Map<string, string>();
function hashOf(file: ChosenFile, algo: string): string {
  let key = `${algo}:`;
  for (let i = 0; i < file.bytes.length; i += 0x8000) key += String.fromCharCode(...file.bytes.subarray(i, i + 0x8000));
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  const b = bytesList(file.bytes);
  const out = algo === 'md5' ? md5(b) : algo === 'sha1' ? sha1(b) : sha256(b);
  if (memo.size >= 60) memo.clear();
  memo.set(key, out);
  return out;
}

function kindOf(file: ChosenFile): string {
  const k = KINDS.find((x) => x.test(file.bytes));
  if (k) return k.name;
  if (file.type.startsWith('text/')) return `Text (${file.type})`;
  return file.type ? `Unknown (${file.type})` : 'Unknown type';
}

/** The chosen files, or the message blocks to show when there are none. */
function chosen(v: Values): { list: ChosenFile[] } | { blocks: Block[] } {
  if (!v.files) return { blocks: [msg('info', NO_FILES)] };
  const list = decodeFiles(v.files);
  return list.length ? { list } : { blocks: [msg('error', 'Those files could not be read. Choose them again.')] };
}

const HELLO = [104, 101, 108, 108, 111];
const WORLD = [119, 111, 114, 108, 100];
const SAMPLE = asFilesValue([
  ['a.txt', 'text/plain', HELLO],
  ['b.txt', 'text/plain', HELLO],
  ['c.txt', 'text/plain', WORLD],
  ['copy of a.txt', 'text/plain', HELLO],
]);
const TYPES = asFilesValue([
  ['logo.png', 'image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ['paper.pdf', 'application/pdf', [...'%PDF-1.4'].map((c) => c.charCodeAt(0))],
  ['notes.txt', 'text/plain', HELLO],
  ['more.txt', 'text/plain', [...HELLO, ...WORLD]],
]);

export const FILES_Q = [
  FILE({
    slug: 'duplicate-file-finder',
    name: 'Duplicate File Finder',
    title: 'Duplicate File Finder: Spot Identical Files by Content',
    desc: 'Choose several files and find the ones that are exact copies of each other, whatever they are called, with the space the extra copies waste.',
    lead: 'Choose a batch of files and see which ones are exact copies, and how much space the extra copies use.',
    about:
      'Two files are duplicates when every byte is the same, even if the names and dates differ. This tool reads the files you choose on your own device, fingerprints each one, and groups those with the same fingerprint. It lists each group of copies by name and adds up the space the extra copies waste. Because it compares content and not names, it finds a photo you saved twice as IMG_0042 and copy of IMG_0042.',
    steps: [
      'Choose two or more files. Hold Ctrl or Shift to pick several at once.',
      'Read the groups of identical files and the space they waste.',
      'Delete the extra copies yourself in your file manager. This tool never changes your files.',
    ],
    faq: [
      [
        'Are my files uploaded?',
        'No. They are read in your browser, fingerprinted there, and forgotten when you close or reload the page. The tool cannot see your folders; it only sees the files you choose.',
      ],
      [
        'How does it know two files are the same?',
        'Each file gets a SHA-256 fingerprint, a long code that changes completely if even one byte differs. Files are compared first by size, then by fingerprint, so two different files are never reported as copies.',
      ],
      [
        'Can it scan a whole folder?',
        'Not directly, because a web page cannot read a folder you have not opened. Open the folder in your file window, select all the files in it with Ctrl+A, and choose them here.',
      ],
      [
        'How many files can I choose?',
        'Up to 30 files, 5 MB each and 10 MB together. For a bigger clean-up use a desktop duplicate finder, which can read whole drives.',
      ],
      ['Does the tool delete anything?', 'Never. It only reports. You decide which copy to keep, and delete the others in your own file manager.'],
    ],
    fields: [f.file('files', 'Files', { multiple: true })],
    run: (v) => {
      const got = chosen(v);
      if ('blocks' in got) return got.blocks;
      const { list } = got;
      if (list.length < 2) return [msg('info', ONE_FILE)];
      // Only files of the same size can be copies, so only those are fingerprinted.
      const bySize = new Map<number, ChosenFile[]>();
      for (const x of list) bySize.set(x.bytes.length, [...(bySize.get(x.bytes.length) ?? []), x]);
      const groups: { size: number; names: string[] }[] = [];
      for (const [size, same] of bySize) {
        if (same.length < 2) continue;
        const byHash = new Map<string, string[]>();
        for (const x of same) {
          const h = hashOf(x, 'sha256');
          byHash.set(h, [...(byHash.get(h) ?? []), x.name]);
        }
        for (const names of byHash.values()) if (names.length > 1) groups.push({ size, names });
      }
      if (!groups.length) return [msg('ok', `No duplicates: all ${list.length} files are different.`), stats(['Files checked', String(list.length)])];
      const extra = groups.reduce((s, g) => s + g.names.length - 1, 0);
      const wasted = groups.reduce((s, g) => s + g.size * (g.names.length - 1), 0);
      return [
        stats(
          ['Files checked', String(list.length)],
          ['Groups of copies', String(groups.length)],
          ['Extra copies', String(extra)],
          ['Space the extra copies use', human(wasted)],
        ),
        {
          kind: 'table',
          head: ['Group', 'Copies', 'Size each', 'Files'],
          rows: groups.map((g, i) => [`Group ${i + 1}`, String(g.names.length), human(g.size), g.names.join('; ')]),
        },
      ];
    },
    checks: [
      {
        values: { files: SAMPLE },
        includes: [
          'Files checked: 4',
          'Groups of copies: 1',
          'Extra copies: 2',
          'Space the extra copies use: 10 bytes',
          'Group 1\t3\t5 bytes\ta.txt; b.txt; copy of a.txt',
        ],
      },
      {
        values: {
          files: asFilesValue([
            ['x.bin', 'application/octet-stream', HELLO],
            ['y.bin', 'application/octet-stream', WORLD],
          ]),
        },
        includes: ['No duplicates: all 2 files are different.'],
      },
      { values: { files: asFilesValue([['same.txt', 'text/plain', HELLO]]) }, includes: ['Choose two or more files'] },
      {
        values: {
          files: asFilesValue([
            ['e1', '', []],
            ['e2', '', []],
          ]),
        },
        includes: ['Extra copies: 1', 'Space the extra copies use: 0 bytes'],
      },
      { includes: ['Choose your files to begin'] },
    ],
    related: ['file-compare-tool', 'multiple-file-hasher', 'file-hash-calculator'],
  }),
  FILE({
    slug: 'multiple-file-hasher',
    name: 'Multiple File Hasher',
    title: 'Checksums for Many Files at Once: SHA-256, SHA-1, MD5',
    desc: 'Get the SHA-256, SHA-1 or MD5 checksum of several files at once, in the standard checksum-file format you can copy or download. Runs on your device.',
    lead: 'Choose a batch of files and get a checksum for each, in a list you can copy or save as a checksum file.',
    about:
      'A checksum is a short fingerprint of a file, used to check that a download or a backup arrived without damage. This tool reads each file you choose on your own device and shows its checksum next to its name and size. The list is also given in the plain two-column format used by the common checksum command line tools, so you can save it as a file and check it later. Pick SHA-256 for new work, or SHA-1 or MD5 to match an older published list.',
    steps: [
      'Choose the files. Hold Ctrl or Shift to pick several at once.',
      'Choose the algorithm: SHA-256, SHA-1 or MD5.',
      'Copy the list, or download it as a checksum file.',
    ],
    faq: [
      [
        'Which algorithm should I pick?',
        'SHA-256 is the safe choice and the one most sites publish today. SHA-1 and MD5 are fine for spotting accidental damage or matching an old list, but not for security, because they can be forged.',
      ],
      [
        'What format is the checksum file in?',
        'Each line holds the checksum, two spaces, then the file name, which is what the common sha256sum, sha1sum and md5sum programs print and read. Many tools can verify a file in this format.',
      ],
      [
        'Are my files sent anywhere?',
        'No. They are read and fingerprinted in your browser and nothing is uploaded or stored. Closing or reloading the page forgets them.',
      ],
      [
        'Why is there a size limit?',
        'The fingerprint is worked out in the page, so very large files would slow it down. The limit is 30 files, 5 MB each and 10 MB together; use a desktop tool for larger files.',
      ],
    ],
    fields: [
      f.file('files', 'Files', { multiple: true }),
      f.select('algo', 'Algorithm', 'sha256', [
        ['sha256', 'SHA-256'],
        ['sha1', 'SHA-1'],
        ['md5', 'MD5'],
      ]),
    ],
    run: (v) => {
      const got = chosen(v);
      if ('blocks' in got) return got.blocks;
      const { list } = got;
      const rows = list.map((x) => [x.name, human(x.bytes.length), hashOf(x, v.algo)]);
      return [
        { kind: 'table', head: ['File', 'Size', v.algo === 'md5' ? 'MD5' : v.algo === 'sha1' ? 'SHA-1' : 'SHA-256'], rows },
        {
          kind: 'text',
          label: 'Checksum file',
          value: rows.map((r) => `${r[2]}  ${r[0]}`).join('\n'),
          copy: true,
          mono: true,
          rows: Math.min(12, rows.length + 1),
          download: { name: `${v.algo}sums.txt`, type: 'text/plain' },
        },
      ];
    },
    checks: [
      {
        values: {
          files: asFilesValue([
            ['a.txt', 'text/plain', HELLO],
            ['c.txt', 'text/plain', WORLD],
          ]),
        },
        includes: [
          'a.txt\t5 bytes\t2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
          'c.txt\t5 bytes\t486ea46224d1bb4fb680f34f7c9ad96a8f24ec88be73ea8e5a6c65260e9cb8a7',
          '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824  a.txt',
        ],
      },
      { values: { files: asFilesValue([['a.txt', 'text/plain', HELLO]]), algo: 'md5' }, includes: ['5d41402abc4b2a76b9719d911017c592  a.txt'] },
      { values: { files: asFilesValue([['a.txt', 'text/plain', HELLO]]), algo: 'sha1' }, includes: ['aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d  a.txt'] },
      { values: { files: asFilesValue([['empty', '', []]]) }, includes: ['empty\t0 bytes\te3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'] },
      { includes: ['Choose your files to begin'] },
    ],
    related: ['file-hash-calculator', 'duplicate-file-finder', 'file-compare-tool'],
  }),
  FILE({
    slug: 'file-list-inspector',
    name: 'File List Inspector',
    title: 'File List Inspector: Sizes, Types and Totals for Many Files',
    desc: 'Choose several files and see each one size and real type, the total size, the largest and smallest, and a summary by type. Done on your device.',
    lead: 'Choose a batch of files and get a table of their sizes and real types, with totals and the biggest file.',
    about:
      'When you need to know what is in a set of files, such as a folder you are about to upload or send, this tool lists them in a table. For each file it shows the size and the real type, found from the first bytes of the file and not from the name, so a renamed file is still identified. It then adds up the total size, names the largest and smallest, and summarises the count and size for each type.',
    steps: [
      'Choose the files. Hold Ctrl or Shift, or press Ctrl+A in the file window to take them all.',
      'Choose how to sort the table.',
      'Read the totals, and the summary by type underneath.',
    ],
    faq: [
      [
        'How does it know the real type?',
        'It looks at the first few bytes of each file for the signature that formats such as PNG, PDF and ZIP begin with. If none matches it falls back on the type your browser reports, or says the type is unknown.',
      ],
      [
        'Are my files uploaded?',
        'No. They are read on your device and forgotten when you close the page. Only the names, sizes and types are shown here; nothing is sent anywhere.',
      ],
      [
        'Why does a Word file show as a ZIP archive?',
        'Modern Word, Excel and PowerPoint files are ZIP archives holding XML parts, so their first bytes are the ZIP signature. The tool says so in the type name, since the bytes alone cannot tell them apart.',
      ],
      [
        'How are sizes counted?',
        'Sizes are exact byte counts, and the friendly size beside them uses steps of 1,024, so a kilobyte here is 1,024 bytes, as your operating system usually reports it.',
      ],
    ],
    fields: [
      f.file('files', 'Files', { multiple: true }),
      f.select('sort', 'Sort by', 'name', [
        ['name', 'Name'],
        ['size', 'Size, largest first'],
        ['type', 'Type'],
      ]),
    ],
    run: (v) => {
      const got = chosen(v);
      if ('blocks' in got) return got.blocks;
      const { list } = got;
      const rows = list.map((x) => ({ name: x.name, size: x.bytes.length, kind: kindOf(x) }));
      rows.sort((a, b) =>
        v.sort === 'size'
          ? b.size - a.size || a.name.localeCompare(b.name)
          : v.sort === 'type'
            ? a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)
            : a.name.localeCompare(b.name),
      );
      const total = rows.reduce((s, r) => s + r.size, 0);
      const big = rows.reduce((m, r) => (r.size > m.size ? r : m), rows[0]);
      const small = rows.reduce((m, r) => (r.size < m.size ? r : m), rows[0]);
      const byKind = new Map<string, { n: number; size: number }>();
      for (const r of rows) byKind.set(r.kind, { n: (byKind.get(r.kind)?.n ?? 0) + 1, size: (byKind.get(r.kind)?.size ?? 0) + r.size });
      return [
        stats(
          ['Files', String(rows.length)],
          ['Total size', `${human(total)} (${group(total)} bytes)`],
          ['Largest', `${big.name} (${human(big.size)})`],
          ['Smallest', `${small.name} (${human(small.size)})`],
        ),
        { kind: 'table', head: ['File', 'Size', 'Type'], rows: rows.map((r) => [r.name, human(r.size), r.kind]) },
        {
          kind: 'table',
          head: ['Type', 'Files', 'Total size'],
          caption: 'Summary by type',
          rows: [...byKind.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0])).map(([k, x]) => [k, String(x.n), human(x.size)]),
        },
      ];
    },
    checks: [
      {
        values: { files: TYPES },
        includes: [
          'Files: 4',
          'Total size: 31 bytes (31 bytes)',
          'Largest: more.txt (10 bytes)',
          'Smallest: notes.txt (5 bytes)',
          'logo.png\t8 bytes\tPNG image',
          'paper.pdf\t8 bytes\tPDF document',
          'Text (text/plain)\t2\t15 bytes',
        ],
      },
      { values: { files: TYPES, sort: 'size' }, includes: ['more.txt\t10 bytes\tText (text/plain)\nlogo.png'] },
      {
        values: { files: asFilesValue([['big.bin', 'application/octet-stream', new Uint8Array(1536)]]) },
        includes: ['Total size: 1.5 KB (1,536 bytes)', 'Unknown (application/octet-stream)'],
      },
      { values: { files: asFilesValue([['x', '', [1]]]) }, includes: ['x\t1 bytes\tUnknown type'] },
      { includes: ['Choose your files to begin'] },
    ],
    related: ['file-inspector', 'file-type-detector', 'duplicate-file-finder'],
  }),
];
