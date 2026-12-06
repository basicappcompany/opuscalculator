import { f, isOn, msg, stats, text } from '../engine';
import type { Block, ToolField } from '../types';
import { makeTool } from './tool-helper';

const DEV = makeTool('developer');
const TEXT = makeTool('text');
const GEN = makeTool('generators');
const SECURITY = makeTool('security');
const TIME = makeTool('time');
const DESIGN = makeTool('design');
const DATA = makeTool('data');
const BUSINESS = makeTool('business');
const FILES = makeTool('files');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const dateField = (name: string, label: string, def: string): ToolField => ({ name, label, type: 'date', default: def });
const dotted = (n: number): string => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');

export const DEVELOPER_E = [
  DEV({
    slug: 'cidr-calculator',
    name: 'CIDR Subnet Calculator',
    title: 'CIDR Subnet Calculator: Network, Broadcast and Host Range',
    desc: 'Work out the network address, broadcast address, subnet mask and usable host range for any IPv4 CIDR block. Free, private and instant.',
    lead: 'Enter an IPv4 address with a prefix length, such as 192.168.1.0/24, and see the whole subnet.',
    about:
      'A CIDR block such as 10.0.0.0/24 gives an address and the number of leading bits that identify the network. The remaining bits identify hosts. The tool applies the mask to find the network address, the broadcast address, the subnet mask and the range of usable host addresses. The first address names the network and the last is the broadcast, so they cannot be given to a device.',
    steps: ['Type an IPv4 address and prefix, for example 192.168.1.0/24.', 'Read the network, broadcast and host range.', 'Copy the figures you need.'],
    faq: [
      [
        'What does /24 mean?',
        'The first 24 bits are the network part, which leaves 8 bits for hosts. That gives 256 addresses, of which 254 can be used by devices.',
      ],
      [
        'Why are two addresses unusable?',
        'The first address in a block identifies the network itself and the last is the broadcast address used to reach every host. A /31 or /32 follows special rules.',
      ],
      [
        'What about /31 and /32 blocks?',
        'A /31 holds two addresses for a point-to-point link and a /32 is a single host. Both are shown with the special count of usable addresses.',
      ],
      ['Does this handle IPv6?', 'No. It works with IPv4 only. IPv6 blocks are far larger, and subnets there are usually planned as /64 for each network.'],
    ],
    fields: [f.text('cidr', 'IPv4 address and prefix', '192.168.1.0/24')],
    run: (v) => {
      const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(v.cidr.trim());
      if (!m) return [msg('error', 'Write an address and prefix such as 192.168.1.0/24.')];
      const o = m.slice(1, 5).map(Number);
      const p = Number(m[5]);
      if (o.some((x) => x > 255) || p > 32) return [msg('error', 'Each part must be 0 to 255, and the prefix 0 to 32.')];
      const ip = ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
      const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
      const net = (ip & mask) >>> 0;
      const bc = (net | ~mask) >>> 0;
      const total = 2 ** (32 - p);
      const hosts = p >= 31 ? total : total - 2;
      const first = p >= 31 ? net : net + 1;
      const last = p >= 31 ? bc : bc - 1;
      return [
        stats(
          ['Network', dotted(net)],
          ['Broadcast', dotted(bc)],
          ['Subnet mask', dotted(mask)],
          ['First host', dotted(first >>> 0)],
          ['Last host', dotted(last >>> 0)],
          ['Total addresses', String(total)],
          ['Usable hosts', String(hosts)],
        ),
      ];
    },
    checks: [
      {
        includes: [
          'Network: 192.168.1.0',
          'Broadcast: 192.168.1.255',
          'Subnet mask: 255.255.255.0',
          'First host: 192.168.1.1',
          'Last host: 192.168.1.254',
          'Usable hosts: 254',
        ],
      },
      { values: { cidr: '10.0.0.77/30' }, includes: ['Network: 10.0.0.76', 'Broadcast: 10.0.0.79', 'Usable hosts: 2'] },
      { values: { cidr: '10.0.0.1/33' }, includes: ['prefix 0 to 32'] },
    ],
    related: ['ip-address-validator', 'url-parser'],
  }),
  DEV({
    slug: 'semver-compare',
    name: 'Semantic Version Comparer',
    title: 'Semantic Version Comparer: Which Version Is Newer?',
    desc: 'Compare two semantic version numbers such as 1.10.0 and 1.9.0, including pre-release tags, and see which is newer. Free and instant.',
    lead: 'Enter two versions and see which one is newer, following the semver rules.',
    about:
      'Semantic versions have three numbers, major, minor and patch, compared as whole numbers from left to right, so 1.10.0 is newer than 1.9.0 even though it looks smaller as text. A pre-release tag such as -alpha or -rc.1 makes a version older than the same version without it. Build metadata after a plus sign is ignored when comparing.',
    steps: ['Enter the first version.', 'Enter the second version.', 'Read which one is newer.'],
    faq: [
      [
        'Why is 1.10.0 newer than 1.9.0?',
        'Each part is a number, not a decimal. Ten is greater than nine, so the minor part decides, and 1.10.0 comes after 1.9.0.',
      ],
      ['Where does a pre-release fit?', 'A pre-release is older than the final version it leads to, so 1.0.0-rc.1 comes before 1.0.0 but after 1.0.0-alpha.'],
      [
        'Is the build metadata used?',
        'No. Anything after a plus sign, such as +build.5, is ignored in comparisons, so two versions that differ only there are equal.',
      ],
      ['Does a leading v matter?', 'The tool accepts a leading v, as in v2.1.0, and reads it the same as 2.1.0, since git tags often carry it.'],
    ],
    fields: [f.text('a', 'First version', '1.10.0'), f.text('b', 'Second version', '1.9.0')],
    run: (v) => {
      const parse = (s: string): { core: number[]; pre: string[] } | null => {
        const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(s.trim());
        return m ? { core: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ? m[4].split('.') : [] } : null;
      };
      const [a, b] = [parse(v.a), parse(v.b)];
      if (!a || !b) return [msg('error', 'Write each version as major.minor.patch, for example 2.4.1 or 1.0.0-beta.2.')];
      let c = 0;
      for (let i = 0; i < 3 && !c; i++) c = Math.sign(a.core[i] - b.core[i]);
      if (!c) {
        if (!a.pre.length || !b.pre.length) c = a.pre.length ? -1 : b.pre.length ? 1 : 0;
        else
          for (let i = 0; i < Math.max(a.pre.length, b.pre.length) && !c; i++) {
            const [x, y] = [a.pre[i], b.pre[i]];
            if (x === undefined) c = -1;
            else if (y === undefined) c = 1;
            else if (/^\d+$/.test(x) && /^\d+$/.test(y)) c = Math.sign(Number(x) - Number(y));
            else if (/^\d+$/.test(x)) c = -1;
            else if (/^\d+$/.test(y)) c = 1;
            else c = x < y ? -1 : x > y ? 1 : 0;
          }
      }
      const [x, y] = [v.a.trim(), v.b.trim()];
      return [msg('info', c === 0 ? `${x} and ${y} are equal.` : c > 0 ? `${x} is newer than ${y}.` : `${x} is older than ${y}.`)];
    },
    checks: [
      { includes: ['1.10.0 is newer than 1.9.0.'] },
      { values: { a: '1.0.0-alpha', b: '1.0.0' }, includes: ['1.0.0-alpha is older than 1.0.0.'] },
      { values: { a: 'v2.0.0+b1', b: '2.0.0' }, includes: ['are equal'] },
      { values: { a: '1.0.0-rc.2', b: '1.0.0-rc.10' }, includes: ['older'] },
      { values: { a: '1.2', b: '1.2.3' }, includes: ['major.minor.patch'] },
    ],
    related: ['regex-tester', 'unix-timestamp'],
  }),
  DEV({
    slug: 'css-specificity-calculator',
    name: 'CSS Specificity Calculator',
    title: 'CSS Specificity Calculator: Score Any Selector',
    desc: 'Calculate the specificity of a CSS selector as three numbers for ids, classes and elements, to see which rule wins. Free, private and instant.',
    lead: 'Paste a CSS selector and see its specificity score.',
    about:
      'When two rules target the same element, the one with higher specificity wins. Specificity is counted in three columns: ids, then classes, attributes and pseudo-classes, then element names and pseudo-elements. A selector with one id beats any number of classes. The tool counts each column for the selector you give and writes the score as three numbers.',
    steps: ['Paste one selector per line.', 'Read the three-part score.', 'Compare scores to see which rule wins.'],
    faq: [
      [
        'How is specificity ordered?',
        'Compare the columns from left to right. The first column that differs decides, so one id (1,0,0) beats ten classes (0,10,0).',
      ],
      [
        'Does !important change it?',
        'It overrides specificity completely for that declaration. Avoid it where you can, because it makes later overrides hard to write.',
      ],
      [
        'What about :where and :is?',
        ':where adds nothing to specificity, while :is and :not take the score of their most specific argument. This tool counts simple selectors and does not model those.',
      ],
      [
        'Do inline styles count?',
        'Yes, and they beat all selectors. A style attribute on the element acts as a fourth, higher column that no stylesheet selector can match.',
      ],
    ],
    fields: [f.area('sel', 'Selectors (one per line)', '#nav .item:hover a::before\nul li a\n.card.active', { rows: 4, mono: true })],
    run: (v) => {
      const rows = v.sel
        .split(/\r?\n/)
        .filter((l) => l.trim())
        .map((l) => {
          let s = l.trim();
          const take = (re: RegExp): number => {
            const n = (s.match(re) ?? []).length;
            s = s.replace(re, ' ');
            return n;
          };
          const ids = take(/#[\w-]+/g);
          const attrs = take(/\[[^\]]*\]/g);
          const pe = take(/::[\w-]+/g);
          const cls = take(/\.[\w-]+/g);
          const pc = take(/:[\w-]+(?:\([^)]*\))?/g);
          const el = (s.match(/[A-Za-z][\w-]*/g) ?? []).length;
          return [l.trim(), `${ids},${cls + attrs + pc},${el + pe}`];
        });
      return rows.length ? [{ kind: 'table', head: ['Selector', 'Specificity (ids, classes, elements)'], rows }] : [msg('info', 'Paste a selector.')];
    },
    checks: [{ includes: ['#nav .item:hover a::before\t1,2,2', 'ul li a\t0,0,3', '.card.active\t0,2,0'] }],
    related: ['css-minifier', 'regex-tester'],
  }),
  DEV({
    slug: 'string-byte-length',
    name: 'String Length and Byte Counter',
    title: 'String Byte Length: UTF-8 Bytes, Characters and Code Points',
    desc: 'Count a text in UTF-8 bytes, UTF-16 units, Unicode code points and visible characters. Useful for database and API limits. Free and private.',
    lead: 'See how long your text is in bytes, code points and visible characters.',
    about:
      'A string has several lengths. The number of bytes in UTF-8 matters for database columns and API limits, the number of UTF-16 units is what JavaScript reports as length, and code points count each Unicode character once. Visible characters, called graphemes, treat an emoji or a letter with an accent as one. The tool shows all four, since they differ for anything beyond plain English letters.',
    steps: ['Paste your text.', 'Read the four counts.', 'Compare the right one with your limit.'],
    faq: [
      [
        'Why do the counts differ?',
        'Plain letters take one byte in UTF-8, accented letters two, and most emoji four. So the byte count is higher than the number of characters you see.',
      ],
      [
        'Which count do databases use?',
        'It depends on the column type. VARCHAR(255) in MySQL counts characters, while some systems limit bytes. Check the documentation of your database.',
      ],
      [
        'Why does JavaScript give a different length?',
        'It counts UTF-16 units, and an emoji outside the basic plane uses two of them, so "😀".length is 2 even though it looks like one character.',
      ],
      ['What is a grapheme?', 'What a person sees as one character. A flag or a family emoji may be several code points joined together but is one grapheme.'],
    ],
    fields: [f.area('t', 'Text', 'café 😀', { rows: 4 })],
    run: (v) => {
      const seg = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(v.t)].length;
      return [
        stats(
          ['Visible characters', String(seg)],
          ['Unicode code points', String([...v.t].length)],
          ['UTF-16 units', String(v.t.length)],
          ['UTF-8 bytes', String(new TextEncoder().encode(v.t).length)],
        ),
      ];
    },
    checks: [
      { includes: ['Visible characters: 6', 'Unicode code points: 6', 'UTF-16 units: 7', 'UTF-8 bytes: 10'] },
      { values: { t: '' }, includes: ['UTF-8 bytes: 0'] },
    ],
    related: ['character-counter', 'unicode-inspector'],
  }),
  DEV({
    slug: 'curl-command-builder',
    name: 'cURL Command Builder',
    title: 'cURL Command Builder: Turn a Request Into a Command',
    desc: 'Build a cURL command from a method, URL, headers and body, with correct quoting. Free, private and instant, nothing is sent anywhere.',
    lead: 'Fill in the request and copy the cURL command that makes it.',
    about:
      'Choose the method, enter the address, add headers one per line and an optional body. The tool writes a cURL command with single-quote escaping, so a quote inside your body cannot break the command. It does not send the request. Never paste real secrets into any online tool, and replace tokens with placeholders before sharing a command.',
    steps: ['Choose the method and enter the address.', 'Add headers and a body if needed.', 'Copy the command into a terminal.'],
    faq: [
      ['Does the tool send the request?', 'No. It only writes the command text. Nothing leaves your browser, and you run the command yourself in a terminal.'],
      [
        'How are quotes handled?',
        'Values go in single quotes, and any single quote inside is written as the four characters that close, escape and reopen the quote, which works in bash and zsh.',
      ],
      [
        'Will it work on Windows?',
        'On Windows, use Git Bash or WSL for the exact result. The standard Command Prompt and PowerShell quote differently and may need changes.',
      ],
      ['Should I include my API key?', 'Use a placeholder such as YOUR_TOKEN. A real key in a command can end up in shell history, chat logs and screenshots.'],
    ],
    fields: [
      f.select('method', 'Method', 'POST', [
        ['GET', 'GET'],
        ['POST', 'POST'],
        ['PUT', 'PUT'],
        ['PATCH', 'PATCH'],
        ['DELETE', 'DELETE'],
      ]),
      f.text('url', 'Address', 'https://api.example.com/items'),
      f.area('headers', 'Headers (one per line)', 'Content-Type: application/json', { rows: 3, mono: true }),
      f.area('body', 'Body (optional)', '{"name":"x"}', { rows: 3, mono: true }),
    ],
    run: (v) => {
      const q = (s: string): string => `'${s.replace(/'/g, "'\\''")}'`;
      if (!/^https?:\/\//.test(v.url.trim())) return [msg('error', 'The address must start with http:// or https://.')];
      const parts = [
        `curl -X ${v.method} ${q(v.url.trim())}`,
        ...v.headers
          .split(/\r?\n/)
          .filter((h) => h.trim())
          .map((h) => `-H ${q(h.trim())}`),
      ];
      if (v.body.trim() && v.method !== 'GET') parts.push(`-d ${q(v.body.trim())}`);
      return [out(parts.join(' \\\n  '), 'Command', 6)];
    },
    checks: [
      { includes: ["curl -X POST 'https://api.example.com/items' \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"name\":\"x\"}'"] },
      { values: { body: "it's" }, includes: ["-d 'it'\\''s'"] },
      { values: { url: 'ftp://x' }, includes: ['http://'] },
    ],
    related: ['http-status-codes', 'url-parser'],
  }),
];

