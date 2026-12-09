import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const DEV = makeTool('developer');
const TEXT = makeTool('text');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });

const ipToInt = (s: string): number | null => {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s.trim());
  if (!m) return null;
  const p = m.slice(1).map(Number);
  if (p.some((x) => x > 255)) return null;
  return ((p[0] * 256 + p[1]) * 256 + p[2]) * 256 + p[3];
};
const intToIp = (n: number): string => [Math.floor(n / 16777216) % 256, Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256].join('.');

export const DEVELOPER_AA = [
  DEV({
    slug: 'regex-match-extractor',
    name: 'Regex Match Extractor',
    title: 'Regex Match Extractor: List Every Match of a Pattern',
    desc: 'Run a regular expression over your text and list every match, with the count and the number of different matches. Private and instant.',
    lead: 'Enter a pattern and some text to get a list of every match.',
    about:
      'When you only need the pieces of a text that fit a pattern, such as phone numbers, order codes or dates, a match extractor saves the manual copying. Type a regular expression and paste your text, and every non-overlapping match is listed in order. The count and the number of distinct matches show at a glance whether the pattern caught what you expected.',
    steps: ['Enter a regular expression, without the slashes.', 'Paste your text and set the case option.', 'Copy the list of matches.'],
    faq: [
      [
        'Do I type the slashes around the pattern?',
        'No. Enter only the pattern, such as \\d{3}-\\d{4}. The global flag is always on, so every match is found and not just the first.',
      ],
      [
        'What if my pattern can match nothing at all?',
        'A pattern such as a* can match an empty string, so empty matches are left out of the list and only real matches are counted.',
      ],
      [
        'Are capture groups listed?',
        'The list shows the full text of each match. If you only want a part, use a lookahead or lookbehind, or shorten the pattern to the part you need.',
      ],
      [
        'Which regex flavour is used?',
        'The JavaScript one that your browser runs, including lookbehind and named groups in current browsers. Other languages differ in small ways.',
      ],
    ],
    fields: [
      f.text('p', 'Pattern', '\\d{3}-\\d{4}'),
      f.area('t', 'Text', 'Call 555-1234 or 555-9876 today. Fax: 555-1234.', { rows: 5 }),
      f.check('i', 'Ignore case', false),
    ],
    run: (v) => {
      if (v.p === '') return [msg('error', 'Enter a pattern to look for.')];
      if (v.t.length > 200000) return [msg('error', 'Keep the text under 200,000 characters.')];
      let re: RegExp;
      try {
        re = new RegExp(v.p, v.i === 'true' ? 'gi' : 'g');
      } catch {
        return [msg('error', 'That is not a valid regular expression.')];
      }
      const found = [...v.t.matchAll(re)].map((m) => m[0]).filter((x) => x !== '');
      if (!found.length) return [msg('info', 'No matches found.'), stats(['Matches', '0'])];
      return [
        { kind: 'list', label: 'Matches', items: found, copy: true },
        stats(['Matches', String(found.length)], ['Different matches', String(new Set(found).size)]),
      ];
    },
    checks: [
      { includes: ['555-1234', '555-9876', 'Matches: 3', 'Different matches: 2'] },
      { values: { p: 'FAX', i: 'true', t: 'Fax and fax' }, includes: ['Matches: 2'] },
      { values: { p: 'zzz' }, includes: ['No matches found.'] },
      { values: { p: '(' }, includes: ['not a valid regular expression'] },
    ],
    related: ['regex-tester', 'regex-cheat-sheet', 'regex-escape'],
  }),
  DEV({
    slug: 'regex-splitter',
    name: 'Regex Splitter',
    title: 'Regex Splitter: Split Text at a Pattern',
    desc: 'Cut text into parts wherever a regular expression matches, such as commas or semicolons with spaces, and list the pieces. Free and private.',
    lead: 'Enter a pattern and some text to split the text into parts at every match.',
    about:
      'A single split character is not always enough. A list might use commas, semicolons or a mix with extra spaces, and a log line might separate fields with runs of whitespace. Enter a regular expression for the separator and the text is cut wherever it matches. You can drop empty parts, and each part is trimmed if you want clean values.',
    steps: ['Enter the separator as a regular expression.', 'Paste your text and choose the options.', 'Copy the parts, one per line.'],
    faq: [
      [
        'How do I split at commas or semicolons?',
        'Use [,;] as the pattern. To also swallow the spaces after them, use [,;]\\s* so the parts come out already trimmed at the front.',
      ],
      [
        'Why are there empty parts?',
        'Two separators in a row, or a separator at the start or end, leave an empty piece between them. Tick the box to drop empty parts.',
      ],
      [
        'What if the pattern has capture groups?',
        'Brackets that capture also put the captured text into the result in JavaScript. Use a non-capturing group written (?:...) if you do not want that.',
      ],
      ['Can I split at line breaks?', 'Yes. Use \\r?\\n as the pattern, which matches both Windows and Unix line endings.'],
    ],
    fields: [
      f.text('p', 'Separator (regular expression)', '[,;]\\s*'),
      f.area('t', 'Text', 'apples, pears; plums,figs', { rows: 4 }),
      f.check('trim', 'Trim each part', true),
      f.check('skip', 'Drop empty parts', true),
    ],
    run: (v) => {
      if (v.p === '') return [msg('error', 'Enter a separator pattern.')];
      let re: RegExp;
      try {
        re = new RegExp(v.p);
      } catch {
        return [msg('error', 'That is not a valid regular expression.')];
      }
      let parts = v.t.split(re).map((x) => (x === undefined ? '' : x));
      if (v.trim === 'true') parts = parts.map((x) => x.trim());
      if (v.skip === 'true') parts = parts.filter((x) => x !== '');
      return [{ kind: 'list', label: 'Parts', items: parts, copy: true }, stats(['Parts', String(parts.length)])];
    },
    checks: [
      { includes: ['apples', 'plums', 'Parts: 4'] },
      { values: { p: '-', t: 'a--b', skip: 'false' }, includes: ['Parts: 3'] },
      { values: { p: '[' }, includes: ['not a valid regular expression'] },
    ],
    related: ['regex-tester', 'regex-match-extractor', 'sentence-splitter'],
  }),
  DEV({
    slug: 'markdown-toc-generator',
    name: 'Markdown Table of Contents Generator',
    title: 'Markdown Table of Contents Generator for README Files',
    desc: 'Build a linked table of contents from the headings in your Markdown, with GitHub-style anchors. Choose the heading levels to include.',
    lead: 'Paste Markdown to get a nested list of links to its headings.',
    about:
      'A long README or document is easier to use with a table of contents at the top. This generator reads the headings in your Markdown, skips anything inside code fences, and writes a nested list of links. Anchors follow the GitHub rule: lower case, punctuation removed, spaces turned into hyphens, and a number added to repeated headings so each link is unique.',
    steps: ['Paste your Markdown.', 'Set the first and last heading level to include.', 'Copy the list and paste it where the table of contents should go.'],
    faq: [
      [
        'How are the anchors made?',
        'The heading text is lower-cased, characters other than letters, digits, spaces, hyphens and underscores are dropped, and spaces become hyphens.',
      ],
      [
        'What happens with two headings of the same name?',
        'The second one gets -1 added to its anchor, the third gets -2, and so on, which is how GitHub keeps each link pointing to its own heading.',
      ],
      [
        'Are headings inside code blocks counted?',
        'No. Lines between fences of three backticks or three tildes are skipped, so a comment such as # install in a shell example is not a heading.',
      ],
      [
        'Why skip level 1 by default?',
        'A document usually has one top heading, its title, so the contents list starts at level 2. Change the first level to 1 to include it.',
      ],
    ],
    fields: [
      f.area('t', 'Markdown', '# My Project\n\n## Install\n\nRun it.\n\n## Usage\n\n### Options\n\n```sh\n# not a heading\n```\n\n## Install', { rows: 10 }),
      f.num('min', 'First heading level', 2, { min: 1, max: 6, step: 1 }),
      f.num('max', 'Last heading level', 3, { min: 1, max: 6, step: 1 }),
    ],
    run: (v) => {
      const min = Number(v.min);
      const max = Number(v.max);
      if (![min, max].every((n) => Number.isInteger(n) && n >= 1 && n <= 6) || min > max)
        return [msg('error', 'Choose levels from 1 to 6, with the first no deeper than the last.')];
      const used = new Map<string, number>();
      const lines: string[] = [];
      let fence: string | null = null;
      for (const raw of v.t.split(/\r?\n/)) {
        const fm = /^\s*(```|~~~)/.exec(raw);
        if (fm) {
          fence = fence === null ? fm[1] : fence === fm[1] ? null : fence;
          continue;
        }
        if (fence) continue;
        const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(raw);
        if (!m) continue;
        const level = m[1].length;
        const title = m[2]
          .replace(/[`*_]/g, '')
          .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
          .trim();
        const base = title
          .toLowerCase()
          .replace(/[^\p{L}\p{N}\s_-]/gu, '')
          .trim()
          .replace(/\s/g, '-');
        const seen = used.get(base) ?? 0;
        used.set(base, seen + 1);
        if (level < min || level > max) continue;
        lines.push(`${'  '.repeat(level - min)}- [${title}](#${seen === 0 ? base : `${base}-${seen}`})`);
      }
      if (!lines.length) return [msg('info', 'No headings found in that range.')];
      return [out(lines.join('\n'), 'Table of contents', 8), stats(['Entries', String(lines.length)])];
    },
    checks: [
      { includes: ['- [Install](#install)', '  - [Options](#options)', '- [Install](#install-1)', 'Entries: 4'] },
      { values: { min: '1' }, includes: ['- [My Project](#my-project)'] },
      { values: { min: '4', max: '2' }, includes: ['Choose levels'] },
      { values: { t: 'plain text' }, includes: ['No headings found'] },
    ],
    related: ['markdown-to-html', 'markdown-link-extractor', 'markdown-table-generator'],
  }),
  DEV({
    slug: 'html-to-markdown-converter',
    name: 'HTML to Markdown Converter',
    title: 'HTML to Markdown Converter: Headings, Links and Lists',
    desc: 'Turn simple HTML into Markdown: headings, bold, italic, links, lists, code and quotes. Everything runs in your browser, nothing is sent.',
    lead: 'Paste HTML to get the same content written as Markdown.',
    about:
      'Moving an article from a web page or an editor into a Markdown file by hand is slow. This converter handles the common elements: headings become hash marks, strong and em become asterisks, links and images use the bracket syntax, lists become dashes or numbers, and code and quotes keep their form. Tags it does not know are removed and their text is kept.',
    steps: ['Paste your HTML.', 'Read the Markdown.', 'Copy it into your file and check the result.'],
    faq: [
      [
        'Which HTML elements are converted?',
        'Headings 1 to 6, paragraphs, strong, b, em, i, a, img, ul, ol, li, code, pre, blockquote and br. Scripts and styles are dropped.',
      ],
      [
        'What happens to tags it does not know?',
        'The tag is removed and the text inside it is kept, so a span or a div leaves its words behind without any markup.',
      ],
      [
        'Are tables converted?',
        'No. Tables are complex to express in plain Markdown, so their cells come out as plain text. Check them by hand after converting.',
      ],
      [
        'Does this handle a whole web page?',
        'It works best on the body content, such as an article. For a full page, copy just the part you want, since menus and footers would also be converted.',
      ],
    ],
    fields: [
      f.area('t', 'HTML', '<h1>Hello</h1><p>This is <strong>bold</strong> and <a href="https://example.com">a link</a>.</p><ul><li>One</li><li>Two</li></ul>', {
        rows: 6,
      }),
    ],
    run: (v) => {
      if (!v.t.trim()) return [msg('error', 'Paste some HTML to convert.')];
      let s = v.t.replace(/\r\n/g, '\n');
      s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
      s = s.replace(/<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_m, c: string) => `\n\n\`\`\`\n${c.replace(/<[^>]+>/g, '')}\n\`\`\`\n\n`);
      s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, n: string, c: string) => `\n\n${'#'.repeat(Number(n))} ${c.trim()}\n\n`);
      s = s.replace(/<a\s[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
      s = s.replace(/<img\s[^>]*src=["']([^"']*)["'][^>]*alt=["']([^"']*)["'][^>]*>/gi, '![$2]($1)');
      s = s.replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**');
      s = s.replace(/<(em|i)>([\s\S]*?)<\/\1>/gi, '*$2*');
      s = s.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
      s = s.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, c: string) => {
        let n = 0;
        return `\n\n${c.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_x, li: string) => `${++n}. ${li.trim()}\n`)}\n`;
      });
      s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, c: string) => `- ${c.trim()}\n`);
      s = s.replace(/<\/?(ul)[^>]*>/gi, '\n');
      s = s.replace(/<br\s*\/?>/gi, '  \n');
      s = s.replace(
        /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi,
        (_m, c: string) =>
          `\n\n${c
            .trim()
            .split('\n')
            .map((l) => `> ${l.trim()}`)
            .join('\n')}\n\n`,
      );
      s = s.replace(/<\/p>/gi, '\n\n').replace(/<p[^>]*>/gi, '');
      s = s.replace(/<[^>]+>/g, '');
      s = s
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
      s = s.replace(/\n{3,}/g, '\n\n').trim();
      return [out(s, 'Markdown', 8), stats(['Characters', String(s.length)], ['Lines', String(s.split('\n').length)])];
    },
    checks: [
      { includes: ['# Hello', 'This is **bold** and [a link](https://example.com).', '- One', '- Two'] },
      { values: { t: '<ol><li>First</li><li>Second</li></ol>' }, includes: ['1. First', '2. Second'] },
      { values: { t: '<p>Use <code>npm i</code> &amp; go</p>' }, includes: ['Use `npm i` & go'] },
      { values: { t: '' }, includes: ['Paste some HTML'] },
    ],
    related: ['markdown-to-html', 'strip-html-tags', 'html-entities'],
  }),
  DEV({
    slug: 'cidr-subnet-splitter',
    name: 'CIDR Subnet Splitter',
    title: 'CIDR Subnet Splitter: Divide a Network Into Smaller Ones',
    desc: 'Split an IPv4 network such as 192.168.0.0/24 into equal smaller subnets, with each subnet address and the size of every block.',
    lead: 'Enter an IPv4 network in CIDR form and a longer prefix to list the smaller subnets.',
    about:
      'Network plans often start with one block that must be shared out, such as a /24 divided between four offices. Enter the block and a longer prefix length, and the tool lists every equal subnet that fits, each with its network address and its size. Splitting a /24 into /26 blocks gives four subnets of 64 addresses each.',
    steps: ['Enter the network, such as 192.168.0.0/24.', 'Enter the new, longer prefix length.', 'Copy the list of subnets.'],
    faq: [
      [
        'How many subnets do I get?',
        'Each extra bit in the prefix doubles the count. Going from /24 to /26 adds two bits, so there are 2 to the power of 2, which is 4 subnets.',
      ],
      [
        'Why must the new prefix be longer?',
        'A longer prefix means a smaller block. A shorter or equal prefix would be the same block or a bigger one, so there is nothing to split.',
      ],
      [
        'Is the network address rounded down?',
        'Yes. If you enter a host address such as 192.168.0.77/24, the tool uses the network that contains it, which is 192.168.0.0/24.',
      ],
      [
        'Does it work for IPv6?',
        'No. This tool handles IPv4 only. The idea is the same for IPv6, but the addresses are 128 bits long and need a different calculator.',
      ],
    ],
    fields: [f.text('net', 'Network (CIDR)', '192.168.0.0/24'), f.num('to', 'New prefix length', 26, { min: 1, max: 32, step: 1 })],
    run: (v) => {
      const m = /^\s*([\d.]+)\/(\d{1,2})\s*$/.exec(v.net);
      const ip = m ? ipToInt(m[1]) : null;
      if (!m || ip === null || Number(m[2]) > 32) return [msg('error', 'Enter a network such as 192.168.0.0/24.')];
      const from = Number(m[2]);
      const to = Number(v.to);
      if (!Number.isInteger(to) || to <= from || to > 32) return [msg('error', `Enter a prefix length longer than /${from} and no more than /32.`)];
      const block = 2 ** (32 - from);
      const base = Math.floor(ip / block) * block;
      const size = 2 ** (32 - to);
      const count = 2 ** (to - from);
      const shown = Math.min(count, 256);
      const items = Array.from({ length: shown }, (_, i) => `${intToIp(base + i * size)}/${to}`);
      const blocks: Block[] = [
        { kind: 'list', label: 'Subnets', items, copy: true },
        stats(['Subnets', String(count)], ['Addresses per subnet', String(size)], ['Parent network', `${intToIp(base)}/${from}`]),
      ];
      if (count > shown) blocks.push(msg('info', `Only the first ${shown} of ${count} subnets are listed.`));
      return blocks;
    },
    checks: [
      { includes: ['192.168.0.0/26', '192.168.0.64/26', '192.168.0.192/26', 'Subnets: 4', 'Addresses per subnet: 64'] },
      { values: { net: '10.1.2.77/16', to: '17' }, includes: ['10.1.0.0/17', '10.1.128.0/17', 'Parent network: 10.1.0.0/16'] },
      { values: { to: '24' }, includes: ['longer than /24'] },
      { values: { net: 'nope' }, includes: ['such as 192.168.0.0/24'] },
    ],
    related: ['cidr-calculator', 'cidr-host-counter', 'ip-address-class-finder'],
  }),
  DEV({
    slug: 'ip-range-to-cidr-converter',
    name: 'IP Range to CIDR Converter',
    title: 'IP Range to CIDR Converter: Cover a Range With Blocks',
    desc: 'Turn a start and end IPv4 address into the smallest list of CIDR blocks that covers the range exactly. Free, private and instant.',
    lead: 'Enter the first and last IPv4 address of a range to get the CIDR blocks that cover it.',
    about:
      'Firewalls and allow lists usually take CIDR blocks, while a range is easier to describe as a start and an end. Few ranges line up with a single block, so the tool covers the range exactly with as few blocks as it can: it takes the biggest block that fits at the current address, moves on, and repeats until the end is reached.',
    steps: ['Enter the first address of the range.', 'Enter the last address.', 'Copy the list of CIDR blocks.'],
    faq: [
      [
        'Why is more than one block needed?',
        'A CIDR block must start on a boundary that suits its size, so an odd range such as .10 to .20 cannot be one block and is covered by several.',
      ],
      [
        'Is the list the smallest possible?',
        'Yes. At each step the tool takes the largest block that starts at the current address and stays inside the range, which gives the fewest blocks.',
      ],
      [
        'Can the start be higher than the end?',
        'No. The tool reports an error, since a range runs from a lower address up to a higher one. Swap the two if you entered them the wrong way round.',
      ],
      ['Does the range include both ends?', 'Yes. The first and the last address you enter are both inside the covered range.'],
    ],
    fields: [f.text('a', 'First address', '192.168.1.10'), f.text('b', 'Last address', '192.168.1.20')],
    run: (v) => {
      const a = ipToInt(v.a);
      const b = ipToInt(v.b);
      if (a === null || b === null) return [msg('error', 'Enter two valid IPv4 addresses such as 192.168.1.10.')];
      if (a > b) return [msg('error', 'The first address must not be higher than the last one.')];
      const blocks: string[] = [];
      let cur = a;
      while (cur <= b) {
        let size = cur === 0 ? 2 ** 32 : (cur & -cur) >>> 0;
        const left = b - cur + 1;
        while (size > left) size /= 2;
        blocks.push(`${intToIp(cur)}/${32 - Math.log2(size)}`);
        cur += size;
      }
      return [
        { kind: 'list', label: 'CIDR blocks', items: blocks, copy: true },
        stats(['Blocks', String(blocks.length)], ['Addresses covered', String(b - a + 1)]),
      ];
    },
    checks: [
      { includes: ['192.168.1.10/31', '192.168.1.12/30', '192.168.1.16/30', '192.168.1.20/32', 'Blocks: 4', 'Addresses covered: 11'] },
      { values: { a: '10.0.0.0', b: '10.0.0.255' }, includes: ['10.0.0.0/24', 'Blocks: 1'] },
      { values: { a: '10.0.0.5', b: '10.0.0.1' }, includes: ['must not be higher'] },
      { values: { a: 'x' }, includes: ['two valid IPv4'] },
    ],
    related: ['cidr-calculator', 'cidr-subnet-splitter', 'ip-to-integer'],
  }),
  DEV({
    slug: 'iso-8601-date-formatter',
    name: 'ISO 8601 Date Formatter',
    title: 'ISO 8601 Date Formatter: Week, Ordinal and Basic Forms',
    desc: 'Write one date and time in every ISO 8601 form: extended, basic, week date and ordinal date, plus Unix seconds and RFC 2822.',
    lead: 'Enter a date and time to see it in each ISO 8601 form.',
    about:
      'ISO 8601 allows several ways to write the same moment: the familiar extended form with dashes and colons, a basic form with none, a week date such as 2026-W49-7, and an ordinal date that counts the day of the year. Enter a date and time in UTC or with an offset, and every form is shown together with the Unix timestamp, ready to copy.',
    steps: ['Enter a date and time, such as 2026-12-06T09:30:00Z.', 'Read each format in the table.', 'Copy the one you need.'],
    faq: [
      [
        'What does the Z at the end mean?',
        'It stands for zero offset, which is UTC. A time like 09:30:00+02:00 means two hours ahead of UTC, and the tool converts it to UTC first.',
      ],
      [
        'What is a week date?',
        'It gives the year, the week number from 1 to 53 and the day of the week from 1 for Monday to 7 for Sunday. Week 1 is the week containing the first Thursday of the year.',
      ],
      ['What if I leave out the time zone?', 'A date and time with no zone is read as UTC, so the result does not depend on the zone of your device.'],
      [
        'What is an ordinal date?',
        'The year followed by the day of the year from 001 to 366, so 2026-340 is the 340th day of 2026. It is handy in logs and file names.',
      ],
    ],
    fields: [f.text('d', 'Date and time', '2026-12-06T09:30:00Z')],
    run: (v) => {
      let s = v.d.trim().replace(' ', 'T');
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s += 'T00:00:00Z';
      else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) s += 'Z';
      const ms = /^\d{4}-\d{2}-\d{2}T/.test(s) ? Date.parse(s) : NaN;
      if (Number.isNaN(ms)) return [msg('error', 'Enter a date and time such as 2026-12-06T09:30:00Z or 2026-12-06.')];
      const d = new Date(ms);
      const p = (n: number, w = 2): string => String(n).padStart(w, '0');
      const Y = d.getUTCFullYear();
      const M = p(d.getUTCMonth() + 1);
      const D = p(d.getUTCDate());
      const h = p(d.getUTCHours());
      const mi = p(d.getUTCMinutes());
      const se = p(d.getUTCSeconds());
      const startOfYear = Date.UTC(Y, 0, 1);
      const doy = Math.floor((Date.UTC(Y, d.getUTCMonth(), d.getUTCDate()) - startOfYear) / 86400000) + 1;
      const wd = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
      const thursday = new Date(Date.UTC(Y, d.getUTCMonth(), d.getUTCDate() + 4 - wd));
      const wy = thursday.getUTCFullYear();
      const week = Math.ceil(((thursday.getTime() - Date.UTC(wy, 0, 1)) / 86400000 + 1) / 7);
      const rows = [
        ['Extended (UTC)', `${Y}-${M}-${D}T${h}:${mi}:${se}Z`],
        ['Basic (UTC)', `${Y}${M}${D}T${h}${mi}${se}Z`],
        ['Date only', `${Y}-${M}-${D}`],
        ['Week date', `${wy}-W${p(week)}-${wd}`],
        ['Ordinal date', `${Y}-${p(doy, 3)}`],
        ['Unix seconds', String(Math.floor(ms / 1000))],
        ['RFC 2822', d.toUTCString()],
      ];
      return [{ kind: 'table', head: ['Format', 'Value'], rows }];
    },
    checks: [
      {
        includes: [
          'Extended (UTC)\t2026-12-06T09:30:00Z',
          'Basic (UTC)\t20261206T093000Z',
          'Week date\t2026-W49-7',
          'Ordinal date\t2026-340',
          'Unix seconds\t1796549400',
          'Sun, 06 Dec 2026 09:30:00 GMT',
        ],
      },
      { values: { d: '2026-12-06T11:30:00+02:00' }, includes: ['Extended (UTC)\t2026-12-06T09:30:00Z'] },
      { values: { d: '2027-01-01' }, includes: ['Week date\t2026-W53-5'] },
      { values: { d: 'tomorrow' }, includes: ['Enter a date and time'] },
    ],
    related: ['unix-timestamp', 'iso-duration-builder', 'time-zone-converter'],
  }),
  DEV({
    slug: 'relative-time-calculator',
    name: 'Relative Time Calculator',
    title: 'Relative Time Calculator: "3 Days Ago" for Any Date',
    desc: 'See how long ago or how far ahead a date is, written the way apps do it, such as 5 days ago or in 2 hours, and as an exact breakdown.',
    lead: 'Enter a date and time, and optionally a reference moment, to see it as a relative time.',
    about:
      'Feeds and comment threads show times as 5 days ago or in 2 hours rather than as a full date. This calculator does the same for any date you enter. It measures the gap to now, or to a reference moment you give, chooses the largest sensible unit, and also shows the exact gap broken into days, hours, minutes and seconds.',
    steps: ['Enter the date and time to describe.', 'Leave the reference blank for now, or enter another moment.', 'Read the relative time and the exact gap.'],
    faq: [
      [
        'How is the unit chosen?',
        'The largest unit that fits at least once: years, months, weeks, days, hours, minutes, then seconds. The number is rounded down, so 36 hours is 1 day.',
      ],
      [
        'Why is a month 30 days here?',
        'Calendars vary, so the phrase uses 30 days for a month and 365 for a year. The exact breakdown below it has no such approximation.',
      ],
      ['What time zone is used?', 'A date and time with no zone is read as UTC. Add Z or an offset such as +02:00 to be exact.'],
      ['What does a future date show?', 'The phrase starts with in, such as in 2 hours, and the exact breakdown is the time remaining until that moment.'],
    ],
    fields: [f.text('when', 'Date and time', '2026-12-01T09:30:00Z'), f.text('ref', 'Reference moment (blank for now)', '')],
    run: (v, ctx) => {
      const parse = (s: string): number => {
        let t = s.trim().replace(' ', 'T');
        if (/^\d{4}-\d{2}-\d{2}$/.test(t)) t += 'T00:00:00Z';
        else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(t)) t += 'Z';
        return /^\d{4}-\d{2}-\d{2}T/.test(t) ? Date.parse(t) : NaN;
      };
      const then = parse(v.when);
      const ref = v.ref.trim() === '' ? ctx.now.getTime() : parse(v.ref);
      if (Number.isNaN(then) || Number.isNaN(ref)) return [msg('error', 'Enter dates such as 2026-12-01T09:30:00Z or 2026-12-01.')];
      const diff = then - ref;
      const abs = Math.abs(diff) / 1000;
      const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ['year', 31536000],
        ['month', 2592000],
        ['week', 604800],
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
        ['second', 1],
      ];
      const [unit, size] = units.find(([, s]) => abs >= s) ?? ['second', 1];
      const n = Math.floor(abs / size) * (diff < 0 ? -1 : 1);
      const phrase = new Intl.RelativeTimeFormat('en', { numeric: 'always' }).format(n, unit);
      const t = Math.floor(abs);
      const parts = `${Math.floor(t / 86400)} days, ${Math.floor((t % 86400) / 3600)} hours, ${Math.floor((t % 3600) / 60)} minutes, ${t % 60} seconds`;
      return [out(phrase, 'Relative time', 1), stats(['Exact gap', parts], ['Direction', diff < 0 ? 'in the past' : 'in the future'])];
    },
    checks: [
      { includes: ['5 days ago', 'Exact gap: 5 days, 0 hours, 0 minutes, 0 seconds', 'in the past'] },
      { values: { ref: '2026-12-01T07:30:00Z' }, includes: ['in 2 hours', 'in the future'] },
      { values: { when: '2026-10-01', ref: '2026-12-06' }, includes: ['2 months ago'] },
      { values: { when: 'soon' }, includes: ['Enter dates such as'] },
    ],
    related: ['unix-timestamp', 'iso-8601-date-formatter', 'date-add'],
  }),
  DEV({
    slug: 'fetch-code-generator',
    name: 'Fetch and Axios Code Generator',
    title: 'Fetch and Axios Code Generator: HTTP Request to JavaScript',
    desc: 'Describe an HTTP request with a URL, method, headers and body, and get ready-to-paste JavaScript for fetch or axios. Free and private.',
    lead: 'Fill in the request and choose fetch or axios to get the matching JavaScript.',
    about:
      'Once you know the request an API wants, writing the call is repetitive. Enter the URL, the method, any headers and the body, and the tool writes the JavaScript for fetch or for axios. A body that is valid JSON is written as an object, other bodies as a string, and GET requests leave the body out. Nothing is sent: the code is only generated.',
    steps: [
      'Enter the URL and choose the method.',
      'Add headers, one per line as Name: value, and a body if needed.',
      'Choose fetch or axios and copy the code.',
    ],
    faq: [
      ['Does this send the request?', 'No. It only writes the code. Nothing is sent to the URL, so you can use it with private endpoints without any risk.'],
      ['How do I write the headers?', 'One header per line in the form Name: value, such as Content-Type: application/json. Blank lines are ignored.'],
      ['Why is there no body for GET?', 'GET requests carry no body, and browsers refuse one, so the body is left out of the code for GET and HEAD.'],
      [
        'Which is better, fetch or axios?',
        'fetch is built into browsers and recent Node versions. axios is a separate library that parses JSON for you and has interceptors. Pick the one your project already uses.',
      ],
    ],
    fields: [
      f.text('url', 'URL', 'https://api.example.com/users'),
      f.select('method', 'Method', 'POST', [
        ['GET', 'GET'],
        ['POST', 'POST'],
        ['PUT', 'PUT'],
        ['PATCH', 'PATCH'],
        ['DELETE', 'DELETE'],
      ]),
      f.area('h', 'Headers (one per line)', 'Content-Type: application/json', { rows: 3 }),
      f.area('b', 'Body', '{"name":"Ada"}', { rows: 3 }),
      f.select('style', 'Write it with', 'fetch', [
        ['fetch', 'fetch'],
        ['axios', 'axios'],
      ]),
    ],
    run: (v) => {
      if (!/^https?:\/\/\S+$/i.test(v.url.trim())) return [msg('error', 'Enter a URL that starts with http:// or https://.')];
      const headers = v.h
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
          const i = l.indexOf(':');
          return i > 0 ? ([l.slice(0, i).trim(), l.slice(i + 1).trim()] as const) : null;
        });
      if (headers.some((h) => h === null)) return [msg('error', 'Write each header as Name: value, one per line.')];
      const hs = headers as (readonly [string, string])[];
      const hasBody = v.method !== 'GET' && v.b.trim() !== '';
      let bodyExpr = '';
      if (hasBody) {
        try {
          JSON.parse(v.b);
          bodyExpr = v.style === 'fetch' ? `JSON.stringify(${v.b.trim()})` : v.b.trim();
        } catch {
          bodyExpr = JSON.stringify(v.b);
        }
      }
      const q = (s: string): string => JSON.stringify(s);
      const headerLines = hs.map(([k, val]) => `    ${q(k)}: ${q(val)}`).join(',\n');
      const lines: string[] = [];
      if (v.style === 'axios') {
        lines.push("import axios from 'axios';", '', 'const response = await axios({', `  method: ${q(v.method.toLowerCase())},`, `  url: ${q(v.url.trim())}`);
        if (hs.length) lines[lines.length - 1] += ',';
        if (hs.length) lines.push('  headers: {', headerLines, `  }${hasBody ? ',' : ''}`);
        if (hasBody) {
          if (!hs.length) lines[lines.length - 1] += ',';
          lines.push(`  data: ${bodyExpr}`);
        }
        lines.push('});', '', 'console.log(response.data);');
      } else {
        lines.push(`const response = await fetch(${q(v.url.trim())}, {`, `  method: ${q(v.method)}${hs.length || hasBody ? ',' : ''}`);
        if (hs.length) lines.push('  headers: {', headerLines, `  }${hasBody ? ',' : ''}`);
        if (hasBody) lines.push(`  body: ${bodyExpr}`);
        lines.push('});', '', 'const data = await response.json();', 'console.log(data);');
      }
      return [out(lines.join('\n'), 'JavaScript', 12)];
    },
    checks: [
      {
        includes: [
          'await fetch("https://api.example.com/users", {',
          'method: "POST",',
          '"Content-Type": "application/json"',
          'body: JSON.stringify({"name":"Ada"})',
        ],
      },
      { values: { style: 'axios' }, includes: ["import axios from 'axios';", 'method: "post",', 'data: {"name":"Ada"}'] },
      { values: { method: 'GET' }, includes: ['method: "GET",'] },
      { values: { url: 'example.com' }, includes: ['starts with http'] },
    ],
    related: ['curl-command-builder', 'http-methods-guide', 'url-parser'],
  }),
  DEV({
    slug: 'git-command-finder',
    name: 'Git Command Finder',
    title: 'Git Command Finder: The Right Command for the Task',
    desc: 'Pick what you want to do, such as undo the last commit or rename a branch, and get the git command with a plain explanation and a warning.',
    lead: 'Choose a task to see the git command for it and what the command does.',
    about:
      'Most people use a handful of git commands daily and look up the rest. Choose the task you have in mind, from undoing a commit to tagging a release, and the page shows the command to run, what it does in plain words, and a warning where the command can lose work. Use it as a quick reminder, then check the result with git status.',
    steps: ['Choose the task you want to do.', 'Read the command and what it does.', 'Copy the command and replace the placeholders in angle brackets.'],
    faq: [
      [
        'What is the difference between reset and revert?',
        'reset moves the branch back and rewrites history, which is fine for local work. revert adds a new commit that undoes an old one, which is safe for shared branches.',
      ],
      [
        'Which commands can lose work?',
        'git reset --hard, git restore on a changed file, git branch -D and a forced push can discard changes for good. Those tasks show a warning here.',
      ],
      [
        'Why switch and restore instead of checkout?',
        'git checkout did several jobs at once. Since git 2.23 switch changes branches and restore changes files, which makes each command easier to read.',
      ],
      [
        'What do the angle brackets mean?',
        'Text in angle brackets, such as <branch>, is a placeholder. Replace it, brackets included, with your own value before you run the command.',
      ],
    ],
    fields: [
      f.select('task', 'I want to', 'undo-keep', [
        ['undo-keep', 'Undo the last commit and keep the changes'],
        ['undo-drop', 'Undo the last commit and throw the changes away'],
        ['amend', 'Change the last commit message'],
        ['discard', 'Discard my changes to a file'],
        ['unstage', 'Unstage a file'],
        ['new-branch', 'Create and switch to a new branch'],
        ['rename-branch', 'Rename a branch'],
        ['delete-branch', 'Delete a branch'],
        ['stash', 'Set my changes aside and bring them back'],
        ['squash', 'Combine the last few commits'],
        ['pull-rebase', 'Update my branch without a merge commit'],
        ['tag', 'Tag a release'],
        ['log', 'See a short history graph'],
        ['find', 'Find which commit added some text'],
        ['pick', 'Copy one commit onto my branch'],
        ['revert', 'Undo a commit that is already shared'],
      ]),
    ],
    run: (v) => {
      const data: Record<string, { rows: [string, string][]; warn?: string }> = {
        'undo-keep': { rows: [['git reset --soft HEAD~1', 'Moves the branch back one commit and leaves the changes staged.']] },
        'undo-drop': {
          rows: [['git reset --hard HEAD~1', 'Moves the branch back one commit and deletes the changes in your files.']],
          warn: 'This discards the changes for good. Check git status first.',
        },
        amend: {
          rows: [['git commit --amend -m "New message"', 'Replaces the last commit with a new one that has the new message.']],
          warn: 'Do not amend a commit you have already pushed to a shared branch.',
        },
        discard: {
          rows: [['git restore <file>', 'Puts the file back to how it was in the last commit.']],
          warn: 'The changes in that file are lost and cannot be recovered by git.',
        },
        unstage: { rows: [['git restore --staged <file>', 'Takes the file out of the next commit and keeps your edits.']] },
        'new-branch': { rows: [['git switch -c <branch>', 'Creates the branch from where you are and switches to it.']] },
        'rename-branch': {
          rows: [
            ['git branch -m <old> <new>', 'Renames a local branch.'],
            ['git push origin -u <new>', 'Pushes it under the new name; delete the old remote branch afterwards.'],
          ],
        },
        'delete-branch': {
          rows: [
            ['git branch -d <branch>', 'Deletes a branch that is already merged.'],
            ['git branch -D <branch>', 'Deletes it even if it is not merged.'],
          ],
          warn: 'The capital D deletes unmerged work.',
        },
        stash: {
          rows: [
            ['git stash push -m "work in progress"', 'Saves your changes on a stack and cleans the working folder.'],
            ['git stash pop', 'Brings the latest stash back and removes it from the stack.'],
          ],
        },
        squash: {
          rows: [['git rebase -i HEAD~3', 'Opens a list of the last three commits; mark all but the first as squash.']],
          warn: 'This rewrites history. Avoid it on commits others have pulled.',
        },
        'pull-rebase': { rows: [['git pull --rebase', 'Fetches new commits and replays your own on top of them.']] },
        tag: {
          rows: [
            ['git tag -a v1.0.0 -m "Release 1.0.0"', 'Creates an annotated tag at the current commit.'],
            ['git push origin v1.0.0', 'Sends the tag to the remote.'],
          ],
        },
        log: { rows: [['git log --oneline --graph --decorate', 'Shows one line per commit with branch lines and labels.']] },
        find: { rows: [['git log -S "text" --oneline', 'Lists the commits that added or removed that exact text.']] },
        pick: { rows: [['git cherry-pick <commit>', 'Applies the changes of one commit as a new commit on your branch.']] },
        revert: { rows: [['git revert <commit>', 'Adds a new commit that undoes the chosen one and keeps history intact.']] },
      };
      const d = data[v.task] ?? data['undo-keep'];
      const blocks: Block[] = [{ kind: 'table', head: ['Command', 'What it does'], rows: d.rows }];
      if (d.warn) blocks.push(msg('info', d.warn));
      return blocks;
    },
    checks: [
      { includes: ['git reset --soft HEAD~1', 'leaves the changes staged'] },
      { values: { task: 'new-branch' }, includes: ['git switch -c <branch>'] },
      { values: { task: 'undo-drop' }, includes: ['git reset --hard HEAD~1', 'discards the changes for good'] },
      { values: { task: 'tag' }, includes: ['git tag -a v1.0.0', 'git push origin v1.0.0'] },
    ],
    related: ['git-branch-name-generator', 'conventional-commit-checker', 'gitignore-generator'],
  }),
];

