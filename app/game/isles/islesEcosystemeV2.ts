/** The Isles V2 · the ecosystem simulated around the hunter (decision IA4, lot H).
 *
 * Two levels of detail. The archipelago is cut into square zones of `zone.meters`. Near the hunter (`zone.fullRadius`)
 * a zone is "complète": the live animals of islesFaunaV1 are its simulation, and its numbers only move with what
 * happens there (kills, birds taking off). Beyond, a zone is "agrégée": it keeps one ratio to its balance (1) per role
 * of the food chain (vegetation, herbivores, predators, scavengers, birds), its carrion and the pressure of the hunter,
 * and steps them by whole aggregated steps, a few zones per frame (round robin), catching up the game hours missed.
 * Those ratios multiply the populations of the island (islesEcosystemPopulationV1): a group of a fauna cell shows up
 * as its island and its zone allow (islesEcosystemeGroupPresentV2).
 *
 * Chain reactions near the hunter (islesEcosystemeReactV2): scavengers come to the carcasses he leaves, birds taking
 * off near him betray his position (a noise for the people), predators follow the smell of his blood along his trail.
 *
 * Pure and deterministic: no engine, no clock of the machine, no Math.random; the draws come from the seed and the
 * keys. For the frame budget the step updates the zones of the state in place (plain data: it can be saved). */
import {islesLookHashV1} from "./islesLivingLookV1";
import {islesEcosystemPlantGrowthV1, type IslesEcosystemRulesV1} from "./islesEcosystemV1";
import {islesEcosystemScentDriftV1} from "./islesEcosystemSensesV1";

/** A role of the food chain of a zone. */
export type IslesEcosystemeRoleV2 = "herbivore" | "predateur" | "charognard" | "oiseau";

/** Every number of the zone simulation (app/game/data/islesEcosystemeV2.json). Rates are per game day. */
export interface IslesEcosystemeDataV2 {
  version: number;
  zone: {meters: number; fullRadius: number; maxZones: number; zonesPerFrame: number; stepHours: number; maxCatchUpSteps: number; maxStepDays: number};
  site: {samples: number; water: string[]; defaultWater: [number, number]; fullWaterShare: number};
  /** Guild of islesEcosystemV1 → role (`note` is ignored). */
  roles: Record<string, string>;
  chain: {vegRegrow: number; graze: number; vegRange: [number, number]; herbGrowth: number; herbDecline: number; herbPredation: number;
    predGrowth: number; predDecline: number; scavGrowth: number; scavDecline: number; scavCarrionKg: number; scavCarrionGain: number;
    birdGrowth: number; birdDecline: number; seedShare: number; immigration: number; dry: {growthBelow: number; severity: number};
    carrionDecay: number; carrionEaten: number; max: number};
  hunt: {killShare: Record<IslesEcosystemeRoleV2, number>; pressurePerKill: number; pressureHalfLifeDays: number; avoid: number; edible: number};
  presence: {min: number; max: number};
  status: {emptyBelow: number; backAbove: number; text: {vide: string; retour: string}};
  reactions: {
    carcass: {lifeHours: number; maxCarcasses: number; scavengerDelayMinutes: number; attractMeters: number; arriveMeters: number; spread: number; text: string};
    blood: {hurtSeconds: number; trailMeters: number; trailSeconds: number; trailPoints: number; meters: number; downwind: number; cooldownSeconds: number; text: string};
    birds: {betrayMeters: number; noiseMeters: number; ratioRange: [number, number]; cooldownSeconds: number; zoneLoss: number; text: string};
  };
  save: {maxZones: number; epsilon: number};
}

/** The rules: the data, the ecosystem of the archipelago, the role and the scavenging of every species. */
export interface IslesEcosystemeRulesV2 {
  data: IslesEcosystemeDataV2;
  eco: IslesEcosystemRulesV1;
  role: Record<string, IslesEcosystemeRoleV2>;
  /** Species drawn to a carcass (scavengers, and the predators that eat carrion). */
  scavenger: Record<string, boolean>;
}

