import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

const gameDir = fileURLToPath(new URL("../app/game/", import.meta.url));
async function bundle(source, sourcefile) {
  const result = await build({
    stdin: {contents: source, resolveDir: gameDir, sourcefile, loader:"tsx"},
    bundle:true, write:false, format:"cjs", platform:"node", jsx:"automatic",
    loader:{".module.css":"empty"}, external:["react","react/jsx-runtime","react-dom"],
    logLevel:"silent",
  });
  const mod={exports:{}};
  runInNewContext(result.outputFiles[0].text,{
    module:mod,exports:mod.exports,require:createRequire(import.meta.url),
    document:{hidden:false,hasFocus:()=>true},navigator:{getGamepads:()=>[]},
  });
  return mod.exports;
}
const domain=await bundle(
  'export * from "./systems/huntPreyIntersectorR4";\n' +
  'export * from "./systems/huntPreyContinuityV1";\n' +
  'export {worldScreensFor,getWorldScreenAtX} from "./worldScreens";',
  fileURLToPath(new URL("../app/game/intersector-qa-r4.tsx",import.meta.url))
);
const plain=v=>JSON.parse(JSON.stringify(v));

test("R4 Vey sector route uses the authored walk edge and a real next sector",()=>{
  const layout=domain.worldScreensFor("jungle-vey");
  const camp=layout.screens.find(s=>s.id==="jungle-camp");
  const clearing=layout.screens.find(s=>s.id==="jungle-arena");
  assert.ok(camp&&clearing);
  assert.equal(camp.endX,clearing.startX);
  const link=layout.connections.find(x=>x.fromScreenId===camp.id&&x.toScreenId===clearing.id);
  assert.ok(link);
  assert.equal(link.mode,"walk");
  const forward=domain.intersectorRouteForPreyR4("jungle-vey",camp.endX-100);
  assert.ok(forward,"Vey can flee from the real camp into its adjacent clearing");
  assert.equal(forward.fromScreenId,"jungle-camp");
  assert.equal(forward.toScreenId,"jungle-arena");
  assert.equal(forward.direction,1);
  assert.equal(forward.connectionId,link.id);
  assert.equal(forward.boundaryX,camp.endX);
  assert.ok(forward.destinationX>clearing.startX+100&&forward.destinationX<clearing.endX-100);
  assert.equal(domain.validIntersectorRouteR4(forward),true);
  const reverse=domain.intersectorRouteForPreyR4("jungle-vey",clearing.startX+130);
  assert.ok(reverse);
  assert.equal(reverse.fromScreenId,"jungle-arena");
  assert.equal(reverse.toScreenId,"jungle-camp");
  assert.equal(reverse.direction,-1);
  assert.ok(reverse.destinationX<camp.endX-100&&reverse.destinationX>camp.startX+100);
  assert.equal(domain.intersectorRouteForPreyR4("ice-cryostalker",camp.endX-100),null,
    "the ice nest's climb/hazard links do not inherit a human walk route");
  assert.equal(domain.intersectorRouteForPreyR4("jungle-vey",100),null);
  const forbidden=domain.stepPreyFlightV1(null,{
    missionId:"ice-cryostalker",enabled:true,damagedAfterContact:true,
    escapeCount:0,healthFraction:.2,x:7000,left:6500,right:7500,speed:200,
    deltaSeconds:.05,routeR4:forward,
  });
  assert.equal(forbidden.state.routeR4,undefined,"Vey's authored route cannot be attached to ice prey");
  assert.equal(domain.preySectorLabelR4("jungle-arena"),clearing.label);
});

