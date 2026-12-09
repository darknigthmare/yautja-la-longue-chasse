import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescueCampaignR1E} from './helpers/space-rescue-campaign-r1e.mjs';

const qa = homeworldSceneSsrV78();
const sortie = qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const transfer = qa.load('app/game/systems/spaceRescueTransferR1EE.ts');
const intervention = qa.load('app/game/systems/spaceRescueInterventionR1EF.ts');
const walk = qa.load('app/game/systems/spaceRescueWalkR1EE.ts');
const docking = qa.load('app/game/systems/spaceRescueDockingR1ED.ts');
const interior = qa.load('app/game/systems/shipInterior25d.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const radio = qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const hull = qa.load('app/game/systems/spaceRouteHullR1C.ts');
const contacts = qa.load('app/game/systems/spaceTravelBoardingV1.ts');
const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const ownerCreatedAt = '2026-12-08T10:00:00.000Z';
const proof = {ownerCreatedAt, rosterRevision: 11,
  crewIds: ['star-watch', 'black-suture', 'threshold-guard'],
  postIds: ['conseil', 'soins', 'hangar']};
const sourceObservation = {
  roomId: 'launch-airlock', ...interior.SHIP_INTERIOR_25D_ROOMS['launch-airlock'].station.approach,
};
const entering = () => ({kind: 'player-transfer-enter', observation: {...sourceObservation}});

function mission(atLeg = 8) {
  let origin;
  for (let id = 1; id <= 100; id++) {
    const candidate = {ownerCreatedAt, tripId: `voyage-v159-${id}`,
      routeId: 'route-transfer-test', hullInstanceId: 'owned-transfer-hull',
      sourceSystemId: 'system-oseris', atLeg};
    const port = docking.rescueDockingTargetR1ED(candidate);
    if (port.lateral === 0 && !port.sealUnstable) { origin = candidate; break; }
  }
  assert.ok(origin);
  let current = null;
  return {
    origin,
    get readout() { return current?.readout; },
    get record() { return current?.record; },
    try(command) { return sortie.actRescueSortieR1EB(current?.record ?? null, origin, proof, command); },
    take(command, direction) {
      if (typeof command === 'string') command = direction === undefined ? {kind: command} : {kind: command, direction};
      if (command.kind === 'reserve') command = {...command, proof};
      const next = this.try(command);
      assert.ok(next, `refused ${JSON.stringify(command)} at ${JSON.stringify(current?.readout)}`);
      const restored = sortie.inspectRescueSortieR1EB(JSON.parse(JSON.stringify(next.record)), origin, proof);
      assert.deepEqual(restored, next, 'every accepted action survives journal export/replay');
      current = restored;
      return this.readout;
    },
  };
}

function onStation(m, {pilotTicksBeforeHold} = {}) {
  for (const command of ['reserve', 'configure-pilot', 'launch']) m.take(command);
  m.take('pilot-steer', 1); m.take('pilot-throttle', 1);
  for (let leg = 0; leg < m.readout.legsRequired; leg++) m.take('pilot-burn');
  m.take('pilot-throttle', -1); m.take('pilot-steer', -1);
  if (pilotTicksBeforeHold !== undefined) {
    if ((pilotTicksBeforeHold - m.readout.pilot.tacticalTicks) % 2 === 1) m.take('pilot-scan');
    while (m.readout.pilot.tacticalTicks < pilotTicksBeforeHold) {
      m.take('pilot-steer', 1); m.take('pilot-steer', -1);
    }
  }
  m.take('pilot-hold');
  m.take('dock-start'); m.take('dock-scan');
  const lateral = m.readout.docking.targetLateral;
  for (let step = 0; step < Math.abs(lateral); step++) m.take('dock-align', lateral < 0 ? -1 : 1);
  for (const command of ['dock-approach', 'dock-approach', 'dock-clamp-port',
    'dock-clamp-starboard', 'dock-seal', 'dock-equalize', 'dock-open']) m.take(command);
  assert.equal(m.readout.docking.phase, 'open');
}

/** Observations come from actual bounded, collision-checked walking. Tests
 * resume at each confirmed threshold, exactly like the documented checkpoint. */
function observedWalk(space, fromCheckpoint, toCheckpoint) {
  const layout = walk.rescueWalkLayoutR1EE(space);
  let actor = walk.rescueWalkCheckpointR1EE(space, fromCheckpoint);
  const direction = Math.sign(toCheckpoint - fromCheckpoint);
  for (let frame = 0; frame < 100; frame++) {
    const before = actor;
    actor = walk.stepRescueWalkR1EE(layout, actor, {x: direction, y: 0}, .05);
    if (walk.reachedRescueWalkCheckpointR1EE(space, fromCheckpoint, before, actor) === toCheckpoint) {
      return {space, x: actor.x, y: actor.y};
    }
  }
  throw Error(`physical threshold unreachable: ${space} ${fromCheckpoint} -> ${toCheckpoint}`);
}

function walkOrder(m, direction = 1) {
  const player = m.readout.player;
  assert.ok(player);
  const space = player.stage === 'reception' ? 'reception' : 'transfer';
  const observation = observedWalk(space, player.checkpoint, player.checkpoint + direction);
  return space === 'reception' ? {kind: 'player-reception-step', observation}
    : {kind: 'player-transfer-step', direction, observation};
}

function board(m) {
  m.take(entering());
  for (let step = 1; step <= 6; step++) m.take(walkOrder(m));
  assert.equal(m.readout.player.checkpoint, 6);
}

function finishReturn(m, check = () => {}) {
  let steps = 0;
  while (!sortie.rescueSortieClosedR1EB(m.readout)) {
    const target = transfer.rescuePlayerExitWalkTargetR1EE(m.readout.player);
    const command = target ? walkOrder(m) : sortie.rescueSortieReturnOrderR1EB(m.readout);
    assert.ok(command, `no safe exit at ${JSON.stringify(m.readout)}`);
    check(command);
    m.take(command);
    assert.ok(++steps <= 27, 'walking and flight must finish inside the reserved budget');
  }
  return steps;
}

test('boarding requires the real free personal-airlock service and an open, held cutter', () => {
  const m = mission();
  m.take('reserve');
  assert.equal(m.try(entering()), null);
  const open = mission(); onStation(open);
  for (const observation of [
    {...sourceObservation, roomId: 'galaxy-map'},
    {...sourceObservation, x: 1},
    {...sourceObservation, x: NaN},
    {...sourceObservation, actorId: 'another-hunter'},
  ]) assert.equal(open.try({kind: 'player-transfer-enter', observation}), null);
  open.take('dock-close');
  assert.equal(open.try(entering()), null, 'equalized but closed is not a passage');
  open.take('dock-open'); open.take(entering());
  assert.deepEqual(open.readout.player, {actorId: transfer.rescuePlayerActorIdR1EE(ownerCreatedAt), stage: 'transfer', checkpoint: 0});
  assert.equal(open.try(entering()), null, 'the same actor cannot enter twice');
});

test('each real crossing persists, cannot skip a threshold, and interlocks doors and thrust', () => {
  const m = mission(); onStation(m); m.take(entering());
  const far = walk.rescueWalkCheckpointR1EE('transfer', 6);
  assert.equal(m.try({kind: 'player-transfer-step', direction: 1,
    observation: {space: 'transfer', x: far.x, y: far.y}}), null);
  assert.equal(m.try({kind: 'player-transfer-step', direction: 1,
    observation: {space: 'transfer', x: 340, y: 300}}), null, 'wall/fixture observation cannot grant progress');
  for (let checkpoint = 1; checkpoint <= 5; checkpoint++) {
    m.take(walkOrder(m));
    assert.equal(m.readout.player.checkpoint, checkpoint);
    assert.equal(m.readout.player.actorId, transfer.rescuePlayerActorIdR1EE(ownerCreatedAt));
    for (const kind of ['dock-close', 'dock-depressurize', 'dock-unseal', 'dock-release-port',
      'dock-release-starboard', 'dock-withdraw', 'recall', 'safe-return-step', 'player-transfer-cancel']) {
      assert.equal(m.try({kind}), null, kind);
    }
    assert.equal(m.try({kind: 'pilot-throttle', direction: 1}), null);
    assert.equal(sortie.rescueSortieReturnOrderR1EB(m.readout), null, 'return never fabricates walking');
  }
  m.take(walkOrder(m));
  assert.equal(m.readout.player.checkpoint, 6);
  m.take('dock-close');
  assert.equal(m.readout.docking.phase, 'equalized');
});

test('voluntary reversal returns the same actor to the hull before cancelling without extraction', () => {
  const m = mission(); onStation(m); m.take(entering());
  for (let n = 0; n < 3; n++) m.take(walkOrder(m));
  for (let n = 0; n < 3; n++) m.take(walkOrder(m, -1));
  assert.equal(m.readout.player.checkpoint, 0);
  m.take('player-transfer-cancel');
  assert.equal(transfer.rescuePlayerOnPersonalHullR1EE(m.readout.player), true);
  const prefix = structuredClone(m.record.orders);
  finishReturn(m);
  assert.equal(m.readout.phase, 'closed-no-extraction');
  assert.deepEqual(m.record.orders.slice(0, prefix.length), prefix);
  assert.equal(m.readout.player.stage, 'cancelled');
});

test('returned cutter waits for two real reception thresholds and never receives the player automatically', () => {
  const m = mission(); onStation(m); board(m);
  const fuel = m.readout.fuelRemaining, integrity = m.readout.pilot.integrityPercent;
  while (m.readout.phase !== 'at-clan-with-player') {
    const command = sortie.rescueSortieReturnOrderR1EB(m.readout);
    assert.ok(command); m.take(command);
  }
  assert.deepEqual(m.readout.player, {actorId: transfer.rescuePlayerActorIdR1EE(ownerCreatedAt), stage: 'reception', checkpoint: 0});
  assert.equal(m.try({kind: 'safe-return-step'}), null, 'the planner cannot disembark the actor');
  const landing = walk.rescueWalkCheckpointR1EE('reception', 2);
  assert.equal(m.try({kind: 'player-reception-step',
    observation: {space: 'reception', x: landing.x, y: landing.y}}), null);
  m.take(walkOrder(m));
  assert.equal(m.readout.phase, 'at-clan-with-player');
  const finalReception = walkOrder(m);
  m.take(finalReception);
  assert.equal(m.readout.phase, 'closed-player-rescued');
  assert.equal(m.readout.player.stage, 'received');
  assert.equal(m.readout.player.actorId, transfer.rescuePlayerActorIdR1EE(ownerCreatedAt));
  assert.equal(m.readout.fuelRemaining, fuel - 9, 'eight home sectors and real withdrawal consume fuel');
  assert.equal(m.readout.pilot.integrityPercent, integrity);
  assert.equal(m.try(finalReception), null, 'the same reception cannot be claimed twice');
  assert.equal(sortie.rescueSortieReturnRequiredR1EB(m.readout), false);
});

test('a 96-order journal in the passage retains five observed steps, real return and reception within 27 actions', () => {
  const m = mission(); onStation(m, {pilotTicksBeforeHold: 73});
  for (let cycle = 0; cycle < 4; cycle++) { m.take('dock-close'); m.take('dock-open'); }
  assert.equal(m.readout.ordersUsed, 94);
  assert.ok(m.readout.pilot.tacticalTicks < 80);
  m.take(entering()); m.take(walkOrder(m));
  assert.equal(m.readout.ordersUsed, 96);
  assert.equal(m.readout.player.checkpoint, 1);
  const prefix = structuredClone(m.record.orders);
  const fuel = m.readout.fuelRemaining, integrity = m.readout.pilot.integrityPercent;
  assert.equal(m.try(walkOrder(m, -1)), null, 'only progression to the safe cutter uses the reserve');
  assert.equal(m.try({kind: 'safe-return-step'}), null);
  assert.equal(finishReturn(m), 27);
  assert.equal(m.readout.safeReturnSteps, 27);
  assert.equal(m.readout.ordersUsed, 123);
  assert.equal(m.readout.phase, 'closed-player-rescued');
  assert.deepEqual(m.record.orders.slice(0, prefix.length), prefix);
  assert.equal(m.readout.fuelRemaining, fuel - 9);
  assert.equal(m.readout.pilot.integrityPercent, integrity);
});

test('80 pilot actions before boarding and 32 docking actions aboard both keep a real exit', () => {
  const atHull = mission(); onStation(atHull, {pilotTicksBeforeHold: 79});
  assert.equal(atHull.readout.pilot.tacticalTicks, 80);
  assert.equal(atHull.try(entering()), null, 'a new departure cannot start after the pilot cap');
  assert.equal(sortie.rescueSortieReturnOrderR1EB(atHull.readout).kind, 'safe-return-step');
  finishReturn(atHull);
  assert.equal(atHull.readout.phase, 'closed-no-extraction');
  assert.equal(atHull.readout.player, undefined);
  const aboard = mission(); onStation(aboard); board(aboard);
  while (aboard.readout.docking.steps < 32) {
    aboard.take(aboard.readout.docking.phase === 'open' ? 'dock-close' : 'dock-open');
  }
  assert.equal(aboard.readout.docking.phase, 'open');
  assert.equal(aboard.try(walkOrder(aboard, -1)), null, 'reserve cannot reopen optional visits');
  finishReturn(aboard);
  assert.equal(aboard.readout.phase, 'closed-player-rescued');
  assert.ok(aboard.readout.safeReturnSteps <= 27);
});

function routeMission() {
  const owner = '2026-12-08T15:15:00.000Z';
  const campaign = createRescueCampaignR1E(qa, owner);
  const ship = routes.spacePersonalShipV159(campaign);
  const context = {ownerCreatedAt: owner, ship, clanMarks: campaign.profile.clanMarks,
    rescueCrewProof: crew.spaceRescueCrewProofR1E(campaign)};
  let state = null;
  function act(action) {
    const result = routes.actSpaceRoutesV159(state, action, context);
    assert.equal(result.accepted, true, result.message);
    const restored = routes.inspectSpaceRoutesV159(JSON.parse(JSON.stringify(result.state)), owner);
    assert.equal(restored.status, 'valid'); state = restored.state;
    return state;
  }
  act({kind: 'engage', routeId: 'route-oseris-nivalis'});
  const conditions = hull.recordSpaceRouteBattleHullR1C(undefined, {ownerCreatedAt: owner,
    hullInstanceId: ship.instanceId, shipId: ship.shipId, tripId: state.trip.tripId,
    incidentId: 'SPACE-E33', hullLeft: 0});
  state = {...state, hullConditionsR1C: conditions};
  act({kind: 'send-distress'});
  const target = radio.rescueHomingTargetR1E({ownerCreatedAt: owner, tripId: state.trip.tripId,
    routeId: state.trip.routeId, hullInstanceId: ship.instanceId, atLeg: 0});
  for (let i = 0; i < Math.abs(target.bearing); i++) act({kind: 'rescue-homing', command: 'turn', direction: target.bearing < 0 ? -1 : 1});
  for (let i = 0; i < target.band; i++) act({kind: 'rescue-homing', command: 'band', direction: 1});
  for (const command of ['scan', 'transmit', 'request-clan']) act({kind: 'rescue-homing', command});
  const fixture = {
    campaign, context,
    get state() { return state; },
    get readout() { return routes.currentRescueSortieReadoutR1EE(state); },
    take(command, direction) {
      if (typeof command === 'string') command = direction === undefined ? {kind: command} : {kind: command, direction};
      const {kind, ...payload} = command;
      act({kind: 'rescue-sortie', command: kind, ...payload});
      return this.readout;
    },
  };
  onStation(fixture);
  return fixture;
}

test('player extraction preserves the exact abandoned hull, route and SOS and forbids remote hull actions', () => {
  const m = routeMission();
  const original = structuredClone(m.state);
  m.take(entering()); m.take(walkOrder(m));
  for (const action of [{kind: 'advance'}, {kind: 'choose', option: 0}, {kind: 'begin-return'},
    {kind: 'return-align'}, {kind: 'return-steer', direction: 1}, {kind: 'hull-diagnose'},
    {kind: 'hull-stabilize'}, {kind: 'install-hull-kit'}, {kind: 'send-distress'}]) {
    const denied = routes.actSpaceRoutesV159(m.state, action, m.context);
    assert.equal(denied.accepted, false, JSON.stringify(action));
    assert.deepEqual(denied.state, m.state);
  }
  finishReturn(m);
  assert.equal(m.readout.phase, 'closed-player-rescued');
  for (const key of ['trip', 'location', 'currentSystemId', 'hullConditionsR1C', 'distressLogR1C',
    'rescueHomingLogR1E', 'arrivals', 'incidentLog', 'retreatLogV1', 'shipHullSuppliesR1D']) {
    assert.deepEqual(m.state[key], original[key], key);
  }
  assert.equal(routes.actSpaceRoutesV159(m.state, {kind: 'advance'}, m.context).accepted, false);
  const forged = structuredClone(m.state); forged.trip = null;
  assert.equal(routes.inspectSpaceRoutesV159(forged, m.context.ownerCreatedAt).status, 'invalid-save');
});

test('a displaced SOS cannot start a real passage or import an actor at the old hull position', () => {
  const m = routeMission();
  const stale = structuredClone(m.state); stale.trip.legsDone = 1;
  assert.equal(routes.inspectSpaceRoutesV159(stale, m.context.ownerCreatedAt).status, 'valid', 'historical empty cutter remains recoverable');
  assert.equal(routes.actSpaceRoutesV159(stale,
    {kind: 'rescue-sortie', command: 'player-transfer-enter', observation: sourceObservation}, m.context).accepted, false);
  m.take(entering()); m.take(walkOrder(m));
  const forged = structuredClone(m.state); forged.trip.legsDone = 1;
  assert.equal(routes.inspectSpaceRoutesV159(forged, m.context.ownerCreatedAt).status, 'invalid-save');
});

test('unsettled hostile reports allow only observed forward disengagement and return, never new boarding', () => {
  for (const reports of [{unsettledBoarding: true}, {unsettledIncident: true}]) {
    const m = routeMission();
    const guarded = command => {
      const {kind, ...payload} = command;
      return contacts.spaceRescueContactBlockedV1(m.state,
        {kind: 'rescue-sortie', command: kind, ...payload}, {...m.context, ...reports});
    };
    assert.ok(guarded(entering()));
    // Reproduce an already-engaged checkpoint, as an old pending combat report
    // can survive a reload. Only the guard is bypassed to construct this state.
    m.take(entering()); m.take(walkOrder(m)); m.take(walkOrder(m));
    assert.ok(guarded(walkOrder(m, -1)));
    assert.ok(guarded({kind: 'dock-close'}));
    assert.ok(guarded({kind: 'recall'}));
    const misplaced = walkOrder(m); misplaced.observation.x = 1;
    assert.ok(guarded(misplaced));
    const trip = structuredClone(m.state.trip), signal = structuredClone(m.state.distressLogR1C);
    finishReturn(m, command => assert.equal(guarded(command), null, JSON.stringify(command)));
    assert.equal(m.readout.phase, 'closed-player-rescued');
    assert.deepEqual(m.state.trip, trip);
    assert.deepEqual(m.state.distressLogR1C, signal);
  }
});

const distance = (left, right) => Math.hypot(left.x - right.x, left.y - right.y);
function walkRescuer(m, target) {
  for (let count = 0; count < 100; count++) {
    const actor = m.readout.intervention.rescuer;
    assert.equal(actor.kind, 'source');
    if (distance(actor.actor, target) <= 1e-6) return;
    const path = interior.planShipInterior25dPath(actor.roomId, actor.actor, target);
    assert.ok(path);
    const next = path.points.find(point => distance(point, actor.actor) > 1e-6);
    assert.ok(next);
    const span = distance(next, actor.actor), length = Math.min(160, span);
    m.take({kind: 'intervention-move',
      x: actor.actor.x + (next.x - actor.actor.x) * length / span,
      y: actor.actor.y + (next.y - actor.actor.y) * length / span});
  }
  assert.fail('rescuer could not reach a real interior point');
}
function rescuerRoom(m, roomId) {
  for (let count = 0; m.readout.intervention.rescuer.roomId !== roomId; count++) {
    assert.ok(count < 8);
    const leader = m.readout.intervention.rescuer;
    const path = interior.shipInterior25dRoomRoute(leader.roomId, roomId);
    const door = interior.SHIP_INTERIOR_25D_ROOMS[leader.roomId].doors.find(item => item.targetRoomId === path[1]);
    assert.ok(door);
    walkRescuer(m, door);
    if (m.readout.intervention.escorting) {
      for (let wait = 0; !interior.canShipInterior25dTransition(leader.roomId,
        door.targetRoomId, m.readout.intervention.player.actor); wait++) {
        assert.ok(wait < 20);
        m.take({kind: 'intervention-move', x: door.x, y: door.y});
      }
    }
    m.take({kind: 'intervention-door', doorId: door.id});
  }
}

test('E owns the actor after entering, including cancellation: F cannot respawn them, while E can re-enter', () => {
  const m = mission(); onStation(m); m.take(entering());
  assert.equal(m.try({kind: 'intervention-start'}), null);
  m.take(walkOrder(m));
  assert.equal(m.try({kind: 'intervention-start'}), null);
  m.take(walkOrder(m, -1)); m.take('player-transfer-cancel');
  assert.equal(m.try({kind: 'intervention-start'}), null, 'cancelled E still owns the actual returned source point');
  const forged = structuredClone(m.record); forged.orders.push({kind: 'intervention-start'});
  assert.equal(sortie.inspectRescueSortieR1EB(forged, m.origin, proof).record, null);
  m.take(entering());
  assert.equal(m.readout.player.stage, 'transfer');
  assert.equal(m.readout.player.checkpoint, 0);
});

test('F must physically return player and rescuer before E can transport the same existing actor', () => {
  const m = mission(); onStation(m); m.take('intervention-start');
  assert.equal(m.try(entering()), null, 'rescuer still inside the source hull');
  rescuerRoom(m, m.readout.intervention.player.roomId);
  walkRescuer(m, m.readout.intervention.player.actor);
  m.take('intervention-assist');
  assert.equal(m.try(entering()), null, 'a consenting F escort still owns the actor');
  rescuerRoom(m, 'launch-airlock');
  walkRescuer(m, intervention.RESCUE_INTERVENTION_THRESHOLD_R1EF);
  while (distance(m.readout.intervention.player.actor, intervention.RESCUE_INTERVENTION_THRESHOLD_R1EF) > 64) {
    m.take({kind: 'intervention-move', ...intervention.RESCUE_INTERVENTION_THRESHOLD_R1EF});
  }
  m.take('intervention-board');
  assert.equal(m.readout.intervention.player.kind, 'cutter');
  assert.equal(m.try(entering()), null, 'F boarding is not an E arrival or a new source spawn');
  m.take('intervention-leave-player');
  assert.equal(m.try(entering()), null, 'the rescuer must also finish withdrawal');
  m.take('intervention-return-rescuer');
  assert.equal(sortie.rescueInterventionClearForDepartureR1EF(m.readout), true);
  const oldIntervention = structuredClone(m.readout.intervention);
  board(m);
  assert.equal(m.readout.player.actorId, oldIntervention.playerId, 'one published player identity spans F and E');
  finishReturn(m);
  assert.equal(m.readout.phase, 'closed-player-rescued');
  assert.deepEqual(m.readout.intervention, oldIntervention, 'F history stays unchanged after handing presence to E');
  assert.ok(m.readout.safeReturnSteps <= 32, 'historical F does not grant E a 160-step reserve');
});

test('starting the F safe withdrawal keeps its original return-only contract and cannot reopen E boarding', () => {
  const m = mission(); onStation(m); m.take('intervention-start');
  m.take('safe-return-step');
  assert.equal(sortie.rescueInterventionClearForDepartureR1EF(m.readout), true);
  assert.equal(m.readout.safeReturnSteps, 1);
  assert.equal(m.try(entering()), null);
  const forged = structuredClone(m.record); forged.orders.push(entering());
  assert.equal(sortie.inspectRescueSortieR1EB(forged, m.origin, proof).record, null);
  finishReturn(m);
  assert.equal(m.readout.phase, 'closed-no-extraction');
  assert.equal(m.readout.player, undefined);
});