/** One zone: ratios to its balance (1) and what lies there. */
export interface IslesEcosystemeZoneV2 {
  key: string; islandId: string; cx: number; cz: number;
  /** Share of water points, 0..1 (fixed by the site). */
  water: number;
  veg: number; herb: number; pred: number; scav: number; bird: number;
  /** Carrion on the ground, in kilos. */
  carrion: number;
  /** Pressure of the hunter (kills), fading by half every `hunt.pressureHalfLifeDays`. */
  pressure: number;
  /** Game hour the zone was last brought to. */
  hours: number;
  /** Told empty (hysteresis of `status`). */
  empty: boolean;
  /** Held by the live animals during the last step. */
  full: boolean;
}

/** A carcass left by the hunter. */
export interface IslesEcosystemeCarcassV2 { id: number; species: string; islandId: string; key: string; x: number; z: number; hours: number; kg: number; told: boolean }

/** Everything the zone simulation remembers. */
export interface IslesEcosystemeStateV2 {
  seed: number;
  zones: Record<string, IslesEcosystemeZoneV2>;
  /** Keys of the zones, in the order of the round robin. */
  order: string[];
  cursor: number;
  carcasses: IslesEcosystemeCarcassV2[];
  nextCarcass: number;
  /** Blood left by the hunter, oldest first (clock of the reactions, in seconds). */
  blood: {x: number; z: number; seconds: number}[];
  /** Clock of the last betrayal told, and of the last smell told per animal. */
  betrayAt: number;
  smelt: Record<string, number>;
  /** Zone of the hunter at the last step (its neighbours exist). */
  hunterZone: string;
}

/** What the zone simulation tells the game. */
export interface IslesEcosystemeEventV2 { type: "vide" | "retour" | "charognards" | "sang" | "envol"; text: string; x: number; z: number; key?: string }

/** The water of a site, 0..1 (sampled from the map by the game). */
export type IslesEcosystemeSiteV2 = (x: number, z: number) => {water: number};

/** A steering order: the animal walks to (x, z). */
export interface IslesEcosystemeSteerV2 { id: string; x: number; z: number; why: "charogne" | "sang" }

/** A live animal as the reactions see it (islesFaunaV1 animals fit). */
export interface IslesEcosystemeAnimalV2 { id: string; species: string; x: number; z: number; dead: boolean; airborne: boolean; state: string; alarm: number }

/** What the profile keeps: the game hour, and the zones off balance: `[water, veg, herb, pred, scav, bird, carrion, pressure, empty]`. */
export interface IslesEcosystemeSaveV2 { v: 2; hours: number; zones: Record<string, number[]> }

const ROLES: readonly string[] = ["herbivore", "predateur", "charognard", "oiseau"];
const FIELD: Record<IslesEcosystemeRoleV2, "herb" | "pred" | "scav" | "bird"> = {herbivore: "herb", predateur: "pred", charognard: "scav", oiseau: "bird"};
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const round3 = (value: number) => Math.round(value * 1000) / 1000;

/** Builds the rules from the data and the ecosystem of the archipelago. */
export function createIslesEcosystemeRulesV2(data: IslesEcosystemeDataV2, eco: IslesEcosystemRulesV1): IslesEcosystemeRulesV2 {
  const role: Record<string, IslesEcosystemeRoleV2> = {}, scavenger: Record<string, boolean> = {};
  const carrion = new Set(Object.entries(eco.data.resources).filter(([, spec]) => typeof spec === "object" && spec.carrion).map(([id]) => id));
  for (const [id, profile] of Object.entries(eco.profiles)) {
    const r = data.roles[profile.guild];
    if (profile.aquatic || !profile.simulated || !r || !ROLES.includes(r)) continue;
    role[id] = r as IslesEcosystemeRoleV2;
    if (r === "charognard" || (r === "predateur" && profile.resources.some(item => carrion.has(item)))) scavenger[id] = true;
  }
  return {data, eco, role, scavenger};
}

/** Role of a species in the zones, or null when the zones do not follow it (marine, livestock, unknown). */
export function islesEcosystemeRoleV2(rules: IslesEcosystemeRulesV2, species: string): IslesEcosystemeRoleV2 | null {
  return rules.role[species] ?? null;
}

