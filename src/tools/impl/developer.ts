import { DEVELOPER_AB } from './batch-twentynine';
import { DEVELOPER_AA } from './batch-twentyeight';
import { DEVELOPER_Z } from './batch-twentysix';
import { DEVELOPER_Y } from './batch-twentyfive';
import { DEVELOPER_X } from './batch-twentyfour';
import { DEVELOPER_W } from './batch-twentythree';
import { DEVELOPER_V } from './batch-twentytwo';
import { DEVELOPER_U } from './batch-twentyone';
import { DEVELOPER_T } from './batch-twenty';
import { DEVELOPER_S } from './batch-nineteen';
import { DEVELOPER_R } from './batch-eighteen';
import { DEVELOPER_Q } from './batch-seventeen';
import { DEVELOPER_P } from './batch-sixteen';
import { DEVELOPER_O } from './batch-fifteen';
import { DEVELOPER_N } from './batch-fourteen';
import { DEVELOPER_M } from './batch-thirteen';
import { DEVELOPER_L } from './batch-twelve';
import { DEVELOPER_K } from './batch-eleven';
import { DEVELOPER_J } from './batch-ten';
import { DEVELOPER_I } from './batch-nine';
import { DEVELOPER_H } from './batch-eight';
import { DEVELOPER_G } from './batch-seven';
import { DEVELOPER_F } from './batch-six';
import { DEVELOPER_E } from './batch-five';
import { DEVELOPER_D } from './batch-four';
import { DEVELOPER_C } from './batch-three';
import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';
import { DEVELOPER_B } from './developer-b';

const T = makeTool('developer');
const code = (value: string, label = 'Result', rows = 8): Block => text(value, { label, mono: true, rows });
const utf8 = (s: string): number[] => [...new TextEncoder().encode(s)];
const hex = (bytes: number[]): string => bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
const rotl = (x: number, n: number): number => (x << n) | (x >>> (32 - n));
const rotr = (x: number, n: number): number => (x >>> n) | (x << (32 - n));

export function md5(bytes: number[]): string {
  const K = Array.from({ length: 64 }, (_x, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const msg = [...bytes, 0x80];
  while (msg.length % 64 !== 56) msg.push(0);
  const bitLen = bytes.length * 8;
  for (let i = 0; i < 8; i++) msg.push(i < 4 ? (bitLen >>> (8 * i)) & 255 : (Math.floor(bitLen / 2 ** 32) >>> (8 * (i - 4))) & 255);
  let [a0, b0, c0, d0] = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
  for (let off = 0; off < msg.length; off += 64) {
    const M = Array.from(
      { length: 16 },
      (_x, i) => msg[off + 4 * i] | (msg[off + 4 * i + 1] << 8) | (msg[off + 4 * i + 2] << 16) | (msg[off + 4 * i + 3] << 24),
    );
    let [A, B, C, D] = [a0, b0, c0, d0];
    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) [F, g] = [(B & C) | (~B & D), i];
      else if (i < 32) [F, g] = [(D & B) | (~D & C), (5 * i + 1) % 16];
      else if (i < 48) [F, g] = [B ^ C ^ D, (3 * i + 5) % 16];
      else [F, g] = [C ^ (B | ~D), (7 * i) % 16];
      F = (F + A + K[i] + M[g]) | 0;
      A = D;
      D = C;
      C = B;
      B = (B + rotl(F, S[(i >> 4) * 4 + (i % 4)])) | 0;
    }
    a0 = (a0 + A) | 0;
    b0 = (b0 + B) | 0;
    c0 = (c0 + C) | 0;
    d0 = (d0 + D) | 0;
  }
  return [a0, b0, c0, d0].map((w) => hex([w & 255, (w >>> 8) & 255, (w >>> 16) & 255, (w >>> 24) & 255])).join('');
}

function pad64(bytes: number[]): number[] {
  const m = [...bytes, 0x80];
  while (m.length % 64 !== 56) m.push(0);
  const bits = bytes.length * 8;
  const hi = Math.floor(bits / 2 ** 32);
  for (const w of [hi, bits >>> 0]) m.push((w >>> 24) & 255, (w >>> 16) & 255, (w >>> 8) & 255, w & 255);
  return m;
}
const words32 = (m: number[], off: number): number[] =>
  Array.from({ length: 16 }, (_x, i) => (m[off + 4 * i] << 24) | (m[off + 4 * i + 1] << 16) | (m[off + 4 * i + 2] << 8) | m[off + 4 * i + 3]);
const hex32 = (ws: number[]): string => ws.map((w) => (w >>> 0).toString(16).padStart(8, '0')).join('');

export function sha1(bytes: number[]): string {
  const m = pad64(bytes);
  let [h0, h1, h2, h3, h4] = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476, 0xc3d2e1f0 | 0];
  for (let off = 0; off < m.length; off += 64) {
    const w = words32(m, off);
    for (let i = 16; i < 80; i++) w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    let [a, b, c, d, e] = [h0, h1, h2, h3, h4];
    for (let i = 0; i < 80; i++) {
      const [F, k] =
        i < 20
          ? [(b & c) | (~b & d), 0x5a827999]
          : i < 40
            ? [b ^ c ^ d, 0x6ed9eba1]
            : i < 60
              ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc | 0]
              : [b ^ c ^ d, 0xca62c1d6 | 0];
      const t = (rotl(a, 5) + F + e + k + w[i]) | 0;
      [e, d, c, b, a] = [d, c, rotl(b, 30), a, t];
    }
    [h0, h1, h2, h3, h4] = [(h0 + a) | 0, (h1 + b) | 0, (h2 + c) | 0, (h3 + d) | 0, (h4 + e) | 0];
  }
  return hex32([h0, h1, h2, h3, h4]);
}

const K256 = (() => {
  const primes: number[] = [];
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
  return primes.map((p) => Math.floor((Math.cbrt(p) % 1) * 2 ** 32) >>> 0);
})();
const H256 = (() => {
  const primes: number[] = [];
  for (let n = 2; primes.length < 8; n++) if (primes.every((p) => n % p)) primes.push(n);
  return primes.map((p) => Math.floor((Math.sqrt(p) % 1) * 2 ** 32) >>> 0);
})();

export function sha256(bytes: number[]): string {
  const m = pad64(bytes);
  const h = [...H256];
  for (let off = 0; off < m.length; off += 64) {
    const w = words32(m, off);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f2, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f2) ^ (~e & g);
      const t1 = (hh + S1 + ch + K256[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      [hh, g, f2, e, d, c, b, a] = [g, f2, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
    }
    [a, b, c, d, e, f2, g, hh].forEach((x, i) => (h[i] = (h[i] + x) | 0));
  }
  return hex32(h);
}

const b64encode = (s: string): string => btoa(String.fromCharCode(...utf8(s)));
const b64decode = (s: string): string => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, ''));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};
const b64urlDecode = (s: string): string => b64decode(s + '='.repeat((4 - (s.length % 4)) % 4));

