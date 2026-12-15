/** The Isles V1 · hunting grounds and far landmarks (chantier 2, réponses 42 et 43).
 *
 * Every zone of the archipelago gets one hunting ground: a named spot near its anchor whose kind (hide, water hole,
 * game trail, ridge, rooftops, reef wall…) comes from the place and the biome. Every island shows landmarks that can
 * be seen from far away: its summit, a plume, towers, a lighthouse. How far one is seen depends on the height of the
 * eye and of the landmark (the horizon), on the weather and on the night (lit landmarks carry through the dark).
 *
 * Pure functions over the data of the archipelago. Positions are world metres. Tuning: `huntingGrounds` and
 * `landmarks` in app/game/data/islesTerrainNatureV1.json. */
import type {IslesArchipelagoSourceV1} from "./islesArchipelagoGenV1";
import {islesTerrainLandsV1} from "./islesTerrainGeologyV1";

export interface IslesTerrainHuntKindV1 { label: string; use: string; cover: number; prey: string }
export interface IslesTerrainHuntRulesV1 {
  /** Distance of the ground from the anchor of its zone (metres, min and max). */
  ringMeters: [number, number];
  kinds: Record<string, IslesTerrainHuntKindV1>;
  /** Kind by stamp of the zone, then by biome of the island (the kinds of a biome rotate from zone to zone). */
  byStamp: Record<string, string>; byBiome: Record<string, string[]>;
  /** Least distance (metres) from the anchor of a residential zone, by stamp: its ground lies past the houses and the
   * streets, not between them (ISLES-LOT-Q; still at most `ringMeters[1]`). */
  residentialMeters?: Record<string, number>;
}
export interface IslesTerrainHuntGroundV1 {
  id: string; zoneId: string; zoneName: string; islandId: string; biome: string;
  kind: string; name: string; use: string; prey: string;
  /** Concealment of the hunter waiting there (0–1). */
  cover: number;
  x: number; z: number;
}

function hashText(text: string, seed: number): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** One hunting ground per zone of the archipelago: every zone of every island, of the chain and of the islets (an
 * islet without zones counts as one zone), and one for the open sea. `fits(x, z, kind)` lets the caller refuse a spot
 * (in the sea, inside a building): up to eight bearings are tried, then the anchor of the zone itself. */
export function islesTerrainHuntingGroundsV1(rules: IslesTerrainHuntRulesV1, source: IslesArchipelagoSourceV1, fits?: (x: number, z: number, kind: string) => boolean): IslesTerrainHuntGroundV1[] {
  const k = source.scale * 1000, grounds: IslesTerrainHuntGroundV1[] = [];
  const add = (islandId: string, biome: string, zone: {id: string; name: string; at: [number, number]; stamp: string}, index: number) => {
    const rota = rules.byBiome[biome] ?? rules.byBiome.default, kind = rules.byStamp[zone.stamp] ?? rota[index % rota.length], data = rules.kinds[kind];
    const ax = zone.at[0] * k, az = zone.at[1] * k, distance = Math.min(rules.ringMeters[1],
      Math.max(rules.residentialMeters?.[zone.stamp] ?? 0, rules.ringMeters[0] + (rules.ringMeters[1] - rules.ringMeters[0]) * hashText(zone.id + ":d", source.seed)));
    let x = ax, z = az;
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = (hashText(zone.id + ":a", source.seed) + attempt / 8) * Math.PI * 2, tx = ax + Math.cos(angle) * distance, tz = az + Math.sin(angle) * distance;
      if (!fits || fits(tx, tz, kind)) { x = tx; z = tz; break; }
    }
    grounds.push({id: "chasse-" + zone.id, zoneId: zone.id, zoneName: zone.name, islandId, biome, kind, name: data.label + " · " + zone.name, use: data.use, prey: data.prey, cover: data.cover, x, z});
  };
  for (const land of islesTerrainLandsV1(source)) {
    if (land.zones.length) land.zones.forEach((zone, index) => add(land.id, land.biome, zone, index));
    else add(land.id, land.biome, {id: land.id, name: land.name, at: [land.cx / k, land.cz / k], stamp: "none"}, 0);
  }
  const rigs = source.seaZone.rigs;
  if (rigs.length) add(source.seaZone.id, "mer", {id: source.seaZone.id, name: source.seaZone.name,
    at: [rigs.reduce((sum, rig) => sum + rig.center[0], 0) / rigs.length, rigs.reduce((sum, rig) => sum + rig.center[1], 0) / rigs.length], stamp: "none"}, 0);
  return grounds;
}

/** The hunting ground of a zone, or null. */
export function islesTerrainHuntingGroundV1(grounds: IslesTerrainHuntGroundV1[], zoneId: string): IslesTerrainHuntGroundV1 | null {
  return grounds.find(ground => ground.zoneId === zoneId) ?? null;
}

// --- Landmarks ------------------------------------------------------------------------------------------------------

