import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// Invoke the production Canvas serializer/decoder, native projection and main
// campaign importer in one realm, including their strict plain-JSON checks.
const canvasUrl=new URL("../app/game/HuntCanvas.tsx",import.meta.url);
const source=await readFile(canvasUrl,"utf8");
const built=await build({stdin:{contents:source.replace("export default function HuntCanvas","function HuntCanvas")+`
export {makeGameState,resultFor,captureCheckpoint,serializeActiveHuntCheckpoint,deserializeActiveHuntCheckpoint,restoreCheckpoint,persistencePayloadFor,beginBoardingReturnV13,stepBoardingNativeReturnV13};
export * from "./systems/shipBoardingNativeResumeV13";
export * from "./systems/shipBoardingNativeSessionV13";
export {stepBoardingNativeSystemsV13} from "./systems/shipBoardingNativeSystemsV13";
export * from "./systems/shipBoardingResumeV4";
export {prepareBoardingReturnV2,prepareBoardingEscapeV2,boardingEscapeDockedV2,resolveBoardingDepartureV2} from "./systems/shipBoardingResolutionV2";
export {defaultSave,normalizeSave,importSaveWithStatus} from "./save";
export {createShipBoardingV1,shipBoardingOutcomeV1} from "./systems/shipBoardingV1";
export {aidHuntCompanion} from "./systems/huntInsertion";
export {hurtBoardingCaptiveV12,validBoardingCaptivesOutcomeV10,matchingAuthoredBoardingCaptivesV10} from "./systems/shipBoardingCaptivesV10";
export {appendShipBoardingJournalV2} from "./systems/shipBoardingJournalV2";
export const json=text=>JSON.parse(text);
`,resolveDir:fileURLToPath(new URL("../app/game/",import.meta.url)),sourcefile:fileURLToPath(canvasUrl),loader:"tsx"},
bundle:true,write:false,format:"cjs",platform:"node",jsx:"automatic",loader:{".module.css":"empty"},
external:["react","react/jsx-runtime","react-dom"],logLevel:"silent"});
const mod={exports:{}};
runInNewContext(built.outputFiles[0].text,{module:mod,exports:mod.exports,require:createRequire(import.meta.url),
  TextEncoder,document:{hidden:false,hasFocus:()=>true},navigator:{getGamepads:()=>[]}});
const r=mod.exports;
const owner="2026-12-08T10:00:00.000Z";
const plain=value=>r.json(JSON.stringify(value));
const contact=plain({tripId:"voyage-v159-4",contactId:"barge-test",routeId:"route-oseris-cinder",atLeg:2,
  shipClassId:"barge-ecorcheuse",seed:5,direction:"attack",stance:"passant",shipName:"Barge de test",sighting:"Signal",hail:"Contact"});
const authored=r.createShipBoardingV1({direction:"attack",shipClassId:contact.shipClassId,seed:contact.seed,approach:"stealth"});
assert.equal(authored.errors.length,0);
assert.equal(authored.captivesV10.length,1);

