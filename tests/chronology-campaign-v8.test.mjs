import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { CHRONOLOGY_HERO_V8, chronologyCampaignApiV8, chronologyCampaignInitialV8,
  chronologyCampaignSessionV8, chronologyNextRouteV8, chronologyActV8, chronologySailV8,
} from './helpers/chronology-campaign-v8.mjs';

const qa = homeworldSceneSsrV78(), api = chronologyCampaignApiV8(qa);
const clone = value => JSON.parse(JSON.stringify(value));
const initial = chronologyCampaignInitialV8(qa, api);
let progressed;
function atThreeArrivals() {
  if (!progressed) {
    const session = chronologyCampaignSessionV8(api, clone(initial));
    for (let cancelled = 0; cancelled < 24; cancelled++) {
      chronologyActV8(session, chronologyNextRouteV8(session));
      chronologyActV8(session, { kind: 'cancel-before-movement' });
      assert.equal(session.scope.pendingTemporalRouteRefV1.current, null);
      assert.equal(api.confirmedMainlineYearV1(session.save), 1986);
      assert.equal(api.chronologyArrivalSequenceV8(session.save.spaceRoutesV159, session.save.createdAt), 0);
    }
    for (let arrived = 1; arrived <= 3; arrived++) {
      chronologyActV8(session, chronologyNextRouteV8(session));
      chronologySailV8(session);
      assert.equal(session.scope.pendingTemporalRouteRefV1.current, null);
      assert.equal(api.confirmedMainlineYearV1(session.save), 1986);
      assert.equal(api.chronologyArrivalSequenceV8(session.save.spaceRoutesV159, session.save.createdAt), arrived);
    }
    progressed = clone(session.save);
  }
  return clone(progressed);
}
const fourth = () => chronologyCampaignSessionV8(api, atThreeArrivals());
function offerFourth(session) {
  const before = session.bytes(), action = chronologyNextRouteV8(session);
  const offered = session.act(action), pending = session.scope.pendingTemporalRouteRefV1.current;
  assert.equal(offered.accepted, false);
  assert.equal(session.bytes(), before, 'offering a warning writes no route or loss');
  assert.ok(pending);
  assert.equal(pending.trigger, 'route');
  assert.equal(pending.tripId, 'voyage-v159-28', 'trip identity includes all cancelled departures');
  assert.equal(pending.warning.beforeYear, 1986);
  assert.equal(pending.warning.afterYear, 1987);
  assert.deepEqual(pending.warning.companions.map(person => person.id), [CHRONOLOGY_HERO_V8]);
  return { action, pending };
}
function assertCompanionPresent(save) {
  const member = save.companionResidence.members.find(row => row.id === CHRONOLOGY_HERO_V8);
  assert.equal(member.relation, 'active');
  assert.ok(member.installation);
  assert.ok(save.expeditionRoster.members.some(row => row.id === CHRONOLOGY_HERO_V8));
}
function assertHistoricalArrival(save) {
  assert.equal(api.confirmedMainlineYearV1(save), 1987);
  assert.equal(api.chronologyArrivalSequenceV8(save.spaceRoutesV159, save.createdAt), 4);
  assert.equal(save.spaceRoutesV159.trip, null);
  assert.equal(save.spaceRoutesV159.arrivals.at(-1).tripId, 'voyage-v159-28');
  const member = save.companionResidence.members.find(row => row.id === CHRONOLOGY_HERO_V8);
  assert.equal(member.relation, 'suspended');
  assert.equal(member.installation, null);
  assert.equal(member.assignment, null);
  assert.equal(save.expeditionRoster.members.some(row => row.id === CHRONOLOGY_HERO_V8), false);
  assert.equal(save.companionResidence.contacts.find(row => row.id === CHRONOLOGY_HERO_V8).stage, 'recruited');
}

