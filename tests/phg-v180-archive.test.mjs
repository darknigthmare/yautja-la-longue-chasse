import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root=resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir=join(root,"art-source/phg-v180/archive");
const base="YAUTJA_PHG_V180_SPRITES_DRAFT.zip";
const expectedHash="4cb9ae024ebc011661d27301524f217cbee4195b116eccf785cd777fbbb6a459";

test("V180: eleven binary parts preserve a single 6,040,784-byte image archive",async()=>{
  let total=0;
  for(let i=1;i<=11;i++){
    const filename=base+".part"+String(i).padStart(2,"0");
    const size=(await stat(join(dir,filename))).size;
    assert.equal(size,i===11?142544:589824,filename);
    total+=size;
  }
  assert.equal(total,6040784);
});

test("V180: archive joins byte-for-byte with its verified SHA256",()=>{
  const run=spawnSync(process.execPath,["scripts/restore-phg-v180-candidates.mjs","--check"],{
    cwd:root,encoding:"utf8",timeout:25000,
  });
  assert.equal(run.status,0,run.stderr||run.stdout);
  assert.ok(run.stdout.includes(expectedHash));
  assert.match(run.stdout,/6,040,784 bytes|6040784 bytes/);
});

test("V180: restoration does not imply 1to1 fidelity or ship to production",async()=>{
  const guide=await readFile(join(root,"docs/customization/phg-v180/README.md"),"utf8");
  assert.match(guide,/non validées/);
  assert.match(guide,/40/);
  assert.match(guide,/1:1/);
  assert.match(guide,/Aucun script ne copie ces candidats vers/);
  const script=await readFile(join(root,"scripts/restore-phg-v180-candidates.mjs"),"utf8");
  assert.doesNotMatch(script,/public\/game\/sprites/);
  assert.doesNotMatch(script,/validated\s*[:=]\s*true/);
});
