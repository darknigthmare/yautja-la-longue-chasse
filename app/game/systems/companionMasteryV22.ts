import type { MissionId } from "../types";
import { expeditionMember, TRIO_MEMBERS, type ExpeditionMemberId } from "./planetInsertion";
import { isAcolyteCandidateV1 } from "./acolyteProfilesV1";
import { isNativeApprenticeV3 } from "./apprenticeNativeV3";
import { isRareHuntCompanionV1 } from "./rareHuntCompanionsV1";
import { knownYoungBloodProfileV1 } from "./knownYoungBloodCompanionsV1";

/**
 * V22 — earned FIELD mastery, entirely distinct from the existing personal
 * loyalty story, Yautja social rank and the player's XP.
 *
 * Only actual original Yautja earn this track. Historical film characters,
 * bad-blood movie guests and source-locked playable cameos cannot be advanced
 * or re-created by repeated menu clicks.
 */
export const MASTERY_V22_MAX_RECEIPTS = 128;
export const MASTERY_V22_LEVEL_CAP = 50;
export const MASTERY_V22_MAX_DAMAGE_BONUS = 4;
export const MASTERY_V22_MILESTONES = [
  { level: 5, label: "Premier sang partagé", damageBonus: 1, attackCooldownMultiplier: 1 },
  { level: 15, label: "Discipline de la traque", damageBonus: 2, attackCooldownMultiplier: 1 },
  { level: 20, label: "Cadence maîtrisée", damageBonus: 2, attackCooldownMultiplier: 0.97 },
  { level: 30, label: "Geste du vétéran", damageBonus: 3, attackCooldownMultiplier: 0.97 },
  { level: 40, label: "Précision du chasseur", damageBonus: 3, attackCooldownMultiplier: 0.94 },
  { level: 45, label: "Maîtrise du clan", damageBonus: 4, attackCooldownMultiplier: 0.94 },
] as const;

/** This is a real campaign-return receipt; never an arbitrary editable XP field. */
export interface CompanionMasteryReceiptV22 {
  missionId: MissionId;
  encounterRun: number;
  runId: string;
  score: number;
  scans: number;
  completedAt: string;
}
export interface CompanionMasteryRecordV22 {
  id: ExpeditionMemberId;
  receipts: CompanionMasteryReceiptV22[];
}
export interface CompanionMasterySnapshotV22 {
  id: ExpeditionMemberId;
  xp: number;
  level: number;
  hunts: number;
  nextLevelXp: number | null;
  damageBonus: number;
  attackCooldownMultiplier: number;
  unlockedMilestones: readonly string[];
}
export interface CompanionMasteryCombatV22 {
  damageBonus: number;
  attackCooldownMultiplier: number;
}

const missionIds = [
  "jungle-vey", "ice-cryostalker", "volcano-bad-blood", "swamp-hydra",
  "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian",
] as const satisfies readonly MissionId[];

const plain = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
  Reflect.ownKeys(value).every(key => typeof key === "string" &&
    Object.getOwnPropertyDescriptor(value, key)?.enumerable &&
    "value" in Object.getOwnPropertyDescriptor(value, key)!);
const exact = (obj: Record<string, unknown>, fields: readonly string[]) =>
  Reflect.ownKeys(obj).length === fields.length && fields.every(field => Object.hasOwn(obj, field));
const safeCount = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
const safeId = (v: unknown) =>
  typeof v === "string" && v.length >= 1 && v.length <= 160 &&
  v.trim() === v && !/[\x00-\x1f\x7f]/.test(v);

/** A screening function, NOT a recruitment gate and not an inheritance link. */
export const isCompanionMasteryEligibleV22 = (id: unknown): id is ExpeditionMemberId =>
  !!expeditionMember(id) && (
    TRIO_MEMBERS.some(member => member.id === id) ||
    id === "ash-scar" || id === "cold-trace" || id === "lance-fendue" ||
    isAcolyteCandidateV1(id) || isNativeApprenticeV3(id) || isRareHuntCompanionV1(id) ||
    !!knownYoungBloodProfileV1(id)?.sourceStatus.startsWith("original")
  );