test('24 cancelled departures and three real arrivals do not trigger the fourth-arrival historical warning', () => {
  const save = atThreeArrivals();
  assert.equal(save.spaceRoutesV159.tripSequence, 27);
  assert.equal(save.spaceRoutesV159.arrivals.length, 3);
  assert.equal(save.spaceRoutesV159.retreatLogV1.length, 24);
  assert.equal(api.nextArrivalSequenceV8(save.spaceRoutesV159, save.createdAt), 4);
  assert.deepEqual(save.spaceRoutesV159.arrivalClockV8.legacy,
    { tripSequence: 0, completedSequence: 0, pendingTripId: null });
  assertCompanionPresent(save);
});

test('the real fourth-arrival warning can be cancelled without consuming a voyage or removing its companion', () => {
  const session = fourth(), before = session.bytes();
  const { action, pending } = offerFourth(session);
  session.scope.cancelTemporalDepartureV1();
  assert.equal(session.scope.pendingTemporalRouteRefV1.current, null);
  assert.equal(session.trace.temporalRoute, null);
  assert.equal(session.bytes(), before);
  assertCompanionPresent(session.save);
  const stale = session.scope.onSpaceRouteActionV159(action, pending);
  assert.equal(stale.accepted, false, 'a cancelled review cannot be replayed');
  assert.equal(session.bytes(), before);
  offerFourth(session);
});

for (const fault of ['quota', 'readback']) {
  test(`confirmed launch retries ${fault} without changing trip identity or duplicating the arrival clock`, () => {
    const session = fourth(), before = session.bytes();
    const { pending } = offerFourth(session);
    session.storage.faults[fault] = true;
    session.scope.confirmTemporalDepartureV1();
    assert.equal(session.trace.failure, 'write-failed');
    assert.equal(session.save.spaceRoutesV159.trip, null);
    assert.equal(session.scope.pendingTemporalRouteRefV1.current, pending);
    assertCompanionPresent(session.save);
    if (fault === 'quota') assert.equal(session.bytes(), before);
    else {
      const written = JSON.parse(session.bytes());
      assert.equal(written.spaceRoutesV159.trip.tripId, pending.tripId);
      assert.equal(api.chronologyArrivalSequenceV8(written.spaceRoutesV159, written.createdAt), 3);
      assertCompanionPresent(written);
    }
    session.storage.faults[fault] = false;
    const writes = session.primaryWrites().length;
    session.scope.confirmTemporalDepartureV1();
    assert.equal(session.trace.failure, null);
    assert.equal(session.scope.pendingTemporalRouteRefV1.current, null);
    assert.equal(session.save.spaceRoutesV159.trip.tripId, pending.tripId);
    assert.equal(session.save.spaceRoutesV159.trip.manifest.temporalConsentV1.tripId, pending.tripId);
    assert.equal(session.save.spaceRoutesV159.arrivalClockV8.arrivalsSinceMigration, 3);
    assert.equal(session.primaryWrites().length, writes + (fault === 'quota' ? 1 : 0));
    const reloaded = chronologyCampaignSessionV8(api, null, { storage: session.storage, resume: true });
    assert.deepEqual(reloaded.save.spaceRoutesV159, session.save.spaceRoutesV159);
    assert.equal(reloaded.scope.pendingTemporalRouteRefV1.current, null);
    chronologySailV8(reloaded);
    assertHistoricalArrival(reloaded.save);
    assert.equal(reloaded.scope.pendingTemporalRouteRefV1.current, null, 'the exact durable trip consent survives reload');
  });
}

for (const fault of ['quota', 'readback']) {
  test(`arrival and historical roster loss remain one transaction through ${fault} and retry`, () => {
    const session = fourth();
    offerFourth(session);
    session.scope.confirmTemporalDepartureV1();
    const action = chronologySailV8(session, { beforeArrival: true });
    assert.ok(action);
    const before = session.bytes(), preimage = JSON.stringify(session.save);
    const beforeWrites = session.primaryWrites().length;
    session.storage.faults[fault] = true;
    const failed = session.act(action);
    assert.equal(failed.accepted, false);
    assert.equal(session.trace.failure, 'write-failed');
    assert.equal(JSON.stringify(session.save), preimage, 'the unconfirmed result cannot replace the rendered campaign');
    assertCompanionPresent(session.save);
    if (fault === 'quota') assert.equal(session.bytes(), before);
    else assertHistoricalArrival(JSON.parse(session.bytes()));
    session.storage.faults[fault] = false;
    chronologyActV8(session, action);
    assertHistoricalArrival(session.save);
    assert.equal(session.primaryWrites().length, beforeWrites + 1, 'one primary write contains both route and departure');
    const once = session.bytes();
    assert.equal(session.act(action).accepted, false, 'a finished trip cannot arrive twice');
    assert.equal(session.bytes(), once);
    const loaded = api.loadSaveWithStatus(session.storage, session.key);
    assert.equal(loaded.loaded, true);
    assertHistoricalArrival(loaded.save);
  });
}

