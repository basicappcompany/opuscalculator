import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';
import { cn } from '../../lib/utils';
import { defaultValues, liveContext, runTool } from '../../tools/engine';
import { MAX_FILE_BYTES, encodeFile } from '../../tools/file-value';
import { loadTool } from '../../tools/loader';
import type { Block, ToolField, ToolGroup, ToolSpec, Values } from '../../tools/types';

/** What the page hands to the island: only plain data, so it serialises. The tool's run() is loaded in the browser. */
export interface ToolWidgetSpec {
  slug: string;
  group: ToolGroup;
  fields: ToolField[];
  regenerate: boolean;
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
        aria-describedby={noteId}
        onChange={(e) => {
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
            (buf) => onChange(encodeFile(file.name, file.type, new Uint8Array(buf))),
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
          Remove file
        </button>
      )}
    </div>
  );
}

function FieldView({ field, value, onChange }: { field: ToolField; value: string; onChange: (v: string) => void }) {
  const id = useId();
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
    if (tool) setBlocks(runTool(tool, values, liveContext(round)));
  }, [tool, values, round]);

  const set = useCallback((name: string, v: string) => setValues((cur) => ({ ...cur, [name]: v })), []);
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
      <div className="space-y-4" aria-live="polite">
        {blocks.map((b, i) => (
          <BlockView key={`${b.kind}-${i}`} block={b} copy={copy} />
        ))}
      </div>
      <p role="status" className="sr-only">
        {done}
      </p>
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
