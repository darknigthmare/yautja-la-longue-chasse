import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescuePlayerJourneyR1EE} from './helpers/space-rescue-player-campaign-r1ee.mjs';
import {
  createSpaceRescueTransportFixtureR1EG, restoreSpaceRescueTransportFixtureR1EG,
  rescueTransportInteriorDriverR1EG, rescueTransportSourceSnapshotR1EG,
} from './helpers/space-rescue-transport-fixture-r1eg.mjs';

const qa = homeworldSceneSsrV78();
const transport = qa.load('app/game/systems/spaceRescueTransportR1EG.ts');
const intervention = qa.load('app/game/systems/spaceRescueInterventionR1EF.ts');
const sorties = qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const presence = qa.load('app/game/systems/spaceRescuePresenceR1EF.ts');
const clan = qa.load('app/game/systems/clanShipInterior.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const saves = qa.load('app/game/save.ts');

// Every reusable checkpoint below is produced by gameplay commands. Restoring
// one imports and replays its complete journal, never a forged actor snapshot.
const openFixture = createSpaceRescueTransportFixtureR1EG(qa,{stage:'airlock-open'});
const openCheckpoint = structuredClone(openFixture.campaign);
openFixture.actSortie('intervention-start');
const startedCheckpoint = structuredClone(openFixture.campaign);
const interior = rescueTransportInteriorDriverR1EG(qa,openFixture);
interior.room(openFixture.readout.intervention.player.roomId);
interior.walk(openFixture.readout.intervention.player.actor);
openFixture.actSortie('intervention-assist');
const escortingCheckpoint = structuredClone(openFixture.campaign);
interior.board();
const boardedCheckpoint = openFixture.reload();
const restore = (checkpoint=boardedCheckpoint)=>restoreSpaceRescueTransportFixtureR1EG(qa,checkpoint);

function runTo(f,phase,afterStep=()=>{}) {
  for (let count=0;f.readout.transport?.phase!==phase;count++) {
    assert.ok(count<transport.RESCUE_TRANSPORT_MAX_ORDERS_R1EG,
      `The transport must reach ${phase} in a bounded number of real maneuvers`);
    const before = f.readout;
    assert.ok(transport.nextRescueTransportStepR1EG(before),
      `No legal next step from ${before.transport?.phase} toward ${phase}`);
    const previousOrders = f.record.orders.length;
    f.actSortie('transport-step');
    assert.equal(f.record.orders.length,previousOrders+1);
    assert.equal(f.record.orders.at(-1).kind,'transport-step');
    assert.ok(f.readout.transport.steps<=transport.RESCUE_TRANSPORT_MAX_ORDERS_R1EG);
    assert.ok(f.readout.transport.maneuverSteps<=112);
    afterStep(f,before);
  }
  return f.readout;
}

function atClan() {
  const f = restore();
  f.actSortie('transport-confirm');
  runTo(f,'clan-docked');
  f.actSortie('transport-disembark-clan');
  assert.equal(f.readout.transport.phase,'clan-visit');
  return f;
}

function visitRoom(f,roomId,afterDoor=()=>{}) {
  for (let count=0;f.readout.transport.roomId!==roomId;count++) {
    assert.ok(count<8);
    const path = clan.clanShipInteriorRoomRoute(f.readout.transport.roomId,roomId);
    assert.ok(path.length>1);
    f.actSortie({kind:'transport-room',roomId:path[1]});
    afterDoor(f);
  }
}

function assertSourceUnchanged(f,source) {
  assert.deepEqual(rescueTransportSourceSnapshotR1EG(f.campaign),source,
    'a passenger transfer never transports, heals, duplicates or docks the personal hull');
}

test('transport commands accept only the fixed protocol and known clan rooms',()=>{
  for (const kind of ['transport-confirm','transport-step','transport-disembark-clan',
    'transport-reboard','transport-disembark-source']) {
    assert.deepEqual(transport.parseRescueTransportOrderR1EG({kind}),{kind});
    assert.equal(transport.parseRescueTransportOrderR1EG({kind,passengers:['invented']}),null);
  }
  assert.deepEqual(transport.parseRescueTransportOrderR1EG({kind:'transport-room',roomId:'soins'}),
    {kind:'transport-room',roomId:'soins'});
  for (const raw of [null,[],{kind:'transport-room'},{kind:'transport-room',roomId:'not-a-clan-room'},
    {kind:'transport-room',roomId:'hangar',x:0,y:0},{kind:'transport-step',fuelRemaining:999},
    {kind:'transport-confirm',feeMarks:0},{kind:'transport-disembark-clan',playerId:'another-hunter'}]) {
    assert.equal(transport.parseRescueTransportOrderR1EG(raw),null);
  }
});

test('a passage cannot be bought before genuine consent and complete local boarding',()=>{
  for (const checkpoint of [openCheckpoint,startedCheckpoint,escortingCheckpoint]) {
    const f = restore(checkpoint);
    assert.equal(transport.rescueTransportCanConfirmR1EG(f.readout),false);
    const before = structuredClone(f.campaign);
    for (const kind of ['transport-confirm','transport-step','transport-disembark-clan',
      'transport-reboard','transport-disembark-source']) {
      assert.equal(f.attemptSortie(kind).accepted,false,kind);
    }
    assert.deepEqual(f.campaign,before);
  }
  const f = restore();
  assert.equal(transport.rescueTransportCanConfirmR1EG(f.readout),true);
  assert.deepEqual(intervention.rescueInterventionManifestR1EF(f.readout.intervention),
    [f.readout.intervention.playerId]);
});

test('preparation costs 180 additional marks once, and insufficient funds leave the boarded campaign intact',()=>{
  assert.equal(transport.RESCUE_TRANSPORT_PRICE_R1EG,180);
  const insufficient = createSpaceRescueTransportFixtureR1EG(qa,{clanMarks:359});
  assert.equal(insufficient.campaign.profile.clanMarks,179);
  const before = structuredClone(insufficient.campaign);
  assert.equal(insufficient.attemptSortie('transport-confirm').accepted,false);
  assert.deepEqual(insufficient.campaign,before);
  const f = restore();
  assert.equal(f.campaign.profile.clanMarks,180,'the earlier paid rescue already consumed its own 180 marks');
  f.actSortie('transport-confirm');
  assert.equal(f.campaign.profile.clanMarks,0);
  assert.equal(f.readout.transport.feeMarks,180);
  assert.equal(f.readout.transport.phase,'to-clan');
  const confirmed = structuredClone(f.campaign);
  assert.equal(f.attemptSortie('transport-confirm').accepted,false);
  assert.deepEqual(f.campaign,confirmed,'repeated preparation cannot charge or refill a second time');
  f.reload();
});

test('the legacy withdrawal still disembarks its locally boarded hunter and cannot turn into passenger transport',()=>{
  const f = restore();
  f.actSortie('safe-return-step');
  assert.equal(f.readout.intervention.player.kind,'source');
  assert.equal(f.readout.transport,undefined);
  assert.equal(f.attemptSortie('transport-confirm').accepted,false);
  assert.equal(f.campaign.profile.clanMarks,180);
  for (let count=0;f.readout.phase!=='closed-no-extraction';count++) {
    assert.ok(count<160);
    f.actSortie('safe-return-step');
  }
  f.reload();
  assert.equal(f.readout.transport,undefined);
});

test('clan reception cannot precede physical arrival, and a passenger stays distinct from the source hull through the whole zero-balance round trip',()=>{
  const f = restore();
  const source = rescueTransportSourceSnapshotR1EG(f.campaign);
  const prefix = structuredClone(f.record.orders);
  const originalPlayer = f.readout.intervention.playerId;
  const originalCutter = f.record.craftInstanceId;
  const fuelRefills = [];
  const check = (current,before) => {
    const after = current.readout;
    assertSourceUnchanged(current,source);
    assert.equal(current.campaign.profile.clanMarks,0);
    assert.equal(current.record.craftInstanceId,originalCutter);
    assert.equal(after.intervention.playerId,originalPlayer);
    assert.ok(after.pilot.integrityPercent<=before.pilot.integrityPercent);
    assert.ok(after.pilot.tacticalTicks>=before.pilot.tacticalTicks);
    assert.ok(after.docking.steps>=before.docking.steps);
    if (after.fuelRemaining>before.fuelRemaining) {
      assert.ok(before.phase==='clan-hangar' || after.phase==='clan-hangar');
      fuelRefills.push(after.fuelRemaining-before.fuelRemaining);
    }
    if (after.transport.phase!=='closed') {
      assert.equal(current.availableCrewProof,null,'the same three officers remain reserved through the visit and return');
      assert.deepEqual(presence.activeSpaceRescuePresenceR1EF(current.campaign)?.crewIds,
        ['star-watch','black-suture','threshold-guard']);
    }
    current.reload();
  };
  let before = f.readout;
  f.actSortie('transport-confirm');
  check(f,before);
  assert.equal(f.attemptSortie('transport-disembark-clan').accepted,false);
  assert.equal(f.attemptSortie('transport-reboard').accepted,false);
  assert.equal(f.attemptSortie('transport-disembark-source').accepted,false);
  runTo(f,'clan-docked',check);
  assert.equal(f.readout.phase,'clan-hangar');
  assert.equal(f.readout.legsFromBase,0);
  assert.equal(f.readout.pilot.throttle,0);
  assert.equal(f.readout.intervention.player.kind,'cutter','arrival alone does not teleport the passenger out of the craft');
  before = f.readout;
  f.actSortie('transport-disembark-clan');
  check(f,before);
  assert.equal(f.readout.intervention.player.kind,'clan');
  assert.equal(f.readout.transport.roomId,'hangar');
  assert.deepEqual(intervention.rescueInterventionManifestR1EF(f.readout.intervention),[]);
  assert.equal(f.attemptSortie('transport-disembark-clan').accepted,false);
  for (const roomId of ['soins','conseil','archives','trophees','armurerie','entrainement','hangar']) {
    visitRoom(f,roomId,current=>{
      assert.equal(current.readout.intervention.player.kind,'clan');
      assertSourceUnchanged(current,source);
      current.reload();
    });
  }
  before = f.readout;
  f.actSortie('transport-reboard');
  check(f,before);
  assert.equal(f.readout.intervention.player.kind,'cutter');
  assert.equal(f.attemptSortie('transport-reboard').accepted,false);
  assert.equal(f.attemptSortie('transport-disembark-source').accepted,false);
  runTo(f,'source-docked',check);
  assert.equal(f.readout.docking.phase,'open');
  assert.equal(f.readout.intervention.player.kind,'cutter');
  before = f.readout;
  f.actSortie('transport-disembark-source');
  check(f,before);
  assert.equal(f.readout.intervention.player.kind,'source');
  assert.equal(f.readout.intervention.player.roomId,'launch-airlock');
  runTo(f,'closed',check);
  assert.equal(f.readout.phase,'closed-transport');
  assert.equal(f.readout.intervention.rescuer.kind,'cutter');
  assert.equal(f.readout.transport.returnFuelLoaded,true);
  assert.deepEqual(fuelRefills,[2*f.readout.legsRequired+2],
    'the prepaid clan hangar loads exactly one real round-trip fuel allocation');
  assert.equal(f.readout.fuelRemaining,0);
  assert.equal(presence.activeSpaceRescuePresenceR1EF(f.campaign),null);
  assert.ok(f.availableCrewProof,'the officers are available only after final return');
  assert.deepEqual(f.record.orders.slice(0,prefix.length),prefix);
  assert.ok(f.record.orders.length<=576);
  assert.equal(f.campaign.spaceRoutesV159.hullConditionsR1C[0].integrityPercent,0);
});

test('an active passenger passage refuses competing personal-route and hull operations throughout the clan visit',()=>{
  const f = atClan();
  const before = structuredClone(f.campaign);
  for (const action of [{kind:'advance'},{kind:'begin-return'},{kind:'return-align'},
    {kind:'hull-diagnose'},{kind:'hull-stabilize'},{kind:'install-hull-kit'},
    {kind:'send-distress'},{kind:'rescue-homing',command:'reset'},
    {kind:'engage',routeId:'route-oseris-nivalis'}]) {
    const result = f.attemptRoute(action);
    assert.equal(result.accepted,false,action.kind);
    assert.equal(result.changed,false);
  }
  assert.deepEqual(f.campaign,before);
  assert.equal(f.attemptSortie('intervention-leave-player').accepted,false);
  assert.equal(f.attemptSortie('recall').accepted,false);
});

test('a clan passenger can only cross connected rooms and must regain the hangar before reboarding',()=>{
  const f = atClan();
  const room = f.readout.transport.roomId;
  const adjacent = clan.CLAN_SHIP_INTERIOR_ROOMS[room].doors.map(door=>door.targetRoomId);
  const far = Object.keys(clan.CLAN_SHIP_INTERIOR_ROOMS).find(id=>id!==room && !adjacent.includes(id));
  assert.ok(far);
  assert.equal(f.attemptSortie({kind:'transport-room',roomId:far}).accepted,false);
  assert.equal(f.attemptSortie({kind:'transport-room',roomId:room}).accepted,false);
  f.actSortie({kind:'transport-room',roomId:adjacent[0]});
  assert.equal(f.attemptSortie('transport-reboard').accepted,false);
  visitRoom(f,'hangar',current=>current.reload());
  f.actSortie('transport-reboard');
  assert.equal(f.readout.transport.phase,'to-source');
  assert.equal(f.attemptSortie({kind:'transport-room',roomId:adjacent[0]}).accepted,false);
});

test('32 visitor door crossings preserve only the bounded route back to the hangar and the already paid onward passage',()=>{
  const f = atClan();
  visitRoom(f,'conseil');
  while (f.readout.transport.visitSteps<transport.RESCUE_TRANSPORT_VISIT_ORDERS_R1EG) {
    f.actSortie({kind:'transport-room',
      roomId:f.readout.transport.roomId==='conseil' ? 'archives' : 'conseil'});
  }
  const currentRoom = f.readout.transport.roomId;
  const path = clan.clanShipInteriorRoomRoute(currentRoom,'hangar');
  const wrongWay = clan.CLAN_SHIP_INTERIOR_ROOMS[currentRoom].doors
    .find(door=>door.targetRoomId!==path[1]);
  assert.ok(wrongWay);
  const before = structuredClone(f.campaign);
  assert.equal(f.attemptSortie({kind:'transport-room',roomId:wrongWay.targetRoomId}).accepted,false);
  assert.deepEqual(f.campaign,before);
  assert.equal(f.attemptSortie('transport-reboard').accepted,false);
  visitRoom(f,'hangar',current=>current.reload());
  assert.ok(f.readout.transport.visitSteps<=transport.RESCUE_TRANSPORT_VISIT_ORDERS_R1EG+
    transport.RESCUE_TRANSPORT_VISIT_RETURN_STEPS_R1EG);
  f.actSortie('transport-reboard');
  runTo(f,'source-docked');
  f.actSortie('transport-disembark-source');
  runTo(f,'closed');
  f.reload();
  assert.equal(f.campaign.profile.clanMarks,0);
  assert.ok(f.readout.transport.steps<=160);
});

test('a genuinely boarded hunter at the 320-order interior limit can still pay for and complete the bounded transport',()=>{
  const f = restore(escortingCheckpoint);
  const motion = rescueTransportInteriorDriverR1EG(qa,f);
  motion.room('launch-airlock');
  motion.walk(intervention.RESCUE_INTERVENTION_THRESHOLD_R1EF);
  while (f.readout.interventionOrdersUsed<319) {
    const actor = f.readout.intervention.rescuer.actor;
    f.actSortie({kind:'intervention-move',x:actor.x===600 ? 640 : 600,y:710});
  }
  f.actSortie('intervention-board');
  assert.equal(f.readout.interventionOrdersUsed,320);
  const prefix = structuredClone(f.record.orders);
  const navigationOrders = sorties.rescueSortieManualOrdersUsedR1EB(f.readout);
  f.actSortie('transport-confirm');
  runTo(f,'clan-docked');
  f.actSortie('transport-disembark-clan');
  f.reload();
  f.actSortie('transport-reboard');
  runTo(f,'source-docked');
  f.actSortie('transport-disembark-source');
  runTo(f,'closed');
  f.reload();
  assert.equal(f.readout.interventionOrdersUsed,320);
  assert.equal(sorties.rescueSortieManualOrdersUsedR1EB(f.readout),navigationOrders);
  assert.deepEqual(f.record.orders.slice(0,prefix.length),prefix);
  assert.ok(f.record.orders.length<=576);
  assert.equal(f.campaign.profile.clanMarks,0);
});

test('forged arrivals, duplicate fuel grants, passenger checkpoints and broken identities cannot pass the save boundary',()=>{
  const f = restore();
  const base = structuredClone(f.campaign);
  for (const mutate of [
    record=>record.orders.push({kind:'transport-disembark-clan'}),
    record=>record.orders.push({kind:'transport-confirm'},{kind:'transport-disembark-clan'}),
    record=>record.orders.push({kind:'transport-confirm'},{kind:'transport-reboard'}),
    record=>record.orders.push({kind:'transport-confirm'},{kind:'transport-confirm'}),
    record=>record.orders.push({kind:'transport-confirm',feeMarks:0}),
    record=>record.orders.push({kind:'transport-step',fuelRemaining:99}),
    record=>{record.transport={phase:'clan-visit',returnFuelLoaded:true};},
    record=>{record.passengers=['invented-hunter'];},
    record=>{record.ownerCreatedAt='foreign-owner';},
    record=>{record.craftInstanceId='another-cutter';},
    record=>{record.hullInstanceId='another-source-hull';},
  ]) {
    const forged = structuredClone(base);
    mutate(forged.spaceRoutesV159.rescueSortieLogR1EB[0]);
    assert.equal(routes.inspectSpaceRoutesV159(forged.spaceRoutesV159,forged.createdAt).status,'invalid-save');
    assert.equal(saves.parseSaveImport(JSON.stringify(forged)).failure,'invalid-save');
    assert.throws(()=>saves.exportSave(forged),/invalid campaign save/);
  }
  assert.deepEqual(f.campaign,base);
});

function storageSession(data=new Map()) {
  return {data,fault:null,
    get length() { return data.size; },
    key(index) { return [...data.keys()][index] ?? null; },
    getItem(key) { return data.get(key) ?? null; },
    setItem(key,value) {
      if (key===saves.SAVE_STORAGE_KEY && this.fault==='throw') throw Error('Quota');
      if (key===saves.SAVE_STORAGE_KEY && this.fault==='drop') return;
      data.set(key,value);
    },
    removeItem(key) { data.delete(key); },
  };
}

function nextCampaign(save,command) {
  const f = restore(save);
  f.actSortie(command);
  return f.campaign;
}

function assertCrossedProtocolRejected(f,order,{persist=false}={}) {
  const before=structuredClone(f.campaign);
  const result=f.attemptSortie(order);
  assert.equal(result.accepted,false,order.kind);
  assert.equal(result.changed,false);
  assert.equal(sorties.actRescueSortieR1EB(f.record,f.origin,f.proof,order),null,
    'the journal reducer itself excludes the competing player protocol');
  const mixed=structuredClone(before);
  const record=mixed.spaceRoutesV159.rescueSortieLogR1EB.find(item=>item.tripId===f.origin.tripId);
  record.orders.push(order);
  assert.equal(sorties.inspectRescueSortieR1EB(record,f.origin,f.proof).record,null);
  assert.equal(saves.parseSaveImport(JSON.stringify(mixed)).failure,'invalid-save');
  if (persist) {
    const storage=storageSession();
    assert.equal(saves.writeSaveWithStatus(before,storage).persisted,true);
    const bytes=[...storage.data];
    assert.equal(saves.writeSaveWithStatus(mixed,storage).persisted,false);
    assert.deepEqual([...storage.data],bytes);
  }
  assert.deepEqual(f.campaign,before);
}

test('the independent E passage remains exclusive of a paid F2 visit during walking, cancellation and durable reception',()=>{
  const journey=createRescuePlayerJourneyR1EE(qa);
  const cancelled=journey.propose(journey.transfer[0],journey.order('player-transfer-cancel'));
  const checkpoints=[journey.transfer[0],journey.transfer[3],journey.transfer[6],
    journey.inbound,journey.atClan,journey.reception1,journey.received,cancelled];
  assert.ok(checkpoints.every(Boolean));
  for (const checkpoint of checkpoints) {
    const f=restore(checkpoint);
    assert.ok(f.readout.player,'the actual E journal already owns this hunter');
    assert.equal(f.readout.transport,undefined);
    assert.ok(f.campaign.profile.clanMarks>=transport.RESCUE_TRANSPORT_PRICE_R1EG,
      'insufficient funds must not be the reason this alternative is refused');
    assert.equal(transport.rescueTransportCanConfirmR1EG(f.readout),false);
    assertCrossedProtocolRejected(f,{kind:'transport-confirm'},
      {persist:f.readout.player.stage==='cancelled'});
    for (const command of ['intervention-start','intervention-board','transport-step',
      'transport-disembark-clan','transport-reboard','transport-disembark-source']) {
      assert.equal(f.attemptSortie(command).accepted,false,command);
    }
    f.reload();
  }
  assert.equal(journey.read(cancelled).player.stage,'cancelled');
  assert.equal(journey.read(journey.received).clanArrival.kind,'rescue-cutter');
});

test('F2 cannot enter E even after the paid return has reopened the source airlock and the medic is aboard again',()=>{
  const interior=qa.load('app/game/systems/shipInterior25d.ts');
  const playerPresence=qa.load('app/game/systems/spaceRescuePresenceR1EE.ts');
  const enter={kind:'player-transfer-enter',observation:{roomId:'launch-airlock',
    ...interior.SHIP_INTERIOR_25D_ROOMS['launch-airlock'].station.approach}};
  // This same valid service observation remains admissible after an ordinary,
  // fully played F1 withdrawal. Only the chosen F2 contract excludes it below.
  const handoff=restore();
  handoff.actSortie('intervention-leave-player');
  handoff.actSortie('intervention-return-rescuer');
  assert.equal(sorties.rescueInterventionClearForDepartureR1EF(handoff.readout),true);
  assert.equal(handoff.attemptSortie(enter).accepted,true);

  const f=restore();
  f.actSortie('transport-confirm');
  const check=()=>{
    assert.equal(f.readout.player,undefined,'F2 never creates a second E player register');
    assertCrossedProtocolRejected(f,enter);
    const projection=playerPresence.spaceRescuePlayerPresenceR1EE(f.campaign);
    assert.equal(projection.actorId,f.readout.intervention.playerId);
    assert.equal(projection.activeTransfer,false);
    assert.equal(projection.clanArrival,null,'a paid visitor has no durable E arrival receipt');
    assert.equal(projection.player,null);
    if (f.readout.intervention.player.kind==='clan') {
      assert.equal(projection.location,'clan-ship');
      assert.equal(projection.onPersonalHull,false);
      assert.equal(f.campaign.clanShipDocking.status,'free-flight');
    }
  };
  check();
  runTo(f,'clan-docked');check();
  f.actSortie('transport-disembark-clan');check();
  f.actSortie('transport-reboard');check();
  runTo(f,'source-docked');check();
  f.actSortie('transport-disembark-source');check();
  for (let steps=0;f.readout.intervention.rescuer.kind!=='cutter';steps++) {
    assert.ok(steps<8);
    f.actSortie('transport-step');
  }
  assert.equal(f.readout.transport.phase,'returning-empty');
  assert.equal(f.readout.docking.phase,'open');
  assert.equal(f.readout.intervention.player.kind,'source');
  assert.equal(sorties.rescueInterventionClearForDepartureR1EF(f.readout),true);
  check();
  assertCrossedProtocolRejected(f,enter,{persist:true});
  f.reload();
  runTo(f,'closed');check();
});

test('the real save writer requires the extra fee and confirmation journal in the same campaign transaction',()=>{
  for (const marksAfter of [180,1,179]) {
    const storage = storageSession();
    assert.equal(saves.writeSaveWithStatus(boardedCheckpoint,storage).persisted,true);
    const current = saves.loadSaveWithStatus(storage).save;
    const candidate = nextCampaign(current,'transport-confirm');
    candidate.profile.clanMarks = marksAfter;
    const before = [...storage.data];
    const invalid = saves.writeSaveWithStatus(candidate,storage);
    assert.equal(invalid.persisted,false,`a 180-mark preparation cannot commit with ${marksAfter} remaining`);
    assert.deepEqual([...storage.data],before);
    const confirmed = saves.writeSaveWithStatus(nextCampaign(current,'transport-confirm'),storage);
    assert.equal(confirmed.persisted,true,confirmed.failure);
    assert.equal(confirmed.save.profile.clanMarks,0);
  }
});

test('blocked and silently lost confirmation writes do not charge or grant a passenger departure',()=>{
  for (const fault of ['throw','drop']) {
    const storage = storageSession();
    assert.equal(saves.writeSaveWithStatus(boardedCheckpoint,storage).persisted,true);
    const current = saves.loadSaveWithStatus(storage).save;
    const candidate = nextCampaign(current,'transport-confirm');
    const bytes = [...storage.data];
    storage.fault = fault;
    const blocked = saves.writeSaveWithStatus(candidate,storage);
    assert.equal(blocked.persisted,false);
    assert.equal(blocked.failure,'write-failed');
    assert.deepEqual([...storage.data],bytes);
    const loaded = saves.loadSaveWithStatus(storage).save;
    assert.equal(loaded.profile.clanMarks,180);
    assert.deepEqual(loaded.spaceRoutesV159,current.spaceRoutesV159);
    storage.fault = null;
    assert.equal(saves.writeSaveWithStatus(candidate,storage).persisted,true);
    const retry = saves.loadSaveWithStatus(storage).save;
    assert.equal(retry.profile.clanMarks,0);
    assert.equal(retry.spaceRoutesV159.rescueSortieLogR1EB[0].orders
      .filter(order=>order.kind==='transport-confirm').length,1);
  }
});

test('a stale withdrawal session cannot overwrite a concurrently paid passenger departure',()=>{
  const first = storageSession();
  const second = storageSession(first.data);
  assert.equal(saves.writeSaveWithStatus(boardedCheckpoint,first).persisted,true);
  const a = saves.loadSaveWithStatus(first).save;
  const b = saves.loadSaveWithStatus(second).save;
  const departure = nextCampaign(a,'transport-confirm');
  const withdrawal = nextCampaign(b,'safe-return-step');
  assert.equal(saves.writeSaveWithStatus(departure,first).persisted,true);
  const bytes = [...first.data];
  const conflict = saves.writeSaveWithStatus(withdrawal,second);
  assert.equal(conflict.persisted,false);
  assert.equal(conflict.failure,'save-conflict');
  assert.deepEqual([...first.data],bytes);
  const loaded = saves.loadSaveWithStatus(second).save;
  assert.deepEqual(loaded.spaceRoutesV159,departure.spaceRoutesV159);
  assert.equal(loaded.profile.clanMarks,0);
});

test('a pending combat report retains the legacy empty withdrawal exception but never authorizes paid passenger transport',()=>{
  const contacts = qa.load('app/game/systems/spaceTravelBoardingV1.ts');
  const f = restore();
  const action = command=>({kind:'rescue-sortie',command});
  const context = {ownerCreatedAt:f.campaign.createdAt,ship:f.ship};
  for (const report of [{unsettledBoarding:true},{unsettledIncident:true}]) {
    assert.equal(contacts.spaceRescueContactBlockedV1(f.campaign.spaceRoutesV159,
      action('safe-return-step'),{...context,...report}),null);
    assert.ok(contacts.spaceRescueContactBlockedV1(f.campaign.spaceRoutesV159,
      action('transport-confirm'),{...context,...report}));
  }
  f.actSortie('transport-confirm');
  const before = structuredClone(f.campaign);
  for (const report of [{unsettledBoarding:true},{unsettledIncident:true}]) {
    for (const command of ['safe-return-step','transport-step']) {
      assert.ok(contacts.spaceRescueContactBlockedV1(f.campaign.spaceRoutesV159,
        action(command),{...context,...report}),command);
    }
  }
  assert.deepEqual(f.campaign,before);
});

test('import and persistence reject a paid passenger departure acquired through the pure reducer at an actual hostile contact',()=>{
  const contacts = qa.load('app/game/systems/spaceTravelBoardingV1.ts');
  // Choose the owner and route before the earned campaign is constructed. The
  // approach uses actual advance actions; no identity or rescue journal changes.
  const ownerCreatedAt = '2026-12-08T14:00:00.000Z';
  const routeId = 'route-oseris-cinder';
  const contact = contacts.drawSpaceTravelContactV1(ownerCreatedAt,'voyage-v159-1',routeId);
  assert.equal(contact?.stance,'hostile');
  assert.equal(contact.atLeg,2);
  assert.equal(contact.contactId,'braise-cendre-haute');
  const f = createSpaceRescueTransportFixtureR1EG(qa,
    {ownerCreatedAt,routeId,approachLeg:contact.atLeg});
  assert.equal(f.campaign.spaceRoutesV159.trip.legsDone,contact.atLeg);
  assert.equal(f.origin.atLeg,contact.atLeg);
  assert.equal(routes.pendingSpaceIncidentV159(f.campaign.spaceRoutesV159),null);
  assert.ok(saves.parseSaveImport(saves.exportSave(f.campaign)).save,
    'the existing F1 rescue remains recoverable for its restricted empty withdrawal');
  const confirm = {kind:'rescue-sortie',command:'transport-confirm'};
  const context = {ownerCreatedAt,ship:f.ship};
  assert.ok(contacts.spaceRescueContactBlockedV1(f.campaign.spaceRoutesV159,confirm,context),
    'the live campaign admission already blocks this unresolved hostile');
  const before = structuredClone(f.campaign);
  // Simulate an older caller bypassing the separate contact admission. The
  // syntactically valid reducer result must still fail at the save boundary.
  const result = f.attemptRoute(confirm);
  assert.equal(result.accepted,true,result.message);
  assert.equal(result.clanMarksAfterRescueR1EB,0);
  const candidate = {...before,spaceRoutesV159:result.state,
    profile:{...before.profile,clanMarks:result.clanMarksAfterRescueR1EB}};
  assert.equal(routes.inspectSpaceRoutesV159(candidate.spaceRoutesV159,ownerCreatedAt).status,'valid');
  assert.equal(saves.parseSaveImport(JSON.stringify(candidate)).failure,'invalid-save');
  assert.throws(()=>saves.exportSave(candidate),/invalid campaign save/);
  const storage = storageSession();
  assert.equal(saves.writeSaveWithStatus(before,storage).persisted,true);
  const bytes = [...storage.data];
  const refused = saves.writeSaveWithStatus(candidate,storage);
  assert.equal(refused.persisted,false);
  assert.equal(refused.failure,'invalid-save');
  assert.deepEqual([...storage.data],bytes);
  assert.deepEqual(f.campaign,before);
});

test('SSR of the real passenger reception shows the clan cutter without inventing a personal berth',()=>{
  const f = atClan();
  const before = structuredClone(f.campaign);
  const html = qa.render('app/game/SpaceRescueTransportPanelR1EG.tsx',{
    readout:f.readout,save:f.campaign,clanMarks:f.campaign.profile.clanMarks,
    disabled:false,send:()=>assert.fail('SSR cannot issue a transport command'),
  });
  assert.match(html,/data-rescue-passenger-clan/);
  assert.match(html,/data-rescue-clan-room="hangar"/);
  assert.match(html,/data-interior-rescue-cutter/);
  assert.doesNotMatch(html,/data-interior-personal-ship/);
  assert.doesNotMatch(html,/Vaisseau personnel · amarré|vaisseau personnel à quai|Rejoindre le vaisseau personnel/);
  for (const id of ['star-watch','black-suture','threshold-guard']) {
    assert.equal(html.includes(`data-clan-crew="${id}"`),false,
      'reserved officers cannot simultaneously appear at their ordinary clan stations');
  }
  assert.deepEqual(f.campaign,before);
});

async function withArchiveLocks(run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{
    request:async (_name,_options,callback)=>callback({}),
  }}});
  try { return await run(); }
  finally {
    if (previous) Object.defineProperty(globalThis,'navigator',previous);
    else Reflect.deleteProperty(globalThis,'navigator');
  }
}

