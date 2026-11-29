import { numberField, selectField } from '../lib/calc-utils';
import { D, toD, type Dec } from '../lib/decimal';
import { fmtFixed, fmtNumber } from '../lib/format';
import { defineCalculator, type Spec } from '../lib/spec';
import { varied } from '../lib/spec-helpers';
import type { CalculatorConfig, Scenario } from '../lib/types';

/**
 * Catalog batch 31: computing and data (audio and media file sizes, byte prefixes, backup and flash endurance
 * arithmetic), IPv4 networking (address ranges, prefix from host count, address as an integer, bandwidth-delay
 * product, packet overhead), colour (RGB to hex, HSL and CMYK, WCAG contrast), number systems and codes (base
 * arithmetic, bitwise operations, two's complement, Unicode code points, Gray code, Luhn, Hamming), photo and display
 * arithmetic (megapixels, print size, field of view, depth of field, exposure value, shutter angle) and basic
 * electronics (RC cutoff, 555 astable, LED strings, C-rate, resistor tolerance, op-amp gain). Pure arithmetic:
 * integer pages use BigInt, the rest decimal.js; nothing medical, nutritional, financial or legal. Tier 3.
 */

const num = (name: string, label: string, def: number, min: number, max: number) => ({
  name,
  label,
  type: 'number' as const,
  default: def,
  min,
  max,
  validator: numberField({ min, max }),
});
const whole = (name: string, label: string, def: number, min: number, max: number) => ({
  name,
  label,
  type: 'number' as const,
  default: def,
  min,
  max,
  validator: numberField({ min, max, integer: true }),
});
const sel = (name: string, label: string, def: string, options: [string, string][]) => ({
  name,
  label,
  type: 'select' as const,
  default: def,
  unitOptions: options.map(([value, text]) => ({ value, label: text })),
  validator: selectField(options.map(([value]) => value) as [string, ...string[]]),
});
const out = (name: string, label: string, highlight = false) => ({ name, label, format: 'text' as const, ...(highlight ? { highlight: true } : {}) });
const say = (keys: string[], message: string): Record<string, string> => Object.fromEntries(keys.map((k) => [k, message]));
const sc = (label: string, inputs: Record<string, number | string>): Scenario => ({ label, inputs });

const ZERO = D(0);
const ONE = D(1);
const PI = D('3.14159265358979323846264338327950288419716939937510');
const LN2 = D(2).ln();
const modD = (a: Dec, m: number): Dec => {
  const r = a.mod(m);
  return r.isNeg() ? r.plus(m) : r;
};
/** Whole minutes as "2 h 32 min". */
const hm = (mins: Dec): string => {
  const t = mins.toDecimalPlaces(0, D.ROUND_HALF_UP);
  return `${t.div(60).floor().toFixed(0)} h ${t.mod(60).toFixed(0)} min`;
};
const big = (v: unknown): bigint => BigInt(toD(v).toFixed(0));
const groupBig = (n: bigint): string => fmtFixed(D(n.toString()), 0);
const baseText = (n: bigint, base: number): string => `${n < 0n ? '-' : ''}${(n < 0n ? -n : n).toString(base).toUpperCase()}`;
const octets = (v: bigint): string => [24n, 16n, 8n, 0n].map((s) => String((v >> s) & 255n)).join('.');
const FULL32 = 0xffffffffn;
const hex2 = (v: Dec): string => BigInt(v.toFixed(0)).toString(16);

