/** The Isles V1 · wildlife of the whole archipelago (species and island lists of app/game/data/islesLivingWorldV1.json).
 * The 48 × 49 km world cannot keep a list of its animals: it is cut into cells of 128 m, and the groups
 * of a cell are a pure function of the cell, the seed and the world. Only the cells around the hunter
 * come alive; what was killed is remembered for twenty game minutes, everything else is forgotten.
 * Pure and deterministic: no engine, no clock of the machine, no Math.random. Same state, same input, same result. */
import {visibleIslesCompanionTargetV268,islesCompanionLineOfSightV268,type IslesCompanionTargetV268} from "./islesCompanionTargetV268";
import {heightAtV1, kindAtV1, type IslesMapV1} from "./islesMapV1";
import {islesAnimalPoseV1, type IslesBodyPoseV1} from "./islesActorPoseV1";
import {islesFaunaSmellReachV2, islesFaunaStepsReachV2, islesScentDriftV2, islesScentHeadingV2, islesScentOutcomeV2, islesScentPoseV2, islesTrailStepV2, islesTrailUnderV2, type IslesFaunaSensesV2, type IslesScentAirV2, type IslesScentNoteOutcomeV2, type IslesTrailPointV2} from "./islesActorSensesV2";
import {islesFlankPointV1, islesHerdFleeDirectionV1, islesMemberRankV1, type IslesFaunaBehaviourV1} from "./islesFaunaTacticsV1";
import type { IslesGroundMaskSurfaceV5 } from "./islesGroundMaskGeometryV5";
import { islesShotLineClearV3 } from "./islesShotContactV3";
import { interceptIslesMaterialStrikeV6, type IslesGroundMaterialHitV6 } from "./islesMaterialStrikeV6";

/** One species, as written in the data (`temper` and `active` are read as plain strings: an unknown value is harmless). */
export interface IslesFaunaSpeciesV1 {
  label: string; class: string; honor: number; health: number; damage: number;
  /** Metres per second at full speed. */
  speed: number;
  /** "hunter" | "pack" | "ambush" | "charge-when-hurt" | "flee" | "tracker". */
  temper: string;
  /** Group size, [min, max]. */
  group: number[];
  /** "jour" | "nuit" | "jour et nuit" | "aube et crépuscule". */
  active: string;
  /** Where the species lives, when the table of the module is not enough ("sea", "bank", "shore", "mountain"…); an unknown value is ignored. */
  habitat?: string;
  /** Whether it crosses deep water (a species of the sea always does). */
  swims?: boolean;
  note?: string;
}

/** Every number of the module. The defaults are ISLES_FAUNA_TUNING_V1; data may override any of them (`rules.faunaTuning`). */
export interface IslesFaunaTuningV1 {
  /** Side of a population cell, in metres. */
  cellMeters: number;
  /** Mean number of groups per cell, shared between `cellSlots` independent draws. */
  groupsPerCell: number;
  cellSlots: number;
  /** Tiles tried in a cell before a species gives up its place to the next of the list. */
  spawnTries: number;
  /** Draw weight of a species by class (`default` for the others): one apex for many grazers. */
  classWeights: Record<string, number>;
  /** Share of built tiles above which a cell is a town: no wild animal there. */
  settledShare: number;
  /** Livestock keeps within this distance of a named place. */
  livestockSiteMeters: number;
  /** A wild herd or a wild hunter starts no closer than this to a named place where people live or work. */
  wildSiteMeters: number;
  /** "Near the water" for bank species, "on the shore" for seals, "near a coast" for sharks. */
  bankMeters: number; shoreMeters: number; coastMeters: number;
  /** Ground level from which a tile counts as relief for mountain species. */
  mountainBase: number;
  spawnRadius: number; despawnRadius: number; maxActive: number;
  /** Game minutes during which a killed animal stays dead for its cell, and how far the hunter must be for it to return. */
  respawnMinutes: number; respawnClearMeters: number;
  /** Seconds between two looks at the cells around the hunter, and how many new cells one look may compute (the rest waits for the next step). */
  scanSeconds: number; cellsPerScan: number;
  /** Beyond this distance an animal on the ground is not animated. */
  liveRadius: number;
  sightDay: number; sightNight: number; restSightFactor: number; cloakStillFactor: number; cloakMovingFactor: number;
  /** A tracker follows the trail of a cloaked hunter within this distance. */
  trackerCloakMeters: number;
  walkFactor: number;
  /** Highest step between two neighbouring tiles (the relief is terraced). */
  stepMeters: number;
  contactMeters: number; ambushMeters: number; attackSeconds: number;
  /** Largest height difference at which a bite still lands (a hunter in a tree is out of reach). */
  reachHeight: number;
  packMin: number;
  /** A fleeing animal calms down this far from the hunter. */
  fleeMeters: number;
  /** Seconds an animal keeps the hunter in mind after losing sight of it, after a noise or a wound, and how far it then follows. */
  forgetSeconds: number; alarmSeconds: number; chaseMeters: number;
  wanderMeters: number;
  flightMin: number; flightMax: number; flightSeconds: number;
  /** Height of a swimming body on a deep-water tile. */
  swimY: number;
}

/** Default numbers (design request of 28 November 2026). */
export const ISLES_FAUNA_TUNING_V1: IslesFaunaTuningV1 = {
  cellMeters: 128, groupsPerCell: 1 / 3, cellSlots: 2, spawnTries: 20,
  classWeights: {apex: 1, "prédateur": 2, venimeux: 2, default: 4},
  settledShare: 0.15, livestockSiteMeters: 900, wildSiteMeters: 110, bankMeters: 20, shoreMeters: 12, coastMeters: 60, mountainBase: 30,
  spawnRadius: 260, despawnRadius: 380, maxActive: 40, respawnMinutes: 20, respawnClearMeters: 60, scanSeconds: 1, cellsPerScan: 3, liveRadius: 180,
  sightDay: 26, sightNight: 14, restSightFactor: 0.5, cloakStillFactor: 0.5, cloakMovingFactor: 0.6, trackerCloakMeters: 14,
  walkFactor: 0.35, stepMeters: 1, contactMeters: 1.8, ambushMeters: 4, attackSeconds: 1.5, reachHeight: 2.5, packMin: 3,
  fleeMeters: 48, forgetSeconds: 6, alarmSeconds: 20, chaseMeters: 70, wanderMeters: 14,
  flightMin: 6, flightMax: 12, flightSeconds: 5, swimY: -0.4,
};

/** The part of the living-world data this module reads, plus the flags of the running game. */
export interface IslesFaunaRulesV1 {
  species: Record<string, IslesFaunaSpeciesV1>;
  islands: Record<string, {fauna: string[]}>;
  /** An enclosure of the Eastbank zoo was opened: its escaped big cat may now appear there. */
  zooOpen?: boolean;
  faunaTuning?: Partial<IslesFaunaTuningV1>;
  /** Predators hunting animals (docs/campagne/ISLES_MONDE_VIVANT_20261128.md, 7.4). */
  predation?: IslesFaunaPredationV1;
  /** Herds whose grazing centre turns on a circle over the days. */
  migration?: {hoursPerRound: number; meters: Record<string, number>};
  /** Behaviour of Story ISLES-IA-ANIM (stalk, pounce, threat, territory, herd flight, pack flanking); off when absent
   * (islesFaunaWithBehaviourV1 of islesFaunaTacticsV1 switches it on). */
  behaviourV1?: IslesFaunaBehaviourV1;
  /** Senses of Story ISLES-IA-ANIM-2 (steps heard, smell on the wind, trail of the hunter); off when absent
   * (islesFaunaWithSensesV2 of islesActorSensesV2 switches them on). */
  sensesV2?: IslesFaunaSensesV2;
  /** Signature prey of the islands (islesLegendaryMindV1, Story ISLES-LOT-C): island → species → factor on its weight in
   * the draw of a cell. None: the class weights only. */
  signatureV1?: Record<string, Record<string, number>>;
  /** Whether a group of a cell shows up (the populations of islesVieFaunaV1); every group when absent. */
  presentV1?: (group: IslesFaunaGroupV1) => boolean;
}

/** Who hunts whom, and how long a chase and a meal last. */
export interface IslesFaunaPredationV1 {
  meters: number; startSeconds: number; fleeMeters: number; giveUpSeconds: number; feedSeconds: number;
  preys: Record<string, string[]>;
}

/** A legendary animal of an island: a stronger animal of a species, met on some days, with its own trophy. */
export interface IslesFaunaLegendaryV1 {
  id: string; name: string; species: string; island: string; zone: string; chance: number;
  /** Factors on the health, the damage and the honour of its species. */
  health: number; damage: number; honor: number;
  /** Honour the factor applies to when its species is worth none (a harmless species made dangerous: Story ISLES-LOT-C). */
  honorBase?: number;
}

/** What the module asks of the world; the result of createArchipelagoWorldV1 fits as it is. */
export interface IslesFaunaWorldV1 {
  map: IslesMapV1;
  sites: {x: number; z: number; stamp?: string}[];
  placeAt(x: number, z: number): {islandId: string; underground?: string} | null;
  tileAt(tx: number, tz: number): {kind: string; height: number; base: number};
}

