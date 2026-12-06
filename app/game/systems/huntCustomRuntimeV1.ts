import type { HuntCustomBossMotionV1, HuntCustomEscortV1 } from "./huntCustomLevelV1";

/**
 * Pure state machines of the hosted-level V1.1 gameplay extensions, stepped by
 * the hunt runtime (`HuntCanvas`) on its fixed 1/60 s clock:
 * - the escort: a convoy in the world and evacuation hold zones ({@link stepHuntEscortV1});
 * - the boss body motion: flying or swimming ({@link stepHuntBossMotionV1}).
 *
 * No Canvas, React, clock or randomness. States are plain data and never mutated.
 * Not thread-affine.
 *
 * @example
 * let escort = createHuntEscortStateV1(level.escort!);
 * ({ state: escort } = stepHuntEscortV1(escort, level.escort!, { hunterX, threatXs, deltaSeconds: 1 / 60 }));
 */

// --- escort -----------------------------------------------------------------

/** `complete` and `failed` are terminal. The field names match the clan-war theatre tracker on purpose. */
export type HuntEscortPhaseV1 = "convoy" | "holds" | "complete" | "failed";
export type HuntEscortEventV1 = "checkpoint" | "convoy-arrived" | "convoy-hit" | "casualty" | "point-held" | "complete" | "failed";
export type HuntEscortFailureV1 = "convoy-lost" | "overrun";

/** Escort state; plain data. Positions are world x. */
export interface HuntEscortStateV1 {
  phase: HuntEscortPhaseV1;
  /** Furthest hunter x seen (the road the hunter has opened). */
  frontierX: number;
  convoyX: number;
  /** Index of the last checkpoint the convoy reached. */
  convoyStage: number;
  integrity: number;
  convoyMotion: "waiting" | "rolling" | "halted" | "arrived";
  /** Hostiles within the convoy's exposure range at the last step. */
  convoyThreats: number;
  holdIndex: number;
  heldSeconds: number;
  pressureSeconds: number;
  casualtiesHere: number;
  delivered: number;
  casualties: number;
  onPoint: boolean;
  underFire: boolean;
  failure: HuntEscortFailureV1 | null;
}

/** What one escort step reads from the world. */
export interface HuntEscortInputV1 {
  /** Hunter body centre x. */
  hunterX: number;
  /** Centre x of every alive, active hostile (boss included). */
  threatXs: readonly number[];
  deltaSeconds: number;
}

/** Hostiles counted against the convoy at once; more do not add damage. */
export const HUNT_ESCORT_MAX_COUNTED_THREATS_V1 = 3;
/** A hold point is under fire while a hostile is within `radius × this`. */
export const HUNT_ESCORT_HOLD_THREAT_FACTOR_V1 = 1.6;
const TIME_EPSILON = 1e-6;

/**
 * Initial escort state: the convoy waits at its first checkpoint, or the first hold point is open.
 *
 * @example
 * createHuntEscortStateV1({ holds }).phase // "holds"
 */
export function createHuntEscortStateV1(escort: HuntCustomEscortV1): HuntEscortStateV1 {
  return {
    phase: escort.convoy ? "convoy" : escort.holds ? "holds" : "complete",
    frontierX: 0, convoyX: escort.convoy?.checkpoints[0] ?? 0, convoyStage: 0,
    integrity: escort.convoy?.integrity ?? 0, convoyMotion: "waiting", convoyThreats: 0,
    holdIndex: 0, heldSeconds: 0, pressureSeconds: 0, casualtiesHere: 0, delivered: 0, casualties: 0,
    onPoint: false, underFire: false, failure: null,
  };
}