export const TEXT_AC = [
  TEXT({
    slug: 'fancy-text-to-plain-text',
    name: 'Fancy Text to Plain Text Converter',
    title: 'Fancy Text to Plain Text: Undo Bold, Italic and Circled Letters',
    desc: 'Turn styled Unicode text back into normal letters: mathematical bold and italic, full-width, circled, small caps, and struck-through text.',
    lead: 'Paste fancy-looking text to get plain letters and digits you can search and copy.',
    about:
      'Styled text from social media looks bold or curly but is made of special Unicode characters, so it cannot be searched, read by a screen reader or pasted into a form properly. This tool maps those characters back to ordinary letters and digits. It handles mathematical bold and italic, full-width letters, circled letters, small capitals, and can strip combining marks such as strikethrough.',
    steps: ['Paste the styled text.', 'Choose whether to strip combining marks.', 'Copy the plain text.'],
    faq: [
      [
        'Why can fancy text not be searched?',
        'Each styled letter is a different character from the plain one, so a search for hello does not match the bold version, and screen readers may read each letter by name.',
      ],
      [
        'What are combining marks?',
        'Characters that attach to the letter before them, such as accents and the strikethrough or underline lines. Stripping them leaves the base letters.',
      ],
      [
        'Will it remove accents from real words?',
        'Yes, when the strip box is ticked, because accents are also combining marks. Untick it to keep café as it is.',
      ],
      [
        'Which styles does it recognise?',
        'Mathematical bold, italic and monospace letters and digits, full-width forms, circled letters, superscripts and the small capital letters. Emoji are left alone.',
      ],
    ],
    fields: [
      f.area('t', 'Fancy text', '𝗛𝗲𝗹𝗹𝗼 𝗪𝗼𝗿𝗹𝗱 ＦＵＬＬ ⓒⓘⓡⓒⓛⓔ', { rows: 4 }),
      f.check('strip', 'Strip combining marks (accents, strikethrough, underline)', true),
    ],
    run: (v) => {
      if (!v.t) return [msg('error', 'Paste some text to convert.')];
      const small: Record<string, string> = {};
      'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'.split('').forEach((c, i) => (small[c] = String.fromCharCode(97 + i)));
      let s = v.t
        .split('')
        .map((c) => small[c] ?? c)
        .join('');
      s = s.normalize('NFKD');
      if (v.strip === 'true') s = s.replace(/[̀-ͯ⃐-⃿]/g, '');
      s = s.normalize('NFC');
      return [out(s, 'Plain text', 4), stats(['Characters in', String([...v.t].length)], ['Characters out', String([...s].length)])];
    },
    checks: [
      { includes: ['Hello World FULL circle'] },
      { values: { t: 'ʜᴇʟʟᴏ' }, includes: ['hello'] },
      { values: { t: 'café' }, includes: ['cafe'] },
      { values: { t: 'café', strip: 'false' }, includes: ['café'] },
      { values: { t: '' }, includes: ['Paste some text'] },
    ],
    related: ['unicode-inspector', 'text-cleaner', 'leetspeak-converter'],
  }),
  TEXT({
    slug: 'tracking-parameter-remover',
    name: 'Tracking Parameter Remover',
    title: 'Tracking Parameter Remover: Clean UTM and Click ID Links',
    desc: 'Strip utm_ tags, fbclid, gclid and other tracking parameters from links, one URL per line, and keep the rest of the address intact.',
    lead: 'Paste one link per line to remove tracking parameters and get clean addresses.',
    about:
      'Links shared from newsletters and ads often carry long tails such as utm_source or fbclid that identify the campaign or the person who clicked. They are not needed to open the page, and they make links messy and less private to share. This tool removes the well-known tracking parameters and keeps every other parameter and the part after the hash exactly as it was.',
    steps: ['Paste your links, one per line.', 'Read the cleaned links.', 'Copy them to share.'],
    faq: [
      [
        'Which parameters are removed?',
        'Any that start with utm_, plus fbclid, gclid, gclsrc, dclid, msclkid, mc_cid, mc_eid, igshid, yclid, twclid, _hsenc, _hsmi and ref_src.',
      ],
      [
        'Could removing a parameter break a link?',
        'These parameters are used for measurement, so the page opens the same without them. Other parameters, such as an id or a page number, are never touched.',
      ],
      ['Is the fragment after the hash kept?', 'Yes. The part after the # stays in place, so a link that jumps to a section still jumps to it.'],
      [
        'Does it change anything else in the address?',
        'No. The tool edits the text of the query string only and leaves the domain, the path and the order of the other parameters as they were.',
      ],
    ],
    fields: [f.area('t', 'Links', 'https://example.com/page?id=7&utm_source=news&utm_medium=email&fbclid=abc123#top', { rows: 5 })],
    run: (v) => {
      const lines = v.t.split(/\r?\n/).filter((l) => l.trim() !== '');
      if (!lines.length) return [msg('error', 'Paste at least one link.')];
      const bad = /^(utm_[a-z0-9_]+|fbclid|gclid|gclsrc|dclid|msclkid|mc_cid|mc_eid|igshid|yclid|twclid|_hsenc|_hsmi|ref_src)$/i;
      let removed = 0;
      const cleaned = lines.map((raw) => {
        const link = raw.trim();
        const hashAt = link.indexOf('#');
        const frag = hashAt === -1 ? '' : link.slice(hashAt);
        const rest = hashAt === -1 ? link : link.slice(0, hashAt);
        const qAt = rest.indexOf('?');
        if (qAt === -1) return link;
        const keep = rest
          .slice(qAt + 1)
          .split('&')
          .filter((p) => {
            if (p === '') return false;
            const isBad = bad.test(p.split('=')[0]);
            if (isBad) removed++;
            return !isBad;
          });
        return `${rest.slice(0, qAt)}${keep.length ? `?${keep.join('&')}` : ''}${frag}`;
      });
      return [out(cleaned.join('\n'), 'Clean links', 5), stats(['Links', String(lines.length)], ['Parameters removed', String(removed)])];
    },
    checks: [
      { includes: ['https://example.com/page?id=7#top', 'Links: 1', 'Parameters removed: 3'] },
      { values: { t: 'https://a.com/?utm_campaign=x\nhttps://b.com/p' }, includes: ['https://a.com/\nhttps://b.com/p', 'Parameters removed: 1'] },
      { values: { t: '   ' }, includes: ['at least one link'] },
    ],
    related: ['utm-link-builder', 'url-parser', 'query-string-parser'],
  }),
];
