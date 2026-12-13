import { earthRealtimeReceiptFingerprintV1, readEarthRealtimeIdentityV1, type EarthRealtimeSettlementContextV1 } from "./earthRealtimeReceiptV1";
import type { EarthRealtimeResultV1 } from "./earthRealtimeV1";
import { ACTIVE_HUNT_RUNTIME_REVISION, checkActiveHuntCompatibility, claimActiveHuntSave, clearActiveHuntSave, loadActiveHuntSave,
  writeActiveHuntSave, type ActiveHuntSaveV1, type ActiveHuntStorageOptions, type JsonObject } from './activeHuntSave';

export interface EarthRealtimeResumeSpecV1 {
  ownerSaveCreatedAt: string;
  levelId: string;
  missionId: string;
  difficultyId: string;
  encounterRun: number;
  configuration: JsonObject;
  settlementContextV1?: EarthRealtimeSettlementContextV1 | null;
}
export interface EarthRealtimeSnapshotV1 { snapshot: JsonObject; retryCheckpoint: JsonObject | null; elapsed: number }
export type EarthRealtimeResumeReadV1 = { save: ActiveHuntSaveV1 | null; compatible: boolean; issue: string | null };
type Result = { ok: boolean; message: string | null; cleanupPending?: boolean };
const TERMINAL = "earthRealtimeTerminalV1";
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
function terminalReceipt(snapshot: JsonObject): EarthRealtimeResultV1 | null {
  const terminal = snapshot[TERMINAL];
  if (!terminal || typeof terminal !== "object" || Array.isArray(terminal) || terminal.version !== 1
      || !terminal.receipt || !earthRealtimeReceiptFingerprintV1(terminal.receipt)) return null;
  const receipt = terminal.receipt as unknown as EarthRealtimeResultV1;
  if (receipt.settlementV1 !== undefined && !readEarthRealtimeIdentityV1(receipt.settlementV1)) return null;
  return copy(receipt);
}

/** A separate sidecar scoped to the campaign and this authored Earth level.
 * It shares the existing bounded envelope, archive-transfer protection and
 * compare-before-write rules; it never replaces the campaign hunt sidecar. */
