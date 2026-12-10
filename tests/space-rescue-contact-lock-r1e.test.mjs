import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {playShipAcquisitionV161} from './helpers/ship-receipt-v161.mjs';

const qa = homeworldSceneSsrV78();
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const contacts = qa.load('app/game/systems/spaceTravelBoardingV1.ts');
const radio = qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const hull = qa.load('app/game/systems/spaceRouteHullR1C.ts');
const sorties = qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const saves = qa.load('app/game/save.ts');
const sortie = command => ({kind:'rescue-sortie', command});

function campaignAtContact({stance = 'hostile', hidden = false} = {}) {
  const routeId = 'route-oseris-cinder';
  const tripId = hidden ? 'voyage-v159-2' : 'voyage-v159-1';
  const incident = routes.drawSpaceIncidentV159(tripId, routeId);
  let owner, contact;
  for (let n = 0; n < 1000; n += 1) {
    const candidate = `2026-12-08T14:00:00.${String(n).padStart(3, '0')}Z`;
    const drawn = contacts.drawSpaceTravelContactV1(candidate, tripId, routeId);
    if (drawn?.stance === stance && (!hidden || drawn.atLeg === incident?.atLeg)) {
      owner = candidate; contact = drawn; break;
    }
  }
  assert.ok(owner && contact, 'fixed seeds must provide the requested real contact');
  const starter = saves.defaultSave(owner);
  starter.profile.rankId = 'blooded'; starter.profile.honor = 300;
  const campaign = playShipAcquisitionV161(qa, starter);
  const ship = routes.spacePersonalShipV159(campaign);
  assert.ok(ship.instanceId && ship.owned);
  const proof = {ownerCreatedAt:owner, rosterRevision:11,
    crewIds:['star-watch','black-suture','threshold-guard'],
    postIds:['conseil','soins','hangar']};
  const context = {ownerCreatedAt:owner, ship, clanMarks:500, rescueCrewProof:proof};
  const take = (raw, action) => {
    const result = routes.actSpaceRoutesV159(raw, action, context);
    assert.equal(result.accepted, true, result.message);
    assert.equal(routes.inspectSpaceRoutesV159(result.state, owner).status, 'valid');
    return result.state;
  };
  let state = take(null, {kind:'engage', routeId});
  if (hidden) {
    state = take(state, {kind:'cancel-before-movement'});
    state = take(state, {kind:'engage', routeId});
  }
  while (state.trip.legsDone < contact.atLeg) {
    if (routes.pendingSpaceIncidentV159(state)) state = take(state, {kind:'choose', option:0});
    state = take(state, {kind:'advance'});
  }
  if (!hidden && routes.pendingSpaceIncidentV159(state)) state = take(state, {kind:'choose', option:0});
  const conditions = hull.recordSpaceRouteBattleHullR1C(undefined, {
    ownerCreatedAt:owner, hullInstanceId:ship.instanceId, shipId:ship.shipId,
    tripId:state.trip.tripId, incidentId:'SPACE-E33', hullLeft:10,
  });
  assert.ok(conditions);
  state = {...state, hullConditionsR1C:conditions};
  state = take(state, {kind:'hull-diagnose'});
  state = take(state, {kind:'hull-stabilize'});
  state = take(state, {kind:'send-distress'});
  const origin = {ownerCreatedAt:owner, tripId:state.trip.tripId, routeId,
    hullInstanceId:ship.instanceId, atLeg:state.trip.distressR1C.atLeg};
  const target = radio.rescueHomingTargetR1E(origin);
  for (let n = 0; n < Math.abs(target.bearing); n += 1)
    state = take(state, {kind:'rescue-homing', command:'turn', direction:target.bearing < 0 ? -1 : 1});
  for (let n = 0; n < target.band; n += 1)
    state = take(state, {kind:'rescue-homing', command:'band', direction:1});
  for (const command of ['scan','transmit','request-clan'])
    state = take(state, {kind:'rescue-homing', command});
  return {state, context, take, contact, proof};
}

