/**
 * The Isles · lot AE, the level-design grid in play (app/game/data/islesLevelDesignPlayV1.json).
 *
 * Lot AC wrote, for each of the fifteen islands, the grid the Yautja_Base bible asks of a hunting ground (perches,
 * traversals, alarm points, objectives, extraction; islesLevelDesignV1). Its entries were data only. This module gives
 * them a place in the world and an effect, each through a system the game already has:
 *
 * - a perch (« l’embuscade se tend d’en haut ») is an ambush state: people see the hunter from less far and the first
 *   strike from it is stronger. The sight goes through a traversal corridor (islesTraverseeV1), the strike through the
 *   damage and the « unseen » honour of islesPeopleV1. Never underground;
 * - an alarm point raises the island alert one step more when the hunter is seen within its radius: the caller applies
 *   the level with islesPeopleTrespassV1 (five levels). A sabotage of the cordon at the same place silences it;
 * - a written traversal is a quiet route: its factors are a corridor of islesTraverseeV1 (pace, sight, noise, scent);
 * - an extraction point names the travel that exists there: a lair, a transport point of the suite, or the hunter's
 *   ship (islesHunterTravelV1) with its own rules.
 *
 * Pure and deterministic: the terrain, the clock and every data file are given by the caller. The host that holds the
 * state for IslesModeV1 is islesLevelDesignPlayHostV1.
 */
import type {IslesLevelDesignEntryV1, IslesLevelDesignInputsV1, IslesLevelDesignIslandV1, IslesLevelDesignRulesV1} from "./islesLevelDesignV1";
import {islesLevelDesignIslandsV1, islesLevelDesignIslandV1, islesLevelDesignZonesV1} from "./islesLevelDesignV1";
import type {IslesTraverseeCouloirSpecV1, IslesTraverseeHereV1} from "./islesTraverseeV1";

/** Factors of a written traversal type: a corridor spec of islesTraverseeV1, and when it holds (`sol`: on foot; `perche`:
 * standing high; `nage`: swimming; `aucun`: never, the type is played elsewhere). */
export interface IslesLevelDesignPlayTypeV1 extends IslesTraverseeCouloirSpecV1 { etat: "sol" | "perche" | "nage" | "aucun" }

/** The data file. */
export interface IslesLevelDesignPlayRulesV1 {
  version: number; tileMeters: number;
  /** Lot AN: the lands beyond the fifteen islands whose grid is placed in play. `roles`: roles of the zones of
   * islesBibleWorldV1.json (`islet`) whose land is added, in the order of the data. Absent: the fifteen islands only. */
  ilots?: {roles: string[]; why?: string};
  perchoir: {
    /** Radius of a perch that is a point; of a perch known only by the anchor of its zone. */
    rayonMetres: number; rayonZoneMetres: number;
    /** Margin around the footprint of a place of the world. */
    margeMetres: number;
    /** Lot AK: perch id → footprint in metres (`taille`: width on x, depth on z) of what is really built there, when the
     * plan draws the place smaller (a marker). Replaces the shape of the place; the margin is added. Absent: no footprint. */
    emprises?: Record<string, {taille: number[]; why: string}>;
    /** Rings around the hunter where the lowest ground is read (metres). */
    piedMetres: number[];
    /** Share of the written height the hunter must stand at. */
    partHauteur: number;
    /** Whether a perch holds underground (the bible says no). */
    sousTerre: boolean;
    /** Factor on the distance people see the hunter from. */
    vue: number;
    /** Range of the Bio-mask reading of states from a perch. */
    lecture: {baseMetres: number; parMetre: number; maxMetres: number};
    /** First strike: damage factor, counted unseen, seconds it holds after leaving the perch, seconds before the next. */
    /** `vueAuDepart` (lot AI): once the perch is left, the sight of the victim is the one of the last step spent on the perch (the host keeps it). */
    frappe: {degats: number; sansTemoin: boolean; delaiSecondes: number; rearmeSecondes: number; vueAuDepart?: boolean};
  };
  alarme: {
    rayonMetres: number; rayonZoneMetres: number;
    /** Distance from which the Bio-mask warns. */
    avertirMetres: number;
    /** Levels added per trigger; seconds between two triggers of one point. */
    cran: number; delaiSecondes: number;
    /** By origin of the grid entry: whether this module plays it, and whether only at night. */
    origines: Record<string, {joue: boolean; nuitSeulement: boolean}>;
    /** Levels added by a given alarm, when not `cran`. */
    crans: Record<string, number>;
    /** Alarm id → sabotage of the cordon (islesCordonV1) that silences it. */
    sabotages: Record<string, string>;
  };
  traversee: {
    demiLargeurMetres: number; rayonZoneMetres: number;
    /** Corridors the terrain already plays (islesTraverseeV1): never played twice. */
    existants: string[];
    types: Record<string, IslesLevelDesignPlayTypeV1>;
  };
  extraction: {rayonMetres: number; rayonZoneMetres: number; /** Key label and command of the ship call. */ touche: string; commande: string;
    /** Lot AK: what the extraction line says of a ship that is called, landed or flying (`{secondes}`, `{metres}`, `{touche}`,
     * `{repaire}` are filled in), and the line of the log when the key cannot choose among several lairs. */
    vaisseau: {appele: string; poseUn: string; posePlusieurs: string; poseLoin: string; vol: string; journalPlusieurs: string}};
}

