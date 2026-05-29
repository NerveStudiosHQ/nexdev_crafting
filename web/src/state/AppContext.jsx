import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { onMessage, sendToLua } from '../lib/nui';

const AppContext = createContext(null);

// Apply the configured accent color to the CSS variable that the whole theme
// (every text-white / bg-white / border-white utility) is driven by.
// Accepts hex ('#e11d48', '#fff') or an "r g b" / "r,g,b" triplet.
function applyAccent(color) {
  if (!color) return;
  let h = String(color).trim();
  let triplet = null;

  if (h.startsWith('#')) {
    h = h.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (h.length === 6) {
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      if (![r, g, b].some(Number.isNaN)) triplet = `${r} ${g} ${b}`;
    }
  } else {
    const parts = h.split(/[\s,]+/).map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) triplet = parts.join(' ');
  }

  if (triplet) document.documentElement.style.setProperty('--ox-accent-rgb', triplet);
}

const initialState = {
  view: null, // null | 'creator' | 'bench'
  benches: [],
  benchTypes: {},
  accessTypes: {},
  propModels: {},
  recipeGroups: [],
  settings: {},
  locale: {},
  itemImagePath: 'nui://ox_inventory/web/images/',
  allItems: {},
  allItemsList: [],
  coords: { x: 0, y: 0, z: 0 },
  playerXP: { xp: 0, level: 1 },
  currentBench: null,
  crafting: null, // { craftTime, recipe, startedAt }
  receivedPlayerInfo: null,
  propPlacerResult: null,
  placerActive: false,
};

export function AppProvider({ children }) {
  const [state, setState] = useState(initialState);
  const update = useCallback((patch) => setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) })), []);

  useEffect(() => {
    const off = onMessage((data) => {
      if (!data || !data.action) return;
      switch (data.action) {
        case 'openCreator': {
          const itemsObj = data.allItems || {};
          const list = Object.values(itemsObj).sort((a, b) => (a.label || '').localeCompare(b.label || ''));
          applyAccent(data.settings && data.settings.theme && data.settings.theme.accentColor);
          update({
            view: 'creator',
            benches: data.benches || [],
            benchTypes: data.benchTypes || {},
            accessTypes: data.accessTypes || {},
            propModels: data.propModels || {},
            recipeGroups: data.recipeGroups || [],
            settings: data.settings || {},
            locale: data.locale || {},
            itemImagePath: data.itemImagePath || 'nui://ox_inventory/web/images/',
            allItems: itemsObj,
            allItemsList: list,
            coords: data.coords || { x: 0, y: 0, z: 0 },
          });
          break;
        }
        case 'closeCreator':
          update({ view: state.view === 'bench' ? 'bench' : null });
          break;
        case 'openBench':
          applyAccent(data.config && data.config.accentColor);
          update({
            view: 'bench',
            currentBench: data.bench || null,
            playerXP: { xp: (data.playerXP && data.playerXP.xp) || 0, level: data.playerLevel || 1 },
            locale: data.locale || {},
            itemImagePath: (data.config && data.config.itemImagePath) || 'nui://ox_inventory/web/images/',
          });
          break;
        case 'closeBench':
        case 'hideBenchForCrafting':
          update({ view: null, currentBench: null });
          break;
        case 'benchesUpdated':
          if (Array.isArray(data.benches)) update({ benches: data.benches });
          break;
        case 'updateCoords':
          if (data.coords) update({ coords: data.coords });
          break;
        case 'updateXP':
          update({ playerXP: { xp: data.xp || 0, level: data.level || 1 } });
          break;
        case 'startCrafting':
          update({ crafting: { craftTime: data.craftTime || 5000, recipe: data.recipe, startedAt: Date.now() } });
          break;
        case 'craftSuccess':
        case 'craftFailed':
        case 'craftCancelled':
          update({ crafting: null });
          break;
        case 'receivePlayerInfo':
          update({ receivedPlayerInfo: data });
          break;
        case 'hidePropPlacer':
          update({ placerActive: true });
          break;
        case 'propPlacerComplete':
          update({ placerActive: false, propPlacerResult: data });
          break;
        default:
          break;
      }
    });

    // Tell Lua the UI is ready
    sendToLua('uiReady', {});
    return off;
  }, [update, state.view]);

  const value = useMemo(() => ({ state, update }), [state, update]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function useT() {
  const { state } = useApp();
  return (key, fallback) => (state.locale && state.locale[key]) || fallback || key;
}
