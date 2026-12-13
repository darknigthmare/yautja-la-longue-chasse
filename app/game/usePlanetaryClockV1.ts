"use client";

import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { createPlanetaryClockRunnerV1, createPlanetaryClockV1, readPlanetaryClockV1,
  stepPlanetaryClockV1, suspendPlanetaryClockV1, type PlanetaryClockV1 } from './systems/planetaryClockV1';

interface Options {
  ownerCreatedAt: string;
  /** Changes only after an explicit import/reset has been durably confirmed.
   * Ordinary checkpoints must never reset the session's active-time runner. */
  resetKey?: string | number;
  savedClock?: PlanetaryClockV1;
  clockRef: MutableRefObject<PlanetaryClockV1 | null>;
  enabled: boolean;
  paused: boolean;
  /** True only after the campaign owner has confirmed the write. A busy or
   * failed writer returns false and keeps the unsaved interval pending. */
  onCheckpoint: () => boolean;
}

export interface PlanetaryClockCheckpointStateV1 {
  confirmedGameMs: number;
  pending: boolean;
  lastAttemptMonotonicMs: number | null;
}

export function createPlanetaryClockCheckpointStateV1(confirmedGameMs: number): PlanetaryClockCheckpointStateV1 {
  return { confirmedGameMs, pending: false, lastAttemptMonotonicMs: null };
}

/** Confirmation policy shared by periodic samples and suspension events.
 * A refusal cannot consume the interval. Retries use monotonic session time,
 * so a pending write may finish while game time is paused. */
export function attemptPlanetaryClockCheckpointV1(
  previous: PlanetaryClockCheckpointStateV1,
  elapsedGameMs: number,
  nowMonotonicMs: number,
  options: { enabled: boolean; force: boolean },
  write: () => boolean,
): PlanetaryClockCheckpointStateV1 {
  if (!options.enabled || !Number.isFinite(elapsedGameMs) || !Number.isFinite(nowMonotonicMs) ||
      nowMonotonicMs < 0 || elapsedGameMs <= previous.confirmedGameMs) return previous;
  const pending = previous.pending || options.force || elapsedGameMs - previous.confirmedGameMs >= 30_000;
  if (!pending) return previous;
  const sinceAttempt = previous.lastAttemptMonotonicMs === null ? null : nowMonotonicMs - previous.lastAttemptMonotonicMs;
  if (!options.force && sinceAttempt !== null && sinceAttempt >= 0 && sinceAttempt < 1_000)
    return previous.pending ? previous : { ...previous, pending: true };
  let confirmed = false;
  try { confirmed = write() === true; } catch { /* The same interval remains retryable. */ }
  return { confirmedGameMs: confirmed ? elapsedGameMs : previous.confirmedGameMs,
    pending: !confirmed, lastAttemptMonotonicMs: nowMonotonicMs };
}

/** One session-wide monotonic clock. Writes are delegated to the campaign's
 * existing conflict-aware transaction, never to a separate localStorage key. */
export function usePlanetaryClockV1(options: Options): number {
  const live = useRef(options);
  live.current = options;
  const [elapsed, setElapsed] = useState(options.savedClock?.elapsedGameMs ?? 0);
  useEffect(() => {
    const current = live.current;
    const ownerCreatedAt = current.ownerCreatedAt, resetKey = current.resetKey;
    const sameSession = () => live.current.ownerCreatedAt === ownerCreatedAt &&
      Object.is(live.current.resetKey, resetKey);
    const initial = readPlanetaryClockV1(current.savedClock, current.ownerCreatedAt)
      ?? createPlanetaryClockV1(current.ownerCreatedAt);
    let runner = createPlanetaryClockRunnerV1(initial);
    let lastPresentation = -1;
    let checkpointState = createPlanetaryClockCheckpointStateV1(initial.elapsedGameMs);
    let wasRunning = false;
    let frame = 0;
    const tryCheckpoint = (now: number, force = false) => {
      checkpointState = attemptPlanetaryClockCheckpointV1(checkpointState, runner.clock.elapsedGameMs, now,
        { enabled: live.current.enabled, force }, () => live.current.onCheckpoint());
    };
    const sample = (now: number) => {
      if (!sameSession()) return;
      const state = live.current;
      const persisted = state.savedClock;
      if (persisted?.ownerCreatedAt === state.ownerCreatedAt && persisted.elapsedGameMs > runner.clock.elapsedGameMs)
        runner = createPlanetaryClockRunnerV1(persisted);
      const visible = document.visibilityState === 'visible' && document.hasFocus();
      const running = state.enabled && !state.paused && visible;
      runner = stepPlanetaryClockV1(runner, now, { active: state.enabled,
        paused: state.paused, visible });
      state.clockRef.current = runner.clock;
      // One second is enough for these slow orbits, without rerendering the whole game every frame.
      if (Math.floor(runner.clock.elapsedGameMs / 1_000) !== lastPresentation) {
        lastPresentation = Math.floor(runner.clock.elapsedGameMs / 1_000);
        setElapsed(runner.clock.elapsedGameMs);
      }
      tryCheckpoint(now, wasRunning && !running);
      wasRunning = running;
      frame = window.requestAnimationFrame(sample);
    };
    const checkpoint = () => {
      if (!sameSession()) return;
      runner = suspendPlanetaryClockV1(runner);
      live.current.clockRef.current = runner.clock;
      wasRunning = false;
      tryCheckpoint(performance.now(), true);
    };
    frame = window.requestAnimationFrame(sample);
    window.addEventListener('pagehide', checkpoint);
    window.addEventListener('blur', checkpoint);
    document.addEventListener('visibilitychange', checkpoint);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('pagehide', checkpoint);
      window.removeEventListener('blur', checkpoint);
      document.removeEventListener('visibilitychange', checkpoint);
      // The host commits before changing campaign ownership; cleanup never writes stale saves.
      if (live.current.clockRef.current === runner.clock) live.current.clockRef.current = null;
    };
  }, [options.ownerCreatedAt, options.resetKey]);
  return elapsed;
}
