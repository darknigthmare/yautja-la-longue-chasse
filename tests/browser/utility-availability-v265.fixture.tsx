/** Actual Garage and native campaign serializer on an isolated QA origin. */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MobilityGarage from '../../app/game/MobilityGarage';
import { actMobility, type MobilityCommand } from '../../app/game/systems/mobility/ledger';
import { writeSaveWithStatus, loadSaveWithStatus } from '../../app/game/save';
import { TRAVERSAL_CHECKPOINT_KEY_V236, type TraversalCheckpointV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import type { SaveGame } from '../../app/game/types';

const prefix = 'qa-utility-availability-v265.';
const disk: Storage = { getItem: (key: string) => localStorage.getItem(prefix + key),
  setItem: (key: string, value: string) => localStorage.setItem(prefix + key, value),
  removeItem: (key: string) => localStorage.removeItem(prefix + key),
  get length() { return Object.keys(localStorage).filter(key => key.startsWith(prefix)).length; },
  key: (index: number) => Object.keys(localStorage).filter(key => key.startsWith(prefix))[index >>> 0]?.slice(prefix.length) ?? null,
  clear: () => { for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key); } };
interface Seed { save: SaveGame; checkpoint: TraversalCheckpointV236 }
function Fixture({ seed }: { seed: Seed }) {
  const [save, setSave] = useState(() => {
    if (localStorage.getItem(prefix + 'initialized')) return loadSaveWithStatus(disk).save;
    const first = writeSaveWithStatus(seed.save, disk); if (!first.persisted) throw new Error(String(first.failure));
    localStorage.setItem(prefix + 'initialized', 'true'); return first.save;
  });
  const current = useRef(save), calls = useRef<{ command: MobilityCommand; accepted: boolean }[]>([]);
  const [suspended, setSuspended] = useState(false), [closed, setClosed] = useState(false);
  const unexpectedTravel = (): never => { throw new Error('This Garage recipe does not perform an open-world journey.'); };
  const writer = (command: MobilityCommand) => {
    const before = current.current, line = { command: structuredClone(command), accepted: false }; calls.current.push(line);
    const result = actMobility(before, command); if (!result.accepted || !result.state) return result;
    const persisted = writeSaveWithStatus({ ...before, mobilityV1: result.state,
      profile: { ...before.profile, clanMarks: result.clanMarks } }, disk);
    if (!persisted.persisted) return { accepted: false, message: String(persisted.failure), state: before.mobilityV1 ?? null };
    current.current = persisted.save; setSave(persisted.save); line.accepted = true;
    return { accepted: true, message: result.message, state: persisted.save.mobilityV1 ?? null };
  };
  useEffect(() => {
    Object.assign(window, { utilityAvailabilityUiV265: {
      read: () => JSON.parse(JSON.stringify({ save: current.current, calls: calls.current })),
      persisted: () => loadSaveWithStatus(disk).save,
      persistedBytes: () => Object.keys(localStorage).filter(key => key.startsWith(prefix)).sort()
        .map(key => [key, localStorage.getItem(key)]),
      suspend: (value: boolean) => setSuspended(value),
      checkpoint: (present: boolean, event = true) => {
        if (present) localStorage.setItem(TRAVERSAL_CHECKPOINT_KEY_V236, JSON.stringify(seed.checkpoint));
        else localStorage.removeItem(TRAVERSAL_CHECKPOINT_KEY_V236);
        if (event) window.dispatchEvent(new StorageEvent('storage', { key: TRAVERSAL_CHECKPOINT_KEY_V236 }));
      },
      checkpointBytes: () => localStorage.getItem(TRAVERSAL_CHECKPOINT_KEY_V236),
    } });
  }, [seed]);
  return <main style={{ background: '#101b16', color: '#e9e5d5', minHeight: '100vh', padding: 18, font: '14px system-ui' }}>
    <h1>V265 · disponibilité des utilitaires au comptoir</h1>
    <p>Campagne isolée, commandes et sauvegarde natives.</p>
    {closed ? <p data-qa-garage-closed>Comptoir quitté.</p> : <MobilityGarage save={save} suspended={suspended}
      openWorld={{ companions: [], expeditions: save.homeworld.expeditions,
        onEnterRegion: unexpectedTravel, onWildsReport: unexpectedTravel }}
      onCommand={writer} onClose={() => setClosed(true)} />}
  </main>;
}
if (!location.pathname.startsWith('/qa-utility-availability-v265/')) throw new Error('This fixture requires its isolated QA path.');
fetch('/seed.json' + location.search).then(response => response.json()).then((seed: Seed) => {
  createRoot(document.getElementById('root')!).render(<Fixture seed={seed} />);
}).catch(error => { document.getElementById('root')!.textContent = String(error); throw error; });
