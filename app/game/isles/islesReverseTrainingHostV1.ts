/**
 * The Isles · lot AI (Story ISLES-LOT-AI), host of the training hunter of lot AF (I-IA-15, islesReverseHuntTrainingV1) for
 * IslesModeV1. Doc: docs/campagne/ISLES_LOT_AI_ENTRAINEMENT_RECETTES_20261219.md.
 *
 * The local Chasse inversée gives the hunter to the player and the humans to the engine; the engine takes no input for a
 * human. A training match is therefore watched: the hunter of the chosen level plays by the inputs of a player against
 * the team of the engine, and the keys of the player do not reach him. The mode calls this host at a few points only: the
 * step of the match (`step`, in place of stepReverseHuntV1), the keys (`allowsKey`), the HUD (`view`) and the menu
 * (islesReverseTrainingChoicesV1). Texts and values are in islesReverseTrainingHostV1.json.
 *
 * The code in a city: the engine lets a blow or a shot that finds no human of the team fall on a person of the city. The
 * host holds the blade and the plasma while a person without a weapon (a child included) stands inside the reach and the
 * cone of the weapon (islesReverseTrainingCityGuardV1). Nothing is saved.
 */
import hostJson from "../data/islesReverseTrainingHostV1.json";
import livingJson from "../data/islesLivingWorldV1.json";
import type {IslesMapV1} from "./islesMapV1";
import {createReverseTrainingV1, REVERSE_TRAINING_RULES_V1, reverseTrainingDecideV1, reverseTrainingMatchLevelV1, type ReverseTrainingIntentV1, type ReverseTrainingLevelV1,
  type ReverseTrainingRulesV1} from "./islesReverseHuntTrainingV1";
import {stepReverseHuntV1, type ReverseHuntInputV1, type ReverseHuntRulesV1, type ReverseHuntStateV1, type ReverseTuningV1} from "./islesReverseHuntV1";

/** Texts and tunables of the host (islesReverseTrainingHostV1.json; see its note). */
export interface IslesReverseTrainingHostRulesV1 {
  /** The only keys left to the player during a training match (the view). */
  observerKeys: string[];
  /** City maps: no blow nor shot while an unarmed person is within `margin` × the reach of the weapon, in its cone. */
  cityGuard: {enabled: boolean; margin: number};
  menu: {title: string; lead: string; start: string; summary: string; cloak: string; plasma: string; retreat: string; selfDestruct: string};
  hud: {line: string; sensed: string; view: string};
  intents: Record<ReverseTrainingIntentV1, string>;
}

/** The rules of the data. */
export const ISLES_REVERSE_TRAINING_HOST_RULES_V1 = hostJson as unknown as IslesReverseTrainingHostRulesV1;

const CHILD_TYPES = new Set(Object.entries((livingJson as unknown as {people: {types: Record<string, {child?: boolean}>}}).people.types).filter(([, type]) => type.child).map(([id]) => id));
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{([a-z]+)\}/gi, (token, key: string) => key in values ? String(values[key]) : token);
const french = (value: number) => String(value).replace(".", ",");

/** One level offered by the menu. `label`: text of its button; `summary`: what the level perceives and uses, from the data. */
export interface IslesReverseTrainingChoiceV1 { id: string; name: string; label: string; summary: string; byDefault: boolean }

/** The levels of the training hunter, in the order of the data, with the texts of the menu. */
export function islesReverseTrainingChoicesV1(training: ReverseTrainingRulesV1 = REVERSE_TRAINING_RULES_V1,
  host: IslesReverseTrainingHostRulesV1 = ISLES_REVERSE_TRAINING_HOST_RULES_V1): IslesReverseTrainingChoiceV1[] {
  return Object.entries(training.levels).map(([id, level]) => {
    const parts = [fill(host.menu.summary, {level: level.name, sense: french(level.senseMeters), reaction: french(level.reactionSeconds)})];
    if (level.cloak) parts.push(host.menu.cloak);
    if (level.plasma) parts.push(host.menu.plasma);
    if (level.retreatBelow > 0) parts.push(fill(host.menu.retreat, {retreat: Math.round(level.retreatBelow * 100)}));
    if (level.selfDestruct) parts.push(host.menu.selfDestruct);
    return {id, name: level.name, label: fill(host.menu.start, {level: level.name}), summary: parts.join(" · ") + ".", byDefault: id === training.default};
  });
}

/**
 * The inputs of the training hunter after the guard of the city. On a map without a city, or with the guard off, the same
 * object is returned. On a city map the blade (`strike`) and the plasma are dropped while a living person of the city
 * without a weapon, or a child whatever the data says of it, stands within `margin` × the reach of the weapon and inside
 * its cone: the engine would let a blow that finds no human of the team fall on that person.
 */
