import { motion } from 'framer-motion';
import { FiBox, FiX } from 'react-icons/fi';
import { Modal } from '../../ui/Primitives.jsx';
import { useApp } from '../../../state/AppContext.jsx';
import { staggerContainer, fadeUp, spring } from '../../../lib/motion.js';

export default function PropPickerModal({ open, value, onSelect, onClose }) {
  const { state } = useApp();

  return (
    <Modal open={open} onClose={onClose} width={620} zIndex={70}>
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-ox bg-white border border-white flex items-center justify-center">
            <FiBox className="w-5 h-5 text-accent-fg" />
          </div>
          <div>
            <h3 className="text-[17px] font-bold text-white">Select Prop Model</h3>
            <p className="text-[12px] text-zinc-400 mt-0.5 font-medium">Choose a prop for your bench</p>
          </div>
        </div>
        <motion.button
          whileHover={{ rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          onClick={onClose}
          className="w-9 h-9 rounded-ox border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/20 flex items-center justify-center text-zinc-300 hover:text-white"
        >
          <FiX className="w-4 h-4" />
        </motion.button>
      </div>

      <div className="ox-divider" />

      <div className="p-5">
        <motion.div
          variants={staggerContainer(0.03)}
          initial="hidden"
          animate="show"
          className="grid grid-cols-3 gap-3 max-h-[420px] overflow-y-auto scrollbar-hide"
        >
          {Object.entries(state.propModels).map(([key, model]) => {
            const selected = key === value;
            return (
              <motion.button
                key={key}
                variants={fadeUp}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                transition={spring}
                onClick={() => onSelect && onSelect(key)}
                className={`ox-card p-3 text-left ${
                  selected ? 'border-white/40 bg-white/[0.06] ring-1 ring-white/30' : 'ox-card-hover hover:border-white/25 hover:bg-white/[0.03]'
                }`}
              >
                <div className="h-24 flex items-center justify-center bg-black/40 rounded-ox-sm mb-2.5 overflow-hidden border border-white/10">
                  {model.image ? (
                    <img src={model.image} alt={model.label} className="max-h-full max-w-full object-contain"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <FiBox className="w-7 h-7 text-zinc-500" />
                  )}
                </div>
                <div className="text-[13px] font-bold text-white truncate">{model.label}</div>
                <div className="text-[11px] text-zinc-400 truncate font-mono mt-0.5">{model.model || 'No prop'}</div>
              </motion.button>
            );
          })}
        </motion.div>
      </div>
    </Modal>
  );
}
