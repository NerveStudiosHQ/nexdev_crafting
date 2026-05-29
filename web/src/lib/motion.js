// Shared framer-motion presets + helpers so every menu animates with one
// consistent, springy vocabulary instead of ad-hoc per-component values.
import { useEffect, useRef, useState } from 'react';

export const EASE = [0.16, 1, 0.3, 1];

export const spring = { type: 'spring', stiffness: 420, damping: 32, mass: 0.7 };
export const softSpring = { type: 'spring', stiffness: 260, damping: 26 };

// Container that staggers its children in. Use with initial="hidden" animate="show".
export const staggerContainer = (staggerChildren = 0.05, delayChildren = 0.05) => ({
  hidden: {},
  show: { transition: { staggerChildren, delayChildren } },
});

// A list/grid item that fades + lifts in.
export const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.36, ease: EASE } },
};

export const fadeIn = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3, ease: EASE } },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.94, y: 10 },
  show: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.32, ease: EASE } },
};

// Exit used by list rows so deletions animate out instead of snapping.
export const rowExit = { opacity: 0, x: -16, scale: 0.97, transition: { duration: 0.18, ease: 'easeIn' } };

// Smoothly counts a number up from its previous value (eased). Returns the
// integer to render. Falls back to the raw value for non-numbers.
export function useCountUp(target = 0, duration = 750) {
  const numeric = typeof target === 'number' ? target : Number(target);
  const isNum = !Number.isNaN(numeric);
  const [value, setValue] = useState(isNum ? numeric : 0);
  const fromRef = useRef(isNum ? numeric : 0);

  useEffect(() => {
    if (!isNum) return;
    const from = fromRef.current;
    const to = numeric;
    if (from === to) { setValue(to); return; }

    let raf;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setValue(Math.round(from + (to - from) * eased));
      if (t < 1) raf = requestAnimationFrame(step);
      else fromRef.current = to;
    };
    raf = requestAnimationFrame(step);
    return () => raf && cancelAnimationFrame(raf);
  }, [numeric, isNum, duration]);

  return isNum ? value : target;
}