/** A new state, with the zones kept by the profile (brought to their saved hour). */
export function createIslesEcosystemeV2(rules: IslesEcosystemeRulesV2, seed: number, saved?: IslesEcosystemeSaveV2 | null): IslesEcosystemeStateV2 {
  const state: IslesEcosystemeStateV2 = {seed, zones: {}, order: [], cursor: 0, carcasses: [], nextCarcass: 1, blood: [], betrayAt: -Infinity, smelt: {}, hunterZone: ""};
  if (saved) for (const [key, n] of Object.entries(saved.zones)) {
    const parts = key.split("|"), cx = Number(parts[1]), cz = Number(parts[2]);
    if (parts.length !== 3 || !Number.isInteger(cx) || !Number.isInteger(cz)) continue;
    insert(state, rules, {key, islandId: parts[0], cx, cz, water: n[0], veg: n[1], herb: n[2], pred: n[3], scav: n[4], bird: n[5], carrion: n[6], pressure: n[7], hours: saved.hours, empty: n[8] === 1, full: false});
  }
  return state;
}

/** Zone coordinates of a point. */
function cellOf(rules: IslesEcosystemeRulesV2, x: number, z: number): [number, number] {
  const size = rules.data.zone.meters;
  return [Math.floor(x / size), Math.floor(z / size)];
}

/** Key of the zone of a point of an island. */
export function islesEcosystemeZoneKeyV2(rules: IslesEcosystemeRulesV2, islandId: string, x: number, z: number): string {
  const [cx, cz] = cellOf(rules, x, z);
  return islandId + "|" + cx + "|" + cz;
}

/** The zone of a point, or null when it was never touched (it then stands at its balance). */
export function islesEcosystemeZoneV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, islandId: string, x: number, z: number): IslesEcosystemeZoneV2 | null {
  return state.zones[islesEcosystemeZoneKeyV2(rules, islandId, x, z)] ?? null;
}

/** How far a zone stands from its balance (the zones closest to it are forgotten first). */
function deviation(zone: IslesEcosystemeZoneV2): number {
  return Math.max(Math.abs(zone.veg - 1), Math.abs(zone.herb - 1), Math.abs(zone.pred - 1), Math.abs(zone.scav - 1), Math.abs(zone.bird - 1), zone.carrion / 100, zone.pressure);
}

function insert(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, zone: IslesEcosystemeZoneV2): void {
  if (state.order.length >= rules.data.zone.maxZones) {
    let worst = -1, best = Infinity;
    for (let i = 0; i < state.order.length; i++) {
      const other = state.zones[state.order[i]];
      if (other.full) continue;
      const d = deviation(other);
      if (d < best) { best = d; worst = i; }
    }
    if (worst < 0) return;
    delete state.zones[state.order[worst]];
    state.order.splice(worst, 1);
    if (state.cursor > worst) state.cursor--;
  }
  state.zones[zone.key] = zone;
  state.order.push(zone.key);
}

/** The zone of a point, created at its balance when it is new. Water comes from `siteAt` or from the seed. */
export function islesEcosystemeTouchV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, at: {islandId: string; x: number; z: number}, hours: number, siteAt?: IslesEcosystemeSiteV2): IslesEcosystemeZoneV2 {
  const [cx, cz] = cellOf(rules, at.x, at.z), key = at.islandId + "|" + cx + "|" + cz, known = state.zones[key];
  if (known) return known;
  const size = rules.data.zone.meters, range = rules.data.site.defaultWater;
  const water = siteAt ? clamp(siteAt((cx + 0.5) * size, (cz + 0.5) * size).water, 0, 1) : range[0] + (range[1] - range[0]) * islesLookHashV1(key + "|" + state.seed, 61);
  const zone: IslesEcosystemeZoneV2 = {key, islandId: at.islandId, cx, cz, water: round3(water), veg: 1, herb: 1, pred: 1, scav: 1, bird: 1, carrion: 0, pressure: 0, hours, empty: false, full: false};
  insert(state, rules, zone);
  return state.zones[key] ?? zone;
}

/** Share of water points of a zone sampled from the map tiles: `samples` × `samples` tiles, the water kinds of the data. */
export function islesEcosystemeSiteFromTilesV2(rules: IslesEcosystemeRulesV2, kindAt: (x: number, z: number) => string): IslesEcosystemeSiteV2 {
  const site = rules.data.site, water = new Set(site.water), n = Math.max(1, site.samples), size = rules.data.zone.meters;
  return (x, z) => {
    let wet = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (water.has(kindAt(x + ((i + 0.5) / n - 0.5) * size, z + ((j + 0.5) / n - 0.5) * size))) wet++;
    return {water: clamp(wet / (n * n) / Math.max(1e-6, site.fullWaterShare), 0, 1)};
  };
}

