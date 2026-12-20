/**
 * The Isles V2 · the side missions of the Bible (I-AN-01 to I-AN-30), the three repeatable activities I-AN-40 to I-AN-42 and
 * the named people who carry them (Rook, Vale, the Butcher, Lenk, Dre Mokoena, Sheriff Ortiz, Old Tom). Sources:
 * docs/campagne/ISLES_FICHES_MISSIONS_20261122.md, section 3 (trigger, course, highlight, objective, reward of each one) and
 * docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md, sections 6 and 19. Data: app/game/data/islesStoryAnnexesV2.json.
 *
 * The main missions keep their own engine (islesMissionsV1): this module adds the side missions without touching it. A
 * side mission opens (reputation, a finished mission, a flag), starts when its trigger happens, then goes through its steps:
 * each step waits for an abstract event (islesStoryEventsV2), a number of them, a number of seconds, or a choice. Its
 * objective of honour is lost — or fails the mission, when the Bible makes it the point of it — when one of its `lostOn`
 * events happens. Several side missions may be under way at once (they lie on different islands).
 *
 * The module never touches the world: it returns `effects` (honour, alert, flags, trophies, people honoured) that the mode
 * applies. Pure and deterministic.
 */
import {islesStoryCountV2, islesStoryFindV2, islesStoryMatchesV2, type IslesStoryAnchorV2, type IslesStoryEventV2, type IslesStoryPatternV2} from "./islesStoryEventsV2";

/** What a step, a choice or the end of a side mission gives or costs. Every field is optional; the mode applies them. */
export interface IslesStoryEffectsV2 {
  honor?: number;
  /** Levels of reputation (negative: lost), and whether the act is a grave fault of the code. */
  reputation?: number; fault?: boolean;
  /** Marks of alert added (negative: taken off), and the level the alert is raised to at least. */
  alert?: number; alertAtLeast?: number;
  /** While the flag `while` is raised, the alert of the island `island` never rises above `level` (an Honoured sheriff). */
  alertCeiling?: {island: string; level: number; while: string};
  flags?: string[]; codex?: string[];
  trophies?: {kind: string; label: string; honor: number}[];
  /** Ids of the named people who become Honoured: never a prey again. */
  honored?: string[];
  /** Fragments of the altar, components, a lair opened, a trial opened, the map revealed. */
  fragments?: number; components?: number; lair?: string; trial?: string; revealMap?: boolean;
}

/** A choice offered by a step: its label, what it needs, what it does, and where it leads (a step index, or "end"). */
export interface IslesStoryOptionV2 { label: string; requiresFlag?: string; effects: IslesStoryEffectsV2; next: number | "end"; text?: string }

/**
 * One step. It ends: after `count` events matching `until` (1 when absent); or after `seconds` (counted only while an event
 * matching `while` comes in, when `while` is given); or when one of `options` is chosen. `withinSeconds` fails the mission
 * when the step lasts longer. `highlight` is the strong moment of the Bible, shown when the step starts.
 */
export interface IslesStoryStepV2 {
  text: string;
  until?: IslesStoryPatternV2; count?: number;
  seconds?: number; while?: IslesStoryPatternV2;
  options?: Record<string, IslesStoryOptionV2>;
  withinSeconds?: number;
  highlight?: string;
  /** Applied when the step ends; `next` jumps (default: the following step). */
  effects?: IslesStoryEffectsV2; next?: number | "end";
}

/** Something the world places for a side mission: `count` people, animals, props or vehicles of `type` at an anchor. */
export interface IslesStoryCastV2 {
  tag: string; kind: "person" | "animal" | "prop" | "vehicle";
  type: string; count: number; anchor: string;
  /** A named person of `characters` instead of an ordinary one. */
  character?: string;
}

