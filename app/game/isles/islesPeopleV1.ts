/** The Isles V1 · humans of the whole archipelago (`people` section of app/game/data/islesLivingWorldV1.json).
 * Civilians the code forbids to hunt, armed factions, police and reinforcements, and the alert they raise.
 * Like the fauna, the 48 × 49 km world keeps no list of its people: it is cut into cells of 64 m, and the people
 * of a cell are a pure function of the cell, the seed, the world and the half of the day. Only the cells around
 * the hunter come alive; who was killed is remembered for twenty game minutes, everything else is forgotten.
 * Pure and deterministic: no engine, no clock of the machine, no Math.random. Same state, same input, same result. */
import {visibleIslesCompanionTargetV268,type IslesCompanionTargetV268} from "./islesCompanionTargetV268";
import {islesVerticaliteRegardFactorV1, type IslesVerticaliteRegardV1} from "./islesVerticaliteV1";
import {heightAtV1, isShrubKindV1, isWalkableV1, kindAtV1, type IslesMapV1} from "./islesMapV1";
import { fireIslesEnemyShotV3, islesShotLineClearV3, islesShotTargetAtV3, ISLES_HUMAN_MUZZLE_HEIGHT_V3,
  type IslesShotContactV3, type IslesShotTargetV3 } from "./islesShotContactV3";
import {islesPersonPoseV1, type IslesBodyPoseV1} from "./islesActorPoseV1";
import {islesCoverDamageFactorV2, islesPeopleScentPoseV2, islesPeopleScentRoleV2, islesPeopleSmellReachV2, islesScentHeadingV2, islesTeamSearchAngleV2,
  islesTeamSearchSlotV2, ISLES_FAUNA_SENSES_V2, type IslesPeopleReactionsV2, type IslesPeopleScentV2, type IslesScentAirV2} from "./islesActorSensesV2";
import {islesFindCoverV1, islesSearchLeadV1, islesShoutHeardV1, type IslesPeopleReactionsV1, type IslesPeopleShoutV1} from "./islesPeopleTacticsV1";
import {islesCivilModeV1, islesCivilStimulusV1, type IslesCivilModeV1, type IslesCivilsRuntimeV1} from "./islesCivilsMemoireV1";
import type { IslesGroundMaskSurfaceV5 } from "./islesGroundMaskGeometryV5";
import type { IslesGroundMaskShotContactV5 } from "./islesShotContactV3";
import { interceptIslesMaterialStrikeV6, type IslesGroundMaterialHitV6 } from "./islesMaterialStrikeV6";

/** One type of person, as written in the data. `armed` decides the role: an unarmed person is a civilian the code protects. */
export interface IslesPeopleTypeV1 {
  label: string; armed: boolean; health: number;
  /** Metres per second at a walk of full stride; running multiplies it. */
  speed: number;
  damage?: number;
  /** Metres within which the weapon is fired. */
  range?: number;
  fireSeconds?: number;
  /** Aim accuracy before range/cloak modifiers. Ranged shots use spatial
   * dispersion in V3; melee and support-target combat keep the scalar chance. */
  accuracy?: number;
  /** Honour of a kill (armed types only). */
  honor?: number;
  specialist?: boolean;
  /** Sees a cloaked hunter by its heat. */
  thermal?: boolean;
  /** Service the type belongs to ("police" | "armee"); only read when `tuning.reportNeedsCalls` is set. */
  calls?: string;
  /** Model drawn for the type; its id when absent. */
  model?: string;
  /** Keeps a weapon without using it (farmer, shepherd, lumberjack): a civilian the code protects until it threatens the hunter,
   * then an armed adversary with the weapon values of its type (section 2 of ISLES_HUMAINS_20261128.md). */
  provoked?: boolean;
  /** Its weapon is a blade or an axe: `range` is the reach of the blow. */
  melee?: boolean;
  /** A dog: neither worthy prey nor forbidden (`code.dogHonor`), it chases and bites with the values of its type and barks the alarm. */
  dog?: boolean;
  /** Metres within which it scents the hunter, cloaked or not, through cover; rain and wind (`noiseCover`) take up to half of it. */
  scent?: number;
  /** A dog's masters: the nearest living person of these types within `followRadius` metres. Calm, the dog keeps within
   * `followMeters` of the master and runs after one who walks away; when the master fights or searches, it runs to where
   * the master last saw the hunter. Without a master, it keeps to its own place. */
  follows?: string[]; followRadius?: number; followMeters?: number;
  /** A minor (a pupil, a child): never wounded, never a target, never armed; it runs from danger or hides. */
  minor?: boolean;
  /** A child or a pupil (`lyceen`, `enfant`): never a target, never wounded, never a host (owner's limit, answer 12). */
  child?: boolean;
}

/** Whether a person of this type is a child the code protects: no damage, no aim, no honour, no fault to collect. */
export function islesPeopleChildV1(rules: {types: Record<string, IslesPeopleTypeV1 | undefined>}, type: string): boolean {
  return !!rules.types[type]?.child;
}

/** Who rides one kind of transport (or one line): the driver, and the most passengers of each type by half of the day. */
export interface IslesPeopleCrewV1 { driver?: string | null; open?: boolean; day?: IslesPeopleCountsV1; night?: IslesPeopleCountsV1 }

/** The `crews` section of the people: kinds of transport, and the lines that differ. */
export interface IslesPeopleCrewsV1 { radiusMeters: number; maxAboard: number; kinds: Record<string, IslesPeopleCrewV1>; lines?: Record<string, IslesPeopleCrewV1>;
  /** How a vehicle answers its driver: read by islesVehicleDelaysStepV1 (islesTransportV1.ts). */
  reactions?: {fleeFactor: number; recoverFactor: number; maxSeconds: number} }

/** What the driver of a vehicle makes it do: speed away in fear, or stop (fighting, or killed at the wheel). */
export type IslesDriverReactionV1 = "flee" | "stop";

/** A vehicle as the people need it; IslesVehicleV1 fits as it is. `(x, y, z)` is the centre of its floor. */
export interface IslesPeopleVehicleV1 { id: string; lineId: string; kind: string; x: number; y: number; z: number; yaw: number; length: number; width: number; height: number }

/** One seat of a vehicle: the type of who sits there and its place in the frame of the vehicle (`along` forwards, `across` to the right). */
export interface IslesCrewSeatV1 { index: number; type: string; driver: boolean; along: number; across: number }

/** Head counts by type for one half of the day. */
export type IslesPeopleCountsV1 = Record<string, number>;

/** Every number of the module that the data does not already carry. The defaults are ISLES_PEOPLE_TUNING_V1; data may override any of them (`rules.tuning`). */
export interface IslesPeopleTuningV1 {
  /** Day is `dayFrom` ≤ hour < `dayTo`; the rest is night. */
  dayFrom: number; dayTo: number;
  /** A cell belongs to the nearest zone when its centre is within this distance of the anchor; `smallStamps` reach less far. */
  zoneMeters: number; smallZoneMeters: number; smallStamps: string[];
  /** Mean number of people in a peopled cell per head of the zone table, and the most a cell holds. Under one person of mean, fewer cells are peopled. */
  cellShare: number; cellMost: number;
  /** `perCell` of a zone whose stamp has no table of its own. */
  defaultPerCell: number;
  /** Outside the zones: this type passes by day, in this share of the cells, on the islands that list it in one of their zones. */
  wildType: string; wildShare: number;
  /** Tiles tried in a cell before a type gives up its place, and how many tiles the people of one group stand apart. */
  spawnTries: number; groupSpread: number;
  /** Seconds between two looks at the cells around the hunter, and how many new cells one look may compute. */
  scanSeconds: number; cellsPerScan: number;
  /** Once the surroundings are loaded, nobody appears nearer than `spawnClearMeters`; a killed person returns no nearer than `respawnClearMeters`. */
  spawnClearMeters: number; respawnClearMeters: number;
  /** Beyond this distance a person is not animated. */
  liveRadius: number;
  /** Eyes above the feet, the point of the hunter that is looked at, and what a bush, reeds or crops hide above their ground. */
  eyeHeight: number; targetHeight: number; shrubCover: number;
  /** Within `nearMeters` the vision cone does not matter. */
  nearMeters: number;
  /** A body is noticed within this distance, looked for every `lookSeconds`. */
  corpseMeters: number; lookSeconds: number;
  /** Share of a second of attention lost per second without seeing the hunter. */
  forgetFactor: number;
  /** Speed factors: quiet walk, civilian in flight, armed pursuit, search. */
  walkFactor: number; runFactor: number; chaseFactor: number; searchFactor: number;
  /** Highest step between two neighbouring tiles. */
  stepMeters: number;
  /** How far a civilian strolls and an armed person patrols from their place. */
  wanderMeters: number; patrolMeters: number;
  /** A fleeing civilian calms down this far from what frightened them, or after `fleeSeconds` out of sight. */
  fleeMeters: number; fleeSeconds: number;
  /** Seconds a person turns toward a noise. */
  heedSeconds: number;
  /** Seconds before the same person reports again, and before a new report may raise the alert one more level. */
  reportAgainSeconds: number; raiseSeconds: number;
  /** When true, only civilians and the armed types with `calls` raise the alert (gangs and poachers fight without calling anyone). */
  reportNeedsCalls: boolean;
  /** Seconds without seeing the hunter after which the trail is lost, then how long, how wide and by which legs the search goes. */
  loseSeconds: number; searchSeconds: number; searchMeters: number; searchLegSeconds: number; approachSeconds: number;
  /** Share of the search radius of the alert the reinforcements comb. */
  responderSearchShare: number;
  /** Weapon defaults for a type that lacks them, and the share of `fireSeconds` waited before the first shot. */
  defaultRange: number; defaultFireSeconds: number; defaultAccuracy: number; drawFactor: number;
  /** Aim: factor on a cloaked hunter, share of the accuracy lost at full range, and the share of the range beyond which the shooter closes in. */
  cloakedAimFactor: number; farAimFactor: number; keepFactor: number;
  /** Highest the hunter may stand above or below a blade, an axe or a dog's jaws and still be struck (m). */
  meleeReachUp: number;
  /** Radians per second a person turns when looking around. */
  scanTurn: number;
  /** Honour factors of a kill with the blade and of a kill nobody saw. */
  bladeFactor: number; unseenFactor: number;
  /** Reinforcements appear between these distances of the last known point, on a tile the hunter cannot see when one is found in `responderTries` draws. */
  responderMin: number; responderMax: number; responderTries: number;
  /** Once the alert is over, reinforcements further than this are gone. */
  standDownMeters: number;
}

/** Default numbers (design request of 28 November 2026). */
export const ISLES_PEOPLE_TUNING_V1: IslesPeopleTuningV1 = {
  dayFrom: 6, dayTo: 20, zoneMeters: 420, smallZoneMeters: 240, smallStamps: ["none", "camp", "ruins", "lighthouse"],
  cellShare: 0.25, cellMost: 3, defaultPerCell: 0.5, wildType: "randonneur", wildShare: 0.02, spawnTries: 12, groupSpread: 2,
  scanSeconds: 1, cellsPerScan: 6, spawnClearMeters: 40, respawnClearMeters: 60, liveRadius: 180,
  eyeHeight: 1.6, targetHeight: 1.2, shrubCover: 1.1, nearMeters: 3, corpseMeters: 22, lookSeconds: 0.4, forgetFactor: 0.5,
  walkFactor: 0.4, runFactor: 1.3, chaseFactor: 1.2, searchFactor: 1, stepMeters: 1, wanderMeters: 8, patrolMeters: 22,
  fleeMeters: 60, fleeSeconds: 20, heedSeconds: 2, reportAgainSeconds: 20, raiseSeconds: 8, reportNeedsCalls: false,
  loseSeconds: 8, searchSeconds: 20, searchMeters: 18, searchLegSeconds: 8, approachSeconds: 40, responderSearchShare: 0.5,
  defaultRange: 20, defaultFireSeconds: 1.2, defaultAccuracy: 0.4, drawFactor: 0.5, cloakedAimFactor: 0.35, farAimFactor: 0.5, keepFactor: 0.8, meleeReachUp: 2.5,
  scanTurn: 1.2, bladeFactor: 1.25, unseenFactor: 1.2, responderMin: 60, responderMax: 90, responderTries: 16, standDownMeters: 60,
};

/** The `people` section of the living-world data (pass `living.people`), plus optional overrides of the tuning. */
export interface IslesPeopleRulesV1 {
  types: Record<string, IslesPeopleTypeV1>;
  /** Killing an unarmed person is a grave fault: this honour, and this many alert levels at once. */
  code: {faultHonor: number; faultAlert: number;
    /** Honour of a `provoked` person who took up the weapon because the hunter struck first. */
    provokedStruckHonor?: number;
    /** Honour of a dog. */
    dogHonor?: number};
  perception: {dayRange: number; nightRange: number; cloakedStill: number; cloakedMoving: number; coneDot: number; reportSeconds: number;
    hearPlasma: number; thermalCloaked: number; civilianPanicRange: number};
  /** `responders[service][level]` = head count by type; `searchRadius[level]` in metres. */
  alert: {max: number; decaySeconds: number; searchRadius: number[]; responders: Record<string, Record<string, IslesPeopleCountsV1>>;
    /** From this level on, the alert never falls by itself: only a return to a lair clears it. */
    sticky?: number;
    /** A death at `from` or above brings the hunter back at level `to`. */
    respawn?: {from: number; to: number}};
  population: {cellMeters: number; activeRadius: number; despawnRadius: number; maxActive: number; respawnMinutes: number};
  /** Who is in a zone of this stamp by day and by night, and the chance that one of its cells is peopled. */
  stamps: Record<string, {day?: IslesPeopleCountsV1; night?: IslesPeopleCountsV1; perCell: number}>;
  /** Per island or islet: the service that answers an alert, and what is added in a given zone. */
  islands: Record<string, {responder: string; factions?: string[]; zones: Record<string, {day?: IslesPeopleCountsV1; night?: IslesPeopleCountsV1}>}>;
  /** People on board the transports; none when absent. */
  crews?: IslesPeopleCrewsV1;
  tuning?: Partial<IslesPeopleTuningV1>;
  /** Reactions of Story ISLES-IA-ANIM (flinch, cover, cries, cowering, search lead, rival tactics); off when absent
   * (islesPeopleWithReactionsV1 of islesPeopleTacticsV1 switches them on). */
  reactionsV1?: IslesPeopleReactionsV1;
  /** Second pass (Story ISLES-IA-ANIM-2): cover takes part of a ranged blow, armed searchers share the ground by sectors;
   * off when absent (islesPeopleWithReactionsV2 of islesActorSensesV2). */
  reactionsV2?: IslesPeopleReactionsV2;
  /** Smell of the hunter carried by the wind (Story ISLES-FINITIONS-IA-HUD): an armed adult investigates, a civilian worries and
   * walks away, a child never reacts; off when absent (islesPeopleWithScentV2 of islesActorSensesV2). */
  scentV2?: IslesPeopleScentV2;
  /** Lot F (IA2, IA3): the four reactions of the adult civilians and the tension of the zone; off when absent
   * (islesCivilsPeopleRulesV1 of islesCivilsMemoireV1 switches them on). */
  civilsV1?: IslesCivilsRuntimeV1;
}

