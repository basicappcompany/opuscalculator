import { SOCIAL_H } from './batch-eighteen';
import { SOCIAL_G } from './batch-fourteen';
import { SOCIAL_F } from './batch-eleven';
import { SOCIAL_E } from './batch-ten';
import { SOCIAL_D } from './batch-nine';
import { SOCIAL_C } from './batch-six';
import { SOCIAL_B } from './batch-three';
import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('social');
const chars = (s: string): number => [...s].length;
const mapRange = (s: string, upper: number, lower: number, digit?: number, except: Record<string, string> = {}): string =>
  [...s]
    .map((c) => {
      if (except[c]) return except[c];
      const cp = c.codePointAt(0) ?? 0;
      if (cp >= 65 && cp <= 90) return String.fromCodePoint(upper + cp - 65);
      if (cp >= 97 && cp <= 122) return String.fromCodePoint(lower + cp - 97);
      if (digit !== undefined && cp >= 48 && cp <= 57) return String.fromCodePoint(digit + cp - 48);
      return c;
    })
    .join('');

const FLIP: Record<string, string> = {
  a: 'ɐ',
  b: 'q',
  c: 'ɔ',
  d: 'p',
  e: 'ǝ',
  f: 'ɟ',
  g: 'ƃ',
  h: 'ɥ',
  i: 'ᴉ',
  j: 'ɾ',
  k: 'ʞ',
  l: 'l',
  m: 'ɯ',
  n: 'u',
  o: 'o',
  p: 'd',
  q: 'b',
  r: 'ɹ',
  s: 's',
  t: 'ʇ',
  u: 'n',
  v: 'ʌ',
  w: 'ʍ',
  x: 'x',
  y: 'ʎ',
  z: 'z',
  A: '∀',
  C: 'Ɔ',
  E: 'Ǝ',
  F: 'Ⅎ',
  G: '⅁',
  H: 'H',
  I: 'I',
  J: 'ſ',
  L: '⅂',
  M: 'W',
  N: 'N',
  O: 'O',
  P: 'Ԁ',
  R: 'ᴚ',
  S: 'S',
  T: '⊥',
  U: '∩',
  V: 'Λ',
  W: 'M',
  X: 'X',
  Y: '⅄',
  Z: 'Z',
  '1': 'Ɩ',
  '2': 'ᄅ',
  '3': 'Ɛ',
  '4': 'ㄣ',
  '5': 'ϛ',
  '6': '9',
  '7': 'ㄥ',
  '8': '8',
  '9': '6',
  '0': '0',
  '.': '˙',
  ',': "'",
  '?': '¿',
  '!': '¡',
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '{': '}',
  '}': '{',
  '<': '>',
  '>': '<',
  _: '‾',
  "'": ',',
};

