/**
 * The Isles V2 · the written scenes of the Bible, played in the world (decision of 13 December 2026: « scènes I-SC :
 * jouées dans le monde »). Texts: docs/campagne/ISLES_FICHES_MISSIONS_20261122.md, section 6; list, moments and lengths:
 * docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md, section 17. Data: app/game/data/islesStoryScenesV2.json.
 *
 * A scene is no film: the hunter keeps moving while it plays. Each scene is a small state machine
 * (ISLES_STORY_SCENE_TRANSITIONS_V2): it waits for its trigger (a place, a step of a mission, a choice, a season), then
 * goes through its beats in order — an image (a caption), a line (a speaker and what is said), or a wait for something the
 * hunter does (reach the altar, press G) — and ends with its outcome (flags of the world, entries of the codex). One scene
 * plays at a time; the others wait in a queue. Driven by the abstract events of islesStoryEventsV2. Pure and deterministic.
 */
import {islesStoryFindV2, islesStoryMatchesV2, type IslesStoryAnchorV2, type IslesStoryEventV2, type IslesStoryPatternV2} from "./islesStoryEventsV2";

/** One beat of a scene. `image` and `line` last `seconds`; `await` lasts until `until` happens (or `timeoutSeconds`). */
export type IslesStoryBeatV2 =
  | {kind: "image"; text: string; seconds: number}
  | {kind: "line"; speaker: string; text: string; seconds: number}
  | {kind: "await"; text: string; until: IslesStoryPatternV2; timeoutSeconds?: number};

/** What must be true for a scene to start. */
export interface IslesStorySceneRequiresV2 {
  flags?: string[]; notFlags?: string[];
  /** The main mission under way. */
  missionActive?: string;
  missionsDone?: string[]; scenesDone?: string[];
}

export interface IslesStoryOutcomeV2 { flags: string[]; codex: string[] }

export interface IslesStorySceneV2 {
  id: string; title: string;
  /** When the Bible plays it, and how long it gives it (seconds). */
  moment: string; durationSeconds: number;
  /** False when the Bible lists the scene without writing it: it then has images only, never an invented line. */
  written: boolean;
  trigger: IslesStoryPatternV2;
  requires?: IslesStorySceneRequiresV2;
  /** While it plays, this event sends the scene back to waiting (the hunter left): it will play again from its start. */
  abandon?: IslesStoryPatternV2;
  /**
   * While it plays, this event ends the scene at once, counted as played (its outcome given, its remaining beats left unsaid):
   * an arrival does not follow the hunter to another island. A journey into the zone of the anchor its current wait names
   * (the place it sends him to) does not release it.
   */
  release?: IslesStoryPatternV2;
  beats?: IslesStoryBeatV2[];
  /** Field of the triggering event that names the variant played (the three ends of Hale, the six seasons). */
  variantKey?: string;
  variants?: Record<string, {title: string; beats: IslesStoryBeatV2[]; outcome?: IslesStoryOutcomeV2}>;
  outcome: IslesStoryOutcomeV2;
}

/** Shape of islesStoryScenesV2.json. */
export interface IslesStoryScenesRulesV2 { anchors: Record<string, IslesStoryAnchorV2>; scenes: IslesStorySceneV2[] }

export type IslesStorySceneStatusV2 = "idle" | "queued" | "playing" | "done";

/** The transitions a scene may make: idle → queued (trigger), queued → playing (its turn), playing → done (last beat) or
 * playing → idle (abandoned). A done scene never plays again. */
export const ISLES_STORY_SCENE_TRANSITIONS_V2: Readonly<Record<IslesStorySceneStatusV2, readonly IslesStorySceneStatusV2[]>> = {
  idle: ["queued"], queued: ["playing"], playing: ["done", "idle"], done: [],
};

/** The scene that plays: which one (and which variant), the beat, and the seconds spent in the beat. */
export interface IslesStoryActiveSceneV2 { scene: string; variant: string | null; beat: number; seconds: number }

export interface IslesStoryScenesStateV2 {
  active: IslesStoryActiveSceneV2 | null;
  queue: {scene: string; variant: string | null}[];
  /** Keys of the scenes played to their end (`I-SC-08`, or `I-SC-13:ouragan` for a variant). Kept in the profile. */
  done: string[];
  /** Flags of the world the scenes know of (raised by the world or by an outcome). Kept in the profile. */
  flags: string[];
  /** What the scenes know of the main missions. */
  missionActive: string | null; missionsDone: string[];
}

export type IslesStorySceneEventV2 =
  | {type: "sceneStarted"; scene: string; variant: string | null; title: string}
  | {type: "caption"; scene: string; text: string; seconds: number}
  | {type: "line"; scene: string; speaker: string; text: string; seconds: number}
  | {type: "objective"; scene: string; text: string}
  | {type: "sceneAbandoned"; scene: string}
  | {type: "sceneEnded"; scene: string; variant: string | null; flags: string[]; codex: string[]; released?: boolean};

