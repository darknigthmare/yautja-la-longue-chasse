/** Presentation only. These source poses do not define a combat fighter,
 * collision shape, attack timing or progression event. */
export const PIT_MASKS_LESSON_SUBJECT = "lmb-silex";
export const PIT_MASKS_LESSON_FRAME_MS = 800;
export const PIT_MASKS_LESSON_SURFACE = { width: 384, height: 384, groundY: 366 } as const;

type PoseAction = {
  id: string;
  label: string;
  frames: readonly string[];
};

type PoseManifest = {
  directory: string;
  width: number;
  height: number;
  subjects: readonly string[];
  actions: readonly PoseAction[];
  subjectActions: readonly (PoseAction & { subject: string; width: number; height: number })[];
};

export type PitMasksLessonFrame = {
  actionId: string;
  actionLabel: string;
  phase: string;
  src: string;
  width: number;
  height: number;
};

/** Use only the nine registered Silex files, in their authored order. The
 * 256-wide poses share the left origin of the 384-wide special, not its centre. */
export function getPitMasksBrokenLessonFrames(poses: PoseManifest): readonly PitMasksLessonFrame[] {
  if (!poses.subjects.includes(PIT_MASKS_LESSON_SUBJECT)) return [];
  const common = ["idle", "walk", "guard"].flatMap(id => {
    const action = poses.actions.find(entry => entry.id === id);
    return action?.frames.map((file, index) => ({
      actionId: action.id,
      actionLabel: action.label,
      phase: `Appui ${index + 1}`,
      src: `${poses.directory}/${PIT_MASKS_LESSON_SUBJECT}/${file}`,
      width: poses.width,
      height: poses.height,
    })) ?? [];
  });
  const special = poses.subjectActions.find(action =>
    action.subject === PIT_MASKS_LESSON_SUBJECT && action.id === "lmb-silex-special-1");
  return [...common, ...(special?.frames.map((file, index) => ({
    actionId: special.id,
    actionLabel: special.label,
    phase: ["Armement", "Estoc", "Rappel"][index] ?? `Pose ${index + 1}`,
    src: `${poses.directory}/${PIT_MASKS_LESSON_SUBJECT}/${file}`,
    width: special.width,
    height: special.height,
  })) ?? [])];
}

export type PitMasksLessonState = {
  index: number;
  status: "idle" | "playing" | "paused" | "complete";
};

export type PitMasksLessonEvent =
  | { type: "play" | "pause" | "tick" | "previous" | "next" }
  | { type: "select"; index: number };

export const INITIAL_PIT_MASKS_LESSON: PitMasksLessonState = { index: 0, status: "idle" };

/** A finite, manually started presentation. Pausing discards the pending delay;
 * resuming gives the current pose its full presentation time again. */
export function advancePitMasksBrokenLesson(
  state: PitMasksLessonState, event: PitMasksLessonEvent, frameCount: number,
): PitMasksLessonState {
  if (frameCount <= 0) return INITIAL_PIT_MASKS_LESSON;
  const last = frameCount - 1;
  if (event.type === "pause") return state.status === "playing" ? { ...state, status: "paused" } : state;
  if (event.type === "play") return {
    index: state.status === "complete" ? 0 : state.index,
    status: "playing",
  };
  if (event.type === "tick") {
    if (state.status !== "playing") return state;
    return state.index < last ? { index: state.index + 1, status: "playing" } : { index: last, status: "complete" };
  }
  const requested = event.type === "select" ? event.index : state.index + (event.type === "next" ? 1 : -1);
  const index = Math.max(0, Math.min(last, Math.trunc(Number.isFinite(requested) ? requested : 0)));
  return { index, status: index === last ? "complete" : "paused" };
}