export function islesReverseTrainingCityGuardV1(state: ReverseHuntStateV1, input: ReverseHuntInputV1, rules: ReverseHuntRulesV1,
  host: IslesReverseTrainingHostRulesV1 = ISLES_REVERSE_TRAINING_HOST_RULES_V1): ReverseHuntInputV1 {
  if (!state.city || !host.cityGuard.enabled || (!input.strike && !input.plasma)) return input;
  const a = state.yautja.actor, Y = rules.yautja;
  const exposed = (range: number, coneDot: number) => state.city!.people.people.some(person => {
    if (person.dead || person.aboard || (person.armed && !CHILD_TYPES.has(person.type))) return false;
    const d = Math.hypot(person.x - a.x, person.z - a.z);
    if (d > range * host.cityGuard.margin) return false;
    return d < 0.6 || (Math.sin(a.facing) * (person.x - a.x) + Math.cos(a.facing) * (person.z - a.z)) / d >= coneDot;
  });
  const strike = input.strike && !exposed(Y.strikeRange, Y.strikeArcDot), plasma = input.plasma && !exposed(Y.plasmaRange, Y.plasmaConeDot);
  return strike === input.strike && plasma === input.plasma ? input : {...input, strike, plasma};
}

/** What the HUD and the QA read of a training match. `sensed`: humans the mask of the level gives him now; `coups`, `tirs`:
 * blows and shots he gave since the start; `retenus`: blows and shots held by the guard of the city. */
export interface IslesReverseTrainingViewV1 {
  levelId: string; level: string; intent: ReverseTrainingIntentV1; sensed: number; coups: number; tirs: number; retenus: number; line: string;
  /** Lot AM (QA): when the rule last saw a hit on the hunter (match seconds; null: never), as its own memory holds it. The
   * rule decides before the engine plays the step: a hit of that very step is seen one step later. */
  hurtAt: number | null;
}

/** The host of one training match: see each member. */
export interface IslesReverseTrainingHostV1 {
  /** Id and values of the level played (the default one for an unknown id). */
  levelId: string; level: ReverseTrainingLevelV1;
  /** Line shown when the player asks for another view than the one above the hunter. */
  viewNotice: string;
  /** One step of the match, with the signature of stepReverseHuntV1: the inputs of the player are ignored, the training
   * hunter decides, the guard of the city passes, the engine plays. */
  step(state: ReverseHuntStateV1, playerInput: ReverseHuntInputV1, map: IslesMapV1, rules: ReverseHuntRulesV1, tuning: ReverseTuningV1, dt: number): ReverseHuntStateV1;
  /** Whether a key of the player is let through during the match (the view only). */
  allowsKey(code: string): boolean;
  /** What the hunter is doing, for the HUD and the QA. */
  view(state: ReverseHuntStateV1): IslesReverseTrainingViewV1;
}

/**
 * Builds the host of a training match for a level id of islesReverseHuntTrainingV1.json. Null without an id: the ordinary
 * Chasse inversée, where the player is the hunter, is left as it is.
 */
export function createIslesReverseTrainingHostV1(levelId: string | null | undefined, training: ReverseTrainingRulesV1 = REVERSE_TRAINING_RULES_V1,
  host: IslesReverseTrainingHostRulesV1 = ISLES_REVERSE_TRAINING_HOST_RULES_V1): IslesReverseTrainingHostV1 | null {
  if (!levelId) return null;
  // Lot AR: the level with the pace of a training match (training.match.levels; absent: the level of the data, as before).
  const id = training.levels[levelId] ? levelId : training.default, level = reverseTrainingMatchLevelV1(id, training);
  let memory = createReverseTrainingV1(), coups = 0, tirs = 0, retenus = 0;
  return {
    levelId: id, level, viewNotice: host.hud.view,
    step(state, _playerInput, map, rules, tuning, dt) {
      if (state.outcome) return state;
      const decided = reverseTrainingDecideV1(state, map, rules, level, memory, training);
      const input = islesReverseTrainingCityGuardV1(state, decided.input, rules, host);
      memory = decided.memory;
      retenus += (decided.input.strike && !input.strike ? 1 : 0) + (decided.input.plasma && !input.plasma ? 1 : 0);
      if (input.strike) coups++;
      if (input.plasma) tirs++;
      return stepReverseHuntV1(state, input, map, rules, tuning, dt);
    },
    allowsKey: code => host.observerKeys.includes(code),
    view(state) {
      const a = state.yautja.actor;
      const sensed = state.humans.filter(h => (h.status === "active" || h.status === "downed") && Math.hypot(h.x - a.x, h.z - a.z) <= level.senseMeters).length;
      const line = fill(host.hud.line, {level: level.name, intent: host.intents[memory.intent] ?? memory.intent}) +
        (sensed > 0 ? fill(host.hud.sensed, {count: sensed, sense: french(level.senseMeters)}) : "");
      return {levelId: id, level: level.name, intent: memory.intent, sensed, coups, tirs, retenus, line, hurtAt: Number.isFinite(memory.hurtAt) ? memory.hurtAt : null};
    },
  };
}
