import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const clock = qa.load('app/game/systems/chronologyArrivalClockV8.ts');
const chronology = qa.load('app/game/systems/galacticChronologyV1.ts');
const temporal = qa.load('app/game/systems/temporalDepartureWarningV1.ts');
const OWNER = '2026-12-10T09:00:00.000Z';
// Domain boundary: ship ownership is supplied by the campaign host. These
// tests exercise the production route reducer, not the ship-acquisition quest.
const CONTEXT = { ownerCreatedAt: OWNER, ship: { owned: true,
  shipId: 'classic-predator-spaceship', instanceId: 'clock-v8-owned-hull',
  source: 'recu-chantier-v89', reason: null, docked: false } };
const ROUTE = routes.SPACE_ROUTES_V159.find(row => row.systems.includes(routes.PROPOSED_DEFAULT_SYSTEM_V159));
const now = state => chronology.galacticChronologyFromRoutesV1(state, OWNER);

function act(state, action) {
  const before = JSON.stringify(state);
  const result = routes.actSpaceRoutesV159(state, action, CONTEXT);
  assert.equal(result.accepted, true, result.message);
  assert.equal(result.changed, true);
  assert.equal(JSON.stringify(state), before, 'route commands do not mutate their preimage');
  assert.equal(routes.inspectSpaceRoutesV159(result.state, OWNER).status, 'valid', result.message);
  assert.equal(clock.chronologyArrivalClockSuccessorV8(state, result.state, OWNER), true,
    `the accepted ${action.kind} transition remains writable`);
  return result;
}
const engage = state => act(state, { kind: 'engage', routeId: ROUTE.id }).state;
const cancel = state => act(engage(state), { kind: 'cancel-before-movement' }).state;
function finish(state) {
  for (let guard = 0; state.trip && guard < 80; guard += 1) {
    const result = act(state, routes.pendingSpaceIncidentV159(state) ? { kind: 'choose', option: 0 } : { kind: 'advance' });
    state = result.state;
  }
  assert.equal(state.trip, null, 'the real route reached its destination');
  return state;
}
function retreat(state) {
  state = engage(state);
  state = act(state, { kind: 'advance' }).state;
  if (routes.pendingSpaceIncidentV159(state)) state = act(state, { kind: 'choose', option: 0 }).state;
  assert.ok(state.trip && state.trip.legsDone > 0);
  state = act(state, { kind: 'begin-return' }).state;
  for (let guard = 0; state.trip && guard < 80; guard += 1) {
    const back = state.trip.returnV1;
    let action;
    if (back.phase === 'align') action = back.lateral
      ? { kind: 'return-steer', direction: back.lateral > 0 ? -1 : 1 } : { kind: 'return-align' };
    else if (back.phase === 'burn') action = back.speed ? { kind: 'return-burn' } : { kind: 'return-throttle', direction: 1 };
    else action = back.speed ? { kind: 'return-throttle', direction: -1 } : { kind: 'return-dock' };
    state = act(state, action).state;
  }
  assert.equal(state.trip, null);
  assert.equal(state.retreatLogV1.at(-1).outcome, 'returned-under-own-power');
  return state;
}

/** Old archives deliberately have no V8 field. A sparse legacy receipt is an
 * admitted historic boundary, not a reconstruction of omitted old journeys. */
function legacy(completed = 0, attempted = completed, retained = 1) {
  const state = routes.createSpaceRoutesV159(OWNER);
  state.tripSequence = attempted;
  if (completed) {
    state.currentSystemId = ROUTE.systems[1];
    state.location = { kind: 'system', systemId: ROUTE.systems[1] };
    state.arrivals = Array.from({ length: Math.min(completed, retained) }, (_, index) => ({
      tripId: `voyage-v159-${completed - Math.min(completed, retained) + index + 1}`,
      routeId: ROUTE.id, fromSystemId: ROUTE.systems[0], toSystemId: ROUTE.systems[1], legs: ROUTE.legs,
    }));
  }
  assert.equal(routes.inspectSpaceRoutesV159(state, OWNER).status, 'valid');
  return state;
}

