/** The Isles V2 · second pass on the AI of the archipelago (Story ISLES-IA-ANIM-2): cover that takes part of the damage, the
 * sectors of a team that searches together, the senses of the animals (the steps of the hunter heard, his smell carried by the
 * wind, the trail he leaves), and the telegraph of a boss (a ring on the ground and a synthesized rising tone).
 * Pure and deterministic; tuning in app/game/data/islesActorMotionV2.json. The behaviours are only switched on when the rules
 * carry `reactionsV2` (people) or `sensesV2` (fauna), so older rules and states behave exactly as before. */
import motionJson from "../data/islesActorMotionV2.json";
import {islesLookHashV1} from "./islesLivingLookV1";
import {islesPeopleWithReactionsV1, type IslesPeopleReactionsV1} from "./islesPeopleTacticsV1";
import type {IslesBodyPoseV1} from "./islesActorPoseV1";

/** Share of a ranged blow that still reaches a person, by what its body is doing (`react`): crouched behind cover, peeking
 * out of it, running to it. A blade at arm's length is never stopped by cover. */
export interface IslesCoverDamageV2 { hide: number; peek: number; cover: number }

/** Several armed people searching around the same point share the ground: each takes its own sector. */
export interface IslesTeamSearchV2 {
  /** Searchers whose last known points are this close search together. */
  meters: number;
  /** At most this many sectors. */
  max: number;
}

/** Numbers of the second pass for the humans (`people` of islesActorMotionV2.json). */
export interface IslesPeopleReactionsV2 { coverDamage: IslesCoverDamageV2; teamSearch: IslesTeamSearchV2 }

/** Numbers of the senses of the animals (`fauna` of islesActorMotionV2.json). */
export interface IslesFaunaSensesV2 {
  /** A moving hunter's steps are heard within this many metres (times `stepsCloakedFactor` when cloaked). */
  stepsMeters: number; stepsCloakedFactor: number;
  /** Smell: metres with no wind; times `smellUpwindFactor` when the wind blows from the hunter to the animal, down to
   * `smellDownwindFactor` when it blows the other way. The cloak hides the body, not its smell, when `smellCloaked`. */
  smellMeters: number; smellUpwindFactor: number; smellDownwindFactor: number; smellCloaked: boolean;
  /** The trail of the hunter: a point every `trailEveryMeters`, kept `trailSeconds`, at most `trailPoints`. */
  trailEveryMeters: number; trailSeconds: number; trailPoints: number;
  /** An animal that comes within `trackMeters` of a fresh point picks up the trail: a predator follows it for
   * `trackFollowSeconds`, a prey takes fright. It first sniffs for `sniffSeconds`. */
  trackMeters: number; trackFollowSeconds: number; sniffSeconds: number;
  /** How the wind of the world, its gusts and the weather shape the smell (absent: a unit wind vector acts in full). */
  wind?: IslesScentWindTuningV2;
  /** The readable reaction to the smell (freeze, sniff, then flee, approach or stand); absent: the sniff of the second pass. */
  scentReaction?: IslesScentReactionTuningV2;
}

/** What an animal does once it has sniffed the hunter's smell: run (the flight of its temper), work up the wind toward the
 * smell, or stand its ground facing it. */
export type IslesScentOutcomeV2 = "flee" | "approach" | "stand";

/** Channels of the body pose a phase of the reaction sets (absent: the pose of the state is kept); `strideFactor` slows the
 * legs of a walking phase. */
export interface IslesScentPoseV2 { lean?: number; crouch?: number; tilt?: number; ears?: number; look?: number; strideFactor?: number }