/** Game time: `hour` in 0..24; `day` lets the twenty minutes of a kill span midnight and long skips. */
export interface IslesFaunaClockV1 { hour: number; day?: number }
/** `humanSight` scales how far eyes carry (animals included); `noiseCover` (0..1) is the share of a noise the weather drowns. */
/** `cloakSight` multiplies the distance a cloaked hunter is seen from when the rain makes the cloak shimmer (default 1). */
export interface IslesFaunaWeatherV1 { humanSight: number; noiseCover: number; cloakSight?: number;
  /** The air for the smell (senses only, islesActorSensesV2): unit vector of where the wind blows, its speed, gust and
   * weather type (islesScentAirV2 from the wind of the world); none: still air. */
  wind?: IslesScentAirV2 | null }
/** The hunter as the animals perceive it. `noise` is the reach in metres of a sound made during this step (a plasma shot). */
export interface IslesFaunaPlayerV1 {supportTargetsV268?:readonly IslesCompanionTargetV268[]; groundBiomaskV6?:()=>IslesGroundMaskSurfaceV5|null; x: number; y: number; z: number; cloaked: boolean; moving: boolean; noise?: number; decoys?: {x:number;y:number;z:number;range:number}[] }

/** Where a species lives. */
export type IslesFaunaHabitatV1 = "sea" | "bank" | "shore" | "anywhere" | "mountain" | "livestock" | "settled" | "land";

/** How a species uses the tiles. */
export interface IslesFaunaProfileV1 {
  habitat: IslesFaunaHabitatV1;
  /** Crosses deep water. */
  swims: boolean;
  /** Never leaves deep water. */
  waterOnly: boolean;
  /** Bird: perches on any column and takes off when disturbed. */
  flies: boolean;
  /** Vermin, birds and trained animals: at home on built tiles and in towns. */
  tolerated: boolean;
}

/** One group of a cell at its starting place. `resting` is the only field that depends on the clock. */
export interface IslesFaunaGroupV1 {
  /** `cellX:cellZ:index`. */
  key: string;
  cellX: number; cellZ: number; index: number;
  species: string; islandId: string;
  resting: boolean;
  /** Starting position of each member, in metres (y is the ground). */
  members: {x: number; y: number; z: number}[];
}

/** What an animal is doing; `rest` is an animal outside its hours. */
export type IslesFaunaMoodV1 = "rest" | "idle" | "wander" | "alert" | "flee" | "hunt" | "charge" | "fly" | "feed" | "dead";

/** A living (or freshly killed) animal near the hunter. Position is the feet, in metres; y is up. */
export interface IslesFaunaAnimalV1 {
  restrainedForV268?:number;
  /** `cellX:cellZ:groupIndex:memberIndex`: the same animal keeps the same id whenever its cell is loaded. */
  id: string;
  group: string;
  species: string; label: string; honor: number; damage: number; speed: number; temper: string; active: string;
  swims: boolean; waterOnly: boolean; flies: boolean;
  x: number; y: number; z: number; yaw: number;
  homeX: number; homeZ: number; goalX: number; goalZ: number;
  health: number; maxHealth: number;
  state: IslesFaunaMoodV1;
  airborne: boolean;
  /** Height above the ground while airborne. */
  altitude: number;
  hurt: boolean;
  /** Set by damageIslesFaunaV1, turned into an alarm by the next step. */
  struck: boolean;
  dead: boolean;
  /** Seconds left in the current pause, walk or flight. */
  timer: number;
  /** Seconds during which the animal still has the hunter in mind. */
  alarm: number;
  attackTimer: number;
  /** Side tried first when the way is blocked. */
  turn: number;
  /** Animal this predator is chasing, if any. */
  prey?: string | null;
  /** Radius (m) of the circle its grazing centre turns on (0: it keeps its place), and the game hour it appeared at: the
   * herd starts from its place and drifts from there (about 120 m an hour for an antelope). */
  migrate?: number; bornHours?: number;
  /** Id of the legendary it is, if it is one. */
  legendary?: string;
  /** Behaviour only (all optional, older states stay valid). `act`: what the body shows during this step (stalk, pounce,
   * threat, flinch, return). */
  act?: string;
  /** Seconds left of a flinch, a threat display, a pounce; before the next pounce; deaf to the hunter after giving up a chase. */
  flinch?: number; threat?: number; pounce?: number; pounceReady?: number; calm?: number;
  /** It already threatened the hunter since it last calmed down; it creeps on its prey unseen. */
  threatened?: boolean; stalking?: boolean;
  /** Clock of the state (`seconds`) at its last bite and at its death. */
  bitAt?: number; diedAt?: number;
  /** Senses (only with `rules.sensesV2`): seconds left of sniffing the air, of following the trail, the point it heads for,
   * and the clock of the newest trail point already followed. */
  sniff?: number; track?: number; trackX?: number; trackZ?: number; trackedAt?: number;
  /** The readable reaction to the smell (`sensesV2.scentReaction`): the clock of the state when it caught the smell, the
   * heading the smell came from, and the seconds left of working up the wind or of standing its ground. */
  scentAt?: number; scentYaw?: number; approach?: number; stand?: number;
  /** Seconds left of the memory of the smell (`scentReaction.memorySeconds`, Story ISLES-FINITIONS-IA-HUD): meanwhile the smell
   * alone no longer stops it to sniff. */
  scentCalm?: number;
}

/** Everything the fauna remembers. Plain data: it can be saved or sent as it is. */
export interface IslesFaunaStateV1 {
  seed: number;
  /** Seeded generator of the live behaviour (wandering, flights). */
  rng: number;
  /** Game minutes elapsed since the first step. */
  minutes: number;
  lastClock: number | null;
  scanTimer: number;
  scanCell: string;
  /** Groups of the cells around the hunter, kept only while they are near. */
  cells: Record<string, IslesFaunaGroupV1[]>;
  /** Animal id → game minute of its death. */
  killed: Record<string, number>;
  animals: IslesFaunaAnimalV1[];
  /** Seconds of steps since the state was created (poses: the age of a bite or of a death). Optional for older states. */
  seconds?: number;
  /** Trail of the hunter (senses only). */
  trailV2?: IslesTrailPointV2[];
}

export type IslesFaunaEventV1 =
  | {type: "attack"; animalId: string; damage: number; targetId?:string}
  | {type: "ground-hit"; animalId: string; hit: IslesGroundMaterialHitV6}
  /** Birds taking off: a signal seen from far away. */
  | {type: "flushed"; species: string; x: number; z: number}
  | {type: "spooked"; species: string}
  /** A predator killed an animal: a body on the ground, a meal to come. */
  | {type: "preyKilled"; predator: string; prey: string; x: number; z: number}
  /** Senses of the second pass: an animal out of sight starts sniffing the hunter's smell (not his steps); `drift` is how
   * straight the wind carries it (1 downwind of him, 0 across or calm). `outcome` (with `scentReaction`): what it will do once it
   * has sniffed, for the journal (flee, approach, stand, or watch: a prey already beyond the distance it runs from). */
  | {type: "scented"; animalId: string; species: string; drift: number; outcome?: IslesScentNoteOutcomeV2};

/** One animal as the renderer needs it. `model` is the species id. */
export interface IslesFaunaViewV1 {
  id: string; species: string; label: string; model: string;
  x: number; y: number; z: number; yaw: number;
  state: IslesFaunaMoodV1; airborne: boolean; dead: boolean; health01: number;
  /** Act shown by the body, and the pose to draw (islesActorPoseV1). */
  act?: string; pose?: IslesBodyPoseV1;
}

