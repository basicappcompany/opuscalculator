import { f, msg, stats, text } from '../engine';
import type { ToolSpec, Values } from '../types';

const SAMPLE =
  'The quick brown fox jumps over the lazy dog. Then the fox rests.\n\nA second paragraph starts here, and it has two sentences. It ends with a short line!';
const INPUT = f.area('text', 'Your text', SAMPLE, { placeholder: 'Type or paste your text here', rows: 9 });

export const words = (s: string): string[] => s.match(/[\p{L}\p{N}]+(?:(?:['’-]|(?<=\p{N})[.,](?=\p{N}))[\p{L}\p{N}]+)*/gu) ?? [];
export const sentences = (s: string): string[] =>
  s
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((x) => x.trim())
    .filter((x) => /[\p{L}\p{N}]/u.test(x));
export const paragraphs = (s: string): string[] => s.split(/\n\s*\n/).filter((p) => p.trim() !== '');
const n = (x: number): string => x.toLocaleString('en-US');

/** Splits text into words for case conversion: breaks on spaces, underscores, hyphens, dots, slashes and camelCase humps. */
export function caseWords(s: string): string[] {
  return s
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}
const cap = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'the', 'to', 'up', 'via']);
export const titleCase = (s: string): string => {
  let first = true;
  return s.toLowerCase().replace(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu, (w) => {
    const out = first || !SMALL.has(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    first = false;
    return out;
  });
};
export const sentenceCase = (s: string): string =>
  s
    .toLowerCase()
    .replace(/(^\s*|[.!?]\s+|\n\s*)([\p{L}])/gu, (_m, a: string, c: string) => a + c.toUpperCase())
    .replace(/\bi\b/g, 'I');
export const camelCase = (s: string): string =>
  caseWords(s)
    .map((w, i) => (i === 0 ? w.toLowerCase() : cap(w)))
    .join('');
export const pascalCase = (s: string): string => caseWords(s).map(cap).join('');
export const snakeCase = (s: string): string =>
  caseWords(s)
    .map((w) => w.toLowerCase())
    .join('_');
export const kebabCase = (s: string): string =>
  caseWords(s)
    .map((w) => w.toLowerCase())
    .join('-');
export const constantCase = (s: string): string =>
  caseWords(s)
    .map((w) => w.toUpperCase())
    .join('_');
export const dotCase = (s: string): string =>
  caseWords(s)
    .map((w) => w.toLowerCase())
    .join('.');
export const pathCase = (s: string): string =>
  caseWords(s)
    .map((w) => w.toLowerCase())
    .join('/');

/** Applies a conversion to each line, so a pasted list converts in one go. */
const perLine = (fn: (s: string) => string) => (v: Values) => [text(v.text.split('\n').map(fn).join('\n'), { label: 'Result', rows: 6 })];

type CaseCopy = Pick<ToolSpec, 'metaDescription' | 'lead' | 'about' | 'steps' | 'faq'>;
const caseTool = (
  slug: string,
  name: string,
  fn: (s: string) => string,
  sample: string,
  copy: CaseCopy,
  expect: string,
  keywords: string[] = [],
): ToolSpec => ({
  slug,
  group: 'text',
  name,
  title: `${name} Converter: Free Online Tool`,
  h1: `${name} Converter`,
  ...copy,
  fields: [f.area('text', 'Text to convert', sample, { rows: 5, placeholder: 'Type or paste text here' })],
  run: perLine(fn),
  checks: [{ includes: [expect] }],
  keywords,
});

const mins = (count: number, wpm: number): string =>
  count === 0 ? '0 sec' : count / wpm < 1 ? `${Math.max(1, Math.round((count / wpm) * 60))} sec` : `${(count / wpm).toFixed(1)} min`;

export const TEXT_A: ToolSpec[] = [
  {
    slug: 'word-counter',
    group: 'text',
    name: 'Word Counter',
    title: 'Word Counter: Count Words, Characters and Sentences',
    metaDescription:
      'Count the words, characters, sentences and paragraphs in any text, with reading and speaking time. Free, instant and private: nothing leaves your browser.',
    h1: 'Word Counter',
    lead: 'Paste or type text to see its word, character, sentence and paragraph counts, plus how long it takes to read aloud.',
    about:
      'The counter treats a word as a run of letters or digits, so "don\'t" and "well-known" each count once and a dash on its own does not count at all. Characters are shown with and without spaces, because essay limits and social posts differ on that. Reading time assumes 238 words a minute, an average for adults reading silently, and speaking time assumes 150.',
    steps: ['Paste or type your text into the box.', 'Read the counts as they update.', 'Edit the text until you reach the length you need.'],
    faq: [
      {
        question: 'How does the word counter decide what a word is?',
        answer:
          'It counts each run of letters or digits as one word, and keeps apostrophes and hyphens inside it. "Mother-in-law" is one word, and a lone "-" is none.',
      },
      {
        question: 'Do the character counts include spaces?',
        answer: 'Both are shown: the total with spaces, and a second count without any whitespace. Check which one your limit uses before you trim.',
      },
      {
        question: 'How is the reading time worked out?',
        answer:
          'The word count is divided by 238, an average silent reading speed for adults. Technical text and second-language readers are usually slower, so treat it as a guide.',
      },
      {
        question: 'Is my text saved or sent anywhere?',
        answer: 'No. The counting runs in your browser tab, and closing or reloading the page clears the text.',
      },
      {
        question: 'Does it work with other languages?',
        answer:
          'It counts words in any script that separates words with spaces. Chinese, Japanese and Thai are written without spaces, so use the character count for those.',
      },
    ],
    fields: [INPUT],
    run: (v) => {
      const t = v.text;
      const w = words(t).length;
      return [
        stats(
          ['Words', n(w)],
          ['Characters', n([...t].length)],
          ['Characters without spaces', n([...t.replace(/\s/g, '')].length)],
          ['Sentences', n(sentences(t).length)],
          ['Paragraphs', n(paragraphs(t).length)],
          ['Reading time', mins(w, 238)],
          ['Speaking time', mins(w, 150)],
        ),
      ];
    },
    wave: 1,
    keywords: ['count words', 'words count', 'essay length'],
    related: ['character-counter', 'reading-time', 'sentence-counter', 'text-analyzer'],
    checks: [
      { includes: ['Words: 29', 'Sentences: 4', 'Paragraphs: 2'] },
      { values: { text: "Don't stop well-known - ok" }, includes: ['Words: 4', 'Characters: 26'] },
      { values: { text: '' }, includes: ['Words: 0', 'Reading time: 0 sec'] },
    ],
  },
  {
    slug: 'character-counter',
    group: 'text',
    name: 'Character Counter',
    title: 'Character Counter: Count Characters With and Without Spaces',
    metaDescription: 'Count characters with and without spaces, check a text against a limit such as 280 or 160, and see how many are left. Free and private.',
    h1: 'Character Counter',
    lead: 'Count the characters in your text and see how many are left before a limit such as a post, a meta description or an SMS.',
    about:
      'Pick a limit and the counter shows how many characters remain, or by how many you are over. Emoji and accented letters count as one character each, the way most platforms count them, though a few services weigh some symbols as two. Common limits are 280 for a post, 160 for one SMS, about 160 for a meta description and about 60 for a title tag.',
    steps: [
      'Type or paste your text.',
      'Choose the limit you are writing for, or enter your own.',
      'Trim or extend until the remaining count is zero or above.',
    ],
    faq: [
      {
        question: 'Do spaces and line breaks count as characters?',
        answer:
          'Yes in the main total. The "without spaces" figure removes every space, tab and line break so you can compare it with limits that ignore them.',
      },
      {
        question: 'Why does my platform show a different number?',
        answer:
          'Some services count links as a fixed length, weigh certain emoji as two, or measure in bytes. This tool counts what you see, one character per symbol.',
      },
      {
        question: 'How long should a meta description be?',
        answer: 'Search engines show roughly 150 to 160 characters on desktop and less on a phone. Stay near 155 and put the key point first.',
      },
      {
        question: 'Is one emoji one character?',
        answer: 'It is shown as one. Behind the scenes some emoji are several code points joined together, which is why a few platforms count them as two.',
      },
    ],
    fields: [
      f.area('text', 'Your text', 'Free calculators and tools that show their working.', { rows: 6 }),
      f.num('limit', 'Character limit', 160, { min: 1, max: 1000000 }),
    ],
    run: (v) => {
      const total = [...v.text].length;
      const limit = Math.max(1, Math.floor(Number(v.limit) || 0));
      const left = limit - total;
      return [
        stats(
          ['Characters', n(total)],
          ['Without spaces', n([...v.text.replace(/\s/g, '')].length)],
          ['Limit', n(limit)],
          [left >= 0 ? 'Left' : 'Over by', n(Math.abs(left))],
        ),
        msg(left >= 0 ? 'ok' : 'error', left >= 0 ? 'Within the limit.' : 'Over the limit.'),
      ];
    },
    wave: 1,
    related: ['word-counter', 'line-counter', 'reading-time'],
    checks: [{ includes: ['Characters: 51', 'Left: 109'] }, { values: { text: 'abcdef', limit: '4' }, includes: ['Over by: 2', 'Over the limit.'] }],
  },
  {
    slug: 'line-counter',
    group: 'text',
    name: 'Line Counter',
    title: 'Line Counter: Count Lines in Text, Including Blank Lines',
    metaDescription: 'Count the lines in any text, with and without blank lines, and find the longest line. Free, private and instant.',
    h1: 'Line Counter',
    lead: 'Count how many lines your text has, how many are blank, and which line is the longest.',
    about:
      'Lines are split on line breaks, whatever system wrote them. A final line break does not add an empty line, so a file that ends with a newline is not counted one too high. Blank means empty or only spaces, and the longest line is measured in characters.',
    steps: [
      'Paste your text or a list.',
      'Read the total, the blank and the non-blank counts.',
      'Use the longest line to spot a pasted paragraph or a bad wrap.',
    ],
    faq: [
      {
        question: 'Does a trailing line break add a line?',
        answer: 'No. A text that ends with a line break has the same count as one that does not, which matches how most editors report line numbers.',
      },
      {
        question: 'What counts as a blank line?',
        answer: 'A line with nothing on it, or only spaces and tabs. They are listed separately so you can see how many real lines you have.',
      },
      {
        question: 'Will Windows and Mac line endings both work?',
        answer: 'Yes. Carriage-return and line-feed endings are treated the same, so pasted text from any system counts correctly.',
      },
      {
        question: 'Can I count lines in a very large file?',
        answer: 'Paste it in if it fits your browser. A few hundred thousand lines count in an instant, but the text box itself may get slow to edit.',
      },
    ],
    fields: [f.area('text', 'Your text', 'first line\nsecond line\n\nfourth line, which is longer\n', { rows: 8 })],
    run: (v) => {
      if (v.text === '') return [stats(['Lines', '0'], ['Blank lines', '0'], ['Lines with text', '0'], ['Longest line', '0 characters'])];
      const lines = v.text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
      const blank = lines.filter((l) => l.trim() === '').length;
      const longest = lines.reduce((m, l) => Math.max(m, [...l].length), 0);
      return [
        stats(
          ['Lines', n(lines.length)],
          ['Blank lines', n(blank)],
          ['Lines with text', n(lines.length - blank)],
          ['Longest line', `${n(longest)} characters`],
        ),
      ];
    },
    related: ['word-counter', 'remove-empty-lines', 'line-numbers'],
    checks: [{ includes: ['Lines: 4', 'Blank lines: 1', 'Longest line: 28 characters'] }, { values: { text: '' }, includes: ['Lines: 0'] }],
  },
  {
    slug: 'sentence-counter',
    group: 'text',
    name: 'Sentence Counter',
    title: 'Sentence Counter: Count Sentences and Average Length',
    metaDescription: 'Count the sentences in your text and see the average and longest sentence length in words. Free, private, no sign-up.',
    h1: 'Sentence Counter',
    lead: 'Count the sentences in a text and see how long they run, so you can tighten long ones.',
    about:
      'A sentence ends at a full stop, question mark or exclamation mark followed by a space or the end of the text, so a decimal such as 3.14 in the middle of a line is not split. Average length helps with readability: most plain-English guides suggest 15 to 20 words on average.',
    steps: ['Paste your writing.', 'Check the sentence count and the average length.', 'Split any sentence that runs past about 30 words.'],
    faq: [
      {
        question: 'How does it find the end of a sentence?',
        answer: 'It looks for a full stop, question mark or exclamation mark followed by a space or the end of the text. A decimal such as 3.14 is left whole.',
      },
      {
        question: 'What is a good average sentence length?',
        answer: 'Plain-English guidance usually aims for 15 to 20 words on average, with a mix of short and long. Over 25 on average tends to read as heavy.',
      },
      {
        question: 'Why might the count differ from a word processor?',
        answer:
          'Abbreviations such as "Dr. Smith" can make a tool count an extra sentence. This one only splits when a space or the end of the text follows the mark.',
      },
      {
        question: 'Does a heading count as a sentence?',
        answer:
          'A line with no ending mark is joined to the next text until a mark is found, so a heading may merge with the line below it. Add a full stop or remove headings first.',
      },
    ],
    fields: [INPUT],
    run: (v) => {
      const ss = sentences(v.text);
      const lens = ss.map((s) => words(s).length);
      const avg = lens.length ? lens.reduce((a, b) => a + b, 0) / lens.length : 0;
      return [
        stats(
          ['Sentences', n(ss.length)],
          ['Average length', `${avg.toFixed(1)} words`],
          ['Longest', `${Math.max(0, ...lens)} words`],
          ['Shortest', `${lens.length ? Math.min(...lens) : 0} words`],
        ),
      ];
    },
    related: ['word-counter', 'paragraph-counter', 'text-analyzer'],
    checks: [
      { includes: ['Sentences: 4', 'Longest: 10 words', 'Shortest: 4 words'] },
      { values: { text: 'Pi is 3.14 today. Yes!' }, includes: ['Sentences: 2', 'Longest: 4 words'] },
    ],
  },
  {
    slug: 'paragraph-counter',
    group: 'text',
    name: 'Paragraph Counter',
    title: 'Paragraph Counter: Count Paragraphs and Their Length',
    metaDescription: 'Count the paragraphs in a text and see the words in each one. Free, private and instant, with nothing uploaded.',
    h1: 'Paragraph Counter',
    lead: 'Count the paragraphs in your text and see how many words each one has.',
    about:
      'A paragraph is a block of text separated from the next by at least one blank line. The table lists each one with its word count, so a paragraph that is far longer than the rest stands out. Single line breaks inside a block do not start a new paragraph.',
    steps: [
      'Paste your text with blank lines between paragraphs.',
      'Read the paragraph count.',
      'Check the table for any block that is much longer than the others.',
    ],
    faq: [
      {
        question: 'What starts a new paragraph?',
        answer: 'A blank line. A single line break inside a block is treated as part of the same paragraph, as it is in most writing tools.',
      },
      {
        question: 'Why does my text show one paragraph?',
        answer: 'It probably has single line breaks only. Add a blank line between blocks and the count will rise.',
      },
      {
        question: 'How long should a paragraph be?',
        answer: 'On the web, three to five lines is easy to scan. Long academic paragraphs of 150 words or more are fine on paper but tire readers on a phone.',
      },
      {
        question: 'Are headings counted?',
        answer: 'A heading on its own between blank lines counts as a one-line paragraph. Remove headings first if you want body text only.',
      },
    ],
    fields: [INPUT],
    run: (v) => {
      const ps = paragraphs(v.text);
      return [
        stats(['Paragraphs', n(ps.length)], ['Words', n(words(v.text).length)]),
        { kind: 'table', head: ['#', 'Words', 'Starts with'], rows: ps.map((p, i) => [String(i + 1), String(words(p).length), p.trim().slice(0, 40)]) },
      ];
    },
    related: ['sentence-counter', 'word-counter', 'line-counter'],
    checks: [{ includes: ['Paragraphs: 2', '1\t13\tThe quick brown fox jumps over the lazy'] }],
  },
  {
    slug: 'reading-time',
    group: 'text',
    name: 'Reading Time Calculator',
    title: 'Reading Time Calculator: How Long Will It Take to Read?',
    metaDescription: 'Work out how long a text takes to read silently or aloud from its word count, at the speed you choose. Free and private.',
    h1: 'Reading Time Calculator',
    lead: 'Paste text to see how long it takes to read, at an average speed or your own.',
    about:
      'Reading time is the word count divided by a words-per-minute speed. Adults average about 238 words a minute when reading silently and 150 aloud. Slow it down for dense or technical writing and for readers who are learning the language, and speed it up for skimming.',
    steps: [
      'Paste your text.',
      'Set the speed, or keep the average of 238 words a minute.',
      'Read the time and round it up for the "min read" label on a post.',
    ],
    faq: [
      {
        question: 'What reading speed does it use?',
        answer: '238 words a minute for silent reading, a commonly cited average for adults, and 150 for reading aloud. You can change the speed.',
      },
      {
        question: 'How do blogs show "5 min read"?',
        answer: 'They divide the word count by a speed between 200 and 250 and round up. Use the same speed here to match what your readers will see.',
      },
      {
        question: 'Does it count images or code blocks?',
        answer: 'No. Only the words you paste are counted, so add a little time if the page has long code samples or figures.',
      },
      {
        question: 'Why is my own speed different?',
        answer: 'Speed depends on the text, the screen and the reader. Time yourself on a short passage and enter that number to get a better estimate.',
      },
    ],
    fields: [INPUT, f.num('wpm', 'Reading speed (words per minute)', 238, { min: 50, max: 1000 })],
    run: (v) => {
      const w = words(v.text).length;
      const wpm = Math.max(50, Number(v.wpm) || 238);
      const fmt = (s: number): string => (s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min ${s % 60} sec`);
      return [
        stats(
          ['Words', n(w)],
          ['Reading time', fmt(Math.round((w / wpm) * 60))],
          ['Rounded up', `${Math.max(1, Math.ceil(w / wpm))} min read`],
          ['Reading aloud (150 wpm)', fmt(Math.round((w / 150) * 60))],
        ),
      ];
    },
    related: ['word-counter', 'character-counter'],
    checks: [
      { includes: ['Words: 29', 'Reading time: 7 sec', 'Rounded up: 1 min read'] },
      { values: { text: 'word '.repeat(476), wpm: '238' }, includes: ['Reading time: 2 min 0 sec', 'Rounded up: 2 min read'] },
    ],
  },
  {
    slug: 'text-analyzer',
    group: 'text',
    name: 'Text Analyzer',
    title: 'Text Analyzer: Word Frequency, Readability and Averages',
    metaDescription: 'Analyse your text for word frequency, average word and sentence length and a readability score. Free, private and instant.',
    h1: 'Text Analyzer',
    lead: 'See your most-used words, average lengths and a Flesch reading ease score for any text.',
    about:
      'The analyser lists the words you use most, ignoring very common ones such as "the" and "and", so repeated key words stand out. The reading ease score uses the Flesch formula, 206.835 minus 1.015 times the words per sentence minus 84.6 times the syllables per word; higher is easier, and 60 to 70 is plain English. Syllables are estimated by counting vowel groups, which is close enough for English prose.',
    steps: [
      'Paste your text.',
      'Read the averages and the reading ease score.',
      'Check the top words for repetition and rewrite where a word appears too often.',
    ],
    faq: [
      {
        question: 'What does the Flesch reading ease score mean?',
        answer: '90 and above is very easy, 60 to 70 is plain English, 30 to 50 is hard and below 30 is very hard. Most web copy aims for 60 or higher.',
      },
      {
        question: 'Which words are left out of the frequency list?',
        answer: 'A short list of very common English words such as "the", "and" and "of". Everything else is counted, ignoring capital letters.',
      },
      {
        question: 'How accurate is the syllable count?',
        answer:
          'It is an estimate based on vowel groups and works well for typical English. Unusual words and names can be off by one, which barely moves the score.',
      },
      {
        question: 'Can I use it for other languages?',
        answer: 'The counts work for any language that uses spaces. The reading score is designed for English and will not be meaningful for other languages.',
      },
    ],
    fields: [INPUT],
    run: (v) => {
      const ws = words(v.text);
      const ss = sentences(v.text);
      const stop = new Set('the a an and or of to in is it that for on with as at by be this are was were from'.split(' '));
      const freq = new Map<string, number>();
      for (const w of ws.map((x) => x.toLowerCase())) if (!stop.has(w)) freq.set(w, (freq.get(w) ?? 0) + 1);
      const top = [...freq].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 8);
      const syl = (w: string): number =>
        Math.max(
          1,
          (
            w
              .toLowerCase()
              .replace(/e$/, '')
              .match(/[aeiouy]+/g) ?? []
          ).length,
        );
      const totalSyl = ws.reduce((a, w) => a + syl(w), 0);
      const wps = ss.length ? ws.length / ss.length : 0;
      const spw = ws.length ? totalSyl / ws.length : 0;
      const score = ws.length && ss.length ? 206.835 - 1.015 * wps - 84.6 * spw : 0;
      const avgLen = ws.length ? ws.reduce((a, w) => a + [...w].length, 0) / ws.length : 0;
      return [
        stats(
          ['Words', n(ws.length)],
          ['Unique words', n(new Set(ws.map((w) => w.toLowerCase())).size)],
          ['Average word length', avgLen.toFixed(1)],
          ['Words per sentence', wps.toFixed(1)],
          ['Reading ease', score.toFixed(1)],
        ),
        { kind: 'table', head: ['Word', 'Times'], rows: top.map(([w, c]) => [w, String(c)]) },
      ];
    },
    related: ['word-counter', 'sentence-counter', 'duplicate-word-finder'],
    checks: [
      { includes: ['Words: 29', 'Words per sentence: 7.3', 'fox\t2'] },
      { values: { text: 'Go go go. Stop now.' }, includes: ['Words: 5', 'Unique words: 3', 'go\t3'] },
    ],
  },
  {
    slug: 'duplicate-word-finder',
    group: 'text',
    name: 'Duplicate Word Finder',
    title: 'Duplicate Word Finder: Find Repeated Words in Text',
    metaDescription: 'Find words you repeat in a text and see how many times each appears. Optionally catch the same word twice in a row. Free and private.',
    h1: 'Duplicate Word Finder',
    lead: 'Find the words that appear more than once in your text, and catch accidental doubles like "the the".',
    about:
      'Words are compared ignoring capital letters, and the list shows each repeated word with its count, most frequent first. The doubled-word check looks for the same word twice in a row, a typo that spell checkers often miss. Set a minimum length to skip short words such as "a" and "of".',
    steps: [
      'Paste your writing.',
      'Set the minimum word length to skip little words.',
      'Replace repeated words with a variety, and fix any doubled word shown.',
    ],
    faq: [
      { question: 'Does capitalisation matter?', answer: 'No. "Fox" and "fox" are the same word here, so you see the true count.' },
      {
        question: 'What is a doubled word?',
        answer: 'The same word typed twice in a row, such as "the the". It is a very common slip that is easy to read past.',
      },
      {
        question: 'Why skip short words?',
        answer: 'Words such as "a", "of" and "to" repeat in every text and bury the useful results. A minimum length of 4 shows the content words.',
      },
      {
        question: 'Is repeating a word always bad?',
        answer: 'No. Repeating a key term helps clarity and search engines. Look for repeats of descriptive words that you could swap for a better one.',
      },
    ],
    fields: [
      f.area('text', 'Your text', 'The the plan was to finish the report. The report was long, and the team said the plan was risky.', { rows: 6 }),
      f.num('min', 'Minimum word length', 3, { min: 1, max: 20 }),
    ],
    run: (v) => {
      const min = Math.max(1, Number(v.min) || 1);
      const ws = words(v.text).map((w) => w.toLowerCase());
      const freq = new Map<string, number>();
      for (const w of ws) if ([...w].length >= min) freq.set(w, (freq.get(w) ?? 0) + 1);
      const reps = [...freq].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      const doubled = ws.filter((w, i) => i > 0 && w === ws[i - 1]);
      return [
        stats(['Repeated words', n(reps.length)], ['Doubled in a row', n(doubled.length)]),
        { kind: 'table', head: ['Word', 'Times'], rows: reps.map(([w, c]) => [w, String(c)]) },
        ...(doubled.length ? [msg('info', `Doubled: ${[...new Set(doubled)].join(', ')}`)] : []),
      ];
    },
    related: ['repeated-phrase-finder', 'text-analyzer', 'word-counter'],
    checks: [
      { includes: ['the\t6', 'was\t3', 'Doubled in a row: 1', 'Doubled: the'] },
      { values: { text: 'one two three', min: '1' }, includes: ['Repeated words: 0'] },
    ],
  },
  {
    slug: 'repeated-phrase-finder',
    group: 'text',
    name: 'Repeated Phrase Finder',
    title: 'Repeated Phrase Finder: Spot Phrases You Overuse',
    metaDescription: 'Find phrases of two to six words that repeat in your text, with counts. Spot overused wording quickly. Free and private.',
    h1: 'Repeated Phrase Finder',
    lead: 'Find phrases of two or more words that appear again and again in your writing.',
    about:
      'The tool slides a window of your chosen length across the text and counts every phrase it sees, ignoring capital letters and punctuation. Phrases that occur at least twice are listed, most frequent first. It is useful for catching tics such as "in order to" or "it is important to" in long drafts.',
    steps: ['Paste your draft.', 'Choose the phrase length, from two to six words.', 'Rewrite the phrases that appear far more often than they should.'],
    faq: [
      {
        question: 'What phrase length should I try?',
        answer: 'Start with three words, which finds most verbal tics. Use two for common pairs and five or more to find copied sentences.',
      },
      {
        question: 'Does punctuation break a phrase?',
        answer: 'The text is reduced to words first, so a comma or full stop does not split a phrase. Phrases can therefore run across sentence boundaries.',
      },
      {
        question: 'Can it find plagiarism?',
        answer: 'It only compares a text with itself. A long repeated phrase can show copy-and-paste inside one document, but it cannot check other sources.',
      },
      { question: 'Why are no phrases shown?', answer: 'Nothing repeats at that length. Try a shorter phrase length or paste a longer text.' },
    ],
    fields: [
      f.area('text', 'Your text', 'It is important to plan. It is important to test. We plan the work, and we plan the review.', { rows: 6 }),
      f.num('len', 'Words per phrase', 3, { min: 2, max: 6 }),
    ],
    run: (v) => {
      const len = Math.min(6, Math.max(2, Math.floor(Number(v.len) || 3)));
      const ws = words(v.text).map((w) => w.toLowerCase());
      const freq = new Map<string, number>();
      for (let i = 0; i + len <= ws.length; i++) {
        const p = ws.slice(i, i + len).join(' ');
        freq.set(p, (freq.get(p) ?? 0) + 1);
      }
      const reps = [...freq].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      return [
        stats(['Repeated phrases', n(reps.length)]),
        { kind: 'table', head: ['Phrase', 'Times'], rows: reps.slice(0, 50).map(([p, c]) => [p, String(c)]) },
      ];
    },
    related: ['duplicate-word-finder', 'text-analyzer'],
    checks: [
      { includes: ['Repeated phrases: 3', 'it is important\t2', 'is important to\t2', 'we plan the\t2'] },
      { values: { text: 'a b c d' }, includes: ['Repeated phrases: 0'] },
    ],
  },
  {
    slug: 'case-converter',
    group: 'text',
    name: 'Case Converter',
    title: 'Case Converter: UPPER, lower, Title, Sentence and More',
    metaDescription:
      'Convert text to uppercase, lowercase, title case, sentence case, camelCase, snake_case, kebab-case and more in one click. Free and private.',
    h1: 'Case Converter',
    lead: 'Change text between upper case, lower case, title case, sentence case and the common programming cases.',
    about:
      'Pick a style and every line of your text is converted. Title case keeps small words such as "of" and "the" lower except at the start. The programming styles split your words on spaces, hyphens, underscores and capital letters first, so "myVariable_name" and "my variable name" both become the same thing in whichever style you choose.',
    steps: ['Type or paste your text.', 'Choose the case you want.', 'Copy the result.'],
    faq: [
      {
        question: 'What is the difference between title case and sentence case?',
        answer:
          'Title case capitalises the main words of a heading, "The Lord of the Rings". Sentence case capitalises only the first word and proper starts, like normal writing.',
      },
      {
        question: 'Which small words does title case leave lower?',
        answer: 'Short articles, conjunctions and prepositions such as a, an, the, and, but, of, in, on and to, except when they are the first word.',
      },
      {
        question: 'What are camelCase and snake_case for?',
        answer:
          'They are naming styles in programming. camelCase is common in JavaScript, snake_case in Python and databases, and kebab-case in CSS and web addresses.',
      },
      {
        question: 'Does it change several lines at once?',
        answer: 'Yes. Each line is converted on its own, so you can paste a list of names or variables and convert them all together.',
      },
    ],
    fields: [
      f.area('text', 'Text to convert', 'the quick brown fox jumps over the lazy dog', { rows: 4 }),
      f.select('style', 'Style', 'title', [
        ['upper', 'UPPER CASE'],
        ['lower', 'lower case'],
        ['title', 'Title Case'],
        ['sentence', 'Sentence case'],
        ['camel', 'camelCase'],
        ['pascal', 'PascalCase'],
        ['snake', 'snake_case'],
        ['kebab', 'kebab-case'],
        ['constant', 'CONSTANT_CASE'],
      ]),
    ],
    run: (v) => {
      const fns: Record<string, (s: string) => string> = {
        upper: (s) => s.toUpperCase(),
        lower: (s) => s.toLowerCase(),
        title: titleCase,
        sentence: sentenceCase,
        camel: camelCase,
        pascal: pascalCase,
        snake: snakeCase,
        kebab: kebabCase,
        constant: constantCase,
      };
      return perLine(fns[v.style] ?? ((s: string) => s))(v);
    },
    wave: 1,
    keywords: ['uppercase', 'lowercase', 'capitalize'],
    related: ['uppercase', 'lowercase', 'title-case', 'sentence-case', 'camel-case', 'snake-case'],
    checks: [
      { includes: ['The Quick Brown Fox Jumps Over the Lazy Dog'] },
      { values: { style: 'snake' }, includes: ['the_quick_brown_fox_jumps_over_the_lazy_dog'] },
      { values: { style: 'upper' }, includes: ['THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG'] },
      { values: { text: 'myVariable_name here', style: 'kebab' }, includes: ['my-variable-name-here'] },
    ],
  },
  caseTool(
    'uppercase',
    'UPPERCASE',
    (s) => s.toUpperCase(),
    'make this loud',
    {
      metaDescription: 'Convert any text to UPPERCASE letters instantly. Handles accents and several lines at once. Free and private.',
      lead: 'Turn all the letters in your text into capitals.',
      about:
        'Every letter becomes a capital, including accented ones, so "café" becomes "CAFÉ". Numbers, spaces and punctuation stay as they are, and line breaks are kept. Some letters change length: the German sharp s becomes SS. Use it for short labels, warnings and headings that need to stand out.',
      steps: ['Paste your text.', 'The upper-case version appears at once.', 'Copy it.'],
      faq: [
        { question: 'Does it change accented letters?', answer: 'Yes. Accented letters become their capital forms, so é becomes É and ü becomes Ü.' },
        { question: 'What happens to the German ß?', answer: 'It becomes SS, which is how JavaScript and most systems capitalise it.' },
        {
          question: 'Is all-capitals text harder to read?',
          answer: 'Yes. Capitals remove the word shapes that help us read quickly, so use them for short labels, not paragraphs.',
        },
        { question: 'Can I convert many lines at once?', answer: 'Yes. Every line is converted and the line breaks are kept.' },
      ],
    },
    'MAKE THIS LOUD',
    ['capital letters', 'all caps'],
  ),
  caseTool(
    'lowercase',
    'lowercase',
    (s) => s.toLowerCase(),
    'QUIET DOWN, PLEASE',
    {
      metaDescription: 'Convert any text to lowercase letters instantly. Handles accents and several lines at once. Free and private.',
      lead: 'Turn every letter in your text into a small letter.',
      about:
        'Every capital becomes its small form, so "Hello WORLD" becomes "hello world". Numbers and punctuation do not change, and line breaks are kept. It is handy for cleaning shouted text, normalising email addresses and tags, and preparing words for comparison.',
      steps: ['Paste your text.', 'The lower-case version appears at once.', 'Copy it.'],
      faq: [
        {
          question: 'Why would I lower-case an email address?',
          answer: 'The domain part is not case sensitive and the name part nearly never is, so lower-casing makes lists easier to compare and de-duplicate.',
        },
        { question: 'Does it affect numbers or symbols?', answer: 'No. Only letters change. Digits, spaces and punctuation stay exactly as typed.' },
        {
          question: 'Does it work on accented capitals?',
          answer: 'Yes. Accented capitals such as É and Ü become é and ü, so names with accents compare correctly afterwards.',
        },
        {
          question: 'Is the conversion reversible?',
          answer: 'No. Once capitals are gone you cannot tell where they were, so keep the original text if you may need it.',
        },
      ],
    },
    'quiet down, please',
    ['small letters'],
  ),
  caseTool(
    'title-case',
    'Title Case',
    titleCase,
    'a tale of two cities and the story of a river',
    {
      metaDescription: 'Convert text to Title Case, keeping small words such as of, the and and in lower case. Free, private and instant.',
      lead: 'Capitalise the main words of a heading or a title.',
      about:
        'The first word and every main word start with a capital. Short articles, conjunctions and prepositions stay lower, as most style guides recommend, except at the start. Style guides differ on small details, so check yours for words such as "is" or "from".',
      steps: ['Paste your heading or headings, one per line.', 'The title-cased version appears.', 'Copy it and check any proper names.'],
      faq: [
        {
          question: 'Which words stay lower case?',
          answer: 'a, an, and, as, at, but, by, for, in, nor, of, on, or, the, to, up and via, unless they open the title.',
        },
        {
          question: 'Does it keep acronyms in capitals?',
          answer: 'No. It lowercases the rest of each word, so "NASA" becomes "Nasa". Fix acronyms by hand afterwards.',
        },
        {
          question: 'Do all style guides agree?',
          answer: 'No. AP, Chicago and APA differ on which short words to capitalise. This follows the common short list above.',
        },
        {
          question: 'Can I paste a list?',
          answer: 'Yes. Each line is treated as its own title, so you can paste a whole list of headings and convert them together.',
        },
      ],
    },
    'A Tale of Two Cities and the Story of a River',
    ['headline case'],
  ),
  caseTool(
    'sentence-case',
    'Sentence case',
    sentenceCase,
    'THIS IS SHOUTED. and this is not! what about i?',
    {
      metaDescription: 'Convert text to sentence case: a capital at the start of each sentence and lower case elsewhere. Free and private.',
      lead: 'Capitalise only the first letter of each sentence.',
      about:
        'The whole text is lowercased, then the first letter after a full stop, question mark, exclamation mark or line break is capitalised, and a lone "i" becomes "I". It is the quickest way to fix text typed in capitals. Proper names are lowercased too, so re-capitalise them afterwards.',
      steps: ['Paste your text.', 'Read the converted version.', 'Re-capitalise any names and acronyms.'],
      faq: [
        {
          question: 'What starts a new sentence?',
          answer: 'The start of the text, a line break, or a full stop, question mark or exclamation mark followed by a space.',
        },
        {
          question: 'Will it keep names capitalised?',
          answer: 'No. It cannot know which words are names, so it lowercases them. Fix names and acronyms by hand.',
        },
        { question: 'What about the word "I"?', answer: 'A standalone "i" is changed to "I". Other pronouns follow the normal rules.' },
        {
          question: 'Why use sentence case for headings?',
          answer: 'Many modern style guides prefer it for headings because it reads more naturally and avoids debates about which words to capitalise.',
        },
      ],
    },
    'This is shouted. And this is not! What about I?',
    ['fix caps lock'],
  ),
  caseTool(
    'camel-case',
    'camelCase',
    camelCase,
    'user account balance',
    {
      metaDescription: 'Convert text or identifiers to camelCase for JavaScript, Java and Swift variable names. Free, private and instant.',
      lead: 'Join words into a camelCase name, with the first word lower case.',
      about:
        'Words are found by splitting on spaces, hyphens, underscores and capital letters, then joined with each word after the first capitalised: "user account balance" becomes "userAccountBalance". It is the usual style for variables and functions in JavaScript, Java and Swift.',
      steps: ['Type the words or paste an identifier in any style.', 'Read the camelCase name.', 'Copy it into your code.'],
      faq: [
        {
          question: 'What is camelCase used for?',
          answer: 'Variable and function names in JavaScript, TypeScript, Java, Swift and many others. Classes usually use PascalCase instead.',
        },
        {
          question: 'Is it different from PascalCase?',
          answer: 'Only the first letter. camelCase starts lower case, userName, and PascalCase starts upper case, UserName.',
        },
        {
          question: 'How are acronyms handled?',
          answer: 'They are treated as words, so "HTTP response" becomes "httpResponse". Many teams prefer that to "HTTPResponse".',
        },
        {
          question: 'Can it convert snake_case?',
          answer: 'Yes. Underscores, hyphens and spaces are all split first, so "user_account_balance" becomes "userAccountBalance".',
        },
      ],
    },
    'userAccountBalance',
    ['variable name'],
  ),
  caseTool(
    'pascal-case',
    'PascalCase',
    pascalCase,
    'shopping cart item',
    {
      metaDescription: 'Convert text or identifiers to PascalCase for class and type names in C#, Java, TypeScript and Go. Free and private.',
      lead: 'Join words into a PascalCase name, with every word capitalised.',
      about:
        'Each word starts with a capital and the words are joined with nothing between them: "shopping cart item" becomes "ShoppingCartItem". It is the common style for class, type and component names in C#, Java, TypeScript, Go and React.',
      steps: ['Type the words or paste an identifier.', 'Read the PascalCase name.', 'Copy it.'],
      faq: [
        {
          question: 'Where is PascalCase used?',
          answer: 'For classes, interfaces, types and React components in most languages, and for public names in C# and Go.',
        },
        {
          question: 'Why is it called Pascal case?',
          answer: 'The Pascal programming language popularised it for identifiers. It is also called upper camel case.',
        },
        { question: 'Does it keep numbers?', answer: 'Yes. Digits stay in place as part of the word they touch, so "item 2 list" becomes "Item2List".' },
        { question: 'What happens to punctuation?', answer: 'Punctuation is treated as a separator and removed, so only letters and digits remain.' },
      ],
    },
    'ShoppingCartItem',
  ),
  caseTool(
    'snake-case',
    'snake_case',
    snakeCase,
    'Customer Order Total',
    {
      metaDescription: 'Convert text or identifiers to snake_case for Python variables, database columns and file names. Free and private.',
      lead: 'Join the words of any phrase with underscores, in lower case, to make a snake_case name.',
      about:
        'Words are split on spaces, hyphens, dots and capital letters, lowercased and joined with underscores: "Customer Order Total" becomes "customer_order_total". It is the usual style for Python variables and functions, Ruby, Rust and SQL column names.',
      steps: ['Type the words or paste an identifier in any style.', 'Read the snake_case name.', 'Copy it.'],
      faq: [
        {
          question: 'Where is snake_case used?',
          answer: 'Python, Ruby and Rust code, and SQL table and column names. It is also common in file names that must avoid spaces.',
        },
        {
          question: 'What is the difference from CONSTANT_CASE?',
          answer: 'The same shape in capitals. snake_case is for ordinary names, and CONSTANT_CASE is for fixed values.',
        },
        {
          question: 'Can it convert camelCase?',
          answer: 'Yes. A capital letter inside a word starts a new word, so "customerOrderTotal" becomes "customer_order_total".',
        },
        { question: 'Are digits kept?', answer: 'Yes. They stay attached to the word they follow, with no extra underscore added.' },
      ],
    },
    'customer_order_total',
    ['python variable'],
  ),
  caseTool(
    'kebab-case',
    'kebab-case',
    kebabCase,
    'My First Blog Post',
    {
      metaDescription: 'Convert text or identifiers to kebab-case for URLs, CSS classes and file names. Free, private and instant.',
      lead: 'Join the words of any phrase with hyphens, in lower case, to make a kebab-case name.',
      about:
        'Words are split, lowercased and joined with hyphens: "My First Blog Post" becomes "my-first-blog-post". Hyphenated names are the norm in web addresses and CSS class names, and search engines read the hyphens as word breaks.',
      steps: ['Type the words or a title.', 'Read the kebab-case result.', 'Copy it into a URL, class name or file name.'],
      faq: [
        {
          question: 'Why are hyphens good in URLs?',
          answer: 'Search engines treat a hyphen as a space between words, while an underscore joins words together, so hyphens are the recommended separator.',
        },
        {
          question: 'Does it remove punctuation?',
          answer: 'Yes. Anything that is not a letter or digit acts as a separator and is dropped, so apostrophes and question marks disappear.',
        },
        { question: 'Is there a slug tool as well?', answer: 'Yes. The slug generator also removes accents and trims the result, which suits web addresses.' },
        {
          question: 'What about capital letters?',
          answer: 'The output is all lower case, and capitals inside the input mark word breaks, so "myBlogPost" becomes "my-blog-post".',
        },
      ],
    },
    'my-first-blog-post',
    ['css class'],
  ),
  caseTool(
    'constant-case',
    'CONSTANT_CASE',
    constantCase,
    'maximum retry count',
    {
      metaDescription: 'Convert text or identifiers to CONSTANT_CASE, upper case with underscores, for constants and environment variables. Free and private.',
      lead: 'Join the words of any phrase with underscores, in capitals, to make a CONSTANT_CASE name.',
      about:
        'Words are split, turned into capitals and joined with underscores: "maximum retry count" becomes "MAXIMUM_RETRY_COUNT". It is the common style for constants in code and for environment variable names, where the capitals signal a value that should not change.',
      steps: ['Type the words or paste a name.', 'Read the CONSTANT_CASE result.', 'Copy it.'],
      faq: [
        {
          question: 'Where is CONSTANT_CASE used?',
          answer: 'For constants in JavaScript, Python, Java and C, and for environment variables such as DATABASE_URL.',
        },
        {
          question: 'Is it the same as SCREAMING_SNAKE_CASE?',
          answer: 'Yes. Both names describe capital letters joined by underscores, and the two terms are used interchangeably.',
        },
        {
          question: 'Can it convert camelCase?',
          answer: 'Yes. A capital letter inside a word starts a new word, so "maxRetryCount" becomes "MAX_RETRY_COUNT".',
        },
        { question: 'Are digits allowed?', answer: 'Yes, but a name should not start with one. Add a letter in front if your language requires it.' },
      ],
    },
    'MAXIMUM_RETRY_COUNT',
    ['env variable'],
  ),
  caseTool(
    'dot-case',
    'dot.case',
    dotCase,
    'app server port',
    {
      metaDescription: 'Convert text or identifiers to dot.case, lower-case words joined by dots, for config keys and package names. Free and private.',
      lead: 'Join the words of any phrase with dots, in lower case, to make a dot.case name.',
      about:
        'Words are split and lowercased, then joined with dots: "app server port" becomes "app.server.port". Dotted names appear in configuration keys, such as Java properties and Spring settings, in log fields and in translation keys.',
      steps: ['Type the words or paste a name.', 'Read the dot.case result.', 'Copy it.'],
      faq: [
        {
          question: 'Where do dotted names appear?',
          answer: 'In Java and Spring property files, logging fields, i18n keys and many settings files, where dots show nesting.',
        },
        {
          question: 'Is a dot different from a hyphen?',
          answer: 'Yes. A dot often means "inside", as in server.port, while a hyphen only joins words. Use the one your system expects.',
        },
        { question: 'Can it convert snake_case?', answer: 'Yes. Underscores are split like spaces, so "app_server_port" becomes "app.server.port".' },
        { question: 'Does it keep capitals?', answer: 'No. The output is lower case, and capitals in the input only mark where a new word begins.' },
      ],
    },
    'app.server.port',
  ),
  caseTool(
    'path-case',
    'path/case',
    pathCase,
    'user profile settings',
    {
      metaDescription: 'Convert text or identifiers to path/case, lower-case words joined by slashes, for routes and folder paths. Free and private.',
      lead: 'Join the words of any phrase with slashes, in lower case, to make a path/case name.',
      about:
        'Words are split and lowercased, then joined with forward slashes: "user profile settings" becomes "user/profile/settings". It is useful for building route paths and nested folder structures from a plain phrase, one line per path.',
      steps: ['Type the words or paste a name.', 'Read the path/case result.', 'Copy it.'],
      faq: [
        { question: 'When would I need path case?', answer: 'To turn a phrase into a nested route or directory path, such as a docs folder per topic.' },
        {
          question: 'Does it add a leading slash?',
          answer: 'No. The result has no slash at the start, so add one yourself if your router or file system expects it.',
        },
        {
          question: 'Are special characters removed?',
          answer: 'Yes. Anything that is not a letter or digit separates words and is dropped, so the result is safe in a path.',
        },
        {
          question: 'Can it handle several lines?',
          answer: 'Yes. Each line becomes its own path, so you can paste a list of phrases and get a list of routes.',
        },
      ],
    },
    'user/profile/settings',
  ),
];
