import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescueCampaignR1E, rescueCampaignCheckpointR1E} from './helpers/space-rescue-campaign-r1e.mjs';

const qa = homeworldSceneSsrV78();
const continuity = qa.load('app/game/systems/spaceRescueContinuityR1E.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const hull = qa.load('app/game/systems/spaceRouteHullR1C.ts');
const radio = qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const saves = qa.load('app/game/save.ts');
const campaign = createRescueCampaignR1E(qa, '2026-12-08T10:27:00.000Z');
const ship = routes.spacePersonalShipV159(campaign);
const context = {ownerCreatedAt:campaign.createdAt, ship, clanMarks:campaign.profile.clanMarks,
  rescueCrewProof:crew.spaceRescueCrewProofR1E(campaign)};

function actRoute(state, action) {
  const result = routes.actSpaceRoutesV159(state, action, context);
  assert.equal(result.accepted, true, result.message);
  return result.state;
}
function activeRescue() {
  let state = actRoute(null, {kind:'engage', routeId:'route-oseris-nivalis'});
  state.hullConditionsR1C = hull.recordSpaceRouteBattleHullR1C(undefined, {
    ownerCreatedAt:campaign.createdAt, hullInstanceId:ship.instanceId, shipId:ship.shipId,
    tripId:state.trip.tripId, incidentId:'SPACE-E33', hullLeft:0,
  });
  state = actRoute(state, {kind:'send-distress'});
  const target = radio.rescueHomingTargetR1E({ownerCreatedAt:campaign.createdAt,
    tripId:state.trip.tripId, routeId:state.trip.routeId, hullInstanceId:ship.instanceId, atLeg:0});
  for (let count = 0; count < Math.abs(target.bearing); count++)
    state = actRoute(state, {kind:'rescue-homing', command:'turn', direction:Math.sign(target.bearing)});
  for (let count = 0; count < target.band; count++)
    state = actRoute(state, {kind:'rescue-homing', command:'band', direction:1});
  for (const command of ['scan', 'transmit', 'request-clan'])
    state = actRoute(state, {kind:'rescue-homing', command});
  for (const command of ['reserve', 'configure-pilot', 'launch'])
    state = actRoute(state, {kind:'rescue-sortie', command});
  const checkpoint = rescueCampaignCheckpointR1E(campaign, state);
  const parsed = saves.parseSaveImport(saves.exportSave(checkpoint));
  assert.ok(parsed.save, parsed.failure);
  return parsed.save;
}
const inFlight = activeRescue();
function visit(save, type, fields = {}) {
  const result = docking.actClanShipDocking(save.clanShipDocking, {type, ...fields}, {
    ownerCreatedAt:save.createdAt, personalShipId:ship.shipId,
  });
  assert.equal(result.accepted, true, result.message);
  return {...save, clanShipDocking:result.state};
}
function historical(status) {
  let save = structuredClone(inFlight);
  for (const type of ['approach', 'dock', 'board']) {
    save = visit(save, type);
    if (save.clanShipDocking.status === status) break;
  }
  return save;
}

test('active route refuses a new clan visit even though the docking reducer alone permits approach', () => {
  assert.ok(continuity.spaceRescueClanVisitRefusalR1E(inFlight, {type:'approach'}));
  const approached = visit(inFlight, 'approach');
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(inFlight, approached), false);
  assert.equal(inFlight.clanShipDocking.status, 'free-flight');
  assert.ok(inFlight.spaceRoutesV159.trip);
});

test('ordinary clan visits and route movement remain possible when their locations are coherent', () => {
  assert.equal(continuity.spaceRescueClanVisitRefusalR1E(campaign, {type:'approach'}), null);
  const approached = visit(campaign, 'approach');
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(campaign, approached), true);
  const changedRoute = actRoute(inFlight.spaceRoutesV159,
    {kind:'rescue-sortie', command:'pilot-throttle', direction:1});
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(inFlight,
    {...inFlight, spaceRoutesV159:changedRoute}), true);
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(approached, inFlight), false,
    'cannot undock and start a trip in the same forged write');
});

test('each old conflicting visit exposes only its actual next exit', () => {
  const exits = {approach:'cancel-approach', docked:'undock', aboard:'return-to-personal'};
  const commands = ['approach', 'dock', 'board', 'cancel-approach', 'undock', 'return-to-personal'];
  for (const [status, allowed] of Object.entries(exits)) {
    const save = historical(status);
    assert.deepEqual(continuity.spaceRescueClanRecoveryActionR1E(save), {type:allowed});
    for (const type of commands)
      assert.equal(continuity.spaceRescueClanVisitRefusalR1E(save, {type}) === null,
        type === allowed, `${status}: ${type}`);
    assert.ok(continuity.spaceRescueClanVisitRefusalR1E(save,
      {type:'move-room', roomId:'conseil'}));
  }
});

