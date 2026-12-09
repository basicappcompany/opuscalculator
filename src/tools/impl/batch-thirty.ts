import { barcodeSvg, code128, ean13FromDigits, upcaFromDigits, type Barcode } from '../barcode';
import { f, msg, stats, text } from '../engine';
import { byteCapacity, encodeQr, qrSvg, svgDataUri, type QrLevel } from '../qr';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const GEN = makeTool('generators');

const LEVELS: [string, string][] = [
  ['L', 'Low (recovers about 7% damage)'],
  ['M', 'Medium (about 15%)'],
  ['Q', 'Quartile (about 25%)'],
  ['H', 'High (about 30%)'],
];
const levelField = f.select('lvl', 'Error correction', 'M', LEVELS);

/** The picture, its download and the numbers about it; a message when the text is too long. */
function qrBlocks(content: string, level: string, alt: string, file: string): Block[] {
  const lvl = (['L', 'M', 'Q', 'H'].includes(level) ? level : 'M') as QrLevel;
  try {
    const code = encodeQr(content, lvl);
    const bytes = new TextEncoder().encode(content).length;
    return [
      { kind: 'image', src: svgDataUri(qrSvg(code)), alt, download: { name: file } },
      stats(
        ['QR version', String(code.version)],
        ['Size', `${code.size} by ${code.size} modules`],
        ['Data', `${bytes} of ${byteCapacity(code.version, lvl)} bytes this size holds`],
        ['Error correction', lvl],
      ),
    ];
  } catch (e) {
    return [msg('error', e instanceof Error ? e.message : 'That could not be encoded.')];
  }
}

