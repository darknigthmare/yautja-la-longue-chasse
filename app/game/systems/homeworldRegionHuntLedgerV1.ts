/**
 * Save ledger of the homeworld regional hunts (V1).
 *
 * Optional field `save.homeworld.regionHuntsV1`, keyed by homeworld region id
 * (`HOMEWORLD_REGIONS`). It records what `homeworldRegionHuntOutcomeV1` handed
 * back after a regional hunt (`HomeworldRegionHuntV1.tsx`). Old saves simply
 * have no field; nothing migrates and the V67 passages / V68 villages are not
 * touched. Decision 2026-12-06: a new optional ledger instead of reusing V67
 * passages (they only accept ash-marches / glass-desert) or V68 villages
 * (unarmed events only).
 *
 * Rules (one entry per region):
 * - `attempts` counts every recorded hunt, whatever its outcome.
 * - `outcome` is the BEST outcome ever recorded: trophy-taken > withdrawn > fallen.
 *   A taken trophy is never downgraded by a later withdrawal or fall.
 * - `trophyId` is set once the trophy is taken and then kept; it is non-null
 *   exactly when `outcome` is "trophy-taken".
 * - `lastOutcome`, `seed` and `lastPlayedAt` describe the latest hunt.
 * - `dishonour` is the total of dishonour marks over all hunts (never erased by
 *   a later clean hunt).
 * The region trophy stays in this ledger: the campaign `trophies` collection
 * (`TrophyRecord`) needs a mission, part, condition and quality that a regional
 * hunt does not produce.
 *
 * Pure: no React, storage, clock or randomness; the caller passes `at`.
 *
 * @example
 * const next = recordHomeworldRegionHuntV1(save.homeworld.regionHuntsV1, result, { seed, at: new Date().toISOString() }, ids);
 * if (next) persist({ homeworld: { ...save.homeworld, regionHuntsV1: next } });
 */

export type HomeworldRegionHuntLedgerOutcomeV1 = "trophy-taken" | "withdrawn" | "fallen";

/** One region of the ledger. */
export interface HomeworldRegionHuntEntryV1 {
  /** Best outcome ever recorded for the region. */
  outcome: HomeworldRegionHuntLedgerOutcomeV1;
  /** Outcome of the latest hunt. */
  lastOutcome: HomeworldRegionHuntLedgerOutcomeV1;
  /** Region trophy id; non-null exactly when `outcome` is "trophy-taken". */
  trophyId: string | null;
  /** Total dishonour marks over all hunts. */
  dishonour: number;
  /** Seed of the latest hunt (unsigned 32-bit). */
  seed: number;
  /** Number of recorded hunts (>= 1). */
  attempts: number;
  /** ISO timestamp of the latest hunt. */
  lastPlayedAt: string;
}

export type HomeworldRegionHuntsV1 = Record<string, HomeworldRegionHuntEntryV1>;

/** Caps keeping the ledger small and bounded. */
export const HOMEWORLD_REGION_HUNT_LEDGER_LIMITS_V1 = {
  maxAttempts: 9999,
  maxDishonour: 9999,
  maxTrophyIdLength: 80,
  maxTimestampLength: 40,
} as const;

const OUTCOME_RANK: Readonly<Record<HomeworldRegionHuntLedgerOutcomeV1, number>> = {
  fallen: 0, withdrawn: 1, "trophy-taken": 2,
};
const TROPHY_ID = /^[a-z0-9][a-z0-9:._-]*$/;
const L = HOMEWORLD_REGION_HUNT_LEDGER_LIMITS_V1;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isOutcome = (value: unknown): value is HomeworldRegionHuntLedgerOutcomeV1 =>
  typeof value === "string" && Object.prototype.hasOwnProperty.call(OUTCOME_RANK, value);
const isCount = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
const isTrophyId = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= L.maxTrophyIdLength && TROPHY_ID.test(value);
const isTimestamp = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= L.maxTimestampLength && Number.isFinite(Date.parse(value));

/** Validate one entry; `null` when anything is malformed or inconsistent. */
export function normalizeHomeworldRegionHuntEntryV1(value: unknown): HomeworldRegionHuntEntryV1 | null {
  if (!isRecord(value)) return null;
  const { outcome, lastOutcome, trophyId, dishonour, seed, attempts, lastPlayedAt } = value;
  if (!isOutcome(outcome) || !isOutcome(lastOutcome) || OUTCOME_RANK[lastOutcome] > OUTCOME_RANK[outcome]) return null;
  if (outcome === "trophy-taken" ? !isTrophyId(trophyId) : trophyId !== null) return null;
  if (!isCount(dishonour, 0, L.maxDishonour) || !isCount(seed, 0, 0xffffffff) ||
      !isCount(attempts, 1, L.maxAttempts) || !isTimestamp(lastPlayedAt)) return null;
  return { outcome, lastOutcome, trophyId: trophyId as string | null, dishonour, seed, attempts, lastPlayedAt };
}