/**
 * Lot AK: the hunter's ship as the extraction line and the ship key read it (islesHunterTravelV1 through the mode).
 * `secondes`: game seconds left in the phase; `metres`: distance from the hunter to the landed ship (null when it is not
 * landed); `aPorteeMetres`: the boarding reach (`call.boardMeters`); `destinations`: lairs the ship can fly to now.
 */
export interface IslesLevelDesignPlayShipV1 {
  phase: "idle" | "called" | "landed" | "flying"; secondes: number; metres: number | null; aPorteeMetres: number;
  destinations: readonly {id: string; name: string}[];
}

/** A zone anchor of the generated world. */
export interface IslesLevelDesignPlaySiteV1 { id: string; x: number; z: number }
/** A place of the Bible world as laid on the ground: offset from the anchor of its zone, footprint in metres. */
export interface IslesLevelDesignPlayPlaceV1 { id: string; at?: number[]; size?: number[]; h?: number; point?: string; shape?: string }
/** What the geometry needs beyond the inputs of the grid. */
export interface IslesLevelDesignPlayWorldV1 {
  sites: readonly IslesLevelDesignPlaySiteV1[];
  /** `zones` of islesBibleWorldV1.json. */
  places: Record<string, {places: IslesLevelDesignPlayPlaceV1[]}>;
  /** Lairs and rules of the ship (islesHunterTravelV1.json). */
  travel: {forbiddenIslands: string[]; lairs: {id: string; island: string; zone: string; name: string; ship: boolean}[]; call: {maxAlert: number; boardMeters: number}};
}

/** Where an entry stands. `forme`: a disc (`rayon`), a rectangle (`demi`: half sizes) or a line of points (`ligne`, `rayon`
 * as half width). `precis`: laid on a place of the world; false when only the anchor of the zone is known. */
export interface IslesLevelDesignPlayShapeV1 {
  x: number; z: number; forme: "disque" | "rectangle" | "ligne"; rayon: number; demi?: [number, number]; ligne?: {x: number; z: number}[]; precis: boolean;
}
/** The travel an extraction point binds to. */
export type IslesLevelDesignPlayTargetV1 =
  | {genre: "repaire"; lair: string; ship: boolean}
  | {genre: "voie"; point: string; vaisseau: boolean}
  | {genre: "vaisseau"; commande: string}
  | {genre: "repaire-ile"; lair: string | null};

/** One entry of the grid placed in the world. */
export interface IslesLevelDesignPlayPointV1 extends IslesLevelDesignPlayShapeV1 {
  rubrique: "perchoirs" | "alarmes" | "traversees" | "extraction";
  id: string; island: string; label: string; origine: string; zone?: string;
  /** Whether this module gives it an effect, and why not otherwise (French). */
  joue: boolean; raison?: string;
  /** Perch: written height and what it overlooks. `procedural`: a structure the world lays where its stamps are. */
  hauteurMetres?: number; domine?: string; procedural?: string;
  /** Alarm: levels added, only at night, sabotage that silences it. */
  cran?: number; nuitSeulement?: boolean; sabotage?: string;
  /** Traversal: its type. */
  type?: string;
  /** Extraction: the travel it binds to. */
  cible?: IslesLevelDesignPlayTargetV1;
}

/** Where the hunter stands, as the step needs it. `heightAt` reads a tile (tile coordinates), as islesVerticaliteV1 does. */
export interface IslesLevelDesignPlayInputV1 {
  x: number; y: number; z: number; grounded: boolean; swimming: boolean;
  /** Underground or inside a place: no perch, no traversal, no extraction. */
  sousTerre: boolean; nuit: boolean;
  /** Perched in the sense of islesVerticalitePercheV1. */
  perche: boolean;
  heightAt: (tx: number, tz: number) => number;
  /** The structure of islesVerticaliteV1 whose footprint holds the point, with the height of its top above its ground. */
  structureAt?: (x: number, z: number) => {id: string; label: string; hauteur: number} | null;
  /** Sabotages of the cordon already done. */
  sabotages: readonly string[];
}

