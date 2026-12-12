/** Isolated browser QA host. The scene, reducers, checkpoint encoder and writer
 * are production modules. Campaign access/travel is outside this fixture. */
import { createRoot } from 'react-dom/client';
import { useRef, useState } from 'react';
import PlanetaryExpeditionV1 from '../../app/game/PlanetaryExpeditionV1';
import { defaultSave, loadSaveWithStatus, writeSaveWithStatus, reconcileSaveWrite } from '../../app/game/save';
import { beginPlanetaryExpeditionV1, checkpointPlanetaryExpeditionV1,
  settlePlanetaryExpeditionV1 } from '../../app/game/systems/planetaryExpeditionV1';
import { commitPlanetaryWriteV1, type PlanetaryWriteStateV1 } from '../../app/game/systems/planetaryPersistenceV1';
import type { HuntPersistencePayload } from '../../app/game/HuntCanvas';
import type { MissionResult, SaveGame } from '../../app/game/types';
import '../../app/globals.css';

const KEY = 'planetary-expedition-browser-qa-v1';
let refuseNextWrite = false;
const storage: Storage = {
  get length() { return localStorage.length; },
  key: index => localStorage.key(index),
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => {
    if (key === KEY && refuseNextWrite) { refuseNextWrite = false; throw new Error('QA: refused primary write'); }
    localStorage.setItem(key, value);
  },
  removeItem: key => localStorage.removeItem(key),
  clear: () => { throw new Error('The QA host never clears storage.'); },
};
const trace: Array<Record<string, unknown>> = [];
const pending: PlanetaryWriteStateV1 = { pending: null };

function initialCampaign(): SaveGame {
  const loaded = loadSaveWithStatus(storage, KEY);
  if (loaded.loaded && loaded.save.planetaryExpeditionsV1?.active) return loaded.save;
  const save = defaultSave('2026-12-10T18:12:34.000Z');
  const departure = beginPlanetaryExpeditionV1(save.planetaryExpeditionsV1, save.createdAt, 'planet-oseris-vi', 'low');
  if (!departure.accepted || !departure.state) throw new Error(departure.message);
  const written = writeSaveWithStatus({ ...save, planetaryExpeditionsV1: departure.state }, storage, KEY);
  if (!written.persisted || written.failure) throw new Error('QA departure: ' + written.failure);
  return written.save;
}

function App() {
  const [save, setSave] = useState(initialCampaign);
  const latest = useRef(save);
  const [visible, setVisible] = useState(true);
  const [mount, setMount] = useState(0);
  const [message, setMessage] = useState('Campagne de contrôle isolée');
  const commit = (kind: string, candidate: SaveGame, runId: string) => {
    const outcome = commitPlanetaryWriteV1(pending, runId + ':checkpoint', candidate, {
      ownerCreatedAt: candidate.createdAt,
      write: next => writeSaveWithStatus(next, storage, KEY),
      reconcile: (attempt, owner) => reconcileSaveWrite(attempt, owner, storage, KEY),
    });
    trace.push({ kind, confirmed: outcome.confirmed, failure: outcome.failure,
      runId, elapsed: candidate.planetaryExpeditionsV1?.active?.checkpoint?.elapsed,
      checksum: candidate.planetaryExpeditionsV1?.active?.checkpoint?.snapshot.checksum });
    if (!outcome.confirmed) { setMessage('Écriture refusée ; la scène conserve sa tentative.'); return false; }
    latest.current = outcome.save; setSave(outcome.save); setMessage('Écriture confirmée et relue.'); return true;
  };
  const checkpoint = (runId: string, payload: HuntPersistencePayload, kind = 'checkpoint') => {
    const before = latest.current;
    const result = checkpointPlanetaryExpeditionV1(before.planetaryExpeditionsV1, before.createdAt, runId, payload);
    if (!result.accepted || !result.state) { trace.push({ kind, rejected: result.message }); return false; }
    return commit(kind, { ...before, planetaryExpeditionsV1: result.state }, runId);
  };
  const suspend = (runId: string, payload?: HuntPersistencePayload) => {
    if (payload && !checkpoint(runId, payload, 'suspend')) return false;
    if (pending.pending) return false;
    trace.push({ kind: 'unmount', runId }); setVisible(false); return true;
  };
  const report = (runId: string, result: MissionResult) => {
    const before = latest.current;
    const change = settlePlanetaryExpeditionV1(before.planetaryExpeditionsV1, before.createdAt, runId, result);
    if (!change.accepted || !change.state) return false;
    if (!commit('report', { ...before, planetaryExpeditionsV1: change.state }, runId)) return false;
    setVisible(false); return true;
  };
  const reopen = () => {
    const loaded = loadSaveWithStatus(storage, KEY);
    if (!loaded.loaded || !loaded.save.planetaryExpeditionsV1?.active) throw new Error('QA active checkpoint not found');
    latest.current = loaded.save; setSave(loaded.save); setMount(value => value + 1); setVisible(true);
  };
  Object.assign(window, { __planetaryUiQa: {
    key: KEY, save: latest.current, trace, pending: pending.pending,
    refuseNextCheckpoint: () => { refuseNextWrite = true; },
    durable: () => localStorage.getItem(KEY),
  } });
  const active = save.planetaryExpeditionsV1?.active;
  return <>
    <main data-planetary-qa-map><h1>Hôte de contrôle de reconnaissance</h1><p>{message}</p>
      {!visible && active && <button type="button" onClick={reopen}>Rouvrir la reconnaissance conservée</button>}
    </main>
    {visible && active && <PlanetaryExpeditionV1 key={active.runId + ':' + mount} save={save} active={active}
      suspended={false} onCheckpoint={checkpoint} onSuspend={suspend} onReport={report} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