export interface IslesStoryAnnexV2 {
  id: string; title: string; island: string; brief: string;
  opens: {reputation?: number; after?: string; flags?: string[]};
  /** Starts the mission: `count` events matching `until` (1 when absent). */
  trigger: {until: IslesStoryPatternV2; count?: number};
  cast: IslesStoryCastV2[];
  steps: IslesStoryStepV2[];
  /** The objective of the Bible. `fails`: breaking it fails the mission; otherwise it only loses the bonus of honour.
   * `ignore` (ISLES-LOT-AB): events the objective never counts, even when one of `lostOn` matches them — the legendary or
   * the prey a main mission under way asks for (`missionTarget`), so that « Aucun animal tué par vous » of I-AN-01 does not
   * break when the hunter takes the Molosse of I-IL-SW-01. */
  objective: {text: string; lostOn: IslesStoryPatternV2[]; fails: boolean; ignore?: IslesStoryPatternV2[]};
  /** Given at the end; `bonusHonor` is added when the objective was kept. */
  reward: IslesStoryEffectsV2 & {bonusHonor: number};
  /** Events that cut the course short at some steps (a sheriff shot before her choice): effects, then a jump. */
  interrupts?: {on: IslesStoryPatternV2; steps?: number[]; effects?: IslesStoryEffectsV2; next: number | "end"; text?: string}[];
  /** The mission is played by another module (the siege of Ironhook): this engine only lists it. */
  delegate?: {module: string; mission: string};
}

/** A named person of the Bible. `protected` people are never a prey: no step asks for their death. */
export interface IslesStoryCharacterV2 {
  id: string; pnj: string; name: string; island: string; role: string;
  /** People type of islesLivingWorldV1.json it is made from, and its own strength (absent: the one of the type). */
  type: string; armed: boolean; protected: boolean;
  health?: number; damage?: number; honor?: number;
  annex: string;
  /** What it says, by moment. Lines marked `proposed` are not in the Bible. */
  lines: {when: string; text: string; proposed?: boolean}[];
}

/** One of the repeatable activities I-AN-40 to I-AN-42: what the Bible asks, and which module and data hold it. */
export interface IslesStoryRepeatableV2 { id: string; title: string; content: string; count: number; module: string; data: string; rules: string[] }

/** Shape of islesStoryAnnexesV2.json. */
export interface IslesStoryAnnexesRulesV2 {
  anchors: Record<string, IslesStoryAnchorV2>;
  characters: IslesStoryCharacterV2[];
  annexes: IslesStoryAnnexV2[];
  repeatables: IslesStoryRepeatableV2[];
}

/** A side mission under way. */
export interface IslesStoryAnnexRunV2 { step: number; count: number; seconds: number; elapsed: number; lost: boolean;
  /** The choice made at a step with options, kept until the end. */
  choice?: string }

export interface IslesStoryAnnexesStateV2 {
  active: Record<string, IslesStoryAnnexRunV2>;
  /** The side missions finished: whether the objective was kept, and the choice made. Kept in the profile. */
  done: Record<string, {kept: boolean; choice?: string}>;
  /** Events counted toward a trigger that needs several. Kept in the profile. */
  triggers: Record<string, number>;
  /** Flags raised by the side missions or told by the world. Kept in the profile. */
  flags: string[];
}

/** What the mode tells the side missions besides the events. */
export interface IslesStoryAnnexContextV2 { reputation: number; missionsDone: Record<string, "done"> }

export type IslesStoryAnnexEventV2 =
  | {type: "started"; annex: string; text: string}
  | {type: "step"; annex: string; step: number; text: string}
  | {type: "highlight"; annex: string; text: string}
  | {type: "choiceAwaited"; annex: string; options: {id: string; label: string; available: boolean}[]}
  | {type: "chosen"; annex: string; choice: string; text?: string}
  | {type: "objectiveLost"; annex: string; text: string}
  | {type: "failed"; annex: string; text: string}
  | {type: "effects"; annex: string; effects: IslesStoryEffectsV2}
  | {type: "done"; annex: string; kept: boolean; choice?: string};

