/**
 * Kinematics for the existing native shoulder bracket. Angles and servo speeds
 * are game-animation tuning, not measured specifications from a film or prop.
 * No source sprite is stretched: two parallel rigid links turn at their own
 * shoulder sockets and carry the translating bearing under the aiming head.
 */
export type CasterMountSideV1 = "left" | "right";
export interface CasterPointV1 { readonly x: number; readonly y: number }

/** Local fold range of the historical V3 bracket, in radians. */
export const CASTER_FOLD_ANGLE_V1 = -1.35;

const finite = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;
const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.max(minimum, Math.min(maximum, value));

export function casterDeploymentV1(value: unknown): number {
  return clamp(finite(value, 1), 0, 1);
}

/** The anatomical side is stable when facing mirrors the complete hunter. */
export function casterShoulderBoneV1(side: CasterMountSideV1): "armFrontUpper" | "armBackUpper" {
  return side === "left" ? "armFrontUpper" : "armBackUpper";
}

/**
 * Points share the mount's unscaled local coordinate system. The bearing's
 * displacement is the exact end of the upper rigid link; the parallel lower
 * link keeps its authored spacing from that bearing. The circular aiming yoke
 * can rotate at this bearing independently of the bracket's deployment.
 */
export function solveCasterLinkageV1(
  rawDeployment: unknown,
  upperPivot: CasterPointV1,
  bearingPivot: CasterPointV1,
): { deployment: number; supportAngle: number; bearingOffset: CasterPointV1 } {
  const deployment = casterDeploymentV1(rawDeployment);
  // Smoothstep belongs to the geometric pose, leaving the caller in control of
  // elapsed time, interruptions and pause. Both end poses have zero angular slope.
  const eased = deployment * deployment * (3 - 2 * deployment);
  const supportAngle = deployment === 1 ? 0 : CASTER_FOLD_ANGLE_V1 * (1 - eased);
  if (supportAngle === 0) return { deployment, supportAngle: 0, bearingOffset: { x: 0, y: 0 } };
  const x = bearingPivot.x - upperPivot.x, y = bearingPivot.y - upperPivot.y;
  const cos = Math.cos(supportAngle), sin = Math.sin(supportAngle);
  return { deployment, supportAngle, bearingOffset: {
    x: cos * x - sin * y - x,
    y: sin * x + cos * y - y,
  } };
}

export interface CasterServoLimitsV1 {
  /** Mechanical local angle interval; it must fit within one turn. */
  readonly minimum: number;
  readonly maximum: number;
  readonly radiansPerSecond: number;
}

/**
 * Optional bounded servo for a simulation owner. The rig itself never clamps
 * aim: callers pass the resulting world angle to retain one rendered/fire axis.
 * Zero/invalid elapsed time cannot advance the mechanism; no angular wrapping
 * can teleport it through a mechanical stop. Units are radians and seconds.
 */
export function stepCasterServoV1(
  currentAngle: number,
  desiredAngle: number,
  deltaSeconds: number,
  limits: CasterServoLimitsV1,
): { angle: number; targetAngle: number; atStop: boolean; aligned: boolean } {
  const first = finite(limits.minimum, -Math.PI), last = finite(limits.maximum, Math.PI);
  const minimum = Math.min(first, last), maximum = Math.max(first, last);
  const current = clamp(finite(currentAngle, 0), minimum, maximum);
  const desired = finite(desiredAngle, current);
  const targetAngle = clamp(desired, minimum, maximum);
  const travel = Math.max(0, finite(deltaSeconds, 0)) * Math.max(0, finite(limits.radiansPerSecond, 0));
  const difference = targetAngle - current;
  const angle = Math.abs(difference) <= travel ? targetAngle : current + Math.sign(difference) * travel;
  return { angle, targetAngle, atStop: desired !== targetAngle, aligned: Math.abs(targetAngle - angle) < 1e-8 };
}