function fixture({crew=true,outcome="success"}={}){
  const campaign=r.defaultSave(owner);
  const state=r.makeGameState(authored.mission,campaign.loadout,campaign.inventory,"hunter",campaign.appearance,
    false,false,authored.encounterRun,campaign.exploration,
    crew?plain({version:1,method:"ship",team:"triad",memberIds:["karhek","saketh"]}):undefined,
    `boarding-v6:${contact.tripId}:${contact.contactId}`,undefined,authored.level,undefined,authored.captivesV10);
  state.phase="extraction";state.elapsed=42;
  state.boss.health=0;state.boss.alive=false;
  state.trophyCarried=true;
  state.trophyClaim=plain({id:"boarding-test-claim",definitionId:authored.mission.trophy.id,
    targetName:authored.mission.boss.name,targetKind:"human",partId:"skull",condition:"intact",quality:"pristine"});
  state.player.x=authored.level.world.extraction.x-state.player.width/2;
  state.player.health-=20;
  state.projectiles.push(plain({id:9001,x:800,y:560,velocityX:150,velocityY:0,radius:5,damage:12,
    hostile:true,color:"#fff",life:2,source:"enemy",weaponId:null,coverGraceSeconds:0}));
  state.nextProjectileId=9002;
  const report=r.resultFor(state,authored.mission,"hunter",outcome);
  const base=r.shipBoardingOutcomeV1(report,"attack");
  state.boardingReturnV13=plain({version:1,phase:"decision",outcome,decision:null,escape:null});
  return {campaign,state,base,report};
}
function payload(f){
  const p=r.persistencePayloadFor(f.state);
  assert.ok(p,"an unresolved native decision/return remains persistable");
  return p;
}
function capture(f){return r.captureShipBoardingNativeResumeV13(owner,contact,"stealth",f.base,payload(f));}
function returning(f,decision="leave",method="charges"){
  const args=[authored.briefing.decks,contact.seed];
  const details=["stealth",f.base.hostileAlertsV2??0,f.base.exitVitalsV2,f.base.survivingHostilesV3??[],
    f.base.exitPositionV3,100,f.report.boardingWorldHazardsV5,f.state.elapsed,f.base.boardingCrewWitnessV6,
    f.report.boardingWorldGeometryV7,f.base.boardingCaptivesWitnessV10];
  const initial=decision==="sabotage"?r.prepareBoardingEscapeV2(...args,method,...details):r.prepareBoardingReturnV2(...args,...details);
  f.state.nativeBoardingV13=true;
  assert.equal(r.beginBoardingReturnV13(f.state,plain({id:1,decision,initial})),true);
  return f;
}
function changed(saved,mutate){
  const out=plain(saved);mutate(out);
  const cp=out.nativeV13.snapshot.checkpoint;
  let hash=2_166_136_261;
  const text=JSON.stringify(cp);
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16_777_619);
  out.nativeV13.snapshot.checksum=(hash>>>0).toString(36);
  return out;
}
function memory(){
  const entries=new Map();return {get length(){return entries.size;},getItem:key=>entries.get(key)??null,
    setItem:(key,value)=>entries.set(key,String(value)),removeItem:key=>entries.delete(key),key:index=>[...entries.keys()][index]??null};
}

test("V13 the native decision saves projectiles and actors without choosing or paying a departure",()=>{
  const f=fixture(),saved=capture(f);
  assert.ok(saved);
  assert.equal(saved.version,2);assert.equal(saved.nativeV13.phase,"decision");assert.equal(saved.nativeV13.decision,null);
  assert.equal(saved.nativeV13.snapshot.checkpoint.projectiles[0].id,9001);
  assert.equal(saved.nativeV13.snapshot.checkpoint.insertion.companions.length,2);
  assert.equal(saved.nativeV13.snapshot.checkpoint.boardingCaptivesV10.length,1);
  assert.equal(Object.hasOwn(saved,"escape"),false);
  assert.equal(Object.hasOwn(saved.nativeV13,"retryCheckpoint"),false);
  const campaign=plain({...f.campaign,spaceBoardingResumeV4:saved});
  const imported=r.importSaveWithStatus(JSON.stringify(campaign),memory(),"native-boarding-import");
  assert.equal(imported.persisted,true,imported.failure);
  assert.equal(imported.save.spaceBoardingResumeV4.version,2);
  assert.deepEqual(plain(imported.save.missionProgress),plain(campaign.missionProgress));
  assert.equal(imported.save.profile.clanMarks,campaign.profile.clanMarks);
  assert.deepEqual(plain(r.normalizeSave(campaign).spaceBoardingResumeV4),plain(saved));
});

test("V13 native return decodes the same shots, actors and brain state",()=>{
  const f=returning(fixture()),saved=capture(f);
  assert.ok(saved);
  const decoded=r.deserializeActiveHuntCheckpoint(saved.nativeV13.snapshot,authored.level);
  assert.ok(decoded,"the full Canvas decoder accepts the saved native phase");
  const resumed=r.restoreCheckpoint(f.state,decoded.checkpoint,"resume");
  assert.deepEqual(plain(resumed.projectiles),plain(f.state.projectiles));
  assert.deepEqual(plain(resumed.enemies),plain(f.state.enemies));
  assert.deepEqual(plain(resumed.aiBrains),plain(f.state.aiBrains));
  assert.deepEqual(plain(resumed.boardingReturnV13),plain(f.state.boardingReturnV13));
  assert.equal(resumed.player.health,f.state.player.health);
  assert.equal(r.matchingShipBoardingResumeV4(saved,owner,contact).version,2);
});

