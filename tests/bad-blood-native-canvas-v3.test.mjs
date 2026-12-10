import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeApprenticeQaV3 } from './helpers/apprentice-native-v3.mjs';

// Real private Canvas functions are exported only into the in-memory test bundle.
// This CPU suite does not certify decoded images or browser rendering.
const qa = await nativeApprenticeQaV3({ canvas: true, canvasExports: [
  'configureNativePredationV3', 'nativePredationRuntimeV3', 'checkpointNativePredationV3',
  'damageEnemy', 'updateBoss', 'nativePredationPayloadV3', 'deserializeActiveHuntCheckpoint',
  'restoreCheckpoint', 'retryNativePredationV3', 'finishNativePredationV3', 'drawNativePredationTargetV3',
], modules: ['app/game/systems/badBloodNativeV3.ts', 'app/game/systems/lifeActivitiesV2.ts'] });
const h = qa.canvas, api = qa.load('app/game/systems/badBloodNativeV3.ts');
const saves = qa.load('app/game/save.ts'), activities = qa.load('app/game/systems/lifeActivitiesV2.ts');
const OWNER = '2026-12-09T20:00:00.000Z';
const copy = v => JSON.parse(JSON.stringify(v));
const oldDocument = Object.getOwnPropertyDescriptor(globalThis,'document');
const oldNavigator = Object.getOwnPropertyDescriptor(globalThis,'navigator');
Object.defineProperty(globalThis,'document',{configurable:true,value:{hidden:false,hasFocus:()=>true}});
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[]}});
test.after(()=>{ for(const [key,value] of [['document',oldDocument],['navigator',oldNavigator]])
  if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key]; });
function memory() { const values = new Map(); return { values,
  getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k) }; }
