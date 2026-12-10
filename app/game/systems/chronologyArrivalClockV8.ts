/** The V159 trip number identifies departures, including cancellations. It
 * cannot count completed journeys. This additive clock preserves the calendar
 * already reached by an old journal, then counts only new confirmed arrivals.
 * It deliberately has no dependency on the route reducer or the film calendar. */
export interface ChronologyArrivalClockV8 {
  version: 1;
  ownerCreatedAt: string;
  /** Immutable migration boundary; pendingTripId may finish after migration. */
  legacy: { tripSequence: number; completedSequence: number; pendingTripId: string | null };
  arrivalsSinceMigration: number;
  lastArrivalTripId: string | null;
}

const MAX_TRIPS = 10_000;
const RETAINED_ARRIVALS = 64;
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
const exact = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const count = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= MAX_TRIPS;
const tripSequence = (value: unknown): number | null => {
  if (typeof value !== 'string' || !/^voyage-v159-[1-9][0-9]*$/.test(value)) return null;
  const sequence = Number(value.slice('voyage-v159-'.length));
  return count(sequence) && sequence > 0 ? sequence : null;
};

interface ClockRoutes {
  ownerCreatedAt: string;
  tripSequence: number;
  trip: Record<string, unknown> | null;
  arrivals: Record<string, unknown>[];
  retreatLogV1: Record<string, unknown>[];
  raw: Record<string, unknown>;
}

/** Route legality remains owned by inspectSpaceRoutesV159. These independent
 * structural checks also make the exported prediction/transition helpers fail
 * closed when given a missing, foreign, or unreadable clock projection. */
function readRoutes(raw: unknown, owner: string): ClockRoutes | null {
  if (!record(raw) || raw.version !== 1 || typeof owner !== 'string' || raw.ownerCreatedAt !== owner ||
      !count(raw.tripSequence) || !Array.isArray(raw.arrivals) || raw.arrivals.length > RETAINED_ARRIVALS ||
      raw.trip !== null && !record(raw.trip)) return null;
  const sequence = raw.tripSequence;
  const trip = raw.trip as Record<string, unknown> | null;
  if (trip && trip.tripId !== `voyage-v159-${sequence}`) return null;
  const seen = new Set<string>();
  for (const row of raw.arrivals) {
    const number = record(row) ? tripSequence(row.tripId) : null;
    if (!record(row) || number === null || number > sequence || row.tripId === trip?.tripId || seen.has(String(row.tripId))) return null;
    seen.add(String(row.tripId));
  }
  if (Object.hasOwn(raw, 'retreatLogV1') && !Array.isArray(raw.retreatLogV1)) return null;
  const retreats = raw.retreatLogV1 ?? [];
  if (!Array.isArray(retreats) || retreats.length > RETAINED_ARRIVALS) return null;
  const retreatIds = new Set<string>();
  for (const row of retreats) {
    const number = record(row) ? tripSequence(row.tripId) : null;
    if (!record(row) || number === null || number > sequence || row.tripId === trip?.tripId ||
        seen.has(String(row.tripId)) || retreatIds.has(String(row.tripId))) return null;
    retreatIds.add(String(row.tripId));
  }
  return { ownerCreatedAt: owner, tripSequence: sequence, trip,
    arrivals: raw.arrivals as Record<string, unknown>[], retreatLogV1: retreats as Record<string, unknown>[], raw };
}

const legacyCompletedSequence = (routes: ClockRoutes) =>
  routes.arrivals.reduce((maximum, row) => Math.max(maximum, tripSequence(row.tripId) ?? 0), 0);
const migrationClock = (routes: ClockRoutes): ChronologyArrivalClockV8 => {
  const completed = legacyCompletedSequence(routes);
  return { version: 1, ownerCreatedAt: routes.ownerCreatedAt,
    legacy: { tripSequence: routes.tripSequence, completedSequence: completed,
      pendingTripId: routes.trip ? String(routes.trip.tripId) : null },
    arrivalsSinceMigration: 0, lastArrivalTripId: completed ? `voyage-v159-${completed}` : null };
};

