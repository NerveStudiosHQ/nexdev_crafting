import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiGrid, FiTool, FiFolder, FiShield, FiX } from 'react-icons/fi';
import { useApp, useT } from '../../state/AppContext.jsx';
import { sendToLua } from '../../lib/nui';
import { spring } from '../../lib/motion.js';
import { useEscapeClose } from '../../lib/escape.js';
import { useModalDepth } from '../../lib/layers.js';
import DashboardPage from './pages/DashboardPage.jsx';
import BenchesPage from './pages/BenchesPage.jsx';
import RecipeGroupsPage from './pages/RecipeGroupsPage.jsx';

const pages = [
  { id: 'dashboard', icon: FiGrid, label: 'Dashboard' },
  { id: 'benches', icon: FiTool, label: 'Benches' },
  { id: 'recipegroups', icon: FiFolder, label: 'Recipe Groups' },
];

/* Segmented top navigation — raised indicator slides between equal-width
   tabs via a CSS transform, positioned deterministically so it stays rock
   solid under the resolution zoom (layout-measured animations jitter there). */
function TopNav({ current, onSwitch }) {
  const t = useT();
  const idx = Math.max(0, pages.findIndex((p) => p.id === current));
  return (
    <nav className="relative flex h-10 rounded-ox bg-[#1a1b1e] border border-[#2c2e33] p-1">
      <span
        className="absolute top-1 bottom-1 left-1 rounded-[6px] bg-[#373a40] shadow-[0_1px_3px_rgba(0,0,0,0.35)] transition-transform duration-200 ease-out"
        style={{ width: `calc((100% - 8px) / ${pages.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {pages.map((page) => {
        const Icon = page.icon;
        const active = current === page.id;
        return (
          <button
            key={page.id}
            onClick={() => onSwitch(page.id)}
            className={`relative z-10 w-[150px] flex items-center justify-center gap-2 text-[13px] font-semibold rounded-[6px] transition-colors ${
              active ? 'text-white' : 'text-[#909296] hover:text-[#c1c2c5]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="whitespace-nowrap">{t(page.id, page.label)}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default function CreatorApp() {
  const [current, setCurrent] = useState('dashboard');
  const { state, update } = useApp();
  const modalDepth = useModalDepth();

  const closeCreator = () => {
    update({ view: null });
    sendToLua('closeCreator');
  };

  // Esc closes the panel — but only when no modal is stacked above it and the
  // prop placer isn't holding game control (its own keybinds handle cancel).
  useEscapeClose(!state.placerActive, closeCreator);

  // The panel steps aside whenever a modal is open on top of it, and while the
  // visual prop placer has game control.
  const hidden = state.placerActive || modalDepth > 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{
        opacity: hidden ? 0 : 1,
        scale: hidden ? 0.98 : 1,
        y: 0,
      }}
      exit={{ opacity: 0, scale: 0.97, y: 8 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      style={{ pointerEvents: hidden ? 'none' : 'auto' }}
      className="ox-panel relative w-[1100px] h-[700px] flex flex-col overflow-hidden shadow-panel"
    >
      {/* Command bar */}
      <header className="h-[64px] px-5 flex items-center justify-between gap-4 border-b border-[#2c2e33] bg-[#141517] rounded-t-[12px] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-ox bg-white border border-white flex items-center justify-center shrink-0">
            <FiTool className="w-5 h-5 text-accent-fg" />
          </div>
          <div className="min-w-0">
            <div className="text-[16px] font-bold text-white leading-tight whitespace-nowrap">Creator Panel</div>
            <div className="text-[12px] text-zinc-400 whitespace-nowrap">Crafting administration</div>
          </div>
        </div>

        <TopNav current={current} onSwitch={setCurrent} />

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 h-9 px-3 rounded-ox bg-[#25262b] border border-[#373a40]">
            <FiShield className="w-3.5 h-3.5 text-white" />
            <span className="text-[12px] font-semibold text-white">Admin</span>
          </div>
          <motion.button
            whileHover={{ rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            transition={spring}
            onClick={closeCreator}
            className="w-9 h-9 rounded-ox border border-[#373a40] bg-[#25262b] hover:bg-[#2c2e33] hover:border-[#5c5f66] flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
          >
            <FiX className="w-4 h-4" />
          </motion.button>
        </div>
      </header>

      {/* Page content */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col h-full overflow-hidden"
          >
            {current === 'dashboard' && <DashboardPage onGoTo={setCurrent} />}
            {current === 'benches' && <BenchesPage />}
            {current === 'recipegroups' && <RecipeGroupsPage />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
