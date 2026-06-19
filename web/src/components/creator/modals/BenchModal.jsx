import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiCrosshair, FiMove, FiPlus, FiSearch, FiX, FiCheck, FiBox, FiTool,
  FiInfo, FiLock, FiPackage, FiSettings,
} from 'react-icons/fi';
import {
  Modal, ModalFooter, Button, Input, Dropdown, Tag, Toggle,
} from '../../ui/Primitives.jsx';
import { NoticeAlert } from '../../ui/Alert.jsx';
import { useApp, useT } from '../../../state/AppContext.jsx';
import { sendToLua } from '../../../lib/nui';
import { spring } from '../../../lib/motion.js';
import PropPickerModal from './PropPickerModal.jsx';

const TABS = [
  { id: 'basic',    label: 'Basic',    icon: FiInfo },
  { id: 'access',   label: 'Access',   icon: FiLock },
  { id: 'recipes',  label: 'Recipes',  icon: FiPackage },
  { id: 'settings', label: 'Settings', icon: FiSettings },
];

function emptyBench(coords) {
  return {
    id: null,
    name: '',
    type: 'crafting',
    coords: { x: coords?.x || 0, y: coords?.y || 0, z: coords?.z || 0 },
    heading: 0,
    propModel: 'workbench',
    interactionType: 'default',
    accessType: 'public',
    accessData: { groups: [], jobs: [], gangs: [], roles: [] },
    ownerLicense: '',
    ownerName: '',
    recipes: [],
    recipeGroupIds: [],
    settings: {},
    blipEnabled: true,
  };
}

