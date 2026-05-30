import { AnimatePresence } from 'framer-motion';
import { AppProvider, useApp } from './state/AppContext.jsx';
import CreatorApp from './components/creator/CreatorApp.jsx';
import BenchApp from './components/bench/BenchApp.jsx';
import Aurora from './components/ui/Aurora.jsx';
import PlacerOverlay from './components/ui/PlacerOverlay.jsx';

function Router() {
  const { state } = useApp();
  return (
    <>
      {state.view && <Aurora />}
      <AnimatePresence mode="wait">
        {state.view === 'creator' && <CreatorApp key="creator" />}
        {state.view === 'bench' && <BenchApp key="bench" />}
      </AnimatePresence>
      <PlacerOverlay />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  );
}