/** The escaped big cat of the zoo: never drawn unless `rules.zooOpen`, and only on its island. */
const ZOO_SPECIES = "fauve-du-zoo", ZOO_ISLAND = "eastbank";
/** Habitat by species id, then by class; everything else lives on open land. */
const HABITAT_BY_ID: Record<string, IslesFaunaHabitatV1> = {
  requin: "sea", crocodile: "bank", alligator: "bank", anaconda: "bank", heron: "bank", tortue: "bank",
  phoque: "shore", morse: "shore", mouflon: "mountain", "chevre-sauvage": "mountain", aigle: "mountain",
};
const HABITAT_BY_CLASS: Record<string, IslesFaunaHabitatV1> = {oiseau: "anywhere", "bétail": "livestock", nuisible: "settled", "dressé": "settled"};
const HABITATS: ReadonlySet<string> = new Set(["sea", "bank", "shore", "anywhere", "mountain", "livestock", "settled", "land"]);
const SWIMMERS = new Set(["requin", "crocodile", "alligator", "anaconda", "tortue", "phoque", "morse"]);
const TOLERATED_CLASSES = new Set(["nuisible", "oiseau", "dressé"]);
/** Tiles an animal walks on (reeds and crops stand like bushes). Any kind absent from GROUND and PERCH (lava, kinds added later) is an obstacle. */
const GROUND = new Set(["sand", "grass", "jungle", "mud", "road", "rail", "bush", "reed", "crop", "snow", "savanna", "rock", "ford"]);
/** Columns a bird perches on. */
const PERCH = new Set(["tree", "pine", "palm", "cactus", "deadtree", "roof", "building", "wall", "crate", "ruin", "pillar"]);
/** Built tiles: no wild animal starts there. */
const BUILT = new Set(["road", "rail", "building", "roof", "wall", "pillar", "crate"]);
const DEEP = "water", SHALLOW = "ford";
/** Two tiles with a waterline between them: [dry x, dry z, wet x, wet z]. */
type Edge = [number, number, number, number];
const RING: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function hashInt(a: number, b: number, c: number, d: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2246822519) ^ Math.imul(d | 0, 3266489917);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Next value in [0, 1) of the generator kept in `holder.rng` (mulberry32). */
function draw(holder: {rng: number}): number {
  holder.rng = (holder.rng + 0x6D2B79F5) | 0;
  let v = Math.imul(holder.rng ^ (holder.rng >>> 15), 1 | holder.rng);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

const tuningOf = (rules: IslesFaunaRulesV1): IslesFaunaTuningV1 => rules.faunaTuning ? {...ISLES_FAUNA_TUNING_V1, ...rules.faunaTuning} : ISLES_FAUNA_TUNING_V1;
const isNight = (hour: number) => { const h = ((hour % 24) + 24) % 24; return h >= 20 || h < 5; };

/** Habitat and way of moving of a species, from its id and its class. */
export function islesFaunaProfileV1(id: string, species: IslesFaunaSpeciesV1): IslesFaunaProfileV1 {
  const written = species.habitat !== undefined && HABITATS.has(species.habitat) ? species.habitat as IslesFaunaHabitatV1 : undefined;
  const habitat = written ?? HABITAT_BY_ID[id] ?? HABITAT_BY_CLASS[species.class] ?? "land";
  return {habitat, swims: habitat === "sea" || (species.swims ?? SWIMMERS.has(id)), waterOnly: habitat === "sea", flies: species.class === "oiseau", tolerated: TOLERATED_CLASSES.has(species.class)};
}

/** Whether a species is in its hours: night is 20 h – 5 h, dawn and dusk are 5 – 8 h and 17 – 20 h. */
export function islesFaunaActiveV1(active: string, hour: number): boolean {
  const h = ((hour % 24) + 24) % 24, night = isNight(h);
  if (active === "nuit") return night;
  if (active === "jour") return !night;
  if (active === "aube et crépuscule") return (h >= 5 && h < 8) || (h >= 17 && h < 20);
  return true;
}

/** Distance in metres at which an animal perceives the hunter: 26 m in its own light and 14 m otherwise,
 * scaled by the weather, halved at rest, reduced by the cloak (more when the hunter stands still).
 * A tracker keeps the trail of a cloaked hunter within 14 m. */
export function islesFaunaSightV1(animal: {active: string; temper: string}, clock: IslesFaunaClockV1, weather: IslesFaunaWeatherV1,
  player: {cloaked: boolean; moving: boolean}, resting: boolean, tuning: IslesFaunaTuningV1 = ISLES_FAUNA_TUNING_V1): number {
  const ownLight = isNight(clock.hour) === (animal.active === "nuit");
  let range = (ownLight ? tuning.sightDay : tuning.sightNight) * weather.humanSight;
  if (player.cloaked) range *= Math.min(1, (player.moving ? tuning.cloakMovingFactor : tuning.cloakStillFactor) * (weather.cloakSight ?? 1));
  if (resting) range *= tuning.restSightFactor;
  else if (animal.temper === "tracker" && player.cloaked) range = Math.max(range, tuning.trackerCloakMeters);
  return range;
}

/** Whether a body of this profile can be on a tile of this kind. */
function stands(profile: {swims: boolean; waterOnly: boolean; flies: boolean}, kind: string): boolean {
  if (profile.waterOnly) return kind === DEEP;
  if (kind === DEEP) return profile.swims;
  return GROUND.has(kind) || (profile.flies && PERCH.has(kind));
}

/** Whether a tile matching `test` lies within `radius` tiles, looked for along eight directions. */
function tileNear(world: IslesFaunaWorldV1, tx: number, tz: number, radius: number, test: (kind: string) => boolean): boolean {
  for (let r = 1; r <= radius; r += r < 3 ? 1 : 2) for (const [dx, dz] of RING) if (test(world.tileAt(tx + dx * r, tz + dz * r).kind)) return true;
  return false;
}

/** Groups of one cell of 128 m: the species is drawn in the list of the island under the centre of the cell,
 * the size in its `group` range, and every member starts on a tile its species can live on.
 * Deterministic and without memory; the clock only decides `resting`. A cell centred on the sea holds aquatic species only
 * (sharks in the water, seals or turtles on the shore it may contain). */
export function islesFaunaCellV1(rules: IslesFaunaRulesV1, world: IslesFaunaWorldV1, cellX: number, cellZ: number, seed: number, clock: IslesFaunaClockV1): IslesFaunaGroupV1[] {
  const t = tuningOf(rules), tile = world.map.tileMeters, span = Math.max(1, Math.round(t.cellMeters / tile)), x0 = cellX * span, z0 = cellZ * span;
  const centerX = (x0 + span / 2) * tile, centerZ = (z0 + span / 2) * tile;
  // No wild animals below or inside (islesUndergroundV1): the places have their own life, if any.
  if (world.placeAt(centerX, centerZ)?.underground) return [];
  let islandId = world.placeAt(centerX, centerZ)?.islandId ?? null;
  const marine = islandId === null;
  // Survey of the cell on a 6 × 6 grid: how much of it is sea, shore, town, and between which points a shore or a bank runs.
  const isDeep = (kind: string) => kind === DEEP, isWet = (kind: string) => kind === DEEP || kind === SHALLOW;
  const at = (i: number) => Math.floor((i + 0.5) * span / 6), seen: string[] = [];
  const shores: Edge[] = [], banks: Edge[] = [];
  let land = 0, deep = 0, wet = 0, built = 0, settled = 0;
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
    const tx = x0 + at(i), tz = z0 + at(j), kind = world.tileAt(tx, tz).kind;
    seen.push(kind);
    for (const [pi, pj] of [[i - 1, j], [i, j - 1]]) {
      if (pi < 0 || pj < 0) continue;
      const other = seen[pj * 6 + pi], ox = x0 + at(pi), oz = z0 + at(pj);
      if (isDeep(kind) !== isDeep(other)) shores.push(isDeep(kind) ? [ox, oz, tx, tz] : [tx, tz, ox, oz]);
      if (isWet(kind) !== isWet(other)) banks.push(isWet(kind) ? [ox, oz, tx, tz] : [tx, tz, ox, oz]);
    }
    if (kind === DEEP) { deep++; wet++; continue; }
    land++;
    if (kind === SHALLOW) wet++;
    if (BUILT.has(kind)) built++;
    if (BUILT.has(kind) || kind === "ruin") settled++;
    if (islandId === null) islandId = world.placeAt((tx + 0.5) * tile, (tz + 0.5) * tile)?.islandId ?? null;
  }
  const list = islandId === null ? undefined : rules.islands[islandId]?.fauna;
  if (islandId === null || !list) return [];
  const island = islandId;
  const pool = list.filter(id => rules.species[id] && (id !== ZOO_SPECIES || (rules.zooOpen === true && island === ZOO_ISLAND))
    && (!marine || islesFaunaProfileV1(id, rules.species[id]).swims));
  if (!pool.length) return [];
  const town = land > 0 && built / land > t.settledShare;
  const nearSite = world.sites.some(site => Math.hypot(site.x - centerX, site.z - centerZ) <= t.livestockSiteMeters);
  const holder = {rng: hashInt(cellX, cellZ, seed, 977)}, random = () => draw(holder);
  const signature = rules.signatureV1?.[island];
  const weightOf = (id: string) => (t.classWeights[rules.species[id].class] ?? t.classWeights.default ?? 1) * (signature?.[id] ?? 1);

  /** Named places where people live or work, close enough to matter to this cell. */
  const peopled = world.sites.filter(site => site.stamp !== undefined && site.stamp !== "none"
    && Math.hypot(site.x - centerX, site.z - centerZ) <= t.wildSiteMeters + span * tile);
  const wild = (profile: IslesFaunaProfileV1) => !profile.tolerated && profile.habitat !== "livestock" && profile.habitat !== "settled";
  /** Whether the cell as a whole suits the species (cheap, before any tile is tried). */
  const cellSuits = (profile: IslesFaunaProfileV1) => {
    if (!profile.tolerated && town) return false;
    switch (profile.habitat) {
      case "sea": return deep > 0;
      case "bank": return wet > 0;
      case "shore": return deep > 0 && land > 0;
      case "livestock": return nearSite;
      case "settled": return settled > 0;
      default: return true;
    }
  };
  /** Whether a member of the species may start on this tile. */
  const tileSuits = (profile: IslesFaunaProfileV1, tx: number, tz: number, anchor: boolean) => {
    const here = world.tileAt(tx, tz), kind = here.kind;
    if (!stands(profile, kind)) return false;
    if (profile.habitat === "sea") return !anchor || tileNear(world, tx, tz, Math.round(t.coastMeters / tile), other => other !== DEEP);
    if (kind === DEEP) return false;
    if (!profile.tolerated && BUILT.has(kind)) return false;
    if (!anchor) return true;
    // The wild keeps its distance from the places of people: no herd grazes between the cars of a camp.
    if (wild(profile) && peopled.some(site => Math.hypot(site.x - (tx + 0.5) * tile, site.z - (tz + 0.5) * tile) < t.wildSiteMeters)) return false;
    if (profile.habitat === "bank" && kind !== SHALLOW && !tileNear(world, tx, tz, Math.round(t.bankMeters / tile), other => other === DEEP || other === SHALLOW)) return false;
    if (profile.habitat === "shore" && !tileNear(world, tx, tz, Math.round(t.shoreMeters / tile), other => other === DEEP)) return false;
    // Not an isolated block: at least one neighbour can be walked to.
    return profile.flies || RING.slice(0, 4).some(([dx, dz]) => { const next = world.tileAt(tx + dx, tz + dz); return stands(profile, next.kind) && Math.abs(next.height - here.height) <= t.stepMeters; });
  };
  /** Follows one surveyed edge down to the two neighbouring tiles where the dry side meets the water. */
  const waterline = (edges: Edge[], water: (kind: string) => boolean): Edge => {
    let [dryX, dryZ, wetX, wetZ] = edges[Math.floor(random() * edges.length)];
    while (Math.max(Math.abs(wetX - dryX), Math.abs(wetZ - dryZ)) > 1) {
      const midX = Math.round((dryX + wetX) / 2), midZ = Math.round((dryZ + wetZ) / 2);
      if (water(world.tileAt(midX, midZ).kind)) { wetX = midX; wetZ = midZ; } else { dryX = midX; dryZ = midZ; }
    }
    return [dryX, dryZ, wetX, wetZ];
  };
  const anchorFor = (profile: IslesFaunaProfileV1): [number, number] | null => {
    // Species of the water's edge go straight to it; the others try tiles of the cell at random.
    const edges = profile.habitat === "bank" ? banks : profile.habitat === "sea" || profile.habitat === "shore" ? shores : null;
    for (let i = 0; edges && edges.length && i < 4; i++) {
      const [dryX, dryZ, wetX, wetZ] = waterline(edges, profile.habitat === "bank" ? isWet : isDeep);
      const [tx, tz] = profile.habitat === "sea" ? [wetX, wetZ] : [dryX, dryZ];
      if (tileSuits(profile, tx, tz, true)) return [tx, tz];
    }
    let fallback: [number, number] | null = null;
    for (let i = 0; i < (edges ? t.spawnTries / 4 : t.spawnTries); i++) {
      const tx = x0 + Math.floor(random() * span), tz = z0 + Math.floor(random() * span);
      if (!tileSuits(profile, tx, tz, true)) continue;
      if (profile.habitat !== "mountain" || world.tileAt(tx, tz).base >= t.mountainBase) return [tx, tz];
      fallback ??= [tx, tz];
    }
    return fallback;
  };

  const groups: IslesFaunaGroupV1[] = [];
  for (let slot = 0; slot < t.cellSlots; slot++) {
    if (random() >= t.groupsPerCell / t.cellSlots) continue;
    // Weighted draw in the list of the island; a species without a place in this cell is set aside and the draw is made again.
    const left = pool.filter(id => cellSuits(islesFaunaProfileV1(id, rules.species[id])));
    while (left.length) {
      let roll = random() * left.reduce((sum, id) => sum + weightOf(id), 0), pick = 0;
      while (pick < left.length - 1 && (roll -= weightOf(left[pick])) >= 0) pick++;
      const id = left[pick], species = rules.species[id], profile = islesFaunaProfileV1(id, species);
      const anchor = anchorFor(profile);
      if (!anchor) { left.splice(pick, 1); continue; }
      const least = Math.max(1, Math.round(species.group[0] ?? 1)), most = Math.max(least, Math.round(species.group[1] ?? least));
      const size = least + Math.floor(random() * (most - least + 1)), spread = 3 + Math.ceil(size / 2);
      const members: IslesFaunaGroupV1["members"] = [];
      for (let m = 0; m < size; m++) {
        let [tx, tz] = anchor;
        for (let tries = 0; m > 0 && tries < 6; tries++) {
          const nx = anchor[0] + Math.round((random() * 2 - 1) * spread), nz = anchor[1] + Math.round((random() * 2 - 1) * spread);
          if (tileSuits(profile, nx, nz, false)) { tx = nx; tz = nz; break; }
        }
        const here = world.tileAt(tx, tz);
        members.push({x: (tx + 0.2 + random() * 0.6) * tile, y: here.kind === DEEP ? t.swimY : here.height, z: (tz + 0.2 + random() * 0.6) * tile});
      }
      groups.push({key: cellX + ":" + cellZ + ":" + slot, cellX, cellZ, index: slot, species: id, islandId: island, resting: !islesFaunaActiveV1(species.active, clock.hour), members});
      break;
    }
  }
  return groups;
}