/**
 * Advance the escort by `deltaSeconds`.
 *
 * Convoy: the hunter clears a checkpoint by passing it; the convoy moves toward the furthest
 * cleared checkpoint, halts while any hostile is within `exposureRange` of it and then loses
 * `damagePerSecond` × (hostiles, at most 3) integrity per second. Integrity 0 → `failed`
 * (`convoy-lost`). Reaching the last checkpoint opens the hold points, or completes.
 * Holds: calm seconds within `radius` of the current point accumulate to `holdSeconds`
 * (leaving or a hostile near the point pauses, never resets). A hostile near the point while the
 * hunter holds it costs one evacuee every `casualtyEverySeconds` (at most `perPoint` there);
 * more than `maxCasualties` in total → `failed` (`overrun`).
 *
 * @example
 * const { state, events } = stepHuntEscortV1(escort, level.escort!, { hunterX: 900, threatXs: [], deltaSeconds: 0.5 });
 */
export function stepHuntEscortV1(
  state: HuntEscortStateV1, escort: HuntCustomEscortV1, input: HuntEscortInputV1,
): { state: HuntEscortStateV1; events: HuntEscortEventV1[] } {
  const { hunterX, threatXs, deltaSeconds } = input;
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || !Number.isFinite(hunterX) ||
    state.phase === "complete" || state.phase === "failed") return { state, events: [] };
  const events: HuntEscortEventV1[] = [];
  const next: HuntEscortStateV1 = { ...state, frontierX: Math.max(state.frontierX, hunterX) };
  const convoy = escort.convoy;
  if (next.phase === "convoy" && convoy) {
    const xs = convoy.checkpoints;
    next.convoyThreats = threatXs.filter((x) => Number.isFinite(x) && Math.abs(x - next.convoyX) <= convoy.exposureRange).length;
    if (next.convoyThreats > 0) {
      next.integrity = Math.max(0, next.integrity -
        convoy.damagePerSecond * Math.min(HUNT_ESCORT_MAX_COUNTED_THREATS_V1, next.convoyThreats) * deltaSeconds);
      if (convoy.damagePerSecond > 0) events.push("convoy-hit");
      if (next.integrity <= 0) {
        events.push("failed");
        return { state: { ...next, phase: "failed", failure: "convoy-lost", convoyMotion: "halted" }, events };
      }
    }
    let cleared = next.convoyStage;
    while (cleared + 1 < xs.length && next.frontierX >= xs[cleared + 1]) cleared += 1;
    if (cleared === next.convoyStage) next.convoyMotion = "waiting";
    else if (next.convoyThreats > 0) next.convoyMotion = "halted";
    else {
      next.convoyMotion = "rolling";
      next.convoyX = Math.min(xs[cleared], next.convoyX + convoy.speed * deltaSeconds);
      while (next.convoyStage < cleared && next.convoyX >= xs[next.convoyStage + 1] - TIME_EPSILON) {
        next.convoyStage += 1;
        events.push("checkpoint");
      }
      if (next.convoyStage === xs.length - 1) {
        next.convoyMotion = "arrived";
        next.phase = escort.holds ? "holds" : "complete";
        events.push("convoy-arrived");
        if (next.phase === "complete") events.push("complete");
      } else if (next.convoyStage === cleared) next.convoyMotion = "waiting";
    }
    return { state: next, events };
  }
  const holds = escort.holds;
  if (next.phase === "holds" && holds) {
    const pointX = holds.points[next.holdIndex];
    next.onPoint = Math.abs(hunterX - pointX) <= holds.radius;
    const threatened = threatXs.some((x) => Number.isFinite(x) &&
      Math.abs(x - pointX) <= holds.radius * HUNT_ESCORT_HOLD_THREAT_FACTOR_V1);
    if (!next.onPoint) return { state: { ...next, pressureSeconds: 0, underFire: false }, events };
    next.underFire = threatened;
    if (threatened) {
      if (holds.casualtyEverySeconds > 0) {
        next.pressureSeconds += deltaSeconds;
        while (next.pressureSeconds >= holds.casualtyEverySeconds - TIME_EPSILON && next.casualtiesHere < holds.perPoint) {
          next.pressureSeconds -= holds.casualtyEverySeconds;
          next.casualtiesHere += 1;
          next.casualties += 1;
          events.push("casualty");
          if (next.casualties > holds.maxCasualties) {
            events.push("failed");
            return { state: { ...next, phase: "failed", failure: "overrun" }, events };
          }
        }
      }
      return { state: next, events };
    }
    next.pressureSeconds = 0;
    next.heldSeconds += deltaSeconds;
    if (next.heldSeconds >= holds.holdSeconds - TIME_EPSILON) {
      next.delivered += holds.perPoint - next.casualtiesHere;
      next.holdIndex += 1;
      next.heldSeconds = 0; next.casualtiesHere = 0; next.onPoint = false; next.underFire = false;
      events.push("point-held");
      if (next.holdIndex >= holds.points.length) { next.phase = "complete"; events.push("complete"); }
    }
    return { state: next, events };
  }
  return { state: { ...next, phase: "complete" }, events: ["complete"] };
}

