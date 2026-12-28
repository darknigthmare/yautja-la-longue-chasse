/** The Isles V1 · body poses of the people, the animals and the bosses (Story ISLES-IA-ANIM).
 * The behaviour modules (islesPeopleV1, islesFaunaV1, islesBossV1) say what a body is doing; this module turns it into
 * a handful of numbers the scene applies to a volume or a model (islesPoseRigV1): crouch, lean, arms raised, a kick,
 * a fall that takes its time, the stride of the legs. Pure: no engine, no clock of the machine.
 * Tuning: `poses` of app/game/data/islesActorMotionV1.json. */
import motionJson from "../data/islesActorMotionV1.json" with {type: "json"};

/** What the scene needs to draw one body. Every field is a plain number so that two poses can be blended. */
export interface IslesBodyPoseV1 {
  /** 0 standing … 1 crouched low. */
  crouch: number;
  /** Forward lean of the body, in radians (negative leans back). */
  lean: number;
  /** Side tilt of the whole body, in radians. */
  tilt: number;
  /** 0..1 weapon or arms raised toward the target. */
  aim: number;
  /** 0..1 arms over the head (fear, cowering). */
  guard: number;
  /** 0..1 kick of a shot fired or of a blow received. */
  kick: number;
  /** 0..1 progress of the fall to the ground. */
  fall: number;
  /** +1: falls on its back (or on its right side for an animal); -1: forward. */
  fallSide: number;
  /** Cycles of the legs per second (0: still). */
  stride: number;
  /** Swing of the legs and arms, in radians. */
  swing: number;
  /** Turn of the head relative to the body, in radians. */
  look: number;
  /** 0..1 forward reach of a lunge, a bite or a pounce. */
  lunge: number;
  /** 0 ears as built … 1 pricked up and forward (an animal that caught a smell or a sound). Optional: absent is 0. */
  ears?: number;
}

/** Tuning of the poses (`poses` of islesActorMotionV1.json). */
export interface IslesPoseTuningV1 {
  /** Rate at which a drawn pose follows its target, per second. */
  smoothing: number;
  fallSeconds: number;
  walkCadence: number; runCadence: number;
  crouchSquash: number;
  swingWalk: number; swingRun: number;
  flinchKick: number;
  shotKickSeconds: number; biteSeconds: number; attackSeconds: number;
}

export const ISLES_POSE_TUNING_V1: IslesPoseTuningV1 = motionJson.poses;

/** A body standing still. */
export const ISLES_NEUTRAL_POSE_V1: Readonly<IslesBodyPoseV1> = Object.freeze({
  crouch: 0, lean: 0, tilt: 0, aim: 0, guard: 0, kick: 0, fall: 0, fallSide: 1, stride: 0, swing: 0, look: 0, lunge: 0,
});

const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
/** 1 right after an event `ago` seconds old, down to 0 after `span` seconds; 0 when it never happened. */
const fresh = (ago: number | undefined, span: number) => ago === undefined || ago < 0 || span <= 0 ? 0 : clamp01(1 - ago / span);

/** What the pose of a person is read from (islesPeopleV1 gives it with its view). */
export interface IslesPersonPoseInputV1 {
  state: string; armed: boolean; dead: boolean;
  /** Reaction under way: flinch, cower, spooked, cover, hide, peek, scan, dodge, strafe, retreat. */
  react?: string;
  /** Seconds since the person last fired, since it died. */
  shotAgo?: number; diedAgo?: number;
  /** Seconds left of a flinch. */
  flinch?: number;
  /** Turn of the head of a person scanning around, in radians. */
  look?: number;
}

/** The pose of a person: walk or run by its state, weapon raised when on guard or fighting, low in cover, arms over the head
 * when cowering, a flinch when struck, a fall that takes `fallSeconds` after death. */