/** The readable reaction to the smell (`fauna.scentReaction` of islesActorMotionV2.json, Story ISLES-IA-ANIM-V3). */
export interface IslesScentReactionTuningV2 {
  /** Stopped dead, head up, ears pricked, for the first `freezeSeconds` of the `sniffSeconds` of sniffing. */
  freezeSeconds: number; sniffSeconds: number;
  /** The nose pumping the air: a nod of `bobLean` radians, `bobHz` times a second. */
  bobHz: number; bobLean: number;
  /** Outcome by temper, then by species (the species wins). */
  outcome: Record<string, string>; species: Record<string, string>;
  approachSeconds: number; approachFactor: number; standSeconds: number;
  /** Seconds an animal remembers the smell once its flight reached safety, or its approach or stand ran out: meanwhile the
   * smell no longer stops it to sniff, so a prey at a safe distance does not sniff and run again in a loop (absent: no memory). */
  memorySeconds?: number;
  /** Line of the journal by what the animal does (`{animal}`: the name of its species); absent: the line of the second pass. */
  notes?: Partial<Record<IslesScentNoteOutcomeV2, string>>;
  poses: Record<string, IslesScentPoseV2>;
}

/** What the journal says the animal does once it caught the smell: the outcome of its temper, or `watch` for a prey already
 * beyond the distance it would run from (it stays on its guard, it does not run). */
export type IslesScentNoteOutcomeV2 = IslesScentOutcomeV2 | "watch";

/** Smell and the wind of the world (`fauna.wind` of islesActorMotionV2.json). */
export interface IslesScentWindTuningV2 {
  /** Below this speed (m/s) the smell spreads round; the wind acts in full from `fullSpeed`. */
  calmSpeed: number; fullSpeed: number;
  /** Reach factor across the wind (between the downwind and upwind factors). */
  crosswindFactor: number;
  /** Gusts: world time cut in slots of `gustSeconds`, a share `gustChance` of them carry a gust that rises and falls, the wind
   * `gustSpeedFactor` times harder at its peak, the smell carried `gustReach` times farther downwind. */
  gustSeconds: number; gustChance: number; gustSpeedFactor: number; gustReach: number;
  /** Smell washed (rain) or sharpened (heat) by weather type; 1 when absent. */
  weather: Record<string, number>;
  /** Least seconds between two notes "the wind carries your smell". */
  noteSeconds: number;
}

/** The air an animal smells in: where the wind blows (unit vector, or zero in still air), how hard (m/s; absent: in full),
 * the gust multiplier on its speed (1: none) and the weather type. */
export interface IslesScentAirV2 { x: number; z: number; speed?: number; gust?: number; weather?: string }

/** Ring and tone of the telegraph of a boss (`telegraph` of islesActorMotionV2.json). */
export interface IslesBossTelegraphTuningV2 {
  ringColor: string; ringRadius: number; ringGrow: number; ringOpacity: number;
  sound: {frequency: number; endFrequency: number; duration: number; gain: number; filterFrequency: number; noiseGain: number; maxMeters: number};
}

/** How an adult reacts to the smell of the hunter carried by the wind: an armed person (hunter, guard, police) investigates,
 * a civilian worries then walks away; `none`: no reaction. */
export type IslesPeopleScentRoleV2 = "investigate" | "worry" | "none";

/** The smell of the hunter reaching people (`people.scent` of islesActorMotionV2.json, Story ISLES-FINITIONS-IA-HUD). The wind,
 * gusts and weather are those of the fauna (`fauna.wind`); only the reach of a human nose differs. */
export interface IslesPeopleScentV2 {
  smellMeters: number;
  /** Role by whether the person carries a weapon now, then by type (the type wins). */
  roles: {armed: string; civil: string}; types: Record<string, string>;
  investigateMeters: number; investigateSeconds: number;
  worrySeconds: number; awayMeters: number; awaySeconds: number;
  memorySeconds: number; noteSeconds: number;
  notes: Partial<Record<Exclude<IslesPeopleScentRoleV2, "none">, string>>;
  poses: Record<string, IslesScentPoseV2 & {guard?: number}>;
}

export const ISLES_PEOPLE_REACTIONS_V2: IslesPeopleReactionsV2 = motionJson.people;
export const ISLES_PEOPLE_SCENT_V2: IslesPeopleScentV2 = motionJson.people.scent;
export const ISLES_FAUNA_SENSES_V2: IslesFaunaSensesV2 = motionJson.fauna;
export const ISLES_BOSS_TELEGRAPH_V2: IslesBossTelegraphTuningV2 = motionJson.telegraph;

