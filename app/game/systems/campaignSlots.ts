import { TRAINING_ARCHETYPES_V214, type TrainingArchetypeKeyV214 } from "../trainingArchetypesV214";
import { youthCampaignNeedsScene } from "./youthCampaign";
import { createOriginV151, isOriginIdV151 } from "./originsV151";
import { soloV66NeedsScene } from "./campaignSoloV66";
import { soloV67NeedsScene } from "./campaignSoloV67";
import { soloV68NeedsScene } from "./campaignSoloV68";
import { soloV69NeedsScene } from "./campaignSoloV69";
import { soloV70NeedsScene } from "./campaignSoloV70";
import { soloV90NeedsScene } from "./campaignSoloV90";
import { createNurseryCampaign } from "./nurseryCampaign";
import { GAME_CONTENT_VERSION } from "../buildInfo";
import { defaultSave, parseSaveImport, SAVE_STORAGE_KEY, SAVE_VERSION, SAVE_MAX_SERIALIZED_BYTES } from "../save";
import type { SaveGame } from "../types";
import { heritageClaimOfCampaignV152, heritageMaskLabelV152, heritageTestamentOfCampaignV152, heritageWeaponLabelV152, receiveHeritageV152 } from "./heritageV152";
import { createHardcoreStateV155, hardcoreDeathRecordedV155, hardcoreStatusV155, type HardcoreStatusV155 } from "./hardcoreV155";
import { blackGodSacrificedV162, blackGodStatusV162, type BlackGodStatusV162 } from "./blackGodV162";
import { exileChronicleClosedV1, exileFinaleStatusV1, type ExileFinaleStatusV1 } from "./exileFinaleStateV1";
import { lifePathRetiredV1 } from "./lifePathsV1";
import { successionSourceGateV6, successionReadoutV6, type SuccessionReadoutV6 } from "./successionV6";
import type { EnforcerPursuitPersistenceV5, EnforcerPursuitRunV5 } from "./enforcerPursuitV5";
import { ARCHIVE_TRANSFER_JOURNAL_KEY, archiveTransferPending } from "./archiveTransferGuard";
import { applyArchiveTransaction, withArchiveTransferLock, type ArchiveStorage, type ArchiveReplacement } from "./archiveTransaction";
import { createCompleteArchive, importCompleteArchive, parseCompleteArchive, prepareCompleteArchiveImport, COMPLETE_ARCHIVE_FORMAT, type CompleteArchive } from "./completeArchive";
import { createDefaultShipProgression, SHIP_PROGRESSION_STORAGE_KEY, SHIP_PROGRESSION_VERSION } from "./progression";
import { ACTIVE_HUNT_STORAGE_KEY, ACTIVE_HUNT_SAVE_VERSION } from "./activeHuntSave";
import { PIT_SAVE_STORAGE_KEY, pitSaveStorageKey, loadPitSave, PIT_SAVE_VERSION } from "./pitSave";
import { PIT_REPLAY_STORAGE_KEY, pitReplayStorageKey, PIT_REPLAY_STORAGE_VERSION, normalizePitReplayArchive } from "./pitReplayStorage";
import { isMenuSceneKeyV1 } from "./menuSceneKeyV1";
import {currentSpaceRescueMissionR1EF} from './spaceRescuePresenceR1EF';
import {currentSpaceRescueRecoveryR1EH, spaceRescueRecoveryActiveR1EH} from './spaceRescueRecoveryPresenceR1EH';

export const CAMPAIGN_SLOT_IDS = [1, 2, 3, 4, 5] as const;
export const CAMPAIGN_MANUAL_COUNT = 10;
export const CAMPAIGN_AUTO_COUNT = 2;
export const CAMPAIGN_SLOT_VERSION = 1;
export type CampaignSlotId = typeof CAMPAIGN_SLOT_IDS[number];
export type CampaignResumeLocation = "new-game" | "prologue" | "youth-training" | "deck" | "clan-ship" | "rescue-transport" | "wolf-castle" | "buried-cradle" | "planet-arrival" | "homeworld" | "mission" | "game-reserve";
export type CampaignCheckpointId = `manual-${number}` | `auto-${number}`;
export type CampaignSlotFailure = "storage-unavailable" | "read-failed" | "write-failed" | "quota-exceeded" | "unconfirmed-write" | "lock-unavailable" | "protected-save" | "future-version" | "invalid-slot" | "slot-occupied" | "slots-full" | "empty-slot" | "missing-checkpoint" | "save-conflict" | "owner-conflict" | "migration-required" | "recovery-required" | "invalid-archive" | "invalid-location" | "too-large";
export interface CampaignCheckpointSummary {
  id: CampaignCheckpointId; kind: "manual" | "auto"; index: number; label: string;
  savedAt: string; hasActiveHunt: boolean; playTimeSeconds: number; resumeLocation: CampaignResumeLocation;
  /** Menu scenery V1: fine-grained place ("homeworld:ash-marches"). Cosmetic; absent on older checkpoints. */
  menuSceneKey?: string;
}
interface Checkpoint extends CampaignCheckpointSummary { archive: CompleteArchive }
interface SlotDocument {
  format: "yautja-campaign-slot"; version: 1; id: CampaignSlotId; revision: number;
  ownerCreatedAt: string; label: string; nextAutoIndex: 1 | 2;
  lastCheckpointId: CampaignCheckpointId; checkpoints: Checkpoint[];
  /** Receipts survive replacement of this slot's hunter. They grant no goods. */
  inheritedTestamentsV6?: string[];
}
export interface CampaignSlotSummary {
  id: CampaignSlotId; status: "empty" | "ready" | "blocked"; revision: number;
  ownerCreatedAt: string | null; hunterName: string; label: string;
  checkpoints: CampaignCheckpointSummary[]; lastCheckpointId: CampaignCheckpointId | null;
  failure: CampaignSlotFailure | null; recoveryAvailable: boolean;
  /** V155: état Hardcore de la campagne qui représente la partie ; absent pour une partie normale. */
  hardcoreV155?: Exclude<HardcoreStatusV155, "none">;
  /** V162: Black God (hors canon) : victoire ou sacrifice ; absent tant que l'épreuve n'est pas remportée. */
  blackGodV162?: Exclude<BlackGodStatusV162, "none">;
  /** Exile finale of a Bad Blood; "closed" after a lost last hunt. */
  exileFinaleV1?: Exclude<ExileFinaleStatusV1, "none">;
  /** Derived from the validated life-path journal; a retired chronicle remains readable. */
  lifePathRetiredV1?: boolean;
}
/** V155: options fixées à la création d'une partie (proposé : le mode Hardcore ne change plus ensuite). */
export interface CampaignCreationOptionsV155 { hardcore?: boolean; trainingBody?: TrainingArchetypeKeyV214 }
export interface CampaignSlotCatalog {
  status: "ready" | "blocked" | "unavailable"; failure: CampaignSlotFailure | null;
  slots: CampaignSlotSummary[]; activeSlotId: CampaignSlotId | null;
  legacy: "empty" | "available" | "migrated" | "blocked";
  workspaceRecoveryAvailable?: boolean;
  /** V152: legs scellés dans une partie, offerts à la création d'une nouvelle partie. */
  heritageOffers?: CampaignHeritageOfferV152[];
}
export interface CampaignHeritageOfferV152 {
  slotId: CampaignSlotId; testamentId: string; hunterName: string; maskLabel: string; weaponLabel: string;
  /** Déjà reçu par une partie (emplacement connu, ou campagne de travail non attribuée). */
  /** Killed in the last hunt: no mask, no weapon, no honour. */
  legendOnly?: true;
  claimed: boolean; claimedBySlotId: CampaignSlotId | null;
  /** A seal alone does not close the living hunter's career. */
  eligible: boolean; reason: string; sourceRevision: number; sourceOwnerCreatedAt: string; sourceUpdatedAt: string;
}
export interface CampaignSuccessionPreviewV6 {
  readonly targetSlotId: CampaignSlotId; readonly sourceSlotId: CampaignSlotId;
  readonly sourceOwnerCreatedAt: string; readonly sourceRevision: number; readonly sourceUpdatedAt: string;
  readonly heirName: string; readonly originId: string | null;
  readonly options: Readonly<CampaignCreationOptionsV155>; readonly readout: SuccessionReadoutV6;
}
export interface CampaignSuccessionPreparationV6 {
  ok: boolean; failure: CampaignSlotFailure | null; message: string; preview: CampaignSuccessionPreviewV6 | null;
}
// Review is read-only. Only this object, in this storage session, can confirm
// these exact source bytes and this exact new hunter. A copied JSON is no token.
const successionPlansV6 = new WeakMap<CampaignSuccessionPreviewV6, {
  storage: ArchiveStorage; preimage: Map<string, string | null>; previewJson: string;
  document: SlotDocument; serialized: string; historicalKeys: string[];
}>();
export interface CampaignSlotResult {
  ok: boolean; failure: CampaignSlotFailure | null; message: string; catalog: CampaignSlotCatalog;
  save: SaveGame | null; slotId: CampaignSlotId | null; checkpoint: CampaignCheckpointSummary | null;
}
export interface CampaignCheckpointOptions {
  kind: "manual" | "auto"; index?: number; expectedRevision: number; location?: CampaignResumeLocation;
  /** Menu scenery V1: recorded on the checkpoint when well-formed, silently ignored otherwise. */
  menuSceneKey?: string | null;
}
export const CAMPAIGN_SLOT_IMPORT_MAX_BYTES = SAVE_MAX_SERIALIZED_BYTES;
export interface CampaignSlotImportPreview {
  readonly slotId: CampaignSlotId; readonly ownerCreatedAt: string; readonly hunterName: string;
  readonly updatedAt: string; readonly playTimeSeconds: number; readonly resumeLocation: CampaignResumeLocation;
  readonly sourceFormat: "export-save" | "legacy-save"; readonly hasActiveHunt: boolean;
  readonly warnings: readonly string[];
}
export interface CampaignSlotImportPreparation {
  ok: boolean; failure: CampaignSlotFailure | null; message: string; preview: CampaignSlotImportPreview | null;
}
export interface CampaignSlotImportRuntime {
  /** The menu that requested this import must still own its selection. */
  isCurrent?: () => boolean;
  /** Supplied lazily by the browser owner; the storage service stays independent
   * of the Canvas bundle and refuses a physical checkpoint without its reader. */
  readEnforcerResume?: (persistence: EnforcerPursuitPersistenceV5, run: EnforcerPursuitRunV5) => Promise<boolean>;
}
// An import confirmation is ephemeral, bound to this storage object and exact
// read-only preimages. JSON or a copied preview cannot grant a write capability.
const campaignImportPlans = new WeakMap<CampaignSlotImportPreview, {
  storage: ArchiveStorage; serialized: string; preimage: Map<string, string | null>; historicalKeys?: string[];
}>();
const SLOT_PREFIX = "yautja-long-hunt.campaign-slot.";
// A single setItem commits all 12 references and their full snapshots together.
// Browsers may refuse earlier at their own quota; no existing data is deleted.
const MAX_SLOT_BYTES = 36 * 1024 * 1024;
const MAX_REVISION = 1_000_000_000;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const bytes = (v: string) => new TextEncoder().encode(v).byteLength;
const iso = (v: unknown): v is string => typeof v === "string" && v.length <= 128 && Number.isFinite(Date.parse(v));
const slotIdValid = (v: unknown): v is CampaignSlotId => CAMPAIGN_SLOT_IDS.includes(v as CampaignSlotId);
const locationValid = (v: unknown): v is CampaignResumeLocation => ["new-game", "prologue", "youth-training", "deck", "clan-ship", "rescue-transport", "wolf-castle", "buried-cradle", "planet-arrival", "homeworld", "mission", "game-reserve"].includes(v as string);
const rescueTransportActive = (save:SaveGame):boolean => {
  if (spaceRescueRecoveryActiveR1EH(currentSpaceRescueRecoveryR1EH(save))) return true;
  const transport = currentSpaceRescueMissionR1EF(save)?.readout.transport;
  return !!transport && transport.phase !== 'closed';
};
export const campaignSlotStorageKey = (id: CampaignSlotId): string => {
  if (!slotIdValid(id)) throw new Error("Invalid campaign slot");
  return SLOT_PREFIX + id;
};
function browserStorage(): ArchiveStorage | null { try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; } }
class Refusal extends Error { constructor(readonly failure: CampaignSlotFailure, message: string) { super(message); } }
function fail(failure: CampaignSlotFailure, message: string): never { throw new Refusal(failure, message); }
const summary = (c: Checkpoint): CampaignCheckpointSummary => ({ id: c.id, kind: c.kind, index: c.index, label: c.label,
  savedAt: c.savedAt, hasActiveHunt: c.hasActiveHunt, playTimeSeconds: c.playTimeSeconds, resumeLocation: c.resumeLocation,
  ...(c.menuSceneKey === undefined ? {} : { menuSceneKey: c.menuSceneKey }) });
