/** Isolated production components with the canonical campaign writer.
 * This harness does not mount GameClient or claim its navigation is exercised. */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import EndgamePanelV213 from '../../app/game/EndgamePanelV213';
import ReserveHuntCommandV1 from '../../app/game/ReserveHuntCommandV1';
import ReserveHuntFieldV2 from '../../app/game/ReserveHuntFieldV2';
import { loadSaveWithStatus, writeSaveWithStatus, reconcileSaveWrite, type SaveWriteResult } from '../../app/game/save';
import { actEndgameV213, type EndgameCommandV213 } from '../../app/game/systems/endgameV213';
import { endgameContextFromSaveV213 } from '../../app/game/systems/endgameCampaignV213';
import { runReserveHuntCommand, getReserveHuntView, type ReserveHuntCommandV1 as ReserveCommand } from '../../app/game/systems/reserveHuntV1';
import type { ReserveHuntCommandResponseV1 } from '../../app/game/ReserveHuntIntakePanelV1';
import type { ReserveHuntInputV1 } from '../../app/game/systems/reserveHuntSimulationV1';
import * as worlds from '../../app/game/systems/reserveHuntWorldsV2';
import { reserveHuntDriverV2 } from '../helpers/reserve-hunt-driver-v2.mjs';
import type { SaveGame } from '../../app/game/types';

