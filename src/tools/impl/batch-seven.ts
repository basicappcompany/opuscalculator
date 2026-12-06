import { f, isOn, msg, stats, text } from '../engine';
import type { Block, ToolField } from '../types';
import { makeTool } from './tool-helper';

const TEXT = makeTool('text');
const DEV = makeTool('developer');
const DATA = makeTool('data');
const SECURITY = makeTool('security');
const TIME = makeTool('time');
const DESIGN = makeTool('design');
const BUSINESS = makeTool('business');
const FILES = makeTool('files');
const GEN = makeTool('generators');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const dateField = (name: string, label: string, def: string): ToolField => ({ name, label, type: 'date', default: def });
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const parseDate = (s: string): number | null =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) ? Date.parse(`${s}T00:00:00Z`) : null;
const b64 = (s: string): string => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const hex2 = (n: number): string =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
const parseHex = (s: string): number[] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const toHsl = ([r, g, b]: number[]): [number, number, number] => {
  const [x, y, z] = [r / 255, g / 255, b / 255];
  const mx = Math.max(x, y, z);
  const mn = Math.min(x, y, z);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (!d) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === x ? ((y - z) / d + (y < z ? 6 : 0)) * 60 : mx === y ? ((z - x) / d + 2) * 60 : ((x - y) / d + 4) * 60;
  return [h, s * 100, l * 100];
};
const fromHsl = (h: number, s: number, l: number): string => {
  const hh = ((h % 360) + 360) % 360;
  const k = (n: number): number => (n + hh / 30) % 12;
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  return `#${[0, 8, 4].map((n) => hex2(255 * (l / 100 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))))).join('')}`;
};

