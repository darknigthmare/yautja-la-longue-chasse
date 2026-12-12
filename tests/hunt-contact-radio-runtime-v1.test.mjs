import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import test from "node:test";
import ts from "typescript";
import {homeworldSceneSsrV78} from "./helpers/homeworld-scene-ssr-v78.mjs";
import {reserveCaptureCampaignV2} from "./helpers/reserve-capture-runtime-v2.mjs";

const source=homeworldSceneSsrV78();
const harness=reserveCaptureCampaignV2({source,key:"contact-radio-runtime-v1"});
const file=path.resolve("app/game/HuntCanvas.tsx");
const text=fs.readFileSync(file,"utf8")+
  "\nexport {makeEnemy,makeGameState,updateRegularEnemy,updateHuntContactRadioV1,radioGuardCueV1,captureCheckpoint,serializeActiveHuntCheckpoint,deserializeActiveHuntCheckpoint,restoreCheckpoint};\n";
const code=ts.transpileModule(text,{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2022,
  module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText
  .replace(/\bimport\.meta\.url\b/g,JSON.stringify(pathToFileURL(file).href));
const requirePackage=createRequire(path.resolve("package.json")),mod={exports:{}};
const localRequire=specifier=>{
  if(!specifier.startsWith("."))return requirePackage(specifier);
  const candidate=path.resolve(path.dirname(file),specifier);
  const resolved=[candidate,candidate+".ts",candidate+".tsx",candidate+".json"]
    .find(value=>fs.existsSync(value)&&fs.statSync(value).isFile());
  assert(resolved,"real Canvas dependency exists: "+specifier);
  return source.load(path.relative(process.cwd(),resolved));
};
new Function("require","module","exports",code)(localRequire,mod,mod.exports);
const runtime=mod.exports;
const ai=source.load("app/game/systems/huntSystems.ts");
const radio=source.load("app/game/systems/huntContactRadioV1.ts");
const codec=source.load("app/game/systems/huntCaptureCheckpointCodecV2.ts");
const checksum=source.load("app/game/systems/activeHuntSave.ts").activeHuntSnapshotChecksum;
const mission=source.load("app/game/data.ts").MISSION_BY_ID["jungle-vey"];

/** Declared setup: three existing ordinary rifle actors and the normal campaign
 * jungle, loadout, inventory and native constructor. No alternative reducer,
 * perception, movement, message delivery or checkpoint writer is substituted. */
function scene(){
  const save=harness.game.save;
  const state=runtime.makeGameState(mission,save.loadout,save.inventory,save.settings.difficultyId,
    save.appearance,false,false,101,save.exploration);
  state.enemies=["A","B","C"].map((id,index)=>runtime.makeEnemy(id,"rifle-soldier",mission.id,
    400+index*220,state.world.width,100,8,70,1,1));
  for(const enemy of state.enemies)state.aiBrains[enemy.id]=ai.createAiBrain(enemy.id,enemy.kind);
  state.player.cloaked=false;
  return state;
}
function originate(state){
  runtime.updateHuntContactRadioV1(state);
  runtime.updateRegularEnemy(state,state.enemies[0],mission,1/60);
  assert.equal(state.aiBrains.A.mode,"coordinate","real direct perception coordinates the source");
  assert.equal(state.contactRadioV1.messages.length,2,"two equipped local recipients are queued");
  return structuredClone(state.contactRadioV1.messages[0].observation);
}

test("real HuntCanvas producer and receiver delay a frozen observation, then drive a search",()=>{
  const state=scene(),observation=originate(state);
  assert.equal(state.contactRadioV1.elapsed,state.elapsed,"first-frame producer uses the same simulation clock");
  assert.equal(state.aiBrains.B.lastKnownTarget,null,"queueing is not reception");
  state.player.x=7000;state.player.y=100;
  state.elapsed=.79;runtime.updateHuntContactRadioV1(state);
  assert.equal(state.aiBrains.B.lastKnownTarget,null);
  state.elapsed=.8;runtime.updateHuntContactRadioV1(state);
  assert.equal(state.aiBrains.B.mode,"search");
  assert.deepEqual(state.aiBrains.B.lastKnownTarget,observation.position);
  assert.equal(state.aiBrains.B.lostContactSeconds,.8);
  const decision=ai.stepAiBrain(state.aiBrains.B,{deltaSeconds:.1,elapsedSeconds:.9,
    self:{x:650,y:600},target:{x:state.player.x,y:state.player.y},healthRatio:1,
    visualContact:0,thermalContact:0,heardNoise:null,scentStrength:0,trackStrength:0,
    underRangedThreat:false,alliesInRange:[],alliesEngaged:0,nearbyCovers:[]});
  assert.equal(decision.hasDirectContact,false);
  assert.deepEqual(decision.intent.aimAt,observation.position,"hidden player movement never supplies aim");
  assert.notEqual(decision.intent.action,"attack");
});

test("A to B to C to A cannot re-originate a radio memory or refine its old position",()=>{
  const state=scene(),observation=originate(state);
  state.player.x=7000;state.player.y=100;
  state.elapsed=.8;runtime.updateHuntContactRadioV1(state);
  const messages=structuredClone(state.contactRadioV1.messages);
  for(const id of ["B","C","A"]){
    const enemy=state.enemies.find(e=>e.id===id);
    // A cover-to-coordination transition can raise an alert without fresh sight.
    // The real producer must explicitly reject that old memory as a radio origin.
    state.aiBrains[id]={...state.aiBrains[id],mode:"cover",timeInMode:1.6,
      lostContactSeconds:.8,lastKnownTarget:{...observation.position}};
    state.elapsed=.9;runtime.updateHuntContactRadioV1(state);
    runtime.updateRegularEnemy(state,enemy,mission,.1);
    assert.deepEqual(state.contactRadioV1.messages,messages.map(m=>({...m})),
      id+": no new observation, no fake forwarding epoch");
  }
  assert.equal(state.contactRadioV1.messages.every(m=>m.observation.observedAt===observation.observedAt),true);
  assert.equal(state.contactRadioV1.messages.every(m=>m.observation.uncertainty===observation.uncertainty),true);
});

test("a receiver's own current sight keeps its real target and age",()=>{
  const state=scene();originate(state);
  const own={x:777,y:444};
  state.aiBrains.B={...ai.createAiBrain("B","human"),mode:"engage",lastKnownTarget:own,lostContactSeconds:0};
  state.elapsed=.8;runtime.updateHuntContactRadioV1(state);
  assert.deepEqual(state.aiBrains.B.lastKnownTarget,own);
  assert.equal(state.aiBrains.B.lostContactSeconds,0);
});

test("both native codecs and real checkpoint restore preserve received content once",()=>{
  const state=scene();originate(state);
  state.player.x=7000;state.elapsed=.8;runtime.updateHuntContactRadioV1(state);
  const snapshot=runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(state,"resume"),0);
  assert(snapshot);
  const pure=codec.decodeHuntCaptureNativeCheckpointV2(snapshot);
  const canvas=runtime.deserializeActiveHuntCheckpoint(snapshot);
  assert(pure,"campaign capture import checks the new ledger");
  assert(canvas,"normal native hunt import checks the new ledger");
  const restored=runtime.restoreCheckpoint(state,canvas.checkpoint,"resume");
  assert.equal(restored.message?.includes("reprise refusée"),false,restored.message);
  assert.deepEqual(restored.contactRadioV1,state.contactRadioV1);
  const before=structuredClone(restored.aiBrains.B);
  runtime.updateHuntContactRadioV1(restored);
  assert.deepEqual(restored.aiBrains.B,before,"resume at the same clock never replays reception");
  restored.elapsed=1.2;runtime.updateHuntContactRadioV1(restored);
  assert(restored.contactRadioV1.messages.every(m=>m.acknowledgedAt!==null));
  assert.deepEqual(restored.aiBrains.B,before,"ACK never replays the search event");
  const legacy=structuredClone(snapshot);delete legacy.checkpoint.contactRadioV1;
  legacy.checksum=checksum(JSON.stringify(legacy.checkpoint));
  assert(runtime.deserializeActiveHuntCheckpoint(legacy));
  const old=runtime.restoreCheckpoint(state,runtime.deserializeActiveHuntCheckpoint(legacy).checkpoint,"resume");
  assert.equal(old.contactRadioV1.messages.length,0,"legacy absence creates no knowledge");
  for(const edit of [
    s=>{s.checkpoint.contactRadioV1.sceneId="foreign";},
    s=>{s.checkpoint.contactRadioV1.messages[0].observation.observedAt=-1;},
    s=>{s.checkpoint.contactRadioV1.messages[0].receivedAt=null;},
    s=>{s.checkpoint.contactRadioV1.messages[0].observation.position.x=Infinity;},
  ]){
    const bad=structuredClone(snapshot);edit(bad);bad.checksum=checksum(JSON.stringify(bad.checkpoint));
    assert.equal(codec.decodeHuntCaptureNativeCheckpointV2(bad),null);
    assert.equal(runtime.deserializeActiveHuntCheckpoint(bad),null);
  }
  assert(radio.restoreHuntContactRadioV1(state.contactRadioV1,state.huntRites.runId,mission.id,[],state.elapsed),
    "historical received evidence survives endpoint removal without actor creation");
});

function startRelay(){
  const state=scene();
  const post=runtime.makeEnemy("D","rifle-soldier",mission.id,1230,state.world.width,100,8,70,1,1);
  state.enemies.push(post);
  state.aiBrains.D=ai.createAiBrain("D",post.kind);
  const observation=originate(state);
  state.player.x=7000;
  state.elapsed=.8;runtime.updateHuntContactRadioV1(state);
  assert.equal(state.aiBrains.D.lastKnownTarget,null);
  assert.equal(state.contactRadioV1.messages.length,3);
  const relay=state.contactRadioV1.messages[2];
  assert.equal(relay.origin,"C");
  assert.equal(relay.recipient,"D");
  assert.equal(relay.relayHops,1);
  assert.deepEqual(relay.observation,observation);
  return {state,observation};
}

test("a real distant receiver searches the old point only after its own hop and native resume",()=>{
  const {state,observation}=startRelay();
  const snapshot=runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(state,"resume"),0);
  assert(snapshot);
  assert(codec.decodeHuntCaptureNativeCheckpointV2(snapshot));
  const decoded=runtime.deserializeActiveHuntCheckpoint(snapshot);
  assert(decoded);
  const resumed=runtime.restoreCheckpoint(state,decoded.checkpoint,"resume");
  assert.deepEqual(resumed.contactRadioV1,state.contactRadioV1);
  resumed.elapsed=1.599;runtime.updateHuntContactRadioV1(resumed);
  assert.equal(resumed.aiBrains.D.lastKnownTarget,null);
  resumed.elapsed=1.6;runtime.updateHuntContactRadioV1(resumed);
  assert.equal(resumed.aiBrains.D.mode,"search");
  assert.deepEqual(resumed.aiBrains.D.lastKnownTarget,observation.position);
  assert.equal(resumed.aiBrains.D.lostContactSeconds,1.6);
  assert.deepEqual(resumed.aiBrains.D.alertedAllyIds,["C"]);
  assert.equal(resumed.contactRadioV1.messages.length,3);
  const before=structuredClone(resumed.aiBrains.D);
  resumed.elapsed=2;runtime.updateHuntContactRadioV1(resumed);
  assert.equal(resumed.contactRadioV1.messages[2].acknowledgedAt,2);
  assert.deepEqual(resumed.aiBrains.D,before);
  for(const edit of [
    m=>{m.relayHops=2;},m=>{m.observation.position.x++;},m=>{m.observation.observedAt=.1;},
  ]){
    const bad=structuredClone(snapshot);
    edit(bad.checkpoint.contactRadioV1.messages[2]);
    bad.checksum=checksum(JSON.stringify(bad.checkpoint));
    assert.equal(codec.decodeHuntCaptureNativeCheckpointV2(bad),null);
    assert.equal(runtime.deserializeActiveHuntCheckpoint(bad),null);
  }
});

