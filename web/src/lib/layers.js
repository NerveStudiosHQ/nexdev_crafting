import { useEffect, useState, useSyncExternalStore } from 'react';

// Global modal layer stack. Every open modal registers here; only the topmost
// layer is visible — everything beneath it (other modals, the panel that
// opened them) fades out completely and returns when the layer above closes.
let stack = [];
const listeners = new Set();
let nextId = 1;

function subscribe(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function emit() {
  listeners.forEach((cb) => cb());
}

/** Register an open modal; returns whether it is the topmost layer. */
export function useModalLayer(open) {
  const [id] = useState(() => nextId++);
  useEffect(() => {
    if (!open) return;
    stack = [...stack, id];
    emit();
    return () => {
      stack = stack.filter((x) => x !== id);
      emit();
    };
  }, [open, id]);
  const top = useSyncExternalStore(subscribe, () => (stack.length ? stack[stack.length - 1] : null));
  return { isTop: top === id };
}

/** How many modal layers are open — panels hide themselves while > 0. */
export function useModalDepth() {
  return useSyncExternalStore(subscribe, () => stack.length);
}
