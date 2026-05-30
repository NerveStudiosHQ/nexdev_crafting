import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiSettings, FiClock } from 'react-icons/fi';
import { useApp } from '../../state/AppContext.jsx';

export default function CraftingOverlay() {
  const { state } = useApp();
  const { craftTime, recipe, startedAt, amount } = state.crafting || {};
  const [percent, setPercent] = useState(0);
  const [remaining, setRemaining] = useState((craftTime || 0) / 1000);

  useEffect(() => {
    if (!craftTime || !startedAt) return;
    let raf;
    const tick = () => {
      const elapsed = Date.now() - startedAt;
      const p = Math.min(100, Math.round((elapsed / craftTime) * 100));
      setPercent(p);
      setRemaining(Math.max(0, Math.ceil((craftTime - elapsed) / 1000)));
      if (elapsed < craftTime) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => raf && cancelAnimationFrame(raf);
  }, [craftTime, startedAt]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[200] flex items-end justify-center pointer-events-auto"
      style={{ paddingBottom: '8vh' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="ox-panel w-[480px] overflow-hidden shadow-panel"
      >
        <div className="ox-glow w-56 h-56 -top-24 left-1/2 -translate-x-1/2 ox-glow-pulse" />
        <div className="relative px-6 pt-5 pb-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-ox border border-white/15 bg-white/[0.06]">
                <FiSettings className="w-5 h-5 text-white animate-spin" style={{ animationDuration: '2.5s' }} />
              </div>
              <div>
                <div className="text-[12px] text-zinc-400">Crafting{amount > 1 ? ` ×${amount}` : ''}</div>
                <div className="text-[16px] font-semibold text-white leading-tight">{recipe?.label || recipe?.name || 'item'}</div>
              </div>
            </div>
            <motion.span
              key={percent}
              initial={{ opacity: 0.7, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-[28px] font-mono font-bold text-white tabular-nums"
            >
              {percent}%
            </motion.span>
          </div>

          <div className="h-[8px] rounded-full bg-white/[0.08] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-white ox-sheen shadow-[0_0_14px_rgb(var(--ox-accent-rgb)/0.55)]"
              initial={{ width: 0 }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.15, ease: 'linear' }}
            />
          </div>

          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-2">
              <FiClock className="w-3.5 h-3.5 text-zinc-400" />
              <span className="text-[13px] text-zinc-300 tabular-nums">{remaining}s remaining</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-[6px] h-[6px] rounded-full bg-white animate-pulse" />
              <span className="text-[13px] text-zinc-400">In progress</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 py-3 border-t border-white/10 bg-white/[0.02]">
          <span className="inline-flex items-center justify-center w-[20px] h-[20px] rounded-[5px] border border-white/20 text-[11px] font-bold text-white">X</span>
          <span className="text-[13px] text-zinc-300">Press to cancel</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