export const TEXT_G = [
  TEXT({
    slug: 'line-ending-converter',
    name: 'Line Ending Converter',
    title: 'Line Ending Converter: LF, CRLF and CR',
    desc: 'Convert text between Unix (LF), Windows (CRLF) and old Mac (CR) line endings, and count each kind found. Free, private and instant.',
    lead: 'Change the line endings of a text and see which kinds it contains.',
    about:
      'Systems mark the end of a line differently: Unix and modern macOS use a line feed (LF), Windows uses a carriage return followed by a line feed (CRLF) and very old Mac systems used a carriage return (CR). Files that mix them can break scripts and cause noisy diffs. The tool counts each kind and rewrites the whole text with the one you choose.',
    steps: ['Paste your text.', 'Choose the line ending you want.', 'Copy the converted text.'],
    faq: [
      [
        'Which one should I use?',
        'Use LF for code, scripts and web files, and CRLF only where a Windows tool needs it. Git can convert them for you with its autocrlf setting.',
      ],
      [
        'Why do shell scripts fail with CRLF?',
        'The carriage return becomes part of each command, so a script written on Windows may fail on Linux with an error about a bad interpreter.',
      ],
      ['How can I see the endings?', 'The counts above the result show how many of each kind were found. A text with both LF and CRLF has mixed endings.'],
      [
        'Does the pasted text keep its line endings?',
        'Browsers may normalise line breaks when you paste into a box, so the count reflects what the browser kept. Files read directly keep theirs.',
      ],
    ],
    fields: [
      f.area('t', 'Text', 'one\ntwo\nthree', { rows: 5 }),
      f.select('to', 'Convert to', 'lf', [
        ['lf', 'LF (Unix)'],
        ['crlf', 'CRLF (Windows)'],
        ['cr', 'CR (old Mac)'],
      ]),
    ],
    run: (v) => {
      const crlf = (v.t.match(/\r\n/g) ?? []).length;
      const lf = (v.t.match(/\n/g) ?? []).length - crlf;
      const cr = (v.t.match(/\r/g) ?? []).length - crlf;
      const res = v.t.replace(/\r\n|\r|\n/g, v.to === 'crlf' ? '\r\n' : v.to === 'cr' ? '\r' : '\n');
      return [stats(['LF found', String(lf)], ['CRLF found', String(crlf)], ['CR found', String(cr)]), out(res, 'Converted text')];
    },
    checks: [
      { includes: ['LF found: 2', 'CRLF found: 0', 'CR found: 0'] },
      { values: { to: 'crlf' }, includes: ['one\r\ntwo\r\nthree'] },
      { values: { t: 'a\r\nb\rc\nd' }, includes: ['LF found: 1', 'CRLF found: 1', 'CR found: 1'] },
    ],
    related: ['whitespace-visualizer', 'trim-whitespace'],
  }),
  TEXT({
    slug: 'tab-space-converter',
    name: 'Tabs to Spaces Converter',
    title: 'Tabs to Spaces Converter (and Back) for Code and Text',
    desc: 'Convert tab characters to spaces, or leading spaces to tabs, with the tab width you choose. Free, private and instant.',
    lead: 'Swap tabs and spaces in your indentation, with a width you set.',
    about:
      'Teams disagree on tabs and spaces, and mixed indentation looks ragged in different editors. Choose how many spaces make a tab, then convert every tab to that many spaces, or turn each group of leading spaces back into tabs. Only the indentation at the start of a line is changed when going from spaces to tabs, so spaces inside a line are left alone.',
    steps: ['Paste your text.', 'Choose the direction and tab width.', 'Copy the result.'],
    faq: [
      [
        'Which is better, tabs or spaces?',
        "Neither is right for everyone. Spaces look the same everywhere, and tabs let each reader choose their width. Follow your project's style guide and keep it consistent.",
      ],
      [
        'What tab width should I pick?',
        'Two or four spaces are the most common. The width you convert with must match how the code was written, or the indentation will shift.',
      ],
      [
        'Are spaces inside a line changed?',
        'When converting to tabs, only leading spaces are grouped into tabs. Spaces in the middle of a line are never changed, so alignment in comments stays.',
      ],
      [
        'Why does a partial group of spaces stay?',
        'Spaces that do not fill a whole tab, for example 6 spaces with a width of 4, become one tab plus 2 spaces so no alignment is lost.',
      ],
    ],
    fields: [
      f.area('t', 'Text', '\tindented\n\t\tdeeper', { rows: 5, mono: true }),
      f.select('dir', 'Convert', 'toSpaces', [
        ['toSpaces', 'Tabs to spaces'],
        ['toTabs', 'Leading spaces to tabs'],
      ]),
      f.num('w', 'Spaces per tab', 4, { min: 1, max: 16, step: 1 }),
    ],
    run: (v) => {
      const w = Math.min(16, Math.max(1, Math.floor(num(v.w)) || 4));
      if (v.dir === 'toSpaces') return [out(v.t.replace(/\t/g, ' '.repeat(w)), 'Converted text')];
      return [
        out(
          v.t
            .split('\n')
            .map((l) => l.replace(/^ +/, (sp) => '\t'.repeat(Math.floor(sp.length / w)) + ' '.repeat(sp.length % w)))
            .join('\n'),
          'Converted text',
        ),
      ];
    },
    checks: [
      { includes: ['    indented\n        deeper'] },
      { values: { dir: 'toTabs', t: '      six\n    four' }, includes: ['\t  six\n\tfour'] },
      { values: { w: '2' }, includes: ['  indented\n    deeper'] },
    ],
    related: ['trim-whitespace', 'line-ending-converter'],
  }),
  TEXT({
    slug: 'word-wrap-tool',
    name: 'Word Wrap Tool',
    title: 'Word Wrap Tool: Wrap Text at a Fixed Line Width',
    desc: 'Wrap text at a set number of characters without breaking words, as for emails, commit messages and plain text files. Free and private.',
    lead: 'Break long lines at a width you choose, keeping whole words together.',
    about:
      'Plain text files, emails and commit messages are often wrapped at a fixed width, such as 72 or 80 characters. The tool breaks each paragraph into lines no longer than the width, moving whole words down to the next line. A word longer than the width is left on a line of its own, unbroken. Blank lines between paragraphs are kept.',
    steps: ['Paste your text.', 'Set the line width.', 'Copy the wrapped text.'],
    faq: [
      [
        'What width should I use?',
        'Seventy-two is common for commit messages and emails, and 80 for code and terminals. Pick the one your project or program expects.',
      ],
      [
        'What happens to a very long word?',
        'A word longer than the width, such as a long web address, stays whole on its own line, so it is never cut in the middle.',
      ],
      ['Are paragraphs kept?', 'Yes. Blank lines stay where they were, and each paragraph is wrapped on its own, so the structure of your text is not lost.'],
      ['Can I undo the wrapping?', 'Use the remove line breaks tool and keep paragraph breaks, which joins the wrapped lines back into flowing paragraphs.'],
    ],
    fields: [
      f.area('t', 'Text', 'The quick brown fox jumps over the lazy dog', { rows: 5 }),
      f.num('w', 'Line width (characters)', 20, { min: 5, max: 200, step: 1 }),
    ],
    run: (v) => {
      const w = Math.min(200, Math.max(5, Math.floor(num(v.w)) || 72));
      const wrap = (p: string): string => {
        const lines: string[] = [];
        let cur = '';
        for (const word of p.split(/\s+/).filter(Boolean)) {
          if (cur && cur.length + 1 + word.length > w) {
            lines.push(cur);
            cur = word;
          } else cur = cur ? `${cur} ${word}` : word;
        }
        if (cur) lines.push(cur);
        return lines.join('\n');
      };
      return [
        out(
          v.t
            .replace(/\r\n?/g, '\n')
            .split(/\n{2,}/)
            .map(wrap)
            .join('\n\n'),
          'Wrapped text',
        ),
      ];
    },
    checks: [
      { includes: ['The quick brown fox\njumps over the lazy\ndog'] },
      { values: { w: '40' }, includes: ['The quick brown fox jumps over the lazy\ndog'] },
      { values: { t: 'a\n\nb' }, includes: ['a\n\nb'] },
    ],
    related: ['remove-line-breaks', 'line-counter'],
  }),
  TEXT({
    slug: 'longest-word-finder',
    name: 'Longest Word Finder',
    title: 'Longest Word Finder: The Longest Words in Your Text',
    desc: 'Find the longest word in a text and list the top five with their lengths, plus the average word length. Free, private and instant.',
    lead: 'Paste a text to see its longest words and the average word length.',
    about:
      'Words are found as runs of letters, digits and apostrophes. The longest are listed with their length, and the average word length is worked out across the whole text. Average word length is a rough guide to how complex writing is: everyday English averages about 4.7 letters, and technical writing is usually higher.',
    steps: ['Paste your text.', 'Read the longest words.', 'Check the average length.'],
    faq: [
      [
        'How are words counted?',
        'A word is a run of letters, digits and apostrophes. Hyphenated words are counted as two, and punctuation is not part of a word.',
      ],
      ['What if two words tie?', 'Words of equal length are listed in the order they first appear in the text, and each distinct word is listed once.'],
      [
        'What is a typical average word length?',
        'Around 4.7 letters for general English. Long averages suggest formal or technical writing, which may be harder for some readers.',
      ],
      [
        'Does it ignore case?',
        'The case of the word is kept as written, but the same word in different case is counted as one entry in the list of the longest.',
      ],
    ],
    fields: [f.area('t', 'Text', 'A programmer wrote extraordinary code', { rows: 4 })],
    run: (v) => {
      const w = v.t.match(/[\p{L}\p{N}']+/gu) ?? [];
      if (!w.length) return [msg('info', 'Type some text.')];
      const seen = new Set<string>();
      const uniq = w.filter((x) => !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()));
      const top = [...uniq].sort((a, b) => b.length - a.length).slice(0, 5);
      return [
        stats(['Longest word', top[0]], ['Words', String(w.length)], ['Average length', (w.reduce((a, x) => a + x.length, 0) / w.length).toFixed(1)]),
        { kind: 'table', head: ['Word', 'Length'], rows: top.map((x) => [x, String(x.length)]) },
      ];
    },
    checks: [{ includes: ['Longest word: extraordinary', 'Words: 5', 'Average length: 6.6', 'extraordinary\t13', 'programmer\t10'] }],
    related: ['word-counter', 'readability-score'],
  }),
];

export const GENERATORS_C = [
  GEN({
    slug: 'random-ip-generator',
    name: 'Random IP Address Generator',
    title: 'Random IP Address Generator for Testing',
    desc: 'Generate random IPv4 addresses for tests and mock data, from private ranges or the full public space. Free, private and instant.',
    lead: 'Create a list of random IPv4 addresses for tests, logs and examples.',
    about:
      'Pick a range and how many addresses you need. Private addresses come from the ranges reserved for internal networks, 10.x.x.x, 172.16 to 172.31 and 192.168.x.x, which are safe to use in examples because they are never routed on the internet. Documentation addresses come from the three blocks set aside for examples. These are made-up values and not real devices.',
    steps: ['Choose the range and the number of addresses.', 'Read the list.', 'Generate again for another set.'],
    faq: [
      [
        'Are these addresses real?',
        'They are random numbers in a valid form. A public one may belong to a real machine, so never scan or connect to addresses you did not choose yourself.',
      ],
      [
        'Which should I use in documentation?',
        'Use the documentation blocks 192.0.2.0/24, 198.51.100.0/24 and 203.0.113.0/24. They are reserved for examples and will never be assigned to anyone.',
      ],
      [
        'Why use private addresses?',
        'They are reserved for internal networks, so they are the safest choice for test data that must look real without pointing at a public host.',
      ],
      ['Does it make IPv6 addresses?', 'No. It makes IPv4 only. IPv6 addresses are much longer and need their own generator.'],
    ],
    fields: [
      f.num('n', 'How many addresses', 5, { min: 1, max: 100, step: 1 }),
      f.select('kind', 'Range', 'private', [
        ['private', 'Private networks'],
        ['doc', 'Documentation blocks'],
        ['public', 'Anywhere (may be real hosts)'],
      ]),
    ],
    run: (v, ctx) => {
      const n = Math.min(100, Math.max(1, Math.floor(num(v.n)) || 5));
      const one = (): string => {
        if (v.kind === 'doc') {
          const b = [
            [192, 0, 2],
            [198, 51, 100],
            [203, 0, 113],
          ][ctx.int(3)];
          return `${b.join('.')}.${ctx.int(254) + 1}`;
        }
        if (v.kind === 'public') return `${ctx.int(223) + 1}.${ctx.int(256)}.${ctx.int(256)}.${ctx.int(254) + 1}`;
        const t = ctx.int(3);
        return t === 0
          ? `10.${ctx.int(256)}.${ctx.int(256)}.${ctx.int(254) + 1}`
          : t === 1
            ? `172.${16 + ctx.int(16)}.${ctx.int(256)}.${ctx.int(254) + 1}`
            : `192.168.${ctx.int(256)}.${ctx.int(254) + 1}`;
      };
      return [
        { kind: 'list', label: 'Addresses', items: Array.from({ length: n }, one), copy: true },
        msg('info', 'Sample at build time; press the button for new addresses in your browser.'),
      ];
    },
    checks: [{ includes: ['Sample at build time; press the button for new addresses'] }],
    related: ['ip-address-validator', 'cidr-calculator'],
  }),
  GEN({
    slug: 'mac-address-generator',
    name: 'Random MAC Address Generator',
    title: 'Random MAC Address Generator for Testing',
    desc: 'Generate random MAC addresses in colon, hyphen or dot format, with the locally administered bit set so they cannot clash with real hardware.',
    lead: 'Create random MAC addresses for tests, labs and virtual machines.',
    about:
      'A MAC address has six bytes written in hex. The first byte carries two flags: the lowest bit marks multicast and the next marks a locally administered address. These addresses are made with the local bit set and the multicast bit clear, which is the right form for self-assigned addresses in virtual machines and tests, and they will not collide with manufacturer-assigned ones.',
    steps: ['Choose the format and how many addresses.', 'Read the list.', 'Generate again for a new set.'],
    faq: [
      [
        'What is a locally administered address?',
        'One that was assigned by software or an administrator rather than burned in by the manufacturer. The second-lowest bit of the first byte is set to one.',
      ],
      [
        'Can I use them for real devices?',
        'They suit virtual machines, containers and lab networks. Changing the MAC of real hardware may break network rules, so check your policy first.',
      ],
      [
        'Which format should I use?',
        'Colons are standard on Linux and macOS, hyphens are common on Windows and dots are used by some Cisco equipment. All carry the same value.',
      ],
      [
        'Is a clash possible?',
        'It is very unlikely but not impossible, as there are 2^46 possible values in this form. Check with a scan if a clash would cause trouble.',
      ],
    ],
    fields: [
      f.num('n', 'How many addresses', 5, { min: 1, max: 100, step: 1 }),
      f.select('fmt', 'Format', ':', [
        [':', 'Colons (02:ab:cd:ef:12:34)'],
        ['-', 'Hyphens (02-AB-CD-EF-12-34)'],
        ['.', 'Dots (02ab.cdef.1234)'],
      ]),
      f.check('upper', 'Upper case'),
    ],
    run: (v, ctx) => {
      const n = Math.min(100, Math.max(1, Math.floor(num(v.n)) || 5));
      const one = (): string => {
        const b = Array.from({ length: 6 }, () => ctx.int(256));
        b[0] = (b[0] & 0xfc) | 0x02;
        const h = b.map((x) => x.toString(16).padStart(2, '0'));
        const s = v.fmt === '.' ? `${h[0]}${h[1]}.${h[2]}${h[3]}.${h[4]}${h[5]}` : h.join(v.fmt);
        return isOn(v.upper) ? s.toUpperCase() : s;
      };
      return [
        { kind: 'list', label: 'Addresses', items: Array.from({ length: n }, one), copy: true },
        msg('info', 'Sample at build time; press the button for new MAC addresses in your browser.'),
      ];
    },
    checks: [{ includes: ['Sample at build time; press the button for new MAC addresses'] }],
    related: ['random-ip-generator', 'uuid-generator'],
  }),
];

export const SECURITY_D = [
  SECURITY({
    slug: 'uuid-validator',
    name: 'UUID Validator',
    title: 'UUID Validator: Check Format, Version and Variant',
    desc: 'Check whether a string is a valid UUID and see its version and variant, from time-based version 1 to random version 4. Free and private.',
    lead: 'Paste a UUID to see if it is valid and which version it is.',
    about:
      'A UUID is 32 hexadecimal digits in five groups, in the pattern 8-4-4-4-12. The first digit of the third group is the version, such as 1 for time-based and 4 for random, and the first digit of the fourth group shows the variant. The tool checks the layout and reads both. It cannot tell whether a UUID is truly random or was ever issued.',
    steps: ['Paste the UUID.', 'Read the validity, version and variant.', 'Fix the format if it is flagged.'],
    faq: [
      [
        'What do the versions mean?',
        'Version 1 uses the time and a node, 3 and 5 hash a name, 4 is random and 7 is time-ordered random. Version 4 is by far the most common today.',
      ],
      [
        'Are braces and uppercase allowed?',
        'Braces, a urn:uuid: prefix and capital letters are accepted and removed before checking. The value itself is compared in lower case.',
      ],
      ['Does valid mean unique?', 'No. A valid format only means the digits are laid out correctly. Uniqueness comes from the way the value was generated.'],
      ['What is the nil UUID?', 'All zeros, 00000000-0000-0000-0000-000000000000. It is a valid special value meaning no UUID, and has no version.'],
    ],
    fields: [f.text('u', 'UUID', '550e8400-e29b-41d4-a716-446655440000')],
    run: (v) => {
      const s = v.u
        .trim()
        .toLowerCase()
        .replace(/^urn:uuid:/, '')
        .replace(/^\{|\}$/g, '');
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s))
        return [stats(['Valid', 'No']), msg('error', 'A UUID looks like 550e8400-e29b-41d4-a716-446655440000: groups of 8, 4, 4, 4 and 12 hex digits.')];
      if (s === '00000000-0000-0000-0000-000000000000') return [stats(['Valid', 'Yes'], ['Type', 'Nil UUID'])];
      const ver = Number.parseInt(s[14], 16);
      const vr = Number.parseInt(s[19], 16);
      const variant = vr < 8 ? 'Reserved (NCS)' : vr < 12 ? 'RFC 4122 / RFC 9562' : vr < 14 ? 'Microsoft' : 'Reserved (future)';
      return [stats(['Valid', 'Yes'], ['Version', String(ver)], ['Variant', variant], ['Normalised', s])];
    },
    checks: [
      { includes: ['Valid: Yes', 'Version: 4', 'Variant: RFC 4122 / RFC 9562'] },
      { values: { u: '123E4567-E89B-12D3-A456-426614174000' }, includes: ['Version: 1'] },
      { values: { u: '123' }, includes: ['Valid: No'] },
      { values: { u: '00000000-0000-0000-0000-000000000000' }, includes: ['Nil UUID'] },
    ],
    related: ['uuid-generator', 'hash-generator'],
  }),
  SECURITY({
    slug: 'base32-encoder',
    name: 'Base32 Encoder and Decoder',
    title: 'Base32 Encoder and Decoder (RFC 4648)',
    desc: 'Encode text to Base32 and decode Base32 back to text using the RFC 4648 alphabet, with padding. Free, private and instant.',
    lead: 'Convert text to Base32 and back, as used in one-time password secrets.',
    about:
      'Base32 writes data using 32 safe characters, the capital letters A to Z and the digits 2 to 7, in groups that end with equals signs as padding. It is longer than Base64 but avoids look-alike characters and is not case sensitive in practice, which is why authenticator app secrets use it. It is an encoding, not encryption.',
    steps: ['Choose encode or decode.', 'Paste your text or Base32.', 'Copy the result.'],
    faq: [
      [
        'Where is Base32 used?',
        'In the secret keys shown when you set up an authenticator app, in some file systems and in places where case and look-alike letters cause trouble.',
      ],
      ['Is it secure?', 'No. It is a reversible encoding like Base64, and anyone can decode it. It hides nothing.'],
      [
        'Why are there equals signs at the end?',
        'Base32 works in blocks of five bytes. When the data does not fill a block, equals signs pad the output to a multiple of eight characters.',
      ],
      [
        'What if decoding fails?',
        'The input has a character outside A to Z and 2 to 7. Spaces and lower case letters are accepted and cleaned before decoding.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'encode', [
        ['encode', 'Text to Base32'],
        ['decode', 'Base32 to text'],
      ]),
      f.area('t', 'Input', 'foobar', { rows: 3, mono: true }),
    ],
    run: (v) => {
      const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
      if (v.mode === 'decode') {
        const s = v.t.toUpperCase().replace(/[\s=]/g, '');
        if (/[^A-Z2-7]/.test(s)) return [msg('error', 'Base32 uses only the letters A to Z and the digits 2 to 7.')];
        let bits = '';
        for (const c of s) bits += A.indexOf(c).toString(2).padStart(5, '0');
        const bytes = (bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2));
        try {
          return [out(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes)), 'Text', 3)];
        } catch {
          return [msg('error', 'Those bytes are not valid UTF-8 text.')];
        }
      }
      let bits = [...new TextEncoder().encode(v.t)].map((b) => b.toString(2).padStart(8, '0')).join('');
      while (bits.length % 5) bits += '0';
      let res = (bits.match(/.{5}/g) ?? []).map((b) => A[parseInt(b, 2)]).join('');
      while (res.length % 8) res += '=';
      return [out(res, 'Base32', 3)];
    },
    checks: [
      { includes: ['MZXW6YTBOI======'] },
      { values: { t: 'foo' }, includes: ['MZXW6==='] },
      { values: { t: 'f' }, includes: ['MY======'] },
      { values: { mode: 'decode', t: 'MZXW6YTBOI======' }, includes: ['foobar'] },
      { values: { mode: 'decode', t: '1' }, includes: ['digits 2 to 7'] },
    ],
    related: ['base64', 'hex-text-converter'],
  }),
];

