import type { HuntCustomBossMotionV1, HuntCustomEscortV1, HuntTerrainCycleV1, HuntTerrainPrimitiveV1 } from "./huntCustomLevelV1";
import { shipElevatorSupportV8 } from "./shipElevatorCabinV8";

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

// --- terrain primitives (V1.2) ------------------------------------------------

/**
 * Terrain state of a hosted level; plain data, never mutated. Doors and gates latch open:
 * once triggered they never close again, so a level cannot lock the hunter out.
 */
export interface HuntTerrainStateV1 {
  /** Door/gate id → `elapsed` when it started opening. */
  openedAt: Readonly<Record<string, number>>;
  /** Plates already pressed (each announces once). */
  pressedPlateIds: readonly string[];
  /** How deep the hunter's feet are in sinking sand, px. */
  sink: number;
  sinkZoneId: string | null;
}

export type HuntTerrainEventV1 = "plate-pressed" | "door-opened" | "gate-opened" | "pressure-sealed" | "sink-max" | "gust";

/** The hunter body as the step sees it (world px; `grounded` from the host's collision sweep). */
export interface HuntTerrainBodyV1 { x: number; y: number; width: number; height: number; grounded: boolean; velocityX: number; velocityY?: number }

/** A closed barrier: the hunter may not overlap `[x, x + width]` below `topY`. */
export interface HuntTerrainBarrierV1 { id: string; x: number; width: number; topY: number }

/** What the host applies to the hunter this step. Multipliers are 1 and the rest null/0 when nothing applies. */
export interface HuntTerrainFrameV1 {
  state: HuntTerrainStateV1;
  /** Scale of this step's own horizontal displacement (≤ 1). */
  movementMultiplier: number;
  /** Scale of a jump that starts this step. */
  jumpMultiplier: number;
  /** Wind, px/s, added to the horizontal displacement. */
  pushX: number;
  /** Updraft: the hunter rises at least this fast (px/s); null outside a live column. */
  liftSpeed: number | null;
  /** Water: the hunter falls at most this fast (px/s); null outside deep water. */
  fallCap: number | null;
  /** Lowest ceiling y over the hunter; null when none. */
  ceilingY: number | null;
  damagePerSecond: number;
  barriers: HuntTerrainBarrierV1[];
  /** px the swaying canopy under the hunter moved this step. */
  carryX: number;
  /** Actual cabin platform's vertical displacement this step, if standing on it. */
  carryY: number;
  /** Keeps the hunter standing on the moving cabin even during the stationary stop. */
  cabinSupported: boolean;
  /** Drawn depth of the hunter's feet in sand or mud, px. */
  footDepth: number;
  events: HuntTerrainEventV1[];
}

/** Tuning of the primitive rules, gathered so balance changes stay in one place. */
export const HUNT_TERRAIN_TUNING_V1 = {
  /** Feet within this many px of the floor line count as "on the floor". */
  floorContact: 4,
  sandMaxSlow: 0.65, sandMaxJumpLoss: 0.5, sandReleasePerSecondFactor: 3,
  mudSlowPerDepth: 0.55, mudJumpLossPerDepth: 0.35, mudFootDepthPerDepth: 28,
  windGroundFactor: 0.45,
  tideMaxSlow: 0.5, tideDrownAt: 0.8,
  tidePoolMultiplier: 0.72,
  swimMultiplier: 0.75, swimFallCap: 140,
  duneMaxSlow: 0.35,
  gateTriggerReach: 180,
  doorOpenSeconds: 0.6,
} as const;

/**
 * A fresh terrain state.
 *
 * @example
 * let terrain = createHuntTerrainStateV1();
 */
export function createHuntTerrainStateV1(): HuntTerrainStateV1 {
  return { openedAt: {}, pressedPlateIds: [], sink: 0, sinkZoneId: null };
}

/**
 * True while a cycle's active window is on (always true without a cycle).
 *
 * @example
 * huntTerrainCycleActiveV1({ periodSeconds: 6, activeSeconds: 2 }, 1) // true
 */
export function huntTerrainCycleActiveV1(cycle: HuntTerrainCycleV1 | undefined, elapsed: number): boolean {
  if (!cycle) return true;
  const t = ((elapsed + (cycle.phase ?? 0)) % cycle.periodSeconds + cycle.periodSeconds) % cycle.periodSeconds;
  return t < cycle.activeSeconds;
}

/**
 * Water height of a rising tide above the floor at `elapsed` (low at 0, high at half a period).
 *
 * @example
 * huntTerrainTideLevelV1(tide, tide.periodSeconds / 2) === tide.highDepth // true
 */