/** Empty fauna: the first step fills it around the hunter. */
export function createIslesFaunaV1(seed: number): IslesFaunaStateV1 {
  return {seed, rng: hashInt(seed, 31, 7, 2026), minutes: 0, lastClock: null, scanTimer: 0, scanCell: "", cells: {}, killed: {}, animals: []};
}

interface StepContext {
  targetId?:string;
  /** Senses of the second pass and the trail of the hunter; null when off. */
  sv?: IslesFaunaSensesV2 | null; trail?: readonly IslesTrailPointV2[];
  t: IslesFaunaTuningV1; map: IslesMapV1; player: IslesFaunaPlayerV1; clock: IslesFaunaClockV1; weather: IslesFaunaWeatherV1; dt: number;
  random: () => number; events: IslesFaunaEventV1[];
  animals: IslesFaunaAnimalV1[];
  /** Living members per group. */
  alive: Map<string, number>;
  /** Groups that already sent a `flushed` or `spooked` event during this step. */
  told: Set<string>;
  predation: IslesFaunaPredationV1 | null;
  migration: {hoursPerRound: number; meters: Record<string, number>} | null;
  /** Behaviour of Story ISLES-IA-ANIM (null when off), clock of the state, centre of each group on the ground. */
  bx: IslesFaunaBehaviourV1 | null; now: number; centres: Map<string, {x: number; z: number}>;
}

/** Game hours since the start of the clock. */
const hoursOf = (clock: IslesFaunaClockV1) => (clock.day ?? 0) * 24 + clock.hour;

/** Phase (radians) of the migration of a group, drawn from its key. */
function phaseOf(group: string): number {
  let code = 0;
  for (let i = 0; i < group.length; i++) code = Math.imul(code, 31) + group.charCodeAt(i) | 0;
  return ((code >>> 0) % 6283) / 1000;
}

/** Where a herd grazes now: its home, moved along its circle of migration since the hour it settled there. Pure. */
export function islesFaunaGrazingCentreV1(a: Pick<IslesFaunaAnimalV1, "homeX" | "homeZ" | "group" | "migrate" | "bornHours">, clock: IslesFaunaClockV1,
  migration: {hoursPerRound: number} | null): {x: number; z: number} {
  const radius = a.migrate ?? 0;
  if (!radius || !migration) return {x: a.homeX, z: a.homeZ};
  const hours = hoursOf(clock), turn = Math.PI * 2 / migration.hoursPerRound, phase = phaseOf(a.group);
  const now = hours * turn + phase, born = (a.bornHours ?? hours) * turn + phase;
  return {x: a.homeX + (Math.sin(now) - Math.sin(born)) * radius, z: a.homeZ + (Math.cos(now) - Math.cos(born)) * radius};
}

/** A predator that does not have the hunter in mind hunts an animal of its list: it picks one (its pack follows), chases it,
 * gives up after a while, or kills it and eats on the spot. Returns true while this takes the step. */
function predate(c: StepContext, a: IslesFaunaAnimalV1): boolean {
  const p = c.predation, list = p?.preys[a.species];
  if (!p || !list?.length) return false;
  if (a.state === "feed") {
    a.timer -= c.dt;
    if (a.timer <= 0) { a.state = "idle"; a.timer = 2; a.homeX = a.x; a.homeZ = a.z; a.bornHours = hoursOf(c.clock); }
    return true;
  }
  let target = a.prey ? c.animals.find(other => other.id === a.prey && !other.dead) ?? null : null;
  if (!target) {
    a.prey = null;
    if (c.random() >= c.dt / p.startSeconds) return false;
    let best = p.meters;
    for (const other of c.animals) {
      if (other.dead || other.airborne || !list.includes(other.species)) continue;
      const d = Math.hypot(other.x - a.x, other.z - a.z);
      if (d < best) { best = d; target = other; }
    }
    if (!target) return false;
    a.prey = target.id; a.timer = p.giveUpSeconds;
    // The pack hunts together.
    for (const mate of c.animals) if (mate.group === a.group && mate !== a && !mate.dead && !mate.prey) { mate.prey = target.id; mate.timer = p.giveUpSeconds; }
  }
  const dx = target.x - a.x, dz = target.z - a.z, d = Math.hypot(dx, dz);
  if (d <= c.t.contactMeters) {
    target.dead = true; target.health = 0; target.state = "dead"; target.alarm = 0;
    if (c.bx) { target.diedAt = c.now; a.bitAt = c.now; a.stalking = false; }
    c.events.push({type: "preyKilled", predator: a.species, prey: target.species, x: target.x, z: target.z});
    for (const hunter of c.animals) if (hunter.prey === target.id) { hunter.prey = null; hunter.state = "feed"; hunter.timer = p.feedSeconds; }
    return true;
  }
  a.timer -= c.dt;
  if (a.timer <= 0) { a.prey = null; a.state = "idle"; a.timer = 2; return true; }
  a.state = "hunt";
  // Behaviour: it creeps on its prey, unseen, until close enough to rush it.
  if (c.bx && d > c.bx.stalkMeters) { a.stalking = true; a.act = "stalk"; walk(c, a, dx, dz, a.speed * c.bx.stalkFactor); return true; }
  a.stalking = false;
  walk(c, a, dx, dz, a.speed);
  return true;
}

