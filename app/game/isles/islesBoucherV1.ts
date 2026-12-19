/**
 * The Isles · lot AF (Story ISLES-LOT-AF): Le Boucher de Calder (I-PNJ-28, side mission I-AN-17).
 *
 * The Bible (ISLES_PRODUCTION_COMPLETE § 6.1, ISLES_FICHES_MISSIONS I-AN-17): « tueur en série armé, recherché par la
 * police », « nuit, après 3 crimes signalés à la radio ». Two things were missing (limits of lot T):
 *
 * - **The radio condition.** The radio of the archipelago tells at most one crime a game night, at an hour drawn from the
 *   seed. The count is kept in the profile (`boucherCrimesV1`, additive). The legendary only walks Calder once the count
 *   reaches `condition.crimesMin` of islesLegendaryV1.json, and the side mission I-AN-17 hears the same reports
 *   (`radioReports` of islesBibleRuntimeV1) instead of a silent timer.
 * - **His own conduct.** The phases written for him in lot C (islesLegendaryMindV1.json: `gite`, `suit`, `hachoir`, `fond`)
 *   were never run, because he is a person and the conduct of lot C moves animals. They are run here and handed to the
 *   state machine of the people (islesPeopleV1, `conduct` of a person) as a mode: he shadows his prey from a distance, comes
 *   in with the hatchet, breaks off and vanishes when hurt, comes back, and runs for good under the health of lot T.
 *
 * Pure and deterministic. What the radio says is what humans could know: disappearances, a police without a suspect.
 */
import boucherJson from "../data/islesBoucherV1.json";
import legendRulesJson from "../data/islesLegendaryV1.json";
import {islesLegendaryNightV1, islesLegendaryV1, type IslesLegendaryRulesV1} from "./islesLegendaryV1";
import {ISLES_LEGENDARY_MEMORY_EMPTY_V1, ISLES_LEGENDARY_MIND_RULES_V1, islesLegendaryLessonV1, type IslesLegendaryMemoryV1, type IslesLegendaryMindRulesV1} from "./islesLegendaryMindV1";
import {ISLES_LEGENDARY_ROUTINE_RULES_V1, islesLegendaryRuseNoteV1, type IslesLegendaryRoutineRulesV1} from "./islesLegendaryRoutineV1";
import {islesLookHashV1} from "./islesLivingLookV1";
import type {IslesPersonConductV1, IslesPersonV1} from "./islesPeopleV1";

/** One phase of the conduct of a legendary person: the mode the people machine runs, and what belongs to it. */
export interface IslesBoucherPhaseV1 {
  mode: IslesPersonConductV1["mode"];
  /** `shadow`: the distance kept from the prey, nearest and farthest, as shares of his own sight range (12 m at night in the
   * open, less under a cloak or in bad weather): he stays where he still sees it. */
  keepSight?: [number, number];
  /** `shadow`: seconds of shadowing a prey he knows of before he goes to `strikeGo`. */
  strikeAfterSeconds?: number; strikeGo?: string;
  /** Journal line each time the phase is entered (`{name}`); the ruses of lot T are told by their own line, once. */
  line?: string;
}

/** The conduct of one legendary person. */
export interface IslesBoucherConductSpecV1 {
  /** Never gives the alarm (a wanted man does not call the police). */
  silent?: boolean;
  phases: Record<string, IslesBoucherPhaseV1>;
  /** The weapon of the `strike` mode (values of a people type). */
  weapon?: IslesPersonConductV1["weapon"];
}

/** Rules of the lot (islesBoucherV1.json). */
export interface IslesBoucherRulesV1 {
  /** Id of the legendary the crimes belong to. */
  id: string;
  crimes: {topic: string; island: string; max: number; nightShare: [number, number]; showSeconds: number; takenFlags: string[]; station: string; lines: string[]; met: string};
  conducts: Record<string, IslesBoucherConductSpecV1>;
}

/** The rules of the data. */
export const ISLES_BOUCHER_RULES_V1 = boucherJson as unknown as IslesBoucherRulesV1;
const LEGENDS = legendRulesJson as unknown as IslesLegendaryRulesV1;

/** The crimes the radio told so far, kept in the profile: how many, and the index of the last night one was told (-1: none). */
export interface IslesBoucherCrimesV1 { count: number; night: number }

/** Reads stored crimes; anything else gives none (an older profile, a damaged one). */
export function normalizeIslesBoucherCrimesV1(value: unknown): IslesBoucherCrimesV1 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const {count, night} = value as {count?: unknown; night?: unknown};
  if (typeof count !== "number" || !Number.isFinite(count) || typeof night !== "number" || !Number.isFinite(night)) return undefined;
  return {count: Math.max(0, Math.min(999, Math.floor(count))), night: Math.max(-1, Math.floor(night))};
}

