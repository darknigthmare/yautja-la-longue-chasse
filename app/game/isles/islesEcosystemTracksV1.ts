/** The Isles V1 · tracks of the animals: footprints, droppings, remains, blood and beds, laid as the animals live and
 * read by the hunter to follow a trail.
 * Each track wears with the hours, faster under the rain; a footprint holds in snow and mud and never marks rock.
 * Groups far from the hunter leave older signs around their place (islesEcosystemGroupSignsV1), so a herd can be found
 * from its tracks before it is seen.
 * Conventions: north is −z and east is +x; a heading `a` points to (sin a, cos a).
 * Pure and deterministic. Numbers: `tracks` in app/game/data/islesEcosystemV1.json. The state is plain data. */
import {islesLookHashV1} from "./islesLivingLookV1";
import type {IslesEcosystemRulesV1} from "./islesEcosystemV1";

/** Kind of a track (`tracks.kinds`). */
export type IslesEcosystemTrackKindV1 = "empreinte" | "crotte" | "restes" | "sang" | "couche";

/** Numbers of the tracks (`tracks` in the data). */
export interface IslesEcosystemTracksTuningV1 {
  kinds: Record<string, {label: string; lifeHours: number}>;
  surfaces: Record<string, number>; weather: Record<string, number>; wetKinds: string[]; waterLifeFactor: number;
  strideMeters: number; dropHours: number; bleedMeters: number; bedSeconds: number; maxTracks: number; mergeMeters: number;
  signs: {trail: number; trailMeters: number; maxAgeHours: number; droppings: number};
  read: {ages: [number, string][]; speciesFreshness: number; followMeters: number; headings: string[]; youngText: string; bloodText: string; remainsText: string; featherText: string};
}

/** One track on the ground. */
export interface IslesEcosystemTrackV1 {
  id: number; kind: IslesEcosystemTrackKindV1; species: string;
  /** Animal that left it ("" for the signs of a group out of sight). */
  animalId: string;
  x: number; z: number;
  /** Direction of travel, in radians. */
  heading: number;
  /** Game hour it was left at. */
  bornHours: number;
  /** Hours of life left when new, and hours of wear so far (an hour of rain counts for several). */
  lifeHours: number; wear: number;
  /** Left by a young animal. */
  young?: boolean;
}

/** Everything the tracks remember. */
export interface IslesEcosystemTracksStateV1 {
  serial: number;
  /** Game hour of the last step, or null before the first. */
  hours: number | null;
  tracks: IslesEcosystemTrackV1[];
  /** Animal id → where it was, and how far it walked and bled since its last track. */
  last: Record<string, {x: number; z: number; walked: number; bled: number; still: number; bedded: boolean; drop: number; dead: boolean}>;
}

/** One animal as the tracks need it (an animal of islesFaunaV1 fits). */
export interface IslesEcosystemTrackAnimalV1 { id: string; species: string; x: number; z: number; airborne?: boolean; hurt?: boolean; dead?: boolean; young?: boolean }

/** Where and when the tracks are laid. `surfaceAt` gives the kind of the tile under a point (islesMapV1). */
export interface IslesEcosystemTrackEnvV1 { hours: number; seconds: number; weatherType?: string; surfaceAt?: (x: number, z: number) => string }

const tuningOf = (rules: IslesEcosystemRulesV1) => rules.data.tracks as unknown as IslesEcosystemTracksTuningV1;

/** An empty ground. */
export function createIslesEcosystemTracksV1(): IslesEcosystemTracksStateV1 {
  return {serial: 0, hours: null, tracks: [], last: {}};
}

/** Hours a new track of this kind lasts on this ground; 0 when the ground takes no such track. */
function lifeOf(t: IslesEcosystemTracksTuningV1, kind: IslesEcosystemTrackKindV1, surface: string | undefined): number {
  const base = t.kinds[kind]?.lifeHours ?? 0, wet = surface !== undefined && t.wetKinds.includes(surface);
  if (kind === "empreinte") return base * (surface === undefined ? t.surfaces.default ?? 1 : t.surfaces[surface] ?? t.surfaces.default ?? 1);
  return base * (wet ? t.waterLifeFactor : 1);
}

/** Lays the tracks of the animals over a step of `env.seconds` and wears the older ones: a footprint every stride on a
 * ground that takes it, blood behind a wounded animal, a bed where it lay still, droppings now and then, remains where
 * it died. An animal in the air leaves nothing; a species leaves only the kinds of its guild (a fish: remains and
 * blood). The oldest tracks go first beyond `tracks.maxTracks`. Returns a new state. */
