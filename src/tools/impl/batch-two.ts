import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const TEXT = makeTool('text');
const SECURITY = makeTool('security');
const TIME = makeTool('time');
const DESIGN = makeTool('design');
const DATA = makeTool('data');
const lines = (s: string): string[] => s.replace(/\r\n?/g, '\n').split('\n');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows });
const clamp = (raw: string, lo: number, hi: number, def: number): number => {
  const v = Math.floor(Number(raw));
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
};

const NATO: Record<string, string> = {
  a: 'Alfa',
  b: 'Bravo',
  c: 'Charlie',
  d: 'Delta',
  e: 'Echo',
  f: 'Foxtrot',
  g: 'Golf',
  h: 'Hotel',
  i: 'India',
  j: 'Juliett',
  k: 'Kilo',
  l: 'Lima',
  m: 'Mike',
  n: 'November',
  o: 'Oscar',
  p: 'Papa',
  q: 'Quebec',
  r: 'Romeo',
  s: 'Sierra',
  t: 'Tango',
  u: 'Uniform',
  v: 'Victor',
  w: 'Whiskey',
  x: 'X-ray',
  y: 'Yankee',
  z: 'Zulu',
};
const DIGIT_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

const parseClock = (s: string): number | null => {
  const m = /^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/.exec(s.trim());
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0) : null;
};
const fmtClock = (secs: number): string =>
  `${Math.floor(secs / 3600)}:${String(Math.floor((secs % 3600) / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

export const TEXT_D = [
  TEXT({
    slug: 'remove-line-breaks',
    name: 'Remove Line Breaks',
    title: 'Remove Line Breaks: Join Lines Into One Paragraph',
    desc: 'Remove line breaks from text and join the lines with a space, a comma or nothing. Keep paragraph breaks if you like. Free, private and instant.',
    lead: 'Turn text broken across many lines into one line or one tidy paragraph.',
    about:
      'Text copied from a PDF, an email or a narrow column often has a line break at the end of every line. This tool joins the lines with a space, a comma or nothing at all. You can keep the blank lines between paragraphs so the structure of the text survives, and only the breaks inside each paragraph are removed.',
    steps: ['Paste your text.', 'Choose what joins the lines.', 'Copy the result.'],
    faq: [
      [
        'How do I keep my paragraphs?',
        'Tick the option to keep paragraph breaks. Blank lines stay as they are and only the single line breaks inside each paragraph are joined.',
      ],
      [
        'What can join the lines?',
        'A space, which suits prose, a comma and space, which turns a list into one line, or nothing, which glues the lines together exactly.',
      ],
      ['Will it add extra spaces?', 'No. Spaces at the ends of lines are trimmed before joining, so you do not get double spaces where a line ended with one.'],
      [
        'Why does my pasted text have so many line breaks?',
        'PDFs and some emails break each line at a fixed width. Removing those breaks lets the text reflow to the width of your page.',
      ],
    ],
    fields: [
      f.area('text', 'Your text', 'This is a line\nbroken across\nthree lines.\n\nA second paragraph\nstarts here.', { rows: 7 }),
      f.select('join', 'Join lines with', ' ', [
        [' ', 'A space'],
        [', ', 'A comma and space'],
        ['', 'Nothing'],
      ]),
      f.check('keep', 'Keep blank lines between paragraphs'),
    ],
    run: (v) => {
      const t = v.text.replace(/\r\n?/g, '\n');
      const joinBlock = (b: string): string =>
        b
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .join(v.join);
      const res = isOn(v.keep)
        ? t
            .split(/\n{2,}/)
            .map(joinBlock)
            .filter(Boolean)
            .join('\n\n')
        : joinBlock(t);
      return [stats(['Line breaks removed', String((t.match(/\n/g) ?? []).length - (res.match(/\n/g) ?? []).length)]), out(res)];
    },
    checks: [
      { includes: ['This is a line broken across three lines. A second paragraph starts here.', 'Line breaks removed: 5'] },
      { values: { keep: 'true' }, includes: ['This is a line broken across three lines.\n\nA second paragraph starts here.'] },
      { values: { join: ', ', text: 'a\nb\nc' }, includes: ['a, b, c'] },
    ],
    related: ['remove-empty-lines', 'remove-extra-spaces'],
  }),
  TEXT({
    slug: 'add-prefix-suffix',
    name: 'Add Prefix and Suffix to Lines',
    title: 'Add a Prefix and Suffix to Every Line of a List',
    desc: 'Add text before and after every line of a list, such as quotes and commas for code, or bullets for a post. Free, private and instant.',
    lead: 'Wrap every line of your list with text of your choice at the start and the end.',
    about:
      'Type what should come before each line and what should come after it. It is a fast way to turn a plain list into quoted strings for code, SQL value lists, Markdown bullets, HTML list items or numbered text. Blank lines can be left alone so the gaps in your list stay as gaps.',
    steps: ['Paste your list.', 'Enter the prefix and suffix.', 'Copy the result.'],
    faq: [
      [
        'How do I make a list of quoted strings?',
        'Put a double quote in the prefix and a double quote and comma in the suffix. Each line becomes a quoted item ready for an array.',
      ],
      [
        'Are blank lines wrapped too?',
        'Not by default. Blank lines stay empty so the spacing in your list is kept. Untick the option to wrap them like any other line.',
      ],
      [
        'Can I remove the last comma?',
        'Yes, tick the option to leave the suffix off the final line, which avoids a trailing comma in code that does not allow one.',
      ],
      ['Can I use it for Markdown bullets?', 'Yes. Put a hyphen and a space in the prefix and leave the suffix empty to turn each line into a bullet.'],
    ],
    fields: [
      f.area('text', 'List', 'apple\nbanana\ncherry', { rows: 5 }),
      f.text('prefix', 'Text before each line', '"'),
      f.text('suffix', 'Text after each line', '",'),
      f.check('skipBlank', 'Leave blank lines alone', true),
      f.check('noLast', 'No suffix on the last line'),
    ],
    run: (v) => {
      const l = lines(v.text);
      const lastIdx = l.map((x) => x.trim() !== '' || !isOn(v.skipBlank)).lastIndexOf(true);
      return [
        out(l.map((x, i) => (x.trim() === '' && isOn(v.skipBlank) ? x : `${v.prefix}${x}${isOn(v.noLast) && i === lastIdx ? '' : v.suffix}`)).join('\n')),
      ];
    },
    checks: [
      { includes: ['"apple",\n"banana",\n"cherry",'] },
      { values: { noLast: 'true' }, includes: ['"banana",\n"cherry'] },
      { values: { prefix: '- ', suffix: '' }, includes: ['- apple\n- banana'] },
    ],
    related: ['line-numbers', 'lines-to-json-array'],
  }),
  TEXT({
    slug: 'text-repeater',
    name: 'Text Repeater',
    title: 'Text Repeater: Repeat a Word or Phrase Many Times',
    desc: 'Repeat any text a set number of times with a separator of your choice, up to a thousand copies. Free, private and instant.',
    lead: 'Repeat a word, phrase or line as many times as you need, joined by a space, a line break or a comma.',
    about:
      'Enter the text, the number of repeats and what goes between the copies. It is handy for filling a test field to a known length, making sample data, building long strings for a stress test and for patterns such as a row of stars. The result is capped so a mistyped number cannot freeze your browser.',
    steps: ['Type the text to repeat.', 'Set the number of copies and the separator.', 'Copy the result.'],
    faq: [
      [
        'How many copies can I make?',
        'Up to 1,000 at once, and up to about 200,000 characters in all. The cap protects the page from freezing if a large number is typed by mistake.',
      ],
      ['What separators are available?', 'A space, a new line, a comma with a space, or nothing. Choose nothing to glue the copies into one long string.'],
      [
        'Why repeat text?',
        'To test how a form or layout copes with long input, to fill a field to an exact length, or to draw a simple pattern such as a row of dashes.',
      ],
      ['Can I count the result?', 'The tool shows the length in characters. For a full count of words and lines, paste the result into the word counter.'],
    ],
    fields: [
      f.text('text', 'Text to repeat', 'ha'),
      f.num('n', 'Copies', 3, { min: 1, max: 1000, step: 1 }),
      f.select('sep', 'Between copies', ' ', [
        [' ', 'A space'],
        ['\n', 'A new line'],
        [', ', 'A comma and space'],
        ['', 'Nothing'],
      ]),
    ],
    run: (v) => {
      const n = clamp(v.n, 1, 1000, 3);
      if (!v.text) return [msg('info', 'Type the text to repeat.')];
      const res = Array.from({ length: n }, () => v.text).join(v.sep);
      if (res.length > 200_000) return [msg('error', 'The result would be longer than 200,000 characters. Use fewer copies.')];
      return [stats(['Copies', String(n)], ['Length', `${res.length} characters`]), out(res)];
    },
    checks: [
      { includes: ['ha ha ha', 'Copies: 3', 'Length: 8 characters'] },
      { values: { n: '2', sep: '' }, includes: ['hahaha'.slice(0, 4)] },
      { values: { text: 'x'.repeat(500), n: '1000' }, includes: ['longer than 200,000'] },
    ],
    related: ['lorem-ipsum', 'character-counter'],
  }),
  TEXT({
    slug: 'vowel-counter',
    name: 'Vowel and Consonant Counter',
    title: 'Vowel and Consonant Counter: Count Letters by Type',
    desc: 'Count the vowels and consonants in a text, with a count for each of a, e, i, o and u. Free, private and instant, with no upload.',
    lead: 'Count how many vowels and consonants a text has, and how often each vowel appears.',
    about:
      'Letters are sorted into vowels, the five letters a, e, i, o and u, and consonants, which are all other letters. Digits, spaces and punctuation are counted apart. A table shows each vowel on its own so you can see which one dominates. Accented vowels are folded to their plain form, so é counts as an e.',
    steps: ['Paste your text.', 'Read the totals.', 'Check the table for each vowel.'],
    faq: [
      [
        'Is y a vowel?',
        'It is counted as a consonant here. In English y can act as a vowel, as in myth, but the five-letter definition is the one used for simple counts.',
      ],
      [
        'Are accented letters counted?',
        'Yes. Accents are removed first, so á, é and ü count as a, e and u. Letters from other alphabets are counted as consonants.',
      ],
      ['Why count vowels?', 'For word games, spelling exercises, linguistics homework and puzzles such as finding words with every vowel once.'],
      ['Does case matter?', 'No. Capital and small letters are counted together, so A and a are both an a.'],
    ],
    fields: [f.area('text', 'Your text', 'Hello World', { rows: 5 })],
    run: (v) => {
      const folded = [...v.text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')];
      const vow = folded.filter((c) => 'aeiou'.includes(c));
      const letters = folded.filter((c) => /\p{L}/u.test(c));
      return [
        stats(
          ['Vowels', String(vow.length)],
          ['Consonants', String(letters.length - vow.length)],
          ['Other characters', String(folded.length - letters.length)],
        ),
        { kind: 'table', head: ['Vowel', 'Count'], rows: [...'aeiou'].map((c) => [c, String(vow.filter((x) => x === c).length)]) },
      ];
    },
    checks: [{ includes: ['Vowels: 3', 'Consonants: 7', 'Other characters: 1', 'e\t1', 'o\t2', 'a\t0'] }, { values: { text: 'Éa' }, includes: ['Vowels: 2'] }],
    related: ['character-frequency', 'text-analyzer'],
  }),
  TEXT({
    slug: 'split-text',
    name: 'Split Text by Delimiter',
    title: 'Split Text by a Delimiter Into Separate Lines',
    desc: 'Split text into lines wherever a comma, semicolon, space or any character you choose appears, with trimming and empty items removed.',
    lead: 'Break a long line of items into one item per line, at the separator you choose.',
    about:
      'Give the character or text that separates your items, such as a comma, a semicolon, a pipe or a word, and each piece goes on its own line. Spaces around the pieces can be trimmed and empty pieces dropped, which cleans up a pasted list that ends in a comma. It is the reverse of joining lines, and a quick way to turn a row into a column.',
    steps: ['Paste your text.', 'Enter the separator.', 'Copy the list, one item per line.'],
    faq: [
      [
        'Can I split on more than one character?',
        'Yes. The separator can be several characters, such as " and " or "->". Every match is treated as one break between items.',
      ],
      [
        'How do I split on a tab or a new line?',
        'Choose the tab option from the list. For line breaks the text is already split, so use the join tool for the opposite job.',
      ],
      ['What happens to empty items?', 'They are dropped if you tick the option, so a trailing comma or two commas in a row do not leave blank lines.'],
      ['Is the separator case sensitive?', 'Yes. Splitting on "AND" will not split at "and". Use find and replace first if you need to match both.'],
    ],
    fields: [
      f.area('text', 'Your text', 'apple, banana ,cherry,, date', { rows: 4 }),
      f.text('sep', 'Separator', ','),
      f.check('trim', 'Trim spaces around items', true),
      f.check('dropEmpty', 'Drop empty items', true),
    ],
    run: (v) => {
      if (!v.sep) return [msg('info', 'Enter the separator to split on.')];
      let parts = v.text.split(v.sep);
      if (isOn(v.trim)) parts = parts.map((p) => p.trim());
      if (isOn(v.dropEmpty)) parts = parts.filter((p) => p !== '');
      return [stats(['Items', String(parts.length)]), out(parts.join('\n'))];
    },
    checks: [
      { includes: ['Items: 4', 'apple\nbanana\ncherry\ndate'] },
      { values: { dropEmpty: 'false' }, includes: ['Items: 5'] },
      { values: { sep: ' and ', text: 'a and b and c' }, includes: ['a\nb\nc'] },
    ],
    related: ['remove-line-breaks', 'lines-to-json-array'],
  }),
  TEXT({
    slug: 'sort-words',
    name: 'Sort Words Alphabetically',
    title: 'Sort Words Alphabetically in a Sentence or List',
    desc: 'Sort the words of a sentence or list from A to Z or Z to A, with duplicates removed if you choose. Free, private and instant.',
    lead: 'Put the words of a line in alphabetical order, ignoring case if you wish.',
    about:
      "The text is split into words at spaces and commas and sorted using your language's alphabet, so accented letters sit next to their plain forms. You can sort from Z to A, ignore capitals and remove repeats. The words come back on one line, separated by spaces, or one per line if you prefer a column.",
    steps: ['Paste your words.', 'Pick the order and options.', 'Copy the sorted words.'],
    faq: [
      [
        'How are words separated?',
        'At spaces, commas and line breaks. Punctuation stuck to a word, such as a full stop, stays with it, so clean the text first if that matters.',
      ],
      [
        'Are capitals sorted first?',
        'Not unless you want them. By default case is ignored, so Banana sits between apple and cherry. Untick the option for strict code order.',
      ],
      ['Can I remove duplicates?', 'Yes. Tick the option and each word appears once, counted without regard to case when case is ignored.'],
      ['What about numbers?', 'Numbers are sorted as text unless you choose natural order, which puts 2 before 10 as a person would.'],
    ],
    fields: [
      f.area('text', 'Words', 'pear Banana apple cherry fig apple', { rows: 3 }),
      f.select('order', 'Order', 'az', [
        ['az', 'A to Z'],
        ['za', 'Z to A'],
        ['natural', 'Natural numbers'],
      ]),
      f.check('ignoreCase', 'Ignore capital letters', true),
      f.check('unique', 'Remove duplicates'),
      f.check('column', 'One word per line'),
    ],
    run: (v) => {
      let w = v.text.split(/[\s,]+/).filter(Boolean);
      const key = (s: string): string => (isOn(v.ignoreCase) ? s.toLowerCase() : s);
      if (isOn(v.unique)) {
        const seen = new Set<string>();
        w = w.filter((x) => !seen.has(key(x)) && seen.add(key(x)));
      }
      const cmp = (a: string, b: string): number => key(a).localeCompare(key(b), undefined, { numeric: v.order === 'natural' });
      w.sort(v.order === 'za' ? (a, b) => cmp(b, a) : cmp);
      return [stats(['Words', String(w.length)]), out(w.join(isOn(v.column) ? '\n' : ' '))];
    },
    checks: [
      { includes: ['Words: 6', 'apple apple Banana cherry fig pear'] },
      { values: { unique: 'true', order: 'za' }, includes: ['Words: 5', 'pear fig cherry Banana apple'] },
      { values: { text: 'item10 item2', order: 'natural' }, includes: ['item2 item10'] },
    ],
    related: ['sort-lines', 'duplicate-word-finder'],
  }),
  TEXT({
    slug: 'pig-latin-translator',
    name: 'Pig Latin Translator',
    title: 'Pig Latin Translator: English to Pig Latin Online',
    desc: 'Translate English text into Pig Latin: move the starting consonants to the end and add ay, or add way to vowel words. Free and instant.',
    lead: 'Turn English words into Pig Latin, the playful code language, with capitals and punctuation kept.',
    about:
      'Pig Latin follows two rules. A word that starts with a consonant sound has its opening consonants moved to the end and "ay" added, so hello becomes ellohay. A word that starts with a vowel just gets "way" added, so apple becomes appleway. Capital letters and punctuation stay where they were. It is a game, not a real cipher.',
    steps: ['Type your English text.', 'Read the Pig Latin.', 'Copy it to share.'],
    faq: [
      [
        'What are the Pig Latin rules?',
        'Move the first consonants up to the first vowel to the end of the word and add ay. If the word starts with a vowel, add way instead.',
      ],
      ['Are there other versions?', 'Yes. Some people add yay or ay to vowel words. This tool uses way, which is the most widely taught form.'],
      [
        'How is a word like "queen" handled?',
        'The "qu" is treated as one unit, so queen becomes eenquay. This follows the usual convention that q is always followed by u.',
      ],
      [
        'Is it a real language?',
        'No, it is a word game used by children and in puzzles. It hides words only from a quick glance, so it offers no real secrecy.',
      ],
    ],
    fields: [f.area('text', 'English text', 'Hello world, this is an apple.', { rows: 4 })],
    run: (v) => [
      out(
        v.text.replace(/[A-Za-z]+/g, (w) => {
          const lower = w.toLowerCase();
          let res: string;
          if (/^[aeiou]/.test(lower)) res = `${lower}way`;
          else {
            const m = /^((?:qu|[^aeiou])+?)(?=[aeiouy]|$)/.exec(lower);
            let cut = m ? m[1].length : 0;
            if (cut === 0) cut = 1;
            res = `${lower.slice(cut)}${lower.slice(0, cut)}ay`;
          }
          return w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase() ? res.charAt(0).toUpperCase() + res.slice(1) : res;
        }),
        'Pig Latin',
      ),
    ],
    checks: [{ includes: ['Ellohay orldway, isthay isway anway appleway.'] }, { values: { text: 'queen string' }, includes: ['eenquay ingstray'] }],
    related: ['rot13', 'upside-down-text'],
  }),
];

export const SECURITY_B = [
  SECURITY({
    slug: 'nato-phonetic-alphabet',
    name: 'NATO Phonetic Alphabet Translator',
    title: 'NATO Phonetic Alphabet Translator: Spell Out Any Text',
    desc: 'Spell any word or code with the NATO phonetic alphabet, such as Alfa, Bravo and Charlie, so it is clear over a phone or radio. Free and instant.',
    lead: 'Turn letters and digits into the NATO spelling words used to avoid mix-ups on a call.',
    about:
      'The NATO phonetic alphabet gives each letter a distinct word, so B and D, or M and N, cannot be confused on a poor phone line. Type a name, a booking code or a registration and read it back word by word. Digits are written as plain number words here, and spaces in your text are shown as a slash.',
    steps: ['Type the word or code.', 'Read the spelling words.', 'Say them aloud or copy them.'],
    faq: [
      [
        'Why use a phonetic alphabet?',
        'Letters such as B, C, D, E and P sound alike over a phone or radio. A word for each removes the doubt, so a code is read back correctly the first time.',
      ],
      ['Who uses it?', 'Pilots, the military, the emergency services, banks and call centres, and anyone who must spell a reference number clearly.'],
      [
        'Why Alfa and Juliett?',
        'The official spellings. Alfa avoids a mispronunciation of the ph, and Juliett has two t letters so that French speakers do not drop the last sound.',
      ],
      [
        'How are digits spoken?',
        'Official radio practice says tree, fower, fife and niner. This tool shows them as plain number words so they are easy to read on screen.',
      ],
    ],
    fields: [f.text('text', 'Text to spell', 'SOS 24')],
    run: (v) => {
      const words = [...v.text].map((c) => (c === ' ' ? '/' : /\d/.test(c) ? DIGIT_WORDS[Number(c)] : (NATO[c.toLowerCase()] ?? c)));
      return [out(words.join(' '), 'Spelled out', 3)];
    },
    checks: [{ includes: ['Sierra Oscar Sierra / Two Four'] }, { values: { text: 'Hi!' }, includes: ['Hotel India !'] }],
    related: ['morse-code-translator', 'a1z26-cipher'],
  }),
  SECURITY({
    slug: 'a1z26-cipher',
    name: 'A1Z26 Cipher',
    title: 'A1Z26 Cipher: Letters to Numbers and Back',
    desc: 'Convert letters to numbers with the A1Z26 cipher, where A is 1 and Z is 26, or decode numbers back to letters. Free, private and instant.',
    lead: 'Replace each letter with its place in the alphabet, or turn a list of numbers back into text.',
    about:
      'In the A1Z26 cipher, A is 1, B is 2 and so on up to Z, which is 26. A message becomes a row of numbers, with a slash between words. It is a simple puzzle code common in escape rooms and geocaching, and gives no real secrecy, since anyone can reverse it in a minute with an alphabet in hand.',
    steps: ['Choose encode or decode.', 'Type your message or numbers.', 'Copy the result.'],
    faq: [
      [
        'How do I decode a message?',
        'Switch to decode and enter the numbers separated by spaces or commas, with a slash between words. Each number from 1 to 26 becomes a letter.',
      ],
      [
        'What happens to numbers and punctuation?',
        'On encoding, characters that are not letters are skipped, apart from spaces, which become a slash between words.',
      ],
      [
        'Is it secure?',
        'No. It is a substitution with a fixed table known to everyone. Use it for puzzles and games, and use real encryption for anything private.',
      ],
      [
        'Why do puzzles use it?',
        'It is easy to explain, easy to check by hand and fits a clue of a few numbers, so setters of treasure hunts and escape rooms like it.',
      ],
    ],
    fields: [
      f.select('mode', 'Action', 'encode', [
        ['encode', 'Letters to numbers'],
        ['decode', 'Numbers to letters'],
      ]),
      f.area('text', 'Input', 'Hello World', { rows: 4 }),
    ],
    run: (v) => {
      if (v.mode === 'decode') {
        const res = v.text
          .trim()
          .split(/\s*\/\s*/)
          .map((w) =>
            w
              .split(/[\s,-]+/)
              .filter(Boolean)
              .map((n) => (/^\d+$/.test(n) && Number(n) >= 1 && Number(n) <= 26 ? String.fromCharCode(96 + Number(n)) : '?'))
              .join(''),
          )
          .join(' ');
        return [out(res.toUpperCase(), 'Text', 3)];
      }
      const res = v.text
        .trim()
        .split(/\s+/)
        .map((w) =>
          [...w.toLowerCase()]
            .filter((c) => c >= 'a' && c <= 'z')
            .map((c) => c.charCodeAt(0) - 96)
            .join(' '),
        )
        .filter(Boolean)
        .join(' / ');
      return [out(res, 'Numbers', 3)];
    },
    checks: [
      { includes: ['8 5 12 12 15 / 23 15 18 12 4'] },
      { values: { mode: 'decode', text: '8 9 / 1 2' }, includes: ['HI AB'] },
      { values: { mode: 'decode', text: '27' }, includes: ['?'] },
    ],
    related: ['caesar-cipher', 'nato-phonetic-alphabet'],
  }),
];

export const TIME_B = [
  TIME({
    slug: 'leap-year-checker',
    name: 'Leap Year Checker',
    title: 'Leap Year Checker: Is a Year a Leap Year?',
    desc: 'Check whether any year is a leap year and see the nearby leap years and the rule that decides it. Free, private and instant.',
    lead: 'Type a year to see whether it is a leap year, and which leap years come before and after it.',
    about:
      'A leap year has 366 days, with 29 February added to keep the calendar in step with the sun. The rule: a year divisible by 4 is a leap year, except years divisible by 100, unless they are also divisible by 400. So 2000 was a leap year, 1900 was not and 2100 will not be. The tool shows which part of the rule applied.',
    steps: ['Enter a year.', 'Read the verdict and the rule.', 'See the next leap years.'],
    faq: [
      [
        'What is the leap year rule?',
        'Divisible by 4, but not by 100, unless also divisible by 400. That makes 97 leap years in every 400 and keeps the average year at 365.2425 days.',
      ],
      [
        'Why was 1900 not a leap year?',
        'It is divisible by 100 but not by 400, so the century exception applied. 2000 was divisible by 400, so it was a leap year.',
      ],
      [
        'Why do we need leap years at all?',
        'The earth takes about 365.2422 days to orbit the sun. Without an extra day every four years the seasons would drift across the calendar.',
      ],
      [
        'What if someone is born on 29 February?',
        'They have a birthday only in leap years. In other years many people mark 28 February or 1 March, and the law varies by country.',
      ],
    ],
    fields: [f.num('year', 'Year', 2028, { min: 1, max: 9999, step: 1 })],
    run: (v) => {
      const y = Math.floor(Number(v.year));
      if (!Number.isFinite(y) || y < 1 || y > 9999) return [msg('error', 'Enter a year from 1 to 9999.')];
      const leap = (n: number): boolean => (n % 4 === 0 && n % 100 !== 0) || n % 400 === 0;
      const rule =
        y % 400 === 0
          ? 'Divisible by 400, so it is a leap year.'
          : y % 100 === 0
            ? 'Divisible by 100 but not by 400, so it is not a leap year.'
            : y % 4 === 0
              ? 'Divisible by 4 and not by 100, so it is a leap year.'
              : 'Not divisible by 4, so it is not a leap year.';
      const next: number[] = [];
      for (let n = y + 1; next.length < 4 && n <= 9999; n++) if (leap(n)) next.push(n);
      let prev = y - 1;
      while (prev > 0 && !leap(prev)) prev--;
      return [
        stats(
          ['Leap year', leap(y) ? 'Yes' : 'No'],
          ['Days in the year', leap(y) ? '366' : '365'],
          ['Rule', rule],
          ['Previous leap year', prev > 0 ? String(prev) : 'None'],
          ['Next leap years', next.join(', ')],
        ),
      ];
    },
    checks: [
      { includes: ['Leap year: Yes', 'Days in the year: 366', 'Previous leap year: 2024', 'Next leap years: 2032, 2036, 2040, 2044'] },
      { values: { year: '1900' }, includes: ['Leap year: No', 'not by 400'] },
      { values: { year: '2000' }, includes: ['Divisible by 400'] },
    ],
    related: ['day-of-week', 'date-difference'],
  }),
  TIME({
    slug: 'time-adder',
    name: 'Time Adder and Subtractor',
    title: 'Time Adder: Add or Subtract Hours, Minutes and Seconds',
    desc: 'Add or subtract durations written as hours:minutes or hours:minutes:seconds and see the total, including as decimal hours. Free and instant.',
    lead: 'List durations such as 1:30 and 2:45 and get their total, or subtract them from the first.',
    about:
      'Enter one duration per line in the form hours:minutes or hours:minutes:seconds. The tool adds them all, or subtracts every later line from the first, and shows the result as a clock, as a count of minutes and as decimal hours for timesheets. Hours may go past 24, so a week of shifts adds up correctly.',
    steps: ['Enter one duration per line.', 'Choose add or subtract.', 'Read the total.'],
    faq: [
      [
        'What format should I use?',
        'Hours, a colon and two-digit minutes, such as 2:05, with optional seconds, such as 2:05:30. Hours can be any size, so 40:00 is a full working week.',
      ],
      [
        'How does subtract work?',
        'The first line is the starting time and every later line is taken away from it. A result below zero is reported rather than shown as a negative clock.',
      ],
      [
        'What are decimal hours for?',
        'Payroll and billing often use hours as decimals. 4:15 is 4.25 hours, and the tool shows that figure rounded to two places.',
      ],
      ['Can I add more than two times?', 'Yes, as many lines as you like. They are all added together, which suits a week of timesheet entries.'],
    ],
    fields: [
      f.area('t', 'Durations (one per line)', '1:30\n2:45', { rows: 5, mono: true }),
      f.select('mode', 'Action', 'add', [
        ['add', 'Add all'],
        ['sub', 'Subtract the rest from the first'],
      ]),
    ],
    run: (v) => {
      const items = v.t
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      const secs = items.map(parseClock);
      if (!items.length || secs.some((s) => s === null)) return [msg('error', 'Write each duration as hours:minutes, for example 1:30 or 2:05:30.')];
      const n = secs as number[];
      const total = v.mode === 'sub' ? n.slice(1).reduce((a, b) => a - b, n[0]) : n.reduce((a, b) => a + b, 0);
      if (total < 0) return [msg('error', 'The result would be below zero.')];
      return [
        stats(['Total', fmtClock(total)], ['Minutes', String(Number((total / 60).toFixed(2)))], ['Decimal hours', String(Number((total / 3600).toFixed(2)))]),
      ];
    },
    checks: [
      { includes: ['Total: 4:15:00', 'Minutes: 255', 'Decimal hours: 4.25'] },
      { values: { mode: 'sub', t: '5:00\n1:30' }, includes: ['Total: 3:30:00'] },
      { values: { mode: 'sub', t: '1:00\n2:00' }, includes: ['below zero'] },
      { values: { t: '1.5' }, includes: ['hours:minutes'] },
    ],
    related: ['hours-between-times', 'duration-converter'],
  }),
  TIME({
    slug: 'hours-between-times',
    name: 'Hours Between Two Times',
    title: 'Hours Between Two Times: Clock Difference and Shift Length',
    desc: 'Work out the hours and minutes between two clock times, including overnight shifts and an unpaid break. Shows decimal hours. Free and instant.',
    lead: 'Enter a start and an end time to see how long it lasts, even across midnight.',
    about:
      'Give a start time and an end time on a 24-hour clock. If the end is earlier than the start, the tool assumes it falls on the next day, so a shift from 22:30 to 06:15 comes to seven hours and 45 minutes. Subtract an unpaid break in minutes, and read the result in hours and minutes and as decimal hours for pay.',
    steps: ['Enter the start and end times.', 'Enter any unpaid break in minutes.', 'Read the length.'],
    faq: [
      [
        'How does it handle overnight shifts?',
        'When the end time is before the start time, it is taken to be on the next day, so 22:00 to 06:00 is eight hours.',
      ],
      [
        'What if the start and end are the same?',
        'The result is zero. If you meant a full 24 hours, set the end a minute earlier or use the date difference tool.',
      ],
      ['How do I enter times?', 'On a 24-hour clock as hours, a colon and two-digit minutes, such as 09:30 or 17:45. Use 13:00 for 1 pm.'],
      ['What are decimal hours?', 'The length as a fraction of an hour, so 7 hours 45 minutes is 7.75. Pay and invoices usually need this form.'],
    ],
    fields: [
      f.text('start', 'Start (24-hour clock)', '22:30'),
      f.text('end', 'End (24-hour clock)', '06:15'),
      f.num('brk', 'Unpaid break (minutes)', 0, { min: 0, step: 5 }),
    ],
    run: (v) => {
      const a = parseClock(v.start);
      const b = parseClock(v.end);
      if (a === null || b === null || a >= 86400 || b >= 86400) return [msg('error', 'Enter times as hours:minutes on a 24-hour clock, for example 09:30.')];
      let d = b - a;
      if (d < 0) d += 86400;
      d -= Math.max(0, Math.floor(Number(v.brk) || 0)) * 60;
      if (d < 0) return [msg('error', 'The break is longer than the time between the two.')];
      return [
        stats(
          ['Duration', `${Math.floor(d / 3600)} hours ${Math.floor((d % 3600) / 60)} minutes`],
          ['Decimal hours', String(Number((d / 3600).toFixed(2)))],
          ['Crosses midnight', b < a ? 'Yes' : 'No'],
        ),
      ];
    },
    checks: [
      { includes: ['Duration: 7 hours 45 minutes', 'Decimal hours: 7.75', 'Crosses midnight: Yes'] },
      { values: { start: '09:00', end: '17:30', brk: '30' }, includes: ['Duration: 8 hours 0 minutes', 'Crosses midnight: No'] },
      { values: { start: '25:00' }, includes: ['24-hour clock'] },
    ],
    related: ['time-adder', 'date-difference'],
  }),
];

export const DESIGN_B = [
  DESIGN({
    slug: 'text-shadow-generator',
    name: 'CSS Text Shadow Generator',
    title: 'CSS Text Shadow Generator With Live Preview',
    desc: 'Design a CSS text shadow with offset, blur, colour and opacity, preview it on real text and copy the code. Free, private and instant.',
    lead: 'Adjust a text shadow with sliders, see it on sample text and copy the CSS.',
    about:
      'A text shadow is described by a horizontal offset, a vertical offset, a blur radius and a colour. A small soft shadow lifts text off a busy photo, a hard offset with no blur gives a retro look, and a bright blur gives a glow. Always check that the text stays readable, because a heavy shadow can make letters harder to read.',
    steps: ['Move the sliders.', 'Check the preview.', 'Copy the CSS.'],
    faq: [
      ['How do I make a glow?', 'Set both offsets to zero, use a blur of 10 to 20 pixels and choose a bright colour such as cyan or pink at full opacity.'],
      [
        'Does a shadow help readability?',
        'A subtle one can, when text sits on a photo. A dark text shadow behind white text improves legibility; a heavy one blurs the letter shapes.',
      ],
      ['Can I use several shadows?', 'Yes. Separate shadows with commas in the CSS. Layers are drawn front to back, so list the one you want on top first.'],
      ['Is text-shadow supported everywhere?', 'Yes. Every current browser supports it without a prefix, so the code works as written.'],
    ],
    fields: [
      f.range('x', 'Horizontal offset (px)', 2, -20, 20),
      f.range('y', 'Vertical offset (px)', 2, -20, 20),
      f.range('blur', 'Blur (px)', 4, 0, 40),
      f.color('color', 'Colour', '#000000'),
      f.range('opacity', 'Opacity (%)', 30, 0, 100),
    ],
    run: (v) => {
      const h = /^#?([0-9a-f]{6})$/i.exec(v.color.trim());
      const c = h ? [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16)) : [0, 0, 0];
      const shadow = `${Math.round(Number(v.x) || 0)}px ${Math.round(Number(v.y) || 0)}px ${Math.round(Number(v.blur) || 0)}px rgba(${c.join(', ')}, ${Number(((Number(v.opacity) || 0) / 100).toFixed(2))})`;
      return [
        {
          kind: 'preview',
          css: `text-shadow:${shadow};font-size:2.5rem;font-weight:800;padding:1.5rem;background:#fff;color:#111`,
          label: 'Preview',
          text: 'Sample text',
        },
        text(`text-shadow: ${shadow};`, { label: 'CSS', mono: true, rows: 2 }),
      ];
    },
    checks: [
      { includes: ['text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);'] },
      { values: { x: '0', y: '0', blur: '12', color: '#00ffff', opacity: '100' }, includes: ['text-shadow: 0px 0px 12px rgba(0, 255, 255, 1);'] },
    ],
    related: ['box-shadow-generator', 'css-gradient-generator'],
  }),
  DESIGN({
    slug: 'color-opacity',
    name: 'Color With Opacity Converter',
    title: 'Hex Color With Opacity: Get RGBA and 8-Digit Hex',
    desc: 'Add opacity to a hex colour and get the rgba() value and the 8-digit hex code, with a swatch over a checker pattern. Free and instant.',
    lead: 'Choose a colour and an opacity, and get the matching rgba and 8-digit hex values.',
    about:
      'A colour with transparency can be written as rgba(), with the opacity as a number from 0 to 1, or as an eight-digit hex code, where the last two digits give the opacity from 00 to ff. Enter a hex colour and a percentage and both forms are worked out. The swatch sits over a checker pattern so you can see how much shows through.',
    steps: ['Enter the hex colour.', 'Set the opacity.', 'Copy the rgba or hex8 code.'],
    faq: [
      [
        'What is an 8-digit hex code?',
        'A hex colour with two extra digits for transparency. #ff800080 is orange at about 50 percent opacity. Every current browser reads it.',
      ],
      ['How is 50 percent converted?', 'The opacity is multiplied by 255 and rounded: 50 percent is 127.5, which rounds to 128, written 80 in hex.'],
      [
        'What is the difference from the opacity property?',
        'The CSS opacity property fades a whole element, including its text. A colour with alpha fades only that colour, so the text on it stays solid.',
      ],
      ['Can I use a short hex code?', 'Yes. #f80 is read as #ff8800 before the opacity is added.'],
    ],
    fields: [f.color('color', 'Colour', '#ff8000'), f.range('opacity', 'Opacity (%)', 50, 0, 100)],
    run: (v) => {
      const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.color.trim());
      if (!m) return [msg('error', 'Enter a hex colour such as #ff8000.')];
      const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
      const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
      const o = Math.min(100, Math.max(0, Number(v.opacity) || 0));
      const alpha = Math.round((o / 100) * 255);
      return [
        {
          kind: 'preview',
          css: `background-image:linear-gradient(rgba(${c.join(',')},${o / 100}),rgba(${c.join(',')},${o / 100})),repeating-conic-gradient(#ccc 0% 25%,#fff 0% 50%);background-size:auto,20px 20px;height:6rem;border-radius:0.5rem`,
          label: 'Preview',
        },
        {
          kind: 'table',
          head: ['Format', 'Value'],
          rows: [
            ['rgba', `rgba(${c.join(', ')}, ${Number((o / 100).toFixed(2))})`],
            ['Hex with alpha', `#${h.toLowerCase()}${alpha.toString(16).padStart(2, '0')}`],
          ],
        },
      ];
    },
    checks: [
      { includes: ['rgba\trgba(255, 128, 0, 0.5)', 'Hex with alpha\t#ff800080'] },
      { values: { color: '#f80', opacity: '100' }, includes: ['rgba(255, 136, 0, 1)', '#ff8800ff'] },
      { values: { color: 'x' }, includes: ['Enter a hex colour'] },
    ],
    related: ['color-converter', 'contrast-checker'],
  }),
];

