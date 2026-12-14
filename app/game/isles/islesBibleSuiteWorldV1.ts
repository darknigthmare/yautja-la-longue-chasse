/**
 * The Isles · Bible suite, world wiring (decisions, section D). Prepares the branching of islesBibleWorldInfraV1.ts into
 * the game: a budget for each graphics quality (high = everything, medium = reduced counts and distances, low = the
 * visual extras cut), the lists to draw and the lists to collide with each frame, and an effect for the points of the
 * zones (viewpoints, lairs, fragments, caches, entrances, transports, exchanges, bounties, sabotages, meat).
 * Design numbers: docs/campagne/ISLES_SUITE_WORLD_20261213.md.
 *
 * Rule kept throughout: the graphics quality never changes gameplay. Road traces, stack landings (collision and grapple
 * anchors) and underground places are the same at every quality, so two hunters of one session (or a save moved to
 * another machine) see the same world; only lamps, far detail, night lights, smoke and aviation lights are budgeted.
 * Pure and deterministic: clock, hunter position, quality and seed come from the caller.
 */
import type {IslesArchipelagoSourceV1} from "./islesArchipelagoGenV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";
import {islesBibleAnchorV1, type IslesBibleWorldV1} from "./islesBibleWorldZonesV1";
import {
  islesBibleFarLandmarksV1, islesBibleFarRingAtV1, islesBibleFarVisibleV1, islesBibleLightLevelV1, islesBibleLightsV1,
  islesBibleRouteLampsV1, islesBibleRouteTraceV1, islesBibleStackRingsV1, islesBibleStacksV1, islesBibleUndergroundPlacesV1,
  type IslesBibleBeaconV1, type IslesBibleInfraV1, type IslesBibleStackRingV1,
} from "./islesBibleWorldInfraV1";

type Point = [number, number];

/** Graphics quality of the settings. */
export type IslesSuiteQualityV1 = "high" | "medium" | "low";

/** What the infrastructure may draw at one quality. Collision is not in here: it never depends on the quality. */
export interface IslesSuiteWorldBudgetV1 {
  quality: IslesSuiteQualityV1;
  /** Lamp posts along the roads: keep one lamp in `spacing`, only within `radius` metres, at most `max`. */
  lamps: {spacing: number; radius: number; max: number};
  /** Far detail: rings of islesBibleWorldInfraV1.json kept (by id); landmarks beyond the last ring up to the horizon
   * scaled by `landmarkReach`, at most `maxLandmarks` (the tallest first). */
  far: {rings: string[]; landmarkReach: number; maxLandmarks: number};
  /** Night lights: at most `max`, seen up to their range times `rangeFactor`; `blink` and `beams` animate them (off:
   * a steady light). */
  lights: {max: number; rangeFactor: number; blink: boolean; beams: boolean};
  /** Steelwater stacks: draw the landings, the smoke plume, the red aviation lights. */
  stacks: {rings: boolean; smoke: boolean; aviation: boolean};
  /** Lights drawn inside an underground place (the entry light is always kept, so a place is never pitch black). */
  interiorLights: number;
}

/** The three budgets. Rationale for each number: docs/campagne/ISLES_SUITE_WORLD_20261213.md, section 1. */
export const ISLES_SUITE_WORLD_BUDGETS_V1: Readonly<Record<IslesSuiteQualityV1, IslesSuiteWorldBudgetV1>> = {
  high: {quality: "high", lamps: {spacing: 1, radius: 900, max: 600}, far: {rings: ["proche", "moyen", "loin", "horizon"], landmarkReach: 1, maxLandmarks: 64},
    lights: {max: 256, rangeFactor: 1, blink: true, beams: true}, stacks: {rings: true, smoke: true, aviation: true}, interiorLights: 12},
  medium: {quality: "medium", lamps: {spacing: 2, radius: 450, max: 200}, far: {rings: ["proche", "moyen", "loin"], landmarkReach: 0.6, maxLandmarks: 24},
    lights: {max: 96, rangeFactor: 0.6, blink: true, beams: false}, stacks: {rings: true, smoke: false, aviation: true}, interiorLights: 6},
  low: {quality: "low", lamps: {spacing: 1, radius: 0, max: 0}, far: {rings: ["proche"], landmarkReach: 0, maxLandmarks: 0},
    lights: {max: 0, rangeFactor: 0, blink: false, beams: false}, stacks: {rings: false, smoke: false, aviation: false}, interiorLights: 1},
};