/**
 * Progress 0..1 of the current hold point (for the in-world ring), or null outside the holds phase.
 *
 * @example
 * huntEscortHoldProgressV1(state, level.escort!) // 0.4
 */
export function huntEscortHoldProgressV1(state: HuntEscortStateV1, escort: HuntCustomEscortV1): number | null {
  if (state.phase !== "holds" || !escort.holds) return null;
  return Math.max(0, Math.min(1, state.heldSeconds / escort.holds.holdSeconds));
}

// --- boss motion --------------------------------------------------------------

export type HuntBossMotionPhaseV1 =
  | "air" | "swoop" | "grounded" | "climb"
  | "submerged" | "surfacing" | "surfaced" | "diving";
export type HuntBossMotionEventV1 = "swoop" | "landed" | "airborne" | "surfacing" | "surfaced" | "dived";

export interface HuntBossMotionStateV1 {
  phase: HuntBossMotionPhaseV1;
  /** Seconds spent in the phase. */
  seconds: number;
  /** Flying: hunter x locked when the swoop starts. */
  targetX: number | null;
  /** The phase's single strike (swoop impact, surfacing lunge) already resolved. */
  struck: boolean;
}

/** Durations (s), heights (px) and damage scales of the two motions. Tuning knobs. */
export const HUNT_BOSS_MOTION_TUNING_V1 = {
  flying: { airSeconds: 4.2, swoopSeconds: 1.1, groundedSeconds: 2.8, climbSeconds: 0.9, altitude: 200,
    vulnerability: { air: 0.35, swoop: 1, grounded: 1.5, climb: 0.8 }, swoopSpeed: 560, strikeBelowLift: 48 },
  swimming: { submergedSeconds: 3.4, surfacingSeconds: 0.8, surfacedSeconds: 3.2, divingSeconds: 0.6,
    /** Fraction of the body height under the waterline while submerged. */
    submergedDepth: 0.86,
    vulnerability: { submerged: 0, surfacing: 0.5, surfaced: 1.4, diving: 0.5 }, lungeRange: 170 },
} as const;

/** What the runtime applies to the boss body after one motion step. */
export interface HuntBossMotionFrameV1 {
  state: HuntBossMotionStateV1;
  /** Height of the body's feet above the floor; negative = under the waterline. */
  lift: number;
  /** Multiplies the host's boss vulnerability. 0 = untouchable. */
  vulnerability: number;
  /** Flying swoop: centre x the body flies toward this step, else null (host movement stands). */
  steerToX: number | null;
  /** Freeze horizontal movement (grounded stun window, surfaced lunge). */
  hold: boolean;
  /** The phase's strike happens on this step: the runtime checks contact / range and hurts the hunter. */
  strike: boolean;
  events: HuntBossMotionEventV1[];
}

/** Initial motion state: airborne for a flyer, submerged for a swimmer. */
export function createHuntBossMotionStateV1(motion: HuntCustomBossMotionV1): HuntBossMotionStateV1 {
  return { phase: motion.mode === "flying" ? "air" : "submerged", seconds: 0, targetX: null, struck: false };
}

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/**
 * Advance the boss body motion. `stunned` (a landed net, a restraint) keeps a flyer on the
 * ground and a swimmer surfaced until it ends. Transition table:
 * flying air → swoop → grounded → climb → air; swimming submerged → surfacing → surfaced → diving → submerged.
 *
 * @example
 * const frame = stepHuntBossMotionV1(motion, level.bossMotion!, { deltaSeconds: 1 / 60, hunterX: 4400, bodyHeight: 120, stunned: false });
 * boss.y = floorY - boss.height - frame.lift;
 */