function readout(fixture, state) {
  const signal = state.distressLogR1C[0];
  return sorties.inspectRescueSortieR1EB(state.rescueSortieLogR1EB[0], {
    ownerCreatedAt:fixture.context.ownerCreatedAt, tripId:signal.tripId,
    routeId:signal.routeId, hullInstanceId:signal.hullInstanceId,
    atLeg:signal.atLeg, sourceSystemId:signal.originSystemId,
  }, fixture.proof).readout;
}

const hostile = campaignAtContact();
const neutral = campaignAtContact({stance:'passant'});
const masked = campaignAtContact({hidden:true});
const guard = (fixture, state, command, reports = {}) =>
  contacts.spaceRescueContactBlockedV1(state, sortie(command), {...fixture.context, ...reports});
const resolution = contact => ({kind:'boarding', contactId:contact.contactId,
  tripId:contact.tripId, result:{outcome:'repelled', dishonour:0}});

test('hostile contact prevents reserving a cutter before any fee or sortie is written', () => {
  const before = structuredClone(hostile.state);
  assert.equal(contacts.pendingSpaceTravelContactV1(before, hostile.context.ship).stance, 'hostile');
  for (const command of ['reserve','configure-pilot','launch','recall','safe-return-step'])
    assert.ok(guard(hostile, before, command), command);
  assert.deepEqual(hostile.state, before);
  assert.equal(before.rescueSortieLogR1EB, undefined);
  assert.equal(hostile.context.clanMarks, 500);
});

test('a same-leg hostile hidden behind a route incident cannot create the circular lock', () => {
  assert.ok(routes.pendingSpaceIncidentV159(masked.state));
  assert.equal(contacts.pendingSpaceTravelContactV1(masked.state, masked.context.ship), null);
  assert.ok(guard(masked, masked.state, 'reserve'));
  const revealed = masked.take(masked.state, {kind:'choose', option:0});
  assert.equal(contacts.pendingSpaceTravelContactV1(revealed, masked.context.ship).stance, 'hostile');
  assert.ok(guard(masked, revealed, 'reserve'));
});

test('pending boarding or spatial-battle reports block reservation even at a neutral contact', () => {
  assert.equal(guard(neutral, neutral.state, 'reserve'), null, 'neutral passage alone is not hostile');
  for (const reports of [{unsettledBoarding:true}, {unsettledIncident:true}]) {
    for (const command of ['reserve','launch','configure-pilot','recall','safe-return-step'])
      assert.match(guard(neutral, neutral.state, command, reports), /enregistrer|enregistré/);
  }
});

test('legacy prepared reservation can cancel without discarding the hostile contact or its report', () => {
  // Deliberately replay the formerly accepted state, bypassing only the new
  // contact guard; the production sortie/radio/route validators remain active.
  const prepared = hostile.take(hostile.state, sortie('reserve'));
  const before = structuredClone(prepared);
  const unsavedReport = resolution(hostile.contact);
  const blockedSettlement = contacts.resolveSpaceTravelContactV1(prepared, 320,
    unsavedReport, hostile.context);
  assert.equal(blockedSettlement.accepted, false);
  assert.match(blockedSettlement.message, /sortie de secours/);
  for (const command of ['recall', 'safe-return-step']) {
    assert.equal(guard(hostile, prepared, command, {unsettledBoarding:true}), null);
    const cancelled = hostile.take(prepared, sortie(command));
    assert.equal(readout(hostile, cancelled).phase, 'closed-no-extraction');
    assert.deepEqual(cancelled.trip, before.trip);
    assert.deepEqual(cancelled.arrivals, before.arrivals);
    assert.deepEqual(contacts.pendingSpaceTravelContactV1(cancelled, hostile.context.ship), hostile.contact);
    assert.ok(contacts.spaceTravelAdvanceBlockedV1(cancelled, {kind:'advance'}, hostile.context.ship));
    assert.ok(contacts.spaceTravelAdvanceBlockedV1(cancelled, {kind:'begin-return'}, hostile.context.ship));
    const settled = contacts.resolveSpaceTravelContactV1(cancelled, 320, unsavedReport, hostile.context);
    assert.equal(settled.accepted, true, settled.message);
    assert.equal(contacts.pendingSpaceTravelContactV1(settled.state, hostile.context.ship), null);
  }
  assert.deepEqual(prepared, before);
  assert.deepEqual(unsavedReport, resolution(hostile.contact));
});

