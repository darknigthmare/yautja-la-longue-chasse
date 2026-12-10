import { MAX_MIMICRY_TRAPS_V275 } from "./mimicryTrapsV275";
import type { WorldPoint } from "./worldBlueprints";

/** Local gameplay tuning. Observations expire; they never become permanent scans. */
export const MOTION_DETECTOR_PULSE_SECONDS_V275 = 1;
export const MOTION_DETECTOR_REVEAL_SECONDS_V275 = 2;
export type MotionDetectorPhaseV275 = "flying" | "arming" | "active" | "spent" | "destroyed";
export interface MotionDetectorV275 extends WorldPoint {
  version: 1;
  id: string;
  ownerId: string;
  phase: MotionDetectorPhaseV275;
  origin: WorldPoint;
  destination: WorldPoint;
  flightElapsedSeconds: number;
  flightDurationSeconds: number;
  arcHeightPx: number;
  armingRemainingSeconds: number;
  remainingSeconds: number;
  radiusPx: number;
  pulseInSeconds: number;
  pulseSerial: number;
  lastSteppedAtSeconds: number;
}
export interface MotionDetectorTargetV275 extends WorldPoint {
  id: string;
  alive: boolean;
  active?: boolean;
  friendly?: boolean;
  speed: number;
}
export interface MotionDetectionV275 extends WorldPoint {
  targetId: string;
  /** Simulation time; render this sampled position, not a live hidden target. */
  revealedUntil: number;
}
export interface MotionDetectorStepV275 {
  device: MotionDetectorV275;
  detections: MotionDetectionV275[];
  pulse: boolean;
}
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const point = (value: unknown): value is WorldPoint => object(value) &&
  finite(value.x, -10_000_000, 10_000_000) && finite(value.y, -10_000_000, 10_000_000);
const id = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 160 &&
  !/[\u0000-\u001f]/.test(value) && !["constructor", "prototype", "__proto__"].includes(value);

export function createMotionDetectorV275(input: {
  id: string; ownerId?: string; origin: WorldPoint; destination: WorldPoint; elapsedSeconds: number;
  durationSeconds?: number; rangePx?: number; existingDeviceCount?: number;
}): { ok: true; device: MotionDetectorV275; failure: null } |
  { ok: false; device: null; failure: "invalid" | "device-limit" } {
  if (input.existingDeviceCount !== undefined && (!Number.isInteger(input.existingDeviceCount) ||
      input.existingDeviceCount < 0 || input.existingDeviceCount >= MAX_MIMICRY_TRAPS_V275))
    return { ok: false, device: null, failure: "device-limit" };
  if (!id(input.id) || !id(input.ownerId ?? "hunter") || !point(input.origin) || !point(input.destination) ||
      !finite(input.elapsedSeconds, 0, 1_000_000_000) ||
      (input.durationSeconds !== undefined && !finite(input.durationSeconds, 1, 120)) ||
      (input.rangePx !== undefined && !finite(input.rangePx, 1, 1_500))) return { ok: false, device: null, failure: "invalid" };
  const distance = Math.hypot(input.destination.x - input.origin.x, input.destination.y - input.origin.y);
  return { ok: true, failure: null, device: { version: 1, id: input.id, ownerId: input.ownerId ?? "hunter",
    x: input.origin.x, y: input.origin.y, phase: "flying", origin: { ...input.origin }, destination: { ...input.destination },
    flightElapsedSeconds: 0, flightDurationSeconds: Math.max(.18, Math.min(.85, distance / 680)),
    arcHeightPx: Math.max(32, Math.min(110, distance * .22)), armingRemainingSeconds: .45,
    remainingSeconds: input.durationSeconds ?? 12, radiusPx: input.rangePx ?? 500,
    pulseInSeconds: 0, pulseSerial: 0, lastSteppedAtSeconds: input.elapsedSeconds } };
}
export function cloneMotionDetectorV275(device: MotionDetectorV275): MotionDetectorV275 {
  return { ...device, origin: { ...device.origin }, destination: { ...device.destination } };
}
export function motionDetectorActiveV275(device: MotionDetectorV275): boolean {
  return device.phase !== "spent" && device.phase !== "destroyed";
}
export function restoreMotionDetectorV275(value: unknown): MotionDetectorV275 | null {
  if (!object(value) || value.version !== 1 || !id(value.id) || !id(value.ownerId) || !point(value) ||
      (value.phase !== "flying" && value.phase !== "arming" && value.phase !== "active" && value.phase !== "spent" && value.phase !== "destroyed") ||
      !point(value.origin) || !point(value.destination) || !finite(value.flightDurationSeconds, .18, .85) ||
      !finite(value.flightElapsedSeconds, 0, value.flightDurationSeconds) || !finite(value.arcHeightPx, 0, 110) ||
      !finite(value.armingRemainingSeconds, 0, .45) || !finite(value.remainingSeconds, 0, 120) ||
      !finite(value.radiusPx, 1, 1500) || !finite(value.pulseInSeconds, 0, MOTION_DETECTOR_PULSE_SECONDS_V275) ||
      !Number.isInteger(value.pulseSerial) || !finite(value.pulseSerial, 0, 121) ||
      !finite(value.lastSteppedAtSeconds, 0, 1_000_000_000) ||
      ((value.phase === "flying" || value.phase === "arming") && (value.pulseSerial !== 0 || value.pulseInSeconds !== 0)) ||
      (value.phase === "active" && value.armingRemainingSeconds !== 0) ||
      ((value.phase === "spent" || value.phase === "destroyed") && (value.remainingSeconds !== 0 || value.pulseInSeconds !== 0))) return null;
  return cloneMotionDetectorV275(value as unknown as MotionDetectorV275);
}
export function destroyMotionDetectorV275(device: MotionDetectorV275): MotionDetectorV275 {
  return { ...cloneMotionDetectorV275(device), phase: "destroyed", remainingSeconds: 0, pulseInSeconds: 0 };
}
function flyingPosition(device: MotionDetectorV275, at: number): WorldPoint {
  const ratio = Math.min(1, at / device.flightDurationSeconds);
  return { x: device.origin.x + (device.destination.x - device.origin.x) * ratio,
    y: device.origin.y + (device.destination.y - device.origin.y) * ratio - 4 * device.arcHeightPx * ratio * (1 - ratio) };
}