function campaign(targetId='NBP-01',consent=true) {
  const storage=memory(); let save=saves.defaultSave(OWNER);
  save.profile={...save.profile,rankId:'blooded',acquiredRankIdV166:'blooded',honor:5000};
  const initial=saves.writeSaveWithStatus(save,storage); assert.equal(initial.persisted,true,initial.failure); save=initial.save;
  const admitted=copy(save), commits=[]; let refuse=false;
  function order(input) {
    if(refuse)return false;
    const command={...input,expectedRevision:save.badBloodNativeV3?.revision??0};
    const next=api.actBadBloodNativeV3(save,command); assert.equal(next.ok,true,next.message);
    const written=saves.writeSaveWithStatus(next.save,storage); assert.equal(written.persisted,true,written.failure);
    save=written.save; commits.push(command); return true;
  }
  order({type:'start',targetId});
  const run=save.badBloodNativeV3.active, hunt=api.createBadBloodNativeHuntV3(targetId);
  let state=h.makeGameState(hunt.mission,save.loadout,save.inventory,run.difficultyId,save.appearance,
    true,false,hunt.encounterRun,undefined,undefined,undefined,undefined,hunt.level);
  const config={targetId,runId:run.runId,consent};
  h.configureNativePredationV3(state,config,run.difficultyId);
  const attach=()=>h.nativePredationRuntimeV3.set(state,{
    strike:(strike,persistence)=>order({type:'strike',runId:run.runId,strike,persistence}),
    checkpoint:persistence=>order({type:'checkpoint',runId:run.runId,persistence}),
    finish:(result,persistence)=>order({type:'finish',runId:run.runId,result,persistence}),
    pending:null,finished:false,
  });
  attach();
  assert.equal(h.checkpointNativePredationV3(state),true,'initial full native snapshot uses production writer');
  const input={pressed:new Set(),keyboardHeld:new Set(),touchHeld:new Set(),gamepadHeld:new Set(),
    previousGamepadButtons:[],activeGamepadIndex:null,gamepadNeedsNeutral:true,gamepadDialogActions:[],pointerScreen:null};
  const normalResults=[];
  const frame=(held=[],pressed=[])=>{
    input.keyboardHeld=new Set(held);input.pressed=new Set(pressed);
    h.stepGame(state,hunt.mission,save.loadout,save.inventory,save.appearance,run.difficultyId,input,1/60,r=>normalResults.push(r));
    state.soundEvents.length=0;
  };
  return {storage,admitted,commits,order,hunt,run,config,input,frame,normalResults,
    get save(){return save},get state(){return state},set refusal(v){refuse=v},
    reload(){
      save=saves.loadSaveWithStatus(storage).save;
      const p=save.badBloodNativeV3.active.persistence;
      const decoded=h.deserializeActiveHuntCheckpoint(p.snapshot,hunt.level);
      assert.ok(decoded,'the actual Canvas decoder accepts its own complete archive');
      const fresh=h.makeGameState(hunt.mission,save.loadout,save.inventory,run.difficultyId,save.appearance,true,false,1,
        undefined,undefined,undefined,undefined,hunt.level);
      h.configureNativePredationV3(fresh,config,run.difficultyId);
      state=h.restoreCheckpoint(fresh,decoded.checkpoint,'resume');attach();
      assert.equal(state.badBloodNativeV3.assault,!!save.badBloodNativeV3.active.assault);
      assert.equal(state.badBloodNativeV3.killed,!!save.badBloodNativeV3.active.murder);
      return state;
    }
  };
}
function hit(f,amount){h.damageEnemy(f.state,f.hunt.mission,f.state.boss,amount,'melee','player');}
function reachExit(f){
  // Only actual control inputs; no position assignment or replacement geometry.
  for(let n=0;n<3600&&!f.save.badBloodNativeV3.active.result;n++){
    const p=f.state.player, dx=f.state.world.extraction.x-(p.x+p.width/2);
    const held=dx>75?['right']:[];
    if(dx>75 && n%55<9)held.push('jump');
    f.frame(held,n%55===0&&dx>75?['jump']:dx<=120&&n%10===0?['interact']:[]);
  }
  assert.equal(f.save.badBloodNativeV3.active.result?.outcome,'success',
    `${f.run.targetId}: physical exit from original spawn (${Math.round(f.state.player.x)},${Math.round(f.state.player.y)})`);
}
for(const target of api.NATIVE_PREDATION_TARGETS_V3)test(`${target.id}: actual terrain, neutral patrol and physical peaceful return`,()=>{
  const f=campaign(target.id,false), health=f.state.player.health;
  assert.equal(f.state.enemies.length,0); assert.equal(f.state.boss.damage>0,true);
  assert.equal(activities.activeLifeActivityV2(f.save),'native-predation');
  const initialX=f.state.boss.x;
  for(let n=0;n<60;n++)f.frame();
  assert.notEqual(f.state.boss.x,initialX,'the target patrols on its actual body');
  assert.equal(f.state.player.health,health); assert.equal(f.state.boss.telegraph,0);
  hit(f,25);assert.equal(f.state.boss.health,f.state.boss.maxHealth,'first hit has no permission');
  reachExit(f);
  assert.equal(f.normalResults.length,0,'no ordinary campaign result is emitted');
  assert.equal(f.save.badBloodNativeV3.active.assault,null);
  assert.deepEqual(f.save.justice,f.admitted.justice);
  assert.deepEqual(f.save.missionProgress,f.admitted.missionProgress);
  assert.deepEqual(f.save.trophies,f.admitted.trophies);
  assert.equal(f.state.honor,0);
  f.order({type:'settle',runId:f.run.runId});
  assert.equal(f.save.badBloodNativeV3.peacefulReturns,1);
  assert.equal(activities.activeLifeActivityV2(f.save),null);
});
test('native strike, real defensive AI, lethal record, same-body reload and zero rite credit',()=>{
  const f=campaign();
  hit(f,35);
  assert.equal(f.save.justice.declaration,'bad-blood');
  assert.equal(f.save.profile.honor,4880);
  assert.equal(f.save.badBloodNativeV3.active.assault.healthAfter,f.state.boss.health);
  const payload=h.nativePredationPayloadV3(f.state), decoded=h.deserializeActiveHuntCheckpoint(payload.snapshot,f.hunt.level);
  assert.ok(decoded);assert.equal(payload.retryCheckpoint,null);
  f.reload(); f.state.paused=false;
  // Combat admission places only the player's body within blade reach. The
  // neutral/traversal scenarios above have no placement shortcuts.
  f.state.player.x=f.state.boss.x-80;f.state.player.y=f.state.world.floorY-f.state.player.height;
  f.state.player.grounded=true;f.state.player.invulnerability=0;
  const before=f.state.player.health;let warning=false;
  for(let n=0;n<360&&f.state.player.health===before;n++){f.frame();warning ||= f.state.boss.telegraph>0;}
  assert.equal(warning,true,'regular Yautja perception produces a real attack telegraph');
  assert.ok(f.state.player.health<before,'the actual defensive AI can hit the hunter');
  hit(f,100000);
  assert.equal(f.save.badBloodNativeV3.active.murder.healthAfter,0);
  assert.equal(f.save.profile.honor,4500);
  assert.equal(f.state.phase,'target','no generic boss trophy phase');
  assert.equal(f.state.bossMechanics.purgeResolved,true);
  assert.equal(f.state.bossMechanics.purgeSeconds,null);
  assert.equal(f.state.honor,0);assert.equal(f.state.trophyClaim,null);
  f.reload();assert.equal(f.state.boss.alive,false);assert.equal(f.state.boss.health,0);
  f.state.paused=false;
  assert.equal(h.finishNativePredationV3(f.state,'abandoned'),true);
  f.order({type:'settle',runId:f.run.runId});
  assert.equal(f.save.badBloodNativeV3.records[0].murder.healthAfter,0);
  assert.deepEqual(f.save.missionProgress,f.admitted.missionProgress);
  assert.deepEqual(f.save.trophies,f.admitted.trophies);
});
test('unacknowledged first and lethal hits freeze the exact candidate; retry cannot duplicate a crime',()=>{
  const f=campaign();f.refusal=true; const revision=f.save.badBloodNativeV3.revision;
  hit(f,30); const health=f.state.boss.health,elapsed=f.state.elapsed;
  assert.equal(f.state.paused,true);assert.equal(f.state.nativePredationBlockedV3,true);
  assert.equal(f.save.badBloodNativeV3.revision,revision);
  for(let i=0;i<30;i++)f.frame(['right'],['melee']);hit(f,99999);
  assert.equal(f.state.elapsed,elapsed);assert.equal(f.state.boss.health,health);
  assert.equal(h.checkpointNativePredationV3(f.state),false,'a generic checkpoint cannot bypass the pending cause');
  f.refusal=false;assert.equal(h.retryNativePredationV3(f.state),true);
  assert.equal(f.save.profile.honor,4880);assert.equal(f.state.paused,true);
  h.retryNativePredationV3(f.state);assert.equal(f.save.profile.honor,4880);
  f.state.paused=false;f.refusal=true;hit(f,99999);
  assert.equal(f.state.boss.alive,false);assert.equal(f.save.badBloodNativeV3.active.murder,null);
  f.refusal=false;assert.equal(h.retryNativePredationV3(f.state),true);
  assert.equal(f.save.profile.honor,4500);assert.ok(f.save.badBloodNativeV3.active.murder);
  f.reload();assert.equal(f.state.boss.alive,false);
});
test('campaign writer/import refuse journal loss, contradictory justice, concurrent rewards and future rewrites',()=>{
  const f=campaign();hit(f,20);const bytes=[...f.storage.values];
  for(const candidate of [
    {...f.save,badBloodNativeV3:undefined},
    {...f.save,justice:f.admitted.justice},
    {...f.save,profile:{...f.save.profile,clanMarks:f.save.profile.clanMarks+5}},
    {...f.save,missionProgress:f.admitted.missionProgress,statistics:{...f.save.statistics,missionsCompleted:100}},
  ]) {
    const r=saves.writeSaveWithStatus(candidate,f.storage);assert.equal(r.persisted,false);
    assert.deepEqual([...f.storage.values],bytes);
  }
  const future={version:4,ownerCreatedAt:OWNER,untouched:{message:'do not downgrade'}};
  const payload={...f.admitted,badBloodNativeV3:future};
  assert.deepEqual(saves.normalizeSave(payload).badBloodNativeV3,future);
  assert.equal(saves.parseSaveImport(JSON.stringify(payload)).failure,'future-version');
  const next=saves.writeSaveWithStatus({...f.save,settings:{...f.save.settings,masterVolume:.25}},f.storage);
  assert.equal(next.persisted,true,next.failure);
});
