/**
 * The Isles V2 · the fight of the cable car, in a cabin that moves (decision of 13 December 2026). Bible:
 * docs/campagne/ISLES_FICHES_MISSIONS_20261122.md, I-AN-23 « Le téléphérique » (« combat dans une cabine en marche », « la
 * cabine s'arrête au-dessus du vide ») and I-MP-03 (« Vance attend le joueur dans une cabine du téléphérique en marche »).
 * Data: app/game/data/islesStoryV2.json, `cableCar`.
 *
 * The rule of position: whoever is aboard is placed in the frame of the cabin (`u` along the cable, `v` across, on the floor
 * or on the roof), never in the world. The cabin moves, its occupants are carried: their place in the world is recomputed
 * from the pose of the cabin at every step, so nobody slides off a moving floor. Inside, the walls hold; on the roof nothing
 * does — a hunter grips the edge, anybody else falls. Pure and deterministic: the cabin follows its own clock.
 */

export interface IslesStoryCableCarRulesV2 {
  line: string;
  from: {zone: string; height: number}; to: {zone: string; height: number};
  /** How far the cable hangs under the straight line at mid-span. */
  sagMeters: number;
  speed: number; dwellSeconds: number;
  cabin: {length: number; width: number; height: number; wallMargin: number};
  /** Metres from the cabin at which one may board it at a station, and from the edge of the roof at which a hunter holds on. */
  boardMeters: number; gripMeters: number;
  fight: {stopAtFraction: number; stopSeconds: number; swayMeters: number; swaySeconds: number};
  fall: {safeMeters: number; damagePerMeter: number; lethalMeters: number};
}

/** The two ends of the line in the world: metres, and the height of the ground there. */
export interface IslesStoryCableLineV2 { from: {x: number; y: number; z: number}; to: {x: number; y: number; z: number} }

/** The cabin: how far along the line (0 to 1), which way it goes, the seconds left at a station or stopped over the void,
 * whether it already stopped during this crossing, and its own clock (for the sway). */
export interface IslesStoryCableCarStateV2 { t: number; direction: 1 | -1; dwell: number; stop: number; stopUsed: boolean; seconds: number }

export type IslesStoryCableCarEventV2 = {type: "departed"} | {type: "stoppedOverVoid"; seconds: number} | {type: "resumed"} | {type: "docked"; station: "from" | "to"};

/** Where the cabin is: its floor centre, and the heading of the cable (radians, 0 toward +x). */
export interface IslesStoryCabinPoseV2 { x: number; y: number; z: number; heading: number; docked: boolean; stopped: boolean }

/** A place aboard: metres along the cable from the cabin centre, metres across, on the floor or on the roof. */
export interface IslesStoryCabinLocalV2 { u: number; v: number; level: "floor" | "roof" }

/** A cabin waiting at the lower station. */
export function createIslesStoryCableCarV2(rules: IslesStoryCableCarRulesV2): IslesStoryCableCarStateV2 {
  return {t: 0, direction: 1, dwell: rules.dwellSeconds, stop: 0, stopUsed: false, seconds: 0};
}

/** The line of the data in the world: the two zone centres, each raised by the height of its station. Null when a zone is unknown. */
export function islesStoryCableLineV2(rules: IslesStoryCableCarRulesV2, zoneAt: (zoneId: string) => {x: number; z: number} | null,
  groundAt: (x: number, z: number) => number = () => 0): IslesStoryCableLineV2 | null {
  const a = zoneAt(rules.from.zone), b = zoneAt(rules.to.zone);
  if (!a || !b) return null;
  return {from: {x: a.x, z: a.z, y: groundAt(a.x, a.z) + rules.from.height}, to: {x: b.x, z: b.z, y: groundAt(b.x, b.z) + rules.to.height}};
}

/** One straight span of the drawn cable: its middle, its heading on the ground (atan2 of x over z), its rise and its length. */
export interface IslesStoryCableSpanV2 { id: string; x: number; y: number; z: number; facing: number; pitch: number; length: number }

/**
 * The cable as straight spans of about `spanMeters`, under the same sag as the cabin, `aboveCabin` metres over its floor
 * (the cabin hangs from it). Only the spans within `radius` of `near` on the ground: the line is kilometres long.
 */
