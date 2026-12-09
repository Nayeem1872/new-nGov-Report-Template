import type { SheetLayout } from './sheetLayout';

/** Empty grid the user fills by hand: no merges, no formulas. Row 1 is the
 * header row, so whatever they type there becomes the column name in the
 * Case A -> Case D handoff and the row stays frozen while scrolling. */
const ROWS = 30;
const COLS = 8;
const WIDTH = 110;

export function buildBlankLayout(): SheetLayout {
  const values = Array.from({ length: ROWS }, () => new Array<string | number>(COLS).fill(''));
  return {
    values,
    editable: new Map(),
    rowIds: new Map(),
    rowGroups: [],
    columnLabels: {},
    merges: [],
    formulas: new Map(),
    formats: [],
    styles: [],
    widths: new Array<number>(COLS).fill(WIDTH),
    rowHeights: {},
    skipRows: [],
    rowCount: ROWS,
    colCount: COLS,
    headerRows: 1,
  };
}
