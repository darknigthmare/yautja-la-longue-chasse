/** The Isles · the five legendaries the archipelago lacked (decision of 13 December 2026, chantier 1, answer 10): Roi-de-Verdant,
 * La Faucheuse des Passes, Le Boucher de Calder, Le Caporal (ISLES_PRODUCTION_COMPLETE section 6.1) and Cendre (extension 10.6).
 * Each has its conditions of appearance and a silhouette of its own, described here as plain boxes so it can be checked
 * without a renderer; islesLegendaryShapeV1.ts turns the boxes into a three.js group.
 * Pure and deterministic: the day draw is a hash of the id, the day and the seed. Data: app/game/data/islesLegendaryV1.json.
 * The five legendaries already in islesLivingWorldV1.json (islesFaunaV1) are not touched. */
import {islesLookHashV1} from "./islesLivingLookV1";
import type {IslesFaunaLegendaryV1} from "./islesFaunaV1";

/** Silhouettes built here. */
export type IslesLegendaryShapeIdV1 = "great-cat" | "sea-crocodile" | "butcher" | "corporal" | "ash-lion";

/** Size and colours of a silhouette: `length` (nose to tail) for an animal, `height` for a human, in metres. */
export interface IslesLegendarySilhouetteV1 { shape: IslesLegendaryShapeIdV1; length?: number; height?: number; colors: {body: string; mark: string; detail: string} }

/** What must also be true on the day. A field left out asks nothing. */
export interface IslesLegendaryConditionV1 {
  night?: boolean;
  /** Lit part of the moon, 0 to 1, at most. */
  moonMax?: number;
  alertMax?: number;
  tide?: "high";
  /** Crimes reported on the radio, at least. */
  crimesMin?: number;
  /** A flag of the profile that must be set (a mission done). */
  flag?: string;
}

/** One legendary. `health`, `damage` and `honor` are factors on its species (animal) or on its base person type (human). */
export interface IslesLegendaryV1 {
  id: string; bible: string; name: string; kind: "animal" | "human";
  species?: string; base?: string;
  island: string; zone: string; chance: number; health: number; damage: number; honor: number;
  condition: IslesLegendaryConditionV1; conditionText: string; trophy: string;
  silhouette: IslesLegendarySilhouetteV1;
}

/** Shape of islesLegendaryV1.json. `nightHours`: from the first hour to the second, across midnight. */
export interface IslesLegendaryRulesV1 { nightHours: [number, number]; legendaries: IslesLegendaryV1[] }

/** The world as the conditions read it. A value left undefined is something the world does not model: it never blocks. */
export interface IslesLegendaryWorldV1 { hour?: number; moon?: number; alert?: number; tideHigh?: boolean; crimes?: number; flags?: readonly string[] }

/** A legendary by id. */
export function islesLegendaryV1(rules: IslesLegendaryRulesV1, id: string): IslesLegendaryV1 | undefined {
  return rules.legendaries.find(item => item.id === id);
}

/** The legendaries of an island. */
export function islesLegendariesOfV1(rules: IslesLegendaryRulesV1, island: string): IslesLegendaryV1[] {
  return rules.legendaries.filter(item => item.island === island);
}

/** The animal legendaries in the form islesFaunaV1 spawns (islesFaunaSpawnLegendaryV1), to add after the existing list. */
export function islesLegendaryFaunaV1(rules: IslesLegendaryRulesV1): IslesFaunaLegendaryV1[] {
  return rules.legendaries.filter(item => item.kind === "animal" && item.species).map(item => ({id: item.id, name: item.name, species: item.species!,
    island: item.island, zone: item.zone, chance: item.chance, health: item.health, damage: item.damage, honor: item.honor}));
}

/** Strength of a human legendary from the numbers of its base person type. */
export function islesLegendaryHumanV1(legend: IslesLegendaryV1, base: {health: number; damage: number; honor: number}): {health: number; damage: number; honor: number} {
  return {health: Math.round(base.health * legend.health), damage: Math.round(base.damage * legend.damage), honor: Math.round(base.honor * legend.honor)};
}

/** Whether an hour of the day (0 to 24) is in the night of the rules. */
export function islesLegendaryNightV1(hour: number, rules: IslesLegendaryRulesV1): boolean {
  const [from, to] = rules.nightHours, h = ((hour % 24) + 24) % 24;
  return from <= to ? h >= from && h < to : h >= from || h < to;
}