/** What the module asks of the world; the result of createArchipelagoWorldV1 fits as it is. */
export interface IslesPeopleWorldV1 {
  map: IslesMapV1;
  /** Anchor of every zone, in metres. `island` is the name of the land it stands on, as `placeAt` gives it. */
  sites: {id: string; x: number; z: number; island: string; stamp: string}[];
  /** `zone` is "<id> <name>" of the nearest zone on the same land. */
  placeAt(x: number, z: number): {islandId: string; island: string; zone: string | null; underground?: string} | null;
}

/** Game time: `hour` in 0..24; `day` lets the twenty minutes of a kill span midnight and long skips. */
export interface IslesPeopleClockV1 { hour: number; day?: number }
/** `humanSight` scales how far eyes carry; `noiseCover` (0..1) is the share of a noise the weather drowns. */
/** `cloakSight` multiplies the distance a cloaked hunter is seen from (rain makes the cloak shimmer); `thermalContrast`
 * multiplies the reach of thermal sights (cold sharpens a body, heat or ash blurs it). Both default to 1. */
/** `wind`: the air the smell of the hunter rides (islesActorSensesV2); still air when absent. Only read with `rules.scentV2`. */
/** `scentFactor` multiplies the flair of the dogs (rain washes the trail, smoke masks it; islesSquadsV1, Story ISLES-LOT-E); 1 when absent. */
export interface IslesPeopleWeatherV1 { humanSight: number; noiseCover: number; cloakSight?: number; thermalContrast?: number; scentFactor?: number;
  wind?: IslesScentAirV2 | null }
/** The hunter as people perceive it. `noise` is the reach in metres of a sound made during this step (a plasma shot);
 * `thermalVisible: false` hides the heat of a cloaked hunter from thermal sights (true when absent). */
export interface IslesPeoplePlayerV1 {supportTargetsV268?:readonly IslesCompanionTargetV268[]; x: number; y: number; z: number; cloaked: boolean; moving: boolean; noise?: number; thermalVisible?: boolean;
  /** Alternate airborne targets may provide their centre without moving physical y. */
  aimHeight?: number;
  /** Current physical pose supplied by the actor owner. Missing pose metadata
   * admits a generic health contact, never a guessed head/biomask contact. */
  shotTargetV3?: IslesShotTargetV3;
  groundBiomaskV5?: IslesGroundMaskSurfaceV5 | null;
  /** Re-evaluate the moving local shell at the actual attack, not at frame start. */
  groundBiomaskV6?: () => IslesGroundMaskSurfaceV5 | null;
  /** Id of the vehicle the hunter stands on: from inside a closed vehicle nobody sees its roof. */
  riding?: string | null; decoys?: {x:number;y:number;z:number;range:number}[];
  /** How people look upwards at a perched hunter (islesVerticaliteV1.json `regardHaut`, ISLES-VERTICALITE); absent: as on the ground. */
  regardHaut?: IslesVerticaliteRegardV1 }

export type IslesPeopleRoleV1 = "civil" | "armed";
export type IslesPeoplePeriodV1 = "day" | "night";

/** People of one type in a cell, at their starting places. */
export interface IslesPeopleGroupV1 {
  /** `cellX:cellZ:d|n:index`: the people of the day and of the night are not the same. */
  key: string;
  cellX: number; cellZ: number; index: number;
  type: string; role: IslesPeopleRoleV1; period: IslesPeoplePeriodV1;
  islandId: string;
  /** Id and stamp of the zone the cell belongs to; null for a passer-by outside every zone. */
  zone: string | null; stamp: string | null;
  /** Starting position of each member, in metres (y is the ground). */
  members: {x: number; y: number; z: number}[];
}

/** What a person is doing. `alert`: has noticed something and watches it; `search`: looks for the hunter around a point. */
export type IslesPeopleMoodV1 = "idle" | "walk" | "flee" | "alert" | "combat" | "search" | "dead";

/** Lot AF (Story ISLES-LOT-AF): the conduct of a named armed person, set from outside at every step (islesBoucherV1) and
 * run by the state machine of the armed people. `rest`: nothing of its own. `shadow`: while it knows where the hunter is
 * it keeps between two shares of its own sight range (`keepSight`: night, weather and cloak shorten it) of him, facing him,
 * without striking. `strike`: it engages at once, with `weapon` in place
 * of the weapon of its type. `vanish`: it runs from the hunter and does not fight. `speedFactor`, `damageFactor`: on the
 * numbers of its type. `silent`: it never gives the alarm. */
export interface IslesPersonConductV1 {
  mode: "rest" | "shadow" | "strike" | "vanish";
  keepSight?: [number, number];
  weapon?: Pick<IslesPeopleTypeV1, "melee" | "range" | "fireSeconds" | "accuracy">;
  speedFactor?: number; damageFactor?: number; silent?: boolean;
}

/** A living (or freshly killed) person near the hunter. Position is the feet, in metres; y is up. */
export interface IslesPersonV1 {
  /** Lot AF: the conduct given to a legendary person (islesBoucherV1); absent for everybody else. */
  conduct?: IslesPersonConductV1;
  riteInvestigateV268?:{x:number;z:number;remaining:number};
  restrainedForV268?:number;
  /** `cellX:cellZ:d|n:groupIndex:memberIndex` for the people of a cell, `r<n>` for reinforcements. */
  id: string;
  group: string;
  type: string; label: string; model: string;
  role: IslesPeopleRoleV1; armed: boolean;
  /** Sent by a service during an alert: belongs to no cell and leaves when the alert is over. */
  responder: boolean;
  /** Half of the day the person belongs to; null for reinforcements. */
  period: IslesPeoplePeriodV1 | null;
  x: number; y: number; z: number; yaw: number;
  homeX: number; homeZ: number; goalX: number; goalZ: number;
  /** Last place the person knows the hunter (or what frightened or intrigued them) to be. */
  lastX: number; lastZ: number;
  health: number; maxHealth: number;
  state: IslesPeopleMoodV1;
  dead: boolean;
  /** Lot AD: the body was dissolved (Wolf's liquid, islesWolfToolsV1): nobody notices it and the world no longer shows it. */
  dissolved?: boolean;
  /** Order of the death among the bodies of this state (0 while alive). */
  serial: number;
  /** Highest `serial` of the bodies this person already reacted to. */
  bodySeen: number;
  /** Set by damageIslesPeopleV1, read by the next step. */
  struck: boolean;
  /** Sees the hunter during this step. */
  seeing: boolean;
  /** Seconds of attention given to the hunter (up to `reportSeconds`), and seconds since it was last seen. */
  seen: number; unseen: number;
  /** Seconds left in the current pause or leg, and in the current search. */
  timer: number; mind: number;
  fireTimer: number; reportTimer: number; lookTimer: number;
  /** Side tried first when the way is blocked. */
  turn: number;
  /** Vehicle the person rides, its seat in the frame of the vehicle, and whether its roof or deck can be seen from inside. */
  aboard: string | null; seatAlong: number; seatAcross: number; aboardOpen: boolean;
  /** At the wheel of the vehicle it rides. */
  driver: boolean;
  /** Why a `provoked` person took up the weapon: it saw the hunter or a body ("threat"), or it was struck first ("struck"). */
  provoked: "threat" | "struck" | null;
  /** Reactions (only with `rules.reactionsV1`). `react`: what the body shows during this step (flinch, cower, spooked, cover,
   * hide, peek, scan, dodge, strafe, retreat). All optional: older states stay valid. */
  react?: string;
  /** Seconds left of a flinch, of cowering, of a look around, of a dodge, of a retreat; side of a strafe or a dodge. */
  flinch?: number; cower?: number; scan?: number; dodge?: number; dodgeReady?: number; retreat?: number; retreated?: boolean;
  strafe?: number; strafeSide?: number;
  /** Cover taken: where, seconds left there, and seconds before another one is looked for. */
  coverX?: number; coverZ?: number; coverLeft?: number; coverReady?: number;
  /** Movement of the hunter last seen (metres per second), and the point the search leads to once at the last known point. */
  trailX?: number; trailZ?: number; leadX?: number; leadZ?: number;
  /** Head turn of a person looking around, in radians. */
  look?: number;
  /** Clock of the state (`seconds`) at the last shot fired and at the death. */
  shotAt?: number; diedAt?: number;
  /** Smell of the hunter (only with `rules.scentV2`): the reaction under way (investigate, worry, away), its seconds left, the
   * heading the smell came from, and the seconds left of the memory during which the smell no longer moves the person. */
  scentAct?: "investigate" | "worry" | "away"; scentLeft?: number; scentYaw?: number; scentCalm?: number;
  /** Lot F (`rules.civilsV1`): the mode of an adult civilian, seconds left in it, seconds before it calls the authorities
   * (absent: no call), and how many times it reacted; for a child, the adult who takes it along. All optional. */
  civilMode?: IslesCivilModeV1; civilLeft?: number; civilCall?: number; civilCount?: number; escortBy?: string;
  /** IA2 (islesRumeursV1): the reaction of the residents data the mode was picked from (`filmer`, `appeler`…); optional. */
  civilReaction?: string;
  /** Squad (islesSquadsV1, Story ISLES-LOT-E): its key and the role in it; the flank point to reach out of sight before closing
   * in; `squadHold`: the cover holds its ground and fires from range instead of closing in. Set by the squads, read here. */
  squad?: string; squadRole?: string; squadGoalX?: number; squadGoalZ?: number; squadHold?: boolean;
}

/** The alert of the humans. `quiet`: seconds toward the next step down; `hold`: seconds before a report may raise it again;
 * `reinforced`: highest level whose reinforcements were sent; `searchRadius`: metres searched around (x, z) at this level. */
export interface IslesPeopleAlertStateV1 {
  level: number; x: number; z: number; quiet: number; hold: number; reinforced: number; searchRadius: number;
  /** The service that answers instead of the island's own (the army on an island closed by the cordon of ARGOS,
   * islesCordonV1); absent: the service of the island the alert is on. Cleared when the alert falls to 0 or the hunter dies. */
  service?: string;
}

/** Everything the module remembers. Plain data: it can be saved or sent as it is. */
export interface IslesPeopleStateV1 {
  seed: number;
  /** Seeded generator of the live behaviour (strolls, shots, where reinforcements appear). */
  rng: number;
  /** Game minutes elapsed since the first step. */
  minutes: number;
  lastClock: number | null;
  scanTimer: number;
  scanCell: string;
  /** Half of the day the loaded cells were computed for. */
  period: IslesPeoplePeriodV1 | null;
  /** True once the cells around the hunter were all loaded a first time. */
  settled: boolean;
  /** Groups of the cells around the hunter, kept only while they are near. */
  cells: Record<string, IslesPeopleGroupV1[]>;
  /** Person id → game minute of the death. */
  killed: Record<string, number>;
  /** Number of deaths so far, and of reinforcements sent. */
  deaths: number; nextId: number;
  alert: IslesPeopleAlertStateV1;
  people: IslesPersonV1[];
  /** Seconds of steps since the state was created (poses: the age of a shot or of a death). Optional for older states. */
  seconds?: number;
  /** Cries of fear still heard (rules with `reactionsV1`). */
  shoutsV1?: IslesPeopleShoutV1[];
}

export type IslesPeopleEventV1 =
  /** A person gave the alarm; `level` is the alert after it. */
  | {type: "report"; by: string; level: number}
  /** A shot at the hunter; `damage` is 0 when it missed. */
  | {type: "shot"; by: string; hit: boolean; damage: number; targetId?:string; contactV3?: IslesShotContactV3; groundHitV5?: { amount: number; contact: IslesGroundMaskShotContactV5 }; groundHitV6?: IslesGroundMaterialHitV6}
  /** Civilians who started to run during this step. */
  | {type: "panic"; count: number}
  | {type: "reinforcements"; service: string; level: number; count: number}
  /** A person who kept a weapon without using it takes it up: from now on it is an armed adversary. */
  | {type: "armed"; by: string; provoked: "threat" | "struck"}
  /** The alert fell back to 0. */
  | {type: "lost"}
  /** An adult caught the smell of the hunter on the wind (`rules.scentV2`): it comes to look, or worries and walks away. */
  | {type: "scented"; by: string; role: "investigate" | "worry"};

/** One person as the renderer needs it. */
export interface IslesPeopleViewV1 {
  id: string; type: string; label: string; model: string; armed: boolean;
  x: number; y: number; z: number; yaw: number;
  state: IslesPeopleMoodV1; dead: boolean; health01: number; seeing: boolean;
  /** Vehicle the person rides, or null. */
  aboard: string | null;
  /** Body pose to draw (islesActorPoseV1). */
  pose?: IslesBodyPoseV1;
  /** A minor: never drawn as a target. */
  minor?: boolean;
  /** Reaction to the smell of the hunter under way (`rules.scentV2`): investigate, worry or away. */
  scent?: "investigate" | "worry" | "away";
}

const RING: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Points of a cell (shares of its side) looked at when its centre is at sea: a quay or a pier may still stand in it. */
const QUARTERS: [number, number][] = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]];
/** Rounding guard for sums of time steps. */
const EPSILON = 1e-6;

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

