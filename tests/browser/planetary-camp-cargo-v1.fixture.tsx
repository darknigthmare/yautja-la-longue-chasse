/** Isolated production dossier, regional scene and campaign writer.
 * Rank, unlocked Wolf equipment and a coherent historical camp are declared QA
 * preparation. After departure, no actor, objective, cargo or checkpoint is
 * injected: the browser must walk, pause and use the real controls. */
import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import PlanetaryExpeditionV1, { PlanetaryDestinationDossierV1,
  type PlanetaryDepartureOptionsV2 } from '../../app/game/PlanetaryExpeditionV1';
import { defaultSave, loadSaveWithStatus, writeSaveWithStatus, reconcileSaveWrite } from '../../app/game/save';
import { campaignFieldSupplyStateV3 } from '../../app/game/fieldSupplyCampaignV3';
import { beginPlanetaryExpeditionV3, buildPlanetaryExpeditionLevelV3, checkpointPlanetaryExpeditionV3,
  emptyPlanetaryExpeditionsV3, normalizePlanetaryExpeditionsV3, planetaryRegionProgressV3,
  settlePlanetaryExpeditionV3, type PlanetaryExpeditionsV3 } from '../../app/game/systems/planetaryExpeditionV3';
import { planetaryRegionsV2, planetaryRegionSiteV2 } from '../../app/game/systems/planetaryRegionsV2';
import { planetaryCampCargoAccessV1, preparePlanetaryCampCargoDepartureV1,
  settlePlanetaryCampCargoV1, transferPlanetaryCampCargoV1,
  type PlanetaryCampCargoCommandV1 } from '../../app/game/systems/planetaryCampCargoV1';
import { commitPlanetaryWriteV1, type PlanetaryWriteStateV1 } from '../../app/game/systems/planetaryPersistenceV1';
import { planetaryExpeditionAccessV1, planetaryDepartureConditionsV1,
  type PlanetaryExpeditionApproachV1 } from '../../app/game/systems/planetaryCampaignV1';
import { planetaryPositionForBodyV1 } from '../../app/game/systems/planetaryOrbitV1';
import { actShipAcquisitionV89, shipAcquisitionSceneFactsV89, SHIP_ACQUISITION_BINDING_V89,
  type ShipAcquisitionStateV89 } from '../../app/game/systems/shipAcquisitionV89';
import { shipAcquisitionAuthorityV161 } from '../../app/game/systems/shipReceiptV161';
import { actSpaceRoutesV159, createSpaceRoutesV159, spacePersonalShipV159 } from '../../app/game/systems/spaceRoutesV159';
import { GALAXY_SYSTEM_REGISTRY } from '../../app/game/galaxyRegistry';
import { validateHuntCustomLevelV1 } from '../../app/game/systems/huntCustomLevelV1';
import type { HuntPersistencePayload } from '../../app/game/HuntCanvas';
import type { MissionResult, SaveGame } from '../../app/game/types';
import '../../app/globals.css';

const BODY_ID = 'planet-oseris-vi', REGION_ID = BODY_ID + '-region-1', TIME = 0;
const KEY = 'planetary-camp-cargo-browser-qa-v1';
const system = GALAXY_SYSTEM_REGISTRY.find(item => item.id === 'system-oseris')!;
const body = system.bodies.find(item => item.id === BODY_ID)!;
const position = planetaryPositionForBodyV1(system.bodies, BODY_ID, TIME)!;
const trace: Array<Record<string, unknown>> = [];
const pending: PlanetaryWriteStateV1 = { pending: null };
type Fault = 'before-write' | 'after-readback';
let fault: Fault | null = null, unreadable = false, primaryWrites = 0;
const storage: Storage = {
  get length() { return localStorage.length; }, key: index => localStorage.key(index),
  getItem: key => {
    if (key === KEY && unreadable) throw new Error('QA: primary readback is unavailable after the write');
    return localStorage.getItem(key);
  },
  setItem: (key, value) => {
    if (key === KEY && fault === 'before-write') {
      fault = null; trace.push({ kind: 'storage-fault', mode: 'before-write', primaryWrites });
      throw new Error('QA: refused before primary write');
    }
    localStorage.setItem(key, value);
    if (key === KEY) {
      primaryWrites++;
      if (fault === 'after-readback') {
        fault = null; unreadable = true;
        trace.push({ kind: 'storage-fault', mode: 'after-readback', primaryWrites });
      }
    }
  },
  removeItem: key => localStorage.removeItem(key),
  clear: () => { throw new Error('The isolated QA host never clears storage.'); },
};
const approachFor = (save: SaveGame): PlanetaryExpeditionApproachV1 => ({ position, aspect: 1,
  selectedShipId: spacePersonalShipV159(save).shipId!, displayedSystemId: system.id });

