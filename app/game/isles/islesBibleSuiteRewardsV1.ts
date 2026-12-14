/**
 * The Isles V1 · rewards and materials of the Bible suite (13 December 2026, decision A; design numbers in
 * docs/campagne/ISLES_SUITE_REWARDS_20261213.md, data in islesBibleSuiteRewardsV1.json).
 *
 * - Materials: bone and leather from the fauna (by class of the species), components from the technology of armed humans,
 *   fragments of the altar counted (50 in the Bible). A faulty kill gives nothing; a child is never a prey and gives nothing.
 * - Lairs: a lair is open once discovered or won by a side mission (reward `lair`); an open lair the ship can land at is a
 *   destination. Three levels per lair, growing costs; level 0 gives travel, 1 heal, 2 recharge, 3 trophies.
 * - `revealMap` reveals the map of the island of the mission (from Ember's crater: the whole archipelago, "*").
 * - `trial` unlocks a trial id (the timed courses of I-AN-44 are played by another module).
 *
 * Pure and deterministic: every random roll comes from a seed given by the caller.
 */
import rewardsJson from "../data/islesBibleSuiteRewardsV1.json";
import livingJson from "../data/islesLivingWorldV1.json";
import travelJson from "../data/islesHunterTravelV1.json";
import {islesHunterTravelDestinationsV1, type IslesHunterLairV1, type IslesHunterTravelRulesV1} from "./islesHunterTravelV1";

/** One amount of each material. */
export interface IslesSuiteMaterialsV1 { bone: number; leather: number; components: number; fragments: number }

/** A service a lair gives. */
export type IslesSuiteLairServiceV1 = "travel" | "heal" | "recharge" | "trophies";

/** One upgrade level of a lair. */
export interface IslesSuiteLairLevelV1 {
  level: number; cost: {bone: number; leather: number; components: number}; service: IslesSuiteLairServiceV1; label: string;
  trophySlots?: number; shipCallFactor?: number;
}

/** The data file (islesBibleSuiteRewardsV1.json). */
export interface IslesSuiteRewardsRulesV1 {
  stockCap: number; fragmentsTotal: number;
  drops: {
    animals: Record<string, {bone: number; leather: number; extra: number}>;
    speciesClass: Record<string, string>;
    bladeLeather: number; legendaryFactor: number;
    people: {armed: {components: number; extra: number}; specialists: {components: number; extra: number}; specialistTypes: string[]; never: string[]};
  };
  upgrades: {levels: IslesSuiteLairLevelV1[]; serviceLabels: Record<IslesSuiteLairServiceV1, string>};
  reveal: {from: Record<string, string[]>};
}

/** The rules shipped with the game. */
export const ISLES_SUITE_REWARDS_RULES_V1 = rewardsJson as unknown as IslesSuiteRewardsRulesV1;
const TRAVEL = travelJson as unknown as IslesHunterTravelRulesV1;
const SPECIES = (livingJson as unknown as {species: Record<string, {class: string}>}).species;

/** What the save keeps (`suiteRewardsV1`). */
export interface IslesSuiteRewardsStateV1 {
  materials: IslesSuiteMaterialsV1;
  /** Open lairs (won or discovered) and their level, 0 to 3. */
  lairs: Record<string, number>;
  /** Trial ids unlocked. */
  trials: string[];
  /** Islands whose map is revealed ("*": every island). */
  revealed: string[];
}

/** A fresh state. */
export function createIslesSuiteRewardsV1(): IslesSuiteRewardsStateV1 {
  return {materials: {bone: 0, leather: 0, components: 0, fragments: 0}, lairs: {}, trials: [], revealed: []};
}

const count = (value: unknown, cap: number) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(cap, Math.floor(value))) : 0;
const strings = (value: unknown) => Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && item.length > 0))] : [];

