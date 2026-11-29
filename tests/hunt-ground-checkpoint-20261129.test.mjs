import assert from "node:assert/strict";
import test from "node:test";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {runInNewContext} from "node:vm";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {build} from "esbuild";
import ts from "typescript";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";

/** One local, loaded ground corridor under the second authored canopy route
 * of swamp-hydra. Initial insertion and one donor carcass are declared fixtures.
 * All original enemies, hazards, collisions, objectives and normal health remain.
 * No extraction, complete mission, GameClient storage or hardware qualification. */
const sourceUrl=new URL("../app/game/HuntCanvas.tsx",import.meta.url);
const source=await readFile(sourceUrl,"utf8");
const ast=ts.createSourceFile("HuntCanvas.tsx",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let packHandler;
function visit(node){
 if(ts.isBinaryExpression(node)&&node.left.getText(ast)==="fieldPackActionRefV112.current"&&
   ts.isArrowFunction(node.right)&&node.right.parameters.length===2)packHandler=node.right;
 ts.forEachChild(node,visit);
}
visit(ast);assert.ok(packHandler,"use the actual pause-pack callback");
const decoder=ast.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==="deserializeActiveHuntCheckpoint");
assert.ok(decoder);
const edits=[];
function diagnostic(node){
 if(ts.isReturnStatement(node)&&node.expression?.kind===ts.SyntaxKind.NullKeyword){
  let owner=node.parent;while(owner&&!ts.isIfStatement(owner))owner=owner.parent;
  assert.ok(owner,"each decoder rejection has a guard");
  const clauses=[];
  function split(expression){
   if(ts.isBinaryExpression(expression)&&expression.operatorToken.kind===ts.SyntaxKind.BarBarToken){split(expression.left);split(expression.right);}
   else clauses.push(expression.getText(ast));
  }
  split(owner.expression);
  const checks=clauses.map(expression=>"["+JSON.stringify(expression)+",Boolean("+expression+")]").join(",");
  edits.push({start:node.getStart(ast)-decoder.getStart(ast),end:node.end-decoder.getStart(ast),
   text:"return {rejectedAt:"+ast.getLineAndCharacterOfPosition(node.getStart(ast)).line+",checks:["+checks+"].filter(pair=>pair[1])};"});
 }
 ts.forEachChild(node,diagnostic);
}
diagnostic(decoder);
let diagnosticSource=decoder.getText(ast);
for(const edit of edits.sort((a,b)=>b.start-a.start))diagnosticSource=diagnosticSource.slice(0,edit.start)+edit.text+diagnosticSource.slice(edit.end);
diagnosticSource=diagnosticSource.replace("function deserializeActiveHuntCheckpoint(","function diagnoseGroundCheckpointQa(");
const compiled=await build({stdin:{contents:source.replace("export default function HuntCanvas","function HuntCanvas")+"\n"+[
 "export {makeGameState,makeEnemy,damageEnemy,stepGame,updateHuntRitesV77,riteContextV77,huntFieldLoadV112,snapshot,",
 "captureCheckpoint,serializeActiveHuntCheckpoint,deserializeActiveHuntCheckpoint,restoreCheckpoint};",
 'export {defaultSave} from "./save";export {MISSION_BY_ID} from "./data";',
 'export {startHuntRiteV77} from "./systems/ritesOfHuntV77";',
 'export {DEFAULT_CONTROL_BINDINGS} from "./systems/controlBindings";',
 'export {normalizeHuntAccessibilityV112,rebindHuntGamepadV112} from "./systems/huntAccessibilityV112";',
 'export {default as FieldGuide} from "./HuntFieldGuideV112";',
 "export function groundPackQa(game,mission,action,id){",
 "const setUi=()=>{};const emitPersistence=()=>{};const persistHuntRef={current:null};",
 "const handler="+packHandler.getText(ast)+";handler(action,id);}",
 diagnosticSource+"\\nexport {diagnoseGroundCheckpointQa};",
].join("\n"),resolveDir:fileURLToPath(new URL("../app/game/",import.meta.url)),sourcefile:fileURLToPath(sourceUrl),loader:"tsx"},
 bundle:true,write:false,format:"cjs",platform:"node",jsx:"automatic",loader:{".module.css":"empty"},
 external:["react","react/jsx-runtime","react-dom"],logLevel:"silent"});
const mod={exports:{}};
let seed=0x1120829;
const seededMath=Object.create(Math);
seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
runInNewContext(compiled.outputFiles[0].text,{module:mod,exports:mod.exports,require:createRequire(import.meta.url),
 document:{hidden:false,hasFocus:()=>true},navigator:{getGamepads:()=>[]},TextEncoder,TextDecoder,Math:seededMath});
