import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const result = await build({ stdin: {
  contents: `export * from './app/game/systems/shipBoardingResumeV4';
export * from './app/game/systems/shipBoardingResolutionV2';
export { drawSpaceTravelContactV1 } from './app/game/systems/spaceTravelBoardingV1';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node",
  logLevel: "silent" });
const m = await import("data:text/javascript;base64," +
  Buffer.from(result.outputFiles[0].text).toString("base64"));

const owner = "2026-12-07T21:35:00.000Z";
const contact = {
  tripId: "voyage-v159-4", contactId: "epine-ronce-grise",
  routeId: "route-oseris-cinder", atLeg: 2,
  shipClassId: "rodeur-epine", seed: 43,
};
const decks = [
  {kind:"airlock",label:"Sas",width:700},
  {kind:"corridor",label:"Coursive",width:900},
  {kind:"engine-room",label:"Machines",width:800},
  {kind:"exit-airlock",label:"Sas d'extraction",width:700},
];
const base = {
  outcome:"captured", dishonour:2, hostileAlertsV2:1,
  exitVitalsV2:{health:70,maxHealth:100,energy:45,maxEnergy:100},
  exitPositionV3:{x:2400,worldWidth:3100},
  survivingHostilesV3:[{id:"survivor-1",kind:"human",archetype:"crew-guard",
    x:1300,health:30,maxHealth:100,damage:11}],
};
const prepare = (decision="sabotage", alternate=base) => {
  const escape = decision === "sabotage" ?
    m.prepareBoardingEscapeV2(decks,contact.seed,"charges","stealth",
      alternate.hostileAlertsV2,alternate.exitVitalsV2,
      alternate.survivingHostilesV3,alternate.exitPositionV3) :
    m.prepareBoardingReturnV2(decks,contact.seed,"stealth",
      alternate.hostileAlertsV2,alternate.exitVitalsV2,
      alternate.survivingHostilesV3,alternate.exitPositionV3);
  return m.captureShipBoardingResumeV4(owner,contact,"stealth",decision,alternate,escape);
};

test("recovery checkpoint is an actual running evacuation, not a victory receipt",()=>{
  const p=prepare();
  assert.ok(p);
  assert.equal(p.version,1);
  assert.equal(p.escape.status,"running");
  assert.equal(p.escape.shipSeparation,0);
  assert.equal(p.baseResult.outcome,"captured");
  assert.equal(m.inspectShipBoardingResumeV4(p,owner).status,"valid");
  assert.deepEqual(m.matchingShipBoardingResumeV4(p,owner,contact),p);
  assert.equal(m.resumeMatchesAuthoredRouteV4(p,decks),true);
  assert.equal(m.matchingShipBoardingResumeV4(p,owner,{...contact,tripId:"voyage-v159-5"}),null);
  assert.equal(m.matchingShipBoardingResumeV4(p,owner,{...contact,seed:contact.seed+1}),null);
});

test("missing checkpoint is legacy-compatible; foreign owner and future version cannot load",()=>{
  assert.equal(m.inspectShipBoardingResumeV4(undefined,owner).status,"absent");
  assert.equal(m.inspectShipBoardingResumeV4(null,owner).status,"absent");
  const original=prepare();
  assert.equal(m.inspectShipBoardingResumeV4(original,"wrong-campaign").status,"invalid-save");
  assert.equal(m.inspectShipBoardingResumeV4({...original,version:4},owner).status,"future-version");
  const corrupt={...original,contactId:"../different-hull"};
  assert.equal(m.inspectShipBoardingResumeV4(corrupt,owner).status,"invalid-save");
});

test("the route owner's full live contact is projected onto the checkpoint identity",()=>{
  const original=prepare();
  const liveContact=Array.from({length:100},(_,i)=>m.drawSpaceTravelContactV1(owner,
    `voyage-v159-${i+1}`,"route-oseris-cinder")).find(Boolean);
  assert.ok(liveContact);
  const captured=m.captureShipBoardingResumeV4(owner,liveContact,"stealth",original.decision,base,original.escape);
  assert.ok(captured,"GameClient passes the complete SpaceTravelContact, including presentation fields");
  assert.equal(captured.contactId,liveContact.contactId);
  assert.equal(captured.seed,liveContact.seed);
  assert.equal(Object.hasOwn(captured,"shipName"),false);
  assert.equal(Object.hasOwn(captured,"direction"),false);
});

test("closed hatch without separation or invented docked flag is not a recoverable running victory",()=>{
  const p=prepare();
  const forged=structuredClone(p);
  forged.escape.status="docked";
  assert.equal(m.inspectShipBoardingResumeV4(forged,owner).status,"invalid-save");
  forged.escape.status="running";
  forged.escape.shipSeparation=forged.escape.requiredSeparation+1;
  assert.equal(m.inspectShipBoardingResumeV4(forged,owner).status,"invalid-save");
  const own=structuredClone(p);
  own.escape.hatchSealed=true;
  own.escape.hatchSeconds=own.escape.hatchRequiredSeconds;
  assert.equal(m.inspectShipBoardingResumeV4(own,owner).status,"invalid-save",
    "a locked hatch before actually reaching the airlock cannot be imported");
});

test("real clock, valves, hostile statuses and door progress survive serialized checkpoint",()=>{
  let p=prepare();
  let state=p.escape;
  for(let i=0;i<400&&!state.sabotageArmed;i++)
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true,interact:true,repel:true},.1);
  assert.equal(state.sabotageArmed,true);
  for(let i=0;i<6;i++)state=m.stepBoardingEscapeV2(state,{forward:true},.1);
  p=m.captureShipBoardingResumeV4(owner,contact,"stealth","sabotage",base,state);
  assert.ok(p,"armed but still running route must be restorable");
  const loaded=m.inspectShipBoardingResumeV4(JSON.parse(JSON.stringify(p)),owner);
  assert.equal(loaded.status,"valid");
  assert.equal(loaded.state.escape.sabotageArmed,true);
  assert.ok(loaded.state.escape.secondsLeft<loaded.state.escape.secondsTotal);
  assert.deepEqual(loaded.state.escape.cleared,state.cleared);
  assert.deepEqual(loaded.state.escape.contacts,state.contacts);
  assert.deepEqual(loaded.state.escape.breaches,state.breaches);
  assert.equal(m.resumeMatchesAuthoredRouteV4(loaded.state,decks),true);
});

test("physical route topology cannot be shortened or shifted by a foreign save",()=>{
  const p=prepare();
  const altered=structuredClone(p);
  altered.escape.route[1].label="Fausse coursive";
  assert.equal(m.resumeMatchesAuthoredRouteV4(altered,decks),false);
  altered.escape.route[1].label=p.escape.route[1].label;
  altered.escape.route[1].to-=300;
  assert.equal(m.inspectShipBoardingResumeV4(altered,owner).status,"invalid-save");
});

test("cancelling sabotage saves a real normal extraction; a withdrawal stays unclaimed",()=>{
  const original=prepare();
  const normal=m.cancelBoardingSabotageV3(original.escape);
  const cancelled=m.captureShipBoardingResumeV4(owner,contact,"stealth","leave",base,normal);
  assert.ok(cancelled);
  assert.equal(cancelled.escape.method,"none");
  assert.equal(cancelled.escape.breaches.length,0);
  const withdrawn=m.captureShipBoardingResumeV4(owner,contact,"stealth","withdraw",
    {...base,outcome:"withdrawn"},
    m.prepareBoardingReturnV2(decks,contact.seed,"stealth",base.hostileAlertsV2,
      base.exitVitalsV2,base.survivingHostilesV3,base.exitPositionV3));
  assert.ok(withdrawn);
  assert.equal(withdrawn.baseResult.outcome,"withdrawn");
  assert.equal(m.captureShipBoardingResumeV4(owner,contact,"stealth","claim",
    {...base,outcome:"withdrawn"},normal),null);
});

test("checkpoint cannot rewrite evidence of dead hostiles, invent a future timer or alter owner",()=>{
  const p=prepare();
  const corrupted=structuredClone(p);
  corrupted.escape.contacts[0].status="fabricated-death";
  assert.equal(m.inspectShipBoardingResumeV4(corrupted,owner).status,"invalid-save");
  corrupted.escape.contacts[0].status=p.escape.contacts[0].status;
  corrupted.escape.secondsLeft=corrupted.escape.secondsTotal+300;
  assert.equal(m.inspectShipBoardingResumeV4(corrupted,owner).status,"invalid-save");
  const altered=structuredClone(p);
  altered.baseResult.survivingHostilesV3[0].health=-30;
  assert.equal(m.inspectShipBoardingResumeV4(altered,owner).status,"invalid-save");
});

test("V5 disarm checkpoint survives legacy V4 schema without forging an explosion",()=>{
  let state=prepare().escape;
  for(let i=0;i<700&&!state.sabotageArmed;i++)
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true,interact:true,repel:true},.1);
  assert.equal(state.sabotageArmed,true);
  for(let i=0;i<80&&state.mission==="sabotage";i++)
    state=m.stepBoardingEscapeV2(state,{disarm:true},.1);
  assert.equal(state.reactorDisarmedV5,true);
  const stored=m.captureShipBoardingResumeV4(owner,contact,"stealth","leave",base,state);
  assert.ok(stored,"a physically disarmed running escape remains recoverable");
  const loaded=m.inspectShipBoardingResumeV4(JSON.parse(JSON.stringify(stored)),owner);
  assert.equal(loaded.status,"valid");
  assert.equal(loaded.state.escape.reactorDisarmedV5,true);
  assert.equal(loaded.state.escape.method,"none");
  assert.deepEqual(loaded.state.escape.breaches,state.breaches,
    "a successful manual shutdown does not erase the existing hull breach");
  const forged=structuredClone(stored);
  forged.escape.disarmHoldSecondsV5=0;
  assert.equal(m.inspectShipBoardingResumeV4(forged,owner).status,"invalid-save");
  const reverted=structuredClone(stored);
  reverted.escape.reactorDisarmedV5=false;
  assert.equal(m.inspectShipBoardingResumeV4(reverted,owner).status,"invalid-save");
  const untrue=structuredClone(prepare());
  untrue.escape.reactorDisarmedV5=true;
  assert.equal(m.inspectShipBoardingResumeV4(untrue,owner).status,"invalid-save");
});


test("V5.2 sourced physical hazards survive checkpoint and reject mutated geometry or missing timer",()=>{
  const baseEscape=prepare("leave").escape;
  const hazard={id:"vent-deck-7",kind:"steam-vent",from:1320,to:1400,
    damagePerSecond:30,cycle:null};
  const sourceState={...baseEscape,nativeHazardsV5:[hazard],
    nativeElapsedV5:55,nativeDamageRemainderV5:.5};
  const snap=m.captureShipBoardingResumeV4(owner,contact,"stealth","leave",base,sourceState);
  assert.ok(snap);
  assert.equal(m.inspectShipBoardingResumeV4(JSON.parse(JSON.stringify(snap)),owner).status,"valid");
  const noClock=structuredClone(snap);
  delete noClock.escape.nativeElapsedV5;
  assert.equal(m.inspectShipBoardingResumeV4(noClock,owner).status,"invalid-save");
  const outside=structuredClone(snap);
  outside.escape.nativeHazardsV5[0].to=outside.escape.distance+200;
  assert.equal(m.inspectShipBoardingResumeV4(outside,owner).status,"invalid-save");
  const fakeCycle=structuredClone(snap);
  fakeCycle.escape.nativeHazardsV5[0].cycle={periodSeconds:1,activeSeconds:2,phaseSeconds:0};
  assert.equal(m.inspectShipBoardingResumeV4(fakeCycle,owner).status,"invalid-save");
});


test("V6 a physically observed crew survives V4 checkpoint and cannot be replaced by invented passengers",()=>{
  const crew={runId:"boarding-v6:"+contact.tripId+":"+contact.contactId,
    plan:{version:1,method:"ship",team:"triad",memberIds:["karhek","saketh"]},
    members:[
      {id:"karhek",x:2400,y:560,health:85,maxHealth:100,status:"active",order:"follow"},
      {id:"saketh",x:2300,y:560,health:120,maxHealth:120,status:"active",order:"follow"},
    ],
  };
  const crewBase={...base,boardingCrewWitnessV6:crew};
  const leaving=m.prepareBoardingReturnV2(decks,contact.seed,"stealth",0,crewBase.exitVitalsV2,
    crewBase.survivingHostilesV3,crewBase.exitPositionV3,100,[],0,crew);
  assert.deepEqual(leaving.crewV6.map(x=>x.id),["karhek","saketh"]);
  const snapshot=m.captureShipBoardingResumeV4(owner,contact,"stealth","leave",crewBase,leaving);
  assert.ok(snapshot,"actual campaign crew can be persisted with original geometry");
  assert.equal(m.inspectShipBoardingResumeV4(JSON.parse(JSON.stringify(snapshot)),owner).status,"valid");
  const crewMissing=structuredClone(snapshot);
  delete crewMissing.escape.crewV6;
  assert.equal(m.inspectShipBoardingResumeV4(crewMissing,owner).status,"invalid-save");
  const foreign=structuredClone(snapshot);
  foreign.baseResult.boardingCrewWitnessV6.runId="boarding-v6:voyage-v159-5:epine-ronce-grise";
  assert.equal(m.inspectShipBoardingResumeV4(foreign,owner).status,"invalid-save");
  const created=structuredClone(snapshot);
  created.escape.crewV6[0].id="unknown-replacement";
  assert.equal(m.inspectShipBoardingResumeV4(created,owner).status,"invalid-save");
  const magicallyHealed=structuredClone(snapshot);
  magicallyHealed.escape.crewV6[0].health=100;
  assert.equal(m.inspectShipBoardingResumeV4(magicallyHealed,owner).status,"invalid-save");
  const impossibleHatch=structuredClone(snapshot);
  impossibleHatch.escape.progress=impossibleHatch.escape.distance;
  impossibleHatch.escape.hatchSealed=true;
  impossibleHatch.escape.hatchSeconds=impossibleHatch.escape.hatchRequiredSeconds;
  assert.equal(m.inspectShipBoardingResumeV4(impossibleHatch,owner).status,"invalid-save",
    "never seal a hatch while live teammates remain outside");
});

test("an ongoing escape survives the actual native SaveGame export/import pipeline",async()=>{
  const built=await build({stdin:{
    contents:"export { defaultSave, normalizeSave, exportSave, parseSaveImport } from './app/game/save';",
    resolveDir:root,
  },bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent",
    loader:{".png":"empty",".webp":"empty",".module.css":"empty"}});
  const saves=await import("data:text/javascript;base64,"+
    Buffer.from(built.outputFiles[0].text).toString("base64"));
  const clean=saves.defaultSave(owner);
  const prior=saves.normalizeSave(clean);
  assert.equal(prior.spaceBoardingResumeV4,undefined,
    "old campaigns do not start an invented boarding mission");
  const checkpoint=prepare();
  const withResume=saves.normalizeSave({...clean,spaceBoardingResumeV4:checkpoint});
  assert.ok(withResume.spaceBoardingResumeV4);
  assert.deepEqual(withResume.spaceBoardingResumeV4,checkpoint);
  const imported=saves.parseSaveImport(saves.exportSave(withResume));
  assert.equal(imported.failure,null);
  assert.deepEqual(imported.save.spaceBoardingResumeV4,checkpoint);
  const malformed=saves.parseSaveImport(JSON.stringify({...clean,
    spaceBoardingResumeV4:{...checkpoint,ownerCreatedAt:"foreign"}}));
  assert.equal(malformed.failure,"invalid-save");
  const future=saves.parseSaveImport(JSON.stringify({...clean,
    spaceBoardingResumeV4:{...checkpoint,version:9}}));
  assert.equal(future.failure,"future-version");
  const complete=saves.normalizeSave({...clean,spaceBoardingResumeV4:null});
  assert.equal(complete.spaceBoardingResumeV4,null);
});

const passengerFixtureV12=()=>{
  const shipContact={...contact,shipClassId:"barge-ecorcheuse"};
  const world={width:3100,floorY:624,minY:0,
    platforms:[],climbables:[],hazards:[],
    player:{x:2400,y:504,width:64,height:120,velocityY:0,grounded:true}};
  const captives={version:1,shipClassId:shipContact.shipClassId,actors:[{
    id:"barge-ecorcheuse-captive-01",name:"Captif de la soute",
    species:"offworld-noncombatant",origin:"project-original",
    x:2408,y:530,width:48,height:94,health:60,maxHealth:60,
    velocityX:0,velocityY:0,grounded:true,status:"freed",
  }]};
  const crew={runId:"boarding-v6:"+contact.tripId+":"+contact.contactId,
    plan:{version:1,method:"ship",team:"triad",memberIds:["karhek","saketh"]},
    members:[
      {id:"karhek",x:2432,y:568,health:100,maxHealth:100,status:"active",order:"hold"},
      {id:"saketh",x:2370,y:568,health:120,maxHealth:120,status:"active",order:"hold"},
    ]};
  const original={outcome:"captured",dishonour:0,
    boardingCaptivesWitnessV10:captives,boardingCrewWitnessV6:crew};
  const state=m.prepareBoardingReturnV2(decks,shipContact.seed,"stealth",0,
    undefined,[],{x:2432,worldWidth:3100},100,[],0,crew,world,captives);
  const capture=(escape=state)=>m.captureShipBoardingResumeV4(
    owner,shipContact,"stealth","leave",original,escape);
  return {state,original,capture,shipContact};
};

test("V12 captive checkpoint bodies obey their actual floor and lower world bound",()=>{
  const fixture=passengerFixtureV12(),saved=fixture.capture();
  assert.ok(saved);
  const below=structuredClone(saved);
  below.escape.captivesV10[0].body.y=900;
  assert.equal(m.inspectShipBoardingResumeV4(below,owner).status,"invalid-save",
    "a captive may not recover below the same floor that bounds the hunter");
  const above=structuredClone(saved);
  above.escape.returnWorldV7.minY=100;
  above.escape.captivesV10[0].body.y=-450;
  assert.equal(m.inspectShipBoardingResumeV4(above,owner).status,"invalid-save",
    "the existing 500-unit legacy headroom must be relative to this world's minY");
});

test("V12 captive status and health remain consistent without inventing a death or resurrection",()=>{
  const saved=passengerFixtureV12().capture();
  for(const status of ["downed","dead"]){
    const impossible=structuredClone(saved);
    impossible.baseResult.boardingCaptivesWitnessV10.actors[0].status=status;
    assert.equal(m.inspectShipBoardingResumeV4(impossible,owner).status,"invalid-save",
      "positive health is inconsistent with witnessed "+status);
  }
  const restrained=structuredClone(saved);
  restrained.escape.captivesV10[0].status="restrained";
  restrained.escape.captivesV10[0].health=0;
  assert.equal(m.inspectShipBoardingResumeV4(restrained,owner).status,"invalid-save");
  const newDeath=structuredClone(saved);
  newDeath.escape.captivesV10[0].status="dead";
  newDeath.escape.captivesV10[0].health=0;
  assert.equal(m.inspectShipBoardingResumeV4(newDeath,owner).status,"invalid-save",
    "return damage only establishes incapacity; no death event exists to justify this change");
  const witnessedDeath=structuredClone(newDeath);
  witnessedDeath.baseResult.boardingCaptivesWitnessV10.actors[0].health=0;
  witnessedDeath.baseResult.boardingCaptivesWitnessV10.actors[0].status="dead";
  assert.equal(m.inspectShipBoardingResumeV4(witnessedDeath,owner).status,"valid");
  witnessedDeath.escape.captivesV10[0].status="downed";
  assert.equal(m.inspectShipBoardingResumeV4(witnessedDeath,owner).status,"invalid-save",
    "a witnessed dead person cannot become a carryable casualty on reload");
});

test("V12 one carrying slot is shared across crew and captives, including legacy crew saves",()=>{
  const {state,capture}=passengerFixtureV12();
  state.crewV6[0].health=0;state.crewV6[0].status="downed";
  state.captivesV10[0].health=0;state.captivesV10[0].status="downed";
  const withCrew=m.stepBoardingEscapeV2(state,{carryCrew:true},.1);
  const withCaptive=m.stepBoardingEscapeV2(state,{carryCaptive:true},.1);
  assert.equal(withCrew.crewV6[0].status,"carried");
  assert.equal(withCaptive.captivesV10[0].status,"carried");
  assert.ok(capture(withCrew));assert.ok(capture(withCaptive));
  const both=structuredClone(withCrew);
  both.captivesV10=structuredClone(withCaptive.captivesV10);
  assert.equal(capture(both),null,"valid separate attachments cannot authorize two carried bodies");
  const doubleCrew=capture(withCrew);
  doubleCrew.escape.crewV6[1]={...doubleCrew.escape.crewV6[1],
    health:0,status:"carried",at:doubleCrew.escape.crewV6[0].at,
    physicalBodyV8:structuredClone(doubleCrew.escape.crewV6[0].physicalBodyV8)};
  assert.equal(m.inspectShipBoardingResumeV4(doubleCrew,owner).status,"invalid-save");
  delete doubleCrew.baseResult.boardingCaptivesWitnessV10;
  delete doubleCrew.escape.captivesV10;
  delete doubleCrew.escape.returnWorldV7;
  delete doubleCrew.escape.returnBodyV7;
  delete doubleCrew.escape.returnDamageRemainderV7;
  for(const member of doubleCrew.escape.crewV6){
    delete member.physicalBodyV8;delete member.damageRemainderV8;
  }
  assert.equal(m.inspectShipBoardingResumeV4(doubleCrew,owner).status,"invalid-save");
  doubleCrew.escape.crewV6[1].status="downed";
  assert.equal(m.inspectShipBoardingResumeV4(doubleCrew,owner).status,"valid",
    "a genuine V6 save with one carried companion remains supported");
});

test("V12 carried passengers preserve the actual attachment, not merely a broad proximity radius",()=>{
  const {state,capture}=passengerFixtureV12();
  state.captivesV10[0].health=0;state.captivesV10[0].status="downed";
  const carried=m.stepBoardingEscapeV2(state,{carryCaptive:true},.1);
  const saved=capture(carried);
  assert.ok(saved);
  const falsePosition=structuredClone(saved);
  falsePosition.escape.captivesV10[0].body.x+=60;
  assert.equal(m.inspectShipBoardingResumeV4(falsePosition,owner).status,"invalid-save");
  const falseFloor=structuredClone(saved);
  falseFloor.escape.captivesV10[0].body.y-=80;
  assert.equal(m.inspectShipBoardingResumeV4(falseFloor,owner).status,"invalid-save");
  const falseClimb=structuredClone(saved);
  falseClimb.escape.captivesV10[0].body.climbing=true;
  assert.equal(m.inspectShipBoardingResumeV4(falseClimb,owner).status,"invalid-save");
});

test("V12 autosave movement uses elapsed simulation time, preserving historical sprint and delayed writes",()=>{
  const {state,capture}=passengerFixtureV12();
  state.captivesV10[0].health=0;state.captivesV10[0].status="downed";
  const before=m.stepBoardingEscapeV2(state,{carryCaptive:true},.1);
  let actual=structuredClone(before);
  for(let i=0;i<40;i++)actual=m.stepBoardingEscapeV2(actual,{forward:true,sprint:true},.1);
  assert.ok(capture(actual));
  assert.equal(m.boardingResumePassengersCanAdvanceV12(before,actual),true);
  // V10 allowed a carried captive to travel at the hunter's 365 units/s.
  // Those valid old physical checkpoints must survive a four-second interval.
  const oldSprint=structuredClone(before);
  oldSprint.nativeElapsedV5+=4;
  oldSprint.progress+=1460;
  oldSprint.returnBodyV7.x+=1460;
  oldSprint.captivesV10[0].body.x+=1460;
  assert.ok(capture(oldSprint));
  assert.equal(m.boardingResumePassengersCanAdvanceV12(before,oldSprint),true);
  const instant=structuredClone(oldSprint);
  instant.nativeElapsedV5=before.nativeElapsedV5+.1;
  assert.equal(m.boardingResumePassengersCanAdvanceV12(before,instant),false,
    "the same distance is an impossible teleport when almost no simulation time elapsed");
  const slowWrite=structuredClone(oldSprint);
  slowWrite.nativeElapsedV5=before.nativeElapsedV5+8;
  assert.equal(m.boardingResumePassengersCanAdvanceV12(before,slowWrite),true);
});

test("V12 genuine fast falls and legacy clocks do not lose an otherwise valid checkpoint",()=>{
  const {state,capture}=passengerFixtureV12();
  state.captivesV10[0].body.y=0;
  state.captivesV10[0].body.velocityY=1400;
  state.captivesV10[0].body.grounded=false;
  const before=structuredClone(state);
  let after=state;
  for(let i=0;i<3;i++)after=m.stepBoardingEscapeV2(after,{},.15);
  assert.equal(after.captivesV10[0].body.y,530);
  assert.ok(capture(after));
  assert.equal(m.boardingResumePassengersCanAdvanceV12(before,after),true,
    "the physical fall cap is 1400, not the old 700-units/s envelope");
  const early=structuredClone(before),later=structuredClone(after);
  delete early.nativeElapsedV5;delete later.nativeElapsedV5;
  assert.equal(m.boardingResumePassengersCanAdvanceV12(early,later),true);
  early.nativeElapsedV5=100000;later.nativeElapsedV5=100000;
  assert.equal(m.boardingResumePassengersCanAdvanceV12(early,later),true,
    "the saturated legacy clock cannot measure an interval");
  early.nativeElapsedV5=99999.9;
  assert.equal(m.boardingResumePassengersCanAdvanceV12(early,later),true,
    "an interval that reaches saturation may contain more than its final tenth of a second");
  later.nativeElapsedV5=99999;
  assert.equal(m.boardingResumePassengersCanAdvanceV12(early,later),false);
  const healed=structuredClone(after);healed.captivesV10[0].health+=1;
  assert.equal(m.boardingResumePassengersCanAdvanceV12(before,healed),false);
  const vanished=structuredClone(after);delete vanished.captivesV10;
  assert.equal(m.boardingResumePassengersCanAdvanceV12(before,vanished),false);
});

// Generated by the actual ResolutionV2 producer and ResumeV4 validator from
// 2d324134e4903ad92d9a553eda9cd7355b76c569, bundled in memory with the physical
// helper modules. Recording its output keeps shallow CI independent of history.
const legacyMixedCarryV10=()=>JSON.parse(readFileSync(new URL(
  "fixtures/ship-boarding-v10-mixed-carry.json",import.meta.url),"utf8"));

test("V12 import repairs the old producer's mixed carry without moving, healing or losing an actor",()=>{
  const legacy=legacyMixedCarryV10();
  assert.equal(legacy.escape.crewV6[0].status,"carried");
  assert.equal(legacy.escape.captivesV10[0].status,"carried");
  const original=JSON.stringify(legacy);
  const inspection=m.inspectShipBoardingResumeV4(legacy,legacy.ownerCreatedAt);
  assert.equal(inspection.status,"valid");
  const repaired=inspection.state;
  assert.equal(repaired.escape.crewV6[0].status,"carried");
  assert.equal(repaired.escape.captivesV10[0].status,"downed");
  assert.deepEqual(repaired.baseResult,legacy.baseResult);
  assert.deepEqual(repaired.escape.crewV6,legacy.escape.crewV6);
  assert.deepEqual(repaired.escape.captivesV10[0],{
    ...legacy.escape.captivesV10[0],status:"downed",
    body:{...legacy.escape.captivesV10[0].body,climbing:false},
  },"repair preserves coordinates, velocities, zero health and fractional damage");
  assert.equal(repaired.escape.hatchSealed,false);
  assert.equal(repaired.escape.shipSeparation,0);
  assert.match(repaired.escape.event,/un seul blessé/);
  assert.equal(JSON.stringify(legacy),original,"inspection must not mutate the caller's archive");
  assert.equal(m.inspectShipBoardingResumeV4(repaired,owner).status,"valid");
  const key={tripId:legacy.tripId,contactId:legacy.contactId,routeId:legacy.routeId,
    atLeg:legacy.atLeg,shipClassId:legacy.shipClassId,seed:legacy.seed};
  assert.equal(m.captureShipBoardingResumeV4(owner,key,legacy.approach,legacy.decision,
    legacy.baseResult,legacy.escape),null,"new captures cannot emit the historical defect");
  assert.ok(m.captureShipBoardingResumeV4(owner,key,repaired.approach,repaired.decision,
    repaired.baseResult,repaired.escape));
  for(const damage of [a=>{a.escape.captivesV10[0].body.x+=60;},
    a=>{a.escape.captivesV10[0].health=1;},
    a=>{a.escape.captivesV10[0].id="invented-passenger";}]){
    const invalid=legacyMixedCarryV10();damage(invalid);
    assert.equal(m.inspectShipBoardingResumeV4(invalid,owner).status,"invalid-save",
      "compatibility repair is only permitted after validating the entire original snapshot");
  }
});

test("V12 a campaign with the old mixed-carry checkpoint survives native normalize and import",async()=>{
  const built=await build({stdin:{
    contents:"export { defaultSave, normalizeSave, exportSave, parseSaveImport } from './app/game/save';",
    resolveDir:root,
  },bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent",
    loader:{".png":"empty",".webp":"empty",".module.css":"empty"}});
  const saves=await import("data:text/javascript;base64,"+
    Buffer.from(built.outputFiles[0].text).toString("base64"));
  const clean=saves.defaultSave(owner);
  const campaign={...clean,spaceBoardingResumeV4:legacyMixedCarryV10()};
  const normalized=saves.normalizeSave(campaign);
  assert.ok(normalized.spaceBoardingResumeV4);
  assert.equal(normalized.spaceBoardingResumeV4.escape.captivesV10[0].status,"downed");
  const imported=saves.parseSaveImport(JSON.stringify(campaign));
  assert.equal(imported.failure,null,"repair must preserve access to the whole campaign");
  assert.equal(imported.save.createdAt,clean.createdAt);
  assert.deepEqual(imported.save.profile,saves.normalizeSave(clean).profile);
  assert.deepEqual(imported.save.spaceBoardingResumeV4,normalized.spaceBoardingResumeV4);
  const roundtrip=saves.parseSaveImport(saves.exportSave(imported.save));
  assert.equal(roundtrip.failure,null);
  assert.deepEqual(roundtrip.save.spaceBoardingResumeV4,normalized.spaceBoardingResumeV4);
});
