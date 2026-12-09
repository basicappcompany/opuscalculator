import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const DEV = makeTool('developer');
const DATA = makeTool('data');
const TEXT = makeTool('text');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });

// ---------------------------------------------------------------------------------------------------------------
// SHA-256 and HMAC, written out so a JWT can be signed in a plain function. Checked against the published HS256 test token.
// ---------------------------------------------------------------------------------------------------------------
function sha256(msgBytes: number[]): number[] {
  const primes: number[] = [];
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
  const frac = (x: number): number => Math.floor((x - Math.floor(x)) * 2 ** 32);
  const K = primes.map((p) => frac(Math.cbrt(p)));
  let H = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)));
  const bytes = [...msgBytes, 0x80];
  while (bytes.length % 64 !== 56) bytes.push(0);
  const bits = msgBytes.length * 8;
  for (const x of [Math.floor(bits / 2 ** 32), bits >>> 0]) bytes.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255);
  const rotr = (x: number, n: number): number => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < bytes.length; i += 64) {
    const w: number[] = [];
    for (let j = 0; j < 16; j++) w[j] = ((bytes[i + 4 * j] << 24) | (bytes[i + 4 * j + 1] << 16) | (bytes[i + 4 * j + 2] << 8) | bytes[i + 4 * j + 3]) >>> 0;
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, g, h, k] = H;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & g) ^ (~e & h);
      const t1 = (k + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      k = h;
      h = g;
      g = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    H = H.map((x, idx) => (x + [a, b, c, d, e, g, h, k][idx]) >>> 0);
  }
  return H.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]);
}

function hmacSha256(key: number[], data: number[]): number[] {
  let k = key.length > 64 ? sha256(key) : key;
  k = [...k, ...Array<number>(64 - k.length).fill(0)];
  const inner = sha256([...k.map((x) => x ^ 0x36), ...data]);
  return sha256([...k.map((x) => x ^ 0x5c), ...inner]);
}

const utf8 = (s: string): number[] => Array.from(new TextEncoder().encode(s));
const b64 = (bytes: number[]): string => btoa(String.fromCharCode(...bytes));
const b64url = (bytes: number[]): string => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const sqlLiteral = (c: string): string => {
  const t = c.trim();
  if (t === '') return 'NULL';
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(t)) return t;
  return `'${c.trim().replace(/'/g, "''")}'`;
};

