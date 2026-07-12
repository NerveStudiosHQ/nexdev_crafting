import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiSearch, FiX, FiPackage } from 'react-icons/fi';
import { Modal } from '../../ui/Primitives.jsx';
import { useApp } from '../../../state/AppContext.jsx';
import { getItemImagePath } from '../../../lib/nui';
import { staggerContainer, fadeUp, spring } from '../../../lib/motion.js';

export default function ItemBrowser({ open, onSelect, onClose }) {
  const { state } = useApp();
  const [query, setQuery] = useState('');

  const items = (query
    ? state.allItemsList.filter(
        (i) =>
          (i.name || '').toLowerCase().includes(query.toLowerCase()) ||
          (i.label || '').toLowerCase().includes(query.toLowerCase())
      )
    : state.allItemsList
  ).slice(0, 120);

  return (
    <Modal open={open} onClose={onClose} width={720} zIndex={110}>
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-ox bg-white border border-white flex items-center justify-center">
            <FiPackage className="w-5 h-5 text-accent-fg" />
          </div>
          <div>
            <h3 className="text-[17px] font-bold text-white">Item Browser</h3>
            <p className="text-[12px] text-zinc-400 mt-0.5 tabular-nums font-semibold">{state.allItemsList.length} items available</p>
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

      <div className="px-5 pb-3">
        <div className="relative">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search items by name or label..."
            className="ox-input pl-11"
          />
        </div>
      </div>

      <div className="ox-divider" />

      <div className="p-5 max-h-[500px] overflow-y-auto scrollbar-hide">
        {items.length === 0 ? (
          <div className="text-center py-12 text-[14px] text-zinc-400 font-medium">No items found</div>
        ) : (
          <motion.div
            variants={staggerContainer(0.012, 0.02)}
            initial="hidden"
            animate="show"
            className="grid grid-cols-4 gap-3"
          >
            {items.map((item) => (
              <motion.button
                key={item.name}
                variants={fadeUp}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                transition={spring}
                onClick={() => onSelect && onSelect(item)}
                className="ox-card ox-card-hover p-3 text-left hover:border-white/25 hover:bg-white/[0.03]"
              >
                <div className="h-16 flex items-center justify-center mb-2.5">
                  <img
                    src={getItemImagePath(item.name, state.itemImagePath, state.itemImageExtension)}
                    alt={item.name}
                    className="max-h-14 max-w-14 object-contain"
                    onError={(e) => { e.currentTarget.style.opacity = '0.2'; }}
                  />
                </div>
                <div className="text-[13px] font-bold text-white truncate">{item.label || item.name}</div>
                <div className="text-[11px] text-zinc-400 truncate font-mono mt-0.5">{item.name}</div>
              </motion.button>
            ))}
          </motion.div>
        )}
      </div>
    </Modal>
  );
}
