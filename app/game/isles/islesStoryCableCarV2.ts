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
 *
 * The line of K1 (ISLES-BIBLE-SUITE, « pylônes et câble qui montent vers le nord », ISLES_MONDE_VIVANT §2.6) is no longer
 * one straight span through Mount Hollow: `islesStoryCableRouteV2` places portal pylons on the natural ground from the
 * lower station of the park (2.6-gare) to the upper station of the plateau (the lower station of the upper line of 2.2,
 * shared with the trial), so that the cabin keeps `clearanceMeters` over the ground and the trees on every span. The legs
 * are columns of the generator (`IslesArchipelagoBibleV1.columns`), the crossbeams decor pieces of islesBibleSuiteSetsV1.
 */
import type {IslesWorldColumnV1, IslesWorldTileV1} from "./islesArchipelagoGenV1";
import {islesSuiteBeamV1, type IslesSuiteSetPieceV1} from "./islesBibleSuiteSetsV1";
import {withIslesLinePathV1, type IslesTransportNetworkV1} from "./islesTransportV1";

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
  /** How the line is laid on the ground between its stations (islesStoryCableRouteV2); absent: one straight span. */
  route?: IslesStoryCableRouteRulesV2;
}

/** Placing the pylons of the line. Positions in metres from the anchor of a zone ([east, south]). */
export interface IslesStoryCableRouteRulesV2 {
  /** Where the cabin docks at each station, and a point of the station roof (`platform`): the cabin floor stands at its height. */
  from: {at: [number, number]; platform: [number, number]}; to: {at: [number, number]; platform: [number, number]};
  /** Pylons the line must pass, in order (a pylon the Bible names). */
  via: {zone: string; at: [number, number]}[];
  /** Least room between the cabin floor and the ground or the tree tops on a span, away from the stations. */
  clearanceMeters: number;
  /** Within this distance of a docking point the cabin is at its platform: no clearance asked. */
  stationMeters: number;
  /** From the cabin roof up to the cable. */
  hangerMeters: number;
  /** Step of the ground profile, longest span, and sag of a span as a share of its length. */
  sampleMeters: number; maxSpanMeters: number; sagRatio: number;
  /** A portal: two legs `legGapMeters` apart across the line (the cabin passes between), `capMeters` of crossbeam over the
   * cable; from `minMeters` to `maxMeters` above the higher leg, the lower leg (across a slope) at most `maxLegMeters`. */
  pylon: {minMeters: number; maxMeters: number; maxLegMeters: number; legGapMeters: number; legHalfMeters: number; capMeters: number; beamMeters: number; color: string};
  /** Kinds of ground a leg may stand on (never a road, a rail, water or a building). */
  grounds: string[];
}

/** The ends of the line in the world (cabin floor heights), and between them, when the line is laid on pylons, the cabin
 * floor under each pylon (`via`) and the sag of each span (`sags`, one more than `via`). */
export interface IslesStoryCableLineV2 {
  from: {x: number; y: number; z: number}; to: {x: number; y: number; z: number};
  via?: {x: number; y: number; z: number}[]; sags?: number[];
}