export const SPECS: Spec[] = [
  // ================================================================ computing and data
  {
    slug: 'audio-file-size-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Computing',
    title: 'Audio File Size Calculator: Uncompressed PCM Recording Size',
    h1: 'Audio File Size Calculator',
    metaDescription: 'Work out the size of an uncompressed audio recording from sample rate, bit depth, channel count and length, in bytes, MB and MiB.',
    about:
      'Raw PCM audio, the kind stored in WAV and AIFF files, has no compression, so its size is a straight product: samples per second, bits per sample, channels and seconds. Enter those four facts and the page returns the byte count, the size in decimal megabytes that storage labels use, the same in binary mebibytes that file managers often show and the constant bitrate of the stream. Headers add a few dozen bytes and compressed formats such as MP3 or FLAC come out far smaller.',
    inputs: [
      whole('rate', 'Sample rate (Hz)', 44100, 1000, 768000),
      sel('bits', 'Bit depth', '16', [
        ['8', '8-bit'],
        ['16', '16-bit'],
        ['24', '24-bit'],
        ['32', '32-bit'],
      ]),
      whole('ch', 'Channels', 2, 1, 64),
      whole('min', 'Length: minutes', 3, 0, 100000),
      whole('sec', 'Length: seconds', 42, 0, 59),
    ],
    outputs: [out('bytes', 'Size in bytes', true), out('mb', 'Size in megabytes (MB)'), out('mib', 'Size in mebibytes (MiB)'), out('kbps', 'Bitrate (kbps)')],
    calculate: (i) => {
      const secs = toD(i.min).mul(60).plus(toD(i.sec));
      if (secs.lte(0)) return say(['bytes', 'mb', 'mib', 'kbps'], 'Enter a length of at least one second');
      const bitsPerSec = toD(i.rate).mul(toD(i.bits)).mul(toD(i.ch));
      const bytes = bitsPerSec.mul(secs).div(8);
      return {
        bytes: fmtFixed(bytes, 0),
        mb: fmtFixed(bytes.div(1000000), 2),
        mib: fmtFixed(bytes.div(1048576), 2),
        kbps: fmtNumber(bitsPerSec.div(1000), 2),
      };
    },
    formulaDescription:
      'Bytes = sample rate × bits per sample × channels × seconds ÷ 8. MB = bytes ÷ 1,000,000 and MiB = bytes ÷ 1,048,576. Bitrate = sample rate × bits × channels ÷ 1,000.',
    workedExample:
      'CD-style stereo for 3 min 42 s is 222 seconds. 44,100 × 16 × 2 = 1,411,200 bits per second, so 1,411,200 × 222 ÷ 8 = 39,160,800 bytes: 39.16 MB, or 37.35 MiB, at 1,411.2 kbps.',
    faq: [
      {
        question: 'Why does my file differ slightly?',
        answer: 'WAV and similar containers add a header and sometimes metadata chunks. They are tiny next to the audio but not zero.',
      },
      { question: 'Does it cover MP3 or AAC?', answer: 'No. Compressed formats use a chosen bitrate; multiply that bitrate by the length instead.' },
      {
        question: 'Why are MB and MiB different?',
        answer: 'A megabyte is 1,000,000 bytes and a mebibyte is 1,048,576, so the binary figure is about 4.6% smaller.',
      },
    ],
    introOutputs: ['mb'],
    scenarios: [
      sc('96 kHz 24-bit 5.1 for 12:18', { rate: 96000, bits: '24', ch: 6, min: 12, sec: 18 }),
      sc('8 kHz 8-bit mono 47 min', { rate: 8000, bits: '8', ch: 1, min: 47, sec: 0 }),
      sc('48 kHz 32-bit stereo 1 h 05', { rate: 48000, bits: '32', ch: 2, min: 65, sec: 9 }),
      sc('22050 Hz 16-bit mono 6:30', { rate: 22050, bits: '16', ch: 1, min: 6, sec: 30 }),
      sc('192 kHz 24-bit 8 tracks 2:07', { rate: 192000, bits: '24', ch: 8, min: 2, sec: 7 }),
    ],
    relatedSlugs: ['video-file-size-calculator', 'raw-image-size-calculator', 'data-unit-prefix-converter-calculator'],
    checks: [
      { inputs: {}, expect: { bytes: '39,160,800', mb: '39.16', mib: '37.35', kbps: '1,411.2' } },
      { inputs: { rate: 96000, bits: '24', ch: 6, min: 12, sec: 18 }, expect: { bytes: '1,275,264,000', mb: '1,275.26', mib: '1,216.19', kbps: '13,824' } },
      { inputs: { rate: 8000, bits: '8', ch: 1, min: 0, sec: 1 }, expect: { bytes: '8,000', mb: '0.01', mib: '0.01', kbps: '64' } },
      { inputs: { rate: 48000, bits: '32', ch: 2, min: 65, sec: 9 }, expect: { bytes: '1,501,056,000', mb: '1,501.06', mib: '1,431.52', kbps: '3,072' } },
      {
        inputs: { min: 0, sec: 0 },
        expect: {
          bytes: 'Enter a length of at least one second',
          mb: 'Enter a length of at least one second',
          mib: 'Enter a length of at least one second',
          kbps: 'Enter a length of at least one second',
        },
      },
    ],
  },
  {
    slug: 'bitrate-for-target-file-size-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Computing',
    title: 'Bitrate for a Target File Size: Fit a Video into a Size Limit',
    h1: 'Bitrate for a Target File Size Calculator',
    metaDescription: 'Find the average bitrate that makes a recording of a given length fit a size limit, and the video share after reserving audio.',
    about:
      'Upload limits and disc capacities run the problem backwards: the size is fixed and the bitrate is what you choose. Enter the size the finished file may reach, the unit that limit is quoted in, the running time in minutes and the bitrate you want to keep for audio. The page divides the bits available by the seconds, reports the combined average bitrate and what remains for video. Container overhead takes a small share, so leave a percent or two of headroom.',
    inputs: [
      num('size', 'Size limit', 4.7, 0.001, 100000),
      sel('unit', 'Limit is quoted in', '1000000000', [
        ['1000000', 'MB (decimal)'],
        ['1000000000', 'GB (decimal)'],
        ['1048576', 'MiB (binary)'],
        ['1073741824', 'GiB (binary)'],
      ]),
      num('min', 'Running time (minutes)', 125, 0.1, 100000),
      num('audio', 'Audio bitrate to reserve (kbps)', 128, 0, 10000),
    ],
    outputs: [out('video', 'Video bitrate (kbps)', true), out('total', 'Combined average bitrate (kbps)'), out('mbps', 'Video bitrate (Mbps)')],
    calculate: (i) => {
      const bits = toD(i.size).mul(toD(i.unit)).mul(8);
      const total = bits.div(toD(i.min).mul(60)).div(1000);
      const video = total.minus(toD(i.audio));
      if (video.lte(0)) return say(['video', 'total', 'mbps'], 'The audio alone fills the limit: raise the size or shorten the audio');
      return { video: fmtFixed(video, 1), total: fmtFixed(total, 1), mbps: fmtFixed(video.div(1000), 3) };
    },
    formulaDescription: 'Combined bitrate (kbps) = size in bytes × 8 ÷ (minutes × 60) ÷ 1,000. Video bitrate = combined bitrate − audio bitrate.',
    workedExample:
      '4.7 GB is 4,700,000,000 bytes, or 37,600,000,000 bits. Over 125 minutes (7,500 s) that is 5,013.3 kbps in total. Taking away 128 kbps for audio leaves 4,885.3 kbps, or 4.885 Mbps, for video.',
    faq: [
      {
        question: 'Is GB decimal or binary here?',
        answer: 'You choose. Disc and upload limits are usually decimal, while some operating systems report binary units.',
      },
      {
        question: 'Should I use the full limit?',
        answer: 'No. Container overhead and rate swings in variable bitrate encoding mean a safety margin of a few percent is wise.',
      },
      { question: 'Does it work for audio only?', answer: 'Yes. Set the audio reserve to 0 and read the combined bitrate.' },
    ],
    introOutputs: ['video'],
    scenarios: [
      sc('25 MB limit, 4.5 min, 64 kbps audio', { size: 25, unit: '1000000', min: 4.5, audio: 64 }),
      sc('8 GiB, 2 h 31, 320 kbps', { size: 8, unit: '1073741824', min: 151, audio: 320 }),
      sc('700 MiB, 83 min, 96 kbps', { size: 700, unit: '1048576', min: 83, audio: 96 }),
      sc('1.37 GB, 44 min, 160 kbps', { size: 1.37, unit: '1000000000', min: 44, audio: 160 }),
      sc('512 MB, 190 min, 48 kbps', { size: 512, unit: '1000000', min: 190, audio: 48 }),
    ],
    relatedSlugs: ['video-file-size-calculator', 'download-time-calculator', 'audio-file-size-calculator'],
    checks: [
      { inputs: {}, expect: { video: '4,885.3', total: '5,013.3', mbps: '4.885' } },
      { inputs: { size: 25, unit: '1000000', min: 4.5, audio: 64 }, expect: { video: '676.7', total: '740.7', mbps: '0.677' } },
      { inputs: { size: 8, unit: '1073741824', min: 151, audio: 320 }, expect: { video: '7,264.9', total: '7,584.9', mbps: '7.265' } },
      {
        inputs: { size: 1, unit: '1000000', min: 200, audio: 128 },
        expect: {
          video: 'The audio alone fills the limit: raise the size or shorten the audio',
          total: 'The audio alone fills the limit: raise the size or shorten the audio',
          mbps: 'The audio alone fills the limit: raise the size or shorten the audio',
        },
      },
      { inputs: { size: 700, unit: '1048576', min: 83, audio: 96 }, expect: { video: '1,083.1', total: '1,179.1', mbps: '1.083' } },
    ],
  },
  {
    slug: 'data-unit-prefix-converter-calculator',
    category: 'conversion',
    tier: 3,
    subCluster: 'Data units',
    title: 'Bits, Bytes and Binary Prefix Converter (kB, KiB, MB, MiB, GB, GiB)',
    h1: 'Bits, Bytes and Binary Prefix Converter',
    metaDescription: 'Convert a data amount between bits, bytes, decimal prefixes (kB, MB, GB, TB) and binary prefixes (KiB, MiB, GiB, TiB).',
    about:
      'Data sizes come in two families that look alike. SI prefixes step by 1,000, so a megabyte is a million bytes, while the IEC binary prefixes step by 1,024, so a mebibyte is 1,048,576 bytes. Eight bits make a byte. Pick the unit your number is in, type it, and the page lists the exact amount in bits and bytes plus the equivalent in decimal and binary megabytes and gigabytes. Six figures appear at once so that a drive label, a progress bar and a file manager can be reconciled. The two families drift apart by about 7% at the gigabyte scale.',
    inputs: [
      num('value', 'Amount', 512, 0.000001, 1000000000000000),
      sel('unit', 'Unit', '8000000000', [
        ['1', 'bit'],
        ['8', 'byte (B)'],
        ['8000', 'kilobyte (kB)'],
        ['8000000', 'megabyte (MB)'],
        ['8000000000', 'gigabyte (GB)'],
        ['8000000000000', 'terabyte (TB)'],
        ['8192', 'kibibyte (KiB)'],
        ['8388608', 'mebibyte (MiB)'],
        ['8589934592', 'gibibyte (GiB)'],
        ['8796093022208', 'tebibyte (TiB)'],
      ]),
    ],
    outputs: [
      out('bytes', 'Bytes', true),
      out('bits', 'Bits'),
      out('mb', 'Megabytes (MB)'),
      out('mib', 'Mebibytes (MiB)'),
      out('gb', 'Gigabytes (GB)'),
      out('gib', 'Gibibytes (GiB)'),
    ],
    calculate: (i) => {
      const bits = toD(i.value).mul(toD(i.unit));
      const bytes = bits.div(8);
      return {
        bytes: fmtNumber(bytes, 6),
        bits: fmtNumber(bits, 6),
        mb: fmtNumber(bytes.div(1000000), 6),
        mib: fmtNumber(bytes.div(1048576), 6),
        gb: fmtNumber(bytes.div(1000000000), 6),
        gib: fmtNumber(bytes.div(1073741824), 6),
      };
    },
    formulaDescription:
      'Bits = amount × bits per unit, where a byte is 8 bits, kB is 8,000, KiB is 8,192, and each further step multiplies by 1,000 (SI) or 1,024 (binary). Bytes = bits ÷ 8. MB = bytes ÷ 10^6, MiB = bytes ÷ 2^20, GB = bytes ÷ 10^9, GiB = bytes ÷ 2^30.',
    workedExample:
      '512 GB is 512,000,000,000 bytes, or 4,096,000,000,000 bits. In megabytes that is 512,000 MB and in mebibytes 488,281.25 MiB. In gibibytes it is 476.837158 GiB, which is why an operating system shows a smaller number than the label.',
    faq: [
      {
        question: 'Is a lowercase b a bit?',
        answer: 'Yes. By convention a lowercase b means bits and an uppercase B means bytes, so Mb is megabits and MB is megabytes.',
      },
      {
        question: 'Which prefix does my computer use?',
        answer: 'It varies by system. Some report in powers of 1,024 but label them GB, which is where the confusion comes from.',
      },
      { question: 'Does rounding lose precision?', answer: 'The page works exactly and only rounds the display to six decimal places.' },
    ],
    introOutputs: ['gib'],
    scenarios: [
      sc('3.5 TB', { value: 3.5, unit: '8000000000000' }),
      sc('18 KiB', { value: 18, unit: '8192' }),
      sc('7600 Mbit as MB', { value: 950, unit: '8000000' }),
      sc('64 GiB', { value: 64, unit: '8589934592' }),
      sc('2 TiB', { value: 2, unit: '8796093022208' }),
      sc('0.75 kB', { value: 0.75, unit: '8000' }),
    ],
    relatedSlugs: ['binary-converter', 'download-time-calculator', 'audio-file-size-calculator'],
    checks: [
      { inputs: {}, expect: { bytes: '512,000,000,000', bits: '4,096,000,000,000', mb: '512,000', mib: '488,281.25', gb: '512', gib: '476.837158' } },
      {
        inputs: { value: 3.5, unit: '8000000000000' },
        expect: { bytes: '3,500,000,000,000', bits: '28,000,000,000,000', mb: '3,500,000', mib: '3,337,860.107422', gb: '3,500', gib: '3,259.629011' },
      },
      { inputs: { value: 18, unit: '8192' }, expect: { bytes: '18,432', bits: '147,456', mb: '0.018432', mib: '0.017578', gb: '0.000018', gib: '0.000017' } },
      { inputs: { value: 1, unit: '1' }, expect: { bytes: '0.125', bits: '1', mb: '0', mib: '0', gb: '0', gib: '0' } },
      {
        inputs: { value: 2, unit: '8796093022208' },
        expect: { bytes: '2,199,023,255,552', bits: '17,592,186,044,416', mb: '2,199,023.255552', mib: '2,097,152', gb: '2,199.023256', gib: '2,048' },
      },
      {
        inputs: { value: 950, unit: '8000000' },
        expect: { bytes: '950,000,000', bits: '7,600,000,000', mb: '950', mib: '905.990601', gb: '0.95', gib: '0.884756' },
      },
    ],
  },
  {
    slug: 'backup-time-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Computing',
    title: 'Backup Time Calculator: Full and Incremental Backup Duration',
    h1: 'Backup Time Calculator',
    metaDescription: 'Estimate how long a first full backup and the daily incremental backups take from the data size, drive speed and overhead.',
    about:
      'Plan a backup window by turning drive speed into hours. Enter how much data you hold in gigabytes, the sustained write speed of the destination in megabytes per second, the share of that speed lost to encryption, verification or small files, and the percentage of data that changes each day. The page gives the effective speed, the time for the first full copy and the time and volume of a typical incremental run, using decimal units throughout.',
    inputs: [
      num('gb', 'Data to back up (GB)', 850, 0.001, 100000000),
      num('speed', 'Sustained destination speed (MB/s)', 110, 0.01, 100000),
      num('loss', 'Speed lost to overhead (%)', 15, 0, 90),
      num('change', 'Data changed per day (%)', 2, 0, 100),
    ],
    outputs: [
      out('full', 'First full backup', true),
      out('incr', 'Daily incremental backup'),
      out('incgb', 'Data in an incremental run (GB)'),
      out('eff', 'Effective speed (MB/s)'),
    ],
    calculate: (i) => {
      const eff = toD(i.speed).mul(ONE.minus(toD(i.loss).div(100)));
      const changed = toD(i.gb).mul(toD(i.change)).div(100);
      return {
        full: hm(toD(i.gb).mul(1000).div(eff).div(60)),
        incr: hm(changed.mul(1000).div(eff).div(60)),
        incgb: fmtFixed(changed, 2),
        eff: fmtFixed(eff, 2),
      };
    },
    formulaDescription:
      'Effective speed = speed × (1 − overhead ÷ 100). Full time = GB × 1,000 ÷ effective speed seconds. Incremental data = GB × change ÷ 100 and its time uses the same speed.',
    workedExample:
      'At 110 MB/s with 15% overhead the effective speed is 93.5 MB/s. 850 GB is 850,000 MB, so 9,090.9 seconds or 2 h 32 min. A 2% daily change is 17 GB, which takes 181.8 seconds, shown as 0 h 3 min.',
    faq: [
      {
        question: 'Which speed should I enter?',
        answer: 'Use the sustained write speed of the slowest part: a disk, network link or cloud upload. Peak figures overstate it.',
      },
      { question: 'Does it include compression or deduplication?', answer: 'No. Lower the data size by the saving you expect from them.' },
      { question: 'Why are times shown in whole minutes?', answer: 'Backups rarely finish to the second, so the page rounds to the nearest minute.' },
    ],
    introOutputs: ['full'],
    scenarios: varied(
      'backup-time-calculator',
      6,
      [
        { name: 'gb', lo: 120, hi: 24000, step: 10 },
        { name: 'speed', lo: 12, hi: 480, step: 1 },
        { name: 'loss', lo: 5, hi: 40, step: 5 },
        { name: 'change', lo: 1, hi: 9, step: 1 },
      ],
      [],
      (v) => `${v.gb} GB at ${v.speed} MB/s`,
    ),
    relatedSlugs: ['download-time-calculator', 'raid-capacity-calculator', 'data-unit-prefix-converter-calculator'],
    checks: [
      { inputs: {}, expect: { full: '2 h 32 min', incr: '0 h 3 min', incgb: '17.00', eff: '93.50' } },
      { inputs: { gb: 24000, speed: 480, loss: 40, change: 9 }, expect: { full: '23 h 9 min', incr: '2 h 5 min', incgb: '2,160.00', eff: '288.00' } },
      { inputs: { gb: 120, speed: 12, loss: 0, change: 0 }, expect: { full: '2 h 47 min', incr: '0 h 0 min', incgb: '0.00', eff: '12.00' } },
      { inputs: { gb: 3.3, speed: 75, loss: 5, change: 100 }, expect: { full: '0 h 1 min', incr: '0 h 1 min', incgb: '3.30', eff: '71.25' } },
    ],
  },
  {
    slug: 'ssd-endurance-lifespan-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Computing',
    title: 'SSD Endurance Calculator: Years of Writes from a TBW Rating',
    h1: 'SSD Endurance Calculator',
    metaDescription: 'Turn a drive TBW rating and your daily writes into expected years of use and the drive writes per day, with write amplification.',
    about:
      'Flash drives are rated for a total amount of data that may be written, quoted in terabytes written (TBW). Enter that rating, the capacity of the drive, the data you write on an average day and a write amplification factor that accounts for the extra internal writes the drive makes. The page shows how many days and years the rating lasts at that pace and the daily writes as a fraction of capacity. It is arithmetic on the rating, not a prediction of failure.',
    inputs: [
      num('tbw', 'Rated endurance (TBW)', 600, 1, 1000000),
      num('cap', 'Drive capacity (GB)', 1000, 1, 1000000),
      num('daily', 'Data written per day (GB)', 40, 0.01, 1000000),
      num('wa', 'Write amplification (factor)', 2, 1, 50),
    ],
    outputs: [out('years', 'Years until the rating is reached', true), out('days', 'Days'), out('dwpd', 'Host writes per day as a share of capacity (DWPD)')],
    calculate: (i) => {
      const days = toD(i.tbw)
        .mul(1000)
        .div(toD(i.daily).mul(toD(i.wa)));
      return { years: fmtFixed(days.div(365), 1), days: fmtFixed(days, 0), dwpd: fmtFixed(toD(i.daily).div(toD(i.cap)), 3) };
    },
    formulaDescription: 'Days = TBW × 1,000 ÷ (daily GB × write amplification). Years = days ÷ 365. DWPD = daily GB ÷ capacity in GB.',
    workedExample:
      'A 600 TBW drive is 600,000 GB. At 40 GB a day with a factor of 2 the drive absorbs 80 GB a day of real writes, so 7,500 days, which is 20.5 years. The host writes are 40 ÷ 1,000 = 0.040 of the capacity per day.',
    faq: [
      { question: 'What is a good write amplification value?', answer: 'Between 1 and 3 is common for desktop use. Heavy random writes push it higher.' },
      { question: 'Does the drive stop at the rating?', answer: 'Not necessarily. The rating is a warranty figure, and many drives continue beyond it.' },
      {
        question: 'How do I find my daily writes?',
        answer: 'Drive utilities report total bytes written. Divide the change over a few weeks by the days elapsed.',
      },
    ],
    introOutputs: ['years'],
    scenarios: varied(
      'ssd-endurance-lifespan-calculator',
      6,
      [
        { name: 'tbw', lo: 70, hi: 3600, step: 10 },
        { name: 'cap', lo: 250, hi: 8000, step: 10 },
        { name: 'daily', lo: 4, hi: 400, step: 1 },
        { name: 'wa', lo: 1, hi: 4.5, step: 0.25 },
      ],
      [],
      (v) => `${v.tbw} TBW, ${v.daily} GB a day`,
    ),
    relatedSlugs: ['raid-capacity-calculator', 'backup-time-calculator', 'data-unit-prefix-converter-calculator'],
    checks: [
      { inputs: {}, expect: { years: '20.5', days: '7,500', dwpd: '0.040' } },
      { inputs: { tbw: 70, cap: 250, daily: 400, wa: 4.5 }, expect: { years: '0.1', days: '39', dwpd: '1.600' } },
      { inputs: { tbw: 3600, cap: 8000, daily: 4, wa: 1 }, expect: { years: '2,465.8', days: '900,000', dwpd: '0.001' } },
      { inputs: { tbw: 150, cap: 500, daily: 17, wa: 2.25 }, expect: { years: '10.7', days: '3,922', dwpd: '0.034' } },
    ],
  },

  // ================================================================ networking
  {
    slug: 'ip-address-range-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Networking',
    title: 'IP Address Range Calculator: Network, Broadcast and Host Range',
    h1: 'IP Address Range Calculator',
    metaDescription: 'From an IPv4 address and prefix length, find the network address, broadcast address, first and last usable host and mask.',
    about:
      'Knowing one address in a block is enough to recover the whole block. Provide the four numbers of any IPv4 address plus the CIDR length, such as 27, and the page blanks the host bits to reveal where the block starts, fills them to reveal where it ends and reports the first and last assignable machine in between. Lengths 31 and 32 follow the point-to-point and single-machine conventions. All arithmetic is exact 32-bit integer work, so nothing is rounded, and the same logic suits firewall rules, VLAN plans and exam questions.',
    inputs: [
      whole('a', 'First number of the address', 192, 0, 255),
      whole('b', 'Second number', 168, 0, 255),
      whole('c', 'Third number', 37, 0, 255),
      whole('d', 'Fourth number', 141, 0, 255),
      whole('p', 'Prefix length (/n)', 27, 0, 32),
    ],
    outputs: [
      out('net', 'Network address', true),
      out('bc', 'Broadcast address'),
      out('first', 'First usable host'),
      out('last', 'Last usable host'),
      out('hosts', 'Usable hosts'),
      out('mask', 'Subnet mask'),
    ],
    calculate: (i) => {
      const ip = (((((big(i.a) << 8n) | big(i.b)) << 8n) | big(i.c)) << 8n) | big(i.d);
      const p = big(i.p);
      const mask = (FULL32 << (32n - p)) & FULL32;
      const net = ip & mask;
      const bc = net | (FULL32 ^ mask);
      const first = p <= 30n ? net + 1n : p === 31n ? net : ip;
      const last = p <= 30n ? bc - 1n : p === 31n ? bc : ip;
      const hosts = p <= 30n ? (1n << (32n - p)) - 2n : p === 31n ? 2n : 1n;
      return { net: `${octets(net)}/${p}`, bc: octets(bc), first: octets(first), last: octets(last), hosts: groupBig(hosts), mask: octets(mask) };
    },
    formulaDescription:
      'Treat the address as a 32-bit integer. Network = address AND mask. Broadcast = network OR NOT mask. For prefixes up to 30 the usable hosts run from network + 1 to broadcast − 1 and number 2^(32 − prefix) − 2.',
    workedExample:
      '192.168.37.141 with prefix 27 has mask 255.255.255.224. The last number 141 sits in the block starting at 128, so the network is 192.168.37.128/27, the broadcast 192.168.37.159, the hosts run from .129 to .158 and there are 30 of them.',
    faq: [
      { question: 'What are prefixes 31 and 32?', answer: 'A /31 is a point-to-point link with two usable addresses, and a /32 names a single host.' },
      { question: 'Does it support IPv6?', answer: 'No. IPv6 addresses have 128 bits and no broadcast address, so they need a different page.' },
      { question: 'Is the address checked against private ranges?', answer: 'No. It only does the mask arithmetic, whichever range the address belongs to.' },
    ],
    introOutputs: ['net'],
    scenarios: [
      sc('10.74.201.9 /13', { a: 10, b: 74, c: 201, d: 9, p: 13 }),
      sc('172.19.4.250 /22', { a: 172, b: 19, c: 4, d: 250, p: 22 }),
      sc('203.0.113.77 /29', { a: 203, b: 0, c: 113, d: 77, p: 29 }),
      sc('100.64.8.200 /31', { a: 100, b: 64, c: 8, d: 200, p: 31 }),
      sc('198.51.100.33 /18', { a: 198, b: 51, c: 100, d: 33, p: 18 }),
      sc('8.8.4.4 /0', { a: 8, b: 8, c: 4, d: 4, p: 0 }),
      sc('145.92.3.18 /25', { a: 145, b: 92, c: 3, d: 18, p: 25 }),
    ],
    relatedSlugs: ['ipv4-subnet-size-calculator', 'hosts-to-prefix-length-calculator', 'ipv4-address-integer-calculator'],
    checks: [
      {
        inputs: {},
        expect: { net: '192.168.37.128/27', bc: '192.168.37.159', first: '192.168.37.129', last: '192.168.37.158', hosts: '30', mask: '255.255.255.224' },
      },
      {
        inputs: { a: 10, b: 74, c: 201, d: 9, p: 13 },
        expect: { net: '10.72.0.0/13', bc: '10.79.255.255', first: '10.72.0.1', last: '10.79.255.254', hosts: '524,286', mask: '255.248.0.0' },
      },
      {
        inputs: { a: 203, b: 0, c: 113, d: 77, p: 29 },
        expect: { net: '203.0.113.72/29', bc: '203.0.113.79', first: '203.0.113.73', last: '203.0.113.78', hosts: '6', mask: '255.255.255.248' },
      },
      {
        inputs: { a: 100, b: 64, c: 8, d: 200, p: 31 },
        expect: { net: '100.64.8.200/31', bc: '100.64.8.201', first: '100.64.8.200', last: '100.64.8.201', hosts: '2', mask: '255.255.255.254' },
      },
      {
        inputs: { a: 198, b: 51, c: 100, d: 33, p: 32 },
        expect: { net: '198.51.100.33/32', bc: '198.51.100.33', first: '198.51.100.33', last: '198.51.100.33', hosts: '1', mask: '255.255.255.255' },
      },
      {
        inputs: { a: 8, b: 8, c: 4, d: 4, p: 0 },
        expect: { net: '0.0.0.0/0', bc: '255.255.255.255', first: '0.0.0.1', last: '255.255.255.254', hosts: '4,294,967,294', mask: '0.0.0.0' },
      },
      {
        inputs: { a: 172, b: 19, c: 4, d: 250, p: 22 },
        expect: { net: '172.19.4.0/22', bc: '172.19.7.255', first: '172.19.4.1', last: '172.19.7.254', hosts: '1,022', mask: '255.255.252.0' },
      },
    ],
  },
  {
    slug: 'hosts-to-prefix-length-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Networking',
    title: 'Hosts to Prefix Length Calculator: Smallest IPv4 Subnet for N Devices',
    h1: 'Hosts to Prefix Length Calculator',
    metaDescription: 'Find the smallest IPv4 prefix whose block holds the number of devices you need, with its mask and the spare addresses left.',
    about:
      'Sizing a subnet starts from a headcount of devices, not from a number of bits. Type how many endpoints must be addressed, such as workstations, printers, cameras, access points and virtual machines, and the calculator searches for the tightest CIDR block that still seats every one of them. Two addresses in each block are never handed out, the first and the last, so a block of 512 seats 510 devices. Leave room for growth by adding the machines you expect to deploy over the next few years before you press calculate.',
    inputs: [whole('hosts', 'Hosts needed', 450, 1, 2147483646)],
    outputs: [
      out('prefix', 'Prefix length', true),
      out('mask', 'Subnet mask'),
      out('usable', 'Usable host addresses'),
      out('total', 'Addresses in the block'),
      out('spare', 'Spare addresses'),
    ],
    calculate: (i) => {
      const need = big(i.hosts);
      let p = 30n;
      while (p > 1n && (1n << (32n - p)) - 2n < need) p -= 1n;
      const mask = (FULL32 << (32n - p)) & FULL32;
      const usable = (1n << (32n - p)) - 2n;
      return { prefix: `/${p}`, mask: octets(mask), usable: groupBig(usable), total: groupBig(1n << (32n - p)), spare: groupBig(usable - need) };
    },
    formulaDescription:
      'Usable hosts in a /n block = 2^(32 − n) − 2. The answer is the largest n for which that is at least the hosts needed. Spare = usable − hosts needed.',
    workedExample:
      '450 hosts do not fit in a /24, which has 254 usable addresses, so go one bit shorter. A /23 has 512 addresses and 510 usable, enough, with 60 to spare. Its mask is 255.255.254.0.',
    faq: [
      {
        question: 'Why subtract two?',
        answer: 'The first address names the network and the last is the broadcast address, so neither can be given to a host.',
      },
      { question: 'What about /31 and /32?', answer: 'They are special cases for links and single hosts. This page always returns blocks of /30 or larger.' },
      { question: 'Should I leave room to grow?', answer: 'Yes. Add the devices you expect in the next few years to the number you enter.' },
    ],
    introOutputs: ['prefix'],
    scenarios: [
      sc('2 hosts', { hosts: 2 }),
      sc('61 hosts', { hosts: 61 }),
      sc('1000 hosts', { hosts: 1000 }),
      sc('33000 hosts', { hosts: 33000 }),
      sc('6 hosts', { hosts: 6 }),
      sc('7 million hosts', { hosts: 7000000 }),
      sc('1 device', { hosts: 1 }),
    ],
    relatedSlugs: ['ipv4-subnet-size-calculator', 'ip-address-range-calculator', 'ipv4-address-integer-calculator'],
    checks: [
      { inputs: {}, expect: { prefix: '/23', mask: '255.255.254.0', usable: '510', total: '512', spare: '60' } },
      { inputs: { hosts: 2 }, expect: { prefix: '/30', mask: '255.255.255.252', usable: '2', total: '4', spare: '0' } },
      { inputs: { hosts: 254 }, expect: { prefix: '/24', mask: '255.255.255.0', usable: '254', total: '256', spare: '0' } },
      { inputs: { hosts: 255 }, expect: { prefix: '/23', mask: '255.255.254.0', usable: '510', total: '512', spare: '255' } },
      { inputs: { hosts: 1 }, expect: { prefix: '/30', mask: '255.255.255.252', usable: '2', total: '4', spare: '1' } },
      { inputs: { hosts: 33000 }, expect: { prefix: '/16', mask: '255.255.0.0', usable: '65,534', total: '65,536', spare: '32,534' } },
      { inputs: { hosts: 2147483646 }, expect: { prefix: '/1', mask: '128.0.0.0', usable: '2,147,483,646', total: '2,147,483,648', spare: '0' } },
    ],
  },
  {
    slug: 'ipv4-address-integer-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Networking',
    title: 'IPv4 Address to Integer Converter: Decimal, Hex and Binary',
    h1: 'IPv4 Address to Integer Converter',
    metaDescription: 'Convert a dotted IPv4 address to its 32-bit integer, hexadecimal and binary forms, with the traditional address class.',
    about:
      'Databases, firewalls and log tools often store an IPv4 address as a single 32-bit number. The conversion treats the four numbers as digits in base 256, so the first is multiplied by 16,777,216, the second by 65,536, the third by 256 and the fourth by one. Enter the dotted address and the page returns that integer, the hexadecimal form, the binary form in four groups of eight bits and the old classful category by the first number.',
    inputs: [
      whole('a', 'First number of the address', 203, 0, 255),
      whole('b', 'Second number', 119, 0, 255),
      whole('c', 'Third number', 46, 0, 255),
      whole('d', 'Fourth number', 5, 0, 255),
    ],
    outputs: [out('int', 'Address as an integer', true), out('hex', 'Hexadecimal'), out('bin', 'Binary'), out('cls', 'Traditional class')],
    calculate: (i) => {
      const ip = (((((big(i.a) << 8n) | big(i.b)) << 8n) | big(i.c)) << 8n) | big(i.d);
      const first = big(i.a);
      const cls = first < 128n ? 'A' : first < 192n ? 'B' : first < 224n ? 'C' : first < 240n ? 'D (multicast)' : 'E (reserved)';
      const bin = [24n, 16n, 8n, 0n].map((s) => ((ip >> s) & 255n).toString(2).padStart(8, '0')).join('.');
      return { int: groupBig(ip), hex: `0x${ip.toString(16).toUpperCase().padStart(8, '0')}`, bin, cls };
    },
    formulaDescription:
      'Integer = a × 2^24 + b × 2^16 + c × 2^8 + d. Class by the first number: below 128 is A, 128 to 191 is B, 192 to 223 is C, 224 to 239 is D and 240 and above is E.',
    workedExample:
      '203.119.46.5 is 203 × 16,777,216 + 119 × 65,536 + 46 × 256 + 5 = 3,405,774,848 + 7,798,784 + 11,776 + 5 = 3,413,585,413. The hexadecimal form joins the four bytes CB 77 2E 05, and the first number 203 puts it in the traditional class C.',
    faq: [
      {
        question: 'Is the class still used?',
        answer: 'Not for routing. Classless prefixes replaced it, but the label is still quoted in teaching and old documents.',
      },
      { question: 'Can I go back from the integer?', answer: 'Yes. Divide by 16,777,216 for the first number and repeat with the remainder for the others.' },
      { question: 'Does it cover IPv6?', answer: 'No. An IPv6 address needs 128 bits.' },
    ],
    introOutputs: ['int'],
    scenarios: [
      sc('1.2.3.4', { a: 1, b: 2, c: 3, d: 4 }),
      sc('127.0.0.1', { a: 127, b: 0, c: 0, d: 1 }),
      sc('192.0.2.200', { a: 192, b: 0, c: 2, d: 200 }),
      sc('239.255.255.250', { a: 239, b: 255, c: 255, d: 250 }),
      sc('255.255.255.255', { a: 255, b: 255, c: 255, d: 255 }),
    ],
    relatedSlugs: ['ip-address-range-calculator', 'ipv4-subnet-size-calculator', 'binary-converter'],
    checks: [
      { inputs: {}, expect: { int: '3,413,585,413', hex: '0xCB772E05', bin: '11001011.01110111.00101110.00000101', cls: 'C' } },
      { inputs: { a: 1, b: 2, c: 3, d: 4 }, expect: { int: '16,909,060', hex: '0x01020304', bin: '00000001.00000010.00000011.00000100', cls: 'A' } },
      { inputs: { a: 127, b: 0, c: 0, d: 1 }, expect: { int: '2,130,706,433', hex: '0x7F000001', bin: '01111111.00000000.00000000.00000001', cls: 'A' } },
      {
        inputs: { a: 239, b: 255, c: 255, d: 250 },
        expect: { int: '4,026,531,834', hex: '0xEFFFFFFA', bin: '11101111.11111111.11111111.11111010', cls: 'D (multicast)' },
      },
      {
        inputs: { a: 255, b: 255, c: 255, d: 255 },
        expect: { int: '4,294,967,295', hex: '0xFFFFFFFF', bin: '11111111.11111111.11111111.11111111', cls: 'E (reserved)' },
      },
      { inputs: { a: 0, b: 0, c: 0, d: 0 }, expect: { int: '0', hex: '0x00000000', bin: '00000000.00000000.00000000.00000000', cls: 'A' } },
    ],
  },
  {
    slug: 'bandwidth-delay-product-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Networking',
    title: 'Bandwidth-Delay Product Calculator: Window Size for a Fast Link',
    h1: 'Bandwidth-Delay Product Calculator',
    metaDescription: 'Compute the data in flight on a link from bandwidth and round-trip time, and the throughput cap a given TCP window allows.',
    about:
      'A long, fast connection holds a lot of data in transit before the first acknowledgement returns. Multiply the link rate by the round-trip time and you have the bandwidth-delay product, the window the sender needs to keep the pipe full. Enter the rate in megabits per second, the round-trip time in milliseconds and the receive window your system uses. The page returns the product in bytes and kibibytes, and the best throughput that window can sustain.',
    inputs: [
      num('bw', 'Link bandwidth (Mbps)', 940, 0.001, 1000000),
      num('rtt', 'Round-trip time (ms)', 38.5, 0.01, 100000),
      num('win', 'Receive window (KiB)', 256, 1, 1000000),
    ],
    outputs: [
      out('bdp', 'Bandwidth-delay product (bytes)', true),
      out('kib', 'Window needed (KiB)'),
      out('cap', 'Throughput cap with your window (Mbps)'),
      out('pct', 'Share of the link used'),
    ],
    calculate: (i) => {
      const rtt = toD(i.rtt).div(1000);
      const bdp = toD(i.bw).mul(1000000).mul(rtt).div(8);
      const raw = toD(i.win).mul(1024).mul(8).div(rtt).div(1000000);
      const cap = D.min(raw, toD(i.bw));
      return { bdp: fmtFixed(bdp, 0), kib: fmtFixed(bdp.div(1024), 2), cap: fmtFixed(cap, 2), pct: `${fmtFixed(cap.div(toD(i.bw)).mul(100), 1)}%` };
    },
    formulaDescription:
      'BDP in bytes = bandwidth in bits per second × round-trip time in seconds ÷ 8. Window-limited throughput = window in bits ÷ round-trip time, never above the link rate.',
    workedExample:
      '940 Mbps with a 38.5 ms round trip holds 940,000,000 × 0.0385 ÷ 8 = 4,523,750 bytes, or 4,417.72 KiB. A 256 KiB window can move only 2,097,152 bits per 0.0385 s, which is 54.47 Mbps, or 5.8% of the link.',
    faq: [
      {
        question: 'Does window scaling matter?',
        answer: 'Yes. Without it the TCP window cannot exceed 64 KiB, which limits fast long-distance links to a small fraction of their rate.',
      },
      { question: 'Which round-trip time should I use?', answer: 'Use a ping measurement between the two endpoints, taken at a typical time of day.' },
      {
        question: 'Why can throughput fall short of the cap?',
        answer: 'Packet loss, congestion control and the speed of the endpoints all reduce it. The cap is the best case.',
      },
    ],
    introOutputs: ['kib'],
    scenarios: [
      sc('10 Gbps over 148 ms', { bw: 10000, rtt: 148, win: 4096 }),
      sc('45 Mbps over 612 ms satellite', { bw: 45, rtt: 612, win: 128 }),
      sc('100 Mbps over 7 ms', { bw: 100, rtt: 7, win: 64 }),
      sc('2.5 Gbps over 83 ms', { bw: 2500, rtt: 83, win: 1024 }),
      sc('300 Mbps over 21.5 ms', { bw: 300, rtt: 21.5, win: 512 }),
    ],
    relatedSlugs: ['download-time-calculator', 'packet-overhead-efficiency-calculator', 'light-travel-time-calculator'],
    checks: [
      { inputs: {}, expect: { bdp: '4,523,750', kib: '4,417.72', cap: '54.47', pct: '5.8%' } },
      { inputs: { bw: 10000, rtt: 148, win: 4096 }, expect: { bdp: '185,000,000', kib: '180,664.06', cap: '226.72', pct: '2.3%' } },
      { inputs: { bw: 45, rtt: 612, win: 128 }, expect: { bdp: '3,442,500', kib: '3,361.82', cap: '1.71', pct: '3.8%' } },
      { inputs: { bw: 100, rtt: 7, win: 64 }, expect: { bdp: '87,500', kib: '85.45', cap: '74.90', pct: '74.9%' } },
      { inputs: { bw: 2500, rtt: 83, win: 1024 }, expect: { bdp: '25,937,500', kib: '25,329.59', cap: '101.07', pct: '4.0%' } },
    ],
  },
  {
    slug: 'packet-overhead-efficiency-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Networking',
    title: 'Packet Overhead Calculator: Goodput and Efficiency per Frame',
    h1: 'Packet Overhead Calculator',
    metaDescription: 'Find what share of a link carries payload once headers and inter-frame gaps are counted, with goodput and frames per second.',
    about:
      'Every frame carries more than your data: Ethernet, IP and transport headers, a frame check and a gap before the next frame. Enter the payload bytes in each frame, the total header bytes, the fixed per-frame cost on the wire such as the preamble and inter-frame gap and the link speed. The page returns the efficiency, the goodput that remains for payload and how many frames per second the link can carry. Small packets lose a far larger share than large ones, which is why voice traffic and jumbo frames behave so differently.',
    inputs: [
      whole('pay', 'Payload per frame (bytes)', 1200, 1, 65535),
      whole('hdr', 'Header and trailer bytes per frame', 58, 0, 1000),
      whole('gap', 'Preamble and gap bytes per frame', 20, 0, 1000),
      num('link', 'Link speed (Mbps)', 1000, 0.001, 10000000),
    ],
    outputs: [out('eff', 'Efficiency', true), out('good', 'Goodput (Mbps)'), out('fps', 'Frames per second')],
    calculate: (i) => {
      const wire = toD(i.pay).plus(toD(i.hdr)).plus(toD(i.gap));
      const linkBps = toD(i.link).mul(1000000);
      return {
        eff: `${fmtFixed(toD(i.pay).div(wire).mul(100), 2)}%`,
        good: fmtFixed(toD(i.link).mul(toD(i.pay)).div(wire), 2),
        fps: fmtFixed(linkBps.div(8).div(wire), 0),
      };
    },
    formulaDescription:
      'Bytes on the wire per frame = payload + headers + preamble and gap. Efficiency = payload ÷ wire bytes. Goodput = link speed × efficiency. Frames per second = link bits per second ÷ 8 ÷ wire bytes.',
    workedExample:
      'A 1,200 byte payload with 58 header bytes and 20 gap bytes occupies 1,278 bytes on the wire, an efficiency of 93.90%. On a 1,000 Mbps link that leaves 938.97 Mbps of goodput at 97,809 frames per second.',
    faq: [
      {
        question: 'What belongs in the header figure?',
        answer: 'Add the Ethernet header and checksum, the IP header and the TCP or UDP header for your traffic.',
      },
      { question: 'Why are small packets so costly?', answer: 'The overhead per frame is fixed, so it takes a larger share when the payload is small.' },
      { question: 'Is retransmission included?', answer: 'No. Lost frames reduce real goodput further, and this page assumes none are lost.' },
    ],
    introOutputs: ['eff'],
    scenarios: [
      sc('64 byte payload on 10 Gbps', { pay: 64, hdr: 58, gap: 20, link: 10000 }),
      sc('9000 byte jumbo on 25 Gbps', { pay: 8960, hdr: 58, gap: 20, link: 25000 }),
      sc('160 byte voice on 100 Mbps', { pay: 160, hdr: 54, gap: 20, link: 100 }),
      sc('1460 byte on 1 Gbps', { pay: 1460, hdr: 58, gap: 20, link: 1000 }),
      sc('512 byte on 54 Mbps', { pay: 512, hdr: 90, gap: 34, link: 54 }),
    ],
    relatedSlugs: ['bandwidth-delay-product-calculator', 'download-time-calculator', 'data-unit-prefix-converter-calculator'],
    checks: [
      { inputs: {}, expect: { eff: '93.90%', good: '938.97', fps: '97,809' } },
      { inputs: { pay: 64, hdr: 58, gap: 20, link: 10000 }, expect: { eff: '45.07%', good: '4,507.04', fps: '8,802,817' } },
      { inputs: { pay: 8960, hdr: 58, gap: 20, link: 25000 }, expect: { eff: '99.14%', good: '24,784.24', fps: '345,762' } },
      { inputs: { pay: 1, hdr: 0, gap: 0, link: 1 }, expect: { eff: '100.00%', good: '1.00', fps: '125,000' } },
    ],
  },

  // ================================================================ colour
  {
    slug: 'rgb-colour-converter-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Colour',
    title: 'RGB Colour Converter: Hex, HSL and CMYK Values',
    h1: 'RGB Colour Converter',
    metaDescription: 'Convert red, green and blue values from 0 to 255 to a hex code, HSL and CMYK percentages, and the perceived brightness.',
    about:
      'Screens mix red, green and blue light, designers often work in hex or hue, saturation and lightness, and print files use cyan, magenta, yellow and black. Enter the three channel values from 0 to 255 and the page writes the colour as a hex code, as HSL with the hue in degrees and the others in percent, and as naive CMYK percentages. The CMYK is the plain mathematical conversion, not a colour-managed print profile, so printed results will differ. A weighted brightness figure helps choose light or dark text over the swatch.',
    inputs: [whole('r', 'Red (0 to 255)', 214, 0, 255), whole('g', 'Green (0 to 255)', 92, 0, 255), whole('b', 'Blue (0 to 255)', 141, 0, 255)],
    outputs: [out('hex', 'Hex code', true), out('hsl', 'HSL'), out('cmyk', 'CMYK'), out('bright', 'Perceived brightness (0 to 255)')],
    calculate: (i) => {
      const r = toD(i.r);
      const g = toD(i.g);
      const b = toD(i.b);
      const rf = r.div(255);
      const gf = g.div(255);
      const bf = b.div(255);
      const mx = D.max(rf, gf, bf);
      const mn = D.min(rf, gf, bf);
      const delta = mx.minus(mn);
      const l = mx.plus(mn).div(2);
      const s = delta.isZero() ? ZERO : delta.div(ONE.minus(l.mul(2).minus(1).abs()));
      let h = ZERO;
      if (!delta.isZero()) {
        if (mx.eq(rf)) h = modD(gf.minus(bf).div(delta), 6).mul(60);
        else if (mx.eq(gf)) h = bf.minus(rf).div(delta).plus(2).mul(60);
        else h = rf.minus(gf).div(delta).plus(4).mul(60);
      }
      const k = ONE.minus(mx);
      const cmy = (x: Dec): Dec => (k.eq(1) ? ZERO : ONE.minus(x).minus(k).div(ONE.minus(k)));
      const pc = (x: Dec): string => x.mul(100).toDecimalPlaces(0, D.ROUND_HALF_UP).toFixed(0);
      return {
        hex: `#${[r, g, b]
          .map((x) => hex2(x).padStart(2, '0'))
          .join('')
          .toUpperCase()}`,
        hsl: `hsl(${h.toDecimalPlaces(0, D.ROUND_HALF_UP).toFixed(0)}, ${pc(s)}%, ${pc(l)}%)`,
        cmyk: `cmyk(${pc(cmy(rf))}%, ${pc(cmy(gf))}%, ${pc(cmy(bf))}%, ${pc(k)}%)`,
        bright: fmtFixed(r.mul('0.299').plus(g.mul('0.587')).plus(b.mul('0.114')), 1),
      };
    },
    formulaDescription:
      'With channels scaled to 0 to 1: lightness = (max + min) ÷ 2, saturation = (max − min) ÷ (1 − |2 × lightness − 1|), and hue comes from which channel is largest. Black K = 1 − max, and each of C, M, Y = (1 − channel − K) ÷ (1 − K). Brightness = 0.299 R + 0.587 G + 0.114 B.',
    workedExample:
      'For (214, 92, 141) the hex digits are D6, 5C and 8D, giving #D65C8D. The largest channel is red, so the hue is 336 degrees, saturation 60% and lightness 60%. Black is 1 − 0.839 = 16%, and the CMYK values come to 0%, 57%, 34% and 16%.',
    faq: [
      {
        question: 'Why is the CMYK only approximate?',
        answer: 'Real print conversion depends on inks, paper and a colour profile. This is the textbook formula that ignores all three.',
      },
      { question: 'Are hex digits upper or lower case?', answer: 'Either is accepted by browsers. The page shows upper case.' },
      {
        question: 'What is perceived brightness?',
        answer: 'A weighted sum that reflects how strongly the eye responds to each channel. Green counts most and blue least.',
      },
    ],
    introOutputs: ['hex'],
    scenarios: [
      sc('37, 99, 235', { r: 37, g: 99, b: 235 }),
      sc('255, 183, 3', { r: 255, g: 183, b: 3 }),
      sc('12, 140, 61', { r: 12, g: 140, b: 61 }),
      sc('128, 128, 128', { r: 128, g: 128, b: 128 }),
      sc('0, 0, 0', { r: 0, g: 0, b: 0 }),
      sc('147, 51, 234', { r: 147, g: 51, b: 234 }),
    ],
    relatedSlugs: ['contrast-ratio-calculator', 'binary-converter', 'aspect-ratio-calculator'],
    checks: [
      { inputs: {}, expect: { hex: '#D65C8D', hsl: 'hsl(336, 60%, 60%)', cmyk: 'cmyk(0%, 57%, 34%, 16%)', bright: '134.1' } },
      { inputs: { r: 37, g: 99, b: 235 }, expect: { hex: '#2563EB', hsl: 'hsl(221, 83%, 53%)', cmyk: 'cmyk(84%, 58%, 0%, 8%)', bright: '96.0' } },
      { inputs: { r: 255, g: 183, b: 3 }, expect: { hex: '#FFB703', hsl: 'hsl(43, 100%, 51%)', cmyk: 'cmyk(0%, 28%, 99%, 0%)', bright: '184.0' } },
      { inputs: { r: 128, g: 128, b: 128 }, expect: { hex: '#808080', hsl: 'hsl(0, 0%, 50%)', cmyk: 'cmyk(0%, 0%, 0%, 50%)', bright: '128.0' } },
      { inputs: { r: 0, g: 0, b: 0 }, expect: { hex: '#000000', hsl: 'hsl(0, 0%, 0%)', cmyk: 'cmyk(0%, 0%, 0%, 100%)', bright: '0.0' } },
      { inputs: { r: 12, g: 140, b: 61 }, expect: { hex: '#0C8C3D', hsl: 'hsl(143, 84%, 30%)', cmyk: 'cmyk(91%, 0%, 56%, 45%)', bright: '92.7' } },
      { inputs: { r: 255, g: 255, b: 255 }, expect: { hex: '#FFFFFF', hsl: 'hsl(0, 0%, 100%)', cmyk: 'cmyk(0%, 0%, 0%, 0%)', bright: '255.0' } },
    ],
  },
  {
    slug: 'contrast-ratio-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Colour',
    title: 'Colour Contrast Ratio Calculator for Text and Background (WCAG)',
    h1: 'Colour Contrast Ratio Calculator',
    metaDescription: 'Compute the WCAG contrast ratio between a text colour and a background colour from their RGB values, with AA and AAA results.',
    about:
      'Readable text depends on the difference in brightness between letters and background. Enter the red, green and blue values of both colours and the page converts each channel to linear light, weights them into a relative luminance, then divides the lighter luminance plus 0.05 by the darker plus 0.05. The ratio runs from 1 to 21. Results are tested against the usual thresholds: 4.5 and 3 for level AA body and large text, 7 and 4.5 for AAA. The ratio is truncated, never rounded up.',
    inputs: [
      whole('fr', 'Text red (0 to 255)', 71, 0, 255),
      whole('fg', 'Text green (0 to 255)', 85, 0, 255),
      whole('fb', 'Text blue (0 to 255)', 105, 0, 255),
      whole('br', 'Background red (0 to 255)', 250, 0, 255),
      whole('bg', 'Background green (0 to 255)', 245, 0, 255),
      whole('bb', 'Background blue (0 to 255)', 235, 0, 255),
    ],
    outputs: [
      out('ratio', 'Contrast ratio', true),
      out('aa', 'AA body text (4.5 or more)'),
      out('aal', 'AA large text (3 or more)'),
      out('aaa', 'AAA body text (7 or more)'),
      out('aaal', 'AAA large text (4.5 or more)'),
    ],
    calculate: (i) => {
      const lin = (v: unknown): Dec => {
        const c = toD(v).div(255);
        return c.lte('0.04045') ? c.div('12.92') : c.plus('0.055').div('1.055').pow('2.4');
      };
      const lum = (r: unknown, g: unknown, b: unknown): Dec => lin(r).mul('0.2126').plus(lin(g).mul('0.7152')).plus(lin(b).mul('0.0722'));
      const l1 = lum(i.fr, i.fg, i.fb);
      const l2 = lum(i.br, i.bg, i.bb);
      const ratio = D.max(l1, l2).plus('0.05').div(D.min(l1, l2).plus('0.05'));
      const yes = (t: string): string => (ratio.gte(t) ? 'Pass' : 'Fail');
      return {
        ratio: `${ratio.toDecimalPlaces(2, D.ROUND_DOWN).toFixed(2)}:1`,
        aa: yes('4.5'),
        aal: yes('3'),
        aaa: yes('7'),
        aaal: yes('4.5'),
      };
    },
    formulaDescription:
      'Each channel c = value ÷ 255 becomes c ÷ 12.92 when c ≤ 0.04045, otherwise ((c + 0.055) ÷ 1.055)^2.4. Luminance L = 0.2126 R + 0.7152 G + 0.0722 B. Ratio = (L lighter + 0.05) ÷ (L darker + 0.05).',
    workedExample:
      'Slate text (71, 85, 105) on a warm white (250, 245, 235) has luminances of about 0.0886 and 0.9163, so the ratio is (0.9163 + 0.05) ÷ (0.0886 + 0.05) = 6.97:1, which passes AA for both sizes but misses AAA for body text.',
    faq: [
      { question: 'Which size counts as large text?', answer: 'WCAG treats 18 point and up, or 14 point bold and up, as large.' },
      {
        question: 'Does the order of the colours matter?',
        answer: 'No. The lighter luminance always goes on top, so swapping text and background gives the same ratio.',
      },
      {
        question: 'Why truncate rather than round?',
        answer: 'A ratio of 4.499 does not meet 4.5, so rounding it up to 4.50 would claim a pass it has not earned.',
      },
    ],
    introOutputs: ['ratio'],
    scenarios: [
      sc('white on 119,119,119', { fr: 255, fg: 255, fb: 255, br: 119, bg: 119, bb: 119 }),
      sc('0,82,204 on white', { fr: 0, fg: 82, fb: 204, br: 255, bg: 255, bb: 255 }),
      sc('black on 255,193,7', { fr: 0, fg: 0, fb: 0, br: 255, bg: 193, bb: 7 }),
      sc('158,158,158 on white', { fr: 158, fg: 158, fb: 158, br: 255, bg: 255, bb: 255 }),
      sc('255,235,59 on 33,33,33', { fr: 255, fg: 235, fb: 59, br: 33, bg: 33, bb: 33 }),
    ],
    relatedSlugs: ['rgb-colour-converter-calculator', 'decibel-calculator', 'binary-converter'],
    checks: [
      { inputs: {}, expect: { ratio: '6.97:1', aa: 'Pass', aal: 'Pass', aaa: 'Fail', aaal: 'Pass' } },
      { inputs: { fr: 255, fg: 255, fb: 255, br: 119, bg: 119, bb: 119 }, expect: { ratio: '4.47:1', aa: 'Fail', aal: 'Pass', aaa: 'Fail', aaal: 'Fail' } },
      { inputs: { fr: 0, fg: 0, fb: 0, br: 255, bg: 255, bb: 255 }, expect: { ratio: '21.00:1', aa: 'Pass', aal: 'Pass', aaa: 'Pass', aaal: 'Pass' } },
      { inputs: { fr: 0, fg: 82, fb: 204, br: 255, bg: 255, bb: 255 }, expect: { ratio: '6.82:1', aa: 'Pass', aal: 'Pass', aaa: 'Fail', aaal: 'Pass' } },
      { inputs: { fr: 158, fg: 158, fb: 158, br: 255, bg: 255, bb: 255 }, expect: { ratio: '2.67:1', aa: 'Fail', aal: 'Fail', aaa: 'Fail', aaal: 'Fail' } },
      { inputs: { fr: 255, fg: 235, fb: 59, br: 33, bg: 33, bb: 33 }, expect: { ratio: '13.18:1', aa: 'Pass', aal: 'Pass', aaa: 'Pass', aaal: 'Pass' } },
    ],
  },

  // ================================================================ number systems and codes
  {
    slug: 'base-arithmetic-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number systems',
    title: 'Base Arithmetic Calculator: Add, Subtract, Multiply and Divide in Binary and Hex',
    h1: 'Base Arithmetic Calculator',
    metaDescription: 'Add, subtract, multiply or divide two whole numbers and read the result in decimal, binary, octal and hexadecimal.',
    about:
      'Arithmetic is the same in every base; only the written digits change. Enter two whole numbers in decimal, choose an operation and the page computes the exact result with arbitrary-precision integers, then writes it in decimal, binary, octal and hexadecimal. Division gives the whole-number quotient and a separate remainder. Negative answers from subtraction keep their minus sign, and a product can be enormous without losing a digit. Use it to check homework, hand-worked carries, register arithmetic or a puzzle that asks for an answer in hex, and compare the four spellings of one value.',
    inputs: [
      whole('a', 'First number (decimal)', 2748, 0, 1000000000000),
      whole('b', 'Second number (decimal)', 305, 0, 1000000000000),
      sel('op', 'Operation', 'add', [
        ['add', 'Add'],
        ['sub', 'Subtract'],
        ['mul', 'Multiply'],
        ['div', 'Divide (quotient and remainder)'],
      ]),
    ],
    outputs: [out('dec', 'Result in decimal', true), out('bin', 'Binary'), out('oct', 'Octal'), out('hex', 'Hexadecimal'), out('rem', 'Remainder (decimal)')],
    calculate: (i) => {
      const a = big(i.a);
      const b = big(i.b);
      const keys = ['dec', 'bin', 'oct', 'hex', 'rem'];
      if (i.op === 'div' && b === 0n) return say(keys, 'Cannot divide by zero');
      const r = i.op === 'add' ? a + b : i.op === 'sub' ? a - b : i.op === 'mul' ? a * b : a / b;
      return {
        dec: `${r < 0n ? '-' : ''}${groupBig(r < 0n ? -r : r)}`,
        bin: baseText(r, 2),
        oct: baseText(r, 8),
        hex: baseText(r, 16),
        rem: i.op === 'div' ? groupBig(a % b) : 'None for this operation',
      };
    },
    formulaDescription:
      'The result is computed exactly as an integer, then written in base b by repeated division: divide by b, record the remainder, and repeat with the quotient. Division returns the quotient a ÷ b rounded down and the remainder a mod b.',
    workedExample:
      '2,748 + 305 = 3,053. In binary 3,053 is 101111101101, in octal 5755 and in hexadecimal BED. Check by hand: 11 × 256 + 14 × 16 + 13 = 2,816 + 224 + 13 = 3,053.',
    faq: [
      {
        question: 'Can I type the numbers in binary or hex?',
        answer: 'Not here. Enter decimal values; the binary page converts a number written in another base.',
      },
      {
        question: 'How is division handled?',
        answer: 'It is integer division. The remainder output shows what is left over, so quotient × divisor + remainder returns the first number.',
      },
      {
        question: 'Why no fractions?',
        answer: 'Bases handle fractions with digits after a point, which complicates rounding. This page stays with whole numbers.',
      },
    ],
    introOutputs: ['hex'],
    scenarios: [
      sc('3749 times 6021', { a: 3749, b: 6021, op: 'mul' }),
      sc('90001 minus 130004', { a: 90001, b: 130004, op: 'sub' }),
      sc('7 trillion divided by 4099', { a: 7000000000000, b: 4099, op: 'div' }),
      sc('65535 plus 1', { a: 65535, b: 1, op: 'add' }),
      sc('1023 times 1023', { a: 1023, b: 1023, op: 'mul' }),
      sc('255 plus 255', { a: 255, b: 255, op: 'add' }),
    ],
    relatedSlugs: ['binary-converter', 'bitwise-operations-calculator', 'twos-complement-calculator'],
    checks: [
      { inputs: {}, expect: { dec: '3,053', bin: '101111101101', oct: '5755', hex: 'BED', rem: 'None for this operation' } },
      {
        inputs: { a: 3749, b: 6021, op: 'mul' },
        expect: { dec: '22,572,729', bin: '1010110000110111010111001', oct: '126067271', hex: '1586EB9', rem: 'None for this operation' },
      },
      {
        inputs: { a: 90001, b: 130004, op: 'sub' },
        expect: { dec: '-40,003', bin: '-1001110001000011', oct: '-116103', hex: '-9C43', rem: 'None for this operation' },
      },
      {
        inputs: { a: 7000000000000, b: 4099, op: 'div' },
        expect: { dec: '1,707,733,593', bin: '1100101110010011111001001011001', oct: '14562371131', hex: '65C9F259', rem: '2,293' },
      },
      {
        inputs: { a: 10, b: 0, op: 'div' },
        expect: {
          dec: 'Cannot divide by zero',
          bin: 'Cannot divide by zero',
          oct: 'Cannot divide by zero',
          hex: 'Cannot divide by zero',
          rem: 'Cannot divide by zero',
        },
      },
      { inputs: { a: 0, b: 0, op: 'sub' }, expect: { dec: '0', bin: '0', oct: '0', hex: '0', rem: 'None for this operation' } },
      {
        inputs: { a: 1000000000000, b: 1000000000000, op: 'mul' },
        expect: {
          dec: '1,000,000,000,000,000,000,000,000',
          bin: '11010011110000100001101111001110110011001110110110100001000000000000000000000000',
          oct: '323604157166316664100000000',
          hex: 'D3C21BCECCEDA1000000',
          rem: 'None for this operation',
        },
      },
    ],
  },
  {
    slug: 'bitwise-operations-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number systems',
    title: 'Bitwise Operations Calculator: AND, OR, XOR, NOT and Shifts on 32 Bits',
    h1: 'Bitwise Operations Calculator',
    metaDescription: 'Apply AND, OR, XOR, NOT, left and right shifts to unsigned 32-bit numbers, with results in decimal and hexadecimal and a bit count.',
    about:
      'Bitwise operators act on the individual bits of two numbers instead of their values. This page treats both inputs as unsigned 32-bit integers. It returns AND, OR and XOR of the pair, the first number shifted left and right by the amount you choose, the complement of the first number inside 32 bits and the count of one bits in it. Each answer shows the decimal value with its eight hex digits, which is the form masks and flags are usually written in.',
    inputs: [whole('a', 'First number', 3054, 0, 4294967295), whole('b', 'Second number', 1779, 0, 4294967295), whole('s', 'Shift amount (0 to 31)', 5, 0, 31)],
    outputs: [
      out('and', 'A AND B', true),
      out('or', 'A OR B'),
      out('xor', 'A XOR B'),
      out('shl', 'A shifted left'),
      out('shr', 'A shifted right'),
      out('not', 'NOT A (32 bits)'),
      out('ones', 'One bits in A'),
    ],
    calculate: (i) => {
      const a = big(i.a);
      const b = big(i.b);
      const s = big(i.s);
      const show = (v: bigint): string => `${groupBig(v)} (0x${v.toString(16).toUpperCase().padStart(8, '0')})`;
      return {
        and: show(a & b),
        or: show(a | b),
        xor: show(a ^ b),
        shl: show((a << s) & FULL32),
        shr: show(a >> s),
        not: show(FULL32 ^ a),
        ones: String(a.toString(2).replace(/0/g, '').length),
      };
    },
    formulaDescription:
      'AND keeps a bit when both inputs have it, OR when either has it and XOR when exactly one does. A left shift by s multiplies by 2^s and drops bits beyond the 32nd; a right shift divides by 2^s, rounding down. NOT A = 2^32 − 1 − A.',
    workedExample:
      '3,054 is 101111101110 and 1,779 is 11011110011 in binary. Their AND is 738 and their OR is 4,095. Shifting 3,054 left by 5 gives 97,728, and shifting it right by 5 gives 95.',
    faq: [
      {
        question: 'What happens to bits shifted out?',
        answer: 'They are discarded. Left shifts drop bits above position 32 and right shifts drop the lowest bits.',
      },
      {
        question: 'How is this different from signed 32-bit arithmetic?',
        answer: 'Here every value is unsigned, so there is no sign bit. The two views share the same bit pattern.',
      },
      { question: 'What are the hex digits for?', answer: 'Masks and flags are normally written in hexadecimal because each digit maps to exactly four bits.' },
    ],
    introOutputs: ['xor'],
    scenarios: [
      sc('4000000000, 2863311530, shift 17', { a: 4000000000, b: 2863311530, s: 17 }),
      sc('255, 4080, shift 3', { a: 255, b: 4080, s: 3 }),
      sc('1, 4294967295, shift 31', { a: 1, b: 4294967295, s: 31 }),
      sc('48879, 57005, shift 9', { a: 48879, b: 57005, s: 9 }),
      sc('0, 1234567, shift 0', { a: 0, b: 1234567, s: 0 }),
    ],
    relatedSlugs: ['base-arithmetic-calculator', 'twos-complement-calculator', 'gray-code-calculator'],
    checks: [
      {
        inputs: {},
        expect: {
          and: '738 (0x000002E2)',
          or: '4,095 (0x00000FFF)',
          xor: '3,357 (0x00000D1D)',
          shl: '97,728 (0x00017DC0)',
          shr: '95 (0x0000005F)',
          not: '4,294,964,241 (0xFFFFF411)',
          ones: '9',
        },
      },
      {
        inputs: { a: 4000000000, b: 2863311530, s: 17 },
        expect: {
          and: '2,854,889,472 (0xAA2A2800)',
          or: '4,008,422,058 (0xEEEBAAAA)',
          xor: '1,153,532,586 (0x44C182AA)',
          shl: '1,342,177,280 (0x50000000)',
          shr: '30,517 (0x00007735)',
          not: '294,967,295 (0x1194D7FF)',
          ones: '13',
        },
      },
      {
        inputs: { a: 1, b: 4294967295, s: 31 },
        expect: {
          and: '1 (0x00000001)',
          or: '4,294,967,295 (0xFFFFFFFF)',
          xor: '4,294,967,294 (0xFFFFFFFE)',
          shl: '2,147,483,648 (0x80000000)',
          shr: '0 (0x00000000)',
          not: '4,294,967,294 (0xFFFFFFFE)',
          ones: '1',
        },
      },
      {
        inputs: { a: 0, b: 1234567, s: 0 },
        expect: {
          and: '0 (0x00000000)',
          or: '1,234,567 (0x0012D687)',
          xor: '1,234,567 (0x0012D687)',
          shl: '0 (0x00000000)',
          shr: '0 (0x00000000)',
          not: '4,294,967,295 (0xFFFFFFFF)',
          ones: '0',
        },
      },
      {
        inputs: { a: 4294967295, b: 0, s: 1 },
        expect: {
          and: '0 (0x00000000)',
          or: '4,294,967,295 (0xFFFFFFFF)',
          xor: '4,294,967,295 (0xFFFFFFFF)',
          shl: '4,294,967,294 (0xFFFFFFFE)',
          shr: '2,147,483,647 (0x7FFFFFFF)',
          not: '0 (0x00000000)',
          ones: '32',
        },
      },
    ],
  },
  {
    slug: 'twos-complement-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number systems',
    title: "Two's Complement Calculator: Signed Integer to Binary and Hex",
    h1: "Two's Complement Calculator",
    metaDescription: "Write a signed integer in two's complement for 8, 16 or 32 bits, with the binary pattern, hexadecimal and the range that width allows.",
    about:
      "Computers store negative integers in two's complement: a negative number is written as the pattern of 2^n minus its size. Enter a signed whole number and choose a width. The page gives the bit pattern in groups of four, the hexadecimal digits, the same pattern read as an unsigned number and the range the width can hold. If the value does not fit, you are told which range applies. The leading bit is the sign: one means negative. It suits embedded firmware, assembly exercises and protocol field decoding.",
    inputs: [
      whole('v', 'Signed integer', -1234, -2147483648, 2147483647),
      sel('w', 'Width', '16', [
        ['8', '8 bits'],
        ['16', '16 bits'],
        ['32', '32 bits'],
      ]),
    ],
    outputs: [out('bin', 'Binary pattern', true), out('hex', 'Hexadecimal'), out('uns', 'Same bits read as unsigned'), out('range', 'Range for this width')],
    calculate: (i) => {
      const v = big(i.v);
      const w = big(i.w);
      const lo = -(1n << (w - 1n));
      const hi = (1n << (w - 1n)) - 1n;
      const range = `-${groupBig(-lo)} to ${groupBig(hi)}`;
      if (v < lo || v > hi) return { bin: `Does not fit in ${w} bits`, hex: `Does not fit in ${w} bits`, uns: `Does not fit in ${w} bits`, range };
      const pattern = v < 0n ? v + (1n << w) : v;
      const bin = pattern
        .toString(2)
        .padStart(Number(w), '0')
        .replace(/(.{4})(?=.)/g, '$1 ');
      return {
        bin,
        hex: `0x${pattern
          .toString(16)
          .toUpperCase()
          .padStart(Number(w) / 4, '0')}`,
        uns: groupBig(pattern),
        range,
      };
    },
    formulaDescription:
      'For width n, the allowed range is −2^(n−1) to 2^(n−1) − 1. A negative value v is stored as the unsigned pattern v + 2^n; a non-negative value is stored as itself.',
    workedExample:
      'For −1,234 in 16 bits the pattern is 65,536 − 1,234 = 64,302. In binary that is 1111 1011 0010 1110 and in hex 0xFB2E. The range for 16 bits is −32,768 to 32,767.',
    faq: [
      { question: 'Why is the range lopsided?', answer: 'Zero takes one of the non-negative patterns, so there is one more negative value than positive.' },
      { question: 'How can I negate a pattern by hand?', answer: 'Flip every bit and add one. That reproduces the 2^n minus the size rule.' },
      {
        question: 'Which width should I pick?',
        answer: 'Use the width of the type you are modelling: 8 bits for a byte, 16 for a short and 32 for a standard integer.',
      },
    ],
    introOutputs: ['hex'],
    scenarios: [
      sc('-77 in 8 bits', { v: -77, w: '8' }),
      sc('40000 in 16 bits', { v: 40000, w: '16' }),
      sc('-2147483648 in 32 bits', { v: -2147483648, w: '32' }),
      sc('-1 in 16 bits', { v: -1, w: '16' }),
      sc('2000000 in 32 bits', { v: 2000000, w: '32' }),
      sc('127 in 8 bits', { v: 127, w: '8' }),
    ],
    relatedSlugs: ['binary-converter', 'bitwise-operations-calculator', 'base-arithmetic-calculator'],
    checks: [
      { inputs: {}, expect: { bin: '1111 1011 0010 1110', hex: '0xFB2E', uns: '64,302', range: '-32,768 to 32,767' } },
      { inputs: { v: -77, w: '8' }, expect: { bin: '1011 0011', hex: '0xB3', uns: '179', range: '-128 to 127' } },
      {
        inputs: { v: 40000, w: '16' },
        expect: { bin: 'Does not fit in 16 bits', hex: 'Does not fit in 16 bits', uns: 'Does not fit in 16 bits', range: '-32,768 to 32,767' },
      },
      {
        inputs: { v: -2147483648, w: '32' },
        expect: { bin: '1000 0000 0000 0000 0000 0000 0000 0000', hex: '0x80000000', uns: '2,147,483,648', range: '-2,147,483,648 to 2,147,483,647' },
      },
      { inputs: { v: 127, w: '8' }, expect: { bin: '0111 1111', hex: '0x7F', uns: '127', range: '-128 to 127' } },
      {
        inputs: { v: 128, w: '8' },
        expect: { bin: 'Does not fit in 8 bits', hex: 'Does not fit in 8 bits', uns: 'Does not fit in 8 bits', range: '-128 to 127' },
      },
      {
        inputs: { v: -129, w: '8' },
        expect: { bin: 'Does not fit in 8 bits', hex: 'Does not fit in 8 bits', uns: 'Does not fit in 8 bits', range: '-128 to 127' },
      },
    ],
  },
  {
    slug: 'unicode-code-point-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number systems',
    title: 'Unicode Code Point Calculator: UTF-8 and UTF-16 Bytes',
    h1: 'Unicode Code Point Calculator',
    metaDescription: 'Enter a Unicode code point number to see its U+ notation, UTF-8 bytes, UTF-16 code units and the plane it belongs to.',
    about:
      'Every character in Unicode has a number called its code point, and text files store that number in different encodings. UTF-8 uses one to four bytes depending on the size of the number; UTF-16 uses one 16-bit unit or a pair called a surrogate pair. Enter the code point as a decimal number from 0 to 1,114,111 and the page returns the U+ form, the UTF-8 bytes in hex, the UTF-16 units and the plane. The surrogate block cannot hold a character.',
    inputs: [whole('cp', 'Code point (decimal)', 8364, 0, 1114111)],
    outputs: [out('u', 'U+ notation', true), out('utf8', 'UTF-8 bytes'), out('utf16', 'UTF-16 units'), out('plane', 'Plane')],
    calculate: (i) => {
      const v = big(i.cp);
      const keys = ['u', 'utf8', 'utf16', 'plane'];
      if (v >= 0xd800n && v <= 0xdfffn) return say(keys, 'Reserved for UTF-16 surrogates (55,296 to 57,343): not a character');
      const h = (n: bigint, width = 2): string => n.toString(16).toUpperCase().padStart(width, '0');
      let bytes: bigint[];
      if (v < 0x80n) bytes = [v];
      else if (v < 0x800n) bytes = [0xc0n | (v >> 6n), 0x80n | (v & 0x3fn)];
      else if (v < 0x10000n) bytes = [0xe0n | (v >> 12n), 0x80n | ((v >> 6n) & 0x3fn), 0x80n | (v & 0x3fn)];
      else bytes = [0xf0n | (v >> 18n), 0x80n | ((v >> 12n) & 0x3fn), 0x80n | ((v >> 6n) & 0x3fn), 0x80n | (v & 0x3fn)];
      const units = v < 0x10000n ? [v] : [0xd800n + ((v - 0x10000n) >> 10n), 0xdc00n + ((v - 0x10000n) & 0x3ffn)];
      const plane = v >> 16n;
      const names: Record<string, string> = {
        '0': 'Plane 0 (Basic Multilingual)',
        '1': 'Plane 1 (Supplementary Multilingual)',
        '2': 'Plane 2 (Supplementary Ideographic)',
        '3': 'Plane 3 (Tertiary Ideographic)',
        '14': 'Plane 14 (Supplementary Special-purpose)',
        '15': 'Plane 15 (Private Use)',
        '16': 'Plane 16 (Private Use)',
      };
      return {
        u: `U+${h(v, 4)}`,
        utf8: `${bytes.map((x) => h(x)).join(' ')} (${bytes.length} ${bytes.length === 1 ? 'byte' : 'bytes'})`,
        utf16: `${units.map((x) => h(x, 4)).join(' ')} (${units.length} ${units.length === 1 ? 'unit' : 'units'})`,
        plane: names[plane.toString()] ?? `Plane ${plane} (unassigned)`,
      };
    },
    formulaDescription:
      'UTF-8 packs the number into 1 byte below 128, 2 bytes below 2,048, 3 bytes below 65,536 and 4 bytes above, with marker bits 110, 1110 and 11110 in the first byte and 10 in the rest. UTF-16 stores values from 65,536 up as two units: 0xD800 + (v − 65,536) ÷ 1,024 and 0xDC00 + (v − 65,536) mod 1,024.',
    workedExample: 'The euro sign is code point 8,364, which is U+20AC. It needs three UTF-8 bytes, E2 82 AC, and one UTF-16 unit, 20AC, in Plane 0.',
    faq: [
      {
        question: 'Why are some numbers refused?',
        answer: 'The range 55,296 to 57,343 is reserved for surrogates, the halves of UTF-16 pairs, and no character lives there.',
      },
      {
        question: 'Is a code point the same as a character?',
        answer: 'Not always. An accented letter can be one code point or a base letter plus a combining mark.',
      },
      {
        question: 'Why do emoji take four UTF-8 bytes?',
        answer: 'Most sit above 65,535, in the supplementary planes, where UTF-8 needs four bytes and UTF-16 a surrogate pair.',
      },
    ],
    introOutputs: ['utf8'],
    scenarios: [
      sc('code point 65', { cp: 65 }),
      sc('code point 233', { cp: 233 }),
      sc('code point 38738', { cp: 38738 }),
      sc('code point 128512', { cp: 128512 }),
      sc('code point 917760', { cp: 917760 }),
      sc('code point 1114111', { cp: 1114111 }),
    ],
    relatedSlugs: ['binary-converter', 'twos-complement-calculator', 'base-arithmetic-calculator'],
    checks: [
      { inputs: {}, expect: { u: 'U+20AC', utf8: 'E2 82 AC (3 bytes)', utf16: '20AC (1 unit)', plane: 'Plane 0 (Basic Multilingual)' } },
      { inputs: { cp: 65 }, expect: { u: 'U+0041', utf8: '41 (1 byte)', utf16: '0041 (1 unit)', plane: 'Plane 0 (Basic Multilingual)' } },
      { inputs: { cp: 233 }, expect: { u: 'U+00E9', utf8: 'C3 A9 (2 bytes)', utf16: '00E9 (1 unit)', plane: 'Plane 0 (Basic Multilingual)' } },
      { inputs: { cp: 38738 }, expect: { u: 'U+9752', utf8: 'E9 9D 92 (3 bytes)', utf16: '9752 (1 unit)', plane: 'Plane 0 (Basic Multilingual)' } },
      {
        inputs: { cp: 128512 },
        expect: { u: 'U+1F600', utf8: 'F0 9F 98 80 (4 bytes)', utf16: 'D83D DE00 (2 units)', plane: 'Plane 1 (Supplementary Multilingual)' },
      },
      {
        inputs: { cp: 55296 },
        expect: {
          u: 'Reserved for UTF-16 surrogates (55,296 to 57,343): not a character',
          utf8: 'Reserved for UTF-16 surrogates (55,296 to 57,343): not a character',
          utf16: 'Reserved for UTF-16 surrogates (55,296 to 57,343): not a character',
          plane: 'Reserved for UTF-16 surrogates (55,296 to 57,343): not a character',
        },
      },
      { inputs: { cp: 1114111 }, expect: { u: 'U+10FFFF', utf8: 'F4 8F BF BF (4 bytes)', utf16: 'DBFF DFFF (2 units)', plane: 'Plane 16 (Private Use)' } },
      { inputs: { cp: 0 }, expect: { u: 'U+0000', utf8: '00 (1 byte)', utf16: '0000 (1 unit)', plane: 'Plane 0 (Basic Multilingual)' } },
      {
        inputs: { cp: 917760 },
        expect: { u: 'U+E0100', utf8: 'F3 A0 84 80 (4 bytes)', utf16: 'DB40 DD00 (2 units)', plane: 'Plane 14 (Supplementary Special-purpose)' },
      },
    ],
  },
  {
    slug: 'gray-code-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number systems',
    title: 'Gray Code Calculator: Binary to Gray and Back',
    h1: 'Gray Code Calculator',
    metaDescription: 'Convert a whole number to its reflected binary Gray code, or decode a Gray code value back to the ordinary number.',
    about:
      'In a Gray code neighbouring numbers differ in exactly one bit, which is why rotary encoders and some error-limiting circuits use it. To encode, take the number and XOR it with itself shifted right by one place. To decode, XOR the code with each successive right shift of itself. Choose a direction, enter a whole number in decimal, and the page gives the converted value with both bit patterns padded to a common width so they line up. Karnaugh map labels and shaft position sensors follow the same ordering, and every step changes one bit only.',
    inputs: [
      whole('n', 'Number (decimal)', 1000, 0, 4294967295),
      sel('mode', 'Direction', 'to', [
        ['to', 'Binary to Gray'],
        ['from', 'Gray to binary'],
      ]),
    ],
    outputs: [out('res', 'Converted value (decimal)', true), out('inb', 'Input bits'), out('outb', 'Result bits')],
    calculate: (i) => {
      const n = big(i.n);
      let r: bigint;
      if (i.mode === 'to') r = n ^ (n >> 1n);
      else {
        r = n;
        for (let s = n >> 1n; s > 0n; s >>= 1n) r ^= s;
      }
      const width = Math.max(n.toString(2).length, r.toString(2).length);
      return { res: groupBig(r), inb: n.toString(2).padStart(width, '0'), outb: r.toString(2).padStart(width, '0') };
    },
    formulaDescription:
      'Encoding: gray = n XOR (n shifted right by 1). Decoding: n = gray XOR (gray >> 1) XOR (gray >> 2) XOR ... until the shifted term is zero.',
    workedExample: '1,000 is 1111101000 in binary. Shifting right gives 0111110100, and the XOR is 1000011100, which is 540. Decoding 540 returns 1,000.',
    faq: [
      { question: 'Why use Gray code?', answer: 'Only one bit changes between adjacent values, so a reading taken mid-change is wrong by at most one step.' },
      { question: 'Is it unique?', answer: 'This page uses the reflected binary Gray code, the standard one. Other Gray sequences exist.' },
      { question: 'Does the input need to be binary?', answer: 'No. Type an ordinary decimal number and the bit patterns are shown beside the answer.' },
    ],
    introOutputs: ['res'],
    scenarios: [
      sc('encode 77', { n: 77, mode: 'to' }),
      sc('decode 2915', { n: 2915, mode: 'from' }),
      sc('encode 4294967295', { n: 4294967295, mode: 'to' }),
      sc('encode 8', { n: 8, mode: 'to' }),
      sc('decode 31', { n: 31, mode: 'from' }),
      sc('encode 1024', { n: 1024, mode: 'to' }),
    ],
    relatedSlugs: ['binary-converter', 'bitwise-operations-calculator', 'hamming-code-parity-bits-calculator'],
    checks: [
      { inputs: {}, expect: { res: '540', inb: '1111101000', outb: '1000011100' } },
      { inputs: { n: 77 }, expect: { res: '107', inb: '1001101', outb: '1101011' } },
      { inputs: { n: 2915, mode: 'from' }, expect: { res: '3,517', inb: '101101100011', outb: '110110111101' } },
      { inputs: { n: 4294967295 }, expect: { res: '2,147,483,648', inb: '11111111111111111111111111111111', outb: '10000000000000000000000000000000' } },
      { inputs: { n: 0 }, expect: { res: '0', inb: '0', outb: '0' } },
      { inputs: { n: 540, mode: 'from' }, expect: { res: '1,000', inb: '1000011100', outb: '1111101000' } },
      { inputs: { n: 31, mode: 'from' }, expect: { res: '21', inb: '11111', outb: '10101' } },
    ],
  },
  {
    slug: 'luhn-check-digit-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number systems',
    title: 'Luhn Check Digit Calculator: Compute and Validate',
    h1: 'Luhn Check Digit Calculator',
    metaDescription: 'Compute the Luhn check digit for a number, the full number with the digit appended, and whether a number passes the Luhn test.',
    about:
      'The Luhn algorithm is a checksum used on identifiers such as device serials and many card and account numbers to catch typing slips. Starting from the right of the payload, double every second digit (beginning with the rightmost), subtract 9 from any result above 9, add everything up and pick the digit that rounds the total up to a multiple of ten. Enter a payload and the digits to pad it to. The page returns the check digit, the full number and whether the payload itself passes as a complete number.',
    inputs: [
      whole('payload', 'Number without its check digit', 7992739871, 0, 999999999999999),
      whole('width', 'Digits (leading zeros added up to this length)', 10, 1, 15),
    ],
    outputs: [out('check', 'Check digit', true), out('full', 'Number with the check digit'), out('valid', 'Does the number you typed pass the Luhn test?')],
    calculate: (i) => {
      const text = big(i.payload)
        .toString()
        .padStart(Number(big(i.width)), '0');
      const digits = text.split('').map(Number);
      const total = (skip: number): number =>
        digits
          .slice()
          .reverse()
          .reduce((sum, d, k) => {
            const doubled = k % 2 === skip ? d * 2 : d;
            return sum + (doubled > 9 ? doubled - 9 : doubled);
          }, 0);
      const check = (10 - (total(0) % 10)) % 10;
      return { check: String(check), full: `${text}${check}`, valid: total(1) % 10 === 0 ? 'Yes' : 'No' };
    },
    formulaDescription:
      'Working from the right of the payload, double the 1st, 3rd, 5th... digits, subtract 9 from any product above 9 and add all digits to a sum S. Check digit = (10 − S mod 10) mod 10. To validate a complete number, double every second digit starting from the second from the right; a total divisible by 10 passes.',
    workedExample:
      'The payload 7992739871, read from the right, has digits 1, 7, 8, 9, 3, 7, 2, 9, 9, 7. Doubling the 1st, 3rd, 5th, 7th and 9th (1, 8, 3, 2, 9) gives 2, 7, 6, 4, 9 after subtracting 9 where needed, a sum of 28. The other digits add to 39. The total 67 needs 3 to reach 70, so the check digit is 3 and the full number is 79927398713.',
    faq: [
      { question: 'What does Luhn catch?', answer: 'Any single wrong digit and most swaps of two neighbouring digits. It does not catch every error.' },
      { question: 'Is it a security measure?', answer: 'No. It only detects accidental mistakes, and anyone can compute the digit.' },
      { question: 'Why are leading zeros an input?', answer: 'The number box drops them, so the width restores a payload that starts with zero.' },
    ],
    introOutputs: ['full'],
    scenarios: [
      sc('12-digit payload 492187365401', { payload: 492187365401, width: 12 }),
      sc('payload 8 in 6 digits', { payload: 8, width: 6 }),
      sc('15-digit 541234567890123', { payload: 541234567890123, width: 15 }),
      sc('payload 4000 in 9 digits', { payload: 4000, width: 9 }),
      sc('payload 73829105 in 8 digits', { payload: 73829105, width: 8 }),
    ],
    relatedSlugs: ['hamming-code-parity-bits-calculator', 'base-arithmetic-calculator', 'binary-converter'],
    checks: [
      { inputs: {}, expect: { check: '3', full: '79927398713', valid: 'No' } },
      { inputs: { payload: 492187365401, width: 12 }, expect: { check: '9', full: '4921873654019', valid: 'No' } },
      { inputs: { payload: 8, width: 6 }, expect: { check: '3', full: '0000083', valid: 'No' } },
      { inputs: { payload: 541234567890123, width: 15 }, expect: { check: '2', full: '5412345678901232', valid: 'No' } },
      { inputs: { payload: 79927398713, width: 11 }, expect: { check: '8', full: '799273987138', valid: 'Yes' } },
      { inputs: { payload: 0, width: 1 }, expect: { check: '0', full: '00', valid: 'Yes' } },
    ],
  },
  {
    slug: 'hamming-code-parity-bits-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number systems',
    title: 'Hamming Code Calculator: Parity Bits for a Data Word',
    h1: 'Hamming Code Parity Bits Calculator',
    metaDescription: 'Find how many parity bits a Hamming code needs for a data word, the total code length, the code rate and the extended SECDED length.',
    about:
      'A Hamming code protects a block of data bits with extra parity bits placed at the power-of-two positions, so that a single flipped bit can be located and corrected. The number of parity bits r must satisfy 2^r ≥ m + r + 1 for m data bits. Enter the data word length and the page finds the smallest r, the total length, the share of the code that is data and the length with one extra overall parity bit, which also detects double errors. Memory modules with error correction rely on exactly this trade.',
    inputs: [whole('m', 'Data bits', 64, 1, 1000000000)],
    outputs: [
      out('r', 'Parity bits', true),
      out('n', 'Code length (bits)'),
      out('rate', 'Code rate (data share)'),
      out('sec', 'Extended code length (SECDED)'),
    ],
    calculate: (i) => {
      const m = big(i.m);
      let r = 1n;
      while (1n << r < m + r + 1n) r += 1n;
      const n = m + r;
      return {
        r: String(r),
        n: groupBig(n),
        rate: `${fmtFixed(D(m.toString()).div(D(n.toString())).mul(100), 2)}%`,
        sec: groupBig(n + 1n),
      };
    },
    formulaDescription: 'Smallest r with 2^r ≥ m + r + 1. Code length n = m + r. Rate = m ÷ n. Extended code length = n + 1.',
    workedExample:
      'For 64 data bits, r = 6 gives 2^6 = 64, which is less than 64 + 6 + 1 = 71, so it fails. r = 7 gives 128, which is at least 72. So 7 parity bits make a 71-bit code with a rate of 90.14%, and a SECDED code is 72 bits.',
    faq: [
      {
        question: 'What does SECDED mean?',
        answer: 'Single error correction and double error detection. The extra overall parity bit lets a decoder tell the two cases apart.',
      },
      {
        question: 'Why does the rate improve with longer words?',
        answer: 'Parity bits grow with the logarithm of the length, so a longer word spends a smaller share on them.',
      },
      { question: 'Does it build the code word?', answer: 'No. It only counts the bits; placing the parity bits is a separate step.' },
    ],
    introOutputs: ['n'],
    scenarios: [
      sc('4 data bits', { m: 4 }),
      sc('11 data bits', { m: 11 }),
      sc('26 data bits', { m: 26 }),
      sc('512 data bits', { m: 512 }),
      sc('100000 data bits', { m: 100000 }),
    ],
    relatedSlugs: ['gray-code-calculator', 'luhn-check-digit-calculator', 'binary-converter'],
    checks: [
      { inputs: {}, expect: { r: '7', n: '71', rate: '90.14%', sec: '72' } },
      { inputs: { m: 1 }, expect: { r: '2', n: '3', rate: '33.33%', sec: '4' } },
      { inputs: { m: 4 }, expect: { r: '3', n: '7', rate: '57.14%', sec: '8' } },
      { inputs: { m: 11 }, expect: { r: '4', n: '15', rate: '73.33%', sec: '16' } },
      { inputs: { m: 26 }, expect: { r: '5', n: '31', rate: '83.87%', sec: '32' } },
      { inputs: { m: 512 }, expect: { r: '10', n: '522', rate: '98.08%', sec: '523' } },
      { inputs: { m: 100000 }, expect: { r: '17', n: '100,017', rate: '99.98%', sec: '100,018' } },
    ],
  },

  // ================================================================ display and photography
  {
    slug: 'megapixels-to-resolution-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Photo and display',
    title: 'Megapixels to Resolution Calculator: Width and Height in Pixels',
    h1: 'Megapixels to Resolution Calculator',
    metaDescription: 'Turn a sensor or image megapixel count and an aspect ratio into pixel width and height, with the exact megapixels of that frame.',
    about:
      'A camera quoted at 24.2 megapixels does not say how many pixels run across it. The answer depends on the shape. Enter the megapixels and the aspect ratio as two whole numbers, such as 3 and 2 or 16 and 9. The page solves for width and height so that width × height matches the total and width ÷ height matches the ratio, rounds both to whole pixels and reports the true megapixel count of that rounded frame, which is within a hair of the quoted one.',
    inputs: [
      num('mp', 'Megapixels', 24.2, 0.01, 10000),
      whole('aw', 'Aspect ratio: width part', 3, 1, 100),
      whole('ah', 'Aspect ratio: height part', 2, 1, 100),
    ],
    outputs: [out('size', 'Resolution (width × height)', true), out('actual', 'Megapixels of that frame'), out('total', 'Total pixels')],
    calculate: (i) => {
      const px = toD(i.mp).mul(1000000);
      const w = px.mul(toD(i.aw)).div(toD(i.ah)).sqrt().toDecimalPlaces(0, D.ROUND_HALF_UP);
      const h = px.mul(toD(i.ah)).div(toD(i.aw)).sqrt().toDecimalPlaces(0, D.ROUND_HALF_UP);
      return { size: `${fmtFixed(w, 0)} × ${fmtFixed(h, 0)}`, actual: fmtFixed(w.mul(h).div(1000000), 3), total: fmtFixed(w.mul(h), 0) };
    },
    formulaDescription:
      'Pixels = megapixels × 1,000,000. Width = √(pixels × a ÷ b) and height = √(pixels × b ÷ a) for the aspect ratio a:b, each rounded to a whole pixel.',
    workedExample:
      '24.2 MP is 24,200,000 pixels. At 3:2, width = √(24,200,000 × 1.5) = 6,025 and height = √(24,200,000 ÷ 1.5) = 4,017 pixels after rounding. That frame is 24.202 MP, 24,202,425 pixels.',
    faq: [
      {
        question: 'Why is it not exactly the quoted number?',
        answer: 'Width and height must be whole pixels, so the product lands very slightly above or below the figure.',
      },
      {
        question: 'Do sensors have extra pixels?',
        answer: 'Yes. Makers quote effective pixels, while the raw sensor has a border used for calibration, so the numbers can differ.',
      },
      { question: 'Which ratio should I use for video?', answer: 'Use 16 and 9 for standard widescreen and 4 and 3 for older formats.' },
    ],
    introOutputs: ['size'],
    scenarios: [
      sc('12 MP at 4:3', { mp: 12, aw: 4, ah: 3 }),
      sc('45.7 MP at 3:2', { mp: 45.7, aw: 3, ah: 2 }),
      sc('8.3 MP at 16:9', { mp: 8.3, aw: 16, ah: 9 }),
      sc('102 MP at 4:3', { mp: 102, aw: 4, ah: 3 }),
      sc('2.07 MP at 16:9', { mp: 2.07, aw: 16, ah: 9 }),
    ],
    relatedSlugs: ['aspect-ratio-calculator', 'pixel-density-calculator', 'raw-image-size-calculator'],
    checks: [
      { inputs: {}, expect: { size: '6,025 × 4,017', actual: '24.202', total: '24,202,425' } },
      { inputs: { mp: 12, aw: 4, ah: 3 }, expect: { size: '4,000 × 3,000', actual: '12.000', total: '12,000,000' } },
      { inputs: { mp: 45.7 }, expect: { size: '8,279 × 5,520', actual: '45.700', total: '45,700,080' } },
      { inputs: { mp: 8.3, aw: 16, ah: 9 }, expect: { size: '3,841 × 2,161', actual: '8.300', total: '8,300,401' } },
      { inputs: { mp: 102, aw: 4, ah: 3 }, expect: { size: '11,662 × 8,746', actual: '101.996', total: '101,995,852' } },
    ],
  },
  {
    slug: 'print-size-from-pixels-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Photo and display',
    title: 'Print Size from Pixels Calculator: Inches and Centimetres at a Given DPI',
    h1: 'Print Size from Pixels Calculator',
    metaDescription: 'Find how large an image prints from its pixel dimensions and dots per inch, in inches and centimetres, with sizes at 150 and 300 dpi.',
    about:
      'The size of a print is the pixel dimension divided by the print resolution. Enter the width and height of the image in pixels and the dpi you want to print at. The page returns the print size in inches and centimetres, and also the largest print that stays at 300 dpi, a common target for close viewing, and at 150 dpi, which is used for large pieces seen from further away. Enlarging beyond the pixels you have spreads them thinner.',
    inputs: [
      whole('w', 'Width (pixels)', 6240, 1, 1000000),
      whole('h', 'Height (pixels)', 4160, 1, 1000000),
      num('dpi', 'Print resolution (dpi)', 240, 1, 10000),
    ],
    outputs: [
      out('inch', 'Print size in inches', true),
      out('cm', 'Print size in centimetres'),
      out('hi', 'Largest print at 300 dpi (inches)'),
      out('lo', 'Largest print at 150 dpi (inches)'),
    ],
    calculate: (i) => {
      const w = toD(i.w);
      const h = toD(i.h);
      const dpi = toD(i.dpi);
      const two = (a: Dec, b: Dec, k: Dec): string => `${fmtFixed(a.div(k), 2)} × ${fmtFixed(b.div(k), 2)}`;
      const cm = (x: Dec): Dec => x.div(dpi).mul('2.54');
      return { inch: two(w, h, dpi), cm: `${fmtFixed(cm(w), 2)} × ${fmtFixed(cm(h), 2)}`, hi: two(w, h, D(300)), lo: two(w, h, D(150)) };
    },
    formulaDescription:
      'Print length in inches = pixels ÷ dpi. In centimetres multiply the inches by 2.54. The 300 and 150 dpi rows use the same division with those values.',
    workedExample:
      '6,240 × 4,160 pixels at 240 dpi prints 26.00 × 17.33 inches, which is 66.04 × 44.03 cm. At 300 dpi the print is 20.80 × 13.87 inches and at 150 dpi it is 41.60 × 27.73 inches.',
    faq: [
      {
        question: 'What dpi should I choose?',
        answer: 'Around 300 for hand-held prints, 200 to 240 for wall prints and 150 or less for very large ones seen from a distance.',
      },
      {
        question: 'Does dpi equal ppi?',
        answer: 'In practice the two terms are used interchangeably for images. Strictly, dots belong to printers and pixels to images.',
      },
      {
        question: 'Can I change the dpi without changing the pixels?',
        answer: 'Yes. A lower dpi spreads the same pixels over a larger sheet, with a coarser result.',
      },
    ],
    introOutputs: ['inch'],
    scenarios: [
      sc('4000 × 3000 at 300', { w: 4000, h: 3000, dpi: 300 }),
      sc('8256 × 5504 at 180', { w: 8256, h: 5504, dpi: 180 }),
      sc('1920 × 1080 at 96', { w: 1920, h: 1080, dpi: 96 }),
      sc('11648 × 8736 at 360', { w: 11648, h: 8736, dpi: 360 }),
      sc('3024 × 4032 at 254', { w: 3024, h: 4032, dpi: 254 }),
    ],
    relatedSlugs: ['pixel-density-calculator', 'megapixels-to-resolution-calculator', 'aspect-ratio-calculator'],
    checks: [
      { inputs: {}, expect: { inch: '26.00 × 17.33', cm: '66.04 × 44.03', hi: '20.80 × 13.87', lo: '41.60 × 27.73' } },
      { inputs: { w: 4000, h: 3000, dpi: 300 }, expect: { inch: '13.33 × 10.00', cm: '33.87 × 25.40', hi: '13.33 × 10.00', lo: '26.67 × 20.00' } },
      { inputs: { w: 8256, h: 5504, dpi: 180 }, expect: { inch: '45.87 × 30.58', cm: '116.50 × 77.67', hi: '27.52 × 18.35', lo: '55.04 × 36.69' } },
      { inputs: { w: 1920, h: 1080, dpi: 96 }, expect: { inch: '20.00 × 11.25', cm: '50.80 × 28.58', hi: '6.40 × 3.60', lo: '12.80 × 7.20' } },
    ],
  },
  {
    slug: 'field-of-view-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Photo and display',
    title: 'Field of View Calculator for Lenses: Horizontal, Vertical and Diagonal Angles',
    h1: 'Field of View Calculator',
    metaDescription:
      'Compute the horizontal, vertical and diagonal angle of view from focal length and sensor size, with the full-frame equivalent focal length.',
    about:
      'The angle a lens covers follows from simple geometry: the sensor edge, half of it and the focal length form a right triangle. Enter the focal length and the width and height of the sensor in millimetres. The page returns the horizontal, vertical and diagonal angles of view and the focal length that would give the same diagonal on a 36 by 24 mm full-frame sensor. It assumes the lens is focused at infinity and ignores distortion.',
    inputs: [num('f', 'Focal length (mm)', 50, 1, 5000), num('sw', 'Sensor width (mm)', 36, 0.5, 200), num('sh', 'Sensor height (mm)', 24, 0.5, 200)],
    outputs: [
      out('h', 'Horizontal angle of view', true),
      out('v', 'Vertical angle of view'),
      out('d', 'Diagonal angle of view'),
      out('eq', 'Full-frame equivalent focal length'),
    ],
    calculate: (i) => {
      const f = toD(i.f);
      const sw = toD(i.sw);
      const sh = toD(i.sh);
      const deg = (len: Dec): string => `${fmtFixed(len.div(f.mul(2)).atan().mul(2).mul(180).div(PI), 2)}°`;
      const diag = sw.mul(sw).plus(sh.mul(sh)).sqrt();
      const fullDiag = D(36 * 36 + 24 * 24).sqrt();
      return { h: deg(sw), v: deg(sh), d: deg(diag), eq: `${fmtFixed(f.mul(fullDiag).div(diag), 1)} mm` };
    },
    formulaDescription:
      'Angle = 2 × arctan(d ÷ (2 × f)), where d is the sensor width, height or diagonal (√(w² + h²)). Equivalent focal length = f × (full-frame diagonal 43.267 mm ÷ sensor diagonal).',
    workedExample:
      'A 50 mm lens on a 36 × 24 mm sensor: horizontal = 2 × arctan(36 ÷ 100) = 39.60°, vertical = 2 × arctan(24 ÷ 100) = 26.99° and diagonal (43.27 mm) = 46.79°. On this sensor the equivalent focal length is 50.0 mm.',
    faq: [
      { question: 'Does focusing change the angle?', answer: 'Slightly. Close focus extends the lens and narrows the angle, a variation this page ignores.' },
      { question: 'What sensor size should I use?', answer: 'Use the physical width and height from the camera specification, not the pixel counts.' },
      {
        question: 'Is the quoted lens angle usually the diagonal?',
        answer: 'Yes. Makers normally quote the diagonal angle of view on the format the lens was designed for.',
      },
    ],
    introOutputs: ['d'],
    scenarios: [
      sc('24 mm on 23.5 × 15.6', { f: 24, sw: 23.5, sh: 15.6 }),
      sc('135 mm on 36 × 24', { f: 135, sw: 36, sh: 24 }),
      sc('8.5 mm on 6.17 × 4.55', { f: 8.5, sw: 6.17, sh: 4.55 }),
      sc('12 mm on 17.3 × 13', { f: 12, sw: 17.3, sh: 13 }),
      sc('90 mm on 53.4 × 40', { f: 90, sw: 53.4, sh: 40 }),
    ],
    relatedSlugs: ['depth-of-field-calculator', 'thin-lens-calculator', 'megapixels-to-resolution-calculator'],
    checks: [
      { inputs: {}, expect: { h: '39.60°', v: '26.99°', d: '46.79°', eq: '50.0 mm' } },
      { inputs: { f: 24, sw: 23.5, sh: 15.6 }, expect: { h: '52.17°', v: '36.01°', d: '60.88°', eq: '36.8 mm' } },
      { inputs: { f: 135 }, expect: { h: '15.19°', v: '10.16°', d: '18.21°', eq: '135.0 mm' } },
      { inputs: { f: 8.5, sw: 6.17, sh: 4.55 }, expect: { h: '39.90°', v: '29.97°', d: '48.55°', eq: '48.0 mm' } },
      { inputs: { f: 12, sw: 17.3, sh: 13 }, expect: { h: '71.57°', v: '56.89°', d: '84.08°', eq: '24.0 mm' } },
    ],
  },
  {
    slug: 'depth-of-field-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Photo and display',
    title: 'Depth of Field Calculator: Hyperfocal Distance, Near and Far Limits',
    h1: 'Depth of Field Calculator',
    metaDescription:
      'Find the hyperfocal distance and the near and far limits of acceptable sharpness from focal length, aperture, subject distance and circle of confusion.',
    about:
      'Only one distance is perfectly sharp, but a zone around it looks acceptably sharp. Its size depends on the focal length, the f-number, how far away you focus and the circle of confusion, the largest blur spot you still accept as a point. Enter those four values; a common circle for full frame is 0.03 mm. The page returns the hyperfocal distance, the near and far limits and the total depth, with the far limit shown as unlimited once you focus at or beyond the hyperfocal distance.',
    inputs: [
      num('f', 'Focal length (mm)', 50, 1, 2000),
      num('n', 'Aperture (f-number)', 2.8, 0.7, 64),
      num('s', 'Focus distance (metres)', 3, 0.05, 100000),
      num('c', 'Circle of confusion (mm)', 0.03, 0.001, 1),
    ],
    outputs: [
      out('hyper', 'Hyperfocal distance (m)', true),
      out('near', 'Near limit (m)'),
      out('far', 'Far limit (m)'),
      out('total', 'Total depth of field (m)'),
    ],
    calculate: (i) => {
      const f = toD(i.f);
      const s = toD(i.s).mul(1000);
      const hyper = f
        .mul(f)
        .div(toD(i.n).mul(toD(i.c)))
        .plus(f);
      const keys = ['hyper', 'near', 'far', 'total'];
      if (s.lte(f)) return say(keys, 'Focus distance must be longer than the focal length');
      const near = s.mul(hyper.minus(f)).div(hyper.plus(s).minus(f.mul(2)));
      const infinite = s.gte(hyper);
      const far = infinite ? ZERO : s.mul(hyper.minus(f)).div(hyper.minus(s));
      return {
        hyper: fmtFixed(hyper.div(1000), 2),
        near: fmtFixed(near.div(1000), 2),
        far: infinite ? 'Unlimited' : fmtFixed(far.div(1000), 2),
        total: infinite ? 'Unlimited' : fmtFixed(far.minus(near).div(1000), 2),
      };
    },
    formulaDescription:
      'Hyperfocal H = f² ÷ (N × c) + f. Near limit = s × (H − f) ÷ (H + s − 2f). Far limit = s × (H − f) ÷ (H − s) for s < H, otherwise unlimited. All lengths in millimetres.',
    workedExample:
      'A 50 mm lens at f/2.8 with c = 0.03 mm has H = 2,500 ÷ 0.084 + 50 = 29,811.9 mm, or 29.81 m. Focused at 3 m the near limit is 2.73 m and the far limit 3.33 m, a depth of 0.60 m.',
    faq: [
      {
        question: 'What circle of confusion should I use?',
        answer: 'About 0.03 mm for full frame, 0.02 mm for APS-C and 0.015 mm for Micro Four Thirds are common choices.',
      },
      {
        question: 'What is the hyperfocal distance for?',
        answer: 'Focus there and everything from half that distance to infinity is acceptably sharp, which suits landscapes.',
      },
      {
        question: 'Does the result depend on the viewer?',
        answer: 'Yes. Sharpness is judged for a given print size and viewing distance, which sets the circle of confusion.',
      },
    ],
    introOutputs: ['near', 'far'],
    scenarios: [
      sc('85 mm f/1.4 at 2.2 m', { f: 85, n: 1.4, s: 2.2, c: 0.03 }),
      sc('24 mm f/11 at 4 m', { f: 24, n: 11, s: 4, c: 0.03 }),
      sc('200 mm f/5.6 at 40 m', { f: 200, n: 5.6, s: 40, c: 0.02 }),
      sc('35 mm f/8 at 1.1 m', { f: 35, n: 8, s: 1.1, c: 0.02 }),
      sc('14 mm f/16 at 9 m', { f: 14, n: 16, s: 9, c: 0.03 }),
    ],
    relatedSlugs: ['field-of-view-calculator', 'exposure-value-calculator', 'thin-lens-calculator'],
    checks: [
      { inputs: {}, expect: { hyper: '29.81', near: '2.73', far: '3.33', total: '0.60' } },
      { inputs: { f: 85, n: 1.4, s: 2.2 }, expect: { hyper: '172.11', near: '2.17', far: '2.23', total: '0.05' } },
      { inputs: { f: 24, n: 11, s: 4 }, expect: { hyper: '1.77', near: '1.22', far: 'Unlimited', total: 'Unlimited' } },
      { inputs: { f: 200, n: 5.6, s: 40, c: 0.02 }, expect: { hyper: '357.34', near: '35.99', far: '45.02', total: '9.03' } },
      { inputs: { f: 14, n: 16, s: 9 }, expect: { hyper: '0.42', near: '0.39', far: 'Unlimited', total: 'Unlimited' } },
      {
        inputs: { f: 50, n: 2.8, s: 0.04 },
        expect: {
          hyper: 'Focus distance must be longer than the focal length',
          near: 'Focus distance must be longer than the focal length',
          far: 'Focus distance must be longer than the focal length',
          total: 'Focus distance must be longer than the focal length',
        },
      },
    ],
  },
  {
    slug: 'exposure-value-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Photo and display',
    title: 'Exposure Value Calculator: EV, Equivalent Exposures and Stops',
    h1: 'Exposure Value Calculator',
    metaDescription:
      'Compute the exposure value of an aperture, shutter speed and ISO, the scene brightness it suits and an equivalent shutter at another aperture.',
    about:
      'Exposure value packs aperture and shutter into a single number so that settings giving the same light share the same EV. Enter the f-number, the shutter speed as the denominator of one over x seconds and the ISO. The page returns the EV of the settings and the scene brightness at ISO 100 they would expose correctly. A second f-number gives the shutter speed to keep the exposure unchanged and the number of stops between the two apertures.',
    inputs: [
      num('n', 'Aperture (f-number)', 5.6, 0.7, 64),
      whole('x', 'Shutter speed 1/x second: x =', 250, 1, 32000),
      whole('iso', 'ISO', 400, 25, 409600),
      num('n2', 'Other aperture to compare (f-number)', 2.8, 0.7, 64),
    ],
    outputs: [
      out('ev', 'Exposure value of the settings (EV)', true),
      out('scene', 'Scene brightness suited, as EV at ISO 100'),
      out('equiv', 'Equivalent shutter at the other aperture'),
      out('stops', 'Stops of extra light at the other aperture (negative is less)'),
    ],
    calculate: (i) => {
      const lg2 = (v: Dec): Dec => v.ln().div(LN2);
      const n = toD(i.n);
      const ev = lg2(n.mul(n).mul(toD(i.x)));
      const x2 = toD(i.x).mul(n.div(toD(i.n2)).pow(2));
      return {
        ev: fmtFixed(ev, 2),
        scene: fmtFixed(ev.minus(lg2(toD(i.iso).div(100))), 2),
        equiv: `1/${fmtNumber(x2, 1)} s`,
        stops: fmtFixed(lg2(n.div(toD(i.n2)).pow(2)), 2),
      };
    },
    formulaDescription:
      'EV = log2(N² ÷ t) with t = 1/x, so EV = log2(N² × x). Scene EV at ISO 100 = EV − log2(ISO ÷ 100). Equivalent shutter: x₂ = x × (N ÷ N₂)². Stops of extra light at the other aperture = log2((N ÷ N₂)²).',
    workedExample:
      'At f/5.6 and 1/250 s, EV = log2(31.36 × 250) = log2(7,840) = 12.94. At ISO 400 the scene brightness is 12.94 − 2 = 10.94 EV at ISO 100. Opening to f/2.8 lets in four times the light, so the shutter must become 1/1,000 s, two stops faster.',
    faq: [
      { question: 'Does a higher EV mean a brighter scene?', answer: 'Yes. Bright sun sits near 15 at ISO 100 and a dim room is closer to 5 or lower.' },
      {
        question: 'Why is a stop a factor of two?',
        answer: 'One stop doubles or halves the light, and the f-number steps by about 1.4 to do it because area goes with its square.',
      },
      {
        question: 'Does the page set the exposure for me?',
        answer: 'No. It relates the settings to one another; metering still decides which scene brightness you have.',
      },
    ],
    introOutputs: ['ev'],
    scenarios: [
      sc('f/16 1/125 ISO 100 vs f/4', { n: 16, x: 125, iso: 100, n2: 4 }),
      sc('f/1.8 1/60 ISO 3200 vs f/8', { n: 1.8, x: 60, iso: 3200, n2: 8 }),
      sc('f/11 1/1600 ISO 200 vs f/2', { n: 11, x: 1600, iso: 200, n2: 2 }),
      sc('f/22 1/4 ISO 50 vs f/5.6', { n: 22, x: 4, iso: 50, n2: 5.6 }),
      sc('f/4 1/30 ISO 12800 vs f/1.4', { n: 4, x: 30, iso: 12800, n2: 1.4 }),
    ],
    relatedSlugs: ['depth-of-field-calculator', 'shutter-angle-calculator', 'field-of-view-calculator'],
    checks: [
      { inputs: {}, expect: { ev: '12.94', scene: '10.94', equiv: '1/1,000 s', stops: '2.00' } },
      { inputs: { n: 16, x: 125, iso: 100, n2: 4 }, expect: { ev: '14.97', scene: '14.97', equiv: '1/2,000 s', stops: '4.00' } },
      { inputs: { n: 1.8, x: 60, iso: 3200, n2: 8 }, expect: { ev: '7.60', scene: '2.60', equiv: '1/3 s', stops: '-4.30' } },
      { inputs: { n: 11, x: 1600, iso: 200, n2: 2 }, expect: { ev: '17.56', scene: '16.56', equiv: '1/48,400 s', stops: '4.92' } },
      { inputs: { n: 4, x: 30, iso: 12800, n2: 1.4 }, expect: { ev: '8.91', scene: '1.91', equiv: '1/244.9 s', stops: '3.03' } },
    ],
  },
  {
    slug: 'shutter-angle-calculator',
    category: 'other',
    tier: 3,
    subCluster: 'Photo and display',
    title: 'Shutter Angle Calculator: Exposure Time from Frame Rate',
    h1: 'Shutter Angle Calculator',
    metaDescription: 'Convert a frame rate and a shutter angle in degrees into the exposure time per frame, as milliseconds and as a one-over-x fraction.',
    about:
      'Film and video people describe shutter speed as an angle, the fraction of a full circle the shutter stays open during each frame. At 360 degrees the shutter is open for the whole frame interval, and at 180 degrees for half. Enter the frame rate and the angle. The page returns the exposure time in milliseconds, as a fraction of a second and the speed that the classic 180 degree rule would give at the same rate, which keeps motion blur looking natural.',
    inputs: [num('fps', 'Frame rate (frames per second)', 25, 0.1, 1000), num('angle', 'Shutter angle (degrees)', 172.8, 1, 360)],
    outputs: [out('frac', 'Exposure time', true), out('ms', 'Exposure time (milliseconds)'), out('rule', 'At 180 degrees')],
    calculate: (i) => {
      const fps = toD(i.fps);
      const angle = toD(i.angle);
      return {
        frac: `1/${fmtNumber(fps.mul(360).div(angle), 1)} s`,
        ms: fmtFixed(angle.div(360).div(fps).mul(1000), 2),
        rule: `1/${fmtNumber(fps.mul(2), 1)} s`,
      };
    },
    formulaDescription: 'Exposure time = angle ÷ 360 ÷ frame rate, in seconds. As a fraction, 1 ÷ (frame rate × 360 ÷ angle).',
    workedExample:
      'At 25 fps with a 172.8 degree shutter the exposure time is 172.8 ÷ 360 ÷ 25 = 0.0192 s, or 19.20 ms, which is 1/52.1 s. The 180 degree rule would give 1/50 s.',
    faq: [
      { question: 'Why 180 degrees?', answer: 'Half the frame interval gives motion blur close to what the eye expects, so it became the default for film.' },
      { question: 'Why do some cameras show 172.8 degrees?', answer: 'It matches 1/50 s at 24 fps, used to avoid flicker under 50 Hz mains lighting.' },
      { question: 'Can the angle exceed 360?', answer: 'No. The shutter cannot stay open longer than the frame interval, so 360 is the limit.' },
    ],
    introOutputs: ['frac'],
    scenarios: [
      sc('24 fps at 144 degrees', { fps: 24, angle: 144 }),
      sc('59.94 fps at 90 degrees', { fps: 59.94, angle: 90 }),
      sc('120 fps at 216 degrees', { fps: 120, angle: 216 }),
      sc('23.976 fps at 45 degrees', { fps: 23.976, angle: 45 }),
      sc('30 fps at 270 degrees', { fps: 30, angle: 270 }),
    ],
    relatedSlugs: ['exposure-value-calculator', 'frequency-period-calculator', 'depth-of-field-calculator'],
    checks: [
      { inputs: {}, expect: { frac: '1/52.1 s', ms: '19.20', rule: '1/50 s' } },
      { inputs: { fps: 24, angle: 144 }, expect: { frac: '1/60 s', ms: '16.67', rule: '1/48 s' } },
      { inputs: { fps: 59.94, angle: 90 }, expect: { frac: '1/239.8 s', ms: '4.17', rule: '1/119.9 s' } },
      { inputs: { fps: 120, angle: 216 }, expect: { frac: '1/200 s', ms: '5.00', rule: '1/240 s' } },
      { inputs: { fps: 30, angle: 360 }, expect: { frac: '1/30 s', ms: '33.33', rule: '1/60 s' } },
    ],
  },

  // ================================================================ electronics
  {
    slug: 'rc-filter-cutoff-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electronics',
    title: 'RC Filter Cutoff Frequency Calculator (Low-Pass and High-Pass)',
    h1: 'RC Filter Cutoff Frequency Calculator',
    metaDescription: 'Find the cutoff frequency of a first-order RC filter, its time constant and the gain in decibels at a test frequency.',
    about:
      'The simplest analogue filter pairs one resistance with one capacitance. Its corner frequency marks where the signal power has halved, a drop of about 3 decibels and an amplitude of roughly 70.7%. Provide the resistance in ohms and the capacitance in nanofarads, pick low-pass or high-pass, and add a probe frequency of interest. You get the corner, the time constant, and how much of the probe signal survives as a ratio and in decibels. Driving and loading circuits are assumed to be ideal buffers.',
    inputs: [
      num('r', 'Resistance (ohms)', 4700, 0.1, 100000000),
      num('c', 'Capacitance (nF)', 33, 0.001, 1000000),
      num('ft', 'Test frequency (Hz)', 3000, 0.001, 1000000000),
      sel('type', 'Filter type', 'low', [
        ['low', 'Low-pass'],
        ['high', 'High-pass'],
      ]),
    ],
    outputs: [
      out('fc', 'Cutoff frequency (Hz)', true),
      out('tau', 'Time constant (microseconds)'),
      out('gain', 'Gain at the test frequency'),
      out('db', 'Gain at the test frequency (dB)'),
    ],
    calculate: (i) => {
      const rc = toD(i.r).mul(toD(i.c)).div('1000000000');
      const fc = ONE.div(PI.mul(2).mul(rc));
      const ratio = toD(i.ft).div(fc);
      const root = ONE.plus(ratio.mul(ratio)).sqrt();
      const gain = i.type === 'high' ? ratio.div(root) : ONE.div(root);
      return { fc: fmtFixed(fc, 1), tau: fmtFixed(rc.mul(1000000), 2), gain: fmtFixed(gain, 4), db: fmtFixed(gain.log(10).mul(20), 2) };
    },
    formulaDescription:
      'Cutoff f_c = 1 ÷ (2π R C). Time constant τ = R C. With x = f ÷ f_c, low-pass gain = 1 ÷ √(1 + x²) and high-pass gain = x ÷ √(1 + x²). Decibels = 20 × log10(gain).',
    workedExample:
      'R = 4,700 Ω and C = 33 nF give RC = 155.1 µs and f_c = 1 ÷ (2π × 0.0001551) = 1,026.1 Hz. At 3,000 Hz, x = 2.924, so a low-pass gain is 0.3236, or −9.80 dB.',
    faq: [
      { question: 'Why minus 3 decibels at the cutoff?', answer: 'There the output power is half the input, which is a voltage gain of 1 ÷ √2, about 0.707.' },
      { question: 'How steeply does it roll off?', answer: 'A first-order filter falls 20 dB per decade, or about 6 dB per octave, beyond the cutoff.' },
      {
        question: 'Do load and source resistance matter?',
        answer: 'Yes. They add to the resistance and shift the cutoff, so buffer the stage if accuracy matters.',
      },
    ],
    introOutputs: ['fc'],
    scenarios: [
      sc('10 kΩ with 100 nF', { r: 10000, c: 100, ft: 500, type: 'low' }),
      sc('330 Ω with 4.7 nF high-pass', { r: 330, c: 4.7, ft: 40000, type: 'high' }),
      sc('1 MΩ with 220 nF', { r: 1000000, c: 220, ft: 0.5, type: 'low' }),
      sc('68 Ω with 1000 nF', { r: 68, c: 1000, ft: 1500, type: 'high' }),
      sc('2.2 kΩ with 10 nF', { r: 2200, c: 10, ft: 12000, type: 'low' }),
    ],
    relatedSlugs: ['rc-time-constant-calculator', 'rlc-impedance-calculator', 'decibel-calculator'],
    checks: [
      { inputs: {}, expect: { fc: '1,026.1', tau: '155.10', gain: '0.3236', db: '-9.80' } },
      { inputs: { r: 10000, c: 100, ft: 500 }, expect: { fc: '159.2', tau: '1,000.00', gain: '0.3033', db: '-10.36' } },
      { inputs: { r: 330, c: 4.7, ft: 40000, type: 'high' }, expect: { fc: '102,614.4', tau: '1.55', gain: '0.3632', db: '-8.80' } },
      { inputs: { r: 1000000, c: 220, ft: 0.5 }, expect: { fc: '0.7', tau: '220,000.00', gain: '0.8226', db: '-1.70' } },
      { inputs: { r: 68, c: 1000, ft: 1500, type: 'high' }, expect: { fc: '2,340.5', tau: '68.00', gain: '0.5396', db: '-5.36' } },
    ],
  },
  {
    slug: 'ne555-timer-astable-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electronics',
    title: '555 Timer Astable Calculator: Frequency, Duty Cycle and Timing',
    h1: '555 Timer Astable Calculator',
    metaDescription: 'Compute output frequency, high and low times and duty cycle of a 555 timer in astable mode from two resistors and a capacitor.',
    about:
      'Wired as a free-running oscillator, the classic 555 integrated circuit charges its timing capacitor through two series resistors and drains it through only the second, producing a continuous square wave. Enter R1 and R2 in kilohms and the capacitor in nanofarads. The page returns the frequency, the full period, how long the output sits high and low, and the duty cycle. Since charging takes longer than discharging in this basic wiring, the high time always exceeds the low time, so the duty cycle never falls under half.',
    inputs: [num('r1', 'R1 (kΩ)', 1, 0.01, 100000), num('r2', 'R2 (kΩ)', 68, 0.01, 100000), num('c', 'Timing capacitor (nF)', 100, 0.01, 10000000)],
    outputs: [
      out('f', 'Frequency (Hz)', true),
      out('t', 'Period (ms)'),
      out('high', 'Output high time (ms)'),
      out('low', 'Output low time (ms)'),
      out('duty', 'Duty cycle'),
    ],
    calculate: (i) => {
      const r1 = toD(i.r1);
      const r2 = toD(i.r2);
      const c = toD(i.c);
      const high = LN2.mul(r1.plus(r2)).mul(c).div(1000);
      const low = LN2.mul(r2).mul(c).div(1000);
      const period = high.plus(low);
      return {
        f: fmtFixed(ONE.div(period).mul(1000), 2),
        t: fmtFixed(period, 3),
        high: fmtFixed(high, 3),
        low: fmtFixed(low, 3),
        duty: `${fmtFixed(high.div(period).mul(100), 2)}%`,
      };
    },
    formulaDescription:
      'High time = ln 2 × (R1 + R2) × C. Low time = ln 2 × R2 × C. Frequency = 1 ÷ (high + low) = 1.4427 ÷ ((R1 + 2 R2) × C). Duty cycle = high ÷ period.',
    workedExample:
      'R1 = 1 kΩ, R2 = 68 kΩ and C = 100 nF give a high time of 0.6931 × 69 × 100 µs = 4.783 ms and a low time of 0.6931 × 68 × 100 µs = 4.713 ms. The period is 9.496 ms, so the frequency is 105.31 Hz at a 50.36% duty cycle.',
    faq: [
      {
        question: 'Can the duty cycle drop below 50%?',
        answer: 'Not with this basic circuit. A diode across R2 or the other output arrangement lets the duty cycle go lower.',
      },
      {
        question: 'Why is the formula sometimes 1.44 divided by...?',
        answer: '1.44 is a rounded form of 1 ÷ ln 2, so the result is the same to three digits.',
      },
      {
        question: 'How accurate is it?',
        answer: 'Component tolerance dominates. Capacitors with 10% or 20% tolerance shift the frequency by the same fraction.',
      },
    ],
    introOutputs: ['f'],
    scenarios: [
      sc('R1 4.7 kΩ, R2 10 kΩ, 10 µF', { r1: 4.7, r2: 10, c: 10000 }),
      sc('R1 1 kΩ, R2 1 kΩ, 4.7 nF', { r1: 1, r2: 1, c: 4.7 }),
      sc('R1 10 kΩ, R2 470 kΩ, 1 µF', { r1: 10, r2: 470, c: 1000 }),
      sc('R1 2.2 kΩ, R2 33 kΩ, 22 nF', { r1: 2.2, r2: 33, c: 22 }),
      sc('R1 100 kΩ, R2 100 kΩ, 220 nF', { r1: 100, r2: 100, c: 220 }),
    ],
    relatedSlugs: ['rc-time-constant-calculator', 'frequency-period-calculator', 'rc-filter-cutoff-calculator'],
    checks: [
      { inputs: {}, expect: { f: '105.31', t: '9.496', high: '4.783', low: '4.713', duty: '50.36%' } },
      { inputs: { r1: 4.7, r2: 10, c: 10000 }, expect: { f: '5.84', t: '171.207', high: '101.893', low: '69.315', duty: '59.51%' } },
      { inputs: { r1: 1, r2: 1, c: 4.7 }, expect: { f: '102,318.80', t: '0.010', high: '0.007', low: '0.003', duty: '66.67%' } },
      { inputs: { r1: 10, r2: 470, c: 1000 }, expect: { f: '1.52', t: '658.490', high: '332.711', low: '325.779', duty: '50.53%' } },
      { inputs: { r1: 100, r2: 100, c: 220 }, expect: { f: '21.86', t: '45.748', high: '30.498', low: '15.249', duty: '66.67%' } },
    ],
  },
  {
    slug: 'led-string-resistor-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electronics',
    title: 'LED String Resistor Calculator: Series LEDs, Parallel Strings and E12 Value',
    h1: 'LED String Resistor Calculator',
    metaDescription: 'Size the series resistor for a string of LEDs from the supply voltage, forward voltage and current, with the next E12 value and power.',
    about:
      'A chain of diodes in series shares one current, and a single ballast resistance per chain sets that current by absorbing whatever supply voltage the diodes leave unused. Think strip lighting, signage, dashboards and model railways: the supply is fixed, the chains are many. Enter the supply, the forward voltage of one emitter, how many sit in each chain, the current wanted per chain and how many identical chains you run side by side. The page returns the exact ballast value, the next standard value that is not smaller, the real current it gives, its dissipation and the combined draw from the supply.',
    inputs: [
      num('vs', 'Supply voltage (V)', 12, 0.1, 1000),
      num('vf', 'Forward voltage per LED (V)', 2.05, 0.1, 100),
      whole('n', 'LEDs in each string', 4, 1, 1000),
      num('i', 'Current per string (mA)', 20, 0.1, 100000),
      whole('m', 'Parallel strings', 3, 1, 1000),
    ],
    outputs: [
      out('r', 'Exact resistor (ohms)', true),
      out('e12', 'Next E12 value (ohms)'),
      out('actual', 'Current with the E12 value (mA)'),
      out('pw', 'Resistor power (mW)'),
      out('total', 'Total supply current (mA)'),
    ],
    calculate: (i) => {
      const keys = ['r', 'e12', 'actual', 'pw', 'total'];
      const drop = toD(i.vs).minus(toD(i.vf).mul(toD(i.n)));
      if (drop.lte(0)) return say(keys, 'The supply is not above the LEDs total forward voltage');
      const cur = toD(i.i).div(1000);
      const r = drop.div(cur);
      const series = ['1', '1.2', '1.5', '1.8', '2.2', '2.7', '3.3', '3.9', '4.7', '5.6', '6.8', '8.2', '10'];
      let decade = ONE;
      while (r.gte(decade.mul(10))) decade = decade.mul(10);
      while (r.lt(decade)) decade = decade.div(10);
      const e12 = series.map((s) => D(s).mul(decade)).find((v) => v.gte(r)) ?? decade.mul(10);
      const actual = drop.div(e12);
      return {
        r: fmtFixed(r, 1),
        e12: fmtNumber(e12, 2),
        actual: fmtFixed(actual.mul(1000), 2),
        pw: fmtFixed(actual.mul(actual).mul(e12).mul(1000), 1),
        total: fmtFixed(actual.mul(toD(i.m)).mul(1000), 1),
      };
    },
    formulaDescription:
      'R = (supply − number of LEDs × forward voltage) ÷ current. Take the smallest E12 value at least R. Actual current = voltage dropped ÷ that value, and resistor power = I² × R. Total current = actual current × number of strings.',
    workedExample:
      'Four LEDs at 2.05 V take 8.2 V from a 12 V supply, leaving 3.8 V. At 20 mA that needs 190 Ω, so the next E12 value is 220 Ω. The current becomes 17.27 mA, the resistor dissipates 65.6 mW and three strings draw 51.8 mA in all.',
    faq: [
      {
        question: 'Why round up to a standard value?',
        answer: 'Rounding up keeps the current at or below the target, which protects the LED. Rounding down would exceed it.',
      },
      {
        question: 'Why one resistor per string?',
        answer: 'LEDs in parallel on one resistor share current unevenly. A resistor in each string sets each current.',
      },
      { question: 'What if the supply is too low?', answer: 'Then the LEDs cannot all turn on. Use fewer in series or a higher supply voltage.' },
    ],
    introOutputs: ['total'],
    scenarios: [
      sc('5 V, 2 LEDs of 1.9 V, 10 mA', { vs: 5, vf: 1.9, n: 2, i: 10, m: 1 }),
      sc('24 V, 7 LEDs of 3.1 V, 30 mA', { vs: 24, vf: 3.1, n: 7, i: 30, m: 2 }),
      sc('9 V, 1 LED of 2.8 V, 15 mA', { vs: 9, vf: 2.8, n: 1, i: 15, m: 4 }),
      sc('13.8 V, 3 LEDs of 3.2 V, 350 mA', { vs: 13.8, vf: 3.2, n: 3, i: 350, m: 1 }),
      sc('3.3 V, 1 LED of 3.4 V, 20 mA', { vs: 3.3, vf: 3.4, n: 1, i: 20, m: 1 }),
      sc('48 V, 15 LEDs of 3 V, 25 mA', { vs: 48, vf: 3, n: 15, i: 25, m: 5 }),
      sc('6 V, 1 LED of 1.7 V, 2 mA', { vs: 6, vf: 1.7, n: 1, i: 2, m: 8 }),
    ],
    relatedSlugs: ['led-resistor-calculator', 'ohms-law-calculator', 'resistor-color-code-calculator'],
    checks: [
      { inputs: {}, expect: { r: '190.0', e12: '220', actual: '17.27', pw: '65.6', total: '51.8' } },
      { inputs: { vs: 5, vf: 1.9, n: 2, i: 10, m: 1 }, expect: { r: '120.0', e12: '120', actual: '10.00', pw: '12.0', total: '10.0' } },
      { inputs: { vs: 24, vf: 3.1, n: 7, i: 30, m: 2 }, expect: { r: '76.7', e12: '82', actual: '28.05', pw: '64.5', total: '56.1' } },
      { inputs: { vs: 9, vf: 2.8, n: 1, i: 15, m: 4 }, expect: { r: '413.3', e12: '470', actual: '13.19', pw: '81.8', total: '52.8' } },
      {
        inputs: { vs: 3.3, vf: 3.4, n: 1, i: 20, m: 1 },
        expect: {
          r: 'The supply is not above the LEDs total forward voltage',
          e12: 'The supply is not above the LEDs total forward voltage',
          actual: 'The supply is not above the LEDs total forward voltage',
          pw: 'The supply is not above the LEDs total forward voltage',
          total: 'The supply is not above the LEDs total forward voltage',
        },
      },
      { inputs: { vs: 13.8, vf: 3.2, n: 3, i: 350, m: 1 }, expect: { r: '12.0', e12: '12', actual: '350.00', pw: '1,470.0', total: '350.0' } },
      { inputs: { vs: 10, vf: 2, n: 1, i: 20, m: 1 }, expect: { r: '400.0', e12: '470', actual: '17.02', pw: '136.2', total: '17.0' } },
    ],
  },
  {
    slug: 'c-rate-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electronics',
    title: 'Battery C-Rate Calculator: Current, Runtime and Charge Rate',
    h1: 'Battery C-Rate Calculator',
    metaDescription: 'Convert a battery capacity and a load current into a C-rate and runtime, and a target C-rate back into the current it implies.',
    about:
      'The C-rate expresses a current as a multiple of battery capacity: 1C is the current that would empty the battery in one hour, 0.5C takes two hours and 2C takes thirty minutes. Enter the capacity in milliamp-hours, the load current in milliamps and a target C-rate you are considering. The page returns the C-rate of your load, the ideal runtime, the current the target rate means for this capacity and how long that would last. Real capacity falls at high rates.',
    inputs: [
      whole('cap', 'Capacity (mAh)', 3000, 1, 100000000),
      num('load', 'Load current (mA)', 1500, 0.001, 1000000000),
      num('target', 'Target C-rate', 2, 0.01, 1000),
    ],
    outputs: [
      out('c', 'C-rate of the load', true),
      out('run', 'Ideal runtime at the load'),
      out('cur', 'Current at the target C-rate (mA)'),
      out('trun', 'Runtime at the target (minutes)'),
    ],
    calculate: (i) => {
      const cap = toD(i.cap);
      const load = toD(i.load);
      const target = toD(i.target);
      return {
        c: `${fmtNumber(load.div(cap), 3)}C`,
        run: hm(cap.div(load).mul(60)),
        cur: fmtNumber(cap.mul(target), 2),
        trun: fmtFixed(ONE.div(target).mul(60), 1),
      };
    },
    formulaDescription:
      'C-rate = current ÷ capacity (both in the same units, mA and mAh). Ideal runtime in hours = capacity ÷ current. Current at a target rate = target × capacity, lasting 60 ÷ target minutes.',
    workedExample:
      'A 3,000 mAh pack drawing 1,500 mA runs at 0.5C and lasts 2 hours: 2 h 0 min. At a target of 2C the current is 6,000 mA and the pack would be empty in 30.0 minutes.',
    faq: [
      { question: 'Is the ideal runtime realistic?', answer: 'It is an upper bound. High rates, cold and age all reduce the usable capacity.' },
      { question: 'What C-rate is safe for charging?', answer: 'It depends on the cell. Check the datasheet; never assume a rate from this page.' },
      { question: 'Can I use ampere-hours?', answer: 'Yes, if you also give the current in amperes. Only the ratio matters, as long as the units match.' },
    ],
    introOutputs: ['c'],
    scenarios: [
      sc('2500 mAh at 350 mA', { cap: 2500, load: 350, target: 1 }),
      sc('100000 mAh at 9300 mA', { cap: 100000, load: 9300, target: 0.2 }),
      sc('650 mAh at 1300 mA', { cap: 650, load: 1300, target: 5 }),
      sc('4200 mAh at 72 mA', { cap: 4200, load: 72, target: 0.05 }),
      sc('18000 mAh at 25000 mA', { cap: 18000, load: 25000, target: 3 }),
    ],
    relatedSlugs: ['battery-life-calculator', 'battery-charge-time-calculator', 'electrical-power-calculator'],
    checks: [
      { inputs: {}, expect: { c: '0.5C', run: '2 h 0 min', cur: '6,000', trun: '30.0' } },
      { inputs: { cap: 2500, load: 350, target: 1 }, expect: { c: '0.14C', run: '7 h 9 min', cur: '2,500', trun: '60.0' } },
      { inputs: { cap: 100000, load: 9300, target: 0.2 }, expect: { c: '0.093C', run: '10 h 45 min', cur: '20,000', trun: '300.0' } },
      { inputs: { cap: 650, load: 1300, target: 5 }, expect: { c: '2C', run: '0 h 30 min', cur: '3,250', trun: '12.0' } },
      { inputs: { cap: 4200, load: 72, target: 0.05 }, expect: { c: '0.017C', run: '58 h 20 min', cur: '210', trun: '1,200.0' } },
    ],
  },
  {
    slug: 'resistor-tolerance-range-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electronics',
    title: 'Resistor Tolerance Range Calculator: Worst-Case Values in Series and Parallel',
    h1: 'Resistor Tolerance Range Calculator',
    metaDescription: 'Find the minimum and maximum resistance allowed by a tolerance, and the worst-case range of two resistors in series and in parallel.',
    about:
      'A resistor marked 4.7 kΩ at 5% can be anywhere from 4.465 kΩ to 4.935 kΩ and still be in specification. When two are combined, the spread carries through. Enter two nominal values in ohms and one tolerance in percent that applies to both. The page gives the range of the first resistor, the series total with its range and the parallel combination with its range. Because both combinations rise with each resistor, the extremes occur when both are at their lowest or highest.',
    inputs: [
      num('r1', 'First resistor (ohms)', 4700, 0.001, 1000000000),
      num('r2', 'Second resistor (ohms)', 1200, 0.001, 1000000000),
      num('tol', 'Tolerance of each (%)', 5, 0, 99),
    ],
    outputs: [out('one', 'First resistor range (ohms)', true), out('ser', 'Series (ohms)'), out('par', 'Parallel (ohms)')],
    calculate: (i) => {
      const t = toD(i.tol).div(100);
      const lo = ONE.minus(t);
      const hi = ONE.plus(t);
      const r1 = toD(i.r1);
      const r2 = toD(i.r2);
      const sum = r1.plus(r2);
      const par = r1.mul(r2).div(sum);
      const range = (nom: Dec): string => `${fmtNumber(nom.mul(lo), 2)} to ${fmtNumber(nom.mul(hi), 2)}`;
      return {
        one: range(r1),
        ser: `${fmtNumber(sum, 2)} nominal, ${range(sum)}`,
        par: `${fmtNumber(par, 2)} nominal, ${range(par)}`,
      };
    },
    formulaDescription:
      'Range = nominal × (1 − tolerance) to nominal × (1 + tolerance). Series nominal = R1 + R2. Parallel nominal = R1 × R2 ÷ (R1 + R2). Both scale by the same factors at the extremes when the two tolerances are equal.',
    workedExample:
      '4,700 Ω at 5% spans 4,465 to 4,935 Ω. With 1,200 Ω in series the nominal is 5,900 Ω, spanning 5,605 to 6,195 Ω. In parallel the nominal is 955.93 Ω, spanning 908.14 to 1,003.73 Ω.',
    faq: [
      {
        question: 'What if the tolerances differ?',
        answer: 'Run the page separately for each tolerance and combine the extremes: series adds the minima, parallel needs the formula at the extremes.',
      },
      { question: 'Are the extremes likely?', answer: 'Rarely. Production usually clusters near the nominal, but worst-case design assumes the corners.' },
      {
        question: 'Does temperature matter?',
        answer: 'Yes. The tolerance applies at a reference temperature and the value drifts by the temperature coefficient.',
      },
    ],
    introOutputs: ['one'],
    scenarios: [
      sc('330 Ω and 680 Ω at 1%', { r1: 330, r2: 680, tol: 1 }),
      sc('100 kΩ and 22 kΩ at 10%', { r1: 100000, r2: 22000, tol: 10 }),
      sc('47 Ω and 47 Ω at 2%', { r1: 47, r2: 47, tol: 2 }),
      sc('2.2 MΩ and 910 kΩ at 20%', { r1: 2200000, r2: 910000, tol: 20 }),
      sc('15 Ω and 8.2 Ω at 0.1%', { r1: 15, r2: 8.2, tol: 0.1 }),
    ],
    relatedSlugs: ['resistor-network-calculator', 'resistor-color-code-calculator', 'voltage-divider-calculator'],
    checks: [
      { inputs: {}, expect: { one: '4,465 to 4,935', ser: '5,900 nominal, 5,605 to 6,195', par: '955.93 nominal, 908.14 to 1,003.73' } },
      {
        inputs: { r1: 330, r2: 680, tol: 1 },
        expect: { one: '326.7 to 333.3', ser: '1,010 nominal, 999.9 to 1,020.1', par: '222.18 nominal, 219.96 to 224.4' },
      },
      {
        inputs: { r1: 100000, r2: 22000, tol: 10 },
        expect: { one: '90,000 to 110,000', ser: '122,000 nominal, 109,800 to 134,200', par: '18,032.79 nominal, 16,229.51 to 19,836.07' },
      },
      { inputs: { r1: 47, r2: 47, tol: 2 }, expect: { one: '46.06 to 47.94', ser: '94 nominal, 92.12 to 95.88', par: '23.5 nominal, 23.03 to 23.97' } },
      { inputs: { r1: 15, r2: 8.2, tol: 0.1 }, expect: { one: '14.99 to 15.02', ser: '23.2 nominal, 23.18 to 23.22', par: '5.3 nominal, 5.3 to 5.31' } },
      { inputs: { r1: 100, r2: 100, tol: 0 }, expect: { one: '100 to 100', ser: '200 nominal, 200 to 200', par: '50 nominal, 50 to 50' } },
    ],
  },
  {
    slug: 'op-amp-gain-calculator',
    category: 'physics',
    tier: 3,
    subCluster: 'Electronics',
    title: 'Op-Amp Gain Calculator: Inverting and Non-Inverting Amplifier',
    h1: 'Op-Amp Gain Calculator',
    metaDescription: 'Compute the gain, gain in decibels and output voltage of an ideal inverting or non-inverting op-amp stage, limited by the supply rails.',
    about:
      'Negative feedback lets a cheap amplifier chip deliver a precisely chosen multiplication. In the inverting stage the multiplier is minus Rf over Rin, in the non-inverting stage it is one plus that ratio. Select the stage, supply both resistances in kilohms, the signal voltage and the magnitude of the supply rails. The page returns the multiplier, its decibel equivalent, the ideal output and the output after the rails clip it. The chip itself is treated as ideal, with unlimited bandwidth and zero input current.',
    inputs: [
      sel('mode', 'Stage', 'non', [
        ['non', 'Non-inverting'],
        ['inv', 'Inverting'],
      ]),
      num('rf', 'Feedback resistor Rf (kΩ)', 47, 0.001, 1000000),
      num('rin', 'Input resistor Rin (kΩ)', 10, 0.001, 1000000),
      num('vin', 'Input voltage (V)', 0.35, -1000, 1000),
      num('rail', 'Supply rail (± volts)', 12, 0.1, 1000),
    ],
    outputs: [out('gain', 'Gain', true), out('db', 'Gain (dB)'), out('ideal', 'Ideal output voltage (V)'), out('actual', 'Output with rail limit (V)')],
    calculate: (i) => {
      const ratio = toD(i.rf).div(toD(i.rin));
      const gain = i.mode === 'inv' ? ratio.neg() : ratio.plus(1);
      const ideal = gain.mul(toD(i.vin));
      const rail = toD(i.rail);
      const clipped = ideal.abs().gt(rail);
      const actual = clipped ? (ideal.isNeg() ? rail.neg() : rail) : ideal;
      return {
        gain: fmtFixed(gain, 3),
        db: gain.isZero() ? 'n/a' : fmtFixed(gain.abs().log(10).mul(20), 2),
        ideal: fmtFixed(ideal, 3),
        actual: `${fmtFixed(actual, 3)}${clipped ? ' (clipped)' : ''}`,
      };
    },
    formulaDescription:
      'Non-inverting gain = 1 + Rf ÷ Rin. Inverting gain = −Rf ÷ Rin. Output = gain × input, limited to ± the supply rail. Gain in dB = 20 × log10 of the absolute gain.',
    workedExample:
      'Rf = 47 kΩ and Rin = 10 kΩ in the non-inverting stage give a gain of 1 + 4.7 = 5.7, which is 15.12 dB. A 0.35 V input produces 1.995 V, well inside a ±12 V rail.',
    faq: [
      {
        question: 'Why does the inverting stage flip the sign?',
        answer: 'The input enters the inverting pin, so the output moves opposite to it. The gain carries the minus sign.',
      },
      {
        question: 'Can the output reach the supply rail?',
        answer: 'Not fully. Real op-amps stop a little short, so this page treats the rail as the best case.',
      },
      {
        question: 'Does bandwidth matter?',
        answer: 'Yes. Gain falls at high frequency, and a larger gain leaves less bandwidth. This page covers DC and low frequencies only.',
      },
    ],
    introOutputs: ['gain'],
    scenarios: [
      sc('inverting 100 kΩ over 4.7 kΩ at 0.2 V', { mode: 'inv', rf: 100, rin: 4.7, vin: 0.2, rail: 15 }),
      sc('non-inverting 220 kΩ over 2.2 kΩ at 0.15 V', { mode: 'non', rf: 220, rin: 2.2, vin: 0.15, rail: 9 }),
      sc('inverting 10 kΩ over 33 kΩ at 6.8 V', { mode: 'inv', rf: 10, rin: 33, vin: 6.8, rail: 5 }),
      sc('non-inverting 1 kΩ over 1 kΩ at 3.3 V', { mode: 'non', rf: 1, rin: 1, vin: 3.3, rail: 12 }),
      sc('inverting 68 kΩ over 6.8 kΩ at -0.4 V', { mode: 'inv', rf: 68, rin: 6.8, vin: -0.4, rail: 12 }),
    ],
    relatedSlugs: ['voltage-divider-calculator', 'decibel-calculator', 'ohms-law-calculator'],
    checks: [
      { inputs: {}, expect: { gain: '5.700', db: '15.12', ideal: '1.995', actual: '1.995' } },
      { inputs: { mode: 'inv', rf: 100, rin: 4.7, vin: 0.2, rail: 15 }, expect: { gain: '-21.277', db: '26.56', ideal: '-4.255', actual: '-4.255' } },
      { inputs: { mode: 'non', rf: 220, rin: 2.2, vin: 0.15, rail: 9 }, expect: { gain: '101.000', db: '40.09', ideal: '15.150', actual: '9.000 (clipped)' } },
      { inputs: { mode: 'inv', rf: 10, rin: 33, vin: 6.8, rail: 5 }, expect: { gain: '-0.303', db: '-10.37', ideal: '-2.061', actual: '-2.061' } },
      { inputs: { mode: 'inv', rf: 68, rin: 6.8, vin: -0.4, rail: 12 }, expect: { gain: '-10.000', db: '20.00', ideal: '4.000', actual: '4.000' } },
      { inputs: { mode: 'non', rf: 0.001, rin: 1000, vin: 0, rail: 12 }, expect: { gain: '1.000', db: '0.00', ideal: '0.000', actual: '0.000' } },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
