/** Explicit admission of a contradictory, known legacy capture. Every result
 * is a draft until the existing campaign writer confirms its single write. */
import type { HunterAppearance, SaveGame } from '../types';
import { ACTIVE_HUNT_MAX_SERIALIZED_BYTES, activeHuntSnapshotChecksum, isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { SAVE_MAX_SERIALIZED_BYTES } from './campaignSaveLimitsV1';
import { initializeBiomaskCampaignV2, startBiomaskSortieV2, type BiomaskFlightV2 } from './biomaskCampaignV2';
import { hunterBiomaskIdentityV2 } from './biomaskIdentityV2';
import { biomaskOnlineV1, createBiomaskLifecycleV1, damageBiomaskV1, normalizeBiomaskLifecycleV1, type BiomaskLifecycleV1 } from './biomaskLifecycleV1';
import { normalizeReserveCaptureExpeditionV2, reserveCaptureCheckpointValidV2, reserveCaptureExpeditionSceneV2,
  type ReserveCaptureExpeditionSessionV2 } from './reserveCaptureExpeditionV2';

export type ReserveCaptureBiomaskReconcileCommandV4 = {
  type: 'reconcile-biomask-v4'; commandId: string; ownerCreatedAt: string; runId: string;
  expectedRevision: number; expectedLedgerRevision: number; expectedSnapshotChecksum: string | null;
  maskId: string; expectedCondition: number;
};
export interface ReserveCaptureBiomaskReconciliationV4 {
  version: 4; appliedRevision: number; command: ReserveCaptureBiomaskReconcileCommandV4;
  registryCondition: number;
  /** Exact original native envelope, retained even after later checkpoints. */
  sourceSnapshot: JsonObject | null;
}
export type ReserveCaptureBiomaskReconciliationPreviewV4 = {
  available: false; message: string;
} | {
  available: true; message: string; command: ReserveCaptureBiomaskReconcileCommandV4;
  sourceCondition: number; registryCondition: number; condition: number;
  location: BiomaskLifecycleV1['location']; forcedRemoval: boolean; hasSnapshot: boolean; sourceObserved: boolean;
};
type Session = ReserveCaptureExpeditionSessionV2;
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const integer = (value: unknown, min = 0): value is number => Number.isSafeInteger(value) && Number(value) >= min && Number(value) < 1_000_000_000;
const condition = (value: unknown): value is number => finite(value) && value >= 0 && value <= 100;
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const only = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).byteLength;
const unavailable = (message: string): ReserveCaptureBiomaskReconciliationPreviewV4 => ({ available: false, message });
function commandValid(raw: unknown): raw is ReserveCaptureBiomaskReconcileCommandV4 {
  return object(raw) && only(raw, ['type', 'commandId', 'ownerCreatedAt', 'runId', 'expectedRevision', 'expectedLedgerRevision', 'expectedSnapshotChecksum', 'maskId', 'expectedCondition']) &&
    raw.type === 'reconcile-biomask-v4' && typeof raw.commandId === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9:_.-]{2,119}$/.test(raw.commandId) &&
    ['ownerCreatedAt', 'runId', 'maskId'].every(key => typeof raw[key] === 'string' && (raw[key] as string).length > 0 && (raw[key] as string).length <= 256) &&
    integer(raw.expectedRevision, 1) && integer(raw.expectedLedgerRevision) && condition(raw.expectedCondition) &&
    (raw.expectedSnapshotChecksum === null || typeof raw.expectedSnapshotChecksum === 'string' && /^[a-z0-9]{1,16}$/.test(raw.expectedSnapshotChecksum));
}
function sourcePlayer(snapshot: JsonObject | null): Record<string, unknown> | null {
  return snapshot && object(snapshot.checkpoint) && object(snapshot.checkpoint.player) ? snapshot.checkpoint.player : null;
}
function sourceRuntime(snapshot: JsonObject | null, maskId: string): { runtime: BiomaskLifecycleV1; missing: boolean } | null {
  const player = sourcePlayer(snapshot), raw = player?.biomaskV1;
  if (raw === null) return null;
  if (raw === undefined) {
    const runtime = createBiomaskLifecycleV1(maskId, snapshot === null || player?.maskOn === true);
    return runtime ? { runtime, missing: true } : null;
  }
  // An unknown extension is preserved in the source, never silently dropped
  // by a normalizer while rewriting the only physical object.
  if (!object(raw) || !only(raw, ['version', 'maskId', 'location', 'condition', 'ground', 'operation']) ||
      raw.operation !== null || raw.ground !== null && (!object(raw.ground) || !only(raw.ground, ['x', 'y']))) return null;
  const runtime = normalizeBiomaskLifecycleV1(raw, maskId);
  return runtime ? { runtime, missing: false } : null;
}
function resolvedRuntime(snapshot: JsonObject | null, maskId: string, registryCondition: number): BiomaskLifecycleV1 | null {
  const source = sourceRuntime(snapshot, maskId);
  if (!source) return null;
  const nextCondition = Math.min(source.runtime.condition, registryCondition);
  if (snapshot === null && nextCondition === 0) {
    const broken = createBiomaskLifecycleV1(maskId, false)!; broken.condition = 0;
    return normalizeBiomaskLifecycleV1(broken, maskId);
  }
  if (nextCondition === 0 && source.runtime.location === 'worn' && source.runtime.condition > 0) {
    const player = sourcePlayer(snapshot);
    if (!player || !finite(player.x) || !finite(player.y) || !finite(player.width) || !finite(player.height) ||
        player.width <= 0 || player.height <= 0 || !finite(player.health) || player.health <= 0 || typeof player.grounded !== 'boolean') return null;
    // Use the real failure API and the checkpoint's exact body position. The
    // native runtime resolves the eventual ground impact as it normally does.
    const damaged = damageBiomaskV1(source.runtime, { amount: source.runtime.condition, hit: 'head' }, {
      x: player.x + player.width / 2, y: player.y + player.height, alive: true, grounded: player.grounded,
      dropPosition: { x: player.x + player.width / 2, y: player.y + player.height },
    });
    return damaged.accepted ? normalizeBiomaskLifecycleV1(damaged.state, maskId) : null;
  }
  return normalizeBiomaskLifecycleV1({ ...source.runtime, condition: nextCondition }, maskId);
}
function snapshotValid(snapshot: JsonObject | null, config: Session['config']): boolean {
  return snapshot === null || isBoundedJsonValue(snapshot) && bytes(snapshot) <= ACTIVE_HUNT_MAX_SERIALIZED_BYTES &&
    reserveCaptureCheckpointValidV2(snapshot, config);
}
function staysInWorld(runtime: BiomaskLifecycleV1, session: Pick<Session, 'config'>): boolean {
  const world = reserveCaptureExpeditionSceneV2(session.config)?.level.world;
  return !!world && [runtime.ground, runtime.operation?.ground].every(point => !point ||
    point.x >= 0 && point.x <= world.width && point.y >= (world.minY ?? 0) - 128 && point.y <= world.floorY + 32);
}

