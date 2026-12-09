import { BASE_COLS } from '../data';
import type { AccessColumn, AccessUser, Acl, Perm, ReportRow, YearAmounts } from '../types';
import { fmt, rateText, yearTotal } from './format';

export const columnsOf = (custom: AccessColumn[]): AccessColumn[] => [...BASE_COLS, ...custom];

export const findColumn = (custom: AccessColumn[], key: string): AccessColumn | undefined =>
  columnsOf(custom).find((c) => c.key === key);

export const permOf = (acl: Acl | undefined, key: string): Perm => acl?.cols[key] ?? 'HIDE';

export const usersWithPerm = (
  acl: Record<string, Acl>,
  users: AccessUser[],
  key: string,
  perm: Perm,
): AccessUser[] => users.filter((u) => permOf(acl[u.id], key) === perm);

export function allowedRowsFor(rows: ReportRow[], acl: Acl, user: AccessUser): ReportRow[] {
  if (acl.scope === 'ALL') return rows;
  if (acl.scope === 'OWN') return rows.filter((r) => !!user.branch && r.branch === user.branch);
  return rows.filter((r) => acl.rows.includes(r.id));
}

export function yearCellText(y: YearAmounts, col: AccessColumn): string {
  if (col.key === 'total') return fmt(yearTotal(y));
  if (col.key === 'rate') return rateText(y);
  return fmt(y[col.key]);
}

export function cellText(row: ReportRow, col: AccessColumn): string {
  if (col.checkbox) return row[col.key] ? '✓ হ্যাঁ' : '—';
  if (col.key === 'totalRecovered') {
    return Number(row.totalRecovered) ? fmt(row.totalRecovered) + ' লক্ষ' : '—';
  }
  if (col.yearly) {
    return row.years.map((y) => y.year + ': ' + yearCellText(y, col)).join(' · ');
  }
  const v = String(row[col.key] ?? '').trim();
  return v || '—';
}