/** The nearest predator chasing this animal, within `fleeMeters`. */
function hunterOf(c: StepContext, a: IslesFaunaAnimalV1): IslesFaunaAnimalV1 | null {
  if (!c.predation) return null;
  let found: IslesFaunaAnimalV1 | null = null, best = c.predation.fleeMeters;
  for (const other of c.animals) {
    // A predator still creeping unseen does not frighten its prey yet.
    if (other.dead || other.prey !== a.id || other.stalking) continue;
    const d = Math.hypot(other.x - a.x, other.z - a.z);
    if (d < best) { best = d; found = other; }
  }
  return found;
}

/** Height of a body on a tile. */
function surface(map: IslesMapV1, tx: number, tz: number, swimY: number): number {
  return kindAtV1(map, tx, tz) === DEEP ? swimY : heightAtV1(map, tx, tz);
}

/** Whether the animal can pass from one tile to a neighbour: no obstacle, no deep water unless it swims, a step of 1 m at most. */
function passable(c: StepContext, a: IslesFaunaAnimalV1, fromX: number, fromZ: number, toX: number, toZ: number): boolean {
  if (fromX === toX && fromZ === toZ) return true;
  const to: string = kindAtV1(c.map, toX, toZ);
  if (!stands(a, to)) return false;
  if (to === DEEP || kindAtV1(c.map, fromX, fromZ) === DEEP) return true;
  return Math.abs(heightAtV1(c.map, toX, toZ) - heightAtV1(c.map, fromX, fromZ)) <= c.t.stepMeters;
}

/** Moves on the ground toward a direction, turning aside when the way is blocked. Returns false when nothing was possible. */
function walk(c: StepContext, a: IslesFaunaAnimalV1, dirX: number, dirZ: number, speed: number): boolean {
  const length = Math.hypot(dirX, dirZ), distance = speed * c.dt;
  if (length < 1e-6 || distance <= 0) return false;
  const tile = c.map.tileMeters, steps = Math.max(1, Math.ceil(distance / (tile / 2))), hop = distance / steps, heading = Math.atan2(dirX, dirZ);
  let moved = false;
  for (let s = 0; s < steps; s++) {
    const fromX = Math.floor(a.x / tile), fromZ = Math.floor(a.z / tile);
    let done = false;
    for (const offset of [0, 0.7 * a.turn, -0.7 * a.turn, 1.4 * a.turn, -1.4 * a.turn]) {
      const yaw = heading + offset, nx = a.x + Math.sin(yaw) * hop, nz = a.z + Math.cos(yaw) * hop;
      if (!passable(c, a, fromX, fromZ, Math.floor(nx / tile), Math.floor(nz / tile))) continue;
      a.x = nx; a.z = nz; a.yaw = yaw;
      if (offset !== 0) a.turn = Math.sign(offset);
      done = moved = true;
      break;
    }
    if (!done) { a.turn = -a.turn; break; }
  }
  a.y = surface(c.map, Math.floor(a.x / tile), Math.floor(a.z / tile), c.t.swimY);
  return moved;
}

/** Bird in the air: away from the hunter, then down on the first tile it can perch on; after a while over the sea it turns back to where it came from. */
function fly(c: StepContext, a: IslesFaunaAnimalV1, dx: number, dz: number, d: number): void {
  const tile = c.map.tileMeters;
  a.timer -= c.dt;
  let tx = Math.floor(a.x / tile), tz = Math.floor(a.z / tile);
  if (a.timer <= 0) {
    const home = Math.hypot(a.homeX - a.x, a.homeZ - a.z);
    if (stands(a, kindAtV1(c.map, tx, tz)) || home < 1.5 || a.timer < -40) {
      a.airborne = false; a.altitude = 0; a.state = "idle"; a.alarm = 0; a.timer = 2 + c.random() * 4;
      a.homeX = a.x; a.homeZ = a.z; a.bornHours = hoursOf(c.clock); a.y = surface(c.map, tx, tz, c.t.swimY);
      return;
    }
    if (a.timer < -8) a.yaw = Math.atan2(a.homeX - a.x, a.homeZ - a.z);
  } else if (d > 0.5) a.yaw = Math.atan2(-dx, -dz);
  a.x += Math.sin(a.yaw) * a.speed * c.dt; a.z += Math.cos(a.yaw) * a.speed * c.dt;
  tx = Math.floor(a.x / tile); tz = Math.floor(a.z / tile);
  a.y = Math.max(0, heightAtV1(c.map, tx, tz)) + a.altitude;
}

/** Quiet life: asleep outside its hours, otherwise short walks around its home. Birds stay where they landed. */
function graze(c: StepContext, a: IslesFaunaAnimalV1, resting: boolean): void {
  if (resting) { a.state = "rest"; return; }
  if (a.state === "wander") {
    const gx = a.goalX - a.x, gz = a.goalZ - a.z;
    a.timer -= c.dt;
    if (Math.hypot(gx, gz) < 1 || a.timer <= 0 || !walk(c, a, gx, gz, a.speed * c.t.walkFactor)) { a.state = "idle"; a.timer = 2 + c.random() * 5; }
    return;
  }
  if (a.state !== "idle") { a.state = "idle"; a.timer = 1 + c.random() * 4; }
  a.timer -= c.dt;
  if (a.timer > 0 || a.flies) return;
  const angle = c.random() * Math.PI * 2, reach = (0.3 + 0.7 * c.random()) * c.t.wanderMeters, centre = islesFaunaGrazingCentreV1(a, c.clock, c.migration);
  a.goalX = centre.x + Math.sin(angle) * reach; a.goalZ = centre.z + Math.cos(angle) * reach;
  a.state = "wander"; a.timer = 12;
}

/** Warns the rest of the group: a herd bolts together, a pack hunts together. */
function warnGroup(c: StepContext, a: IslesFaunaAnimalV1): void {
  for (const mate of c.animals) if (mate.group === a.group && mate !== a && !mate.dead) mate.alarm = Math.max(mate.alarm, c.t.forgetSeconds);
}

/** The animal keeps the smell in mind for `scentReaction.memorySeconds` (nothing without that tuning). */
function remember(c: StepContext, a: IslesFaunaAnimalV1): void {
  const memory = c.sv?.scentReaction?.memorySeconds;
  if (memory !== undefined && memory > 0) a.scentCalm = memory;
}

/** Runs from the hunter; a bird takes off instead. Calms down once far enough. */
function flee(c: StepContext, a: IslesFaunaAnimalV1, dx: number, dz: number, d: number, perceived: boolean, safe: number): void {
  if (a.state !== "flee") {
    if (perceived) warnGroup(c, a);
    if (a.flies) {
      a.airborne = true; a.state = "fly"; a.altitude = c.t.flightMin + c.random() * (c.t.flightMax - c.t.flightMin); a.timer = c.t.flightSeconds * (0.8 + 0.4 * c.random());
      if (!c.told.has(a.group)) { c.told.add(a.group); c.events.push({type: "flushed", species: a.species, x: a.x, z: a.z}); }
      fly(c, a, dx, dz, d);
      return;
    }
    a.state = "flee";
    if (!c.told.has(a.group)) { c.told.add(a.group); c.events.push({type: "spooked", species: a.species}); }
  }
  if (d >= safe) {
    a.state = "idle"; a.alarm = 0; a.timer = 2 + c.random() * 4; a.homeX = a.x; a.homeZ = a.z; a.bornHours = hoursOf(c.clock);
    // Safe: it remembers the smell for a while, so the same smell does not stop it to sniff and run again.
    remember(c, a);
    return;
  }
  // Behaviour: a herd runs together, away from the threat and toward its own.
  if (c.bx && d > 0.01) {
    const way = islesHerdFleeDirectionV1(a, {x: a.x + dx, z: a.z + dz}, c.centres.get(a.group) ?? null, c.bx.herdCohesion, c.bx.herdSpread);
    walk(c, a, way.x, way.z, a.speed);
    return;
  }
  if (d > 0.01) walk(c, a, -dx, -dz, a.speed); else walk(c, a, Math.sin(a.yaw), Math.cos(a.yaw), a.speed);
}

/** Bites when the cooldown allows, the hunter is within `range` and at about the same height. */
function strike(c: StepContext, a: IslesFaunaAnimalV1, d: number, range: number): boolean {
  if (d > range || Math.abs(c.player.y - a.y) > c.t.reachHeight) return false;
  if (a.attackTimer <= 0) {
    a.attackTimer = c.t.attackSeconds;
    if (c.bx) a.bitAt = c.now;
    const contact = interceptIslesMaterialStrikeV6({ kind: "bite", sourceId: a.id, from: a, target: c.player, range,
      surface: c.player.groundBiomaskV6?.(), clear: (from, to) => islesShotLineClearV3(c.map, from, to) });
    if (contact) c.events.push({ type: "ground-hit", animalId: a.id, hit: { amount: a.damage, kind: "bite", sourceId: a.id, contact } });
    else c.events.push({type: "attack", animalId: a.id, damage: a.damage,...(c.targetId?{targetId:c.targetId}:{})});
  }
  return true;
}

/** Runs at the hunter and bites at contact. */
function chase(c: StepContext, a: IslesFaunaAnimalV1, dx: number, dz: number, d: number, mood: IslesFaunaMoodV1): void {
  a.state = mood;
  if (strike(c, a, d, c.t.contactMeters)) { a.yaw = Math.atan2(dx, dz); return; }
  if (d > c.t.contactMeters * 0.8) walk(c, a, dx, dz, a.speed); else a.yaw = Math.atan2(dx, dz);
}

/** A predator after the hunter (behaviour only): gives up past its territory, threatens first when alone, creeps while seen
 * and far, pounces when close, closes in from the sides with its pack, bites at contact. */
