/**
 * The Isles · Bible world, infrastructure: the trace of each type of road, the far level of detail and the lights of
 * the night, the 120 m stacks of Steelwater (seen from afar, climbed ring by ring), and the places below aligned with
 * the Bible. Data: app/game/data/islesBibleWorldInfraV1.json.
 * Design: docs/campagne/ISLES_MONDE_VIVANT_20261128.md (sections 3, 4.2, 10 and 13), owner's answers 36 to 38 and 40.
 * Pure and deterministic: the clock, the seed and the height of the ground are given by the caller.
 */
import type {IslesArchipelagoSourceV1} from "./islesArchipelagoGenV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";
import {islesBibleAnchorV1, type IslesBibleWorldV1} from "./islesBibleWorldZonesV1";

type Point = [number, number];

/** How a type of road is traced. */
export interface IslesBibleRouteTypeV1 { trace: "straight" | "meander" | "grid" | "elbow" | "switchback"; meander: number; wave: number; segment: number; maxGradePct: number; lampEvery: number }
/** One ring of the far level of detail. */
export interface IslesBibleFarRingV1 { id: string; to: number; step: number; minHeight: number; keeps: string }
/** One kind of light. `from` and `to` are hours, or "dusk" and "dawn". */
export interface IslesBibleLightKindV1 { color: string; from: number | "dusk" | "dawn"; to: number | "dusk" | "dawn"; late?: number; blink?: number; turn?: number; beam?: number; range: number }

/** The whole file islesBibleWorldInfraV1.json. */
export interface IslesBibleInfraV1 {
  version: number;
  routes: {types: Record<string, IslesBibleRouteTypeV1>};
  far: {rings: IslesBibleFarRingV1[]; landmarkMinHeight: number; horizonFactor: number; eyeHeight: number; nightLitFactor: number; nightUnlitFactor: number};
  lights: {dusk: number; dawn: number; fade: number; kinds: Record<string, IslesBibleLightKindV1>};
  stacks: {height: number; ringEvery: number; ringWidth: number; lightEvery: number; ladderSide: string; list: {place: string; zone: string; smoke: boolean; bands: string[]}[]};
  underground: {align: {zone: string; bible: string; status: "done" | "new" | "todo"; place?: string; generator?: string; spec?: string; gap?: string}[]; places: IslesUndergroundPlaceV1[]};
}

function hash1(n: number, seed: number): number {
  let h = (Math.imul(n | 0, 374761393) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise in [−1, 1] along a line. */
function wave1(t: number, seed: number): number {
  const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f);
  return (hash1(i, seed) + (hash1(i + 1, seed) - hash1(i, seed)) * s) * 2 - 1;
}

/** Length of a polyline in metres. */
export function islesBibleRouteLengthV1(points: Point[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return length;
}

/** Distance in metres from a point to a polyline (a tile is on the road when it is under the half-width of its type). */
export function islesBibleRouteDistanceV1(points: Point[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], dx = bx - ax, dz = bz - az, len = dx * dx + dz * dz;
    const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len)) : 0;
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
}

/** Trace of a road of `type` from `from` to `to` (metres): a polyline that starts and ends exactly on the two points.
 * A motorway and a railway bend wide, a road and a track wind, a street turns at right angles, a pontoon runs in
 * straight spans at 45°, a bridge and a ford are straight, a trail zigzags when `heightAt` shows a slope steeper than
 * its type allows. The seed only chooses the side of the bends. An unknown type is traced straight. */
export function islesBibleRouteTraceV1(infra: IslesBibleInfraV1, type: string, from: Point, to: Point, seed: number, heightAt?: (x: number, z: number) => number): Point[] {
  const rule = infra.routes.types[type], dx = to[0] - from[0], dz = to[1] - from[1], length = Math.hypot(dx, dz);
  if (!rule || rule.trace === "straight" || length < 1) return [[from[0], from[1]], [to[0], to[1]]];
  if (rule.trace === "grid") {
    if (Math.abs(dx) < 1 || Math.abs(dz) < 1) return [[from[0], from[1]], [to[0], to[1]]];
    return hash1(Math.round(from[0] + to[1]), seed) < 0.5 ? [[from[0], from[1]], [to[0], from[1]], [to[0], to[1]]] : [[from[0], from[1]], [from[0], to[1]], [to[0], to[1]]];
  }
  if (rule.trace === "elbow") {
    const diagonal = Math.min(Math.abs(dx), Math.abs(dz));
    if (diagonal < 1 || Math.abs(Math.abs(dx) - Math.abs(dz)) < 1) return [[from[0], from[1]], [to[0], to[1]]];
    const elbow: Point = Math.abs(dx) > Math.abs(dz) ? [to[0] - Math.sign(dx) * diagonal, from[1]] : [from[0], to[1] - Math.sign(dz) * diagonal];
    return [[from[0], from[1]], elbow, [to[0], to[1]]];
  }
  const ux = dx / length, uz = dz / length, steps = Math.max(2, Math.ceil(length / rule.segment)), points: Point[] = [];
  let amplitude = Math.min(rule.meander, length * 0.2), waveLength = rule.wave;
  let zigzag = false;
  if (rule.trace === "switchback") {
    const rise = heightAt ? Math.abs(heightAt(to[0], to[1]) - heightAt(from[0], from[1])) : 0, grade = rise / length * 100;
    if (grade > rule.maxGradePct) {
      // The way must be `stretch` times longer than the straight line: legs of one wave, wide enough to be that long.
      const stretch = grade / rule.maxGradePct;
      zigzag = true;
      waveLength = Math.max(rule.segment * 4, Math.min(rule.wave, length / 2));
      amplitude = waveLength / 4 * Math.sqrt(Math.max(0, stretch * stretch - 1));
    }
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, along = t * length, ends = Math.sin(Math.PI * t);
    let side: number;
    if (zigzag) { const p = (along / waveLength) % 1; side = amplitude * (p < 0.5 ? 4 * p - 1 : 3 - 4 * p) * Math.min(1, ends * 4); }
    else side = amplitude * ends * wave1(along / waveLength, seed);
    points.push([from[0] + ux * along - uz * side, from[1] + uz * along + ux * side]);
  }
  points[0] = [from[0], from[1]];
  points[points.length - 1] = [to[0], to[1]];
  return points;
}

