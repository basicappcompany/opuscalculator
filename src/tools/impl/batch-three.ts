import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const DEV = makeTool('developer');
const TEXT = makeTool('text');
const BUSINESS = makeTool('business');
const DATA = makeTool('data');
const SOCIAL = makeTool('social');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export const DEVELOPER_C = [
  DEV({
    slug: 'html-minifier',
    name: 'HTML Minifier',
    title: 'HTML Minifier: Remove Comments and Extra Whitespace',
    desc: 'Minify HTML by removing comments and collapsing whitespace between tags, with the size saved shown. Runs in your browser; nothing is uploaded.',
    lead: 'Shrink HTML by removing comments and the blank space between tags.',
    about:
      'The minifier removes HTML comments, collapses runs of spaces, tabs and line breaks into one space and drops the space between tags. Text inside pre, textarea, script and style blocks is left exactly as written, because whitespace matters there. The result is smaller to send, though it is harder to read, so keep your original source.',
    steps: ['Paste your HTML.', 'Read the minified version and the saving.', 'Copy it.'],
    faq: [
      [
        'Is it safe for every page?',
        'For ordinary pages yes. Whitespace inside pre, textarea, script and style is kept, but inline spacing between words in elements such as span can change in unusual layouts.',
      ],
      [
        'How much does it save?',
        'Typically 5 to 20 percent for hand-written HTML. Compression on the server, such as gzip, shrinks it much further and works alongside minification.',
      ],
      [
        'Are conditional comments kept?',
        'No. All comments are removed, which includes old Internet Explorer conditional comments that no current browser reads.',
      ],
      [
        'Should I minify my source files?',
        'Keep readable source in your repository and minify at build time. Use this tool for a quick one-off, such as an email template.',
      ],
    ],
    fields: [
      f.area('html', 'HTML', '<!-- header -->\n<div class="box">\n  <p>Hello,   world</p>\n  <pre>  keep   this  </pre>\n</div>\n', { rows: 8, mono: true }),
    ],
    run: (v) => {
      const keep: string[] = [];
      let s = v.html.replace(/<(pre|textarea|script|style)\b[\s\S]*?<\/\1>/gi, (m) => `<\u0000${keep.push(m) - 1}>`);
      s = s
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\s+/g, ' ')
        .replace(/>\s+</g, '><')
        .trim();
      s = s.replace(/<\u0000(\d+)>/g, (_m, i: string) => keep[Number(i)]);
      const a = v.html.length;
      return [
        stats(['Before', `${a} characters`], ['After', `${s.length} characters`], ['Saved', `${a ? Math.round(((a - s.length) / a) * 100) : 0}%`]),
        out(s, 'Minified HTML'),
      ];
    },
    checks: [
      { includes: ['<div class="box"><p>Hello, world</p><pre>  keep   this  </pre></div>'] },
      { values: { html: '<a>  x  </a><!-- c -->' }, includes: ['<a> x </a>'] },
    ],
    related: ['css-minifier', 'json-minifier'],
  }),
  DEV({
    slug: 'js-minifier',
    name: 'JavaScript Comment and Whitespace Remover',
    title: 'JavaScript Comment Remover: Strip Comments and Blank Lines',
    desc: 'Remove comments and blank lines from JavaScript while keeping strings and code intact. A light cleanup tool that runs in your browser.',
    lead: 'Strip // and /* */ comments and empty lines from JavaScript without touching strings.',
    about:
      'This is a careful cleanup and not a full minifier: it removes line comments, block comments and blank lines, and trims indentation, while leaving anything inside quotes and template literals alone. It does not rename variables or rewrite code, so the result behaves exactly the same. For production bundles use a build tool such as esbuild.',
    steps: ['Paste your JavaScript.', 'Read the cleaned code and the saving.', 'Copy it.'],
    faq: [
      [
        'Is it a real minifier?',
        'No. It removes comments and extra lines only. A real minifier such as esbuild or terser also shortens names and rewrites expressions, which saves more.',
      ],
      [
        'Will it break my strings?',
        'No. Text inside single quotes, double quotes and backticks is skipped, so a URL such as "http://x" keeps its double slash.',
      ],
      [
        'What about regular expressions with slashes?',
        'A regex literal that contains // may be mistaken for a comment. Check the result if your code has such patterns.',
      ],
      [
        'Are license comments kept?',
        'No. If a licence requires its notice to stay, copy it back by hand or use a build tool that preserves comments marked with an exclamation point.',
      ],
    ],
    fields: [
      f.area('js', 'JavaScript', '// add two numbers\nfunction add(a, b) {\n  /* sum */\n  return a + b; // result\n}\n\nconst url = "http://x.com";\n', {
        rows: 9,
        mono: true,
      }),
    ],
    run: (v) => {
      let res = '';
      const s = v.js;
      for (let i = 0; i < s.length;) {
        const c = s[i];
        if (c === '"' || c === "'" || c === '`') {
          let j = i + 1;
          while (j < s.length && s[j] !== c) j += s[j] === '\\' ? 2 : 1;
          res += s.slice(i, j + 1);
          i = j + 1;
        } else if (c === '/' && s[i + 1] === '/') {
          while (i < s.length && s[i] !== '\n') i++;
        } else if (c === '/' && s[i + 1] === '*') {
          const e = s.indexOf('*/', i + 2);
          i = e < 0 ? s.length : e + 2;
        } else {
          res += c;
          i++;
        }
      }
      const clean = res
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n');
      return [stats(['Before', `${s.length} characters`], ['After', `${clean.length} characters`]), out(clean, 'Cleaned code', 8)];
    },
    checks: [
      { includes: ['function add(a, b) {\nreturn a + b;\n}\nconst url = "http://x.com";'] },
      { values: { js: "x = 'a//b'; // c" }, includes: ["x = 'a//b';"] },
    ],
    related: ['css-minifier', 'html-minifier'],
  }),
  DEV({
    slug: 'cron-expression-explainer',
    name: 'Cron Expression Explainer',
    title: 'Cron Expression Explainer: Read a Crontab Schedule in Plain English',
    desc: 'Explain a five-field cron expression in plain words, field by field, with common examples. Free and private, and nothing leaves your browser.',
    lead: 'Paste a cron schedule and read what each of its five fields means.',
    about:
      'A cron expression has five fields: minute, hour, day of the month, month and day of the week. A star means every value, a comma lists values, a dash gives a range and a slash gives a step, so */15 is every 15 units. The tool splits the expression and describes each field. It checks the ranges, but it does not run the job.',
    steps: ['Type a cron expression.', 'Read the meaning of each field.', 'Fix any field that is flagged.'],
    faq: [
      [
        'What are the five fields?',
        'In order: minute (0 to 59), hour (0 to 23), day of month (1 to 31), month (1 to 12) and day of week (0 to 6, where 0 is Sunday).',
      ],
      ['What does */5 mean?', 'Every fifth value of that field. In the minute field it runs at minute 0, 5, 10 and so on, so every five minutes.'],
      [
        'Why does my job not run when I expect?',
        "Cron uses the server's time zone, which is often UTC. Check the server clock, and remember that day of month and day of week combine with OR in classic cron.",
      ],
      ['Does this support six or seven fields?', 'No. It handles the standard five. Some systems add a seconds field or a year, which is not covered here.'],
    ],
    fields: [f.text('cron', 'Cron expression', '*/15 9-17 * * 1-5')],
    run: (v) => {
      const parts = v.cron.trim().split(/\s+/);
      if (parts.length !== 5) return [msg('error', 'A cron expression needs exactly five fields separated by spaces, for example 0 9 * * 1-5.')];
      const spec: [string, number, number][] = [
        ['Minute', 0, 59],
        ['Hour', 0, 23],
        ['Day of month', 1, 31],
        ['Month', 1, 12],
        ['Day of week', 0, 6],
      ];
      const rows: string[][] = [];
      for (let i = 0; i < 5; i++) {
        const [name, lo, hi] = spec[i];
        const p = parts[i];
        let meaning: string;
        const nums = p.match(/\d+/g) ?? [];
        if (!/^[\d*,/-]+$/.test(p) || nums.some((n) => Number(n) < lo || Number(n) > hi))
          return [msg('error', `The ${name.toLowerCase()} field "${p}" is not valid. Allowed values are ${lo} to ${hi}.`)];
        if (p === '*') meaning = 'every value';
        else if (/^\*\/\d+$/.test(p)) meaning = `every ${p.slice(2)} (steps from ${lo})`;
        else if (/^\d+-\d+$/.test(p)) meaning = `from ${p.split('-')[0]} to ${p.split('-')[1]}`;
        else if (/^\d+(,\d+)+$/.test(p)) meaning = `at ${p.split(',').join(', ')}`;
        else if (/^\d+$/.test(p)) meaning = `at ${p}`;
        else meaning = 'a combination of values';
        rows.push([name, p, meaning]);
      }
      return [{ kind: 'table', head: ['Field', 'Value', 'Meaning'], rows }];
    },
    checks: [
      { includes: ['Minute\t*/15\tevery 15 (steps from 0)', 'Hour\t9-17\tfrom 9 to 17', 'Day of week\t1-5\tfrom 1 to 5', 'Month\t*\tevery value'] },
      { values: { cron: '0 9' }, includes: ['exactly five fields'] },
      { values: { cron: '61 * * * *' }, includes: ['0 to 59'] },
    ],
    related: ['unix-timestamp', 'regex-tester'],
  }),
  DEV({
    slug: 'user-agent-parser',
    name: 'User Agent Parser',
    title: 'User Agent Parser: Browser, Engine and Operating System',
    desc: 'Read a user agent string and see the browser, rendering engine, operating system and device type. Runs in your browser, nothing is uploaded.',
    lead: 'Paste a user agent string to see which browser, system and device it describes.',
    about:
      'A user agent is a line of text sent by a browser that names itself and the system it runs on. This tool looks for known patterns to name the browser, its engine, the operating system and whether it is a phone, tablet or computer. User agent strings are messy and often lie for compatibility, so treat the result as a best guess.',
    steps: ['Paste a user agent string.', 'Read the browser, system and device.', 'Compare with another string if you like.'],
    faq: [
      [
        'Why do all browsers say Mozilla?',
        'For historical compatibility, as early sites served content only to Mozilla. Every browser since has kept the word, so it tells you nothing.',
      ],
      [
        'Is the result always right?',
        'No. Strings can be changed by the user or by privacy tools, and new browsers appear. Chrome-based browsers such as Edge are told apart by their own token.',
      ],
      [
        'Where can I find my own?',
        'Search for "what is my user agent" or run navigator.userAgent in the browser console. This tool\'s default is a sample, not your device.',
      ],
      [
        'Should I rely on user agents in code?',
        'Avoid it where possible. Test for features instead, since user agent strings are being reduced by browsers for privacy.',
      ],
    ],
    fields: [
      f.area(
        'ua',
        'User agent string',
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
        { rows: 3, mono: true },
      ),
    ],
    run: (v) => {
      const u = v.ua;
      if (!u.trim()) return [msg('info', 'Paste a user agent string.')];
      const browser = /Edg(?:e|A|iOS)?\/([\d.]+)/.exec(u)
        ? ['Edge', /Edg(?:e|A|iOS)?\/([\d.]+)/.exec(u)![1]]
        : /OPR\/([\d.]+)/.exec(u)
          ? ['Opera', /OPR\/([\d.]+)/.exec(u)![1]]
          : /Firefox\/([\d.]+)/.exec(u)
            ? ['Firefox', /Firefox\/([\d.]+)/.exec(u)![1]]
            : /(?:Chrome|CriOS)\/([\d.]+)/.exec(u)
              ? ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/.exec(u)![1]]
              : /Version\/([\d.]+).*Safari/.exec(u)
                ? ['Safari', /Version\/([\d.]+)/.exec(u)![1]]
                : ['Unknown', ''];
      const os = /Windows NT 10/.test(u)
        ? 'Windows 10 or 11'
        : /Windows/.test(u)
          ? 'Windows'
          : /iPhone|iPad|iPod/.test(u)
            ? 'iOS'
            : /Android ([\d.]+)/.exec(u)
              ? `Android ${/Android ([\d.]+)/.exec(u)![1]}`
              : /Mac OS X/.test(u)
                ? 'macOS'
                : /CrOS/.test(u)
                  ? 'ChromeOS'
                  : /Linux/.test(u)
                    ? 'Linux'
                    : 'Unknown';
      const engine =
        /Gecko\/\d/.test(u) && /Firefox/.test(u)
          ? 'Gecko'
          : /AppleWebKit/.test(u)
            ? /Chrome|CriOS|Edg|OPR/.test(u) && !/iPhone|iPad/.test(u)
              ? 'Blink'
              : 'WebKit'
            : 'Unknown';
      const device = /iPad|Tablet/.test(u) ? 'Tablet' : /Mobi|iPhone|Android/.test(u) ? 'Mobile phone' : 'Computer';
      return [stats(['Browser', `${browser[0]}${browser[1] ? ` ${browser[1]}` : ''}`], ['Engine', engine], ['Operating system', os], ['Device', device])];
    },
    checks: [
      { includes: ['Browser: Safari 17.4', 'Engine: WebKit', 'Operating system: iOS', 'Device: Mobile phone'] },
      {
        values: { ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.2478.51' },
        includes: ['Browser: Edge 124.0.2478.51', 'Engine: Blink', 'Device: Computer'],
      },
      {
        values: { ua: 'Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0' },
        includes: ['Browser: Firefox 125.0', 'Engine: Gecko', 'Operating system: Linux'],
      },
    ],
    related: ['http-status-codes', 'url-parser'],
  }),
  DEV({
    slug: 'chmod-calculator',
    name: 'Chmod Permission Calculator',
    title: 'Chmod Calculator: Unix File Permissions in Octal and Symbols',
    desc: 'Work out the chmod number and the rwx symbols for Unix file permissions by ticking read, write and execute for owner, group and others.',
    lead: 'Tick the permissions and get the octal number and the ls-style string.',
    about:
      'Unix permissions are set for three classes: the owner, the group and everyone else. Each class can read (4), write (2) and execute (1), and the values are added up, so read and write is 6. Three digits make the chmod number, for example 755. The tool also gives the symbolic form such as rwxr-xr-x and the command to use.',
    steps: ['Tick the permissions for each class.', 'Read the octal number and symbols.', 'Copy the chmod command.'],
    faq: [
      [
        'What does 755 mean?',
        'The owner can read, write and execute (7), while the group and others can read and execute (5). It is the usual setting for programs and public folders.',
      ],
      [
        'What does 644 mean?',
        'The owner can read and write (6) and everyone else can read only (4). It is the normal setting for ordinary files such as web pages.',
      ],
      [
        'Is 777 a good idea?',
        'Almost never. It lets anyone change or run the file, which is a security risk on a shared server. Give the least access that works.',
      ],
      [
        'What does execute mean for a folder?',
        'It lets a user enter the folder and reach the files in it. Without it, even readable files inside cannot be opened.',
      ],
    ],
    fields: [
      f.check('or', 'Owner: read', true),
      f.check('ow', 'Owner: write', true),
      f.check('ox', 'Owner: execute', true),
      f.check('gr', 'Group: read', true),
      f.check('gw', 'Group: write'),
      f.check('gx', 'Group: execute', true),
      f.check('tr', 'Others: read', true),
      f.check('tw', 'Others: write'),
      f.check('tx', 'Others: execute', true),
    ],
    run: (v) => {
      const cls = [
        [v.or, v.ow, v.ox],
        [v.gr, v.gw, v.gx],
        [v.tr, v.tw, v.tx],
      ].map((c) => c.map((x) => isOn(x)));
      const num = cls.map((c) => (c[0] ? 4 : 0) + (c[1] ? 2 : 0) + (c[2] ? 1 : 0)).join('');
      const sym = cls.map((c) => (c[0] ? 'r' : '-') + (c[1] ? 'w' : '-') + (c[2] ? 'x' : '-')).join('');
      return [stats(['Octal', num], ['Symbolic', sym], ['Command', `chmod ${num} filename`])];
    },
    checks: [
      { includes: ['Octal: 755', 'Symbolic: rwxr-xr-x', 'Command: chmod 755 filename'] },
      { values: { ox: 'false', gx: 'false', tx: 'false', ow: 'true' }, includes: ['Octal: 644', 'rw-r--r--'] },
    ],
    related: ['http-status-codes', 'htaccess-redirect-generator'],
  }),
  DEV({
    slug: 'html-table-generator',
    name: 'HTML Table Generator',
    title: 'HTML Table Generator: Convert Pasted Rows to a Table',
    desc: 'Turn rows of text separated by commas or tabs into a clean HTML table with a header row and escaped cells. Free, private and instant.',
    lead: 'Paste rows from a spreadsheet or a CSV and get accessible HTML table code.',
    about:
      'Paste rows with cells separated by a comma, a tab or a pipe. The first row can become the header, written with th cells inside thead so screen readers announce columns correctly. Cell text is escaped, so characters such as less-than signs cannot break the markup. Add your own styling with CSS once the table is on your page.',
    steps: ['Paste your rows.', 'Choose the separator and header option.', 'Copy the HTML.'],
    faq: [
      [
        'How do I paste from Excel?',
        'Copy the cells and paste. Spreadsheets separate cells with tabs, so choose the tab separator and the table builds correctly.',
      ],
      [
        'Why use thead and th?',
        'They tell browsers and screen readers which cells are headings, which helps accessibility and search engines to understand the table.',
      ],
      ['Is the text escaped?', 'Yes. Ampersands, angle brackets and quotes become entities, so pasted text cannot inject markup into your page.'],
      ['Can I add a caption?', 'Yes. Type a caption and it is written as a caption element, which names the table for assistive technology.'],
    ],
    fields: [
      f.area('rows', 'Rows', 'Name,Qty,Price\nPen,10,1.50\nBook,2,12.00', { rows: 5, mono: true }),
      f.select('sep', 'Separator', ',', [
        [',', 'Comma'],
        ['\t', 'Tab'],
        ['|', 'Pipe'],
      ]),
      f.check('header', 'First row is the header', true),
      f.text('caption', 'Caption (optional)', ''),
    ],
    run: (v) => {
      const rows = v.rows
        .split(/\r?\n/)
        .filter((l) => l.trim() !== '')
        .map((l) => l.split(v.sep).map((c) => c.trim()));
      if (!rows.length) return [msg('info', 'Paste some rows.')];
      const tr = (r: string[], tag: string): string => `    <tr>${r.map((c) => `<${tag}>${esc(c)}</${tag}>`).join('')}</tr>`;
      const head = isOn(v.header) ? `  <thead>\n${tr(rows[0], 'th')}\n  </thead>\n` : '';
      const body = (isOn(v.header) ? rows.slice(1) : rows).map((r) => tr(r, 'td')).join('\n');
      const cap = v.caption.trim() ? `  <caption>${esc(v.caption.trim())}</caption>\n` : '';
      return [out(`<table>\n${cap}${head}  <tbody>\n${body}\n  </tbody>\n</table>`, 'HTML', 12)];
    },
    checks: [
      { includes: ['<thead>\n    <tr><th>Name</th><th>Qty</th><th>Price</th></tr>\n  </thead>', '<tr><td>Book</td><td>2</td><td>12.00</td></tr>'] },
      { values: { rows: 'a<b', header: 'false' }, includes: ['<td>a&lt;b</td>'] },
      { values: { caption: 'Stock' }, includes: ['<caption>Stock</caption>'] },
    ],
    related: ['markdown-table-generator', 'csv-viewer'],
  }),
  DEV({
    slug: 'binary-text-converter',
    name: 'Text to Binary Converter',
    title: 'Text to Binary Converter: Encode and Decode 8-bit Binary',
    desc: 'Convert text to binary bytes of eight digits and decode binary back to text, UTF-8 safe. Free, private and instant.',
    lead: 'Write text as ones and zeros, or read a binary message as text.',
    about:
      'Every character is turned into its UTF-8 bytes and each byte is shown as eight binary digits, so the letter A (65) becomes 01000001. Decoding accepts groups of eight digits with or without spaces. Characters outside basic Latin use more than one byte, so an accented letter or emoji produces two to four groups.',
    steps: ['Choose encode or decode.', 'Type your text or binary.', 'Copy the result.'],
    faq: [
      [
        'Why eight digits?',
        'A byte is eight bits, and eight binary digits cover the values 0 to 255. Leading zeros are kept so every byte has the same width.',
      ],
      ['Why do some letters give two groups?', 'UTF-8 uses more bytes for characters beyond basic Latin. The letter é is two bytes and most emoji are four.'],
      [
        'Can I decode without spaces?',
        'Yes, if the digits come in a multiple of eight. Spaces are ignored, so 0100100001101001 and 01001000 01101001 both give Hi.',
      ],
      ['Is binary a kind of encryption?', 'No. It is just another way to write the same data, and anyone can convert it back, so it protects nothing.'],
    ],
    fields: [
      f.select('mode', 'Action', 'encode', [
        ['encode', 'Text to binary'],
        ['decode', 'Binary to text'],
      ]),
      f.area('text', 'Input', 'Hi!', { rows: 4, mono: true }),
    ],
    run: (v) => {
      if (v.mode === 'decode') {
        const b = v.text.replace(/\s+/g, '');
        if (!/^[01]*$/.test(b) || b.length % 8) return [msg('error', 'Use only 0 and 1, in groups of eight digits.')];
        try {
          return [out(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(b.match(/.{8}/g) ?? [], (x) => parseInt(x, 2))), 'Text', 3)];
        } catch {
          return [msg('error', 'Those bytes are not valid UTF-8 text.')];
        }
      }
      return [out([...new TextEncoder().encode(v.text)].map((x) => x.toString(2).padStart(8, '0')).join(' '), 'Binary', 4)];
    },
    checks: [
      { includes: ['01001000 01101001 00100001'] },
      { values: { mode: 'decode', text: '0100100001101001' }, includes: ['Hi'] },
      { values: { text: 'é' }, includes: ['11000011 10101001'] },
      { values: { mode: 'decode', text: '0101' }, includes: ['groups of eight'] },
    ],
    related: ['hex-text-converter', 'ascii-table'],
  }),
];

