import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {dirname,extname,relative,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {Script} from "node:vm";
import {build,version as esbuildVersion} from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url)),archive=resolve(root,"production/fps-20261210/known-legacy-parity");
const provenance=JSON.parse(await readFile(resolve(archive,"provenance.json"),"utf8"));
const args=process.argv.slice(2),stamp=new Date().toISOString().replaceAll(":","-").replaceAll(".","-");
if(args.length!==0&&(args.length!==2||args[0]!=="--output-dir"))throw new Error("Usage: node scripts/check-isles-known-legacy-parity-20261210.mjs [--output-dir DIRECTORY]");
const output=resolve(root,args[1]??`outputs/isles-known-legacy-parity-20261210/${stamp}`);
await mkdir(dirname(output),{recursive:true});await mkdir(output);
const sha256=bytes=>createHash("sha256").update(bytes).digest("hex"),local=path=>relative(root,path).replaceAll("\\","/");
const logs=[],loaded=new Map(),bundles={};
const summary={version:1,status:"running",startedAt:new Date().toISOString(),node:process.version,esbuild:esbuildVersion,
  command:`node scripts/check-isles-known-legacy-parity-20261210.mjs --output-dir ${local(output)}`,
  scope:provenance.scope,originalTest:provenance.originalTest,originalAssertionLine:provenance.originalFailingAssertionLine,
  modelSelections:"omitted",historicalCommit:provenance.historicalCommit,cases:[],comparedFrames:0,historicalOriginalFailures:0,currentOriginalFailures:0};
const log=line=>{logs.push(line);process.stdout.write(line+"\n");};
function remember(path,bytes){const key=local(path),value={bytes:bytes.length,sha256:sha256(bytes)},previous=loaded.get(key);
  if(previous)assert.deepEqual(value,previous,`Runtime input changed during compilation: ${key}`);loaded.set(key,value);}