export const DATA_B = [
  DATA({
    slug: 'list-compare',
    name: 'Compare Two Lists',
    title: 'Compare Two Lists: Find What Is Shared and What Differs',
    desc: 'Compare two lists and see the items only in the first, only in the second and in both. Ignore case and spaces if you like. Free and private.',
    lead: 'Paste two lists and see which items are in both, and which appear in only one.',
    about:
      'Each line is one item. The tool compares the two lists and gives you three results: items found only in the first, items found only in the second and items found in both. You can ignore capital letters and spaces around the lines. It is useful for checking mailing lists, inventories, tag sets and the results of two exports.',
    steps: ['Paste the first list.', 'Paste the second list.', 'Read the three results.'],
    faq: [
      [
        'What does "in both" mean?',
        'Items that appear in the first list and also in the second, whatever their position. The order of the lists does not matter.',
      ],
      ['How are repeats treated?', 'Each distinct item is listed once. If an item appears twice in one list, it still counts as one item in the comparison.'],
      ['Can it ignore case and spaces?', 'Yes. Tick the options and "Apple " matches "apple", which helps when lists were typed by different people.'],
      ['Is my data uploaded?', 'No. The comparison runs in your browser, so a customer list or an inventory never leaves your device.'],
    ],
    fields: [
      f.area('a', 'First list', 'apple\nbanana\ncherry', { rows: 6 }),
      f.area('b', 'Second list', 'banana\ncherry\ndate', { rows: 6 }),
      f.check('ignoreCase', 'Ignore capital letters', true),
      f.check('trim', 'Ignore spaces around lines', true),
    ],
    run: (v) => {
      const norm = (s: string): string => (isOn(v.trim) ? s.trim() : s)[isOn(v.ignoreCase) ? 'toLowerCase' : 'toString']();
      const items = (s: string): Map<string, string> => {
        const m = new Map<string, string>();
        for (const l of lines(s)) if (l.trim() !== '' && !m.has(norm(l))) m.set(norm(l), isOn(v.trim) ? l.trim() : l);
        return m;
      };
      const [A, B] = [items(v.a), items(v.b)];
      const onlyA = [...A].filter(([k]) => !B.has(k)).map(([, x]) => x);
      const onlyB = [...B].filter(([k]) => !A.has(k)).map(([, x]) => x);
      const both = [...A].filter(([k]) => B.has(k)).map(([, x]) => x);
      return [
        stats(['Only in first list', String(onlyA.length)], ['Only in second list', String(onlyB.length)], ['In both', String(both.length)]),
        { kind: 'list', label: 'Only in the first', items: onlyA, copy: true },
        { kind: 'list', label: 'Only in the second', items: onlyB, copy: true },
        { kind: 'list', label: 'In both', items: both, copy: true },
      ];
    },
    checks: [
      { includes: ['Only in first list: 1', 'Only in second list: 1', 'In both: 2', 'apple', 'date'] },
      { values: { a: 'Apple', b: ' apple ' }, includes: ['In both: 1'] },
      { values: { a: 'Apple', b: 'apple', ignoreCase: 'false' }, includes: ['In both: 0'] },
    ],
    wave: 1,
    related: ['remove-duplicate-lines', 'text-diff'],
  }),
  DATA({
    slug: 'number-formatter',
    name: 'Number Format by Country',
    title: 'Number Format by Country: Commas, Dots and Spaces',
    desc: 'See how a number is written in different countries: thousands separators, decimal marks and Indian grouping. Free, private and instant.',
    lead: 'Type a number and see it written the way people write it in the US, Germany, France, India and more.',
    about:
      "Countries disagree about the thousands separator and the decimal mark: the US writes 1,234.5 while Germany writes 1.234,5 and France uses a narrow space. India groups digits in lakhs and crores. The tool uses your browser's locale data to show one number in several styles, which helps with spreadsheets, invoices and software translations.",
    steps: ['Type a number.', 'Choose the digits after the decimal mark.', 'Read the table and copy the style you need.'],
    faq: [
      [
        'Why do countries write numbers differently?',
        'Conventions grew apart long ago. Some use a point for decimals and some a comma, so 1,234 can mean one thousand or one and a bit, depending on where you are.',
      ],
      [
        'What is Indian digit grouping?',
        'The first three digits are grouped, then the rest in twos, so ten million is written 1,00,00,000. The words lakh and crore stand for 100,000 and 10 million.',
      ],
      [
        'Which separator should software use?',
        "Store numbers without separators and format for display using the visitor's locale. This avoids errors when a comma is read as a decimal point.",
      ],
      [
        'Why does the French style look odd?',
        'It uses a narrow no-break space between groups and a comma for decimals. The space is a special character, so copying it into a plain system may show a symbol.',
      ],
    ],
    fields: [f.text('n', 'Number', '1234567.891'), f.num('digits', 'Digits after the decimal mark', 3, { min: 0, max: 10, step: 1 })],
    run: (v) => {
      const raw = v.n.replace(/\s/g, '');
      if (!/^-?\d+(\.\d+)?$/.test(raw)) return [msg('error', 'Enter a plain number using a point for decimals, for example 1234567.891.')];
      const d = clamp(v.digits, 0, 10, 3);
      const locales: [string, string][] = [
        ['United States', 'en-US'],
        ['United Kingdom', 'en-GB'],
        ['Germany', 'de-DE'],
        ['France', 'fr-FR'],
        ['Switzerland', 'de-CH'],
        ['India', 'en-IN'],
        ['Japan', 'ja-JP'],
        ['Brazil', 'pt-BR'],
      ];
      return [
        {
          kind: 'table',
          head: ['Country', 'Written as'],
          rows: locales.map(([name, loc]) => [name, new Intl.NumberFormat(loc, { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number(raw))]),
        },
      ];
    },
    checks: [
      { includes: ['United States\t1,234,567.891', 'Germany\t1.234.567,891', 'India\t12,34,567.891', 'Brazil\t1.234.567,891'] },
      { values: { digits: '0', n: '1234.5' }, includes: ['United States\t1,235'] },
      { values: { n: '1,5' }, includes: ['plain number'] },
    ],
    related: ['file-size-converter', 'number-to-words'],
  }),
];
