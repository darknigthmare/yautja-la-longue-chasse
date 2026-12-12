/** Run at this revision. Optional argument points to a Vinext dist/client. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";

const root=fileURLToPath(new URL("../../",import.meta.url));
const dir="production/fps-hunt-20261212";
const read=file=>readFileSync(resolve(root,file));
const json=file=>JSON.parse(read(file));
const digest=file=>createHash("sha256").update(read(file)).digest("hex");
const check=(file,hash)=>assert.equal(digest(file),hash,file);
const poses=json(dir+"/poses/report.json"),crowd=json(dir+"/formation/report.json");
const active=json("app/game/data/fpsReferenceViewmodelsV1.json").entries;
const kits=json("app/game/data/modularWeaponKits.json").kits;
const cells=poses.results.flatMap(sheet=>sheet.cells);
const visuals=new Set(cells.map(cell=>cell.visual));
assert.equal(active.length,72);
assert.equal(cells.length,132);
assert.equal(new Set(cells.map(cell=>cell.modelId)).size,11);
assert.equal(visuals.size,12);
assert.equal(poses.results.length,9);
assert.equal(crowd.results.length,3);
for(const [folder,report] of [["poses",poses],["formation",crowd]]){
  for(const entry of report.results)check(dir+"/"+folder+"/"+entry.file,entry.sha256);
}
for(const {draws,positions} of crowd.results){
  assert.equal(draws,3);
  assert.ok(positions[0]===0&&positions[1]<0&&positions[2]>0);
}
const sources=new Set([
  "/game/assets/fps/terrain-v1/surface.png","/game/props/v4/foreground-ferns.png",
  "/game/backgrounds/jungle-depth-v4.webp","/game/sprites/v8/ecology/common/wandering-xeno-drone-sheet.png",
  "/game/assets/v3/actors/yautja/hunter/weapons/registered/arrow.webp",
  ...["cov/cov-ruin-pillar-02-broad","cov/cov-ruin-pillar-04-fallen","clm/clm-canyon-rock-face-01-straight",
    "plt/plt-sandstone-ledge-01-low-wide"].map(name=>"/game/assets/v19/biome-decor/desert/"+name+".webp"),
  ...["classic","avp","feral"].flatMap(family=>["a","b","c","d"].map(letter=>"/game/assets/fps/grips-v2/"+family+"-"+letter+".png")),
  ...[...visuals].map(id=>"/assets/produced-arsenal/"+id+".png"),
]);
for(const view of active){
  check("public"+view.src,view.sourceSha256);
  sources.add(view.src);
}
for(const kit of kits)if(visuals.has(kit.visualId)){
  for(const part of kit.parts){
    check("public"+part.src,part.sha256);
    sources.add(part.src);
  }
}
for(const src of sources){
  const hash=digest("public"+src);
  if(process.argv[2])check(resolve(process.argv[2],"."+src),hash);
}
console.log(sources.size,"ressources vérifiées",process.argv[2]?"dans le client compilé":"dans le dépôt");
const hosts=json(dir+"/hosts/report.json"),checks=json(dir+"/checks.json");
assert.equal(hosts.passed,true);
assert.deepEqual(hosts.errors,[]);
assert.equal(hosts.baseline,checks.sourceCommit);
for(const [file,sha] of Object.entries(hosts.sourceSha256))check(file,sha);
for(const [file,sha] of Object.entries(checks.sha256))check(file,sha);
for(const sample of [...hosts.captures,...hosts.comparison.sheets])check(dir+"/hosts/"+sample.file,sample.sha256);
assert.equal(hosts.checks.length,checks.browser.gameChecks);
assert.equal(hosts.captures.length,checks.browser.gameCaptures);
assert.equal(hosts.comparison.sheets.length,checks.browser.comparisons);
assert.equal(checks.web.sha256MatchedInClient,sources.size);
assert.equal(checks.regressions.tests,checks.regressions.pass);
assert.ok(checks.regressions.tests>0);
for(const check of [checks.lint,checks.web,checks.typecheck])assert.equal(check.exit,0);
console.log("Empreintes des sources et des captures conformes.");
