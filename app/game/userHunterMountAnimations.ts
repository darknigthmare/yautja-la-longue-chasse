import manifest from "./data/userHunterMountAnimations.json";
import type { RigPoint } from "./hunterRig";

export const USER_MOUNT_GAIT_IDS = ["idle", "walk", "run"] as const;
export type UserMountGaitId = typeof USER_MOUNT_GAIT_IDS[number];
export const USER_MOUNT_CLIP_IDS = [...USER_MOUNT_GAIT_IDS, "attack", "hurt"] as const;
export type UserMountClipId = typeof USER_MOUNT_CLIP_IDS[number];
export const USER_MOUNT_CONTACTS = ["ground", "saddle", "handBack", "handFront", "footBack", "footFront"] as const;
export type UserMountContact = typeof USER_MOUNT_CONTACTS[number];
export type UserMountAnchors = Readonly<Record<UserMountContact, Readonly<RigPoint>>>;
export interface UserMountAnimationFrame {
  readonly id: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly durationMs: number;
  readonly anchors: UserMountAnchors;
  readonly contactSource: "authored-interpreted";
  readonly foregroundSrc?: string;
}
export interface UserMountAnimationClip {
  readonly id: UserMountClipId;
  readonly loop: boolean;
  readonly fps: number;
  readonly frames: readonly UserMountAnimationFrame[];
}
export interface UserMountAnimation {
  readonly id: string;
  readonly name: string;
  readonly fidelityNote: string;
  readonly sourceFacing: "left" | "right";
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly riderScale: number;
  readonly contentBounds?: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly registration: { readonly ground: Readonly<RigPoint>; readonly scaleMode: "shared-per-mount" };
  readonly clips: readonly UserMountAnimationClip[];
}
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown, low: number, high: number): value is number => typeof value === "number" && Number.isFinite(value) && value >= low && value <= high;
const point = (value: unknown, width: number, height: number): value is RigPoint => record(value) && finite(value.x, 0, width) && finite(value.y, 0, height);
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