test("V13 historical alerts survive native resume and cannot disappear or name a foreign actor",()=>{
  const f=fixture({crew:false});
  const [first,second]=f.state.enemies.filter(enemy=>!enemy.boss);
  assert.ok(first&&second);
  f.state.boardingRaisedAlertIdsV13=plain([first.id]);
  f.report=r.resultFor(f.state,authored.mission,"hunter","success");
  f.base=r.shipBoardingOutcomeV1(f.report,"attack");
  const decision=capture(f);assert.ok(decision);
  assert.equal(decision.baseResult.hostileAlertsV2,1);
  returning(f);const before=capture(f);assert.ok(before);
  f.state.elapsed+=4;f.state.boardingRaisedAlertIdsV13.push(second.id);
  f.state.boardingReturnV13.escape=r.projectBoardingNativeEscapeV13(f.state.boardingReturnV13.escape,f.state);
  const after=capture(f);assert.ok(after);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(before,after),true);
  const decoded=r.deserializeActiveHuntCheckpoint(after.nativeV13.snapshot,authored.level);assert.ok(decoded);
  const resumed=r.restoreCheckpoint(f.state,decoded.checkpoint,"resume");
  assert.equal(r.resultFor(resumed,authored.mission,"hunter","success").boardingHostileAlertsV2,2);
  const forgotten=changed(after,out=>{
    out.nativeV13.snapshot.checkpoint.boardingRaisedAlertIdsV13=plain([second.id]);
    out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.hostileAlerts=1;
  });
  assert.equal(r.inspectShipBoardingResumeV4(forgotten,owner).status,"valid");
  assert.equal(r.boardingNativeResumeCanAdvanceV13(after,forgotten),false);
  for(const mutate of [out=>{out.nativeV13.snapshot.checkpoint.boardingRaisedAlertIdsV13=plain(["unknown",second.id]);},
    out=>{out.nativeV13.snapshot.checkpoint.boardingRaisedAlertIdsV13=plain([first.id,first.id]);},
    out=>{delete out.nativeV13.snapshot.checkpoint.boardingRaisedAlertIdsV13;},
    out=>{out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.hostileAlerts=0;}]){
    assert.equal(r.inspectShipBoardingResumeV4(changed(after,mutate),owner).status,"invalid-save");
  }
});

test("V13 native bindings refuse wrong hull, invented carry and distant or upper-deck embarkation",()=>{
  const f=returning(fixture()),saved=capture(f);
  assert.ok(saved);
  const variants=[
    out=>{out.nativeV13.snapshot.checkpoint.customLevelV1.fingerprint="wrong";},
    out=>{out.nativeV13.snapshot.checkpoint.insertion.origin.x+=100;},
    out=>{out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.hatchAtV13+=100;},
    out=>{out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.returnBodyV7.x+=10;},
    out=>{out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.captivesV10[0].status="embarked";},
    out=>{out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.crewV6[0].status="embarked";},
    out=>{out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.captivesV10[0].health+=1;},
    out=>{out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.crewV6[0].id="invented";},
  ];
  for(const mutate of variants)assert.equal(r.inspectShipBoardingResumeV4(changed(saved,mutate),owner).status,"invalid-save");
  assert.equal(r.inspectShipBoardingResumeV4(saved,"other-owner").status,"invalid-save");
  assert.equal(r.inspectShipBoardingResumeV4(plain({...saved,version:4}),owner).status,"future-version");
});

test("V13 native state rejects claim without actual completed objective evidence",()=>{
  const saved=capture(fixture());assert.ok(saved);
  for(const mutate of [out=>{out.nativeV13.snapshot.checkpoint.boss.alive=true;out.nativeV13.snapshot.checkpoint.boss.health=1;},
    out=>{out.nativeV13.snapshot.checkpoint.trophyCarried=false;},out=>{out.nativeV13.decision="claim";}]){
    assert.equal(r.inspectShipBoardingResumeV4(changed(saved,mutate),owner).status,"invalid-save");
  }
});

test("V13 genuine native healing is allowed while phase, time and reactor history cannot roll back",()=>{
  const f=fixture(),decision=capture(f);assert.ok(decision);
  returning(f,"sabotage");const before=capture(f);assert.ok(before);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(decision,before),true);
  f.state.elapsed+=4;f.state.player.health+=10;f.state.player.medicomps=Math.max(0,f.state.player.medicomps-1);
  f.state.boardingReturnV13.escape=r.projectBoardingNativeEscapeV13(f.state.boardingReturnV13.escape,f.state);
  const healed=capture(f);assert.ok(healed);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(before,healed),true);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(healed,before),false);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(healed,decision),false);
  f.state.boardingReturnV13.escape.sabotageArmed=true;
  f.state.boardingReturnV13.escape.armingSeconds=f.state.boardingReturnV13.escape.armingRequiredSeconds;
  f.state.boardingReturnV13.escape.secondsLeft-=2;
  const armed=capture(f);assert.ok(armed);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(armed,healed),false);
});

