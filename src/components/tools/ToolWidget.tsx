import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';
import { cn } from '../../lib/utils';
import { defaultValues, liveContext, runTool } from '../../tools/engine';
import { MAX_FILE_BYTES, MAX_FILES, MAX_PIXEL_SIDE, MAX_TOTAL_BYTES, encodeFile, encodePixels } from '../../tools/file-value';
import { loadTool } from '../../tools/loader';
import type { Block, ToolField, ToolGroup, ToolSpec, Values } from '../../tools/types';

/** What the page hands to the island: only plain data, so it serialises. The tool's run() is loaded in the browser. */
export interface ToolWidgetSpec {
  slug: string;
  group: ToolGroup;
  fields: ToolField[];
  regenerate: boolean;
  /** For a tool that ticks: how often it updates and its buttons (labels only; the code loads with the tool). */
  clock?: { every: number; actions: { id: string; label: string }[] };
  /** The result rendered at build time (also what the server HTML shows). */
  initial: Block[];
}

function useCopy() {
  const [done, setDone] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const copy = useCallback(async (value: string, label = 'Copied') => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(label);
    } catch {
      setDone('Copy failed: select the text and copy it yourself');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(''), 2000);
  }, []);
  return { done, copy };
}

function download(name: string, type: string, value: string): void {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Turns "a-b:1;c:2" into a React style object, so the preview is styled in the server HTML as well. */
function styleOf(css: string): React.CSSProperties {
  const out: Record<string, string> = {};
  for (const part of css.split(';')) {
    const k = part.indexOf(':');
    if (k < 1) continue;
    const name = part
      .slice(0, k)
      .trim()
      .replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase());
    out[name] = part.slice(k + 1).trim();
  }
  return out as React.CSSProperties;
}

function CssPreview({ css, text }: { css: string; text?: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex min-h-32 items-center justify-center rounded-md border-2 border-border-strong p-4 text-center font-bold"
      style={styleOf(css)}
    >
      {text}
    </div>
  );
}

/** A picture a tool made from pixels: drawn on a canvas that stays on this page, and saved as a PNG on request. Nothing is uploaded. */
function PixelsBlock({ block }: { block: Extract<Block, { kind: 'pixels' }> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    c.width = block.width;
    c.height = block.height;
    // A copy, so the canvas never holds the tool's own array.
    ctx.putImageData(new ImageData(new Uint8ClampedArray(block.data), block.width, block.height), 0, 0);
  }, [block]);
  const save = () =>
    canvas.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = block.download?.name ?? 'picture.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  return (
    <div className="sticker p-4">
      <canvas ref={canvas} role="img" aria-label={block.alt} className="mx-auto h-auto max-h-96 max-w-full" />
      {block.download && (
        <button type="button" className="pop-btn pop-btn--plain mt-3" onClick={save}>
          Download PNG
        </button>
      )}
    </div>
  );
}