export function inspectChronologyArrivalClockV8(raw: unknown, routesRaw: unknown, owner: string): {
  status: 'absent' | 'valid' | 'future-version' | 'invalid-save'; state: ChronologyArrivalClockV8 | null;
} {
  if (raw === undefined) return { status: 'absent', state: null };
  if (record(raw) && typeof raw.version === 'number' && raw.version > 1)
    return { status: 'future-version', state: null };
  const invalid = { status: 'invalid-save' as const, state: null };
  const routes = readRoutes(routesRaw, owner);
  if (!routes || !record(raw) || !exact(raw, ['version', 'ownerCreatedAt', 'legacy', 'arrivalsSinceMigration', 'lastArrivalTripId']) ||
      raw.version !== 1 || raw.ownerCreatedAt !== owner || !record(raw.legacy) ||
      !exact(raw.legacy, ['tripSequence', 'completedSequence', 'pendingTripId']) ||
      !count(raw.legacy.tripSequence) || !count(raw.legacy.completedSequence) || !count(raw.arrivalsSinceMigration)) return invalid;
  const anchor = raw.legacy;
  const anchorTrip = Number(anchor.tripSequence), anchorCompleted = Number(anchor.completedSequence);
  const pending = anchor.pendingTripId;
  if (anchorTrip > routes.tripSequence || anchorCompleted > anchorTrip ||
      pending !== null && (pending !== `voyage-v159-${anchorTrip}` || anchorTrip === 0 || anchorCompleted >= anchorTrip)) return invalid;
  const completed = raw.arrivalsSinceMigration;
  const firstPossible = anchorTrip + (pending === null ? 1 : 0);
  const possible = routes.tripSequence - anchorTrip + (pending === null ? 0 : 1);
  const knownRetreats = routes.retreatLogV1.filter(row => (tripSequence(row.tripId) ?? 0) >= firstPossible).length;
  const inFlight = routes.trip && (tripSequence(routes.trip.tripId) ?? 0) >= firstPossible ? 1 : 0;
  if (completed > possible - knownRetreats - inFlight || anchorCompleted + completed > routes.tripSequence) return invalid;
  const postMigration = routes.arrivals.filter(row => (tripSequence(row.tripId) ?? 0) >= firstPossible);
  // The detailed journal rotates at 64; the durable count must retain all
  // earlier completions and every completion still visible in that window.
  if (postMigration.length !== Math.min(completed, RETAINED_ARRIVALS) ||
      routes.arrivals.some(row => {
        const number = tripSequence(row.tripId) ?? 0;
        return number < firstPossible && number > anchorCompleted;
      })) return invalid;
  const last = legacyCompletedSequence(routes);
  if (raw.lastArrivalTripId !== (last ? `voyage-v159-${last}` : null) ||
      (completed === 0 ? last !== anchorCompleted : last < firstPossible)) return invalid;
  return { status: 'valid', state: { version: 1, ownerCreatedAt: owner,
    legacy: { tripSequence: anchorTrip, completedSequence: anchorCompleted, pendingTripId: pending as string | null },
    arrivalsSinceMigration: completed, lastArrivalTripId: raw.lastArrivalTripId as string | null } };
}

/** Called on the reducer's private copy. Merely loading or importing a legacy
 * save neither installs this extension nor reinterprets its previous calendar. */
export function migrateChronologyArrivalClockV8(routesRaw: unknown, owner: string): ChronologyArrivalClockV8 | null {
  const routes = readRoutes(routesRaw, owner);
  if (!routes) return null;
  const inspected = inspectChronologyArrivalClockV8(routes.raw.arrivalClockV8, routesRaw, owner);
  return inspected.status === 'absent' ? migrationClock(routes) : inspected.state;
}

