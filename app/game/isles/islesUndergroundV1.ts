/**
 * The Isles V1 · places below and inside: lava tunnels and caves, the underground metro of Calder, the interiors of
 * buildings. The streamed world is one height per tile, so a place under or inside another cannot share its tiles: each
 * place gets a slot of its own in a band of tiles south of the archipelago, outside the player's map. Going in is a move
 * to the slot (by an entrance on the surface), coming out a move back. Each kind of place has its own generator
 * (islesUndergroundCavesV1, islesUndergroundMetroV1, islesUndergroundInteriorsV1) and its own data file.
 * Design: docs/campagne/ISLES_MONDE_VIVANT_20261128.md, section 13.
 */
import type {IslesWorldTileV1} from "./islesArchipelagoFeaturesV1";

export type IslesUndergroundKindV1 = "cave" | "lava" | "metro" | "interior";

/** One place below or inside. Sizes and positions inside the place are in tiles (u east, v south, from its north-west corner). */
export interface IslesUndergroundPlaceV1 {
  id: string; kind: IslesUndergroundKindV1; label: string;
  /** Island and zone it belongs to: its people follow the tables of that zone. */
  island: string; zone: string;
  /** Size of the place in tiles (at most the slot). */
  size: [number, number];
  /** Where the hunter appears inside, and where he must stand to go out (tiles). */
  spawn: [number, number];
  /** Ways in from the surface: a zone and an offset from its centre in metres. The first is the way back out. */
  entrances: {zone: string; offset: [number, number]; label?: string}[];
  /** Free parameters of the generator of its kind. */
  layout?: Record<string, unknown>;
}

/** Words that keep an interior "souterrain" in the place banner: a bunker, a cellar or an underground car park is below ground. */
const ISLES_UNDERGROUND_BELOW_WORDS_V1 = /souterrain|bunker|sous-sol|cave\b|parking/i;

/**
 * Word shown as the biome in the place banner inside a place: "intérieur" for the inside of a building on the surface
 * (a school, a lodge, a shop), "souterrain" for caves, lava tunnels, the metro, and interiors that are below ground.
 * Recette des lots 15/12/2026, défaut 2 : le lycée de Hollowpine affichait « souterrain ».
 */
export function islesUndergroundBiomeLabelV1(place: Pick<IslesUndergroundPlaceV1, "kind" | "label">): "intérieur" | "souterrain" {
  return place.kind === "interior" && !ISLES_UNDERGROUND_BELOW_WORDS_V1.test(place.label) ? "intérieur" : "souterrain";
}

/** A generator: the tile of a place at (u, v), or null for solid rock (outside its rooms and passages). */
export type IslesUndergroundTileFnV1 = (place: IslesUndergroundPlaceV1, u: number, v: number, seed: number) => IslesWorldTileV1 | null;

/** The band of places: it starts at `startTz`, slots of `slotTiles` side, `perRow` slots to a row. */
export interface IslesUndergroundRegistryV1 {
  startTz: number; slotTiles: number; perRow: number;
  places: IslesUndergroundPlaceV1[];
  generators: Partial<Record<IslesUndergroundKindV1, IslesUndergroundTileFnV1>>;
}

/** Tiles of the band needed for `count` places. */
export function islesUndergroundBandTilesV1(count: number, slotTiles: number, perRow: number): number {
  return Math.max(1, Math.ceil(count / perRow)) * slotTiles;
}

/** North-west tile of the slot of the place at `index`. */
export function islesUndergroundOriginV1(registry: Pick<IslesUndergroundRegistryV1, "startTz" | "slotTiles" | "perRow">, index: number): {tx: number; tz: number} {
  return {tx: (index % registry.perRow) * registry.slotTiles, tz: registry.startTz + Math.floor(index / registry.perRow) * registry.slotTiles};
}

/** The place at a tile of the band, and the tile inside it; null outside the band or outside every place. */
export function islesUndergroundAtV1(registry: IslesUndergroundRegistryV1, tx: number, tz: number): {place: IslesUndergroundPlaceV1; u: number; v: number} | null {
  if (tz < registry.startTz || tx < 0) return null;
  const column = Math.floor(tx / registry.slotTiles), row = Math.floor((tz - registry.startTz) / registry.slotTiles);
  if (column >= registry.perRow) return null;
  const place = registry.places[row * registry.perRow + column];
  if (!place) return null;
  const u = tx - column * registry.slotTiles, v = tz - registry.startTz - row * registry.slotTiles;
  return u < place.size[0] && v < place.size[1] ? {place, u, v} : null;
}

/** Solid rock around and between the places: a block no one walks or climbs through. */
export const ISLES_UNDERGROUND_ROCK_V1: IslesWorldTileV1 = {kind: "rock", height: 40, base: 40, ground: "rock"};

/** The tile of the band at (tx, tz): the generator of the kind of its place, or solid rock. */
export function islesUndergroundTileV1(registry: IslesUndergroundRegistryV1, tx: number, tz: number, seed: number): IslesWorldTileV1 {
  const at = islesUndergroundAtV1(registry, tx, tz);
  if (!at) return ISLES_UNDERGROUND_ROCK_V1;
  const generator = registry.generators[at.place.kind];
  return (generator && generator(at.place, at.u, at.v, seed)) ?? ISLES_UNDERGROUND_ROCK_V1;
}

/** Where the hunter appears in a place (metres, centre of its spawn tile). */
export function islesUndergroundSpawnV1(registry: IslesUndergroundRegistryV1, placeId: string, tileMeters: number): {x: number; z: number} | null {
  const index = registry.places.findIndex(place => place.id === placeId);
  if (index < 0) return null;
  const origin = islesUndergroundOriginV1(registry, index), place = registry.places[index];
  return {x: (origin.tx + place.spawn[0] + 0.5) * tileMeters, z: (origin.tz + place.spawn[1] + 0.5) * tileMeters};
}

/** The entrances of every place on the surface, in metres (`zoneAt` gives a zone centre). */
export function islesUndergroundEntrancesV1(registry: IslesUndergroundRegistryV1, zoneAt: (zone: string) => {x: number; z: number} | null):
  {place: IslesUndergroundPlaceV1; index: number; x: number; z: number; label: string}[] {
  return registry.places.flatMap(place => place.entrances.flatMap((entrance, index) => {
    const at = zoneAt(entrance.zone);
    return at ? [{place, index, x: at.x + entrance.offset[0], z: at.z + entrance.offset[1], label: entrance.label ?? place.label}] : [];
  }));
}
