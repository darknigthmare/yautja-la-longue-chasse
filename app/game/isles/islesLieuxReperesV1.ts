/**
 * The Isles V1 · places and cues (story ISLES-LOT-A, 15 December 2026; design decisions LD1, LD3, LD4 and LD10).
 * Data: app/game/data/islesLieuxReperesV1.json.
 *
 * - LD1 `islesLieuxRepartitionV1`: the rule of density measured on the generated world: towns on the roads or the
 *   coasts, farms isolated, forests and marshes almost empty. It reports, it does not move anything.
 * - LD3 `islesEntaillesV1` / `islesEntaillesVisiblesV1`: the old notches other hunters left near a stand or a perch
 *   (a custom of the clan of the campaign), seen only through the Bio-mask and from close.
 * - LD4 `islesInterieurGenereV1`: the inside of a building that has no hand-made one, its type drawn from the
 *   programme of its place and its layout from its seed (islesBuiltInteriorsV1.ts does the plan).
 * - LD10 `islesRepereVisibleV1`: a cue of the hunt is shown only through the Bio-mask (or while its context lasts).
 * Pure and deterministic.
 */
import type {IslesArchipelagoSourceV1} from "./islesArchipelagoGenV1";
import {islesBuiltInteriorPlaceV1, islesBuiltInteriorV1, type IslesBuiltInteriorRulesV1, type IslesBuiltInteriorV1} from "./islesBuiltInteriorsV1";
import type {IslesBuiltPlaceRulesV1} from "./islesBuiltPlacesV1";
import {islesBuiltBuildingV1, islesBuiltWeightedV1, type IslesBuiltVolumeRulesV1} from "./islesBuiltVolumesV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";

// --- LD1 · répartition -------------------------------------------------------------------------------------------------

/** Rules of the density (`repartition` of the data file). */
export interface IslesLieuxRepartitionRulesV1 {
  bourgs: {stamps: string[]; coteMaxMetres: number; routesMin: number; why?: string};
  fermes: {stamps: string[]; isoleMinMetres: number; habites: string[]; why?: string};
  nature: {biomes: string[]; wildDensityMax: number; why?: string};
}
/** One measure of the rule: the zone (or island for `nature`), what was measured and whether it holds. */
export interface IslesLieuxRepartitionEcartV1 { regle: "bourg" | "ferme" | "nature"; id: string; mesure: string; ok: boolean }

type Pt = [number, number];
const segmentDistance = (p: Pt, a: Pt, b: Pt): number => {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
};
const outlineDistance = (p: Pt, outline: Pt[]): number => {
  let best = Infinity;
  for (let i = 0; i < outline.length; i++) best = Math.min(best, segmentDistance(p, outline[i], outline[(i + 1) % outline.length]));
  return best;
};

type RepartitionSource = Pick<IslesArchipelagoSourceV1, "scale"> & {
  islands: {id: string; biome: string; outline: Pt[]; parts?: Pt[][]; zones: {id: string; at: Pt; stamp: string}[]}[];
};

/**
 * The rule of density of LD1, measured. `roads` are those of the generated network (`world.roads()`), `props` the prop
 * sets of the islands (`living.props.islands`, for their `wildDensity`). Every town, farm and island of nature gets one
 * line; `ok` false is a gap.
 */
export function islesLieuxRepartitionV1(rules: IslesLieuxRepartitionRulesV1, source: RepartitionSource,
  roads: readonly {from?: string; to?: string}[], props: Record<string, {wildDensity?: number} | undefined>): IslesLieuxRepartitionEcartV1[] {
  const k = source.scale * 1000, out: IslesLieuxRepartitionEcartV1[] = [], ends = new Map<string, number>();
  for (const road of roads) for (const end of [road.from, road.to]) if (end) ends.set(end, (ends.get(end) ?? 0) + 1);
  for (const island of source.islands) {
    const coasts = [island.outline, ...(island.parts ?? [])];
    for (const zone of island.zones) {
      if (rules.bourgs.stamps.includes(zone.stamp)) {
        const cote = Math.min(...coasts.map(outline => outlineDistance(zone.at, outline))) * k, routes = ends.get(zone.id) ?? 0;
        out.push({regle: "bourg", id: zone.id, mesure: Math.round(cote) + " m du rivage, " + routes + " route(s)",
          ok: routes >= rules.bourgs.routesMin || cote <= rules.bourgs.coteMaxMetres});
      }
      if (rules.fermes.stamps.includes(zone.stamp)) {
        let voisin = Infinity;
        for (const other of island.zones) if (other !== zone && rules.fermes.habites.includes(other.stamp))
          voisin = Math.min(voisin, Math.hypot(other.at[0] - zone.at[0], other.at[1] - zone.at[1]) * k);
        out.push({regle: "ferme", id: zone.id, mesure: (Number.isFinite(voisin) ? Math.round(voisin) + " m" : "aucun") + " du lieu habité le plus proche",
          ok: voisin >= rules.fermes.isoleMinMetres});
      }
    }
    if (rules.nature.biomes.includes(island.biome)) {
      const density = props[island.id]?.wildDensity ?? 0;
      out.push({regle: "nature", id: island.id, mesure: "objets épars " + density, ok: density <= rules.nature.wildDensityMax});
    }
  }
  return out;
}

