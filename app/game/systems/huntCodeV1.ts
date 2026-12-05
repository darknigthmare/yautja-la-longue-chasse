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
import type { HuntHonorCodeDefinition, WeaponId } from "../types";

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