export function islesPersonPoseV1(p: IslesPersonPoseInputV1, tuning: IslesPoseTuningV1 = ISLES_POSE_TUNING_V1): IslesBodyPoseV1 {
  const pose: IslesBodyPoseV1 = {...ISLES_NEUTRAL_POSE_V1};
  if (p.dead) {
    pose.fall = p.diedAgo === undefined ? 1 : clamp01(p.diedAgo / Math.max(0.05, tuning.fallSeconds));
    pose.fallSide = 1;
    return pose;
  }
  const run = p.state === "flee" || p.state === "combat" && p.react !== "peek" && p.react !== "hide";
  const moving = p.state === "walk" || p.state === "flee" || p.state === "search" || p.react === "strafe" || p.react === "dodge" || p.react === "retreat";
  if (moving) {
    pose.stride = run || p.react === "dodge" || p.react === "retreat" ? tuning.runCadence : tuning.walkCadence;
    pose.swing = run ? tuning.swingRun : tuning.swingWalk;
    pose.lean = run ? 0.18 : 0.04;
  }
  if (p.armed && (p.state === "combat" || p.state === "alert" || p.state === "search")) pose.aim = p.state === "search" ? 0.6 : 1;
  if (p.state === "search" && p.armed) { pose.crouch = 0.15; pose.lean = Math.max(pose.lean, 0.08); }
  if (p.state === "flee") pose.guard = p.armed ? 0 : 0.35;
  switch (p.react) {
    case "cower": pose.crouch = 0.85; pose.guard = 1; pose.lean = 0.35; pose.stride = 0; pose.swing = 0; pose.aim = 0; break;
    case "spooked": pose.lean = -0.12; pose.guard = 0.5; pose.stride = tuning.walkCadence * 0.6; pose.swing = tuning.swingWalk * 0.6; break;
    case "hide": pose.crouch = 0.75; pose.aim = 0.3; pose.stride = 0; pose.swing = 0; break;
    case "peek": pose.crouch = 0.35; pose.aim = 1; pose.stride = 0; pose.swing = 0; break;
    case "cover": pose.crouch = 0.4; pose.lean = 0.3; break;
    case "dodge": pose.crouch = 0.45; pose.tilt = 0.35; break;
    case "strafe": pose.aim = 1; pose.crouch = 0.2; break;
    case "retreat": pose.aim = 0; break;
    case "scan": pose.look = p.look ?? 0; pose.stride = 0; pose.swing = 0; break;
    default: break;
  }
  const shot = fresh(p.shotAgo, tuning.shotKickSeconds);
  if (shot > 0) pose.kick = Math.max(pose.kick, shot * 0.6);
  if (p.react === "flinch" || (p.flinch ?? 0) > 0) { pose.kick = Math.max(pose.kick, tuning.flinchKick); pose.lean = -0.25; pose.stride = 0; pose.swing = 0; }
  return pose;
}

/** What the pose of an animal is read from (islesFaunaV1 gives it with its view). */
export interface IslesAnimalPoseInputV1 {
  state: string; dead: boolean; airborne: boolean;
  /** Act under way: stalk, pounce, threat, flinch, return, sniff, track, approach, stand (the last two: islesActorSensesV2). */
  act?: string;
  /** Seconds since its last bite, since it died. */
  biteAgo?: number; diedAgo?: number;
}

/** The pose of an animal: low and slow when it stalks, stretched in a pounce, braced in a threat display, head down when it
 * grazes or eats, a bite that dips forward, a fall on its side. */
export function islesAnimalPoseV1(a: IslesAnimalPoseInputV1, tuning: IslesPoseTuningV1 = ISLES_POSE_TUNING_V1): IslesBodyPoseV1 {
  const pose: IslesBodyPoseV1 = {...ISLES_NEUTRAL_POSE_V1};
  if (a.dead) {
    pose.fall = a.diedAgo === undefined ? 1 : clamp01(a.diedAgo / Math.max(0.05, tuning.fallSeconds));
    return pose;
  }
  if (a.airborne) { pose.stride = tuning.runCadence * 1.5; pose.swing = 0.2; return pose; }
  const running = a.state === "flee" || a.state === "hunt" || a.state === "charge";
  if (running || a.state === "wander") {
    pose.stride = running ? tuning.runCadence : tuning.walkCadence;
    pose.swing = running ? tuning.swingRun : tuning.swingWalk;
    pose.lean = running ? 0.08 : 0;
  }
  if (a.state === "feed") pose.lean = 0.35;
  else if (a.state === "alert") pose.lean = -0.1;
  else if (a.state === "rest") pose.crouch = 0.5;
  switch (a.act) {
    case "stalk": pose.crouch = 0.45; pose.lean = 0.12; pose.stride = tuning.walkCadence * 0.6; pose.swing = tuning.swingWalk * 0.7; break;
    case "pounce": pose.lunge = 1; pose.lean = -0.15; pose.stride = tuning.runCadence * 1.2; pose.swing = tuning.swingRun; break;
    case "threat": pose.crouch = 0.25; pose.lean = 0.2; pose.stride = 0; pose.swing = 0; break;
    case "flinch": pose.kick = tuning.flinchKick; pose.tilt = 0.2; pose.stride = 0; break;
    // Senses (ISLES-IA-ANIM-2): head raised into the wind, still; nose to the ground along a trail.
    case "sniff": pose.lean = -0.16; pose.crouch = 0.1; pose.stride = 0; pose.swing = 0; break;
    case "track": pose.lean = 0.32; pose.crouch = 0.2; pose.stride = tuning.walkCadence * 0.8; pose.swing = tuning.swingWalk * 0.8; break;
    default: break;
  }
  const bite = fresh(a.biteAgo, tuning.biteSeconds);
  if (bite > 0) { pose.lunge = Math.max(pose.lunge, Math.sin(bite * Math.PI)); pose.lean = Math.max(pose.lean, 0.25 * bite); }
  return pose;
}

