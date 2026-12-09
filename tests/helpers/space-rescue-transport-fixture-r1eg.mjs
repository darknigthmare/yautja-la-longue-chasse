import assert from 'node:assert/strict';
import {
  RESCUE_CAMPAIGN_OWNER_R1E, createEarnedRescueCampaignR1E,
  createSpaceRescueCampaignFixtureR1E,
} from './space-rescue-intervention-fixture-r1ef.mjs';

/** Restore a checkpoint produced by the real campaign actions below. The
 * radio receipt, rather than current crew availability, owns sortie replay. */
export function restoreSpaceRescueTransportFixtureR1EG(qa, checkpoint) {
  const saves = qa.load('app/game/save.ts');
  const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
  const radio = qa.load('app/game/systems/spaceRescueHomingR1E.ts');
  const sorties = qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
  const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
  const imported = saves.parseSaveImport(saves.exportSave(checkpoint));
  assert.ok(imported.save,imported.failure);
  let campaign = imported.save;
  const ownerCreatedAt = campaign.createdAt;
  const tripId = campaign.spaceRoutesV159?.trip?.tripId;
  assert.ok(tripId,'a transport fixture retains the source voyage');
  const historicalRadio = campaign.spaceRoutesV159.rescueHomingLogR1E
    ?.find(record=>record.tripId===tripId);
  const acknowledgment = radio.inspectRescueHomingR1E(historicalRadio,ownerCreatedAt);
  assert.equal(acknowledgment.readout?.phase,'acknowledged');
  const proof = acknowledgment.readout.proof;
  assert.ok(proof);
  const record = campaign.spaceRoutesV159.rescueSortieLogR1EB?.find(item=>item.tripId===tripId);
  assert.ok(record);
  const origin = {ownerCreatedAt,tripId,routeId:record.routeId,
    hullInstanceId:record.hullInstanceId,atLeg:record.atLeg,sourceSystemId:record.sourceSystemId};
  const fixture = {
    get campaign() { return campaign; },
    get origin() { return origin; },
    get proof() { return proof; },
    get ship() { return routes.spacePersonalShipV159(campaign); },
    get availableCrewProof() { return crew.spaceRescueCrewProofR1E(campaign); },
    get record() {
      return campaign.spaceRoutesV159.rescueSortieLogR1EB.find(item=>item.tripId===tripId);
    },
    get readout() {
      const inspected = sorties.inspectRescueSortieR1EB(fixture.record,origin,proof);
      assert.ok(inspected.record && inspected.readout,'the complete sortie replays from historical authority');
      return inspected.readout;
    },
    attemptRoute(action) {
      const before = structuredClone(campaign);
      const result = routes.actSpaceRoutesV159(campaign.spaceRoutesV159,action,
        {ownerCreatedAt,ship:fixture.ship,clanMarks:campaign.profile.clanMarks,
          rescueCrewProof:fixture.availableCrewProof});
      assert.deepEqual(campaign,before,'an attempted action never mutates the acknowledged campaign');
      return result;
    },
    attemptSortie(command) {
      const {kind,...values} = typeof command==='string' ? {kind:command} : command;
      return fixture.attemptRoute({kind:'rescue-sortie',command:kind,...values});
    },
    actRoute(action) {
      const result = fixture.attemptRoute(action);
      assert.equal(result.accepted,true,result.message);
      campaign = {...campaign,spaceRoutesV159:result.state,
        profile:{...campaign.profile,clanMarks:result.clanMarksAfterRescueR1EB ?? campaign.profile.clanMarks}};
      assert.equal(routes.inspectSpaceRoutesV159(campaign.spaceRoutesV159,ownerCreatedAt).status,'valid');
      return result;
    },
    actSortie(command) {
      const {kind,...values} = typeof command==='string' ? {kind:command} : command;
      fixture.actRoute({kind:'rescue-sortie',command:kind,...values});
      return fixture.readout;
    },
    reload() {
      const before = structuredClone(campaign);
      const loaded = saves.parseSaveImport(saves.exportSave(campaign));
      assert.ok(loaded.save,loaded.failure);
      campaign = loaded.save;
      assert.deepEqual(campaign,before,'the entire normalized campaign survives export/import');
      return campaign;
    },
  };
  assert.ok(fixture.readout);
  return fixture;
}

/** Adult resources and preparatory mission outcomes remain declared test
 * prerequisites. Recruiting, obtaining the hull, distress, payment, docking,
 * movement, consent and boarding all use production actions. */
