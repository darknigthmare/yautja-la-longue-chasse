/**
 * The Isles V1 · mode Infestation · the hive (answers 25 to 32, 37 to 40 and 49 of the third brief). Data:
 * app/game/data/islesInfestationHiveV1.json; no value of play lives in this code.
 *
 * Pure and deterministic: the time is given (`seconds`), the chance comes from a seeded generator kept in the state,
 * and the simulation runs in fixed ticks whatever the length of a frame. Nothing here knows the scene, the save file
 * or the modules that hatch the creatures: the caller gives what exists (adult creatures, hosts, shelters, the grid)
 * and receives what the hive decided (events, changed cells of resin, orders).
 *
 * 1. Site. The first adult founds the mother hive in the sheltered place nearest to where it was born (sewers, metro,
 *    cave, lava tube, factory basement, wreck); with no shelter in reach, a nest in the open.
 * 2. Growth. Abductors bring hosts; a host is glued near an egg and a creature is born of it. Each host brought speeds
 *    the resin up for a while. Off the hunter's sight everything is counted per hive and per caste (`pool`); only the
 *    creatures near him are individuals (`individuals`, islesInfestationHiveMaterialiseV1).
 * 3. Queen. At a size, one creature moults into a queen (killable while it moults). Still, she lays; attacked or
 *    approached, she tears herself free and fights (the boss of her hive), then settles again when left alone.
 * 4. Nests and rivals. The resin carries the hive to secondary nests. When the game lasts and a nest stands far from
 *    the heart, it takes a queen of its own: a rival hive. Two hives fight as the situation allows: a front where their
 *    resins touch (cells change hands, creatures die on both sides), raids when they are only near (eggs and hosts are
 *    stolen), and a duel of queens when one is clearly the weaker; the loser is absorbed.
 * 5. Humans. The alert climbs five levels; armed humans and ARGOS shoot the creatures (and the hunter, from a level);
 *    ARGOS captures specimens, and a breach sets them free, which can start the infestation again; the island is
 *    evacuated by its ports and airports, which starves the hive. The fauna flees the resin and grows scarce.
 * 6. Never a child: a host flagged `child` is ignored everywhere, whatever the caller sends.
 */
import data from "../data/islesInfestationHiveV1.json";
import {
  islesInfestationCasteOrderV1, islesInfestationCastePickV1, islesInfestationCasteSumV1, islesInfestationCasteTotalV1,
  type IslesInfestationCasteCountsV1, type IslesInfestationCasteRulesV1, type IslesInfestationOrderV1,
} from "./islesInfestationCastesV1";
import {
  createIslesInfestationResinV1, islesInfestationGridCellV1, islesInfestationGridNearestV1, islesInfestationGridPointV1,
  islesInfestationResinAddSourceV1, islesInfestationResinBorderV1, islesInfestationResinBurnV1, islesInfestationResinCellsV1,
  islesInfestationResinCoverageV1, islesInfestationResinDrainV1, islesInfestationResinDropSourceV1, islesInfestationResinLoadV1,
  islesInfestationResinPushV1, islesInfestationResinSaveV1, islesInfestationResinSensesV1, islesInfestationResinStepV1,
  islesInfestationResinTransferV1, ISLES_INFESTATION_TERRAINS_V1,
  type IslesInfestationGridV1, type IslesInfestationResinRulesV1, type IslesInfestationResinSaveV1, type IslesInfestationResinStateV1,
} from "./islesInfestationResinV1";

/** Who a host is for the hive and for the three camps. */
export type IslesInfestationHostKindV1 = "civil" | "arme" | "argos" | "faune" | "bad-blood";
export type IslesInfestationHostSizeV1 = "small" | "medium" | "large";
/** A camp, for islesInfestationHiveStanceV1. */
export type IslesInfestationFactionV1 = IslesInfestationHostKindV1 | "creature" | "chasseur" | "enfant";
export type IslesInfestationStanceV1 = "attaque" | "enleve" | "capture" | "fuit" | "ignore";

/** A living host of the island, or a group of the same kind in one place (`count`). */
export interface IslesInfestationHostV1 {
  id: string; species: string; kind: IslesInfestationHostKindV1; x: number; z: number;
  count?: number; size?: IslesInfestationHostSizeV1;
  /** Traits its creature inherits (given by the DNA of the species), used to choose a caste. */
  traits?: string[];
  /** Never a target, never a host. */
  child?: boolean;
}

/** An adult creature the caller simulates as an individual. */
export interface IslesInfestationAdultV1 {
  id: string; hostSpecies: string; x: number; z: number; traits?: string[];
  /** The host it drags, if any. */
  carrying?: string | null;
}

/** A sheltered place where a hive can settle. */
export interface IslesInfestationShelterV1 { id: string; kind: string; label: string; x: number; z: number }
/** A way off the island. */
export interface IslesInfestationExitV1 { id: string; kind: "port" | "aeroport"; x: number; z: number }

export interface IslesInfestationHiveRulesV1 {
  grid: {cellMeters: number};
  load: {tickSeconds: number; maxTicksPerStep: number; individualRadiusMeters: number; maxIndividuals: number; spawnRingMeters: number};
  site: {maxDistanceMeters: number; openAir: {kind: string; label: string}; kinds: Record<string, {label: string; preference: number}>; fromUnderground: Record<string, string>};
  enrol: {rangeMeters: number; defaultSpecies: string};
  resin: IslesInfestationResinRulesV1;
  castes: IslesInfestationCasteRulesV1;
  queen: {
    name: string; moultSize: number; moultSeconds: number; moultHealth: number; health: number; moultCooldownSeconds: number;
    layIntervalSeconds: number; eggCap: number; eggCapPerSize: number; detachRadiusMeters: number; reattachSeconds: number; strength: number; moultCaste: string;
  };
  cocoon: {ringMeters: number; openSeconds: number; gestationSeconds: Record<IslesInfestationHostSizeV1, number>; growSeconds: number; defaultSize: IslesInfestationHostSizeV1};
  abduction: {
    perMinute: number; rangeMeters: number; rangePerScout: number; maxRangeMeters: number; saturation: number;
    /** Hosts a hive keeps glued while they wait for an egg: its abductors bring no more. */
    larder: {base: number; perSize: number};
    weights: Record<IslesInfestationHostKindV1, number>; resist: Record<IslesInfestationHostKindV1, number>;
    badBloodMinStrength: number; eggCarryPerMinute: number; eggCarryRangeMeters: number;
  };
  nests: {sizePerNest: number; max: number; needsQueen: boolean; minDistanceMeters: number; checkSeconds: number; label: string};
  rivals: {minSeconds: number; minDistanceMeters: number; minSize: number; max: number; share: number; cooldownSeconds: number; checkSeconds: number};
  war: {
    tickSeconds: number;
    front: {cellsPerTick: number; lossesPerTick: number};
    raid: {rangeMeters: number; intervalSeconds: number; eggs: number; cocoons: number; lossChance: number};
    duel: {ratio: number; minCells: number; afterFrontSeconds: number; seconds: number; exponent: number; winnerHealthLoss: number};
    absorb: {share: number};
  };
  humans: {
    heat: {abductionCivil: number; abductionOther: number; perCreaturePerMinute: number; perCoveragePerMinute: number; sighting: number; decayPerMinute: number};
    levels: {level: number; label: string; heat: number; armedKillsPerMinute: number; capturesPerMinute: number; evacuationPerMinute: number; hunterShot: boolean; text: string}[];
    evacuation: {steps: number; exitClosedDensity: number};
    argos: {breachChancePerMinutePerSpecimen: number; maxSpecimens: number};
    stance: Record<string, Record<string, IslesInfestationStanceV1>>;
    hunterShotStances: string[];
  };
  fauna: {fleeRadiusMeters: number; defendSizes: string[]; perAbduction: number; coverageWeight: number; minDensity: number; recoveryPerMinute: number};
  text: Record<string, string>;
}

/** The rules of the data file. */
export const ISLES_INFESTATION_HIVE_RULES_V1 = data as unknown as IslesInfestationHiveRulesV1;

export type IslesInfestationQueenStateV1 = "none" | "moulting" | "laying" | "detached";

/** A host glued to a wall near an egg. The hunter may free it or end it (islesInfestationHiveFreeCocoonV1, ...FinishCocoonV1). */
export interface IslesInfestationCocoonV1 {
  id: string; hostId: string; species: string; kind: IslesInfestationHostKindV1; size: IslesInfestationHostSizeV1; traits: string[];
  x: number; z: number;
  /** Heart or nest it is glued in. */
  nest: string;
  /** An egg stands in front of it. */
  egg: boolean;
  /** Seconds before a creature is born of it (counts only once it has an egg). */
  seconds: number;
  /** Below this many seconds left, the parasite is in the host: freeing it is no longer enough. */
  implantAt: number;
}

