import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiSearch, FiX, FiLock, FiZap, FiBox, FiTool, FiAward,
  FiArrowLeft, FiMinus, FiPlus, FiCheck, FiAlertTriangle, FiPackage, FiBookOpen,
} from 'react-icons/fi';
import { useApp, useT } from '../../state/AppContext.jsx';
import { sendToLua, getItemImagePath } from '../../lib/nui';
import { staggerContainer, fadeUp, spring } from '../../lib/motion.js';
import CraftingOverlay from './CraftingOverlay.jsx';

// How many of `recipe` the player can make from what they're carrying, capped
// by the server's maxCraftAmount. A recipe with no ingredients is only bounded
// by the cap.
function maxCraftableFor(recipe, inventory, cap) {
  const ings = recipe.ingredients || [];
  if (ings.length === 0) return Math.max(0, cap);
  let max = Infinity;
  for (const ing of ings) {
    const need = ing.amount || 1;
    const have = (inventory && inventory[ing.item]) || 0;
    max = Math.min(max, Math.floor(have / need));
  }
  if (!Number.isFinite(max)) max = 0;
  return Math.max(0, Math.min(cap, max));
}

export default function BenchApp() {
  const { state, update } = useApp();
  const t = useT();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null); // { recipe, recipeIndex }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || state.crafting) return;
      if (selected) setSelected(null);
      else closeBench();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.crafting, selected]);

  const closeBench = () => {
    sendToLua('closeBench');
    update({ view: null, currentBench: null });
  };

  const bench = state.currentBench || { name: 'Crafting Table', recipes: [] };
  const recipes = bench.recipes || [];
  const playerLevel = state.playerXP.level || 1;
  const inventory = state.inventory || {};
  const maxCraftAmount = state.maxCraftAmount || 10;
  const learnedRecipes = state.learnedRecipes || [];
  const itemLabels = state.itemLabels || {};

  // Resolve a raw item name to its ox_inventory display label (raw name fallback).
  const labelFor = (name) => itemLabels[name] || name;

  // A recipe is blueprint-locked until the player has learned it (server-driven).
  const isBlueprintLocked = (recipe) =>
    !!recipe.requiresBlueprint && !!recipe.blueprintItem && !learnedRecipes.includes(recipe.name);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return recipes;
    return recipes.filter((r) => (r.label || r.name || '').toLowerCase().includes(q));
  }, [recipes, search]);

  const hiding = !!state.crafting;

  const openRecipe = (recipe, recipeIndex) => setSelected({ recipe, recipeIndex });

  const craft = (recipeIndex, amount) => {
    sendToLua('craftItem', { recipeIndex, amount });
    setSelected(null);
  };

  // Learn a blueprint-gated recipe. We keep the detail panel open so the player
  // sees it unlock in place once the server confirms (updates learnedRecipes).
  const learn = (recipeIndex) => {
    sendToLua('learnRecipe', { recipeIndex });
  };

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
      className="ox-panel relative w-[1100px] h-[700px] flex flex-col overflow-hidden shadow-panel"
    >
      {/* Header */}
        <header className="relative px-7 py-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-ox bg-white border border-white flex items-center justify-center shadow-[0_8px_26px_-6px_rgb(var(--ox-accent-rgb)/0.6)]">
              <FiTool className="w-5 h-5 text-accent-fg" />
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
              <span className="text-[13px] font-semibold text-white tabular-nums">Level {playerLevel}</span>
            </div>
          </div>
          <motion.button
            whileHover={{ rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            transition={spring}
            onClick={closeBench}
            className="w-9 h-9 rounded-ox border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/20 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
          >
            <FiX className="w-4 h-4" />
          </motion.button>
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
              <p className="text-[13px] text-zinc-400 mt-1">{t('selectItemToCraft', 'Select an item to view details and craft')}</p>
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
            <motion.div
              variants={staggerContainer(0.04)}
              initial="hidden"
              animate="show"
              className="grid grid-cols-3 gap-3"
            >
              {filtered.map((recipe, idx) => {
                const globalIndex = recipes.indexOf(recipe);
                return (
                  <RecipeCard
                    key={`${recipe.name}-${idx}`}
                    recipe={recipe}
                    playerLevel={playerLevel}
                    inventory={inventory}
                    imagePath={state.itemImagePath}
                    imageExtension={state.itemImageExtension}
                    blueprintLocked={isBlueprintLocked(recipe)}
                    labelFor={labelFor}
                    t={t}
                    onOpen={() => openRecipe(recipe, globalIndex + 1)}
                  />
                );
              })}
            </motion.div>
          )}
        </div>

        {/* Expanded recipe detail — overlays the panel, fades out with it while crafting */}
        <AnimatePresence>
          {selected && (
            <RecipeDetail
              key={selected.recipeIndex}
              recipe={selected.recipe}
              recipeIndex={selected.recipeIndex}
              playerLevel={playerLevel}
              inventory={inventory}
              imagePath={state.itemImagePath}
              imageExtension={state.itemImageExtension}
              maxCraftAmount={maxCraftAmount}
              blueprintLocked={isBlueprintLocked(selected.recipe)}
              labelFor={labelFor}
              onClose={() => setSelected(null)}
              onCraft={craft}
              onLearn={learn}
              t={t}
            />
          )}
        </AnimatePresence>

        {createPortal(
          <AnimatePresence>
            {state.crafting && <CraftingOverlay key="overlay" />}
          </AnimatePresence>,
          document.body
        )}
    </motion.div>
  );
}

