import { D } from '../../lib/decimal';
import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('text');
const lines = (s: string): string[] => s.replace(/\r\n?/g, '\n').split('\n');
const n = (x: number): string => x.toLocaleString('en-US');
const out = (value: string): Block => text(value, { label: 'Result', rows: 6 });

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const TEXT_B = [
  T({
    slug: 'remove-duplicate-lines',
    name: 'Remove Duplicate Lines',
    title: 'Remove Duplicate Lines: Delete Repeated Lines From a List',
    desc: 'Remove duplicate lines from a list or text and keep the first of each, with options to ignore case and spaces. Free, private and instant.',
    lead: 'Paste a list and get it back with every repeated line removed, keeping the first copy of each.',
    about:
      'Each line is compared with the ones before it, and a line already seen is dropped. You can ignore capital letters and the spaces around a line, which catches "Apple" against "apple " in a messy list. The order of what remains is the order you pasted, so nothing is sorted behind your back.',
    steps: ['Paste your list, one item per line.', 'Tick the options for case and spaces if they matter.', 'Copy the cleaned list.'],
    faq: [
      [
        'Which copy of a repeated line is kept?',
        'The first one. Later copies are removed and the lines that remain stay in their original order, so the list is not re-sorted.',
      ],
      [
        'Can it treat "Apple" and "apple" as the same?',
        'Yes, tick the box to ignore capital letters. The first spelling that appears is the one kept in the result.',
      ],
      [
        'What happens to empty lines?',
        'Blank lines are treated like any other line, so only the first blank line stays. Use the empty line remover if you want them all gone.',
      ],
      [
        'Is there a limit on the list size?',
        'Nothing is sent anywhere, so the limit is your browser. Lists of a few hundred thousand lines work, though typing into a very long box can feel slower.',
      ],
    ],
    fields: [
      f.area('text', 'Your list', 'apple\nbanana\napple\ncherry\nBanana\nbanana', { rows: 7 }),
      f.check('ignoreCase', 'Ignore capital letters'),
      f.check('trim', 'Ignore spaces around each line', true),
    ],
    run: (v) => {
      const seen = new Set<string>();
      const kept: string[] = [];
      const all = lines(v.text);
      for (const l of all) {
        const key = (isOn(v.trim) ? l.trim() : l)[isOn(v.ignoreCase) ? 'toLowerCase' : 'toString']();
        if (seen.has(key)) continue;
        seen.add(key);
        kept.push(l);
      }
      return [stats(['Lines in', n(all.length)], ['Kept', n(kept.length)], ['Removed', n(all.length - kept.length)]), out(kept.join('\n'))];
    },
    checks: [{ includes: ['Removed: 2', 'Kept: 4', 'apple\nbanana\ncherry\nBanana'] }, { values: { ignoreCase: 'true' }, includes: ['Removed: 3', 'Kept: 3'] }],
    wave: 1,
    keywords: ['dedupe', 'unique lines'],
    related: ['sort-lines', 'remove-empty-lines', 'duplicate-word-finder'],
  }),
  T({
    slug: 'remove-empty-lines',
    name: 'Remove Empty Lines',
    title: 'Remove Empty Lines: Delete Blank Lines From Text',
    desc: 'Delete blank lines from any text, including lines that contain only spaces. See how many were removed. Free, private and instant.',
    lead: 'Take out the blank lines in your text, including lines that look empty but hold spaces or tabs.',
    about:
      'A line counts as blank when it is empty or contains only spaces and tabs. Removing them tightens pasted emails, code, logs and lists. If you only want to shrink runs of blank lines to a single one, switch on that option instead and your paragraph breaks stay.',
    steps: ['Paste your text.', 'Choose whether to remove every blank line or keep one between blocks.', 'Copy the result.'],
    faq: [
      [
        'Does it remove lines that only contain spaces?',
        'Yes. A line with nothing but spaces or tabs counts as blank and is removed, which is the usual reason a line looks empty but will not delete.',
      ],
      ['How do I keep paragraph breaks?', 'Tick the option to keep one blank line between blocks. Runs of several blank lines then shrink to a single one.'],
      ['Will it change the lines that stay?', 'No. Text lines are copied exactly as they were, including their own leading spaces.'],
      [
        'Why do I see blank lines after copying from a web page?',
        'Pages often add spacing lines around paragraphs. Paste the text here to take them out before using it in a document or a spreadsheet.',
      ],
    ],
    fields: [f.area('text', 'Your text', 'one\n\ntwo\n  \nthree\n\n\nfour', { rows: 8 }), f.check('keepOne', 'Keep one blank line between blocks')],
    run: (v) => {
      const all = lines(v.text);
      const res: string[] = [];
      for (const l of all) {
        const blank = l.trim() === '';
        if (!blank) res.push(l);
        else if (isOn(v.keepOne) && res.length && res[res.length - 1] !== '') res.push('');
      }
      return [stats(['Lines in', n(all.length)], ['Lines out', n(res.length)], ['Removed', n(all.length - res.length)]), out(res.join('\n'))];
    },
    checks: [{ includes: ['Removed: 4', 'one\ntwo\nthree\nfour'] }, { values: { keepOne: 'true' }, includes: ['Lines out: 7'] }],
    related: ['remove-duplicate-lines', 'remove-extra-spaces', 'line-counter'],
  }),
  T({
    slug: 'remove-extra-spaces',
    name: 'Remove Extra Spaces',
    title: 'Remove Extra Spaces: Fix Double Spaces and Tabs in Text',
    desc: 'Collapse double spaces and tabs into single spaces and trim each line. Shows how many characters were removed. Free and private.',
    lead: 'Turn runs of spaces and tabs into single spaces and trim the ends of every line.',
    about:
      'Copied text often carries double spaces, tabs and trailing spaces from layouts, PDFs and old typing habits. This tool collapses each run of spaces or tabs into one space and trims each line, leaving your words and line breaks alone. The count shows how many characters were cleared.',
    steps: ['Paste your text.', 'Read how many characters were removed.', 'Copy the tidied text.'],
    faq: [
      [
        'Does it remove line breaks?',
        'No. Line breaks stay where they are. Only spaces and tabs inside and around each line are changed, so paragraphs keep their shape.',
      ],
      [
        'What about the double space after a full stop?',
        'It becomes a single space. That follows modern style guides, which no longer ask for two spaces between sentences.',
      ],
      ['Are non-breaking spaces handled?', 'Yes. They are treated as ordinary spaces here, which helps with text pasted from web pages and word processors.'],
      [
        'Will it touch spaces inside quoted code?',
        'It cannot tell code from prose, so repeated spaces anywhere are collapsed. Do not run indented code through it.',
      ],
    ],
    fields: [f.area('text', 'Your text', 'Too   many    spaces   here.  \n  And\tthere.', { rows: 6 })],
    run: (v) => {
      const res = lines(v.text)
        .map((l) => l.replace(/[ \t ]+/g, ' ').trim())
        .join('\n');
      return [stats(['Characters removed', n([...v.text].length - [...res].length)]), out(res)];
    },
    checks: [{ includes: ['Characters removed: 11', 'Too many spaces here.\nAnd there.'] }],
    related: ['trim-whitespace', 'remove-empty-lines', 'text-cleaner'],
  }),
  T({
    slug: 'trim-whitespace',
    name: 'Trim Whitespace',
    title: 'Trim Whitespace: Remove Leading and Trailing Spaces',
    desc: 'Trim spaces and tabs from the start and end of every line, or of the whole text. Free, private and instant, with nothing uploaded.',
    lead: 'Strip spaces and tabs from the start and end of each line, or from the whole text at once.',
    about:
      'Leading and trailing whitespace is invisible, yet it breaks comparisons, imports and lookups. Choose per line to clean every line of a list, or whole text to trim only the very start and end. Spaces between words are left exactly as they are.',
    steps: ['Paste your text.', 'Pick per line or whole text.', 'Copy the trimmed result.'],
    faq: [
      [
        'What is the difference between the two modes?',
        'Per line trims both ends of every line. Whole text trims only the beginning of the first line and the end of the last, and keeps indentation inside.',
      ],
      ['Does it remove spaces between words?', 'No. Use the extra spaces tool to collapse repeated spaces in the middle. This one only touches the ends.'],
      [
        'Which characters count as whitespace?',
        'Spaces, tabs, non-breaking spaces and the usual line-ending characters, which is what a spreadsheet import would also complain about.',
      ],
      [
        'Why does my pasted value fail a lookup?',
        'A hidden space at the end is a very common cause. Trim the list here, then paste it back into the sheet or form.',
      ],
    ],
    fields: [
      f.area('text', 'Your text', '  padded line  \n\tindented\t \nclean', { rows: 6 }),
      f.select('mode', 'Trim', 'line', [
        ['line', 'Each line'],
        ['all', 'Whole text'],
      ]),
    ],
    run: (v) => {
      const res =
        v.mode === 'all'
          ? v.text.trim()
          : lines(v.text)
              .map((l) => l.trim())
              .join('\n');
      return [stats(['Characters removed', n([...v.text].length - [...res].length)]), out(res)];
    },
    checks: [
      { includes: ['Characters removed: 7', 'padded line\nindented\nclean'] },
      { values: { mode: 'all' }, includes: ['padded line  \n\tindented\t \nclean'] },
    ],
    related: ['remove-extra-spaces', 'text-cleaner'],
  }),
  T({
    slug: 'sort-lines',
    name: 'Sort Lines',
    title: 'Sort Lines Alphabetically, Numerically or by Length',
    desc: 'Sort a list of lines from A to Z, Z to A, by number or by length, with options to ignore case and drop duplicates. Free and private.',
    lead: 'Put a list in order: alphabetical either way, in natural number order, or by line length.',
    about:
      'Pick how the lines should be ordered. Alphabetical sorting can ignore capital letters so "apple" and "Banana" sit where you expect. Natural order treats the digits inside names as numbers, so item2 comes before item10, which a plain alphabetical sort gets wrong.',
    steps: ['Paste one item per line.', 'Choose the order and the options.', 'Copy the sorted list.'],
    faq: [
      [
        'What is natural number order?',
        'It reads digits as numbers inside text, so file2 sorts before file10. A plain alphabetical sort would put file10 first because 1 comes before 2.',
      ],
      [
        'Does it sort capitals before lower case?',
        'Not unless you want it to. By default case is ignored, so Apple and apple sit together; untick the box for strict code order.',
      ],
      ['Can it remove duplicates while sorting?', 'Yes, tick the option and each distinct line is kept once, in sorted order.'],
      ['How are accented letters sorted?', 'They use your browser language rules, so é sits next to e in most languages instead of after z.'],
    ],
    fields: [
      f.area('text', 'Your list', 'pear\nApple\nbanana\ncherry\nitem10\nitem2', { rows: 7 }),
      f.select('order', 'Order', 'az', [
        ['az', 'A to Z'],
        ['za', 'Z to A'],
        ['natural', 'Natural numbers'],
        ['short', 'Shortest first'],
        ['long', 'Longest first'],
      ]),
      f.check('ignoreCase', 'Ignore capital letters', true),
      f.check('unique', 'Remove duplicates'),
    ],
    run: (v) => {
      let list = lines(v.text);
      const key = (s: string): string => (isOn(v.ignoreCase) ? s.toLowerCase() : s);
      if (isOn(v.unique)) {
        const seen = new Set<string>();
        list = list.filter((l) => !seen.has(key(l)) && seen.add(key(l)));
      }
      const cmp = (a: string, b: string): number => key(a).localeCompare(key(b), undefined, { numeric: v.order === 'natural' });
      const sorted = [...list].sort(
        v.order === 'za'
          ? (a, b) => cmp(b, a)
          : v.order === 'short'
            ? (a, b) => a.length - b.length || cmp(a, b)
            : v.order === 'long'
              ? (a, b) => b.length - a.length || cmp(a, b)
              : cmp,
      );
      return [stats(['Lines', n(sorted.length)]), out(sorted.join('\n'))];
    },
    checks: [
      { includes: ['apple\nbanana'.replace('apple', 'Apple'), 'item10\nitem2'] },
      { values: { order: 'natural' }, includes: ['item2\nitem10'] },
      { values: { order: 'long' }, includes: ['banana\ncherry\nitem10'] },
    ],
    related: ['reverse-lines', 'shuffle-lines', 'remove-duplicate-lines'],
  }),
  T({
    slug: 'reverse-lines',
    name: 'Reverse Lines',
    title: 'Reverse Lines: Flip the Order of Lines, Words or Letters',
    desc: 'Reverse the order of lines in a list, the words in each line, or the characters in each line. Free, private and instant.',
    lead: 'Flip a list upside down, reverse the words on each line, or mirror every line letter by letter.',
    about:
      "Three kinds of reversal are offered. Line order flips the whole list so the last line comes first, which suits logs and chronological lists. Word order reverses each line's words, and letter order mirrors the characters of each line. Emoji and accented letters stay whole.",
    steps: ['Paste your text.', 'Choose what to reverse.', 'Copy the result.'],
    faq: [
      [
        'What does reversing line order do?',
        'The last line becomes the first and so on. It is handy for a log that lists oldest first when you want the newest at the top.',
      ],
      [
        'Does letter reversal break emoji?',
        'No. Characters are reversed as whole symbols, so accented letters and emoji stay intact rather than turning into broken pieces.',
      ],
      ['Can I reverse the words in a sentence?', 'Yes, choose word order. "one two three" becomes "three two one", line by line.'],
      ['Is this the same as sorting Z to A?', 'No. Sorting orders lines by content; reversing only flips their current positions, whatever they say.'],
    ],
    fields: [
      f.area('text', 'Your text', 'first line\nsecond line\nthird line', { rows: 5 }),
      f.select('what', 'Reverse', 'lines', [
        ['lines', 'Order of lines'],
        ['words', 'Words in each line'],
        ['chars', 'Letters in each line'],
      ]),
    ],
    run: (v) => {
      const l = lines(v.text);
      const res =
        v.what === 'words' ? l.map((x) => x.split(/\s+/).reverse().join(' ')) : v.what === 'chars' ? l.map((x) => [...x].reverse().join('')) : [...l].reverse();
      return [out(res.join('\n'))];
    },
    checks: [
      { includes: ['third line\nsecond line\nfirst line'] },
      { values: { what: 'words' }, includes: ['line first'] },
      { values: { what: 'chars', text: 'abc\ndef' }, includes: ['cba\nfed'] },
    ],
    related: ['sort-lines', 'shuffle-lines', 'upside-down-text'],
  }),
  T({
    slug: 'shuffle-lines',
    name: 'Shuffle Lines',
    title: 'Shuffle Lines: Randomise the Order of a List',
    desc: 'Shuffle the lines of a list into a random order, as many times as you like. Free and private, using your browser random numbers.',
    lead: 'Mix up the lines of a list into a fresh random order with one click.',
    about:
      'The list is shuffled with the Fisher-Yates method, which gives every possible order the same chance. In your browser it draws on the system random number generator, so a draw for a raffle, a seating plan or a playlist is fair. Press the button again for a new order.',
    steps: ['Paste your list, one item per line.', 'Press Generate again for a new order.', 'Copy the shuffled list.'],
    faq: [
      [
        'Is the shuffle really random?',
        'In your browser it uses cryptographic random numbers, and the Fisher-Yates method gives every order the same chance. The example shown before the page loads is a fixed one.',
      ],
      [
        'Can I use it to draw a winner?',
        'Yes, shuffle and take the first line. For a public draw, show the list and the shuffle on screen so others can see it was fair.',
      ],
      [
        'Will the same list always come out differently?',
        'Almost always. A short list has few orders, so a repeat is possible; a list of ten lines has over three million.',
      ],
      [
        'Does it keep blank lines?',
        'Blank lines are shuffled like any other line. Remove them first with the empty line remover if you do not want them in the mix.',
      ],
    ],
    regenerate: true,
    fields: [f.area('text', 'Your list', 'Ana\nBen\nCleo\nDev\nEli', { rows: 6 })],
    run: (v, ctx) => {
      const a = lines(v.text);
      for (let i = a.length - 1; i > 0; i--) {
        const j = ctx.int(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return [stats(['Lines', n(a.length)]), out(a.join('\n'))];
    },
    checks: [{ includes: ['Lines: 5'] }],
    related: ['sort-lines', 'reverse-lines', 'random-picker'],
  }),
  T({
    slug: 'line-numbers',
    name: 'Add Line Numbers',
    title: 'Add Line Numbers to Text: Number Every Line',
    desc: 'Add a number to the start of every line, with your own start value, separator and optional zero padding. Free, private and instant.',
    lead: 'Put a number at the start of each line, starting where you choose and separated how you like.',
    about:
      'Each line gets a counter in front of it. Set the first number, pick a separator such as a full stop or a colon, and turn on zero padding so 1 to 100 line up as 001 to 100. Blank lines can be skipped so the numbers follow only the lines that have text.',
    steps: ['Paste your lines.', 'Set the start number and the separator.', 'Copy the numbered text.'],
    faq: [
      ['Can I start at a number other than 1?', 'Yes. Enter any whole number, including 0, as the start value and the counter continues from there.'],
      ['What does zero padding do?', 'It pads numbers with zeros to the same width, so 7 and 12 appear as 07 and 12. Lists then line up neatly in plain text.'],
      ['Are blank lines numbered?', 'Only if you leave the skip option off. With it on, blank lines stay blank and the numbers count text lines only.'],
      [
        'Can I number code for a review?',
        'Yes, but the numbers become part of the text. Remove them with find and replace using a pattern if you need the original back.',
      ],
    ],
    fields: [
      f.area('text', 'Your lines', 'alpha\nbeta\n\ngamma', { rows: 6 }),
      f.num('start', 'Start at', 1, { step: 1 }),
      f.select('sep', 'Separator', '. ', [
        ['. ', 'Number and full stop'],
        [': ', 'Number and colon'],
        [') ', 'Number and bracket'],
        ['\t', 'Number and tab'],
        [' ', 'Number and space'],
      ]),
      f.check('pad', 'Pad with zeros'),
      f.check('skip', 'Skip blank lines', true),
    ],
    run: (v) => {
      const l = lines(v.text);
      const startNum = Math.trunc(Number(v.start) || 0);
      const count = isOn(v.skip) ? l.filter((x) => x.trim() !== '').length : l.length;
      const width = String(startNum + Math.max(0, count - 1)).length;
      let k = startNum;
      const res = l.map((x) => {
        if (isOn(v.skip) && x.trim() === '') return x;
        const num = isOn(v.pad) ? String(k).padStart(width, '0') : String(k);
        k++;
        return `${num}${v.sep}${x}`;
      });
      return [out(res.join('\n'))];
    },
    checks: [{ includes: ['1. alpha\n2. beta\n\n3. gamma'] }, { values: { start: '9', pad: 'true' }, includes: ['09. alpha', '10. beta'] }],
    related: ['line-counter', 'find-replace'],
  }),
  T({
    slug: 'find-replace',
    name: 'Find and Replace',
    title: 'Find and Replace Text Online: Words, Phrases and Patterns',
    desc: 'Find and replace text in bulk, with case matching, whole words and optional regular expressions. See how many were replaced. Free and private.',
    lead: 'Swap one word or pattern for another across a whole text and see how many changes were made.',
    about:
      'Type what to find and what to put instead. You can match capital letters exactly, limit the match to whole words, or switch on regular expressions for patterns such as every number or every double space. The count of replacements tells you at once whether the change hit what you expected.',
    steps: ['Paste your text.', 'Enter the text to find and its replacement.', 'Check the count and copy the result.'],
    faq: [
      [
        'What does whole word do?',
        'It matches only complete words, so replacing "cat" leaves "category" alone. Without it, any occurrence inside a longer word is replaced too.',
      ],
      [
        'How do I use a regular expression?',
        'Tick the regular expression box and write a pattern such as \\d+ for any number. In the replacement, $1 stands for the first bracketed group.',
      ],
      [
        'Why did nothing change?',
        'The search text may differ in capitals or spaces from the text. Untick case sensitive, or check the count line, which says how many matches were found.',
      ],
      [
        'Can I replace with nothing?',
        'Yes. Leave the replacement empty and every match is deleted, which is a quick way to strip a word or a character from a text.',
      ],
    ],
    fields: [
      f.area('text', 'Your text', 'The cat saw a cat in the category list.', { rows: 5 }),
      f.text('find', 'Find', 'cat'),
      f.text('replace', 'Replace with', 'dog'),
      f.check('caseSensitive', 'Match capital letters'),
      f.check('whole', 'Whole words only', true),
      f.check('regex', 'Regular expression'),
    ],
    run: (v) => {
      if (v.find === '') return [msg('info', 'Enter the text to find.'), out(v.text)];
      const flags = `g${isOn(v.caseSensitive) ? '' : 'i'}u`;
      let source = isOn(v.regex) ? v.find : escapeRe(v.find);
      if (isOn(v.whole)) source = `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`;
      let re: RegExp;
      try {
        re = new RegExp(source, flags);
      } catch {
        return [msg('error', 'That regular expression is not valid. Check the brackets and escapes.')];
      }
      let count = 0;
      const res = v.text.replace(re, (...args) => {
        count++;
        const groups = args.slice(1, -2).filter((x) => typeof x === 'string' || x === undefined) as (string | undefined)[];
        return isOn(v.regex) ? v.replace.replace(/\$(\d)/g, (_m, d: string) => groups[Number(d) - 1] ?? '') : v.replace;
      });
      return [stats(['Replacements', n(count)]), out(res)];
    },
    checks: [
      { includes: ['Replacements: 2', 'The dog saw a dog in the category list.'] },
      { values: { whole: 'false' }, includes: ['Replacements: 3', 'dogegory'] },
      { values: { find: '(\\w+) (\\w+)', replace: '$2 $1', regex: 'true', text: 'hello world' }, includes: ['world hello'] },
    ],
    related: ['text-cleaner', 'remove-extra-spaces'],
  }),
  T({
    slug: 'text-diff',
    name: 'Text Diff',
    title: 'Text Diff: Compare Two Texts and See What Changed',
    desc: 'Compare two pieces of text line by line and see what was added, removed or kept. Free, private and instant, with nothing uploaded.',
    lead: 'Paste an original and a changed version to see which lines were added, removed or left alone.',
    about:
      'The two texts are compared line by line using the longest common subsequence, the same idea behind version control tools. Lines only in the original are marked removed, lines only in the new version are marked added, and the rest are kept. It is a quick way to check an edited contract, a config change or two drafts of an essay.',
    steps: ['Paste the original text on the left.', 'Paste the changed text on the right.', 'Read the table of added and removed lines.'],
    faq: [
      [
        'How does it decide what changed?',
        'It finds the longest run of lines the two versions share and marks everything else as removed from the first or added to the second.',
      ],
      [
        'Does it compare words inside a line?',
        'No, it compares whole lines. A single changed word shows as one line removed and one added, with both versions visible.',
      ],
      [
        'Can I ignore spaces and capitals?',
        'Yes, tick the options and lines that differ only in those are treated as the same, which cuts noise in reformatted text.',
      ],
      ['Is my text uploaded?', 'No. The comparison runs on your device, so confidential drafts and code stay with you.'],
    ],
    fields: [
      f.area('a', 'Original', 'one\ntwo\nthree', { rows: 6 }),
      f.area('b', 'Changed', 'one\n2\nthree\nfour', { rows: 6 }),
      f.check('ignoreCase', 'Ignore capital letters'),
      f.check('ignoreSpace', 'Ignore spaces at line ends', true),
    ],
    run: (v) => {
      const norm = (s: string): string => (isOn(v.ignoreSpace) ? s.trim() : s)[isOn(v.ignoreCase) ? 'toLowerCase' : 'toString']();
      const A = lines(v.a);
      const B = lines(v.b);
      const dp: number[][] = Array.from({ length: A.length + 1 }, () => Array.from({ length: B.length + 1 }, () => 0));
      for (let i = A.length - 1; i >= 0; i--)
        for (let j = B.length - 1; j >= 0; j--) dp[i][j] = norm(A[i]) === norm(B[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      const rows: string[][] = [];
      let i = 0;
      let j = 0;
      let added = 0;
      let removed = 0;
      while (i < A.length || j < B.length) {
        if (i < A.length && j < B.length && norm(A[i]) === norm(B[j])) {
          rows.push(['same', A[i]]);
          i++;
          j++;
        } else if (j < B.length && (i === A.length || dp[i][j + 1] >= dp[i + 1][j])) {
          rows.push(['added', B[j++]]);
          added++;
        } else {
          rows.push(['removed', A[i++]]);
          removed++;
        }
      }
      return [
        stats(['Added', n(added)], ['Removed', n(removed)], ['Unchanged', n(rows.length - added - removed)]),
        { kind: 'table', head: ['Change', 'Line'], rows, caption: 'Line by line comparison' },
      ];
    },
    checks: [
      { includes: ['Added: 2', 'Removed: 1', 'Unchanged: 2', 'removed\ttwo', 'added\t2', 'added\tfour'] },
      { values: { a: 'same', b: 'same' }, includes: ['Added: 0', 'Removed: 0'] },
    ],
    wave: 1,
    keywords: ['compare text', 'difference checker'],
    related: ['find-replace', 'json-diff', 'line-counter'],
  }),
  T({
    slug: 'lorem-ipsum',
    name: 'Lorem Ipsum Generator',
    title: 'Lorem Ipsum Generator: Placeholder Text by Paragraph or Word',
    desc: 'Generate lorem ipsum placeholder text by the paragraph, sentence or word, starting with the classic opening if you like. Free and instant.',
    lead: 'Make as much placeholder text as you need, as paragraphs, sentences or a set number of words.',
    about:
      'Lorem ipsum is scrambled Latin used to fill a layout so designers can judge type and spacing without real words pulling attention. This generator builds fresh text from a classic word list. Start with the traditional opening line or let it begin anywhere, and press Generate again for a new batch.',
    steps: ['Choose paragraphs, sentences or words.', 'Set how many you want.', 'Copy the text into your design.'],
    faq: [
      [
        'What is lorem ipsum?',
        'Placeholder text drawn from a work by Cicero, jumbled so it reads as no language in particular. It lets a layout be judged without meaningful content.',
      ],
      [
        'Why not use real text for mock-ups?',
        'Real words distract reviewers into reading and editing the copy. Neutral filler keeps attention on the layout, type and spacing instead.',
      ],
      [
        'Is the text the same every time?',
        'No. Each press of Generate again builds new sentences from the word list, apart from the optional traditional first line.',
      ],
      [
        'Should placeholder text reach a live page?',
        'No. Replace it before launch, because filler on a published page looks unfinished and gives search engines nothing useful to read.',
      ],
    ],
    regenerate: true,
    fields: [
      f.select('unit', 'Make', 'paragraphs', [
        ['paragraphs', 'Paragraphs'],
        ['sentences', 'Sentences'],
        ['words', 'Words'],
      ]),
      f.num('count', 'How many', 2, { min: 1, max: 200, step: 1 }),
      f.check('classic', 'Start with "Lorem ipsum dolor sit amet"', true),
    ],
    run: (v, ctx) => {
      const WORDS =
        'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(
          ' ',
        );
      const count = Math.min(200, Math.max(1, Math.floor(Number(v.count) || 1)));
      const word = (): string => WORDS[ctx.int(WORDS.length)];
      const sentence = (first: boolean): string => {
        const len = 8 + ctx.int(10);
        const w = first && isOn(v.classic) ? 'lorem ipsum dolor sit amet consectetur adipiscing elit'.split(' ') : Array.from({ length: len }, word);
        if (w.length > 6) w[3 + ctx.int(w.length - 5)] += ',';
        const s = w.join(' ').replace(/,,/g, ',');
        return `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
      };
      let res: string;
      if (v.unit === 'words') {
        const base = isOn(v.classic) ? 'lorem ipsum dolor sit amet consectetur adipiscing elit'.split(' ') : [];
        const all = [...base];
        while (all.length < count) all.push(word());
        res = all.slice(0, count).join(' ');
      } else if (v.unit === 'sentences') {
        res = Array.from({ length: count }, (_x, i) => sentence(i === 0)).join(' ');
      } else {
        res = Array.from({ length: count }, (_p, i) => Array.from({ length: 4 + ctx.int(3) }, (_s, k) => sentence(i === 0 && k === 0)).join(' ')).join('\n\n');
      }
      return [stats(['Words', n(res.split(/\s+/).filter(Boolean).length)], ['Characters', n(res.length)]), out(res)];
    },
    checks: [
      { includes: ['Lorem ipsum dolor sit amet'] },
      { values: { unit: 'words', count: '5' }, includes: ['lorem ipsum dolor sit amet', 'Words: 5'] },
      { values: { unit: 'sentences', count: '3', classic: 'false' }, includes: ['Characters:'] },
    ],
    wave: 1,
    keywords: ['placeholder text', 'dummy text'],
    related: ['word-counter', 'placeholder-image', 'mock-data-generator'],
  }),
  T({
    slug: 'slug-generator',
    name: 'Slug Generator',
    title: 'Slug Generator: Turn Any Title Into a Clean URL Slug',
    desc: 'Turn a title into a clean, lower-case URL slug with accents removed, your separator and an optional length limit. Free and private.',
    lead: 'Convert a title or phrase into a short, clean slug that is safe to use in a web address.',
    about:
      'A slug is the readable last part of a URL. The generator removes accents, drops punctuation, lowercases the words and joins them with a hyphen or an underscore. A length limit trims at a word boundary so the slug never ends in half a word, and you can drop small filler words to keep it short.',
    steps: ['Type or paste your title.', 'Choose the separator and the options.', 'Copy the slug.'],
    faq: [
      [
        'What makes a good URL slug?',
        'Short, lower case, made of the main words and separated by hyphens. Search engines read hyphens as spaces, and short slugs are easier to share.',
      ],
      ['Are accents kept?', 'No. Letters such as é and ü are turned into plain e and u, so the slug works in any system and survives copying into chat.'],
      [
        'Should I remove words like "the" and "and"?',
        'It is optional. Dropping them shortens a slug, but keep any that change the meaning. The option here removes a short list of common filler words.',
      ],
      [
        'Can I change a slug after publishing?',
        'You can, but the old address must redirect to the new one, or you lose links and search visibility. Choose the slug carefully before publishing.',
      ],
    ],
    fields: [
      f.text('text', 'Title', 'Crème Brûlée: 10 Easy Tips & Tricks!'),
      f.select('sep', 'Separator', '-', [
        ['-', 'Hyphen'],
        ['_', 'Underscore'],
      ]),
      f.num('max', 'Maximum length (0 for none)', 0, { min: 0, max: 200, step: 1 }),
      f.check('stop', 'Remove filler words (the, and, of…)'),
    ],
    run: (v) => {
      let parts = v.text
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/&/g, ' and ')
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
      if (isOn(v.stop)) parts = parts.filter((w) => !['a', 'an', 'the', 'and', 'of', 'to', 'in', 'for', 'on', 'or'].includes(w));
      let slug = parts.join(v.sep);
      const max = Math.max(0, Math.floor(Number(v.max) || 0));
      if (max > 0 && slug.length > max) {
        slug = slug.slice(0, max);
        const cut = slug.lastIndexOf(v.sep);
        if (cut > 0 && parts.join(v.sep)[max] !== v.sep) slug = slug.slice(0, cut);
      }
      return [text(slug, { label: 'Slug', mono: true, rows: 2 }), stats(['Length', `${slug.length} characters`])];
    },
    checks: [
      { includes: ['creme-brulee-10-easy-tips-and-tricks'] },
      { values: { stop: 'true', sep: '_' }, includes: ['creme_brulee_10_easy_tips_tricks'] },
      { values: { max: '20' }, includes: ['creme-brulee-10-easy'] },
    ],
    wave: 1,
    related: ['kebab-case', 'case-converter'],
  }),
  T({
    slug: 'extract-emails',
    name: 'Email Extractor',
    title: 'Email Extractor: Pull Email Addresses Out of Any Text',
    desc: 'Extract every email address from a block of text, remove duplicates and copy the list. Free and private: your text never leaves the browser.',
    lead: 'Paste any text and get a clean list of the email addresses found in it.',
    about:
      'The extractor scans for the usual pattern of a name, an at sign and a domain, and lists each address it finds. Duplicates can be removed and the list sorted. Because it runs in your browser, a contact list or a long email thread is never sent to a server.',
    steps: ['Paste the text that contains addresses.', 'Choose whether to remove duplicates.', 'Copy the list.'],
    faq: [
      [
        'What counts as an email address here?',
        'Letters, digits and common symbols, then @, then a domain with at least one dot and a valid ending. Some very unusual but legal forms are not matched.',
      ],
      [
        'Does it check that an address really exists?',
        'No. It only finds text shaped like an address. Whether a mailbox exists can only be tested by sending a message.',
      ],
      [
        'Is it fine to collect addresses this way?',
        'Only for lawful uses, such as tidying your own lists. Sending marketing to people who never agreed may break privacy and spam laws.',
      ],
      [
        'Why were duplicates removed?',
        'Because the option is on by default. Switch it off to see every occurrence in order, which is useful for counting how often an address appears.',
      ],
    ],
    fields: [
      f.area('text', 'Your text', 'Contact ana@example.com or Ben <ben.smith@mail.example.org>.\nCC: ana@example.com, support+help@example.co.uk', { rows: 6 }),
      f.check('unique', 'Remove duplicates', true),
      f.check('sort', 'Sort A to Z'),
    ],
    run: (v) => {
      let found: string[] = v.text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g) ?? [];
      if (isOn(v.unique)) found = [...new Set(found.map((x) => x))];
      if (isOn(v.sort)) found = [...found].sort((a, b) => a.localeCompare(b));
      return [stats(['Addresses', n(found.length)]), { kind: 'list', items: found }];
    },
    checks: [
      { includes: ['Addresses: 3', 'ana@example.com', 'ben.smith@mail.example.org', 'support+help@example.co.uk'] },
      { values: { unique: 'false' }, includes: ['Addresses: 4'] },
    ],
    related: ['extract-urls', 'extract-phone-numbers', 'text-redactor'],
  }),
  T({
    slug: 'extract-urls',
    name: 'URL Extractor',
    title: 'URL Extractor: Find All Links and Web Addresses in Text',
    desc: 'Extract every web address from a block of text, with options to remove duplicates and trailing punctuation. Free, private and instant.',
    lead: 'Paste text and get a list of every http and https link in it.',
    about:
      'The tool finds addresses that start with http or https and ends them at the first space or closing bracket. Trailing full stops and commas, which belong to the sentence and not the link, are trimmed. Use it to collect links from an article, an email or a chat export without clicking through each one.',
    steps: ['Paste your text.', 'Keep duplicates off if you want each link once.', 'Copy the list of links.'],
    faq: [
      [
        'Does it find links without http?',
        'Not by default. Addresses written as plain www.example.com have no protocol marker, so only links starting with http:// or https:// are listed.',
      ],
      [
        'Why is the final full stop missing?',
        'A full stop or comma after a link nearly always belongs to the sentence. The tool trims it so the link you copy still works.',
      ],
      [
        'Can it get links from HTML?',
        'Yes, paste the HTML and any address in an href or text is found. Run the strip tags tool first if you want only the visible words.',
      ],
      ['Does it open or check the links?', 'No. It only lists them. Checking that each link loads needs a separate crawler.'],
    ],
    fields: [
      f.area('text', 'Your text', 'Read https://example.com/guide?id=7, then visit (http://example.org/a/b). Again: https://example.com/guide?id=7.', {
        rows: 5,
      }),
      f.check('unique', 'Remove duplicates', true),
    ],
    run: (v) => {
      let found: string[] = (v.text.match(/https?:\/\/[^\s<>"'`]+/g) ?? []).map((u) => u.replace(/[).,;:!?\]}]+$/g, ''));
      if (isOn(v.unique)) found = [...new Set(found)];
      return [stats(['Links', n(found.length)]), { kind: 'list', items: found }];
    },
    checks: [{ includes: ['Links: 2', 'https://example.com/guide?id=7', 'http://example.org/a/b'] }, { values: { unique: 'false' }, includes: ['Links: 3'] }],
    related: ['extract-emails', 'markdown-link-extractor', 'url-cleaner'],
  }),
  T({
    slug: 'extract-numbers',
    name: 'Number Extractor',
    title: 'Number Extractor: Find Numbers in Text and Add Them Up',
    desc: 'Pull every number out of a text, with the total, average, smallest and largest. Exact decimal maths. Free, private and instant.',
    lead: 'Find all the numbers in a block of text and see their sum and average at once.',
    about:
      'Numbers such as 12, 1,250.50 and -3.5 are found wherever they sit in the text. The thousands commas are understood, and the total is added with exact decimal arithmetic so 0.1 plus 0.2 is 0.3 and not a rounding error. It helps with pasted invoices, reports and receipts.',
    steps: ['Paste the text with numbers in it.', 'Read the list and the sum.', 'Copy the numbers if you need them elsewhere.'],
    faq: [
      [
        'Are numbers with commas handled?',
        'Yes. 1,250.50 is read as one thousand two hundred fifty and fifty hundredths, and the comma is dropped before adding.',
      ],
      [
        'Does it handle negative numbers?',
        'A number written with a minus sign directly in front, such as -3.5, is read as negative and subtracts from the total.',
      ],
      [
        'How is the sum calculated?',
        'With exact decimal arithmetic, not ordinary floating point, so a column of prices adds up to the cent the way you would on paper.',
      ],
      [
        'What about dates and phone numbers?',
        'Their digits are treated as numbers too, so they will appear in the list. Remove those lines first if you only want amounts.',
      ],
    ],
    fields: [f.area('text', 'Your text', 'Invoice 12 total 1,250.50 and 7.25 tax, refund -3.5', { rows: 5 })],
    run: (v) => {
      const raw = v.text.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? [];
      const nums = raw.map((x) => new D(x.replace(/,/g, '')));
      if (!nums.length) return [msg('info', 'No numbers found in that text.')];
      const sum = nums.reduce((a, b) => a.plus(b), new D(0));
      return [
        stats(
          ['Count', n(nums.length)],
          ['Sum', sum.toString()],
          ['Average', sum.div(nums.length).toDecimalPlaces(6).toString()],
          ['Smallest', D.min(...nums).toString()],
          ['Largest', D.max(...nums).toString()],
        ),
        { kind: 'list', items: nums.map((x) => x.toString()) },
      ];
    },
    checks: [
      { includes: ['Count: 4', 'Sum: 1266.25', 'Smallest: -3.5', 'Largest: 1250.5'] },
      { values: { text: '0.1 and 0.2' }, includes: ['Sum: 0.3'] },
      { values: { text: 'no digits' }, includes: ['No numbers found'] },
    ],
    related: ['text-analyzer', 'extract-phone-numbers', 'average-calculator'],
  }),
  T({
    slug: 'extract-hashtags',
    name: 'Hashtag Extractor',
    title: 'Hashtag Extractor: List Every Hashtag in a Post or Text',
    desc: 'Extract all hashtags from a social post or any text, with counts and optional removal of duplicates. Free, private and instant.',
    lead: 'Paste a caption or a thread and get a clean list of the hashtags in it, with how often each appears.',
    about:
      'A hashtag is a hash sign followed by letters, digits or underscores, in any language. The extractor lists each one and counts repeats, so you can see which tags a long caption or an exported comment thread leans on. Use the result to build a tag list for a new post.',
    steps: ['Paste your post or text.', 'Read the list and the counts.', 'Copy the hashtags you want to reuse.'],
    faq: [
      [
        'What characters can a hashtag contain?',
        'Letters in any script, digits and underscores. A space, full stop or other punctuation ends the tag, as it does on most platforms.',
      ],
      ['Is a number on its own a hashtag?', 'Platforms differ. A tag with only digits, such as #2026, is listed here, though some sites ignore it as a link.'],
      [
        'Are tags case sensitive?',
        'The count treats #Travel and #travel as the same tag, since platforms do too, while the list shows the first spelling it met.',
      ],
      [
        'How many hashtags should a post have?',
        'Platforms and studies disagree. A handful of relevant tags usually beats a wall of them, which can look like spam to readers and to filters.',
      ],
    ],
    fields: [f.area('text', 'Your text', 'Sunrise run #fitness #Morning #fitness\nNew shoes! #running_club #5K', { rows: 5 })],
    run: (v) => {
      const found = v.text.match(/#[\p{L}\p{N}_]+/gu) ?? [];
      const counts = new Map<string, { first: string; n: number }>();
      for (const t of found) {
        const k = t.toLowerCase();
        counts.set(k, { first: counts.get(k)?.first ?? t, n: (counts.get(k)?.n ?? 0) + 1 });
      }
      return [
        stats(['Hashtags', n(found.length)], ['Distinct', n(counts.size)]),
        { kind: 'table', head: ['Hashtag', 'Times'], rows: [...counts.values()].map((c) => [c.first, String(c.n)]) },
        { kind: 'list', label: 'Copy-ready list', items: [...counts.values()].map((c) => c.first) },
      ];
    },
    checks: [{ includes: ['Hashtags: 5', 'Distinct: 4', '#fitness\t2', '#running_club\t1'] }],
    related: ['extract-mentions', 'hashtag-formatter', 'social-character-counter'],
  }),
  T({
    slug: 'extract-mentions',
    name: 'Mention Extractor',
    title: 'Mention Extractor: List Every @username in a Text',
    desc: 'Extract all @mentions from a post, thread or chat export and count how often each name appears. Free, private and instant.',
    lead: 'Paste a thread and get the list of @usernames mentioned, with how many times each appears.',
    about:
      'A mention is an at sign followed by a username of letters, digits and underscores. The extractor skips the at sign inside email addresses, so only real handles are listed. It is useful for finding who was tagged in a long thread or a giveaway comment dump.',
    steps: ['Paste the text.', 'Read the table of usernames and counts.', 'Copy the list.'],
    faq: [
      [
        'Are email addresses counted as mentions?',
        'No. An at sign that sits inside a word, as in name@example.com, is ignored. Only an at sign at the start of a word is a mention.',
      ],
      [
        'Which usernames are valid?',
        'Letters, digits and underscores up to thirty characters. Rules vary by platform, so check the exact format of the site you are posting on.',
      ],
      ['Are names case sensitive?', 'Most platforms ignore case in usernames, so @Ana and @ana are counted together and shown with the first spelling.'],
      [
        'Can I use this to run a giveaway?',
        "It lists names from text you already have. Follow each platform's rules on contests, which often forbid tagging as a way to enter.",
      ],
    ],
    fields: [f.area('text', 'Your text', 'Thanks @ana and @Ben_99! Email ana@example.com. cc @ANA', { rows: 4 })],
    run: (v) => {
      const found = v.text.match(/(?<![\p{L}\p{N}_.])@[A-Za-z0-9_]{1,30}/gu) ?? [];
      const counts = new Map<string, { first: string; n: number }>();
      for (const t of found) {
        const k = t.toLowerCase();
        counts.set(k, { first: counts.get(k)?.first ?? t, n: (counts.get(k)?.n ?? 0) + 1 });
      }
      return [
        stats(['Mentions', n(found.length)], ['Distinct', n(counts.size)]),
        { kind: 'table', head: ['Username', 'Times'], rows: [...counts.values()].map((c) => [c.first, String(c.n)]) },
      ];
    },
    checks: [{ includes: ['Mentions: 3', 'Distinct: 2', '@ana\t2', '@Ben_99\t1'] }],
    related: ['extract-hashtags', 'extract-emails'],
  }),
  T({
    slug: 'extract-phone-numbers',
    name: 'Phone Number Extractor',
    title: 'Phone Number Extractor: Find Phone Numbers in Any Text',
    desc: 'Extract phone numbers from text in common formats, with brackets, dashes, spaces and country codes. Free, private and instant.',
    lead: 'Paste text and get the phone numbers it contains, however they were punctuated.',
    about:
      'Numbers are found as runs of seven to fifteen digits that may include a leading plus, spaces, dashes, dots and brackets, the range allowed by the international numbering standard. The list shows each as written and also as digits only, ready for a spreadsheet. Dates and short codes are skipped by the length rule.',
    steps: ['Paste the text.', 'Read the list of numbers.', 'Copy either the original form or the digits only.'],
    faq: [
      [
        'Which formats are recognised?',
        'Numbers with a plus and country code, brackets around an area code, and spaces, dashes or dots between groups, such as +1 (555) 010-9999.',
      ],
      [
        'How long can a phone number be?',
        'The international standard allows up to fifteen digits including the country code. Anything under seven digits is treated as too short to be a full number.',
      ],
      [
        'Will it confuse other numbers for phones?',
        'It can, for long reference numbers and card-like strings. Check the list; the length rule filters dates and prices, not every ID.',
      ],
      [
        'Is it fine to collect numbers like this?',
        'Only for lawful uses such as tidying your own contacts. Calling or texting people without consent can break telecom and privacy laws.',
      ],
    ],
    fields: [f.area('text', 'Your text', 'Call +44 20 7946 0958, or (555) 010-9999. Ref 12345. Fax 555.010.1234', { rows: 4 })],
    run: (v) => {
      const found = (v.text.match(/\+?\(?\d[\d\s().-]{5,}\d/g) ?? [])
        .map((x) => x.trim())
        .filter((x) => {
          const d = x.replace(/\D/g, '').length;
          return d >= 7 && d <= 15;
        });
      return [
        stats(['Numbers', n(found.length)]),
        { kind: 'table', head: ['As written', 'Digits only'], rows: found.map((x) => [x, x.replace(/[^\d+]/g, '')]) },
      ];
    },
    checks: [{ includes: ['Numbers: 3', '+44 20 7946 0958\t+442079460958', '(555) 010-9999\t5550109999', '555.010.1234\t5550101234'] }],
    related: ['extract-emails', 'extract-numbers', 'text-redactor'],
  }),
  T({
    slug: 'strip-html-tags',
    name: 'Strip HTML Tags',
    title: 'Strip HTML Tags: Remove Tags and Keep the Text',
    desc: 'Remove HTML tags from a page or snippet and keep the readable text, with scripts, styles and entities handled. Free and private.',
    lead: 'Paste HTML and get back only the text a reader would see.',
    about:
      'Tags are removed, and the content of script and style blocks is dropped because it is not readable text. Common entities such as &amp; and &nbsp; are turned back into characters, and block elements such as paragraphs and line breaks become new lines so words do not run together.',
    steps: ['Paste your HTML.', 'Read the plain text result.', 'Copy it.'],
    faq: [
      [
        'What happens to script and style content?',
        'It is removed along with its tags, since code and CSS are not text a visitor reads. Only visible content remains.',
      ],
      ['Are HTML entities converted?', 'Yes. &amp; becomes &, &lt; becomes <, &quot; becomes a quote mark and &nbsp; becomes a space.'],
      [
        'Is this safe for untrusted HTML?',
        'It only produces text and runs nothing, so pasting unknown markup is safe. The output is plain characters, not live HTML.',
      ],
      ['Does it keep links?', 'The link text stays but the address is lost. Use the URL extractor first if you also need the links.'],
    ],
    fields: [f.area('text', 'HTML', '<h1>Title</h1><p>Hello <b>world</b> &amp; friends</p><script>alert(1)</script>', { rows: 6, mono: true })],
    run: (v) => {
      const res = v.text
        .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
        .replace(/<\/(p|div|h[1-6]|li|tr)>|<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      return [out(res)];
    },
    checks: [{ includes: ['Title\nHello world & friends'] }, { values: { text: '<style>p{}</style>a&lt;b' }, includes: ['a<b'] }],
    related: ['html-to-markdown', 'text-cleaner', 'extract-urls'],
  }),
  T({
    slug: 'smart-quotes',
    name: 'Smart Quotes Converter',
    title: 'Smart Quotes Converter: Curly Quotes, Dashes and Ellipses',
    desc: 'Convert straight quotes to curly ones, double hyphens to dashes and three dots to an ellipsis, or reverse it. Free, private and instant.',
    lead: 'Change straight quotes to typographic curly quotes, or turn curly ones back to plain.',
    about:
      'Word processors turn quotes into curly ones as you type, but plain text and code do not. This tool does it for pasted text: opening and closing quotes are chosen by position, apostrophes become the closing single quote, double hyphens become an em dash and three dots become one ellipsis character. The reverse option flattens everything back for code.',
    steps: ['Paste your text.', 'Choose smart or straight.', 'Copy the converted text.'],
    faq: [
      [
        'How does it tell opening from closing quotes?',
        'A quote after a space, bracket or the start of a line opens; any other quote closes. An apostrophe inside a word is a closing single quote.',
      ],
      [
        'Why would I want straight quotes?',
        'Code, JSON and many config files need plain quote marks, and curly ones cause errors. Use the straight option before pasting text into code.',
      ],
      [
        'What are the dash conversions?',
        'Two hyphens in a row become an em dash, a spaced hyphen-hyphen-hyphen stays untouched, and three full stops become one ellipsis character.',
      ],
      [
        'Do curly quotes matter for search engines?',
        'No. They affect typography only. Search engines treat them as ordinary punctuation, so choose based on how the text reads.',
      ],
    ],
    fields: [
      f.area('text', 'Your text', '"It\'s here," she said -- and left...', { rows: 4 }),
      f.select('mode', 'Convert to', 'smart', [
        ['smart', 'Smart (curly) quotes'],
        ['straight', 'Straight quotes'],
      ]),
    ],
    run: (v) => {
      if (v.mode === 'straight') return [out(v.text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/—/g, '--').replace(/–/g, '-').replace(/…/g, '...'))];
      const res = v.text
        .replace(/\.\.\./g, '…')
        .replace(/--/g, '—')
        .replace(/(^|[\s([{—])"/g, '$1“')
        .replace(/"/g, '”')
        .replace(/(^|[\s([{—])'/g, '$1‘')
        .replace(/'/g, '’');
      return [out(res)];
    },
    checks: [
      { includes: ['“It’s here,” she said — and left…'.replace(' — ', ' — ')] },
      { values: { mode: 'straight', text: '“Hi” ’' }, includes: ['"Hi" \''] },
    ],
    related: ['text-cleaner', 'case-converter'],
  }),
  T({
    slug: 'text-cleaner',
    name: 'Text Cleaner',
    title: 'Text Cleaner: Tidy Pasted Text in One Click',
    desc: 'Clean pasted text: trim lines, collapse spaces, remove blank lines, hidden characters, and curly quotes or dashes. Free, private and instant.',
    lead: 'Fix messy pasted text with a handful of switches: spaces, blank lines, hidden characters and fancy punctuation.',
    about:
      'Text copied from a PDF, a web page or a chat often carries stray spaces, blank lines, zero-width characters and typographic quotes that break imports and searches. Turn on the clean-ups you need and the result updates at once. Each switch is one simple, predictable change, so nothing happens that you did not ask for.',
    steps: ['Paste your text.', 'Switch on the clean-ups you want.', 'Copy the result.'],
    faq: [
      [
        'What are zero-width characters?',
        'Invisible characters, such as a zero-width space, that take no room on screen but still sit in the text. They break searches, comparisons and code.',
      ],
      [
        'Why replace curly quotes and dashes?',
        'Systems that expect plain ASCII choke on them. The option swaps curly quotes for straight ones and long dashes for a hyphen.',
      ],
      [
        'Will it remove line breaks inside paragraphs?',
        'Only if you switch on the join option, which merges lines of a paragraph into one line. It keeps paragraphs apart at blank lines.',
      ],
      ['Is anything stored?', 'No. The cleaning runs in the page, and the text is gone when you close or reload it.'],
    ],
    fields: [
      f.area('text', 'Your text', '  “Smart”  quotes​ and   gaps…  \n\n\n\nSecond   para  ', { rows: 6 }),
      f.check('trim', 'Trim each line', true),
      f.check('spaces', 'Collapse repeated spaces', true),
      f.check('blank', 'Collapse extra blank lines', true),
      f.check('hidden', 'Remove hidden characters', true),
      f.check('ascii', 'Straighten quotes and dashes'),
      f.check('join', 'Join lines inside paragraphs'),
    ],
    run: (v) => {
      let s = v.text.replace(/\r\n?/g, '\n');
      if (isOn(v.hidden)) s = s.replace(/[​-‍⁠﻿­]/g, '');
      if (isOn(v.ascii)) s = s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...');
      if (isOn(v.spaces)) s = s.replace(/[ \t ]+/g, ' ');
      if (isOn(v.trim))
        s = s
          .split('\n')
          .map((l) => l.trim())
          .join('\n');
      if (isOn(v.join))
        s = s
          .split(/\n{2,}/)
          .map((p) => p.replace(/\n/g, ' '))
          .join('\n\n');
      if (isOn(v.blank)) s = s.replace(/\n{3,}/g, '\n\n');
      return [stats(['Characters removed', n([...v.text].length - [...s].length)]), out(s)];
    },
    checks: [{ includes: ['“Smart” quotes and gaps…\n\nSecond para'] }, { values: { ascii: 'true' }, includes: ['"Smart" quotes and gaps...'] }],
    related: ['remove-extra-spaces', 'trim-whitespace', 'smart-quotes', 'whitespace-visualizer'],
  }),
  T({
    slug: 'whitespace-visualizer',
    name: 'Whitespace Visualizer',
    title: 'Whitespace Visualizer: See Spaces, Tabs and Hidden Characters',
    desc: 'Make spaces, tabs, line breaks and invisible characters visible, with counts of each. Find the hidden character that breaks your text.',
    lead: 'Show every space, tab, line break and zero-width character as a visible symbol.',
    about:
      'Spaces are replaced with a middle dot, tabs with an arrow, line ends with a pilcrow and hidden characters with a labelled marker. The counts underneath show how many of each kind the text holds. It is the fastest way to find out why two lines that look the same do not match.',
    steps: ['Paste the text that behaves oddly.', 'Look for markers where you expected none.', 'Use the counts to see what to clean.'],
    faq: [
      [
        'What symbols does it use?',
        'A middle dot for a space, an arrow for a tab, a pilcrow for a line break, and bracketed labels for non-breaking and zero-width characters.',
      ],
      [
        'What is a non-breaking space?',
        'A space that stops a line from wrapping at that point. It looks like a normal space but is a different character, which can break matching.',
      ],
      [
        'Why do two identical-looking lines not match?',
        'Usually one has a hidden or different space. Paste both here and compare the markers to spot the difference.',
      ],
      ['How do I remove what it finds?', 'Use the text cleaner, which has switches for extra spaces and hidden characters, then check again here.'],
    ],
    fields: [f.area('text', 'Your text', 'a b\tc  d e​f\nnext line', { rows: 5 })],
    run: (v) => {
      const count = (re: RegExp): number => (v.text.match(re) ?? []).length;
      const shown = v.text
        .replace(/ /g, '[nbsp]')
        .replace(/​/g, '[zwsp]')
        .replace(/﻿/g, '[bom]')
        .replace(/ /g, '·')
        .replace(/\t/g, '→')
        .replace(/\r?\n/g, '¶\n');
      return [
        stats(
          ['Spaces', n(count(/ /g))],
          ['Tabs', n(count(/\t/g))],
          ['Line breaks', n(count(/\n/g))],
          ['Non-breaking spaces', n(count(/ /g))],
          ['Zero-width characters', n(count(/[​-‍⁠﻿]/g))],
        ),
        text(shown, { label: 'With markers', rows: 6, mono: true }),
      ];
    },
    checks: [{ includes: ['Spaces: 4', 'Tabs: 1', 'Line breaks: 1', 'Non-breaking spaces: 1', 'Zero-width characters: 1', 'a·b→c··d[nbsp]e[zwsp]f¶'] }],
    related: ['text-cleaner', 'unicode-inspector', 'remove-extra-spaces'],
  }),
  T({
    slug: 'unicode-inspector',
    name: 'Unicode Inspector',
    title: 'Unicode Inspector: Code Points, UTF-8 Bytes and Character Types',
    desc: 'Inspect each character in a text: its Unicode code point, UTF-8 bytes, UTF-16 units and type. Free, private and instant.',
    lead: 'See the code point, the encoded bytes and the kind of every character in a piece of text.',
    about:
      'Each symbol is listed with its Unicode code point such as U+00E9, the bytes it takes in UTF-8, how many UTF-16 units JavaScript counts for it, and a broad type such as letter, number, punctuation or symbol. It explains why one emoji can count as two characters in some systems and why é may be one code point or two.',
    steps: ['Paste a short piece of text.', 'Read the table of code points and bytes.', 'Compare the totals with the limit you are working to.'],
    faq: [
      [
        'What is a code point?',
        'The number Unicode gives each character, written U+ followed by hex digits. U+0041 is the letter A and U+1F600 is a grinning face.',
      ],
      [
        'Why do some characters take more bytes?',
        'UTF-8 uses one byte for basic Latin letters, two for most accented letters, three for many other scripts and four for emoji.',
      ],
      [
        'Why does an emoji count as two in some tools?',
        'JavaScript stores text as 16-bit units, and characters beyond the first 65,536 need a pair. The UTF-16 column shows 2 for those.',
      ],
      [
        'Does it show character names?',
        'No. Names need a large table, so this shows the code point, the bytes and the type, which are enough to look a symbol up.',
      ],
    ],
    fields: [f.text('text', 'Text to inspect', 'Aé€😀', { hint: 'Up to 200 characters are listed.' })],
    run: (v) => {
      const chars = [...v.text].slice(0, 200);
      const kind = (c: string): string =>
        /\p{L}/u.test(c)
          ? 'Letter'
          : /\p{N}/u.test(c)
            ? 'Number'
            : /\p{P}/u.test(c)
              ? 'Punctuation'
              : /\p{S}/u.test(c)
                ? 'Symbol'
                : /\p{Z}/u.test(c)
                  ? 'Separator'
                  : /\p{M}/u.test(c)
                    ? 'Mark'
                    : 'Other';
      const enc = new TextEncoder();
      const rows = chars.map((c) => {
        const cp = c.codePointAt(0) ?? 0;
        return [
          c.trim() === '' ? '(space)' : c,
          `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
          [...enc.encode(c)].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' '),
          String(c.length),
          kind(c),
        ];
      });
      return [
        stats(['Characters', n([...v.text].length)], ['UTF-8 bytes', n(enc.encode(v.text).length)], ['UTF-16 units', n(v.text.length)]),
        { kind: 'table', head: ['Character', 'Code point', 'UTF-8 bytes', 'UTF-16 units', 'Type'], rows },
      ];
    },
    checks: [
      {
        includes: [
          'Characters: 4',
          'UTF-8 bytes: 10',
          'UTF-16 units: 5',
          'A\tU+0041\t41\t1\tLetter',
          'é\tU+00E9\tC3 A9\t1\tLetter',
          '€\tU+20AC\tE2 82 AC\t1\tSymbol',
          '😀\tU+1F600\tF0 9F 98 80\t2\tSymbol',
        ],
      },
    ],
    related: ['whitespace-visualizer', 'character-counter', 'base64'],
  }),
  T({
    slug: 'text-redactor',
    name: 'Text Redactor',
    title: 'Text Redactor: Hide Emails, Phone Numbers and Names in Text',
    desc: 'Black out emails, phone numbers, numbers and words you choose before sharing a text. Runs in your browser; nothing is uploaded.',
    lead: 'Hide sensitive details in a text before you share it: emails, phone numbers, long numbers and words you list.',
    about:
      'Pick what to hide and each match is replaced with block characters or the word REDACTED. Add your own words, such as a client name, one per line. Everything happens on your device, so the original never reaches a server. Check the result by eye: pattern matching can miss details written in unusual ways.',
    steps: ['Paste the text.', 'Tick what to hide and list any extra words.', 'Read the result carefully, then copy it.'],
    faq: [
      [
        'Is automatic redaction fully reliable?',
        'No. It finds common patterns only. Always read the result, because a name spelled oddly or an address in words can slip through.',
      ],
      [
        'Can the hidden text be recovered?',
        'Not from the output, which holds only the replacement. Keep the original safe separately, and never share it when you send the redacted copy.',
      ],
      [
        'Do block characters hide the length?',
        'Block mode keeps one block per character, so the length shows. Choose the REDACTED label if the length itself could give something away.',
      ],
      [
        'Does it work for documents like PDFs?',
        'It handles pasted text only. A PDF needs a tool that removes the underlying text, since drawing a box over it leaves the words selectable.',
      ],
    ],
    fields: [
      f.area('text', 'Your text', 'Contact Ana Silva at ana@example.com or +44 20 7946 0958 about order 1234567.', { rows: 5 }),
      f.area('words', 'Extra words to hide (one per line)', 'Ana Silva', { rows: 3 }),
      f.check('emails', 'Hide email addresses', true),
      f.check('phones', 'Hide phone numbers', true),
      f.check('numbers', 'Hide numbers of 6 or more digits', true),
      f.select('style', 'Replace with', 'blocks', [
        ['blocks', 'Block characters'],
        ['label', 'The word REDACTED'],
      ]),
    ],
    run: (v) => {
      const sub = (m: string): string => (v.style === 'label' ? '[REDACTED]' : '█'.repeat([...m].length));
      let s = v.text;
      let hidden = 0;
      const apply = (re: RegExp): void => {
        s = s.replace(re, (m) => {
          hidden++;
          return sub(m);
        });
      };
      for (const w of lines(v.words)
        .map((x) => x.trim())
        .filter(Boolean))
        apply(new RegExp(escapeRe(w), 'giu'));
      if (isOn(v.emails)) apply(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g);
      if (isOn(v.phones)) apply(/\+?\(?\d[\d\s().-]{5,}\d/g);
      if (isOn(v.numbers)) apply(/\d{6,}/g);
      return [stats(['Items hidden', n(hidden)]), out(s)];
    },
    checks: [
      { includes: ['Items hidden: 4', 'Contact █████████ at ███████████████ or ████████████████ about order ███████.'] },
      { values: { style: 'label' }, includes: ['Contact [REDACTED] at [REDACTED] or [REDACTED] about order [REDACTED].'] },
    ],
    related: ['extract-emails', 'extract-phone-numbers', 'text-cleaner'],
  }),
];
