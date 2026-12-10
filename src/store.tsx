import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  DEFAULT_DOC_META,
  DEFAULT_DOC_TITLE,
  DEFAULT_SUPER_TITLE,
  PRESETS,
  SECTION_A,
  USERS,
  accessAclDefault,
  accessRowsSeed,
  initialYears,
} from './data';
import { columnsOf, findColumn } from './lib/access';
import type { Assignment, SheetDoc } from './lib/sheetDoc';
import type {
  AccessColumn,
  AccessSubView,
  Acl,
  AssignTarget,
  BranchScenario,
  CustomColType,
  Mode,
  Perm,
  PresetKind,
  ReportRow,
  Scope,
  SheetPick,
  SheetTemplate,
  SubMode,
} from './types';

export interface AppState {
  mode: Mode;
  toast: string;
  showSuperHeader: boolean;
  superHeaderTitle: string;
  showRowGroups: boolean;
  subMode: SubMode;
  showSecondGroup: boolean;
  docTitle: string;
  docMeta: string;
  selectedCell: string;
  selectedRule: string;
  rows: ReportRow[];
  acl: Record<string, Acl>;
  activeUserId: string;
  accessSubView: AccessSubView;
  formRowId: string | null;
  assign: AssignTarget | null;
  newRowSeq: number;
  newColSeq: number;
  customCols: AccessColumn[];
  /** snapshot of the live sheet; the sheet is the source of truth for Case D. */
  sheet: SheetDoc | null;
  assignment: Assignment | null;
  /** whatever the user dragged on the sheet with the mouse, waiting for OK. */
  sheetPick: SheetPick | null;
  /** which sheet template Case A renders. */
  sheetTemplate: SheetTemplate;
  /** true once the user picks rows/columns themselves; until then defaults follow the sheet. */
  assignmentPinned: boolean;
  branch: BranchScenario;
  branchSave: string;
}

export function createInitialState(): AppState {
  return {
    mode: 'auto',
    toast: '',
    showSuperHeader: true,
    superHeaderTitle: DEFAULT_SUPER_TITLE,
    showRowGroups: true,
    subMode: 'EXCEL_AUTO',
    showSecondGroup: true,
    docTitle: DEFAULT_DOC_TITLE,
    docMeta: DEFAULT_DOC_META,
    selectedCell: 'A6:A9',
    selectedRule: 'Auto Vertical Merge across sub-rows ← Branch ("রূপসী শাখা")',
    rows: accessRowsSeed(),
    acl: accessAclDefault(),
    activeUserId: 'rakib',
    accessSubView: 'admin',
    formRowId: null,
    assign: null,
    newRowSeq: 0,
    newColSeq: 0,
    customCols: [],
    sheet: null,
    assignment: null,
    sheetPick: null,
    sheetTemplate: 'ngov',
    assignmentPinned: false,
    branch: {
      userId: 'rakib',
      rowIds: ['r1'],
      rowId: 'r1',
      handoffRowId: 'r1',
      fields: ['classified', 'cash', 'other', 'total', 'rate'],
    },
    branchSave: '',
  };
}