export function islesStoryCableSpansV2(rules: IslesStoryCableCarRulesV2, line: IslesStoryCableLineV2, near: {x: number; z: number},
  radius: number, spanMeters = 12, aboveCabin = rules.cabin.height + 1.2): IslesStoryCableSpanV2[] {
  const length = islesStoryCableLengthV2(line), count = Math.max(1, Math.ceil(length / spanMeters));
  const at = (t: number) => ({x: line.from.x + (line.to.x - line.from.x) * t, z: line.from.z + (line.to.z - line.from.z) * t,
    y: line.from.y + (line.to.y - line.from.y) * t - rules.sagMeters * 4 * t * (1 - t) + aboveCabin});
  const spans: IslesStoryCableSpanV2[] = [];
  for (let i = 0; i < count; i++) {
    const a = at(i / count), b = at((i + 1) / count), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    if (Math.hypot(x - near.x, z - near.z) > radius) continue;
    const ground = Math.hypot(b.x - a.x, b.z - a.z);
    spans.push({id: rules.line + "#span" + i, x, y: (a.y + b.y) / 2, z, facing: Math.atan2(b.x - a.x, b.z - a.z), pitch: Math.atan2(b.y - a.y, ground), length: Math.hypot(ground, b.y - a.y)});
  }
  return spans;
}

/** Length of the line on the ground, in metres. */
export function islesStoryCableLengthV2(line: IslesStoryCableLineV2): number {
  return Math.hypot(line.to.x - line.from.x, line.to.z - line.from.z);
}

/**
 * One step of the cabin. It waits `dwellSeconds` at each station, then crosses at `speed`. While a fight is on aboard
 * (`fight`), it stops once per crossing at `stopAtFraction` of the way, for `stopSeconds` at most, and starts again as soon
 * as the fight is over.
 */
export function stepIslesStoryCableCarV2(rules: IslesStoryCableCarRulesV2, state: IslesStoryCableCarStateV2, line: IslesStoryCableLineV2,
  input: {fight: boolean}, dt: number): {state: IslesStoryCableCarStateV2; events: IslesStoryCableCarEventV2[]} {
  const s = {...state}, events: IslesStoryCableCarEventV2[] = [], step = Math.max(0, dt), length = Math.max(1e-6, islesStoryCableLengthV2(line));
  s.seconds += step;
  if (s.dwell > 0) {
    s.dwell = Math.max(0, s.dwell - step);
    if (s.dwell === 0) events.push({type: "departed"});
    return {state: s, events};
  }
  if (s.stop > 0) {
    s.stop = input.fight ? Math.max(0, s.stop - step) : 0;
    if (s.stop === 0) events.push({type: "resumed"});
    return {state: s, events};
  }
  const before = s.t, at = s.direction === 1 ? rules.fight.stopAtFraction : 1 - rules.fight.stopAtFraction;
  let next = before + s.direction * rules.speed * step / length;
  if (input.fight && !s.stopUsed && (s.direction === 1 ? before < at && next >= at : before > at && next <= at)) {
    s.t = at; s.stop = rules.fight.stopSeconds; s.stopUsed = true;
    events.push({type: "stoppedOverVoid", seconds: rules.fight.stopSeconds});
    return {state: s, events};
  }
  if (next >= 1 || next <= 0) {
    next = next >= 1 ? 1 : 0;
    s.dwell = rules.dwellSeconds; s.stopUsed = false;
    events.push({type: "docked", station: next === 1 ? "to" : "from"});
    s.direction = next === 1 ? -1 : 1;
  }
  s.t = next;
  return {state: s, events};
}

/** Where the cabin is in the world: on the line, under its sag, swaying across the cable while it is stopped over the void. */
export function islesStoryCabinPoseV2(rules: IslesStoryCableCarRulesV2, state: IslesStoryCableCarStateV2, line: IslesStoryCableLineV2): IslesStoryCabinPoseV2 {
  const t = Math.min(1, Math.max(0, state.t)), heading = Math.atan2(line.to.z - line.from.z, line.to.x - line.from.x);
  const stopped = state.stop > 0;
  const sway = stopped ? rules.fight.swayMeters * Math.sin(2 * Math.PI * state.seconds / Math.max(1e-6, rules.fight.swaySeconds)) : 0;
  return {
    x: line.from.x + (line.to.x - line.from.x) * t - Math.sin(heading) * sway,
    z: line.from.z + (line.to.z - line.from.z) * t + Math.cos(heading) * sway,
    y: line.from.y + (line.to.y - line.from.y) * t - rules.sagMeters * 4 * t * (1 - t),
    heading, docked: state.dwell > 0, stopped,
  };
}

/** A place aboard, in the world: the occupant is carried by the cabin. */
export function islesStoryCabinToWorldV2(rules: IslesStoryCableCarRulesV2, pose: IslesStoryCabinPoseV2, local: IslesStoryCabinLocalV2): {x: number; y: number; z: number} {
  const cos = Math.cos(pose.heading), sin = Math.sin(pose.heading);
  return {x: pose.x + local.u * cos - local.v * sin, z: pose.z + local.u * sin + local.v * cos, y: pose.y + (local.level === "roof" ? rules.cabin.height : 0)};
}

