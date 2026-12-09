import { CONGO_VOICES, congoVoiceRecorded } from "./earthCongoVoice";
import type { GameSfxId } from "../sound";
import type { HuntTrap, NoiseEvent, TrapTarget } from "./huntSystems";
import type { WorldPoint } from "./worldBlueprints";

/** LLH's programmable mimicry is an adaptation, not a claim about a PHG menu. */
export type MimicryClipIdV275 = "yautja-click" | "yautja-roar" |
  "congo-releve" | "congo-pirogue" | "congo-guetteur";
export interface MimicryClipV275 {
  readonly id: MimicryClipIdV275;
  readonly label: string;
  /** Reserved simulation playback window; not a measured recording duration. */
  readonly playbackSeconds: number;
  readonly soundId: GameSfxId | null;
  readonly recordingPath: string | null;
  readonly requiresCapture: boolean;
}
export const MIMICRY_CLIPS_V275: readonly MimicryClipV275[] = Object.freeze([
  Object.freeze({ id: "yautja-click" as const, label: "Cliquetis du chasseur", playbackSeconds: 1.1,
    soundId: "yautja-click" as const, recordingPath: null, requiresCapture: false }),
  Object.freeze({ id: "yautja-roar" as const, label: "Rugissement du chasseur", playbackSeconds: 2.1,
    soundId: "yautja-roar" as const, recordingPath: null, requiresCapture: false }),
  ...CONGO_VOICES.map(voice => Object.freeze({
    id: `congo-${voice.id}` as MimicryClipIdV275, label: `Capture · ${voice.title}`,
    playbackSeconds: 8, soundId: null,
    recordingPath: `/game/interface/v212/terre-voix/${voice.id}-voix.mp3`, requiresCapture: true,
  })),
]);
export const MAX_MIMICRY_TRAPS_V275 = 12;
export const MIMICRY_HEARING_RADIUS_V275 = 460;
export type MimicryTriggerV275 = "proximity" | "armed" | "repeat";
export interface MimicryConfigurationV275 {
  readonly clipId: MimicryClipIdV275;
  readonly trigger: MimicryTriggerV275;
}
export const DEFAULT_MIMICRY_CONFIGURATION_V275: Readonly<MimicryConfigurationV275> = Object.freeze({
  clipId: "yautja-click", trigger: "proximity",
});

export function mimicryClipV275(id: unknown): MimicryClipV275 | null {
  return MIMICRY_CLIPS_V275.find(clip => clip.id === id) ?? null;
}
export function availableMimicryClipsV275(completed: readonly string[]): readonly MimicryClipV275[] {
  const recorded = new Set(CONGO_VOICES.filter(voice => congoVoiceRecorded(voice, completed))
    .map(voice => `congo-${voice.id}`));
  return MIMICRY_CLIPS_V275.filter(clip => !clip.requiresCapture || recorded.has(clip.id));
}
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const identifier = (value: unknown): value is string => typeof value === "string" &&
  value.length > 0 && value.length <= 160 && !/[\u0000-\u001f]/.test(value) &&
  !["__proto__", "constructor", "prototype"].includes(value);
const point = (value: unknown): value is WorldPoint => object(value) &&
  finite(value.x, -10_000_000, 10_000_000) && finite(value.y, -10_000_000, 10_000_000);
const trigger = (value: unknown): value is MimicryTriggerV275 =>
  value === "proximity" || value === "armed" || value === "repeat";
const clipAllowed = (clip: MimicryClipV275, available: readonly string[] | undefined) =>
  !clip.requiresCapture || available?.includes(clip.id) === true;

/** Unavailable captures fall back to a known preset; this never grants a recording. */
export function normalizeMimicryConfigurationV275(
  value: unknown, availableClipIds?: readonly string[],
): MimicryConfigurationV275 {
  const clip = object(value) ? mimicryClipV275(value.clipId) : null;
  return {
    clipId: clip && clipAllowed(clip, availableClipIds) ? clip.id : DEFAULT_MIMICRY_CONFIGURATION_V275.clipId,
    trigger: object(value) && trigger(value.trigger) ? value.trigger : DEFAULT_MIMICRY_CONFIGURATION_V275.trigger,
  };
}

