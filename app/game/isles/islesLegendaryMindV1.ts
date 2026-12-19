/** The Isles · lot C (decisions LD7 and IA5, Story ISLES-LOT-C): every island of the fauna has a signature prey and a legendary,
 * and every legendary has its own conduct, stronger numbers (its entry in islesLivingWorldV1.json or islesLegendaryV1.json) and a
 * memory of the hunter kept in the profile of the Isles (`legendaryMemoryV1` of islesSaveV1).
 *
 * Nothing here moves an animal. The conduct is a small machine of phases read from app/game/data/islesLegendaryMindV1.json;
 * each phase only sets what the AI of the fauna (islesFaunaV1 `think`) already reads: the temper (`ambush`, `hunter`, `flee`,
 * `charge-when-hurt`), the speed, the damage, `calm` (deaf to the hunter, back home) and the home. The memory changes the
 * machine: it breaks off sooner, reacts from further, waits on the hunter's line of approach, moves to another territory.
 * Pure and deterministic; no clock, no random. */
import mindJson from "../data/islesLegendaryMindV1.json";
import type {IslesFaunaAnimalV1, IslesFaunaLegendaryV1, IslesFaunaRulesV1, IslesFaunaStateV1} from "./islesFaunaV1";
import {islesLegendaryConditionV1, islesLegendaryFaunaV1, islesLegendaryV1, type IslesLegendaryRulesV1, type IslesLegendaryWorldV1} from "./islesLegendaryV1";

/** Tempers of islesFaunaV1 a phase may set. */
export type IslesLegendaryTemperV1 = "ambush" | "hunter" | "flee" | "charge-when-hurt";

/** One way out of a phase; the first that holds wins. `near` and `far` in metres from the hunter, `after` seconds in the
 * phase, `struck` hurt during this step, `below` share of health left. */
export interface IslesLegendaryExitV1 { go: string; near?: number; far?: number; after?: number; struck?: boolean; below?: number }

/** One phase of a conduct. */
export interface IslesLegendaryPhaseV1 { temper: IslesLegendaryTemperV1; speed: number; damage: number; calm?: number; to: IslesLegendaryExitV1[] }

/** What a legendary learns of the hunter and what it does with it (see the note of the data). `trapFrom` null: never sets a trap. */
export interface IslesLegendaryLessonV1 {
  fleeAt: number; fleePerMeet: number; fleePerWound: number; fleeMax: number; wary: number;
  trapFrom: number | null; trapAhead: number; trapMeters: number; relocateFrom: number;
}

/** The conduct of one legendary. `zones[0]` is its territory, the others those it takes after escaping. */
export interface IslesLegendaryMindSpecV1 {
  trait: string; start: string; trapGo: string; phases: Record<string, IslesLegendaryPhaseV1>; zones: string[]; memory: IslesLegendaryLessonV1;
}

/** The signature prey of an island: factor on its weight in the draw of a cell and on the honour of its kill there. */
export interface IslesSignaturePreyV1 { species: string; weight: number; honor: number }

/** Shape of islesLegendaryMindV1.json. */
export interface IslesLegendaryMindRulesV1 {
  memory: {encounterMeters: number; escapeMeters: number; maxCount: number; fleeSpeed: number; trapArriveMeters: number; trapWaitSeconds: number;
    lines: Record<"first" | "recognised" | "trap" | "sprung" | "flee" | "escaped" | "relocated", string>};
  islands: Record<string, {signature: IslesSignaturePreyV1; legendary: string}>;
  minds: Record<string, IslesLegendaryMindSpecV1>;
}

export const ISLES_LEGENDARY_MIND_RULES_V1 = mindJson as unknown as IslesLegendaryMindRulesV1;

/** What the profile keeps of one legendary: encounters, encounters where it was wounded, escapes, the zone and game day of the
 * last encounter. */
export interface IslesLegendaryMemoryEntryV1 { met: number; wounded: number; escaped: number; zone: string; day: number }
/** Legendary id → its memory of the hunter. */
export type IslesLegendaryMemoryV1 = Record<string, IslesLegendaryMemoryEntryV1>;

