import { createClanChronicle, normalizeClanChronicle, recordChronicleEvidence, performChronicleRite, type ClanChronicle } from "./clanChronicle";
import { createNurseryPrologue, normalizeNurseryCheckpoint, type NurseryState, type NurseryCompletionReceipt } from "./nurseryPrologue";
import { keepsNurseryOpening } from "./nurseryOpening";
import { birthProfileForPreludeV1, replayBirthPreludeV1 } from "./birthOriginsV1";
import { birthClanIdentityV2, sameBirthClanIdentityV2 } from './birthClansV2';
import { replayChildhoodChaptersV3 } from './childhoodChaptersV3';
import { trainingArchetypeV214 } from "../trainingArchetypesV214";
import { startFirstShockO6 } from "./originFirstShockO6";
import type { SaveGame } from "../types";

/** Embedded in the campaign so checkpoint, completion and rite commit in one key. */
export interface NurseryCampaignProgress {
  version: 1;
  status: "active" | "completed";
  checkpoint: NurseryState;
  chronicle: ClanChronicle;
  completedAt: string | null;
  ceremonyM006?: true;
  templeTriadFirstM017?: true;
}
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
export function createNurseryCampaign(ceremonyM006 = false): NurseryCampaignProgress {
  return { version: 1, status: "active", checkpoint: createNurseryPrologue(), chronicle: createClanChronicle(), completedAt: null,
    ...(ceremonyM006 ? { ceremonyM006: true } : {}) };
}
/** Missing means legacy adult campaign; malformed explicit progress must be rejected by the save parser. */
export function normalizeNurseryCampaign(value: unknown): NurseryCampaignProgress | null {
  if (!record(value) || value.version !== 1 || !["active", "completed"].includes(String(value.status)) ||
      (value.ceremonyM006 !== undefined && value.ceremonyM006 !== true) ||
      (value.templeTriadFirstM017 !== undefined && value.templeTriadFirstM017 !== true)) return null;
  const checkpoint = normalizeNurseryCheckpoint(value.checkpoint);
  if (!checkpoint || !record(value.chronicle) || value.chronicle.version !== 1) return null;
  const birth = checkpoint.opening?.birthPreludeV1;
  if (birth?.version === 2) {
    const profile = birthProfileForPreludeV1(birth.identity.originId, undefined, birth);
    const route = profile && replayBirthPreludeV1(profile, birth);
    const childhood = birth.chaptersV3 && replayChildhoodChaptersV3(birth.identity, birth.chaptersV3);
    if (!route || birth.chaptersV3 && !childhood || !['loading', 'prompt'].includes(checkpoint.phase) &&
      (!route.continued || childhood && childhood.phase !== 'complete')) return null;
  }
  const chronicle = normalizeClanChronicle(value.chronicle);
  if (chronicle.legacyRecognition !== null) return null;
  const begun = chronicle.evidence.some(item => item.id === "intro-begun");
  const completed = chronicle.evidence.some(item => item.id === "intro-completed");
  const recognized = chronicle.rites.some(item => item.id === "nursery-recognition");
  if (value.status === "active") {
    if (checkpoint.phase === "complete" || completed || recognized || value.completedAt !== null) return null;
    if (checkpoint.phase !== "loading" && !begun) return null;
  } else {
    if (checkpoint.phase !== "complete" || !begun || !completed || !recognized || typeof value.completedAt !== "string" || !Number.isFinite(Date.parse(value.completedAt))) return null;
  }
  return { version: 1, status: value.status as NurseryCampaignProgress["status"], checkpoint, chronicle,
    completedAt: value.completedAt as string | null, ...(value.ceremonyM006 ? { ceremonyM006: true } : {}),
    ...(value.templeTriadFirstM017 ? { templeTriadFirstM017: true } : {}) };
}
function keepsCohortProgress(previous: NurseryState, next: NurseryState): boolean {
  const before = previous.cohortV172;
  const after = next.cohortV172;
  return !before || Boolean(after && after.steps >= before.steps && (!before.choice || after.choice === before.choice));
}
function birthRouteMatches(save: SaveGame, checkpoint: NurseryState): boolean {
  const entry = checkpoint.opening?.birthPreludeV1;
  if (!entry) return true;
  if (entry.version === 2 && !save.prologue?.checkpoint.opening?.birthPreludeV1 &&
    (!save.originV151 || !sameBirthClanIdentityV2(entry.identity, birthClanIdentityV2(save.originV151.originId, save.appearance)))) return false;
  const profile = birthProfileForPreludeV1(save.originV151?.originId, trainingArchetypeV214(save.appearance).key, entry);
  const route = profile && replayBirthPreludeV1(profile, entry);
  const childhood = entry.version === 2 && entry.chaptersV3 && replayChildhoodChaptersV3(entry.identity, entry.chaptersV3);
  return !!route && (["loading", "prompt"].includes(checkpoint.phase) || route.continued && (!childhood || childhood.phase === 'complete'));
}

