import { useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiTool, FiX, FiMapPin } from 'react-icons/fi';
import { useApp, useT } from '../../../state/AppContext.jsx';
import { Button } from '../../ui/Primitives.jsx';
import { ConfirmDelete } from '../../ui/Alert.jsx';
import { sendToLua } from '../../../lib/nui';
import BenchModal from '../modals/BenchModal.jsx';

export default function BenchesPage({ onClose }) {
  const { state, update } = useApp();
  const t = useT();
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const handleDelete = (id) => {
    sendToLua('deleteBench', { id });
    update({ benches: state.benches.filter((b) => b.id !== id) });
    setConfirmDel(null);
  };

  return (
    <>
      <div className="px-7 py-5 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-ox bg-white/[0.06] border border-white/10 flex items-center justify-center">
            <FiTool className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-[20px] font-bold text-white leading-tight">{t('benches', 'Benches')}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[13px] text-zinc-400">{state.benches.length} {t('total', 'total')}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="primary" icon={FiPlus} onClick={() => setEditing('new')}>{t('create', 'Create Bench')}</Button>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-ox border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/20 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-7 py-6 scrollbar-hide animate-fade-in">
        <div className="space-y-2">
          {state.benches.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full border border-white/10 bg-white/[0.03] flex items-center justify-center">
                <FiTool className="w-7 h-7 text-zinc-600" />
              </div>
              <div className="text-[14px] text-zinc-400 font-medium">{t('noBenchesYet', 'No benches created yet')}</div>
            </div>
          ) : (
            state.benches.map((bench) => {
              const typeInfo = state.benchTypes[bench.type] || { label: bench.type };
              const recipeCount = (bench.recipes || []).length;
              const accessLabel = state.accessTypes[bench.accessType]?.label || bench.accessType;
              return (
                <div
                  key={bench.id}
                  className="ox-card px-4 py-3.5 flex items-center justify-between hover:border-white/20 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-ox bg-white/[0.08] border border-white/10 flex items-center justify-center shrink-0">
                      <FiTool className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-white truncate">{bench.name}</div>
                      <div className="text-[13px] text-zinc-400 flex items-center gap-2 mt-1">
                        <span>{typeInfo.label}</span>
                        <span className="w-1 h-1 rounded-full bg-zinc-600" />
                        <span className="tabular-nums">{recipeCount} recipes</span>
                        <span className="w-1 h-1 rounded-full bg-zinc-600" />
                        <span>{accessLabel}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button icon={FiMapPin} onClick={() => sendToLua('teleportToBench', { id: bench.id })}>TP</Button>
                    <Button icon={FiEdit2} onClick={() => setEditing(bench)}>{t('edit', 'Edit')}</Button>
                    <Button variant="dangerGhost" icon={FiTrash2} onClick={() => setConfirmDel(bench)}>
                      {t('delete', 'Delete')}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <BenchModal
        open={!!editing}
        bench={editing && editing !== 'new' ? editing : null}
        onClose={() => setEditing(null)}
      />

      <ConfirmDelete
        open={!!confirmDel}
        message={t('confirmDeleteBench', 'Are you sure you want to delete this bench?')}
        onConfirm={() => confirmDel && handleDelete(confirmDel.id)}
        onCancel={() => setConfirmDel(null)}
      />
    </>
  );
}