/** A memory never met. */
export const ISLES_LEGENDARY_MEMORY_EMPTY_V1: IslesLegendaryMemoryEntryV1 = Object.freeze({met: 0, wounded: 0, escaped: 0, zone: "", day: -1});

/** Reads a stored memory; anything that is not one gives none (an older profile, a damaged one). At most 64 legendaries,
 * counts are whole numbers from 0 to 999. */
export function normalizeIslesLegendaryMemoryV1(raw: unknown): IslesLegendaryMemoryV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: IslesLegendaryMemoryV1 = {};
  const count = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? Math.min(999, Math.max(0, Math.floor(value))) : 0;
  for (const [id, item] of Object.entries(raw as Record<string, unknown>).slice(0, 64)) {
    if (id.length > 80 || !item || typeof item !== "object" || Array.isArray(item)) continue;
    const value = item as Record<string, unknown>;
    const entry = {met: count(value.met), wounded: count(value.wounded), escaped: count(value.escaped),
      zone: typeof value.zone === "string" && value.zone.length <= 12 ? value.zone : "",
      day: Number.isSafeInteger(value.day) && (value.day as number) >= -1 ? value.day as number : -1};
    if (entry.met || entry.wounded || entry.escaped) out[id] = entry;
  }
  return Object.keys(out).length ? out : null;
}

/** The signature prey and the legendary of an island; null for a place without fauna. */
export function islesIslandHuntV1(rules: IslesLegendaryMindRulesV1, island: string): {signature: IslesSignaturePreyV1; legendary: string} | null {
  return rules.islands[island] ?? null;
}

/** Fauna rules with the signature prey of every island weighing more in the draw. The rules are not changed. */
export function islesSignatureFaunaRulesV1<T extends IslesFaunaRulesV1>(fauna: T, rules: IslesLegendaryMindRulesV1 = ISLES_LEGENDARY_MIND_RULES_V1): T {
  const signatureV1: Record<string, Record<string, number>> = {};
  for (const [island, item] of Object.entries(rules.islands)) signatureV1[island] = {[item.signature.species]: item.signature.weight};
  return {...fauna, signatureV1};
}

/** Factor on the honour of a kill: the signature prey of the island it was taken on, otherwise 1. A species worth no honour
 * stays at none (the factor multiplies). */
export function islesSignatureHonorV1(rules: IslesLegendaryMindRulesV1, island: string | null | undefined, species: string | null | undefined): number {
  const item = island ? rules.islands[island] : undefined;
  return item && species && item.signature.species === species ? item.signature.honor : 1;
}

/** Where a legendary shows up: its territory, or after enough escapes the next of its other zones. `moved` when it is not
 * its first zone. `fallback`: the zone of its legendary entry when the conduct names none. */
export function islesLegendaryZoneV1(rules: IslesLegendaryMindRulesV1, id: string, memory: IslesLegendaryMemoryV1 | null | undefined, fallback: string): {zone: string; moved: boolean} {
  const mind = rules.minds[id], known = memory?.[id];
  const home = mind?.zones[0] || fallback;
  if (!mind || !known || mind.zones.length < 2 || known.escaped < mind.memory.relocateFrom) return {zone: home, moved: false};
  const others = mind.zones.slice(1), zone = others[(known.escaped - mind.memory.relocateFrom) % others.length];
  return {zone, moved: zone !== home};
}

/** How a memory weighs on a conduct: the share of health under which it breaks off, and the factor on its distances. */
export function islesLegendaryLessonV1(lesson: IslesLegendaryLessonV1, known: IslesLegendaryMemoryEntryV1): {fleeAt: number; reach: number; trap: boolean} {
  return {fleeAt: Math.min(lesson.fleeMax, lesson.fleeAt + lesson.fleePerMeet * known.met + lesson.fleePerWound * known.wounded),
    reach: 1 + lesson.wary * known.met, trap: lesson.trapFrom !== null && known.met >= lesson.trapFrom};
}

