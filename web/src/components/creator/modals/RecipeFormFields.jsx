import { useState } from 'react';
import { FiPlus, FiX, FiSearch } from 'react-icons/fi';
import { Input } from '../../ui/Primitives.jsx';
import ItemBrowser from './ItemBrowser.jsx';

export function emptyRecipe() {
  return {
    name: '', label: '', description: '',
    ingredients: [],
    result: { item: '', amount: 1 },
    craftTime: 5000,
    requiredLevel: 1,
    xpReward: 10,
    failChance: 10,
    skillCheck: true,
    requiresBlueprint: false,
    blueprintItem: '',
    consumeBlueprint: true,
  };
}

export default function RecipeFormFields({ recipe, onChange }) {
  const [browser, setBrowser] = useState(null);

  const update = (patch) => onChange({ ...recipe, ...patch });
  const updateResult = (patch) => onChange({ ...recipe, result: { ...(recipe.result || {}), ...patch } });

  const addIngredient = () => onChange({ ...recipe, ingredients: [...(recipe.ingredients || []), { item: '', amount: 1 }] });
  const updateIngredient = (i, patch) => {
    const next = [...(recipe.ingredients || [])];
    next[i] = { ...next[i], ...patch };
    onChange({ ...recipe, ingredients: next });
  };
  const removeIngredient = (i) => {
    const next = [...(recipe.ingredients || [])];
    next.splice(i, 1);
    onChange({ ...recipe, ingredients: next });
  };

  const browseTo = (field, ingredientIndex) => setBrowser({ field, ingredientIndex });

  const onSelectItem = (item) => {
    if (!browser) return;
    if (browser.field === 'name') {
      const patch = { name: item.name };
      if (!recipe.label) patch.label = item.label || item.name;
      onChange({ ...recipe, ...patch, result: { ...(recipe.result || {}), item: recipe.result?.item || item.name } });
    } else if (browser.field === 'result') {
      updateResult({ item: item.name });
    } else if (browser.field === 'ingredient') {
      updateIngredient(browser.ingredientIndex, { item: item.name });
    } else if (browser.field === 'blueprint') {
      update({ blueprintItem: item.name });
    }
    setBrowser(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="ox-label">Recipe Name (Item)</label>
          <div className="flex gap-1.5">
            <input
              className="ox-input"
              placeholder="e.g., lockpick"
              value={recipe.name || ''}
              onChange={(e) => update({ name: e.target.value })}
            />
            <button
              type="button"
              onClick={() => browseTo('name')}
              className="w-9 h-9 rounded-ox-sm border border-ox-border bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-center text-ox-subtle hover:text-ox-bright shrink-0"
            >
              <FiSearch className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <Input label="Display Label" placeholder="e.g., Lockpick" value={recipe.label || ''} onChange={(e) => update({ label: e.target.value })} />
      </div>

      <div>
        <label className="ox-label">Description</label>
        <textarea
          className="ox-input resize-none h-[68px] leading-snug"
          placeholder="Shown in the expanded crafting view (optional)"
          maxLength={255}
          value={recipe.description || ''}
          onChange={(e) => update({ description: e.target.value })}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="ox-label !mb-0">Ingredients</label>
          <button type="button" onClick={addIngredient} className="ox-btn">
            <FiPlus className="w-3 h-3" /> Add
          </button>
        </div>
        <div className="space-y-1.5">
          {(recipe.ingredients || []).length === 0 && (
            <div className="text-center py-4 text-[11px] text-ox-muted">No ingredients added yet</div>
          )}
          {(recipe.ingredients || []).map((ing, i) => (
            <div key={i} className="ox-card p-2 flex items-center gap-2">
              <input
                placeholder="Item name"
                value={ing.item || ''}
                onChange={(e) => updateIngredient(i, { item: e.target.value })}
                className="ox-input"
              />
              <button
                type="button"
                onClick={() => browseTo('ingredient', i)}
                className="w-8 h-8 rounded-ox-sm border border-ox-border bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-center text-ox-subtle hover:text-ox-bright shrink-0"
              >
                <FiSearch className="w-3 h-3" />
              </button>
              <input
                type="number" min={1}
                value={ing.amount || 1}
                onChange={(e) => updateIngredient(i, { amount: parseInt(e.target.value) || 1 })}
                className="ox-input w-16 text-center tabular-nums"
              />
              <button
                type="button"
                onClick={() => removeIngredient(i)}
                className="w-8 h-8 rounded-ox-sm bg-red-500/10 border border-red-500/25 text-red-400 hover:text-red-300 hover:bg-red-500/20 flex items-center justify-center shrink-0"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="ox-label">Result Item</label>
        <div className="grid grid-cols-[1fr_100px] gap-2">
          <div className="flex gap-1.5">
            <input
              placeholder="Item name"
              value={recipe.result?.item || ''}
              onChange={(e) => updateResult({ item: e.target.value })}
              className="ox-input"
            />
            <button
              type="button"
              onClick={() => browseTo('result')}
              className="w-9 h-9 rounded-ox-sm border border-ox-border bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-center text-ox-subtle hover:text-ox-bright shrink-0"
            >
              <FiSearch className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="number" min={1}
            value={recipe.result?.amount || 1}
            onChange={(e) => updateResult({ amount: parseInt(e.target.value) || 1 })}
            className="ox-input text-center tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input label="Craft Time (ms)" type="number" min={1000}
          value={recipe.craftTime || 5000}
          onChange={(e) => update({ craftTime: parseInt(e.target.value) || 5000 })} className="tabular-nums" />
        <Input label="Required Level" type="number" min={1}
          value={recipe.requiredLevel || 1}
          onChange={(e) => update({ requiredLevel: parseInt(e.target.value) || 1 })} className="tabular-nums" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input label="XP Reward" type="number" min={0}
          value={recipe.xpReward || 10}
          onChange={(e) => update({ xpReward: parseInt(e.target.value) || 0 })} className="tabular-nums" />
        <Input label="Fail Chance (%)" type="number" min={0} max={100}
          value={recipe.failChance || 10}
          onChange={(e) => update({ failChance: parseInt(e.target.value) || 0 })} className="tabular-nums" />
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          className="ox-check"
          checked={recipe.skillCheck !== false}
          onChange={(e) => update({ skillCheck: e.target.checked })}
        />
        <span className="text-[13px] text-ox-text">Require Skill Check</span>
      </label>

      {/* Blueprint — gate this recipe behind a learnable item */}
      <div className="rounded-ox border border-ox-border bg-white/[0.02] p-3 space-y-3">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            className="ox-check"
            checked={!!recipe.requiresBlueprint}
            onChange={(e) => update({ requiresBlueprint: e.target.checked })}
          />
          <span className="text-[13px] text-ox-text font-semibold">Require Blueprint</span>
        </label>
        <p className="text-[11px] text-ox-muted -mt-1.5 ml-[26px]">
          Players must learn this recipe with a blueprint item before they can craft it.
        </p>

        {recipe.requiresBlueprint && (
          <div className="space-y-3 pt-1">
            <div>
              <label className="ox-label">Blueprint Item</label>
              <div className="flex gap-1.5">
                <input
                  className="ox-input"
                  placeholder="e.g., blueprint_lockpick"
                  value={recipe.blueprintItem || ''}
                  onChange={(e) => update({ blueprintItem: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => browseTo('blueprint')}
                  className="w-9 h-9 rounded-ox-sm border border-ox-border bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-center text-ox-subtle hover:text-ox-bright shrink-0"
                >
                  <FiSearch className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                className="ox-check"
                checked={recipe.consumeBlueprint !== false}
                onChange={(e) => update({ consumeBlueprint: e.target.checked })}
              />
              <span className="text-[13px] text-ox-text">Consume blueprint when learned</span>
            </label>
          </div>
        )}
      </div>

      <ItemBrowser open={!!browser} onSelect={onSelectItem} onClose={() => setBrowser(null)} />
    </div>
  );
}