async function compile(source,label){
  const result=await build({absWorkingDir:root,stdin:{contents:source,sourcefile:`known-legacy-${label}.ts`,resolveDir:resolve(root,"app/game/isles"),loader:"ts"},
    bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent",plugins:[{name:"record-native-inputs",setup(builder){
      builder.onLoad({filter:/\.(?:[cm]?[jt]sx?|json)$/},async({path})=>{const bytes=await readFile(path);remember(path,bytes);
        const ext=extname(path).slice(1),loader=ext==="json"?"json":ext.endsWith("x")?ext:ext.includes("t")?"ts":"js";
        return {contents:bytes,loader,resolveDir:dirname(path)};});
    }}]});
  const bytes=result.outputFiles[0].contents;bundles[label]={bytes:bytes.length,sha256:sha256(bytes)};
  return import("data:text/javascript;base64,"+Buffer.from(bytes).toString("base64"));
}
function runOriginalCases(module,definitions,excerpt,label){
  const cases=[],traces=[];let trace=null;
  const wrapped={...module,WEAPONS:definitions,
    createIslesEquipmentV268(...args){
      assert.equal(args.length,1,"The exact original test omits equipment options");
      const state=module.createIslesEquipmentV268(...args);
      assert.equal(Object.hasOwn(state,"modelProfiles"),false);assert.equal(Object.hasOwn(state,"weaponMechanics"),false);
      trace={initial:JSON.stringify(state),events:[],states:[],inputs:[],hits:[],fired:[],energyAtEntry:state.energy,energyAtEnd:state.energy};
      return state;
    },
    stepIslesEquipmentV268(state,input){
      const result=module.stepIslesEquipmentV268(state,input),frame=trace.states.length;
      trace.inputs.push(JSON.stringify({...input,clear:input.clear.toString()}));trace.events.push(JSON.stringify(result));trace.states.push(JSON.stringify(state));
      trace.hits.push(...result.hits.map(hit=>({frame,...hit})));trace.fired.push(...result.fired);trace.energyAtEnd=state.energy;
      return result;
    },
  };
  // Execute the unchanged archived fixture declarations and test body. Only the
  // node:test registration is captured so both real assertion failures survive.
  new Script(excerpt,{filename:local(resolve(archive,provenance.originalTestArchive)),lineOffset:provenance.caseStartLine-1})
    .runInNewContext({G:wrapped,assert,test:(name,body)=>cases.push({name,body})});
  assert.equal(cases.length,4);
  for(const entry of cases){
    trace=null;let failure=null;
    try{entry.body();}catch(error){failure={name:error.name,message:error.message,operator:error.operator,actual:error.actual,expected:error.expected,
      stack:String(error.stack).split("\n").slice(0,8).join("\n")};}
    assert.ok(trace,`${label}: the actual equipment constructor must execute`);
    const id=definitions[traces.length].id;
    log(`${label}: ORIGINAL ${failure?"FAIL":"PASS"} ${id}; observed hit identities=${trace.hits.map(h=>h.weapon+":"+h.amount).join(",")||"none"}; energy=${trace.energyAtEntry}→${trace.energyAtEnd}.`);
    traces.push({id,name:entry.name,failure,...trace});
  }
  return traces;
}
try{
  const historicalPath=resolve(archive,provenance.historicalSource),historical=await readFile(historicalPath);
  assert.equal(sha256(historical),provenance.historicalSourceSha256);
  assert.equal(createHash("sha1").update(`blob ${historical.length}\0`).update(historical).digest("hex"),provenance.historicalGitBlobSha1);
  const originalTest=await readFile(resolve(archive,provenance.originalTestArchive)),excerpt=await readFile(resolve(archive,provenance.caseArchive),"utf8");
  assert.equal(sha256(originalTest),provenance.originalTestSha256);assert.equal(sha256(excerpt),provenance.caseSha256);
  const text=originalTest.toString("utf8"),start=text.indexOf("const dt=1/60;"),end=text.indexOf("test('pause freezes charges",start);
  assert.equal(excerpt,text.slice(start,end),"The executed body is exactly the original test slice");
  const currentPath=resolve(root,provenance.currentAdapter),currentSource=await readFile(currentPath);remember(currentPath,currentSource);
  summary.historicalSource={file:local(historicalPath),sha256:sha256(historical),gitBlobSha1:provenance.historicalGitBlobSha1};
  summary.currentSource={file:local(currentPath),sha256:sha256(currentSource)};summary.scriptSha256=sha256(await readFile(fileURLToPath(import.meta.url)));
  const [baseline,current,catalogue]=await Promise.all([compile(historical.toString("utf8"),"historical"),compile(currentSource.toString("utf8"),"current"),compile('export {WEAPONS} from "../data";',"catalogue")]);
  const definitions=provenance.families.map(id=>{const weapon=catalogue.WEAPONS.find(w=>w.id===id);assert.ok(weapon,id);return weapon;});
  const before=runOriginalCases(baseline,definitions,excerpt,"historical47"),after=runOriginalCases(current,definitions,excerpt,"current");
  for(let i=0;i<before.length;i++){
    const a=before[i],b=after[i];
    assert.equal(a.failure?.name,"AssertionError",`${a.id}: historical failure must really reproduce`);
    assert.equal(b.failure?.name,"AssertionError",`${a.id}: current original assertion must remain a failure`);
    assert.equal(a.failure.message,b.failure.message,`${a.id}: exact failing original assertion`);
    assert.deepEqual({actual:a.failure.actual,expected:a.failure.expected,operator:a.failure.operator},{actual:b.failure.actual,expected:b.failure.expected,operator:b.failure.operator});
    assert.equal(a.states.length,91);assert.equal(b.states.length,91);
    assert.equal(a.initial,b.initial,`${a.id}: exact initial state`);assert.deepEqual(a.inputs,b.inputs,`${a.id}: exact original inputs`);
    assert.deepEqual(a.events,b.events,`${a.id}: exact native events`);assert.deepEqual(a.states,b.states,`${a.id}: exact native state trace`);
    const report=t=>({originalAssertionStatus:t.failure?"failed":"passed",failure:t.failure,frames:t.states.length,initialStateSha256:sha256(t.initial),
      hits:t.hits,fired:t.fired,energyAtEntry:t.energyAtEntry,energyAtEnd:t.energyAtEnd,
      trace:t.states.map((state,frame)=>({frame,stateSha256:sha256(state),eventsSha256:sha256(t.events[frame]),inputSha256:sha256(t.inputs[frame])}))});
    summary.cases.push({weaponId:a.id,testName:a.name,firstDamagePresenceAssertionPassed:a.hits.some(h=>h.targetId==="prey"),
      failingAssertion:"assert.ok(hits.every(h=>h.amount>0&&h.weapon===weapon.id));",historical:report(a),current:report(b),behaviorIdentical:true});
    summary.comparedFrames+=a.states.length;summary.historicalOriginalFailures++;summary.currentOriginalFailures++;
  }
  for(const [path,fingerprint]of loaded){const bytes=await readFile(resolve(root,path));assert.deepEqual({bytes:bytes.length,sha256:sha256(bytes)},fingerprint,path+" changed during the comparison");}
  assert.equal(sha256(await readFile(fileURLToPath(import.meta.url))),summary.scriptSha256);
  summary.status="reproduced-known-failures";summary.diagnosis="All four original tests request melee for zero-projectile utility families. The native shared melee fallback hits with wristblades, then the original test incorrectly requires the utility weapon identity. The same assertion fails against historical47 and current option-absent code; all 364 simulated state/event frames are identical. These four tests have NOT been made passing.";
  log(`REPRODUCED: ${summary.historicalOriginalFailures} historical and ${summary.currentOriginalFailures} current original assertion failures; ${summary.comparedFrames} identical native state/event frames. No runtime regression reproduced.`);
}catch(error){summary.status="unexpected-result";summary.failure={name:error.name,message:String(error.message).slice(0,8000)};process.exitCode=1;log(`UNEXPECTED RESULT: ${summary.failure.message}`);}
finally{
  summary.finishedAt=new Date().toISOString();summary.bundles=bundles;summary.runtimeInputs=Object.fromEntries([...loaded].sort(([a],[b])=>a.localeCompare(b)));
  await writeFile(resolve(output,"summary.json"),JSON.stringify(summary,null,2)+"\n");await writeFile(resolve(output,"run.log"),logs.join("\n")+"\n");
  process.stdout.write(`Artifacts: ${local(output)}\n`);
}
