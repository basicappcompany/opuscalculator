import { f, msg, stats, text } from '../engine';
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
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const dateField = (name: string, label: string, value: string): ToolField => ({ name, label, type: 'date', default: value }) as ToolField;
const parseDate = (s: string): { y: number; m: number; d: number } | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1000) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, m: mo, d } : null;
};

export const TEXT_N = [
  TEXT({
    slug: 'repeated-word-finder',
    name: 'Repeated Word Finder',
    title: 'Repeated Word Finder: Catch Doubled Words Like "the the"',
    desc: 'Find words that are accidentally typed twice in a row, such as "is is" or "the the", with their position in the text. Free and private.',
    lead: 'Paste your writing and see every word that is repeated twice in a row.',
    about:
      'A doubled word is one of the most common typing slips, and the eye skips over it because the brain reads what it expects to see. The tool goes through your text word by word, ignoring case, and lists each place where a word is immediately followed by the same word. Some doubles are correct, such as had had or that that, so check each one before you delete it.',
    steps: ['Paste your text.', 'Read the list of doubled words.', 'Fix the ones that are mistakes.'],
    faq: [
      [
        'Are all doubled words mistakes?',
        'No. Phrases such as had had, that that and bye bye are correct. The tool lists them all, and you decide which ones to keep.',
      ],
      [
        'Does it catch repeats that are not next to each other?',
        'No. Only a word followed straight away by the same word is found. Repeating a word across a sentence is a style choice, not a typing slip.',
      ],
      ['Does capitalisation matter?', 'No. The and the count as the same word, so a doubled word that starts a sentence after a full stop is found as well.'],
      [
        'How is the position given?',
        'As the number of the second word counting from the start of the text, so you can find it quickly by counting or by searching.',
      ],
    ],
    fields: [f.area('t', 'Text', 'This is is a test', { rows: 5 })],
    run: (v) => {
      const w = v.t.match(/[\p{L}\p{N}']+/gu) ?? [];
      const hits: string[] = [];
      for (let i = 1; i < w.length; i++) if (w[i].toLowerCase() === w[i - 1].toLowerCase()) hits.push(`${w[i]} (word ${i + 1})`);
      return hits.length
        ? [stats(['Repeats found', String(hits.length)]), { kind: 'list', label: 'Doubled words', items: hits, copy: true }]
        : [msg('ok', 'No doubled words were found.')];
    },
    checks: [{ includes: ['Repeats found: 1', 'is (word 3)'] }, { values: { t: 'All fine here' }, includes: ['No doubled words'] }],
    related: ['word-counter', 'text-cleaner'],
  }),
  TEXT({
    slug: 'initials-maker',
    name: 'Initials Maker',
    title: 'Initials Maker: Get the Initials of a Name',
    desc: 'Turn full names into initials, with or without full stops, one name per line. Free, private and instant.',
    lead: 'Type one or more names and get their initials.',
    about:
      'Initials are the first letters of a name, used on forms, monograms, signatures and file labels. The tool takes the first letter of each word in a name, in capitals, and writes them with or without full stops. Put one name on each line to work through a list. Hyphenated names give an initial for each part, and small words such as van or de are treated like any other word.',
    steps: ['Type the names, one per line.', 'Choose the style.', 'Copy the initials.'],
    faq: [
      [
        'How are middle names handled?',
        'Every word in the name adds an initial, so John Ronald Reuel Tolkien gives four. Delete middle names from the input if you want only first and last.',
      ],
      [
        'What about hyphenated names?',
        'A hyphen counts as a break, so Anne-Marie Smith gives A.M.S. Remove the hyphen first if you want it treated as a single name.',
      ],
      [
        'Do particles such as van or de get an initial?',
        'Yes, because the tool cannot tell which words are particles. Delete them from the input if your style leaves them out.',
      ],
      [
        'Can I use it for a list?',
        'Yes. Put each name on its own line and the initials come back in the same order, one line each, ready to paste next to the originals.',
      ],
    ],
    fields: [
      f.area('t', 'Names (one per line)', 'John Ronald Reuel Tolkien', { rows: 4 }),
      f.select('style', 'Style', 'dots', [
        ['dots', 'With full stops (J.R.R.T.)'],
        ['plain', 'Without (JRRT)'],
      ]),
    ],
    run: (v) => [
      out(
        v.t
          .split(/\r?\n/)
          .map((l) => {
            const i = l
              .split(/[\s-]+/)
              .filter((x) => /\p{L}/u.test(x))
              .map((x) => (x.match(/\p{L}/u) as RegExpMatchArray)[0].toUpperCase());
            return v.style === 'dots' ? i.map((c) => `${c}.`).join('') : i.join('');
          })
          .join('\n'),
        'Initials',
        3,
      ),
    ],
    checks: [{ includes: ['J.R.R.T.'] }, { values: { style: 'plain' }, includes: ['JRRT'] }, { values: { t: 'Anne-Marie Smith' }, includes: ['A.M.S.'] }],
    related: ['acronym-maker', 'word-counter'],
  }),
  TEXT({
    slug: 'text-truncator',
    name: 'Text Truncator',
    title: 'Text Truncator: Shorten Text to a Length With an Ellipsis',
    desc: 'Cut a text down to a maximum number of characters at a word boundary and add an ellipsis. Free, private and instant.',
    lead: 'Shorten a text to fit a limit without cutting a word in half.',
    about:
      'Titles, previews and meta descriptions often have a character limit, and cutting in the middle of a word looks careless. The tool shortens your text so that the result, including a final ellipsis, fits within the limit. It cuts back to the last full word and adds the three-dot character. Text that already fits is returned as it is, and the length of the result is shown so you can check it.',
    steps: ['Paste your text.', 'Enter the maximum length.', 'Copy the shortened text.'],
    faq: [
      ['Does the ellipsis count toward the limit?', 'Yes. The ellipsis is one character, and the result including it never goes over the limit you set.'],
      [
        'What if a single word is longer than the limit?',
        'Then there is no space to cut at, so the word itself is cut to fit and the ellipsis is added at the end.',
      ],
      [
        'What are good lengths for search results?',
        'Titles of about 60 characters and descriptions of about 155 characters usually show in full, though the real cut-off depends on pixel width.',
      ],
      [
        'Is the text unchanged when it is short enough?',
        'Yes. If the text is already within the limit it is returned exactly as you typed it, with no ellipsis.',
      ],
    ],
    fields: [f.area('t', 'Text', 'The quick brown fox jumps', { rows: 4 }), f.num('n', 'Maximum length', 15, { min: 2, max: 5000, step: 1 })],
    run: (v) => {
      const n = Math.floor(num(v.n));
      if (!(n >= 2 && n <= 5000)) return [msg('error', 'Enter a limit from 2 to 5000.')];
      const s = v.t.trim();
      if ([...s].length <= n) return [out(s, 'Result', 3), stats(['Result length', String([...s].length)], ['Changed', 'No, already within the limit'])];
      const cut = [...s].slice(0, n - 1).join('');
      const i = cut.lastIndexOf(' ');
      const res = `${(i > 0 ? cut.slice(0, i) : cut).trimEnd()}…`;
      return [out(res, 'Result', 3), stats(['Result length', String([...res].length)], ['Changed', 'Yes'])];
    },
    checks: [
      { includes: ['The quick…', 'Result length: 10', 'Changed: Yes'] },
      { values: { n: '100' }, includes: ['Changed: No'] },
      { values: { n: '1' }, includes: ['2 to 5000'] },
    ],
    related: ['word-goal-tracker', 'post-length-checker'],
  }),
  TEXT({
    slug: 'bullet-list-formatter',
    name: 'Bullet List Formatter',
    title: 'Bullet List Formatter: Turn Lines Into a Bulleted or Numbered List',
    desc: 'Turn each line of text into a list item with a dash, an asterisk, a bullet or a number. Free, private and instant.',
    lead: 'Paste lines and choose a marker to turn them into a list.',
    about:
      'A plain column of lines becomes a list when each one gets a marker. Dashes and asterisks are the markers used in Markdown, the round bullet suits emails and documents, and numbers suit steps in order. The tool puts your chosen marker in front of every line that holds text and leaves blank lines out, so you get a tidy list ready to paste.',
    steps: ['Paste your lines.', 'Choose the marker.', 'Copy the list.'],
    faq: [
      [
        'Which marker works in Markdown?',
        'A dash or an asterisk followed by a space makes a bulleted list, and a number with a full stop makes a numbered one. The round bullet is plain text.',
      ],
      ['Are blank lines kept?', 'No. Lines with nothing on them are dropped, so the list has no empty items and the numbers run on without a gap.'],
      [
        'Can I reverse it?',
        'Use the find and replace tool to remove the markers, or the prefix and suffix tool in reverse, which strips leading text from every line.',
      ],
      [
        'When should I use numbers?',
        'When the order matters, such as the steps of a recipe or a set of instructions. Use bullets for items that have no particular order.',
      ],
    ],
    fields: [
      f.area('t', 'Lines', 'apples\npears', { rows: 5 }),
      f.select('m', 'Marker', '- ', [
        ['- ', 'Dash (-)'],
        ['* ', 'Asterisk (*)'],
        ['• ', 'Bullet (•)'],
        ['num', 'Numbers (1. 2. 3.)'],
      ]),
    ],
    run: (v) => {
      const lines = v.t
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (!lines.length) return [msg('info', 'Paste some lines.')];
      return [out(lines.map((l, i) => (v.m === 'num' ? `${i + 1}. ${l}` : `${v.m}${l}`)).join('\n'), 'List')];
    },
    checks: [
      { includes: ['- apples\n- pears'] },
      { values: { m: 'num' }, includes: ['1. apples\n2. pears'] },
      { values: { t: '' }, includes: ['Paste some lines'] },
    ],
    related: ['line-number-adder', 'prefix-suffix-adder'],
  }),
];

export const DEVELOPER_L = [
  DEV({
    slug: 'http-header-parser',
    name: 'HTTP Header Parser',
    title: 'HTTP Header Parser: Turn Raw Headers Into a Table',
    desc: 'Paste raw HTTP request or response headers and see each name and value in a table. Free, private and instant.',
    lead: 'Paste headers copied from your browser or from curl and read them as a table.',
    about:
      'Raw HTTP headers are lines of a name, a colon and a value. Copied from browser developer tools or from curl output, they are hard to scan when there are many. The tool splits each line at the first colon, so values that contain colons, such as dates and addresses, stay whole, and shows them as a table. A status line such as HTTP/1.1 200 OK at the top is skipped.',
    steps: ['Paste the raw headers.', 'Read the table of names and values.', 'Look for the header you are debugging.'],
    faq: [
      [
        'Why split at the first colon only?',
        'Values often contain colons, such as the time in a Date header or the port in a Host header, so only the first colon separates name from value.',
      ],
      [
        'Are header names case-sensitive?',
        'No. HTTP header names are case-insensitive, so Content-Type and content-type are the same header. HTTP/2 sends them in lower case.',
      ],
      [
        'What if a header appears twice?',
        'Both lines are shown as they are. Some headers, such as Set-Cookie, may legitimately appear several times in one response.',
      ],
      ['Does it send anything?', 'No. The text is parsed in your browser and never leaves the page, so headers that hold cookies or tokens stay private.'],
    ],
    fields: [f.area('t', 'Raw headers', 'Content-Type: text/html\nCache-Control: max-age=60', { rows: 6, mono: true })],
    run: (v) => {
      const lines = v.t
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !/^HTTP\/\S+\s+\d{3}/.test(l));
      if (!lines.length) return [msg('info', 'Paste some headers.')];
      const rows: string[][] = [];
      for (const [i, l] of lines.entries()) {
        const c = l.indexOf(':');
        if (c < 1) return [msg('error', `Line ${i + 1} has no colon: ${l}`)];
        rows.push([l.slice(0, c).trim(), l.slice(c + 1).trim()]);
      }
      return [stats(['Headers', String(rows.length)]), { kind: 'table', head: ['Name', 'Value'], rows }];
    },
    checks: [
      { includes: ['Headers: 2', 'Content-Type\ttext/html', 'Cache-Control\tmax-age=60'] },
      { values: { t: 'HTTP/1.1 200 OK\nDate: Mon, 07 Dec 2026 10:00:00 GMT' }, includes: ['Date\tMon, 07 Dec 2026 10:00:00 GMT'] },
      { values: { t: 'oops' }, includes: ['has no colon'] },
    ],
    related: ['cache-control-builder', 'http-status-codes'],
  }),
  DEV({
    slug: 'milliseconds-converter',
    name: 'Milliseconds Converter',
    title: 'Milliseconds Converter: Convert ms to Hours, Minutes and Seconds',
    desc: 'Convert a number of milliseconds into days, hours, minutes, seconds and milliseconds. Free, private and instant.',
    lead: 'Enter milliseconds to see them as a readable length of time.',
    about:
      'Programs measure time in milliseconds, thousandths of a second, in timers, response times, video positions and JavaScript dates. A big number such as 3,723,004 is hard to read, so the tool breaks it into days, hours, minutes, seconds and the milliseconds left over. That is 1 hour, 2 minutes, 3 seconds and 4 milliseconds. It also shows the total in seconds as a decimal.',
    steps: ['Enter the milliseconds.', 'Read the breakdown.', 'Use the seconds figure for timeouts and delays.'],
    faq: [
      ['How many milliseconds are in a second?', 'One thousand. A minute is 60,000, an hour is 3,600,000 and a day is 86,400,000 milliseconds.'],
      [
        'Why do programs use milliseconds?',
        'Whole seconds are too coarse for timing code and animations, while milliseconds are fine enough for most work without needing decimals.',
      ],
      [
        'Can I enter a decimal?',
        'No, whole milliseconds only. For finer times such as microseconds, divide by 1,000 first or use a tool that handles smaller units.',
      ],
      [
        'What about negative values?',
        'They are not accepted here, since a length of time cannot be negative. Enter the absolute value and treat the sign yourself.',
      ],
    ],
    fields: [f.num('ms', 'Milliseconds', 3723004, { min: 0, step: 1 })],
    run: (v) => {
      const n = num(v.ms);
      if (!Number.isInteger(n) || n < 0) return [msg('error', 'Enter a whole number of milliseconds, zero or more.')];
      const parts = [
        [Math.floor(n / 86400000), 'd'],
        [Math.floor(n / 3600000) % 24, 'h'],
        [Math.floor(n / 60000) % 60, 'min'],
        [Math.floor(n / 1000) % 60, 's'],
        [n % 1000, 'ms'],
      ] as const;
      const readable =
        parts
          .filter(([x]) => x > 0)
          .map(([x, u]) => `${x} ${u}`)
          .join(' ') || '0 ms';
      return [stats(['Readable', readable], ['Seconds', r4(n / 1000)])];
    },
    checks: [
      { includes: ['Readable: 1 h 2 min 3 s 4 ms', 'Seconds: 3723.004'] },
      { values: { ms: '0' }, includes: ['Readable: 0 ms'] },
      { values: { ms: '90000000' }, includes: ['Readable: 1 d 1 h'] },
      { values: { ms: '-5' }, includes: ['whole number'] },
    ],
    related: ['seconds-to-time', 'iso-duration-builder'],
  }),
  DEV({
    slug: 'email-syntax-checker',
    name: 'Email Syntax Checker',
    title: 'Email Syntax Checker: Does This Address Look Valid?',
    desc: 'Check that an email address has the right shape, with a local part, an at sign and a domain, and see its parts. Free and private.',
    lead: 'Type an email address to check its format.',
    about:
      'A valid-looking email address has a local part, one at sign and a domain with at least one dot and a top-level part. The tool checks that shape, rejects spaces and doubled dots, and enforces the length limits of 64 characters for the local part and 254 overall. It checks syntax only. It cannot tell whether the mailbox exists, which only a message to the address or a confirmation link can show.',
    steps: ['Type the email address.', 'Read whether it looks valid.', 'Fix any problem the tool names.'],
    faq: [
      [
        'Does a valid result mean the mailbox exists?',
        'No. It means the address is well formed. To know it can receive mail, send a confirmation message and ask the owner to click a link.',
      ],
      [
        'What makes an address invalid here?',
        'A missing or doubled at sign, spaces, two dots in a row, a missing dot in the domain or a part that is too long.',
      ],
      [
        'Are plus signs allowed?',
        'Yes. An address such as name+tag@example.com is valid and is used to sort mail, since the mail server delivers it to name@example.com.',
      ],
      ['Is the address stored?', 'No. It is checked in your browser and goes nowhere, so you can test real addresses without a record being kept.'],
    ],
    fields: [f.text('e', 'Email address', 'name@example.com')],
    run: (v) => {
      const e = v.e.trim();
      const at = e.lastIndexOf('@');
      const [local, domain] = [e.slice(0, at), e.slice(at + 1)];
      const ok =
        at > 0 &&
        !/\s/.test(e) &&
        e.indexOf('@') === at &&
        !e.includes('..') &&
        /^[^.][^@]*[^.]$|^[^.@]$/.test(local) &&
        local.length <= 64 &&
        e.length <= 254 &&
        /^[^.\s][^\s@]*\.[^\s@.]{2,}$/.test(domain) &&
        !domain.includes('..');
      return ok
        ? [stats(['Looks valid', 'Yes'], ['Local part', local], ['Domain', domain])]
        : [stats(['Looks valid', 'No']), msg('error', 'Check for spaces, a single @, a domain with a dot and no doubled dots.')];
    },
    checks: [
      { includes: ['Looks valid: Yes', 'Local part: name', 'Domain: example.com'] },
      { values: { e: 'bad@@example.com' }, includes: ['Looks valid: No'] },
      { values: { e: 'a b@example.com' }, includes: ['Looks valid: No'] },
      { values: { e: 'nodomain@x' }, includes: ['Looks valid: No'] },
    ],
    related: ['url-encoder', 'uuid-validator'],
  }),
];

export const DATA_K = [
  DATA({
    slug: 'trimmed-mean-calculator',
    name: 'Trimmed Mean Calculator',
    title: 'Trimmed Mean Calculator: Average Without the Extremes',
    desc: 'Work out a trimmed mean by dropping a percentage of the lowest and highest values before averaging. Free, private and instant.',
    lead: 'Paste numbers and choose how much to trim from each end.',
    about:
      'A trimmed mean drops a share of the smallest and largest values before taking the average, so a few extreme numbers cannot drag it far. Judges in sports scoring drop the highest and lowest marks for this reason. If you trim 20 percent from a list of five values, one is removed from each end. The tool shows the trimmed mean next to the ordinary mean so you can see the effect.',
    steps: ['Paste your numbers.', 'Enter the percentage to trim from each end.', 'Compare the trimmed and ordinary means.'],
    faq: [
      [
        'How many values are removed?',
        'The percentage of the count, rounded down, from each end. With five values and 20 percent, one goes from each end, leaving three.',
      ],
      [
        'Why use a trimmed mean?',
        'It resists outliers while still using most of the data. It sits between the ordinary mean, which they distort, and the median, which ignores most values.',
      ],
      [
        'What percentage should I trim?',
        'Five to twenty percent is common. At the maximum of 49 percent only the middle one or two values remain, close to the median.',
      ],
      [
        'What if too few values are left?',
        'Trimming too much from a short list would leave nothing, so the tool asks for a smaller percentage or more numbers.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '1 2 3 4 100', { rows: 3 }), f.num('p', 'Trim from each end (%)', 20, { min: 0, max: 49, step: 1 })],
    run: (v) => {
      const n = nums(v.n);
      const p = num(v.p);
      if (typeof n === 'string') return [msg('error', n)];
      if (!(p >= 0 && p <= 49)) return [msg('error', 'Trim 0 to 49 percent.')];
      const s = [...n].sort((a, b) => a - b);
      const k = Math.floor((s.length * p) / 100);
      const kept = s.slice(k, s.length - k);
      if (!kept.length) return [msg('info', 'Enter some numbers.')];
      return [
        stats(
          ['Trimmed mean', r4(kept.reduce((a, b) => a + b, 0) / kept.length)],
          ['Ordinary mean', r4(s.reduce((a, b) => a + b, 0) / s.length)],
          ['Values removed', String(2 * k)],
        ),
      ];
    },
    checks: [{ includes: ['Trimmed mean: 3', 'Ordinary mean: 22', 'Values removed: 2'] }, { values: { p: '60' }, includes: ['0 to 49'] }],
    related: ['number-list-statistics', 'outlier-detector'],
  }),
  DATA({
    slug: 'sum-and-product-calculator',
    name: 'Sum and Product Calculator',
    title: 'Sum and Product Calculator for a List of Numbers',
    desc: 'Add up and multiply a list of numbers, with the count and the average. Free, private and instant.',
    lead: 'Paste numbers and get their sum, product and count.',
    about:
      'The sum of a list is every number added together, and the product is every number multiplied. Both come up in homework, in checking totals and in probability, where the chance of independent events is a product. The tool reads numbers separated by spaces, commas or line breaks, and gives the sum, the product, the count and the average. Very large products are shown in scientific notation.',
    steps: ['Paste your numbers.', 'Read the sum and the product.', 'Copy the figure you need.'],
    faq: [
      [
        'How are the numbers separated?',
        'By spaces, commas, semicolons or line breaks, so you can paste a column from a spreadsheet and it is read straight away.',
      ],
      ['What happens with a zero?', 'It makes the product zero, since anything multiplied by zero is zero, but it leaves the sum unchanged.'],
      [
        'What is the product of an empty list?',
        'The tool needs at least one number. By convention an empty product is one and an empty sum is zero, but there is nothing useful to show.',
      ],
      [
        'Are decimals handled exactly?',
        'Results are shown to four decimal places. Binary arithmetic cannot store every decimal exactly, so tiny rounding differences are hidden by the rounding.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '2 3 4', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter some numbers.')];
      const sum = n.reduce((a, b) => a + b, 0);
      const prod = n.reduce((a, b) => a * b, 1);
      return [
        stats(
          ['Sum', r4(sum)],
          ['Product', Math.abs(prod) >= 1e15 ? prod.toExponential(4) : r4(prod)],
          ['Count', String(n.length)],
          ['Average', r4(sum / n.length)],
        ),
      ];
    },
    checks: [
      { includes: ['Sum: 9', 'Product: 24', 'Count: 3', 'Average: 3'] },
      { values: { n: '0.5 4' }, includes: ['Product: 2'] },
      { values: { n: '1,x' }, includes: ['is not a number'] },
    ],
    related: ['running-total-calculator', 'number-list-statistics'],
  }),
  DATA({
    slug: 'percent-of-total-table',
    name: 'Percent of Total Calculator',
    title: 'Percent of Total Calculator: Share of Each Value in a List',
    desc: 'Work out what percentage each number in a list is of the total. Free, private and instant.',
    lead: 'Paste numbers and see each one as a share of the whole.',
    about:
      'To find what share of a total a value is, divide it by the sum of all the values and multiply by 100. For 25, 25 and 50, the total is 100, so the shares are 25, 25 and 50 percent. The tool does this for every number in your list and shows the table with the total. It is useful for budgets, survey counts and sales by product. All the shares add up to 100 percent.',
    steps: ['Paste your numbers.', 'Read the total and the shares.', 'Copy the table.'],
    faq: [
      [
        'What if the shares do not add to exactly 100?',
        'Each is rounded to four decimal places, so very rarely the shares of a long list add to a hair under or over 100. The values themselves are exact.',
      ],
      ['Can I use negative numbers?', 'The tool needs all values zero or more, because a share of a total that includes negatives has no clear meaning.'],
      [
        'How do I turn the shares into a chart?',
        'Copy the table into a spreadsheet and make a pie or bar chart. A bar chart is usually easier to read when there are more than five or six items.',
      ],
      ['What if the total is zero?', 'Then every share would be a division by zero, so the tool asks for numbers that add up to more than zero.'],
    ],
    fields: [f.area('n', 'Numbers', '25 25 50', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.some((x) => x < 0)) return [msg('error', 'Every number must be zero or more.')];
      const t = n.reduce((a, b) => a + b, 0);
      if (!(t > 0)) return [msg('error', 'The numbers must add up to more than zero.')];
      return [stats(['Total', r4(t)]), { kind: 'table', head: ['Value', 'Share of total'], rows: n.map((x) => [String(x), `${r4((x / t) * 100)}%`]) }];
    },
    checks: [
      { includes: ['Total: 100', '25\t25%', '50\t50%'] },
      { values: { n: '0 0' }, includes: ['more than zero'] },
      { values: { n: '-1 5' }, includes: ['zero or more'] },
    ],
    related: ['frequency-table-maker', 'running-total-calculator'],
  }),
];

export const SECURITY_K = [
  SECURITY({
    slug: 'iban-checker',
    name: 'IBAN Checker',
    title: 'IBAN Checker: Validate the Checksum of a Bank Account Number',
    desc: 'Check whether an IBAN has a correct structure and passes the mod 97 checksum. Free, private and instant.',
    lead: 'Type or paste an IBAN, with or without spaces, to check whether its checksum is correct.',
    about:
      'An International Bank Account Number begins with a two-letter country code and two check digits, followed by the national account details. To check it, the first four characters move to the end, letters are replaced by numbers from 10 to 35, and the resulting number divided by 97 must leave a remainder of 1. The test catches typing errors. It cannot tell whether an account exists or who owns it, so confirm payee details separately.',
    steps: ['Type or paste the IBAN, spaces allowed.', 'Read whether the checksum passes.', 'Re-check the digits if it fails.'],
    faq: [
      [
        'Does a pass mean the account exists?',
        'No. It means the number is consistent, so a typing slip is unlikely. Only the bank can confirm an account, and a payment service may check the name too.',
      ],
      ['How long is an IBAN?', 'From 15 to 34 characters, depending on the country. A UK IBAN has 22 and a German one 22, while a Norwegian one has only 15.'],
      [
        'Are spaces and capitals important?',
        'No. Spaces are ignored, and letters can be in either case. Spaces are only printed in groups of four to make the number easier to read.',
      ],
      [
        'Is the number sent anywhere?',
        'No. The sum is worked out in your browser, and nothing is stored or transmitted, though you should still be careful with account details.',
      ],
    ],
    fields: [f.text('i', 'IBAN', 'GB82 WEST 1234 5698 7654 32')],
    run: (v) => {
      const s = v.i.replace(/\s+/g, '').toUpperCase();
      if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s))
        return [msg('error', 'An IBAN starts with two letters and two digits and has 15 to 34 characters in all.')];
      let rem = 0;
      for (const c of s.slice(4) + s.slice(0, 4)) for (const d of /\d/.test(c) ? c : String(c.charCodeAt(0) - 55)) rem = (rem * 10 + Number(d)) % 97;
      return [stats(['Valid checksum', rem === 1 ? 'Yes' : 'No'], ['Country code', s.slice(0, 2)], ['Length', String(s.length)])];
    },
    checks: [
      { includes: ['Valid checksum: Yes', 'Country code: GB', 'Length: 22'] },
      { values: { i: 'GB82WEST12345698765433' }, includes: ['Valid checksum: No'] },
      { values: { i: '123' }, includes: ['starts with two letters'] },
    ],
    related: ['luhn-checker', 'isbn-13-checker'],
  }),
  SECURITY({
    slug: 'isbn-13-checker',
    name: 'ISBN-13 Checker',
    title: 'ISBN-13 Checker: Validate a Book Number and Its Check Digit',
    desc: 'Check whether a 13-digit ISBN has a correct check digit and see which digit it should be. Free, private and instant.',
    lead: 'Type an ISBN-13 to check its last digit.',
    about:
      'The 13-digit ISBN identifies a book edition. Its last digit is a check digit worked out from the other twelve: they are multiplied alternately by 1 and 3, added, and the check digit brings the total up to a multiple of 10. The tool recalculates it and compares. Hyphens and spaces are ignored. A correct check digit shows the number is well formed, not that the book exists.',
    steps: ['Type the ISBN, hyphens allowed.', 'Read whether the check digit is correct.', 'Use the expected digit to fix a typo.'],
    faq: [
      [
        'How is the check digit worked out?',
        'Multiply the first twelve digits alternately by 1 and 3, add them up, and the check digit is what you add to reach the next multiple of 10.',
      ],
      [
        'What about ISBN-10?',
        'Older ten-digit ISBNs use a different weighting with a total divided by 11. This tool handles the 13-digit form only, which is standard since 2007.',
      ],
      [
        'Why do ISBNs start with 978 or 979?',
        'Those prefixes mark the number as part of the book industry within the barcode system, so the ISBN doubles as a product barcode.',
      ],
      [
        'Can it find a book by its number?',
        'No. It only checks the arithmetic. Look the number up in a library catalogue or a bookseller to see which book it belongs to.',
      ],
    ],
    fields: [f.text('n', 'ISBN-13', '978-0-306-40615-7')],
    run: (v) => {
      const d = v.n.replace(/[\s-]/g, '');
      if (!/^\d{13}$/.test(d)) return [msg('error', 'An ISBN-13 has exactly 13 digits.')];
      const sum12 = [...d.slice(0, 12)].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
      const exp = (10 - (sum12 % 10)) % 10;
      return [stats(['Valid check digit', exp === Number(d[12]) ? 'Yes' : 'No'], ['Expected check digit', String(exp)])];
    },
    checks: [
      { includes: ['Valid check digit: Yes', 'Expected check digit: 7'] },
      { values: { n: '9780306406158' }, includes: ['Valid check digit: No', 'Expected check digit: 7'] },
      { values: { n: '12' }, includes: ['exactly 13 digits'] },
    ],
    related: ['luhn-checker', 'iban-checker'],
  }),
];

