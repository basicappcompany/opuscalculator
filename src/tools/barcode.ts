/**
 * Linear barcodes as a list of bar and space widths, and as an SVG picture. Pure and dependency-free.
 * Code 128 (set B, ASCII 32 to 126), EAN-13 and UPC-A (written as EAN-13 with a leading zero).
 */

/** Bar, space, bar, space, bar, space widths for each Code 128 value 0 to 105 (ISO/IEC 15417). Stop is 2331112. */
const C128 = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 ' +
  '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 ' +
  '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 ' +
  '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 ' +
  '114131 311141 411131 211412 211214 211232'
).split(' ');
const C128_STOP = '2331112';
const START_B = 104;

export interface Barcode {
  /** 1 for a bar module and 0 for a space module, left to right, without the quiet zone. */
  modules: string;
  /** The text printed under the bars. */
  label: string;
  /** Extra facts for the tool to show. */
  detail: Record<string, string>;
}

const widthsToModules = (widths: string): string => {
  let out = '';
  [...widths].forEach((w, i) => {
    out += (i % 2 === 0 ? '1' : '0').repeat(Number(w));
  });
  return out;
};

export function code128(text: string): Barcode {
  if (text === '') throw new Error('Enter some text to encode.');
  for (const ch of text) {
    const c = ch.codePointAt(0) as number;
    if (c < 32 || c > 126) throw new Error('Code 128 here covers plain keyboard characters (space to tilde). Remove accents, symbols and line breaks.');
  }
  const values = [...text].map((ch) => (ch.codePointAt(0) as number) - 32);
  let sum = START_B;
  values.forEach((v, i) => {
    sum += v * (i + 1);
  });
  const check = sum % 103;
  const seq = [START_B, ...values, check];
  const modules = seq.map((v) => widthsToModules(C128[v])).join('') + widthsToModules(C128_STOP);
  return { modules, label: text, detail: { 'Code set': 'B', 'Check value': String(check), Symbols: String(seq.length + 1), Modules: String(modules.length) } };
}

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R = L.map((p) => [...p].map((b) => (b === '1' ? '0' : '1')).join(''));
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/** The GS1 check digit for a string of digits that does not yet include it (weights 3 and 1 from the right). */
export function gs1CheckDigit(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) sum += Number(digits[digits.length - 1 - i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10;
}

function ean13(thirteen: string): Barcode {
  const d = [...thirteen].map(Number);
  const par = PARITY[d[0]];
  let modules = '101';
  for (let i = 0; i < 6; i++) modules += (par[i] === 'L' ? L : G)[d[i + 1]];
  modules += '01010';
  for (let i = 7; i < 13; i++) modules += R[d[i]];
  modules += '101';
  return { modules, label: thirteen, detail: { 'Check digit': String(d[12]), 'Left pattern': par, Modules: String(modules.length) } };
}

export function ean13FromDigits(input: string): Barcode {
  const s = input.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(s)) throw new Error('Use digits only.');
  if (s.length !== 12 && s.length !== 13) throw new Error('Enter 12 digits (the check digit is added) or 13 digits (the check digit is verified).');
  const check = gs1CheckDigit(s.slice(0, 12));
  if (s.length === 13 && Number(s[12]) !== check)
    throw new Error(`The last digit should be ${check} for these 12 digits, not ${s[12]}. Enter 12 digits to have it added.`);
  return ean13(s.slice(0, 12) + check);
}

export function upcaFromDigits(input: string): Barcode {
  const s = input.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(s)) throw new Error('Use digits only.');
  if (s.length !== 11 && s.length !== 12) throw new Error('Enter 11 digits (the check digit is added) or 12 digits (the check digit is verified).');
  const check = gs1CheckDigit(s.slice(0, 11));
  if (s.length === 12 && Number(s[11]) !== check)
    throw new Error(`The last digit should be ${check} for these 11 digits, not ${s[11]}. Enter 11 digits to have it added.`);
  const b = ean13(`0${s.slice(0, 11)}${check}`);
  return { ...b, label: s.slice(0, 11) + check };
}

const esc = (t: string): string => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The barcode as an SVG picture with a ten-module quiet zone either side. */
export function barcodeSvg(b: Barcode, height = 90): string {
  const quiet = 10;
  const unit = 2;
  const w = (b.modules.length + quiet * 2) * unit;
  const h = height + 26;
  let rects = '';
  for (let i = 0; i < b.modules.length;) {
    if (b.modules[i] !== '1') {
      i++;
      continue;
    }
    let j = i;
    while (b.modules[j] === '1') j++;
    rects += `<rect x="${(i + quiet) * unit}" y="0" width="${(j - i) * unit}" height="${height}"/>`;
    i = j;
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
    `<rect width="${w}" height="${h}" fill="#ffffff"/><g fill="#000000" shape-rendering="crispEdges">${rects}</g>` +
    `<text x="${w / 2}" y="${height + 19}" font-family="monospace" font-size="16" text-anchor="middle" fill="#000000">${esc(b.label)}</text></svg>`
  );
}
