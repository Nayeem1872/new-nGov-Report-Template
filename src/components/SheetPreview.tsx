import { useEffect, useMemo } from 'react';
import type { SheetDoc } from '../lib/sheetDoc';
import type { SheetStyle } from '../lib/sheetLayout';

const INK = '#0f172a';
const LINE = '#cbd5e1';
const STRONG = '#94a3b8';
const HEAD_BG = '#f1f5f9';
const BANNER_BG = '#f8fafc';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Excel serial date (1900 system) to a `dd-mmm-yy` label. */
function formatDate(serial: number): string {
  const d = new Date(Math.round((serial - 25569) * 86400000));
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${dd}-${MONTHS[d.getUTCMonth()]}-${String(d.getUTCFullYear()).slice(2)}`;
}

/** Render an Excel number format (`#,##0.00`, `0.0%`, `#,##0.00" Crore"`, `dd-mmm-yy`). */
function formatNumber(value: number, pattern: string): string {
  if (!Number.isFinite(value)) return '';
  if (/mmm|dd|yy/i.test(pattern.replace(/"[^"]*"/g, ''))) return formatDate(value);
  const suffix = pattern.match(/"([^"]*)"/)?.[1] ?? '';
  const percent = pattern.includes('%');
  const decimals = (pattern.split('.')[1] ?? '').replace(/[^0]/g, '').length;
  const n = percent ? value * 100 : value;
  const body = n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${body}${percent ? '%' : ''}${suffix}`;
}

/** Excel's HTML import wants the format code escaped, e.g. `\#\,\#\#0\.00`. */
const excelFormatCode = (pattern: string): string =>
  pattern.replace(/[.,#]/g, (m) => `\\${m}`).replace(/"/g, '\\"');

const numericFallback = (value: number): string =>
  value.toLocaleString('en-US', { maximumFractionDigits: 2 });

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Read-only "what the exported Excel looks like" preview of the live sheet.
 * Deliberately ignores the Case A assignment tints (light green) and any
 * selection state, so the paper shows the finished document only.
 */
export function SheetPreview({
  doc,
  fileName = 'sheet',
  onClose,
}: {
  doc: SheetDoc;
  fileName?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const { anchors, covered } = useMemo(() => {
    const anchors = new Map<string, { rs: number; cs: number }>();
    const covered = new Set<string>();
    doc.merges.forEach((m) => {
      anchors.set(`${m.r1},${m.c1}`, { rs: m.r2 - m.r1 + 1, cs: m.c2 - m.c1 + 1 });
      for (let r = m.r1; r <= m.r2; r++) {
        for (let c = m.c1; c <= m.c2; c++) {
          if (r !== m.r1 || c !== m.c1) covered.add(`${r},${c}`);
        }
      }
    });
    return { anchors, covered };
  }, [doc.merges]);

  const styleAt = (r: number, c: number): SheetStyle | undefined => {
    let hit: SheetStyle | undefined;
    doc.styles.forEach((s) => {
      if (s.r1 <= r && r <= s.r2 && s.c1 <= c && c <= s.c2) hit = s;
    });
    return hit;
  };

  const patternAt = (r: number, c: number): string | undefined => {
    const f = doc.formats.find((x) => x.r1 <= r && r <= x.r2 && x.c1 <= c && c <= x.c2);
    return f?.pattern;
  };

  /** One resolved cell: everything the preview table and the export need. */
  const cellAt = (r: number, c: number) => {
    const span = anchors.get(`${r},${c}`);
    const st = styleAt(r, c);
    const raw = doc.values[r]?.[c];
    const pattern = patternAt(r, c);
    const isHead = r < doc.headerRows;
    const banner = !!span && span.rs === 1 && span.cs >= 3;
    // The document title and the prose/spacing bands are merged right across
    // the page, so they read as printed text, not as grid rows.
    const plain =
      !!span && span.rs === 1 && span.cs === doc.colCount && (isHead || doc.skipRows.includes(r));
    const numeric = typeof raw === 'number';
    // a bold, not-full-width skip row is one of the tables' own headings
    const headish = isHead || (!plain && doc.skipRows.includes(r) && !!st?.bold);
    const align =
      st?.align ?? (banner ? 'left' : headish ? 'center' : numeric ? 'right' : 'left');
    return {
      span,
      raw,
      pattern,
      numeric,
      plain,
      banner,
      headish,
      align,
      strong: headish || banner || r === 0 || !!st?.bold,
      size: r === 0 ? 12 : (st?.size ?? 11),
      wrap: !!st?.wrap,
      text:
        typeof raw === 'number'
          ? pattern
            ? formatNumber(raw, pattern)
            : numericFallback(raw)
          : String(raw ?? ''),
    };
  };

  const totalWidth = Math.max(
    960,
    doc.widths.slice(0, doc.colCount).reduce((a, w) => a + (w || 100), 0),
  );

  /** Download the same table as an Excel workbook (Excel reads HTML tables). */
  const download = () => {
    const head = '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8" />'
      + '<style>td{mso-number-format:General;}</style></head><body><table border="0" cellspacing="0" cellpadding="0">';
    const rows: string[] = [];
    doc.values.forEach((_, r) => {
      const cells: string[] = [];
      for (let c = 0; c < doc.colCount; c++) {
        if (covered.has(`${r},${c}`)) continue;
        const cell = cellAt(r, c);
        const style = [
          `font-family:Calibri,Arial,sans-serif`,
          `font-size:${cell.size}pt`,
          `font-weight:${cell.strong ? 700 : 400}`,
          `text-align:${cell.align}`,
          `vertical-align:middle`,
          cell.plain ? 'border:none' : `border:0.5pt solid ${cell.headish ? STRONG : LINE}`,
          `background:${cell.plain ? '#FFFFFF' : cell.headish ? HEAD_BG : cell.banner ? BANNER_BG : '#FFFFFF'}`,
          cell.numeric && cell.pattern ? `mso-number-format:${excelFormatCode(cell.pattern)}` : '',
          'mso-data-placement:same-cell',
        ]
          .filter(Boolean)
          .join(';');
        const spanAttr = [
          cell.span && cell.span.cs > 1 ? ` colspan="${cell.span.cs}"` : '',
          cell.span && cell.span.rs > 1 ? ` rowspan="${cell.span.rs}"` : '',
        ].join('');
        cells.push(`<td${spanAttr} style="${style}">${escapeHtml(cell.text)}</td>`);
      }
      rows.push(`<tr style="height:${doc.rowHeights[r] ?? 18}px">${cells.join('')}</tr>`);
    });
    const html = `${head}${rows.join('')}</table></body></html>`;
    const blob = new Blob([`\ufeff${html}`], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.xls`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-auto bg-slate-900/55 p-2 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Excel preview"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full flex-col overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-black/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h2 className="text-sm font-semibold text-slate-900">Excel Preview</h2>
          <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
            {doc.colCount} কলাম · {doc.values.length} সারি
          </span>
          <span className="text-[11px] text-slate-500">
            লাইভ শীট থেকেই তৈরি — শুধু দেখার জন্য, এখানে কিছু বদলাবে না।
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={download}
              className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              ⬇ ডাউনলোড (Excel)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900"
            >
              বন্ধ ✕
            </button>
          </span>
        </div>

        <div className="flex-1 overflow-auto bg-slate-200/60 p-2 sm:p-3">
          <div className="w-full bg-white shadow-md ring-1 ring-slate-300">
            <table
              className="w-full border-collapse"
              style={{ tableLayout: 'fixed', width: '100%', minWidth: totalWidth, color: INK }}
            >
              <colgroup>
                {Array.from({ length: doc.colCount }, (_, c) => (
                  <col key={c} style={{ width: doc.widths[c] || 100 }} />
                ))}
              </colgroup>
              <tbody>
                {doc.values.map((_, r) => (
                  <tr key={r} style={{ height: doc.rowHeights[r] }}>
                    {Array.from({ length: doc.colCount }, (_, c) => {
                      if (covered.has(`${r},${c}`)) return null;
                      const cell = cellAt(r, c);
                      return (
                        <td
                          key={c}
                          rowSpan={cell.span && cell.span.rs > 1 ? cell.span.rs : undefined}
                          colSpan={cell.span && cell.span.cs > 1 ? cell.span.cs : undefined}
                          style={{
                            border: cell.plain ? 'none' : `1px solid ${cell.headish ? STRONG : LINE}`,
                            background: cell.plain
                              ? '#FFFFFF'
                              : cell.headish
                                ? HEAD_BG
                                : cell.banner
                                  ? BANNER_BG
                                  : '#FFFFFF',
                            padding: '4px 6px',
                            fontSize: cell.size,
                            fontWeight: cell.strong ? 600 : 400,
                            textAlign: cell.align,
                            verticalAlign: 'middle',
                            whiteSpace: cell.numeric && !cell.wrap ? 'nowrap' : 'pre-wrap',
                            overflowWrap: 'anywhere',
                            overflow: 'hidden',
                            lineHeight: 1.35,
                            fontVariantNumeric: cell.numeric ? 'tabular-nums' : undefined,
                          }}
                        >
                          {cell.text}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200 bg-white px-4 py-2 text-[11px] text-slate-500">
          <span>Assign-এর হালকা সবুজ রঙ প্রিভিউতে দেখানো হয় না — এটি ফাইনাল ডকুমেন্টের রূপ।</span>
          <span className="ml-auto font-mono text-slate-400">Esc চাপলে বন্ধ হবে</span>
        </div>
      </div>
    </div>
  );
}