export function previewReserveCaptureBiomaskReconciliationV4(save: SaveGame, appearance: HunterAppearance): ReserveCaptureBiomaskReconciliationPreviewV4 {
  const raw = save.reserveCaptureExpeditionV2;
  if (!raw || raw.status !== 'active' || raw.biomaskV3 !== undefined || raw.biomaskReconciliationV4 !== undefined)
    return unavailable('Cette reprise n’attend pas une résolution d’ancien biomask.');
  const session = normalizeReserveCaptureExpeditionV2(raw, save.createdAt);
  if (!session || !snapshotValid(session.snapshot, session.config)) return unavailable('Cette archive ne peut pas être vérifiée. Elle reste intacte.');
  const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  if (save.biomaskCampaignV2 === undefined || !initialized.ok || !initialized.state)
    return unavailable('Le registre du biomask est indisponible. Aucune reprise corrigée n’est proposée.');
  if (initialized.state.activeSortie) return unavailable('Une autre sortie possède déjà ce biomask.');
  const maskId = hunterBiomaskIdentityV2(appearance);
  const piece = initialized.state.pieces.find(item => item.maskId === maskId);
  if (!maskId || !piece) return unavailable('La pièce sélectionnée ne correspond pas à un biomask enregistré.');
  if (piece.disposition === 'lost') return unavailable('Ce biomask est enregistré comme perdu. Cette reprise ne peut pas le recréer.');
  const player = sourcePlayer(session.snapshot), rawRuntime = player?.biomaskV1;
  if (object(rawRuntime) && rawRuntime.maskId !== maskId) return unavailable('Le masque de l’archive et celui de la tenue ne sont pas la même pièce.');
  if (object(rawRuntime) && rawRuntime.operation !== null) return unavailable('Un geste du masque est déjà interrompu dans cette archive. Sa chronologie reste conservée.');
  if (rawRuntime === null) return unavailable('Cette archive indique une absence de masque. Aucun nouvel objet ne sera créé.');
  const source = sourceRuntime(session.snapshot, maskId), runtime = resolvedRuntime(session.snapshot, maskId, piece.condition);
  if (!source || !runtime || !staysInWorld(runtime, session))
    return unavailable('Le relevé du masque contient un état non reconnu. Il reste conservé sans modification.');
  if (source.runtime.condition <= piece.condition) return unavailable('Les intégrités connues sont compatibles. Cette résolution n’est pas nécessaire.');
  const sourceChecksum = session.snapshot?.checksum;
  if (sourceChecksum !== undefined && typeof sourceChecksum !== 'string') return unavailable('L’empreinte de cette archive est illisible.');
  const command: ReserveCaptureBiomaskReconcileCommandV4 = {
    type: 'reconcile-biomask-v4', commandId: `capture-mask-reconcile:${session.config.sourceBatch}:${session.revision}:${initialized.state.revision}:${sourceChecksum ?? 'none'}`,
    ownerCreatedAt: save.createdAt, runId: session.config.sourceRunId, expectedRevision: session.revision,
    expectedLedgerRevision: initialized.state.revision, expectedSnapshotChecksum: sourceChecksum ?? null,
    maskId, expectedCondition: runtime.condition,
  };
  if (!commandValid(command)) return unavailable('Cette reprise dépasse les limites du registre.');
  return { available: true, message: 'Reprendre avec l’intégrité la plus faible connue conserve les dégâts. L’archive d’origine sera gardée.', command,
    sourceCondition: source.runtime.condition, registryCondition: piece.condition, condition: runtime.condition,
    location: runtime.location, forcedRemoval: runtime.operation?.forced === true, hasSnapshot: session.snapshot !== null, sourceObserved: !source.missing };
}