const texts = (value: unknown, limit: number): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && item.length <= 80))].slice(0, limit) : [];

/** A fresh state, or the one kept in a profile (`done` and `flags`; anything else is dropped). Never throws. */
export function createIslesStoryScenesStateV2(saved?: unknown): IslesStoryScenesStateV2 {
  const value = saved && typeof saved === "object" && !Array.isArray(saved) ? saved as Record<string, unknown> : {};
  return {active: null, queue: [], done: texts(value.done, 60), flags: texts(value.flags, 60), missionActive: null, missionsDone: texts(value.missionsDone, 40)};
}

/** What the profile keeps of the scenes. A scene interrupted by the end of the session plays again. */
export function islesStoryScenesSaveV2(state: IslesStoryScenesStateV2): {done: string[]; flags: string[]; missionsDone: string[]} {
  return {done: [...state.done], flags: [...state.flags], missionsDone: [...state.missionsDone]};
}

/** Key a scene is remembered by: its id, and its variant when it has some. */
export function islesStorySceneKeyV2(scene: string, variant: string | null): string {
  return variant === null ? scene : scene + ":" + variant;
}

/** Status of a scene (of one of its variants when `variant` is given). */
export function islesStorySceneStatusV2(state: IslesStoryScenesStateV2, scene: string, variant: string | null = null): IslesStorySceneStatusV2 {
  const same = (item: {scene: string; variant: string | null}) => item.scene === scene && item.variant === variant;
  if (state.done.includes(islesStorySceneKeyV2(scene, variant))) return "done";
  if (state.active && same(state.active)) return "playing";
  return state.queue.some(same) ? "queued" : "idle";
}

/** The beats and the outcome of a scene, for a variant when it has some. */
export function islesStorySceneScriptV2(scene: IslesStorySceneV2, variant: string | null): {title: string; beats: IslesStoryBeatV2[]; outcome: IslesStoryOutcomeV2} {
  const chosen = variant !== null ? scene.variants?.[variant] : undefined;
  if (!chosen) return {title: scene.title, beats: scene.beats ?? [], outcome: scene.outcome};
  return {title: scene.title + " — " + chosen.title, beats: chosen.beats,
    outcome: {flags: [...scene.outcome.flags, ...(chosen.outcome?.flags ?? [])], codex: [...scene.outcome.codex, ...(chosen.outcome?.codex ?? [])]}};
}

function allowed(requires: IslesStorySceneRequiresV2 | undefined, state: IslesStoryScenesStateV2): boolean {
  if (!requires) return true;
  return (requires.flags ?? []).every(flag => state.flags.includes(flag)) && !(requires.notFlags ?? []).some(flag => state.flags.includes(flag)) &&
    (requires.missionActive === undefined || state.missionActive === requires.missionActive) &&
    (requires.missionsDone ?? []).every(id => state.missionsDone.includes(id)) && (requires.scenesDone ?? []).every(id => state.done.includes(id));
}

function present(scene: string, beat: IslesStoryBeatV2, events: IslesStorySceneEventV2[]) {
  if (beat.kind === "image") events.push({type: "caption", scene, text: beat.text, seconds: beat.seconds});
  else if (beat.kind === "line") events.push({type: "line", scene, speaker: beat.speaker, text: beat.text, seconds: beat.seconds});
  else events.push({type: "objective", scene, text: beat.text});
}

/**
 * One step of the scenes. `events` is what happened in the world since the last step, `dt` the seconds passed. Order: the
 * flags and missions told by the events are noted; scenes whose trigger happened join the queue; the scene that plays is
 * abandoned if its `abandon` happened; with no scene playing, the first of the queue starts; then the beats advance (a
 * `skip` event passes an image or a line). Returns the new state and what to show.
 */