/** Budget of a quality; an unknown or missing quality falls back to medium. */
export function islesSuiteWorldBudgetV1(quality: string | null | undefined): IslesSuiteWorldBudgetV1 {
  return quality === "high" || quality === "medium" || quality === "low" ? ISLES_SUITE_WORLD_BUDGETS_V1[quality] : ISLES_SUITE_WORLD_BUDGETS_V1.medium;
}

/** One road link to trace: two ends in world metres and a road type of `routes.types`. */
export interface IslesSuiteRouteLinkV1 { id: string; type: string; from: Point; to: Point }
/** A traced road: the same at every quality (it shapes the ground). */
export interface IslesSuiteRouteV1 { id: string; type: string; points: Point[]; lamps: Point[] }

/** Traces every link once (at load): polyline and every lamp post. `seed` is the world seed; each link mixes its index. */
export function islesSuiteRoutesV1(infra: IslesBibleInfraV1, links: IslesSuiteRouteLinkV1[], seed: number, heightAt?: (x: number, z: number) => number): IslesSuiteRouteV1[] {
  return links.map((link, i) => {
    const points = islesBibleRouteTraceV1(infra, link.type, link.from, link.to, (seed + Math.imul(i + 1, 2654435761)) | 0, heightAt);
    return {id: link.id, type: link.type, points, lamps: islesBibleRouteLampsV1(infra, link.type, points)};
  });
}

/** Lamp posts to draw this frame: one in `spacing`, within `radius` of the hunter, the nearest first, at most `max`. */
export function islesSuiteLampsV1(routes: IslesSuiteRouteV1[], hunter: {x: number; z: number}, budget: IslesSuiteWorldBudgetV1): Point[] {
  const {spacing, radius, max} = budget.lamps;
  if (max <= 0 || radius <= 0) return [];
  const near: {p: Point; d: number}[] = [];
  for (const route of routes) route.lamps.forEach((p, i) => {
    if (i % Math.max(1, spacing) !== 0) return;
    const d = Math.hypot(p[0] - hunter.x, p[1] - hunter.z);
    if (d <= radius) near.push({p, d});
  });
  return near.sort((a, b) => a.d - b.d).slice(0, max).map(item => item.p);
}

/** Something that may be drawn far away (a beacon, a building). */
export interface IslesSuiteFarThingV1 { id: string; x: number; z: number; height: number; lit?: boolean }

/** Ids of the far things to draw this frame. Inside a ring: drawn when the ring is kept by the budget and the infra
 * says it is seen. Beyond the last ring: a landmark, seen up to the horizon times `landmarkReach`, the tallest first,
 * at most `maxLandmarks`. `sight` is the weather (1 clear). */
export function islesSuiteFarDrawV1(infra: IslesBibleInfraV1, things: IslesSuiteFarThingV1[], hunter: {x: number; z: number}, budget: IslesSuiteWorldBudgetV1, night = false, sight = 1): string[] {
  const drawn: string[] = [], landmarks: IslesSuiteFarThingV1[] = [];
  for (const thing of things) {
    const distance = Math.hypot(thing.x - hunter.x, thing.z - hunter.z), ring = islesBibleFarRingAtV1(infra, distance);
    if (ring) {
      if (budget.far.rings.includes(ring.id) && islesBibleFarVisibleV1(infra, {height: thing.height, distance, lit: thing.lit, night, sight})) drawn.push(thing.id);
    } else if (budget.far.maxLandmarks > 0 && budget.far.landmarkReach > 0
      && islesBibleFarVisibleV1(infra, {height: thing.height, distance, lit: thing.lit, night, sight: sight * budget.far.landmarkReach})) landmarks.push(thing);
  }
  landmarks.sort((a, b) => b.height - a.height || a.id.localeCompare(b.id));
  return drawn.concat(landmarks.slice(0, budget.far.maxLandmarks).map(thing => thing.id));
}

