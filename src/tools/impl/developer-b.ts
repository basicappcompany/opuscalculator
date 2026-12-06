import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('developer');
const code = (value: string, label = 'Result', rows = 8): Block => text(value, { label, mono: true, rows });
const lines = (s: string): string[] =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COLORS: [string, string][] = [
  ['black', '#000000'],
  ['silver', '#c0c0c0'],
  ['gray', '#808080'],
  ['white', '#ffffff'],
  ['maroon', '#800000'],
  ['red', '#ff0000'],
  ['purple', '#800080'],
  ['fuchsia', '#ff00ff'],
  ['green', '#008000'],
  ['lime', '#00ff00'],
  ['olive', '#808000'],
  ['yellow', '#ffff00'],
  ['navy', '#000080'],
  ['blue', '#0000ff'],
  ['teal', '#008080'],
  ['aqua', '#00ffff'],
  ['orange', '#ffa500'],
  ['pink', '#ffc0cb'],
  ['brown', '#a52a2a'],
  ['gold', '#ffd700'],
  ['coral', '#ff7f50'],
  ['salmon', '#fa8072'],
  ['tomato', '#ff6347'],
  ['indigo', '#4b0082'],
  ['violet', '#ee82ee'],
  ['turquoise', '#40e0d0'],
  ['khaki', '#f0e68c'],
  ['crimson', '#dc143c'],
  ['lavender', '#e6e6fa'],
  ['beige', '#f5f5dc'],
];

function inline(s: string): string {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|\/|#)[^)\s]*)\)/g, '<a href="$2">$1</a>');
}

const pascal = (s: string): string =>
  s.replace(/[^A-Za-z0-9]+(.)?/g, (_m, c: string | undefined) => (c ?? '').toUpperCase()).replace(/^./, (c) => c.toUpperCase()) || 'Item';

type Ty = { kind: 'prim'; name: string } | { kind: 'arr'; of: Ty[] } | { kind: 'obj'; samples: Record<string, unknown>[] };

