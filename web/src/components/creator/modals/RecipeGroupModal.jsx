import { useEffect, useState } from 'react';
import { FiFolder, FiPlus, FiBookOpen, FiTrash2, FiEdit2 } from 'react-icons/fi';
import { Modal, ModalHeader, ModalFooter, Button, Card, Row, SectionHeader } from '../../ui/Primitives.jsx';
import { useT } from '../../../state/AppContext.jsx';
import RecipeFormFields, { emptyRecipe } from './RecipeFormFields.jsx';

export default function RecipeGroupModal({ open, group, onClose, onSave }) {
  const t = useT();
  const [name, setName] = useState(group?.name || '');
  const [recipes, setRecipes] = useState(group?.recipes ? [...group.recipes] : []);
  const [editingRecipe, setEditingRecipe] = useState(null);

  // Refresh internal state every time the modal opens
  useEffect(() => {
    if (open) {
      setName(group?.name || '');
      setRecipes(group?.recipes ? [...group.recipes] : []);
      setEditingRecipe(null);
    }
  }, [open, group]);

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      id: group?.id || 'group_' + Date.now(),
      name: name.trim(),
      recipes,
    });
  };

  const addRecipe = () => setEditingRecipe({ recipe: emptyRecipe(), index: null });
  const editRecipe = (i) => setEditingRecipe({ recipe: { ...recipes[i] }, index: i });
  const removeRecipe = (i) => {
    const next = [...recipes];
    next.splice(i, 1);
    setRecipes(next);
  };
  const saveRecipe = () => {
    if (!editingRecipe) return;
    const { recipe, index } = editingRecipe;
    if (!recipe.name) return;
    const next = [...recipes];
    if (index == null) next.push(recipe);
    else next[index] = recipe;
    setRecipes(next);
    setEditingRecipe(null);
  };

  return (
    <>
      <Modal open={open} onClose={onClose} width={580}>
        <ModalHeader
          icon={FiFolder}
          title={group ? t('editRecipeGroup', 'Edit Recipe Group') : t('createRecipeGroup', 'Create Recipe Group')}
          subtitle="Organize recipes into reusable templates"
        />

        <div className="px-5 py-5 space-y-5 flex-1 overflow-y-auto scrollbar-hide max-h-[calc(60vh/var(--ui-scale))]">
          <div>
            <SectionHeader>General</SectionHeader>
            <Card>
              <Row label={t('groupName', 'Group Name')} hint="Template name for this group">
                <input
                  className="ox-input w-[260px]"
                  placeholder="e.g., Weapons, Tools, Electronics"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Row>
            </Card>
          </div>

          <div>
            <SectionHeader
              right={
                <Button variant="primary" icon={FiPlus} className="h-8 px-3 text-[12px]" onClick={addRecipe}>
                  {t('addRecipe', 'Add Recipe')}
                </Button>
              }
            >
              {t('recipesInGroup', 'Recipes in Group')} ({recipes.length})
            </SectionHeader>
            <Card>
              {recipes.length === 0 && (
                <div className="text-center py-8">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full border border-[#373a40] bg-[#1a1b1e] flex items-center justify-center">
                    <FiBookOpen className="w-5 h-5 text-zinc-600" />
                  </div>
                  <div className="text-[13px] text-zinc-400 font-medium">{t('noRecipesInGroup', 'No recipes in this group')}</div>
                </div>
              )}
              {recipes.map((r, i) => (
                <div key={i} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-ox bg-[#2c2e33] border border-[#373a40] flex items-center justify-center shrink-0">
                      <FiBookOpen className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold text-white truncate">{r.label || r.name}</div>
                      <div className="text-[12px] text-zinc-400 tabular-nums font-semibold mt-0.5">{(r.ingredients || []).length} {t('ingredients', 'ingredients')}</div>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button icon={FiEdit2} onClick={() => editRecipe(i)}>{t('edit', 'Edit')}</Button>
                    <Button variant="dangerGhost" icon={FiTrash2} onClick={() => removeRecipe(i)}>{t('remove', 'Remove')}</Button>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </div>

        <ModalFooter>
          <Button onClick={onClose}>{t('cancel', 'Cancel')}</Button>
          <Button variant="primary" onClick={handleSave}>{t('saveGroup', 'Save Group')}</Button>
        </ModalFooter>
      </Modal>

      <Modal open={!!editingRecipe} onClose={() => setEditingRecipe(null)} width={540} zIndex={60}>
        <ModalHeader
          icon={FiBookOpen}
          title={editingRecipe?.index != null ? t('editRecipe', 'Edit Recipe') : t('addRecipe', 'Add Recipe')}
          subtitle="Configure recipe details"
        />
        <div className="px-5 py-5 max-h-[calc(60vh/var(--ui-scale))] overflow-y-auto scrollbar-hide">
          <RecipeFormFields
            recipe={editingRecipe?.recipe || emptyRecipe()}
            onChange={(r) => setEditingRecipe((prev) => prev && { ...prev, recipe: r })}
          />
        </div>
        <ModalFooter>
          <Button onClick={() => setEditingRecipe(null)}>{t('cancel', 'Cancel')}</Button>
          <Button variant="primary" onClick={saveRecipe}>{t('saveRecipe', 'Save Recipe')}</Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
