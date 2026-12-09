import { DATA_AA } from './batch-twentynine';
import { DATA_Z } from './batch-twentyseven';
import { DATA_Y } from './batch-twentysix';
import { DATA_X } from './batch-twentyfive';
import { DATA_W } from './batch-twentyfour';
import { DATA_V } from './batch-twentythree';
import { DATA_U } from './batch-twentytwo';
import { DATA_T } from './batch-twentyone';
import { DATA_S } from './batch-twenty';
import { DATA_R } from './batch-nineteen';
import { DATA_Q } from './batch-eighteen';
import { DATA_P } from './batch-seventeen';
import { DATA_O } from './batch-sixteen';
import { DATA_N } from './batch-fifteen';
import { DATA_M } from './batch-fourteen';
import { DATA_L } from './batch-thirteen';
import { DATA_K } from './batch-twelve';
import { DATA_J } from './batch-eleven';
import { DATA_I } from './batch-ten';
import { DATA_H } from './batch-nine';
import { DATA_G } from './batch-eight';
import { DATA_F } from './batch-seven';
import { DATA_E } from './batch-six';
import { DATA_D } from './batch-five';
import { DATA_C } from './batch-three';
import { DATA_B } from './batch-two';
import { D } from '../../lib/decimal';
import { f, isOn, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('data');
const code = (value: string, label = 'Result', rows = 8): Block => text(value, { label, mono: true, rows });

/** Parses delimited text with quoted fields. Returns rows of cells. */
export function parseDelimited(src: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const s = src.replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === delim) {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}
const DELIMS: readonly (readonly [string, string])[] = [
  [',', 'Comma'],
  [';', 'Semicolon'],
  ['\t', 'Tab'],
  ['|', 'Pipe'],
];
const csvCell = (c: string, d: string): string => (c.includes('"') || c.includes(d) || /[\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
const toDelimited = (rows: string[][], d: string): string => rows.map((r) => r.map((c) => csvCell(c, d)).join(d)).join('\n');

const yamlScalar = (x: unknown): string => {
  if (x === null) return 'null';
  if (typeof x === 'number' || typeof x === 'boolean') return String(x);
  const s = String(x);
  const risky =
    s === '' ||
    /^[\s\-?:,[\]{}#&*!|>'"%@`]/.test(s) ||
    /:\s|\s#|\s$/.test(s) ||
    /^(true|false|null|yes|no|on|off|~)$/i.test(s) ||
    /^[-+]?(\d|\.\d)/.test(s) ||
    s.includes('\n');
  return risky ? JSON.stringify(s) : s;
};
function toYaml(x: unknown, indent = 0): string {
  const pad = ' '.repeat(indent);
  if (Array.isArray(x)) {
    if (!x.length) return `${pad}[]`;
    return x
      .map((item) => {
        if (item && typeof item === 'object' && (Array.isArray(item) ? item.length : Object.keys(item).length)) {
          const inner = toYaml(item, indent + 2);
          return `${pad}- ${inner.slice(indent + 2)}`;
        }
        return `${pad}- ${item && typeof item === 'object' ? (Array.isArray(item) ? '[]' : '{}') : yamlScalar(item)}`;
      })
      .join('\n');
  }
  if (x && typeof x === 'object') {
    const e = Object.entries(x);
    if (!e.length) return `${pad}{}`;
    return e
      .map(([k, val]) => {
        const key = /^[A-Za-z_][\w-]*$/.test(k) ? k : JSON.stringify(k);
        if (val && typeof val === 'object' && (Array.isArray(val) ? val.length : Object.keys(val).length)) return `${pad}${key}:\n${toYaml(val, indent + 2)}`;
        return `${pad}${key}: ${val && typeof val === 'object' ? (Array.isArray(val) ? '[]' : '{}') : yamlScalar(val)}`;
      })
      .join('\n');
  }
  return `${pad}${yamlScalar(x)}`;
}

const flatten = (x: unknown, path = ''): [string, string][] => {
  if (x && typeof x === 'object') {
    const entries = Array.isArray(x) ? x.map((v, i) => [`[${i}]`, v] as const) : Object.entries(x).map(([k, v]) => [path ? `.${k}` : k, v] as const);
    return entries.flatMap(([k, v]) => flatten(v, path + k));
  }
  return [[path || '(root)', JSON.stringify(x)]];
};

export const DATA: ReturnType<typeof T>[] = [
  T({
    slug: 'csv-to-json',
    name: 'CSV to JSON Converter',
    title: 'CSV to JSON Converter: Turn a Table Into JSON Objects',
    desc: 'Convert CSV text to JSON, using the first row as keys, with quoted fields and any delimiter. Runs in your browser; nothing is uploaded.',
    lead: 'Paste CSV and get a JSON array of objects, one per row, keyed by the header row.',
    about:
      'The first row becomes the keys and each later row becomes an object. Quoted fields with commas, doubled quotes and line breaks inside them are read correctly, and you can choose a semicolon, tab or pipe as the delimiter. Numbers can be converted from text, so 30 becomes a number and not the string "30".',
    steps: ['Paste your CSV.', 'Choose the delimiter and whether to convert numbers.', 'Copy the JSON.'],
    faq: [
      [
        'What if my file has no header row?',
        'Untick the header option and each row becomes an array of values instead of an object, so nothing is lost or renamed.',
      ],
      [
        'How are quoted fields handled?',
        'A field in double quotes may contain the delimiter, line breaks and doubled quotes, which stand for a single quote mark, as the CSV standard says.',
      ],
      [
        'Why convert numbers?',
        'CSV holds only text. Turning on conversion writes values such as 30 or 4.5 as JSON numbers; leave it off to keep every value as a string, for IDs with leading zeros.',
      ],
      ['Is my data uploaded?', 'No. The conversion runs in your browser, so spreadsheets with customer data stay on your device.'],
    ],
    fields: [
      f.area('csv', 'CSV', 'name,age,city\nAna,30,"Lisbon, PT"\nBen,25,Porto', { rows: 7, mono: true }),
      f.select('delim', 'Delimiter', ',', DELIMS),
      f.check('header', 'First row is the header', true),
      f.check('numbers', 'Convert numbers', true),
    ],
    run: (v) => {
      const rows = parseDelimited(v.csv, v.delim);
      if (!rows.length) return [msg('info', 'Paste some CSV to convert.')];
      const conv = (c: string): string | number => (isOn(v.numbers) && /^-?(0|[1-9]\d*)(\.\d+)?$/.test(c) ? Number(c) : c);
      const out = isOn(v.header) ? rows.slice(1).map((r) => Object.fromEntries(rows[0].map((h, i) => [h, conv(r[i] ?? '')]))) : rows.map((r) => r.map(conv));
      return [
        code(JSON.stringify(out, null, 2), 'JSON', 12),
        stats(['Rows', `${isOn(v.header) ? rows.length - 1 : rows.length}`], ['Columns', `${rows[0].length}`]),
      ];
    },
    checks: [
      { includes: ['"name": "Ana"', '"age": 30', '"city": "Lisbon, PT"', 'Rows: 2', 'Columns: 3'] },
      { values: { header: 'false', csv: 'a,b\n1,2' }, includes: ['"a",', '1,'] },
    ],
    wave: 1,
    keywords: ['csv to json'],
    related: ['json-to-csv', 'csv-viewer', 'delimiter-converter'],
  }),
  T({
    slug: 'json-to-csv',
    name: 'JSON to CSV Converter',
    title: 'JSON to CSV Converter: Flatten JSON Into a Spreadsheet',
    desc: 'Convert a JSON array of objects to CSV with a header row, proper quoting and your choice of delimiter. Runs in your browser, nothing uploaded.',
    lead: 'Paste a JSON array of objects and get CSV you can open in a spreadsheet.',
    about:
      'Each object becomes a row and the keys across all objects become the columns, so objects that miss a key leave an empty cell. Values with commas, quotes or line breaks are quoted correctly. Nested objects and arrays are written as JSON text in their cell, since a flat table has no other place for them.',
    steps: ['Paste a JSON array of objects.', 'Choose the delimiter.', 'Copy the CSV or save it as a .csv file.'],
    faq: [
      [
        'What shape of JSON works?',
        'An array of objects, such as [{"a":1},{"a":2}]. A single object is treated as a one-row table, and anything else is reported as an error.',
      ],
      [
        'What happens to nested data?',
        'A nested object or array is written as JSON text in its cell. Flatten it first if each inner value needs its own column.',
      ],
      ['Which columns appear?', 'Every key found in any object, in the order first seen. An object without a key leaves that cell empty.'],
      [
        'Will Excel open it correctly?',
        'Yes for a comma file in most English settings. Some regions expect a semicolon, which you can choose, and the tool quotes anything that could break a cell.',
      ],
    ],
    fields: [
      f.area('json', 'JSON', '[{"name":"Ana","age":30,"city":"Lisbon, PT"},{"name":"Ben","age":25}]', { rows: 6, mono: true }),
      f.select('delim', 'Delimiter', ',', DELIMS),
    ],
    run: (v) => {
      let data: unknown;
      try {
        data = JSON.parse(v.json);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const arr = Array.isArray(data) ? data : [data];
      if (!arr.length || arr.some((x) => !x || typeof x !== 'object' || Array.isArray(x)))
        return [msg('error', 'Use a JSON array of objects, for example [{"a":1}].')];
      const keys: string[] = [];
      for (const o of arr as Record<string, unknown>[]) for (const k of Object.keys(o)) if (!keys.includes(k)) keys.push(k);
      const cell = (x: unknown): string => (x === undefined || x === null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x));
      const out = toDelimited([keys, ...(arr as Record<string, unknown>[]).map((o) => keys.map((k) => cell(o[k])))], v.delim);
      return [
        { ...(code(out, 'CSV', 8) as Extract<Block, { kind: 'text' }>), download: { name: 'data.csv', type: 'text/csv' } },
        stats(['Rows', `${arr.length}`], ['Columns', `${keys.length}`]),
      ];
    },
    checks: [{ includes: ['name,age,city\nAna,30,"Lisbon, PT"\nBen,25,', 'Rows: 2', 'Columns: 3'] }, { values: { json: '5' }, includes: ['array of objects'] }],
    wave: 1,
    related: ['csv-to-json', 'json-formatter', 'json-to-yaml'],
  }),
  T({
    slug: 'json-to-yaml',
    name: 'JSON to YAML Converter',
    title: 'JSON to YAML Converter: Readable Config From JSON',
    desc: 'Convert JSON to clean, indented YAML with correct quoting of tricky strings. Runs in your browser; your data is never uploaded.',
    lead: 'Paste JSON and get tidy YAML, ready for a config file.',
    about:
      'Objects become indented key and value lines, arrays become dashed lists and strings are quoted only when YAML would otherwise misread them, such as the text true, a number written as a string, or a value with a colon. It is handy for turning an API sample into a Kubernetes, Compose or CI configuration.',
    steps: ['Paste your JSON.', 'Read the YAML.', 'Copy it into your config.'],
    faq: [
      [
        'Why are some strings in quotes?',
        'Because bare YAML would change their meaning. The text "true" or "123" would become a boolean or number, and a colon followed by a space would split the line.',
      ],
      [
        'Is the conversion lossless?',
        'Yes for standard JSON data: objects, arrays, strings, numbers, booleans and null all map across. Reading the YAML back gives the same data.',
      ],
      ['How are empty objects and arrays written?', 'As {} and [] on the same line as the key, which is valid YAML and keeps the structure visible.'],
      ['Does it keep comments?', 'JSON has none, so there is nothing to keep. Add YAML comments by hand after converting.'],
    ],
    fields: [
      f.area('json', 'JSON', '{"name":"Ana","active":true,"tags":["a","b"],"address":{"city":"Lisbon","zip":"1000"},"note":"a: b"}', { rows: 7, mono: true }),
    ],
    run: (v) => {
      try {
        return [code(toYaml(JSON.parse(v.json)), 'YAML', 12)];
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
    },
    checks: [
      { includes: ['name: Ana\nactive: true\ntags:\n  - a\n  - b\naddress:\n  city: Lisbon\n  zip: "1000"\nnote: "a: b"'] },
      { values: { json: '{a:' }, includes: ['Not valid JSON'] },
    ],
    related: ['json-formatter', 'json-to-csv'],
  }),
  T({
    slug: 'delimiter-converter',
    name: 'CSV Delimiter Converter',
    title: 'CSV Delimiter Converter: Comma, Semicolon, Tab or Pipe',
    desc: 'Change the delimiter of CSV data between comma, semicolon, tab and pipe while keeping quoted fields intact. Runs in your browser, nothing uploaded.',
    lead: 'Switch a table between comma, semicolon, tab and pipe separators without breaking quoted fields.',
    about:
      'Some regions and programs expect a semicolon instead of a comma, and spreadsheets paste as tab-separated text. Choose the delimiter you have and the one you want. The data is parsed properly first, so a comma inside a quoted cell stays inside it and quotes are added only where the new delimiter needs them.',
    steps: ['Paste your data.', 'Choose the current and the new delimiter.', 'Copy the converted text.'],
    faq: [
      [
        'Why do I need a semicolon?',
        'In countries that write a comma as the decimal mark, spreadsheet programs use a semicolon between cells, so a comma file opens as one column.',
      ],
      [
        'How do I turn a spreadsheet into CSV?',
        'Copy the cells and paste them here as tab-separated, then convert to comma. Cells that hold commas will be quoted for you.',
      ],
      [
        'Are quoted fields kept?',
        'Yes. Fields are read with the old delimiter and rewritten with the new one, adding quotes only when a cell contains the new delimiter, a quote or a line break.',
      ],
      ['Does it change the data?', 'No. Only the separators and the quoting change; every cell keeps its exact text.'],
    ],
    fields: [
      f.area('data', 'Data', 'name,note\nAna,"likes cats, dogs"\nBen,plain', { rows: 6, mono: true }),
      f.select('from', 'From', ',', DELIMS),
      f.select('to', 'To', ';', DELIMS),
    ],
    run: (v) => {
      const rows = parseDelimited(v.data, v.from);
      return [code(toDelimited(rows, v.to), 'Converted', 8), stats(['Rows', `${rows.length}`])];
    },
    checks: [{ includes: ['name;note\nAna;likes cats, dogs\nBen;plain', 'Rows: 3'] }, { values: { to: '\t' }, includes: ['Ana\tlikes cats, dogs'] }],
    related: ['csv-to-json', 'csv-viewer', 'markdown-table-generator'],
  }),
  T({
    slug: 'csv-viewer',
    name: 'CSV Viewer',
    title: 'CSV Viewer: See CSV Data as a Table With Row Counts',
    desc: 'Paste CSV or tab-separated data and view it as a table, with row and column counts, a numeric column summary and empty cell check.',
    lead: 'Paste CSV and see it as a readable table, with counts and a quick summary of numeric columns.',
    about:
      'The data is parsed with proper handling of quotes and shown as a table so you can check it before importing it anywhere. Below it, each column that holds numbers gets a count, sum, minimum and maximum worked out with exact decimals. Rows with the wrong number of cells are counted so you can find broken lines.',
    steps: ['Paste your CSV.', 'Choose the delimiter.', 'Read the table and the column summary.'],
    faq: [
      [
        'How does it find numeric columns?',
        'A column counts as numeric when every non-empty cell reads as a number. Thousands separators are not removed, so 1,200 is treated as text.',
      ],
      [
        'What does a ragged row mean?',
        'A row with more or fewer cells than the header. It usually points to an unquoted comma inside a value or a missing field.',
      ],
      ['Is there a size limit?', 'Nothing is uploaded, so the limit is your browser. The table shows the first 200 rows; the counts and sums cover every row.'],
      ['Can it edit the data?', 'No, it is a viewer. Use the delimiter converter or the JSON converters to change the format.'],
    ],
    fields: [f.area('csv', 'CSV', 'item,qty,price\nPen,10,1.50\nBook,2,12.99\nBag,1,', { rows: 7, mono: true }), f.select('delim', 'Delimiter', ',', DELIMS)],
    run: (v) => {
      const rows = parseDelimited(v.csv, v.delim);
      if (!rows.length) return [msg('info', 'Paste some CSV to view.')];
      const [head, ...body] = rows;
      const ragged = body.filter((r) => r.length !== head.length).length;
      const summary: string[][] = [];
      head.forEach((h, c) => {
        const cells = body.map((r) => (r[c] ?? '').trim()).filter((x) => x !== '');
        if (cells.length && cells.every((x) => /^-?\d+(\.\d+)?$/.test(x))) {
          const nums = cells.map((x) => new D(x));
          summary.push([h, String(nums.length), nums.reduce((a, b) => a.plus(b), new D(0)).toString(), D.min(...nums).toString(), D.max(...nums).toString()]);
        }
      });
      return [
        stats(
          ['Data rows', `${body.length}`],
          ['Columns', `${head.length}`],
          ['Empty cells', `${body.reduce((n, r) => n + head.filter((_h, i) => (r[i] ?? '') === '').length, 0)}`],
          ['Ragged rows', `${ragged}`],
        ),
        { kind: 'table', head, rows: body.slice(0, 200).map((r) => head.map((_h, i) => r[i] ?? '')) },
        ...(summary.length ? [{ kind: 'table', head: ['Numeric column', 'Count', 'Sum', 'Smallest', 'Largest'], rows: summary } as Block] : []),
      ];
    },
    checks: [
      { includes: ['Data rows: 3', 'Columns: 3', 'Empty cells: 1', 'Ragged rows: 0', 'item\tqty\tprice', 'qty\t3\t13\t1\t10', 'price\t2\t14.49\t1.5\t12.99'] },
    ],
    related: ['csv-to-json', 'delimiter-converter'],
  }),
  T({
    slug: 'markdown-table-generator',
    name: 'Markdown Table Generator',
    title: 'Markdown Table Generator: Turn CSV Into a Markdown Table',
    desc: 'Convert CSV or tab-separated data into a Markdown table with aligned columns and optional alignment markers. Runs in your browser.',
    lead: 'Paste CSV or spreadsheet cells and get a Markdown table for a README, wiki or forum post.',
    about:
      'The first row becomes the table header and the rest become rows. Pipes inside cells are escaped so they do not break the table, and columns can be padded to line up in plain text. Choose left, centre or right alignment for all columns, which is written into the separator row the way Markdown expects.',
    steps: ['Paste your CSV or copied cells.', 'Choose alignment and padding.', 'Copy the Markdown table.'],
    faq: [
      ['Can I paste straight from a spreadsheet?', 'Yes. Copied cells are tab-separated, so choose the tab delimiter and the table is built from them.'],
      ['What about a pipe inside a cell?', 'It is escaped with a backslash so it shows as a character and does not start a new column.'],
      [
        'How does alignment work?',
        'A colon in the separator row sets it: left, centred or right. Viewers that support the extended table syntax, such as GitHub, apply it.',
      ],
      ['Why pad the columns?', 'Padding makes the source readable in a plain editor. Renderers ignore it, so the table looks the same either way.'],
    ],
    fields: [
      f.area('csv', 'Data', 'name,age,city\nAna,30,Lisbon\nBen,25,Porto', { rows: 6, mono: true }),
      f.select('delim', 'Delimiter', ',', DELIMS),
      f.select('align', 'Alignment', 'left', [
        ['left', 'Left'],
        ['center', 'Centre'],
        ['right', 'Right'],
      ]),
      f.check('pad', 'Pad columns to line up', true),
    ],
    run: (v) => {
      const rows = parseDelimited(v.csv, v.delim).map((r) => r.map((c) => c.replace(/\|/g, '\\|').replace(/\n/g, ' ')));
      if (!rows.length) return [msg('info', 'Paste some data first.')];
      const cols = Math.max(...rows.map((r) => r.length));
      const grid = rows.map((r) => Array.from({ length: cols }, (_x, i) => r[i] ?? ''));
      const w = Array.from({ length: cols }, (_x, i) => (isOn(v.pad) ? Math.max(3, ...grid.map((r) => r[i].length)) : 3));
      const fit = (s: string, i: number): string =>
        isOn(v.pad)
          ? v.align === 'right'
            ? s.padStart(w[i])
            : v.align === 'center'
              ? s.padStart(Math.floor((w[i] + s.length) / 2)).padEnd(w[i])
              : s.padEnd(w[i])
          : s;
      const line = (r: string[]): string => `| ${r.map(fit).join(' | ')} |`;
      const sep = `| ${w.map((n) => (v.align === 'center' ? `:${'-'.repeat(n - 2)}:` : v.align === 'right' ? `${'-'.repeat(n - 1)}:` : '-'.repeat(n))).join(' | ')} |`;
      return [code([line(grid[0]), sep, ...grid.slice(1).map(line)].join('\n'), 'Markdown', 8)];
    },
    checks: [
      { includes: ['| name | age | city   |\n| ---- | --- | ------ |\n| Ana  | 30  | Lisbon |\n| Ben  | 25  | Porto  |'] },
      { values: { pad: 'false', csv: 'a,b\n1,2' }, includes: ['| a | b |\n| --- | --- |\n| 1 | 2 |'] },
    ],
    related: ['csv-to-json', 'delimiter-converter'],
  }),
  T({
    slug: 'xml-formatter',
    name: 'XML Formatter',
    title: 'XML Formatter: Indent and Pretty Print XML',
    desc: 'Format XML with clean indentation or minify it to one line. Runs in your browser; your documents are never uploaded.',
    lead: 'Paste XML to see it neatly indented, or squeeze it onto one line.',
    about:
      'Tags are placed on their own lines and indented by depth, while an element that holds only short text stays on one line so it remains easy to scan. Comments, declarations and self-closing tags are kept as they are. It is a layout tool and does not validate the document against a schema.',
    steps: ['Paste your XML.', 'Choose format or minify.', 'Copy the result.'],
    faq: [
      [
        'Does it validate my XML?',
        'Only loosely: it reports tags that do not close. It does not check against a schema or a DTD, which needs a dedicated validator.',
      ],
      ['Are attributes kept?', 'Yes. Everything inside a tag, including attributes and their quotes, is copied exactly as written.'],
      ['What does minify remove?', 'Whitespace between tags. Text inside elements is left alone, so the content of the document does not change.'],
      [
        'Does it work with HTML?',
        'Only well-formed HTML. Tags such as br or img with no closing tag will confuse the indentation, so use it for XML, SVG and feeds.',
      ],
    ],
    fields: [
      f.area('xml', 'XML', '<?xml version="1.0"?><catalog><book id="1"><title>Dune</title><price>9.99</price></book><note/></catalog>', {
        rows: 7,
        mono: true,
      }),
      f.select('mode', 'Action', 'format', [
        ['format', 'Format'],
        ['minify', 'Minify'],
      ]),
      f.select('indent', 'Indent', '2', [
        ['2', '2 spaces'],
        ['4', '4 spaces'],
      ]),
    ],
    run: (v) => {
      const tokens = v.xml.match(/<[^>]+>|[^<]+/g) ?? [];
      const clean = tokens.map((t) => (t.startsWith('<') ? t : t.trim())).filter((t) => t !== '');
      if (v.mode === 'minify') return [code(clean.join(''), 'Minified XML', 6)];
      const pad = ' '.repeat(Number(v.indent));
      const out: string[] = [];
      const stack: string[] = [];
      for (let i = 0; i < clean.length; i++) {
        const t = clean[i];
        const depth = stack.length;
        if (!t.startsWith('<')) {
          out.push(pad.repeat(depth) + t);
        } else if (t.startsWith('</')) {
          const name = t.slice(2, -1).trim();
          if (stack.pop() !== name) return [msg('error', `The closing tag </${name}> does not match an open tag.`)];
          out.push(pad.repeat(stack.length) + t);
        } else if (t.startsWith('<?') || t.startsWith('<!') || t.endsWith('/>')) {
          out.push(pad.repeat(depth) + t);
        } else {
          const name = /^<([^\s>]+)/.exec(t)?.[1] ?? '';
          if (clean[i + 1] && !clean[i + 1].startsWith('<') && clean[i + 2] === `</${name}>`) {
            out.push(`${pad.repeat(depth)}${t}${clean[i + 1]}${clean[i + 2]}`);
            i += 2;
          } else {
            out.push(pad.repeat(depth) + t);
            stack.push(name);
          }
        }
      }
      if (stack.length) return [msg('error', `The tag <${stack[stack.length - 1]}> is never closed.`)];
      return [code(out.join('\n'), 'Formatted XML', 12)];
    },
    checks: [
      { includes: ['<?xml version="1.0"?>\n<catalog>\n  <book id="1">\n    <title>Dune</title>\n    <price>9.99</price>\n  </book>\n  <note/>\n</catalog>'] },
      { values: { mode: 'minify', xml: '<a>\n  <b>x</b>\n</a>' }, includes: ['<a><b>x</b></a>'] },
      { values: { xml: '<a><b></a>' }, includes: ['does not match'] },
    ],
    related: ['json-formatter', 'html-entities'],
  }),
  T({
    slug: 'sql-formatter',
    name: 'SQL Formatter',
    title: 'SQL Formatter: Format and Uppercase SQL Queries',
    desc: 'Format a SQL query with clauses on their own lines and keywords in capitals. Runs in your browser; your queries are never uploaded.',
    lead: 'Paste a SQL query to put each clause on its own line with keywords in capitals.',
    about:
      'Major clauses such as FROM, WHERE, GROUP BY, ORDER BY and the join keywords start on a new line, keywords are shown in capitals and commas are followed by a space. Text inside quotes is left alone. It is a quick readability aid for one query; it does not change what the query does.',
    steps: ['Paste your SQL.', 'Choose the keyword case.', 'Copy the formatted query.'],
    faq: [
      [
        'Does it change what the query does?',
        'No. Only whitespace and the case of keywords change. Table names, column names and string values are left exactly as typed.',
      ],
      [
        'Which SQL dialects work?',
        'It handles common standard SQL such as SELECT, INSERT and UPDATE. Dialect-specific syntax is passed through without layout changes.',
      ],
      ['Are strings protected?', "Yes. Text inside single or double quotes is never touched, so a value such as 'from here' is not split."],
      ['Is my query uploaded?', 'No. It is formatted by code on this page, so queries that name private tables stay with you.'],
    ],
    fields: [
      f.area(
        'sql',
        'SQL',
        "select id,name from users u left join orders o on o.user_id=u.id where age>18 and city='from here' group by name order by name limit 10",
        { rows: 6, mono: true },
      ),
      f.select('kw', 'Keywords', 'upper', [
        ['upper', 'Capitals'],
        ['keep', 'Keep as typed'],
      ]),
    ],
    run: (v) => {
      const strings: string[] = [];
      let s = v.sql
        .replace(/('(?:''|[^'])*'|"(?:""|[^"])*")/g, (m) => `\u0001${strings.push(m) - 1}\u0001`)
        .replace(/\s+/g, ' ')
        .trim();
      const clauses =
        /\b(left outer join|right outer join|left join|right join|inner join|full join|cross join|join|from|where|group by|order by|having|limit|union all|union|values|set)\b/gi;
      s = s
        .replace(clauses, (m) => `\n${v.kw === 'upper' ? m.toUpperCase() : m}`)
        .replace(/ +\n/g, '\n')
        .replace(/^\n/, '');
      s = s.replace(/\s*,\s*/g, ', ');
      if (v.kw === 'upper')
        s = s.replace(
          /\b(select|insert into|update|delete|and|or|not|in|is|null|as|on|distinct|like|between|asc|desc|create table|drop table|alter table)\b/gi,
          (m) => m.toUpperCase(),
        );
      // eslint-disable-next-line no-control-regex
      s = s.replace(/\u0001(\d+)\u0001/g, (_m, i: string) => strings[Number(i)]);
      return [code(s, 'Formatted SQL', 10)];
    },
    checks: [
      {
        includes: [
          "SELECT id, name\nFROM users u\nLEFT JOIN orders o ON o.user_id=u.id\nWHERE age>18 AND city='from here'\nGROUP BY name\nORDER BY name\nLIMIT 10",
        ],
      },
    ],
    related: ['json-formatter', 'text-cleaner'],
  }),
  T({
    slug: 'json-diff',
    name: 'JSON Diff',
    title: 'JSON Diff: Compare Two JSON Documents Key by Key',
    desc: 'Compare two JSON documents and list every added, removed and changed value by path. Key order is ignored. Runs in your browser.',
    lead: 'Paste two JSON documents and see which paths were added, removed or changed.',
    about:
      'Both documents are flattened into paths such as address.city or tags[1] and compared value by value. Differences are listed as added, removed or changed, with the old and new value side by side. Key order does not matter, because JSON objects are unordered, so two reformatted copies of the same data show no differences.',
    steps: ['Paste the original JSON on the left.', 'Paste the new JSON on the right.', 'Read the list of differences.'],
    faq: [
      [
        'Does key order matter?',
        'No. Objects are compared by key, so reordering keys is not a difference. Array order does matter, because position is part of an array.',
      ],
      ['How are arrays compared?', 'Item by item, by position. Inserting an item at the start shifts all the others, so they show as changed.'],
      [
        'What do the paths mean?',
        'A dot goes into an object key and square brackets give the position in an array, so a.b[2].c is the c key of the third item of b inside a.',
      ],
      ['Is my data uploaded?', 'No. The comparison runs in your browser, so config files and API samples stay with you.'],
    ],
    fields: [
      f.area('a', 'Original', '{"name":"Ana","age":30,"tags":["a","b"],"city":"Lisbon"}', { rows: 6, mono: true }),
      f.area('b', 'Changed', '{"age":31,"name":"Ana","tags":["a","c"],"country":"PT"}', { rows: 6, mono: true }),
    ],
    run: (v) => {
      let A: unknown;
      let B: unknown;
      try {
        A = JSON.parse(v.a);
        B = JSON.parse(v.b);
      } catch (e) {
        return [msg('error', `Not valid JSON: ${(e as Error).message}`)];
      }
      const fa = new Map(flatten(A));
      const fb = new Map(flatten(B));
      const rows: string[][] = [];
      for (const [k, x] of fa) {
        if (!fb.has(k)) rows.push(['removed', k, x, '']);
        else if (fb.get(k) !== x) rows.push(['changed', k, x, fb.get(k) as string]);
      }
      for (const [k, x] of fb) if (!fa.has(k)) rows.push(['added', k, '', x]);
      return rows.length
        ? [stats(['Differences', `${rows.length}`]), { kind: 'table', head: ['Change', 'Path', 'Before', 'After'], rows }]
        : [msg('ok', 'The two documents hold the same data.')];
    },
    checks: [
      { includes: ['Differences: 4', 'changed\tage\t30\t31', 'changed\ttags[1]\t"b"\t"c"', 'removed\tcity\t"Lisbon"\t', 'added\tcountry\t\t"PT"'] },
      { values: { b: '{"city":"Lisbon","tags":["a","b"],"age":30,"name":"Ana"}' }, includes: ['same data'] },
    ],
    related: ['text-diff', 'json-formatter'],
  }),
  T({
    slug: 'lines-to-json-array',
    name: 'List to JSON Array',
    title: 'List to JSON Array: Turn Lines Into a JSON String Array',
    desc: 'Convert a list of lines into a JSON array of strings, numbers or quoted values, with empty lines skipped. Runs in your browser.',
    lead: 'Paste a list, one item per line, and get a JSON array ready for code.',
    about:
      'Each line becomes one element of the array, trimmed and with blank lines skipped. Elements are written as strings by default, or as numbers when every line is numeric and you choose that. It saves the tedious quoting and commas when you turn a pasted list of names, IDs or emails into an array for code or a request.',
    steps: ['Paste one item per line.', 'Choose strings or numbers.', 'Copy the array.'],
    faq: [
      ['Are quotes inside lines escaped?', 'Yes. A double quote in a line is written as \\" so the array stays valid JSON.'],
      ['What about blank lines?', 'They are skipped, so a stray empty line at the end of a pasted list does not add an empty string.'],
      [
        'Can I get numbers instead of strings?',
        'Yes, choose numbers. If any line is not a number, the tool tells you which one and keeps the array as strings.',
      ],
      ['Can I put it on one line?', 'Yes, tick the compact option for a single-line array, which suits a query parameter or an environment variable.'],
    ],
    fields: [
      f.area('list', 'List', 'apple\nbanana\ncherry "red"', { rows: 5 }),
      f.select('type', 'Values', 'string', [
        ['string', 'Strings'],
        ['number', 'Numbers'],
      ]),
      f.check('compact', 'Single line'),
    ],
    run: (v) => {
      const items = v.list
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      let arr: (string | number)[] = items;
      if (v.type === 'number') {
        const bad = items.find((x) => !/^-?\d+(\.\d+)?$/.test(x));
        if (bad !== undefined) return [msg('error', `"${bad}" is not a number.`)];
        arr = items.map(Number);
      }
      return [code(isOn(v.compact) ? JSON.stringify(arr) : JSON.stringify(arr, null, 2), 'JSON array', 6), stats(['Items', `${arr.length}`])];
    },
    checks: [
      { includes: ['"apple",', '"cherry \\"red\\""', 'Items: 3'] },
      { values: { type: 'number', list: '1\n2.5', compact: 'true' }, includes: ['[1,2.5]'] },
      { values: { type: 'number' }, includes: ['is not a number'] },
    ],
    related: ['csv-to-json', 'json-formatter'],
  }),
];

export default [
  ...DATA,
  ...DATA_B,
  ...DATA_C,
  ...DATA_D,
  ...DATA_E,
  ...DATA_F,
  ...DATA_G,
  ...DATA_H,
  ...DATA_I,
  ...DATA_J,
  ...DATA_K,
  ...DATA_L,
  ...DATA_M,
  ...DATA_N,
  ...DATA_O,
  ...DATA_P,
  ...DATA_Q,
  ...DATA_R,
  ...DATA_S,
  ...DATA_T,
  ...DATA_U,
  ...DATA_V,
  ...DATA_W,
  ...DATA_X,
  ...DATA_Y,
  ...DATA_Z,
  ...DATA_AA,
];
