import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { cohortCampaignRoute } from './helpers/solo-v68-played-route.mjs';
import { thresholdsCampaignRoute } from './helpers/solo-v69-played-route.mjs';
import { formationCampaignRoute } from './helpers/solo-v90-played-route.mjs';
import { playQuatzaHunt } from './helpers/quatza-triage-route.mjs';
import { templeCampaignRoute } from './helpers/solo-v70-played-route.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const system = name => qa.load('app/game/systems/' + name + '.ts');
const { getChronicleRank } = system('clanChronicle');
const rank = save => getChronicleRank(save.prologue.chronicle);
const rite = system('bloodedTempleV174');
const yard = system('shipAcquisitionV89');
const { shipReceiptV161, shipAcquisitionAuthorityV161 } = system('shipReceiptV161');
const { resetShipProgressionWithStatus } = system('progression');
const deck = system('shipInterior25d');
const prep = system('shipPreparationV88');
const trip = system('firstInterstellarV173');

// Select the same 15-room layout as a new campaign before the trio forms.
// Every rite, rank, presentation and Temple receipt comes from played actions.
function playTempleOpening() {
  const cohort = cohortCampaignRoute({ riteOrder: 'bible' }).save;
  const origin = { ...cohort, prologue: { ...cohort.prologue, templeTriadFirstM017: true } };
  const thresholds = thresholdsCampaignRoute({ origin }).save;
  let save = formationCampaignRoute({ origin: thresholds }).save;
  assert.equal(rank(save), 'unblooded');
  const engine = system('quatzaRij');
  const hunt = playQuatzaHunt(engine, 'triad');
  hunt.prepare();
  hunt.fight();
  hunt.gatherAndReturn();
  function commit(command) {
    const result = engine.commitQuatzaRij(save, { ...command, mode: 'triad' });
    assert.ok(result.ok, result.message);
    save = { ...save, quatzaRij: result.state };
  }
  commit({ type: 'begin', expectedAttempts: 0 });
  for (let offset = 0; offset < hunt.input.length; offset += 64) {
    commit({ type: 'advance', expectedAttempts: 1, expectedTick: offset, input: hunt.input.slice(offset, offset + 64) });
  }
  for (const [index, subject] of ['companions', 'trophy'].entries()) {
    commit({ type: 'present-return', expectedAttempts: 1, expectedPresentations: index, subject });
  }

  const mask = system('quatzaMaskCeremonyL03');
  const gestures = [];
  let hall = mask.createQuatzaMaskCeremonyState();
  for (let action = mask.nextQuatzaMaskCeremonyAction(hall); action; action = mask.nextQuatzaMaskCeremonyAction(hall)) {
    assert(gestures.length < 240);
    const input = mask.quatzaMaskCeremonyActionInReach(hall) ? { type: 'act', action } : { type: 'walk', direction: 1 };
    hall = mask.stepQuatzaMaskCeremony(hall, input);
    assert(hall);
    gestures.push(input);
  }
  const naming = mask.completeQuatzaMaskCeremonyL03(save, gestures);
  assert(naming.ok, naming.message);
  const opening = templeCampaignRoute({ origin: { ...save, prologue: naming.prologue } }).save;
  assert.equal(rank(opening), 'young-blood');
  assert.equal(opening.soloV70.receipts.length, 15);
  assert(opening.soloV70.checkpoint.depthsM017.huntThreshold);
  return opening;
}

// The same movement and explicit doorway interactions as ShipInterior25D.
function board() {
  let roomId = deck.SHIP_INTERIOR_25D_DEFAULT_ROOM;
  let actor = deck.shipInterior25dSpawn(roomId);
  function walk(goal) {
    const path = deck.planShipInterior25dPath(roomId, actor, goal);
    assert(path, 'unreachable destination in ' + roomId);
    let remaining = path.points.slice(1);
    for (let frame = 0; remaining.length; frame++) {
      assert(frame < 1000, 'stalled in ' + roomId);
      const next = deck.stepShipInterior25dPath(roomId, actor, remaining, 1 / 60);
      assert.equal(next.blocked, false);
      remaining = next.remaining;
      actor = next.actor;
    }
  }
  return target => {
    const rooms = deck.SHIP_INTERIOR_25D_ROOMS;
    for (const to of deck.shipInterior25dRoomRoute(roomId, target).slice(1)) {
      const door = rooms[roomId].doors.find(entry => entry.targetRoomId === to);
      walk(door);
      const site = deck.nearbyShipInterior25dInteraction(roomId, actor);
      assert.equal(site?.type, 'door');
      const destination = deck.shipInterior25dTransition(roomId, site.door.id, actor);
      assert.equal(destination?.roomId, to);
      ({ roomId, actor } = destination);
    }
    walk(rooms[roomId].station.approach);
    const service = deck.nearbyShipInterior25dInteraction(roomId, actor);
    assert.equal(service?.type, 'service');
    assert.equal(service.station.id, target);
    return { space: 'ship-ground-v1', roomId, stationId: service.station.id, x: actor.x, y: actor.y };
  };
}

