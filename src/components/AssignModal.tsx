import { PERM_LABEL, USERS } from '../data';
import { findColumn, permOf } from '../lib/access';
import { useStore } from '../store';

/** "Who gets this?" dialog shared by the column matrix and the row picker. */
export function AssignModal() {
  const { state, actions } = useStore();
  const target = state.assign;
  if (!target) return null;

  let title = '';
  let subtitle = '';

  if (target.kind === 'col') {
    const col = findColumn(state.customCols, target.key);
    if (!col || !target.perm) return null;
    title = `“${col.label}” → ${PERM_LABEL[target.perm]}`;
    subtitle =
      'Tick a person to give them ' +
      PERM_LABEL[target.perm] +
      ' on this column. ' +
      (target.perm === 'HIDE'
        ? 'Hidden columns are removed from their table, form and export — no masked placeholder.'
        : 'Each person keeps one permission per column, so ticking here moves them out of the other two cells.');
  } else {
    const row = state.rows.find((r) => r.id === target.key);
    if (!row) return null;
    title = row.branch + ' · ' + row.para;
    subtitle =
      'Tick a person to hand-pick this single row for them. Ticking also switches their scope to Only rows I hand-pick, so the row actually shows up for them.';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) actions.closeAssign();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              Who gets this?
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5 break-words">{title}</p>
          </div>
          <button
            type="button"
            onClick={actions.closeAssign}
            className="shrink-0 h-7 w-7 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>
        <p className="text-[11px] text-slate-600">{subtitle}</p>
        <div className="space-y-1">
          {USERS.map((u) => {
            const checked =
              target.kind === 'col'
                ? !!target.perm && permOf(state.acl[u.id], target.key) === target.perm
                : !!state.acl[u.id]?.rows.includes(target.key);
            return (
              <label
                key={u.id}
                className={`flex items-start gap-2 p-2 rounded-lg border ${
                  checked
                    ? 'border-emerald-600 bg-emerald-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                } cursor-pointer`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    if (target.kind === 'col' && target.perm) {
                      actions.setColPermFor(u.id, target.key, target.perm, e.target.checked);
                    } else {
                      actions.setRowAssign(u.id, target.key, e.target.checked);
                    }
                  }}
                  className="mt-0.5 accent-emerald-600 shrink-0"
                />
                <span className="h-6 w-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-semibold shrink-0">
                  {u.initials}
                </span>
                <span className="min-w-0">
                  <span className="block text-slate-900 font-semibold truncate">{u.name}</span>
                  <span className="block text-[11px] text-slate-600 truncate">{u.role}</span>
                </span>
              </label>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-slate-500">Changes apply instantly.</span>
          <button
            type="button"
            onClick={actions.closeAssign}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