function initialCampaign(): SaveGame {
  const loaded = loadSaveWithStatus(storage, KEY);
  if (loaded.loaded) return loaded.save;
  if (localStorage.getItem(KEY) !== null) throw new Error('Existing QA save could not be loaded; it was preserved.');
  let save = defaultSave('2026-12-11T09:00:00.000Z');
  save = { ...save, profile: { ...save.profile, rankId: 'blooded', honor: 250 },
    inventory: { ...save.inventory,
      unlockedGearIds: [...new Set([...save.inventory.unlockedGearIds, 'wolf-trace-syringe' as const, 'wolf-cleaner' as const])],
      gearUpgrades: { ...save.inventory.gearUpgrades, 'wolf-trace-syringe': 0, 'wolf-cleaner': 0 } } };
  // Only ownership is an explicit fixture. The real one-time stock initializer
  // supplies the quantities; these gadgets are deliberately not equipped.
  const stock = campaignFieldSupplyStateV3(save);
  if (!stock.ok || !stock.state) throw new Error(stock.message);
  save = { ...save, fieldSupplyV3: stock.state };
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
  act({ kind: 'intent', option: 'A' }); walk(480); act({ kind: 'inspect-hull' });
  walk(792); act({ kind: 'inspect-load' }); walk(1080); act({ kind: 'test-sas' });
  act({ kind: 'align-latch', direction: 1 }); act({ kind: 'align-latch', direction: 1 });
  act({ kind: 'seat-latch' }); act({ kind: 'lock-latch' }); act({ kind: 'test-sas' });
  walk(144); act({ kind: 'report' }); act({ kind: 'request-rights' }); walk(binding.entryX);
  save = { ...save, shipAcquisitionV89: acquisition };
  const ship = spacePersonalShipV159(save);
  const scanned = actSpaceRoutesV159(createSpaceRoutesV159(save.createdAt), { kind: 'survey-pulse',
    systemId: system.id, flightHull: ship.shipId!, position, aspect: 1 },
  { ownerCreatedAt: save.createdAt, ship, confirmedYear: 2204, elapsedGameMs: TIME });
  if (!scanned.accepted || !scanned.state) throw new Error(scanned.message);
  // A pre-existing, coherently normalized camp isolates the new cargo boundary.
  // This is not a claim that the browser acquired a kit or extracted a cache.
  const historic = emptyPlanetaryExpeditionsV3(save.createdAt);
  historic.bodies[BODY_ID] = { bodyId: BODY_ID, claimedCacheRegionIds: [REGION_ID],
    regions: Object.fromEntries(planetaryRegionsV2(BODY_ID).map(region =>
      [region.id, planetaryRegionProgressV3(undefined, region.id)])) };
  historic.bodies[BODY_ID].regions[REGION_ID] = {
    ...historic.bodies[BODY_ID].regions[REGION_ID], visited: true, campEstablished: true,
    visits: 1, extractions: 1, environmentSeconds: 30, lastOutcome: 'success', completedRouteIds: ['low'],
    discoveredSiteIds: ['insertion', 'camp', 'low-evidence', 'landmark', 'cache', 'return', 'extraction']
      .map(suffix => planetaryRegionSiteV2(REGION_ID, suffix)),
  };
  const journal = normalizePlanetaryExpeditionsV3(historic, save.createdAt);
  if (!journal) throw new Error('Historical camp fixture failed production normalization');
  save = { ...save, spaceRoutesV159: scanned.state, planetaryExpeditionsV1: journal };
  const access = planetaryExpeditionAccessV1(save, BODY_ID, approachFor(save), TIME);
  if (!access.allowed) throw new Error('Fixture approach: ' + access.reason);
  const written = writeSaveWithStatus(save, storage, KEY);
  if (!written.persisted || written.failure) throw new Error('Initial camp fixture: ' + written.failure);
  trace.push({ kind: 'fixture-campaign', bloodedStartingFixture: true, unlockedWolfGearFixture: true,
    historicalCampFixture: true, historicalCacheFixture: true, realShipReducer: true,
    realOrbitalSurvey: true, realStockInitializer: true, stock: written.save.fieldSupplyV3?.supplies });
  return written.save;
}