export const TIME_K = [
  TIME({
    slug: 'age-on-date-calculator',
    name: 'Age on a Date Calculator',
    title: 'Age on a Date Calculator: Years, Months and Days Between Two Dates',
    desc: "Work out a person's age in years, months and days on any date, past or future. Free, private and instant.",
    lead: 'Enter a birth date and a second date to see the age on that day.',
    about:
      'The age on a given day is the number of whole years, then whole months and days, from the birth date. Counting back to the same day each month, the tool borrows from the month before the target date when the day of the month is smaller, which is the usual way to count. A person born on 29 February has their birthday on 28 February or 1 March in other years, and the tool counts the months from the 29th as far as it can.',
    steps: ['Pick the birth date.', 'Pick the date to measure the age on.', 'Read the age in years, months and days.'],
    faq: [
      ['Can I use a date in the future?', 'Yes. Enter any later date to see how old someone will be on it, for example on a wedding day or a retirement date.'],
      [
        'How are months of different length handled?',
        'When the day of the month is smaller than the birth day, the tool borrows the length of the month before the target date, a standard way to count.',
      ],
      [
        'What about a leap day birthday?',
        'In years that have no 29 February the birthday is usually taken as 28 February or 1 March, depending on the law, so the age on those days may differ by one day between systems.',
      ],
      [
        'Why does the total in days matter?',
        'Some contracts, medical doses and records are set in days. The total shows exactly how many days have passed, which is easier to compare than years and months.',
      ],
    ],
    fields: [dateField('b', 'Birth date', '2000-02-29'), dateField('d', 'Age on', '2026-12-07')],
    run: (v) => {
      const [b, d] = [parseDate(v.b), parseDate(v.d)];
      if (!b || !d) return [msg('error', 'Pick two valid dates, with years from 1000.')];
      const bt = Date.UTC(b.y, b.m - 1, b.d);
      const dt = Date.UTC(d.y, d.m - 1, d.d);
      if (dt < bt) return [msg('error', 'The second date must not be before the birth date.')];
      let y = d.y - b.y;
      let m = d.m - b.m;
      let day = d.d - b.d;
      if (day < 0) {
        m--;
        day += new Date(Date.UTC(d.y, d.m - 1, 0)).getUTCDate();
      }
      if (m < 0) {
        y--;
        m += 12;
      }
      return [stats(['Age', `${y} years, ${m} months, ${day} days`], ['Total days', String(Math.round((dt - bt) / 86400000))])];
    },
    checks: [
      { includes: ['Age: 26 years, 9 months, 8 days', 'Total days: 9778'] },
      { values: { b: '2026-12-07' }, includes: ['Age: 0 years, 0 months, 0 days'] },
      { values: { b: '2030-01-01' }, includes: ['must not be before'] },
    ],
    related: ['weeks-between-dates', 'weekday-finder'],
  }),
  TIME({
    slug: 'time-duration-adder',
    name: 'Time Duration Adder',
    title: 'Time Duration Adder: Add Up Hours and Minutes',
    desc: 'Add a list of durations written as hours and minutes, such as 1:30 and 2:45, and get the total. Free, private and instant.',
    lead: 'Paste durations, one per line, and get their total.',
    about:
      'Adding times is awkward because minutes run to 60 and not to 100. Timesheets, project logs and training diaries are full of durations like 1:30 and 2:45 that need adding up. The tool reads each line as hours and minutes, adds them all and gives the total in hours and minutes, in total minutes and as a decimal number of hours for billing. Minutes must be from 00 to 59.',
    steps: ['Enter one duration per line, as hours:minutes.', 'Read the total.', 'Use the decimal figure for invoices.'],
    faq: [
      ['What format do I enter?', 'Hours, a colon and two digits of minutes, such as 2:05. The hours can be any size, so 40:15 is fine for a week of work.'],
      [
        'Why is the decimal different from the minutes?',
        'Because the decimal shows the total as a fraction of an hour. Four hours fifteen is 4.25, since fifteen minutes is a quarter of an hour.',
      ],
      ['Can I add more than a day?', 'Yes. The total is written in hours with no limit, so 30 hours is shown as 30:00 and not turned into days.'],
      ['What happens with a line in the wrong format?', 'The tool shows which line it could not read, so you can fix the minutes or the colon and try again.'],
    ],
    fields: [f.area('t', 'Durations (h:mm, one per line)', '1:30\n2:45', { rows: 5, mono: true })],
    run: (v) => {
      const lines = v.t
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (!lines.length) return [msg('info', 'Enter at least one duration.')];
      let total = 0;
      for (const [i, l] of lines.entries()) {
        const m = /^(\d+):([0-5]\d)$/.exec(l);
        if (!m) return [msg('error', `Line ${i + 1} is not in hours:minutes form: ${l}`)];
        total += Number(m[1]) * 60 + Number(m[2]);
      }
      return [
        stats(
          ['Total', `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`],
          ['Total minutes', String(total)],
          ['Decimal hours', r4(total / 60)],
        ),
      ];
    },
    checks: [{ includes: ['Total: 4:15', 'Total minutes: 255', 'Decimal hours: 4.25'] }, { values: { t: '1:75' }, includes: ['not in hours:minutes form'] }],
    related: ['decimal-hours-converter', 'hourly-to-annual-salary'],
  }),
];

