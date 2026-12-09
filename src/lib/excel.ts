import type { RowSection } from '../types';

export const CASE_A_COL_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];

export interface ExcelStats {
  totalCols: number;
  rows: number;
  merges: number;
}

/** Mirrors the row/merge counting of the compiled grid so the panel can report it. */
export function computeExcelStats(opts: {
  showSuperHeader: boolean;
  showRowGroups: boolean;
  isExpand: boolean;
  sections: RowSection[];
}): ExcelStats {
  const totalCols = opts.isExpand ? 13 : 9;
  let rowNum = 1;
  let mergeCount = 0;

  rowNum += 2;
  mergeCount += 2;

  if (opts.showSuperHeader) {
    rowNum += 2;
    mergeCount += 5;
  } else {
    rowNum += 1;
  }

  for (const sec of opts.sections) {
    if (opts.showRowGroups) {
      rowNum += 1;
      mergeCount += 1;
    }
    for (const item of sec.items) {
      if (opts.isExpand) {
        rowNum += 1 + item.years.length;
        mergeCount += 7;
      } else {
        rowNum += 1;
      }
    }
  }

  rowNum += 1;
  mergeCount += 3;

  return { totalCols, rows: rowNum - 1, merges: mergeCount };
}
