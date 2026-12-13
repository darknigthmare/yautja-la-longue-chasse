import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";
import vm from "node:vm";
import ts from "typescript";
import {build} from "esbuild";
import {Linter} from "eslint";
const compiled=await build({stdin:{contents:`export * from "./app/game/save";export * from "./app/game/systems/harvestInventoryV112";export {huntCargoWasExtractedV1} from "./app/game/systems/huntRetreatV1";
export * from "./app/game/systems/mimicrySaveReferencesV276";
export {forgeReinforcedFieldToolV1} from "./app/game/systems/fieldToolForgeV1";
export {actFieldToolServiceV1} from "./app/game/systems/fieldToolServiceV1";
export {fieldToolPostPresenceV2} from "./app/game/systems/fieldToolPostAccessV2";
export {prepareHomeworldFieldToolPostV2} from "./tests/helpers/field-tool-post-v2";
export {confirmedMainlineYearV1} from "./app/game/systems/galacticChronologyV1";
export {historicalDepartureOnArrivalV1} from "./app/game/systems/historicalDepartureV1";
export {temporalDepartureWarningV1,temporalDeparturePreflightBlockV1,temporalHistoricalSaveIntegrityV1,temporalConsentMatchesV1,temporalWarningFingerprintV1} from "./app/game/systems/temporalDepartureWarningV1";
export {inspectSpaceRoutesV159} from "./app/game/systems/spaceRoutesV159";`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const api=await import("data:text/javascript;base64,"+Buffer.from(compiled.outputFiles[0].text).toString("base64"));
const source=await readFile(new URL("../app/game/GameClient.tsx",import.meta.url),"utf8");
const ast=ts.createSourceFile("GameClient.tsx",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function callback(name,bindings) {
  attachGameClientPlanetaryWriteV1(bindings);

  let declaration;
  function visit(node){if((ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.name.text===name)||
    (ts.isFunctionDeclaration(node)&&node.name?.text===name))declaration=node;ts.forEachChild(node,visit);}
  visit(ast);assert.ok(declaration,name);
  const expression=ts.isFunctionDeclaration(declaration)?declaration:
    (assert.ok(ts.isCallExpression(declaration.initializer),name),declaration.initializer.arguments[0]);
  assert.ok(ts.isArrowFunction(expression)||ts.isFunctionExpression(expression)||ts.isFunctionDeclaration(expression));
  const compiled=ts.transpileModule("("+expression.getText(ast)+")",{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
  return vm.runInNewContext(compiled.outputText,bindings);
}
const specimen={id:"jungle-vey:0:prey:hide",sourceId:"jungle-vey:0:prey",speciesId:"rifle-soldier",partId:"hide",
  label:"Peau préparée",quality:80,massKg:3,volumeUnits:2,stage:"raw"};

test("the lifecycle browser harness binds its real callbacks and persists extraction before admitting workshop work",async t=>{
  // Exercise the harness's actual virtual module, including its imports, without
  // starting Chromium or replacing a production settlement dependency with a stub.
  const harnessSource=await readFile(new URL("../scripts/qa-hunt-lifecycle-browser-v112.mjs",import.meta.url),"utf8");
  const harnessAst=ts.createSourceFile("qa-hunt-lifecycle-browser-v112.mjs",harnessSource,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  let extractor;const loaders=[];
  function visit(node){
    if(ts.isFunctionDeclaration(node)&&node.name?.text==="extractCallback")extractor=node;
    if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.name.text==="onLoad")loaders.push(node.arguments[1]);
    ts.forEachChild(node,visit);
  }
  visit(harnessAst);assert.ok(extractor);assert.equal(loaders.length,1);
  const root=fileURLToPath(new URL("../",import.meta.url));
  const runtimeSourceSha256={};
  const load=vm.runInNewContext(`(()=>{${extractor.getText(harnessAst)};return ${loaders[0].getText(harnessAst)};})()`,
    {assert,ts,path,root,fs:{readFile},createHash,runtimeSourceSha256});
  const generated=await load({path:"hunt-lifecycle-callbacks-v112"});
  assert.equal(runtimeSourceSha256["app/game/GameClient.tsx"],createHash("sha256").update(source).digest("hex"),
    "The harness diagnostic fingerprints the actual GameClient source it extracts");
  const javascript=ts.transpileModule(generated.contents,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  const diagnostics=new Linter().verify(javascript,{languageOptions:{ecmaVersion:2022,sourceType:"module",globals:{window:"readonly",structuredClone:"readonly"}},rules:{"no-undef":"error"}});
  assert.deepEqual(diagnostics.map(item=>item.message),[],"Every runtime identifier in the extracted callbacks must have a harness binding");
  const compiled=await build({stdin:{...generated,contents:generated.contents+
    '\nexport {defaultSave,replaceSaveWithStatus,loadSaveWithStatus,SAVE_STORAGE_KEY} from "./save";\n'+
    'export {MISSION_BY_ID} from "./data";'},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
  const runtime=await import("data:text/javascript;base64,"+Buffer.from(compiled.outputFiles[0].text).toString("base64"));
  const previousWindow=Object.getOwnPropertyDescriptor(globalThis,"window"),bytes=new Map();
  const storage={getItem:key=>bytes.get(key)??null,setItem:(key,value)=>bytes.set(key,value),removeItem:key=>bytes.delete(key)};
  Object.defineProperty(globalThis,"window",{configurable:true,value:{localStorage:storage,__huntLifecycleV112:{}}});
  t.after(()=>{if(previousWindow)Object.defineProperty(globalThis,"window",previousWindow);else delete globalThis.window;});
  const initial=runtime.defaultSave("2026-11-08T00:00:00.000Z");
  initial.profile.clanMarks=100;initial.inventory.fieldToolIds=["flaying-tool"];
  const written=runtime.replaceSaveWithStatus(initial);assert.equal(written.persisted,true);
  const saveRef={current:written.save},observed={clears:0,toasts:[],captureWritePending:false};
  const reserveCapturePendingUpdateRefV1={current:null};
  const mission=runtime.MISSION_BY_ID["jungle-vey"];
  const encounterRun=saveRef.current.missionProgress[mission.id].attempts;
  const activeHuntSessionRef={current:{
    runId:"v112-conservation-run",missionId:mission.id,encounterRun,ownerSaveCreatedAt:saveRef.current.createdAt,configuration:{},sequence:0,
  }};
  const callbacks=runtime.makeGameClientCallbacksV112({saveRef,sessionAliveRef:{current:true},activeHuntSessionRef,
    reserveCapturePendingUpdateRefV1,setReserveCaptureWritePendingV1:value=>{observed.captureWritePending=value;},
    setSave:value=>{saveRef.current=value;},setScreen:value=>{observed.screen=value;},setToast:value=>observed.toasts.push(value),
    setSaveFailure:value=>{observed.failure=value;},setLastResult:value=>{observed.result=value;},
    setLastMedicalReturnRunIdV1:value=>{observed.lastMedicalReturnRunIdV1=value;},
    clearHuntSession:()=>{observed.clears++;activeHuntSessionRef.current=null;}});
  const result={missionId:mission.id,difficultyId:"hunter",outcome:"success",score:80,kills:1,scans:1,elapsedSeconds:60,
    completedObjectiveIds:mission.objectives.map(objective=>objective.id),honorEvents:[],trophyQuality:"worthy",secondWindUsed:false,
    trophyClaims:[{id:mission.id+":v112-conservation-apex",definitionId:mission.trophy.id,targetName:mission.targetName,
      targetKind:mission.targetKind,partId:mission.trophy.partId,condition:"intact",quality:"worthy"}],
    completedAt:"2026-11-08T00:01:00.000Z",specimensV112:[specimen],
    toolUseIdsV112:["jungle-vey:0:flay:prey","jungle-vey:0:harvest-hide:prey"],harvestEncounterRunV112:encounterRun};
  callbacks.completeMission(result);
  assert.equal(observed.clears,1);assert.equal(observed.screen,"debrief");assert.equal(observed.failure,null);
  assert.equal(observed.result,result);assert.deepEqual(observed.toasts,[]);
  assert.equal(activeHuntSessionRef.current,null);
  assert.equal(saveRef.current.missionProgress[mission.id].attempts,encounterRun+1);
  assert.equal(saveRef.current.inventory.harvestV112.settledEncounterRuns[mission.id],encounterRun);
  assert.equal(saveRef.current.inventory.harvestV112.specimens[0].id,specimen.id);
  assert.equal(saveRef.current.inventory.harvestV112.toolCondition,90);
  assert.deepEqual(runtime.loadSaveWithStatus().save.inventory.harvestV112,saveRef.current.inventory.harvestV112);
  const committed=storage.getItem(runtime.SAVE_STORAGE_KEY),marks=saveRef.current.profile.clanMarks;
  callbacks.completeMission(result);assert.equal(observed.clears,1);assert.equal(storage.getItem(runtime.SAVE_STORAGE_KEY),committed);
  assert.equal(callbacks.performConservationActionV112("start",specimen.id).ok,true);
  assert.equal(reserveCapturePendingUpdateRefV1.current,null);assert.equal(observed.captureWritePending,false);
  assert.equal(saveRef.current.profile.clanMarks,marks-2);assert.equal(saveRef.current.inventory.harvestV112.jobs.length,1);
  assert.equal(callbacks.performConservationActionV112("start",specimen.id).ok,false);
  const reloaded=runtime.loadSaveWithStatus();assert.equal(reloaded.loaded,true);
  assert.equal(reloaded.save.profile.clanMarks,marks-2);assert.equal(reloaded.save.inventory.harvestV112.jobs.length,1);
});

function harness(confirm=true){
  const base=api.prepareHomeworldFieldToolPostV2(api.defaultSave("2026-10-28T00:00:00.000Z"),"market-armory");base.profile.clanMarks=100;base.inventory.fieldToolIds=["flaying-tool"];
  base.inventory.harvestV112.specimens=[{...specimen}];
  const saveRef={current:base},updates=[];
  const bindings={...api,saveRef,entry:{ownerCreatedAt:base.createdAt},activeHuntSessionRef:{current:null},loadActiveHuntSave:()=>({save:null,failure:null}),screen:"trophies",settingsOpen:false,archiveTransferBusy:false,archiveRecoveryIssue:null,campaignSaveBusy:false,
    persistSocialProgress(update){updates.push(update);if(!confirm)return false;saveRef.current={...saveRef.current,...update};return true;}};
  bindings.readFieldToolPostV2=current=>api.fieldToolPostPresenceV2(current,{
    site:bindings.screen==="armory"?"homeworld":"remote",selectedShipId:"",observation:null});
  const handler=callback("performConservationActionV112",bindings);
  return {handler,bindings,saveRef,updates,base};
}
test("the actual station callback reports no success and changes no campaign after refused storage acknowledgement",()=>{
  const h=harness(false),r=h.handler("start",specimen.id);
  assert.equal(r.ok,false);assert.match(r.message,/non confirmé/);assert.equal(h.saveRef.current,h.base);
  assert.equal(h.saveRef.current.profile.clanMarks,100);assert.equal(h.saveRef.current.inventory.harvestV112.jobs.length,0);
  assert.equal(h.updates.length,1);assert.equal(h.updates[0].profile.clanMarks,98);
  assert.equal(h.updates[0].inventory.harvestV112.jobs.length,1);
});
test("the same pre-render callback uses the updated authoritative ref and cannot pay twice",()=>{
  const h=harness(),fn=h.handler;
  assert.equal(fn("start",specimen.id).ok,true);assert.equal(fn("start",specimen.id).ok,false);
  assert.equal(h.updates.length,1);assert.equal(h.saveRef.current.profile.clanMarks,98);
  const job=h.saveRef.current.inventory.harvestV112.jobs[0];
  for(let i=0;i<3;i++)assert.equal(fn("work",job.id).ok,true);
  assert.equal(fn("work",job.id).ok,false);assert.equal(h.saveRef.current.profile.clanMarks,98);
  assert.equal(h.saveRef.current.inventory.harvestV112.specimens[0].stage,"cleaned");
});
test("hidden, suspended or busy stations refuse every action before persistence",()=>{
  for(const [key,value]of [["settingsOpen",true],["archiveTransferBusy",true],["archiveRecoveryIssue","blocked"],["campaignSaveBusy",true],["screen","mission"]]){
    const h=harness();h.bindings[key]=value;
    const fn=callback("performConservationActionV112",h.bindings),r=fn("start",specimen.id);
    assert.equal(r.ok,false);assert.equal(h.updates.length,0);assert.equal(h.saveRef.current,h.base);
  }
});
test("tool repair is acknowledged with the same inventory write and preserves its immutable usage watermark",()=>{
  const h=harness();h.base.inventory.harvestV112.toolCondition=5;h.base.inventory.harvestV112.settledEncounterRuns={"jungle-vey":4};
  const r=h.handler("repair","flaying-tool");assert.equal(r.ok,true);
  assert.equal(h.saveRef.current.inventory.harvestV112.toolCondition,100);
  assert.deepEqual(h.saveRef.current.inventory.harvestV112.settledEncounterRuns,{"jungle-vey":4});
  assert.equal(h.saveRef.current.profile.clanMarks,100);assert.equal(h.handler("repair","flaying-tool").ok,false);
});
test("terminal delivery preflight retains an incompatible result without retiring the active hunt or writing campaign rewards",()=>{
  const s=api.defaultSave(),saveRef={current:s},pending=[],toasts=[];
  let writes=0,clears=0;
  const bindings={...api,saveRef,entry:{ownerCreatedAt:s.createdAt},mimicryWriteAttemptRefV276:{current:null},pendingTrophyCommitRef:{current:null},pendingSocialWriteRef:{current:null},sessionAliveRef:{current:true},missionSettlementRef:{current:false},
    checkHuntSessionForSettlement:()=>true,activeHuntSessionRef:{current:{runId:"live"}},
    deliverHarvestV112:api.deliverHarvestV112,huntCargoWasExtractedV1:api.huntCargoWasExtractedV1,setPendingHuntResult:x=>pending.push(x),setToast:x=>toasts.push(x),
    writeSaveWithStatus:()=>{writes++;throw Error("must not write");},clearHuntSession:()=>{clears++;},
    setSave:next=>{saveRef.current=next;},setSaveFailure:failure=>assert.equal(failure,null)};
  bindings.reconcileMimicryAttemptV276=callback("reconcileMimicryAttemptV276",bindings);
  bindings.writeCampaignAfterMimicryV276=callback("writeCampaignAfterMimicryV276",bindings);
  const finish=callback("completeMission",bindings);
  const result={missionId:"jungle-vey",outcome:"success",harvestEncounterRunV112:0,specimensV112:[specimen],toolUseIdsV112:["jungle-vey:0:flay:prey"]};
  finish(result,false);
  assert.equal(writes,0);assert.equal(clears,0);assert.equal(bindings.missionSettlementRef.current,false);
  assert.equal(saveRef.current,s);assert.equal(pending.length,1);assert.equal(pending[0].result,result);
  assert.match(toasts[0],/outil acquis/);
});

function recoveryHarness(){
  const base=api.defaultSave("2026-10-28T00:00:00.000Z");base.profile.clanMarks=100;base.inventory.fieldToolIds=["flaying-tool"];
  base.inventory.harvestV112.specimens=[{...specimen},{...specimen,id:"jungle-vey:0:other:hide",sourceId:"jungle-vey:0:other"}];
  const saveRef={current:base},pendingSocialWriteRef={current:null},writes=[],toasts=[],reactSaves=[];
  let confirm=false,reconciles=0;
  const pendingTemporalProgressionRefV1={current:null};
  const bindings={...api,saveRef,pendingSocialWriteRef,entry:{ownerCreatedAt:base.createdAt},mimicryWriteAttemptRefV276:{current:null},sessionAliveRef:{current:true},pendingTrophyCommitRef:{current:null},structuredClone,
    reserveCapturePendingUpdateRefV1:{current:null},reserveCaptureWritePendingV1:false,
    reserveIntakeStateChangedV1:callback("reserveIntakeStateChangedV1",{}),
    pendingTemporalProgressionRefV1,setPendingTemporalProgressionV1:value=>{pendingTemporalProgressionRefV1.current=value;},
    pendingTerminalRunRef:{current:null},activeHuntSessionRef:{current:null},
    screen:"trophies",settingsOpen:false,archiveTransferBusy:false,archiveRecoveryIssue:null,campaignSaveBusy:false,
    setToast:x=>toasts.push(x),setSaveFailure:()=>{},setSave:x=>reactSaves.push(x),
    reconcileSaveWrite(attempt,owner){reconciles++;assert.equal(owner,attempt.save.createdAt);return {status:"confirmed",save:attempt.save};},
    writeSaveWithStatus(next){writes.push(next);return {save:next,persisted:confirm,failure:confirm?null:"write-failed"};},
    isExplorationMission:()=>false,reconcileHuntWrite:()=>null,explorationWriteFailure:()=>assert.fail("no active hunt"),
  };
  bindings.setReserveCaptureWritePendingV1=value=>{bindings.reserveCaptureWritePendingV1=value;};
  bindings.trackReserveCaptureWriteV1=callback("trackReserveCaptureWriteV1",bindings);
  bindings.reconcileMimicryAttemptV276=callback("reconcileMimicryAttemptV276",bindings);
  bindings.writeCampaignAfterMimicryV276=callback("writeCampaignAfterMimicryV276",bindings);
  bindings.persistSocialProgress=callback("persistSocialProgress",bindings);
  const handler=callback("performConservationActionV112",bindings);
  return {handler,saveRef,pendingSocialWriteRef,writes,toasts,reactSaves,setConfirm:x=>{confirm=x;},reconciles:()=>reconciles};
}
test("a failed conservation start reconciles its exact paid job on the same gesture and never writes or debits twice",()=>{
  const h=recoveryHarness(),before=h.saveRef.current;
  assert.equal(h.handler("start",specimen.id).ok,false);assert.equal(h.saveRef.current,before);
  assert.ok(h.pendingSocialWriteRef.current);assert.equal(h.writes.length,1);assert.equal(h.saveRef.current.profile.clanMarks,100);
  assert.equal(h.handler("start",specimen.id).ok,true);
  assert.equal(h.pendingSocialWriteRef.current,null);assert.equal(h.reconciles(),1);assert.equal(h.writes.length,1);
  assert.equal(h.saveRef.current.profile.clanMarks,98);assert.equal(h.saveRef.current.inventory.harvestV112.jobs.length,1);
  assert.equal(h.handler("start",specimen.id).ok,false);assert.equal(h.writes.length,1);
});
test("recovery of one paid work order cannot overwrite it with a stale different order",()=>{
  const h=recoveryHarness();
  assert.equal(h.handler("start",specimen.id).ok,false);
  assert.equal(h.handler("start","jungle-vey:0:other:hide").ok,false);
  assert.equal(h.writes.length,1);assert.equal(h.saveRef.current.profile.clanMarks,98);
  assert.equal(h.saveRef.current.inventory.harvestV112.jobs[0].specimenId,specimen.id);
  h.setConfirm(true);
  assert.equal(h.handler("start","jungle-vey:0:other:hide").ok,true);
  assert.equal(h.writes.length,2);assert.equal(h.saveRef.current.profile.clanMarks,96);
  assert.equal(h.saveRef.current.inventory.harvestV112.jobs.length,2);
});

test("suspending and resuming the real station callback preserve paid marks, source, quality and every recorded gesture",()=>{
  const h=harness(),fn=h.handler;
  assert.equal(fn("start",specimen.id).ok,true);
  const jobId=h.saveRef.current.inventory.harvestV112.jobs[0].id;
  assert.equal(fn("work",jobId).ok,true);
  const before=structuredClone(h.saveRef.current);
  const paused=fn("pause",jobId);
  assert.equal(paused.ok,true);assert.match(paused.message,/conservés/);
  assert.equal(fn("pause",jobId).ok,false);
  assert.equal(fn("start",specimen.id).ok,false);
  assert.equal(fn("work",jobId).ok,false);
  assert.equal(h.saveRef.current.profile.clanMarks,98);
  const ledger=api.normalizeHarvestInventoryV112(JSON.parse(JSON.stringify(h.saveRef.current.inventory.harvestV112)));
  assert.ok(ledger);assert.equal(ledger.jobs[0].status,"paused");assert.equal(ledger.jobs[0].unitsDone,1);
  assert.deepEqual(ledger.specimens,before.inventory.harvestV112.specimens);
  assert.equal(fn("resume",jobId).ok,true);assert.equal(fn("resume",jobId).ok,false);
  assert.equal(h.saveRef.current.profile.clanMarks,98);
  assert.equal(fn("work",jobId).ok,true);assert.equal(fn("work",jobId).ok,true);
  assert.equal(h.saveRef.current.inventory.harvestV112.specimens[0].stage,"cleaned");
  assert.equal(fn("pause",jobId).ok,false);assert.equal(fn("resume",jobId).ok,false);
  assert.equal(api.normalizeHarvestInventoryV112(h.saveRef.current.inventory.harvestV112).jobs[0].status,"completed");
});
test("suspended work frees one of sixteen slots; a full bench refuses resumption without losing progress or charging",()=>{
  let save=api.defaultSave("2026-11-01T00:00:00.000Z");save.profile.clanMarks=100;
  save.inventory.harvestV112.specimens=Array.from({length:17},(_,i)=>({...specimen,id:"jungle-vey:0:prey-"+i+":hide",sourceId:"jungle-vey:0:prey-"+i}));
  for(let i=0;i<16;i++){const r=api.startConservationV112(save,save.inventory.harvestV112.specimens[i].id);assert.equal(r.ok,true);save=r.save;}
  const first=save.inventory.harvestV112.jobs[0].id;
  save=api.workConservationV112(save,first).save;
  save=api.pauseConservationV112(save,first).save;
  const last=save.inventory.harvestV112.specimens[16].id;
  const started=api.startConservationV112(save,last);assert.equal(started.ok,true);save=started.save;
  const refused=api.resumeConservationV112(save,first);
  assert.equal(refused.ok,false);assert.equal(refused.save,save);assert.equal(save.profile.clanMarks,66);
  assert.equal(save.inventory.harvestV112.jobs[0].unitsDone,1);
  save=api.pauseConservationV112(save,last+":cleaned").save;
  const resumed=api.resumeConservationV112(save,first);assert.equal(resumed.ok,true);
  assert.equal(resumed.save.profile.clanMarks,66);
  assert.equal(resumed.save.inventory.harvestV112.jobs.filter(j=>j.status==="active").length,16);
  assert.ok(api.normalizeHarvestInventoryV112(resumed.save.inventory.harvestV112));
});
test("a suspended receipt survives save import and cannot masquerade as completed or duplicate active work",()=>{
  const h=harness();h.handler("start",specimen.id);
  const jobId=h.saveRef.current.inventory.harvestV112.jobs[0].id;h.handler("work",jobId);h.handler("pause",jobId);
  const parsed=api.parseSaveImport(JSON.stringify(h.saveRef.current));assert.ok(parsed.save);
  const ledger=parsed.save.inventory.harvestV112;assert.equal(ledger.jobs[0].status,"paused");assert.equal(ledger.jobs[0].unitsDone,1);
  for(const mutate of [
    x=>x.jobs.push({...x.jobs[0],status:"active"}),
    x=>x.jobs[0].unitsDone=x.jobs[0].unitsRequired,
    x=>x.jobs[0].costPaid=0,
    x=>x.specimens[0].stage="cleaned"
  ]){
    const malformed=structuredClone(ledger);mutate(malformed);assert.equal(api.normalizeHarvestInventoryV112(malformed),null);
  }
  const resumed=api.resumeConservationV112(parsed.save,jobId);assert.equal(resumed.ok,true);
  assert.equal(resumed.save.profile.clanMarks,98);
});
test("failed suspension acknowledgement reconciles the same receipt once before allowing a different action",()=>{
  const h=recoveryHarness();h.setConfirm(true);
  assert.equal(h.handler("start",specimen.id).ok,true);
  const jobId=h.saveRef.current.inventory.harvestV112.jobs[0].id;
  assert.equal(h.handler("work",jobId).ok,true);h.setConfirm(false);
  const before=h.saveRef.current,writeCount=h.writes.length;
  assert.equal(h.handler("pause",jobId).ok,false);assert.equal(h.saveRef.current,before);
  assert.equal(h.pendingSocialWriteRef.current.attempt.save.inventory.harvestV112.jobs[0].status,"paused");
  assert.equal(h.handler("pause",jobId).ok,true);
  assert.equal(h.writes.length,writeCount+1);assert.equal(h.saveRef.current.inventory.harvestV112.jobs[0].status,"paused");
  assert.equal(h.saveRef.current.inventory.harvestV112.jobs[0].unitsDone,1);
  assert.equal(h.saveRef.current.profile.clanMarks,98);
  h.setConfirm(true);assert.equal(h.handler("resume",jobId).ok,true);assert.equal(h.saveRef.current.profile.clanMarks,98);
});

test("actual forge callback refuses owner drift, active hunt, suspended hunt and storage-read error before debit",()=>{
  for(const change of [
    h=>h.bindings.entry={ownerCreatedAt:"another"},
    h=>h.bindings.activeHuntSessionRef.current={runId:"active"},
    h=>h.bindings.loadActiveHuntSave=()=>({save:{ownerSaveCreatedAt:h.base.createdAt},failure:null}),
    h=>h.bindings.loadActiveHuntSave=()=>({save:null,failure:"read-failed"}),
  ]){
    const h=harness();h.bindings.screen="armory";
    h.base.inventory.harvestV112.archive=[{speciesId:"echange-clan-v147",partId:"CL7",label:"Métal",count:2,qualityTotal:150}];
    change(h);const run=callback("performConservationActionV112",h.bindings);
    assert.equal(run("forge-tool","CL7").ok,false);assert.equal(h.updates.length,0);
    assert.equal(h.base.inventory.harvestV112.archive[0].count,2);
  }
});
test("actual armory callback deposits once then uses stable expected service revisions",()=>{
  const h=harness();h.bindings.screen="armory";
  h.base.inventory.harvestV112.archive=[{speciesId:"echange-clan-v147",partId:"CL7",label:"Métal",count:2,qualityTotal:150}];
  const run=callback("performConservationActionV112",h.bindings);
  assert.equal(run("forge-tool","CL7").ok,true);assert.equal(run("forge-tool","CL7").ok,false);
  const request="flaying-tool-reinforcement-v1@0";
  assert.equal(run("tool-service-work",request).ok,true);
  assert.equal(run("tool-service-work",request).ok,true);
  assert.equal(h.saveRef.current.inventory.harvestV112.fieldToolServiceV1.workDone,1);
  assert.equal(h.saveRef.current.inventory.harvestV112.archive.length,0);
});
