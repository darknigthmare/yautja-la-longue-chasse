import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {dirname,relative,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {createContext,Script} from "node:vm";
import {build,version as esbuildVersion} from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url)),archive=resolve(root,"production/fps-20261210/known-ice-hint-failure");
const provenance=JSON.parse(await readFile(resolve(archive,"provenance.json"),"utf8"));
const args=process.argv.slice(2),stamp=new Date().toISOString().replaceAll(":","-").replaceAll(".","-");
if(args.length!==0&&(args.length!==2||args[0]!=="--output-dir"))throw new Error("Usage: node scripts/check-ice-hint-known-failure-20261210.mjs [--output-dir DIRECTORY]");
const output=resolve(root,args[1]??`outputs/known-ice-hint-failure-20261210/${stamp}`);
await mkdir(dirname(output),{recursive:true});await mkdir(output);
const sha256=bytes=>createHash("sha256").update(bytes).digest("hex"),blobSha1=bytes=>createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
const local=path=>relative(root,path).replaceAll("\\","/"),logs=[],snapshots=new Map(),bundles={};
const summary={version:1,status:"running",startedAt:new Date().toISOString(),node:process.version,esbuild:esbuildVersion,
  command:`node scripts/check-ice-hint-known-failure-20261210.mjs --output-dir ${local(output)}`,
  historicalCommit:provenance.historicalCommit,originalTest:provenance.originalTest,scope:provenance.scope};