export function huntTerrainTideLevelV1(tide: { lowDepth: number; highDepth: number; periodSeconds: number }, elapsed: number): number {
  const wave = 0.5 - 0.5 * Math.cos((2 * Math.PI * elapsed) / tide.periodSeconds);
  return Math.round((tide.lowDepth + (tide.highDepth - tide.lowDepth) * wave) * 1000) / 1000;
}

/**
 * Horizontal sway offset of a canopy walk at `elapsed`, px.
 *
 * @example
 * const dx = huntTerrainCanopyOffsetV1(canopy, state.elapsed);
 */
export function huntTerrainCanopyOffsetV1(canopy: { amplitude: number; periodSeconds: number }, elapsed: number): number {
  return canopy.amplitude * Math.sin((2 * Math.PI * elapsed) / canopy.periodSeconds);
}

/**
 * How far a door or gate has opened, 0 (closed) to 1 (open), at `elapsed`.
 *
 * @example
 * const lifted = huntTerrainOpenProgressV1(terrain, gate, state.elapsed) * gate.height;
 */
export function huntTerrainOpenProgressV1(state: HuntTerrainStateV1, primitive: HuntTerrainPrimitiveV1, elapsed: number): number {
  const at = state.openedAt[primitive.id];
  if (at === undefined) return 0;
  const seconds = primitive.kind === "enclosure-gate" ? primitive.liftSeconds : HUNT_TERRAIN_TUNING_V1.doorOpenSeconds;
  return clamp01((elapsed - at) / seconds);
}

/**
 * One fixed step of every terrain primitive against the hunter. Pure: the host applies the frame
 * (scales the step's displacement, adds wind and canopy carry, lifts, caps falls and the head,
 * pushes the hunter out of closed barriers, accumulates damage).
 *
 * @example
 * const frame = stepHuntTerrainV1(terrain, level.terrain.primitives, { body, floorY, elapsed, deltaSeconds: 1 / 60 });
 * terrain = frame.state;
 */