export type MimicryTrapPhaseV275 = "flying" | "arming" | "armed" | "triggered" | "spent" | "destroyed";
export type MimicryPlacementV275 = "throw" | "ground" | "corpse";
export interface MimicryCorpseAnchorV275 {
  corpseId: string;
  offsetX: number;
  offsetY: number;
}
export interface MimicryAnchorV275 extends WorldPoint {
  id: string;
  available?: boolean;
}
export interface MimicryTrapStateV275 {
  version: 1;
  phase: MimicryTrapPhaseV275;
  placement: MimicryPlacementV275;
  configuration: MimicryConfigurationV275;
  origin: WorldPoint;
  destination: WorldPoint;
  flightElapsedSeconds: number;
  flightDurationSeconds: number;
  arcHeightPx: number;
  armingRemainingSeconds: number;
  playbackRemainingSeconds: number;
  nextPulseInSeconds: number;
  pulseSerial: number;
  /** Same simulation tick, pause and checkpoint re-read cannot emit twice. */
  lastSteppedAtSeconds: number;
  anchor: MimicryCorpseAnchorV275 | null;
}
export interface MimicryHuntTrapV275 extends HuntTrap {
  kind: "audio-decoy" | "snare";
  mimicryV275: MimicryTrapStateV275;
}
export interface MimicryTrapAudioV275 extends WorldPoint {
  id: string;
  deviceId: string;
  clipId: MimicryClipIdV275;
  serial: number;
  playbackSeconds: number;
}
export interface MimicryTrapStepV275 {
  trap: MimicryHuntTrapV275;
  audio: MimicryTrapAudioV275 | null;
  noise: NoiseEvent | null;
  decoyPulse: WorldPoint | null;
  restrainedTargetId: string | null;
  restraintSeconds: number;
}

export function cloneMimicryTrapV275(trap: MimicryHuntTrapV275): MimicryHuntTrapV275 {
  const state = trap.mimicryV275;
  return { ...trap, mimicryV275: { ...state,
    configuration: { ...state.configuration }, origin: { ...state.origin }, destination: { ...state.destination },
    anchor: state.anchor ? { ...state.anchor } : null } };
}
export function mimicryTrapActiveV275(trap: MimicryHuntTrapV275): boolean {
  return trap.mimicryV275.phase !== "spent" && trap.mimicryV275.phase !== "destroyed";
}

/** Validate before consuming an inventory charge. The registry owns media paths. */
export function createMimicryTrapV275(input: {
  id: string; ownerId: string; kind: "audio-decoy" | "snare";
  origin: WorldPoint; destination: WorldPoint; facing: -1 | 1; elapsedSeconds: number;
  configuration: MimicryConfigurationV275; placement: MimicryPlacementV275;
  anchor?: MimicryCorpseAnchorV275 | null; availableClipIds?: readonly string[];
  durationSeconds?: number; existingDeviceCount?: number;
}): { ok: true; trap: MimicryHuntTrapV275; failure: null } |
  { ok: false; trap: null; failure: "invalid" | "unavailable-clip" | "device-limit" } {
  const clip = mimicryClipV275(input.configuration?.clipId);
  if (!clip || !clipAllowed(clip, input.availableClipIds)) return { ok: false, trap: null, failure: "unavailable-clip" };
  if (input.existingDeviceCount !== undefined && (!Number.isInteger(input.existingDeviceCount) ||
      input.existingDeviceCount < 0 || input.existingDeviceCount >= MAX_MIMICRY_TRAPS_V275))
    return { ok: false, trap: null, failure: "device-limit" };
  if (!identifier(input.id) || !identifier(input.ownerId) || !point(input.origin) || !point(input.destination) ||
      !["audio-decoy", "snare"].includes(input.kind) || ![-1, 1].includes(input.facing) ||
      !finite(input.elapsedSeconds, 0, 1_000_000_000) || !trigger(input.configuration.trigger) ||
      !["throw", "ground", "corpse"].includes(input.placement) ||
      (input.kind === "snare" && input.placement === "corpse") ||
      (input.durationSeconds !== undefined && !finite(input.durationSeconds, 1, 300)) ||
      (input.placement === "corpse" ? !validAnchor(input.anchor) : input.anchor != null))
    return { ok: false, trap: null, failure: "invalid" };
  const throwing = input.placement === "throw";
  const range = Math.hypot(input.destination.x - input.origin.x, input.destination.y - input.origin.y);
  return { ok: true, failure: null, trap: {
    id: input.id, ownerId: input.ownerId, kind: input.kind, facing: input.facing,
    x: throwing ? input.origin.x : input.destination.x, y: throwing ? input.origin.y : input.destination.y,
    armed: false, triggered: false,
    remainingSeconds: input.durationSeconds ?? 120, radius: input.kind === "snare" ? 76 : 132,
    concealment: input.kind === "snare" ? .82 : .4, targetId: null,
    mimicryV275: { version: 1, phase: throwing ? "flying" : "arming", placement: input.placement,
      configuration: { clipId: clip.id, trigger: input.configuration.trigger }, origin: { ...input.origin },
      destination: { ...input.destination }, flightElapsedSeconds: 0,
      flightDurationSeconds: throwing ? Math.max(.18, Math.min(.85, range / 680)) : 0,
      arcHeightPx: throwing ? Math.max(32, Math.min(110, range * .22)) : 0,
      armingRemainingSeconds: .55, playbackRemainingSeconds: 0, nextPulseInSeconds: 0,
      pulseSerial: 0, lastSteppedAtSeconds: input.elapsedSeconds,
      anchor: input.anchor ? { ...input.anchor } : null },
  } };
}