const tuningOf = (rules: IslesPeopleRulesV1): IslesPeopleTuningV1 => rules.tuning ? {...ISLES_PEOPLE_TUNING_V1, ...rules.tuning} : ISLES_PEOPLE_TUNING_V1;
const radiusOf = (rules: IslesPeopleRulesV1, level: number): number => rules.alert.searchRadius[level] ?? 0;

/** Whether it is day for the people: 6 h to 20 h. */
export function islesPeopleDayV1(hour: number, tuning: IslesPeopleTuningV1 = ISLES_PEOPLE_TUNING_V1): boolean {
  const h = ((hour % 24) + 24) % 24;
  return h >= tuning.dayFrom && h < tuning.dayTo;
}

/** Distance in metres at which a person of this type can see the hunter: the day or night range of the data, or the cloaked
 * ranges (still, moving), scaled by the weather; a thermal sight keeps a cloaked hunter in view up to `thermalCloaked`. */
export function islesPeopleSightV1(rules: IslesPeopleRulesV1, type: {thermal?: boolean} | undefined, clock: IslesPeopleClockV1, weather: IslesPeopleWeatherV1,
  player: {cloaked: boolean; moving: boolean; thermalVisible?: boolean}): number {
  const per = rules.perception, day = islesPeopleDayV1(clock.hour, tuningOf(rules));
  const open = (day ? per.dayRange : per.nightRange) * weather.humanSight;
  // A shimmering cloak is seen from further away, never further than the hunter in the open.
  let range = player.cloaked ? Math.min(open, (player.moving ? per.cloakedMoving : per.cloakedStill) * weather.humanSight * (weather.cloakSight ?? 1)) : open;
  if (player.cloaked && type?.thermal && player.thermalVisible !== false) range = Math.max(range, per.thermalCloaked * (weather.thermalContrast ?? 1));
  return range;
}

/** Whether a person can stand on a tile: walkable ground, neither water (a ford included) nor lava, never a building or a tree. */
function stands(map: IslesMapV1, tx: number, tz: number): boolean {
  const kind = kindAtV1(map, tx, tz);
  return kind !== "ford" && kind !== "lava" && isWalkableV1(map, tx, tz);
}

/** Whether traffic runs on a tile: the asphalt of a street or a road of the network (marks 3 and 4 of the streamed world).
 * People on foot keep off it; a crossing (mark 2) and a pavement (mark 1) are theirs. */
function carriageway(map: IslesMapV1, tx: number, tz: number): boolean {
  const at = (x: number, z: number) => (map.sample?.(x, z) as {mark?: number} | undefined)?.mark;
  const mark = at(tx, tz);
  if (mark !== 3 && mark !== 4) return false;
  // A crossing is painted one tile in two: the bare tile between two stripes, or between a stripe and the
  // pavement, belongs to the crossing and can be walked.
  const walked = (a: number | undefined, b: number | undefined) => a === 2 && (b === 2 || b === 1) || b === 2 && a === 1;
  return !walked(at(tx - 1, tz), at(tx + 1, tz)) && !walked(at(tx, tz - 1), at(tx, tz + 1));
}
/** Whether a tile is traffic ground for people on foot (the whole width of a crossing is not), for tests and tools. */
export function islesCarriagewayV1(map: IslesMapV1, tx: number, tz: number): boolean { return carriageway(map, tx, tz); }
/** How many goals a stroller considers before staying where it is. */
const STROLL_TRIES = 4;
/** Whether the straight walk from (x, z) to (gx, gz) stays off the carriageways, sampled every tile. */
function walkKeepsOffRoad(map: IslesMapV1, x: number, z: number, gx: number, gz: number): boolean {
  const tile = map.tileMeters, steps = Math.max(1, Math.ceil(Math.hypot(gx - x, gz - z) / tile));
  for (let i = 1; i <= steps; i++) if (carriageway(map, Math.floor((x + (gx - x) * i / steps) / tile), Math.floor((z + (gz - z) * i / steps) / tile))) return false;
  return true;
}

/** Line of sight over the tile columns of a world with relief (the same idea as lineOfSightFreeV1, whose bush cover is an absolute height):
 * the ray must pass above every column between the two ends; bushes, reeds and crops hide `cover` metres above their ground. */
function clearView(map: IslesMapV1, cover: number, fx: number, fy: number, fz: number, tx: number, ty: number, tz: number): boolean {
  const tile = map.tileMeters, steps = Math.max(1, Math.ceil(Math.hypot(tx - fx, tz - fz) / (tile / 2)));
  const ax = Math.floor(fx / tile), az = Math.floor(fz / tile), bx = Math.floor(tx / tile), bz = Math.floor(tz / tile);
  for (let i = 1; i < steps; i++) {
    const k = i / steps, cx = Math.floor((fx + (tx - fx) * k) / tile), cz = Math.floor((fz + (tz - fz) * k) / tile);
    if ((cx === ax && cz === az) || (cx === bx && cz === bz)) continue;
    if (fy + (ty - fy) * k < heightAtV1(map, cx, cz) + (isShrubKindV1(kindAtV1(map, cx, cz)) ? cover : 0)) return false;
  }
  return true;
}

/** People of one cell of 64 m. The cell belongs to the zone whose anchor is the nearest on its land, within 420 m of it
 * (240 m for the stamps of `smallStamps`); the table of the stamp for the half of the day, plus what the island adds to that zone,
 * gives the proportions. A cell is peopled with the chance `perCell` and then holds 1 to 3 people; the mean follows the size of the
 * table (a quarter of a person per head, so a zone is emptier at night), and under one person of mean fewer cells are peopled.
 * Outside the zones nobody lives, except a rare hiker by day on the islands that have hikers.
 * Everybody starts on a walkable tile, never in water nor on a building. Deterministic and without memory. */
export function islesPeopleCellV1(rules: IslesPeopleRulesV1, world: IslesPeopleWorldV1, cellX: number, cellZ: number, seed: number, clock: IslesPeopleClockV1): IslesPeopleGroupV1[] {
  const t = tuningOf(rules), map = world.map, tile = map.tileMeters, span = Math.max(1, Math.round(rules.population.cellMeters / tile)), x0 = cellX * span, z0 = cellZ * span;
  const centerX = (x0 + span / 2) * tile, centerZ = (z0 + span / 2) * tile;
  let place = world.placeAt(centerX, centerZ);
  for (const [fx, fz] of QUARTERS) { if (place) break; place = world.placeAt((x0 + span * fx) * tile, (z0 + span * fz) * tile); }
  const island = place ? rules.islands[place.islandId] : undefined;
  if (!place || !island) return [];
  const day = islesPeopleDayV1(clock.hour, t), period: IslesPeoplePeriodV1 = day ? "day" : "night";
  const zoneId = place.zone === null ? null : place.zone.split(" ")[0], site = zoneId === null ? undefined : world.sites.find(item => item.id === zoneId);
  const table: IslesPeopleCountsV1 = {};
  let chance = 0, zone: string | null = null, stamp: string | null = null;
  // Below or inside (islesUndergroundV1), the whole place belongs to its zone.
  const inside = !!place.underground;
  if (site && (inside || Math.hypot(site.x - centerX, site.z - centerZ) <= (t.smallStamps.includes(site.stamp) ? t.smallZoneMeters : t.zoneMeters))) {
    const base = rules.stamps[site.stamp];
    // A zone marked `replace` ignores the table of its stamp: an evacuated town has no townspeople.
    const own = island.zones[site.id] as (typeof island.zones)[string] & {replace?: boolean; perCell?: number} | undefined;
    for (const counts of [own?.replace ? undefined : base?.[period], own?.[period]]) for (const [type, n] of Object.entries(counts ?? {})) {
      if (rules.types[type] && n > 0) table[type] = (table[type] ?? 0) + n;
    }
    // A zone may set its own density (an event fills a prison, empties the summit of a volcano).
    chance = own?.perCell ?? base?.perCell ?? t.defaultPerCell; zone = site.id; stamp = site.stamp;
  } else if (day && rules.types[t.wildType]) {
    const landName = place.island;
    const listed = (counts?: IslesPeopleCountsV1) => (counts?.[t.wildType] ?? 0) > 0;
    const hikers = Object.values(island.zones).some(extra => listed(extra.day) || listed(extra.night))
      || world.sites.some(item => item.island === landName && (listed(rules.stamps[item.stamp]?.day) || listed(rules.stamps[item.stamp]?.night)));
    if (hikers) { table[t.wildType] = 1; chance = t.wildShare; }
  }
  const types = Object.keys(table), total = types.reduce((sum, type) => sum + table[type], 0);
  if (!types.length || chance <= 0) return [];
  let mean = Math.min(t.cellMost, total * t.cellShare);
  if (zone === null) mean = 1;
  else if (mean < 1) { chance *= mean; mean = 1; }
  const holder = {rng: hashInt(cellX, cellZ, seed, day ? 1301 : 1303)}, random = () => draw(holder);
  if (random() >= chance) return [];
  let count = 1;
  for (let extra = 1; extra < t.cellMost; extra++) if (random() < (mean - 1) / Math.max(1, t.cellMost - 1)) count++;
  // Who they are: one weighted draw per person; people of the same type stand together.
  const heads = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    let roll = random() * total, pick = 0;
    while (pick < types.length - 1 && (roll -= table[types[pick]]) >= 0) pick++;
    heads.set(types[pick], (heads.get(types[pick]) ?? 0) + 1);
  }
  /** A tile to start on: one can stand there and walk to a neighbour; nobody starts in the middle of the traffic. */
  const suits = (tx: number, tz: number) => stands(map, tx, tz) && !carriageway(map, tx, tz)
    && RING.some(([dx, dz]) => stands(map, tx + dx, tz + dz) && Math.abs(heightAtV1(map, tx + dx, tz + dz) - heightAtV1(map, tx, tz)) <= t.stepMeters);
  const groups: IslesPeopleGroupV1[] = [];
  for (const [type, size] of heads) {
    let anchor: [number, number] | null = null;
    for (let tries = 0; tries < t.spawnTries && !anchor; tries++) {
      const tx = x0 + Math.floor(random() * span), tz = z0 + Math.floor(random() * span);
      if (suits(tx, tz)) anchor = [tx, tz];
    }
    if (!anchor) continue;
    const members: IslesPeopleGroupV1["members"] = [];
    for (let m = 0; m < size; m++) {
      let [tx, tz] = anchor;
      for (let tries = 0; m > 0 && tries < 6; tries++) {
        const nx = anchor[0] + Math.round((random() * 2 - 1) * t.groupSpread), nz = anchor[1] + Math.round((random() * 2 - 1) * t.groupSpread);
        if (suits(nx, nz)) { tx = nx; tz = nz; break; }
      }
      members.push({x: (tx + 0.2 + random() * 0.6) * tile, y: heightAtV1(map, tx, tz), z: (tz + 0.2 + random() * 0.6) * tile});
    }
    const index = groups.length;
    groups.push({key: cellX + ":" + cellZ + ":" + (day ? "d" : "n") + ":" + index, cellX, cellZ, index, type, role: rules.types[type].armed ? "armed" : "civil", period,
      islandId: place.islandId, zone, stamp, members});
  }
  return groups;
}

/** Nobody yet, no alert: the first steps fill the surroundings of the hunter. */
export function createIslesPeopleV1(seed: number): IslesPeopleStateV1 {
  return {seed, rng: hashInt(seed, 53, 11, 2026), minutes: 0, lastClock: null, scanTimer: 0, scanCell: "", period: null, settled: false, cells: {}, killed: {},
    deaths: 0, nextId: 1, alert: {level: 0, x: 0, z: 0, quiet: 0, hold: 0, reinforced: 0, searchRadius: 0}, people: []};
}

interface StepContext {
  targetId?:string;
  t: IslesPeopleTuningV1; rules: IslesPeopleRulesV1; map: IslesMapV1; player: IslesPeoplePlayerV1; weather: IslesPeopleWeatherV1; dt: number;
  day: boolean;
  /** Reach in metres of the noise of this step, once the weather has covered its share. */
  heard: number;
  random: () => number; events: IslesPeopleEventV1[];
  alert: IslesPeopleAlertStateV1;
  /** Bodies lying around, in the order of the deaths. */
  bodies: IslesPersonV1[];
  /** Civilians who started to run during this step. */
  panic: number;
  /** Lot F: the four modes of the civilians, null when switched off; seed of the people. */
  civils: IslesCivilsRuntimeV1 | null; seed: number;
  /** The living people of the step (a dog looks for its master among them). */
  living: IslesPersonV1[];
  /** Reactions of Story ISLES-IA-ANIM, null when switched off; clock of the state; cries heard during this step. */
  rx: IslesPeopleReactionsV1 | null; now: number; shouts: IslesPeopleShoutV1[];
}

/** The master a dog follows, if one is in reach: the nearest living person of a type it follows, on foot. */
function masterOf(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1): IslesPersonV1 | null {
  if (!kind.follows?.length) return null;
  let best: IslesPersonV1 | null = null, bestD = kind.followRadius ?? 0;
  for (const q of c.living) {
    if (q === p || q.dead || q.aboard || !kind.follows.includes(q.type)) continue;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d <= bestD) { best = q; bestD = d; }
  }
  return best;
}

/** A new person of a type at a place. */
function makePerson(rules: IslesPeopleRulesV1, id: string, group: string, type: string, at: {x: number; y: number; z: number}, yaw: number, turn: number,
  more: Partial<IslesPersonV1> = {}): IslesPersonV1 {
  const kind = rules.types[type];
  return {id, group, type, label: kind.label, model: kind.model ?? type, role: kind.armed ? "armed" : "civil", armed: kind.armed, responder: false, period: null,
    x: at.x, y: at.y, z: at.z, yaw, homeX: at.x, homeZ: at.z, goalX: at.x, goalZ: at.z, lastX: at.x, lastZ: at.z, health: kind.health, maxHealth: kind.health,
    state: "idle", dead: false, serial: 0, bodySeen: 0, struck: false, seeing: false, seen: 0, unseen: 0, timer: 0, mind: 0, fireTimer: 0, reportTimer: 0, lookTimer: 0, turn,
    aboard: null, seatAlong: 0, seatAcross: 0, aboardOpen: false, driver: false, provoked: null, ...more};
}