/** Whether the conditions of a legendary are met now, and what is missing, in words for the altar and the codex. */
export function islesLegendaryConditionV1(legend: IslesLegendaryV1, world: IslesLegendaryWorldV1, rules: IslesLegendaryRulesV1): {met: boolean; missing: string[]} {
  const c = legend.condition, missing: string[] = [];
  if (c.night && world.hour !== undefined && !islesLegendaryNightV1(world.hour, rules)) missing.push("attendre la nuit");
  if (c.moonMax !== undefined && world.moon !== undefined && world.moon > c.moonMax) missing.push("attendre une nuit sans lune");
  if (c.alertMax !== undefined && world.alert !== undefined && world.alert > c.alertMax) missing.push(c.alertMax <= 0 ? "faire retomber l’alerte à 0" : "faire retomber l’alerte à " + c.alertMax);
  if (c.tide === "high" && world.tideHigh === false) missing.push("attendre la marée haute");
  if (c.crimesMin !== undefined && world.crimes !== undefined && world.crimes < c.crimesMin) missing.push((c.crimesMin - world.crimes) + " crime(s) signalé(s) à la radio de plus");
  if (c.flag && world.flags !== undefined && !world.flags.includes(c.flag)) missing.push(legend.conditionText);
  return {met: missing.length === 0, missing};
}

/** Whether the legendary is about on a game day (drawn from the seed; the same day, the same answer on every client). */
export function islesLegendaryDayV1(legend: IslesLegendaryV1, day: number, seed: number): boolean {
  return islesLookHashV1("legendary:" + legend.id + ":" + Math.floor(day) + ":" + (seed >>> 0), 11) < legend.chance;
}

/** Whether a legendary appears: not taken yet (`legendariesTaken` of the profile), about on this day, conditions met. */
export function islesLegendaryAppearsV1(legend: IslesLegendaryV1, at: {day: number; seed: number; taken: readonly string[]; world: IslesLegendaryWorldV1}, rules: IslesLegendaryRulesV1): boolean {
  return !at.taken.includes(legend.id) && islesLegendaryDayV1(legend, at.day, at.seed) && islesLegendaryConditionV1(legend, at.world, rules).met;
}

/** One box of a silhouette: size (width, height, length), centre, tilt, and which colour of the silhouette it wears.
 * The body faces +z and stands on y = 0. */
export interface IslesLegendaryPartV1 { w: number; h: number; l: number; x: number; y: number; z: number; roll: number; pitch: number; color: "body" | "mark" | "detail" }

/** The boxes of a silhouette. Each shape has its own outline:
 * `great-cat` — long and low, heavy shoulders, a tail as long as the trunk held in an arc, dark rosettes, a scar across the face;
 * `sea-crocodile` — flat, a snout a quarter of the body, splayed legs, a sawtooth ridge and pale barnacles on the back;
 * `ash-lion` — tall and lean, a mane wider than the chest, a tufted tail carried low;
 * `butcher` — a tall man in a long coat, a pale apron, a blank mask, a hatchet at the end of one arm;
 * `corporal` — a broad soldier: helmet and night goggles, a pack, a heavy rifle held across the chest. */