test("older relayed coordinates never overwrite a more recent search memory or reset its clock",()=>{
  const {state}=startRelay();
  state.aiBrains.D={...state.aiBrains.D,mode:"search",lastKnownTarget:{x:50,y:60},
    lostContactSeconds:.3,timeInMode:.2};
  const before=structuredClone(state.aiBrains.D);
  state.elapsed=1.6;runtime.updateHuntContactRadioV1(state);
  assert.equal(state.contactRadioV1.messages[2].receivedAt,1.6);
  assert.deepEqual(state.aiBrains.D,before);
  state.elapsed=2;runtime.updateHuntContactRadioV1(state);
  assert.equal(state.contactRadioV1.messages[2].acknowledgedAt,2);
  assert.deepEqual(state.aiBrains.D,before);
});

/** Keep the native Vey constructors, AI, collisions and checkpoint writers.
 * The declared ground strip only removes incidental cover from the route. */
function searchScene() {
  const state=scene();
  state.world={...state.world,platforms:[],pits:[],covers:[]};
  const observation=originate(state);
  state.player.x=7000;
  return {state,observation};
}

test("Vey receivers walk distinct sectors and only a returned visit informs their sender",()=>{
  const {state,observation}=searchScene();
  state.elapsed=.8;
  runtime.updateHuntContactRadioV1(state);
  const visitors=state.enemies.slice(1);
  const targets=visitors.map(actor=>radio.huntRadioOrderV1(state.contactRadioV1,actor.id));
  assert(targets.every(Boolean));
  assert.notEqual(targets[0].x,targets[1].x);
  assert.equal(runtime.radioGuardCueV1(state,visitors[0]),"Fouille");
  const starts=visitors.map(actor=>actor.x);
  const cell=()=>radio.huntRadioCellV1(state.contactRadioV1,"A",observation.id);
  for(let tick=1;tick<=30*35;tick++){
    state.elapsed=.8+tick/30;
    runtime.updateHuntContactRadioV1(state);
    for(const enemy of visitors){
      const before=enemy.x;
      runtime.updateRegularEnemy(state,enemy,mission,1/30);
      assert(Math.abs(enemy.x-before)<=enemy.moveSpeed/30+1e-6,"the walk and return never snap to a patrol edge");
    }
    if(tick===15){
      assert.deepEqual(cell(),{phase:"search",reports:[]});
      assert(visitors.every((actor,index)=>actor.x<starts[index]));
    }
    if(cell().phase==="reported")break;
  }
  assert.equal(cell().phase,"reported");
  assert.equal(cell().reports.length,2);
  assert.equal(runtime.radioGuardCueV1(state,state.enemies[0]),"Retours reçus");
  for(const [index,actor] of visitors.entries()){
    const receipt=state.contactRadioV1.messages.find(m=>m.recipient===actor.id);
    assert.deepEqual(receipt.observation,observation);
    assert(Math.abs(receipt.sector.checkedX-targets[index].x)<=12);
    assert(receipt.sector.checkedAt>receipt.acknowledgedAt);
    assert(receipt.sector.reportedAt+1e-6>=receipt.sector.checkedAt+.8);
    assert.deepEqual(state.aiBrains[actor.id].lastKnownTarget,observation.position);
  }
  assert.equal(state.contactRadioV1.messages.length,2);
});

