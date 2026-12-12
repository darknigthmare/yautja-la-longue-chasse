import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
import {resolve,relative} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import sharp from "sharp";

const root=fileURLToPath(new URL("../../",import.meta.url)),out=resolve(root,"production/fps-lock-arsenal-20261210");
const args=process.argv.slice(2);
assert.ok(args.length===0||args.length===2&&args[0]==="--native-source-root","Usage: node production/fps-lock-arsenal-20261210/audit.mjs [--native-source-root DIRECTORY]");
const nativeRoot=args[1]?resolve(args[1]):null;
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const blob=bytes=>createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
const source=await readFile(resolve(root,"app/game/fps/fpsArsenalV1.ts"));
const bundled=await build({stdin:{contents:`export * from './app/game/fps/fpsArsenalV1';
export {PRODUCED_ARSENAL,PRODUCED_ARSENAL_ASSETS} from './app/game/producedArsenal';
export {MODULAR_WEAPON_KITS} from './app/game/modularWeapons';
export {WEAPONS,PREPARED_WEAPONS,GEAR} from './app/game/data';`,resolveDir:root,loader:"ts"},
  bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundled.outputFiles[0].text).toString("base64"));
const exists=async path=>{try{return await readFile(path);}catch(error){if(error.code!=="ENOENT")throw error;return null;}};
const prior=JSON.parse((await exists(resolve(out,"native-source-witnesses.json")))?.toString()??"{}");
const gitIndex=new Map((await readFile(resolve(out,"native-git-source-index.txt"),"utf8")).trim().split("\n").map(line=>{
  const [meta,path]=line.split("\t");return [path,meta.split(" ")[2]];
}));
const uses=new Map();
for(const entry of m.PRODUCED_ARSENAL)for(const v of entry.visuals){const u=uses.get(v.id)??[];u.push({modelId:entry.id,role:v.role,state:v.state});uses.set(v.id,u);}
const requests=m.PRODUCED_ARSENAL_ASSETS.map(v=>({kind:"produced-master",path:v.src,bytes:v.bytes,sha256:v.sha256,width:v.width,height:v.height,
  uses:uses.get(v.id)??[],artStatus:v.artStatus,canonicalFidelity:v.canonicalFidelity}));
for(const kit of m.MODULAR_WEAPON_KITS)for(const p of kit.parts)requests.push({kind:"kit-part",path:p.src,bytes:p.bytes,sha256:p.sha256,
  width:p.sourceRect.width,height:p.sourceRect.height,kitId:kit.id,modelId:kit.modelId,role:p.role});
const nativeVisuals=new Map();
for(const [kind,catalogue]of [["weapon",m.WEAPONS],["gear",m.GEAR]])for(const entry of catalogue){
  const item=m.resolveFpsArsenalItemV1({kind,id:entry.id},{});if(item.source!=="legacy")continue;
  for(const state of item.availableStates)for(const v of m.resolveFpsArsenalItemV1({kind,id:entry.id,state},{}).visuals)nativeVisuals.set(v.src,v);
}
nativeVisuals.set("/game/assets/v3/actors/yautja/hunter/weapons/registered/arrow.webp",null);
const witnesses={};
for(const [path,v]of nativeVisuals){
  const local=await exists(resolve(root,"public"+path));
  const bytes=local??(nativeRoot?await exists(resolve(nativeRoot,"public"+path)):null);
  let witness=prior[path];
  const expectedBlob=gitIndex.get("public"+path);assert.ok(expectedBlob,"Closed native source must exist in the archived fac494d6 Git tree: "+path);
  if(bytes){
    assert.equal(blob(bytes),expectedBlob,"Native pixels must match the exact fac494d6 Git blob: "+path);
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    let minX=info.width,minY=info.height,maxX=-1,maxY=-1;
    for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*info.channels+3]>0){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
    witness={path,bytes:bytes.length,sha256:hash(bytes),gitBlobSha1:expectedBlob,width:info.width,height:info.height,
      alphaBounds:{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1},
      ...(v?{pivot:v.pivot,pivotRgba:[...data.subarray((Math.floor(v.pivot.y)*info.width+Math.floor(v.pivot.x))*info.channels,(Math.floor(v.pivot.y)*info.width+Math.floor(v.pivot.x))*info.channels+4)]}:{})};
    if(prior[path])assert.equal(witness.sha256,prior[path].sha256,"Previously attested native source is immutable");
  }
  assert.ok(witness,"Missing native source; supply its original checkout once with --native-source-root: "+path);
  assert.equal(witness.gitBlobSha1,expectedBlob);witnesses[path]=witness;
  requests.push({...witness,kind:v?"legacy-item":"native-bow-arrow-auxiliary",...(v?{visualId:v.id,bounds:v.bounds}:{})});
}
assert.equal(requests.length,new Set(requests.map(r=>r.path)).size,"Source requests must be unique");
await writeFile(resolve(out,"native-source-witnesses.json"),JSON.stringify(witnesses,null,2)+"\n");
await writeFile(resolve(out,"source-requests.json"),JSON.stringify({version:1,sourceCommit:"fac494d6",counts:{producedMasters:255,kitParts:233,legacyItems:11,bowArrowAuxiliary:1,total:requests.length},requests},null,2)+"\n");
const models=m.PRODUCED_ARSENAL.map(entry=>{
  const resolved=m.resolveFpsArsenalItemV1({...entry.binding,modelId:entry.id},{});
  assert.ok(resolved&&resolved.modelId===entry.id);
  const views=resolved.availableStates.map(state=>m.resolveFpsArsenalItemV1({...entry.binding,modelId:entry.id,state},{}));
  return {id:entry.id,binding:entry.binding,label:entry.label,availableStates:resolved.availableStates,defaultSource:resolved.visuals[0].id,
    views:views.map(v=>({requestedState:v.requestedState,resolvedState:v.resolvedState,visualIds:v.visuals.map(a=>a.id),kitIds:v.visuals.flatMap(a=>a.kit?[a.kit.id]:[])}))};
});
const readiness=[];
for(const request of requests){const bytes=await exists(resolve(root,"public"+request.path));readiness.push({path:request.path,present:!!bytes,
  verified:!!bytes&&bytes.length===request.bytes&&hash(bytes)===request.sha256});}
