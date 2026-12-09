import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {playShipAcquisitionV161} from './helpers/ship-receipt-v161.mjs';

const qa=homeworldSceneSsrV78();
const saves=qa.load('app/game/save.ts');
const docking=qa.load('app/game/systems/clanShipDocking.ts');
const ops=qa.load('app/game/systems/clanShipOperations.ts');
const crew=qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const hull=qa.load('app/game/systems/spaceRouteHullR1C.ts');
const radio=qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const {MISSION_BY_ID,MISSIONS}=qa.load('app/game/data.ts');
const owner='2026-12-08T12:00:00.000Z';
const SHIP='classic-predator-spaceship';

function initial(){
  let berth=docking.createClanShipDockingState(owner,SHIP);
  for(const type of ['approach','dock','board']){
    const result=docking.actClanShipDocking(berth,{type},{ownerCreatedAt:owner,personalShipId:SHIP});
    assert.equal(result.accepted,true,result.message);
    berth=result.state;
  }
  return {...saves.defaultSave(owner),clanShipDocking:berth,
    clanShipOperations:ops.createClanShipOperations(owner)};
}
function room(save,roomId){
  if(save.clanShipDocking.roomId===roomId)return save;
  const change=docking.actClanShipDocking(save.clanShipDocking,{type:'move-room',roomId},
    {ownerCreatedAt:owner,personalShipId:SHIP});
  assert.equal(change.accepted,true,change.message);
  return {...save,clanShipDocking:change.state};
}
function act(save,type,values={},roomId='conseil'){
  save=room(save,roomId);
  const updated=ops.actClanShipOperations(save.clanShipOperations,
    {type,expectedRevision:save.clanShipOperations.revision,...values},
    {ownerCreatedAt:owner,docking:save.clanShipDocking,campaign:save});
  assert.equal(updated.accepted,true,updated.message);
  return {...save,clanShipOperations:updated.state,
    profile:{...save.profile,clanMarks:save.profile.clanMarks+updated.clanMarksReward}};
}
function interior(save,id){
  save=act(save,'accept-contract',{contractId:id});
  for(const step of ops.clanShipContract(id).steps)
    save=act(save,'interior-step',{stepId:step.id},step.roomId);
  return save;
}
function missionResult(missionId){
  const mission=MISSION_BY_ID[missionId];
  return {missionId,difficultyId:'hunter',outcome:'success',score:85,scans:3,elapsedSeconds:220,
    completedObjectiveIds:mission.objectives.filter(item=>item.required||item.kind==='extract').map(item=>item.id),
    honorEvents:[],trophyQuality:'elite',
    trophyClaims:[{id:missionId+'-r1e-proof',definitionId:mission.trophy.id,
      targetName:mission.targetName,targetKind:mission.targetKind,partId:mission.trophy.partId,
      condition:'pristine',quality:'elite'}],
    kills:3,secondWindUsed:false,completedAt:'2026-12-08T12:10:00.000Z'};
}
function field(save,id){
  const contract=ops.clanShipContract(id), missionId=contract.missionId, mission=MISSION_BY_ID[missionId];
  // The field contract requires the mission to be unlocked in this campaign.
  // Complete its actual preceding missions rather than fabricating a status.
  for(const previous of MISSIONS.filter(item=>item.order<mission.order)){
    if(save.missionProgress[previous.id].status!=='completed')
      save=saves.applyMissionResult(save,missionResult(previous.id));
  }
  save=act(save,'accept-contract',{contractId:id});
  const encounterRun=save.missionProgress[missionId].attempts;
  const bound=ops.bindClanShipMission(save.clanShipOperations,
    {ownerCreatedAt:owner,missionId,encounterRun,expectedRevision:save.clanShipOperations.revision});
  assert.equal(bound.accepted,true,bound.message);
  save={...save,clanShipOperations:bound.state};
  const result=missionResult(missionId);
  const progressed=saves.applyMissionResult(save,result);
  const settled=ops.settleClanShipMission(save.clanShipOperations,save,progressed,result,
    {ownerSaveCreatedAt:owner,missionId,encounterRun});
  assert.equal(settled.accepted,true,settled.message);
  return {...progressed,clanShipOperations:settled.state,profile:{
    ...progressed.profile,clanMarks:progressed.profile.clanMarks+settled.clanMarksReward}};
}
function earnedCrew(){
  let save=initial();
  for(const step of ops.CLAN_SHIP_ONBOARDING_STEPS)
    save=act(save,'onboard-step',{stepId:step.id},step.roomId);
  save=act(save,'accept-mandate');
  save=interior(save,'ship-triage-route');
  save=interior(save,'ship-seal-check');
  save=field(save,'field-jungle-survey');
  save=field(save,'field-ice-route');
  for(const id of ['star-watch','black-suture','threshold-guard']){
    const def=ops.CLAN_SHIP_RECRUITS.find(item=>item.id===id);
    assert.ok(def);
    save=act(save,'recruit',{npcId:id},def.roomId);
  }
  return save;
}