export const DESIGN_K = [
  DESIGN({
    slug: 'alpha-hex-code-table',
    name: 'Alpha Hex Code Table',
    title: 'Alpha Hex Code Table: Opacity Percent to Two-Digit Hex',
    desc: 'Convert an opacity percentage to the two-digit hex alpha code used in 8-digit hex colours, with a table for every 10 percent. Free and instant.',
    lead: 'Enter an opacity percentage to get the hex code to add to a colour.',
    about:
      'Eight-digit hex colours such as #FF000080 add two hex digits at the end for the alpha channel, where 00 is fully transparent and FF is fully opaque. To find the code for a percentage, multiply 255 by the percentage, divide by 100 and write the result in hex, so 50 percent is 128, or 80. The tool gives the code for any percentage and a table for every ten percent that you can copy.',
    steps: ['Enter the opacity percentage.', 'Read the two-digit hex code.', 'Add it to the end of a six-digit colour.'],
    faq: [
      [
        'Where does the alpha code go?',
        'At the end of the colour, so #FF0000 at 50 percent becomes #FF000080. Some tools and older browsers expect it first, in an ARGB form, so check your target.',
      ],
      [
        'Why is 50 percent 80 and not 7F?',
        'Half of 255 is 127.5, which rounds up to 128, or 80 in hex. Some tools round down to 7F, a difference nobody can see.',
      ],
      [
        'Is this the same as the CSS opacity property?',
        'It has the same effect on one colour, but opacity applies to a whole element and its children, while an alpha channel affects only that colour.',
      ],
      ['Do all browsers support 8-digit hex?', 'Current browsers do. Very old ones need rgba, so use the rgba form if you must support them.'],
    ],
    fields: [f.num('p', 'Opacity (%)', 50, { min: 0, max: 100, step: 1 })],
    run: (v) => {
      const p = num(v.p);
      if (!(p >= 0 && p <= 100)) return [msg('error', 'Enter an opacity from 0 to 100.')];
      const hex = (x: number): string =>
        Math.round((255 * x) / 100)
          .toString(16)
          .toUpperCase()
          .padStart(2, '0');
      return [
        stats(['Hex alpha value', hex(p)]),
        { kind: 'table', head: ['Opacity %', 'Hex'], rows: Array.from({ length: 11 }, (_x, i) => [String(i * 10), hex(i * 10)]) },
      ];
    },
    checks: [{ includes: ['Hex alpha value: 80', '30\t4D', '100\tFF', '0\t00', '90\tE6'] }, { values: { p: '101' }, includes: ['0 to 100'] }],
    related: ['alpha-to-solid-color', 'color-converter'],
  }),
];