const tally=values=>Object.fromEntries([...new Set(values)].sort().map(key=>[key,values.filter(v=>v===key).length]));
const report={version:1,createdAt:new Date().toISOString(),sourceCommit:"fac494d6",resolverSha256:hash(source),bundleSha256:hash(bundled.outputFiles[0].contents),
  counts:{playableWeapons:m.WEAPONS.length,preparedWeapons:m.PREPARED_WEAPONS.length,gear:m.GEAR.length,models:models.length,
    weaponModels:models.filter(e=>e.binding.kind==="weapon").length,gearModels:models.filter(e=>e.binding.kind==="gear").length,
    producedMasters:m.PRODUCED_ARSENAL_ASSETS.length,visualReferences:[...uses.values()].flat().length,referencedMasters:uses.size,
    heldOrMountedMasters:new Set(models.flatMap(e=>e.views.flatMap(v=>v.visualIds))).size,modularKits:m.MODULAR_WEAPON_KITS.length,
    kitModels:new Set(m.MODULAR_WEAPON_KITS.map(k=>k.modelId)).size,kitParts:m.MODULAR_WEAPON_KITS.flatMap(k=>k.parts).length,
    requestedSources:requests.length,presentSources:readiness.filter(r=>r.present).length,verifiedSources:readiness.filter(r=>r.verified).length},
  weaponFamilyModels:tally(models.filter(e=>e.binding.kind==="weapon").map(e=>e.binding.id)),
  gearFamilyModels:tally(models.filter(e=>e.binding.kind==="gear").map(e=>e.binding.id)),
  roles:tally([...uses.values()].flat().map(v=>v.role)),states:tally([...uses.values()].flat().map(v=>v.state)),
  unreferencedMasters:m.PRODUCED_ARSENAL_ASSETS.filter(a=>!uses.has(a.id)).map(a=>a.id),
  preparedWithoutArt:m.PREPARED_WEAPONS.map(w=>({id:w.id,reason:w.description,resolves:m.resolveFpsArsenalItemV1({kind:"weapon",id:w.id},{})!==null})),
  readiness,models,limits:["Visual catalogue coverage is not gameplay, ownership, artistic certification or a loaded-file guarantee.",
    "Only main/paired views are held or mounted; seven other-role references are not displayed as weapons.",
    "The native prepared laser-mine and unbound field-tool imagery are not granted an active-item route.",
    "State is supplied by the host; an unavailable state returns the authored default with usedStateFallback=true."]};
assert.equal(report.counts.models,235);assert.equal(report.counts.heldOrMountedMasters,241);assert.equal(report.counts.modularKits,63);
assert.equal(report.counts.requestedSources,500);assert.ok(report.preparedWithoutArt.every(w=>!w.resolves));
await writeFile(resolve(out,"coverage.json"),JSON.stringify(report,null,2)+"\n");
assert.equal(hash(await readFile(resolve(root,"app/game/fps/fpsArsenalV1.ts"))),report.resolverSha256,"Resolver changed during audit");
console.log(JSON.stringify({counts:report.counts,sourceRequests:relative(root,resolve(out,"source-requests.json")),resolverSha256:report.resolverSha256},null,2));
