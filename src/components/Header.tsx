import { useStore } from '../store';
import type { Mode } from '../types';

const TABS: { mode: Mode; label: string }[] = [
  { mode: 'auto', label: 'Case A · nGov Complex Layout → Auto-Merged .xlsx (Your Screenshot)' },
  { mode: 'access', label: 'Case C · Row / Column Access → What Each User Sees' },
  { mode: 'branch', label: 'Case D · রূপসী শাখা → Only 5 Fields Filled (মোট / হার Auto)' },
];

const TAB_ACTIVE =
  'px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border border-emerald-600 bg-emerald-600 text-white';
const TAB_IDLE =
  'px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border border-slate-300 bg-white text-slate-700 hover:bg-slate-50';

export function Header() {
  const { state, actions } = useStore();

  return (
    <header className="bg-white border border-slate-200 shadow-sm rounded-xl p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
            nG
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold text-slate-900 truncate">
                Complex Design Solver · E2E_BB_5COL &amp; Official BB .xlsx
              </h1>
              <span className="px-2 py-0.5 rounded-md border border-emerald-600 bg-emerald-50 text-emerald-800 text-xs font-medium">
                100% Manual Solution
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Same inspection input data drives the live merged sheet — assign any row × any column
              to a person and it shows in Case D
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={actions.addYearRow}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-medium hover:bg-slate-100"
          >
            + Add ২০২৫ Year Sub-Row
          </button>
          <button
            type="button"
            onClick={actions.toggleSecondGroup}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-medium hover:bg-slate-100"
          >
            Toggle 2nd Group Section
          </button>
          <button
            type="button"
            onClick={actions.resetDemo}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700"
          >
            Reset Complex Sample
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <nav className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
          {TABS.map((t) => (
            <button
              key={t.mode}
              type="button"
              onClick={() => actions.setMode(t.mode)}
              className={state.mode === t.mode ? TAB_ACTIVE : TAB_IDLE}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <span className="text-xs font-medium text-emerald-700">{state.toast}</span>
      </div>
    </header>
  );
}
