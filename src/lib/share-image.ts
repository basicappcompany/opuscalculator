// The result card as a picture. Loaded lazily, only when the Share dialog opens from "Share result" (a dynamic import), so it adds
// nothing to the widget's budget. Everything here runs in the visitor's browser: nothing is uploaded or stored.
//
// Two halves. `layoutResultImage` is pure (text wrapping, shrinking and truncation, and where every line goes) and is unit tested.
// `readResultCard` reads the real card from the page (strings and computed styles, at the moment of the click, so the picture
// equals what is on screen) and `drawResultImage` paints the layout on a canvas. Colours are read from the CSS custom properties.

export interface Font {
  family: string;
  weight: number | string;
  size: number;
}
export type Measure = (text: string, font: Font) => number;

export interface CardRow {
  label: string;
  value: string;
  kind: 'headline' | 'detail';
  labelFont: Font;
  valueFont: Font;
}

export interface CardInput {
  title: string;
  rows: CardRow[];
  /** The "Exact decimal arithmetic" line of the card. */
  note: string;
  address: string;
  brand: string;
  /** Width of the card in CSS pixels (the width it has on the page, clamped by the caller). */
  cardWidth: number;
  padding: number; // inside the card
  margin: number; // around the card, for the shadow and the caption
  shadow: number;
  textFont: Font; // caption and footer
  noteFont: Font;
}

export type Op =
  | { type: 'text'; text: string; x: number; y: number; font: Font; align: 'left' | 'right'; role: 'caption' | 'label' | 'value' | 'note' | 'footer' }
  | { type: 'rule'; x1: number; x2: number; y: number }
  | { type: 'dot'; x: number; y: number };

export interface Layout {
  width: number;
  height: number;
  card: { x: number; y: number; w: number; h: number };
  ops: Op[];
}

const ELLIPSIS = '…';

/** Wraps `text` into at most `maxLines` lines no wider than `maxWidth`. A word wider than a line is broken by characters; text
 * that does not fit in `maxLines` is cut cleanly with an ellipsis on the last line. */
export function wrapText(text: string, maxWidth: number, font: Font, measure: Measure, maxLines: number): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const fits = (s: string) => measure(s, font) <= maxWidth;
  const lines: string[] = [];
  let line = '';
  const push = (s: string) => lines.push(s);
  const pieces: string[] = [];
  for (const word of clean.split(' ')) {
    if (fits(word)) {
      pieces.push(word);
      continue;
    }
    let chunk = '';
    for (const ch of Array.from(word)) {
      if (chunk && !fits(chunk + ch)) {
        pieces.push(chunk);
        chunk = '';
      }
      chunk += ch;
    }
    if (chunk) pieces.push(chunk);
  }
  for (const piece of pieces) {
    const next = line ? `${line} ${piece}` : piece;
    if (fits(next)) line = next;
    else {
      push(line);
      line = piece;
    }
  }
  if (line) push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1] ?? '';
  const chars = Array.from(last);
  while (chars.length > 0 && !fits(chars.join('').trimEnd() + ELLIPSIS)) chars.pop();
  last = chars.join('').trimEnd() + ELLIPSIS;
  kept[maxLines - 1] = last;
  return kept;
}

/** The largest size, down to `min` times the original, at which `text` fits on one line; the original size when it already does. */
export function fitSize(text: string, maxWidth: number, font: Font, measure: Measure, min = 0.5): number {
  const width = measure(text, font);
  if (width <= maxWidth || width === 0) return font.size;
  return Math.max(font.size * min, Math.floor(font.size * (maxWidth / width) * 10) / 10);
}

const LINE = 1.25;
const TEXT_LINE = 1.4;