/** One deterministic reward for an actual SUCCESSFUL extraction. */
export function companionMasteryRewardV22(score: number, scans: number): number {
  if (!Number.isSafeInteger(score) || score < 0 || score > 100 ||
      !Number.isSafeInteger(scans) || scans < 0) return 0;
  return 15 + Math.floor(score / 20) * 3 + Math.min(scans, 5);
}

/** First level costs zero; the target level 50 is achievable via real hunts. */
export function companionMasteryXpForLevelV22(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > MASTERY_V22_LEVEL_CAP)
    return Number.POSITIVE_INFINITY;
  const n = level - 1;
  return 18 * n + Math.floor(n * n * 0.4);
}

export function companionMasteryLevelForXpV22(xp: number): number {
  if (!Number.isFinite(xp) || xp < 0) return 1;
  let level = 1;
  while (level < MASTERY_V22_LEVEL_CAP && xp >= companionMasteryXpForLevelV22(level + 1)) level++;
  return level;
}

export function validCompanionMasteryReceiptV22(raw: unknown): raw is CompanionMasteryReceiptV22 {
  if (!plain(raw) || !exact(raw, ["missionId", "encounterRun", "runId", "score", "scans", "completedAt"])) return false;
  return (missionIds as readonly unknown[]).includes(raw.missionId) &&
    safeCount(raw.encounterRun) && safeId(raw.runId) &&
    safeCount(raw.score) && Number(raw.score) <= 100 && safeCount(raw.scans) &&
    safeId(raw.completedAt) && !Number.isNaN(Date.parse(raw.completedAt as string)) &&
    companionMasteryRewardV22(raw.score as number, raw.scans as number) > 0;
}

export function validCompanionMasteryRecordV22(raw: unknown): raw is CompanionMasteryRecordV22 {
  if (!plain(raw) || !exact(raw, ["id", "receipts"]) ||
      !isCompanionMasteryEligibleV22(raw.id) ||
      !Array.isArray(raw.receipts) || !raw.receipts.length ||
      raw.receipts.length > MASTERY_V22_MAX_RECEIPTS) return false;
  const seen = new Set<string>();
  for (const receipt of raw.receipts) {
    if (!validCompanionMasteryReceiptV22(receipt)) return false;
    const key = receipt.missionId + ":" + receipt.encounterRun;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

/** All experience is re-derived from verified attempts, never stored as a mutable number. */
export function companionMasterySnapshotV22(
  id: ExpeditionMemberId,
  record: CompanionMasteryRecordV22 | null | undefined,
): CompanionMasterySnapshotV22 {
  const valid = record?.id === id && validCompanionMasteryRecordV22(record);
  const receipts = valid ? record.receipts : [];
  const xp = receipts.reduce((sum, item) => sum + companionMasteryRewardV22(item.score, item.scans), 0);
  const level = companionMasteryLevelForXpV22(xp);
  const milestones = MASTERY_V22_MILESTONES.filter(milestone => level >= milestone.level);
  const last = milestones.at(-1);
  return {
    id, xp, level, hunts: receipts.length,
    nextLevelXp: level === MASTERY_V22_LEVEL_CAP ? null : companionMasteryXpForLevelV22(level + 1),
    damageBonus: last?.damageBonus ?? 0,
    attackCooldownMultiplier: last?.attackCooldownMultiplier ?? 1,
    unlockedMilestones: milestones.map(milestone => milestone.label),
  };
}

export function companionMasteryRecordForV22(
  state: { masteryV22?: readonly CompanionMasteryRecordV22[] } | null | undefined,
  id: string,
): CompanionMasteryRecordV22 | null {
  return state?.masteryV22?.find(record => record.id === id) ?? null;
}

/** Converts the saved progress into an explicitly bounded combat effect. */
export function companionMasteryCombatV22(
  record: CompanionMasteryRecordV22 | null | undefined,
): CompanionMasteryCombatV22 {
  if (!record || !isCompanionMasteryEligibleV22(record.id) || !validCompanionMasteryRecordV22(record))
    return { damageBonus: 0, attackCooldownMultiplier: 1 };
  const earned = companionMasterySnapshotV22(record.id, record);
  return {
    damageBonus: Math.min(MASTERY_V22_MAX_DAMAGE_BONUS, earned.damageBonus),
    attackCooldownMultiplier: earned.attackCooldownMultiplier,
  };
}
