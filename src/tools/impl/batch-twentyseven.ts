import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const DATA = makeTool('data');
const out = (value: string, label = 'Result', rows = 6): Block => text(value, { label, rows, mono: true });
const r4 = (x: number): string => String(Number(x.toFixed(4)));
const pct1 = (a: number, b: number): string => (b === 0 ? '0%' : `${((a / b) * 100).toFixed(1)}%`);

/** Reads delimited text with double-quoted values, doubled quotes and line breaks inside quotes. */
function parseDelimited(src: string, d = ','): { rows: string[][]; error: string | null } {
  const s = src.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === d) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return { rows, error: quoted ? `A quoted value that opens on row ${rows.length + 1} is never closed.` : null };
}

const needsQuotes = (cell: string, d: string): boolean => cell.includes(d) || cell.includes('"') || /[\r\n]/.test(cell);
const writeDelimited = (rows: string[][], d = ','): string =>
  rows.map((r) => r.map((c) => (needsQuotes(c, d) ? `"${c.replace(/"/g, '""')}"` : c)).join(d)).join('\n');
const isNumeric = (s: string): boolean => /^-?\d+(\.\d+)?$/.test(s.trim());
const cols = (rows: string[][]): number => rows.reduce((m, r) => Math.max(m, r.length), 0);