export class EarthRealtimeSessionV1 {
  private readonly options: ActiveHuntStorageOptions;
  private active: ActiveHuntSaveV1 | null = null;
  private written = false;
  private volatile = false;
  private latest: EarthRealtimeSnapshotV1 | null = null;
  private pending: EarthRealtimeResultV1 | null = null;
  private pendingWritten = false;
  private acknowledged = false;
  private committing = false;
  constructor(readonly spec: EarthRealtimeResumeSpecV1, options: ActiveHuntStorageOptions = {}) {
    this.options = { ...options, key: `yautja-long-hunt.earth-realtime-v1.${spec.ownerSaveCreatedAt}.${spec.levelId}` };
  }
  private configurationMatches(save: ActiveHuntSaveV1): boolean {
    if (JSON.stringify(save.configuration) === JSON.stringify(this.spec.configuration)) return true;
    // The original city checkpoint predates these four fields. Only its genuinely
    // neutral clinical state can inherit the current, authorised owner/hull binding.
    // An explicit binding, injury or already frozen terminal is never reassigned.
    const added = ['prostheticsVisualV1', 'playerRecoverySpeedV1', 'playerInjuryModeV1', 'settlementOwnerV1'];
    if (TERMINAL in save.snapshot || added.some(key => key in save.configuration)) return false;
    const expected = this.spec.configuration, binding = expected.settlementOwnerV1;
    if (expected.prostheticsVisualV1 !== null || expected.playerRecoverySpeedV1 !== 1 || expected.playerInjuryModeV1 !== 'standard'
        || (binding !== null && (!binding || typeof binding !== 'object' || Array.isArray(binding)
          || binding.owner !== this.spec.ownerSaveCreatedAt || binding.owner !== this.spec.settlementContextV1?.owner
          || binding.hullInstanceId !== this.spec.settlementContextV1?.hullInstanceId))) return false;
    const upgraded = { ...save.configuration, prostheticsVisualV1: null, playerRecoverySpeedV1: 1,
      playerInjuryModeV1: 'standard', settlementOwnerV1: binding };
    return JSON.stringify(upgraded) === JSON.stringify(expected);
  }
  inspect(): EarthRealtimeResumeReadV1 {
    const result = loadActiveHuntSave(this.options);
    const compatibleIdentity = result.save ? checkActiveHuntCompatibility(result.save, {
      ownerSaveCreatedAt: this.spec.ownerSaveCreatedAt, missionId: this.spec.missionId,
      encounterRun: this.spec.encounterRun, difficultyId: this.spec.difficultyId,
    }).compatible : false;
    if (result.save && result.save.ownerSaveCreatedAt !== this.spec.ownerSaveCreatedAt)
      return { save: null, compatible: false, issue: 'foreign-save' };
    const pending = result.save ? terminalReceipt(result.save.snapshot) : null;
    const invalidTerminal = !!result.save && TERMINAL in result.save.snapshot && (!pending ||
      (pending.settlementV1 && (pending.settlementV1.owner !== this.spec.ownerSaveCreatedAt ||
        pending.settlementV1.levelId !== this.spec.levelId ||
        pending.settlementV1.hullInstanceId !== this.spec.settlementContextV1?.hullInstanceId)));
    const compatible = compatibleIdentity && !!result.save && !invalidTerminal && this.configurationMatches(result.save);
    return { save: result.save, compatible, issue: result.failure ?? (invalidTerminal ? 'terminal-invalid' : result.save && !compatible ? 'configuration-changed' : null) };
  }
  /** Resuming claims a new run identity so an older browser tab loses ownership. */
  start(expected: ActiveHuntSaveV1 | null = null): Result {
    const read = this.inspect();
    const runId = `earth-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
    if (expected) {
      if (!read.compatible || !read.save || read.save.runId !== expected.runId || read.save.sequence !== expected.sequence)
        return { ok: false, message: 'Cette reprise a changé. Rouvre le briefing pour lire le dernier point enregistré.' };
      const claimed = claimActiveHuntSave(expected, runId, this.options);
      if (!claimed.persisted || !claimed.save) return { ok: false, message: 'La reprise ne peut pas être réservée. Le point enregistré est conservé.' };
      this.active = { ...claimed.save, configuration: copy(this.spec.configuration) }; this.written = true; this.volatile = false;
      this.pending = terminalReceipt(claimed.save.snapshot); this.pendingWritten = !!this.pending; this.acknowledged = false;
      this.latest = null;
      return { ok: true, message: null };
    }
    if (read.save) return { ok: false, message: 'Une chasse est déjà enregistrée. Reprends-la ou choisis explicitement de recommencer.' };
    if (read.issue && read.issue !== 'storage-unavailable')
      return { ok: false, message: 'Le point enregistré ne peut pas être lu avec cette version. Il a été conservé.' };
    const now = new Date().toISOString();
    const { settlementContextV1: _context, ...identity } = this.spec;
    this.active = { version: 1, runtimeRevision: ACTIVE_HUNT_RUNTIME_REVISION, ...identity,
      runId, sequence: 0, startedAt: now, savedAt: now, snapshot: {}, retryCheckpoint: null };
    this.written = false; this.volatile = read.issue === 'storage-unavailable';
    this.latest = null; this.pending = null; this.pendingWritten = false; this.acknowledged = false;
    return { ok: true, message: this.volatile ? 'Le stockage local est indisponible : cette sortie reste jouable, sans reprise après fermeture.' : null };
  }
  restart(expected: ActiveHuntSaveV1): Result {
    const cleared = clearActiveHuntSave({ ...this.options, expectedRunId: expected.runId, expectedSequence: expected.sequence });
    if (!cleared.cleared) return { ok: false, message: 'Le point a changé ou ne peut pas être effacé. Il a été conservé.' };
    return this.start();
  }
  persist(payload: EarthRealtimeSnapshotV1): Result {
    if (this.pending) return { ok: false, message: 'Le relevé terminal attend son inscription ; la chasse ne peut plus écraser sa reprise.' };
    this.latest = copy(payload);
    if (!this.active) return { ok: false, message: 'La sortie ne possède pas de point de reprise.' };
    if (this.volatile) return { ok: true, message: null };
    const result = writeActiveHuntSave({ ...this.active, snapshot: payload.snapshot, retryCheckpoint: payload.retryCheckpoint,
      sequence: this.active.sequence + 1, savedAt: new Date().toISOString() }, this.options);
    if (!result.persisted || !result.save) return { ok: false,
      message: 'La dernière progression ne peut pas être enregistrée. Le précédent point de reprise est conservé.' };
    this.active = result.save; this.written = true;
    return { ok: true, message: null };
  }
  private ownsCheckpoint(allowFirstWrite = false): Result {
    if (!this.active) return { ok: false, message: 'Cette sortie ne possède plus de session active. Rouvre le briefing pour continuer.' };
    if (this.volatile) return { ok: true, message: null };
    const read = this.inspect();
    if (allowFirstWrite && !this.written && !read.save && !read.issue && this.latest) return { ok: true, message: null };
    if (!read.compatible || !read.save || read.save.runId !== this.active.runId || read.save.sequence !== this.active.sequence)
      return { ok: false, message: !this.written && !read.save
        ? 'Cette sortie n’a pas encore de point de reprise confirmé. Le relevé reste en attente.'
        : 'Cette chasse a été reprise ailleurs. Son registre ne peut pas être écrit depuis cette ancienne session.' };
    return { ok: true, message: null };
  }
  private persistTerminal(): Result {
    const ownership = this.ownsCheckpoint(true);
    if (!ownership.ok || !this.active || !this.pending) return ownership;
    if (this.pendingWritten || this.volatile) return { ok: true, message: null };
    const snapshot = copy(this.latest?.snapshot ?? this.active.snapshot);
    snapshot[TERMINAL] = { version: 1, receipt: this.pending as unknown as JsonObject };
    const result = writeActiveHuntSave({ ...this.active, snapshot,
      retryCheckpoint: this.latest ? this.latest.retryCheckpoint : this.active.retryCheckpoint,
      sequence: this.active.sequence + 1, savedAt: new Date().toISOString() }, this.options);
    if (!result.persisted || !result.save) return { ok: false,
      message: 'Le relevé final reste en attente. Le précédent point de reprise est conservé ; réessaie l’enregistrement.' };
    this.active = result.save; this.written = true; this.pendingWritten = true;
    return { ok: true, message: null };
  }
  /** Freeze the terminal in memory first, then in the owned sidecar. Never clear a checkpoint here. */
  prepareReceipt(receipt: EarthRealtimeResultV1): Result {
    const ownership = this.ownsCheckpoint(true);
    if (!ownership.ok || !this.active) return ownership;
    const fingerprint = earthRealtimeReceiptFingerprintV1(receipt);
    if (!fingerprint) return { ok: false, message: 'Le relevé terminal est invalide. La reprise est conservée.' };
    if (this.pending && earthRealtimeReceiptFingerprintV1(this.pending) !== fingerprint)
      return { ok: false, message: 'Un autre relevé final est déjà en attente pour cette sortie.' };
    if (!this.pending) {
      const context = this.spec.settlementContextV1;
      if (context && (context.owner !== this.spec.ownerSaveCreatedAt || !readEarthRealtimeIdentityV1({ ...context,
          version: 1, runId: this.active.runId, levelId: this.spec.levelId })))
        return { ok: false, message: 'Le relevé ne correspond pas au propriétaire de cette sortie.' };
      this.pending = copy({ ...receipt, ...(context ? { settlementV1: { ...context, version: 1 as const,
        runId: this.active.runId, levelId: this.spec.levelId } } : {}) });
    }
    return this.persistTerminal();
  }
  /** The campaign must acknowledge this exact terminal before its owned sidecar may be cleared. */
  finish(commit?: (receipt: EarthRealtimeResultV1) => boolean): Result {
    if (this.committing) return { ok: false, message: "L’inscription de ce relevé est déjà en cours." };
    if (this.acknowledged && !this.active) return { ok: true, message: null };
    if (!this.pending || !commit) return { ok: false, message: 'Le relevé terminal attend la confirmation du registre ; la reprise est conservée.' };
    if (!this.acknowledged) {
      const persisted = this.persistTerminal();
      if (!persisted.ok) return persisted;
      const ownership = this.ownsCheckpoint();
      if (!ownership.ok) return ownership;
      let accepted = false;
      this.committing = true;
      try { accepted = commit(copy(this.pending)) === true; } catch { accepted = false; }
      finally { this.committing = false; }
      if (!accepted) return { ok: false, message: 'Le registre n’a pas enregistré ce relevé. Il reste affiché et la reprise est conservée ; tu peux réessayer.' };
      this.acknowledged = true;
    }
    if (this.volatile) { this.active = null; this.written = false; return { ok: true, message: null }; }
    // Compare again after the campaign write: a callback or another tab can have claimed the sidecar meanwhile.
    const result = this.active && clearActiveHuntSave({ ...this.options, expectedRunId: this.active.runId, expectedSequence: this.active.sequence });
    if (!result || !result.cleared) return { ok: true, cleanupPending: true,
      message: 'Le relevé est inscrit. Son ancienne reprise reste conservée ; un nouvel acquittement ne rejouera pas cette inscription.' };
    this.written = false; this.active = null;
    return { ok: true, message: null };
  }
  get pendingReceiptPersisted(): boolean { return this.pendingWritten; }
  get pendingReceipt(): EarthRealtimeResultV1 | null { return this.pending ? copy(this.pending) : null; }
  get resumeSnapshot(): JsonObject | null { return this.written ? this.active?.snapshot ?? null : null; }
  get resumeRetryCheckpoint(): JsonObject | null { return this.written ? this.active?.retryCheckpoint ?? null : null; }
}
