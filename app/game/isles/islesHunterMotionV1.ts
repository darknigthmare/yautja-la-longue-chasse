/** The Isles V1 · motion of the player's hunter on its native billboard (Story ISLES-IA-ANIM).
 * The native rig (hunterRig.solveHunterRig) knows idle, walk, run, jump, fall and climb; the Isles only ever asked for idle or
 * run, with a cadence tied to the clock. This module chooses walk or run by the real speed (with a margin, so the gait does
 * not flicker), advances the stride by the distance covered (the feet do not slide), absorbs a landing by the height of the
 * fall, and gives the blade attacks their wind-up, lunge and recovery, a dodge and the recoil of a wound.
 * Pure: the scene owns nothing here. Tuning: `hunter` of app/game/data/islesActorMotionV1.json. */
import motionJson from "../data/islesActorMotionV1.json";
import {solveHunterRig, type HunterRigFrame, type HunterRigInput, type HunterRigPose} from "../hunterRig";

/** Numbers of the motion of the hunter (`hunter` of islesActorMotionV1.json). Speeds in metres a second, strides in metres. */
export interface IslesHunterMotionTuningV1 {
  walkFrom: number; runFrom: number; hysteresis: number;
  walkStride: number; runStride: number; idleCycleSeconds: number; climbStride: number;
  /** A landing at `landMinSpeed` m/s of fall or more is absorbed, fully at `landFullSpeed`, for `landSeconds`: the body drops
   * `landDrop` rig units and the knees bend `landKnee` radians. */
  landMinSpeed: number; landFullSpeed: number; landSeconds: number; landDrop: number; landKnee: number;
  /** Blade attack: lean (radians) and reach (rig units) of the lunge, the striking arm, and the arm drawn back in the wind-up. */
  meleeLean: number; meleeReach: number; meleeArm: number; windupArm: number;
  /** Recoil of a wound: seconds and lean. Dodge: shift of the body (rig units, backward). */
  hurtSeconds: number; hurtLean: number; dodgeShift: number;
}

export const ISLES_HUNTER_MOTION_TUNING_V1: IslesHunterMotionTuningV1 = motionJson.hunter;

/** What the motion remembers between two frames. Live only: never saved. */
export interface IslesHunterMotionStateV1 {
  pose: HunterRigPose;
  /** Cycles of the current gait (the rig reads its fraction). */
  phase: number;
  grounded: boolean;
  /** Fall speed (m/s, positive down) of the last airborne frame. */
  fallSpeed: number;
  /** Seconds left of the landing, and its strength (0..1). */
  landLeft: number; landDepth: number;
  /** Seconds left of the recoil of a wound. */
  hurtLeft: number;
}

/** What the hunter is doing this frame. */
export interface IslesHunterMotionInputV1 {
  /** Horizontal speed in m/s, vertical speed in m/s (positive up). */
  speed: number; vy: number;
  grounded: boolean; climbing: boolean;
  /** Blade attack phase (huntMeleeCombat), seconds left in it, and the combo step (alternates the striking arm). */
  melee?: {phase: "idle" | "startup" | "active" | "recovery"; remaining: number; combo: number};
  dodging?: boolean;
  /** A wound landed this frame. */
  hurt?: boolean;
}

export function createIslesHunterMotionV1(): IslesHunterMotionStateV1 {
  return {pose: "idle", phase: 0, grounded: true, fallSpeed: 0, landLeft: 0, landDepth: 0, hurtLeft: 0};
}

/** One frame of the motion: gait chosen by speed with a margin, stride advanced by the distance covered, landing absorbed,
 * wound recoil. Returns a new state. */
export function stepIslesHunterMotionV1(state: IslesHunterMotionStateV1, input: IslesHunterMotionInputV1, dt: number,
  tuning: IslesHunterMotionTuningV1 = ISLES_HUNTER_MOTION_TUNING_V1): IslesHunterMotionStateV1 {
  const step = Math.max(0, Math.min(0.25, Number.isFinite(dt) ? dt : 0)), speed = Math.max(0, Number.isFinite(input.speed) ? input.speed : 0);
  const next: IslesHunterMotionStateV1 = {...state};
  next.landLeft = Math.max(0, state.landLeft - step); next.hurtLeft = Math.max(0, state.hurtLeft - step);
  if (input.hurt) next.hurtLeft = tuning.hurtSeconds;
  // Landing: the speed of the fall just before the feet touch decides how deep the body gives.
  if (!input.grounded && !input.climbing) next.fallSpeed = Math.max(0, -input.vy);
  if (input.grounded && !state.grounded && !input.climbing) {
    const depth = (state.fallSpeed - tuning.landMinSpeed) / Math.max(0.01, tuning.landFullSpeed - tuning.landMinSpeed);
    if (state.fallSpeed >= tuning.landMinSpeed) { next.landDepth = Math.max(0.25, Math.min(1, depth)); next.landLeft = tuning.landSeconds; }
    next.fallSpeed = 0;
  }
  next.grounded = input.grounded;
  let pose: HunterRigPose;
  if (input.climbing) pose = "climb";
  else if (!input.grounded) pose = input.vy > 0 ? "jump" : "fall";
  else {
    // A margin around each threshold: the gait changes only once the speed is clearly past it.
    const was = state.pose, m = tuning.hysteresis;
    if (was === "run") pose = speed >= tuning.runFrom - m ? "run" : speed >= tuning.walkFrom ? "walk" : "idle";
    else if (was === "walk") pose = speed >= tuning.runFrom + m ? "run" : speed >= tuning.walkFrom * 0.5 ? "walk" : "idle";
    else pose = speed >= tuning.runFrom ? "run" : speed >= tuning.walkFrom + m * 0.5 ? "walk" : "idle";
  }
  const cycle = pose === "run" ? speed / Math.max(0.1, tuning.runStride) : pose === "walk" ? speed / Math.max(0.1, tuning.walkStride)
    : pose === "climb" ? Math.abs(input.vy) / Math.max(0.1, tuning.climbStride) : pose === "idle" ? 1 / Math.max(0.1, tuning.idleCycleSeconds) : 0;
  next.pose = pose;
  next.phase = (state.phase + cycle * step) % 1024;
  return next;
}

