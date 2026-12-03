#!/usr/bin/env node
/**
 * Isolated diagnosis of the observed V112 harvest wall-clock timeout.
 * The tracked V113-observed recipe, fixture and product stay byte-identical.
 * All twelve inherited scenarios and assertions run; one harvest wait gets a
 * bounded 60s host budget, recording read-only progress at its original 12s
 * deadline and at completion/failure. This is not a performance qualification.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const sourceCommit=process.env.HUNT_LIFECYCLE_DIAGNOSTIC_SOURCE;
assert.match(sourceCommit??'',/^[a-f0-9]{40}$/,'An immutable diagnostic source must be declared.');
assert.equal(git(['rev-parse','HEAD']),sourceCommit);
assert.equal(git(['rev-parse','HEAD:app']),'b288ee4d1a5a518a14051cedd24914e10f027866');
const pins=[
 {path:'scripts/qa-hunt-lifecycle-browser-v112.mjs',gitBlob:'f98eb4936d33a0cd1183c13e432b8768313ae2cb'},
 {path:'tests/browser/hunt-lifecycle-v112.fixture.jsx',gitBlob:'affe87052cbcedf3bf0446f157a740c5bea411c7'},
];
const hash=raw=>createHash('sha256').update(raw).digest('hex');
async function checkPins(){
 for(const pin of pins){
  assert.equal(git(['rev-parse','HEAD:'+pin.path]),pin.gitBlob);
  const raw=await readFile(path.join(root,pin.path));
  assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),pin.gitBlob);
 }
 git(['diff','--exit-code']);git(['diff','--cached','--exit-code']);
}
await checkPins();
const original=await readFile(path.join(root,pins[0].path),'utf8');
const anchor='  await page.waitForFunction(()=>window.__huntLifecycleV112.state().harvested?.length===1);';
assert.equal(original.split(anchor).length,2,'Exactly one observed harvest wait is adapted.');
const patch="  const harvestStart=await state(),harvestWallStart=Date.now();\n  let harvestWaitSucceeded=false;\n  const observeHarvest=async phase=>{\n   const current=await state().catch(()=>null);\n   const visibility=await page.evaluate(()=>({visible:document.visibilityState==='visible',focused:document.hasFocus()})).catch(()=>null);\n   const allowedPhase=['tracking','target','extraction','dead','finished'];\n   const allowedAction=['analyze','mark','flay','hang','carry','drop','harvest-hide','harvest-tissue','harvest-bone','leave','erase'];\n   const finite=value=>Number.isFinite(value)?value:null;\n   const corpse=current?.corpses?.[0],player=current?.player;\n   console.log('V112_LIFECYCLE_HARVEST_PROGRESS '+JSON.stringify({\n    schema:'yautja.hunt-lifecycle-harvest-progress.v1',sourceCommit:native.evidence().sourceCommit,phase,\n    hostBudgetMs:60000,wallMs:Date.now()-harvestWallStart,simulationDelta:current?finite(current.elapsed-harvestStart.elapsed):null,\n    gamePhase:allowedPhase.includes(current?.phase)?current.phase:null,paused:current?.paused??null,alive:current?.alive??null,\n    operation:current?.operation?{action:allowedAction.includes(current.operation.action)?current.operation.action:null,elapsed:finite(current.operation.elapsed)}:null,\n    corpseCount:current?.corpses?.length??null,analyzed:corpse?.analyzed??null,flayed:corpse?.flayed??null,\n    specimenCount:current?.harvested?.length??null,\n    player:player?{grounded:player.grounded,climbing:player.climbing,health:finite(player.health)}:null,\n    corpseDistance:corpse&&player?finite(Math.hypot(corpse.x-(player.x+player.width/2),corpse.y-(player.y+player.height))):null,\n    inputCounts:current?.inputs?{keyboard:current.inputs.keyboard.length,touch:current.inputs.touch.length,gamepad:current.inputs.gamepad.length}:null,\n    visibility,scope:'Read-only phase, counters and geometry. No save, cookie, storage value, body text, source mutation, pixel substitution or simulation advance.'}));\n  };\n  try{\n   try{\n    await page.waitForFunction(()=>window.__huntLifecycleV112.state().harvested?.length===1,null,{timeout:12000});\n    harvestWaitSucceeded=true;\n   }catch(error){\n    if(error?.name!=='TimeoutError')throw error;\n    await observeHarvest('original-12000ms-deadline');\n    await page.waitForFunction(()=>window.__huntLifecycleV112.state().harvested?.length===1,null,{timeout:Math.max(1,60000-(Date.now()-harvestWallStart))});\n    harvestWaitSucceeded=true;\n   }\n  }finally{\n   await observeHarvest(harvestWaitSucceeded?'completed':'diagnostic-deadline');\n  }";
const diagnostic=original.replace(anchor,patch);
assert.equal(diagnostic.replace(patch,anchor),original,'Every other byte of the twelve-scenario recipe must remain unchanged.');
const temporary=path.join(root,'scripts','.hunt-lifecycle-wall-clock-'+process.pid+'.mjs');
let created=false;
try{
 await writeFile(temporary,diagnostic,{flag:'wx'});created=true;
 console.log('V112_LIFECYCLE_ISOLATED_DIAGNOSTIC '+JSON.stringify({
  schema:'yautja.hunt-lifecycle-isolated-diagnostic.v1',sourceCommit,sourceAppTree:git(['rev-parse','HEAD:app']),
  originalRecipe:pins[0],fixture:pins[1],originalRecipeSha256:hash(original),executedRecipeSha256:hash(diagnostic),
  delta:'One harvest wait: unchanged completion predicate, original 12000ms observation, maximum 60000ms host budget and read-only numeric/enum diagnostics.',
  trackedSourceChanged:false,twelveScenarioAssertionsPreserved:true,performanceQualified:false,
 }));
 const run=spawnSync(process.execPath,[temporary],{cwd:root,env:{...process.env,
  YAUTJA_HUNT_LIFECYCLE_OUTPUT:process.env.YAUTJA_HUNT_LIFECYCLE_OUTPUT??'outputs/qa-hunt-lifecycle-diagnostic-20261203'},
  stdio:'inherit',timeout:12*60*1000});
 if(run.error)throw run.error;
 assert.equal(run.signal,null,'The isolated recipe must finish normally.');
 process.exitCode=run.status??1;
}finally{
 if(created)await unlink(temporary);
 await checkPins();
}