test("V13 real companion aid spends one native medicomp and cannot be forged as free healing",()=>{
  const f=fixture();
  const member=f.state.insertion.companions[0];
  member.health=0;member.status="downed";
  f.report=r.resultFor(f.state,authored.mission,"hunter","success");
  f.base=r.shipBoardingOutcomeV1(f.report,"attack");
  returning(f);
  // Repositioning is fixture setup before the saved interval: the actual aid
  // still checks grounded bodies, proximity and the authored line of sight.
  f.state.player.x=member.x;
  f.state.boardingReturnV13.escape=r.projectBoardingNativeEscapeV13(f.state.boardingReturnV13.escape,f.state);
  const before=capture(f);assert.ok(before);
  const charges=f.state.player.medicomps;
  assert.equal(r.aidHuntCompanion(member,f.state.player,f.state.world),true);
  f.state.boardingReturnV13.escape=r.projectBoardingNativeEscapeV13(f.state.boardingReturnV13.escape,f.state);
  const after=capture(f);assert.ok(after,"a real revived companion may exceed the initial witness health");
  assert.equal(f.state.player.medicomps,charges-1);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(before,after),true);
  const unpaid=changed(after,out=>{out.nativeV13.snapshot.checkpoint.player.medicomps=charges;});
  assert.equal(r.boardingNativeResumeCanAdvanceV13(before,unpaid),false);
  const playerTreatment=changed(before,out=>{out.nativeV13.snapshot.checkpoint.player.medicompTreatment=
    plain({phase:"application",remainingSeconds:.1,interrupted:false});});
  assert.equal(r.boardingNativeResumeCanAdvanceV13(playerTreatment,unpaid),false,
    "an already paid player treatment cannot pay for an unrelated companion");
});

test("V13 a released passenger cannot be restrained again by a later return checkpoint",()=>{
  const f=fixture(),captive=f.state.boardingCaptivesV10[0];
  f.state.player.x=captive.x;
  f.report=r.resultFor(f.state,authored.mission,"hunter","success");
  f.base=r.shipBoardingOutcomeV1(f.report,"attack");
  returning(f);
  const before=capture(f);assert.ok(before);
  f.state.boardingReturnV13.escape=r.commandBoardingNativePassengersV13(
    f.state.boardingReturnV13.escape,f.state,plain({releaseCaptive:true}));
  assert.equal(captive.status,"freed");
  const freed=capture(f);assert.ok(freed);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(before,freed),true);
  const restrained=out=>{
    const cp=out.nativeV13.snapshot.checkpoint;
    cp.boardingCaptivesV10[0].status="restrained";
    cp.boardingReturnV13.escape.captivesV10[0].status="restrained";
  };
  const rollback=changed(freed,restrained);
  assert.equal(r.inspectShipBoardingResumeV4(rollback,owner).status,"valid");
  assert.equal(r.boardingNativeResumeCanAdvanceV13(freed,rollback),false);

  const outbound=fixture();
  outbound.state.boardingCaptivesV10[0].status="freed";
  outbound.report=r.resultFor(outbound.state,authored.mission,"hunter","success");
  outbound.base=r.shipBoardingOutcomeV1(outbound.report,"attack");
  const fromHunt=capture(returning(outbound));assert.ok(fromHunt);
  assert.equal(r.inspectShipBoardingResumeV4(changed(fromHunt,restrained),owner).status,"invalid-save");
});

test("V13 native one-slot pickup saves the attached body and rejects a second carried person",()=>{
  const f=fixture(),player=f.state.player;
  player.x=f.state.world.spawn.x;
  const member=f.state.insertion.companions[0],captive=f.state.boardingCaptivesV10[0];
  for(const body of [member,captive]){
    body.x=player.x;body.y=f.state.world.floorY-body.height;body.health=0;body.status="downed";
    body.velocityX=0;body.velocityY=0;body.grounded=true;
  }
  f.report=r.resultFor(f.state,authored.mission,"hunter","success");f.base=r.shipBoardingOutcomeV1(f.report,"attack");
  returning(f);
  f.state.boardingReturnV13.escape=r.commandBoardingNativePassengersV13(f.state.boardingReturnV13.escape,f.state,
    plain({carryCrew:true,carryCaptive:true}));
  assert.equal(f.state.boardingReturnV13.escape.crewV6[0].status,"carried");
  assert.equal(f.state.boardingReturnV13.escape.captivesV10[0].status,"downed");
  const saved=capture(f);assert.ok(saved);
  const forged=changed(saved,out=>{out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.captivesV10[0].status="carried";});
  assert.equal(r.inspectShipBoardingResumeV4(forged,owner).status,"invalid-save");
});