const log=line=>{logs.push(line);process.stdout.write(line+"\n");};
async function compile(entry,label){
  const result=await build({absWorkingDir:root,stdin:{contents:entry,resolveDir:root,loader:"ts",sourcefile:"ice-hint-proof-entry.ts"},
    bundle:true,write:false,platform:"node",format:"esm",metafile:true,logLevel:"silent",plugins:[{name:"historical-graph-byte-proof",setup(builder){
      builder.onLoad({filter:/\.(?:ts|json)$/},async({path})=>{
        const key=local(path),expected=provenance.runtimeGraph[key];assert.ok(expected,`Unexpected runtime input: ${key}`);
        const current=await readFile(path);assert.equal(current.length,expected.bytes,key+" byte length");
        assert.equal(blobSha1(current),expected.gitBlobSha1,key+" differs from the historical47 Git blob");assert.equal(sha256(current),expected.sha256,key+" SHA256");
        if(snapshots.has(key))assert.deepEqual(current,snapshots.get(key),key+" changed between builds");else snapshots.set(key,current);
        // Historical bytes are not guessed or reconstructed: equality with the
        // recorded47 Git blob has just proved every byte of this frozen input.
        return {contents:label==="historical47"?snapshots.get(key):current,loader:path.endsWith(".json")?"json":"ts",resolveDir:dirname(path)};
      });
    }}]});
  const inputs=Object.keys(result.metafile.inputs).filter(path=>path!=="ice-hint-proof-entry.ts").sort();
  assert.deepEqual(inputs,Object.keys(provenance.runtimeGraph).sort(),"The whole runtime graph is covered by the historical byte proof");
  const bytes=result.outputFiles[0].contents;bundles[label]={bytes:bytes.length,sha256:sha256(bytes)};
  await writeFile(resolve(output,`metafile-${label}.json`),JSON.stringify(result.metafile,null,2)+"\n");
  return import("data:text/javascript;base64,"+Buffer.from(bytes).toString("base64")+"#"+label);
}
function runOriginal(api,helpers,scenario,label){
  const cases=[],observations={worlds:[],hints:[]};
  const wrapped={...api,applyExplorationWorld(...args){const result=api.applyExplorationWorld(...args);
    observations.worlds.push({missionId:args[0].missionId,sha256:sha256(JSON.stringify(result)),thermalGatePresent:result.platforms.some(p=>p.id===api.ICE_THERMAL_RETURN_GATE_ID),thermalRoutePresent:result.platforms.some(p=>p.id===api.ICE_THERMAL_RETURN_ROUTE_ID)});return result;},
  explorationRegionHint(...args){const result=api.explorationRegionHint(...args);observations.hints.push({missionId:args[0],progress:JSON.parse(JSON.stringify(args[1])),body:JSON.parse(JSON.stringify(args[2])),actual:result});return result;}};
  const context=createContext({api:wrapped,assert,test:(name,body)=>cases.push({name,body})}),filename=local(resolve(archive,"TEST-SOURCE.txt"));
  new Script(helpers,{filename,lineOffset:provenance.helpersStartLine-1}).runInContext(context);
  new Script(scenario,{filename,lineOffset:provenance.caseStartLine-1}).runInContext(context);
  assert.equal(cases.length,1);let failure=null;
  try{cases[0].body();}catch(error){failure={name:error.name,message:error.message,actual:error.actual,expected:String(error.expected),operator:error.operator,stack:String(error.stack).split("\n").slice(0,8).join("\n")};}
  log(`${label}: ORIGINAL ${failure?"FAIL":"PASS"}; actual hint=${JSON.stringify(observations.hints[0]?.actual)}; expected=/volcan requise/i.`);
  return {testName:cases[0].name,originalAssertionStatus:failure?"failed":"passed",failure,observations};
}
try{
  const [originalTest,helpers,scenario,entry]=await Promise.all([readFile(resolve(archive,"TEST-SOURCE.txt")),readFile(resolve(archive,"HELPERS.txt"),"utf8"),readFile(resolve(archive,"CASE-SOURCE.txt"),"utf8"),readFile(resolve(archive,"ENTRY.txt"),"utf8")]);
  assert.equal(sha256(originalTest),provenance.testSha256);assert.equal(blobSha1(originalTest),provenance.testGitBlobSha1);
  assert.equal(sha256(helpers),provenance.helpersSha256);assert.equal(sha256(scenario),provenance.caseSha256);
  const original=originalTest.toString("utf8");
  assert.equal(helpers,original.slice(original.indexOf("const plain ="),original.indexOf('test("six authored regions')));
  assert.equal(scenario,original.slice(original.indexOf('test("thermal resistance reopens a physical route'),original.indexOf('test("later hunt abilities')));
  summary.scriptSha256=sha256(await readFile(fileURLToPath(import.meta.url)));summary.entrySha256=sha256(entry);
  const [historical,current]=await Promise.all([compile(entry,"historical47"),compile(entry,"current")]);
  summary.historical=runOriginal(historical,helpers,scenario,"historical47");summary.current=runOriginal(current,helpers,scenario,"current");
  for(const result of [summary.historical,summary.current]){assert.equal(result.failure?.name,"AssertionError");assert.equal(result.failure.operator,"match");assert.equal(result.failure.expected,"/volcan requise/i");assert.equal(result.observations.hints.length,1);}
  assert.equal(summary.historical.failure.actual,summary.current.failure.actual);
  assert.deepEqual(summary.historical.observations,summary.current.observations,"Both actual executions have identical physical world and hint observations");
  assert.deepEqual(bundles.historical47,bundles.current,"Identical historical inputs produce the same compiled bundle");
  for(const [path,bytes]of snapshots)assert.deepEqual(await readFile(resolve(root,path)),bytes,path+" changed during the proof");
  assert.equal(sha256(await readFile(fileURLToPath(import.meta.url))),summary.scriptSha256);
  summary.status="reproduced-preexisting-hint-expectation";summary.byteIdenticalRuntimeInputs=snapshots.size;
  summary.diagnosis="The exact assertion fails before and after the FPS change. All twelve relevant runtime inputs and the test itself are byte-identical to47e43fe3. The actual sealed cryothermal-passage hint lacks the expected words 'volcan requise'; no changed FPS runtime participates in this function graph. Post-assertion route-unlock checks were not executed by this failing case.";
  log(`REPRODUCED: one historical and one current original hint assertion failure; ${snapshots.size} runtime inputs byte-identical to47. No FPS regression reproduced.`);
}catch(error){summary.status="unexpected-result";summary.failure={name:error.name,message:String(error.message).slice(0,8000)};process.exitCode=1;log(`UNEXPECTED RESULT: ${summary.failure.message}`);}
finally{summary.finishedAt=new Date().toISOString();summary.bundles=bundles;
  await writeFile(resolve(output,"summary.json"),JSON.stringify(summary,null,2)+"\n");await writeFile(resolve(output,"run.log"),logs.join("\n")+"\n");process.stdout.write(`Artifacts: ${local(output)}\n`);}
