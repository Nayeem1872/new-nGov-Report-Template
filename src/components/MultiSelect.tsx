import { useEffect, useRef, useState } from 'react';

export interface MultiOption {
  value: number;
  label: string;
  hint?: string;
  tag?: string;
}

export interface MultiAction {
  label: string;
  onClick: () => void;
}

/**
 * A compact `select`-style control: the trigger holds a one-line summary and the
 * options open in a dropdown panel with checkboxes, so several rows/columns can
 * be picked without pushing the whole list into the page layout.
 */
export function MultiSelect({
  title,
  summary,
  options,
  selected,
  onToggle,
  onAll,
  onNone,
  actions = [],
  searchable = false,
  footer,
}: {
  title: string;
  summary: string;
  options: MultiOption[];
  selected: number[];
  onToggle: (value: number) => void;
  onAll: () => void;
  onNone: () => void;
  actions?: MultiAction[];
  searchable?: boolean;
  footer?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const shown = q
    ? options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(q))
    : options;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={title}
        className={
          open
            ? 'flex w-full items-center gap-1.5 rounded-md border border-emerald-600 bg-white px-2 py-1 text-left text-[11px] shadow-sm'
            : 'flex w-full items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2 py-1 text-left text-[11px] hover:border-emerald-400'
        }
      >
        <span className="shrink-0 font-semibold text-slate-600">{title}</span>
        <span className="truncate font-semibold text-emerald-900">{summary}</span>
        <span className="ml-auto shrink-0 rounded bg-emerald-100 px-1 font-mono text-[10px] font-semibold text-emerald-800">
          {selected.length} / {options.length}
        </span>
        <span className="shrink-0 text-[10px] text-slate-500">{open ? '▴' : '▾'}</span>
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-1 w-[min(28rem,92vw)] overflow-hidden rounded-lg border border-emerald-300 bg-white shadow-xl">
          <div className="flex flex-wrap items-center gap-1 border-b border-emerald-100 bg-emerald-50 px-2 py-1.5">
            <button
              type="button"
              onClick={onAll}
              className="rounded border border-emerald-300 bg-white px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
            >
              সব
            </button>
            <button
              type="button"
              onClick={onNone}
              className="rounded border border-emerald-300 bg-white px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
            >
              কিছুই না
            </button>
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={a.onClick}
                className="rounded border border-emerald-300 bg-white px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
              >
                {a.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="ml-auto rounded px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
            >
              বন্ধ ✕
            </button>
          </div>

          {searchable && (
            <div className="border-b border-slate-100 px-2 py-1.5">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="খুঁজুন…"
                className="w-full rounded border border-slate-300 px-2 py-1 text-[11px] text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          )}

          <div role="listbox" aria-multiselectable="true" className="max-h-64 overflow-y-auto p-1">
            {shown.length === 0 ? (
              <p className="px-2 py-3 text-[11px] text-slate-500">কিছু পাওয়া যায়নি।</p>
            ) : (
              shown.map((o) => {
                const on = selected.includes(o.value);
                return (
                  <label
                    key={o.value}
                    className={
                      on
                        ? 'flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-[11px] font-medium text-emerald-900 hover:bg-emerald-50'
                        : 'flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50'
                    }
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => onToggle(o.value)}
                      className="accent-emerald-600"
                    />
                    <span className="truncate">{o.label}</span>
                    {o.tag && (
                      <span className="ml-auto shrink-0 text-[10px] text-slate-400">{o.tag}</span>
                    )}
                    {o.hint && <span className="shrink-0 text-[10px] text-slate-400">{o.hint}</span>}
                  </label>
                );
              })
            )}
          </div>

          {footer && (
            <p className="border-t border-slate-100 bg-slate-50 px-2 py-1.5 text-[10px] leading-snug text-slate-500">
              {footer}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