/** A fresh state, or the one kept in a profile (missions under way are dropped: they start again). Never throws. */
export function createIslesStoryAnnexesStateV2(saved?: unknown): IslesStoryAnnexesStateV2 {
  const value = saved && typeof saved === "object" && !Array.isArray(saved) ? saved as Record<string, unknown> : {};
  const done: IslesStoryAnnexesStateV2["done"] = {}, triggers: Record<string, number> = {};
  if (value.done && typeof value.done === "object") for (const [id, entry] of Object.entries(value.done as Record<string, unknown>).slice(0, 60)) {
    if (id.length > 20 || !entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    done[id] = {kept: item.kept === true, ...(typeof item.choice === "string" && item.choice.length <= 40 ? {choice: item.choice} : {})};
  }
  if (value.triggers && typeof value.triggers === "object") for (const [id, amount] of Object.entries(value.triggers as Record<string, unknown>).slice(0, 60)) {
    if (id.length <= 20 && typeof amount === "number" && Number.isFinite(amount)) triggers[id] = Math.min(100, Math.max(0, Math.floor(amount)));
  }
  const flags = Array.isArray(value.flags) ? [...new Set(value.flags.filter((item): item is string => typeof item === "string" && item.length <= 40))].slice(0, 80) : [];
  return {active: {}, done, triggers, flags};
}

/** What the profile keeps of the side missions. */
export function islesStoryAnnexesSaveV2(state: IslesStoryAnnexesStateV2): Pick<IslesStoryAnnexesStateV2, "done" | "triggers" | "flags"> {
  return {done: {...state.done}, triggers: {...state.triggers}, flags: [...state.flags]};
}

/** Whether a side mission may start: not done, not played elsewhere, and open by reputation, mission and flags. */
export function islesStoryAnnexOpenV2(annex: IslesStoryAnnexV2, state: IslesStoryAnnexesStateV2, ctx: IslesStoryAnnexContextV2): boolean {
  if (annex.delegate || state.done[annex.id]) return false;
  const after = annex.opens.after;
  return (annex.opens.reputation === undefined || ctx.reputation >= annex.opens.reputation) &&
    (after === undefined || ctx.missionsDone[after] === "done" || !!state.done[after]) &&
    (annex.opens.flags ?? []).every(flag => state.flags.includes(flag));
}

/** Id of the `n`th thing of a cast (`an:I-AN-01:cage:0`): the world places it with this id, so a kill finds its mission. */
export function islesStoryCastIdV2(annex: string, tag: string, n: number): string {
  return "an:" + annex + ":" + tag + ":" + n;
}

/** The side mission and the tag an id was placed with, or null when the id is not one of a cast. */
export function islesStoryCastOfIdV2(id: string): {annex: string; tag: string; n: number} | null {
  const parts = id.split(":");
  if (parts.length !== 4 || parts[0] !== "an" || !/^\d+$/.test(parts[3])) return null;
  return {annex: parts[1], tag: parts[2], n: Number(parts[3])};
}

/** Everything the world must place for a side mission, each with its id, its anchor and, for a named person, its people type. */
export function islesStoryAnnexCastV2(rules: IslesStoryAnnexesRulesV2, annexId: string):
  {id: string; tag: string; kind: IslesStoryCastV2["kind"]; type: string; anchor: string; character?: string}[] {
  const annex = rules.annexes.find(item => item.id === annexId);
  if (!annex) return [];
  return annex.cast.flatMap(cast => Array.from({length: cast.count}, (_, n) => ({
    id: islesStoryCastIdV2(annex.id, cast.tag, n), tag: cast.tag, kind: cast.kind,
    type: cast.character ? islesStoryCharacterTypeV2(cast.character) : cast.type, anchor: cast.anchor,
    ...(cast.character ? {character: cast.character} : {}),
  })));
}

/** People type of a named person (`story-<id>`), added to the people rules by islesStoryPeopleRulesV2. */
export function islesStoryCharacterTypeV2(characterId: string): string {
  return "story-" + characterId;
}

/** The people rules with one more type per named person: its base type with its name as label and its own strength. A
 * protected person keeps the unarmed base type as it is (nobody may hunt it). Types whose base is unknown are left out. */
export function islesStoryPeopleRulesV2<T extends {types: Record<string, {label: string; armed: boolean; health: number; damage?: number; honor?: number; model?: string}>}>(
  people: T, rules: IslesStoryAnnexesRulesV2): T {
  const types = {...people.types};
  for (const character of rules.characters) {
    const base = people.types[character.type];
    if (!base) continue;
    types[islesStoryCharacterTypeV2(character.id)] = {...base, label: character.name,
      ...(character.protected ? {} : {health: character.health ?? base.health, damage: character.damage ?? base.damage, honor: character.honor ?? base.honor}),
      model: base.model ?? character.type};
  }
  return {...people, types};
}

/** The line a named person says at a moment (the first one of the data), or null. */
export function islesStoryCharacterLineV2(rules: IslesStoryAnnexesRulesV2, characterId: string, when: string): {speaker: string; text: string} | null {
  const character = rules.characters.find(item => item.id === characterId), line = character?.lines.find(item => item.when === when);
  return character && line ? {speaker: character.name, text: line.text} : null;
}

function addFlags(state: IslesStoryAnnexesStateV2, effects: IslesStoryEffectsV2 | undefined) {
  for (const flag of effects?.flags ?? []) if (!state.flags.includes(flag)) state.flags.push(flag);
}

const hasEffects = (effects: IslesStoryEffectsV2 | undefined): effects is IslesStoryEffectsV2 => !!effects && Object.keys(effects).length > 0;

/**
 * One step of the side missions. `events` is what happened in the world since the last step, `dt` the seconds passed.
 * Order, for each side mission in the order of the data: an open one starts when its trigger happened; one under way
 * loses or fails its objective, then its step advances (at most one step ends per call). A failed mission may start again
 * from its trigger. Returns the new state and the events for the log; the `effects` events are for the mode to apply.
 */
export function stepIslesStoryAnnexesV2(rules: IslesStoryAnnexesRulesV2, state: IslesStoryAnnexesStateV2, ctx: IslesStoryAnnexContextV2,
  all: readonly IslesStoryEventV2[], dt: number): {state: IslesStoryAnnexesStateV2; events: IslesStoryAnnexEventV2[]} {
  const out: IslesStoryAnnexEventV2[] = [], step = Math.max(0, dt);
  const s: IslesStoryAnnexesStateV2 = {active: {...state.active}, done: {...state.done}, triggers: {...state.triggers}, flags: [...state.flags]};
  for (const event of all) if (event.type === "flag" && typeof event.flag === "string" && !s.flags.includes(event.flag)) s.flags.push(event.flag);

  const enter = (annex: IslesStoryAnnexV2, index: number, run: IslesStoryAnnexRunV2) => {
    const next = annex.steps[index];
    s.active[annex.id] = {...run, step: index, count: 0, seconds: 0, elapsed: 0};
    out.push({type: "step", annex: annex.id, step: index, text: next.text});
    if (next.highlight) out.push({type: "highlight", annex: annex.id, text: next.highlight});
    if (next.options) out.push({type: "choiceAwaited", annex: annex.id,
      options: Object.entries(next.options).map(([id, option]) => ({id, label: option.label, available: option.requiresFlag === undefined || s.flags.includes(option.requiresFlag)}))});
  };
  const finish = (annex: IslesStoryAnnexV2, run: IslesStoryAnnexRunV2, choice: string | undefined) => {
    const kept = !run.lost, {bonusHonor, ...reward} = annex.reward;
    const effects: IslesStoryEffectsV2 = {...reward, honor: (reward.honor ?? 0) + (kept ? bonusHonor : 0)};
    addFlags(s, effects);
    out.push({type: "effects", annex: annex.id, effects});
    out.push({type: "done", annex: annex.id, kept, ...(choice !== undefined ? {choice} : {})});
    s.done[annex.id] = {kept, ...(choice !== undefined ? {choice} : {})};
    delete s.active[annex.id]; delete s.triggers[annex.id];
  };

  for (const annex of rules.annexes) {
    // An event that names another side mission (the tag of its cast) is not for this one.
    const events = all.filter(event => event.annex === undefined || event.annex === annex.id);
    let run = s.active[annex.id];
    if (!run) {
      if (!islesStoryAnnexOpenV2(annex, s, ctx)) continue;
      const seen = (s.triggers[annex.id] ?? 0) + islesStoryCountV2(annex.trigger.until, events);
      if (seen < (annex.trigger.count ?? 1)) { if (seen > 0) s.triggers[annex.id] = seen; continue; }
      delete s.triggers[annex.id];
      out.push({type: "started", annex: annex.id, text: annex.title + " — " + annex.brief});
      enter(annex, 0, {step: 0, count: 0, seconds: 0, elapsed: 0, lost: false});
      continue;
    }
    // The objective: lost once, for good; it fails the mission when the Bible makes it the point of it.
    const ignored = annex.objective.ignore ?? [];
    const counted = ignored.length ? events.filter(event => !ignored.some(pattern => islesStoryMatchesV2(pattern, event))) : events;
    if (!run.lost && annex.objective.lostOn.some(pattern => islesStoryFindV2(pattern, counted))) {
      if (annex.objective.fails) { out.push({type: "failed", annex: annex.id, text: "Échec : " + annex.objective.text}); delete s.active[annex.id]; continue; }
      run = {...run, lost: true};
      out.push({type: "objectiveLost", annex: annex.id, text: "Objectif manqué : " + annex.objective.text});
    }
    const cut = (annex.interrupts ?? []).find(item => (!item.steps || item.steps.includes(run!.step)) && islesStoryFindV2(item.on, events));
    if (cut) {
      if (cut.text) out.push({type: "highlight", annex: annex.id, text: cut.text});
      if (hasEffects(cut.effects)) { addFlags(s, cut.effects); out.push({type: "effects", annex: annex.id, effects: cut.effects}); }
      if (cut.next === "end" || cut.next >= annex.steps.length) finish(annex, run, run.choice); else enter(annex, cut.next, run);
      continue;
    }
    const current = annex.steps[run.step];
    run = {...run, elapsed: run.elapsed + step};
    if (current.withinSeconds !== undefined && run.elapsed > current.withinSeconds) {
      out.push({type: "failed", annex: annex.id, text: "Échec : trop tard. " + current.text}); delete s.active[annex.id]; continue;
    }
    let complete = false, next: number | "end" | undefined = current.next, effects = current.effects, choice: string | undefined;
    if (current.options) {
      const made = events.find(event => event.type === "choice" && event.annex === annex.id && typeof event.choice === "string");
      const option = made ? current.options[made.choice as string] : undefined;
      if (option && (option.requiresFlag === undefined || s.flags.includes(option.requiresFlag))) {
        complete = true; next = option.next; effects = option.effects; choice = made!.choice as string;
        out.push({type: "chosen", annex: annex.id, choice, ...(option.text ? {text: option.text} : {})});
      }
    } else if (current.seconds !== undefined) {
      if (!current.while || islesStoryFindV2(current.while, events)) run = {...run, seconds: run.seconds + step};
      complete = run.seconds >= current.seconds;
    } else if (current.until) {
      run = {...run, count: run.count + islesStoryCountV2(current.until, events)};
      complete = run.count >= (current.count ?? 1);
    }
    s.active[annex.id] = run;
    if (!complete) continue;
    if (hasEffects(effects)) { addFlags(s, effects); out.push({type: "effects", annex: annex.id, effects}); }
    if (choice !== undefined) run = {...run, choice};
    const target = next ?? run.step + 1;
    if (target === "end" || target >= annex.steps.length) finish(annex, run, run.choice);
    else enter(annex, target, run);
  }
  return {state: s, events: out};
}

/** What a side mission shows now: its title, the text of its step, how far the step is, and whether the objective holds.
 * Null when it is not under way. */
export function islesStoryAnnexViewV2(rules: IslesStoryAnnexesRulesV2, state: IslesStoryAnnexesStateV2, annexId: string):
  {title: string; text: string; progress: string; objective: string; kept: boolean} | null {
  const annex = rules.annexes.find(item => item.id === annexId), run = state.active[annexId];
  if (!annex || !run) return null;
  const step = annex.steps[run.step];
  const progress = step.seconds !== undefined ? Math.floor(run.seconds) + " / " + step.seconds + " s"
    : step.count !== undefined && step.count > 1 ? run.count + " / " + step.count : "";
  return {title: annex.title, text: step.text, progress, objective: annex.objective.text, kept: !run.lost};
}

/** The anchors a side mission is played at (the ones of its cast, and the ones its patterns name). */
export function islesStoryAnnexAnchorsV2(rules: IslesStoryAnnexesRulesV2, annexId: string): string[] {
  const annex = rules.annexes.find(item => item.id === annexId);
  if (!annex) return [];
  const named = new Set(annex.cast.map(cast => cast.anchor));
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) {
      if (key === "anchor" && typeof item === "string") named.add(item); else visit(item);
    }
  };
  visit(annex);
  return [...named].filter(id => rules.anchors[id] !== undefined);
}
