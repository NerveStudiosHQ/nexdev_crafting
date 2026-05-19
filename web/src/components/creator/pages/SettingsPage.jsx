import { useState } from 'react';
import { FiSave, FiX, FiSettings, FiSliders, FiAward, FiAlertCircle, FiTarget, FiMap, FiTerminal } from 'react-icons/fi';
import { useApp, useT } from '../../../state/AppContext.jsx';
import { Button, Toggle, Dropdown } from '../../ui/Primitives.jsx';
import { sendToLua } from '../../../lib/nui';

function Row({ label, desc, children }) {
  return (
    <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06] last:border-b-0">
      <div className="min-w-0 pr-4">
        <div className="text-[14px] font-semibold text-white">{label}</div>
        {desc && <div className="text-[13px] text-zinc-400 mt-1 leading-snug">{desc}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        {Icon && <Icon className="w-4 h-4 text-white" />}
        <div className="text-[15px] font-semibold text-white">{title}</div>
      </div>
      <div className="ox-card overflow-hidden">{children}</div>
    </div>
  );
}

const get = (obj, path, fallback) => {
  const keys = path.split('.');
  let cur = obj;
  for (const k of keys) {
    if (cur == null) return fallback;
    cur = cur[k];
  }
  return cur ?? fallback;
};

