import type { SheetLayout, SheetMerge, SheetStyle } from './sheetLayout';

/**
 * A printed-financial-statement layout (Dutch-Bangla Bank Q1 2012 style balance
 * sheet) as a real sheet: merged tiered headers, grouped headings, indented line
 * items, subtotals and bold totals. Figures are transcribed from the reference
 * scan and are approximate where the scan is illegible — this is a demo template.
 */

type Kind = 'section' | 'item' | 'subtotal' | 'total' | 'label';

interface Line {
  kind: Kind;
  label: string;
  /** 31-Mar-12 Main Operation, Off-shore, Total, 31-Dec-11, 31-Mar-11 */
  nums?: [number | null, number | null, number | null, number | null, number | null];
}

const COLS = 6;

const LINES: Line[] = [
  { kind: 'section', label: 'PROPERTY AND ASSETS' },

  { kind: 'label', label: 'Cash' },
  {
    kind: 'item',
    label: '   In hand (including foreign currencies)',
    nums: [4828805739, null, 4828805739, 3335980333, 4421343634],
  },
  {
    kind: 'item',
    label: '   Balance with Bangladesh Bank and its agent bank (s)',
    nums: [7411323206, null, 7411323206, 7300399506, 6046403465],
  },
  { kind: 'subtotal', label: '', nums: [12238106945, null, 12238106945, 10636239824, 10459787099] },

  { kind: 'label', label: 'Balance with other banks and financial institutions' },
  {
    kind: 'item',
    label: '   In Bangladesh',
    nums: [2353609493, 1156808, 2355665293, 4526498169, 395814302],
  },
  {
    kind: 'item',
    label: '   Outside Bangladesh',
    nums: [100672435, null, 100672435, 354162232, 5546801],
  },
  { kind: 'subtotal', label: '', nums: [2482226950, 1156808, 2394382858, 4880358019, 401287366] },

  {
    kind: 'item',
    label: 'Money at call and short notice',
    nums: [6700000000, null, 6700000000, 5700000000, 750000000],
  },

  { kind: 'label', label: 'Investments' },
  {
    kind: 'item',
    label: '   Government',
    nums: [10038555583, null, 10038555583, 9730390385, 9713129496],
  },
  {
    kind: 'item',
    label: '   Others',
    nums: [1677365434, null, 1677365434, 1167263434, 265905636],
  },
  { kind: 'subtotal', label: '', nums: [11205939017, null, 11205939017, 10897613819, 9979135132] },

  { kind: 'label', label: 'Loans and advances' },
  {
    kind: 'item',
    label: '   Loans, cash credits, overdrafts, etc.',
    nums: [74630815327, null, 74630815327, 69584659755, 63999868618],
  },
  {
    kind: 'item',
    label: '   Bills purchased and discounted',
    nums: [7772931946, 416363000, 8188735896, 8597079688, 7731747477],
  },
  { kind: 'item', label: '   Lease receivables', nums: [82410315, null, 82410315, 79274295, 98136420] },
  { kind: 'subtotal', label: '', nums: [82410315273, 416363000, 82826359273, 78268580724, 73704327515] },

  {
    kind: 'item',
    label: 'Fixed assets including land, building, furniture and fixtures',
    nums: [3192048720, null, 3192048720, 3317470367, 3599601039],
  },
  { kind: 'item', label: 'Other assets', nums: [8977265467, null, 8977265467, 7405207371, 5610506296] },
  { kind: 'item', label: 'Non-banking assets', nums: [null, null, null, null, null] },
  {
    kind: 'total',
    label: 'TOTAL ASSETS',
    nums: [126096719498, 417520208, 126514239706, 121123020422, 103018645447],
  },

  { kind: 'section', label: 'LIABILITIES AND CAPITAL' },

  {
    kind: 'item',
    label: 'Borrowings from other banks, financial institutions and agents',
    nums: [5434397696, 409269054, 5843666750, 6117341675, 3500582415],
  },

  { kind: 'label', label: 'Deposits and other accounts' },
  {
    kind: 'item',
    label: '   Current accounts and other accounts',
    nums: [13985836734, null, 13985836734, 13311490990, 12109306309],
  },
  { kind: 'item', label: '   Bills payable', nums: [1275702199, null, 1275702199, 1242240379, 1174389691] },
  {
    kind: 'item',
    label: '   Savings bank deposits',
    nums: [30098089672, null, 30098089672, 27680118706, 25657590776],
  },
  {
    kind: 'item',
    label: '   Term deposits',
    nums: [44175145653, null, 44175145653, 45010624335, 43413076104],
  },
  { kind: 'subtotal', label: '', nums: [89534774258, null, 89534774258, 87244474410, 82354362880] },

  { kind: 'item', label: 'Other liabilities', nums: [13966840995, 8251725, 13975092720, 12024175839, 10761945940] },
  { kind: 'item', label: 'Subordinated loans', nums: [100000000, null, 100000000, 100000000, 100000000] },
  {
    kind: 'total',
    label: 'TOTAL LIABILITIES',
    nums: [109035013949, 417520779, 109452534728, 105583992124, 96716891235],
  },
];

