import { assertProducedArsenalSourceCompositionV329 } from "./helpers/produced-arsenal-sources-v329.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {build} from "esbuild";
import sharp from "sharp";

const bundle=await build({stdin:{contents:`
  export * from './app/game/fps/fpsArsenalV1';
  export {PRODUCED_ARSENAL,PRODUCED_ARSENAL_ASSETS} from './app/game/producedArsenal';
  export {MODULAR_WEAPON_KITS} from './app/game/modularWeapons';
  export {WEAPONS,PREPARED_WEAPONS,GEAR} from './app/game/data';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const resolve=(id,modelId,kind="weapon",state)=>m.resolveFpsArsenalItemV1({kind,id,modelId,...(state?{state}:{})},{});

test("every native weapon and tool resolves an identifiable original/default item without granting any gameplay state",()=>{
  assert.equal(m.WEAPONS.length,20);assert.equal(m.PREPARED_WEAPONS.length,1);assert.equal(m.GEAR.length,6);
  for(const [kind,catalogue]of [["weapon",m.WEAPONS],["gear",m.GEAR]])for(const definition of catalogue){
    const item=resolve(definition.id,undefined,kind);
    assert.ok(item,`${kind} ${definition.id}`);assert.equal(item.id,definition.id);assert.equal(item.kind,kind);
    assert.ok(item.visuals.length>0&&item.label.length>0);
    for(const forbidden of ["damage","ammo","charges","owned","unlocked","inventory","cooldown","energyCost"])assert.equal(Object.hasOwn(item,forbidden),false,forbidden);
  }
  assert.equal(m.PREPARED_WEAPONS[0].id,"laser-mine");
  assert.equal(resolve("laser-mine"),null,"the native prepared mine has no authored artwork and must not borrow a different weapon");
});

test("all 242 composed produced models retain their binding and every authored main state, including all 63 currently selected exact kits",()=>{
  assertProducedArsenalSourceCompositionV329(m);assert.equal(m.MODULAR_WEAPON_KITS.length,64);
  assert.equal(m.MODULAR_WEAPON_KITS.filter(kit=>kit.id!=="city-neca-short-mount-study-v261").length,63);
  assert.equal(m.MODULAR_WEAPON_KITS.filter(kit=>kit.id==="city-neca-short-mount-study-v261").length,1);
  const kits=new Set(),assets=new Set(),before=JSON.stringify(m.PRODUCED_ARSENAL);
  for(const entry of m.PRODUCED_ARSENAL){
    const item={...entry.binding,modelId:entry.id},resolved=m.resolveFpsArsenalItemV1(item,{});
    assert.ok(resolved,entry.id);assert.equal(resolved.modelId,entry.id);assert.equal(resolved.source,"produced");
    assert.equal(resolved.visuals[0].id,entry.defaultAssetId,entry.id+" keeps its authored default");
    for(const state of resolved.availableStates){
      const variant=m.resolveFpsArsenalItemV1({...item,state},{});assert.ok(variant,entry.id+":"+state);
      for(const visual of variant.visuals){
        assert.ok(["main","paired"].includes(visual.role));assert.ok(visual.src.startsWith("/assets/produced-arsenal/"));assets.add(visual.id);
        assert.ok(visual.bounds.width>0&&visual.bounds.height>0);
        assert.ok(visual.bounds.x>=0&&visual.bounds.y>=0&&visual.bounds.x+visual.bounds.width<=visual.width&&visual.bounds.y+visual.bounds.height<=visual.height);
        assert.ok(Number.isFinite(visual.pivot.x)&&Number.isFinite(visual.pivot.y));
        if(visual.kit){
          kits.add(visual.kit.id);assert.equal(visual.kit.visualId,visual.id);
          assert.equal(visual.kit.width,visual.width);assert.equal(visual.kit.height,visual.height);
          for(const part of visual.kit.parts)assert.ok(variant.assetPaths.includes(part.src),entry.id+" preloads its exact kit part");
        }
      }
    }
  }
  assert.equal(kits.size,63);assert.equal(assets.size,248);
  assert.ok(kits.has("city-neca-short-mount-study-v261"));
  assert.deepEqual(m.MODULAR_WEAPON_KITS.filter(kit=>!kits.has(kit.id)).map(kit=>kit.id),["war-club-phg"],
    "the archived War Club kit cannot replace the revised V280 source");
  const warClub=resolve("heavy-melee","war-club-phg");
  assert.equal(warClub.visuals[0].id,"war-club-phg-v280");assert.equal(warClub.visuals[0].kit,null);
  assert.equal(JSON.stringify(m.PRODUCED_ARSENAL),before,"lookup must not rewrite source registrations or state tables");
});

test("authored folded, coiled and deployed views change the actual source rather than renaming a default picture",()=>{
  for(const [id,model,state]of [
    ["combistick","city-combistick","folded"],["whip","dek-whip-neca","coiled"],
    ["sword","kwei-combi-sword-neca","folded"],["wrist-shield","feral-wrist-shield","folded"],
    ["wrist-gauntlet","jungle-wrist-gauntlet","deployed"],
  ]){
    const rest=resolve(id,model),changed=resolve(id,model,"weapon",state);
    assert.notEqual(changed.visuals[0].src,rest.visuals[0].src,model);
    assert.equal(changed.resolvedState,state);assert.equal(changed.usedStateFallback,false);
  }
  const unsupported=resolve("wristblades","ahab-wrist-blades-neca","weapon","folded");
  assert.equal(unsupported.usedStateFallback,true);assert.equal(unsupported.resolvedState,"extended");
  assert.equal(unsupported.availableStates.includes("folded"),false,"unavailable folded artwork cannot be advertised as authored");
});

test("paired Alpha blades remain one model and no sheath, projectile, blast or mounting illustration becomes the held item",()=>{
  const pair=resolve("wristblades","alpha-wrist-blades");
  assert.deepEqual(pair.visuals.map(v=>v.role),["main","paired"]);
  assert.equal(pair.visuals.length,2);assert.equal(pair.modelId,"alpha-wrist-blades");
  for(const [id,model,excluded]of [
    ["sword","golden-angel-sword",["golden-angel-back-scabbard"]],
    ["sword","hornhead-champion-sword-neca",["hornhead-back-sheath-neca"]],
    ["grappling-hook","lasershot-assault-cannon-neca",["lasershot-grappling-hook-neca-r2"]],
    ["plasma-caster","jungle-plasmacaster",["jungle-plasmacaster-support","jungle-plasmacaster-blast"]],
    ["combistick","feral-combistick",["feral-combistick-blade-half-neca"]],
  ]){
    const item=resolve(id,model),paths=m.fpsArsenalAssetPathsV1({kind:"weapon",id,modelId:model},{},{allStates:true});
    for(const forbidden of excluded){assert.ok(item.visuals.every(v=>v.id!==forbidden));assert.ok(!paths.includes(`/assets/produced-arsenal/${forbidden}.png`));}
  }
});

test("all six actual tools resolve with native gear identity, including four produced models and three measured legacy devices",()=>{
  const entries=m.PRODUCED_ARSENAL.filter(e=>e.binding.kind==="gear");assert.equal(entries.length,4);
  for(const e of entries){const item=resolve(e.binding.id,e.id,"gear");assert.equal(item.modelId,e.id);assert.equal(item.kind,"gear");}
  for(const id of ["motion-sensor","audio-decoy","snare"]){const item=resolve(id,undefined,"gear");assert.equal(item.source,"legacy");assert.equal(item.visuals[0].registration.anchor,"hand-grip");}
  const net=resolve("netgun",undefined,"gear");assert.equal(net.source,"legacy");assert.ok(net.visuals[0].muzzle);
  for(const id of ["wolf-cleaner","wolf-trace-syringe"])assert.equal(resolve(id,undefined,"gear").source,"produced");
});

test("unknown, cross-family and URL-shaped model IDs fail closed without borrowing another item or mutating appearance",()=>{
  const appearance=Object.freeze({producedArsenalSelections:Object.freeze({sword:"samurai-katana-phg",netgun:"city-net-launcher"})});
  const before=JSON.stringify(appearance),selected=m.resolveFpsArsenalItemV1({kind:"gear",id:"netgun"},appearance);
  assert.equal(selected.modelId,"city-net-launcher");
  for(const modelId of ["https://example.test/x.png","../../secret","nonexistent","samurai-katana-phg"]){
    const item={kind:"gear",id:"netgun",modelId};assert.equal(m.resolveFpsArsenalItemV1(item,appearance),null);
    assert.deepEqual(m.fpsArsenalAssetPathsV1(item,appearance,{allStates:true}),[]);
  }
  for(const item of [{kind:"weapon",id:"netgun"},{kind:"gear",id:"sword"},{kind:"weapon",id:"sword",state:"url"},{kind:"fieldTool",id:"medicomp"}])assert.equal(m.resolveFpsArsenalItemV1(item,appearance),null);
  assert.equal(JSON.stringify(appearance),before);
});

test("preload paths share the resolver's state choices and preserve the original legacy identities",()=>{
  for(const [id,expected]of [["wristblades","legacy-blades"],["combistick","legacy-combi"],["plasma-caster","legacy-caster"],["smart-disc","legacy-disc"],["yautja-bow","legacy-bow"]]){
    const item=resolve(id);assert.equal(item.visuals[0].id,expected);
    assert.deepEqual(m.fpsArsenalAssetPathsV1({kind:"weapon",id}),item.assetPaths);
  }
  const folded=resolve("combistick",undefined,"weapon","folded");
  assert.equal(folded.visuals[0].id,"legacy-combi-folded");assert.equal(folded.resolvedState,"folded");
  const item={kind:"weapon",id:"combistick",modelId:"city-combistick"};
  const paths=m.fpsArsenalAssetPathsV1(item,{},{allStates:true});
  assert.ok(paths.includes("/assets/produced-arsenal/city-combistick-collapsed.png"));
  assert.ok(paths.includes("/assets/produced-arsenal/city-combistick-extended.png"));
  assert.equal(paths.length,new Set(paths).size);
});

test("all four native tool source images contain their measured pivots and complete nonempty crops",async()=>{
  for(const id of ["netgun","motion-sensor","audio-decoy","snare"]){
    const visual=resolve(id,undefined,"gear").visuals[0],source=await readFile("public"+visual.src);
    const {data,info}=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,visual.width);assert.equal(info.height,visual.height);
    assert.ok(data[(visual.pivot.y*info.width+visual.pivot.x)*info.channels+3]>=250,id+" pivot must be on the device, not blank canvas");
    const b=visual.bounds;
    for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*info.channels+3]>0)assert.ok(x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height,id+" bounds retain every native alpha texel");
  }
});