test('ordinary campaign writes refuse clock removal, route deletion, a rewritten anchor and a stale rewind', () => {
  const current = atThreeArrivals();
  const stale = clone(initial);
  for (const mutate of [
    save => { delete save.spaceRoutesV159.arrivalClockV8; },
    save => { delete save.spaceRoutesV159; },
    save => { save.spaceRoutesV159 = null; },
    save => { save.spaceRoutesV159.arrivalClockV8 = {
      version: 1, ownerCreatedAt: save.createdAt,
      legacy: { tripSequence: 27, completedSequence: 27, pendingTripId: null },
      arrivalsSinceMigration: 0, lastArrivalTripId: 'voyage-v159-27' }; },
    save => { save.spaceRoutesV159 = clone(stale.spaceRoutesV159); },
  ]) {
    const session = chronologyCampaignSessionV8(api, clone(current));
    const requested = clone(session.save); mutate(requested);
    assert.ok(api.parseSaveImport(JSON.stringify(requested)).save, 'a structurally valid but non-successor request');
    const before = [...session.storage.values], result = api.writeSaveWithStatus(requested, session.storage, session.key);
    assert.equal(result.persisted, false);
    assert.equal(result.failure, 'save-conflict');
    assert.deepEqual([...session.storage.values], before, 'primary and backup remain byte-for-byte unchanged');
    assert.deepEqual(result.save.spaceRoutesV159, current.spaceRoutesV159, 'the refused result returns the previous clock');
  }
});

test('an unrelated ordinary save keeps the clock while explicit same-owner import or replacement remains available', () => {
  const session = fourth();
  const changed = { ...session.save, profile: { ...session.save.profile, playTimeSeconds: 42 } };
  const written = api.writeSaveWithStatus(changed, session.storage, session.key);
  assert.equal(written.persisted, true, written.failure);
  assert.deepEqual(written.save.spaceRoutesV159.arrivalClockV8, session.save.spaceRoutesV159.arrivalClockV8);
  const exported = api.exportSave(written.save), parsed = api.parseSaveImport(exported);
  assert.deepEqual(parsed.save.spaceRoutesV159, written.save.spaceRoutesV159);
  const imported = api.importSaveWithStatus(api.exportSave(initial), session.storage, session.key);
  assert.equal(imported.persisted, true, imported.failure);
  assert.equal(imported.save.spaceRoutesV159.arrivalClockV8, undefined, 'explicit legacy restoration is not an ordinary rollback');
  const replaced = api.replaceSaveWithStatus(written.save, session.storage, session.key);
  assert.equal(replaced.persisted, true, replaced.failure);
  assert.deepEqual(replaced.save.spaceRoutesV159, written.save.spaceRoutesV159);
});

