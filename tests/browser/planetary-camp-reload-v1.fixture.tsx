/** Isolated production scene and writer. The recipe supplies one declared,
 * native-format checkpoint with owned, equipped and partly used Wolf tools.
 * All browser actions after that precondition use the production controls. */
import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import PlanetaryExpeditionV1 from '../../app/game/PlanetaryExpeditionV1';
import { loadSaveWithStatus, parseSaveImport, reconcileSaveWrite, writeSaveWithStatus } from '../../app/game/save';
import { buildPlanetaryExpeditionLevelV3, checkpointPlanetaryExpeditionV3, settlePlanetaryExpeditionV3,
  type PlanetaryExpeditionsV3 } from '../../app/game/systems/planetaryExpeditionV3';
import { planetaryCampCargoAccessV1, planetaryCampReloadAccessV1, settlePlanetaryCampCargoV1,
  transferPlanetaryCampCargoV1, type PlanetaryCampCargoCommandV1 } from '../../app/game/systems/planetaryCampCargoV1';
import { commitPlanetaryWriteV1, type PlanetaryWriteStateV1 } from '../../app/game/systems/planetaryPersistenceV1';
import { validateHuntCustomLevelV1 } from '../../app/game/systems/huntCustomLevelV1';
import type { HuntPersistencePayload } from '../../app/game/HuntCanvas';
import type { MissionResult, SaveGame } from '../../app/game/types';
import '../../app/globals.css';

