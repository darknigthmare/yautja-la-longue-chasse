/** The Isles V2 · second pass on the AI of the archipelago (Story ISLES-IA-ANIM-2): cover that takes part of the damage, the
 * sectors of a team that searches together, the senses of the animals (the steps of the hunter heard, his smell carried by the
 * wind, the trail he leaves), and the telegraph of a boss (a ring on the ground and a synthesized rising tone).
 * Pure and deterministic; tuning in app/game/data/islesActorMotionV2.json. The behaviours are only switched on when the rules
 * carry `reactionsV2` (people) or `sensesV2` (fauna), so older rules and states behave exactly as before. */
import motionJson from "../data/islesActorMotionV2.json";
import {islesPeopleWithReactionsV1, type IslesPeopleReactionsV1} from "./islesPeopleTacticsV1";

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
}

/** Ring and tone of the telegraph of a boss (`telegraph` of islesActorMotionV2.json). */
export interface IslesBossTelegraphTuningV2 {
  ringColor: string; ringRadius: number; ringGrow: number; ringOpacity: number;
  sound: {frequency: number; endFrequency: number; duration: number; gain: number; filterFrequency: number; noiseGain: number; maxMeters: number};
}

export const ISLES_PEOPLE_REACTIONS_V2: IslesPeopleReactionsV2 = motionJson.people;
export const ISLES_FAUNA_SENSES_V2: IslesFaunaSensesV2 = motionJson.fauna;
export const ISLES_BOSS_TELEGRAPH_V2: IslesBossTelegraphTuningV2 = motionJson.telegraph;

/** Rules of the people with the reactions of both passes switched on. The rules are not changed. */
export function islesPeopleWithReactionsV2<T extends object>(rules: T, reactions?: IslesPeopleReactionsV1, second: IslesPeopleReactionsV2 = ISLES_PEOPLE_REACTIONS_V2):
  T & {reactionsV1: IslesPeopleReactionsV1; reactionsV2: IslesPeopleReactionsV2} {
  return {...islesPeopleWithReactionsV1(rules, reactions), reactionsV2: second};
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

/** Reach of the smell of the hunter for an animal at `nose`, with the wind (unit vector of where it blows) or none. */
export function islesFaunaSmellReachV2(senses: IslesFaunaSensesV2, hunter: {x: number; z: number; cloaked: boolean}, nose: {x: number; z: number},
  wind?: {x: number; z: number} | null): number {
  if (hunter.cloaked && !senses.smellCloaked) return 0;
  if (!wind || Math.hypot(wind.x, wind.z) < 1e-6) return senses.smellMeters;
  const dx = nose.x - hunter.x, dz = nose.z - hunter.z, d = Math.hypot(dx, dz);
  const drift = d > 1e-6 ? (dx * wind.x + dz * wind.z) / (d * Math.hypot(wind.x, wind.z)) : 0;
  // Downwind of him (drift 1): carried far; upwind (drift −1): almost nothing.
  const factor = drift >= 0 ? 1 + (senses.smellUpwindFactor - 1) * drift : 1 + (senses.smellDownwindFactor - 1) * -drift;
  return senses.smellMeters * Math.max(0, factor);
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