/** What the grid says of the place the hunter is at. */
export interface IslesLevelDesignPlayHereV1 {
  perchoir: {id: string; label: string; hauteur: number; domine: string | null} | null;
  traversee: {id: string; label: string; type: string; couloir: IslesLevelDesignPlayTypeV1} | null;
  /** Nearest alarm point that still works, within the warning distance. `dedans`: within its radius. */
  alarme: {id: string; label: string; distance: number; dedans: boolean; cran: number} | null;
  extraction: {id: string; label: string; cible: IslesLevelDesignPlayTargetV1} | null;
}

/** Memory of the play: the ambush held, when the strike is armed again, when each alarm last rang (game seconds). */
export interface IslesLevelDesignPlayStateV1 {
  embuscade: {perchoir: string; jusqua: number} | null;
  rearmeA: number;
  alarmes: Record<string, number>;
}

/** No ambush, strike armed, no alarm rung. */
export function createIslesLevelDesignPlayV1(): IslesLevelDesignPlayStateV1 { return {embuscade: null, rearmeA: 0, alarmes: {}}; }

const first = (text: string) => text.split(" : ")[0];
/** What a perch overlooks, as the line says it after « vue sur »: the written `domine`; for a viewpoint of the world, its
 * note when it is a view (« Vue sur … »), else the name of its zone. */
function overlook(entry: IslesLevelDesignEntryV1, written: string | undefined, zoneName: string | undefined): string | undefined {
  if (written) return written;
  const view = /^Vue sur (.+?)\.?$/.exec(entry.detail ?? "");
  return view ? view[1] : zoneName;
}

/** Places every perch, alarm, traversal and extraction of the grid of one island. Entries whose zone has no anchor in
 * `world.sites` are left out (the tests check none is, on the generated world). */
