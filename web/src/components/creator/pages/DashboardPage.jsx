import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiPackage, FiLayers, FiCrosshair, FiPlus, FiTool, FiX, FiActivity } from 'react-icons/fi';
import { useApp, useT } from '../../../state/AppContext.jsx';
import { Button, StatCard } from '../../ui/Primitives.jsx';
import { staggerContainer, fadeUp, spring } from '../../../lib/motion.js';
import BenchModal from '../modals/BenchModal.jsx';

function PageHeader({ icon: Icon, title, subtitle, onClose, right }) {
  return (
    <div className="px-7 py-5 flex items-center justify-between border-b border-white/10">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="w-10 h-10 rounded-ox bg-white/[0.06] border border-white/10 flex items-center justify-center">
            <Icon className="w-5 h-5 text-white" />
          </div>
        )}
        <div>
          <h2 className="text-[20px] font-bold text-white leading-tight">{title}</h2>
          {subtitle && <p className="text-[13px] text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        {right}
        {onClose && (
          <motion.button
            whileHover={{ rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            transition={spring}
            onClick={onClose}
            className="w-9 h-9 rounded-ox border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/20 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
          >
            <FiX className="w-4 h-4" />
          </motion.button>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage({ onClose }) {
  const { state } = useApp();
  const t = useT();
  const [benchModalOpen, setBenchModalOpen] = useState(false);

  const totalRecipes = state.benches.reduce((acc, b) => acc + ((b.recipes || []).length), 0);

  return (
    <>
      <PageHeader icon={FiActivity} title={t('dashboard', 'Dashboard')} subtitle={t('adminOverview', 'Admin overview')} onClose={onClose} />

      <motion.div
        variants={staggerContainer(0.08, 0.06)}
        initial="hidden"
        animate="show"
        className="flex-1 overflow-y-auto px-7 py-6 scrollbar-hide"
      >
        <motion.div variants={staggerContainer(0.07)} className="grid grid-cols-3 gap-4 mb-5">
          <StatCard icon={FiTool} title={t('totalBenches', 'Benches')} value={state.benches.length} hint={t('registeredWorkstations', 'Registered workstations')} />
          <StatCard icon={FiPackage} title={t('totalRecipes', 'Recipes')} value={totalRecipes} hint={t('craftableItems', 'Craftable items')} />
          <StatCard icon={FiLayers} title={t('recipeGroups', 'Groups')} value={state.recipeGroups.length} hint={t('sharedRecipeTemplates', 'Shared templates')} />
        </motion.div>

        <motion.div variants={fadeUp} className="ox-card ox-card-hover p-5 mb-4 relative overflow-hidden">
          <div className="ox-glow w-28 h-28 -top-12 -right-10" />
          <div className="flex justify-between items-start mb-3 relative z-10">
            <div className="flex items-center gap-2.5">
              <FiCrosshair className="w-4 h-4 text-white" />
              <h3 className="text-[15px] font-semibold text-zinc-200">{t('yourPosition', 'Your Position')}</h3>
            </div>
          </div>
          <div className="relative z-10 text-[18px] font-mono font-semibold text-white tabular-nums">
            {state.coords.x.toFixed(2)}, {state.coords.y.toFixed(2)}, {state.coords.z.toFixed(2)}
          </div>
          <div className="relative z-10 text-[13px] text-zinc-500 mt-1.5">{t('currentCoordinates', 'Current coordinates')}</div>
        </motion.div>

        <motion.div variants={fadeUp} className="ox-card p-5">
          <h3 className="text-[15px] font-semibold text-zinc-200 mb-4">{t('quickActions', 'Quick Actions')}</h3>
          <Button variant="primary" icon={FiPlus} onClick={() => setBenchModalOpen(true)}>
            {t('createBench', 'Create Bench')}
          </Button>
        </motion.div>
      </motion.div>

      <BenchModal open={benchModalOpen} bench={null} onClose={() => setBenchModalOpen(false)} />
    </>
  );
}
