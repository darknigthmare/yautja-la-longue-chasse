/**
 * The Isles V1 · places and world (story ISLES-LIEUX-MONDE, 15 December 2026), after ISLES-LIEUX-MOBILIER. Data:
 * app/game/data/islesLieuxMondeV1.json.
 *
 * - `islesLieuxMondeLivingV1` lays the data over the living world: the furniture of an island that had none, the places
 *   whose yard is a marked car park, and the rules the archipelago generator reads under `monde` (shoulders of the rural
 *   roads, central square of the towns, edges between two kinds of zone, dunes between beach and forest).
 * - `islesLieuxMondePlaceTileV1` draws one tile of the central square of a town.
 * - `islesLieuxMondeLisiereV1` tells what stands on a wild tile at the edge of a zone, from the pair of the zone and what
 *   lies beyond it (another kind of zone, forest, open land or beach).
 * Pure and deterministic.
 */
import {ISLES_CAR_PARK_ROWS_V1, type IslesPropKindV1, type IslesPropRulesV1, type IslesPropSetV1} from "./islesPropsV1";

/** A real measure: its bounds and where they come from. */
export interface IslesLieuxMondeMesureV1 { min: number; max: number; why: string }
/**
 * The carriageway of a road type out of the places: its half-width in tiles inside the platform of the road (`roadTypes`,
 * left as it is), then `accotement` tiles of shoulder of `sol`; the rest of the platform is a verge of `berme` (or of the
 * ground of the land). On snow and sand both stay snow and sand.
 */
export interface IslesLieuxMondeChausseeV1 {
  demiLargeur: number; accotement: number; sol: string;
  /** Ground of the verge, beyond the shoulder (the land's own when left out). */
  berme?: string;
  /** Shoulder and verge on snow and on sand. */
  surNeige?: string; surSable?: string;
  /** Biomes where the road keeps its whole platform: a causeway through a marsh or a mangrove. */
  biomesSans?: string[];
  why?: string;
}
/** Look of a central square. */
export interface IslesLieuxMondePlaceStyleV1 {
  /** Pavement around the square, in tiles. */
  bordure: number;
  /** Ground of the lawns (sand on a western town). */
  pelouse: string;
  /** Width of the two allées that cross the square, in tiles. */
  allee: number;
  /** A tree every `arbresPas` tiles on the lawns (0: none). */
  arbresPas: number;
  /** Prop at the middle of the square, and the piece (monument, bandstand, fountain) in the middle of one lawn. */
  centre: IslesPropKindV1; kiosque: IslesPropKindV1;
  /** Share of the lawn left to the bushes (an abandoned town). */
  buissons: number;
  bordureProps: IslesPropKindV1[]; bordurePas: number;
  alleeProps: IslesPropKindV1[]; alleePas: number;
  pelouseProps: IslesPropKindV1[]; pelouseDensite: number;
  why?: string;
}
export interface IslesLieuxMondePlacesV1 {
  /** Cells of the town grid on each side of the square. */
  cellules: number;
  /** Zones that have a square: the first cell [east, south] from the anchor, the style, and optionally their own size. */
  zones: Record<string, {cellule: [number, number]; style: string; cellules?: number; why?: string}>;
  /** Towns without a square, with the reason. */
  sansPlace: Record<string, string>;
  styles: Record<string, IslesLieuxMondePlaceStyleV1>;
}
/** The edge between a zone and what lies beyond it. Rings are counted in tiles from the edge of the zone (1 is the first). */
export interface IslesLieuxMondePaireV1 {
  /** Ground of the rings up to `solTuiles`, where no tree grows. */
  sol?: string; solTuiles?: number;
  /** A line of props on ring `ligneA`, one tile in `lignePas`, turned along the edge. */
  ligne?: IslesPropKindV1; ligneA?: number; lignePas?: number;
  /** A line of trees on ring `arbresA`, with this density. */
  arbresA?: number; arbresDensite?: number;
  why?: string;
}
export interface IslesLieuxMondeLisieresV1 {
  /** Width of the band of edge, in tiles beyond the zone. */
  bandeTuiles: number;
  /** Another zone whose edge is this close stands in front: the pair is that of the two zones. */
  rencontreTuiles: number;
  /** Share of trees of the land from which it reads as forest. */
  foretMin: number;
  /** Tiles from the shore that read as beach. */
  plageTuiles: number;
  /** Islands left without these edges, with the reason. */
  ilesSans?: Record<string, string>;
  /** Class of each kind of zone. */
  classes: Record<string, string[]>;
  /** Rules by pair « class of the zone>class in front », with `*` for any. */
  paires: Record<string, IslesLieuxMondePaireV1>;
}
/** Dunes between the beach and a land of trees. */
export interface IslesLieuxMondeRivageV1 { plageTuiles: number; dunesTuiles: number; sol: string; buissons: number; reliefMax: number; why?: string }
/**
 * Layout of a marked car park (mark 5), repeated every `rangees` tiles from north to south (ISLES-FINITIONS-MONDE). A bay is
 * one tile wide; it is painted from the middle of the row before `voitureRang` to the middle of the row after it, where the
 * vehicle stands. Lamps stand on `lampeRang`; `planteRang` is a planted strip with one of `plantes` every `plantePas` tiles.
 */