test("walls, pits and elevated observations cannot produce a fictitious ground visit",()=>{
  for(const obstruction of ["wall","pit","height"]){
    const {state}=searchScene();
    const visitor=state.enemies[1];
    // Put every candidate behind the obstruction while retaining the live A→B link.
    visitor.x=state.enemies[0].x+500;
    if(obstruction==="wall")state.world.platforms=[{x:visitor.x-16,y:0,width:8,height:state.world.floorY,collision:"solid"}];
    if(obstruction==="pit")state.world.pits=[{x:visitor.x-16,width:8}];
    if(obstruction==="height")visitor.y-=200;
    state.elapsed=.8;
    runtime.updateHuntContactRadioV1(state);
    assert.equal(state.contactRadioV1.messages[0].receivedAt,.8,obstruction);
    assert.equal(radio.huntRadioOrderV1(state.contactRadioV1,visitor.id),null,obstruction);
    assert.equal(state.contactRadioV1.messages[0].sector,undefined,obstruction);
  }
});

test("a native search order survives both codecs and a new sight takes priority over its walk",()=>{
  const {state,observation}=searchScene();
  state.elapsed=.8;
  runtime.updateHuntContactRadioV1(state);
  const snapshot=runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(state,"resume"),0);
  assert(snapshot);
  const order=radio.huntRadioOrderV1(state.contactRadioV1,"B");
  assert(order);
  assert(codec.decodeHuntCaptureNativeCheckpointV2(snapshot));
  const decoded=runtime.deserializeActiveHuntCheckpoint(snapshot);
  assert(decoded);
  const resumed=runtime.restoreCheckpoint(state,decoded.checkpoint,"resume");
  runtime.updateHuntContactRadioV1(resumed);
  assert.deepEqual(radio.huntRadioOrderV1(resumed.contactRadioV1,"B"),order);
  const visitor=resumed.enemies.find(enemy=>enemy.id==="B");
  resumed.player.x=visitor.x+90;
  visitor.facing=1;
  resumed.elapsed+=1/30;
  runtime.updateHuntContactRadioV1(resumed);
  runtime.updateRegularEnemy(resumed,visitor,mission,1/30);
  assert.equal(resumed.aiBrains.B.lostContactSeconds,0);
  assert.notDeepEqual(resumed.aiBrains.B.lastKnownTarget,observation.position);
  assert.equal(resumed.contactRadioV1.messages[0].sector.checkedAt,null);
  for(const edit of [s=>{s.lane=99;},s=>{s.reportedAt=.8;},s=>{s.checkedX=2000;}]){
    const bad=structuredClone(snapshot);
    edit(bad.checkpoint.contactRadioV1.messages[0].sector);
    bad.checksum=checksum(JSON.stringify(bad.checkpoint));
    assert.equal(codec.decodeHuntCaptureNativeCheckpointV2(bad),null);
    assert.equal(runtime.deserializeActiveHuntCheckpoint(bad),null);
  }
});
