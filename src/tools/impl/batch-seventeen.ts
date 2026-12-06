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
const GEN = makeTool('generators');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const num = (s: string): number => Number(s);
const money = (n: number): string =>
  `${n < 0 ? '-' : ''}$${Math.abs(n)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const nums = (s: string): number[] | string => {
  const toks = s.split(/[\s,;]+/).filter(Boolean);
  const n = toks.map(Number);
  const bad = n.findIndex((x) => !Number.isFinite(x));
  return bad >= 0 ? `"${toks[bad]}" is not a number.` : n;
};
const ordinal = (n: number): string => {
  const t = n % 100;
  return `${n}${t >= 11 && t <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
};
const medianOf = (s: number[]): number => {
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export const TEXT_S = [
  TEXT({
    slug: 'vowel-remover',
    name: 'Vowel Remover',
    title: 'Vowel Remover: Delete a, e, i, o and u From Any Text',
    desc: 'Remove all the vowels from a text and see how many were taken out, leaving only consonants, digits and punctuation. Free and instant.',
    lead: 'Paste text and strip every vowel from it.',
    about:
      'Dropping the vowels from words is a classic puzzle trick and a quick way to see how readable a text stays without them. The tool deletes the letters a, e, i, o and u in both cases and keeps everything else in place, including spaces, digits and punctuation. It also reports how many vowels were removed. The letter y is treated as a consonant, and accented vowels are removed only when you tick the option.',
    steps: ['Paste your text.', 'Choose whether accented vowels count.', 'Copy the result.'],
    faq: [
      [
        'Is the letter y a vowel here?',
        'No. It is kept as a consonant, because in most English words it acts as one, as in yes and yellow, although it can sound like a vowel in words such as gym.',
      ],
      [
        'Can I still read text without vowels?',
        'Often yes. Consonants carry most of the meaning, which is why shorthand and text messages drop vowels, and why some old writing systems wrote only consonants.',
      ],
      [
        'What about accented vowels?',
        'They are kept unless you tick the accent option, which also removes letters such as é, ü and å by looking at their base letter.',
      ],
      ['Are capital vowels removed too?', 'Yes. Both upper and lower case vowels are deleted, so the capital letters left behind are only consonants.'],
    ],
    fields: [f.area('t', 'Text', 'Hello World', { rows: 4 }), f.check('acc', 'Also remove accented vowels', false)],
    run: (v) => {
      const acc = isOn(v.acc);
      const re = acc ? /[aeiou]\p{M}*/giu : /[aeiou]/gi;
      const src = acc ? v.t.normalize('NFD') : v.t;
      const removed = (src.match(re) ?? []).length;
      const res = src.replace(re, '');
      return [stats(['Vowels removed', String(removed)]), out(acc ? res.normalize('NFC') : res, 'Without vowels', 4)];
    },
    checks: [{ includes: ['Vowels removed: 3', 'Hll Wrld'] }, { values: { t: 'AEIOU xyz' }, includes: ['Vowels removed: 5'] }],
    related: ['vowel-counter', 'remove-accents'],
  }),
  TEXT({
    slug: 'reverse-letters-in-words',
    name: 'Reverse Letters in Each Word',
    title: 'Reverse Letters in Each Word and Keep the Word Order',
    desc: 'Reverse the letters of every word in a text while the words stay in their original order, so Hello World becomes olleH dlroW. Free and instant.',
    lead: 'Paste text and flip the letters inside each word, leaving the word order alone.',
    about:
      'Reversing a whole sentence turns the words around as well as the letters. This tool does something different: it reverses the letters inside each word but keeps the words where they were, so Hello World becomes olleH dlroW. It is handy for puzzles, simple obfuscation and mirror-style effects. Spaces, line breaks and punctuation attached to a word travel with it, so a full stop moves to the front of its word.',
    steps: ['Paste your text.', 'Read the result.', 'Copy it where you need it.'],
    faq: [
      [
        'How is this different from the mirror text tool?',
        'Mirror text reverses the entire string, which also reverses the order of the words. This tool turns only the letters inside each word and leaves the order alone.',
      ],
      [
        'What happens to punctuation?',
        'A mark stuck to a word is reversed with it, so Hi! becomes !iH. Put spaces around punctuation first if you want it to stay at the end.',
      ],
      [
        'Does it keep line breaks?',
        'Yes. Only runs of characters that are not spaces or line breaks are reversed, so the layout of lines and paragraphs stays exactly the same.',
      ],
      [
        'Can I reverse it back?',
        'Yes. Run the tool again on the result and every word returns to its original spelling, since reversing twice gives the starting text.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Hello World', { rows: 4 })],
    run: (v) => [
      out(
        v.t
          .split(/(\s+)/)
          .map((w) => (/\S/.test(w) ? [...w].reverse().join('') : w))
          .join(''),
        'Result',
        4,
      ),
    ],
    checks: [{ includes: ['olleH dlroW'] }, { values: { t: 'a bc\ndef' }, includes: ['a cb\nfed'] }],
    related: ['mirror-text', 'reverse-word-order'],
  }),
  TEXT({
    slug: 'character-position-finder',
    name: 'Character Position Finder',
    title: 'Character Position Finder: Where Does a Letter Appear?',
    desc: 'Find every position of a character in a text, counting from 1, and see how many times it occurs. Free, private and instant.',
    lead: 'Type a text and a character to see each place that character appears.',
    about:
      'Sometimes you need to know exactly where a character sits in a string, for example to fix a column in a fixed-width file, to check a delimiter or to solve a puzzle. The tool lists every position of the character you choose, counting from 1 at the start of the text, and says how many times it occurs. Matching is case-insensitive unless you tick the option. Only the first character you enter in the search box is used.',
    steps: ['Paste or type the text.', 'Enter the character to find.', 'Read the positions.'],
    faq: [
      [
        'Do positions start at 0 or 1?',
        'At 1 here, as people count. Most programming languages count from 0, so subtract one from each position to get the index you would use in code.',
      ],
      [
        'Are spaces and line breaks counted?',
        'Yes. Every character takes a position, including spaces and line breaks, so the numbers match the length of the text as it was pasted.',
      ],
      [
        'Can I search for more than one character?',
        'Only the first character typed is used. To count a whole word or phrase, use the substring counter, which handles longer search terms.',
      ],
      [
        'Does it handle emoji?',
        'Emoji made of several code units may be counted as two positions, because positions follow the text as the browser stores it.',
      ],
    ],
    fields: [f.area('t', 'Text', 'banana', { rows: 3 }), f.text('c', 'Character to find', 'a'), f.check('cs', 'Match case', false)],
    run: (v) => {
      const ch = [...v.c][0];
      if (!ch) return [msg('info', 'Enter a character to find.')];
      const pos: number[] = [];
      [...v.t].forEach((c, i) => {
        if (isOn(v.cs) ? c === ch : c.toLowerCase() === ch.toLowerCase()) pos.push(i + 1);
      });
      return [stats(['Occurrences', String(pos.length)], ['Positions', pos.length ? pos.join(', ') : 'None'])];
    },
    checks: [
      { includes: ['Occurrences: 3', 'Positions: 2, 4, 6'] },
      { values: { c: 'z' }, includes: ['Positions: None'] },
      { values: { c: '' }, includes: ['Enter a character'] },
    ],
    related: ['substring-counter', 'character-frequency'],
  }),
  TEXT({
    slug: 'average-word-length-calculator',
    name: 'Average Word Length Calculator',
    title: 'Average Word Length Calculator for Any Text',
    desc: 'Work out the average number of letters per word in a text, with the word count and the longest word. Free, private and instant.',
    lead: 'Paste a text to see how long its words are on average.',
    about:
      'The average word length is one of the simplest signs of how dense a text is. Everyday English averages about four to five letters per word, while technical and legal writing runs higher. The tool counts the letters and digits in each word, ignores punctuation, divides by the number of words and reports the longest word it found. Hyphenated words and contractions are treated as one word.',
    steps: ['Paste your text.', 'Read the average and the longest word.', 'Shorten long words if you want a simpler style.'],
    faq: [
      [
        'What is a typical average word length?',
        "Conversation and children's books sit near four letters, newspaper articles near five, and academic or legal writing often reaches six or more.",
      ],
      [
        'Are apostrophes and hyphens counted?',
        "They join parts of a word but are not counted as letters, so don't counts as five letters and well-known as eight.",
      ],
      [
        'Does a lower average mean better writing?',
        'Not by itself. Short words are easier to read, but precise long words are sometimes the right choice. Use it as a prompt to review, not a rule.',
      ],
      ['How are numbers handled?', 'A run of digits counts as one word, and each digit counts as a letter, so 2026 is a word of four characters.'],
    ],
    fields: [f.area('t', 'Text', 'the quick brown fox', { rows: 4 })],
    run: (v) => {
      const w = v.t.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
      if (!w.length) return [msg('info', 'Paste some text.')];
      const len = (s: string): number => [...s].filter((c) => /[\p{L}\p{N}]/u.test(c)).length;
      let best = w[0] ?? '';
      for (const x of w) if (len(x) > len(best)) best = x;
      return [
        stats(['Words', String(w.length)], ['Average word length', `${r4(w.reduce((a, x) => a + len(x), 0) / w.length)} letters`], ['Longest word', best]),
      ];
    },
    checks: [{ includes: ['Words: 4', 'Average word length: 4 letters', 'Longest word: quick'] }, { values: { t: '' }, includes: ['Paste some text'] }],
    related: ['word-length-distribution', 'longest-word-finder'],
  }),
];

export const DEVELOPER_Q = [
  DEV({
    slug: 'port-number-lookup',
    name: 'Port Number Lookup',
    title: 'Port Number Lookup: What Service Uses This TCP or UDP Port?',
    desc: 'Look up a network port number to see the common service that uses it, such as 443 for HTTPS, and which range it belongs to. Free and instant.',
    lead: 'Enter a port number to see which service normally uses it.',
    about:
      'Network ports tell a computer which program should receive incoming traffic. Port numbers run from 0 to 65535 and fall into three ranges: well-known ports below 1024 for core services, registered ports from 1024 to 49151 for applications, and dynamic ports above that for temporary connections. The tool names the usual service for about thirty common ports and the range for any port. A service can be run on a different port, so treat it as a hint.',
    steps: ['Enter a port number.', 'Read the usual service and the range.', 'Check your configuration if the port is unexpected.'],
    faq: [
      [
        'What are well-known ports?',
        'Ports 0 to 1023, reserved for core internet services such as web, mail and remote login. Programs usually need extra rights to listen on them.',
      ],
      [
        'Can a service use another port?',
        'Yes. The numbers are conventions, not rules, so a web server can listen on 8080 or any other free port if clients are told which one.',
      ],
      [
        'What is the difference between TCP and UDP ports?',
        'They are separate sets. A TCP port and a UDP port with the same number can serve different programs, though many services use the same number for both.',
      ],
      [
        'Which ports are risky to expose?',
        'Remote desktop on 3389, databases such as 3306 and 5432, and Telnet on 23 should not face the open internet without strong protection, such as a firewall or VPN.',
      ],
    ],
    fields: [f.text('p', 'Port number', '443')],
    run: (v) => {
      const svc: Record<number, string> = {
        20: 'FTP data',
        21: 'FTP control',
        22: 'SSH',
        23: 'Telnet',
        25: 'SMTP (mail between servers)',
        53: 'DNS',
        67: 'DHCP server',
        68: 'DHCP client',
        80: 'HTTP',
        110: 'POP3',
        123: 'NTP (time)',
        143: 'IMAP',
        161: 'SNMP',
        389: 'LDAP',
        443: 'HTTPS',
        465: 'SMTPS',
        587: 'SMTP submission',
        636: 'LDAPS',
        993: 'IMAPS',
        995: 'POP3S',
        1433: 'Microsoft SQL Server',
        3306: 'MySQL',
        3389: 'Remote Desktop (RDP)',
        5432: 'PostgreSQL',
        6379: 'Redis',
        8080: 'HTTP alternate',
        27017: 'MongoDB',
      };
      const t = v.p.trim();
      const p = Number(t);
      if (!/^\d{1,5}$/.test(t) || p > 65535) return [msg('error', 'A port is a whole number from 0 to 65535.')];
      return [
        stats(
          ['Port', String(p)],
          ['Service', svc[p] ?? 'No common service is listed for this port'],
          ['Range', p < 1024 ? 'Well-known (0 to 1023)' : p < 49152 ? 'Registered (1024 to 49151)' : 'Dynamic (49152 to 65535)'],
        ),
      ];
    },
    checks: [
      { includes: ['Service: HTTPS', 'Range: Well-known (0 to 1023)'] },
      { values: { p: '5432' }, includes: ['Service: PostgreSQL', 'Range: Registered'] },
      { values: { p: '50000' }, includes: ['Range: Dynamic'] },
      { values: { p: '70000' }, includes: ['0 to 65535'] },
    ],
    related: ['http-status-codes', 'cidr-host-counter'],
  }),
  DEV({
    slug: 'base64url-converter',
    name: 'Base64URL Converter',
    title: 'Base64URL Converter: Encode and Decode URL-Safe Base64',
    desc: 'Encode text to URL-safe Base64, with minus and underscore and no padding, or decode it back. Free, private and instant.',
    lead: 'Encode text to Base64URL or decode a Base64URL string back to text.',
    about:
      'Standard Base64 uses plus and slash characters and ends with equals signs, all of which have special meanings in web addresses. Base64URL swaps plus for a minus, slash for an underscore and drops the padding, so the result can sit safely in a URL, a filename or a token. JSON Web Tokens use it for their parts. The tool converts text to and from this form, working on the UTF-8 bytes so that accents and emoji survive.',
    steps: ['Choose encode or decode.', 'Paste your text or Base64URL string.', 'Copy the result.'],
    faq: [
      [
        'How does it differ from ordinary Base64?',
        'It replaces plus with minus and slash with underscore, and leaves off the trailing equals signs, so nothing in the output needs escaping in a URL.',
      ],
      [
        'Why is the padding removed?',
        'The equals signs only fill the last group to a fixed length, and a decoder can work out how many are missing from the length of the string.',
      ],
      [
        'Is Base64URL encryption?',
        'No. It is an encoding anyone can reverse, so never use it to hide a secret. It only changes how bytes are written as text.',
      ],
      ['Where is it used?', 'In JSON Web Tokens, in URL parameters that carry binary data, in some file names and in many web APIs that pass identifiers.'],
    ],
    fields: [
      f.select('m', 'Direction', 'enc', [
        ['enc', 'Encode text'],
        ['dec', 'Decode Base64URL'],
      ]),
      f.area('t', 'Input', 'hi??', { rows: 4 }),
    ],
    run: (v) => {
      try {
        if (v.m === 'dec') {
          const s = v.t.trim().replace(/-/g, '+').replace(/_/g, '/');
          if (/[^A-Za-z0-9+/]/.test(s)) throw new Error('bad');
          const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
          return [out(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))), 'Decoded text', 4)];
        }
        const bytes = new TextEncoder().encode(v.t);
        return [
          out(
            btoa(String.fromCharCode(...bytes))
              .replace(/\+/g, '-')
              .replace(/\//g, '_')
              .replace(/=+$/, ''),
            'Base64URL',
            4,
          ),
        ];
      } catch {
        return [msg('error', 'Not valid Base64URL text, or it does not decode to UTF-8.')];
      }
    },
    checks: [
      { includes: ['aGk_Pw'] },
      { values: { m: 'dec', t: 'aGk_Pw' }, includes: ['hi??'] },
      { values: { m: 'dec', t: '***' }, includes: ['Not valid Base64URL'] },
    ],
    related: ['base64', 'jwt-decoder'],
  }),
  DEV({
    slug: 'dns-record-types-guide',
    name: 'DNS Record Types Guide',
    title: 'DNS Record Types Guide: What A, MX, TXT and CNAME Mean',
    desc: 'Choose a DNS record type and see what it does, with an example line. Covers A, AAAA, CNAME, MX, TXT, NS, SOA, PTR, SRV and CAA.',
    lead: 'Pick a DNS record type to see its purpose and an example.',
    about:
      'The Domain Name System stores information about a domain as records, each with a type that says what the data means. An A record points a name to an IPv4 address, an MX record names the mail server, and a TXT record holds free text such as a verification code. This guide explains ten common types in plain words and shows an example of each in the usual zone file layout, so you can read your own settings with more confidence.',
    steps: ['Choose a record type.', 'Read what it does.', 'Compare the example with your own record.'],
    faq: [
      [
        'What is the difference between A and CNAME?',
        'An A record gives an address directly. A CNAME says one name is an alias of another, so the address is looked up again under the target name.',
      ],
      [
        'Why does MX have a number?',
        'It is a priority. Mail is tried at the server with the lowest number first, and the higher numbers are backups used only if it fails.',
      ],
      [
        'What are TXT records used for?',
        'Free text that other systems read, such as email sender policies, domain ownership checks for services and security settings.',
      ],
      [
        'How long do changes take to show?',
        'They follow the TTL, the number of seconds a record may be cached. A low TTL spreads a change faster, while a high one reduces lookups.',
      ],
    ],
    fields: [
      f.select('t', 'Record type', 'A', [
        ['A', 'A'],
        ['AAAA', 'AAAA'],
        ['CNAME', 'CNAME'],
        ['MX', 'MX'],
        ['TXT', 'TXT'],
        ['NS', 'NS'],
        ['SOA', 'SOA'],
        ['PTR', 'PTR'],
        ['SRV', 'SRV'],
        ['CAA', 'CAA'],
      ]),
    ],
    run: (v) => {
      const d: Record<string, [string, string]> = {
        A: ['Points a name to an IPv4 address.', 'example.com.  3600  IN  A  192.0.2.10'],
        AAAA: ['Points a name to an IPv6 address.', 'example.com.  3600  IN  AAAA  2001:db8::10'],
        CNAME: ['Makes one name an alias of another name.', 'www.example.com.  3600  IN  CNAME  example.com.'],
        MX: ['Names the mail server, with a priority where the lowest number is tried first.', 'example.com.  3600  IN  MX  10 mail.example.com.'],
        TXT: [
          'Holds free text that other systems read, such as email policies and ownership codes.',
          'example.com.  3600  IN  TXT  "v=spf1 include:_spf.example.com ~all"',
        ],
        NS: ['Lists the name servers that answer for the domain.', 'example.com.  86400  IN  NS  ns1.example.net.'],
        SOA: [
          'Holds the zone administration data: primary server, contact and refresh timers.',
          'example.com.  3600  IN  SOA  ns1.example.net. admin.example.com. 2026120701 7200 3600 1209600 3600',
        ],
        PTR: ['Maps an address back to a name, used for reverse lookups.', '10.2.0.192.in-addr.arpa.  3600  IN  PTR  example.com.'],
        SRV: ['Gives the host and port of a service, with a priority and a weight.', '_sip._tcp.example.com.  3600  IN  SRV  10 60 5060 sip.example.com.'],
        CAA: ['States which certificate authorities may issue certificates for the domain.', 'example.com.  3600  IN  CAA  0 issue "letsencrypt.org"'],
      };
      const [purpose, ex] = d[v.t] ?? d.A;
      return [stats(['Record', v.t], ['Purpose', purpose]), out(ex, 'Example', 2)];
    },
    checks: [
      { includes: ['Record: A', 'Purpose: Points a name to an IPv4 address.'] },
      { values: { t: 'MX' }, includes: ['lowest number is tried first', 'MX  10 mail.example.com.'] },
    ],
    related: ['http-status-codes', 'ip-address-validator'],
  }),
  DEV({
    slug: 'html-attribute-escaper',
    name: 'HTML Attribute Escaper',
    title: 'HTML Attribute Escaper: Make Text Safe for an Attribute Value',
    desc: 'Escape ampersands, quotes and angle brackets so that text can sit inside an HTML attribute such as title or alt. Free and private.',
    lead: 'Paste text and get it ready to place inside an HTML attribute value.',
    about:
      'An HTML attribute value is wrapped in quotes, so a quote or an ampersand inside it can end the value early or start an entity by mistake. The tool replaces ampersands, double quotes, single quotes, less-than and greater-than signs with their entity references, which is the safe form for title, alt, value and data attributes. It can add the surrounding double quotes too. For building pages in code, use a templating library that escapes for you.',
    steps: ['Paste the text.', 'Choose whether to add surrounding quotes.', 'Copy it into your attribute.'],
    faq: [
      [
        'Which characters are replaced?',
        'The ampersand, both kinds of quote, and the angle brackets. These are the characters that can break an attribute value or be read as markup.',
      ],
      [
        'Why escape the ampersand first?',
        'Because the other replacements add ampersands. Escaping it first stops the entities from being escaped a second time into something unreadable.',
      ],
      [
        'Is this enough to prevent cross-site scripting?',
        'It is the right step for a quoted attribute value, but other places such as URLs and scripts need their own rules, so use a trusted templating library.',
      ],
      [
        'Do I still need to escape text between tags?',
        'Yes, but fewer characters matter there: the ampersand and the angle brackets. The same replacements are harmless in that position.',
      ],
    ],
    fields: [f.area('t', 'Text', 'Say "hi" & <go>', { rows: 3 }), f.check('w', 'Add surrounding double quotes', false)],
    run: (v) => {
      const e = v.t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return [out(isOn(v.w) ? `"${e}"` : e, 'Escaped text', 3)];
    },
    checks: [{ includes: ['Say &quot;hi&quot; &amp; &lt;go&gt;'] }, { values: { t: "it's", w: 'true' }, includes: ['"it&#39;s"'] }],
    related: ['html-entities', 'sql-string-escaper'],
  }),
];

