import { createMimicryAudioV275, type MimicryAudioControllerV275,
  type MimicryAudioOptionsV275 } from "./mimicryAudioV275";
import { mimicryClipV275, type MimicryClipIdV275 } from "./mimicryTrapsV275";

export interface MimicryPreviewFrameV277 {
  /** Monotonic presentation seconds: the hunt clock remains frozen in this menu. */
  nowSeconds: number;
  paused: boolean;
  alive: boolean;
  hidden: boolean;
}
export interface MimicryPreviewStateV277 {
  clipId: MimicryClipIdV275 | null;
  status: "idle" | "playing" | "unavailable";
}
const IDLE: Readonly<MimicryPreviewStateV277> = Object.freeze({ clipId: null, status: "idle" });
const UNAVAILABLE: Readonly<MimicryPreviewStateV277> = Object.freeze({ clipId: null, status: "unavailable" });
const allowed = (frame: MimicryPreviewFrameV277) => frame.paused && frame.alive && !frame.hidden &&
  Number.isFinite(frame.nowSeconds) && frame.nowSeconds >= 0;
const auditionFrame = (frame: MimicryPreviewFrameV277) => ({
  elapsedSeconds: frame.nowSeconds, listener: { x: 0, y: 0 },
  sources: [{ id: "biomask-audition", x: 0, y: 0 }],
});

/** Private menu audition on the existing effects bus. Each request owns one
 * channel, separate from trap emissions and the hunter's facial performance.
 * It never changes a programme, records a capture or emits a world/AI sound. */
export function createMimicryPreviewV277(options: MimicryAudioOptionsV275 & {
  availableClipIds: readonly string[];
}) {
  const available = new Set(options.availableClipIds);
  let audio: MimicryAudioControllerV275 | null = null;
  let state: Readonly<MimicryPreviewStateV277> = IDLE;
  let closed = false;
  const stop = () => {
    audio?.dispose();
    audio = null;
    state = IDLE;
    return state;
  };
  const update = (frame: MimicryPreviewFrameV277): Readonly<MimicryPreviewStateV277> => {
    if (closed || !allowed(frame)) return stop();
    if (audio) {
      audio.update(auditionFrame(frame));
      if (audio.stats().active === 0) return stop();
    }
    return state;
  };
  return {
    toggle(clipId: string, frame: MimicryPreviewFrameV277): Readonly<MimicryPreviewStateV277> {
      if (closed || !allowed(frame)) return stop();
      // A native ended event may arrive between two rendering frames. Refresh
      // before interpreting this click as a request to stop an existing voice.
      update(frame);
      if (state.clipId === clipId && state.status === "playing") return stop();
      stop();
      const clip = mimicryClipV275(clipId);
      if (!clip || !available.has(clip.id)) { state = UNAVAILABLE; return state; }
      audio = createMimicryAudioV275(options);
      const started = audio.play({ id: "biomask-audition:1", deviceId: "biomask-audition",
        serial: 1, clipId: clip.id, x: 0, y: 0, playbackSeconds: clip.playbackSeconds }, auditionFrame(frame));
      if (!started) { stop(); state = UNAVAILABLE; return state; }
      state = { clipId: clip.id, status: "playing" };
      return state;
    },
    update,
    stop,
    dispose() { if (closed) return; closed = true; stop(); },
    state: () => state,
  };
}
