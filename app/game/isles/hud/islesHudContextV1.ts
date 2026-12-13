/**
 * Contextual visibility of The Isles in-play HUD (ISLES-HUD-AAA).
 *
 * The biomask readouts stay bright while they matter (combat, damage, a gauge
 * that is not full, an objective) and dim once the hunter has been calm for a
 * few seconds. Dimmed is never hidden: the values stay on screen at a reduced
 * opacity and stay exposed to assistive technology. "always" turns dimming off.
 */
import {ISLES_HUD_TIMING_V1} from "./islesHudTokensV1";

/** Player preference: fade calm readouts, or keep every readout bright. */
export type IslesHudVisibilityModeV1 = "contextual" | "always";
/** Overall situation the HUD reads, from the most to the least pressing. */
export type IslesHudSituationV1 = "combat" | "danger" | "active" | "calm";
/** Presentation of one HUD group. */
export type IslesHudGroupStateV1 = "shown" | "dimmed";

/** Facts the host already shows; ratios are 0..1, null when the channel does not exist. */
export interface IslesHudContextInputV1 {
  /** Real seconds (monotonic) of this evaluation. */
  now: number;
  mode: IslesHudVisibilityModeV1;
  health: number | null;
  cloak: number | null;
  cloaked: boolean;
  stamina: number | null;
  heat: number | null;
  reloading: boolean;
  aiming: boolean;
  /** Seconds since the last received hit / own confirmed contact, null when none. */
  sinceIncoming: number | null;
  sinceOutgoing: number | null;
  /** Bodies engaged with / searching for the hunter within reach. */
  engaged: number;
  searching: number;
  /** Alert level of the place, 0 when none. */
  alert: number;
  /** An objective or a wristcomp mark is under way. */
  objective: boolean;
}

/** Memory carried between evaluations: when each group last needed to be bright. */
export interface IslesHudContextMemoryV1 { vitalsAt: number; weaponAt: number; navAt: number }

/** What the HUD draws, with the reason kept for QA hooks. */
export interface IslesHudContextV1 {
  situation: IslesHudSituationV1;
  critical: boolean;
  vitals: IslesHudGroupStateV1;
  weapon: IslesHudGroupStateV1;
  nav: IslesHudGroupStateV1;
  memory: IslesHudContextMemoryV1;
}

/** A memory where every group was just needed (the HUD starts bright). */
export const createIslesHudContextMemoryV1 = (now: number): IslesHudContextMemoryV1 => ({vitalsAt: now, weaponAt: now, navAt: now});

const below = (value: number | null, limit: number) => value !== null && Number.isFinite(value) && value < limit;
const recent = (since: number | null, seconds: number) => since !== null && since >= 0 && since <= seconds;

/** Evaluates the contextual rules. Pure: same input and memory, same result. */
export function islesHudContextV1(input: IslesHudContextInputV1, memory: IslesHudContextMemoryV1): IslesHudContextV1 {
  const t = ISLES_HUD_TIMING_V1;
  const fighting = recent(input.sinceIncoming, t.combatSeconds) || recent(input.sinceOutgoing, t.combatSeconds) || input.engaged > 0;
  const critical = below(input.health, t.criticalHealth);
  const situation: IslesHudSituationV1 = fighting ? "combat" : critical || input.searching > 0 || input.alert >= 2 ? "danger"
    : input.aiming || input.reloading || input.cloaked ? "active" : "calm";
  const vitalsNeeded = situation === "combat" || situation === "danger" || input.cloaked || below(input.health, 0.995)
    || below(input.cloak, 0.98) || below(input.stamina, 0.98) || (input.heat ?? 0) > 0.02;
  const weaponNeeded = situation === "combat" || input.aiming || input.reloading || (input.heat ?? 0) > 0.02;
  const navNeeded = situation !== "calm" || input.objective;
  const next: IslesHudContextMemoryV1 = {
    vitalsAt: vitalsNeeded ? input.now : memory.vitalsAt,
    weaponAt: weaponNeeded ? input.now : memory.weaponAt,
    navAt: navNeeded ? input.now : memory.navAt,
  };
  const state = (at: number): IslesHudGroupStateV1 => input.mode === "always" || input.now - at < t.calmDelaySeconds ? "shown" : "dimmed";
  return {situation, critical, vitals: critical ? "shown" : state(next.vitalsAt), weapon: state(next.weaponAt), nav: state(next.navAt), memory: next};
}
