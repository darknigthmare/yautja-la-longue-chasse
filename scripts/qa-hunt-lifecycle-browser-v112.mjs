#!/usr/bin/env node
/** Mounted HuntCanvas lifecycle and production callback/storage bridge.
 * The fixture supplies encounter admission and Apex prerequisites. It does not
 * represent a played campaign, the entire GameClient, artwork or real devices.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {build,stop} from 'esbuild';
import ts from 'typescript';
import sharp from 'sharp';
import {chromium} from 'playwright-core';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.resolve(root,process.env.YAUTJA_HUNT_LIFECYCLE_OUTPUT??'outputs/qa-hunt-lifecycle-v112');
await fs.mkdir(out,{recursive:true});
const native=createPinnedNativePublicServerV94({root});
const runtimeSourceSha256={};
function extractCallback(ast,name){
 let expression;
 const visit=node=>{if(ts.isFunctionDeclaration(node)&&node.name?.text===name)expression=node;
 else if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.name.text===name){
  assert.ok(node.initializer&&ts.isCallExpression(node.initializer),name);expression=node.initializer.arguments[0];
 }ts.forEachChild(node,visit);};visit(ast);
 assert.ok(expression&&(ts.isArrowFunction(expression)||ts.isFunctionExpression(expression)||ts.isFunctionDeclaration(expression)),name);
 return expression.getText(ast);
}
/** Wall time and fixed-step game time differ on a busy runner. Observe both;
 * never advance the game or accept a receipt without its physical result. */