function pursue(c: StepContext, a: IslesFaunaAnimalV1, dx: number, dz: number, d: number, sees: boolean): void {
  const b = c.bx!, t = c.t;
  if (!a.hurt && Math.hypot(a.x - a.homeX, a.z - a.homeZ) > b.leashMeters) {
    a.calm = b.calmSeconds; a.alarm = 0; a.prey = null; a.threat = 0; a.pounce = 0;
    a.state = "wander"; a.goalX = a.homeX; a.goalZ = a.homeZ; a.timer = 20; a.act = "return";
    walk(c, a, a.homeX - a.x, a.homeZ - a.z, a.speed * t.walkFactor * 2);
    return;
  }
  const face = () => { if (d > 0.01) a.yaw = Math.atan2(dx, dz); };
  if (a.temper !== "pack" && !a.hurt && !a.threatened && sees && d > t.contactMeters * 2) { a.threatened = true; a.threat = b.threatSeconds; }
  if ((a.threat ?? 0) > 0) {
    a.threat = Math.max(0, (a.threat ?? 0) - c.dt);
    // Too close for a warning: it attacks at once.
    if (d > t.contactMeters * 2) { a.state = "alert"; a.act = "threat"; face(); return; }
    a.threat = 0;
  }
  a.state = "hunt";
  if ((a.pounce ?? 0) > 0) {
    a.pounce = Math.max(0, (a.pounce ?? 0) - c.dt); a.act = "pounce";
    if (strike(c, a, d, t.contactMeters)) { face(); a.pounce = 0; return; }
    walk(c, a, dx, dz, a.speed * b.pounceFactor);
    return;
  }
  if (d <= b.pounceMeters && d > t.contactMeters && (a.pounceReady ?? 0) <= 0 && Math.abs(c.player.y - a.y) <= t.reachHeight) {
    a.pounce = b.pounceSeconds; a.pounceReady = b.pounceCooldown; a.act = "pounce";
    walk(c, a, dx, dz, a.speed * b.pounceFactor);
    return;
  }
  const aim = a.temper === "pack" ? islesFlankPointV1(a, c.player, islesMemberRankV1(a.id), b.flankMeters) : c.player;
  if (sees && d > b.stalkMeters && !a.hurt) { a.act = "stalk"; walk(c, a, aim.x - a.x, aim.z - a.z, a.speed * b.stalkFactor); return; }
  if (strike(c, a, d, t.contactMeters)) { face(); return; }
  if (d > t.contactMeters * 0.8) walk(c, a, aim.x - a.x, aim.z - a.z, a.speed); else face();
}

/** Senses of the second pass (islesActorSensesV2): the steps and the smell of the hunter alarm the animal, which first stops
 * to sniff the air toward him; a fresh trail is followed by a predator and frightens a prey. True when the step is taken. */
function sense(c: StepContext, a: IslesFaunaAnimalV1, d: number, sees: boolean, resting: boolean, safe: number): boolean {
  const sv = c.sv!, {t, player} = c, sr = sv.scentReaction;
  if (a.scentCalm !== undefined) { a.scentCalm = Math.max(0, a.scentCalm - c.dt); if (a.scentCalm <= 0) delete a.scentCalm; }
  // A smell still in its memory: it already knows it, the smell alone neither stops it nor alarms it again.
  const remembers = !!sr && (a.scentCalm ?? 0) > 0;
  if (!sees && !a.hurt) {
    const steps = islesFaunaStepsReachV2(sv, player, c.weather.noiseCover), smell = islesFaunaSmellReachV2(sv, player, a, c.weather.wind);
    const heard = steps > 0 && d <= steps, smelled = smell > 0 && d <= smell && !remembers;
    if (heard || smelled) {
      // A prey that smells the hunter from beyond the distance it runs from only stays on its guard while it sniffs: no alarm
      // that would send it running when its grazing brings it a few steps closer.
      const then = sr && !heard ? islesScentOutcomeV2(sr, a.species, a.temper) : null, watch = then === "flee" && d >= safe;
      if (a.alarm <= 0) {
        a.sniff = sv.sniffSeconds;
        delete a.scentAt; delete a.scentYaw;
        if (!heard) {
          c.events.push({type: "scented", animalId: a.id, species: a.species, drift: islesScentDriftV2(sv, player, a, c.weather.wind).drift,
            ...(then ? {outcome: watch ? "watch" as const : then} : {})});
          // The readable reaction: it stops dead, then sniffs facing where the smell comes from.
          if (sr) { a.sniff = sr.sniffSeconds; a.scentAt = c.now; a.scentYaw = islesScentHeadingV2(sv, player, a, c.weather.wind); a.approach = 0; a.stand = 0; }
        }
      }
      a.alarm = Math.max(a.alarm, watch ? Math.max(a.sniff ?? 0, c.dt) : t.alarmSeconds);
    }
  }
  if ((a.sniff ?? 0) > 0) {
    a.sniff = Math.max(0, (a.sniff ?? 0) - c.dt);
    if (!sees && !a.hurt) {
      if (a.sniff > 0 || !sr || a.scentYaw === undefined) {
        a.state = "alert"; a.act = "sniff"; a.yaw = a.scentYaw ?? Math.atan2(player.x - a.x, player.z - a.z); return true;
      }
      // Done sniffing: the outcome of its species or temper (a flight is the existing one of its temper, below).
      const then = islesScentOutcomeV2(sr, a.species, a.temper);
      delete a.act; remember(c, a);
      if (then === "approach") a.approach = sr.approachSeconds; else if (then === "stand") a.stand = sr.standSeconds;
    } else a.sniff = 0;
  }
  // A reaction that ran its course leaves no act behind (the rules without behaviourV1 do not clear it each step).
  if ((a.act === "approach" && !((a.approach ?? 0) > 0)) || (a.act === "stand" && !((a.stand ?? 0) > 0))) delete a.act;
  if (sr && ((a.approach ?? 0) > 0 || (a.stand ?? 0) > 0)) {
    if (sees || a.hurt || a.scentYaw === undefined) { a.approach = 0; a.stand = 0; delete a.act; }
    else if ((a.approach ?? 0) > 0) {
      // Works up the wind, slow and nose up, toward where the smell comes from (not straight at the hunter).
      a.approach = Math.max(0, (a.approach ?? 0) - c.dt); a.state = "wander"; a.act = "approach";
      if (a.approach <= 0) remember(c, a);
      if (!walk(c, a, Math.sin(a.scentYaw), Math.cos(a.scentYaw), a.speed * sr.approachFactor)) a.yaw = a.scentYaw;
      return true;
    } else {
      // Stands its ground facing the smell; then it goes back to its grazing, the alarm fading on its own.
      a.stand = Math.max(0, (a.stand ?? 0) - c.dt); a.state = "alert"; a.act = "stand"; a.yaw = a.scentYaw;
      if (a.stand <= 0) remember(c, a);
      return true;
    }
  }
  if (sees || a.alarm > 0 || resting || a.hurt) { a.track = 0; return false; }
  const predator = a.temper === "hunter" || a.temper === "pack" || a.temper === "tracker";
  const under = islesTrailUnderV2(c.trail, a, sv);
  if (under && under.found.at > (a.trackedAt ?? -Infinity)) {
    a.trackedAt = under.head.at;
    if (predator) { a.track = sv.trackFollowSeconds; a.trackX = under.head.x; a.trackZ = under.head.z; }
    else { a.alarm = t.alarmSeconds; a.sniff = sv.sniffSeconds; delete a.scentAt; delete a.scentYaw; a.act = "sniff"; a.state = "alert"; return true; }
  }
  if (predator && (a.track ?? 0) > 0 && a.trackX !== undefined && a.trackZ !== undefined) {
    a.track = Math.max(0, (a.track ?? 0) - c.dt);
    const gx = a.trackX - a.x, gz = a.trackZ - a.z;
    if (Math.hypot(gx, gz) > 1) { a.state = "wander"; a.act = "track"; walk(c, a, gx, gz, a.speed * t.walkFactor * 1.5); return true; }
    a.track = 0;
  }
  return false;
}

