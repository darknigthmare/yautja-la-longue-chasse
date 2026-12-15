/**
 * The Isles V1 · QA only (Story ISLES-LOT-P-FINITIONS): pure helpers behind the browser hooks `qaReveal`, `perches` and
 * `interiorOrigin` of `window.__islesV1` (IslesModeV1.tsx, built only with NEXT_PUBLIC_ISLES_V1_QA=1 under webdriver).
 * They answer the gaps of the acceptance run of 15 December 2026 (production/qa/evidence/isles-recette-lots-20261215/README.md):
 * no hook made the civilians see the hunter, gave where an affût or a perch is, or told a hand-made inside from a generated one.
 * Nothing here runs for a player.
 */
import caves from "../data/islesUndergroundCavesV1.json";
import metro from "../data/islesUndergroundMetroV1.json";
import interiors from "../data/islesUndergroundInteriorsV1.json";
import builtInteriors from "../data/islesBuiltInteriorsV1.json";
import builtSewers from "../data/islesBuiltSewersV1.json";
import type {IslesEntailleV1} from "./islesLieuxReperesV1";
import type {IslesPeopleTypeV1} from "./islesPeopleV1";

/** The fields of a person the reveal reads and turns. */
export interface IslesQaRevealPersonV1 { id: string; type: string; x: number; z: number; yaw: number; dead: boolean }

/**
 * Turns every living unarmed adult within `radius` metres of the hunter to face him, so that at the next step of the people
 * their vision cone holds him (the range, the light and the line of sight still decide). Children and minors are never
 * turned, nor armed people: the hook is about the reactions of the civilians. Returns the new list and the ids turned.
 */
export function islesQaRevealV1<P extends IslesQaRevealPersonV1>(people: readonly P[], types: Record<string, IslesPeopleTypeV1 | undefined>,
  hunter: {x: number; z: number}, radius: number): {people: P[]; turned: string[]} {
  const turned: string[] = [];
  const next = people.map(person => {
    const kind = types[person.type], dx = hunter.x - person.x, dz = hunter.z - person.z, d = Math.hypot(dx, dz);
    if (person.dead || !kind || kind.armed || kind.child || kind.minor || d > radius || d < 1e-6) return person;
    turned.push(person.id);
    return {...person, yaw: Math.atan2(dx, dz)};
  });
  return {people: next, turned};
}

/** An affût of a hunting ground or a perch (a tall prop of the verticality rules) with its notches, nearest first. */
export interface IslesQaPerchV1 { id: string; kind: "affut" | "perchoir"; x: number; z: number; distance: number;
  entailles: {x: number; z: number; hauteur: number; yaw: number}[] }

/** Groups the notches by the affût or perch they mark; the position is the mean of the notches. Keeps those within `radius`. */
export function islesQaPerchesV1(marks: readonly IslesEntailleV1[], hunter: {x: number; z: number}, radius: number): IslesQaPerchV1[] {
  const groups = new Map<string, IslesEntailleV1[]>();
  for (const mark of marks) groups.set(mark.affut, [...(groups.get(mark.affut) ?? []), mark]);
  const list: IslesQaPerchV1[] = [];
  for (const [id, group] of groups) {
    const x = group.reduce((sum, mark) => sum + mark.x, 0) / group.length, z = group.reduce((sum, mark) => sum + mark.z, 0) / group.length;
    const distance = Math.hypot(x - hunter.x, z - hunter.z);
    if (distance > radius) continue;
    list.push({id, kind: id.startsWith("perchoir:") ? "perchoir" : "affut", x, z, distance: Math.round(distance * 10) / 10,
      entailles: group.map(mark => ({x: mark.x, z: mark.z, hauteur: mark.hauteur, yaw: mark.yaw}))});
  }
  return list.sort((a, b) => a.distance - b.distance);
}

/** Where a place below or inside comes from, by the rule of `interieurs.faitsMain` (islesLieuxReperesV1.json). */
export interface IslesQaInteriorOriginV1 { placeId: string; origin: "fait-main" | "genere" | "inconnu";
  source: "grotte" | "metro" | "interieur" | "batiment" | "suite-bible" | "egout" | "interieur-genere" | "inconnu"; detail: string }

const ids = (list: readonly {id: string}[] | undefined) => new Set((list ?? []).map(item => item.id));
const CAVES = ids(caves.places), METRO = ids(metro.places), INTERIORS = ids(interiors.places);
const BUILT = new Map(((builtInteriors as {sites?: {id: string; type: string; seed: number}[]}).sites ?? []).map(site => [site.id, site]));
const SEWERS = ids((builtSewers as {sites?: {id: string}[]}).sites);

/**
 * The origin of a place: hand-made are the insides of islesUndergroundInteriorsV1.json, the main buildings (`sites` of
 * islesBuiltInteriorsV1.json, a type and a seed chosen by hand), the insides of the Bible suite and the caves and metro
 * of their data files; generated are the sewers (drawn from the streets) and the insides `interieur-genere:tx:tz` (LD4).
 */
export function islesQaInteriorOriginV1(placeId: string, suitePlaces: ReadonlySet<string> = new Set()): IslesQaInteriorOriginV1 {
  if (placeId.startsWith("interieur-genere:")) return {placeId, origin: "genere", source: "interieur-genere", detail: "LD4 : type tiré du programme du lieu, plan tiré de la graine de la porte"};
  if (INTERIORS.has(placeId)) return {placeId, origin: "fait-main", source: "interieur", detail: "islesUndergroundInteriorsV1.json"};
  const built = BUILT.get(placeId);
  if (built) return {placeId, origin: "fait-main", source: "batiment", detail: "islesBuiltInteriorsV1.json sites · " + built.type + " · graine " + built.seed};
  if (suitePlaces.has(placeId)) return {placeId, origin: "fait-main", source: "suite-bible", detail: "islesBibleSuiteInteriorsV1.ts"};
  if (CAVES.has(placeId)) return {placeId, origin: "fait-main", source: "grotte", detail: "islesUndergroundCavesV1.json"};
  if (METRO.has(placeId)) return {placeId, origin: "fait-main", source: "metro", detail: "islesUndergroundMetroV1.json"};
  if (SEWERS.has(placeId)) return {placeId, origin: "genere", source: "egout", detail: "islesBuiltSewersV1.json : galeries tirées des rues"};
  return {placeId, origin: "inconnu", source: "inconnu", detail: "lieu absent des registres connus"};
}