/** Lamp posts along a polyline: one every `lampEvery` metres of its type, none for a type that has no lamps. */
export function islesBibleRouteLampsV1(infra: IslesBibleInfraV1, type: string, points: Point[]): Point[] {
  const every = infra.routes.types[type]?.lampEvery ?? 0, lamps: Point[] = [];
  if (every <= 0) return lamps;
  let next = every / 2, walked = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], len = Math.hypot(bx - ax, bz - az);
    while (len > 0 && next <= walked + len) { const t = (next - walked) / len; lamps.push([ax + (bx - ax) * t, az + (bz - az) * t]); next += every; }
    walked += len;
  }
  return lamps;
}

/** The ring of detail at a distance in metres from the hunter, or null beyond the last one (landmarks only). */
export function islesBibleFarRingAtV1(infra: IslesBibleInfraV1, distance: number): IslesBibleFarRingV1 | null {
  return infra.far.rings.find(ring => distance <= ring.to) ?? null;
}

/** Geometric horizon in metres between an eye at `eye` metres and a top at `height` metres above the sea. */
export function islesBibleHorizonV1(infra: IslesBibleInfraV1, height: number, eye = infra.far.eyeHeight): number {
  return infra.far.horizonFactor * (Math.sqrt(Math.max(0, eye)) + Math.sqrt(Math.max(0, height)));
}

/** True when something `height` metres tall is drawn at `distance`: inside a ring that keeps its height, or, for a
 * landmark, up to the horizon. `sight` scales the reach (the weather: 1 clear, less in fog); at night an unlit thing
 * is seen far less than a lit one. */
export function islesBibleFarVisibleV1(infra: IslesBibleInfraV1, thing: {height: number; distance: number; lit?: boolean; night?: boolean; sight?: number; eye?: number}): boolean {
  const far = infra.far, factor = (thing.sight ?? 1) * (thing.night ? (thing.lit ? far.nightLitFactor : far.nightUnlitFactor) : 1);
  const ring = islesBibleFarRingAtV1(infra, thing.distance / Math.max(1e-6, factor));
  if (ring) return thing.height >= ring.minHeight;
  return thing.height >= far.landmarkMinHeight && thing.distance <= islesBibleHorizonV1(infra, thing.height, thing.eye) * factor;
}

/** A landmark or a light of the Bible world, in world metres. */
export interface IslesBibleBeaconV1 { id: string; name: string; zone: string; x: number; z: number; height: number; light?: string }

/** Places of the Bible world tall enough to stay drawn beyond the last ring. */
export function islesBibleFarLandmarksV1(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">, infra: IslesBibleInfraV1): IslesBibleBeaconV1[] {
  return beacons(source, world).filter(item => item.height >= infra.far.landmarkMinHeight);
}

/** Every place of the Bible world that shows a light at night. */
export function islesBibleLightsV1(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">, infra: IslesBibleInfraV1): IslesBibleBeaconV1[] {
  return beacons(source, world).filter(item => item.light && infra.lights.kinds[item.light]);
}

function beacons(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">): IslesBibleBeaconV1[] {
  const list: IslesBibleBeaconV1[] = [];
  for (const [zone, entry] of Object.entries(world.zones)) {
    const anchor = islesBibleAnchorV1(source, world, zone);
    if (anchor) for (const place of entry.places) list.push({id: place.id, name: place.name, zone, x: anchor.x + place.at[0], z: anchor.z + place.at[1],
      height: Math.max(0, place.h ?? 0), ...(place.light ? {light: place.light} : {})});
  }
  return list;
}