export interface IslesInfestationNestV1 { id: string; kind: string; label: string; x: number; z: number; cell: number }

export interface IslesInfestationHiveV1 {
  /** Owner of its resin (islesInfestationResinV1). */
  index: number;
  id: string; kind: "mother" | "rival"; parent: string | null; alive: boolean; bornAt: number;
  /** Its heart: where the queen is. */
  site: IslesInfestationNestV1;
  nests: IslesInfestationNestV1[];
  /** Creatures counted, not simulated one by one. */
  pool: IslesInfestationCasteCountsV1;
  /** Creatures of the hive that are individuals near the hunter. */
  out: IslesInfestationCasteCountsV1;
  /** Living creatures by the species of their host. */
  species: Record<string, number>;
  eggs: number;
  cocoons: IslesInfestationCocoonV1[];
  queen: {state: IslesInfestationQueenStateV1; health: number; timer: number; calm: number; cooldown: number; lay: number};
  /** Cells per minute the hosts brought add to the resin; fades. */
  boost: number;
  hostsBrought: number;
  abductCarry: number; eggCarry: number; nestTimer: number; rivalCooldown: number;
}

export interface IslesInfestationWarV1 { mode: "front" | "raid" | "duel"; timer: number; push: number; lossA: number; lossB: number }

/** Everything the hive simulation keeps. Plain data but the resin (see islesInfestationHiveSaveV1). */
export interface IslesInfestationHiveStateV1 {
  version: 1; seed: number; rng: number; seconds: number; carry: number; nextId: number;
  hives: IslesInfestationHiveV1[];
  individuals: Record<string, {hive: number; caste: string; species: string}>;
  /** Wars by pair of hives, "a|b" with a < b. */
  wars: Record<string, IslesInfestationWarV1>;
  warTimer: number; rivalTimer: number;
  humans: {heat: number; level: number; remaining: number; step: number; exitsLost: boolean; specimens: string[]; killCarry: number; captureCarry: number};
  fauna: {depletion: number};
  /** Hive of the living creature born of a Yautja, -1 when there is none (only one at a time). */
  yautjaBorn: number;
  warned: boolean; defeat: boolean;
  resin: IslesInfestationResinStateV1;
}

export type IslesInfestationHiveSaveV1 = Omit<IslesInfestationHiveStateV1, "resin"> & {resin: IslesInfestationResinSaveV1};

export type IslesInfestationHiveEventTypeV1 =
  | "hive-founded" | "nest-founded" | "hive-dead" | "enrolled" | "birth" | "yautja-born" | "abduction" | "egg-carried" | "losses"
  | "queen-moult-started" | "queen-risen" | "queen-detached" | "queen-settled" | "queen-killed" | "moult-killed"
  | "rival-formed" | "war-front" | "war-raid" | "raid" | "clash" | "war-duel" | "queen-duel" | "hive-absorbed"
  | "alert" | "evacuation" | "evacuation-complete" | "exits-lost" | "argos-capture" | "argos-breach"
  | "resin-warn" | "resin-defeat" | "cocoon-freed" | "cocoon-finished";

/** Something that happened. `text` is the line for the player when there is one. */
export interface IslesInfestationHiveEventV1 {
  type: IslesInfestationHiveEventTypeV1;
  hive?: string; other?: string; x?: number; z?: number; count?: number;
  hostId?: string; eggId?: string; creatureId?: string; species?: string; kind?: string; caste?: string; cause?: string;
  level?: number; share?: number; implanted?: boolean; eggs?: number; hosts?: number;
  text?: string;
}

/** What the caller gives for a step. Only `seconds`, `grid` and `shelters` are needed. */
export interface IslesInfestationHiveInputV1 {
  seconds: number;
  grid: IslesInfestationGridV1;
  shelters: readonly IslesInfestationShelterV1[];
  /** The adult creatures simulated as individuals (new ones are enrolled in a hive). */
  adults?: readonly IslesInfestationAdultV1[];
  /** Individuals that died since the last step. */
  dead?: readonly string[];
  /** The living hosts of the island as it is now. */
  hosts?: readonly IslesInfestationHostV1[];
  /** Hosts an individual dragged home since the last step. */
  delivered?: readonly {creatureId: string; host: IslesInfestationHostV1}[];
  /** Eggs lying on the island, not yet opened. */
  looseEggs?: readonly {id: string; x: number; z: number}[];
  /** Fire burning during this step. */
  fires?: readonly {x: number; z: number; radius: number; intensity?: number}[];
  hunter?: {x: number; z: number; cloaked?: boolean} | null;
  exits?: readonly IslesInfestationExitV1[];
  /** Where ARGOS keeps its specimens (the first is used; else the first exit). */
  argosSites?: readonly {x: number; z: number}[];
  /** Creatures seen by civilians since the last step (near the hunter, where the scene knows it). */
  sightings?: number;
}

/** What a step gives back. */
export interface IslesInfestationHiveOutputV1 {
  events: IslesInfestationHiveEventV1[];
  /** Cells of resin that changed (read them in `state.resin`). */
  resinChanged: number[];
  coverage: number; alertLevel: number;
  /** Share of the civilians still on the island, and of the fauna still to be met. */
  civilShare: number; faunaShare: number;
  defeat: boolean;
}

type Point = {x: number; z: number};
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const hasQueen = (hive: IslesInfestationHiveV1) => hive.queen.state === "laying" || hive.queen.state === "detached";

function hashInt(a: number, b: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Next value in [0, 1) of the generator kept in `state.rng` (mulberry32). */
function draw(state: {rng: number}): number {
  state.rng = (state.rng + 0x6D2B79F5) | 0;
  let v = Math.imul(state.rng ^ (state.rng >>> 15), 1 | state.rng);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

function say(rules: IslesInfestationHiveRulesV1, key: string, values: Record<string, string | number> = {}): string {
  return (rules.text[key] ?? "").replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ""));
}

/** A new simulation: no hive yet, on the grid of the island. */
export function createIslesInfestationHiveV1(seed: number, grid: IslesInfestationGridV1): IslesInfestationHiveStateV1 {
  return {version: 1, seed, rng: hashInt(seed, 2026), seconds: 0, carry: 0, nextId: 1, hives: [], individuals: {}, wars: {}, warTimer: 0, rivalTimer: 0,
    humans: {heat: 0, level: 1, remaining: 1, step: 0, exitsLost: false, specimens: [], killCarry: 0, captureCarry: 0},
    fauna: {depletion: 0}, yautjaBorn: -1, warned: false, defeat: false, resin: createIslesInfestationResinV1(grid, seed)};
}

/**
 * The shelters of the island from the entrances of its underground places (islesUndergroundEntrancesV1): one shelter
 * per place, at its first entrance. Sewers and wrecks, which that registry does not hold, are added by the caller.
 */
export function islesInfestationHiveSheltersV1(rules: IslesInfestationHiveRulesV1,
  entrances: readonly {place: {id: string; kind: string; label: string}; index: number; x: number; z: number}[]): IslesInfestationShelterV1[] {
  return entrances.filter(item => item.index === 0 && rules.site.fromUnderground[item.place.kind]).map(item => {
    const kind = rules.site.fromUnderground[item.place.kind];
    return {id: item.place.id, kind, label: item.place.label || rules.site.kinds[kind]?.label || kind, x: item.x, z: item.z};
  });
}

/** Creatures of a hive, counted and individual together, by caste. */
export function islesInfestationHiveCastesV1(hive: IslesInfestationHiveV1): IslesInfestationCasteCountsV1 {
  const counts: IslesInfestationCasteCountsV1 = {...hive.pool};
  for (const caste of Object.keys(hive.out)) counts[caste] = (counts[caste] ?? 0) + hive.out[caste];
  return counts;
}

/** Living creatures of a hive (its queen apart). */
export function islesInfestationHiveSizeV1(hive: IslesInfestationHiveV1): number {
  return islesInfestationCasteTotalV1(hive.pool) + islesInfestationCasteTotalV1(hive.out);
}

/** Weight of a hive in a war: its castes, and its queen when she stands. */
export function islesInfestationHiveStrengthV1(rules: IslesInfestationHiveRulesV1, hive: IslesInfestationHiveV1): number {
  return islesInfestationCasteSumV1(rules.castes, islesInfestationHiveCastesV1(hive), "strength") + (hasQueen(hive) ? rules.queen.strength : 0);
}