/** Rules of the people with the reactions of both passes switched on. The rules are not changed. */
export function islesPeopleWithReactionsV2<T extends object>(rules: T, reactions?: IslesPeopleReactionsV1, second: IslesPeopleReactionsV2 = ISLES_PEOPLE_REACTIONS_V2):
  T & {reactionsV1: IslesPeopleReactionsV1; reactionsV2: IslesPeopleReactionsV2} {
  return {...islesPeopleWithReactionsV1(rules, reactions), reactionsV2: second};
}

/** Rules of the people with their reaction to the smell switched on (free hunt). The rules are not changed. */
export function islesPeopleWithScentV2<T extends object>(rules: T, scent: IslesPeopleScentV2 = ISLES_PEOPLE_SCENT_V2): T & {scentV2: IslesPeopleScentV2} {
  return {...rules, scentV2: scent};
}

/** The reaction of a person of `type` to the smell. A child or a minor never reacts: it is never drawn into the hunt (rule
 * of the code, not of the data). Otherwise the role of its type, else of whether it carries a weapon now. */
export function islesPeopleScentRoleV2(scent: IslesPeopleScentV2, type: string, kind: {child?: boolean; minor?: boolean} | undefined, armed: boolean): IslesPeopleScentRoleV2 {
  if (!kind || kind.child || kind.minor) return "none";
  const role = scent.types[type] ?? (armed ? scent.roles.armed : scent.roles.civil);
  return role === "investigate" || role === "worry" ? role : "none";
}

/** Reach of the smell of the hunter for a person at `nose`: the reach of the fauna with the human `smellMeters`. */
export function islesPeopleSmellReachV2(scent: IslesPeopleScentV2, hunter: {x: number; z: number; cloaked: boolean}, nose: {x: number; z: number},
  wind?: IslesScentAirV2 | null, senses: IslesFaunaSensesV2 = ISLES_FAUNA_SENSES_V2): number {
  return islesFaunaSmellReachV2({...senses, smellMeters: scent.smellMeters}, hunter, nose, wind);
}

/** The line of the journal for a person who caught the smell (`{person}`: the name of its type). Pure. */
export function islesPeopleScentNoteV2(scent: IslesPeopleScentV2 | undefined, person: string, role: IslesPeopleScentRoleV2): string | null {
  const line = role === "none" ? undefined : scent?.notes[role];
  return line ? line.split("{person}").join(person) : null;
}

/** The pose of a person reacting to the smell (`react` investigate, worry or away): the channels of the reaction over the pose
 * of its state. Returns the base pose itself for any other reaction. Pure. */
export function islesPeopleScentPoseV2(base: IslesBodyPoseV1, react: string | undefined, scent: IslesPeopleScentV2 | undefined = ISLES_PEOPLE_SCENT_V2): IslesBodyPoseV1 {
  const look = react && scent ? scent.poses[react] : undefined;
  if (!look) return base;
  const pose: IslesBodyPoseV1 = {...base};
  if (look.lean !== undefined) pose.lean = look.lean;
  if (look.crouch !== undefined) pose.crouch = look.crouch;
  if (look.tilt !== undefined) pose.tilt = look.tilt;
  if (look.look !== undefined) pose.look = look.look;
  if (look.guard !== undefined) pose.guard = look.guard;
  if (look.strideFactor !== undefined) { pose.stride *= look.strideFactor; pose.swing *= look.strideFactor; }
  return pose;
}

/** Rules of the fauna with the senses switched on. The rules are not changed. */
export function islesFaunaWithSensesV2<T extends object>(rules: T, senses: IslesFaunaSensesV2 = ISLES_FAUNA_SENSES_V2): T & {sensesV2: IslesFaunaSensesV2} {
  return {...rules, sensesV2: senses};
}

/** Share of a blow that reaches a person in the state `react` (1 when it is not in cover, or for a blade). */
export function islesCoverDamageFactorV2(react: string | undefined, cover: IslesCoverDamageV2, blade = false): number {
  if (blade) return 1;
  const share = react === "hide" ? cover.hide : react === "peek" ? cover.peek : react === "cover" ? cover.cover : 1;
  return Math.max(0, Math.min(1, Number.isFinite(share) ? share : 1));
}

