/**
 * The Isles V1 · the game over of the hunter (lot J, decision GD4 of docs/ISLES_DECISIONS_DESIGN_20261215.md: « le chasseur
 * revient au dernier repaire et perd le trophée en cours. Sur l'écran de game over, il peut aussi choisir l'autodestruction.
 * À la réapparition, tout cela n'a jamais eu lieu »). Data: `gameOver` of app/game/data/islesEchecDifficulteV1.json.
 *
 * When the hunter falls the screen opens on two choices: rise at the last lair, or the self-destruct, the gesture of honour
 * (leave the enemy neither the body nor the technology), staged on the screen only. Both end in the same rising. The
 * self-destruct is a presentation: this module gives no damage, no fault, no alert and nothing to save, and the mode applies
 * none. Pure and deterministic; session-only state.
 */
import type {IslesTrophyStateV1} from "./islesTrophyV1";

/** The two choices of the screen. */
export type IslesGameOverChoiceV1 = "rise" | "selfDestruct";

/** One line of the staging of the self-destruct, from `at` seconds after the gesture. */
export interface IslesGameOverBeatV1 { at: number; text: string }

/** The data (`gameOver`). */
export interface IslesGameOverRulesV1 {
  minChoiceSeconds: number;
  /** `lost`: the carried trophies are lost (GD4); `dropped`: they stay where he fell (older rule). */
  carriedTrophies: "lost" | "dropped";
  title: string; subtitle: string;
  rise: {label: string; detail: string; after: string};
  selfDestruct: {label: string; detail: string; seconds: number; beats: IslesGameOverBeatV1[]; after: string};
}

/** The screen: choosing, staging the self-destruct, or done (the mode raises the hunter at the lair). */
export interface IslesGameOverStateV1 {
  phase: "choice" | "selfDestruct" | "done";
  /** Seconds since the screen opened, then since the gesture. */
  seconds: number;
  choice: IslesGameOverChoiceV1 | null;
  /** Trophies the hunter carried when he fell (shown, and lost). */
  carried: number;
}

/** What the screen shows. */
export interface IslesGameOverViewV1 {
  title: string; subtitle: string; phase: IslesGameOverStateV1["phase"]; canChoose: boolean; carried: number;
  options: {id: IslesGameOverChoiceV1; label: string; detail: string}[];
  /** The staging under way: the line of the moment, its progress (0..1), and the glyphs lit on the gauntlet (0..beats). */
  staging: {text: string; progress: number; lit: number; total: number} | null;
}

/** The screen opened by a fall. */
export function openIslesGameOverV1(input: {carried: number}): IslesGameOverStateV1 {
  return {phase: "choice", seconds: 0, choice: null, carried: Math.max(0, Math.floor(input.carried))};
}

/** A choice of the player; refused (state unchanged) before `minChoiceSeconds` or once a choice is made. */
export function chooseIslesGameOverV1(state: IslesGameOverStateV1, rules: IslesGameOverRulesV1, choice: IslesGameOverChoiceV1): IslesGameOverStateV1 {
  if (state.phase !== "choice" || state.seconds < rules.minChoiceSeconds) return state;
  if (choice === "rise") return {...state, phase: "done", choice, seconds: 0};
  if (choice === "selfDestruct") return {...state, phase: "selfDestruct", choice, seconds: 0};
  return state;
}

/** One step: the clock of the screen; the staging ends in the rising. `rise` is true on the step the hunter is to rise, with
 * the line to write in the log. Nothing else comes out: no damage, no fault, no alert, no save. */
export function stepIslesGameOverV1(state: IslesGameOverStateV1, rules: IslesGameOverRulesV1, dt: number): {state: IslesGameOverStateV1; rise: boolean; text: string | null} {
  const seconds = state.seconds + Math.max(0, Number.isFinite(dt) ? dt : 0);
  if (state.phase === "done") return {state, rise: true, text: state.choice === "selfDestruct" ? rules.selfDestruct.after : rules.rise.after};
  if (state.phase === "selfDestruct" && seconds >= rules.selfDestruct.seconds) {
    return {state: {...state, phase: "done", seconds}, rise: true, text: rules.selfDestruct.after};
  }
  return {state: {...state, seconds}, rise: false, text: null};
}

/** What the screen shows now. */
export function islesGameOverViewV1(state: IslesGameOverStateV1, rules: IslesGameOverRulesV1): IslesGameOverViewV1 {
  const beats = rules.selfDestruct.beats;
  let staging: IslesGameOverViewV1["staging"] = null;
  if (state.phase === "selfDestruct" || (state.phase === "done" && state.choice === "selfDestruct")) {
    const lit = beats.filter(beat => beat.at <= state.seconds).length;
    staging = {text: beats[Math.max(0, lit - 1)]?.text ?? "", progress: Math.min(1, state.seconds / Math.max(0.001, rules.selfDestruct.seconds)), lit, total: beats.length};
  }
  return {title: rules.title, subtitle: rules.subtitle, phase: state.phase, canChoose: state.phase === "choice" && state.seconds >= rules.minChoiceSeconds, carried: state.carried,
    options: [{id: "rise", label: rules.rise.label, detail: rules.rise.detail}, {id: "selfDestruct", label: rules.selfDestruct.label, detail: rules.selfDestruct.detail}],
    staging};
}

/** The trophies after the fall: the carried ones lost (GD4), or left to the older drop of islesTrophyV1 (`dropped`). */
export function islesGameOverTrophiesV1<T extends Pick<IslesTrophyStateV1, "carried" | "taking">>(rules: IslesGameOverRulesV1, trophies: T): {trophies: T; lost: number} | null {
  if (rules.carriedTrophies !== "lost") return null;
  return {trophies: {...trophies, carried: [], taking: null}, lost: trophies.carried.length};
}