export function stepHuntTerrainV1(
  previous: HuntTerrainStateV1,
  primitives: readonly HuntTerrainPrimitiveV1[],
  input: { body: HuntTerrainBodyV1; floorY: number; elapsed: number; deltaSeconds: number;
    /** Optional hosted-city power state: only these automatic door motors are unavailable. */
    unpoweredDoorIds?: readonly string[] },
): HuntTerrainFrameV1 {
  const t = HUNT_TERRAIN_TUNING_V1;
  const { body, floorY, elapsed, deltaSeconds } = input;
  const cx = body.x + body.width / 2;
  const feetY = body.y + body.height;
  const onFloor = body.grounded && Math.abs(feetY - floorY) <= t.floorContact;
  const inside = (p: { x: number; width: number }) => cx >= p.x && cx <= p.x + p.width;
  const overlapping = (p: { x: number; width: number }) => body.x < p.x + p.width && body.x + body.width > p.x;
  const events: HuntTerrainEventV1[] = [];
  let openedAt = previous.openedAt;
  let pressed = previous.pressedPlateIds;
  let movement = 1; let jump = 1; let pushX = 0; let damage = 0; let carryX = 0; let carryY = 0; let cabinSupported = false; let footDepth = 0;
  let liftSpeed: number | null = null; let fallCap: number | null = null; let ceilingY: number | null = null;
  let sink = previous.sink; let sinkZoneId: string | null = null;
  const open = (id: string, event: HuntTerrainEventV1) => {
    if (openedAt[id] !== undefined) return;
    openedAt = { ...openedAt, [id]: elapsed };
    events.push(event);
  };
  for (const p of primitives) {
    if (p.kind !== "pressure-plate" || !onFloor || !overlapping(p)) continue;
    if (!pressed.includes(p.id)) { pressed = [...pressed, p.id]; events.push("plate-pressed"); }
    for (const door of primitives) {
      if ((door.kind === "sealed-door" || door.kind === "enclosure-gate") && door.plateId === p.id &&
        !input.unpoweredDoorIds?.includes(door.id)) {
        open(door.id, door.kind === "sealed-door" ? "door-opened" : "gate-opened");
      }
      if (door.kind === "vacuum-leak" && door.sealPlateId === p.id) {
        open(door.id, "pressure-sealed");
      }
    }
  }
  for (const p of primitives) {
    switch (p.kind) {
      case "lava-flow":
        if (onFloor && inside(p) && huntTerrainCycleActiveV1(p.cycle, elapsed)) damage += p.damagePerSecond;
        break;
      case "sinking-sand":
        if (onFloor && inside(p)) {
          sinkZoneId = p.id;
          const before = previous.sinkZoneId === p.id ? previous.sink : 0;
          sink = Math.min(p.maxSink, before + p.sinkPerSecond * deltaSeconds);
          if (sink >= p.maxSink && before < p.maxSink) events.push("sink-max");
          const depth = sink / p.maxSink;
          movement *= 1 - t.sandMaxSlow * depth;
          jump *= 1 - t.sandMaxJumpLoss * depth;
          if (sink >= p.maxSink) damage += p.damagePerSecond ?? 0;
          footDepth = Math.max(footDepth, sink);
        } else if (inside(p) && previous.sinkZoneId === p.id) {
          sinkZoneId = p.id;
          sink = Math.max(0, previous.sink - p.sinkPerSecond * t.sandReleasePerSecondFactor * deltaSeconds);
        }
        break;
      case "mud-depth-floor":
        if (onFloor && inside(p)) {
          movement *= 1 - t.mudSlowPerDepth * p.depth;
          jump *= 1 - t.mudJumpLossPerDepth * p.depth;
          footDepth = Math.max(footDepth, p.depth * t.mudFootDepthPerDepth);
        }
        break;
      case "wind-gust-zone":
        if (inside(p) && huntTerrainCycleActiveV1(p.cycle, elapsed)) {
          pushX += p.force * (body.grounded ? t.windGroundFactor : 1);
          if (!huntTerrainCycleActiveV1(p.cycle, elapsed - deltaSeconds) || elapsed < deltaSeconds) events.push("gust");
        }
        break;
      case "vacuum-leak": {
        // The breach is dangerous only while open, within its vertical volume,
        // and inside the timed pressure cycle. The repair plate seals it
        // permanently (same authoritative terrain state as real doors).
        if (openedAt[p.id] === undefined &&
            overlapping(p) && feetY > floorY - p.height &&
            huntTerrainCycleActiveV1(p.cycle, elapsed)) {
          pushX += p.force * (body.grounded ? t.windGroundFactor : 1);
          movement *= 0.86;
          damage += p.damagePerSecond;
        }
        break;
      }
      case "ship-cabin-lift": {
        const support=shipElevatorSupportV8(p,floorY,elapsed,deltaSeconds,
          feetY,body.x,body.width,p.x,p.width,body.velocityY??0);
        if(support.supported){
          cabinSupported=true;
          carryY=support.carryY;
        }
        break;
      }
      case "ship-gravlift":
        if (overlapping(p) && feetY > floorY - p.height &&
            huntTerrainCycleActiveV1(p.cycle, elapsed)) {
          liftSpeed = Math.max(liftSpeed ?? 0, p.lift);
        }
        break;
      case "rising-tide": {
        if (!inside(p)) break;
        const level = huntTerrainTideLevelV1(p, elapsed);
        const submerged = clamp01((feetY - (floorY - level)) / body.height);
        if (submerged > 0) movement *= 1 - t.tideMaxSlow * clamp01(level / body.height);
        if (level >= body.height * t.tideDrownAt && submerged > 0) damage += p.damagePerSecond ?? 0;
        break;
      }
      case "tide-pool":
        if (onFloor && inside(p)) movement *= t.tidePoolMultiplier;
        break;
      case "swim-channel":
        if (inside(p) && feetY > floorY - p.depth) {
          movement *= t.swimMultiplier;
          fallCap = fallCap === null ? t.swimFallCap : Math.min(fallCap, t.swimFallCap);
        }
        break;
      case "steam-updraft":
        if (inside(p) && feetY > floorY - p.height && huntTerrainCycleActiveV1(p.cycle, elapsed)) liftSpeed = Math.max(liftSpeed ?? 0, p.lift);
        break;
      case "low-ceiling":
        if (overlapping(p)) ceilingY = Math.max(ceilingY ?? -Infinity, floorY - p.clearance);
        break;
      case "enclosure-gate":
        if (p.plateId === undefined && Math.abs(cx - (p.x + p.width / 2)) <= t.gateTriggerReach) open(p.id, "gate-opened");
        break;
      case "canopy-sway":
        if (body.grounded && Math.abs(feetY - p.y) <= t.floorContact) {
          const offset = huntTerrainCanopyOffsetV1(p, elapsed);
          if (cx >= p.x + offset && cx <= p.x + p.width + offset) carryX += offset - huntTerrainCanopyOffsetV1(p, elapsed - deltaSeconds);
        }
        break;
      case "dune-slope":
        if (onFloor && inside(p) && body.velocityX !== 0 && Math.sign(body.velocityX) === Math.sign(p.rise)) {
          movement *= 1 - t.duneMaxSlow * Math.min(1, Math.abs(p.rise) / 160);
        }
        break;
      default:
        break;
    }
  }
  const barriers = closedBarriers(openedAt, primitives, floorY, elapsed);
  if (sinkZoneId === null) sink = 0;
  const state = openedAt === previous.openedAt && pressed === previous.pressedPlateIds && sink === previous.sink &&
    sinkZoneId === previous.sinkZoneId ? previous : { openedAt, pressedPlateIds: pressed, sink, sinkZoneId };
  return { state, movementMultiplier: movement, jumpMultiplier: jump, pushX, liftSpeed, fallCap, ceilingY,
    damagePerSecond: damage, barriers, carryX, carryY, cabinSupported, footDepth, events };
}