/** Whether a person can pass from one tile to a neighbour: ground one can stand on, a step of 1 m at most. */
function passable(c: StepContext, fromX: number, fromZ: number, toX: number, toZ: number): boolean {
  if (fromX === toX && fromZ === toZ) return true;
  return stands(c.map, toX, toZ) && Math.abs(heightAtV1(c.map, toX, toZ) - heightAtV1(c.map, fromX, fromZ)) <= c.t.stepMeters;
}

/** Moves toward a direction, turning aside when the way is blocked. Returns false when nothing was possible. */
function walk(c: StepContext, p: IslesPersonV1, dirX: number, dirZ: number, speed: number): boolean {
  const length = Math.hypot(dirX, dirZ), distance = speed * c.dt;
  // On board, the vehicle carries the person: it turns toward where it would go, and stays in its seat.
  if (p.aboard) { if (length >= 1e-6) p.yaw = Math.atan2(dirX, dirZ); return false; }
  if (length < 1e-6 || distance <= 0) return false;
  const tile = c.map.tileMeters, steps = Math.max(1, Math.ceil(distance / (tile / 2))), hop = distance / steps, heading = Math.atan2(dirX, dirZ);
  let moved = false;
  for (let s = 0; s < steps; s++) {
    const fromX = Math.floor(p.x / tile), fromZ = Math.floor(p.z / tile);
    let done = false;
    for (const offset of [0, 0.7 * p.turn, -0.7 * p.turn, 1.4 * p.turn, -1.4 * p.turn]) {
      const yaw = heading + offset, nx = p.x + Math.sin(yaw) * hop, nz = p.z + Math.cos(yaw) * hop;
      if (!passable(c, fromX, fromZ, Math.floor(nx / tile), Math.floor(nz / tile))) continue;
      p.x = nx; p.z = nz; p.yaw = yaw;
      if (offset !== 0) p.turn = Math.sign(offset);
      done = moved = true;
      break;
    }
    if (!done) { p.turn = -p.turn; break; }
  }
  p.y = heightAtV1(c.map, Math.floor(p.x / tile), Math.floor(p.z / tile));
  return moved;
}

/** Quiet life: pauses and short walks around one's place (a patrol is the same, wider). */
function stroll(c: StepContext, p: IslesPersonV1, reach: number, speed: number): void {
  if (p.state === "walk") {
    const gx = p.goalX - p.x, gz = p.goalZ - p.z;
    p.timer -= c.dt;
    if (Math.hypot(gx, gz) < 1 || p.timer <= 0 || !walk(c, p, gx, gz, speed)) { p.state = "idle"; p.timer = 2 + c.random() * 5; }
    return;
  }
  if (p.state !== "idle") { p.state = "idle"; p.timer = 1 + c.random() * 4; }
  p.timer -= c.dt;
  if (p.timer > 0) return;
  // A walk stays on the pavement, the yard or the verge: a goal across the traffic is dropped, unless the stroller
  // already stands on the carriageway and has to leave it.
  const tile = c.map.tileMeters, stuck = carriageway(c.map, Math.floor(p.x / tile), Math.floor(p.z / tile));
  for (let tries = 0; tries < STROLL_TRIES; tries++) {
    const angle = c.random() * Math.PI * 2, far = (0.3 + 0.7 * c.random()) * reach;
    const gx = p.homeX + Math.sin(angle) * far, gz = p.homeZ + Math.cos(angle) * far;
    if (!stuck && !walkKeepsOffRoad(c.map, p.x, p.z, gx, gz)) continue;
    p.goalX = gx; p.goalZ = gz; p.state = "walk"; p.timer = 6 + reach / Math.max(0.1, speed);
    return;
  }
  p.timer = 1 + c.random() * 3;
}

/** Whether the person sees the hunter: within the range of the light, the cloak and the weather, inside the vision cone
 * (somebody on their guard looks all around), and with a clear line between the eyes and the body. */
