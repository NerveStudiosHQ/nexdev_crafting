import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiPackage, FiLayers, FiCrosshair, FiPlus, FiTool, FiActivity } from 'react-icons/fi';
import { useApp, useT } from '../../../state/AppContext.jsx';
import { Button, StatCard } from '../../ui/Primitives.jsx';
import { staggerContainer, fadeUp } from '../../../lib/motion.js';
import BenchModal from '../modals/BenchModal.jsx';

function PageHeader({ icon: Icon, title, subtitle, right }) {
  return (
    <div className="px-7 py-5 flex items-center justify-between border-b border-[#2c2e33]">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="w-11 h-11 rounded-ox bg-[#25262b] border border-[#373a40] flex items-center justify-center">
            <Icon className="w-5 h-5 text-white" />
          </div>
        )}
        <div>
          <h2 className="text-[22px] font-bold text-white leading-tight">{title}</h2>
          {subtitle && <p className="text-[14px] text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export default function DashboardPage() {
  const { state } = useApp();
  const t = useT();
  const [benchModalOpen, setBenchModalOpen] = useState(false);

  const totalRecipes = state.benches.reduce((acc, b) => acc + ((b.recipes || []).length), 0);

  return (
    <>
      <PageHeader icon={FiActivity} title={t('dashboard', 'Dashboard')} subtitle={t('adminOverview', 'Admin overview')} />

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

        <motion.div variants={fadeUp} className="ox-card ox-card-hover px-5 mb-4 relative overflow-hidden">
          <div className="divide-y divide-[#2c2e33]">
            <div className="py-3.5 flex items-center gap-2.5">
              <FiCrosshair className="w-4 h-4 text-white" />
              <h3 className="text-[16px] font-semibold text-zinc-200">{t('yourPosition', 'Your Position')}</h3>
            </div>
            <div className="py-4">
              <div className="text-[19px] font-mono font-semibold text-white tabular-nums">
                {state.coords.x.toFixed(2)}, {state.coords.y.toFixed(2)}, {state.coords.z.toFixed(2)}
              </div>
              <div className="text-[14px] text-zinc-500 mt-1.5">{t('currentCoordinates', 'Current coordinates')}</div>
            </div>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="ox-card px-5">
          <div className="divide-y divide-[#2c2e33]">
            <div className="py-3.5">
              <h3 className="text-[16px] font-semibold text-zinc-200">{t('quickActions', 'Quick Actions')}</h3>
            </div>
            <div className="py-4">
              <Button variant="primary" icon={FiPlus} onClick={() => setBenchModalOpen(true)}>
                {t('createBench', 'Create Bench')}
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>

      <BenchModal open={benchModalOpen} bench={null} onClose={() => setBenchModalOpen(false)} />
    </>
  );
}