const KEY = 'reserve-intake-qa-v1';
const pilot = reserveHuntDriverV2(worlds);
type Command = EndgameCommandV213 | ReserveCommand;
type Trace = { system: 'endgame' | 'reserve'; command: Command; persisted: boolean; reconciliation?: string; failure?: string | null };
declare global {
  interface Window {
    __reserveIntakeQa: { save: SaveGame; view: ReturnType<typeof getReserveHuntView> };
    __reserveIntakeTrace: Trace[];
    __reserveIntakeWrites: { key: string; bytes: number }[];
    __reserveIntakeFault?: 'quota-next' | 'readback-next';
    __reserveIntakePilot: (goal: 'capture' | 'return', previous?: ReserveHuntInputV1) => ReserveHuntInputV1;
  }
}
let pendingReadback = false;
const storage: Storage = {
  get length() { return localStorage.length; },
  key: index => localStorage.key(index),
  clear: () => localStorage.clear(),
  removeItem: name => localStorage.removeItem(name),
  getItem(name) {
    if (name === KEY && pendingReadback) { pendingReadback = false; throw new Error('QA readback unavailable'); }
    return localStorage.getItem(name);
  },
  setItem(name, value) {
    if (name === KEY && window.__reserveIntakeFault === 'quota-next') {
      window.__reserveIntakeFault = undefined;
      throw new DOMException('QA primary quota refusal', 'QuotaExceededError');
    }
    localStorage.setItem(name, value);
    (window.__reserveIntakeWrites ??= []).push({ key: name, bytes: value.length });
    if (name === KEY && window.__reserveIntakeFault === 'readback-next') {
      window.__reserveIntakeFault = undefined; pendingReadback = true;
    }
  },
};
function initialSave() {
  const result = loadSaveWithStatus(storage, KEY);
  if (!result.loaded || result.source !== 'primary') throw new Error('A valid played intake checkpoint must be seeded before mounting: ' + result.failure);
  return result.save;
}

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const [mode, setMode] = useState<'source' | 'reserve'>(() => new URLSearchParams(location.search).has('reserve') ? 'reserve' : 'source');
  const [blocked, setBlocked] = useState(false);
  const latest = useRef(save), exitRef = useRef<{ saveAndExit(): void } | null>(null);
  const pending = useRef<{ signature: string; attempt: SaveWriteResult; candidate: SaveGame; message: string } | null>(null);
  function accept(next: SaveGame) {
    latest.current = next; setSave(next); setBlocked(false);
    window.__reserveIntakeQa = { save: structuredClone(next), view: getReserveHuntView(next) };
  }
  function dispatch(system: Trace['system'], command: Command): ReserveHuntCommandResponseV1 {
    const trace: Trace = { system, command: structuredClone(command), persisted: false };
    (window.__reserveIntakeTrace ??= []).push(trace);
    const signature = JSON.stringify({ system, command });
    let candidate: SaveGame, message: string;
    if (pending.current) {
      const current = pending.current;
      if (current.signature !== signature) return { ok: false, retryable: true, message: 'Reprends la commande dont l’écriture attend sa confirmation.' };
      const reconciled = reconcileSaveWrite(current.attempt, latest.current.createdAt, storage, KEY);
      trace.reconciliation = reconciled.status;
      if (reconciled.status === 'confirmed') {
        pending.current = null; trace.persisted = true; accept(reconciled.save);
        return { ok: true, message: current.message };
      }
      if (reconciled.status !== 'retry') {
        trace.failure = reconciled.failure;
        return { ok: false, retryable: true, message: 'La confirmation de sauvegarde reste indisponible : ' + reconciled.failure };
      }
      candidate = current.candidate; message = current.message; pending.current = null;
    } else if (system === 'endgame') {
      const result = actEndgameV213(latest.current.endgameV213, command as EndgameCommandV213, endgameContextFromSaveV213(latest.current));
      if (!result.ok) return result;
      candidate = { ...latest.current, endgameV213: result.state }; message = result.message;
    } else {
      // No supplied ship context: admission and launch derive it from V161.
      const result = runReserveHuntCommand(latest.current, command as ReserveCommand);
      if (!result.ok) return result;
      candidate = { ...latest.current, ...result.update }; message = result.message;
    }
    const attempt = writeSaveWithStatus(candidate, storage, KEY);
    if (attempt.persisted) { trace.persisted = true; accept(attempt.save); return { ok: true, message }; }
    trace.failure = attempt.failure;
    const retryable = attempt.failure === 'write-failed' || attempt.failure === 'storage-unavailable';
    if (retryable) { pending.current = { signature, attempt, candidate, message }; setBlocked(true); }
    return { ok: false, retryable, message: retryable
      ? 'Écriture non confirmée. Réessaie cette même commande pour conserver la prise.'
      : 'Sauvegarde refusée : ' + attempt.failure };
  }
  useEffect(() => {
    window.__reserveIntakeQa = { save: structuredClone(save), view: getReserveHuntView(save) };
    window.__reserveIntakePilot = (goal, previous = {}) => {
      const field = structuredClone(latest.current.reserveHuntV1?.active);
      const node = document.querySelector<HTMLElement>('[data-reserve-managed-field]');
      if (!field?.hybrid || !node) return {};
      // Coordinates are read into a private navigation estimate. No mutation is
      // applied to the live field, state, save, target, health or terrain rules.
      field.tick = Number(node.dataset.fieldTick);
      field.player.x = Number(node.dataset.fieldX); field.player.y = Number(node.dataset.fieldY);
      field.hybrid.sceneId = node.dataset.fieldScene!; field.hybrid.player.sceneId = field.hybrid.sceneId;
      field.hybrid.player.z = Number(node.dataset.fieldZ); field.hybrid.player.grounded = field.hybrid.player.z === 0;
      field.hybrid.player.previousJump = Boolean(previous.jump); field.hybrid.player.previousInteract = Boolean(previous.interact);
      if (goal === 'capture') {
        const target = field.prey.find(prey => !['captured', 'dead', 'escaped'].includes(prey.status));
        if (!target) return {};
        return field.hybrid.actors[target.id].sceneId !== field.hybrid.sceneId
          ? pilot.travel(field, field.hybrid.actors[target.id].sceneId)
          : { ...pilot.toward(field, target), attack: 'stun',
            // E also extracts at the ship. Use the player's actual capture
            // prompt before holding it, rather than pressing it during pursuit.
            capture: node.querySelector('[data-context-action="capture"]') !== null };
      }
      const extraction = worlds.reserveHuntWorldV2(field.worldId)!.extraction;
      return extraction.sceneId !== field.hybrid.sceneId ? pilot.travel(field, extraction.sceneId)
        : { ...pilot.toward(field, extraction), extract: true };
    };
  }, [save]);
  const view = getReserveHuntView(save);
  const onReserveCommand = (command: ReserveCommand) => dispatch('reserve', command);
  return mode === 'source' ? <main style={{ maxWidth: 1180, margin: '0 auto', padding: 18 }}>
    <h1>Capture vivante · passage en stase</h1>
    <button type="button" data-intake-qa-open-reserve disabled={blocked} onClick={() => setMode('reserve')}>Ouvrir la préparation Réserve</button>
    <EndgamePanelV213 state={save.endgameV213} ctx={endgameContextFromSaveV213(save)} disabled={false}
      intake={view.intake} intakeRevision={view.state.revision} onIntakeCommand={onReserveCommand}
      onCommand={command => dispatch('endgame', command)} />
  </main> : <ReserveHuntCommandV1 save={save} onCommand={onReserveCommand}
    onClose={() => { if (exitRef.current) exitRef.current.saveAndExit(); else setMode('source'); }}
    fieldSlot={save.reserveHuntV1?.active ? <ReserveHuntFieldV2 key={save.reserveHuntV1.active.runId}
      save={save} onCommand={onReserveCommand} exitRef={exitRef} reducedMotion onExit={() => setMode('source')} /> : null} />;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