export const TIME_D = [
  TIME({
    slug: 'day-of-year-calculator',
    name: 'Day of the Year Calculator',
    title: 'Day of the Year Calculator: Which Day Number Is a Date?',
    desc: 'Find the day number of any date in its year, the days left in the year and the quarter. Handles leap years. Free, private and instant.',
    lead: 'Pick a date to see its day number, from 1 to 365 or 366.',
    about:
      'The day of the year counts from 1 on 1 January. The tool adds up the days in the months before the date and then the day of the month, allowing for 29 February in leap years. It also shows how many days remain in the year, the quarter and the percentage of the year gone. Ordinal dates such as 2026-340 are used in some logs and industries.',
    steps: ['Pick a date.', 'Read the day number and days left.', 'Copy the ordinal date if you need it.'],
    faq: [
      [
        'What is an ordinal date?',
        'A date written as the year and the day number, such as 2026-340. It is part of ISO 8601 and is used in logs, aviation and manufacturing.',
      ],
      ['Does it handle leap years?', 'Yes. In a leap year, every date from 1 March onward is one day higher than in a common year, and the year has 366 days.'],
      ['How many days are left?', 'The days in the year minus the day number, so 31 December has none left and 1 January has 364 or 365.'],
      [
        'What is a quarter?',
        'A block of three months: January to March is the first quarter, April to June the second, and so on. Companies may use different fiscal quarters.',
      ],
    ],
    fields: [dateField('d', 'Date', '2026-12-06')],
    run: (v) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.d);
      if (!m) return [msg('error', 'Pick a date.')];
      const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      const dim = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      if (mo < 1 || mo > 12 || da < 1 || da > dim[mo - 1]) return [msg('error', 'That date does not exist.')];
      const day = dim.slice(0, mo - 1).reduce((a, b) => a + b, 0) + da;
      const total = leap ? 366 : 365;
      return [
        stats(
          ['Day of the year', String(day)],
          ['Days left in year', String(total - day)],
          ['Days in year', String(total)],
          ['Quarter', `Q${Math.ceil(mo / 3)}`],
          ['Ordinal date', `${y}-${String(day).padStart(3, '0')}`],
          ['Year completed', `${((day / total) * 100).toFixed(1)}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Day of the year: 340', 'Days left in year: 25', 'Quarter: Q4', 'Ordinal date: 2026-340'] },
      { values: { d: '2024-03-01' }, includes: ['Day of the year: 61', 'Days in year: 366'] },
      { values: { d: '2026-02-30' }, includes: ['does not exist'] },
    ],
    related: ['week-number-calculator', 'leap-year-checker'],
  }),
  TIME({
    slug: 'fiscal-quarter-finder',
    name: 'Fiscal Quarter Finder',
    title: 'Fiscal Quarter Finder: Quarter and Fiscal Year of a Date',
    desc: 'Find the fiscal quarter and fiscal year of any date for a year that starts in the month you choose. Free, private and instant.',
    lead: 'Choose when your fiscal year starts and see which quarter a date falls in.',
    about:
      'Many organisations run their financial year from a month other than January, for example April in the UK public sector, July in Australia and October in the US federal government. Each quarter is three months from the start month. The fiscal year is usually named after the calendar year in which it ends, though some companies name it after the year it starts.',
    steps: ['Pick the date.', 'Choose the month your fiscal year starts.', 'Read the quarter and fiscal year.'],
    faq: [
      [
        'How is the fiscal year named?',
        'Most often by the year in which it ends, so a year from April 2026 to March 2027 is FY2027. Some companies use the starting year, so check your own convention.',
      ],
      [
        'What if the year starts in January?',
        'Then fiscal and calendar years are the same, quarters follow the usual calendar blocks and the fiscal year takes the calendar year.',
      ],
      [
        'Do all quarters have the same length?',
        'They are three months each, but the number of days varies a little, from 89 to 92, because months differ in length.',
      ],
      [
        'Which fiscal year starts do governments use?',
        "The US federal government starts on 1 October, the UK and India on 1 April, Australia on 1 July and Canada's federal government on 1 April.",
      ],
    ],
    fields: [
      dateField('d', 'Date', '2026-12-06'),
      f.select('start', 'Fiscal year starts in', '4', [
        ['1', 'January'],
        ['2', 'February'],
        ['3', 'March'],
        ['4', 'April'],
        ['5', 'May'],
        ['6', 'June'],
        ['7', 'July'],
        ['8', 'August'],
        ['9', 'September'],
        ['10', 'October'],
        ['11', 'November'],
        ['12', 'December'],
      ]),
    ],
    run: (v) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.d);
      if (!m) return [msg('error', 'Pick a date.')];
      const [y, mo] = [Number(m[1]), Number(m[2])];
      const s = Number(v.start);
      const offset = (mo - s + 12) % 12;
      const fy = s === 1 ? y : mo >= s ? y + 1 : y;
      return [
        stats(
          ['Fiscal quarter', `Q${Math.floor(offset / 3) + 1}`],
          ['Fiscal year (named by its end)', `FY${fy}`],
          ['Month of the fiscal year', String(offset + 1)],
        ),
      ];
    },
    checks: [
      { includes: ['Fiscal quarter: Q3', 'Fiscal year (named by its end): FY2027', 'Month of the fiscal year: 9'] },
      { values: { start: '1' }, includes: ['Fiscal quarter: Q4', 'FY2026'] },
      { values: { d: '2026-03-31' }, includes: ['Fiscal quarter: Q4', 'FY2026'] },
    ],
    related: ['day-of-year-calculator', 'date-add'],
  }),
];

export const DESIGN_D = [
  DESIGN({
    slug: 'css-filter-generator',
    name: 'CSS Filter Generator',
    title: 'CSS Filter Generator: Blur, Brightness, Contrast and More',
    desc: 'Build a CSS filter value with blur, brightness, contrast, grayscale, saturation and hue rotation, with a live preview. Free and private.',
    lead: 'Adjust the sliders to design a CSS filter and copy the code.',
    about:
      'The CSS filter property applies image effects to any element. This tool combines blur, brightness, contrast, grayscale, saturation and hue rotation. Only the values you changed from their neutral setting are written, so the code stays short. The preview applies the filter to a colour block, and you can use the same line on photos, buttons and backgrounds.',
    steps: ['Move the sliders.', 'Check the preview.', 'Copy the CSS line.'],
    faq: [
      [
        'What are the neutral values?',
        'Brightness, contrast and saturation are neutral at 100 percent. Blur and hue rotation are neutral at zero, and grayscale is neutral at zero percent.',
      ],
      [
        'Does the order of filters matter?',
        'Yes. Filters are applied in the order written, so blur then brightness can look different from brightness then blur. The tool uses a fixed, sensible order.',
      ],
      [
        'Does it work on images?',
        'Yes, the filter property works on images, videos and any other element. It changes how the element is drawn and does not alter the file.',
      ],
      ['Is it fast?', 'A small blur is cheap, but large blur values on big areas can slow down older devices, so test on a phone before relying on them.'],
    ],
    fields: [
      f.range('blur', 'Blur (px)', 0, 0, 20),
      f.range('brightness', 'Brightness (%)', 110, 0, 200),
      f.range('contrast', 'Contrast (%)', 100, 0, 200),
      f.range('grayscale', 'Grayscale (%)', 0, 0, 100),
      f.range('saturate', 'Saturation (%)', 120, 0, 300),
      f.range('hue', 'Hue rotation (deg)', 0, 0, 360),
    ],
    run: (v) => {
      const parts = [
        num(v.blur) && `blur(${Math.round(num(v.blur))}px)`,
        num(v.brightness) !== 100 && `brightness(${Math.round(num(v.brightness))}%)`,
        num(v.contrast) !== 100 && `contrast(${Math.round(num(v.contrast))}%)`,
        num(v.grayscale) && `grayscale(${Math.round(num(v.grayscale))}%)`,
        num(v.saturate) !== 100 && `saturate(${Math.round(num(v.saturate))}%)`,
        num(v.hue) && `hue-rotate(${Math.round(num(v.hue))}deg)`,
      ].filter(Boolean) as string[];
      const value = parts.length ? parts.join(' ') : 'none';
      return [
        {
          kind: 'preview',
          css: `filter:${value};background:#1d4ed8;color:#fff;font-size:1.5rem;font-weight:800;padding:2rem`,
          label: 'Preview',
          text: 'Sample block',
        },
        text(`filter: ${value};`, { label: 'CSS', mono: true, rows: 2 }),
      ];
    },
    checks: [
      { includes: ['filter: brightness(110%) saturate(120%);'] },
      { values: { blur: '4', brightness: '100', saturate: '100', hue: '90' }, includes: ['filter: blur(4px) hue-rotate(90deg);'] },
      { values: { brightness: '100', saturate: '100' }, includes: ['filter: none;'] },
    ],
    related: ['box-shadow-generator', 'css-gradient-generator'],
  }),
  DESIGN({
    slug: 'css-flexbox-generator',
    name: 'CSS Flexbox Generator',
    title: 'CSS Flexbox Generator: Build a Flex Container Visually',
    desc: 'Choose flex direction, alignment, wrapping and gap and copy the CSS for a flex container, with a live preview. Free, private and instant.',
    lead: 'Pick the flexbox settings and copy the CSS for your container.',
    about:
      'Flexbox lays out items in a row or a column and spreads or aligns them. The main settings are the direction, how items are spaced along the main axis, how they line up across it, whether they wrap onto new lines and the gap between them. The tool writes the CSS for these and shows three boxes laid out with your choices.',
    steps: ['Choose the direction and alignment.', 'Watch the preview change.', 'Copy the CSS onto your container.'],
    faq: [
      [
        'What is the main axis?',
        'The direction items run in. For a row it is horizontal and for a column it is vertical. Justify-content works along it and align-items works across it.',
      ],
      [
        'What is the difference between justify and align?',
        'Justify-content spaces items along the main axis, and align-items lines them up on the cross axis. Swap direction and the two swap roles.',
      ],
      [
        'When do items wrap?',
        'Only if wrapping is on. By default items shrink to stay on one line, which can squash them, so turn wrapping on for cards and tags.',
      ],
      ['What does gap do?', 'It adds space between items without margins on the items. It is supported by all current browsers for flexbox.'],
    ],
    fields: [
      f.select('dir', 'Direction', 'row', [
        ['row', 'Row'],
        ['column', 'Column'],
        ['row-reverse', 'Row reversed'],
        ['column-reverse', 'Column reversed'],
      ]),
      f.select('justify', 'Justify content', 'center', [
        ['flex-start', 'Start'],
        ['center', 'Center'],
        ['flex-end', 'End'],
        ['space-between', 'Space between'],
        ['space-around', 'Space around'],
        ['space-evenly', 'Space evenly'],
      ]),
      f.select('align', 'Align items', 'center', [
        ['stretch', 'Stretch'],
        ['flex-start', 'Start'],
        ['center', 'Center'],
        ['flex-end', 'End'],
        ['baseline', 'Baseline'],
      ]),
      f.check('wrap', 'Wrap onto new lines'),
      f.num('gap', 'Gap (px)', 8, { min: 0, max: 100, step: 1 }),
    ],
    run: (v) => {
      const gap = Math.min(100, Math.max(0, Math.floor(num(v.gap)) || 0));
      const css = `display: flex;\nflex-direction: ${v.dir};\njustify-content: ${v.justify};\nalign-items: ${v.align};\nflex-wrap: ${isOn(v.wrap) ? 'wrap' : 'nowrap'};\ngap: ${gap}px;`;
      return [
        {
          kind: 'preview',
          css: `display:flex;flex-direction:${v.dir};justify-content:${v.justify};align-items:${v.align};flex-wrap:${isOn(v.wrap) ? 'wrap' : 'nowrap'};gap:${gap}px;min-height:9rem;background:#e5e7eb;padding:0.5rem;color:#111;font-weight:700`,
          label: 'Preview',
          text: '1  2  3',
        },
        out(css, 'CSS', 6),
      ];
    },
    checks: [
      { includes: ['display: flex;\nflex-direction: row;\njustify-content: center;\nalign-items: center;\nflex-wrap: nowrap;\ngap: 8px;'] },
      { values: { dir: 'column', wrap: 'true', gap: '16' }, includes: ['flex-direction: column;', 'flex-wrap: wrap;', 'gap: 16px;'] },
    ],
    related: ['css-gradient-generator', 'border-radius-generator'],
  }),
];

