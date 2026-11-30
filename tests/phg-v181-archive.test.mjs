import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root,"art-source/phg-v181/archive");
const file = "YAUTJA_PHG_V181_DRAFT.zip";
const expectedHash="e7eeb72b3e290158276f25b38a3896fa79c5428762a1043c99a9dc5e7338da27";

test("V181 all five binary archive portions are complete",async()=>{
 let total=0;
 for(let p=1;p<=5;p++){
  const length=(await stat(join(dir,file+".part"+String(p).padStart(2,"0")))).size;
  assert.equal(length,p===5?373647:589824);
  total+=length;
 }
 assert.equal(total,2732943);
});
test("V181 rebuild input bytes pass SHA-256 without writing runtime files",()=>{
 const r=spawnSync(process.execPath,["scripts/restore-phg-v181-candidates.mjs","--check"],{cwd:root,encoding:"utf8",timeout:60000});
 assert.equal(r.status,0,r.stderr||r.stdout);
 assert.match(r.stdout,new RegExp(expectedHash));
 assert.match(r.stdout,/2732943 bytes/);
});
test("V181 documentation preserves draft status, scope and official provenance",async()=>{
 const readme=await readFile(join(root,"docs/customization/phg-v181/README.md"),"utf8");
 assert.match(readme,/15 PNG RGBA/);
 assert.match(readme,/1024×1536/);
 assert.match(readme,/not.*certifi|non.*certifi/i);
 assert.match(readme,/prothèse/);
 assert.match(readme,/bras gauche/);
 const restore=await readFile(join(root,"scripts/restore-phg-v181-candidates.mjs"),"utf8");
 assert.doesNotMatch(restore,/public\/game\/sprites/);
 assert.match(restore,/work-local\/phg-v181/);
});

test("V181 preview is a transparent 256x384 PNG displayed as draft, not an equipped morph",async()=>{
 const png=await readFile(join(root,"public/game/assets/v181/draft/berserker-f-3q-unmasked.png"));
 assert.equal(png.subarray(1,4).toString("ascii"),"PNG");
 assert.equal(png.readUInt32BE(16),256);
 assert.equal(png.readUInt32BE(20),384);
 assert.equal(png[25],6,"RGBA PNG required");
 const forge=await readFile(join(root,"app/game/HunterPieceForgeV146.tsx"),"utf8");
 assert.match(forge,/data-phg-v181-candidate/);
 assert.match(forge,/src="\/game\/assets\/v181\/draft\/berserker-f-3q-unmasked\.png"/);
 assert.match(forge,/non sélectionnable/);
 assert.match(forge,/ne remplace pas la Huntress actuellement affichée/);
});

test("V181: one-asset-per-output rebuild prompts cover 11 separate original classes and gear states",async()=>{
 const doc=await readFile(join(root,"docs/customization/phg-v181/PROMPTS_RECONSTRUCTION_HQ.md"),"utf8");
 const count=(doc.match(/^## \d+\. /gm)||[]).length;
 assert.equal(count,11);
 for(const name of ["berserker-f-front-unmasked","berserker-f-profile-left","berserker-f-profile-right",
  "berserker-f-back","jotun-cyber-hand","jotun-shock-gauntlet","jotun-sonic-wave",
  "feral-shield-folded","feral-shield-deployed","feral-crossbolt-gun","backpack-true-rear-harness"]){
  assert.ok(doc.includes(name),name);
 }
 assert.match(doc,/UN SEUL ASSET PAR IMAGE/);
 assert.match(doc,/aucun.*validated/i);
});