export interface IslesLieuxMondeParkingPlanV1 {
  rangees: number; voitureRang: number; lampeRang: number;
  planteRang?: number; plantePas?: number; plantes?: IslesPropKindV1[];
  /** Share of the bays with a vehicle in them. */
  occupation: number;
  why?: string;
}
/** What a row of a car park is: the end of a bay (painted half), the row of the vehicles, the aisle, its lamps or the planted strip. */
export type IslesLieuxMondeParkingRoleV1 = "bout" | "voiture" | "allee" | "lampe" | "plante";
/** The layout of the car parks before ISLES-FINITIONS-MONDE (ISLES-VIE-B): rows of four tiles, 16 m² a bay. Kept for a world
 * built without the data of the places and the world. */
export const ISLES_LIEUX_MONDE_PARKING_LEGACY_V1: IslesLieuxMondeParkingPlanV1 = {rangees: ISLES_CAR_PARK_ROWS_V1, voitureRang: 1, lampeRang: ISLES_CAR_PARK_ROWS_V1 - 1, occupation: 0.55};
/** Road vehicles: which road type each transport follows and how close its side may come to the edge of the carriageway. */
export interface IslesLieuxMondeVehiculesV1 { margeBord: number; chaussee: Record<string, string>; defaut: string; why?: string }
/** The rules the archipelago generator reads (`monde` of the living world). */
export interface IslesLieuxMondeRulesV1 {
  tileMeters: number;
  chaussees: Record<string, IslesLieuxMondeChausseeV1>;
  places: IslesLieuxMondePlacesV1;
  lisieres: IslesLieuxMondeLisieresV1;
  rivages: Record<string, IslesLieuxMondeRivageV1>;
  /** Layout of the marked car parks (the legacy one when left out). */
  parkingPlan?: IslesLieuxMondeParkingPlanV1;
}
/** The data file. */
export interface IslesLieuxMondeV1 extends IslesLieuxMondeRulesV1 {
  mesures: Record<string, IslesLieuxMondeMesureV1>;
  iles: Record<string, IslesPropSetV1 & {why?: string}>;
  parkings: {stamps: string[]; plan?: IslesLieuxMondeParkingPlanV1; why?: string};
  vehicules?: IslesLieuxMondeVehiculesV1;
}

/**
 * The living world with the data laid over it (a copy; the source is left untouched): the islands of `iles` get their
 * furniture (an island already listed keeps its own), the places of `parkings` join the marked car parks, and the
 * generator finds its rules under `monde`.
 */
export function islesLieuxMondeLivingV1<T>(living: T, data: IslesLieuxMondeV1): T {
  const source = living as unknown as {props?: IslesPropRulesV1};
  const monde: IslesLieuxMondeRulesV1 = {tileMeters: data.tileMeters, chaussees: data.chaussees, places: data.places, lisieres: data.lisieres, rivages: data.rivages,
    ...(data.parkings.plan ? {parkingPlan: data.parkings.plan} : {})};
  if (!source.props) return {...living, monde} as T;
  const islands = {...source.props.islands};
  for (const [id, set] of Object.entries(data.iles)) {
    if (islands[id]) continue;
    const {zone, road, wild, wildDensity, ownOnly} = set;
    islands[id] = {zone, ...(road ? {road} : {}), ...(wild ? {wild} : {}), ...(wildDensity !== undefined ? {wildDensity} : {}), ...(ownOnly ? {ownOnly} : {})};
  }
  const carParkStamps = [...new Set([...source.props.carParkStamps ?? [], ...data.parkings.stamps])];
  return {...living, monde, props: {...source.props, islands, carParkStamps}} as T;
}

