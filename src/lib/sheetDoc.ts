import { BASE_COLS } from '../data';
import type { SheetCellRef, SheetLayout, SheetMerge, SheetStyle } from './sheetLayout';

export interface SheetFormat extends SheetMerge {
  pattern: string;
}

export interface SheetColumnMeta {
  index: number;
  label: string;
  numeric: boolean;
  /** share of assignable rows that have a value in this column. */
  fillRate: number;
  width: number;
}

export interface SheetRowMeta {
  /** sheet row (0-based) at the top of this row's merged block. */
  index: number;
  label: string;
  /** report row id when this sheet row belongs to a known Case A row. */
  rowId: string | null;
}

/** A full snapshot of the live sheet, so inserted rows/columns survive a remount. */
export interface SheetDoc {
  /** structural stamp of the row model this doc was built from. */
  key: string;
  values: (string | number)[][];
  merges: SheetMerge[];
  widths: number[];
  formats: SheetFormat[];
  styles: SheetStyle[];
  headerRows: number;
  rowHeights: Record<number, number>;
  /** heading / paragraph rows that must never become assignable rows. */
  skipRows: number[];
  colCount: number;
  cellRefs: Record<string, SheetCellRef>;
  columnFields: Record<number, string>;
  /** name the layout gave each column (survives a remount, shifts on insert). */
  columnLabels: Record<number, string>;
  columns: SheetColumnMeta[];
  rows: SheetRowMeta[];
}

export interface SheetDocSeed {
  key: string;
  values: (string | number)[][];
  merges: SheetMerge[];
  widths: number[];
  formats: SheetFormat[];
  styles?: SheetStyle[];
  headerRows: number;
  rowHeights?: Record<number, number>;
  skipRows?: number[];
  colCount?: number;
  cellRefs: Record<string, SheetCellRef>;
  columnLabels?: Record<number, string>;
}

/** What one person has to fill in: a sheet row plus any sheet columns. */
export interface Assignment {
  userId: string;
  /** assigned rows (multi-select); the first one is the focus row. */
  sheetRows: number[];
  cols: number[];
}

export const colLetter = (c: number): string => {
  let n = c + 1;
  let out = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    out = String.fromCharCode(65 + m) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
};

const isNum = (v: unknown): boolean =>
  typeof v === 'number' || (v !== '' && v != null && Number.isFinite(Number(v)));

/** Recompute the derived column/row metadata from the raw grid. */
export function deriveDoc(seed: SheetDocSeed): SheetDoc {
  const values = seed.values.length ? seed.values : [[]];
  const colCount = Math.max(seed.colCount ?? 0, ...values.map((r) => r.length), 1);
  const merges = seed.merges ?? [];
  const headerRows = Math.min(seed.headerRows, values.length);

  const continuation = (r: number): boolean => merges.some((m) => m.r1 < r && r <= m.r2);
  /** section banner or signature row: one cell merged across most of the width. */
  const wideRow = (r: number): boolean =>
    merges.some((m) => m.r1 === r && m.r2 === r && m.c1 === 0 && m.c2 - m.c1 >= 2);

  const rows: SheetRowMeta[] = [];
  const skip = seed.skipRows ?? [];
  for (let r = headerRows; r < values.length; r++) {
    if (continuation(r) || wideRow(r) || skip.includes(r)) continue;
    const cells = Array.from({ length: colCount }, (_, c) => values[r]?.[c]);
    // label from the leading text cells only; amounts must not end up in a row name
    const lead = cells
      .slice(0, 4)
      .map((v) => String(v ?? '').trim())
      .filter((v) => !!v && !isNum(v))
      .slice(0, 2);
    rows.push({
      index: r,
      label: lead.length ? lead.join(' · ') : `সারি ${r + 1}`,
      rowId: seed.cellRefs[`${r},0`]?.rowId ?? null,
    });
  }

  const columnFields: Record<number, string> = {};
  Object.entries(seed.cellRefs).forEach(([k, ref]) => {
    const c = Number(k.split(',')[1]);
    if (Number.isFinite(c) && ref.field) columnFields[c] = ref.field;
  });

  const columnLabels = seed.columnLabels ?? {};
  /** First row with text in the leading column: where the written table starts. */
  let firstLead = -1;
  for (let r = headerRows; r < values.length; r++) {
    if (String(values[r]?.[0] ?? '').trim()) {
      firstLead = r;
      break;
    }
  }
  /** Every text row above the table is a heading, top to bottom. A merged
   *  heading (one group over several columns) counts for each of its columns,
   *  so a column can carry a nested heading: "2024 › টাকা". */
  const tableStart = firstLead > 0 ? firstLead : headerRows;
  const headPath = (c: number): string[] => {
    const out: string[] = [];
    for (let r = 0; r < tableStart; r++) {
      const m = merges.find((x) => x.r1 <= r && r <= x.r2 && x.c1 <= c && c <= x.c2);
      const v = String(values[m ? m.r1 : r]?.[m ? m.c1 : c] ?? '').trim();
      if (v && out[out.length - 1] !== v) out.push(v);
    }
    return out;
  };
  const used = new Set<string>();
  const columns: SheetColumnMeta[] = Array.from({ length: colCount }, (_, c) => {
    let label = columnLabels[c] ?? '';
    if (!label) {
      const path = headPath(c);
      if (path.length) label = path.join(' › ');
    }
    if (!label) {
      const field = columnFields[c];
      if (field) label = BASE_COLS.find((x) => x.key === field)?.label ?? field;
    }
    if (!label) label = `কলাম ${colLetter(c)}`;
    if (used.has(label)) label = `${label} (${colLetter(c)})`;
    used.add(label);

    let hits = 0;
    let filled = 0;
    for (let r = headerRows; r < values.length; r++) {
      if (wideRow(r) || skip.includes(r)) continue;
      const v = values[r]?.[c];
      if (v === '' || v == null) continue;
      filled += 1;
      if (isNum(v)) hits += 1;
    }
    return {
      index: c,
      label,
      numeric: filled > 0 && hits / filled >= 0.6,
      fillRate: filled / Math.max(1, rows.length),
      width: seed.widths[c] ?? 100,
    };
  });

  return {
    ...seed,
    values,
    merges,
    styles: seed.styles ?? [],
    rowHeights: seed.rowHeights ?? {},
    skipRows: seed.skipRows ?? [],
    colCount,
    headerRows,
    columnFields,
    columnLabels,
    columns,
    rows,
  };
}