/** Validate the immutable source receipt, including its original native
 * envelope. Current gameplay checkpoints may advance; this source never does. */
export function normalizeReserveCaptureBiomaskReconciliationV4(raw: unknown, session: {
  ownerCreatedAt: string; revision: number; config: Session['config']; flight: BiomaskFlightV2;
}): ReserveCaptureBiomaskReconciliationV4 | null {
  if (!object(raw) || !only(raw, ['version', 'appliedRevision', 'command', 'registryCondition', 'sourceSnapshot']) || raw.version !== 4 ||
      !integer(raw.appliedRevision, 2) || raw.appliedRevision > session.revision || !commandValid(raw.command) ||
      raw.command.expectedRevision !== raw.appliedRevision - 1 || raw.command.ownerCreatedAt !== session.ownerCreatedAt ||
      raw.command.runId !== session.config.sourceRunId || raw.command.maskId !== session.flight.maskId ||
      !condition(raw.registryCondition) || raw.command.expectedCondition > raw.registryCondition ||
      raw.sourceSnapshot !== null && (!object(raw.sourceSnapshot) || !isBoundedJsonValue(raw.sourceSnapshot))) return null;
  const sourceSnapshot = raw.sourceSnapshot as JsonObject | null;
  if (!snapshotValid(sourceSnapshot, session.config) || raw.command.expectedSnapshotChecksum !== (sourceSnapshot?.checksum ?? null)) return null;
  const source = sourceRuntime(sourceSnapshot, raw.command.maskId);
  const seed = resolvedRuntime(sourceSnapshot, raw.command.maskId, raw.registryCondition);
  if (!source || !seed || source.runtime.condition <= raw.registryCondition || seed.condition !== raw.command.expectedCondition ||
      !same(seed, session.flight.seed) || !staysInWorld(seed, session)) return null;
  return { version: 4, appliedRevision: raw.appliedRevision, command: { ...raw.command }, registryCondition: raw.registryCondition,
    sourceSnapshot: sourceSnapshot === null ? null : structuredClone(sourceSnapshot) };
}
export function reserveCaptureBiomaskSequenceV4(session: Pick<Session, 'revision' | 'biomaskReconciliationV4'>): number {
  return session.revision - (session.biomaskReconciliationV4 ? session.biomaskReconciliationV4.appliedRevision - 1 : 0);
}
export function repeatedReserveCaptureBiomaskReconciliationV4(session: Session, command: unknown): boolean {
  return commandValid(command) && !!session.biomaskReconciliationV4 && same(session.biomaskReconciliationV4.command, command);
}
export function prepareReserveCaptureBiomaskReconciliationV4(save: SaveGame, appearance: HunterAppearance,
  command: ReserveCaptureBiomaskReconcileCommandV4): { ok: false; message: string } | {
    ok: true; message: string; session: Session; update: Pick<SaveGame, 'reserveCaptureExpeditionV2' | 'biomaskCampaignV2'>;
  } {
  const preview = previewReserveCaptureBiomaskReconciliationV4(save, appearance);
  if (!preview.available || !same(preview.command, command)) return { ok: false, message: preview.available ? 'Cette proposition a changé. Relis les intégrités avant de confirmer.' : preview.message };
  const old = normalizeReserveCaptureExpeditionV2(save.reserveCaptureExpeditionV2, save.createdAt)!;
  const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  const runtime = resolvedRuntime(old.snapshot, command.maskId, preview.registryCondition)!;
  const scene = reserveCaptureExpeditionSceneV2(old.config)!;
  const started = startBiomaskSortieV2(initialized.state!, { ownerCreatedAt: save.createdAt, expectedRevision: command.expectedLedgerRevision,
    runId: old.config.sourceRunId, missionId: scene.mission.id, maskId: command.maskId, legacyRuntime: runtime });
  if (!started.ok || !started.flight || started.repeated) return { ok: false, message: started.message };
  const snapshot = old.snapshot === null ? null : structuredClone(old.snapshot);
  if (snapshot) {
    const point = snapshot.checkpoint as JsonObject, player = point.player as JsonObject;
    // All other fields, including opaque extensions outside the known mask,
    // stay byte-equivalent after JSON serialization.
    const rawRuntime: unknown = structuredClone(runtime), rawFlight: unknown = structuredClone(started.flight);
    if (!isBoundedJsonValue(rawRuntime) || !isBoundedJsonValue(rawFlight))
      return { ok: false, message: 'Le relevé corrigé dépasse les limites du point de sauvegarde.' };
    player.biomaskV1 = rawRuntime;
    player.maskOn = biomaskOnlineV1(runtime);
    point.biomaskFlightV2 = rawFlight;
    snapshot.checksum = activeHuntSnapshotChecksum(JSON.stringify(point));
  }
  if (!snapshotValid(snapshot, old.config)) return { ok: false, message: 'La copie de reprise dépasse les limites du point de sauvegarde. L’original reste conservé.' };
  const session: Session = { ...old, revision: old.revision + 1, snapshot,
    biomaskV3: { version: 3, appearance: structuredClone(appearance), flight: started.flight, terminal: null },
    biomaskReconciliationV4: { version: 4, appliedRevision: old.revision + 1, command: { ...command },
      registryCondition: preview.registryCondition, sourceSnapshot: old.snapshot === null ? null : structuredClone(old.snapshot) },
    lastCommand: { type: 'reconcile-biomask-v4', expectedRevision: old.revision, commandId: command.commandId },
  };
  const normalized = normalizeReserveCaptureExpeditionV2(session, save.createdAt);
  if (!normalized) return { ok: false, message: 'La reprise corrigée n’a pas pu être vérifiée. L’original reste conservé.' };
  // The writer compares the replayed session's canonical JSON representation.
  // Use that validated representation after adding fields to an older object.
  const update = { reserveCaptureExpeditionV2: normalized, biomaskCampaignV2: started.state };
  // The writer uses the same limit. Refuse before retaining an impossible
  // pending write, and never truncate the original source to make room.
  if (bytes({ ...save, ...update }) > SAVE_MAX_SERIALIZED_BYTES - 128)
    return { ok: false, message: 'Cette sauvegarde est trop volumineuse pour conserver aussi l’archive d’origine. Aucune modification n’a été effectuée.' };
  return { ok: true, message: `Reprise confirmée à ${runtime.condition} % d’intégrité. L’archive d’origine est conservée.`, session: normalized, update };
}
