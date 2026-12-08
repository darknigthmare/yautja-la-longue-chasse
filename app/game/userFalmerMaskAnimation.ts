import manifest from "./data/userFalmerMaskAnimation.json";
import { userHunterVariantParts, type UserHunterPart } from "./userHunterVariants";
import type { HunterAppearance } from "./types";

export type FalmerMaskMotion = "open" | "close" | "cycle";
export interface FalmerMaskFrame {
  readonly id: string;
  readonly src: string;
  readonly placement: UserHunterPart["placement"];
  readonly kind: "original-endpoint" | "generated-inbetween";
  readonly sha256: string;
}
export interface FalmerPlaybackState {
  readonly frameIndex: number;
  readonly elapsedMs: number;
  readonly direction: 1 | -1;
  readonly loop: boolean;
  readonly playing: boolean;
}
export const FALMER_MASK_ANIMATION = manifest as unknown as {
  readonly name: string;
  readonly partIds: readonly string[];
  readonly frames: readonly FalmerMaskFrame[];
  readonly frameDurationMs: number;
  readonly endpointHoldMs: number;
  readonly fidelityNote: string;
  readonly artStatus: "generated-unvalidated";
};
const LAST = FALMER_MASK_ANIMATION.frames.length - 1;

export function selectedFalmerMask(appearance: Pick<HunterAppearance, "userVariant">): UserHunterPart | null {
  return userHunterVariantParts(appearance).find(part => part.slot === "mask"
    && FALMER_MASK_ANIMATION.partIds.includes(part.id)) ?? null;
}

export function createFalmerPlayback(partId?: string): FalmerPlaybackState {
  const opened = partId === FALMER_MASK_ANIMATION.partIds[1];
  return { frameIndex: opened ? LAST : 0, elapsedMs: 0, direction: opened ? -1 : 1, loop: false, playing: false };
}

/** Changing direction retains the visible authored frame; it never rewrites an equipped part. */
export function requestFalmerMotion(state: FalmerPlaybackState, motion: FalmerMaskMotion): FalmerPlaybackState {
  const direction = motion === "close" || motion === "cycle" && state.frameIndex === LAST ? -1 : 1;
  const endpoint = direction === 1 ? LAST : 0;
  return { ...state, direction, elapsedMs: 0, loop: motion === "cycle", playing: motion === "cycle" || state.frameIndex !== endpoint };
}

export function advanceFalmerPlayback(state: FalmerPlaybackState, deltaMs: number, paused = false): FalmerPlaybackState {
  if (paused || !state.playing || !Number.isFinite(deltaMs) || deltaMs <= 0) return state;
  let frameIndex = state.frameIndex, direction = state.direction;
  let elapsedMs = state.elapsedMs + Math.min(deltaMs, 10000);
  const duration = () => state.loop && (frameIndex === 0 || frameIndex === LAST)
    ? FALMER_MASK_ANIMATION.endpointHoldMs : FALMER_MASK_ANIMATION.frameDurationMs;
  while (elapsedMs >= duration()) {
    elapsedMs -= duration();
    if (frameIndex === LAST && direction === 1) direction = -1;
    if (frameIndex === 0 && direction === -1) direction = 1;
    frameIndex += direction;
    if (!state.loop && (frameIndex === 0 || frameIndex === LAST)) {
      return { ...state, frameIndex, direction, elapsedMs: 0, playing: false };
    }
  }
  return { ...state, frameIndex, direction, elapsedMs };
}

export function stepFalmerFrame(state: FalmerPlaybackState): FalmerPlaybackState {
  const direction = state.frameIndex === LAST ? -1 : state.frameIndex === 0 ? 1 : state.direction;
  return { ...state, frameIndex: state.frameIndex + direction, direction, elapsedMs: 0, playing: false };
}

export function falmerMaskFrameOverride(partId: string, frameIndex: number) {
  if (!FALMER_MASK_ANIMATION.partIds.includes(partId)) return undefined;
  const index = Number.isFinite(frameIndex) ? Math.min(LAST, Math.max(0, Math.trunc(frameIndex))) : 0;
  const frame = FALMER_MASK_ANIMATION.frames[index];
  return { partId, src: frame.src, placement: frame.placement };
}