/** Relaxes `value` toward `target` over `dt` days: growth (seeded by the share already there, helped by immigration) or decline. */
function relax(value: number, target: number, growth: number, decline: number, seed: number, immigration: number, dt: number): number {
  const rate = value < target ? growth * Math.max(seed, value / Math.max(1e-6, target)) + immigration : decline;
  return target + (value - target) * Math.exp(-rate * dt);
}

/** One aggregated step of `dt` days of a zone. `growth` is the growth of the plants (0..1). */
function stepZone(rules: IslesEcosystemeRulesV2, z: IslesEcosystemeZoneV2, dt: number, growth: number): void {
  const c = rules.data.chain, h = rules.data.hunt, max = c.max;
  const shy = 1 / (1 + h.avoid * z.pressure), dry = clamp((c.dry.growthBelow - growth) / Math.max(1e-6, c.dry.growthBelow), 0, 1);
  const thirst = 1 - c.dry.severity * dry * (1 - z.water), imm = c.immigration * shy, seed = c.seedShare;
  const vegTarget = clamp(1 + c.graze * (1 - z.herb), c.vegRange[0], c.vegRange[1]);
  const herbTarget = clamp(z.veg * thirst * shy * (1 - c.herbPredation * (z.pred - 1)), 0, max);
  const predTarget = clamp(z.herb * shy, 0, max);
  const scavTarget = clamp(1 + c.scavCarrionGain * z.carrion / Math.max(1e-6, c.scavCarrionKg), 0, max);
  const birdTarget = clamp(z.veg, 0, max);
  z.veg = relax(z.veg, vegTarget, c.vegRegrow * Math.max(0.1, growth), c.vegRegrow, 1, 0, dt);
  z.herb = relax(z.herb, herbTarget, c.herbGrowth, c.herbDecline, seed, imm, dt);
  z.pred = relax(z.pred, predTarget, c.predGrowth, c.predDecline, seed, imm, dt);
  z.scav = relax(z.scav, scavTarget, c.scavGrowth, c.scavDecline, seed, imm, dt);
  z.bird = relax(z.bird, birdTarget, c.birdGrowth, c.birdDecline, seed, imm, dt);
  z.carrion = z.carrion * Math.exp(-(c.carrionDecay + c.carrionEaten * z.scav) * dt);
  if (z.carrion < 0.05) z.carrion = 0;
  z.pressure = z.pressure * Math.pow(0.5, dt / Math.max(1e-6, h.pressureHalfLifeDays));
  if (z.pressure < 1e-3) z.pressure = 0;
}

/** The status of a zone after a change: empty when its herbivores fall below `emptyBelow`, back above `backAbove`. */
function status(rules: IslesEcosystemeRulesV2, z: IslesEcosystemeZoneV2, events: IslesEcosystemeEventV2[]): void {
  const s = rules.data.status, size = rules.data.zone.meters, x = (z.cx + 0.5) * size, at = (z.cz + 0.5) * size;
  if (!z.empty && z.herb < s.emptyBelow) { z.empty = true; events.push({type: "vide", text: s.text.vide, x, z: at, key: z.key}); }
  else if (z.empty && z.herb > s.backAbove) { z.empty = false; events.push({type: "retour", text: s.text.retour, x, z: at, key: z.key}); }
}

/** One frame of the zone simulation. The zones around the hunter exist (created at their balance) and are full;
 * `zonesPerFrame` zones of the round robin catch up their missed game hours by aggregated steps. `growthAt` overrides
 * the growth of the plants of islesEcosystemV1 (tests). Returns the events and the number of zones stepped. */