export function stepIslesEcosystemTracksV1(state: IslesEcosystemTracksStateV1, rules: IslesEcosystemRulesV1, animals: readonly IslesEcosystemTrackAnimalV1[], env: IslesEcosystemTrackEnvV1): IslesEcosystemTracksStateV1 {
  const t = tuningOf(rules), elapsed = state.hours === null ? 0 : Math.max(0, env.hours - state.hours), wear = elapsed * (env.weatherType ? t.weather[env.weatherType] ?? 1 : 1);
  let tracks = state.tracks.map(track => ({...track, wear: track.wear + wear})).filter(track => track.wear < track.lifeHours);
  let serial = state.serial;
  const last: IslesEcosystemTracksStateV1["last"] = {};
  const lay = (kind: IslesEcosystemTrackKindV1, a: IslesEcosystemTrackAnimalV1, heading: number) => {
    const profile = rules.profiles[a.species];
    if (!profile?.signs.includes(kind) || (kind === "empreinte" && profile.track.footScale <= 0)) return;
    const lifeHours = lifeOf(t, kind, env.surfaceAt?.(a.x, a.z));
    if (lifeHours <= 0) return;
    tracks.push({id: ++serial, kind, species: a.species, animalId: a.id, x: a.x, z: a.z, heading, bornHours: env.hours, lifeHours, wear: 0, ...(a.young ? {young: true} : {})});
  };
  for (const a of animals) {
    const before = state.last[a.id], bucket = Math.floor(env.hours / Math.max(0.1, t.dropHours));
    const now = before ? {...before} : {x: a.x, z: a.z, walked: 0, bled: 0, still: 0, bedded: false, drop: bucket, dead: false};
    const dx = a.x - now.x, dz = a.z - now.z, moved = Math.hypot(dx, dz), heading = moved > 1e-6 ? Math.atan2(dx, dz) : 0;
    now.x = a.x; now.z = a.z;
    if (a.dead) { if (!now.dead) lay("restes", a, heading); now.dead = true; last[a.id] = now; continue; }
    if (moved > 0.01) {
      now.still = 0; now.bedded = false;
      if (!a.airborne) { now.walked += moved; if (now.walked >= t.strideMeters) { now.walked = 0; lay("empreinte", a, heading); } }
      if (a.hurt) { now.bled += moved; if (now.bled >= t.bleedMeters) { now.bled = 0; lay("sang", a, heading); } }
    } else if (!a.airborne) {
      now.still += env.seconds;
      if (!now.bedded && now.still >= t.bedSeconds) { now.bedded = true; lay("couche", a, heading); }
    }
    if (bucket !== now.drop) { now.drop = bucket; if (!a.airborne && islesLookHashV1(a.id + "|" + bucket, 51) < 0.6) lay("crotte", a, heading); }
    last[a.id] = now;
  }
  if (tracks.length > t.maxTracks) tracks = tracks.slice(tracks.length - t.maxTracks);
  return {serial, hours: env.hours, tracks, last};
}

/** Adds the remains of a kill made by a predator (the `preyKilled` event of islesFaunaV1). Returns a new state. */
export function islesEcosystemTracksKillV1(state: IslesEcosystemTracksStateV1, rules: IslesEcosystemRulesV1, kill: {prey: string; x: number; z: number}, hours: number): IslesEcosystemTracksStateV1 {
  const lifeHours = lifeOf(tuningOf(rules), "restes", undefined);
  return {...state, serial: state.serial + 1, tracks: [...state.tracks, {id: state.serial + 1, kind: "restes", species: kill.prey, animalId: "", x: kill.x, z: kill.z, heading: 0, bornHours: hours, lifeHours, wear: 0}]};
}

/** Freshness of a track: 1 just laid, 0 gone. */
export function islesEcosystemTrackFreshnessV1(track: Pick<IslesEcosystemTrackV1, "lifeHours" | "wear">): number {
  return track.lifeHours > 0 ? Math.min(1, Math.max(0, 1 - track.wear / track.lifeHours)) : 0;
}

/** What the hunter reads on a track. */
export interface IslesEcosystemTrackReadingV1 {
  /** "Empreinte de sabot (7 cm)". */
  title: string;
  /** Species when the track is fresh enough to tell, else null. */
  species: string | null; label: string | null;
  freshness: number;
  /** Age in words, and where the animal was going ("vers le nord-est"), when the kind of track tells. */
  age: string; heading: string | null;
  lines: string[];
}

/** Reads a track: its kind, the foot and its size, the species while the track is fresh enough, its age, the way the
 * animal went, and what else it says (a young, a wounded animal). All sentences come from the data. */
