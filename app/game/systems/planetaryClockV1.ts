/**
 * Campaign astronomy uses active play time, never elapsed wall-clock time.
 * Only PlanetaryClockV1 is persisted. The monotonic runner belongs to one open
 * application session and must be recreated after loading or changing saves.
 */
export const PLANETARY_CLOCK_VERSION_V1 = 1 as const;
export const PLANETARY_CLOCK_SUSPEND_GAP_MS_V1 = 1_500;
export const PLANETARY_CLOCK_MAX_GAME_MS_V1 = 365.25 * 24 * 60 * 60 * 1_000 * 1_000;

export interface PlanetaryClockV1 {
  version: 1;
  ownerCreatedAt: string;
  elapsedGameMs: number;
}

export interface PlanetaryClockActivityV1 {
  active: boolean;
  paused: boolean;
  visible: boolean;
}

/** Ephemeral sampling state. Do not write this runner to a save. */
export interface PlanetaryClockRunnerV1 {
  clock: PlanetaryClockV1;
  lastMonotonicMs: number | null;
  activeSinceMs: number | null;
  elapsedAtAnchorMs: number;
}

const validOwner = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 160 && value.trim() === value;

const validGameTime = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value)
  && value >= 0 && value <= PLANETARY_CLOCK_MAX_GAME_MS_V1;

export function createPlanetaryClockV1(ownerCreatedAt: string, elapsedGameMs = 0): PlanetaryClockV1 {
  if (!validOwner(ownerCreatedAt) || !validGameTime(elapsedGameMs)) {
    throw new RangeError("Horloge planétaire : identité ou temps de jeu invalide.");
  }
  return { version: 1, ownerCreatedAt, elapsedGameMs };
}

/** Invalid or foreign clocks are distinguishable from a new, zero-time clock. */
export function readPlanetaryClockV1(raw: unknown, ownerCreatedAt: string): PlanetaryClockV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || !validOwner(ownerCreatedAt)) return null;
  const value = raw as Record<string, unknown>;
  if (Object.keys(value).length !== 3 || value.version !== 1
    || value.ownerCreatedAt !== ownerCreatedAt || !validGameTime(value.elapsedGameMs)) return null;
  return createPlanetaryClockV1(ownerCreatedAt, value.elapsedGameMs);
}

export function createPlanetaryClockRunnerV1(clock: PlanetaryClockV1): PlanetaryClockRunnerV1 {
  const checked = readPlanetaryClockV1(clock, clock.ownerCreatedAt);
  if (!checked) throw new RangeError("Horloge planétaire persistée invalide.");
  return { clock: checked, lastMonotonicMs: null, activeSinceMs: null, elapsedAtAnchorMs: checked.elapsedGameMs };
}

/** Forget a frame anchor after visibility changes, save reloads or explicit pause. */
export function suspendPlanetaryClockV1(runner: PlanetaryClockRunnerV1): PlanetaryClockRunnerV1 {
  return { ...runner, lastMonotonicMs: null, activeSinceMs: null, elapsedAtAnchorMs: runner.clock.elapsedGameMs };
}

/**
 * Sample performance.now() (or another monotonic clock), with the host's real
 * pause/visibility gates. Consecutive active samples use one absolute anchor,
 * so a different frame rate does not accumulate different rounding errors.
 * A suspended tab, clock rollback or long unobserved gap starts a fresh anchor
 * without granting offline play time. The first active sample grants no time.
 */
export function stepPlanetaryClockV1(
  runner: PlanetaryClockRunnerV1,
  nowMonotonicMs: number,
  activity: PlanetaryClockActivityV1,
): PlanetaryClockRunnerV1 {
  if (!Number.isFinite(nowMonotonicMs) || nowMonotonicMs < 0) return suspendPlanetaryClockV1(runner);
  if (!activity.active || activity.paused || !activity.visible) {
    return { ...runner, lastMonotonicMs: nowMonotonicMs, activeSinceMs: null, elapsedAtAnchorMs: runner.clock.elapsedGameMs };
  }
  const delta = runner.lastMonotonicMs === null ? null : nowMonotonicMs - runner.lastMonotonicMs;
  if (runner.activeSinceMs === null || delta === null || delta < 0 || delta > PLANETARY_CLOCK_SUSPEND_GAP_MS_V1) {
    return { ...runner, lastMonotonicMs: nowMonotonicMs, activeSinceMs: nowMonotonicMs, elapsedAtAnchorMs: runner.clock.elapsedGameMs };
  }
  const elapsedGameMs = Math.min(PLANETARY_CLOCK_MAX_GAME_MS_V1,
    runner.elapsedAtAnchorMs + nowMonotonicMs - runner.activeSinceMs);
  return {
    ...runner,
    clock: elapsedGameMs === runner.clock.elapsedGameMs ? runner.clock : { ...runner.clock, elapsedGameMs },
    lastMonotonicMs: nowMonotonicMs,
  };
}