function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 2654435761) + Math.imul(z | 0, 2246822519) + Math.imul((seed + 4099) | 0, 3266489917)) | 0;
  h = Math.imul(h ^ (h >>> 15), 668265263);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
const pick = <T>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

/** One tile of a central square: its ground, whether it is pavement, and what stands on it. */
export interface IslesLieuxMondePlaceTileV1 { kind: "road" | "grass" | "sand" | "bush" | "tree" | string; pave?: boolean; prop?: IslesPropKindV1 }

/**
 * Tile (`lx`, `lz`) of a square of `side` tiles (0 to side - 1 on each axis): a pavement all round, two allées that cross
 * at a paved middle where the centrepiece stands, lawns with their trees, a monument on one lawn, benches and stalls along the ways.
 */
export function islesLieuxMondePlaceTileV1(style: IslesLieuxMondePlaceStyleV1, side: number, lx: number, lz: number, seed: number): IslesLieuxMondePlaceTileV1 {
  const last = side - 1, c = last / 2, ax = Math.abs(lx - c), az = Math.abs(lz - c);
  const d = Math.min(lx, lz, last - lx, last - lz), mid = Math.floor(c);
  if (d < style.bordure) {
    // Benches, lamp posts and bins on the inner line of the pavement, at a steady step along each side, clear of the corners.
    const along = lz === d || lz === last - d ? lx : lz;
    const step = style.bordurePas, inCorner = along < style.bordure + 1 || along > last - style.bordure - 1;
    const onAllee = Math.abs(along - c) < style.allee / 2 + 1;
    if (d === style.bordure - 1 && !inCorner && !onAllee && along % step === Math.floor(step / 2)) return {kind: "road", pave: true, prop: pick(style.bordureProps, Math.floor(along / step) % style.bordureProps.length / style.bordureProps.length)};
    return {kind: "road", pave: true};
  }
  const half = style.allee / 2;
  if (Math.max(ax, az) <= 3 || ax < half || az < half) {
    return lx === mid && lz === mid ? {kind: "road", pave: true, prop: style.centre} : {kind: "road", pave: true};
  }
  const lawn = style.pelouse;
  // Along the allées, on the first tile of lawn: stalls, benches, flower beds.
  const alongAllee = ax < half + 1 ? lz : az < half + 1 ? lx : -1;
  if (alongAllee >= 0 && Math.max(ax, az) > 5 && alongAllee % style.alleePas === 0) return {kind: lawn, prop: pick(style.alleeProps, hash(lx, lz, seed + 3))};
  // The piece of the lawns stands in the middle of the north-west one.
  const quarter = Math.floor((style.bordure + mid - half) / 2);
  if (lx === quarter && lz === quarter) return {kind: lawn, prop: style.kiosque};
  if (Math.abs(lx - quarter) <= 1 && Math.abs(lz - quarter) <= 1) return {kind: lawn};
  if (style.arbresPas > 0 && lx % style.arbresPas === 2 && lz % style.arbresPas === 2 && ax >= half + 2 && az >= half + 2 && d > style.bordure) return {kind: "tree"};
  const r = hash(lx, lz, seed);
  if (r < style.buissons) return {kind: "bush"};
  if (r < style.buissons + style.pelouseDensite) return {kind: lawn, prop: pick(style.pelouseProps, hash(lz, lx, seed + 5))};
  return {kind: lawn};
}

/** Class of a kind of zone (`lisieres.classes`), or the kind itself when no class lists it. */
export function islesLieuxMondeClasseV1(rules: IslesLieuxMondeLisieresV1, stamp: string): string {
  for (const [name, stamps] of Object.entries(rules.classes)) if (stamps.includes(stamp)) return name;
  return stamp;
}
/** Rule of the edge between a zone of class `a` and what lies beyond (`b`): the pair, then `a>*`, `*>b` and `*>*`. */
export function islesLieuxMondePaireV1(rules: IslesLieuxMondeLisieresV1, a: string, b: string): IslesLieuxMondePaireV1 | null {
  return rules.paires[a + ">" + b] ?? rules.paires[a + ">*"] ?? rules.paires["*>" + b] ?? rules.paires["*>*"] ?? null;
}

