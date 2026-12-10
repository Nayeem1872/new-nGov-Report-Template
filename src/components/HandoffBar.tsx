import { USERS } from '../data';
import { shortLabel } from '../lib/format';
import { addSheetColumn, addSheetRow } from '../lib/sheetCommands';
import { colLetter } from '../lib/sheetDoc';
import { useStore } from '../store';
import { MultiSelect } from './MultiSelect';

const CHIP =
  'rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 whitespace-nowrap';

/** "6–8, 11" from a list of positions. */
function span(values: number[], fmt: (n: number) => string): string {
  const list = [...values].sort((a, b) => a - b);
  const out: string[] = [];
  let i = 0;
  while (i < list.length) {
    let j = i;
    while (j + 1 < list.length && list[j + 1] === list[j] + 1) j += 1;
    out.push(j - i >= 1 ? `${fmt(list[i])}–${fmt(list[j])}` : fmt(list[i]));
    i = j + 1;
  }
  return out.join(', ');
}

/**
 * Case A -> Case D handoff, driven by the live sheet: every row and column that
 * exists in the sheet (including ones the user just inserted) is assignable, and
 * both pickers are dropdown multi-selects so many rows/columns go to the same
 * person at once. Everything sits in two thin lines so the sheet keeps the page.
 */
export function HandoffBar() {
  const { state, actions } = useStore();
  const doc = state.sheet;

  if (!doc) {
    return (
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-[11px] text-emerald-900">
        শীট লোড হচ্ছে — তারপর সারি ও কলাম বেছে যে কাউকে দিতে পারবেন।
      </div>
    );
  }

  const a = state.assignment ?? {
    userId: state.branch.userId,
    sheetRows: [] as number[],
    cols: [] as number[],
  };
  const picked = doc.rows.filter((r) => a.sheetRows.includes(r.index));
  const chosen = doc.columns.filter((c) => a.cols.includes(c.index));
  const numericCols = doc.columns.filter((c) => c.numeric && c.fillRate >= 0.5).map((c) => c.index);
  const ready = picked.length > 0 && chosen.length > 0;

  const toggleCol = (index: number) =>
    actions.setAssignment({
      cols: a.cols.includes(index)
        ? a.cols.filter((x) => x !== index)
        : [...a.cols, index].sort((x, y) => x - y),
    });

  const toggleRow = (index: number) =>
    actions.setAssignment({
      sheetRows: a.sheetRows.includes(index)
        ? a.sheetRows.filter((x) => x !== index)
        : [...a.sheetRows, index].sort((x, y) => x - y),
    });

  const rowSummary =
    picked.length === 1 ? picked[0].label : picked.length ? `${picked.length}টি সারি` : 'সারি বাছুন';
  const colSummary =
    chosen.length === 0
      ? 'কলাম বাছুন'
      : chosen.length <= 2
        ? chosen.map((c) => shortLabel(c.label)).join(' · ')
        : `${chosen.length}টি কলাম`;

  const fullText =
    (picked.length ? picked.map((r) => r.label).join(' · ') : 'কোনো সারি বাছা হয়নি') +
    ' → ' +
    (chosen.length ? chosen.map((c) => c.label).join(' · ') : 'কোনো কলাম বাছা হয়নি');

  return (
    <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1.5 space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="font-semibold text-emerald-950 whitespace-nowrap">Case A → Case D</span>
        <select
          value={a.userId}
          onChange={(e) => actions.setAssignment({ userId: e.target.value })}
          title={'কে এই সারিগুলো লিখবেন — ' + (USERS.find((u) => u.id === a.userId)?.branch ?? '')}
          className="h-7 max-w-full rounded-md border border-emerald-300 bg-white px-1.5 text-[11px] text-slate-900"
        >
          {USERS.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} — {u.role}
            </option>
          ))}
        </select>
        <span className={CHIP} title={'বাছা: ' + fullText}>
          {picked.length} সারি · {chosen.length} কলাম
        </span>
        <button
          type="button"
          onClick={actions.sendToCaseD}
          disabled={!ready}
          title={ready ? 'বাছা সারি ও কলাম নিয়ে Case D খুলুন' : 'আগে অন্তত একটি সারি ও একটি কলাম বাছুন'}
          className="px-2.5 py-1 rounded-md bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Assign &amp; open Case D →
        </button>
      </div>

      {state.sheetPick && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-2 py-1 text-[11px]">
          <span className="font-semibold text-emerald-950 whitespace-nowrap">শীটে বাছা:</span>
          <span className="text-slate-800 whitespace-nowrap">
            সারি{' '}
            {state.sheetPick.rows.length
              ? span(
                  state.sheetPick.rows.map((r) => r + 1),
                  String,
                )
              : '—'}
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-800 whitespace-nowrap">
            কলাম {state.sheetPick.cols.length ? span(state.sheetPick.cols, colLetter) : '—'}
          </span>
          <span className="text-slate-500 whitespace-nowrap">
            ({state.sheetPick.rows.length} সারি × {state.sheetPick.cols.length} কলাম)
          </span>
          <button
            type="button"
            onClick={actions.applySheetPick}
            title="এই সারি ও কলাম দুটি ড্রপডাউনেই tick হয়ে যাবে"
            className="ml-auto rounded bg-emerald-600 px-2 py-0.5 font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
          >
            ✓ ঠিক আছে
          </button>
          <button
            type="button"
            onClick={() => actions.setSheetPick(null)}
            title="বাছা বাতিল"
            className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-slate-600 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <MultiSelect
          title="সারি"
          summary={rowSummary}
          options={doc.rows.map((r) => ({
            value: r.index,
            label: r.label,
            hint: `সারি ${r.index + 1}`,
          }))}
          selected={a.sheetRows}
          onToggle={toggleRow}
          onAll={() => actions.setAssignment({ sheetRows: doc.rows.map((r) => r.index) })}
          onNone={() => actions.setAssignment({ sheetRows: [] })}
          actions={[{ label: '＋ নতুন সারি', onClick: addSheetRow }]}
          searchable
          footer="শীটে সারিতে ক্লিক করলে শুধু সেই সারিটি বাছা হয়; একাধিক সারি এখান থেকে tick করুন।"
        />
        <MultiSelect
          title="কলাম"
          summary={colSummary}
          options={doc.columns.map((c) => ({
            value: c.index,
            label: c.label,
            hint: `কলাম ${colLetter(c.index)}`,
            tag: c.numeric ? 'number' : 'text',
          }))}
          selected={a.cols}
          onToggle={toggleCol}
          onAll={() => actions.setAssignment({ cols: doc.columns.map((c) => c.index) })}
          onNone={() => actions.setAssignment({ cols: [] })}
          actions={[
            { label: 'শুধু অঙ্ক', onClick: () => actions.setAssignment({ cols: numericCols }) },
            { label: '＋ নতুন কলাম', onClick: addSheetColumn },
          ]}
          searchable
          footer="কলামের নাম শীটের হেডিং থেকে আসে — উপরে দুটি হেডিং সারি দিলে নাম হয় “২০২৪ › টাকা”। tick করা কলাম শীটে হালকা সবুজ দেখায়।"
        />
      </div>

      <p
        className="hidden sm:block truncate text-[10px] leading-snug text-emerald-800/80"
        title={
          'শীটে নতুন কলাম বা সারি যোগ করলে সেটিও সাথে সাথে এখানে আসবে — যেকোনো সারির যেকোনো কলাম যে কাউকে দেওয়া যাবে, একসাথে একাধিক সারিও। সবুজ ঘর = এই ব্যক্তি ওখানে লিখতে পারবেন।'
        }
      >
        শীটে মাউসে টেনে ঘর বাছুন → “✓ ঠিক আছে” চাপলে ওই সারি ও কলাম দুটোই tick হয় · সবুজ ঘর = Case D-তে লেখা যাবে
      </p>
    </div>
  );
}