test('R2-M020–M023: the witnessed Blooded trio earns a hull, checks eight rooms and returns from the first quay', () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  const start = playTempleOpening();
  const initial = saves.replaceSaveWithStatus(start, storage);
  assert(initial.persisted, initial.failure);
  let save = initial.save;
  assert(resetShipProgressionWithStatus(save, storage).persisted);
  const owner = save.createdAt;
  function persist(update) {
    const written = saves.writeSaveWithStatus({ ...save, ...update }, storage);
    assert(written.persisted, written.failure);
    save = written.save;
  }
  function reload() {
    const loaded = saves.loadSaveWithStatus(storage);
    assert.equal(loaded.failure, null);
    assert.equal(loaded.save.createdAt, owner);
    save = loaded.save;
  }

  let at = Date.parse(save.soloV70.completedAt);
  function play(...actions) {
    for (const action of actions) {
      const expectedRevision = save.bloodedTempleV174?.events.length ?? 0;
      const result = rite.advanceBloodedTempleV174(save, { action, expectedRevision }, at += 100);
      assert(result.ok, result.notice);
      persist(result.update);
    }
  }
  play('present');
  for (const [index, room] of rite.BLOODED_ROOMS.entries()) {
    if (room.lane) play('lane');
    play('right', 'right', 'interact');
    if (index === 0) play('interact', 'lane');
    play('right');
    if (room.attacks) {
      for (const attack of room.attacks) play(attack === 'charge' ? 'guard' : 'dodge', 'signal', 'strike');
    } else if (index === 4) play('interact');
    play('right', 'right', 'next');
  }
  for (let face = 0; face < 2; face++) {
    for (const mark of [0, 1, 4, 7]) play({ mark });
    play('seal-mark');
  }
  assert.equal(shipAcquisitionAuthorityV161(save), null);
  play('return-tools', 'visit-quietly', 'right', 'right', 'greet-witness', 'present-hunt-record');
  reload();
  assert.equal(rank(save), 'blooded');
  // Three Temple chapters and the witnessed return credit the chronicle once.
  const earned = save.honorSourcesV169.entries.filter(entry => entry.delta > 0);
  assert.deepEqual(earned.map(entry => entry.id).sort(), [
    'chronicle:initiation-return',
    'chronicle:temple-three-shadows-changing-layout',
    'chronicle:temple-three-shadows-no-energy',
    'chronicle:temple-three-shadows-triad',
  ]);
  assert(earned.every(entry => entry.delta === 50));
  const settled = save;
  assert.equal(settled.profile.honor, start.profile.honor + 200);
  const record = rite.bloodedHuntRecordM017(save);
  assert(record.witnessed && record.hunts.length === 3 && record.hunts.every(hunt => hunt.confirmed));
  assert.equal(shipReceiptV161(save).status, 'not-started');

  const issued = playShipAcquisitionV161(qa, save, 'rights');
  persist({ shipAcquisitionV89: issued.shipAcquisitionV89 });
  reload();
  assert.equal(shipReceiptV161(save).status, 'rights-issued');
  const { entryX } = yard.SHIP_ACQUISITION_BINDING_V89;
  for (let count = 0; save.shipAcquisitionV89.actor.x < entryX; count++) {
    assert(count <= yard.SHIP_ACQUISITION_BINDING_V89.worldWidth / yard.SHIP_ACQUISITION_BINDING_V89.stride);
    const step = yard.actShipAcquisitionV89(save.shipAcquisitionV89, { kind: 'walk', direction: 1 }, {
      save, active: true, focused: true, suspended: false, authority: shipAcquisitionAuthorityV161(save),
      ...yard.shipAcquisitionSceneFactsV89(),
    });
    assert(step.accepted && step.changed, step.message);
    persist({ shipAcquisitionV89: step.state });
  }
  reload();
  const hull = shipReceiptV161(save).receipt;
  assert(hull);
  assert.equal(hull.ownerSaveCreatedAt, owner);

  const { missionId, hangar, quay } = trip.FIRST_INTERSTELLAR_V173;
  const context = () => ({
    save, shipId: hull.shipId, selectedMissionId: missionId, active: true, focused: true, suspended: false,
    fleet: prep.readShipPreparationFleetV88(save, storage),
  });
  const checklist = () => prep.evaluateShipPreparationV88(save.shipPreparationV88, context());
  const access = () => trip.firstInterstellarAccessV173(save, hull.shipId, checklist().ready, save.firstInterstellarV173);
  assert.equal(context().fleet?.selectedShipId, hull.shipId);
  assert.match(checklist().facts.find(item => item.stationId === 'clan-archives').details[0], /Blooded/);
  const approach = board();
  assert.equal(approach('galaxy-map').stationId, 'galaxy-map');
  const inspect = site => prep.inspectShipPreparationV88(save.shipPreparationV88, site, context());
  const plan = { kind: 'plan', route: 'stopover' };
  const submit = command => trip.commitFirstInterstellarV173(save.firstInterstellarV173, command, access());
  assert.equal(inspect(approach('launch-airlock')).accepted, false);
  for (const id of deck.SHIP_INTERIOR_25D_ROOM_ORDER) {
    assert.equal(submit(plan).accepted, false);
    const result = inspect(approach(id));
    assert(result.accepted && result.changed, result.message);
    persist({ shipPreparationV88: result.state });
  }
  reload();
  assert.equal(checklist().inspected, 8);
  assert.equal(approach('galaxy-map').stationId, 'galaxy-map');
  assert.equal(access().hullInstanceId, hull.instanceId);
  function fly(command, count = 1) {
    for (let i = 0; i < count; i++) {
      const result = submit(command);
      assert(result.accepted, result.message);
      persist({ firstInterstellarV173: result.state });
    }
  }
  const view = () => trip.inspectFirstInterstellarV173(save.firstInterstellarV173, owner).view;
  const receipt = () => trip.firstInterstellarReceiptV173(save, save.firstInterstellarV173);
  fly(plan);
  assert.equal(submit({ kind: 'launch' }).accepted, false);
  fly({ kind: 'walk', direction: 1 }, hangar.length - 1);
  fly({ kind: 'launch' });
  for (let index = 0; index < 3; index++) {
    const { targetBearing, bearing } = view();
    const delta = targetBearing - bearing;
    fly({ kind: 'steer', direction: Math.sign(delta) }, Math.abs(delta));
    if (index === 1) {
      assert.equal(submit({ kind: 'beacon' }).accepted, false);
      fly({ kind: 'relay' });
      reload();
      assert.equal(view().relayLogged, true);
    }
    fly({ kind: 'beacon' });
  }
  assert.equal(view().passingBeacon, 3);
  assert.equal(receipt(), null);
  const moor = (action, count) => fly({ kind: 'mooring', action }, count);
  moor({ type: 'lateral', direction: -1 }, 3);
  moor({ type: 'align' });
  moor({ type: 'speed', direction: -1 }, view().flight.speed - 1);
  moor({ type: 'advance' }, view().flight.distance / 10);
  moor({ type: 'lock', index: 0 });
  moor({ type: 'lock', index: 1 });
  moor({ type: 'ring', direction: 1 }, 2);
  moor({ type: 'berth' });
  assert.equal(view().phase, 'quay');
  fly({ kind: 'walk', direction: 1 }, quay.length - 1);
  reload();
  assert.equal(view().visitedDestination, 'SPACE-BASE-01');
  assert.equal(receipt(), null);
  fly({ kind: 'walk', direction: -1 }, quay.length - 1);
  reload();
  const imported = saves.parseSaveImport(saves.exportSave(save));
  assert(imported.save, imported.failure);
  save = imported.save;
  assert.equal(save.createdAt, owner);
  assert.deepEqual(shipReceiptV161(save).receipt, hull);
  assert.deepEqual(receipt(), {
    missionId: 'R2-M023', firstInterstellarComplete: true, visitedDestination: 'SPACE-BASE-01', shipId: hull.shipId,
  });
  assert.deepEqual(rite.bloodedHuntRecordM017(save), record);
  assert.deepEqual(save.soloV70.receipts, start.soloV70.receipts);
  assert.deepEqual(save.soloV90.receipts, start.soloV90.receipts);
  assert.equal(rank(save), 'blooded');
  assert.equal(save.profile.honor, settled.profile.honor);
  assert.deepEqual(save.honorSourcesV169, settled.honorSourcesV169);
  assert.deepEqual(save.missionProgress, start.missionProgress);
});