const api=mod.exports,plain=value=>JSON.parse(JSON.stringify(value));
const report={schemaVersion:1,criterion:"REM112-08",classification:"BOUNDED_NATIVE_GROUND_AND_CHECKPOINT",
 base:"6057558bf639363c909d3c0ea94a5d0efc6553ff",missionId:"swamp-hydra",armorId:"hunter",
 limits:["one local corridor","fixture initial position and donor","no extraction","no GameClient storage","no physical device"],
 executedCommit:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),
 sourceSha256:{huntCanvas:createHash("sha256").update(source).digest("hex"),
  guide:createHash("sha256").update(await readFile(new URL("../app/game/HuntFieldGuideV112.tsx",import.meta.url))).digest("hex"),
  test:createHash("sha256").update(await readFile(fileURLToPath(import.meta.url))).digest("hex")},
 checks:[]};
const save=api.defaultSave("2026-11-29T00:00:00.000Z");
save.inventory.fieldToolIds=["flaying-tool"];
save.loadout.armorId="hunter";
const mission=api.MISSION_BY_ID[report.missionId];
let game=api.makeGameState(mission,save.loadout,save.inventory,"hunter",save.appearance,false,false,7,save.exploration);
const originalEnemies=game.enemies.map(enemy=>enemy.id);
const geometry=plain({platforms:game.world.platforms,hazards:game.world.hazards,climbables:game.world.climbables});
const objectives=plain(mission.objectives);
const rests=game.world.platforms.filter(platform=>platform.id.startsWith("v112-canopy-swamp-hydra-1-"))
 .sort((a,b)=>a.x-b.x);
assert.equal(rests.length,6,"a distinct second authored route must exist; do not silently fall back to the old first-route test");
const start=rests[0].x+rests[0].width/2,end=rests.at(-1).x+rests.at(-1).width/2;
assert.equal(end-start,900);
Object.assign(game.player,{x:start-game.player.width/2,y:game.world.floorY-game.player.height,
 previousY:game.world.floorY-game.player.height,velocityX:0,velocityY:0,grounded:true,climbing:false,
 climbZoneId:null,canopySwing:null});
const donor=api.makeEnemy("ground-recovery-donor","hell-hound-stalker",mission.id,
 game.player.x+game.player.width/2-20,game.world.width,80,10,0,1,1);
Object.assign(donor,{width:40,height:60,y:game.world.floorY-60,scanned:true});
game.enemies.push(donor);api.damageEnemy(game,mission,donor,donor.health,"melee");
for(const action of ["flay","harvest-hide"]){
 const started=api.startHuntRiteV77(game.huntRites,donor.id,action,api.riteContextV77(game));
 assert.equal(started.accepted,true,started.message);game.huntRites=started.state;
 game.riteOperationDamageStart=game.damageTaken;
 for(let tick=0;tick<180&&game.huntRites.operation;tick++){game.elapsed+=.05;api.updateHuntRitesV77(game,.05);}
 assert.equal(game.huntRites.operation,null);
 assert.ok(game.huntRites.completedEventIds.includes(action+":"+donor.id));
}
const cargo=plain(game.huntRites.specimensV112);
assert.equal(cargo.length,1);
const load=plain(api.huntFieldLoadV112(game));
assert.ok(load.ratio>0&&load.ratio<1,"a genuine, admissible nonzero load");
assert.ok(load.massKg<=load.capacityMassKg&&load.volumeUnits<=load.capacityVolumeUnits);
report.admission={start,end,routeIds:rests.map(rest=>rest.id),load,cargo,originalEnemyIds:originalEnemies,
 originalHealth:game.player.health,geometryChanged:false,objectivesChanged:false,
 donor:"one fixture actor, killed/flayed/harvested through production functions"};
const input={keyboardHeld:new Set(),touchHeld:new Set(),gamepadHeld:new Set(),pressed:new Set(),
 previousGamepadButtons:[],activeGamepadIndex:null,gamepadNeedsNeutral:true,gamepadDialogActions:[],pointerScreen:null};