export interface Actions {
  setMode(mode: Mode): void;
  notify(msg: string): void;
  setShowSuperHeader(v: boolean): void;
  setSuperHeaderTitle(v: string): void;
  setShowRowGroups(v: boolean): void;
  setSubMode(v: SubMode): void;
  inspect(cell: string, rule: string): void;
  setDoc(field: 'title' | 'meta', value: string): void;
  addYearRow(): void;
  toggleSecondGroup(): void;
  resetDemo(): void;
  editCell(rowId: string, key: string, raw: string | number | boolean, year?: string): void;
  renameYear(oldYear: string, next: string): void;
  renameSection(oldSection: string, next: string): void;
  setHandoffRow(id: string): void;
  setHandoffUser(id: string): void;
  toggleHandoffField(key: string): void;
  setHandoffFields(fields: string[]): void;
  syncSheet(doc: SheetDoc): void;
  setSheetCell(row: number, col: number, value: string | number): void;
  setAssignment(patch: Partial<Assignment>): void;
  setSheetPick(pick: SheetPick | null): void;
  applySheetPick(): void;
  setSheetTemplate(template: SheetTemplate): void;
  sendToCaseD(): void;
  setAccessSubView(view: AccessSubView): void;
  selectAccessUser(id: string): void;
  setAccessScope(scope: Scope): void;
  toggleAccessRow(rowId: string, checked: boolean): void;
  toggleAllAccessRows(checked: boolean): void;
  toggleAccessAddRow(checked: boolean): void;
  setColPerm(key: string, perm: Perm): void;
  setColPermFor(userId: string, key: string, perm: Perm, checked: boolean): void;
  setRowAssign(userId: string, rowId: string, checked: boolean): void;
  applyPreset(kind: PresetKind): void;
  addColumn(label: string, type: CustomColType): void;
  addUserRow(): void;
  setFormRowId(id: string): void;
  openAssign(target: AssignTarget): void;
  closeAssign(): void;
  selectBranchRow(id: string): void;
  setBranchSave(text: string): void;
}

interface StoreValue {
  state: AppState;
  actions: Actions;
}

const StoreContext = createContext<StoreValue | null>(null);

const userName = (id: string): string => USERS.find((u) => u.id === id)?.name ?? 'User';

const permLabel = (perm: Perm): string => (perm === 'HIDE' ? 'Hidden' : perm === 'VIEW' ? 'view only' : 'editable');

