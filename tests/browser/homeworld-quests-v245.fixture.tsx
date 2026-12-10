/** Isolated browser QA. Prepared field positions test presentation and native
 * inputs; they do not represent a complete journey or a campaign replay. */
import React, { useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HomeworldOpenWorldV225 from '../../app/game/HomeworldOpenWorldV225';
import MobilityGarage from '../../app/game/MobilityGarage';
import { createOpenWorldV225, stepOpenWorldV225, OPEN_FOOT_ID_V227 } from '../../app/game/systems/homeworldOpenWorldV225';
import { HOMEWORLD_REGION_IDS_V68 } from '../../app/game/systems/homeworldRegionsV68';
import { HOMEWORLD_QUESTS_V245, regionalQuestByIdV245 } from '../../app/game/systems/homeworldQuestCatalogueV245';
import { questStageSiteV245, type RegionalQuestProgressV245, type RegionalQuestSetupV245 } from '../../app/game/systems/homeworldQuestsV245';
import { instanceEntrancesV241, instanceZoneV241 } from '../../app/game/systems/homeworldInstancesV241';
import { sampleRoadTerrainV237 } from '../../app/game/systems/homeworldRoadNetworkV237';
import { defaultSave, exportSave, parseSaveImport } from '../../app/game/save';
import { actMobility, createMobilityLedger } from '../../app/game/systems/mobility/ledger';
import { actMountsV153 } from '../../app/game/systems/mobility/mountsV153';
import { TRAVERSAL_CHECKPOINT_KEY_V236, ownsTraversalCheckpointV236, planTraversalReturnV236, traversalCompanionsV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import { prepareOpenTravelSettlementV229 } from '../../app/game/systems/openTravelSettlementV229';
import type { SaveGame } from '../../app/game/types';

if (!location.pathname.startsWith('/qa-v245/')) throw new Error('Use the isolated /qa-v245/ path.');
const PREFIX = 'qa-homeworld-v245.', SAVE_KEY = PREFIX + 'campaign';
const store = { get: Storage.prototype.getItem, set: Storage.prototype.setItem, remove: Storage.prototype.removeItem };
const scoped = (key: string) => key === TRAVERSAL_CHECKPOINT_KEY_V236 ? PREFIX + key : key;
Storage.prototype.getItem = function(key) { return store.get.call(this, scoped(key)); };
Storage.prototype.setItem = function(key, value) { return store.set.call(this, scoped(key), value); };
Storage.prototype.removeItem = function(key) { return store.remove.call(this, scoped(key)); };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false } as const;
const owner = '2026-12-05T12:00:00.000Z';
function campaign(): SaveGame {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) { const result = parseSaveImport(raw); if (!result.save) throw new Error(result.failure ?? 'Unreadable QA save'); return result.save; }
  const save = defaultSave(owner);
  save.profile.rankId = save.profile.acquiredRankIdV166 = 'elite'; save.profile.honor = 1000; save.profile.clanMarks = 10000;
  save.mobilityV1 = createMobilityLedger(owner); save.mobilityV1.circulationPermit = true;
  localStorage.setItem(SAVE_KEY, exportSave(save)); return save;
}
function preparedWorld(questId: string, act: number, option: 'a' | 'b', sharedZone = false) {
  const quest = regionalQuestByIdV245(questId)!;
  const progress: Record<string, RegionalQuestProgressV245> = {};
  const past = (id: string, stage: number) => {
    const definition = regionalQuestByIdV245(id)!;
    for (const prior of definition.prerequisites) past(prior, regionalQuestByIdV245(prior)!.stages.length);
    progress[id] = { stage, encounterKills: [], dialogueLine: 0, choices: Object.fromEntries(definition.stages.slice(0, stage)
      .filter(item => item.activity === 'choose').map(item => [item.id, item.choices?.find(c => c.id === option)?.id ?? item.choices![0].id])) };
  };
  for (const prior of quest.prerequisites) past(prior, regionalQuestByIdV245(prior)!.stages.length);
  if (act > 0) past(quest.id, act);
  if (sharedZone) {
    const target = questStageSiteV245(quest, progress[quest.id])!;
    const candidate = HOMEWORLD_QUESTS_V245.filter(other => other.regionId === quest.regionId && other.id !== quest.id && other.prerequisites.length === 0)
      .flatMap(other => other.stages.flatMap((stage, index) => {
        if (stage.activity !== 'hunt' || other.stages[index - 1]?.activity === 'choose') return [];
        const p: RegionalQuestProgressV245 = { stage: index, choices: {}, encounterKills: [], dialogueLine: 0 };
        const site = questStageSiteV245(other, p)!;
        const gap = Math.hypot(site.x - target.x, site.y - target.y);
        return site.zoneId === target.zoneId && gap >= 650 && gap < 880 ? [{ quest: other, stage: index, gap }] : [];
      })).sort((a, b) => b.gap - a.gap)[0];
    if (!candidate) throw new Error('No separate nearby hunt for the input-priority QA scenario.');
    past(candidate.quest.id, candidate.stage);
  }
  const setup: RegionalQuestSetupV245 = { owner, progress, legacyCompleted: [], completed: Object.keys(progress).filter(id => progress[id].stage === regionalQuestByIdV245(id)!.stages.length) };
  let world = createOpenWorldV225(OPEN_FOOT_ID_V227, { companions: [], expeditions: {}, worldVersion: 231,
    explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241,
    huntsVersion: 242, huntsSetupV242: { rankId: 'elite', expeditions: [...HOMEWORLD_REGION_IDS_V68],
      completedContracts: HOMEWORLD_REGION_IDS_V68.flatMap(region => [`cave-${region}-survey`, `cave-${region}-guardian`]) },
    huntContentVersion: 243, huntContentSetupV243: { owner, completedStages: [], completedContracts: [] },
    questVersion: 245, questSetupV245: setup });
  const site = questStageSiteV245(quest, progress[quest.id])!;
  if (site.zoneId) {
    const zone = instanceZoneV241(site.zoneId)!;
    const entrance = instanceEntrancesV241(world).find(item => item.id === zone.complexId)!;
    world.x = entrance.x; world.y = entrance.y;
    world = stepOpenWorldV225(world, { ...idle, interact: true }).state;
    world = stepOpenWorldV225(world, idle).state;
    if (!world.instancesV241?.activeZoneId) throw new Error('QA native entrance refused: ' + entrance.id);
    world.instancesV241.activeZoneId = site.zoneId;
    if (!world.instancesV241.visitedZones.includes(site.zoneId)) world.instancesV241.visitedZones.push(site.zoneId);
  }
  Object.assign(world, { x: site.x, y: site.y, speed: 0, heading: 0 });
  if (!site.zoneId) world.elevation = sampleRoadTerrainV237(site).elevation;
  world = stepOpenWorldV225(world, idle).state;
  // Isolate interaction layout from unrelated patrols. No kill receipt is added.
  // Dedicated quest encounters remain alive and use the native combat engine.
  for (const zone of Object.values(world.huntsV242?.zones ?? {})) for (const enemy of zone.enemies) {
    if (!enemy.id.includes('-quest-')) { enemy.hp = 0; enemy.phase = 'down'; }
  }
  world.log = 'Recette isolée : position et actes antérieurs préparés ; cet acte reste à jouer.';
  return world;
}
function Fixture() {
  const params = new URLSearchParams(location.search);
  const initialQuest = regionalQuestByIdV245(params.get('quest') ?? '') ?? HOMEWORLD_QUESTS_V245[0];
  const [questId, setQuestId] = useState(initialQuest.id);
  const [act, setAct] = useState(Math.max(0, Math.min(initialQuest.stages.length - 1, Number(params.get('act')) || 0)));
  const [option, setOption] = useState<'a' | 'b'>(params.get('option') === 'b' ? 'b' : 'a');
  const [mode, setMode] = useState(params.get('mode') === 'garage' ? 'garage' : 'scene');
  const [revision, setRevision] = useState(0);
  const sharedZone = params.get('scenario') === 'shared-zone';
  const [save, setSave] = useState(campaign), current = useRef(save);
  const quest = regionalQuestByIdV245(questId)!;
  const world = useMemo(() => preparedWorld(questId, act, option, sharedZone), [questId, act, option, sharedZone]);
  const replace = (next: SaveGame) => { localStorage.setItem(SAVE_KEY, exportSave(next)); current.current = next; setSave(next); };
  return <>
    <aside className="qa-controls" aria-label="Contrôles de recette" data-qa-mode={mode}>
      <details><summary>Recette V245 · {mode === 'garage' ? 'campagne isolée persistante' : 'position et passé préparés'}</summary>
        <div className="qa-controls-panel">
          <button onClick={() => setMode(mode === 'garage' ? 'scene' : 'garage')}>{mode === 'garage' ? 'Scène isolée' : 'Garage natif'}</button>
          <label>Histoire<select aria-label="Histoire de recette" value={questId} onChange={event => { setAct(0); setQuestId(event.target.value); }}>
            {HOMEWORLD_QUESTS_V245.map(item => <option key={item.id} value={item.id}>{item.regionId} · {item.title}</option>)}
          </select></label>
          <label>Acte<select aria-label="Acte de recette" value={act} onChange={event => setAct(Number(event.target.value))}>
            {quest.stages.map((stage, index) => <option key={stage.id} value={index}>{index + 1} · {stage.title} · {stage.location}</option>)}
          </select></label>
          <label>Décisions antérieures<select aria-label="Décisions antérieures de recette" value={option} onChange={event => setOption(event.target.value as 'a' | 'b')}>
            <option value="a">Première option préparée</option><option value="b">Seconde option préparée</option>
          </select></label>
          <button onClick={() => setRevision(value => value + 1)}>Recommencer la scène</button>
          <p>Les scènes préparent les lieux et le passé ; elles ne valident pas un parcours complet. Le garage utilise la sauvegarde et le rejeu natifs dans un espace d’essai isolé.</p>
        </div>
      </details>
    </aside>
    {mode === 'scene' ? <HomeworldOpenWorldV225 key={`${questId}:${act}:${option}:${revision}`} modelId={OPEN_FOOT_ID_V227}
      companions={[]} expeditions={{}} initialState={world} immersive onEnterRegion={() => false} onExit={() => setMode('garage')} />
      : <MobilityGarage save={save} onClose={() => undefined}
        onCommand={command => { const result = actMobility(current.current, command); if (result.accepted && result.state) replace({ ...current.current, mobilityV1: result.state, profile: { ...current.current.profile, clanMarks: result.clanMarks } }); return result; }}
        onMountCommand={command => { const result = actMountsV153(current.current, command); if (result.accepted && result.state) replace({ ...current.current, mountsV153: result.state, profile: { ...current.current.profile, clanMarks: result.clanMarks } }); return result; }}
        openWorld={{ companions: traversalCompanionsV236(save), expeditions: save.homeworld.expeditions as Readonly<Record<string, unknown>>, wilds: save.homeworldWildsV229,
          onWildsReport: (exit, travel) => {
            const settled = prepareOpenTravelSettlementV229(current.current, exit, travel);
            if (settled.status === 'already-settled') return { status: 'already-settled' };
            if (settled.status === 'refused') return { status: 'write-refused', message: settled.message };
            try {
              if (Object.keys(settled.update).length) replace({ ...current.current, ...settled.update });
            } catch {
              return { status: 'write-refused', message: 'Écriture du retour de recette non confirmée.' };
            }
            return { status: 'accepted' };
          },
          onEnterRegion: () => ({ status: 'gate-refused', message: 'Entrée régionale désactivée dans cette recette.' }), onTraversalReturnV236: (_exit, checkpoint, regionId) => {
            if (regionId || !ownsTraversalCheckpointV236(checkpoint)) return { accepted: false, lines: ['Relevé de recette sans propriété.'] };
            const result = planTraversalReturnV236(current.current, checkpoint);
            if (result.accepted && result.update) replace({ ...current.current, ...result.update });
            return result;
          } }} />}
  </>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