export function chronologyArrivalSequenceV8(routesRaw: unknown, owner: string): number | null {
  const routes = readRoutes(routesRaw, owner);
  if (!routes) return null;
  const inspected = inspectChronologyArrivalClockV8(routes.raw.arrivalClockV8, routesRaw, owner);
  if (inspected.status === 'absent') return legacyCompletedSequence(routes);
  return inspected.state ? inspected.state.legacy.completedSequence + inspected.state.arrivalsSinceMigration : null;
}

/** Prediction only: the exact trip ID remains the consent's identity, while
 * only one additional confirmed arrival advances the calendar. */
export function nextArrivalSequenceV8(routesRaw: unknown, owner: string): number | null {
  const sequence = chronologyArrivalSequenceV8(routesRaw, owner);
  return sequence === null || sequence >= MAX_TRIPS ? null : sequence + 1;
}

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

/** Same-life write guard, after the campaign/route schema has been validated.
 * Explicit campaign replacement is a separate storage operation and does not
 * call this guard. Clock removal, anchor rewriting, and replay cannot rewind a
 * living journal or manufacture completed voyages. */
export function chronologyArrivalClockSuccessorV8(previous: unknown, requested: unknown, owner: string): boolean {
  const before = previous == null ? null : readRoutes(previous, owner);
  const after = requested == null ? null : readRoutes(requested, owner);
  if (previous != null && !before || requested != null && !after) return false;
  const beforeClock = before ? inspectChronologyArrivalClockV8(before.raw.arrivalClockV8, previous, owner) : null;
  const afterClock = after ? inspectChronologyArrivalClockV8(after.raw.arrivalClockV8, requested, owner) : null;
  if (beforeClock && !['absent', 'valid'].includes(beforeClock.status) ||
      afterClock && !['absent', 'valid'].includes(afterClock.status)) return false;
  if (!beforeClock?.state && !afterClock?.state) return true;
  if (!after || !afterClock?.state) return false;
  const old = beforeClock?.state ?? (before ? migrationClock(before) : {
    version: 1 as const, ownerCreatedAt: owner,
    legacy: { tripSequence: 0, completedSequence: 0, pendingTripId: null },
    arrivalsSinceMigration: 0, lastArrivalTripId: null,
  });
  const next = afterClock.state;
  if (!same(old.legacy, next.legacy) || next.ownerCreatedAt !== old.ownerCreatedAt ||
      after.tripSequence < (before?.tripSequence ?? 0)) return false;
  const added = next.arrivalsSinceMigration - old.arrivalsSinceMigration;
  if (added === 0) return next.lastArrivalTripId === old.lastArrivalTripId &&
    same(before?.arrivals ?? [], after.arrivals);
  if (added !== 1 || !before?.trip || after.trip || before.trip.returnV1 ||
      before.trip.tripId !== next.lastArrivalTripId || after.tripSequence !== before.tripSequence) return false;
  const trip = before.trip;
  if (!count(trip.legsDone) || !count(trip.legsTotal) || Number(trip.legsDone) < Number(trip.legsTotal) - 1 ||
      record(trip.incident) && trip.incident.option === null && Number(trip.legsDone) + 1 >= Number(trip.incident.atLeg)) return false;
  const arrival = after.arrivals.at(-1);
  if (!arrival || arrival.tripId !== trip.tripId || arrival.routeId !== trip.routeId ||
      arrival.fromSystemId !== trip.fromSystemId || arrival.toSystemId !== trip.toSystemId || arrival.legs !== trip.legsTotal ||
      !record(after.raw.location) || after.raw.location.kind !== 'system' || after.raw.location.systemId !== trip.toSystemId ||
      after.raw.currentSystemId !== trip.toSystemId) return false;
  const expected = [...before.arrivals, arrival].slice(-RETAINED_ARRIVALS);
  return same(expected, after.arrivals);
}