/** A night light to draw: position, colour, brightness (0 to 1) and the range it is drawn to. */
export interface IslesSuiteDrawnLightV1 { id: string; kind: string; x: number; z: number; y: number; color: string; level: number; range: number }

function bearingDeg(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return ((Math.atan2(toZ - fromZ, toX - fromX) * 180 / Math.PI) % 360 + 360) % 360;
}

/** Level of a light with the animations of the budget: without blink a blinking light is steady (its lit phase), without
 * beams a turning beam glows at a steady half. */
function budgetLevel(infra: IslesBibleInfraV1, kind: string, hour: number, time: number, id: string, bearing: number, budget: IslesSuiteWorldBudgetV1): number {
  const spec = infra.lights.kinds[kind];
  if (!spec) return 0;
  const beam = spec.turn && spec.beam ? (budget.lights.beams ? bearing : undefined) : undefined;
  let level = budget.lights.blink || !spec.blink ? islesBibleLightLevelV1(infra, kind, hour, time, id, beam)
    : Math.max(islesBibleLightLevelV1(infra, kind, hour, 0, id, beam), islesBibleLightLevelV1(infra, kind, hour, spec.blink / 2, id, beam));
  if (spec.turn && spec.beam && !budget.lights.beams) level *= 0.5;
  return level;
}

/** Night lights to draw this frame: lit at `hour` (`time` in seconds drives blinks and beams), within their range
 * (times the budget factor and `sight`), the nearest first, at most `max`. */
export function islesSuiteNightLightsV1(infra: IslesBibleInfraV1, beacons: IslesBibleBeaconV1[], hunter: {x: number; z: number}, hour: number, time: number, budget: IslesSuiteWorldBudgetV1, sight = 1): IslesSuiteDrawnLightV1[] {
  if (budget.lights.max <= 0) return [];
  const list: (IslesSuiteDrawnLightV1 & {d: number})[] = [];
  for (const beacon of beacons) {
    const kind = beacon.light, spec = kind ? infra.lights.kinds[kind] : undefined;
    if (!kind || !spec) continue;
    const d = Math.hypot(beacon.x - hunter.x, beacon.z - hunter.z), range = spec.range * budget.lights.rangeFactor * sight;
    if (d > range) continue;
    const level = budgetLevel(infra, kind, hour, time, beacon.id, bearingDeg(beacon.x, beacon.z, hunter.x, hunter.z), budget);
    if (level > 0) list.push({id: beacon.id, kind, x: beacon.x, z: beacon.z, y: beacon.height, color: spec.color, level, range, d});
  }
  return list.sort((a, b) => a.d - b.d || a.id.localeCompare(b.id)).slice(0, budget.lights.max).map(({d, ...light}) => { void d; return light; });
}

/** A Steelwater stack as the game gets it: what to draw and what to collide with. */
export type IslesSuiteStackV1 = IslesBibleBeaconV1 & {smoke: boolean; seenFrom: number};
/** A stack to collide with and climb: every landing, at every quality. */
export interface IslesSuiteStackCollideV1 { id: string; x: number; z: number; height: number; ringWidth: number; rings: IslesBibleStackRingV1[] }
/** A stack to draw: landings (empty when the budget cuts them), smoke, aviation lights with their level. */
export interface IslesSuiteStackDrawV1 { id: string; x: number; z: number; height: number; rings: IslesBibleStackRingV1[]; smoke: boolean; aviation: {y: number; level: number}[] }