export default function BenchModal({ open, bench, onClose }) {
  const { state, update } = useApp();
  const t = useT();
  const [tab, setTab] = useState('basic');
  const [data, setData] = useState(() => bench ? { ...emptyBench(state.coords), ...bench } : emptyBench(state.coords));
  const [propPickerOpen, setPropPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [alertMsg, setAlertMsg] = useState(null);
  const [groupInput, setGroupInput] = useState('');
  const [discordInput, setDiscordInput] = useState('');
  const [playerLookupId, setPlayerLookupId] = useState('');

  // Refresh internal state every time the modal is opened (since the modal is
  // always mounted now so the exit animation can play).
  useEffect(() => {
    if (open) {
      setData(bench ? { ...emptyBench(state.coords), ...bench } : emptyBench(state.coords));
      setTab('basic');
      setSearch('');
      setGroupInput('');
      setDiscordInput('');
      setPlayerLookupId('');
      setAlertMsg(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bench]);

  useEffect(() => {
    if (state.propPlacerResult && state.propPlacerResult.success && state.propPlacerResult.coords) {
      setData((d) => ({
        ...d,
        coords: { x: state.propPlacerResult.coords.x, y: state.propPlacerResult.coords.y, z: state.propPlacerResult.coords.z },
        heading: state.propPlacerResult.coords.heading || d.heading,
      }));
      update({ propPlacerResult: null });
    }
  }, [state.propPlacerResult, update]);

  useEffect(() => {
    if (state.receivedPlayerInfo) {
      if (state.receivedPlayerInfo.name && state.receivedPlayerInfo.license) {
        setData((d) => ({ ...d, ownerLicense: state.receivedPlayerInfo.license, ownerName: state.receivedPlayerInfo.name }));
      } else {
        setAlertMsg('Player not found or offline');
      }
      update({ receivedPlayerInfo: null });
    }
  }, [state.receivedPlayerInfo, update]);

  const update_ = (patch) => setData((d) => ({ ...d, ...patch }));
  const updateCoord = (k, v) => setData((d) => ({ ...d, coords: { ...d.coords, [k]: parseFloat(v) || 0 } }));
  const updateAccess = (k, v) => setData((d) => ({ ...d, accessData: { ...(d.accessData || {}), [k]: v } }));

  const save = () => {
    if (!data.name.trim()) { setAlertMsg('Please enter a bench name'); return; }
    if (data.accessType === 'private' && !data.ownerLicense) {
      setAlertMsg('Please enter an owner license for private bench');
      return;
    }

    const allFromGroups = [];
    (data.recipeGroupIds || []).forEach((gid) => {
      const g = state.recipeGroups.find((x) => x.id === gid);
      if (g && g.recipes) allFromGroups.push(...g.recipes);
    });

    const payload = { ...data, recipes: allFromGroups };
    sendToLua('saveBench', payload);

    const others = state.benches.filter((b) => b.id !== payload.id);
    update({ benches: [...others, payload] });

    onClose();
  };

  const propModelLabel = state.propModels[data.propModel]?.label || data.propModel;

  return (
    <>
      <Modal open={open} onClose={onClose} width={620} closeOnBackdrop={false}>
        <div className="px-5 pt-5 pb-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-ox bg-white border border-white flex items-center justify-center">
            <FiTool className="w-5 h-5 text-accent-fg" />
          </div>
          <div>
            <h3 className="text-[18px] font-bold text-white">{bench ? t('editBench', 'Edit Bench') : t('createBench', 'Create Bench')}</h3>
            <p className="text-[13px] text-zinc-400 mt-0.5">Configure bench settings and recipes</p>
          </div>
        </div>

        <div className="px-5 pb-4 flex gap-1.5">
          {TABS.map((tb) => {
            const Icon = tb.icon;
            const active = tab === tb.id;
            return (
              <button
                key={tb.id}
                onClick={() => setTab(tb.id)}
                className={`relative flex-1 flex items-center justify-center gap-2 px-3 py-2 text-[13px] font-semibold rounded-ox-sm transition-colors ${
                  active ? 'text-accent-fg' : 'bg-white/[0.04] text-zinc-400 hover:text-white border border-white/10'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="benchModalTab"
                    transition={spring}
                    className="absolute inset-0 rounded-ox-sm bg-white"
                  />
                )}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10">{t(tb.id, tb.label)}</span>
              </button>
            );
          })}
        </div>

        <div className="ox-divider" />

        <div className="px-5 py-5 max-h-[55vh] overflow-y-auto scrollbar-hide">
          <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
          {tab === 'basic' && (
            <div className="space-y-5">
              <Input label="Bench Name" placeholder="e.g., Main Workbench" value={data.name} onChange={(e) => update_({ name: e.target.value })} />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="ox-label">Type</label>
                  <Dropdown
                    value={data.type}
                    onChange={(v) => update_({ type: v })}
                    options={Object.entries(state.benchTypes).map(([k, v]) => ({ value: k, label: v.label }))}
                  />
                </div>
                <div>
                  <label className="ox-label">Prop Model</label>
                  <button
                    type="button"
                    onClick={() => setPropPickerOpen(true)}
                    className="ox-input flex justify-between items-center cursor-pointer"
                  >
                    <span className="flex items-center gap-2 text-white">
                      <FiBox className="w-4 h-4" />
                      {propModelLabel}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="ox-label">Coordinates</label>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step={0.01} placeholder="X" className="ox-input tabular-nums font-mono" value={data.coords.x.toFixed(2)} onChange={(e) => updateCoord('x', e.target.value)} />
                  <input type="number" step={0.01} placeholder="Y" className="ox-input tabular-nums font-mono" value={data.coords.y.toFixed(2)} onChange={(e) => updateCoord('y', e.target.value)} />
                  <input type="number" step={0.01} placeholder="Z" className="ox-input tabular-nums font-mono" value={data.coords.z.toFixed(2)} onChange={(e) => updateCoord('z', e.target.value)} />
                </div>
                <div className="flex gap-2 mt-3">
                  <Button
                    icon={FiCrosshair}
                    onClick={async () => {
                      const result = await sendToLua('getCurrentCoords', {});
                      if (result && typeof result === 'object' && result.x != null) {
                        update_({
                          coords: { x: result.x, y: result.y, z: result.z },
                          heading: result.heading != null ? result.heading : data.heading,
                        });
                      } else {
                        update_({ coords: { ...state.coords } });
                      }
                    }}
                  >
                    Use Current Location
                  </Button>
                  <Button
                    icon={FiMove}
                    onClick={() => {
                      update({ placerActive: true });
                      sendToLua('startPropPlacer', { model: data.propModel, coords: data.coords, heading: data.heading, isNew: !data.id, benchId: data.id });
                    }}
                  >
                    Place Visually
                  </Button>
                </div>
              </div>

              <div>
                <label className="ox-label">Heading: <span className="font-mono tabular-nums text-white">{Math.round(data.heading || 0)}°</span></label>
                <input type="range" min={0} max={360} value={data.heading || 0} onChange={(e) => update_({ heading: parseFloat(e.target.value) })} className="w-full" />
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" className="ox-check" checked={data.blipEnabled !== false} onChange={(e) => update_({ blipEnabled: e.target.checked })} />
                <span className="text-[14px] text-white font-semibold">Show on Map</span>
              </label>
            </div>
          )}

          {tab === 'access' && (
            <div className="space-y-5">
              <div>
                <label className="ox-label">Access Type</label>
                <Dropdown
                  value={data.accessType}
                  onChange={(v) => update_({ accessType: v })}
                  options={Object.entries(state.accessTypes).map(([k, v]) => ({ value: k, label: v.label }))}
                />
              </div>

              {data.accessType === 'group' && (
                <div>
                  <label className="ox-label">Allowed Groups</label>
                  <div className="ox-card p-3">
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {(data.accessData?.groups || []).map((g, i) => (
                        <Tag key={i} onRemove={() => {
                          const next = [...(data.accessData?.groups || [])];
                          next.splice(i, 1);
                          updateAccess('groups', next);
                        }}>{g}</Tag>
                      ))}
                    </div>
                    <input
                      placeholder="Type group + Enter..."
                      value={groupInput}
                      onChange={(e) => setGroupInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && groupInput.trim()) {
                          updateAccess('groups', [...(data.accessData?.groups || []), groupInput.trim()]);
                          setGroupInput('');
                        }
                      }}
                      className="w-full bg-transparent text-[13px] text-white placeholder-zinc-500 focus:outline-none font-medium"
                    />
                  </div>
                </div>
              )}

              {data.accessType === 'job' && (
                <JobGangEditor label="Allowed Jobs" items={data.accessData?.jobs || []} onChange={(v) => updateAccess('jobs', v)} />
              )}
              {data.accessType === 'gang' && (
                <JobGangEditor label="Allowed Gangs" items={data.accessData?.gangs || []} onChange={(v) => updateAccess('gangs', v)} />
              )}

              {data.accessType === 'discord' && (
                <div>
                  <label className="ox-label">Discord Role IDs</label>
                  <div className="ox-card p-3">
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {(data.accessData?.roles || []).map((r, i) => (
                        <Tag key={i} onRemove={() => {
                          const next = [...(data.accessData?.roles || [])];
                          next.splice(i, 1);
                          updateAccess('roles', next);
                        }}>{r}</Tag>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        placeholder="Add role ID..."
                        value={discordInput}
                        onChange={(e) => setDiscordInput(e.target.value)}
                        className="flex-1 bg-transparent text-[13px] text-white placeholder-zinc-500 focus:outline-none font-mono font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (discordInput.trim()) {
                            updateAccess('roles', [...(data.accessData?.roles || []), discordInput.trim()]);
                            setDiscordInput('');
                          }
                        }}
                        className="ox-btn"
                      >
                        <FiPlus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {data.accessType === 'private' && (
                <div className="space-y-4">
                  <div>
                    <label className="ox-label">Player Server ID</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Enter player ID..."
                        value={playerLookupId}
                        onChange={(e) => setPlayerLookupId(e.target.value)}
                        className="ox-input tabular-nums font-mono"
                      />
                      <Button icon={FiSearch} onClick={() => {
                        if (playerLookupId) sendToLua('getPlayerInfo', { playerId: parseInt(playerLookupId) });
                      }}>Lookup</Button>
                    </div>
                  </div>
                  {data.ownerLicense && (
                    <div className="grid grid-cols-2 gap-3">
                      <Input label="Player Name" readOnly value={data.ownerName || ''} />
                      <Input label="License" readOnly value={data.ownerLicense || ''} className="font-mono text-[11px]" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'recipes' && (
            <div>
              <div className="relative mb-4">
                <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search recipe groups..."
                  className="ox-input pl-11" />
              </div>
              <div className="flex items-center justify-between mb-3">
                <label className="ox-label !mb-0">Recipe Groups</label>
                <span className="text-[13px] text-white tabular-nums font-bold">{(data.recipeGroupIds || []).length} selected</span>
              </div>
              <div className="space-y-2 max-h-[260px] overflow-y-auto scrollbar-hide">
                {state.recipeGroups
                  .filter((g) => !search || (g.name || '').toLowerCase().includes(search.toLowerCase()))
                  .map((g) => {
                    const isSelected = (data.recipeGroupIds || []).includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          const cur = data.recipeGroupIds || [];
                          update_({ recipeGroupIds: isSelected ? cur.filter((x) => x !== g.id) : [...cur, g.id] });
                        }}
                        className={`w-full ox-card p-3 flex items-center gap-3 text-left transition-colors ${
                          isSelected ? 'border-white/25 bg-white/[0.04]' : 'hover:border-white/15'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-[5px] border-2 flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-white border-white' : 'bg-transparent border-white/30'
                        }`}>
                          {isSelected && <FiCheck className="w-3 h-3 text-accent-fg" strokeWidth={3} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[14px] font-bold text-white truncate">{g.name}</div>
                          <div className="text-[12px] text-zinc-400 tabular-nums font-semibold mt-0.5">{(g.recipes || []).length} recipes</div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-3">
              <div className="ox-card p-4">
                <div className="mb-3">
                  <div className="text-[14px] font-bold text-white">Interaction</div>
                  <div className="text-[12px] text-zinc-400 mt-1 font-medium">
                    How players open this bench. "No Prop" benches attach this straight to the spot.
                  </div>
                </div>
                <Dropdown
                  value={data.interactionType || 'default'}
                  onChange={(v) => update_({ interactionType: v })}
                  options={[
                    { value: 'default', label: 'Global Default' },
                    { value: 'target', label: 'Target (ox_target)' },
                    { value: 'textui', label: 'TextUI Zone (press key)' },
                  ]}
                />
              </div>
              <div className="ox-card p-4 flex items-center justify-between">
                <div>
                  <div className="text-[14px] font-bold text-white">Skill Check Override</div>
                  <div className="text-[12px] text-zinc-400 mt-1 font-medium">Override global skill check setting</div>
                </div>
                <Toggle value={!!data.settings?.skillCheckOverride} onChange={(v) => update_({ settings: { ...(data.settings || {}), skillCheckOverride: v } })} />
              </div>
              <div className="ox-card p-4 flex items-center justify-between">
                <div>
                  <div className="text-[14px] font-bold text-white">XP Override</div>
                  <div className="text-[12px] text-zinc-400 mt-1 font-medium">Override global XP setting</div>
                </div>
                <Toggle value={!!data.settings?.xpOverride} onChange={(v) => update_({ settings: { ...(data.settings || {}), xpOverride: v } })} />
              </div>
            </div>
          )}
          </motion.div>
          </AnimatePresence>
        </div>

        <ModalFooter>
          <Button onClick={onClose}>{t('cancel', 'Cancel')}</Button>
          <Button variant="primary" onClick={save}>{t('save', 'Save Bench')}</Button>
        </ModalFooter>
      </Modal>

      <PropPickerModal
        open={propPickerOpen}
        value={data.propModel}
        onSelect={(v) => { update_({ propModel: v }); setPropPickerOpen(false); }}
        onClose={() => setPropPickerOpen(false)}
      />

      <NoticeAlert open={!!alertMsg} message={alertMsg} onClose={() => setAlertMsg(null)} />
    </>
  );
}

function JobGangEditor({ label, items, onChange }) {
  const update = (i, patch) => {
    const next = [...items];
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const remove = (i) => {
    const next = [...items];
    next.splice(i, 1);
    onChange(next);
  };
  return (
    <div>
      <label className="ox-label">{label}</label>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="ox-card p-2.5 flex items-center gap-2">
            <input
              placeholder="Name"
              value={it.name || ''}
              onChange={(e) => update(i, { name: e.target.value })}
              className="ox-input"
            />
            <input
              type="number" min={0}
              placeholder="Grade"
              value={it.minGrade || 0}
              onChange={(e) => update(i, { minGrade: parseInt(e.target.value) || 0 })}
              className="ox-input w-24 text-center tabular-nums font-mono"
            />
            <button type="button" onClick={() => remove(i)}
              className="w-9 h-9 rounded-ox-sm bg-red-500/15 border border-red-500/30 text-red-400 hover:text-red-300 hover:bg-red-500/25 flex items-center justify-center shrink-0">
              <FiX className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...items, { name: '', minGrade: 0 }])}
        className="ox-btn mt-2.5"
      >
        <FiPlus className="w-3.5 h-3.5" /> Add Entry
      </button>
    </div>
  );
}
