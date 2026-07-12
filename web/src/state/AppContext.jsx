import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { onMessage, sendToLua } from '../lib/nui';

const AppContext = createContext(null);

// Apply the configured accent color to the CSS variables the whole theme is
// driven by. Every text-white / bg-white / border-white utility + the ox.accent*
// tokens follow `--ox-accent-rgb`; text that sits ON an accent fill (primary
// buttons, badges) uses `--ox-accent-fg`, which we set to black or white based
// on the accent's luminance so it's always readable at any configured color.
// Accepts hex ('#e11d48', '#fff') or an "r g b" / "r,g,b" triplet.
function applyAccent(color) {
  if (!color) return;
  let h = String(color).trim();
  let rgb = null;

  if (h.startsWith('#')) {
    h = h.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (h.length === 6) {
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      if (![r, g, b].some(Number.isNaN)) rgb = [r, g, b];
    }
  } else {
    const parts = h.split(/[\s,]+/).map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) rgb = parts;
  }

  if (!rgb) return;

  const root = document.documentElement.style;
  root.setProperty('--ox-accent-rgb', rgb.join(' '));

  // Perceived luminance (WCAG) → readable on-accent text color.
  const srgb = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const lum = 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
  root.setProperty('--ox-accent-fg', lum > 0.45 ? '9 9 11' : '250 250 250');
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
  itemImageExtension: 'png',
  allItems: {},
  allItemsList: [],
  itemLabels: {}, // { [itemName]: label } resolved from the inventory for the open bench
  coords: { x: 0, y: 0, z: 0 },
  playerXP: { xp: 0, level: 1 },
  currentBench: null,
  learnedRecipes: [], // recipe names the player has unlocked via blueprints
  inventory: {}, // { [itemName]: count } for ingredients used by the open bench
  maxCraftAmount: 10, // ceiling for the "craft x N" selector
  crafting: null, // { craftTime, recipe, startedAt, amount }
  receivedPlayerInfo: null,
  propPlacerResult: null,
  placerActive: false,
  placerLocked: false, // is the placement ghost locked in place (vs following aim)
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
            itemImageExtension: data.itemImageExtension || 'png',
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
            inventory: data.inventory || {},
            learnedRecipes: Array.isArray(data.learnedRecipes) ? data.learnedRecipes : [],
            itemLabels: data.itemLabels || {},
            maxCraftAmount: (data.config && data.config.maxCraftAmount) || 10,
            locale: data.locale || {},
            itemImagePath: (data.config && data.config.itemImagePath) || 'nui://ox_inventory/web/images/',
            itemImageExtension: (data.config && data.config.itemImageExtension) || 'png',
          });
          break;
        case 'updateInventory':
          update({ inventory: data.inventory || {} });
          break;
        case 'recipeLearned':
          if (data.recipeName) {
            update((s) => (
              s.learnedRecipes.includes(data.recipeName)
                ? s
                : { learnedRecipes: [...s.learnedRecipes, data.recipeName] }
            ));
          }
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
          update({ crafting: { craftTime: data.craftTime || 5000, recipe: data.recipe, startedAt: Date.now(), amount: data.amount || 1 } });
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
          update({ placerActive: true, placerLocked: !!data.locked });
          break;
        case 'placerState':
          update({ placerLocked: !!data.locked });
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