export function NgovProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(createInitialState);

  const update = (fn: (s: AppState) => AppState) => setState((s) => fn(s));

  const actions: Actions = {
    setMode: (mode) => update((s) => ({ ...s, mode })),

    notify: (toast) => update((s) => ({ ...s, toast })),

    setShowSuperHeader: (showSuperHeader) => update((s) => ({ ...s, showSuperHeader })),

    setSuperHeaderTitle: (superHeaderTitle) => update((s) => ({ ...s, superHeaderTitle })),

    setShowRowGroups: (showRowGroups) => update((s) => ({ ...s, showRowGroups })),

    setSubMode: (subMode) => update((s) => ({ ...s, subMode })),

    inspect: (selectedCell, selectedRule) => update((s) => ({ ...s, selectedCell, selectedRule })),

    setDoc: (field, value) =>
      update((s) => (field === 'title' ? { ...s, docTitle: value } : { ...s, docMeta: value })),

    addYearRow: () =>
      update((s) => {
        if (s.rows.length && s.rows[0].years.length >= 6) {
          return { ...s, toast: 'Demo limit reached (6 year sub-rows)' };
        }
        const nextMap: Record<number, string> = { 3: '২০২৫', 4: '২০২৬', 5: '২০২৭' };
        const length = s.rows[0]?.years.length ?? 0;
        const year = nextMap[length] ?? 'Year ' + (length + 1);
        const seed = { year, classified: 820, cash: 410, other: 205 };
        const rows = s.rows.map((r) => ({ ...r, years: [...r.years, { ...seed }] }));
        return { ...s, rows, toast: 'Added "' + year + '" — Excel vertical merges updated automatically' };
      }),

    toggleSecondGroup: () =>
      update((s) => ({
        ...s,
        showSecondGroup: !s.showSecondGroup,
        toast: !s.showSecondGroup
          ? 'Showing 2nd group section banner'
          : 'Hidden 2nd group section banner',
      })),

    resetDemo: () =>
      update((s) => ({
        ...createInitialState(),
        mode: s.mode,
        accessSubView: s.accessSubView,
        toast: 'Reset to original complex E2E_BB_5COL sample',
      })),

    editCell: (rowId, key, raw, year) =>
      update((s) => {
        const col = findColumn(s.customCols, key);
        const value: string | number | boolean = col?.checkbox
          ? Boolean(raw)
          : col?.numeric
            ? Number(raw) || 0
            : String(raw);
        const rows = s.rows.map((r) => {
          if (r.id !== rowId) return r;
          if (year) {
            return {
              ...r,
              years: r.years.map((y) => (y.year === year ? { ...y, [key]: value } : y)),
            };
          }
          return { ...r, [key]: value };
        });
        return { ...s, rows };
      }),

    renameYear: (oldYear, next) =>
      update((s) => ({
        ...s,
        rows: s.rows.map((r) => ({
          ...r,
          years: r.years.map((y) => (y.year === oldYear ? { ...y, year: next } : y)),
        })),
        toast: 'বছর “' + oldYear + '” → “' + next + '” — সব সারিতে বদলে গেছে',
      })),

    renameSection: (oldSection, next) =>
      update((s) => ({
        ...s,
        rows: s.rows.map((r) => (r.section === oldSection ? { ...r, section: next } : r)),
        toast: 'সেকশন “' + next + '” নামে বদলে গেছে',
      })),

    setHandoffRow: (id) =>
      update((s) => {
        const row = s.rows.find((r) => r.id === id);
        return {
          ...s,
          branch: { ...s.branch, handoffRowId: id },
          toast: row ? row.branch + ' · ' + row.para + ' বাছা হয়েছে — উপরের বারে ব্যক্তি বেছে নিন' : s.toast,
        };
      }),

    setHandoffUser: (id) => update((s) => ({ ...s, branch: { ...s.branch, userId: id } })),

    toggleHandoffField: (key) =>
      update((s) => ({
        ...s,
        branch: {
          ...s.branch,
          fields: s.branch.fields.includes(key)
            ? s.branch.fields.filter((k) => k !== key)
            : [...s.branch.fields, key],
        },
      })),

    setHandoffFields: (fields) => update((s) => ({ ...s, branch: { ...s.branch, fields } })),

    syncSheet: (sheet) =>
      update((s) => {
        const a = s.assignment;
        const fallbackRow = sheet.rows[0]?.index ?? sheet.headerRows;
        const kept = a ? a.sheetRows.filter((r) => sheet.rows.some((x) => x.index === r)) : [];
        const sheetRows = kept.length ? kept : [fallbackRow];
        const numericCols = sheet.columns
          .filter((c) => c.numeric && c.fillRate >= 0.5)
          .map((c) => c.index);
        const pinned = s.assignmentPinned ? a : null;
        return {
          ...s,
          sheet,
          assignment: {
            userId: a?.userId ?? s.branch.userId,
            sheetRows,
            cols: pinned
              ? pinned.cols.filter((c) => sheet.columns.some((x) => x.index === c))
              : numericCols,
          },
        };
      }),

    setSheetCell: (rowIndex, col, value) =>
      update((s) => {
        const doc = s.sheet;
        if (!doc) return s;
        const values = doc.values.map((r, i) =>
          i === rowIndex ? r.map((v, j) => (j === col ? value : v)) : r,
        );
        const ref = doc.cellRefs[`${rowIndex},${col}`];
        let rows = s.rows;
        if (ref) {
          const column = findColumn(s.customCols, ref.field);
          const typed: string | number | boolean = column?.numeric
            ? Number(value) || 0
            : column?.checkbox
              ? Boolean(value)
              : String(value);
          rows = s.rows.map((r) => {
            if (r.id !== ref.rowId) return r;
            if (ref.year) {
              return {
                ...r,
                years: r.years.map((y) => (y.year === ref.year ? { ...y, [ref.field]: typed } : y)),
              };
            }
            return { ...r, [ref.field]: typed };
          });
        }
        return { ...s, sheet: { ...doc, values }, rows };
      }),

    setAssignment: (patch) =>
      update((s) => {
        const doc = s.sheet;
        const fallback: Assignment = {
          userId: s.branch.userId,
          sheetRows: [doc?.rows[0]?.index ?? doc?.headerRows ?? 0],
          cols: doc
            ? doc.columns.filter((c) => c.numeric && c.fillRate >= 0.5).map((c) => c.index)
            : [],
        };
        const next = { ...(s.assignment ?? fallback), ...patch };
        const rowId = doc?.rows.find((r) => r.index === next.sheetRows[0])?.rowId ?? null;
        return {
          ...s,
          assignment: next,
          // only an explicit column/user choice pins the defaults; row clicks do not
          assignmentPinned: patch.cols !== undefined || patch.userId !== undefined ? true : s.assignmentPinned,
          branch: {
            ...s.branch,
            userId: next.userId,
            handoffRowId: rowId ?? s.branch.handoffRowId,
          },
        };
      }),

    setSheetPick: (sheetPick) => update((s) => ({ ...s, sheetPick })),

    applySheetPick: () =>
      update((s) => {
        const pick = s.sheetPick;
        if (!pick) return s;
        const next: Assignment = {
          userId: s.assignment?.userId ?? s.branch.userId,
          sheetRows: pick.rows.length ? pick.rows : (s.assignment?.sheetRows ?? []),
          cols: pick.cols.length ? pick.cols : (s.assignment?.cols ?? []),
        };
        const rowId = s.sheet?.rows.find((r) => r.index === next.sheetRows[0])?.rowId ?? null;
        return {
          ...s,
          assignment: next,
          assignmentPinned: true,
          sheetPick: null,
          branch: {
            ...s.branch,
            userId: next.userId,
            handoffRowId: rowId ?? s.branch.handoffRowId,
          },
          toast: `${next.sheetRows.length}টি সারি · ${next.cols.length}টি কলাম বাছা হয়েছে — উপরে tick দেখা যাচ্ছে`,
        };
      }),

    setSheetTemplate: (sheetTemplate) =>
      update((s) => ({
        ...s,
        sheetTemplate,
        sheet: null,
        sheetPick: null,
        assignmentPinned: false,
        assignment: null,
        toast:
          sheetTemplate === 'blank'
            ? 'খালি Excel শিট — নিজে হেডার ও সারি লিখে রিপোর্ট বানান'
            : sheetTemplate === 'balance'
              ? 'ব্যালেন্স শিট টেমপ্লেট — যেকোনো লাইন আইটেম ও কলাম assign করা যাবে'
              : sheetTemplate === 'psi'
                ? 'Price Sensitive Information টেমপ্লেট'
                : 'nGov পরিপালন টেমপ্লেট',
      })),

    sendToCaseD: () =>
      update((s) => {
        const doc = s.sheet;
        const a = s.assignment;
        if (!doc || !a) return { ...s, toast: 'আগে Case A-এর লাইভ শীট খুলুন' };
        if (!a.cols.length) return { ...s, toast: 'অন্তত একটি কলাম বেছে নিন' };
        const targets = a.sheetRows
          .map((r) => doc.rows.find((x) => x.index === r))
          .filter((x): x is NonNullable<typeof x> => !!x);
        if (!targets.length) return { ...s, toast: 'একটি সারি বেছে নিন' };
        const rowIds = targets.map((t) => t.rowId).filter((id): id is string => !!id);
        const rowLabel = targets.length === 1 ? targets[0].label : `${targets.length}টি সারি`;
        const cols: Record<string, Perm> = {};
        columnsOf(s.customCols).forEach((c) => {
          cols[c.key] = 'HIDE';
        });
        cols.branch = 'VIEW';
        cols.para = 'VIEW';
        const fields: string[] = [];
        a.cols.forEach((ci) => {
          const field = doc.columnFields[ci];
          if (!field) return;
          cols[field] = field === 'total' || field === 'rate' ? 'VIEW' : 'EDIT';
          fields.push(field);
        });
        const acl: Record<string, Acl> = {
          ...s.acl,
          [a.userId]: {
            scope: 'SELECTED',
            rows: rowIds,
            canAddRows: s.acl[a.userId]?.canAddRows ?? false,
            cols,
          },
        };
        return {
          ...s,
          acl,
          formRowId: null,
          branch: {
            userId: a.userId,
            rowIds,
            rowId: rowIds[0] ?? '',
            handoffRowId: rowIds[0] ?? s.branch.handoffRowId,
            fields,
          },
          mode: 'branch',
          toast:
            rowLabel +
            ' → ' +
            userName(a.userId) +
            ' · ' +
            a.cols.length +
            ' কলাম · Case D-তে বসে গেছে',
        };
      }),

    setAccessSubView: (accessSubView) => update((s) => ({ ...s, accessSubView })),

    selectAccessUser: (id) =>
      update((s) => ({
        ...s,
        activeUserId: id,
        formRowId: null,
        toast: 'Previewing access as ' + userName(id),
      })),

    setAccessScope: (scope) =>
      update((s) => {
        const acl = { ...s.acl[s.activeUserId], scope };
        return {
          ...s,
          acl: { ...s.acl, [s.activeUserId]: acl },
          formRowId: null,
          toast:
            'Row scope → ' +
            (scope === 'ALL' ? 'all report rows' : scope === 'OWN' ? 'own branch only' : 'hand-picked rows'),
        };
      }),

    toggleAccessRow: (rowId, checked) =>
      update((s) => {
        const acl = s.acl[s.activeUserId];
        const rows = checked
          ? acl.rows.includes(rowId)
            ? acl.rows
            : [...acl.rows, rowId]
          : acl.rows.filter((id) => id !== rowId);
        return {
          ...s,
          acl: { ...s.acl, [s.activeUserId]: { ...acl, rows } },
          formRowId: null,
        };
      }),

    toggleAllAccessRows: (checked) =>
      update((s) => {
        const acl = s.acl[s.activeUserId];
        return {
          ...s,
          acl: {
            ...s.acl,
            [s.activeUserId]: { ...acl, rows: checked ? s.rows.map((r) => r.id) : [] },
          },
          formRowId: null,
          toast: checked
            ? 'All rows hand-picked for ' + userName(s.activeUserId)
            : 'Row picks cleared for ' + userName(s.activeUserId),
        };
      }),

    toggleAccessAddRow: (checked) =>
      update((s) => {
        const acl = s.acl[s.activeUserId];
        return {
          ...s,
          acl: { ...s.acl, [s.activeUserId]: { ...acl, canAddRows: checked } },
          toast: checked ? 'This person may add rows' : 'This person may not add rows',
        };
      }),

    setColPerm: (key, perm) =>
      update((s) => {
        const col = findColumn(s.customCols, key);
        if (col?.computed && perm === 'EDIT') return s;
        const acl = s.acl[s.activeUserId];
        const cols = { ...acl.cols, [key]: perm };
        return {
          ...s,
          acl: { ...s.acl, [s.activeUserId]: { ...acl, cols } },
          toast: (col?.label ?? key) + ' → ' + permLabel(perm),
        };
      }),

    setColPermFor: (userId, key, perm, checked) =>
      update((s) => {
        const col = findColumn(s.customCols, key);
        const target = s.acl[userId];
        if (!col || !target) return s;
        if (col.computed && perm === 'EDIT') return s;
        const cols = { ...target.cols, [key]: checked ? perm : ('HIDE' as Perm) };
        return {
          ...s,
          acl: { ...s.acl, [userId]: { ...target, cols } },
          formRowId: null,
          toast: userName(userId) + ' · ' + col.label + ' → ' + permLabel(checked ? perm : 'HIDE'),
        };
      }),

    setRowAssign: (userId, rowId, checked) =>
      update((s) => {
        const acl = s.acl[userId];
        if (!acl) return s;
        const rows = checked
          ? acl.rows.includes(rowId)
            ? acl.rows
            : [...acl.rows, rowId]
          : acl.rows.filter((id) => id !== rowId);
        return {
          ...s,
          acl: { ...s.acl, [userId]: { ...acl, rows, scope: checked ? 'SELECTED' : acl.scope } },
          formRowId: null,
        };
      }),

    applyPreset: (kind) =>
      update((s) => {
        const preset = PRESETS[kind];
        if (!preset) return s;
        const acl = s.acl[s.activeUserId];
        return {
          ...s,
          acl: {
            ...s.acl,
            [s.activeUserId]: { ...acl, scope: preset.scope, canAddRows: preset.canAddRows, cols: { ...preset.cols } },
          },
          formRowId: null,
          toast: 'Preset applied to ' + userName(s.activeUserId),
        };
      }),

    addColumn: (label, type) =>
      update((s) => {
        const name = label.trim();
        if (!name) return { ...s, toast: 'Column name দিন' };
        const seq = s.newColSeq + 1;
        const key = 'custom' + seq;
        const column: AccessColumn = {
          key,
          label: name,
          custom: true,
          numeric: type === 'number',
          checkbox: type === 'checkbox',
        };
        const acl: Record<string, Acl> = {};
        Object.entries(s.acl).forEach(([userId, a]) => {
          acl[userId] = {
            ...a,
            cols: { ...a.cols, [key]: userId === s.activeUserId ? 'EDIT' : 'HIDE' },
          };
        });
        const rows = s.rows.map((r) => ({
          ...r,
          [key]: type === 'number' ? 0 : type === 'checkbox' ? false : '',
        }));
        return {
          ...s,
          customCols: [...s.customCols, column],
          acl,
          rows,
          newColSeq: seq,
          formRowId: null,
          toast: 'Column “' + name + '” (' + type + ') added — editable for ' + userName(s.activeUserId),
        };
      }),

    addUserRow: () =>
      update((s) => {
        const acl = s.acl[s.activeUserId];
        if (!acl.canAddRows) return { ...s, toast: 'This person is not allowed to add rows' };
        const seq = s.newRowSeq + 1;
        const id = 'new-' + seq;
        const years = (s.rows[0]?.years ?? initialYears()).map((y) => ({
          year: y.year,
          classified: 0,
          cash: 0,
          other: 0,
        }));
        const user = USERS.find((u) => u.id === s.activeUserId);
        const row: ReportRow = {
          id,
          section: SECTION_A,
          branch: user?.branch || 'নতুন শাখা',
          para: '',
          irregularity: '',
          action: '',
          years,
          totalRecovered: 0,
          mgmt: '',
          bb: '',
          verified: false,
        };
        return {
          ...s,
          rows: [...s.rows, row],
          acl: {
            ...s.acl,
            [s.activeUserId]: {
              ...acl,
              rows: acl.scope === 'SELECTED' ? [...acl.rows, id] : acl.rows,
            },
          },
          newRowSeq: seq,
          formRowId: id,
          toast: 'Blank row added for ' + (user?.branch || user?.name || '') + ' — fill it from the form',
        };
      }),

    setFormRowId: (formRowId) => update((s) => ({ ...s, formRowId })),

    openAssign: (assign) => update((s) => ({ ...s, assign })),

    closeAssign: () => update((s) => ({ ...s, assign: null })),

    selectBranchRow: (id) =>
      update((s) => {
        const row = s.rows.find((r) => r.id === id);
        return {
          ...s,
          branch: { ...s.branch, rowId: id },
          toast: (row ? row.branch + ' · ' + row.para : '') + ' — ফর্ম প্রস্তুত',
        };
      }),

    setBranchSave: (branchSave) => update((s) => ({ ...s, branchSave })),
  };

  return <StoreContext.Provider value={{ state, actions }}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside NgovProvider');
  return ctx;
}
