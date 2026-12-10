import { useEffect, useRef, useState } from 'react';
import { UniverSheetsCorePreset } from '@univerjs/preset-sheets-core';
import UniverPresetSheetsCoreEnUS from '@univerjs/preset-sheets-core/locales/en-US';
import { LocaleType, createUniver, mergeLocales } from '@univerjs/presets';
import '@univerjs/preset-sheets-core/lib/index.css';
import { DEFAULT_SUPER_TITLE } from '../data';
import { findColumn } from '../lib/access';
import { groupSections } from '../lib/rows';
import { buildSheetLayout, type SheetMerge } from '../lib/sheetLayout';
import { buildBalanceSheetLayout } from '../lib/balanceSheet';
import { buildBlankLayout } from '../lib/blankSheet';
import { buildPsiLayout } from '../lib/psiReport';
import { setSheetRunner } from '../lib/sheetCommands';
import type { SheetTemplate } from '../types';
import {
  deriveDoc,
  layoutFromDoc,
  sheetStamp,
  shiftCellRefs,
  shiftLabels,
  type Assignment,
  type SheetDoc,
} from '../lib/sheetDoc';
import { useStore } from '../store';
import type { SheetCellRef } from '../lib/sheetLayout';
import { SheetPreview } from './SheetPreview';

const PATTERNS = ['#,##0.00', '#,##0', '0.00'];
const WHITE = '#FFFFFF';
/** Ticked column. */
const COL_FILL = '#F0FDF4';
/** Picked sheet row. */
const ROW_FILL = '#DCFCE7';
/** Ticked column inside the picked row. */
const BOTH_FILL = '#A7F3D0';
const STRUCTURAL = /insert-(row|col)|remove-(row|col)|move-(row|col)/;

const TEMPLATES: { id: SheetTemplate; label: string }[] = [
  { id: 'ngov', label: 'nGov পরিপালন' },
  { id: 'balance', label: 'BALANCE SHEET' },
  { id: 'psi', label: 'Price Sensitive Information' },
  { id: 'blank', label: '＋ Blank Excel' },
];

interface StructuralParams {
  range?: { startRow: number; startColumn: number; endRow: number; endColumn: number };
  value?: number;
  direction?: number;
}

/** just the sheet methods the add buttons need. */
interface SheetHandle {
  insertRowAfter(row: number): unknown;
  insertColumnAfter(col: number): unknown;
  getLastRow(): number;
  getLastColumn(): number;
}

const mergeAnchor = (merges: SheetMerge[], row: number): number => {
  const m = merges.find((x) => x.r1 < row && row <= x.r2 && x.c1 === 0);
  return m ? m.r1 : row;
};

const mergeHeight = (merges: SheetMerge[], anchor: number): number =>
  merges
    .filter((m) => m.r1 === anchor && m.c1 <= 3)
    .reduce((max, m) => Math.max(max, m.r2 - m.r1 + 1), 1);

/**
 * Live Univer sheet over the Case A report. The sheet is the source of truth:
 * inserted rows/columns are mirrored into the store and become assignable
 * columns for the Case A -> Case D handoff.
 */