function RecipeCard({ recipe, playerLevel, inventory, imagePath, imageExtension, blueprintLocked, labelFor = (n) => n, t = (k, f) => f || k, onOpen }) {
  const requiredLevel = recipe.requiredLevel || 1;
  const locked = requiredLevel > playerLevel;
  const resultItem = recipe.result?.item || recipe.name;
  const outputAmount = recipe.result?.amount || 1;
  const ingredients = recipe.ingredients || [];

  return (
    <motion.button
      type="button"
      variants={fadeUp}
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      transition={spring}
      onClick={onOpen}
      className="ox-card p-3.5 text-left ox-card-hover cursor-pointer hover:border-white/25 hover:bg-white/[0.03]"
    >
      <div className="relative w-full h-[100px] bg-black/40 rounded-ox flex items-center justify-center border border-white/10 overflow-hidden mb-3">
        <img
          src={getItemImagePath(resultItem, imagePath, imageExtension)}
          alt={resultItem}
          className="max-w-[64px] max-h-[64px] object-contain"
          onError={(e) => { e.currentTarget.style.opacity = '0.2'; }}
        />
        <div className="absolute top-2 right-2 bg-white text-accent-fg text-[11px] font-mono font-bold px-2 py-0.5 rounded-ox-sm tabular-nums">
          x{outputAmount}
        </div>
        {locked && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-1">
            <FiLock className="w-6 h-6 text-red-400" />
            <span className="text-[12px] font-semibold text-red-300 tabular-nums">Level {requiredLevel}</span>
          </div>
        )}
        {!locked && blueprintLocked && (
          <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center gap-1">
            <FiBookOpen className="w-6 h-6 text-amber-400" />
            <span className="text-[11px] font-semibold text-amber-300">{t('blueprintLocked', 'Blueprint required')}</span>
          </div>
        )}
      </div>
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold text-white truncate leading-tight">{recipe.label || labelFor(recipe.name)}</h3>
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
          {ingredients.slice(0, 4).map((ing, i) => {
            const have = (inventory && inventory[ing.item]) || 0;
            const enough = have >= (ing.amount || 1);
            return (
              <div key={i} className="flex items-center gap-1" title={`${labelFor(ing.item)} — have ${have}`}>
                <img
                  src={getItemImagePath(ing.item, imagePath, imageExtension)}
                  alt={ing.item}
                  className="w-4 h-4 object-contain"
                  onError={(e) => { e.currentTarget.style.opacity = '0.3'; }}
                />
                <span className={`text-[12px] tabular-nums ${enough ? 'text-zinc-300' : 'text-red-400'}`}>{ing.amount}×</span>
              </div>
            );
          })}
          {ingredients.length > 4 && (
            <span className="text-[12px] text-zinc-500 tabular-nums">+{ingredients.length - 4} more</span>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function RecipeDetail({ recipe, recipeIndex, playerLevel, inventory, imagePath, imageExtension, maxCraftAmount, blueprintLocked, labelFor = (n) => n, onClose, onCraft, onLearn, t }) {
  const requiredLevel = recipe.requiredLevel || 1;
  const locked = requiredLevel > playerLevel;
  const resultItem = recipe.result?.item || recipe.name;
  const outputAmount = recipe.result?.amount || 1;
  const ingredients = recipe.ingredients || [];

  // Blueprint gating — the player needs to hold the blueprint item to learn it.
  const blueprintLabel = recipe.blueprintItem ? labelFor(recipe.blueprintItem) : '';
  const hasBlueprintItem = !!recipe.blueprintItem && ((inventory && inventory[recipe.blueprintItem]) || 0) >= 1;

  const maxCraftable = maxCraftableFor(recipe, inventory, maxCraftAmount);
  const [qty, setQty] = useState(1);

  // Keep the chosen quantity within what's craftable as inventory refreshes.
  useEffect(() => {
    setQty((q) => Math.min(Math.max(1, q), Math.max(1, maxCraftable)));
  }, [maxCraftable]);

  const clamp = (n) => Math.min(Math.max(1, n), Math.max(1, maxCraftable));
  const canCraft = !locked && !blueprintLocked && maxCraftable >= 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="absolute inset-0 z-[60] bg-black/75 flex items-center justify-center px-8"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="ox-panel relative w-[560px] max-h-[88%] flex flex-col overflow-hidden shadow-panel"
      >
        {/* Header */}
        <div className="relative px-6 pt-5 pb-4 flex items-start gap-4 border-b border-white/10">
          <motion.button
            whileHover={{ x: -2 }}
            whileTap={{ scale: 0.9 }}
            transition={spring}
            onClick={onClose}
            className="w-9 h-9 rounded-ox border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/20 flex items-center justify-center text-zinc-300 hover:text-white transition-colors shrink-0"
            title={t('close', 'Close')}
          >
            <FiArrowLeft className="w-4 h-4" />
          </motion.button>
          <div className="relative w-16 h-16 bg-black/40 rounded-ox flex items-center justify-center border border-white/10 overflow-hidden shrink-0">
            <img
              src={getItemImagePath(resultItem, imagePath, imageExtension)}
              alt={resultItem}
              className="max-w-[44px] max-h-[44px] object-contain"
              onError={(e) => { e.currentTarget.style.opacity = '0.2'; }}
            />
            <div className="absolute bottom-1 right-1 bg-white text-accent-fg text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-ox-sm tabular-nums">
              x{outputAmount}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-[18px] font-bold text-white leading-tight truncate">{recipe.label || labelFor(recipe.name)}</h3>
            <div className="flex items-center gap-2 mt-2">
              <span className={`text-[12px] font-semibold tabular-nums px-2 py-1 rounded-ox-sm border ${
                locked ? 'text-red-300 border-red-500/30 bg-red-500/10' : 'text-white border-white/15 bg-white/[0.06]'
              }`}>
                {locked && <FiLock className="inline w-3 h-3 mr-1 -mt-0.5" />}
                {t('level', 'Level')} {requiredLevel}
              </span>
              {recipe.requiresBlueprint && (
                <span className={`flex items-center gap-1 text-[12px] font-semibold px-2 py-1 rounded-ox-sm border ${
                  blueprintLocked
                    ? 'text-amber-300 border-amber-500/30 bg-amber-500/10'
                    : 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
                }`}>
                  <FiBookOpen className="w-3 h-3" />
                  {blueprintLocked ? t('blueprint', 'Blueprint') : t('learned', 'Learned')}
                </span>
              )}
              {(recipe.xpReward || 0) > 0 && (
                <span className="flex items-center gap-1 text-[12px] font-mono font-semibold text-white tabular-nums bg-white/10 px-2 py-1 rounded-ox-sm">
                  <FiZap className="w-3 h-3" />
                  {recipe.xpReward} {t('xp', 'XP')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="relative px-6 py-5 space-y-5 overflow-y-auto scrollbar-hide">
          {recipe.description ? (
            <p className="text-[13px] leading-relaxed text-zinc-300">{recipe.description}</p>
          ) : null}

          {/* Materials */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-[12px] font-semibold text-zinc-400 uppercase tracking-wide">{t('ingredients', 'Materials')}</div>
              <div className="text-[12px] text-zinc-500 tabular-nums">{ingredients.length} {t('total', 'total')}</div>
            </div>
            {ingredients.length === 0 ? (
              <div className="text-[13px] text-zinc-500 py-2">{t('noMaterialsRequired', 'No materials required')}</div>
            ) : (
              <div className="space-y-1.5">
                {ingredients.map((ing, i) => {
                  const per = ing.amount || 1;
                  const need = per * qty;
                  const have = (inventory && inventory[ing.item]) || 0;
                  const enough = have >= need;
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-3 rounded-ox border px-3 py-2 ${
                        enough ? 'border-white/[0.08] bg-white/[0.02]' : 'border-red-500/25 bg-red-500/[0.06]'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-ox-sm bg-black/40 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={getItemImagePath(ing.item, imagePath, imageExtension)}
                          alt={ing.item}
                          className="w-5 h-5 object-contain"
                          onError={(e) => { e.currentTarget.style.opacity = '0.3'; }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium text-white truncate">{labelFor(ing.item)}</div>
                        {qty > 1 && (
                          <div className="text-[11px] text-zinc-500 tabular-nums">{per} × {qty}</div>
                        )}
                      </div>
                      <div className={`flex items-center gap-1.5 text-[13px] font-mono tabular-nums ${enough ? 'text-zinc-300' : 'text-red-400'}`}>
                        {enough
                          ? <FiCheck className="w-3.5 h-3.5 text-emerald-400" />
                          : <FiAlertTriangle className="w-3.5 h-3.5 text-red-400" />}
                        <span className={enough ? 'text-white' : 'text-red-400'}>{have}</span>
                        <span className="text-zinc-500">/ {need}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer — blueprint learn panel OR quantity selector + craft */}
        {blueprintLocked ? (
          <div className="relative border-t border-white/10 bg-white/[0.02] px-6 py-4 space-y-3">
            <div className="flex items-start gap-3 rounded-ox border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2.5">
              <div className="w-8 h-8 rounded-ox-sm bg-black/40 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={getItemImagePath(recipe.blueprintItem, imagePath, imageExtension)}
                  alt={recipe.blueprintItem}
                  className="w-5 h-5 object-contain"
                  onError={(e) => { e.currentTarget.style.opacity = '0.3'; }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-amber-200">
                  {(t('blueprintRequired', 'Requires blueprint: %s') || '').replace('%s', blueprintLabel)}
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  {hasBlueprintItem
                    ? t('blueprintHaveOne', 'You have the blueprint — learn this recipe to unlock it.')
                    : t('blueprintNeedItem', 'You need the blueprint item to learn this recipe.')}
                </div>
              </div>
            </div>
            <motion.button
              type="button"
              whileHover={hasBlueprintItem ? { y: -1 } : undefined}
              whileTap={hasBlueprintItem ? { scale: 0.97 } : undefined}
              transition={spring}
              disabled={!hasBlueprintItem}
              onClick={() => hasBlueprintItem && onLearn(recipeIndex)}
              className={`w-full h-10 rounded-ox flex items-center justify-center gap-2 text-[14px] font-bold transition-colors ${
                hasBlueprintItem
                  ? 'bg-white text-accent-fg hover:opacity-90 shadow-[0_8px_26px_-6px_rgb(var(--ox-accent-rgb)/0.6)]'
                  : 'bg-white/[0.06] text-zinc-500 border border-white/10 cursor-not-allowed'
              }`}
            >
              <FiBookOpen className="w-4 h-4" />
              {t('learnRecipe', 'Learn Recipe')}
            </motion.button>
          </div>
        ) : (
        <div className="relative border-t border-white/10 bg-white/[0.02] px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[12px] text-zinc-400">
              {locked ? (
                <span className="text-red-300">{t('levelTooLowShort', `Requires level ${requiredLevel}`)}</span>
              ) : maxCraftable >= 1 ? (
                <>
                  {t('youCanCraft', 'You can craft up to')}{' '}
                  <span className="text-white font-semibold tabular-nums">{maxCraftable}</span>
                </>
              ) : (
                <span className="text-red-300">{t('notEnoughMaterials', 'Not enough materials')}</span>
              )}
            </div>
            <div className="text-[12px] text-zinc-500 tabular-nums">
              {t('makes', 'Makes')} <span className="text-white font-semibold">{outputAmount * qty}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <StepBtn icon={FiMinus} disabled={!canCraft || qty <= 1} onClick={() => setQty((q) => clamp(q - 1))} />
              <div className="w-16 h-10 rounded-ox border border-white/12 bg-black/30 flex items-center justify-center text-[18px] font-mono font-bold text-white tabular-nums">
                {maxCraftable >= 1 ? qty : 0}
              </div>
              <StepBtn icon={FiPlus} disabled={!canCraft || qty >= maxCraftable} onClick={() => setQty((q) => clamp(q + 1))} />
            </div>
            <button
              type="button"
              disabled={!canCraft || qty >= maxCraftable}
              onClick={() => setQty(maxCraftable)}
              className="h-10 px-3 rounded-ox border border-white/12 bg-white/[0.04] text-[12px] font-semibold text-zinc-200 hover:bg-white/[0.1] hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
            >
              {t('max', 'Max')}
            </button>

            <motion.button
              type="button"
              whileHover={canCraft ? { y: -1 } : undefined}
              whileTap={canCraft ? { scale: 0.97 } : undefined}
              transition={spring}
              disabled={!canCraft}
              onClick={() => canCraft && onCraft(recipeIndex, qty)}
              className={`flex-1 h-10 rounded-ox flex items-center justify-center gap-2 text-[14px] font-bold transition-colors ${
                canCraft
                  ? 'bg-white text-accent-fg hover:opacity-90 shadow-[0_8px_26px_-6px_rgb(var(--ox-accent-rgb)/0.6)]'
                  : 'bg-white/[0.06] text-zinc-500 border border-white/10 cursor-not-allowed'
              }`}
            >
              <FiPackage className="w-4 h-4" />
              {qty > 1 ? `${t('craft', 'Craft')} ${qty}×` : t('craft', 'Craft')}
            </motion.button>
          </div>
        </div>
        )}
      </motion.div>
    </motion.div>
  );
}

function StepBtn({ icon: Icon, disabled, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-9 h-10 rounded-ox border border-white/12 bg-white/[0.04] flex items-center justify-center text-zinc-200 hover:bg-white/[0.1] hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}