export function islesLevelDesignPlayIslandPointsV1(rules: IslesLevelDesignPlayRulesV1, grid: IslesLevelDesignRulesV1, inputs: IslesLevelDesignInputsV1,
  world: IslesLevelDesignPlayWorldV1, island: IslesLevelDesignIslandV1): IslesLevelDesignPlayPointV1[] {
  const sites = new Map(world.sites.map(site => [site.id, site])), written = grid.iles[island.id], out: IslesLevelDesignPlayPointV1[] = [];
  const allZones = islesLevelDesignZonesV1(inputs, island.id), zoneNames = new Map(allZones.map(zone => [zone.id, zone.name]));
  const zones = allZones.map(zone => zone.id).filter(id => sites.has(id));
  const placeOf = (id: string | undefined): {zone: string; place: IslesLevelDesignPlayPlaceV1} | null => {
    if (id === undefined) return null;
    for (const zone of zones) { const place = world.places[zone]?.places.find(item => item.id === id); if (place) return {zone, place}; }
    return null;
  };
  const centroid = () => ({x: zones.reduce((sum, id) => sum + sites.get(id)!.x, 0) / Math.max(1, zones.length), z: zones.reduce((sum, id) => sum + sites.get(id)!.z, 0) / Math.max(1, zones.length)});
  /** A place of the world: its rectangle plus the margin; a point place: a disc. */
  const onPlace = (zone: string, place: IslesLevelDesignPlayPlaceV1, radius: number, marge: number): IslesLevelDesignPlayShapeV1 => {
    const site = sites.get(zone)!, x = site.x + (place.at?.[0] ?? 0), z = site.z + (place.at?.[1] ?? 0), size = place.size;
    if (size && size.length >= 2 && Math.max(size[0], size[1]) / 2 + marge > radius)
      return {x, z, forme: "rectangle", rayon: Math.hypot(size[0], size[1]) / 2 + marge, demi: [size[0] / 2 + marge, size[1] / 2 + marge], precis: true};
    return {x, z, forme: "disque", rayon: radius, precis: true};
  };
  const onZone = (zone: string | undefined, radius: number): IslesLevelDesignPlayShapeV1 | null => {
    const site = zone === undefined ? undefined : sites.get(zone);
    return site ? {x: site.x, z: site.z, forme: "disque", rayon: radius, precis: false} : null;
  };
  /** The shape of an entry: its place of the world (`placeId`, or the entry itself when it comes from the world), else its zone. */
  const shapeOf = (entry: IslesLevelDesignEntryV1, placeId: string | undefined, radius: number, zoneRadius: number, marge: number): IslesLevelDesignPlayShapeV1 | null => {
    const held = placeOf(placeId) ?? (entry.origine === "monde" ? placeOf(entry.id) : null);
    return held ? onPlace(held.zone, held.place, radius, marge) : onZone(entry.zone, zoneRadius);
  };

  for (const entry of island.perchoirs) {
    const source = written?.perchoirs?.find(item => item.id === entry.id), P = rules.perchoir;
    if (entry.origine === "verticalite") {
      // A structure stands wherever the world lays it on its stamps: it is found under the hunter, not at a fixed point.
      const at = onZone(entry.zone, P.rayonZoneMetres) ?? {...centroid(), forme: "disque" as const, rayon: P.rayonZoneMetres, precis: false};
      out.push({...at, rubrique: "perchoirs", id: entry.id, island: island.id, label: entry.label, origine: entry.origine, zone: entry.zone, joue: true,
        hauteurMetres: entry.hauteurMetres, domine: entry.detail, procedural: entry.id.replace(/^structure-/, "")});
      continue;
    }
    const held = shapeOf(entry, source?.place, P.rayonMetres, P.rayonZoneMetres, P.margeMetres), emprise = P.emprises?.[entry.id]?.taille;
    // Lot AK: a written footprint (`perchoir.emprises`) replaces the shape of a place the plan draws smaller than what is built.
    const shape: IslesLevelDesignPlayShapeV1 | null = held && emprise && emprise.length >= 2
      ? {x: held.x, z: held.z, forme: "rectangle", rayon: Math.hypot(emprise[0], emprise[1]) / 2 + P.margeMetres, demi: [emprise[0] / 2 + P.margeMetres, emprise[1] / 2 + P.margeMetres], precis: true} : held;
    if (shape) out.push({...shape, rubrique: "perchoirs", id: entry.id, island: island.id, label: entry.label, origine: entry.origine, zone: entry.zone, joue: true,
      hauteurMetres: entry.hauteurMetres, domine: overlook(entry, source?.domine, zoneNames.get(entry.zone ?? ""))});
  }

  for (const entry of island.alarmes) {
    const source = written?.alarmes?.find(item => item.id === entry.id), A = rules.alarme, origin = A.origines[entry.origine] ?? {joue: false, nuitSeulement: false};
    const shape = shapeOf(entry, source?.place, A.rayonMetres, A.rayonZoneMetres, 0);
    if (!shape) continue;
    // An alarm is a point that hears and sees around itself: always a disc, whatever the footprint of its place.
    out.push({...shape, forme: "disque", rayon: shape.precis ? A.rayonMetres : A.rayonZoneMetres, demi: undefined, rubrique: "alarmes", id: entry.id, island: island.id,
      label: first(entry.label), origine: entry.origine, zone: entry.zone, joue: origin.joue, ...(origin.joue ? {} : {raison: "règle propre : " + (entry.detail ?? entry.origine)}),
      cran: A.crans[entry.id] ?? A.cran, nuitSeulement: origin.nuitSeulement, ...(A.sabotages[entry.id] ? {sabotage: A.sabotages[entry.id]} : {})});
  }

  for (const entry of island.traversees) {
    const T = rules.traversee, base = {rubrique: "traversees" as const, id: entry.id, island: island.id, label: entry.label, origine: entry.origine, zone: entry.zone};
    if (entry.origine === "archipel") {
      // A link to another island: between the zones it names, else between the two nearest anchors of the two islands.
      const link = inputs.source.links[Number(entry.id.split("-")[1])] ?? [], other = link[0] === island.id ? link[1] : link[0];
      const named = [link[3], link[4]].filter(id => id !== undefined && sites.has(id)).map(id => sites.get(id)!);
      const far = islesLevelDesignZonesV1(inputs, other ?? "").map(zone => sites.get(zone.id)).filter((site): site is IslesLevelDesignPlaySiteV1 => !!site);
      let pair: {x: number; z: number}[] = named.length === 2 ? named : [];
      if (!pair.length && far.length && zones.length) {
        let best = Infinity;
        for (const id of zones) for (const b of far) { const a = sites.get(id)!, d = Math.hypot(a.x - b.x, a.z - b.z); if (d < best) { best = d; pair = [a, b]; } }
      }
      if (!pair.length) { if (!zones.length) continue; pair = [centroid(), centroid()]; }
      out.push({...base, x: (pair[0].x + pair[1].x) / 2, z: (pair[0].z + pair[1].z) / 2, forme: "ligne", rayon: T.demiLargeurMetres, ligne: pair.map(p => ({x: p.x, z: p.z})), precis: named.length === 2,
        joue: false, raison: "liaison entre îles : située, sans effet de discrétion", type: "lien"});
      continue;
    }
    if (entry.origine === "monde") {
      const held = placeOf(entry.id);
      if (held) out.push({...base, ...onPlace(held.zone, held.place, T.demiLargeurMetres / 2, rules.perchoir.margeMetres), joue: true, type: "pont"});
      continue;
    }
    const source = written?.traversees?.find(item => item.id === entry.id), type = source?.type ?? "", line = (source?.zones ?? []).map(id => sites.get(id)).filter((site): site is IslesLevelDesignPlaySiteV1 => !!site);
    if (!line.length) continue;
    const existing = T.existants.includes(type), spec = T.types[type], plays = !existing && !!spec && spec.etat !== "aucun";
    const shape: IslesLevelDesignPlayShapeV1 = line.length === 1 ? {x: line[0].x, z: line[0].z, forme: "disque", rayon: T.rayonZoneMetres, precis: false}
      : {x: line.reduce((sum, p) => sum + p.x, 0) / line.length, z: line.reduce((sum, p) => sum + p.z, 0) / line.length, forme: "ligne", rayon: T.demiLargeurMetres, ligne: line.map(p => ({x: p.x, z: p.z})), precis: false};
    out.push({...base, ...shape, joue: plays, type, ...(plays ? {} : {raison: existing ? "couloir du terrain (islesTraverseeV1) : joué là où le terrain le porte" : spec?.why ?? "type sans effet"})});
  }

  for (const entry of island.extraction) {
    const E = rules.extraction, shipHere = !world.travel.forbiddenIslands.includes(island.id), lair = world.travel.lairs.find(item => item.id === entry.id);
    const ownLair = world.travel.lairs.find(item => item.island === island.id)?.id ?? null;
    const shape = shapeOf(entry, undefined, E.rayonMetres, E.rayonZoneMetres, 0);
    if (!shape) continue;
    const cible: IslesLevelDesignPlayTargetV1 = lair ? {genre: "repaire", lair: lair.id, ship: lair.ship}
      : entry.origine === "monde" ? {genre: "voie", point: entry.id, vaisseau: shipHere}
        : shipHere ? {genre: "vaisseau", commande: E.commande} : {genre: "repaire-ile", lair: ownLair};
    out.push({...shape, forme: "disque", rayon: shape.precis ? E.rayonMetres : E.rayonZoneMetres, demi: undefined, rubrique: "extraction", id: entry.id, island: island.id, label: entry.label,
      origine: entry.origine, zone: entry.zone, joue: true, cible});
  }
  return out;
}