/** What the director keeps of one legendary while it is near (never saved). `base`: its numbers before any phase. */
export interface IslesLegendaryMindEntryV1 {
  phase: string; time: number; lastHealth: number; name: string;
  base: {temper: string; speed: number; damage: number; homeX: number; homeZ: number};
  /** The memory when it appeared: the conduct of this encounter reads it, not what this encounter adds. */
  known: IslesLegendaryMemoryEntryV1;
  met: boolean; wounded: boolean; escaped: boolean;
  trap: {x: number; z: number; sprung: boolean; time: number} | null;
}
/** Legendary id → its entry. */
export type IslesLegendaryMindStateV1 = Record<string, IslesLegendaryMindEntryV1>;

/** The name of the phases built in: breaking off (memory) and waiting on the trap. */
export const ISLES_LEGENDARY_FLEE_PHASE_V1 = "rompt";
export const ISLES_LEGENDARY_TRAP_PHASE_V1 = "piege";

/** What a phase asks of the animal: temper, factors, `calm`, and the home it walks to. */
export interface IslesLegendaryPlanV1 { phase: string; temper: IslesLegendaryTemperV1; speed: number; damage: number; calm?: number; home?: {x: number; z: number} }

/** Input of a step of the director. */
export interface IslesLegendaryMindStepInputV1 {
  fauna: IslesFaunaStateV1;
  hunter: {x: number; z: number};
  memory: IslesLegendaryMemoryV1 | null | undefined;
  state: IslesLegendaryMindStateV1;
  /** Game day (for the memory) and the zone each legendary was placed in. */
  day: number; zoneOf?: (id: string) => string;
  /** Phase a legendary starts in when it first comes near (its rest at the den of its routine, Story ISLES-LOT-T); its
   * `start` when absent or not one of its phases. */
  startOf?: (id: string) => string | null | undefined;
  dt: number;
}

/** Output: the fauna with the plans applied, the director, the memory, whether it changed (to save), and lines for the log. */
export interface IslesLegendaryMindStepV1 {
  fauna: IslesFaunaStateV1; state: IslesLegendaryMindStateV1; memory: IslesLegendaryMemoryV1; changed: boolean; notes: string[];
  plans: Record<string, IslesLegendaryPlanV1>;
}

const say = (line: string, values: Record<string, string | number>) => line.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** One step of the conduct of the legendaries near the hunter, to run after stepIslesFaunaV1. Pure: nothing passed in is changed.
 * - a legendary first within `encounterMeters` counts an encounter (once per appearance) and, if it already knows the
 *   hunter well enough, goes to wait on his line of approach (its trap);
 * - hurt during an appearance counts a wound (once); left behind further than `escapeMeters`, or gone from the fauna alive
 *   after an encounter, counts an escape (once);
 * - under its share of health (memory) it breaks off and flees for good; otherwise the phases of its conduct follow. */
