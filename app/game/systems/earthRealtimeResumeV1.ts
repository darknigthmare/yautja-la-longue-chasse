import { ACTIVE_HUNT_RUNTIME_REVISION, checkActiveHuntCompatibility, claimActiveHuntSave, clearActiveHuntSave, loadActiveHuntSave,
  writeActiveHuntSave, type ActiveHuntSaveV1, type ActiveHuntStorageOptions, type JsonObject } from './activeHuntSave';

export interface EarthRealtimeResumeSpecV1 {
  ownerSaveCreatedAt: string;
  levelId: string;
  missionId: string;
  difficultyId: string;
  encounterRun: number;
  configuration: JsonObject;
}
export interface EarthRealtimeSnapshotV1 { snapshot: JsonObject; retryCheckpoint: JsonObject | null; elapsed: number }
export type EarthRealtimeResumeReadV1 = { save: ActiveHuntSaveV1 | null; compatible: boolean; issue: string | null };
type Result = { ok: boolean; message: string | null };

/** A separate sidecar scoped to the campaign and this authored Earth level.
 * It shares the existing bounded envelope, archive-transfer protection and
 * compare-before-write rules; it never replaces the campaign hunt sidecar. */
export class EarthRealtimeSessionV1 {
  private readonly options: ActiveHuntStorageOptions;
  private active: ActiveHuntSaveV1 | null = null;
  private written = false;
  private volatile = false;
  constructor(readonly spec: EarthRealtimeResumeSpecV1, options: ActiveHuntStorageOptions = {}) {
    this.options = { ...options, key: `yautja-long-hunt.earth-realtime-v1.${spec.ownerSaveCreatedAt}.${spec.levelId}` };
  }
  inspect(): EarthRealtimeResumeReadV1 {
    const result = loadActiveHuntSave(this.options);
    const compatibleIdentity = result.save ? checkActiveHuntCompatibility(result.save, {
      ownerSaveCreatedAt: this.spec.ownerSaveCreatedAt, missionId: this.spec.missionId,
      encounterRun: this.spec.encounterRun, difficultyId: this.spec.difficultyId,
    }).compatible : false;
    if (result.save && result.save.ownerSaveCreatedAt !== this.spec.ownerSaveCreatedAt)
      return { save: null, compatible: false, issue: 'foreign-save' };
    const compatible = compatibleIdentity && !!result.save && JSON.stringify(result.save.configuration) === JSON.stringify(this.spec.configuration);
    return { save: result.save, compatible, issue: result.failure ?? (result.save && !compatible ? 'configuration-changed' : null) };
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
      this.active = claimed.save; this.written = true; this.volatile = false;
      return { ok: true, message: null };
    }
    if (read.save) return { ok: false, message: 'Une chasse est déjà enregistrée. Reprends-la ou choisis explicitement de recommencer.' };
    if (read.issue && read.issue !== 'storage-unavailable')
      return { ok: false, message: 'Le point enregistré ne peut pas être lu avec cette version. Il a été conservé.' };
    const now = new Date().toISOString();
    this.active = { version: 1, runtimeRevision: ACTIVE_HUNT_RUNTIME_REVISION, ...this.spec,
      runId, sequence: 0, startedAt: now, savedAt: now, snapshot: {}, retryCheckpoint: null };
    this.written = false; this.volatile = read.issue === 'storage-unavailable';
    return { ok: true, message: this.volatile ? 'Le stockage local est indisponible : cette sortie reste jouable, sans reprise après fermeture.' : null };
  }
  restart(expected: ActiveHuntSaveV1): Result {
    const cleared = clearActiveHuntSave({ ...this.options, expectedRunId: expected.runId, expectedSequence: expected.sequence });
    if (!cleared.cleared) return { ok: false, message: 'Le point a changé ou ne peut pas être effacé. Il a été conservé.' };
    return this.start();
  }
  persist(payload: EarthRealtimeSnapshotV1): Result {
    if (!this.active) return { ok: false, message: 'La sortie ne possède pas de point de reprise.' };
    if (this.volatile) return { ok: true, message: null };
    const result = writeActiveHuntSave({ ...this.active, snapshot: payload.snapshot, retryCheckpoint: payload.retryCheckpoint,
      sequence: this.active.sequence + 1, savedAt: new Date().toISOString() }, this.options);
    if (!result.persisted || !result.save) return { ok: false,
      message: 'La dernière progression ne peut pas être enregistrée. Le précédent point de reprise est conservé.' };
    this.active = result.save; this.written = true;
    return { ok: true, message: null };
  }
  /** A stale terminal callback may neither erase another tab nor settle its run. */
  finish(): Result {
    if (!this.active) return { ok: false, message: 'Cette sortie ne possède plus de session active. Rouvre le briefing pour continuer.' };
    // Two new tabs may start before either writes. A failed first write does
    // not grant terminal ownership; only an explicitly volatile launch skips it.
    if (this.volatile) {
      this.written = false; this.active = null;
      return { ok: true, message: null };
    }
    const read = this.inspect();
    if (!read.compatible || !read.save || read.save.runId !== this.active.runId || read.save.sequence !== this.active.sequence)
      return { ok: false, message: !this.written && !read.save
        ? 'Cette sortie n’a pas encore de point de reprise confirmé. Rouvre le briefing pour continuer.'
        : 'Cette chasse a été reprise ailleurs. Son registre ne peut pas être écrit depuis cette ancienne session.' };
    const result = clearActiveHuntSave({ ...this.options, expectedRunId: this.active.runId, expectedSequence: this.active.sequence });
    if (!result.cleared) return { ok: false, message: 'La fin de chasse attend la libération de son point de reprise.' };
    this.written = false; this.active = null;
    return { ok: true, message: null };
  }
  get resumeSnapshot(): JsonObject | null { return this.written ? this.active?.snapshot ?? null : null; }
  get resumeRetryCheckpoint(): JsonObject | null { return this.written ? this.active?.retryCheckpoint ?? null : null; }
}
