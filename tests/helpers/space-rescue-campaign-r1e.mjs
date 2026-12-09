import assert from 'node:assert/strict';
import {playShipAcquisitionV161} from './ship-receipt-v161.mjs';

/** Earn the officers through their existing contract/recruitment reducers, then
 * acquire the personal hull and leave the clan berth. Mission results are test
 * inputs to the production settlement path, not browser gameplay evidence. */
export function createRescueCampaignR1E(qa, owner) {
  const saves=qa.load('app/game/save.ts');
  const docking=qa.load('app/game/systems/clanShipDocking.ts');
  const ops=qa.load('app/game/systems/clanShipOperations.ts');
  const {MISSION_BY_ID}=qa.load('app/game/data.ts');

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
  function field(save,id){
    save=act(save,'accept-contract',{contractId:id});
    const contract=ops.clanShipContract(id), missionId=contract.missionId, mission=MISSION_BY_ID[missionId];
    const encounterRun=save.missionProgress[missionId].attempts;
    const bound=ops.bindClanShipMission(save.clanShipOperations,
      {ownerCreatedAt:owner,missionId,encounterRun,expectedRevision:save.clanShipOperations.revision});
    assert.equal(bound.accepted,true,bound.message);
    save={...save,clanShipOperations:bound.state};
    const result={missionId,difficultyId:'hunter',outcome:'success',score:85,scans:3,elapsedSeconds:220,
      completedObjectiveIds:mission.objectives.filter(item=>item.required||item.kind==='extract').map(item=>item.id),
      honorEvents:[],trophyQuality:'elite',
      trophyClaims:[{id:missionId+'-r1e-proof',definitionId:mission.trophy.id,
        targetName:mission.targetName,targetKind:mission.targetKind,partId:mission.trophy.partId,
        condition:'pristine',quality:'elite'}],
      kills:3,secondWindUsed:false,completedAt:new Date(Date.parse(owner)+600_000).toISOString()};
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

  let campaign=earnedCrew();
  campaign={...campaign,profile:{...campaign.profile,rankId:'blooded',honor:300,
    // Opening balance for this test; the reservation debit uses the real profile.
    clanMarks:500}};
  campaign=playShipAcquisitionV161(qa,campaign);
  let berth=campaign.clanShipDocking;
  for(const type of ['return-to-personal','undock']) {
    const result=docking.actClanShipDocking(berth,{type},{ownerCreatedAt:owner,personalShipId:SHIP});
    assert.equal(result.accepted,true,result.message);
    berth=result.state;
  }
  campaign={...campaign,clanShipDocking:berth};
  const parsed=saves.parseSaveImport(saves.exportSave(campaign));
  assert.ok(parsed.save,parsed.failure);
  return parsed.save;
}

/** Build a checkpoint from the opening test campaign and its reservation
 * receipt. Callers verify the same debit returned by the production reducer. */
export function rescueCampaignCheckpointR1E(campaign, spaceRoutesV159) {
  const fees=(spaceRoutesV159.rescueSortieLogR1EB??[]).reduce((sum,record)=>sum+record.feeMarks,0);
  return {...campaign,spaceRoutesV159,
    profile:{...campaign.profile,clanMarks:campaign.profile.clanMarks-fees}};
}