export function stepIslesLegendaryMindV1(input: IslesLegendaryMindStepInputV1, rules: IslesLegendaryMindRulesV1 = ISLES_LEGENDARY_MIND_RULES_V1): IslesLegendaryMindStepV1 {
  const dt = Math.min(0.25, Math.max(0, Number.isFinite(input.dt) ? input.dt : 0)), m = rules.memory;
  const memory: IslesLegendaryMemoryV1 = {...(input.memory ?? {})}, state: IslesLegendaryMindStateV1 = {}, notes: string[] = [], plans: Record<string, IslesLegendaryPlanV1> = {};
  let changed = false;
  const bump = (id: string, field: "met" | "wounded" | "escaped", extra: Partial<IslesLegendaryMemoryEntryV1> = {}) => {
    const old = memory[id] ?? ISLES_LEGENDARY_MEMORY_EMPTY_V1;
    memory[id] = {...old, ...extra, [field]: Math.min(m.maxCount, old[field] + 1)}; changed = true;
  };
  const seen = new Set<string>();
  const animals = input.fauna.animals.map(animal => {
    const id = animal.legendary, mind = id ? rules.minds[id] : undefined;
    if (!id || !mind) return animal;
    seen.add(id);
    const before = input.state[id];
    // Killed: the memory stays as it was (the trophy is in `legendariesTaken`).
    if (animal.dead) return animal;
    const entry: IslesLegendaryMindEntryV1 = before ? {...before, base: before.base, trap: before.trap && {...before.trap}} : {
      phase: (() => { const first = input.startOf?.(id); return first && mind.phases[first] ? first : mind.start; })(), time: 0, lastHealth: animal.health, name: animal.label, known: {...(memory[id] ?? ISLES_LEGENDARY_MEMORY_EMPTY_V1)},
      base: {temper: animal.temper, speed: animal.speed, damage: animal.damage, homeX: animal.homeX, homeZ: animal.homeZ},
      met: false, wounded: false, escaped: false, trap: null};
    const name = animal.label, d = Math.hypot(input.hunter.x - animal.x, input.hunter.z - animal.z);
    const lesson = islesLegendaryLessonV1(mind.memory, entry.known);
    const struck = animal.health < entry.lastHealth - 1e-9, ratio = animal.maxHealth > 0 ? animal.health / animal.maxHealth : 1;
    if (!entry.met && d <= m.encounterMeters) {
      entry.met = true;
      bump(id, "met", {zone: input.zoneOf?.(id) ?? memory[id]?.zone ?? "", day: Math.floor(input.day)});
      notes.push(entry.known.met > 0 ? say(m.lines.recognised, {name, count: entry.known.met + 1}) : say(m.lines.first, {name}));
      if (lesson.trap && mind.memory.trapAhead > 0) {
        // Its trap: on the line from its home toward where the hunter comes from, `trapAhead` metres out.
        const hx = input.hunter.x - entry.base.homeX, hz = input.hunter.z - entry.base.homeZ, length = Math.hypot(hx, hz) || 1;
        const ahead = Math.min(mind.memory.trapAhead, length * 0.6);
        entry.trap = {x: entry.base.homeX + hx / length * ahead, z: entry.base.homeZ + hz / length * ahead, sprung: false, time: 0};
        notes.push(say(m.lines.trap, {name}));
      }
    }
    if (struck && !entry.wounded) { entry.wounded = true; bump(id, "wounded"); }
    if (entry.met && !entry.escaped && d >= m.escapeMeters) { entry.escaped = true; bump(id, "escaped"); notes.push(say(m.lines.escaped, {name})); }

    let plan: IslesLegendaryPlanV1;
    const go = (phase: string) => { if (phase !== entry.phase) { entry.phase = phase; entry.time = 0; } };
    if (entry.phase === ISLES_LEGENDARY_FLEE_PHASE_V1 || (ratio <= lesson.fleeAt && ratio < 1)) {
      if (entry.phase !== ISLES_LEGENDARY_FLEE_PHASE_V1) notes.push(say(m.lines.flee, {name}));
      go(ISLES_LEGENDARY_FLEE_PHASE_V1);
      plan = {phase: entry.phase, temper: "flee", speed: m.fleeSpeed, damage: 1};
    } else if (entry.trap && !entry.trap.sprung) {
      const trap = entry.trap, toTrap = Math.hypot(input.hunter.x - trap.x, input.hunter.z - trap.z);
      trap.time += dt;
      if (struck || toTrap <= mind.memory.trapMeters * lesson.reach || trap.time >= m.trapWaitSeconds) {
        trap.sprung = true; go(mind.trapGo); entry.time = 0;
        if (trap.time < m.trapWaitSeconds) notes.push(say(m.lines.sprung, {name}));
        plan = phasePlan(mind, entry.phase, entry, trap);
      } else {
        go(ISLES_LEGENDARY_TRAP_PHASE_V1);
        // Walks to its trap deaf to the hunter, then waits there without a move.
        const there = Math.hypot(animal.x - trap.x, animal.z - trap.z) <= m.trapArriveMeters;
        plan = there ? {phase: entry.phase, temper: "ambush", speed: 1, damage: 1, home: trap}
          : {phase: entry.phase, temper: "hunter", speed: 1, damage: 1, calm: 1, home: trap};
      }
    } else {
      const phase = mind.phases[entry.phase] ?? mind.phases[mind.start];
      if (!mind.phases[entry.phase]) go(mind.start);
      const exit = phase.to.find(item =>
        (item.near !== undefined && d <= item.near * lesson.reach) || (item.far !== undefined && d >= item.far * lesson.reach)
        || (item.after !== undefined && entry.time >= item.after) || (item.struck === true && struck) || (item.below !== undefined && ratio <= item.below));
      if (exit && mind.phases[exit.go]) go(exit.go);
      plan = phasePlan(mind, entry.phase, entry, entry.trap);
    }
    entry.time += dt; entry.lastHealth = animal.health;
    state[id] = entry; plans[id] = plan;
    const next: IslesFaunaAnimalV1 = {...animal, temper: plan.temper, speed: entry.base.speed * plan.speed, damage: Math.round(entry.base.damage * plan.damage),
      homeX: plan.home?.x ?? entry.base.homeX, homeZ: plan.home?.z ?? entry.base.homeZ};
    if (plan.calm !== undefined) next.calm = Math.max(next.calm ?? 0, plan.calm);
    // A flight asked by the conduct starts at once; leaving it hands the animal back to its idle state.
    if (plan.temper === "flee" && animal.state !== "flee") { next.state = "flee"; next.alarm = Math.max(next.alarm, 6); }
    else if (plan.temper !== "flee" && animal.state === "flee" && animal.temper === "flee") next.state = "idle";
    return next;
  });
  // Gone from the fauna alive after an encounter (out of reach, despawned): an escape.
  for (const [id, entry] of Object.entries(input.state)) {
    if (seen.has(id)) continue;
    if (entry.met && !entry.escaped) { bump(id, "escaped"); notes.push(say(m.lines.escaped, {name: entry.name})); }
  }
  return {fauna: changedAnimals(input.fauna, animals), state, memory, changed, notes, plans};
}