export function layoutResultImage(input: CardInput, measure: Measure): Layout {
  const { margin, padding, cardWidth } = input;
  const cx = margin;
  const inner = cardWidth - padding * 2;
  const ops: Op[] = [];
  const left = cx + padding;
  const right = cx + cardWidth - padding;

  // Caption above the card: the calculator's name, at most two lines.
  let y = margin * 0.5;
  const captionLines = wrapText(input.title, cardWidth, input.textFont, measure, 2);
  const captionLine = input.textFont.size * TEXT_LINE;
  captionLines.forEach((t, i) =>
    ops.push({ type: 'text', text: t, x: cx, y: y + captionLine * i + input.textFont.size, font: input.textFont, align: 'left', role: 'caption' }),
  );
  y += captionLines.length * captionLine + margin * 0.3;

  const cardTop = y;
  y += padding;
  const rows = input.rows.filter((r) => r.value.trim());
  rows.forEach((row, index) => {
    const lf = row.labelFont;
    if (row.kind === 'detail') {
      if (index > 0) y += padding * 0.5;
      ops.push({ type: 'rule', x1: left, x2: right, y });
      y += padding * 0.5;
      const valueSize = fitSize(row.value, inner, row.valueFont, measure);
      const vf = { ...row.valueFont, size: valueSize };
      const labelWidth = measure(row.label.replace(/\s+/g, ' ').trim(), lf);
      const valueWidth = measure(row.value, vf);
      if (labelWidth + valueWidth + padding <= inner) {
        const base = y + Math.max(lf.size, vf.size) * LINE * 0.8;
        ops.push({ type: 'text', text: row.label.trim(), x: left, y: base, font: lf, align: 'left', role: 'label' });
        ops.push({ type: 'text', text: row.value, x: right, y: base, font: vf, align: 'right', role: 'value' });
        y += Math.max(lf.size, vf.size) * LINE;
      } else {
        const labelLines = wrapText(row.label, inner, lf, measure, 2);
        labelLines.forEach((t, i) => ops.push({ type: 'text', text: t, x: left, y: y + lf.size * LINE * (i + 0.8), font: lf, align: 'left', role: 'label' }));
        y += labelLines.length * lf.size * LINE;
        const valueLines = wrapText(row.value, inner, vf, measure, 2);
        valueLines.forEach((t, i) => ops.push({ type: 'text', text: t, x: left, y: y + vf.size * LINE * (i + 0.8), font: vf, align: 'left', role: 'value' }));
        y += valueLines.length * vf.size * LINE;
      }
    } else {
      if (index > 0) y += padding * 0.75;
      const labelLines = wrapText(row.label, inner, lf, measure, 2);
      labelLines.forEach((t, i) =>
        ops.push({ type: 'text', text: t, x: left, y: y + lf.size * TEXT_LINE * (i + 0.8), font: lf, align: 'left', role: 'label' }),
      );
      y += labelLines.length * lf.size * TEXT_LINE;
      const valueSize = fitSize(row.value, inner, row.valueFont, measure);
      const vf = { ...row.valueFont, size: valueSize };
      const valueLines = wrapText(row.value, inner, vf, measure, 2);
      valueLines.forEach((t, i) => ops.push({ type: 'text', text: t, x: left, y: y + vf.size * LINE * (i + 0.85), font: vf, align: 'left', role: 'value' }));
      y += valueLines.length * vf.size * LINE;
    }
  });
  if (input.note) {
    y += padding * 0.75;
    const nf = input.noteFont;
    const dot = nf.size * 0.5;
    ops.push({ type: 'dot', x: left + dot, y: y + nf.size * 0.7 });
    const noteLines = wrapText(input.note, inner - nf.size, nf, measure, 1);
    ops.push({ type: 'text', text: noteLines[0] ?? '', x: left + nf.size * 1.2, y: y + nf.size, font: nf, align: 'left', role: 'note' });
    y += nf.size * TEXT_LINE;
  }
  y += padding;
  const cardHeight = y - cardTop;

  // Footer under the card, so a shared picture can be traced back.
  const ff = input.textFont;
  const footerBase = y + input.shadow + margin * 0.4 + ff.size;
  const brandWidth = measure(input.brand, { ...ff, weight: 700 });
  ops.push({ type: 'text', text: input.brand, x: cx, y: footerBase, font: { ...ff, weight: 700 }, align: 'left', role: 'footer' });
  const addr = wrapText(input.address, Math.max(cardWidth - brandWidth - ff.size, ff.size * 4), ff, measure, 1);
  ops.push({ type: 'text', text: addr[0] ?? '', x: cx + brandWidth + ff.size, y: footerBase, font: ff, align: 'left', role: 'footer' });

  return {
    width: cardWidth + margin * 2,
    height: footerBase + margin * 0.6,
    card: { x: cx, y: cardTop, w: cardWidth, h: cardHeight },
    ops,
  };
}

// ---- Browser half -------------------------------------------------------------------------------------------------------

const px = (value: string): number => Number.parseFloat(value) || 0;

function fontOf(el: Element): Font {
  const cs = getComputedStyle(el);
  return { family: cs.fontFamily, weight: cs.fontWeight, size: px(cs.fontSize) };
}
const fontString = (f: Font) => `${f.weight} ${f.size}px ${f.family}`;

export interface ResultSource {
  card: HTMLElement;
  title: string;
  address: string;
}

/** What the picture says, for the text alternative: the same strings the card shows. */
export function describeRows(title: string, rows: { label: string; value: string }[]): string {
  return `Result image for ${title}. ${rows.map((r) => `${r.label}: ${r.value}`).join('. ')}.`;
}