test("R4 route validator rejects invented sectors, connection and coordinates",()=>{
  const route=domain.intersectorRouteForPreyR4("jungle-vey",
    domain.worldScreensFor("jungle-vey").screens.find(s=>s.id==="jungle-camp").endX-100);
  const invalid=[
    {...route,destinationX:500}, {...route,boundaryX:500},
    {...route,connectionId:"off-world"}, {...route,toScreenId:"ice-nest"},
    {...route,fromScreenId:"jungle-lisiere"}, {...route,direction:-1},
    {...route,missionId:"ice-cryostalker"}, {...route,version:2},
    {...route,destinationX:Number.NaN},
  ];
  for(const item of invalid)assert.equal(domain.validIntersectorRouteR4(item),false,JSON.stringify(item));
  assert.equal(domain.lastSeenPreyAfterRouteR4(route,route.destinationX-40),null);
  const last=domain.lastSeenPreyAfterRouteR4(route,route.destinationX);
  assert.ok(last);
  assert.equal(last.sectorId,route.toScreenId);
  assert.deepEqual(plain(domain.normalizePreyLastSeenR4(last)),plain(last));
  for(const item of [
    {...last,worldX:600}, {...last,connectionId:"not-a-walk"},
    {...last,sectorId:"jungle-lisiere"}, {...last,version:7},
  ])assert.equal(domain.normalizePreyLastSeenR4(item),null);
});

test("R4 flight crosses an actual authored sector once, on successive real frames",()=>{
  const camp=domain.worldScreensFor("jungle-vey").screens.find(s=>s.id==="jungle-camp");
  const start=camp.endX-230;
  const route=domain.intersectorRouteForPreyR4("jungle-vey",start);
  assert.ok(route);
  const params={missionId:"jungle-vey",enabled:true,damagedAfterContact:true,
    escapeCount:0,healthFraction:.18,x:start,left:start-180,right:start+350,
    speed:180,deltaSeconds:.05,routeR4:route};
  let frame=domain.stepPreyFlightV1(null,params);
  assert.equal(frame.started,true);
  assert.equal(frame.state.phase,"warning");
  assert.ok(domain.validPreyFlightV1(frame.state));
  let x=start,crossings=0,elapsed=0,movingSteps=0;
  while(!frame.escaped&&elapsed<15){
    frame=domain.stepPreyFlightV1(frame.state,{...params,x,routeR4:null});
    assert.ok(Math.abs(frame.moveX)<=25,"no teleport beyond a plausible 50ms step");
    if(frame.moveX!==0)movingSteps++;
    if(frame.crossedSectorR4)crossings++;
    x+=frame.moveX;elapsed+=.05;
    assert.equal(domain.validPreyFlightV1(frame.state),true);
  }
  assert.equal(frame.escaped,true);
  assert.equal(crossings,1);
  assert.ok(movingSteps>12);
  assert.ok(elapsed>3);
  assert.ok(Math.abs(x-route.destinationX)<=.01);
  assert.equal(domain.getWorldScreenAtX("jungle-vey",x).id,route.toScreenId);
  assert.equal(frame.state.enteredSectorR4,true);
  assert.equal(frame.state.routeR4.connectionId,route.connectionId);
});

test("R4 a replayed/forged route cannot create a foreign campaign prey memory",()=>{
  const camp=domain.worldScreensFor("jungle-vey").screens.find(s=>s.id==="jungle-camp");
  const route=domain.intersectorRouteForPreyR4("jungle-vey",camp.endX-110);
  const last=domain.lastSeenPreyAfterRouteR4(route,route.destinationX);
  assert.ok(last);
  const contact={
    targetId:"trophy-vey",sourceAttempt:0,active:false,alive:true,escaped:true,
    health:19,maxHealth:100,x:route.destinationX,
    patrolLeft:route.destinationX-800,patrolRight:route.destinationX+70,
    floorOffset:0,anatomyLoss:20,escapeCount:1,scanned:true,
    observedAt:"2026-12-07T22:10:00.000Z",lastSeenR4:last,
  };
  const fact=domain.preyContinuityFromContactV1(contact);
  assert.ok(fact);
  assert.equal(fact.lastSeenR4.sectorId,"jungle-arena");
  assert.equal(domain.normalizePreyContinuityV1(fact,"trophy-vey",1).lastSeenR4.worldX,route.destinationX);
  assert.equal(domain.normalizePreyContinuityV1(fact,"trophy-cryostalker",1),null);
  assert.equal(domain.preyContinuityFromContactV1({...contact,escaped:false}),null);
  assert.equal(domain.preyContinuityFromContactV1({...contact,x:1000}),null);
  assert.equal(domain.normalizePreyContinuityV1({...fact,lastSeenR4:{...last,worldX:200}},"trophy-vey",1),null);
});