export const DEVELOPER_B: ReturnType<typeof T>[] = [
  T({
    slug: 'htaccess-redirect-generator',
    name: 'Htaccess Redirect Generator',
    title: 'Htaccess Redirect Generator: 301 Redirects and HTTPS Rule',
    desc: 'Generate Apache .htaccess 301 redirect rules from a list of old and new addresses, with an optional force-HTTPS rule. Free and private.',
    lead: 'List old and new addresses and get the Apache rules that send visitors and search engines to the new pages.',
    about:
      "Each line holds an old path and its new address, and becomes a permanent 301 redirect, which tells search engines to move the old page's standing to the new one. An optional rule sends all plain HTTP traffic to HTTPS. The rules are for Apache servers; other servers such as Nginx and Cloudflare use their own syntax.",
    steps: [
      'List each redirect as old path, a space, then new address.',
      'Switch on the HTTPS rule if you need it.',
      'Add the lines to your .htaccess file and test them.',
    ],
    faq: [
      [
        'What is the difference between 301 and 302?',
        'A 301 is permanent, so search engines transfer ranking to the new address. A 302 is temporary and keeps the old address as the main one.',
      ],
      [
        'Does this work on Nginx or Cloudflare?',
        'No. The lines are for Apache. Nginx uses return 301 and Cloudflare uses redirect rules, so use the tool for the server you have.',
      ],
      [
        'Where does the file go?',
        'In the root folder of the site, named .htaccess with a leading dot. Back up the old file first, since a mistake can take the site offline.',
      ],
      [
        'Should I redirect to the home page when a page is gone?',
        'Only if the new page is truly related. Sending many different old pages to the home page is treated like a soft 404 by search engines.',
      ],
    ],
    fields: [
      f.area('pairs', 'Redirects (old path, a space, new address)', '/old-page /new-page\n/blog/2020 https://example.com/archive', { rows: 5, mono: true }),
      f.check('https', 'Force HTTPS'),
    ],
    run: (v) => {
      const out: string[] = [];
      if (isOn(v.https)) out.push('RewriteEngine On', 'RewriteCond %{HTTPS} off', 'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]', '');
      for (const l of lines(v.pairs)) {
        const [a, b] = l.split(/\s+/);
        if (!a || !b || !a.startsWith('/')) return [msg('error', `Line "${l}" needs an old path that starts with / and a new address, separated by a space.`)];
        out.push(`Redirect 301 ${a} ${b}`);
      }
      return [{ ...(code(out.join('\n').trim(), '.htaccess', 8) as Extract<Block, { kind: 'text' }>), download: { name: '.htaccess', type: 'text/plain' } }];
    },
    checks: [
      { includes: ['Redirect 301 /old-page /new-page\nRedirect 301 /blog/2020 https://example.com/archive'] },
      { values: { https: 'true' }, includes: ['RewriteCond %{HTTPS} off'] },
      { values: { pairs: 'old new' }, includes: ['starts with /'] },
    ],
    related: ['robots-txt-generator', 'url-parser'],
  }),
  T({
    slug: 'ascii-table',
    name: 'ASCII Table',
    title: 'ASCII Table: Decimal, Hex and Character Codes 32 to 126',
    desc: 'Look up the ASCII code of any printable character in decimal and hexadecimal, or list the whole table. Filter by character or number.',
    lead: 'See the decimal and hex code of every printable ASCII character, or search for one.',
    about:
      'ASCII assigns a number to each of 95 printable characters, from the space at 32 to the tilde at 126. Capitals run from 65 to 90 and lower-case letters from 97 to 122, which differ by 32, so changing one bit turns a capital into a small letter. Type a character or a number to find its row, or leave the box empty for the full table.',
    steps: ['Type a character, a decimal code or a hex code.', 'Read the row.', 'Clear the box to see the full table.'],
    faq: [
      [
        'What is ASCII?',
        'A 1960s standard that gives numbers to letters, digits and symbols. It is the base of UTF-8, so the first 128 Unicode characters are the same as ASCII.',
      ],
      [
        'Why do capitals and lower case differ by 32?',
        'The codes were designed so that one bit, the 32s place, switches case. A is 65 and a is 97, which is 65 plus 32.',
      ],
      [
        'What are the codes below 32?',
        'Control characters such as tab (9), line feed (10) and carriage return (13). They are not printable, so they are left out of this table.',
      ],
      ['What about accented letters and emoji?', 'They are outside ASCII. Use the Unicode inspector to see their code points and bytes.'],
    ],
    fields: [f.text('q', 'Search', '', { hint: 'A character, a number such as 65, or hex such as 0x41' })],
    run: (v) => {
      const rows = Array.from({ length: 95 }, (_x, i) => [String(i + 32), (i + 32).toString(16), i + 32 === 32 ? '(space)' : String.fromCharCode(i + 32)]);
      const q = v.q.trim();
      const hit = !q
        ? rows
        : rows.filter(
            (r) => r[2] === q || r[0] === q || r[1] === q.toLowerCase().replace(/^0x/, '') || (q.length === 1 && r[2].toLowerCase() === q.toLowerCase()),
          );
      return hit.length ? [{ kind: 'table', head: ['Decimal', 'Hex', 'Character'], rows: hit }] : [msg('info', 'No printable ASCII character matches that.')];
    },
    checks: [
      { includes: ['65\t41\tA', '97\t61\ta', '32\t20\t(space)', '126\t7e\t~'] },
      { values: { q: '0x41' }, includes: ['65\t41\tA'] },
      { values: { q: 'é' }, includes: ['No printable ASCII'] },
    ],
    related: ['unicode-inspector', 'hex-text-converter'],
  }),
  T({
    slug: 'unicode-escape',
    name: 'Text to Unicode Escapes',
    title: 'Text to Unicode Escapes: Convert to \\u0041 and Back',
    desc: 'Convert text to Unicode escape sequences such as \\u00e9 or U+00E9 and decode them back to text. Handles emoji. Free and private.',
    lead: 'Turn text into \\uXXXX escapes for code, or decode escapes back into readable text.',
    about:
      'Source files and JSON sometimes need characters written as escapes so they survive any encoding. The tool writes each character as a four-digit hex escape, using a surrogate pair for emoji, or as a U+ code point. Decoding reads \\uXXXX, \\u{...} and U+ forms and gives the text back. You can leave plain ASCII untouched.',
    steps: ['Choose escape or decode.', 'Paste your text.', 'Copy the result.'],
    faq: [
      [
        'What is a surrogate pair?',
        'Characters beyond the first 65,536 code points, such as most emoji, are written as two 16-bit escapes in JSON and JavaScript. The tool does this for you.',
      ],
      [
        'Why escape text at all?',
        'To keep source files in plain ASCII, or to send text through a system that mangles other characters. JSON can carry any character as a \\u escape.',
      ],
      ['What forms can decode read?', 'The \\uXXXX form, the \\u{XXXXX} form used for longer code points, and U+XXXX as written in Unicode charts.'],
      [
        'Should I escape plain letters?',
        'Usually not. The option to leave ASCII alone keeps letters readable, so only accents, symbols and emoji are escaped.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'escape', [
        ['escape', 'Text to escapes'],
        ['decode', 'Escapes to text'],
      ]),
      f.select('fmt', 'Escape form', 'u', [
        ['u', '\\uXXXX'],
        ['cp', 'U+XXXX'],
      ]),
      f.check('keep', 'Leave plain ASCII as it is', true),
      f.area('text', 'Text', 'café €5 😀', { rows: 4 }),
    ],
    run: (v) => {
      if (v.mode === 'decode') {
        const res = v.text.replace(
          /\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})|U\+([0-9a-fA-F]{4,6})/g,
          (_m, a: string | undefined, b: string | undefined, c: string | undefined) => String.fromCodePoint(parseInt(a ?? b ?? c ?? '0', 16)),
        );
        return [code(res, 'Text', 4)];
      }
      const hex = (n: number): string => n.toString(16).padStart(4, '0');
      const res = [...v.text]
        .map((ch) => {
          const cp = ch.codePointAt(0) ?? 0;
          if (isOn(v.keep) && cp < 128) return ch;
          if (v.fmt === 'cp') return `U+${hex(cp).toUpperCase()}`;
          return cp > 0xffff ? `\\u${hex(ch.charCodeAt(0))}\\u${hex(ch.charCodeAt(1))}` : `\\u${hex(cp)}`;
        })
        .join('');
      return [code(res, 'Escaped text', 4)];
    },
    checks: [
      { includes: ['caf\\u00e9 \\u20ac5 \\ud83d\\ude00'] },
      { values: { fmt: 'cp' }, includes: ['cafU+00E9', 'U+1F600'] },
      { values: { mode: 'decode', text: 'caf\\u00e9 U+20AC \\u{1F600}' }, includes: ['café € 😀'] },
    ],
    related: ['unicode-inspector', 'string-escape', 'hex-text-converter'],
  }),
  T({
    slug: 'hex-text-converter',
    name: 'Text to Hex Converter',
    title: 'Text to Hex Converter: Encode and Decode Hexadecimal',
    desc: 'Convert text to its hexadecimal bytes and back, with a choice of separator and upper or lower case. UTF-8 safe, free and private.',
    lead: 'Turn text into hexadecimal bytes or decode hex back into readable text.',
    about:
      'Each character is converted to its UTF-8 bytes and every byte is written as two hex digits, so "Hi" becomes 48 69. Choose a space, a comma or no separator, and upper or lower case. Decoding accepts hex with or without separators and reports an odd number of digits or a character outside 0 to 9 and A to F.',
    steps: ['Choose encode or decode.', 'Paste your text or hex.', 'Copy the result.'],
    faq: [
      [
        'Why do some characters give more than one byte?',
        'UTF-8 uses one byte for basic Latin letters and two to four for others. The letter é is two bytes (c3 a9) and an emoji is four.',
      ],
      ['Can I decode hex without spaces?', 'Yes. Spaces, commas and 0x prefixes are ignored, so 4869 and 48 69 give the same text.'],
      ['Why does decoding fail?', 'The hex has an odd number of digits, contains a letter beyond f, or the bytes do not form valid UTF-8 text.'],
      [
        'What is hex used for?',
        'Reading bytes in files and network data, writing colour codes, and showing hashes. Two hex digits always stand for exactly one byte.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'encode', [
        ['encode', 'Text to hex'],
        ['decode', 'Hex to text'],
      ]),
      f.select('sep', 'Separator', ' ', [
        [' ', 'Space'],
        [',', 'Comma'],
        ['', 'None'],
      ]),
      f.check('upper', 'Upper case'),
      f.area('text', 'Input', 'Hello', { rows: 4, mono: true }),
    ],
    run: (v) => {
      if (v.mode === 'decode') {
        const h = v.text.replace(/0x/gi, '').replace(/[\s,]+/g, '');
        if (!/^[0-9a-fA-F]*$/.test(h) || h.length % 2) return [msg('error', 'Use pairs of hex digits (0 to 9 and a to f).')];
        try {
          return [code(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(h.match(/../g) ?? [], (x) => parseInt(x, 16))), 'Text', 4)];
        } catch {
          return [msg('error', 'Those bytes are not valid UTF-8 text.')];
        }
      }
      const res = [...new TextEncoder().encode(v.text)].map((b) => b.toString(16).padStart(2, '0')).join(v.sep);
      return [code(isOn(v.upper) ? res.toUpperCase() : res, 'Hex', 4)];
    },
    checks: [
      { includes: ['48 65 6c 6c 6f'] },
      { values: { mode: 'decode', text: '48 69 21' }, includes: ['Hi!'] },
      { values: { text: 'é', sep: '', upper: 'true' }, includes: ['C3A9'] },
      { values: { mode: 'decode', text: '4' }, includes: ['pairs of hex digits'] },
    ],
    related: ['base64', 'ascii-table', 'unicode-escape'],
  }),
  T({
    slug: 'html-color-names',
    name: 'HTML Color Names',
    title: 'HTML Color Names: Named CSS Colours With Hex Codes',
    desc: 'Look up common named CSS colours such as coral, indigo and teal with their hex codes and a swatch. Filter by name or code.',
    lead: 'Find the hex code for a named CSS colour, or the name for a code, with a sample of each.',
    about:
      'CSS accepts more than a hundred colour names, which are convenient for quick work and mock-ups. This list covers thirty common ones with their hex values, so you can use the name in a stylesheet or the code in a design tool. Type part of a name or a hex code to narrow the list. Always check contrast before using a colour for text.',
    steps: ['Type a name or hex code, or leave the box empty.', 'Read the table.', 'Copy the name or the code.'],
    faq: [
      [
        'Are named colours safe to use in production?',
        'Yes, every browser knows them. Hex codes are more precise and match design files exactly, so most teams use hex or other formats for brand colours.',
      ],
      [
        'Why is green dark?',
        'In CSS, green is #008000, a dark shade. The bright green is called lime. This surprises many people and dates from the early web.',
      ],
      ['How many named colours exist?', 'CSS has 148 names. This list shows 30 common ones. Use the colour converter for any colour that is not here.'],
      ['Do names match in all formats?', 'Yes. Writing coral gives the same colour as #ff7f50 or rgb(255, 127, 80). The name is only a shorthand for it.'],
    ],
    fields: [f.text('q', 'Search', '', { hint: 'For example blue, teal or ff7f50' })],
    run: (v) => {
      const q = v.q.trim().toLowerCase().replace(/^#/, '');
      const rows = COLORS.filter(([n, h]) => !q || n.includes(q) || h.slice(1).includes(q));
      return rows.length
        ? [...rows.slice(0, 12).map(([n, h]): Block => ({ kind: 'swatch', color: h, label: `${n} ${h}` })), { kind: 'table', head: ['Name', 'Hex'], rows }]
        : [msg('info', 'No named colour matches that search.')];
    },
    checks: [
      { includes: ['coral\t#ff7f50', 'green\t#008000', 'lime\t#00ff00'] },
      { values: { q: 'ff7f' }, includes: ['coral\t#ff7f50'] },
      { values: { q: 'zzz' }, includes: ['No named colour'] },
    ],
    related: ['color-converter', 'contrast-checker'],
  }),
  T({
    slug: 'markdown-to-html',
    name: 'Markdown to HTML Converter',
    title: 'Markdown to HTML Converter With Safe Output',
    desc: 'Convert basic Markdown to clean HTML: headings, bold, italic, code, links and lists. Output is escaped and safe. Runs in your browser.',
    lead: 'Paste Markdown and get HTML for headings, paragraphs, emphasis, links, code and bullet lists.',
    about:
      'The converter handles the common Markdown: headings from one to six hashes, bold and italic, inline code, links, bullet and numbered lists and paragraphs. Any HTML typed in the source is escaped, and only http, https, mailto, relative and anchor links are kept, so pasted text cannot inject scripts. It is a quick tool and not a full CommonMark parser.',
    steps: ['Paste your Markdown.', 'Read the HTML.', 'Copy it into your page.'],
    faq: [
      [
        'Which Markdown is supported?',
        'Headings, paragraphs, bold, italic, inline code, links, and bullet or numbered lists. Tables, footnotes, images and nested lists are not handled.',
      ],
      [
        'Is the HTML safe?',
        'Source HTML is escaped, and link addresses must start with http, https, mailto, a slash or a hash. A javascript: link is left as plain text.',
      ],
      [
        'Why does my list not nest?',
        'Nested lists are outside what this small converter does. Use a full library such as marked or markdown-it for complex documents.',
      ],
      ['Can I preview the result?', 'The HTML is shown as text so you can copy it. Paste it into a page or an editor to see how it renders.'],
    ],
    fields: [
      f.area(
        'md',
        'Markdown',
        '# Title\n\nSome **bold** and *italic* text with `code` and a [link](https://example.com).\n\n- one\n- two\n\n1. first\n2. second',
        { rows: 9, mono: true },
      ),
    ],
    run: (v) => {
      const out: string[] = [];
      for (const block of v.md.replace(/\r\n?/g, '\n').split(/\n{2,}/)) {
        const ls = block.split('\n').filter((l) => l.trim() !== '');
        if (!ls.length) continue;
        const h = /^(#{1,6})\s+(.*)$/.exec(ls[0]);
        if (h && ls.length === 1) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
        else if (ls.every((l) => /^[-*]\s+/.test(l))) out.push(`<ul>\n${ls.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('\n')}\n</ul>`);
        else if (ls.every((l) => /^\d+[.)]\s+/.test(l)))
          out.push(`<ol>\n${ls.map((l) => `<li>${inline(l.replace(/^\d+[.)]\s+/, ''))}</li>`).join('\n')}\n</ol>`);
        else out.push(`<p>${inline(ls.join(' '))}</p>`);
      }
      return [code(out.join('\n'), 'HTML', 12)];
    },
    checks: [
      {
        includes: [
          '<h1>Title</h1>',
          '<p>Some <strong>bold</strong> and <em>italic</em> text with <code>code</code> and a <a href="https://example.com">link</a>.</p>',
          '<ul>\n<li>one</li>\n<li>two</li>\n</ul>',
          '<ol>\n<li>first</li>\n<li>second</li>\n</ol>',
        ],
      },
      { values: { md: '<script>x</script> [bad](javascript:alert(1))' }, includes: ['&lt;script&gt;x&lt;/script&gt; [bad](javascript:alert(1))'] },
    ],
    wave: 1,
    related: ['strip-html-tags', 'html-entities'],
  }),
  T({
    slug: 'json-to-typescript',
    name: 'JSON to TypeScript Interface Generator',
    title: 'JSON to TypeScript: Generate Interfaces From a JSON Sample',
    desc: 'Generate TypeScript interfaces from a JSON sample, with nested objects, arrays and optional fields. Runs in your browser; nothing is uploaded.',
    lead: 'Paste a JSON sample and get matching TypeScript interfaces, including nested ones.',
    about:
      'The sample is read and each object becomes an interface, with nested objects given their own named interfaces and arrays typed by their items. When an array holds several objects, their keys are merged and any key missing from some of them becomes optional. The result is a starting point: a single sample cannot show every value an API may return.',
    steps: ['Paste a sample of your JSON.', 'Name the root interface.', 'Copy the interfaces into your code.'],
    faq: [
      [
        'How reliable is the result?',
        'It describes the sample you gave. A field that is null in the sample is typed null, and a field that is sometimes a number and sometimes a string needs editing by hand.',
      ],
      [
        'How are arrays of objects handled?',
        'All the objects are merged into one interface. A key that is missing from some of them is marked optional with a question mark.',
      ],
      [
        'How are nested interfaces named?',
        'From the key, in PascalCase: an object under the key address becomes Address, and the items of a list called orders become Order. A repeated name gets a number added.',
      ],
      [
        'Should I use interface or type?',
        'Both describe object shapes. Interfaces can be extended and merged, which is why many teams prefer them for data from an API.',
      ],
    ],
    fields: [
      f.area(
        'json',
        'JSON sample',
        '{"name":"Ana","age":30,"active":true,"tags":["a","b"],"address":{"city":"Lisbon","zip":null},"orders":[{"id":1,"note":"x"},{"id":2}]}',
        { rows: 7, mono: true },
      ),
      f.text('root', 'Root interface name', 'Root'),
    ],
    run: (v) => {
      let data: unknown;
      try {
        data = JSON.parse(v.json);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const decls: string[] = [];
      const names = new Set<string>();
      const uniq = (n: string): string => {
        let k = n;
        let i = 2;
        while (names.has(k)) k = `${n}${i++}`;
        names.add(k);
        return k;
      };
      const typeOf = (x: unknown, hint: string): string => {
        if (x === null) return 'null';
        if (Array.isArray(x)) {
          if (!x.length) return 'unknown[]';
          const objs = x.filter((i): i is Record<string, unknown> => !!i && typeof i === 'object' && !Array.isArray(i));
          const kinds = new Set<string>();
          if (objs.length) kinds.add(objDecl(objs, hint.replace(/s$/, '')));
          for (const i of x) if (!(i && typeof i === 'object' && !Array.isArray(i))) kinds.add(typeOf(i, hint));
          const u = [...kinds];
          return u.length > 1 ? `(${u.join(' | ')})[]` : `${u[0]}[]`;
        }
        if (typeof x === 'object') return objDecl([x as Record<string, unknown>], hint);
        return typeof x;
      };
      const objDecl = (samples: Record<string, unknown>[], hint: string): string => {
        const name = uniq(pascal(hint));
        const keys = [...new Set(samples.flatMap((o) => Object.keys(o)))];
        const body = keys.map((k) => {
          const vals = samples.filter((o) => k in o).map((o) => o[k]);
          const optional = vals.length < samples.length ? '?' : '';
          const ts = [...new Set(vals.map((x) => typeOf(x, k)))].join(' | ');
          const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
          return `  ${key}${optional}: ${ts};`;
        });
        decls.push(`interface ${name} {\n${body.join('\n')}\n}`);
        return name;
      };
      const root = v.root.trim() || 'Root';
      const t = typeOf(data, root);
      return [
        code(
          decls.join('\n\n') + (/^[A-Za-z]/.test(t) && decls.some((d) => d.startsWith(`interface ${t} `)) ? '' : `\n\ntype ${pascal(root)}Value = ${t};`),
          'TypeScript',
          14,
        ),
      ];
    },
    checks: [
      {
        includes: [
          'interface Address {\n  city: string;\n  zip: null;\n}',
          'interface Order {\n  id: number;\n  note?: string;\n}',
          'interface Root {\n  name: string;\n  age: number;\n  active: boolean;\n  tags: string[];\n  address: Address;\n  orders: Order[];\n}',
        ],
      },
      { values: { json: '[1,"a"]' }, includes: ['(number | string)[]'] },
      { values: { json: '{' }, includes: ['Not valid JSON'] },
    ],
    related: ['json-formatter', 'json-to-yaml'],
  }),
];

export default DEVELOPER_B;