const wifiEscape = (s: string): string => s.replace(/([\\;,:"])/g, '\\$1');
const cardEscape = (s: string): string =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/([,;])/g, '\\$1')
    .replace(/\r?\n/g, '\\n');

function barcodeBlocks(make: () => Barcode, alt: (b: Barcode) => string, file: string): Block[] {
  try {
    const b = make();
    return [
      { kind: 'image', src: svgDataUri(barcodeSvg(b)), alt: alt(b), download: { name: file } },
      stats(...Object.entries(b.detail).map(([k, v]) => [k, v] as [string, string])),
      text(b.modules, { label: 'Bar pattern (1 is a bar, 0 is a space)', rows: 3, mono: true }),
    ];
  } catch (e) {
    return [msg('error', e instanceof Error ? e.message : 'That could not be encoded.')];
  }
}

export const GENERATORS_L = [
  GEN({
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    title: 'QR Code Generator: Make a QR Code for a Link or Text, Free',
    desc: 'Turn a web address or any text into a QR code you can download as an SVG. Choose the error correction level. Made in your browser, nothing uploaded.',
    lead: 'Type a link or some text to get a QR code you can scan and download.',
    about:
      'A QR code stores text as a grid of dark and light squares that a phone camera can read. Type a web address, a phone number or a short note and the code appears at once, drawn as a sharp SVG picture that stays crisp at any size on a poster or a card. The error correction level decides how much of the code can be damaged or covered by a logo and still scan.',
    steps: [
      'Type or paste the link or text.',
      'Choose an error correction level, Medium suits most uses.',
      'Download the SVG, or copy the picture, and test it with a phone before printing.',
    ],
    faq: [
      [
        'How much text fits in a code?',
        'At Medium error correction up to about 400 characters of plain English text fit in the largest size this tool draws, and fewer if you choose Quartile or High. The numbers under the picture show how close you are.',
      ],
      [
        'Does the code expire or track scans?',
        'No. The code simply contains your text, so it works for as long as the text is meaningful. This tool never sees your text and cannot count scans.',
      ],
      [
        'Which error correction level should I pick?',
        'Medium is a good default. Choose Low for the smallest and simplest pattern on a clean screen. Choose Quartile or High if the code will be printed on rough material, scuffed, or have a logo placed over its middle.',
      ],
      [
        'Why does a longer link make a denser code?',
        'More characters need more modules, so the grid grows and each square gets smaller when printed at a fixed size. A short link such as a tidy address scans more easily from a distance.',
      ],
      [
        'What size should I print it?',
        'Leave the white border around the code, which is part of the standard, and print it at least two centimetres wide for close scanning. Scan a printed copy with a phone before ordering a large batch.',
      ],
    ],
    fields: [f.area('t', 'Link or text', 'https://opuscalculator.com/', { rows: 3 }), levelField],
    run: (v) =>
      v.t === '' ? [msg('error', 'Type a link or some text to turn into a code.')] : qrBlocks(v.t, v.lvl, `QR code for: ${v.t.slice(0, 80)}`, 'qr-code.svg'),
    checks: [
      { includes: ['QR version: 3', 'Size: 29 by 29 modules', 'Error correction: M'] },
      { values: { t: 'HELLO', lvl: 'L' }, includes: ['QR version: 1', 'Size: 21 by 21 modules', 'Data: 5 of 17 bytes'] },
      { values: { t: '' }, includes: ['Type a link or some text'] },
      { values: { t: 'x'.repeat(500) }, includes: ['Too long'] },
    ],
    related: ['wifi-qr-code-generator', 'vcard-qr-code-generator', 'url-encoder'],
  }),
  GEN({
    slug: 'wifi-qr-code-generator',
    name: 'Wi-Fi QR Code Generator',
    title: 'Wi-Fi QR Code Generator: Let Guests Join With One Scan',
    desc: 'Make a QR code that joins a Wi-Fi network when scanned: enter the name, password and security type. Made in your browser, nothing is sent.',
    lead: 'Enter your network name and password to make a join-the-Wi-Fi QR code.',
    about:
      'Guests no longer need to read out a long password: a Wi-Fi QR code holds the network name, the password and the security type, and most phone cameras offer to join the network when they scan it. Fill in the three details and the code is drawn straight away. Everything stays on your device, which matters because the picture contains your password.',
    steps: [
      'Enter the network name exactly as it appears, including capital letters.',
      'Choose the security type and enter the password.',
      'Download the code and print it, remembering that anyone who can scan it can join.',
    ],
    faq: [
      [
        'Which security type should I choose?',
        'Choose WPA or WPA2 for almost every home and office network, which is the default. Choose None only for an open network, and WEP only for a very old router that offers nothing better.',
      ],
      [
        'Is my password sent anywhere?',
        'No. The picture is drawn in your browser and your details are not uploaded or stored. The code itself does contain the password in readable form, so treat the printed copy like the password.',
      ],
      [
        'What if my network name is hidden?',
        'Tick the hidden network box. The code then tells the phone to look for the network by name even though the router does not announce it.',
      ],
      [
        'Why does it fail to connect on one phone?',
        'Check the name and password for a wrong capital letter, a stray space or a look-alike character. Special characters such as a semicolon are written into the code safely, so they are not the cause.',
      ],
    ],
    fields: [
      f.text('ssid', 'Network name (SSID)', 'Guest WiFi'),
      f.select('sec', 'Security', 'WPA', [
        ['WPA', 'WPA or WPA2'],
        ['WEP', 'WEP'],
        ['nopass', 'None (open network)'],
      ]),
      f.text('pw', 'Password', 'example-password'),
      f.check('hid', 'Hidden network', false),
      levelField,
    ],
    run: (v) => {
      if (v.ssid === '') return [msg('error', 'Enter the network name.')];
      if (v.sec !== 'nopass' && v.pw === '') return [msg('error', 'Enter the password, or choose None for an open network.')];
      const content = `WIFI:T:${v.sec};S:${wifiEscape(v.ssid)};${v.sec === 'nopass' ? '' : `P:${wifiEscape(v.pw)};`}${v.hid === 'true' ? 'H:true;' : ''};`;
      return qrBlocks(content, v.lvl, `Wi-Fi QR code for the network ${v.ssid}`, 'wifi-qr-code.svg');
    },
    checks: [
      { includes: ['QR version: 4', 'Size: 33 by 33 modules', 'Error correction: M'] },
      { values: { sec: 'nopass', pw: '' }, includes: ['QR version: 3'] },
      { values: { ssid: '' }, includes: ['Enter the network name'] },
      { values: { pw: '' }, includes: ['Enter the password'] },
    ],
    related: ['qr-code-generator', 'password-generator', 'passphrase-generator'],
  }),
  GEN({
    slug: 'vcard-qr-code-generator',
    name: 'Contact Card (vCard) QR Code Generator',
    title: 'Contact Card QR Code: Share Your Details With One Scan',
    desc: 'Make a QR code that saves your name, phone, email, company and website to a phone contact when scanned. Made in your browser, nothing is sent.',
    lead: 'Fill in your details to make a QR code that adds you to someone’s contacts.',
    about:
      'A contact card QR code carries the same data as a digital business card, in the vCard format that phones and address books understand. When someone scans it, their phone offers to save you as a new contact with your name, number, email, company and website filled in. Enter whichever details you want to share, leave the rest blank, and print the code on a card, a badge or a slide.',
    steps: [
      'Enter your first and last name, which are required.',
      'Add any phone, email, company, job title and website you want to share.',
      'Download the code and scan it with a phone to check the contact it creates.',
    ],
    faq: [
      [
        'Which details are required?',
        'Only a first or a last name. Every other field that you leave blank is simply left out of the card, which also keeps the code smaller and easier to scan.',
      ],
      [
        'Which format does the code use?',
        'It uses vCard 3.0, which iPhone and Android contact apps both open. Commas, semicolons and line breaks in your details are written in the safe form the format requires.',
      ],
      [
        'Can I update the card later?',
        'No. The details are written into the picture itself, so a change means making and sharing a new code. For details that change often, a code that points to a web page you control is a better fit.',
      ],
      [
        'Is my information kept?',
        'No. The code is drawn in your browser and nothing you type is uploaded. Remember that anyone who scans a printed code reads everything in it.',
      ],
    ],
    fields: [
      f.text('fn', 'First name', 'Ada'),
      f.text('ln', 'Last name', 'Lovelace'),
      f.text('org', 'Company', 'Analytical Engines Ltd'),
      f.text('title', 'Job title', ''),
      f.text('tel', 'Phone', '+44 20 7946 0000'),
      f.text('mail', 'Email', 'ada@example.com'),
      f.text('url', 'Website', 'https://example.com'),
      levelField,
    ],
    run: (v) => {
      if (v.fn.trim() === '' && v.ln.trim() === '') return [msg('error', 'Enter at least a first or a last name.')];
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${cardEscape(v.ln)};${cardEscape(v.fn)};;;`, `FN:${cardEscape(`${v.fn} ${v.ln}`.trim())}`];
      if (v.org) lines.push(`ORG:${cardEscape(v.org)}`);
      if (v.title) lines.push(`TITLE:${cardEscape(v.title)}`);
      if (v.tel) lines.push(`TEL:${cardEscape(v.tel)}`);
      if (v.mail) lines.push(`EMAIL:${cardEscape(v.mail)}`);
      if (v.url) lines.push(`URL:${v.url.replace(/\r?\n/g, '')}`);
      lines.push('END:VCARD');
      return qrBlocks(lines.join('\r\n'), v.lvl, `Contact card QR code for ${`${v.fn} ${v.ln}`.trim()}`, 'contact-qr-code.svg');
    },
    checks: [
      { includes: ['QR version: 9', 'Data: 169 of 180 bytes'] },
      { values: { org: '', tel: '', mail: '', url: '' }, includes: ['QR version: 5'] },
      { values: { fn: '', ln: '' }, includes: ['at least a first or a last name'] },
    ],
    related: ['qr-code-generator', 'wifi-qr-code-generator', 'email-signature-generator'],
  }),
  GEN({
    slug: 'code-128-barcode-generator',
    name: 'Code 128 Barcode Generator',
    title: 'Code 128 Barcode Generator: Text to Barcode in SVG',
    desc: 'Make a Code 128 barcode from any text using letters, digits and punctuation, with the check value shown. Download it as an SVG. Made in your browser.',
    lead: 'Type some text to get a Code 128 barcode you can download.',
    about:
      'Code 128 is the barcode used on shipping labels, parcels and inventory tags because it can hold letters, digits and punctuation in a short, dense row of bars. Type your text and the barcode is drawn at once as a sharp SVG picture. The tool also shows the check value that the standard adds so a scanner can tell it has read the bars correctly.',
    steps: [
      'Type the text or number to encode.',
      'Check the barcode and the check value shown below it.',
      'Download the SVG and test it with a scanner or a phone app before printing labels.',
    ],
    faq: [
      [
        'Which characters can it encode?',
        'The ninety-five printable keyboard characters, from the space to the tilde, which covers upper and lower case letters, digits and punctuation. Accents and line breaks cannot be written in the set this tool uses.',
      ],
      [
        'What is the check value?',
        'A number worked out from every character and its position, divided by 103. It is added as an extra symbol so a scanner can reject a misread bar instead of returning a wrong code.',
      ],
      [
        'Is a digits-only code as short as it could be?',
        'No. Code 128 has a third set that packs two digits into each symbol, which makes long numbers about half as wide. This tool writes every character on its own, so a number is longer but reads the same on any scanner.',
      ],
      [
        'How big should I print it?',
        'Keep the blank space on both sides, and print so the thinnest bar is at least a third of a millimetre wide. Scanning a printed sample is the only reliable test.',
      ],
    ],
    fields: [f.text('t', 'Text to encode', 'OPUS-2026-0042')],
    run: (v) =>
      barcodeBlocks(
        () => code128(v.t),
        (b) => `Code 128 barcode for ${b.label}`,
        'code-128-barcode.svg',
      ),
    checks: [
      { includes: ['Code set: B', 'Check value: 84', 'Symbols: 17', 'Modules: 189'] },
      { values: { t: 'A' }, includes: ['Check value: 34', 'Symbols: 4'] },
      { values: { t: '' }, includes: ['Enter some text'] },
      { values: { t: 'é' }, includes: ['plain keyboard characters'] },
    ],
    related: ['ean-13-barcode-generator', 'barcode-check-digit-calculator', 'qr-code-generator'],
  }),
  GEN({
    slug: 'ean-13-barcode-generator',
    name: 'EAN-13 Barcode Generator',
    title: 'EAN-13 Barcode Generator: Digits to Barcode With Check Digit',
    desc: 'Make an EAN-13 product barcode from 12 digits, with the check digit added, or from 13 digits, checked. Download it as an SVG. Made in your browser.',
    lead: 'Enter 12 or 13 digits to get an EAN-13 barcode with its check digit.',
    about:
      'EAN-13 is the barcode on most products sold outside North America: thirteen digits, the last of which is a check digit that guards against a mistyped number. Enter the first twelve digits and the tool adds the check digit and draws the bars. Enter all thirteen and it verifies the last digit and tells you what it should be if it is wrong.',
    steps: [
      'Enter the 12 digits, or all 13 if you already have the check digit.',
      'Read the check digit and the barcode that appears.',
      'Download the SVG for your label, and remember that real product numbers must be licensed from GS1.',
    ],
    faq: [
      [
        'How is the check digit worked out?',
        'Starting from the right of the twelve digits, multiply the digits alternately by three and by one, add them up, and the check digit is whatever brings the total to the next multiple of ten.',
      ],
      [
        'Can I invent my own number?',
        'You can draw a barcode for any digits, which is fine for testing or internal use. A number sold in shops must be issued by GS1 through your company prefix, or two products could share a code.',
      ],
      [
        'What is the difference from UPC-A?',
        'UPC-A has twelve digits and is the North American form. It is the same as an EAN-13 with a zero in front, so the bars of the two are identical for the matching numbers.',
      ],
      [
        'Why does the first digit not appear in the bars?',
        'It is encoded indirectly, by which of two patterns is used for each of the next six digits. The tool shows the left pattern it chose, so you can see this working.',
      ],
    ],
    fields: [f.text('d', 'Digits (12 or 13)', '590123412345')],
    run: (v) =>
      barcodeBlocks(
        () => ean13FromDigits(v.d),
        (b) => `EAN-13 barcode for ${b.label}`,
        'ean-13-barcode.svg',
      ),
    checks: [
      { includes: ['Check digit: 7', 'Left pattern: LGGLLG', 'Modules: 95'] },
      { values: { d: '4006381333931' }, includes: ['Check digit: 1'] },
      { values: { d: '4006381333932' }, includes: ['should be 1'] },
      { values: { d: '12345' }, includes: ['12 digits'] },
      { values: { d: '12ab' }, includes: ['digits only'] },
    ],
    related: ['upc-a-barcode-generator', 'barcode-check-digit-calculator', 'code-128-barcode-generator'],
  }),
  GEN({
    slug: 'upc-a-barcode-generator',
    name: 'UPC-A Barcode Generator',
    title: 'UPC-A Barcode Generator: 11 Digits to a Retail Barcode',
    desc: 'Make a UPC-A barcode from 11 digits, with the check digit added, or from 12 digits, checked. Download it as an SVG. Made in your browser.',
    lead: 'Enter 11 or 12 digits to get a UPC-A barcode with its check digit.',
    about:
      'UPC-A is the twelve-digit barcode printed on products in the United States and Canada. Enter the first eleven digits and the tool works out the final check digit and draws the bars. Enter all twelve and it confirms the last digit or tells you which one it should be. The picture is a plain SVG that you can download and place on a label.',
    steps: [
      'Enter the 11 digits, or all 12 if the check digit is already on your number.',
      'Read the check digit shown and the barcode below it.',
      'Download the SVG and test a printed copy with a scanner.',
    ],
    faq: [
      [
        'What do the twelve digits mean?',
        'The first digit is a number system, the next ten identify the maker and the product, and the last is the check digit. The first ten digits are issued to a company by GS1.',
      ],
      [
        'How is the UPC-A check digit calculated?',
        'Add the digits in the odd positions and multiply by three, add the digits in the even positions, and the check digit is the amount needed to reach the next multiple of ten.',
      ],
      [
        'Will an EAN-13 scanner read it?',
        'Yes. A UPC-A code is read by any modern retail scanner as the matching thirteen-digit number with a zero in front, which is why shops need only one kind of reader.',
      ],
      [
        'Can I use it for something that is not for sale?',
        'Yes, for stock tags, tickets or tests you can use any digits, but a number to be sold at retail must come from the official issuer so it is unique.',
      ],
    ],
    fields: [f.text('d', 'Digits (11 or 12)', '03600029145')],
    run: (v) =>
      barcodeBlocks(
        () => upcaFromDigits(v.d),
        (b) => `UPC-A barcode for ${b.label}`,
        'upc-a-barcode.svg',
      ),
    checks: [
      { includes: ['Check digit: 2', 'Modules: 95'] },
      { values: { d: '036000291452' }, includes: ['Check digit: 2'] },
      { values: { d: '036000291453' }, includes: ['should be 2'] },
      { values: { d: '123' }, includes: ['11 digits'] },
    ],
    related: ['ean-13-barcode-generator', 'barcode-check-digit-calculator', 'code-128-barcode-generator'],
  }),
];