function phasePlan(mind: IslesLegendaryMindSpecV1, phaseId: string, entry: IslesLegendaryMindEntryV1, trap: IslesLegendaryMindEntryV1["trap"]): IslesLegendaryPlanV1 {
  const phase = mind.phases[phaseId] ?? mind.phases[mind.start];
  // After its trap is sprung its home stays the trap: it fights where it chose to.
  return {phase: phaseId, temper: phase.temper, speed: phase.speed, damage: phase.damage, ...(phase.calm !== undefined ? {calm: phase.calm} : {}),
    ...(trap?.sprung ? {home: {x: trap.x, z: trap.z}} : {})};
}

function changedAnimals(fauna: IslesFaunaStateV1, animals: IslesFaunaAnimalV1[]): IslesFaunaStateV1 {
  return animals.every((animal, index) => animal === fauna.animals[index]) ? fauna : {...fauna, animals};
}

/** The line of the log when a legendary shows up away from its territory (null when it is at home). */
export function islesLegendaryRelocatedNoteV1(rules: IslesLegendaryMindRulesV1, name: string, where: {zone: string; moved: boolean}, zoneName?: string): string | null {
  return where.moved ? say(rules.memory.lines.relocated, {name, zone: zoneName ?? where.zone}) : null;
}

/** The animal legendaries of islesLegendaryV1.json in the form the fauna spawns, their empty zone filled with the territory of
 * their conduct (Roi-de-Verdant, La Faucheuse des Passes, Cendre). Those still without a zone are left out. */
export function islesLegendaryIslandFaunaV1(legends: IslesLegendaryRulesV1, rules: IslesLegendaryMindRulesV1 = ISLES_LEGENDARY_MIND_RULES_V1): IslesFaunaLegendaryV1[] {
  return islesLegendaryFaunaV1(legends).map(item => ({...item, zone: item.zone || rules.minds[item.id]?.zones[0] || ""})).filter(item => item.zone !== "");
}

/** Whether the conditions of islesLegendaryV1.json let a legendary out in this world (night, moon, tide…; what the world does not
 * give never blocks). A legendary of the living world has none there: always true. */
export function islesLegendaryIslandDueV1(legends: IslesLegendaryRulesV1, id: string, world: IslesLegendaryWorldV1): boolean {
  const legend = islesLegendaryV1(legends, id);
  return !legend || islesLegendaryConditionV1(legend, world, legends).met;
}
