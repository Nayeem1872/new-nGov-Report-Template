import { useStore } from './store';
import { AssignModal } from './components/AssignModal';
import { CaseAView } from './components/CaseAView';
import { CaseCView } from './components/CaseCView';
import { CaseDView } from './components/CaseDView';
import { Header } from './components/Header';

export default function App() {
  const { state } = useStore();

  return (
    <div className="max-w-[1460px] mx-auto p-3 sm:p-5 space-y-4 min-w-0">
      <Header />
      {state.mode === 'auto' && <CaseAView />}
      {state.mode === 'access' && <CaseCView />}
      {state.mode === 'branch' && <CaseDView />}
      <AssignModal />
    </div>
  );
}