export function stepIslesEcosystemeV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, at: {hours: number; hunter: {x: number; z: number; islandId: string | null};
  siteAt?: IslesEcosystemeSiteV2; growthAt?: (islandId: string, day: number) => number}): {state: IslesEcosystemeStateV2; events: IslesEcosystemeEventV2[]; stepped: number} {
  const zone = rules.data.zone, events: IslesEcosystemeEventV2[] = [], hunter = at.hunter, size = zone.meters;
  const fullRadius = zone.fullRadius, reach = Math.ceil(fullRadius / size);
  // The neighbourhood of the hunter, only when he changes zone.
  if (hunter.islandId) {
    const here = islesEcosystemeZoneKeyV2(rules, hunter.islandId, hunter.x, hunter.z);
    if (here !== state.hunterZone) {
      state.hunterZone = here;
      const [hx, hz] = cellOf(rules, hunter.x, hunter.z);
      for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
        const cx = hx + dx, cz = hz + dz, d = Math.hypot((cx + 0.5) * size - hunter.x, (cz + 0.5) * size - hunter.z);
        if (d <= fullRadius + size) islesEcosystemeTouchV2(state, rules, {islandId: hunter.islandId, x: (cx + 0.5) * size, z: (cz + 0.5) * size}, at.hours, at.siteAt);
      }
    }
  }
  const count = Math.min(state.order.length, zone.zonesPerFrame), stepDays = zone.stepHours / 24;
  let stepped = 0;
  for (let i = 0; i < count; i++) {
    if (state.cursor >= state.order.length) state.cursor = 0;
    const z = state.zones[state.order[state.cursor++]];
    z.full = Math.hypot((z.cx + 0.5) * size - hunter.x, (z.cz + 0.5) * size - hunter.z) <= fullRadius;
    const elapsed = (at.hours - z.hours) / 24;
    // A full zone is held by the live animals; a zone in the future (a clock set back) restarts from now.
    if (z.full || elapsed < 0) { z.hours = at.hours; continue; }
    if (elapsed < stepDays) continue;
    const steps = Math.min(zone.maxCatchUpSteps, Math.ceil(elapsed / stepDays)), dt = Math.min(zone.maxStepDays, elapsed / steps);
    const day = at.hours / 24, growth = at.growthAt ? at.growthAt(z.islandId, day) : islesEcosystemPlantGrowthV1(rules.eco, z.islandId, day);
    for (let s = 0; s < steps; s++) stepZone(rules, z, dt, growth);
    z.hours = at.hours;
    status(rules, z, events);
    stepped++;
  }
  return {state, events, stepped};
}

/** Counts of the zones held by the live animals and of the aggregated ones, for the debug panel and the tests. */
export function islesEcosystemeLodV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, hunter: {x: number; z: number}): {full: number; aggregated: number} {
  const size = rules.data.zone.meters;
  let full = 0;
  for (const key of state.order) { const z = state.zones[key]; if (Math.hypot((z.cx + 0.5) * size - hunter.x, (z.cz + 0.5) * size - hunter.z) <= rules.data.zone.fullRadius) full++; }
  return {full, aggregated: state.order.length - full};
}

/** Ratio to its balance of the population of a species in the zone of a point (1 for a zone never touched or a species not followed). */
export function islesEcosystemeRatioV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, islandId: string, species: string, x: number, z: number): number {
  const role = rules.role[species];
  if (!role) return 1;
  const zone = islesEcosystemeZoneV2(state, rules, islandId, x, z);
  return zone ? zone[FIELD[role]] : 1;
}

/** Whether a group of a fauna cell shows up in its zone: a zone at a fifth of its herbivores shows about one group in
 * five. The draw comes from the key of the group: the same groups are missing on every client. */
export function islesEcosystemeGroupPresentV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, group: {key: string; species: string; islandId: string; members: readonly {x: number; z: number}[]}): boolean {
  const first = group.members[0];
  if (!first || !rules.role[group.species]) return true;
  const p = rules.data.presence, ratio = clamp(islesEcosystemeRatioV2(state, rules, group.islandId, group.species, first.x, first.z), p.min, p.max);
  return ratio >= p.max || islesLookHashV1(group.key + "|" + group.species + "|v2", 53) < ratio;
}

/** A kill of the hunter: the zone loses its share of the role, the pressure rises, and the body stays as a carcass
 * (carrion of the zone, a lure for the scavengers). */
export function islesEcosystemeKillV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, kill: {islandId: string; species: string; x: number; z: number; hours: number; seconds: number; left?: boolean}): {state: IslesEcosystemeStateV2; events: IslesEcosystemeEventV2[]} {
  const events: IslesEcosystemeEventV2[] = [], role = rules.role[kill.species];
  if (!role) return {state, events};
  const h = rules.data.hunt, zone = islesEcosystemeTouchV2(state, rules, kill, kill.hours), field = FIELD[role];
  zone[field] = Math.max(0, zone[field] - h.killShare[role]);
  zone.pressure += h.pressurePerKill;
  if (kill.left !== false) {
    const kg = (rules.eco.profiles[kill.species]?.mass ?? 0) * h.edible;
    if (kg > 0) {
      zone.carrion += kg;
      state.carcasses.push({id: state.nextCarcass++, species: kill.species, islandId: kill.islandId, key: zone.key, x: kill.x, z: kill.z, hours: kill.hours, kg, told: false});
      if (state.carcasses.length > rules.data.reactions.carcass.maxCarcasses) state.carcasses.shift();
    }
  }
  status(rules, zone, events);
  return {state, events};
}