// --- LD3 · entailles d'affût ---------------------------------------------------------------------------------------------

/** Rules of the notches (`entailles` of the data file). */
export interface IslesEntaillesRulesV1 {
  coutume: string; parAffut: number; distanceMetres: [number, number]; hauteurMetres: [number, number];
  traits: number; traitMetres: [number, number]; ecartMetres: number; ageAns: [number, number];
  porteeMetres: number; visions: string[]; couleurs: string[]; supports: string[]; why?: string;
}
/** A stand the notches lead to: a perch or a hunting ground; `stamp` is the kind of its place (null in the wild). */
export interface IslesAffutV1 { id: string; x: number; z: number; stamp?: string | null }
/** One mark: where it is cut, how high, turned toward its stand (`yaw`, 0 toward +z), its strokes and its age in years.
 * A stroke lies `offset` metres along the yaw from the centre of the mark; the longest is the nearest to the stand. */
export interface IslesEntailleV1 {
  id: string; affut: string; x: number; z: number; hauteur: number; yaw: number; age: number;
  traits: {offset: number; longueur: number}[];
}

function hashText(text: string, seed: number): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
const lerp = (range: [number, number], r: number): number => range[0] + (range[1] - range[0]) * r;

/**
 * The notches around a stand, drawn from its id and the seed. `fits(x, z)` may refuse a spot (no tree or rock there):
 * eight bearings are tried for each mark, then the first is kept. None near a place of children (`interdits`).
 */
export function islesEntaillesV1(rules: IslesEntaillesRulesV1, affut: IslesAffutV1, seed: number, interdits: readonly string[],
  fits?: (x: number, z: number) => boolean, allowed?: (x: number, z: number) => boolean): IslesEntailleV1[] {
  if (affut.stamp && interdits.includes(affut.stamp)) return [];
  const marks: IslesEntailleV1[] = [];
  for (let n = 0; n < rules.parAffut; n++) {
    const key = affut.id + ":" + n, distance = lerp(rules.distanceMetres, hashText(key + ":d", seed));
    const first = hashText(key + ":a", seed) + n / rules.parAffut;
    const at = (attempt: number): Pt => { const angle = (first + attempt / 8) * Math.PI * 2; return [affut.x + Math.sin(angle) * distance, affut.z + Math.cos(angle) * distance]; };
    let [x, z] = at(0), found = !fits;
    if (fits) for (let attempt = 0; attempt < 8; attempt++) { const [tx, tz] = at(attempt); if (fits(tx, tz)) { x = tx; z = tz; found = true; break; } }
    // ISLES-LOT-Q: without a support, the notch still never lands on forbidden ground (a street, a rail, a building);
    // when no direction is allowed, this notch is not carved.
    if (!found && allowed) {
      let ok = false;
      for (let attempt = 0; attempt < 8 && !ok; attempt++) { const [tx, tz] = at(attempt); if (allowed(tx, tz)) { x = tx; z = tz; ok = true; } }
      if (!ok) continue;
    }
    const yaw = Math.atan2(affut.x - x, affut.z - z), traits: IslesEntailleV1["traits"] = [];
    for (let i = 0; i < rules.traits; i++) {
      // The strokes grow toward the stand: the last one, nearest to it, is the longest.
      const share = rules.traits > 1 ? i / (rules.traits - 1) : 1;
      traits.push({offset: (i - (rules.traits - 1) / 2) * rules.ecartMetres, longueur: lerp(rules.traitMetres, share * 0.8 + 0.2 * hashText(key + ":t" + i, seed) * share)});
    }
    marks.push({id: "entaille:" + key, affut: affut.id, x, z, yaw, hauteur: lerp(rules.hauteurMetres, hashText(key + ":h", seed)),
      age: Math.round(lerp(rules.ageAns, hashText(key + ":g", seed))), traits});
  }
  return marks;
}