/** Nonterminal observations cannot mint completion, rewards or adult statistics. */
export function withNurseryCheckpoint(save: SaveGame, state: NurseryState): SaveGame | null {
  const progress = normalizeNurseryCampaign(save.prologue);
  const checkpoint = normalizeNurseryCheckpoint(state);
  if (!progress || progress.status !== "active" || !checkpoint || !birthRouteMatches(save, checkpoint) || checkpoint.phase === "complete" || checkpoint.tick < progress.checkpoint.tick || checkpoint.attempt < progress.checkpoint.attempt || !keepsCohortProgress(progress.checkpoint, checkpoint) ||
      !keepsNurseryOpening(progress.checkpoint.opening, checkpoint.opening)) return null;
  const chronicle = checkpoint.phase === "loading" ? progress.chronicle : recordChronicleEvidence(progress.chronicle, { id: "intro-begun", sourceId: "chronicle.intro.started" }).state;
  const playedSeconds = Math.max(0, Math.floor(checkpoint.tick / 60) - Math.floor(progress.checkpoint.tick / 60));
  return { ...save, profile: { ...save.profile, playTimeSeconds: save.profile.playTimeSeconds + playedSeconds }, prologue: { ...progress, checkpoint, chronicle } };
}
/** Trusted scene transition only; durable acknowledgement remains the caller's responsibility. */
export function withNurseryCompletion(save: SaveGame, receipt: NurseryCompletionReceipt, state: NurseryState, now = new Date().toISOString()): SaveGame | null {
  const progress = normalizeNurseryCampaign(save.prologue), checkpoint = normalizeNurseryCheckpoint(state);
  if (!progress || !checkpoint || !birthRouteMatches(save, checkpoint) || checkpoint.phase !== "complete" || receipt?.id !== "intro-completed" || receipt.sourceId !== "chronicle.intro.completed" || receipt.sceneId !== "nursery-prologue" || receipt.attempt !== checkpoint.attempt || !Number.isFinite(Date.parse(now))) return null;
  if (progress.status === "completed") return progress.checkpoint.attempt === receipt.attempt ? save : null;
  if (checkpoint.tick < progress.checkpoint.tick || checkpoint.attempt < progress.checkpoint.attempt || !keepsCohortProgress(progress.checkpoint, checkpoint) ||
      !keepsNurseryOpening(progress.checkpoint.opening, checkpoint.opening)) return null;
  const begun = recordChronicleEvidence(progress.chronicle, { id: "intro-begun", sourceId: "chronicle.intro.started" });
  const complete = recordChronicleEvidence(begun.state, receipt);
  const recognized = performChronicleRite(complete.state, { id: "nursery-recognition", sourceId: "chronicle.rite.nursery" });
  if (!begun.accepted || !complete.accepted || !recognized.accepted) return null;
  const playedSeconds = Math.max(0, Math.floor(checkpoint.tick / 60) - Math.floor(progress.checkpoint.tick / 60));
  return startFirstShockO6({ ...save, profile: { ...save.profile, playTimeSeconds: save.profile.playTimeSeconds + playedSeconds },
    prologue: { ...progress, status: "completed", checkpoint, chronicle: recognized.state, completedAt: now } });
}
