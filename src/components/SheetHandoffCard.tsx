import { USERS } from '../data';
import { useStore } from '../store';
import type { SheetColumnMeta, SheetDoc } from '../lib/sheetDoc';
import { NumberInput } from './inputs';

const EDIT_TEXT =
  'w-full rounded-md border border-emerald-300 bg-emerald-50/70 px-1.5 py-1 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none';
const EDIT_NUM =
  'w-full rounded-md border border-emerald-300 bg-emerald-50/70 px-1.5 py-1 text-right font-mono tabular-nums text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none';
const READONLY =
  'w-full rounded-md border border-slate-200 bg-slate-100 px-1.5 py-1 text-right font-mono tabular-nums text-xs font-semibold text-emerald-800 cursor-default';

const COMPUTED = new Set(['total', 'rate']);

/** "2024 › টাকা": the first part is the column heading, the rest are its nested
 *  headings, read from the heading rows above the table in the sheet. */
function LabelPath({ label }: { label: string }) {
  const parts = label.split(' › ');
  return (
    <>
      {parts[0]}
      {parts.slice(1).map((p, i) => (
        <span key={`${p}-${i}`} className="text-slate-600 text-[11px] font-normal">
          <span className="mx-0.5 text-slate-400">›</span>
          {p}
        </span>
      ))}
    </>
  );
}

/** One assigned sheet row (all rows of its merged block) as an editable form. */
function RowBlock({
  doc,
  rowIndex,
  cols,
}: {
  doc: SheetDoc;
  rowIndex: number;
  cols: SheetColumnMeta[];
}) {
  const { actions } = useStore();
  const row = doc.rows.find((r) => r.index === rowIndex);

  // A report row spans several sheet rows (one per year) through vertical merges.
  const height = Math.max(
    1,
    doc.merges
      .filter((m) => m.r1 === rowIndex && m.c1 <= 3)
      .reduce((max, m) => Math.max(max, m.r2 - m.r1 + 1), 1),
  );
  const blockRows = Array.from({ length: height }, (_, i) => rowIndex + i);

  /** true when this cell is hidden under a merge that starts in the block above. */
  const spansDown = (r: number, c: number): boolean =>
    r > rowIndex && doc.merges.some((m) => m.c1 <= c && c <= m.c2 && m.r1 <= rowIndex && r <= m.r2);

  /** in a merged report block the top row owns A–D and the row totals; the
   *  per-year cells only exist on the year rows. A plain (inserted) row uses
   *  every assigned column. */
  const cellBelongs = (r: number, c: number): boolean => {
    if (spansDown(r, c)) return false;
    if (height === 1 || r !== rowIndex) return true;
    if (doc.merges.some((m) => m.r1 === r && m.r2 > r && m.c1 <= c && c <= m.c2)) return true;
    if (doc.cellRefs[`${r},${c}`]) return true;
    return String(doc.values[r]?.[c] ?? '').trim() !== '';
  };

  const rowLabel = (r: number): string => {
    const v = doc.values[r] ?? [];
    const text = String(v[4] ?? '').trim() || String(v[0] ?? '').trim();
    return text || `সারি ${r + 1}`;
  };

  return (
    <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/30 p-2">
      <p className="text-[11px] font-semibold text-emerald-900">
        {row?.label ?? `সারি ${rowIndex + 1}`}
        <span className="ml-1 font-normal text-slate-400">
          · sheet row {rowIndex + 1}
          {height > 1 ? `–${rowIndex + height}` : ''}
        </span>
      </p>
      <div className="space-y-2">
        {blockRows.map((r) => {
          const visible = cols.filter((c) => cellBelongs(r, c.index));
          if (!visible.length) return null;
          return (
            <div key={r} className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2">
              <p className="text-[11px] font-semibold text-emerald-900">
                {height > 1 ? rowLabel(r) : 'সারির ঘরগুলো'}
                <span className="ml-1 font-normal text-slate-400">· sheet row {r + 1}</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {visible.map((c) => {
                  const value = doc.values[r]?.[c.index];
                  const field = doc.columnFields[c.index];
                  const computed = !!field && COMPUTED.has(field);
                  return (
                    <label key={c.index} className="block space-y-1 text-xs">
                      <span className="text-slate-700 font-medium">
                        <LabelPath label={c.label} />{' '}
                        <span className="text-slate-400">
                          ({computed ? 'auto' : c.numeric ? 'number' : 'text'})
                        </span>
                      </span>
                      {computed ? (
                        <input type="text" readOnly tabIndex={-1} value={String(value ?? '')} className={READONLY} />
                      ) : c.numeric ? (
                        <NumberInput
                          step={0.01}
                          value={Number(value ?? 0)}
                          onCommit={(n) => actions.setSheetCell(r, c.index, n)}
                          className={EDIT_NUM}
                        />
                      ) : (
                        <input
                          type="text"
                          value={String(value ?? '')}
                          onChange={(e) => actions.setSheetCell(r, c.index, e.target.value)}
                          className={EDIT_TEXT}
                        />
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The generic Case D form: whatever sheet rows + columns were assigned in Case A
 * (one or many rows), rendered straight from the live sheet and written back
 * into it.
 */
export function SheetHandoffCard() {
  const { state } = useStore();
  const doc = state.sheet;
  const a = state.assignment;
  if (!doc || !a) return null;

  const person = USERS.find((u) => u.id === a.userId);
  const rows = a.sheetRows.filter((r) => doc.rows.some((x) => x.index === r));
  const assigned = doc.columns.filter((c) => a.cols.includes(c.index));

  return (
    <div className="bg-white border border-emerald-300 shadow-sm rounded-xl p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">
          শীট থেকে বরাদ্দ — {rows.length === 1 ? '১ সারি' : `${rows.length} সারি`}
        </h3>
        <p className="text-[11px] text-slate-600">
          <span className="font-semibold text-emerald-800">{person?.name ?? 'এই ব্যক্তি'}</span> ·{' '}
          {assigned.length} কলাম · সারি {rows.map((r) => r + 1).join(', ') || '—'}
        </p>
      </div>

      {assigned.length === 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
          Case A-তে এই সারির জন্য কোনো কলাম tick করা হয়নি — উপরের বারে কলাম বেছে “Assign &amp; open Case
          D” চাপুন।
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
          Case A-তে অন্তত একটি সারি tick করে “Assign &amp; open Case D” চাপুন।
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <RowBlock key={r} doc={doc} rowIndex={r} cols={assigned} />
          ))}
        </div>
      )}

      <p className="text-[11px] text-slate-500">
        এখানে যা লিখছেন তা সাথে সাথে Case A-এর লাইভ শীটে (একই সারি, একই কলাম) বসে যাচ্ছে। একাধিক সারি
        বাছা থাকলে সবগুলোই একসাথে এখানে দেখা যাবে। নতুন কলাম যোগ করলে সেটিও Case A-তে tick করে এখানে আনা
        যাবে।
      </p>
    </div>
  );
}
