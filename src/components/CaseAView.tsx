import { Suspense, lazy } from 'react';
const SheetEditor = lazy(() =>
  import('./SheetEditor').then((m) => ({ default: m.SheetEditor })),
);
import { HandoffBar } from './HandoffBar';

export function CaseAView() {
  return (
    <section>
      <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-2 space-y-2">
        <HandoffBar />
        <Suspense
          fallback={<div className="p-4 text-xs text-slate-600">Loading spreadsheet engine…</div>}
        >
          <SheetEditor />
        </Suspense>
      </div>
    </section>
  );
}