export function createSpaceRescueTransportFixtureR1EG(qa, {
  ownerCreatedAt = RESCUE_CAMPAIGN_OWNER_R1E,
  initialCampaign,
  clanMarks = 360,
  hullLeft = 0,
  stage = 'boarded',
  routeId = 'route-oseris-nivalis',
  approachLeg = 0,
} = {}) {
  assert.ok(['airlock-open','started','escorting','boarded'].includes(stage),stage);
  const prerequisite = initialCampaign ? structuredClone(initialCampaign)
    : createEarnedRescueCampaignR1E(qa,ownerCreatedAt);
  prerequisite.profile.clanMarks = clanMarks;
  const original = createSpaceRescueCampaignFixtureR1E(qa,
    {initialCampaign:prerequisite,ownerCreatedAt:prerequisite.createdAt,hullLeft,
      routeId,approachLeg,stage:'airlock-open'});
  const fixture = restoreSpaceRescueTransportFixtureR1EG(qa,original.campaign);
  if (stage==='airlock-open') return fixture;
  fixture.actSortie('intervention-start');
  if (stage==='started') return fixture;
  const motion = rescueTransportInteriorDriverR1EG(qa,fixture);
  motion.room(fixture.readout.intervention.player.roomId);
  motion.walk(fixture.readout.intervention.player.actor);
  fixture.actSortie('intervention-assist');
  assert.equal(fixture.readout.intervention.escorting,true);
  if (stage==='escorting') return fixture;
  motion.board();
  fixture.reload();
  return fixture;
}

/** Commands follow the existing navigation graph; this driver never inserts
 * actor positions, room checkpoints or passenger lists into a campaign. */
export function rescueTransportInteriorDriverR1EG(qa, fixture, afterDoor = ()=>{}) {
  const geometry = qa.load('app/game/systems/shipInterior25d.ts');
  const engine = qa.load('app/game/systems/spaceRescueInterventionR1EF.ts');
  const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const state = ()=>fixture.readout.intervention;
  const move = target=>fixture.actSortie({kind:'intervention-move',x:target.x,y:target.y});
  const driver = {
    walk(target) {
      for (let count=0;count<100;count++) {
        const before = state();
        const leader = before.rescuer;
        assert.equal(leader.kind,'source');
        if (distance(leader.actor,target)<=1e-6) return;
        const path = geometry.planShipInterior25dPath(leader.roomId,leader.actor,target);
        assert.ok(path,'the existing geometry supplies a physical route');
        const point = path.points.find(item=>distance(item,leader.actor)>1e-6);
        assert.ok(point);
        const length = distance(point,leader.actor);
        const ratio = Math.min(1,engine.RESCUE_INTERVENTION_MOVE_LIMIT_R1EF/length);
        move({x:leader.actor.x+(point.x-leader.actor.x)*ratio,
          y:leader.actor.y+(point.y-leader.actor.y)*ratio});
        const after = state();
        assert.equal(after.rescuer.roomId,leader.roomId);
        assert.ok(distance(after.rescuer.actor,leader.actor)<=160+1e-6);
        assert.ok(geometry.isShipInterior25dSegmentWalkable(leader.roomId,leader.actor,after.rescuer.actor));
        if (!before.escorting) assert.deepEqual(after.player,before.player);
      }
      assert.fail('the bounded physical approach must converge');
    },
    room(destination) {
      for (let crossings=0;state().rescuer.roomId!==destination;crossings++) {
        assert.ok(crossings<8);
        const leader = state().rescuer;
        const route = geometry.shipInterior25dRoomRoute(leader.roomId,destination);
        assert.ok(route.length>1);
        const door = geometry.SHIP_INTERIOR_25D_ROOMS[leader.roomId].doors
          .find(item=>item.targetRoomId===route[1]);
        assert.ok(door);
        driver.walk(door);
        if (state().escorting) {
          for (let count=0;!geometry.canShipInterior25dTransition(leader.roomId,
            door.targetRoomId,state().player.actor);count++) {
            assert.ok(count<20,'the follower must approach the same physical door');
            move(door);
          }
        }
        fixture.actSortie({kind:'intervention-door',doorId:door.id});
        assert.equal(state().rescuer.roomId,door.targetRoomId);
        if (state().escorting) assert.equal(state().player.roomId,door.targetRoomId);
        afterDoor(fixture);
      }
    },
    board() {
      assert.equal(state().escorting,true,'boarding requires actual proximity consent');
      driver.room('launch-airlock');
      const threshold = engine.RESCUE_INTERVENTION_THRESHOLD_R1EF;
      driver.walk(threshold);
      for (let count=0;distance(state().player.actor,threshold)>64;count++) {
        assert.ok(count<20);
        move(threshold);
      }
      fixture.actSortie('intervention-board');
      assert.equal(state().player.kind,'cutter');
      assert.equal(state().rescuer.kind,'cutter');
      assert.deepEqual(engine.rescueInterventionManifestR1EF(state()),[state().playerId]);
    },
  };
  return driver;
}

export function rescueTransportSourceSnapshotR1EG(campaign) {
  const route = campaign.spaceRoutesV159;
  return structuredClone({createdAt:campaign.createdAt,trip:route.trip,location:route.location,
    currentSystemId:route.currentSystemId,arrivals:route.arrivals,hullConditionsR1C:route.hullConditionsR1C,
    clanShipDocking:campaign.clanShipDocking,shipAcquisitionV89:campaign.shipAcquisitionV89,
    inventory:campaign.inventory,clanShipOperations:campaign.clanShipOperations,
    companionResidence:campaign.companionResidence});
}