export function stepHuntBossMotionV1(
  previous: HuntBossMotionStateV1, motion: HuntCustomBossMotionV1,
  input: { deltaSeconds: number; hunterX: number; bodyHeight: number; stunned: boolean },
): HuntBossMotionFrameV1 {
  const delta = Number.isFinite(input.deltaSeconds) ? Math.max(0, input.deltaSeconds) : 0;
  const events: HuntBossMotionEventV1[] = [];
  let state: HuntBossMotionStateV1 = { ...previous, seconds: previous.seconds + delta };
  const enter = (phase: HuntBossMotionPhaseV1, event: HuntBossMotionEventV1) => {
    state = { phase, seconds: 0, targetX: phase === "swoop" ? input.hunterX : null, struck: false };
    events.push(event);
  };
  let strike = false;
  if (motion.mode === "flying") {
    const t = HUNT_BOSS_MOTION_TUNING_V1.flying;
    const altitude = motion.altitude ?? t.altitude;
    if (state.phase === "air" && state.seconds >= t.airSeconds) enter("swoop", "swoop");
    else if (state.phase === "swoop" && state.seconds >= t.swoopSeconds) enter("grounded", "landed");
    else if (state.phase === "grounded" && state.seconds >= t.groundedSeconds && !input.stunned) enter("climb", "airborne");
    else if (state.phase === "climb" && state.seconds >= t.climbSeconds) enter("air", "airborne");
    if (!["air", "swoop", "grounded", "climb"].includes(state.phase)) state = { ...state, phase: "air" };
    const progress = state.phase === "swoop" ? clamp01(state.seconds / t.swoopSeconds)
      : state.phase === "climb" ? clamp01(state.seconds / t.climbSeconds) : 0;
    const lift = state.phase === "air" ? altitude + Math.sin(previous.seconds * 2.2) * 14
      : state.phase === "swoop" ? altitude * (1 - ease(progress))
        : state.phase === "climb" ? altitude * ease(progress) : 0;
    if (state.phase === "swoop" && !state.struck && lift <= t.strikeBelowLift) { strike = true; state = { ...state, struck: true }; }
    const phase = state.phase as keyof typeof t.vulnerability;
    return { state, lift, vulnerability: t.vulnerability[phase], steerToX: state.phase === "swoop" ? state.targetX : null,
      hold: state.phase === "grounded", strike, events };
  }
  const t = HUNT_BOSS_MOTION_TUNING_V1.swimming;
  if (state.phase === "submerged" && state.seconds >= t.submergedSeconds) enter("surfacing", "surfacing");
  else if (state.phase === "surfacing" && state.seconds >= t.surfacingSeconds) enter("surfaced", "surfaced");
  else if (state.phase === "surfaced" && state.seconds >= t.surfacedSeconds && !input.stunned) enter("diving", "dived");
  else if (state.phase === "diving" && state.seconds >= t.divingSeconds) enter("submerged", "dived");
  if (!["submerged", "surfacing", "surfaced", "diving"].includes(state.phase)) state = { ...state, phase: "submerged" };
  const depth = -Math.max(1, input.bodyHeight) * t.submergedDepth;
  const lift = state.phase === "submerged" ? depth
    : state.phase === "surfacing" ? depth * (1 - ease(clamp01(state.seconds / t.surfacingSeconds)))
      : state.phase === "diving" ? depth * ease(clamp01(state.seconds / t.divingSeconds)) : 0;
  if (state.phase === "surfaced" && !state.struck) { strike = true; state = { ...state, struck: true }; }
  const phase = state.phase as keyof typeof t.vulnerability;
  return { state, lift, vulnerability: t.vulnerability[phase], steerToX: null, hold: state.phase === "surfaced", strike, events };
}
