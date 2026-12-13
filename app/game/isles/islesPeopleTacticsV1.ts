/** The Isles V1 · reactions of the humans (Story ISLES-IA-ANIM): the numbers of the reactions, the protection of minors,
 * the search for cover, the point a searcher heads for once the trail is lost, and the cries of fear heard nearby.
 * Pure helpers used by islesPeopleV1; tuning: `people` of app/game/data/islesActorMotionV1.json.
 * The behaviours are only switched on when the rules carry `reactionsV1` (islesPeopleWithReactionsV1). */
import motionJson from "../data/islesActorMotionV1.json";

/** A Yautja rival among the humans (a Bad Blood): how it strafes, dodges a plasma shot and breaks off when wounded. */
export interface IslesRivalTacticsV1 {
  /** People types that fight like a rival hunter. */
  types: string[];
  /** Seconds before a strafe changes side, and its speed as a share of the type's speed. */
  strafeSeconds: number; strafeFactor: number;
  /** Side jump when the hunter fires within earshot: metres, seconds, and seconds before the next one. */
  dodgeMeters: number; dodgeSeconds: number; dodgeCooldown: number;
  /** Once under this share of its health, it breaks the line of sight for `retreatSeconds` (once). */
  retreatShare: number; retreatSeconds: number;
}

/** Numbers of the reactions of the humans (`people` of islesActorMotionV1.json). */
export interface IslesPeopleReactionsV1 {
  /** Seconds a struck person reels before acting again (civilian, armed). */
  flinchSeconds: number; armedFlinchSeconds: number;
  /** A fleeing civilian who cannot run on, or sees the hunter this close, cowers for `cowerSeconds`. */
  cowerMeters: number; cowerSeconds: number;
  /** A civilian who glimpses the shimmer of a cloaked hunter backs away at this share of its walk. */
  spookBackFactor: number;
  /** A civilian who starts to run cries out: heard by civilians within `shoutMeters` (by armed people within `shoutArmedFactor` times
   * that) for `shoutSeconds`. */
  shoutMeters: number; shoutSeconds: number; shoutArmedFactor: number;
  /** An armed person under fire looks for cover within `coverMeters` (`coverTries` places): a place where a body crouched at
   * `coverHeight` is hidden from the hunter. It holds it `coverHoldSeconds`, tries again after `coverRetrySeconds`, and from it
   * alternates `peekSeconds` of firing and `hideSeconds` hidden. */
  coverMeters: number; coverTries: number; coverHeight: number; coverHoldSeconds: number; coverRetrySeconds: number;
  peekSeconds: number; hideSeconds: number;
  /** Once at the last known point, the search leads along the last movement seen, for `leadSeconds` of it and `leadMeters` at most. */
  leadSeconds: number; leadMeters: number;
  /** Share of a new measure kept in the movement seen (0..1). */
  trailSmoothing: number;
  /** A searcher stops at the end of each leg to look around: seconds, and the half-width of the sweep in radians. */
  scanPauseSeconds: number; scanSweep: number;
  rivals: IslesRivalTacticsV1;
}

export const ISLES_PEOPLE_REACTIONS_V1: IslesPeopleReactionsV1 = motionJson.people;

/** A cry of fear: where it was heard from, what frightened the one who cried, and seconds left to hear it. */
export interface IslesPeopleShoutV1 { by: string; x: number; z: number; fromX: number; fromZ: number; ttl: number }

/** Rules of the people with the reactions switched on. The rules are not changed. */
export function islesPeopleWithReactionsV1<T extends object>(rules: T, reactions: IslesPeopleReactionsV1 = ISLES_PEOPLE_REACTIONS_V1): T & {reactionsV1: IslesPeopleReactionsV1} {
  return {...rules, reactionsV1: reactions};
}

/** Whether a people type is a minor (a pupil, a child): never a target, never wounded, never armed. Children are protected by the
 * code of the clan in every behaviour of the game. */
export function islesPeopleMinorV1(rules: {types: Record<string, {minor?: boolean; child?: boolean} | undefined>}, type: string): boolean {
  // Either mark protects: `minor` (ISLES-IA-ANIM) or `child` (the owner's limit, answer 12).
  return rules.types[type]?.minor === true || rules.types[type]?.child === true;
}

/** Where an armed person can take cover from the hunter: the nearest of `tries` places around it (between 2 m and `meters`, on
 * a deterministic ring of angles starting at `start`) where a body crouched at `coverHeight` is hidden from the hunter's eyes,
 * the ground can be stood on and the way there is short. Null when none is found. */
export function islesFindCoverV1(input: {
  x: number; z: number; threat: {x: number; y: number; z: number};
  meters: number; tries: number; coverHeight: number; start?: number;
  groundAt: (x: number, z: number) => number;
  standsAt: (x: number, z: number) => boolean;
  /** Clear line between two points (eyes → body). */
  see: (fx: number, fy: number, fz: number, tx: number, ty: number, tz: number) => boolean;
}): {x: number; z: number} | null {
  const tries = Math.max(1, Math.floor(input.tries)), start = input.start ?? 0, eye = 1.6;
  let best: {x: number; z: number} | null = null, bestD = Infinity;
  for (let i = 0; i < tries; i++) {
    const angle = start + i * 2.39996, far = 2 + (input.meters - 2) * ((i % 3) + 1) / 3;
    const x = input.x + Math.sin(angle) * far, z = input.z + Math.cos(angle) * far;
    if (!input.standsAt(x, z)) continue;
    const y = input.groundAt(x, z);
    if (input.see(input.threat.x, input.threat.y + eye, input.threat.z, x, y + input.coverHeight, z)) continue;
    // Not further from the hunter's side than needed: prefer the nearest place.
    if (far < bestD) { bestD = far; best = {x, z}; }
  }
  return best;
}

/** Where a searcher heads after the last known point: along the last movement seen of the hunter (metres per second),
 * `leadSeconds` of it, `leadMeters` at most. Without a movement seen: the last known point itself. */
export function islesSearchLeadV1(lastX: number, lastZ: number, trailX: number, trailZ: number, leadSeconds: number, leadMeters: number): {x: number; z: number} {
  const vx = Number.isFinite(trailX) ? trailX : 0, vz = Number.isFinite(trailZ) ? trailZ : 0;
  let ox = vx * leadSeconds, oz = vz * leadSeconds;
  const length = Math.hypot(ox, oz);
  if (length > leadMeters && length > 0) { ox *= leadMeters / length; oz *= leadMeters / length; }
  return {x: lastX + ox, z: lastZ + oz};
}

/** The nearest cry of fear a person hears (not its own), within `meters`; null when none. */
export function islesShoutHeardV1(shouts: readonly IslesPeopleShoutV1[] | undefined, id: string, x: number, z: number, meters: number): IslesPeopleShoutV1 | null {
  let best: IslesPeopleShoutV1 | null = null, bestD = meters;
  for (const shout of shouts ?? []) {
    if (shout.by === id || shout.ttl <= 0) continue;
    const d = Math.hypot(shout.x - x, shout.z - z);
    if (d <= bestD) { best = shout; bestD = d; }
  }
  return best;
}