export const DATA_D = [
  DATA({
    slug: 'jsonl-converter',
    name: 'JSON Lines Converter',
    title: 'JSON Lines Converter: JSON Array to JSONL and Back',
    desc: 'Convert a JSON array to JSON Lines, one object per line, or JSON Lines back to an array. Free, private and instant, nothing is uploaded.',
    lead: 'Switch between a JSON array and JSON Lines (one JSON value per line).',
    about:
      'JSON Lines, also called JSONL or NDJSON, stores one JSON value on each line with no commas or brackets around them. It suits logs, streaming and large datasets, since a program can read it a line at a time. The tool turns an array into lines and lines back into an array, and reports which line is invalid if one cannot be read.',
    steps: ['Choose the direction.', 'Paste your data.', 'Copy the converted result.'],
    faq: [
      [
        'Why use JSON Lines?',
        'Each line stands alone, so you can append records, split a file with simple tools and process it a line at a time without loading it all into memory.',
      ],
      [
        'Is JSONL the same as NDJSON?',
        'In practice yes. Both mean one valid JSON value per line, separated by line feeds. The names come from slightly different specifications.',
      ],
      [
        'What if one line is broken?',
        'The tool reports the number of the first invalid line, so you can fix it. Blank lines are skipped and are not an error.',
      ],
      ['Can lines hold arrays or numbers?', 'Yes. Any valid JSON value can sit on a line, though most files use one object per line with the same keys.'],
    ],
    fields: [
      f.select('dir', 'Convert', 'toLines', [
        ['toLines', 'JSON array to JSON Lines'],
        ['toArray', 'JSON Lines to JSON array'],
      ]),
      f.area('t', 'Input', '[{"a":1},{"a":2}]', { rows: 6, mono: true }),
    ],
    run: (v) => {
      if (v.dir === 'toLines') {
        let d: unknown;
        try {
          d = JSON.parse(v.t);
        } catch (e) {
          return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
        }
        if (!Array.isArray(d)) return [msg('error', 'The input must be a JSON array, such as [{"a":1},{"a":2}].')];
        return [stats(['Lines', String(d.length)]), out(d.map((x) => JSON.stringify(x)).join('\n'), 'JSON Lines', 6)];
      }
      const ls = v.t.split(/\r?\n/);
      const items: unknown[] = [];
      for (let i = 0; i < ls.length; i++) {
        if (!ls[i].trim()) continue;
        try {
          items.push(JSON.parse(ls[i]));
        } catch {
          return [msg('error', `Line ${i + 1} is not valid JSON.`)];
        }
      }
      return [stats(['Items', String(items.length)]), out(JSON.stringify(items, null, 2), 'JSON array', 8)];
    },
    checks: [
      { includes: ['Lines: 2', '{"a":1}\n{"a":2}'] },
      { values: { dir: 'toArray', t: '{"a":1}\n\n{"a":2}' }, includes: ['Items: 2', '[\n  {\n    "a": 1\n  },'] },
      { values: { dir: 'toArray', t: '{"a":1}\n{bad' }, includes: ['Line 2 is not valid JSON'] },
    ],
    related: ['json-formatter', 'json-to-csv'],
  }),
  DATA({
    slug: 'column-extractor',
    name: 'Column Extractor',
    title: 'Column Extractor: Pull One Column From CSV or Tab Data',
    desc: 'Extract a single column from delimited text such as CSV or tab-separated data, with an option to skip the header row. Free and private.',
    lead: 'Paste rows of data and pull out just the column you need.',
    about:
      'Enter the position of the column, counting from 1, and the separator. The tool returns that column from every row, one value per line, and can skip the header row. Cells are split on the separator and trimmed, so it suits simple data. Values that contain the separator inside quotes need a spreadsheet or the CSV viewer instead.',
    steps: ['Paste your rows.', 'Choose the column number and separator.', 'Copy the column.'],
    faq: [
      [
        'Does it handle quoted cells?',
        'No. It splits on every separator, so a quoted cell containing a comma will be cut. Use a spreadsheet for data with quoted commas.',
      ],
      [
        'How are columns numbered?',
        'From 1, so column 1 is the first. If a row has fewer cells than the number you chose, an empty value is written for that row.',
      ],
      [
        'Can I extract several columns?',
        'Run it once for each column. A future version may allow lists, but for now one column per run keeps the result simple.',
      ],
      ['What separators can I use?', 'A comma, a semicolon, a tab, a pipe or a space. Choose the one your data uses, which you can see by looking at a row.'],
    ],
    fields: [
      f.area('t', 'Rows', 'name,age\nAna,30\nBen,25', { rows: 5, mono: true }),
      f.num('col', 'Column number', 2, { min: 1, max: 100, step: 1 }),
      f.select('sep', 'Separator', ',', [
        [',', 'Comma'],
        [';', 'Semicolon'],
        ['\t', 'Tab'],
        ['|', 'Pipe'],
        [' ', 'Space'],
      ]),
      f.check('skip', 'Skip the first row'),
    ],
    run: (v) => {
      const c = Math.max(1, Math.floor(num(v.col)) || 1);
      let rows = v.t.split(/\r?\n/).filter((l) => l.trim() !== '');
      if (isOn(v.skip)) rows = rows.slice(1);
      if (!rows.length) return [msg('info', 'Paste some rows.')];
      return [stats(['Values', String(rows.length)]), out(rows.map((r) => (r.split(v.sep)[c - 1] ?? '').trim()).join('\n'), `Column ${c}`)];
    },
    checks: [
      { includes: ['Values: 3', 'age\n30\n25'] },
      { values: { skip: 'true' }, includes: ['Values: 2', '30\n25'] },
      { values: { col: '1' }, includes: ['name\nAna\nBen'] },
      { values: { col: '5' }, includes: ['Values: 3'] },
    ],
    related: ['csv-viewer', 'split-text'],
  }),
];