function validAnchor(value: unknown): value is MimicryCorpseAnchorV275 {
  return object(value) && identifier(value.corpseId) &&
    finite(value.offsetX, -500, 500) && finite(value.offsetY, -500, 500);
}
const PHASES: readonly string[] = ["flying", "arming", "armed", "triggered", "spent", "destroyed"];

/** Restore IDs and timers, never callbacks, arbitrary media URLs or pending audio events. */
export function restoreMimicryTrapV275(value: unknown, availableClipIds?: readonly string[]): MimicryHuntTrapV275 | null {
  if (!object(value) || !object(value.mimicryV275)) return null;
  const state = value.mimicryV275;
  const config = state.configuration;
  const clip = object(config) ? mimicryClipV275(config.clipId) : null;
  if (!clip || !object(config) || !trigger(config.trigger) ||
      (availableClipIds !== undefined && !clipAllowed(clip, availableClipIds)) ||
      state.version !== 1 || typeof state.phase !== "string" || !PHASES.includes(state.phase) ||
      (state.placement !== "throw" && state.placement !== "ground" && state.placement !== "corpse") ||
      (value.kind === "snare" && state.placement === "corpse") ||
      !identifier(value.id) || !identifier(value.ownerId) || !point(value) ||
      (value.kind !== "audio-decoy" && value.kind !== "snare") || (value.facing !== -1 && value.facing !== 1) ||
      typeof value.armed !== "boolean" || typeof value.triggered !== "boolean" ||
      !finite(value.remainingSeconds, 0, 300) || !finite(value.radius, 1, 200) ||
      !finite(value.concealment, 0, 1) || (value.targetId !== null && !identifier(value.targetId)) ||
      !point(state.origin) || !point(state.destination) || !finite(state.flightElapsedSeconds, 0, .85) ||
      !finite(state.flightDurationSeconds, 0, .85) || state.flightElapsedSeconds > state.flightDurationSeconds ||
      !finite(state.arcHeightPx, 0, 110) || !finite(state.armingRemainingSeconds, 0, .55) ||
      !finite(state.playbackRemainingSeconds, 0, clip.playbackSeconds) ||
      !finite(state.nextPulseInSeconds, 0, Math.max(4.5, clip.playbackSeconds + 1.5)) ||
      !Number.isInteger(state.pulseSerial) || !finite(state.pulseSerial, 0, 1024) ||
      !finite(state.lastSteppedAtSeconds, 0, 1_000_000_000) ||
      (state.placement === "corpse" ? !validAnchor(state.anchor) : state.anchor !== null) ||
      (state.phase === "flying" && (state.placement !== "throw" || state.flightDurationSeconds <= 0)) ||
      (state.phase === "triggered" && (state.pulseSerial === 0 || state.playbackRemainingSeconds <= 0)) ||
      ((state.phase === "flying" || state.phase === "arming") &&
        (value.armed || value.triggered || state.pulseSerial !== 0 || value.targetId !== null)) ||
      ((state.phase === "armed" || state.phase === "triggered") &&
        (value.armed !== (value.targetId === null) || value.triggered !== (state.pulseSerial > 0))) ||
      (state.pulseSerial === 0 && (state.playbackRemainingSeconds !== 0 || value.triggered)) ||
      ((state.phase === "destroyed" || state.phase === "spent") &&
        (value.armed || value.remainingSeconds !== 0 || state.playbackRemainingSeconds !== 0))) return null;
  const restored = cloneMimicryTrapV275(value as unknown as MimicryHuntTrapV275);
  // Keep the accepted selection, discarding untrusted fields such as a saved URL.
  restored.mimicryV275.configuration = { clipId: clip.id, trigger: config.trigger };
  return restored;
}
export function isMimicryTrapV275(value: unknown): value is MimicryHuntTrapV275 {
  return restoreMimicryTrapV275(value) !== null;
}
export function destroyMimicryTrapV275(trap: MimicryHuntTrapV275): MimicryHuntTrapV275 {
  const next = cloneMimicryTrapV275(trap);
  next.armed = false;
  next.remainingSeconds = 0;
  next.mimicryV275.phase = "destroyed";
  next.mimicryV275.playbackRemainingSeconds = 0;
  next.mimicryV275.nextPulseInSeconds = 0;
  return next;
}
function finish(trap: MimicryHuntTrapV275): void {
  trap.armed = false;
  trap.remainingSeconds = 0;
  trap.mimicryV275.phase = "spent";
  trap.mimicryV275.playbackRemainingSeconds = 0;
  trap.mimicryV275.nextPulseInSeconds = 0;
}
function flightPoint(state: MimicryTrapStateV275, elapsed: number): WorldPoint {
  const progress = Math.min(1, elapsed / state.flightDurationSeconds);
  return { x: state.origin.x + (state.destination.x - state.origin.x) * progress,
    y: state.origin.y + (state.destination.y - state.origin.y) * progress -
      4 * state.arcHeightPx * progress * (1 - progress) };
}