/** A point of the world in the frame of the cabin (the level is the nearer of the floor and the roof). */
export function islesStoryCabinToLocalV2(rules: IslesStoryCableCarRulesV2, pose: IslesStoryCabinPoseV2, point: {x: number; y: number; z: number}): IslesStoryCabinLocalV2 {
  const dx = point.x - pose.x, dz = point.z - pose.z, cos = Math.cos(pose.heading), sin = Math.sin(pose.heading);
  return {u: dx * cos + dz * sin, v: -dx * sin + dz * cos, level: point.y - pose.y >= rules.cabin.height / 2 ? "roof" : "floor"};
}

/**
 * Boarding: at a station (the cabin docked), anybody within `boardMeters` of the cabin walks in and stands on the floor;
 * under way, only a leap onto the roof takes one aboard (`leap`: the hunter lands within the roof). Returns the place
 * aboard, or null.
 */
export function islesStoryCabinBoardV2(rules: IslesStoryCableCarRulesV2, pose: IslesStoryCabinPoseV2, point: {x: number; y: number; z: number},
  how: {leap?: boolean} = {}): IslesStoryCabinLocalV2 | null {
  const local = islesStoryCabinToLocalV2(rules, pose, point), halfL = rules.cabin.length / 2, halfW = rules.cabin.width / 2;
  if (how.leap) return Math.abs(local.u) <= halfL && Math.abs(local.v) <= halfW ? {u: local.u, v: local.v, level: "roof"} : null;
  if (!pose.docked || Math.abs(local.u) > halfL + rules.boardMeters || Math.abs(local.v) > halfW + rules.boardMeters) return null;
  const m = rules.cabin.wallMargin;
  return {u: Math.min(halfL - m, Math.max(-halfL + m, local.u)), v: Math.min(halfW - m, Math.max(-halfW + m, local.v)), level: "floor"};
}

/**
 * A move aboard (a step, or a blow that throws back): `du` and `dv` in metres, in the frame of the cabin. On the floor the
 * walls hold (the place is kept `wallMargin` inside). On the roof there is no wall: past the edge one falls, unless one
 * grips (`grip`: a hunter, within `gripMeters` past the edge, is brought back onto it).
 */
export function islesStoryCabinMoveV2(rules: IslesStoryCableCarRulesV2, local: IslesStoryCabinLocalV2, du: number, dv: number,
  how: {grip?: boolean} = {}): {local: IslesStoryCabinLocalV2; fell: boolean; gripped: boolean} {
  const halfL = rules.cabin.length / 2, halfW = rules.cabin.width / 2, u = local.u + du, v = local.v + dv;
  const clamp = (value: number, half: number) => Math.min(half, Math.max(-half, value));
  if (local.level === "floor") {
    const m = rules.cabin.wallMargin;
    return {local: {u: clamp(u, halfL - m), v: clamp(v, halfW - m), level: "floor"}, fell: false, gripped: false};
  }
  const past = Math.max(Math.abs(u) - halfL, Math.abs(v) - halfW);
  if (past <= 0) return {local: {u, v, level: "roof"}, fell: false, gripped: false};
  if (how.grip && past <= rules.gripMeters) return {local: {u: clamp(u, halfL), v: clamp(v, halfW), level: "roof"}, fell: false, gripped: true};
  return {local: {u, v, level: "roof"}, fell: true, gripped: false};
}

/** Whether a place aboard is inside the cabin (between its walls): there, the camouflage hides nobody from a foe two metres away. */
export function islesStoryCabinInsideV2(local: IslesStoryCabinLocalV2): boolean {
  return local.level === "floor";
}

/** Metres between two places aboard (a floor and a roof are a cabin height apart). */
export function islesStoryCabinDistanceV2(rules: IslesStoryCableCarRulesV2, a: IslesStoryCabinLocalV2, b: IslesStoryCabinLocalV2): number {
  return Math.hypot(a.u - b.u, a.v - b.v, a.level === b.level ? 0 : rules.cabin.height);
}

/** What a fall of `meters` costs: nothing up to `safeMeters`, then `damagePerMeter` a metre; deadly from `lethalMeters`. */
export function islesStoryCabinFallV2(rules: IslesStoryCableCarRulesV2, meters: number): {damage: number; lethal: boolean} {
  const lethal = meters >= rules.fall.lethalMeters;
  return {damage: lethal ? Infinity : Math.max(0, meters - rules.fall.safeMeters) * rules.fall.damagePerMeter, lethal};
}