const huntSource=await readFile(new URL("../app/game/HuntCanvas.tsx",import.meta.url),"utf8");
const native=await bundle(
  huntSource.replace("export default function HuntCanvas","function HuntCanvas")+"\n"+
  'export {makeGameState,updateBoss,damageEnemy,playerScan,resultFor,captureCheckpoint,serializeActiveHuntCheckpoint,deserializeActiveHuntCheckpoint};\n'+
  'export {defaultSave,normalizeSave,applyMissionResult} from "./save";\n'+
  'export {MISSION_BY_ID} from "./data";',
  fileURLToPath(new URL("../app/game/HuntCanvas.tsx",import.meta.url))
);

function makeHunt(attempt=0,memory=null){
  const save=native.defaultSave("2026-12-07T21:00:00.000Z");
  const mission=native.MISSION_BY_ID["jungle-vey"];
  const state=native.makeGameState(mission,save.loadout,save.inventory,"hunter",
    save.appearance,false,false,attempt,save.exploration,
    undefined,undefined,undefined,null,memory);
  return {save,mission,state};
}

test("R4 native Vey crosses camp -> clearing, leaves real track marks and retains the destination",()=>{
  const f=makeHunt();
  f.state.phase="target";f.state.boss.active=true;
  f.state.boss.health=f.state.boss.maxHealth*.18;
  f.state.preyReengagedV1=true;
  const startSector=domain.getWorldScreenAtX("jungle-vey",
    f.state.boss.x+f.state.boss.width/2);
  assert.equal(startSector.id,"jungle-camp");
  let previousX=f.state.boss.x,crossings=0,frames=0;
  while(f.state.phase==="target"&&frames++<1100) {
    f.state.elapsed+=.05;
    native.updateBoss(f.state,f.mission,"hunter",.05);
    if(domain.getWorldScreenAtX("jungle-vey",previousX+f.state.boss.width/2).id!==
      domain.getWorldScreenAtX("jungle-vey",f.state.boss.x+f.state.boss.width/2).id) {
      crossings++;
      if(f.state.phase==="target") {
        const midFlight=native.serializeActiveHuntCheckpoint(
          native.captureCheckpoint(f.state,"resume"),0);
        assert.ok(midFlight,"crossing in progress remains saveable");
        assert.ok(native.deserializeActiveHuntCheckpoint(midFlight),
          "crossing in progress resumes without re-generating its route");
      }
    }
    assert.ok(Math.abs(f.state.boss.x-previousX)<28,"the live actor cannot jump sector-to-sector");
    previousX=f.state.boss.x;
  }
  assert.equal(f.state.phase,"extraction");
  assert.equal(f.state.boss.alive,true);
  assert.equal(f.state.boss.active,false);
  assert.equal(f.state.preyEscapeCountV1,1);
  assert.equal(crossings,1);
  assert.ok(f.state.tracks.length>1,"real footsteps are emitted during the physical crossing");
  const route=f.state.preyFlightV1.routeR4;
  assert.equal(route.fromScreenId,"jungle-camp");
  assert.equal(route.toScreenId,"jungle-arena");
  assert.equal(f.state.preyFlightV1.enteredSectorR4,true);
  const snap=native.serializeActiveHuntCheckpoint(native.captureCheckpoint(f.state,"resume"),0);
  assert.ok(snap);
  assert.ok(native.deserializeActiveHuntCheckpoint(snap),
    "the existing save codec recognizes the actual intersector pursuit checkpoint");
  f.state.dropShip.phase="complete";
  const result=native.resultFor(f.state,f.mission,"hunter","abandoned");
  assert.equal(result.outcome,"abandoned");
  assert.equal(result.preyContinuityV1.lastSeenR4.sectorId,"jungle-arena");
  assert.equal(result.preyContinuityV1.lastSeenR4.connectionId,route.connectionId);
  assert.equal(result.trophyClaims.length,0);
  const recorded=native.normalizeSave(JSON.parse(JSON.stringify(
    native.applyMissionResult(f.save,result))));
  const memory=recorded.missionProgress[f.mission.id].preyContinuityV1;
  assert.equal(memory.lastSeenR4.worldX,route.destinationX);
  assert.equal(recorded.missionProgress[f.mission.id].completions,0);
  const next=makeHunt(1,memory);
  assert.equal(next.state.boss.alive,true);
  assert.ok(Math.abs(next.state.boss.x-memory.lastSeenR4.worldX)<1);
  assert.equal(domain.getWorldScreenAtX("jungle-vey",
    next.state.boss.x+next.state.boss.width/2).id,"jungle-arena");
  assert.ok(Math.abs(next.state.boss.health/next.state.boss.maxHealth-memory.healthFraction)<1e-8);
});