/** Darkness of the hour: 0 in full day, 1 in full night, a ramp of `fade` hours around dusk and dawn. */
export function islesBibleNightV1(infra: IslesBibleInfraV1, hour: number): number {
  const {dusk, dawn, fade} = infra.lights, h = ((hour % 24) + 24) % 24;
  if (h >= dusk + fade || h < dawn - fade) return 1;
  if (h >= dusk) return (h - dusk) / fade;
  if (h < dawn) return (dawn - h) / fade;
  return 0;
}

/** Brightness (0 to 1) of a light of `kind` at `hour`; `time` in seconds drives blinks and turning beams; `id` shifts
 * their phase and decides which windows stay lit late; `bearing` is the direction from the light to the viewer in
 * degrees, for a turning beam (without it the beam counts as seen). An unknown kind is dark. */
export function islesBibleLightLevelV1(infra: IslesBibleInfraV1, kind: string, hour: number, time = 0, id = "", bearing?: number): number {
  const spec = infra.lights.kinds[kind];
  if (!spec) return 0;
  const {dusk, dawn, fade} = infra.lights, at = (value: number | "dusk" | "dawn") => value === "dusk" ? dusk : value === "dawn" ? dawn : value;
  const h = ((hour % 24) + 24) % 24, from = at(spec.from), to = at(spec.to);
  let mix = 2166136261;
  for (let i = 0; i < id.length; i++) mix = Math.imul(mix ^ id.charCodeAt(i), 16777619) >>> 0;
  mix = Math.imul(mix ^ (mix >>> 15), 2246822519) >>> 0;
  const phase = id ? ((mix ^ (mix >>> 13)) >>> 0) / 4294967296 : 0;
  let level: number;
  if (from === 0 && to === 24) level = 1;
  else {
    const on = from <= to ? h >= from && h < to : h >= from || h < to;
    const sinceOn = ((h - from) % 24 + 24) % 24;
    level = on ? Math.min(1, sinceOn / fade + (spec.from === "dusk" ? 0 : 1)) : 0;
    // After its hour a share of the lights stays on until dawn (the windows of those who do not sleep).
    if (!on && spec.late && islesBibleNightV1(infra, h) === 1 && phase < spec.late) level = 1;
  }
  if (level <= 0) return 0;
  if (spec.blink) level *= ((time / spec.blink + phase) % 1) < 0.5 ? 1 : (kind === "campfire" || kind === "flare" ? 0.6 : 0);
  if (spec.turn && spec.beam && bearing !== undefined) {
    const beamAt = ((time / spec.turn + phase) % 1) * 360, off = Math.abs(((bearing - beamAt) % 360 + 540) % 360 - 180);
    level *= off <= spec.beam / 2 ? 1 : 0.08;
  }
  return level;
}

/** A landing of a stack. */
export interface IslesBibleStackRingV1 { y: number; top: boolean; light: boolean }

/** The landings of a stack from the ground up: one every `ringEvery` metres, the last one at the top. Each is a place
 * to stand and an anchor for the grapple. */
export function islesBibleStackRingsV1(infra: IslesBibleInfraV1): IslesBibleStackRingV1[] {
  const {height, ringEvery, lightEvery} = infra.stacks, rings: IslesBibleStackRingV1[] = [];
  for (let y = ringEvery; y < height; y += ringEvery) rings.push({y, top: false, light: y % lightEvery === 0});
  rings.push({y: height, top: true, light: true});
  return rings;
}

/** The next landing a hunter standing at `y` metres can reach with a climb or a grapple of `reach` metres, or null at
 * the top (or when the reach is too short for the spacing). */
export function islesBibleStackNextV1(infra: IslesBibleInfraV1, y: number, reach: number): IslesBibleStackRingV1 | null {
  let best: IslesBibleStackRingV1 | null = null;
  for (const ring of islesBibleStackRingsV1(infra)) if (ring.y > y + 1e-6 && ring.y - y <= reach + 1e-6) best = ring;
  return best;
}

/** The stacks of Steelwater in world metres, with their height and how far their top is seen from the ground. */
export function islesBibleStacksV1(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">, infra: IslesBibleInfraV1): (IslesBibleBeaconV1 & {smoke: boolean; seenFrom: number})[] {
  const all = beacons(source, world), list: (IslesBibleBeaconV1 & {smoke: boolean; seenFrom: number})[] = [];
  for (const stack of infra.stacks.list) {
    const found = all.find(item => item.id === stack.place);
    if (found) list.push({...found, height: infra.stacks.height, smoke: stack.smoke, seenFrom: islesBibleHorizonV1(infra, infra.stacks.height)});
  }
  return list;
}

/** The new places below, ready to be appended to islesUndergroundInteriorsV1.json. */
export function islesBibleUndergroundPlacesV1(infra: IslesBibleInfraV1): IslesUndergroundPlaceV1[] { return infra.underground.places; }
