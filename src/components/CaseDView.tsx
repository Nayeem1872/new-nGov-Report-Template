import type { ReactNode } from 'react';
import { USERS } from '../data';
import { columnsOf } from '../lib/access';
import { fmt, rateText, shortLabel, yearTotal } from '../lib/format';
import { useStore } from '../store';
import type { AccessColumn, ReportRow, YearAmounts } from '../types';
import { NumberInput } from './inputs';
import { SheetHandoffCard } from './SheetHandoffCard';

function branchValue(col: AccessColumn, y: YearAmounts | null, row: ReportRow): string {
  if (col.yearly) {
    if (!y) return '—';
    if (col.key === 'total') return fmt(yearTotal(y));
    if (col.key === 'rate') return rateText(y);
    if (y[col.key] == null || y[col.key] === '') return '—';
    return col.numeric ? fmt(y[col.key]) : String(y[col.key]);
  }
  if (col.checkbox) return row[col.key] ? '✓ হ্যাঁ' : '—';
  if (col.key === 'totalRecovered') return fmt(row.totalRecovered) + ' লক্ষ';
  return String(row[col.key] == null || row[col.key] === '' ? '—' : row[col.key]);
}

const READONLY_CELL =
  'w-full min-w-[6rem] rounded-md border border-slate-200 bg-slate-100 px-1.5 py-1 text-xs text-slate-700 cursor-default';
const EDIT_TEXT =
  'w-full rounded-md border border-emerald-300 bg-emerald-50/70 px-1.5 py-1 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none';
const EDIT_NUM =
  'w-full rounded-md border border-emerald-300 bg-emerald-50/70 px-1.5 py-1 text-right font-mono tabular-nums text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none';

