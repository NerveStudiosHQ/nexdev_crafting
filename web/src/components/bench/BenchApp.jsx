import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiSearch, FiX, FiLock, FiZap, FiBox, FiTool, FiAward } from 'react-icons/fi';
import { useApp, useT } from '../../state/AppContext.jsx';
import { sendToLua, getItemImagePath } from '../../lib/nui';
import CraftingOverlay from './CraftingOverlay.jsx';

export default function BenchApp() {
  const { state, update } = useApp();
  const t = useT();
  const [search, setSearch] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !state.crafting) closeBench();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.crafting]);

  const closeBench = () => {
    sendToLua('closeBench');
    update({ view: null, currentBench: null });
  };

  const bench = state.currentBench || { name: 'Crafting Table', recipes: [] };
  const recipes = bench.recipes || [];
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return recipes;
    return recipes.filter((r) => (r.label || r.name || '').toLowerCase().includes(q));
  }, [recipes, search]);

  const hiding = !!state.crafting;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{
        opacity: hiding ? 0 : 1,
        scale: hiding ? 0.98 : 1,
        y: 0,
      }}
      exit={{ opacity: 0, scale: 0.97, y: 8 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      style={{ pointerEvents: hiding ? 'none' : 'auto' }}
      className="ox-panel relative w-[1100px] h-[700px] flex flex-col overflow-hidden shadow-2xl"
    >
      {/* Header */}
        <header className="px-7 py-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-ox bg-white border border-white flex items-center justify-center">
              <FiTool className="w-5 h-5 text-black" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold text-white leading-tight">
                {bench.name || t('craftingTable', 'Crafting Table')}
              </h1>
              <p className="text-[13px] text-zinc-400 mt-0.5">
                {t('craftingTitle', 'Crafting Station')}
              </p>
            </div>
            <div className="ml-3 flex items-center gap-2 px-3 py-1.5 rounded-ox border border-white/15 bg-white/[0.06]">
              <FiAward className="w-3.5 h-3.5 text-white" />
              <span className="text-[13px] font-semibold text-white tabular-nums">Level {state.playerXP.level || 1}</span>
            </div>
          </div>
          <button
            onClick={closeBench}
            className="w-9 h-9 rounded-ox border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/20 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
          >
            <FiX className="w-4 h-4" />
          </button>
        </header>

        {/* Search */}
        <div className="px-7 py-4 border-b border-white/10">
          <div className="relative">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchRecipes', 'Search available recipes...')}
              className="ox-input pl-11"
            />
          </div>
        </div>

        {/* Recipes */}
        <div className="flex-1 overflow-y-auto px-7 py-5 scrollbar-hide">
          <div className="flex items-end justify-between mb-4">
            <div>
              <h2 className="text-[17px] font-semibold text-white">{t('availableRecipes', 'Available Recipes')}</h2>
              <p className="text-[13px] text-zinc-400 mt-1">{t('selectItemToCraft', 'Select an item to begin crafting')}</p>
            </div>
            <div className="text-[13px] text-zinc-400 tabular-nums">{filtered.length} / {recipes.length}</div>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-72 text-center">
              <div className="w-16 h-16 rounded-full border border-white/10 bg-white/[0.03] flex items-center justify-center mb-4">
                <FiBox className="w-7 h-7 text-zinc-600" />
              </div>
              <p className="text-[14px] text-zinc-400 font-medium">{t('noRecipes', 'No recipes available')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {filtered.map((recipe, idx) => {
                const globalIndex = recipes.indexOf(recipe);
                return (
                  <RecipeCard
                    key={`${recipe.name}-${idx}`}
                    recipe={recipe}
                    playerLevel={state.playerXP.level || 1}
                    imagePath={state.itemImagePath}
                    onCraft={() => sendToLua('craftItem', { recipeIndex: globalIndex + 1 })}
                  />
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-white/10 px-7 py-2.5 flex items-center justify-end gap-2 bg-black/20 select-none">
          <img
            src="https://r2.fivemanage.com/R7IAid9kRm2Lfcw4iVs2o/ZEX-dev-banner-1000x1000-removebg-preview.png"
            alt="NEX Development"
            className="w-5 h-5 object-contain opacity-80"
            draggable={false}
          />
          <span className="text-zinc-500 text-[11px]">Created by</span>
          <span className="text-zinc-200 text-[12px] font-semibold">NEX Development</span>
        </div>

        {createPortal(
          <AnimatePresence>
            {state.crafting && <CraftingOverlay key="overlay" />}
          </AnimatePresence>,
          document.body
        )}
    </motion.div>
  );
}

function RecipeCard({ recipe, playerLevel, imagePath, onCraft }) {
  const requiredLevel = recipe.requiredLevel || 1;
  const locked = requiredLevel > playerLevel;
  const resultItem = recipe.result?.item || recipe.name;
  const outputAmount = recipe.result?.amount || 1;
  const ingredients = recipe.ingredients || [];

  return (
    <button
      type="button"
      onClick={locked ? undefined : onCraft}
      disabled={locked}
      className={`ox-card p-3.5 text-left transition-all ${
        locked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-white/25 hover:bg-white/[0.03]'
      }`}
    >
      <div className="relative w-full h-[100px] bg-black/40 rounded-ox flex items-center justify-center border border-white/10 overflow-hidden mb-3">
        <img
          src={getItemImagePath(resultItem, imagePath)}
          alt={resultItem}
          className="max-w-[64px] max-h-[64px] object-contain"
          onError={(e) => { e.currentTarget.style.opacity = '0.2'; }}
        />
        <div className="absolute top-2 right-2 bg-white text-black text-[11px] font-mono font-bold px-2 py-0.5 rounded-ox-sm tabular-nums">
          x{outputAmount}
        </div>
        {locked && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-1">
            <FiLock className="w-6 h-6 text-red-400" />
            <span className="text-[12px] font-semibold text-red-300 tabular-nums">Level {requiredLevel}</span>
          </div>
        )}
      </div>
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold text-white truncate leading-tight">{recipe.label || recipe.name}</h3>
          <p className="text-[12px] text-zinc-400 mt-1 tabular-nums">Level {requiredLevel}</p>
        </div>
        {(recipe.xpReward || 0) > 0 && (
          <div className="flex items-center gap-1 text-[12px] font-mono font-semibold text-white shrink-0 tabular-nums bg-white/10 px-2 py-1 rounded-ox-sm">
            <FiZap className="w-3 h-3" />
            {recipe.xpReward}
          </div>
        )}
      </div>
      <div className="pt-2.5 border-t border-white/[0.08]">
        <div className="text-[12px] text-zinc-500 mb-2">Materials</div>
        <div className="flex flex-wrap items-center gap-2">
          {ingredients.slice(0, 4).map((ing, i) => (
            <div key={i} className="flex items-center gap-1" title={ing.item}>
              <img
                src={getItemImagePath(ing.item, imagePath)}
                alt={ing.item}
                className="w-4 h-4 object-contain"
                onError={(e) => { e.currentTarget.style.opacity = '0.3'; }}
              />
              <span className="text-[12px] text-zinc-300 tabular-nums">{ing.amount}×</span>
            </div>
          ))}
          {ingredients.length > 4 && (
            <span className="text-[12px] text-zinc-500 tabular-nums">+{ingredients.length - 4}</span>
          )}
        </div>
      </div>
    </button>
  );
}
