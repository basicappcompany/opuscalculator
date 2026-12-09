import { GENERATORS_L } from './batch-thirty';
import { GENERATORS_K } from './batch-nineteen';
import { GENERATORS_J } from './batch-seventeen';
import { GENERATORS_I } from './batch-fifteen';
import { GENERATORS_G } from './batch-nine';
import { GENERATORS_F } from './batch-eight';
import { GENERATORS_E } from './batch-seven';
import { GENERATORS_D } from './batch-six';
import { GENERATORS_C } from './batch-five';
import { GENERATORS_B } from './batch-four';
import { f, isOn, msg, stats, text } from '../engine';
import type { Block, RunContext } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('generators');
const clampInt = (raw: string, lo: number, hi: number, def: number): number => {
  const v = Math.floor(Number(raw));
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
};
const pick = (ctx: RunContext, s: string | string[]): string => (typeof s === 'string' ? s.charAt(ctx.int(s.length)) : s[ctx.int(s.length)]);
const shuffle = <A>(ctx: RunContext, a: A[]): A[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = ctx.int(i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};
const note = (ctx: RunContext): Block[] =>
  ctx.secure ? [] : [msg('info', 'This first example is a fixed sample. Press Generate again to make a real one in your browser.')];

const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?';
const AMBIGUOUS = /[O0oIl1|]/g;

const WORDS =
  'anchor apple arrow autumn badge bakery banjo basket beacon berry bicycle blanket bonfire bridge butter cabin candle canyon carpet castle cedar cherry cliff clover cobalt comet compass copper cricket crystal dawn desert dolphin dragon eagle ember falcon feather fern forest fossil galaxy garden ginger glacier granite harbor hazel hollow honey island jasmine jungle kettle kitten ladder lagoon lantern lemon lilac lizard maple marble meadow meteor mirror mosaic mountain nectar nimbus ocean olive orchid otter paddle pebble pepper pillow planet pocket pumpkin quartz rabbit raven ribbon river rocket saddle sailor shadow silver spruce summit sunset thunder timber tulip velvet violet walnut whisper willow window winter yonder zephyr'.split(
    ' ',
  );

export const GENERATORS: ReturnType<typeof T>[] = [
  T({
    slug: 'password-generator',
    name: 'Password Generator',
    title: 'Password Generator: Strong Random Passwords in Your Browser',
    desc: 'Make strong random passwords with your own length and character sets, with an entropy estimate. Generated on your device and never sent or stored.',
    lead: 'Create a strong random password in one click, with the length and character types you choose.',
    about:
      "Each character is drawn at random from the sets you tick, using your browser's cryptographic random number generator. A password is built to include at least one character from every set you chose. Nothing is sent over the network or saved, so the password exists only on your screen until you copy it.",
    steps: ['Set the length and tick the character types.', 'Press Generate again for a new password.', 'Copy it into your password manager.'],
    faq: [
      [
        'How long should a password be?',
        'Sixteen characters or more is a good default. Length adds strength faster than symbols do, and a password manager means you never have to remember it.',
      ],
      [
        'Is this generator safe to use?',
        'It runs in your browser with cryptographic randomness and sends nothing anywhere. The first example on the page is a fixed sample, so always press Generate again before using one.',
      ],
      [
        'What does the entropy figure mean?',
        'Entropy in bits estimates how many guesses an attacker needs. Every extra bit doubles the work, and above about eighty bits a random password is out of reach for guessing.',
      ],
      [
        'Why exclude look-alike characters?',
        'Letters and digits such as O, 0, l and 1 are easy to misread when you type a password by hand. Excluding them costs a little strength but avoids mistakes.',
      ],
    ],
    regenerate: true,
    fields: [
      f.num('length', 'Length', 16, { min: 4, max: 128, step: 1 }),
      f.check('lower', 'Lower case letters', true),
      f.check('upper', 'Upper case letters', true),
      f.check('digits', 'Digits', true),
      f.check('symbols', 'Symbols', true),
      f.check('noAmbiguous', 'Leave out look-alike characters (O 0 l 1)'),
    ],
    run: (v, ctx) => {
      const length = clampInt(v.length, 4, 128, 16);
      const sets = [isOn(v.lower) && LOWER, isOn(v.upper) && UPPER, isOn(v.digits) && DIGITS, isOn(v.symbols) && SYMBOLS].filter(Boolean) as string[];
      const clean = sets.map((s) => (isOn(v.noAmbiguous) ? s.replace(AMBIGUOUS, '') : s));
      if (!clean.length) return [msg('error', 'Tick at least one character type.')];
      const pool = clean.join('');
      const chars = clean.map((s) => pick(ctx, s));
      while (chars.length < length) chars.push(pick(ctx, pool));
      const pw = shuffle(ctx, chars).slice(0, length).join('');
      const bits = Math.round(length * Math.log2(pool.length));
      return [
        ...note(ctx),
        text(pw, { label: 'Password', mono: true, rows: 2 }),
        stats(
          ['Length', `${length}`],
          ['Entropy', `${bits} bits`],
          ['Strength', bits >= 100 ? 'Very strong' : bits >= 70 ? 'Strong' : bits >= 50 ? 'Fair' : 'Weak'],
        ),
      ];
    },
    checks: [
      { includes: ['Length: 16', 'Entropy: 103 bits', 'Very strong'] },
      { values: { lower: 'false', upper: 'false', digits: 'false', symbols: 'false' }, includes: ['Tick at least one'] },
      { values: { length: '6', upper: 'false', symbols: 'false', digits: 'false' }, includes: ['Length: 6', 'Weak'] },
    ],
    wave: 1,
    related: ['passphrase-generator', 'pin-generator', 'password-strength-checker'],
    keywords: ['random password'],
  }),
  T({
    slug: 'passphrase-generator',
    name: 'Passphrase Generator',
    title: 'Passphrase Generator: Memorable Random Word Passwords',
    desc: 'Generate a memorable passphrase from random words, with your choice of word count, separator and capitals. Made in your browser, never stored.',
    lead: 'Build a passphrase of random words that is easy to remember and hard to guess.',
    about:
      'Words are picked at random from a list of 106 words, so each word adds about six and three-quarter bits of entropy. Four or five words joined with a separator make a phrase you can type from memory. The strength figure shows the total, which depends on the number of words and not on how clever they look.',
    steps: ['Choose how many words you want.', 'Pick a separator and options.', 'Copy the passphrase or press Generate again.'],
    faq: [
      [
        'Is a passphrase better than a password?',
        'For something you must remember, yes. Five random words are easier to type and recall than sixteen random symbols, and can be just as hard to guess.',
      ],
      [
        'How many words do I need?',
        'Five words from this list give about thirty-four bits, fine for a throwaway account. Use six or more, or add digits, for anything important, and use a password manager when you can.',
      ],
      [
        'Why is the word list so short?',
        'A short list keeps the page light and the words familiar. Strength comes from the count of words, so adding another word makes up for the small list.',
      ],
      [
        'Can I choose the words myself?',
        'Not here. Picking words yourself makes them predictable. The value of a passphrase comes from the random choice, so let the generator do it.',
      ],
    ],
    regenerate: true,
    fields: [
      f.num('words', 'Number of words', 5, { min: 3, max: 12, step: 1 }),
      f.select('sep', 'Separator', '-', [
        ['-', 'Hyphen'],
        [' ', 'Space'],
        ['.', 'Full stop'],
        ['_', 'Underscore'],
        ['', 'None'],
      ]),
      f.check('caps', 'Capitalise each word'),
      f.check('number', 'Add a number at the end'),
    ],
    run: (v, ctx) => {
      const count = clampInt(v.words, 3, 12, 5);
      const ws = Array.from({ length: count }, () => {
        const w = pick(ctx, WORDS);
        return isOn(v.caps) ? w.charAt(0).toUpperCase() + w.slice(1) : w;
      });
      let phrase = ws.join(v.sep);
      let bits = count * Math.log2(WORDS.length);
      if (isOn(v.number)) {
        phrase += `${v.sep}${ctx.int(100)}`;
        bits += Math.log2(100);
      }
      return [...note(ctx), text(phrase, { label: 'Passphrase', mono: true, rows: 2 }), stats(['Words', `${count}`], ['Entropy', `${Math.round(bits)} bits`])];
    },
    checks: [{ includes: ['Words: 5', 'Entropy: 34 bits'] }, { values: { words: '6', number: 'true' }, includes: ['Words: 6', 'Entropy: 47 bits'] }],
    related: ['password-generator', 'pin-generator'],
  }),
  T({
    slug: 'pin-generator',
    name: 'PIN Generator',
    title: 'PIN Generator: Random Numeric PINs of Any Length',
    desc: 'Generate random numeric PINs of 4 to 12 digits, avoiding obvious patterns like 1234 or 0000 if you choose. Made in your browser, never stored.',
    lead: 'Make a random PIN of the length you need, and skip easy-to-guess patterns.',
    about:
      "A PIN is a short number, so it is only as strong as it is random. Digits are drawn with your browser's cryptographic generator, and an optional filter rejects repeats like 1111 and straight runs like 1234 or 4321, which attackers try first. PINs are weak by nature, so rely on a lockout limit as well.",
    steps: ['Choose the number of digits.', 'Switch the pattern filter on or off.', 'Press Generate again until you like the PIN.'],
    faq: [
      [
        'How many digits should a PIN have?',
        'Six or more is better than four, since each digit multiplies the possibilities by ten. Many devices limit attempts, which does more for safety than length.',
      ],
      [
        'Which PINs are the most guessed?',
        'Repeats like 0000 and 1111, runs like 1234, and dates such as birth years. The filter here rejects repeats and straight runs, but never use a date.',
      ],
      [
        'Is a random PIN really safer?',
        'Yes. People choose predictable numbers, and a random one has no pattern to guess. Write it down or store it safely if you cannot remember it.',
      ],
      [
        'Can I reuse a PIN?',
        'Avoid it. If one card or app leaks it, every other place that shares it is exposed. Use different PINs for different things where you can.',
      ],
    ],
    regenerate: true,
    fields: [f.num('digits', 'Digits', 6, { min: 4, max: 12, step: 1 }), f.check('filter', 'Avoid repeats and straight runs', true)],
    run: (v, ctx) => {
      const n = clampInt(v.digits, 4, 12, 6);
      let pin = '';
      for (let tries = 0; tries < 200; tries++) {
        pin = Array.from({ length: n }, () => pick(ctx, DIGITS)).join('');
        if (!isOn(v.filter)) break;
        const d = [...pin].map(Number);
        const same = d.every((x) => x === d[0]);
        const up = d.every((x, i) => i === 0 || x === d[i - 1] + 1);
        const down = d.every((x, i) => i === 0 || x === d[i - 1] - 1);
        if (!same && !up && !down) break;
      }
      return [...note(ctx), text(pin, { label: 'PIN', mono: true, rows: 1 }), stats(['Digits', `${n}`], ['Combinations', (10 ** n).toLocaleString('en-US')])];
    },
    checks: [{ includes: ['Digits: 6', 'Combinations: 1,000,000'] }, { values: { digits: '4' }, includes: ['Combinations: 10,000'] }],
    related: ['password-generator', 'random-number-generator'],
  }),
  T({
    slug: 'uuid-generator',
    name: 'UUID Generator',
    title: 'UUID Generator: Random Version 4 UUIDs in Bulk',
    desc: 'Generate random version 4 UUIDs in bulk, in lower or upper case, with or without hyphens or braces. Made in your browser, free to copy.',
    lead: 'Create one or many random version 4 UUIDs, formatted the way your code expects.',
    about:
      'A version 4 UUID is a 128-bit identifier with 122 random bits, written as 32 hexadecimal digits in five groups. The chance of two matching is negligible, so they work as database keys and request IDs without a central counter. Choose the case and the braces or hyphens your system wants.',
    steps: ['Set how many UUIDs you need.', 'Pick the format.', 'Copy the list.'],
    faq: [
      [
        'What is a UUID?',
        'A universally unique identifier: 128 bits written as 32 hex digits in the pattern 8-4-4-4-12, used to label records without checking a central list.',
      ],
      [
        'Can two UUIDs ever be the same?',
        'In theory yes, in practice no. You would need to make billions per second for decades before a repeat became likely.',
      ],
      [
        'What does version 4 mean?',
        'It marks a UUID made from random numbers. The version digit 4 sits at the start of the third group and the variant digit in the fourth is 8, 9, a or b.',
      ],
      [
        'Are UUIDs secret?',
        'No. They are unique, not unguessable by design, so do not use one as a password or a long-lived access token without other protection.',
      ],
    ],
    regenerate: true,
    fields: [
      f.num('count', 'How many', 5, { min: 1, max: 500, step: 1 }),
      f.select('format', 'Format', 'standard', [
        ['standard', 'Standard (lower case, hyphens)'],
        ['upper', 'Upper case'],
        ['plain', 'No hyphens'],
        ['braces', 'In braces'],
      ]),
    ],
    run: (v, ctx) => {
      const count = clampInt(v.count, 1, 500, 5);
      const hex = '0123456789abcdef';
      const one = (): string => {
        const h = Array.from({ length: 32 }, () => pick(ctx, hex));
        h[12] = '4';
        h[16] = pick(ctx, '89ab');
        const s = `${h.slice(0, 8).join('')}-${h.slice(8, 12).join('')}-${h.slice(12, 16).join('')}-${h.slice(16, 20).join('')}-${h.slice(20).join('')}`;
        return v.format === 'upper' ? s.toUpperCase() : v.format === 'plain' ? s.replace(/-/g, '') : v.format === 'braces' ? `{${s}}` : s;
      };
      const list = Array.from({ length: count }, one);
      return [...note(ctx), text(list.join('\n'), { label: 'UUIDs', mono: true, rows: Math.min(12, count + 1) }), stats(['Generated', `${count}`])];
    },
    checks: [{ includes: ['Generated: 5'] }, { values: { count: '1', format: 'plain' }, includes: ['Generated: 1'] }],
    wave: 1,
    related: ['random-string-generator', 'api-key-generator'],
    keywords: ['guid generator'],
  }),
  T({
    slug: 'random-string-generator',
    name: 'Random String Generator',
    title: 'Random String Generator: Letters, Numbers and Custom Characters',
    desc: 'Generate random strings of any length from letters, digits, symbols or your own character set, in bulk. Made in your browser and never stored.',
    lead: 'Produce random strings from the characters you choose, one or many at a time.',
    about:
      "Pick the length, the number of strings and the characters allowed: letters, digits, or a custom set that you type. Each character is drawn independently with the browser's cryptographic generator. It suits test data, voucher codes, temporary IDs and sample tokens, though it is not meant for long-term secrets.",
    steps: ['Choose the length and how many strings.', 'Tick the character sets or enter your own.', 'Copy the results.'],
    faq: [
      [
        'Can I use my own characters?',
        'Yes. Type any characters into the custom box and only those are used. Repeat a character to make it more likely to appear.',
      ],
      [
        'Is this suitable for passwords?',
        'It can be, if you tick enough sets and use a long length, but the password generator also guarantees a mix of types and shows entropy.',
      ],
      [
        'Why is the first example always the same?',
        'Before the page loads, a fixed sample is shown so the page works without scripts. Press Generate again for new random strings.',
      ],
      ['How many strings can I make at once?', 'Up to a thousand per press. Beyond that, the page may feel slow while it builds and shows the list.'],
    ],
    regenerate: true,
    fields: [
      f.num('length', 'Length', 12, { min: 1, max: 256, step: 1 }),
      f.num('count', 'How many', 5, { min: 1, max: 1000, step: 1 }),
      f.check('lower', 'Lower case letters', true),
      f.check('upper', 'Upper case letters', true),
      f.check('digits', 'Digits', true),
      f.text('custom', 'Extra characters (optional)', ''),
    ],
    run: (v, ctx) => {
      const length = clampInt(v.length, 1, 256, 12);
      const count = clampInt(v.count, 1, 1000, 5);
      const pool = `${isOn(v.lower) ? LOWER : ''}${isOn(v.upper) ? UPPER : ''}${isOn(v.digits) ? DIGITS : ''}${v.custom}`;
      if (!pool) return [msg('error', 'Choose a character set or type some characters.')];
      const list = Array.from({ length: count }, () => Array.from({ length }, () => pick(ctx, [...pool])).join(''));
      return [
        ...note(ctx),
        text(list.join('\n'), { label: 'Strings', mono: true, rows: Math.min(12, count + 1) }),
        stats(['Length', `${length}`], ['Strings', `${count}`]),
      ];
    },
    checks: [{ includes: ['Length: 12', 'Strings: 5'] }, { values: { lower: 'false', upper: 'false', digits: 'false' }, includes: ['Choose a character set'] }],
    related: ['password-generator', 'uuid-generator', 'api-key-generator'],
  }),
  T({
    slug: 'api-key-generator',
    name: 'API Key Generator',
    title: 'API Key Generator: Random Hex and Base62 Tokens',
    desc: 'Generate random API keys and secret tokens in hex or base62 with an optional prefix, at a length you choose. Made in your browser, never stored.',
    lead: 'Create a random API key or secret token with an optional prefix such as sk_live_.',
    about:
      'Keys are built from cryptographic random bytes and written in hexadecimal or base62, which uses digits and both cases of letters. A prefix makes a key easy to recognise in logs and secret scanners. The strength shows in bits, so you can match it to the 128 or 256 bits most systems ask for.',
    steps: ['Pick the format and the length.', 'Add a prefix if you want one.', 'Copy the key into your secret store, not into code.'],
    faq: [
      [
        'How many bits does a key need?',
        'At least 128 bits is standard, and 256 bits is common for secrets. A 32 character hex key holds 128 bits and a 43 character base62 key holds about 256.',
      ],
      [
        'Why add a prefix?',
        'A prefix like sk_live_ lets scanners detect leaked keys and lets you tell test and live keys apart at a glance, without changing the random part.',
      ],
      [
        'Where should I store the key?',
        'In an environment variable or a secret manager, never in source code or a chat. If a key was ever committed, rotate it.',
      ],
      ['Is the key stored here?', 'No. It is made on your device and exists only on this page. Nothing is sent, so keep a copy yourself before leaving.'],
    ],
    regenerate: true,
    fields: [
      f.select('format', 'Format', 'hex', [
        ['hex', 'Hexadecimal'],
        ['base62', 'Base62 (letters and digits)'],
      ]),
      f.num('length', 'Length of the random part', 32, { min: 8, max: 128, step: 1 }),
      f.text('prefix', 'Prefix (optional)', 'sk_live_'),
    ],
    run: (v, ctx) => {
      const length = clampInt(v.length, 8, 128, 32);
      const set = v.format === 'base62' ? DIGITS + UPPER + LOWER : '0123456789abcdef';
      const key = v.prefix + Array.from({ length }, () => pick(ctx, set)).join('');
      return [
        ...note(ctx),
        text(key, { label: 'Key', mono: true, rows: 2 }),
        stats(['Random characters', `${length}`], ['Strength', `${Math.floor(length * Math.log2(set.length))} bits`]),
      ];
    },
    checks: [
      { includes: ['sk_live_', 'Random characters: 32', 'Strength: 128 bits'] },
      { values: { format: 'base62', length: '43' }, includes: ['Strength: 256 bits'] },
    ],
    related: ['uuid-generator', 'random-string-generator', 'password-generator'],
  }),
  T({
    slug: 'random-number-generator',
    name: 'Random Number Generator',
    title: 'Random Number Generator: Pick Numbers in Any Range',
    desc: 'Generate random whole numbers in any range, one or many, with or without repeats and sorted if you wish. Made in your browser, free to use.',
    lead: 'Draw random whole numbers between two values, with or without repeats.',
    about:
      "Set a lowest and highest number and how many you want. With repeats off, each number can appear once, like drawing from a hat, which suits raffles and lottery picks. With repeats on, every draw is independent, like rolling a die. The browser's random generator is used for each pick.",
    steps: ['Enter the lowest and highest numbers.', 'Choose how many and whether repeats are allowed.', 'Press Generate again for a new draw.'],
    faq: [
      [
        'Are the numbers truly random?',
        "They come from your browser's cryptographic generator, which is suitable for games and draws. The first sample on the page is fixed.",
      ],
      ['Can I draw without repeats?', 'Yes, switch repeats off and each number appears at most once. You cannot ask for more numbers than the range holds.'],
      ['Are the end values included?', 'Yes. Both the lowest and the highest number can come up, so 1 to 6 behaves like a die.'],
      [
        'Can I use it for a fair raffle?',
        'Yes, give each entry a number and draw. For a public draw, show the range and the result on screen so everyone can see it was fair.',
      ],
    ],
    regenerate: true,
    fields: [
      f.num('min', 'Lowest number', 1, { step: 1 }),
      f.num('max', 'Highest number', 100, { step: 1 }),
      f.num('count', 'How many', 5, { min: 1, max: 1000, step: 1 }),
      f.check('repeats', 'Allow repeats'),
      f.check('sort', 'Sort the result'),
    ],
    run: (v, ctx) => {
      const lo = Math.floor(Number(v.min));
      const hi = Math.floor(Number(v.max));
      const count = clampInt(v.count, 1, 1000, 5);
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) return [msg('error', 'The lowest number must not be above the highest.')];
      const span = hi - lo + 1;
      if (!isOn(v.repeats) && count > span)
        return [msg('error', `Only ${span} different numbers fit in that range, so ${count} cannot be drawn without repeats.`)];
      const out: number[] = [];
      const seen = new Set<number>();
      while (out.length < count) {
        const x = lo + ctx.int(span);
        if (!isOn(v.repeats) && seen.has(x)) continue;
        seen.add(x);
        out.push(x);
      }
      if (isOn(v.sort)) out.sort((a, b) => a - b);
      return [...note(ctx), text(out.join(', '), { label: 'Numbers', rows: 2 }), stats(['Drawn', `${out.length}`], ['Range', `${lo} to ${hi}`])];
    },
    checks: [
      { includes: ['Drawn: 5', 'Range: 1 to 100'] },
      { values: { min: '5', max: '3' }, includes: ['must not be above'] },
      { values: { min: '1', max: '3', count: '5' }, includes: ['Only 3 different numbers'] },
    ],
    wave: 1,
    related: ['dice-roller', 'random-picker', 'coin-flip'],
  }),
  T({
    slug: 'random-picker',
    name: 'Random Picker',
    title: 'Random Picker: Choose a Random Item From Your List',
    desc: 'Pick one or more random items from a list of names or options, with or without repeats. Fair and made in your browser, nothing uploaded.',
    lead: 'Paste a list of names or options and let chance pick the winner.',
    about:
      'Each non-empty line is one choice. The picker draws the number of winners you ask for, each line equally likely, and by default never picks the same line twice. It suits giveaways, chores, team captains and choosing where to eat. Press Generate again to draw a new set.',
    steps: ['Type one choice per line.', 'Set how many to pick.', 'Press Generate again to redraw.'],
    faq: [
      ['Is every line equally likely?', "Yes. Each line has the same chance, drawn with your browser's cryptographic random numbers, so the pick is fair."],
      ['Can the same name be picked twice?', 'Not by default. Tick the repeat option to allow it, which makes each draw independent of the last.'],
      ['What if I list a name twice?', 'It gets two chances, because each line counts. Use that on purpose for weighted draws, or remove duplicates first.'],
      ['Is my list kept anywhere?', 'No. It stays in the page and disappears when you close it, so a list of real names is never sent to a server.'],
    ],
    regenerate: true,
    fields: [
      f.area('list', 'Choices (one per line)', 'Ana\nBen\nCleo\nDev\nEli', { rows: 6 }),
      f.num('count', 'How many to pick', 1, { min: 1, max: 100, step: 1 }),
      f.check('repeats', 'Allow the same line twice'),
    ],
    run: (v, ctx) => {
      const items = v.list
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      const count = clampInt(v.count, 1, 100, 1);
      if (!items.length) return [msg('info', 'Add at least one choice, one per line.')];
      if (!isOn(v.repeats) && count > items.length) return [msg('error', `You asked for ${count} but the list has only ${items.length} lines.`)];
      const pool = [...items];
      const won: string[] = [];
      while (won.length < count) {
        const i = ctx.int(pool.length);
        won.push(pool[i]);
        if (!isOn(v.repeats)) pool.splice(i, 1);
      }
      return [...note(ctx), { kind: 'list', label: 'Picked', items: won, copy: true }, stats(['Choices', `${items.length}`], ['Picked', `${won.length}`])];
    },
    checks: [
      { includes: ['Choices: 5', 'Picked: 1'] },
      { values: { count: '9' }, includes: ['has only 5 lines'] },
      { values: { list: '' }, includes: ['Add at least one choice'] },
    ],
    wave: 1,
    related: ['shuffle-lines', 'random-number-generator', 'team-splitter'],
  }),
  T({
    slug: 'coin-flip',
    name: 'Coin Flip',
    title: 'Coin Flip: Heads or Tails, One Flip or Many',
    desc: 'Flip a virtual coin for heads or tails, once or up to a thousand times, with a running count of each. Fair and made in your browser.',
    lead: 'Flip a fair coin and settle it: heads or tails, once or many times.',
    about:
      "Each flip is an independent fifty-fifty draw from your browser's cryptographic generator, so past flips do not change the next one. Flip a thousand times to see the counts settle near half each, which is the law of large numbers at work. A streak of the same side is normal and not a sign of a fault.",
    steps: ['Choose how many flips.', 'Press Generate again to flip.', 'Read the result and the counts.'],
    faq: [
      [
        'Is the coin fair?',
        'Yes. Each flip has an equal chance of heads or tails and does not depend on earlier flips, drawn from a cryptographic random source.',
      ],
      [
        'Why do I sometimes get a long streak?',
        'Streaks are normal in random data. In a hundred flips, a run of six or seven of the same side is quite likely.',
      ],
      [
        'Does a streak make the other side due?',
        "No. That belief is the gambler's fallacy. The coin has no memory, so each flip is fifty-fifty whatever came before.",
      ],
      [
        'Can I use it to make a decision?',
        'Yes, and many people notice what they hoped for as it lands. If you feel disappointed by the result, that tells you your real preference.',
      ],
    ],
    regenerate: true,
    fields: [f.num('count', 'Number of flips', 1, { min: 1, max: 1000, step: 1 })],
    run: (v, ctx) => {
      const n = clampInt(v.count, 1, 1000, 1);
      const flips = Array.from({ length: n }, () => (ctx.int(2) === 0 ? 'Heads' : 'Tails'));
      const heads = flips.filter((x) => x === 'Heads').length;
      return [
        ...note(ctx),
        stats(['Result', n === 1 ? flips[0] : `${heads} heads, ${n - heads} tails`], ['Flips', `${n}`], ['Heads', `${heads}`], ['Tails', `${n - heads}`]),
        ...(n > 1 ? [text(flips.map((x) => x[0]).join(' '), { label: 'Sequence (H or T)', rows: 3 })] : []),
      ];
    },
    checks: [{ includes: ['Heads: ', 'Tails: '] }, { values: { count: '10' }, includes: ['Flips: 10'] }],
    related: ['dice-roller', 'random-number-generator', 'yes-or-no'],
  }),
  T({
    slug: 'dice-roller',
    name: 'Dice Roller',
    title: 'Dice Roller: Roll d4, d6, d8, d10, d12, d20 or d100',
    desc: 'Roll one or many dice of any common size, with a modifier, and see each die and the total. Fair and made in your browser, free to use.',
    lead: 'Roll any number of dice, from a d4 to a d100, add a modifier and read the total.',
    about:
      'Choose the sides of the die, how many to roll and an optional modifier such as +3. Each die is an independent, uniform draw, so a d20 shows a one as often as a twenty. Tabletop players use it for attacks and checks, and families for board games when the dice have gone missing.',
    steps: ['Pick the die and how many to roll.', 'Add a modifier if the game uses one.', 'Press Generate again to roll.'],
    faq: [
      ['What does d20 mean?', 'A die with twenty sides. The number after the d says how many sides, so d6 is the common cube and d100 rolls 1 to 100.'],
      ['Are the rolls fair?', 'Yes. Every side is equally likely and no roll depends on an earlier one. A real die can be slightly biased; this one is not.'],
      [
        'How do modifiers work?',
        'The modifier is added to the sum of all dice, and can be negative. Rolling 2 dice of six sides with +3 gives a total from 5 to 15.',
      ],
      [
        'What are the odds of two sixes?',
        'One in thirty-six when you roll two six-sided dice. Totals near seven come up most, because there are more ways to make them.',
      ],
    ],
    regenerate: true,
    fields: [
      f.select('sides', 'Die', '6', [
        ['4', 'd4'],
        ['6', 'd6'],
        ['8', 'd8'],
        ['10', 'd10'],
        ['12', 'd12'],
        ['20', 'd20'],
        ['100', 'd100'],
      ]),
      f.num('count', 'Number of dice', 2, { min: 1, max: 100, step: 1 }),
      f.num('mod', 'Modifier', 0, { step: 1 }),
    ],
    run: (v, ctx) => {
      const sides = clampInt(v.sides, 2, 1000, 6);
      const count = clampInt(v.count, 1, 100, 2);
      const mod = Math.trunc(Number(v.mod) || 0);
      const rolls = Array.from({ length: count }, () => 1 + ctx.int(sides));
      const sum = rolls.reduce((a, b) => a + b, 0);
      return [
        ...note(ctx),
        stats(['Total', `${sum + mod}`], ['Dice', `${count}d${sides}${mod ? (mod > 0 ? `+${mod}` : `${mod}`) : ''}`], ['Sum of dice', `${sum}`]),
        text(rolls.join(', '), { label: 'Each die', rows: 2 }),
      ];
    },
    checks: [{ includes: ['Dice: 2d6', 'Sum of dice: '] }, { values: { mod: '3', count: '1', sides: '4' }, includes: ['Dice: 1d4+3'] }],
    wave: 1,
    related: ['coin-flip', 'random-number-generator'],
  }),
  T({
    slug: 'random-color-generator',
    name: 'Random Color Generator',
    title: 'Random Color Generator: Hex, RGB and HSL Colours',
    desc: 'Generate random colours with their hex, RGB and HSL values and a live swatch. Pick how many and copy the codes. Made in your browser.',
    lead: 'Get random colours with their hex, RGB and HSL codes and a swatch to see each one.',
    about:
      'Each colour is a random red, green and blue value, shown as a swatch and written in hex, RGB and HSL so you can paste it into CSS, a design tool or a slide. Ask for several at once to build a quick palette, and press Generate again until something suits your project.',
    steps: ['Choose how many colours.', 'Press Generate again for new ones.', 'Copy the code you need.'],
    faq: [
      ['What is a hex colour code?', 'A hash sign followed by six hex digits: two each for red, green and blue. #ff0000 is pure red and #ffffff is white.'],
      [
        'What is HSL?',
        'Hue, saturation and lightness. Hue is the colour on a wheel from 0 to 360, saturation how vivid it is, and lightness how light, which suits tweaking shades.',
      ],
      [
        'Will random colours look good together?',
        'Not always. Random picks can clash, so treat them as inspiration and refine the ones you like in a palette tool.',
      ],
      ['Can I check contrast?', 'Not here. Use the contrast checker to test text against a background, since a pretty colour may be unreadable as text.'],
    ],
    regenerate: true,
    fields: [f.num('count', 'How many colours', 5, { min: 1, max: 24, step: 1 })],
    run: (v, ctx) => {
      const count = clampInt(v.count, 1, 24, 5);
      const cols = Array.from({ length: count }, () => [ctx.int(256), ctx.int(256), ctx.int(256)]);
      const hex = (c: number[]): string => `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
      const hsl = (c: number[]): string => {
        const [r, g, b] = c.map((x) => x / 255);
        const mx = Math.max(r, g, b);
        const mn = Math.min(r, g, b);
        const l = (mx + mn) / 2;
        const d = mx - mn;
        const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
        let h = 0;
        if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
        return `hsl(${Math.round(h * 60)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
      };
      return [
        ...note(ctx),
        ...cols.map((c): Block => ({ kind: 'swatch', color: hex(c), label: hex(c) })),
        { kind: 'table', head: ['Hex', 'RGB', 'HSL'], rows: cols.map((c) => [hex(c), `rgb(${c.join(', ')})`, hsl(c)]) },
      ];
    },
    checks: [{ includes: ['Hex\tRGB\tHSL', '#'] }],
    related: ['color-converter', 'contrast-checker'],
  }),
  T({
    slug: 'team-splitter',
    name: 'Random Team Generator',
    title: 'Random Team Generator: Split Names Into Fair Teams',
    desc: 'Split a list of names into random teams of equal size or a set number of teams. Fair and made in your browser, with nothing uploaded.',
    lead: 'Paste your names and split them into balanced random teams in one click.',
    about:
      'Names are shuffled fairly and dealt into the number of teams you choose, like cards, so team sizes differ by at most one. It suits classrooms, sports sessions, game nights and work groups. Press Generate again for a fresh split, and copy the teams as plain text to share.',
    steps: ['Enter one name per line.', 'Choose the number of teams.', 'Press Generate again for a different split.'],
    faq: [
      ['How are uneven numbers handled?', 'Teams differ by at most one person. Eleven people in three teams make teams of four, four and three.'],
      ['Is the split fair?', 'Yes. The names are shuffled with an unbiased method and then dealt in turn, so nobody is more likely to be with anyone.'],
      ['Can I balance by skill?', 'Not directly. For balanced skill, list names in order of skill and rank them first, or draw captains and let them choose.'],
      ['Are names saved?', 'No. They stay in the page and vanish when you close it, so a class list is never sent to a server.'],
    ],
    regenerate: true,
    fields: [
      f.area('names', 'Names (one per line)', 'Ana\nBen\nCleo\nDev\nEli\nFay\nGus', { rows: 7 }),
      f.num('teams', 'Number of teams', 2, { min: 2, max: 50, step: 1 }),
    ],
    run: (v, ctx) => {
      const names = v.names
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      const k = clampInt(v.teams, 2, 50, 2);
      if (names.length < k) return [msg('error', `Add at least ${k} names to make ${k} teams.`)];
      const teams: string[][] = Array.from({ length: k }, () => []);
      shuffle(ctx, names).forEach((name, i) => teams[i % k].push(name));
      return [
        ...note(ctx),
        {
          kind: 'table',
          head: teams.map((_t, i) => `Team ${i + 1}`),
          rows: Array.from({ length: Math.ceil(names.length / k) }, (_r, r) => teams.map((t) => t[r] ?? '')),
        },
        stats(['People', `${names.length}`], ['Teams', `${k}`]),
      ];
    },
    checks: [{ includes: ['People: 7', 'Teams: 2', 'Team 1\tTeam 2'] }, { values: { teams: '9' }, includes: ['Add at least 9 names'] }],
    related: ['random-picker', 'shuffle-lines', 'secret-santa'],
  }),
  T({
    slug: 'secret-santa',
    name: 'Secret Santa Generator',
    title: 'Secret Santa Generator: Draw Gift Pairs for Your Group',
    desc: 'Draw Secret Santa pairs from a list of names so nobody gets themselves. Made in your browser; reveal each giver separately to keep it secret.',
    lead: 'Draw who gives a gift to whom, so that nobody draws themselves.',
    about:
      'Each person is matched with exactly one receiver, and no one receives from themselves. The draw forms one chain around the shuffled group, so everyone gives once and receives once. Hide the table until you hand the screen to each giver, to keep the surprise, and run it again if you need a new draw.',
    steps: ['Enter every name on its own line.', 'Press Generate again to draw.', 'Show each person only their own line.'],
    faq: [
      ['Can someone draw themselves?', 'No. The names form a single loop in shuffled order, so each person gives to the next one and never to themselves.'],
      ['How many people do I need?', 'At least three. With two people each would simply give to the other, which is not much of a secret.'],
      [
        'Can I stop partners drawing each other?',
        'Not automatically. Press Generate again until the pairs suit you, or run separate draws for each household.',
      ],
      [
        'How do I keep the draw secret?',
        'Do the draw on your own device and send each person only their line. Anyone who sees the full table knows every match.',
      ],
    ],
    regenerate: true,
    fields: [f.area('names', 'Names (one per line)', 'Ana\nBen\nCleo\nDev\nEli', { rows: 6 })],
    run: (v, ctx) => {
      const names = v.names
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      if (names.length < 3) return [msg('error', 'Add at least three names.')];
      const order = shuffle(ctx, names);
      return [...note(ctx), { kind: 'table', head: ['Giver', 'Gives a gift to'], rows: order.map((g, i) => [g, order[(i + 1) % order.length]]) }];
    },
    checks: [{ includes: ['Giver\tGives a gift to'] }, { values: { names: 'A\nB' }, includes: ['at least three'] }],
    related: ['team-splitter', 'random-picker'],
  }),
  T({
    slug: 'yes-or-no',
    name: 'Yes or No Generator',
    title: 'Yes or No Generator: A Quick Random Answer',
    desc: 'Get a random yes or no answer to settle a small decision, with optional "maybe" for a less certain reply. Fair and made in your browser.',
    lead: 'Ask a question and get a quick random yes or no to settle a small decision.',
    about:
      'The answer is a fair random draw: yes or no with equal chances, or yes, no and maybe if you allow it. It will not tell you the future, but it is a cheerful way to break a tie over where to eat or what to watch, and your reaction to the answer often shows what you wanted.',
    steps: ['Type your question if you like.', 'Press Generate again.', 'Read the answer.'],
    faq: [
      ['Is it a real oracle?', 'No. It is a random draw with no knowledge of your question, so use it for light choices and not for health, money or safety.'],
      ['Are yes and no equally likely?', 'Yes. With maybe switched on, each of the three answers has a one in three chance.'],
      [
        'What is the point of it?',
        'Decision fatigue is real. A coin-like answer ends the stalemate, and noticing whether you feel relieved or disappointed tells you what you wanted.',
      ],
      ['Can I ask more than one question?', 'Yes. Each press is a fresh draw with no memory of the last, so ask as many as you like.'],
    ],
    regenerate: true,
    fields: [f.text('question', 'Your question (optional)', 'Should we order pizza?'), f.check('maybe', 'Allow "maybe"')],
    run: (v, ctx) => {
      const answers = isOn(v.maybe) ? ['Yes', 'No', 'Maybe'] : ['Yes', 'No'];
      return [...note(ctx), stats(['Answer', pick(ctx, answers)]), ...(v.question.trim() ? [msg('info', `Question: ${v.question.trim()}`)] : [])];
    },
    checks: [{ includes: ['Answer: ', 'Question: Should we order pizza?'] }],
    related: ['coin-flip', 'random-picker'],
  }),
  T({
    slug: 'lottery-number-generator',
    name: 'Lottery Number Generator',
    title: 'Lottery Number Generator: Random Picks for Any Draw',
    desc: 'Generate random lottery numbers for any draw size, such as 6 from 49 plus a bonus ball. Each number once, sorted. Made in your browser.',
    lead: 'Pick random lottery numbers for any game: how many, from what range, and an optional bonus ball.',
    about:
      'Set how many numbers to pick and the highest number in the game, for example six from 49. Each number is drawn once and the list is sorted for the ticket. Every combination is exactly as likely as any other, so no pick improves your odds; the odds are shown to keep expectations realistic.',
    steps: ['Enter how many numbers and the highest number.', 'Add a bonus ball if your game has one.', 'Press Generate again for new picks.'],
    faq: [
      [
        'Does a random pick improve my chances?',
        'No. Every combination has the same chance, including 1 2 3 4 5 6. Random picks only help you avoid sharing a prize with others who chose popular numbers.',
      ],
      ['What are the odds of 6 from 49?', 'One in 13,983,816. The tool shows the odds for your own settings so you can see how remote a jackpot is.'],
      [
        'Are birthdays good numbers?',
        'They are popular, so a win would be shared with more people. Numbers above 31 are chosen less often, but the odds stay the same.',
      ],
      [
        'Should I play at all?',
        'Only for fun and with money you can afford to lose. A lottery is a form of gambling, and help lines exist if it stops being fun.',
      ],
    ],
    regenerate: true,
    fields: [
      f.num('pick', 'Numbers to pick', 6, { min: 1, max: 20, step: 1 }),
      f.num('max', 'Highest number', 49, { min: 2, max: 100, step: 1 }),
      f.check('bonus', 'Add a bonus ball'),
    ],
    run: (v, ctx) => {
      const pickN = clampInt(v.pick, 1, 20, 6);
      const max = clampInt(v.max, 2, 100, 49);
      if (pickN > max - (isOn(v.bonus) ? 1 : 0)) return [msg('error', 'The highest number must be larger than the count of numbers picked.')];
      const pool = Array.from({ length: max }, (_x, i) => i + 1);
      const drawn = shuffle(ctx, pool);
      const main = drawn.slice(0, pickN).sort((a, b) => a - b);
      let odds = 1n;
      for (let i = 0; i < pickN; i++) odds = (odds * BigInt(max - i)) / BigInt(i + 1);
      return [
        ...note(ctx),
        stats(['Numbers', main.join(' ')], ...(isOn(v.bonus) ? ([['Bonus ball', String(drawn[pickN])]] as [string, string][]) : []), [
          'Odds of this exact pick',
          `1 in ${odds.toLocaleString('en-US')}`,
        ]),
      ];
    },
    checks: [{ includes: ['Odds of this exact pick: 1 in 13,983,816'] }, { values: { pick: '5', max: '50' }, includes: ['1 in 2,118,760'] }],
    related: ['random-number-generator', 'combination-calculator'],
  }),
  T({
    slug: 'random-date-generator',
    name: 'Random Date Generator',
    title: 'Random Date Generator: Pick Dates Between Two Days',
    desc: 'Generate random dates between a start and end date, one or many, with weekends excluded if you like. Made in your browser, free to use.',
    lead: 'Get random calendar dates between two days, with an option to skip weekends.',
    about:
      'Set a start date and an end date and each result is a random day inside that span, both ends included. Skipping weekends is useful for scheduling test data, audits and spot checks on working days. Results are listed in date order with the day of the week so you can use them straight away.',
    steps: ['Enter the start and end dates.', 'Choose how many dates and whether to skip weekends.', 'Press Generate again for a new set.'],
    faq: [
      ['Are the start and end dates included?', 'Yes, both can be picked. With weekends skipped, an end date that is a Sunday simply cannot be chosen.'],
      ['Can the same date appear twice?', 'Not in one result. Each date is drawn once, so you cannot ask for more dates than the span contains.'],
      [
        'What format are the dates in?',
        'Year, month, day, for example 2026-12-25, which sorts correctly and is understood by spreadsheets and databases everywhere.',
      ],
      [
        'Does it consider public holidays?',
        'No. Only weekends can be skipped, since holidays differ by country and year. Check the picks against your own calendar.',
      ],
    ],
    regenerate: true,
    fields: [
      f.text('start', 'Start date', '2026-01-01', { hint: 'Year-month-day' }),
      f.text('end', 'End date', '2026-12-31', { hint: 'Year-month-day' }),
      f.num('count', 'How many dates', 5, { min: 1, max: 200, step: 1 }),
      f.check('weekdays', 'Weekdays only'),
    ],
    run: (v, ctx) => {
      const parse = (s: string): number | null => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
        if (!m) return null;
        const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        return new Date(t).getUTCDate() === Number(m[3]) ? t : null;
      };
      const a = parse(v.start);
      const b = parse(v.end);
      if (a === null || b === null) return [msg('error', 'Enter both dates as year-month-day, for example 2026-12-25.')];
      if (a > b) return [msg('error', 'The start date must not be after the end date.')];
      const days: number[] = [];
      for (let t = a; t <= b; t += 86_400_000) {
        const dow = new Date(t).getUTCDay();
        if (!isOn(v.weekdays) || (dow !== 0 && dow !== 6)) days.push(t);
      }
      const count = clampInt(v.count, 1, 200, 5);
      if (count > days.length) return [msg('error', `Only ${days.length} dates fit in that span.`)];
      const picked = shuffle(ctx, days)
        .slice(0, count)
        .sort((x, y) => x - y);
      const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      return [
        ...note(ctx),
        { kind: 'table', head: ['Date', 'Day'], rows: picked.map((t) => [new Date(t).toISOString().slice(0, 10), names[new Date(t).getUTCDay()]]) },
      ];
    },
    checks: [
      { includes: ['Date\tDay'] },
      { values: { start: '2026-12-05', end: '2026-12-06', count: '2', weekdays: 'false' }, includes: ['2026-12-05\tSaturday', '2026-12-06\tSunday'] },
      { values: { start: 'x' }, includes: ['year-month-day'] },
    ],
    related: ['random-number-generator', 'date-difference'],
  }),
];

export default [
  ...GENERATORS,
  ...GENERATORS_B,
  ...GENERATORS_C,
  ...GENERATORS_D,
  ...GENERATORS_E,
  ...GENERATORS_F,
  ...GENERATORS_G,
  ...GENERATORS_I,
  ...GENERATORS_J,
  ...GENERATORS_K,
  ...GENERATORS_L,
];
