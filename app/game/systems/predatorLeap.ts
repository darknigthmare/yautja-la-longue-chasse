/**
 * Shared leap intent. Seconds and stamina units only: both the side-view hunt
 * and The Isles own their collision/coordinate systems. This is presentation
 * and live input state, never part of a save/checkpoint.
 */
export const PREDATOR_LEAP = Object.freeze({
  chargeSeconds: 0.65,
  landingSeconds: 0.28,
  minimumStamina: 22,
  maximumStamina: 38,
});

export type PredatorLeapPhase = "idle" | "aim" | "flight" | "land";
export interface PredatorLeapState {
  phase: PredatorLeapPhase;
  charge: number;
  elapsedSeconds: number;
  requiresRelease: boolean;
}
export interface PredatorLeapInput {
  deltaSeconds: number;
  pressed: boolean;
  held: boolean;
  grounded: boolean;
  climbing: boolean;
  stamina: number;
  actionLocked?: boolean;
  suspended?: boolean;
  /** The caller must validate the preview against its actual collision model. */
  landingValid?: boolean;
}
export interface PredatorLeapResult {
  state: PredatorLeapState;
  launch: boolean;
  landed: boolean;
  staminaCost: number;
  cancelled: boolean;
  reason: "stamina" | "support" | "landing" | "locked" | null;
}

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

export function freshPredatorLeapState(options: { requireRelease?: boolean } = {}): PredatorLeapState {
  return { phase: "idle", charge: 0, elapsedSeconds: 0, requiresRelease: options.requireRelease ?? false };
}

export function predatorLeapStaminaCost(charge: number): number {
  return PREDATOR_LEAP.minimumStamina +
    (PREDATOR_LEAP.maximumStamina - PREDATOR_LEAP.minimumStamina) * clamp(Number.isFinite(charge) ? charge : 0, 0, 1);
}

/** Focus/pause discards a prepared release but preserves a leap already in flight. */
export function suspendPredatorLeap(previous: PredatorLeapState): PredatorLeapState {
  return previous.phase === "flight" || previous.phase === "land"
    ? { ...previous, requiresRelease: true }
    : freshPredatorLeapState({ requireRelease: true });
}

export function stepPredatorLeap(previous: PredatorLeapState, input: PredatorLeapInput): PredatorLeapResult {
  if (!Number.isFinite(input.deltaSeconds) || input.deltaSeconds < 0 || !Number.isFinite(input.stamina)) {
    throw new RangeError("Leap requires finite stamina and non-negative simulation seconds");
  }
  const answer = (state: PredatorLeapState, changes: Partial<Omit<PredatorLeapResult, "state">> = {}): PredatorLeapResult =>
    ({ state, launch: false, landed: false, staminaCost: 0, cancelled: false, reason: null, ...changes });
  if (input.suspended) return answer(suspendPredatorLeap(previous), { cancelled: previous.phase === "aim" });
  if (input.actionLocked) return answer(freshPredatorLeapState({ requireRelease: true }), {
    cancelled: previous.phase !== "idle", reason: previous.phase === "aim" || input.pressed ? "locked" : null,
  });
  const released = previous.requiresRelease && input.held;
  if (previous.phase === "flight") {
    return input.grounded || input.climbing
      ? answer({ ...previous, phase: "land", elapsedSeconds: 0, requiresRelease: released }, { landed: true })
      : answer({ ...previous, elapsedSeconds: previous.elapsedSeconds + input.deltaSeconds, requiresRelease: released });
  }
  if (previous.phase === "land") {
    const elapsedSeconds = previous.elapsedSeconds + input.deltaSeconds;
    return answer(elapsedSeconds >= PREDATOR_LEAP.landingSeconds
      ? freshPredatorLeapState({ requireRelease: released })
      : { ...previous, elapsedSeconds, requiresRelease: released });
  }
  if (previous.requiresRelease) return answer(freshPredatorLeapState({ requireRelease: input.held }));

  if (previous.phase === "aim") {
    if (!input.grounded && !input.climbing) return answer(freshPredatorLeapState({ requireRelease: true }), {
      cancelled: true, reason: "support",
    });
    if (input.held) return answer({
      phase: "aim", charge: clamp(previous.charge + input.deltaSeconds / PREDATOR_LEAP.chargeSeconds, 0, 1),
      elapsedSeconds: previous.elapsedSeconds + input.deltaSeconds, requiresRelease: false,
    });
    const staminaCost = predatorLeapStaminaCost(previous.charge);
    const reason = input.stamina < staminaCost ? "stamina" : input.landingValid === false ? "landing" : null;
    if (reason) return answer(freshPredatorLeapState(), { cancelled: true, reason });
    return answer({ ...previous, phase: "flight", elapsedSeconds: 0, requiresRelease: true }, { launch: true, staminaCost });
  }
  if (!input.pressed) return answer(freshPredatorLeapState());
  if (!input.grounded && !input.climbing) return answer(freshPredatorLeapState({ requireRelease: true }), { reason: "support" });
  if (input.stamina < PREDATOR_LEAP.minimumStamina) return answer(freshPredatorLeapState({ requireRelease: true }), { reason: "stamina" });
  return answer({ phase: "aim", charge: 0, elapsedSeconds: 0, requiresRelease: false });
}
