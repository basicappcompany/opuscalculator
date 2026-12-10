import { FILES_Q } from './batch-thirtyfive';
import { FILES_P } from './batch-thirtytwo';
import { FILES_O } from './batch-eighteen';
import { FILES_N } from './batch-seventeen';
import { FILES_M } from './batch-sixteen';
import { FILES_L } from './batch-fourteen';
import { FILES_K } from './batch-thirteen';
import { FILES_J } from './batch-twelve';
import { FILES_I } from './batch-eleven';
import { FILES_H } from './batch-ten';
import { FILES_F } from './batch-eight';
import { FILES_E } from './batch-seven';
import { FILES_D } from './batch-six';
import { FILES_C } from './batch-five';
import { FILES_B } from './batch-four';
import { D } from '../../lib/decimal';
import { f, msg, stats } from '../engine';
import { makeTool } from './tool-helper';

const T = makeTool('files');
const UNITS: [string, string, number][] = [
  ['B', 'Bytes', 0],
  ['KB', 'Kilobytes', 1],
  ['MB', 'Megabytes', 2],
  ['GB', 'Gigabytes', 3],
  ['TB', 'Terabytes', 4],
];
const unitOptions = UNITS.map(([k, label]) => [k, label] as const);
const dec = (s: string): InstanceType<typeof D> | null => (/^\d+(\.\d+)?$/.test(s.trim()) ? new D(s.trim()) : null);
const bytesOf = (value: InstanceType<typeof D>, unit: string, base: number): InstanceType<typeof D> =>
  value.times(new D(base).pow(UNITS.find((u) => u[0] === unit)?.[2] ?? 0));
