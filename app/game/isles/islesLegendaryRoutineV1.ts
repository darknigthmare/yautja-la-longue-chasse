/** The Isles · lot T (decision IA5, Story ISLES-LOT-T): what makes the legendary of each island live on top of its conduct
 * and its memory (lot C, islesLegendaryMindV1): a routine of the day (its territory in its hours, its den outside them, where
 * it starts at rest), its ruses (each one a phase of its conduct), a look that tells it from its species, its trophy, and the
 * human legendary of Calder put in the world as a named person, with the same memory of the hunter.
 * Pure and deterministic. Data: app/game/data/islesLegendaryRoutinesV1.json. */
import routinesJson from "../data/islesLegendaryRoutinesV1.json";
import {ISLES_LEGENDARY_FLEE_PHASE_V1, ISLES_LEGENDARY_MEMORY_EMPTY_V1, ISLES_LEGENDARY_MIND_RULES_V1, ISLES_LEGENDARY_TRAP_PHASE_V1, islesLegendaryLessonV1, islesLegendaryZoneV1,
  type IslesLegendaryMemoryV1, type IslesLegendaryMindRulesV1} from "./islesLegendaryMindV1";

/** Routine of a legendary: `active` hours on its territory (across midnight when the first is larger), its den otherwise. */
export interface IslesLegendaryRoutineDayV1 { active: [number, number]; den: string; restPhase: string; text: string }
/** One ruse: a phase of its conduct (or the trap of its memory) and what it looks like. */
export interface IslesLegendaryRuseV1 { phase: string; text: string }
/** A human legendary: the person type it stands on and its factors on that type. */
export interface IslesLegendaryPersonSpecV1 { type: string; health: number; damage: number }
/** Everything lot T adds to one legendary. */
export interface IslesLegendaryRoutineSpecV1 {
  island: string; routine: IslesLegendaryRoutineDayV1; ruses: IslesLegendaryRuseV1[];
  look: {scale: number; tint: string}; trophy: string; person?: IslesLegendaryPersonSpecV1;
}
/** Shape of islesLegendaryRoutinesV1.json. */
export interface IslesLegendaryRoutineRulesV1 {
  personMeters: {spawn: number; encounter: number; escape: number};
  lines: {den: string; ruse: string};
  legendaries: Record<string, IslesLegendaryRoutineSpecV1>;
}

export const ISLES_LEGENDARY_ROUTINE_RULES_V1 = routinesJson as unknown as IslesLegendaryRoutineRulesV1;

const say = (line: string, values: Record<string, string | number>) => line.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** Whether an hour (0 to 24, any number) is within `[from, to)`, across midnight when `from > to`; `[0, 24]` is always. */
export function islesLegendaryHoursV1([from, to]: [number, number], hour: number): boolean {
  if (to - from >= 24) return true;
  const h = ((hour % 24) + 24) % 24;
  return from <= to ? h >= from && h < to : h >= from || h < to;
}

/** Where a legendary is at this hour and how it starts: after enough escapes the territory chosen by its memory (lot C) always
 * wins; otherwise its territory in its active hours, its den at rest outside them. `zone` empty: no routine and no conduct. */
export function islesLegendaryPlaceV1(id: string, hour: number, memory: IslesLegendaryMemoryV1 | null | undefined, fallback: string,
  rules: IslesLegendaryRoutineRulesV1 = ISLES_LEGENDARY_ROUTINE_RULES_V1, minds: IslesLegendaryMindRulesV1 = ISLES_LEGENDARY_MIND_RULES_V1):
  {zone: string; moved: boolean; resting: boolean; phase: string | null} {
  const where = islesLegendaryZoneV1(minds, id, memory, fallback), spec = rules.legendaries[id];
  if (!spec || where.moved || islesLegendaryHoursV1(spec.routine.active, hour)) return {...where, resting: false, phase: null};
  return {zone: spec.routine.den, moved: false, resting: true, phase: spec.routine.restPhase};
}

/** The look of a legendary over its species: size factor and tint, or null when it has none. */
export function islesLegendaryLookV1(id: string | null | undefined, rules: IslesLegendaryRoutineRulesV1 = ISLES_LEGENDARY_ROUTINE_RULES_V1): {scale: number; tint: string} | null {
  return id ? rules.legendaries[id]?.look ?? null : null;
}

/** The line of the log for a legendary found at rest at its den. */
export function islesLegendaryDenNoteV1(name: string, zoneName: string, rules: IslesLegendaryRoutineRulesV1 = ISLES_LEGENDARY_ROUTINE_RULES_V1): string {
  return say(rules.lines.den, {name, zone: zoneName});
}

/** The ruse a phase shows, as a line of the log (null when the phase is no ruse of this legendary). */
export function islesLegendaryRuseNoteV1(id: string, name: string, phase: string, rules: IslesLegendaryRoutineRulesV1 = ISLES_LEGENDARY_ROUTINE_RULES_V1): string | null {
  const ruse = rules.legendaries[id]?.ruses.find(item => item.phase === phase);
  return ruse ? say(rules.lines.ruse, {name, text: ruse.text}) : null;
}