/** Detection and collision callbacks use the current world, not a stale target selection. */
export function stepMimicryTrapV275(previous: MimicryHuntTrapV275, input: {
  deltaSeconds: number; elapsedSeconds: number;
  targets: readonly (TrapTarget & { active?: boolean; friendly?: boolean })[];
  anchors?: readonly MimicryAnchorV275[];
  canTrigger?: (trap: MimicryHuntTrapV275, target: TrapTarget) => boolean;
  flightCollision?: (from: WorldPoint, to: WorldPoint) => WorldPoint | null;
}): MimicryTrapStepV275 {
  let trap = cloneMimicryTrapV275(previous);
  const result: MimicryTrapStepV275 = { trap, audio: null, noise: null, decoyPulse: null,
    restrainedTargetId: null, restraintSeconds: 0 };
  const state = trap.mimicryV275;
  if (!mimicryTrapActiveV275(trap) || !finite(input.deltaSeconds, 0, 300) || input.deltaSeconds === 0 ||
      !finite(input.elapsedSeconds, 0, 1_000_000_000) || input.elapsedSeconds <= state.lastSteppedAtSeconds) return result;
  let delta = Math.min(input.deltaSeconds, input.elapsedSeconds - state.lastSteppedAtSeconds);
  state.lastSteppedAtSeconds = input.elapsedSeconds;

  if (state.anchor) {
    const anchor = input.anchors?.find(candidate => candidate.id === state.anchor!.corpseId &&
      candidate.available !== false && point(candidate));
    if (!anchor) {
      trap = destroyMimicryTrapV275(trap); result.trap = trap; return result;
    }
    trap.x = anchor.x + state.anchor.offsetX;
    trap.y = anchor.y + state.anchor.offsetY;
    state.destination = { x: trap.x, y: trap.y };
  }
  if (state.phase === "flying") {
    const before = state.flightElapsedSeconds;
    const spent = Math.min(delta, state.flightDurationSeconds - before);
    const subdivisions = Math.max(1, Math.min(64, Math.ceil(spent / (1 / 60))));
    let hit = false;
    for (let index = 1; index <= subdivisions; index++) {
      const currentTime = before + spent * index / subdivisions;
      const to = flightPoint(state, currentTime);
      const collision = input.flightCollision?.({ x: trap.x, y: trap.y }, to);
      if (collision && point(collision)) {
        trap.x = collision.x; trap.y = collision.y;
        state.destination = { ...collision };
        state.flightElapsedSeconds = currentTime;
        state.phase = "arming";
        // A collision's fraction is world-owned. Arm on the next step, never early.
        hit = true; break;
      }
      trap.x = to.x; trap.y = to.y;
      state.flightElapsedSeconds = currentTime;
    }
    if (hit) return result;
    delta = Math.max(0, delta - spent);
    if (state.flightElapsedSeconds + 1e-9 < state.flightDurationSeconds) return result;
    state.flightElapsedSeconds = state.flightDurationSeconds;
    state.phase = "arming";
  }
  if (state.phase === "arming") {
    const spent = Math.min(delta, state.armingRemainingSeconds);
    state.armingRemainingSeconds = Math.max(0, state.armingRemainingSeconds - spent);
    delta = Math.max(0, delta - spent);
    if (state.armingRemainingSeconds > 1e-9) return result;
    state.armingRemainingSeconds = 0;
    state.phase = "armed";
    trap.armed = true;
  }
  if (delta <= 0) return result;
  trap.remainingSeconds = Math.max(0, trap.remainingSeconds - delta);
  state.playbackRemainingSeconds = Math.max(0, state.playbackRemainingSeconds - delta);
  state.nextPulseInSeconds = Math.max(0, state.nextPulseInSeconds - delta);
  if (trap.remainingSeconds === 0) { finish(trap); return result; }
  const captured = trap.targetId !== null;
  if (captured && state.playbackRemainingSeconds === 0) { finish(trap); return result; }
  const singleAudioComplete = trap.kind === "audio-decoy" && state.configuration.trigger !== "repeat" &&
    state.pulseSerial > 0 && state.playbackRemainingSeconds === 0;
  if (singleAudioComplete) { finish(trap); return result; }
  if (state.phase === "triggered" && state.playbackRemainingSeconds === 0) state.phase = "armed";

  const target = !captured ? input.targets.filter(candidate => candidate.alive && candidate.active !== false &&
    candidate.friendly !== true && candidate.id !== trap.ownerId && point(candidate) &&
    Math.hypot(candidate.x - trap.x, candidate.y - trap.y) <= trap.radius &&
    (input.canTrigger?.(trap, candidate) ?? true)).sort((a, b) =>
      Math.hypot(a.x - trap.x, a.y - trap.y) - Math.hypot(b.x - trap.x, b.y - trap.y) || a.id.localeCompare(b.id))[0] : null;
  const capture = !!target && (trap.kind === "snare" || state.configuration.trigger === "proximity");
  const firstAutomatic = state.pulseSerial === 0 && state.configuration.trigger !== "proximity";
  const repetition = !captured && state.configuration.trigger === "repeat" &&
    state.nextPulseInSeconds === 0 && state.playbackRemainingSeconds === 0;
  if (!capture && !firstAutomatic && !repetition) return result;

  if (capture && target) {
    trap.targetId = target.id;
    trap.armed = false;
    if (trap.kind === "snare") {
      const resistance = typeof target.trapResistance === "number" && Number.isFinite(target.trapResistance)
        ? Math.max(0, Math.min(1, target.trapResistance)) : 1;
      const speed = typeof target.speed === "number" && Number.isFinite(target.speed) ? Math.max(0, target.speed) : 0;
      result.restrainedTargetId = target.id;
      result.restraintSeconds = Math.max(.75, 5 * (1 - resistance * .65) * (1 - Math.min(1, speed / 500) * .12));
    }
  }
  // Capturing during a repeating call applies the restraint once and lets the
  // current recording finish. It must not restart or overlap that recording.
  if (capture && state.playbackRemainingSeconds > 0) return result;
  // The chosen clip is copied at deployment; changing the player's selection cannot alter it.
  const clip = mimicryClipV275(state.configuration.clipId)!;
  state.pulseSerial++;
  state.phase = "triggered";
  state.playbackRemainingSeconds = clip.playbackSeconds;
  state.nextPulseInSeconds = Math.max(4.5, clip.playbackSeconds + 1.5);
  trap.triggered = true;
  result.audio = { id: `${trap.id}:mimicry:${state.pulseSerial}`, deviceId: trap.id,
    clipId: clip.id, serial: state.pulseSerial, playbackSeconds: clip.playbackSeconds, x: trap.x, y: trap.y };
  result.noise = { id: result.audio.id, sourceId: trap.ownerId, decoyDeviceId: trap.id,
    kind: "vocalization", x: trap.x, y: trap.y, loudness: .86, radius: MIMICRY_HEARING_RADIUS_V275,
    createdAtSeconds: input.elapsedSeconds, durationSeconds: clip.playbackSeconds, highFrequency: .35 };
  result.decoyPulse = { x: trap.x, y: trap.y };
  // Keep audio-only repeating devices armed while their current recording plays.
  trap.armed = trap.targetId === null;
  return result;
}
