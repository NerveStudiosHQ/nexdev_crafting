import { useState } from 'react';
import { FiPlus, FiX, FiSearch } from 'react-icons/fi';
import { Card, Row, SectionHeader, Toggle } from '../../ui/Primitives.jsx';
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

// Square helper button that sits next to an input and opens the item browser.
function BrowseButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-10 h-10 rounded-ox border border-[#373a40] bg-[#2c2e33] hover:bg-[#373a40] flex items-center justify-center text-zinc-300 hover:text-white shrink-0 transition-colors"
    >
      <FiSearch className="w-3.5 h-3.5" />
    </button>
  );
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

  const ingredients = recipe.ingredients || [];

  return (
    <div className="space-y-5">
      {/* ─── Item ─── */}
      <div>
        <SectionHeader>Item</SectionHeader>
        <Card>
          <Row label="Recipe Name" hint="Internal item name">
            <div className="flex items-center gap-1.5">
              <input
                className="ox-input w-[190px]"
                placeholder="e.g., lockpick"
                value={recipe.name || ''}
                onChange={(e) => update({ name: e.target.value })}
              />
              <BrowseButton onClick={() => browseTo('name')} />
            </div>
          </Row>
          <Row label="Display Label" hint="Name shown to players">
            <input
              className="ox-input w-[232px]"
              placeholder="e.g., Lockpick"
              value={recipe.label || ''}
              onChange={(e) => update({ label: e.target.value })}
            />
          </Row>
          <div className="py-3">
            <div className="text-[15px] font-medium text-[#c1c2c5] mb-2">Description</div>
            <textarea
              className="ox-input h-[68px] py-2 resize-none leading-snug"
              placeholder="Shown in the expanded crafting view (optional)"
              maxLength={255}
              value={recipe.description || ''}
              onChange={(e) => update({ description: e.target.value })}
            />
          </div>
        </Card>
      </div>

      {/* ─── Ingredients ─── */}
      <div>
        <SectionHeader
          right={
            <button type="button" onClick={addIngredient} className="ox-btn h-9 px-3 text-[13px]">
              <FiPlus className="w-3 h-3" /> Add
            </button>
          }
        >
          Ingredients ({ingredients.length})
        </SectionHeader>
        <Card>
          {ingredients.length === 0 && (
            <div className="py-4 text-center text-[13px] text-[#909296]">No ingredients added yet</div>
          )}
          {ingredients.map((ing, i) => (
            <div key={i} className="flex items-center gap-2 py-2.5">
              <span className="w-5 text-[13px] text-[#5c5f66] font-mono tabular-nums shrink-0">{i + 1}.</span>
              <input
                placeholder="Item name"
                value={ing.item || ''}
                onChange={(e) => updateIngredient(i, { item: e.target.value })}
                className="ox-input flex-1"
              />
              <BrowseButton onClick={() => browseTo('ingredient', i)} />
              <input
                type="number" min={1}
                value={ing.amount || 1}
                onChange={(e) => updateIngredient(i, { amount: parseInt(e.target.value) || 1 })}
                className="ox-input w-16 text-center tabular-nums"
              />
              <button
                type="button"
                onClick={() => removeIngredient(i)}
                className="w-10 h-10 rounded-ox bg-[#2b1d1f] border border-[#4a2a2d] text-red-400 hover:text-red-300 hover:bg-[#3a2528] flex items-center justify-center shrink-0 transition-colors"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </Card>
      </div>

      {/* ─── Result ─── */}
      <div>
        <SectionHeader>Result</SectionHeader>
        <Card>
          <Row label="Result Item" hint="Item given on success">
            <div className="flex items-center gap-1.5">
              <input
                placeholder="Item name"
                value={recipe.result?.item || ''}
                onChange={(e) => updateResult({ item: e.target.value })}
                className="ox-input w-[190px]"
              />
              <BrowseButton onClick={() => browseTo('result')} />
            </div>
          </Row>
          <Row label="Amount" hint="Items given per craft">
            <input
              type="number" min={1}
              value={recipe.result?.amount || 1}
              onChange={(e) => updateResult({ amount: parseInt(e.target.value) || 1 })}
              className="ox-input w-[90px] text-center tabular-nums"
            />
          </Row>
        </Card>
      </div>

      {/* ─── Crafting ─── */}
      <div>
        <SectionHeader>Crafting</SectionHeader>
        <Card>
          <Row label="Craft Time" hint="Milliseconds per craft">
            <input
              type="number" min={1000}
              value={recipe.craftTime || 5000}
              onChange={(e) => update({ craftTime: parseInt(e.target.value) || 5000 })}
              className="ox-input w-[110px] text-center tabular-nums"
            />
          </Row>
          <Row label="Required Level" hint="Minimum crafting level">
            <input
              type="number" min={1}
              value={recipe.requiredLevel || 1}
              onChange={(e) => update({ requiredLevel: parseInt(e.target.value) || 1 })}
              className="ox-input w-[110px] text-center tabular-nums"
            />
          </Row>
          <Row label="XP Reward" hint="Experience gained per craft">
            <input
              type="number" min={0}
              value={recipe.xpReward || 10}
              onChange={(e) => update({ xpReward: parseInt(e.target.value) || 0 })}
              className="ox-input w-[110px] text-center tabular-nums"
            />
          </Row>
          <Row label="Fail Chance" hint="Percent chance the craft fails">
            <input
              type="number" min={0} max={100}
              value={recipe.failChance || 10}
              onChange={(e) => update({ failChance: parseInt(e.target.value) || 0 })}
              className="ox-input w-[110px] text-center tabular-nums"
            />
          </Row>
          <Row label="Skill Check" hint="Require the minigame while crafting">
            <Toggle value={recipe.skillCheck !== false} onChange={(v) => update({ skillCheck: v })} />
          </Row>
        </Card>
      </div>

      {/* ─── Blueprint ─── */}
      <div>
        <SectionHeader>Blueprint</SectionHeader>
        <Card>
          <Row label="Require Blueprint" hint="Players must learn this recipe first">
            <Toggle value={!!recipe.requiresBlueprint} onChange={(v) => update({ requiresBlueprint: v })} />
          </Row>
          {recipe.requiresBlueprint && (
            <>
              <Row label="Blueprint Item" hint="Item that teaches this recipe">
                <div className="flex items-center gap-1.5">
                  <input
                    className="ox-input w-[190px]"
                    placeholder="e.g., blueprint_lockpick"
                    value={recipe.blueprintItem || ''}
                    onChange={(e) => update({ blueprintItem: e.target.value })}
                  />
                  <BrowseButton onClick={() => browseTo('blueprint')} />
                </div>
              </Row>
              <Row label="Consume Blueprint" hint="Remove the item once learned">
                <Toggle value={recipe.consumeBlueprint !== false} onChange={(v) => update({ consumeBlueprint: v })} />
              </Row>
            </>
          )}
        </Card>
      </div>

      <ItemBrowser open={!!browser} onSelect={onSelectItem} onClose={() => setBrowser(null)} />
    </div>
  );
}