async function waitForMountedRiteV112({action,corpseId,read,start,
 now=()=>performance.now(),delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))}){
 const budgetMs=45000,stalledMs=5000,startupMs=2000,pollMs=250,maximumSamples=64,epsilon=1e-8;
 // One microsecond only absorbs fixed-step floating-point accumulation and
 // subtraction of native clock readings; it cannot grant even one 1/60s tick.
 const durationToleranceSeconds=1e-6;
 const startedAt=now(),receipt=action+':'+corpseId;
 const diagnostic={action,corpseId,receipt,status:'RUNNING',budgetMs,stalledMs,startupMs,pollMs,durationToleranceSeconds,
  sampleCount:0,trimmedSamples:0,initial:null,firstOperation:null,final:null,samples:[]};
 const fail=reason=>{const error=new Error('Mounted rite '+action+': '+reason);error.riteWaitReason=reason;throw error;};
 const bounded=async(fn,label,limitMs)=>{
  const remaining=Math.min(limitMs,budgetMs-(now()-startedAt));
  if(remaining<=0)fail('wall-budget-exhausted');
  let timer;
  try{return await Promise.race([Promise.resolve().then(fn),new Promise((_,reject)=>{
   timer=setTimeout(()=>{const error=new Error('Mounted rite '+action+': '+label+'-timeout');
    error.riteWaitReason=label+'-timeout';reject(error);},remaining);
  })]);}finally{clearTimeout(timer);}
 };
 const sample=async stage=>{
  const value=await bounded(read,'observation',stalledMs);
  if(!value)fail('runtime-unavailable');
  const observed={...value,stage,wallMs:now()-startedAt};
  diagnostic.sampleCount++;diagnostic.final=observed;
  diagnostic.samples.push(observed);
  if(diagnostic.samples.length>maximumSamples){diagnostic.samples.shift();diagnostic.trimmedSamples++;}
  return observed;
 };
 const guard=observed=>{
  if(!observed.alive||observed.health<=0||['dead','finished'].includes(observed.phase))fail('runtime-ended');
  if(observed.paused)fail('runtime-paused');
  if(!['tracking','target'].includes(observed.phase))fail('phase-changed');
  if(Object.values(observed.inputs??{}).some(held=>held.length>0))fail('input-held');
  if(observed.grounded!==true||observed.climbing===true)fail('physical-support-lost');
  if(!observed.corpse||observed.corpse.id!==corpseId||observed.corpse.erased)fail('physical-source-lost');
  if(!['elapsed','riteElapsed','browserNow'].every(key=>Number.isFinite(observed[key])))fail('invalid-clock');
  if(!Array.isArray(observed.events)||!Array.isArray(observed.harvested))fail('invalid-receipts');
 };
 try{
  if(!['analyze','flay'].includes(action)&&!/^harvest-(hide|tissue|bone|skull)$/.test(action))fail('unsupported-action');
  const initial=await sample('before-click');diagnostic.initial=initial;guard(initial);
  if(initial.operation)fail('operation-already-active');
  if(initial.events.includes(receipt))fail('receipt-already-present');
  const partId=action.startsWith('harvest-')?action.slice('harvest-'.length):null;
  const sourceId=initial.runId+':'+corpseId,specimenId=sourceId+':'+partId;
  const resultPresent=observed=>action==='analyze'?observed.corpse.analyzed===true:
   action==='flay'?observed.corpse.flayed===true:observed.harvested.some(item=>item.id===specimenId);
  if(resultPresent(initial))fail('result-already-present');
  if(!initial.runId||!initial.timing||!['baseSeconds','simulationSeconds'].every(key=>
   Number.isFinite(initial.timing[key])&&initial.timing[key]>0))fail('missing-native-duration');
  await bounded(start,'click',12000);
  const clickedAt=now();
  let previous=initial,seen=false,lastSimulationProgress=clickedAt,lastRiteProgress=clickedAt,lastWorkProgress=clickedAt;
  let previousWork=0,operationIdentity=null;
  for(;;){
   const observed=await sample(seen?'working':'awaiting-start');guard(observed);
   if(observed.wallMs>budgetMs)fail('wall-budget-exhausted');
   if(observed.runId!==initial.runId||observed.corpse.sourceEnemyId!==initial.corpse.sourceEnemyId)fail('source-owner-changed');
   if(observed.health<initial.health)fail('hunter-damaged');
   for(const clock of ['elapsed','riteElapsed','browserNow'])if(observed[clock]+epsilon<previous[clock])fail(clock+'-regressed');
   if(observed.elapsed>previous.elapsed+epsilon)lastSimulationProgress=now();
   if(observed.riteElapsed>previous.riteElapsed+epsilon)lastRiteProgress=now();
   if(!initial.events.every((event,index)=>observed.events[index]===event))fail('receipt-history-changed');
   const count=observed.events.filter(event=>event===receipt).length;
   if(count>1)fail('duplicate-completion-receipt');
   const complete=resultPresent(observed);
   if(count||complete){
    if(count!==1||!complete)fail('result-receipt-mismatch');
    if(observed.operation)fail('completed-operation-still-active');
    if(observed.events.length!==initial.events.length+1)fail('unexpected-completion-receipt');
    if(partId){
     const added=observed.harvested.filter(item=>!initial.harvested.some(before=>before.id===item.id));
     if(added.length!==1||observed.harvested.length!==initial.harvested.length+1||added[0].id!==specimenId||
      added[0].sourceId!==sourceId||added[0].speciesId!==initial.corpse.sourceEnemyId||added[0].partId!==partId||added[0].stage!=='raw'||
       (added[0].methodV281??null)!==(initial.timing.methodV281??null))
      fail('physical-specimen-mismatch');
    }else if(JSON.stringify(observed.harvested)!==JSON.stringify(initial.harvested))fail('unexpected-specimen');
     if(action==='flay'&&(observed.corpse.flayMethodV281??null)!==(initial.timing.methodV281??null))fail('completed-method-mismatch');
    const simulationSeconds=initial.timing.simulationSeconds;
    const remainingSimulationSeconds=seen?
     (initial.timing.baseSeconds-previousWork)*simulationSeconds/initial.timing.baseSeconds:simulationSeconds;
    diagnostic.completionTiming={simulationSeconds,remainingSimulationSeconds,
     elapsedSinceInitial:observed.elapsed-initial.elapsed,ritesSinceInitial:observed.riteElapsed-initial.riteElapsed,
     elapsedSincePrevious:observed.elapsed-previous.elapsed,ritesSincePrevious:observed.riteElapsed-previous.riteElapsed};
    if(['elapsed','riteElapsed'].some(clock=>observed[clock]-initial[clock]+durationToleranceSeconds<simulationSeconds))
     fail('native-duration-not-covered');
    // Idle time before the click/start cannot fund missing work after the last
    // observation. With no operation sample, the whole native duration must
    // fit between the last unfinished observation and this completion.
    if(['elapsed','riteElapsed'].some(clock=>observed[clock]-previous[clock]+durationToleranceSeconds<remainingSimulationSeconds))
     fail('remaining-work-duration-not-covered');
    diagnostic.status='PASS';diagnostic.completedWithoutOperationSample=!seen;return diagnostic;
   }
   if(observed.events.length!==initial.events.length||JSON.stringify(observed.harvested)!==JSON.stringify(initial.harvested))fail('unexpected-reward-before-completion');
   const operation=observed.operation;
   if(operation){
    if(operation.corpseId!==corpseId||operation.action!==action)fail('operation-changed');
    if((operation.methodV281??null)!==(initial.timing.methodV281??null))fail('operation-method-changed');
     const identity=JSON.stringify([operation.corpseId,operation.action,operation.startHealth,operation.supportId,operation.confirmedDishonor,operation.methodV281,operation.techniqueV281]);
    if(seen&&identity!==operationIdentity)fail('operation-changed');
    if(!Number.isFinite(operation.elapsed)||operation.elapsed<0)fail('invalid-work-clock');
    if(seen&&operation.elapsed+epsilon<previousWork)fail('work-clock-regressed');
    if(operation.elapsed+epsilon>=initial.timing.baseSeconds)fail('completion-threshold-without-result');
    if(!seen){seen=true;operationIdentity=identity;diagnostic.firstOperation=observed;lastWorkProgress=now();}
    if(operation.elapsed>previousWork+epsilon)lastWorkProgress=now();
    previousWork=operation.elapsed;
   }else if(seen)fail('operation-cancelled');
   // A missing first sample may be a refused click or an operation cancelled
   // between observations. It is never a successful start and is never retried.
   else if(now()-clickedAt>=startupMs)fail('start-not-observed-or-cancelled-before-observation');
   if(seen){
    if(now()-lastSimulationProgress>=stalledMs)fail('simulation-clock-stalled');
    if(now()-lastRiteProgress>=stalledMs)fail('rite-clock-stalled');
    if(now()-lastWorkProgress>=stalledMs)fail('operation-progress-stalled');
   }
   if(now()-startedAt>=budgetMs)fail('wall-budget-exhausted');
   previous=observed;
   await bounded(()=>delay(Math.min(pollMs,budgetMs-(now()-startedAt))),'poll',stalledMs);
  }
 }catch(error){diagnostic.status='FAIL';diagnostic.reason=error.riteWaitReason??String(error.message??error);
  error.riteWaitV112=diagnostic;throw error;}
 finally{diagnostic.finishedWallMs=now()-startedAt;}
}
function readMountedRiteV112(page,action,corpseId,method){
 return page.evaluate(({action,corpseId,method})=>{
  const runtime=window.__huntLifecycleV112?.runtime;if(!runtime)return null;
  const game=runtime.game,rites=game.huntRites,corpse=rites.corpses.find(body=>body.id===corpseId);
  return {alive:runtime.alive,runId:rites.runId,elapsed:game.elapsed,riteElapsed:rites.elapsed,browserNow:performance.now(),
   phase:game.phase,paused:game.paused,health:game.player.health,grounded:game.player.grounded,climbing:game.player.climbing,
   corpse:corpse?{id:corpse.id,sourceEnemyId:corpse.sourceEnemyId,analyzed:corpse.analyzed,flayed:corpse.flayed,flayMethodV281:corpse.flayMethodV281,erased:corpse.erased}:null,
   operation:rites.operation,timing:runtime.riteTiming(action,corpseId,method),events:rites.completedEventIds,harvested:rites.specimensV112??[],
   inputs:{keyboard:[...runtime.input.keyboardHeld],touch:[...runtime.input.touchHeld],gamepad:[...runtime.input.gamepadHeld]}};
 },{action,corpseId,method});
}
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/hunt-lifecycle-v112.fixture.jsx'],
 bundle:true,write:false,jsx:'automatic',platform:'browser',outfile:'fixture.js',logLevel:'silent',external:['/game/*'],
 plugins:[{name:'actual-mounted-hunt-and-callbacks',setup(builder){
  builder.onResolve({filter:/^hunt-lifecycle-(native|callbacks)-v112$/},args=>({path:args.path,namespace:'v112-lifecycle'}));
  builder.onLoad({filter:/.*/,namespace:'v112-lifecycle'},async args=>{
   const resolveDir=path.join(root,'app/game');
   if(args.path==='hunt-lifecycle-native-v112'){
    let source=await fs.readFile(path.join(resolveDir,'HuntCanvas.tsx'),'utf8');
    runtimeSourceSha256['app/game/HuntCanvas.tsx']=createHash('sha256').update(source).digest('hex');
    const marker='    const fixedStep = 1 / 60;';
    assert.equal(source.split(marker).length,2,'One production lifecycle instrumentation point');
    source=source.replace(marker,'    window.__onHuntLifecycleMountV112?.({get game(){return game;},input,get alive(){return alive;},get assetsReady(){return assetsLoaded;},mission,encounterRun,appearance,\n'+
     '      riteTiming(action,corpseId,method){const corpse=game.huntRites.corpses.find(body=>body.id===corpseId);if(!corpse)return null;\n'+
     '        const options=riteRuntimeOptionsV112(game);return {baseSeconds:riteOperationSecondsV77(action,corpse.sourceEnemyId),\n'+
     '          simulationSeconds:riteOperationSecondsV77(action,corpse.sourceEnemyId,options.toolWorkMultiplier,method),methodV281:method??null,toolCondition:options.toolCondition};}\n'+
     '    });\n'+marker);
    return{loader:'tsx',resolveDir,contents:source+'\nexport const __qaApiV112={makeEnemy,damageEnemy,createDropShipArrival};\n'};
   }
   const source=await fs.readFile(path.join(resolveDir,'GameClient.tsx'),'utf8');
   runtimeSourceSha256['app/game/GameClient.tsx']=createHash('sha256').update(source).digest('hex');
   const callbackAst=ts.createSourceFile('GameClient.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
   const names=['isJsonObject','legacyHuntBiomaskIdentityV2','reconcileMimicryAttemptV276','writeCampaignAfterMimicryV276','reserveIntakeStateChangedV1','trackReserveCaptureWriteV1','persistSocialProgress','performConservationActionV112','completeMission'];
   const declarations=names.map(name=>'const '+name+'='+extractCallback(callbackAst,name)+';').join('\n');
   return{loader:'tsx',resolveDir,contents:
    'import {attachGameClientPlanetaryWriteV1} from "../../tests/helpers/game-client-planetary-write-v1.mjs";\n'+
    'import {applyMissionResult,writeSaveWithStatus,reconcileSaveWrite,normalizeHunterAppearanceV146} from "./save";\n'+
    'import {retainUnchangedSaveReferencesV276} from "./systems/mimicrySaveReferencesV276";\n'+
    'import {huntCargoWasExtractedV1} from "./systems/huntRetreatV1";\n'+
    'import {confirmedMainlineYearV1} from "./systems/galacticChronologyV1";\n'+
    'import {historicalDepartureOnArrivalV1} from "./systems/historicalDepartureV1";\n'+
    'import {temporalDepartureWarningV1,temporalDeparturePreflightBlockV1,temporalHistoricalSaveIntegrityV1,temporalConsentMatchesV1,temporalWarningFingerprintV1} from "./systems/temporalDepartureWarningV1";\n'+
    'import {inspectSpaceRoutesV159} from "./systems/spaceRoutesV159";\n'+
    'import {rescueRankChangeRefusalR1EF} from "./systems/spaceRescuePresenceR1EF";\n'+
    'import {forgeReinforcedFieldToolV1} from "./systems/fieldToolForgeV1";\n'+
    'import {actFieldToolServiceV1} from "./systems/fieldToolServiceV1";\n'+
    'import {fieldToolPostPresenceV2} from "./systems/fieldToolPostAccessV2";\n'+
    'import {loadActiveHuntSave} from "./systems/activeHuntSave";\n'+
    'import {settleCampaignHuntSupportV2} from "./huntSupportCampaignV2";\n'+
    'import {settleCampaignFieldSupplyV3} from "./fieldSupplyCampaignV3";\n'+
    'import {settleCampaignBiomaskV2} from "./biomaskCampaignBridgeV2";\n'+
    'import {hunterBiomaskIdentityV2} from "./systems/biomaskIdentityV2";\n'+
    'import {settlePlayerProstheticsHuntV1} from "./systems/playerProstheticsV1";\n'+
    'import {settleApprenticeTrialV5} from "./systems/apprenticeTrialV5";\n'+
    'import {normalizePlanetInsertionPlan,settleExpeditionOutcome} from "./systems/planetInsertion";\n'+
    'import {isShipId} from "./shipCatalogue";\n'+
    'import {settleClanShipMission,evaluateClanShipAccess} from "./systems/clanShipOperations";\n'+
    'import {settleQueenHuntMissionV163} from "./systems/queenHuntV163";\n'+
    'import {tribunalBlocksChroniclePromotionV147} from "./systems/honorTribunalV147";\n'+
    'import {settleTribunalReparationHuntV147} from "./systems/tribunalReparationHuntV147";\n'+
    'import {getChronicleRank} from "./systems/clanChronicle";\n'+
    'import {settleCompanionResidenceMission} from "./systems/companionResidence";\n'+
    'import {settleApprenticeTrialV5} from "./systems/apprenticeTrialV5";\n'+
    'import {deliverHarvestV112,startConservationV112,workConservationV112,repairFieldToolV112,pauseConservationV112,resumeConservationV112,archiveMountedSpecimenV112} from "./systems/harvestInventoryV112";\n'+
    'export function makeGameClientCallbacksV112(h){\n'+
    'const {saveRef,sessionAliveRef,activeHuntSessionRef,setSave,setScreen,setToast,setSaveFailure,setLastResult,setLastMedicalReturnRunIdV1,clearHuntSession}=h;\n'+
    'const {reserveCapturePendingUpdateRefV1,setReserveCaptureWritePendingV1}=h;\n'+
    'const {planetaryWriteStateRefV1,planetaryWriterOwnsRefV1,planetaryClockRefV1,readPlanetaryClockV1}=attachGameClientPlanetaryWriteV1(h);\n'+
    'const entry={ownerCreatedAt:saveRef.current.createdAt},mimicryWriteAttemptRefV276={current:null};\n'+
    'const screen="trophies",settingsOpen=false,archiveTransferBusy=false,archiveRecoveryIssue=null,campaignSaveBusy=false;\n'+
    'const readFieldToolPostV2=current=>fieldToolPostPresenceV2(current,{site:"remote",selectedShipId:"",observation:null});\n'+
    'const pendingTrophyCommitRef={current:null},pendingTerminalRunRef={current:null},pendingTerminalWriteAttemptRef={current:null},pendingSocialWriteRef={current:null},missionSettlementRef={current:false};\n'+
    'const pendingTemporalProgressionRefV1={current:null},setPendingTemporalProgressionV1=value=>{pendingTemporalProgressionRefV1.current=value;};\n'+
    '// Fixture admits one owned encounter; no whole-GameClient session claim.\n'+
    'const checkHuntSessionForSettlement=()=>sessionAliveRef.current&&activeHuntSessionRef.current!==null,isExplorationMission=()=>false,reconcileHuntWrite=()=>null,explorationWriteFailure=()=>null;\n'+
    'const setPendingHuntResult=value=>{window.__huntLifecycleV112.pendingResult=value;},setHuntResumePayload=()=>{},setHuntRuntimeSave=()=>{},setResumableHunt=()=>{},setLastRewardSummary=()=>{},setSelectedMission=()=>{},playSound=()=>{};\n'+
    declarations+'\nreturn {completeMission,performConservationActionV112,resetSettlement(){missionSettlementRef.current=false;}};\n}'};
  });
 }}]});