export const DATA_P = [
  DATA({
    slug: 'median-calculator',
    name: 'Median Calculator',
    title: 'Median Calculator: Find the Middle Value of a List',
    desc: 'Find the median of a list of numbers, with the sorted list, the count, the smallest and the largest value. Free, private and instant.',
    lead: 'Paste numbers to find their median, the middle value when sorted.',
    about:
      'The median is the middle value of a list once it is sorted from smallest to largest. With an even number of values it is the average of the two in the middle. Unlike the mean, it is hardly moved by one very large or very small value, which is why house prices and incomes are usually reported as medians. The tool sorts your numbers, shows the median and gives the count and the range.',
    steps: ['Paste your numbers.', 'Read the median.', 'Compare it with the mean if the data has outliers.'],
    faq: [
      [
        'What is the median of an even number of values?',
        'The average of the two middle values. For 1, 2, 3 and 4 the middle pair is 2 and 3, so the median is 2.5.',
      ],
      [
        'When is the median better than the mean?',
        'When a few extreme values would drag the mean away from what is typical, as with incomes, property prices and waiting times.',
      ],
      [
        'Does the order I enter the numbers matter?',
        'No. The tool sorts them first, so the result is the same however the list is arranged, and the sorted list is shown to help you check.',
      ],
      [
        'How is the median different from the mode?',
        'The median is the middle of the sorted list. The mode is the value that appears most often, and a list can have none, one or several.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '7 1 3 5 9 2', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (!n.length) return [msg('info', 'Enter at least one number.')];
      const s = [...n].sort((a, b) => a - b);
      return [
        stats(['Median', r4(medianOf(s))], ['Count', String(s.length)], ['Smallest', r4(s[0])], ['Largest', r4(s[s.length - 1])]),
        out(s.join(' '), 'Sorted list', 2),
      ];
    },
    checks: [{ includes: ['Median: 4', 'Count: 6', 'Smallest: 1', 'Largest: 9', '1 2 3 5 7 9'] }, { values: { n: '5' }, includes: ['Median: 5'] }],
    related: ['mode-finder', 'number-list-statistics'],
  }),
  DATA({
    slug: 'quartile-iqr-calculator',
    name: 'Quartile and IQR Calculator',
    title: 'Quartile and IQR Calculator With Outlier Fences',
    desc: 'Work out Q1, the median, Q3 and the interquartile range of a list of numbers, with the outlier fences at 1.5 times the IQR. Free and instant.',
    lead: 'Paste at least four numbers to get the quartiles, the IQR and the outlier fences.',
    about:
      'Quartiles split sorted data into four equal parts. The first quartile, Q1, is the median of the lower half, the third quartile, Q3, is the median of the upper half, and the interquartile range is Q3 minus Q1, the spread of the middle half. A value more than 1.5 times the IQR beyond a quartile is often flagged as an outlier. This tool uses the median-of-halves method, leaving out the middle value when the count is odd.',
    steps: ['Paste at least four numbers.', 'Read Q1, the median, Q3 and the IQR.', 'Check the fences for outliers.'],
    faq: [
      [
        'Why do different tools give different quartiles?',
        'There are several accepted methods for placing quartiles. This tool uses the median-of-halves method taught in most schools, and spreadsheets may use another one.',
      ],
      [
        'What is the 1.5 times IQR rule?',
        'Values below Q1 minus 1.5 times the IQR, or above Q3 plus 1.5 times the IQR, are called potential outliers, the rule used to draw the whiskers of a box plot.',
      ],
      [
        'Is an outlier always an error?',
        'No. It is only unusual. Check whether it is a mistake, a different kind of case or a real extreme value before deciding to remove it.',
      ],
      [
        'How is the IQR different from the range?',
        'The range uses the smallest and largest values and is moved by outliers. The IQR uses the middle half of the data and ignores the extremes.',
      ],
    ],
    fields: [f.area('n', 'Numbers', '1 2 3 4 5 6 7 8', { rows: 3 })],
    run: (v) => {
      const n = nums(v.n);
      if (typeof n === 'string') return [msg('error', n)];
      if (n.length < 4) return [msg('info', 'Enter at least four numbers.')];
      const s = [...n].sort((a, b) => a - b);
      const h = Math.floor(s.length / 2);
      const [q1, q3] = [medianOf(s.slice(0, h)), medianOf(s.slice(s.length - h))];
      const iqr = q3 - q1;
      return [
        stats(
          ['Q1', r4(q1)],
          ['Median', r4(medianOf(s))],
          ['Q3', r4(q3)],
          ['IQR', r4(iqr)],
          ['Lower fence', r4(q1 - 1.5 * iqr)],
          ['Upper fence', r4(q3 + 1.5 * iqr)],
        ),
      ];
    },
    checks: [
      { includes: ['Q1: 2.5', 'Median: 4.5', 'Q3: 6.5', 'IQR: 4', 'Lower fence: -3.5', 'Upper fence: 12.5'] },
      { values: { n: '1 2 3 4 5' }, includes: ['Q1: 1.5', 'Q3: 4.5'] },
      { values: { n: '1 2' }, includes: ['at least four'] },
    ],
    related: ['five-number-summary', 'outlier-detector'],
  }),
  DATA({
    slug: 'binomial-probability-calculator',
    name: 'Binomial Probability Calculator',
    title: 'Binomial Probability Calculator: Exactly, At Most, At Least',
    desc: 'Work out binomial probabilities for n trials with success chance p: exactly k, at most k and at least k successes. Free and instant.',
    lead: 'Enter the number of trials, the number of successes and the chance of success.',
    about:
      'A binomial experiment repeats the same trial a fixed number of times, with two outcomes and the same chance of success each time, such as flipping a coin or checking items from a production line. The tool gives the chance of exactly k successes, of at most k and of at least k, plus the mean number of successes. It supports up to 500 trials. Trials must be independent for the model to fit.',
    steps: ['Enter the number of trials and the successes you care about.', 'Enter the chance of success per trial.', 'Read the three probabilities.'],
    faq: [
      [
        'What does independent mean here?',
        'The result of one trial does not change the chance in the next. Drawing cards without putting them back breaks this rule, so a different model applies.',
      ],
      ['How do I enter the chance?', 'As a number between 0 and 1, so a 30 percent chance is 0.3. The chance stays the same across every trial.'],
      [
        'What is the mean of a binomial distribution?',
        'The number of trials times the chance of success. Ten trials at 0.3 give a mean of 3 successes, though a single run may differ.',
      ],
      [
        'What if I need at least one success?',
        'Set k to 1 and read the at least line. It equals one minus the chance of no successes at all, which is a quick check.',
      ],
    ],
    fields: [
      f.num('n', 'Trials (n)', 10, { min: 1, max: 500, step: 1 }),
      f.num('k', 'Successes (k)', 3, { min: 0, max: 500, step: 1 }),
      f.num('p', 'Chance of success (p)', 0.3, { min: 0, max: 1, step: 0.01 }),
    ],
    run: (v) => {
      const [n, k, p] = [num(v.n), num(v.k), num(v.p)];
      if (!Number.isInteger(n) || n < 1 || n > 500 || !Number.isInteger(k) || k < 0 || k > n || !(p >= 0 && p <= 1))
        return [msg('error', 'Use whole numbers with 1 to 500 trials, successes from 0 to n, and a chance from 0 to 1.')];
      const pmf: number[] = [];
      if (p === 0) pmf.push(...Array.from({ length: n + 1 }, (_x, i) => (i === 0 ? 1 : 0)));
      else if (p === 1) pmf.push(...Array.from({ length: n + 1 }, (_x, i) => (i === n ? 1 : 0)));
      else {
        pmf[0] = (1 - p) ** n;
        for (let i = 0; i < n; i++) pmf[i + 1] = (pmf[i] * (n - i) * p) / ((i + 1) * (1 - p));
      }
      const sum = (a: number, b: number): number => pmf.slice(a, b + 1).reduce((x, y) => x + y, 0);
      return [stats([`P(X = ${k})`, r4(pmf[k])], [`P(X ≤ ${k})`, r4(sum(0, k))], [`P(X ≥ ${k})`, r4(sum(k, n))], ['Mean', r4(n * p)])];
    },
    checks: [{ includes: ['P(X = 3): 0.2668', 'P(X ≤ 3): 0.6496', 'P(X ≥ 3): 0.6172', 'Mean: 3'] }, { values: { k: '11' }, includes: ['0 to n'] }],
    related: ['permutation-combination-calculator', 'sample-size-calculator'],
  }),
];

export const SECURITY_P = [
  SECURITY({
    slug: 'password-crack-time-estimator',
    name: 'Password Crack Time Estimator',
    title: 'Password Crack Time Estimator: How Long to Guess It?',
    desc: 'Estimate how long a brute-force attack takes to guess a random password from its length, the character set and the guesses per second. Free.',
    lead: 'Choose a length and a character set to see how long guessing would take.',
    about:
      'A brute-force attack tries every possible password until one works. The number of possibilities is the size of the character set raised to the power of the length, and on average an attacker finds the password after trying half of them. Dividing by the guesses per second gives a time. The default of ten billion guesses a second suits fast offline attacks on weak hashes. The estimate applies only to truly random passwords, not to words or patterns.',
    steps: ['Enter the password length.', 'Choose the character set and the guess rate.', 'Read the average time to crack.'],
    faq: [
      [
        'Does this work for passwords I chose myself?',
        'Not well. People choose words and patterns, which attackers try first, so real passwords fall much faster than a random one of the same length and set.',
      ],
      [
        'Why is the guess rate so high?',
        'Offline attacks on stolen password hashes can use graphics cards to test billions of guesses a second against fast hashes. Online login attempts are far slower.',
      ],
      [
        'What helps more, length or symbols?',
        'Length. Each extra character multiplies the possibilities by the size of the set, so adding characters grows the time faster than widening the set a little.',
      ],
      [
        'Why use half of the combinations?',
        'On average the correct password is found halfway through the search, so half the total is the expected effort. The worst case is the full total.',
      ],
    ],
    fields: [
      f.num('len', 'Password length', 8, { min: 1, max: 64, step: 1 }),
      f.select('pool', 'Characters used', '94', [
        ['10', 'Digits only (10)'],
        ['26', 'Lower-case letters (26)'],
        ['52', 'Upper and lower-case letters (52)'],
        ['62', 'Letters and digits (62)'],
        ['94', 'Letters, digits and symbols (94)'],
      ]),
      f.num('rate', 'Guesses per second', 10000000000, { min: 1, step: 1000000 }),
    ],
    run: (v) => {
      const [len, pool, rate] = [num(v.len), num(v.pool), num(v.rate)];
      if (!Number.isInteger(len) || len < 1 || len > 64 || !(rate >= 1)) return [msg('error', 'Enter a length from 1 to 64 and at least 1 guess per second.')];
      const combos = pool ** len;
      const s = combos / 2 / rate;
      const fmt = (x: number): string =>
        x < 1
          ? 'less than a second'
          : x < 60
            ? `${r4(x)} seconds`
            : x < 3600
              ? `${r4(x / 60)} minutes`
              : x < 86400
                ? `${r4(x / 3600)} hours`
                : x < 31557600
                  ? `${r4(x / 86400)} days`
                  : `${(x / 31557600).toExponential(2)} years`;
      return [stats(['Possible passwords', combos.toExponential(2)], ['Average time to crack', fmt(s)])];
    },
    checks: [
      { includes: ['Possible passwords: 6.10e+15', 'Average time to crack: 3.5276 days'] },
      { values: { len: '4', pool: '10' }, includes: ['less than a second'] },
      { values: { len: '0' }, includes: ['1 to 64'] },
    ],
    related: ['password-entropy-calculator', 'password-strength-checker'],
  }),
  SECURITY({
    slug: 'ip-address-class-finder',
    name: 'IPv4 Address Class Finder',
    title: 'IPv4 Address Class Finder: Class A, B, C, D or E',
    desc: 'Find the classful network class of an IPv4 address from its first number, with the default mask and the hosts per network. Free and instant.',
    lead: 'Type an IPv4 address to see its class and default subnet mask.',
    about:
      'Before CIDR, IPv4 addresses were grouped into classes by their first number. Class A covers 1 to 126 with a default mask of 255.0.0.0, class B covers 128 to 191 with 255.255.0.0, and class C covers 192 to 223 with 255.255.255.0. Class D, from 224 to 239, is reserved for multicast and class E, from 240 up, for experiments. Classes are no longer used to assign addresses, but they still appear in courses and older documents.',
    steps: ['Type an IPv4 address.', 'Read its class and default mask.', 'Use CIDR notation for real network planning.'],
    faq: [
      [
        'Are classes still used today?',
        'Not for assigning addresses. Classless routing with prefix lengths replaced them in the 1990s, but the names remain in teaching and older tools.',
      ],
      [
        'Why is 127 missing from class A?',
        'The 127.0.0.0 block is reserved for loopback, the address a computer uses to talk to itself, so it is not given to ordinary networks.',
      ],
      [
        'How many hosts fit in each class?',
        'A class A network holds 16,777,214 hosts, class B holds 65,534 and class C holds 254, after the network and broadcast addresses are set aside.',
      ],
      [
        'What is class D for?',
        'Multicast, where one packet is delivered to a group of interested receivers. Class D addresses are never given to a single computer.',
      ],
    ],
    fields: [f.text('ip', 'IPv4 address', '192.168.1.5')],
    run: (v) => {
      const o = v.ip.trim().split('.');
      if (o.length !== 4 || o.some((x) => !/^\d{1,3}$/.test(x) || Number(x) > 255))
        return [msg('error', 'Write the address as four numbers from 0 to 255 separated by dots.')];
      const a = Number(o[0]);
      const r: [string, string, string] =
        a === 0
          ? ['Reserved (this network)', 'None', 'None']
          : a < 127
            ? ['Class A', '255.0.0.0', '16,777,214']
            : a === 127
              ? ['Loopback (reserved)', '255.0.0.0', 'None']
              : a < 192
                ? ['Class B', '255.255.0.0', '65,534']
                : a < 224
                  ? ['Class C', '255.255.255.0', '254']
                  : a < 240
                    ? ['Class D (multicast)', 'None', 'None']
                    : ['Class E (experimental)', 'None', 'None'];
      return [stats(['Class', r[0]], ['Default mask', r[1]], ['Hosts per network', r[2]])];
    },
    checks: [
      { includes: ['Class: Class C', 'Default mask: 255.255.255.0', 'Hosts per network: 254'] },
      { values: { ip: '10.1.2.3' }, includes: ['Class: Class A'] },
      { values: { ip: '230.0.0.1' }, includes: ['multicast'] },
      { values: { ip: '1.2.3' }, includes: ['four numbers'] },
    ],
    related: ['private-ip-checker', 'cidr-calculator'],
  }),
];

export const TIME_P = [
  TIME({
    slug: 'century-finder',
    name: 'Century Finder',
    title: 'Century Finder: Which Century, Decade and Millennium Is a Year?',
    desc: 'Find which century, millennium and decade a year belongs to, such as 2026 in the 21st century. Free, private and instant.',
    lead: 'Enter a year to see its century, millennium and decade.',
    about:
      'Centuries are counted so that the first century runs from year 1 to year 100, which means the 1900s are the 20th century and the year 2000 still belongs to the 20th, while 2001 begins the 21st. People often get this wrong because the number of the century is one more than the first two digits of the year. The tool applies the rule for any year from 1 to 9999 and names the decade as well.',
    steps: ['Enter a year.', 'Read the century, millennium and decade.', 'Use the ordinal form in your writing.'],
    faq: [
      [
        'Why is 2000 in the 20th century?',
        'Because the first century ran from year 1 to year 100, so every century ends on a year ending in 00. The 21st century began with 2001.',
      ],
      ['How do I work out the century in my head?', 'Divide the year by 100 and round up. The year 1776 gives 17.76, which rounds up to the 18th century.'],
      [
        'Is the decade the same as the century?',
        'No. A decade is ten years, such as the 2020s, named by the first three digits. A century is a hundred years and has an ordinal number.',
      ],
      [
        'Does this cover years before year 1?',
        'No. There is no year 0 in the calendar, and years before it are counted as BC, which this tool does not handle.',
      ],
    ],
    fields: [f.num('y', 'Year', 2026, { min: 1, max: 9999, step: 1 })],
    run: (v) => {
      const y = num(v.y);
      if (!Number.isInteger(y) || y < 1 || y > 9999) return [msg('error', 'Enter a whole year from 1 to 9999.')];
      return [
        stats(
          ['Century', `${ordinal(Math.ceil(y / 100))} century`],
          ['Millennium', `${ordinal(Math.ceil(y / 1000))} millennium`],
          ['Decade', `${Math.floor(y / 10) * 10}s`],
        ),
      ];
    },
    checks: [
      { includes: ['Century: 21st century', 'Millennium: 3rd millennium', 'Decade: 2020s'] },
      { values: { y: '2000' }, includes: ['Century: 20th century', 'Millennium: 2nd millennium'] },
      { values: { y: '1112' }, includes: ['Century: 12th century'] },
      { values: { y: '0' }, includes: ['1 to 9999'] },
    ],
    related: ['leap-year-checker', 'roman-numeral-converter'],
  }),
  TIME({
    slug: 'pomodoro-planner',
    name: 'Pomodoro Planner',
    title: 'Pomodoro Planner: A Timetable for Your Focus Sessions',
    desc: 'Plan a Pomodoro schedule from a start time, the number of sessions and your work and break lengths, with a finish time. Free and instant.',
    lead: 'Enter a start time and the number of focus sessions to get a full timetable.',
    about:
      'The Pomodoro method splits work into short focused sessions, traditionally 25 minutes, separated by 5 minute breaks, with a longer break after every four sessions. This planner builds the timetable for you. Give it a start time and the number of sessions, and it lists when each session and break begins and ends, and when you will finish, with no break after the last session. You can change the lengths to suit your own rhythm.',
    steps: ['Enter the start time and the number of sessions.', 'Adjust the work and break lengths if you like.', 'Follow the timetable.'],
    faq: [
      [
        'What is the classic Pomodoro length?',
        'Twenty-five minutes of work and a five minute break, repeated four times, followed by a longer break of fifteen to thirty minutes.',
      ],
      [
        'Can I change the lengths?',
        'Yes. Some people prefer 50 minutes of work and a ten minute break. Use the lengths that let you stay focused without feeling rushed.',
      ],
      [
        'Why no break after the last session?',
        'Because the plan ends there. The finish time is the end of the last work session, so you can see exactly when the whole block is over.',
      ],
      ['What if the schedule passes midnight?', 'The times wrap around to the next day on the 24-hour clock, so a session ending at 00:30 appears as 00:30.'],
    ],
    fields: [
      f.text('start', 'Start time (24-hour)', '09:00'),
      f.num('n', 'Focus sessions', 8, { min: 1, max: 24, step: 1 }),
      f.num('w', 'Work minutes', 25, { min: 1, max: 180, step: 1 }),
      f.num('b', 'Short break minutes', 5, { min: 0, max: 60, step: 1 }),
      f.num('lb', 'Long break minutes', 15, { min: 0, max: 120, step: 1 }),
    ],
    run: (v) => {
      const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(v.start.trim());
      const [n, w, b, lb] = [num(v.n), num(v.w), num(v.b), num(v.lb)];
      if (!m) return [msg('error', 'Write the start time as 09:00 on the 24-hour clock.')];
      if (!Number.isInteger(n) || n < 1 || n > 24 || !(w >= 1) || !(b >= 0) || !(lb >= 0))
        return [msg('error', 'Enter 1 to 24 sessions and sensible lengths in minutes.')];
      const t0 = Number(m[1]) * 60 + Number(m[2]);
      const hm = (x: number): string => `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
      let t = t0;
      const rows: string[][] = [];
      for (let i = 1; i <= n; i++) {
        rows.push([`Focus ${i}`, hm(t), hm(t + w)]);
        t += w;
        if (i < n) {
          const long = i % 4 === 0;
          rows.push([long ? 'Long break' : 'Break', hm(t), hm(t + (long ? lb : b))]);
          t += long ? lb : b;
        }
      }
      return [
        stats(['Finish', hm(t)], ['Focus time', `${n * w} minutes`], ['Total time', `${t - t0} minutes`]),
        { kind: 'table', head: ['Block', 'Start', 'End'], rows },
      ];
    },
    checks: [
      { includes: ['Finish: 13:05', 'Focus time: 200 minutes', 'Total time: 245 minutes', 'Focus 1\t09:00\t09:25', 'Long break\t10:55\t11:10'] },
      { values: { start: '9am' }, includes: ['24-hour clock'] },
    ],
    related: ['hours-between-times', 'time-duration-adder'],
  }),
  TIME({
    slug: 'time-rounding-tool',
    name: 'Time Rounding Tool',
    title: 'Time Rounding Tool: Round a Time to 5, 15 or 30 Minutes',
    desc: 'Round a clock time to the nearest 5, 10, 15, 30 or 60 minutes, and see the times rounded down and up. Free, private and instant.',
    lead: 'Enter a time and an interval to round it for a timesheet.',
    about:
      'Timesheets and billing often round times to the nearest block, such as a quarter of an hour. The tool takes a time on the 24-hour clock and rounds it to the nearest 5, 10, 15, 30 or 60 minutes, and also shows the value rounded down and rounded up. A time exactly halfway between two blocks rounds up. If a time rounds up past midnight it wraps to 00:00. Check your employment rules before relying on rounding.',
    steps: ['Enter the time.', 'Choose the interval.', 'Read the rounded, down and up values.'],
    faq: [
      [
        'How is a halfway time rounded?',
        'Up. A time of 09:07 and a half minutes would go up, and for whole minutes 09:08 rounds to 09:15 when using a 15 minute block.',
      ],
      [
        'Is rounding time legal for pay?',
        'Rules vary by country and by employer. Some places require that rounding does not reduce pay over time, so check local employment law and your contract.',
      ],
      [
        'What is the difference between rounding down and the nearest?',
        'Rounding down always moves back to the start of the block. The nearest value moves to whichever end of the block is closer.',
      ],
      [
        'Which interval is most common?',
        'Fifteen minutes is common for timesheets, six minutes for legal billing in tenths of an hour, and five minutes for some schedules.',
      ],
    ],
    fields: [
      f.text('t', 'Time (24-hour)', '09:08'),
      f.select('i', 'Round to', '15', [
        ['5', '5 minutes'],
        ['10', '10 minutes'],
        ['15', '15 minutes'],
        ['30', '30 minutes'],
        ['60', '60 minutes'],
      ]),
    ],
    run: (v) => {
      const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(v.t.trim());
      if (!m) return [msg('error', 'Write the time as 09:08 on the 24-hour clock.')];
      const [x, i] = [Number(m[1]) * 60 + Number(m[2]), num(v.i)];
      const hm = (a: number): string => `${String(Math.floor(a / 60) % 24).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
      return [stats(['Rounded to nearest', hm(Math.round(x / i) * i)], ['Rounded down', hm(Math.floor(x / i) * i)], ['Rounded up', hm(Math.ceil(x / i) * i)])];
    },
    checks: [
      { includes: ['Rounded to nearest: 09:15', 'Rounded down: 09:00', 'Rounded up: 09:15'] },
      { values: { t: '09:07' }, includes: ['Rounded to nearest: 09:00'] },
      { values: { t: '23:58' }, includes: ['Rounded up: 00:00'] },
    ],
    related: ['hours-between-times', 'decimal-hours-converter'],
  }),
];

export const DESIGN_P = [
  DESIGN({
    slug: 'rgb-to-cmyk-converter',
    name: 'RGB to CMYK Converter',
    title: 'RGB to CMYK Converter: Screen Colours for Print',
    desc: 'Convert red, green and blue values to cyan, magenta, yellow and black percentages with the standard formula. Free, private and instant.',
    lead: 'Enter red, green and blue values from 0 to 255 to get the CMYK percentages.',
    about:
      'Screens mix red, green and blue light, while printers mix cyan, magenta, yellow and black ink. The textbook conversion finds the black level from the brightest channel, then scales the other three. It is a quick estimate: printers use colour profiles, and the result on paper depends on the ink, the paper and the press, so pure screen colours such as bright blue often look duller in print. Ask your printer for a proof of important colours.',
    steps: ['Enter red, green and blue from 0 to 255.', 'Read the CMYK percentages.', 'Ask your printer for a proof before a large run.'],
    faq: [
      [
        'Why do colours look duller in print?',
        'Screens emit light and can show very bright, saturated colours, while ink on paper reflects light and cannot reach the same range, called the gamut.',
      ],
      [
        'Is this conversion exact?',
        'No. It is the simple mathematical formula, without a colour profile. Print shops use profiles tuned to their inks, so their result will differ.',
      ],
      [
        'What does the K stand for?',
        'Key, the black plate, which is the plate other colours are aligned to. Using black ink is cheaper and gives sharper text than mixing three colours.',
      ],
      [
        'How do I go from CMYK back to RGB?',
        'Multiply each channel by one minus the black level and one minus the ink fraction. The result is again approximate, because of the colour profiles.',
      ],
    ],
    fields: [
      f.num('r', 'Red (0 to 255)', 255, { min: 0, max: 255, step: 1 }),
      f.num('g', 'Green (0 to 255)', 0, { min: 0, max: 255, step: 1 }),
      f.num('b', 'Blue (0 to 255)', 0, { min: 0, max: 255, step: 1 }),
    ],
    run: (v) => {
      const c = [num(v.r), num(v.g), num(v.b)];
      if (c.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) return [msg('error', 'Each value must be a whole number from 0 to 255.')];
      const [r, g, b] = c.map((x) => x / 255);
      const k = 1 - Math.max(r, g, b);
      const p = (x: number): string => `${Number((x * 100).toFixed(1))}%`;
      if (k === 1) return [stats(['CMYK', '0%, 0%, 0%, 100%'])];
      return [stats(['CMYK', [(1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k].map(p).join(', ')])];
    },
    checks: [
      { includes: ['CMYK: 0%, 100%, 100%, 0%'] },
      { values: { r: '0', g: '0', b: '0' }, includes: ['CMYK: 0%, 0%, 0%, 100%'] },
      { values: { r: '51', g: '102', b: '153' }, includes: ['CMYK: 66.7%, 33.3%, 0%, 40%'] },
      { values: { r: '300' }, includes: ['0 to 255'] },
    ],
    related: ['color-converter', 'hex-to-hsl'],
  }),
  DESIGN({
    slug: 'line-height-calculator',
    name: 'Line Height Calculator',
    title: 'Line Height Calculator: Pixels and the Unitless CSS Value',
    desc: 'Work out the line height in pixels from a font size and a ratio, and get the unitless CSS value for the stylesheet. Free and instant.',
    lead: 'Enter a font size and a line height ratio to get the spacing in pixels.',
    about:
      "Line height, also called leading, is the distance between the baselines of lines of text. Body text reads best at about 1.4 to 1.6 times the font size, headings can be tighter at 1.1 to 1.3, and very long lines need more. In CSS a unitless value is multiplied by the element's own font size, which keeps spacing in proportion when sizes change. The tool shows the result in pixels and as a ready line of CSS.",
    steps: ['Enter the font size in pixels.', 'Enter the line height ratio.', 'Copy the CSS line.'],
    faq: [
      [
        'Why use a unitless value?',
        "A unitless number is multiplied by each element's own font size, so children keep the right ratio. A fixed pixel value is inherited as is and can be too tight.",
      ],
      [
        'What ratio is best for body text?',
        'Between 1.4 and 1.6 suits most reading text. Longer lines and smaller type need more space, and short headings need less.',
      ],
      [
        'What does WCAG require?',
        'Success criterion 1.4.12 asks that content still works when a user sets line height to at least 1.5 times the font size, so avoid fixed-height boxes.',
      ],
      [
        'Does line height include the text itself?',
        'Yes. It is the full height of a line box, so a 16 pixel font with a ratio of 1.5 has a 24 pixel line, with 4 pixels above and below.',
      ],
    ],
    fields: [f.num('s', 'Font size (px)', 16, { min: 1, step: 1 }), f.num('r', 'Line height ratio', 1.5, { min: 0.5, max: 4, step: 0.05 })],
    run: (v) => {
      const [s, r] = [num(v.s), num(v.r)];
      if (!(s >= 1) || !(r >= 0.5 && r <= 4)) return [msg('error', 'Enter a font size of at least 1 and a ratio from 0.5 to 4.')];
      return [stats(['Line height', `${r4(s * r)}px`], ['CSS', `line-height: ${r4(r)};`])];
    },
    checks: [
      { includes: ['Line height: 24px', 'CSS: line-height: 1.5;'] },
      { values: { s: '18', r: '1.6' }, includes: ['Line height: 28.8px'] },
      { values: { r: '9' }, includes: ['0.5 to 4'] },
    ],
    related: ['type-scale-generator', 'px-to-rem'],
  }),
];

export const BUSINESS_O = [
  BUSINESS({
    slug: 'straight-line-depreciation-calculator',
    name: 'Straight-Line Depreciation Calculator',
    title: 'Straight-Line Depreciation Calculator With a Yearly Table',
    desc: 'Work out straight-line depreciation from cost, salvage value and useful life, with a table of expense and book value by year. Free and instant.',
    lead: 'Enter the cost, the salvage value and the useful life to see the yearly depreciation.',
    about:
      'Straight-line depreciation spreads the cost of an asset, less what it will be worth at the end, evenly over its useful life. An asset costing 10,000 with a salvage value of 1,000 and a life of five years loses 1,800 a year. It is the simplest and most common method in accounts. The tool shows the yearly and monthly expense and a table with the accumulated depreciation and the book value at each year end.',
    steps: ['Enter the cost and the salvage value.', 'Enter the useful life in years.', 'Read the table.'],
    faq: [
      ['What is salvage value?', 'The amount you expect to get for the asset at the end of its useful life, by selling it or scrapping it. It can be zero.'],
      [
        'What is book value?',
        'The cost minus the depreciation charged so far. It is what the asset is recorded at in the accounts, not necessarily what it would sell for.',
      ],
      [
        'When is another method used?',
        'Declining balance methods charge more in early years, which suits assets that lose value quickly, and units of production suits machines worn by use.',
      ],
      [
        'Is this the same as tax depreciation?',
        'Not always. Tax authorities set their own methods and lives, so check the rules where you file before using these figures in a return.',
      ],
    ],
    fields: [
      f.num('c', 'Cost ($)', 10000, { min: 0, step: 100 }),
      f.num('s', 'Salvage value ($)', 1000, { min: 0, step: 100 }),
      f.num('l', 'Useful life (years)', 5, { min: 1, max: 50, step: 1 }),
    ],
    run: (v) => {
      const [c, s, l] = [num(v.c), num(v.s), num(v.l)];
      if (!(c >= 0) || !(s >= 0) || s > c || !Number.isInteger(l) || l < 1 || l > 50)
        return [msg('error', 'Enter a cost, a salvage value no higher than the cost, and a whole life from 1 to 50 years.')];
      const a = (c - s) / l;
      return [
        stats(['Annual depreciation', money(a)], ['Monthly depreciation', money(a / 12)]),
        {
          kind: 'table',
          head: ['Year', 'Expense', 'Accumulated', 'Book value'],
          rows: Array.from({ length: l }, (_x, i) => [String(i + 1), money(a), money(a * (i + 1)), money(c - a * (i + 1))]),
        },
      ];
    },
    checks: [
      { includes: ['Annual depreciation: $1,800.00', 'Monthly depreciation: $150.00', '5\t$1,800.00\t$9,000.00\t$1,000.00'] },
      { values: { s: '20000' }, includes: ['no higher than the cost'] },
    ],
    related: ['payback-period-calculator', 'gross-profit-calculator'],
  }),
  BUSINESS({
    slug: 'current-ratio-calculator',
    name: 'Current Ratio Calculator',
    title: 'Current Ratio and Quick Ratio Calculator for Liquidity',
    desc: 'Work out the current ratio, the quick ratio and the working capital of a business from its current assets, inventory and current liabilities. Free.',
    lead: 'Enter current assets, inventory and current liabilities to test short-term liquidity.',
    about:
      'The current ratio divides current assets by current liabilities and shows whether a business can pay what it owes within a year. A ratio above 1 means assets exceed the bills, and 1.5 to 2 is often seen as comfortable, though it varies by industry. The quick ratio removes inventory, which can be slow to turn into cash. Working capital is the difference in money terms. Use the figures from the balance sheet.',
    steps: ['Enter current assets, inventory and current liabilities.', 'Read the two ratios and the working capital.', 'Compare them with your industry.'],
    faq: [
      [
        'What is a good current ratio?',
        'Between 1.5 and 2 is often called healthy, though shops that sell for cash may run lower and manufacturers with long cycles need higher.',
      ],
      [
        'Why does the quick ratio exclude inventory?',
        'Stock can take time to sell and may sell at a discount, so the quick ratio shows whether bills can be met from cash and receivables alone.',
      ],
      [
        'Can a ratio be too high?',
        'Yes. A very high ratio may mean cash or stock is sitting idle instead of being invested in the business or returned to owners.',
      ],
      [
        'What counts as a current liability?',
        'Debts due within a year, such as supplier bills, short-term loans, taxes owed and the part of long-term debt that falls due this year.',
      ],
    ],
    fields: [
      f.num('ca', 'Current assets ($)', 150000, { min: 0, step: 1000 }),
      f.num('inv', 'Inventory ($)', 40000, { min: 0, step: 1000 }),
      f.num('cl', 'Current liabilities ($)', 100000, { min: 1, step: 1000 }),
    ],
    run: (v) => {
      const [ca, inv, cl] = [num(v.ca), num(v.inv), num(v.cl)];
      if (!(ca >= 0) || !(inv >= 0) || inv > ca || !(cl > 0))
        return [msg('error', 'Enter assets, inventory no higher than the assets, and liabilities above zero.')];
      return [stats(['Current ratio', r4(ca / cl)], ['Quick ratio', r4((ca - inv) / cl)], ['Working capital', money(ca - cl)])];
    },
    checks: [{ includes: ['Current ratio: 1.5', 'Quick ratio: 1.1', 'Working capital: $50,000.00'] }, { values: { cl: '0' }, includes: ['above zero'] }],
    related: ['inventory-turnover-calculator', 'break-even-calculator'],
  }),
  BUSINESS({
    slug: 'net-profit-margin-calculator',
    name: 'Net Profit Margin Calculator',
    title: 'Net Profit Margin Calculator: What Share of Sales Is Profit?',
    desc: 'Work out net profit and net profit margin from revenue and total expenses, including a loss shown as a negative number. Free and instant.',
    lead: 'Enter revenue and total expenses to see the net profit and the margin.',
    about:
      'Net profit margin shows how many cents of profit a business keeps from each dollar of sales after all costs, including tax and interest. It is net profit divided by revenue, times 100. Revenue of 200,000 with expenses of 170,000 leaves 30,000, a margin of 15 percent. Gross profit margin looks only at the cost of goods, so net margin is the stricter test. A negative result means the business made a loss in the period.',
    steps: ['Enter total revenue.', 'Enter total expenses, all costs included.', 'Read the net profit and the margin.'],
    faq: [
      [
        'What is a good net profit margin?',
        'It varies widely. Software firms can exceed 20 percent, supermarkets often earn 1 to 3 percent, and most small businesses aim for 10 percent or more.',
      ],
      [
        'How is net margin different from gross margin?',
        'Gross margin subtracts only the direct cost of making the goods. Net margin subtracts every cost, such as rent, wages, interest and tax.',
      ],
      [
        'What if my expenses exceed my revenue?',
        'The profit comes out negative, which is a loss, and the margin is negative too, shown here so you can see how large the shortfall is.',
      ],
      [
        'Which period should I use?',
        'Use the same period for both figures, such as a month, quarter or year, and compare like with like when you look at trends.',
      ],
    ],
    fields: [f.num('rev', 'Revenue ($)', 200000, { min: 0.01, step: 1000 }), f.num('exp', 'Total expenses ($)', 170000, { min: 0, step: 1000 })],
    run: (v) => {
      const [rev, ex] = [num(v.rev), num(v.exp)];
      if (!(rev > 0) || !(ex >= 0)) return [msg('error', 'Enter revenue above zero and expenses of zero or more.')];
      return [stats(['Net profit (or loss)', money(rev - ex)], ['Net profit margin', `${r4(((rev - ex) / rev) * 100)}%`])];
    },
    checks: [{ includes: ['Net profit (or loss): $30,000.00', 'Net profit margin: 15%'] }, { values: { exp: '250000' }, includes: ['-$50,000.00', '-25%'] }],
    related: ['gross-profit-calculator', 'markup-margin-converter'],
  }),
  BUSINESS({
    slug: 'revenue-per-employee-calculator',
    name: 'Revenue per Employee Calculator',
    title: 'Revenue per Employee Calculator: A Productivity Ratio',
    desc: 'Divide revenue by the number of employees to see revenue per employee, and optionally profit per employee. Free, private and instant.',
    lead: 'Enter revenue and headcount to see how much each employee brings in.',
    about:
      'Revenue per employee divides annual revenue by the average number of staff and is a quick sign of how productive a business is. Software and finance firms often reach several hundred thousand per head, while labour-heavy services and retail earn much less. Compare it with companies in the same industry and size, and track it over time. Add the profit figure to see profit per employee. Part-time staff are best counted as full-time equivalents.',
    steps: ['Enter annual revenue.', 'Enter the average number of employees.', 'Add profit if you want profit per employee.'],
    faq: [
      [
        'How do I count part-time staff?',
        'Use full-time equivalents, so two half-time workers count as one. That keeps the ratio fair when businesses use different mixes of hours.',
      ],
      [
        'Is a higher number always better?',
        'Not necessarily. It can reflect automation or outsourcing, or a business that is stretched thin. Read it alongside profit and staff turnover.',
      ],
      [
        'Which headcount should I use?',
        'The average over the period, found by adding the start and end headcount and dividing by two, not just the figure on the last day.',
      ],
      [
        'How do I compare with competitors?',
        'Public companies publish revenue and headcount in their annual reports, so you can work out the ratio for peers in the same sector.',
      ],
    ],
    fields: [
      f.num('rev', 'Annual revenue ($)', 5000000, { min: 0, step: 10000 }),
      f.num('n', 'Average employees', 50, { min: 1, step: 1 }),
      f.num('pr', 'Annual profit ($, optional)', 500000, { step: 10000 }),
    ],
    run: (v) => {
      const [rev, n, pr] = [num(v.rev), num(v.n), num(v.pr)];
      if (!(rev >= 0) || !(n >= 1) || !Number.isFinite(pr)) return [msg('error', 'Enter revenue of zero or more and at least one employee.')];
      return [stats(['Revenue per employee', money(rev / n)], ['Profit per employee', money(pr / n)])];
    },
    checks: [
      { includes: ['Revenue per employee: $100,000.00', 'Profit per employee: $10,000.00'] },
      { values: { n: '0' }, includes: ['at least one employee'] },
    ],
    related: ['employee-turnover-calculator', 'net-profit-margin-calculator'],
  }),
];

export const FILES_N = [
  FILES({
    slug: 'print-size-calculator',
    name: 'Print Size Calculator',
    title: 'Print Size Calculator: How Large Can a Photo Be Printed?',
    desc: 'Work out the print size in inches and centimetres of an image from its pixel dimensions and the print resolution in dots per inch. Free.',
    lead: 'Enter the pixel size of an image and a resolution to see how large it prints.',
    about:
      'A photo prints sharply only if it has enough pixels for the size you want. Dividing the pixel width and height by the print resolution in dots per inch gives the size on paper. At 300 dots per inch, the usual standard for photographs, a 3000 by 2000 pixel image prints at 10 by 6.67 inches. At a lower 150 dots per inch it can print twice as large but looks softer. The tool shows both sizes, plus centimetres.',
    steps: ['Enter the width and height in pixels.', 'Enter the dots per inch.', 'Read the print size in inches and centimetres.'],
    faq: [
      [
        'What resolution should I print at?',
        'Three hundred dots per inch gives sharp photographs viewed close up. Posters seen from a distance look fine at 150 or even 100 dots per inch.',
      ],
      [
        'Can I print a small image larger?',
        'You can, but it will look soft or blocky because each pixel is stretched. Enlarging by software adds no real detail.',
      ],
      [
        'Does the camera megapixel count matter?',
        'Yes. More pixels allow larger prints at the same sharpness, so a 24 megapixel image can print much larger than a 2 megapixel one.',
      ],
      [
        'How do I convert inches to centimetres?',
        'Multiply by 2.54. This tool does it for you, so the metric size shown is the paper size to ask for at a print shop.',
      ],
    ],
    fields: [
      f.num('w', 'Width (pixels)', 3000, { min: 1, step: 1 }),
      f.num('h', 'Height (pixels)', 2000, { min: 1, step: 1 }),
      f.num('d', 'Print resolution (dpi)', 300, { min: 1, max: 2400, step: 1 }),
    ],
    run: (v) => {
      const [w, h, d] = [num(v.w), num(v.h), num(v.d)];
      if (!(w >= 1) || !(h >= 1) || !(d >= 1 && d <= 2400)) return [msg('error', 'Enter pixel sizes of at least 1 and a resolution from 1 to 2400 dpi.')];
      return [
        stats(
          ['Print size (inches)', `${r4(w / d)} × ${r4(h / d)}`],
          ['Print size (cm)', `${r4((w / d) * 2.54)} × ${r4((h / d) * 2.54)}`],
          ['At 150 dpi (inches)', `${r4(w / 150)} × ${r4(h / 150)}`],
        ),
      ];
    },
    checks: [
      { includes: ['Print size (inches): 10 × 6.6667', 'Print size (cm): 25.4 × 16.9333', 'At 150 dpi (inches): 20 × 13.3333'] },
      { values: { d: '0' }, includes: ['1 to 2400'] },
    ],
    related: ['megapixel-calculator', 'resize-dimensions-calculator'],
  }),
];

export const GENERATORS_J = [
  GEN({
    slug: 'magic-8-ball',
    name: 'Magic 8 Ball',
    title: 'Magic 8 Ball: Ask a Yes or No Question and Get an Answer',
    desc: 'Type a yes or no question and shake the virtual ball for a random answer, from certain to doubtful. Just for fun, free and instant.',
    lead: 'Think of a yes or no question, type it in and see what the ball says.',
    about:
      'The fortune-telling ball is a toy that gives one of twenty answers when you ask a yes or no question: ten that lean yes, five that are unsure and five that lean no. This version picks one at random each time you press the button, using the secure random source in your browser, so every answer is equally likely. It is entertainment only, and it is no help in making real decisions about health, money or safety.',
    steps: ['Type a yes or no question.', 'Press the button.', 'Read the answer, and ask again if you like.'],
    faq: [
      [
        'Is the answer really random?',
        'Yes. Each of the twenty answers has the same chance, and your question has no effect on which one comes up, so asking again can give a different reply.',
      ],
      [
        'How many answers are there?',
        'Twenty: ten positive, five uncertain and five negative, which is the same balance as the classic toy, though the wording here is original.',
      ],
      ['Does the ball store my question?', 'No. The question stays in your browser and is shown back to you, and nothing is sent anywhere or saved.'],
      [
        'Should I use it to decide something?',
        'Only for light choices. For serious decisions, think it through or ask someone who knows, because a random answer cannot know anything about your situation.',
      ],
    ],
    fields: [f.text('q', 'Your question', 'Will it rain tomorrow?')],
    run: (v, ctx) => {
      const a = [
        'Yes, without a doubt.',
        'It looks very likely.',
        'All signs say yes.',
        'You can count on it.',
        'Most likely, yes.',
        'The outlook is good.',
        'Go ahead, the answer is yes.',
        'Things point to yes.',
        'It seems so.',
        'Yes, but take care.',
        'Unclear, ask again later.',
        'Hard to say right now.',
        'Not sure, think it over.',
        'The ball cannot tell yet.',
        'Concentrate and ask once more.',
        'Do not count on it.',
        'Probably not.',
        'The outlook is not good.',
        'My answer is no.',
        'Very doubtful.',
      ];
      if (!v.q.trim()) return [msg('error', 'Type a question first.')];
      return [
        stats(['Question', v.q.trim()], ['Answer', a[ctx.int(a.length)]]),
        msg('info', 'Sample at build time; press the button for a new answer in your browser.'),
      ];
    },
    checks: [
      { includes: ['Question: Will it rain tomorrow?', 'Sample at build time; press the button for a new answer'] },
      { values: { q: ' ' }, includes: ['Type a question first'] },
    ],
    related: ['yes-or-no', 'coin-flip'],
  }),
];