export const DEVELOPER: ReturnType<typeof T>[] = [
  T({
    slug: 'json-formatter',
    name: 'JSON Formatter and Validator',
    title: 'JSON Formatter and Validator: Pretty Print and Check JSON',
    desc: 'Format, indent and validate JSON in your browser, with a clear error when it is invalid. Choose the indent and sort the keys. Nothing is uploaded.',
    lead: 'Paste JSON to check that it is valid and see it neatly indented, with keys sorted if you like.',
    about:
      'The text is parsed as JSON and printed again with the indent you choose, which also proves that it is valid. Sorting keys makes two documents easy to compare. If the text is not valid JSON the tool says so and shows the message from the parser. Your data is processed on your device and never sent anywhere.',
    steps: ['Paste your JSON.', 'Choose the indent and whether to sort keys.', 'Copy the formatted result or fix the error shown.'],
    faq: [
      [
        'How do I find the error in my JSON?',
        'Read the message under the result. The usual causes are a trailing comma, single quotes instead of double quotes, an unquoted key or a missing bracket.',
      ],
      [
        'Does sorting the keys change the meaning?',
        'No. A JSON object is unordered by definition, so sorting only changes the layout. Arrays keep their order because the order of an array does matter.',
      ],
      ['Is my JSON sent to a server?', 'No. Parsing and printing happen in your browser, so API responses with private data stay on your device.'],
      [
        'Why does a big number change?',
        'Standard JSON tools read numbers as 64-bit floats, so integers beyond 9007199254740991 lose precision. Keep very large IDs as strings.',
      ],
    ],
    fields: [
      f.area('json', 'JSON', '{"name":"Ana","tags":["a","b"],"age":30,"address":{"city":"Lisbon","zip":"1000"}}', { rows: 8, mono: true }),
      f.select('indent', 'Indent', '2', [
        ['2', '2 spaces'],
        ['4', '4 spaces'],
        ['tab', 'Tab'],
      ]),
      f.check('sort', 'Sort keys A to Z'),
    ],
    run: (v) => {
      let data: unknown;
      try {
        data = JSON.parse(v.json);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const sortKeys = (x: unknown): unknown =>
        Array.isArray(x)
          ? x.map(sortKeys)
          : x && typeof x === 'object'
            ? Object.fromEntries(
                Object.entries(x)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([k, val]) => [k, sortKeys(val)]),
              )
            : x;
      const out = JSON.stringify(isOn(v.sort) ? sortKeys(data) : data, null, v.indent === 'tab' ? '\t' : Number(v.indent));
      return [msg('ok', 'Valid JSON.'), code(out, 'Formatted JSON', 12), stats(['Characters', `${out.length}`], ['Lines', `${out.split('\n').length}`])];
    },
    checks: [
      { includes: ['Valid JSON.', '{\n  "name": "Ana",', 'Lines: 12'] },
      { values: { json: '{"b":1,"a":2}', sort: 'true', indent: '4' }, includes: ['{\n    "a": 2,\n    "b": 1\n}'] },
      { values: { json: '{a:1}' }, includes: ['Not valid JSON'] },
    ],
    wave: 1,
    keywords: ['json pretty print', 'json validator'],
    related: ['json-minifier', 'json-to-csv', 'json-to-yaml'],
  }),
  T({
    slug: 'json-minifier',
    name: 'JSON Minifier',
    title: 'JSON Minifier: Compress JSON by Removing Whitespace',
    desc: 'Minify JSON by removing spaces and line breaks, and see how many bytes you save. Validated in your browser, nothing uploaded.',
    lead: 'Squeeze JSON onto one line and see how much smaller it became.',
    about:
      'All spaces and line breaks outside strings are removed, which shrinks a document before it is stored or sent. The JSON is parsed first, so an invalid document is reported instead of being silently mangled. The size comparison counts UTF-8 bytes, the number a network or a database really cares about.',
    steps: ['Paste your JSON.', 'Read the size saved.', 'Copy the minified line.'],
    faq: [
      [
        'Is minified JSON the same data?',
        'Yes. Only whitespace between tokens is removed. Strings, numbers and their order are exactly as before, so a parser reads both the same.',
      ],
      [
        'How much will it save?',
        'Pretty-printed JSON often shrinks by a fifth to a third. Compression on the server, such as gzip, narrows the gap, but minifying still helps.',
      ],
      [
        'Are comments allowed in JSON?',
        'No. Standard JSON has no comments, so a document that contains them is reported as invalid rather than passed through.',
      ],
      ['Can I turn it back?', 'Yes, paste the result into the JSON formatter. Minifying loses only layout, so the structure comes back in full.'],
    ],
    fields: [f.area('json', 'JSON', '{\n  "id": 7,\n  "tags": [ "a", "b" ],\n  "note": "keep  spaces in strings"\n}', { rows: 8, mono: true })],
    run: (v) => {
      let out: string;
      try {
        out = JSON.stringify(JSON.parse(v.json));
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const before = utf8(v.json).length;
      const after = utf8(out).length;
      return [code(out, 'Minified JSON', 6), stats(['Before', `${before} bytes`], ['After', `${after} bytes`], ['Saved', `${before - after} bytes`])];
    },
    checks: [
      { includes: ['{"id":7,"tags":["a","b"],"note":"keep  spaces in strings"}', 'After: 58 bytes'] },
      { values: { json: '[1,' }, includes: ['Not valid JSON'] },
    ],
    related: ['json-formatter', 'css-minifier'],
  }),
  T({
    slug: 'base64',
    name: 'Base64 Encoder and Decoder',
    title: 'Base64 Encoder and Decoder for Text, Online',
    desc: 'Encode text to Base64 or decode Base64 back to text, with full Unicode support and a URL-safe option. Runs in your browser; nothing is uploaded.',
    lead: 'Turn text into Base64 or decode Base64 back to readable text, including accents and emoji.',
    about:
      'Base64 writes any bytes using 64 safe characters, which is how binary data travels through email, JSON and URLs. Text is converted to UTF-8 first, so accented letters and emoji survive the round trip. The URL-safe variant swaps plus and slash for hyphen and underscore and can drop the equals padding.',
    steps: ['Choose encode or decode.', 'Paste your text.', 'Copy the result.'],
    faq: [
      ['Is Base64 encryption?', 'No. Anyone can decode it, so it hides nothing. It only makes data safe to carry through systems that expect plain text.'],
      [
        'Why does the result end in equals signs?',
        'Padding. Base64 works on groups of three bytes, and one or two equals signs fill out the last group. The URL-safe option can omit them.',
      ],
      [
        'Why does decoding fail?',
        'The text contains a character outside the Base64 alphabet or has the wrong length. Remove stray spaces or quotes, and check that it was copied whole.',
      ],
      [
        'How much larger does it make data?',
        'About a third larger: every three bytes become four characters. That is the price of carrying binary through text channels.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'encode', [
        ['encode', 'Encode to Base64'],
        ['decode', 'Decode from Base64'],
      ]),
      f.area('text', 'Text', 'Hello, World!', { rows: 5 }),
      f.check('urlsafe', 'URL-safe, no padding'),
    ],
    run: (v) => {
      try {
        if (v.mode === 'decode') return [code(b64decode(v.text), 'Decoded text', 6)];
        let s = b64encode(v.text);
        if (isOn(v.urlsafe)) s = s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return [code(s, 'Base64', 6)];
      } catch {
        return [msg('error', 'That is not valid Base64 text. Check for stray characters and that it was copied in full.')];
      }
    },
    checks: [
      { includes: ['SGVsbG8sIFdvcmxkIQ=='] },
      { values: { mode: 'decode', text: 'SGVsbG8sIFdvcmxkIQ==' }, includes: ['Hello, World!'] },
      { values: { text: 'é€', urlsafe: 'true' }, includes: ['w6nigqw'] },
      { values: { mode: 'decode', text: '***' }, includes: ['not valid Base64'] },
    ],
    wave: 1,
    related: ['url-encoder', 'hash-generator', 'jwt-decoder'],
  }),
  T({
    slug: 'url-encoder',
    name: 'URL Encoder and Decoder',
    title: 'URL Encoder and Decoder: Percent-Encode Text for Links',
    desc: 'Percent-encode text for use in a URL or decode a percent-encoded string back to readable text. Full Unicode support, nothing uploaded.',
    lead: 'Encode text so it is safe inside a URL, or decode %20-style text back to plain words.',
    about:
      'URLs may contain only a limited set of characters, so spaces, accents and symbols are written as a percent sign and two hex digits of their UTF-8 bytes. Component mode encodes everything unsafe, which suits a single query value. Full URL mode leaves the structure characters such as slashes and question marks alone.',
    steps: ['Choose encode or decode.', 'Pick component or full URL mode.', 'Copy the result.'],
    faq: [
      [
        'When should I encode a whole URL?',
        'Rarely. Encode each value on its own, then join them. Encoding a finished URL in component mode would also escape its slashes and colons and break it.',
      ],
      [
        'What is the difference between the two modes?',
        'Component mode escapes reserved characters such as ?, & and =. Full URL mode keeps them, so only spaces and non-ASCII characters change.',
      ],
      [
        'Why is a space sometimes a plus?',
        'In form data a space is written as a plus. In the rest of a URL it is %20. This tool uses %20, which is correct everywhere.',
      ],
      [
        'Why does decoding fail?',
        'A percent sign must be followed by two hex digits. A stray % in the text, such as 100% sure, makes the string invalid to decode.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'encode', [
        ['encode', 'Encode'],
        ['decode', 'Decode'],
      ]),
      f.select('scope', 'Mode', 'component', [
        ['component', 'Component (a single value)'],
        ['full', 'Full URL (keep structure)'],
      ]),
      f.area('text', 'Text', 'a b&c=d/é', { rows: 4 }),
    ],
    run: (v) => {
      try {
        const out =
          v.mode === 'decode'
            ? v.scope === 'full'
              ? decodeURI(v.text)
              : decodeURIComponent(v.text)
            : v.scope === 'full'
              ? encodeURI(v.text)
              : encodeURIComponent(v.text);
        return [code(out, 'Result', 5)];
      } catch {
        return [msg('error', 'That text cannot be decoded. A percent sign must be followed by two hex digits.')];
      }
    },
    checks: [
      { includes: ['a%20b%26c%3Dd%2F%C3%A9'] },
      { values: { scope: 'full' }, includes: ['a%20b&c=d/%C3%A9'] },
      { values: { mode: 'decode', text: '%C3%A9%20x' }, includes: ['é x'] },
      { values: { mode: 'decode', text: '100%' }, includes: ['cannot be decoded'] },
    ],
    related: ['base64', 'url-parser', 'query-string-parser'],
  }),
  T({
    slug: 'html-entities',
    name: 'HTML Entity Encoder and Decoder',
    title: 'HTML Entity Encoder and Decoder: Escape and Unescape HTML',
    desc: 'Escape special characters as HTML entities or turn entities like &amp; and &#169; back into characters. Free, private and instant.',
    lead: 'Escape characters such as < and & for safe use in HTML, or decode entities back to text.',
    about:
      'Five characters have special meaning in HTML: the less-than and greater-than signs, the ampersand and the two quote marks. Escaping them stops a browser treating text as markup, which is the first defence against injected tags. Decoding handles named entities, decimal references like &#169; and hex references like &#xA9;.',
    steps: ['Choose escape or unescape.', 'Paste your text.', 'Copy the result.'],
    faq: [
      [
        'Why escape HTML?',
        'So that text shown on a page is treated as text and not as tags. Escaping user input before display prevents a whole class of cross-site scripting bugs.',
      ],
      [
        'Which characters are escaped?',
        'The ampersand, less-than, greater-than, double quote and single quote. Accented letters and emoji are left alone because UTF-8 pages show them fine.',
      ],
      [
        'Which entities does decoding know?',
        'The common named ones, such as &nbsp;, &copy; and &euro;, plus any numeric reference in decimal or hex. Rare names are left as they are.',
      ],
      [
        'Is escaping enough for security?',
        "For text between tags, yes. Inside attributes, scripts and URLs you need rules for that context too, so use your framework's own escaping.",
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'escape', [
        ['escape', 'Escape'],
        ['unescape', 'Unescape'],
      ]),
      f.area('text', 'Text', '<a href="x">Tom & Jerry\'s</a>', { rows: 5, mono: true }),
    ],
    run: (v) => {
      const named: Record<string, string> = {
        amp: '&',
        lt: '<',
        gt: '>',
        quot: '"',
        apos: "'",
        nbsp: '\u00a0',
        copy: '©',
        reg: '®',
        euro: '€',
        pound: '£',
        hellip: '…',
        mdash: '—',
        ndash: '–',
        trade: '™',
      };
      const out =
        v.mode === 'unescape'
          ? v.text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
              if (e[0] === '#') {
                const cp = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
                return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
              }
              return named[e.toLowerCase()] ?? m;
            })
          : v.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      return [code(out, 'Result', 5)];
    },
    checks: [
      { includes: ['&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;'] },
      { values: { mode: 'unescape', text: '&lt;b&gt; &#169; &#xA9; &euro; &unknown;' }, includes: ['<b> © © € &unknown;'] },
    ],
    related: ['strip-html-tags', 'url-encoder'],
  }),
  T({
    slug: 'hash-generator',
    name: 'Hash Generator (MD5, SHA-1, SHA-256)',
    title: 'Hash Generator: MD5, SHA-1 and SHA-256 of Any Text',
    desc: 'Calculate the MD5, SHA-1 and SHA-256 hash of any text, instantly and in your browser. Nothing is uploaded, and results update as you type.',
    lead: 'Type or paste text to get its MD5, SHA-1 and SHA-256 hashes at once.',
    about:
      'A hash is a fixed-length fingerprint of data: the same text always gives the same hash, and the smallest change gives a completely different one. Use it to compare files and strings or to check a download. MD5 and SHA-1 are broken for security, so use SHA-256 where it matters; never hash passwords with them.',
    steps: ['Type or paste your text.', 'Read the three hashes.', 'Copy the one you need.'],
    faq: [
      [
        'Which hash should I use?',
        'SHA-256 for anything security related. MD5 and SHA-1 still work for spotting accidental changes, but attackers can make two inputs share them.',
      ],
      [
        'Can a hash be reversed?',
        'Not by calculation, but short or common inputs can be found by trying guesses. That is why passwords need a slow, salted scheme such as bcrypt or Argon2.',
      ],
      [
        'Why does one extra space change everything?',
        'Hash functions are built so that any change to the input flips about half the output bits. That is what makes them good fingerprints.',
      ],
      ['Is the text sent anywhere?', 'No. The hashes are calculated by code on this page, so private text never leaves your device.'],
    ],
    fields: [f.area('text', 'Text', 'abc', { rows: 5 })],
    run: (v) => {
      const b = utf8(v.text);
      return [
        {
          kind: 'table',
          head: ['Algorithm', 'Hash'],
          rows: [
            ['MD5', md5(b)],
            ['SHA-1', sha1(b)],
            ['SHA-256', sha256(b)],
          ],
        },
        stats(['Input bytes', `${b.length}`]),
      ];
    },
    checks: [
      {
        includes: [
          'MD5\t900150983cd24fb0d6963f7d28e17f72',
          'SHA-1\ta9993e364706816aba3e25717850c26c9cd0d89d',
          'SHA-256\tba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
        ],
      },
      {
        values: { text: '' },
        includes: ['MD5\td41d8cd98f00b204e9800998ecf8427e', 'SHA-256\te3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
      },
      { values: { text: 'hello' }, includes: ['5d41402abc4b2a76b9719d911017c592', 'aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d'] },
    ],
    wave: 1,
    keywords: ['md5 generator', 'sha256 generator'],
    related: ['base64', 'password-generator'],
  }),
  T({
    slug: 'jwt-decoder',
    name: 'JWT Decoder',
    title: 'JWT Decoder: Read the Header and Claims of a Token',
    desc: 'Decode a JSON Web Token to see its header and payload, with issue and expiry times shown as dates. Decoded in your browser, never uploaded.',
    lead: 'Paste a JWT to read its header and claims, and see when it was issued and when it expires.',
    about:
      'A JWT has three parts joined by dots: a header, a payload of claims and a signature. The first two are only Base64URL-encoded JSON, so anyone can read them; this tool does so and turns time claims such as exp and iat into dates. It does not verify the signature, which needs the secret or public key.',
    steps: ['Paste the token.', 'Read the header and claims.', 'Check the dates for expiry.'],
    faq: [
      [
        'Does this verify the token?',
        'No. It only decodes. Anyone can edit a payload, so never trust a token until your server has checked its signature with the right key.',
      ],
      [
        'Is it safe to paste a real token?',
        'It stays in your browser, but a live token is a credential. Prefer expired or test tokens, and revoke any real one you pasted somewhere unsafe.',
      ],
      [
        'What are iat, exp and nbf?',
        'Issued at, expires at and not valid before, all in seconds since 1 January 1970 UTC. The table here shows them as dates.',
      ],
      [
        'Why does decoding fail?',
        'A JWT needs three dot-separated parts with valid Base64URL JSON in the first two. A truncated token or an extra quote usually breaks it.',
      ],
    ],
    fields: [
      f.area(
        'jwt',
        'Token',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        { rows: 5, mono: true },
      ),
    ],
    run: (v) => {
      const parts = v.jwt.trim().split('.');
      if (parts.length !== 3) return [msg('error', 'A JWT has three parts separated by dots.')];
      let header: Record<string, unknown>;
      let payload: Record<string, unknown>;
      try {
        header = JSON.parse(b64urlDecode(parts[0]));
        payload = JSON.parse(b64urlDecode(parts[1]));
      } catch {
        return [msg('error', 'The header or payload is not valid Base64URL JSON.')];
      }
      const dates = (['iat', 'nbf', 'exp'] as const)
        .filter((k) => typeof payload[k] === 'number')
        .map((k) => [k, new Date((payload[k] as number) * 1000).toISOString()]);
      return [
        code(JSON.stringify(header, null, 2), 'Header', 5),
        code(JSON.stringify(payload, null, 2), 'Payload', 8),
        ...(dates.length ? [{ kind: 'table', head: ['Claim', 'Date (UTC)'], rows: dates } as Block] : []),
        msg('info', 'The signature was not checked.'),
      ];
    },
    checks: [
      { includes: ['"alg": "HS256"', '"name": "John Doe"', 'iat\t2018-01-18T01:30:22.000Z', 'not checked'] },
      { values: { jwt: 'a.b' }, includes: ['three parts'] },
    ],
    wave: 1,
    related: ['base64', 'json-formatter', 'unix-timestamp'],
  }),
  T({
    slug: 'unix-timestamp',
    name: 'Unix Timestamp Converter',
    title: 'Unix Timestamp Converter: Epoch Time to Date and Back',
    desc: 'Convert a Unix timestamp in seconds or milliseconds to a readable date, or a date to a timestamp. Shows UTC, ISO 8601 and your local time.',
    lead: 'Turn epoch time into a date and a date into epoch time, in seconds or milliseconds.',
    about:
      'A Unix timestamp counts the seconds since 1 January 1970 at 00:00 UTC. Paste one and the tool works out whether it is in seconds or milliseconds from its size, then shows the date in UTC, as an ISO 8601 string and in your local time zone. Enter a date to get the timestamp back.',
    steps: ['Paste a timestamp or a date.', 'Read the conversions.', 'Copy the format you need.'],
    faq: [
      [
        'How does it tell seconds from milliseconds?',
        'By size. A value of 100 billion or more is read as milliseconds, since that many seconds would be in the year 5138.',
      ],
      [
        'What is the Unix epoch?',
        'The starting point of Unix time: 1 January 1970 at midnight UTC. A timestamp is the number of seconds since then, ignoring leap seconds.',
      ],
      [
        'What happens in 2038?',
        'Systems that store the time as a signed 32-bit number overflow on 19 January 2038. Modern systems use 64 bits and are not affected.',
      ],
      [
        'What date formats can I enter?',
        'ISO style such as 2026-12-25 or 2026-12-25T10:30:00Z. Without a time zone, the date is read in UTC so the result is the same everywhere.',
      ],
    ],
    fields: [f.text('input', 'Timestamp or date', '1700000000', { hint: 'For example 1700000000, 1700000000000 or 2026-12-25T10:30:00Z' })],
    run: (v) => {
      const raw = v.input.trim();
      let ms: number;
      if (/^-?\d+(\.\d+)?$/.test(raw)) ms = Math.abs(Number(raw)) >= 1e11 ? Number(raw) : Number(raw) * 1000;
      else {
        const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00Z` : /(Z|[+-]\d{2}:?\d{2})$/.test(raw) ? raw : `${raw}Z`;
        ms = Date.parse(iso);
      }
      if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) return [msg('error', 'Enter a Unix timestamp or a date such as 2026-12-25T10:30:00Z.')];
      const d = new Date(ms);
      return [
        {
          kind: 'table',
          head: ['Format', 'Value'],
          rows: [
            ['Seconds', String(Math.floor(ms / 1000))],
            ['Milliseconds', String(Math.floor(ms))],
            ['ISO 8601 (UTC)', d.toISOString()],
            ['UTC', d.toUTCString()],
            ['Your local time', d.toLocaleString()],
          ],
        },
      ];
    },
    checks: [
      { includes: ['Seconds\t1700000000', 'Milliseconds\t1700000000000', 'ISO 8601 (UTC)\t2023-11-14T22:13:20.000Z', 'UTC\tTue, 14 Nov 2023 22:13:20 GMT'] },
      { values: { input: '2026-12-25' }, includes: ['Seconds\t1798156800'] },
      { values: { input: 'soon' }, includes: ['Enter a Unix timestamp'] },
    ],
    wave: 1,
    related: ['jwt-decoder', 'time-zone-converter'],
  }),
  T({
    slug: 'regex-tester',
    name: 'Regex Tester',
    title: 'Regex Tester: Test Regular Expressions With Live Matches',
    desc: 'Test a regular expression against your text, see every match, its position and capture groups. JavaScript flavour, run in your browser.',
    lead: 'Try a regular expression on sample text and see each match and its capture groups.',
    about:
      'Enter a pattern, choose flags and paste text. Every match is listed with its position and any capture groups, so you can see exactly what the pattern grabs. The engine is the one in your browser (JavaScript), so a pattern that works here will work in your web code, though other languages differ in small ways.',
    steps: ['Type your pattern.', 'Set the flags you need.', 'Paste text and read the matches.'],
    faq: [
      [
        'Which regex flavour is it?',
        'JavaScript, the same engine as your browser. Most basics are shared with other languages, but lookbehind, named groups and flags can differ elsewhere.',
      ],
      [
        'What do the flags do?',
        'g finds all matches, i ignores case, m makes ^ and $ match at each line, s lets a dot match a newline, and u turns on full Unicode support.',
      ],
      [
        'Why do I get no matches?',
        'Check the escapes and the flags. A dot needs a backslash to match a literal dot, and without the i flag, case must match exactly.',
      ],
      [
        'Can a pattern freeze the page?',
        'Yes. Nested repeats can take exponential time on some inputs. Results here are capped at one thousand matches, but a bad pattern can still be slow.',
      ],
    ],
    fields: [
      f.text('pattern', 'Pattern', '(\\w+)@(\\w+)\\.com', { mono: true }),
      f.text('flags', 'Flags', 'g', { hint: 'g i m s u' }),
      f.area('text', 'Text', 'ana@example.com, ben@mail.com', { rows: 5 }),
    ],
    run: (v) => {
      let re: RegExp;
      try {
        re = new RegExp(v.pattern, v.flags.includes('g') ? v.flags : `${v.flags}g`);
      } catch (e) {
        return [msg('error', `Invalid pattern: ${(e as Error).message}`)];
      }
      const rows: string[][] = [];
      for (const m of v.text.matchAll(re)) {
        rows.push([
          m[0],
          String(m.index ?? 0),
          m
            .slice(1)
            .map((g) => g ?? '')
            .join(' | '),
        ]);
        if (rows.length >= 1000 || m[0] === '') break;
      }
      return [
        stats(['Matches', `${rows.length}`]),
        ...(rows.length ? [{ kind: 'table', head: ['Match', 'Position', 'Groups'], rows } as Block] : [msg('info', 'No matches.')]),
      ];
    },
    checks: [
      { includes: ['Matches: 2', 'ana@example.com\t0\tana | example', 'ben@mail.com\t17\tben | mail'] },
      { values: { pattern: '(' }, includes: ['Invalid pattern'] },
      { values: { pattern: '\\d+', text: 'a1 b22 c333' }, includes: ['Matches: 3', '333\t8'] },
    ],
    wave: 1,
    related: ['find-replace', 'text-diff'],
  }),
  T({
    slug: 'url-parser',
    name: 'URL Parser',
    title: 'URL Parser: Split a Web Address Into Its Parts',
    desc: 'Break a URL into protocol, host, port, path, query and fragment, with each query parameter decoded in a table. Runs in your browser.',
    lead: 'Paste a web address to see its protocol, host, path, query parameters and fragment.',
    about:
      'A URL has several parts: the scheme, optional credentials, the host and port, the path, the query string after a question mark and a fragment after a hash. The parser separates them and decodes each query parameter, so you can spot a wrong host or a mangled parameter in a long link at a glance.',
    steps: ['Paste the full URL, including https://.', 'Read the parts.', 'Check the decoded query parameters.'],
    faq: [
      [
        'Do I need to include https://?',
        'Yes. Without a scheme, a string such as example.com/page cannot be told apart from a path, so the parser needs the protocol.',
      ],
      [
        'What is the origin?',
        'The scheme, host and port together. Browsers use it to decide what a page may read, which is the basis of the same-origin policy.',
      ],
      ['Why does the port sometimes show blank?', 'Default ports (80 for http, 443 for https) are left out because they are implied by the scheme.'],
      [
        'Are query parameters decoded?',
        'Yes. %20 and plus signs become spaces, so you see the values the server will see. Repeated names are listed separately.',
      ],
    ],
    fields: [f.text('url', 'URL', 'https://user@example.com:8080/a/b?x=1&y=two%20words#top')],
    run: (v) => {
      let u: URL;
      try {
        u = new URL(v.url.trim());
      } catch {
        return [msg('error', 'That is not a complete URL. Include the scheme, for example https://.')];
      }
      const params = [...u.searchParams.entries()].map(([k, val]) => [k, val]);
      return [
        {
          kind: 'table',
          head: ['Part', 'Value'],
          rows: [
            ['Protocol', u.protocol],
            ['Username', u.username],
            ['Host', u.hostname],
            ['Port', u.port],
            ['Path', u.pathname],
            ['Query', u.search],
            ['Fragment', u.hash],
            ['Origin', u.origin],
          ],
        },
        ...(params.length ? [{ kind: 'table', head: ['Parameter', 'Value'], rows: params } as Block] : []),
      ];
    },
    checks: [
      { includes: ['Protocol\thttps:', 'Host\texample.com', 'Port\t8080', 'Path\t/a/b', 'Fragment\t#top', 'y\ttwo words'] },
      { values: { url: 'example.com' }, includes: ['not a complete URL'] },
    ],
    related: ['query-string-parser', 'url-encoder'],
  }),
  T({
    slug: 'query-string-parser',
    name: 'Query String Parser',
    title: 'Query String Parser: Decode URL Parameters Into a Table',
    desc: 'Paste a query string or a full URL and see every parameter decoded in a table, plus the same data as JSON. Free and private.',
    lead: 'Turn a query string like a=1&b=two into a clean table of names and values.',
    about:
      'The part of a URL after the question mark carries parameters as name and value pairs joined by ampersands. This tool decodes the percent signs and plus signs, lists each pair in order and also shows the same data as JSON. Names that repeat are kept as lists, which is how many servers read them.',
    steps: ['Paste the query string or the whole URL.', 'Read the table.', 'Copy the JSON if you need it in code.'],
    faq: [
      ['Can I paste the whole URL?', 'Yes. Everything before the question mark and after a hash is ignored, and only the query part is read.'],
      ['How are repeated names shown?', 'In order in the table, and as an array in the JSON. For example a=1&a=2 becomes "a": ["1", "2"].'],
      ['What does a plus sign mean?', 'In a query string it stands for a space, a habit from HTML forms. A real plus sign is written %2B.'],
      [
        'What if a parameter has no value?',
        'It is listed with an empty value. A name with no equals sign, such as debug, is treated as having an empty string.',
      ],
    ],
    fields: [f.area('qs', 'Query string or URL', 'https://example.com/search?q=red+shoes&size=9&size=10&sale', { rows: 3, mono: true })],
    run: (v) => {
      const q = v.qs.includes('?') ? v.qs.slice(v.qs.indexOf('?') + 1).split('#')[0] : v.qs.replace(/^\?/, '').split('#')[0];
      const params = [...new URLSearchParams(q).entries()];
      if (!params.length) return [msg('info', 'No parameters found.')];
      const obj: Record<string, string | string[]> = {};
      for (const [k, val] of params) obj[k] = k in obj ? [...([] as string[]).concat(obj[k]), val] : val;
      return [
        stats(['Parameters', `${params.length}`]),
        { kind: 'table', head: ['Name', 'Value'], rows: params.map(([k, val]) => [k, val]) },
        code(JSON.stringify(obj, null, 2), 'As JSON', 8),
      ];
    },
    checks: [{ includes: ['Parameters: 4', 'q\tred shoes', 'size\t10', '"size": [', 'sale\t'] }, { values: { qs: '' }, includes: ['No parameters'] }],
    related: ['url-parser', 'url-encoder'],
  }),
  T({
    slug: 'css-minifier',
    name: 'CSS Minifier',
    title: 'CSS Minifier: Compress CSS and See the Bytes Saved',
    desc: 'Minify CSS by removing comments, spaces and the last semicolon in each rule, and see the size saved. Runs in your browser, nothing uploaded.',
    lead: 'Shrink a stylesheet by removing comments and whitespace, and see how many bytes it saved.',
    about:
      'Comments, line breaks and extra spaces are removed, along with the final semicolon before a closing brace, which makes the stylesheet smaller and faster to download. Content inside quotes is left as it is. This is a safe, simple minifier; build tools can go further by merging rules, but this is enough for a quick snippet.',
    steps: ['Paste your CSS.', 'Read the size saved.', 'Copy the minified CSS.'],
    faq: [
      [
        'Is minified CSS safe?',
        'Yes. Only comments and whitespace that browsers ignore are removed, and spaces that matter, such as in descendant selectors, are kept as one space.',
      ],
      ['Does it change my selectors?', 'No. Names, values and the order of rules stay exactly as written, so the page looks identical.'],
      [
        'How much will I save?',
        'Hand-written stylesheets often shrink by a quarter to a half before compression. Server compression narrows the gain but does not remove it.',
      ],
      ['Should I keep the original?', 'Yes. Edit the readable file and minify as a build step, since a minified file is hard to maintain by hand.'],
    ],
    fields: [
      f.area('css', 'CSS', '/* header */\n.nav {\n  color: #333;\n  margin: 0 auto;\n}\n\n.nav a:hover { text-decoration: underline; }', {
        rows: 8,
        mono: true,
      }),
    ],
    run: (v) => {
      const strings: string[] = [];
      const out = v.css
        .replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g, (m) => `\u0000${strings.push(m) - 1}\u0000`)
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s+/g, ' ')
        .replace(/\s*([{};:,>~])\s*/g, '$1')
        .replace(/;}/g, '}')
        .trim()
        // eslint-disable-next-line no-control-regex
        .replace(/\u0000(\d+)\u0000/g, (_m, i: string) => strings[Number(i)]);
      const before = utf8(v.css).length;
      const after = utf8(out).length;
      return [code(out, 'Minified CSS', 6), stats(['Before', `${before} bytes`], ['After', `${after} bytes`], ['Saved', `${before - after} bytes`])];
    },
    checks: [
      { includes: ['.nav{color:#333;margin:0 auto}.nav a:hover{text-decoration:underline}'] },
      { values: { css: 'a::after{content:"a  b"}' }, includes: ['content:"a  b"'] },
    ],
    related: ['json-minifier', 'color-converter'],
  }),
  T({
    slug: 'color-converter',
    name: 'Color Converter',
    title: 'Color Converter: Hex to RGB to HSL and Back',
    desc: 'Convert colours between hex, RGB and HSL, with a live swatch. Type any one format and get the others. Free, private and instant.',
    lead: 'Type a colour as hex, RGB or HSL and get all three, with a swatch to check it.',
    about:
      'Colours on screens are mixtures of red, green and blue light, written in hex for the web, as three 0 to 255 numbers in RGB, or as hue, saturation and lightness in HSL, which is easier to adjust by eye. Type any one form and the other two are calculated. Short hex like #f80 is expanded to the full six digits.',
    steps: ['Type a colour in any format.', 'Check the swatch.', 'Copy the format you need.'],
    faq: [
      ['What formats can I type?', 'Hex such as #ff8000 or #f80, RGB such as rgb(255, 128, 0) or plain 255,128,0, and HSL such as hsl(30, 100%, 50%).'],
      ['What does #f80 mean?', 'A short hex code where each digit is doubled, so #f80 is the same as #ff8800. It works only when every pair has equal digits.'],
      [
        'Why is HSL useful?',
        'Changing lightness or saturation gives a lighter or duller version of the same hue, which is hard to do by editing red, green and blue values.',
      ],
      [
        'Are the conversions exact?',
        'RGB and hex are exact. HSL is rounded to whole numbers, so converting back may differ from the original by one step in a channel.',
      ],
    ],
    fields: [f.text('color', 'Colour', '#ff8000')],
    run: (v) => {
      const s = v.color.trim().toLowerCase();
      let rgb: number[] | null = null;
      let m: RegExpExecArray | null;
      if ((m = /^#?([0-9a-f]{3})$/.exec(s))) rgb = [...m[1]].map((c) => parseInt(c + c, 16));
      else if ((m = /^#?([0-9a-f]{6})$/.exec(s))) rgb = [0, 2, 4].map((i) => parseInt(m![1].slice(i, i + 2), 16));
      else if ((m = /^(?:rgb\()?\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)?$/.exec(s)) && m.slice(1, 4).every((x) => Number(x) <= 255))
        rgb = m.slice(1, 4).map(Number);
      else if ((m = /^hsl\(\s*(\d{1,3})\s*,?\s*(\d{1,3})%\s*,?\s*(\d{1,3})%\s*\)$/.exec(s))) {
        const [h, sat, l] = [Number(m[1]) % 360, Number(m[2]) / 100, Number(m[3]) / 100];
        const a = sat * Math.min(l, 1 - l);
        const k = (n: number): number => l - a * Math.max(-1, Math.min(((n + h / 30) % 12) - 3, 9 - ((n + h / 30) % 12), 1));
        rgb = [k(0), k(8), k(4)].map((x) => Math.round(x * 255));
      }
      if (!rgb) return [msg('error', 'Enter a colour such as #ff8000, rgb(255, 128, 0) or hsl(30, 100%, 50%).')];
      const [r, g, b] = rgb.map((x) => x / 255);
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      const l = (mx + mn) / 2;
      const d = mx - mn;
      const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
      let h = 0;
      if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      const hexs = `#${rgb.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
      return [
        { kind: 'swatch', color: hexs, label: hexs },
        {
          kind: 'table',
          head: ['Format', 'Value'],
          rows: [
            ['Hex', hexs],
            ['RGB', `rgb(${rgb.join(', ')})`],
            ['HSL', `hsl(${Math.round(h * 60)}, ${Math.round(sat * 100)}%, ${Math.round(l * 100)}%)`],
          ],
        },
      ];
    },
    checks: [
      { includes: ['Hex\t#ff8000', 'RGB\trgb(255, 128, 0)', 'HSL\thsl(30, 100%, 50%)'] },
      { values: { color: '#f80' }, includes: ['Hex\t#ff8800'] },
      { values: { color: 'hsl(0, 100%, 50%)' }, includes: ['Hex\t#ff0000'] },
      { values: { color: 'blue-ish' }, includes: ['Enter a colour'] },
    ],
    wave: 1,
    related: ['random-color-generator', 'contrast-checker'],
  }),
  T({
    slug: 'http-status-codes',
    name: 'HTTP Status Codes',
    title: 'HTTP Status Codes: What 200, 301, 404 and 500 Mean',
    desc: 'Look up HTTP status codes by number or word, with a plain meaning for each and when to use it. Filter the list as you type.',
    lead: 'Search the common HTTP status codes and read what each one means and when it is used.',
    about:
      'Every response from a web server begins with a three-digit status code. The first digit gives the class: 2 for success, 3 for a redirect, 4 for a fault on the client side and 5 for a fault on the server side. Type a number or a word to filter the list, for example 404 or redirect.',
    steps: ['Type a code or a word.', 'Read the meaning.', 'Use the right code in your own site or API.'],
    faq: [
      [
        'What is the difference between 301 and 302?',
        '301 says a page moved for good, and search engines pass on its ranking. 302 says the move is temporary, so the old address stays the main one.',
      ],
      [
        'When should I use 404 and when 410?',
        '404 means not found, with no promise either way. 410 says the page is gone for good, which tells search engines to drop it sooner.',
      ],
      [
        'What does 429 mean?',
        'Too many requests. The client sent more than the server allows in a period, and should wait for the time given in the Retry-After header.',
      ],
      [
        'Is a 500 error my fault?',
        'If you are a visitor, no: 5xx errors come from the server. If you run the site, check the server logs for the exception behind it.',
      ],
    ],
    fields: [f.text('q', 'Search', '', { hint: 'For example 404, redirect or cache' })],
    run: (v) => {
      const all: [string, string, string][] = [
        ['200', 'OK', 'The request worked and the response holds the result.'],
        ['201', 'Created', 'A new resource was made, usually after a POST.'],
        ['204', 'No Content', 'Success, with nothing to send back, as after a delete.'],
        ['301', 'Moved Permanently', 'The address changed for good; follow the new one and update links.'],
        ['302', 'Found', 'A temporary redirect; keep using the original address.'],
        ['304', 'Not Modified', 'The cached copy is still valid, so no body is sent.'],
        ['307', 'Temporary Redirect', 'Like 302 but the method must not change.'],
        ['308', 'Permanent Redirect', 'Like 301 but the method must not change.'],
        ['400', 'Bad Request', 'The server could not understand the request, often bad syntax.'],
        ['401', 'Unauthorized', 'Login is needed or the credentials were wrong.'],
        ['403', 'Forbidden', 'The server understood but will not allow it.'],
        ['404', 'Not Found', 'Nothing exists at that address.'],
        ['405', 'Method Not Allowed', 'The address exists but not for that method, such as POST.'],
        ['408', 'Request Timeout', 'The server gave up waiting for the request.'],
        ['409', 'Conflict', 'The request clashes with the current state, such as an edit conflict.'],
        ['410', 'Gone', 'The resource was removed on purpose and will not return.'],
        ['418', "I'm a teapot", 'A joke code from an April Fools RFC; not for real use.'],
        ['422', 'Unprocessable Content', 'The request was well formed but its data failed validation.'],
        ['429', 'Too Many Requests', 'Rate limit hit; wait as the Retry-After header says.'],
        ['500', 'Internal Server Error', 'An unexpected fault on the server.'],
        ['501', 'Not Implemented', 'The server does not support the feature asked for.'],
        ['502', 'Bad Gateway', 'A gateway got a bad reply from an upstream server.'],
        ['503', 'Service Unavailable', 'The server is overloaded or down for maintenance.'],
        ['504', 'Gateway Timeout', 'A gateway timed out waiting for an upstream server.'],
      ];
      const q = v.q.trim().toLowerCase();
      const rows = all.filter((r) => !q || r.join(' ').toLowerCase().includes(q));
      return rows.length ? [{ kind: 'table', head: ['Code', 'Name', 'Meaning'], rows }] : [msg('info', 'No status code matches that search.')];
    },
    checks: [
      { includes: ['404\tNot Found\tNothing exists at that address.', '503\tService Unavailable'] },
      { values: { q: 'redirect' }, includes: ['307\tTemporary Redirect', '308\tPermanent Redirect'] },
      { values: { q: 'zzz' }, includes: ['No status code matches'] },
    ],
    related: ['url-parser', 'json-formatter'],
  }),
  T({
    slug: 'string-escape',
    name: 'String Escape and Unescape',
    title: 'String Escape and Unescape for JSON, JavaScript and CSV',
    desc: 'Escape text for use inside a JSON or JavaScript string, a CSV field or a regular expression, or reverse it. Free, private and instant.',
    lead: 'Escape quotes, backslashes and line breaks so text is safe inside code, or undo the escaping.',
    about:
      'Quotes, backslashes and line breaks have special meaning inside strings, so they must be written with an escape. Pick the context: a JSON or JavaScript string uses backslash sequences, a CSV field doubles its quotes and wraps the text, and a regular expression escapes its operator characters. Unescape reverses the first two.',
    steps: ['Choose the context.', 'Choose escape or unescape.', 'Copy the result.'],
    faq: [
      [
        'What is escaping?',
        'Writing a special character in a way that makes it ordinary text, such as \\" for a quote inside a string that is itself in quotes.',
      ],
      [
        'Do the outer quotes get added?',
        'For JSON and JavaScript, no: you get the content to place between quotes you write yourself. For CSV, the field is wrapped when needed.',
      ],
      [
        'Which characters does the regex mode escape?',
        'The operators . * + ? ^ $ { } ( ) | [ ] and the backslash, so the text matches itself literally when used in a pattern.',
      ],
      [
        'Can unescape fail?',
        'Yes. A backslash followed by an unknown letter or a broken unicode escape is not valid, and the tool reports it instead of guessing.',
      ],
    ],
    fields: [
      f.select('ctx', 'Context', 'json', [
        ['json', 'JSON or JavaScript string'],
        ['csv', 'CSV field'],
        ['regex', 'Regular expression'],
      ]),
      f.select('mode', 'Action', 'escape', [
        ['escape', 'Escape'],
        ['unescape', 'Unescape'],
      ]),
      f.area('text', 'Text', 'She said "hi"\nPath: C:\\temp', { rows: 5, mono: true }),
    ],
    run: (v) => {
      if (v.ctx === 'regex') {
        if (v.mode === 'unescape') return [code(v.text.replace(/\\([.*+?^${}()|[\]\\])/g, '$1'), 'Result', 4)];
        return [code(v.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'Result', 4)];
      }
      if (v.ctx === 'csv') {
        if (v.mode === 'unescape') return [code(/^".*"$/s.test(v.text) ? v.text.slice(1, -1).replace(/""/g, '"') : v.text, 'Result', 4)];
        return [code(/[",\n\r]/.test(v.text) ? `"${v.text.replace(/"/g, '""')}"` : v.text, 'Result', 4)];
      }
      if (v.mode === 'unescape') {
        try {
          return [code(JSON.parse(`"${v.text.replace(/(?<!\\)"/g, '\\"').replace(/\n/g, '\\n')}"`) as string, 'Result', 4)];
        } catch {
          return [msg('error', 'That text has an invalid escape sequence.')];
        }
      }
      return [code(JSON.stringify(v.text).slice(1, -1), 'Result', 4)];
    },
    checks: [
      { includes: ['She said \\"hi\\"\\nPath: C:\\\\temp'] },
      { values: { mode: 'unescape', text: 'a\\"b\\n' }, includes: ['a"b\n'] },
      { values: { ctx: 'csv', text: 'a,"b"' }, includes: ['"a,""b"""'] },
      { values: { ctx: 'regex', text: 'a.b*' }, includes: ['a\\.b\\*'] },
    ],
    related: ['json-formatter', 'find-replace', 'html-entities'],
  }),
];

export default [
  ...DEVELOPER,
  ...DEVELOPER_B,
  ...DEVELOPER_C,
  ...DEVELOPER_D,
  ...DEVELOPER_E,
  ...DEVELOPER_F,
  ...DEVELOPER_G,
  ...DEVELOPER_H,
  ...DEVELOPER_I,
  ...DEVELOPER_J,
  ...DEVELOPER_K,
  ...DEVELOPER_L,
  ...DEVELOPER_M,
  ...DEVELOPER_N,
  ...DEVELOPER_O,
  ...DEVELOPER_P,
  ...DEVELOPER_Q,
  ...DEVELOPER_R,
  ...DEVELOPER_S,
  ...DEVELOPER_T,
  ...DEVELOPER_U,
  ...DEVELOPER_V,
  ...DEVELOPER_W,
  ...DEVELOPER_X,
  ...DEVELOPER_Y,
  ...DEVELOPER_Z,
  ...DEVELOPER_AA,
  ...DEVELOPER_AB,
];