export interface IslesTerrainLandmarkSourceV1 { id: string; label: string; at: string; top: number; summit?: boolean; lit?: boolean; kind: string }
export interface IslesTerrainLandmarkRulesV1 {
  /** Distance to the horizon in km for an eye one metre up is this number (3.57 on Earth). */
  horizonKmPerSqrtMeter: number;
  /** Visibility in clear weather, and the least it falls to in the worst weather (km). */
  clearKm: number; minKm: number;
  /** Share of the day range kept at night by an unlit and by a lit landmark. */
  nightShare: number; litNightShare: number;
  /** Smallest apparent height at which a landmark is still made out (degrees). */
  minApparentDegrees: number;
  natural: Record<string, IslesTerrainLandmarkSourceV1[]>;
  byStamp: Record<string, {label: string; top: number; lit: boolean}>;
  rigs: {label: string; top: number; lit: boolean};
}
export interface IslesTerrainLandmarkV1 {
  id: string; islandId: string; label: string; kind: string;
  x: number; z: number;
  /** Altitude of its foot and of its top (metres above the sea). */
  base: number; top: number;
  lit: boolean;
}

/** Every far landmark of the archipelago: the natural ones of the data, one per zone whose stamp stands tall
 * (lighthouse, observatory, stadium…) and the sea platforms. `peakOf(islandId)` gives the summit of an island (the
 * `relief` of the living data) and `altitudeOf(zoneId)` the ground of a zone (`siteAltitude` of the world); without
 * them the landmarks stand at sea level. */
export function islesTerrainLandmarksV1(rules: IslesTerrainLandmarkRulesV1, source: IslesArchipelagoSourceV1, peakOf?: (islandId: string) => number | undefined,
  altitudeOf?: (zoneId: string) => number | undefined): IslesTerrainLandmarkV1[] {
  const k = source.scale * 1000, marks: IslesTerrainLandmarkV1[] = [];
  for (const land of islesTerrainLandsV1(source)) {
    for (const mark of rules.natural[land.id] ?? []) {
      const zone = land.zones.find(item => item.id === mark.at);
      if (!zone) continue;
      const base = Math.max(0, (mark.summit ? peakOf?.(land.id) : altitudeOf?.(zone.id)) ?? altitudeOf?.(zone.id) ?? 0);
      marks.push({id: mark.id, islandId: land.id, label: mark.label, kind: mark.kind, x: zone.at[0] * k, z: zone.at[1] * k, base, top: base + mark.top, lit: !!mark.lit});
    }
    for (const zone of land.zones) {
      const tall = rules.byStamp[zone.stamp];
      if (!tall) continue;
      const base = Math.max(0, altitudeOf?.(zone.id) ?? 0);
      marks.push({id: "repere-" + zone.id, islandId: land.id, label: tall.label + " · " + zone.name, kind: zone.stamp, x: zone.at[0] * k, z: zone.at[1] * k, base, top: base + tall.top, lit: tall.lit});
    }
  }
  for (const rig of source.seaZone.rigs) marks.push({id: "repere-" + rig.id, islandId: source.seaZone.id, label: rig.name, kind: rules.rigs.label, x: rig.center[0] * k, z: rig.center[1] * k, base: 0, top: rules.rigs.top, lit: rules.rigs.lit});
  return marks;
}

/** Conditions of a look at the horizon. */
export interface IslesTerrainViewV1 {
  /** Altitude of the eye (metres above the sea). */
  eyeMeters: number;
  /** Fog of the weather (0 clear … 1 thickest), the `fog` of the weather types of the living data. */
  fog?: number;
  night?: boolean;
}

/** Distance from which a landmark can be seen (metres): the nearest of the horizon (curve of the sea between the eye
 * and its top), the weather, the night, and the distance at which it is too small to make out. */
export function islesTerrainLandmarkRangeV1(rules: IslesTerrainLandmarkRulesV1, mark: IslesTerrainLandmarkV1, view: IslesTerrainViewV1): number {
  const horizon = rules.horizonKmPerSqrtMeter * (Math.sqrt(Math.max(0, view.eyeMeters)) + Math.sqrt(Math.max(0, mark.top))) * 1000;
  const fog = Math.min(1, Math.max(0, view.fog ?? 0)), weather = Math.max(rules.minKm, rules.clearKm * (1 - fog)) * 1000 * (view.night ? (mark.lit ? rules.litNightShare : rules.nightShare) : 1);
  // A light is a point: it is seen as far as the air allows, whatever its size.
  const apparent = view.night && mark.lit ? Infinity : Math.max(mark.top, 1) / Math.tan(rules.minApparentDegrees * Math.PI / 180);
  return Math.min(horizon, weather, apparent);
}

/** The landmarks seen from a position, the nearest first, with their distance (metres) and bearing (degrees, 0 = east,
 * 90 = south). `blocked(mark)` lets the caller hide those behind the relief (islesTerrainSightlineV1). */
export function islesTerrainVisibleLandmarksV1(rules: IslesTerrainLandmarkRulesV1, marks: IslesTerrainLandmarkV1[], x: number, z: number, view: IslesTerrainViewV1,
  blocked?: (mark: IslesTerrainLandmarkV1) => boolean): {mark: IslesTerrainLandmarkV1; distance: number; bearing: number}[] {
  const seen: {mark: IslesTerrainLandmarkV1; distance: number; bearing: number}[] = [];
  for (const mark of marks) {
    const distance = Math.hypot(mark.x - x, mark.z - z);
    if (distance > islesTerrainLandmarkRangeV1(rules, mark, view) || blocked?.(mark)) continue;
    seen.push({mark, distance, bearing: ((Math.atan2(mark.z - z, mark.x - x) * 180 / Math.PI) % 360 + 360) % 360});
  }
  return seen.sort((a, b) => a.distance - b.distance || (a.mark.id < b.mark.id ? -1 : 1));
}