export const BUSINESS_J = [
  BUSINESS({
    slug: 'payback-period-calculator',
    name: 'Payback Period Calculator',
    title: 'Payback Period Calculator: How Long to Recover the Cost?',
    desc: 'Work out how many years and months it takes for an investment to pay for itself from the cost and the yearly cash flow. Free and instant.',
    lead: 'Enter what you spend and what it returns each year to see when you break even.',
    about:
      'The payback period is the time an investment takes to earn back its cost. With a steady yearly return it is the cost divided by that return, so 10,000 that brings in 2,500 a year pays back in four years. It is a quick test for equipment, solar panels or a new product. It ignores what happens after payback and the time value of money, so use it alongside other measures.',
    steps: ['Enter the up-front cost.', 'Enter the net cash gained each year.', 'Read the payback time.'],
    faq: [
      [
        'What is a good payback period?',
        'It depends on the project and your appetite for risk. Many businesses look for one to three years on equipment, while solar panels can take much longer.',
      ],
      [
        'Does it consider the time value of money?',
        'No. A simple payback treats money now and later as equal. A discounted payback period adjusts for interest and gives a longer time.',
      ],
      [
        'What counts as the yearly cash flow?',
        'The extra money you gain each year after running costs, such as savings on bills or new profit, not the gross sales alone.',
      ],
      [
        'What if the cash flow changes each year?',
        'This tool assumes a steady amount. For uneven flows, add the yearly amounts one by one until the total reaches the cost.',
      ],
    ],
    fields: [f.num('c', 'Up-front cost ($)', 10000, { min: 0.01, step: 100 }), f.num('cf', 'Net cash flow per year ($)', 2500, { min: 0.01, step: 100 })],
    run: (v) => {
      const [c, cf] = [num(v.c), num(v.cf)];
      if (!(c > 0) || !(cf > 0)) return [msg('error', 'Enter a cost and a yearly cash flow above zero.')];
      const y = c / cf;
      return [stats(['Payback period', `${r4(y)} years`], ['In months', r4(y * 12)], ['Cost', `$${money(c)}`])];
    },
    checks: [{ includes: ['Payback period: 4 years', 'In months: 48', 'Cost: $10,000.00'] }, { values: { cf: '0' }, includes: ['above zero'] }],
    related: ['roi-quick-calculator', 'break-even-calculator'],
  }),
  BUSINESS({
    slug: 'cagr-calculator',
    name: 'CAGR Calculator',
    title: 'CAGR Calculator: Compound Annual Growth Rate',
    desc: 'Work out the compound annual growth rate from a starting value, an ending value and the number of years. Free, private and instant.',
    lead: 'Enter a start value, an end value and the years between to get the yearly growth rate.',
    about:
      'The compound annual growth rate is the steady yearly rate that would take a value from its start to its end over a number of years. It is the ending value divided by the starting value, raised to the power of one over the years, minus one. A value that doubles in ten years grows at about 7.18 percent a year. It smooths out ups and downs, so it hides the real swings along the way.',
    steps: ['Enter the starting value.', 'Enter the ending value and the number of years.', 'Read the annual growth rate.'],
    faq: [
      [
        'How is CAGR different from the average return?',
        'The simple average adds yearly changes and divides, which overstates growth when values swing. CAGR gives the single steady rate that matches the end result.',
      ],
      [
        'Does CAGR show the risk?',
        'No. Two investments can have the same CAGR with very different ups and downs along the way. It describes the journey as a smooth line.',
      ],
      ['Can CAGR be negative?', 'Yes. If the ending value is below the start, the rate is negative, showing the steady yearly rate of loss.'],
      ['Is this advice?', 'No. It is a calculation for figures you supply. Past growth does not predict future results, so seek advice before investing.'],
    ],
    fields: [
      f.num('s', 'Starting value ($)', 1000, { min: 0.01, step: 10 }),
      f.num('e', 'Ending value ($)', 2000, { min: 0.01, step: 10 }),
      f.num('y', 'Years', 10, { min: 0.01, step: 1 }),
    ],
    run: (v) => {
      const [s, e, y] = [num(v.s), num(v.e), num(v.y)];
      if (!(s > 0) || !(e > 0) || !(y > 0)) return [msg('error', 'Enter values above zero.')];
      return [stats(['CAGR', `${r4(((e / s) ** (1 / y) - 1) * 100)}%`], ['Total growth', `${r4(((e - s) / s) * 100)}%`])];
    },
    checks: [
      { includes: ['CAGR: 7.1773%', 'Total growth: 100%'] },
      { values: { e: '1000' }, includes: ['CAGR: 0%'] },
      { values: { y: '0' }, includes: ['above zero'] },
    ],
    related: ['roi-quick-calculator', 'payback-period-calculator'],
  }),
];