export function islesLegendaryPartsV1(silhouette: IslesLegendarySilhouetteV1): IslesLegendaryPartV1[] {
  const parts: IslesLegendaryPartV1[] = [];
  const add = (w: number, h: number, l: number, x: number, y: number, z: number, color: IslesLegendaryPartV1["color"] = "body", roll = 0, pitch = 0) => {
    parts.push({w, h, l, x, y, z, roll, pitch, color});
  };
  const legs = (wide: number, front: number, back: number, tall: number, thick: number) => {
    for (const x of [-wide, wide]) for (const z of [front, back]) add(thick, tall, thick, x, tall / 2, z);
  };
  const shape = silhouette.shape;
  if (shape === "great-cat") {
    const L = Math.max(0.5, silhouette.length ?? 3), trunk = L * 0.42, tall = L * 0.2, deep = L * 0.15, wide = L * 0.13, front = trunk * 0.5;
    legs(wide * 0.42, trunk * 0.38, -trunk * 0.38, tall, L * 0.045);
    add(wide, deep, trunk, 0, tall + deep / 2, 0);
    add(wide * 1.15, deep * 1.15, trunk * 0.3, 0, tall + deep * 0.6, trunk * 0.3);
    add(wide * 0.8, L * 0.1, L * 0.1, 0, tall + deep * 0.75, front + L * 0.04);
    add(wide * 0.5, L * 0.055, L * 0.06, 0, tall + deep * 0.55, front + L * 0.11);
    for (const side of [-1, 1]) add(L * 0.02, L * 0.03, L * 0.02, side * wide * 0.3, tall + deep * 0.75 + L * 0.06, front + L * 0.03);
    // The tail: three links rising in an arc behind the trunk.
    for (let i = 0; i < 3; i++) add(L * 0.03, L * 0.03, L * 0.15, 0, tall + deep * 0.5 + i * i * L * 0.025, -front - L * 0.07 - i * L * 0.14, "body", 0, -0.25 * i);
    // Rosettes on both flanks and along the spine; the scar across the face.
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) add(L * 0.006, deep * 0.3, trunk * 0.1, side * wide * 0.51, tall + deep * (i % 2 ? 0.65 : 0.4), (i - 1.5) * trunk * 0.22, "mark");
    for (let i = 0; i < 3; i++) add(wide * 0.3, L * 0.006, trunk * 0.1, 0, tall + deep * 1.01, (i - 1) * trunk * 0.28, "mark");
    add(wide * 0.6, L * 0.012, L * 0.012, 0, tall + deep * 0.85, front + L * 0.092, "detail", 0.5);
  } else if (shape === "sea-crocodile") {
    const L = Math.max(0.5, silhouette.length ?? 6), trunk = L * 0.34, tall = L * 0.045, deep = L * 0.07, wide = L * 0.14, front = trunk * 0.5;
    for (const side of [-1, 1]) for (const z of [trunk * 0.36, -trunk * 0.36]) add(L * 0.07, tall, L * 0.035, side * wide * 0.62, tall / 2, z);
    add(wide, deep, trunk, 0, tall + deep / 2, 0);
    add(wide * 0.75, deep * 0.85, L * 0.1, 0, tall + deep * 0.45, front + L * 0.05);
    add(wide * 0.42, deep * 0.5, L * 0.16, 0, tall + deep * 0.3, front + L * 0.18);
    // The tail tapers in four links; a sawtooth ridge runs down the back and the tail.
    for (let i = 0; i < 4; i++) add(wide * (0.7 - i * 0.16), deep * (0.8 - i * 0.15), L * 0.1, 0, tall + deep * (0.4 - i * 0.06), -front - L * 0.05 - i * L * 0.1);
    for (let i = 0; i < 7; i++) add(L * 0.01, L * 0.018, L * 0.03, 0, tall + deep + L * 0.009, front - L * 0.03 - i * L * 0.085, "detail");
    // Barnacles: pale clusters on the back, off-centre.
    for (const [x, z] of [[-0.3, 0.3], [0.25, 0.12], [-0.15, -0.1], [0.32, -0.3], [-0.34, -0.36]]) add(L * 0.022, L * 0.012, L * 0.022, x * wide, tall + deep + L * 0.006, z * trunk, "mark");
  } else if (shape === "ash-lion") {
    const L = Math.max(0.5, silhouette.length ?? 2.9), trunk = L * 0.46, tall = L * 0.3, deep = L * 0.16, wide = L * 0.14, front = trunk * 0.5;
    legs(wide * 0.4, trunk * 0.38, -trunk * 0.4, tall, L * 0.04);
    add(wide, deep, trunk, 0, tall + deep / 2, 0);
    // The grey mane: wider and taller than the chest, around the neck.
    add(wide * 1.7, deep * 1.9, L * 0.14, 0, tall + deep * 0.75, front, "mark");
    add(wide * 1.3, deep * 1.3, L * 0.08, 0, tall + deep * 0.6, front - L * 0.1, "mark");
    add(wide * 0.85, L * 0.11, L * 0.1, 0, tall + deep * 0.8, front + L * 0.1);
    add(wide * 0.5, L * 0.06, L * 0.06, 0, tall + deep * 0.6, front + L * 0.17);
    // The tail hangs low and ends in a dark tuft; old scars on one flank.
    add(L * 0.022, L * 0.022, L * 0.24, 0, tall + deep * 0.3, -front - L * 0.12, "body", 0, 0.5);
    add(L * 0.045, L * 0.045, L * 0.05, 0, tall - L * 0.02, -front - L * 0.25, "detail");
    for (let i = 0; i < 3; i++) add(L * 0.006, deep * 0.5, L * 0.012, wide * 0.51, tall + deep * 0.5, (i - 1) * L * 0.04, "detail", 0, 0.4);
  } else if (shape === "butcher") {
    const H = Math.max(0.5, silhouette.height ?? 2), leg = H * 0.3, wide = H * 0.24;
    for (const side of [-1, 1]) add(H * 0.085, leg, H * 0.09, side * wide * 0.25, leg / 2, 0, "mark");
    // The long coat falls from the shoulders to below the knees; the apron shows in front.
    add(wide, H * 0.56, H * 0.14, 0, H * 0.2 + H * 0.28, 0);
    add(wide * 1.25, H * 0.07, H * 0.16, 0, H * 0.79, 0);
    add(wide * 0.62, H * 0.42, H * 0.012, 0, H * 0.5, H * 0.076, "mark");
    add(wide * 0.3, H * 0.1, H * 0.012, wide * 0.12, H * 0.4, H * 0.084, "detail");
    // Head, blank mask, hood.
    add(H * 0.1, H * 0.12, H * 0.1, 0, H * 0.9, 0);
    add(H * 0.085, H * 0.095, H * 0.012, 0, H * 0.895, H * 0.056, "mark");
    add(H * 0.12, H * 0.035, H * 0.12, 0, H * 0.975, -H * 0.005);
    // One arm hangs; the other holds the hatchet forward.
    add(H * 0.06, H * 0.36, H * 0.07, -wide * 0.62, H * 0.6, 0);
    add(H * 0.06, H * 0.07, H * 0.3, wide * 0.62, H * 0.7, H * 0.13);
    add(H * 0.018, H * 0.2, H * 0.018, wide * 0.62, H * 0.77, H * 0.28, "mark");
    add(H * 0.012, H * 0.075, H * 0.09, wide * 0.62, H * 0.86, H * 0.325, "detail");
  } else {
    const H = Math.max(0.5, silhouette.height ?? 1.9), leg = H * 0.46, wide = H * 0.3;
    for (const side of [-1, 1]) { add(H * 0.1, leg, H * 0.11, side * wide * 0.24, leg / 2, 0); add(H * 0.11, H * 0.05, H * 0.15, side * wide * 0.24, H * 0.025, H * 0.02, "mark"); }
    // Armoured torso, shoulder plates, the pack on the back.
    add(wide, H * 0.3, H * 0.17, 0, leg + H * 0.15, 0);
    add(wide * 0.8, H * 0.2, H * 0.03, 0, leg + H * 0.17, H * 0.095, "mark");
    for (const side of [-1, 1]) add(H * 0.09, H * 0.05, H * 0.13, side * wide * 0.58, leg + H * 0.29, 0, "mark");
    add(wide * 0.75, H * 0.26, H * 0.1, 0, leg + H * 0.17, -H * 0.13, "mark");
    // Head, helmet, the night goggles flipped down: two short tubes with lit lenses.
    add(H * 0.1, H * 0.1, H * 0.1, 0, H * 0.9, 0);
    add(H * 0.125, H * 0.07, H * 0.13, 0, H * 0.965, 0, "mark");
    for (const side of [-1, 1]) { add(H * 0.03, H * 0.03, H * 0.06, side * H * 0.028, H * 0.92, H * 0.08, "mark"); add(H * 0.022, H * 0.022, H * 0.008, side * H * 0.028, H * 0.92, H * 0.113, "detail"); }
    // Both arms hold the heavy rifle across the chest: a long barrel, a box magazine.
    for (const side of [-1, 1]) add(H * 0.065, H * 0.07, H * 0.2, side * wide * 0.56, leg + H * 0.16, H * 0.08);
    add(H * 0.6, H * 0.045, H * 0.045, H * 0.06, leg + H * 0.15, H * 0.19, "mark", 0.18);
    add(H * 0.05, H * 0.09, H * 0.035, -H * 0.02, leg + H * 0.09, H * 0.19, "mark");
  }
  return parts;
}

/** Outline of a set of parts: width, height and length of the box that holds them (tilts ignored), in metres. */
export function islesLegendaryBoundsV1(parts: readonly IslesLegendaryPartV1[]): {width: number; height: number; length: number} {
  let x0 = Infinity, x1 = -Infinity, y1 = 0, z0 = Infinity, z1 = -Infinity;
  for (const p of parts) { x0 = Math.min(x0, p.x - p.w / 2); x1 = Math.max(x1, p.x + p.w / 2); y1 = Math.max(y1, p.y + p.h / 2); z0 = Math.min(z0, p.z - p.l / 2); z1 = Math.max(z1, p.z + p.l / 2); }
  return parts.length ? {width: x1 - x0, height: y1, length: z1 - z0} : {width: 0, height: 0, length: 0};
}
