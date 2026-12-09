import { useState } from 'react';
import { USERS } from '../data';
import { allowedRowsFor, columnsOf, permOf, usersWithPerm } from '../lib/access';
import { useStore } from '../store';
import type { AccessUser, CustomColType, Perm, PresetKind, Scope } from '../types';

const PERMS: [Perm, string][] = [
  ['HIDE', 'Hidden'],
  ['VIEW', 'View'],
  ['EDIT', 'Edit'],
];

const PRESET_BUTTONS: [PresetKind, string][] = [
  ['branch', 'Branch officer'],
  ['compliance', 'Compliance head'],
  ['entry', 'Data entry'],
  ['auditor', 'Auditor (read-only)'],
];

export function AccessAdminView() {
  const { state, actions } = useStore();
  const user = USERS.find((u) => u.id === state.activeUserId) ?? USERS[0];
  const acl = state.acl[user.id];
  const columns = columnsOf(state.customCols);

  const scopeRows: Record<Scope, typeof state.rows> = {
    ALL: state.rows,
    OWN: user.branch ? state.rows.filter((r) => r.branch === user.branch) : [],
    SELECTED: state.rows.filter((r) => acl.rows.includes(r.id)),
  };
  const scopeLabel: Record<Scope, string> = {
    ALL: 'All rows (whole report)',
    OWN: user.branch ? 'Own branch only (' + user.branch + ')' : 'Own branch only (no branch assigned)',
    SELECTED: 'Only rows I hand-pick',
  };
  const scopeDesc: Record<Scope, string> = {
    ALL: 'every branch · whole report',
    OWN: user.branch
      ? 'just the rows of ' + user.branch
      : 'this person has no branch — pick all rows or hand-pick instead',
    SELECTED: 'you decide row by row in the list below',
  };

  const allowed = allowedRowsFor(state.rows, acl, user);
  const visible = columns.filter((c) => permOf(acl, c.key) !== 'HIDE');
  const editable = visible.filter((c) => permOf(acl, c.key) === 'EDIT');

  const [newColName, setNewColName] = useState('');
  const [newColType, setNewColType] = useState<CustomColType>('text');

  const addColumn = () => {
    if (!newColName.trim()) {
      actions.notify('Column name দিন');
      return;
    }
    actions.addColumn(newColName, newColType);
    setNewColName('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-4 items-start">
      <aside className="bg-white border border-slate-200 shadow-sm rounded-xl p-4 space-y-4 min-w-0">
        <div className="space-y-1 pb-2.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Who gets access?</h2>
          <p className="text-xs text-slate-600">Pick a person, then set their rows and per-column rights.</p>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-semibold text-slate-800">1 · People</p>
          <div className="space-y-1.5">
            {USERS.map((u) => {
              const isActive = u.id === user.id;
              const count = allowedRowsFor(state.rows, state.acl[u.id], u).length;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => actions.selectAccessUser(u.id)}
                  className={`w-full text-left flex items-center gap-2 p-2 rounded-lg border ${
                    isActive
                      ? 'border-emerald-600 bg-emerald-50'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`h-7 w-7 rounded-full ${
                      isActive ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'
                    } flex items-center justify-center text-[11px] font-semibold shrink-0`}
                  >
                    {u.initials}
                  </span>
                  <span className="min-w-0 block">
                    <span className="block text-slate-900 font-semibold truncate">{u.name}</span>
                    <span className="block text-[11px] text-slate-600 truncate">
                      {u.role} · {count} row{count === 1 ? '' : 's'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-semibold text-slate-800">2 · Row scope</p>
          <div className="space-y-1.5">
            {(['ALL', 'OWN', 'SELECTED'] as Scope[]).map((sc) => {
              const isActive = acl.scope === sc;
              const count = scopeRows[sc].length;
              const disabled = sc === 'OWN' && !user.branch;
              return (
                <label
                  key={sc}
                  className={`flex items-start gap-2 p-2.5 rounded-lg border ${
                    isActive
                      ? 'border-emerald-600 bg-emerald-50'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <input
                    type="radio"
                    name="accessScope"
                    value={sc}
                    checked={isActive}
                    disabled={disabled}
                    onChange={() => actions.setAccessScope(sc)}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-slate-900 font-semibold">{scopeLabel[sc]}</span>
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded ${
                          isActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                        } text-[10px] font-semibold`}
                      >
                        {count} row{count === 1 ? '' : 's'}
                      </span>
                    </span>
                    <span className="block text-[11px] text-slate-600">{scopeDesc[sc]}</span>
                  </span>
                </label>
              );
            })}

            <div className="rounded-lg border border-slate-200 bg-white p-2 space-y-1">
              <p className="text-[11px] font-semibold text-slate-800">
                Rows this scope unlocks right now{' '}
                <span className="text-slate-500 font-normal">({scopeRows[acl.scope].length})</span>
              </p>
              <div className="flex flex-wrap gap-1">
                {scopeRows[acl.scope].length ? (
                  scopeRows[acl.scope].map((r) => (
                    <span
                      key={r.id}
                      className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] text-slate-700 whitespace-nowrap"
                    >
                      {r.branch} · {r.para}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-amber-700 font-medium">
                    none — this person currently sees no row at all
                  </span>
                )}
              </div>
            </div>

            {acl.scope === 'SELECTED' && (
              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-2 py-1.5 bg-slate-100 border-b border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-800">
                    Pick rows · {scopeRows.SELECTED.length}/{state.rows.length}
                  </span>
                  <span className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => actions.toggleAllAccessRows(true)}
                      className="px-1.5 py-0.5 rounded border border-slate-300 bg-white text-[10px] font-medium text-slate-700 hover:bg-emerald-50"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.toggleAllAccessRows(false)}
                      className="px-1.5 py-0.5 rounded border border-slate-300 bg-white text-[10px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      None
                    </button>
                  </span>
                </div>
                <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {state.rows.map((r) => {
                    const picked = acl.rows.includes(r.id);
                    return (
                      <div key={r.id} className="flex items-center gap-1.5 px-2 py-1">
                        <input
                          type="checkbox"
                          checked={picked}
                          onChange={(e) => actions.toggleAccessRow(r.id, e.target.checked)}
                          className="accent-emerald-600 shrink-0"
                        />
                        <span
                          className={`min-w-0 flex-1 text-[11px] ${
                            picked ? 'text-slate-900 font-medium' : 'text-slate-600'
                          } truncate`}
                        >
                          {r.branch} · {r.para}
                        </span>
                        <button
                          type="button"
                          title="Assign this row to people"
                          onClick={() => actions.openAssign({ kind: 'row', key: r.id, perm: null })}
                          className="shrink-0 h-5 px-1.5 rounded border border-slate-300 bg-white text-[10px] text-slate-700 hover:bg-emerald-50 hover:border-emerald-500"
                        >
                          who?
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-semibold text-slate-800">3 · Extra right</p>
          <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
            <span className="text-slate-800">Allow adding new rows</span>
            <input
              type="checkbox"
              checked={acl.canAddRows}
              onChange={(e) => actions.toggleAccessAddRow(e.target.checked)}
              className="accent-emerald-600"
            />
          </label>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-semibold text-slate-800">4 · Quick presets</p>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_BUTTONS.map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                onClick={() => actions.applyPreset(kind)}
                className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-800 font-medium hover:bg-slate-100"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 space-y-1 text-xs">
          <p className="font-semibold text-emerald-950">Effective policy</p>
          <p className="text-slate-700">
            <span className="font-semibold text-slate-900">{user.name}</span> sees{' '}
            <b>{allowed.length}</b> of {state.rows.length} rows · <b>{visible.length}</b> of{' '}
            {columns.length} columns → {editable.length} editable, {visible.length - editable.length}{' '}
            read-only, {columns.length - visible.length} hidden.
          </p>
          <p className="text-emerald-700 font-semibold">
            The same rules drive the form, the table and the export.
          </p>
        </div>
      </aside>

      <main className="bg-white border border-slate-200 shadow-sm rounded-xl p-4 space-y-3 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Column permissions for this person</h3>
            <p className="text-xs text-slate-600">
              Hidden columns never leave the server — no masked placeholder, only removed from the
              table, form and export.
            </p>
          </div>
          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium shrink-0">
            HIDE / VIEW / EDIT
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-300 rounded-lg bg-white">
          <table className="w-full border-collapse text-xs bg-white text-slate-900">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="p-2 border border-slate-300 text-left">Column in the main report</th>
                {PERMS.map(([perm, label]) => (
                  <th key={perm} className="p-2 border border-slate-300">
                    <span className="block">{label}</span>
                    <span className="block text-[10px] font-normal text-slate-500">
                      click → assign people
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {columns.map((c) => (
                <tr key={c.key}>
                  <td className="p-2 border border-slate-300">
                    <span className="block font-medium text-slate-900">{c.label}</span>
                    <span className="block text-[11px] text-slate-500">
                      {c.key} ·{' '}
                      {c.computed
                        ? 'auto-computed'
                        : c.checkbox
                          ? 'checkbox'
                          : c.numeric
                            ? 'number'
                            : 'text'}
                      {c.yearly ? ' · per year row' : ''}
                      {c.custom ? ' · your column' : ''}
                    </span>
                  </td>
                  {PERMS.map(([perm]) => {
                    const locked = !!c.computed && perm === 'EDIT';
                    const people = usersWithPerm(state.acl, USERS, c.key, perm);
                    return (
                      <td key={perm} className="p-1 border border-slate-300 align-middle">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => actions.openAssign({ kind: 'col', key: c.key, perm })}
                          className={`w-full min-h-[32px] flex flex-wrap items-center justify-center gap-1 rounded-md border px-1 py-1 ${
                            locked
                              ? 'border-slate-200 bg-slate-50 cursor-not-allowed'
                              : 'border-dashed border-slate-300 bg-white hover:border-emerald-500 hover:bg-emerald-50'
                          }`}
                        >
                          {locked ? (
                            <span className="text-[10px] font-medium text-slate-400">auto-computed</span>
                          ) : people.length ? (
                            people.map((u) => <Chip key={u.id} user={u} active={u.id === user.id} />)
                          ) : (
                            <span className="text-slate-400 text-[11px]">+ assign</span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-600 mt-1.5">
          Click any cell → choose <b>who</b> holds that permission for that column. The chips are the
          people currently in it; the ringed chip is the person being edited on the left.
        </p>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5 text-xs">
          <p className="font-semibold text-slate-900">
            Your report has a different column? Add it and assign who fills it.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="কলামের নাম (e.g. মেয়াদ / সম্মতি)"
              className="flex-1 min-w-[150px] rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
            />
            <select
              value={newColType}
              onChange={(e) => setNewColType(e.target.value as CustomColType)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
            >
              <option value="text">text</option>
              <option value="number">number</option>
              <option value="checkbox">checkbox</option>
            </select>
            <button
              type="button"
              onClick={addColumn}
              className="px-2.5 py-1 rounded-md bg-emerald-600 text-white font-medium hover:bg-emerald-700"
            >
              + Add column
            </button>
          </div>
          <p className="text-[11px] text-slate-600">
            নতুন কলামটি শুরুতে শুধু আপনি যাঁকে preview করছেন সেই ব্যক্তি লিখতে পারবেন — বাকিদের matrix
            থেকে assign করুন।
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700">
          <span className="font-semibold text-slate-900">Rule of thumb:</span> rows decide{' '}
          <em>whose</em> data a person works on; columns decide <em>what</em> they may see or change
          inside each row. Rows can be scoped by branch, by the whole report, or hand-picked one by one.
        </div>
      </main>
    </div>
  );
}

function Chip({ user, active }: { user: AccessUser; active: boolean }) {
  return (
    <span
      title={`${user.name} · ${user.role}`}
      className={`h-6 min-w-6 px-1 rounded-full flex items-center justify-center text-[10px] font-semibold ${
        active ? 'bg-emerald-600 text-white ring-2 ring-emerald-300' : 'bg-slate-200 text-slate-700'
      }`}
    >
      {user.initials}
    </span>
  );
}