/** Place of a searcher in its team: the armed, living searchers (`state` "search") whose last known point is within
 * `meters` of its own, ordered by id. `count` 1 means it searches alone. */
export function islesTeamSearchSlotV2(people: readonly {id: string; armed: boolean; dead: boolean; state: string; lastX: number; lastZ: number}[],
  me: {id: string; lastX: number; lastZ: number}, team: IslesTeamSearchV2): {index: number; count: number} {
  const mates = people.filter(p => p.armed && !p.dead && p.state === "search" && Math.hypot(p.lastX - me.lastX, p.lastZ - me.lastZ) <= team.meters)
    .map(p => p.id).sort();
  if (!mates.includes(me.id)) { mates.push(me.id); mates.sort(); }
  const count = Math.max(1, Math.min(Math.max(1, Math.floor(team.max)), mates.length));
  return {index: mates.indexOf(me.id) % count, count};
}

/** Angle (radians) of the next leg of a searcher: anywhere around the point alone (`roll` 0..1), inside its own sector in a
 * team. The same roll keeps the same draw of the generator, so a lone searcher walks exactly as before. */
export function islesTeamSearchAngleV2(slot: {index: number; count: number}, roll: number): number {
  return (slot.index + Math.max(0, Math.min(1, roll))) / Math.max(1, slot.count) * Math.PI * 2;
}

/** Gust multiplier (≥ 1) on the speed of the wind at `worldSeconds`: the same for every client of a room, drawn from the shared
 * `key` (seed and island) and the slot of world time; within a gusty slot it rises and falls as a half sine. */
export function islesWindGustV2(tuning: IslesScentWindTuningV2 | undefined, key: string, worldSeconds: number): number {
  if (!tuning) return 1;
  const span = Math.max(0.5, tuning.gustSeconds), slot = Math.floor(worldSeconds / span), phase = worldSeconds / span - slot;
  if (!Number.isFinite(phase) || islesLookHashV1(key + "|" + slot, 43) >= tuning.gustChance) return 1;
  return 1 + (Math.max(1, tuning.gustSpeedFactor) - 1) * Math.sin(Math.PI * phase);
}

/** The air of the senses from the wind of the world (islesEcosystemWindV1) or none (underground, inside: still air). */
export function islesScentAirV2(wind: {x: number; z: number; speed: number} | null | undefined, weatherType: string | undefined, gust = 1): IslesScentAirV2 {
  return wind ? {x: wind.x, z: wind.z, speed: wind.speed, gust, weather: weatherType} : {x: 0, z: 0, speed: 0, gust: 1, weather: weatherType};
}

/** How well the wind carries the smell from `hunter` to `nose`: 1 straight downwind of him, −1 straight upwind, 0 across
 * the wind (or calm, or same place). `strength` 0..1 is how much the wind acts (0 below calm, 1 from `fullSpeed`). */
export function islesScentDriftV2(senses: IslesFaunaSensesV2, hunter: {x: number; z: number}, nose: {x: number; z: number},
  wind?: IslesScentAirV2 | null): {drift: number; strength: number; gust: number} {
  const length = wind ? Math.hypot(wind.x, wind.z) : 0;
  if (!wind || length < 1e-6) return {drift: 0, strength: 0, gust: 1};
  const dx = nose.x - hunter.x, dz = nose.z - hunter.z, d = Math.hypot(dx, dz);
  const drift = d > 1e-6 ? Math.max(-1, Math.min(1, (dx * wind.x + dz * wind.z) / (d * length))) : 0;
  const gust = Math.max(1, wind.gust ?? 1), w = senses.wind;
  if (wind.speed === undefined || !w) return {drift, strength: 1, gust};
  const speed = Math.max(0, wind.speed) * gust, span = Math.max(1e-6, w.fullSpeed - w.calmSpeed);
  return {drift, strength: speed < w.calmSpeed ? 0 : Math.min(1, (speed - w.calmSpeed) / span), gust};
}