export const BUSINESS_C = [
  BUSINESS({
    slug: 'invoice-number-generator',
    name: 'Invoice Number Generator',
    title: 'Invoice Number Generator: Sequential Numbers With a Prefix',
    desc: 'Generate a run of sequential invoice or order numbers with a prefix, the year and zero padding. Free, private and instant.',
    lead: 'Create a list of consistent invoice numbers to use in order.',
    about:
      'A clear numbering scheme makes invoices easy to find and keeps accountants and tax authorities satisfied. Many countries require invoice numbers to be unique and in sequence without gaps. Choose a prefix, whether to include the year, the starting number and how many digits to pad to, and the tool lists the numbers ready to copy into your records.',
    steps: ['Enter a prefix and starting number.', 'Choose the year and padding.', 'Copy the list.'],
    faq: [
      [
        'Do invoice numbers have to be sequential?',
        'In many countries yes, with no gaps, and they must be unique. Check the rules of your tax authority, since requirements differ by country.',
      ],
      [
        'Why include the year?',
        'It lets you restart the sequence each year and tells the reader when an invoice was issued. The pattern PREFIX-YEAR-0001 is a common choice.',
      ],
      [
        'How many digits should I pad to?',
        'Four digits allow 9,999 invoices a year, which is plenty for most small businesses. Use five or six if you issue thousands.',
      ],
      ['Can I reuse a number?', 'No. If an invoice is cancelled, issue a credit note and keep the original number on record, so the sequence stays complete.'],
    ],
    fields: [
      f.text('prefix', 'Prefix', 'INV'),
      f.num('year', 'Year (0 for none)', 2026, { min: 0, max: 9999, step: 1 }),
      f.num('start', 'First number', 1, { min: 0, max: 999999, step: 1 }),
      f.num('count', 'How many', 5, { min: 1, max: 500, step: 1 }),
      f.num('pad', 'Digits', 4, { min: 1, max: 8, step: 1 }),
    ],
    run: (v) => {
      const [y, s, c, p] = [
        Math.floor(num(v.year)),
        Math.floor(num(v.start)),
        Math.min(500, Math.floor(num(v.count)) || 1),
        Math.min(8, Math.max(1, Math.floor(num(v.pad)) || 4)),
      ];
      if (!(s >= 0)) return [msg('error', 'The first number must be zero or more.')];
      const items = Array.from({ length: c }, (_x, i) => [v.prefix.trim(), y > 0 ? String(y) : '', String(s + i).padStart(p, '0')].filter(Boolean).join('-'));
      return [{ kind: 'list', label: 'Invoice numbers', items, copy: true }, stats(['First', items[0]], ['Last', items[items.length - 1]])];
    },
    checks: [
      { includes: ['First: INV-2026-0001', 'Last: INV-2026-0005'] },
      { values: { year: '0', prefix: 'ORD', start: '99', count: '2', pad: '3' }, includes: ['First: ORD-099', 'Last: ORD-100'] },
    ],
    related: ['invoice-generator', 'markup-margin-converter'],
  }),
];

