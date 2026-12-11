/** Isolated V3 production UI, native actor and save writer. Starting rank and
 * placement/occluder setup are explicit QA fixtures; observation, damage,
 * checkpoints and reports must come from real engine actions. */
import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import PlanetaryExpeditionV1, { PlanetaryDestinationDossierV1,
  type PlanetaryDepartureOptionsV2 } from '../../app/game/PlanetaryExpeditionV1';
import { defaultSave, loadSaveWithStatus, writeSaveWithStatus, reconcileSaveWrite } from '../../app/game/save';
import { beginPlanetaryExpeditionV3, buildPlanetaryExpeditionLevelV3, checkpointPlanetaryExpeditionV3,
  emptyPlanetaryExpeditionsV3, settlePlanetaryExpeditionV3, type PlanetaryExpeditionsV3 } from '../../app/game/systems/planetaryExpeditionV3';
import { commitPlanetaryWriteV1, type PlanetaryWriteStateV1 } from '../../app/game/systems/planetaryPersistenceV1';
import { planetaryExpeditionAccessV1, planetaryDepartureConditionsV1,
  type PlanetaryExpeditionApproachV1 } from '../../app/game/systems/planetaryCampaignV1';
import { planetaryPositionForBodyV1 } from '../../app/game/systems/planetaryOrbitV1';
import { actShipAcquisitionV89, shipAcquisitionSceneFactsV89, SHIP_ACQUISITION_BINDING_V89,
  type ShipAcquisitionStateV89 } from '../../app/game/systems/shipAcquisitionV89';
import { shipAcquisitionAuthorityV161 } from '../../app/game/systems/shipReceiptV161';
import { actSpaceRoutesV159, createSpaceRoutesV159, spacePersonalShipV159 } from '../../app/game/systems/spaceRoutesV159';
import { GALAXY_SYSTEM_REGISTRY } from '../../app/game/galaxyRegistry';
import type { HuntPersistencePayload } from '../../app/game/HuntCanvas';
import { validateHuntCustomLevelV1 } from '../../app/game/systems/huntCustomLevelV1';
import type { MissionResult, SaveGame } from '../../app/game/types';
import { huntInsertionLineOfSight } from '../../app/game/systems/huntInsertion';
import { planetaryFaunaEncounterV3 } from '../../app/game/systems/planetaryFaunaV3';
import '../../app/globals.css';

const requestedBody = new URLSearchParams(location.search).get('body');
const BODY_ID = requestedBody === 'planet-oseris-ii' ? requestedBody : 'planet-oseris-vi', TIME = 0;
const KEY = 'planetary-fauna-browser-qa-v3:' + BODY_ID;
const system = GALAXY_SYSTEM_REGISTRY.find(item => item.id === 'system-oseris')!;
const body = system.bodies.find(item => item.id === BODY_ID)!;
const position = planetaryPositionForBodyV1(system.bodies, BODY_ID, TIME)!;
const trace: Array<Record<string, unknown>> = [];
const pending: PlanetaryWriteStateV1 = { pending: null };
let refuseNextWrite = false;
const storage: Storage = {
  get length() { return localStorage.length; }, key: index => localStorage.key(index),
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => {
    if (key === KEY && refuseNextWrite) { refuseNextWrite = false; throw new Error('QA: refused regional primary write'); }
    localStorage.setItem(key, value);
  },
  removeItem: key => localStorage.removeItem(key), clear: () => { throw new Error('The QA host never clears storage.'); },
};
const approachFor = (save: SaveGame): PlanetaryExpeditionApproachV1 => ({ position, aspect: 1,
  selectedShipId: spacePersonalShipV159(save).shipId!, displayedSystemId: system.id });

