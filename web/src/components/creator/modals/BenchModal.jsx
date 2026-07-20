import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiCrosshair, FiMove, FiPlus, FiSearch, FiX, FiCheck, FiBox, FiTool,
  FiInfo, FiLock, FiPackage, FiSettings,
} from 'react-icons/fi';
import {
  Modal, ModalFooter, Button, Dropdown, Tag, Toggle, Card, Row, SectionHeader,
} from '../../ui/Primitives.jsx';
import { NoticeAlert } from '../../ui/Alert.jsx';
import { useApp, useT } from '../../../state/AppContext.jsx';
import { sendToLua } from '../../../lib/nui';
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
        {/* Header strip */}
        <div className="px-5 py-4 flex items-center gap-3 border-b border-[#2c2e33] bg-[#141517] rounded-t-[12px] shrink-0">
          <div className="w-12 h-12 rounded-ox bg-white border border-white flex items-center justify-center">
            <FiTool className="w-5 h-5 text-accent-fg" />
          </div>
          <div>
            <h3 className="text-[19px] font-bold text-white">{bench ? t('editBench', 'Edit Bench') : t('createBench', 'Create Bench')}</h3>
            <p className="text-[14px] text-zinc-400 mt-0.5">Configure bench settings and recipes</p>
          </div>
        </div>

        <div className="px-5 pt-4 pb-4">
          {/* Segmented tabs — the white indicator slides via a deterministic
              CSS transform so it stays still under the resolution zoom. */}
          <div className="relative flex h-12 rounded-ox bg-[#1a1b1e] border border-[#2c2e33] p-1">
            <span
              className="absolute top-1 bottom-1 left-1 rounded-[6px] bg-white transition-transform duration-200 ease-out"
              style={{
                width: `calc((100% - 8px) / ${TABS.length})`,
                transform: `translateX(${Math.max(0, TABS.findIndex((x) => x.id === tab)) * 100}%)`,
              }}
            />
            {TABS.map((tb) => {
              const Icon = tb.icon;
              const active = tab === tb.id;
              return (
                <button
                  key={tb.id}
                  onClick={() => setTab(tb.id)}
                  className={`relative z-10 flex-1 flex items-center justify-center gap-2 px-3 text-[14px] font-semibold rounded-[6px] transition-colors ${
                    active ? 'text-accent-fg' : 'text-[#909296] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t(tb.id, tb.label)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="ox-divider" />

        <div className="px-5 py-5 max-h-[calc(55vh/var(--ui-scale))] overflow-y-auto scrollbar-hide">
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
              <div>
                <SectionHeader>General</SectionHeader>
                <Card>
                  <Row label="Bench Name" hint="Shown above the bench">
                    <input
                      className="ox-input w-[240px]"
                      placeholder="e.g., Main Workbench"
                      value={data.name}
                      onChange={(e) => update_({ name: e.target.value })}
                    />
                  </Row>
                  <Row label="Type" hint="Bench category">
                    <div className="w-[220px]">
                      <Dropdown
                        value={data.type}
                        onChange={(v) => update_({ type: v })}
                        options={Object.entries(state.benchTypes).map(([k, v]) => ({ value: k, label: v.label }))}
                      />
                    </div>
                  </Row>
                  <Row label="Prop Model" hint="World object for this bench">
                    <button
                      type="button"
                      onClick={() => setPropPickerOpen(true)}
                      className="ox-input w-[220px] flex justify-between items-center cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-2 text-white truncate">
                        <FiBox className="w-4 h-4 shrink-0" />
                        <span className="truncate">{propModelLabel}</span>
                      </span>
                    </button>
                  </Row>
                </Card>
              </div>

              <div>
                <SectionHeader>Placement</SectionHeader>
                <Card>
                  <div className="py-3">
                    <div className="text-[15px] font-medium text-[#c1c2c5] mb-2">Coordinates</div>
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
                  <Row label="Heading" hint="Prop rotation">
                    <div className="flex items-center gap-3 w-[240px]">
                      <input type="range" min={0} max={360} value={data.heading || 0} onChange={(e) => update_({ heading: parseFloat(e.target.value) })} className="flex-1" />
                      <span className="w-[44px] text-right text-[14px] font-mono font-semibold text-white tabular-nums">{Math.round(data.heading || 0)}°</span>
                    </div>
                  </Row>
                </Card>
              </div>

              <div>
                <SectionHeader>Map</SectionHeader>
                <Card>
                  <Row label="Show on Map" hint="Display a blip for this bench">
                    <Toggle value={data.blipEnabled !== false} onChange={(v) => update_({ blipEnabled: v })} />
                  </Row>
                </Card>
              </div>
            </div>
          )}

          {tab === 'access' && (
            <div className="space-y-5">
              <div>
                <SectionHeader>Access</SectionHeader>
                <Card>
                  <Row label="Access Type" hint="Who can use this bench">
                    <div className="w-[220px]">
                      <Dropdown
                        value={data.accessType}
                        onChange={(v) => update_({ accessType: v })}
                        options={Object.entries(state.accessTypes).map(([k, v]) => ({ value: k, label: v.label }))}
                      />
                    </div>
                  </Row>
                </Card>
              </div>

              {data.accessType === 'group' && (
                <div>
                  <SectionHeader>Allowed Groups ({(data.accessData?.groups || []).length})</SectionHeader>
                  <Card>
                    {(data.accessData?.groups || []).length > 0 && (
                      <div className="py-3 flex flex-wrap gap-1.5">
                        {(data.accessData?.groups || []).map((g, i) => (
                          <Tag key={i} onRemove={() => {
                            const next = [...(data.accessData?.groups || [])];
                            next.splice(i, 1);
                            updateAccess('groups', next);
                          }}>{g}</Tag>
                        ))}
                      </div>
                    )}
                    <div className="py-3">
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
                        className="ox-input"
                      />
                    </div>
                  </Card>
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
                  <SectionHeader>Discord Role IDs ({(data.accessData?.roles || []).length})</SectionHeader>
                  <Card>
                    {(data.accessData?.roles || []).length > 0 && (
                      <div className="py-3 flex flex-wrap gap-1.5">
                        {(data.accessData?.roles || []).map((r, i) => (
                          <Tag key={i} onRemove={() => {
                            const next = [...(data.accessData?.roles || [])];
                            next.splice(i, 1);
                            updateAccess('roles', next);
                          }}>{r}</Tag>
                        ))}
                      </div>
                    )}
                    <div className="py-3 flex gap-2">
                      <input
                        placeholder="Add role ID..."
                        value={discordInput}
                        onChange={(e) => setDiscordInput(e.target.value)}
                        className="ox-input flex-1 font-mono"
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
                  </Card>
                </div>
              )}

              {data.accessType === 'private' && (
                <div>
                  <SectionHeader>Owner</SectionHeader>
                  <Card>
                    <Row label="Player Server ID" hint="Look up the owner while online">
                      <input
                        type="number"
                        placeholder="ID..."
                        value={playerLookupId}
                        onChange={(e) => setPlayerLookupId(e.target.value)}
                        className="ox-input w-[110px] text-center tabular-nums font-mono"
                      />
                      <Button icon={FiSearch} onClick={() => {
                        if (playerLookupId) sendToLua('getPlayerInfo', { playerId: parseInt(playerLookupId) });
                      }}>Lookup</Button>
                    </Row>
                    {data.ownerLicense && (
                      <>
                        <Row label="Player Name">
                          <input readOnly value={data.ownerName || ''} className="ox-input w-[220px]" />
                        </Row>
                        <Row label="License">
                          <input readOnly value={data.ownerLicense || ''} className="ox-input w-[220px] font-mono text-[12px]" />
                        </Row>
                      </>
                    )}
                  </Card>
                </div>
              )}
            </div>
          )}

          {tab === 'recipes' && (
            <div className="space-y-4">
              <div className="relative">
                <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search recipe groups..."
                  className="ox-input pl-11" />
              </div>
              <div>
                <SectionHeader
                  right={<span className="text-[13px] text-white tabular-nums font-bold">{(data.recipeGroupIds || []).length} selected</span>}
                >
                  Recipe Groups
                </SectionHeader>
                <Card className="max-h-[260px] overflow-y-auto scrollbar-hide">
                  {state.recipeGroups
                    .filter((g) => !search || (g.name || '').toLowerCase().includes(search.toLowerCase()))
                    .length === 0 && (
                    <div className="py-4 text-center text-[13px] text-[#909296]">No recipe groups found</div>
                  )}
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
                          className="w-full py-3 flex items-center gap-3 text-left group"
                        >
                          <div className={`w-5 h-5 rounded-[5px] border-2 flex items-center justify-center shrink-0 transition-colors ${
                            isSelected ? 'bg-white border-white' : 'bg-[#1a1b1e] border-[#5c5f66] group-hover:border-[#909296]'
                          }`}>
                            {isSelected && <FiCheck className="w-3 h-3 text-accent-fg" strokeWidth={3} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-[15px] font-bold truncate transition-colors ${isSelected ? 'text-white' : 'text-[#c1c2c5] group-hover:text-white'}`}>{g.name}</div>
                            <div className="text-[13px] text-zinc-400 tabular-nums font-semibold mt-0.5">{(g.recipes || []).length} recipes</div>
                          </div>
                        </button>
                      );
                    })}
                </Card>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div>
              <SectionHeader>Overrides</SectionHeader>
              <Card>
                <Row label="Interaction" hint={'How players open this bench. "No Prop" benches attach this straight to the spot.'}>
                  <div className="w-[220px]">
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
                </Row>
                <Row label="Skill Check Override" hint="Override global skill check setting">
                  <Toggle value={!!data.settings?.skillCheckOverride} onChange={(v) => update_({ settings: { ...(data.settings || {}), skillCheckOverride: v } })} />
                </Row>
                <Row label="XP Override" hint="Override global XP setting">
                  <Toggle value={!!data.settings?.xpOverride} onChange={(v) => update_({ settings: { ...(data.settings || {}), xpOverride: v } })} />
                </Row>
              </Card>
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
      <SectionHeader
        right={
          <button
            type="button"
            onClick={() => onChange([...items, { name: '', minGrade: 0 }])}
            className="ox-btn h-9 px-3 text-[13px]"
          >
            <FiPlus className="w-3 h-3" /> Add Entry
          </button>
        }
      >
        {label} ({items.length})
      </SectionHeader>
      <Card>
        {items.length === 0 && (
          <div className="py-4 text-center text-[13px] text-[#909296]">No entries added yet</div>
        )}
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-2 py-2.5">
            <input
              placeholder="Name"
              value={it.name || ''}
              onChange={(e) => update(i, { name: e.target.value })}
              className="ox-input flex-1"
            />
            <input
              type="number" min={0}
              placeholder="Grade"
              value={it.minGrade || 0}
              onChange={(e) => update(i, { minGrade: parseInt(e.target.value) || 0 })}
              className="ox-input w-20 text-center tabular-nums font-mono"
            />
            <button type="button" onClick={() => remove(i)}
              className="w-10 h-10 rounded-ox bg-[#2b1d1f] border border-[#4a2a2d] text-red-400 hover:text-red-300 hover:bg-[#3a2528] flex items-center justify-center shrink-0 transition-colors">
              <FiX className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </Card>
    </div>
  );
}
