import { invertAffine, solveHunterRig, transformPoint, type HunterRigFrame, type HunterRigInput } from "./hunterRig";
import { PREDATOR_LEAP, type PredatorLeapState } from "./systems/predatorLeap";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
type LeapPose = Pick<HunterRigInput, "pose" | "phase" | "rootOffset" | "rootRotation" | "jointRotations">;

/**
 * Additive joint articulation on the existing registered skeleton. Every head,
 * armour plate, pigment, dreadlock and carried attachment keeps its own bone.
 * These authored timings are a PHG-inspired 2D adaptation, not captured PHG data.
 */
export function samplePredatorLeapPose(state: PredatorLeapState, velocityY = 0): LeapPose | null {
  if (state.phase === "idle") return null;
  const elapsed = Math.max(0, Number.isFinite(state.elapsedSeconds) ? state.elapsedSeconds : 0);
  const charge = clamp(Number.isFinite(state.charge) ? state.charge : 0);
  if (state.phase === "aim") {
    const load = smooth(elapsed / 0.12) * (0.72 + charge * 0.28);
    return {
      pose: "idle", phase: 0, rootOffset: { x: -7 * load, y: 25 * load }, rootRotation: 0.055 * load,
      jointRotations: {
        pelvis: -0.15 * load, torso: -0.29 * load, head: 0.28 * load,
        legFrontUpper: -0.68 * load, legFrontLower: 1.05 * load,
        legBackUpper: -0.24 * load, legBackLower: 0.73 * load,
        armFrontUpper: 0.48 * load, armFrontLower: -0.45 * load,
        armBackUpper: 0.42 * load, armBackLower: -0.34 * load,
      },
    };
  }
  if (state.phase === "land") {
    const contact = 1 - smooth(elapsed / PREDATOR_LEAP.landingSeconds);
    return {
      pose: "idle", phase: 0, rootOffset: { x: 5 * contact, y: 29 * contact }, rootRotation: 0.05 * contact,
      jointRotations: {
        pelvis: -0.13 * contact, torso: -0.26 * contact, head: 0.26 * contact,
        legFrontUpper: -0.67 * contact, legFrontLower: 1.11 * contact,
        legBackUpper: -0.33 * contact, legBackLower: 0.86 * contact,
        armFrontUpper: -0.38 * contact, armFrontLower: -0.48 * contact,
        armBackUpper: 0.42 * contact, armBackLower: 0.42 * contact,
      },
    };
  }
  const takeoff = 1 - smooth(elapsed / 0.16);
  const descending = smooth((velocityY + 50) / 550);
  const fold = smooth(elapsed / 0.18) * (1 - 0.62 * descending);
  return {
    pose: "idle", phase: 0, rootOffset: { x: 7 - 5 * descending, y: -3 * fold },
    rootRotation: -0.18 * (1 - descending),
    jointRotations: {
      pelvis: -0.1 * fold, torso: -0.25 + 0.1 * descending, head: 0.22 - 0.09 * descending,
      legFrontUpper: -0.22 * takeoff - 0.82 * fold - 0.18 * descending,
      legFrontLower: 0.16 * takeoff + 1.32 * fold + 0.24 * descending,
      legBackUpper: 0.25 * takeoff + 0.5 * fold - 0.15 * descending,
      legBackLower: 0.18 * takeoff + 1.01 * fold + 0.29 * descending,
      armFrontUpper: -0.95 * takeoff - 0.58 * fold - 0.44 * descending,
      armFrontLower: -0.57 * takeoff - 0.7 * fold - 0.18 * descending,
      armBackUpper: 0.67 * takeoff + 0.39 * fold + 0.48 * descending,
      armBackLower: 0.4 * takeoff + 0.49 * fold + 0.25 * descending,
    },
  };
}

/** Preserve both original sole contacts during anticipation and impact recovery. */
export function solvePredatorLeapRig(input: HunterRigInput, state: PredatorLeapState): HunterRigFrame {
  const pose = samplePredatorLeapPose(state, input.verticalVelocity);
  if (!pose) return solveHunterRig(input);
  const base: HunterRigInput = { ...input, pose: "idle", phase: 0, rootOffset: undefined,
    rootRotation: 0, jointRotations: undefined, aimAngle: undefined, handAimAngle: undefined, wristAimAngle: undefined };
  const posed: HunterRigInput = { ...base, ...pose, jointRotations: { ...pose.jointRotations } };
  if (state.phase === "flight") return solveHunterRig(posed);
  const standing = solveHunterRig(base);
  const frame = solveHunterRig(posed);
  const pelvisInverse = invertAffine(frame.bones.pelvis);
  for (const [upper, lower, foot, bend] of [
    ["legFrontUpper", "legFrontLower", "footFront", 1],
    ["legBackUpper", "legBackLower", "footBack", -1],
  ] as const) {
    const target = transformPoint(pelvisInverse, transformPoint(standing.bones[foot], { x: 0, y: 0 }));
    const hip = frame.localMatrices[upper], first = frame.localMatrices[lower], second = frame.localMatrices[foot];
    const dx = target.x - hip.e, dy = target.y - hip.f;
    const a = Math.hypot(first.e, first.f), b = Math.hypot(second.e, second.f);
    const distance = Math.max(Math.abs(a - b) + 1e-8, Math.min(a + b, Math.hypot(dx, dy)));
    const angle = Math.acos(Math.max(-1, Math.min(1, (distance * distance - a * a - b * b) / (2 * a * b)))) * bend;
    const firstAngle = Math.atan2(first.f, first.e), secondAngle = Math.atan2(second.f, second.e);
    const upperAngle = Math.atan2(dy, dx) - Math.atan2(b * Math.sin(angle), a + b * Math.cos(angle)) - firstAngle;
    const lowerAngle = angle + firstAngle - secondAngle;
    const joints = posed.jointRotations!;
    joints[upper] = upperAngle; joints[lower] = lowerAngle;
    joints[foot] = -(posed.rootRotation ?? 0) - (joints.pelvis ?? 0) - upperAngle - lowerAngle;
  }
  return solveHunterRig(posed);
}