/** Stacks for this frame. `collide` is the same at every quality (landings are grapple anchors and floors). */
export function islesSuiteStacksV1(infra: IslesBibleInfraV1, stacks: IslesSuiteStackV1[], hour: number, time: number, budget: IslesSuiteWorldBudgetV1): {draw: IslesSuiteStackDrawV1[]; collide: IslesSuiteStackCollideV1[]} {
  const rings = islesBibleStackRingsV1(infra);
  const collide = stacks.map(stack => ({id: stack.id, x: stack.x, z: stack.z, height: stack.height, ringWidth: infra.stacks.ringWidth, rings}));
  const draw = stacks.map(stack => {
    // The aviation lights are listed all night long (level 0 in the dark half of a blink), none by day or on low.
    const lit = budget.stacks.aviation && islesBibleLightLevelV1(infra, "lamps", hour) > 0, level = lit ? budgetLevel(infra, "stack", hour, time, stack.id, 0, budget) : 0;
    return {id: stack.id, x: stack.x, z: stack.z, height: stack.height, rings: budget.stacks.rings ? rings : [], smoke: budget.stacks.smoke && stack.smoke,
      aviation: lit ? rings.filter(ring => ring.light).map(ring => ({y: ring.y, level})) : []};
  });
  return {draw, collide};
}

/** Everything static the wiring needs, computed once when the world loads. */
export interface IslesSuiteWorldPreparedV1 {
  lights: IslesBibleBeaconV1[]; landmarks: IslesBibleBeaconV1[]; stacks: IslesSuiteStackV1[];
  /** The places below described by the infra file (status "new"), to append to the underground registry. */
  underground: IslesUndergroundPlaceV1[];
}

/** Reads the Bible world and the infra file once. */
export function islesSuiteWorldPrepareV1(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">, infra: IslesBibleInfraV1): IslesSuiteWorldPreparedV1 {
  return {lights: islesBibleLightsV1(source, world, infra), landmarks: islesBibleFarLandmarksV1(source, world, infra),
    stacks: islesBibleStacksV1(source, world, infra), underground: islesBibleUndergroundPlacesV1(infra)};
}

/** Input of one frame. */
export interface IslesSuiteWorldFrameInputV1 { quality: string | null | undefined; hunter: {x: number; z: number}; hour: number; time: number; night?: boolean; sight?: number }
/** Output of one frame: what to draw, what to collide with. */
export interface IslesSuiteWorldFrameV1 {
  budget: IslesSuiteWorldBudgetV1;
  draw: {lamps: Point[]; lights: IslesSuiteDrawnLightV1[]; landmarks: string[]; stacks: IslesSuiteStackDrawV1[]};
  collide: {stacks: IslesSuiteStackCollideV1[]};
}

/** One frame of the infrastructure: call it every frame (or every few frames: it only depends on its input). */
export function islesSuiteWorldFrameV1(prepared: IslesSuiteWorldPreparedV1, infra: IslesBibleInfraV1, routes: IslesSuiteRouteV1[], input: IslesSuiteWorldFrameInputV1): IslesSuiteWorldFrameV1 {
  const budget = islesSuiteWorldBudgetV1(input.quality), sight = input.sight ?? 1;
  const night = input.night ?? islesBibleLightLevelV1(infra, "lamps", input.hour) > 0;
  const stacks = islesSuiteStacksV1(infra, prepared.stacks, input.hour, input.time, budget);
  const far = prepared.landmarks.map(item => ({id: item.id, x: item.x, z: item.z, height: item.height, lit: !!item.light}));
  return {budget, collide: {stacks: stacks.collide}, draw: {lamps: islesSuiteLampsV1(routes, input.hunter, budget),
    lights: islesSuiteNightLightsV1(infra, prepared.lights, input.hunter, input.hour, input.time, budget, sight),
    landmarks: islesSuiteFarDrawV1(infra, far, input.hunter, budget, night, sight), stacks: stacks.draw}};
}

// ---------------------------------------------------------------------------------------------------------------
// Zone points

/** Kinds of `point` written on the places of islesBibleWorldV1.json and islesBibleWorldNihonV1.json. */
export type IslesSuitePointKindV1 = "viewpoint" | "lair" | "fragment" | "cache" | "entrance" | "transport" | "exchange" | "prime" | "sabotage" | "meat";