/** What the edge puts on a wild tile: a ground (and no tree), a prop of its line, or a tree of its tree line. */
export interface IslesLieuxMondeEdgeTileV1 { sol?: string; prop?: IslesPropKindV1; arbre?: boolean }
/**
 * The wild tile (`tx`, `tz`) lies `beyond` tiles past the edge of a zone of kind `stamp`; `front` is the class of what
 * lies beyond it (the class of another zone within `rencontreTuiles`, or `foret`, `ouvert`, `plage`). Null when the
 * edge leaves the tile to the land.
 */
export function islesLieuxMondeLisiereV1(rules: IslesLieuxMondeLisieresV1, stamp: string, front: string, beyond: number, tx: number, tz: number, seed: number): IslesLieuxMondeEdgeTileV1 | null {
  if (!(beyond > 0) || beyond > rules.bandeTuiles) return null;
  const rule = islesLieuxMondePaireV1(rules, islesLieuxMondeClasseV1(rules, stamp), front);
  if (!rule) return null;
  const ring = Math.ceil(beyond);
  if (rule.ligne && ring === rule.ligneA && ((tx + tz) % (rule.lignePas ?? 1) + (rule.lignePas ?? 1)) % (rule.lignePas ?? 1) === 0) return {sol: rule.sol, prop: rule.ligne};
  if (rule.arbresA && ring === rule.arbresA && hash(tx, tz, seed + 11) < (rule.arbresDensite ?? 1)) return {arbre: true};
  if (rule.sol && ring <= (rule.solTuiles ?? 0)) return {sol: rule.sol};
  return null;
}

/** Row `tz` of a car park laid out by `plan`: its index in the module and what it is (ISLES-FINITIONS-MONDE). Shared by the
 * generator (where vehicles, lamps and plants stand) and the scene (the painted bays). */
export function islesLieuxMondeParkingRowV1(plan: IslesLieuxMondeParkingPlanV1, tz: number): {rang: number; role: IslesLieuxMondeParkingRoleV1} {
  const n = Math.max(3, Math.floor(plan.rangees)), rang = ((tz % n) + n) % n, car = plan.voitureRang;
  const role: IslesLieuxMondeParkingRoleV1 = rang === car ? "voiture" : rang === car - 1 || rang === car + 1 ? "bout"
    : rang === plan.planteRang ? "plante" : rang === plan.lampeRang ? "lampe" : "allee";
  return {rang, role};
}

/** Square metres of yard per bay of a plan, aisles and planted strip included (one bay per tile of the row of the vehicles). */
export function islesLieuxMondeParkingAreaV1(plan: IslesLieuxMondeParkingPlanV1, tileMeters: number): number {
  return plan.rangees * tileMeters * tileMeters;
}

/** The plant of the planted strip of a car park on column `tx`, or null between two plants. */
export function islesLieuxMondeParkingPlantV1(plan: IslesLieuxMondeParkingPlanV1, tx: number, tz: number): IslesPropKindV1 | null {
  const step = plan.plantePas ?? 0, list = plan.plantes ?? [];
  if (!(step > 0) || !list.length || ((tx % step) + step) % step !== 0) return null;
  return list[(((Math.floor(tx / step) + Math.floor(tz / plan.rangees)) % list.length) + list.length) % list.length];
}

/**
 * How far right of the middle of its road each road transport rides (metres, by kind): the middle of its half of the
 * carriageway, but never so far that its side passes the edge of the carriageway less `margeBord`. `transports` gives the
 * width of each kind; a kind with no carriageway in the data is left out (the default of islesTransportV1 applies).
 */
export function islesLieuxMondeKeepRightV1(data: Pick<IslesLieuxMondeV1, "tileMeters" | "chaussees" | "vehicules">,
  transports: Record<string, {class: string; width?: number}>): Record<string, number> {
  const out: Record<string, number> = {}, v = data.vehicules;
  if (!v) return out;
  for (const [kind, spec] of Object.entries(transports)) {
    if (spec.class !== "route") continue;
    const road = data.chaussees[v.chaussee[kind] ?? v.defaut];
    if (!road) continue;
    const half = road.demiLargeur * data.tileMeters, width = spec.width ?? 2;
    out[kind] = Math.round(Math.max(0, Math.min(half / 2, half - width / 2 - v.margeBord)) * 1000) / 1000;
  }
  return out;
}
