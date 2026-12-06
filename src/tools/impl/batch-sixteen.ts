import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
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
const iso = (y: number, m: number, d: number): string => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const words = (s: string): string[] =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

export const TEXT_R = [
  TEXT({
    slug: 'snake-case-converter',
    name: 'Snake Case Converter',
    title: 'Snake Case Converter: Turn Text Into snake_case',
    desc: 'Convert words, camelCase and kebab-case into snake_case, with lower-case words joined by underscores. Free, private and instant.',
    lead: 'Type a phrase or a name and get it in snake_case, one result per line.',
    about:
      'Snake case writes words in lower case joined by underscores, as in user_first_name. It is the usual style for variable and function names in Python and Ruby, for database column names and for many file names. The tool splits your text at spaces, hyphens, underscores and the joins in camelCase, lowers every word and joins them with an underscore. Each line of your input is converted separately.',
    steps: ['Type or paste your text, one name per line.', 'Read the snake_case result.', 'Copy it into your code or database.'],
    faq: [
      [
        'Where is snake case used?',
        'In Python and Ruby variable and function names, in SQL column names, in file names on many systems and in the keys of JSON from many web services.',
      ],
      [
        'How does it split camelCase?',
        'A capital letter that follows a lower-case letter or a digit starts a new word, so helloWorld becomes hello_world. Runs of capitals such as in URL are kept together.',
      ],
      [
        'What happens to punctuation?',
        'Anything that is not a letter or a digit is treated as a break between words and removed, so a comma or a full stop does not appear in the result.',
      ],
      [
        'What is the all-caps version called?',
        'Screaming snake case, such as MAX_RETRY_COUNT, used for constants. Convert to snake case and then to upper case to get it.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Hello World Foo\nhelloWorld-fooBar', { rows: 4 })],
    run: (v) => [
      out(
        v.t
          .split(/\r?\n/)
          .map((l) => words(l).join('_').toLowerCase())
          .join('\n'),
        'snake_case',
        4,
      ),
    ],
    checks: [{ includes: ['hello_world_foo', 'hello_world_foo_bar'] }, { values: { t: 'User First Name' }, includes: ['user_first_name'] }],
    related: ['camelcase-converter', 'case-converter'],
  }),
  TEXT({
    slug: 'kebab-case-converter',
    name: 'Kebab Case Converter',
    title: 'Kebab Case Converter: Turn Text Into kebab-case',
    desc: 'Convert words, camelCase and snake_case into kebab-case, lower-case words joined by hyphens, for URLs and CSS. Free and instant.',
    lead: 'Type a phrase or a name and get it in kebab-case, one result per line.',
    about:
      'Kebab case joins lower-case words with hyphens, as in my-blog-post. It is the standard style for web addresses, CSS class names and many file names, because hyphens read as word breaks to people and to search engines. The tool breaks your text at spaces, underscores and camelCase joins, lowers the words and joins them with hyphens. Accented letters are kept, so remove them first if your address must be plain ASCII.',
    steps: ['Type or paste your text, one name per line.', 'Read the kebab-case result.', 'Copy it into your address or stylesheet.'],
    faq: [
      [
        'Why use hyphens in web addresses?',
        'Search engines treat a hyphen as a space between words, while an underscore joins them into one word, so hyphens give better matching for the words in an address.',
      ],
      [
        'Is kebab case the same as a slug?',
        'Close. A slug is also lower case with hyphens, and often drops accents and symbols. Use the slug generator when you need a fully URL-safe result.',
      ],
      [
        'Where is it used in code?',
        'CSS class names such as nav-bar, custom HTML elements, command-line flags and package names in npm are usually written in kebab case.',
      ],
      ['Why the name?', 'The words look like pieces of meat on a skewer, with the hyphens as the stick. The style is also called dash case or lisp case.'],
    ],
    fields: [f.area('t', 'Text', 'Hello World Foo\nhelloWorld_fooBar', { rows: 4 })],
    run: (v) => [
      out(
        v.t
          .split(/\r?\n/)
          .map((l) => words(l).join('-').toLowerCase())
          .join('\n'),
        'kebab-case',
        4,
      ),
    ],
    checks: [{ includes: ['hello-world-foo', 'hello-world-foo-bar'] }, { values: { t: 'My Blog Post' }, includes: ['my-blog-post'] }],
    related: ['snake-case-converter', 'slug-generator'],
  }),
  TEXT({
    slug: 'remove-numbers-from-text',
    name: 'Remove Numbers From Text',
    title: 'Remove Numbers From Text: Delete All Digits',
    desc: 'Strip every digit from a text, with an option to tidy the extra spaces that are left behind. Free, private and instant.',
    lead: 'Paste text and delete all the numbers from it.',
    about:
      'Removing digits is useful for cleaning lists that have been numbered, for stripping years and codes out of names and for preparing text for word analysis. The tool deletes every digit from 0 to 9 in what you paste. Signs and separators that went with a number, such as a decimal point or a comma, are not removed, because they may belong to the text. Tick the tidy option to collapse the double spaces that removal can leave.',
    steps: ['Paste your text.', 'Choose whether to tidy extra spaces.', 'Copy the result.'],
    faq: [
      [
        'Does it remove the decimal point from 3.14?',
        'Only the digits go, so 3.14 becomes a lone full stop. Check the result if your text has decimals, and remove stray marks by hand or with the punctuation tool.',
      ],
      [
        'Does it remove numbers written as words?',
        'No. Only digits are removed. Words such as three or twenty stay where they are, as they are ordinary text.',
      ],
      ['What does tidy extra spaces do?', 'It turns runs of spaces into a single space and trims each line, so a gap left by a removed number does not show.'],
      [
        'Are digits in other scripts removed?',
        'Yes. Any character that is a decimal digit, including Arabic-Indic digits, is deleted, along with the plain 0 to 9.',
      ],
    ],
    fields: [f.area('t', 'Text', 'abc123def 45 ghi', { rows: 4 }), f.check('tidy', 'Tidy extra spaces', false)],
    run: (v) => {
      const r = v.t.replace(/\p{Nd}/gu, '');
      return [
        out(
          isOn(v.tidy)
            ? r
                .split(/\r?\n/)
                .map((l) => l.replace(/ {2,}/g, ' ').trim())
                .join('\n')
            : r,
          'Result',
          4,
        ),
      ];
    },
    checks: [{ includes: ['abcdef  ghi'] }, { values: { tidy: 'true' }, includes: ['abcdef ghi'] }],
    related: ['remove-punctuation', 'text-cleaner'],
  }),
  TEXT({
    slug: 'remove-accents',
    name: 'Remove Accents From Text',
    title: 'Remove Accents: Turn é, ü and ñ Into Plain Letters',
    desc: 'Remove accents and diacritical marks from letters, turning café into cafe and naïve into naive. Free, private and instant.',
    lead: 'Paste text with accented letters and get plain letters back.',
    about:
      'Accents and other marks on letters, such as the acute in é or the tilde in ñ, can cause trouble in file names, web addresses, search and databases that expect plain letters. The tool splits each accented letter into its base letter and its mark, then drops the mark, so café becomes cafe. Letters that are separate characters, not marked ones, such as ß, ø and æ, have no mark to remove and are left as they are.',
    steps: ['Paste your text.', 'Read the plain version.', 'Copy it where you need it.'],
    faq: [
      [
        'Which letters are not changed?',
        'Letters that are distinct characters, such as the German ß, the Scandinavian ø and æ, the Polish ł and the Icelandic þ, have no separate mark and stay as they are.',
      ],
      [
        'Is the meaning of a word kept?',
        'Usually, but not always. In some languages an accent changes the word, as in the Spanish si and sí, so use the plain form for matching and searching, not for display.',
      ],
      [
        'How does it work?',
        'It uses Unicode normalisation to split each letter into a base and its combining marks, then deletes the marks, a standard and reliable method.',
      ],
      [
        'Why remove accents for search?',
        'People often type without accents, so matching both the marked and plain forms helps them find what they want. Slugs and file names also stay safer.',
      ],
    ],
    fields: [f.area('t', 'Text', 'café naïve Zoë', { rows: 4 })],
    run: (v) => [out(v.t.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC'), 'Plain text', 4)],
    checks: [{ includes: ['cafe naive Zoe'] }, { values: { t: 'señor Müller' }, includes: ['senor Muller'] }],
    related: ['slug-generator', 'filename-sanitizer'],
  }),
  TEXT({
    slug: 'swap-case-converter',
    name: 'Swap Case Converter',
    title: 'Swap Case Converter: Flip Upper and Lower Case',
    desc: 'Swap the case of every letter in a text, so capitals become small letters and small letters become capitals. Free, private and instant.',
    lead: 'Type text and flip the case of every letter.',
    about:
      'Swapping case turns every capital into a lower-case letter and every lower-case letter into a capital, so Hello World becomes hELLO wORLD. It is handy for repairing text typed with the caps lock key on by mistake, where the capitals and small letters came out the wrong way round. Digits, spaces and punctuation are untouched, and letters in any alphabet that has two cases are handled.',
    steps: ['Type or paste your text.', 'Read the swapped text.', 'Copy it where you need it.'],
    faq: [
      [
        'When is this useful?',
        'When you typed with the caps lock on and the shift key reversed the case, so a sentence came out as hELLO. Swapping case puts it right at once.',
      ],
      [
        'Does it work for other languages?',
        'Yes, for any alphabet with capitals and small letters, such as Greek, Cyrillic and accented Latin. Scripts with no case, such as Chinese, are left alone.',
      ],
      [
        'What about the German sharp s?',
        'The small ß has no single capital form, so it may become SS, or stay unchanged, depending on the browser, which can change the length of the text.',
      ],
      [
        'Is it the same as toggle case?',
        'Yes. Toggle case, invert case and swap case all mean the same operation. It is not the same as alternating case, which switches on every letter.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Hello World', { rows: 4 })],
    run: (v) => [out([...v.t].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(''), 'Swapped text', 4)],
    checks: [{ includes: ['hELLO wORLD'] }, { values: { t: 'aBc 123' }, includes: ['AbC 123'] }],
    related: ['alternating-case-converter', 'case-converter'],
  }),
];

export const DEVELOPER_P = [
  DEV({
    slug: 'sql-string-escaper',
    name: 'SQL String Escaper',
    title: 'SQL String Escaper: Double the Single Quotes in a Value',
    desc: 'Escape single quotes in text for use inside an SQL string literal by doubling them, with optional surrounding quotes. Free and private.',
    lead: 'Paste a value and get it ready to put inside an SQL string.',
    about:
      "In standard SQL a string is written between single quotes, and a single quote inside the string is written as two. So O'Brien becomes 'O''Brien'. The tool doubles the quotes for you and can add the surrounding quotes. It is meant for writing one-off queries and scripts by hand. In an application, never build SQL by pasting values into text: use parameterised queries, which are immune to injection.",
    steps: ['Paste the value.', 'Choose whether to add surrounding quotes.', 'Copy the escaped text into your query.'],
    faq: [
      [
        'Is escaping enough to prevent SQL injection?',
        'Not reliably. Escaping rules differ between databases and are easy to get wrong. Use parameterised queries in code, and use this tool only for one-off scripts.',
      ],
      [
        'Do all databases double the quote?',
        'The SQL standard does, and PostgreSQL, SQL Server, Oracle and SQLite follow it. MySQL also allows a backslash, which this tool does not add or escape.',
      ],
      [
        'What about double quotes?',
        'Inside a single-quoted string, double quotes need no escaping, so they are left as they are. They matter only for identifiers such as table names.',
      ],
      [
        'Does it handle several lines?',
        'Yes. Line breaks stay inside the value, and the whole text is treated as one string, so a multi-line value becomes one literal.',
      ],
    ],
    fields: [f.area('t', 'Value', "O'Brien", { rows: 3 }), f.check('wrap', 'Add surrounding quotes', true)],
    run: (v) => {
      const e = v.t.replace(/'/g, "''");
      return [out(isOn(v.wrap) ? `'${e}'` : e, 'SQL string', 3)];
    },
    checks: [{ includes: ["'O''Brien'"] }, { values: { wrap: 'false', t: "it's" }, includes: ["it''s"] }],
    related: ['sql-in-clause-builder', 'sql-formatter'],
  }),
  DEV({
    slug: 'csv-field-escaper',
    name: 'CSV Field Escaper',
    title: 'CSV Field Escaper: Quote Values So They Fit in a CSV File',
    desc: 'Quote text for a CSV file, wrapping fields that hold commas, quotes or line breaks and doubling any quotation marks. Free and private.',
    lead: 'Paste values, one per line, and get them ready to use as CSV fields.',
    about:
      'A value in a CSV file must be put between double quotes if it contains a comma, a double quote or a line break, and any double quote inside it is written twice. So say "hi" becomes "say ""hi""". Without this a program reading the file splits the value in the wrong place. The tool applies the rule to each line you give it, as one field per line, and can quote every value.',
    steps: ['Paste one value per line.', 'Choose whether to quote every value.', 'Copy the fields into your CSV file.'],
    faq: [
      [
        'When is quoting needed?',
        'When a value holds a comma, a double quote or a line break. Plain values need no quotes, though quoting them is allowed and harmless.',
      ],
      [
        'How are quotes inside a value written?',
        'Doubled. A single double quote inside a quoted value is written as two, so the reader knows it is part of the text and not the end of the field.',
      ],
      [
        'What about a different separator?',
        'This tool follows the comma rule. For semicolons or tabs, the same idea applies, with the field quoted when it holds the separator you use.',
      ],
      [
        'Can a field contain a line break?',
        'Yes, if it is quoted. Because this tool takes one field per line, it cannot make a field with a line break from several lines.',
      ],
    ],
    fields: [f.area('t', 'Values (one per line)', 'plain\na,b\nsay "hi"', { rows: 5 }), f.check('all', 'Quote every value', false)],
    run: (v) => [
      out(
        v.t
          .split(/\r?\n/)
          .map((l) => (isOn(v.all) || /[",]/.test(l) ? `"${l.replace(/"/g, '""')}"` : l))
          .join('\n'),
        'CSV fields',
        5,
      ),
    ],
    checks: [{ includes: ['plain\n"a,b"\n"say ""hi"""'] }, { values: { all: 'true', t: 'x' }, includes: ['"x"'] }],
    related: ['csv-to-json', 'delimiter-converter'],
  }),
  DEV({
    slug: 'git-branch-name-generator',
    name: 'Git Branch Name Generator',
    title: 'Git Branch Name Generator: Turn a Task Title Into a Branch Name',
    desc: 'Turn a task or ticket title into a clean Git branch name, with a type prefix and an optional ticket number. Free, private and instant.',
    lead: 'Type a task title and get a tidy branch name for it.',
    about:
      'A good branch name is short, lower case and made of words joined by hyphens, with a prefix that says what kind of work it is, such as feature or fix. Teams often add a ticket number so the branch links back to the task. The tool turns your title into that form, drops symbols that Git does not allow in names, and cuts the result to a sensible length so that it is easy to type and to read in a list.',
    steps: ['Type the task title.', 'Choose the type and add a ticket number if you have one.', 'Copy the branch name.'],
    faq: [
      [
        'What characters are not allowed in branch names?',
        'Spaces, tildes, carets, colons, question marks, asterisks, square brackets and backslashes, and a name cannot end with a dot or contain two dots in a row.',
      ],
      [
        'Why use a prefix like feature?',
        'It sorts branches into groups in lists and lets tools and teams treat them differently, for example running extra checks on release branches.',
      ],
      [
        'How long can a branch name be?',
        'Git has no small limit, but long names are awkward in a terminal and in pull request titles. The tool keeps the words part to about fifty characters.',
      ],
      [
        'Should I include the ticket number?',
        'If your team uses a tracker, yes. It links the branch to the task, and many tools update the ticket automatically from the number in the name.',
      ],
    ],
    fields: [
      f.select('type', 'Type', 'feature', [
        ['feature', 'feature'],
        ['fix', 'fix'],
        ['chore', 'chore'],
        ['docs', 'docs'],
        ['refactor', 'refactor'],
      ]),
      f.text('ticket', 'Ticket number (optional)', ''),
      f.text('title', 'Task title', 'Fix login bug #42'),
    ],
    run: (v) => {
      const slug = words(v.title).join('-').toLowerCase().slice(0, 50).replace(/-+$/, '');
      if (!slug) return [msg('error', 'Enter a title with some letters or digits.')];
      const t = words(v.ticket).join('-').toLowerCase();
      return [out(`${v.type}/${t ? `${t}-` : ''}${slug}`, 'Branch name', 2), out(`git switch -c ${v.type}/${t ? `${t}-` : ''}${slug}`, 'Command', 2)];
    },
    checks: [
      { includes: ['feature/fix-login-bug-42'] },
      { values: { ticket: 'ABC-12' }, includes: ['feature/abc-12-fix-login-bug-42', 'git switch -c feature/abc-12-'] },
      { values: { title: '!!!' }, includes: ['Enter a title'] },
    ],
    related: ['gitignore-generator', 'slug-generator'],
  }),
  DEV({
    slug: 'docker-run-command-builder',
    name: 'Docker Run Command Builder',
    title: 'Docker Run Command Builder: Build a docker run Line',
    desc: 'Build a docker run command from an image, a name, ports, environment variables and a volume. Free, private and instant.',
    lead: 'Fill in the image and options to get the docker run command.',
    about:
      'The docker run command starts a container from an image, and its options are easy to forget. Detach runs it in the background, a name makes it easy to refer to, a port mapping connects a port on your machine to one in the container, and environment variables and volumes pass in settings and files. The tool puts the options you pick in the usual order. It builds the text only and never runs anything.',
    steps: ['Enter the image and the options you need.', 'Read the command.', 'Copy it into your terminal.'],
    faq: [
      [
        'What does the port mapping mean?',
        "The first number is the port on your computer and the second is the port inside the container, so 8080:80 opens the container's port 80 at port 8080 on your machine.",
      ],
      [
        'What is the difference between detach and remove?',
        'Detach, -d, runs the container in the background. Remove, --rm, deletes the container when it stops, which keeps your system tidy for short jobs.',
      ],
      [
        'How do I pass several environment variables?',
        'Write one KEY=value pair per line. Each becomes its own -e option, and a value with spaces is put in quotes for you.',
      ],
      [
        'Is a volume path the same on every system?',
        'No. Windows paths and Linux paths differ, so check the format your system expects, such as an absolute path on the left of the colon.',
      ],
    ],
    fields: [
      f.text('image', 'Image', 'nginx'),
      f.text('name', 'Container name (optional)', 'web'),
      f.text('hp', 'Host port (optional)', '8080'),
      f.text('cp', 'Container port (optional)', '80'),
      f.area('env', 'Environment variables (KEY=value per line)', '', { rows: 3, mono: true }),
      f.text('vol', 'Volume (optional, host:container)', ''),
      f.check('d', 'Detach (-d)', true),
      f.check('rm', 'Remove when stopped (--rm)', false),
    ],
    run: (v) => {
      if (!v.image.trim()) return [msg('error', 'Enter an image name, such as nginx.')];
      const q = (s: string): string => (/\s/.test(s) ? `"${s}"` : s);
      const p: string[] = ['docker run'];
      if (isOn(v.d)) p.push('-d');
      if (isOn(v.rm)) p.push('--rm');
      if (v.name.trim()) p.push('--name', v.name.trim());
      if (v.hp.trim() && v.cp.trim()) p.push('-p', `${v.hp.trim()}:${v.cp.trim()}`);
      for (const e of v.env
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean))
        p.push('-e', q(e));
      if (v.vol.trim()) p.push('-v', q(v.vol.trim()));
      p.push(v.image.trim());
      return [out(p.join(' '), 'Command', 3)];
    },
    checks: [
      { includes: ['docker run -d --name web -p 8080:80 nginx'] },
      { values: { env: 'A=1\nB=2', d: 'false', rm: 'true' }, includes: ['docker run --rm --name web -p 8080:80 -e A=1 -e B=2 nginx'] },
      { values: { image: '' }, includes: ['Enter an image'] },
    ],
    related: ['curl-command-builder', 'gitignore-generator'],
  }),
];

export const DATA_O = [
  DATA({
    slug: 'exponential-moving-average',
    name: 'Exponential Moving Average Calculator',
    title: 'Exponential Moving Average Calculator for a Series',
    desc: 'Work out the exponential moving average of a series of values for a smoothing factor between 0 and 1. Free, private and instant.',
    lead: 'Paste a series of values in order and choose a smoothing factor.',
    about:
      'An exponential moving average smooths a series by giving the newest values the most weight. Each new average is the smoothing factor times the latest value plus one minus the factor times the previous average, starting from the first value. A factor near 1 follows the data closely, and one near 0 smooths heavily. Traders, engineers and analysts use it to see a trend through noise. The tool shows the average beside each value.',
    steps: ['Paste your values in time order.', 'Enter the smoothing factor.', 'Read the average for each step.'],
    faq: [
      [
        'How do I choose the smoothing factor?',
        'A common choice is two divided by the number of periods plus one, so a 9 period average uses about 0.2. Larger values react faster to changes.',
      ],
      [
        'How does it differ from a simple moving average?',
        'A simple average weights the last few values equally and drops older ones. An exponential average weights all values, with the weight falling steadily for older ones.',
      ],
      [
        'What is the first value?',
        'The first average is set equal to the first data value, which is the usual starting point when there is no earlier average to build on.',
      ],
      ['Is this investment advice?', 'No. It is a calculation for numbers you supply. Moving averages describe the past and do not predict future prices.'],
    ],
    fields: [f.area('n', 'Values in order', '1 2 3 4', { rows: 3 }), f.num('a', 'Smoothing factor (0 to 1)', 0.5, { min: 0.01, max: 1, step: 0.05 })],
    run: (v) => {
      const n = nums(v.n);
      const a = num(v.a);
      if (typeof n === 'string') return [msg('error', n)];
      if (!(a > 0 && a <= 1)) return [msg('error', 'The smoothing factor must be above 0 and at most 1.')];
      if (n.length < 2) return [msg('info', 'Enter at least two values.')];
      let e = n[0];
      return [
        {
          kind: 'table',
          head: ['Value', 'Average'],
          rows: n.map((x, i) => {
            e = i === 0 ? x : a * x + (1 - a) * e;
            return [String(x), r4(e)];
          }),
        },
      ];
    },
    checks: [{ includes: ['1\t1', '2\t1.5', '3\t2.25', '4\t3.125'] }, { values: { a: '0' }, includes: ['above 0'] }],
    related: ['moving-average-calculator', 'running-total-calculator'],
  }),
  DATA({
    slug: 'standard-error-calculator',
    name: 'Standard Error Calculator',
    title: 'Standard Error of the Mean Calculator',
    desc: 'Work out the standard error of the mean from the standard deviation and the sample size. Free, private and instant.',
    lead: 'Enter a standard deviation and a sample size to see the standard error.',
    about:
      'The standard error of the mean shows how much a sample mean is likely to vary from the true mean. It is the standard deviation divided by the square root of the sample size, so it shrinks as the sample grows, but only slowly: four times as many observations halve it. A standard deviation of 10 over 100 observations gives a standard error of 1. It is the building block of confidence intervals.',
    steps: ['Enter the standard deviation.', 'Enter the sample size.', 'Read the standard error.'],
    faq: [
      [
        'What is the difference from the standard deviation?',
        'The standard deviation describes the spread of the individual values. The standard error describes how precisely the mean is known, and is always smaller.',
      ],
      [
        'Why does a larger sample help?',
        'Random errors in individual values average out as more values are included, so the mean is pinned down more tightly.',
      ],
      [
        'How do I get a confidence interval?',
        'Multiply the standard error by 1.96 for a 95 percent interval around the mean. The confidence interval tool does the whole calculation for you.',
      ],
      [
        'Which standard deviation should I use?',
        'The sample standard deviation, dividing by n minus 1, is the usual choice when your data is a sample of a larger group.',
      ],
    ],
    fields: [f.num('sd', 'Standard deviation', 10, { min: 0, step: 0.1 }), f.num('n', 'Sample size', 100, { min: 1, step: 1 })],
    run: (v) => {
      const [sd, n] = [num(v.sd), num(v.n)];
      if (!(sd >= 0) || !(n >= 1)) return [msg('error', 'Enter a standard deviation of zero or more and a sample size of at least 1.')];
      return [stats(['Standard error of the mean', r4(sd / Math.sqrt(n))], ['95% margin of error', r4((1.96 * sd) / Math.sqrt(n))])];
    },
    checks: [{ includes: ['Standard error of the mean: 1', '95% margin of error: 1.96'] }, { values: { n: '0' }, includes: ['at least 1'] }],
    related: ['confidence-interval-calculator', 'variance-calculator'],
  }),
  DATA({
    slug: 'mean-absolute-deviation',
    name: 'Mean Absolute Deviation Calculator',
    title: 'Mean Absolute Deviation Calculator for a List of Numbers',
    desc: 'Work out the mean absolute deviation of a list of numbers, the average distance of the values from their mean. Free and instant.',
    lead: 'Paste numbers and see how far they lie from their mean on average.',
    about:
      'The mean absolute deviation is the average of the distances between each value and the mean, ignoring the direction of each. It measures spread in a way that is easy to explain, since it answers the question of how far a typical value is from the average. Unlike the standard deviation, it does not square the distances, so it gives less weight to unusual values. For 2, 4, 4, 4, 5, 5, 7 and 9 it is 1.5.',
    steps: ['Paste your numbers.', 'Read the mean and the mean absolute deviation.', 'Compare it with the standard deviation if you need to.'],
    faq: [
      [
        'How is it different from the standard deviation?',
        'The standard deviation squares the distances before averaging, so large gaps count for more. The mean absolute deviation treats every gap alike.',
      ],
      [
        'Which one should I use?',
        'The standard deviation is standard in statistics, while the mean absolute deviation is easier to explain and less affected by outliers, and is taught in many school courses.',
      ],
      [
        'Is it the same as the median absolute deviation?',
        'No. That measure uses the median in place of the mean, twice over, and is even more resistant to extreme values.',
      ],
      ['Can it be zero?', 'Only if every number is the same, since then every value sits exactly on the mean and there is no distance at all.'],
    ],
    fields: [f.area('n', 'Numbers', '2 4 4 4 5 5 7 9', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 2) return [msg('info', 'Enter at least two numbers.')];
      const m = n.reduce((a, b) => a + b, 0) / n.length;
      return [stats(['Mean', r4(m)], ['Mean absolute deviation', r4(n.reduce((a, b) => a + Math.abs(b - m), 0) / n.length)])];
    },
    checks: [{ includes: ['Mean: 5', 'Mean absolute deviation: 1.5'] }, { values: { n: '3 3 3' }, includes: ['Mean absolute deviation: 0'] }],
    related: ['variance-calculator', 'coefficient-of-variation'],
  }),
];

export const SECURITY_O = [
  SECURITY({
    slug: 'hash-type-identifier',
    name: 'Hash Type Identifier',
    title: 'Hash Type Identifier: Which Algorithm Made This Hash?',
    desc: 'Guess which hash algorithm produced a hexadecimal hash from its length, such as MD5, SHA-1 or SHA-256. Free, private and instant.',
    lead: 'Paste a hash and see which algorithms produce a value of that length.',
    about:
      'Different hash algorithms produce digests of different lengths, so the length of a hexadecimal hash is a good first clue to the algorithm. Thirty-two hex digits is the length of MD5, forty is SHA-1, sixty-four is SHA-256 and one hundred and twenty-eight is SHA-512. The length is only a hint, because several algorithms share a length. MD5 and SHA-1 are broken for security, so avoid them for passwords and signatures.',
    steps: ['Paste the hash.', 'Read its length and the likely algorithms.', 'Check the source system if the length is shared.'],
    faq: [
      [
        'Is the length enough to be sure?',
        'No. Several algorithms share a length, for example MD5 and NTLM are both 32 digits. The length narrows the list, and the system that made the hash settles it.',
      ],
      [
        'Which algorithms are still safe?',
        'SHA-256 and SHA-512 and the SHA-3 family are fine for integrity. For passwords use a slow, salted method such as bcrypt, scrypt or Argon2, never a plain hash.',
      ],
      [
        'What if my hash has other characters?',
        'A plain hash is hexadecimal, so only 0 to 9 and a to f. Other forms, such as base64 or a string that starts with a dollar sign, are encoded or formatted hashes.',
      ],
      ['Does the tool try to crack the hash?', 'No. It only reads the length. It never sends the hash anywhere and cannot reverse it.'],
    ],
    fields: [f.text('h', 'Hash (hexadecimal)', 'd41d8cd98f00b204e9800998ecf8427e')],
    run: (v) => {
      const h = v.h.trim();
      if (!/^[0-9a-f]+$/i.test(h)) return [msg('error', 'A plain hash uses only the hex digits 0 to 9 and a to f.')];
      const m: Record<number, string> = {
        8: 'CRC-32, Adler-32',
        16: 'MD2 truncated, half-size hashes',
        32: 'MD5, NTLM, MD4',
        40: 'SHA-1',
        56: 'SHA-224, SHA3-224',
        64: 'SHA-256, SHA3-256, BLAKE2s',
        96: 'SHA-384, SHA3-384',
        128: 'SHA-512, SHA3-512, Whirlpool, BLAKE2b',
      };
      return [
        stats(
          ['Length', `${h.length} hex digits`],
          ['Bits', String(h.length * 4)],
          ['Likely algorithms', m[h.length] ?? 'No common algorithm uses this length'],
        ),
      ];
    },
    checks: [
      { includes: ['Length: 32 hex digits', 'Bits: 128', 'Likely algorithms: MD5, NTLM, MD4'] },
      { values: { h: 'a'.repeat(64) }, includes: ['SHA-256'] },
      { values: { h: 'xyz' }, includes: ['hex digits'] },
    ],
    related: ['hash-generator', 'crc32-checksum'],
  }),
];

export const TIME_O = [
  TIME({
    slug: 'am-pm-converter',
    name: '12-Hour and 24-Hour Time Converter',
    title: '12-Hour and 24-Hour Clock Converter: AM PM to Military Time',
    desc: 'Convert a time between the 12-hour clock with AM and PM and the 24-hour clock, also called military time. Free, private and instant.',
    lead: 'Type a time like 14:30 or 2:30 PM to convert it to the other clock.',
    about:
      'Most of the world writes times on a 24-hour clock, from 00:00 at midnight to 23:59, while the United States and some other countries use a 12-hour clock with AM and PM. The tool converts either way. Midnight is 12:00 AM or 00:00 and noon is 12:00 PM, the two cases that confuse most people. Type a time with AM or PM to get the 24-hour form, or without it to get the 12-hour form.',
    steps: ['Type a time with or without AM or PM.', 'Read the converted time.', 'Copy it into your schedule.'],
    faq: [
      ['What is 12:00 AM?', 'Midnight, the start of the day, which is 00:00 on the 24-hour clock. People sometimes write it as 12 midnight to avoid mix-ups.'],
      ['What is 12:00 PM?', 'Noon, which is 12:00 on the 24-hour clock. The hour after noon is 1:00 PM, or 13:00.'],
      [
        'How do I convert in my head?',
        'For times after noon, add 12 to the hour on the 12-hour clock, so 3 PM is 15:00. For the morning the hour is unchanged, except that 12 AM is 00.',
      ],
      [
        'Why is it called military time?',
        'Armed forces and emergency services use the 24-hour clock to avoid confusion between morning and evening, and it is written without a colon in some of them.',
      ],
    ],
    fields: [f.text('t', 'Time', '14:30')],
    run: (v) => {
      const m = /^(\d{1,2}):([0-5]\d)\s*(am|pm)?$/i.exec(v.t.trim());
      if (!m) return [msg('error', 'Write the time as 14:30 or 2:30 PM.')];
      let h = Number(m[1]);
      const mm = m[2];
      if (m[3]) {
        if (h < 1 || h > 12) return [msg('error', 'With AM or PM the hour must be from 1 to 12.')];
        const pm = m[3].toLowerCase() === 'pm';
        return [stats(['Converted', `${String(pm ? (h % 12) + 12 : h % 12).padStart(2, '0')}:${mm}`], ['Clock', '24-hour'])];
      }
      if (h > 23) return [msg('error', 'On the 24-hour clock the hour must be from 0 to 23.')];
      const suffix = h >= 12 ? 'PM' : 'AM';
      h = h % 12 === 0 ? 12 : h % 12;
      return [stats(['Converted', `${h}:${mm} ${suffix}`], ['Clock', '12-hour'])];
    },
    checks: [
      { includes: ['Converted: 2:30 PM'] },
      { values: { t: '12:00 AM' }, includes: ['Converted: 00:00'] },
      { values: { t: '00:15' }, includes: ['Converted: 12:15 AM'] },
      { values: { t: '12:00' }, includes: ['Converted: 12:00 PM'] },
      { values: { t: '11:45 PM' }, includes: ['Converted: 23:45'] },
      { values: { t: '25:00' }, includes: ['0 to 23'] },
    ],
    related: ['seconds-to-time', 'time-zone-converter'],
  }),
  TIME({
    slug: 'daylight-saving-dates',
    name: 'Daylight Saving Time Dates',
    title: 'Daylight Saving Time Dates: US and EU Clock Changes by Year',
    desc: 'Find the dates when daylight saving time starts and ends in the United States and in the European Union for any year from 2007. Free and instant.',
    lead: 'Enter a year to see when the clocks change in the US and in the EU.',
    about:
      'In the United States, daylight saving time starts on the second Sunday of March and ends on the first Sunday of November, with the change at 2 in the morning local time. In the European Union the clocks go forward on the last Sunday of March and back on the last Sunday of October, at 1 in the morning universal time. The tool works the dates out from these rules. Governments can change them, so check official sources for planning.',
    steps: ['Enter a year.', 'Read the start and end dates for each region.', 'Check the official source for the current year.'],
    faq: [
      [
        'Which way do the clocks move?',
        'Forward one hour in spring, losing an hour of sleep, and back one hour in autumn. The saying is spring forward, fall back.',
      ],
      [
        'Do all countries change their clocks?',
        'No. Many countries near the equator never do, and several others stopped. Arizona and Hawaii in the United States do not change either.',
      ],
      [
        'Why are the US and EU dates different?',
        'They follow separate laws. The result is that for a few weeks in spring and autumn, the time difference between the two regions is an hour different from the rest of the year.',
      ],
      [
        'Is the rule sure to hold?',
        'Not forever. Both regions have debated ending the clock change, so treat the dates as the current rule and confirm for the year you are planning.',
      ],
    ],
    fields: [f.num('y', 'Year', 2026, { min: 2007, max: 2100, step: 1 })],
    run: (v) => {
      const y = num(v.y);
      if (!Number.isInteger(y) || y < 2007 || y > 2100) return [msg('error', 'Enter a year from 2007 to 2100.')];
      const dow = (m: number, d: number): number => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      const nth = (m: number, n: number): number => 1 + ((7 - dow(m, 1)) % 7) + 7 * (n - 1);
      const last = (m: number): number => {
        const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
        return dim - dow(m, dim);
      };
      return [
        {
          kind: 'table',
          head: ['Region', 'Starts', 'Ends'],
          rows: [
            ['United States', iso(y, 3, nth(3, 2)), iso(y, 11, nth(11, 1))],
            ['European Union', iso(y, 3, last(3)), iso(y, 10, last(10))],
          ],
        },
      ];
    },
    checks: [
      { includes: ['United States\t2026-03-08\t2026-11-01', 'European Union\t2026-03-29\t2026-10-25'] },
      { values: { y: '2025' }, includes: ['2025-03-09\t2025-11-02', '2025-03-30\t2025-10-26'] },
      { values: { y: '1999' }, includes: ['2007 to 2100'] },
    ],
    related: ['time-zone-converter', 'nth-weekday-finder'],
  }),
];

export const DESIGN_O = [
  DESIGN({
    slug: 'css-transition-generator',
    name: 'CSS Transition Generator',
    title: 'CSS Transition Generator: Write a transition Rule',
    desc: 'Build a CSS transition declaration from the property, the duration, the easing and a delay. Free, private and instant.',
    lead: 'Choose the property, duration and easing to get the transition line.',
    about:
      'A CSS transition makes a change in a property, such as a colour or a position, happen smoothly over a set time instead of at once. The shorthand lists the property, the duration, the timing function and an optional delay. Short durations of 0.15 to 0.3 seconds feel responsive for hover effects, and longer ones suit larger movements. The tool writes the line for you. Respect visitors who ask for reduced motion.',
    steps: ['Choose the property and the easing.', 'Enter the duration and the delay.', 'Copy the line into your stylesheet.'],
    faq: [
      [
        'What do the easing names mean?',
        'Ease starts slowly, speeds up and slows at the end. Ease-in starts slowly, ease-out ends slowly, ease-in-out does both and linear keeps a steady speed.',
      ],
      [
        'Should I transition all properties?',
        'It is convenient but can animate things you did not intend and costs more to draw. Name the properties you want, such as opacity and transform, for better performance.',
      ],
      [
        'What duration feels right?',
        'Around 0.2 seconds for small hover changes and 0.3 to 0.5 for larger movements. Anything over a second usually feels slow.',
      ],
      [
        'How do I respect reduced motion?',
        'Wrap the animation in a media query for prefers-reduced-motion, and turn off or shorten transitions for visitors who have asked their device to reduce motion.',
      ],
    ],
    fields: [
      f.select('p', 'Property', 'all', [
        ['all', 'all'],
        ['opacity', 'opacity'],
        ['transform', 'transform'],
        ['background-color', 'background-color'],
        ['color', 'color'],
        ['box-shadow', 'box-shadow'],
      ]),
      f.num('d', 'Duration (seconds)', 0.3, { min: 0, max: 10, step: 0.05 }),
      f.select('e', 'Easing', 'ease', [
        ['ease', 'ease'],
        ['ease-in', 'ease-in'],
        ['ease-out', 'ease-out'],
        ['ease-in-out', 'ease-in-out'],
        ['linear', 'linear'],
      ]),
      f.num('delay', 'Delay (seconds)', 0, { min: 0, max: 10, step: 0.05 }),
    ],
    run: (v) => {
      const [d, dl] = [num(v.d), num(v.delay)];
      if (!(d >= 0 && d <= 10) || !(dl >= 0 && dl <= 10)) return [msg('error', 'Enter a duration and a delay from 0 to 10 seconds.')];
      return [out(`transition: ${v.p} ${r4(d)}s ${v.e}${dl > 0 ? ` ${r4(dl)}s` : ''};`, 'CSS', 2)];
    },
    checks: [
      { includes: ['transition: all 0.3s ease;'] },
      { values: { p: 'opacity', e: 'ease-in-out', delay: '0.1' }, includes: ['transition: opacity 0.3s ease-in-out 0.1s;'] },
      { values: { d: '11' }, includes: ['0 to 10'] },
    ],
    related: ['css-filter-generator', 'box-shadow-generator'],
  }),
  DESIGN({
    slug: 'em-to-px-converter',
    name: 'Em to Pixels Converter',
    title: 'Em to Pixels Converter: Convert em Values Using a Base Size',
    desc: 'Convert em units to pixels, or pixels to em, from the base font size of the element. Free, private and instant.',
    lead: 'Enter an em value and the base font size to get pixels, or the other way round.',
    about:
      'An em is a length relative to the font size of an element. If the base font size is 16 pixels, 1.5em is 24 pixels, and 2em is 32. The size an em stands for depends on where it is used, because it follows the font size of the element or its parent, so nested elements can compound. The tool converts between em and pixels for a base size you give, which is 16 pixels by default in browsers.',
    steps: ['Choose the direction.', 'Enter the value and the base size.', 'Read the converted value.'],
    faq: [
      [
        'What is the base size?',
        'The font size that the em refers to. For most text it is the font size of the parent element, which is 16 pixels in a browser unless it has been changed.',
      ],
      [
        'How is em different from rem?',
        'Em follows the nearest parent, so it can compound in nested elements. Rem always follows the root element, so it is easier to reason about for layout.',
      ],
      [
        'Why do my nested sizes get larger and larger?',
        'Because each em is worked out from its parent, a list inside a list at 1.2em ends up 1.44 times the base. Use rem to avoid this.',
      ],
      [
        'Is this the same as the px to rem tool?',
        'It uses the same arithmetic with a different base. Use rem for the root size and em when a size should follow its container.',
      ],
    ],
    fields: [
      f.select('mode', 'Convert', 'em', [
        ['em', 'Em to pixels'],
        ['px', 'Pixels to em'],
      ]),
      f.num('x', 'Value', 1.5, { min: 0, step: 0.1 }),
      f.num('base', 'Base font size (px)', 16, { min: 1, step: 1 }),
    ],
    run: (v) => {
      const [x, b] = [num(v.x), num(v.base)];
      if (!(x >= 0) || !(b > 0)) return [msg('error', 'Enter a value of zero or more and a base size above zero.')];
      return v.mode === 'px' ? [stats(['em', r4(x / b)], ['CSS', `${r4(x / b)}em`])] : [stats(['Pixels', r4(x * b)], ['CSS', `${r4(x * b)}px`])];
    },
    checks: [
      { includes: ['Pixels: 24', 'CSS: 24px'] },
      { values: { mode: 'px', x: '24' }, includes: ['em: 1.5'] },
      { values: { base: '0' }, includes: ['above zero'] },
    ],
    related: ['px-to-rem', 'pixels-to-percent'],
  }),
];

export const BUSINESS_N = [
  BUSINESS({
    slug: 'employee-turnover-calculator',
    name: 'Employee Turnover Rate Calculator',
    title: 'Employee Turnover Rate Calculator: How Many Staff Leave?',
    desc: 'Work out the employee turnover rate and the retention rate from the number of leavers and the average headcount. Free, private and instant.',
    lead: 'Enter the leavers and the average headcount over a period to see the turnover rate.',
    about:
      'Employee turnover is the share of staff who leave in a period. It is the number of leavers divided by the average headcount over the same period, times 100. If 12 people leave a company that averages 150 staff, turnover is 8 percent, and retention is 92 percent. The average headcount is the staff at the start plus the staff at the end, divided by two. Compare the figure with your industry, since typical rates vary widely.',
    steps: ['Enter the number of people who left.', 'Enter the average headcount.', 'Read the turnover and retention rates.'],
    faq: [
      [
        'How do I find the average headcount?',
        'Add the number of staff at the start and at the end of the period and divide by two. For a more exact figure, average the headcount at each month end.',
      ],
      [
        'What is a normal turnover rate?',
        'It varies a lot. Some industries, such as hospitality and retail, see rates above 50 percent a year, while others such as education and government are far lower.',
      ],
      [
        'Should I count people who were dismissed?',
        'Turnover usually counts all leavers. Split voluntary and involuntary leavers if you want to learn why people go.',
      ],
      [
        'Why track it?',
        'Replacing a worker costs recruiting, training and lost output, so a high rate is expensive, and a sudden rise can point to a problem in management or pay.',
      ],
    ],
    fields: [f.num('l', 'Leavers in the period', 12, { min: 0, step: 1 }), f.num('h', 'Average headcount', 150, { min: 1, step: 1 })],
    run: (v) => {
      const [l, h] = [num(v.l), num(v.h)];
      if (!(l >= 0) || !(h > 0)) return [msg('error', 'Enter leavers of zero or more and an average headcount above zero.')];
      return [stats(['Turnover rate', `${r4((l / h) * 100)}%`], ['Retention rate', `${r4(100 - (l / h) * 100)}%`])];
    },
    checks: [{ includes: ['Turnover rate: 8%', 'Retention rate: 92%'] }, { values: { h: '0' }, includes: ['above zero'] }],
    related: ['customer-lifetime-value-calculator', 'meeting-cost-calculator'],
  }),
  BUSINESS({
    slug: 'conversion-rate-calculator',
    name: 'Conversion Rate Calculator',
    title: 'Conversion Rate Calculator: Visitors to Customers',
    desc: 'Work out a conversion rate from the number of visitors and the number who converted, with the visitors needed per conversion. Free and instant.',
    lead: 'Enter visitors and conversions to see the conversion rate.',
    about:
      'The conversion rate is the share of visitors who do what you want, such as buying, signing up or filling in a form. It is the number of conversions divided by the number of visitors, times 100. If 25 of 1,000 visitors buy, the rate is 2.5 percent, or one conversion for every 40 visitors. Typical rates depend heavily on the product and the traffic source, so compare changes in your own rate over time more than other sites.',
    steps: ['Enter the number of visitors.', 'Enter the number of conversions.', 'Read the rate.'],
    faq: [
      [
        'What is a good conversion rate?',
        'For online shops a figure of 2 to 3 percent is often quoted, though it ranges from under 1 percent to over 10 depending on price, product and traffic.',
      ],
      [
        'What counts as a visitor?',
        'Choose one definition and stick to it, such as sessions or unique visitors, so that your rate stays comparable from one period to the next.',
      ],
      [
        'How can I raise the rate?',
        'Test one change at a time, such as a clearer button, faster pages or less form fields, and measure each change over enough visitors to be sure of the result.',
      ],
      [
        'Can the rate be above 100 percent?',
        'Not if each visitor converts once. If a visitor can convert several times, count converting visitors, not conversions, for a meaningful rate.',
      ],
    ],
    fields: [f.num('v', 'Visitors', 1000, { min: 1, step: 10 }), f.num('c', 'Conversions', 25, { min: 0, step: 1 })],
    run: (v) => {
      const [vis, c] = [num(v.v), num(v.c)];
      if (!(vis > 0) || !(c >= 0)) return [msg('error', 'Enter visitors above zero and conversions of zero or more.')];
      return [stats(['Conversion rate', `${r4((c / vis) * 100)}%`], ['Visitors per conversion', c > 0 ? r4(vis / c) : 'No conversions'])];
    },
    checks: [{ includes: ['Conversion rate: 2.5%', 'Visitors per conversion: 40'] }, { values: { v: '0' }, includes: ['above zero'] }],
    related: ['ad-metrics-calculator', 'roi-quick-calculator'],
  }),
  BUSINESS({
    slug: 'ad-metrics-calculator',
    name: 'Ad Metrics Calculator',
    title: 'Ad Metrics Calculator: CTR, CPC, CPM and CPA From Your Spend',
    desc: 'Work out click-through rate, cost per click, cost per thousand impressions and cost per acquisition from an ad campaign. Free and instant.',
    lead: 'Enter the spend, impressions, clicks and conversions of a campaign to see its main ratios.',
    about:
      'Four ratios summarise how an ad campaign performs. The click-through rate is clicks divided by impressions, the cost per click is spend divided by clicks, the cost per mille is the cost of a thousand impressions, and the cost per acquisition is spend divided by conversions. With 500 spent, 100,000 impressions, 2,000 clicks and 50 conversions, the click-through rate is 2 percent and each customer cost 10. The tool also gives the rate at which clicks turned into conversions.',
    steps: ['Enter the spend and the impressions.', 'Enter the clicks and the conversions.', 'Read the ratios.'],
    faq: [
      [
        'What is CPM?',
        'Cost per mille, the cost of a thousand impressions. Many display ads are bought this way, so it lets you compare placements whatever the clicks.',
      ],
      [
        'What is a good click-through rate?',
        'It depends on the channel. Search ads often reach several percent, while display ads are often well under one percent.',
      ],
      [
        'What is the difference between CPC and CPA?',
        'CPC is what you pay for a click. CPA is what you pay for a result, such as a sale, which also depends on how many clicks turn into sales.',
      ],
      [
        'Which number matters most?',
        'Cost per acquisition compared with the profit each customer brings, since it tells you whether the campaign makes money, not just how many clicks it won.',
      ],
    ],
    fields: [
      f.num('s', 'Spend ($)', 500, { min: 0, step: 10 }),
      f.num('i', 'Impressions', 100000, { min: 0, step: 1000 }),
      f.num('c', 'Clicks', 2000, { min: 0, step: 10 }),
      f.num('a', 'Conversions', 50, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [s, i, c, a] = [num(v.s), num(v.i), num(v.c), num(v.a)];
      if (![s, i, c, a].every((x) => x >= 0)) return [msg('error', 'Enter numbers of zero or more.')];
      return [
        stats(
          ['CTR', i > 0 ? `${r4((c / i) * 100)}%` : 'n/a'],
          ['CPC', c > 0 ? `$${money(s / c)}` : 'n/a'],
          ['CPM', i > 0 ? `$${money((s / i) * 1000)}` : 'n/a'],
          ['CPA', a > 0 ? `$${money(s / a)}` : 'n/a'],
          ['Conversion rate', c > 0 ? `${r4((a / c) * 100)}%` : 'n/a'],
        ),
      ];
    },
    checks: [{ includes: ['CTR: 2%', 'CPC: $0.25', 'CPM: $5.00', 'CPA: $10.00', 'Conversion rate: 2.5%'] }, { values: { a: '0' }, includes: ['CPA: n/a'] }],
    related: ['conversion-rate-calculator', 'engagement-rate-calculator'],
  }),
  BUSINESS({
    slug: 'rule-of-72-calculator',
    name: 'Rule of 72 Calculator',
    title: 'Rule of 72 Calculator: How Long to Double Your Money?',
    desc: 'Estimate how many years it takes for money to double at a given yearly return using the rule of 72, and compare it with the exact figure. Free and instant.',
    lead: 'Enter a yearly rate of return to see roughly how long it takes to double.',
    about:
      'The rule of 72 is a mental shortcut. Divide 72 by the yearly percentage growth to get the years it takes for money to double, so at 6 percent it takes about 12 years. The exact time uses logarithms and is 11.9 years at 6 percent, so the shortcut is close for the usual range of rates. It works for anything that compounds, such as savings, inflation or a population. The result is an illustration, not a forecast.',
    steps: ['Enter the yearly growth rate.', 'Read the rule of 72 estimate.', 'Compare with the exact figure.'],
    faq: [
      [
        'Why 72?',
        'It is close to 100 times the natural logarithm of 2, which is about 69.3, and 72 divides neatly by many common rates such as 2, 3, 4, 6, 8, 9 and 12, so it is easy to use.',
      ],
      [
        'How accurate is it?',
        'Within about a percent for rates between 6 and 10 percent. It drifts for very low or very high rates, where 69 or 70 gives a closer estimate.',
      ],
      ['Can I use it for inflation?', 'Yes. At 3 percent inflation, prices double in about 24 years, so money loses half its buying power in that time.'],
      [
        'Does it include fees and taxes?',
        'No. Enter the rate after costs for a realistic answer. Real returns vary from year to year, so the steady rate is only an illustration.',
      ],
    ],
    fields: [f.num('r', 'Yearly rate (%)', 6, { min: 0.01, max: 1000, step: 0.1 })],
    run: (v) => {
      const r = num(v.r);
      if (!(r > 0)) return [msg('error', 'Enter a rate above zero.')];
      return [stats(['Rule of 72 estimate', `${r4(72 / r)} years`], ['Exact time to double', `${r4(Math.log(2) / Math.log(1 + r / 100))} years`])];
    },
    checks: [{ includes: ['Rule of 72 estimate: 12 years', 'Exact time to double: 11.8957 years'] }, { values: { r: '0' }, includes: ['above zero'] }],
    related: ['cagr-calculator', 'payback-period-calculator'],
  }),
];

const MIME: Record<string, string> = {
  txt: 'text/plain',
  html: 'text/html',
  htm: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  mjs: 'text/javascript',
  json: 'application/json',
  xml: 'application/xml',
  csv: 'text/csv',
  md: 'text/markdown',
  ics: 'text/calendar',
  pdf: 'application/pdf',
  zip: 'application/zip',
  gz: 'application/gzip',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  avif: 'image/avif',
  ico: 'image/vnd.microsoft.icon',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  mp4: 'video/mp4',
  webm: 'video/webm',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  otf: 'font/otf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  wasm: 'application/wasm',
};

export const FILES_M = [
  FILES({
    slug: 'mime-type-lookup',
    name: 'MIME Type Lookup',
    title: 'MIME Type Lookup: Find the Content Type for a File Extension',
    desc: 'Look up the MIME type, also called the content type, for a file extension such as png, json or pdf. Free, private and instant.',
    lead: 'Type a file extension to see its MIME type.',
    about:
      'A MIME type, or media type, tells a browser or a server what kind of data a file holds, so that it can display or handle it correctly. It has a type and a subtype, such as image and png, written image/png. Web servers send it in the Content-Type header, and upload forms and APIs use it too. The tool looks up the usual type for about forty common extensions. A server may use a different type for unusual files.',
    steps: ['Type the file extension, with or without the dot.', 'Read the MIME type.', 'Use it in your server settings or code.'],
    faq: [
      [
        'What is the MIME type for JavaScript?',
        'Text slash javascript is the current standard. Older material may show application slash javascript or x-javascript, which servers may still send for old files.',
      ],
      [
        'What if an extension is not listed?',
        'Then the tool says so. A server falls back to application/octet-stream, the generic type for arbitrary binary data, which makes browsers download the file.',
      ],
      [
        'Why does the type matter?',
        'Browsers decide how to treat a file by its type, not its name. A wrong type can make a stylesheet fail to apply or a script refuse to run.',
      ],
      [
        'What are the Office types so long?',
        'Modern Word, Excel and PowerPoint files use long vendor names from the Open XML standard, as they are zip packages of XML, so the types spell out the format.',
      ],
    ],
    fields: [f.text('e', 'Extension', 'png')],
    run: (v) => {
      const e = v.e.trim().replace(/^\./, '').toLowerCase();
      if (!e) return [msg('info', 'Type a file extension.')];
      const m = Object.prototype.hasOwnProperty.call(MIME, e) ? MIME[e] : undefined;
      return m
        ? [stats(['Extension', `.${e}`], ['MIME type', m])]
        : [msg('info', `No common MIME type is listed for .${e}. Servers send application/octet-stream for unknown binary files.`)];
    },
    checks: [
      { includes: ['MIME type: image/png'] },
      { values: { e: '.JPG' }, includes: ['MIME type: image/jpeg'] },
      { values: { e: 'xyz' }, includes: ['application/octet-stream'] },
    ],
    related: ['file-extension-lookup', 'http-header-parser'],
  }),
];