/** The lands whose grid is placed in play (lot AN): the fifteen islands, then the islets the Bible world holds (lands of its
 * zones whose role is one of `rules.ilots.roles`), each once, in the order of the data. Without `rules.ilots`: the fifteen islands. */
export function islesLevelDesignPlayLandsV1(rules: IslesLevelDesignPlayRulesV1, inputs: IslesLevelDesignInputsV1): string[] {
  const lands = islesLevelDesignIslandsV1(inputs.source).map(island => island.id), roles = rules.ilots?.roles ?? [];
  for (const zone of Object.values(inputs.bible.zones) as {island: string; role?: string}[])
    if (zone.role !== undefined && roles.includes(zone.role) && !lands.includes(zone.island)) lands.push(zone.island);
  return lands;
}

/** Every point of the fifteen islands, in the order of the data, then of the islets of `rules.ilots` (lot AN): the perches of
 * an islet are points like the others, so the context line and the ambush read them. */
export function islesLevelDesignPlayPointsV1(rules: IslesLevelDesignPlayRulesV1, grid: IslesLevelDesignRulesV1, inputs: IslesLevelDesignInputsV1,
  world: IslesLevelDesignPlayWorldV1): IslesLevelDesignPlayPointV1[] {
  return islesLevelDesignPlayLandsV1(rules, inputs).flatMap(land => islesLevelDesignPlayIslandPointsV1(rules, grid, inputs, world, islesLevelDesignIslandV1(grid, inputs, land)));
}

/** Distance from a point to the shape (0 inside). */
export function islesLevelDesignPlayDistanceV1(shape: IslesLevelDesignPlayShapeV1, x: number, z: number): number {
  if (shape.forme === "rectangle" && shape.demi) return Math.hypot(Math.max(0, Math.abs(x - shape.x) - shape.demi[0]), Math.max(0, Math.abs(z - shape.z) - shape.demi[1]));
  if (shape.forme === "ligne" && shape.ligne && shape.ligne.length >= 2) {
    let best = Infinity;
    for (let i = 0; i + 1 < shape.ligne.length; i++) {
      const a = shape.ligne[i], b = shape.ligne[i + 1], dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz;
      const t = length > 0 ? Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / length)) : 0;
      best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz));
    }
    return Math.max(0, best - shape.rayon);
  }
  return Math.max(0, Math.hypot(x - shape.x, z - shape.z) - shape.rayon);
}

/** Height of the hunter's feet above the lowest ground on the rings of `piedMetres` around him (sea level at least). */
export function islesLevelDesignPlayHeightV1(rules: IslesLevelDesignPlayRulesV1, input: {x: number; y: number; z: number; heightAt: (tx: number, tz: number) => number}): number {
  const t = rules.tileMeters;
  let low = input.heightAt(Math.floor(input.x / t), Math.floor(input.z / t));
  for (const ring of rules.perchoir.piedMetres) for (let k = 0; k < 8; k++) {
    const angle = k * Math.PI / 4;
    low = Math.min(low, input.heightAt(Math.floor((input.x + Math.cos(angle) * ring) / t), Math.floor((input.z + Math.sin(angle) * ring) / t)));
  }
  return Math.max(0, input.y - Math.max(0, low));
}