/** A malformed frame invalidates its whole mount: an incomplete cycle must not silently become playable. */
export function compileUserHunterMountAnimations(raw: unknown): readonly UserMountAnimation[] {
  if (!record(raw) || raw.schemaVersion !== 1 || raw.artStatus !== "generated-unvalidated" || !Array.isArray(raw.mounts)) return [];
  const seen = new Set<string>();
  const mounts: UserMountAnimation[] = [];
  for (const value of raw.mounts) {
    if (!record(value) || !text(value.id) || !/^series02-(rhino|biomech)-rider$/.test(value.id) || seen.has(value.id)
      || !text(value.name) || !text(value.fidelityNote) || !["left", "right"].includes(String(value.sourceFacing))
      || !Number.isInteger(value.frameWidth) || !finite(value.frameWidth, 64, 8192)
      || !Number.isInteger(value.frameHeight) || !finite(value.frameHeight, 64, 8192)
      || !finite(value.riderScale, .05, 20) || !record(value.registration)
      || value.registration.scaleMode !== "shared-per-mount" || !point(value.registration.ground, value.frameWidth, value.frameHeight)
      || !Array.isArray(value.clips)) continue;
    const { frameWidth: width, frameHeight: height } = value;
    const bounds = value.contentBounds;
    if (bounds !== undefined && (!record(bounds) || !finite(bounds.x, 0, width) || !finite(bounds.y, 0, height)
      || !finite(bounds.width, 1, width) || !finite(bounds.height, 1, height)
      || bounds.x + bounds.width > width || bounds.y + bounds.height > height)) continue;
    const clipIds = new Set<string>();
    const clips: UserMountAnimationClip[] = [];
    let invalid = false;
    for (const clip of value.clips) {
      if (!record(clip) || !USER_MOUNT_CLIP_IDS.includes(clip.id as UserMountClipId) || clipIds.has(String(clip.id))
        || typeof clip.loop !== "boolean" || !finite(clip.fps, 1, 60) || !Array.isArray(clip.frames) || !clip.frames.length) { invalid = true; break; }
      const frameIds = new Set<string>();
      const frames: UserMountAnimationFrame[] = [];
      const assetPrefix = `/assets/user-variants/${value.id}/mount-animations/${clip.id}/`;
      const asset = (path: unknown): path is string => text(path) && path.startsWith(assetPrefix)
        && /^[\w.-]+\.png$/.test(path.slice(assetPrefix.length));
      for (const frame of clip.frames) {
        if (!record(frame) || !text(frame.id) || frameIds.has(frame.id) || !asset(frame.src)
          || frame.width !== width || frame.height !== height || !finite(frame.durationMs, 16, 5000)
          || frame.contactSource !== "authored-interpreted" || !record(frame.anchors)
          || !USER_MOUNT_CONTACTS.every(key => point((frame.anchors as Record<string, unknown>)[key], width, height))
          || (frame.foregroundSrc !== undefined && !asset(frame.foregroundSrc))) { invalid = true; break; }
        const anchors = Object.fromEntries(USER_MOUNT_CONTACTS.map(key => [key,
          Object.freeze({ ...(frame.anchors as unknown as UserMountAnchors)[key] })])) as unknown as UserMountAnchors;
        if (anchors.ground.x !== value.registration.ground.x || anchors.ground.y !== value.registration.ground.y) { invalid = true; break; }
        frameIds.add(frame.id);
        frames.push(Object.freeze({ id: frame.id, src: frame.src, width, height, durationMs: frame.durationMs,
          anchors: Object.freeze(anchors), contactSource: "authored-interpreted",
          ...(frame.foregroundSrc ? { foregroundSrc: frame.foregroundSrc } : {}) }));
      }
      if (invalid) break;
      clipIds.add(String(clip.id));
      clips.push(Object.freeze({ id: clip.id as UserMountClipId, loop: clip.loop, fps: clip.fps, frames: Object.freeze(frames) }));
    }
    // Older packs retain their three locomotion cycles. Authored actions are
    // optional, but a malformed supplied action still invalidates the pack.
    if (invalid || !USER_MOUNT_GAIT_IDS.every(id => clipIds.has(id))) continue;
    seen.add(value.id);
    mounts.push(Object.freeze({ id: value.id, name: value.name, fidelityNote: value.fidelityNote,
      sourceFacing: value.sourceFacing as "left" | "right", frameWidth: width, frameHeight: height, riderScale: value.riderScale,
      ...(bounds ? { contentBounds: Object.freeze({ ...bounds }) as unknown as NonNullable<UserMountAnimation["contentBounds"]> } : {}),
      registration: Object.freeze({ ground: Object.freeze({ ...value.registration.ground }), scaleMode: "shared-per-mount" as const }),
      clips: Object.freeze(clips) }));
  }
  return Object.freeze(mounts);
}