export const docFromLayout = (layout: SheetLayout, key: string): SheetDoc =>
  deriveDoc({
    key,
    values: layout.values.map((r) => [...r]),
    merges: [...layout.merges],
    widths: [...layout.widths],
    formats: [...layout.formats],
    styles: [...layout.styles],
    headerRows: layout.headerRows,
    rowHeights: layout.rowHeights,
    skipRows: layout.skipRows,
    colCount: layout.colCount,
    cellRefs: Object.fromEntries(layout.editable),
    columnLabels: layout.columnLabels,
  });

/** Seed the engine straight from a saved doc (inserted rows/columns included). */
export const layoutFromDoc = (doc: SheetDoc): SheetLayout => ({
  values: doc.values,
  editable: new Map(Object.entries(doc.cellRefs)),
  rowIds: new Map(),
  rowGroups: [],
  merges: doc.merges,
  formulas: new Map(),
  formats: doc.formats,
  styles: doc.styles,
  widths: doc.widths,
  rowHeights: doc.rowHeights,
  skipRows: doc.skipRows,
  rowCount: doc.values.length,
  colCount: doc.colCount,
  headerRows: doc.headerRows,
  columnLabels: doc.columnLabels,
});

/** Structural fingerprint: when it changes the sheet is rebuilt from the row model. */
export const sheetStamp = (s: {
  docTitle: string;
  docMeta: string;
  superHeaderTitle: string;
  showSuperHeader: boolean;
  showRowGroups: boolean;
  subMode: string;
  showSecondGroup: boolean;
  sheetTemplate: string;
  rows: { id: string; section: string; years: unknown[] }[];
}): string =>
  [
    s.sheetTemplate,
    s.docTitle,
    s.docMeta,
    s.superHeaderTitle,
    s.showSuperHeader ? 1 : 0,
    s.showRowGroups ? 1 : 0,
    s.subMode,
    s.showSecondGroup ? 1 : 0,
    s.rows.map((r) => `${r.id}:${r.section}:${r.years.length}`).join(','),
  ].join('|');

/** Keep cell -> row/field refs pointing at the right cell after insert/delete. */
export function shiftCellRefs(
  refs: Record<string, SheetCellRef>,
  axis: 0 | 1,
  op: 'insert' | 'remove',
  at: number,
  count: number,
): Record<string, SheetCellRef> {
  const out: Record<string, SheetCellRef> = {};
  Object.entries(refs).forEach(([k, ref]) => {
    const [r, c] = k.split(',').map(Number);
    const pos = axis === 0 ? r : c;
    let next = pos;
    if (op === 'insert') {
      if (pos >= at) next = pos + count;
    } else {
      if (pos >= at && pos < at + count) return;
      if (pos >= at + count) next = pos - count;
    }
    out[axis === 0 ? `${next},${c}` : `${r},${next}`] = ref;
  });
  return out;
}

/** Same insert/delete shifting for the per-column labels. */
export function shiftLabels(
  labels: Record<number, string>,
  axis: 0 | 1,
  op: 'insert' | 'remove',
  at: number,
  count: number,
): Record<number, string> {
  if (axis === 0) return { ...labels };
  const out: Record<number, string> = {};
  Object.entries(labels).forEach(([k, label]) => {
    const pos = Number(k);
    let next = pos;
    if (op === 'insert') {
      if (pos >= at) next = pos + count;
    } else {
      if (pos >= at && pos < at + count) return;
      if (pos >= at + count) next = pos - count;
    }
    out[next] = label;
  });
  return out;
}