const STYLES: [string, (s: string) => string][] = [
  ['Bold', (s) => mapRange(s, 0x1d400, 0x1d41a, 0x1d7ce)],
  ['Italic', (s) => mapRange(s, 0x1d434, 0x1d44e, undefined, { h: 'ℎ' })],
  ['Bold italic', (s) => mapRange(s, 0x1d468, 0x1d482)],
  ['Sans-serif', (s) => mapRange(s, 0x1d5a0, 0x1d5ba, 0x1d7e2)],
  ['Sans-serif bold', (s) => mapRange(s, 0x1d5d4, 0x1d5ee, 0x1d7ec)],
  ['Monospace', (s) => mapRange(s, 0x1d670, 0x1d68a, 0x1d7f6)],
  ['Double-struck', (s) => mapRange(s, 0x1d538, 0x1d552, 0x1d7d8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' })],
  [
    'Circled',
    (s) =>
      mapRange(s, 0x24b6, 0x24d0)
        .replace(/[1-9]/g, (d) => String.fromCodePoint(0x2460 + Number(d) - 1))
        .replace(/0/g, '⓪'),
  ],
  ['Fullwidth', (s) => mapRange(s, 0xff21, 0xff41, 0xff10).replace(/ /g, '　')],
  ['Strikethrough', (s) => [...s].map((c) => (c === ' ' ? c : `${c}̶`)).join('')],
  ['Underline', (s) => [...s].map((c) => (c === ' ' ? c : `${c}̲`)).join('')],
];

export const SOCIAL: ReturnType<typeof T>[] = [
  T({
    slug: 'social-character-counter',
    name: 'Social Media Character Counter',
    title: 'Social Media Character Counter: Limits for X, Instagram and More',
    desc: 'Count the characters in a post and see how many are left on X, Instagram, TikTok, LinkedIn, YouTube and Facebook. Free, private and instant.',
    lead: 'Type a post and see at once how much room is left on each major platform.',
    about:
      'Each network allows a different length: a short post on X, a long caption on Instagram, and a title or description on YouTube. Type once and compare your text against all of them. Counts are in characters as you see them, so an emoji counts as one. Platforms change their limits, so check the current rule before you rely on an edge case.',
    steps: ['Type or paste your post.', 'Read the table of limits.', 'Trim the text until it fits where you will post it.'],
    faq: [
      [
        'Do links count in full?',
        'Not everywhere. X counts any link as a fixed 23 characters, whatever its length. This tool counts every character, so it errs on the side of caution.',
      ],
      [
        'How are emoji counted?',
        'As one character each here. Some platforms count certain emoji as two, so leave a little room if your post is close to the limit.',
      ],
      [
        'Are these limits current?',
        'They are the commonly published limits and platforms change them from time to time. Treat the table as a guide and check the platform when a post is tight.',
      ],
      [
        'Why does the shorter limit matter?',
        'Many people read only the first part of a caption before a "more" link. Put the key message in the first line even if the limit is longer.',
      ],
    ],
    fields: [f.area('text', 'Your post', 'Hello world! #launch', { rows: 6 })],
    run: (v) => {
      const n = chars(v.text);
      const rows: [string, number][] = [
        ['X (Twitter) post', 280],
        ['Instagram caption', 2200],
        ['TikTok caption', 2200],
        ['LinkedIn post', 3000],
        ['YouTube title', 100],
        ['YouTube description', 5000],
        ['Facebook post', 63206],
        ['SMS (single message)', 160],
      ];
      return [
        stats(['Characters', `${n}`], ['Words', `${v.text.trim() ? v.text.trim().split(/\s+/).length : 0}`]),
        {
          kind: 'table',
          head: ['Platform', 'Used', 'Limit', 'Left'],
          rows: rows.map(([p, lim]) => [p, String(n), String(lim), n <= lim ? String(lim - n) : `Over by ${n - lim}`]),
        },
      ];
    },
    checks: [
      { includes: ['Characters: 20', 'Words: 3', 'X (Twitter) post\t20\t280\t260', 'YouTube title\t20\t100\t80'] },
      { values: { text: 'x'.repeat(300) }, includes: ['X (Twitter) post\t300\t280\tOver by 20'] },
    ],
    wave: 1,
    related: ['character-counter', 'thread-splitter', 'hashtag-formatter'],
  }),
  T({
    slug: 'thread-splitter',
    name: 'Thread Splitter',
    title: 'Thread Splitter: Split a Long Text Into Numbered Posts',
    desc: 'Split a long text into numbered posts that fit a character limit, breaking at word boundaries. Ideal for X threads. Free and private.',
    lead: 'Paste a long text and get numbered posts that each fit the limit.',
    about:
      'The text is cut into pieces that each fit your limit, breaking at spaces so no word is split, with room kept for a number such as 2/5 at the end. It is made for threads on X and any platform with a short post limit. Review the breaks yourself, since a machine does not know where an idea ends.',
    steps: ['Paste your text.', 'Set the character limit.', 'Copy each numbered post.'],
    faq: [
      ['Where does it break the text?', 'At the last space before the limit, so words stay whole. Existing line breaks inside the text are kept.'],
      [
        'Why does it reserve room?',
        'Each post ends with its number, such as 3/7, so the limit applies to the text plus that number. Posts are measured with the number in place.',
      ],
      ['Can I turn numbering off?', 'Yes, untick it and the full limit is available to each piece.'],
      [
        'What limit should I use?',
        '280 for X. For other platforms use their own limit, such as 500 for some networks. The tool works with any number from 20 up.',
      ],
    ],
    fields: [
      f.area('text', 'Your text', 'This is a sample post about launching a product. '.repeat(7).trim(), { rows: 8 }),
      f.num('limit', 'Character limit', 280, { min: 20, max: 5000, step: 1 }),
      f.check('numbers', 'Add 1/n numbering', true),
    ],
    run: (v) => {
      const limit = Math.max(20, Math.floor(Number(v.limit) || 280));
      const room = isOn(v.numbers) ? limit - 7 : limit;
      const words = v.text.trim().split(/ +/);
      const pieces: string[] = [];
      let cur = '';
      for (const w of words) {
        const next = cur ? `${cur} ${w}` : w;
        if (chars(next) > room && cur) {
          pieces.push(cur);
          cur = w;
        } else cur = next;
      }
      if (cur) pieces.push(cur);
      if (!pieces.length) return [msg('info', 'Paste some text to split.')];
      const posts = pieces.map((p, i) => (isOn(v.numbers) && pieces.length > 1 ? `${p} ${i + 1}/${pieces.length}` : p));
      return [
        stats(['Posts', `${posts.length}`], ['Longest', `${Math.max(...posts.map(chars))} characters`]),
        ...posts.map((p, i): Block => text(p, { label: `Post ${i + 1}`, rows: 4 })),
      ];
    },
    checks: [{ includes: ['Posts: 2', '1/2', '2/2'] }, { values: { text: 'Short text' }, includes: ['Posts: 1', 'Longest: 10 characters'] }],
    related: ['social-character-counter', 'character-counter'],
  }),
  T({
    slug: 'hashtag-formatter',
    name: 'Hashtag Generator and Formatter',
    title: 'Hashtag Formatter: Turn Phrases Into Clean Hashtags',
    desc: 'Turn phrases into hashtags in CamelCase, lower case or upper case, with punctuation and spaces removed. Free, private and instant.',
    lead: 'Paste phrases, one per line, and get ready-to-use hashtags.',
    about:
      'Each line becomes a hashtag: spaces and punctuation are dropped and, in CamelCase, each word starts with a capital so the tag is easy to read and works with screen readers. Accents and letters from other alphabets are kept. Use a handful of relevant tags per post rather than a long list, which can look like spam.',
    steps: ['Type one phrase per line.', 'Choose the style.', 'Copy the hashtags.'],
    faq: [
      [
        'Why use CamelCase?',
        'A capital at the start of each word makes #SummerSale readable, and screen readers can read it word by word, unlike #summersale.',
      ],
      [
        'What characters are removed?',
        'Spaces and punctuation. Letters and digits are kept, so #Café2026 stays as it is. A hashtag cannot contain spaces or symbols.',
      ],
      [
        'How many hashtags should I use?',
        'A few relevant ones. Platforms and studies differ, but a short list of precise tags usually beats a block of broad ones.',
      ],
      ['Should a hashtag start with a number?', 'It can, but a tag with only digits is often not turned into a link. Add a word, such as #Year2026.'],
    ],
    fields: [
      f.area('text', 'Phrases (one per line)', 'summer sale\nNew Product Launch!\nfitness tips 2026', { rows: 5 }),
      f.select('style', 'Style', 'camel', [
        ['camel', 'CamelCase'],
        ['lower', 'lower case'],
        ['upper', 'UPPER CASE'],
      ]),
    ],
    run: (v) => {
      const tags = v.text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
          const w = l.match(/[\p{L}\p{N}]+/gu) ?? [];
          const body =
            v.style === 'lower'
              ? w.join('').toLowerCase()
              : v.style === 'upper'
                ? w.join('').toUpperCase()
                : w.map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('');
          return body ? `#${body}` : '';
        })
        .filter(Boolean);
      return [{ kind: 'list', label: 'Hashtags', items: tags, copy: true }, text(tags.join(' '), { label: 'On one line', rows: 2 })];
    },
    checks: [
      { includes: ['#SummerSale', '#NewProductLaunch', '#FitnessTips2026', '#SummerSale #NewProductLaunch #FitnessTips2026'] },
      { values: { style: 'lower' }, includes: ['#newproductlaunch'] },
    ],
    related: ['extract-hashtags', 'social-character-counter'],
  }),
  T({
    slug: 'fancy-text-generator',
    name: 'Fancy Text Generator',
    title: 'Fancy Text Generator: Bold, Italic and Cool Fonts to Copy',
    desc: 'Turn plain text into bold, italic, circled, monospace and other Unicode styles you can paste into bios and posts. Free and instant.',
    lead: 'Type your text and copy it in bold, italic, circled and other styles that work in any bio or post.',
    about:
      'These are not fonts but real Unicode characters that look like styled letters, so they paste into a bio, a name or a post on sites that offer no formatting. Screen readers may read them badly, as the letters are maths symbols, and search may not match them, so use them sparingly and never for important text.',
    steps: ['Type your text.', 'Find the style you like.', 'Copy it into your bio or post.'],
    faq: [
      [
        'Are these real fonts?',
        'No. They are Unicode symbols designed for mathematics that happen to look like styled letters. They work wherever Unicode text is shown.',
      ],
      [
        'Why might they look broken?',
        'Some devices lack the symbols and show empty boxes. Newer phones and computers show them, but a few older systems do not.',
      ],
      [
        'Are they accessible?',
        'Poorly. Screen readers often spell each character as a maths symbol, so do not use them for anything a visitor must read, such as a name or a call to action.',
      ],
      ['Do they work in search?', 'Usually not. A search for "hello" will not match the bold version, so avoid them in titles you want people to find.'],
    ],
    fields: [f.text('text', 'Your text', 'Hello World 2026')],
    run: (v) => [{ kind: 'table', head: ['Style', 'Result'], rows: STYLES.map(([n, fn]) => [n, fn(v.text)]) }],
    checks: [
      { includes: ['Bold\t𝐇𝐞𝐥𝐥𝐨 𝐖𝐨𝐫𝐥𝐝 𝟐𝟎𝟐𝟔', 'Italic\t𝐻𝑒𝑙𝑙𝑜 𝑊𝑜𝑟𝑙𝑑 2026', 'Monospace\t𝙷𝚎𝚕𝚕𝚘 𝚆𝚘𝚛𝚕𝚍 𝟸𝟶𝟸𝟼', 'Circled\tⒽⓔⓛⓛⓞ Ⓦⓞⓡⓛⓓ ②⓪②⑥'] },
      { values: { text: 'h' }, includes: ['Italic\tℎ'] },
    ],
    wave: 1,
    keywords: ['font generator', 'cool text'],
    related: ['upside-down-text', 'case-converter'],
  }),
  T({
    slug: 'upside-down-text',
    name: 'Upside Down Text Generator',
    title: 'Upside Down Text Generator: Flip Your Text Over',
    desc: 'Flip text upside down with Unicode characters you can copy into a post, bio or message. Free, private and instant.',
    lead: 'Turn your text upside down and copy it into any post or message.',
    about:
      'Each letter is replaced by a character that looks like the letter turned over, and the order is reversed, so a line reads properly when you turn the screen around. It uses ordinary Unicode characters, so it pastes anywhere. Not every letter has a perfect match, and screen readers will read the result poorly, so keep it for fun.',
    steps: ['Type your text.', 'Copy the flipped result.', 'Paste it into your post.'],
    faq: [
      [
        'How does it work?',
        'Each letter maps to a similar-looking character from other alphabets and symbol sets, and the whole line is written backwards so it reads naturally when flipped.',
      ],
      [
        'Why do some letters look odd?',
        'Not every letter has a perfect upside-down twin in Unicode. The closest match is used, and a few capitals look slightly different.',
      ],
      ['Will it work everywhere?', 'On any device that shows the Unicode characters used. Rare symbols may appear as empty boxes on very old systems.'],
      ['Is it accessible?', 'No. Screen readers read each odd character separately, so avoid it for anything that must be understood.'],
    ],
    fields: [f.text('text', 'Your text', 'Hello World')],
    run: (v) => [
      text(
        [...v.text]
          .reverse()
          .map((c) => FLIP[c] ?? c)
          .join(''),
        { label: 'Flipped text', rows: 3 },
      ),
    ],
    checks: [{ includes: ['plɹoM ollǝH'] }, { values: { text: 'abc' }, includes: ['ɔqɐ'] }],
    related: ['fancy-text-generator', 'reverse-lines'],
  }),
  T({
    slug: 'whatsapp-link-generator',
    name: 'WhatsApp Link Generator',
    title: 'WhatsApp Link Generator: Click-to-Chat Links With a Message',
    desc: 'Create a wa.me link that opens a WhatsApp chat with a phone number and a prefilled message. Free, private and instant.',
    lead: 'Build a link that opens a WhatsApp chat with your number and a message already typed.',
    about:
      'A wa.me link opens WhatsApp with a conversation to the number you give, and can include a first message. Enter the number with its country code; spaces, brackets, dashes and the plus sign are removed for you. Put the link on a website, a social bio or a QR code so customers can write to you in one tap.',
    steps: ['Enter the phone number with the country code.', 'Type the starting message.', 'Copy the link.'],
    faq: [
      [
        'Which number format is needed?',
        'The full international number with the country code and no leading zeros or plus sign. The tool removes spaces, dashes, brackets and a plus sign for you.',
      ],
      [
        'Does the person need to save my number?',
        'No. The link opens a chat with the number even if it is not in their contacts, as long as it is a WhatsApp account.',
      ],
      [
        'Can I use it for business?',
        'Yes. It is a common way to let customers start a chat. For many chats a day, WhatsApp Business has tools for replies and catalogues.',
      ],
      [
        'Is the message sent automatically?',
        'No. It is typed into the box for the visitor, who must press send, so nobody receives a message without agreeing to it.',
      ],
    ],
    fields: [f.text('phone', 'Phone number with country code', '+44 7700 900123'), f.area('message', 'Message (optional)', 'Hello there', { rows: 3 })],
    run: (v) => {
      const d = v.phone.replace(/\D/g, '').replace(/^00/, '');
      if (d.length < 8 || d.length > 15) return [msg('error', 'Enter the full international number, 8 to 15 digits including the country code.')];
      const link = `https://wa.me/${d}${v.message.trim() ? `?text=${encodeURIComponent(v.message.trim())}` : ''}`;
      return [text(link, { label: 'Link', mono: true, rows: 3 })];
    },
    checks: [
      { includes: ['https://wa.me/447700900123?text=Hello%20there'] },
      { values: { message: '' }, includes: ['https://wa.me/447700900123'] },
      { values: { phone: '12' }, includes: ['8 to 15 digits'] },
    ],
    related: ['mailto-link-generator', 'url-encoder'],
  }),
];

export default [...SOCIAL, ...SOCIAL_B, ...SOCIAL_C, ...SOCIAL_D, ...SOCIAL_E, ...SOCIAL_F, ...SOCIAL_G, ...SOCIAL_H];