const pointsOf = (hive: IslesInfestationHiveV1): IslesInfestationNestV1[] => [hive.site, ...hive.nests];

function nearestPoint(hive: IslesInfestationHiveV1, at: Point): IslesInfestationNestV1 {
  let best = hive.site, bestFar = far(hive.site, at);
  for (const nest of hive.nests) { const d = far(nest, at); if (d < bestFar) { bestFar = d; best = nest; } }
  return best;
}

const gapTo = (hive: IslesInfestationHiveV1, at: Point) => far(nearestPoint(hive, at), at);

function nearestHive(state: IslesInfestationHiveStateV1, at: Point): IslesInfestationHiveV1 | null {
  let best: IslesInfestationHiveV1 | null = null, bestFar = Infinity;
  for (const hive of state.hives) if (hive.alive) { const d = gapTo(hive, at); if (d < bestFar) { bestFar = d; best = hive; } }
  return best;
}

const bump = (counts: Record<string, number>, key: string, by: number) => {
  const next = (counts[key] ?? 0) + by;
  if (next > 0) counts[key] = next; else delete counts[key];
};

/** A key of `counts` drawn in proportion to its count; null when all are zero. */
function drawKey(state: IslesInfestationHiveStateV1, counts: Readonly<Record<string, number>>): string | null {
  const keys = Object.keys(counts).filter(key => counts[key] > 0).sort();
  let total = 0;
  for (const key of keys) total += counts[key];
  if (total <= 0) return null;
  let roll = draw(state) * total;
  for (const key of keys) if ((roll -= counts[key]) < 0) return key;
  return keys[keys.length - 1];
}

/** One counted creature of a hive dies; returns its caste, null when the pool is empty. */
function killCounted(state: IslesInfestationHiveStateV1, hive: IslesInfestationHiveV1, prefer?: string): string | null {
  const caste = prefer && hive.pool[prefer] > 0 ? prefer : drawKey(state, hive.pool);
  if (!caste) return null;
  bump(hive.pool, caste, -1);
  const species = drawKey(state, hive.species);
  if (species) bump(hive.species, species, -1);
  return caste;
}

function found(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, input: IslesInfestationHiveInputV1, at: Point, events: IslesInfestationHiveEventV1[]): IslesInfestationHiveV1 {
  const taken = new Set(state.hives.filter(hive => hive.alive).flatMap(hive => pointsOf(hive).map(point => point.id)));
  let shelter: IslesInfestationShelterV1 | null = null, bestScore = Infinity;
  for (const item of input.shelters) {
    const d = far(item, at);
    if (taken.has(item.id) || d > rules.site.maxDistanceMeters) continue;
    const score = d / (rules.site.kinds[item.kind]?.preference ?? 1);
    if (score < bestScore) { bestScore = score; shelter = item; }
  }
  const index = state.hives.length, id = "ruche-" + (index + 1);
  const place = shelter ?? {id: id + "-coeur", kind: rules.site.openAir.kind, label: rules.site.openAir.label, x: at.x, z: at.z};
  const cell = islesInfestationResinAddSourceV1(rules.resin, state.resin, input.grid, index, place.x, place.z);
  const hive: IslesInfestationHiveV1 = {index, id, kind: state.hives.some(item => item.alive) ? "rival" : "mother", parent: null, alive: true, bornAt: state.seconds,
    site: {id: place.id, kind: place.kind, label: place.label, x: place.x, z: place.z, cell}, nests: [], pool: {}, out: {}, species: {}, eggs: 0, cocoons: [],
    queen: {state: "none", health: 0, timer: 0, calm: 0, cooldown: 0, lay: 0}, boost: 0, hostsBrought: 0, abductCarry: 0, eggCarry: 0, nestTimer: 0, rivalCooldown: 0};
  state.hives.push(hive);
  events.push({type: hive.kind === "rival" ? "rival-formed" : "hive-founded", hive: id, x: place.x, z: place.z, kind: place.kind,
    text: say(rules, hive.kind === "rival" ? "rival-formed" : "hive-founded", {site: place.label})});
  return hive;
}

/** The hive a newcomer at `at` joins: the nearest, or a new one when none lives or when it is far and the game is old enough for rivals. */
function hiveFor(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, input: IslesInfestationHiveInputV1, at: Point, events: IslesInfestationHiveEventV1[]): IslesInfestationHiveV1 {
  const near = nearestHive(state, at);
  if (!near) return found(rules, state, input, at, events);
  const rivals = state.hives.filter(hive => hive.alive).length - 1;
  if (gapTo(near, at) > rules.enrol.rangeMeters && state.seconds >= rules.rivals.minSeconds && rivals < rules.rivals.max) return found(rules, state, input, at, events);
  return near;
}

function addCocoon(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, hive: IslesInfestationHiveV1, host: IslesInfestationHostV1, at: Point): boolean {
  if (host.child) return false;
  const nest = nearestPoint(hive, at), id = "cocon-" + state.nextId++, angle = (hashInt(state.nextId, state.seed) / 4294967296) * Math.PI * 2;
  const size = host.size ?? rules.cocoon.defaultSize, implantAt = (rules.cocoon.gestationSeconds[size] ?? rules.cocoon.gestationSeconds[rules.cocoon.defaultSize]) + rules.cocoon.growSeconds;
  hive.cocoons.push({id, hostId: host.id, species: host.species, kind: host.kind, size, traits: host.traits ?? [], nest: nest.id,
    x: nest.x + Math.cos(angle) * rules.cocoon.ringMeters, z: nest.z + Math.sin(angle) * rules.cocoon.ringMeters, egg: false, seconds: implantAt + rules.cocoon.openSeconds, implantAt});
  hive.boost += rules.resin.growth.hostBoost;
  hive.hostsBrought++;
  state.humans.heat += host.kind === "civil" ? rules.humans.heat.abductionCivil : rules.humans.heat.abductionOther;
  if (host.kind === "faune") state.fauna.depletion = Math.min(1, state.fauna.depletion + rules.fauna.perAbduction);
  return true;
}

function tickQueen(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, hive: IslesInfestationHiveV1, dt: number, hunter: Point | null, events: IslesInfestationHiveEventV1[]): void {
  const queen = hive.queen, Q = rules.queen, at = {hive: hive.id, x: hive.site.x, z: hive.site.z};
  if (queen.cooldown > 0) queen.cooldown = Math.max(0, queen.cooldown - dt);
  const threatened = !!hunter && far(hunter, hive.site) <= Q.detachRadiusMeters;
  if (queen.state === "none") {
    if (queen.cooldown > 0 || islesInfestationHiveSizeV1(hive) < Q.moultSize || !killCountedQuiet(hive, Q.moultCaste)) return;
    Object.assign(queen, {state: "moulting", timer: Q.moultSeconds, health: Q.moultHealth, calm: 0, lay: 0});
    events.push({type: "queen-moult-started", ...at, text: say(rules, "queen-moult-started")});
  } else if (queen.state === "moulting") {
    if ((queen.timer -= dt) > 0) return;
    Object.assign(queen, {state: "laying", timer: 0, health: Q.health});
    events.push({type: "queen-risen", ...at, text: say(rules, "queen-risen")});
  } else if (queen.state === "laying") {
    if (threatened) {
      Object.assign(queen, {state: "detached", calm: 0});
      events.push({type: "queen-detached", ...at, text: say(rules, "queen-detached")});
      return;
    }
    queen.lay += dt;
    const cap = Q.eggCap + Math.floor(islesInfestationHiveSizeV1(hive) * Q.eggCapPerSize);
    while (queen.lay >= Q.layIntervalSeconds) { queen.lay -= Q.layIntervalSeconds; if (hive.eggs < cap) hive.eggs++; }
  } else {
    queen.calm = threatened ? 0 : queen.calm + dt;
    if (queen.calm < Q.reattachSeconds) return;
    Object.assign(queen, {state: "laying", calm: 0});
    events.push({type: "queen-settled", ...at, text: say(rules, "queen-settled")});
  }
}

/** Takes the creature that will moult out of the count, without a draw: the wanted caste, else the most numerous. */
function killCountedQuiet(hive: IslesInfestationHiveV1, prefer: string): boolean {
  const caste = hive.pool[prefer] > 0 ? prefer : Object.keys(hive.pool).sort((a, b) => hive.pool[b] - hive.pool[a] || (a < b ? -1 : 1))[0];
  if (!caste || !(hive.pool[caste] > 0)) return false;
  bump(hive.pool, caste, -1);
  return true;
}