export function readResultCard(source: ResultSource): { input: CardInput; rows: { label: string; value: string }[] } {
  const { card } = source;
  const cs = getComputedStyle(card);
  const rows: CardRow[] = [];
  card.querySelectorAll<HTMLElement>('dl > div').forEach((div) => {
    const dt = div.querySelector('dt');
    const dd = div.querySelector('dd');
    const value = dd?.textContent?.trim() ?? '';
    if (!dt || !dd || !value) return;
    rows.push({
      label: dt.textContent?.trim() ?? '',
      value,
      kind: div.classList.contains('border-t') ? 'detail' : 'headline',
      labelFont: fontOf(dt),
      valueFont: fontOf(dd),
    });
  });
  const noteEl = card.querySelector('.result-exact');
  const root = getComputedStyle(document.documentElement);
  const shadow = px((cs.boxShadow.match(/(-?[\d.]+)px/) ?? [])[1] ?? '0');
  const body = fontOf(document.body);
  return {
    rows: rows.map((r) => ({ label: r.label, value: r.value })),
    input: {
      title: source.title,
      rows,
      note: noteEl?.textContent?.trim() ?? '',
      address: source.address,
      brand: 'Opus Calculator',
      cardWidth: Math.min(Math.max(card.getBoundingClientRect().width, 360), 720),
      padding: px(cs.paddingLeft),
      margin: Math.max(px(root.getPropertyValue('--space-6')) || 0, shadow * 4),
      shadow,
      textFont: { family: body.family, weight: 500, size: Math.max(body.size - 1, 12) },
      noteFont: noteEl ? fontOf(noteEl) : { ...body, size: 12, weight: 700 },
    },
  };
}

export interface DrawnImage {
  canvas: HTMLCanvasElement;
  description: string;
}

/** Paints the card into `canvas`: the page's own panel (gradient, outline, hard shadow, fonts), on the page's own ground colour. */
export async function drawResultImage(canvas: HTMLCanvasElement, source: ResultSource): Promise<string> {
  const { input, rows } = readResultCard(source);
  const fonts = new Set<string>();
  for (const r of input.rows) {
    fonts.add(fontString(r.labelFont));
    fonts.add(fontString(r.valueFont));
  }
  fonts.add(fontString(input.textFont));
  fonts.add(fontString({ ...input.textFont, weight: 700 }));
  fonts.add(fontString(input.noteFont));
  try {
    await Promise.all([...fonts].map((f) => document.fonts.load(f)));
    await document.fonts.ready;
  } catch {
    /* fall back to the system font in the stack */
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  const measure: Measure = (text, font) => {
    ctx.font = fontString(font);
    return ctx.measureText(text).width;
  };
  const layout = layoutResultImage(input, measure);

  const scale = 2;
  canvas.width = Math.ceil(layout.width * scale);
  canvas.height = Math.ceil(layout.height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(name).trim();
  const cardCs = getComputedStyle(source.card);
  const radius = px(cardCs.borderTopLeftRadius);
  const border = px(cardCs.borderTopWidth);
  const from = token('--color-hero-from');
  const to = token('--color-hero-to');
  const fg = token('--color-hero-fg');
  const outline = token('--color-border-strong');

  // The ground: the page's own colour, so it looks right on any chat background.
  ctx.fillStyle = token('--color-bg') || cardCs.backgroundColor;
  ctx.fillRect(0, 0, layout.width, layout.height);

  const { x, y, w, h } = layout.card;
  const rr = (dx: number, dy: number, inset = 0) => {
    ctx.beginPath();
    ctx.roundRect(x + dx + inset, y + dy + inset, w - inset * 2, h - inset * 2, Math.max(radius - inset, 0));
  };
  ctx.fillStyle = outline;
  rr(input.shadow, input.shadow);
  ctx.fill();
  // 160deg CSS gradient: direction vector from the angle, spanning the card.
  const angle = (160 * Math.PI) / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const gradient = ctx.createLinearGradient(x + w / 2 - dx * half, y + h / 2 - dy * half, x + w / 2 + dx * half, y + h / 2 + dy * half);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  ctx.fillStyle = gradient;
  rr(0, 0);
  ctx.fill();
  ctx.lineWidth = border;
  ctx.strokeStyle = outline;
  rr(0, 0, border / 2);
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  for (const op of layout.ops) {
    if (op.type === 'rule') {
      ctx.save();
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.4;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(op.x1, op.y);
      ctx.lineTo(op.x2, op.y);
      ctx.stroke();
      ctx.restore();
    } else if (op.type === 'dot') {
      ctx.fillStyle = token('--color-pop-mint');
      ctx.beginPath();
      ctx.arc(op.x, op.y, input.noteFont.size * 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.font = fontString(op.font);
      ctx.textAlign = op.align;
      ctx.globalAlpha = op.role === 'label' ? 0.88 : 1;
      ctx.fillStyle = op.role === 'caption' ? token('--color-fg') : op.role === 'footer' ? token('--color-muted') : fg;
      if (op.role === 'value' && op.font.family.includes('Bricolage')) ctx.fontKerning = 'normal';
      ctx.fillText(op.text, op.x, op.y);
      ctx.globalAlpha = 1;
    }
  }
  return describeRows(source.title, rows);
}
