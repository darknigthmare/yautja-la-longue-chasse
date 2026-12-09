import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const built=await build({stdin:{contents:`
  export {defaultSave,normalizeSave} from './app/game/save';
  export * from './app/game/systems/amengiCampaignV1';
  export * from './app/game/systems/amengiPlayerMedicalV1';
  export * from './app/game/systems/playerProstheticsV1';
  export {createAmengiNativeHuntV1} from './app/game/systems/amengiNativeHuntV1';`,
  resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node',logLevel:'silent'});
const runtime=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const {defaultSave,normalizeSave,createAmengiNativeHuntV1}=runtime;
const campaign=runtime,medical=runtime,care=runtime;
const owner = '2026-12-09T08:00:00.000Z';
function begin(save, key='AME-P-M01', minute=1) {
  const runId = campaign.amengiNextRunIdV1(save.amengiCampaignV1, owner, key);
  const progress = campaign.beginAmengiMissionV1(save.amengiCampaignV1, owner, key, runId,
    new Date(Date.parse(owner)+minute*60000).toISOString());
  assert.ok(progress);
  return {...save,amengiCampaignV1:progress};
}
function report(save, outcome='failed', secondWindUsed=true) {
  const active=save.amengiCampaignV1.activeRun, mission=campaign.amengiCampaignMissionV1(active.missionKey);
  return {missionId:mission.hostMissionId, outcome, secondWindUsed,
    completedAt:new Date(Date.parse(active.startedAt)+30000).toISOString(), elapsedSeconds:30,
    kills:1,scans:0,completedObjectiveIds:outcome==='success'?mission.runtimeObjectives.map(item=>item.id):[],
    difficultyId:'hunter',score:0,honorEvents:[],trophyClaims:[],trophyQuality:null};
}

test('a present failure settles one real journal attempt and one medical sequel atomically', () => {
  const save=begin(defaultSave(owner)), before=structuredClone(save), run=save.amengiCampaignV1.activeRun;
  const result=report(save), patch=medical.amengiPlayerReturnPatchV1(save,run.runId,result);
  assert.ok(patch);
  assert.deepEqual(Object.keys(patch).sort(),['amengiCampaignV1','prostheticsV1']);
  assert.equal(patch.amengiCampaignV1.records[run.missionKey].attempts,1);
  assert.equal(patch.amengiCampaignV1.activeRun,null);
  assert.equal(patch.amengiCampaignV1.receipts[0].report.secondWindUsed,true);
  assert.equal(patch.prostheticsV1.traumas.length,1);
  assert.equal(patch.prostheticsV1.traumas[0].sessionId,run.runId);
  assert.equal(patch.prostheticsV1.traumas[0].missionId,result.missionId);
  assert.equal(patch.prostheticsV1.traumas[0].slot,'torso');
  assert.equal(patch.prostheticsV1.traumas[0].severity,'serious');
  assert.equal(patch.prostheticsV1.traditionalistStanding,0);
  assert.deepEqual(save,before);
  const settled=normalizeSave({...save,...patch});
  assert.equal(settled.prostheticsV1.traumas.length,1);
  assert.deepEqual(settled.profile,save.profile);
  assert.deepEqual(medical.amengiPlayerReturnPatchV1(settled,run.runId,result),patch);
  assert.equal(medical.amengiPlayerReturnPatchV1(settled,run.runId,{...result,secondWindUsed:false}),null);
});

test('ordinary outcomes and an already confirmed report cannot acquire an invented injury', () => {
  for(const [outcome,secondWind] of [['success',true],['abandoned',true],['failed',false]]) {
    const save=begin(defaultSave(owner)), run=save.amengiCampaignV1.activeRun;
    const result=report(save,outcome,secondWind), patch=medical.amengiPlayerReturnPatchV1(save,run.runId,result);
    assert.ok(patch);
    assert.equal(patch.prostheticsV1,undefined);
    assert.equal(patch.amengiCampaignV1.records[run.missionKey].attempts,1);
    if(outcome==='failed') assert.equal(medical.amengiPlayerReturnPatchV1({...save,...patch},run.runId,
      {...result,secondWindUsed:true}),null);
    assert.equal(medical.amengiPlayerReturnPatchV1({...save,...patch},run.runId,
      {...result,playerAnatomicalTraumaV1:{version:1,slot:'right-arm'}}),null);
  }
});

test('medical admission keeps owner, run and played host identity checks', () => {
  const save=begin(defaultSave(owner)), result=report(save), run=save.amengiCampaignV1.activeRun;
  assert.equal(medical.amengiPlayerReturnPatchV1({...save,createdAt:'2026-12-09T07:00:00.000Z'},run.runId,result),null);
  assert.equal(medical.amengiPlayerReturnPatchV1(save,'foreign-run',result),null);
  assert.equal(medical.amengiPlayerReturnPatchV1(save,run.runId,{...result,missionId:'ruins-ancient-guardian'}),null);
  assert.equal(medical.amengiPlayerReturnPatchV1(save,run.runId,{...result,secondWindUsed:'yes'}),null);
});

test('present departures use real prior attempts and the existing bounded medical slowdown', () => {
  let save=begin(defaultSave(owner));
  assert.equal(createAmengiNativeHuntV1('AME-P-M01',0).errors.length,0);
  for(let attempt=0;attempt<2;attempt++) {
    const run=save.amengiCampaignV1.activeRun;
    assert.equal(save.amengiCampaignV1.records[run.missionKey]?.attempts??0,attempt);
    const patch=medical.amengiPlayerReturnPatchV1(save,run.runId,report(save));
    assert.ok(patch); save={...save,...patch};
    assert.equal(save.prostheticsV1.traumas.length,attempt+1);
    assert.equal(save.amengiCampaignV1.records[run.missionKey].attempts,attempt+1);
    if(attempt===0)save=begin(save,'AME-P-M01',2);
  }
  const configuration=medical.amengiPlayerMedicalConfigurationV1(save,'AME-P-M01');
  assert.equal(configuration.playerRecoverySpeedV1,.94);
  assert.equal(configuration.playerInjuryModeV1,'standard');
  assert.equal(configuration.playerTraumaEnabledV1,true);
  save.prostheticsV1.mode='assisted';
  assert.equal(medical.amengiPlayerMedicalConfigurationV1(save,'AME-P-M01').playerRecoverySpeedV1,1);
  assert.equal(configuration.playerRecoverySpeedV1,.94,'the already frozen departure remains unchanged');
});

test('ancestral attempts leave present wounds, equipment and mode untouched', () => {
  let save=defaultSave(owner);
  save.prostheticsV1=care.recordPlayerSevereInjuryV1(undefined,owner,{id:'existing',sessionId:'old-sortie',
    missionId:'old-mission',slot:'left-arm',source:'boss-finisher',severity:'serious',at:owner},
    {confirmedSevere:true,protectedEncounter:false}).state;
  for(let i=1;i<=7;i++) {
    save=begin(save,`AME-P-M${String(i).padStart(2,'0')}`,i);
    save={...save,...medical.amengiPlayerReturnPatchV1(save,save.amengiCampaignV1.activeRun.runId,report(save,'success',false))};
  }
  save=begin(save,'AME-A-M01',8);
  const before=structuredClone(save), run=save.amengiCampaignV1.activeRun;
  const patch=medical.amengiPlayerReturnPatchV1(save,run.runId,report(save));
  assert.ok(patch); assert.deepEqual(Object.keys(patch),['amengiCampaignV1']);
  assert.deepEqual(medical.amengiPlayerMedicalConfigurationV1(save,run.missionKey),{
    playerInjuryModeV1:'assisted',playerRecoverySpeedV1:1,playerTraumaEnabledV1:false});
  assert.deepEqual(save,before);
});

test('historical Amengi receipts without Second Wind evidence never create retrospective trauma', () => {
  const save=begin(defaultSave(owner)), run=save.amengiCampaignV1.activeRun, result=report(save,'failed',false);
  const patch=medical.amengiPlayerReturnPatchV1(save,run.runId,result);
  const old=structuredClone({...save,...patch});
  delete old.amengiCampaignV1.receipts[0].report.secondWindUsed;
  const normalized=normalizeSave(old);
  assert.equal(normalized.prostheticsV1,undefined);
  assert.equal(normalized.amengiCampaignV1.receipts[0].report.secondWindUsed,false);
  assert.equal(medical.amengiPlayerReturnPatchV1(normalized,run.runId,{...result,secondWindUsed:true}),null);
});