export const DEVELOPER_AB = [
  DEV({
    slug: 'jwt-generator',
    name: 'JWT Generator',
    title: 'JWT Generator: Sign a Token With HS256 in Your Browser',
    desc: 'Make a JSON Web Token from your own claims and a secret, signed with HMAC SHA-256 (HS256), for testing. Nothing leaves your browser.',
    lead: 'Enter the claims as JSON and a secret to get a signed HS256 token.',
    about:
      'A JSON Web Token is three parts joined by dots: a header, a payload of claims and a signature. For testing an API you often need a token with specific claims. Enter the payload as JSON and a secret, and the tool encodes the parts and signs them with HMAC SHA-256. Use test secrets only, since anything you paste into a page is something you should not reuse.',
    steps: ['Enter the claims as a JSON object.', 'Enter the secret used to sign the token.', 'Copy the token and test it against your API.'],
    faq: [
      [
        'Which algorithm is used?',
        'HS256, which is HMAC with SHA-256 and a shared secret. The header is fixed as {"alg":"HS256","typ":"JWT"}. Other algorithms such as RS256 need a key pair and are not offered.',
      ],
      [
        'Is it safe to paste my real secret?',
        'The signing runs in your browser and nothing is sent, but a production secret should never be pasted into any web page. Use a throwaway secret for testing.',
      ],
      [
        'How can I check the token is right?',
        'Paste the default claims and the secret your-256-bit-secret. The signature must end in Qssw5c, the value published in the JWT specification examples.',
      ],
      [
        'What are iat and exp?',
        'iat is the time the token was issued and exp the time it expires, both as seconds since 1 January 1970 UTC. Use the Unix timestamp tool to turn a date into those numbers.',
      ],
    ],
    fields: [
      f.area('p', 'Claims (JSON object)', '{"sub":"1234567890","name":"John Doe","iat":1516239022}', { rows: 4 }),
      f.text('s', 'Secret', 'your-256-bit-secret'),
    ],
    run: (v) => {
      let claims: unknown;
      try {
        claims = JSON.parse(v.p);
      } catch {
        return [msg('error', 'The claims are not valid JSON. Write an object such as {"sub":"123"}.')];
      }
      if (claims === null || typeof claims !== 'object' || Array.isArray(claims)) return [msg('error', 'The claims must be a JSON object, in curly braces.')];
      if (v.s === '') return [msg('error', 'Enter a secret to sign with.')];
      const head = b64url(utf8(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
      const body = b64url(utf8(JSON.stringify(claims)));
      const sig = b64url(hmacSha256(utf8(v.s), utf8(`${head}.${body}`)));
      return [out(`${head}.${body}.${sig}`, 'Token', 5), stats(['Algorithm', 'HS256'], ['Header', head], ['Signature', sig])];
    },
    checks: [
      {
        includes: [
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        ],
      },
      { values: { p: '[1]' }, includes: ['must be a JSON object'] },
      { values: { p: '{bad' }, includes: ['not valid JSON'] },
      { values: { s: '' }, includes: ['Enter a secret'] },
    ],
    related: ['jwt-decoder', 'base64url-converter', 'unix-timestamp'],
  }),
  DEV({
    slug: 'github-url-parser',
    name: 'GitHub URL Parser',
    title: 'GitHub URL Parser: Owner, Repo, Branch, Path and Clone Links',
    desc: 'Break a GitHub link into owner, repository, branch and file path, and get the clone, raw file and API addresses for it. Free and instant.',
    lead: 'Paste a GitHub link, a clone address or owner/repo to see its parts and related links.',
    about:
      'A GitHub address carries a lot: who owns the repository, its name, whether the link points to a folder, a file, an issue or a commit, and which branch or tag. Paste any GitHub link, an SSH clone address, or the short owner/repo form, and the tool splits it into those parts and builds the HTTPS clone address, the SSH address, the raw file link and the API address.',
    steps: ['Paste a GitHub link, clone address or owner/repo.', 'Read the parts in the table.', 'Copy the clone, raw or API address you need.'],
    faq: [
      [
        'Which kinds of address are understood?',
        'Repository, tree (folder), blob (file), issue, pull request, commit and releases links on github.com, the git@github.com SSH form, and the short owner/repo form.',
      ],
      [
        'What if my branch name contains a slash?',
        'A branch such as feature/login is written with its slash in the link, so the split between branch and path is ambiguous. The tool treats the first segment as the branch.',
      ],
      [
        'What is the raw link for?',
        'It points straight at the file contents on raw.githubusercontent.com, which is handy for scripts, curl and importing a file without the GitHub page around it.',
      ],
      [
        'Does it check that the repository exists?',
        'No. It only reads the text of the address. Nothing is sent to GitHub, so private repositories are fine to paste.',
      ],
    ],
    fields: [f.text('u', 'GitHub link', 'https://github.com/vercel/next.js/blob/canary/packages/next/package.json')],
    run: (v) => {
      let s = v.u.trim();
      if (!s) return [msg('error', 'Paste a GitHub link to read.')];
      s = s
        .replace(/^git@github\.com:/i, 'https://github.com/')
        .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
        .replace(/^\/+/, '');
      s = s
        .replace(/[?#].*$/, '')
        .replace(/\.git$/i, '')
        .replace(/\/+$/, '');
      const seg = s.split('/');
      if (seg.length < 2 || !seg[0] || !seg[1] || !/^[\w.-]+$/.test(seg[0]) || !/^[\w.-]+$/.test(seg[1]))
        return [msg('error', 'That does not look like a GitHub address. Try https://github.com/owner/repo.')];
      const [owner, repo, kind, ref, ...rest] = seg;
      const path = rest.join('/');
      const kinds: Record<string, string> = {
        tree: 'Folder',
        blob: 'File',
        issues: 'Issue',
        pull: 'Pull request',
        commit: 'Commit',
        releases: 'Releases',
        tags: 'Tags',
      };
      const type = kind === undefined ? 'Repository' : (kinds[kind] ?? 'Other page');
      const rows: string[][] = [
        ['Owner', owner],
        ['Repository', repo],
        ['Type', type],
      ];
      if (ref !== undefined && ['tree', 'blob'].includes(kind)) rows.push(['Branch or tag', ref]);
      else if (ref !== undefined) rows.push([kind === 'commit' ? 'Commit' : 'Number or name', ref]);
      if (path) rows.push(['Path', path]);
      rows.push(
        ['Clone (HTTPS)', `https://github.com/${owner}/${repo}.git`],
        ['Clone (SSH)', `git@github.com:${owner}/${repo}.git`],
        ['API', `https://api.github.com/repos/${owner}/${repo}`],
      );
      if (kind === 'blob' && ref !== undefined && path) rows.push(['Raw file', `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}`]);
      return [{ kind: 'table', head: ['Part', 'Value'], rows }];
    },
    checks: [
      {
        includes: [
          'Owner\tvercel',
          'Repository\tnext.js',
          'Type\tFile',
          'Branch or tag\tcanary',
          'Path\tpackages/next/package.json',
          'Raw file\thttps://raw.githubusercontent.com/vercel/next.js/canary/packages/next/package.json',
        ],
      },
      { values: { u: 'git@github.com:torvalds/linux.git' }, includes: ['Type\tRepository', 'Clone (HTTPS)\thttps://github.com/torvalds/linux.git'] },
      { values: { u: 'octocat/Hello-World' }, includes: ['Owner\toctocat', 'API\thttps://api.github.com/repos/octocat/Hello-World'] },
      { values: { u: 'https://github.com/a/b/issues/42' }, includes: ['Type\tIssue', 'Number or name\t42'] },
      { values: { u: 'hello' }, includes: ['does not look like a GitHub address'] },
    ],
    related: ['url-parser', 'git-command-finder', 'git-branch-name-generator'],
  }),
  DEV({
    slug: 'random-hex-and-base64-generator',
    name: 'Random Hex and Base64 Generator',
    title: 'Random Hex and Base64 String Generator for Keys and IDs',
    desc: 'Make random hex, Base64 or URL-safe Base64 strings of the length you choose, for test keys, nonces and identifiers. Made in your browser.',
    lead: 'Choose a format and a size in bytes to generate random strings.',
    about:
      'Developers often need a block of random bytes written as text, such as a test API key, a nonce or a cache-busting identifier. Pick the number of bytes and a format: hexadecimal doubles the byte count in characters, Base64 uses about four characters for every three bytes, and the URL-safe form swaps the two characters that clash with addresses. In your browser the bytes come from the secure random source.',
    steps: [
      'Choose hex, Base64 or URL-safe Base64.',
      'Set the number of bytes and how many strings you want.',
      'Copy the strings, or press Generate again for new ones.',
    ],
    faq: [
      [
        'How long is the string for a given number of bytes?',
        'Hex uses 2 characters per byte, so 16 bytes give 32. Base64 gives 4 characters for every 3 bytes, rounded up and padded with equals signs, so 16 bytes give 24.',
      ],
      [
        'What is URL-safe Base64?',
        'The same encoding with plus replaced by a hyphen, slash replaced by an underscore and the padding removed, so the string can sit in a link or file name unchanged.',
      ],
      [
        'Is the randomness good enough for secrets?',
        'In your browser the bytes come from the secure random source of the browser. The sample shown before you press Generate again is fixed and must never be used as a secret.',
      ],
      ['Are the strings stored or sent anywhere?', 'No. They are made on your device and exist only on this page until you copy them.'],
    ],
    fields: [
      f.select('fmt', 'Format', 'hex', [
        ['hex', 'Hexadecimal'],
        ['base64', 'Base64'],
        ['base64url', 'URL-safe Base64'],
      ]),
      f.num('n', 'Bytes per string', 16, { min: 1, max: 1024, step: 1 }),
      f.num('count', 'How many strings', 3, { min: 1, max: 20, step: 1 }),
    ],
    regenerate: true,
    run: (v, ctx) => {
      const n = Number(v.n);
      const count = Number(v.count);
      if (!Number.isInteger(n) || n < 1 || n > 1024) return [msg('error', 'Choose from 1 to 1,024 bytes.')];
      if (!Number.isInteger(count) || count < 1 || count > 20) return [msg('error', 'Choose from 1 to 20 strings.')];
      const make = (): string => {
        const bytes = Array.from({ length: n }, () => ctx.int(256));
        return v.fmt === 'base64' ? b64(bytes) : v.fmt === 'base64url' ? b64url(bytes) : bytes.map((x) => x.toString(16).padStart(2, '0')).join('');
      };
      const items = Array.from({ length: count }, make);
      return [
        { kind: 'list', label: 'Strings', items, copy: true },
        stats(['Bytes per string', String(n)], ['Characters per string', String(items[0].length)]),
      ];
    },
    checks: [
      { includes: ['Bytes per string: 16', 'Characters per string: 32'] },
      { values: { fmt: 'base64' }, includes: ['Characters per string: 24'] },
      { values: { fmt: 'base64url' }, includes: ['Characters per string: 22'] },
      { values: { n: '0' }, includes: ['1 to 1,024 bytes'] },
    ],
    related: ['random-string-generator', 'api-key-generator', 'base64url-converter'],
  }),
];

// ---------------------------------------------------------------------------------------------------------------
// YAML subset, JSON validator, CSV bar chart, SQL INSERT builder
// ---------------------------------------------------------------------------------------------------------------
class YamlError extends Error {}

function stripComment(line: string): string {
  let q = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === q) q = '';
    } else if (c === '"' || c === "'") q = c;
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

function splitFlow(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let q = '';
  let cur = '';
  for (const c of s) {
    if (q) {
      if (c === q) q = '';
    } else if (c === '"' || c === "'") q = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') depth--;
    else if (c === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
      continue;
    }
    cur += c;
  }
  if (cur.trim() !== '') parts.push(cur);
  return parts;
}

function yamlScalar(raw: string, line: number): unknown {
  const s = raw.trim();
  if (s === '' || s === '~' || /^null$/i.test(s)) return null;
  if (/^(true|false)$/i.test(s)) return s.toLowerCase() === 'true';
  if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) return Number(s);
  if (s.startsWith('"')) {
    try {
      return JSON.parse(s) as string;
    } catch {
      throw new YamlError(`Line ${line}: a double-quoted value is not closed or has a bad escape.`);
    }
  }
  if (s.startsWith("'")) {
    if (!s.endsWith("'") || s.length < 2) throw new YamlError(`Line ${line}: a single-quoted value is not closed.`);
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (s.startsWith('[')) {
    if (!s.endsWith(']')) throw new YamlError(`Line ${line}: a list in square brackets is not closed.`);
    return splitFlow(s.slice(1, -1)).map((x) => yamlScalar(x, line));
  }
  if (s.startsWith('{')) {
    if (!s.endsWith('}')) throw new YamlError(`Line ${line}: a map in curly brackets is not closed.`);
    const obj: Record<string, unknown> = {};
    for (const part of splitFlow(s.slice(1, -1))) {
      const i = part.indexOf(':');
      if (i < 0) throw new YamlError(`Line ${line}: each entry in curly brackets needs a key and a colon.`);
      obj[String(yamlScalar(part.slice(0, i), line))] = yamlScalar(part.slice(i + 1), line);
    }
    return obj;
  }
  if (/^[&*!|>%@`]/.test(s)) throw new YamlError(`Line ${line}: anchors, aliases, tags and block text with | or > are not supported by this tool.`);
  return s;
}

function parseYaml(src: string): unknown {
  const raw = src.replace(/^\uFEFF/, '').split(/\r?\n/);
  const lines: { indent: number; text: string; no: number }[] = [];
  raw.forEach((l, i) => {
    if (/^---\s*$/.test(l) && lines.length === 0) return;
    if (/^---\s*$/.test(l) || /^\.\.\.\s*$/.test(l)) throw new YamlError(`Line ${i + 1}: more than one document in a file is not supported.`);
    const t = stripComment(l).replace(/\s+$/, '');
    if (t.trim() === '') return;
    if (/^\s*\t/.test(t)) throw new YamlError(`Line ${i + 1}: YAML indents with spaces, not tabs.`);
    lines.push({ indent: t.length - t.trimStart().length, text: t.trimStart(), no: i + 1 });
  });
  if (!lines.length) return null;
  let pos = 0;
  const block = (indent: number): unknown => {
    const first = lines[pos];
    if (first.text === '-' || first.text.startsWith('- ')) {
      const list: unknown[] = [];
      while (pos < lines.length && lines[pos].indent === indent && (lines[pos].text === '-' || lines[pos].text.startsWith('- '))) {
        const ln = lines[pos];
        const rest = ln.text === '-' ? '' : ln.text.slice(2).trim();
        if (rest === '') {
          pos++;
          list.push(pos < lines.length && lines[pos].indent > indent ? block(lines[pos].indent) : null);
        } else if (/^(?:"[^"]*"|'[^']*'|[^\s"'[{][^:]*?):(?:\s|$)/.test(rest)) {
          lines[pos] = { indent: indent + 2, text: rest, no: ln.no };
          list.push(block(indent + 2));
        } else {
          pos++;
          list.push(yamlScalar(rest, ln.no));
        }
      }
      return list;
    }
    const map: Record<string, unknown> = {};
    while (pos < lines.length && lines[pos].indent === indent) {
      const ln = lines[pos];
      const m = /^(.*?):(?:\s+(.*)|)$/.exec(ln.text);
      if (!m) throw new YamlError(`Line ${ln.no}: expected "key: value" here.`);
      const key = String(yamlScalar(m[1], ln.no));
      pos++;
      if (m[2] === undefined || m[2].trim() === '') map[key] = pos < lines.length && lines[pos].indent > indent ? block(lines[pos].indent) : null;
      else map[key] = yamlScalar(m[2], ln.no);
    }
    if (pos < lines.length && lines[pos].indent > indent) throw new YamlError(`Line ${lines[pos].no}: the indentation here does not match the lines above it.`);
    return map;
  };
  const top = lines[0];
  if (!top.text.includes(':') && !top.text.startsWith('-')) {
    if (lines.length > 1) throw new YamlError(`Line ${lines[1].no}: expected "key: value" here.`);
    return yamlScalar(top.text, top.no);
  }
  const result = block(top.indent);
  if (pos < lines.length) throw new YamlError(`Line ${lines[pos].no}: the indentation here does not match the lines above it.`);
  return result;
}

interface JsonStats {
  keys: number;
  values: number;
  depth: number;
  root: string;
}

function checkJson(src: string): { ok: true; stats: JsonStats } | { ok: false; at: number; why: string } {
  let i = 0;
  const st: JsonStats = { keys: 0, values: 0, depth: 0, root: '' };
  const ws = (): void => {
    while (i < src.length && /[ \t\r\n]/.test(src[i])) i++;
  };
  const fail = (why: string, at = i): { ok: false; at: number; why: string } => ({ ok: false, at, why });
  type Bad = { ok: false; at: number; why: string };
  const value = (d: number): Bad | null => {
    ws();
    const c = src[i];
    st.values++;
    st.depth = Math.max(st.depth, d);
    if (i >= src.length) return fail('The text ends where a value was expected.');
    if (c === '{') {
      i++;
      ws();
      if (src[i] === '}') {
        i++;
        return null;
      }
      for (;;) {
        ws();
        if (src[i] === '}') return fail("A comma must be followed by another key, so there is a trailing comma before '}'.");
        if (src[i] !== '"') return fail('Expected a key in double quotes.');
        const k = str();
        if (k) return k;
        st.keys++;
        ws();
        if (src[i] !== ':') return fail("Expected ':' after the key.");
        i++;
        const e = value(d + 1);
        if (e) return e;
        ws();
        if (src[i] === ',') {
          i++;
          continue;
        }
        if (src[i] === '}') {
          i++;
          return null;
        }
        return fail("Expected ',' or '}' after the value.");
      }
    }
    if (c === '[') {
      i++;
      ws();
      if (src[i] === ']') {
        i++;
        return null;
      }
      for (;;) {
        ws();
        if (src[i] === ']') return fail("A comma must be followed by another value, so there is a trailing comma before ']'.");
        const e = value(d + 1);
        if (e) return e;
        ws();
        if (src[i] === ',') {
          i++;
          continue;
        }
        if (src[i] === ']') {
          i++;
          return null;
        }
        return fail("Expected ',' or ']' after the value.");
      }
    }
    if (c === '"') return str();
    const lit = /^(true|false|null)/.exec(src.slice(i));
    if (lit) {
      i += lit[0].length;
      return null;
    }
    const num = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(src.slice(i));
    if (num) {
      i += num[0].length;
      return null;
    }
    return fail(
      c === "'" ? 'Strings use double quotes in JSON, not single quotes.' : 'Expected a value: a string, number, true, false, null, an object or an array.',
    );
  };
  const str = (): Bad | null => {
    const start = i;
    i++;
    while (i < src.length) {
      const c = src[i];
      if (c === '"') {
        i++;
        return null;
      }
      if (c === '\\') {
        const n = src[i + 1];
        if (n === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) return fail('A \\u escape needs four hex digits.', i);
          i += 6;
          continue;
        }
        if (!n || !'"\\/bfnrt'.includes(n)) return fail('This backslash escape is not allowed in JSON.', i);
        i += 2;
        continue;
      }
      if (c < ' ') return fail('A line break or control character inside a string must be written as an escape such as \\n.', i);
      i++;
    }
    return fail('This string is never closed.', start);
  };
  ws();
  st.root = src[i] === '{' ? 'object' : src[i] === '[' ? 'array' : src[i] === '"' ? 'string' : /[-\d]/.test(src[i] ?? '') ? 'number' : 'literal';
  const bad = value(1);
  if (bad) return bad;
  ws();
  if (i < src.length) return fail('Unexpected text after the end of the JSON value.');
  return { ok: true, stats: st };
}

export const DATA_AA = [
  DATA({
    slug: 'yaml-to-json-converter',
    name: 'YAML to JSON Converter',
    title: 'YAML to JSON Converter: Maps, Lists and Values',
    desc: 'Convert everyday YAML to formatted JSON: nested maps, lists, quoted text, numbers, true, false and null. Runs in your browser.',
    lead: 'Paste YAML to get the same data as formatted JSON.',
    about:
      'YAML is common in configuration files, while many tools and APIs want JSON. This converter reads the everyday part of YAML: nested maps by indentation, lists with dashes, quoted and plain text, numbers, booleans, null, and short lists or maps in square and curly brackets. Comments are ignored. Features that need a full parser, such as anchors and block text, are reported clearly and not guessed.',
    steps: ['Paste your YAML.', 'Read the JSON.', 'Copy it, or fix the line the message points to.'],
    faq: [
      [
        'Which YAML features are supported?',
        'Nested maps, lists, plain, single-quoted and double-quoted text, numbers, true, false, null, comments, and short flow lists and maps in brackets.',
      ],
      [
        'What is not supported?',
        'Anchors and aliases, tags, block text written with | or >, and several documents in one file. The tool says so, with the line, instead of returning a wrong result.',
      ],
      [
        'Why is the indentation strict?',
        'YAML uses spaces to show nesting, and tabs are not allowed. A line indented differently from its neighbours is reported with its line number.',
      ],
      [
        'Does 1.0 become a number?',
        'Yes. A plain value such as 36 or 1.5 becomes a JSON number, and true, false and null become their JSON forms. Put quotes around a value to keep it as text.',
      ],
    ],
    fields: [
      f.area('t', 'YAML', 'name: Ada\nage: 36\nactive: true\ntags:\n  - maths\n  - code\naddress:\n  city: London\n  zip: "N1"\nnotes: null', { rows: 10 }),
    ],
    run: (v) => {
      if (!v.t.trim()) return [msg('error', 'Paste some YAML to convert.')];
      try {
        const data = parseYaml(v.t);
        return [out(JSON.stringify(data, null, 2), 'JSON', 10), stats(['Characters', String(JSON.stringify(data, null, 2).length)])];
      } catch (e) {
        if (e instanceof YamlError) return [msg('error', e.message)];
        throw e;
      }
    },
    checks: [
      { includes: ['"name": "Ada"', '"age": 36', '"active": true', '"city": "London"', '"zip": "N1"', '"notes": null', '"maths"'] },
      { values: { t: 'items:\n  - id: 1\n    name: A\n  - id: 2\n    name: B' }, includes: ['"id": 2', '"name": "B"'] },
      { values: { t: 'a: [1, two, {b: c}]' }, includes: ['"two"', '"b": "c"'] },
      { values: { t: 'a: |\n  text' }, includes: ['not supported'] },
      { values: { t: 'a:\n\tb: 1' }, includes: ['not tabs'] },
    ],
    related: ['json-to-yaml', 'json-formatter', 'ini-to-json'],
  }),
  DATA({
    slug: 'json-validator',
    name: 'JSON Validator',
    title: 'JSON Validator: Find the Exact Line and Column of an Error',
    desc: 'Check whether text is valid JSON and see the line, column and reason for the first error, such as a trailing comma or single quotes.',
    lead: 'Paste JSON to check it and find the exact place of the first mistake.',
    about:
      'JSON looks simple, but a single stray comma or a pair of single quotes makes a whole file invalid, and parser messages are often vague. This validator reads your text from the start and stops at the first mistake, reporting the line, the column and a plain reason. When the JSON is valid it shows what it holds: the type of the top value, how many keys and values, and how deeply they nest.',
    steps: ['Paste your JSON.', 'Read the verdict.', 'If there is an error, go to the line and column shown and check again.'],
    faq: [
      [
        'Why does JSON not allow a trailing comma?',
        'The format requires a value or key after every comma. A comma before a closing bracket is a common error when you delete the last item of a list.',
      ],
      [
        'Why are single quotes rejected?',
        'JSON strings and keys must use double quotes. Single quotes work in JavaScript and Python code but are not valid JSON.',
      ],
      ['Are comments allowed in JSON?', 'No. JSON has no comment syntax, so a line starting with // or text between /* and */ is reported as an error.'],
      [
        'Does it check against a schema?',
        'No. It checks the syntax only. To check that the data has the right fields, write a schema and use a schema validator.',
      ],
    ],
    fields: [f.area('t', 'JSON', '{"name":"Ada","tags":["maths","code"],"score":1.5,"active":true}', { rows: 8 })],
    run: (v) => {
      if (!v.t.trim()) return [msg('error', 'Paste some JSON to check.')];
      const r = checkJson(v.t);
      if (!r.ok) {
        const before = v.t.slice(0, r.at);
        const line = before.split('\n').length;
        const col = r.at - before.lastIndexOf('\n');
        return [msg('error', `Line ${line}, column ${col}: ${r.why}`)];
      }
      return [
        msg('ok', 'Valid JSON.'),
        stats(['Top-level value', r.stats.root], ['Keys', String(r.stats.keys)], ['Values', String(r.stats.values)], ['Nesting depth', String(r.stats.depth)]),
      ];
    },
    checks: [
      { includes: ['Valid JSON.', 'Top-level value: object', 'Keys: 4', 'Nesting depth: 3'] },
      { values: { t: '{"a":1,}' }, includes: ['Line 1, column 8', 'trailing comma'] },
      { values: { t: "{'a':1}" }, includes: ['Line 1, column 2', 'double quotes'] },
      { values: { t: '{"a":1}\n{"b":2}' }, includes: ['Line 2, column 1', 'after the end'] },
      { values: { t: '[1,2' }, includes: ["Expected ',' or ']'"] },
      { values: { t: '"abc' }, includes: ['never closed'] },
    ],
    related: ['json-formatter', 'json-depth-checker', 'json-minifier'],
  }),
  DATA({
    slug: 'csv-bar-chart',
    name: 'CSV Bar Chart in Text',
    title: 'CSV Bar Chart in Text: Draw a Column as Bars',
    desc: 'Turn two CSV columns, labels and numbers, into a plain-text bar chart you can paste into a README, a chat or an email.',
    lead: 'Paste a CSV, choose the label and value columns, and copy the bar chart.',
    about:
      'A small chart in plain text goes anywhere text goes: a README, a code comment, an email or a chat message. Choose the column that holds the labels and the column that holds the numbers, set the width, and each row becomes a line with a bar drawn with block characters, scaled so the largest value fills the width. Rows whose value is not a plain number are skipped and counted.',
    steps: ['Paste your CSV.', 'Enter the label column, the value column and the bar width.', 'Copy the chart.'],
    faq: [
      [
        'How is the bar length worked out?',
        'Each value is divided by the largest value and multiplied by the width, then rounded to the nearest whole block. The largest value always fills the full width.',
      ],
      [
        'Can it chart negative numbers?',
        'No. Bars need values of zero or more, so a row with a negative number is skipped and counted among the rows left out.',
      ],
      [
        'Will it line up in every font?',
        'Block characters line up in a monospaced font, such as in a code block or a terminal. In a proportional font the labels may not align.',
      ],
      ['How many rows can it chart?', 'Up to 200 rows, which is already a long chart for text. For more, filter the CSV first with the CSV row filter.'],
    ],
    fields: [
      f.area('t', 'CSV', 'month,sales\nJan,12\nFeb,30\nMar,18', { rows: 6 }),
      f.num('l', 'Label column', 1, { min: 1, max: 500, step: 1 }),
      f.num('c', 'Value column', 2, { min: 1, max: 500, step: 1 }),
      f.num('w', 'Bar width (characters)', 30, { min: 5, max: 100, step: 1 }),
      f.check('h', 'First row is a header', true),
    ],
    run: (v) => {
      const lc = Number(v.l);
      const vc = Number(v.c);
      const w = Number(v.w);
      if (![lc, vc].every((n) => Number.isInteger(n) && n >= 1)) return [msg('error', 'Enter column numbers of 1 or more.')];
      if (!Number.isInteger(w) || w < 5 || w > 100) return [msg('error', 'Choose a bar width from 5 to 100.')];
      const lines = v.t.split(/\r?\n/).filter((x) => x.trim() !== '');
      const body = v.h === 'true' ? lines.slice(1) : lines;
      const cells = (line: string): string[] => line.split(',').map((x) => x.trim().replace(/^"(.*)"$/, '$1'));
      const rows: { label: string; value: number; shown: string }[] = [];
      let skipped = 0;
      for (const line of body.slice(0, 200)) {
        const c = cells(line);
        const raw = c[vc - 1] ?? '';
        if (!/^\d+(\.\d+)?$/.test(raw)) {
          skipped++;
          continue;
        }
        rows.push({ label: c[lc - 1] ?? '', value: Number(raw), shown: raw });
      }
      if (!rows.length) return [msg('error', 'No rows with a number of zero or more in that column.')];
      const max = Math.max(...rows.map((r) => r.value));
      const pad = Math.max(...rows.map((r) => r.label.length));
      const chart = rows.map((r) => `${r.label.padEnd(pad)} | ${'█'.repeat(max === 0 ? 0 : Math.round((r.value / max) * w))} ${r.shown}`).join('\n');
      return [out(chart, 'Chart', Math.min(rows.length + 1, 12)), stats(['Rows charted', String(rows.length)], ['Rows left out', String(skipped)])];
    },
    checks: [
      { includes: [`Jan | ${'█'.repeat(12)} 12`, `Feb | ${'█'.repeat(30)} 30`, `Mar | ${'█'.repeat(18)} 18`, 'Rows charted: 3', 'Rows left out: 0'] },
      { values: { t: 'a,b\nx,5\ny,n/a' }, includes: ['Rows charted: 1', 'Rows left out: 1'] },
      { values: { w: '3' }, includes: ['5 to 100'] },
      { values: { t: 'a,b\nx,word' }, includes: ['No rows with a number'] },
    ],
    related: ['text-bar-chart', 'csv-analyzer', 'csv-viewer'],
  }),
  DATA({
    slug: 'sql-insert-builder',
    name: 'SQL INSERT Statement Builder',
    title: 'SQL INSERT Statement Builder: Write One Row From Pairs',
    desc: 'Write one INSERT statement from column = value lines, with numbers bare, text quoted and escaped, and blanks as NULL. Pick your dialect.',
    lead: 'Enter a table name and one column = value pair per line to build an INSERT statement.',
    about:
      'For a single record it is quicker to type column and value pairs than to build a CSV. Write one pair per line, such as name = Ada, and the tool assembles the INSERT statement for you. Numbers are written bare, text is wrapped in single quotes with any apostrophe doubled, and a column left without a value becomes NULL. Choose the quoting style of your database for the names.',
    steps: ['Enter the table name.', 'Write one column = value pair per line.', 'Choose the dialect and copy the statement.'],
    faq: [
      [
        'How do I write a text value?',
        "Just type it after the equals sign, without quotes. The tool adds the single quotes and doubles any apostrophe, so O'Brien is written safely.",
      ],
      [
        'How do I insert NULL?',
        'Leave the value empty, as in middle =. An empty value is written as NULL. To store an empty string instead, edit the finished statement.',
      ],
      ['Why is a value like 007 in quotes?', 'A number with leading zeros is kept as text so the zeros are not lost, as with a postcode or a product code.'],
      [
        'Can I insert more than one row?',
        'This tool builds one row. For many rows, paste a CSV into the CSV to SQL INSERT converter, which writes one statement per row.',
      ],
    ],
    fields: [
      f.text('table', 'Table name', 'users'),
      f.area('p', 'Columns and values (one per line)', "name = Ada\nage = 36\nnote = O'Brien\nmiddle =", { rows: 5 }),
      f.select('d', 'SQL dialect', 'standard', [
        ['standard', 'Standard SQL (double quotes)'],
        ['mysql', 'MySQL (backticks)'],
        ['mssql', 'SQL Server (brackets)'],
      ]),
    ],
    run: (v) => {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(v.table.trim()))
        return [msg('error', 'Use a table name of letters, digits and underscores, starting with a letter.')];
      const pairs = v.p
        .split(/\r?\n/)
        .filter((l) => l.trim() !== '')
        .map((l) => {
          const i = l.indexOf('=');
          return i < 0 ? null : ([l.slice(0, i).trim(), l.slice(i + 1)] as const);
        });
      if (!pairs.length) return [msg('error', 'Write at least one column = value pair.')];
      if (pairs.some((p) => p === null || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(p[0])))
        return [msg('error', 'Each line needs a column name of letters, digits and underscores, then an equals sign.')];
      const ok = pairs as (readonly [string, string])[];
      const q = (n: string): string => (v.d === 'mysql' ? `\`${n}\`` : v.d === 'mssql' ? `[${n}]` : `"${n}"`);
      const sql = `INSERT INTO ${q(v.table.trim())} (${ok.map((p) => q(p[0])).join(', ')}) VALUES (${ok.map((p) => sqlLiteral(p[1])).join(', ')});`;
      return [out(sql, 'SQL', 4), stats(['Columns', String(ok.length)])];
    },
    checks: [
      { includes: ['INSERT INTO "users" ("name", "age", "note", "middle") VALUES (\'Ada\', 36, \'O\'\'Brien\', NULL);', 'Columns: 4'] },
      { values: { d: 'mysql' }, includes: ['INSERT INTO `users` (`name`'] },
      { values: { p: 'code = 007' }, includes: ["VALUES ('007');"] },
      { values: { p: 'just text' }, includes: ['equals sign'] },
      { values: { table: '1bad' }, includes: ['letters, digits and underscores'] },
    ],
    related: ['csv-to-sql-insert', 'sql-string-escaper', 'sql-formatter'],
  }),
];

export const TEXT_AD = [
  TEXT({
    slug: 'markdown-cleaner',
    name: 'Markdown Cleaner',
    title: 'Markdown Cleaner: Tidy Headings, Lists and Blank Lines',
    desc: 'Tidy messy Markdown: add the missing space after hash marks, use one bullet style, trim trailing spaces and collapse extra blank lines.',
    lead: 'Paste Markdown to tidy its headings, bullets and spacing in one pass.',
    about:
      'Markdown written by hand or copied from different sources drifts: headings without a space after the hash marks, bullets that mix stars, pluses and dashes, trailing spaces and long runs of blank lines. This cleaner fixes those and leaves your words alone. Code blocks between fences are never touched, so a shell comment that starts with a hash mark stays exactly as you wrote it.',
    steps: ['Paste your Markdown.', 'Choose which fixes to apply.', 'Copy the tidy Markdown.'],
    faq: [
      [
        'Does it change the meaning of the text?',
        'No. It changes only spacing and marker characters. The words, links and code are left as they were, and the code between fences is skipped.',
      ],
      [
        'Which bullet does it use?',
        'A dash. Lines that start with a star or a plus followed by a space are changed to a dash, keeping their indentation so nested lists stay nested.',
      ],
      [
        'Why add a space after the hash marks?',
        'Many Markdown readers need #Title written as # Title to see a heading. Adding the space makes the heading work everywhere.',
      ],
      [
        'What about two spaces at the end of a line?',
        'Two trailing spaces make a line break in Markdown, but they are invisible and often accidental. Trimming them is the default, and you can untick the box to keep them.',
      ],
    ],
    fields: [
      f.area('t', 'Markdown', '#Title\n* first  \n+ second\n\n\n\nSome text.\n## Next\n```sh\n#not a heading\n```', { rows: 10 }),
      f.check('trim', 'Trim trailing spaces', true),
      f.check('blank', 'Collapse extra blank lines and add one around headings', true),
    ],
    run: (v) => {
      if (!v.t.trim()) return [msg('error', 'Paste some Markdown to tidy.')];
      let fence: string | null = null;
      let lines = v.t.split(/\r?\n/).map((raw) => {
        const fm = /^\s*(```|~~~)/.exec(raw);
        if (fm) {
          fence = fence === null ? fm[1] : fence === fm[1] ? null : fence;
          return raw;
        }
        if (fence) return raw;
        let l = raw;
        if (v.trim === 'true') l = l.replace(/\s+$/, '');
        l = l.replace(/^(#{1,6})([^#\s])/, '$1 $2').replace(/^(\s*)[*+](\s+)/, '$1-$2');
        return l;
      });
      if (v.blank === 'true') {
        const res: string[] = [];
        let inFence = false;
        for (const l of lines) {
          const fm = /^\s*(```|~~~)/.test(l);
          if (fm) inFence = !inFence;
          const heading = !inFence && !fm && /^#{1,6}\s/.test(l);
          if (!inFence && !fm && l.trim() === '' && res.length && res[res.length - 1].trim() === '') continue;
          if (heading && res.length && res[res.length - 1].trim() !== '') res.push('');
          res.push(l);
          if (heading) res.push('');
        }
        lines = res;
      }
      const result = lines.join('\n').replace(/^\n+/, '').replace(/\n+$/, '');
      return [out(result, 'Tidy Markdown', 10), stats(['Lines before', String(v.t.split(/\r?\n/).length)], ['Lines after', String(result.split('\n').length)])];
    },
    checks: [
      { includes: ['# Title\n\n- first\n- second\n\nSome text.\n\n## Next\n\n```sh\n#not a heading\n```'] },
      { values: { t: '*  a  ', trim: 'false', blank: 'false' }, includes: ['-  a  '] },
      { values: { t: '' }, includes: ['Paste some Markdown'] },
    ],
    related: ['markdown-to-html', 'markdown-toc-generator', 'text-cleaner'],
  }),
];
