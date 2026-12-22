import assert from 'node:assert/strict';
import {createRescueCampaignR1E} from './space-rescue-campaign-r1e.mjs';

/** Real recruited officers, real acquired hull and actual sortie reducers.
 * Battle damage and reached coordinates are explicit test inputs; this helper
 * does not claim that a person walked the browser scene. */
export function createRescuePlayerJourneyR1EE(qa, {hullLeft = 0, kitCount = 0, clanMarks = 500, approachLeg = 0} = {}) {
  const saves = qa.load('app/game/save.ts');
  const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
  const radio = qa.load('app/game/systems/spaceRescueHomingR1E.ts');
  const hull = qa.load('app/game/systems/spaceRouteHullR1C.ts');
  const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
  const presence = qa.load('app/game/systems/spaceRescuePresenceR1EE.ts');
  const walk = qa.load('app/game/systems/spaceRescueWalkR1EE.ts');
  const interior = qa.load('app/game/systems/shipInterior25d.ts');
  let base = createRescueCampaignR1E(qa, '2026-12-08T15:15:00.000Z');
  base = {...base, profile:{...base.profile, clanMarks}};
  const ship = routes.spacePersonalShipV159(base);
  if (kitCount) {
    const docking = qa.load('app/game/systems/clanShipDocking.ts');
    const service = qa.load('app/game/systems/spaceHullDockServiceR1D.ts');
    const supply = qa.load('app/game/systems/spaceHullSupplyR1D.ts');
    const visit = type => {
      const result = docking.actClanShipDocking(base.clanShipDocking, {type}, {
        ownerCreatedAt:base.createdAt, personalShipId:ship.shipId,
      });
      assert.equal(result.accepted, true, result.message);
      base = {...base, clanShipDocking:result.state};
    };
    for (const type of ['approach', 'dock', 'board']) visit(type);
    for (let index = 0; index < kitCount; index++) {
      const result = service.actSpaceHullDockServiceR1D(base, {kind:'buy-kit',
        expectedPurchaseSerial:index, expectedPriceMarks:supply.SPACE_HULL_KIT_PRICE_R1D});
      assert.equal(result.accepted, true, result.message);
      base = {...base, spaceRoutesV159:result.state, profile:{...base.profile, clanMarks:result.clanMarks}};
    }
    for (const type of ['return-to-personal', 'undock']) visit(type);
    assert.ok(saves.parseSaveImport(saves.exportSave(base)).save);
  }
  const read = save => presence.spaceRescuePlayerPresenceR1EE(save);
  function propose(save, action) {
    const result = routes.actSpaceRoutesV159(save.spaceRoutesV159, action, {
      ownerCreatedAt:save.createdAt, ship:routes.spacePersonalShipV159(save),
      clanMarks:save.profile.clanMarks,
      rescueCrewProof:crew.spaceRescueCrewProofR1E(save),
    });
    assert.equal(result.accepted, true, result.message);
    return presence.spaceRescueCampaignArrivalR1EE({...save, spaceRoutesV159:result.state,
      ...(result.clanMarksAfterRescueR1EB === undefined ? {} : {
        profile:{...save.profile, clanMarks:result.clanMarksAfterRescueR1EB},
      })});
  }
  const snapshots = [];
  function take(save, action) {
    const next = propose(save, action);
    const imported = saves.parseSaveImport(saves.exportSave(next));
    assert.ok(imported.save, imported.failure);
    snapshots.push(imported.save);
    return imported.save;
  }
  const order = (command, extra = {}) => ({kind:'rescue-sortie', command, ...extra});
  const observe = (space, checkpoint) => {
    const point = walk.rescueWalkCheckpointR1EE(space, checkpoint);
    assert.ok(point);
    return {space, x:point.x, y:point.y};
  };
  let save = take(base, {kind:'engage', routeId:'route-oseris-nivalis'});
  for (let leg = 0; leg < approachLeg; leg++) {
    if (routes.pendingSpaceIncidentV159(save.spaceRoutesV159)) save = take(save, {kind:'choose', option:0});
    save = take(save, {kind:'advance'});
  }
  if (routes.pendingSpaceIncidentV159(save.spaceRoutesV159)) save = take(save, {kind:'choose', option:0});
  save = {...save, spaceRoutesV159:{...save.spaceRoutesV159,
    hullConditionsR1C:hull.recordSpaceRouteBattleHullR1C(undefined, {
      ownerCreatedAt:save.createdAt, hullInstanceId:ship.instanceId, shipId:ship.shipId,
      tripId:save.spaceRoutesV159.trip.tripId, incidentId:'SPACE-E33', hullLeft,
    })}};
  save = take(save, {kind:'send-distress'});
  const signal = save.spaceRoutesV159.distressLogR1C[0];
  const target = radio.rescueHomingTargetR1E({ownerCreatedAt:save.createdAt,
    tripId:signal.tripId, routeId:signal.routeId, hullInstanceId:signal.hullInstanceId, atLeg:signal.atLeg});
  for (let count = 0; count < Math.abs(target.bearing); count++)
    save = take(save, {kind:'rescue-homing', command:'turn', direction:Math.sign(target.bearing)});
  for (let count = 0; count < target.band; count++)
    save = take(save, {kind:'rescue-homing', command:'band', direction:1});
  for (const command of ['scan', 'transmit', 'request-clan'])
    save = take(save, {kind:'rescue-homing', command});
  const acknowledged = save;
  let prepared = null;
  for (const command of ['reserve', 'configure-pilot', 'launch']) {
    save = take(save, order(command));
    if (command === 'reserve') prepared = save;
  }
  save = take(save, order('pilot-steer', {direction:1}));
  save = take(save, order('pilot-throttle', {direction:1}));
  save = take(save, order('pilot-burn'));
  save = take(save, order('pilot-throttle', {direction:-1}));
  save = take(save, order('pilot-steer', {direction:-1}));
  for (const command of ['pilot-hold', 'dock-start', 'dock-scan']) save = take(save, order(command));
  assert.equal(read(save).readout.docking.sealUnstable, false, 'fixture uses the known sound port');
  while (read(save).readout.docking.lateral !== read(save).readout.docking.targetLateral) {
    const docking = read(save).readout.docking;
    save = take(save, order('dock-align', {direction:Math.sign(docking.targetLateral - docking.lateral)}));
  }
  for (const command of ['dock-approach', 'dock-approach', 'dock-clamp-port',
    'dock-clamp-starboard', 'dock-seal', 'dock-equalize', 'dock-open']) save = take(save, order(command));
  const open = save;
  snapshots.length = 0;
  snapshots.push(open);
  const sourcePoint = interior.SHIP_INTERIOR_25D_ROOMS['launch-airlock'].station.approach;
  const enter = order('player-transfer-enter', {observation:{roomId:'launch-airlock', ...sourcePoint}});
  save = take(save, enter);
  const transfer = [save];
  for (let checkpoint = 1; checkpoint <= 6; checkpoint++) {
    save = take(save, order('player-transfer-step', {direction:1, observation:observe('transfer', checkpoint)}));
    transfer.push(save);
  }
  let inbound = null;
  for (let step = 0; read(save).phase !== 'at-clan-with-player'; step++) {
    assert.ok(step < 32, 'physical return terminates within its reserved maneuvers');
    save = take(save, order('safe-return-step'));
    if (!inbound && read(save).phase === 'inbound') inbound = save;
  }
  const atClan = save;
  save = take(save, order('player-reception-step', {observation:observe('reception', 1)}));
  const reception1 = save;
  save = take(save, order('player-reception-step', {observation:observe('reception', 2)}));
  return {base, acknowledged, prepared, open, transfer, inbound, atClan, reception1, received:save,
    snapshots, read, propose, order, observe, enter, ship};
}

