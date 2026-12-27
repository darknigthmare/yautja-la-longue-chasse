/**
 * Look of the animals and the people of the archipelago: coat, size and silhouette by species, clothes, skin, height and
 * build by person. Pure and deterministic: the same id always gives the same look, on every client. No rule of play here.
 * Data: app/game/data/islesLivingLookV1.json. Design: docs/ISLES_FAUNE_HUMAINS_DIVERSITE_20261212.md.
 */

/** Simple silhouettes of a species that has no model of its own. */
export type IslesAnimalShapeV1 = "bird" | "serpent" | "seal" | "flat" | "small" | "horse" | "cattle"
  /** ISLES-IA-ANIM-2: silhouettes with legs and ears for the animals that were only blocks. */
  | "quadruped" | "lizard" | "primate" | "turtle" | "crab" | "ray";

/** One species in the look data: size against its model, coat(s), or a simple silhouette with its length in metres. */
export interface IslesAnimalLookSpecV1 {
  scale?: number; tint?: string; tints?: string[];
  shape?: string; length?: number; color?: string; colors?: string[];
  /** Second colour of a silhouette: the stripes of a zebra, the patches of a cow, the mane of a pony. */
  mark?: string;
  /** Detail of a silhouette: `stripes` (a zebra), `short` or `curved` horns (a cow, a wildebeest). */
  detail?: string;
}

/** One type of person in the look data. Missing lists fall back to the shared ones. */
export interface IslesPersonLookSpecV1 { coats?: string[]; hat?: string; legs?: string[]; height?: number[];
  /** Drawn with the volume of a Yautja hunter (a Bad Blood), its armour in the coat colour. */
  hunter?: boolean }

/** The whole look data (app/game/data/islesLivingLookV1.json). */
export interface IslesLivingLookRulesV1 {
  animals: {vary: number; species: Record<string, IslesAnimalLookSpecV1>};
  people: {
    height: number[]; build: number[]; skins: string[]; hair: string[]; legs: string[];
    civil: IslesPersonLookSpecV1; armed: IslesPersonLookSpecV1; types: Record<string, IslesPersonLookSpecV1>;
  };
}

/** Look of one animal: `tint` recolours a borrowed model; `shape` replaces the model by a simple silhouette. */
/** `vary`: the size of this one among its own species, for a body already at true size. */
export interface IslesAnimalLookV1 { scale: number; vary: number; tint?: string; shape?: {kind: IslesAnimalShapeV1; length: number; color: string; mark?: string; detail?: string;
  /** Dedicated shape of a species of the ecosystem (islesEcosystemFormV1): boxes in metres, drawn in place of the silhouette. */
  parts?: readonly {size: readonly [number, number, number]; at: readonly [number, number, number]; color: string}[]} }

/** Look of one person: clothes, skin, hair, optional hat, height (uniform scale) and build (width only). */
export interface IslesPersonLookV1 { coat: string; legs: string; skin: string; hair: string; hat?: string; scale: number; build: number; hunter?: true }

const SHAPES: readonly string[] = ["bird", "serpent", "seal", "flat", "small", "horse", "cattle", "quadruped", "lizard", "primate", "turtle", "crab", "ray"];

/** 0–1 hash of an id on one channel (FNV-1a, then an avalanche): stable across clients and sessions. */
export function islesLookHashV1(id: string, channel = 0): number {
  let h = (2166136261 ^ Math.imul(channel + 1, 374761393)) >>> 0;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const pick = <T,>(list: readonly T[] | undefined, id: string, channel: number): T | undefined =>
  list && list.length ? list[Math.min(list.length - 1, Math.floor(islesLookHashV1(id, channel) * list.length))] : undefined;
const between = (range: readonly number[] | undefined, id: string, channel: number, fallback: number): number =>
  range && range.length >= 2 ? range[0] + (range[1] - range[0]) * islesLookHashV1(id, channel) : fallback;

/** Look of the animal `id` of `species`. An unknown species keeps its model untouched, with the individual size only. */
export function islesAnimalLookV1(species: string, id: string, rules: IslesLivingLookRulesV1): IslesAnimalLookV1 {
  const spec = rules.animals.species[species] ?? {}, vary = 1 + (islesLookHashV1(id, 1) * 2 - 1) * Math.max(0, rules.animals.vary);
  const scale = (spec.scale ?? 1) * vary;
  if (spec.shape && SHAPES.includes(spec.shape)) {
    const color = pick(spec.colors, id, 2) ?? spec.color ?? "#5a4334";
    return {scale, vary, shape: {kind: spec.shape as IslesAnimalShapeV1, length: Math.max(0.1, spec.length ?? 1), color,
      ...(spec.mark ? {mark: spec.mark} : {}), ...(spec.detail ? {detail: spec.detail} : {})}};
  }
  const tint = pick(spec.tints, id, 2) ?? spec.tint;
  return tint ? {scale, vary, tint} : {scale, vary};
}

/** Look of the person `id` of `type`. An unknown type wears the shared civil or armed clothes. */
export function islesPersonLookV1(type: string, id: string, armed: boolean, rules: IslesLivingLookRulesV1): IslesPersonLookV1 {
  const people = rules.people, spec = people.types[type] ?? {}, shared = armed ? people.armed : people.civil;
  const look: IslesPersonLookV1 = {
    coat: pick(spec.coats ?? shared.coats, id, 3) ?? (armed ? "#5a3a34" : "#9fb0bd"),
    legs: pick(spec.legs ?? shared.legs ?? people.legs, id, 4) ?? "#4d5640",
    skin: pick(people.skins, id, 5) ?? "#c79a74",
    hair: pick(people.hair, id, 6) ?? "#3a2a1c",
    scale: between(spec.height ?? people.height, id, 7, 1),
    build: between(people.build, id, 8, 1),
  };
  const hat = spec.hat ?? shared.hat;
  if (hat) look.hat = hat;
  if (spec.hunter) look.hunter = true;
  return look;
}

/** Looks remembered by id, so a frame does not hash the same bodies again. The cache empties itself past `limit` ids. */
export function createIslesLookCacheV1(rules: IslesLivingLookRulesV1, limit = 600) {
  const animals = new Map<string, IslesAnimalLookV1>(), people = new Map<string, IslesPersonLookV1>();
  const remember = <T,>(map: Map<string, T>, key: string, make: () => T): T => {
    let look = map.get(key);
    if (!look) { if (map.size >= limit) map.clear(); look = make(); map.set(key, look); }
    return look;
  };
  return {
    animal: (species: string, id: string) => remember(animals, species + "|" + id, () => islesAnimalLookV1(species, id, rules)),
    person: (type: string, id: string, armed: boolean) => remember(people, type + "|" + id + (armed ? "|a" : "|c"), () => islesPersonLookV1(type, id, armed, rules)),
  };
}