export function CaseDView() {
  const { state, actions } = useStore();
  const officer = USERS.find((u) => u.id === state.branch.userId) ?? USERS[0];
  const columns = columnsOf(state.customCols);
  const assigned = state.rows.filter((r) => state.branch.rowIds.includes(r.id));
  const row = assigned.find((r) => r.id === state.branch.rowId) ?? assigned[0] ?? null;
  const fields = state.branch.fields
    .map((k) => columns.find((c) => c.key === k))
    .filter((c): c is AccessColumn => !!c);
  const yearly = fields.filter((f) => f.yearly);
  const rowLevel = fields.filter((f) => !f.yearly);

  const commit = (
    target: ReportRow,
    col: AccessColumn,
    raw: string | number | boolean,
    year?: string,
  ) => {
    actions.editCell(target.id, col.key, raw, year);
    if (col.computed) return;
    const where = year ?? `${target.branch} · ${target.para}`;
    actions.setBranchSave(`✓ ${where} · ${shortLabel(col.label)}`);
  };

  const rowEl = (target: ReportRow, col: AccessColumn, editable: boolean) => {
    if (!editable) {
      return (
        <input
          type="text"
          readOnly
          tabIndex={-1}
          value={branchValue(col, null, target)}
          className={READONLY_CELL}
        />
      );
    }
    if (col.checkbox) {
      return (
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-800">
          <input
            type="checkbox"
            checked={!!target[col.key]}
            onChange={(e) => commit(target, col, e.target.checked)}
            className="h-4 w-4 accent-emerald-600"
          />
          <span>হ্যাঁ</span>
        </label>
      );
    }
    if (col.numeric) {
      return (
        <NumberInput
          step={0.01}
          value={Number(target[col.key] ?? 0)}
          onCommit={(n) => commit(target, col, n)}
          className={EDIT_NUM}
        />
      );
    }
    return (
      <input
        type="text"
        value={String(target[col.key] ?? '')}
        onChange={(e) => commit(target, col, e.target.value)}
        className={EDIT_TEXT}
      />
    );
  };

  const yearEl = (target: ReportRow, y: YearAmounts, col: AccessColumn) => {
    if (col.computed) {
      return (
        <input
          type="text"
          readOnly
          tabIndex={-1}
          value={branchValue(col, y, target)}
          title={col.label}
          className="w-full min-w-[5rem] rounded-md border border-slate-200 bg-slate-100 px-1.5 py-1 text-right font-mono tabular-nums text-xs text-emerald-800 font-semibold cursor-default"
        />
      );
    }
    if (col.checkbox) {
      return (
        <label className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={!!y[col.key]}
            onChange={(e) => commit(target, col, e.target.checked, y.year)}
            className="h-4 w-4 accent-emerald-600"
          />
        </label>
      );
    }
    if (col.numeric) {
      return (
        <NumberInput
          step={0.01}
          value={Number(y[col.key] ?? 0)}
          onCommit={(n) => commit(target, col, n, y.year)}
          className="w-full min-w-[5rem] rounded-md border border-emerald-300 bg-emerald-50/70 px-1.5 py-1 text-right font-mono tabular-nums text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
        />
      );
    }
    return (
      <input
        type="text"
        value={String(y[col.key] ?? '')}
        onChange={(e) => commit(target, col, e.target.value, y.year)}
        className="w-full min-w-[7rem] rounded-md border border-emerald-300 bg-emerald-50/70 px-1.5 py-1 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
      />
    );
  };

  const bannerCols = 3 + rowLevel.length + (yearly.length ? 1 + yearly.length : 0);
  let n = 0;
  let lastSection: string | null = null;
  const reportBody: ReactNode[] = [];

  if (row) {
    for (const r of state.rows) {
      if (r.section !== lastSection) {
        lastSection = r.section;
        reportBody.push(
          <tr key={`section-${r.section}`} className="bg-emerald-50">
            <td colSpan={bannerCols} className="p-2 border-2 border-emerald-600 font-semibold text-emerald-900">
              {r.section}
            </td>
          </tr>,
        );
      }
      n += 1;
      const mine = state.branch.rowIds.includes(r.id);
      const rspan = r.years.length;
      r.years.forEach((y, i) => {
        reportBody.push(
          <tr key={`${r.id}-${y.year}`} className={mine ? 'bg-amber-50' : 'bg-white'}>
            {i === 0 && (
              <>
                <td
                  rowSpan={rspan}
                  className="p-1.5 border border-slate-300 bg-slate-50 text-center font-mono text-slate-500 align-top"
                >
                  {n}
                </td>
                <td
                  rowSpan={rspan}
                  className={`p-2 border border-slate-300 align-top whitespace-nowrap ${
                    mine ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                  }`}
                >
                  {r.branch}
                  {mine && (
                    <span className="ml-1 px-1 py-0.5 rounded bg-amber-200 text-amber-900 text-[9px] font-semibold align-middle">
                      আপনি
                    </span>
                  )}
                </td>
                <td rowSpan={rspan} className="p-2 border border-slate-300 align-top whitespace-nowrap">
                  {r.para}
                </td>
                {rowLevel.map((f) => (
                  <td
                    key={f.key}
                    rowSpan={rspan}
                    className={`p-1 border border-slate-300 align-top ${f.checkbox ? 'text-center' : ''}`}
                  >
                    {rowEl(r, f, mine && r.id === row.id)}
                  </td>
                ))}
              </>
            )}
            <td className="p-2 border border-slate-300 text-center font-medium whitespace-nowrap">
              {y.year}
            </td>
            {yearly.map((f) =>
              mine ? (
                <td key={f.key} className="p-1 border border-slate-300 align-middle">
                  {yearEl(r, y, f)}
                </td>
              ) : (
                <td
                  key={f.key}
                  className={`p-1.5 border border-slate-300 text-right font-mono tabular-nums whitespace-nowrap ${
                    f.computed ? 'font-semibold text-slate-900' : 'text-slate-700'
                  }`}
                >
                  {branchValue(f, y, r)}
                </td>
              ),
            )}
          </tr>,
        );
      });
    }
  }

  return (
    <section className="space-y-4">
      <SheetHandoffCard />
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-4 items-start">
        <aside className="bg-white border border-slate-200 shadow-sm rounded-xl p-3 space-y-3 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
              {officer.initials}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{officer.name}</p>
              <p className="text-[11px] text-slate-600 truncate">{officer.role}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            {!row ? (
              state.sheet && state.assignment ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] text-emerald-900">
                  এই সারিটি লাইভ শীট থেকে সরাসরি এসেছে — উপরের “শীট থেকে বরাদ্দ” কার্ডে ঘরগুলো লিখুন।
                </div>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                  কোনো সারি assign করা নেই — Case A ট্যাবে একটি সারি বেছে “Assign &amp; open Case D” চাপুন।
                </div>
              )
            ) : (
              assigned.map((r) => {
                const active = r.id === row.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => actions.selectBranchRow(r.id)}
                    className={`w-full text-left flex items-center justify-between gap-2 p-2 rounded-lg border ${
                      active
                        ? 'border-emerald-600 bg-emerald-50'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block text-slate-900 font-semibold truncate">
                        {r.branch} · {r.para}
                      </span>
                      <span className="block text-[11px] text-slate-600 truncate">{r.section}</span>
                    </span>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded ${
                        active ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                      } text-[10px] font-semibold`}
                    >
                      {active ? 'লিখছেন' : 'নির্বাচন'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {row && (
          <main className="space-y-4 min-w-0">
            <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">আপনার ঘর</h3>
                <p
                  className={`text-[11px] ${
                    state.branchSave ? 'font-medium text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {state.branchSave || 'সবুজ ঘরে টাইপ করুন'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {rowLevel.map((f) => (
                  <label key={f.key} className="block space-y-1 text-xs">
                    <span className="text-slate-700 font-medium">
                      {shortLabel(f.label)}{' '}
                      <span className="text-slate-400">
                        ({f.checkbox ? 'checkbox' : f.numeric ? 'number' : 'text'})
                      </span>
                    </span>
                    {rowEl(row, f, true)}
                  </label>
                ))}
              </div>
              {yearly.length > 0 && (
                <div className="overflow-x-auto border border-slate-300 rounded-lg bg-white">
                  <table className="w-full border-collapse text-xs bg-white text-slate-900">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800">
                        <th className="p-2 border border-slate-300 text-left align-bottom">বছর</th>
                        {yearly.map((f) => (
                          <th
                            key={f.key}
                            className={`p-2 border border-slate-300 text-right align-bottom ${
                              f.computed ? 'text-slate-500' : 'text-emerald-800'
                            }`}
                            title={f.label}
                          >
                            {shortLabel(f.label)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {row.years.map((y) => (
                        <tr key={y.year} className="bg-white">
                          <td className="p-2 border border-slate-300 font-medium whitespace-nowrap">{y.year}</td>
                          {yearly.map((f) => (
                            <td key={f.key} className="p-1 border border-slate-300 align-middle">
                              {yearEl(row, y, f)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-3 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">মূল রিপোর্ট — লেখা এখানেই জমা হয়</h3>
              <div className="overflow-x-auto border border-slate-300 rounded-lg bg-white">
                <table className="w-full border-collapse text-xs bg-white text-slate-900">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th
                        rowSpan={yearly.length ? 2 : 1}
                        className="p-1.5 border border-slate-300 w-8 text-left align-bottom"
                      >
                        #
                      </th>
                      <th
                        rowSpan={yearly.length ? 2 : 1}
                        className="p-1.5 border border-slate-300 text-left align-bottom"
                      >
                        শাখা
                      </th>
                      <th
                        rowSpan={yearly.length ? 2 : 1}
                        className="p-1.5 border border-slate-300 text-left align-bottom"
                      >
                        পৃষ্ঠা
                      </th>
                      {rowLevel.map((f) => (
                        <th
                          key={f.key}
                          rowSpan={yearly.length ? 2 : 1}
                          className="p-1.5 border border-slate-300 text-left align-bottom"
                        >
                          {shortLabel(f.label)}
                        </th>
                      ))}
                      {yearly.length > 0 && (
                        <th
                          colSpan={1 + yearly.length}
                          className="p-1.5 border border-slate-300 text-center font-semibold"
                        >
                          বার্ষিক ঘর
                        </th>
                      )}
                    </tr>
                    {yearly.length > 0 && (
                      <tr className="bg-slate-100 text-slate-800">
                        <th className="p-1.5 border border-slate-300 text-left">বছর</th>
                        {yearly.map((f) => (
                          <th
                            key={f.key}
                            className={`p-1.5 border border-slate-300 text-right ${
                              f.computed ? 'text-emerald-700' : ''
                            }`}
                          >
                            {shortLabel(f.label)}
                          </th>
                        ))}
                      </tr>
                    )}
                  </thead>
                  <tbody>{reportBody}</tbody>
                </table>
              </div>
            </div>
          </main>
        )}
      </div>
    </section>
  );
}