/** Height the hunter must stand at to hold a perch written `hauteurMetres` high: its share, never under the grid minimum. */
export function islesLevelDesignPlayPerchNeedV1(rules: IslesLevelDesignPlayRulesV1, grid: {perchoir: {minMetres: number}}, hauteurMetres: number | undefined): number {
  return Math.max(grid.perchoir.minMetres, (hauteurMetres ?? 0) * rules.perchoir.partHauteur);
}

/**
 * What the grid says where the hunter stands: the perch he holds, the quiet traversal he is on, the alarm point near
 * him, the extraction point he is at. Underground: nothing but the alarm. A perch needs him on the ground of its top
 * (`grounded`), within its shape and high enough; a structure of the verticality needs him perched on it.
 */
export function islesLevelDesignPlayHereV1(rules: IslesLevelDesignPlayRulesV1, grid: {perchoir: {minMetres: number}}, points: readonly IslesLevelDesignPlayPointV1[],
  input: IslesLevelDesignPlayInputV1): IslesLevelDesignPlayHereV1 {
  const here: IslesLevelDesignPlayHereV1 = {perchoir: null, traversee: null, alarme: null, extraction: null};
  const surface = !input.sousTerre || rules.perchoir.sousTerre;
  let hauteur = -1, alarmAt = Infinity, exitAt = Infinity, routeAt = Infinity, perchAt = Infinity;
  for (const point of points) {
    if (!point.joue) continue;
    // Cheap reject (a line has no single centre): nothing reaches further than the warning distance beyond its own radius.
    if (point.forme !== "ligne" && Math.abs(point.x - input.x) > point.rayon + rules.alarme.avertirMetres) continue;
    const distance = islesLevelDesignPlayDistanceV1(point, input.x, input.z);
    if (point.rubrique === "alarmes") {
      if (input.sabotages.includes(point.sabotage ?? "") || (point.nuitSeulement && !input.nuit)) continue;
      const centre = Math.hypot(point.x - input.x, point.z - input.z);
      if (centre <= rules.alarme.avertirMetres && centre < alarmAt) { alarmAt = centre; here.alarme = {id: point.id, label: point.label, distance: centre, dedans: distance <= 0, cran: point.cran ?? rules.alarme.cran}; }
      continue;
    }
    if (distance > 0 || input.sousTerre) continue;
    const centre = Math.hypot(point.x - input.x, point.z - input.z);
    if (point.rubrique === "extraction") {
      if (centre < exitAt && point.cible) { exitAt = centre; here.extraction = {id: point.id, label: point.label, cible: point.cible}; }
    } else if (point.rubrique === "traversees") {
      const couloir = rules.traversee.types[point.type ?? ""];
      const holds = !!couloir && (couloir.etat === "sol" ? input.grounded && !input.swimming : couloir.etat === "perche" ? input.grounded && input.perche : couloir.etat === "nage" ? input.swimming : false);
      if (holds && centre < routeAt) { routeAt = centre; here.traversee = {id: point.id, label: point.label, type: point.type!, couloir}; }
    } else if (surface && input.grounded && !input.swimming && !point.procedural) {
      if (hauteur < 0) hauteur = islesLevelDesignPlayHeightV1(rules, input);
      if (hauteur >= islesLevelDesignPlayPerchNeedV1(rules, grid, point.hauteurMetres) && centre < perchAt) {
        perchAt = centre; here.perchoir = {id: point.id, label: point.label, hauteur, domine: point.domine ?? null};
      }
    }
  }
  // A structure of the verticality (water tower, crane, mast…): held when the hunter is perched on one the island's grid lists.
  if (!here.perchoir && surface && input.grounded && input.perche && input.structureAt) {
    const on = input.structureAt(input.x, input.z);
    if (on && points.some(point => point.procedural === on.id)) {
      const high = islesLevelDesignPlayHeightV1(rules, input);
      if (high >= islesLevelDesignPlayPerchNeedV1(rules, grid, on.hauteur)) here.perchoir = {id: "structure-" + on.id, label: on.label, hauteur: high, domine: null};
    }
  }
  return here;
}

/** Advances the memory: on a perch the ambush is held until `delaiSecondes` after leaving it. */
export function stepIslesLevelDesignPlayV1(rules: IslesLevelDesignPlayRulesV1, state: IslesLevelDesignPlayStateV1, here: IslesLevelDesignPlayHereV1, seconds: number): IslesLevelDesignPlayStateV1 {
  if (here.perchoir) return {...state, embuscade: {perchoir: here.perchoir.id, jusqua: seconds + rules.perchoir.frappe.delaiSecondes}};
  return state.embuscade && seconds > state.embuscade.jusqua ? {...state, embuscade: null} : state;
}