/** The state kept in a profile, repaired (unknown lairs dropped, levels clamped). Never throws. */
export function normalizeIslesSuiteRewardsV1(raw: unknown, rules = ISLES_SUITE_REWARDS_RULES_V1, travel: IslesHunterTravelRulesV1 = TRAVEL): IslesSuiteRewardsStateV1 {
  const s = raw && typeof raw === "object" ? raw as Partial<IslesSuiteRewardsStateV1> : {};
  const m = (s.materials && typeof s.materials === "object" ? s.materials : {}) as Partial<IslesSuiteMaterialsV1>;
  const max = rules.upgrades.levels.length, lairs: Record<string, number> = {};
  for (const [id, level] of Object.entries(s.lairs && typeof s.lairs === "object" ? s.lairs : {})) if (travel.lairs.some(lair => lair.id === id)) lairs[id] = count(level, max);
  return {
    materials: {bone: count(m.bone, rules.stockCap), leather: count(m.leather, rules.stockCap), components: count(m.components, rules.stockCap), fragments: count(m.fragments, rules.fragmentsTotal)},
    lairs, trials: strings(s.trials), revealed: strings(s.revealed),
  };
}

/** Whether nothing differs from a fresh state (then the save keeps nothing). */
export function islesSuiteRewardsEmptyV1(state: IslesSuiteRewardsStateV1): boolean {
  const m = state.materials;
  return !m.bone && !m.leather && !m.components && !m.fragments && !Object.keys(state.lairs).length && !state.trials.length && !state.revealed.length;
}