/** Reach of the smell of the hunter for an animal at `nose`, in the air `wind` (or none: still air).
 * reach = smellMeters × (1 + (dir(drift) − 1) × strength) × gustLobe × weather, where dir runs from `smellDownwindFactor`
 * (upwind of him, drift −1) through `crosswindFactor` (drift 0) to `smellUpwindFactor` (downwind of him, drift 1), the gust
 * lobe is 1 + (gustReach − 1) × drift × (gust − 1) / (gustSpeedFactor − 1) on the downwind side, and the weather factor
 * comes from `wind.weather`. The cloak hides the body, not its smell, unless `smellCloaked` is false. */
export function islesFaunaSmellReachV2(senses: IslesFaunaSensesV2, hunter: {x: number; z: number; cloaked: boolean}, nose: {x: number; z: number},
  wind?: IslesScentAirV2 | null): number {
  if (hunter.cloaked && !senses.smellCloaked) return 0;
  const w = senses.wind, wash = w && wind?.weather ? w.weather[wind.weather] ?? 1 : 1;
  const {drift, strength, gust} = islesScentDriftV2(senses, hunter, nose, wind);
  const cross = w ? w.crosswindFactor : 1;
  const directional = drift >= 0 ? cross + (senses.smellUpwindFactor - cross) * drift : cross + (senses.smellDownwindFactor - cross) * -drift;
  const factor = 1 + (directional - 1) * strength;
  const lobe = w && gust > 1 && drift > 0 ? 1 + (w.gustReach - 1) * drift * Math.min(1, (gust - 1) / Math.max(1e-6, w.gustSpeedFactor - 1)) : 1;
  return senses.smellMeters * Math.max(0, factor) * lobe * Math.max(0, wash);
}

/** Reach of the steps of the hunter (0 when he stands still). */
export function islesFaunaStepsReachV2(senses: IslesFaunaSensesV2, hunter: {moving: boolean; cloaked: boolean}, noiseCover: number): number {
  if (!hunter.moving) return 0;
  return senses.stepsMeters * (hunter.cloaked ? senses.stepsCloakedFactor : 1) * (1 - Math.min(1, Math.max(0, noiseCover)));
}

/** One point of the trail of the hunter: where, and the clock of the fauna state when he passed. */
export interface IslesTrailPointV2 { x: number; z: number; at: number }

/** The trail with the hunter's new position: a point added once he is `trailEveryMeters` from the last one, the stale ones
 * dropped. Returns the same array when nothing changes. */
export function islesTrailStepV2(trail: readonly IslesTrailPointV2[] | undefined, hunter: {x: number; z: number}, now: number,
  senses: IslesFaunaSensesV2): IslesTrailPointV2[] {
  let list = (trail ?? []).filter(point => now - point.at <= senses.trailSeconds);
  const last = list[list.length - 1];
  if (!last || Math.hypot(hunter.x - last.x, hunter.z - last.z) >= senses.trailEveryMeters) list = [...list, {x: hunter.x, z: hunter.z, at: now}];
  if (list.length > senses.trailPoints) list = list.slice(list.length - senses.trailPoints);
  return list;
}

/** The fresh trail an animal stands on: the newest point of the trail within `trackMeters` of it, or null. The point a
 * follower heads for is the newest point of the whole trail. */
export function islesTrailUnderV2(trail: readonly IslesTrailPointV2[] | undefined, at: {x: number; z: number}, senses: IslesFaunaSensesV2):
  {found: IslesTrailPointV2; head: IslesTrailPointV2} | null {
  if (!trail?.length) return null;
  for (let i = trail.length - 1; i >= 0; i--) {
    if (Math.hypot(trail[i].x - at.x, trail[i].z - at.z) <= senses.trackMeters) return {found: trail[i], head: trail[trail.length - 1]};
  }
  return null;
}

/** 0..1 strength of the telegraph of a boss attack: 0 without a wind-up, rising to 1 as the blow comes (`left` seconds before
 * it strikes, out of `telegraphSeconds`). */
export function islesBossTelegraphV2(windup: string | null | undefined, left: number | undefined, telegraphSeconds: number): number {
  if (!windup) return 0;
  if (left === undefined || !Number.isFinite(left) || telegraphSeconds <= 0) return 1;
  return Math.max(0.15, Math.min(1, 1 - left / telegraphSeconds));
}