const set = (obj, path, val) => {
  const out = { ...obj };
  const keys = path.split('.');
  let cur = out;
  for (let i = 0; i < keys.length - 1; i++) {
    cur[keys[i]] = { ...(cur[keys[i]] || {}) };
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = val;
  return out;
};

export default function SettingsPage({ onClose }) {
  const { state, update } = useApp();
  const t = useT();
  const [local, setLocal] = useState(state.settings || {});

  const change = (path, val) => setLocal((s) => set(s, path, val));

  const save = () => {
    update({ settings: local });
    sendToLua('saveSettings', local);
  };

  return (
    <>
      <div className="px-7 py-5 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-ox bg-white/[0.06] border border-white/10 flex items-center justify-center">
            <FiSettings className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-[20px] font-bold text-white leading-tight">{t('settings', 'Settings')}</h2>
            <p className="text-[13px] text-zinc-400 mt-0.5">{t('configureSystem', 'Configure your crafting system')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="primary" icon={FiSave} onClick={save}>{t('save', 'Save Changes')}</Button>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-ox border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/20 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-7 py-6 scrollbar-hide animate-fade-in">
        <Section icon={FiTerminal} title={t('settingsGeneral', 'General')}>
          <Row label={t('debugMode', 'Debug Mode')} desc={t('debugModeDesc', 'Console logging for troubleshooting')}>
            <Toggle value={get(local, 'debug', false)} onChange={(v) => change('debug', v)} />
          </Row>
          <Row label={t('creatorCommand', 'Creator Command')} desc={t('creatorCommandDesc', 'Command name — restart resource to re-register')}>
            <input className="ox-input w-48" value={get(local, 'commands.creator', 'craftpanel')} onChange={(e) => change('commands.creator', e.target.value)} />
          </Row>
          <Row label={t('commandAlias', 'Command Alias')} desc={t('commandAliasDesc', 'Short alias — restart resource to re-register')}>
            <input className="ox-input w-48" value={get(local, 'commands.creatorAlias', 'crp')} onChange={(e) => change('commands.creatorAlias', e.target.value)} />
          </Row>
        </Section>

        <Section icon={FiSliders} title={t('settingsSkillCheck', 'Skill Check')}>
          <Row label={t('enableSkillCheck', 'Enable Skill Check')} desc={t('enableSkillCheckDesc', 'Require skill check for crafting')}>
            <Toggle value={get(local, 'crafting.skillCheck.enabled', false)} onChange={(v) => change('crafting.skillCheck.enabled', v)} />
          </Row>
          <Row label={t('difficulty', 'Difficulty')} desc={t('difficultyDesc', 'Default skill check difficulty')}>
            <div className="w-36">
              <Dropdown
                value={get(local, 'crafting.skillCheck.difficulty', 'easy')}
                onChange={(v) => change('crafting.skillCheck.difficulty', v)}
                options={[
                  { value: 'easy', label: t('difficultyEasy', 'Easy') },
                  { value: 'medium', label: t('difficultyMedium', 'Medium') },
                  { value: 'hard', label: t('difficultyHard', 'Hard') },
                ]}
              />
            </div>
          </Row>
        </Section>

        <Section icon={FiAward} title={t('settingsXpSystem', 'XP System')}>
          <Row label={t('enableXpSystem', 'Enable XP System')} desc={t('enableXpSystemDesc', 'Track player crafting experience')}>
            <Toggle value={get(local, 'crafting.xpSystem.enabled', false)} onChange={(v) => change('crafting.xpSystem.enabled', v)} />
          </Row>
          <Row label={t('xpPerCraft', 'XP Per Craft')} desc={t('xpPerCraftDesc', 'Experience gained per successful craft')}>
            <input type="number" min={0} className="ox-input w-28 text-right tabular-nums font-mono" value={get(local, 'crafting.xpSystem.xpPerCraft', 10)} onChange={(e) => change('crafting.xpSystem.xpPerCraft', parseInt(e.target.value) || 0)} />
          </Row>
          <Row label={t('xpPerLevel', 'XP Per Level')} desc={t('xpPerLevelDesc', 'XP required for each level')}>
            <input type="number" min={1} className="ox-input w-28 text-right tabular-nums font-mono" value={get(local, 'crafting.xpSystem.xpPerLevel', 100)} onChange={(e) => change('crafting.xpSystem.xpPerLevel', parseInt(e.target.value) || 100)} />
          </Row>
          <Row label={t('maxLevel', 'Max Level')} desc={t('maxLevelDesc', 'Maximum crafting level')}>
            <input type="number" min={1} className="ox-input w-28 text-right tabular-nums font-mono" value={get(local, 'crafting.xpSystem.maxLevel', 100)} onChange={(e) => change('crafting.xpSystem.maxLevel', parseInt(e.target.value) || 100)} />
          </Row>
        </Section>

        <Section icon={FiAlertCircle} title={t('settingsFailure', 'Failure System')}>
          <Row label={t('enableFailure', 'Enable Failure System')} desc={t('enableFailureDesc', 'Allow crafting to fail randomly')}>
            <Toggle value={get(local, 'crafting.failureSystem.enabled', false)} onChange={(v) => change('crafting.failureSystem.enabled', v)} />
          </Row>
          <Row label={t('baseFailChance', 'Base Fail Chance')} desc={t('baseFailChanceDesc', 'Starting failure percentage')}>
            <input type="number" min={0} max={100} className="ox-input w-28 text-right tabular-nums font-mono" value={get(local, 'crafting.failureSystem.baseFailChance', 10)} onChange={(e) => change('crafting.failureSystem.baseFailChance', parseInt(e.target.value) || 0)} />
          </Row>
          <Row label={t('loseItemsOnFail', 'Lose Items On Fail')} desc={t('loseItemsOnFailDesc', 'Remove materials when crafting fails')}>
            <Toggle value={get(local, 'crafting.failureSystem.loseItemsOnFail', true)} onChange={(v) => change('crafting.failureSystem.loseItemsOnFail', v)} />
          </Row>
        </Section>

        <Section icon={FiTarget} title={t('settingsInteraction', 'Interaction')}>
          <Row label={t('useTargetSystem', 'Use Target System')} desc={t('useTargetSystemDesc', 'Enable ox_target integration')}>
            <Toggle value={get(local, 'interaction.useTarget', true)} onChange={(v) => change('interaction.useTarget', v)} />
          </Row>
          <Row label={t('useMarkers', 'Use Markers')} desc={t('useMarkersDesc', 'Show markers at bench locations')}>
            <Toggle value={get(local, 'interaction.useMarker', true)} onChange={(v) => change('interaction.useMarker', v)} />
          </Row>
          <Row label={t('interactionDistance', 'Interaction Distance')} desc={t('interactionDistanceDesc', 'Distance to interact with bench')}>
            <input type="number" step={0.5} min={0.5} className="ox-input w-28 text-right tabular-nums font-mono" value={get(local, 'interaction.interactionDistance', 2.0)} onChange={(e) => change('interaction.interactionDistance', parseFloat(e.target.value) || 2)} />
          </Row>
        </Section>

        <Section icon={FiMap} title={t('settingsBlips', 'Map Blips')}>
          <Row label={t('enableBlips', 'Enable Blips')} desc={t('enableBlipsDesc', 'Show bench locations on map')}>
            <Toggle value={get(local, 'blips.enabled', false)} onChange={(v) => change('blips.enabled', v)} />
          </Row>
        </Section>
      </div>
    </>
  );
}
