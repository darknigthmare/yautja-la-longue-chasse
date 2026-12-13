/** The Isles V1 · wiring of the road and sea traffic into the play of the archipelago (story ISLES-VIE-B, tranche 2).
 * islesTrafficRoadV1.ts drives cars on a road graph; islesTrafficMapV1.ts reads that graph from the map, straight streets
 * and roads on a slant. This module keeps a window of the map read around the hunter (read again when he goes away from
 * its centre), steps its traffic, and gives the vehicles and the light heads to draw. The boats of islesTrafficSeaV1.ts
 * are a function of the game time: they are only looked up around the hunter.
 * Pure apart from the window it keeps; deterministic: the same seed and the same steps give the same traffic. */
import {islesTrafficGraphFromMapV1, type IslesTrafficMapRulesV1} from "./islesTrafficMapV1";
import {createIslesTrafficGraphV1, createIslesTrafficStateV1, islesTrafficSignalsV1, islesTrafficTargetV1, islesTrafficViewV1, stepIslesTrafficV1,
  type IslesTrafficEventV1, type IslesTrafficExternalV1, type IslesTrafficGraphV1, type IslesTrafficRoadRulesV1, type IslesTrafficSignalHeadV1,
  type IslesTrafficStateV1, type IslesTrafficViewV1} from "./islesTrafficRoadV1";
import {createIslesSeaV1, islesSeaBoatsAtV1, type IslesSeaBoatV1, type IslesSeaEnvV1, type IslesSeaFloatsV1, type IslesSeaRulesV1, type IslesSeaV1} from "./islesTrafficSeaV1";
import type {IslesMapV1} from "./islesMapV1";

/** The `road` section of islesTrafficV1.json with its map reader and its window around the hunter. */
export type IslesVieRoadRulesV1 = IslesTrafficRoadRulesV1 & {map: IslesTrafficMapRulesV1; window: {tiles: number; rebuildMeters: number; drawMeters: number}};

/** The road traffic of the window around the hunter. */
export interface IslesVieRoadV1 {
  /** Centre of the window read (metres), or null before the first reading. */
  centre: {x: number; z: number} | null;
  graph: IslesTrafficGraphV1 | null;
  state: IslesTrafficStateV1 | null;
  /** Readings so far (the seed of each window's traffic). */
  readings: number;
}

/** No window read yet. */
export function createIslesVieRoadV1(): IslesVieRoadV1 { return {centre: null, graph: null, state: null, readings: 0}; }

/** One step of the road traffic: the window is read again when the hunter has gone `window.rebuildMeters` from its centre
 * (its traffic starts with as many vehicles as the hour wants), then the vehicles drive `dt` seconds. `hour` is the hour of
 * the day; `pedestrians` (people on the crossings) and `obstacles` (buses of the timetable) hold the cars. */
export function stepIslesVieRoadV1(road: IslesVieRoadV1, rules: IslesVieRoadRulesV1, map: Pick<IslesMapV1, "tileMeters" | "sample" | "width" | "depth">, at: {x: number; z: number},
  input: {seed: number; hour: number; dt: number; weather?: string; pedestrians?: readonly {x: number; z: number}[]; obstacles?: readonly IslesTrafficExternalV1[]}):
  {road: IslesVieRoadV1; events: IslesTrafficEventV1[]} {
  let next = road;
  if (!road.centre || Math.hypot(at.x - road.centre.x, at.z - road.centre.z) > rules.window.rebuildMeters) {
    const tile = map.tileMeters, half = Math.floor(rules.window.tiles / 2), cx = Math.floor(at.x / tile), cz = Math.floor(at.z / tile);
    const window = {tx0: Math.max(0, cx - half), tz0: Math.max(0, cz - half), tx1: Math.min(map.width, cx + half), tz1: Math.min(map.depth, cz + half)};
    const graph = createIslesTrafficGraphV1(islesTrafficGraphFromMapV1(map, window, rules), rules);
    const wanted = graph.edges.length ? islesTrafficTargetV1(graph, rules, input.hour) : 0;
    const readings = road.readings + 1;
    next = {centre: {x: at.x, z: at.z}, graph, readings,
      state: graph.edges.length ? createIslesTrafficStateV1(graph, rules, (input.seed ^ Math.imul(readings, 2654435761)) | 0, {vehicles: wanted, time: input.hour * 3600}) : null};
  }
  if (!next.graph || !next.state) return {road: next, events: []};
  const stepped = stepIslesTrafficV1(next.state, next.graph, rules, input.dt, {weather: input.weather, pedestrians: input.pedestrians, obstacles: input.obstacles,
    target: islesTrafficTargetV1(next.graph, rules, input.hour)});
  return {road: {...next, state: stepped.state}, events: stepped.events};
}

/** The vehicles to draw within `window.drawMeters` of the hunter (moving and parked). */
export function islesVieRoadViewV1(road: IslesVieRoadV1, rules: IslesVieRoadRulesV1, at: {x: number; z: number}, ground?: (x: number, z: number) => number): IslesTrafficViewV1[] {
  if (!road.graph || !road.state) return [];
  return islesTrafficViewV1(road.state, road.graph, rules, ground).filter(view => Math.hypot(view.x - at.x, view.z - at.z) <= rules.window.drawMeters);
}

/** The light heads to draw within `window.drawMeters` of the hunter, with their colour now. */
export function islesVieRoadSignalsV1(road: IslesVieRoadV1, rules: IslesVieRoadRulesV1, at: {x: number; z: number}): IslesTrafficSignalHeadV1[] {
  if (!road.graph || !road.state) return [];
  return islesTrafficSignalsV1(road.graph, rules, road.state.time).filter(head => Math.hypot(head.x - at.x, head.z - at.z) <= rules.window.drawMeters);
}

/** The sea of the archipelago, built once (its ways are found on the water of the map). */
export function createIslesVieSeaV1(rules: IslesSeaRulesV1, place: (id: string) => {x: number; z: number; label?: string} | null, seed: number, floats: IslesSeaFloatsV1): IslesSeaV1 {
  return createIslesSeaV1(rules, place, seed, floats);
}

/** The boats within `radius` metres of the hunter at a game time (hours). */
export function islesVieBoatsV1(sea: IslesSeaV1, env: IslesSeaEnvV1, hours: number, at: {x: number; z: number}, radius: number): IslesSeaBoatV1[] {
  return islesSeaBoatsAtV1(sea, env, hours, {x: at.x, z: at.z, radius});
}