const results=[];
const frame=()=>api.stepGame(game,mission,save.loadout,save.inventory,save.appearance,"hunter",input,1/60,result=>results.push(result));
function cargoIntact(){
 assert.deepEqual(plain(game.huntRites.specimensV112),cargo,"same unique item, source, quality, mass and volume");
 assert.equal(game.huntRites.stashedSpecimensV112?.length??0,0);
 assert.deepEqual(plain(api.huntFieldLoadV112(game)),load);
}
function walk(target){
 input.keyboardHeld.clear();
 for(let tick=0;tick<1800;tick++){
  const distance=target-game.player.x-game.player.width/2;
  input.keyboardHeld.delete("left");input.keyboardHeld.delete("right");
  if(Math.abs(distance)>8)input.keyboardHeld.add(distance>0?"right":"left");
  frame();
  assert.ok(game.player.health>0,"the real corridor must remain survivable in this declared case");
  assert.equal(game.player.climbing,false);assert.equal(game.player.canopySwing,null);
  assert.equal(game.player.aerialBoostUsed,false);
  assert.equal(results.length,0);
  cargoIntact();
  if(Math.abs(distance)<=8&&Math.abs(game.player.velocityX)<8&&game.player.grounded){
   input.keyboardHeld.clear();return;
  }
 }
 assert.fail("native movement did not reach the declared local ground waypoint");
}
test("ground fallback help displays remapped movement and pause without promising transport of deposited cargo",()=>{
 const bindings={...api.DEFAULT_CONTROL_BINDINGS,"hunt.moveLeft":["F5"],"hunt.moveRight":["F6"],"hunt.pause":["F10"]};
 const options=api.rebindHuntGamepadV112(api.normalizeHuntAccessibilityV112(undefined),"pause",3);
 const html=renderToStaticMarkup(createElement(api.FieldGuide,{bindings,gamepadButtons:options.gamepadButtons,
  phase:"tracking",grounded:true,climbing:false,stamina:100,corpseNearby:false,fieldLoad:load}));
 assert.match(html,/Gauche \(F5\) \/ Droite \(F6\)/);
 assert.match(html,/Pause \(F10 \/ Y \/ Triangle\)/);
 assert.match(html,/charge réduit aussi le déplacement et le saut au sol/);
 assert.match(html,/sans déplacer la prise vers l’extraction/);
 assert.match(html,/reprends celles que tu veux rapporter avant l’extraction/);
 report.checks.push("rendered remapped movement, pause and explicit deposit cost");
});
test("a loaded hunter crosses the second marsh ground corridor, pauses and resumes the same checkpoint cargo",async()=>{
 const started=game.elapsed;walk((start+end)/2);
 const beforePause=plain({elapsed:game.elapsed,player:game.player,enemies:game.enemies,objectives:[...game.completedObjectives]});
 input.pressed.add("pause");frame();assert.equal(game.paused,true);assert.equal(game.elapsed,beforePause.elapsed);
 for(let tick=0;tick<120;tick++){input.keyboardHeld.add("right");input.pressed.add("jump");frame();}
 input.keyboardHeld.clear();input.pressed.clear();
 assert.deepEqual(plain({elapsed:game.elapsed,player:game.player,enemies:game.enemies,objectives:[...game.completedObjectives]}),beforePause,
  "pause freezes actual movement, enemies, objectives and time");
 cargoIntact();
 // Use the actual pause-pack callback, then recover the same nearby piece.
 assert.equal(api.snapshot(game,mission).fieldPackV112.canDrop,true);
 api.groundPackQa(game,mission,"drop",cargo[0].id);
 assert.equal(game.huntRites.stashedSpecimensV112.length,1);
 assert.equal(api.huntFieldLoadV112(game).massKg,0);
 api.groundPackQa(game,mission,"take",cargo[0].id);cargoIntact();
 const checkpoint=api.captureCheckpoint(game,"resume");
 const envelope=api.serializeActiveHuntCheckpoint(checkpoint,game.nextCheckpointIndex);
 assert.ok(envelope,"production checksum serializer accepts the real loaded ground state");
 const stored=JSON.stringify(envelope),decoded=api.deserializeActiveHuntCheckpoint(JSON.parse(stored));
 assert.ok(decoded,"JSON storage round trip is valid; "+JSON.stringify(api.diagnoseGroundCheckpointQa(JSON.parse(stored))));
 const beforeResume=plain({x:game.player.x,y:game.player.y,health:game.player.health,elapsed:game.elapsed,enemies:game.enemies});
 game=api.restoreCheckpoint(game,decoded.checkpoint,"resume");
 assert.equal(game.paused,true);
 assert.deepEqual(plain({x:game.player.x,y:game.player.y,health:game.player.health,elapsed:game.elapsed,enemies:game.enemies}),beforeResume);
 cargoIntact();
 assert.deepEqual(plain({platforms:game.world.platforms,hazards:game.world.hazards,climbables:game.world.climbables}),geometry);
 assert.deepEqual(plain(mission.objectives),objectives);
 for(const id of originalEnemies)assert.ok(game.enemies.some(enemy=>enemy.id===id),"no original hostile removed");
 input.pressed.add("pause");frame();assert.equal(game.paused,false);
 walk(end);
 assert.ok(game.elapsed>started+1);
 assert.ok(game.player.health<=report.admission.originalHealth);
 assert.equal(results.length,0);
 report.checks.push("450px live approach, neutral pause, drop/retake, real checksum resume, remaining450px ground crossing");
 report.result={elapsed:game.elapsed,position:{x:game.player.x,y:game.player.y},health:game.player.health,
  cargo:plain(game.huntRites.specimensV112),load:plain(api.huntFieldLoadV112(game)),finishedMission:false};
 const output=process.env.YAUTJA_GROUND_FALLBACK_REPORT;
 if(output){await mkdir(path.dirname(output),{recursive:true});await writeFile(output,JSON.stringify(report,null,2)+"\n");}
 console.log("GROUND_FALLBACK_REPORT:"+JSON.stringify(report));
});
