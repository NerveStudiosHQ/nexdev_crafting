import { motion } from 'framer-motion';
import { FiBox, FiX } from 'react-icons/fi';
import { Modal } from '../../ui/Primitives.jsx';
import { useApp } from '../../../state/AppContext.jsx';
import { staggerContainer, fadeUp, spring } from '../../../lib/motion.js';

export default function PropPickerModal({ open, value, onSelect, onClose }) {
  const { state } = useApp();

  return (
    <Modal open={open} onClose={onClose} width={620} zIndex={70}>
      <div className="px-5 py-4 flex items-center justify-between border-b border-[#2c2e33] bg-[#141517] rounded-t-[12px] shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-ox bg-white border border-white flex items-center justify-center">
            <FiBox className="w-5 h-5 text-accent-fg" />
          </div>
          <div>
            <h3 className="text-[19px] font-bold text-white">Select Prop Model</h3>
            <p className="text-[13px] text-zinc-400 mt-0.5 font-medium">Choose a prop for your bench</p>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.9 }}
          transition={spring}
          onClick={onClose}
          className="w-10 h-10 rounded-ox border border-[#373a40] bg-[#25262b] hover:bg-[#2c2e33] hover:border-[#5c5f66] flex items-center justify-center text-zinc-300 hover:text-white"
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
                whileTap={{ scale: 0.97 }}
                transition={spring}
                onClick={() => onSelect && onSelect(key)}
                className={`ox-card p-3 text-left ${
                  selected ? 'border-white bg-[#2c2e33]' : 'ox-card-hover'
                }`}
              >
                <div className="h-24 flex items-center justify-center bg-[#141517] rounded-ox-sm mb-2.5 overflow-hidden border border-[#2c2e33]">
                  {model.image ? (
                    <img src={model.image} alt={model.label} className="max-h-full max-w-full object-contain"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <FiBox className="w-7 h-7 text-zinc-500" />
                  )}
                </div>
                <div className="text-[14px] font-bold text-white truncate">{model.label}</div>
                <div className="text-[12px] text-zinc-400 truncate font-mono mt-0.5 pt-1.5 border-t border-[#2c2e33]">{model.model || 'No prop'}</div>
              </motion.button>
            );
          })}
        </motion.div>
      </div>
    </Modal>
  );
}
