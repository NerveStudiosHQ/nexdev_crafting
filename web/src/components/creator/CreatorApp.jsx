import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiGrid, FiTool, FiFolder, FiShield } from 'react-icons/fi';
import { useApp, useT } from '../../state/AppContext.jsx';
import { sendToLua } from '../../lib/nui';
import { spring, staggerContainer, fadeUp } from '../../lib/motion.js';
import DashboardPage from './pages/DashboardPage.jsx';
import BenchesPage from './pages/BenchesPage.jsx';
import RecipeGroupsPage from './pages/RecipeGroupsPage.jsx';

const pages = [
  { id: 'dashboard', icon: FiGrid, label: 'Dashboard' },
  { id: 'benches', icon: FiTool, label: 'Benches' },
  { id: 'recipegroups', icon: FiFolder, label: 'Recipe Groups' },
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

      <motion.nav
        variants={staggerContainer(0.06, 0.08)}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-1"
      >
        {pages.map((page) => {
          const Icon = page.icon;
          const active = current === page.id;
          return (
            <motion.button
              key={page.id}
              variants={fadeUp}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSwitch(page.id)}
              className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 text-[14px] font-semibold rounded-ox-sm transition-colors ${
                active ? 'text-white' : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="creatorNavPill"
                  transition={spring}
                  className="absolute inset-0 rounded-ox-sm border border-white/25"
                  style={{
                    background: 'linear-gradient(120deg, rgb(var(--ox-accent-rgb) / 0.16), rgb(var(--ox-accent-rgb) / 0.04))',
                    boxShadow: '0 0 0 1px rgb(var(--ox-accent-rgb) / 0.25), 0 10px 28px -14px rgb(var(--ox-accent-rgb) / 0.6)',
                  }}
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{t(page.id, page.label)}</span>
              {active && (
                <motion.span
                  layoutId="creatorNavDot"
                  transition={spring}
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-white relative z-10"
                />
              )}
            </motion.button>
          );
        })}
      </motion.nav>

      <div className="mt-auto">
        <div className="ox-divider mb-4" />
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-9 h-9 rounded-ox bg-white/[0.08] border border-white/15 flex items-center justify-center shrink-0">
            <FiShield className="w-4 h-4 text-white" />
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
      className="ox-panel relative w-[1180px] h-[740px] flex overflow-hidden shadow-panel"
    >
      <div className="ox-glow w-80 h-80 -top-36 -left-24" />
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
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