function BlockView({ block, copy }: { block: Block; copy: (v: string, l?: string) => void }) {
  switch (block.kind) {
    case 'stats':
      return (
        <dl className="result-card grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {block.items.map((i) => (
            <div key={i.label}>
              <dt className="result-muted text-sm font-medium">{i.label}</dt>
              <dd className="result-value text-2xl sm:text-3xl">{i.value}</dd>
            </div>
          ))}
        </dl>
      );
    case 'display':
      return (
        <div className="result-card text-center">
          <p className="result-muted text-sm font-medium">{block.label}</p>
          <p className="result-value text-4xl tabular-nums">{block.value}</p>
          {block.note && <p className="result-muted mt-1 text-sm">{block.note}</p>}
        </div>
      );
    case 'text':
      return (
        <div className="sticker p-4">
          {block.label && <p className="mb-2 text-sm font-medium">{block.label}</p>}
          <textarea
            readOnly
            aria-label={block.label ?? 'Result'}
            value={block.value}
            rows={Math.min(14, Math.max(block.rows ?? 4, Math.min(14, block.value.split('\n').length)))}
            className={cn('w-full resize-y rounded-sm border border-border-strong bg-bg p-3 text-base text-fg', block.mono && 'font-mono text-sm')}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {block.copy !== false && (
              <button type="button" className="pop-btn pop-btn--plain" onClick={() => copy(block.value)}>
                Copy
              </button>
            )}
            {block.download && (
              <button type="button" className="pop-btn pop-btn--plain" onClick={() => download(block.download!.name, block.download!.type, block.value)}>
                Download
              </button>
            )}
          </div>
        </div>
      );
    case 'list':
      return (
        <div className="sticker p-4">
          {block.label && <p className="mb-2 text-sm font-medium">{block.label}</p>}
          <ul className="space-y-1">
            {block.items.map((x, i) => (
              <li key={i} className="font-mono text-sm break-all">
                {x}
              </li>
            ))}
          </ul>
          {block.copy !== false && block.items.length > 0 && (
            <button type="button" className="pop-btn pop-btn--plain mt-3" onClick={() => copy(block.items.join('\n'))}>
              Copy all
            </button>
          )}
        </div>
      );
    case 'table':
      return (
        <div tabIndex={0} role="region" aria-label={block.caption ?? 'Result table'} className="sticker overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-accent-soft">
              <tr>
                {block.head.map((h) => (
                  <th key={h} scope="col" className="p-2 font-semibold sm:p-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {block.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j} className="p-2 tabular-nums sm:p-3">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'swatch':
      return (
        <div className="sticker flex items-center gap-4 p-4">
          <span aria-hidden="true" className="size-14 shrink-0 rounded-md border-2 border-border-strong" style={{ background: block.color }} />
          <div>
            <p className="font-mono text-lg font-bold">{block.color}</p>
            {block.label && <p className="text-sm text-muted">{block.label}</p>}
          </div>
          <button type="button" className="pop-btn pop-btn--plain ml-auto" onClick={() => copy(block.color)}>
            Copy
          </button>
        </div>
      );
    case 'preview':
      return (
        <div className="sticker p-4">
          {block.label && <p className="mb-2 text-sm font-medium">{block.label}</p>}
          <CssPreview css={block.css} text={block.text} />
        </div>
      );
    case 'image':
      return (
        <div className="sticker p-4">
          <img src={block.src} alt={block.alt} className="mx-auto max-h-96 max-w-full" />
          {block.download && (
            <a href={block.src} download={block.download.name} className="pop-btn pop-btn--plain mt-3">
              Download
            </a>
          )}
        </div>
      );
    case 'pixels':
      return <PixelsBlock block={block} />;
    case 'message':
      return (
        <p
          role={block.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'rounded-md border-2 px-4 py-3 text-sm font-medium',
            block.tone === 'error'
              ? 'border-danger bg-danger-soft text-fg'
              : block.tone === 'ok'
                ? 'border-border-strong bg-accent-soft'
                : 'border-border bg-card',
          )}
        >
          {block.text}
        </p>
      );
  }
}

/** A file picker. The file is read on this device into a string (see file-value.ts) and never uploaded. */
function FileField({ id, field, value, onChange }: { id: string; field: ToolField; value: string; onChange: (v: string) => void }) {
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const noteId = `${id}-note`;
  return (
    <div className="mt-1">
      <input
        // A new key when the value is cleared (Reset, Remove) makes the browser forget the file it was showing.
        key={value === '' ? 'none' : 'chosen'}
        id={id}
        name={field.name}
        type="file"
        accept={field.accept}
        multiple={field.multiple}
        aria-describedby={noteId}
        onChange={(e) => {
          if (field.multiple) {
            const picked = Array.from(e.target.files ?? []);
            if (!picked.length) return;
            const total = picked.reduce((s, x) => s + x.size, 0);
            const tooBig = picked.find((x) => x.size > MAX_FILE_BYTES);
            const fail = (why: string) => {
              setError(why);
              setName('');
              onChange('');
              e.target.value = '';
            };
            if (picked.length > MAX_FILES) return fail(`You chose ${picked.length} files. This tool reads up to ${MAX_FILES} at a time.`);
            if (tooBig)
              return fail(`${tooBig.name} is ${(tooBig.size / 1048576).toFixed(1)} MB. This tool reads files up to ${MAX_FILE_BYTES / 1048576} MB each.`);
            if (total > MAX_TOTAL_BYTES)
              return fail(`Those files add up to ${(total / 1048576).toFixed(1)} MB. This tool reads up to ${MAX_TOTAL_BYTES / 1048576} MB together.`);
            setError('');
            setName(picked.length === 1 ? picked[0].name : `${picked.length} files`);
            Promise.all(picked.map((x) => x.arrayBuffer().then((buf) => encodeFile(x.name, x.type, new Uint8Array(buf))))).then(
              (all) => onChange(all.join('\n')),
              () => setError('Those files could not be read.'),
            );
            return;
          }
          const file = e.target.files?.[0];
          if (!file) return;
          if (file.size > MAX_FILE_BYTES) {
            setError(`That file is ${(file.size / 1048576).toFixed(1)} MB. This tool reads files up to ${MAX_FILE_BYTES / 1048576} MB.`);
            setName('');
            onChange('');
            e.target.value = '';
            return;
          }
          setError('');
          setName(file.name);
          file.arrayBuffer().then(
            async (buf) => {
              const base = encodeFile(file.name, file.type, new Uint8Array(buf));
              if (!field.pixels) return onChange(base);
              try {
                // The browser decodes the picture; it is drawn at reduced size on a canvas that never reaches the page.
                const bmp = await createImageBitmap(file);
                const side = Math.min(1024, field.pixelSide ?? MAX_PIXEL_SIDE);
                const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
                const w = Math.max(1, Math.round(bmp.width * scale));
                const h = Math.max(1, Math.round(bmp.height * scale));
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (!ctx) throw new Error('no canvas');
                ctx.drawImage(bmp, 0, 0, w, h);
                bmp.close();
                onChange(encodePixels(base, w, h, ctx.getImageData(0, 0, w, h).data));
              } catch {
                setError('That file is not a picture this browser can read. Try a PNG, JPEG, WebP or GIF.');
                setName('');
                onChange('');
              }
            },
            () => setError('That file could not be read.'),
          );
        }}
        className="block w-full text-sm text-fg file:mr-3 file:rounded-sm file:border file:border-border-strong file:bg-card file:px-3 file:py-2 file:text-fg"
      />
      <p id={noteId} role={error ? 'alert' : undefined} className={cn('mt-1 text-sm', error ? 'text-danger' : 'text-muted')}>
        {error || (value ? `Reading ${name || 'the file'} on your device. Nothing is uploaded.` : 'The file is read on your device. Nothing is uploaded.')}
      </p>
      {value !== '' && (
        <button type="button" className="pop-btn pop-btn--plain mt-2" onClick={() => onChange('')}>
          {field.multiple ? 'Remove files' : 'Remove file'}
        </button>
      )}
    </div>
  );
}

function FieldView({ field, value, onChange }: { field: ToolField; value: string; onChange: (v: string) => void }) {
  const id = useId();
  // State a clock tool keeps between ticks: not a control, so nothing is drawn.
  if (field.type === 'hidden') return null;
  const common = { id, name: field.name };
  if (field.type === 'checkbox') {
    return (
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={value === 'true'}
          onChange={(e) => onChange(String(e.target.checked))}
          className="size-5 accent-accent"
          {...{ name: field.name }}
        />
        {field.label}
      </label>
    );
  }
  return (
    <div>
      <Label htmlFor={id}>{field.label}</Label>
      {field.type === 'textarea' ? (
        <textarea
          {...common}
          value={value}
          rows={field.rows ?? 6}
          placeholder={field.placeholder}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'mt-1 w-full resize-y rounded-sm border border-border-strong bg-transparent p-3 text-base text-fg placeholder:text-muted',
            field.mono && 'font-mono text-sm',
          )}
        />
      ) : field.type === 'select' ? (
        <Select {...common} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1">
          {field.options?.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      ) : field.type === 'range' ? (
        <div className="mt-1 flex items-center gap-3">
          <input
            {...common}
            type="range"
            min={field.min}
            max={field.max}
            step={field.step}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full accent-accent"
          />
          <output htmlFor={id} className="w-12 text-right text-sm tabular-nums">
            {value}
          </output>
        </div>
      ) : field.type === 'file' ? (
        <FileField id={id} field={field} value={value} onChange={onChange} />
      ) : field.type === 'color' ? (
        <div className="mt-1 flex items-center gap-2">
          <input
            {...common}
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 w-14 rounded-sm border border-border-strong bg-transparent"
          />
          <Input aria-label={`${field.label} as text`} value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" />
        </div>
      ) : (
        <Input
          {...common}
          type={field.type}
          value={value}
          min={field.min}
          max={field.max}
          step={field.step ?? (field.type === 'number' ? 'any' : undefined)}
          placeholder={field.placeholder}
          inputMode={field.type === 'number' ? 'decimal' : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={cn('mt-1', field.mono && 'font-mono')}
        />
      )}
      {field.hint && <p className="mt-1 text-sm text-muted">{field.hint}</p>}
    </div>
  );
}

export default function ToolWidget({ spec }: { spec: ToolWidgetSpec }) {
  const [values, setValues] = useState<Values>(() => defaultValues(spec.fields));
  const [round, setRound] = useState(0);
  const [tool, setTool] = useState<ToolSpec | null>(null);
  const [blocks, setBlocks] = useState<Block[]>(spec.initial);
  const [loadError, setLoadError] = useState('');
  // The moment the display is for. It moves only on a clock tool, and only while that tool says it is active.
  const [now, setNow] = useState(() => Date.now());
  const { done, copy } = useCopy();

  useEffect(() => {
    let live = true;
    loadTool(spec.slug, spec.group).then(
      (t) => live && setTool(t),
      (e: unknown) => live && setLoadError(e instanceof Error ? e.message : 'The tool could not load.'),
    );
    return () => {
      live = false;
    };
  }, [spec.slug, spec.group]);

  // Recompute with live randomness and time once the tool code has loaded, and on every change.
  useEffect(() => {
    if (!tool) return;
    const ctx = liveContext(round);
    setBlocks(runTool(tool, values, tool.clock ? { ...ctx, now: new Date(now) } : ctx));
  }, [tool, values, round, now]);

  // Tick while the tool says its display is moving. The time shown comes from the clock, not from counting ticks, so a throttled
  // background tab is still right the moment it wakes. One last update runs when the tool turns inactive (a timer reaching zero).
  const clock = tool?.clock;
  useEffect(() => {
    if (!clock || !clock.active(values, new Date())) return;
    const id = setInterval(() => {
      const n = new Date();
      const running = clock.active(values, n);
      if (!running || !document.hidden) setNow(n.getTime());
      if (!running) clearInterval(id);
    }, clock.every);
    const wake = () => setNow(Date.now());
    document.addEventListener('visibilitychange', wake);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [clock, values]);

  const set = useCallback((name: string, v: string) => {
    setNow(Date.now());
    setValues((cur) => ({ ...cur, [name]: v }));
  }, []);
  const act = useCallback(
    (id: string) => {
      const action = clock?.actions.find((a) => a.id === id);
      const n = new Date();
      if (!action || action.disabled?.(values, n)) return;
      setNow(n.getTime());
      setValues(action.apply(values, n));
    },
    [clock, values],
  );
  const said = clock?.announce ? clock.announce(values, new Date(now)) : '';
  const reset = useCallback(() => {
    setValues(defaultValues(spec.fields));
    setRound(0);
  }, [spec.fields]);
  const changed = useMemo(() => spec.fields.some((f) => values[f.name] !== f.default), [spec.fields, values]);

  return (
    <div id="tool" className="space-y-5">
      <form className="sticker space-y-4 p-4 sm:p-5" onSubmit={(e) => e.preventDefault()} aria-label="Tool settings">
        {spec.fields.map((field) => (
          <FieldView key={field.name} field={field} value={values[field.name] ?? field.default} onChange={(v) => set(field.name, v)} />
        ))}
        <div className="flex flex-wrap gap-2">
          {spec.regenerate && (
            <button type="button" className="pop-btn" onClick={() => setRound((r) => r + 1)}>
              Generate again
            </button>
          )}
          {spec.clock?.actions.map((a) => {
            // aria-disabled, not disabled: the button the visitor just pressed keeps keyboard focus when it stops applying.
            const off = !clock || Boolean(clock.actions.find((x) => x.id === a.id)?.disabled?.(values, new Date(now)));
            return (
              <button key={a.id} type="button" className={cn('pop-btn', off && 'opacity-50')} aria-disabled={off} onClick={() => act(a.id)}>
                {a.label}
              </button>
            );
          })}
          <button type="button" className="pop-btn pop-btn--plain" onClick={reset} disabled={!changed && round === 0}>
            Clear changes
          </button>
        </div>
        {loadError && (
          <p role="alert" className="text-sm text-danger">
            {loadError}
          </p>
        )}
      </form>
      {/* A ticking result must not be read out every tick, so a clock tool's result area is silent and `said` below announces events. */}
      <div className="space-y-4" aria-live={spec.clock ? 'off' : 'polite'}>
        {blocks.map((b, i) => (
          <BlockView key={`${b.kind}-${i}`} block={b} copy={copy} />
        ))}
      </div>
      <p role="status" className="sr-only">
        {done}
      </p>
      {spec.clock && (
        <p role="status" className="sr-only">
          {said}
        </p>
      )}
      {done && (
        <p
          aria-hidden="true"
          className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-border-strong bg-pop-sun px-4 py-2 text-sm font-bold text-ink shadow-md"
        >
          {done}
        </p>
      )}
      <p className="text-sm text-muted">Runs in your browser. Nothing you type is uploaded or stored.</p>
    </div>
  );
}
