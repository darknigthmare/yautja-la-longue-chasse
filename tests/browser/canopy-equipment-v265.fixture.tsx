/** Production scene, Young with a remembered reference but no equipped back item, isolated persistence and real inputs. */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HomeworldOpenWorldV225, { type OpenWorldExitV225 } from '../../app/game/HomeworldOpenWorldV225';
import { readTraversalCheckpointV236, resumeTraversalCheckpointV236, writeTraversalCheckpointV236,
  TRAVERSAL_CHECKPOINT_KEY_V236, type TraversalCheckpointV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import type { HunterAppearance } from '../../app/game/types';

interface Seed { checkpoint: TraversalCheckpointV236; appearance: HunterAppearance }
const prefix = 'qa-canopy-equipment-v265.';
const storage = { getItem: (key: string) => localStorage.getItem(prefix + key),
  setItem: (key: string, value: string) => localStorage.setItem(prefix + key, value),
  removeItem: (key: string) => localStorage.removeItem(prefix + key) };
function begin(seed: Seed) {
  if (!storage.getItem(TRAVERSAL_CHECKPOINT_KEY_V236)) storage.setItem(TRAVERSAL_CHECKPOINT_KEY_V236, JSON.stringify(seed.checkpoint));
  const read = readTraversalCheckpointV236(storage);
  if (!read.checkpoint || read.failure) throw new Error('Invalid isolated V265 checkpoint: ' + read.failure);
  const next = { ...read.checkpoint, leaseId: crypto.randomUUID(), sequence: read.checkpoint.sequence + 1, savedAt: new Date().toISOString() };
  const result = writeTraversalCheckpointV236(next, read.checkpoint, storage);
  if (!result.persisted) throw new Error('Cannot claim isolated V265 checkpoint: ' + result.failure);
  return next;
}
function Fixture({ seed }: { seed: Seed }) {
  const [initial] = useState(() => begin(seed)), checkpoint = useRef(initial), failWrite = useRef(false);
  const [restored] = useState(() => resumeTraversalCheckpointV236(initial));
  useEffect(() => {
    Object.assign(window, { canopyEquipmentUiV265: {
      appearance: () => JSON.parse(JSON.stringify(seed.appearance)),
      checkpoint: () => JSON.parse(JSON.stringify(checkpoint.current)),
      recorded: () => resumeTraversalCheckpointV236(checkpoint.current).state,
      failWrites: (value: boolean) => { failWrite.current = value; },
    } });
  }, [seed.appearance]);
  const persist = (exit: OpenWorldExitV225) => {
    if (failWrite.current) return false;
    const previous = checkpoint.current, next = { ...previous, sequence: previous.sequence + 1, savedAt: new Date().toISOString(),
      segments: exit.segments, ...(exit.navigationV239 ? { navigationV239: exit.navigationV239 } : {}),
      ...(exit.navigationV241 ? { navigationV241: exit.navigationV241 } : {}) };
    const result = writeTraversalCheckpointV236(next, previous, storage);
    if (result.persisted) checkpoint.current = next;
    return result.persisted;
  };
  return <main style={{ background: '#14221b', color: '#e5e9d8', minHeight: '100vh', padding: 16 }}>
    <h1 style={{ margin: '0 0 8px', font: '600 22px system-ui' }}>Canopy · préparation et point de prise</h1>
    <p>Scène de production · personnage sans équipement · campagne de recette isolée</p>
    <HomeworldOpenWorldV225 modelId="canopy_glider" companions={[]} expeditions={{}} resume={restored}
      playerVisualV246={{ appearance: seed.appearance, armorId: 'scout', weaponIds: [], inspectionHideEquipmentV260: true }}
      onCheckpoint={persist} onExit={() => false} onEnterRegion={() => false} />
  </main>;
}
if (location.pathname !== '/qa-canopy-equipment-v265/') throw new Error('Isolated V265 QA path required.');
fetch('/seed.json').then(response => response.json()).then((seed: Seed) => {
  createRoot(document.getElementById('root')!).render(<Fixture seed={seed} />);
}).catch(error => { document.getElementById('root')!.textContent = String(error); throw error; });
