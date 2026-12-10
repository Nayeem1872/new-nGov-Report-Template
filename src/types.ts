export type Mode = 'auto' | 'access' | 'branch';
export type AccessSubView = 'admin' | 'user';
export type SubMode = 'EXCEL_AUTO' | 'FLATTEN_ROLLUP';
export type Perm = 'HIDE' | 'VIEW' | 'EDIT';
export type Scope = 'ALL' | 'OWN' | 'SELECTED';
export type CustomColType = 'text' | 'number' | 'checkbox';
export type SheetTemplate = 'ngov' | 'balance' | 'psi' | 'blank';
export type PresetKind = 'branch' | 'compliance' | 'entry' | 'auditor';

export interface YearAmounts {
  year: string;
  classified: number;
  cash: number;
  other: number;
  [key: string]: unknown;
}

export interface ReportRow {
  id: string;
  section: string;
  branch: string;
  para: string;
  irregularity: string;
  action: string;
  years: YearAmounts[];
  totalRecovered: number;
  mgmt: string;
  bb: string;
  verified: boolean;
  /** Custom columns added from the admin panel live directly on the row. */
  [key: string]: unknown;
}

export interface AccessColumn {
  key: string;
  label: string;
  long?: boolean;
  numeric?: boolean;
  checkbox?: boolean;
  yearly?: boolean;
  computed?: boolean;
  custom?: boolean;
}

export interface AccessUser {
  id: string;
  name: string;
  role: string;
  initials: string;
  branch: string | null;
}

export interface Acl {
  scope: Scope;
  rows: string[];
  canAddRows: boolean;
  cols: Record<string, Perm>;
}

export interface AssignTarget {
  kind: 'col' | 'row';
  key: string;
  perm: Perm | null;
}

export interface BranchScenario {
  userId: string;
  rowIds: string[];
  rowId: string;
  handoffRowId: string;
  fields: string[];
}

/** The rectangle the user dragged on the sheet, as assignable rows + columns. */
export interface SheetPick {
  /** sheet rows (0-based, merge blocks already resolved) */
  rows: number[];
  cols: number[];
}

export interface RowSection {
  section: string;
  items: ReportRow[];
}
