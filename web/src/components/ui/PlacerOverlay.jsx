import { AnimatePresence, motion } from 'framer-motion';
import { FiMove, FiLock, FiUnlock } from 'react-icons/fi';
import { useApp } from '../../state/AppContext.jsx';
import { EASE } from '../../lib/motion.js';

// A keycap chip.
function Key({ children }) {
  return (
    <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-[5px] border border-white/20 bg-white/[0.06] text-[11px] font-bold text-white tabular-nums leading-none">
      {children}
    </span>
  );
}

function Row({ keys, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[12.5px] text-zinc-300">{children}</span>
      <span className="flex items-center gap-1">{keys}</span>
    </div>
  );
}

// Custom prop-placement HUD. Lives inside the nex_crafting NUI page (which CEF
// renders continuously), so it stays on screen for the whole placement — unlike
// ox_lib's TextUI, which dropped out while the game held control.
export default function PlacerOverlay() {
  const { state } = useApp();
  const locked = state.placerLocked;

  return (
    <AnimatePresence>
      {state.placerActive && (
        <motion.div
          key="placer-overlay"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.97 }}
          transition={{ duration: 0.26, ease: EASE }}
          className="fixed inset-x-0 bottom-0 z-[150] flex justify-center pointer-events-none"
          style={{ paddingBottom: '7vh' }}
        >
          <div className="ox-panel relative w-[420px] px-6 pt-5 pb-5 shadow-panel overflow-hidden">
            <div className="ox-glow w-48 h-48 -top-24 left-1/2 -translate-x-1/2 ox-glow-pulse" />

            {/* header */}
            <div className="relative flex items-center gap-3 pb-3.5 mb-3.5 border-b border-white/10">
              <div className="w-10 h-10 rounded-ox bg-white border border-white flex items-center justify-center shadow-[0_8px_22px_-6px_rgb(var(--ox-accent-rgb)/0.6)]">
                <FiMove className="w-5 h-5 text-accent-fg" />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-white leading-tight">Placing Bench</div>
                <div className="text-[12px] text-zinc-400 mt-0.5">Aim where you want it, then confirm</div>
              </div>
              <span
                className={`ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-ox-sm border text-[11px] font-semibold ${
                  locked ? 'text-white border-white/30 bg-white/[0.08]' : 'text-zinc-400 border-white/10 bg-white/[0.03]'
                }`}
              >
                {locked ? <FiLock className="w-3 h-3" /> : <FiUnlock className="w-3 h-3" />}
                {locked ? 'Locked' : 'Following'}
              </span>
            </div>

            {/* controls */}
            <div className="relative space-y-2.5">
              <Row keys={<><Key>Wheel</Key><span className="text-[11px] text-zinc-600">/</span><Key>←</Key><Key>→</Key></>}>Rotate</Row>
              <Row keys={<><Key>↑</Key><Key>↓</Key></>}>Raise / lower</Row>
              <Row keys={<Key>G</Key>}>{locked ? 'Unlock — follow your aim' : 'Lock in place'}</Row>
            </div>

            {/* confirm / cancel */}
            <div className="relative grid grid-cols-2 gap-2.5 mt-4">
              <div className="flex items-center justify-center gap-1.5 h-9 rounded-ox bg-white/[0.06] border border-white/10">
                <Key>Enter</Key>
                <span className="text-[11px] text-zinc-600">/</span>
                <Key>LMB</Key>
                <span className="text-[12px] font-semibold text-white ml-0.5">Confirm</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 h-9 rounded-ox bg-white/[0.06] border border-white/10">
                <Key>⌫</Key>
                <span className="text-[12px] font-semibold text-zinc-300 ml-0.5">Cancel</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