function perceives(c: StepContext, p: IslesPersonV1, range: number, dx: number, dz: number, d: number): boolean {
  const {t, player} = c;
  const wary = p.state === "flee" || p.state === "alert" || p.state === "combat";
  // Somebody who suspects nothing seldom looks up at a perched hunter (ISLES-VERTICALITE).
  if (d > range * islesVerticaliteRegardFactorV1(player.regardHaut, p.y + t.eyeHeight, player.y, d, wary)) return false;
  // From inside a closed vehicle, its own roof is out of sight.
  if (p.aboard && !p.aboardOpen && player.riding === p.aboard) return false;
  if (d > t.nearMeters && !wary && (Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / d < c.rules.perception.coneDot) return false;
  return clearView(c.map, t.shrubCover, p.x, p.y + t.eyeHeight, p.z, player.x, player.y + (player.aimHeight ?? t.targetHeight), player.z);
}

/** First body the person has not reacted to yet and can see from where they stand. */
function bodyInSight(c: StepContext, p: IslesPersonV1): IslesPersonV1 | null {
  const {t} = c, per = c.rules.perception, range = Math.min(t.corpseMeters, (c.day ? per.dayRange : per.nightRange) * c.weather.humanSight);
  let found: IslesPersonV1 | null = null;
  for (const body of c.bodies) {
    if (body.serial <= p.bodySeen || body === p) continue;
    const dx = body.x - p.x, dz = body.z - p.z, d = Math.hypot(dx, dz);
    if (d > range || (d > t.nearMeters && (Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / d < per.coneDot)) continue;
    if (!clearView(c.map, t.shrubCover, p.x, p.y + t.eyeHeight, p.z, body.x, body.y + 0.4, body.z)) continue;
    found ??= body;
    p.bodySeen = Math.max(p.bodySeen, body.serial);
  }
  return found;
}

/** Sets the alert to a level and to the radius searched at that level. */
function setLevel(rules: IslesPeopleRulesV1, alert: IslesPeopleAlertStateV1, level: number): void {
  alert.level = Math.max(0, Math.min(rules.alert.max, level));
  alert.searchRadius = radiusOf(rules, alert.level);
  alert.reinforced = Math.min(alert.reinforced, alert.level);
  if (alert.level === 0) delete alert.service;
}

/** The person gives the alarm: the alert moves to where they know the hunter to be, and rises one level
 * unless it already rose during the last 8 s. */
function report(c: StepContext, p: IslesPersonV1): void {
  const {t, alert} = c;
  p.reportTimer = t.reportAgainSeconds;
  if (t.reportNeedsCalls && p.armed && !c.rules.types[p.type].calls) return;
  alert.x = p.lastX; alert.z = p.lastZ; alert.quiet = 0;
  if (alert.hold <= 0 && alert.level < c.rules.alert.max) { setLevel(c.rules, alert, alert.level + 1); alert.hold = t.raiseSeconds; }
  c.events.push({type: "report", by: p.id, level: alert.level});
}

/** Starts looking for the hunter around a point. */
function seek(c: StepContext, p: IslesPersonV1, x: number, z: number): void {
  p.state = "search"; p.lastX = x; p.lastZ = z; p.goalX = x; p.goalZ = z; p.mind = c.t.searchSeconds; p.timer = c.t.approachSeconds;
  if (c.rx) { delete p.leadX; delete p.leadZ; p.scan = 0; p.look = 0; }
}

/** Search: go to the point, then comb its surroundings by short legs. Reinforcements comb the search radius of the alert while it lasts. */
function searching(c: StepContext, p: IslesPersonV1, speed: number): void {
  const {t, alert} = c, called = p.responder && alert.level > 0;
  p.mind -= c.dt;
  if (p.mind <= 0 && !called) {
    p.state = "idle"; p.timer = 1 + c.random() * 3;
    if (!p.responder) { p.homeX = p.x; p.homeZ = p.z; }
    return;
  }
  const rx = c.rx;
  // Reactions: at the end of each leg the searcher stops and looks around before choosing the next one.
  if (rx && (p.scan ?? 0) > 0) {
    p.scan = Math.max(0, (p.scan ?? 0) - c.dt); p.react = "scan";
    p.look = Math.sin((1 - p.scan / Math.max(0.01, rx.scanPauseSeconds)) * Math.PI * 2) * rx.scanSweep;
    if (p.scan > 0) return;
    p.look = 0;
  } else {
    const gx = p.goalX - p.x, gz = p.goalZ - p.z;
    p.timer -= c.dt;
    if (Math.hypot(gx, gz) >= 1.5 && p.timer > 0 && walk(c, p, gx, gz, speed * t.searchFactor)) return;
    if (rx && rx.scanPauseSeconds > 0) { p.scan = rx.scanPauseSeconds; p.react = "scan"; return; }
  }
  // The first leg after the last known point follows the last movement seen of the hunter.
  if (rx && p.leadX !== undefined && p.leadZ !== undefined) {
    p.goalX = p.leadX; p.goalZ = p.leadZ; p.timer = t.searchLegSeconds; delete p.leadX; delete p.leadZ;
    return;
  }
  const centerX = called ? alert.x : p.lastX, centerZ = called ? alert.z : p.lastZ;
  // Second pass: armed searchers around the same point each take their own sector (the same draw of the generator).
  const team = c.rules.reactionsV2 && p.armed && !called ? islesTeamSearchSlotV2(c.living, p, c.rules.reactionsV2.teamSearch) : null;
  const angle = team ? islesTeamSearchAngleV2(team, c.random()) : c.random() * Math.PI * 2, far = Math.sqrt(c.random()) * (called ? Math.max(t.searchMeters, alert.searchRadius * t.responderSearchShare) : t.searchMeters);
  p.goalX = centerX + Math.sin(angle) * far; p.goalZ = centerZ + Math.cos(angle) * far; p.timer = t.searchLegSeconds;
}

/** A civilian: strolls, stops to watch a hunter seen from afar, runs from one seen up close, from a blow or from a body,
 * and gives the alarm after `reportSeconds` of looking at the hunter. */
function civilian(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1, dx: number, dz: number, d: number, sees: boolean, struck: boolean, body: IslesPersonV1 | null): void {
  const {t, rx} = c, per = c.rules.perception;
  // Reactions: a cry of fear nearby makes a calm civilian run from what frightened the one who cried; a minor runs at the
  // first sight of the hunter.
  const shout = rx && p.state !== "flee" ? islesShoutHeardV1(c.shouts, p.id, p.x, p.z, rx.shoutMeters) : null;
  // Lot F: a child goes where the adult who takes it along goes; an adult flees, hides, calls or freezes.
  if (c.civils && kind.minor ? escorted(c, p, kind) : c.civils && civilModes(c, p, kind, dx, dz, d, sees, struck, body, shout)) return;
  // With the reactions, the mere shimmer of a cloaked hunter does not panic an adult unless it is right there: it backs away.
  const panicRange = rx && c.player.cloaked ? Math.min(rx.cowerMeters, per.civilianPanicRange) : per.civilianPanicRange;
  const scared = struck || (sees && (d <= panicRange || (!!rx && kind.minor === true))) || !!body;
  if (p.state !== "flee" && (scared || shout)) {
    if (body && !struck && !sees) { p.lastX = body.x; p.lastZ = body.z; }
    else if (shout && !scared) { p.lastX = shout.fromX; p.lastZ = shout.fromZ; }
    p.state = "flee"; p.timer = t.fleeSeconds; c.panic++;
    // Only a witness cries out: the cry does not spread from one runner to the next.
    if (rx && scared) c.shouts.push({by: p.id, x: p.x, z: p.z, fromX: p.lastX, fromZ: p.lastZ, ttl: rx.shoutSeconds});
  }
  if (p.seen >= per.reportSeconds - EPSILON && p.reportTimer <= 0) report(c, p);
  if (p.state === "flee") {
    // Cowering: low, arms over the head, eyes on the hunter, until the fear lets go.
    if (rx && (p.cower ?? 0) > 0) {
      p.cower = Math.max(0, (p.cower ?? 0) - c.dt); p.react = "cower";
      if (sees && d > 0.01) p.yaw = Math.atan2(dx, dz);
      if (p.cower > 0) return;
    }
    const awayX = p.x - p.lastX, awayZ = p.z - p.lastZ, away = Math.hypot(awayX, awayZ);
    p.timer -= c.dt;
    if (!sees && (away >= t.fleeMeters || p.timer <= 0)) { p.state = "idle"; p.timer = 2 + c.random() * 4; p.homeX = p.x; p.homeZ = p.z; return; }
    const ran = away > 0.01 ? walk(c, p, awayX, awayZ, kind.speed * t.runFactor) : walk(c, p, Math.sin(p.yaw), Math.cos(p.yaw), kind.speed * t.runFactor);
    // Cornered, or the hunter right there: the civilian drops and cowers instead of running into a wall.
    if (rx && !p.aboard && (!ran || (sees && d <= rx.cowerMeters))) { p.cower = rx.cowerSeconds; p.react = "cower"; }
    return;
  }
  if (sees || (c.heard > 0 && d <= c.heard)) {
    p.state = "alert"; p.timer = t.heedSeconds;
    // The shimmer of a cloaked hunter: the civilian backs away from it without turning its back.
    if (rx && sees && c.player.cloaked && d > 0.01) { walk(c, p, -dx, -dz, kind.speed * t.walkFactor * rx.spookBackFactor); p.react = "spooked"; }
    if (d > 0.01) p.yaw = Math.atan2(dx, dz);
    return;
  }
  if (p.state === "alert") { p.timer -= c.dt; if (p.timer > 0) return; }
  stroll(c, p, t.wanderMeters, kind.speed * t.walkFactor);
}

/** Lot F (IA2), an adult civilian: at the first thing it perceives, picks one of four modes (islesCivilModeV1) and keeps it.
 * `fuir` hands over to the flight above (returns false); `se-cacher` runs to a place hidden from the hunter and crouches there;
 * `alerter` stands and calls the authorities (the alert rises after the call delay); `figer` cowers where it stands. Once the
 * mode is over, the person flees. A call under way is made whatever the person does next. A blow always means flight.
 * Returns true when the step of the person is done. */
function civilModes(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1, dx: number, dz: number, d: number, sees: boolean, struck: boolean,
  body: IslesPersonV1 | null, shout: IslesPeopleShoutV1 | null): boolean {
  const cv = c.civils!, t = c.t, data = cv.data;
  if (p.civilCall !== undefined) { p.civilCall -= c.dt; if (p.civilCall <= 0) { delete p.civilCall; if (p.reportTimer <= 0) report(c, p); } }
  if (p.civilMode === "fuir" && p.state !== "flee") delete p.civilMode;
  const heard = c.heard > 0 && d <= c.heard;
  if (!p.civilMode && p.state !== "flee") {
    const stimulus = struck ? null : islesCivilStimulusV1(data, {body: !!body, shot: heard && (c.player.noise ?? 0) > 0, sees, cloaked: c.player.cloaked, shout: !!shout});
    if (!struck && !stimulus) return false;
    let mode: IslesCivilModeV1 = "fuir", seconds = t.fleeSeconds, call: number | null = null;
    if (body && !sees) { p.lastX = body.x; p.lastZ = body.z; }
    else if (shout && !sees && !heard) { p.lastX = shout.fromX; p.lastZ = shout.fromZ; }
    else { p.lastX = c.player.x; p.lastZ = c.player.z; }
    const childNear = c.living.some(q => q !== p && !q.dead && c.rules.types[q.type]?.minor && Math.hypot(q.x - p.x, q.z - p.z) <= data.escort.meters);
    delete p.civilReaction;
    if (!struck && stimulus) {
      const picked = islesCivilModeV1(cv, {personId: p.id, type: p.type, peopleSeed: c.seed, stimulus, distance: Math.hypot(p.lastX - p.x, p.lastZ - p.z),
        night: !c.day, childNear, armedNear: c.living.some(q => q.armed && !q.dead && Math.hypot(q.x - p.x, q.z - p.z) <= data.escort.meters * 2), salt: p.civilCount ?? 0});
      if (picked) { mode = picked.mode; seconds = picked.seconds; call = picked.callSeconds; p.civilReaction = picked.reaction; }
    }
    p.civilCount = (p.civilCount ?? 0) + 1; p.civilMode = mode; p.civilLeft = seconds;
    if (call !== null && p.civilCall === undefined) p.civilCall = call;
    delete p.coverX; delete p.coverZ;
    if (mode === "fuir" || mode === "se-cacher") {
      c.panic++;
      // Only a witness cries out: the cry does not spread from one runner to the next.
      if (c.rx && stimulus !== "cri") c.shouts.push({by: p.id, x: p.x, z: p.z, fromX: p.lastX, fromZ: p.lastZ, ttl: c.rx.shoutSeconds});
    }
    // The children near an adult who flees or hides go with it (never the other way round).
    if (data.modes[mode].escorts) for (const q of c.living) {
      if (q !== p && !q.dead && c.rules.types[q.type]?.minor && !q.escortBy && Math.hypot(q.x - p.x, q.z - p.z) <= data.escort.meters) q.escortBy = p.id;
    }
    if (mode === "fuir") { p.state = "flee"; p.timer = Math.max(t.fleeSeconds, seconds); return false; }
  }
  if (!p.civilMode || p.civilMode === "fuir") return false;
  if (struck) { delete p.coverX; delete p.coverZ; p.civilMode = "fuir"; p.state = "flee"; p.timer = t.fleeSeconds; return false; }
  p.civilLeft = (p.civilLeft ?? 0) - c.dt;
  if (p.civilLeft <= 0) {
    delete p.coverX; delete p.coverZ;
    p.civilMode = data.after; p.state = "flee"; p.timer = t.fleeSeconds;
    return false;
  }
  const face = () => { if (sees && d > 0.01) p.yaw = Math.atan2(dx, dz); };
  if (p.civilMode === "se-cacher") {
    p.state = "flee";
    const tile = c.map.tileMeters, cell = (v: number) => Math.floor(v / tile), hide = data.modes["se-cacher"];
    if (p.coverX === undefined && !p.aboard) {
      const spot = islesFindCoverV1({x: p.x, z: p.z, threat: {x: p.lastX, y: c.player.y, z: p.lastZ}, meters: hide.coverMeters ?? 14, tries: hide.coverTries ?? 10,
        coverHeight: c.rx?.coverHeight ?? 1.1, start: (p.civilCount ?? 0) * 2.399963, groundAt: (x, z) => heightAtV1(c.map, cell(x), cell(z)),
        standsAt: (x, z) => stands(c.map, cell(x), cell(z)) && Math.abs(heightAtV1(c.map, cell(x), cell(z)) - p.y) <= t.stepMeters * 2,
        see: (fx, fy, fz, tx, ty, tz) => clearView(c.map, t.shrubCover, fx, fy, fz, tx, ty, tz)});
      // No cover in reach: crouch where it stands.
      p.coverX = spot ? spot.x : p.x; p.coverZ = spot ? spot.z : p.z;
    }
    const gx = (p.coverX ?? p.x) - p.x, gz = (p.coverZ ?? p.z) - p.z;
    if (Math.hypot(gx, gz) > 0.8 && walk(c, p, gx, gz, kind.speed * t.runFactor)) { p.react = "cover"; return true; }
    p.coverX = p.x; p.coverZ = p.z; p.react = "hide"; face();
    return true;
  }
  p.state = "alert";
  if (p.civilMode === "figer") { p.react = "cower"; face(); return true; }
  // Alerter: it stands, phone out, and keeps the hunter (or what it saw) in front of it.
  if (sees) face(); else if (Math.hypot(p.lastX - p.x, p.lastZ - p.z) > 0.01) p.yaw = Math.atan2(p.lastX - p.x, p.lastZ - p.z);
  return true;
}

/** Lot F: a child taken along by an adult who flees or hides runs at its side and crouches when it does. Nothing else ever
 * happens to it here. Returns false once the adult is gone or calm (the child then reacts as a child does). */
function escorted(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1): boolean {
  if (!p.escortBy) return false;
  const adult = c.living.find(q => q.id === p.escortBy);
  if (!adult || adult.dead || (adult.civilMode !== "fuir" && adult.civilMode !== "se-cacher")) { delete p.escortBy; return false; }
  const escort = c.civils!.data.escort, gx = adult.x - p.x, gz = adult.z - p.z;
  p.state = "flee"; p.timer = c.t.fleeSeconds; p.lastX = adult.lastX; p.lastZ = adult.lastZ;
  if (Math.hypot(gx, gz) > escort.keepMeters) walk(c, p, gx, gz, kind.speed * c.t.runFactor * escort.speedFactor);
  else if (adult.react === "hide") p.react = "hide";
  return true;
}

/** Lot AF: the numbers of a type under a conduct (speed and damage factors; the weapon of the `strike` mode). */
function conductKind(kind: IslesPeopleTypeV1, led: IslesPersonConductV1): IslesPeopleTypeV1 {
  return {...kind, ...(led.mode === "strike" ? led.weapon : undefined), speed: kind.speed * (led.speedFactor ?? 1),
    ...(kind.damage !== undefined ? {damage: Math.round(kind.damage * (led.damageFactor ?? 1))} : {})};
}

/** Lot AF: what a conduct does in place of the armed role. True when the step is taken. `vanish` runs from where the hunter
 * was last known; `shadow` keeps its distance from that point while the trail is fresh (a blow, or a lost trail, hands the
 * step back to the role); `strike` skips the watching and engages as soon as the hunter is known. */
function conducted(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1, led: IslesPersonConductV1, sight: number, sees: boolean, struck: boolean): boolean {
  const t = c.t, known = sees || struck || p.unseen < t.loseSeconds;
  if (led.mode === "vanish") {
    const ax = p.x - p.lastX, az = p.z - p.lastZ;
    p.state = "flee";
    if (Math.hypot(ax, az) > 0.01) walk(c, p, ax, az, kind.speed * t.runFactor); else walk(c, p, Math.sin(p.yaw), Math.cos(p.yaw), kind.speed * t.runFactor);
    return true;
  }
  if (led.mode === "shadow" && known && !struck) {
    const [near, far] = (led.keepSight ?? [0, 1]).map(share => share * sight), lx = p.lastX - p.x, lz = p.lastZ - p.z, ld = Math.hypot(lx, lz);
    p.state = "alert"; p.timer = t.heedSeconds;
    // Too far, it hurries so as not to lose its prey; too near, it backs away at a walk.
    if (ld > far) walk(c, p, lx, lz, kind.speed * t.chaseFactor);
    else if (ld < near) walk(c, p, -lx, -lz, kind.speed * t.walkFactor);
    if (ld > 0.01) p.yaw = Math.atan2(lx, lz);
    return true;
  }
  if (led.mode === "strike" && known && p.state !== "combat") { p.state = "combat"; p.fireTimer = Math.max(p.fireTimer, (kind.fireSeconds ?? t.defaultFireSeconds) * t.drawFactor); }
  return false;
}

/** An armed person: patrols; watches a hunter just seen, then reports and engages (fires within range, closes in otherwise);
 * loses the trail after 8 s without seeing it and searches around the last known point; goes to look at a noise or a body. */
function gunman(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1, dx: number, dz: number, d: number, sees: boolean, struck: boolean, body: IslesPersonV1 | null, sight = 0): void {
  const {t, player} = c, per = c.rules.perception;
  if (p.conduct && conducted(c, p, kind, p.conduct, sight, sees, struck)) return;
  if (p.state !== "combat" && (struck || sees)) {
    if (struck || p.seen >= per.reportSeconds - EPSILON) { p.state = "combat"; p.fireTimer = Math.max(p.fireTimer, (kind.fireSeconds ?? t.defaultFireSeconds) * t.drawFactor); }
    else { p.state = "alert"; if (d > 0.01) p.yaw = Math.atan2(dx, dz); return; }
  }
  if (p.seen >= per.reportSeconds - EPSILON && p.reportTimer <= 0 && !p.conduct?.silent) report(c, p);
  if (p.state === "combat") {
    // A rival that broke off keeps running out of sight until its retreat is over.
    if (c.rx && (p.retreat ?? 0) > 0) {
      p.retreat = Math.max(0, (p.retreat ?? 0) - c.dt); p.react = "retreat";
      walk(c, p, -dx, -dz, kind.speed * t.runFactor);
      return;
    }
    if (sees || p.unseen < t.loseSeconds) {
      const range = kind.range ?? t.defaultRange;
      // A blow or a bite needs the hunter within reach in height too: a hunter on a roof or up a tree is out of it.
      const reach = !(kind.melee || kind.dog) || Math.abs(player.y - p.y) <= t.meleeReachUp;
      if (sees && d <= range && reach) {
        if (d > 0.01) p.yaw = Math.atan2(dx, dz);
        // Reactions: a rival strafes and dodges, the others take cover and fire from it.
        if (c.rx && !kind.melee && !kind.dog) {
          const hold = c.rx.rivals.types.includes(p.type) ? rivalMoves(c, p, kind, dx, dz, d) : takesCover(c, p, kind, dx, dz);
          if (hold) return;
        }
        if (p.fireTimer <= 0) {
          p.fireTimer = kind.fireSeconds ?? t.defaultFireSeconds;
          p.shotAt = c.now;
          const chance = (kind.accuracy ?? t.defaultAccuracy) * (player.cloaked ? t.cloakedAimFactor : 1) * (1 - t.farAimFactor * d / range);
          const roll = c.random();
          const ground = player.groundBiomaskV6 ? player.groundBiomaskV6() : player.groundBiomaskV5;
          // Accuracy is drawn once by the original action. A successful bite
          // or blow may meet the local shell before its intended body.
          const materialContact = (kind.melee || kind.dog) && roll < chance ? interceptIslesMaterialStrikeV6({
            kind: kind.dog ? "bite" : "melee", sourceId: p.id, from: p, target: player, range, surface: ground,
            clear: (from, to) => islesShotLineClearV3(c.map, from, to, { shrubHeight: t.shrubCover }),
          }) : null;
          const shot = kind.melee || kind.dog || c.targetId ? null : fireIslesEnemyShotV3({
            map: c.map, sourceId: p.id, origin: { x: p.x, y: p.y + ISLES_HUMAN_MUZZLE_HEIGHT_V3, z: p.z },
            target: islesShotTargetAtV3(player, player.shotTargetV3), groundBiomaskV5: ground, range, accuracy: chance, roll, cover: { shrubHeight: t.shrubCover },
          });
          const hit = !materialContact && (shot ? shot.hit : roll < chance);
          c.events.push({type: "shot", by: p.id, hit, damage: hit ? kind.damage ?? 0 : 0,...(c.targetId?{targetId:c.targetId}:{}),
            ...(shot?.contact ? { contactV3: shot.contact } : {}),
            ...(materialContact ? { groundHitV6: { amount: kind.damage ?? 0, kind: materialContact.kind, sourceId: p.id, contact: materialContact } } : {}),
            ...(shot?.groundContactV5 ? { groundHitV5: { amount: kind.damage ?? 0, contact: shot.groundContactV5 } } : {})});
        } else if (d > range * t.keepFactor && !p.squadHold) walk(c, p, dx, dz, kind.speed * t.chaseFactor);
        return;
      }
      // Out of range or out of sight: run to the hunter, or to where it was last seen, and look around there.
      if (c.rx && p.coverX !== undefined && p.coverZ !== undefined && (p.coverLeft ?? 0) > 0) {
        // Cover chosen while the trail is fresh: it gets there and stays down, waiting for the hunter to show again.
        p.coverLeft = (p.coverLeft ?? 0) - c.dt;
        const gx = p.coverX - p.x, gz = p.coverZ - p.z;
        if (Math.hypot(gx, gz) > 0.8 && walk(c, p, gx, gz, kind.speed * t.chaseFactor)) { p.react = "cover"; return; }
        if (Math.hypot(gx, gz) <= 0.8) {
          p.react = "hide";
          if (Math.hypot(p.lastX - p.x, p.lastZ - p.z) > 0.01) p.yaw = Math.atan2(p.lastX - p.x, p.lastZ - p.z);
          return;
        }
      }
      if (c.rx) { delete p.coverX; delete p.coverZ; }
      // A flanker of a squad goes round by its flank point before closing in (islesSquadsV1).
      const flank = p.squadGoalX !== undefined && p.squadGoalZ !== undefined && Math.hypot(p.squadGoalX - p.x, p.squadGoalZ - p.z) > 1.5;
      const gx = flank ? p.squadGoalX! - p.x : sees ? dx : p.lastX - p.x, gz = flank ? p.squadGoalZ! - p.z : sees ? dz : p.lastZ - p.z;
      if (Math.hypot(gx, gz) > 1.5) walk(c, p, gx, gz, kind.speed * t.chaseFactor); else p.yaw += t.scanTurn * c.dt;
      return;
    }
    seek(c, p, p.lastX, p.lastZ);
    // The last known point first, then along the last movement seen.
    if (c.rx) {
      const lead = islesSearchLeadV1(p.lastX, p.lastZ, p.trailX ?? 0, p.trailZ ?? 0, c.rx.leadSeconds, c.rx.leadMeters);
      if (Math.hypot(lead.x - p.lastX, lead.z - p.lastZ) > 1.5) { p.leadX = lead.x; p.leadZ = lead.z; }
    }
  } else if (p.state === "alert") seek(c, p, p.lastX, p.lastZ);
  else if (c.heard > 0 && d <= c.heard) seek(c, p, player.x, player.z);
  else if (c.rx && p.state !== "search" && islesShoutHeardV1(c.shouts, p.id, p.x, p.z, c.rx.shoutMeters * c.rx.shoutArmedFactor)) {
    // A cry of fear: the armed person goes to look where the civilian was frightened.
    const shout = islesShoutHeardV1(c.shouts, p.id, p.x, p.z, c.rx.shoutMeters * c.rx.shoutArmedFactor)!;
    seek(c, p, shout.fromX, shout.fromZ);
  }
  else if (body) seek(c, p, body.x, body.z);
  else if (p.responder && c.alert.level > 0 && p.state !== "search") seek(c, p, c.alert.x, c.alert.z);
  else if (kind.dog && !p.aboard) {
    const master = masterOf(c, p, kind), keep = kind.followMeters ?? 4;
    if (master && (master.state === "combat" || master.state === "search" || master.state === "alert")) { seek(c, p, master.lastX, master.lastZ); }
    else if (master) {
      p.homeX = master.x; p.homeZ = master.z;
      const gx = master.x - p.x, gz = master.z - p.z;
      if (Math.hypot(gx, gz) > 2 * keep) { p.state = "walk"; p.goalX = master.x; p.goalZ = master.z; walk(c, p, gx, gz, kind.speed * t.runFactor * 0.5); return; }
      stroll(c, p, keep, kind.speed * t.walkFactor);
      return;
    }
  }
  if (p.state === "search") searching(c, p, kind.speed);
  else stroll(c, p, t.patrolMeters, kind.speed * t.walkFactor);
}

/** Cover under fire (reactions only): looks for a place where a crouched body is hidden from the hunter, runs to it, then
 * alternates peeking (it may fire) and hiding (it may not). Returns true when the person must not fire during this step. */
function takesCover(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1, dx: number, dz: number): boolean {
  const rx = c.rx!, t = c.t, tile = c.map.tileMeters, cell = (v: number) => Math.floor(v / tile);
  p.coverReady = Math.max(0, (p.coverReady ?? 0) - c.dt);
  if (p.coverX === undefined && p.coverReady <= 0 && !p.aboard) {
    p.coverReady = rx.coverRetrySeconds;
    const spot = islesFindCoverV1({x: p.x, z: p.z, threat: c.player, meters: rx.coverMeters, tries: rx.coverTries, coverHeight: rx.coverHeight,
      start: c.random() * Math.PI * 2, groundAt: (x, z) => heightAtV1(c.map, cell(x), cell(z)),
      standsAt: (x, z) => stands(c.map, cell(x), cell(z)) && Math.abs(heightAtV1(c.map, cell(x), cell(z)) - p.y) <= t.stepMeters * 2,
      see: (fx, fy, fz, tx, ty, tz) => clearView(c.map, t.shrubCover, fx, fy, fz, tx, ty, tz)});
    if (spot) { p.coverX = spot.x; p.coverZ = spot.z; p.coverLeft = rx.coverHoldSeconds; }
  }
  if (p.coverX === undefined || p.coverZ === undefined) return false;
  p.coverLeft = (p.coverLeft ?? 0) - c.dt;
  if (p.coverLeft <= 0) { delete p.coverX; delete p.coverZ; return false; }
  const gx = p.coverX - p.x, gz = p.coverZ - p.z;
  if (Math.hypot(gx, gz) > 0.8) {
    if (walk(c, p, gx, gz, kind.speed * t.chaseFactor)) { p.react = "cover"; return true; }
    delete p.coverX; delete p.coverZ;
    return false;
  }
  if (Math.hypot(dx, dz) > 0.01) p.yaw = Math.atan2(dx, dz);
  const cycle = Math.max(0.01, rx.peekSeconds + rx.hideSeconds), held = rx.coverHoldSeconds - p.coverLeft;
  if (held % cycle >= rx.peekSeconds) { p.react = "hide"; return true; }
  p.react = "peek";
  return false;
}

/** A rival hunter in a fight (reactions only): breaks off once badly wounded, jumps aside when the hunter fires within earshot,
 * otherwise strafes around it while it fires. Returns true when it must not fire during this step. */
function rivalMoves(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1, dx: number, dz: number, d: number): boolean {
  const r = c.rx!.rivals, t = c.t;
  p.dodgeReady = Math.max(0, (p.dodgeReady ?? 0) - c.dt);
  const face = () => { if (d > 0.01) p.yaw = Math.atan2(dx, dz); };
  if (!p.retreated && p.health <= p.maxHealth * r.retreatShare) {
    p.retreated = true; p.retreat = r.retreatSeconds; p.react = "retreat";
    walk(c, p, -dx, -dz, kind.speed * t.runFactor);
    return true;
  }
  const side = p.strafeSide ?? p.turn ?? 1;
  if ((p.dodge ?? 0) <= 0 && c.heard > 0 && d <= c.heard && p.dodgeReady <= 0) {
    p.dodge = r.dodgeSeconds; p.dodgeReady = r.dodgeCooldown; p.strafeSide = -side;
  }
  if ((p.dodge ?? 0) > 0) {
    p.dodge = Math.max(0, (p.dodge ?? 0) - c.dt); p.react = "dodge";
    const s = p.strafeSide ?? 1;
    walk(c, p, dz * s, -dx * s, r.dodgeMeters / Math.max(0.05, r.dodgeSeconds));
    face();
    return true;
  }
  p.strafe = (p.strafe ?? 0) - c.dt;
  if (p.strafe <= 0) { p.strafe = r.strafeSeconds * (0.7 + 0.6 * c.random()); p.strafeSide = -side; }
  const s = p.strafeSide ?? 1;
  if (!walk(c, p, dz * s, -dx * s, kind.speed * r.strafeFactor)) p.strafeSide = -s;
  face(); p.react = "strafe";
  return false;
}

/** One person, one step: eyes, ears, then the behaviour of the role. */
function think(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1, range: number): void {
  const {t, player} = c, dx = player.x - p.x, dz = player.z - p.z, d = Math.hypot(dx, dz);
  p.fireTimer = Math.max(0, p.fireTimer - c.dt);
  p.reportTimer = Math.max(0, p.reportTimer - c.dt);
  const scent = kind.scent ? kind.scent * Math.max(0, c.weather.scentFactor ?? 1) * (1 - 0.5 * Math.min(1, Math.max(0, c.weather.noiseCover))) : 0;
  const struck = p.struck, sees = perceives(c, p, range, dx, dz, d) || (d <= scent && !(p.aboard && !p.aboardOpen && player.riding === p.aboard));
  const saw = p.seeing, rx = c.rx;
  p.struck = false; p.seeing = sees;
  // Reactions: the movement of the hunter while it stays in sight (for the search that follows a lost trail).
  if (rx && sees && saw && c.dt > 0) {
    const k = Math.max(0, Math.min(1, rx.trailSmoothing));
    p.trailX = (p.trailX ?? 0) * (1 - k) + (player.x - p.lastX) / c.dt * k;
    p.trailZ = (p.trailZ ?? 0) * (1 - k) + (player.z - p.lastZ) / c.dt * k;
  }
  if (sees) { p.seen = Math.min(c.rules.perception.reportSeconds, p.seen + c.dt); p.unseen = 0; p.lastX = player.x; p.lastZ = player.z; }
  else { p.seen = Math.max(0, p.seen - c.dt * t.forgetFactor); p.unseen += c.dt; }
  const lure=player.decoys?.find(d=>Math.hypot(d.x-p.x,d.z-p.z)<d.range);
  if(lure&&!sees&&!struck&&p.state!=="combat"){seek(c,p,lure.x,lure.z);searching(c,p,kind.speed);return;}
  const watchedLong = p.seen >= c.rules.perception.reportSeconds - EPSILON;
  // A blow tells where it came from, and is reason enough to give the alarm.
  if (struck) { p.lastX = player.x; p.lastZ = player.z; p.seen = c.rules.perception.reportSeconds; p.unseen = 0; p.reportTimer = 0; }
  if (rx) {
    // What the body shows is decided again at every step.
    delete p.react;
    if (struck) p.flinch = p.armed || kind.dog ? rx.armedFlinchSeconds : rx.flinchSeconds;
    else if ((p.flinch ?? 0) > 0) {
      // Reeling from a blow: it turns toward where it came from, and does nothing else yet.
      p.flinch = Math.max(0, (p.flinch ?? 0) - c.dt);
      if (p.flinch > 0) { p.react = "flinch"; if (d > 0.01 && (p.armed || kind.dog)) p.yaw = Math.atan2(dx, dz); return; }
    }
  }
  let body: IslesPersonV1 | null = null;
  p.lookTimer -= c.dt;
  if (p.lookTimer <= 0 && c.bodies.length) { p.lookTimer = t.lookSeconds; body = bodyInSight(c, p); }
  // A person who keeps a weapon takes it up when it has watched the hunter long enough, finds a body, or is struck.
  if (kind.provoked && !kind.minor && !p.armed && (watchedLong || body || struck)) {
    p.armed = true; p.role = "armed"; p.provoked = struck ? "struck" : "threat";
    if (body && !watchedLong && !struck) { p.lastX = body.x; p.lastZ = body.z; }
    c.events.push({type: "armed", by: p.id, provoked: p.provoked});
  }
  if (c.rules.scentV2 && smells(c, p, kind, d, sees, struck, body, c.rules.scentV2)) return;
  if (p.armed || kind.dog) gunman(c, p, p.conduct ? conductKind(kind, p.conduct) : kind, dx, dz, d, sees, struck, body, range); else civilian(c, p, kind, dx, dz, d, sees, struck, body);
}

/** Ends the reaction to the smell under way. */
function forgetScent(p: IslesPersonV1): void {
  if (p.scentAct === undefined) return;
  if (p.react === p.scentAct) delete p.react;
  delete p.scentAct; delete p.scentLeft;
}

/** The smell of the hunter on the wind (Story ISLES-FINITIONS-IA-HUD). A calm adult who smells him reacts by its role: an armed
 * one goes up the wind to look and searches there (no alarm while it sees nothing), a civilian stops, worried, facing the wind,
 * then walks away from it. A child or a minor never reacts. Sight, a blow, a body or fear end the reaction: the role takes over.
 * True when the step is taken (the role is not run). */
function smells(c: StepContext, p: IslesPersonV1, kind: IslesPeopleTypeV1, d: number, sees: boolean, struck: boolean, body: IslesPersonV1 | null,
  scent: IslesPeopleScentV2): boolean {
  if (p.scentCalm !== undefined) { p.scentCalm = Math.max(0, p.scentCalm - c.dt); if (p.scentCalm <= 0) delete p.scentCalm; }
  const role = islesPeopleScentRoleV2(scent, p.type, kind, p.armed);
  if (role === "none" || sees || struck || body || p.aboard || p.state === "combat" || p.state === "flee") { forgetScent(p); return false; }
  if (p.scentAct === undefined) {
    if ((p.state !== "idle" && p.state !== "walk") || (p.scentCalm ?? 0) > 0) return false;
    const reach = islesPeopleSmellReachV2(scent, c.player, p, c.weather.wind);
    if (!(reach > 0 && d <= reach)) return false;
    // Where the smell comes from: into the wind (the nose does not see him), straight at him in still air.
    const yaw = islesScentHeadingV2(ISLES_FAUNA_SENSES_V2, c.player, p, c.weather.wind);
    p.scentYaw = yaw; p.scentCalm = scent.memorySeconds;
    c.events.push({type: "scented", by: p.id, role});
    if (role === "investigate") {
      const far = Math.min(d, scent.investigateMeters);
      seek(c, p, p.x + Math.sin(yaw) * far, p.z + Math.cos(yaw) * far);
      p.mind = scent.investigateSeconds; p.scentAct = "investigate"; p.scentLeft = scent.investigateSeconds; p.react = "investigate";
      return false;
    }
    p.scentAct = "worry"; p.scentLeft = scent.worrySeconds;
  }
  const yaw = p.scentYaw ?? p.yaw;
  p.scentLeft = Math.max(0, (p.scentLeft ?? 0) - c.dt);
  if (p.scentAct === "investigate") {
    // It searches where the smell came from; the search of its role runs the legs.
    if (p.state !== "search" || p.scentLeft <= 0) { forgetScent(p); return false; }
    p.react = "investigate";
    return false;
  }
  if (p.scentAct === "worry") {
    p.state = "alert"; p.yaw = yaw; p.react = "worry";
    if (p.scentLeft > 0) return true;
    // Then it walks away from the smell, at a walk: worried, not in panic (no cry, no alarm).
    p.scentAct = "away"; p.scentLeft = scent.awaySeconds; p.state = "walk"; p.timer = scent.awaySeconds;
    p.goalX = p.x - Math.sin(yaw) * scent.awayMeters; p.goalZ = p.z - Math.cos(yaw) * scent.awayMeters;
  }
  if (p.state !== "walk" || p.scentLeft <= 0) { forgetScent(p); return false; }
  p.react = "away";
  stroll(c, p, c.t.wanderMeters, kind.speed * c.t.walkFactor);
  if (p.state !== "walk") { forgetScent(p); p.homeX = p.x; p.homeZ = p.z; }
  return true;
}

/** Loads the people of the cells within reach (the nearest first, a few per call), drops who is far or belongs to the other half
 * of the day, and lets the nearest missing people appear. Returns true while cells are still waiting to be computed. */
function populate(state: IslesPeopleStateV1, rules: IslesPeopleRulesV1, world: IslesPeopleWorldV1, player: IslesPeoplePlayerV1, clock: IslesPeopleClockV1, t: IslesPeopleTuningV1): boolean {
  const pop = rules.population, size = pop.cellMeters, reach = Math.ceil(pop.activeRadius / size), pcx = Math.floor(player.x / size), pcz = Math.floor(player.z / size);
  const period: IslesPeoplePeriodV1 = islesPeopleDayV1(clock.hour, t) ? "day" : "night";
  if (state.period !== period) { state.period = period; state.cells = {}; }
  const cells: Record<string, IslesPeopleGroupV1[]> = {}, missing: {key: string; cx: number; cz: number; gap: number}[] = [];
  for (let cz = pcz - reach; cz <= pcz + reach; cz++) for (let cx = pcx - reach; cx <= pcx + reach; cx++) {
    const gapX = Math.max(cx * size - player.x, 0, player.x - (cx + 1) * size), gapZ = Math.max(cz * size - player.z, 0, player.z - (cz + 1) * size);
    const gap = Math.hypot(gapX, gapZ), key = cx + ":" + cz;
    if (gap > pop.activeRadius) continue;
    if (state.cells[key]) cells[key] = state.cells[key]; else missing.push({key, cx, cz, gap});
  }
  missing.sort((a, b) => a.gap - b.gap || (a.key < b.key ? -1 : 1));
  for (const {key, cx, cz} of missing.slice(0, Math.max(1, t.cellsPerScan))) cells[key] = islesPeopleCellV1(rules, world, cx, cz, state.seed, clock);
  state.cells = cells;
  const expired = (id: string) => state.minutes - (state.killed[id] ?? -Infinity) >= pop.respawnMinutes;
  const busy = (p: IslesPersonV1) => p.state === "alert" || p.state === "combat" || p.state === "flee" || p.state === "search";
  state.people = state.people.filter(p => {
    const d = Math.hypot(p.x - player.x, p.z - player.z);
    if (d > pop.despawnRadius || (p.dead && !p.responder && expired(p.id))) return false;
    // The day shift leaves at nightfall (and the night shift at dawn) once the hunter is not close.
    return !(p.period !== null && p.period !== period && !p.dead && !busy(p) && d > t.spawnClearMeters);
  });
  const present = new Set(state.people.map(p => p.id)), held = new Set<string>();
  const wanted: {id: string; d: number; group: IslesPeopleGroupV1; index: number}[] = [];
  for (const groups of Object.values(cells)) for (const group of groups) group.members.forEach((member, index) => {
    const id = group.key + ":" + index, d = Math.hypot(member.x - player.x, member.z - player.z);
    if (present.has(id) || d > pop.activeRadius) return;
    // A killed person is replaced after twenty minutes, and never under the eyes of the hunter.
    if (id in state.killed && (!expired(id) || d < t.respawnClearMeters)) { held.add(id); return; }
    if (state.settled && d < t.spawnClearMeters) return;
    wanted.push({id, d, group, index});
  });
  wanted.sort((a, b) => a.d - b.d || (a.id < b.id ? -1 : 1));
  let living = state.people.filter(p => !p.aboard).length;
  for (const {id, group, index} of wanted) {
    if (living++ >= pop.maxActive) break;
    state.people.push(makePerson(rules, id, group.key, group.type, group.members[index], hashInt(group.cellX, group.cellZ, group.index * 2 + (group.period === "day" ? 0 : 1), index) / 4294967296 * Math.PI * 2,
      index % 2 ? 1 : -1, {period: group.period}));
  }
  const killed: Record<string, number> = {};
  for (const [id, at] of Object.entries(state.killed)) if (!expired(id) || held.has(id) || present.has(id)) killed[id] = at;
  state.killed = killed;
  const more = missing.length > Math.max(1, t.cellsPerScan);
  if (!more) state.settled = true;
  return more;
}

/** Sends the reinforcements of one alert level: the service forced on the alert (the army on a closed island), else the one of
 * the island the alert is on (none at sea or for "aucun").
 * They appear 60 to 90 m from the last known point, out of the hunter's sight when such a tile is found, and converge on it. */
function reinforce(c: StepContext, state: IslesPeopleStateV1, world: IslesPeopleWorldV1, level: number): void {
  const {t, rules, player, alert} = c, tile = c.map.tileMeters;
  const place = world.placeAt(alert.x, alert.z) ?? world.placeAt(player.x, player.z);
  const service = alert.service ?? (place ? rules.islands[place.islandId]?.responder ?? "" : "");
  let count = 0;
  for (const [type, n] of Object.entries(rules.alert.responders[service]?.[String(level)] ?? {})) {
    if (!rules.types[type]) continue;
    for (let i = 0; i < n; i++) {
      let spot: {x: number; y: number; z: number} | null = null, best = -1;
      for (let tries = 0; tries < t.responderTries; tries++) {
        const angle = c.random() * Math.PI * 2, far = t.responderMin + c.random() * (t.responderMax - t.responderMin);
        const tx = Math.floor((alert.x + Math.sin(angle) * far) / tile), tz = Math.floor((alert.z + Math.cos(angle) * far) / tile);
        if (!stands(c.map, tx, tz)) continue;
        const at = {x: (tx + 0.5) * tile, y: heightAtV1(c.map, tx, tz), z: (tz + 0.5) * tile}, d = Math.hypot(at.x - player.x, at.z - player.z);
        if (!clearView(c.map, t.shrubCover, player.x, player.y + t.eyeHeight, player.z, at.x, at.y + t.targetHeight, at.z)) { spot = at; break; }
        // No hidden tile yet: keep the one furthest from the hunter.
        if (d > best) { best = d; spot = at; }
      }
      if (!spot) continue;
      if (state.people.filter(p => !p.aboard).length >= rules.population.maxActive) {
        // The crowd makes room: the person of a cell furthest from the hunter goes.
        let out = -1, outD = -1;
        state.people.forEach((p, index) => { const d = Math.hypot(p.x - player.x, p.z - player.z); if (!p.responder && !p.aboard && d > outD) { out = index; outD = d; } });
        if (out < 0) continue;
        state.people.splice(out, 1);
      }
      const id = "r" + state.nextId++;
      const person = makePerson(rules, id, "r" + level, type, spot, Math.atan2(alert.x - spot.x, alert.z - spot.z), state.nextId % 2 ? 1 : -1, {responder: true});
      seek(c, person, alert.x, alert.z);
      state.people.push(person);
      count++;
    }
  }
  if (count > 0) c.events.push({type: "reinforcements", service, level, count});
}

/** Seats of a vehicle for one half of the day: the driver at the front (none on a cable car), then passengers in rows of two
 * toward the back. The line may change the driver and the passengers of its kind. Each type of the table gives 0 to its number of
 * passengers, drawn from the id of the vehicle, the seed and the half of the day. Pure and deterministic. */
export function islesCrewOfV1(rules: IslesPeopleRulesV1, vehicle: IslesPeopleVehicleV1, seed: number, period: IslesPeoplePeriodV1): IslesCrewSeatV1[] {
  const kind = rules.crews?.kinds[vehicle.kind], line = rules.crews?.lines?.[vehicle.lineId];
  if (!kind && !line) return [];
  const driver = line && line.driver !== undefined ? line.driver : kind?.driver ?? null;
  const table = (line?.[period] ?? kind?.[period]) ?? {};
  let code = 0;
  for (let i = 0; i < vehicle.id.length; i++) code = Math.imul(code, 31) + vehicle.id.charCodeAt(i) | 0;
  const types: string[] = [];
  Object.keys(table).sort().forEach((type, k) => {
    if (!rules.types[type]) return;
    const n = Math.floor(hashInt(code, seed, k * 2 + (period === "day" ? 0 : 1), 977) / 4294967296 * (table[type] + 1));
    for (let i = 0; i < n; i++) types.push(type);
  });
  const half = vehicle.length / 2, side = vehicle.width / 4, room = Math.max(0.5, vehicle.length - 2.5), seats: IslesCrewSeatV1[] = [];
  if (driver && rules.types[driver]) seats.push({index: 0, type: driver, driver: true, along: Math.max(0, half - 1.2), across: -side});
  types.forEach((type, i) => {
    const row = Math.floor(i / 2);
    seats.push({index: seats.length, type, driver: false, along: half - 2.2 - (row * 1.2) % room, across: i % 2 ? side : -side});
  });
  return seats;
}

/** Puts on board the crews of the vehicles near the hunter, keeps those on board in their seats, and lets those whose vehicle
 * went away go. A person killed on board comes back with the vehicle after `respawnMinutes`, like the people of a cell. */
function board(state: IslesPeopleStateV1, rules: IslesPeopleRulesV1, vehicles: IslesPeopleVehicleV1[], player: IslesPeoplePlayerV1, period: IslesPeoplePeriodV1): void {
  const crews = rules.crews;
  if (!crews) return;
  const near = new Map<string, IslesPeopleVehicleV1>();
  for (const v of vehicles) if (Math.hypot(v.x - player.x, v.z - player.z) <= crews.radiusMeters) near.set(v.id, v);
  const place = (p: IslesPersonV1, v: IslesPeopleVehicleV1) => {
    const sin = Math.sin(v.yaw), cos = Math.cos(v.yaw);
    // Inside a closed vehicle, on its floor; on an open one, on the deck the hunter walks on (islesVehicleDeckV1).
    p.x = v.x + p.seatAlong * sin + p.seatAcross * cos; p.z = v.z + p.seatAlong * cos - p.seatAcross * sin; p.y = p.aboardOpen ? v.y + v.height : v.y;
    p.homeX = p.x; p.homeZ = p.z;
    // Calm, a person looks the way the vehicle goes; on its guard, where it last saw the hunter.
    if (p.state === "idle" || p.state === "walk") p.yaw = v.yaw;
  };
  state.people = state.people.filter(p => {
    if (!p.aboard) return true;
    const v = near.get(p.aboard);
    if (!v || !p.id.startsWith("v:" + v.id + ":" + period[0] + ":")) return false;
    place(p, v);
    return true;
  });
  const present = new Set(state.people.map(p => p.id));
  let aboard = state.people.filter(p => p.aboard).length;
  const expired = (id: string) => state.minutes - (state.killed[id] ?? -Infinity) >= rules.population.respawnMinutes;
  const order = [...near.values()].sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z) || (a.id < b.id ? -1 : 1));
  for (const v of order) for (const seat of islesCrewOfV1(rules, v, state.seed, period)) {
    const id = "v:" + v.id + ":" + period[0] + ":" + seat.index;
    if (present.has(id) || (id in state.killed && !expired(id))) continue;
    if (aboard >= crews.maxAboard) return;
    const person = makePerson(rules, id, "v:" + v.id, seat.type, {x: v.x, y: v.y, z: v.z}, v.yaw, seat.index % 2 ? 1 : -1,
      {aboard: v.id, seatAlong: seat.along, seatAcross: seat.across, driver: seat.driver, aboardOpen: !!(rules.crews?.lines?.[v.lineId]?.open ?? rules.crews?.kinds[v.kind]?.open)});
    place(person, v);
    state.people.push(person);
    aboard++;
  }
}