function tickCocoons(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, hive: IslesInfestationHiveV1, dt: number, events: IslesInfestationHiveEventV1[]): void {
  for (let i = 0; i < hive.cocoons.length; i++) {
    const cocoon = hive.cocoons[i];
    if (!cocoon.egg) { if (hive.eggs <= 0) continue; hive.eggs--; cocoon.egg = true; }
    if ((cocoon.seconds -= dt) > 0) continue;
    hive.cocoons.splice(i--, 1);
    if (cocoon.kind === "bad-blood" && state.yautjaBorn < 0) {
      state.yautjaBorn = hive.index;
      events.push({type: "yautja-born", hive: hive.id, x: cocoon.x, z: cocoon.z, hostId: cocoon.hostId, species: cocoon.species, text: say(rules, "yautja-born")});
      continue;
    }
    const caste = islesInfestationCastePickV1(rules.castes, islesInfestationHiveCastesV1(hive), hasQueen(hive), cocoon.traits);
    bump(hive.pool, caste, 1);
    bump(hive.species, cocoon.species, 1);
    events.push({type: "birth", hive: hive.id, caste, species: cocoon.species, hostId: cocoon.hostId, x: cocoon.x, z: cocoon.z});
  }
}

function tickAbductions(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, hive: IslesInfestationHiveV1, dt: number, input: IslesInfestationHiveInputV1,
  taken: Map<string, number>, events: IslesInfestationHiveEventV1[]): void {
  const A = rules.abduction, capacity = islesInfestationCasteSumV1(rules.castes, hive.pool, "abduct");
  if (capacity <= 0 || !input.hosts?.length) return;
  let waiting = 0;
  for (const cocoon of hive.cocoons) if (!cocoon.egg) waiting++;
  const larder = A.larder.base + islesInfestationHiveSizeV1(hive) * A.larder.perSize;
  if (waiting >= larder) return;
  const range = Math.min(A.maxRangeMeters, A.rangeMeters + islesInfestationCasteSumV1(rules.castes, hive.pool, "scout") * A.rangePerScout);
  const strength = islesInfestationHiveStrengthV1(rules, hive), hunter = input.hunter ?? null;
  const list: {host: IslesInfestationHostV1; weight: number}[] = [];
  let available = 0;
  for (const host of input.hosts) {
    const left = (host.count ?? 1) - (taken.get(host.id) ?? 0), gap = gapTo(hive, host);
    if (host.child || left <= 0 || gap > range || (hunter && far(hunter, host) <= rules.load.individualRadiusMeters)) continue;
    const weight = (host.kind === "bad-blood" && strength < A.badBloodMinStrength ? 0 : A.weights[host.kind] ?? 0) * left;
    if (weight <= 0) continue;
    available += weight;
    list.push({host, weight: weight / (1 + gap / range)});
  }
  if (!list.length) return;
  hive.abductCarry += capacity * A.perMinute * Math.min(1, available / A.saturation) * dt / 60;
  while (hive.abductCarry >= 1 && list.length && waiting < larder) {
    hive.abductCarry -= 1;
    let total = 0;
    for (const item of list) total += item.weight;
    let roll = draw(state) * total, pick = list.length - 1;
    for (let i = 0; i < list.length; i++) if ((roll -= list[i].weight) < 0) { pick = i; break; }
    const {host} = list[pick];
    if (draw(state) < (A.resist[host.kind] ?? 0)) {
      // The host fought back: the abductor is lost and the host stays.
      const caste = killCounted(state, hive);
      if (caste) events.push({type: "losses", hive: hive.id, count: 1, caste, cause: "resistance", hostId: host.id});
      continue;
    }
    taken.set(host.id, (taken.get(host.id) ?? 0) + 1);
    if ((host.count ?? 1) - (taken.get(host.id) ?? 0) <= 0) list.splice(pick, 1);
    if (addCocoon(rules, state, hive, host, host)) { waiting++; events.push({type: "abduction", hive: hive.id, hostId: host.id, species: host.species, kind: host.kind, x: host.x, z: host.z, count: 1}); }
  }
  if (hive.abductCarry > 1) hive.abductCarry = 1;
}

function tickEggCarry(rules: IslesInfestationHiveRulesV1, hive: IslesInfestationHiveV1, dt: number, input: IslesInfestationHiveInputV1, carried: Set<string>, events: IslesInfestationHiveEventV1[]): void {
  const A = rules.abduction, capacity = islesInfestationCasteSumV1(rules.castes, hive.pool, "carry"), hunter = input.hunter ?? null;
  if (capacity <= 0 || !input.looseEggs?.length) return;
  hive.eggCarry = Math.min(1, hive.eggCarry + capacity * A.eggCarryPerMinute * dt / 60);
  if (hive.eggCarry < 1) return;
  let best: {id: string; x: number; z: number} | null = null, bestFar = A.eggCarryRangeMeters;
  for (const egg of input.looseEggs) {
    const gap = gapTo(hive, egg);
    if (carried.has(egg.id) || gap > bestFar || (hunter && far(hunter, egg) <= rules.load.individualRadiusMeters)) continue;
    bestFar = gap; best = egg;
  }
  if (!best) return;
  hive.eggCarry -= 1;
  carried.add(best.id);
  hive.eggs++;
  events.push({type: "egg-carried", hive: hive.id, eggId: best.id, x: best.x, z: best.z});
}

function tickNests(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, hive: IslesInfestationHiveV1, dt: number, input: IslesInfestationHiveInputV1, events: IslesInfestationHiveEventV1[]): void {
  const N = rules.nests, grid = input.grid;
  if ((hive.nestTimer += dt) < N.checkSeconds) return;
  hive.nestTimer = 0;
  if (hive.nests.length >= N.max || (N.needsQueen && !hasQueen(hive)) || islesInfestationHiveSizeV1(hive) < N.sizePerNest * (hive.nests.length + 1)) return;
  const mine = pointsOf(hive), used = new Set(state.hives.filter(item => item.alive).flatMap(item => pointsOf(item).map(point => point.id)));
  const clear = (at: Point) => mine.every(point => far(point, at) >= N.minDistanceMeters);
  let place: {id: string; kind: string; label: string; x: number; z: number} | null = null, bestFar = Infinity;
  // A shelter the resin has reached comes first.
  for (const shelter of input.shelters) {
    const cell = islesInfestationGridNearestV1(grid, shelter.x, shelter.z, 1), gap = far(shelter, hive.site);
    if (used.has(shelter.id) || cell < 0 || state.resin.owner[cell] !== hive.index || !clear(shelter) || gap >= bestFar) continue;
    bestFar = gap; place = shelter;
  }
  if (!place) {
    // Else the easiest ground the resin holds far enough from every nest: a tunnel before a wall, a wall before a street.
    let bestEase = 0, bestGap = Infinity, bestCell = -1;
    for (let index = 0; index < state.resin.owner.length; index++) {
      if (state.resin.owner[index] !== hive.index) continue;
      const at = islesInfestationGridPointV1(grid, index);
      if (!clear(at)) continue;
      const ease = rules.resin.growth.terrain[ISLES_INFESTATION_TERRAINS_V1[grid.terrain[index]]] ?? 0, gap = far(at, hive.site);
      if (ease > bestEase || (ease === bestEase && gap < bestGap)) { bestEase = ease; bestGap = gap; bestCell = index; }
    }
    if (bestCell < 0) return;
    const at = islesInfestationGridPointV1(grid, bestCell);
    place = {id: hive.id + "-nid-" + state.nextId++, kind: rules.site.openAir.kind, label: N.label, x: at.x, z: at.z};
  }
  const cell = islesInfestationResinAddSourceV1(rules.resin, state.resin, grid, hive.index, place.x, place.z);
  hive.nests.push({id: place.id, kind: place.kind, label: place.label, x: place.x, z: place.z, cell});
  events.push({type: "nest-founded", hive: hive.id, x: place.x, z: place.z, kind: place.kind, text: say(rules, "nest-founded", {site: place.label})});
}