/**
 * Normalize the optional ledger: invalid entries and unknown region ids are
 * dropped. Returns `undefined` when nothing valid remains (field omitted).
 */
export function normalizeHomeworldRegionHuntsV1(
  value: unknown, knownRegionIds: readonly string[],
): HomeworldRegionHuntsV1 | undefined {
  if (!isRecord(value)) return undefined;
  const clean: HomeworldRegionHuntsV1 = {};
  for (const regionId of knownRegionIds) {
    if (!Object.prototype.hasOwnProperty.call(value, regionId)) continue;
    const entry = normalizeHomeworldRegionHuntEntryV1(value[regionId]);
    if (entry) clean[regionId] = entry;
  }
  return Object.keys(clean).length ? clean : undefined;
}

/** What the hunt hands back (`HomeworldRegionHuntResultV1`), as far as the ledger is concerned. */
export interface HomeworldRegionHuntLedgerResultV1 {
  regionId: string;
  outcome: HomeworldRegionHuntLedgerOutcomeV1;
  trophyId: string | null;
  dishonour: number;
}

/**
 * Fold one hunt result into the ledger. Returns the new ledger, or `null` when
 * the result, seed, timestamp or region id is invalid (nothing to persist).
 * Never mutates its input.
 */
export function recordHomeworldRegionHuntV1(
  ledger: unknown,
  result: HomeworldRegionHuntLedgerResultV1 | null | undefined,
  hunt: { seed: number; at: string },
  knownRegionIds: readonly string[],
): HomeworldRegionHuntsV1 | null {
  if (!result || !knownRegionIds.includes(result.regionId) || !isOutcome(result.outcome)) return null;
  if (!isCount(hunt.seed, 0, 0xffffffff) || !isTimestamp(hunt.at)) return null;
  if (result.outcome === "trophy-taken" ? !isTrophyId(result.trophyId) : result.trophyId !== null) return null;
  const marks = Number.isFinite(result.dishonour) ? Math.max(0, Math.round(result.dishonour)) : 0;
  const current = normalizeHomeworldRegionHuntsV1(ledger, knownRegionIds) ?? {};
  const previous = current[result.regionId];
  const best = previous && OUTCOME_RANK[previous.outcome] >= OUTCOME_RANK[result.outcome] ? previous.outcome : result.outcome;
  const trophyId = best === "trophy-taken" ? (previous?.trophyId ?? result.trophyId) : null;
  return {
    ...current,
    [result.regionId]: {
      outcome: best,
      lastOutcome: result.outcome,
      trophyId,
      dishonour: Math.min(L.maxDishonour, (previous?.dishonour ?? 0) + marks),
      seed: hunt.seed,
      attempts: Math.min(L.maxAttempts, (previous?.attempts ?? 0) + 1),
      lastPlayedAt: hunt.at,
    },
  };
}

/** Number of hunts already recorded for a region (0 when none). */
export function homeworldRegionHuntAttemptsV1(ledger: unknown, regionId: string, knownRegionIds: readonly string[]): number {
  return normalizeHomeworldRegionHuntsV1(ledger, knownRegionIds)?.[regionId]?.attempts ?? 0;
}


/** SYS-01 R5A: returning to an unfinished regional hunt preserves its actual
 * procedural terrain instead of silently replacing every ridge, cave and road.
 * No NPC or prey is spawned, and this is NOT inter-region migration. */
export interface HomeworldRegionTrailChoiceR5A {
  seed: number;
  priorAttempts: number;
  reusedTerrain: boolean;
  reason: "unvisited" | "unfinished-route" | "new-after-trophy";
}

/**
 * Always consume the current, normalized V1 ledger; never trust a caller's
 * guessed predecessor or a cross-region seed.
 * The freshSeed is generated by the host from owner/region/attempt count.
 */
export function chooseHomeworldRegionTrailR5A(
  ledger: unknown,
  regionId: string,
  knownRegionIds: readonly string[],
  freshSeed: number,
): HomeworldRegionTrailChoiceR5A | null {
  if (!knownRegionIds.includes(regionId) ||
      !isCount(freshSeed, 0, 0xffffffff)) return null;
  const previous = normalizeHomeworldRegionHuntsV1(ledger, knownRegionIds)?.[regionId];
  if (!previous) return {seed:freshSeed,priorAttempts:0,reusedTerrain:false,reason:"unvisited"};
  if (previous.outcome !== "trophy-taken" && previous.lastOutcome !== "trophy-taken") {
    return {seed:previous.seed,priorAttempts:previous.attempts,reusedTerrain:true,reason:"unfinished-route"};
  }
  return {seed:freshSeed,priorAttempts:previous.attempts,reusedTerrain:false,reason:"new-after-trophy"};
}
