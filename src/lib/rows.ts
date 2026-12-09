import type { ReportRow, RowSection } from '../types';

export function groupSections(rows: ReportRow[], showSecondGroup: boolean): RowSection[] {
  const groups: RowSection[] = [];
  for (const r of rows) {
    let g = groups.find((x) => x.section === r.section);
    if (!g) {
      g = { section: r.section, items: [] };
      groups.push(g);
    }
    g.items.push(r);
  }
  return showSecondGroup ? groups : groups.slice(0, 1);
}
