import { f, isOn, msg, stats, text } from '../engine';
import type { Block, ToolField } from '../types';
import { makeTool } from './tool-helper';

const DEV = makeTool('developer');
const TEXT = makeTool('text');
const TIME = makeTool('time');
const DESIGN = makeTool('design');
const SECURITY = makeTool('security');
const GEN = makeTool('generators');
const FILES = makeTool('files');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const dateField = (name: string, label: string, def: string): ToolField => ({ name, label, type: 'date', default: def });
const hex2 = (n: number): string => Math.round(n).toString(16).padStart(2, '0');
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
  if (!d) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === x ? ((y - z) / d + (y < z ? 6 : 0)) * 60 : mx === y ? ((z - x) / d + 2) * 60 : ((x - y) / d + 4) * 60;
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
};
const fromHsl = (h: number, s: number, l: number): number[] => {
  const k = (n: number): number => (n + h / 30) % 12;
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  return [0, 8, 4].map((n) => Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))));
};

export const DEVELOPER_D = [
  DEV({
    slug: 'sql-in-clause-builder',
    name: 'SQL IN Clause Builder',
    title: 'SQL IN Clause Builder: Turn a List Into a Query Fragment',
    desc: 'Turn a list of values into a SQL IN (...) clause with quotes escaped, for text or numbers. Free, private and instant, nothing is uploaded.',
    lead: 'Paste a list of IDs or names and get a ready IN clause.',
    about:
      'Each non-empty line becomes one value in an IN list. Text values are wrapped in single quotes with any quote inside doubled, which is the standard SQL way to escape it, and numbers are left bare. Duplicates can be removed. Use parameterised queries in application code; this tool is for quick one-off queries and reports.',
    steps: ['Paste one value per line.', 'Choose text or numbers.', 'Copy the clause.'],
    faq: [
      [
        'How are quotes escaped?',
        "A single quote inside a text value is doubled, so O'Neil becomes 'O''Neil'. This is the standard SQL rule used by all the major databases.",
      ],
      [
        'Is this safe for application code?',
        'No. In code, always use parameterised queries so the database handles values safely. This tool is meant for ad hoc queries you run by hand.',
      ],
      [
        'Is there a limit on the list size?',
        'Some databases limit an IN list, for example Oracle allows 1,000 items. For very long lists use a temporary table and a join instead.',
      ],
      [
        'Can I use it for numbers?',
        'Yes. Choose numbers and the values are written without quotes. A line that is not a number is reported so a typo does not slip through.',
      ],
    ],
    fields: [
      f.area('v', 'Values (one per line)', "alice\nbob\nO'Neil", { rows: 5 }),
      f.select('type', 'Values are', 'text', [
        ['text', 'Text'],
        ['number', 'Numbers'],
      ]),
      f.check('dedupe', 'Remove duplicates', true),
    ],
    run: (v) => {
      let l = v.v
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      if (isOn(v.dedupe)) l = [...new Set(l)];
      if (!l.length) return [msg('info', 'Paste some values.')];
      if (v.type === 'number') {
        const bad = l.find((x) => !/^-?\d+(\.\d+)?$/.test(x));
        if (bad) return [msg('error', `"${bad}" is not a number.`)];
        return [out(`IN (${l.join(', ')})`, 'SQL')];
      }
      return [out(`IN (${l.map((x) => `'${x.replace(/'/g, "''")}'`).join(', ')})`, 'SQL')];
    },
    checks: [
      { includes: ["IN ('alice', 'bob', 'O''Neil')"] },
      { values: { v: '1\n2\n2\n3', type: 'number' }, includes: ['IN (1, 2, 3)'] },
      { values: { v: '1\nx', type: 'number' }, includes: ['"x" is not a number'] },
    ],
    related: ['sql-formatter', 'lines-to-json-array'],
  }),
  DEV({
    slug: 'duration-iso8601',
    name: 'ISO 8601 Duration Converter',
    title: 'ISO 8601 Duration Converter: PT1H30M to Seconds and Back',
    desc: 'Convert ISO 8601 durations such as P1DT2H30M to days, hours, minutes and total seconds, or build one from parts. Free and instant.',
    lead: 'Read an ISO 8601 duration string, or build one from days, hours, minutes and seconds.',
    about:
      'An ISO 8601 duration starts with P, then periods in days, then a T and time parts, such as P1DT2H30M for one day, two hours and thirty minutes. APIs and calendars use it for lengths of time. Enter one to see the parts and the total in seconds, or fill in the parts to get the string. Years and months are not fixed lengths, so only days and below are supported.',
    steps: ['Choose to parse or build.', 'Enter the duration or its parts.', 'Copy the result.'],
    faq: [
      [
        'What does the T mean?',
        'It separates the date part from the time part. PT5M is five minutes and P5M would be five months, so the T matters a great deal.',
      ],
      [
        'Why are years and months not supported?',
        'They vary in length. A month can be 28 to 31 days, so they cannot be turned into a fixed number of seconds without a start date.',
      ],
      ['Where are these used?', 'In video metadata, calendar events, schema.org markup, API responses and cooking times. YouTube durations are of this form.'],
      [
        'Can parts be decimals?',
        'The standard allows a decimal on the smallest part, such as PT0.5S. This tool accepts whole numbers for days, hours and minutes and a decimal for seconds.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'parse', [
        ['parse', 'Read a duration'],
        ['build', 'Build a duration'],
      ]),
      f.text('iso', 'ISO 8601 duration', 'P1DT2H30M'),
      f.num('d', 'Days', 0, { min: 0, step: 1 }),
      f.num('h', 'Hours', 0, { min: 0, step: 1 }),
      f.num('m', 'Minutes', 0, { min: 0, step: 1 }),
      f.num('s', 'Seconds', 0, { min: 0, step: 1 }),
    ],
    run: (v) => {
      if (v.mode === 'build') {
        const [d, h, m, s] = [num(v.d), num(v.h), num(v.m), num(v.s)];
        if (![d, h, m, s].every((x) => x >= 0)) return [msg('error', 'Enter whole numbers of zero or more.')];
        const t = `${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s ? `${s}S` : ''}`;
        return [out(d || t ? `P${d ? `${d}D` : ''}${t ? `T${t}` : ''}` : 'PT0S', 'ISO 8601', 2)];
      }
      const mt = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(v.iso.trim().toUpperCase());
      if (!mt || v.iso.trim().length < 3 || /T$/i.test(v.iso.trim()))
        return [msg('error', 'Write a duration like P1DT2H30M or PT45S. Years, months and weeks are not supported.')];
      const [d, h, m, s] = [num(mt[1] ?? '0'), num(mt[2] ?? '0'), num(mt[3] ?? '0'), num(mt[4] ?? '0')];
      return [
        stats(
          ['Days', String(d)],
          ['Hours', String(h)],
          ['Minutes', String(m)],
          ['Seconds', String(s)],
          ['Total seconds', String(d * 86400 + h * 3600 + m * 60 + s)],
        ),
      ];
    },
    checks: [
      { includes: ['Days: 1', 'Hours: 2', 'Minutes: 30', 'Total seconds: 95400'] },
      { values: { mode: 'build', d: '1', h: '2', m: '30' }, includes: ['P1DT2H30M'] },
      { values: { iso: 'P1Y' }, includes: ['not supported'] },
    ],
    related: ['unix-timestamp', 'duration-converter'],
  }),
  DEV({
    slug: 'json-path-finder',
    name: 'JSON Path Finder',
    title: 'JSON Path Finder: List Every Path in a JSON Document',
    desc: 'List every path and value in a JSON document, such as user.address.city, to help you write queries and code. Free, private and instant.',
    lead: 'Paste JSON and see the path to every value inside it.',
    about:
      'The document is walked from top to bottom and each value is listed with its path, using dots for object keys and square brackets for array positions, such as orders[0].id. It helps when you need the exact path for a query tool, a spreadsheet import or code. Large documents are cut off after 500 lines to keep the page fast.',
    steps: ['Paste your JSON.', 'Read the list of paths and values.', 'Copy the path you need.'],
    faq: [
      [
        'What format are the paths in?',
        'Dots between object keys and a number in square brackets for an array item, such as address.city or tags[1]. This is the common style in many tools.',
      ],
      [
        'What about keys with dots or spaces?',
        'Keys that are not simple names are written in square brackets with quotes, such as ["first name"], so the path is unambiguous.',
      ],
      ['Are empty objects and arrays listed?', 'Yes, as a value of {} or [], so you can see that the key exists even though nothing is inside.'],
      ['Is there a size limit?', 'The list stops at 500 paths and says so. For huge files, use a command line tool such as jq.'],
    ],
    fields: [f.area('json', 'JSON', '{"name":"Ana","address":{"city":"Lisbon"},"tags":["a","b"],"first name":"A"}', { rows: 6, mono: true })],
    run: (v) => {
      let data: unknown;
      try {
        data = JSON.parse(v.json);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const rows: string[][] = [];
      const walk = (x: unknown, p: string): void => {
        if (rows.length >= 500) return;
        if (Array.isArray(x) && x.length) x.forEach((y, i) => walk(y, `${p}[${i}]`));
        else if (x && typeof x === 'object' && Object.keys(x).length)
          for (const [k, y] of Object.entries(x)) walk(y, /^[A-Za-z_$][\w$]*$/.test(k) ? (p ? `${p}.${k}` : k) : `${p}[${JSON.stringify(k)}]`);
        else rows.push([p || '(root)', Array.isArray(x) ? '[]' : x && typeof x === 'object' ? '{}' : JSON.stringify(x)]);
      };
      walk(data, '');
      return [{ kind: 'table', head: ['Path', 'Value'], rows }, ...(rows.length >= 500 ? [msg('info', 'Stopped after 500 paths.')] : [])];
    },
    checks: [
      { includes: ['name\t"Ana"', 'address.city\t"Lisbon"', 'tags[1]\t"b"', '["first name"]\t"A"'] },
      { values: { json: '{"a":{},"b":[]}' }, includes: ['a\t{}', 'b\t[]'] },
      { values: { json: '[' }, includes: ['Not valid JSON'] },
    ],
    related: ['json-formatter', 'json-to-typescript'],
  }),
  DEV({
    slug: 'regex-cheat-sheet',
    name: 'Regex Cheat Sheet',
    title: 'Regex Cheat Sheet: Common Patterns and Symbols',
    desc: 'A searchable cheat sheet of regular expression symbols and ready patterns for email, dates, numbers and more. Free and instant.',
    lead: 'Look up what a regex symbol means, or find a pattern for a common job.',
    about:
      'Regular expressions describe text patterns with a small set of symbols: a dot for any character, a star for repeats, square brackets for sets and parentheses for groups. This sheet lists the symbols with their meanings and a few ready patterns. Type in the search box to narrow the list, then test your pattern in the regex tester.',
    steps: ['Type a word or symbol in the search box.', 'Read the matching rows.', 'Test the pattern in the regex tester.'],
    faq: [
      ['What does the dot do?', 'It matches any single character except a line break. To match an actual dot, write a backslash before it.'],
      [
        'What is the difference between * and +?',
        'A star matches zero or more of the item before it and a plus matches one or more. So a* matches an empty string but a+ does not.',
      ],
      [
        'What are greedy and lazy matches?',
        'A greedy match takes as much text as it can. Adding a question mark after the repeat makes it lazy, taking as little as possible.',
      ],
      [
        'Can one email pattern be perfect?',
        'No. The full email standard is far too complex for a short pattern. The one listed is a practical check that catches most typing mistakes.',
      ],
    ],
    fields: [f.text('q', 'Search', '', { hint: 'For example digit, email or group' })],
    run: (v) => {
      const rows: [string, string][] = [
        ['.', 'Any single character except a line break'],
        ['\\d', 'A digit, 0 to 9'],
        ['\\w', 'A letter, digit or underscore'],
        ['\\s', 'A space, tab or line break'],
        ['^', 'Start of the text or line'],
        ['$', 'End of the text or line'],
        ['*', 'Zero or more of the previous item'],
        ['+', 'One or more of the previous item'],
        ['?', 'Zero or one of the previous item, or makes a repeat lazy'],
        ['{3}', 'Exactly three of the previous item'],
        ['[abc]', 'Any one of a, b or c'],
        ['[^abc]', 'Any character except a, b or c'],
        ['(abc)', 'A group that captures what it matches'],
        ['a|b', 'Either a or b'],
        ['\\b', 'A word boundary'],
        ['^\\d{4}-\\d{2}-\\d{2}$', 'Pattern: a date such as 2026-12-06'],
        ['^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$', 'Pattern: a simple email check'],
        ['^\\d+$', 'Pattern: whole numbers only'],
        ['^#?[0-9a-fA-F]{6}$', 'Pattern: a six-digit hex colour'],
      ];
      const q = v.q.trim().toLowerCase();
      const hit = rows.filter(([a, b]) => !q || a.toLowerCase().includes(q) || b.toLowerCase().includes(q));
      return hit.length ? [{ kind: 'table', head: ['Symbol or pattern', 'Meaning'], rows: hit }] : [msg('info', 'Nothing matches that search.')];
    },
    checks: [
      { includes: ['\\d\tA digit, 0 to 9', '^\\d+$\tPattern: whole numbers only'] },
      { values: { q: 'email' }, includes: ['simple email check'] },
      { values: { q: 'zzzz' }, includes: ['Nothing matches'] },
    ],
    related: ['regex-tester', 'find-replace'],
  }),
  DEV({
    slug: 'meta-viewport-and-og-checker',
    name: 'Open Graph Preview Text Builder',
    title: 'Open Graph Tag Builder: Social Sharing Meta Tags',
    desc: 'Build the Open Graph and Twitter card meta tags that control how a page looks when shared, with length checks. Free, private and instant.',
    lead: 'Fill in the title, description and image and copy the sharing tags for your page.',
    about:
      'When a link is shared, platforms read Open Graph tags to decide the title, description and picture to show. This tool writes those tags plus the matching Twitter card tags. It warns when the title or description is longer than what is usually shown, and it escapes quotes so the tags are valid. Add the result to the head of your page.',
    steps: ['Enter the title, description, URL and image.', 'Read any length warnings.', 'Copy the tags into your page head.'],
    faq: [
      [
        'What size should the image be?',
        'About 1200 by 630 pixels, a ratio of roughly 1.91 to 1. Smaller images may be cropped or shown as a small thumbnail.',
      ],
      ['How long can the title be?', 'Aim for about 60 characters and a description of about 160. Longer text is cut off with an ellipsis in most previews.'],
      ['Must the image address be absolute?', 'Yes. Use a full address starting with https. Relative addresses are ignored by most platforms.'],
      [
        'Why do shares still show an old preview?',
        "Platforms cache previews. Use the platform's own debugger tool to refresh the cache after you change the tags.",
      ],
    ],
    fields: [
      f.text('title', 'Title', 'Free Calculators'),
      f.area('desc', 'Description', 'Calculators that show their working.', { rows: 2 }),
      f.text('url', 'Page address', 'https://example.com/'),
      f.text('img', 'Image address', 'https://example.com/share.png'),
      f.text('site', 'Site name', 'Example'),
    ],
    run: (v) => {
      const e = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      const tags = [
        `<meta property="og:type" content="website">`,
        `<meta property="og:title" content="${e(v.title)}">`,
        `<meta property="og:description" content="${e(v.desc)}">`,
        `<meta property="og:url" content="${e(v.url)}">`,
        v.img.trim() && `<meta property="og:image" content="${e(v.img)}">`,
        v.site.trim() && `<meta property="og:site_name" content="${e(v.site)}">`,
        `<meta name="twitter:card" content="${v.img.trim() ? 'summary_large_image' : 'summary'}">`,
        `<meta name="twitter:title" content="${e(v.title)}">`,
        `<meta name="twitter:description" content="${e(v.desc)}">`,
      ].filter(Boolean) as string[];
      const warn = [
        v.title.length > 60 ? `The title is ${v.title.length} characters; about 60 is shown.` : '',
        v.desc.length > 160 ? `The description is ${v.desc.length} characters; about 160 is shown.` : '',
        v.img.trim() && !v.img.trim().startsWith('https://') ? 'The image address should start with https://.' : '',
      ].filter(Boolean);
      return [...(warn.length ? [msg('info', warn.join(' '))] : []), out(tags.join('\n'), 'Meta tags', 10)];
    },
    checks: [
      { includes: ['<meta property="og:title" content="Free Calculators">', '<meta name="twitter:card" content="summary_large_image">'] },
      { values: { title: 'x'.repeat(70) }, includes: ['The title is 70 characters'] },
      { values: { img: '' }, includes: ['content="summary"'] },
    ],
    related: ['meta-tag-generator', 'robots-txt-generator'],
  }),
];