test('many engaged and cancelled departures followed by one arrival do not skip film eras', () => {
  let state = null;
  for (let index = 0; index < 24; index += 1) {
    state = cancel(state);
    assert.equal(now(state).completedVoyageSequence, 0);
    assert.equal(now(state).year, 1986);
    assert.equal(clock.nextArrivalSequenceV8(state, OWNER), 1);
  }
  const engaged = engage(state);
  assert.equal(engaged.tripSequence, 25);
  assert.equal(now(engaged).completedVoyageSequence, 0);
  assert.equal(temporal.galacticYearAfterArrivalsV1(clock.nextArrivalSequenceV8(engaged, OWNER)), 1986);
  state = finish(engaged);
  assert.equal(state.arrivals.at(-1).tripId, 'voyage-v159-25');
  assert.equal(state.arrivalClockV8.arrivalsSinceMigration, 1);
  assert.equal(now(state).completedVoyageSequence, 1);
  assert.equal(now(state).year, 1986);
});

test('native return piloting and cancellation never count as completed arrivals', () => {
  let state = null;
  for (let arrival = 1; arrival <= 4; arrival += 1) {
    state = cancel(state);
    state = retreat(state);
    assert.equal(now(state).completedVoyageSequence, arrival - 1);
    assert.equal(state.arrivalClockV8.lastArrivalTripId, state.arrivals.at(-1)?.tripId ?? null);
    const predicted = clock.nextArrivalSequenceV8(state, OWNER);
    state = finish(engage(state));
    assert.equal(now(state).completedVoyageSequence, predicted);
    assert.equal(now(state).year, arrival < 4 ? 1986 : 1987);
  }
  assert.equal(state.tripSequence, 12);
  assert.equal(state.arrivals.length, 4);
  assert.equal(state.retreatLogV1.length, 8);
});

test('the durable clock survives more than 64 detailed receipts, reloads and interleaved cancelled routes', () => {
  let state = null;
  for (let index = 0; index < 70; index += 1) {
    state = cancel(state);
    state = finish(engage(state));
    state = routes.normalizeSpaceRoutesV159(JSON.parse(JSON.stringify(state)), OWNER);
    assert.ok(state);
    assert.equal(now(state).completedVoyageSequence, index + 1);
  }
  assert.equal(state.tripSequence, 140);
  assert.equal(state.arrivals.length, 64);
  assert.equal(state.arrivalClockV8.arrivalsSinceMigration, 70);
  assert.equal(state.arrivalClockV8.lastArrivalTripId, 'voyage-v159-140');
  assert.equal(now(state).year, 2025);
  assert.equal(now(state).nextVoyages, 8);
  assert.equal(clock.nextArrivalSequenceV8(state, OWNER), 71);
});

test('legacy calendars and sparse historical receipts stay byte-for-byte unchanged on read', () => {
  for (const [sequence, year] of [[0, 1986], [4, 1987], [19, 2003], [20, 2004], [220, 2400]]) {
    const old = legacy(sequence);
    const bytes = JSON.stringify(old);
    assert.equal(now(old).year, year);
    assert.equal(now(old).completedVoyageSequence, sequence);
    const normalized = routes.normalizeSpaceRoutesV159(JSON.parse(bytes), OWNER);
    assert.equal(Object.hasOwn(normalized, 'arrivalClockV8'), false);
    assert.equal(JSON.stringify(old), bytes);
    assert.deepEqual(normalized, old);
  }
  assert.equal(clock.nextArrivalSequenceV8(null, OWNER), null);
  assert.equal(now(null).status, 'pre-space');
});

test('legacy migration preserves the reached calendar without counting discarded cancelled trip numbers', () => {
  const old = legacy(19, 120);
  const state = cancel(old);
  assert.deepEqual(state.arrivalClockV8.legacy,
    { tripSequence: 120, completedSequence: 19, pendingTripId: null });
  assert.equal(now(state).completedVoyageSequence, 19);
  assert.equal(now(state).year, 2003);
  const predicted = clock.nextArrivalSequenceV8(state, OWNER);
  assert.equal(predicted, 20);
  const arrived = finish(engage(state));
  assert.equal(arrived.tripSequence, 122);
  assert.equal(now(arrived).completedVoyageSequence, 20);
  assert.equal(now(arrived).year, 2004);
  const farFuture = legacy(220, 240, 64);
  const migrated = cancel(farFuture);
  assert.equal(now(migrated).year, 2400, 'old era is never rewound to the 64 retained receipts');
  assert.equal(now(migrated).completedVoyageSequence, 220);
  assert.equal(now(finish(engage(migrated))).completedVoyageSequence, 221);
});