/** Whether the first strike of the ambush is ready (shown by the HUD). */
export function islesLevelDesignPlayStrikeReadyV1(state: IslesLevelDesignPlayStateV1, seconds: number): boolean {
  return !!state.embuscade && seconds <= state.embuscade.jusqua && seconds >= state.rearmeA;
}

/**
 * A blow of the hunter lands on a person. From an ambush, on a victim who does not see him, the first one is stronger
 * (`degats`) and counts as unseen for the honour (the caller passes `unseen` to damageIslesPeopleV1); the ambush is
 * then spent until `rearmeSecondes` later. Any other blow is unchanged (`degats` 1, `unseen` undefined).
 */
export function islesLevelDesignPlayStrikeV1(rules: IslesLevelDesignPlayRulesV1, state: IslesLevelDesignPlayStateV1, input: {seconds: number; victimSeeing: boolean; byHunter: boolean}):
  {state: IslesLevelDesignPlayStateV1; degats: number; unseen: true | undefined; perchoir: string | null} {
  if (!input.byHunter || input.victimSeeing || !islesLevelDesignPlayStrikeReadyV1(state, input.seconds)) return {state, degats: 1, unseen: undefined, perchoir: null};
  const F = rules.perchoir.frappe;
  return {state: {...state, rearmeA: input.seconds + F.rearmeSecondes}, degats: F.degats, unseen: F.sansTemoin ? true : undefined, perchoir: state.embuscade!.perchoir};
}

/**
 * The alarm point the hunter is within, when somebody sees him: the level the island alert must reach at least
 * (`level`, for islesPeopleTrespassV1), or null when nothing rings: not seen, outside, rung less than `delaiSecondes`
 * ago, or alert already at its maximum.
 */
export function islesLevelDesignPlayAlarmV1(rules: IslesLevelDesignPlayRulesV1, state: IslesLevelDesignPlayStateV1, here: IslesLevelDesignPlayHereV1,
  input: {seconds: number; detected: boolean; level: number; max: number}): {state: IslesLevelDesignPlayStateV1; level: number | null; text: string | null} {
  const alarm = here.alarme;
  if (!alarm || !alarm.dedans || !input.detected || input.level >= input.max) return {state, level: null, text: null};
  const last = state.alarmes[alarm.id];
  if (last !== undefined && input.seconds - last < rules.alarme.delaiSecondes) return {state, level: null, text: null};
  const level = Math.min(input.max, Math.max(0, input.level) + alarm.cran);
  return {state: {...state, alarmes: {...state.alarmes, [alarm.id]: input.seconds}}, level, text: alarm.label + " · alerte " + level};
}

/**
 * The corridor the people's senses and the pace read (islesTraverseeV1): the corridor of the terrain when one holds
 * (`base`), else the written traversal; on a perch, the sight is scaled by `perchoir.vue` on top. Null when nothing holds.
 */
export function islesLevelDesignPlayCouloirV1(rules: IslesLevelDesignPlayRulesV1, base: IslesTraverseeHereV1 | null, here: IslesLevelDesignPlayHereV1): IslesTraverseeHereV1 | null {
  const route: IslesTraverseeHereV1 | null = base ?? (here.traversee ? {id: "grille-" + here.traversee.type, couloir: here.traversee.couloir} : null);
  if (!here.perchoir) return route;
  const c = route?.couloir;
  return {id: "perchoir", couloir: {label: here.perchoir.label, indice: c?.indice ?? "", vitesse: c?.vitesse ?? 1, vue: (c?.vue ?? 1) * rules.perchoir.vue, bruit: c?.bruit ?? 0, odeur: c?.odeur ?? 1}};
}

/** Range of the Bio-mask reading of states: wider from a perch, by its height; undefined elsewhere (the ordinary range). */
export function islesLevelDesignPlayReadingV1(rules: IslesLevelDesignPlayRulesV1, here: IslesLevelDesignPlayHereV1): number | undefined {
  const L = rules.perchoir.lecture;
  return here.perchoir ? Math.min(L.maxMetres, L.baseMetres + here.perchoir.hauteur * L.parMetre) : undefined;
}

const metres = (value: number) => (Math.round(value * 10) / 10).toString().replace(".", ",") + " m";

/** Fills `{key}` marks of a text of the data. */
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (mark, key: string) => key in values ? String(values[key]) : mark);

/** Lot AK: what the extraction line says of a ship that is not idle. */
function shipText(rules: IslesLevelDesignPlayRulesV1, ship: IslesLevelDesignPlayShipV1): string {
  const T = rules.extraction.vaisseau;
  if (ship.phase === "called") return fill(T.appele, {secondes: Math.max(0, Math.ceil(ship.secondes))});
  if (ship.phase === "flying") return T.vol;
  if (ship.metres !== null && ship.metres > ship.aPorteeMetres) return fill(T.poseLoin, {metres: Math.round(ship.metres)});
  return ship.destinations.length === 1 ? fill(T.poseUn, {touche: rules.extraction.touche, repaire: ship.destinations[0].name}) : T.posePlusieurs;
}