/** The nest of a hive that stands far enough from its heart takes a queen of its own: a rival hive. */
function tickRivals(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, grid: IslesInfestationGridV1, events: IslesInfestationHiveEventV1[]): void {
  const R = rules.rivals;
  if (state.seconds < R.minSeconds) return;
  for (const hive of [...state.hives]) {
    if (state.hives.filter(item => item.alive).length - 1 >= R.max) return;
    if (!hive.alive || hive.rivalCooldown > 0 || islesInfestationHiveSizeV1(hive) < R.minSize) continue;
    let nest: IslesInfestationNestV1 | null = null, bestFar = R.minDistanceMeters;
    for (const item of hive.nests) { const gap = far(item, hive.site); if (gap >= bestFar) { bestFar = gap; nest = item; } }
    if (!nest) continue;
    const seceding = nest, index = state.hives.length, id = "ruche-" + (index + 1);
    const rival: IslesInfestationHiveV1 = {index, id, kind: "rival", parent: hive.id, alive: true, bornAt: state.seconds, site: {...seceding}, nests: [], pool: {}, out: {}, species: {},
      eggs: Math.floor(hive.eggs * R.share), cocoons: hive.cocoons.filter(cocoon => cocoon.nest === seceding.id),
      queen: {state: "none", health: 0, timer: 0, calm: 0, cooldown: 0, lay: 0}, boost: 0, hostsBrought: 0, abductCarry: 0, eggCarry: 0, nestTimer: 0, rivalCooldown: R.cooldownSeconds};
    hive.eggs -= rival.eggs;
    hive.cocoons = hive.cocoons.filter(cocoon => cocoon.nest !== seceding.id);
    hive.nests = hive.nests.filter(item => item !== seceding);
    hive.rivalCooldown = R.cooldownSeconds;
    for (const caste of Object.keys(hive.pool)) { const moved = Math.floor(hive.pool[caste] * R.share); if (moved > 0) { bump(hive.pool, caste, -moved); bump(rival.pool, caste, moved); } }
    for (const species of Object.keys(hive.species)) { const moved = Math.floor(hive.species[species] * R.share); if (moved > 0) { bump(hive.species, species, -moved); bump(rival.species, species, moved); } }
    // Its queen moults at once: the rival is born weak, and can be beheaded.
    if (killCountedQuiet(rival, rules.queen.moultCaste)) Object.assign(rival.queen, {state: "moulting", timer: rules.queen.moultSeconds, health: rules.queen.moultHealth});
    state.hives.push(rival);
    islesInfestationResinDropSourceV1(state.resin, hive.index, seceding.cell);
    rival.site.cell = islesInfestationResinAddSourceV1(rules.resin, state.resin, grid, index, seceding.x, seceding.z);
    const left = pointsOf(hive);
    islesInfestationResinTransferV1(rules.resin, state.resin, grid, hive.index, index, cell => {
      const at = islesInfestationGridPointV1(grid, cell), gap = far(at, seceding);
      return left.every(point => far(point, at) > gap);
    });
    events.push({type: "rival-formed", hive: id, other: hive.id, x: seceding.x, z: seceding.z, kind: seceding.kind, text: say(rules, "rival-formed", {site: seceding.label})});
  }
}

function absorb(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, grid: IslesInfestationGridV1, winner: IslesInfestationHiveV1, loser: IslesInfestationHiveV1, events: IslesInfestationHiveEventV1[]): void {
  const share = rules.war.absorb.share;
  let joined = 0;
  for (const caste of Object.keys(loser.pool)) { const moved = Math.floor(loser.pool[caste] * share); if (moved > 0) { bump(winner.pool, caste, moved); joined += moved; } }
  for (const species of Object.keys(loser.species)) { const moved = Math.floor(loser.species[species] * share); if (moved > 0) bump(winner.species, species, moved); }
  for (const id of Object.keys(state.individuals)) {
    const one = state.individuals[id];
    if (one.hive !== loser.index) continue;
    one.hive = winner.index;
    bump(winner.out, one.caste, 1);
    bump(winner.species, one.species, 1);
  }
  winner.eggs += loser.eggs;
  winner.cocoons.push(...loser.cocoons);
  for (const point of pointsOf(loser)) islesInfestationResinDropSourceV1(state.resin, loser.index, point.cell);
  islesInfestationResinTransferV1(rules.resin, state.resin, grid, loser.index, winner.index);
  for (const point of pointsOf(loser)) winner.nests.push({...point, cell: islesInfestationResinAddSourceV1(rules.resin, state.resin, grid, winner.index, point.x, point.z)});
  Object.assign(loser, {alive: false, pool: {}, out: {}, species: {}, eggs: 0, cocoons: [], nests: []});
  loser.queen.state = "none";
  if (state.yautjaBorn === loser.index) state.yautjaBorn = winner.index;
  for (const key of Object.keys(state.wars)) if (key.split("|").includes(String(loser.index))) delete state.wars[key];
  events.push({type: "hive-absorbed", hive: winner.id, other: loser.id, count: joined, x: loser.site.x, z: loser.site.z, text: say(rules, "hive-absorbed")});
}

function tickWars(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, grid: IslesInfestationGridV1, dt: number, events: IslesInfestationHiveEventV1[]): void {
  const W = rules.war, alive = state.hives.filter(hive => hive.alive);
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) {
    const a = alive[i], b = alive[j], key = a.index + "|" + b.index;
    if (!a.alive || !b.alive) continue;
    const sa = islesInfestationHiveStrengthV1(rules, a), sb = islesInfestationHiveStrengthV1(rules, b), sum = sa + sb;
    const strong = sb > sa ? b : a, weak = strong === a ? b : a, ss = Math.max(sa, sb), sw = Math.min(sa, sb);
    const touch = islesInfestationResinBorderV1(state.resin, grid, strong.index, weak.index).length > 0;
    let war = state.wars[key];
    const turn = (mode: IslesInfestationWarV1["mode"], timer: number) => {
      if (war?.mode === mode) return;
      war = state.wars[key] = {mode, timer, push: 0, lossA: 0, lossB: 0};
      events.push({type: mode === "front" ? "war-front" : mode === "raid" ? "war-raid" : "war-duel", hive: strong.id, other: weak.id, x: weak.site.x, z: weak.site.z, text: say(rules, "war-" + mode)});
    };
    if (war?.mode !== "duel") {
      const heartTaken = weak.site.cell >= 0 && state.resin.owner[weak.site.cell] === strong.index;
      // A front is fought first; the queens meet when one hive is clearly the weaker, or has lost its ground or its heart.
      const fought = war?.mode === "front" && war.timer >= W.duel.afterFrontSeconds;
      if (touch && sum > 0 && ((fought && sw <= ss * W.duel.ratio) || (state.resin.cells[weak.index] ?? 0) <= W.duel.minCells || heartTaken)) turn("duel", W.duel.seconds);
      else if (touch) turn("front", 0);
      else {
        let gap = Infinity;
        for (const point of pointsOf(a)) gap = Math.min(gap, gapTo(b, point));
        if (gap <= W.raid.rangeMeters) turn("raid", 0); else { delete state.wars[key]; continue; }
      }
    }
    if (!war) continue;
    if (war.mode === "front") {
      war.timer += dt;
      if (sum <= 0) continue;
      war.push += W.front.cellsPerTick * (ss - sw) / sum;
      const cells = Math.floor(war.push);
      if (cells > 0) { war.push -= cells; islesInfestationResinPushV1(rules.resin, state.resin, grid, strong.index, weak.index, cells); }
      // Creatures that meet on the front fight: each side loses in proportion to the other's weight.
      war.lossA += W.front.lossesPerTick * sb / sum;
      war.lossB += W.front.lossesPerTick * sa / sum;
      for (const [hive, other, field] of [[a, b, "lossA"], [b, a, "lossB"]] as const) {
        let lost = 0;
        while (war[field] >= 1) { war[field] -= 1; if (killCounted(state, hive)) lost++; }
        if (lost > 0) events.push({type: "clash", hive: hive.id, other: other.id, count: lost});
      }
    } else if (war.mode === "raid") {
      if ((war.timer += dt) < W.raid.intervalSeconds || sum <= 0) continue;
      war.timer = 0;
      const raider = draw(state) < ss / sum ? strong : weak, victim = raider === strong ? weak : strong;
      if (islesInfestationHiveSizeV1(raider) <= 0) continue;
      const eggs = Math.min(W.raid.eggs, victim.eggs), stolen = victim.cocoons.splice(0, W.raid.cocoons);
      victim.eggs -= eggs; raider.eggs += eggs;
      for (const cocoon of stolen) { cocoon.nest = raider.site.id; cocoon.x += raider.site.x - victim.site.x; cocoon.z += raider.site.z - victim.site.z; raider.cocoons.push(cocoon); }
      if (draw(state) < W.raid.lossChance) killCounted(state, raider);
      events.push({type: "raid", hive: raider.id, other: victim.id, eggs, hosts: stolen.length, x: victim.site.x, z: victim.site.z});
    } else {
      if ((war.timer -= dt) > 0) continue;
      const queens = [strong, weak].map(hive => hive.queen.state !== "none");
      let winner = strong;
      if (queens[0] && queens[1]) {
        const weight = (hive: IslesInfestationHiveV1, s: number) => Math.pow(Math.max(0.001, s * hive.queen.health / rules.queen.health), W.duel.exponent);
        const ws = weight(strong, ss), ww = weight(weak, sw);
        if (draw(state) >= ws / (ws + ww)) winner = weak;
      } else if (queens[1] && !queens[0]) winner = weak;
      const loser = winner === strong ? weak : strong;
      if (winner.queen.state !== "none") winner.queen.health = Math.max(1, winner.queen.health - rules.queen.health * W.duel.winnerHealthLoss);
      events.push({type: "queen-duel", hive: winner.id, other: loser.id, x: loser.site.x, z: loser.site.z});
      if (loser.queen.state !== "none") events.push({type: "queen-killed", hive: loser.id, cause: "duel", x: loser.site.x, z: loser.site.z, text: say(rules, "queen-killed")});
      absorb(rules, state, grid, winner, loser, events);
    }
  }
}