function initialCampaign(): SaveGame {
  const loaded = loadSaveWithStatus(storage, KEY);
  if (loaded.loaded) return loaded.save;
  let save = defaultSave('2026-12-10T21:40:00.000Z');
  save = { ...save, profile: { ...save.profile, rankId: 'blooded', honor: 250 } };
  // The same real acquisition actions as tests/helpers/ship-receipt-v161.mjs.
  const binding = SHIP_ACQUISITION_BINDING_V89;
  const acquisitionContext = { save, active: true, focused: true, suspended: false,
    ...shipAcquisitionSceneFactsV89(), authority: shipAcquisitionAuthorityV161(save) };
  let acquisition: ShipAcquisitionStateV89 | null = null;
  const act = (action: Parameters<typeof actShipAcquisitionV89>[1]) => {
    const result = actShipAcquisitionV89(acquisition, action, acquisitionContext);
    if (!result.accepted || !result.state) throw new Error(result.message);
    acquisition = result.state;
  };
  const walk = (x: number) => {
    let steps = 0;
    while ((acquisition?.actor.x ?? binding.spawnX) !== x) {
      if (++steps > 400) throw new Error('Ship fixture failed to reach its actual waypoint');
      act({ kind: 'walk', direction: x > (acquisition?.actor.x ?? binding.spawnX) ? 1 : -1 });
    }
  };
  act({ kind: 'intent', option: 'A' }); walk(480); act({ kind: 'inspect-hull' }); walk(792); act({ kind: 'inspect-load' });
  walk(1080); act({ kind: 'test-sas' }); act({ kind: 'align-latch', direction: 1 }); act({ kind: 'align-latch', direction: 1 });
  act({ kind: 'seat-latch' }); act({ kind: 'lock-latch' }); act({ kind: 'test-sas' }); walk(144);
  act({ kind: 'report' }); act({ kind: 'request-rights' }); walk(binding.entryX);
  save = { ...save, shipAcquisitionV89: acquisition };
  const ship = spacePersonalShipV159(save);
  const scanned = actSpaceRoutesV159(createSpaceRoutesV159(save.createdAt), { kind: 'survey-pulse',
    systemId: system.id, flightHull: ship.shipId!, position, aspect: 1 },
  { ownerCreatedAt: save.createdAt, ship, confirmedYear: 2204, elapsedGameMs: TIME });
  if (!scanned.accepted || !scanned.state) throw new Error(scanned.message);
  save = { ...save, spaceRoutesV159: scanned.state, planetaryExpeditionsV1: emptyPlanetaryExpeditionsV3(save.createdAt) };
  const access = planetaryExpeditionAccessV1(save, BODY_ID, approachFor(save), TIME);
  if (!access.allowed) throw new Error('Fixture approach: ' + access.reason);
  const written = writeSaveWithStatus(save, storage, KEY);
  if (!written.persisted || written.failure) throw new Error('Initial regional fixture: ' + written.failure);
  trace.push({ kind: 'fixture-campaign', bloodedStartingFixture: true, realShipReducer: true, realOrbitalSurvey: true });
  return written.save;
}

