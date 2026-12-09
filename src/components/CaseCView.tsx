import { useStore } from '../store';
import { AccessAdminView } from './AccessAdminView';
import { AccessUserView } from './AccessUserView';

export function CaseCView() {
  const { state, actions } = useStore();

  return (
    <section className="space-y-4">
      <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900">
              Row &amp; Column Access Control — one policy for every situation
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              Admin decides <span className="font-medium text-slate-800">which rows</span> and{' '}
              <span className="font-medium text-slate-800">which columns</span> a person gets, and for
              each column picks <em>Hidden</em>, <em>View only</em> or <em>Edit</em>. The second tab is
              exactly what that person sees: their own field form plus{' '}
              <span className="font-medium text-slate-800">the same main report table as Case A</span> —
              every keystroke lands straight in it.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => actions.setAccessSubView('admin')}
              className={
                state.accessSubView === 'admin'
                  ? 'px-3 py-1.5 rounded-md text-xs font-medium bg-emerald-600 text-white shadow-sm whitespace-nowrap'
                  : 'px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap'
              }
            >
              1 · Admin · Row / Column Access Matrix
            </button>
            <button
              type="button"
              onClick={() => actions.setAccessSubView('user')}
              className={
                state.accessSubView === 'user'
                  ? 'px-3 py-1.5 rounded-md text-xs font-medium bg-emerald-600 text-white shadow-sm whitespace-nowrap'
                  : 'px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap'
              }
            >
              2 · User View · Fill Fields → Auto-Filled Table
            </button>
          </div>
        </div>
      </div>

      {state.accessSubView === 'admin' ? <AccessAdminView /> : <AccessUserView />}
    </section>
  );
}
