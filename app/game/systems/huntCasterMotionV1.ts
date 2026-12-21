import { stepCasterServoV1 } from "../hunterCasterKinematicsV1";

/** Presentation mechanics for the shoulder cannon, driven only by hunt time.
 * Durations and servo speed are tuning for La Longue Chasse, not film measurements.
 * Ammunition, energy, charge and heat remain owned by weaponModelGameplay.
 */
export const HUNT_CASTER_MOTION_V1 = Object.freeze({
  deploySeconds: .28,
  retractSeconds: .34,
  recoilSeconds: .16,
  turnRadiansPerSecond: 7.5,
});

export interface HuntCasterMotionV1 {
  readonly deployment: number;
  readonly recoil: number;
  readonly aimAngle: number;
  readonly facing: -1 | 1;
  readonly active: boolean;
}

export interface HuntCasterMotionInputV1 {
  readonly deltaSeconds: number;
  readonly selected: boolean;
  readonly blocked: boolean;
  readonly aimAngle: number;
  readonly facing: -1 | 1;
}

const finite = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;
const unit = (value: unknown, fallback = 0): number => Math.min(1, Math.max(0, finite(value, fallback)));
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Old checkpoints have no presentation history. They keep the current stance
 * on the first step; subsequent selections and action interruptions animate it.
 */
export function stepHuntCasterMotionV1(
  previous: HuntCasterMotionV1 | undefined,
  input: HuntCasterMotionInputV1,
): HuntCasterMotionV1 {
  const facing = input.facing < 0 ? -1 : 1;
  const active = input.selected && !input.blocked;
  const desired = active ? finite(input.aimAngle, facing > 0 ? 0 : Math.PI) : facing > 0 ? 0 : Math.PI;
  const delta = Math.min(.1, Math.max(0, finite(input.deltaSeconds, 0)));
  const deployed = unit(previous?.deployment, previous === undefined && active ? 1 : 0);
  const deployment = active
    ? Math.min(1, deployed + delta / HUNT_CASTER_MOTION_V1.deploySeconds)
    : Math.max(0, deployed - delta / HUNT_CASTER_MOTION_V1.retractSeconds);
  // Mirroring the hunter preserves the local barrel angle. The servo then
  // travels by the shortest arc, including crossings of -PI/PI.
  const oldAngle = finite(previous?.aimAngle, desired);
  const from = previous && previous.facing !== facing ? Math.PI - oldAngle : oldAngle;
  const difference = wrap(desired - from);
  const servo = stepCasterServoV1(from, from + difference, delta, {
    minimum: from - Math.PI, maximum: from + Math.PI,
    radiansPerSecond: HUNT_CASTER_MOTION_V1.turnRadiansPerSecond,
  });
  const aimAngle = wrap(servo.angle);
  return {
    deployment,
    recoil: Math.max(0, unit(previous?.recoil) - delta / HUNT_CASTER_MOTION_V1.recoilSeconds),
    aimAngle,
    facing,
    active,
  };
}

/** Undefined is a legacy caller with the already-deployed historical rig. */
export function huntCasterReadyV1(motion: HuntCasterMotionV1 | undefined, blocked = false): boolean {
  return !blocked && (motion === undefined || unit(motion.deployment) >= 1 - 1e-8);
}

/** Called exactly once after a successful shot; rejected attempts never recoil. */
export function pulseHuntCasterMotionV1(
  motion: HuntCasterMotionV1 | undefined,
  aimAngle: number,
  facing: -1 | 1,
): HuntCasterMotionV1 {
  return { deployment: unit(motion?.deployment, 1), recoil: 1,
    aimAngle: wrap(finite(aimAngle, facing > 0 ? 0 : Math.PI)), facing: facing < 0 ? -1 : 1, active: true };
}