test("V13 a deposited captive remains on the deck after native archive reload",()=>{
  const f=fixture(),player=f.state.player,captive=f.state.boardingCaptivesV10[0];
  player.x=f.state.world.spawn.x;
  Object.assign(captive,{x:player.x,y:f.state.world.floorY-captive.height,health:0,
    status:"downed",grounded:true,velocityX:0,velocityY:0});
  f.report=r.resultFor(f.state,authored.mission,"hunter","success");
  f.base=r.shipBoardingOutcomeV1(f.report,"attack");
  returning(f);
  const session=f.state.boardingReturnV13;
  session.escape=r.commandBoardingNativePassengersV13(session.escape,f.state,plain({carryCaptive:true}));
  const carried=capture(f);assert.ok(carried);
  assert.equal(session.escape.captivesV10[0].status,"carried");
  session.escape=r.commandBoardingNativePassengersV13(session.escape,f.state,plain({dropPassenger:true}));
  const dropped=capture(f);assert.ok(dropped);
  assert.equal(r.boardingNativeResumeCanAdvanceV13(carried,dropped),true);
  const decoded=r.deserializeActiveHuntCheckpoint(dropped.nativeV13.snapshot,authored.level);assert.ok(decoded);
  const resumed=r.restoreCheckpoint(f.state,decoded.checkpoint,"resume");
  const actor=resumed.boardingCaptivesV10[0];
  assert.equal(actor.id,captive.id);
  assert.equal(actor.health,0);
  assert.equal(actor.x,captive.x);
  assert.equal(actor.y+actor.height,f.state.world.floorY);
  assert.equal(resumed.boardingReturnV13.escape.captivesV10[0].status,"downed");
  const again=r.commandBoardingNativePassengersV13(resumed.boardingReturnV13.escape,
    resumed,plain({carryCaptive:true}));
  assert.equal(again.captivesV10[0].status,"carried");
});

test("V13 real native embarkation and hatch closure resume at the original insertion centre",()=>{
  const f=fixture(),player=f.state.player;
  player.x=f.state.world.spawn.x;player.velocityX=0;player.velocityY=0;
  for(const [index,body] of [...f.state.insertion.companions,...f.state.boardingCaptivesV10].entries()){
    body.x=player.x+index*20;body.y=f.state.world.floorY-body.height;body.grounded=true;
    body.velocityX=0;body.velocityY=0;
  }
  f.state.boardingCaptivesV10[0].status="freed";
  f.report=r.resultFor(f.state,authored.mission,"hunter","success");f.base=r.shipBoardingOutcomeV1(f.report,"attack");
  returning(f);
  let escape=f.state.boardingReturnV13.escape;
  escape=r.commandBoardingNativePassengersV13(escape,f.state,plain({interact:true}));
  assert.ok(escape.crewV6.every(actor=>actor.status==="embarked"));
  assert.ok(escape.captivesV10.every(actor=>actor.status==="embarked"));
  for(let i=0;i<60&&!escape.hatchSealed;i++){
    f.state.elapsed+=.1;
    escape=r.projectBoardingNativeEscapeV13(escape,f.state);
    escape=r.stepBoardingNativeSystemsV13(escape,plain({interact:true}),.1,r.boardingNativePhysicalV13(escape,f.state)).state;
  }
  assert.equal(escape.hatchSealed,true);
  f.state.boardingReturnV13.escape=escape;
  const saved=capture(f);assert.ok(saved,"native hatch is valid before reaching the legacy end-of-route coordinate");
  assert.notEqual(escape.progress,escape.distance);
  assert.equal(escape.hatchAtV13,escape.distance-f.state.insertion.origin.x);
  assert.equal(r.inspectShipBoardingResumeV4(plain(saved),owner).status,"valid");
  const foreignDeck=changed(saved,out=>{
    out.nativeV13.snapshot.checkpoint.boardingCaptivesV10[0].y-=180;
    out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.captivesV10[0].body.y-=180;
  });
  assert.equal(r.inspectShipBoardingResumeV4(foreignDeck,owner).status,"invalid-save");
});

