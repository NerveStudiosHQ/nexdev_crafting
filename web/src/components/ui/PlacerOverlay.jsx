import { AnimatePresence, motion } from 'framer-motion';
import { FiMove, FiLock, FiUnlock } from 'react-icons/fi';
import { useApp } from '../../state/AppContext.jsx';
import { EASE } from '../../lib/motion.js';

// A keycap chip.
function Key({ children }) {
  return (
    <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-[5px] border border-[#5c5f66] bg-[#141517] text-[12px] font-bold text-white tabular-nums leading-none">
      {children}
    </span>
  );
}

function Row({ keys, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="text-[12.5px] text-zinc-300">{children}</span>
      <span className="flex items-center gap-1">{keys}</span>
    </div>
  );
}

// Custom prop-placement HUD. Lives inside the nexdev_crafting NUI page (which CEF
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
          style={{ paddingBottom: 'calc(7vh / var(--ui-scale))' }}
        >
          <div className="ox-panel relative w-[420px] px-6 pt-5 pb-5 shadow-panel overflow-hidden">
            {/* header */}
            <div className="relative flex items-center gap-3 pb-3.5 mb-3.5 border-b border-[#2c2e33]">
              <div className="w-11 h-11 rounded-ox bg-white border border-white flex items-center justify-center">
                <FiMove className="w-5 h-5 text-accent-fg" />
              </div>
              <div className="min-w-0">
                <div className="text-[16px] font-bold text-white leading-tight">Placing Bench</div>
                <div className="text-[13px] text-zinc-400 mt-0.5">Aim where you want it, then confirm</div>
              </div>
              <span
                className={`ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-ox-sm border text-[12px] font-semibold ${
                  locked ? 'text-white border-[#5c5f66] bg-[#2c2e33]' : 'text-zinc-400 border-[#373a40] bg-[#25262b]'
                }`}
              >
                {locked ? <FiLock className="w-3 h-3" /> : <FiUnlock className="w-3 h-3" />}
                {locked ? 'Locked' : 'Following'}
              </span>
            </div>

            {/* controls */}
            <div className="relative ox-card px-3.5">
              <div className="divide-y divide-[#2c2e33]">
                <Row keys={<><Key>Wheel</Key><span className="text-[12px] text-zinc-600">/</span><Key>←</Key><Key>→</Key></>}>Rotate</Row>
                <Row keys={<><Key>↑</Key><Key>↓</Key></>}>Raise / lower</Row>
                <Row keys={<Key>G</Key>}>{locked ? 'Unlock — follow your aim' : 'Lock in place'}</Row>
              </div>
            </div>

            {/* confirm / cancel */}
            <div className="relative grid grid-cols-2 gap-2.5 mt-4">
              <div className="flex items-center justify-center gap-1.5 h-10 rounded-ox bg-[#25262b] border border-[#373a40]">
                <Key>Enter</Key>
                <span className="text-[12px] text-zinc-600">/</span>
                <Key>LMB</Key>
                <span className="text-[13px] font-semibold text-white ml-0.5">Confirm</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 h-10 rounded-ox bg-[#25262b] border border-[#373a40]">
                <Key>⌫</Key>
                <span className="text-[13px] font-semibold text-zinc-300 ml-0.5">Cancel</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
