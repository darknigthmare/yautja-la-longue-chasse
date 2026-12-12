/**
 * Hunt code of the campaign hunts (HuntCanvas) — pure rules, values from
 * `HUNT_HONOR_CODE` in `app/game/data.ts`.
 *
 * Source : BIBLE_DE_CAMPAGNE.md, « Honneur, Bad Blood et Enforcer » ›
 * « Les infractions » (« Tuer une proie sans défense ou indigne » : jugement)
 * et « Économie chiffrée » (« proie non digne (… désarmée …) : gain annulé +
 * infraction »).
 *
 * - A human is defenceless when its definition carries no weapon (listed in
 *   `unarmedHumanEnemyIds`), or when the runtime says it was disarmed or has
 *   surrendered. Killing one gives no honour and no trophy and records a
 *   violation whose id names the tribunal infraction kind.
 * - The cloak no longer drops on attack: a blade strike or a shot of a listed
 *   ranged weapon (the shoulder cannon) makes it flicker for a short time.
 */
import type { HonorEvent, HuntHonorCodeDefinition, WeaponId } from "../types";

export const DEFENSELESS_INFRACTION_EVENT_PREFIX_V147 = "infraction:kill-defenseless-or-unworthy:";

/** Shared by the native archive decoders and the tribunal report reader. */
export function isDefenselessViolationV147(value: unknown): value is HonorEvent {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const event = value as Partial<HonorEvent>;
  return event.kind === "violation" && typeof event.id === "string" &&
    event.id.startsWith(DEFENSELESS_INFRACTION_EVENT_PREFIX_V147) &&
    event.id.length > DEFENSELESS_INFRACTION_EVENT_PREFIX_V147.length &&
    typeof event.label === "string" && Number.isFinite(event.value) &&
    (event.maskRecordingV147 === undefined || typeof event.maskRecordingV147 === "boolean");
}

/** What the code needs to know of a target when it dies. */
export interface HuntCodeTargetV1 {
  kind: string;
  archetype: string;
  boss: boolean;
  /** Runtime state: weapon lost (no source sets it yet). */
  disarmed?: boolean;
  /** Runtime state: the human gave up (no source sets it yet). */
  surrendered?: boolean;
}

/** True when killing this target breaks « proie sans défense ». Bosses are never defenceless. */
export function isDefenselessHumanV1(
  target: HuntCodeTargetV1,
  code: Pick<HuntHonorCodeDefinition, "unarmedHumanEnemyIds">,
): boolean {
  if (target.boss || target.kind !== "human") return false;
  return target.disarmed === true || target.surrendered === true ||
    code.unarmedHumanEnemyIds.includes(target.archetype);
}

/** Honour event of a defenceless kill: one per victim, named after the tribunal infraction kind. */
export function defenselessKillViolationV1(
  enemyId: string,
  code: Pick<HuntHonorCodeDefinition, "defenselessKill" | "infractionKind">,
): { id: string; label: string; value: number; kind: "violation" } {
  return {
    id: `infraction:${code.infractionKind}:${enemyId}`,
    label: `Code rompu : ${code.defenselessKill.label}`,
    value: -code.defenselessKill.violationPenalty,
    kind: "violation",
  };
}

/** Seconds of cloak flicker caused by an attack: melee always, ranged only for the listed weapons. */
export function cloakDisturbanceSecondsV1(
  source: "melee" | WeaponId,
  code: Pick<HuntHonorCodeDefinition, "cloakDisturbance">,
): number {
  const disturbance = code.cloakDisturbance;
  if (source === "melee" || disturbance.rangedWeaponIds.includes(source)) {
    return Math.max(0, disturbance.seconds);
  }
  return 0;
}

/** Remaining flicker after `delta` seconds. */
export function stepCloakDisturbanceV1(remainingSeconds: number, delta: number): number {
  return Math.max(0, remainingSeconds - Math.max(0, delta));
}

/** Visibility added to a cloaked hunter while the cloak flickers. */
export function cloakDisturbanceVisibilityV1(
  remainingSeconds: number,
  code: Pick<HuntHonorCodeDefinition, "cloakDisturbance">,
): number {
  return remainingSeconds > 0 ? code.cloakDisturbance.visibility : 0;
}

/** Campaign ice pillars (Cryostalker world) that a charge can break a plate on. */
const CAMPAIGN_ARMOR_BREAK_PILLAR_PREFIX_V1 = "i-pillar-";
const CAMPAIGN_ARMOR_BREAK_NEST_PILLAR_V1 = "feature-i-nest-pillar";

/**
 * True when a charging Cryostalker that hits this cover breaks one armour plate
 * (« Force contre instinct », `environmental-armor-break`).
 *
 * - The campaign ice world keeps its own pillars, by id, exactly as before.
 * - A hosted custom level (homeworld region trails) also counts every cover marked
 *   `destructible`: the region generator places its breakable pillars that way.
 *   The `hosted` guard keeps the campaign ice behaviour unchanged.
 *
 * @example
 * isArmorBreakPillarV1({ id: "homeworld-hunt-ash-marches-1-s4-pillar-0", destructible: true }, true) // true
 */
export function isArmorBreakPillarV1(cover: { id: string; destructible?: boolean }, hosted: boolean): boolean {
  if (cover.id.startsWith(CAMPAIGN_ARMOR_BREAK_PILLAR_PREFIX_V1) || cover.id === CAMPAIGN_ARMOR_BREAK_NEST_PILLAR_V1) return true;
  return hosted && cover.destructible === true;
}