const label = (rules: IslesEcosystemeRulesV2, species: string) => rules.eco.species[species]?.label ?? rules.eco.profiles[species]?.label ?? species;
const calm = (a: IslesEcosystemeAnimalV2) => !a.dead && !a.airborne && a.alarm <= 0 && (a.state === "idle" || a.state === "wander");

/** The chain reactions near the hunter, once per frame after the fauna step:
 * - carcasses rot away; `scavengerDelayMinutes` after the kill the scavengers near a carcass walk to it (told once);
 * - while the hunter bleeds he leaves blood points; a calm predator whose nose catches one (farther downwind) walks to
 *   the nearest, then to the next fresher one: it follows his trail (told once per animal and cooldown);
 * - birds taking off near the hunter betray him: the reach of the noise the people hear (scaled by the birds of the
 *   zone), and the zone loses a few birds.
 * `seconds` is a clock of the game in seconds; `wind` blows toward (x, z), or null when calm. */
export function islesEcosystemeReactV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2, input: {hours: number; seconds: number;
  hunter: {x: number; z: number; islandId: string | null; bleeding: boolean}; wind: {x: number; z: number} | null;
  animals: readonly IslesEcosystemeAnimalV2[]; flushed: readonly {species: string; x: number; z: number}[]}): {steer: IslesEcosystemeSteerV2[]; noise: number; events: IslesEcosystemeEventV2[]} {
  const r = rules.data.reactions, steer: IslesEcosystemeSteerV2[] = [], events: IslesEcosystemeEventV2[] = [], taken = new Set<string>();
  // Carcasses.
  state.carcasses = state.carcasses.filter(c => input.hours - c.hours <= r.carcass.lifeHours && input.hours >= c.hours - 1);
  for (const c of state.carcasses) {
    if ((input.hours - c.hours) * 60 < r.carcass.scavengerDelayMinutes) continue;
    let first: string | null = null;
    for (const a of input.animals) {
      if (taken.has(a.id) || !rules.scavenger[a.species] || a.dead || a.alarm > 0 || (a.state !== "idle" && a.state !== "wander")) continue;
      const d = Math.hypot(a.x - c.x, a.z - c.z);
      if (d > r.carcass.attractMeters || d <= r.carcass.arriveMeters + r.carcass.spread) continue;
      const angle = islesLookHashV1(a.id + "|" + c.id, 71) * Math.PI * 2, radius = islesLookHashV1(a.id + "|" + c.id, 72) * r.carcass.spread;
      steer.push({id: a.id, x: c.x + Math.sin(angle) * radius, z: c.z + Math.cos(angle) * radius, why: "charogne"});
      taken.add(a.id);
      first ??= a.species;
    }
    if (first && !c.told) { c.told = true; events.push({type: "charognards", text: r.carcass.text.replace("{label}", label(rules, first)), x: c.x, z: c.z}); }
  }
  // Blood.
  const b = r.blood, trail = state.blood.filter(p => input.seconds - p.seconds <= b.trailSeconds && p.seconds <= input.seconds);
  if (input.hunter.bleeding) {
    const last = trail[trail.length - 1];
    if (!last || Math.hypot(last.x - input.hunter.x, last.z - input.hunter.z) >= b.trailMeters) trail.push({x: input.hunter.x, z: input.hunter.z, seconds: input.seconds});
    while (trail.length > b.trailPoints) trail.shift();
  }
  state.blood = trail;
  for (const [id, at] of Object.entries(state.smelt)) if (input.seconds - at > b.cooldownSeconds || at > input.seconds) delete state.smelt[id];
  if (trail.length) for (const a of input.animals) {
    if (taken.has(a.id) || rules.role[a.species] !== "predateur" || !calm(a)) continue;
    let near = -1, nearD = Infinity;
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i], d = Math.hypot(a.x - p.x, a.z - p.z), drift = input.wind ? islesEcosystemScentDriftV1(input.wind, p, a) : 0;
      if (d <= b.meters * (1 + b.downwind * drift) && d < nearD) { near = i; nearD = d; }
    }
    if (near < 0) continue;
    // At a point already: on to the next fresher one.
    const target = nearD <= b.trailMeters && near + 1 < trail.length ? trail[near + 1] : trail[near];
    steer.push({id: a.id, x: target.x, z: target.z, why: "sang"});
    taken.add(a.id);
    if (state.smelt[a.id] === undefined) { state.smelt[a.id] = input.seconds; events.push({type: "sang", text: b.text.replace("{label}", label(rules, a.species)), x: a.x, z: a.z}); }
  }
  // Birds.
  let noise = 0, betrayer: {species: string; x: number; z: number} | null = null;
  for (const f of input.flushed) {
    if (Math.hypot(f.x - input.hunter.x, f.z - input.hunter.z) > r.birds.betrayMeters) continue;
    const zone = input.hunter.islandId ? islesEcosystemeTouchV2(state, rules, {islandId: input.hunter.islandId, x: f.x, z: f.z}, input.hours) : null;
    noise = Math.max(noise, r.birds.noiseMeters * clamp(zone ? zone.bird : 1, r.birds.ratioRange[0], r.birds.ratioRange[1]));
    if (zone) zone.bird = Math.max(0, zone.bird - r.birds.zoneLoss);
    betrayer ??= f;
  }
  if (betrayer && (input.seconds - state.betrayAt >= r.birds.cooldownSeconds || input.seconds < state.betrayAt)) {
    state.betrayAt = input.seconds;
    events.push({type: "envol", text: r.birds.text.replace("{label}", label(rules, betrayer.species)), x: betrayer.x, z: betrayer.z});
  }
  return {steer, noise, events};
}