/** One step of the people around the hunter. The cells within 150 m are peopled (the nearest first, 36 people at most),
 * who is beyond 220 m is forgotten; civilians stroll, panic and give the alarm, armed people patrol, report, fire, pursue and search;
 * the alert rises on reports and faults, brings the reinforcements of the island's service at each level, and falls back
 * one level every `decaySeconds` while nobody sees the hunter and it is outside the search radius, or cloaked and still.
 * The given state is left untouched. */
export function stepIslesPeopleV1(state: IslesPeopleStateV1, rules: IslesPeopleRulesV1, world: IslesPeopleWorldV1, player: IslesPeoplePlayerV1,
  clock: IslesPeopleClockV1, weather: IslesPeopleWeatherV1, dt: number, vehicles?: IslesPeopleVehicleV1[]): {state: IslesPeopleStateV1; events: IslesPeopleEventV1[]} {
  const t = tuningOf(rules), pop = rules.population, seconds = Math.min(0.25, Math.max(0, Number.isFinite(dt) ? dt : 0));
  const next: IslesPeopleStateV1 = {...state, alert: {...state.alert}, people: state.people.map(person => ({...person,
    ...(person.riteInvestigateV268 ? {riteInvestigateV268: {...person.riteInvestigateV268}} : {})}))};
  // Game time: the clock may come without a day, so a step back is read as midnight passing.
  const now = ((clock.day ?? 0) * 24 + clock.hour) * 60;
  let elapsed = next.lastClock === null ? 0 : now - next.lastClock;
  if (elapsed < 0) elapsed += 1440 * Math.ceil(-elapsed / 1440);
  next.minutes += elapsed; next.lastClock = now;

  const size = pop.cellMeters, cell = Math.floor(player.x / size) + ":" + Math.floor(player.z / size);
  next.scanTimer -= seconds;
  if (next.scanTimer <= 0 || cell !== next.scanCell) { next.scanCell = cell; next.scanTimer = populate(next, rules, world, player, clock, t) ? 0 : t.scanSeconds; }
  // The crews follow their vehicles at every step (the vehicles move faster than the cells are looked at).
  if (vehicles) board(next, rules, vehicles, player, islesPeopleDayV1(clock.hour, t) ? "day" : "night");

  const holder = {rng: next.rng}, events: IslesPeopleEventV1[] = [], alert = next.alert;
  const heard = Math.min(Math.max(0, player.noise ?? 0), rules.perception.hearPlasma) * (1 - Math.min(1, Math.max(0, weather.noiseCover)));
  // Clock of the state, and the cries of fear still heard (reactions only).
  const rx = rules.reactionsV1 ?? null, stepNow = (state.seconds ?? 0) + seconds;
  next.seconds = stepNow;
  const shouts = rx ? (state.shoutsV1 ?? []).map(shout => ({...shout, ttl: shout.ttl - seconds})).filter(shout => shout.ttl > 0) : [];
  const context: StepContext = {t, rules, map: world.map, player, weather, dt: seconds, day: islesPeopleDayV1(clock.hour, t), heard, random: () => draw(holder), events, alert,
    bodies: next.people.filter(person => person.dead && !person.dissolved).sort((a, b) => a.serial - b.serial), panic: 0, living: next.people.filter(person => !person.dead),
    rx, now: stepNow, shouts, civils: rules.civilsV1 ?? null, seed: state.seed};
  alert.hold = Math.max(0, alert.hold - seconds);
  let watched = false;
  for (const person of next.people) {
    if (person.dead) continue;
    if((person.restrainedForV268??0)>0){person.restrainedForV268=Math.max(0,person.restrainedForV268!-seconds);person.seeing=false;continue;}
    const kind = rules.types[person.type];
    if (!kind || Math.hypot(person.x - player.x, person.z - player.z) > t.liveRadius) { person.seeing = false; continue; }
    const ally=visibleIslesCompanionTargetV268({...person,facing:person.yaw},player,player.supportTargetsV268,(a,b)=>clearView(world.map,t.shrubCover,a.x,a.y,a.z,b.x,b.y,b.z));
    const activeContext=ally?{...context,targetId:ally.id,player:{...player,...ally,cloaked:!!ally.cloaked,riding:null}}:context;
    const sight=islesPeopleSightV1(rules,kind,clock,weather,activeContext.player);
    if(person.riteInvestigateV268){const intent=person.riteInvestigateV268;intent.remaining-=seconds;if(intent.remaining<=0)delete person.riteInvestigateV268;
      else {
        if(!perceives(activeContext,person,sight,activeContext.player.x-person.x,activeContext.player.z-person.z,Math.hypot(activeContext.player.x-person.x,activeContext.player.z-person.z))){person.state="search";person.seeing=false;person.goalX=intent.x;person.goalZ=intent.z;person.mind=intent.remaining;
          const toX=intent.x-person.x,toZ=intent.z-person.z,length=Math.hypot(toX,toZ);if(length>1)walk(context,person,toX/length,toZ/length,kind.speed*t.searchFactor);continue;}}}
    think(activeContext, person, kind, sight);
    if(ally)context.panic=activeContext.panic;
    if (person.seeing) watched = true;
  }
  if (context.panic > 0) events.push({type: "panic", count: context.panic});
  if (rx) next.shoutsV1 = shouts;

  // Reinforcements of every level reached since the last step (a fault raises the alert between two steps).
  while (alert.reinforced < alert.level) { alert.reinforced++; reinforce(context, next, world, alert.reinforced); }
  if (alert.level > 0) {
    if (watched) alert.quiet = 0;
    else if (alert.level >= (rules.alert.sticky ?? Infinity)) alert.quiet = 0;
    else if (Math.hypot(player.x - alert.x, player.z - alert.z) > alert.searchRadius || (player.cloaked && !player.moving)) {
      alert.quiet += seconds;
      if (alert.quiet >= rules.alert.decaySeconds - EPSILON) {
        setLevel(rules, alert, alert.level - 1); alert.quiet = 0;
        if (alert.level === 0) events.push({type: "lost"});
      }
    }
  }
  // The alert is over: the reinforcements walk back and are gone once far enough.
  if (alert.level === 0) next.people = next.people.filter(person => !(person.responder && !person.dead && Math.hypot(person.x - player.x, person.z - player.z) > t.standDownMeters));
  next.rng = holder.rng;
  return {state: next, events};
}