/** A real F escort, reversible boarding and manual withdrawal. The returned
 * source position comes from the existing collision/door controllers, never
 * from a fixture-assigned actor. Browser tests still prove the rendered walk. */
export function createRescueInterventionHandoffR1EF(qa, journey = createRescuePlayerJourneyR1EE(qa)) {
  const interior = qa.load('app/game/systems/shipInterior25d.ts');
  const intervention = qa.load('app/game/systems/spaceRescueInterventionR1EF.ts');
  const saves = qa.load('app/game/save.ts');
  let save = journey.open;
  const snapshots = [save];
  const distance = (left, right) => Math.hypot(left.x - right.x, left.y - right.y);
  const readout = () => journey.read(save).readout.intervention;
  function take(order) {
    if (typeof order === 'string') order = {kind:order};
    const {kind, ...payload} = order;
    save = journey.propose(save, journey.order(kind, payload));
    snapshots.push(save);
  }
  function walk(target) {
    for (let count = 0; count < 100; count++) {
      const leader = readout().rescuer;
      assert.equal(leader.kind, 'source');
      if (distance(leader.actor, target) <= 1e-6) return;
      const path = interior.planShipInterior25dPath(leader.roomId, leader.actor, target);
      assert.ok(path);
      const next = path.points.find(point => distance(point, leader.actor) > 1e-6);
      assert.ok(next);
      const span = distance(next, leader.actor), length = Math.min(160, span);
      take({kind:'intervention-move',
        x:leader.actor.x + (next.x - leader.actor.x) * length / span,
        y:leader.actor.y + (next.y - leader.actor.y) * length / span});
    }
    assert.fail('rescuer could not reach a real interior point');
  }
  function room(roomId) {
    for (let count = 0; readout().rescuer.roomId !== roomId; count++) {
      assert.ok(count < 8);
      const leader = readout().rescuer;
      const path = interior.shipInterior25dRoomRoute(leader.roomId, roomId);
      const door = interior.SHIP_INTERIOR_25D_ROOMS[leader.roomId].doors.find(item => item.targetRoomId === path[1]);
      assert.ok(door);
      walk(door);
      if (readout().escorting) {
        for (let wait = 0; !interior.canShipInterior25dTransition(leader.roomId,
          door.targetRoomId, readout().player.actor); wait++) {
          assert.ok(wait < 20);
          take({kind:'intervention-move', x:door.x, y:door.y});
        }
      }
      take({kind:'intervention-door', doorId:door.id});
    }
  }
  take('intervention-start');
  room(readout().player.roomId);
  walk(readout().player.actor);
  take('intervention-assist');
  room('launch-airlock');
  walk(intervention.RESCUE_INTERVENTION_THRESHOLD_R1EF);
  for (let count = 0; distance(readout().player.actor, intervention.RESCUE_INTERVENTION_THRESHOLD_R1EF) > 64; count++) {
    assert.ok(count < 20);
    take({kind:'intervention-move', ...intervention.RESCUE_INTERVENTION_THRESHOLD_R1EF});
  }
  take('intervention-board');
  take('intervention-leave-player');
  take('intervention-return-rescuer');
  assert.equal(readout().player.kind, 'source');
  assert.equal(readout().player.roomId, 'launch-airlock');
  assert.equal(readout().rescuer.kind, 'cutter');
  assert.equal(readout().escorting, false);
  assert.equal(journey.read(save).readout.safeReturnSteps, undefined);
  const imported = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save, imported.failure);
  return {save:imported.save, snapshots};
}