/** One animal, one step: perception, then the behaviour of its temper. */
function think(c: StepContext, a: IslesFaunaAnimalV1): void {
  const {t, player} = c, dx = player.x - a.x, dz = player.z - a.z, d = Math.hypot(dx, dz);
  a.attackTimer = Math.max(0, a.attackTimer - c.dt);
  a.alarm = Math.max(0, a.alarm - c.dt);
  const bx = c.bx, struck = a.struck;
  if (bx) { delete a.act; a.calm = Math.max(0, (a.calm ?? 0) - c.dt); a.pounceReady = Math.max(0, (a.pounceReady ?? 0) - c.dt); }
  if (a.struck) { a.struck = false; a.alarm = t.alarmSeconds; if (bx) { a.flinch = bx.flinchSeconds; a.calm = 0; } }
  if (a.airborne) { fly(c, a, dx, dz, d); return; }
  // Behaviour: reeling from a blow, it does nothing else for an instant.
  if (bx && !struck && (a.flinch ?? 0) > 0) {
    a.flinch = Math.max(0, (a.flinch ?? 0) - c.dt);
    if (a.flinch > 0) { a.act = "flinch"; return; }
  }
  const heard = (player.noise ?? 0) * (1 - Math.min(1, Math.max(0, c.weather.noiseCover)));
  if (heard > 0 && d <= heard) a.alarm = t.alarmSeconds;
  const resting = !islesFaunaActiveV1(a.active, c.clock.hour) && a.alarm <= 0;
  const sight = islesFaunaSightV1(a, c.clock, c.weather, player, resting, t), sees = d <= sight;
  if (sees) a.alarm = Math.max(a.alarm, t.forgetSeconds);
  // Far enough is safe (a prey): an alarm heard from there does not start a flight.
  const safe = Math.max(t.fleeMeters, sight * 1.5);
  if (c.sv && sense(c, a, d, sees, resting, safe)) return;
  const lure=player.decoys?.find(d=>Math.hypot(d.x-a.x,d.z-a.z)<d.range);
  if(lure&&!sees&&!a.hurt){a.state="alert";walk(c,a,lure.x-a.x,lure.z-a.z,a.speed*.5);return;}
  const aware = sees || (a.alarm > 0 && d <= t.chaseMeters);
  const pack = a.temper === "pack" && (c.alive.get(a.group) ?? 0) >= t.packMin;
  const temper = a.temper === "pack" ? (pack ? "hunter" : "flee") : a.temper === "tracker" ? "hunter" : a.temper;

  if (temper === "flee" || a.damage <= 0) {
    // A predator on its heels: it runs from the predator first.
    const chaser = hunterOf(c, a);
    if (chaser && !(aware && d < safe)) {
      const hx = chaser.x - a.x, hz = chaser.z - a.z;
      flee(c, a, hx, hz, Math.hypot(hx, hz), true, (c.predation?.fleeMeters ?? 30) * 2);
      return;
    }
    if ((aware && d < safe) || a.state === "flee") flee(c, a, dx, dz, d, sees, safe); else graze(c, a, resting);
  } else if (temper === "hunter") {
    // Behaviour: back from a chase given up, it ignores the hunter for a while and walks home.
    const calmed = !!bx && (a.calm ?? 0) > 0 && !a.hurt;
    if ((!aware || calmed) && !resting && predate(c, a)) return;
    if (aware && !calmed) {
      a.prey = null; a.stalking = false;
      if (sees && a.state !== "hunt" && a.temper === "pack") warnGroup(c, a);
      if (bx) pursue(c, a, dx, dz, d, sees); else chase(c, a, dx, dz, d, "hunt");
    } else {
      if (bx && !calmed) a.threatened = false;
      if (calmed && Math.hypot(a.homeX - a.x, a.homeZ - a.z) > 2) { a.state = "wander"; a.act = "return"; walk(c, a, a.homeX - a.x, a.homeZ - a.z, a.speed * t.walkFactor * 2); }
      else graze(c, a, resting);
    }
  } else if (temper === "charge-when-hurt") {
    if (a.hurt && aware) chase(c, a, dx, dz, d, "charge");
    else if (sees) { a.state = "alert"; a.yaw = Math.atan2(dx, dz); if (bx) a.act = "threat"; }
    else graze(c, a, resting);
  } else if (temper === "ambush") {
    // Never moves: it waits for the hunter to come within reach.
    a.state = resting ? "rest" : aware ? "alert" : "idle";
    if (aware) { a.yaw = Math.atan2(dx, dz); strike(c, a, d, t.ambushMeters); }
  } else graze(c, a, resting);
}

/** Loads the groups of the cells within reach (the nearest first, a few per call), drops what is far, and lets the nearest
 * missing animals appear. Returns true while cells are still waiting to be computed. */
function populate(state: IslesFaunaStateV1, rules: IslesFaunaRulesV1, world: IslesFaunaWorldV1, player: IslesFaunaPlayerV1, clock: IslesFaunaClockV1, t: IslesFaunaTuningV1): boolean {
  const size = t.cellMeters, reach = Math.ceil(t.spawnRadius / size), pcx = Math.floor(player.x / size), pcz = Math.floor(player.z / size);
  const cells: Record<string, IslesFaunaGroupV1[]> = {}, missing: {key: string; cx: number; cz: number; gap: number}[] = [];
  for (let cz = pcz - reach; cz <= pcz + reach; cz++) for (let cx = pcx - reach; cx <= pcx + reach; cx++) {
    const gapX = Math.max(cx * size - player.x, 0, player.x - (cx + 1) * size), gapZ = Math.max(cz * size - player.z, 0, player.z - (cz + 1) * size);
    const gap = Math.hypot(gapX, gapZ), key = cx + ":" + cz;
    if (gap > t.spawnRadius) continue;
    if (state.cells[key]) cells[key] = state.cells[key]; else missing.push({key, cx, cz, gap});
  }
  missing.sort((a, b) => a.gap - b.gap || (a.key < b.key ? -1 : 1));
  for (const {key, cx, cz} of missing.slice(0, Math.max(1, t.cellsPerScan))) {
    const groups = islesFaunaCellV1(rules, world, cx, cz, state.seed, clock);
    cells[key] = rules.presentV1 ? groups.filter(rules.presentV1) : groups;
  }
  state.cells = cells;
  const expired = (id: string) => state.minutes - (state.killed[id] ?? -Infinity) >= t.respawnMinutes;
  state.animals = state.animals.filter(a => Math.hypot(a.x - player.x, a.z - player.z) <= t.despawnRadius && !(a.dead && expired(a.id)));
  const present = new Set(state.animals.map(a => a.id)), held = new Set<string>();
  const wanted: {id: string; d: number; group: IslesFaunaGroupV1; index: number}[] = [];
  for (const groups of Object.values(cells)) for (const group of groups) group.members.forEach((member, index) => {
    const id = group.key + ":" + index, d = Math.hypot(member.x - player.x, member.z - player.z);
    if (present.has(id) || d > t.spawnRadius) return;
    // A killed animal returns after its twenty minutes, and never under the eyes of the hunter.
    if (id in state.killed && (!expired(id) || d < t.respawnClearMeters)) { held.add(id); return; }
    wanted.push({id, d, group, index});
  });
  wanted.sort((a, b) => a.d - b.d || (a.id < b.id ? -1 : 1));
  for (const {id, group, index} of wanted) {
    if (state.animals.length >= t.maxActive) break;
    const species = rules.species[group.species], profile = islesFaunaProfileV1(group.species, species), at = group.members[index];
    state.animals.push({id, group: group.key, species: group.species, label: species.label, honor: species.honor, damage: species.damage, speed: species.speed,
      temper: species.temper, active: species.active, swims: profile.swims, waterOnly: profile.waterOnly, flies: profile.flies,
      x: at.x, y: at.y, z: at.z, yaw: hashInt(group.cellX, group.cellZ, group.index, index) / 4294967296 * Math.PI * 2,
      homeX: at.x, homeZ: at.z, goalX: at.x, goalZ: at.z, health: species.health, maxHealth: species.health,
      state: "idle", airborne: false, altitude: 0, hurt: false, struck: false, dead: false, timer: 0, alarm: 0, attackTimer: 0, turn: index % 2 ? 1 : -1,
      prey: null, migrate: rules.migration?.meters[group.species] ?? 0, bornHours: hoursOf(clock)});
  }
  const killed: Record<string, number> = {};
  for (const [id, at] of Object.entries(state.killed)) if (!expired(id) || held.has(id) || present.has(id)) killed[id] = at;
  state.killed = killed;
  return missing.length > Math.max(1, t.cellsPerScan);
}

/** One step of the fauna around the hunter. Groups of the cells within 260 m appear (the nearest first, 40 animals at most),
 * those beyond 380 m are forgotten, and every animal within 180 m follows its temper: flee, charge when hurt, hunt,
 * hunt as a pack, ambush or track. The given state is left untouched. */