function App() {
  const [save, setSave] = useState(initialCampaign), latest = useRef(save);
  const [visible, setVisible] = useState(!!save.planetaryExpeditionsV1?.active);
  const [mount, setMount] = useState(0), [message, setMessage] = useState('Camp et stock initiaux déclarés comme préparation de contrôle.');
  const rollbackBase = useRef<Pick<SaveGame, 'planetaryCampCargoV1' | 'fieldSupplyV3'> | null>(null);
  const commit = (kind: string, key: string, candidate: SaveGame) => {
    const writesBefore = primaryWrites;
    const outcome = commitPlanetaryWriteV1(pending, key, candidate, {
      ownerCreatedAt: candidate.createdAt, write: next => writeSaveWithStatus(next, storage, KEY),
      reconcile: (attempt, owner) => reconcileSaveWrite(attempt, owner, storage, KEY),
    });
    trace.push({ kind, key, confirmed: outcome.confirmed, failure: outcome.failure,
      candidateRevision: candidate.planetaryCampCargoV1?.revision,
      runId: candidate.planetaryExpeditionsV1?.active?.runId,
      checkpointElapsed: candidate.planetaryExpeditionsV1?.active?.checkpoint?.elapsed,
      writesBefore, primaryWrites });
    if (!outcome.confirmed) { setMessage('Écriture refusée ; la candidature exacte reste conservée.'); return false; }
    if (kind === 'cargo') rollbackBase.current = { planetaryCampCargoV1: latest.current.planetaryCampCargoV1,
      fieldSupplyV3: latest.current.fieldSupplyV3 };
    latest.current = outcome.save; setSave(outcome.save);
    setMessage('Écriture confirmée et relue.'); return true;
  };
  const begin = (bodyId: string, routeId: 'low' | 'high', at: PlanetaryExpeditionApproachV1, options: PlanetaryDepartureOptionsV2) => {
    const before = latest.current;
    if (!planetaryExpeditionAccessV1(before, bodyId, at, TIME).allowed) return false;
    const { campCargo, ...regionalOptions } = options;
    const result = beginPlanetaryExpeditionV3(before.planetaryExpeditionsV1, before.createdAt,
      { bodyId, routeId, ...regionalOptions }, { elapsedGameMsAtDeparture: TIME,
        surfaceConditionsAtDeparture: planetaryDepartureConditionsV1(bodyId, TIME) });
    if (!result.accepted || !result.state.active) { trace.push({ kind: 'begin-rejected', reason: result.message }); return false; }
    const prepared = preparePlanetaryCampCargoDepartureV1(before, result.state, campCargo);
    if (!prepared.accepted) { trace.push({ kind: 'cargo-departure-rejected', reason: prepared.message }); return false; }
    if (!commit('begin', 'begin:' + result.state.active.runId, prepared.save)) return false;
    setVisible(true); return true;
  };
  const checkpoint = (runId: string, payload: HuntPersistencePayload, kind = 'checkpoint') => {
    const before = latest.current;
    const result = checkpointPlanetaryExpeditionV3(before.planetaryExpeditionsV1, before.createdAt, runId, payload);
    if (!result.accepted) { trace.push({ kind, rejected: result.message }); return false; }
    return commit(kind, 'checkpoint:' + runId, { ...before, planetaryExpeditionsV1: result.state });
  };
  const suspend = (runId: string, payload?: HuntPersistencePayload) => {
    if (payload && !checkpoint(runId, payload, 'suspend') || pending.pending) return false;
    trace.push({ kind: 'unmount', runId }); setVisible(false); return true;
  };
  const report = (runId: string, result: MissionResult) => {
    const before = latest.current;
    trace.push({ kind: 'native-report', runId, outcome: result.outcome, elapsed: result.elapsedSeconds,
      completed: result.completedObjectiveIds });
    const changed = settlePlanetaryExpeditionV3(before.planetaryExpeditionsV1, before.createdAt, runId, result);
    if (!changed.accepted) { trace.push({ kind: 'report-rejected', reason: changed.message }); return false; }
    const settled = settlePlanetaryCampCargoV1(before, changed.state, result);
    if (!settled.accepted) { trace.push({ kind: 'cargo-return-rejected', reason: settled.message }); return false; }
    if (!commit('report', 'report:' + runId, settled.save)) return false;
    setVisible(false); return true;
  };
  const transfer = (command: PlanetaryCampCargoCommandV1) => {
    trace.push({ kind: 'cargo-command', command: structuredClone(command) });
    const changed = transferPlanetaryCampCargoV1(latest.current, command);
    if (!changed.accepted) { trace.push({ kind: 'cargo-rejected', reason: changed.message }); return false; }
    const key = ['cargo', command.runId, command.expectedRevision, command.direction, command.gearId, command.quantity].join(':');
    return commit('cargo', key, changed.save);
  };
  const reopen = () => {
    const loaded = loadSaveWithStatus(storage, KEY);
    if (!loaded.loaded || !loaded.save.planetaryExpeditionsV1?.active) throw new Error('Saved regional checkpoint not found');
    latest.current = loaded.save; setSave(loaded.save); setMount(value => value + 1); setVisible(true);
  };
  const journal = save.planetaryExpeditionsV1 as PlanetaryExpeditionsV3;
  useEffect(() => {
    Object.assign(window, { __planetaryCampCargoQaV1: {
      key: KEY, bodyId: BODY_ID, regionId: REGION_ID, trace,
      snapshot: () => {
        const current = latest.current, active = current.planetaryExpeditionsV1?.active;
        return { owner: current.createdAt, cargo: current.planetaryCampCargoV1 ?? null,
          central: current.fieldSupplyV3?.supplies ?? null, centralRevision: current.fieldSupplyV3?.revision,
          access: planetaryCampCargoAccessV1(current), journal: current.planetaryExpeditionsV1,
          levelErrors: active && 'encounterVersion' in active && active.encounterVersion === 3
            ? validateHuntCustomLevelV1(buildPlanetaryExpeditionLevelV3(active)) : [],
          primaryWrites, unreadable, pendingKey: pending.pending?.key ?? null };
      },
      // Direct read is observation only, bypassing the deliberate readback fault.
      durable: () => localStorage.getItem(KEY),
      pending: () => pending.pending ? { key: pending.pending.key,
        candidate: JSON.stringify(pending.pending.candidate), failure: pending.pending.attempt.failure } : null,
      refuseNextWrite: (mode: Fault) => {
        if (fault || unreadable || pending.pending) throw new Error('A write is already pending');
        if (mode !== 'before-write' && mode !== 'after-readback') throw new Error('Unknown storage fault');
        fault = mode;
      },
      allowReadback: () => { unreadable = false; },
      rollbackProbe: () => {
        if (!rollbackBase.current || pending.pending) throw new Error('No confirmed transfer is available for rollback probe');
        const bytes = localStorage.getItem(KEY), writesBefore = primaryWrites;
        const result = writeSaveWithStatus({ ...latest.current, ...rollbackBase.current }, storage, KEY);
        const observation = { persisted: result.persisted, failure: result.failure,
          bytesUnchanged: localStorage.getItem(KEY) === bytes, writesBefore, primaryWrites };
        trace.push({ kind: 'rollback-probe', ...observation }); return observation;
      },
    } });
  });
  return <>
    <main data-planetary-qa-map style={{ maxWidth: 1040, margin: '0 auto', padding: '24px' }}>
      <h1>Chargement scellé des camps · contrôle navigateur</h1><p role="status">{message}</p>
      <p>Campagne de contrôle distincte : rang, équipement débloqué, camp historique et cache déjà rapportée sont des
        préparations déclarées. Les stocks viennent du registre de consommables. Les déplacements, transferts,
        sauvegardes et abandons utilisent ensuite les commandes réelles.</p>
      {!visible && journal.active && <button type="button" onClick={reopen}>Rouvrir la reconnaissance conservée</button>}
      <PlanetaryDestinationDossierV1 body={body} save={save} approach={approachFor(save)} elapsedGameMs={TIME}
        suspended={false} onBegin={begin} />
    </main>
    {visible && journal.active && <PlanetaryExpeditionV1 key={journal.active.runId + ':' + mount} save={save}
      active={journal.active} suspended={false} onCheckpoint={checkpoint} onSuspend={suspend}
      onReport={report} onCampTransfer={transfer} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
