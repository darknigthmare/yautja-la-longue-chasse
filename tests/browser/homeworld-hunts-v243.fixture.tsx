/** Browser recipe for the native Garage/recorder on an isolated, persistent test campaign.
 * This fixture is bundled only by the explicit QA script, never imported by the game. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MobilityGarage from '../../app/game/MobilityGarage';
import HomeworldOpenWorldV225 from '../../app/game/HomeworldOpenWorldV225';
import { createOpenWorldV225, OPEN_FOOT_ID_V227 } from '../../app/game/systems/homeworldOpenWorldV225';
import { explorationSitesV232 } from '../../app/game/systems/homeworldExplorationV232';
import { roadNetworkRoutesV237, roadNetworkMidpointV237, sampleRoadTerrainV237 } from '../../app/game/systems/homeworldRoadNetworkV237';
import { instanceEntrancesV241, instanceZoneV241, type InstanceEntranceV241 } from '../../app/game/systems/homeworldInstancesV241';
import { stepOpenWorldV225 } from '../../app/game/systems/homeworldOpenWorldV225';
import { MOBILITY_CATALOGUE, mobilityDefinition } from '../../app/game/systems/mobility/catalogue';
import { defaultSave, exportSave, parseSaveImport } from '../../app/game/save';
import { actMobility, createMobilityLedger } from '../../app/game/systems/mobility/ledger';
import { actMountsV153 } from '../../app/game/systems/mobility/mountsV153';
import { TRAVERSAL_CHECKPOINT_KEY_V236, ownsTraversalCheckpointV236, planTraversalReturnV236, traversalCompanionsV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import { HOMEWORLD_REGION_IDS_V68 } from '../../app/game/systems/homeworldRegionsV68';
import { eliteEncounterSitesV242 } from '../../app/game/systems/homeworldEliteZonesV242';
import { huntDiscoverySitesV243 } from '../../app/game/systems/homeworldHuntDiscoveryV243';
import type { HuntsSetupV242 } from '../../app/game/systems/homeworldHuntsV242';
import { prepareOpenTravelSettlementV229 } from '../../app/game/systems/openTravelSettlementV229';
import type { SaveGame } from '../../app/game/types';

if (!location.pathname.startsWith('/qa-v243/')) throw new Error('This fixture requires its isolated QA path.');
const PREFIX = 'qa-homeworld-v243.';
const SAVE_KEY = PREFIX + 'campaign';
const QA_MOUNT = MOBILITY_CATALOGUE.find(model => model.kind === 'mount');
const storageMethods = { get: Storage.prototype.getItem, set: Storage.prototype.setItem, remove: Storage.prototype.removeItem };
let quotaFailure = false;
let loadFailure: string | null = null;
const scopedKey = (key: string) => key === TRAVERSAL_CHECKPOINT_KEY_V236 ? PREFIX + key : key;
Storage.prototype.getItem = function(key: string) { return storageMethods.get.call(this, scopedKey(key)); };
Storage.prototype.setItem = function(key: string, value: string) {
  if (key === TRAVERSAL_CHECKPOINT_KEY_V236 && quotaFailure) throw new DOMException('QA quota failure', 'QuotaExceededError');
  return storageMethods.set.call(this, scopedKey(key), value);
};
Storage.prototype.removeItem = function(key: string) { return storageMethods.remove.call(this, scopedKey(key)); };

function seed(): SaveGame {
  const save = defaultSave('2026-12-04T15:00:00.000Z');
  save.profile.rankId = 'blooded'; save.profile.honor = 300; save.profile.clanMarks = 10000;
  save.mobilityV1 = createMobilityLedger(save.createdAt); save.mobilityV1.circulationPermit = true;
  const result = actMobility(save, { type: 'buy', modelId: 'clan_hoverbike', expectedCost: 420, expectedRevision: 0, ownerCreatedAt: save.createdAt });
  if (!result.accepted || !result.state) throw new Error(result.message);
  save.mobilityV1 = result.state; save.profile.clanMarks = result.clanMarks;
  return save;
}
function load(): SaveGame {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) {
    const result = parseSaveImport(raw);
    if (result.save) return result.save;
    loadFailure = result.failure ?? 'Archive de recette illisible';
    return seed(); // Only render the refusal below; never replace the unreadable archive.
  }
  const save = seed(); localStorage.setItem(SAVE_KEY, exportSave(save)); return save;
}
function Fixture() {
  const [save, setSave] = useState(load), current = useRef(save);
  const [failWrite, setFailWrite] = useState(false), [failReturn, setFailReturn] = useState(false);
  const [record, setRecord] = useState<{ ticks: number; sequence: number; destination: string; interrupted: string } | null>(null);
  const [view, setView] = useState<'garage' | 'sites' | 'routes' | 'instances'>('garage');
  const [entranceId, setEntranceId] = useState('cave-cold-crown');
  const [instanceStart, setInstanceStart] = useState<'surface' | 'descent' | 'record' | 'return' | 'deep-boss' | 'elite-boss' | 'elite-giant' | 'elite-world' | 'discovery-1' | 'discovery-2' | 'discovery-3'>('surface');
  const [huntProfile, setHuntProfile] = useState<'blooded' | 'elite-locked' | 'elite-ready'>('blooded');
  const huntSetup: HuntsSetupV242 = useMemo(() => ({ rankId: huntProfile === 'blooded' ? 'blooded' : 'elite', expeditions: [...HOMEWORLD_REGION_IDS_V68],
    completedContracts: huntProfile === 'elite-ready' ? HOMEWORLD_REGION_IDS_V68.flatMap(region => ['cave-' + region + '-survey', 'cave-' + region + '-guardian']) : [] }), [huntProfile]);
  const sceneEntrance = instanceEntrancesV241({ huntsVersion: 242 }).find(entrance => entrance.id === entranceId) ?? instanceEntrancesV241({ huntsVersion: 242 })[0];
  const [siteId, setSiteId] = useState('field-cold-crown-district-2');
  const [sceneModel, setSceneModel] = useState(OPEN_FOOT_ID_V227);
  const [reportedSite, setReportedSite] = useState(false);
  const [tiredStart, setTiredStart] = useState(false);
  const [sceneRun, setSceneRun] = useState(0);
  const [roadId, setRoadId] = useState('');
  const [roadStart, setRoadStart] = useState<'entry' | 'middle'>('entry');
  const routeOptions = useMemo(() => roadNetworkRoutesV237().filter(road => ['shortcut', 'natural-corridor', 'regional-loop', 'frontier'].includes(road.role)), []);
  const sceneRoad = routeOptions.find(road => road.id === roadId) ?? routeOptions.find(road => road.kind === 'foot-trail') ?? routeOptions[0];
  const sceneIsMount = mobilityDefinition(sceneModel)?.kind === 'mount';
  const sceneSite = explorationSitesV232().find(site => site.id === siteId) ?? explorationSitesV232()[1];
  const siteState = useMemo(() => {
    const state = createOpenWorldV225(sceneModel, { isMount: sceneIsMount, mountBond: sceneIsMount ? 80 : 0,
      companions: [], expeditions: {}, worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241, ...(view === 'instances' ? { huntsVersion: 242, huntsSetupV242: huntSetup, huntContentVersion: 243, huntContentSetupV243: { owner: '2026-12-04T15:00:00.000Z', completedStages: [], completedContracts: [] } } : {}) });
    const point = view === 'routes' ? roadStart === 'middle' && sceneRoad.allowedModes.includes(state.mode)
      ? roadNetworkMidpointV237(sceneRoad) : sceneRoad.points[0] : view === 'instances' ? sceneEntrance : sceneSite;
    state.x = point.x; state.y = point.y; state.elevation = sampleRoadTerrainV237(point).elevation;
    if (tiredStart) { state.health = 60; state.energy = 40; state.heat = 60; }
    if (view === 'routes' && sceneRoad.points[1]) state.heading = Math.atan2(sceneRoad.points[1].y - sceneRoad.points[0].y, sceneRoad.points[1].x - sceneRoad.points[0].x);
    if (view === 'instances' && instanceStart !== 'surface' && (state.mode === 'foot' || sceneEntrance.kind === 'elite-wilds')) {
      // Explicit isolated scene preset, not a persisted campaign or a simulated full journey.
      let entered = stepOpenWorldV225(state, { throttle:0, steer:0, brake:false, boost:false, interact:true }).state;
      entered = stepOpenWorldV225(entered, { throttle:0, steer:0, brake:false, boost:false, interact:false }).state;
      const zone = instanceZoneV241(sceneEntrance.zoneId);
      const marker = instanceStart === 'descent' ? zone?.portals.find(portal => portal.kind === 'stairs-down' || portal.kind === 'village' || portal.kind === 'capital')
        : instanceStart === 'record' ? zone?.features.find(feature => feature.kind === 'record') : zone?.portals[0];
      if (marker && entered.instancesV241?.activeZoneId) { entered.x=marker.x; entered.y=marker.y; entered.speed=0; }
      if (instanceStart === 'deep-boss' && sceneEntrance.kind === 'cave' && entered.instancesV241) {
        const lower = instanceZoneV241(sceneEntrance.id + '-lower')!;
        entered.instancesV241.activeZoneId = lower.id; entered.instancesV241.visitedZones.push(lower.id);
        entered.x = lower.spawn.x; entered.y = lower.spawn.y;
        entered = stepOpenWorldV225(entered, { throttle:0, steer:0, brake:false, boost:false, interact:false }).state;
        const boss = entered.huntsV242?.zones[lower.id]?.enemies.find(enemy => enemy.role === 'boss');
        if (boss) { entered.x = boss.x - 350; entered.y = boss.y; entered.heading = 0; }
      }
      if (instanceStart.startsWith('elite-') && sceneEntrance.kind === 'elite-wilds' && entered.instancesV241?.activeZoneId) {
        const role = instanceStart === 'elite-giant' ? 'giant' : instanceStart === 'elite-world' ? 'world-boss' : 'boss';
        const site = eliteEncounterSitesV242(sceneEntrance.zoneId).find(point => point.kind === role);
        if (site) { entered.x = site.x - (role === 'world-boss' ? 580 : role === 'giant' ? 460 : 350); entered.y = site.y; entered.heading = 0; }
        if (role === 'world-boss' && entered.huntsV242) {
          // Isolated presentation preset: prior dominants removed without kill receipts or discovery credit.
          for (const enemy of entered.huntsV242.zones[sceneEntrance.zoneId].enemies) if (enemy.role === 'boss' || enemy.role === 'giant') {
            enemy.hp = 0; enemy.phase = 'down';
          }
        }
      }
      if (instanceStart.startsWith('discovery-') && sceneEntrance.kind === 'elite-wilds' && entered.instancesV241?.activeZoneId) {
        const index = Number(instanceStart.slice(-1)) - 1;
        const site = huntDiscoverySitesV243(sceneEntrance.zoneId)[index];
        if (site) { entered.x = site.x - 42; entered.y = site.y; entered.heading = 0; entered.speed = 0; }
        entered.log = 'Scène isolée · position près de l’indice préparée ; les étapes et examens restent à jouer.';
      }
      return entered;
    }
    return state;
  }, [sceneModel, sceneIsMount, sceneSite, view, sceneRoad, roadStart, tiredStart, sceneEntrance, instanceStart, huntSetup]);
  const replace = (next: SaveGame) => { localStorage.setItem(SAVE_KEY, exportSave(next)); current.current = next; setSave(next); };
  useEffect(() => {
    const timer = setInterval(() => {
      const raw = localStorage.getItem(TRAVERSAL_CHECKPOINT_KEY_V236);
      const cp = raw ? JSON.parse(raw) : null;
      setRecord(cp ? { ticks: cp.segments.reduce((total: number, segment: number[]) => total + segment[3], 0), sequence: cp.sequence,
        destination: cp.navigationV239?.target?.label ?? '', interrupted: cp.navigationV239?.interrupted?.label ?? '' } : null);
    }, 500);
    return () => clearInterval(timer);
  }, []);
  if (loadFailure) return <main><h1>Archive de recette refusée</h1><p role="alert">{loadFailure}</p><p>L’archive d’essai existante est conservée.</p></main>;
  return <>
    <aside className="qa-controls" aria-label="Contrôles de recette" data-qa-checkpoint-ticks={record?.ticks ?? ''}
      data-qa-checkpoint-sequence={record?.sequence ?? ''} data-qa-settled-runs={save.homeworldWildsV229?.settledRuns.length ?? 0} data-qa-hunt-contracts={save.homeworldHuntsV242?.completedContracts.length ?? 0} data-qa-discovery-contracts={save.homeworldHuntContentV243?.completedContracts.length ?? 0}>
      <details><summary>Recette V243 · {view === 'garage' ? 'campagne isolée' : 'scènes sans sauvegarde'}</summary><div className="qa-controls-panel">
      <button onClick={() => { quotaFailure = !failWrite; setFailWrite(!failWrite); }}>Sauvegarde : {failWrite ? 'en échec' : 'autorisée'}</button>
      <button onClick={() => setFailReturn(!failReturn)}>Retour : {failReturn ? 'refusé' : 'autorisé'}</button>
      <button onClick={() => location.reload()}>Recharger l’essai</button>
      <button onClick={() => setView('sites')}>Voir les sites</button>
      <button onClick={() => setView('routes')}>Voir les routes</button>
      <button onClick={() => setView('instances')}>Voir les lieux et grottes</button>
      {view !== 'garage' && <button onClick={() => setView('garage')}>Revenir au garage</button>}
      {view === 'instances' && <><label>Lieu de recette<select aria-label="Lieu de recette" value={sceneEntrance.id} onChange={event => setEntranceId(event.target.value)}>
        {instanceEntrancesV241({ huntsVersion: 242 }).map((entrance: InstanceEntranceV241) => <option key={entrance.id} value={entrance.id}>{entrance.label}</option>)}
      </select></label><label>Position d’essai<select aria-label="Position d’essai" value={instanceStart} onChange={event => setInstanceStart(event.target.value as typeof instanceStart)}>
        <option value="surface">Surface · entrée réelle avec E</option><option value="descent">Scène isolée · escalier ou accès au clan</option>
        <option value="record">Scène isolée · relevé intérieur</option><option value="return">Scène isolée · sortie vers la surface</option>
      <option value="discovery-1">Scène isolée · première piste, aucune étape acquise</option><option value="discovery-2">Scène isolée · deuxième piste, prérequis à jouer</option><option value="discovery-3">Scène isolée · troisième piste, prérequis à jouer</option><option value="deep-boss">Scène isolée · boss de la chambre profonde</option><option value="elite-boss">Scène isolée · dominant élite</option><option value="elite-giant">Scène isolée · géant extérieur</option><option value="elite-world">Scène isolée · world boss, dominants simulés vaincus</option>
      </select></label><label>Progression d’essai<select aria-label="Progression d’essai" value={huntProfile} onChange={event => setHuntProfile(event.target.value as typeof huntProfile)}><option value="blooded">Blooded · accès élite fermé</option><option value="elite-locked">Élite · contrats souterrains absents</option><option value="elite-ready">Élite · rapports et contrats préparés</option></select></label><button onClick={() => setSceneRun(run => run + 1)}>Recommencer la scène</button></>}
      {view === 'sites' && <label>Site de recette<select aria-label="Site de recette" value={sceneSite.id} onChange={event => setSiteId(event.target.value)}>
        {explorationSitesV232().map(site => <option key={site.id} value={site.id}>{site.label}</option>)}
      </select></label>}
      {view === 'sites' && <><label>Mémoire de campagne simulée<select aria-label="Mémoire de campagne simulée" value={reportedSite ? 'reported' : 'empty'} onChange={event => setReportedSite(event.target.value === 'reported')}>
        <option value="empty">Aucun site rapporté</option><option value="reported">Site choisi déjà rapporté au clan</option>
      </select></label><label>Ressources de départ<select aria-label="Ressources de départ" value={tiredStart ? 'tired' : 'full'} onChange={event => setTiredStart(event.target.value === 'tired')}>
        <option value="full">Ressources pleines</option><option value="tired">Essai de repos · santé 60, réserve 40, chaleur 60</option>
      </select></label><button onClick={() => setSceneRun(run => run + 1)}>Recommencer la scène</button></>}
      {view === 'routes' && <><label>Route de recette<select aria-label="Route de recette" value={sceneRoad.id} onChange={event => setRoadId(event.target.value)}>
        {routeOptions.map(road => <option key={road.id} value={road.id}>{road.label} · {road.kind}</option>)}
      </select></label><label>Position sur le passage<select aria-label="Position sur le passage" value={roadStart} onChange={event => setRoadStart(event.target.value as 'entry' | 'middle')}>
        <option value="entry">Entrée · vérifier le franchissement</option><option value="middle">Milieu · mode autorisé seulement</option>
      </select></label></>}
      {view !== 'garage' && <label>Mode de recette<select aria-label="Mode de recette" value={sceneModel} onChange={event => setSceneModel(event.target.value)}>
        <option value={OPEN_FOOT_ID_V227}>À pied</option><option value="clan_hoverbike">Glisseur de clan</option><option value="sand_skimmer">Skimmer des dunes · engin d’essai</option>
        {QA_MOUNT && <option value={QA_MOUNT.id}>{QA_MOUNT.name} · monture d’essai</option>}
      </select></label>}
      <output data-qa-checkpoint-destination={record?.destination ?? ''} data-qa-checkpoint-interrupted={record?.interrupted ?? ''}>
        {record ? `${record.ticks} pas conservés` : 'Aucune sortie en attente'} · {save.homeworldWildsV229?.settledRuns.length ?? 0} retour(s)
        {record?.destination ? ` · Destination : ${record.destination}` : ''}</output>
      </div></details>
    </aside>
    {view !== 'garage' ? <HomeworldOpenWorldV225 key={view + sceneSite.id + sceneModel + sceneRoad.id + roadStart + reportedSite + tiredStart + sceneRun + sceneEntrance.id + instanceStart + huntProfile} modelId={sceneModel} isMount={sceneIsMount} mountBond={sceneIsMount ? 80 : 0} companions={[]} expeditions={{}}
      knownDiscoveries={view === 'sites' && reportedSite ? [sceneSite.id] : []}
      initialState={siteState} immersive onEnterRegion={() => false} onExit={() => setView('garage')} /> : <MobilityGarage save={save} onClose={() => undefined}
      onCommand={command => { const result = actMobility(current.current, command); if (result.accepted && result.state) replace({ ...current.current, mobilityV1: result.state, profile: { ...current.current.profile, clanMarks: result.clanMarks } }); return result; }}
      onMountCommand={command => { const result = actMountsV153(current.current, command); if (result.accepted && result.state) replace({ ...current.current, mountsV153: result.state, profile: { ...current.current.profile, clanMarks: result.clanMarks } }); return result; }}
      openWorld={{ companions: traversalCompanionsV236(save), expeditions: save.homeworld.expeditions as Readonly<Record<string, unknown>>, wilds: save.homeworldWildsV229,
        onWildsReport: (exit, travel) => {
          if (failReturn) return { status: 'write-refused', message: 'Retour contrôlé de recette refusé.' };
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
        onEnterRegion: () => ({ status: 'gate-refused', message: 'Entrée régionale désactivée dans cette recette.' }),
        onTraversalReturnV236: (_exit, checkpoint, regionId) => {
          if (failReturn || regionId || !ownsTraversalCheckpointV236(checkpoint)) return { accepted: false, lines: ['Refus contrôlé de recette.'] };
          const result = planTraversalReturnV236(current.current, checkpoint);
          if (result.accepted && result.update) replace({ ...current.current, ...result.update });
          return result;
        },
      }} />}
  </>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