export const USER_HUNTER_MOUNT_ANIMATIONS = compileUserHunterMountAnimations(manifest);
export function userHunterMountAnimation(id: unknown): UserMountAnimation | null {
  return USER_HUNTER_MOUNT_ANIMATIONS.find(mount => mount.id === id) ?? null;
}
export const userMountClipDuration = (clip: UserMountAnimationClip): number => clip.frames.reduce((sum, frame) => sum + frame.durationMs, 0);
/** One fixed camera for the full cycle and the on-foot transition, including both display directions. */
export function mountedCompositionBounds(mount: UserMountAnimation, facing: -1 | 1 = 1) {
  const allSaddles = mount.clips.flatMap(clip => clip.frames.map(frame => ({
    x: mount.sourceFacing === "right" ? frame.anchors.saddle.x : mount.frameWidth - frame.anchors.saddle.x,
    y: frame.anchors.saddle.y,
  })));
  const groundX = mount.sourceFacing === "right" ? mount.registration.ground.x : mount.frameWidth - mount.registration.ground.x;
  if (mount.contentBounds) {
    const content = mount.contentBounds;
    const contentLeft = mount.sourceFacing === "right" ? content.x : mount.frameWidth - content.x - content.width;
    // Two legal loadout slots may both contain hand weapons. Their unchanged
    // back-mounted pixels need room beside the rider at the on-foot endpoint.
    // The diagonal Broken Tusk spear is the limiting existing silhouette.
    // Keep this allowance fixed through gaits/transitions and mirror it together.
    const minX = Math.min(contentLeft, Math.min(...allSaddles.map(point => point.x)) - 310 * mount.riderScale);
    const maxX = Math.max(contentLeft + content.width, Math.max(...allSaddles.map(point => point.x)) + 155 * mount.riderScale);
    const minY = Math.min(content.y, Math.min(...allSaddles.map(point => point.y)) - 230 * mount.riderScale);
    const maxY = Math.max(content.y + content.height, mount.registration.ground.y + 20 * mount.riderScale);
    const margin = 20 * mount.riderScale;
    const padX = margin - (facing === 1 ? minX : mount.frameWidth - maxX);
    const padTop = margin - minY;
    return { width: maxX - minX + margin * 2, height: maxY - minY + margin * 2, padX, padTop,
      ground: { x: padX + (facing === 1 ? groundX : mount.frameWidth - groundX), y: padTop + mount.registration.ground.y } };
  }
  const padLeft = Math.max(20 * mount.riderScale, 350 * mount.riderScale - Math.min(...allSaddles.map(point => point.x)));
  const padRight = Math.max(20 * mount.riderScale, Math.max(...allSaddles.map(point => point.x)) + 150 * mount.riderScale - mount.frameWidth);
  const padTop = Math.max(20 * mount.riderScale, 205 * mount.riderScale - Math.min(...allSaddles.map(point => point.y)));
  const padX = facing === 1 ? padLeft : padRight;
  const width = mount.frameWidth + padLeft + padRight;
  const height = mount.frameHeight + padTop + 20 * mount.riderScale;
  return { width, height, padX, padTop, ground: {
    x: padX + (facing === 1 ? groundX : mount.frameWidth - groundX), y: padTop + mount.registration.ground.y,
  } };
}
export interface UserMountSample {
  readonly clip: UserMountAnimationClip;
  readonly frame: UserMountAnimationFrame;
  readonly frameIndex: number;
  readonly phase: number;
  /** Source points normalized to a right-facing composition before any final display reflection. */
  readonly anchors: UserMountAnchors;
}
export function sampleUserMountAnimation(mount: UserMountAnimation, clipId: UserMountClipId, elapsedMs: number): UserMountSample {
  const clip = mount.clips.find(item => item.id === clipId) ?? mount.clips[0];
  const duration = userMountClipDuration(clip);
  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const time = clip.loop ? elapsed % duration : Math.min(duration - Number.EPSILON * duration, elapsed);
  let end = 0;
  const found = clip.frames.findIndex(frame => { end += frame.durationMs; return time < end; });
  const frameIndex = found < 0 ? clip.frames.length - 1 : found;
  const frame = clip.frames[frameIndex];
  const anchors = mount.sourceFacing === "right" ? frame.anchors : Object.fromEntries(USER_MOUNT_CONTACTS.map(key =>
    [key, { x: mount.frameWidth - frame.anchors[key].x, y: frame.anchors[key].y }])) as unknown as UserMountAnchors;
  return { clip, frame, frameIndex, phase: time / duration, anchors };
}

/** Existing ride speed drives visual gait; this never changes movement or grants a new species. */
export function userMountGaitFromSpeed(speed: number, cruiseSpeed: number): UserMountGaitId {
  if (!Number.isFinite(speed) || Math.abs(speed) < 3) return "idle";
  return Math.abs(speed) > Math.max(3, cruiseSpeed) * 1.08 ? "run" : "walk";
}