await stop(); // The native compiler is no longer needed while Chromium runs the produced bundle.
const js=bundle.outputFiles.find(file=>file.path.endsWith('.js')),css=bundle.outputFiles.find(file=>file.path.endsWith('.css'));assert.ok(js);
const bundleSha256=Object.fromEntries(bundle.outputFiles.map(file=>[path.basename(file.path),createHash('sha256').update(file.contents).digest('hex')]));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chasse V112 : cycle monté</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#101916;color:#e3e9df;font:15px system-ui}main>header,main>#lifecycle-status{padding:12px}h1{font-size:20px}canvas{max-width:100%;height:auto}button:focus-visible{outline:3px solid #ffdd88}button{cursor:pointer}</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
let fallbackRequests=0;
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);}
  else if(req.url==='/fixture.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(js.contents);}
  else if(req.url==='/fixture.css'){res.writeHead(200,{'Content-Type':'text/css'});res.end(css?.contents??'');}
  else if(await native.serve(req,res)) return;
  else{fallbackRequests++;res.writeHead(404);res.end();}
 }catch{res.writeHead(404);res.end();}
});
let browser,page;const results=[],errors=[],captures=[],riteWaits=[];
const scenario=async(name,fn)=>{try{await fn();results.push({name,status:'PASS'});console.log('PASS '+name);}catch(error){
 const observed=await page?.evaluate(()=>({state:window.__huntLifecycleV112?.state?.(),
  buttons:[...document.querySelectorAll('button')].map(button=>({text:button.textContent,disabled:button.disabled})).slice(0,60)})).catch(failure=>({diagnosticFailure:String(failure)}));
 results.push({name,status:'FAIL',error:String(error.stack??error),observed});console.error('FAIL '+name+': '+error.message);
}};
try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const address=server.address();assert.ok(address&&typeof address==='object');
 const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH??process.env.AUDIT_CHROME_EXECUTABLE;
 browser=await chromium.launch(executablePath?{executablePath,args:['--no-sandbox','--disable-dev-shm-usage']}:process.env.AUDIT_CHROME_CHANNEL?{channel:process.env.AUDIT_CHROME_CHANNEL}:{});
 page=await browser.newPage({viewport:{width:1120,height:900}});page.setDefaultTimeout(12000);
 native.observe(page,'http://127.0.0.1:'+address.port);
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:'+address.port+'/',{waitUntil:'domcontentloaded',timeout:60000});await page.bringToFront();
 const state=()=>page.evaluate(()=>window.__huntLifecycleV112.state());
 const performRite=async(action,locator)=>{
  const corpseId=(await state()).corpses[0]?.id;assert.ok(corpseId,'One real corpse is required');
   // Freeze the method chosen by the actual menu before clicking. Operation
   // progress keeps its native base-work units; only simulation duration uses
   // the selected method and current tool condition.
   let method;
   if(action==='flay'||action.startsWith('harvest-')){
    method=await locator.evaluate(control=>{
     const selected=control.closest('[data-hunt-rites-v77]')?.querySelectorAll('[data-rite-method-v281][aria-pressed="true"]');
     return selected?.length===1?selected[0].getAttribute('data-rite-method-v281'):null;
    });
    assert.ok(method==='quick'||method==='careful','One actual menu method must be selected before native work');
   }
   try{riteWaits.push(await waitForMountedRiteV112({action,corpseId,
   read:()=>readMountedRiteV112(page,action,corpseId,method),start:()=>locator.click()}));}
  catch(error){if(error.riteWaitV112)riteWaits.push(error.riteWaitV112);throw error;}
 };
 const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const capture=async name=>{
  await native.ready(page);
  const fullPage=name==='mapped-workshop-phone',viewport=page.viewportSize();
  assert.ok(viewport&&viewport.width>0&&viewport.height>0,'A known native viewport is required');
  const expectedHeight=fullPage?await page.evaluate(()=>Math.max(
   window.innerHeight,document.documentElement.scrollHeight,document.body.scrollHeight,
  )):viewport.height;
  const original=await page.screenshot({animations:'disabled',fullPage});
  // The full screenshot is the native evidence. The separate log preview keeps
  // the existing 100 KB budget; both dimensions are bounded so a tall mobile
  // page cannot exceed it merely because its content has grown. Never replace
  // the native PNG with this reduced, palette-based consultation image.
  const metadata=await sharp(original).metadata();
  assert.ok(metadata.format==='png'&&metadata.width>0&&metadata.height>0&&original.length<=8*1024*1024,'Bounded native PNG capture required');
  assert.equal(metadata.width,viewport.width,'Native capture must preserve the viewport width');
  assert.equal(metadata.height,expectedHeight,'Native capture must preserve the complete requested scene height');
  const nativeFile=name+'-native.png';await fs.writeFile(path.join(out,nativeFile),original);
  let png,previewBounds;
  for(const bounds of [{width:640,height:960},{width:480,height:720},{width:320,height:480},{width:240,height:360}]){
   png=await sharp(original).resize({...bounds,fit:'inside',withoutEnlargement:true})
    .png({palette:true,colours:32,dither:0,compressionLevel:9}).toBuffer();
   previewBounds=bounds;
   if(png.length<=100000)break;
  }
  assert.ok(png&&png.length<=100000,'Bounded inline PNG preview required');
  const preview=await sharp(png).metadata();
  assert.ok(preview.format==='png'&&preview.width>0&&preview.height>0&&
   preview.width<=previewBounds.width&&preview.height<=previewBounds.height,'Preview must fit both declared bounds');
  const previewFile=name+'.png';await fs.writeFile(path.join(out,previewFile),png);
  const record={file:previewFile,bytes:png.length,nativeFile,nativeBytes:original.length,
   nativeWidth:metadata.width,nativeHeight:metadata.height,
   nativeSha256:createHash('sha256').update(original).digest('hex'),
   previewWidth:preview.width,previewHeight:preview.height,previewBounds,
   previewSha256:createHash('sha256').update(png).digest('hex'),
   fullPage,viewportWidth:viewport.width,viewportHeight:viewport.height,
   scope:'Original native PNG retained byte-for-byte with live geometry verified; separate bounded consultation preview only.'};
  captures.push(record);
  const log='V112_LIFECYCLE_CAPTURE_ARTIFACT:'+JSON.stringify(record);
  assert.ok(Buffer.byteLength(log,'utf8')<=100000,'Bounded capture metadata log required');
  console.log(log);
  console.log('V112_LIFECYCLE_CAPTURE_BEGIN:'+name+':'+png.toString('base64')+':V112_LIFECYCLE_CAPTURE_END');
 };
 try{
  await page.waitForFunction(()=>window.__huntLifecycleV112?.runtime&&window.__huntLifecycleV112.state(),null,{timeout:45000});
  // The actual component's briefing is gated by completion of its native image
  // Promise.all. A mounted motor alone does not mean that its controls exist.
  await page.waitForFunction(()=>window.__huntLifecycleV112.runtime.assetsReady===true,null,{timeout:60000});
  await page.getByRole('button',{name:'Commencer la chasse',exact:true}).waitFor();
 }catch(error){
  const observed=await page.evaluate(()=>({
   runtime:!!window.__huntLifecycleV112?.runtime,assetsReady:window.__huntLifecycleV112?.runtime?.assetsReady??null,
   state:window.__huntLifecycleV112?.state?.()??null,
   buttons:[...document.querySelectorAll('button')].map(button=>({text:button.textContent,disabled:button.disabled})).slice(0,40),
  })).catch(failure=>({diagnosticFailure:String(failure)}));
  const failure={runtimeCommit:native.evidence().sourceCommit,runtimeSourceSha256,bundleSha256,observed,browserErrors:errors,nativeAssets:native.evidence()};
  await fs.writeFile(path.join(out,'bootstrap-failure.json'),JSON.stringify(failure,null,2)+'\n');
  console.error('V112_LIFECYCLE_BOOTSTRAP_FAILURE '+JSON.stringify({runtimeCommit:failure.runtimeCommit,observed,browserErrors:errors,diagnostic:'bootstrap-failure.json'}));
  throw error;
 }
 await scenario('mounted briefing owns input and freezes the native simulation until consent',async()=>{
  const before=await state();await page.keyboard.down('ArrowRight');await frame();await page.keyboard.up('ArrowRight');
  const after=await state();assert.equal(after.elapsed,before.elapsed);assert.equal(after.player.x,before.player.x);
  await page.getByRole('button',{name:'Commencer la chasse',exact:true}).click();
  await page.waitForFunction(()=>window.__huntLifecycleV112.state().elapsed>0);
 });
 await scenario('actual window keyboard handlers and rAF move, then release the hunter',async()=>{
  await page.locator('canvas').first().focus();const before=await state();await page.keyboard.down('ArrowRight');
  await page.waitForFunction(x=>window.__huntLifecycleV112.state().player.x>x+12,before.player.x);
  await page.keyboard.up('ArrowRight');await frame();
  assert.deepEqual((await state()).inputs.keyboard,[]);
 });
 await scenario('actual pointer capture controls, release and pointer cancellation clear held touch',async()=>{
  const right=page.getByRole('button',{name:'Aller à droite',exact:true});await right.scrollIntoViewIfNeeded();
  const box=await right.boundingBox();assert.ok(box);const before=await state();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
  await page.waitForFunction(x=>window.__huntLifecycleV112.state().player.x>x+10,before.player.x);
  await page.mouse.up();await frame();assert.deepEqual((await state()).inputs.touch,[]);
  await page.mouse.down();await page.waitForFunction(()=>window.__huntLifecycleV112.state().inputs.touch.includes('right'));
  await right.dispatchEvent('pointercancel',{pointerId:1,pointerType:'mouse'});await frame();assert.deepEqual((await state()).inputs.touch,[]);await page.mouse.up();
 });
 await scenario('mounted polling handles an emulated controller and native disconnection without stale held input',async()=>{
  await page.locator('canvas').first().focus();await frame();const before=await state();
  await page.evaluate(()=>window.__huntLifecycleV112.pad('right',true));
  await page.waitForFunction(x=>window.__huntLifecycleV112.state().player.x>x+10,before.player.x);
  await page.evaluate(()=>window.__huntLifecycleV112.disconnect());
  await page.waitForFunction(()=>window.__huntLifecycleV112.state().paused);
  assert.deepEqual((await state()).inputs.gamepad,[]);
  await page.evaluate(()=>window.__huntLifecycleV112.reconnect());await page.getByRole('button',{name:'Reprendre',exact:true}).click();
  await page.waitForFunction(()=>!window.__huntLifecycleV112.state().paused);
 });
 await scenario('injected blur event reaches the actual listener, pauses, emits its checkpoint callback and clears keyboard state until explicit resume',async()=>{
  await page.locator('canvas').first().focus();await page.keyboard.down('ArrowRight');await frame();
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('ArrowRight');
  const before=await state();assert.equal(before.paused,true);assert.deepEqual(before.inputs.keyboard,[]);
  await frame();const after=await state();assert.equal(after.elapsed,before.elapsed);
  assert.ok(await page.evaluate(()=>window.__huntLifecycleV112.persisted.length>0));
  await page.getByRole('button',{name:'Reprendre',exact:true}).click();
  await page.waitForFunction(()=>!window.__huntLifecycleV112.state().paused);
 });
 await scenario('actual unmount cancels the frame and removes old native listeners',async()=>{
  await page.evaluate(()=>window.__huntLifecycleV112.unmount());await frame();
  const before=await page.evaluate(()=>window.__huntLifecycleV112.oldState());assert.equal(before.alive,false);
  await page.keyboard.down('ArrowRight');await frame();await page.keyboard.up('ArrowRight');
  assert.deepEqual(await page.evaluate(()=>window.__huntLifecycleV112.oldState()),before);
  await page.evaluate(()=>window.__huntLifecycleV112.remount('rites'));
  await page.getByRole('button',{name:'Commencer la chasse',exact:true}).click();
  await page.waitForFunction(()=>window.__huntLifecycleV112.state().elapsed>0);
 });
 await scenario('mounted native menu analyzes, flays and harvests one finite physical source during rAF simulation',async()=>{
  await page.getByRole('button',{name:'Examiner la proie vaincue',exact:true}).click();
  await performRite('analyze',page.locator('[data-rite-action-v112="analyze"]'));
  await performRite('flay',page.locator('[data-rite-action-v112="flay"]'));
  const part=page.locator('[data-rite-action-v112^="harvest-"]:not(:disabled)').first();
  await performRite(await part.getAttribute('data-rite-action-v112'),part);
  const done=await state();assert.equal(done.corpses.length,1);assert.equal(done.harvested.length,1);assert.equal(done.harvested[0].stage,'raw');
  assert.equal(done.events.filter(id=>id.startsWith('flay:')).length,1);assert.equal(done.events.filter(id=>id.startsWith('harvest-')).length,1);
  await page.getByRole('button',{name:'Interrompre le geste',exact:true}).waitFor({state:'hidden'});
  const reopen=page.getByRole('button',{name:'Examiner la proie vaincue',exact:true});
  if(await reopen.count())await reopen.click();
  assert.deepEqual((await state()).harvested,done.harvested,'reopening after the native presentation preserves the exact take');
  await page.locator('[data-rite-action-v112^="harvest-"]:disabled').first().waitFor({state:'visible'});
  await capture('mounted-harvest');
 });
 await scenario('native extraction segment boards through actual input and settles the harvested identity through the unmodified GameClient callback',async()=>{
  const harvested=(await state()).harvested[0];
  await page.evaluate(()=>window.__huntLifecycleV112.prepareExtraction());await page.locator('canvas').first().focus();
  await page.waitForFunction(()=>window.__huntLifecycleV112.state().ship?.phase==='hover',null,{timeout:20000});
  await page.keyboard.press('KeyE');
  await page.waitForFunction(()=>window.__huntLifecycleV112.result()?.outcome==='success',null,{timeout:20000});
  const check=await page.evaluate(()=>({save:window.__huntLifecycleV112.save(),disk:window.__huntLifecycleV112.disk(),result:window.__huntLifecycleV112.result(),clears:window.__huntLifecycleV112.clears}));
  assert.equal(check.clears,1);assert.equal(check.result.specimensV112.length,1);assert.equal(check.result.specimensV112[0].id,harvested.id);
  assert.equal(check.save.inventory.harvestV112.specimens[0].id,harvested.id);assert.equal(check.disk.inventory.harvestV112.specimens[0].id,harvested.id);
  assert.equal(check.save.inventory.harvestV112.toolCondition,90);
  const {missionId,harvestEncounterRunV112:run}=check.result;
  assert.equal(check.disk.missionProgress[missionId].attempts,run+1);
  assert.equal(check.disk.inventory.harvestV112.settledEncounterRuns[missionId],run);
 });
 await scenario('real storage refusal and readback recovery drive the actual station callbacks without double debit',async()=>{
  const before=await page.evaluate(()=>window.__huntLifecycleV112.save().profile.clanMarks);
  await page.evaluate(()=>{window.__huntLifecycleV112.failReadback=true;});
  await page.getByRole('button',{name:/^Nettoyer ·/}).click();await frame();
  assert.equal(await page.evaluate(()=>window.__huntLifecycleV112.save().profile.clanMarks),before);
  await page.getByRole('button',{name:/^Nettoyer ·/}).click();await frame();
  const after=await page.evaluate(()=>window.__huntLifecycleV112.save());assert.equal(after.profile.clanMarks,before-2);assert.equal(after.inventory.harvestV112.jobs.length,1);
  for(let i=0;i<3;i++)await page.getByRole('button',{name:/^Effectuer un geste ·/}).click();
  assert.equal(await page.evaluate(()=>window.__huntLifecycleV112.save().inventory.harvestV112.specimens[0].stage),'cleaned');
 });
 await scenario('native station completes remaining manual phases and survives a fresh document load from production save bytes',async()=>{
  await page.getByRole('button',{name:/^Traiter ·/}).click();
  await page.getByRole('button',{name:/^Effectuer un geste ·/}).click();
  const paid=await page.evaluate(()=>window.__huntLifecycleV112.save().profile.clanMarks);
  await page.getByRole('button',{name:/^Suspendre sans perte ·/}).click();
  const paused=await page.evaluate(()=>window.__huntLifecycleV112.save().inventory.harvestV112.jobs.find(j=>j.status==='paused'));
  assert.equal(paused.unitsDone,1);assert.equal(paused.costPaid,4);
  await page.reload();await page.waitForFunction(()=>window.__huntLifecycleV112?.save);
  assert.deepEqual(await page.evaluate(()=>window.__huntLifecycleV112.save().inventory.harvestV112.jobs.find(j=>j.status==='paused')),paused);
  await page.getByRole('button',{name:/^Reprendre sans frais ·/}).click();
  assert.equal(await page.evaluate(()=>window.__huntLifecycleV112.save().profile.clanMarks),paid);
  for(let i=0;i<3;i++)await page.getByRole('button',{name:/^Effectuer un geste ·/}).click();
  for(const [label,units]of [['Sécher',5],['Monter',3]]){
   await page.getByRole('button',{name:new RegExp('^'+label+' ·')}).click();
   for(let i=0;i<units;i++)await page.getByRole('button',{name:/^Effectuer un geste ·/}).click();
  }
  const before=await page.evaluate(()=>window.__huntLifecycleV112.save());assert.equal(before.inventory.harvestV112.specimens[0].stage,'mounted');
  await capture('mounted-conservation');
  await page.reload();await page.waitForFunction(()=>window.__huntLifecycleV112?.save);
  const after=await page.evaluate(()=>window.__huntLifecycleV112.save());
  assert.deepEqual(after.inventory.harvestV112,before.inventory.harvestV112);assert.equal(after.profile.clanMarks,before.profile.clanMarks);
 });
 await scenario('native workshop remains usable at 390 px and its exit button supports Tab and Enter',async()=>{
  await page.setViewportSize({width:390,height:844});await frame();
  const exit=page.getByRole('button',{name:/^Quitter l.atelier$/});await exit.scrollIntoViewIfNeeded();await exit.focus();
  await page.keyboard.press('Tab');assert.notEqual(await page.evaluate(()=>document.activeElement?.textContent),'Quitter l’atelier');
  await page.keyboard.press('Shift+Tab');assert.match(await page.evaluate(()=>document.activeElement?.textContent??''),/Quitter l.atelier/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true,'No horizontal overflow at 390 px');
  const reserve=page.getByRole('button',{name:/^Ranger en réserve ·/});await reserve.scrollIntoViewIfNeeded();
  const box=await reserve.boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=391);
  const controls=await page.locator('section[aria-labelledby="conservation-v112-title"] button').all();
  assert.ok(controls.length>=3);
  for(const control of controls){
   await control.scrollIntoViewIfNeeded();const rect=await control.boundingBox();
   assert.ok(rect&&rect.height>=44&&rect.x>=0&&rect.x+rect.width<=391,'Every native workshop button has a 44 px target within the viewport');
  }
  await capture('mapped-workshop-phone');await exit.focus();await page.keyboard.press('Enter');await frame();
  assert.equal(await page.evaluate(()=>window.__huntLifecycleV112.menuBacks),1);
  assert.equal(await exit.count(),0);
  await page.evaluate(()=>window.__huntLifecycleV112.workshop());await page.setViewportSize({width:1120,height:900});await frame();
 });
 await scenario('actual menu hook navigates and confirms with standard bindings, then uses saved workshop remaps',async()=>{
  await page.bringToFront();await frame();
  const backBase=await page.evaluate(()=>window.__huntLifecycleV112.menuBacks??0);
  const repair=page.getByRole('button',{name:'Affûter gratuitement',exact:true});await repair.focus();
  const before=await page.evaluate(()=>window.__huntLifecycleV112.save().profile.clanMarks);
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(0,true));
  await page.waitForFunction(()=>window.__huntLifecycleV112.save().inventory.harvestV112.toolCondition===100);
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(0,false));await frame();
  for(let i=0;i<12&&!/Ranger en réserve/.test(await page.evaluate(()=>document.activeElement?.textContent??''));i++){
   await page.evaluate(()=>window.__huntLifecycleV112.pad('down',true));await frame();
   await page.evaluate(()=>window.__huntLifecycleV112.pad('down',false));await frame();
  }
  assert.match(await page.evaluate(()=>document.activeElement?.textContent??''),/Ranger en réserve/);
  const standardBack=await page.evaluate(()=>window.__huntLifecycleV112.save().settings.huntAccessibility.gamepadButtons.interact);
  await page.evaluate(index=>window.__huntLifecycleV112.menuPad(index,true),standardBack);
  await page.waitForFunction(expected=>window.__huntLifecycleV112.menuBacks===expected,backBase+1);
  await page.evaluate(index=>window.__huntLifecycleV112.menuPad(index,false),standardBack);await frame();
  await page.evaluate(()=>{window.__huntLifecycleV112.remapWorkshop();window.__huntLifecycleV112.workshop();});await frame();
  await page.getByRole('button',{name:/^Ranger en réserve ·/}).focus();
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(0,true));await frame();
  assert.equal(await page.evaluate(()=>window.__huntLifecycleV112.save().inventory.harvestV112.archive.length),0);
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(0,false));await frame();
  await page.evaluate(()=>window.__huntLifecycleV112.disconnect());await frame();
  await page.evaluate(()=>{window.__huntLifecycleV112.reconnect();window.__huntLifecycleV112.menuPad(2,true);});await frame();
  assert.equal(await page.evaluate(()=>window.__huntLifecycleV112.save().inventory.harvestV112.archive.length),0,'Held confirm on reconnection needs a neutral frame');
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(2,false));await frame();
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(2,true));
  await page.waitForFunction(()=>window.__huntLifecycleV112.save().inventory.harvestV112.archive.length===1);
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(2,false));await frame();
  assert.equal(await page.evaluate(()=>window.__huntLifecycleV112.save().profile.clanMarks),before);
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(3,true));
  await page.waitForFunction(expected=>window.__huntLifecycleV112.menuBacks===expected,backBase+2);
  await page.evaluate(()=>window.__huntLifecycleV112.menuPad(3,false));await frame();
 });
 try{await native.ready(page);native.assertSuccessful();}catch(error){errors.push(String(error));}
 const report={schemaVersion:1,release:'V112',runtimeSourceSha256,bundleSha256,nativeAssets:native.evidence(),runtimeCommit:native.evidence().sourceCommit,scope:'Mounted HuntCanvas and native rAF/window/pointer/pad lifecycle, injected blur to its real listener, active pointer cancellation and held-confirm reconnect protection; real death, analysis, flay and anatomy observed with bounded wall/game clocks and exact completion receipts; Apex/mission prerequisites seeded solely before actual shuttle segment; exact GameClient callbacks AST-extracted with fixture session admission, real browser save writer/load/reconciliation and mounted conservation panel with actual useMenuGamepad navigation with default and persisted workshop confirm/back remapping; 390 px native panel and keyboard exit. Hunt checkpoint payloads are captured in memory; campaign persistence uses actual browser storage. Entire GameClient, complete campaign, real controller/phone and art remain unqualified.',results,errors,captures,riteWaits,fallbackRequests};
 await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 assert.deepEqual(errors,[]);assert.equal(results.filter(row=>row.status!=='PASS').length,0);assert.equal(results.length,12);
}finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
