import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiChevronDown, FiCheck, FiX } from 'react-icons/fi';
import { spring, fadeUp, useCountUp } from '../../lib/motion.js';

// ───────────────────────────────────────────────────────────
// Modal
// ───────────────────────────────────────────────────────────
export function Modal({ open, onClose, children, zIndex = 50, width = 540, closeOnBackdrop = true }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="absolute inset-0 bg-black/75 flex items-center justify-center"
          style={{ zIndex }}
          onMouseDown={(e) => closeOnBackdrop && e.target === e.currentTarget && onClose && onClose()}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="ox-panel max-h-[90%] overflow-visible flex flex-col"
            style={{ width }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ModalHeader({ icon: Icon, title, subtitle, right }) {
  return (
    <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div className="w-11 h-11 rounded-ox bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5 text-white" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="text-[17px] font-bold text-white leading-tight truncate">{title}</h3>
          {subtitle && <p className="text-[12px] text-zinc-400 mt-1 font-medium">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export function ModalFooter({ children }) {
  return (
    <>
      <div className="ox-divider" />
      <div className="px-5 py-4 flex justify-end gap-2.5">{children}</div>
    </>
  );
}

// ───────────────────────────────────────────────────────────
// Button
// ───────────────────────────────────────────────────────────
export function Button({ variant = 'ghost', className = '', icon: Icon, children, ...props }) {
  const variants = {
    primary: 'ox-btn-primary',
    ghost: 'ox-btn',
    danger: 'ox-btn-danger',
    dangerGhost: 'ox-btn-danger',
  };
  const disabled = props.disabled;
  return (
    <motion.button
      type="button"
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      transition={spring}
      className={`${variants[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4" />}
      {children}
    </motion.button>
  );
}

// ───────────────────────────────────────────────────────────
// Input
// ───────────────────────────────────────────────────────────
export function Input({ label, className = '', ...props }) {
  return (
    <div>
      {label && <label className="ox-label">{label}</label>}
      <input className={`ox-input ${className}`} {...props} />
    </div>
  );
}

// ───────────────────────────────────────────────────────────
// Toggle (switch)
// ───────────────────────────────────────────────────────────
export function Toggle({ value, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange && onChange(!value)}
      className={`relative inline-flex items-center shrink-0 w-[46px] h-[26px] rounded-full cursor-pointer transition-colors duration-200 ${
        value
          ? 'bg-white shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)]'
          : 'bg-[#1a1a1d] border border-white/[0.10] hover:bg-[#222226]'
      }`}
    >
      <motion.span
        initial={false}
        animate={{ x: value ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 600, damping: 32 }}
        className={`absolute w-[20px] h-[20px] rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.35)] flex items-center justify-center ${
          value ? 'bg-black' : 'bg-zinc-400'
        }`}
        style={{ top: 2, left: 0 }}
      >
        {value ? (
          <svg viewBox="0 0 10 10" className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="2,5.5 4.2,7.5 8,3" />
          </svg>
        ) : (
          <svg viewBox="0 0 10 10" className="w-2 h-2 text-zinc-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="2.5" y1="2.5" x2="7.5" y2="7.5" />
            <line x1="7.5" y1="2.5" x2="2.5" y2="7.5" />
          </svg>
        )}
      </motion.span>
    </button>
  );
}

// ───────────────────────────────────────────────────────────
// Dropdown — portal-rendered menu so it escapes any transform/overflow ancestor
// ───────────────────────────────────────────────────────────
export function Dropdown({ value, options, onChange, placeholder, fullWidth = true }) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState({});
  const [openUpward, setOpenUpward] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const selected = options.find((o) => o.value === value) || null;

  const computePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const gap = 6;
    const maxMenuHeight = 256;
    const spaceBelow = window.innerHeight - rect.bottom - gap;
    const spaceAbove = rect.top - gap;
    const upward = spaceBelow < 160 && spaceAbove > spaceBelow;
    setOpenUpward(upward);

    const style = {
      position: 'fixed',
      left: Math.max(8, rect.left),
      width: rect.width,
      zIndex: 9999,
    };
    if (upward) {
      style.bottom = window.innerHeight - rect.top + gap;
      style.maxHeight = Math.min(maxMenuHeight, spaceAbove);
    } else {
      style.top = rect.bottom + gap;
      style.maxHeight = Math.min(maxMenuHeight, spaceBelow);
    }
    setMenuStyle(style);
  };

  useLayoutEffect(() => {
    if (!open) return;
    computePosition();
    const onScrollOrResize = () => computePosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e) {
      if (
        triggerRef.current && !triggerRef.current.contains(e.target) &&
        menuRef.current && !menuRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  return (
    <div className={`relative ${fullWidth ? 'w-full' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="ox-input flex justify-between items-center cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate text-white">
          {selected?.icon && <selected.icon className="w-4 h-4" />}
          <span className={selected ? '' : 'text-zinc-500'}>
            {selected?.label || placeholder || 'Select…'}
          </span>
        </span>
        <FiChevronDown className={`w-4 h-4 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={menuRef}
              initial={{ opacity: 0, y: openUpward ? 4 : -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: openUpward ? 4 : -4, scale: 0.98 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              style={menuStyle}
              className="overflow-y-auto bg-[#141416] border border-white/10 rounded-ox shadow-modal"
            >
              {options.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => { onChange && onChange(opt.value); setOpen(false); }}
                  className={`w-full flex items-center gap-2 px-3.5 py-2.5 text-[14px] font-medium text-left transition-colors ${
                    opt.value === value ? 'bg-white/[0.08] text-white' : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  {opt.value === value ? <FiCheck className="w-4 h-4" /> : <span className="w-4" />}
                  {opt.icon && <opt.icon className="w-4 h-4" />}
                  <span>{opt.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

// ───────────────────────────────────────────────────────────
// Tag (pill)
// ───────────────────────────────────────────────────────────
export function Tag({ children, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-white/[0.08] border border-white/10 rounded-ox-sm px-2.5 py-1 text-white text-[12px] font-semibold">
      {children}
      {onRemove && (
        <button type="button" onClick={onRemove} className="text-zinc-400 hover:text-white">
          <FiX className="w-3.5 h-3.5" />
        </button>
      )}
    </span>
  );
}

// ───────────────────────────────────────────────────────────
// Stat card
// ───────────────────────────────────────────────────────────
export function StatCard({ icon: Icon, title, value, hint }) {
  const shown = useCountUp(value);
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3 }}
      transition={spring}
      className="ox-card ox-card-hover p-5 relative overflow-hidden"
    >
      <div className="ox-glow w-24 h-24 -top-9 -right-9 ox-glow-pulse" />
      <div className="flex justify-between items-start mb-4 relative z-10">
        <h3 className="text-[14px] font-semibold text-zinc-300">{title}</h3>
        {Icon && (
          <div className="w-9 h-9 rounded-ox bg-white border border-white flex items-center justify-center shadow-[0_6px_18px_-4px_rgb(var(--ox-accent-rgb)/0.55)]">
            <Icon className="w-4 h-4 text-accent-fg" />
          </div>
        )}
      </div>
      <div className="relative z-10 text-[34px] font-bold font-mono text-white tabular-nums leading-none">{shown}</div>
      {hint && <div className="relative z-10 text-[13px] text-zinc-500 mt-2">{hint}</div>}
    </motion.div>
  );
}

// ───────────────────────────────────────────────────────────
// Section header
// ───────────────────────────────────────────────────────────
export function SectionTitle({ children }) {
  return (
    <div className="text-[14px] font-semibold text-zinc-300 mb-3 flex items-center gap-2">
      <span className="w-1 h-3.5 rounded-full bg-white/30" />
      {children}
    </div>
  );
}