/**
 * Lot AK: what the ship key (`extraction.touche`) does. Ship landed and one lair open to it: boarding for that lair (the
 * boarding rule of islesHunterTravelV1 still refuses beyond its reach, with its own line). Landed with several lairs: no
 * command, a line of the log sends the hunter to the panel of the ship. Otherwise the call (`extraction.commande`), under
 * its unchanged rules. `texte` is the line to log, or null.
 */
export function islesLevelDesignPlayShipKeyV1(rules: IslesLevelDesignPlayRulesV1, ship: IslesLevelDesignPlayShipV1 | undefined):
  {commande: {type: "callShip"} | {type: "board"; lair: string} | null; texte: string | null} {
  if (ship?.phase === "landed" && ship.destinations.length === 1) return {commande: {type: "board", lair: ship.destinations[0].id}, texte: null};
  if (ship?.phase === "landed" && ship.destinations.length > 1) return {commande: null, texte: rules.extraction.vaisseau.journalPlusieurs};
  return {commande: {type: rules.extraction.commande as "callShip"}, texte: null};
}

/** What the extraction line says of the travel, under the rules of the ship as they are now. */
function exitText(rules: IslesLevelDesignPlayRulesV1, cible: IslesLevelDesignPlayTargetV1, context: {alert: number; maxAlert: number; lairName: (id: string) => string; vaisseau?: IslesLevelDesignPlayShipV1}): string {
  // Lot AK: a ship on its way, landed or flying is what the line tells; the offer to call it would be false.
  const ship = context.vaisseau;
  if (ship && ship.phase !== "idle") return shipText(rules, ship);
  const call = context.alert > context.maxAlert ? "perdez l’alerte pour appeler le vaisseau" : rules.extraction.touche + " : appeler le vaisseau";
  if (cible.genre === "repaire") return cible.ship ? "repaire · " + call : "repaire · le vaisseau ne s’y pose pas";
  if (cible.genre === "voie") return cible.vaisseau ? "voie notée · " + call : "voie notée · le vaisseau ne vient pas sur cette île";
  if (cible.genre === "vaisseau") return call;
  return cible.lair ? "le vaisseau ne vient pas ici · rejoignez " + context.lairName(cible.lair) : "le vaisseau ne vient pas ici";
}

/**
 * The contextual line of the HUD, or null. One line, the most pressing first: inside an alarm radius, at an extraction
 * point, on a perch, on a quiet traversal, near an alarm point. The perch and the extraction are what the hunter stands
 * on: shown with or without the mask. The traversal and the alarm are readings of the Bio-mask: shown only when worn.
 */
export function islesLevelDesignPlayLineV1(rules: IslesLevelDesignPlayRulesV1, here: IslesLevelDesignPlayHereV1,
  context: {maskWorn: boolean; alert: number; maxAlert: number; strikeReady: boolean; lairName: (id: string) => string;
    /** Lot AK: the ship when it is called, landed or flying (absent or idle: the line offers the call as before). */
    vaisseau?: IslesLevelDesignPlayShipV1}): string | null {
  if (here.alarme?.dedans && context.maskWorn) return "Bio-mask · alarme · " + here.alarme.label + " · être vu ici monte l’alerte de " + here.alarme.cran;
  if (here.extraction) return "Extraction · " + here.extraction.label + " · " + exitText(rules, here.extraction.cible, context);
  if (here.perchoir) return "Perchoir · " + here.perchoir.label + " · " + metres(here.perchoir.hauteur) + (here.perchoir.domine ? " · vue sur " + here.perchoir.domine : "")
    + (context.strikeReady ? " · embuscade prête" : "");
  if (here.traversee && context.maskWorn && here.traversee.couloir.indice) return here.traversee.couloir.indice;
  if (here.alarme && context.maskWorn) return "Bio-mask · alarme à " + Math.round(here.alarme.distance) + " m · " + here.alarme.label;
  return null;
}

/** Marks of the map for one island: its perches that stand at a known place, and its extraction points. */
export function islesLevelDesignPlayMarksV1(points: readonly IslesLevelDesignPlayPointV1[], island: string | null): {x: number; z: number; label: string; tone: "site" | "lair"}[] {
  return points.filter(point => point.island === island && point.joue && !point.procedural && (point.rubrique === "extraction" || (point.rubrique === "perchoirs" && point.precis)))
    .map(point => point.rubrique === "extraction" ? {x: point.x, z: point.z, label: "Extraction · " + point.label, tone: "lair" as const}
      : {x: point.x, z: point.z, label: "Perchoir · " + point.label + (point.hauteurMetres ? " (" + metres(point.hauteurMetres) + ")" : ""), tone: "site" as const});
}
