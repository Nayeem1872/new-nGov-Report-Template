import type { ReactNode } from 'react';
import { USERS } from '../data';
import { allowedRowsFor, cellText, columnsOf, permOf, yearCellText } from '../lib/access';
import { useStore } from '../store';
import type { AccessColumn, Acl, ReportRow } from '../types';
import { NumberInput } from './inputs';

export function AccessUserView() {
  const { state, actions } = useStore();
  const user = USERS.find((u) => u.id === state.activeUserId) ?? USERS[0];
  const acl = state.acl[user.id];
  const columns = columnsOf(state.customCols);
  const allowed = allowedRowsFor(state.rows, acl, user);
  const visible = columns.filter((c) => permOf(acl, c.key) !== 'HIDE');
  const editable = visible.filter((c) => permOf(acl, c.key) === 'EDIT');
  const readOnly = visible.filter((c) => permOf(acl, c.key) === 'VIEW');
  const hiddenCols = columns.filter((c) => permOf(acl, c.key) === 'HIDE');

  const formRowId = allowed.some((r) => r.id === state.formRowId)
    ? state.formRowId
    : (allowed[0]?.id ?? null);
  const row = state.rows.find((r) => r.id === formRowId) ?? null;

  const badge = row ? filledBadge(row, acl, columns) : { filled: 0, total: 0 };

  const yearlyEditable = ['classified', 'cash', 'other'].filter((k) => permOf(acl, k) === 'EDIT');
  const otherEditable = visible.filter((c) => !c.yearly && permOf(acl, c.key) === 'EDIT');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-4 items-start">
      <aside className="bg-white border border-slate-200 shadow-sm rounded-xl p-4 space-y-4 min-w-0">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
              {user.initials}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
              <p className="text-[11px] text-slate-600 truncate">{user.role}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-1 py-1.5">
              <p className="text-sm font-semibold text-slate-900">{allowed.length}</p>
              <p className="text-[10px] text-slate-600">rows</p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-1 py-1.5">
              <p className="text-sm font-semibold text-emerald-800">{editable.length}</p>
              <p className="text-[10px] text-emerald-700">fields</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-1 py-1.5">
              <p className="text-sm font-semibold text-slate-900">{hiddenCols.length}</p>
              <p className="text-[10px] text-slate-600">hidden</p>
            </div>
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-slate-600">
              Preview as another person
            </label>
            <select
              value={user.id}
              onChange={(e) => actions.selectAccessUser(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900"
            >
              {USERS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.role}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-slate-600">
            Scope:{' '}
            {acl.scope === 'ALL'
              ? 'all report rows'
              : acl.scope === 'OWN'
                ? 'own branch rows only'
                : 'hand-picked rows only'}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">Your fields</p>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
              {badge.filled} / {badge.total} filled
            </span>
          </div>

          {!allowed.length ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              No rows are shared with this person yet — nothing to fill. Open the admin tab and widen
              their row scope.
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-slate-600">
                  Row you are allowed to fill
                </label>
                <select
                  value={formRowId ?? ''}
                  onChange={(e) => actions.setFormRowId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900"
                >
                  {allowed.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.branch} · {r.para}
                    </option>
                  ))}
                </select>
              </div>

              {row && (
                <>
                  {yearlyEditable.length > 0 && (
                    <YearBlock row={row} keys={yearlyEditable} columns={columns} />
                  )}

                  {otherEditable.length > 0 && (
                    <div className="space-y-2">
                      {otherEditable.map((col) => (
                        <FieldControl key={col.key} row={row} col={col} />
                      ))}
                    </div>
                  )}

                  {!yearlyEditable.length && !otherEditable.length && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      No editable column in this person's scope — the report is read-only for them.
                    </div>
                  )}

                  {readOnly.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-200">
                      <p className="text-[11px] font-semibold text-slate-800">Read-only for you</p>
                      {readOnly.map((c) => (
                        <div
                          key={c.key}
                          className="flex flex-col gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px]"
                        >
                          <span className="text-slate-600">{c.label}</span>
                          <span className="text-slate-900 font-mono tabular-nums break-words">
                            {cellText(row, c)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {hiddenCols.length > 0 && (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-2.5 text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-800">Not shared with you:</span>{' '}
                      {hiddenCols.map((c) => c.label).join(' · ')}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {acl.canAddRows && (
            <button
              type="button"
              onClick={actions.addUserRow}
              className="w-full px-3 py-1.5 rounded-lg border border-emerald-600 bg-emerald-50 text-emerald-800 text-xs font-medium hover:bg-emerald-100"
            >
              + Add a new row for {user.branch || 'my branch'}
            </button>
          )}
        </div>
      </aside>

      <main className="bg-white border border-slate-200 shadow-sm rounded-xl p-4 space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Main report table — same grid as Case A, filtered to this person
            </h3>
            <p className="text-xs text-slate-600">
              Section banners, merged branch cells and year sub-rows stay intact; hidden columns are
              absent, read-only columns stay locked, and rows outside their scope never appear.
            </p>
          </div>
          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium shrink-0">
            Live · form writes into table
          </span>
        </div>

        <UserReportTable rows={allowed} acl={acl} columns={columns} formRowId={formRowId} />

        <p className="text-xs text-slate-600">
          Same main report grid as Case A · {allowed.length} of {state.rows.length} rows ·{' '}
          {visible.length} of {columns.length} columns · {columns.length - visible.length} hidden by
          policy · green-tinted cells are editable inline — click and type, or use the form on the
          left; both write to the same row.
        </p>
      </main>
    </div>
  );
}

function filledBadge(row: ReportRow, acl: Acl, columns: AccessColumn[]) {
  let total = 0;
  let filled = 0;
  for (const c of columns) {
    if (permOf(acl, c.key) !== 'EDIT') continue;
    if (c.yearly) {
      for (const y of row.years) {
        total += 1;
        if (String(y[c.key] ?? '').trim() !== '') filled += 1;
      }
    } else {
      total += 1;
      const raw = row[c.key];
      if (c.checkbox ? !!raw : String(raw ?? '').trim() !== '') filled += 1;
    }
  }
  return { filled, total };
}

function YearBlock({
  row,
  keys,
  columns,
}: {
  row: ReportRow;
  keys: string[];
  columns: AccessColumn[];
}) {
  const { actions } = useStore();
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-semibold text-slate-800">Per-year amounts</p>
      <p className="text-[11px] text-slate-600">
        These write into the merged year sub-rows of the main table.
      </p>
      <div className="overflow-x-auto rounded-lg border border-slate-300">
        <table className="w-full border-collapse text-[11px] bg-white text-slate-900">
          <thead>
            <tr className="bg-slate-100">
              <th className="p-1.5 border border-slate-300 text-left">বছর</th>
              {keys.map((k) => (
                <th key={k} className="p-1.5 border border-slate-300 text-right">
                  {columns.find((c) => c.key === k)?.label ?? k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {row.years.map((y) => (
              <tr key={y.year} className="bg-white">
                <td className="p-1.5 border border-slate-300 font-medium whitespace-nowrap">{y.year}</td>
                {keys.map((k) => (
                  <td key={k} className="p-1 border border-slate-300">
                    <NumberInput
                      step={0.01}
                      value={Number(y[k] ?? 0)}
                      onCommit={(n) => actions.editCell(row.id, k, n, y.year)}
                      className="w-24 rounded border border-slate-300 bg-white px-1.5 py-1 text-right font-mono tabular-nums text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FieldControl({ row, col }: { row: ReportRow; col: AccessColumn }) {
  const { actions } = useStore();
  const raw = row[col.key] ?? '';

  if (col.checkbox) {
    return (
      <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs">
        <span className="text-slate-700 font-medium">{col.label}</span>
        <input
          type="checkbox"
          checked={!!raw}
          onChange={(e) => actions.editCell(row.id, col.key, e.target.checked)}
          className="h-4 w-4 accent-emerald-600"
        />
      </label>
    );
  }

  const cls =
    'w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600' +
    (col.numeric ? ' text-right font-mono tabular-nums' : '');

  return (
    <label className="block space-y-1 text-xs">
      <span className="text-slate-700 font-medium">{col.label}</span>
      {col.long ? (
        <textarea
          rows={2}
          value={String(raw)}
          onChange={(e) => actions.editCell(row.id, col.key, e.target.value)}
          className={cls}
        />
      ) : col.numeric ? (
        <NumberInput
          step={0.01}
          value={Number(raw || 0)}
          onCommit={(n) => actions.editCell(row.id, col.key, n)}
          className={cls}
        />
      ) : (
        <input
          type="text"
          value={String(raw)}
          onChange={(e) => actions.editCell(row.id, col.key, e.target.value)}
          className={cls}
        />
      )}
    </label>
  );
}

const KNOWN_COLS = [
  'branch',
  'para',
  'irregularity',
  'action',
  'classified',
  'cash',
  'other',
  'total',
  'rate',
  'totalRecovered',
  'mgmt',
  'bb',
];

function UserReportTable({
  rows,
  acl,
  columns,
  formRowId,
}: {
  rows: ReportRow[];
  acl: Acl;
  columns: AccessColumn[];
  formRowId: string | null;
}) {
  const show = (key: string) => permOf(acl, key) !== 'HIDE';
  const fixedLeftKeys = ['branch', 'para', 'irregularity', 'action'].filter(show);
  const yearlyKeys = ['classified', 'cash', 'other', 'total', 'rate'].filter(show);
  const fixedRightKeys = ['totalRecovered', 'mgmt', 'bb']
    .filter(show)
    .concat(columns.filter((c) => !KNOWN_COLS.includes(c.key) && show(c.key)).map((c) => c.key));
  const hasYears = yearlyKeys.length > 0;
  const totalCols = 1 + fixedLeftKeys.length + (hasYears ? 1 + yearlyKeys.length : 0) + fixedRightKeys.length;
  const colOf = (key: string) => columns.find((c) => c.key === key);
  const permTag = (key: string) => (permOf(acl, key) === 'EDIT' ? 'you can edit' : 'read-only');

  const head = (key: string) => (
    <th key={key} rowSpan={hasYears ? 2 : 1} className="p-1.5 border border-slate-300 text-left align-bottom">
      <span className="block font-semibold">{colOf(key)?.label ?? key}</span>
      <span
        className={`block text-[10px] font-normal ${
          permOf(acl, key) === 'EDIT' ? 'text-emerald-700' : 'text-slate-500'
        }`}
      >
        {permTag(key)}
      </span>
    </th>
  );

  let n = 0;
  let lastSection: string | null = null;
  const body: ReactNode[] = [];

  if (!rows.length) {
    body.push(
      <tr key="empty">
        <td colSpan={totalCols} className="p-4 border border-slate-300 text-center text-slate-600">
          No rows shared with this person yet.
        </td>
      </tr>,
    );
  }

  for (const r of rows) {
    if (r.section !== lastSection) {
      lastSection = r.section;
      body.push(
        <tr key={`section-${r.section}`} className="bg-emerald-50">
          <td colSpan={totalCols} className="p-2 border-2 border-emerald-600 font-semibold text-emerald-900">
            {r.section}
          </td>
        </tr>,
      );
    }
    n += 1;
    const rowCls = r.id === formRowId ? 'bg-amber-50' : 'bg-white';
    const sub = hasYears ? 1 + r.years.length : 1;

    const mergedCell = (key: string) => {
      const col = colOf(key);
      if (!col) return null;
      if (permOf(acl, key) === 'EDIT') {
        return (
          <td
            key={key}
            rowSpan={sub}
            className={`p-1 border border-slate-300 align-top ${key === 'branch' ? 'whitespace-nowrap' : ''}`}
          >
            <CellInput row={r} col={col} />
          </td>
        );
      }
      return (
        <td
          key={key}
          rowSpan={sub}
          className={`p-2 border border-slate-300 align-top ${
            key === 'branch' ? 'font-medium whitespace-nowrap' : ''
          } ${key === 'totalRecovered' ? 'text-right font-mono tabular-nums whitespace-nowrap' : ''}`}
        >
          {cellText(r, col)}
        </td>
      );
    };

    const yearCells = (y: (typeof r.years)[number]) =>
      yearlyKeys.map((key) => {
        const col = colOf(key);
        if (!col) return null;
        const highlight = key === 'total' || key === 'rate';
        if (permOf(acl, key) === 'EDIT') {
          return (
            <td key={key} className="p-0.5 border border-slate-300 align-middle">
              <YearCellInput row={r} year={y.year} col={col} />
            </td>
          );
        }
        return (
          <td
            key={key}
            className={`p-1.5 border border-slate-300 text-right font-mono tabular-nums whitespace-nowrap ${
              highlight ? 'text-emerald-700 font-semibold' : ''
            }`}
          >
            {yearCellText(y, col)}
          </td>
        );
      });

    body.push(
      <tr key={`${r.id}-0`} className={rowCls}>
        <td className="p-1.5 border border-slate-300 bg-slate-50 text-center font-mono text-slate-500">{n}</td>
        {fixedLeftKeys.map(mergedCell)}
        {hasYears && (
          <>
            <td className="p-1.5 border border-slate-300 bg-slate-50 text-center font-medium">
              {r.years[0].year}
            </td>
            {yearCells(r.years[0])}
          </>
        )}
        {fixedRightKeys.map(mergedCell)}
      </tr>,
    );

    if (hasYears) {
      for (let i = 1; i < r.years.length; i++) {
        body.push(
          <tr key={`${r.id}-${i}`} className={rowCls}>
            <td className="p-1.5 border border-slate-300 bg-slate-50 text-center font-mono text-slate-500">
              {n}.{i + 1}
            </td>
            <td className="p-1.5 border border-slate-300 text-center font-medium whitespace-nowrap">
              {r.years[i].year}
            </td>
            {yearCells(r.years[i])}
          </tr>,
        );
      }
    }
  }

  return (
    <div className="overflow-x-auto border border-slate-300 rounded-lg bg-white">
      <table className="w-full border-collapse text-xs bg-white text-slate-900">
        <thead>
          <tr className="bg-slate-100 text-slate-800">
            <th
              rowSpan={hasYears ? 2 : 1}
              className="p-1.5 border border-slate-300 w-8 align-bottom"
            >
              #
            </th>
            {fixedLeftKeys.map(head)}
            {hasYears && (
              <th
                colSpan={yearlyKeys.length}
                className="p-1.5 border border-slate-300 text-center font-semibold text-slate-900"
              >
                শ্রেণীকৃত ঋণ আদায় · বার্ষিক (merged inside each report row)
              </th>
            )}
            {fixedRightKeys.map(head)}
          </tr>
          {hasYears && (
            <tr className="bg-slate-100 text-slate-800">
              <th className="p-1.5 border border-slate-300 font-semibold">বছর</th>
              {yearlyKeys.map((key) => (
                <th key={key} className="p-1.5 border border-slate-300 text-right font-semibold">
                  <span className="block">{colOf(key)?.label ?? key}</span>
                  <span
                    className={`block text-[10px] font-normal ${
                      permOf(acl, key) === 'EDIT' ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {permTag(key)}
                  </span>
                </th>
              ))}
            </tr>
          )}
        </thead>
        <tbody>{body}</tbody>
      </table>
    </div>
  );
}

const CELL_BASE =
  'w-full rounded border border-transparent bg-emerald-50/70 hover:border-emerald-300 focus:border-emerald-600 focus:bg-white focus:outline-none px-1 py-0.5 text-xs text-slate-900';

function CellInput({ row, col }: { row: ReportRow; col: AccessColumn }) {
  const { actions } = useStore();
  const raw = row[col.key] ?? '';
  if (col.checkbox) {
    return (
      <label className="flex items-center justify-center">
        <input
          type="checkbox"
          checked={!!raw}
          onChange={(e) => actions.editCell(row.id, col.key, e.target.checked)}
          className="h-4 w-4 accent-emerald-600"
        />
      </label>
    );
  }
  if (col.long) {
    return (
      <textarea
        rows={2}
        value={String(raw)}
        onChange={(e) => actions.editCell(row.id, col.key, e.target.value)}
        placeholder="—"
        className={`${CELL_BASE} min-w-[10rem] resize-y align-top`}
      />
    );
  }
  if (col.numeric) {
    return (
      <NumberInput
        step={0.01}
        value={Number(raw || 0)}
        onCommit={(n) => actions.editCell(row.id, col.key, n)}
        placeholder="0"
        className={`${CELL_BASE} text-right font-mono tabular-nums min-w-[5rem]`}
      />
    );
  }
  return (
    <input
      type="text"
      value={String(raw)}
      onChange={(e) => actions.editCell(row.id, col.key, e.target.value)}
      placeholder="—"
      className={`${CELL_BASE} min-w-[6rem]`}
    />
  );
}

function YearCellInput({ row, year, col }: { row: ReportRow; year: string; col: AccessColumn }) {
  const { actions } = useStore();
  const y = row.years.find((item) => item.year === year);
  return (
    <NumberInput
      step={0.01}
      value={Number(y?.[col.key] ?? 0)}
      onCommit={(n) => actions.editCell(row.id, col.key, n, year)}
      className="w-full min-w-[4.5rem] rounded border border-transparent bg-emerald-50/70 hover:border-emerald-300 focus:border-emerald-600 focus:bg-white focus:outline-none px-1 py-0.5 text-right font-mono tabular-nums text-xs text-slate-900"
    />
  );
}