/** The marks seen now: only with the Bio-mask worn, in one of its visions, and within `porteeMetres` of the hunter. */
export function islesEntaillesVisiblesV1(rules: IslesEntaillesRulesV1, marks: readonly IslesEntailleV1[],
  ctx: {maskWorn: boolean; vision: string; x: number; z: number}): IslesEntailleV1[] {
  if (!ctx.maskWorn || !rules.visions.includes(ctx.vision)) return [];
  return marks.filter(mark => Math.hypot(mark.x - ctx.x, mark.z - ctx.z) <= rules.porteeMetres);
}

/** Colour of a mark: fresh notches are paler, old ones darker (`couleurs` from fresh to old). */
export function islesEntailleCouleurV1(rules: IslesEntaillesRulesV1, mark: IslesEntailleV1): string {
  const share = (mark.age - rules.ageAns[0]) / Math.max(1, rules.ageAns[1] - rules.ageAns[0]);
  return rules.couleurs[Math.min(rules.couleurs.length - 1, Math.floor(share * rules.couleurs.length))] ?? "#cccccc";
}

/** The hunting grounds of the archipelago (islesTerrainPlacesV1.ts) as stands, with the kind of their place. */
export function islesAffutsDeChasseV1(grounds: readonly {id: string; x: number; z: number; zoneId: string}[], stampOf: (zoneId: string) => string | null): IslesAffutV1[] {
  return grounds.map(ground => ({id: ground.id, x: ground.x, z: ground.z, stamp: stampOf(ground.zoneId)}));
}

// --- LD4 · intérieurs générés ---------------------------------------------------------------------------------------------

/** Rules of the generated insides (`interieurs` of the data file). */
export interface IslesInterieursGenresRulesV1 { horsLieu: string[]; faitsMain?: string; why?: string }
/** A building of the world: the kind of its place (null in the wild), its door tile, the seed of the world, and the id of
 * its hand-made inside when it has one. */
export interface IslesInterieurDemandeV1 { stamp: string | null; tx: number; tz: number; seed: number; faitMain?: string | null }
export type IslesInterieurGenereV1 = {faitMain: string} | {type: string; seed: number; plan: IslesBuiltInteriorV1};

function tileSeed(tx: number, tz: number, seed: number): number {
  let h = (Math.imul(tx | 0, 73856093) ^ Math.imul(tz | 0, 19349663) ^ Math.imul((seed + 7919) | 0, 83492791)) | 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) | 0;
}

/**
 * The inside of a building. A hand-made one is kept as it is (`{faitMain}`); otherwise the type comes from the programme
 * of its place, weighted by the most of each type it may hold (a village is mostly houses), and the plan from the seed of
 * its door tile: the same world gives the same inside, another seed another layout.
 */
export function islesInterieurGenereV1(rules: IslesInterieursGenresRulesV1, interiors: IslesBuiltInteriorRulesV1, volumes: IslesBuiltVolumeRulesV1,
  places: IslesBuiltPlaceRulesV1, demande: IslesInterieurDemandeV1): IslesInterieurGenereV1 {
  if (demande.faitMain) return {faitMain: demande.faitMain};
  const seed = tileSeed(demande.tx, demande.tz, demande.seed), weights: Record<string, number> = {};
  const place = demande.stamp ? places.places[demande.stamp] : undefined;
  for (const item of place?.buildings ?? []) if (interiors.types[item.type] && volumes.types[item.type]) weights[item.type] = (weights[item.type] ?? 0) + Math.max(1, item.count[1]);
  if (!Object.keys(weights).length) for (const type of rules.horsLieu) if (interiors.types[type] && volumes.types[type]) weights[type] = 1;
  const type = islesBuiltWeightedV1(weights, ((seed >>> 0) % 1000003) / 1000003);
  const building = islesBuiltBuildingV1(volumes, type, {x: 0, z: 0, yaw: 0, seed});
  return {type, seed, plan: islesBuiltInteriorV1(interiors, building)};
}

