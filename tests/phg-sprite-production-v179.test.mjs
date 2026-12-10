import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import test from "node:test";

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const ROOT_MANIFEST=join(ROOT,"docs/customization/phg-v179/PHG_SPRITE_PROMPT_MANIFEST_V179.json");
const files={
  body:"PROMPTS_CORPS_V179.md",
  slot:"PROMPTS_PIECES_V179.md",
  cosmetic:"PROMPTS_COSMETIQUES_V179.md",
  effect:"PROMPTS_ARMES_VFX_V179.md",
};
const load=async p=>readFile(join(ROOT,p),"utf8");
const manifest=JSON.parse(await readFile(ROOT_MANIFEST,"utf8"));

test("V179: 106 unique, sourced, not-yet-generated PHG sprite production prompts",()=>{
  assert.equal(manifest.schemaVersion,1);
  assert.equal(manifest.edition,"V179");
  assert.deepEqual(manifest.counts,{body:34,slot:26,cosmetic:34,effect:12,total:106});
  assert.equal(manifest.records.length,106);
  assert.equal(new Set(manifest.records.map(x=>x.id)).size,106);
  for(const entry of manifest.records){
    assert.equal(entry.visualCertification1to1,false,entry.id);
    assert.equal(entry.artStatus,"not-generated",entry.id);
    assert.equal(entry.referenceCapture,"missing-multiview-images",entry.id);
    assert.ok(entry.sourceUrl.startsWith("https://"),entry.id);
    assert.ok(entry.prompt.length>=3000,entry.id);
    for(const marker of ["SOURCES OBLIGATOIRES","FIDÉLITÉ / QA","FORMAT :","RIG ET SOURCE", "VUES :"]){
      assert.ok(entry.prompt.includes(marker),entry.id+": "+marker);
    }
    assert.equal(entry.views.includes("back"),true,entry.id);
    assert.ok(Array.isArray(entry.layers)&&entry.layers.length>0,entry.id);
    assert.ok(Array.isArray(entry.qa)&&entry.qa.length>=4,entry.id);
  }
});

test("V179 body and gap prompts cover every current V177 reference ID",async()=>{
  const source=await load("app/game/phgCustomizationReferencesV177.ts");
  const bodyIds=[...source.matchAll(/^\s*body\("([^"]+)",/gm)].map(m=>m[1]);
  const gapIds=[...source.matchAll(/\{\s*id:"([^"]+)",\s*label:"[^"]+",\s*status:/gm)].map(m=>m[1]);
  assert.equal(bodyIds.length,34);
  assert.equal(gapIds.length,26);
  for(const id of bodyIds)assert.ok(manifest.records.some(x=>x.id==="phg-body-"+id),id);
  for(const id of gapIds)assert.ok(manifest.records.some(x=>x.id==="phg-slot-"+id),id);
});

test("V179 important PHG equipment is distinct, not flattened into a single character sprite",()=>{
  const lookup=id=>manifest.records.find(x=>x.id===id);
  const feral=lookup("phg-body-feral")?.prompt;
  assert.match(feral,/bouclier/);
  assert.match(feral,/Crossbolt/);
  const jotun=lookup("phg-body-jotun")?.prompt;
  assert.match(jotun,/main amputée/);
  assert.match(jotun,/Shock Gauntlet/);
  const witch=lookup("phg-body-witch")?.prompt;
  assert.match(witch,/drone/);
  const father=lookup("phg-body-father")?.prompt;
  assert.match(father,/Yautja Sword/);
  assert.ok(lookup("phg-effect-feral-crossbolt-arrow"));
  assert.ok(lookup("phg-effect-feral-shield"));
  assert.ok(lookup("phg-effect-jotun-shock-wave"));
  assert.ok(lookup("phg-effect-witch-drone"));
  assert.ok(lookup("phg-effect-father-yautja-sword"));
  assert.ok(lookup("phg-slot-medicomp"));
  assert.ok(lookup("phg-slot-protheses"));
  assert.ok(lookup("phg-slot-dos"));
  assert.ok(lookup("phg-slot-tabard"));
});

test("V179 distinct cosmetics cannot share a misleading category",()=>{
  const id="phg-cosmetic-";
  const item=x=>manifest.records.find(v=>v.id===id+x);
  assert.equal(item("mask-tint-nova").category,"mask-tint");
  assert.equal(item("armor-nova").category,"armor-tint");
  assert.equal(item("skin-mottle-dread").category,"skin-pattern");
  assert.equal(item("predlocks-tank").category,"predlocks");
  assert.equal(item("mask-tank").category,"mask-shape");
  assert.equal(item("gear-witch-drone").category,"gear");
  assert.equal(item("weapon-dual-swords").category,"weapon");
});

test("V179 human Machiko and NECA variants are not silently reclassified as PHG races",async()=>{
  const doc=await load("docs/customization/phg-v179/PROMPTS_NECA_INTERMEDIAS_V179.md");
  assert.equal((doc.match(/^## \d\d — /gm)??[]).length,8);
  assert.match(doc,/Machiko est humaine/);
  assert.match(doc,/Hornhead/);
  assert.match(doc,/Spiked Tail/);
  assert.match(doc,/Alpha Predator/);
  assert.match(doc,/NE JAMAIS lui attribuer le squelette/);
});

test("V179 generator checks all Markdown and JSONL exports without rewriting them",async()=>{
  const check=spawnSync(process.execPath,["scripts/build-phg-sprite-prompt-pack-v179.mjs","--check"],{
    cwd:ROOT,encoding:"utf8",timeout:25000,
  });
  assert.equal(check.status,0,check.stderr||check.stdout);
  assert.match(check.stdout,/OK PROMPTS_CORPS_V179.md/);
  for(const [kind,name] of Object.entries(files)){
    const text=await load("docs/customization/phg-v179/"+name);
    const sections=(text.match(/^## \d\d — /gm)??[]).length;
    assert.equal(sections,manifest.counts[kind],name);
  }
  const lines=(await load("docs/customization/phg-v179/PHG_SPRITE_PROMPTS_V179.jsonl")).trim().split("\n");
  assert.equal(lines.length,106);
  assert.equal(new Set(lines.map(s=>JSON.parse(s).id)).size,106);
  assert.ok(lines.every(s=>JSON.parse(s).visualCertification1to1===false));
});

test("V179 single-prompt --id returns one full brief and not the whole 106-item pack",()=>{
  const run=spawnSync(process.execPath,["scripts/build-phg-sprite-prompt-pack-v179.mjs","--id","phg-body-jotun"],{
    cwd:ROOT,encoding:"utf8",timeout:25000,
  });
  assert.equal(run.status,0,run.stderr);
  assert.match(run.stdout,/Jotun\/Grendel/);
  assert.match(run.stdout,/SOURCES OBLIGATOIRES/);
  assert.ok(run.stdout.length<10000);
  assert.ok(!run.stdout.includes("MISSION EXACTE : reproduire le personnage/classe « Feral"));
});