/** Wounds a person. Killing an armed one gives the honour of its type (× 1.25 with the blade, × 1.2 when nobody saw the hunter,
 * rounded to the nearest whole); killing an unarmed one is a fault: `honor` is `code.faultHonor` and the alert rises by `code.faultAlert`
 * (its reinforcements come with the next step). A wounded civilian flees and gives the alarm, a wounded armed person engages.
 * `context.unseen` defaults to "no living person other than the victim sees the hunter". Unknown or already dead: nothing changes. */
export function damageIslesPeopleV1(state: IslesPeopleStateV1, rules: IslesPeopleRulesV1, personId: string, amount: number, context: {unseen?: boolean; blade?: boolean} = {}):
  {state: IslesPeopleStateV1; killed: boolean; honor: number; fault: boolean; type: string | null; label: string | null} {
  const target = state.people.find(person => person.id === personId);
  if (!target || target.dead) return {state, killed: false, honor: 0, fault: false, type: target?.type ?? null, label: target?.label ?? null};
  // A minor or a child is never wounded, whatever reaches it.
  if (rules.types[target.type]?.minor || islesPeopleChildV1(rules, target.type)) return {state, killed: false, honor: 0, fault: false, type: target.type, label: target.label};
  // Second pass: a body behind cover takes only part of a ranged blow.
  const taken = rules.reactionsV2 ? Math.max(0, amount) * islesCoverDamageFactorV2(target.react, rules.reactionsV2.coverDamage, context.blade) : amount;
  const t = tuningOf(rules), health = Math.max(0, target.health - Math.max(0, taken)), killed = health <= 0;
  if (!killed) {
    const hit: IslesPersonV1 = {...target, health, struck: true};
    return {state: {...state, people: state.people.map(person => person === target ? hit : person)}, killed, honor: 0, fault: false, type: target.type, label: target.label};
  }
  const body: IslesPersonV1 = {...target, health, dead: true, state: "dead", seeing: false, struck: false, serial: state.deaths + 1, diedAt: state.seconds ?? 0};
  const next: IslesPeopleStateV1 = {...state, deaths: state.deaths + 1, people: state.people.map(person => person === target ? body : person),
    killed: target.responder ? state.killed : {...state.killed, [personId]: state.minutes}};
  if (rules.types[target.type]?.dog) return {state: next, killed, honor: rules.code.dogHonor ?? 0, fault: false, type: target.type, label: target.label};
  if (!target.armed) {
    const alert = {...state.alert, x: target.x, z: target.z, quiet: 0, hold: t.raiseSeconds};
    setLevel(rules, alert, alert.level + rules.code.faultAlert);
    return {state: {...next, alert}, killed, honor: rules.code.faultHonor, fault: true, type: target.type, label: target.label};
  }
  const unseen = context.unseen ?? !state.people.some(person => person !== target && !person.dead && person.seeing);
  // Struck first by the hunter, a person who only kept a weapon took it up in defence: no honour in that kill.
  const base = target.provoked === "struck" ? rules.code.provokedStruckHonor ?? 0 : rules.types[target.type]?.honor ?? 0;
  const honor = Math.round(base * (context.blade ? t.bladeFactor : 1) * (unseen ? t.unseenFactor : 1) + EPSILON);
  return {state: next, killed, honor, fault: false, type: target.type, label: target.label};
}