export type MountedRiderAction = UserMountClipId | "mount" | "dismount";
export const MOUNTED_RIDER_TRANSITION_MS = 1100;
export const MOUNTED_RIDER_HURT_MS = 450;
/** Action time starts at its trigger; locomotion keeps its continuous clock. */
export const mountedActionIsOneShot = (action: MountedRiderAction): boolean => action === "attack" || action === "hurt";
export function mountedActionClipId(mount: UserMountAnimation, action: MountedRiderAction): UserMountClipId {
  return mount.clips.find(clip => clip.id === action)?.id ?? "idle";
}
export function mountedActionDuration(mount: UserMountAnimation, action: MountedRiderAction): number {
  const clip = mount.clips.find(item => item.id === action);
  return clip ? userMountClipDuration(clip) : action === "hurt" ? MOUNTED_RIDER_HURT_MS : MOUNTED_RIDER_TRANSITION_MS;
}
export interface MountedPlayback {
  readonly action: MountedRiderAction;
  readonly elapsedMs: number;
  readonly cycleMs: number;
  readonly seatAmount: number;
  readonly transitionFrom: number;
}
export function createMountedPlayback(action: MountedRiderAction = "idle"): MountedPlayback {
  return { action, elapsedMs: 0, cycleMs: 0, seatAmount: action === "mount" ? 0 : 1, transitionFrom: action === "mount" ? 0 : 1 };
}
export function requestMountedAction(state: MountedPlayback, action: MountedRiderAction): MountedPlayback {
  if (state.action === action && !mountedActionIsOneShot(action)) return state;
  return { ...state, action, elapsedMs: 0, transitionFrom: state.seatAmount };
}
const smooth = (value: number): number => value * value * (3 - 2 * value);
/** The caller supplies active elapsed time: pause, hidden page and reduced motion advance nothing. */
export function advanceMountedPlayback(state: MountedPlayback, elapsedMs: number, paused = false): MountedPlayback {
  if (paused || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return state;
  const dt = Math.min(elapsedMs, 100);
  const elapsed = state.elapsedMs + dt;
  const transition = state.action === "mount" || state.action === "dismount";
  const desiredSeat = state.action === "dismount" ? 0 : 1;
  const seatAmount = transition ? state.transitionFrom + (desiredSeat - state.transitionFrom)
    * smooth(Math.min(1, elapsed / MOUNTED_RIDER_TRANSITION_MS)) : state.seatAmount;
  return { ...state, elapsedMs: elapsed, cycleMs: state.cycleMs + dt, seatAmount };
}

/** Manual inspection advances one authored image, including clips whose images last longer than 100 ms. */
export function advanceMountedFrame(state: MountedPlayback, mount: UserMountAnimation): MountedPlayback {
  const clipId = mountedActionClipId(mount, state.action);
  const oneShot = mountedActionIsOneShot(state.action);
  const currentTime = oneShot ? state.elapsedMs : state.cycleMs;
  const sample = sampleUserMountAnimation(mount, clipId, currentTime);
  const duration = userMountClipDuration(sample.clip);
  const boundary = sample.clip.frames.slice(0, sample.frameIndex + 1).reduce((sum, frame) => sum + frame.durationMs, 0);
  const nextTime = sample.clip.loop ? Math.floor(currentTime / duration) * duration + boundary + 1e-6
    : Math.min(duration, boundary + 1e-6);
  let remaining = nextTime - currentTime;
  if (remaining <= 0) return state;
  let result = state;
  while (remaining > 0) {
    const dt = Math.min(100, remaining);
    result = advanceMountedPlayback(result, dt);
    remaining -= dt;
  }
  return oneShot ? { ...result, elapsedMs: nextTime } : { ...result, cycleMs: nextTime };
}