test('a voyage already pending in a legacy archive adds exactly one arrival after lazy migration', () => {
  const old = legacy(19, 73);
  const pending = engage(old);
  delete pending.arrivalClockV8; // explicit old-format in-flight fixture
  const bytes = JSON.stringify(pending);
  assert.equal(now(pending).year, 2003);
  assert.equal(clock.nextArrivalSequenceV8(pending, OWNER), 20);
  const arrived = finish(pending);
  assert.equal(JSON.stringify(pending), bytes);
  assert.deepEqual(arrived.arrivalClockV8.legacy,
    { tripSequence: 74, completedSequence: 19, pendingTripId: 'voyage-v159-74' });
  assert.equal(arrived.arrivalClockV8.arrivalsSinceMigration, 1);
  assert.equal(now(arrived).completedVoyageSequence, 20);
  assert.equal(now(arrived).year, 2004);
});

test('a pending legacy voyage may be cancelled or returned without granting its arrival', () => {
  for (const kind of ['cancel-before-movement', 'begin-return']) {
    const pending = engage(legacy(3, 10));
    delete pending.arrivalClockV8;
    let state = pending;
    if (kind === 'begin-return') {
      state = act(state, { kind: 'advance' }).state;
      if (routes.pendingSpaceIncidentV159(state)) state = act(state, { kind: 'choose', option: 0 }).state;
    }
    state = act(state, { kind }).state;
    assert.equal(now(state).completedVoyageSequence, 3);
    assert.equal(state.arrivalClockV8.arrivalsSinceMigration, 0);
    assert.equal(state.arrivalClockV8.lastArrivalTripId, 'voyage-v159-3');
    assert.equal(now(state).year, 1986);
  }
});

test('rejected commands and a replayed arrival neither install a clock nor increment it', () => {
  const old = legacy(19);
  const denied = routes.actSpaceRoutesV159(old, { kind: 'advance' }, CONTEXT);
  assert.equal(denied.accepted, false);
  assert.deepEqual(denied.state, old);
  assert.equal(Object.hasOwn(denied.state, 'arrivalClockV8'), false);
  const arrived = finish(engage(old));
  const repeated = routes.actSpaceRoutesV159(arrived, { kind: 'advance' }, CONTEXT);
  assert.equal(repeated.accepted, false);
  assert.deepEqual(repeated.state, arrived);
  assert.equal(now(repeated.state).completedVoyageSequence, 20);
});

test('clock owner, schema, version and most recent actual arrival are validated strictly', () => {
  const state = finish(engage(cancel(null)));
  for (const [name, change, expected] of [
    ['owner', value => { value.arrivalClockV8.ownerCreatedAt = 'foreign'; }, 'invalid-save'],
    ['future', value => { value.arrivalClockV8.version = 2; }, 'future-version'],
    ['null', value => { value.arrivalClockV8 = null; }, 'invalid-save'],
    ['extra field', value => { value.arrivalClockV8.extra = true; }, 'invalid-save'],
    ['negative count', value => { value.arrivalClockV8.arrivalsSinceMigration = -1; }, 'invalid-save'],
    ['fractional count', value => { value.arrivalClockV8.arrivalsSinceMigration = 1.5; }, 'invalid-save'],
    ['inflated count', value => { value.arrivalClockV8.arrivalsSinceMigration = 2; }, 'invalid-save'],
    ['cancelled receipt', value => { value.arrivalClockV8.lastArrivalTripId = 'voyage-v159-1'; }, 'invalid-save'],
    ['missing receipt', value => { value.arrivalClockV8.lastArrivalTripId = null; }, 'invalid-save'],
    ['future anchor', value => { value.arrivalClockV8.legacy.tripSequence = 99; }, 'invalid-save'],
    ['foreign pending anchor', value => { value.arrivalClockV8.legacy.pendingTripId = 'voyage-v159-50'; }, 'invalid-save'],
  ]) {
    const malformed = structuredClone(state);
    change(malformed);
    const bytes = JSON.stringify(malformed);
    assert.equal(routes.inspectSpaceRoutesV159(malformed, OWNER).status, expected, name);
    assert.equal(clock.nextArrivalSequenceV8(malformed, OWNER), null, name);
    assert.equal(now(malformed).status, 'invalid-route', name);
    assert.equal(routes.actSpaceRoutesV159(malformed, { kind: 'advance' }, CONTEXT).accepted, false, name);
    assert.equal(JSON.stringify(malformed), bytes, `${name} remains preserved`);
  }
  const travelling = engage(state);
  travelling.arrivalClockV8.lastArrivalTripId = travelling.trip.tripId;
  assert.equal(routes.inspectSpaceRoutesV159(travelling, OWNER).status, 'invalid-save');
});