/** How many reported crimes the Bible asks for before he appears (`condition.crimesMin` of the legendary; 0 when absent). */
export function islesBoucherCrimesNeededV1(rules: IslesBoucherRulesV1 = ISLES_BOUCHER_RULES_V1, legends: IslesLegendaryRulesV1 = LEGENDS): number {
  return islesLegendaryV1(legends, rules.id)?.condition.crimesMin ?? 0;
}

/** The night a world hour belongs to (its index, counted from the first dusk) and how far into it (0 to 1), or null by day. */
export function islesBoucherNightV1(worldHours: number, legends: IslesLegendaryRulesV1 = LEGENDS): {night: number; share: number} | null {
  if (!Number.isFinite(worldHours) || !islesLegendaryNightV1(worldHours, legends)) return null;
  const [from, to] = legends.nightHours, span = ((to - from) % 24 + 24) % 24 || 24, since = worldHours - from;
  return {night: Math.floor(since / 24), share: (((since % 24) + 24) % 24) / span};
}

/** The share of a night (0 to 1) at which its crime is told: drawn from the seed, the same on every client. */
export function islesBoucherCrimeShareV1(night: number, seed: number, rules: IslesBoucherRulesV1 = ISLES_BOUCHER_RULES_V1): number {
  const [from, to] = rules.crimes.nightShare;
  return from + (to - from) * islesLookHashV1("boucher-crime:" + night + ":" + (seed >>> 0), 17);
}

/** A crime told by the radio during this step. `met`: the journal line said when the count just reached what the Bible asks. */
export interface IslesBoucherReportV1 { topic: string; island: string; text: string; count: number; showSeconds: number; met: string | null }

/**
 * The radio and the crimes: at night, once the hour of this night's crime is past, the radio tells it (one a night at most,
 * none once he is taken or `max` is reached). Nights the game did not live are not made up afterwards.
 * `taken`: the legendary is in `legendariesTaken`; `flags`: flags of the side missions (I-AN-17 sets one when he is taken there).
 */
export function stepIslesBoucherCrimesV1(crimes: IslesBoucherCrimesV1 | null | undefined, at: {worldHours: number; seed: number; taken: boolean; flags?: readonly string[]},
  rules: IslesBoucherRulesV1 = ISLES_BOUCHER_RULES_V1, legends: IslesLegendaryRulesV1 = LEGENDS): {crimes: IslesBoucherCrimesV1; report: IslesBoucherReportV1 | null} {
  const now = crimes ?? {count: 0, night: -1}, c = rules.crimes, when = islesBoucherNightV1(at.worldHours, legends);
  if (!when || at.taken || c.takenFlags.some(flag => at.flags?.includes(flag)) || now.count >= c.max || when.night <= now.night
    || when.share < islesBoucherCrimeShareV1(when.night, at.seed, rules) || c.lines.length === 0) return {crimes: now, report: null};
  const count = now.count + 1, needed = islesBoucherCrimesNeededV1(rules, legends);
  return {crimes: {count, night: when.night}, report: {topic: c.topic, island: c.island, count, showSeconds: c.showSeconds,
    text: c.station + " — " + c.lines[Math.min(count, c.lines.length) - 1], met: needed > 0 && count === needed ? c.met : null}};
}

/** What the world tells the runtime of the Bible: the radio topic of the crimes and how many were told (islesBibleRuntimeV1, `radioReports`). */
export function islesBoucherRadioReportsV1(crimes: IslesBoucherCrimesV1 | null | undefined, rules: IslesBoucherRulesV1 = ISLES_BOUCHER_RULES_V1): Record<string, number> {
  return {[rules.crimes.topic]: crimes?.count ?? 0};
}

/** A legendary person as the conduct sees it. `seeing`, `unseen`: what the people machine says of his sight of the hunter. */
export interface IslesBoucherPersonSeenV1 { id: string; x: number; z: number; health: number; maxHealth: number; dead: boolean; seeing: boolean; unseen: number }

/** What the conduct keeps of one legendary person while he is near (never saved). `tracked`: seconds of shadowing a known prey. */
export interface IslesBoucherConductEntryV1 { phase: string; time: number; tracked: number; lastHealth: number; said: string[] }

const say = (line: string, values: Record<string, string | number>) => line.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/**
 * The conduct of the legendary people near the hunter, for one step. Each one walks the phases of his mind (lot C): a phase
 * is left by the first of its exits that holds (`near` metres × what he learned, `after` seconds, `struck`, `below` a share of
 * health), or, when shadowing, after `strikeAfterSeconds` with his prey known. `flee` (lot T: he broke off for good) forces
 * the `vanish` mode. `startOf`: the phase he starts in when he is at his den (`gite`). `knownSeconds`: he knows where the
 * hunter is while he sees him or lost him less than this long ago.
 * Returns the mode to give each person (`conducts`, by legendary id) and the journal lines.
 */
