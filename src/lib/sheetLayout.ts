import type { RowSection } from '../types';
import { num, yearTotal } from './format';

export interface SheetCellRef {
  rowId: string;
  field: string;
  year?: string;
}

export interface SheetMerge {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export interface SheetRowGroup {
  rowId: string;
  /** 0-based sheet rows covered by this report row (its merged block). */
  r1: number;
  r2: number;
}

/** visual styling for a range (bold headers, indented labels, aligned amounts). */
export interface SheetStyle extends SheetMerge {
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  size?: number;
  wrap?: boolean;
}

export interface SheetLayout {
  values: (string | number)[][];
  /** "row,col" -> the row/column/year this sheet cell writes into. */
  editable: Map<string, SheetCellRef>;
  /** sheet row -> report row id, used when a row is clicked in the sheet. */
  rowIds: Map<number, string>;
  /** report rows with their sheet row span, used to highlight the picked row. */
  rowGroups: SheetRowGroup[];
  /** human name for each sheet column, used by the dynamic Case D assignment. */
  columnLabels: Record<number, string>;
  merges: SheetMerge[];
  /** "row,col" -> A1 formula, only rendered when live formulas are enabled. */
  formulas: Map<string, string>;
  formats: (SheetMerge & { pattern: string })[];
  styles: SheetStyle[];
  widths: number[];
  /** rows whose text wraps (paragraphs, multi-line headers). */
  rowHeights: Record<number, number>;
  /** rows that are headings/paragraphs, never assignable (explicit, not guessed). */
  skipRows: number[];
  rowCount: number;
  colCount: number;
  headerRows: number;
}

export interface SheetLayoutOptions {
  sections: RowSection[];
  docTitle: string;
  docMeta: string;
  superTitle: string;
  showSuperHeader: boolean;
  showRowGroups: boolean;
  isExpand: boolean;
  amountPattern: string;
}

const key = (r: number, c: number) => `${r},${c}`;

/**
 * Mirror of the compiled Case A grid as a real spreadsheet: one cell per
 * column, vertical merges for branch/para/text columns, real formulas for
 * মোট and হার %, and an editable map so sheet typing lands in the same rows.
 */
export function buildSheetLayout(opts: SheetLayoutOptions): SheetLayout {
  const colCount = opts.isExpand ? 13 : 9;
  const values: (string | number)[][] = [];
  const editable = new Map<string, SheetCellRef>();
  const merges: SheetMerge[] = [];
  const formulas = new Map<string, string>();
  const formats: (SheetMerge & { pattern: string })[] = [];
  const styles: SheetStyle[] = [];
  const rowIds = new Map<number, string>();
  const rowGroups: SheetRowGroup[] = [];
  const widths = opts.isExpand
    ? [130, 110, 320, 280, 80, 100, 100, 100, 110, 90, 130, 240, 240]
    : [140, 110, 320, 280, 120, 120, 150, 240, 240];
  const columnLabels: Record<number, string> = opts.isExpand
    ? {
        0: 'শাখা',
        1: 'পৃষ্ঠা / অনুচ্ছেদ',
        2: 'অনিয়ম',
        3: 'গৃহীত পদক্ষেপ',
        4: 'বছর',
        5: 'শ্রেণীকৃত ঋণ',
        6: 'নগদ আদায়',
        7: 'অন্যান্য আদায়',
        8: 'মোট আদায়',
        9: 'আদায় হার',
        10: 'মোট আদায় (row total)',
        11: 'ব্যবস্থাপনার বক্তব্য',
        12: 'BB মন্তব্য',
      }
    : {
        0: 'শাখা',
        1: 'পৃষ্ঠা / অনুচ্ছেদ',
        2: 'অনিয়ম',
        3: 'গৃহীত পদক্ষেপ',
        4: 'শ্রেণীকৃত ঋণ (মোট)',
        5: 'মোট আদায় (মোট)',
        6: 'মোট আদায় (row total)',
        7: 'ব্যবস্থাপনার বক্তব্য',
        8: 'BB মন্তব্য',
      };
  const amount = opts.amountPattern;

  const blankRow = () => new Array<string | number>(colCount).fill('');

  const pushAt = (cells: Record<number, string | number>): number => {
    const row = blankRow();
    Object.entries(cells).forEach(([idx, value]) => {
      row[Number(idx)] = value;
    });
    values.push(row);
    return values.length - 1;
  };

  const merge = (r1: number, c1: number, r2: number, c2: number) => {
    merges.push({ r1, c1, r2, c2 });
  };

  const format = (r1: number, c1: number, r2: number, c2: number, pattern: string) => {
    formats.push({ r1, c1, r2, c2, pattern });
  };

  // Title and metadata banners
  const titleRow = pushAt({ 0: opts.docTitle });
  merge(titleRow, 0, titleRow, colCount - 1);
  const metaRow = pushAt({ 0: opts.docMeta });
  merge(metaRow, 0, metaRow, colCount - 1);

  // Header tiers
  let headerRows = 3;
  if (opts.showSuperHeader && opts.isExpand) {
    const top = pushAt({
      0: 'শাখা',
      1: 'পৃষ্ঠা / অনুচ্ছেদ',
      2: 'অনিয়ম',
      3: opts.superTitle,
      11: 'ব্যবস্থাপনার বক্তব্য',
      12: 'BB মন্তব্য',
    });
    const sub = pushAt({
      3: 'গৃহীত পদক্ষেপ',
      4: 'শ্রেণীকৃত ঋণ আদায় (Unrolled Sub-Cols)',
      5: 'শ্রেণীকৃত ঋণ',
      6: 'নগদ আদায়',
      7: 'অন্যান্য আদায়',
      8: 'মোট আদায়',
      9: 'আদায় হার',
      10: 'মোট আদায়',
    });
    merge(top, 0, sub, 0);
    merge(top, 1, sub, 1);
    merge(top, 2, sub, 2);
    merge(top, 3, top, 10);
    merge(top, 11, sub, 11);
    merge(top, 12, sub, 12);
    merge(sub, 4, sub, 9);
    headerRows = 4;
  } else if (opts.showSuperHeader) {
    const top = pushAt({
      0: 'শাখা',
      1: 'পৃষ্ঠা / অনুচ্ছেদ',
      2: 'অনিয়ম',
      3: opts.superTitle,
      7: 'ব্যবস্থাপনার বক্তব্য',
      8: 'BB মন্তব্য',
    });
    const sub = pushAt({
      3: 'গৃহীত পদক্ষেপ',
      4: 'শ্রেণীকৃত ঋণ আদায়',
      5: 'মোট আদায়',
      6: 'মোট আদায়',
    });
    merge(top, 0, sub, 0);
    merge(top, 1, sub, 1);
    merge(top, 2, sub, 2);
    merge(top, 3, top, 6);
    merge(top, 7, sub, 7);
    merge(top, 8, sub, 8);
    merge(sub, 4, sub, 5);
    headerRows = 4;
  } else if (opts.isExpand) {
    const head = pushAt({
      0: 'শাখা',
      1: 'অনুচ্ছেদ',
      2: 'অনিয়ম',
      3: 'পদক্ষেপ',
      4: 'শ্রেণীকৃত ঋণ আদায়',
      5: 'শ্রেণীকৃত ঋণ',
      6: 'নগদ আদায়',
      7: 'অন্যান্য আদায়',
      8: 'মোট আদায়',
      9: 'আদায় হার',
      10: 'মোট আদায়',
      11: 'ব্যবস্থাপনা',
      12: 'BB মন্তব্য',
    });
    merge(head, 4, head, 9);
  } else {
    const head = pushAt({
      0: 'শাখা',
      1: 'অনুচ্ছেদ',
      2: 'অনিয়ম',
      3: 'পদক্ষেপ',
      4: 'শ্রেণীকৃত ঋণ আদায়',
      5: 'মোট আদায়',
      6: 'মোট আদায়',
      7: 'ব্যবস্থাপনা',
      8: 'BB মন্তব্য',
    });
    merge(head, 4, head, 5);
  }

  // Body
  for (const section of opts.sections) {
    if (opts.showRowGroups) {
      const banner = pushAt({ 0: section.section });
      merge(banner, 0, banner, colCount - 1);
    }

    for (const item of section.items) {
      if (opts.isExpand) {
        const mainRow = pushAt({
          0: item.branch,
          1: item.para,
          2: item.irregularity,
          3: item.action,
          10: num(item.totalRecovered),
          11: String(item.mgmt ?? ''),
          12: String(item.bb ?? ''),
        });
        editable.set(key(mainRow, 0), { rowId: item.id, field: 'branch' });
        editable.set(key(mainRow, 1), { rowId: item.id, field: 'para' });
        editable.set(key(mainRow, 2), { rowId: item.id, field: 'irregularity' });
        editable.set(key(mainRow, 3), { rowId: item.id, field: 'action' });
        editable.set(key(mainRow, 10), { rowId: item.id, field: 'totalRecovered' });
        editable.set(key(mainRow, 11), { rowId: item.id, field: 'mgmt' });
        editable.set(key(mainRow, 12), { rowId: item.id, field: 'bb' });
        format(mainRow, 10, mainRow, 10, amount);

        const lastRow = mainRow + item.years.length;
        [0, 1, 2, 3, 10, 11, 12].forEach((c) => merge(mainRow, c, lastRow, c));

        rowGroups.push({ rowId: item.id, r1: mainRow, r2: lastRow });
        for (let r = mainRow; r <= lastRow; r++) rowIds.set(r, item.id);

        item.years.forEach((y) => {
          const total = yearTotal(y);
          const rate = num(y.classified) ? total / num(y.classified) : '';
          const row = pushAt({
            4: y.year,
            5: num(y.classified),
            6: num(y.cash),
            7: num(y.other),
            8: total,
            9: rate,
          });
          const a1 = row + 1;
          formulas.set(key(row, 8), `=G${a1}+H${a1}`);
          formulas.set(key(row, 9), `=IF(F${a1}=0,"",I${a1}/F${a1})`);
          format(row, 5, row, 8, amount);
          format(row, 9, row, 9, '0.0%');
          editable.set(key(row, 5), { rowId: item.id, field: 'classified', year: y.year });
          editable.set(key(row, 6), { rowId: item.id, field: 'cash', year: y.year });
          editable.set(key(row, 7), { rowId: item.id, field: 'other', year: y.year });
          // computed cells get refs too, so they keep their names and stay read-only
          editable.set(key(row, 8), { rowId: item.id, field: 'total', year: y.year });
          editable.set(key(row, 9), { rowId: item.id, field: 'rate', year: y.year });
        });
      } else {
        const sumCls = item.years.reduce((a, y) => a + num(y.classified), 0);
        const sumRec = item.years.reduce((a, y) => a + yearTotal(y), 0);
        const row = pushAt({
          0: item.branch,
          1: item.para,
          2: item.irregularity,
          3: item.action,
          4: sumCls,
          5: sumRec,
          6: num(item.totalRecovered),
          7: String(item.mgmt ?? ''),
          8: String(item.bb ?? ''),
        });
        [['branch', 0], ['para', 1], ['irregularity', 2], ['action', 3], ['totalRecovered', 6], ['mgmt', 7], ['bb', 8]].forEach(
          ([field, c]) => editable.set(key(row, c as number), { rowId: item.id, field: field as string }),
        );
        format(row, 4, row, 6, amount);

        rowGroups.push({ rowId: item.id, r1: row, r2: row });
        rowIds.set(row, item.id);
      }
    }
  }

  // Signatory footer
  const third = Math.floor(colCount / 3);
  const sig = pushAt({ 0: 'Prepared By (Officer)', [third]: 'Verified By (Compliance Head)', [third * 2]: 'Approved By (MD)' });
  merge(sig, 0, sig, third - 1);
  merge(sig, third, sig, third * 2 - 1);
  merge(sig, third * 2, sig, colCount - 1);

  return {
    values,
    editable,
    rowIds,
    rowGroups,
    columnLabels,
    merges,
    formulas,
    formats,
    styles,
    widths,
    rowHeights: {},
    skipRows: [],
    rowCount: values.length,
    colCount,
    headerRows,
  };
}