test('a legacy in-flight consent for 2025 is reviewed again before its real next arrival in 2004', () => {
  const hero = 'avp-scar-pre2004';
  const legacy = chronologyCampaignInitialV8(qa, api, { hero });
  const route = api.SPACE_ROUTES_V159[0];
  // Admit an old journal whose completed receipt was 19 and whose many
  // cancelled departure IDs reached 73. Loading it preserves its 2003 date.
  legacy.spaceRoutesV159 = { ...legacy.spaceRoutesV159, tripSequence: 73,
    currentSystemId: route.systems[1], location: { kind: 'system', systemId: route.systems[1] },
    arrivals: [{ tripId: 'voyage-v159-19', routeId: route.id, fromSystemId: route.systems[0],
      toSystemId: route.systems[1], legs: route.legs }] };
  const start = api.actSpaceRoutesV159(legacy.spaceRoutesV159, chronologyNextRouteV8({ api, save: legacy }),
    { ownerCreatedAt: legacy.createdAt, ship: api.spacePersonalShipV159(legacy) });
  assert.equal(start.accepted, true, start.message);
  const oldWarning = api.temporalDepartureWarningV1(legacy, api.galacticYearAfterArrivalsV1(74));
  assert.equal(oldWarning.beforeYear, 2003);
  assert.equal(oldWarning.afterYear, 2025);
  // This deletion only constructs the explicitly pre-V8 import fixture. No
  // live campaign can remove its clock through the ordinary writer above.
  delete start.state.arrivalClockV8;
  start.state.trip.manifest.temporalConsentV1 = api.temporalConsentForTripV1(oldWarning, start.state.trip.tripId);
  legacy.spaceRoutesV159 = start.state;
  const session = chronologyCampaignSessionV8(api, legacy);
  assert.equal(api.confirmedMainlineYearV1(session.save), 2003);
  assert.equal(session.save.spaceRoutesV159.arrivalClockV8, undefined);
  const action = chronologySailV8(session, { beforeArrival: true });
  assert.ok(action);
  assert.deepEqual(session.save.spaceRoutesV159.arrivalClockV8.legacy,
    { tripSequence: 74, completedSequence: 19, pendingTripId: 'voyage-v159-74' });
  assert.equal(session.save.spaceRoutesV159.trip.manifest.temporalConsentV1.afterYear, 2025);
  const before = session.bytes(), offered = session.act(action);
  assert.equal(offered.accepted, false);
  assert.equal(session.bytes(), before);
  const pending = session.scope.pendingTemporalRouteRefV1.current;
  assert.equal(pending.trigger, 'arrival');
  assert.equal(pending.tripId, 'voyage-v159-74');
  assert.equal(pending.warning.afterYear, 2004);
  assert.deepEqual(pending.warning.companions.map(person => person.id), [hero]);
  const writes = session.primaryWrites().length;
  session.scope.confirmTemporalDepartureV1();
  assert.equal(session.scope.pendingTemporalRouteRefV1.current, null);
  assert.equal(session.primaryWrites().length, writes + 1);
  assert.equal(api.confirmedMainlineYearV1(session.save), 2004);
  assert.equal(api.chronologyArrivalSequenceV8(session.save.spaceRoutesV159, session.save.createdAt), 20);
  assert.equal(session.save.spaceRoutesV159.arrivals.at(-1).tripId, 'voyage-v159-74');
  assert.equal(session.save.companionResidence.members.find(row => row.id === hero).relation, 'suspended');
  assert.equal(session.save.expeditionRoster.members.some(row => row.id === hero), false);
  const loaded = api.loadSaveWithStatus(session.storage, session.key);
  assert.equal(loaded.loaded, true);
  assert.deepEqual(loaded.save.spaceRoutesV159, session.save.spaceRoutesV159);
});

test('malformed clock writes are refused and a future primary cannot recover an older backup silently', () => {
  for (const mutate of [
    clock => { clock.version = 2; },
    clock => { clock.arrivalsSinceMigration = -1; },
  ]) {
    const session = fourth(), requested = clone(session.save), before = [...session.storage.values];
    mutate(requested.spaceRoutesV159.arrivalClockV8);
    const refused = api.writeSaveWithStatus(requested, session.storage, session.key);
    assert.equal(refused.persisted, false);
    assert.equal(refused.failure, 'invalid-save');
    assert.deepEqual([...session.storage.values], before);
  }
  const session = fourth(), future = clone(session.save);
  future.spaceRoutesV159.arrivalClockV8.version = 2;
  session.storage.values.set(session.key, JSON.stringify(future));
  const bytes = [...session.storage.values], loaded = api.loadSaveWithStatus(session.storage, session.key);
  assert.equal(loaded.loaded, false);
  assert.equal(loaded.failure, 'future-version');
  const ordinary = api.writeSaveWithStatus(initial, session.storage, session.key);
  assert.equal(ordinary.persisted, false);
  assert.equal(ordinary.failure, 'protected-save');
  assert.deepEqual([...session.storage.values], bytes);
});