test('old aboard conflict imports and exits in two real saved transitions without changing SOS or cutter', () => {
  let save = visit(historical('aboard'), 'move-room', {roomId:'conseil'});
  const imported = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save, 'historical contradiction remains recoverable at import');
  save = imported.save;
  const routeBefore = structuredClone(save.spaceRoutesV159);
  const marksBefore = save.profile.clanMarks;
  for (const [type, status] of [['return-to-personal', 'docked'], ['undock', 'free-flight']]) {
    assert.equal(continuity.spaceRescueClanVisitRefusalR1E(save, {type}), null);
    const next = visit(save, type);
    assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(save, next), true);
    const parsed = saves.parseSaveImport(saves.exportSave(next));
    assert.ok(parsed.save, parsed.failure);
    save = parsed.save;
    assert.equal(save.clanShipDocking.status, status);
    assert.deepEqual(save.spaceRoutesV159, routeBefore);
    assert.equal(save.profile.clanMarks, marksBefore);
  }
  assert.equal(continuity.spaceRescueClanRecoveryActionR1E(save), null);
  assert.equal(routes.spacePersonalShipV159(save).instanceId, ship.instanceId);
  assert.ok(actRoute(save.spaceRoutesV159,
    {kind:'rescue-sortie', command:'pilot-throttle', direction:1}));
});

test('old conflicting approach cancels without erasing any route history', () => {
  const previous = historical('approach');
  const next = visit(previous, 'cancel-approach');
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(previous, next), true);
  assert.deepEqual(next.spaceRoutesV159, previous.spaceRoutesV159);
});

test('successor guard rejects skipped exits, deleted owners, route resets and concurrent rescue movement', () => {
  const previous = historical('aboard');
  const validNext = visit(previous, 'return-to-personal');
  const skipped = visit(validNext, 'undock');
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(previous, skipped), false);
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(previous,
    {...previous, clanShipDocking:null}), false);
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(previous,
    {...validNext, spaceRoutesV159:null}), false);
  const moved = actRoute(previous.spaceRoutesV159,
    {kind:'rescue-sortie', command:'pilot-throttle', direction:1});
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(previous,
    {...validNext, spaceRoutesV159:moved}), false);
  const alteredHull = {...validNext, clanShipDocking:{...validNext.clanShipDocking,
    personalShipId:'avp-predator-mothership'}};
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(previous, alteredHull), false);
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(previous,
    {...validNext, createdAt:'2026-12-08T11:00:00.000Z'}), false);
});

test('unchanged old contradiction can autosave settings while preserving its recovery path', () => {
  const previous = historical('aboard');
  const next = {...previous, settings:{...previous.settings, masterVolume:0.25}};
  assert.equal(continuity.spaceRescueClanVisitSuccessorR1E(previous, next), true);
  assert.deepEqual(continuity.spaceRescueClanRecoveryActionR1E(next), {type:'return-to-personal'});
});

function storageWith(save) {
  const key = 'rescue-continuity-campaign';
  const entries = new Map([[key, JSON.stringify(save)]]);
  return {key, storage:{
    getItem: name => entries.get(name) ?? null,
    setItem: (name, value) => entries.set(name, value),
    removeItem: name => entries.delete(name),
  }};
}

test('real save writer rejects a new route/clan contradiction and preserves the durable campaign', () => {
  const {key, storage} = storageWith(inFlight);
  const before = storage.getItem(key);
  const refused = saves.writeSaveWithStatus(visit(inFlight, 'approach'), storage, key);
  assert.equal(refused.persisted, false);
  assert.equal(refused.failure, 'save-conflict');
  assert.equal(storage.getItem(key), before);
  assert.deepEqual(refused.save.spaceRoutesV159, inFlight.spaceRoutesV159);
});

test('real save writer preserves an imported conflict and commits each permitted exit separately', () => {
  let save = visit(historical('aboard'), 'move-room', {roomId:'conseil'});
  const {key, storage} = storageWith(save);
  const routeBefore = structuredClone(save.spaceRoutesV159);
  const settingsOnly = saves.writeSaveWithStatus({...save,
    settings:{...save.settings, masterVolume:0.25}}, storage, key);
  assert.equal(settingsOnly.persisted, true, settingsOnly.failure);
  save = settingsOnly.save;
  for (const type of ['return-to-personal', 'undock']) {
    const saved = saves.writeSaveWithStatus(visit(save, type), storage, key);
    assert.equal(saved.persisted, true, saved.failure);
    const reloaded = saves.parseSaveImport(storage.getItem(key));
    assert.ok(reloaded.save, reloaded.failure);
    save = reloaded.save;
    assert.deepEqual(save.spaceRoutesV159, routeBefore);
  }
  assert.equal(save.clanShipDocking.status, 'free-flight');
});

test('recovery hub renders only the next exit, including an old aboard save outside the hangar', () => {
  const noop = () => {};
  for (const [status, action] of [['approach','cancel-approach'],
    ['aboard','return-to-personal'], ['docked','undock']]) {
    let save = historical(status);
    if (status === 'aboard') save = visit(save, 'move-room', {roomId:'conseil'});
    const html = qa.render('app/game/ClanShipHub.tsx', {
      state:save.clanShipDocking, save, selectedShipId:ship.shipId, suspended:false,
      onAction:() => true, onOperations:() => true,
      onService:noop, onExit:noop, onOpenSettings:noop,
    });
    assert.match(html, /data-space-route-visit-recovery/);
    assert.equal((html.match(/<button\b/g) ?? []).length, 1);
    assert.ok(html.includes(`data-clan-ship-action="${action}"`));
    assert.doesNotMatch(html, /data-interior-world|data-clan-ship-room-target/);
  }
});