export function stepIslesBoucherConductV1(input: {
  persons: readonly IslesBoucherPersonSeenV1[]; hunter: {x: number; z: number}; state: Record<string, IslesBoucherConductEntryV1>;
  memory?: IslesLegendaryMemoryV1 | null; names?: Record<string, string>; flee?: readonly string[]; startOf?: (id: string) => string | null | undefined;
  knownSeconds: number; dt: number;
}, rules: IslesBoucherRulesV1 = ISLES_BOUCHER_RULES_V1, routines: IslesLegendaryRoutineRulesV1 = ISLES_LEGENDARY_ROUTINE_RULES_V1,
minds: IslesLegendaryMindRulesV1 = ISLES_LEGENDARY_MIND_RULES_V1): {state: Record<string, IslesBoucherConductEntryV1>; conducts: Record<string, IslesPersonConductV1>; notes: string[]} {
  const state: Record<string, IslesBoucherConductEntryV1> = {}, conducts: Record<string, IslesPersonConductV1> = {}, notes: string[] = [];
  const dt = Math.max(0, Number.isFinite(input.dt) ? input.dt : 0);
  for (const person of input.persons) {
    const spec = rules.conducts[person.id], mind = minds.minds[person.id];
    if (!spec || !mind || person.dead) continue;
    const name = input.names?.[person.id] ?? person.id, before = input.state[person.id];
    const entry: IslesBoucherConductEntryV1 = before ? {...before, said: before.said.slice()} : {phase: "", time: 0, tracked: 0, lastHealth: person.health, said: []};
    const go = (phase: string) => {
      if (entry.phase === phase) return;
      entry.phase = phase; entry.time = 0; entry.tracked = 0;
      const line = spec.phases[phase]?.line, ruse = entry.said.includes(phase) ? null : islesLegendaryRuseNoteV1(person.id, name, phase, routines);
      if (ruse) { entry.said.push(phase); notes.push(ruse); }
      if (line) notes.push(say(line, {name}));
    };
    if (!before || !mind.phases[entry.phase]) { const start = input.startOf?.(person.id); go(start && mind.phases[start] ? start : mind.start); }
    const lesson = islesLegendaryLessonV1(mind.memory, input.memory?.[person.id] ?? ISLES_LEGENDARY_MEMORY_EMPTY_V1);
    const d = Math.hypot(input.hunter.x - person.x, input.hunter.z - person.z), ratio = person.maxHealth > 0 ? person.health / person.maxHealth : 1;
    const struck = person.health < entry.lastHealth - 1e-9, known = person.seeing || person.unseen < input.knownSeconds;
    const phase = mind.phases[entry.phase], own = spec.phases[entry.phase];
    const exit = phase.to.find(item => (item.near !== undefined && d <= item.near * lesson.reach) || (item.far !== undefined && d >= item.far * lesson.reach)
      || (item.after !== undefined && entry.time >= item.after) || (item.struck === true && struck) || (item.below !== undefined && ratio <= item.below));
    if (exit && mind.phases[exit.go]) go(exit.go);
    else if (own?.mode === "shadow" && own.strikeAfterSeconds !== undefined && own.strikeGo && mind.phases[own.strikeGo] && entry.tracked >= own.strikeAfterSeconds) go(own.strikeGo);
    entry.time += dt; entry.lastHealth = person.health;
    const now = mind.phases[entry.phase], mine = spec.phases[entry.phase] ?? {mode: "rest" as const};
    if (mine.mode === "shadow" && known) entry.tracked += dt;
    const fled = input.flee?.includes(person.id) ?? false, mode = fled ? "vanish" : mine.mode;
    conducts[person.id] = {mode, speedFactor: now.speed, damageFactor: now.damage * (routines.legendaries[person.id]?.person?.damage ?? 1),
      ...(spec.silent ? {silent: true} : {}), ...(mode === "shadow" && mine.keepSight ? {keepSight: mine.keepSight} : {}),
      ...(mode === "strike" && spec.weapon ? {weapon: spec.weapon} : {})};
    state[person.id] = entry;
  }
  return {state, conducts, notes};
}

/** Gives each legendary person (`leg:<id>`) the mode of his conduct; the others, and those without one, are left as they are. */
export function islesBoucherApplyConductV1<S extends {people: IslesPersonV1[]}>(state: S, conducts: Record<string, IslesPersonConductV1>): S {
  if (!Object.keys(conducts).length) return state;
  return {...state, people: state.people.map(person => { const led = person.id.startsWith("leg:") ? conducts[person.id.slice(4)] : undefined;
    return led && !person.dead ? {...person, conduct: led} : person; })};
}
