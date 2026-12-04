/** Browser recipe for the native Garage/recorder on an isolated, persistent test campaign.
 * This fixture is bundled only by the explicit QA script, never imported by the game. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MobilityGarage from '../../app/game/MobilityGarage';
import HomeworldOpenWorldV225 from '../../app/game/HomeworldOpenWorldV225';
import { createOpenWorldV225, OPEN_FOOT_ID_V227 } from '../../app/game/systems/homeworldOpenWorldV225';
import { explorationSitesV232 } from '../../app/game/systems/homeworldExplorationV232';
import { defaultSave, exportSave, parseSaveImport } from '../../app/game/save';
import { actMobility, createMobilityLedger } from '../../app/game/systems/mobility/ledger';
import { actMountsV153 } from '../../app/game/systems/mobility/mountsV153';
import { TRAVERSAL_CHECKPOINT_KEY_V236, ownsTraversalCheckpointV236, planTraversalReturnV236, traversalCompanionsV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import type { SaveGame } from '../../app/game/types';

if (!location.pathname.startsWith('/qa-v236/')) throw new Error('This fixture requires its isolated QA path.');
const PREFIX = 'qa-homeworld-v236.';
const SAVE_KEY = PREFIX + 'campaign';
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
  const [record, setRecord] = useState<{ ticks: number; sequence: number } | null>(null);
  const [view, setView] = useState<'garage' | 'sites'>('garage');
  const [siteId, setSiteId] = useState('field-cold-crown-district-2');
  const [sceneModel, setSceneModel] = useState(OPEN_FOOT_ID_V227);
  const sceneSite = explorationSitesV232().find(site => site.id === siteId) ?? explorationSitesV232()[1];
  const siteState = useMemo(() => {
    const state = createOpenWorldV225(sceneModel, { companions: [], expeditions: {}, worldVersion: 231, explorationVersion: 232 });
    state.x = sceneSite.x; state.y = sceneSite.y; return state;
  }, [sceneModel, sceneSite]);
  const replace = (next: SaveGame) => { localStorage.setItem(SAVE_KEY, exportSave(next)); current.current = next; setSave(next); };
  useEffect(() => {
    const timer = setInterval(() => {
      const raw = localStorage.getItem(TRAVERSAL_CHECKPOINT_KEY_V236);
      const cp = raw ? JSON.parse(raw) : null;
      setRecord(cp ? { ticks: cp.segments.reduce((total: number, segment: number[]) => total + segment[3], 0), sequence: cp.sequence } : null);
    }, 500);
    return () => clearInterval(timer);
  }, []);
  if (loadFailure) return <main><h1>Archive de recette refusée</h1><p role="alert">{loadFailure}</p><p>L’archive d’essai existante est conservée.</p></main>;
  return <>
    <aside className="qa-controls" aria-label="Contrôles de recette" data-qa-checkpoint-ticks={record?.ticks ?? ''}
      data-qa-checkpoint-sequence={record?.sequence ?? ''} data-qa-settled-runs={save.homeworldWildsV229?.settledRuns.length ?? 0}>
      <details><summary>Recette V236 · {view === 'garage' ? 'campagne isolée' : 'scènes sans sauvegarde'}</summary><div className="qa-controls-panel">
      <button onClick={() => { quotaFailure = !failWrite; setFailWrite(!failWrite); }}>Sauvegarde : {failWrite ? 'en échec' : 'autorisée'}</button>
      <button onClick={() => setFailReturn(!failReturn)}>Retour : {failReturn ? 'refusé' : 'autorisé'}</button>
      <button onClick={() => location.reload()}>Recharger l’essai</button>
      <button onClick={() => setView(view === 'garage' ? 'sites' : 'garage')}>{view === 'garage' ? 'Voir les sites' : 'Revenir au garage'}</button>
      {view === 'sites' && <><label>Site de recette<select aria-label="Site de recette" value={sceneSite.id} onChange={event => setSiteId(event.target.value)}>
        {explorationSitesV232().map(site => <option key={site.id} value={site.id}>{site.label}</option>)}
      </select></label><label>Mode de recette<select aria-label="Mode de recette" value={sceneModel} onChange={event => setSceneModel(event.target.value)}>
        <option value={OPEN_FOOT_ID_V227}>À pied</option><option value="clan_hoverbike">Glisseur de clan</option>
      </select></label></>}
      <output>{record ? `${record.ticks} pas conservés` : 'Aucune sortie en attente'} · {save.homeworldWildsV229?.settledRuns.length ?? 0} retour(s)</output>
      </div></details>
    </aside>
    {view === 'sites' ? <HomeworldOpenWorldV225 key={sceneSite.id + sceneModel} modelId={sceneModel} companions={[]} expeditions={{}}
      initialState={siteState} immersive onEnterRegion={() => false} onExit={() => setView('garage')} /> : <MobilityGarage save={save} onClose={() => undefined}
      onCommand={command => { const result = actMobility(current.current, command); if (result.accepted && result.state) replace({ ...current.current, mobilityV1: result.state, profile: { ...current.current.profile, clanMarks: result.clanMarks } }); return result; }}
      onMountCommand={command => { const result = actMountsV153(current.current, command); if (result.accepted && result.state) replace({ ...current.current, mountsV153: result.state, profile: { ...current.current.profile, clanMarks: result.clanMarks } }); return result; }}
      openWorld={{ companions: traversalCompanionsV236(save), expeditions: save.homeworld.expeditions as Readonly<Record<string, unknown>>, wilds: save.homeworldWildsV229,
        onEnterRegion: () => false,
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
