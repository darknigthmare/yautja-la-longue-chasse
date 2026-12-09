/** Presentation follows the final, collision/leash-constrained position. This
 * state is ephemeral: initialise it again for a new hunt or a restored scene. */
export interface HuntHoundMotionV4 {
  houndId: string;
  x: number;
  y: number;
  distance: number;
  speed: number;
  moving: boolean;
  dead: boolean;
  incapacitated: boolean;
}

export interface HuntHoundMotionSampleV4 {
  houndId: string;
  x: number;
  y: number;
  deltaSeconds: number;
  dead: boolean;
  incapacitated?: boolean;
  paused?: boolean;
  /** Scene restore/placement is not a step taken by the animal. */
  discontinuous?: boolean;
}

export type HuntHoundPoseV4 = "idle" | "moving" | "bite" | "tracking" | "alert" | "incapacitated" | "dead";
export type HuntHoundTrackingPresentationV4 = "idle" | "seeking" | "following" | "sniffing" | "lost" | "blocked";

export const HUNT_HOUND_MOTION_V4 = Object.freeze({
  /** Two delivered stride drawings, one every 36 world units. */
  strideDistance: 36,
  minimumSpeed: 4,
  /** Above any native hound speed; catches scene placement and corrections. */
  maximumSpeed: 480,
  maximumStepSeconds: 0.25,
  bitePoseCooldown: 0.64,
});

/** Sample once after movement, leash constraint and damage have all resolved.
 * No wall clock, desired velocity or remote target can advance a stride. */
export function stepHuntHoundMotionV4(
  previous: HuntHoundMotionV4 | null | undefined,
  sample: HuntHoundMotionSampleV4,
): HuntHoundMotionV4 | null {
  if (!sample.houndId || ![sample.x, sample.y].every(Number.isFinite)) {
    return previous ? { ...previous, speed: 0, moving: false } : null;
  }
  const sameAnimal = previous?.houndId === sample.houndId;
  const dead = sample.dead || !!(sameAnimal && previous?.dead);
  const next: HuntHoundMotionV4 = {
    houndId: sample.houndId, x: sample.x, y: sample.y,
    distance: sameAnimal && Number.isFinite(previous?.distance) ? Math.max(0, previous!.distance) : 0,
    speed: 0, moving: false, dead, incapacitated: !dead && sample.incapacitated === true,
  };
  if (!sameAnimal || !previous || dead || next.incapacitated || sample.discontinuous) return next;
  if (sample.paused) {
    // Keep the displayed frame frozen, even if the caller still samples pause.
    return { ...next, moving: previous.moving };
  }
  const dt = sample.deltaSeconds;
  if (!Number.isFinite(dt) || dt <= 0 || dt > HUNT_HOUND_MOTION_V4.maximumStepSeconds) return next;
  const travelled = Math.hypot(sample.x - previous.x, sample.y - previous.y);
  const speed = travelled / dt;
  if (!Number.isFinite(speed) || speed > HUNT_HOUND_MOTION_V4.maximumSpeed) return next;
  next.speed = speed;
  if (speed >= HUNT_HOUND_MOTION_V4.minimumSpeed) {
    next.distance += travelled;
    next.moving = true;
  }
  return next;
}

/** Missing distance deliberately produces no walk animation. */
export function huntHoundStrideFrameV4(distance: number | null | undefined): 0 | 1 | null {
  if (typeof distance !== "number" || !Number.isFinite(distance) || distance < 0) return null;
  return Math.floor(distance / HUNT_HOUND_MOTION_V4.strideDistance) % 2 === 0 ? 0 : 1;
}

/** A wounded animal can still walk home. Only an explicit incapacity stops its
 * gait; death always wins over a stale bite cooldown or tracking order. */
export function huntHoundPoseV4(input: {
  motion?: HuntHoundMotionV4 | null;
  dead?: boolean;
  incapacitated?: boolean;
  biteCooldown?: number;
  trackingPhase?: HuntHoundTrackingPresentationV4 | null;
  alert?: boolean;
}): HuntHoundPoseV4 {
  if (input.dead || input.motion?.dead) return "dead";
  if (input.incapacitated || input.motion?.incapacitated) return "incapacitated";
  if (Number.isFinite(input.biteCooldown) && input.biteCooldown! > HUNT_HOUND_MOTION_V4.bitePoseCooldown) return "bite";
  if (input.motion?.moving) return "moving";
  if (input.trackingPhase === "seeking" || input.trackingPhase === "following" || input.trackingPhase === "sniffing") return "tracking";
  if (input.alert || input.trackingPhase === "lost" || input.trackingPhase === "blocked") return "alert";
  return "idle";
}