export function stepIslesStoryScenesV2(rules: IslesStoryScenesRulesV2, state: IslesStoryScenesStateV2, events: readonly IslesStoryEventV2[], dt: number):
  {state: IslesStoryScenesStateV2; events: IslesStorySceneEventV2[]} {
  const out: IslesStorySceneEventV2[] = [];
  const s: IslesStoryScenesStateV2 = {active: state.active ? {...state.active} : null, queue: [...state.queue], done: [...state.done], flags: [...state.flags],
    missionActive: state.missionActive, missionsDone: [...state.missionsDone]};
  for (const event of events) {
    if (event.type === "flag" && typeof event.flag === "string" && !s.flags.includes(event.flag)) s.flags.push(event.flag);
    if (event.type === "mission" && typeof event.mission === "string") {
      if (event.status === "done") { if (!s.missionsDone.includes(event.mission)) s.missionsDone.push(event.mission); if (s.missionActive === event.mission) s.missionActive = null; }
      else s.missionActive = event.mission;
    }
  }
  // Triggers: a scene joins the queue once, with the variant its event names.
  for (const scene of rules.scenes) {
    if (!allowed(scene.requires, s)) continue;
    for (const event of events) {
      if (islesStoryFindV2(scene.trigger, [event]) === null) continue;
      const named = scene.variantKey !== undefined ? event[scene.variantKey] : null;
      const variant = scene.variants ? (typeof named === "string" && scene.variants[named] ? named : undefined) : null;
      if (variant === undefined || islesStorySceneStatusV2(s, scene.id, variant) !== "idle") continue;
      s.queue.push({scene: scene.id, variant});
    }
  }
  const sceneOf = (id: string) => rules.scenes.find(item => item.id === id);
  // Abandon: back to waiting, to be played again from the start.
  if (s.active) {
    const scene = sceneOf(s.active.scene);
    if (!scene) s.active = null;
    else if (scene.abandon && islesStoryFindV2(scene.abandon, events)) { out.push({type: "sceneAbandoned", scene: scene.id}); s.active = null; }
    else if (scene.release) {
      const script = islesStorySceneScriptV2(scene, s.active.variant), beat = script.beats[s.active.beat];
      const sentTo = beat?.kind === "await" && beat.until.type === "at" && typeof beat.until.anchor === "string" ? rules.anchors[beat.until.anchor]?.zone ?? null : null;
      const leaving = events.find(event => islesStoryMatchesV2(scene.release!, event) && !(sentTo !== null && event.zone === sentTo));
      if (leaving) {
        s.done.push(islesStorySceneKeyV2(scene.id, s.active.variant));
        for (const flag of script.outcome.flags) if (!s.flags.includes(flag)) s.flags.push(flag);
        out.push({type: "sceneEnded", scene: scene.id, variant: s.active.variant, flags: [...script.outcome.flags], codex: [...script.outcome.codex], released: true});
        s.active = null;
      }
    }
  }
  let left = Math.max(0, dt), skip = events.some(event => event.type === "skip"), started = false;
  for (let guard = 0; guard < 200; guard++) {
    if (!s.active) {
      const next = s.queue.shift();
      if (!next) break;
      const scene = sceneOf(next.scene);
      if (!scene) continue;
      const script = islesStorySceneScriptV2(scene, next.variant);
      s.active = {scene: scene.id, variant: next.variant, beat: 0, seconds: 0};
      out.push({type: "sceneStarted", scene: scene.id, variant: next.variant, title: script.title});
      if (script.beats[0]) present(scene.id, script.beats[0], out);
      // A scene that starts in this step spends no time in it: its first beat is shown whole.
      started = true; left = 0;
    }
    const scene = sceneOf(s.active.scene)!, script = islesStorySceneScriptV2(scene, s.active.variant), beat = script.beats[s.active.beat];
    let over = !beat;
    if (beat && beat.kind === "await") {
      s.active.seconds += left;
      const timedOut = beat.timeoutSeconds !== undefined && s.active.seconds >= beat.timeoutSeconds;
      // The event that triggered a scene never also answers its first wait.
      over = (!started && islesStoryFindV2(beat.until, events) !== null) || timedOut;
      left = 0;
    } else if (beat) {
      const need = beat.seconds - s.active.seconds;
      if (skip) { over = true; skip = false; left = 0; }
      else if (left >= need) { over = true; left -= need; }
      else { s.active.seconds += left; left = 0; }
    }
    if (!over) break;
    if (s.active.beat + 1 < script.beats.length) {
      s.active = {...s.active, beat: s.active.beat + 1, seconds: 0};
      present(scene.id, script.beats[s.active.beat], out);
      continue;
    }
    s.done.push(islesStorySceneKeyV2(scene.id, s.active.variant));
    for (const flag of script.outcome.flags) if (!s.flags.includes(flag)) s.flags.push(flag);
    out.push({type: "sceneEnded", scene: scene.id, variant: s.active.variant, flags: [...script.outcome.flags], codex: [...script.outcome.codex]});
    s.active = null;
  }
  return {state: s, events: out};
}

/** What plays now, for the screen: the scene, its title, the beat and how far it is (0 to 1; 0 for a wait). Null when no scene plays. */
export function islesStorySceneViewV2(rules: IslesStoryScenesRulesV2, state: IslesStoryScenesStateV2):
  {scene: string; title: string; beat: IslesStoryBeatV2; progress: number} | null {
  const scene = state.active ? rules.scenes.find(item => item.id === state.active!.scene) : undefined;
  if (!scene || !state.active) return null;
  const script = islesStorySceneScriptV2(scene, state.active.variant), beat = script.beats[state.active.beat];
  if (!beat) return null;
  return {scene: scene.id, title: script.title, beat, progress: beat.kind === "await" ? 0 : Math.min(1, state.active.seconds / Math.max(1e-6, beat.seconds))};
}