export function stepIslesFaunaV1(state: IslesFaunaStateV1, rules: IslesFaunaRulesV1, world: IslesFaunaWorldV1, player: IslesFaunaPlayerV1,
  clock: IslesFaunaClockV1, weather: IslesFaunaWeatherV1, dt: number): {state: IslesFaunaStateV1; events: IslesFaunaEventV1[]} {
  const t = tuningOf(rules), seconds = Math.min(0.25, Math.max(0, Number.isFinite(dt) ? dt : 0));
  const next: IslesFaunaStateV1 = {...state, animals: state.animals.map(animal => ({...animal}))};
  // Game time: the clock may come without a day, so a step back is read as midnight passing.
  const now = ((clock.day ?? 0) * 24 + clock.hour) * 60;
  let elapsed = next.lastClock === null ? 0 : now - next.lastClock;
  if (elapsed < 0) elapsed += 1440 * Math.ceil(-elapsed / 1440);
  next.minutes += elapsed; next.lastClock = now;

  const cell = Math.floor(player.x / t.cellMeters) + ":" + Math.floor(player.z / t.cellMeters);
  next.scanTimer -= seconds;
  if (next.scanTimer <= 0 || cell !== next.scanCell) { next.scanCell = cell; next.scanTimer = populate(next, rules, world, player, clock, t) ? 0 : t.scanSeconds; }

  const holder = {rng: next.rng}, events: IslesFaunaEventV1[] = [], alive = new Map<string, number>();
  for (const animal of next.animals) if (!animal.dead) alive.set(animal.group, (alive.get(animal.group) ?? 0) + 1);
  const bx = rules.behaviourV1 ?? null, stepNow = (state.seconds ?? 0) + seconds, centres = new Map<string, {x: number; z: number}>();
  next.seconds = stepNow;
  if (bx) {
    const sums = new Map<string, {x: number; z: number; n: number}>();
    for (const animal of next.animals) {
      if (animal.dead || animal.airborne) continue;
      const sum = sums.get(animal.group) ?? {x: 0, z: 0, n: 0};
      sum.x += animal.x; sum.z += animal.z; sum.n++; sums.set(animal.group, sum);
    }
    for (const [group, sum] of sums) if (sum.n > 1) centres.set(group, {x: sum.x / sum.n, z: sum.z / sum.n});
  }
  const sv = rules.sensesV2 ?? null;
  if (sv) next.trailV2 = player.moving ? islesTrailStepV2(state.trailV2, player, stepNow, sv) : (state.trailV2 ?? []).filter(point => stepNow - point.at <= sv.trailSeconds);
  const context: StepContext = {t, map: world.map, player, clock, weather, dt: seconds, random: () => draw(holder), events, animals: next.animals, alive, told: new Set(),
    predation: rules.predation ?? null, migration: rules.migration ?? null, bx, now: stepNow, centres, sv, trail: next.trailV2 ?? []};
  const deadBefore = new Set(next.animals.filter(animal => animal.dead).map(animal => animal.id));
  const tile = world.map.tileMeters;
  for (const animal of next.animals) {
    if (!animal.dead) {
      if((animal.restrainedForV268??0)>0){animal.restrainedForV268=Math.max(0,animal.restrainedForV268!-seconds);continue;}
      if (animal.airborne || Math.hypot(animal.x - player.x, animal.z - player.z) <= t.liveRadius){
        const ally=visibleIslesCompanionTargetV268({...animal,facing:animal.yaw},player,player.supportTargetsV268,(a,b)=>islesCompanionLineOfSightV268(world.map,a,b));
        const activeContext=ally?{...context,targetId:ally.id,player:{...player,...ally,cloaked:!!ally.cloaked}}:context;
        think(activeContext,animal);
      }
      continue;
    }
    // A bird killed in flight comes down.
    if (animal.altitude > 0) { animal.altitude = 0; animal.y = surface(world.map, Math.floor(animal.x / tile), Math.floor(animal.z / tile), t.swimY); }
  }
  next.rng = holder.rng;
  // Animals killed by predators are remembered like the hunter's kills: they come back after their twenty minutes.
  const preyed = next.animals.filter(animal => animal.dead && !deadBefore.has(animal.id) && !(animal.id in next.killed));
  if (preyed.length) next.killed = {...next.killed, ...Object.fromEntries(preyed.map(animal => [animal.id, next.minutes]))};
  return {state: next, events};
}

/** An animal killed by another hunter of the room (islesRealtimeV1): dead here too, without honour, and remembered so that
 * it does not come back before its time (also when it is out of reach here). Pure. */
export function islesFaunaRemoteDeathV1(state: IslesFaunaStateV1, animalId: string): IslesFaunaStateV1 {
  const target = state.animals.find(animal => animal.id === animalId);
  if (target?.dead) return state;
  return {...state, killed: {...state.killed, [animalId]: state.minutes},
    animals: state.animals.map(animal => animal === target ? {...animal, health: 0, dead: true, state: "dead", airborne: false, alarm: 0} : animal)};
}

/** Wounds an animal. A kill gives the honour of its species (0 for a protected one) and is remembered for its cell;
 * a wounded animal knows where the blow came from. Unknown or already dead: nothing changes and `killed` is false. */
export function damageIslesFaunaV1(state: IslesFaunaStateV1, animalId: string, amount: number): {state: IslesFaunaStateV1; killed: boolean; honor: number; species: string | null} {
  const target = state.animals.find(animal => animal.id === animalId);
  if (!target || target.dead) return {state, killed: false, honor: 0, species: target?.species ?? null};
  const health = Math.max(0, target.health - Math.max(0, amount)), killed = health <= 0;
  const hit: IslesFaunaAnimalV1 = killed
    ? {...target, health, hurt: true, dead: true, state: "dead", airborne: false, alarm: 0, diedAt: state.seconds ?? 0}
    : {...target, health, hurt: true, struck: true};
  return {
    state: {...state, animals: state.animals.map(animal => animal === target ? hit : animal), killed: killed ? {...state.killed, [animalId]: state.minutes} : state.killed},
    killed, honor: killed ? target.honor : 0, species: target.species,
  };
}

/** Whether the legendary of an island is met on a game day (drawn from the seed). */
export function islesFaunaLegendaryDayV1(legend: IslesFaunaLegendaryV1, index: number, day: number, seed: number): boolean {
  return hashInt(seed, day, index * 977 + 31, 4099) / 4294967296 < legend.chance;
}

/** Puts a legendary on the nearest ground of its species around a point, once (id `leg:<id>`): a stronger animal of the
 * species, with its name, its health, damage and honour multiplied. Nothing changes when it is already there. Pure. */
export function islesFaunaSpawnLegendaryV1(state: IslesFaunaStateV1, rules: IslesFaunaRulesV1, world: IslesFaunaWorldV1,
  legend: IslesFaunaLegendaryV1, at: {x: number; z: number}): IslesFaunaStateV1 {
  const id = "leg:" + legend.id, species = rules.species[legend.species];
  if (!species || state.animals.some(animal => animal.id === id)) return state;
  const profile = islesFaunaProfileV1(legend.species, species), map = world.map, tile = map.tileMeters, cx = Math.floor(at.x / tile), cz = Math.floor(at.z / tile);
  for (let ring = 0; ring <= 60; ring++) for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
    const kind: string = kindAtV1(map, cx + dx, cz + dz);
    if (!stands(profile, kind)) continue;
    const x = (cx + dx + 0.5) * tile, z = (cz + dz + 0.5) * tile, health = Math.round(species.health * legend.health);
    const animal: IslesFaunaAnimalV1 = {id, group: id, species: legend.species, label: legend.name, honor: Math.round((species.honor || legend.honorBase || 0) * legend.honor),
      damage: Math.round(species.damage * legend.damage), speed: species.speed, temper: species.temper === "pack" ? "hunter" : species.temper, active: species.active,
      swims: profile.swims, waterOnly: profile.waterOnly, flies: profile.flies, x, y: heightAtV1(map, cx + dx, cz + dz), z, yaw: 0,
      homeX: x, homeZ: z, goalX: x, goalZ: z, health, maxHealth: health, state: "idle", airborne: false, altitude: 0, hurt: false, struck: false, dead: false,
      timer: 0, alarm: 0, attackTimer: 0, turn: 1, prey: null, migrate: 0, legendary: legend.id};
    return {...state, animals: [...state.animals, animal]};
  }
  return state;
}

/** ISLES-LOT-X: puts one adult of `species` (an ordinary animal of the species, id `id`, its own group) on the nearest ground
 * it stands on around a point, for the `prey` step of a mission whose species the populations did not bring near its zone.
 * Nothing changes when the id is already there or the species is unknown. Pure. */
export function islesFaunaSpawnMissionPreyV1(state: IslesFaunaStateV1, rules: IslesFaunaRulesV1, world: IslesFaunaWorldV1,
  species: string, at: {x: number; z: number}, id: string): IslesFaunaStateV1 {
  const spec = rules.species[species];
  if (!spec || state.animals.some(animal => animal.id === id)) return state;
  const profile = islesFaunaProfileV1(species, spec), map = world.map, tile = map.tileMeters, cx = Math.floor(at.x / tile), cz = Math.floor(at.z / tile);
  for (let ring = 0; ring <= 60; ring++) for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
    if (!stands(profile, kindAtV1(map, cx + dx, cz + dz))) continue;
    const x = (cx + dx + 0.5) * tile, z = (cz + dz + 0.5) * tile;
    const animal: IslesFaunaAnimalV1 = {id, group: id, species, label: spec.label, honor: spec.honor, damage: spec.damage, speed: spec.speed, temper: spec.temper,
      active: spec.active, swims: profile.swims, waterOnly: profile.waterOnly, flies: profile.flies, x, y: heightAtV1(map, cx + dx, cz + dz), z, yaw: 0,
      homeX: x, homeZ: z, goalX: x, goalZ: z, health: spec.health, maxHealth: spec.health, state: "idle", airborne: false, altitude: 0, hurt: false, struck: false,
      dead: false, timer: 0, alarm: 0, attackTimer: 0, turn: 1, prey: null, migrate: 0};
    return {...state, animals: [...state.animals, animal]};
  }
  return state;
}

/** Animals for the renderer, the map and the thermal view. */
/** `options.poses` adds the act and the body pose of each animal (islesActorPoseV1). */
export function islesFaunaViewV1(state: IslesFaunaStateV1, options: {poses?: boolean} = {}): IslesFaunaViewV1[] {
  const now = state.seconds ?? 0;
  return state.animals.map(a => ({id: a.id, species: a.species, label: a.label, model: a.species, x: a.x, y: a.y, z: a.z, yaw: a.yaw,
    state: a.state, airborne: a.airborne, dead: a.dead, health01: a.maxHealth > 0 ? Math.max(0, Math.min(1, a.health / a.maxHealth)) : 0,
    ...(options.poses ? {...(a.act ? {act: a.act} : {}), pose: islesScentPoseV2(islesAnimalPoseV1({state: a.state, dead: a.dead, airborne: a.airborne, act: a.act,
      biteAgo: a.bitAt === undefined ? undefined : now - a.bitAt, diedAgo: a.diedAt === undefined ? undefined : now - a.diedAt}),
      a.dead || a.airborne ? undefined : a.act, a.scentAt === undefined ? undefined : now - a.scentAt)} : {})}));
}