/** Applies a steering order to a live animal of islesFaunaV1: it walks to the point and makes it its home for a while. */
export function islesEcosystemeSteerV2(animal: {state: string; goalX: number; goalZ: number; homeX: number; homeZ: number; timer: number}, steer: IslesEcosystemeSteerV2): void {
  animal.state = "wander"; animal.goalX = steer.x; animal.goalZ = steer.z; animal.timer = 12;
  if (steer.why === "charogne") { animal.homeX = steer.x; animal.homeZ = steer.z; }
}

/** The zones off balance as the profile keeps them (the farthest from balance first, at most `save.maxZones`). */
export function exportIslesEcosystemeV2(state: IslesEcosystemeStateV2, rules: IslesEcosystemeRulesV2): IslesEcosystemeSaveV2 {
  const s = rules.data.save, kept = state.order.map(key => state.zones[key]).filter(z => deviation(z) > s.epsilon)
    .sort((a, b) => deviation(b) - deviation(a) || (a.key < b.key ? -1 : 1)).slice(0, s.maxZones);
  let hours = 0;
  for (const key of state.order) hours = Math.max(hours, state.zones[key].hours);
  const zones: Record<string, number[]> = {};
  for (const z of kept) zones[z.key] = [z.water, z.veg, z.herb, z.pred, z.scav, z.bird, z.carrion, z.pressure, z.empty ? 1 : 0].map(round3);
  return {v: 2, hours: round3(hours), zones};
}

/** Reads a stored zone save; anything that is not one gives null, a bad zone is dropped. */
export function migrateIslesEcosystemeV2(raw: unknown): IslesEcosystemeSaveV2 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (value.v !== 2 || typeof value.hours !== "number" || !Number.isFinite(value.hours) || value.hours < 0 || value.hours > 1e8) return null;
  if (!value.zones || typeof value.zones !== "object" || Array.isArray(value.zones)) return null;
  const zones: Record<string, number[]> = {};
  for (const [key, list] of Object.entries(value.zones as Record<string, unknown>).slice(0, 400)) {
    const parts = key.split("|");
    if (key.length > 60 || parts.length !== 3 || !Number.isInteger(Number(parts[1])) || !Number.isInteger(Number(parts[2]))) continue;
    if (!Array.isArray(list) || list.length !== 9 || !list.every(n => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1e5)) continue;
    zones[key] = (list as number[]).map((n, i) => i === 8 ? (n === 1 ? 1 : 0) : i === 0 ? clamp(round3(n), 0, 1) : round3(n));
  }
  return {v: 2, hours: round3(value.hours), zones};
}
