/**
 * The Isles V1 · places and their furniture (story ISLES-LIEUX-MOBILIER, 13 December 2026). Data:
 * app/game/data/islesLieuxMobilierV1.json.
 *
 * - `islesLieuxLivingV1` lays the data over the living world before the archipelago is generated: the furniture added
 *   to each kind of place, the settings of the new street objects, the band of furniture that softens the edge of a
 *   zone, and the least half-width of the carriageways (real measures; nothing else of the world is rewritten).
 * - `islesLieuxLisierePropV1` draws the prop of a wild tile that lies in the band around a zone (town to forest, quay to
 *   town); the archipelago generator asks it only where nothing else stands.
 * - `islesLieuxConformiteV1` compares the measures of the generators with the real bounds of the data.
 * Pure and deterministic.
 */
import type {IslesPropKindV1, IslesPropRulesV1} from "./islesPropsV1";

/** A real measure: its bounds and where they come from. */
export interface IslesLieuxMesureV1 { min: number; max: number; why: string }
/** Furniture of the band of wild ground around a zone. */
export interface IslesLieuxLisiereV1 {
  /** Width of the band, in tiles, beyond the reach of the zone. */
  bandTiles: number;
  /** Share of the free tiles of the band that carry a prop. */
  density: number;
  byStamp: Record<string, IslesPropKindV1[]>;
  fallback: IslesPropKindV1[];
}
/** The data file. */
export interface IslesLieuxMobilierV1 {
  tileMeters: number;
  mesures: Record<string, IslesLieuxMesureV1>;
  /** Least half-width of the carriageway of a road type, in tiles (as `roadTypes`). */
  routes: Record<string, number>;
  /** Measures of the game knowingly out of the real bounds, with the reason. */
  ecartsConnus: Record<string, string>;
  /** Roads that end at a park become its allées inside it. */
  parcs: {stamps: string[]; reachShare: number; halfWidthMeters: number; surface: string};
  nouveaux: {/** Appended to the pavement furniture of the places that have no `walk` list of their own. */ walkCommon: IslesPropKindV1[]; kerbOnly: IslesPropKindV1[]; toRoad: IslesPropKindV1[]; toWater: IslesPropKindV1[]; spacingTiles: Record<string, number>};
  ajouts: Record<string, {zone?: IslesPropKindV1[]; road?: IslesPropKindV1[]; walk?: IslesPropKindV1[]}>;
  lisiere: IslesLieuxLisiereV1;
}
/** What `islesLieuxLivingV1` reads and changes of the living world. */
interface LivingPartV1 { props?: IslesPropRulesV1; roadTypes?: Record<string, {halfWidth: number}> }
/** The allées of the parks as the generator reads them (`parkPaths` of the living world). */
export interface IslesLieuxParkPathsV1 { stamps: string[]; reachShare: number; halfTiles: number; surface: string }

/**
 * The living world with the places of the data laid over it (a copy; the source is left untouched). Furniture is
 * appended to the lists a kind of place already has: a list left out still falls back on the island.
 */
export function islesLieuxLivingV1<T>(living: T, data: IslesLieuxMobilierV1): T {
  const source = living as unknown as LivingPartV1;
  if (!source.props) return living;
  const props: IslesPropRulesV1 = {...source.props, stamps: {...source.props.stamps}, spacingTiles: {...source.props.spacingTiles, ...data.nouveaux.spacingTiles},
    fringe: data.lisiere};
  for (const [stamp, extra] of Object.entries(data.ajouts)) {
    const set = props.stamps?.[stamp];
    if (!set) continue;
    const next = {...set};
    for (const key of ["zone", "road", "walk"] as const) { const list = set[key]; if (list && extra[key]) next[key] = [...list, ...extra[key]]; }
    props.stamps![stamp] = next;
  }
  if (props.walk) props.walk = {...props.walk, props: [...props.walk.props, ...data.nouveaux.walkCommon], kerbOnly: [...props.walk.kerbOnly ?? [], ...data.nouveaux.kerbOnly]};
  if (props.facing) props.facing = {...props.facing, toRoad: [...props.facing.toRoad, ...data.nouveaux.toRoad], toWater: [...props.facing.toWater, ...data.nouveaux.toWater]};
  const roadTypes = source.roadTypes && Object.fromEntries(Object.entries(source.roadTypes).map(([name, type]) =>
    [name, data.routes[name] !== undefined && type.halfWidth < data.routes[name] ? {...type, halfWidth: data.routes[name]} : type]));
  const parkPaths: IslesLieuxParkPathsV1 = {stamps: data.parcs.stamps, reachShare: data.parcs.reachShare, halfTiles: data.parcs.halfWidthMeters / data.tileMeters, surface: data.parcs.surface};
  return {...living, props, parkPaths, ...(roadTypes ? {roadTypes} : {})} as T;
}

function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 2246822519) + Math.imul(z | 0, 3266489917) + Math.imul((seed + 7919) | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/**
 * The prop of a free wild tile at (`tx`, `tz`), or null. `fringeOf(band)` names the zone whose edge lies within `band`
 * tiles of the tile (null if none); it is asked only for the few tiles the density lets through.
 */
export function islesLieuxLisierePropV1(fringe: IslesLieuxLisiereV1 | undefined, tx: number, tz: number, seed: number,
  fringeOf: (band: number) => string | null): IslesPropKindV1 | null {
  if (!fringe || hash(tx, tz, seed) >= fringe.density) return null;
  const stamp = fringeOf(fringe.bandTiles);
  if (!stamp) return null;
  const list = fringe.byStamp[stamp] ?? fringe.fallback;
  return list.length ? list[Math.min(list.length - 1, Math.floor(hash(tz, tx, seed + 31) * list.length))] : null;
}

/** One measure of the generators against its real bounds. */
export interface IslesLieuxEcartV1 { mesure: string; valeur: number; min: number; max: number; ok: boolean; connu?: string }
/**
 * The measures of the generators (carriageways from the half-widths of the road types, in tiles, storey height of the
 * built volumes, step of the lamp posts, and any measure taken on the generated world in `measured`) set against the
 * real bounds of the data. A measure out of bounds that the data knows carries its reason in `connu`.
 */
export function islesLieuxConformiteV1(data: IslesLieuxMobilierV1, living: LivingPartV1, floorMeters: number, measured: Record<string, number> = {}): IslesLieuxEcartV1[] {
  const out: IslesLieuxEcartV1[] = [];
  const check = (mesure: string, valeur: number) => {
    const bound = data.mesures[mesure];
    if (bound) out.push({mesure, valeur, min: bound.min, max: bound.max, ok: valeur >= bound.min && valeur <= bound.max,
      ...(data.ecartsConnus?.[mesure] ? {connu: data.ecartsConnus[mesure]} : {})});
  };
  const road = (name: string) => living.roadTypes?.[name]?.halfWidth;
  for (const [name, mesure] of [["street", "rue"], ["road", "route"], ["highway", "voieRapide"]] as const) {
    const half = road(name); if (half !== undefined) check(mesure, half * 2 * data.tileMeters);
  }
  check("etage", floorMeters);
  if (living.props) check("lampadaires", living.props.lampEvery * data.tileMeters);
  for (const [mesure, valeur] of Object.entries(measured)) check(mesure, valeur);
  return out;
}
