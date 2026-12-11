/** Real Garage and native reducer/save/reconciliation on an isolated QA origin.
 * This composes the same persistence APIs as GameClient; it is not GameClient. */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MobilityGarage from '../../app/game/MobilityGarage';
import { actMobility, mobilityServiceQuote, type MobilityCommand } from '../../app/game/systems/mobility/ledger';
import { writeSaveWithStatus, loadSaveWithStatus, reconcileSaveWrite, SAVE_STORAGE_KEY,
  type SaveWriteResult } from '../../app/game/save';
import { TRAVERSAL_CHECKPOINT_KEY_V236, type TraversalCheckpointV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import type { SaveGame } from '../../app/game/types';

const prefix = 'qa-utility-maintenance-v266.';
type Fault = '' | 'before-primary' | 'after-primary';
let fault: Fault = '', primaryAttempts = 0, appliedPrimaryWrites = 0;
function makeDisk(injectFaults: boolean): Storage {
  return {
    getItem: key => localStorage.getItem(prefix + key),
    setItem(key, value) {
      if (injectFaults && key === SAVE_STORAGE_KEY) {
        primaryAttempts++;
        if (fault === 'before-primary') throw new DOMException('QA primary quota', 'QuotaExceededError');
        localStorage.setItem(prefix + key, value); appliedPrimaryWrites++;
        if (fault === 'after-primary') throw new DOMException('QA acknowledgement lost', 'QuotaExceededError');
      } else localStorage.setItem(prefix + key, value);
    },
    removeItem: key => localStorage.removeItem(prefix + key),
    get length() { return Object.keys(localStorage).filter(key => key.startsWith(prefix)).length; },
    key: index => Object.keys(localStorage).filter(key => key.startsWith(prefix))[index >>> 0]?.slice(prefix.length) ?? null,
    clear: () => { for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key); },
  };
}
const disk = makeDisk(true);
interface Seed { save: SaveGame; checkpoint: TraversalCheckpointV236 }
function Fixture({ seed }: { seed: Seed }) {
  const [save, setSave] = useState(() => {
    if (localStorage.getItem(prefix + 'initialized')) return loadSaveWithStatus(disk).save;
    const first = writeSaveWithStatus(seed.save, disk); if (!first.persisted) throw new Error(String(first.failure));
    localStorage.setItem(prefix + 'initialized', 'true'); return first.save;
  });
  const current = useRef(save), calls = useRef<{ command: MobilityCommand; accepted: boolean; message?: string }[]>([]);
  const pendingWrite = useRef<{ attempt: SaveWriteResult; command: string } | null>(null);
  const [suspended, setSuspended] = useState(false);
  const unexpectedTravel = (): never => { throw new Error('This counter recipe does not play an open-world journey.'); };
  const writer = (command: MobilityCommand) => {
    const before = current.current, line: typeof calls.current[number] = { command: structuredClone(command), accepted: false };
    calls.current.push(line);
    const result = actMobility(before, command);
    if (!result.accepted || !result.state) { line.message = result.message; return result; }
    const pending = pendingWrite.current;
    if (pending) {
      const recovered = reconcileSaveWrite(pending.attempt, before.createdAt, disk);
      if (recovered.status === 'refused') {
        line.message = recovered.failure;
        return { accepted: false, message: recovered.failure, state: before.mobilityV1 ?? null };
      }
      pendingWrite.current = null;
      if (recovered.status === 'confirmed') {
        current.current = recovered.save; setSave(recovered.save);
        line.accepted = pending.command === JSON.stringify(command);
        line.message = line.accepted ? 'Sauvegarde précédente confirmée sans second paiement.' : 'Campagne actualisée ; relis le devis.';
        return { accepted: line.accepted, message: line.message, state: recovered.save.mobilityV1 ?? null };
      }
    }
    const persisted = writeSaveWithStatus({ ...before, mobilityV1: result.state,
      profile: { ...before.profile, clanMarks: result.clanMarks } }, disk);
    if (!persisted.persisted) {
      if (persisted.failure === 'write-failed') pendingWrite.current = { attempt: persisted, command: JSON.stringify(command) };
      line.message = String(persisted.failure);
      return { accepted: false, message: line.message, state: before.mobilityV1 ?? null };
    }
    current.current = persisted.save; setSave(persisted.save); line.accepted = true; line.message = result.message;
    return { accepted: true, message: result.message, state: persisted.save.mobilityV1 ?? null };
  };
  useEffect(() => {
    Object.assign(window, { utilityMaintenanceUiV266: {
      read: () => JSON.parse(JSON.stringify({ save: current.current, calls: calls.current, primaryAttempts, appliedPrimaryWrites })),
      raw: () => localStorage.getItem(prefix + SAVE_STORAGE_KEY),
      fault: (value: Fault) => { fault = value; },
      suspend: (value: boolean) => setSuspended(value),
      checkpoint: (present: boolean, event = true) => {
        if (present) localStorage.setItem(TRAVERSAL_CHECKPOINT_KEY_V236, JSON.stringify(seed.checkpoint));
        else localStorage.removeItem(TRAVERSAL_CHECKPOINT_KEY_V236);
        if (event) window.dispatchEvent(new StorageEvent('storage', { key: TRAVERSAL_CHECKPOINT_KEY_V236 }));
      },
      checkpointBytes: () => localStorage.getItem(TRAVERSAL_CHECKPOINT_KEY_V236),
      externalRecharge: () => {
        // A separate Storage identity represents another campaign tab. The
        // live Garage intentionally keeps its older snapshot until reloaded.
        const externalDisk = makeDisk(false), loaded = loadSaveWithStatus(externalDisk);
        if (!loaded.loaded || !loaded.save.mobilityV1) throw new Error('QA stored campaign absent');
        const cost = mobilityServiceQuote(loaded.save.mobilityV1, 'clan_hoverbike', 'recharge');
        if (cost === null) throw new Error('QA external recharge is not applicable');
        const changed = actMobility(loaded.save, { type: 'recharge', modelId: 'clan_hoverbike', expectedCost: cost,
          ownerCreatedAt: loaded.save.createdAt, expectedRevision: loaded.save.mobilityV1.revision });
        if (!changed.accepted || !changed.state) throw new Error(changed.message);
        const written = writeSaveWithStatus({ ...loaded.save, mobilityV1: changed.state,
          profile: { ...loaded.save.profile, clanMarks: changed.clanMarks } }, externalDisk);
        if (!written.persisted) throw new Error(String(written.failure));
        return written.save;
      },
    } });
  }, [seed]);
  return <main style={{ background: '#101b16', color: '#e9e5d5', minHeight: '100vh', padding: 18, font: '14px system-ui' }}>
    <h1>V266 · remise en état complète à la Forge</h1>
    <p>Campagne isolée, commandes et sauvegarde natives. L’acquisition de la Forge reste distincte.</p>
    <MobilityGarage save={save} suspended={suspended}
      openWorld={{ companions: [], expeditions: save.homeworld.expeditions,
        onEnterRegion: unexpectedTravel, onWildsReport: unexpectedTravel }}
      onCommand={writer} onClose={() => undefined} />
  </main>;
}
if (!location.pathname.startsWith('/qa-utility-maintenance-v266/')) throw new Error('This fixture requires its isolated QA path.');
fetch('/seed.json' + location.search).then(response => response.json()).then((seed: Seed) => {
  createRoot(document.getElementById('root')!).render(<Fixture seed={seed} />);
}).catch(error => { document.getElementById('root')!.textContent = String(error); throw error; });
