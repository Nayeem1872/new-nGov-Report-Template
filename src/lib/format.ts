export const fmt = (n: unknown): string =>
  Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const num = (v: unknown): number => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

export const shortLabel = (label: string): string => label.split(' (')[0];

export const yearTotal = (y: { cash?: unknown; other?: unknown }): number =>
  num(y.cash) + num(y.other);

export const rateText = (y: { classified?: unknown; cash?: unknown; other?: unknown }): string => {
  if (!num(y.classified)) return '—';
  return ((yearTotal(y) / num(y.classified)) * 100).toFixed(1) + '%';
};