function checkArchive(raw: string): CompleteArchive {
  const parsed = parseCompleteArchive(raw);
  if (!parsed.archive) fail(parsed.failure === "future-version" ? "future-version" : "invalid-archive", "Une archive intégrale est illisible ou incompatible. Elle reste intacte.");
  return parsed.archive;
}
function parseSlot(raw: string, id: CampaignSlotId): SlotDocument {
  if (raw.length > MAX_SLOT_BYTES || bytes(raw) > MAX_SLOT_BYTES) fail("too-large", "La partie dépasse la taille autorisée.");
  let v: unknown; try { v = JSON.parse(raw); } catch { return fail("invalid-slot", "Cette partie est illisible."); }
  if (record(v) && typeof v.version === "number" && v.version > CAMPAIGN_SLOT_VERSION) fail("future-version", "Cette partie vient d’une version plus récente.");
  if (!record(v) || v.format !== "yautja-campaign-slot" || v.version !== 1 || v.id !== id ||
    !Number.isInteger(v.revision) || Number(v.revision) < 1 || Number(v.revision) > MAX_REVISION || !iso(v.ownerCreatedAt) ||
    typeof v.label !== "string" || v.label.length > 80 || ![1, 2].includes(v.nextAutoIndex as number) ||
    !Array.isArray(v.checkpoints) || !v.checkpoints.length || v.checkpoints.length > 12) fail("invalid-slot", "Le registre de cette partie est invalide.");
  const source = v as unknown as SlotDocument;
  if (source.inheritedTestamentsV6 !== undefined && (!Array.isArray(source.inheritedTestamentsV6) ||
      source.inheritedTestamentsV6.length > 4096 || new Set(source.inheritedTestamentsV6).size !== source.inheritedTestamentsV6.length ||
      !source.inheritedTestamentsV6.every(claim => typeof claim === 'string' && claim.startsWith('testament:') &&
        claim.length <= 160 && iso(claim.slice('testament:'.length)))))
    fail("invalid-slot", "Le registre des legs reçus par cette partie est illisible. Il reste protégé.");
  const ids = new Set<string>();
  const checkpoints = source.checkpoints.map(c => {
    if (!record(c) || !["manual", "auto"].includes(c.kind) || !Number.isInteger(c.index) || c.index < 1 ||
      c.index > (c.kind === "manual" ? 10 : 2) || c.id !== `${c.kind}-${c.index}` || ids.has(c.id) ||
      !iso(c.savedAt) || !locationValid(c.resumeLocation) || typeof c.label !== "string" || c.label.length > 80 ||
      typeof c.hasActiveHunt !== "boolean" || !Number.isFinite(c.playTimeSeconds) || c.playTimeSeconds < 0 ||
      (c.menuSceneKey !== undefined && !isMenuSceneKeyV1(c.menuSceneKey))) fail("invalid-slot", "Un emplacement de sauvegarde est invalide.");
    ids.add(c.id);
    const archive = checkArchive(JSON.stringify(c.archive));
    if (archive.campaign.createdAt !== source.ownerCreatedAt || c.hasActiveHunt !== !!archive.attachments.activeHunt ||
      c.playTimeSeconds !== archive.campaign.profile.playTimeSeconds || (c.hasActiveHunt !== (c.resumeLocation === "mission")) ||
      (c.resumeLocation === "prologue" && archive.campaign.prologue?.status !== "active") ||
      (c.resumeLocation === "youth-training" && !archive.campaign.youthTraining) ||
      (c.resumeLocation === "clan-ship" && !archive.campaign.clanShipDocking) ||
      (c.resumeLocation === "rescue-transport" && !rescueTransportActive(archive.campaign)) ||
      (c.resumeLocation === "wolf-castle" && (!archive.campaign.wolfCastle || archive.campaign.wolfCastle.status === 'departed')) ||
      (c.resumeLocation === 'buried-cradle' && (!archive.campaign.buriedCradle || !['active', 'suspended'].includes(archive.campaign.buriedCradle.status))) ||
      (c.resumeLocation === "planet-arrival" && !archive.campaign.planetArrival) ||
      (c.resumeLocation === "game-reserve" && !archive.campaign.gameReserveV66)) fail("owner-conflict", "Une sauvegarde ne correspond pas à sa partie.");
    return { ...c, archive } as Checkpoint;
  });
  if (!ids.has(source.lastCheckpointId)) fail("invalid-slot", "La dernière sauvegarde est absente.");
  return { ...source, checkpoints };
}
interface SlotRead { raw: string | null; document: SlotDocument | null; failure: CampaignSlotFailure | null; recovery: SlotDocument | null }
function readSlot(storage: ArchiveStorage, id: CampaignSlotId): SlotRead {
  const key = campaignSlotStorageKey(id), raw = storage.getItem(key);
  if (raw === null) {
    const backup = storage.getItem(key + ".backup");
    if (backup === null) return { raw, document: null, failure: null, recovery: null };
    try { return { raw, document: null, failure: "recovery-required", recovery: parseSlot(backup, id) }; }
    catch (error) { return { raw, document: null, failure: error instanceof Refusal ? error.failure : "invalid-slot", recovery: null }; }
  }
  try { return { raw, document: parseSlot(raw, id), failure: null, recovery: null }; }
  catch (error) {
    const failure = error instanceof Refusal ? error.failure : "invalid-slot";
    // Never downgrade a future document through an older recovery copy.
    let recovery: SlotDocument | null = null;
    if (failure !== "future-version") { try { const backup = storage.getItem(key + ".backup"); if (backup) recovery = parseSlot(backup, id); } catch { /* keep both originals */ } }
    return { raw, document: null, failure, recovery };
  }
}
function readWorkingCampaign(storage: ArchiveStorage): { save: SaveGame | null; raw: string | null; recovered: boolean } {
  const raw = storage.getItem(SAVE_STORAGE_KEY), backup = storage.getItem(SAVE_STORAGE_KEY + ".backup");
  const primary = raw === null ? null : parseSaveImport(raw), recovery = backup === null ? null : parseSaveImport(backup);
  if (primary?.failure === "future-version" || recovery?.failure === "future-version") fail("future-version", "Une campagne plus récente reste protégée, y compris sa copie de secours.");
  if (primary?.save) return { save: primary.save, raw, recovered: false };
  if (recovery?.save) return { save: recovery.save, raw, recovered: true };
  if (raw !== null || backup !== null) fail("protected-save", "La campagne actuelle est illisible. Exportez-la ou récupérez-la avant de changer de partie.");
  return { save: null, raw, recovered: false };
}
export function loadCampaignSlots(storage: ArchiveStorage | null = browserStorage()): CampaignSlotCatalog {
  const empty = (id: CampaignSlotId): CampaignSlotSummary => ({ id, status: "empty", revision: 0, ownerCreatedAt: null, hunterName: "", label: `Partie ${id}`, checkpoints: [], lastCheckpointId: null, failure: null, recoveryAvailable: false });
  const catalog: CampaignSlotCatalog = { status: "ready", failure: null, slots: CAMPAIGN_SLOT_IDS.map(empty), activeSlotId: null, legacy: "empty" };
  if (!storage) return { ...catalog, status: "unavailable", failure: "storage-unavailable", legacy: "blocked" };
  try {
    const reads = new Map<CampaignSlotId, SlotRead>();
    for (const id of CAMPAIGN_SLOT_IDS) {
      const read = readSlot(storage, id), doc = read.document;
      reads.set(id, read);
      catalog.slots[id - 1] = doc ? { id, status: "ready", revision: doc.revision, ownerCreatedAt: doc.ownerCreatedAt,
        hunterName: doc.checkpoints.find(c => c.id === doc.lastCheckpointId)!.archive.campaign.profile.hunterName,
        label: doc.label, checkpoints: doc.checkpoints.map(summary), lastCheckpointId: doc.lastCheckpointId, failure: null, recoveryAvailable: false }
        : { ...empty(id), status: read.failure ? "blocked" : "empty", ownerCreatedAt: read.recovery?.ownerCreatedAt ?? null, failure: read.failure, recoveryAvailable: !!read.recovery };
    }
    let current: ReturnType<typeof readWorkingCampaign>;
    try { current = readWorkingCampaign(storage); }
    catch(error) { catalog.workspaceRecoveryAvailable = error instanceof Refusal && error.failure === "protected-save"; throw error; }
    catalog.workspaceRecoveryAvailable = current.recovered;
    if (current.save) {
      const owned = catalog.slots.filter(s => s.ownerCreatedAt === current.save!.createdAt);
      if (owned.length > 1) fail("owner-conflict", "Plusieurs parties revendiquent la même identité.");
      catalog.activeSlotId = owned[0]?.id ?? null;
      catalog.legacy = owned.length ? "migrated" : "available";
    }
    if (archiveTransferPending(storage)) fail("protected-save", "Un transfert attend sa récupération. Les parties restent protégées.");
    catalog.heritageOffers = heritageOffersV152(storage, catalog, current.save, reads);
    for (const slot of slotCampaignsV152(storage, catalog, current.save, false, reads)) {
      const status = hardcoreStatusV155(slot.latest);
      if (status !== "none") catalog.slots[slot.slotId - 1].hardcoreV155 = status;
      const blackGod = blackGodStatusV162(slot.latest);
      if (blackGod !== "none") catalog.slots[slot.slotId - 1].blackGodV162 = blackGod;
      const exile = exileFinaleStatusV1(slot.latest);
      if (exile !== "none") catalog.slots[slot.slotId - 1].exileFinaleV1 = exile;
      if (slot.latest && lifePathRetiredV1(slot.latest)) catalog.slots[slot.slotId - 1].lifePathRetiredV1 = true;
    }
  } catch (error) { catalog.status = "blocked"; catalog.failure = error instanceof Refusal ? error.failure : "read-failed"; catalog.legacy = "blocked"; }
  return catalog;
}
function requireAvailable(storage: ArchiveStorage): void {
  if (archiveTransferPending(storage)) fail("protected-save", "Un transfert ou une autre session protège les sauvegardes.");
}
function requireSlot(storage: ArchiveStorage, id: CampaignSlotId, revision?: number): { raw: string; document: SlotDocument } {
  if (!slotIdValid(id)) fail("invalid-slot", "Numéro de partie invalide.");
  const read = readSlot(storage, id);
  if (!read.document) fail(read.failure ?? "empty-slot", read.recovery ? "Une copie de secours est disponible. Récupérez cette partie d’abord." : "Cette partie est vide ou protégée.");
  if (revision !== undefined && read.document.revision !== revision) fail("save-conflict", "La partie a changé dans une autre session. Actualisez la liste.");
  return { raw: read.raw!, document: read.document };
}
function guardedSet(storage: ArchiveStorage, key: string, value: string, before: string | null): void {
  requireAvailable(storage);
  if (storage.getItem(key) !== before) fail("save-conflict", "Une autre session a modifié cette sauvegarde.");
  try { storage.setItem(key, value); }
  catch (error) {
    // setItem can persist before throwing: do not claim failure/success by guess.
    try { if (storage.getItem(key) === value) return; } catch { fail("unconfirmed-write", "L’écriture n’a pas pu être confirmée. Actualisez sans fermer cette session."); }
    if (record(error) && (error.name === "QuotaExceededError" || error.code === 22 || error.code === 1014)) fail("quota-exceeded", "Stockage plein. Les sauvegardes précédentes restent intactes.");
    fail("write-failed", "L’écriture a été refusée. Les données précédentes restent disponibles.");
  }
  let stored: string | null; try { stored = storage.getItem(key); } catch { return fail("unconfirmed-write", "L’écriture n’a pas pu être relue. Actualisez avant de réessayer."); }
  if (stored !== value) fail("save-conflict", "Une autre session a remplacé l’écriture. Aucune réussite n’est annoncée.");
}
function persistSlot(storage: ArchiveStorage, doc: SlotDocument, before: string | null): void {
  const key = campaignSlotStorageKey(doc.id);
  const previous = before === null ? null : parseSlot(before, doc.id);
  const backup = before === null ? null : storage.getItem(key + ".backup");
  const recovered = backup === null ? null : parseSlot(backup, doc.id);
  const received = inheritedSlotTestamentsV6(doc, previous, recovered);
  const serialized = JSON.stringify({ ...doc, ...(received.length ? { inheritedTestamentsV6: received } : {}) });
  parseSlot(serialized, doc.id);
  if (previous !== null) {
    // Both copies retain the monotone claim set, even if the primary later
    // becomes unreadable and the player explicitly restores its backup.
    const preserved = received.length ? JSON.stringify({ ...previous, inheritedTestamentsV6: received }) : before!;
    guardedSet(storage, key + ".backup", preserved, backup);
  }
  guardedSet(storage, key, serialized, before);
}
function inheritedSlotTestamentsV6(...documents: (SlotDocument | null)[]): string[] {
  const claims = new Set<string>();
  for (const doc of documents) {
    if (!doc) continue;
    for (const id of doc.inheritedTestamentsV6 ?? []) claims.add(id);
    for (const checkpoint of doc.checkpoints) {
      const id = heritageClaimOfCampaignV152(checkpoint.archive.campaign);
      if (id) claims.add(id);
    }
  }
  if (claims.size > 4096) fail("protected-save", "Le registre de transmission est plein ; ses reçus restent conservés.");
  return [...claims].sort();
}
/** LocalStorage can enumerate the immutable rescue archives produced by the
 * existing replacement/recovery services. Older minimal storage adapters have
 * no such namespace; current slot receipts still protect their replacements. */