export function islesEcosystemReadTrackV1(rules: IslesEcosystemRulesV1, track: IslesEcosystemTrackV1): IslesEcosystemTrackReadingV1 {
  const t = tuningOf(rules), profile = rules.profiles[track.species], freshness = islesEcosystemTrackFreshnessV1(track), read = t.read;
  const known = freshness >= read.speciesFreshness && !!profile, label = known ? rules.species[track.species]?.label ?? track.species : null;
  const age = read.ages.find(item => freshness >= item[0])?.[1] ?? "", kindLabel = t.kinds[track.kind]?.label ?? track.kind;
  const sector = read.headings.length ? read.headings[((Math.round((Math.atan2(Math.sin(track.heading), -Math.cos(track.heading)) * 180 / Math.PI) / (360 / read.headings.length)) % read.headings.length) + read.headings.length) % read.headings.length] : "";
  const directed = track.kind === "empreinte" || track.kind === "sang", lines: string[] = [];
  let title = kindLabel.charAt(0).toUpperCase() + kindLabel.slice(1);
  if (profile && track.kind === "empreinte") title += " : " + profile.track.foot + " (" + Math.max(1, Math.round(profile.track.footScale * Math.cbrt(profile.mass) * (track.young ? 0.6 : 1))) + " cm)";
  else if (profile && track.kind === "crotte") title += " : " + profile.track.dropping;
  else if (profile && track.kind === "couche") title += " : " + profile.track.bed;
  else if (track.kind === "restes") title += " : " + (profile?.flies ? read.featherText : read.remainsText);
  if (label) lines.push(label);
  lines.push(age);
  if (directed && sector) lines.push("va vers " + sector);
  if (track.young) lines.push(read.youngText);
  if (track.kind === "sang") lines.push(read.bloodText);
  return {title, species: known ? track.species : null, label, freshness, age, heading: directed && sector ? sector : null, lines};
}

/** A trail the hunter can follow. */
export interface IslesEcosystemTrailV1 {
  animalId: string; species: string;
  /** Tracks of the animal, the oldest first, from the one found onwards. */
  tracks: IslesEcosystemTrackV1[];
  /** The track to walk to next (the first one newer than the one found), or the one found when it is the last. */
  next: IslesEcosystemTrackV1;
  /** Direction to walk, in radians, and freshness of the newest track of the trail. */
  bearing: number; freshness: number;
}

/** Finds the trail to follow from a point: the nearest track within `read.followMeters` (of `species` when given),
 * then every newer track of the same animal, in the order it left them. Null when there is nothing to follow. */
export function islesEcosystemTrailV1(state: IslesEcosystemTracksStateV1, rules: IslesEcosystemRulesV1, from: {x: number; z: number}, options: {species?: string; radius?: number} = {}): IslesEcosystemTrailV1 | null {
  const radius = options.radius ?? tuningOf(rules).read.followMeters;
  let found: IslesEcosystemTrackV1 | null = null, best = radius;
  for (const track of state.tracks) {
    if (!track.animalId || (options.species && track.species !== options.species)) continue;
    const d = Math.hypot(track.x - from.x, track.z - from.z);
    // At equal distance the newer track wins: the hunter follows the trail forward.
    if (d < best || (d === best && found && track.id > found.id)) { best = d; found = track; }
  }
  if (!found) return null;
  const start = found, tracks = state.tracks.filter(track => track.animalId === start.animalId && track.id >= start.id).sort((a, b) => a.id - b.id);
  const next = tracks[1] ?? start, newest = tracks[tracks.length - 1];
  return {animalId: start.animalId, species: start.species, tracks, next, bearing: Math.atan2(next.x - from.x, next.z - from.z), freshness: islesEcosystemTrackFreshnessV1(newest)};
}

/** Older signs around a group that the hunter has not met yet: a bed at its place, droppings near it, and a line of
 * footprints that leads to it, the freshest the closest. Drawn from the key of the group: the same signs on every
 * client. `ids` start at `firstId` and go down, so they never meet the ids of the live tracks. */
export function islesEcosystemGroupSignsV1(rules: IslesEcosystemRulesV1, group: {key: string; species: string; members: readonly {x: number; z: number}[]}, hours: number, firstId = -1): IslesEcosystemTrackV1[] {
  const t = tuningOf(rules), profile = rules.profiles[group.species], home = group.members[0], out: IslesEcosystemTrackV1[] = [];
  if (!profile || !home) return out;
  let id = firstId;
  const add = (kind: IslesEcosystemTrackKindV1, x: number, z: number, heading: number, ageHours: number) => {
    if (!profile.signs.includes(kind) || (kind === "empreinte" && profile.track.footScale <= 0)) return;
    const lifeHours = lifeOf(t, kind, undefined);
    if (ageHours < lifeHours) out.push({id: id--, kind, species: group.species, animalId: group.key, x, z, heading, bornHours: hours - ageHours, lifeHours, wear: ageHours});
  };
  const angle = islesLookHashV1(group.key, 61) * Math.PI * 2, steps = Math.max(1, t.signs.trail);
  // The line arrives at the group: the heading of every footprint points to its place.
  for (let i = steps; i >= 1; i--) add("empreinte", home.x - Math.sin(angle) * t.signs.trailMeters * i / steps, home.z - Math.cos(angle) * t.signs.trailMeters * i / steps, angle, t.signs.maxAgeHours * i / steps);
  for (let i = 0; i < t.signs.droppings; i++) { const a = islesLookHashV1(group.key + "|" + i, 62) * Math.PI * 2, r = 4 + islesLookHashV1(group.key + "|" + i, 63) * 12; add("crotte", home.x + Math.cos(a) * r, home.z + Math.sin(a) * r, angle, t.signs.maxAgeHours * islesLookHashV1(group.key + "|" + i, 64)); }
  add("couche", home.x, home.z, angle, t.signs.maxAgeHours * 0.5);
  return out;
}