export const FILES_J = [
  FILES({
    slug: 'megapixel-calculator',
    name: 'Megapixel Calculator',
    title: 'Megapixel Calculator: Image Size in MP and Print Size',
    desc: 'Work out the megapixels of an image from its width and height in pixels, and how large it prints at a given resolution. Free and instant.',
    lead: 'Enter the pixel size of a photo to see its megapixels and its print size.',
    about:
      'A megapixel is a million pixels. Multiply the width by the height in pixels and divide by a million to get the figure quoted for cameras. A 4000 by 3000 photo is 12 megapixels. Dividing each side by the print resolution in dots per inch gives the size it can print at without looking soft: at 300 dpi, a good standard for photographs, the same photo prints at about 13.3 by 10 inches.',
    steps: ['Enter the width and height in pixels.', 'Enter the print resolution in dpi.', 'Read the megapixels and print size.'],
    faq: [
      [
        'How many megapixels do I need?',
        'For a screen, a couple of megapixels is plenty. For a 10 by 8 inch print at 300 dpi you need about 7, and bigger prints need more.',
      ],
      [
        'What resolution should I print at?',
        'Three hundred dots per inch gives a sharp photo at reading distance. Posters viewed from far away look fine at 150 or even less.',
      ],
      [
        'Do more megapixels always mean a better picture?',
        'No. Lens quality, sensor size and light matter as much. Beyond a certain point extra pixels add file size but little visible detail.',
      ],
      [
        'How do I convert the print size to centimetres?',
        'Multiply the inches by 2.54. The tool shows both so that you can match the sizes of paper and frames in either unit.',
      ],
    ],
    fields: [
      f.num('w', 'Width (px)', 4000, { min: 1, step: 1 }),
      f.num('h', 'Height (px)', 3000, { min: 1, step: 1 }),
      f.num('dpi', 'Print resolution (dpi)', 300, { min: 1, max: 1200, step: 1 }),
    ],
    run: (v) => {
      const [w, h, d] = [num(v.w), num(v.h), num(v.dpi)];
      if (!(w > 0) || !(h > 0) || !(d > 0)) return [msg('error', 'Enter sizes above zero.')];
      return [
        stats(
          ['Megapixels', `${r4((w * h) / 1e6)} MP`],
          [`Print size at ${d} dpi`, `${r4(w / d)} x ${r4(h / d)} in`],
          ['In centimetres', `${r4((w / d) * 2.54)} x ${r4((h / d) * 2.54)} cm`],
        ),
      ];
    },
    checks: [
      { includes: ['Megapixels: 12 MP', 'Print size at 300 dpi: 13.3333 x 10 in', 'In centimetres: 33.8667 x 25.4 cm'] },
      { values: { dpi: '0' }, includes: ['above zero'] },
    ],
    related: ['resize-dimensions-calculator', 'photo-storage-estimator'],
  }),
];