/** Rule of one kind of point. `radius`: metres to stand within; `once`: fires on the first visit only, otherwise every
 * `cooldown` seconds; `honour`: honour granted; `fragments`: altar fragments counted; `reveal`: metres of map revealed
 * around the point (0 none); `fastTravel`: the point becomes a destination of the ship; `unlock`: a flag the game opens. */
export interface IslesSuitePointRuleV1 { radius: number; once: boolean; cooldown: number; honour: number; fragments: number; reveal: number; fastTravel: boolean; unlock: string | null; heal: number; loot: boolean; note: string }

/** The effect of each kind. Rationale: docs/campagne/ISLES_SUITE_WORLD_20261213.md, section 3 (honour comes from the
 * hunt, so discovery gives honour only for the relic of the altar). */
export const ISLES_SUITE_POINT_RULES_V1: Readonly<Record<IslesSuitePointKindV1, IslesSuitePointRuleV1>> = {
  viewpoint: {radius: 12, once: true, cooldown: 0, honour: 0, fragments: 0, reveal: 1200, fastTravel: false, unlock: null, heal: 0, loot: false, note: "Point de vue : la zone se dévoile sur la carte."},
  lair: {radius: 20, once: true, cooldown: 0, honour: 0, fragments: 0, reveal: 400, fastTravel: false, unlock: "lair-found", heal: 0, loot: false, note: "Repaire trouvé : prenez-le pour qu’il s’ouvre au vaisseau."},
  fragment: {radius: 6, once: true, cooldown: 0, honour: 1, fragments: 1, reveal: 0, fastTravel: false, unlock: null, heal: 0, loot: false, note: "Fragment de l’autel recueilli."},
  cache: {radius: 6, once: true, cooldown: 0, honour: 0, fragments: 0, reveal: 0, fastTravel: false, unlock: null, heal: 0, loot: true, note: "Cache ouverte."},
  entrance: {radius: 10, once: true, cooldown: 0, honour: 0, fragments: 0, reveal: 150, fastTravel: false, unlock: "entrance", heal: 0, loot: false, note: "Passage vers le dessous noté sur la carte."},
  transport: {radius: 15, once: true, cooldown: 0, honour: 0, fragments: 0, reveal: 300, fastTravel: true, unlock: null, heal: 0, loot: false, note: "Voie notée : le vaisseau peut vous y déposer."},
  exchange: {radius: 8, once: true, cooldown: 0, honour: 0, fragments: 0, reveal: 0, fastTravel: false, unlock: "exchange", heal: 0, loot: false, note: "Lieu d’échange repéré."},
  prime: {radius: 10, once: true, cooldown: 0, honour: 0, fragments: 0, reveal: 0, fastTravel: false, unlock: "bounty", heal: 0, loot: false, note: "Une prime est affichée ici : la proie est marquée."},
  sabotage: {radius: 10, once: true, cooldown: 0, honour: 0, fragments: 0, reveal: 0, fastTravel: false, unlock: "sabotage-target", heal: 0, loot: false, note: "Cible de sabotage repérée."},
  meat: {radius: 8, once: false, cooldown: 900, honour: 0, fragments: 0, reveal: 0, fastTravel: false, unlock: null, heal: 0.25, loot: false, note: "Viande fraîche : vous reprenez des forces."},
};

/** One point of a zone, in world metres. */
export interface IslesSuiteZonePointV1 { id: string; name: string; zone: string; kind: IslesSuitePointKindV1; x: number; z: number }

/** The effect of a point, ready for the runtime (honour, fragments, map reveal, fast travel, flags, healing, loot). */
export interface IslesSuitePointEffectV1 {
  id: string; kind: IslesSuitePointKindV1; zone: string; name: string;
  honour: number; fragments: number; reveal: {x: number; z: number; radius: number} | null;
  fastTravel: string | null; unlock: string | null; lair: string | null; heal: number; loot: {seed: number} | null; note: string;
}