export function buildBalanceSheetLayout(amountPattern: string): SheetLayout {
  const values: (string | number)[][] = [];
  const merges: SheetMerge[] = [];
  const formats: (SheetMerge & { pattern: string })[] = [];
  const styles: SheetStyle[] = [];

  const push = (cells: Record<number, string | number>): number => {
    const row = new Array<string | number>(COLS).fill('');
    Object.entries(cells).forEach(([i, v]) => {
      row[Number(i)] = v;
    });
    values.push(row);
    return values.length - 1;
  };
  const merge = (r1: number, c1: number, r2: number, c2: number) => merges.push({ r1, c1, r2, c2 });
  const style = (r1: number, c1: number, r2: number, c2: number, extra: Omit<SheetStyle, 'r1' | 'c1' | 'r2' | 'c2'>) =>
    styles.push({ r1, c1, r2, c2, ...extra });

  // Titles
  const t0 = push({ 0: 'Dutch-Bangla Bank Limited' });
  merge(t0, 0, t0, COLS - 1);
  style(t0, 0, t0, COLS - 1, { bold: true, align: 'center', size: 14 });

  const t1 = push({ 0: 'Financial Statements For the First Quarter ended 31 March 2012' });
  merge(t1, 0, t1, COLS - 1);
  style(t1, 0, t1, COLS - 1, { bold: true, align: 'center', size: 11 });

  const t2 = push({ 0: 'BALANCE SHEET' });
  merge(t2, 0, t2, COLS - 1);
  style(t2, 0, t2, COLS - 1, { bold: true, align: 'center', size: 12 });

  const t3 = push({ 0: 'As at 31 March 2012 (Provisional & Unaudited)' });
  merge(t3, 0, t3, COLS - 1);
  style(t3, 0, t3, COLS - 1, { align: 'center' });

  const t4 = push({ 0: '(Main Operation and Off-shore Banking Unit)' });
  merge(t4, 0, t4, COLS - 1);
  style(t4, 0, t4, COLS - 1, { align: 'center' });

  // Two-tier column headers
  const h0 = push({
    0: 'PROPERTY AND ASSETS',
    1: '31-Mar-12',
    4: '31-Dec-11',
    5: '31-Mar-11',
  });
  const h1 = push({ 1: 'Main Operation', 2: 'Off-shore', 3: 'Total', 4: 'Total (Audited)', 5: 'Total' });
  merge(h0, 0, h1, 0);
  merge(h0, 1, h0, 3);
  merge(h0, 4, h1, 4);
  merge(h0, 5, h1, 5);
  style(h0, 0, h1, COLS - 1, { bold: true, align: 'center' });
  style(h0, 0, h1, 0, { align: 'left' });
  // the date labels are parsed to real dates, so keep them readable as text-like dates
  formats.push({ r1: h0, c1: 1, r2: h0, c2: COLS - 1, pattern: 'dd-mmm-yy' });

  const headerRows = values.length;

  LINES.forEach((line) => {
    if (line.kind === 'section') {
      const r = push({ 0: line.label });
      merge(r, 0, r, COLS - 1);
      style(r, 0, r, COLS - 1, { bold: true });
      return;
    }
    const cells: Record<number, string | number> = { 0: line.label };
    line.nums?.forEach((n, i) => {
      if (n != null) cells[i + 1] = n;
    });
    const r = push(cells);
    const bold = line.kind === 'total' || line.kind === 'subtotal' || line.kind === 'label';
    style(r, 0, r, COLS - 1, { bold, align: undefined });
    style(r, 0, r, 0, { align: 'left', bold });
    style(r, 1, r, COLS - 1, { align: 'right', bold });
    formats.push({ r1: r, c1: 1, r2: r, c2: COLS - 1, pattern: amountPattern });
  });

  return {
    values,
    editable: new Map(),
    rowIds: new Map(),
    rowGroups: [],
    columnLabels: {
      0: 'বিবরণ (Particulars)',
      1: '31-Mar-12 · Main Operation',
      2: '31-Mar-12 · Off-shore',
      3: '31-Mar-12 · Total',
      4: '31-Dec-11 · Total',
      5: '31-Mar-11 · Total',
    },
    merges,
    formulas: new Map(),
    formats,
    styles,
    widths: [330, 130, 110, 140, 150, 140],
    rowHeights: {},
    skipRows: [],
    rowCount: values.length,
    colCount: COLS,
    headerRows,
  };
}