test("V13 overload uses native obstacles only and completes an inspected hatch-to-docked departure",()=>{
  const f=fixture({crew:false});
  f.state.player.health=f.state.player.maxHealth*.731;
  returning(f,"sabotage","overload");
  let escape=f.state.boardingReturnV13.escape;
  assert.equal(escape.hazards.length,0);
  assert.equal(escape.cleared.length,0);
  const initial=capture(f);assert.ok(initial);
  const obsolete=changed(initial,out=>{
    out.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.hazards.push(plain({id:"reactor-seal",at:1000,
      kind:"steam",label:"Obstacle historique",holdSeconds:0,damage:12}));
  });
  assert.equal(r.inspectShipBoardingResumeV4(obsolete,owner).status,"invalid-save");
  obsolete.nativeV13.snapshot.checkpoint.boardingReturnV13.escape.cleared.push("reactor-seal");
  assert.equal(r.inspectShipBoardingResumeV4(changed(obsolete,()=>{}),owner).status,"invalid-save");
  // Controlled poses isolate the console/exit contract. Production movement
  // and collision paths are exercised by the separate native-runtime tests.
  f.state.player.x=f.state.world.width-(escape.armingAt-24)-f.state.player.width/2;
  const finish=[];
  const step=input=>{
    f.state.elapsed+=.1;
    r.stepBoardingNativeReturnV13(f.state,authored.mission,"hunter",plain(input),.1,report=>finish.push(report));
    escape=f.state.boardingReturnV13.escape;
  };
  for(let i=0;i<60&&!escape.sabotageArmed;i++)step({interact:true});
  assert.equal(escape.sabotageArmed,true);
  f.state.player.x=f.state.world.spawn.x;
  const captive=f.state.boardingCaptivesV10[0];
  captive.x=f.state.player.x+20;captive.y=f.state.world.floorY-captive.height;captive.status="freed";
  assert.equal(r.hurtBoardingCaptiveV12(captive,13),true);
  for(let i=0;i<60&&!escape.hatchSealed;i++)step({interact:true});
  assert.equal(escape.hatchSealed,true);
  assert.ok(capture(f),"an armed overload at the real closed hatch remains restorable");
  for(let i=0;i<60&&escape.status==="running";i++)step({forward:true,sprint:true});
  assert.equal(escape.status,"docked");
  assert.equal(r.boardingEscapeDockedV2(escape),true);
  assert.equal(finish.length,1);
  const terminal=r.shipBoardingOutcomeV1(finish[0],"attack");
  const finalBase=plain({...f.base,boardingCaptivesWitnessV10:terminal.boardingCaptivesWitnessV10});
  assert.equal(finalBase.boardingCaptivesWitnessV10.actors[0].health,47);
  assert.equal(finalBase.boardingCaptivesWitnessV10.actors[0].id,f.base.boardingCaptivesWitnessV10.actors[0].id);
  const resolved=r.resolveBoardingDepartureV2(finalBase,"sabotage","stealth",escape);
  assert.equal(resolved.outcome,"destroyed");
  assert.equal(resolved.returnedToAirlock,true);
  assert.equal(resolved.sabotageMethod,"overload");
  assert.equal(r.matchingAuthoredBoardingCaptivesV10(resolved.boardingCaptivesWitnessV10,authored.captivesV10),true);
  assert.equal(r.validBoardingCaptivesOutcomeV10(resolved.boardingCaptivesWitnessV10,
    resolved.boardingCaptivesOutcomeV10,true),true);
  assert.equal(r.validBoardingCaptivesOutcomeV10(resolved.boardingCaptivesWitnessV10,
    resolved.boardingCaptivesOutcomeV10,false),false,"an unsafe return cannot keep a rescue receipt");
  assert.equal(escape.integrity,73.1,"the native simulation retains its actual fractional health");
  assert.equal(Number.isSafeInteger(resolved.escapeIntegrity),true,"the final receipt uses the journal's integer format");
  assert.ok(r.appendShipBoardingJournalV2(null,owner,plain({tripId:contact.tripId,
    contactId:contact.contactId,shipClassId:contact.shipClassId,shipName:contact.shipName,
    result:resolved,marksDelta:0})),"the completed native return can be recorded by the campaign owner");
});
