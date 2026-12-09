/** Same finite, nonnegative seconds domain as the existing realtime `clock` message. */
export const ISLES_WORLD_CLOCK_LIMIT_V269 = 1e9;
export const ISLES_WORLD_CLOCK_DRIFT_V269 = .5;
const validSeconds = (value: number) => Number.isFinite(value) && value >= 0 && value <= ISLES_WORLD_CLOCK_LIMIT_V269;
const boundedSeconds = (value: number) => Math.min(ISLES_WORLD_CLOCK_LIMIT_V269, Math.max(0, value));

/**
 * A world-time offset only. The caller owns a separate monotonic simulation clock
 * for fieldcraft, actions, cooldowns and message cadence. No leader selection,
 * transport, wall-clock reads or saved state belongs here.
 *
 * On becoming the eldest, retain this object and broadcast worldSeconds(sceneSeconds),
 * not sceneSeconds. Reset only for a new independent world/session.
 */
export function createIslesWorldClockV269() {
  let offset = 0;
  return {
    /** Invalid scene input yields a finite neutral value without changing the offset. */
    worldSeconds(sceneSeconds: number): number {
      if (!Number.isFinite(sceneSeconds)) return 0;
      return boundedSeconds(boundedSeconds(sceneSeconds) + offset);
    },
    /** The existing authority decides whether to call follow; small drift is left alone. */
    follow(hostSeconds: number, sceneSeconds: number): boolean {
      if (!validSeconds(hostSeconds) || !validSeconds(sceneSeconds)) return false;
      const current = boundedSeconds(sceneSeconds + offset);
      if (Math.abs(hostSeconds - current) <= ISLES_WORLD_CLOCK_DRIFT_V269) return false;
      offset = hostSeconds - sceneSeconds;
      return true;
    },
    reset(): void { offset = 0; },
  };
}
export type IslesWorldClockV269 = ReturnType<typeof createIslesWorldClockV269>;