function historicalSuccessionKeysV6(storage: ArchiveStorage): string[] {
  const indexed = storage as ArchiveStorage & { readonly length?: number; key?: (index: number) => string | null };
  if (typeof indexed.key !== 'function' || typeof indexed.length !== 'number') return [];
  if (!Number.isSafeInteger(indexed.length) || indexed.length < 0 || indexed.length > 10000)
    fail("protected-save", "L’inventaire des archives de secours ne peut pas être vérifié.");
  const keys: string[] = [];
  for (let index = 0; index < indexed.length; index++) {
    const key = indexed.key(index);
    if (key && /^yautja-long-hunt\.campaign-slot\.(?:[1-5]\.replaced\.|workspace-recovery\.|legacy\.)/.test(key)) keys.push(key);
  }
  return [...new Set(keys)].sort();
}
function historicalSuccessionClaimsV6(storage: ArchiveStorage) {
  const keys = historicalSuccessionKeysV6(storage), preimage = new Map<string, string | null>();
  const claims = new Map<string, CampaignSlotId | null>();
  const addClaim = (campaign: unknown, slot: CampaignSlotId | null) => {
    const claim = heritageClaimOfCampaignV152(campaign);
    if (claim) {
      if (!claim.startsWith('testament:') || claim.length > 160 || !iso(claim.slice('testament:'.length)))
        fail("protected-save", "Un reçu d’héritage conservé est illisible. Son archive reste protégée.");
      claims.set(claim, slot);
    }
  };
  for (const key of keys) {
    const raw = storage.getItem(key); preimage.set(key, raw);
    if (raw === null) fail("save-conflict", "Une archive de secours a disparu pendant sa lecture.");
    let value: unknown; try { value = JSON.parse(raw); } catch { fail("protected-save", "Une archive de secours de lignée est illisible. Aucune nouvelle transmission autorisée."); }
    if (record(value) && typeof value.version === 'number' && value.version > 1)
      fail("future-version", "Une archive de secours plus récente peut réserver ce legs. Elle reste protégée.");
    if (!record(value) || value.version !== 1) fail("protected-save", "Le registre d’une ancienne transmission est illisible.");
    const replaced = key.match(/^yautja-long-hunt\.campaign-slot\.([1-5])\.replaced\.(.+)$/);
    if (replaced) {
      const slot = Number(replaced[1]) as CampaignSlotId;
      if (value.format !== 'yautja-replaced-campaign' || !record(value.slot)) fail("protected-save", "L’ancienne partie remplacée ne peut pas être relue.");
      const document = parseSlot(JSON.stringify(value.slot), slot);
      if (encodeURIComponent(document.ownerCreatedAt) !== replaced[2]) fail("owner-conflict", "L’ancienne partie ne correspond pas à son archive de secours.");
      for (const claim of inheritedSlotTestamentsV6(document)) claims.set(claim, slot);
      const latest = checkArchive(JSON.stringify(value.latest));
      if (latest.campaign.createdAt !== document.ownerCreatedAt) fail("owner-conflict", "La dernière chronique conservée a un autre propriétaire.");
      addClaim(latest.campaign, slot);
    } else {
      const isLegacy = key.startsWith(SLOT_PREFIX + 'legacy.');
      if (value.format !== (isLegacy ? 'yautja-legacy-slot-source' : 'yautja-protected-workspace') ||
          !Array.isArray(value.original) || value.original.length > 24)
        fail("protected-save", "Une copie de récupération ne peut pas confirmer ses anciens reçus.");
      for (const entry of value.original) {
        if (!record(entry) || typeof entry.key !== 'string' || (entry.raw !== null && typeof entry.raw !== 'string'))
          fail("protected-save", "Une entrée du secours est illisible.");
        if (typeof entry.raw !== 'string') continue;
        // A recovery archive intentionally contains damaged bytes. A readable
        // claim still reserves its legacy; no claim is invented from broken JSON.
        let nested: unknown; try { nested = JSON.parse(entry.raw); } catch { continue; }
        const sourceSlot = entry.key.match(/^yautja-long-hunt\.campaign-slot\.([1-5])(?:\.backup)?$/);
        if (sourceSlot && record(nested)) {
          if (typeof nested.version === 'number' && nested.version > CAMPAIGN_SLOT_VERSION) fail("future-version", "Une partie future est conservée dans ce secours.");
          const document = parseSlot(entry.raw, Number(sourceSlot[1]) as CampaignSlotId);
          for (const claim of inheritedSlotTestamentsV6(document)) claims.set(claim, document.id);
        } else if (entry.key === SAVE_STORAGE_KEY || entry.key === SAVE_STORAGE_KEY + '.backup') {
          if (record(nested) && typeof nested.version === 'number' && nested.version > SAVE_VERSION) fail("future-version", "Une campagne future est conservée dans ce secours.");
          addClaim(nested, null);
        }
      }
    }
  }
  if (JSON.stringify(historicalSuccessionKeysV6(storage)) !== JSON.stringify(keys) || [...preimage].some(([key, raw]) => storage.getItem(key) !== raw))
    fail("save-conflict", "L’inventaire des secours a changé pendant sa lecture.");
  return { keys, preimage, claims };
}
function snapshotWorking(storage: ArchiveStorage): { archive: CompleteArchive; rawCampaign: string | null; preimage: Map<string, string | null> } {
  const current = readWorkingCampaign(storage);
  if (!current.save) fail("empty-slot", "Aucune campagne active à sauvegarder.");
  const sourceKeys = [SAVE_STORAGE_KEY, SAVE_STORAGE_KEY + ".backup", ACTIVE_HUNT_STORAGE_KEY, SHIP_PROGRESSION_STORAGE_KEY,
    PIT_SAVE_STORAGE_KEY, PIT_REPLAY_STORAGE_KEY, pitSaveStorageKey(current.save.createdAt), pitReplayStorageKey(current.save.createdAt)];
  const preimage = new Map(sourceKeys.map(key => [key, storage.getItem(key)]));
  if (preimage.get(SAVE_STORAGE_KEY) !== current.raw) fail("save-conflict", "La campagne a changé avant sa capture.");
  const overrides = new Map<string, string>();
  // Reading a recovered primary is non-destructive; migration retains its raw bytes.
  if (current.recovered) overrides.set(SAVE_STORAGE_KEY, JSON.stringify(current.save));
  // The old unscoped PIT key is adopted only with an explicit matching owner.
  const scopedPit = pitSaveStorageKey(current.save.createdAt);
  if (storage.getItem(scopedPit) === null && storage.getItem(PIT_SAVE_STORAGE_KEY) !== null) {
    const legacy = loadPitSave({ storage, expectedOwnerSaveCreatedAt: current.save.createdAt });
    if (legacy.failure !== "owner-conflict" && !legacy.save) fail(legacy.failure === "future-version" ? "future-version" : "invalid-archive", "L’ancien dossier THE PIT est illisible ; il n’a pas été ignoré.");
    if (legacy.save) overrides.set(scopedPit, JSON.stringify(legacy.save));
  }
  const scopedReplay = pitReplayStorageKey(current.save.createdAt), oldReplay = storage.getItem(PIT_REPLAY_STORAGE_KEY);
  if (storage.getItem(scopedReplay) === null && oldReplay !== null) {
    let value: unknown; try { value = JSON.parse(oldReplay); } catch { fail("invalid-archive", "L’ancien replay est illisible ; il reste protégé."); }
    if (record(value) && Number(value.version) > PIT_REPLAY_STORAGE_VERSION) fail("future-version", "L’ancien replay vient d’une version plus récente.");
    if (!record(value) || !iso(value.ownerSaveCreatedAt)) fail("invalid-archive", "L’ancien replay n’a pas de propriétaire valide.");
    if (value.ownerSaveCreatedAt === current.save.createdAt) {
      const replay = normalizePitReplayArchive(value);
      if (!replay) fail("invalid-archive", "L’ancien replay est incompatible et n’a pas été ignoré.");
      overrides.set(scopedReplay, JSON.stringify(replay));
    }
  }
  const view: ArchiveStorage = { getItem: key => overrides.get(key) ?? storage.getItem(key), setItem: () => { throw new Error("read-only snapshot"); }, removeItem: () => { throw new Error("read-only snapshot"); } };
  let archive: CompleteArchive;
  try { archive = createCompleteArchive(current.save, view).archive; }
  catch (error) { return fail("invalid-archive", error instanceof Error ? error.message : "L’état complet ne peut pas être sauvegardé."); }
  if ([...preimage].some(([key, raw]) => storage.getItem(key) !== raw)) fail("save-conflict", "La campagne ou une annexe a changé pendant sa capture.");
  return { archive, rawCampaign: current.raw, preimage };
}
/** A scene key naming another resume location (e.g. "clan-ship:conseil" saved as "deck") is stale and dropped. */
function menuSceneKeyFits(key: string | null | undefined, resumeLocation: CampaignResumeLocation): key is string {
  if (!isMenuSceneKeyV1(key)) return false;
  const head = key.split(":")[0];
  return !locationValid(head) || head === resumeLocation;
}
function checkpoint(archive: CompleteArchive, kind: "manual" | "auto", index: number, location: CampaignResumeLocation, menuSceneKey?: string | null): Checkpoint {
  const hasActiveHunt = !!archive.attachments.activeHunt;
  const resumeLocation = archive.campaign.prologue?.status === "active" ? "prologue"
    : soloV90NeedsScene(archive.campaign.soloV90) || soloV70NeedsScene(archive.campaign.soloV70) || soloV69NeedsScene(archive.campaign.soloV69) || soloV68NeedsScene(archive.campaign.soloV68) || soloV67NeedsScene(archive.campaign.soloV67) || soloV66NeedsScene(archive.campaign.soloV66) || youthCampaignNeedsScene(archive.campaign.youthTraining) ? "youth-training"
    : archive.campaign.prologue?.status === "completed" && location === "youth-training" ? "homeworld"
    : archive.campaign.prologue?.status === "completed" && (location === "prologue" || location === "new-game") ? "homeworld"
    : hasActiveHunt ? "mission"
    : rescueTransportActive(archive.campaign) ? 'rescue-transport'
    : location === 'rescue-transport' ? 'deck'
    : archive.campaign.planetArrival ? 'planet-arrival'
    : archive.campaign.wolfCastle && archive.campaign.wolfCastle.status !== 'departed' ? 'wolf-castle'
    : archive.campaign.buriedCradle && ['active', 'suspended'].includes(archive.campaign.buriedCradle.status) ? 'buried-cradle'
    : location === 'wolf-castle' || location === 'planet-arrival' || location === 'buried-cradle' ? 'deck'
    : archive.campaign.clanShipDocking?.status === "aboard" || archive.campaign.clanShipDocking?.status === "approach" ? "clan-ship"
    : location === "clan-ship" ? archive.campaign.clanShipDocking ? "clan-ship" : "deck"
    : location === "game-reserve" ? archive.campaign.gameReserveV66 ? "game-reserve" : "deck"
    : location === "mission" || location === "prologue" ? "deck" : location;
  return { id: `${kind}-${index}`, kind, index, label: kind === "manual" ? `Sauvegarde manuelle ${index}` : `Autosauvegarde ${index}`,
    savedAt: new Date().toISOString(), hasActiveHunt, playTimeSeconds: archive.campaign.profile.playTimeSeconds, resumeLocation,
    ...(menuSceneKeyFits(menuSceneKey, resumeLocation) ? { menuSceneKey } : {}), archive };
}
function initialDocument(id: CampaignSlotId, archive: CompleteArchive, name: string, location: CampaignResumeLocation): SlotDocument {
  const first = checkpoint(archive, "auto", 1, location);
  const claim = heritageClaimOfCampaignV152(archive.campaign);
  return { format: "yautja-campaign-slot", version: 1, id, revision: 1, ownerCreatedAt: archive.campaign.createdAt,
    label: name.trim().slice(0, 80) || `Partie ${id}`, nextAutoIndex: 2, lastCheckpointId: first.id, checkpoints: [first],
    ...(claim ? { inheritedTestamentsV6: [claim] } : {}) };
}
/** Export time/build labels describe the envelope, not a changed campaign. All game data stays in the comparison. */
function archiveProgressJson(archive: CompleteArchive): string {
  return JSON.stringify({ format: archive.format, version: archive.version, campaign: archive.campaign, attachments: archive.attachments },
    (_key, value: unknown) => record(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value);
}
function replaceCheckpoint(storage: ArchiveStorage, id: CampaignSlotId, options: CampaignCheckpointOptions, preimageOut?: Map<string, string | null>): Checkpoint {
  if (!options || !Number.isInteger(options.expectedRevision) || options.expectedRevision < 1) fail("save-conflict", "Une révision observée est requise pour sauvegarder.");
  const { raw, document: doc } = requireSlot(storage, id, options.expectedRevision);
  if (doc.revision >= MAX_REVISION) fail("protected-save", "La révision maximale est atteinte.");
  if (!["manual", "auto"].includes(options.kind) || (options.location !== undefined && !locationValid(options.location))) fail("invalid-location", "Type ou lieu de sauvegarde invalide.");
  const index = options.kind === "auto" ? doc.nextAutoIndex : options.index;
  if (!Number.isInteger(index) || Number(index) < 1 || Number(index) > (options.kind === "manual" ? 10 : 2)) fail("missing-checkpoint", "Choisissez un des dix emplacements manuels.");
  const snapshot = snapshotWorking(storage);
  if (snapshot.archive.campaign.createdAt !== doc.ownerCreatedAt) fail("owner-conflict", "Cette partie n’est pas la campagne active.");
  const last = doc.checkpoints.find(c => c.id === doc.lastCheckpointId)!;
  const lastLocation = last.resumeLocation;
  // An omitted scene key keeps the last recorded one while the resume location is unchanged.
  let next = checkpoint(snapshot.archive, options.kind, index!, options.location ?? lastLocation, options.menuSceneKey);
  if (options.menuSceneKey == null && next.menuSceneKey === undefined && last.menuSceneKey !== undefined && next.resumeLocation === last.resumeLocation)
    next = { ...next, menuSceneKey: last.menuSceneKey };
  const unchangedAuto = options.kind === "auto" && next.resumeLocation === last.resumeLocation && next.menuSceneKey === last.menuSceneKey &&
    archiveProgressJson(next.archive) === archiveProgressJson(last.archive);
  if (unchangedAuto) {
    // A no-op must not bypass the recovery protection normally enforced by persistSlot.
    const backup = storage.getItem(campaignSlotStorageKey(id) + ".backup");
    if (backup !== null) parseSlot(backup, id);
  }
  if ([...snapshot.preimage].some(([key, raw]) => storage.getItem(key) !== raw)) fail("save-conflict", "La campagne ou une annexe a changé avant sa sauvegarde.");
  snapshot.preimage.forEach((raw, key) => preimageOut?.set(key, raw));
  if (unchangedAuto) {
    requireAvailable(storage);
    if (storage.getItem(campaignSlotStorageKey(id)) !== raw) fail("save-conflict", "La partie a changé avant sa confirmation.");
    // Keep the latest durable checkpoint, its timestamp, revision and next rotation intact.
    return last;
  }
  persistSlot(storage, { ...doc, revision: doc.revision + 1, nextAutoIndex: options.kind === "auto" ? index === 1 ? 2 : 1 : doc.nextAutoIndex,
    lastCheckpointId: next.id, checkpoints: [...doc.checkpoints.filter(c => c.id !== next.id), next] }, raw);
  return next;
}
type MutationValue = { slotId?: CampaignSlotId; checkpoint?: Checkpoint; save?: SaveGame };
async function mutation(storage: ArchiveStorage | null, operation: (storage: ArchiveStorage) => MutationValue): Promise<CampaignSlotResult> {
  const refused = (failure: CampaignSlotFailure, message: string): CampaignSlotResult => ({ ok: false, failure, message, catalog: loadCampaignSlots(storage), save: null, slotId: null, checkpoint: null });
  if (!storage) return refused("storage-unavailable", "Le stockage local est indisponible.");
  const locked = await withArchiveTransferLock((): CampaignSlotResult => {
    try {
      requireAvailable(storage);
      const value = operation(storage);
      return { ok: true, failure: null, message: "Sauvegarde confirmée.", catalog: loadCampaignSlots(storage), save: value.save ?? null,
        slotId: value.slotId ?? null, checkpoint: value.checkpoint ? summary(value.checkpoint) : null };
    } catch (error) { return refused(error instanceof Refusal ? error.failure : "read-failed", error instanceof Error ? error.message : "La lecture a échoué ; aucune réussite n’est annoncée."); }
  });
  return locked.acquired ? locked.value : refused("lock-unavailable", locked.reason);
}
function importedCampaign(serialized: string): { save: SaveGame; sourceFormat: CampaignSlotImportPreview["sourceFormat"] } {
  const parsed = parseSaveImport(serialized);
  const invalidArchiveMessage = "JSON de campagne illisible, trop volumineux ou incompatible. Aucune archive locale modifiée.";
  if (!parsed.save && parsed.failure !== "invalid-save")
    fail(parsed.failure === "future-version" ? "future-version" : parsed.failure === "too-large" ? "too-large" : "invalid-archive", invalidArchiveMessage);
  const value: unknown = JSON.parse(serialized.replace(/^\uFEFF/, ""));
  const envelope = record(value) && value.format === "yautja-long-hunt.save-export";
  const payload = envelope ? value.save : value;
  // Owner-bound records (including gauntlets) can fail schema validation before
  // normalization. Keep the slot's specific owner refusal for campaign-shaped
  // files, while still requiring full validation before offering any import.
  if (record(payload) && record(payload.profile) && record(payload.missionProgress) &&
      (!iso(payload.createdAt) || parsed.save && parsed.save.createdAt !== payload.createdAt))
    fail("owner-conflict", "Le fichier ne contient pas une identité de propriétaire valide et conservable. Aucun propriétaire n’est créé.");
  if (!parsed.save) fail("invalid-archive", invalidArchiveMessage);
  return { save: parsed.save, sourceFormat: envelope ? "export-save" : "legacy-save" };
}
function inspectCampaignImport(data: ArchiveStorage, id: CampaignSlotId, serialized: string) {
  if (!slotIdValid(id)) fail("invalid-slot", "Choisissez un des cinq emplacements.");
  requireAvailable(data);
  const parsed = importedCampaign(serialized), owner = parsed.save.createdAt;
  const keys = [...CAMPAIGN_SLOT_IDS.flatMap(slotId => [campaignSlotStorageKey(slotId), campaignSlotStorageKey(slotId) + ".backup"]),
    ARCHIVE_TRANSFER_JOURNAL_KEY, SAVE_STORAGE_KEY, SAVE_STORAGE_KEY + ".backup", ACTIVE_HUNT_STORAGE_KEY, SHIP_PROGRESSION_STORAGE_KEY,
    PIT_SAVE_STORAGE_KEY, PIT_REPLAY_STORAGE_KEY, pitSaveStorageKey(owner), pitReplayStorageKey(owner)];
  const preimage = new Map(keys.map(key => [key, data.getItem(key)]));
  const target = campaignSlotStorageKey(id);
  if (preimage.get(target) !== null || preimage.get(target + ".backup") !== null)
    fail("slot-occupied", "L’import exige un emplacement entièrement vide, sans archive ni copie de secours. Aucun remplacement permis.");
  const owners = new Set<string>();
  // A valid primary does not validate its backup. Inspect every copy separately
  // so hidden corruption/future data and a previous owner remain protected.
  for (const slotId of CAMPAIGN_SLOT_IDS) {
    for (const key of [campaignSlotStorageKey(slotId), campaignSlotStorageKey(slotId) + ".backup"]) {
      const raw = preimage.get(key);
      if (raw !== null && raw !== undefined) {
        try { owners.add(parseSlot(raw, slotId).ownerCreatedAt); }
        catch (error) { fail(error instanceof Refusal && error.failure === "future-version" ? "future-version" : "protected-save", "Une partie ou sa copie de secours est protégée. Récupérez-la avant un import."); }
      }
    }
  }
  for (const key of [SAVE_STORAGE_KEY, SAVE_STORAGE_KEY + ".backup"]) {
    const raw = preimage.get(key);
    if (raw !== null && raw !== undefined) {
      try {
        const workingOwner = importedCampaign(raw).save.createdAt;
        owners.add(workingOwner);
        for (const scopedKey of [pitSaveStorageKey(workingOwner), pitReplayStorageKey(workingOwner)])
          if (!preimage.has(scopedKey)) preimage.set(scopedKey, data.getItem(scopedKey));
      }
      catch (error) { fail(error instanceof Refusal && error.failure === "future-version" ? "future-version" : "protected-save", "La campagne de travail ou sa copie de secours est protégée. Aucun import ne la contourne."); }
    }
  }
  if (owners.has(owner)) fail("owner-conflict", "Ce propriétaire existe déjà dans une partie, une copie de secours ou la campagne de travail. Le clonage est refusé.");
  const catalog = loadCampaignSlots(data);
  if (catalog.status !== "ready" || catalog.workspaceRecoveryAvailable)
    fail(catalog.failure ?? "recovery-required", "Les archives doivent être disponibles sans récupération en attente avant l’import.");
  if (catalog.legacy === "available") fail("migration-required", "Conservez d’abord la campagne non attribuée dans un emplacement.");
  let historicalKeys: string[] | undefined;
  const incomingClaim = heritageClaimOfCampaignV152(parsed.save);
  if (incomingClaim) {
    const working = readWorkingCampaign(data).save;
    const claimed = heritageClaimsV152(slotCampaignsV152(data, catalog, working, true), working);
    const history = historicalSuccessionClaimsV6(data); historicalKeys = history.keys;
    history.preimage.forEach((value, key) => preimage.set(key, value));
    history.claims.forEach((value, key) => claimed.set(key, value));
    for (const key of [SAVE_STORAGE_KEY, SAVE_STORAGE_KEY + '.backup']) {
      const raw = preimage.get(key); if (raw == null) continue;
      const old = parseSaveImport(raw).save, claim = heritageClaimOfCampaignV152(old);
      if (claim) claimed.set(claim, null);
    }
    if (claimed.has(incomingClaim)) fail("owner-conflict", "Ce legs a déjà été reçu sur cet appareil. L’import ne peut pas créer un second descendant de la même transmission.");
  }
  const campaignRaw = JSON.stringify(parsed.save);
  const importWarnings: string[] = [];
  let shipForImport = preimage.get(SHIP_PROGRESSION_STORAGE_KEY) ?? null;
  if (shipForImport !== null) {
    let ship: unknown;
    try { ship = JSON.parse(shipForImport); } catch { fail("invalid-archive", "La progression locale du vaisseau est illisible et reste protégée."); }
    if (record(ship) && Number(ship.version) > SHIP_PROGRESSION_VERSION)
      fail("future-version", "La progression locale du vaisseau vient d’une version plus récente et reste protégée.");
    if (!record(ship) || ![1, 2, SHIP_PROGRESSION_VERSION].includes(ship.version as number) || !iso(ship.updatedAt) ||
      (ship.ownerSaveCreatedAt !== undefined && !iso(ship.ownerSaveCreatedAt)) ||
      (ship.version === SHIP_PROGRESSION_VERSION && !iso(ship.ownerSaveCreatedAt)))
      fail("invalid-archive", "La progression locale du vaisseau est incompatible et reste protégée.");
    // Historic export can adopt an unowned legacy sidecar using its date. A
    // foreign campaign import must require explicit ownership instead.
    if (ship.ownerSaveCreatedAt !== owner) {
      shipForImport = null;
      importWarnings.push(ship.ownerSaveCreatedAt === undefined
        ? "La progression locale ancienne du vaisseau n’a pas de propriétaire explicite : elle reste intacte et n’est pas importée."
        : "Le vaisseau appartient à une autre campagne et n’est pas importé.");
    }
  }
  // Capture matching local annexes without claiming or migrating anything.
  // Foreign annexes remain in storage. The complete-archive schema supplies
  // its existing default progression projection if no matching sidecar exists;
  // the imported SaveGame, story flags and acquired ships are never changed.
  const view: ArchiveStorage = { getItem: key => key === SAVE_STORAGE_KEY ? campaignRaw : key === SHIP_PROGRESSION_STORAGE_KEY ? shipForImport : preimage.get(key) ?? null,
    setItem: () => { throw new Error("read-only import preview"); }, removeItem: () => { throw new Error("read-only import preview"); } };
  let captured: ReturnType<typeof createCompleteArchive>;
  try { captured = createCompleteArchive(parsed.save, view, parsed.save.updatedAt); }
  catch (error) { fail("invalid-archive", error instanceof Error ? error.message : "Une annexe compatible ne peut pas être capturée."); }
  const archive = checkArchive(captured.serialized);
  const document = initialDocument(id, archive, parsed.save.profile.hunterName, parsed.save.gameReserveV66 ? "game-reserve" : "deck");
  if ([...preimage].some(([key, raw]) => data.getItem(key) !== raw)) fail("save-conflict", "Les archives ont changé pendant la prévisualisation. Relisez le fichier.");
  requireAvailable(data);
  return { parsed, document, preimage, historicalKeys, warnings: [...importWarnings, ...captured.warnings] };
}
/** Read-only validation. No slot, active owner, story step or annex is written. */
export function prepareCampaignSlotImport(id: CampaignSlotId, serialized: string, storage: ArchiveStorage | null = browserStorage()): CampaignSlotImportPreparation {
  if (!storage) return { ok: false, failure: "storage-unavailable", message: "Le stockage local est indisponible.", preview: null };
  try {
    const inspected = inspectCampaignImport(storage, id, serialized), save = inspected.parsed.save, first = inspected.document.checkpoints[0];
    const preview: CampaignSlotImportPreview = Object.freeze({ slotId: id, ownerCreatedAt: save.createdAt, hunterName: save.profile.hunterName,
      updatedAt: save.updatedAt, playTimeSeconds: save.profile.playTimeSeconds, resumeLocation: first.resumeLocation,
      sourceFormat: inspected.parsed.sourceFormat, hasActiveHunt: first.hasActiveHunt, warnings: Object.freeze([...inspected.warnings]) });
    campaignImportPlans.set(preview, { storage, serialized, preimage: inspected.preimage, historicalKeys: inspected.historicalKeys });
    return { ok: true, failure: null, message: "Fichier validé en lecture seule. Confirmez son archivage dans cet emplacement vide.", preview };
  } catch (error) { return { ok: false, failure: error instanceof Refusal ? error.failure : "read-failed", message: error instanceof Error ? error.message : "La lecture a échoué.", preview: null }; }
}
/** Explicit confirmation commits one complete slot document atomically under
 * the existing cross-tab lock. It never runs a workspace archive transfer. */
export async function importCampaignSlot(preview: CampaignSlotImportPreview, storage: ArchiveStorage | null = browserStorage(),
  runtime: CampaignSlotImportRuntime = {}): Promise<CampaignSlotResult> {
  const plan = campaignImportPlans.get(preview);
  // Decoding may need a lazily loaded runtime. It is read-only and happens
  // before requesting the write lock. The exact plan, owner and storage bytes
  // are checked again under that lock after every asynchronous wait.
  if (plan && storage && plan.storage === storage) {
    try {
      if (runtime.isCurrent && !runtime.isCurrent()) fail("save-conflict", "Cette sélection de menu a changé. Relisez le fichier avant de confirmer l’import.");
      const campaign = importedCampaign(plan.serialized).save;
      if (campaign.createdAt !== preview.ownerCreatedAt) fail("owner-conflict", "Le propriétaire du fichier a changé.");
      const run = campaign.enforcerPursuitV5?.active;
      if (run?.persistence) {
        if (!runtime.readEnforcerResume) fail("invalid-archive", "Le lecteur du terrain doit vérifier le point de reprise de l’interception avant son import.");
        const readable = await runtime.readEnforcerResume(run.persistence, run);
        if (runtime.isCurrent && !runtime.isCurrent()) fail("save-conflict", "Cette sélection de menu a changé pendant la lecture du terrain. Aucun import effectué.");
        if (!readable) fail("invalid-archive", "Le point de reprise de l’interception ne peut pas être relu par cette version. Aucune archive locale modifiée.");
      }
    } catch (error) {
      return { ok: false, failure: error instanceof Refusal ? error.failure : "invalid-archive",
        message: error instanceof Refusal ? error.message : "Le terrain n’a pas pu être vérifié. Réessayez l’import ; les archives locales restent intactes.",
        catalog: loadCampaignSlots(storage), save: null, slotId: null, checkpoint: null };
    }
  }
  const result = await mutation(storage, data => {
    if (runtime.isCurrent && !runtime.isCurrent()) fail("save-conflict", "Cette sélection de menu n’est plus active. Aucun import effectué.");
    const plan = campaignImportPlans.get(preview);
    if (!plan || plan.storage !== data) fail("save-conflict", "Cette prévisualisation n’appartient pas à cette session de stockage. Relisez le fichier.");
    if (plan.historicalKeys && JSON.stringify(historicalSuccessionKeysV6(data)) !== JSON.stringify(plan.historicalKeys))
      fail("save-conflict", "Les anciennes transmissions ont changé depuis l’aperçu. Relisez le fichier.");
    if ([...plan.preimage].some(([key, raw]) => data.getItem(key) !== raw)) fail("save-conflict", "Les archives ont changé depuis votre prévisualisation. Aucun import effectué ; relisez le fichier.");
    const inspected = inspectCampaignImport(data, preview.slotId, plan.serialized);
    if (inspected.document.ownerCreatedAt !== preview.ownerCreatedAt) fail("owner-conflict", "Le propriétaire du fichier a changé.");
    if ([...plan.preimage].some(([key, raw]) => data.getItem(key) !== raw)) fail("save-conflict", "Les archives ont changé avant la confirmation.");
    persistSlot(data, inspected.document, null);
    campaignImportPlans.delete(preview);
    return { slotId: preview.slotId, checkpoint: inspected.document.checkpoints[0] };
  });
  return result.ok ? { ...result, message: `Campagne archivée dans la partie ${result.slotId}, sans activation. Utilisez Continuer ou Charger une partie pour la reprendre.` } : result;
}
/** Copies the old complete party into an empty slot. Original known keys are never deleted or changed. */
export async function migrateLegacyCampaignSlot(storage: ArchiveStorage | null = browserStorage()): Promise<CampaignSlotResult> {
  return mutation(storage, data => {
    const catalog = loadCampaignSlots(data);
    if (catalog.status !== "ready") fail(catalog.failure ?? "protected-save", "La campagne existante reste protégée.");
    if (catalog.activeSlotId) return { slotId: catalog.activeSlotId };
    if (catalog.legacy === "empty") return {};
    if (catalog.slots.some(s => s.status === "blocked")) fail("protected-save", "Récupérez les parties protégées avant de migrer une campagne non attribuée.");
    const id = catalog.slots.find(s => s.status === "empty")?.id;
    if (!id) fail("slots-full", "Les cinq parties sont occupées. L’ancienne campagne reste intacte.");
    const { archive, rawCampaign } = snapshotWorking(data), owner = archive.campaign.createdAt;
    const keys = [SAVE_STORAGE_KEY, SAVE_STORAGE_KEY + ".backup", ACTIVE_HUNT_STORAGE_KEY, SHIP_PROGRESSION_STORAGE_KEY,
      PIT_SAVE_STORAGE_KEY, PIT_REPLAY_STORAGE_KEY, pitSaveStorageKey(owner), pitReplayStorageKey(owner)];
    const original = keys.map(key => ({ key, raw: data.getItem(key) }));
    const protectionKey = SLOT_PREFIX + "legacy." + encodeURIComponent(owner);
    const preserved = data.getItem(protectionKey);
    if (preserved === null) guardedSet(data, protectionKey, JSON.stringify({ format: "yautja-legacy-slot-source", version: 1, ownerCreatedAt: owner, original }), null);
    else {
      let value: unknown; try { value = JSON.parse(preserved); } catch { fail("protected-save", "La copie originale de migration est illisible."); }
      if (!record(value) || value.format !== "yautja-legacy-slot-source" || value.version !== 1 || value.ownerCreatedAt !== owner) fail("protected-save", "La copie originale de migration est protégée.");
    }
    if (data.getItem(SAVE_STORAGE_KEY) !== rawCampaign || original.some(e => data.getItem(e.key) !== e.raw)) fail("save-conflict", "L’ancienne campagne a changé pendant sa migration.");
    const doc = initialDocument(id, archive, "Partie existante", archive.attachments.activeHunt ? "mission" : "deck");
    persistSlot(data, doc, null);
    return { slotId: id, checkpoint: doc.checkpoints[0] };
  });
}
/** V152: the campaign that represents a slot now (working copy for the active slot, else its last checkpoint). */
function slotCampaignsV152(storage: ArchiveStorage, catalog: CampaignSlotCatalog, working: SaveGame | null, includeBackups: boolean, reads?: ReadonlyMap<CampaignSlotId, SlotRead>) {
  const result: { slotId: CampaignSlotId; latest: SaveGame | null; all: SaveGame[]; inheritedTestamentsV6: string[] }[] = [];
  for (const id of CAMPAIGN_SLOT_IDS) {
    const all: SaveGame[] = []; const receiptDocuments: SlotDocument[] = []; let latest: SaveGame | null = null;
    const read = reads?.get(id) ?? readSlot(storage, id);
    if (read.document) {
      receiptDocuments.push(read.document);
      all.push(...read.document.checkpoints.map(c => c.archive.campaign));
      latest = read.document.checkpoints.find(c => c.id === read.document!.lastCheckpointId)!.archive.campaign;
      if (catalog.activeSlotId === id && working && working.createdAt === read.document.ownerCreatedAt) { latest = working; all.push(working); }
    }
    if (includeBackups) {
      if (!read.document && storage.getItem(campaignSlotStorageKey(id)) !== null) {
        fail("protected-save", "Une partie illisible peut contenir une réclamation de legs.");
      }
      const backup = storage.getItem(campaignSlotStorageKey(id) + ".backup");
      if (backup !== null) { const doc = parseSlot(backup, id); receiptDocuments.push(doc); all.push(...doc.checkpoints.map(c => c.archive.campaign)); }
      if (read.recovery) { receiptDocuments.push(read.recovery); all.push(...read.recovery.checkpoints.map(c => c.archive.campaign)); }
    }
    result.push({ slotId: id, latest, all, inheritedTestamentsV6: inheritedSlotTestamentsV6(...receiptDocuments) });
  }
  return result;
}
function heritageClaimsV152(campaigns: ReturnType<typeof slotCampaignsV152>, working: SaveGame | null): Map<string, CampaignSlotId | null> {
  const claims = new Map<string, CampaignSlotId | null>();
  for (const slot of campaigns) {
    for (const id of slot.inheritedTestamentsV6) claims.set(id, slot.slotId);
    for (const campaign of slot.all) { const id = heritageClaimOfCampaignV152(campaign); if (id) claims.set(id, slot.slotId); }
  }
  const workingClaim = heritageClaimOfCampaignV152(working);
  if (workingClaim && !claims.has(workingClaim)) claims.set(workingClaim, null);
  return claims;
}
function heritageOffersV152(storage: ArchiveStorage, catalog: CampaignSlotCatalog, working: SaveGame | null, reads: ReadonlyMap<CampaignSlotId, SlotRead>): CampaignHeritageOfferV152[] {
  let campaigns: ReturnType<typeof slotCampaignsV152>;
  try { campaigns = slotCampaignsV152(storage, catalog, working, true, reads); }
  catch { return []; }
  const claims = heritageClaimsV152(campaigns, working);
  let historyRefusal = '';
  try { historicalSuccessionClaimsV6(storage).claims.forEach((slotId, id) => claims.set(id, slotId)); }
  catch (error) { historyRefusal = error instanceof Error ? error.message : 'Les anciennes transmissions ne peuvent pas être vérifiées.'; }
  const workingBackup = storage.getItem(SAVE_STORAGE_KEY + ".backup");
  if (workingBackup !== null) {
    const parsed = parseSaveImport(workingBackup);
    if (!parsed.save) return [];
    const claim = heritageClaimOfCampaignV152(parsed.save); if (claim && !claims.has(claim)) claims.set(claim, null);
  }
  return campaigns.flatMap(slot => {
    const testament = heritageTestamentOfCampaignV152(slot.latest);
    const gate = slot.latest ? successionSourceGateV6(slot.latest) : null;
    return testament ? [{ slotId: slot.slotId, testamentId: testament.id, hunterName: testament.legend.hunterName,
      maskLabel: heritageMaskLabelV152(testament.maskId), weaponLabel: heritageWeaponLabelV152(testament.weaponId),
      ...(testament.trigger === "bad-blood-e2" ? { legendOnly: true as const } : {}),
      claimed: claims.has(testament.id), claimedBySlotId: claims.get(testament.id) ?? null,
      eligible: gate?.allowed === true && !historyRefusal, reason: historyRefusal || gate?.reason || "",
      sourceRevision: catalog.slots[slot.slotId - 1].revision,
      sourceOwnerCreatedAt: slot.latest!.createdAt, sourceUpdatedAt: slot.latest!.updatedAt }] : [];
  });
}
/** Accept the original Hardcore options argument and the later origin selection. */
function normalizeCampaignCreationV155(originOrOptions: unknown, options: CampaignCreationOptionsV155) {
  if (typeof originOrOptions === "object" && originOrOptions !== null && !Array.isArray(originOrOptions)) {
    const legacy = originOrOptions as Record<string, unknown>;
    if (Object.keys(legacy).every(key => key === "hardcore") &&
        (legacy.hardcore === undefined || legacy.hardcore === true)) {
      return { originId: null, options: { ...options, ...(legacy.hardcore === true ? { hardcore: true as const } : {}) } };
    }
  }
  return { originId: originOrOptions, options };
}
/** Prepare a concrete successor without changing a slot or the working campaign. */
export function prepareHeirCampaignSlotV6(id: CampaignSlotId, name: string, fromSlotId: CampaignSlotId,
  storage: ArchiveStorage | null = browserStorage(), originOrOptions: unknown = null,
  creationOptions: CampaignCreationOptionsV155 = {}): CampaignSuccessionPreparationV6 {
  if (!storage) return { ok: false, failure: "storage-unavailable", message: "Le stockage local est indisponible.", preview: null };
  try {
    const data = storage;
    requireAvailable(data);
    if (!slotIdValid(id) || !slotIdValid(fromSlotId) || id === fromSlotId) fail("invalid-slot", "Numéro de partie invalide.");
    const keys = [...CAMPAIGN_SLOT_IDS.flatMap(slotId => [campaignSlotStorageKey(slotId), campaignSlotStorageKey(slotId) + ".backup"]),
      ARCHIVE_TRANSFER_JOURNAL_KEY, SAVE_STORAGE_KEY, SAVE_STORAGE_KEY + ".backup", ACTIVE_HUNT_STORAGE_KEY,
      SHIP_PROGRESSION_STORAGE_KEY, PIT_SAVE_STORAGE_KEY, PIT_REPLAY_STORAGE_KEY];
    const preimage = new Map(keys.map(key => [key, data.getItem(key)]));
    const history = historicalSuccessionClaimsV6(data);
    history.preimage.forEach((value, key) => preimage.set(key, value));
    const catalog = loadCampaignSlots(data);
    if (catalog.status !== "ready" || catalog.workspaceRecoveryAvailable) fail(catalog.failure ?? "recovery-required", "Le stockage courant doit être récupéré avant la transmission.");
    if (catalog.legacy === "available") fail("migration-required", "Conservez d’abord la partie existante dans un emplacement.");
    if (catalog.slots[id - 1].status !== "empty" || data.getItem(campaignSlotStorageKey(id)) !== null || data.getItem(campaignSlotStorageKey(id) + ".backup") !== null)
      fail("slot-occupied", "Cette partie est déjà occupée ; aucune donnée n’est remplacée.");
    const working = readWorkingCampaign(data).save;
    let campaigns: ReturnType<typeof slotCampaignsV152>;
    try { campaigns = slotCampaignsV152(data, catalog, working, true); }
    catch { return fail("protected-save", "Une partie ou sa copie de secours est protégée : l’héritage ne peut pas être vérifié."); }
    const source = campaigns.find(slot => slot.slotId === fromSlotId)?.latest;
    const testament = heritageTestamentOfCampaignV152(source);
    if (!source || !testament) fail("empty-slot", "Cette partie n’a scellé aucun legs.");
    const gate = successionSourceGateV6(source);
    if (!gate.allowed) fail("protected-save", gate.reason);
    for (const owner of new Set([source.createdAt, working?.createdAt].filter((value): value is string => !!value))) {
      for (const key of [pitSaveStorageKey(owner), pitReplayStorageKey(owner)]) preimage.set(key, data.getItem(key));
    }
    const claims = new Set(heritageClaimsV152(campaigns, working).keys());
    for (const claim of history.claims.keys()) claims.add(claim);
    // A readable primary cannot erase a claim or protection in its backup.
    for (const key of [SAVE_STORAGE_KEY, SAVE_STORAGE_KEY + ".backup"]) {
      const raw = preimage.get(key);
      if (raw != null) {
        const parsed = parseSaveImport(raw);
        if (!parsed.save) fail(parsed.failure === "future-version" ? "future-version" : "protected-save", "Une copie de la campagne courante est protégée. Récupérez-la avant la transmission.");
        const claim = heritageClaimOfCampaignV152(parsed.save); if (claim) claims.add(claim);
      }
    }
    const { originId, options } = normalizeCampaignCreationV155(originOrOptions, creationOptions);
    let refusal = "";
    const doc = newCampaignDocument(id, name, catalog, originId, save => {
      const received = receiveHeritageV152(save, testament, claims, save.createdAt);
      if (!received.ok) { refusal = received.reason; return save; }
      return withCreationOptionsV155(received.save, options);
    });
    if (refusal) fail("owner-conflict", refusal);
    const preview: CampaignSuccessionPreviewV6 = {
      targetSlotId: id, sourceSlotId: fromSlotId, sourceOwnerCreatedAt: source.createdAt,
      sourceRevision: catalog.slots[fromSlotId - 1].revision, sourceUpdatedAt: source.updatedAt,
      heirName: doc.checkpoints[0].archive.campaign.profile.hunterName,
      originId: typeof originId === "string" ? originId : null,
      options: { ...(options.hardcore === undefined ? {} : { hardcore: options.hardcore }),
        ...(options.trainingBody === undefined ? {} : { trainingBody: options.trainingBody }) },
      readout: successionReadoutV6(source),
    };
    if ([...preimage].some(([key, raw]) => data.getItem(key) !== raw))
      fail("save-conflict", "Les archives ont changé pendant la préparation. Relisez le legs.");
    const serialized = JSON.stringify(doc);
    if (JSON.stringify(historicalSuccessionKeysV6(data)) !== JSON.stringify(history.keys))
      fail("save-conflict", "Les archives de transmission ont changé pendant la préparation.");
    successionPlansV6.set(preview, { storage, preimage, previewJson: JSON.stringify(preview), document: doc, serialized, historicalKeys: history.keys });
    return { ok: true, failure: null, message: "Transmission préparée. La chronique source et la nouvelle identité restent à confirmer.", preview };
  } catch (error) {
    return { ok: false, failure: error instanceof Refusal ? error.failure : "read-failed",
      message: error instanceof Error ? error.message : "La lecture du legs a échoué.", preview: null };
  }
}
/** One confirmed slot write. On an uncertain readback, the same review can
 * reconcile the exact document, never create a second heir or reapply honor. */
export async function confirmHeirCampaignSlotV6(preview: CampaignSuccessionPreviewV6,
  storage: ArchiveStorage | null = browserStorage(), runtime: { isCurrent?: () => boolean } = {}): Promise<CampaignSlotResult> {
  const result = await mutation(storage, data => {
    if (runtime.isCurrent && !runtime.isCurrent()) fail("save-conflict", "La session de menu a changé. Relisez le legs.");
    const plan = successionPlansV6.get(preview);
    if (!plan || plan.storage !== data || JSON.stringify(preview) !== plan.previewJson)
      fail("save-conflict", "Cette revue ne correspond plus à la transmission préparée. Relisez le legs.");
    if (JSON.stringify(historicalSuccessionKeysV6(data)) !== JSON.stringify(plan.historicalKeys))
      fail("save-conflict", "Les anciennes transmissions ont changé depuis cette revue. Relisez le legs.");
    const key = campaignSlotStorageKey(preview.targetSlotId);
    const exactExisting = data.getItem(key) === plan.serialized;
    if ([...plan.preimage].some(([entry, raw]) => data.getItem(entry) !== (entry === key && exactExisting ? plan.serialized : raw)))
      fail("save-conflict", "Une campagne, un legs ou une annexe a changé depuis la revue. Aucun nouvel héritier créé ; relisez le legs.");
    if (runtime.isCurrent && !runtime.isCurrent()) fail("save-conflict", "La confirmation n’appartient plus au menu courant.");
    // The full preimage proves the same validated closure and claim set. Only
    // the exact already-written target is accepted when reconciling a retry.
    if (!exactExisting) persistSlot(data, plan.document, null);
    return { slotId: preview.targetSlotId, checkpoint: plan.document.checkpoints[0] };
  });
  return result.ok ? { ...result, message: `Héritier conservé dans la partie ${result.slotId}. La chronique du précédent chasseur demeure dans sa partie d’origine.` } : result;
}
/** Historic callers retain their signature and use the same closure and
 * concurrency checks. The player-facing menu prepares and reviews separately. */
export async function createHeirCampaignSlot(id: CampaignSlotId, name: string, fromSlotId: CampaignSlotId,
  storage: ArchiveStorage | null = browserStorage(), originOrOptions: unknown = null,
  creationOptions: CampaignCreationOptionsV155 = {}): Promise<CampaignSlotResult> {
  const prepared = prepareHeirCampaignSlotV6(id, name, fromSlotId, storage, originOrOptions, creationOptions);
  if (!prepared.ok || !prepared.preview) return { ok: false, failure: prepared.failure, message: prepared.message,
    catalog: loadCampaignSlots(storage), save: null, slotId: null, checkpoint: null };
  return confirmHeirCampaignSlotV6(prepared.preview, storage);
}
/** Creation never replaces an occupied slot and does not activate it implicitly. */
export async function createCampaignSlot(id: CampaignSlotId, name = "", storage: ArchiveStorage | null = browserStorage(), originOrOptions: unknown = null, creationOptions: CampaignCreationOptionsV155 = {}): Promise<CampaignSlotResult> {
  const { originId, options } = normalizeCampaignCreationV155(originOrOptions, creationOptions);
  return mutation(storage, data => {
    if (!slotIdValid(id)) fail("invalid-slot", "Numéro de partie invalide.");
    const catalog = loadCampaignSlots(data);
    if (catalog.status !== "ready") fail(catalog.failure ?? "protected-save", "Le stockage courant est protégé.");
    if (catalog.legacy === "available") fail("migration-required", "Conservez d’abord la partie existante dans un emplacement.");
    if (catalog.slots[id - 1].status !== "empty" || data.getItem(campaignSlotStorageKey(id)) !== null) fail("slot-occupied", "Cette partie est déjà occupée ; aucune donnée n’est remplacée.");
    const doc = newCampaignDocument(id, name, catalog, originId, options.hardcore === true || options.trainingBody !== undefined ? save => withCreationOptionsV155(save, options) : undefined);
    persistSlot(data, doc, null);
    return { slotId: id, checkpoint: doc.checkpoints[0] };
  });
}
/** V155: Hardcore is written only when chosen; a normal campaign keeps the exact pre-V155 shape. */
function withCreationOptionsV155(save: SaveGame, options: CampaignCreationOptionsV155): SaveGame {
  if (options.hardcore !== undefined && typeof options.hardcore !== "boolean") fail("invalid-slot", "Option de création invalide.");
  if (options.trainingBody !== undefined) {
    const body = TRAINING_ARCHETYPES_V214.find(entry => entry.key === options.trainingBody);
    if (!body) fail("invalid-slot", "Silhouette d’apprentissage inconnue.");
    save = { ...save, appearance: { ...save.appearance, presetId: "custom", bodyMorphId: body.bodyMorphId, bodyBuildIdV180: body.buildId } };
  }
  return options.hardcore ? { ...save, hardcoreV155: createHardcoreStateV155(save.createdAt) } : save;
}
/** STATE5-01: the origin is fixed here, at character creation, and never rewritten afterwards. */
function newCampaignDocument(id: CampaignSlotId, name: string, catalog: CampaignSlotCatalog, originId: unknown = null, prepare?: (save: SaveGame) => SaveGame): SlotDocument {
    if (typeof name !== "string" || name.length > 80) fail("invalid-slot", "Le nom de partie est invalide.");
    const owners = new Set(catalog.slots.map(s => s.ownerCreatedAt));
    let timestamp = Date.now(); while (owners.has(new Date(timestamp).toISOString())) timestamp++;
    const save = defaultSave(new Date(timestamp).toISOString());
    save.prologue = { ...createNurseryCampaign(true), templeTriadFirstM017: true };
    if (name.trim()) save.profile.hunterName = name.trim();
    if (originId !== null && originId !== undefined) {
      if (!isOriginIdV151(originId)) fail("invalid-slot", "Origine inconnue.");
      save.originV151 = createOriginV151(originId, "creation");
    }
    const campaign = prepare ? prepare(save) : save;
    const archive: CompleteArchive = { format: COMPLETE_ARCHIVE_FORMAT, version: 1, contentVersion: GAME_CONTENT_VERSION,
      exportedAt: new Date().toISOString(), campaign,
      attachments: { activeHunt: null, shipProgression: createDefaultShipProgression(campaign), pit: null, pitReplay: null } };
    return initialDocument(id, checkArchive(JSON.stringify(archive)), name, "prologue");
}
function rejectFutureTargets(replacements: ArchiveReplacement[], owner: string): void {
  for (const entry of replacements) {
    if (!entry.before) continue;
    let value: unknown; try { value = JSON.parse(entry.before); } catch { continue; }
    const max = entry.key === ACTIVE_HUNT_STORAGE_KEY ? ACTIVE_HUNT_SAVE_VERSION : entry.key === SHIP_PROGRESSION_STORAGE_KEY ? SHIP_PROGRESSION_VERSION
      : entry.key === pitSaveStorageKey(owner) ? PIT_SAVE_VERSION : entry.key === pitReplayStorageKey(owner) ? PIT_REPLAY_STORAGE_VERSION : SAVE_VERSION;
    if (record(value) && Number(value.version) > max) fail("future-version", "Une archive plus récente occupe une clé cible. Elle reste intacte.");
  }
}
/** Explicitly confirmed replacement: old campaign, all checkpoints and live
 * progress survive in an immutable rescue archive. Slot and workspace commit together. */
export async function replaceCampaignSlot(id: CampaignSlotId, name: string,
  options: {expectedRevision: number; expectedOwnerCreatedAt: string; originId?: unknown; trainingBody?: TrainingArchetypeKeyV214}, storage: ArchiveStorage | null = browserStorage()): Promise<CampaignSlotResult> {
  return mutation(storage, data => {
    if (!options || !Number.isInteger(options.expectedRevision) || !iso(options.expectedOwnerCreatedAt)) fail("save-conflict", "Confirmez de nouveau la partie à remplacer.");
    const {raw, document: old} = requireSlot(data, id, options.expectedRevision);
    if(old.ownerCreatedAt !== options.expectedOwnerCreatedAt) fail("owner-conflict", "Le propriétaire de cette partie a changé. Confirmez de nouveau.");
    if(old.revision >= MAX_REVISION) fail("protected-save", "La révision maximale est atteinte.");
    const catalog = loadCampaignSlots(data);
    if(catalog.status !== "ready") fail(catalog.failure ?? "protected-save", "La campagne courante est protégée. Récupérez-la explicitement avant tout remplacement.");
    if(catalog.legacy === "available") fail("migration-required", "La campagne non attribuée doit être conservée avant un remplacement.");
    if(readWorkingCampaign(data).recovered) fail("recovery-required", "La campagne courante provient d’un secours. Récupérez-la explicitement avant un remplacement.");
    const workingBackup=data.getItem(SAVE_STORAGE_KEY+".backup");
    if(workingBackup!==null && !parseSaveImport(workingBackup).save)fail("protected-save","La copie de secours courante est illisible. Elle n’est pas remplacée.");
    const key = campaignSlotStorageKey(id), backup = data.getItem(key + ".backup");
    if(backup !== null) parseSlot(backup, id);
    let preserved = old;
    const sourcePreimage = new Map<string,string|null>();
    if(catalog.activeSlotId === id) {
      const snapshot = snapshotWorking(data);snapshot.preimage.forEach((value,key)=>sourcePreimage.set(key,value));
      const latest = checkpoint(snapshot.archive, "auto", old.nextAutoIndex, old.checkpoints.find(c=>c.id===old.lastCheckpointId)!.resumeLocation);
      preserved = {...old,lastCheckpointId:latest.id,nextAutoIndex:old.nextAutoIndex===1?2:1,checkpoints:[...old.checkpoints.filter(c=>c.id!==latest.id),latest]};
    } else if(catalog.activeSlotId) {
      const active=catalog.slots[catalog.activeSlotId-1];
      replaceCheckpoint(data,active.id,{kind:"auto",expectedRevision:active.revision},sourcePreimage);
    }
    const received = inheritedSlotTestamentsV6(preserved, backup === null ? null : parseSlot(backup, id));
    if (received.length) preserved = { ...preserved, inheritedTestamentsV6: received };
    const next = {...newCampaignDocument(id,name,catalog,options.originId ?? null,save => withCreationOptionsV155(save,{trainingBody:options.trainingBody})),revision:old.revision+1,
      ...(received.length ? { inheritedTestamentsV6: received } : {})};
    const desired = next.checkpoints[0].archive;
    const plan = prepareCompleteArchiveImport(desired,data);
    rejectFutureTargets(plan.replacements,desired.campaign.createdAt);
    for(const entry of plan.replacements)if(sourcePreimage.has(entry.key))entry.before=sourcePreimage.get(entry.key)!;
    if([...sourcePreimage].some(([key,value])=>data.getItem(key)!==value))fail("save-conflict","La campagne a changé pendant la préparation.");
    const rescueKey = key + ".replaced." + encodeURIComponent(old.ownerCreatedAt);
    const rescueRaw = JSON.stringify({format:"yautja-replaced-campaign",version:1,slot:old,latest:preserved.checkpoints.find(c=>c.id===preserved.lastCheckpointId)!.archive});
    const existingRescue = data.getItem(rescueKey);
    if(existingRescue !== null && existingRescue !== rescueRaw)fail("protected-save","Une archive de secours de cette ancienne campagne existe déjà. Elle n’est pas écrasée.");
    const replacements: ArchiveReplacement[] = [
      {key:rescueKey,before:existingRescue,after:rescueRaw}, {key:key+".backup",before:backup,after:JSON.stringify(preserved)},
      {key,before:raw,after:JSON.stringify(next)}, ...plan.replacements,
    ];
    const result=applyArchiveTransaction(data,replacements);
    if(!result.persisted)fail(result.recovery.status==="blocked"?"recovery-required":"write-failed",result.recovery.message);
    return {slotId:id,checkpoint:next.checkpoints[0],save:desired.campaign};
  });
}
/** Recover a readable checkpoint while quarantining the damaged workspace.
 * Future formats are never downgraded, even after a recovery confirmation. */
export async function recoverCampaignWorkspace(id: CampaignSlotId, checkpointId: CampaignCheckpointId,
  options: {expectedRevision:number}, storage: ArchiveStorage | null = browserStorage()): Promise<CampaignSlotResult> {
  return mutation(storage,data=>{
    const {raw:targetRaw,document:target}=requireSlot(data,id,options?.expectedRevision);
    if(!options || !Number.isInteger(options.expectedRevision))fail("save-conflict","Une révision confirmée est requise.");
    const chosen=target.checkpoints.find(c=>c.id===checkpointId);if(!chosen)fail("missing-checkpoint","Cette sauvegarde est absente.");
    const catalog=loadCampaignSlots(data);
    if(catalog.failure==="future-version")fail("future-version","La campagne courante vient d’une version plus récente. Aucun retour à une ancienne version n’est autorisé.");
    let recovered=false;try{recovered=readWorkingCampaign(data).recovered;}catch(error){if(!(error instanceof Refusal)||error.failure!=="protected-save")throw error;recovered=true;}
    if(!recovered)fail("protected-save","Aucune campagne endommagée ne justifie cette récupération. Utilisez le chargement normal.");
    const plan=prepareCompleteArchiveImport(chosen.archive,data);rejectFutureTargets(plan.replacements,target.ownerCreatedAt);
    const original=plan.replacements.map(entry=>({key:entry.key,raw:entry.before}));
    const rescueKey=SLOT_PREFIX+"workspace-recovery."+globalThis.crypto.randomUUID();
    guardedSet(data,rescueKey,JSON.stringify({format:"yautja-protected-workspace",version:1,original}),null);
    if(data.getItem(campaignSlotStorageKey(id))!==targetRaw)fail("save-conflict","La sauvegarde de récupération a changé.");
    const result=importCompleteArchive(plan,data);
    if(!result.persisted)fail(result.recovery.status==="blocked"?"recovery-required":"write-failed",result.recovery.message);
    return {slotId:id,checkpoint:chosen,save:chosen.archive.campaign};
  });
}
/** Last-resort, explicitly confirmed new start. No readable campaign or future
 * document may be sacrificed. Raw damaged bytes survive in the same transaction. */
export async function recoverAsNewCampaignSlot(id: CampaignSlotId,name:string,storage:ArchiveStorage|null=browserStorage(),originId:unknown=null, options:CampaignCreationOptionsV155={}):Promise<CampaignSlotResult>{
 return mutation(storage,data=>{
  if(!slotIdValid(id))fail("invalid-slot","Numéro de partie invalide.");
  const catalog=loadCampaignSlots(data);
  if(catalog.failure==="future-version")fail("future-version","Une version future reste protégée ; aucune nouvelle chronique ne la remplace.");
  if(!catalog.workspaceRecoveryAvailable||catalog.slots.some(slot=>slot.status==="ready"))fail("protected-save","Utilisez un checkpoint lisible ou le menu normal ; cette récupération est réservée aux archives endommagées sans partie lisible.");
  const key=campaignSlotStorageKey(id),before=data.getItem(key),backup=data.getItem(key+'.backup');
  if(before!==null||backup!==null||catalog.slots[id-1].status!=="empty")fail("protected-save","Cette récupération exige un emplacement vide ; aucun slot endommagé ou futur n’est remplacé.");
  for(const raw of [data.getItem(SAVE_STORAGE_KEY),data.getItem(SAVE_STORAGE_KEY+'.backup')])if(raw!==null&&parseSaveImport(raw).save)fail("recovery-required","Une copie de campagne lisible existe. Conservez-la avant une nouvelle chronique.");
  const next=newCampaignDocument(id,name,catalog,originId,save => withCreationOptionsV155(save,options)),serialized=JSON.stringify(next),desired=next.checkpoints[0].archive;
  const plan=prepareCompleteArchiveImport(desired,data);rejectFutureTargets(plan.replacements,desired.campaign.createdAt);
  const replacements:ArchiveReplacement[]=[{key:key+'.backup',before:backup,after:serialized},{key,before,after:serialized},...plan.replacements];
  const rescueKey=SLOT_PREFIX+'workspace-recovery.'+globalThis.crypto.randomUUID();
  const rescue=JSON.stringify({format:'yautja-protected-workspace',version:1,original:replacements.map(entry=>({key:entry.key,raw:entry.before}))});
  const committed=applyArchiveTransaction(data,[{key:rescueKey,before:null,after:rescue},...replacements]);
  if(!committed.persisted)fail(committed.recovery.status==='blocked'?'recovery-required':'write-failed',committed.recovery.message);
  return {slotId:id,checkpoint:next.checkpoints[0],save:desired.campaign};
 });
}
export async function saveCampaignCheckpoint(id: CampaignSlotId, options: CampaignCheckpointOptions, storage: ArchiveStorage | null = browserStorage()): Promise<CampaignSlotResult> {
  return mutation(storage, data => ({ slotId: id, checkpoint: replaceCheckpoint(data, id, options) }));
}
/** Save the current complete workspace before atomically replacing all six families. */
export async function activateCampaignCheckpoint(id: CampaignSlotId, checkpointId: CampaignCheckpointId,
  options: { expectedRevision: number }, storage: ArchiveStorage | null = browserStorage()): Promise<CampaignSlotResult> {
  return mutation(storage, data => {
    if (!options || !Number.isInteger(options.expectedRevision) || options.expectedRevision < 1) fail("save-conflict", "Une révision observée est requise pour charger.");
    const { raw: targetRaw, document: target } = requireSlot(data, id, options.expectedRevision);
    const chosen = target.checkpoints.find(c => c.id === checkpointId);
    if (!chosen) fail("missing-checkpoint", "Cet emplacement est vide.");
    const catalog = loadCampaignSlots(data);
    if (catalog.status !== "ready") fail(catalog.failure ?? "protected-save", "La campagne active est protégée.");
    if (catalog.legacy === "available") fail("migration-required", "Conservez d’abord la partie courante.");
    // V155 (proposé) : après une mort Hardcore, une sauvegarde antérieure ne ramène pas le chasseur.
    // Elle reste conservée et lisible dans l’archive ; seul son chargement est refusé.
    const working = catalog.activeSlotId === id ? readWorkingCampaign(data).save : null;
    if ((target.checkpoints.some(c => hardcoreDeathRecordedV155(c.archive.campaign)) ||
        (working?.createdAt === target.ownerCreatedAt && hardcoreDeathRecordedV155(working))) && !hardcoreDeathRecordedV155(chosen.archive.campaign))
      fail("protected-save", "Chronique Hardcore : la mort est définitive. Cette sauvegarde antérieure reste conservée mais ne peut pas être chargée.");
    // V162 (proposé) : après le sacrifice, une sauvegarde antérieure ne ramène pas le chasseur réclamé.
    if ((target.checkpoints.some(c => blackGodSacrificedV162(c.archive.campaign)) ||
        (working?.createdAt === target.ownerCreatedAt && blackGodSacrificedV162(working))) && !blackGodSacrificedV162(chosen.archive.campaign))
      fail("protected-save", "Chronique close par le sacrifice : cette sauvegarde antérieure reste conservée mais ne peut pas être chargée.");
    if ((target.checkpoints.some(c => exileChronicleClosedV1(c.archive.campaign)) ||
        (working?.createdAt === target.ownerCreatedAt && exileChronicleClosedV1(working))) && !exileChronicleClosedV1(chosen.archive.campaign))
      fail("protected-save", "Chronique close par la dernière traque : cette sauvegarde antérieure reste conservée mais ne ramène pas le chasseur.");
    if ((target.checkpoints.some(c => lifePathRetiredV1(c.archive.campaign)) ||
        (working?.createdAt === target.ownerCreatedAt && lifePathRetiredV1(working))) && !lifePathRetiredV1(chosen.archive.campaign))
      fail("protected-save", "Chronique transmise après retraite : cette sauvegarde antérieure reste conservée mais ne peut pas rouvrir cette vie de chasseur.");
    // Take the immutable target before rotating autos; loading auto-1 in the
    // current party must not accidentally load the newly captured auto-1.
    const desired = checkArchive(JSON.stringify(chosen.archive));
    const sourcePreimage = new Map<string, string | null>();
    if (catalog.activeSlotId) {
      const current = catalog.slots[catalog.activeSlotId - 1];
      replaceCheckpoint(data, current.id, { kind: "auto", expectedRevision: current.revision }, sourcePreimage);
    }
    if (catalog.activeSlotId !== id && data.getItem(campaignSlotStorageKey(id)) !== targetRaw) fail("save-conflict", "La sauvegarde choisie a changé pendant la préparation.");
    if ([...sourcePreimage].some(([key, raw]) => data.getItem(key) !== raw)) fail("save-conflict", "La partie courante a changé depuis sa sauvegarde préalable.");
    const plan = prepareCompleteArchiveImport(desired, data);
    // Freeze the pre-switch workspace. Never use a later sidecar as a preimage
    // if that newer progress was not included in the safety autosave.
    for (const entry of plan.replacements) if (sourcePreimage.has(entry.key)) entry.before = sourcePreimage.get(entry.key)!;
    for (const entry of plan.replacements) {
      if (entry.before === null || entry.before === "") continue;
      let value: unknown; try { value = JSON.parse(entry.before); } catch { continue; }
      const maxVersion = entry.key === ACTIVE_HUNT_STORAGE_KEY ? ACTIVE_HUNT_SAVE_VERSION : entry.key === SHIP_PROGRESSION_STORAGE_KEY ? SHIP_PROGRESSION_VERSION
        : entry.key === pitSaveStorageKey(desired.campaign.createdAt) ? PIT_SAVE_VERSION : entry.key === pitReplayStorageKey(desired.campaign.createdAt) ? PIT_REPLAY_STORAGE_VERSION : SAVE_VERSION;
      if (record(value) && Number(value.version) > maxVersion) fail("future-version", "Une annexe plus récente occupe une clé cible ; elle reste protégée.");
    }
    const imported = importCompleteArchive(plan, data);
    if (!imported.persisted) fail(imported.recovery.status === "blocked" ? "recovery-required" : "write-failed", imported.recovery.message);
    return { slotId: id, checkpoint: { ...chosen, archive: desired }, save: desired.campaign };
  });
}
/** Resume the actual workspace, including progress newer than the last auto. No import or rollback. */
export async function continueCampaignSlot(id: CampaignSlotId, options: { expectedRevision: number; location?: CampaignResumeLocation },
  storage: ArchiveStorage | null = browserStorage()): Promise<CampaignSlotResult> {
  return mutation(storage, data => {
    const next = replaceCheckpoint(data, id, { kind: "auto", expectedRevision: options.expectedRevision, location: options.location });
    return { slotId: id, checkpoint: next, save: next.archive.campaign };
  });
}
/** Explicit recovery preserves the corrupt primary under a separate immutable key. */
export async function recoverCampaignSlot(id: CampaignSlotId, storage: ArchiveStorage | null = browserStorage()): Promise<CampaignSlotResult> {
  return mutation(storage, data => {
    if (!slotIdValid(id)) fail("invalid-slot", "Numéro de partie invalide.");
    const read = readSlot(data, id);
    if (read.document) return { slotId: id };
    if (!read.recovery || read.failure === "future-version") fail(read.failure ?? "empty-slot", "Aucune copie de secours compatible n’est disponible.");
    const key = campaignSlotStorageKey(id), preserved = data.getItem(key + ".damaged");
    if (preserved !== null && preserved !== read.raw) fail("protected-save", "Une première archive endommagée est déjà conservée. Exportez-la avant de poursuivre.");
    if (preserved === null && read.raw !== null) guardedSet(data, key + ".damaged", read.raw, null);
    guardedSet(data, key, JSON.stringify(read.recovery), read.raw);
    return { slotId: id };
  });
}