/** What the drivers on board make their vehicles do during this step, by vehicle id. A frightened driver (`flee`) speeds away;
 * a driver who fights, searches or watches the hunter (`combat`, `search`, `alert`) or lies dead at the wheel stops the vehicle.
 * A calm driver, and a vehicle without a driver, follow the timetable. */
export function islesDriverReactionsV1(state: IslesPeopleStateV1): Record<string, IslesDriverReactionV1> {
  const out: Record<string, IslesDriverReactionV1> = {};
  for (const p of state.people) {
    if (!p.aboard || !p.driver) continue;
    if (p.dead) out[p.aboard] = "stop";
    else if (p.state === "flee") out[p.aboard] = "flee";
    else if (p.state === "combat" || p.state === "search" || p.state === "alert") out[p.aboard] = "stop";
  }
  return out;
}

/** A person killed by another hunter of the room (islesRealtimeV1): dead here too, without honour, fault nor alarm, and
 * remembered so that it does not come back before its time. Unknown here (out of reach): only remembered. Pure. */
export function islesPeopleRemoteDeathV1(state: IslesPeopleStateV1, id: string): IslesPeopleStateV1 {
  if (state.people.some(p => p.id === id && p.dead)) return state;
  const deaths = state.deaths + 1;
  return {...state, deaths, killed: {...state.killed, [id]: state.minutes},
    people: state.people.map(p => p.id === id ? {...p, dead: true, state: "dead", health: 0, serial: deaths, seeing: false} : p)};
}

/** Puts a named person (the target of a mission) on the nearest ground one can stand on around a point, once: nothing is
 * done when a person of that id is already there, alive or dead. It belongs to no cell and no half of the day, so it stays
 * until the hunter goes far away (and comes back with him), like the people of the cells. Pure. */
export function islesPeopleSpawnNamedV1(state: IslesPeopleStateV1, rules: IslesPeopleRulesV1, world: IslesPeopleWorldV1,
  named: {id: string; type: string; x: number; z: number}): IslesPeopleStateV1 {
  if (!rules.types[named.type] || state.people.some(p => p.id === named.id)) return state;
  const map = world.map, tile = map.tileMeters, cx = Math.floor(named.x / tile), cz = Math.floor(named.z / tile);
  for (let ring = 0; ring <= 40; ring++) for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring || !stands(map, cx + dx, cz + dz)) continue;
    const at = {x: (cx + dx + 0.5) * tile, y: heightAtV1(map, cx + dx, cz + dz), z: (cz + dz + 0.5) * tile};
    return {...state, people: [...state.people, makePerson(rules, named.id, "named", named.type, at, 0, 1)]};
  }
  return state;
}

/** The population of some zones changed (an event starts or ends): their calm people leave and the cells are peopled again
 * at the next scan with the new tables. People who fight, search, flee or watch the hunter stay until they calm down; the
 * dead, the reinforcements and the crews of vehicles stay; the record of the killed is kept. Pure. */
export function islesPeopleRepopulateZonesV1(state: IslesPeopleStateV1, zones: Iterable<string>): IslesPeopleStateV1 {
  const touched = new Set(zones), groups = new Set<string>();
  for (const list of Object.values(state.cells)) for (const group of list) if (group.zone !== null && touched.has(group.zone)) groups.add(group.key);
  const calm = (p: IslesPersonV1) => p.state === "idle" || p.state === "walk";
  return {...state, cells: {}, scanTimer: 0,
    people: state.people.filter(p => p.dead || p.responder || p.aboard || !groups.has(p.group) || !calm(p))};
}

/** People for the renderer, the map and the thermal view. */
/** `options.poses` adds the body pose of each person (islesActorPoseV1); `options.rules` marks the minors. */
/** Lot AD: the state with the body `id` dissolved (Wolf's liquid): it leaves the view of the world and the bodies people
 * notice. Only a dead person can be dissolved; anyone else, or an unknown id, returns the state unchanged. Pure. */
export function islesPeopleDissolveBodyV1<S extends Pick<IslesPeopleStateV1, "people">>(state: S, id: string): S {
  const body = state.people.find(person => person.id === id);
  if (!body || !body.dead || body.dissolved) return state;
  return {...state, people: state.people.map(person => person === body ? {...person, dissolved: true} : person)};
}

export function islesPeopleViewV1(state: IslesPeopleStateV1, options: {poses?: boolean; rules?: Pick<IslesPeopleRulesV1, "types">} = {}): IslesPeopleViewV1[] {
  const now = state.seconds ?? 0;
  return state.people.filter(p => !p.dissolved).map(p => ({id: p.id, type: p.type, label: p.label, model: p.model, armed: p.armed, x: p.x, y: p.y, z: p.z, yaw: p.yaw,
    state: p.state, dead: p.dead, health01: p.maxHealth > 0 ? Math.max(0, Math.min(1, p.health / p.maxHealth)) : 0, seeing: p.seeing, aboard: p.aboard,
    ...(options.poses ? {pose: islesPeopleScentPoseV2(islesPersonPoseV1({state: p.state, armed: p.armed, dead: p.dead, react: p.react, flinch: p.flinch, look: p.look,
      shotAgo: p.shotAt === undefined ? undefined : now - p.shotAt, diedAgo: p.diedAt === undefined ? undefined : now - p.diedAt}), p.scentAct ? p.react : undefined)} : {}),
    ...(options.rules?.types[p.type]?.minor ? {minor: true} : {}), ...(p.scentAct ? {scent: p.scentAct} : {})}));
}

/** The alert for the HUD and the map: its level, the last known point of the hunter and the radius searched around it. */
export function islesPeopleAlertV1(state: IslesPeopleStateV1): {level: number; x: number; z: number; searchRadius: number} {
  const {level, x, z, searchRadius} = state.alert;
  return {level, x, z, searchRadius};
}

/** The hunter is back alive at a lair: every mark of the alert is cleared, level 5 included. */
export function islesPeopleClearAlertV1(state: IslesPeopleStateV1, rules: IslesPeopleRulesV1): IslesPeopleStateV1 {
  const alert = {...state.alert, quiet: 0, hold: 0};
  setLevel(rules, alert, 0);
  alert.reinforced = 0;
  return {...state, alert};
}

/** The hunter died: the alert falls to 0, except from the level of `respawn.from` on, where it comes back at `respawn.to`. */
export function islesPeopleAfterDeathV1(state: IslesPeopleStateV1, rules: IslesPeopleRulesV1): IslesPeopleStateV1 {
  const back = rules.alert.respawn && state.alert.level >= rules.alert.respawn.from ? rules.alert.respawn.to : 0;
  const alert = {...state.alert, quiet: 0, hold: 0};
  setLevel(rules, alert, back);
  alert.reinforced = Math.min(alert.reinforced, back);
  delete alert.service;
  return {...state, alert};
}

/** Who answers the alerts while the hunter is where he is: `service` forces it (the army, on an island closed by the cordon),
 * even before any alert; without it, a forced service is dropped once the alert is back to 0 (the island's own service again). */
export function islesPeopleForceServiceV1(state: IslesPeopleStateV1, service?: string): IslesPeopleStateV1 {
  if (service) return state.alert.service === service ? state : {...state, alert: {...state.alert, service}};
  if (state.alert.level > 0 || state.alert.service === undefined) return state;
  const alert = {...state.alert};
  delete alert.service;
  return {...state, alert};
}

/** The hunter entered a restricted zone (the quarantine wall, a military zone, Ironhook): the alert rises at once
 * to at least its level, centred where he crossed, even without a witness. */
export function islesPeopleTrespassV1(state: IslesPeopleStateV1, rules: IslesPeopleRulesV1, level: number, x: number, z: number,
  service?: string): IslesPeopleStateV1 {
  // `service`: who answers from now on (the cordon of ARGOS sends the army), even when the alert is already that high.
  if (state.alert.level >= level) return service && state.alert.service !== service ? {...state, alert: {...state.alert, service}} : state;
  const alert = {...state.alert, x, z, quiet: 0, ...(service ? {service} : {})};
  setLevel(rules, alert, level);
  return {...state, alert};
}