/** Gain of the telegraph tone heard at `meters` from the boss (silent past `maxMeters`). */
export function islesBossTelegraphGainV2(meters: number, tuning: IslesBossTelegraphTuningV2 = ISLES_BOSS_TELEGRAPH_V2): number {
  const max = Math.max(1, tuning.sound.maxMeters);
  return meters >= max ? 0 : tuning.sound.gain * (1 - Math.max(0, meters) / max * 0.7);
}

/** What the animal does once it has sniffed: its species' own outcome, else its temper's, else it flees (a temper not listed
 * takes the flight of the second pass). */
export function islesScentOutcomeV2(tuning: IslesScentReactionTuningV2, species: string, temper: string): IslesScentOutcomeV2 {
  const then = tuning.species[species] ?? tuning.outcome[temper];
  return then === "approach" || then === "stand" ? then : "flee";
}

/** The line of the journal for an animal that caught the smell: the note of its outcome with its name, or the line of the
 * second pass when the tuning has no note for it. Pure. */
export function islesScentNoteV2(tuning: IslesScentReactionTuningV2 | undefined, animal: string, outcome: IslesScentNoteOutcomeV2 | undefined): string {
  const line = outcome ? tuning?.notes?.[outcome] : undefined;
  return line ? line.split("{animal}").join(animal) : "Le vent porte votre odeur : " + animal + " flaire l’air.";
}

/** Heading (yaw) an animal turns to when it smells the hunter: into the wind it smells him on (the side the smell comes from,
 * not the hunter himself: the nose does not see), straight at him in still air, where the smell spreads round. */
export function islesScentHeadingV2(senses: IslesFaunaSensesV2, hunter: {x: number; z: number}, nose: {x: number; z: number},
  wind?: IslesScentAirV2 | null): number {
  const {strength} = islesScentDriftV2(senses, hunter, nose, wind);
  if (wind && strength > 0 && Math.hypot(wind.x, wind.z) > 1e-6) return Math.atan2(-wind.x, -wind.z);
  return Math.atan2(hunter.x - nose.x, hunter.z - nose.z);
}

/** The phase of the reaction a body shows for its act: `freeze` then `sniff` (from `ago`, seconds since it caught the smell;
 * unknown: sniff), `approach`, `stand`; null for any other act. */
export function islesScentPhaseV2(tuning: IslesScentReactionTuningV2, act: string | undefined, ago: number | undefined): string | null {
  if (act === "sniff") return ago !== undefined && ago >= 0 && ago < tuning.freezeSeconds ? "freeze" : "sniff";
  return act === "approach" || act === "stand" ? act : null;
}

/** The pose of an animal reacting to the smell: the channels of its phase over the pose of its state, the nose nodding while it
 * sniffs. `ago`: seconds since it caught the smell. Returns the base pose itself for any other act. Pure. */
export function islesScentPoseV2(base: IslesBodyPoseV1, act: string | undefined, ago: number | undefined,
  tuning: IslesScentReactionTuningV2 | undefined = ISLES_FAUNA_SENSES_V2.scentReaction): IslesBodyPoseV1 {
  if (!tuning) return base;
  const phase = islesScentPhaseV2(tuning, act, ago), look = phase ? tuning.poses[phase] : undefined;
  if (!phase || !look) return base;
  const pose: IslesBodyPoseV1 = {...base};
  if (look.lean !== undefined) pose.lean = look.lean;
  if (look.crouch !== undefined) pose.crouch = look.crouch;
  if (look.tilt !== undefined) pose.tilt = look.tilt;
  if (look.look !== undefined) pose.look = look.look;
  if (look.ears !== undefined) pose.ears = Math.max(0, Math.min(1, look.ears));
  if (look.strideFactor !== undefined) { pose.stride *= look.strideFactor; pose.swing *= look.strideFactor; }
  if (phase === "freeze") { pose.stride = 0; pose.swing = 0; }
  if (phase === "sniff" && ago !== undefined && ago >= tuning.freezeSeconds) {
    pose.stride = 0; pose.swing = 0;
    pose.lean += tuning.bobLean * Math.sin(2 * Math.PI * tuning.bobHz * (ago - tuning.freezeSeconds));
  }
  return pose;
}