function App() {
  const [save, setSave] = useState(initialCampaign), latest = useRef(save);
  const [visible, setVisible] = useState(!!save.planetaryExpeditionsV1?.active);
  const [mount, setMount] = useState(0), [message, setMessage] = useState('Campagne de contrôle V3 distincte');
  const commit = (kind: string, candidate: SaveGame & { planetaryExpeditionsV1: PlanetaryExpeditionsV3 }, runId: string) => {
    const outcome = commitPlanetaryWriteV1(pending, runId + ':checkpoint', candidate, {
      ownerCreatedAt: candidate.createdAt, write: next => writeSaveWithStatus(next, storage, KEY),
      reconcile: (attempt, owner) => reconcileSaveWrite(attempt, owner, storage, KEY),
    });
    trace.push({ kind, confirmed: outcome.confirmed, failure: outcome.failure, runId,
      regionId: candidate.planetaryExpeditionsV1?.active?.regionId,
      elapsed: candidate.planetaryExpeditionsV1?.active?.checkpoint?.elapsed,
      checksum: candidate.planetaryExpeditionsV1?.active?.checkpoint?.snapshot.checksum,
      fauna: candidate.planetaryExpeditionsV1?.version === 3 ? candidate.planetaryExpeditionsV1.bodies[BODY_ID]?.regions[BODY_ID + '-region-1']?.fauna : null });
    if (!outcome.confirmed) { setMessage('Écriture refusée ; candidature régionale conservée.'); return false; }
    latest.current = outcome.save; setSave(outcome.save); setMessage('Écriture V3 confirmée et relue.'); return true;
  };
  const begin = (bodyId: string, routeId: 'low' | 'high', at: PlanetaryExpeditionApproachV1, options: PlanetaryDepartureOptionsV2) => {
    const before = latest.current;
    if (!planetaryExpeditionAccessV1(before, bodyId, at, TIME).allowed) return false;
    const result = beginPlanetaryExpeditionV3(before.planetaryExpeditionsV1, before.createdAt,
      { bodyId, routeId, ...options }, { elapsedGameMsAtDeparture: TIME, surfaceConditionsAtDeparture: planetaryDepartureConditionsV1(bodyId, TIME) });
    if (!result.accepted || !result.state.active) { trace.push({ kind: 'begin-rejected', reason: result.message }); return false; }
    if (!commit('begin', { ...before, planetaryExpeditionsV1: result.state }, result.state.active.runId)) return false;
    setVisible(true); return true;
  };
  const checkpoint = (runId: string, payload: HuntPersistencePayload, kind = 'checkpoint') => {
    const before = latest.current;
    const result = checkpointPlanetaryExpeditionV3(before.planetaryExpeditionsV1, before.createdAt, runId, payload);
    if (!result.accepted) { trace.push({ kind, rejected: result.message }); return false; }
    return commit(kind, { ...before, planetaryExpeditionsV1: result.state }, runId);
  };
  const suspend = (runId: string, payload?: HuntPersistencePayload) => {
    if (payload && !checkpoint(runId, payload, 'suspend') || pending.pending) return false;
    trace.push({ kind: 'unmount', runId }); setVisible(false); return true;
  };
  const report = (runId: string, result: MissionResult) => {
    const before = latest.current;
    trace.push({ kind: 'native-report', runId, outcome: result.outcome, elapsed: result.elapsedSeconds,
      encounterReport: result.planetaryEncounterReportV3,
      checkpointElapsed: before.planetaryExpeditionsV1?.active?.checkpoint?.elapsed,
      completed: result.completedObjectiveIds });
    const changed = settlePlanetaryExpeditionV3(before.planetaryExpeditionsV1, before.createdAt, runId, result);
    if (!changed.accepted) { trace.push({ kind: 'report-rejected', reason: changed.message }); return false; }
    if (!commit('report', { ...before, planetaryExpeditionsV1: changed.state }, runId)) return false;
    setVisible(false); return true;
  };
  const reopen = () => {
    const loaded = loadSaveWithStatus(storage, KEY);
    if (!loaded.loaded || !loaded.save.planetaryExpeditionsV1?.active) throw new Error('Saved regional checkpoint not found');
    latest.current = loaded.save; setSave(loaded.save); setMount(value => value + 1); setVisible(true);
  };
  const journal = save.planetaryExpeditionsV1 as PlanetaryExpeditionsV3;
  useEffect(() => { Object.assign(window, { __planetaryFaunaUiQaV3: { key: KEY, save, trace, pending: pending.pending,
    bodyId: BODY_ID, lineOfSight: huntInsertionLineOfSight,
    encounter: planetaryFaunaEncounterV3(BODY_ID, journal.active?.regionId ?? BODY_ID + '-region-1'),
    approach: approachFor(save), access: planetaryExpeditionAccessV1(save, BODY_ID, approachFor(save), TIME),
    refuseNextCheckpoint: () => { refuseNextWrite = true; }, durable: () => localStorage.getItem(KEY),
    level: journal.active ? buildPlanetaryExpeditionLevelV3(journal.active) : null,
    levelErrors: journal.active ? validateHuntCustomLevelV1(buildPlanetaryExpeditionLevelV3(journal.active)) : [] } }); }, [save, journal]);
  return <>
    <main data-planetary-qa-map style={{ maxWidth: 1040, margin: '0 auto', padding: '24px' }}>
      <h1>Faune régionale · hôte de contrôle V3</h1><p role="status">{message}</p>
      <p>Campagne distincte. Le rang initial et les placements géométriques du banc sont des préparations déclarées.
        Les scans, les blessures, les checkpoints et les rapports utilisent les commandes et le stockage réels.</p>
      {!visible && journal.active && <button type="button" onClick={reopen}>Rouvrir la reconnaissance conservée</button>}
      <PlanetaryDestinationDossierV1 body={body} save={save} approach={approachFor(save)} elapsedGameMs={TIME}
        suspended={false} onBegin={begin} />
    </main>
    {visible && journal.active && <PlanetaryExpeditionV1 key={journal.active.runId + ':' + mount} save={save}
      active={journal.active} suspended={false} onCheckpoint={checkpoint} onSuspend={suspend} onReport={report} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
