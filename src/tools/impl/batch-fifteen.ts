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
const GEN = makeTool('generators');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const iso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const parseHex = (s: string): number[] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

export const TEXT_Q = [
  TEXT({
    slug: 'sentence-splitter',
    name: 'Sentence Splitter',
    title: 'Sentence Splitter: Put Each Sentence on Its Own Line',
    desc: 'Split a paragraph into sentences, one per line, breaking after full stops, question marks and exclamation marks. Free, private and instant.',
    lead: 'Paste a paragraph and get each sentence on a line of its own.',
    about:
      'Editing and translating are easier sentence by sentence, and tools that compare text work best with one sentence per line. The tool breaks your text after a full stop, a question mark or an exclamation mark, keeping any closing quote or bracket with the sentence it ends. It cannot tell an abbreviation such as Dr. from the end of a sentence, so check the result when your text has them.',
    steps: ['Paste your paragraph.', 'Read the sentences.', 'Copy them into your editor or translation tool.'],
    faq: [
      [
        'Does it handle abbreviations?',
        'Not perfectly. A full stop after Dr or etc looks like a sentence end, so the line may be split in the wrong place. Join those lines back by hand.',
      ],
      [
        'Where do closing quotes go?',
        'A closing quote or bracket right after the final punctuation stays with its sentence, so the quoted sentence is not left with a stray mark on the next line.',
      ],
      ['What about decimal numbers?', 'A full stop between digits, as in 3.14, is not followed by a space, so it is not treated as the end of a sentence.'],
      [
        'Why split by sentence?',
        'It makes proofreading, comparing versions and translating easier, because each line is a self-contained unit that can be checked by itself.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Hi there. How are you? Fine!', { rows: 5 })],
    run: (v) => {
      const s = (
        v.t
          .replace(/\s+/g, ' ')
          .trim()
          .match(/.+?(?:[.!?]+["'”’)\]]*(?=\s|$)|$)/g) ?? []
      )
        .map((x) => x.trim())
        .filter(Boolean);
      if (!s.length) return [msg('info', 'Paste some text.')];
      return [stats(['Sentences', String(s.length)]), out(s.join('\n'), 'Sentences')];
    },
    checks: [{ includes: ['Sentences: 3', 'Hi there.\nHow are you?\nFine!'] }, { values: { t: 'Pi is 3.14 today. Yes.' }, includes: ['Sentences: 2'] }],
    related: ['sentence-counter', 'sentence-length-analyzer'],
  }),
  TEXT({
    slug: 'capitalize-lines',
    name: 'Capitalize Each Line',
    title: 'Capitalize Each Line: Start Every Line With a Capital Letter',
    desc: 'Make the first letter of every line a capital, with an option to lower-case the rest of each line. Free, private and instant.',
    lead: 'Paste lines and capitalise the first letter of each one.',
    about:
      'Lists copied from notes, spreadsheets and chat often start each line with a small letter. The tool changes the first letter of every line to a capital and leaves the rest as it was, or lowers the rest of the line if you want a uniform look. Spaces at the start of a line are kept in place, and lines that begin with a number or a symbol are left alone until their first letter.',
    steps: ['Paste your lines.', 'Choose whether to lower-case the rest.', 'Copy the result.'],
    faq: [
      [
        'Does it change names in the middle of a line?',
        'Only if you tick the lower-case option, which would turn London into london. Leave it off to keep capitals that are already there.',
      ],
      [
        'What about lines that start with a number?',
        'The first letter after the number is capitalised only if it comes before any other text, otherwise the line is left as it is.',
      ],
      ['Is this the same as title case?', 'No. Title case capitalises most words in a line. This tool changes only the first letter of each line.'],
      ['Are blank lines affected?', 'No. They stay blank, and the other lines keep their order and their spacing.'],
    ],
    fields: [f.area('t', 'Lines', 'hello\nworld', { rows: 5 }), f.check('low', 'Lower-case the rest of each line', false)],
    run: (v) => [
      out(
        v.t
          .split(/\r?\n/)
          .map((l) => l.replace(/^(\s*)(\p{L})(.*)$/u, (_m, a: string, b: string, c: string) => `${a}${b.toUpperCase()}${isOn(v.low) ? c.toLowerCase() : c}`))
          .join('\n'),
        'Result',
      ),
    ],
    checks: [{ includes: ['Hello\nWorld'] }, { values: { t: 'hELLO wORLD', low: 'true' }, includes: ['Hello world'] }],
    related: ['sentence-case-fixer', 'case-converter'],
  }),
  TEXT({
    slug: 'scrabble-score-calculator',
    name: 'Scrabble Score Calculator',
    title: 'Scrabble Score Calculator: Points for a Word',
    desc: 'Work out the tile points of a word in Scrabble using the standard English letter values. Free, private and instant.',
    lead: 'Type a word to see how many points its tiles are worth.',
    about:
      'In Scrabble each letter tile has a points value, from 1 for common letters such as E and A to 10 for the rare Q and Z. The tool adds up the standard English values for the word you type and shows each letter with its points. Premium squares, double and triple letter and word bonuses, and the 50 point bonus for using all seven tiles are not included, because they depend on where the word is placed.',
    steps: ['Type a word.', 'Read the score.', 'Add the board bonuses by hand.'],
    faq: [
      [
        'What are the letter values?',
        'One point for A, E, I, O, U, L, N, S, T and R, two for D and G, three for B, C, M and P, four for F, H, V, W and Y, five for K, eight for J and X, and ten for Q and Z.',
      ],
      [
        'Are bonus squares counted?',
        'No. Letter and word multipliers depend on the squares the word covers, so add them yourself after reading the base score here.',
      ],
      ['What about blank tiles?', 'A question mark is scored as a blank tile worth zero points, which you can use to see the score when a letter is a blank.'],
      [
        'Do other languages use the same values?',
        'No. Each language set has its own values, based on how common the letters are in that language, so these are for the English game only.',
      ],
    ],
    fields: [f.text('w', 'Word', 'QUIZ')],
    run: (v) => {
      const val: Record<string, number> = {};
      const set = (pts: number, ls: string): void => ls.split('').forEach((c) => (val[c] = pts));
      set(1, 'AEIOULNSTR');
      set(2, 'DG');
      set(3, 'BCMP');
      set(4, 'FHVWY');
      set(5, 'K');
      set(8, 'JX');
      set(10, 'QZ');
      const ls = [...v.w.toUpperCase()].filter((c) => /[A-Z?]/.test(c));
      if (!ls.length) return [msg('info', 'Type a word with letters.')];
      return [
        stats(['Score', String(ls.reduce((a, c) => a + (val[c] ?? 0), 0))], ['Letters', String(ls.length)]),
        { kind: 'table', head: ['Letter', 'Points'], rows: ls.map((c) => [c, String(val[c] ?? 0)]) },
      ];
    },
    checks: [
      { includes: ['Score: 22', 'Letters: 4', 'Q\t10', 'U\t1'] },
      { values: { w: 'jazz' }, includes: ['Score: 29'] },
      { values: { w: '123' }, includes: ['Type a word'] },
    ],
    related: ['anagram-checker', 'word-counter'],
  }),
  TEXT({
    slug: 'braille-converter',
    name: 'Braille Converter',
    title: 'Braille Converter: Write Text in Unicode Braille Letters',
    desc: 'Convert English letters to Unicode Braille patterns, for decoration, teaching and design. Free, private and instant.',
    lead: 'Type text and get the matching Braille letters.',
    about:
      'Braille is a system of raised dots, read by touch, with each letter formed from a cell of up to six dots. Unicode has characters for these patterns, so you can show Braille on a screen. The tool converts the 26 letters of the alphabet to the matching uncontracted Braille cells and leaves spaces and other characters as they are. Real Braille documents also use contractions and number signs, which this tool does not apply.',
    steps: ['Type your text.', 'Read the Braille.', 'Copy it where you need it.'],
    faq: [
      [
        'Is this proper Braille for reading by touch?',
        'No. It shows the printed look of the letters on a screen. Tactile Braille needs embossed dots, made on a Braille printer or display.',
      ],
      [
        'Are numbers and punctuation converted?',
        'No. Only letters are converted. Real Braille writes numbers with a number sign before the letters a to j, which this tool does not add.',
      ],
      [
        'What is contracted Braille?',
        'Grade 2 Braille shortens common words and endings into single cells to save space. This tool writes uncontracted, grade 1, letter for letter.',
      ],
      [
        'Can screen readers read the result?',
        'Many read the Braille characters by name, such as dots one, which is not helpful. Give plain text for accessibility, and use Braille for decoration or teaching.',
      ],
    ],
    fields: [f.area('t', 'Text', 'hello', { rows: 3 })],
    run: (v) => {
      const cells = '⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵';
      return [out([...v.t].map((c) => (/[a-z]/i.test(c) ? cells[c.toLowerCase().charCodeAt(0) - 97] : c)).join(''), 'Braille', 3)];
    },
    checks: [{ includes: ['⠓⠑⠇⠇⠕'] }, { values: { t: 'abc' }, includes: ['⠁⠃⠉'] }],
    related: ['morse-code-translator', 'nato-phonetic-alphabet'],
  }),
];

export const DEVELOPER_O = [
  DEV({
    slug: 'hex-dump-viewer',
    name: 'Hex Dump Viewer',
    title: 'Hex Dump Viewer: See the Bytes of a Text in Hex',
    desc: 'Show the UTF-8 bytes of a text as a hex dump, with offsets and a printable-character column. Free, private and instant.',
    lead: 'Type or paste text to see its bytes in a classic hex dump.',
    about:
      'A hex dump lists the bytes of data in hexadecimal, sixteen to a row, with the offset of each row on the left and the printable characters on the right. It is how programmers inspect files, network packets and encodings. The tool encodes your text as UTF-8, the standard on the web, and shows the bytes, so you can see that an accented letter or an emoji takes more than one byte.',
    steps: ['Type or paste your text.', 'Read the rows of bytes.', 'Compare them with what your program produces.'],
    faq: [
      [
        'What is the column on the right?',
        'The ASCII form of the bytes, with a dot for any byte that is not a printable character, such as a control code or part of a multi-byte letter.',
      ],
      [
        'Why does one character take several bytes?',
        'UTF-8 stores plain English letters in one byte but uses two to four bytes for accented letters, symbols and emoji, so the byte count can exceed the character count.',
      ],
      [
        'What is the offset?',
        'The position of the first byte of the row, counted from zero and written in hex, so the second row of a long dump starts at 00000010.',
      ],
      ['Can I dump a file?', 'This tool takes text only. For a file, use a command such as hexdump or xxd on your computer, which give the same layout.'],
    ],
    fields: [f.area('t', 'Text', 'Hello', { rows: 5 })],
    run: (v) => {
      const b = new TextEncoder().encode(v.t);
      if (!b.length) return [msg('info', 'Enter some text.')];
      const rows: string[] = [];
      for (let i = 0; i < b.length; i += 16) {
        const c = [...b.slice(i, i + 16)];
        rows.push(
          `${i.toString(16).padStart(8, '0')}  ${c
            .map((x) => x.toString(16).padStart(2, '0'))
            .join(' ')
            .padEnd(47)}  |${c.map((x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')).join('')}|`,
        );
      }
      return [stats(['Bytes', String(b.length)]), out(rows.join('\n'), 'Hex dump')];
    },
    checks: [{ includes: ['Bytes: 5', '00000000  48 65 6c 6c 6f', '|Hello|'] }, { values: { t: 'é' }, includes: ['Bytes: 2', 'c3 a9'] }],
    related: ['hex-text-converter', 'string-byte-length'],
  }),
  DEV({
    slug: 'zero-pad-numbers',
    name: 'Zero Pad Numbers',
    title: 'Zero Pad Numbers: Add Leading Zeros to a List',
    desc: 'Add leading zeros to numbers so they all have the same width, such as 7 becoming 007. Free, private and instant.',
    lead: 'Paste whole numbers and choose a width to pad them with leading zeros.',
    about:
      'Leading zeros keep numbers sorting correctly as text and make file names and codes line up, so image7 does not come after image10. The tool pads every number in your list with zeros on the left until it reaches the width you set. A number that is already as wide or wider is left alone. Only whole numbers are accepted, since a decimal point or a minus sign would be a part of the width.',
    steps: ['Paste your whole numbers.', 'Enter the width.', 'Copy the padded numbers.'],
    faq: [
      [
        'Why pad numbers in file names?',
        'Computers often sort names letter by letter, so 10 comes before 2. With leading zeros, 02 comes before 10, and the order matches the numbers.',
      ],
      ['What happens to numbers wider than the width?', 'They are left as they are. Padding never cuts digits off, so the width is a minimum, not a limit.'],
      [
        'Does it handle negative numbers?',
        'No. Pad the digits first and add the sign yourself, because the position of the sign in a fixed-width number depends on your format.',
      ],
      [
        'How do I pad in code?',
        'Most languages have a function for it, such as padStart in JavaScript, zfill in Python or a format string with a zero flag in C.',
      ],
    ],
    fields: [f.area('n', 'Whole numbers', '1 22 333', { rows: 3 }), f.num('w', 'Width', 4, { min: 1, max: 30, step: 1 })],
    run: (v) => {
      const w = Math.floor(num(v.w));
      const t = v.n.split(/[\s,;]+/).filter(Boolean);
      if (!(w >= 1 && w <= 30)) return [msg('error', 'Enter a width from 1 to 30.')];
      if (!t.length) return [msg('info', 'Enter some numbers.')];
      if (t.some((x) => !/^\d+$/.test(x))) return [msg('error', 'Use whole numbers made of digits only.')];
      return [out(t.map((x) => x.padStart(w, '0')).join(' '), 'Padded numbers', 3)];
    },
    checks: [{ includes: ['0001 0022 0333'] }, { values: { n: '1.5' }, includes: ['digits only'] }, { values: { w: '0' }, includes: ['1 to 30'] }],
    related: ['number-formatter', 'line-number-adder'],
  }),
  DEV({
    slug: 'endian-converter',
    name: 'Endianness Converter',
    title: 'Endianness Converter: Swap the Byte Order of a Hex Value',
    desc: 'Reverse the byte order of a hexadecimal number to convert between big-endian and little-endian. Free, private and instant.',
    lead: 'Enter a hex value to see it with its bytes in the opposite order.',
    about:
      'Computers store multi-byte numbers in one of two orders. Big-endian puts the most significant byte first, as people write numbers, and little-endian puts it last, as most modern processors do. The same value therefore looks different in memory, in network packets and in file formats. The tool reverses the bytes of the hex number you enter, which converts it from one order to the other.',
    steps: ['Enter a hex value with an even number of digits.', 'Read the reversed bytes.', 'Use it to compare memory dumps or protocol fields.'],
    faq: [
      [
        'What is the difference between big and little endian?',
        'Big-endian stores the biggest byte at the lowest address, so 0x12345678 appears as 12 34 56 78. Little-endian stores 78 56 34 12.',
      ],
      [
        'Which order do networks use?',
        'Network byte order is big-endian, so protocols such as IP and TCP write multi-byte fields most significant byte first, whatever the host computer uses.',
      ],
      [
        'Why must there be an even number of digits?',
        'Each byte is two hex digits, so an odd count would leave half a byte. Add a leading zero to complete it.',
      ],
      ['Does this reverse the bits as well?', 'No. Only the order of the bytes changes, and the digits inside each byte stay as they are.'],
    ],
    fields: [f.text('h', 'Hex value', '12345678')],
    run: (v) => {
      const h = v.h.trim().replace(/^0x/i, '').replace(/\s+/g, '');
      if (!/^([0-9a-f]{2})+$/i.test(h)) return [msg('error', 'Enter hex digits in pairs, such as 12345678.')];
      return [
        stats(
          ['Original', h.toLowerCase()],
          ['Bytes reversed', (h.match(/../g) as string[]).reverse().join('').toLowerCase()],
          ['Bytes', String(h.length / 2)],
        ),
      ];
    },
    checks: [
      { includes: ['Bytes reversed: 78563412', 'Bytes: 4'] },
      { values: { h: '0xAABB' }, includes: ['Bytes reversed: bbaa'] },
      { values: { h: 'abc' }, includes: ['in pairs'] },
    ],
    related: ['binary-bit-viewer', 'hex-text-converter'],
  }),
  DEV({
    slug: 'json-to-xml',
    name: 'JSON to XML Converter',
    title: 'JSON to XML Converter: Turn a JSON Object Into XML',
    desc: 'Convert JSON to indented XML, with arrays written as repeated elements and special characters escaped. Free, private and instant.',
    lead: 'Paste JSON and get the same data as XML.',
    about:
      'Some older systems and feeds still expect XML where a modern service sends JSON. The tool turns each key of a JSON object into an element, nests objects, repeats the element for each item of an array and escapes the characters that XML reserves. The whole document is wrapped in a root element called root. Keys that are not valid element names, such as ones that start with a digit or hold a space, are reported instead of being changed.',
    steps: ['Paste your JSON.', 'Read the XML.', 'Rename the root element if your system needs another name.'],
    faq: [
      [
        'How are arrays written?',
        'The element name is repeated once per item, so tags set to a and b becomes two tags elements. XML has no array type of its own.',
      ],
      ['What about attributes?', 'None are produced. Every value becomes element content, because JSON has no way to tell an attribute from a child element.'],
      [
        'Why was my key rejected?',
        'XML element names must start with a letter or an underscore and cannot contain spaces. Rename the key in the JSON first, then convert again.',
      ],
      [
        'Are special characters escaped?',
        'Yes. Ampersands and angle brackets in values become entity references, so the output stays valid XML whatever the text holds.',
      ],
    ],
    fields: [f.area('j', 'JSON', '{"a":1,"b":{"c":2}}', { rows: 6, mono: true })],
    run: (v) => {
      let d: unknown;
      try {
        d = JSON.parse(v.j);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      let bad = '';
      const el = (k: string, x: unknown, ind: string): string => {
        if (!/^[A-Za-z_][\w.-]*$/.test(k)) bad = bad || k;
        if (Array.isArray(x)) return x.map((i) => el(k, i, ind)).join('\n');
        if (x && typeof x === 'object') {
          const inner = Object.entries(x as Record<string, unknown>)
            .map(([kk, vv]) => el(kk, vv, `${ind}  `))
            .filter(Boolean)
            .join('\n');
          return inner ? `${ind}<${k}>\n${inner}\n${ind}</${k}>` : `${ind}<${k}/>`;
        }
        return x === null ? `${ind}<${k}/>` : `${ind}<${k}>${esc(String(x))}</${k}>`;
      };
      const xml = el('root', d, '');
      return bad ? [msg('error', `"${bad}" is not a valid XML element name.`)] : [out(xml, 'XML', 10)];
    },
    checks: [
      { includes: ['<root>', '<a>1</a>', '<c>2</c>'] },
      { values: { j: '{"a b":1}' }, includes: ['not a valid XML element name'] },
      { values: { j: '{"t":["x","y"]}' }, includes: ['<t>x</t>\n  <t>y</t>'] },
    ],
    related: ['json-to-yaml', 'xml-formatter'],
  }),
];

export const DATA_N = [
  DATA({
    slug: 'percentage-difference-tool',
    name: 'Percentage Difference Calculator',
    title: 'Percentage Difference Calculator: How Far Apart Are Two Values?',
    desc: 'Work out the percentage difference between two numbers, using their average as the base, and the percentage change. Free and instant.',
    lead: 'Enter two numbers to see how different they are as a percentage.',
    about:
      'Percentage difference compares two values when neither is the starting point, such as the prices at two shops. It divides the gap between them by their average and multiplies by 100, so swapping the numbers gives the same answer. For 100 and 120 it is 18.18 percent. Percentage change is different: it uses the first value as the base, giving 20 percent for the same pair, and it has a direction.',
    steps: ['Enter the first value.', 'Enter the second value.', 'Read the percentage difference and the percentage change.'],
    faq: [
      [
        'What is the difference between percentage difference and change?',
        'Difference uses the average as the base and ignores order. Change uses the starting value as the base and shows a rise or a fall.',
      ],
      [
        'Which should I use?',
        'Use change when there is a before and an after, such as a price over time. Use difference to compare two items with no natural order.',
      ],
      [
        'Why is the difference smaller than the change here?',
        'Because the average of 100 and 120 is 110, which is larger than the starting 100, so the same gap is a smaller share of it.',
      ],
      [
        'Can the values be negative?',
        'The tool needs values that are zero or more, with an average above zero, since a base of zero or less makes the percentage meaningless.',
      ],
    ],
    fields: [f.num('a', 'First value', 100, { step: 1 }), f.num('b', 'Second value', 120, { step: 1 })],
    run: (v) => {
      const [a, b] = [num(v.a), num(v.b)];
      if (!(a >= 0) || !(b >= 0) || !(a + b > 0)) return [msg('error', 'Enter two values of zero or more that are not both zero.')];
      return [
        stats(
          ['Percentage difference', `${r4((Math.abs(a - b) / ((a + b) / 2)) * 100)}%`],
          ['Percentage change from first to second', a === 0 ? 'Not defined' : `${r4(((b - a) / a) * 100)}%`],
        ),
      ];
    },
    checks: [
      { includes: ['Percentage difference: 18.1818%', 'Percentage change from first to second: 20%'] },
      { values: { a: '0', b: '0' }, includes: ['not both zero'] },
    ],
    related: ['successive-change-table', 'recovery-percentage-calculator'],
  }),
  DATA({
    slug: 'variance-calculator',
    name: 'Variance Calculator',
    title: 'Variance Calculator: Population and Sample Variance',
    desc: 'Work out the variance and standard deviation of a list of numbers, for a population and for a sample. Free, private and instant.',
    lead: 'Paste numbers and get the population and sample variance and standard deviation.',
    about:
      'Variance measures how far numbers spread out from their mean. It is the average of the squared distances from the mean. Divide by the count for a whole population, or by one less than the count for a sample drawn from a larger group, which corrects a small bias. The standard deviation is the square root of the variance, in the same unit as the data. For 2, 4, 4, 4, 5, 5, 7 and 9 the population variance is 4.',
    steps: ['Paste your numbers.', 'Read both versions of the variance.', 'Use the one that matches your data.'],
    faq: [
      [
        'Which variance should I use?',
        'Use the population version if your numbers are the whole group. Use the sample version if they are a sample from a larger group, which is the usual case in research.',
      ],
      [
        'Why divide by n minus 1 for a sample?',
        "A sample's own mean sits closer to its values than the true mean would, so dividing by n underestimates the spread. Using n minus 1 corrects that.",
      ],
      [
        'Why is variance in squared units?',
        'Because distances are squared. Taking the square root gives the standard deviation, back in the original unit, which is easier to interpret.',
      ],
      ['Can the variance be negative?', 'Never. It is an average of squares, so it is zero or more, and zero only when every number is the same.'],
    ],
    fields: [f.area('n', 'Numbers', '2 4 4 4 5 5 7 9', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 2) return [msg('info', 'Enter at least two numbers.')];
      const m = n.reduce((a, b) => a + b, 0) / n.length;
      const ss = n.reduce((a, b) => a + (b - m) ** 2, 0);
      return [
        stats(
          ['Mean', r4(m)],
          ['Population variance', r4(ss / n.length)],
          ['Sample variance', r4(ss / (n.length - 1))],
          ['Population standard deviation', r4(Math.sqrt(ss / n.length))],
          ['Sample standard deviation', r4(Math.sqrt(ss / (n.length - 1)))],
        ),
      ];
    },
    checks: [
      { includes: ['Mean: 5', 'Population variance: 4', 'Sample variance: 4.5714', 'Population standard deviation: 2', 'Sample standard deviation: 2.1381'] },
      { values: { n: '1' }, includes: ['at least two'] },
    ],
    related: ['coefficient-of-variation', 'z-score-calculator'],
  }),
  DATA({
    slug: 'ratio-simplifier',
    name: 'Ratio Simplifier',
    title: 'Ratio Simplifier: Reduce a Ratio to Its Lowest Terms',
    desc: 'Simplify a ratio of two or more whole numbers, such as 12:18, to its lowest terms by dividing by the greatest common divisor. Free and instant.',
    lead: 'Enter a ratio such as 12:18 to get it in its simplest form.',
    about:
      'A ratio compares quantities, and like a fraction it can be reduced by dividing every part by the same number. The simplest form divides by the greatest common divisor, so 12 to 18 becomes 2 to 3. Equivalent ratios describe the same proportion, such as a recipe scaled up or a screen shape written as pixels. The tool accepts two or more whole numbers separated by colons, spaces or commas.',
    steps: ['Enter the ratio, parts separated by colons or spaces.', 'Read the simplified ratio.', 'Use it to scale a recipe or a design.'],
    faq: [
      [
        'How is a ratio simplified?',
        'Find the greatest common divisor of all the parts and divide each part by it. When the divisor is 1 the ratio is already in its simplest form.',
      ],
      [
        'Can I use decimals?',
        'Not directly. Multiply every part by the same power of ten to make whole numbers, for example 1.5 to 2.5 becomes 15 to 25, then simplify.',
      ],
      [
        'What does the decimal value show?',
        'The first part divided by the second, which is the ratio written as a single number. A ratio of 2 to 3 is about 0.6667.',
      ],
      [
        'How do I scale a ratio up?',
        'Multiply every part by the same number. The ratio 2 to 3 becomes 4 to 6, 6 to 9, and so on, and all of them mean the same proportion.',
      ],
    ],
    fields: [f.text('r', 'Ratio', '12:18')],
    run: (v) => {
      const t = v.r.split(/[^0-9]+/).filter(Boolean);
      if (t.length < 2 || !/^[\d\s:,;/]+$/.test(v.r.trim())) return [msg('error', 'Enter two or more whole numbers, such as 12:18.')];
      const n = t.map((x) => BigInt(x));
      if (n.some((x) => x === 0n)) return [msg('error', 'Every part must be above zero.')];
      const g = (a: bigint, b: bigint): bigint => (b === 0n ? a : g(b, a % b));
      const d = n.reduce(g);
      return [
        stats(
          ['Simplified ratio', n.map((x) => (x / d).toString()).join(' : ')],
          ['Divided by', d.toString()],
          ['Decimal (first ÷ second)', r4(Number(n[0]) / Number(n[1]))],
        ),
      ];
    },
    checks: [
      { includes: ['Simplified ratio: 2 : 3', 'Divided by: 6', 'Decimal (first ÷ second): 0.6667'] },
      { values: { r: '16 9' }, includes: ['Simplified ratio: 16 : 9'] },
      { values: { r: '5' }, includes: ['two or more'] },
    ],
    related: ['gcd-lcm-finder', 'aspect-ratio-calculator'],
  }),
  DATA({
    slug: 'scientific-notation-converter',
    name: 'Scientific Notation Converter',
    title: 'Scientific Notation Converter: Write Numbers as a × 10^n',
    desc: 'Convert a number to scientific notation, as a coefficient times a power of ten, and to E notation. Free, private and instant.',
    lead: 'Enter a number, in ordinary or E notation, to see it in scientific notation.',
    about:
      'Scientific notation writes a number as a coefficient between 1 and 10 multiplied by a power of ten, so 12,345 is 1.2345 times 10 to the power 4, and 0.00056 is 5.6 times 10 to the power minus 4. It keeps very large and very small numbers short and makes it clear how many significant figures they have. Calculators and programs show the same thing in E notation, such as 1.2345e4, which this tool also reads.',
    steps: ['Enter a number.', 'Read the scientific notation.', 'Copy the form your calculator or program needs.'],
    faq: [
      [
        'What is E notation?',
        'A text form of scientific notation where the letter e means times ten to the power of. So 1.2345e4 means 1.2345 times 10 to the 4, which is 12,345.',
      ],
      [
        'Why must the coefficient be between 1 and 10?',
        'It is the standard form, which gives every number one unique writing. A coefficient of 12.345 times 10 cubed would be correct but not normalised.',
      ],
      ['How many digits are kept?', 'All of those you type. The coefficient shows the same significant figures as the input, so no accuracy is added or lost.'],
      [
        'What is the power for numbers below 1?',
        'Negative. Moving the decimal point right to reach the coefficient gives a negative power, so 0.00056 has a power of minus 4.',
      ],
    ],
    fields: [f.text('x', 'Number', '12345')],
    run: (v) => {
      const x = Number(v.x.trim());
      if (v.x.trim() === '' || !Number.isFinite(x)) return [msg('error', 'Enter a number, such as 12345, 0.00056 or 1.2e5.')];
      if (x === 0) return [stats(['Scientific notation', '0 × 10^0'], ['E notation', '0e+0'])];
      const e = x.toExponential();
      const [m, p] = e.split('e');
      return [
        stats(['Scientific notation', `${m} × 10^${Number(p)}`], ['E notation', e]),
        { kind: 'message', tone: 'info', text: 'Very long numbers may lose digits beyond about 15 significant figures.' } as Block,
      ];
    },
    checks: [
      { includes: ['Scientific notation: 1.2345 × 10^4', 'E notation: 1.2345e+4'] },
      { values: { x: '0.00056' }, includes: ['5.6 × 10^-4'] },
      { values: { x: 'abc' }, includes: ['Enter a number'] },
    ],
    related: ['number-formatter', 'rounding-tool'],
  }),
  DATA({
    slug: 'rounding-tool',
    name: 'Rounding Tool',
    title: 'Rounding Tool: Round to Decimals, Significant Figures or a Multiple',
    desc: 'Round a number to a set number of decimal places, significant figures or the nearest multiple of ten, five or any value. Free and instant.',
    lead: 'Enter a number, choose how to round it, and get the rounded value.',
    about:
      'Rounding replaces a number with a shorter one that is close to it. You can round to a fixed number of decimal places, to a number of significant figures, which counts from the first non-zero digit, or to the nearest multiple of a value such as 10 or 0.5. Halves round up in this tool. Rounding to significant figures suits measurements and scientific work, and rounding to a multiple suits prices and sizes.',
    steps: ['Enter the number.', 'Choose how to round and the amount.', 'Read the rounded value.'],
    faq: [
      [
        'What is the difference between decimal places and significant figures?',
        'Decimal places count digits after the point. Significant figures count from the first non-zero digit, so 0.00456 to two significant figures is 0.0046.',
      ],
      [
        'How are halves rounded?',
        "Up, away from zero for positive numbers, so 2.5 becomes 3. Some systems round halves to the nearest even number, called banker's rounding, which gives 2.",
      ],
      [
        'When should I round to a multiple?',
        'For prices to the nearest five cents, sizes to the nearest ten and quantities to a whole pack. Enter the step, such as 0.05 or 10.',
      ],
      [
        'Can rounding cause errors?',
        'Yes, when rounded numbers are added up, the total may differ from the sum of the exact values. Round only at the end of a calculation.',
      ],
    ],
    fields: [
      f.text('x', 'Number', '3.14159'),
      f.select('mode', 'Round to', 'dec', [
        ['dec', 'Decimal places'],
        ['sig', 'Significant figures'],
        ['mul', 'Nearest multiple of'],
      ]),
      f.num('n', 'Amount', 2, { min: 0, step: 1 }),
    ],
    run: (v) => {
      const [x, n] = [Number(v.x.trim()), num(v.n)];
      if (v.x.trim() === '' || !Number.isFinite(x)) return [msg('error', 'Enter a number to round.')];
      if (v.mode === 'dec') {
        if (!Number.isInteger(n) || n < 0 || n > 15) return [msg('error', 'Enter 0 to 15 decimal places.')];
        return [stats(['Rounded', String(Math.round(x * 10 ** n) / 10 ** n)])];
      }
      if (v.mode === 'sig') {
        if (!Number.isInteger(n) || n < 1 || n > 21) return [msg('error', 'Enter 1 to 21 significant figures.')];
        return [stats(['Rounded', String(Number(x.toPrecision(n)))])];
      }
      if (!(n > 0)) return [msg('error', 'The multiple must be above zero.')];
      return [stats(['Rounded', String(Number((Math.round(x / n) * n).toFixed(10)))])];
    },
    checks: [
      { includes: ['Rounded: 3.14'] },
      { values: { mode: 'sig', n: '3' }, includes: ['Rounded: 3.14'] },
      { values: { x: '1234.5', mode: 'mul', n: '10' }, includes: ['Rounded: 1230'] },
      { values: { x: '0.00456', mode: 'sig', n: '2' }, includes: ['Rounded: 0.0046'] },
    ],
    related: ['scientific-notation-converter', 'number-formatter'],
  }),
];

export const SECURITY_N = [
  SECURITY({
    slug: 'private-ip-checker',
    name: 'Private IP Address Checker',
    title: 'Private IP Address Checker: Is This IPv4 Address Public or Private?',
    desc: 'Check whether an IPv4 address is private, loopback, link-local, shared or public, with the range it belongs to. Free and instant.',
    lead: 'Type an IPv4 address to see which kind it is.',
    about:
      'Some IPv4 addresses are set aside for use inside networks and are never routed on the public internet. These include the private ranges 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16, the loopback range 127.0.0.0/8 for the machine itself, and the link-local range 169.254.0.0/16 used when no address is assigned. The tool checks your address against these and the other reserved blocks and names the one that applies.',
    steps: ['Type an IPv4 address.', 'Read the type and the range.', 'Use it to decide whether the address can be reached from outside.'],
    faq: [
      [
        'Can a private address be reached from the internet?',
        'Not directly. Private addresses are not routed publicly, so a device with one needs network address translation or a tunnel to be reached from outside.',
      ],
      [
        'What is 169.254.x.x?',
        'A link-local address, picked automatically when a device cannot get one from a server. Seeing one often means a network or DHCP problem.',
      ],
      [
        'What is the 100.64.0.0/10 range?',
        'Shared address space for carrier-grade NAT, used by internet providers inside their networks. It is neither private in the home sense nor public.',
      ],
      ['Does this work for IPv6?', 'No. It covers IPv4 only. IPv6 has its own private and link-local ranges, such as fc00::/7 and fe80::/10.'],
    ],
    fields: [f.text('ip', 'IPv4 address', '192.168.1.5')],
    run: (v) => {
      const o = v.ip.trim().split('.');
      if (o.length !== 4 || o.some((x) => !/^\d{1,3}$/.test(x) || Number(x) > 255))
        return [msg('error', 'Enter an IPv4 address as four numbers from 0 to 255, such as 192.168.1.5.')];
      const [a, b] = [Number(o[0]), Number(o[1])];
      const [kind, range] =
        a === 10
          ? ['Private (RFC 1918)', '10.0.0.0/8']
          : a === 172 && b >= 16 && b <= 31
            ? ['Private (RFC 1918)', '172.16.0.0/12']
            : a === 192 && b === 168
              ? ['Private (RFC 1918)', '192.168.0.0/16']
              : a === 127
                ? ['Loopback', '127.0.0.0/8']
                : a === 169 && b === 254
                  ? ['Link-local', '169.254.0.0/16']
                  : a === 100 && b >= 64 && b <= 127
                    ? ['Shared (carrier-grade NAT)', '100.64.0.0/10']
                    : a === 0
                      ? ['This network', '0.0.0.0/8']
                      : a >= 224 && a <= 239
                        ? ['Multicast', '224.0.0.0/4']
                        : a >= 240
                          ? ['Reserved', '240.0.0.0/4']
                          : ['Public', 'Routable on the internet'];
      return [stats(['Type', kind], ['Range', range])];
    },
    checks: [
      { includes: ['Type: Private (RFC 1918)', 'Range: 192.168.0.0/16'] },
      { values: { ip: '8.8.8.8' }, includes: ['Type: Public'] },
      { values: { ip: '127.0.0.1' }, includes: ['Type: Loopback'] },
      { values: { ip: '172.32.0.1' }, includes: ['Type: Public'] },
      { values: { ip: '999.1.1.1' }, includes: ['four numbers'] },
    ],
    related: ['ip-address-validator', 'cidr-host-counter'],
  }),
  SECURITY({
    slug: 'hex-xor-calculator',
    name: 'Hex XOR Calculator',
    title: 'Hex XOR Calculator: XOR Two Hexadecimal Values',
    desc: 'Combine two hexadecimal numbers with the bitwise XOR operation and see the result in hex and binary. Free, private and instant.',
    lead: 'Enter two hex values to get their bitwise XOR.',
    about:
      'XOR, short for exclusive or, compares two values bit by bit and gives a 1 wherever the bits differ. It is used in checksums, simple ciphers, graphics and parity checks, and XOR with the same value twice returns the original. The tool lines up your two hex numbers on the right, padding the shorter with zeros on the left, and shows the result in hex and in binary so you can follow each bit.',
    steps: ['Enter the first hex value.', 'Enter the second hex value.', 'Read the XOR result.'],
    faq: [
      ['What does XOR do?', 'It outputs 1 when exactly one of the two input bits is 1, and 0 when both bits are the same. So 1 XOR 1 is 0 and 1 XOR 0 is 1.'],
      [
        'Why is XOR used in encryption?',
        'Because applying the same key twice undoes it. Combining data with a key scrambles it, and combining again with the key brings back the original.',
      ],
      [
        'What if the values have different lengths?',
        'The shorter value is padded with zeros on the left, as the numbers are lined up at their least significant end.',
      ],
      ['Do I need the 0x prefix?', 'No, and it is accepted if you include it. Spaces are ignored too, so you can paste bytes written as pairs.'],
    ],
    fields: [f.text('a', 'First value (hex)', 'ff00'), f.text('b', 'Second value (hex)', '0ff0')],
    run: (v) => {
      const clean = (s: string): string => s.trim().replace(/^0x/i, '').replace(/\s+/g, '');
      const [a, b] = [clean(v.a), clean(v.b)];
      if (!a || !b || !/^[0-9a-f]+$/i.test(a) || !/^[0-9a-f]+$/i.test(b)) return [msg('error', 'Enter two values made of hex digits, 0 to 9 and a to f.')];
      const n = Math.max(a.length, b.length);
      const [pa, pb] = [a.padStart(n, '0'), b.padStart(n, '0')];
      const hex = [...pa].map((c, i) => (parseInt(c, 16) ^ parseInt(pb[i], 16)).toString(16)).join('');
      return [stats(['XOR (hex)', hex], ['XOR (binary)', [...hex].map((c) => parseInt(c, 16).toString(2).padStart(4, '0')).join(' ')])];
    },
    checks: [
      { includes: ['XOR (hex): f0f0', 'XOR (binary): 1111 0000 1111 0000'] },
      { values: { a: 'ff', b: '1' }, includes: ['XOR (hex): fe'] },
      { values: { a: 'xyz' }, includes: ['hex digits'] },
    ],
    related: ['xor-cipher', 'bitwise-calculator'],
  }),
  SECURITY({
    slug: 'barcode-check-digit-calculator',
    name: 'Barcode Check Digit Calculator',
    title: 'Barcode Check Digit Calculator for UPC-A and EAN-13',
    desc: 'Work out the check digit of a UPC-A (11 digits) or EAN-13 (12 digits) barcode and see the full code. Free, private and instant.',
    lead: 'Enter the first 11 or 12 digits of a barcode to get its last digit.',
    about:
      'Retail barcodes end with a check digit that lets scanners catch a misread. For a UPC-A code the 11 digits are weighted alternately by 3 and 1, starting with 3. For an EAN-13 code the 12 digits are weighted alternately by 1 and 3, starting with 1. The check digit is whatever brings the weighted total up to a multiple of 10. The tool shows the check digit and the complete code, and says which type it is.',
    steps: ['Enter 11 digits for UPC-A or 12 for EAN-13.', 'Read the check digit.', 'Use the full code on your label.'],
    faq: [
      [
        'How do I know which type to use?',
        'UPC-A has 12 digits in all, so enter 11. EAN-13 has 13 digits in all, so enter 12. The tool picks the type from the number of digits you give.',
      ],
      [
        'Does the check digit prove the barcode is registered?',
        'No. It only catches typing and scanning errors. The company prefix must be licensed from the GS1 organisation before a code is valid in shops.',
      ],
      ['Is a UPC the same as an EAN?', 'A UPC-A is an EAN-13 with a leading zero, so the two systems are compatible, and the same check digit works for both.'],
      [
        'What about ISBN?',
        'Book numbers are EAN-13 codes that start with 978 or 979, so the same method applies. A dedicated ISBN-13 checker is also available.',
      ],
    ],
    fields: [f.text('d', 'Digits without the check digit', '03600029145')],
    run: (v) => {
      const d = v.d.replace(/[\s-]/g, '');
      if (!/^\d{11,12}$/.test(d)) return [msg('error', 'Enter 11 digits for UPC-A or 12 digits for EAN-13.')];
      const upc = d.length === 11;
      const sum = [...d].reduce((a, c, i) => a + Number(c) * ((i % 2 === 0) === upc ? 3 : 1), 0);
      const cd = (10 - (sum % 10)) % 10;
      return [stats(['Type', upc ? 'UPC-A' : 'EAN-13'], ['Check digit', String(cd)], ['Full code', `${d}${cd}`])];
    },
    checks: [
      { includes: ['Type: UPC-A', 'Check digit: 2', 'Full code: 036000291452'] },
      { values: { d: '400638133393' }, includes: ['Type: EAN-13', 'Check digit: 1', 'Full code: 4006381333931'] },
      { values: { d: '123' }, includes: ['11 digits'] },
    ],
    related: ['isbn-13-checker', 'luhn-checker'],
  }),
];

export const TIME_N = [
  TIME({
    slug: 'week-to-date-converter',
    name: 'ISO Week to Date Converter',
    title: 'ISO Week to Date: Find the Dates of a Numbered Week',
    desc: 'Enter a year and an ISO week number to get the Monday and Sunday of that week and the number of weeks in the year. Free and instant.',
    lead: 'Enter a year and a week number to see which dates the week covers.',
    about:
      'The ISO 8601 standard numbers the weeks of a year so that week 1 is the week that holds the first Thursday, which is also the week with 4 January. Weeks start on Monday, and a year has 52 or 53 of them. Planners, factories and project schedules often refer to a week by number. The tool turns a year and week number back into the Monday and Sunday dates, and tells you whether the year has a 53rd week.',
    steps: ['Enter the year.', 'Enter the week number.', 'Read the dates of the week.'],
    faq: [
      [
        'Which week is week 1?',
        'The week that contains 4 January, which is the same as the week with the first Thursday of the year. It can start in the last days of December.',
      ],
      [
        'Which years have 53 weeks?',
        'Years that start on a Thursday, and leap years that start on a Wednesday. 2026 starts on a Thursday, so it has 53 weeks.',
      ],
      [
        'Do all countries number weeks this way?',
        'No. The United States and some other countries count weeks from Sunday and call the week with 1 January week 1, so their numbers can differ by one.',
      ],
      [
        'Why can a date in January belong to the previous year?',
        'Because week numbers follow the Thursday rule, early January days can fall in the last week of the year before, and late December days in week 1 of the next.',
      ],
    ],
    fields: [f.num('y', 'Year', 2026, { min: 1000, max: 9999, step: 1 }), f.num('w', 'ISO week', 50, { min: 1, max: 53, step: 1 })],
    run: (v) => {
      const [y, w] = [num(v.y), num(v.w)];
      if (!Number.isInteger(y) || y < 1000 || y > 9999) return [msg('error', 'Enter a year from 1000 to 9999.')];
      const monday1 = (yy: number): number => {
        const j4 = Date.UTC(yy, 0, 4);
        return j4 - ((new Date(j4).getUTCDay() + 6) % 7) * 86400000;
      };
      const weeks = Math.round((monday1(y + 1) - monday1(y)) / 604800000);
      if (!Number.isInteger(w) || w < 1 || w > weeks) return [msg('error', `${y} has ${weeks} ISO weeks. Enter a week from 1 to ${weeks}.`)];
      const mon = monday1(y) + (w - 1) * 604800000;
      return [stats(['Monday', iso(mon)], ['Sunday', iso(mon + 6 * 86400000)], ['Weeks in this year', String(weeks)])];
    },
    checks: [
      { includes: ['Monday: 2026-12-07', 'Sunday: 2026-12-13', 'Weeks in this year: 53'] },
      { values: { y: '2025', w: '1' }, includes: ['Monday: 2024-12-30'] },
      { values: { y: '2025', w: '53' }, includes: ['2025 has 52 ISO weeks'] },
    ],
    related: ['week-number-calculator', 'week-range-finder'],
  }),
];

export const DESIGN_N = [
  DESIGN({
    slug: 'hex-shorthand-converter',
    name: 'Hex Color Shorthand Converter',
    title: 'Hex Color Shorthand Converter: #ffaa00 to #fa0 and Back',
    desc: 'Shorten a six-digit hex colour to its three-digit form when possible, or expand a three-digit one. Free, private and instant.',
    lead: 'Enter a hex colour to see its short and its full form.',
    about:
      'A hex colour can be written with three digits when each of its red, green and blue values is made of two equal digits. In that case #ffaa00 can be shortened to #fa0, which means exactly the same colour. The short form saves a few bytes in a stylesheet and is quicker to type. The tool tells you whether your colour can be shortened and shows both forms, and it expands a three-digit colour back to six digits.',
    steps: ['Enter a hex colour.', 'Read the full and short forms.', 'Use the short form if it is available.'],
    faq: [
      [
        'When can a hex colour be shortened?',
        'When each of the three pairs of digits has two equal digits, such as ff, aa and 00. A pair like 1a cannot be shortened to a single digit.',
      ],
      ['Does the short form mean the same colour?', 'Yes. The browser repeats each digit, so #fa0 is read as #ffaa00, with no change in the colour at all.'],
      [
        'Is the short form worth using?',
        'It saves a little size and is quick to type, but it makes no visible difference. Many style guides prefer the full form for consistency.',
      ],
      ['Does it work with the hash sign?', 'Yes, with or without it. The result is shown with a hash and in lower case.'],
    ],
    fields: [f.text('c', 'Hex colour', '#ffaa00')],
    run: (v) => {
      const rgb = parseHex(v.c);
      if (!rgb) return [msg('error', 'Enter a hex colour with 3 or 6 digits, such as #ffaa00.')];
      const full = `#${rgb.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
      const can = rgb.every((x) => x % 17 === 0);
      return [
        { kind: 'swatch', color: full, label: full },
        stats(['Full form', full], ['Short form', can ? `#${rgb.map((x) => (x / 17).toString(16)).join('')}` : 'Not possible for this colour']),
      ];
    },
    checks: [
      { includes: ['Full form: #ffaa00', 'Short form: #fa0'] },
      { values: { c: '#123456' }, includes: ['Short form: Not possible'] },
      { values: { c: 'f0c' }, includes: ['Full form: #ff00cc'] },
    ],
    related: ['color-converter', 'invert-color'],
  }),
  DESIGN({
    slug: 'color-luminance-calculator',
    name: 'Color Luminance Calculator',
    title: 'Color Luminance Calculator: Relative Luminance and Brightness',
    desc: 'Work out the WCAG relative luminance and the perceived brightness of a hex colour. Free, private and instant.',
    lead: 'Enter a colour to see how bright it is.',
    about:
      'Relative luminance, used in the WCAG accessibility guidelines, measures how bright a colour appears on a scale from 0 for black to 1 for white. It converts each channel to linear light and weights green most and blue least, because the eye is most sensitive to green. Contrast ratios are worked out from it. The tool also shows the simpler perceived brightness from 0 to 255, which is quick to compute but less exact.',
    steps: ['Choose a colour.', 'Read the relative luminance.', 'Use it in a contrast calculation or to choose text colour.'],
    faq: [
      [
        'What is the formula?',
        'Each channel is converted to linear light, then red times 0.2126 plus green times 0.7152 plus blue times 0.0722 gives the luminance, from 0 to 1.',
      ],
      [
        'How is it used for contrast?',
        'The contrast ratio of two colours is the lighter luminance plus 0.05, divided by the darker luminance plus 0.05. A ratio of 4.5 is the AA minimum for normal text.',
      ],
      [
        'Why is green weighted so much?',
        'Human vision has the most receptors tuned to green, so a pure green looks much brighter than a pure blue of the same intensity.',
      ],
      [
        'What is perceived brightness?',
        'A fast estimate, 0.299 red plus 0.587 green plus 0.114 blue, on the 0 to 255 scale. It is used in older video standards and some quick design checks.',
      ],
    ],
    fields: [f.color('c', 'Colour', '#ff0000')],
    run: (v) => {
      const c = parseHex(v.c);
      if (!c) return [msg('error', 'Enter a hex colour such as #ff0000.')];
      const [r, g, b] = c.map((x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
      return [
        stats(
          ['Relative luminance', r4(0.2126 * r + 0.7152 * g + 0.0722 * b)],
          ['Perceived brightness (0 to 255)', r4(0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2])],
        ),
      ];
    },
    checks: [
      { includes: ['Relative luminance: 0.2126', 'Perceived brightness (0 to 255): 76.245'] },
      { values: { c: '#ffffff' }, includes: ['Relative luminance: 1'] },
      { values: { c: '#000000' }, includes: ['Relative luminance: 0'] },
    ],
    related: ['contrast-checker', 'readable-text-color'],
  }),
];

export const BUSINESS_M = [
  BUSINESS({
    slug: 'add-tax-to-price',
    name: 'Add Tax to a Price',
    title: 'Add Tax to a Price: Net Price to Gross Price With VAT or Sales Tax',
    desc: 'Add VAT or sales tax to a price before tax and see the tax amount and the total. Free, private and instant.',
    lead: 'Enter a price without tax and a tax rate to see the total to pay.',
    about:
      'To add tax to a price, multiply it by one plus the tax rate. A price of 100 with 20 percent tax comes to 120, of which 20 is tax. Use it to work out the shelf price of a product, to price an invoice or to check a total. It is the reverse of finding the price without tax, where you divide instead of multiply. The tool uses a single rate, so split a mixed bill by rate first.',
    steps: ['Enter the price without tax.', 'Enter the tax rate.', 'Read the tax and the total.'],
    faq: [
      [
        'What rate should I use?',
        'The rate that applies where you sell or buy. VAT in the United Kingdom is 20 percent as standard, many European countries are between 19 and 25, and US sales tax differs by state and city.',
      ],
      [
        'How do I remove tax from a total?',
        'Divide the total by one plus the rate, rather than subtracting a percentage. The tax-inclusive price tool does that for you.',
      ],
      ['Is tax charged on the tax?', 'No. Tax is worked out once on the net price, and the total is the net price plus that tax.'],
      ['Can I use several rates on one invoice?', 'Work out each rate on its own lines and add the totals. This tool takes one rate at a time.'],
    ],
    fields: [f.num('net', 'Price without tax ($)', 100, { min: 0, step: 0.01 }), f.num('rate', 'Tax rate (%)', 20, { min: 0, max: 100, step: 0.1 })],
    run: (v) => {
      const [n, r] = [num(v.net), num(v.rate)];
      if (!(n >= 0) || !(r >= 0)) return [msg('error', 'Enter a price and a rate of zero or more.')];
      return [stats(['Tax', `$${money(n * (r / 100))}`], ['Total with tax', `$${money(n * (1 + r / 100))}`])];
    },
    checks: [{ includes: ['Tax: $20.00', 'Total with tax: $120.00'] }, { values: { rate: '-5' }, includes: ['zero or more'] }],
    related: ['tax-inclusive-price-extractor', 'discount-calculator'],
  }),
  BUSINESS({
    slug: 'customer-lifetime-value-calculator',
    name: 'Customer Lifetime Value Calculator',
    title: 'Customer Lifetime Value Calculator: What Is a Customer Worth?',
    desc: 'Estimate the lifetime value of a customer from order value, orders per year, years retained and margin, with the LTV to CAC ratio. Free and instant.',
    lead: 'Enter how much customers spend and how long they stay to see their value to the business.',
    about:
      'Customer lifetime value estimates the profit a customer brings over the whole time they buy from you. Multiply the average order value by the orders each year and the years they stay to get lifetime revenue, then by your gross margin to get profit. Comparing it with the cost of winning the customer shows whether marketing pays. A ratio of three to one is a common target. The figures are estimates, and churn and discounts change them.',
    steps: [
      'Enter order value, orders per year, years retained and margin.',
      'Enter what it costs to win a customer.',
      'Read the lifetime value and the ratio.',
    ],
    faq: [
      [
        'What is a good LTV to CAC ratio?',
        'Three to one or higher is often called healthy, since the customer returns three times what it cost to win them. Under one means you lose money on each customer.',
      ],
      [
        'How do I find the years retained?',
        'Divide one by your yearly churn rate. If 20 percent of customers leave each year, the average customer stays about five years.',
      ],
      [
        'Should I use revenue or profit?',
        'Profit is more useful, so the tool applies your gross margin. Revenue alone makes a business with thin margins look better than it is.',
      ],
      [
        'Does it discount future money?',
        'No. It treats money in later years like money now, which overstates the value. For long lifetimes, apply a discount rate in a fuller model.',
      ],
    ],
    fields: [
      f.num('ov', 'Average order value ($)', 50, { min: 0, step: 1 }),
      f.num('opy', 'Orders per year', 4, { min: 0, step: 1 }),
      f.num('yrs', 'Years retained', 5, { min: 0, step: 0.5 }),
      f.num('m', 'Gross margin (%)', 30, { min: 0, max: 100, step: 1 }),
      f.num('cac', 'Cost to win a customer ($)', 100, { min: 0, step: 5 }),
    ],
    run: (v) => {
      const [ov, opy, yrs, m, cac] = [num(v.ov), num(v.opy), num(v.yrs), num(v.m), num(v.cac)];
      if (![ov, opy, yrs, m, cac].every((x) => x >= 0)) return [msg('error', 'Enter numbers of zero or more.')];
      const rev = ov * opy * yrs;
      const ltv = rev * (m / 100);
      return [
        stats(
          ['Lifetime revenue', `$${money(rev)}`],
          ['Customer lifetime value', `$${money(ltv)}`],
          ['Net of acquisition cost', `$${money(ltv - cac)}`],
          ['LTV to CAC ratio', cac > 0 ? r4(ltv / cac) : 'Not defined with zero cost'],
        ),
      ];
    },
    checks: [
      { includes: ['Lifetime revenue: $1,000.00', 'Customer lifetime value: $300.00', 'Net of acquisition cost: $200.00', 'LTV to CAC ratio: 3'] },
      { values: { m: '-1' }, includes: ['zero or more'] },
    ],
    related: ['roi-quick-calculator', 'gross-profit-calculator'],
  }),
  BUSINESS({
    slug: 'cost-per-use-calculator',
    name: 'Cost Per Use Calculator',
    title: 'Cost Per Use Calculator: Is It Worth the Price?',
    desc: 'Divide the price of an item by how often you use it to see the cost per use, with an option to add running costs. Free and instant.',
    lead: 'Enter a price and how many times you will use the item to see what each use costs.',
    about:
      'A pricey item can be cheaper than a cheap one if you use it a lot. The cost per use divides the price by the number of uses, so a 120 jacket worn 30 times costs 4 each time, and the figure falls with every extra use. The tool can add a running cost per use, such as fuel, cleaning or a subscription share. Use it to compare a purchase with renting, or one product with another.',
    steps: ['Enter the price.', 'Enter the number of times you will use it.', 'Add any running cost per use.'],
    faq: [
      [
        'Why use cost per use?',
        'It shows the real price of something you use again and again, and it can justify a higher quality purchase that lasts longer than a cheap one.',
      ],
      [
        'How do I estimate the number of uses?',
        'Count how often you would use it a week and multiply by the weeks you expect to keep it. Be cautious, since people often overestimate use.',
      ],
      [
        'What are running costs?',
        'Costs you pay each time, such as fuel for a tool, dry cleaning for a coat or a pass for a gym visit. They add to the price share of each use.',
      ],
      [
        'Should I include resale value?',
        'If you plan to resell, subtract the expected resale price from the price first. The tool takes the net cost you enter.',
      ],
    ],
    fields: [
      f.num('p', 'Price ($)', 120, { min: 0, step: 1 }),
      f.num('u', 'Number of uses', 30, { min: 1, step: 1 }),
      f.num('run', 'Running cost per use ($)', 0, { min: 0, step: 0.5 }),
    ],
    run: (v) => {
      const [p, u, r] = [num(v.p), num(v.u), num(v.run)];
      if (!(p >= 0) || !(u >= 1) || !(r >= 0)) return [msg('error', 'Enter a price and running cost of zero or more and at least one use.')];
      return [
        stats(
          ['Price share per use', `$${money(p / u)}`],
          ['Total cost per use', `$${money(p / u + r)}`],
          ['Total cost over all uses', `$${money(p + r * u)}`],
        ),
      ];
    },
    checks: [
      { includes: ['Price share per use: $4.00', 'Total cost per use: $4.00', 'Total cost over all uses: $120.00'] },
      { values: { run: '1' }, includes: ['Total cost per use: $5.00', 'Total cost over all uses: $150.00'] },
      { values: { u: '0' }, includes: ['at least one use'] },
    ],
    related: ['unit-price-comparison', 'payback-period-calculator'],
  }),
];

export const GENERATORS_I = [
  GEN({
    slug: 'unique-random-numbers',
    name: 'Unique Random Numbers Generator',
    title: 'Unique Random Numbers: Pick Numbers With No Repeats',
    desc: 'Draw a set of different random whole numbers from a range, with no number repeated, sorted for easy reading. Free and instant.',
    lead: 'Choose a range and how many numbers you need, and get a set with no repeats.',
    about:
      'Drawing numbers without repeats is how a raffle, a lottery and a seating draw work. The tool shuffles the whole range and takes the first few, so every number has the same chance and none can appear twice. You choose the lowest and highest number and how many to draw, and the result is sorted so it is easy to check. You cannot draw more numbers than the range holds. In your browser each draw uses the secure random source.',
    steps: ['Enter the lowest and highest number.', 'Enter how many to draw.', 'Press generate for a fresh set.'],
    faq: [
      [
        'How is a repeat avoided?',
        'The tool picks each number from those still left, so a number that has been drawn cannot be drawn again. It is like taking numbered balls from a bag.',
      ],
      [
        'Why can I not draw more numbers than the range?',
        'Because there would not be enough different numbers. A range from 1 to 10 holds ten numbers, so you can draw at most ten with no repeats.',
      ],
      [
        'Are all numbers equally likely?',
        'Yes. Each number in the range has the same chance of being drawn, and the order the tool draws them in is hidden by the final sort.',
      ],
      [
        'Can I use it for a lottery?',
        'It can pick numbers for any game with no repeats, such as 6 from 49. It cannot make you win, since every combination is equally likely.',
      ],
    ],
    fields: [
      f.num('lo', 'Lowest number', 1, { step: 1 }),
      f.num('hi', 'Highest number', 49, { step: 1 }),
      f.num('n', 'How many', 6, { min: 1, max: 1000, step: 1 }),
    ],
    run: (v, ctx) => {
      const [lo, hi, n] = [num(v.lo), num(v.hi), num(v.n)];
      if (![lo, hi, n].every(Number.isInteger) || hi < lo || n < 1)
        return [msg('error', 'Enter whole numbers, with the highest at least the lowest and at least one number to draw.')];
      const size = hi - lo + 1;
      if (size > 100000) return [msg('error', 'The range can hold at most 100,000 numbers.')];
      if (n > size) return [msg('error', `The range holds only ${size} numbers, so you cannot draw ${n} different ones.`)];
      const pool = Array.from({ length: size }, (_x, i) => lo + i);
      for (let i = 0; i < n; i++) {
        const j = i + ctx.int(size - i);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return [
        {
          kind: 'list',
          label: 'Numbers',
          items: pool
            .slice(0, n)
            .sort((a, b) => a - b)
            .map(String),
          copy: true,
        },
        msg('info', 'Sample at build time; press the button for a new draw in your browser.'),
      ];
    },
    checks: [
      { includes: ['Sample at build time; press the button for a new draw'] },
      { values: { hi: '3', n: '5' }, includes: ['holds only 3 numbers'] },
      { values: { hi: '0' }, includes: ['at least the lowest'] },
    ],
    related: ['lottery-number-generator', 'random-number-generator'],
  }),
];
