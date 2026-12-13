import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {dirname,extname,relative,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {build,version as esbuildVersion} from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const archive=resolve(root,"production/fps-20261210/legacy-parity");
const provenance=JSON.parse(await readFile(resolve(archive,"source-provenance.json"),"utf8"));
const stamp=new Date().toISOString().replaceAll(":","-").replaceAll(".","-");
const args=process.argv.slice(2);
if(args.length!==0&&(args.length!==2||args[0]!=="--output-dir"))throw new Error("Usage: node scripts/check-isles-fps-legacy-parity-20261210.mjs [--output-dir DIRECTORY]");
const output=resolve(root,args[1]??`outputs/isles-fps-legacy-parity-20261210/${stamp}`);
await mkdir(dirname(output),{recursive:true});
// Every run owns a new directory. Replaying never rewrites an earlier attestation.
await mkdir(output);
const sha256=bytes=>createHash("sha256").update(bytes).digest("hex");
const local=path=>relative(root,path).replaceAll("\\","/");
const logs=[],loaded=new Map(),bundles={};
const summary={version:1,status:"running",startedAt:new Date().toISOString(),node:process.version,esbuild:esbuildVersion,
  command:`node scripts/check-isles-fps-legacy-parity-20261210.mjs --output-dir ${local(output)}`,
  historicalCommit:provenance.historicalCommit,historicalGitPath:provenance.historicalGitPath,
  historicalGitBlobSha1:provenance.historicalGitBlobSha1,scope:provenance.scope,
  option:"modelSelections omitted",expectedFamilies:provenance.families.length,framesPerFamily:provenance.framesPerFamily,
  completedFamilies:[],comparedFrames:0,stateComparisons:0,eventComparisons:0,initialStateComparisons:0};
const log=line=>{logs.push(line);process.stdout.write(line+"\n");};
function remember(path,bytes){
  const key=local(path),value={bytes:bytes.length,sha256:sha256(bytes)},previous=loaded.get(key);
  if(previous)assert.deepEqual(value,previous,`Runtime input changed between builds: ${key}`);
  loaded.set(key,value);
}
async function compile(source,label){
  const result=await build({absWorkingDir:root,stdin:{contents:source,sourcefile:`legacy-parity-${label}.ts`,
    resolveDir:resolve(root,"app/game/isles"),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent",
    plugins:[{name:"record-actual-runtime-inputs",setup(builder){
      builder.onLoad({filter:/\.(?:[cm]?[jt]sx?|json)$/},async({path})=>{
        const bytes=await readFile(path);remember(path,bytes);
        const extension=extname(path).slice(1),loader=extension==="json"?"json":extension.endsWith("x")?extension:extension.includes("t")?"ts":"js";
        return {contents:bytes,loader,resolveDir:dirname(path)};
      });
    }}]});
  const bytes=result.outputFiles[0].contents;bundles[label]={bytes:bytes.length,sha256:sha256(bytes)};
  return import("data:text/javascript;base64,"+Buffer.from(bytes).toString("base64"));
}
try{
  const historical=await readFile(resolve(archive,provenance.sourceFile));
  assert.equal(historical.length,provenance.sourceBytes,"Historical source length");
  assert.equal(sha256(historical),provenance.sourceSha256,"Historical source SHA256");
  assert.equal(createHash("sha1").update(`blob ${historical.length}\0`).update(historical).digest("hex"),provenance.historicalGitBlobSha1,"Historical Git blob SHA1");
  const original=await readFile(resolve(archive,provenance.originalComparatorFile));
  assert.equal(sha256(original),provenance.originalComparatorSha256,"Original exploratory comparator SHA256");
  const currentPath=resolve(root,provenance.historicalGitPath),currentSource=await readFile(currentPath);
  remember(currentPath,currentSource);
  summary.historicalSource={file:local(resolve(archive,provenance.sourceFile)),bytes:historical.length,sha256:sha256(historical)};
  summary.currentSource={file:local(currentPath),bytes:currentSource.length,sha256:sha256(currentSource)};
  summary.scriptSha256=sha256(await readFile(fileURLToPath(import.meta.url)));
  const [baseline,current,catalogue]=await Promise.all([
    compile(historical.toString("utf8"),"historical"),compile(currentSource.toString("utf8"),"current"),
    compile('export {WEAPONS} from "../data";',"catalogue"),
  ]);
  const definitions=new Map(catalogue.WEAPONS.map(weapon=>[weapon.id,weapon]));
  assert.equal(provenance.families.length,20,"The archived comparison covers exactly twenty real families");
  assert.equal(provenance.framesPerFamily,240,"The archived trace has 240 frames per family");
  for(const id of provenance.families){
    assert.ok(definitions.has(id),`Missing native family: ${id}`);
    const kit={armorId:"hunter",weaponIds:[id,"wristblades"],gearIds:["netgun","snare"]};
    const a=baseline.createIslesEquipmentV268(kit),b=current.createIslesEquipmentV268(kit);
    assert.equal(Object.hasOwn(b,"modelProfiles"),false,"The new option is absent");
    assert.equal(Object.hasOwn(b,"weaponMechanics"),false,"No model runtime is implicitly granted");
    assert.deepEqual(b,a,`${id} initialization`);
    assert.equal(JSON.stringify(b),JSON.stringify(a),`${id} serialized initialization`);summary.initialStateComparisons++;
    for(let n=0;n<provenance.framesPerFamily;n++){
      const input={dt:n%37===0?.12:1/60,actor:{x:10,y:0,z:10,facing:n>100?.4:0,grounded:true,running:n>=100&&n<120},loadout:kit,
        targets:[{id:"near",x:10,y:0,z:11.2},{id:"far",x:10,y:0,z:16}],clear:()=>true,health:80,maxHealth:200,
        firePressed:n%50===0,fireHeld:n%60<35,melee:n%80===40,switchWeapon:n===70||n===140,
        parry:n===120,dodge:n===130,heal:n===180,moving:n===200,gear:n===160?0:n===170?1:undefined,paused:n>=20&&n<25};
      const events=current.stepIslesEquipmentV268(b,input),oldEvents=baseline.stepIslesEquipmentV268(a,input);
      assert.deepEqual(events,oldEvents,`${id} event frame ${n}`);
      assert.equal(JSON.stringify(events),JSON.stringify(oldEvents),`${id} serialized event frame ${n}`);summary.eventComparisons++;
      assert.deepEqual(b,a,`${id} state frame ${n}`);
      assert.equal(JSON.stringify(b),JSON.stringify(a),`${id} serialized state frame ${n}`);summary.stateComparisons++;
      summary.comparedFrames++;
    }
    summary.completedFamilies.push(id);log(`PASS ${id}: 240 frames, state and events including exact JSON serialization.`);
  }
  for(const [path,fingerprint]of loaded)assert.deepEqual({bytes:(await readFile(resolve(root,path))).length,sha256:sha256(await readFile(resolve(root,path)))},fingerprint,`Runtime input changed during comparison: ${path}`);
  assert.equal(sha256(await readFile(resolve(archive,provenance.sourceFile))),provenance.sourceSha256,"Historical source remains frozen");
  assert.equal(sha256(await readFile(fileURLToPath(import.meta.url))),summary.scriptSha256,"Comparator remains frozen");
  assert.equal(summary.comparedFrames,4800);
  summary.status="passed";
  log(`PASS legacy parity: ${summary.completedFamilies.length} native families, ${summary.comparedFrames} frames, option absent.`);
}catch(error){
  summary.status="failed";summary.failure={name:error?.name??"Error",message:String(error?.message??error).slice(0,8000)};
  process.exitCode=1;log(`FAIL legacy parity: ${summary.failure.message}`);
}finally{
  summary.finishedAt=new Date().toISOString();summary.bundles=bundles;
  summary.runtimeInputs=Object.fromEntries([...loaded].sort(([a],[b])=>a.localeCompare(b)));
  await writeFile(resolve(output,"summary.json"),JSON.stringify(summary,null,2)+"\n");
  await writeFile(resolve(output,"run.log"),logs.join("\n")+"\n");
  process.stdout.write(`Artifacts: ${local(output)}\n`);
}
