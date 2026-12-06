import { SECURITY_R } from './batch-nineteen';
import { SECURITY_Q } from './batch-eighteen';
import { SECURITY_P } from './batch-seventeen';
import { SECURITY_O } from './batch-sixteen';
import { SECURITY_N } from './batch-fifteen';
import { SECURITY_M } from './batch-fourteen';
import { SECURITY_L } from './batch-thirteen';
import { SECURITY_K } from './batch-twelve';
import { SECURITY_J } from './batch-eleven';
import { SECURITY_I } from './batch-ten';
import { SECURITY_H } from './batch-nine';
import { SECURITY_G } from './batch-eight';
import { SECURITY_F } from './batch-seven';
import { SECURITY_E } from './batch-six';
import { SECURITY_D } from './batch-five';
import { SECURITY_C } from './batch-four';
import { SECURITY_B } from './batch-two';
import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('security');
const out = (value: string, label = 'Result', rows = 5): Block => text(value, { label, rows });
const A = 'abcdefghijklmnopqrstuvwxyz';

const shiftLetters = (s: string, k: number): string =>
  s.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((((c.charCodeAt(0) - base + k) % 26) + 26) % 26) + base);
  });

const MORSE: Record<string, string> = {
  a: '.-',
  b: '-...',
  c: '-.-.',
  d: '-..',
  e: '.',
  f: '..-.',
  g: '--.',
  h: '....',
  i: '..',
  j: '.---',
  k: '-.-',
  l: '.-..',
  m: '--',
  n: '-.',
  o: '---',
  p: '.--.',
  q: '--.-',
  r: '.-.',
  s: '...',
  t: '-',
  u: '..-',
  v: '...-',
  w: '.--',
  x: '-..-',
  y: '-.--',
  z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  '!': '-.-.--',
  '/': '-..-.',
  '@': '.--.-.',
  '-': '-....-',
  ':': '---...',
  "'": '.----.',
};
const UNMORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

const COMMON = new Set([
  'password',
  '123456',
  '12345678',
  'qwerty',
  'abc123',
  'letmein',
  'monkey',
  'iloveyou',
  'admin',
  'welcome',
  'password1',
  '111111',
  'dragon',
  'football',
  '123456789',
  'qwerty123',
  '1q2w3e4r',
  'sunshine',
  'princess',
  'login',
]);