export function stepMotionDetectorV275(previous: MotionDetectorV275, input: {
  deltaSeconds: number; elapsedSeconds: number; targets: readonly MotionDetectorTargetV275[];
  canDetect?: (device: MotionDetectorV275, target: MotionDetectorTargetV275) => boolean;
  flightCollision?: (from: WorldPoint, to: WorldPoint) => WorldPoint | null;
}): MotionDetectorStepV275 {
  const device = cloneMotionDetectorV275(previous);
  const result: MotionDetectorStepV275 = { device, detections: [], pulse: false };
  if (!motionDetectorActiveV275(device) || !finite(input.deltaSeconds, 0, 300) || input.deltaSeconds === 0 ||
      !finite(input.elapsedSeconds, 0, 1_000_000_000) || input.elapsedSeconds <= device.lastSteppedAtSeconds) return result;
  let delta = Math.min(input.deltaSeconds, input.elapsedSeconds - device.lastSteppedAtSeconds);
  device.lastSteppedAtSeconds = input.elapsedSeconds;
  if (device.phase === "flying") {
    const before = device.flightElapsedSeconds;
    const spent = Math.min(delta, device.flightDurationSeconds - before);
    const subdivisions = Math.max(1, Math.min(64, Math.ceil(spent / (1 / 60))));
    for (let index = 1; index <= subdivisions; index++) {
      const currentTime = before + spent * index / subdivisions;
      const destination = flyingPosition(device, currentTime);
      const collision = input.flightCollision?.({ x: device.x, y: device.y }, destination);
      device.flightElapsedSeconds = currentTime;
      if (collision && point(collision)) {
        device.x = collision.x; device.y = collision.y; device.destination = { ...collision };
        device.phase = "arming";
        return result;
      }
      device.x = destination.x; device.y = destination.y;
    }
    delta = Math.max(0, delta - spent);
    if (device.flightElapsedSeconds + 1e-9 < device.flightDurationSeconds) return result;
    device.flightElapsedSeconds = device.flightDurationSeconds;
    device.phase = "arming";
  }
  if (device.phase === "arming") {
    const spent = Math.min(delta, device.armingRemainingSeconds);
    device.armingRemainingSeconds = Math.max(0, device.armingRemainingSeconds - spent);
    delta = Math.max(0, delta - spent);
    if (device.armingRemainingSeconds > 1e-9) return result;
    device.armingRemainingSeconds = 0;
    device.phase = "active";
  }
  if (delta <= 0) return result;
  device.remainingSeconds = Math.max(0, device.remainingSeconds - delta);
  device.pulseInSeconds = Math.max(0, device.pulseInSeconds - delta);
  if (device.remainingSeconds === 0) {
    device.phase = "spent"; device.pulseInSeconds = 0;
    return result;
  }
  if (device.pulseInSeconds > 0) return result;
  // A delayed frame samples the current world once; never reconstruct missed scans.
  device.pulseSerial++;
  device.pulseInSeconds = MOTION_DETECTOR_PULSE_SECONDS_V275;
  result.pulse = true;
  const seen = new Set<string>();
  for (const target of input.targets) {
    if (!id(target.id) || seen.has(target.id) || target.id === device.ownerId || !target.alive ||
        target.active === false || target.friendly === true || !point(target) ||
        !finite(target.speed, -100_000, 100_000) || Math.abs(target.speed) < 4 ||
        Math.hypot(target.x - device.x, target.y - device.y) > device.radiusPx ||
        !(input.canDetect?.(device, target) ?? true)) continue;
    seen.add(target.id);
    result.detections.push({ targetId: target.id, x: target.x, y: target.y,
      revealedUntil: input.elapsedSeconds + MOTION_DETECTOR_REVEAL_SECONDS_V275 });
    if (result.detections.length >= 128) break;
  }
  return result;
}