/** Deterministic roll in [0, 1) from a seed string (FNV-1a then mulberry32). */
export function islesSuiteRollV1(seed: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  let t = (h + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A kill as the drop table reads it (the runtime's IslesBibleKillV1 fits). */
export interface IslesSuiteKillV1 { id: string; kind: "person" | "animal"; type: string; armed: boolean; blade: boolean; fault: boolean; legendary?: string }

/** The class of a species (islesLivingWorldV1.json), or the fallback of the rules, or null. */
export function islesSuiteSpeciesClassV1(species: string, rules = ISLES_SUITE_REWARDS_RULES_V1): string | null {
  return SPECIES[species]?.class ?? rules.drops.speciesClass[species] ?? null;
}

/** What one kill gives (bone, leather, components). `seed` makes the extra rolls repeatable (the world seed, for instance). */
export function islesSuiteKillDropV1(kill: IslesSuiteKillV1, seed: string, rules = ISLES_SUITE_REWARDS_RULES_V1,
  classOf: (species: string) => string | null = species => islesSuiteSpeciesClassV1(species, rules)): IslesSuiteMaterialsV1 {
  const none = {bone: 0, leather: 0, components: 0, fragments: 0};
  if (kill.fault) return none;
  const d = rules.drops, key = seed + "|" + kill.id;
  if (kill.kind === "person") {
    if (d.people.never.includes(kill.type) || !kill.armed) return none;
    const row = d.people.specialistTypes.includes(kill.type) ? d.people.specialists : d.people.armed;
    return {...none, components: row.components + (islesSuiteRollV1(key, 1) < row.extra ? 1 : 0)};
  }
  const cls = classOf(kill.type), row = cls ? d.animals[cls] : undefined;
  if (!row || (!row.bone && !row.leather)) return none;
  const factor = kill.legendary ? d.legendaryFactor : 1;
  const bone = (row.bone + (row.bone && islesSuiteRollV1(key, 2) < row.extra ? 1 : 0)) * factor;
  const leather = (row.leather + (islesSuiteRollV1(key, 3) < row.extra ? 1 : 0) + (kill.blade && row.leather ? d.bladeLeather : 0)) * factor;
  return {...none, bone, leather};
}

/** Adds materials (each stock capped). */
export function addIslesSuiteMaterialsV1(state: IslesSuiteRewardsStateV1, gained: Partial<IslesSuiteMaterialsV1>, rules = ISLES_SUITE_REWARDS_RULES_V1): IslesSuiteRewardsStateV1 {
  const m = state.materials, cap = rules.stockCap, add = (a: number, b: number | undefined, max: number) => Math.min(max, a + Math.max(0, Math.floor(b ?? 0)));
  return {...state, materials: {bone: add(m.bone, gained.bone, cap), leather: add(m.leather, gained.leather, cap), components: add(m.components, gained.components, cap),
    fragments: add(m.fragments, gained.fragments, rules.fragmentsTotal)}};
}

/** The kills of a frame: their materials added. Returns the new state and what was gained (for a note). */
export function applyIslesSuiteKillsV1(state: IslesSuiteRewardsStateV1, kills: readonly IslesSuiteKillV1[], seed: string, rules = ISLES_SUITE_REWARDS_RULES_V1):
  {state: IslesSuiteRewardsStateV1; gained: IslesSuiteMaterialsV1} {
  const gained = {bone: 0, leather: 0, components: 0, fragments: 0};
  for (const kill of kills) { const drop = islesSuiteKillDropV1(kill, seed, rules); gained.bone += drop.bone; gained.leather += drop.leather; gained.components += drop.components; }
  return {state: addIslesSuiteMaterialsV1(state, gained, rules), gained};
}

/** The reward part of the runtime's effects (IslesBibleEffectsV1 fits). */
export interface IslesSuiteRewardV1 { fragments?: number; components?: number; lairs?: readonly string[]; trials?: readonly string[]; revealMap?: readonly string[] }

/** Opens a lair (level 0) if the ship data knows it; a lair already open keeps its level. */
export function openIslesSuiteLairV1(state: IslesSuiteRewardsStateV1, lairId: string, travel: IslesHunterTravelRulesV1 = TRAVEL): IslesSuiteRewardsStateV1 {
  if (lairId in state.lairs || !travel.lairs.some(lair => lair.id === lairId)) return state;
  return {...state, lairs: {...state.lairs, [lairId]: 0}};
}

/** Applies the rewards of a side mission: fragments and components counted, lairs opened, trials unlocked, maps revealed. */
export function applyIslesSuiteRewardV1(state: IslesSuiteRewardsStateV1, reward: IslesSuiteRewardV1, rules = ISLES_SUITE_REWARDS_RULES_V1,
  travel: IslesHunterTravelRulesV1 = TRAVEL): {state: IslesSuiteRewardsStateV1; notes: string[]} {
  const notes: string[] = [];
  let s = addIslesSuiteMaterialsV1(state, {fragments: reward.fragments, components: reward.components}, rules);
  if (reward.fragments) notes.push("Fragment de l’autel : " + s.materials.fragments + " / " + rules.fragmentsTotal + ".");
  if (reward.components) notes.push("Composants : + " + reward.components + ".");
  for (const id of reward.lairs ?? []) {
    const lair = travel.lairs.find(item => item.id === id);
    if (!lair || id in s.lairs) continue;
    s = openIslesSuiteLairV1(s, id, travel);
    notes.push("Repaire gagné : " + lair.name + (lair.ship ? " (le vaisseau peut s’y poser)." : "."));
  }
  const trials = [...s.trials];
  for (const id of reward.trials ?? []) if (!trials.includes(id)) { trials.push(id); notes.push("Épreuve débloquée : " + id + "."); }
  const revealed = [...s.revealed];
  for (const island of reward.revealMap ?? []) for (const item of [island, ...(rules.reveal.from[island] ?? [])]) {
    if (revealed.includes(item)) continue;
    revealed.push(item);
    notes.push(item === "*" ? "Du sommet, tout l’archipel se dévoile sur la carte." : "Carte dévoilée : " + item + ".");
  }
  return {state: {...s, trials, revealed}, notes};
}

/** Whether the map of an island is revealed. */
export function islesSuiteIslandRevealedV1(state: IslesSuiteRewardsStateV1, island: string): boolean {
  return state.revealed.includes("*") || state.revealed.includes(island);
}

/** The ids of every open lair: those won, with those the mode discovered by walking in. */
export function islesSuiteOpenLairsV1(state: IslesSuiteRewardsStateV1, discovered: readonly string[] = []): string[] {
  return [...new Set([...discovered, ...Object.keys(state.lairs)])];
}

/** The lairs the ship may fly to: every open lair where it can land (never Calder nor a forbidden island). */
export function islesSuiteShipDestinationsV1(state: IslesSuiteRewardsStateV1, discovered: readonly string[] = [], travel: IslesHunterTravelRulesV1 = TRAVEL): IslesHunterLairV1[] {
  return islesHunterTravelDestinationsV1(travel, islesSuiteOpenLairsV1(state, discovered));
}

/** The level of a lair (0 when open but never upgraded), or null when it is not open. */
export function islesSuiteLairLevelV1(state: IslesSuiteRewardsStateV1, lairId: string, discovered: readonly string[] = []): number | null {
  return lairId in state.lairs ? state.lairs[lairId] : discovered.includes(lairId) ? 0 : null;
}

/** Whether a lair can go up one level now, and why not (French text for the UI). */
export function canUpgradeIslesSuiteLairV1(state: IslesSuiteRewardsStateV1, lairId: string, discovered: readonly string[] = [], rules = ISLES_SUITE_REWARDS_RULES_V1):
  {ok: boolean; next: IslesSuiteLairLevelV1 | null; missing: {bone: number; leather: number; components: number}; reason: string} {
  const level = islesSuiteLairLevelV1(state, lairId, discovered), none = {bone: 0, leather: 0, components: 0};
  if (level === null) return {ok: false, next: null, missing: none, reason: "Repaire inconnu."};
  const next = rules.upgrades.levels.find(item => item.level === level + 1) ?? null;
  if (!next) return {ok: false, next: null, missing: none, reason: "Repaire au niveau maximal."};
  const m = state.materials;
  const missing = {bone: Math.max(0, next.cost.bone - m.bone), leather: Math.max(0, next.cost.leather - m.leather), components: Math.max(0, next.cost.components - m.components)};
  const ok = !missing.bone && !missing.leather && !missing.components;
  return {ok, next, missing, reason: ok ? "" : "Il manque " + [missing.bone ? missing.bone + " os" : "", missing.leather ? missing.leather + " cuir" : "",
    missing.components ? missing.components + " composants" : ""].filter(Boolean).join(", ") + "."};
}

/** Upgrades a lair by one level, paying its cost. Unchanged state when it cannot. */
export function upgradeIslesSuiteLairV1(state: IslesSuiteRewardsStateV1, lairId: string, discovered: readonly string[] = [], rules = ISLES_SUITE_REWARDS_RULES_V1):
  {state: IslesSuiteRewardsStateV1; upgraded: boolean; message: string} {
  const check = canUpgradeIslesSuiteLairV1(state, lairId, discovered, rules);
  if (!check.ok || !check.next) return {state, upgraded: false, message: check.reason};
  const m = state.materials, c = check.next.cost;
  return {state: {...state, materials: {...m, bone: m.bone - c.bone, leather: m.leather - c.leather, components: m.components - c.components},
    lairs: {...state.lairs, [lairId]: check.next.level}}, upgraded: true, message: "Repaire amélioré (niveau " + check.next.level + ") : " + check.next.label + "."};
}

/** The services of a lair at its level: travel when the ship lands there, then one more per level. */
export function islesSuiteLairServicesV1(state: IslesSuiteRewardsStateV1, lairId: string, discovered: readonly string[] = [], rules = ISLES_SUITE_REWARDS_RULES_V1,
  travel: IslesHunterTravelRulesV1 = TRAVEL): {services: IslesSuiteLairServiceV1[]; labels: string[]; trophySlots: number; shipCallFactor: number} {
  const level = islesSuiteLairLevelV1(state, lairId, discovered);
  const services: IslesSuiteLairServiceV1[] = [];
  let trophySlots = 0, shipCallFactor = 1;
  if (level !== null) {
    if (islesSuiteShipDestinationsV1(state, discovered, travel).some(lair => lair.id === lairId)) services.push("travel");
    for (const item of rules.upgrades.levels) if (item.level <= level) {
      services.push(item.service);
      trophySlots += item.trophySlots ?? 0;
      shipCallFactor *= item.shipCallFactor ?? 1;
    }
  }
  return {services, labels: services.map(service => rules.upgrades.serviceLabels[service]), trophySlots, shipCallFactor};
}

/** Total cost to bring every lair of the ship data to the top level (the sink the economy is balanced against). */
export function islesSuiteUpgradeSinkV1(rules = ISLES_SUITE_REWARDS_RULES_V1, travel: IslesHunterTravelRulesV1 = TRAVEL): {bone: number; leather: number; components: number} {
  const one = rules.upgrades.levels.reduce((sum, item) => ({bone: sum.bone + item.cost.bone, leather: sum.leather + item.cost.leather, components: sum.components + item.cost.components}),
    {bone: 0, leather: 0, components: 0});
  const n = travel.lairs.length;
  return {bone: one.bone * n, leather: one.leather * n, components: one.components * n};
}