/** The legendary that holds each island: the legendary of the island in lot C, with what lot T adds. */
export function islesIslandLegendariesV1(rules: IslesLegendaryRoutineRulesV1 = ISLES_LEGENDARY_ROUTINE_RULES_V1, minds: IslesLegendaryMindRulesV1 = ISLES_LEGENDARY_MIND_RULES_V1):
  Record<string, {id: string; spec: IslesLegendaryRoutineSpecV1 | null}> {
  const out: Record<string, {id: string; spec: IslesLegendaryRoutineSpecV1 | null}> = {};
  for (const [island, item] of Object.entries(minds.islands)) out[island] = {id: item.legendary, spec: rules.legendaries[item.legendary] ?? null};
  return out;
}

/** Whether every ruse names a phase of the conduct (or the trap of the memory, for a legendary that sets one). */
export function islesLegendaryRusesValidV1(id: string, rules: IslesLegendaryRoutineRulesV1 = ISLES_LEGENDARY_ROUTINE_RULES_V1, minds: IslesLegendaryMindRulesV1 = ISLES_LEGENDARY_MIND_RULES_V1): boolean {
  const spec = rules.legendaries[id], mind = minds.minds[id];
  if (!spec || !mind || !spec.ruses.length) return false;
  return spec.ruses.every(ruse => mind.phases[ruse.phase] !== undefined || (ruse.phase === ISLES_LEGENDARY_TRAP_PHASE_V1 && mind.memory.trapFrom !== null)
    || ruse.phase === ISLES_LEGENDARY_FLEE_PHASE_V1);
}

// ---------------------------------------------------------------------------------------------- human legendary (Calder)

/** What the world tells of a human legendary near the hunter. */
export interface IslesLegendaryPersonSeenV1 { id: string; x: number; z: number; health: number; maxHealth: number; dead: boolean }
/** What is kept of an appearance (never saved). */
export interface IslesLegendaryPersonEntryV1 { met: boolean; wounded: boolean; escaped: boolean; lastHealth: number; name: string; fled: boolean }

/** One step of the memory of the human legendaries: an encounter within `encounter` metres (once), a wound (once), an escape
 * beyond `escape` metres or gone alive after an encounter (once), and the break-off at the share of health the memory gives
 * (lot C lesson). The person AI of islesPeopleV1 moves him; this only counts and says. Pure. */
export function stepIslesLegendaryPersonsV1(input: {
  persons: readonly IslesLegendaryPersonSeenV1[]; hunter: {x: number; z: number}; memory: IslesLegendaryMemoryV1 | null | undefined;
  state: Record<string, IslesLegendaryPersonEntryV1>; names: Record<string, string>; zoneOf?: (id: string) => string; day: number;
}, rules: IslesLegendaryRoutineRulesV1 = ISLES_LEGENDARY_ROUTINE_RULES_V1, minds: IslesLegendaryMindRulesV1 = ISLES_LEGENDARY_MIND_RULES_V1):
  {state: Record<string, IslesLegendaryPersonEntryV1>; memory: IslesLegendaryMemoryV1; changed: boolean; notes: string[]; flee: string[]} {
  const memory: IslesLegendaryMemoryV1 = {...(input.memory ?? {})}, state: Record<string, IslesLegendaryPersonEntryV1> = {}, notes: string[] = [], flee: string[] = [];
  const lines = minds.memory.lines, m = rules.personMeters;
  let changed = false;
  const bump = (id: string, field: "met" | "wounded" | "escaped", extra: {zone?: string; day?: number} = {}) => {
    const old = memory[id] ?? ISLES_LEGENDARY_MEMORY_EMPTY_V1;
    memory[id] = {...old, ...extra, [field]: Math.min(minds.memory.maxCount, old[field] + 1)}; changed = true;
  };
  const seen = new Set<string>();
  for (const person of input.persons) {
    const mind = minds.minds[person.id];
    if (!mind || person.dead) continue;
    seen.add(person.id);
    const name = input.names[person.id] ?? person.id;
    const before = input.state[person.id];
    const entry: IslesLegendaryPersonEntryV1 = before ? {...before} : {met: false, wounded: false, escaped: false, lastHealth: person.health, name, fled: false};
    const known = input.memory?.[person.id] ?? ISLES_LEGENDARY_MEMORY_EMPTY_V1, lesson = islesLegendaryLessonV1(mind.memory, known);
    const d = Math.hypot(input.hunter.x - person.x, input.hunter.z - person.z);
    if (!entry.met && d <= m.encounter * lesson.reach) {
      entry.met = true; bump(person.id, "met", {zone: input.zoneOf?.(person.id) ?? known.zone, day: Math.floor(input.day)});
      notes.push(known.met > 0 ? say(lines.recognised, {name, count: known.met + 1}) : say(lines.first, {name}));
    }
    if (person.health < entry.lastHealth - 1e-9 && !entry.wounded) { entry.wounded = true; bump(person.id, "wounded"); }
    const ratio = person.maxHealth > 0 ? person.health / person.maxHealth : 1;
    if (!entry.fled && ratio < 1 && ratio <= lesson.fleeAt) { entry.fled = true; notes.push(say(lines.flee, {name})); }
    if (entry.fled) flee.push(person.id);
    if (entry.met && !entry.escaped && d >= m.escape) { entry.escaped = true; bump(person.id, "escaped"); notes.push(say(lines.escaped, {name})); }
    entry.lastHealth = person.health; state[person.id] = entry;
  }
  for (const [id, entry] of Object.entries(input.state)) if (!seen.has(id) && entry.met && !entry.escaped && !input.persons.some(p => p.id === id && p.dead)) {
    bump(id, "escaped"); notes.push(say(lines.escaped, {name: entry.name}));
  }
  return {state, memory, changed, notes, flee};
}
