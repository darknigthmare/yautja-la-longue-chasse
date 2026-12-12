/** Run at this gallery's revision. Optional argument points to dist/client. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {existsSync,readFileSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root=fileURLToPath(new URL("../../",import.meta.url));
const dir="production/fps-immersion-20261212";
const read=file=>readFileSync(resolve(root,file));
const json=file=>JSON.parse(read(file));
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
const check=(file,hash)=>assert.equal(digest(read(file)),hash,file);
const checks=json(dir+"/checks.json");
const report=key=>json(dir+"/"+key+"/report.json");
const hosts=report("hosts"),terrain=report("terrain"),boss=report("bosses"),isles=report("isles-boss");
const grips=report("grips"),rites=report("rites"),masks=json(dir+"/masks/mesures.json");
for(const r of [hosts,terrain,isles,rites])assert.deepEqual(r.errors,[]);
for(const r of [hosts,terrain]){
  assert.equal(r.passed,true);
  assert.equal(r.baseline,checks.sourceCommit);
}
const images=new Map();
function verifyImage(file,hash){
  assert.ok(!images.has(file),file);
  check(dir+"/"+file,hash);
  images.set(file,hash);
}
for(const [folder,frames,count] of [["hosts",hosts.captures,19],["bosses",boss.results,75],["isles-boss",isles.captures,14],
  ["grips",grips.samples,18],["rites",rites.captures,7]]){
  assert.equal(frames.length,count);
  for(const sample of frames)verifyImage(folder+"/"+(sample.file??sample.name),sample.sha256);
}
for(const sheet of hosts.comparison.sheets){
  verifyImage("hosts/"+sheet.file,sheet.sha256);
  for(const source of sheet.sources)assert.equal(images.get("hosts/"+source.file),source.sha256,source.file);
}
for(const [folder,sheets] of [["terrain",terrain.sheets],["masks",masks.proofs]]){
  assert.equal(Object.keys(sheets).length,3);
  for(const [file,hash] of Object.entries(sheets))verifyImage(folder+"/"+file,hash);
}
assert.deepEqual(Object.fromEntries(images),checks.images);
assert.equal(hosts.comparison.sheets.length,3);
assert.equal(hosts.checks.length,21);
assert.equal(rites.checks.length,4);
assert.equal(Object.keys(terrain.captures).length,8);
assert.ok(Object.values(terrain.captures).every(p=>p.stationary));
assert.equal(masks.fixedVariants,475);
assert.equal(masks.mobileVariants,475);
assert.equal(new Set(masks.atlas.order).size,475);
check("app/game/fps/fpsBiomaskShapeDataV1.json",masks.artDataSha256);
for(const sources of [hosts.sourceSha256,grips.sources,isles.sources,terrain.sourceSha256,terrain.assets,checks.sha256]){
  for(const [file,hash] of Object.entries(sources))check(file,hash);
}
for(const sources of [grips.images,masks.assets])for(const [src,hash] of Object.entries(sources))check("public"+src,hash);
for(const [file,asset] of Object.entries(hosts.assets)){
  // The host harness can read a tracked illustration directly in a sparse checkout.
  if(existsSync(resolve(root,file)))check(file,asset.sha256);
  else{
    assert.match(file,/^public\//);
    const bytes=execFileSync("git",["-c","gc.auto=0","show","HEAD:"+file],{
      cwd:root,env:{...process.env,GIT_NO_LAZY_FETCH:"1"},maxBuffer:32*1024*1024});
    assert.equal(digest(bytes),asset.sha256,file);
  }
}
const atlas=json("app/game/data/fpsBossFacingV1.json");
assert.equal(new Set(atlas.map(s=>s.id)).size,8);
assert.equal(boss.fixture,true);
const publicFiles=new Map(Object.entries(checks.art));
for(const sheet of atlas){
  const cells=boss.results.filter(r=>r.roster===sheet.id&&r.cell!==null).map(r=>r.cell);
  assert.deepEqual(cells,[0,1,2,3,4,5,6,7,8],sheet.id);
  publicFiles.set(sheet.src,sheet.sha256);
  publicFiles.set(sheet.source,sheet.sourceSha256);
}
for(const [src,hash] of publicFiles){
  check("public"+src,hash);
  if(process.argv[2])check(resolve(process.argv[2],"."+src),hash);
}
assert.equal(publicFiles.size,checks.web.sha256MatchedInClient);
assert.equal(checks.regressions.tests,checks.regressions.pass);
assert.ok(checks.regressions.tests>0);
for(const key of ["fail","cancelled","skipped","todo"])assert.equal(checks.regressions[key],0);
for(const key of ["lint","web","typecheck"])assert.equal(checks[key].exit,0);
console.log(images.size,"vues et planches vérifiées,",hosts.checks.length,"contrôles en jeu,",publicFiles.size,"ressources graphiques.");
