import type { SheetLayout, SheetMerge, SheetStyle } from './sheetLayout';

/**
 * "Price Sensitive Information" disclosure page (NCC Bank PLC, Q2 2025) as a real
 * sheet: the paragraphs as wrapped-safe lines (explicit line rows, so they read
 * the same at any zoom), four small tables with their own headers, and the dated
 * signature block. Every table row stays assignable; headings, paragraphs and
 * table header rows are listed in `skipRows` so they never become rows.
 */

const COLS = 6;

export function buildPsiLayout(amountPattern: string): SheetLayout {
  const values: (string | number)[][] = [];
  const merges: SheetMerge[] = [];
  const formats: (SheetMerge & { pattern: string })[] = [];
  const styles: SheetStyle[] = [];
  const rowHeights: Record<number, number> = {};
  const skipRows: number[] = [];

  const push = (cells: Record<number, string | number>, height?: number): number => {
    const row = new Array<string | number>(COLS).fill('');
    Object.entries(cells).forEach(([i, v]) => {
      row[Number(i)] = v;
    });
    values.push(row);
    const r = values.length - 1;
    if (height) rowHeights[r] = height;
    return r;
  };
  const merge = (r1: number, c1: number, r2: number, c2: number) => merges.push({ r1, c1, r2, c2 });
  const style = (r1: number, c1: number, r2: number, c2: number, extra: Omit<SheetStyle, 'r1' | 'c1' | 'r2' | 'c2'>) =>
    styles.push({ r1, c1, r2, c2, ...extra });

  /** full-width document line (title, paragraph line, table heading). */
  const line = (text: string, height: number, extra: Omit<SheetStyle, 'r1' | 'c1' | 'r2' | 'c2'>, skip = true) => {
    const r = push({ 0: text }, height);
    merge(r, 0, r, COLS - 1);
    style(r, 0, r, COLS - 1, { align: 'left', ...extra });
    if (skip) skipRows.push(r);
    return r;
  };
  const gap = (height = 8) => skipRows.push(push({}, height));

  // --- title block -------------------------------------------------------
  line('Price Sensitive Information', 30, { bold: true, align: 'center', size: 13 }, false);
  line(
    'Declaration/disclosure on un-audited Financial Statements for the Second Quarter (Q2) /',
    20,
    { bold: true, align: 'center' },
    false,
  );
  line('Half-Year ended on 30 June 2025 of National Credit and Commerce Bank PLC.', 20, {
    bold: true,
    align: 'center',
  });
  gap(6);

  // --- covering paragraph (explicit lines, as printed) -------------------
  [
    'We are pleased to inform that the Board of Directors of National Credit and Commerce Bank PLC. in its',
    '541st meeting held on August 07, 2025 at 2:30 P.M. among others, approved the Second Quarter',
    '(Q2) / Half-Yearly un-audited Financial Statements of the Bank for the period ended on 30 June 2025',
    'at 3:00 P.M. and declared / disclosed the following financial positions:',
  ].forEach((text) => line(text, 18, {}));
  gap();

  /** one table: title row, header row, then its data rows. */
  const table = (
    title: string,
    headers: string[],
    rows: [number, string, ...(number | null)[]][],
    rowPatterns: string[][],
  ) => {
    line(title, 20, { bold: true, align: 'left' });

    const head = push({ 0: headers[0], 1: headers[1] }, 22);
    headers.slice(2).forEach((h, i) => {
      values[head][i + 2] = h;
    });
    style(head, 0, head, COLS - 1, { bold: true, align: 'center' });
    style(head, 1, head, 1, { align: 'left' });
    skipRows.push(head);

    rows.forEach((row, rowIndex) => {
      const [sl, label, ...nums] = row;
      const cells: Record<number, string | number> = { 0: sl, 1: label };
      nums.forEach((n, i) => {
        if (n != null) cells[i + 2] = n;
      });
      const r = push(cells, 18);
      style(r, 0, r, COLS - 1, { align: 'right' });
      style(r, 0, r, 0, { align: 'center' });
      style(r, 1, r, 1, { align: 'left' });
      (rowPatterns[rowIndex] ?? []).forEach((pattern, i) => {
        if (nums[i] == null) return;
        formats.push({ r1: r, c1: i + 2, r2: r, c2: i + 2, pattern });
      });
    });

    gap(10);
  };

  const crore = `${amountPattern}" Crore"`;
  const num = amountPattern;
  const posHeaders = ['SL No.', 'Particulars', 'As on 30 June 2025', 'As on 30 June 2024'];
  const perfHeaders = [
    'SL No.',
    'Particulars',
    '01 Jan–30 Jun 2025',
    '01 Jan–30 Jun 2024',
    '01 Apr–30 Jun 2025',
    '01 Apr–30 Jun 2024',
  ];

  table(
    'Financial Position (Solo) (BDT)',
    posHeaders,
    [
      [1, 'Net Asset Value (NAV)', 2569.82, 2477.95],
      [2, 'NAV per Share', 23.14, 22.32],
    ],
    [
      [crore, crore],
      [num, num],
    ],
  );

  table(
    'Financial Performance (Solo) (BDT)',
    perfHeaders,
    [
      [1, 'Earnings Per Share (EPS)', 1.04, 0.67, 0.78, 0.52],
      [2, 'Net Operating Cash Flow Per Share (NOCFPS)', 11.31, 0.85],
    ],
    [
      [num, num, num, num],
      [num, num],
    ],
  );

  table(
    'Financial Position (Consolidated) (BDT)',
    posHeaders,
    [
      [1, 'Net Asset Value (NAV)', 2584.08, 2491.29],
      [2, 'NAV per Share', 23.27, 22.44],
    ],
    [
      [crore, crore],
      [num, num],
    ],
  );

  table(
    'Financial Performance (Consolidated) (BDT)',
    perfHeaders,
    [
      [1, 'Earnings Per Share (EPS)', 1.04, 0.67, 0.79, 0.52],
      [2, 'Net Operating Cash Flow Per Share (NOCFPS)', 11.4, 1.31],
    ],
    [
      [num, num, num, num],
      [num, num],
    ],
  );

  line(
    'The details of the un-audited Second Quarter (Q2) Financial Statements for the period ended on',
    18,
    {},
  );
  line('June 30, 2025 will be available in the website of the Bank.', 18, {});
  gap(22);

  // --- signature block ---------------------------------------------------
  const sigRow = (left?: string, right?: string) => {
    const r = push({}, 18);
    if (left) {
      values[r][0] = left;
      merge(r, 0, r, 2);
      style(r, 0, r, 2, { align: 'left' });
    }
    if (right) {
      values[r][3] = right;
      merge(r, 3, r, COLS - 1);
      style(r, 3, r, COLS - 1, { align: 'right' });
    }
    skipRows.push(r);
  };
  sigRow('Dated: Dhaka', 'Sd/-');
  sigRow('August 07, 2025', 'Md. Monirul Alam, FCS');
  sigRow(undefined, 'Deputy Managing Director &');
  sigRow(undefined, 'Company Secretary');

  return {
    values,
    editable: new Map(),
    rowIds: new Map(),
    rowGroups: [],
    columnLabels: {
      0: 'SL No.',
      1: 'Particulars',
      2: '৩০ জুন ২০২৫ / 01 Jan–30 Jun 2025',
      3: '৩০ জুন ২০২৪ / 01 Jan–30 Jun 2024',
      4: '01 Apr–30 Jun 2025',
      5: '01 Apr–30 Jun 2024',
    },
    merges,
    formulas: new Map(),
    formats,
    styles,
    widths: [56, 290, 165, 165, 165, 165],
    rowHeights,
    skipRows,
    rowCount: values.length,
    colCount: COLS,
    headerRows: 2,
  };
}
