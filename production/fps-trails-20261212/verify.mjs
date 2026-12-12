/** Run at the revision of the captures. Optional argument points to dist/client. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root=fileURLToPath(new URL("../../",import.meta.url));
const dir="production/fps-trails-20261212";
const read=file=>readFileSync(resolve(root,file));
const json=file=>JSON.parse(read(file));
const digest=file=>createHash("sha256").update(read(file)).digest("hex");
const check=(file,hash)=>assert.equal(digest(file),hash,file);
const poses=json(dir+"/studies/report.json"),atlas=json("app/game/data/fpsEnemyFacingV1.json");
const hosts=json(dir+"/hosts/report.json"),checks=json(dir+"/checks.json");
assert.equal(hosts.passed,true);
assert.deepEqual(hosts.errors,[]);
assert.equal(hosts.baseline,checks.sourceCommit);
assert.equal(atlas.length,9);
assert.equal(poses.fixture,true);
assert.equal(poses.results.length,15);
const sources=new Set();
for(const sheet of atlas){
  const example=poses.results.find(sample=>sample.id===sheet.id);
  assert.ok(example,sheet.id);
  assert.deepEqual(example.views.map(view=>view.cells),[[0,3,6],[1,4,7],[2,5,8]]);
  for(const [src,sha] of [[sheet.src,sheet.sha256],[sheet.source,sheet.sourceSha256]]){
    check("public"+src,sha);
    if(process.argv[2])check(resolve(process.argv[2],"."+src),sha);
    sources.add(src);
  }
}
assert.equal(sources.size,checks.web.sha256MatchedInClient);
for(const [file,sha] of Object.entries({...hosts.sourceSha256,...checks.sha256}))check(file,sha);
for(const {file,sha256} of poses.results)check(dir+"/studies/"+file,sha256);
const frames=new Map(hosts.captures.map(sample=>[sample.file,sample.sha256]));
assert.equal(frames.size,hosts.captures.length);
for(const [file,hash] of frames)check(dir+"/hosts/"+file,hash);
for(const sheet of hosts.comparison.sheets){
  check(dir+"/hosts/"+sheet.file,sheet.sha256);
  for(const source of sheet.sources)assert.equal(frames.get(source.file),source.sha256,source.file);
}
assert.equal(hosts.checks.length,checks.browser.gameChecks);
assert.equal(hosts.captures.length,checks.browser.gameCaptures);
assert.equal(hosts.comparison.sheets.length,4);
assert.equal(checks.regressions.tests,checks.regressions.pass);
assert.ok(checks.regressions.tests>0);
for(const key of ["fail","cancelled","skipped","todo"])assert.equal(checks.regressions[key],0);
for(const key of ["lint","web","typecheck"])assert.equal(checks[key].exit,0);
console.log("Empreintes conformes pour",frames.size,"captures de jeu, 4 planches, 15 études et",sources.size,"ressources graphiques.");