type P3 = {x: number; y: number; z: number};
interface Leg { a: P3; b: P3; s0: number; length: number; sag: number; heading: number }
const LEGS = new WeakMap<IslesStoryCableLineV2, Leg[]>();
/** The spans of a line, from station to station (one span without `via`, sagging `sagMeters`). Kept per line object. */
function legsOf(rules: IslesStoryCableCarRulesV2, line: IslesStoryCableLineV2): Leg[] {
  let legs = LEGS.get(line);
  if (legs) return legs;
  const points = [line.from, ...line.via ?? [], line.to];
  legs = [];
  let s0 = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = Math.hypot(b.x - a.x, b.z - a.z);
    legs.push({a, b, s0, length, sag: line.sags?.[i - 1] ?? (line.via?.length ? 0 : rules.sagMeters), heading: Math.atan2(b.z - a.z, b.x - a.x)});
    s0 += length;
  }
  LEGS.set(line, legs);
  return legs;
}
/** The span under a distance `s` along the line, and the share `u` of it done. */
function legAt(legs: Leg[], s: number): {leg: Leg; u: number} {
  let i = 0;
  while (i < legs.length - 1 && s > legs[i].s0 + legs[i].length) i++;
  const leg = legs[i];
  return {leg, u: leg.length > 0 ? Math.min(1, Math.max(0, (s - leg.s0) / leg.length)) : 0};
}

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
  radius: number, spanMeters = 12, aboveCabin = rules.cabin.height + (rules.route?.hangerMeters ?? 1.2)): IslesStoryCableSpanV2[] {
  const spans: IslesStoryCableSpanV2[] = [];
  let index = 0;
  for (const leg of legsOf(rules, line)) {
    const count = Math.max(1, Math.ceil(leg.length / spanMeters));
    const at = (t: number) => ({x: leg.a.x + (leg.b.x - leg.a.x) * t, z: leg.a.z + (leg.b.z - leg.a.z) * t,
      y: leg.a.y + (leg.b.y - leg.a.y) * t - leg.sag * 4 * t * (1 - t) + aboveCabin});
    // A whole span far from the hunter is skipped without cutting it.
    const mx = (leg.a.x + leg.b.x) / 2, mz = (leg.a.z + leg.b.z) / 2;
    if (Math.hypot(mx - near.x, mz - near.z) > radius + leg.length / 2) { index += count; continue; }
    for (let i = 0; i < count; i++, index++) {
      const a = at(i / count), b = at((i + 1) / count), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      if (Math.hypot(x - near.x, z - near.z) > radius) continue;
      const ground = Math.hypot(b.x - a.x, b.z - a.z);
      spans.push({id: rules.line + "#span" + index, x, y: (a.y + b.y) / 2, z, facing: Math.atan2(b.x - a.x, b.z - a.z), pitch: Math.atan2(b.y - a.y, ground), length: Math.hypot(ground, b.y - a.y)});
    }
  }
  return spans;
}