export const TEXT_I = [
  TEXT({
    slug: 'speaking-time-calculator',
    name: 'Speaking Time Calculator',
    title: 'Speaking Time Calculator: How Long Will Your Speech Take?',
    desc: 'Work out how long a speech, talk or script takes to say aloud from its word count and your speaking pace. Free, private and instant.',
    lead: 'Paste your script and see how long it takes to deliver.',
    about:
      'People speak far more slowly than they read silently. A relaxed talk runs near 130 words a minute, a lecture or audiobook a little slower and a fast, energetic delivery can reach 180. The tool counts the words in your text and divides by the pace you choose to give the time on the clock. Add a minute or two for pauses, slides and questions.',
    steps: ['Paste your script.', 'Choose your speaking pace.', 'Read the time and trim or extend your text.'],
    faq: [
      [
        'What is a normal speaking pace?',
        'Between 120 and 160 words a minute for most talks. Slow, careful speech for a large audience is about 100, and a fast conversation can reach 180 or more.',
      ],
      [
        'How is this different from reading time?',
        'Reading time assumes silent reading at about 200 to 250 words a minute. Speaking is slower, because you must breathe, pause and shape each sentence aloud.',
      ],
      ['Should I allow extra time?', 'Yes. Add around ten percent for pauses, laughter and slides, and more if you plan to take questions during the talk.'],
      [
        'How many words fit in five minutes?',
        'About 650 at 130 words a minute. Ten minutes holds around 1,300, which is roughly three pages of double-spaced text.',
      ],
    ],
    fields: [
      f.area('t', 'Script', 'This is a short speech that should take about as long to say as it does for a person to read it aloud at a calm pace today', {
        rows: 6,
      }),
      f.select('wpm', 'Speaking pace', '130', [
        ['100', 'Slow (100 words a minute)'],
        ['130', 'Calm (130 words a minute)'],
        ['150', 'Brisk (150 words a minute)'],
        ['180', 'Fast (180 words a minute)'],
      ]),
    ],
    run: (v) => {
      const words = (v.t.match(/[\p{L}\p{N}']+/gu) ?? []).length;
      if (!words) return [msg('info', 'Paste your script.')];
      const secs = Math.round((words / num(v.wpm)) * 60);
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return [
        stats(
          ['Words', String(words)],
          ['Speaking time', m ? `${m} minute${m === 1 ? '' : 's'} ${s} second${s === 1 ? '' : 's'}` : `${s} second${s === 1 ? '' : 's'}`],
        ),
      ];
    },
    checks: [
      { includes: ['Words: 28', 'Speaking time: 13 seconds'] },
      { values: { wpm: '100' }, includes: ['Speaking time: 17 seconds'] },
      { values: { t: 'word '.repeat(260) }, includes: ['Speaking time: 2 minutes 0 seconds'] },
    ],
    related: ['reading-time', 'word-counter'],
  }),
  TEXT({
    slug: 'typing-speed-calculator',
    name: 'Typing Speed (WPM) Calculator',
    title: 'Typing Speed Calculator: Words per Minute and Accuracy',
    desc: 'Work out your typing speed in words per minute from the characters you typed, the time taken and your errors. Free, private and instant.',
    lead: 'Enter what you typed, how long it took and how many mistakes you left in.',
    about:
      'By convention, one word is five characters, including spaces. Gross words per minute is the characters typed divided by five, over the minutes taken. Net speed subtracts one word for each uncorrected error per minute, which rewards care. Accuracy is the net speed as a share of the gross. Most office jobs expect 40 to 60 net words a minute.',
    steps: ['Enter the characters typed and the seconds taken.', 'Enter the uncorrected errors.', 'Read the gross and net speed.'],
    faq: [
      [
        'Why is a word five characters?',
        'Typing tests use a standard word of five characters so that results do not depend on whether the text uses long or short words.',
      ],
      [
        'What is net speed?',
        'The gross speed minus the number of uncorrected errors per minute. A fast typist who leaves many mistakes scores lower than a steady, accurate one.',
      ],
      [
        'What is a good typing speed?',
        'The average is about 40 words a minute, professional typists reach 65 to 75 and the fastest people exceed 120. Accuracy above 95 percent matters as much as pace.',
      ],
      [
        'How can I get faster?',
        'Practise touch typing, keeping your eyes on the screen, and aim for accuracy first. Speed follows naturally once the key positions are automatic.',
      ],
    ],
    fields: [
      f.num('chars', 'Characters typed', 300, { min: 1, step: 1 }),
      f.num('secs', 'Time taken (seconds)', 60, { min: 1, step: 1 }),
      f.num('err', 'Uncorrected errors', 3, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [c, s, e] = [num(v.chars), num(v.secs), num(v.err)];
      if (!(c > 0) || !(s > 0) || !(e >= 0)) return [msg('error', 'Enter characters and seconds above zero, and errors of zero or more.')];
      const gross = c / 5 / (s / 60);
      const net = Math.max(0, gross - e / (s / 60));
      return [
        stats(
          ['Gross speed', `${Number(gross.toFixed(1))} WPM`],
          ['Net speed', `${Number(net.toFixed(1))} WPM`],
          ['Accuracy', `${((net / gross) * 100).toFixed(1)}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Gross speed: 60 WPM', 'Net speed: 57 WPM', 'Accuracy: 95.0%'] },
      { values: { chars: '600', secs: '120', err: '0' }, includes: ['Net speed: 60 WPM', 'Accuracy: 100.0%'] },
      { values: { secs: '0' }, includes: ['above zero'] },
    ],
    related: ['speaking-time-calculator', 'character-counter'],
  }),
  TEXT({
    slug: 'text-trimmer',
    name: 'Trim Text to a Length',
    title: 'Trim Text to a Length at a Word Boundary With an Ellipsis',
    desc: 'Shorten a text to a maximum number of characters without cutting a word in half, ending with an ellipsis. Free, private and instant.',
    lead: 'Cut a long text down to a set length and end it neatly with an ellipsis.',
    about:
      'Titles, meta descriptions, previews and cards all have length limits. A hard cut in the middle of a word looks careless, so the tool backs up to the end of the last whole word and adds an ellipsis, keeping the total within your limit. Text that already fits is returned unchanged. The limit counts the ellipsis character as one.',
    steps: ['Paste your text.', 'Set the maximum length.', 'Copy the shortened text.'],
    faq: [
      [
        'Does the ellipsis count towards the limit?',
        'Yes. The result, including the single ellipsis character, is never longer than the limit you set, so it always fits the space.',
      ],
      [
        'What if one word is longer than the limit?',
        'Then there is no earlier space to cut at, so the text is cut at the limit, in the middle of that word, and an ellipsis is added.',
      ],
      [
        'What about text that is short enough?',
        'It is returned exactly as it was, with no ellipsis added, and the tool tells you it was already within the limit.',
      ],
      [
        'Can I use three dots instead?',
        'The tool uses the single ellipsis character, which takes one place. You can replace it with three full stops, but that adds two characters.',
      ],
    ],
    fields: [
      f.area('t', 'Text', 'The quick brown fox jumps over the lazy dog', { rows: 4 }),
      f.num('limit', 'Maximum length', 20, { min: 2, max: 5000, step: 1 }),
    ],
    run: (v) => {
      const limit = Math.min(5000, Math.max(2, Math.floor(num(v.limit)) || 20));
      const t = v.t.trim();
      if (!t) return [msg('info', 'Paste some text.')];
      if (t.length <= limit) return [msg('info', `The text is ${t.length} characters, already within the limit.`), out(t, 'Text', 3)];
      let s = t.slice(0, limit - 1);
      if (t[limit - 1] !== ' ') {
        const k = s.lastIndexOf(' ');
        if (k > 0) s = s.slice(0, k);
      }
      const res = `${s.trimEnd()}…`;
      return [stats(['Length', String(res.length)]), out(res, 'Shortened text', 3)];
    },
    checks: [
      { includes: ['Length: 20', 'The quick brown fox…'] },
      { values: { limit: '10' }, includes: ['The quick…'] },
      { values: { limit: '100' }, includes: ['already within the limit'] },
      { values: { t: 'Supercalifragilistic', limit: '8' }, includes: ['Superca…'] },
    ],
    related: ['social-character-counter', 'word-wrap-tool'],
  }),
];

export const DEVELOPER_G = [
  DEV({
    slug: 'basic-auth-header-generator',
    name: 'Basic Auth Header Generator',
    title: 'Basic Auth Header Generator: Authorization Header From a Login',
    desc: 'Build an HTTP Basic Authorization header from a username and password. Runs in your browser; nothing is sent. Use test values only.',
    lead: 'Turn a username and password into the Authorization header for HTTP Basic authentication.',
    about:
      'HTTP Basic authentication joins the username and password with a colon and encodes the result in Base64, after the word Basic. That is only an encoding, not encryption, so anyone who sees the header can read the password and it must only travel over HTTPS. Use this for testing with sample credentials, and never paste a real password into any online tool.',
    steps: ['Enter a test username and password.', 'Read the header.', 'Copy it into your API client.'],
    faq: [
      [
        'Is Basic authentication secure?',
        'Only over HTTPS. The credentials are encoded, not encrypted, so over plain HTTP anyone on the network can read them. Prefer tokens for real systems.',
      ],
      ['Why use a colon?', 'The standard joins the user and password with a colon, so a username cannot contain a colon, though the password can.'],
      [
        'What does the example show?',
        'The sample values Aladdin and open sesame come from the standard itself, so the result can be checked against the specification.',
      ],
      [
        'Are my details stored?',
        'No. The encoding runs in your browser and nothing is sent or saved. Even so, use throwaway values, not credentials you care about.',
      ],
    ],
    fields: [f.text('u', 'Username', 'Aladdin'), f.text('p', 'Password', 'open sesame')],
    run: (v) => {
      if (v.u.includes(':')) return [msg('error', 'A username cannot contain a colon in Basic authentication.')];
      return [
        msg('info', 'Base64 is not encryption. Only send this header over HTTPS, and use test credentials here.'),
        out(`Authorization: Basic ${b64(`${v.u}:${v.p}`)}`, 'Header', 2),
      ];
    },
    checks: [{ includes: ['Authorization: Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ=='] }, { values: { u: 'a:b' }, includes: ['cannot contain a colon'] }],
    related: ['base64', 'curl-command-builder'],
  }),
  DEV({
    slug: 'data-uri-generator',
    name: 'Data URI Generator',
    title: 'Data URI Generator: Embed Text and SVG in a Link',
    desc: 'Turn text, HTML, JSON or SVG into a Base64 data URI you can paste into a link or a stylesheet. Runs in your browser, nothing is uploaded.',
    lead: 'Convert text into a data URI that carries its own content.',
    about:
      "A data URI holds a file's content inside the address itself: data, a type, a Base64 marker and the encoded bytes. It is handy for small SVG icons in a stylesheet, for tiny test files and for demos that need no separate file. Large files make the page heavier and cannot be cached on their own, so keep data URIs small.",
    steps: ['Paste your content.', 'Choose its type.', 'Copy the data URI.'],
    faq: [
      [
        'When is a data URI a good idea?',
        'For very small assets, such as a 1 kilobyte SVG icon, where saving a request is worth more than the extra size. Base64 adds about a third.',
      ],
      [
        'Why are large data URIs a problem?',
        'They bloat the page or stylesheet, cannot be cached separately and slow the first display, so keep images that need caching as normal files.',
      ],
      [
        'Which type should I choose?',
        'Use text/plain for text, text/html for markup, application/json for data and image/svg+xml for vector images. The type tells the browser how to treat the content.',
      ],
      [
        'Does it handle non-English text?',
        'Yes. The text is converted to UTF-8 bytes before encoding, so accented letters and emoji survive and a charset is added for text types.',
      ],
    ],
    fields: [
      f.area('t', 'Content', 'Hello', { rows: 5, mono: true }),
      f.select('mime', 'Type', 'text/plain', [
        ['text/plain', 'Plain text'],
        ['text/html', 'HTML'],
        ['application/json', 'JSON'],
        ['image/svg+xml', 'SVG image'],
      ]),
    ],
    run: (v) => {
      const charset = v.mime === 'image/svg+xml' ? '' : ';charset=utf-8';
      const uri = `data:${v.mime}${charset};base64,${b64(v.t)}`;
      return [stats(['Length', `${uri.length} characters`]), out(uri, 'Data URI', 5)];
    },
    checks: [
      { includes: ['data:text/plain;charset=utf-8;base64,SGVsbG8='] },
      { values: { mime: 'image/svg+xml', t: '<svg/>' }, includes: ['data:image/svg+xml;base64,PHN2Zy8+'] },
    ],
    related: ['base64', 'url-encoder'],
  }),
  DEV({
    slug: 'regex-escape',
    name: 'Regex Escape Tool',
    title: 'Regex Escape Tool: Escape Special Characters in a Pattern',
    desc: 'Escape every special character in a string so it matches literally in a regular expression. Free, private and instant.',
    lead: 'Paste text and get a version safe to use as a literal inside a regex.',
    about:
      'Regular expressions give a meaning to characters such as the dot, the star, the plus sign, brackets, the dollar sign and the backslash. To search for those characters themselves you must put a backslash in front of each. The tool does this for the full set of special characters so you can drop user text or a fixed phrase into a pattern safely.',
    steps: ['Paste the text to match literally.', 'Copy the escaped version.', 'Use it inside your pattern.'],
    faq: [
      [
        'Which characters are escaped?',
        'The dot, star, plus, question mark, caret, dollar, curly braces, round brackets, square brackets, the pipe and the backslash. These are special in nearly all regex flavours.',
      ],
      [
        'Why escape user input?',
        'Unescaped text can change the meaning of a pattern, or make it very slow. Escaping makes the text match only itself, which is both correct and safer.',
      ],
      [
        'Is the slash escaped?',
        'No. A forward slash is only special inside a regex literal written between slashes in some languages, so escape it there by hand if needed.',
      ],
      [
        'Does it work in every language?',
        'The escaped set suits JavaScript, Python, Java and PHP. A few flavours treat other characters as special, so test it in your own language.',
      ],
    ],
    fields: [f.area('t', 'Text', 'price is $5.00 (approx)', { rows: 3, mono: true })],
    run: (v) => [out(v.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'Escaped text', 3)],
    checks: [{ includes: ['price is \\$5\\.00 \\(approx\\)'] }, { values: { t: 'a|b[c]' }, includes: ['a\\|b\\[c\\]'] }],
    related: ['regex-tester', 'string-escape'],
  }),
  DEV({
    slug: 'env-to-json',
    name: 'ENV File to JSON Converter',
    title: 'ENV File to JSON Converter: .env Lines to a JSON Object',
    desc: 'Convert the lines of a .env file into a JSON object, ignoring comments and blank lines. Use sample values only. Free, private and instant.',
    lead: 'Paste KEY=value lines and get a JSON object.',
    about:
      'Each line of an environment file holds a name, an equals sign and a value. The converter reads them into a JSON object, skips blank lines and comments that start with a hash, removes a leading export keyword and strips matching quotes around values. Never paste real secrets into any online tool, and use sample values to look at the structure.',
    steps: ['Paste your sample .env lines.', 'Read the JSON.', 'Copy it into your config.'],
    faq: [
      [
        'Is it safe to paste real keys?',
        'Do not. Even though the conversion runs in your browser, secrets belong in a secrets manager. Use sample values or replace the secrets before pasting.',
      ],
      [
        'How are quotes treated?',
        'A value wrapped in matching single or double quotes has them removed, so NAME="two words" gives the value two words without the quotes.',
      ],
      [
        'Are values always strings?',
        'Yes. Environment variables are text, so 1 and true stay as the strings "1" and "true", and your program decides how to read them.',
      ],
      [
        'What about comments?',
        'Lines that begin with a hash are skipped. A hash in the middle of a value is kept, since some values, such as colours, legitimately contain one.',
      ],
    ],
    fields: [f.area('t', '.env lines (sample values only)', 'A=1\nB=two\n# comment\nC="x y"', { rows: 6, mono: true })],
    run: (v) => {
      const o: Record<string, string> = {};
      for (const raw of v.t.split(/\r?\n/)) {
        const l = raw.trim().replace(/^export\s+/, '');
        if (!l || l.startsWith('#')) continue;
        const i = l.indexOf('=');
        if (i < 1) return [msg('error', `The line "${l}" has no KEY=value form.`)];
        let val = l.slice(i + 1).trim();
        if (/^(["']).*\1$/.test(val) && val.length >= 2) val = val.slice(1, -1);
        o[l.slice(0, i).trim()] = val;
      }
      return [stats(['Variables', String(Object.keys(o).length)]), out(JSON.stringify(o, null, 2), 'JSON', 6)];
    },
    checks: [{ includes: ['Variables: 3', '"A": "1"', '"B": "two"', '"C": "x y"'] }, { values: { t: 'oops' }, includes: ['no KEY=value form'] }],
    related: ['json-formatter', 'json-to-yaml'],
  }),
  DEV({
    slug: 'query-string-builder',
    name: 'Query String Builder',
    title: 'Query String Builder: Build a URL With Encoded Parameters',
    desc: 'Build a URL with a correctly encoded query string from key and value lines. Free, private and instant, nothing is uploaded.',
    lead: 'List the parameters and get a finished address with a safe query string.',
    about:
      'Each line holds a key, an equals sign and a value. The tool percent-encodes both sides, so spaces, ampersands, accents and symbols cannot break the address, and joins the pairs with ampersands after a question mark. You can start from a base address. Parameters with an empty key are skipped, and a repeated key is kept so list-style parameters work.',
    steps: ['Enter the base address.', 'Write one key=value per line.', 'Copy the finished address.'],
    faq: [
      [
        'Why encode values?',
        'Characters such as spaces, ampersands and equals signs have meaning in a query string, so they are replaced with percent codes to be read as plain data.',
      ],
      [
        'Is a space %20 or a plus?',
        'Both are seen. This tool writes %20, which works everywhere, while a plus sign for a space is only valid in form-style query strings.',
      ],
      ['Can I repeat a key?', 'Yes. A key listed twice appears twice, as in tag=a&tag=b, which many servers read as a list of values.'],
      [
        'What if the base already has a query?',
        'Then the new parameters are added with an ampersand, so an address that already contains a question mark is extended and not broken.',
      ],
    ],
    fields: [
      f.text('base', 'Base address', 'https://example.com/search'),
      f.area('t', 'Parameters (key=value per line)', 'q=hello world\npage=2', { rows: 4, mono: true }),
    ],
    run: (v) => {
      const pairs = v.t
        .split(/\r?\n/)
        .filter((l) => l.trim())
        .map((l) => {
          const i = l.indexOf('=');
          return i < 0 ? [l.trim(), ''] : [l.slice(0, i).trim(), l.slice(i + 1)];
        })
        .filter(([k]) => k);
      const qs = pairs.map(([k, val]) => `${encodeURIComponent(k)}=${encodeURIComponent(val)}`).join('&');
      const base = v.base.trim();
      return [out(!qs ? base : `${base}${base.includes('?') ? '&' : '?'}${qs}`, 'Address', 3)];
    },
    checks: [
      { includes: ['https://example.com/search?q=hello%20world&page=2'] },
      { values: { base: 'https://x.com/?a=1', t: 'b=2' }, includes: ['https://x.com/?a=1&b=2'] },
      { values: { t: 'name=café & co' }, includes: ['name=caf%C3%A9%20%26%20co'] },
    ],
    related: ['query-string-parser', 'url-encoder'],
  }),
  DEV({
    slug: 'http-methods-guide',
    name: 'HTTP Methods Reference',
    title: 'HTTP Methods Reference: Safe and Idempotent Methods',
    desc: 'A searchable table of HTTP methods with whether each is safe and idempotent and what it is normally used for. Free and instant.',
    lead: 'Look up what GET, POST, PUT, PATCH, DELETE and the others mean.',
    about:
      'HTTP methods tell a server what to do with a resource. A safe method only reads and changes nothing, and an idempotent method has the same effect whether you send it once or many times, which matters when a request is retried after a network failure. The table lists the common methods with those two properties and their usual purpose.',
    steps: ['Type a method or word to filter, or leave the box empty.', 'Read the row.', 'Pick the method that fits your request.'],
    faq: [
      [
        'What does safe mean?',
        'A safe method does not change anything on the server, so caches and crawlers can call it freely. GET, HEAD and OPTIONS are safe.',
      ],
      [
        'What does idempotent mean?',
        'Sending the request many times has the same effect as sending it once. PUT and DELETE are idempotent, while POST usually is not, so a retry could create a duplicate.',
      ],
      [
        'When should I use PUT or PATCH?',
        'Use PUT to replace a whole resource and PATCH to change only some fields. PATCH is not guaranteed to be idempotent, since it depends on the change.',
      ],
      [
        'Can a GET request have a body?',
        'The standard allows it but gives it no meaning, and many servers and proxies ignore or reject it. Put search data in the query string.',
      ],
    ],
    fields: [f.text('q', 'Filter', '', { hint: 'For example PUT or replace' })],
    run: (v) => {
      const rows = [
        ['GET', 'Yes', 'Yes', 'Read a resource'],
        ['HEAD', 'Yes', 'Yes', 'Read the headers only'],
        ['POST', 'No', 'No', 'Create a resource or run an action'],
        ['PUT', 'No', 'Yes', 'Replace a resource'],
        ['PATCH', 'No', 'No', 'Change part of a resource'],
        ['DELETE', 'No', 'Yes', 'Remove a resource'],
        ['OPTIONS', 'Yes', 'Yes', 'Ask which methods are allowed'],
      ];
      const q = v.q.trim().toLowerCase();
      const hit = rows.filter((r) => !q || r.join(' ').toLowerCase().includes(q));
      return hit.length ? [{ kind: 'table', head: ['Method', 'Safe', 'Idempotent', 'Typical use'], rows: hit }] : [msg('info', 'No method matches that.')];
    },
    checks: [
      { includes: ['PUT\tNo\tYes\tReplace a resource', 'GET\tYes\tYes\tRead a resource', 'POST\tNo\tNo'] },
      { values: { q: 'remove' }, includes: ['DELETE\tNo\tYes'] },
      { values: { q: 'zzz' }, includes: ['No method matches'] },
    ],
    related: ['http-status-codes', 'curl-command-builder'],
  }),
];

export const DATA_F = [
  DATA({
    slug: 'table-transpose',
    name: 'Table Transpose Tool',
    title: 'Table Transpose Tool: Swap Rows and Columns',
    desc: 'Swap the rows and columns of a table of delimited text, such as CSV or tab data, to turn a row into a column. Free, private and instant.',
    lead: 'Paste a table and flip it so rows become columns.',
    about:
      'Transposing a table turns its first row into its first column, its second row into its second column and so on. It is useful when a spreadsheet export lists items across instead of down, or when a chart wants its series in columns. Rows of unequal length are padded with empty cells so the result stays rectangular. Cells are split on the separator, with no quote handling.',
    steps: ['Paste your table.', 'Choose the separator.', 'Copy the transposed table.'],
    faq: [
      [
        'What does transpose mean?',
        'The cell at row i and column j moves to row j and column i. A table with three rows and two columns becomes one with two rows and three columns.',
      ],
      [
        'What if the rows have different lengths?',
        'Shorter rows are padded with empty cells at the end, so every column of the result has the same number of values.',
      ],
      [
        'Does it handle quoted cells?',
        'No. It splits every row at each separator, so a quoted cell that contains a comma will be cut. Use a spreadsheet for such data.',
      ],
      [
        'Can I paste straight from a spreadsheet?',
        'Yes. Copied spreadsheet cells use tabs, so pick the tab separator and paste them in, and the result comes out the same way.',
      ],
    ],
    fields: [
      f.area('t', 'Table', 'a,b\nc,d\ne,f', { rows: 5, mono: true }),
      f.select('sep', 'Separator', ',', [
        [',', 'Comma'],
        [';', 'Semicolon'],
        ['\t', 'Tab'],
        ['|', 'Pipe'],
      ]),
    ],
    run: (v) => {
      const rows = v.t
        .split(/\r?\n/)
        .filter((l) => l.trim() !== '')
        .map((l) => l.split(v.sep));
      if (!rows.length) return [msg('info', 'Paste a table.')];
      const w = Math.max(...rows.map((r) => r.length));
      return [
        stats(['Result size', `${w} rows by ${rows.length} columns`]),
        out(Array.from({ length: w }, (_x, j) => rows.map((r) => r[j] ?? '').join(v.sep)).join('\n'), 'Transposed table'),
      ];
    },
    checks: [{ includes: ['Result size: 2 rows by 3 columns', 'a,c,e\nb,d,f'] }, { values: { t: 'a,b,c\nd' }, includes: ['a,d\nb,\nc,'] }],
    related: ['csv-viewer', 'column-extractor'],
  }),
  DATA({
    slug: 'line-frequency-counter',
    name: 'Line Frequency Counter',
    title: 'Line Frequency Counter: Count How Often Each Line Appears',
    desc: 'Count how many times each distinct line appears in a list, sorted from most to least common. Free, private and instant.',
    lead: 'Paste a list and see each different line with its count.',
    about:
      'Each distinct line is counted and listed, most frequent first, with ties kept in the order they first appeared. It does the job of the Unix sort and uniq commands in one step and is handy for tallying survey answers, log entries, tags and names. You can ignore capital letters and spaces around lines so that small differences do not split a group.',
    steps: ['Paste your lines.', 'Choose the matching options.', 'Read the table of counts.'],
    faq: [
      [
        'How is a tie ordered?',
        'Lines with the same count stay in the order of their first appearance in your list, so the result is stable and easy to check.',
      ],
      [
        'Can it ignore capital letters?',
        'Yes, by default. Apple and apple are then one line, shown in the form it first appeared. Untick the option to count them apart.',
      ],
      ['Are blank lines counted?', 'No. Empty lines are skipped, so gaps in the list do not appear as an entry with a count.'],
      [
        'How is this different from removing duplicates?',
        'Removing duplicates keeps one copy of each line and throws away the count. This tool keeps the count, so you see how often each line occurred.',
      ],
    ],
    fields: [
      f.area('t', 'Lines', 'apple\nbanana\napple\ncherry\napple\nbanana', { rows: 7 }),
      f.check('ci', 'Ignore capital letters', true),
      f.check('trim', 'Ignore spaces around lines', true),
    ],
    run: (v) => {
      const m = new Map<string, { text: string; n: number }>();
      for (const raw of v.t.split(/\r?\n/)) {
        const l = isOn(v.trim) ? raw.trim() : raw;
        if (!l.trim()) continue;
        const k = isOn(v.ci) ? l.toLowerCase() : l;
        const e = m.get(k);
        if (e) e.n++;
        else m.set(k, { text: l, n: 1 });
      }
      if (!m.size) return [msg('info', 'Paste some lines.')];
      const rows = [...m.values()].sort((a, b) => b.n - a.n).map((e) => [e.text, String(e.n)]);
      return [stats(['Distinct lines', String(rows.length)]), { kind: 'table', head: ['Line', 'Count'], rows }];
    },
    checks: [
      { includes: ['Distinct lines: 3', 'apple\t3', 'banana\t2', 'cherry\t1'] },
      { values: { t: 'A\na' }, includes: ['A\t2'] },
      { values: { t: 'A\na', ci: 'false' }, includes: ['Distinct lines: 2'] },
    ],
    related: ['remove-duplicate-lines', 'word-frequency-counter'],
  }),
  DATA({
    slug: 'percentile-calculator',
    name: 'Percentile Calculator',
    title: 'Percentile Calculator: Value at Any Percentile of a List',
    desc: 'Find the value at a chosen percentile of a list of numbers, with the quartiles, using the inclusive linear method. Free, private and instant.',
    lead: 'Paste your numbers and choose a percentile to find the matching value.',
    about:
      'A percentile marks the value below which a given share of the data falls. The tool sorts the numbers and finds the rank of the percentile, using linear interpolation between neighbouring values, the same inclusive method as the PERCENTILE.INC function in spreadsheets. The first, second and third quartiles are the 25th, 50th and 75th percentiles and are shown too.',
    steps: ['Paste your numbers.', 'Enter the percentile from 0 to 100.', 'Read the value and the quartiles.'],
    faq: [
      ['What is the 50th percentile?', 'The median, the middle value of the sorted list. Half the numbers are below it and half are above.'],
      [
        'How is a value between two numbers found?',
        'The rank is the percentile times one less than the count. If it falls between two positions, the result is interpolated in a straight line between them.',
      ],
      [
        'Why do tools give slightly different answers?',
        'Several methods exist for percentiles. This one matches the inclusive method of Excel and Google Sheets, but exclusive methods give different results for small lists.',
      ],
      [
        'Is a percentile the same as a percentage?',
        'No. A percentage is a share of a total, while a percentile is a position in ranked data, such as scoring in the top ten percent of a test.',
      ],
    ],
    fields: [f.area('nums', 'Numbers', '15, 20, 35, 40, 50', { rows: 3 }), f.num('p', 'Percentile (0 to 100)', 40, { min: 0, max: 100, step: 1 })],
    run: (v) => {
      const toks = v.nums.split(/[\s,;]+/).filter(Boolean);
      const n = toks.map(Number);
      if (!n.length) return [msg('info', 'Paste some numbers.')];
      if (n.some((x) => !Number.isFinite(x))) return [msg('error', `"${toks[n.findIndex((x) => !Number.isFinite(x))]}" is not a number.`)];
      const p = num(v.p);
      if (!(p >= 0 && p <= 100)) return [msg('error', 'The percentile must be from 0 to 100.')];
      const s = [...n].sort((a, b) => a - b);
      const at = (q: number): number => {
        const r = (q / 100) * (s.length - 1);
        const lo = Math.floor(r);
        return s[lo] + (r - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]);
      };
      const r4 = (x: number): string => String(Number(x.toFixed(4)));
      return [stats(['Percentile value', r4(at(p))], ['Q1 (25th)', r4(at(25))], ['Median (50th)', r4(at(50))], ['Q3 (75th)', r4(at(75))])];
    },
    checks: [
      { includes: ['Percentile value: 29', 'Q1 (25th): 20', 'Median (50th): 35', 'Q3 (75th): 40'] },
      { values: { p: '100' }, includes: ['Percentile value: 50'] },
      { values: { p: '101' }, includes: ['0 to 100'] },
    ],
    related: ['number-list-statistics', 'moving-average-calculator'],
  }),
  DATA({
    slug: 'moving-average-calculator',
    name: 'Moving Average Calculator',
    title: 'Moving Average Calculator: Smooth a List of Numbers',
    desc: 'Compute the simple moving average of a list of numbers over a window you choose, to smooth out short-term noise. Free, private and instant.',
    lead: 'Paste a series and choose a window to see its moving averages.',
    about:
      'A simple moving average replaces each point with the mean of the last few values, which smooths out short bursts and shows the trend. With a window of three, the first average uses the first three numbers, the next uses numbers two to four and so on, so the result is shorter than the input by one less than the window. It is used in finance, sales reports and sensor data.',
    steps: ['Paste your numbers in order.', 'Set the window size.', 'Copy the averages.'],
    faq: [
      [
        'Why is the result shorter?',
        'The first average needs a full window of values. With a window of three, the first two points have no average, so the output has two fewer values.',
      ],
      [
        'How do I pick the window?',
        'A small window follows the data closely and a large one smooths more but reacts slowly. Seven suits daily data with a weekly rhythm, and twelve suits monthly data.',
      ],
      [
        'What is the difference from an exponential average?',
        'A simple average weights every value in the window equally. An exponential one gives recent values more weight, so it responds faster to change.',
      ],
      [
        'Does the order matter?',
        'Yes. The numbers must be in time order, oldest first, because each average uses neighbours in the sequence, not the sorted values.',
      ],
    ],
    fields: [f.area('nums', 'Numbers (in order)', '1 2 3 4 5', { rows: 3 }), f.num('w', 'Window size', 3, { min: 2, max: 100, step: 1 })],
    run: (v) => {
      const toks = v.nums.split(/[\s,;]+/).filter(Boolean);
      const n = toks.map(Number);
      const w = Math.floor(num(v.w));
      if (n.some((x) => !Number.isFinite(x))) return [msg('error', 'Every item must be a number.')];
      if (!(w >= 2) || w > n.length) return [msg('error', `The window must be from 2 to the number of values (${n.length}).`)];
      const avg = Array.from({ length: n.length - w + 1 }, (_x, i) => String(Number((n.slice(i, i + w).reduce((a, b) => a + b, 0) / w).toFixed(4))));
      return [stats(['Averages', String(avg.length)]), out(avg.join(', '), 'Moving averages', 3)];
    },
    checks: [
      { includes: ['Averages: 3', '2, 3, 4'] },
      { values: { w: '2' }, includes: ['1.5, 2.5, 3.5, 4.5'] },
      { values: { w: '9' }, includes: ['from 2 to the number of values (5)'] },
    ],
    related: ['percentile-calculator', 'number-list-statistics'],
  }),
];

export const SECURITY_F = [
  SECURITY({
    slug: 'bacon-cipher',
    name: 'Bacon Cipher',
    title: 'Bacon Cipher: Encode Letters as Groups of A and B',
    desc: 'Encode text with the Bacon cipher, where each letter becomes five letters of A and B, and decode it again. Free, private and instant.',
    lead: 'Turn each letter into a five-symbol code of A and B, or decode such a message.',
    about:
      'Francis Bacon described this cipher in 1605. Each letter of the alphabet gets a five-digit binary number, from A as 00000, with zero written as A and one written as B, so the letter H becomes AABBB. The messages were hidden by printing the two symbols in two slightly different typefaces. This tool uses the common 26-letter version and ignores spaces and punctuation.',
    steps: ['Choose encode or decode.', 'Paste your text or the A and B groups.', 'Copy the result.'],
    faq: [
      [
        'How does the code work?',
        'The position of the letter in the alphabet, starting at zero, is written in binary over five digits, then 0 becomes A and 1 becomes B.',
      ],
      [
        'What is the 24-letter version?',
        'The original merged I with J and U with V. This tool uses the modern 26-letter version, where every letter has its own code.',
      ],
      ['How can the code be hidden?', "Bacon's idea was to carry the A and B pattern in the typeface of an innocent text, one style for A and another for B."],
      ['Is it secure?', 'No. It is an encoding of letters, not a secret. Anyone who knows the scheme can read it, so use it for puzzles and games.'],
    ],
    fields: [
      f.select('mode', 'Action', 'enc', [
        ['enc', 'Encode'],
        ['dec', 'Decode'],
      ]),
      f.area('t', 'Text', 'HELLO', { rows: 3, mono: true }),
    ],
    run: (v) => {
      if (v.mode === 'dec') {
        const s = v.t.toUpperCase().replace(/[^AB]/g, '');
        if (!s || s.length % 5) return [msg('error', 'Use groups of five letters, each an A or a B.')];
        return [out((s.match(/.{5}/g) ?? []).map((g) => String.fromCharCode(65 + parseInt(g.replace(/A/g, '0').replace(/B/g, '1'), 2))).join(''), 'Text', 3)];
      }
      const res = [...v.t.toUpperCase()]
        .filter((c) => c >= 'A' && c <= 'Z')
        .map((c) => (c.charCodeAt(0) - 65).toString(2).padStart(5, '0').replace(/0/g, 'A').replace(/1/g, 'B'));
      return res.length ? [out(res.join(' '), 'Bacon code', 3)] : [msg('info', 'Type some letters.')];
    },
    checks: [
      { includes: ['AABBB AABAA ABABB ABABB ABBBA'] },
      { values: { mode: 'dec', t: 'AABBB AABAA ABABB ABABB ABBBA' }, includes: ['HELLO'] },
      { values: { mode: 'dec', t: 'AAB' }, includes: ['groups of five'] },
    ],
    related: ['a1z26-cipher', 'morse-code-translator'],
  }),
  SECURITY({
    slug: 'polybius-square',
    name: 'Polybius Square Cipher',
    title: 'Polybius Square Cipher: Letters to Row and Column Numbers',
    desc: 'Encode text with the Polybius square, turning each letter into a row and column number, and decode it again. Free, private and instant.',
    lead: 'Write each letter as two digits, its row and its column in a five by five square.',
    about:
      'The Polybius square arranges the alphabet in a grid of five rows and five columns, with I and J sharing a cell. Each letter is replaced by its row number followed by its column number, so H, in row two and column three, becomes 23. It was devised in ancient Greece for signalling with torches, and is still a staple of puzzles and escape rooms.',
    steps: ['Choose encode or decode.', 'Paste your text or the number pairs.', 'Copy the result.'],
    faq: [
      [
        'Why do I and J share a cell?',
        'A five by five grid has 25 cells, one short of the 26 letters. Merging I and J is the usual fix, so decoding gives I and the reader works out which was meant.',
      ],
      [
        'How was it used originally?',
        'To send letters by torch: the number of torches raised on the left gave the row and the number on the right gave the column.',
      ],
      [
        'Is the square always the same?',
        'The basic square runs through the alphabet in order, as here. Keyword versions mix the order to make a slightly harder puzzle.',
      ],
      ['Is it a secure cipher?', 'No. It is a fixed substitution, so letter frequencies still show through. It is a historical curiosity and a good puzzle.'],
    ],
    fields: [
      f.select('mode', 'Action', 'enc', [
        ['enc', 'Encode'],
        ['dec', 'Decode'],
      ]),
      f.area('t', 'Text', 'HELLO', { rows: 3, mono: true }),
    ],
    run: (v) => {
      const g = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
      if (v.mode === 'dec') {
        const d = v.t.replace(/\s+/g, '');
        if (!/^[1-5]+$/.test(d) || d.length % 2) return [msg('error', 'Use pairs of digits from 1 to 5, such as 23 15.')];
        return [out((d.match(/../g) ?? []).map((p) => g[(Number(p[0]) - 1) * 5 + Number(p[1]) - 1]).join(''), 'Text', 3)];
      }
      const res = [...v.t.toUpperCase().replace(/J/g, 'I')]
        .filter((c) => g.includes(c))
        .map((c) => `${Math.floor(g.indexOf(c) / 5) + 1}${(g.indexOf(c) % 5) + 1}`);
      return res.length ? [out(res.join(' '), 'Numbers', 3)] : [msg('info', 'Type some letters.')];
    },
    checks: [
      { includes: ['23 15 31 31 34'] },
      { values: { mode: 'dec', t: '23 15 31 31 34' }, includes: ['HELLO'] },
      { values: { mode: 'dec', t: '66' }, includes: ['1 to 5'] },
    ],
    related: ['a1z26-cipher', 'bacon-cipher'],
  }),
];

export const TIME_F = [
  TIME({
    slug: 'date-range-list',
    name: 'Date Range Lister',
    title: 'Date Range Lister: Every Date Between Two Dates',
    desc: 'List every date from a start date to an end date with the weekday of each, optionally leaving out weekends. Free, private and instant.',
    lead: 'Pick two dates and get a list of every day between them.',
    about:
      'The tool lists each calendar date from the start to the end, both included, together with its weekday. Tick the option to leave out Saturdays and Sundays and you get a list of working days, which is handy for planning, rotas, timesheets and test data. The list is limited to 366 dates, a full year, so a mistyped year cannot flood the page.',
    steps: ['Pick the start and end dates.', 'Choose whether to skip weekends.', 'Copy the list.'],
    faq: [
      [
        'Are both end dates included?',
        'Yes. The list starts on the start date and finishes on the end date, so five days from the first to the fifth gives five rows.',
      ],
      [
        'Does it know about holidays?',
        'No. Skipping weekends removes Saturdays and Sundays only. Public holidays differ by country, so remove those from the list by hand.',
      ],
      [
        'How many dates can it list?',
        'Up to 366 in one go. For a longer span, run it in sections or use the date difference tool for the number of days alone.',
      ],
      [
        'What format are the dates in?',
        'The international year-month-day form, such as 2026-12-01, which sorts correctly and is read the same in every country.',
      ],
    ],
    fields: [dateField('from', 'Start date', '2026-12-01'), dateField('to', 'End date', '2026-12-05'), f.check('weekdays', 'Leave out weekends')],
    run: (v) => {
      const [a, b] = [parseDate(v.from), parseDate(v.to)];
      if (a === null || b === null) return [msg('error', 'Pick both dates.')];
      if (b < a) return [msg('error', 'The end date must not be before the start date.')];
      if ((b - a) / 86400000 > 365) return [msg('error', 'The range is longer than 366 days. Choose a shorter range.')];
      const rows: string[][] = [];
      for (let t = a; t <= b; t += 86400000) {
        const d = new Date(t).getUTCDay();
        if (isOn(v.weekdays) && (d === 0 || d === 6)) continue;
        rows.push([iso(t), DAYS[d]]);
      }
      return [stats(['Dates', String(rows.length)]), { kind: 'table', head: ['Date', 'Weekday'], rows }];
    },
    checks: [
      { includes: ['Dates: 5', '2026-12-01\tTuesday', '2026-12-05\tSaturday'] },
      { values: { weekdays: 'true' }, includes: ['Dates: 4'] },
      { values: { to: '2026-11-01' }, includes: ['must not be before'] },
      { values: { to: '2028-01-01' }, includes: ['longer than 366'] },
    ],
    related: ['date-difference', 'working-days'],
  }),
  TIME({
    slug: 'calendar-month-generator',
    name: 'Text Calendar Generator',
    title: 'Text Calendar Generator: A Month as Plain Text',
    desc: 'Print any month as a plain text calendar with weeks starting on Monday, ready to paste into notes, emails and code comments. Free and private.',
    lead: 'Enter a month and get a neat text calendar.',
    about:
      'Enter a year and month and the tool prints a calendar grid in plain text, with the weeks starting on Monday and each day in a two-character column. It is useful for pasting into emails, notes, plain text documents and code comments where an image or a table is not possible. The layout lines up in any fixed-width font.',
    steps: ['Enter the year and month as YYYY-MM.', 'Read the calendar.', 'Copy it into your document.'],
    faq: [
      [
        'Why does the week start on Monday?',
        'It follows the international standard ISO 8601 used across most of the world. In the United States weeks usually start on Sunday, which this tool does not show.',
      ],
      [
        'How do I view it correctly?',
        'Use a fixed-width font such as Courier or a code block. In a proportional font the columns do not line up, though the numbers stay correct.',
      ],
      [
        'Does it handle leap years?',
        'Yes. February has 29 days in a leap year, and the tool works out the weekday of the first of the month for any year from 1 to 9999.',
      ],
      ['Can I print several months?', 'Run it once for each month and paste the results one under the other, since each calendar is a separate block of text.'],
    ],
    fields: [f.text('m', 'Month (YYYY-MM)', '2026-12')],
    run: (v) => {
      const m = /^(\d{4})-(\d{2})$/.exec(v.m.trim());
      if (!m || Number(m[2]) < 1 || Number(m[2]) > 12 || Number(m[1]) < 1) return [msg('error', 'Write the month as YYYY-MM, for example 2026-12.')];
      const [y, mo] = [Number(m[1]), Number(m[2])];
      const first = new Date(Date.UTC(y, mo - 1, 1));
      first.setUTCFullYear(y);
      const lead = (first.getUTCDay() + 6) % 7;
      const days = new Date(Date.UTC(2000, mo, 0)).getUTCDate() + (mo === 2 && ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 1 : 0) - (mo === 2 ? 1 : 0);
      const cells = [...Array(lead).fill('  '), ...Array.from({ length: days }, (_x, i) => String(i + 1).padStart(2, ' '))];
      const weeks: string[] = [];
      for (let i = 0; i < cells.length; i += 7)
        weeks.push(
          cells
            .slice(i, i + 7)
            .join(' ')
            .trimEnd(),
        );
      return [out([`${MONTHS[mo - 1]} ${y}`, 'Mo Tu We Th Fr Sa Su', ...weeks].join('\n'), 'Calendar', weeks.length + 3)];
    },
    checks: [
      { includes: ['December 2026', 'Mo Tu We Th Fr Sa Su', '    1  2  3  4  5  6', ' 7  8  9 10 11 12 13', '28 29 30 31'] },
      { values: { m: '2024-02' }, includes: ['26 27 28 29'] },
      { values: { m: '2026-13' }, includes: ['YYYY-MM'] },
    ],
    related: ['week-number-calculator', 'leap-year-checker'],
  }),
];

export const DESIGN_F = [
  DESIGN({
    slug: 'color-mixer',
    name: 'Color Mixer',
    title: 'Color Mixer: Blend Two Hex Colours by Percentage',
    desc: 'Mix two hex colours in any proportion and get the blended hex and RGB values, with a swatch. Free, private and instant.',
    lead: 'Choose two colours and a mix percentage to find the colour in between.',
    about:
      'The mix is worked out channel by channel: red, green and blue of the result are the weighted average of those of the two colours. At zero percent you get the first colour, at one hundred the second and at fifty an even blend. This is a screen mix of light, which is different from mixing paints, where blue and yellow give green.',
    steps: ['Enter both hex colours.', 'Set how much of the second to mix in.', 'Copy the result.'],
    faq: [
      [
        'Why is red and blue purple here?',
        'Screens add light, so equal red and blue gives a mid purple (#800080). Paint mixing subtracts light, which is why paint results differ.',
      ],
      [
        'How is the percentage used?',
        'It is the share of the second colour. Thirty percent means 70 percent of the first colour and 30 percent of the second in every channel.',
      ],
      [
        'Is the mix perceptually even?',
        'Not exactly. The mix is done on the raw channel values, so the mid-point may look a little darker than expected. Tools that mix in other spaces differ.',
      ],
      ['Can I use short hex codes?', 'Yes. A three-digit code such as #f80 is expanded to #ff8800 before mixing, and the leading hash is optional.'],
    ],
    fields: [f.color('a', 'First colour', '#ff0000'), f.color('b', 'Second colour', '#0000ff'), f.range('p', 'Amount of the second colour (%)', 50, 0, 100)],
    run: (v) => {
      const [a, b] = [parseHex(v.a), parseHex(v.b)];
      if (!a || !b) return [msg('error', 'Enter both colours as hex codes, such as #ff0000.')];
      const p = Math.min(100, Math.max(0, num(v.p) || 0)) / 100;
      const c = a.map((x, i) => Math.round(x * (1 - p) + b[i] * p));
      const hex = `#${c.map(hex2).join('')}`;
      return [
        { kind: 'swatch', color: hex, label: hex },
        {
          kind: 'table',
          head: ['Format', 'Value'],
          rows: [
            ['Hex', hex],
            ['RGB', `rgb(${c.join(', ')})`],
          ],
        },
      ];
    },
    checks: [
      { includes: ['Hex\t#800080', 'RGB\trgb(128, 0, 128)'] },
      { values: { p: '0' }, includes: ['Hex\t#ff0000'] },
      { values: { a: 'zz' }, includes: ['hex codes'] },
    ],
    related: ['color-converter', 'color-shades-generator'],
  }),
  DESIGN({
    slug: 'complementary-colors',
    name: 'Complementary Color Finder',
    title: 'Complementary Color Finder: Harmonies From Any Colour',
    desc: 'Find the complementary, triadic, analogous and split-complementary colours of a hex colour, with swatches. Free, private and instant.',
    lead: 'Enter a colour and get the colours that go with it on the colour wheel.',
    about:
      'Colours that sit at set angles around the colour wheel tend to look balanced together. The complement is directly opposite, 180 degrees away, and gives strong contrast. A triad uses three colours 120 degrees apart, analogous colours sit 30 degrees to either side for a calm look, and a split complement uses the two colours on either side of the complement.',
    steps: ['Enter a hex colour.', 'Read the harmonies.', 'Copy the codes you want to use.'],
    faq: [
      [
        'What is a complementary colour?',
        'The colour opposite on the wheel, found by adding 180 degrees to the hue. Orange and blue are complements, and together they make each other look brighter.',
      ],
      [
        'Which harmony should I use?',
        'Complementary pairs are bold, analogous colours are calm, and triads are lively but balanced. Use one dominant colour with the others in smaller amounts.',
      ],
      [
        'Will these pass contrast checks?',
        'Not automatically. Harmony says nothing about readability, so check any text and background pair with the contrast checker before using them.',
      ],
      [
        'Is the wheel red, yellow and blue?',
        'Painters use a wheel of red, yellow and blue. Screens use hue angles from the red, green and blue model, so the pairs here match screen colours.',
      ],
    ],
    fields: [f.color('hex', 'Base colour', '#3366cc')],
    run: (v) => {
      const rgb = parseHex(v.hex);
      if (!rgb) return [msg('error', 'Enter a hex colour such as #3366cc.')];
      const [h, s, l] = toHsl(rgb);
      const at = (d: number): string => fromHsl(h + d, s, l);
      const base = `#${rgb.map(hex2).join('')}`;
      const comp = at(180);
      return [
        { kind: 'swatch', color: base, label: `Base ${base}` },
        { kind: 'swatch', color: comp, label: `Complement ${comp}` },
        {
          kind: 'table',
          head: ['Harmony', 'Colours'],
          rows: [
            ['Base', base],
            ['Complementary', comp],
            ['Triadic', `${at(120)}, ${at(240)}`],
            ['Analogous', `${at(-30)}, ${at(30)}`],
            ['Split complementary', `${at(150)}, ${at(210)}`],
          ],
        },
      ];
    },
    checks: [
      { includes: ['Base\t#3366cc', 'Complementary\t#cc9933'] },
      { values: { hex: '#ff0000' }, includes: ['Complementary\t#00ffff'] },
      { values: { hex: 'x' }, includes: ['Enter a hex colour'] },
    ],
    related: ['color-palette-generator', 'color-mixer'],
  }),
];

export const BUSINESS_E = [
  BUSINESS({
    slug: 'payment-due-date-calculator',
    name: 'Invoice Due Date Calculator',
    title: 'Invoice Due Date Calculator: Net 30 and Other Payment Terms',
    desc: 'Work out the due date of an invoice from its date and payment terms such as net 30, with an option to move weekend dates to Monday.',
    lead: 'Enter the invoice date and the number of days allowed to see when payment is due.',
    about:
      'Payment terms such as net 30 mean the invoice is due 30 days after its date. The tool adds the days to the invoice date and shows the due date and weekday. Tick the option to push a due date that falls on a weekend to the following Monday, as many businesses do. Check your contract, since terms can start from receipt or from the end of the month.',
    steps: ['Enter the invoice date.', 'Enter the number of days in your terms.', 'Read the due date.'],
    faq: [
      [
        'What does net 30 mean?',
        'Payment in full is due within 30 days of the invoice date. Net 15, net 45 and net 60 work the same way with their own number of days.',
      ],
      [
        'Does the count include the invoice date?',
        'No. Day one is the day after the invoice date, so an invoice dated on the 6th with net 30 terms is due on the 6th of the next month, less any month length difference.',
      ],
      [
        'What if the due date is a weekend?',
        'Practice varies. Some contracts allow payment on the next working day, which the option applies by moving Saturday and Sunday dates to Monday.',
      ],
      [
        'Are there laws on payment terms?',
        'In some places, yes. The EU and the UK set rules and late payment interest for business invoices, so check the law where you trade.',
      ],
    ],
    fields: [
      dateField('d', 'Invoice date', '2026-12-06'),
      f.num('days', 'Days allowed', 30, { min: 0, max: 365, step: 1 }),
      f.check('push', 'Move a weekend due date to Monday'),
    ],
    run: (v) => {
      const a = parseDate(v.d);
      const days = Math.floor(num(v.days));
      if (a === null) return [msg('error', 'Pick the invoice date.')];
      if (!(days >= 0 && days <= 365)) return [msg('error', 'Enter days from 0 to 365.')];
      let t = a + days * 86400000;
      if (isOn(v.push)) {
        const wd = new Date(t).getUTCDay();
        if (wd === 6) t += 2 * 86400000;
        else if (wd === 0) t += 86400000;
      }
      return [stats(['Due date', iso(t)], ['Weekday', DAYS[new Date(t).getUTCDay()]], ['Days from the invoice date', String(Math.round((t - a) / 86400000))])];
    },
    checks: [
      { includes: ['Due date: 2027-01-05', 'Weekday: Tuesday'] },
      { values: { days: '20' }, includes: ['Due date: 2026-12-26', 'Weekday: Saturday'] },
      { values: { days: '20', push: 'true' }, includes: ['Due date: 2026-12-28', 'Weekday: Monday'] },
    ],
    related: ['invoice-number-generator', 'date-add'],
  }),
  BUSINESS({
    slug: 'unit-price-comparison',
    name: 'Unit Price Comparison Tool',
    title: 'Unit Price Comparison: Which Pack Is Better Value?',
    desc: 'Compare two products by price per unit and see which is better value, for different pack sizes. Free, private and instant.',
    lead: 'Enter the price and size of two packs and find the cheaper one per unit.',
    about:
      'Bigger packs are not always cheaper per unit, and the labels use different sizes, so the tool divides each price by its quantity and shows the cost per single unit and per 100 units. The cheaper per unit is named as the better value. Check that both sizes use the same unit, such as grams for both, before you compare.',
    steps: ['Enter the price and quantity of pack A.', 'Enter the price and quantity of pack B.', 'Read which is better value.'],
    faq: [
      [
        'Why compare per unit?',
        'Pack sizes differ and promotions hide the real price. The cost per gram, litre or item puts different packs on the same footing so you can judge them fairly.',
      ],
      [
        'What unit should I use?',
        'Any, as long as both packs use the same one. Convert ounces and grams to the same unit first, or the result is meaningless.',
      ],
      [
        'Is the cheaper pack always the best choice?',
        'Not if you cannot use it all before it spoils, or if quality differs. A cheaper unit price saved is lost if food is thrown away.',
      ],
      [
        'What is shown for a tie?',
        'If both work out the same per unit, the tool says they are equal, and you can choose on other grounds such as storage space.',
      ],
    ],
    fields: [
      f.num('pa', 'Pack A price ($)', 4.5, { min: 0, step: 0.01 }),
      f.num('qa', 'Pack A quantity', 500, { min: 0, step: 1 }),
      f.num('pb', 'Pack B price ($)', 8, { min: 0, step: 0.01 }),
      f.num('qb', 'Pack B quantity', 1000, { min: 0, step: 1 }),
      f.text('unit', 'Unit name', 'g'),
    ],
    run: (v) => {
      const [pa, qa, pb, qb] = [num(v.pa), num(v.qa), num(v.pb), num(v.qb)];
      if (![pa, pb].every((x) => x >= 0) || !(qa > 0) || !(qb > 0)) return [msg('error', 'Enter prices of zero or more and quantities above zero.')];
      const [ua, ub] = [pa / qa, pb / qb];
      const u = v.unit.trim() || 'unit';
      return [
        stats(
          [`Pack A per 100 ${u}`, `$${money(ua * 100)}`],
          [`Pack B per 100 ${u}`, `$${money(ub * 100)}`],
          ['Better value', Math.abs(ua - ub) < 1e-12 ? 'They are equal' : ua < ub ? 'Pack A' : 'Pack B'],
          ['Saving per 100', `$${money(Math.abs(ua - ub) * 100)}`],
        ),
      ];
    },
    checks: [
      { includes: ['Pack A per 100 g: $0.90', 'Pack B per 100 g: $0.80', 'Better value: Pack B', 'Saving per 100: $0.10'] },
      { values: { pb: '9', qb: '1000' }, includes: ['Better value: They are equal'] },
      { values: { qa: '0' }, includes: ['above zero'] },
    ],
    related: ['discount-calculator', 'markup-margin-converter'],
  }),
];

export const FILES_E = [
  FILES({
    slug: 'batch-rename-preview',
    name: 'Batch Rename Preview',
    title: 'Batch Rename Preview: Plan New File Names From a Pattern',
    desc: 'Preview new file names from a list and a pattern with a counter, the old name and the extension. Free, private and nothing is renamed.',
    lead: 'Paste your file names, set a pattern, and see the new names before you rename anything.',
    about:
      'Give a pattern using {n} for a counter, {name} for the old base name and {ext} for the extension, and the tool shows what each file would be called. Nothing on your computer is renamed, because the page cannot touch files, so you copy the list into a rename script or a bulk rename program. A zero-padded counter keeps files in order when sorted.',
    steps: ['Paste the current names, one per line.', 'Write the pattern and set the counter.', 'Copy the new names.'],
    faq: [
      [
        'What can the pattern contain?',
        'Any text plus the three markers {n}, {name} and {ext}. A marker can appear more than once, and text outside the markers is copied as written.',
      ],
      [
        'Why pad the counter with zeros?',
        'Sorted as text, 10 comes before 2 but 010 comes after 002. Padding to the width of your largest number keeps files in the right order.',
      ],
      [
        'Does this rename my files?',
        'No. A web page cannot change files on your computer. It only shows the plan, which you can apply with a bulk rename tool or a short script.',
      ],
      [
        'What if two new names are the same?',
        'The tool flags duplicates in the stats, which happens if your pattern has no counter and several files share a name and extension.',
      ],
    ],
    fields: [
      f.area('t', 'Current names (one per line)', 'IMG_1.jpg\nIMG_2.png', { rows: 5, mono: true }),
      f.text('pattern', 'Pattern', 'holiday-{n}.{ext}'),
      f.num('start', 'First number', 1, { min: 0, step: 1 }),
      f.num('pad', 'Digits in the counter', 3, { min: 1, max: 8, step: 1 }),
    ],
    run: (v) => {
      const names = v.t
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      if (!names.length) return [msg('info', 'Paste some file names.')];
      const [s, p] = [Math.max(0, Math.floor(num(v.start)) || 0), Math.min(8, Math.max(1, Math.floor(num(v.pad)) || 3))];
      const rows = names.map((n, i) => {
        const dot = n.lastIndexOf('.');
        const [base, ext] = dot > 0 ? [n.slice(0, dot), n.slice(dot + 1)] : [n, ''];
        return [
          n,
          v.pattern
            .replace(/\{n\}/g, String(s + i).padStart(p, '0'))
            .replace(/\{name\}/g, base)
            .replace(/\{ext\}/g, ext),
        ];
      });
      const dup = rows.length - new Set(rows.map((r) => r[1])).size;
      return [stats(['Files', String(rows.length)], ['Duplicate new names', String(dup)]), { kind: 'table', head: ['Current name', 'New name'], rows }];
    },
    checks: [
      { includes: ['Files: 2', 'Duplicate new names: 0', 'IMG_1.jpg\tholiday-001.jpg', 'IMG_2.png\tholiday-002.png'] },
      { values: { pattern: 'x.{ext}' }, includes: ['Duplicate new names: 0'] },
      { values: { pattern: '{name}-copy', t: 'a.txt\na.txt' }, includes: ['Duplicate new names: 1'] },
    ],
    related: ['filename-sanitizer', 'file-path-parser'],
  }),
];

export const GENERATORS_E = [
  GEN({
    slug: 'bingo-card-generator',
    name: 'Bingo Card Generator',
    title: 'Bingo Card Generator: Random 75-Ball Bingo Cards',
    desc: 'Generate a random 75-ball bingo card with a free centre space, one new card at a time, for games and parties. Free, private and instant.',
    lead: 'Get a fresh bingo card, with the numbers drawn from the correct column ranges.',
    about:
      'A standard card has five columns headed B, I, N, G and O. The B column holds numbers from 1 to 15, I from 16 to 30, N from 31 to 45, G from 46 to 60 and O from 61 to 75, five different numbers in each, with a free space in the middle of the N column. Press the button for a new card each time. Cards made in your browser are not stored.',
    steps: ['Read the card.', 'Press generate for another card.', 'Print or copy it for the game.'],
    faq: [
      [
        'What are the number ranges?',
        'B has 1 to 15, I 16 to 30, N 31 to 45, G 46 to 60 and O 61 to 75. Each column of a card holds five different numbers from its range.',
      ],
      [
        'Where is the free space?',
        'In the centre of the card, in the N column. Players mark it from the start, so the N column has four numbers and one free space.',
      ],
      [
        'Can two players get the same card?',
        'It is extremely unlikely. A card has over 500 trillion possible layouts, so a duplicate in a game is not a practical worry.',
      ],
      ['How do I run the draw?', 'Use the random number generator, set 1 to 75 without repeats, and call out each ball with its letter, such as B 7 or O 68.'],
    ],
    fields: [f.num('cards', 'Cards to generate', 1, { min: 1, max: 1, step: 1 })],
    run: (_v, ctx) => {
      const col = (lo: number, k: number): string[] => {
        const pool = Array.from({ length: 15 }, (_x, i) => lo + i);
        return Array.from({ length: k }, () => String(pool.splice(ctx.int(pool.length), 1)[0]));
      };
      const mid = col(31, 4);
      const cols = [col(1, 5), col(16, 5), [mid[0], mid[1], 'FREE', mid[2], mid[3]], col(46, 5), col(61, 5)];
      return [
        { kind: 'table', head: ['B', 'I', 'N', 'G', 'O'], rows: Array.from({ length: 5 }, (_x, r) => cols.map((c) => c[r])) },
        msg('info', 'Sample card at build time; press the button for a new card in your browser.'),
      ];
    },
    checks: [{ includes: ['FREE', 'Sample card at build time'] }],
    related: ['random-number-generator', 'random-picker'],
  }),
];