/** The rig input of the motion: gait and stride, plus the additive offsets of the landing, the blade attack, the dodge and the
 * wound. `base` gives what the frame already knows (facing, aim, speeds in rig units). */
export function islesHunterRigInputV1(state: IslesHunterMotionStateV1, base: {facing: -1 | 1; speed: number; verticalVelocity: number; aimAngle?: number},
  input: Pick<IslesHunterMotionInputV1, "melee" | "dodging">, tuning: IslesHunterMotionTuningV1 = ISLES_HUNTER_MOTION_TUNING_V1): HunterRigInput {
  const joints: NonNullable<HunterRigInput["jointRotations"]> = {};
  const add = (bone: keyof typeof joints, value: number) => { joints[bone] = (joints[bone] ?? 0) + value; };
  let rootX = 0, rootY = 0, rootRotation = 0;
  if (state.landLeft > 0 && state.pose !== "climb") {
    // Fastest give at the touch, then the body rises again.
    const k = state.landDepth * Math.sin(Math.min(1, state.landLeft / Math.max(0.01, tuning.landSeconds)) * Math.PI / 2);
    rootY += tuning.landDrop * k; rootRotation += 0.08 * k;
    add("legFrontUpper", -tuning.landKnee * 0.6 * k); add("legFrontLower", tuning.landKnee * k);
    add("legBackUpper", tuning.landKnee * 0.4 * k); add("legBackLower", tuning.landKnee * 0.8 * k);
    add("torso", 0.12 * k);
  }
  const melee = input.melee;
  if (melee && melee.phase !== "idle") {
    const front = melee.combo % 2 === 0;
    const arm = front ? "armFrontUpper" : "armBackUpper", fore = front ? "armFrontLower" : "armBackLower";
    if (melee.phase === "startup") { add(arm, tuning.windupArm); add(fore, 0.4); add("torso", -0.08); rootRotation -= 0.05; }
    else if (melee.phase === "active") { add(arm, tuning.meleeArm); add(fore, -0.2); add("torso", tuning.meleeLean); rootRotation += tuning.meleeLean * 0.5; rootX += tuning.meleeReach; add("legFrontUpper", -0.35); add("legBackUpper", 0.3); }
    else { add(arm, tuning.meleeArm * 0.35); add("torso", tuning.meleeLean * 0.3); rootX += tuning.meleeReach * 0.3; }
  }
  if (input.dodging) { rootX += tuning.dodgeShift; rootY += tuning.landDrop * 0.4; add("torso", 0.15); add("legFrontUpper", -0.3); add("legBackLower", 0.4); }
  if (state.hurtLeft > 0) {
    const k = state.hurtLeft / Math.max(0.01, tuning.hurtSeconds);
    rootRotation += tuning.hurtLean * k; add("head", -0.12 * k); add("torso", tuning.hurtLean * k);
  }
  return {pose: state.pose, phase: state.phase, facing: base.facing, speed: base.speed, verticalVelocity: base.verticalVelocity, scale: 1,
    worldX: 64, worldY: 70, ...(base.aimAngle !== undefined ? {aimAngle: base.aimAngle} : {}),
    ...(Object.keys(joints).length ? {jointRotations: joints} : {}), ...(rootX || rootY ? {rootOffset: {x: rootX, y: rootY}} : {}),
    ...(rootRotation ? {rootRotation} : {})};
}

/** The rig frame of the motion, solved by the shared native rig. */
export function islesHunterRigFrameV1(state: IslesHunterMotionStateV1, base: {facing: -1 | 1; speed: number; verticalVelocity: number; aimAngle?: number},
  input: Pick<IslesHunterMotionInputV1, "melee" | "dodging">, tuning: IslesHunterMotionTuningV1 = ISLES_HUNTER_MOTION_TUNING_V1): HunterRigFrame {
  return solveHunterRig(islesHunterRigInputV1(state, base, input, tuning));
}