export const DATA_Z = [
  DATA({
    slug: 'csv-tsv-converter',
    name: 'CSV and TSV Converter',
    title: 'CSV and TSV Converter: Switch Between Commas and Tabs',
    desc: 'Convert CSV to tab-separated values or TSV back to CSV, with quoted commas kept intact. Runs in your browser, so your data stays private.',
    lead: 'Paste CSV or TSV, choose the direction, and copy the converted table.',
    about:
      'CSV separates values with commas and TSV separates them with tabs. Spreadsheets paste tab-separated text straight into cells, while many importers expect commas. Going from CSV to TSV the tool reads quoted values properly, so a comma inside quotes stays part of its cell. Going the other way it adds quotes only where a value needs them.',
    steps: ['Paste your CSV or TSV.', 'Choose CSV to TSV or TSV to CSV.', 'Copy the converted text.'],
    faq: [
      [
        'Why does a comma inside quotes not split the cell?',
        'In CSV a value wrapped in double quotes is read as one cell, so "London, UK" stays whole. The tool follows that rule when it reads your CSV.',
      ],
      [
        'What happens to a tab or line break inside a value when I make TSV?',
        'TSV has no quoting, so a tab or a line break inside a value would break the table. The tool swaps each one for a single space.',
      ],
      [
        'Will a value that contains a comma get quotes in the CSV output?',
        'Yes. Converting from TSV, any value with a comma, a double quote or a line break is wrapped in quotes, and inner quotes are doubled.',
      ],
      [
        'Can I paste straight from a spreadsheet?',
        'Yes. Copying cells from a spreadsheet gives tab-separated text, so choose TSV to CSV to get a file you can save with the csv extension.',
      ],
    ],
    fields: [
      f.area('t', 'Text', 'name,city\nAda,"London, UK"\nGrace,"New York"', { rows: 6 }),
      f.select('dir', 'Convert', 'csv-tsv', [
        ['csv-tsv', 'CSV to TSV'],
        ['tsv-csv', 'TSV to CSV'],
      ]),
    ],
    run: (v) => {
      if (!v.t.trim()) return [msg('error', 'Paste some CSV or TSV to convert.')];
      let rows: string[][];
      if (v.dir === 'tsv-csv')
        rows = v.t
          .split(/\r?\n/)
          .filter((l, i, a) => l !== '' || i < a.length - 1)
          .map((l) => l.split('\t'));
      else {
        const parsed = parseDelimited(v.t, ',');
        if (parsed.error) return [msg('error', parsed.error)];
        rows = parsed.rows;
      }
      const result = v.dir === 'tsv-csv' ? writeDelimited(rows, ',') : rows.map((r) => r.map((c) => c.replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
      return [out(result, v.dir === 'tsv-csv' ? 'CSV' : 'TSV'), stats(['Rows', String(rows.length)], ['Columns', String(cols(rows))])];
    },
    checks: [
      { includes: ['Ada\tLondon, UK', 'Rows: 3', 'Columns: 2'] },
      { values: { dir: 'tsv-csv', t: 'a\tb c\nx, y\tz' }, includes: ['"x, y",z'] },
      { values: { t: '  ' }, includes: ['Paste some CSV'] },
    ],
    related: ['csv-to-json', 'csv-field-escaper', 'csv-viewer'],
  }),
  DATA({
    slug: 'csv-duplicate-finder',
    name: 'CSV Duplicate Finder',
    title: 'CSV Duplicate Finder: Find Repeated Values or Rows',
    desc: 'Find repeated values in one CSV column, or whole rows that appear twice, with how often and on which rows. Private and instant.',
    lead: 'Paste a CSV, pick a column, and see which values repeat and where.',
    about:
      'Duplicate entries creep into exports, mailing lists and product feeds. Pick a column to find repeated values, or enter 0 to compare whole rows. Every repeat is listed with its count and the row numbers where it sits, counting the header as row 1, so you can jump to each one in your spreadsheet.',
    steps: ['Paste your CSV.', 'Enter the column number, or 0 for whole rows.', 'Read the repeated values and their row numbers.'],
    faq: [
      ['How are the row numbers counted?', 'The header is row 1, the same as in a spreadsheet, so row 5 in the result is row 5 when you open the file.'],
      ['Is the match case sensitive?', 'Yes. Ada and ada count as different values, because the tool compares the exact text of each cell.'],
      [
        'What does column 0 do?',
        'It compares the full row, so only rows that match in every column are reported. That is the check you want before you import a file.',
      ],
      ['Does it remove the duplicates?', 'No, it only reports them. To drop repeats from a plain list, use the remove duplicate lines tool on the column.'],
    ],
    fields: [
      f.area('t', 'CSV', 'id,name\n1,Ada\n2,Grace\n3,Ada\n4,Ada', { rows: 6 }),
      f.num('col', 'Column number (0 for the whole row)', 2, { min: 0, max: 500, step: 1 }),
      f.check('h', 'First row is a header', true),
    ],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      const col = Number(v.col);
      if (!Number.isInteger(col) || col < 0) return [msg('error', 'Enter a column number of 0 or more.')];
      const start = v.h === 'true' ? 1 : 0;
      const seen = new Map<string, number[]>();
      p.rows.slice(start).forEach((r, i) => {
        const key = col === 0 ? r.join('\u0001') : (r[col - 1] ?? '');
        const list = seen.get(key) ?? [];
        list.push(i + start + 1);
        seen.set(key, list);
      });
      const repeated = [...seen].filter(([, rowsAt]) => rowsAt.length > 1);
      const total = p.rows.length - start;
      const extra = repeated.reduce((s, [, rowsAt]) => s + rowsAt.length - 1, 0);
      const blocks: Block[] = [
        stats(
          ['Data rows', String(total)],
          ['Distinct values', String(seen.size)],
          ['Values repeated', String(repeated.length)],
          ['Extra copies', String(extra)],
        ),
      ];
      blocks.push(
        repeated.length
          ? {
              kind: 'table',
              head: ['Value', 'Times', 'Rows'],
              rows: repeated.map(([k, rowsAt]) => [k.split('\u0001').join(' | '), String(rowsAt.length), rowsAt.join(', ')]),
            }
          : msg('ok', 'No repeated values found.'),
      );
      return blocks;
    },
    checks: [
      { includes: ['Data rows: 4', 'Distinct values: 2', 'Extra copies: 2', 'Ada\t3\t2, 4, 5'] },
      { values: { t: 'a,b\n1,2\n3,4' }, includes: ['No repeated values found.'] },
      { values: { col: '-1' }, includes: ['0 or more'] },
    ],
    related: ['remove-duplicate-lines', 'csv-viewer'],
  }),
  DATA({
    slug: 'csv-missing-values-finder',
    name: 'CSV Missing Values Finder',
    title: 'CSV Missing Values Finder: Count Empty Cells by Column',
    desc: 'Count empty cells in every column of a CSV, see the share missing and list the rows that have gaps. Free, private and instant.',
    lead: 'Paste a CSV to see how many cells are empty in each column and which rows have gaps.',
    about:
      'Before you analyse or import a table it helps to know where the gaps are. This tool counts empty cells in every column, shows the share that is missing, and lists the rows with at least one gap. A cell holding only spaces counts as empty, and a row that is shorter than the header counts as missing its last cells.',
    steps: ['Paste your CSV with a header row.', 'Read the empty count and share for each column.', 'Use the row list to fix the gaps.'],
    faq: [
      ['What counts as a missing value?', 'An empty cell, a cell with only spaces, or a cell that is absent because its row is shorter than the header.'],
      ['Is a zero treated as missing?', 'No. A 0 or the word none is a value, so only truly blank cells are counted.'],
      ['How is the share worked out?', 'It is the empty cells in a column divided by the number of data rows, shown as a percentage with one decimal place.'],
      ['Does the header row count?', 'No. The first row is used for the column names and left out of every count.'],
    ],
    fields: [f.area('t', 'CSV', 'name,email,city\nAda,ada@example.com,London\nGrace,,\nLinus,linus@example.com,', { rows: 6 })],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      if (p.rows.length < 2) return [msg('error', 'Paste a header row and at least one row of data.')];
      const head = p.rows[0];
      const data = p.rows.slice(1);
      const missing = head.map(() => 0);
      const gapRows: number[] = [];
      data.forEach((r, i) => {
        let gap = false;
        head.forEach((_, c) => {
          if ((r[c] ?? '').trim() === '') {
            missing[c]++;
            gap = true;
          }
        });
        if (gap) gapRows.push(i + 2);
      });
      const total = missing.reduce((a, b) => a + b, 0);
      return [
        stats(
          ['Data rows', String(data.length)],
          ['Cells checked', String(data.length * head.length)],
          ['Missing cells', String(total)],
          ['Rows with gaps', String(gapRows.length)],
        ),
        { kind: 'table', head: ['Column', 'Empty', 'Share'], rows: head.map((h, c) => [h, String(missing[c]), pct1(missing[c], data.length)]) },
        gapRows.length ? { kind: 'list', label: 'Rows with a gap (header is row 1)', items: [gapRows.join(', ')] } : msg('ok', 'No empty cells found.'),
      ];
    },
    checks: [
      { includes: ['Cells checked: 9', 'Missing cells: 3', 'Rows with gaps: 2', 'email\t1\t33.3%', 'city\t2\t66.7%', '3, 4'] },
      { values: { t: 'a,b\n1,2' }, includes: ['No empty cells found.'] },
      { values: { t: 'a,b' }, includes: ['at least one row'] },
    ],
    related: ['csv-viewer', 'csv-duplicate-finder'],
  }),
  DATA({
    slug: 'csv-column-splitter',
    name: 'CSV Column Splitter',
    title: 'CSV Column Splitter: Split One Column Into Several',
    desc: 'Split a CSV column at a separator such as a space or a slash, for example full names into first and last, and get the new CSV.',
    lead: 'Paste a CSV, name the column and the separator, and get the column split into several.',
    about:
      'A single column often holds two facts joined together, such as a full name, a city and country, or a date with slashes. Choose the column and the character to split on, and the tool cuts every value at each separator into new columns placed where the old one was. Rows with fewer parts are padded with empty cells so the table stays square.',
    steps: ['Paste your CSV.', 'Enter the column number and the separator.', 'Copy the new CSV.'],
    faq: [
      ['How are the new columns named?', 'With a header row, each new column takes the old name plus a number, such as full_name 1 and full_name 2.'],
      [
        'What if some values have more parts than others?',
        'The table gets as many new columns as the longest value needs, and shorter values are padded with empty cells.',
      ],
      [
        'Can the separator be more than one character?',
        'Yes. Enter any text, such as a comma and a space, and the value is cut wherever that exact text appears.',
      ],
      ['Does it change the other columns?', 'No. Every other column keeps its position and its values, and quoted cells are written back with their quotes.'],
    ],
    fields: [
      f.area('t', 'CSV', 'id,full_name\n1,Ada Lovelace\n2,Grace Hopper', { rows: 6 }),
      f.num('col', 'Column to split (number)', 2, { min: 1, max: 500, step: 1 }),
      f.text('sep', 'Split at', ' '),
      f.check('h', 'First row is a header', true),
    ],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      const col = Number(v.col);
      if (!Number.isInteger(col) || col < 1) return [msg('error', 'Enter a column number of 1 or more.')];
      if (v.sep === '') return [msg('error', 'Enter the text to split at.')];
      if (!p.rows.length) return [msg('error', 'Paste some CSV to split.')];
      const hasHead = v.h === 'true';
      const parts = p.rows.map((r, i) => (hasHead && i === 0 ? [] : (r[col - 1] ?? '').split(v.sep)));
      const width = Math.max(1, ...parts.map((x) => x.length));
      const rows = p.rows.map((r, i) => {
        const before = r.slice(0, col - 1);
        const after = r.slice(col);
        const mid =
          hasHead && i === 0
            ? Array.from({ length: width }, (_, k) => `${r[col - 1] ?? 'column'} ${k + 1}`)
            : Array.from({ length: width }, (_, k) => parts[i][k] ?? '');
        return [...before, ...mid, ...after];
      });
      return [out(writeDelimited(rows), 'New CSV'), stats(['New columns', String(width)], ['Rows', String(rows.length)])];
    },
    checks: [
      { includes: ['id,full_name 1,full_name 2', '1,Ada,Lovelace', 'New columns: 2'] },
      { values: { sep: '' }, includes: ['text to split at'] },
      { values: { col: '0' }, includes: ['1 or more'] },
    ],
    related: ['csv-column-merger', 'column-extractor'],
  }),
  DATA({
    slug: 'csv-column-merger',
    name: 'CSV Column Merger',
    title: 'CSV Column Merger: Join Columns Into One',
    desc: 'Join two or more CSV columns into a single column with a separator of your choice, such as first and last name, and get the new CSV.',
    lead: 'Paste a CSV, list the columns to join and a joiner, and copy the new table.',
    about:
      'Merging columns is the opposite of splitting them. List the column numbers to join, such as 1,2, choose what goes between the values, and name the new column. The merged column sits where the first chosen column was, and the originals are dropped unless you ask to keep them. Quotes are added where a joined value needs them.',
    steps: ['Paste your CSV.', 'Enter the columns to join, such as 1,2, and the joiner.', 'Copy the new CSV.'],
    faq: [
      ['Where does the merged column go?', 'It takes the place of the first column you list, so the order of the other columns does not change.'],
      [
        'Can I join more than two columns?',
        'Yes. List as many column numbers as you like, separated by commas, and they are joined in the order you give them.',
      ],
      ['How do I keep the original columns?', 'Tick the keep box. The merged column is then added in the position of the first one while the originals stay.'],
      ['What if a cell is empty?', 'It is joined as empty text, so you may see a joiner at the start or end. Run the CSV cleaner first if that matters.'],
    ],
    fields: [
      f.area('t', 'CSV', 'first,last,city\nAda,Lovelace,London\nGrace,Hopper,New York', { rows: 6 }),
      f.text('cols', 'Columns to join (numbers)', '1,2'),
      f.text('joiner', 'Put between values', ' '),
      f.text('name', 'New column name', 'full_name'),
      f.check('h', 'First row is a header', true),
      f.check('keep', 'Keep the original columns', false),
    ],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      const picks = v.cols
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map(Number);
      const width = cols(p.rows);
      if (picks.length < 2 || picks.some((n) => !Number.isInteger(n) || n < 1 || n > width))
        return [msg('error', `List at least two column numbers between 1 and ${width || 1}, such as 1,2.`)];
      const first = Math.min(...picks) - 1;
      const keep = v.keep === 'true';
      const rows = p.rows.map((r, i) => {
        const merged = v.h === 'true' && i === 0 ? v.name : picks.map((n) => r[n - 1] ?? '').join(v.joiner);
        const res: string[] = [];
        for (let c = 0; c < width; c++) {
          if (c === first) res.push(merged);
          if (keep || !picks.includes(c + 1)) res.push(r[c] ?? '');
        }
        return res;
      });
      return [out(writeDelimited(rows), 'New CSV'), stats(['Columns before', String(width)], ['Columns after', String(cols(rows))])];
    },
    checks: [
      { includes: ['full_name,city', 'Ada Lovelace,London', 'Columns after: 2'] },
      { values: { keep: 'true' }, includes: ['full_name,first,last,city'] },
      { values: { cols: '1' }, includes: ['at least two column numbers'] },
    ],
    related: ['csv-column-splitter', 'csv-column-sorter'],
  }),
  DATA({
    slug: 'csv-cleaner',
    name: 'CSV Cleaner',
    title: 'CSV Cleaner: Trim Spaces, Drop Empty Rows and Repeats',
    desc: 'Tidy a CSV by trimming spaces around values, removing empty rows and repeated rows, and padding short rows. See what changed.',
    lead: 'Paste a messy CSV, pick the clean-ups to apply, and copy the tidy result.',
    about:
      'Exports from forms and spreadsheets arrive with stray spaces, blank lines and rows of different lengths. This cleaner applies the fixes you tick: trim spaces from every value, drop rows that are completely empty, remove rows that repeat an earlier one, and pad short rows with empty cells. A summary counts each change so nothing happens silently.',
    steps: ['Paste your CSV.', 'Tick the clean-ups to apply.', 'Check the change counts and copy the result.'],
    faq: [
      ['Does trimming change spaces inside a value?', 'No. Only the spaces before and after each value are removed, so Ada Lovelace keeps its inner space.'],
      ['What counts as an empty row?', 'A row where every cell is empty or only spaces, including a blank line and a line of nothing but commas.'],
      [
        'How does it decide a row is a repeat?',
        'A row is a repeat when every cell matches an earlier row after trimming. The first copy is kept and later ones are dropped.',
      ],
      [
        'Why pad short rows?',
        'Many importers reject a row with fewer cells than the header. Padding adds empty cells at the end so every row has the same width.',
      ],
    ],
    fields: [
      f.area('t', 'CSV', ' name , city \nAda, London\n,\nGrace', { rows: 6 }),
      f.check('trim', 'Trim spaces around values', true),
      f.check('empty', 'Remove empty rows', true),
      f.check('dupes', 'Remove repeated rows', false),
      f.check('pad', 'Pad short rows', true),
    ],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      if (!p.rows.length) return [msg('error', 'Paste some CSV to clean.')];
      let trimmed = 0;
      let rows = p.rows.map((r) =>
        v.trim === 'true'
          ? r.map((c) => {
              const t = c.trim();
              if (t !== c) trimmed++;
              return t;
            })
          : r,
      );
      const before = rows.length;
      let emptyGone = 0;
      if (v.empty === 'true') {
        rows = rows.filter((r) => r.some((c) => c.trim() !== ''));
        emptyGone = before - rows.length;
      }
      let dupGone = 0;
      if (v.dupes === 'true') {
        const seen = new Set<string>();
        const n = rows.length;
        rows = rows.filter((r) => {
          const k = r.join('\u0001');
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        dupGone = n - rows.length;
      }
      let padded = 0;
      if (v.pad === 'true') {
        const w = cols(rows);
        rows = rows.map((r) => {
          if (r.length < w) padded++;
          return [...r, ...Array(Math.max(0, w - r.length)).fill('')];
        });
      }
      return [
        out(writeDelimited(rows), 'Clean CSV'),
        stats(
          ['Rows in', String(p.rows.length)],
          ['Rows out', String(rows.length)],
          ['Empty rows removed', String(emptyGone)],
          ['Repeated rows removed', String(dupGone)],
          ['Rows padded', String(padded)],
          ['Values trimmed', String(trimmed)],
        ),
      ];
    },
    checks: [
      { includes: ['name,city\nAda,London\nGrace,', 'Rows in: 4', 'Rows out: 3', 'Empty rows removed: 1', 'Rows padded: 1', 'Values trimmed: 3'] },
      { values: { t: 'a,b\n1,2\n1,2', dupes: 'true' }, includes: ['Repeated rows removed: 1'] },
      { values: { t: '' }, includes: ['Paste some CSV'] },
    ],
    related: ['csv-duplicate-finder', 'text-cleaner', 'remove-empty-lines'],
  }),
  DATA({
    slug: 'csv-validator',
    name: 'CSV Validator',
    title: 'CSV Validator: Check Rows Have the Same Column Count',
    desc: 'Check a CSV for rows with too many or too few columns and for quotes that never close, with the row numbers to fix. Free and private.',
    lead: 'Paste a CSV to check that every row has the same number of columns as the header.',
    about:
      'A CSV that looks fine can still fail an import because one row has an extra comma or a missing value. The validator takes the header row as the expected width and lists every row with a different count, with the number found and the number expected. It also reports a quoted value that never closes, which swallows the rest of the file.',
    steps: ['Paste your CSV with its header row.', 'Read the verdict and the list of rows with a different count.', 'Fix the rows and check again.'],
    faq: [
      ['How is the expected column count chosen?', 'From the first row. Every other row is compared with how many cells the header has.'],
      [
        'What causes a row to have an extra column?',
        'Usually an unquoted comma inside a value, such as a city written as London, UK. Wrapping the value in double quotes fixes it.',
      ],
      [
        'Are blank lines a problem?',
        'A blank line in the middle of a file is read as a row with one empty cell, so it is flagged. A single blank line at the very end is ignored.',
      ],
      ['Does it check the data types?', 'No. It checks the shape of the table only. Use the CSV analyzer to see what kind of values each column holds.'],
    ],
    fields: [f.area('t', 'CSV', 'id,name\n1,Ada\n2,Grace,extra\n3', { rows: 6 })],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      if (!p.rows.length) return [msg('error', 'Paste some CSV to check.')];
      const expected = p.rows[0].length;
      const bad = p.rows.map((r, i) => ({ row: i + 1, found: r.length })).filter((x) => x.found !== expected);
      const blocks: Block[] = [
        stats(['Rows', String(p.rows.length)], ['Columns expected', String(expected)], ['Rows with a different column count', String(bad.length)]),
      ];
      blocks.push(
        bad.length
          ? { kind: 'table', head: ['Row', 'Found', 'Expected'], rows: bad.map((b) => [String(b.row), String(b.found), String(expected)]) }
          : msg('ok', 'Every row has the same number of columns.'),
      );
      return blocks;
    },
    checks: [
      { includes: ['Rows: 4', 'Columns expected: 2', 'Rows with a different column count: 2', '3\t3\t2', '4\t1\t2'] },
      { values: { t: 'a,b\n1,2' }, includes: ['same number of columns'] },
      { values: { t: 'a,b\n"1,2' }, includes: ['never closed'] },
    ],
    related: ['csv-analyzer', 'csv-viewer', 'csv-cleaner'],
  }),
  DATA({
    slug: 'csv-row-filter',
    name: 'CSV Row Filter',
    title: 'CSV Row Filter: Keep Rows That Match a Condition',
    desc: 'Keep only the CSV rows where a column contains, equals, starts with or is greater or less than a value, and copy the filtered table.',
    lead: 'Paste a CSV, choose a column and a condition, and copy the rows that match.',
    about:
      'Filtering a table down to the rows you need is a common first step before charts or imports. Choose a column by number, pick a condition such as contains, equals, starts with, greater than or is empty, and enter the value. The header row is always kept, and the numeric conditions compare numbers rather than text, so 9 is less than 10.',
    steps: ['Paste your CSV.', 'Pick the column, the condition and the value.', 'Copy the rows that matched.'],
    faq: [
      [
        'Do the greater than and less than conditions compare numbers?',
        'Yes. Both sides are read as numbers, so 9 is less than 10. A cell that is not a number never matches.',
      ],
      ['Is contains case sensitive?', 'No. Contains and starts with ignore case, so lon matches London. Equals compares the exact text.'],
      ['What does is empty do?', 'It keeps the rows where the chosen column is blank or missing, which helps you find the records that need filling in.'],
      ['Is the header kept?', 'Yes, when the header box is ticked. The header is copied to the result and left out of the matching.'],
    ],
    fields: [
      f.area('t', 'CSV', 'name,age,city\nAda,36,London\nGrace,45,New York\nLinus,28,Helsinki', { rows: 6 }),
      f.num('col', 'Column number', 2, { min: 1, max: 500, step: 1 }),
      f.select('op', 'Keep rows where the column', 'gt', [
        ['contains', 'contains'],
        ['eq', 'equals'],
        ['ne', 'does not equal'],
        ['starts', 'starts with'],
        ['gt', 'is greater than'],
        ['lt', 'is less than'],
        ['empty', 'is empty'],
      ]),
      f.text('val', 'Value', '30'),
      f.check('h', 'First row is a header', true),
    ],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      const col = Number(v.col);
      if (!Number.isInteger(col) || col < 1) return [msg('error', 'Enter a column number of 1 or more.')];
      if (v.op === 'gt' || v.op === 'lt') if (!isNumeric(v.val)) return [msg('error', 'Enter a number to compare with.')];
      const hasHead = v.h === 'true';
      const body = hasHead ? p.rows.slice(1) : p.rows;
      const want = v.val.trim().toLowerCase();
      const kept = body.filter((r) => {
        const cell = (r[col - 1] ?? '').trim();
        switch (v.op) {
          case 'contains':
            return cell.toLowerCase().includes(want);
          case 'eq':
            return cell === v.val.trim();
          case 'ne':
            return cell !== v.val.trim();
          case 'starts':
            return cell.toLowerCase().startsWith(want);
          case 'gt':
            return isNumeric(cell) && Number(cell) > Number(v.val);
          case 'lt':
            return isNumeric(cell) && Number(cell) < Number(v.val);
          default:
            return cell === '';
        }
      });
      const rows = hasHead && p.rows.length ? [p.rows[0], ...kept] : kept;
      return [out(writeDelimited(rows), 'Filtered CSV'), stats(['Data rows', String(body.length)], ['Rows kept', String(kept.length)])];
    },
    checks: [
      { includes: ['Rows kept: 2', 'Grace,45,New York', 'name,age,city'] },
      { values: { op: 'lt', val: '30' }, includes: ['Rows kept: 1', 'Linus,28,Helsinki'] },
      { values: { col: '3', op: 'contains', val: 'LON' }, includes: ['Rows kept: 1', 'Ada,36,London'] },
      { values: { op: 'gt', val: 'abc' }, includes: ['Enter a number'] },
    ],
    related: ['csv-column-sorter', 'csv-viewer'],
  }),
  DATA({
    slug: 'csv-analyzer',
    name: 'CSV Analyzer',
    title: 'CSV Analyzer: Column Types, Distinct Values and Ranges',
    desc: 'Profile a CSV column by column: the type, how many cells are filled, distinct values, and minimum, maximum and mean for numbers.',
    lead: 'Paste a CSV with a header to profile every column in one table.',
    about:
      'A quick profile tells you what a table really holds before you rely on it. For each column the analyzer reports whether the filled cells are numbers, text or a mix, how many cells are filled, how many different values appear, and for numeric columns the smallest, largest and average. It is a fast way to spot a column of numbers that has a stray word in it.',
    steps: ['Paste your CSV with a header row.', 'Read the table, one row per column.', 'Follow up on any mixed column.'],
    faq: [
      [
        'How is a column called a number column?',
        'When every filled cell is a plain number, with an optional minus sign and decimal point. One word makes the column mixed.',
      ],
      ['Are empty cells part of the average?', 'No. Only filled cells count, so the mean is the sum of the numbers divided by how many numbers there are.'],
      ['What is a distinct value?', 'A different value. In the cells Tea, Coffee and Tea there are three filled cells but two distinct values.'],
      [
        'Why are the minimum and maximum blank for text?',
        'Ranges are shown for numeric columns only, because the smallest of a list of words has no useful meaning here.',
      ],
    ],
    fields: [f.area('t', 'CSV', 'item,price,qty\nTea,3.5,4\nCoffee,4.25,2\nTea,3.5,10', { rows: 6 })],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      if (p.rows.length < 2) return [msg('error', 'Paste a header row and at least one row of data.')];
      const head = p.rows[0];
      const data = p.rows.slice(1);
      const rows = head.map((h, c) => {
        const cells = data.map((r) => (r[c] ?? '').trim()).filter((x) => x !== '');
        const nums = cells.filter(isNumeric).map(Number);
        const type = cells.length === 0 ? 'empty' : nums.length === cells.length ? 'number' : nums.length === 0 ? 'text' : 'mixed';
        const numeric = type === 'number';
        return [
          h,
          type,
          String(cells.length),
          String(new Set(cells).size),
          numeric ? r4(Math.min(...nums)) : '-',
          numeric ? r4(Math.max(...nums)) : '-',
          numeric ? r4(nums.reduce((a, b) => a + b, 0) / nums.length) : '-',
        ];
      });
      return [
        stats(['Data rows', String(data.length)], ['Columns', String(head.length)]),
        { kind: 'table', head: ['Column', 'Type', 'Filled', 'Distinct', 'Min', 'Max', 'Mean'], rows },
      ];
    },
    checks: [
      { includes: ['Data rows: 3', 'item\ttext\t3\t2\t-\t-\t-', 'price\tnumber\t3\t2\t3.5\t4.25\t3.75', 'qty\tnumber\t3\t3\t2\t10\t5.3333'] },
      { values: { t: 'a\n1\nx' }, includes: ['a\tmixed\t2\t2'] },
      { values: { t: 'a' }, includes: ['at least one row'] },
    ],
    related: ['csv-validator', 'csv-missing-values-finder', 'number-list-statistics'],
  }),
  DATA({
    slug: 'csv-to-sql-insert',
    name: 'CSV to SQL INSERT Converter',
    title: 'CSV to SQL INSERT Converter: Turn Rows Into Statements',
    desc: 'Turn CSV rows into SQL INSERT statements for a table you name, with quotes escaped and empty cells as NULL. Pick your SQL dialect.',
    lead: 'Paste a CSV with a header, name the table, and copy one INSERT statement per row.',
    about:
      'Loading a spreadsheet into a database often starts with INSERT statements. The header row gives the column names, and every other row becomes one statement. Numbers are written bare, text is wrapped in single quotes with inner quotes doubled, and empty cells become NULL. Choose how names are quoted for standard SQL, MySQL, PostgreSQL or SQL Server.',
    steps: ['Paste your CSV with a header row.', 'Enter the table name and choose the dialect.', 'Copy the INSERT statements.'],
    faq: [
      [
        'How are text values escaped?',
        "A single quote inside a value is doubled, so O'Brien is written as O''Brien, which every SQL dialect reads as one apostrophe.",
      ],
      [
        'Which values are written without quotes?',
        'Plain numbers, such as 42 or -3.5. A number with a leading zero, like 007, stays text so the zeros are not lost.',
      ],
      ['What happens to an empty cell?', 'It becomes NULL. If you want an empty string instead, fill the cell with a space or edit the statement.'],
      [
        'How do the dialects differ?',
        'Only in how table and column names are quoted: double quotes for standard SQL and PostgreSQL, backticks for MySQL and square brackets for SQL Server.',
      ],
    ],
    fields: [
      f.area('t', 'CSV (first row is the column names)', 'id,name,note\n1,Ada,"loves ""maths"""\n2,O\'Brien,', { rows: 6 }),
      f.text('table', 'Table name', 'people'),
      f.select('d', 'SQL dialect', 'standard', [
        ['standard', 'Standard SQL (double quotes)'],
        ['postgres', 'PostgreSQL (double quotes)'],
        ['mysql', 'MySQL (backticks)'],
        ['mssql', 'SQL Server (brackets)'],
      ]),
    ],
    run: (v) => {
      const p = parseDelimited(v.t, ',');
      if (p.error) return [msg('error', p.error)];
      if (p.rows.length < 2) return [msg('error', 'Paste a header row and at least one row of data.')];
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(v.table.trim()))
        return [msg('error', 'Use a table name of letters, digits and underscores, starting with a letter.')];
      const q = (name: string): string =>
        v.d === 'mysql' ? `\`${name.replace(/`/g, '``')}\`` : v.d === 'mssql' ? `[${name.replace(/]/g, ']]')}]` : `"${name.replace(/"/g, '""')}"`;
      const head = p.rows[0].map(q).join(', ');
      const lit = (c: string): string => {
        const t = c.trim();
        if (t === '') return 'NULL';
        if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(t)) return t;
        return `'${c.replace(/'/g, "''")}'`;
      };
      const lines = p.rows.slice(1).map((r) => `INSERT INTO ${q(v.table.trim())} (${head}) VALUES (${p.rows[0].map((_, i) => lit(r[i] ?? '')).join(', ')});`);
      return [out(lines.join('\n'), 'SQL', 8), stats(['Statements', String(lines.length)], ['Columns', String(p.rows[0].length)])];
    },
    checks: [
      { includes: ['INSERT INTO "people" ("id", "name", "note") VALUES (1, \'Ada\', \'loves "maths"\');', "VALUES (2, 'O''Brien', NULL);", 'Statements: 2'] },
      { values: { d: 'mysql' }, includes: ['INSERT INTO `people` (`id`, `name`, `note`)'] },
      { values: { d: 'mssql' }, includes: ['INSERT INTO [people] ([id], [name], [note])'] },
      { values: { table: 'bad name' }, includes: ['letters, digits and underscores'] },
    ],
    related: ['sql-string-escaper', 'sql-formatter', 'csv-to-json'],
  }),
  DATA({
    slug: 'mock-data-generator',
    name: 'Mock Data Generator',
    title: 'Mock Data Generator: Sample People, Products or Orders',
    desc: 'Make rows of realistic sample data, people, products or orders, as CSV or JSON for tests and demos. Made in your browser, nothing uploaded.',
    lead: 'Choose a kind of data, a row count and a format, then generate a fresh sample set.',
    about:
      'Demos, tests and screenshots need data that looks real without belonging to anyone. Pick people, products or orders, set how many rows you want, and choose CSV or JSON. Names, emails, prices and dates are drawn at random from small built-in lists, and the email addresses use the reserved example.com domain, so nothing can reach a real mailbox.',
    steps: ['Choose people, products or orders.', 'Set the number of rows and the format.', 'Copy the data, or press Generate again for a new set.'],
    faq: [
      ['Are the people real?', 'No. Names are mixed from short lists of common first and last names, so a result may resemble a real person only by chance.'],
      [
        'Which email domain is used?',
        'Only example.com, which is reserved for documentation and cannot receive mail, so test data never reaches a real inbox.',
      ],
      ['Is the data the same each time?', 'No. Every press of Generate again draws a new set. The first set shown on the page is a fixed sample.'],
      ['How many rows can I make?', 'Up to 500 at a time. For larger files, generate several sets and join them.'],
    ],
    fields: [
      f.select('kind', 'Kind of data', 'people', [
        ['people', 'People'],
        ['products', 'Products'],
        ['orders', 'Orders'],
      ]),
      f.num('n', 'Rows', 5, { min: 1, max: 500, step: 1 }),
      f.select('fmt', 'Format', 'csv', [
        ['csv', 'CSV'],
        ['json', 'JSON'],
      ]),
    ],
    regenerate: true,
    run: (v, ctx) => {
      const n = Number(v.n);
      if (!Number.isInteger(n) || n < 1 || n > 500) return [msg('error', 'Enter a number of rows from 1 to 500.')];
      const pick = <T>(a: readonly T[]): T => a[ctx.int(a.length)];
      const first = ['Ada', 'Grace', 'Linus', 'Alan', 'Margaret', 'Dennis', 'Barbara', 'Ken', 'Radia', 'Tim'];
      const last = ['Lovelace', 'Hopper', 'Torvalds', 'Turing', 'Hamilton', 'Ritchie', 'Liskov', 'Thompson', 'Perlman', 'Berners'];
      const cities = ['London', 'Lisbon', 'Nairobi', 'Toronto', 'Osaka', 'Lima', 'Oslo', 'Perth'];
      const items = ['Desk lamp', 'Notebook', 'Water bottle', 'Backpack', 'Headphones', 'Mug', 'Keyboard', 'Plant pot'];
      const cats = ['Home', 'Office', 'Travel', 'Audio'];
      const status = ['paid', 'shipped', 'pending', 'refunded'];
      const money = (min: number, spread: number): string => ((min * 100 + ctx.int(spread * 100)) / 100).toFixed(2);
      let head: string[];
      let rows: string[][];
      if (v.kind === 'products') {
        head = ['id', 'product', 'category', 'price', 'stock'];
        rows = Array.from({ length: n }, (_, i) => [String(i + 1), pick(items), pick(cats), money(5, 95), String(ctx.int(200))]);
      } else if (v.kind === 'orders') {
        head = ['id', 'customer_id', 'total', 'status', 'date'];
        rows = Array.from({ length: n }, (_, i) => [
          String(i + 1),
          String(1 + ctx.int(50)),
          money(10, 490),
          pick(status),
          `2026-${String(1 + ctx.int(12)).padStart(2, '0')}-${String(1 + ctx.int(28)).padStart(2, '0')}`,
        ]);
      } else {
        head = ['id', 'first_name', 'last_name', 'email', 'age', 'city'];
        rows = Array.from({ length: n }, (_, i) => {
          const a = pick(first);
          const b = pick(last);
          return [String(i + 1), a, b, `${a}.${b}${i + 1}@example.com`.toLowerCase(), String(18 + ctx.int(60)), pick(cities)];
        });
      }
      const result =
        v.fmt === 'json'
          ? JSON.stringify(
              rows.map((r) => Object.fromEntries(head.map((h, i) => [h, isNumeric(r[i]) && h !== 'date' ? Number(r[i]) : r[i]]))),
              null,
              2,
            )
          : writeDelimited([head, ...rows]);
      return [
        text(result, {
          label: v.fmt === 'json' ? 'JSON' : 'CSV',
          rows: 10,
          mono: true,
          download: { name: `mock-${v.kind}.${v.fmt}`, type: v.fmt === 'json' ? 'application/json' : 'text/csv' },
        }),
        stats(['Rows', String(n)], ['Columns', String(head.length)]),
      ];
    },
    checks: [
      { includes: ['id,first_name,last_name,email,age,city', '@example.com', 'Rows: 5'] },
      { values: { kind: 'products' }, includes: ['id,product,category,price,stock'] },
      { values: { fmt: 'json' }, includes: ['"first_name"', '"id": 1'] },
      { values: { n: '0' }, includes: ['1 to 500'] },
    ],
    related: ['random-name-generator', 'csv-to-json', 'random-username-generator'],
  }),
  DATA({
    slug: 'xml-validator',
    name: 'XML Validator',
    title: 'XML Validator: Check That XML Is Well-Formed',
    desc: 'Check XML for mismatched tags, unclosed elements, unquoted attributes and extra content, with the line and column of the first error.',
    lead: 'Paste XML to check that it is well-formed and see where the first problem is.',
    about:
      'Well-formed XML follows a few strict rules: one root element, every tag closed in the right order, attribute values in quotes and no repeated attributes on a tag. The validator reads your text tag by tag and stops at the first problem, giving the line and column. When it passes it reports the root element, how many elements there are and how deeply they nest.',
    steps: ['Paste your XML.', 'Read the verdict.', 'If there is an error, go to the line and column shown and check again.'],
    faq: [
      [
        'Does this check against a schema or DTD?',
        'No. It checks that the XML is well-formed, which means the syntax is right. Whether the content fits a schema is a separate check.',
      ],
      [
        'Why does it report only the first error?',
        'After one broken tag the reader cannot tell what the rest means, so later errors are often caused by the first. Fix it and check again.',
      ],
      [
        'Are comments, CDATA and the XML declaration allowed?',
        'Yes. Comments, CDATA sections, processing instructions such as the XML declaration, and a DOCTYPE line are all skipped over correctly.',
      ],
      ['Is XML case sensitive?', 'Yes. The tag Book and the tag book are different, so a closing tag must match the opening one letter for letter.'],
    ],
    fields: [
      f.area('t', 'XML', '<?xml version="1.0"?>\n<library>\n  <book id="1"><title>Dune</title></book>\n  <book id="2"><title>Emma</title></book>\n</library>', {
        rows: 8,
      }),
    ],
    run: (v) => {
      const s = v.t.replace(/^﻿/, '');
      if (!s.trim()) return [msg('error', 'Paste some XML to check.')];
      const where = (i: number): string => {
        const before = s.slice(0, i);
        const line = before.split('\n').length;
        return `Line ${line}, column ${i - before.lastIndexOf('\n')}`;
      };
      const fail = (i: number, why: string): Block[] => [msg('error', `${where(i)}: ${why}`)];
      const stack: string[] = [];
      let elements = 0;
      let depth = 0;
      let roots = 0;
      let rootName = '';
      let i = 0;
      while (i < s.length) {
        const lt = s.indexOf('<', i);
        const chunk = s.slice(i, lt === -1 ? s.length : lt);
        if (chunk.trim() !== '' && stack.length === 0) return fail(i + chunk.search(/\S/), 'Text outside the root element.');
        if (lt === -1) break;
        i = lt;
        if (s.startsWith('<!--', i)) {
          const e = s.indexOf('-->', i + 4);
          if (e === -1) return fail(i, 'A comment is never closed.');
          i = e + 3;
        } else if (s.startsWith('<![CDATA[', i)) {
          const e = s.indexOf(']]>', i);
          if (e === -1) return fail(i, 'A CDATA section is never closed.');
          i = e + 3;
        } else if (s.startsWith('<?', i)) {
          const e = s.indexOf('?>', i);
          if (e === -1) return fail(i, 'A processing instruction is never closed.');
          i = e + 2;
        } else if (s.startsWith('<!', i)) {
          const e = s.indexOf('>', i);
          if (e === -1) return fail(i, 'A declaration is never closed.');
          i = e + 1;
        } else if (s.startsWith('</', i)) {
          const m = /^<\/([A-Za-z_:][\w:.-]*)\s*>/.exec(s.slice(i));
          if (!m) return fail(i, 'A closing tag is not written correctly.');
          const open = stack.pop();
          if (open === undefined) return fail(i, `The closing tag </${m[1]}> has no opening tag.`);
          if (open !== m[1]) return fail(i, `The closing tag </${m[1]}> does not match the open tag <${open}>.`);
          i += m[0].length;
        } else {
          const m = /^<([A-Za-z_:][\w:.-]*)/.exec(s.slice(i));
          if (!m) return fail(i, 'A tag must start with a letter, an underscore or a colon.');
          let j = i + m[0].length;
          const attrs = new Set<string>();
          for (;;) {
            const a = /^\s+([A-Za-z_:][\w:.-]*)\s*=\s*("[^"<]*"|'[^'<]*')/.exec(s.slice(j));
            if (!a) break;
            if (attrs.has(a[1])) return fail(j, `The attribute ${a[1]} appears twice on <${m[1]}>.`);
            attrs.add(a[1]);
            j += a[0].length;
          }
          const end = /^\s*(\/?)>/.exec(s.slice(j));
          if (!end) return fail(j, `The tag <${m[1]}> has an attribute without a quoted value, or is never closed with >.`);
          if (stack.length === 0) {
            roots++;
            if (roots > 1) return fail(i, 'Extra content after the root element: a document has one root.');
            rootName = m[1];
          }
          elements++;
          if (end[1] === '') {
            stack.push(m[1]);
            depth = Math.max(depth, stack.length);
          } else depth = Math.max(depth, stack.length + 1);
          i = j + end[0].length;
        }
      }
      if (stack.length) return [msg('error', `The element <${stack[stack.length - 1]}> is never closed.`)];
      if (roots === 0) return [msg('error', 'No root element found.')];
      return [msg('ok', 'Well-formed XML.'), stats(['Root element', rootName], ['Elements', String(elements)], ['Deepest nesting', String(depth)])];
    },
    checks: [
      { includes: ['Well-formed', 'Root element: library', 'Elements: 5', 'Deepest nesting: 3'] },
      { values: { t: '<a><b></a>' }, includes: ['Line 1', 'does not match the open tag <b>'] },
      { values: { t: '<a x=1/>' }, includes: ['quoted value'] },
      { values: { t: '<a/><b/>' }, includes: ['Extra content after the root'] },
      { values: { t: '<a>' }, includes: ['never closed'] },
    ],
    related: ['xml-formatter', 'json-to-xml', 'html-entities'],
  }),
  DATA({
    slug: 'json-unescape-tool',
    name: 'JSON Unescape Tool',
    title: 'JSON Unescape Tool: Turn Escaped JSON Back Into Text',
    desc: 'Undo JSON string escaping: turn backslash quotes, newlines and unicode escapes back into plain text, and pretty-print the result if it is JSON.',
    lead: 'Paste an escaped string, with or without its outer quotes, and get the plain text back.',
    about:
      'JSON stored inside another JSON string, a log line or a database field arrives full of backslashes: \\" for quotes, \\n for line breaks and \\u00e9 for accented letters. This tool reverses that escaping using the real JSON rules. If the plain text that comes out is itself valid JSON it is also shown pretty-printed, so a double-encoded payload becomes readable in one step.',
    steps: ['Paste the escaped text, with or without its outer quotes.', 'Read the unescaped text.', 'Copy it, or the pretty-printed JSON if one is shown.'],
    faq: [
      [
        'Do I need to include the outer quotes?',
        'No. Both work. If the text starts and ends with a double quote it is read as a JSON string, and otherwise it is treated as the inside of one.',
      ],
      [
        'Which escapes are understood?',
        'The ones JSON defines: backslash quote, backslash backslash, slash, b, f, n, r, t, and u followed by four hex digits for any character.',
      ],
      [
        'Why do I get an error about an escape?',
        'JSON allows only the escapes above. A sequence such as backslash x41 is valid in some languages but not in JSON, so it is reported instead of guessed.',
      ],
      [
        'What is double-encoded JSON?',
        'JSON that was turned into a string and then placed inside more JSON. Unescape it once to get the inner JSON, then format that.',
      ],
    ],
    fields: [f.area('t', 'Escaped text', '{\\"name\\":\\"Ada\\",\\"tags\\":[\\"maths\\",\\"code\\"]}', { rows: 5 })],
    run: (v) => {
      const raw = v.t.trim();
      if (!raw) return [msg('error', 'Paste some escaped text.')];
      let body = raw;
      if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"') && !raw.slice(1, -1).match(/(^|[^\\])"/)) body = raw.slice(1, -1);
      let prepared = '';
      for (let i = 0; i < body.length; i++) {
        const c = body[i];
        if (c === '\\') {
          prepared += c + (body[i + 1] ?? '');
          i++;
        } else if (c === '"') prepared += '\\"';
        else if (c === '\n') prepared += '\\n';
        else if (c === '\r') prepared += '\\r';
        else if (c === '\t') prepared += '\\t';
        else prepared += c;
      }
      let plain: string;
      try {
        plain = JSON.parse(`"${prepared}"`) as string;
      } catch {
        return [msg('error', 'The text has an escape sequence that JSON does not allow, such as \\x41, or ends with a lone backslash.')];
      }
      const blocks: Block[] = [out(plain, 'Unescaped text', 5)];
      try {
        const parsed: unknown = JSON.parse(plain);
        if (parsed !== null && typeof parsed === 'object')
          blocks.push(msg('ok', 'Valid JSON.'), out(JSON.stringify(parsed, null, 2), 'Pretty-printed JSON', 8));
      } catch {
        /* the result is plain text, not JSON */
      }
      return blocks;
    },
    checks: [
      { includes: ['{"name":"Ada","tags":["maths","code"]}', 'Valid JSON', '"name": "Ada"'] },
      { values: { t: '"line one\\nline two"' }, includes: ['line one\nline two'] },
      { values: { t: 'caf\\u00e9' }, includes: ['café'] },
      { values: { t: 'bad \\x41' }, includes: ['does not allow'] },
    ],
    related: ['string-escape', 'json-formatter', 'unicode-escape'],
  }),
];