test('SYS-02 R1E: a radio response uses three ACTUALLY recruited officers at their real clan posts',()=>{
  let saved=earnedCrew();
  assert.deepEqual(saved.clanShipOperations.recruitedNpcIds.slice().sort(),
    ['black-suture','star-watch','threshold-guard'].sort());
  const proof=crew.spaceRescueCrewProofR1E(saved);
  assert.ok(proof,'the earned crew should be available on their clan posts');
  assert.equal(proof.rosterRevision,saved.clanShipOperations.revision);
  assert.deepEqual(proof.crewIds,['star-watch','black-suture','threshold-guard']);
  assert.deepEqual(proof.postIds,['conseil','soins','hangar']);
  const now=structuredClone(saved);
  now.clanShipOperations.recruitedNpcIds=now.clanShipOperations.recruitedNpcIds.filter(id=>id!=='star-watch');
  assert.equal(crew.spaceRescueCrewProofR1E(now),null,'a removed navigator cannot answer a fresh distress');
});

test('SYS-02 R1E: authenticated radio receipt survives campaign export/import with earned roster',()=>{
  let campaign=earnedCrew();
  campaign.profile.honor=250; campaign.profile.rankId='blooded';
  campaign=playShipAcquisitionV161(qa,campaign);
  // Leave the actual clan hangar before using the owned hull on a route.
  let berth=campaign.clanShipDocking;
  for(const type of ['return-to-personal','undock']){
    const result=docking.actClanShipDocking(berth,{type},{ownerCreatedAt:owner,personalShipId:SHIP});
    assert.equal(result.accepted,true,result.message);
    berth=result.state;
  }
  campaign={...campaign,clanShipDocking:berth};
  const ship=routes.spacePersonalShipV159(campaign);
  assert.ok(ship.instanceId);
  const context={ownerCreatedAt:owner,ship};
  let r=routes.actSpaceRoutesV159(null,{kind:'engage',routeId:'route-oseris-nivalis'},context).state;
  const damage=hull.recordSpaceRouteBattleHullR1C(undefined,{
    ownerCreatedAt:owner,hullInstanceId:ship.instanceId,shipId:ship.shipId,
    tripId:r.trip.tripId,incidentId:'SPACE-E33',hullLeft:0});
  assert.ok(damage);
  r={...r,hullConditionsR1C:damage};
  r=routes.actSpaceRoutesV159(r,{kind:'send-distress'},context).state;
  const origin={ownerCreatedAt:owner,tripId:r.trip.tripId,routeId:r.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:r.trip.distressR1C.atLeg};
  const target=radio.rescueHomingTargetR1E(origin);
  const act=order=>{
    const result=routes.actSpaceRoutesV159(r,order,{...context,
      rescueCrewProof:crew.spaceRescueCrewProofR1E(campaign)});
    assert.equal(result.accepted,true,result.message);
    r=result.state;
  };
  for(let n=0;n<Math.abs(target.bearing);n++)
    act({kind:'rescue-homing',command:'turn',direction:target.bearing<0?-1:1});
  for(let n=0;n<target.band;n++)act({kind:'rescue-homing',command:'band',direction:1});
  for(const command of ['scan','transmit','request-clan'])
    act({kind:'rescue-homing',command});
  assert.equal(r.distressLogR1C[0].status,'relay-acknowledged');
  const persisted=saves.parseSaveImport(saves.exportSave({...campaign,spaceRoutesV159:r}));
  assert.ok(persisted.save,persisted.failure);
  assert.equal(persisted.save.spaceRoutesV159.distressLogR1C[0].status,'relay-acknowledged');
  assert.equal(persisted.save.spaceRoutesV159.rescueHomingLogR1E[0].orders.at(-1).proof.rosterRevision,
    campaign.clanShipOperations.revision);
  assert.equal(persisted.save.spaceRoutesV159.trip!==null,true,
    'an acknowledged SOS does not teleport the hunter or his disabled hull');
});
