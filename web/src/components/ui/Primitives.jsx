import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiChevronDown, FiCheck, FiX } from 'react-icons/fi';
import { spring, fadeUp, useCountUp } from '../../lib/motion.js';
import { useEscapeClose } from '../../lib/escape.js';
import { useModalLayer } from '../../lib/layers.js';
import { getUiScale, getUiPosScale, getUiZoom } from '../../lib/scale.js';
import { useApp } from '../../state/AppContext.jsx';

// ───────────────────────────────────────────────────────────
// Modal — portals to the screen root so it floats free of the
// panel that opened it. Only the topmost open modal is visible;
// anything stacked beneath fades out until it is on top again.
// ───────────────────────────────────────────────────────────
export function Modal({ open, onClose, children, zIndex = 50, width = 540, closeOnBackdrop = true }) {
  useEscapeClose(open, () => onClose && onClose());
  const { isTop } = useModalLayer(open);
  // While the visual prop placer has game control the whole UI steps aside —
  // portal-rendered modals included (they no longer sit inside the panel, so
  // they don't inherit its hiding and must fade out on their own).
  const { state } = useApp();
  const visible = isTop && !state.placerActive;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: visible ? 1 : 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-0 bg-black/75 flex items-center justify-center"
          style={{ zIndex, pointerEvents: visible ? 'auto' : 'none' }}
          onMouseDown={(e) => closeOnBackdrop && e.target === e.currentTarget && onClose && onClose()}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="ox-panel max-h-[calc(90vh/var(--ui-scale))] overflow-visible flex flex-col"
            style={{ width }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function ModalHeader({ icon: Icon, title, subtitle, right }) {
  return (
    <div className="px-5 py-4 flex items-start justify-between gap-3 border-b border-[#2c2e33] bg-[#141517] rounded-t-[12px] shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div className="w-12 h-12 rounded-ox bg-[#25262b] border border-[#373a40] flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5 text-white" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="text-[19px] font-bold text-white leading-tight truncate">{title}</h3>
          {subtitle && <p className="text-[13px] text-zinc-400 mt-1 font-medium">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export function ModalFooter({ children }) {
  return (
    <div className="px-5 py-3.5 flex justify-end gap-2.5 border-t border-[#2c2e33] bg-[#141517] rounded-b-[12px] shrink-0">
      {children}
    </div>
  );
}

// ───────────────────────────────────────────────────────────
// Card + Row — watermark-style grouped section: solid raised
// surface holding rows separated by hairline dividers.
// ───────────────────────────────────────────────────────────
export function Card({ className = '', children }) {
  return (
    <div className={`ox-card px-4 ${className}`}>
      <div className="divide-y divide-[#2c2e33]">{children}</div>
    </div>
  );
}

/** Label + optional hint on the left, control on the right. */
export function Row({ label, hint, children, className = '' }) {
  return (
    <div className={`min-h-[60px] flex items-center justify-between gap-4 py-2.5 ${className}`}>
      <div className="flex flex-col min-w-0">
        <span className="text-[15px] font-medium text-[#c1c2c5] leading-snug">{label}</span>
        {hint ? <span className="text-[13px] text-[#909296] leading-snug mt-0.5">{hint}</span> : null}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">{children}</div>
    </div>
  );
}

/** Small uppercase caption above a Card, with optional action on the right. */
export function SectionHeader({ children, right }) {
  return (
    <div className="flex items-center justify-between px-1 mb-2 min-h-[24px]">
      <span className="text-[12px] font-semibold uppercase tracking-wider text-[#909296]">{children}</span>
      {right}
    </div>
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
          ? 'bg-white'
          : 'bg-[#25262b] border border-[#373a40] hover:bg-[#2c2e33]'
      }`}
    >
      <motion.span
        initial={false}
        animate={{ x: value ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 600, damping: 32 }}
        className={`absolute w-[20px] h-[20px] rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.4)] flex items-center justify-center ${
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

  useEscapeClose(open, () => setOpen(false));

  const computePosition = () => {
    if (!triggerRef.current) return;
    // The page is zoomed for resolution scaling: getBoundingClientRect and
    // window.innerHeight report visual pixels, while the portal-rendered menu
    // is laid out in zoomed CSS pixels — so measure in visual space and divide
    // the final style values by the scale factor.
    const scale = getUiScale();
    const posScale = getUiPosScale();
    // Viewport size converted into the same coordinate space rects are
    // reported in — keeps flip/clamp math exact under every zoom scheme.
    const vwRect = (window.innerWidth * scale) / getUiZoom();
    const vhRect = (window.innerHeight * scale) / getUiZoom();
    const rect = triggerRef.current.getBoundingClientRect();
    const gap = 6 * scale;
    const maxMenuHeight = 256 * scale;
    const spaceBelow = vhRect - rect.bottom - gap;
    const spaceAbove = rect.top - gap;
    const upward = spaceBelow < 160 * scale && spaceAbove > spaceBelow;
    setOpenUpward(upward);

    // The menu is at least as wide as its trigger but grows to fit the longest
    // option, clamped to the space left of the screen edge — labels are never
    // cut off. Offsets divide by the measured position factor, lengths by the
    // measured size factor (they can differ across CEF builds under zoom).
    const style = {
      position: 'fixed',
      left: Math.max(8 * scale, rect.left) / posScale,
      minWidth: rect.width / scale,
      width: 'max-content',
      maxWidth: (vwRect - Math.max(8 * scale, rect.left) - 8 * scale) / scale,
      zIndex: 9999,
    };
    if (upward) {
      style.bottom = (vhRect - rect.top + gap) / posScale;
      style.maxHeight = Math.min(maxMenuHeight, spaceAbove) / scale;
    } else {
      style.top = (rect.bottom + gap) / posScale;
      style.maxHeight = Math.min(maxMenuHeight, spaceBelow) / scale;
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
              className="overflow-y-auto bg-[#25262b] border border-[#373a40] rounded-ox shadow-modal"
            >
              {options.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => { onChange && onChange(opt.value); setOpen(false); }}
                  className={`w-full flex items-center gap-2 px-3.5 py-2.5 text-[15px] font-medium text-left transition-colors ${
                    opt.value === value ? 'bg-[#2c2e33] text-white' : 'text-zinc-300 hover:bg-[#2c2e33] hover:text-white'
                  }`}
                >
                  {opt.value === value ? <FiCheck className="w-4 h-4 shrink-0" /> : <span className="w-4 shrink-0" />}
                  {opt.icon && <opt.icon className="w-4 h-4 shrink-0" />}
                  <span className="whitespace-nowrap">{opt.label}</span>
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
    <span className="inline-flex items-center gap-1.5 bg-[#2c2e33] border border-[#373a40] rounded-ox-sm px-2.5 py-1 text-white text-[13px] font-semibold">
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
      transition={spring}
      className="ox-card ox-card-hover px-5 relative overflow-hidden"
    >
      <div className="divide-y divide-[#2c2e33]">
        <div className="flex justify-between items-center py-3">
          <h3 className="text-[15px] font-semibold text-zinc-300">{title}</h3>
          {Icon && (
            <div className="w-10 h-10 rounded-ox bg-white border border-white flex items-center justify-center">
              <Icon className="w-4 h-4 text-accent-fg" />
            </div>
          )}
        </div>
        <div className="py-4">
          <div className="text-[36px] font-bold font-mono text-white tabular-nums leading-none">{shown}</div>
          {hint && <div className="text-[14px] text-zinc-500 mt-2">{hint}</div>}
        </div>
      </div>
    </motion.div>
  );
}

// ───────────────────────────────────────────────────────────
// Section header
// ───────────────────────────────────────────────────────────
export function SectionTitle({ children }) {
  return (
    <div className="text-[15px] font-semibold text-zinc-300 mb-3 flex items-center gap-2">
      <span className="w-1 h-3.5 rounded-full bg-[#5c5f66]" />
      {children}
    </div>
  );
}
