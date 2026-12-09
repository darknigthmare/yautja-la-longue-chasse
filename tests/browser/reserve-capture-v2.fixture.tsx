/** Isolated production capture, HuntCanvas and Reserve components.
 * Canonical reducers/writer own every transition. GameClient is not mounted.
 * The bundler's observation hook returns copies; it cannot change the scene. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ReserveCaptureExpeditionPanelV2 from '../../app/game/ReserveCaptureExpeditionPanelV2';
import ReserveCaptureExpeditionRunV2 from '../../app/game/ReserveCaptureExpeditionRunV2';
import ReserveHuntCommandV1 from '../../app/game/ReserveHuntCommandV1';
import ReserveHuntFieldV2 from '../../app/game/ReserveHuntFieldV2';
import { appearanceForModeV147 } from '../../app/game/systems/hunterModeAppearanceV147';
import { loadSaveWithStatus, writeSaveWithStatus, reconcileSaveWrite, normalizeHunterAppearanceV146, type SaveWriteResult } from '../../app/game/save';
import { reserveCaptureExpeditionReadoutV2, reserveCaptureCheckpointCommandV2, reserveCaptureFinishCommandV2,
  runReserveCaptureExpeditionCommandV2, type ReserveCaptureExpeditionCommandV2 } from '../../app/game/systems/reserveCaptureExpeditionV2';
import { runReserveHuntCommand, getReserveHuntView, type ReserveHuntCommandV1 as ReserveCommand } from '../../app/game/systems/reserveHuntV1';
import type { ReserveHuntCommandResponseV1 } from '../../app/game/ReserveHuntIntakePanelV1';
import type { ReserveCaptureSourceV2 } from '../../app/game/systems/reserveCaptureCatalogueV2';
import type { HuntCaptureResultV2 } from '../../app/game/systems/huntCaptureV2';
import type { HuntPersistencePayload } from '../../app/game/HuntCanvas';
import type { SaveGame } from '../../app/game/types';

const KEY = 'reserve-capture-qa-v2';
type Command = ReserveCaptureExpeditionCommandV2 | ReserveCommand;
type Trace = { system: 'capture' | 'reserve'; command: Command; persisted: boolean; reconciliation?: string; failure?: string | null; fieldBefore?: unknown };
declare global {
  interface Window {
    __reserveCaptureQaV2: () => { save: SaveGame; view: ReturnType<typeof getReserveHuntView>;
      catalogue: { id: string; source: string; definitionId: string; name: string; eligibility: string; available: boolean; reason: string }[] };
    __reserveCaptureTraceV2: Trace[];
    __reserveCaptureWritesV2: { key: string; bytes: number }[];
    __reserveCaptureFaultV2?: 'quota-next' | 'readback-next';
    __reserveCaptureFaultCommandV2?: Command['type'];
    /** Read-only copies of the mounted native renderer, inserted at bundle time. */
    __reserveCaptureObserveV2?: () => unknown;
  }
}
let pendingReadback = false, writingCommand: Command['type'] | null = null;
const matchingFault = () => !window.__reserveCaptureFaultCommandV2 || window.__reserveCaptureFaultCommandV2 === writingCommand;
const storage: Storage = {
  get length() { return localStorage.length; },
  key: index => localStorage.key(index), clear: () => localStorage.clear(), removeItem: name => localStorage.removeItem(name),
  getItem(name) {
    if (name === KEY && pendingReadback) { pendingReadback = false; throw new Error('QA readback unavailable'); }
    return localStorage.getItem(name);
  },
  setItem(name, value) {
    if (name === KEY && window.__reserveCaptureFaultV2 === 'quota-next' && matchingFault()) {
      window.__reserveCaptureFaultV2 = undefined; window.__reserveCaptureFaultCommandV2 = undefined;
      throw new DOMException('QA primary quota refusal', 'QuotaExceededError');
    }
    localStorage.setItem(name, value);
    (window.__reserveCaptureWritesV2 ??= []).push({ key: name, bytes: value.length });
    if (name === KEY && window.__reserveCaptureFaultV2 === 'readback-next' && matchingFault()) {
      window.__reserveCaptureFaultV2 = undefined; window.__reserveCaptureFaultCommandV2 = undefined; pendingReadback = true;
    }
  },
};
function initialSave() {
  const result = loadSaveWithStatus(storage, KEY);
  if (!result.loaded || result.source !== 'primary') throw new Error('Seed a valid played campaign before mounting: ' + result.failure);
  return result.save;
}

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const [mode, setMode] = useState<'capture' | 'reserve'>(() => new URLSearchParams(location.search).has('reserve') || save.reserveHuntV1?.active ? 'reserve' : 'capture');
  const [capturePending, setCapturePending] = useState(false), [failure, setFailure] = useState(''), [message, setMessage] = useState('');
  const [suspended, setSuspended] = useState(false);
  const latest = useRef(save), exitRef = useRef<{ saveAndExit(): void } | null>(null);
  const pending = useRef<{ signature: string; system: Trace['system']; command: Command; attempt: SaveWriteResult; candidate: SaveGame; message: string } | null>(null);
  const pendingFinish = useRef<HuntCaptureResultV2 | null>(null), pendingSuspend = useRef(false);
  const captureReadout = useMemo(() => reserveCaptureExpeditionReadoutV2(save), [save]);
  useEffect(() => {
    window.__reserveCaptureQaV2 = () => ({ save: structuredClone(latest.current), view: getReserveHuntView(latest.current),
      catalogue: captureReadout.profiles.map(profile => ({ id: profile.reserveDefinitionId, source: profile.source, definitionId: profile.definitionId,
        name: profile.name, eligibility: profile.eligibility, available: profile.available, reason: profile.reason })) });
  }, [captureReadout.profiles]);
  function accept(next: SaveGame) {
    latest.current = next; setSave(next); setCapturePending(false); setFailure('');
  }
  function dispatch(system: Trace['system'], command: Command): ReserveHuntCommandResponseV1 {
    const trace: Trace = { system, command: structuredClone(command), persisted: false };
    if (system === 'reserve' && command.type === 'deployment-skip') trace.fieldBefore = structuredClone(latest.current.reserveHuntV1?.active);
    (window.__reserveCaptureTraceV2 ??= []).push(trace);
    const signature = JSON.stringify({ system, command });
    let candidate: SaveGame, message: string;
    if (pending.current) {
      const current = pending.current;
      if (current.signature !== signature) return { ok: false, retryable: true, message: 'Reprends la commande dont l’écriture attend sa confirmation.' };
      const reconciled = reconcileSaveWrite(current.attempt, latest.current.createdAt, storage, KEY);
      trace.reconciliation = reconciled.status;
      if (reconciled.status === 'confirmed') {
        pending.current = null; trace.persisted = true; accept(reconciled.save); setMessage(current.message);
        return { ok: true, message: current.message };
      }
      if (reconciled.status !== 'retry') {
        trace.failure = reconciled.failure;
        return { ok: false, retryable: true, message: 'La confirmation reste indisponible : ' + reconciled.failure };
      }
      candidate = current.candidate; message = current.message;
    } else {
      const result = system === 'capture'
        ? runReserveCaptureExpeditionCommandV2(latest.current, command as ReserveCaptureExpeditionCommandV2)
        : runReserveHuntCommand(latest.current, command as ReserveCommand);
      if (!result.ok) return result;
      candidate = { ...latest.current, ...result.update }; message = result.message;
    }
    writingCommand = command.type;
    let attempt: SaveWriteResult;
    try { attempt = writeSaveWithStatus(candidate, storage, KEY); } finally { writingCommand = null; }
    if (attempt.persisted) { pending.current = null; trace.persisted = true; accept(attempt.save); setMessage(message); return { ok: true, message }; }
    trace.failure = attempt.failure;
    const retryable = attempt.failure === 'write-failed' || attempt.failure === 'storage-unavailable';
    if (retryable) pending.current = { signature, system, command, attempt, candidate, message };
    return { ok: false, retryable, message: retryable
      ? 'Écriture non confirmée. Réessaie cette même opération avant de reprendre ou de quitter.' : 'Sauvegarde refusée : ' + attempt.failure };
  }
  function capture(command: ReserveCaptureExpeditionCommandV2) {
    const result = dispatch('capture', command);
    if (!result.ok) { setFailure(result.message); setCapturePending(result.retryable === true); }
    return result.ok;
  }
  function checkpoint(payload: HuntPersistencePayload) {
    const session = latest.current.reserveCaptureExpeditionV2;
    if (!session || session.status !== 'active' || pending.current) return false;
    if (session.snapshot?.checksum === payload.snapshot.checksum && session.elapsed === payload.elapsed) return true;
    return capture(reserveCaptureCheckpointCommandV2(session, payload));
  }
  function finish(result: HuntCaptureResultV2) {
    const session = latest.current.reserveCaptureExpeditionV2;
    if (!session || session.status !== 'active') { pendingFinish.current = null; return; }
    pendingFinish.current = result;
    if (pending.current) return;
    if (capture(reserveCaptureFinishCommandV2(session, result))) pendingFinish.current = null;
  }
  function retry() {
    const retained = pending.current;
    if (retained && (retained.system !== 'capture' || !capture(retained.command as ReserveCaptureExpeditionCommandV2))) return;
    if (pendingFinish.current) finish(pendingFinish.current);
    if (!pending.current && pendingSuspend.current) { pendingSuspend.current = false; setSuspended(true); }
  }
  function launch(source: ReserveCaptureSourceV2, definitionId: string) {
    if (pending.current) return;
    const session = latest.current.reserveCaptureExpeditionV2;
    if (session && session.status !== 'settled') return;
    const revision = session?.revision ?? 0, batch = (latest.current.reserveCaptureIntakeV2?.batches.hunt ?? 0) + 1;
    setSuspended(false); pendingFinish.current = null; pendingSuspend.current = false;
    capture({ type: 'start', profileSource: source, profileDefinitionId: definitionId, expectedRevision: revision, commandId: `capture-start:${batch}:${revision}` });
  }
  const session = save.reserveCaptureExpeditionV2;
  const onReserveCommand = (command: ReserveCommand) => dispatch('reserve', command);
  return mode === 'capture' ? <ReserveCaptureExpeditionPanelV2 save={save} readout={captureReadout}
    pendingWrite={capturePending} failure={failure} message={message} onLaunch={launch} onRetry={retry}
    onClose={() => { if (!pending.current && (!session || session.status === 'settled')) setMode('reserve'); }}
    onSettle={() => { const current = latest.current.reserveCaptureExpeditionV2; if (!pending.current && current?.status === 'terminal') capture({
      type: 'settle', expectedRevision: current.revision, commandId: `capture-settle:${current.config.sourceBatch}:${current.revision}` }); }}
    scene={session?.status === 'active' ? suspended
      ? <section data-capture-qa-suspended><h3>Expédition suspendue</h3><button type="button" onClick={() => setSuspended(false)}>Reprendre l’expédition suspendue</button></section>
      : <ReserveCaptureExpeditionRunV2 key={session.config.sourceRunId} save={save} appearance={appearanceForModeV147(save, 'campaign', normalizeHunterAppearanceV146).appearance} session={session}
        externallyPaused={capturePending || !!failure} onCheckpoint={checkpoint} onFinish={finish}
        onSuspend={payload => { pendingSuspend.current = true; if (checkpoint(payload)) { pendingSuspend.current = false; setSuspended(true); } }}
        onResumeFailure={() => setFailure('Le point de reprise reste conservé ; la scène ne l’a pas remplacé.')} /> : undefined} />
    : <ReserveHuntCommandV1 save={save} onCommand={onReserveCommand}
      onCaptureExpedition={() => { if (!pending.current && !latest.current.reserveHuntV1?.active) setMode('capture'); }}
      onClose={() => { if (pending.current) return; if (exitRef.current) exitRef.current.saveAndExit(); else setMode('capture'); }}
      fieldSlot={save.reserveHuntV1?.active ? <ReserveHuntFieldV2 key={save.reserveHuntV1.active.runId} save={save}
        onCommand={onReserveCommand} exitRef={exitRef} reducedMotion={new URLSearchParams(location.search).has('reduce')}
        onExit={() => setMode('reserve')} /> : null} />;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
