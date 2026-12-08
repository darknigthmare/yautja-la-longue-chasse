import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const result = await build({ stdin: {
  contents: `export * from './app/game/systems/shipBoardingResumeV4';
export * from './app/game/systems/shipBoardingResolutionV2';`,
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
  assert.equal(m.inspectShipBoardingResumeV4({...original,version:2},owner).status,"future-version");
  const corrupt={...original,contactId:"../different-hull"};
  assert.equal(m.inspectShipBoardingResumeV4(corrupt,owner).status,"invalid-save");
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
