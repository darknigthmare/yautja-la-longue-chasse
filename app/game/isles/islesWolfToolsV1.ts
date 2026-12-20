/**
 * The Isles · Wolf's two tools (lot AD, 19 December 2026): the tracing syringe and the dissolving liquid, attested props of
 * AVPR already played in the main game (app/game/systems/fieldGadgetsV1.ts). islesEquipmentV268.ts answered « pas encore
 * disponible dans les Îles »: this module says what each tool acts on in the archipelago, and what a calibration reads.
 *
 * - The syringe samples a fresh track of the ecosystem (islesEcosystemTracksV1) at contact: the Bio-mask is calibrated on its
 *   species for a while, and reads the trail of that species within reach.
 * - The liquid dissolves a human body at contact once its trophy is settled (taken, or none to take — the main game's rule:
 *   « A corpse may be removed only after the scene has resolved its trophy/loot »). The living are never a target.
 *
 * Pure and deterministic; nothing is saved (a calibration lasts seconds). Data: app/game/data/islesWolfToolsV1.json.
 * Doc: docs/campagne/ISLES_LOT_AD_MANQUANTS_20261219.md, § 4.
 */
import {islesEcosystemTrackFreshnessV1, type IslesEcosystemTrackV1} from "./islesEcosystemTracksV1";

/** Everything the tools read. */
export interface IslesWolfRulesV1 {
  contactMeters: number;
  sample: {seconds: number; scanMeters: number; noiseMeters: number};
  clean: {noiseMeters: number};
  text: {noTrace: string; noBody: string; trophyFirst: string; sampled: string; cleaned: string; trail: string; noTrail: string};
  /** Names of the eight headings, north first, clockwise. */
  headings: string[];
}

/** The track the syringe would sample. */
export interface IslesWolfSampleV1 { id: number; species: string }
/** The body the liquid would dissolve, or why the one at hand cannot be yet. */
export type IslesWolfCleanV1 = {id: string} | {blocked: "trophy"};
/** What the scene tells the equipment about the tools this step (islesEquipmentV268 `wolf`). */
export interface IslesWolfInputV1 { sample: IslesWolfSampleV1 | null; clean: IslesWolfCleanV1 | null }
/** What a tool did this step. */
export interface IslesWolfReceiptV1 { sampled?: IslesWolfSampleV1; cleaned?: {id: string} }

/** The calibration of the Bio-mask: a species, until a second of the session. */
export interface IslesWolfStateV1 { sample: {species: string; until: number} | null }

/** No calibration. */
export function createIslesWolfV1(): IslesWolfStateV1 { return {sample: null}; }

/** The nearest fresh track of a known species within contact of the hunter, or null. */
export function islesWolfSampleTargetV1(rules: IslesWolfRulesV1, hunter: {x: number; z: number}, tracks: readonly IslesEcosystemTrackV1[]): IslesWolfSampleV1 | null {
  let best: IslesEcosystemTrackV1 | null = null, nearest = Infinity;
  for (const track of tracks) {
    if (!track.species || islesEcosystemTrackFreshnessV1(track) <= 0) continue;
    const d = Math.hypot(track.x - hunter.x, track.z - hunter.z);
    if (d <= rules.contactMeters && d < nearest) { nearest = d; best = track; }
  }
  return best ? {id: best.id, species: best.species} : null;
}

/**
 * The nearest body within contact that may be dissolved: dead, its trophy taken or none to take (`trophies` is the trophy
 * state of the session, islesTrophyV1). When the only bodies at hand still hold a trophy: `{blocked: "trophy"}`. Null when
 * there is no body at hand. The scene passes human bodies only; a living person is never returned.
 */
export function islesWolfCleanTargetV1(rules: IslesWolfRulesV1, hunter: {x: number; z: number}, bodies: readonly {id: string; x: number; z: number; dead: boolean}[],
  trophies: {kills: Readonly<Record<string, unknown>>; taken: readonly string[]}): IslesWolfCleanV1 | null {
  let best: string | null = null, nearest = Infinity, blocked = false;
  for (const body of bodies) {
    if (!body.dead) continue;
    const d = Math.hypot(body.x - hunter.x, body.z - hunter.z);
    if (d > rules.contactMeters) continue;
    if (trophies.kills[body.id] !== undefined && !trophies.taken.includes(body.id)) { blocked = true; continue; }
    if (d < nearest) { nearest = d; best = body.id; }
  }
  return best !== null ? {id: best} : blocked ? {blocked: "trophy"} : null;
}

/** The state calibrated on `species` at `seconds` of the session (a new sample replaces the one before). */
export function islesWolfSampledV1(rules: IslesWolfRulesV1, state: IslesWolfStateV1, species: string, seconds: number): IslesWolfStateV1 {
  return {...state, sample: {species, until: seconds + rules.sample.seconds}};
}

/** The species the mask is calibrated on at `seconds`, or null (none, or expired). */
export function islesWolfSpeciesV1(state: IslesWolfStateV1, seconds: number): string | null {
  return state.sample && seconds < state.sample.until ? state.sample.species : null;
}

/** A trail read by the calibrated mask. */
export interface IslesWolfTrailV1 { species: string; next: IslesEcosystemTrackV1; meters: number; bearing: number }

/**
 * The trail of the calibrated species: from its nearest fresh track within `sample.scanMeters`, the newest track of the same
 * animal in reach is where to walk (`next`, `meters`, `bearing` in radians, 0 north, clockwise). Null without a calibration
 * or without a track of that species in reach.
 */
export function islesWolfTrailV1(rules: IslesWolfRulesV1, state: IslesWolfStateV1, tracks: readonly IslesEcosystemTrackV1[], hunter: {x: number; z: number}, seconds: number): IslesWolfTrailV1 | null {
  const species = islesWolfSpeciesV1(state, seconds);
  if (!species) return null;
  const reach = (track: IslesEcosystemTrackV1) => Math.hypot(track.x - hunter.x, track.z - hunter.z);
  const inReach = tracks.filter(track => track.species === species && islesEcosystemTrackFreshnessV1(track) > 0 && reach(track) <= rules.sample.scanMeters);
  if (!inReach.length) return null;
  const start = inReach.reduce((best, track) => reach(track) < reach(best) ? track : best);
  const next = inReach.filter(track => track.animalId === start.animalId && track.animalId !== "").reduce((best, track) => track.id > best.id ? track : best, start);
  return {species, next, meters: reach(next), bearing: Math.atan2(next.x - hunter.x, -(next.z - hunter.z))};
}

/** The line of the HUD for a calibration: the trail when there is one, else that none is in reach. `label`: the name of the
 * species for the player. */
export function islesWolfTrailTextV1(rules: IslesWolfRulesV1, trail: IslesWolfTrailV1 | null, label: string, seconds: number, state: IslesWolfStateV1): string {
  const left = String(Math.max(0, Math.ceil((state.sample?.until ?? seconds) - seconds)));
  const fill = (text: string, values: Record<string, string>) => Object.entries(values).reduce((out, [key, value]) => out.split("{" + key + "}").join(value), text);
  if (!trail) return fill(rules.text.noTrail, {species: label, seconds: left});
  const n = rules.headings.length, turn = ((trail.bearing % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const heading = rules.headings[Math.round(turn / (Math.PI * 2) * n) % n] ?? "";
  return fill(rules.text.trail, {species: label, meters: String(Math.round(trail.meters)), heading, seconds: left});
}
