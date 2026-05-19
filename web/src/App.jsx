import { AnimatePresence } from 'framer-motion';
import { AppProvider, useApp } from './state/AppContext.jsx';
import CreatorApp from './components/creator/CreatorApp.jsx';
import BenchApp from './components/bench/BenchApp.jsx';

function Router() {
  const { state } = useApp();
  return (
    <AnimatePresence mode="wait">
      {state.view === 'creator' && <CreatorApp key="creator" />}
      {state.view === 'bench' && <BenchApp key="bench" />}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  );
}