/** The generated inside as a place of kind "interior" (id `interieur-genere:tx:tz`), ready for the registry of places. */
export function islesInterieurPlaceGenereV1(rules: IslesInterieursGenresRulesV1, interiors: IslesBuiltInteriorRulesV1, volumes: IslesBuiltVolumeRulesV1,
  places: IslesBuiltPlaceRulesV1, demande: Omit<IslesInterieurDemandeV1, "faitMain">, site: {island: string; zone: string; offset: [number, number]}): IslesUndergroundPlaceV1 {
  const generated = islesInterieurGenereV1(rules, interiors, volumes, places, demande) as {type: string; seed: number};
  const building = islesBuiltBuildingV1(volumes, generated.type, {x: 0, z: 0, yaw: 0, seed: generated.seed});
  return islesBuiltInteriorPlaceV1(interiors, building, {id: "interieur-genere:" + demande.tx + ":" + demande.tz, ...site});
}

/** A zone of the archipelago as the wiring of the generated insides reads it (islesArchipelagoV1.json). */
export interface IslesInterieurZoneV1 { id: string; island: string; stamp: string; at: [number, number] }

/**
 * LD4 wired (ISLES-LOT-Q): one generated inside per zone whose place holds buildings and that has no hand-made way in
 * (`handMade`: zones that already lead to a hand-made inside keep it). The key of the building is the anchor of its zone
 * (thousandths of a kilometre), so the same world gives the same insides; the door is set on the real map afterwards
 * (islesPorteInterieurGenereV1), the offset stays [0, 0] until then.
 */
export function islesInterieursGenresDuMondeV1(rules: IslesInterieursGenresRulesV1, interiors: IslesBuiltInteriorRulesV1, volumes: IslesBuiltVolumeRulesV1,
  places: IslesBuiltPlaceRulesV1, zones: readonly IslesInterieurZoneV1[], handMade: ReadonlySet<string>, seed: number): IslesUndergroundPlaceV1[] {
  return zones.flatMap(zone => {
    const place = places.places[zone.stamp];
    if (handMade.has(zone.id) || !place?.buildings.some(item => interiors.types[item.type] && volumes.types[item.type])) return [];
    const tx = Math.round(zone.at[0] * 1000), tz = Math.round(zone.at[1] * 1000);
    return [islesInterieurPlaceGenereV1(rules, interiors, volumes, places, {stamp: zone.stamp, tx, tz, seed}, {island: zone.island, zone: zone.id, offset: [0, 0]})];
  });
}

/** The door of a generated inside: the walkable tile nearest to (tx, tz), within `radius`, that touches a building
 * (a tile of `isBuilding` beside it); null when there is none. Rings outwards, so the nearest door wins. */
export function islesPorteInterieurGenereV1(isWalkable: (tx: number, tz: number) => boolean, isBuilding: (tx: number, tz: number) => boolean,
  tx: number, tz: number, radius: number): [number, number] | null {
  for (let r = 0; r <= radius; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const x = tx + dx, z = tz + dz;
    if (isWalkable(x, z) && (isBuilding(x + 1, z) || isBuilding(x - 1, z) || isBuilding(x, z + 1) || isBuilding(x, z - 1))) return [x, z];
  }
  return null;
}

// --- LD10 · repères contextuels -------------------------------------------------------------------------------------------

/** When a cue shows: through the Bio-mask within `porteeMetres`, or (`bioMask` false) only while its `contexte` lasts. */
export interface IslesRepereRegleV1 { bioMask: boolean; porteeMetres: number | null; contexte?: string; why?: string }
export interface IslesReperesV1 { visionsBioMask: string[]; reperes: {regles: Record<string, IslesRepereRegleV1>} }

/** Whether a cue of kind `kind` shows now. An unknown kind never shows: there is no permanent marker. */
export function islesRepereVisibleV1(data: IslesReperesV1, kind: string, ctx: {maskWorn: boolean; vision: string; distance: number}): boolean {
  const rule = data.reperes.regles[kind];
  if (!rule) return false;
  if (rule.porteeMetres !== null && ctx.distance > rule.porteeMetres) return false;
  return rule.bioMask ? ctx.maskWorn && data.visionsBioMask.includes(ctx.vision) : true;
}