export const TEXT_F = [
  TEXT({
    slug: 'syllable-counter',
    name: 'Syllable Counter',
    title: 'Syllable Counter: Count Syllables in English Words and Lines',
    desc: 'Estimate the syllables in each word and line of English text, useful for poems, haiku and song lyrics. Free, private and instant.',
    lead: 'Count syllables per word and per line, for haiku, verse and lyrics.',
    about:
      'English spelling is irregular, so syllables are estimated by counting groups of vowels, with adjustments for a silent final e and for endings such as -le and -ed. It is accurate for most common words and may be off by one for rare or borrowed words. Check the word table when a line matters, for example when you are writing a haiku of five, seven and five syllables.',
    steps: ['Paste your text, one line per verse line.', 'Read the count for each line.', 'Check any word that looks wrong.'],
    faq: [
      [
        'How accurate is it?',
        'Right for most everyday words. English has many exceptions, such as "real" or "fire", which some speakers say with two syllables, so treat the count as an estimate.',
      ],
      [
        'How does a haiku work?',
        'A haiku has three lines of five, seven and five syllables. Paste each line on its own row and compare the counts to the pattern.',
      ],
      [
        'How does it count?',
        'It counts groups of vowels, drops a silent e at the end, and adds one for endings such as -le after a consonant. Digits and symbols are skipped.',
      ],
      ['Can I fix a wrong word?', 'The tool does not accept corrections. Count the word by ear and adjust the line total by hand where the estimate differs.'],
    ],
    fields: [f.area('text', 'Text (one line per row)', 'An old silent pond\nA frog jumps into the pond\nSplash! Silence again', { rows: 5 })],
    run: (v) => {
      const syl = (w: string): number => {
        let s = w.toLowerCase().replace(/[^a-z]/g, '');
        if (!s) return 0;
        if (s.length <= 3) return 1;
        s = s.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
        return Math.max(1, (s.match(/[aeiouy]{1,2}/g) ?? []).length);
      };
      const lines = v.text.split(/\r?\n/).filter((l) => l.trim());
      if (!lines.length) return [msg('info', 'Type some text.')];
      const rows = lines.map((l) => [l.trim(), String((l.match(/[A-Za-z']+/g) ?? []).reduce((a, w) => a + syl(w), 0))]);
      return [stats(['Total syllables', String(rows.reduce((a, r) => a + Number(r[1]), 0))]), { kind: 'table', head: ['Line', 'Syllables'], rows }];
    },
    checks: [{ includes: ['An old silent pond\t5', 'A frog jumps into the pond\t7', 'Splash! Silence again\t5', 'Total syllables: 17'] }],
    related: ['word-counter', 'reading-time'],
  }),
  TEXT({
    slug: 'readability-score',
    name: 'Readability Score Calculator',
    title: 'Readability Score: Flesch Reading Ease and Grade Level',
    desc: 'Score how easy your English text is to read with the Flesch Reading Ease and Flesch-Kincaid grade level. Free, private and instant.',
    lead: 'Paste your writing and see how easy it is to read, and for what school grade.',
    about:
      'The Flesch Reading Ease score is 206.835 minus 1.015 times the average words per sentence, minus 84.6 times the average syllables per word. Higher is easier: 60 to 70 is plain English, and below 30 is very hard. The grade level estimates the US school year needed to understand the text. Short sentences and short words raise the score.',
    steps: ['Paste your text.', 'Read the score and the grade.', 'Shorten long sentences and rewrite long words.'],
    faq: [
      [
        'What is a good score?',
        'For general readers aim for 60 or more. Scores of 60 to 70 are plain English, 70 to 80 fairly easy and 30 to 50 difficult, as in academic writing.',
      ],
      [
        'How is the grade level worked out?',
        'Flesch-Kincaid grade is 0.39 times the words per sentence plus 11.8 times the syllables per word, minus 15.59. It is an estimate of US school grade.',
      ],
      [
        'Does it work for other languages?',
        'No. The formula and the syllable counting are built for English, so scores for other languages are not meaningful.',
      ],
      [
        'Can a high score mean good writing?',
        'Not on its own. It measures sentence and word length only, not clarity, accuracy or style, so use it as one signal.',
      ],
    ],
    fields: [f.area('text', 'Text', 'The cat sat on the mat. It was a sunny day. The dog ran to the park and played with a ball.', { rows: 6 })],
    run: (v) => {
      const words = v.text.match(/[A-Za-z']+/g) ?? [];
      const sentences = (v.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? []).filter((s) => /[A-Za-z]/.test(s)).length;
      if (!words.length || !sentences) return [msg('info', 'Type at least one sentence.')];
      const syl = (w: string): number => {
        let s = w.toLowerCase().replace(/[^a-z]/g, '');
        if (s.length <= 3) return 1;
        s = s.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
        return Math.max(1, (s.match(/[aeiouy]{1,2}/g) ?? []).length);
      };
      const sy = words.reduce((a, w) => a + syl(w), 0);
      const wps = words.length / sentences;
      const spw = sy / words.length;
      const ease = 206.835 - 1.015 * wps - 84.6 * spw;
      const grade = 0.39 * wps + 11.8 * spw - 15.59;
      const label =
        ease >= 90
          ? 'Very easy'
          : ease >= 70
            ? 'Easy'
            : ease >= 60
              ? 'Plain English'
              : ease >= 50
                ? 'Fairly difficult'
                : ease >= 30
                  ? 'Difficult'
                  : 'Very difficult';
      return [
        stats(
          ['Reading ease', `${ease.toFixed(1)} (${label})`],
          ['Grade level', grade.toFixed(1)],
          ['Words', String(words.length)],
          ['Sentences', String(sentences)],
          ['Syllables', String(sy)],
        ),
      ];
    },
    checks: [{ includes: ['Words: 22', 'Sentences: 3', 'Syllables: 23', 'Reading ease: 110.9'] }],
    related: ['reading-time', 'text-analyzer'],
  }),
  TEXT({
    slug: 'acronym-generator',
    name: 'Acronym Generator',
    title: 'Acronym Generator: Make an Acronym From Any Phrase',
    desc: 'Make an acronym from the first letters of each word in a phrase, with an option to skip small words such as of and the. Free and instant.',
    lead: 'Turn a phrase into an acronym by taking the first letter of each word.',
    about:
      'Type a phrase and the first letter of each word is taken and written in capitals. You can skip small linking words, such as of, and, the and for, as organisations usually do, so "Society of Motor Vehicle Managers" becomes SMVM. Several phrases can be entered on separate lines. Check the result is not an unintended word.',
    steps: ['Type your phrase, one per line.', 'Choose whether to skip small words.', 'Copy the acronym.'],
    faq: [
      [
        'Should small words be included?',
        'Usually not. Names such as NASA and UNESCO skip words like of and for. Keep them if you want the acronym to spell something.',
      ],
      [
        'What is the difference between an acronym and an initialism?',
        'An acronym is said as a word, such as NASA. An initialism is said letter by letter, such as FBI. The tool makes the letters for either.',
      ],
      [
        'How do I check my acronym is not rude?',
        'Say it aloud, search it online and ask a friend. Accidental meanings in other languages are a known trap for names.',
      ],
      [
        'Are hyphenated words one word?',
        'Each part of a hyphenated word counts as a word here, so state-of-the-art gives S, O, T, A when small words are kept.',
      ],
    ],
    fields: [
      f.area('text', 'Phrases (one per line)', 'Portable Network Graphics\nSociety of Motor Vehicle Managers', { rows: 4 }),
      f.check('skip', 'Skip small words (of, the, and, for, to, in, a, an)', true),
    ],
    run: (v) => {
      const small = new Set(['of', 'the', 'and', 'for', 'to', 'in', 'a', 'an']);
      const rows = v.text
        .split(/\r?\n/)
        .filter((l) => l.trim())
        .map((l) => {
          const w = (l.match(/[\p{L}\p{N}]+/gu) ?? []).filter((x) => !(isOn(v.skip) && small.has(x.toLowerCase())));
          return [
            l.trim(),
            w
              .map((x) => x[0])
              .join('')
              .toUpperCase(),
          ];
        });
      return rows.length ? [{ kind: 'table', head: ['Phrase', 'Acronym'], rows }] : [msg('info', 'Type a phrase.')];
    },
    checks: [{ includes: ['Portable Network Graphics\tPNG', 'Society of Motor Vehicle Managers\tSMVM'] }, { values: { skip: 'false' }, includes: ['SOMVM'] }],
    related: ['case-converter', 'text-analyzer'],
  }),
  TEXT({
    slug: 'mirror-text',
    name: 'Mirror Text Generator',
    title: 'Mirror Text Generator: Reverse the Letters of Your Text',
    desc: 'Reverse your text letter by letter, word by word or line by line to make mirror writing. Free, private and instant.',
    lead: 'Flip your text backwards by letters, by words or by lines.',
    about:
      'Pick how to reverse. Reversing the letters turns "hello world" into "dlrow olleh", reversing the word order gives "world hello", and reversing each word keeps the order but flips every word. Emoji and accented letters are kept whole. It is a fun way to make mirror writing, puzzles and short secret notes.',
    steps: ['Type your text.', 'Choose the kind of reversal.', 'Copy the result.'],
    faq: [
      [
        'What is the difference between the modes?',
        'Letters reverses the whole string. Words reverses only the order of the words. Each word flips the letters in every word but leaves the order alone.',
      ],
      ['Does it handle emoji?', 'Yes. Characters are reversed as whole units, so an emoji is not split into broken halves.'],
      [
        'Is it real mirror writing?',
        'It reverses the order of letters, which reads correctly in a mirror only if the letters are also flipped. Use the upside-down text tool for another effect.',
      ],
      ['Is it an encryption method?', 'No. Anyone can reverse the text back in a second, so use it for fun and not for anything private.'],
    ],
    fields: [
      f.area('text', 'Text', 'Hello world', { rows: 3 }),
      f.select('mode', 'Reverse', 'letters', [
        ['letters', 'All the letters'],
        ['words', 'The order of the words'],
        ['each', 'The letters in each word'],
      ]),
    ],
    run: (v) => {
      const rev = (s: string): string => [...s].reverse().join('');
      const res =
        v.mode === 'letters'
          ? rev(v.text)
          : v.mode === 'words'
            ? v.text.split(/(\s+)/).reverse().join('')
            : v.text
                .split(/(\s+)/)
                .map((w) => (/\s/.test(w) ? w : rev(w)))
                .join('');
      return [out(res, 'Reversed text', 3)];
    },
    checks: [{ includes: ['dlrow olleH'] }, { values: { mode: 'words' }, includes: ['world Hello'] }, { values: { mode: 'each' }, includes: ['olleH dlrow'] }],
    related: ['reverse-lines', 'upside-down-text'],
  }),
];

export const TIME_C = [
  TIME({
    slug: 'week-number-calculator',
    name: 'Week Number Calculator',
    title: 'Week Number Calculator: ISO Week of Any Date',
    desc: 'Find the ISO 8601 week number and week-year of any date, with the Monday and Sunday of that week. Free, private and instant.',
    lead: 'Enter a date to see which week of the year it falls in.',
    about:
      'ISO 8601 weeks start on Monday, and week 1 is the week that contains the first Thursday of the year. This means that the first days of January can belong to week 52 or 53 of the previous year, and the last days of December to week 1 of the next. The tool shows the week number, the week-year, and the Monday and Sunday that bound the week.',
    steps: ['Pick a date.', 'Read the week number and week-year.', 'Use the Monday and Sunday for planning.'],
    faq: [
      [
        'Why does 1 January sometimes fall in week 52 or 53?',
        'Because week 1 is the week with the first Thursday. If 1 January is a Friday, Saturday or Sunday, it belongs to the last week of the previous year.',
      ],
      [
        'Do all countries use ISO weeks?',
        'Many do in Europe. The United States and some other countries start weeks on Sunday and number them differently, so check the system your organisation uses.',
      ],
      ['How many weeks does a year have?', 'Either 52 or 53. A year has 53 weeks when 1 January is a Thursday, or a Wednesday in a leap year.'],
      [
        'What is the week-year?',
        'The year that the week belongs to under ISO rules. It can differ from the calendar year for dates close to 1 January or 31 December.',
      ],
    ],
    fields: [dateField('d', 'Date', '2026-12-06')],
    run: (v) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.d);
      if (!m) return [msg('error', 'Pick a date.')];
      const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
      const dt = new Date(t);
      const dow = (dt.getUTCDay() + 6) % 7;
      const thu = new Date(t + (3 - dow) * 86400000);
      const wy = thu.getUTCFullYear();
      const week = Math.floor((thu.getTime() - Date.UTC(wy, 0, 1)) / 86400000 / 7) + 1;
      const fmt = (x: number): string => new Date(x).toISOString().slice(0, 10);
      return [
        stats(
          ['ISO week', String(week)],
          ['Week-year', String(wy)],
          ['Monday', fmt(t - dow * 86400000)],
          ['Sunday', fmt(t + (6 - dow) * 86400000)],
          ['Weekday', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][dow]],
        ),
      ];
    },
    checks: [
      { includes: ['ISO week: 49', 'Week-year: 2026', 'Monday: 2026-11-30', 'Sunday: 2026-12-06', 'Weekday: Sunday'] },
      { values: { d: '2027-01-01' }, includes: ['ISO week: 53', 'Week-year: 2026'] },
      { values: { d: '2024-12-30' }, includes: ['ISO week: 1', 'Week-year: 2025'] },
    ],
    related: ['day-of-week', 'date-difference'],
  }),
  TIME({
    slug: 'countdown-days',
    name: 'Days Until a Date',
    title: 'Days Until a Date: Countdown in Days, Weeks and Months',
    desc: 'Count the days, weeks and hours from a start date to a target date, such as a holiday, an exam or a deadline. Free and instant.',
    lead: 'Enter a target date and see how long it is until then.',
    about:
      'Give a start date, which is today by default for the sample, and a target date. The tool counts the whole days between them, the weeks and days, the approximate months and the working days, Monday to Friday. It works in either direction, so a past date shows how long ago it was. No holidays are removed from the working days.',
    steps: ['Enter the start date.', 'Enter the target date.', 'Read the days, weeks and working days.'],
    faq: [
      [
        'Does the count include the start date?',
        'No. It counts the nights between the dates, so the day after is one day away. Add one if you want to count both ends.',
      ],
      [
        'Are weekends excluded?',
        'The main figure counts every day. The working days figure leaves out Saturdays and Sundays but does not know about public holidays.',
      ],
      ['What if the target is in the past?', 'The result shows how many days ago it was, marked as before the start date.'],
      [
        'How are months worked out?',
        'As days divided by 30.44, the average month, so the figure is approximate. Use the date difference tool for exact calendar months.',
      ],
    ],
    fields: [dateField('from', 'Start date', '2026-12-06'), dateField('to', 'Target date', '2026-12-25')],
    run: (v) => {
      const [a, b] = [Date.parse(`${v.from}T00:00:00Z`), Date.parse(`${v.to}T00:00:00Z`)];
      if (Number.isNaN(a) || Number.isNaN(b)) return [msg('error', 'Pick both dates.')];
      const days = Math.round((b - a) / 86400000);
      const n = Math.abs(days);
      let work = 0;
      for (let i = 0; i < n; i++) {
        const d = new Date(Math.min(a, b) + (i + 1) * 86400000).getUTCDay();
        if (d !== 0 && d !== 6) work++;
      }
      return [
        stats(
          ['Days', `${n}${days < 0 ? ' (before the start date)' : ''}`],
          ['Weeks and days', `${Math.floor(n / 7)} weeks ${n % 7} days`],
          ['Hours', String(n * 24)],
          ['Months (approx.)', (n / 30.44).toFixed(1)],
          ['Working days', String(work)],
        ),
      ];
    },
    checks: [
      { includes: ['Days: 19', 'Weeks and days: 2 weeks 5 days', 'Hours: 456', 'Working days: 15'] },
      { values: { to: '2026-12-01' }, includes: ['Days: 5 (before the start date)'] },
    ],
    related: ['date-difference', 'working-days'],
  }),
  TIME({
    slug: 'unix-time-table',
    name: 'Epoch Time Table',
    title: 'Epoch Time Table: Seconds, Milliseconds and Dates for a Timestamp',
    desc: 'Convert a Unix timestamp to a date in UTC and ISO format, detect seconds or milliseconds, and see the nearby round values. Free and instant.',
    lead: 'Enter a timestamp in seconds or milliseconds and see it as a date.',
    about:
      'A Unix timestamp counts the seconds since 1 January 1970 UTC. Many systems use milliseconds, which is a number 1,000 times larger. The tool guesses which you entered from its size, shows the date in UTC and ISO 8601 form, and gives the same moment in both units, so you can copy the one your code needs.',
    steps: ['Enter a timestamp.', 'Check whether it was read as seconds or milliseconds.', 'Copy the form you need.'],
    faq: [
      [
        'How does it tell seconds from milliseconds?',
        'Values above 100 billion are treated as milliseconds, since that would be a date past the year 5138 in seconds. Otherwise they are seconds.',
      ],
      ['What is the Unix epoch?', 'The reference moment: midnight UTC on 1 January 1970. All Unix timestamps count the time since then.'],
      [
        'What is the year 2038 problem?',
        'Systems that store the timestamp in a signed 32-bit number overflow on 19 January 2038. Modern systems use 64 bits and are not affected.',
      ],
      ['Can timestamps be negative?', 'Yes. A negative value is a moment before 1970, such as -86400 for 31 December 1969.'],
    ],
    fields: [f.text('ts', 'Timestamp', '1700000000')],
    run: (v) => {
      const raw = v.ts.trim();
      if (!/^-?\d{1,16}$/.test(raw)) return [msg('error', 'Enter a whole number, for example 1700000000.')];
      const n = Number(raw);
      const ms = Math.abs(n) >= 1e11 ? n : n * 1000;
      const d = new Date(ms);
      if (Number.isNaN(d.getTime())) return [msg('error', 'That timestamp is outside the range of dates.')];
      return [
        stats(
          ['Read as', Math.abs(n) >= 1e11 ? 'Milliseconds' : 'Seconds'],
          ['UTC date', d.toUTCString()],
          ['ISO 8601', d.toISOString()],
          ['Seconds', String(Math.floor(ms / 1000))],
          ['Milliseconds', String(ms)],
        ),
      ];
    },
    checks: [
      { includes: ['Read as: Seconds', 'ISO 8601: 2023-11-14T22:13:20.000Z', 'Milliseconds: 1700000000000'] },
      { values: { ts: '1700000000000' }, includes: ['Read as: Milliseconds', 'Seconds: 1700000000'] },
      { values: { ts: '-86400' }, includes: ['1969-12-31T00:00:00.000Z'] },
    ],
    related: ['unix-timestamp', 'time-zone-converter'],
  }),
];

export const DESIGN_C = [
  DESIGN({
    slug: 'hex-to-hsl',
    name: 'HEX to HSL Converter',
    title: 'HEX to HSL Converter and Back, With a Swatch',
    desc: 'Convert a hex colour to HSL and RGB, or enter HSL values to get the hex code, with a colour swatch. Free, private and instant.',
    lead: 'Convert between hex, RGB and HSL colour codes.',
    about:
      'HSL describes a colour by hue (an angle on the colour wheel from 0 to 360), saturation (how vivid, in percent) and lightness (how light, in percent). It is easier to adjust by hand than hex: raise the lightness for a lighter shade, or lower the saturation to grey it. Enter a hex code to see its HSL and RGB, or enter HSL to get hex.',
    steps: ['Choose the direction.', 'Enter the colour.', 'Copy the format you need.'],
    faq: [
      [
        'What do the HSL numbers mean?',
        'Hue is the position on the wheel (0 red, 120 green, 240 blue). Saturation is vividness from grey (0) to pure (100). Lightness runs from black (0) to white (100).',
      ],
      [
        'Why use HSL instead of hex?',
        'To make a lighter or darker version of a colour, change only the lightness. In hex or RGB, all three numbers have to change together.',
      ],
      [
        'Is the conversion exact?',
        'Values are rounded to whole numbers, so converting back may differ by one step in a channel. This is normal and not visible to the eye.',
      ],
      ['Does CSS support HSL?', 'Yes, as hsl(210, 50%, 40%) in every current browser, so you can use the values directly in a stylesheet.'],
    ],
    fields: [
      f.select('mode', 'Convert', 'hex', [
        ['hex', 'Hex to HSL'],
        ['hsl', 'HSL to hex'],
      ]),
      f.color('hex', 'Hex colour', '#3366cc'),
      f.num('h', 'Hue (0 to 360)', 220, { min: 0, max: 360, step: 1 }),
      f.num('s', 'Saturation (%)', 60, { min: 0, max: 100, step: 1 }),
      f.num('l', 'Lightness (%)', 50, { min: 0, max: 100, step: 1 }),
    ],
    run: (v) => {
      let rgb: number[] | null;
      if (v.mode === 'hsl') {
        const [h, s, l] = [num(v.h), num(v.s), num(v.l)];
        if (![h, s, l].every(Number.isFinite) || h < 0 || h > 360 || s < 0 || s > 100 || l < 0 || l > 100)
          return [msg('error', 'Hue is 0 to 360; saturation and lightness are 0 to 100.')];
        rgb = fromHsl(h, s, l);
      } else rgb = parseHex(v.hex);
      if (!rgb) return [msg('error', 'Enter a hex colour such as #3366cc.')];
      const hex = `#${rgb.map(hex2).join('')}`;
      const [h, s, l] = toHsl(rgb);
      return [
        { kind: 'swatch', color: hex, label: hex },
        {
          kind: 'table',
          head: ['Format', 'Value'],
          rows: [
            ['Hex', hex],
            ['RGB', `rgb(${rgb.join(', ')})`],
            ['HSL', `hsl(${h}, ${s}%, ${l}%)`],
          ],
        },
      ];
    },
    checks: [
      { includes: ['Hex\t#3366cc', 'RGB\trgb(51, 102, 204)', 'HSL\thsl(220, 60%, 50%)'] },
      { values: { mode: 'hsl', h: '0', s: '100', l: '50' }, includes: ['Hex\t#ff0000'] },
      { values: { hex: '#fff' }, includes: ['HSL\thsl(0, 0%, 100%)'] },
    ],
    related: ['color-converter', 'color-palette-generator'],
  }),
  DESIGN({
    slug: 'color-shades-generator',
    name: 'Color Shades and Tints Generator',
    title: 'Color Shades and Tints Generator: Lighter and Darker Versions',
    desc: 'Make a scale of lighter tints and darker shades from one hex colour, with hex codes and swatches. Free, private and instant.',
    lead: 'Enter one colour and get a ten-step scale from light to dark.',
    about:
      'A tint mixes a colour with white and a shade mixes it with black. This tool makes ten steps from a very light tint to a dark shade of your colour, keeping the same hue. The steps are named 50 to 900, as in many design systems, so you can use them for backgrounds, borders and text. Check contrast before using a step for text.',
    steps: ['Enter a hex colour.', 'Read the ten steps.', 'Copy the codes into your stylesheet.'],
    faq: [
      [
        'What is the difference between a tint and a shade?',
        'A tint is the colour mixed with white, so it is lighter. A shade is the colour mixed with black, so it is darker.',
      ],
      ['Which step is my original colour?', 'The 500 step is the original. Lower numbers are lighter and higher numbers are darker.'],
      [
        'Can I use these for text?',
        'Only after checking contrast. Light steps on white fail the 4.5 to 1 requirement, so use the contrast checker for any text and background pair.',
      ],
      [
        'Why mix with white and black?',
        'It is a simple and predictable way to build a scale. Design tools may adjust saturation too, but the result here keeps the hue steady.',
      ],
    ],
    fields: [f.color('hex', 'Base colour', '#3366cc')],
    run: (v) => {
      const c = parseHex(v.hex);
      if (!c) return [msg('error', 'Enter a hex colour such as #3366cc.')];
      const steps: [string, number][] = [
        ['50', 0.95],
        ['100', 0.85],
        ['200', 0.7],
        ['300', 0.5],
        ['400', 0.25],
        ['500', 0],
        ['600', -0.15],
        ['700', -0.3],
        ['800', -0.5],
        ['900', -0.7],
      ];
      const mix = (amt: number): string => `#${c.map((x) => hex2(amt >= 0 ? x + (255 - x) * amt : x * (1 + amt))).join('')}`;
      return [
        ...steps.map(([n, a]): Block => ({ kind: 'swatch', color: mix(a), label: `${n} ${mix(a)}` })),
        { kind: 'table', head: ['Step', 'Hex'], rows: steps.map(([n, a]) => [n, mix(a)]) },
      ];
    },
    checks: [{ includes: ['500\t#3366cc', '50\t#f5f7fc', '900\t#0f1f3d'] }, { values: { hex: 'nope' }, includes: ['Enter a hex colour'] }],
    related: ['color-palette-generator', 'contrast-checker'],
  }),
  DESIGN({
    slug: 'favicon-sizes',
    name: 'Favicon and App Icon Size Guide',
    title: 'Favicon Sizes: Every Icon Size and the HTML to Link Them',
    desc: 'List the favicon and app icon sizes websites need, with the link tags to add to your page head. Free and instant.',
    lead: 'See which icon sizes a modern site needs and copy the HTML for them.',
    about:
      'A modern site needs a few icon files: an SVG or 32 pixel icon for browser tabs, a 180 pixel Apple touch icon for iPhones, and 192 and 512 pixel icons for Android and installable web apps. The tool lists them and writes the link tags for the files you choose, using the file names you give. Keep icons simple, as they are shown very small.',
    steps: ['Choose the icons you will provide.', 'Check the sizes.', 'Copy the link tags into your head.'],
    faq: [
      [
        'Do I still need favicon.ico?',
        'Browsers ask for /favicon.ico by default, so keeping one in the root avoids missing-file errors in logs. A 32 by 32 icon is enough.',
      ],
      ['Can I use one SVG for everything?', 'An SVG covers modern browser tabs and scales perfectly, but Apple and Android still need PNG files at set sizes.'],
      [
        'What is the Apple touch icon?',
        'A 180 by 180 PNG used when a page is saved to an iPhone home screen. Use a solid background, since transparent areas are filled in black.',
      ],
      ['Where do the tags go?', 'Inside the head element of every page, or once in a shared layout file.'],
    ],
    fields: [
      f.check('svg', 'SVG icon', true),
      f.check('ico', 'favicon.ico (32 px)', true),
      f.check('apple', 'Apple touch icon (180 px)', true),
      f.check('p192', 'Android icon (192 px)', true),
      f.check('p512', 'Large icon (512 px)', true),
      f.text('base', 'Folder for the files', '/'),
    ],
    run: (v) => {
      const b = v.base.endsWith('/') ? v.base : `${v.base}/`;
      const tags = [
        isOn(v.svg) && `<link rel="icon" href="${b}favicon.svg" type="image/svg+xml">`,
        isOn(v.ico) && `<link rel="icon" href="${b}favicon.ico" sizes="32x32">`,
        isOn(v.apple) && `<link rel="apple-touch-icon" href="${b}apple-touch-icon.png">`,
        isOn(v.p192) && `<link rel="icon" href="${b}icon-192.png" sizes="192x192" type="image/png">`,
        isOn(v.p512) && `<link rel="icon" href="${b}icon-512.png" sizes="512x512" type="image/png">`,
      ].filter(Boolean) as string[];
      return [
        {
          kind: 'table',
          head: ['Icon', 'Size', 'Used for'],
          rows: [
            ['favicon.svg', 'Scalable', 'Browser tabs, any size'],
            ['favicon.ico', '32 x 32', 'Older browsers and the default request'],
            ['apple-touch-icon.png', '180 x 180', 'iPhone and iPad home screens'],
            ['icon-192.png', '192 x 192', 'Android and installed web apps'],
            ['icon-512.png', '512 x 512', 'App splash screens and stores'],
          ],
        },
        out(tags.join('\n') || 'Choose at least one icon.', 'HTML', 6),
      ];
    },
    checks: [
      {
        includes: [
          'apple-touch-icon.png\t180 x 180',
          '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
          '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
        ],
      },
      { values: { base: '/img', svg: 'false' }, includes: ['href="/img/favicon.ico"'] },
    ],
    related: ['meta-tag-generator', 'aspect-ratio-calculator'],
  }),
];

export const SECURITY_C = [
  SECURITY({
    slug: 'password-entropy-calculator',
    name: 'Password Entropy Calculator',
    title: 'Password Entropy Calculator: Bits and Time to Guess',
    desc: 'Work out the entropy in bits of a random password from its length and character set, and how long a guess attack would take. Free and private.',
    lead: 'Enter a length and a character set to see the bits of entropy and a guess time.',
    about:
      'Entropy measures how unpredictable a random password is. For each character drawn at random from a set of N symbols, entropy adds log2(N) bits, so a password of L characters has L times log2(N) bits. The tool also estimates the time to try half of all possibilities at a guess rate you choose. It applies only to truly random choices, not to words people pick.',
    steps: ['Enter the length.', 'Choose the character set and the guess speed.', 'Read the entropy and the time.'],
    faq: [
      [
        'How many bits are enough?',
        'Around 60 bits resists most online attacks, and 80 or more is strong against offline attacks on fast hashes. Long random passphrases reach this easily.',
      ],
      [
        'Does this work for passwords I chose myself?',
        'No. Human-chosen passwords follow patterns, so their real entropy is far lower than the formula suggests. It is accurate only for random generation.',
      ],
      [
        'What guess rate should I use?',
        'Online attacks are limited to a few guesses a second. Offline attacks against a leaked fast hash can reach billions per second on modern hardware.',
      ],
      [
        'Why is length better than complexity?',
        'Each added character multiplies the possibilities by the size of the set, so extra length adds bits steadily, while adding symbols grows the set only slightly.',
      ],
    ],
    fields: [
      f.num('len', 'Length', 12, { min: 1, max: 128, step: 1 }),
      f.select('set', 'Character set', '94', [
        ['10', 'Digits only (10)'],
        ['26', 'Lower-case letters (26)'],
        ['52', 'Upper and lower case (52)'],
        ['62', 'Letters and digits (62)'],
        ['94', 'Letters, digits and symbols (94)'],
      ]),
      f.select('rate', 'Guesses per second', '1e10', [
        ['1e3', '1,000 (online attack)'],
        ['1e9', '1 billion (offline)'],
        ['1e10', '10 billion (fast hardware)'],
        ['1e12', '1 trillion (large cluster)'],
      ]),
    ],
    run: (v) => {
      const len = Math.floor(num(v.len));
      if (!(len >= 1 && len <= 128)) return [msg('error', 'Enter a length from 1 to 128.')];
      const bits = len * Math.log2(num(v.set));
      const secs = Math.pow(2, bits - 1) / num(v.rate);
      const units: [string, number][] = [
        ['years', 31557600],
        ['days', 86400],
        ['hours', 3600],
        ['minutes', 60],
        ['seconds', 1],
      ];
      const [u, size] = units.find(([, s]) => secs >= s) ?? units[4];
      const t =
        secs >= 31557600 * 1e9
          ? 'more than a billion years'
          : secs < 1
            ? 'less than a second'
            : `${(secs / size).toLocaleString('en-US', { maximumFractionDigits: 1 })} ${u}`;
      return [
        stats(
          ['Entropy', `${bits.toFixed(1)} bits`],
          ['Combinations', bits < 53 ? Math.round(Math.pow(2, bits)).toLocaleString('en-US') : `about 2^${Math.round(bits)}`],
          ['Time to try half', t],
        ),
      ];
    },
    checks: [
      { includes: ['Entropy: 78.7 bits'] },
      { values: { len: '8', set: '10' }, includes: ['Entropy: 26.6 bits', 'Combinations: 100,000,000'] },
      { values: { len: '0' }, includes: ['1 to 128'] },
    ],
    related: ['password-strength-checker', 'password-generator'],
  }),
  SECURITY({
    slug: 'sha-text-compare',
    name: 'Hash Match Checker',
    title: 'Hash Match Checker: Compare Two Checksums Safely',
    desc: 'Compare two hash values to check a download matches its published checksum, ignoring case and spaces. Free, private and instant.',
    lead: 'Paste the checksum you computed and the one published, and see if they match.',
    about:
      'After downloading a file, you compute its checksum and compare it with the one the publisher lists. If one character differs, the file is different or damaged. This tool compares the two values, ignoring case, spaces and a leading algorithm name, and tells you exactly where they first differ. It never sees the file itself, only the two strings.',
    steps: ['Paste the published checksum.', 'Paste the checksum you computed.', 'Read whether they match.'],
    faq: [
      [
        'How do I compute a checksum?',
        'On Windows run certutil -hashfile file SHA256. On macOS and Linux run shasum -a 256 file. Both print the hash to paste here.',
      ],
      [
        'Does a match prove the file is safe?',
        "It proves the file is identical to what the publisher hashed. If the publisher's page was also tampered with, the match means nothing, so get checksums over HTTPS from the official site.",
      ],
      [
        'Why ignore case?',
        'Hash values are hexadecimal, and uppercase and lowercase letters stand for the same digits, so they should not count as a difference.',
      ],
      [
        'What if lengths differ?',
        'Then they are different algorithms, for example SHA-1 (40 characters) against SHA-256 (64). The tool reports the lengths so you can spot it.',
      ],
    ],
    fields: [
      f.text('a', 'Published checksum', 'E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855'),
      f.text('b', 'Your checksum', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'),
    ],
    run: (v) => {
      const clean = (s: string): string =>
        s
          .toLowerCase()
          .replace(/^(?:sha-?\d+|md5)\s*[:=]?/, '')
          .replace(/[\s:-]/g, '');
      const [a, b] = [clean(v.a), clean(v.b)];
      if (!a || !b) return [msg('info', 'Paste both checksums.')];
      if (a === b) return [msg('ok', `The checksums match (${a.length} characters).`)];
      let i = 0;
      while (i < a.length && i < b.length && a[i] === b[i]) i++;
      return [
        msg(
          'error',
          a.length !== b.length
            ? `They do not match: the lengths differ (${a.length} and ${b.length}), so they may be different algorithms.`
            : `They do not match. The first difference is at character ${i + 1}.`,
        ),
      ];
    },
    checks: [
      { includes: ['The checksums match (64 characters).'] },
      { values: { b: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b856' }, includes: ['first difference is at character 64'] },
      { values: { b: 'abc' }, includes: ['lengths differ (64 and 3)'] },
    ],
    related: ['hash-generator', 'crc32-checksum'],
  }),
];

export const GENERATORS_B = [
  GEN({
    slug: 'random-name-generator',
    name: 'Random Name Generator',
    title: 'Random Name Generator: Fictional First and Last Names',
    desc: 'Generate random fictional full names for characters, tests and placeholders. Choose how many. Free, private and instant.',
    lead: 'Get a list of made-up full names for characters, test data and mock-ups.',
    about:
      "Each name pairs a first name and a surname chosen at random from lists of common names from many cultures. The combinations are fictional: any match with a real person is chance. Use them as placeholders in design mock-ups, as names for characters in stories and games, or as sample data when testing software without using real people's details.",
    steps: ['Choose how many names.', 'Read the list.', 'Press generate again for a new set.'],
    faq: [
      [
        'Are these real people?',
        'No. First names and surnames are picked separately and joined at random, so the full names are made up, though some may match a real person by chance.',
      ],
      [
        'Can I use them in tests?',
        "Yes, they are a better choice than real customer data. They make realistic placeholders without exposing anyone's personal information.",
      ],
      [
        'Is the list limited?',
        'The tool draws from a fixed set of names, so a long list can repeat a first name or surname, but a full name is rarely repeated in a small list.',
      ],
      [
        'Is anything stored?',
        'No. Names are made in your browser and are never sent anywhere. The sample shown on this page is fixed so the page does not change between visits.',
      ],
    ],
    fields: [f.num('n', 'How many names', 8, { min: 1, max: 100, step: 1 })],
    run: (v, ctx) => {
      const first = [
        'Ana',
        'Ben',
        'Chloe',
        'Dmitri',
        'Elena',
        'Farid',
        'Grace',
        'Hiro',
        'Isla',
        'Jamal',
        'Keiko',
        'Liam',
        'Maya',
        'Noah',
        'Olga',
        'Priya',
        'Quinn',
        'Rosa',
        'Samir',
        'Tara',
        'Uma',
        'Victor',
        'Wen',
        'Yara',
        'Zane',
      ];
      const last = [
        'Almeida',
        'Brown',
        'Chen',
        'Dubois',
        'Evans',
        'Fischer',
        'Garcia',
        'Hassan',
        'Ivanov',
        'Jones',
        'Kim',
        'Lopez',
        'Moreau',
        'Nguyen',
        'Okafor',
        'Patel',
        'Rossi',
        'Silva',
        'Tanaka',
        'Walker',
      ];
      const n = Math.min(100, Math.max(1, Math.floor(num(v.n)) || 8));
      return [
        { kind: 'list', label: 'Names', items: Array.from({ length: n }, () => `${first[ctx.int(first.length)]} ${last[ctx.int(last.length)]}`), copy: true },
        msg('info', 'Sample at build time; press the button for new names in your browser.'),
      ];
    },
    checks: [{ includes: ['Sample at build time; press the button for new names'] }],
    related: ['random-picker', 'team-splitter'],
  }),
  GEN({
    slug: 'random-word-generator',
    name: 'Random Word Generator',
    title: 'Random Word Generator: Words for Games, Writing and Ideas',
    desc: 'Get random English words for word games, writing prompts, naming ideas and brainstorming. Choose how many. Free, private and instant.',
    lead: 'Pull a handful of random words to spark a story, a game or a name.',
    about:
      'The words are drawn at random from a hand-picked list of common nouns, verbs and adjectives that are easy to picture and use. They suit charades and drawing games, creative writing prompts, brainstorming exercises and naming projects. Draw several words and try to connect them in a single sentence or story for a quick creative challenge.',
    steps: ['Choose how many words.', 'Read the list.', 'Generate again for a fresh set.'],
    faq: [
      [
        'What kinds of words are included?',
        'Everyday nouns, verbs and adjectives that are simple and visual. Rare, offensive and technical words are left out.',
      ],
      [
        'How can I use random words for writing?',
        'Draw three words and write a short scene that includes all of them. The odd mix pushes you away from your usual ideas.',
      ],
      ['Are the words repeated?', 'Within one draw, each word appears at most once, so a list never contains the same word twice.'],
      [
        'Is it good for word games?',
        'Yes. Use it for charades, Pictionary and as a seed for word association rounds, where each person says the next word that comes to mind.',
      ],
    ],
    fields: [f.num('n', 'How many words', 5, { min: 1, max: 40, step: 1 })],
    run: (v, ctx) => {
      const words = [
        'river',
        'lantern',
        'mountain',
        'whisper',
        'garden',
        'copper',
        'orbit',
        'violin',
        'harbor',
        'meadow',
        'compass',
        'thunder',
        'velvet',
        'ladder',
        'puzzle',
        'ember',
        'canyon',
        'mirror',
        'paddle',
        'anchor',
        'feather',
        'marble',
        'island',
        'blanket',
        'rocket',
        'cactus',
        'pillow',
        'candle',
        'bridge',
        'jungle',
        'pepper',
        'saddle',
        'tunnel',
        'pebble',
        'ribbon',
        'window',
        'glacier',
        'harvest',
        'journey',
        'kettle',
      ];
      const n = Math.min(words.length, Math.max(1, Math.floor(num(v.n)) || 5));
      const pool = [...words];
      const pick: string[] = [];
      while (pick.length < n) pick.push(pool.splice(ctx.int(pool.length), 1)[0]);
      return [{ kind: 'list', label: 'Words', items: pick, copy: true }, msg('info', 'Sample at build time; press the button for new words in your browser.')];
    },
    checks: [{ includes: ['Sample at build time; press the button for new words'] }],
    related: ['random-name-generator', 'random-picker'],
  }),
];

export const FILES_B = [
  FILES({
    slug: 'bandwidth-calculator',
    name: 'Website Bandwidth Calculator',
    title: 'Website Bandwidth Calculator: Monthly Data Transfer Estimate',
    desc: 'Estimate the monthly data transfer a site needs from page size, visitors and pages per visit. Free, private and instant.',
    lead: 'Work out how much data your site sends each month.',
    about:
      'Monthly transfer is the average page weight multiplied by pages per visit and by the number of visits. Enter your average page size, the visits per month and the pages each visitor views, and the tool shows the total in gigabytes, plus the average rate per second over the month. Add a margin for traffic spikes when choosing a hosting plan.',
    steps: ['Enter the average page size.', 'Enter the monthly visits and pages per visit.', 'Read the transfer needed.'],
    faq: [
      [
        'What is a typical page size?',
        'The median page is around 2 megabytes today, mostly images and scripts. Check yours in the browser developer tools under the network tab.',
      ],
      [
        'Does caching reduce bandwidth?',
        'Yes. Returning visitors load cached files, and a content delivery network serves many requests from its own edge, so real transfer from your server can be much lower.',
      ],
      [
        'How much margin should I leave?',
        'A margin of 50 to 100 percent is common, since traffic is uneven and one popular post can bring several times a normal month.',
      ],
      ['What are the units?', 'This tool uses decimal units: 1 gigabyte is 1,000 megabytes, matching how hosts bill transfer.'],
    ],
    fields: [
      f.num('page', 'Average page size (MB)', 2, { min: 0, step: 0.1 }),
      f.num('visits', 'Visits per month', 50000, { min: 0, step: 100 }),
      f.num('pages', 'Pages per visit', 2.5, { min: 0, step: 0.1 }),
    ],
    run: (v) => {
      const [p, vi, pg] = [num(v.page), num(v.visits), num(v.pages)];
      if (![p, vi, pg].every((x) => x >= 0)) return [msg('error', 'Enter numbers of zero or more.')];
      const gb = (p * vi * pg) / 1000;
      return [
        stats(
          ['Monthly transfer', `${gb.toLocaleString('en-US', { maximumFractionDigits: 1 })} GB`],
          ['With 50% margin', `${(gb * 1.5).toLocaleString('en-US', { maximumFractionDigits: 1 })} GB`],
          ['Average rate', `${((gb * 8000) / (30 * 86400)).toFixed(3)} Mbit/s`],
        ),
      ];
    },
    checks: [
      { includes: ['Monthly transfer: 250 GB', 'With 50% margin: 375 GB', 'Average rate: 0.772 Mbit/s'] },
      { values: { page: '-1' }, includes: ['zero or more'] },
    ],
    related: ['download-time-calculator', 'file-size-converter'],
  }),
  FILES({
    slug: 'storage-converter-capacity',
    name: 'Storage Capacity Real Size Calculator',
    title: 'Drive Capacity Calculator: Why a 1 TB Drive Shows Less',
    desc: 'See why a drive sold as 1 TB shows as about 931 GB in your system, with decimal and binary units side by side. Free and instant.',
    lead: 'Enter the advertised size of a drive and see the size your computer reports.',
    about:
      'Makers count a terabyte as 1,000,000,000,000 bytes, while many operating systems divide by powers of 1,024 and so show a smaller number. Neither is wrong: the units differ, with decimal GB for makers and binary GiB for Windows. A drive sold as 1 TB shows as about 931 GiB. The difference grows with the size of the drive.',
    steps: ['Enter the advertised size and unit.', 'Read the size in binary units.', 'Compare with what your system shows.'],
    faq: [
      ['Is any space missing?', 'No. The same number of bytes is counted in different units. A 1 TB drive has 1,000,000,000,000 bytes, which is 931.3 GiB.'],
      [
        'Why do the units differ?',
        'Decimal units follow the SI system (kilo means 1,000). Computers address memory in powers of two, so binary units, such as the gibibyte (1,024 cubed), were defined for them.',
      ],
      [
        'Does macOS show the same?',
        'Modern macOS uses decimal units, so a 1 TB drive appears as 1 TB. Windows still divides by 1,024 but labels the result GB.',
      ],
      [
        'Is there space lost to formatting?',
        'Yes, a little. The file system keeps some space for its own structures, so the usable space is slightly lower than the figure shown here.',
      ],
    ],
    fields: [
      f.num('size', 'Advertised size', 1, { min: 0, step: 0.1 }),
      f.select('unit', 'Unit', 'TB', [
        ['GB', 'GB'],
        ['TB', 'TB'],
      ]),
    ],
    run: (v) => {
      const s = num(v.size);
      if (!(s >= 0)) return [msg('error', 'Enter a size of zero or more.')];
      const bytes = s * (v.unit === 'TB' ? 1e12 : 1e9);
      return [
        stats(
          ['Bytes', bytes.toLocaleString('en-US', { maximumFractionDigits: 0 })],
          ['In GiB (Windows "GB")', (bytes / 1024 ** 3).toFixed(1)],
          ['In TiB', (bytes / 1024 ** 4).toFixed(2)],
          ['Difference', `${((1 - bytes / 1024 ** (v.unit === 'TB' ? 4 : 3) / s) * 100).toFixed(1)}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Bytes: 1,000,000,000,000', 'In GiB (Windows "GB"): 931.3', 'In TiB: 0.91', 'Difference: 9.1%'] },
      { values: { size: '500', unit: 'GB' }, includes: ['In GiB (Windows "GB"): 465.7'] },
    ],
    related: ['file-size-converter', 'media-file-size-estimator'],
  }),
];