/** Saved state of the points: first visit (world seconds) and last use of a repeatable one. */
export interface IslesSuitePointStateV1 { found: Record<string, number>; used: Record<string, number> }

/** An empty state (the default of the save). */
export function createIslesSuitePointStateV1(saved?: Partial<IslesSuitePointStateV1> | null): IslesSuitePointStateV1 {
  const clean = (r: unknown) => Object.fromEntries(Object.entries(r && typeof r === "object" ? r as Record<string, unknown> : {}).filter(([, v]) => typeof v === "number" && Number.isFinite(v))) as Record<string, number>;
  return {found: clean(saved?.found), used: clean(saved?.used)};
}

/** The state to save, or null when no point was ever visited (no sub-document). */
export function islesSuitePointStateSaveV1(state: IslesSuitePointStateV1): IslesSuitePointStateV1 | null {
  return Object.keys(state.found).length || Object.keys(state.used).length ? {found: {...state.found}, used: {...state.used}} : null;
}

const KINDS = Object.keys(ISLES_SUITE_POINT_RULES_V1) as IslesSuitePointKindV1[];

/** Every point of the Bible world in world metres (a place whose `point` is a known kind). */
export function islesSuiteZonePointsV1(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">): IslesSuiteZonePointV1[] {
  const list: IslesSuiteZonePointV1[] = [];
  for (const [zone, entry] of Object.entries(world.zones)) {
    const anchor = islesBibleAnchorV1(source, world, zone);
    if (!anchor) continue;
    for (const place of entry.places) if (place.point && (KINDS as string[]).includes(place.point))
      list.push({id: place.id, name: place.name, zone, kind: place.point as IslesSuitePointKindV1, x: anchor.x + place.at[0], z: anchor.z + place.at[1]});
  }
  return list;
}

function mix(text: string, seed: number): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** The effect of a point (pure). `lairByZone` maps a zone to the lair id of islesHunterTravelV1.json. */
export function islesSuitePointEffectV1(point: IslesSuiteZonePointV1, seed: number, lairByZone: Record<string, string> = {}): IslesSuitePointEffectV1 {
  const rule = ISLES_SUITE_POINT_RULES_V1[point.kind], lair = point.kind === "lair" ? lairByZone[point.zone] ?? null : null;
  return {id: point.id, kind: point.kind, zone: point.zone, name: point.name, honour: rule.honour, fragments: rule.fragments,
    reveal: rule.reveal > 0 ? {x: point.x, z: point.z, radius: rule.reveal} : null, fastTravel: rule.fastTravel ? point.id : null,
    unlock: rule.unlock, lair, heal: rule.heal, loot: rule.loot ? {seed: mix(point.id, seed)} : null, note: rule.note};
}

/** One step of the points: the points the hunter stands on fire their effect (once, or again after their cooldown).
 * Returns a new state (the input is not changed) and the effects of this step, in the order of `points`. */
export function islesSuiteZonePointsStepV1(state: IslesSuitePointStateV1, points: IslesSuiteZonePointV1[], hunter: {x: number; z: number}, worldSeconds: number,
  seed: number, lairByZone: Record<string, string> = {}): {state: IslesSuitePointStateV1; effects: IslesSuitePointEffectV1[]} {
  let next = state;
  const effects: IslesSuitePointEffectV1[] = [];
  for (const point of points) {
    const rule = ISLES_SUITE_POINT_RULES_V1[point.kind];
    if (!rule || Math.hypot(point.x - hunter.x, point.z - hunter.z) > rule.radius) continue;
    const found = next.found[point.id] !== undefined, last = next.used[point.id];
    if (rule.once ? found : last !== undefined && worldSeconds - last < rule.cooldown) continue;
    next = {found: found ? next.found : {...next.found, [point.id]: worldSeconds}, used: rule.once ? next.used : {...next.used, [point.id]: worldSeconds}};
    effects.push(islesSuitePointEffectV1(point, seed, lairByZone));
  }
  return {state: next, effects};
}