const trimZeros = (d: InstanceType<typeof D>, places = 6): string => d.toDecimalPlaces(places).toString();
const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? '' : 's'}`;

const EXTENSIONS: [string, string, string][] = [
  ['txt', 'Plain text', 'text/plain'],
  ['csv', 'Comma-separated values', 'text/csv'],
  ['html', 'Web page', 'text/html'],
  ['css', 'Stylesheet', 'text/css'],
  ['js', 'JavaScript', 'text/javascript'],
  ['json', 'JSON data', 'application/json'],
  ['xml', 'XML data', 'application/xml'],
  ['md', 'Markdown text', 'text/markdown'],
  ['pdf', 'PDF document', 'application/pdf'],
  ['doc', 'Word document (old)', 'application/msword'],
  ['docx', 'Word document', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['xls', 'Excel workbook (old)', 'application/vnd.ms-excel'],
  ['xlsx', 'Excel workbook', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['pptx', 'PowerPoint presentation', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  ['jpg', 'JPEG image', 'image/jpeg'],
  ['png', 'PNG image', 'image/png'],
  ['gif', 'GIF image', 'image/gif'],
  ['webp', 'WebP image', 'image/webp'],
  ['svg', 'SVG vector image', 'image/svg+xml'],
  ['ico', 'Icon', 'image/vnd.microsoft.icon'],
  ['avif', 'AVIF image', 'image/avif'],
  ['mp3', 'MP3 audio', 'audio/mpeg'],
  ['wav', 'WAV audio', 'audio/wav'],
  ['ogg', 'Ogg audio', 'audio/ogg'],
  ['mp4', 'MP4 video', 'video/mp4'],
  ['webm', 'WebM video', 'video/webm'],
  ['mov', 'QuickTime video', 'video/quicktime'],
  ['zip', 'ZIP archive', 'application/zip'],
  ['gz', 'Gzip archive', 'application/gzip'],
  ['tar', 'Tar archive', 'application/x-tar'],
  ['7z', '7-Zip archive', 'application/x-7z-compressed'],
  ['woff2', 'Web font', 'font/woff2'],
  ['ttf', 'TrueType font', 'font/ttf'],
  ['wasm', 'WebAssembly module', 'application/wasm'],
  ['ics', 'Calendar event', 'text/calendar'],
  ['yaml', 'YAML data', 'application/yaml'],
];

export const FILES: ReturnType<typeof T>[] = [
  T({
    slug: 'file-size-converter',
    name: 'File Size Converter',
    title: 'File Size Converter: Bytes, KB, MB, GB and TB',
    desc: 'Convert a file size between bytes, kilobytes, megabytes, gigabytes and terabytes, in both decimal (1000) and binary (1024) units. Exact and free.',
    lead: 'Convert a file size between units, shown in both decimal and binary measures.',
    about:
      'Storage makers count in powers of 1000, so a gigabyte is one billion bytes, while many operating systems count in powers of 1024 and call the result a gigabyte too. The binary units are properly called gibibytes. This tool shows both side by side, worked out with exact decimals, which explains why a new 500 GB drive shows less room on your computer.',
    steps: ['Enter the size and choose its unit.', 'Choose whether the unit is decimal or binary.', 'Read the table of conversions.'],
    faq: [
      [
        'Why is my 1 TB drive smaller on my computer?',
        'The maker counts 1 TB as 1,000,000,000,000 bytes, while some systems divide by 1024 each step and show about 931 GiB, which they label GB.',
      ],
      [
        'What is a gibibyte?',
        'The name for 1024 cubed bytes, written GiB. The prefix kibi, mebi, gibi marks binary units, so there is no confusion with decimal kilo, mega and giga.',
      ],
      ['How many MB are in a GB?', '1000 in the decimal system and 1024 in the binary one. The table shows both so you can pick the convention you need.'],
      [
        'Is the conversion exact?',
        'Yes. Decimal arithmetic is used throughout, so results are exact to six decimal places and are not rounded by floating point.',
      ],
    ],
    fields: [
      f.text('value', 'Size', '1.5'),
      f.select('unit', 'Unit', 'GB', unitOptions),
      f.select('base', 'Counting', '1000', [
        ['1000', 'Decimal (1000, as drive makers use)'],
        ['1024', 'Binary (1024, GiB and MiB)'],
      ]),
    ],
    run: (v) => {
      const n = dec(v.value);
      if (!n) return [msg('error', 'Enter a size as a number, for example 1.5.')];
      const base = Number(v.base);
      const bytes = bytesOf(n, v.unit, base);
      return [
        stats(['Bytes', bytes.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')]),
        {
          kind: 'table',
          head: ['Unit', 'Decimal (1000)', 'Binary (1024)'],
          rows: UNITS.map(([k, , p]) => [
            k,
            trimZeros(bytes.div(new D(1000).pow(p))),
            `${trimZeros(bytes.div(new D(1024).pow(p)))} ${p === 0 ? 'B' : `${k[0]}iB`}`,
          ]),
        },
      ];
    },
    checks: [
      { includes: ['Bytes: 1,500,000,000', 'GB\t1.5\t1.396984 GiB', 'MB\t1500\t1430.511475 MiB'] },
      { values: { base: '1024', unit: 'MB', value: '1' }, includes: ['Bytes: 1,048,576'] },
      { values: { value: 'big' }, includes: ['Enter a size'] },
    ],
    wave: 1,
    keywords: ['bytes to mb', 'mb to gb'],
    related: ['download-time-calculator', 'media-file-size-estimator'],
  }),
  T({
    slug: 'download-time-calculator',
    name: 'Download Time Calculator',
    title: 'Download Time Calculator: How Long Will a File Take?',
    desc: 'Work out how long a download or upload takes from the file size and your connection speed, in megabits or megabytes per second. Free and instant.',
    lead: 'Enter a file size and a connection speed to see how long the transfer will take.',
    about:
      'Internet speeds are sold in megabits per second, while files are measured in bytes, and a byte is eight bits, so a 100 megabit connection moves at most 12.5 megabytes each second. The tool converts between them and gives the time in a readable form. Real speeds are lower than the headline figure because of overhead and shared networks.',
    steps: ['Enter the file size and unit.', 'Enter your speed and unit.', 'Read the estimated time.'],
    faq: [
      [
        'Why is my download slower than the speed I pay for?',
        'Protocol overhead, Wi-Fi quality, a busy server and shared lines all cut the real rate. Expect 80 to 95 percent of the headline speed at best.',
      ],
      [
        'What is the difference between Mbps and MB/s?',
        'Mbps means megabits per second and MB/s megabytes per second. A byte is eight bits, so divide megabits by eight to get megabytes.',
      ],
      [
        'Does it work for uploads?',
        'Yes. Enter your upload speed in place of the download speed. Home connections often upload far more slowly than they download.',
      ],
      ['Which size convention does it use?', 'Decimal: a gigabyte is a billion bytes, and a megabit is a million bits, matching how internet speeds are sold.'],
    ],
    fields: [
      f.text('size', 'File size', '1'),
      f.select('sunit', 'Size unit', 'GB', unitOptions),
      f.text('speed', 'Speed', '100'),
      f.select('rate', 'Speed unit', 'Mbps', [
        ['Kbps', 'Kilobits per second'],
        ['Mbps', 'Megabits per second'],
        ['Gbps', 'Gigabits per second'],
        ['MBps', 'Megabytes per second'],
      ]),
    ],
    run: (v) => {
      const size = dec(v.size);
      const speed = dec(v.speed);
      if (!size || !speed || speed.isZero()) return [msg('error', 'Enter a size and a speed above zero.')];
      const bits = bytesOf(size, v.sunit, 1000).times(8);
      const bps = speed.times({ Kbps: 1e3, Mbps: 1e6, Gbps: 1e9, MBps: 8e6 }[v.rate] ?? 1e6);
      const secs = Math.ceil(bits.div(bps).toNumber());
      const d = Math.floor(secs / 86400);
      const h = Math.floor((secs % 86400) / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = secs % 60;
      const parts = [d && plural(d, 'day'), (d || h) && plural(h, 'hour'), (d || h || m) && plural(m, 'minute'), plural(s, 'second')].filter(Boolean);
      return [stats(['Time', parts.join(' ')], ['Total seconds', String(secs)], ['Speed in MB/s', trimZeros(bps.div(8e6), 3)])];
    },
    checks: [
      { includes: ['Time: 1 minute 20 seconds', 'Total seconds: 80', 'Speed in MB/s: 12.5'] },
      { values: { size: '700', sunit: 'MB', speed: '8', rate: 'MBps' }, includes: ['Time: 1 minute 28 seconds'] },
      { values: { speed: '0' }, includes: ['above zero'] },
    ],
    wave: 1,
    related: ['file-size-converter', 'media-file-size-estimator'],
  }),
  T({
    slug: 'file-extension-lookup',
    name: 'File Extension and MIME Type Lookup',
    title: 'File Extension and MIME Type Lookup: What Is a .docx or .webp?',
    desc: 'Look up what a file extension means and its MIME type, for documents, images, audio, video, archives and web files. Filter the list as you type.',
    lead: 'Type a file extension and see what it is and which MIME type a server should send for it.',
    about:
      'A file extension is the ending of a file name that hints at its format. A MIME type is the label a web server sends so the browser knows how to handle the file, such as image/png. A wrong type can stop an image showing or make a download open as text. Type an extension, with or without the dot, or a word such as image or video to filter.',
    steps: ['Type an extension or a word.', 'Read what it is and its MIME type.', 'Use the MIME type in your server settings.'],
    faq: [
      [
        'What is a MIME type?',
        'A two-part label, type then subtype, that tells a program what a file contains. Browsers use the Content-Type header, not the file name, to decide how to display it.',
      ],
      [
        'Why does my download show as text?',
        'The server probably sent the wrong MIME type. Setting application/octet-stream or the correct type for the file fixes it.',
      ],
      [
        'Does a file extension prove the type?',
        'No. Anyone can rename a file. The extension is a hint only, which is why security checks look at the contents.',
      ],
      ['What is the MIME type for JSON?', 'application/json. Many people confuse it with text/json, which is not registered, so use the application form.'],
    ],
    fields: [f.text('q', 'Extension or word', '', { hint: 'For example webp, docx, image or video' })],
    run: (v) => {
      const q = v.q.trim().toLowerCase().replace(/^\./, '');
      const rows = EXTENSIONS.filter(([e, d, m]) => !q || e === q || `${e} ${d} ${m}`.includes(q)).map(([e, d, m]) => [`.${e}`, d, m]);
      return rows.length ? [{ kind: 'table', head: ['Extension', 'What it is', 'MIME type'], rows }] : [msg('info', 'No match in this list of common types.')];
    },
    checks: [
      { includes: ['.pdf\tPDF document\tapplication/pdf', '.webp\tWebP image\timage/webp'] },
      { values: { q: '.PNG' }, includes: ['.png\tPNG image\timage/png'] },
      { values: { q: 'video' }, includes: ['.mp4\tMP4 video\tvideo/mp4'] },
      { values: { q: 'zzzz' }, includes: ['No match'] },
    ],
    related: ['file-size-converter', 'http-status-codes'],
  }),
  T({
    slug: 'media-file-size-estimator',
    name: 'Audio and Video File Size Estimator',
    title: 'Audio and Video File Size Estimator From Bitrate and Length',
    desc: 'Estimate the size of an audio or video file from its bitrate and duration, in MB and GB. Free, private and instant, with exact decimals.',
    lead: 'Enter a bitrate and a running time to see roughly how big the file will be.',
    about:
      "A media file's size is its bitrate, the data used per second, multiplied by its length. A 128 kilobit per second song of three minutes takes about 2.9 megabytes. The result is an estimate for constant bitrate files, as variable bitrate and container overhead shift the figure a little. Use it to plan storage, uploads and streaming costs.",
    steps: ['Enter the bitrate and its unit.', 'Enter the length in hours, minutes and seconds.', 'Read the estimated size.'],
    faq: [
      [
        'What bitrate should I choose?',
        'For music, 128 kbps is fair and 320 kbps is high quality. For video, 5 Mbps suits 1080p streaming and 15 to 25 Mbps suits 4K.',
      ],
      [
        'Why is the real file different?',
        'Variable bitrate encoding, audio tracks, subtitles and container overhead all change the size. The estimate is a good first guide, not an exact figure.',
      ],
      [
        'How do I add audio to a video?',
        'Add the audio bitrate to the video bitrate before you enter it. A 5 Mbps video with 128 kbps audio is about 5.128 Mbps.',
      ],
      [
        'Which size units does it show?',
        'Decimal megabytes and gigabytes, as drive makers and uploads use, plus the binary equivalents so you can match your computer.',
      ],
    ],
    fields: [
      f.text('rate', 'Bitrate', '128'),
      f.select('unit', 'Bitrate unit', 'kbps', [
        ['kbps', 'Kilobits per second'],
        ['Mbps', 'Megabits per second'],
      ]),
      f.num('h', 'Hours', 0, { min: 0, step: 1 }),
      f.num('m', 'Minutes', 3, { min: 0, step: 1 }),
      f.num('s', 'Seconds', 0, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const rate = dec(v.rate);
      const secs =
        Math.max(0, Math.floor(Number(v.h) || 0)) * 3600 + Math.max(0, Math.floor(Number(v.m) || 0)) * 60 + Math.max(0, Math.floor(Number(v.s) || 0));
      if (!rate || secs === 0) return [msg('error', 'Enter a bitrate and a length above zero.')];
      const bytes = rate
        .times(v.unit === 'Mbps' ? 1e6 : 1e3)
        .times(secs)
        .div(8);
      return [
        stats(
          ['Size', `${trimZeros(bytes.div(1e6), 3)} MB`],
          ['In GB', trimZeros(bytes.div(1e9), 4)],
          ['In MiB', trimZeros(bytes.div(1048576), 3)],
          ['Bytes', bytes.toFixed(0)],
        ),
      ];
    },
    checks: [
      { includes: ['Size: 2.88 MB', 'In MiB: 2.747', 'Bytes: 2880000'] },
      { values: { rate: '5', unit: 'Mbps', h: '1', m: '0' }, includes: ['Size: 2250 MB', 'In GB: 2.25'] },
      { values: { m: '0' }, includes: ['above zero'] },
    ],
    related: ['download-time-calculator', 'file-size-converter'],
  }),
];

export default [
  ...FILES,
  ...FILES_B,
  ...FILES_C,
  ...FILES_D,
  ...FILES_E,
  ...FILES_F,
  ...FILES_H,
  ...FILES_I,
  ...FILES_J,
  ...FILES_K,
  ...FILES_L,
  ...FILES_M,
  ...FILES_N,
  ...FILES_O,
  ...FILES_P,
  ...FILES_Q,
];
