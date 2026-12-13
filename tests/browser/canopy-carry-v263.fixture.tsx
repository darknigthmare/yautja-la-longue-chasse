/** Actual scene/buttons/checkpoint writer in an isolated QA campaign. */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HomeworldOpenWorldV225, { type OpenWorldExitV225 } from '../../app/game/HomeworldOpenWorldV225';
import { drawTraversalWorldV231 } from '../../app/game/homeworldTraversalRendererV231';
import { readTraversalCheckpointV236, resumeTraversalCheckpointV236, writeTraversalCheckpointV236,
  TRAVERSAL_CHECKPOINT_KEY_V236, type TraversalCheckpointV236 } from '../../app/game/systems/homeworldTraversalCheckpointV236';
import type { OpenWorldStateV225 } from '../../app/game/systems/homeworldOpenWorldV225';
import type { HunterAppearance } from '../../app/game/types';

interface SeedV263 { checkpoint: TraversalCheckpointV236; appearance: HunterAppearance; flight: OpenWorldStateV225 }
const prefix = 'qa-canopy-carry-v263.';
const storage = { getItem: (key: string) => localStorage.getItem(prefix + key),
  setItem: (key: string, value: string) => localStorage.setItem(prefix + key, value),
  removeItem: (key: string) => localStorage.removeItem(prefix + key) };
function begin(seed: SeedV263): TraversalCheckpointV236 {
  if (!storage.getItem(TRAVERSAL_CHECKPOINT_KEY_V236)) storage.setItem(TRAVERSAL_CHECKPOINT_KEY_V236, JSON.stringify(seed.checkpoint));
  const found = readTraversalCheckpointV236(storage);
  if (!found.checkpoint || found.failure) throw new Error('Invalid isolated QA checkpoint: ' + found.failure);
  const claimed = { ...found.checkpoint, leaseId: crypto.randomUUID(), sequence: found.checkpoint.sequence + 1, savedAt: new Date().toISOString() };
  const result = writeTraversalCheckpointV236(claimed, found.checkpoint, storage);
  if (!result.persisted) throw new Error('QA lease refused: ' + result.failure);
  return claimed;
}
function Fixture({ seed }: { seed: SeedV263 }) {
  const [initial] = useState(() => begin(seed)), checkpoint = useRef(initial);
  const [body, setBody] = useState<HunterAppearance['bodyMorphId']>('classic');
  const [mode, setMode] = useState<'carry' | 'flight'>('carry');
  const [savedSequence, setSavedSequence] = useState(initial.sequence);
  const [writerRevision, setWriterRevision] = useState(0);
  const writerCalls = useRef<number[]>([]);
  const [restored] = useState(() => resumeTraversalCheckpointV236(initial));
  const appearance = { ...seed.appearance, bodyMorphId: body };
  const persist = (exit: OpenWorldExitV225) => {
    writerCalls.current.push(writerRevision);
    const previous = checkpoint.current, next = { ...previous, sequence: previous.sequence + 1, savedAt: new Date().toISOString(),
      segments: exit.segments, ...(exit.navigationV239 ? { navigationV239: exit.navigationV239 } : {}),
      ...(exit.navigationV241 ? { navigationV241: exit.navigationV241 } : {}) };
    const result = writeTraversalCheckpointV236(next, previous, storage);
    if (result.persisted) { checkpoint.current = next; setSavedSequence(next.sequence); }
    return result.persisted;
  };
  useEffect(() => {
    const qa = {
      rotateWriter: () => setWriterRevision(value => value + 1),
      writers: () => [...writerCalls.current],
      checkpoint: () => JSON.parse(JSON.stringify(checkpoint.current)),
      recorded: () => resumeTraversalCheckpointV236(checkpoint.current).state,
      flight: () => JSON.parse(JSON.stringify(seed.flight)),
      redrawFlight: () => {
        const canvas = document.querySelector<HTMLCanvasElement>('[data-open-world-version] canvas');
        if (mode === 'flight') drawTraversalWorldV231(canvas, seed.flight, {
          playerVisualV246: { appearance: { ...seed.appearance, bodyMorphId: body }, armorId: 'scout', weaponIds: [], inspectionHideEquipmentV260: true } });
        return canvas?.dataset;
      },
      enterFlight: (nextBody: HunterAppearance['bodyMorphId']) => { setBody(nextBody); setMode('flight'); },
    };
    Object.assign(window, { canopyCarryUiV263: qa });
  }, [body, mode, seed]);
  return <main style={{ background: '#14221b', color: '#e5e9d8', minHeight: '100vh', padding: 18 }}>
    <h1 style={{ margin: '0 0 6px', font: '600 22px system-ui' }}>Canopy V263 · {mode === 'carry' ? 'portage, interactions et reprise enregistrée' : 'scène de vol contrôlée'}</h1>
    <p style={{ margin: '0 0 14px', font: '14px system-ui' }}>
      {mode === 'carry' ? 'Campagne isolée de recette · boutons et sauvegarde réels · aucune sauvegarde personnelle utilisée'
        : '120 pas de simulation réels après décollage depuis une hauteur du terrain · corps sans équipement · caméra et ombre de production'}
      {' · '}séquence <span data-qa-checkpoint-sequence>{savedSequence}</span>
    </p>
    <HomeworldOpenWorldV225 key={mode + ':' + body} modelId="canopy_glider" companions={[]} expeditions={{}}
      {...(mode === 'carry' ? { resume: restored, onCheckpoint: persist }
        : { initialState: seed.flight, suspended: true })}
      playerVisualV246={{ appearance, armorId: 'scout', weaponIds: [], inspectionHideEquipmentV260: true }}
      onExit={() => false} onEnterRegion={() => false} />
  </main>;
}
if (!location.pathname.startsWith('/qa-canopy-carry-v263/')) throw new Error('This fixture requires its isolated QA path.');
fetch('/seed.json').then(response => response.json()).then((seed: SeedV263) => {
  createRoot(document.getElementById('root')!).render(<Fixture seed={seed} />);
}).catch(error => { document.getElementById('root')!.textContent = String(error); throw error; });