/** A creature (species) joins the count of the nearest hive, or founds one. */
function joinCounted(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, input: IslesInfestationHiveInputV1, at: Point, species: string, events: IslesInfestationHiveEventV1[]): void {
  const hive = hiveFor(rules, state, input, at, events);
  bump(hive.pool, islesInfestationCastePickV1(rules.castes, islesInfestationHiveCastesV1(hive), hasQueen(hive)), 1);
  bump(hive.species, species, 1);
}

function tickHumans(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, dt: number, input: IslesInfestationHiveInputV1, coverage: number, events: IslesInfestationHiveEventV1[]): void {
  const H = rules.humans, humans = state.humans, alive = state.hives.filter(hive => hive.alive);
  let creatures = 0;
  const sizes: Record<string, number> = {};
  for (const hive of alive) { const size = islesInfestationCasteTotalV1(hive.pool); creatures += islesInfestationHiveSizeV1(hive); if (size > 0) sizes[hive.index] = size; }
  humans.heat = Math.max(0, humans.heat + (H.heat.perCreaturePerMinute * creatures + H.heat.perCoveragePerMinute * coverage - H.heat.decayPerMinute) * dt / 60);
  let level = humans.level;
  for (const item of H.levels) if (humans.heat >= item.heat) level = Math.max(level, item.level);
  const rule = H.levels.find(item => item.level === level) ?? H.levels[0];
  if (level !== humans.level) {
    humans.level = level;
    events.push({type: "alert", level, text: say(rules, "alert", {level, label: rule.label, text: rule.text})});
  }
  // Armed humans and ARGOS shoot what crawls; ARGOS takes some alive.
  humans.killCarry = Math.min(2, humans.killCarry + rule.armedKillsPerMinute * dt / 60);
  while (humans.killCarry >= 1) {
    humans.killCarry -= 1;
    const pick = drawKey(state, sizes), hive = pick === null ? null : state.hives[Number(pick)];
    const caste = hive ? killCounted(state, hive) : null;
    if (!hive || !caste) break;
    sizes[hive.index]--;
    events.push({type: "losses", hive: hive.id, count: 1, caste, cause: "armes"});
  }
  humans.captureCarry = Math.min(2, humans.captureCarry + rule.capturesPerMinute * dt / 60);
  while (humans.captureCarry >= 1) {
    humans.captureCarry -= 1;
    const pick = humans.specimens.length < H.argos.maxSpecimens ? drawKey(state, sizes) : null, hive = pick === null ? null : state.hives[Number(pick)];
    if (!hive) break;
    const species = drawKey(state, hive.species) ?? rules.enrol.defaultSpecies, caste = drawKey(state, hive.pool);
    if (!caste) break;
    bump(hive.pool, caste, -1);
    bump(hive.species, species, -1);
    sizes[hive.index]--;
    humans.specimens.push(species);
    events.push({type: "argos-capture", hive: hive.id, caste, species, count: humans.specimens.length, text: say(rules, "argos-capture")});
  }
  if (humans.specimens.length && draw(state) < H.argos.breachChancePerMinutePerSpecimen * humans.specimens.length * dt / 60) {
    const at = input.argosSites?.[0] ?? input.exits?.[0] ?? alive[0]?.site ?? state.hives[0]?.site;
    if (at) {
      const freed = humans.specimens.splice(0);
      events.push({type: "argos-breach", x: at.x, z: at.z, count: freed.length, text: say(rules, "argos-breach")});
      for (const species of freed) joinCounted(rules, state, input, at, species, events);
    }
  }
  // The island empties by the ways out the resin has not closed.
  if (rule.evacuationPerMinute > 0 && humans.remaining > 0) {
    const exits = input.exits ?? [];
    const open = exits.filter(exit => { const cell = islesInfestationGridCellV1(input.grid, exit.x, exit.z); return cell < 0 || state.resin.owner[cell] < 0 || state.resin.density[cell] < H.evacuation.exitClosedDensity; }).length;
    if (exits.length && !open) {
      if (!humans.exitsLost) { humans.exitsLost = true; events.push({type: "exits-lost", text: say(rules, "exits-lost")}); }
      return;
    }
    humans.exitsLost = false;
    humans.remaining = Math.max(0, humans.remaining - rule.evacuationPerMinute * (exits.length ? open / exits.length : 1) * dt / 60);
    const step = humans.remaining <= 0 ? H.evacuation.steps : Math.floor((1 - humans.remaining) * H.evacuation.steps);
    if (step > humans.step) {
      humans.step = step;
      const share = 1 - humans.remaining;
      events.push(humans.remaining <= 0 ? {type: "evacuation-complete", share: 1, text: say(rules, "evacuation-complete")}
        : {type: "evacuation", share, text: say(rules, "evacuation", {percent: Math.round(share * 100)})});
    }
  }
}

/**
 * Advances the hives by `input.seconds`. New adults are enrolled, the dead leave, the hosts brought are glued, the fire
 * burns; then the simulation runs in fixed ticks. The caller applies the events to its own world: an `abduction` or an
 * `egg-carried` removes that host or egg from it, a `birth` is a creature it may show, an `evacuation` thins the civilians.
 */