/** What the pose of a boss is read from (islesBossV1). */
export interface IslesBossPoseInputV1 {
  status: string; moving: boolean;
  /** Seconds left of the stagger, of the roar of a new phase, of a dodge. */
  stagger?: number; roar?: number; dodge?: number;
  /** An attack is about to strike (its telegraph). */
  windup?: boolean;
  /** Seconds since the last attack; side of the strafe or of the dodge. */
  attackAgo?: number; side?: number;
}

/** The pose of a boss: braced while it waits for the choice, arms raised in the roar of a new phase, drawn back in the
 * telegraph of an attack, the kick of the attack, staggered by a heavy blow, low in a dodge. */
export function islesBossPoseV1(b: IslesBossPoseInputV1, tuning: IslesPoseTuningV1 = ISLES_POSE_TUNING_V1): IslesBodyPoseV1 {
  const pose: IslesBodyPoseV1 = {...ISLES_NEUTRAL_POSE_V1};
  if (b.status === "defeated") { pose.fall = 1; return pose; }
  if (b.status === "awaitingChoice") { pose.crouch = 0.55; pose.lean = 0.3; pose.guard = 0.3; return pose; }
  if (b.moving) { pose.stride = tuning.walkCadence; pose.swing = tuning.swingWalk; }
  pose.aim = 1;
  if ((b.roar ?? 0) > 0) { pose.aim = 0; pose.guard = 0.8; pose.lean = -0.25; pose.stride = 0; pose.swing = 0; }
  if (b.windup) { pose.lean = -0.18; pose.crouch = 0.2; }
  const struck = fresh(b.attackAgo, tuning.attackSeconds);
  if (struck > 0) { pose.lunge = Math.sin(struck * Math.PI); pose.kick = struck * 0.5; }
  if ((b.dodge ?? 0) > 0) { pose.crouch = 0.5; pose.tilt = 0.4 * (b.side ?? 1); pose.stride = tuning.runCadence; pose.swing = tuning.swingRun; }
  if ((b.stagger ?? 0) > 0) { pose.kick = 1; pose.lean = -0.3; pose.tilt = 0.15; pose.stride = 0; pose.swing = 0; pose.aim = 0.2; }
  return pose;
}

/** Eases a drawn pose toward its target (`rate` per second); the fall and the stride follow at once (the fall is already
 * timed by its own clock, a stride that lags would slide the feet). Returns a new pose. */
export function islesBlendPoseV1(current: IslesBodyPoseV1 | undefined, target: IslesBodyPoseV1, rate: number, dt: number): IslesBodyPoseV1 {
  if (!current) return {...target};
  const k = 1 - Math.exp(-Math.max(0, rate) * Math.max(0, Math.min(0.25, dt)));
  const mix = (a: number, b: number) => a + (b - a) * k;
  return {crouch: mix(current.crouch, target.crouch), lean: mix(current.lean, target.lean), tilt: mix(current.tilt, target.tilt),
    aim: mix(current.aim, target.aim), guard: mix(current.guard, target.guard), kick: mix(current.kick, target.kick),
    fall: target.fall, fallSide: target.fallSide, stride: target.stride, swing: mix(current.swing, target.swing),
    look: mix(current.look, target.look), lunge: mix(current.lunge, target.lunge),
    ...(current.ears !== undefined || target.ears !== undefined ? {ears: mix(current.ears ?? 0, target.ears ?? 0)} : {})};
}