export function SheetEditor() {
  const { state, actions } = useStore();
  const storeRef = useRef({ state, actions });
  storeRef.current = { state, actions };

  const hostRef = useRef<HTMLDivElement>(null);
  const paintRef = useRef<((a: Assignment | null) => void) | null>(null);
  const sheetRef = useRef<SheetHandle | null>(null);
  const [freeze, setFreeze] = useState(true);
  const [liveFormulas, setLiveFormulas] = useState(true);
  const [amountPattern, setAmountPattern] = useState(PATTERNS[0]);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const container = document.createElement('div');
    container.style.height = '620px';
    container.style.width = '100%';
    host.appendChild(container);

    const { univer, univerAPI } = createUniver({
      locale: LocaleType.EN_US,
      locales: {
        [LocaleType.EN_US]: mergeLocales(UniverPresetSheetsCoreEnUS),
      },
      presets: [UniverSheetsCorePreset({ container })],
    });

    const workbook = univerAPI.createWorkbook({});
    const sheet = workbook.getActiveSheet();
    sheetRef.current = sheet as unknown as SheetHandle;
    setSheetRunner((cmd) => {
      const live = sheetRef.current;
      if (!live) return;
      if (cmd === 'row') live.insertRowAfter(live.getLastRow());
      else live.insertColumnAfter(live.getLastColumn());
    });
    const s0 = storeRef.current.state;
    const stamp = sheetStamp(s0);
    const saved = s0.sheet;
    const reuse = !!saved && saved.key === stamp;

    const base = reuse
      ? layoutFromDoc(saved)
      : s0.sheetTemplate === 'blank'
        ? buildBlankLayout()
      : s0.sheetTemplate === 'balance'
        ? buildBalanceSheetLayout(amountPattern)
        : s0.sheetTemplate === 'psi'
          ? buildPsiLayout(amountPattern)
        : buildSheetLayout({
            sections: groupSections(s0.rows, s0.showSecondGroup),
            docTitle: s0.docTitle,
            docMeta: s0.docMeta,
            superTitle: s0.superHeaderTitle.trim() || DEFAULT_SUPER_TITLE,
            showSuperHeader: s0.showSuperHeader,
            showRowGroups: s0.showRowGroups,
            isExpand: s0.subMode === 'EXCEL_AUTO',
            amountPattern,
          });

    sheet.getRange(0, 0, base.rowCount, base.colCount).setValues(base.values);
    base.merges.forEach((m) =>
      sheet
        .getRange(m.r1, m.c1, m.r2 - m.r1 + 1, m.c2 - m.c1 + 1)
        .merge({ defaultMerge: true }),
    );
    base.formats.forEach((f) =>
      sheet
        .getRange(f.r1, f.c1, f.r2 - f.r1 + 1, f.c2 - f.c1 + 1)
        .setNumberFormat(f.pattern),
    );
    base.styles.forEach((st) => {
      const range = sheet.getRange(st.r1, st.c1, st.r2 - st.r1 + 1, st.c2 - st.c1 + 1);
      if (st.bold) range.setFontWeight('bold');
      // "normal" is Univer's right alignment
      if (st.align) range.setHorizontalAlignment(st.align === 'right' ? 'normal' : st.align);
      if (st.size) range.setFontSize(st.size);
      if (st.wrap) range.setWrap(true);
    });
    if (!reuse && liveFormulas) {
      base.formulas.forEach((formula, cellKey) => {
        const [r, c] = cellKey.split(',').map(Number);
        sheet.getRange(r, c).setFormula(formula);
      });
    }
    base.widths.forEach((w, i) => sheet.setColumnWidth(i, w));
    Object.entries(base.rowHeights).forEach(([row, height]) => sheet.setRowHeight(Number(row), height));
    if (freeze) sheet.setFrozenRows(base.headerRows);

    /** Cell -> row/field refs, shifted when rows/columns are inserted or removed. */
    let cellRefs: Record<string, SheetCellRef> = Object.fromEntries(base.editable);
    /** Column names travel with their column on insert/delete too. */
    let columnLabels: Record<number, string> = { ...base.columnLabels };

    const readDoc = (): SheetDoc => {
      const lastRow = Math.max(sheet.getLastRow(), base.headerRows);
      const lastCol = Math.max(sheet.getLastColumn(), base.colCount - 1);
      const grid = sheet.getRange(0, 0, lastRow + 1, lastCol + 1).getValues() ?? [];
      const values = grid as unknown as (string | number)[][];
      const merges = (sheet.getMergeData() ?? []).map((r) => ({
        r1: r.getRow(),
        c1: r.getColumn(),
        r2: r.getLastRow(),
        c2: r.getLastColumn(),
      }));
      const widths = Array.from({ length: lastCol + 1 }, (_, i) => sheet.getColumnWidth(i));
      return deriveDoc({
        key: stamp,
        values,
        merges,
        widths,
        formats: base.formats,
        // carry the layout's align/size/bold so the preview matches the sheet
        styles: base.styles,
        headerRows: base.headerRows,
        rowHeights: base.rowHeights,
        skipRows: base.skipRows,
        colCount: lastCol + 1,
        cellRefs,
        columnLabels,
      });
    };

    // Paint the handoff conditions: ticked columns light green, the picked row a
    // step darker, and their intersection the strongest green.
    // A fill hides the cell lines, so the blank sheet clears the body instead of
    // painting it white and keeps normal Excel gridlines. setBackground asks for
    // a string but Univer accepts null as "no fill".
    const clearFill = (s0.sheetTemplate === 'blank' ? null : WHITE) as unknown as string;
    const paint = (assignment: Assignment | null) => {
      const doc = readDoc();
      const bodyStart = base.headerRows;
      const bodyEnd = Math.max(doc.values.length - 1, bodyStart);
      const span = bodyEnd - bodyStart + 1;
      if (span <= 0) return;
      sheet.getRange(bodyStart, 0, span, doc.colCount).setBackground(clearFill);
      const cols = assignment
        ? [...new Set(assignment.cols)].filter((c) => c >= 0 && c < doc.colCount).sort((a, b) => a - b)
        : [];
      cols.forEach((c) => sheet.getRange(bodyStart, c, span, 1).setBackground(COL_FILL));
      if (!assignment) return;
      assignment.sheetRows.forEach((rowIndex) => {
        const anchor = mergeAnchor(doc.merges, rowIndex);
        if (anchor < bodyStart) return;
        const height = mergeHeight(doc.merges, anchor);
        sheet.getRange(anchor, 0, height, doc.colCount).setBackground(ROW_FILL);
        cols.forEach((c) => sheet.getRange(anchor, c, height, 1).setBackground(BOTH_FILL));
      });
    };
    paintRef.current = paint;

    // Mirror the whole sheet (values, merges, widths) into the store.
    const mirror = () => {
      const latest = storeRef.current.state;
      const act = storeRef.current.actions;
      const doc = readDoc();
      act.syncSheet(doc);
      Object.entries(cellRefs).forEach(([cellKey, ref]) => {
        const [r, c] = cellKey.split(',').map(Number);
        const next = doc.values[r]?.[c];
        const row = latest.rows.find((x) => x.id === ref.rowId);
        if (!row) return;
        const col = findColumn(latest.customCols, ref.field);
        if (col?.computed) return;
        const current = ref.year
          ? (row.years.find((y) => y.year === ref.year)?.[ref.field] ?? '')
          : (row[ref.field] ?? '');
        if (col?.numeric) {
          if (Number(next ?? 0) !== Number(current ?? 0)) {
            act.editCell(ref.rowId, ref.field, Number(next ?? 0), ref.year);
          }
        } else if (String(next ?? '') !== String(current ?? '')) {
          act.editCell(ref.rowId, ref.field, String(next ?? ''), ref.year);
        }
      });
    };

    mirror();
    const firstDoc = readDoc();
    paint(
      storeRef.current.state.assignment ??
        (s0.sheetTemplate === 'blank'
          ? null
          : {
              userId: s0.branch.userId,
              sheetRows: [firstDoc.rows[0]?.index ?? base.headerRows],
              cols: firstDoc.columns.filter((c) => c.numeric && c.fillRate >= 0.5).map((c) => c.index),
            }),
    );

    let timer = 0;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(mirror, 220);
    };

    const disposable = univerAPI.addEvent(univerAPI.Event.CommandExecuted, (event) => {
      const id = String(event.id ?? '');
      // only the command shifts refs; the mutation fires for the same insert again
      if (id.startsWith('sheet.command.') && STRUCTURAL.test(id)) {
        const p = (event.params ?? {}) as StructuralParams;
        const r = p.range;
        if (r) {
          const isRow = /row/.test(id);
          const count = Math.max(
            1,
            Number(p.value) || (isRow ? r.endRow - r.startRow + 1 : r.endColumn - r.startColumn + 1),
          );
          const inserting = id.includes('insert');
          // range.startRow/Column is where the new row/column lands, for insert and delete alike
          const at = isRow ? r.startRow : r.startColumn;
          cellRefs = shiftCellRefs(cellRefs, isRow ? 0 : 1, inserting ? 'insert' : 'remove', at, count);
          if (!isRow) {
            columnLabels = shiftLabels(columnLabels, 1, inserting ? 'insert' : 'remove', at, count);
          }
        }
      }
      schedule();
    });

    // Dragging the mouse over cells reads that rectangle into the store, so the
    // handoff bar can offer an OK button for exactly those rows and columns.
    // A single cell still picks its row (and merged block) straight away.
    const onSelection = univerAPI.addEvent(univerAPI.Event.SelectionChanged, (params) => {
      const sel = (params.selections?.[0] ?? null) as
        | {
            startRow?: number;
            endRow?: number;
            startColumn?: number;
            endColumn?: number;
            range?: { startRow: number; endRow: number; startColumn: number; endColumn: number };
          }
        | null;
      const box = sel?.range ?? sel;
      if (!box || typeof box.startRow !== 'number' || typeof box.startColumn !== 'number') return;
      const r1 = Math.min(box.startRow, box.endRow ?? box.startRow);
      const r2 = Math.max(box.startRow, box.endRow ?? box.startRow);
      const c1 = Math.min(box.startColumn, box.endColumn ?? box.startColumn);
      const c2 = Math.max(box.startColumn, box.endColumn ?? box.startColumn);
      const doc = storeRef.current.state.sheet ?? readDoc();
      if (r1 !== r2 || c1 !== c2) {
        const rows = doc.rows.filter((x) => x.index >= r1 && x.index <= r2).map((x) => x.index);
        const cols = doc.columns.filter((x) => x.index >= c1 && x.index <= c2).map((x) => x.index);
        if (rows.length || cols.length) storeRef.current.actions.setSheetPick({ rows, cols });
        return;
      }
      const anchor = mergeAnchor(doc.merges, r1);
      if (anchor < base.headerRows) return;
      if (storeRef.current.state.assignment?.sheetRows.includes(anchor)) return;
      storeRef.current.actions.setAssignment({ sheetRows: [anchor] });
    });

    return () => {
      window.clearTimeout(timer);
      disposable.dispose();
      onSelection.dispose();
      if (paintRef.current === paint) paintRef.current = null;
      sheetRef.current = null;
      setSheetRunner(null);
      queueMicrotask(() => {
        univer.dispose();
        container.remove();
      });
    };
  }, [freeze, liveFormulas, amountPattern, state.sheetTemplate, state.subMode, state.showSuperHeader, state.showRowGroups, state.showSecondGroup]);

  useEffect(() => {
    paintRef.current?.(state.assignment);
  }, [state.assignment]);

  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
        <span className="font-semibold text-slate-900 whitespace-nowrap">Live Excel Sheet</span>
        <span className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md border border-slate-200 bg-slate-100 p-0.5">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => actions.setSheetTemplate(t.id)}
              className={
                state.sheetTemplate === t.id
                  ? 'rounded border border-emerald-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 shadow-sm whitespace-nowrap'
                  : 'rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap'
              }
            >
              {t.label}
            </button>
          ))}
        </span>
        <span className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const s = sheetRef.current;
              if (s) s.insertRowAfter(s.getLastRow());
            }}
            className="rounded border border-emerald-300 bg-white px-1.5 py-0.5 font-medium text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
          >
            ＋ নতুন সারি
          </button>
          <button
            type="button"
            onClick={() => {
              const s = sheetRef.current;
              if (s) s.insertColumnAfter(s.getLastColumn());
            }}
            className="rounded border border-emerald-300 bg-white px-1.5 py-0.5 font-medium text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
          >
            ＋ নতুন কলাম
          </button>
        </span>
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          disabled={!state.sheet}
          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 font-semibold text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap"
        >
          👁 Excel Preview
        </button>
        <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
        <label
          className="inline-flex items-center gap-1 text-slate-700 whitespace-nowrap"
          title="Freeze header rows"
        >
          <input
            type="checkbox"
            checked={freeze}
            onChange={(e) => setFreeze(e.target.checked)}
            className="accent-emerald-600"
          />
          Freeze<span className="hidden md:inline">&nbsp;header rows</span>
        </label>
        <label
          className="inline-flex items-center gap-1 text-slate-700 whitespace-nowrap"
          title="Excel formulas in মোট / হার"
        >
          <input
            type="checkbox"
            checked={liveFormulas}
            onChange={(e) => setLiveFormulas(e.target.checked)}
            className="accent-emerald-600"
          />
          Formulas<span className="hidden md:inline">&nbsp;in মোট / হার</span>
        </label>
        <label className="inline-flex items-center gap-1 text-slate-700 whitespace-nowrap">
          <span className="hidden sm:inline">Number format</span>
          <select
            value={amountPattern}
            onChange={(e) => setAmountPattern(e.target.value)}
            className="rounded border border-slate-300 bg-white px-1 py-0.5 text-[10px] text-slate-900"
          >
            {PATTERNS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        </span>
        {state.sheetTemplate === 'blank' && (
          <span className="text-[10px] font-medium text-emerald-700 whitespace-nowrap">
            খালি শিট — যেমন চান তেমন রিপোর্ট লিখুন
          </span>
        )}
        <span
          className="ml-auto cursor-help text-[11px] text-slate-400"
          title="Univer engine (Apache-2.0) · নতুন সারি/কলাম যোগ করলে সেটি সাথে সাথে উপরের বারে assign করার তালিকায় আসে · সারিতে ক্লিক = Case D assign-এর সারি · সংখ্যা লিখলে মোট / হার নিজেই বদলায়।"
        >
          ⓘ
        </span>
      </div>

      <div
        ref={hostRef}
        className="h-[620px] w-full border border-slate-300 rounded-lg overflow-hidden bg-white"
      />

      {previewOpen && state.sheet && (
        <SheetPreview
          doc={state.sheet}
          fileName={
            state.sheetTemplate === 'balance'
              ? 'dutch-bangla-balance-sheet'
              : state.sheetTemplate === 'psi'
                ? 'price-sensitive-information'
                : state.sheetTemplate === 'blank'
                  ? 'custom-report'
                  : 'ngov-report'
          }
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}