/** Length of the line on the ground, in metres. */
export function islesStoryCableLengthV2(line: IslesStoryCableLineV2): number {
  let length = 0, a = line.from;
  for (const b of [...line.via ?? [], line.to]) { length += Math.hypot(b.x - a.x, b.z - a.z); a = b; }
  return length;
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

/** Where the cabin is in the world: on the line, under the sag of its span, swaying across the cable while it is stopped
 * over the void. `t` is the share of the line done on the ground. */
export function islesStoryCabinPoseV2(rules: IslesStoryCableCarRulesV2, state: IslesStoryCableCarStateV2, line: IslesStoryCableLineV2): IslesStoryCabinPoseV2 {
  const legs = legsOf(rules, line), total = legs.reduce((sum, leg) => sum + leg.length, 0);
  const {leg, u} = legAt(legs, Math.min(1, Math.max(0, state.t)) * total), heading = leg.heading;
  const stopped = state.stop > 0;
  const sway = stopped ? rules.fight.swayMeters * Math.sin(2 * Math.PI * state.seconds / Math.max(1e-6, rules.fight.swaySeconds)) : 0;
  return {
    x: leg.a.x + (leg.b.x - leg.a.x) * u - Math.sin(heading) * sway,
    z: leg.a.z + (leg.b.z - leg.a.z) * u + Math.cos(heading) * sway,
    y: leg.a.y + (leg.b.y - leg.a.y) * u - leg.sag * 4 * u * (1 - u),
    heading, docked: state.dwell > 0, stopped,
  };
}

/** The cabin floor along the whole line, every `stepMeters` on the ground at most, under the sag of each span: the same
 * height as `islesStoryCabinPoseV2` (without the sway), the stations and the pylons included once each. */
export function islesStoryCablePathV2(rules: IslesStoryCableCarRulesV2, line: IslesStoryCableLineV2, stepMeters = 4): {x: number; y: number; z: number}[] {
  const points: {x: number; y: number; z: number}[] = [{...line.from}];
  for (const leg of legsOf(rules, line)) {
    const count = Math.max(1, Math.ceil(leg.length / Math.max(0.5, stepMeters)));
    for (let i = 1; i <= count; i++) {
      const u = i / count;
      points.push({x: leg.a.x + (leg.b.x - leg.a.x) * u, y: leg.a.y + (leg.b.y - leg.a.y) * u - leg.sag * 4 * u * (1 - u), z: leg.a.z + (leg.b.z - leg.a.z) * u});
    }
  }
  return points;
}

/** The timetable cabins of the living world (islesTransportV1, line `rules.line`) moved onto the laid line: they keep their
 * service and their timetable, rebuilt on its length, and run under the sag like the cabin of the Bible, at any distance. */
export function islesStoryCableNetworkV2(network: IslesTransportNetworkV1, rules: IslesStoryCableCarRulesV2, line: IslesStoryCableLineV2): IslesTransportNetworkV1 {
  if (!network.lines.some(item => item.id === rules.line)) return network;
  return withIslesLinePathV1(network, rules.line, islesStoryCablePathV2(rules, line));
}

/** One portal pylon of a laid line: its two legs (tile centres, ground under each), the cable and the top of the legs. */
export interface IslesStoryCablePylonV2 { id: string; x: number; z: number; cable: number; top: number; legs: {x: number; z: number; ground: number}[] }

/** A laid line: the cabin line, its pylons, the columns of their legs for the generator and the crossbeams as decor. */
export interface IslesStoryCableRouteV2 { line: IslesStoryCableLineV2; pylons: IslesStoryCablePylonV2[]; columns: IslesWorldColumnV1[]; pieces: IslesSuiteSetPieceV1[] }

/**
 * Lays the line on the ground (`bare`: the tile at a point in metres, before any column). From the lower station, span
 * after span, the next pylon stands as far as it can (up to `maxSpanMeters`, through the `via` pylons) while the cabin,
 * under the sag of the span, keeps `clearanceMeters` over every sample of the ground and of the trees, its legs on open
 * ground and no taller than `maxMeters`; it is no lower than needed. Deterministic; null when a zone is unknown or no
 * pylon can be placed.
 */
export function islesStoryCableRouteV2(rules: IslesStoryCableCarRulesV2, zoneAt: (zoneId: string) => {x: number; z: number} | null,
  bare: (x: number, z: number) => IslesWorldTileV1, tileMeters = 2): IslesStoryCableRouteV2 | null {
  const r = rules.route, a0 = zoneAt(rules.from.zone), b0 = zoneAt(rules.to.zone);
  if (!r || !a0 || !b0) return null;
  const hang = rules.cabin.height + r.hangerMeters, P = r.pylon, grounds = new Set(r.grounds);
  const A = {x: a0.x + r.from.at[0], z: a0.z + r.from.at[1]}, B = {x: b0.x + r.to.at[0], z: b0.z + r.to.at[1]};
  const marks: {x: number; z: number}[] = [A];
  for (const v of r.via) { const c = zoneAt(v.zone); if (!c) return null; marks.push({x: c.x + v.at[0], z: c.z + v.at[1]}); }
  marks.push(B);
  const floorA = bare(a0.x + r.from.platform[0], a0.z + r.from.platform[1]).height, floorB = bare(b0.x + r.to.platform[0], b0.z + r.to.platform[1]).height;
  const snap = (m: number) => (Math.floor(m / tileMeters) + 0.5) * tileMeters;
  const supports: {x: number; z: number; cable: number; pylon?: IslesStoryCablePylonV2}[] = [{...A, cable: floorA + hang}];
  for (let k = 1; k < marks.length; k++) {
    const m0 = marks[k - 1], m1 = marks[k], length = Math.hypot(m1.x - m0.x, m1.z - m0.z), heading = Math.atan2(m1.z - m0.z, m1.x - m0.x);
    // The ground profile of this straight stretch, sampled once: highest of the ground and of the tree tops.
    const n = Math.max(1, Math.ceil(length / r.sampleMeters)), xs: number[] = [], zs: number[] = [], tops: number[] = [], free: boolean[] = [];
    for (let i = 0; i <= n; i++) {
      const x = m0.x + (m1.x - m0.x) * i / n, z = m0.z + (m1.z - m0.z) * i / n;
      xs.push(x); zs.push(z); tops.push(Math.max(0, bare(x, z).height));
      free.push(Math.hypot(x - A.x, z - A.z) > r.stationMeters && Math.hypot(x - B.x, z - B.z) > r.stationMeters);
    }
    // Legs across the line; at a `via` pylon, across the bisector of the two stretches.
    const next = marks[k + 1], out = next ? Math.atan2(next.z - m1.z, next.x - m1.x) : heading;
    const across = Math.atan2(Math.sin(heading) + Math.sin(out), Math.cos(heading) + Math.cos(out));
    /** Least cable altitude at sample j for a span from sample i (cable `from`) to clear the ground; Infinity if none. */
    const need = (i: number, from: number, j: number): number => {
      const span = (j - i) * length / n, sag = r.sagRatio * span;
      let least = -Infinity;
      for (let m = i + 1; m <= j; m++) {
        if (!free[m]) continue;
        const u = (m - i) / (j - i);
        least = Math.max(least, (tops[m] + r.clearanceMeters + hang - from * (1 - u) + sag * 4 * u * (1 - u)) / u);
      }
      return least;
    };
    const pylonAt = (i: number, from: number, j: number, turn: number): IslesStoryCablePylonV2 | null => {
      const legs: {x: number; z: number; ground: number}[] = [];
      for (const side of [-1, 1]) {
        const x = snap(xs[j] - Math.sin(turn) * side * P.legGapMeters / 2), z = snap(zs[j] + Math.cos(turn) * side * P.legGapMeters / 2), tile = bare(x, z);
        if (!grounds.has(tile.kind)) return null;
        legs.push({x, z, ground: tile.base});
      }
      const lo = Math.min(...legs.map(leg => leg.ground)), hi = Math.max(...legs.map(leg => leg.ground));
      const cable = Math.max(need(i, from, j), hi + P.minMeters - P.capMeters);
      if (!Number.isFinite(cable) || cable + P.capMeters - hi > P.maxMeters || cable + P.capMeters - lo > P.maxLegMeters) return null;
      return {id: rules.line + "#pylon" + (supports.length), x: xs[j], z: zs[j], cable, top: cable + P.capMeters, legs};
    };
    let i = 0, from = supports[supports.length - 1].cable;
    for (;;) {
      const last = k === marks.length - 1;
      if ((n - i) * length / n <= r.maxSpanMeters) {
        if (last) {
          if (need(i, from, n) <= floorB + hang + 1e-9) { supports.push({...B, cable: floorB + hang}); break; }
        } else {
          const pylon = pylonAt(i, from, n, across);
          if (pylon) { supports.push({x: pylon.x, z: pylon.z, cable: pylon.cable, pylon}); break; }
        }
      }
      let placed: IslesStoryCablePylonV2 | null = null, at = -1;
      for (let j = Math.min(n - 1, i + Math.floor(r.maxSpanMeters * n / length)); j > i && !placed; j--) { placed = pylonAt(i, from, j, heading); at = j; }
      if (!placed) return null;
      supports.push({x: placed.x, z: placed.z, cable: placed.cable, pylon: placed});
      i = at; from = placed.cable;
    }
  }
  const pylons = supports.flatMap(item => item.pylon ? [item.pylon] : []);
  const columns: IslesWorldColumnV1[] = pylons.flatMap(p => p.legs.map((leg, j) => ({id: p.id + "-leg" + j, x: leg.x, z: leg.z, halfAlong: P.legHalfMeters,
    halfAcross: P.legHalfMeters, heading: 0, top: p.top, kind: "pillar" as const})));
  const pieces = pylons.map(p => islesSuiteBeamV1(p.id + "-beam", {...p.legs[0], y: p.top - P.beamMeters / 2}, {...p.legs[1], y: p.top - P.beamMeters / 2}, P.beamMeters, P.color));
  const via = supports.slice(1, -1).map(item => ({x: item.x, z: item.z, y: item.cable - hang}));
  const points = [supports[0], ...supports.slice(1)];
  const sags = points.slice(1).map((b, i) => r.sagRatio * Math.hypot(b.x - points[i].x, b.z - points[i].z));
  return {line: {from: {...A, y: floorA}, to: {...B, y: floorB}, via, sags}, pylons, columns, pieces};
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