export const FILES_C = [
  FILES({
    slug: 'filename-sanitizer',
    name: 'Filename Sanitizer',
    title: 'Filename Sanitizer: Make Text Safe to Use as a File Name',
    desc: 'Clean text so it is safe as a file name on Windows, macOS and Linux: remove illegal characters and reserved names. Free, private and instant.',
    lead: 'Turn any text into a file name that every system accepts.',
    about:
      'Windows rejects the characters < > : " / \\ | ? * and control codes, forbids names such as CON and NUL, and does not allow a name to end with a dot or space. Other systems are more relaxed, but a file made on one often has to move to another. The tool replaces unsafe characters with your choice, trims the ends and shortens very long names.',
    steps: ['Paste one name per line.', 'Choose the replacement character.', 'Copy the safe names.'],
    faq: [
      [
        'Which characters are not allowed?',
        'On Windows: < > : " / \\ | ? * and the control characters below code 32. Slashes also split folders on every system, so they must always go.',
      ],
      [
        'What are reserved names?',
        'Windows reserves CON, PRN, AUX, NUL, COM1 to COM9 and LPT1 to LPT9, with or without an extension. Files with those names cannot be created, so an underscore is put in front.',
      ],
      [
        'How long can a name be?',
        'Most file systems allow 255 characters for the name. The tool cuts longer names to that length and keeps the extension where there is one.',
      ],
      [
        'Why not keep spaces?',
        'Spaces are legal, and kept by default. Choose the underscore or hyphen option if the name will be used in a web address or a script.',
      ],
    ],
    fields: [
      f.area('t', 'Names (one per line)', 'My: File/Name?.txt\nCON.txt\nreport. ', { rows: 4 }),
      f.select('rep', 'Replace unsafe characters with', '_', [
        ['_', 'An underscore'],
        ['-', 'A hyphen'],
        ['', 'Nothing'],
      ]),
      f.check('spaces', 'Replace spaces too'),
    ],
    run: (v) => {
      const bad = new Set('<>:"/\\|?*');
      const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
      const rows = v.t
        .split(/\r?\n/)
        .filter((l) => l.trim() !== '')
        .map((l) => {
          let s = [...l].map((c) => (bad.has(c) || c.charCodeAt(0) < 32 ? v.rep : isOn(v.spaces) && c === ' ' ? v.rep || '' : c)).join('');
          s = s.replace(/[. ]+$/, '').replace(/^\s+/, '');
          if (reserved.test(s)) s = `_${s}`;
          if (s.length > 255) {
            const dot = s.lastIndexOf('.');
            s = dot > 0 && s.length - dot <= 10 ? s.slice(0, 255 - (s.length - dot)) + s.slice(dot) : s.slice(0, 255);
          }
          return [l, s || '_'];
        });
      return rows.length ? [{ kind: 'table', head: ['Original', 'Safe name'], rows }] : [msg('info', 'Type a file name.')];
    },
    checks: [
      { includes: ['My: File/Name?.txt\tMy_ File_Name_.txt', 'CON.txt\t_CON.txt', 'report. \treport'] },
      { values: { spaces: 'true', t: 'a b' }, includes: ['a b\ta_b'] },
    ],
    related: ['file-extension-lookup', 'slug-generator'],
  }),
];