test("R4 native a lethal hit during the chase keeps the original trophy rite",()=>{
  const f=makeHunt();f.state.phase="target";f.state.boss.active=true;
  f.state.boss.health=f.state.boss.maxHealth*.17;f.state.preyReengagedV1=true;
  for(let i=0;i<45;i++){f.state.elapsed+=.05;native.updateBoss(f.state,f.mission,"hunter",.05);}
  assert.ok(f.state.preyFlightV1);
  native.damageEnemy(f.state,f.mission,f.state.boss,f.state.boss.health+20,"melee");
  assert.equal(f.state.boss.alive,false);
  assert.equal(f.state.phase,"trophy");
  assert.equal(f.state.preyFlightV1,null);
  assert.equal(f.state.retreatRequestedV1,false);
});


test("R4 native manual repli during the ongoing chase remains a valid resumable checkpoint",()=>{
  const f=makeHunt();
  f.state.phase="target";f.state.boss.active=true;
  f.state.boss.health=f.state.boss.maxHealth*.18;
  f.state.preyReengagedV1=true;
  f.state.elapsed+=.05;
  native.updateBoss(f.state,f.mission,"hunter",.05);
  assert.equal(f.state.preyFlightV1.phase,"warning");
  f.state.retreatRequestedV1=true;
  f.state.phase="extraction";
  f.state.dropShip={phase:"approach",phaseElapsedSeconds:0,totalElapsedSeconds:0};
  const snap=native.serializeActiveHuntCheckpoint(native.captureCheckpoint(f.state,"resume"),0);
  assert.ok(snap);
  assert.ok(native.deserializeActiveHuntCheckpoint(snap),
    "manual extraction can coexist with a still-running prey escape");
});


test("R4 native net stops flight and warning clock until the target is released",()=>{
  const f=makeHunt();f.state.phase="target";f.state.boss.active=true;
  f.state.boss.health=f.state.boss.maxHealth*.18;
  f.state.preyReengagedV1=true;
  f.state.elapsed+=.05;
  native.updateBoss(f.state,f.mission,"hunter",.05);
  assert.equal(f.state.preyFlightV1.phase,"warning");
  const x=f.state.boss.x,clock=f.state.preyFlightV1.elapsedSeconds;
  f.state.boss.restrainedUntil=f.state.elapsed+2;
  for(let i=0;i<20;i++){
    f.state.elapsed+=.05;
    native.updateBoss(f.state,f.mission,"hunter",.05);
  }
  assert.equal(f.state.boss.x,x,"a real restriction stops position changes");
  assert.equal(f.state.preyFlightV1.elapsedSeconds,clock,"the hidden escape clock must also stop");
  f.state.elapsed=f.state.boss.restrainedUntil+.05;
  native.updateBoss(f.state,f.mission,"hunter",.05);
  assert.ok(f.state.preyFlightV1.elapsedSeconds>clock,"the same flight resumes after release");
});


