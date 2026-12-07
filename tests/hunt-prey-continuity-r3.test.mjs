import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

const buildInput = (source, resolveDir, sourcefile) => build({
  stdin: { contents: source, resolveDir, sourcefile, loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" },
  external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const gameDir = fileURLToPath(new URL("../app/game/", import.meta.url));
const standalone = await buildInput('export * from "./systems/huntPreyContinuityV1";',
  gameDir, fileURLToPath(new URL("../app/game/hunt-prey-qa-r3.tsx", import.meta.url)));
const moduleObject = { exports: {} };
const runtime = compiled => {
  const x = { exports: {} };
  runInNewContext(compiled, { module: x, exports: x.exports, require: createRequire(import.meta.url),
    document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
  return x.exports;
};
const domain = runtime(standalone.outputFiles[0].text);
const plain = x => JSON.parse(JSON.stringify(x));
const reference = {
  version: 1, targetId: "jungle-vey:apex", sourceAttempt: 0,
  disposition: "escaped", healthFraction: .16, arenaFraction: 1,
  floorOffset: 0, anatomyLoss: 19, escapeCount: 1, scanned: true,
  observedAt: "2026-12-07T20:01:00.000Z",
};

test("R3 stable target identity survives a new attempt; forged and future records are rejected", () => {
  assert.deepEqual(plain(domain.normalizePreyContinuityV1(reference, reference.targetId, 1)), reference);
  assert.equal(domain.normalizePreyContinuityV1(reference, reference.targetId, 0), null);
  assert.equal(domain.normalizePreyContinuityV1(reference, "ice-cryostalker:apex", 1), null);
  for (const change of [
    { version: 2 }, {sourceAttempt:1}, {sourceAttempt:-1}, {healthFraction:1.9},
    {arenaFraction: -1}, {floorOffset:1500}, {anatomyLoss:101},
    {escapeCount:0}, {scanned:"yes"}, {observedAt:"2026-13-60"},
    {targetId:"alien-target"}, {disposition:"unclaimed",healthFraction:.16},
    {disposition:"wounded",healthFraction:0}
  ]) {
    assert.equal(domain.normalizePreyContinuityV1({...reference,...change},reference.targetId,1),null,JSON.stringify(change));
  }
  assert.equal(domain.normalizePreyContinuityV1(undefined,reference.targetId,3), null,
    "legacy saves do not invent targets");
  assert.equal(domain.preyContinuityEnabledV1("jungle-vey"), true);
  assert.equal(domain.preyContinuityEnabledV1("ice-cryostalker"), true);
  assert.equal(domain.preyContinuityEnabledV1("volcano-bad-blood"), false);
  assert.equal(domain.preyContinuityEnabledV1("ruins-ancient-guardian"), false);
});

test("R3 fleeing is announced and takes real simulation time; only authored species flee", () => {
  const config = {
    missionId:"jungle-vey",enabled:true,damagedAfterContact:true,escapeCount:0,
    healthFraction:.18,x:600,left:100,right:1000,speed:210,deltaSeconds:.05,
  };
  assert.equal(domain.stepPreyFlightV1(null,{...config,missionId:"volcano-bad-blood"}).state,null);
  assert.equal(domain.stepPreyFlightV1(null,{...config,damagedAfterContact:false}).state,null);
  assert.equal(domain.stepPreyFlightV1(null,{...config,escapeCount:2}).state,null);
  let frame=domain.stepPreyFlightV1(null,config);
  assert.equal(frame.started,true);
  assert.equal(frame.escaped,false);
  assert.equal(frame.state.phase,"warning");
  let x=config.x, elapsed=0, warned=0;
  while (!frame.escaped && elapsed<16) {
    frame=domain.stepPreyFlightV1(frame.state,{...config,x});
    if (frame.state.phase==="warning") warned++;
    x+=frame.moveX; elapsed+=config.deltaSeconds;
  }
  assert.equal(frame.escaped,true, "the quarry actually reaches the authored boundary");
  assert.ok(warned>=40, "the hunter receives over 2s of warning");
  assert.equal(x,config.right, "no arbitrary off-screen teleport");
  assert.equal(frame.state.phase,"escaped");
  const next=domain.stepPreyFlightV1(null,{...config,escapeCount:1,healthFraction:.14});
  assert.equal(next.state.phase,"warning", "a second flight requires new real damage below a stricter threshold");
  assert.equal(domain.stepPreyFlightV1(null,{...config,escapeCount:1,healthFraction:.2}).state,null);
});

test("R3 prey contact cannot create a record without real encounter or live wound", () => {
  const contact={
    targetId:reference.targetId,sourceAttempt:0,active:true,alive:true,escaped:false,
    health:20,maxHealth:100,x:300,patrolLeft:100,patrolRight:900,
    floorOffset:90,anatomyLoss:25,escapeCount:0,scanned:true,
    observedAt:reference.observedAt,
  };
  assert.equal(domain.preyContinuityFromContactV1({...contact,active:false}),null);
  assert.equal(domain.preyContinuityFromContactV1({...contact,health:100}),null);
  const wound=domain.preyContinuityFromContactV1(contact);
  assert.equal(wound.disposition,"wounded");
  assert.equal(wound.healthFraction,.2);
  assert.equal(wound.arenaFraction,.25);
  assert.equal(wound.floorOffset,90);
  assert.equal(domain.preyContinuityFromContactV1({...contact,escaped:true,escapeCount:0}),null);
  const fled=domain.preyContinuityFromContactV1({...contact,active:false,escaped:true,escapeCount:1});
  assert.equal(fled.disposition,"escaped");
  assert.equal(domain.preyEncounterPositionV1(fled,100,900),100+.68*800);
  const body=domain.preyContinuityFromContactV1({...contact,alive:false,health:0});
  assert.equal(body.disposition,"unclaimed");
  assert.equal(body.healthFraction,0);
  assert.equal(domain.normalizePreyContinuityV1(body,reference.targetId,1).disposition,"unclaimed");
});

const canvasSource=await readFile(new URL("../app/game/HuntCanvas.tsx",import.meta.url),"utf8");
const nativeBuild=await buildInput(
  canvasSource.replace("export default function HuntCanvas","function HuntCanvas")+"\n"+
  'export {makeGameState,damageEnemy,updateBoss,updateObjectiveFlow,orderHuntRetreatV1,resultFor,restoreCheckpoint,captureCheckpoint,serializeActiveHuntCheckpoint,deserializeActiveHuntCheckpoint};\n'+
  'export {defaultSave,applyMissionResult,normalizeSave} from "./save";\n'+
  'export {MISSION_BY_ID} from "./data";',
  gameDir,fileURLToPath(new URL("../app/game/HuntCanvas.tsx",import.meta.url)));
const game=runtime(nativeBuild.outputFiles[0].text);
function fixture(id="jungle-vey",attempt=0,memory=null){
  const save=game.defaultSave("2026-12-07T20:01:00.000Z");
  const mission=game.MISSION_BY_ID[id];
  const state=game.makeGameState(mission,save.loadout,save.inventory,"hunter",
    save.appearance,false,false,attempt,save.exploration,undefined,undefined,undefined,null,memory);
  return {state,mission,save};
}

test("R3 native wounded target moves and stays wounded after a REAL return and campaign reload",()=>{
  const f=fixture();
  f.state.phase="target";f.state.boss.active=true;
  f.state.boss.health=.4*f.state.boss.maxHealth;
  f.state.boss.x=f.state.boss.patrolLeft+(f.state.boss.patrolRight-f.state.boss.patrolLeft)*.75;
  assert.equal(game.orderHuntRetreatV1(f.state),null);
  assert.equal(f.state.phase,"extraction");
  assert.equal(game.resultFor(f.state,f.mission,"hunter","abandoned").preyContinuityV1,undefined);
  f.state.dropShip.phase="complete";
  const report=plain(game.resultFor(f.state,f.mission,"hunter","abandoned"));
  assert.equal(report.preyContinuityV1.disposition,"wounded");
  assert.equal(report.preyContinuityV1.targetId,f.mission.trophy.id);
  const settled=game.applyMissionResult(f.save,report);
  const again=game.normalizeSave(plain(settled));
  const memory=again.missionProgress[f.mission.id].preyContinuityV1;
  assert.equal(memory.sourceAttempt,0);
  assert.equal(again.missionProgress[f.mission.id].completions,0);
  const next=fixture(f.mission.id,1,memory);
  assert.equal(next.state.boss.alive,true);
  assert.equal(next.state.boss.active,false);
  assert.ok(Math.abs(next.state.boss.health/next.state.boss.maxHealth-.4)<1e-8);
  assert.ok(Math.abs(next.state.boss.x-(f.state.boss.x))<.5);
  assert.equal(next.state.preyEscapeCountV1,0);
  const quick=game.resultFor(f.state,f.mission,"hunter","failed");
  assert.equal(quick.physicalExtractionV1,undefined,"death cannot forge a physical return");
  assert.equal(quick.trophyClaims.length,0,"dead hunter never receives field cargo");
  assert.equal(quick.preyContinuityV1.disposition,"wounded",
    "the target's injury is a world fact even when the hunter fails");
});

test("R3 native target performs a timed escape with no instant victory and remains one target",()=>{
  const f=fixture();
  f.state.phase="target";f.state.boss.active=true;
  f.state.boss.health=.17*f.state.boss.maxHealth;
  f.state.preyReengagedV1=true;
  let frames=0;
  while(f.state.phase==="target"&&frames++<1300) {
    f.state.elapsed+=.05;
    game.updateBoss(f.state,f.mission,"hunter",.05);
  }
  assert.ok(frames<1300,"target must eventually leave the actual patrol corridor");
  assert.equal(f.state.phase,"extraction");
  assert.equal(f.state.boss.alive,true);
  assert.equal(f.state.boss.active,false);
  assert.equal(f.state.preyEscapeCountV1,1);
  assert.equal(f.state.retreatRequestedV1,true);
  assert.equal(f.state.dropShip.phase,"approach");
  const checkpoint=game.captureCheckpoint(f.state,"resume");
  const archive=game.serializeActiveHuntCheckpoint(checkpoint,0);
  assert.ok(archive,"escape phase is checkpointed");
  assert.ok(game.deserializeActiveHuntCheckpoint(archive),"escape can be resumed without a duplicate enemy");
  f.state.dropShip.phase="complete";
  const result=game.resultFor(f.state,f.mission,"hunter","abandoned");
  assert.equal(result.preyContinuityV1.disposition,"escaped");
  assert.equal(result.preyContinuityV1.escapeCount,1);
  assert.equal(result.trophyClaims.length,0);
  const next=game.applyMissionResult(f.save,result);
  assert.equal(next.missionProgress[f.mission.id].completions,0);
  assert.equal(next.missionProgress[f.mission.id].preyContinuityV1.escapeCount,1);
  const returned=fixture(f.mission.id,1,plain(next.missionProgress[f.mission.id].preyContinuityV1));
  assert.equal(returned.state.boss.alive,true);
  assert.ok(returned.state.boss.health < returned.state.boss.maxHealth);
  assert.equal(returned.state.preyEscapeCountV1,1);
  assert.equal(returned.state.preyReengagedV1,false,
    "old wounds alone cannot immediately re-trigger another scripted flight");
});

test("R3 native unclaimed Apex remains dead on next attempt and does not die twice",()=>{
  const f=fixture();
  f.state.boss.active=true;f.state.boss.alive=false;f.state.boss.health=0;
  f.state.boss.riteIntegrityLossV112=24;
  f.state.phase="trophy";
  assert.equal(game.orderHuntRetreatV1(f.state),null);
  f.state.dropShip.phase="complete";
  const report=game.resultFor(f.state,f.mission,"hunter","abandoned");
  assert.equal(report.preyContinuityV1.disposition,"unclaimed");
  const memory=plain(game.applyMissionResult(f.save,report).missionProgress[f.mission.id].preyContinuityV1);
  const next=fixture(f.mission.id,1,memory);
  assert.equal(next.state.boss.alive,false,"corpse never resurrects on unfinished return");
  assert.equal(next.state.boss.health,0);
  assert.equal(next.state.boss.riteIntegrityLossV112,24);
  assert.equal(next.state.boss.active,false);
  next.state.phase="target";
  for(const node of next.state.recoveryNodes)node.recovered=true;
  for(const objective of next.mission.objectives)
    if(objective.kind==="recover"||objective.kind==="hunt")next.state.completedObjectives.add(objective.id);
  next.state.enemies=[];
  game.updateObjectiveFlow(next.state,next.mission,"hunter");
  assert.equal(next.state.phase,"trophy");
  assert.equal(next.state.boss.active,true);
  assert.equal(next.state.boss.alive,false);
  assert.ok(next.state.completedObjectives.has(next.mission.objectives.find(x=>x.kind==="boss").id));
});


test("R3 lethal interception cancels a real flight and retains the trophy rite", () => {
  const f=fixture();
  f.state.phase="target"; f.state.boss.active=true;
  f.state.boss.health=.18*f.state.boss.maxHealth;
  f.state.preyReengagedV1=true;
  game.updateBoss(f.state,f.mission,"hunter",.05);
  assert.equal(f.state.preyFlightV1.phase,"warning");
  game.damageEnemy(f.state,f.mission,f.state.boss,f.state.boss.health+20,"melee");
  assert.equal(f.state.boss.alive,false);
  assert.equal(f.state.phase,"trophy");
  assert.equal(f.state.preyFlightV1,null);
  assert.equal(f.state.retreatRequestedV1,false);
  assert.equal(f.state.dropShip,null);
});

test("R3 never overwrites cinematic boss identities with an unreviewed continuity record", () => {
  const f=fixture("volcano-bad-blood");
  f.state.phase="target"; f.state.boss.active=true;
  f.state.boss.health=.17*f.state.boss.maxHealth;
  assert.equal(game.orderHuntRetreatV1(f.state),null);
  f.state.dropShip.phase="complete";
  assert.equal(game.resultFor(f.state,f.mission,"hunter","abandoned").preyContinuityV1,undefined);
});


test("R3 an Apex killed before extraction remains a corpse after failure, with zero cargo",()=>{
  const f=fixture();
  f.state.phase="trophy"; f.state.boss.active=true;
  f.state.boss.alive=false; f.state.boss.health=0;
  f.state.boss.riteIntegrityLossV112=31;
  const report=game.resultFor(f.state,f.mission,"hunter","failed");
  assert.equal(report.outcome,"failed");
  assert.equal(report.preyContinuityV1.disposition,"unclaimed");
  assert.equal(report.trophyClaims.length,0);
  assert.equal(report.physicalExtractionV1,undefined);
  const next=game.applyMissionResult(f.save,report);
  assert.equal(next.missionProgress[f.mission.id].completions,0);
  const saved=game.normalizeSave(plain(next));
  const resumed=fixture(f.mission.id,1,plain(saved.missionProgress[f.mission.id].preyContinuityV1));
  assert.equal(resumed.state.boss.alive,false,"real death cannot respawn a living target");
  assert.equal(resumed.state.boss.health,0);
  assert.equal(resumed.state.boss.riteIntegrityLossV112,31);
  assert.equal(saved.trophies.length,f.save.trophies.length,"death never grants an uncollected trophy");
});