export function islesInfestationHiveStepV1(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, input: IslesInfestationHiveInputV1): IslesInfestationHiveOutputV1 {
  const events: IslesInfestationHiveEventV1[] = [], grid = input.grid, hunter = input.hunter ?? null;
  for (const id of input.dead ?? []) islesInfestationHiveKillV1(state, id);
  for (const adult of input.adults ?? []) {
    if (state.individuals[adult.id]) continue;
    const hive = hiveFor(rules, state, input, adult, events);
    const caste = islesInfestationCastePickV1(rules.castes, islesInfestationHiveCastesV1(hive), hasQueen(hive), adult.traits);
    state.individuals[adult.id] = {hive: hive.index, caste, species: adult.hostSpecies};
    bump(hive.out, caste, 1);
    bump(hive.species, adult.hostSpecies, 1);
    events.push({type: "enrolled", hive: hive.id, creatureId: adult.id, caste, species: adult.hostSpecies});
  }
  for (const item of input.delivered ?? []) {
    const one = state.individuals[item.creatureId], hive = one ? state.hives[one.hive] : nearestHive(state, item.host);
    if (hive?.alive && addCocoon(rules, state, hive, item.host, item.host)) events.push({type: "abduction", hive: hive.id, hostId: item.host.id, species: item.host.species, kind: item.host.kind,
      creatureId: item.creatureId, x: item.host.x, z: item.host.z, count: 1});
  }
  state.humans.heat += (input.sightings ?? 0) * rules.humans.heat.sighting;
  for (const fire of input.fires ?? []) islesInfestationResinBurnV1(rules.resin, state.resin, grid, fire.x, fire.z, fire.radius, input.seconds, fire.intensity ?? 1);

  const dt = rules.load.tickSeconds, taken = new Map<string, number>(), carried = new Set<string>();
  state.carry += Math.max(0, input.seconds);
  let ticks = Math.min(rules.load.maxTicksPerStep, Math.floor(state.carry / dt));
  state.carry = ticks >= rules.load.maxTicksPerStep ? 0 : state.carry - ticks * dt;
  for (; ticks > 0; ticks--) {
    state.seconds += dt;
    const rates: Record<number, number> = {};
    for (const hive of state.hives) {
      if (!hive.alive) continue;
      hive.boost *= Math.exp(-dt / rules.resin.growth.hostBoostSeconds);
      if (hive.rivalCooldown > 0) hive.rivalCooldown = Math.max(0, hive.rivalCooldown - dt);
      tickQueen(rules, state, hive, dt, hunter, events);
      tickCocoons(rules, state, hive, dt, events);
      tickAbductions(rules, state, hive, dt, input, taken, events);
      tickEggCarry(rules, hive, dt, input, carried, events);
      tickNests(rules, state, hive, dt, input, events);
      if (islesInfestationHiveSizeV1(hive) <= 0 && hive.queen.state === "none" && !hive.cocoons.some(cocoon => cocoon.egg)) {
        hive.alive = false;
        for (const key of Object.keys(state.wars)) if (key.split("|").includes(String(hive.index))) delete state.wars[key];
        events.push({type: "hive-dead", hive: hive.id, x: hive.site.x, z: hive.site.z, text: say(rules, "hive-dead")});
        continue;
      }
      rates[hive.index] = rules.resin.growth.cellsPerMinute + islesInfestationCasteSumV1(rules.castes, islesInfestationHiveCastesV1(hive), "build") * rules.resin.growth.perBuilder + hive.boost;
    }
    if ((state.rivalTimer += dt) >= rules.rivals.checkSeconds) { state.rivalTimer = 0; tickRivals(rules, state, grid, events); }
    for (const hive of state.hives) if (hive.alive && rates[hive.index] === undefined) rates[hive.index] = rules.resin.growth.cellsPerMinute;
    islesInfestationResinStepV1(rules.resin, state.resin, grid, dt, rates);
    if ((state.warTimer += dt) >= rules.war.tickSeconds) { tickWars(rules, state, grid, state.warTimer, events); state.warTimer = 0; }
    const coverage = islesInfestationResinCoverageV1(state.resin, grid);
    tickHumans(rules, state, dt, input, coverage, events);
    const anyAlive = state.hives.some(hive => hive.alive);
    state.fauna.depletion = anyAlive ? Math.max(state.fauna.depletion, Math.min(1, coverage * rules.fauna.coverageWeight))
      : Math.max(0, state.fauna.depletion - rules.fauna.recoveryPerMinute * dt / 60);
    if (!state.warned && coverage >= rules.resin.coverage.warn) { state.warned = true; events.push({type: "resin-warn", share: coverage, text: say(rules, "resin-warn", {percent: Math.round(coverage * 100)})}); }
    if (!state.defeat && coverage >= rules.resin.coverage.defeat) { state.defeat = true; events.push({type: "resin-defeat", share: coverage, text: say(rules, "resin-defeat")}); }
  }
  return {events, resinChanged: islesInfestationResinDrainV1(state.resin), coverage: islesInfestationResinCoverageV1(state.resin, grid), alertLevel: state.humans.level,
    civilShare: state.humans.remaining, faunaShare: Math.max(rules.fauna.minDensity, 1 - state.fauna.depletion), defeat: state.defeat};
}

/** An individual died: it leaves its hive. Returns false when the id is unknown. */
export function islesInfestationHiveKillV1(state: IslesInfestationHiveStateV1, creatureId: string): boolean {
  const one = state.individuals[creatureId], hive = one ? state.hives[one.hive] : null;
  if (!one || !hive) return false;
  bump(hive.out, one.caste, -1);
  bump(hive.species, one.species, -1);
  delete state.individuals[creatureId];
  return true;
}

/**
 * Turns counted creatures into individuals around the hunter: from the hearts and nests within
 * `load.individualRadiusMeters`, the nearest first, up to `load.maxIndividuals` with the `present` ones the scene
 * already holds. Each has an id, a caste, the species of a host and a place to appear.
 */
export function islesInfestationHiveMaterialiseV1(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, focus: Point, present: number): (IslesInfestationAdultV1 & {hive: string; caste: string})[] {
  const list: (IslesInfestationAdultV1 & {hive: string; caste: string})[] = [];
  const near = state.hives.filter(hive => hive.alive).flatMap(hive => pointsOf(hive).map(point => ({hive, point, gap: far(point, focus)})))
    .filter(item => item.gap <= rules.load.individualRadiusMeters).sort((a, b) => a.gap - b.gap || a.hive.index - b.hive.index);
  let room = rules.load.maxIndividuals - present;
  for (const {hive, point} of near) {
    // The creatures of a hive are spread over its heart and nests.
    let quota = Math.ceil(islesInfestationCasteTotalV1(hive.pool) / (1 + hive.nests.length));
    while (room > 0 && quota > 0) {
      const caste = drawKey(state, hive.pool);
      if (!caste) break;
      const species = drawKey(state, hive.species) ?? rules.enrol.defaultSpecies, id = "ruche-ind-" + state.nextId++, angle = draw(state) * Math.PI * 2;
      bump(hive.pool, caste, -1);
      bump(hive.out, caste, 1);
      state.individuals[id] = {hive: hive.index, caste, species};
      list.push({id, hostSpecies: species, hive: hive.id, caste, x: point.x + Math.cos(angle) * rules.load.spawnRingMeters, z: point.z + Math.sin(angle) * rules.load.spawnRingMeters});
      room--; quota--;
    }
  }
  return list;
}

/** An individual left the hunter's surroundings alive: it goes back to the count of its hive. */
export function islesInfestationHiveDematerialiseV1(state: IslesInfestationHiveStateV1, creatureId: string): boolean {
  const one = state.individuals[creatureId], hive = one ? state.hives[one.hive] : null;
  if (!one || !hive) return false;
  bump(hive.out, one.caste, -1);
  bump(hive.pool, one.caste, 1);
  delete state.individuals[creatureId];
  return true;
}

/**
 * The orders of the individuals. A hive knows where the hunter is when its resin feels him (cloaked or not) or when one
 * of its creatures sees him uncloaked. Pure: nothing changes in the state. Adults not enrolled yet get no order.
 */
export function islesInfestationHiveOrdersV1(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1,
  input: Pick<IslesInfestationHiveInputV1, "grid" | "adults" | "hosts" | "hunter" | "looseEggs">): IslesInfestationOrderV1[] {
  const grid = input.grid, hunter = input.hunter ?? null, adults = input.adults ?? [], R = rules.castes.orders;
  const hosts = (input.hosts ?? []).filter(host => !host.child && (host.count ?? 1) > 0 && (rules.abduction.weights[host.kind] ?? 0) > 0);
  const felt = hunter ? islesInfestationResinSensesV1(rules.resin, state.resin, grid, hunter.x, hunter.z) : -1;
  const known = new Set<number>(felt >= 0 ? [felt] : []);
  if (hunter && !hunter.cloaked) for (const adult of adults) { const one = state.individuals[adult.id]; if (one && far(adult, hunter) <= R.sightMeters) known.add(one.hive); }
  const ambush = new Map<number, Point | null>();
  const ambushOf = (owner: number): Point | null => {
    if (!hunter) return null;
    if (!ambush.has(owner)) {
      let best: Point | null = null, bestFar = Infinity;
      for (const cell of islesInfestationResinCellsV1(state.resin, grid, hunter.x, hunter.z, grid.cellMeters * 2.5)) {
        const gap = far(cell, hunter);
        if (cell.owner === owner && gap < bestFar) { bestFar = gap; best = {x: cell.x, z: cell.z}; }
      }
      ambush.set(owner, best);
    }
    return ambush.get(owner) ?? null;
  };
  const orders: IslesInfestationOrderV1[] = [];
  for (const adult of adults) {
    const one = state.individuals[adult.id], hive = one ? state.hives[one.hive] : null;
    if (!one || !hive) continue;
    const home = nearestPoint(hive, adult), knows = hunter && known.has(hive.index) ? hunter : null;
    let buildAt: Point | null = null;
    if (one.caste && rules.castes.list.find(caste => caste.id === one.caste)?.duty === "build") {
      let bestFar = Infinity;
      for (const cell of state.resin.frontier.get(hive.index) ?? []) {
        if (state.resin.owner[cell] >= 0 || grid.terrain[cell] === 0 || state.resin.scorch[cell] > 0) continue;
        const at = islesInfestationGridPointV1(grid, cell), gap = far(at, adult);
        if (gap < bestFar) { bestFar = gap; buildAt = at; }
      }
    }
    let looseEgg: {id: string; x: number; z: number} | null = null, eggFar = rules.abduction.eggCarryRangeMeters;
    for (const egg of input.looseEggs ?? []) { const gap = far(egg, adult); if (gap < eggFar) { eggFar = gap; looseEgg = egg; } }
    orders.push(islesInfestationCasteOrderV1(rules.castes, {
      creature: {id: adult.id, caste: one.caste, x: adult.x, z: adult.z, carrying: adult.carrying ?? null}, home,
      queen: hive.queen.state === "none" ? null : {x: hive.site.x, z: hive.site.z, threatened: hive.queen.state === "detached" || (!!knows && far(knows, hive.site) <= rules.queen.detachRadiusMeters)},
      hunter: knows, hosts, buildAt, looseEgg, ambushAt: knows ? ambushOf(hive.index) : null, seed: state.seed}));
  }
  return orders;
}