test('same-life successor refuses extension removal, rolled-back counters, changed anchor and invented arrival', () => {
  const first = finish(engage(null));
  const second = finish(engage(first));
  const stripped = structuredClone(second);
  delete stripped.arrivalClockV8;
  assert.equal(routes.inspectSpaceRoutesV159(stripped, OWNER).status, 'valid', 'a legacy format alone is still readable');
  assert.equal(clock.chronologyArrivalClockSuccessorV8(second, stripped, OWNER), false);
  assert.equal(clock.chronologyArrivalClockSuccessorV8(second, first, OWNER), false);
  assert.equal(clock.chronologyArrivalClockSuccessorV8(second, null, OWNER), false);
  const reanchored = structuredClone(second);
  reanchored.arrivalClockV8 = clock.migrateChronologyArrivalClockV8(stripped, OWNER);
  assert.equal(routes.inspectSpaceRoutesV159(reanchored, OWNER).status, 'valid');
  assert.equal(clock.chronologyArrivalClockSuccessorV8(second, reanchored, OWNER), false);
  const pending = engage(second);
  const later = finish(pending);
  assert.equal(clock.chronologyArrivalClockSuccessorV8(pending, later, OWNER), false,
    'a just-engaged voyage cannot be written as arrived while intermediate native steps are absent');
  assert.equal(clock.chronologyArrivalClockSuccessorV8(first, second, OWNER), false,
    'an idle journal cannot append an invented completion');
  assert.equal(clock.chronologyArrivalClockSuccessorV8(second, second, OWNER), true);
});

test('V12 predictions and exact-trip consent use four real arrivals despite additional departure IDs', () => {
  let state = null;
  for (let index = 0; index < 3; index += 1) state = finish(engage(cancel(state)));
  for (let index = 0; index < 10; index += 1) state = cancel(state);
  const pending = engage(state);
  assert.equal(pending.tripSequence, 17);
  const predictedSequence = clock.nextArrivalSequenceV8(pending, OWNER);
  const predictedYear = temporal.galacticYearAfterArrivalsV1(predictedSequence);
  assert.equal(predictedSequence, 4);
  assert.equal(predictedYear, 1987);
  const warning = { owner: OWNER, beforeYear: now(state).year, afterYear: predictedYear,
    companions: [{ id: 'pred-jungle-pre1987' }], contacts: [], films: ['Predator (1987)'], irreversible: true };
  const consent = temporal.temporalConsentForTripV1(warning, pending.trip.tripId);
  assert.equal(temporal.temporalConsentMatchesV1(consent, warning, pending.trip.tripId), true);
  assert.equal(temporal.temporalConsentMatchesV1(consent, warning, 'voyage-v159-4'), false,
    'the counter is not substituted for the actual voyage identity');
  pending.trip.manifest.temporalConsentV1 = consent;
  assert.equal(routes.inspectSpaceRoutesV159(pending, OWNER).status, 'valid');
  const reloaded = routes.normalizeSpaceRoutesV159(JSON.parse(JSON.stringify(pending)), OWNER);
  const arrived = finish(reloaded);
  assert.equal(now(arrived).completedVoyageSequence, 4);
  assert.equal(now(arrived).year, predictedYear);
});