const crcTable = Array.from({ length: 256 }, (_x, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export const SECURITY: ReturnType<typeof T>[] = [
  T({
    slug: 'password-strength-checker',
    name: 'Password Strength Checker',
    title: 'Password Strength Checker: Entropy and Weakness Test',
    desc: 'Check how strong a password is: entropy in bits, character types, common-password match and repeats. Checked in your browser, never sent anywhere.',
    lead: 'Type a password to see its estimated strength, and what would make it harder to guess.',
    about:
      'Strength is estimated as entropy: the length times the number of bits each character adds, based on the types of characters used. Passwords on a list of very common choices, and ones made of one repeated character, are marked weak whatever their length. It runs locally, but still avoid typing a real password into any web page.',
    steps: ['Type or paste a password to test.', 'Read the score and the advice.', 'Try a longer one if it is weak.'],
    faq: [
      [
        'Is it safe to type my real password?',
        'The check runs in your browser and sends nothing, but it is safest to test a similar password and not the real one, in case a browser extension reads the page.',
      ],
      [
        'Why is length so important?',
        'Each extra character multiplies the number of guesses by the size of the character set. Adding length helps far more than swapping a letter for a symbol.',
      ],
      [
        'Is entropy the whole story?',
        'No. The figure assumes random characters. A password built from a word, a name or a date is much easier to guess than its entropy suggests.',
      ],
      [
        'What should I use instead?',
        'A long random password or a passphrase from a password manager, a different one for every site, with two-step sign-in switched on.',
      ],
    ],
    fields: [f.text('pw', 'Password to test', 'Tr0ub4dor&3')],
    run: (v) => {
      const p = v.pw;
      if (!p) return [msg('info', 'Type a password to test.')];
      let pool = 0;
      if (/[a-z]/.test(p)) pool += 26;
      if (/[A-Z]/.test(p)) pool += 26;
      if (/\d/.test(p)) pool += 10;
      if (/[^A-Za-z0-9]/.test(p)) pool += 33;
      const bits = Math.round([...p].length * Math.log2(pool));
      const common = COMMON.has(p.toLowerCase());
      const repeated = new Set([...p]).size === 1;
      const verdict = common || repeated ? 'Very weak' : bits >= 100 ? 'Very strong' : bits >= 70 ? 'Strong' : bits >= 50 ? 'Fair' : 'Weak';
      const advice: string[] = [];
      if (common) advice.push('This is one of the most common passwords. Attackers try it first.');
      if (repeated) advice.push('It is a single repeated character.');
      if ([...p].length < 12) advice.push('Use at least 12 characters; 16 or more is better.');
      if (!/[A-Z]/.test(p) || !/[a-z]/.test(p)) advice.push('Mix upper and lower case letters.');
      if (!/\d/.test(p)) advice.push('Add digits.');
      if (!/[^A-Za-z0-9]/.test(p)) advice.push('Add a symbol.');
      if (/(.)\1\1/.test(p) || /(?:012|123|234|345|456|567|678|789|abc|bcd|cde)/i.test(p)) advice.push('Avoid repeats and runs such as 123 or abc.');
      return [
        stats(
          ['Length', `${[...p].length}`],
          ['Character types', `${pool ? [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length : 0} of 4`],
          ['Entropy', `${bits} bits`],
          ['Verdict', verdict],
        ),
        ...(advice.length ? [{ kind: 'list', label: 'How to improve it', items: advice } as Block] : [msg('ok', 'No obvious weaknesses found.')]),
      ];
    },
    checks: [
      { includes: ['Length: 11', 'Character types: 4 of 4', 'Entropy: 72 bits', 'Verdict: Strong', 'Use at least 12 characters'] },
      { values: { pw: 'password' }, includes: ['Verdict: Very weak', 'most common passwords'] },
      { values: { pw: '' }, includes: ['Type a password'] },
    ],
    wave: 1,
    related: ['password-generator', 'passphrase-generator', 'hash-generator'],
  }),
  T({
    slug: 'caesar-cipher',
    name: 'Caesar Cipher',
    title: 'Caesar Cipher: Encode and Decode With Any Shift',
    desc: 'Encrypt or decrypt text with a Caesar cipher using any shift from 1 to 25, or see every possible shift at once. Free and in your browser.',
    lead: 'Shift every letter by a fixed number of places to encode a message, or reverse it to decode.',
    about:
      'The Caesar cipher replaces each letter with the one a set number of places along the alphabet, wrapping from Z back to A. Julius Caesar is said to have used a shift of three. It is trivially easy to break, since there are only 25 shifts, so use it for puzzles and teaching and never for anything private.',
    steps: ['Type your text.', 'Set the shift and choose encode or decode.', 'Copy the result, or use brute force to try every shift.'],
    faq: [
      [
        'Is the Caesar cipher secure?',
        'No. With only 25 possible shifts it can be broken by trying them all, which the brute-force option here does in one click.',
      ],
      ['What happens to numbers and punctuation?', 'They are left unchanged, and capital letters stay capital, so only the letters are shifted.'],
      [
        'How do I decode a message?',
        'Choose decode with the same shift used to encode it. If you do not know the shift, switch to brute force and look for the line that reads as language.',
      ],
      ['What is ROT13?', 'A Caesar cipher with a shift of 13. Applying it twice returns the original, since 13 is half of 26. It has its own tool.'],
    ],
    fields: [
      f.area('text', 'Text', 'Hello, World!', { rows: 4 }),
      f.num('shift', 'Shift', 3, { min: 1, max: 25, step: 1 }),
      f.select('mode', 'Action', 'encode', [
        ['encode', 'Encode'],
        ['decode', 'Decode'],
        ['brute', 'Try every shift'],
      ]),
    ],
    run: (v) => {
      const k = Math.min(25, Math.max(1, Math.floor(Number(v.shift) || 3)));
      if (v.mode === 'brute')
        return [{ kind: 'table', head: ['Shift', 'Text'], rows: Array.from({ length: 25 }, (_x, i) => [String(i + 1), shiftLetters(v.text, -(i + 1))]) }];
      return [out(shiftLetters(v.text, v.mode === 'decode' ? -k : k))];
    },
    checks: [
      { includes: ['Khoor, Zruog!'] },
      { values: { mode: 'decode', text: 'Khoor, Zruog!' }, includes: ['Hello, World!'] },
      { values: { mode: 'brute', text: 'Khoor' }, includes: ['3\tHello'] },
    ],
    related: ['rot13', 'atbash-cipher', 'vigenere-cipher'],
  }),
  T({
    slug: 'rot13',
    name: 'ROT13 Encoder and Decoder',
    title: 'ROT13: Encode and Decode Text by Rotating 13 Letters',
    desc: 'Apply ROT13 to any text: each letter moves 13 places, so running it twice gives back the original. Free, private and instant.',
    lead: 'Rotate every letter by 13 places, the classic way to hide a spoiler or a punchline.',
    about:
      'ROT13 is a Caesar cipher with a shift of thirteen. As the alphabet has 26 letters, applying it twice returns the original, so one tool both encodes and decodes. It offers no security at all and has long been used on forums to hide spoilers and puzzle answers from a casual glance.',
    steps: ['Type or paste your text.', 'Read the rotated text.', 'Paste the result back to reverse it.'],
    faq: [
      ['Why 13?', 'Because the alphabet has 26 letters. Rotating by 13 twice is a full turn, so the same step encodes and decodes.'],
      ['Is ROT13 encryption?', 'No. It hides text from a glance, not from anyone who tries. Never use it to protect passwords or private data.'],
      ['Does it change numbers?', 'No. Digits, spaces and punctuation stay as they are. The ROT47 variant also rotates those, but this tool does not.'],
      [
        'Where is ROT13 used?',
        'In old Usenet and forum culture for spoilers, in puzzles and in programming exercises. It is also a standard small example of a reversible cipher.',
      ],
    ],
    fields: [f.area('text', 'Text', 'Hello, World!', { rows: 4 })],
    run: (v) => [out(shiftLetters(v.text, 13))],
    checks: [{ includes: ['Uryyb, Jbeyq!'] }, { values: { text: 'Uryyb' }, includes: ['Hello'] }],
    related: ['caesar-cipher', 'atbash-cipher'],
  }),
  T({
    slug: 'atbash-cipher',
    name: 'Atbash Cipher',
    title: 'Atbash Cipher: Mirror the Alphabet to Encode Text',
    desc: 'Encode or decode text with the Atbash cipher, which swaps A with Z, B with Y and so on. One step does both. Free and in your browser.',
    lead: 'Swap each letter with its mirror in the alphabet: A becomes Z, B becomes Y.',
    about:
      'Atbash is one of the oldest ciphers, first used with the Hebrew alphabet. Each letter is replaced by the one at the same distance from the other end, so the first becomes the last. Because the mapping is its own reverse, the same step encodes and decodes. It is a puzzle cipher with no real security.',
    steps: ['Type your text.', 'Read the mirrored text.', 'Run the result through again to decode.'],
    faq: [
      [
        'How does Atbash work?',
        'The alphabet is written forward and then backward and each letter is swapped with the one under it. A pairs with Z, B with Y and M with N.',
      ],
      ['Is it the same to encode and decode?', 'Yes. Swapping twice returns the original, so there is no need for separate modes.'],
      ['Is Atbash secure?', 'No. It has no key, so anyone who knows the method can read it at once. It is for puzzles and history lessons.'],
      ['Are capitals kept?', 'Yes. A capital letter becomes the matching capital, and other characters are left as they are.'],
    ],
    fields: [f.area('text', 'Text', 'Hello, World!', { rows: 4 })],
    run: (v) => [out(v.text.replace(/[a-z]/gi, (c) => (c <= 'Z' ? A[25 - (c.charCodeAt(0) - 65)].toUpperCase() : A[25 - (c.charCodeAt(0) - 97)])))],
    checks: [{ includes: ['Svool, Dliow!'] }, { values: { text: 'abc' }, includes: ['zyx'] }],
    related: ['caesar-cipher', 'rot13'],
  }),
  T({
    slug: 'vigenere-cipher',
    name: 'Vigenere Cipher',
    title: 'Vigenere Cipher: Encrypt and Decrypt With a Keyword',
    desc: 'Encrypt or decrypt text with the Vigenere cipher using a keyword. Non-letters are kept and do not use up the key. Free and in your browser.',
    lead: 'Encode a message with a repeating keyword, a step up from the Caesar cipher.',
    about:
      'Each letter is shifted by the amount given by the matching letter of the keyword, which repeats along the message. This hides letter frequencies better than a single shift and was once called unbreakable, though it falls to modern analysis. Spaces and punctuation are kept in place and do not use up a key letter.',
    steps: ['Type your text and a keyword of letters.', 'Choose encrypt or decrypt.', 'Copy the result.'],
    faq: [
      [
        'What makes it stronger than Caesar?',
        'The shift changes with every letter, following the keyword, so the same plain letter becomes different cipher letters and simple frequency counting fails.',
      ],
      ['Is it secure today?', 'No. A repeating key leaves patterns that can be found, and computers break it quickly. Use it for puzzles and learning only.'],
      [
        'What can the keyword contain?',
        'Letters only. Other characters are ignored, and a keyword with no letters is rejected, since there would be no shift to apply.',
      ],
      [
        'Does it handle lower case?',
        'Yes. Case is preserved: a capital in the text gives a capital in the result, while the keyword is read without regard to case.',
      ],
    ],
    fields: [
      f.area('text', 'Text', 'ATTACK AT DAWN', { rows: 4 }),
      f.text('key', 'Keyword', 'LEMON'),
      f.select('mode', 'Action', 'encrypt', [
        ['encrypt', 'Encrypt'],
        ['decrypt', 'Decrypt'],
      ]),
    ],
    run: (v) => {
      const key = [...v.key.toLowerCase()].filter((c) => c >= 'a' && c <= 'z').map((c) => c.charCodeAt(0) - 97);
      if (!key.length) return [msg('error', 'Enter a keyword made of letters.')];
      let i = 0;
      return [out(v.text.replace(/[a-z]/gi, (c) => shiftLetters(c, (v.mode === 'decrypt' ? -1 : 1) * key[i++ % key.length])))];
    },
    checks: [
      { includes: ['LXFOPV EF RNHR'] },
      { values: { mode: 'decrypt', text: 'LXFOPV EF RNHR' }, includes: ['ATTACK AT DAWN'] },
      { values: { key: '123' }, includes: ['keyword made of letters'] },
    ],
    related: ['caesar-cipher', 'atbash-cipher'],
  }),
  T({
    slug: 'morse-code-translator',
    name: 'Morse Code Translator',
    title: 'Morse Code Translator: Text to Morse and Morse to Text',
    desc: 'Translate text to Morse code or Morse back to text, with letters, digits and common punctuation. Free, private and instant.',
    lead: 'Turn words into dots and dashes, or read a Morse message back as text.',
    about:
      'Letters, digits and common punctuation are written as short and long signals: a dot and a dash. In the Morse text, letters are separated by a space and words by a slash. Typing the dots and dashes yourself works too, as the tool reads a hyphen as a dash and a full stop as a dot. Anything without a Morse code is marked with a question mark.',
    steps: ['Choose text to Morse or Morse to text.', 'Type or paste your message.', 'Copy the translation.'],
    faq: [
      [
        'How are words separated?',
        'Letters have a single space between them and words are divided by a slash with a space on each side, so HI THERE becomes .... .. / - .... . .-. .',
      ],
      [
        'What is the code for SOS?',
        'Three dots, three dashes and three dots: ... --- ... It was chosen as a distress signal because it is simple and easy to recognise, not because it stands for words.',
      ],
      [
        'Which characters are supported?',
        'The letters A to Z, digits 0 to 9 and a set of common punctuation marks. Accented letters are not part of the standard table and are marked unknown.',
      ],
      ['Can it play the sound?', 'No, this tool shows the text only. Practise by reading the dots and dashes aloud as short and long sounds.'],
    ],
    fields: [
      f.select('mode', 'Direction', 'toMorse', [
        ['toMorse', 'Text to Morse'],
        ['toText', 'Morse to text'],
      ]),
      f.area('text', 'Message', 'HELLO WORLD', { rows: 4 }),
    ],
    run: (v) => {
      if (v.mode === 'toText') {
        const res = v.text
          .trim()
          .split(/\s*\/\s*|\s{3,}/)
          .map((w) =>
            w
              .split(/\s+/)
              .filter(Boolean)
              .map((c) => UNMORSE[c.replace(/[·•]/g, '.').replace(/[–—_]/g, '-')] ?? '?')
              .join(''),
          )
          .join(' ')
          .toUpperCase();
        return [out(res, 'Text')];
      }
      const res = v.text
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .map((w) => [...w].map((c) => MORSE[c] ?? '?').join(' '))
        .join(' / ');
      return [out(res, 'Morse code')];
    },
    checks: [
      { includes: ['.... . .-.. .-.. --- / .-- --- .-. .-.. -..'] },
      { values: { mode: 'toText', text: '... --- ...' }, includes: ['SOS'] },
      { values: { mode: 'toText', text: '.... .. / - .. -.. --- .-' }, includes: ['HI'] },
    ],
    related: ['caesar-cipher', 'text-to-binary'],
  }),
  T({
    slug: 'credit-card-validator',
    name: 'Credit Card Number Validator',
    title: 'Credit Card Number Validator: Luhn Check and Card Type',
    desc: 'Check a card number format with the Luhn algorithm and see the card network. Format check only; runs in your browser and sends nothing.',
    lead: 'Check whether a card number passes the Luhn test and which network its prefix belongs to.',
    about:
      'Card numbers end in a check digit worked out by the Luhn algorithm, which catches typing mistakes and most transposed digits. The tool applies that test and reads the first digits to name the network. It cannot tell whether an account exists or has funds, and you should use a test number rather than a real one.',
    steps: ['Enter a card number, spaces allowed.', 'Read the Luhn result and network.', 'Use test numbers only.'],
    faq: [
      [
        'Does a valid result mean the card is real?',
        'No. Passing the Luhn test only shows that the digits are consistent. Anyone can write a number that passes, and the bank alone knows whether it is active.',
      ],
      [
        'Should I enter my real card?',
        'There is no need. The check runs in your browser and sends nothing, but test numbers such as 4111 1111 1111 1111 show how it works without any risk.',
      ],
      [
        'How does the Luhn algorithm work?',
        'Starting from the right, every second digit is doubled, digits of two-digit results are added, and the total must be a multiple of ten.',
      ],
      [
        'How is the network decided?',
        'From the first digits: 4 for Visa, 51 to 55 and 2221 to 2720 for Mastercard, 34 and 37 for American Express, and 6011 or 65 for Discover.',
      ],
    ],
    fields: [f.text('num', 'Card number', '4111 1111 1111 1111')],
    run: (v) => {
      const d = v.num.replace(/[\s-]/g, '');
      if (!/^\d{12,19}$/.test(d)) return [msg('error', 'Enter 12 to 19 digits. Spaces and dashes are fine.')];
      let sum = 0;
      [...d].reverse().forEach((c, i) => {
        let n = Number(c);
        if (i % 2 === 1) {
          n *= 2;
          if (n > 9) n -= 9;
        }
        sum += n;
      });
      const p2 = Number(d.slice(0, 2));
      const p4 = Number(d.slice(0, 4));
      const brand =
        d[0] === '4'
          ? 'Visa'
          : (p2 >= 51 && p2 <= 55) || (p4 >= 2221 && p4 <= 2720)
            ? 'Mastercard'
            : p2 === 34 || p2 === 37
              ? 'American Express'
              : d.startsWith('6011') || p2 === 65
                ? 'Discover'
                : 'Unknown';
      return [
        stats(['Luhn check', sum % 10 === 0 ? 'Passes' : 'Fails'], ['Network', brand], ['Digits', `${d.length}`]),
        msg('info', 'This checks the format only. It cannot tell whether a card is real or has funds.'),
      ];
    },
    checks: [
      { includes: ['Luhn check: Passes', 'Network: Visa', 'Digits: 16'] },
      { values: { num: '4111 1111 1111 1112' }, includes: ['Luhn check: Fails'] },
      { values: { num: '5555555555554444' }, includes: ['Network: Mastercard'] },
      { values: { num: '378282246310005' }, includes: ['Network: American Express', 'Passes'] },
      { values: { num: '12' }, includes: ['Enter 12 to 19 digits'] },
    ],
    related: ['iban-validator', 'password-strength-checker'],
  }),
  T({
    slug: 'iban-validator',
    name: 'IBAN Validator',
    title: 'IBAN Validator: Check an International Bank Account Number',
    desc: 'Validate an IBAN with the mod 97 check and see its country code, check digits and length. Format check only; runs in your browser.',
    lead: 'Check that an IBAN is correctly formed and passes the standard mod 97 test.',
    about:
      'An IBAN has a two-letter country code, two check digits and the national account number, up to 34 characters in all. To validate it, the first four characters move to the end, letters become the numbers 10 to 35, and the number must leave a remainder of 1 when divided by 97. This catches nearly all typing errors but cannot show that an account exists.',
    steps: ['Enter the IBAN, with or without spaces.', 'Read the result.', 'Confirm the account with your bank before sending money.'],
    faq: [
      [
        'Does a valid IBAN mean the account exists?',
        'No. It shows the number is consistent, which rules out most typos. Only the bank can confirm that the account is real and open.',
      ],
      [
        'How long is an IBAN?',
        'Between 15 and 34 characters depending on the country. A German IBAN has 22 characters and a British one 22 as well, while Norway uses 15.',
      ],
      ['Are spaces allowed?', 'Yes. IBANs are usually printed in groups of four, and spaces and lower case are ignored when the check is made.'],
      ['Which test IBAN can I try?', 'GB82 WEST 1234 5698 7654 32 is a well-known example that passes. Change any digit and the check will fail.'],
    ],
    fields: [f.text('iban', 'IBAN', 'GB82 WEST 1234 5698 7654 32')],
    run: (v) => {
      const s = v.iban.replace(/\s+/g, '').toUpperCase();
      if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return [msg('error', 'An IBAN starts with two letters and two digits, then 11 to 30 letters or digits.')];
      const num = [...(s.slice(4) + s.slice(0, 4))].map((c) => (c >= 'A' ? String(c.charCodeAt(0) - 55) : c)).join('');
      const ok = BigInt(num) % 97n === 1n;
      return [
        stats(['Check', ok ? 'Valid' : 'Not valid'], ['Country code', s.slice(0, 2)], ['Check digits', s.slice(2, 4)], ['Length', `${s.length}`]),
        msg('info', 'This checks the format only, not whether the account exists.'),
      ];
    },
    checks: [
      { includes: ['Check: Valid', 'Country code: GB', 'Check digits: 82', 'Length: 22'] },
      { values: { iban: 'GB82 WEST 1234 5698 7654 33' }, includes: ['Check: Not valid'] },
      { values: { iban: 'xx' }, includes: ['starts with two letters'] },
    ],
    related: ['credit-card-validator'],
  }),
  T({
    slug: 'ip-address-validator',
    name: 'IP Address Validator',
    title: 'IP Address Validator: Check IPv4 and IPv6 and Find the Type',
    desc: 'Check whether text is a valid IPv4 or IPv6 address and see if it is private, loopback or public. Runs in your browser, nothing uploaded.',
    lead: 'Check an IP address and see whether it is IPv4 or IPv6, and whether it is private or public.',
    about:
      'An IPv4 address is four numbers from 0 to 255 joined by dots, while an IPv6 address is eight groups of hexadecimal digits that may be shortened with a double colon. The tool validates the form and, for IPv4, names the range: private, loopback, link-local or public. It does not look up where the address is.',
    steps: ['Type or paste an address.', 'Read whether it is valid.', 'Check the range that it belongs to.'],
    faq: [
      [
        'What are private addresses?',
        'Ranges reserved for local networks: 10.x.x.x, 172.16 to 172.31 and 192.168.x.x. They are not reachable from the wider internet, so many homes reuse them.',
      ],
      [
        'What is 127.0.0.1?',
        'The loopback address, which always points to your own device. It is also called localhost and is used for testing software locally.',
      ],
      [
        'Why is 256.1.1.1 invalid?',
        'Each of the four parts is one byte, so it cannot exceed 255. A leading zero such as 01 is also rejected, as some systems read it as octal.',
      ],
      ['Can it find the location?', 'No. It checks the form only. Finding a location needs a geolocation database, and the result is approximate even then.'],
    ],
    fields: [f.text('ip', 'IP address', '192.168.1.10')],
    run: (v) => {
      const s = v.ip.trim();
      const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
      if (m) {
        const o = m.slice(1).map(Number);
        if (o.some((n, i) => n > 255 || (m[i + 1].length > 1 && m[i + 1].startsWith('0'))))
          return [msg('error', 'Not a valid IPv4 address: each part must be 0 to 255 with no leading zero.')];
        const kind =
          o[0] === 10 || (o[0] === 172 && o[1] >= 16 && o[1] <= 31) || (o[0] === 192 && o[1] === 168)
            ? 'Private'
            : o[0] === 127
              ? 'Loopback'
              : o[0] === 169 && o[1] === 254
                ? 'Link-local'
                : o[0] >= 224
                  ? 'Multicast or reserved'
                  : 'Public';
        return [stats(['Valid', 'Yes, IPv4'], ['Range', kind])];
      }
      if (s.includes(':')) {
        try {
          new URL(`http://[${s}]/`);
          return [
            stats(
              ['Valid', 'Yes, IPv6'],
              ['Range', s === '::1' ? 'Loopback' : /^fe[89ab]/i.test(s) ? 'Link-local' : /^f[cd]/i.test(s) ? 'Private (unique local)' : 'Public or other'],
            ),
          ];
        } catch {
          return [msg('error', 'Not a valid IPv6 address.')];
        }
      }
      return [msg('error', 'Not a valid IP address. Use four numbers joined by dots, or an IPv6 address with colons.')];
    },
    checks: [
      { includes: ['Valid: Yes, IPv4', 'Range: Private'] },
      { values: { ip: '8.8.8.8' }, includes: ['Range: Public'] },
      { values: { ip: '256.1.1.1' }, includes: ['Not a valid IPv4'] },
      { values: { ip: '::1' }, includes: ['Yes, IPv6', 'Loopback'] },
      { values: { ip: 'hello' }, includes: ['Not a valid IP address'] },
    ],
    related: ['url-parser'],
  }),
  T({
    slug: 'crc32-checksum',
    name: 'CRC32 Checksum Calculator',
    title: 'CRC32 Checksum Calculator for Any Text',
    desc: 'Calculate the CRC32 checksum of any text in hexadecimal and decimal. Used to detect accidental changes in data. Runs in your browser.',
    lead: 'Get the CRC32 checksum of text, in hexadecimal and decimal.',
    about:
      'CRC32 is a short 32-bit fingerprint used by ZIP files, PNG images and network protocols to detect accidental damage to data. It is fast but not secure: someone can craft different data with the same CRC, so use SHA-256 when tampering matters. The text is converted to UTF-8 bytes before the checksum is worked out.',
    steps: ['Type or paste your text.', 'Read the checksum.', 'Compare it with the expected value.'],
    faq: [
      [
        'What is CRC32 used for?',
        'Spotting accidental corruption, for example in ZIP archives, PNG chunks and Ethernet frames. It is quick to compute and good at catching random errors.',
      ],
      [
        'Is it safe against tampering?',
        'No. A CRC is easy to forge, so it must not be used to prove that a file is authentic. A cryptographic hash such as SHA-256 is the right tool.',
      ],
      [
        'Why does my value differ from another tool?',
        'Usually the text encoding or a line ending differs. This tool hashes the UTF-8 bytes exactly as typed, and a final newline counts as a byte.',
      ],
      [
        'Which CRC32 variant is this?',
        'The common one, with polynomial 0xEDB88320, as used by ZIP, gzip and PNG, starting from all ones and inverting the result.',
      ],
    ],
    fields: [f.area('text', 'Text', 'abc', { rows: 4 })],
    run: (v) => {
      let c = 0xffffffff;
      for (const b of new TextEncoder().encode(v.text)) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
      const crc = (c ^ 0xffffffff) >>> 0;
      return [stats(['CRC32 (hex)', crc.toString(16).padStart(8, '0')], ['CRC32 (decimal)', String(crc)])];
    },
    checks: [
      { includes: ['CRC32 (hex): 352441c2'] },
      { values: { text: 'hello' }, includes: ['CRC32 (hex): 3610a686'] },
      { values: { text: '' }, includes: ['CRC32 (hex): 00000000'] },
    ],
    related: ['hash-generator', 'base64'],
  }),
];

export default [
  ...SECURITY,
  ...SECURITY_B,
  ...SECURITY_C,
  ...SECURITY_D,
  ...SECURITY_E,
  ...SECURITY_F,
  ...SECURITY_G,
  ...SECURITY_H,
  ...SECURITY_I,
  ...SECURITY_J,
  ...SECURITY_K,
  ...SECURITY_L,
  ...SECURITY_M,
  ...SECURITY_N,
  ...SECURITY_O,
  ...SECURITY_P,
  ...SECURITY_Q,
  ...SECURITY_R,
];
