/** Production component; recorded checkpoint scenes and one labelled geometry
 * fixture are kept separate. The latter is not a replayed campaign journey. */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HomeworldOpenWorldV225, { type OpenWorldExitV225 } from '../../app/game/HomeworldOpenWorldV225';
import { readTraversalCheckpointV236, resumeTraversalCheckpointV236, writeTraversalCheckpointV236,
  TRAVERSAL_CHECKPOINT_KEY_V236, type TraversalCheckpointV236, type TraversalResumeV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import type { HunterAppearance } from '../../app/game/types';

interface SharedSeed { scenario: string; title: string; appearance: HunterAppearance }
interface RecordedSeed extends SharedSeed { kind: 'recorded'; checkpoint: TraversalCheckpointV236 }
interface GeometrySeed extends SharedSeed { kind: 'geometry'; resume: TraversalResumeV236 }
type Seed = RecordedSeed | GeometrySeed;
function isolatedStorage(scenario: string) {
  const prefix = 'qa-canopy-navigation-v266.' + scenario + '.';
  return { getItem: (key: string) => localStorage.getItem(prefix + key),
    setItem: (key: string, value: string) => localStorage.setItem(prefix + key, value),
    removeItem: (key: string) => localStorage.removeItem(prefix + key) };
}
function Scene({ seed, resume, persist }: { seed: Seed; resume: TraversalResumeV236;
  persist?: (exit: OpenWorldExitV225) => boolean }) {
  return <main style={{ background: '#14221b', color: '#e5e9d8', minHeight: '100vh', padding: 16 }}>
    <h1 style={{ margin: '0 0 8px', font: '600 22px system-ui' }}>Canopy · {seed.title}</h1>
    <p>{seed.kind === 'recorded' ? 'Scène de production · approche et portage rejoués depuis les commandes enregistrées · sauvegarde de recette isolée.'
      : 'Scène de production · position dédiée sur le terrain réel pour contrôler le passage · aucun trajet de campagne jusqu’ici n’est revendiqué.'}</p>
    <HomeworldOpenWorldV225 modelId="canopy_glider" companions={[]} expeditions={{}} resume={resume}
      playerVisualV246={{ appearance: seed.appearance, armorId: 'scout', weaponIds: [], inspectionHideEquipmentV260: true }}
      onCheckpoint={persist} onExit={() => false} onEnterRegion={() => false} />
  </main>;
}
function RecordedFixture({ seed }: { seed: RecordedSeed }) {
  const [storage] = useState(() => isolatedStorage(seed.scenario));
  const [initial] = useState(() => {
    if (!storage.getItem(TRAVERSAL_CHECKPOINT_KEY_V236)) storage.setItem(TRAVERSAL_CHECKPOINT_KEY_V236, JSON.stringify(seed.checkpoint));
    const read = readTraversalCheckpointV236(storage);
    if (!read.checkpoint || read.failure) throw new Error('Invalid isolated V266 checkpoint: ' + read.failure);
    const next = { ...read.checkpoint, leaseId: crypto.randomUUID(), sequence: read.checkpoint.sequence + 1, savedAt: new Date().toISOString() };
    const result = writeTraversalCheckpointV236(next, read.checkpoint, storage);
    if (!result.persisted) throw new Error('Cannot claim isolated V266 checkpoint: ' + result.failure);
    return next;
  });
  const checkpoint = useRef(initial);
  const [resume] = useState(() => resumeTraversalCheckpointV236(initial));
  useEffect(() => { Object.assign(window, { canopyNavigationUiV266: {
    checkpoint: () => JSON.parse(JSON.stringify(checkpoint.current)),
    recorded: () => resumeTraversalCheckpointV236(checkpoint.current).state,
  } }); }, []);
  const persist = (exit: OpenWorldExitV225) => {
    const previous = checkpoint.current, next = { ...previous, sequence: previous.sequence + 1, savedAt: new Date().toISOString(),
      segments: exit.segments, ...(exit.navigationV239 ? { navigationV239: exit.navigationV239 } : {}),
      ...(exit.navigationV241 ? { navigationV241: exit.navigationV241 } : {}) };
    const result = writeTraversalCheckpointV236(next, previous, storage);
    if (result.persisted) checkpoint.current = next;
    return result.persisted;
  };
  return <Scene seed={seed} resume={resume} persist={persist} />;
}
if (location.pathname !== '/qa-canopy-navigation-v266/') throw new Error('Isolated V266 QA path required.');
const scenario = new URL(location.href).searchParams.get('scenario') ?? 'wide';
fetch('/seed.json?scenario=' + encodeURIComponent(scenario)).then(response => response.json()).then((seed: Seed) => {
  createRoot(document.getElementById('root')!).render(seed.kind === 'recorded'
    ? <RecordedFixture seed={seed} /> : <Scene seed={seed} resume={seed.resume} />);
}).catch(error => { document.getElementById('root')!.textContent = String(error); throw error; });