test("R4 a historical marker requires an actual nearby biomask scan, never grants a trophy",()=>{
  const route=domain.intersectorRouteForPreyR4("jungle-vey",6900);
  assert.ok(route);
  const old=domain.lastSeenPreyAfterRouteR4(route,route.destinationX);
  assert.ok(old);
  const point={x:old.worldX+53,y:584};
  const input={
    missionId:"jungle-vey",targetId:"trophy-vey",phase:"target",
    lastSeen:old,targetAlreadyScanned:false,hunter:point,
    bossWidth:106,floorY:624,scanRange:430,elapsedSeconds:25,
  };
  const signature=domain.oldPreyEvidenceScanR4(input);
  assert.ok(signature);
  assert.equal(signature.id,domain.OLD_PREY_EVIDENCE_ID_R4);
  assert.equal(signature.kind,"signature");
  assert.equal(signature.observedAt,25);
  for(const change of [
    {missionId:"ice-cryostalker"}, {targetId:"trophy-other"},
    {phase:"tracking"}, {targetAlreadyScanned:true},
    {hunter:{x:200,y:584}}, {scanRange:0},
    {lastSeen:{...old,worldX:100}}, {elapsedSeconds:-1},
  ]) assert.equal(domain.oldPreyEvidenceScanR4({...input,...change}),null,JSON.stringify(change));
});

test("R4 native historical evidence enters the existing wristcomp once, with zero free honor",()=>{
  const route=domain.intersectorRouteForPreyR4("jungle-vey",6900);
  const last=domain.lastSeenPreyAfterRouteR4(route,route.destinationX);
  const memory=domain.preyContinuityFromContactV1({
    targetId:"trophy-vey",sourceAttempt:0,active:false,alive:true,
    escaped:true,health:19,maxHealth:100,x:route.destinationX,
    patrolLeft:route.destinationX-800,patrolRight:route.destinationX+70,
    floorOffset:0,anatomyLoss:20,escapeCount:1,scanned:true,
    observedAt:"2026-12-07T22:10:00.000Z",lastSeenR4:last,
  });
  const f=makeHunt(1,memory);
  const markerX=last.worldX+f.state.boss.width/2;
  f.state.phase="target";
  f.state.boss.active=false;
  f.state.player.x=markerX-f.state.player.width/2;
  f.state.player.y=f.state.world.floorY-f.state.player.height;
  f.state.player.scanCooldown=0;
  const scans=f.state.scans,honor=f.state.honor,trophies=f.state.regularTrophyDrops.length;
  native.playerScan(f.state,f.mission);
  assert.ok(f.state.wristcomp.journal.some(x=>x.id===domain.OLD_PREY_EVIDENCE_ID_R4),
    "the active hunt really recorded the examined last-known location");
  assert.equal(f.state.scans,scans,"historical evidence is not a new target scan");
  assert.equal(f.state.honor,honor,"a repeat of old evidence awards no honor");
  assert.equal(f.state.regularTrophyDrops.length,trophies,"no artificial trophy");
  f.state.player.scanCooldown=0;
  native.playerScan(f.state,f.mission);
  assert.equal(f.state.wristcomp.journal.filter(x=>x.id===domain.OLD_PREY_EVIDENCE_ID_R4).length,1,
    "the already examined marker cannot be duplicated in the wristcomp");
  const archive=native.serializeActiveHuntCheckpoint(native.captureCheckpoint(f.state,"resume"),1);
  assert.ok(archive);
  assert.ok(native.deserializeActiveHuntCheckpoint(archive),
    "the existing active-hunt codec accepts the historical evidence entry");
});