export const TEXT_E = [
  TEXT({
    slug: 'text-to-slug-list',
    name: 'Bulk Slug Generator',
    title: 'Bulk Slug Generator: Make URL Slugs From a List of Titles',
    desc: 'Turn a list of titles into URL-friendly slugs, one per line, with accents removed and your choice of separator. Free, private and instant.',
    lead: 'Paste many titles and get a clean URL slug for each one.',
    about:
      'Each line is turned into a slug: lower case, accents removed, symbols dropped and words joined by a hyphen or an underscore. Use it to prepare addresses for a batch of pages or posts. You can also cap the length so very long titles do not make unwieldy links. Shorter slugs are easier to read and share.',
    steps: ['Paste one title per line.', 'Choose the separator and length.', 'Copy the slugs.'],
    faq: [
      [
        'Should I use a hyphen or an underscore?',
        'Hyphens. Search engines read a hyphen as a word break, while an underscore can join words together. Hyphens are the usual choice for page addresses.',
      ],
      [
        'What happens to accents?',
        'They are folded to plain letters, so café becomes cafe. Letters with no plain form, such as Chinese characters, are dropped.',
      ],
      [
        'How long should a slug be?',
        'Short and descriptive, often three to six words. A maximum length cuts at a word boundary where possible so slugs do not end mid-word.',
      ],
      ['Are duplicates a problem?', 'Two titles can give the same slug. The tool flags duplicates in the stats so you can change one before publishing.'],
    ],
    fields: [
      f.area('text', 'Titles (one per line)', 'Hello, World!\nCafé Menu 2026\nHello World', { rows: 5 }),
      f.select('sep', 'Separator', '-', [
        ['-', 'Hyphen'],
        ['_', 'Underscore'],
      ]),
      f.num('max', 'Maximum length (0 for none)', 0, { min: 0, max: 200, step: 1 }),
    ],
    run: (v) => {
      const max = Math.max(0, Math.floor(Number(v.max) || 0));
      const slugs = v.text
        .split(/\r?\n/)
        .filter((l) => l.trim())
        .map((l) => {
          let s = l
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, v.sep)
            .replace(new RegExp(`^\\${v.sep}+|\\${v.sep}+$`, 'g'), '');
          if (max && s.length > max) {
            s = s.slice(0, max);
            const k = s.lastIndexOf(v.sep);
            if (k > max / 2) s = s.slice(0, k);
          }
          return s;
        });
      return [stats(['Slugs', String(slugs.length)], ['Duplicates', String(slugs.length - new Set(slugs).size)]), out(slugs.join('\n'))];
    },
    checks: [
      { includes: ['hello-world\ncafe-menu-2026\nhello-world', 'Slugs: 3', 'Duplicates: 1'] },
      { values: { sep: '_' }, includes: ['hello_world'] },
      { values: { max: '8' }, includes: ['hello'] },
    ],
    related: ['slug-generator', 'case-converter'],
  }),
  TEXT({
    slug: 'camelcase-converter',
    name: 'camelCase and snake_case Converter',
    title: 'camelCase, snake_case and kebab-case Converter for Identifiers',
    desc: 'Convert variable names between camelCase, PascalCase, snake_case, kebab-case and CONSTANT_CASE, line by line. Free, private and instant.',
    lead: 'Change the naming style of a list of identifiers in one go.',
    about:
      'Programming languages prefer different naming styles: JavaScript uses camelCase, Python uses snake_case, CSS uses kebab-case and constants are often upper case with underscores. Each line is split into words, wherever there is a space, a dash, an underscore or a capital letter, and written again in the style you pick.',
    steps: ['Paste your names, one per line.', 'Choose the target style.', 'Copy the result.'],
    faq: [
      [
        'How does it find the word breaks?',
        'At spaces, hyphens, underscores and changes from a small to a capital letter, so userFirstName becomes user, first, name.',
      ],
      [
        'What are the styles?',
        'camelCase starts small, PascalCase starts with a capital, snake_case uses underscores, kebab-case uses hyphens and CONSTANT_CASE is capitals with underscores.',
      ],
      ['What about acronyms like HTTPServer?', 'A run of capitals followed by a word is split before the last capital, so HTTPServer gives http, server.'],
      ['Which style should I use?', 'Follow the convention of the language and project you work in. Consistency matters more than which style it is.'],
    ],
    fields: [
      f.area('text', 'Names (one per line)', 'user first name\nHTTPServer_error\nbackground-color', { rows: 5 }),
      f.select('to', 'Convert to', 'camel', [
        ['camel', 'camelCase'],
        ['pascal', 'PascalCase'],
        ['snake', 'snake_case'],
        ['kebab', 'kebab-case'],
        ['const', 'CONSTANT_CASE'],
      ]),
    ],
    run: (v) => {
      const words = (s: string): string[] =>
        s
          .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
          .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
          .split(/[\s_-]+/)
          .filter(Boolean)
          .map((w) => w.toLowerCase());
      const cap = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1);
      const conv = (s: string): string => {
        const w = words(s);
        if (v.to === 'camel') return w.map((x, i) => (i ? cap(x) : x)).join('');
        if (v.to === 'pascal') return w.map(cap).join('');
        if (v.to === 'snake') return w.join('_');
        if (v.to === 'kebab') return w.join('-');
        return w.join('_').toUpperCase();
      };
      return [
        out(
          v.text
            .split(/\r?\n/)
            .map((l) => (l.trim() ? conv(l) : l))
            .join('\n'),
        ),
      ];
    },
    checks: [
      { includes: ['userFirstName\nhttpServerError\nbackgroundColor'] },
      { values: { to: 'snake' }, includes: ['user_first_name\nhttp_server_error\nbackground_color'] },
      { values: { to: 'const' }, includes: ['BACKGROUND_COLOR'] },
      { values: { to: 'pascal' }, includes: ['HttpServerError'] },
    ],
    wave: 1,
    related: ['case-converter', 'slug-generator'],
  }),
  TEXT({
    slug: 'word-frequency-counter',
    name: 'Word Frequency Counter',
    title: 'Word Frequency Counter: Most Common Words in a Text',
    desc: 'Count how often each word appears in a text, sorted by frequency, with an option to skip common stop words. Free, private and instant.',
    lead: 'See which words you use most, with counts and percentages.',
    about:
      'The text is split into words, converted to lower case and counted. The table lists the most common words with their counts and share of the total. You can leave out very common words such as the, and and of, so the subject words stand out. It is useful for spotting overused words, checking keyword use and studying a text.',
    steps: ['Paste your text.', 'Choose whether to skip common words.', 'Read the table.'],
    faq: [
      [
        'What are stop words?',
        'Very common words such as the, a, and, of and to that carry little meaning on their own. Skipping them brings the topic words to the top.',
      ],
      ['Is it case sensitive?', 'No. The and the count as the same word, and the list shows them in lower case.'],
      ['How are words found?', "Letters, digits and apostrophes make up a word. Punctuation and spaces separate words, so don't counts as one word."],
      ['How many words are shown?', 'The twenty most common. The stats above the table give the total and the number of distinct words.'],
    ],
    fields: [f.area('text', 'Text', 'The cat and the dog saw the cat. The dog ran.', { rows: 5 }), f.check('stop', 'Skip common words')],
    run: (v) => {
      const stop = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'is', 'it', 'for', 'with', 'as', 'at', 'by', 'that', 'this']);
      let w = (v.text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []).map((x) => x.replace(/^'+|'+$/g, '')).filter(Boolean);
      if (isOn(v.stop)) w = w.filter((x) => !stop.has(x));
      if (!w.length) return [msg('info', 'Type some text to count.')];
      const m = new Map<string, number>();
      for (const x of w) m.set(x, (m.get(x) ?? 0) + 1);
      const rows = [...m]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 20)
        .map(([x, n]) => [x, String(n), `${((n / w.length) * 100).toFixed(1)}%`]);
      return [stats(['Words counted', String(w.length)], ['Distinct words', String(m.size)]), { kind: 'table', head: ['Word', 'Count', 'Share'], rows }];
    },
    checks: [
      { includes: ['Words counted: 11', 'Distinct words: 6', 'the\t4\t36.4%', 'cat\t2\t18.2%'] },
      { values: { stop: 'true' }, includes: ['Words counted: 6', 'cat\t2\t33.3%', 'dog\t2\t33.3%'] },
    ],
    related: ['duplicate-word-finder', 'text-analyzer'],
  }),
  TEXT({
    slug: 'sentence-case-fixer',
    name: 'Sentence Case Fixer',
    title: 'Sentence Case Fixer: Capitalise the Start of Every Sentence',
    desc: 'Fix text typed in all capitals or all lower case so each sentence starts with a capital and the rest is lower case. Free and private.',
    lead: 'Turn SHOUTING or all-lower-case text into properly capitalised sentences.',
    about:
      'The text is converted to lower case, then the first letter of each sentence is capitalised, after a full stop, question mark or exclamation mark, and at the start of each line if you choose. The word "I" and its contractions are capitalised too. Proper names are not recognised, so check names and acronyms by hand afterwards.',
    steps: ['Paste your text.', 'Choose the line option.', 'Copy the fixed text.'],
    faq: [
      ['Will it fix names and acronyms?', 'No. Everything is lowered first, so names such as London or NASA need a capital added back by hand.'],
      ['What starts a new sentence?', 'A full stop, question mark or exclamation mark followed by a space, and optionally each new line.'],
      ['Is the word I fixed?', "Yes. A lone i, and forms such as i'm and i'll, become capitals."],
      [
        'Why not use a title case tool?',
        'Title case capitalises main words in a heading. Sentence case, which this tool makes, suits body text and many modern headings.',
      ],
    ],
    fields: [
      f.area('text', 'Text', "HELLO THERE. i think it works! DOES IT? i'm sure.", { rows: 4 }),
      f.check('lines', 'Capitalise the start of each line', true),
    ],
    run: (v) => {
      let s = v.text.toLowerCase();
      s = s.replace(/(^|[.!?]\s+)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
      if (isOn(v.lines)) s = s.replace(/(^|\n)(\s*)([a-z])/g, (_m, a: string, b: string, c: string) => a + b + c.toUpperCase());
      s = s.replace(/\bi\b(?=['\s.,!?;:]|$)/g, 'I');
      return [out(s, 'Fixed text', 4)];
    },
    checks: [{ includes: ["Hello there. I think it works! Does it? I'm sure."] }, { values: { text: 'one\ntwo', lines: 'false' }, includes: ['One\ntwo'] }],
    related: ['case-converter', 'text-cleaner'],
  }),
  TEXT({
    slug: 'text-to-list',
    name: 'Text to List Converter',
    title: 'Text to List Converter: Turn Lines Into a Bulleted or Numbered List',
    desc: 'Turn lines of text into a bulleted, numbered or lettered list, or an HTML list. Free, private and instant.',
    lead: 'Format your lines as a bulleted, numbered or lettered list, or as HTML list items.',
    about:
      'Each non-empty line becomes a list item. Pick a bullet, numbers, letters or HTML list tags, and copy the result into an email, a document or a web page. Numbers and letters count up automatically, so adding or removing a line never needs renumbering by hand. HTML output is escaped, so text with symbols stays safe.',
    steps: ['Paste your lines.', 'Choose the list style.', 'Copy the list.'],
    faq: [
      ['Can I use letters instead of numbers?', 'Yes. Choose the lettered style for a, b, c and so on. After z the letters continue as aa, ab and so on.'],
      ['What does the HTML option give?', 'A ul element with li items, with symbols escaped. Paste it straight into a web page and add your own styling.'],
      ['Are blank lines kept?', 'They are skipped, so spaces between lines do not leave gaps or break the numbering.'],
      ['Can I make an ordered HTML list?', 'Choose the ordered HTML style, which writes an ol element where browsers number the items for you.'],
    ],
    fields: [
      f.area('text', 'Lines', 'Buy milk\nCall Sam\nFinish report', { rows: 5 }),
      f.select('style', 'Style', 'bullet', [
        ['bullet', 'Bullets'],
        ['number', 'Numbers'],
        ['letter', 'Letters'],
        ['ul', 'HTML bulleted list'],
        ['ol', 'HTML numbered list'],
      ]),
    ],
    run: (v) => {
      const l = v.text
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      const letter = (i: number): string => (i >= 26 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(97 + (i % 26));
      if (v.style === 'ul' || v.style === 'ol') return [out(`<${v.style}>\n${l.map((x) => `  <li>${esc(x)}</li>`).join('\n')}\n</${v.style}>`, 'HTML', 6)];
      return [out(l.map((x, i) => `${v.style === 'number' ? `${i + 1}. ` : v.style === 'letter' ? `${letter(i)}. ` : '• '}${x}`).join('\n'), 'List')];
    },
    checks: [
      { includes: ['• Buy milk\n• Call Sam\n• Finish report'] },
      { values: { style: 'number' }, includes: ['1. Buy milk\n2. Call Sam\n3. Finish report'] },
      { values: { style: 'letter' }, includes: ['c. Finish report'] },
      { values: { style: 'ul', text: 'a<b' }, includes: ['<ul>\n  <li>a&lt;b</li>\n</ul>'] },
    ],
    related: ['add-prefix-suffix', 'line-numbers'],
  }),
];

export const BUSINESS_B = [
  BUSINESS({
    slug: 'markup-margin-converter',
    name: 'Markup and Margin Converter',
    title: 'Markup vs Margin Calculator: Convert Between the Two',
    desc: 'Convert markup to margin and margin to markup, and work out the selling price and profit from a cost. Free, private and instant.',
    lead: 'Enter a cost and a markup or margin and see the price, the profit and the other percentage.',
    about:
      'Markup is profit as a share of cost and margin is profit as a share of the selling price, so the same sale gives two different percentages. A 25 percent markup on a cost of 80 gives a price of 100 and a margin of 20 percent. Mixing them up is a common pricing mistake, so this tool shows both from either starting point.',
    steps: ['Enter the cost.', 'Choose whether you know the markup or the margin and enter it.', 'Read the price, profit and the other percentage.'],
    faq: [
      [
        'What is the difference between markup and margin?',
        'Markup divides profit by cost; margin divides profit by the selling price. Because the price is larger than the cost, the margin is always the smaller number.',
      ],
      [
        'How do I convert markup to margin?',
        'Margin equals markup divided by one plus the markup. A 50 percent markup is 0.5 divided by 1.5, which is a 33.3 percent margin.',
      ],
      [
        'Can a margin reach 100 percent?',
        'No. A margin of 100 percent would need a cost of zero. A margin must always be below 100 percent, while a markup can exceed it.',
      ],
      [
        'Which should I use to set prices?',
        'Many retailers set prices by markup, and report profit by margin. Use whichever your accounts use, but never mix the two in one calculation.',
      ],
    ],
    fields: [
      f.num('cost', 'Cost ($)', 80, { min: 0, step: 0.01 }),
      f.select('basis', 'I know the', 'markup', [
        ['markup', 'Markup (%)'],
        ['margin', 'Margin (%)'],
      ]),
      f.num('pct', 'Percentage', 25, { min: 0, step: 0.1 }),
    ],
    run: (v) => {
      const cost = Number(v.cost);
      const p = Number(v.pct);
      if (!(cost >= 0) || !(p >= 0)) return [msg('error', 'Enter a cost and a percentage of zero or more.')];
      if (v.basis === 'margin' && p >= 100) return [msg('error', 'A margin must be below 100 percent.')];
      const markup = v.basis === 'markup' ? p : (p / (100 - p)) * 100;
      const price = cost * (1 + markup / 100);
      return [
        stats(
          ['Selling price', `$${money(price)}`],
          ['Profit', `$${money(price - cost)}`],
          ['Markup', `${Number(markup.toFixed(2))}%`],
          ['Margin', `${price ? Number((((price - cost) / price) * 100).toFixed(2)) : 0}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Selling price: $100.00', 'Profit: $20.00', 'Markup: 25%', 'Margin: 20%'] },
      { values: { basis: 'margin', pct: '20' }, includes: ['Selling price: $100.00', 'Markup: 25%'] },
      { values: { basis: 'margin', pct: '100' }, includes: ['below 100 percent'] },
    ],
    related: ['invoice-generator', 'discount-calculator'],
  }),
  BUSINESS({
    slug: 'break-even-calculator',
    name: 'Break-Even Point Calculator',
    title: 'Break-Even Calculator: Units and Revenue Needed to Cover Costs',
    desc: 'Work out how many units you must sell to cover fixed costs, given the price and the variable cost per unit. Free, private and instant.',
    lead: 'Find the number of sales at which your income equals your costs.',
    about:
      'The break-even point is where revenue equals total cost. Each sale contributes its price minus its variable cost, and that contribution must cover the fixed costs such as rent and software. Divide the fixed costs by the contribution per unit to get the units to sell, and multiply by the price to get the revenue needed.',
    steps: ['Enter your fixed costs.', 'Enter the price and the variable cost per unit.', 'Read the break-even units and revenue.'],
    faq: [
      [
        'What are fixed and variable costs?',
        'Fixed costs stay the same however much you sell, such as rent. Variable costs rise with each unit, such as materials and delivery.',
      ],
      [
        'What if the price is below the variable cost?',
        'Each sale loses money, so you can never break even. The tool says so, and the price or the costs must change.',
      ],
      [
        'Why round the units up?',
        'You cannot sell part of a unit, and selling one fewer would leave you short, so the result is rounded up to a whole number.',
      ],
      [
        'What is the contribution margin?',
        'The price minus the variable cost, the amount each sale adds towards covering fixed costs. The tool shows it as a figure and a percentage.',
      ],
    ],
    fields: [
      f.num('fixed', 'Fixed costs ($)', 5000, { min: 0, step: 1 }),
      f.num('price', 'Price per unit ($)', 25, { min: 0, step: 0.01 }),
      f.num('var', 'Variable cost per unit ($)', 10, { min: 0, step: 0.01 }),
    ],
    run: (v) => {
      const [fx, pr, vc] = [Number(v.fixed), Number(v.price), Number(v.var)];
      if (![fx, pr, vc].every((x) => x >= 0)) return [msg('error', 'Enter amounts of zero or more.')];
      const cm = pr - vc;
      if (cm <= 0) return [msg('error', 'The price must be higher than the variable cost, or you can never break even.')];
      const units = Math.ceil(fx / cm - 1e-9);
      return [
        stats(
          ['Break-even units', String(units)],
          ['Break-even revenue', `$${money(units * pr)}`],
          ['Contribution per unit', `$${money(cm)}`],
          ['Contribution margin', `${Number(((cm / pr) * 100).toFixed(1))}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Break-even units: 334', 'Contribution per unit: $15.00', 'Contribution margin: 60%', 'Break-even revenue: $8,350.00'] },
      { values: { price: '10' }, includes: ['higher than the variable cost'] },
    ],
    related: ['markup-margin-converter', 'invoice-generator'],
  }),
  BUSINESS({
    slug: 'discount-calculator',
    name: 'Discount and Sale Price Calculator',
    title: 'Discount Calculator: Sale Price and Amount Saved',
    desc: 'Work out the sale price and the amount saved after a percentage discount, with an optional second discount and sales tax. Free and instant.',
    lead: 'Enter a price and a percentage off, and see what you pay and what you save.',
    about:
      'The discount is a percentage of the original price, taken off to give the sale price. A second discount, such as an extra 10 percent at checkout, applies to the already reduced price, so two discounts of 20 and 10 percent come to 28 percent off, not 30. Sales tax, if you enter a rate, is added at the end.',
    steps: ['Enter the original price and the discount.', 'Add a second discount or tax rate if needed.', 'Read the final price and the saving.'],
    faq: [
      [
        'Why are two discounts not added together?',
        'The second discount applies to the reduced price. 20 percent off then 10 percent off is a multiplication of 0.8 and 0.9, which is 0.72, so 28 percent off in total.',
      ],
      [
        'Is tax added before or after the discount?',
        'In most places tax is charged on the discounted price, and the tool works that way. Rules vary by country, so check yours.',
      ],
      [
        'How do I find the original price?',
        'Divide the sale price by one minus the discount. A sale price of 75 after 25 percent off means the original was 75 divided by 0.75, which is 100.',
      ],
      [
        'What is a good discount?',
        'It depends on the product. A larger discount is only a saving if you wanted the item, since spending less on something you did not need is still spending.',
      ],
    ],
    fields: [
      f.num('price', 'Original price ($)', 120, { min: 0, step: 0.01 }),
      f.num('d1', 'Discount (%)', 25, { min: 0, max: 100, step: 0.1 }),
      f.num('d2', 'Extra discount (%)', 0, { min: 0, max: 100, step: 0.1 }),
      f.num('tax', 'Sales tax (%)', 0, { min: 0, max: 100, step: 0.1 }),
    ],
    run: (v) => {
      const [p, a, b, t] = [Number(v.price), Number(v.d1), Number(v.d2), Number(v.tax)];
      if (![p, a, b, t].every((x) => x >= 0) || a > 100 || b > 100) return [msg('error', 'Enter a price of zero or more and discounts from 0 to 100.')];
      const sale = p * (1 - a / 100) * (1 - b / 100);
      const total = sale * (1 + t / 100);
      return [
        stats(
          ['Sale price', `$${money(sale)}`],
          ['You save', `$${money(p - sale)}`],
          ['Total discount', `${Number(((1 - sale / (p || 1)) * 100).toFixed(2))}%`],
          ['Final price with tax', `$${money(total)}`],
        ),
      ];
    },
    checks: [
      { includes: ['Sale price: $90.00', 'You save: $30.00', 'Total discount: 25%'] },
      { values: { price: '100', d1: '20', d2: '10' }, includes: ['Sale price: $72.00', 'Total discount: 28%'] },
      { values: { tax: '10' }, includes: ['Final price with tax: $99.00'] },
    ],
    related: ['markup-margin-converter', 'tip-calculator'],
  }),
  BUSINESS({
    slug: 'hourly-to-salary-converter',
    name: 'Hourly Wage to Salary Converter',
    title: 'Hourly to Salary Converter: Annual, Monthly and Weekly Pay',
    desc: 'Convert an hourly wage to weekly, monthly and yearly pay, or a salary to an hourly rate, with your hours and weeks worked. Free and instant.',
    lead: 'See what an hourly rate comes to over a week, a month and a year, or the reverse.',
    about:
      'The pay for a period is the hourly rate multiplied by the hours worked in it. A standard full-time year is 40 hours for 52 weeks, which is 2,080 hours. Change the hours per week and the paid weeks to match your job, for example to allow for unpaid leave. Figures are before tax and other deductions.',
    steps: ['Choose the direction.', 'Enter the rate or salary, hours per week and weeks per year.', 'Read the conversions.'],
    faq: [
      ['How many working hours are in a year?', 'A full-time year of 40 hours a week for 52 weeks is 2,080 hours. With two unpaid weeks it is 2,000 hours.'],
      [
        'Is the result before or after tax?',
        'Before tax and deductions, so it is gross pay. Your take-home pay will be lower, by an amount that depends on where you live.',
      ],
      [
        'How do I convert a salary to hourly?',
        'Choose salary to hourly, enter the annual amount and your hours. The salary is divided by the hours you work in a year.',
      ],
      ['What about overtime?', "Overtime is usually paid at a higher rate and is not included. Add it separately, using your employer's overtime rules."],
    ],
    fields: [
      f.select('dir', 'Convert', 'hourly', [
        ['hourly', 'Hourly rate to salary'],
        ['salary', 'Annual salary to hourly rate'],
      ]),
      f.num('amount', 'Hourly rate or annual salary ($)', 25, { min: 0, step: 0.01 }),
      f.num('hours', 'Hours per week', 40, { min: 1, max: 168, step: 0.5 }),
      f.num('weeks', 'Paid weeks per year', 52, { min: 1, max: 52, step: 1 }),
    ],
    run: (v) => {
      const [a, h, w] = [Number(v.amount), Number(v.hours), Number(v.weeks)];
      if (!(a >= 0) || !(h > 0) || !(w > 0)) return [msg('error', 'Enter an amount of zero or more, with hours and weeks above zero.')];
      const yearHours = h * w;
      const annual = v.dir === 'hourly' ? a * yearHours : a;
      const rate = annual / yearHours;
      return [
        stats(
          ['Hourly rate', `$${money(rate)}`],
          ['Weekly', `$${money(annual / w)}`],
          ['Monthly', `$${money(annual / 12)}`],
          ['Annual', `$${money(annual)}`],
          ['Hours per year', String(yearHours)],
        ),
      ];
    },
    checks: [
      { includes: ['Hourly rate: $25.00', 'Weekly: $1,000.00', 'Monthly: $4,333.33', 'Annual: $52,000.00', 'Hours per year: 2080'] },
      { values: { dir: 'salary', amount: '104000' }, includes: ['Hourly rate: $50.00'] },
    ],
    related: ['discount-calculator', 'break-even-calculator'],
  }),
];

export const DATA_C = [
  DATA({
    slug: 'csv-to-html-table',
    name: 'CSV to HTML Table',
    title: 'CSV to HTML Table Converter',
    desc: 'Convert CSV text into an HTML table with quoted cells handled correctly. Free, private and instant, with nothing uploaded.',
    lead: 'Paste CSV and get a table you can place on a web page.',
    about:
      'The CSV is read with proper handling of quoted cells, so a comma inside quotes stays in its cell and doubled quotes become one quote. The first row becomes the table header. Cell text is escaped so symbols cannot break your page. Use the result as a starting point and add styling with CSS.',
    steps: ['Paste your CSV.', 'Read the HTML.', 'Copy it into your page.'],
    faq: [
      [
        'Are quoted cells supported?',
        'Yes. A cell in double quotes can contain commas and line breaks, and a doubled quote inside stands for one quote character.',
      ],
      [
        'Can I use a semicolon?',
        'Pick the semicolon separator for files from spreadsheets set to European number formats, where the comma is used for decimals.',
      ],
      ['Is the first row always the header?', 'Yes, here. If your file has no header row, add a line of column names first.'],
      ['Does the data leave my device?', 'No. The conversion runs in your browser, so a private spreadsheet is never uploaded.'],
    ],
    fields: [
      f.area('csv', 'CSV', 'Name,Note\n"Smith, Ann","said ""hi"""\nLee,ok', { rows: 5, mono: true }),
      f.select('sep', 'Separator', ',', [
        [',', 'Comma'],
        [';', 'Semicolon'],
        ['\t', 'Tab'],
      ]),
    ],
    run: (v) => {
      const rows: string[][] = [];
      let row: string[] = [];
      let cell = '';
      let q = false;
      const s = v.csv.replace(/\r\n?/g, '\n');
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (q) {
          if (c === '"' && s[i + 1] === '"') {
            cell += '"';
            i++;
          } else if (c === '"') q = false;
          else cell += c;
        } else if (c === '"') q = true;
        else if (c === v.sep) {
          row.push(cell);
          cell = '';
        } else if (c === '\n') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
        } else cell += c;
      }
      if (cell !== '' || row.length) {
        row.push(cell);
        rows.push(row);
      }
      const r = rows.filter((x) => x.some((y) => y.trim() !== ''));
      if (!r.length) return [msg('info', 'Paste some CSV.')];
      const tr = (x: string[], t: string): string => `    <tr>${x.map((c) => `<${t}>${esc(c)}</${t}>`).join('')}</tr>`;
      return [
        out(
          `<table>\n  <thead>\n${tr(r[0], 'th')}\n  </thead>\n  <tbody>\n${r
            .slice(1)
            .map((x) => tr(x, 'td'))
            .join('\n')}\n  </tbody>\n</table>`,
          'HTML',
          12,
        ),
      ];
    },
    checks: [
      { includes: ['<tr><th>Name</th><th>Note</th></tr>', '<tr><td>Smith, Ann</td><td>said &quot;hi&quot;</td></tr>', '<tr><td>Lee</td><td>ok</td></tr>'] },
    ],
    related: ['csv-viewer', 'html-table-generator'],
  }),
  DATA({
    slug: 'number-list-statistics',
    name: 'Number List Statistics',
    title: 'Number List Statistics: Sum, Mean, Median, Mode and Range',
    desc: 'Paste a list of numbers and get the count, sum, mean, median, mode, minimum, maximum, range and standard deviation. Free and private.',
    lead: 'Get the main statistics of a list of numbers in one place.',
    about:
      'Paste numbers separated by spaces, commas or line breaks. The tool reports the count, sum, mean, median, mode, smallest and largest values, the range and the population standard deviation. The median is the middle value of the sorted list, or the average of the two middle values when there is an even number of items. All work is done in your browser.',
    steps: ['Paste your numbers.', 'Read the statistics.', 'Copy the figures you need.'],
    faq: [
      [
        'What is the difference between mean and median?',
        'The mean is the sum divided by the count. The median is the middle value, which is less affected by one very large or very small number.',
      ],
      [
        'What if there is more than one mode?',
        'All the values that appear most often are listed. If every value appears once, the tool reports that there is no mode.',
      ],
      [
        'Which standard deviation is used?',
        'The population standard deviation, which divides by the count. The sample version divides by one less and gives a slightly larger value.',
      ],
      ['What separators are accepted?', 'Spaces, commas, semicolons and line breaks. A decimal point is read as a point, so write 1.5 and not 1,5.'],
    ],
    fields: [f.area('nums', 'Numbers', '4, 8, 15, 16, 23, 42, 8', { rows: 4 })],
    run: (v) => {
      const toks = v.nums.split(/[\s,;]+/).filter(Boolean);
      const n = toks.map(Number);
      if (!n.length) return [msg('info', 'Paste some numbers.')];
      if (n.some((x) => !Number.isFinite(x))) return [msg('error', `"${toks[n.findIndex((x) => !Number.isFinite(x))]}" is not a number.`)];
      const s = [...n].sort((a, b) => a - b);
      const sum = n.reduce((a, b) => a + b, 0);
      const mean = sum / n.length;
      const mid = Math.floor(s.length / 2);
      const median = s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
      const cnt = new Map<number, number>();
      for (const x of n) cnt.set(x, (cnt.get(x) ?? 0) + 1);
      const top = Math.max(...cnt.values());
      const mode =
        top === 1
          ? 'No mode'
          : [...cnt]
              .filter(([, c]) => c === top)
              .map(([x]) => x)
              .sort((a, b) => a - b)
              .join(', ');
      const sd = Math.sqrt(n.reduce((a, b) => a + (b - mean) ** 2, 0) / n.length);
      const r = (x: number): string => String(Number(x.toFixed(4)));
      return [
        stats(
          ['Count', String(n.length)],
          ['Sum', r(sum)],
          ['Mean', r(mean)],
          ['Median', r(median)],
          ['Mode', mode],
          ['Minimum', r(s[0])],
          ['Maximum', r(s[s.length - 1])],
          ['Range', r(s[s.length - 1] - s[0])],
          ['Standard deviation', r(sd)],
        ),
      ];
    },
    checks: [
      { includes: ['Count: 7', 'Sum: 116', 'Mean: 16.5714', 'Median: 15', 'Mode: 8', 'Minimum: 4', 'Maximum: 42', 'Range: 38'] },
      { values: { nums: '1 2 3 4' }, includes: ['Median: 2.5', 'Mode: No mode', 'Standard deviation: 1.118'] },
      { values: { nums: '1 x' }, includes: ['"x" is not a number'] },
    ],
    related: ['extract-numbers', 'list-compare'],
  }),
  DATA({
    slug: 'base-converter-table',
    name: 'Number Base Table',
    title: 'Number Base Table: Decimal, Binary, Octal and Hex Side by Side',
    desc: 'See a whole number in decimal, binary, octal and hexadecimal at once, or list the first values of each base. Free, private and instant.',
    lead: 'Type a whole number and see it written in four bases.',
    about:
      'The same number can be written in different bases: decimal uses ten digits, binary two, octal eight and hexadecimal sixteen, with the letters a to f for ten to fifteen. Computers work in binary, and hex is a short way to write binary because each hex digit stands for exactly four bits. Negative numbers and decimals are not handled.',
    steps: ['Type a whole number in decimal.', 'Read the four bases.', 'Copy the one you need.'],
    faq: [
      [
        'Why does hex use letters?',
        'Base sixteen needs sixteen digit symbols. The digits 0 to 9 are used for the first ten and the letters a to f stand for ten to fifteen.',
      ],
      [
        'Why do programmers like hex?',
        'Each hex digit equals four binary digits, so a byte is exactly two hex digits. It is far shorter to read than a long string of ones and zeros.',
      ],
      ['What is octal used for?', 'Mostly Unix file permissions, where each digit sets read, write and execute rights for one class of user.'],
      [
        'How big a number can I enter?',
        'Any whole number up to 20 digits. Larger values are handled exactly, since the tool uses big integers rather than ordinary floating-point numbers.',
      ],
    ],
    fields: [f.text('n', 'Decimal number', '255')],
    run: (v) => {
      const raw = v.n.replace(/[,\s_]/g, '');
      if (!/^\d{1,20}$/.test(raw)) return [msg('error', 'Enter a whole number of up to 20 digits, for example 255.')];
      const b = BigInt(raw);
      return [
        {
          kind: 'table',
          head: ['Base', 'Value'],
          rows: [
            ['Decimal (10)', b.toString(10)],
            ['Binary (2)', b.toString(2)],
            ['Octal (8)', b.toString(8)],
            ['Hexadecimal (16)', b.toString(16)],
          ],
        },
      ];
    },
    checks: [
      { includes: ['Binary (2)\t11111111', 'Octal (8)\t377', 'Hexadecimal (16)\tff'] },
      { values: { n: '1000' }, includes: ['Hexadecimal (16)\t3e8', 'Binary (2)\t1111101000'] },
      { values: { n: '-5' }, includes: ['whole number'] },
    ],
    related: ['hex-text-converter', 'binary-text-converter'],
  }),
];

export const SOCIAL_B = [
  SOCIAL({
    slug: 'twitter-thread-numbering',
    name: 'Post Numbering Tool',
    title: 'Post Numbering Tool: Add 1/5 Style Numbers to a Series',
    desc: 'Add numbers such as 1/5, 2/5 to a list of posts so a thread reads in order, with the length checked against your limit. Free and private.',
    lead: 'Put a counter such as 1/6 at the start or end of every post in a series.',
    about:
      'Write each post on its own line, or separate posts with a blank line. The tool adds a counter to each, such as 2/6, at the start or the end, and checks that the post, with the counter, fits within the length limit you set. Numbered posts help readers follow a thread in order and know when it ends.',
    steps: ['Paste your posts, one per line.', 'Choose where the counter goes and the limit.', 'Copy the numbered posts.'],
    faq: [
      [
        'Where should the counter go?',
        'The end keeps the opening words visible in previews, while the start tells the reader where they are. Both work, so pick what suits your audience.',
      ],
      [
        'What limit should I use?',
        'Use the limit of the platform you post to. The default is 280 characters, and the tool flags any post that goes over after the counter is added.',
      ],
      ['Do links count in full?', 'Platforms may count links as a fixed length. This tool counts every character, so it errs on the safe side.'],
      ['Can I split a long text into posts?', 'Use the thread splitter for that, then paste the parts here if you want a different counter style.'],
    ],
    fields: [
      f.area('posts', 'Posts (one per line)', 'Big news today\nHere is the detail\nThanks for reading', { rows: 5 }),
      f.select('pos', 'Counter position', 'end', [
        ['end', 'At the end'],
        ['start', 'At the start'],
      ]),
      f.num('limit', 'Character limit', 280, { min: 20, max: 10000, step: 1 }),
    ],
    run: (v) => {
      const p = v.posts
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      if (!p.length) return [msg('info', 'Write at least one post.')];
      const lim = Math.floor(Number(v.limit)) || 280;
      const res = p.map((x, i) => (v.pos === 'start' ? `${i + 1}/${p.length} ${x}` : `${x} ${i + 1}/${p.length}`));
      const over = res.map((x, i) => (x.length > lim ? i + 1 : 0)).filter(Boolean);
      return [
        stats(
          ['Posts', String(p.length)],
          ['Longest', `${Math.max(...res.map((x) => x.length))} characters`],
          ['Over the limit', over.length ? over.join(', ') : 'None'],
        ),
        out(res.join('\n\n'), 'Numbered posts'),
      ];
    },
    checks: [
      { includes: ['Posts: 3', 'Over the limit: None', 'Big news today 1/3\n\nHere is the detail 2/3\n\nThanks for reading 3/3'] },
      { values: { pos: 'start' }, includes: ['1/3 Big news today'] },
      { values: { limit: '20' }, includes: ['Over the limit: 2, 3'] },
    ],
    related: ['thread-splitter', 'social-character-counter'],
  }),
  SOCIAL({
    slug: 'email-signature-generator',
    name: 'Email Signature Generator',
    title: 'Email Signature Generator: Plain Text and HTML Signatures',
    desc: 'Create a clean email signature with your name, title, company, phone, email and website, as plain text and as simple HTML. Free and private.',
    lead: 'Fill in your details and copy a tidy signature for your email.',
    about:
      'Enter your name, role, company and contact details to get a signature as plain text, which works in every email program, and as simple HTML with links. The HTML has no images and no external styles, so it displays reliably and does not trigger spam filters. Empty fields are left out of the signature.',
    steps: ['Fill in your details.', 'Choose plain text or HTML.', 'Copy the signature into your email settings.'],
    faq: [
      [
        'Why no images or logos?',
        'Images are often blocked by default and add weight. A plain signature always shows and is less likely to be treated as spam.',
      ],
      [
        'Which should I use, text or HTML?',
        'HTML gives clickable links. Plain text works everywhere, including mail programs that show only text. If unsure, use HTML.',
      ],
      [
        'How do I add it to my email?',
        'Open your email settings, find the signature section and paste the HTML into the editor, or the text into a plain box. Steps vary by program.',
      ],
      ['Is my data stored?', 'No. The signature is made in your browser and nothing is sent or saved anywhere.'],
    ],
    fields: [
      f.text('name', 'Name', 'Ana Silva'),
      f.text('title', 'Job title', 'Product Manager'),
      f.text('company', 'Company', 'Example Ltd'),
      f.text('phone', 'Phone', '+1 555 0100'),
      f.text('email', 'Email', 'ana@example.com'),
      f.text('site', 'Website', 'https://example.com'),
      f.select('fmt', 'Format', 'html', [
        ['html', 'HTML'],
        ['text', 'Plain text'],
      ]),
    ],
    run: (v) => {
      const line2 = [v.title, v.company].filter((x) => x.trim()).join(', ');
      if (v.fmt === 'text') return [out(['--', v.name, line2, v.phone, v.email, v.site].filter((x) => x.trim()).join('\n'), 'Signature')];
      const parts = [
        v.name.trim() && `<strong>${esc(v.name)}</strong>`,
        line2 && esc(line2),
        v.phone.trim() && esc(v.phone),
        v.email.trim() && `<a href="mailto:${esc(v.email)}">${esc(v.email)}</a>`,
        /^https?:\/\//.test(v.site.trim()) ? `<a href="${esc(v.site.trim())}">${esc(v.site.trim())}</a>` : v.site.trim() && esc(v.site),
      ].filter(Boolean);
      return [out(`<p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.4">\n${parts.join('<br>\n')}\n</p>`, 'HTML signature', 8)];
    },
    checks: [
      {
        includes: [
          '<strong>Ana Silva</strong><br>',
          'Product Manager, Example Ltd',
          '<a href="mailto:ana@example.com">ana@example.com</a>',
          '<a href="https://example.com">https://example.com</a>',
        ],
      },
      { values: { fmt: 'text', phone: '' }, includes: ['--\nAna Silva\nProduct Manager, Example Ltd\nana@example.com'] },
    ],
    related: ['mailto-link-generator', 'meta-tag-generator'],
  }),
];