test('complete archives, manual slots and Continue resume the passenger at the clan without a personal berth, then return to deck only after final closure',async()=>withArchiveLocks(async()=>{
  const archives = qa.load('app/game/systems/completeArchive.ts');
  const slots = qa.load('app/game/systems/campaignSlots.ts');
  const f = atClan();
  visitRoom(f,'archives');
  const storage = storageSession();
  const initialWrite = saves.writeSaveWithStatus(f.campaign,storage);
  assert.equal(initialWrite.persisted,true,initialWrite.failure);
  const current = saves.loadSaveWithStatus(storage).save;
  const source = rescueTransportSourceSnapshotR1EG(current);
  const full = archives.createCompleteArchive(current,storage,current.updatedAt);
  const parsed = archives.parseCompleteArchive(full.serialized);
  assert.ok(parsed.archive,parsed.failure);
  assert.deepEqual(parsed.archive.campaign.spaceRoutesV159,current.spaceRoutesV159);
  assert.equal(parsed.archive.campaign.clanShipDocking.status,'free-flight');
  assert.equal(restore(parsed.archive.campaign).readout.transport.roomId,'archives');

  const migrated = await slots.migrateLegacyCampaignSlot(storage);
  assert.equal(migrated.ok,true,migrated.message);
  assert.equal(migrated.checkpoint.resumeLocation,'rescue-transport');
  const document = disk=>JSON.parse(disk.getItem(slots.campaignSlotStorageKey(1)));
  const checkpoint = await slots.saveCampaignCheckpoint(1,
    {kind:'manual',index:1,expectedRevision:document(storage).revision,location:'deck'},storage);
  assert.equal(checkpoint.ok,true,checkpoint.message);
  assert.equal(checkpoint.checkpoint.resumeLocation,'rescue-transport',
    'a stale personal-deck bookmark cannot outrank the paid passenger location');

  const reopened = storageSession(new Map(storage.data));
  const beforeRead = [...reopened.data];
  const catalog = slots.loadCampaignSlots(reopened);
  assert.deepEqual([...reopened.data],beforeRead,'catalog inspection is read-only');
  const slot = catalog.slots.find(item=>item.id===1);
  assert.equal(slot.status,'ready');
  assert.equal(slot.checkpoints.find(item=>item.id===checkpoint.checkpoint.id).resumeLocation,'rescue-transport');
  const loaded = await slots.activateCampaignCheckpoint(1,checkpoint.checkpoint.id,
    {expectedRevision:document(reopened).revision},reopened);
  assert.equal(loaded.ok,true,loaded.message);
  assert.equal(loaded.checkpoint.resumeLocation,'rescue-transport');
  assert.equal(loaded.save.clanShipDocking.status,'free-flight');
  assert.deepEqual(loaded.save.spaceRoutesV159,current.spaceRoutesV159);
  const continued = await slots.continueCampaignSlot(1,
    {expectedRevision:document(reopened).revision},reopened);
  assert.equal(continued.ok,true,continued.message);
  assert.equal(continued.checkpoint.resumeLocation,'rescue-transport');
  const resumed = restore(continued.save);
  assert.equal(resumed.readout.intervention.player.kind,'clan');
  assert.equal(resumed.readout.transport.roomId,'archives');
  assert.equal(resumed.campaign.profile.clanMarks,0);
  assertSourceUnchanged(resumed,source);

  // Save each remaining real command, so the successor guard also governs the
  // route from a restored manual slot through the final release of the crew.
  const durable = ()=>{
    const written = saves.writeSaveWithStatus(resumed.campaign,reopened);
    assert.equal(written.persisted,true,written.failure);
  };
  visitRoom(resumed,'hangar',durable);
  resumed.actSortie('transport-reboard'); durable();
  runTo(resumed,'source-docked',durable);
  resumed.actSortie('transport-disembark-source'); durable();
  runTo(resumed,'closed',durable);
  const finished = await slots.saveCampaignCheckpoint(1,
    {kind:'manual',index:2,expectedRevision:document(reopened).revision,location:'rescue-transport'},reopened);
  assert.equal(finished.ok,true,finished.message);
  assert.equal(finished.checkpoint.resumeLocation,'deck',
    'the old transport bookmark expires only when the hunter is back and the cutter has returned');
  const after = await slots.continueCampaignSlot(1,
    {expectedRevision:document(reopened).revision},reopened);
  assert.equal(after.ok,true,after.message);
  assert.equal(after.checkpoint.resumeLocation,'deck');
  assert.equal(after.save.clanShipDocking.status,'free-flight');
  assert.deepEqual(rescueTransportSourceSnapshotR1EG(after.save),source);
  assert.equal(after.save.profile.clanMarks,0);
}));
