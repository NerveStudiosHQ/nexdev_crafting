import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiGrid, FiTool, FiFolder, FiSettings, FiShield } from 'react-icons/fi';
import { useApp, useT } from '../../state/AppContext.jsx';
import { sendToLua } from '../../lib/nui';
import DashboardPage from './pages/DashboardPage.jsx';
import BenchesPage from './pages/BenchesPage.jsx';
import RecipeGroupsPage from './pages/RecipeGroupsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

const pages = [
  { id: 'dashboard', icon: FiGrid, label: 'Dashboard' },
  { id: 'benches', icon: FiTool, label: 'Benches' },
  { id: 'recipegroups', icon: FiFolder, label: 'Recipe Groups' },
  { id: 'settings', icon: FiSettings, label: 'Settings' },
];

function Sidebar({ current, onSwitch }) {
  const t = useT();
  return (
    <div className="w-[240px] flex flex-col p-5 border-r border-white/10 bg-[#0a0a0c]">
      <div className="px-1 py-2 mb-4">
        <div className="flex items-center gap-2 mb-1">
          <FiTool className="w-4 h-4 text-white" />
          <div className="text-[13px] font-semibold text-zinc-400">Crafting</div>
        </div>
        <div className="text-[18px] font-bold text-white">Creator Panel</div>
      </div>

      <div className="ox-divider mb-4" />

      <nav className="flex flex-col gap-1">
        {pages.map((page) => {
          const Icon = page.icon;
          const active = current === page.id;
          return (
            <button
              key={page.id}
              onClick={() => onSwitch(page.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-[14px] font-semibold rounded-ox-sm transition-colors ${
                active
                  ? 'bg-white/[0.08] text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t(page.id, page.label)}</span>
              {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto">
        <div className="flex items-center gap-2 px-1 mb-4 opacity-80">
          <img
            src="https://r2.fivemanage.com/R7IAid9kRm2Lfcw4iVs2o/ZEX-dev-banner-1000x1000-removebg-preview.png"
            alt="NEX Development"
            className="w-7 h-7 object-contain"
            draggable={false}
          />
          <div className="flex flex-col leading-none">
            <span className="text-zinc-500 text-[11px]">Created by</span>
            <span className="text-zinc-200 text-[12px] font-semibold mt-1">NEX Development</span>
          </div>
        </div>
        <div className="ox-divider mb-4" />
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-9 h-9 rounded-ox bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
            <FiShield className="w-4 h-4 text-red-400" />
          </div>
          <div>
            <div className="text-[12px] text-zinc-500">Admin</div>
            <div className="text-[13px] font-semibold text-white">Creator Mode</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CreatorApp() {
  const [current, setCurrent] = useState('dashboard');
  const { state, update } = useApp();

  const closeCreator = () => {
    update({ view: null });
    sendToLua('closeCreator');
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{
        opacity: state.placerActive ? 0 : 1,
        scale: state.placerActive ? 0.98 : 1,
        y: 0,
      }}
      exit={{ opacity: 0, scale: 0.97, y: 8 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      style={{ pointerEvents: state.placerActive ? 'none' : 'auto' }}
      className="ox-panel relative w-[1180px] h-[740px] flex overflow-hidden shadow-2xl"
    >
      <Sidebar current={current} onSwitch={setCurrent} />

      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col h-full overflow-hidden"
          >
            {current === 'dashboard' && <DashboardPage onClose={closeCreator} onGoTo={setCurrent} />}
            {current === 'benches' && <BenchesPage onClose={closeCreator} />}
            {current === 'recipegroups' && <RecipeGroupsPage onClose={closeCreator} />}
            {current === 'settings' && <SettingsPage onClose={closeCreator} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