const KEY = 'planetary-camp-reload-browser-qa-v1';
const trace: Array<Record<string, unknown>> = [];
const pending: PlanetaryWriteStateV1 = { pending: null };
type Fault = 'before-write' | 'after-readback';
let fault: Fault | null = null, unreadable = false, primaryWrites = 0;
const storage: Storage = {
  get length() { return localStorage.length; }, key: index => localStorage.key(index),
  getItem: key => {
    if (key === KEY && unreadable) throw new Error('QA: primary readback unavailable after successful write');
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

function initialCampaign(): SaveGame {
  const loaded = loadSaveWithStatus(storage, KEY);
  if (loaded.loaded) return loaded.save;
  if (localStorage.getItem(KEY) !== null) throw new Error('Existing QA save could not be loaded; preserved.');
  const prepared = document.getElementById('declared-native-precondition')?.textContent;
  if (!prepared) throw new Error('The declared native checkpoint is missing');
  const parsed = parseSaveImport(prepared);
  if (!parsed.save) throw new Error('Invalid native fixture: ' + parsed.failure);
  const written = writeSaveWithStatus(parsed.save, storage, KEY);
  if (!written.persisted || written.failure) throw new Error('Native fixture write failed: ' + written.failure);
  trace.push({ kind: 'declared-precondition', description: 'Existing camp, owned Wolf tools equipped, partly used charges before browser entry; no claim that their earlier use was played.' });
  return written.save;
}

function App() {
  const [save, setSave] = useState(initialCampaign), latest = useRef(save);
  const [visible, setVisible] = useState(true), [mount, setMount] = useState(0);
  const [message, setMessage] = useState('Point de reprise et outils entamés déclarés comme préparation du contrôle.');
  const commit = (kind: string, key: string, candidate: SaveGame) => {
    const writesBefore = primaryWrites;
    const result = commitPlanetaryWriteV1(pending, key, candidate, {
      ownerCreatedAt: candidate.createdAt, write: next => writeSaveWithStatus(next, storage, KEY),
      reconcile: (attempt, owner) => reconcileSaveWrite(attempt, owner, storage, KEY),
    });
    trace.push({ kind, key, confirmed: result.confirmed, failure: result.failure,
      candidateRevision: candidate.planetaryCampCargoV1?.revision,
      checkpointElapsed: candidate.planetaryExpeditionsV1?.active?.checkpoint?.elapsed,
      writesBefore, primaryWrites });
    if (!result.confirmed) { setMessage('Écriture en attente de confirmation.'); return false; }
    latest.current = result.save; setSave(result.save); setMessage('Écriture confirmée et relue.'); return true;
  };
  const checkpoint = (runId: string, payload: HuntPersistencePayload, kind = 'checkpoint') => {
    const before = latest.current;
    const changed = checkpointPlanetaryExpeditionV3(before.planetaryExpeditionsV1, before.createdAt, runId, payload);
    if (!changed.accepted) { trace.push({ kind, rejected: changed.message }); return false; }
    return commit(kind, 'checkpoint:' + runId, { ...before, planetaryExpeditionsV1: changed.state });
  };
  const suspend = (runId: string, payload?: HuntPersistencePayload) => {
    if (payload && !checkpoint(runId, payload, 'suspend') || pending.pending) return false;
    setVisible(false); return true;
  };
  const transfer = (command: PlanetaryCampCargoCommandV1) => {
    const key = ['camp', command.runId, command.expectedRevision, command.direction, command.gearId, command.quantity].join(':');
    trace.push({ kind: 'camp-command', command: structuredClone(command) });
    if (pending.pending) return pending.pending.key === key && commit('camp', key, pending.pending.candidate);
    const changed = transferPlanetaryCampCargoV1(latest.current, command);
    if (!changed.accepted) { trace.push({ kind: 'camp-rejected', reason: changed.message }); return false; }
    return commit('camp', key, changed.save);
  };
  const report = (runId: string, result: MissionResult) => {
    const before = latest.current;
    const changed = settlePlanetaryExpeditionV3(before.planetaryExpeditionsV1, before.createdAt, runId, result);
    if (!changed.accepted) { trace.push({ kind: 'report-rejected', reason: changed.message }); return false; }
    const cargo = settlePlanetaryCampCargoV1(before, changed.state, result);
    if (!cargo.accepted || !commit('report', 'report:' + runId, cargo.save)) return false;
    setVisible(false); return true;
  };
  const reopen = () => {
    const loaded = loadSaveWithStatus(storage, KEY);
    if (!loaded.loaded || !loaded.save.planetaryExpeditionsV1?.active) throw new Error('Native checkpoint missing');
    latest.current = loaded.save; setSave(loaded.save); setMount(value => value + 1); setVisible(true);
  };
  useEffect(() => {
    Object.assign(window, { __planetaryCampReloadQaV1: {
      key: KEY, trace,
      snapshot: () => {
        const current = latest.current, active = current.planetaryExpeditionsV1?.active;
        return { owner: current.createdAt, cargo: current.planetaryCampCargoV1 ?? null,
          central: current.fieldSupplyV3?.supplies ?? null, centralRevision: current.fieldSupplyV3?.revision,
          journal: current.planetaryExpeditionsV1, access: planetaryCampCargoAccessV1(current),
          reload: planetaryCampReloadAccessV1(current),
          levelErrors: active && 'encounterVersion' in active && active.encounterVersion === 3 ? validateHuntCustomLevelV1(buildPlanetaryExpeditionLevelV3(active)) : [],
          primaryWrites, pendingKey: pending.pending?.key ?? null, unreadable };
      },
      durable: () => localStorage.getItem(KEY),
      pending: () => pending.pending ? { key: pending.pending.key, candidate: JSON.stringify(pending.pending.candidate),
        failure: pending.pending.attempt.failure } : null,
      refuseNextWrite: (mode: Fault) => {
        if (fault || unreadable || pending.pending) throw new Error('A write is already pending');
        if (mode !== 'before-write' && mode !== 'after-readback') throw new Error('Unknown fault');
        fault = mode;
      },
      allowReadback: () => { unreadable = false; },
    } });
  });
  const journal = save.planetaryExpeditionsV1 as PlanetaryExpeditionsV3;
  return <>
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: 24 }}>
      <h1>Recharge Wolf au camp · contrôle navigateur</h1><p role="status">{message}</p>
      <p>Préconditions déclarées : camp établi, outils Wolf possédés et équipés, charges déjà entamées dans un point
        de reprise natif. Leur consommation antérieure n’est pas jouée dans cette recette. Après l’entrée, les
        déplacements, transferts, recharges et sauvegardes passent par les commandes réelles.</p>
      {!visible && journal.active && <button type="button" onClick={reopen}>Rouvrir la reconnaissance conservée</button>}
    </main>
    {visible && journal.active && <PlanetaryExpeditionV1 key={journal.active.runId + ':' + mount}
      save={save} active={journal.active} suspended={false} onCheckpoint={checkpoint} onSuspend={suspend}
      onCampTransfer={transfer} onReport={report} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
