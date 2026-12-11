/** The real Garage and native ledger/serializer, on an isolated QA origin. */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MobilityGarage from '../../app/game/MobilityGarage';
import { actMobility, type MobilityCommand } from '../../app/game/systems/mobility/ledger';
import { writeSaveWithStatus, loadSaveWithStatus } from '../../app/game/save';
import { TRAVERSAL_CHECKPOINT_KEY_V236, type TraversalCheckpointV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import type { SaveGame } from '../../app/game/types';

const prefix = 'qa-utility-work-v263.';
const namespaceKeys = () => Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
  .filter((key): key is string => key !== null && key.startsWith(prefix)).map(key => key.slice(prefix.length));
const disk: Storage = {
  get length() { return namespaceKeys().length; },
  key: (index: number) => namespaceKeys()[index] ?? null,
  clear: () => { for (const key of namespaceKeys()) localStorage.removeItem(prefix + key); },
  getItem: (key: string) => localStorage.getItem(prefix + key),
  setItem: (key: string, value: string) => localStorage.setItem(prefix + key, value),
  removeItem: (key: string) => localStorage.removeItem(prefix + key),
};
type WriterMode = 'native' | 'refuse' | 'uncertain';
interface Seed { save: SaveGame; checkpoint: TraversalCheckpointV236 }
function Fixture({ seed }: { seed: Seed }) {
  const [save, setSave] = useState(() => {
    if (localStorage.getItem(prefix + 'initialized')) return loadSaveWithStatus(disk).save;
    const first = writeSaveWithStatus(seed.save, disk); if (!first.persisted) throw new Error(String(first.failure));
    localStorage.setItem(prefix + 'initialized', 'true'); return first.save;
  });
  const current = useRef(save), mode = useRef<WriterMode>('native'), calls = useRef<{ command: MobilityCommand; mode: WriterMode; accepted: boolean }[]>([]);
  const [suspended, setSuspended] = useState(false), [closed, setClosed] = useState(false);
  const writer = (command: MobilityCommand) => {
    const before = current.current, line = { command: structuredClone(command), mode: mode.current, accepted: false }; calls.current.push(line);
    if (mode.current === 'refuse') return { accepted: false, message: 'Refus contrôlé du comptoir de recette.', state: before.mobilityV1 ?? null };
    if (mode.current === 'uncertain') return { accepted: true, message: 'Accusé incohérent injecté par la recette.', state: before.mobilityV1 ?? null };
    const result = actMobility(before, command); if (!result.accepted || !result.state) return result;
    const persisted = writeSaveWithStatus({ ...before, mobilityV1: result.state,
      profile: { ...before.profile, clanMarks: result.clanMarks } }, disk);
    if (!persisted.persisted) return { accepted: false, message: String(persisted.failure), state: before.mobilityV1 ?? null };
    current.current = persisted.save; setSave(persisted.save); line.accepted = true;
    return { accepted: true, message: result.message, state: persisted.save.mobilityV1 ?? null };
  };
  useEffect(() => {
    const api = {
      read: () => JSON.parse(JSON.stringify({ save: current.current, calls: calls.current })),
      persisted: () => loadSaveWithStatus(disk).save,
      suspend: (value: boolean) => setSuspended(value),
      writerMode: (next: WriterMode) => { mode.current = next; },
      checkpoint: (present: boolean, event = true) => {
        if (present) localStorage.setItem(TRAVERSAL_CHECKPOINT_KEY_V236, JSON.stringify(seed.checkpoint));
        else localStorage.removeItem(TRAVERSAL_CHECKPOINT_KEY_V236);
        if (event) window.dispatchEvent(new StorageEvent('storage', { key: TRAVERSAL_CHECKPOINT_KEY_V236 }));
      },
      checkpointBytes: () => localStorage.getItem(TRAVERSAL_CHECKPOINT_KEY_V236),
    };
    Object.assign(window, { utilityWorkUiV263: api });
  }, [seed]);
  return <main style={{ background: '#101b16', color: '#e9e5d5', minHeight: '100vh', padding: 18, font: '14px system-ui' }}>
    <h1>V263 · recette du vrai comptoir</h1>
    <p>Campagne isolée, registre et écriture natifs. Aucune sauvegarde personnelle utilisée.</p>
    {closed ? <p data-qa-garage-closed>Comptoir quitté.</p> : <MobilityGarage save={save} suspended={suspended} onCommand={writer} onClose={() => setClosed(true)} />}
  </main>;
}
if (!location.pathname.startsWith('/qa-utility-work-v263/')) throw new Error('This fixture requires its isolated QA path.');
fetch('/seed.json').then(response => response.json()).then((seed: Seed) => {
  createRoot(document.getElementById('root')!).render(<Fixture seed={seed} />);
}).catch(error => { document.getElementById('root')!.textContent = String(error); throw error; });
