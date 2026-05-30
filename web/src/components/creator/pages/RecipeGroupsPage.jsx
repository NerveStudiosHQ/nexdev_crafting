import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiPlus, FiSearch, FiFolder, FiEdit2, FiTrash2, FiX } from 'react-icons/fi';
import { useApp, useT } from '../../../state/AppContext.jsx';
import { Button } from '../../ui/Primitives.jsx';
import { ConfirmDelete } from '../../ui/Alert.jsx';
import { sendToLua } from '../../../lib/nui';
import { staggerContainer, fadeUp, rowExit, spring } from '../../../lib/motion.js';
import RecipeGroupModal from '../modals/RecipeGroupModal.jsx';

export default function RecipeGroupsPage({ onClose }) {
  const { state, update } = useApp();
  const t = useT();
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [search, setSearch] = useState('');

  const filtered = state.recipeGroups.filter(
    (g) => !search || (g.name || '').toLowerCase().includes(search.toLowerCase())
  );

  const persist = (groups) => {
    update({ recipeGroups: groups });
    sendToLua('saveRecipeGroups', { groups });
  };

  const handleDelete = (id) => {
    persist(state.recipeGroups.filter((g) => g.id !== id));
    setConfirmDel(null);
  };

  return (
    <>
      <div className="px-7 py-5 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-ox bg-white/[0.06] border border-white/10 flex items-center justify-center">
            <FiFolder className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-[20px] font-bold text-white leading-tight">{t('recipeGroups', 'Recipe Groups')}</h2>
            <span className="text-[13px] text-zinc-400">{state.recipeGroups.length} {t('groups', 'groups')}</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="primary" icon={FiPlus} onClick={() => setEditing('new')}>{t('createGroup', 'Create Group')}</Button>
          <motion.button
            whileHover={{ rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            transition={spring}
            onClick={onClose}
            className="w-9 h-9 rounded-ox border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/20 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
          >
            <FiX className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-7 py-6 scrollbar-hide animate-fade-in">
        <div className="relative mb-5">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchGroups', 'Search groups...')}
            className="ox-input pl-11"
          />
        </div>

        {filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="text-center py-20"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-full border border-white/10 bg-white/[0.03] flex items-center justify-center ox-float">
              <FiFolder className="w-7 h-7 text-zinc-600" />
            </div>
            <div className="text-[14px] text-zinc-400 font-medium">{t('noGroupsYet', 'No recipe groups created yet')}</div>
          </motion.div>
        ) : (
          <motion.div variants={staggerContainer(0.05)} initial="hidden" animate="show" className="space-y-2">
            <AnimatePresence>
              {filtered.map((group) => (
                <motion.div
                  key={group.id}
                  layout
                  variants={fadeUp}
                  exit={rowExit}
                  whileHover={{ y: -2 }}
                  className="ox-card ox-card-hover px-4 py-3.5 flex items-center justify-between hover:border-white/20"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-ox bg-white/[0.08] border border-white/10 flex items-center justify-center shrink-0">
                      <FiFolder className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-white truncate">{group.name}</div>
                      <div className="text-[13px] text-zinc-400 mt-1 tabular-nums">
                        {(group.recipes || []).length} {t('recipes', 'recipes')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button icon={FiEdit2} onClick={() => setEditing(group)}>{t('edit', 'Edit')}</Button>
                    <Button variant="dangerGhost" icon={FiTrash2} onClick={() => setConfirmDel(group)}>
                      {t('delete', 'Delete')}
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <RecipeGroupModal
        open={!!editing}
        group={editing && editing !== 'new' ? editing : null}
        onClose={() => setEditing(null)}
        onSave={(saved) => {
          const exists = state.recipeGroups.some((g) => g.id === saved.id);
          const next = exists
            ? state.recipeGroups.map((g) => (g.id === saved.id ? saved : g))
            : [...state.recipeGroups, saved];
          persist(next);
          setEditing(null);
        }}
      />

      <ConfirmDelete
        open={!!confirmDel}
        message={t('confirmDeleteGroup', 'Are you sure you want to delete this recipe group?')}
        onConfirm={() => confirmDel && handleDelete(confirmDel.id)}
        onCancel={() => setConfirmDel(null)}
      />
    </>
  );
}