/** The queen of a hive as the scene needs her: where, in what state, how much life; null when the hive has none. */
export function islesInfestationHiveQueenV1(rules: IslesInfestationHiveRulesV1, hive: IslesInfestationHiveV1):
  {name: string; state: IslesInfestationQueenStateV1; x: number; z: number; health: number; maxHealth: number; lays: boolean; fights: boolean; moultLeft: number} | null {
  if (hive.queen.state === "none") return null;
  return {name: rules.queen.name, state: hive.queen.state, x: hive.site.x, z: hive.site.z, health: hive.queen.health,
    maxHealth: hive.queen.state === "moulting" ? rules.queen.moultHealth : rules.queen.health, lays: hive.queen.state === "laying", fights: hive.queen.state === "detached",
    moultLeft: hive.queen.state === "moulting" ? hive.queen.timer : 0};
}

/**
 * Hurts the queen of a hive, or the creature that moults into one. A laying queen tears herself free and fights. Dead,
 * the hive has no queen until another creature may moult (`queen.moultCooldownSeconds`).
 */
export function islesInfestationHiveHurtQueenV1(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, hiveId: string, damage: number): IslesInfestationHiveEventV1[] {
  const hive = state.hives.find(item => item.id === hiveId), events: IslesInfestationHiveEventV1[] = [];
  if (!hive || hive.queen.state === "none" || damage <= 0) return events;
  const queen = hive.queen, at = {hive: hive.id, x: hive.site.x, z: hive.site.z};
  queen.health -= damage;
  queen.calm = 0;
  if (queen.health <= 0) {
    const moulting = queen.state === "moulting";
    Object.assign(queen, {state: "none", health: 0, timer: 0, lay: 0, cooldown: rules.queen.moultCooldownSeconds});
    events.push(moulting ? {type: "moult-killed", ...at, text: say(rules, "moult-killed")} : {type: "queen-killed", ...at, cause: "chasseur", text: say(rules, "queen-killed")});
  } else if (queen.state === "laying") {
    queen.state = "detached";
    events.push({type: "queen-detached", ...at, text: say(rules, "queen-detached")});
  }
  return events;
}

/** The creature born of a Yautja died: another may be born. */
export function islesInfestationHiveBossDeadV1(state: IslesInfestationHiveStateV1): void {
  state.yautjaBorn = -1;
}

function pullCocoon(state: IslesInfestationHiveStateV1, cocoonId: string): {hive: IslesInfestationHiveV1; cocoon: IslesInfestationCocoonV1} | null {
  for (const hive of state.hives) {
    const at = hive.cocoons.findIndex(cocoon => cocoon.id === cocoonId);
    if (at >= 0) return {hive, cocoon: hive.cocoons.splice(at, 1)[0]};
  }
  return null;
}

/**
 * The hunter frees a glued host. `implanted` says the parasite is already in it: the host is out of the hive but must
 * still be treated (the extraction belongs to the module of the parasites). An egg left without a host goes back to the hive.
 */
export function islesInfestationHiveFreeCocoonV1(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, cocoonId: string): IslesInfestationHiveEventV1 | null {
  const found = pullCocoon(state, cocoonId);
  if (!found) return null;
  const implanted = found.cocoon.egg && found.cocoon.seconds <= found.cocoon.implantAt;
  if (found.cocoon.egg && !implanted && found.hive.alive) found.hive.eggs++;
  return {type: "cocoon-freed", hive: found.hive.id, hostId: found.cocoon.hostId, species: found.cocoon.species, kind: found.cocoon.kind, implanted, x: found.cocoon.x, z: found.cocoon.z, text: say(rules, "cocoon-freed")};
}

/** The hunter ends a glued host: nothing is born of it. */
export function islesInfestationHiveFinishCocoonV1(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, cocoonId: string): IslesInfestationHiveEventV1 | null {
  const found = pullCocoon(state, cocoonId);
  if (!found) return null;
  const implanted = found.cocoon.egg && found.cocoon.seconds <= found.cocoon.implantAt;
  if (found.cocoon.egg && !implanted && found.hive.alive) found.hive.eggs++;
  return {type: "cocoon-finished", hive: found.hive.id, hostId: found.cocoon.hostId, species: found.cocoon.species, kind: found.cocoon.kind, implanted, x: found.cocoon.x, z: found.cocoon.z, text: say(rules, "cocoon-finished")};
}

/** How one camp treats another at an alert level (three camps: answer 38). A child is never a target, whoever asks. */
export function islesInfestationHiveStanceV1(rules: IslesInfestationHiveRulesV1, from: IslesInfestationFactionV1, to: IslesInfestationFactionV1, level: number): IslesInfestationStanceV1 {
  if (to === "enfant" || from === "enfant") return "ignore";
  const stance = rules.humans.stance[from]?.[to] ?? "ignore";
  if (to === "chasseur" && rules.humans.hunterShotStances.includes(from) && !rules.humans.levels.find(item => item.level === level)?.hunterShot) return "ignore";
  return stance;
}

/**
 * What the infestation does to an animal at a point: where to flee from (the middle of the resin within
 * `fauna.fleeRadiusMeters`, null when there is none), whether it stands its ground (the large ones), and the share of
 * the fauna still to be met on the island.
 */
export function islesInfestationHiveFaunaV1(rules: IslesInfestationHiveRulesV1, state: IslesInfestationHiveStateV1, grid: IslesInfestationGridV1,
  animal: {x: number; z: number; size?: string}): {fleeFrom: Point | null; defends: boolean; density: number} {
  const cells = islesInfestationResinCellsV1(state.resin, grid, animal.x, animal.z, Math.max(rules.fauna.fleeRadiusMeters, grid.cellMeters));
  let x = 0, z = 0;
  for (const cell of cells) { x += cell.x; z += cell.z; }
  return {fleeFrom: cells.length ? {x: x / cells.length, z: z / cells.length} : null, defends: rules.fauna.defendSizes.includes(animal.size ?? ""),
    density: Math.max(rules.fauna.minDensity, 1 - state.fauna.depletion)};
}

/** What is alive: for the head-up display and for the end of the hunt (nothing left alive is the victory of another module). */
export function islesInfestationHiveCensusV1(state: IslesInfestationHiveStateV1, grid: IslesInfestationGridV1):
  {hives: number; nests: number; creatures: number; individuals: number; queens: number; moults: number; eggs: number; cocoons: number; specimens: number; coverage: number; yautjaBorn: boolean} {
  const census = {hives: 0, nests: 0, creatures: 0, individuals: Object.keys(state.individuals).length, queens: 0, moults: 0, eggs: 0, cocoons: 0,
    specimens: state.humans.specimens.length, coverage: islesInfestationResinCoverageV1(state.resin, grid), yautjaBorn: state.yautjaBorn >= 0};
  for (const hive of state.hives) {
    census.cocoons += hive.cocoons.length;
    if (!hive.alive) continue;
    census.hives++;
    census.nests += hive.nests.length;
    census.creatures += islesInfestationHiveSizeV1(hive);
    census.eggs += hive.eggs;
    if (hasQueen(hive)) census.queens++;
    if (hive.queen.state === "moulting") census.moults++;
  }
  return census;
}

/** What a save keeps: plain data. */
export function islesInfestationHiveSaveV1(state: IslesInfestationHiveStateV1, grid: IslesInfestationGridV1): IslesInfestationHiveSaveV1 {
  const {resin, ...rest} = state;
  return {...(JSON.parse(JSON.stringify(rest)) as Omit<IslesInfestationHiveStateV1, "resin">), resin: islesInfestationResinSaveV1(resin, grid)};
}

/** Rebuilds the simulation from a save; null when the save is of another version or of another grid. */
export function islesInfestationHiveLoadV1(save: IslesInfestationHiveSaveV1 | null | undefined, grid: IslesInfestationGridV1): IslesInfestationHiveStateV1 | null {
  if (!save || save.version !== 1 || !save.resin) return null;
  const resin = islesInfestationResinLoadV1(save.resin, grid);
  if (!resin) return null;
  const {resin: _kept, ...rest} = save;
  void _kept;
  return {...(JSON.parse(JSON.stringify(rest)) as Omit<IslesInfestationHiveStateV1, "resin">), resin};
}