test('launch, free recall and normal navigation cannot use the cancellation exception', () => {
  let state = hostile.take(hostile.state, sortie('reserve'));
  for (const command of ['reserve','configure-pilot','launch','fly-leg'])
    assert.ok(guard(hostile, state, command), command);
  state = hostile.take(state, sortie('configure-pilot'));
  assert.equal(guard(hostile, state, 'recall'), null);
  state = hostile.take(state, sortie('launch'));
  assert.ok(guard(hostile, state, 'recall'), 'a launched cutter is never a prepared cancellation');
  assert.ok(guard(hostile, state, 'pilot-throttle'));
  assert.equal(guard(hostile, state, 'safe-return-step'), null);
});

test('already-launched legacy cutter returns one guided step at a time while the hostile and report remain pending', () => {
  let state = hostile.take(hostile.state, sortie('reserve'));
  state = hostile.take(state, sortie('configure-pilot'));
  state = hostile.take(state, sortie('launch'));
  state = hostile.take(state, {kind:'rescue-sortie', command:'pilot-throttle', direction:1});
  state = hostile.take(state, sortie('pilot-burn'));
  const before = structuredClone(state);
  const reports = {unsettledBoarding:true, unsettledIncident:true};
  let steps = 0;
  while (readout(hostile, state).phase !== 'closed-no-extraction') {
    assert.ok(steps++ < 32);
    assert.equal(guard(hostile, state, 'safe-return-step', reports), null);
    const outcome = routes.actSpaceRoutesV159(state, sortie('safe-return-step'), hostile.context);
    assert.equal(outcome.accepted, true, outcome.message);
    assert.equal(outcome.clanMarksAfterRescueR1EB, undefined, 'no refund or second debit');
    state = outcome.state;
    assert.deepEqual(state.trip, before.trip, 'personal vessel stays on its exact leg');
    assert.deepEqual(state.hullConditionsR1C, before.hullConditionsR1C);
    assert.deepEqual(state.incidentLog, before.incidentLog);
    assert.deepEqual(state.arrivals, before.arrivals);
    assert.deepEqual(contacts.pendingSpaceTravelContactV1(state, hostile.context.ship), hostile.contact);
    state = routes.inspectSpaceRoutesV159(JSON.parse(JSON.stringify(state)), hostile.context.ownerCreatedAt).state;
    assert.ok(state, 'guided return replays after reload');
  }
  assert.ok(readout(hostile, state).fuelRemaining < readout(hostile, before).fuelRemaining);
  assert.ok(guard(hostile, state, 'safe-return-step', reports), 'closed sorties receive no exception');
  assert.ok(contacts.spaceTravelAdvanceBlockedV1(state, {kind:'advance'}, hostile.context.ship));
  assert.deepEqual(reports, {unsettledBoarding:true, unsettledIncident:true});
});

test('false phase, identity or radio cannot authorize cancellation or guided retreat', () => {
  const prepared = hostile.take(hostile.state, sortie('reserve'));
  const brokenCopies = [];
  const falsePhase = structuredClone(prepared);
  falsePhase.rescueSortieLogR1EB[0].phase = 'prepared'; brokenCopies.push(falsePhase);
  const falseCraft = structuredClone(prepared);
  falseCraft.rescueSortieLogR1EB[0].craftInstanceId = 'another-cutter'; brokenCopies.push(falseCraft);
  const noRadio = structuredClone(prepared);
  delete noRadio.rescueHomingLogR1E; brokenCopies.push(noRadio);
  const falseOrders = structuredClone(prepared);
  falseOrders.rescueSortieLogR1EB[0].orders.push({kind:'home-leg'}); brokenCopies.push(falseOrders);
  for (const invalid of brokenCopies) {
    assert.equal(routes.inspectSpaceRoutesV159(invalid, hostile.context.ownerCreatedAt).status, 'invalid-save');
    for (const command of ['recall','safe-return-step'])
      assert.ok(guard(hostile, invalid, command, {unsettledBoarding:true}), command);
  }
  const otherOwner = {...hostile.context, ownerCreatedAt:'2026-12-01T00:00:00.000Z', unsettledBoarding:true};
  assert.ok(contacts.spaceRescueContactBlockedV1(prepared, sortie('recall'), otherOwner));
});