/** Closed doors and gates (a sealed door stops blocking once opened, a gate once fully lifted) and glass. */
function closedBarriers(openedAt: Readonly<Record<string, number>>, primitives: readonly HuntTerrainPrimitiveV1[],
  floorY: number, elapsed: number): HuntTerrainBarrierV1[] {
  const barriers: HuntTerrainBarrierV1[] = [];
  for (const p of primitives) {
    if (p.kind === "observation-glass") barriers.push({ id: p.id, x: p.x, width: p.width, topY: floorY - p.height });
    else if ((p.kind === "sealed-door" || p.kind === "enclosure-gate") && huntTerrainOpenProgressV1({ openedAt } as HuntTerrainStateV1, p, elapsed) < 1 &&
      !(p.kind === "sealed-door" && openedAt[p.id] !== undefined)) {
      barriers.push({ id: p.id, x: p.x, width: p.width, topY: floorY - p.height });
    }
  }
  return barriers;
}

// --- barriers against hostiles ----------------------------------------------------------------

/**
 * A barrier that holds hostiles. Doors, gates and glass block a body whose feet are below `topY`;
 * a low ceiling (`ceilingY` set) blocks a body that crosses its underside, i.e. one standing
 * under it that is taller than the clearance.
 */
export interface HuntTerrainEnemyBarrierV1 extends HuntTerrainBarrierV1 {
  /** Underside of a low ceiling (floorY − clearance); absent for doors, gates and glass. */
  ceilingY?: number;
}

/** Vertical slack, px, so a body resting exactly on a barrier top or under a ceiling is not held. */
const BARRIER_SLACK = 2;

/**
 * Barriers that hold hostiles this step: the hunter's closed doors, gates and glass (same open
 * rules, from the shared terrain state) plus every low ceiling.
 *
 * @example
 * const held = huntTerrainEnemyBarriersV1(terrain, level.terrain.primitives, world.floorY, state.elapsed);
 */
export function huntTerrainEnemyBarriersV1(
  state: HuntTerrainStateV1, primitives: readonly HuntTerrainPrimitiveV1[], floorY: number, elapsed: number,
): HuntTerrainEnemyBarrierV1[] {
  const barriers: HuntTerrainEnemyBarrierV1[] = closedBarriers(state.openedAt, primitives, floorY, elapsed);
  for (const p of primitives) {
    if (p.kind === "low-ceiling") barriers.push({ id: p.id, x: p.x, width: p.width, topY: floorY - p.clearance, ceilingY: floorY - p.clearance });
  }
  return barriers;
}

/**
 * Hold one body at the barriers: a body that now overlaps a barrier it is caught by is put back
 * against the side its centre was on at `xBefore`. Returns the resolved left x and the id of the
 * barrier that held it (null when free). Pure.
 *
 * @example
 * const { x, heldBy } = huntTerrainHoldBodyV1(enemy, xBefore, barriers);
 */
export function huntTerrainHoldBodyV1(
  body: { x: number; y: number; width: number; height: number }, xBefore: number,
  barriers: readonly HuntTerrainEnemyBarrierV1[],
): { x: number; heldBy: string | null } {
  let x = body.x;
  let heldBy: string | null = null;
  const bottom = body.y + body.height;
  for (const b of barriers) {
    const caught = b.ceilingY === undefined
      ? bottom > b.topY + BARRIER_SLACK
      : bottom > b.ceilingY + BARRIER_SLACK && body.y < b.ceilingY - BARRIER_SLACK;
    if (!caught || !(x < b.x + b.width && x + body.width > b.x)) continue;
    x = xBefore + body.width / 2 <= b.x + b.width / 2 ? b.x - body.width : b.x + b.width;
    heldBy = b.id;
  }
  return { x, heldBy };
}
