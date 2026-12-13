import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({stdin:{contents:`export * from './app/game/modularWeapons.ts';
  export * from './app/game/producedArsenal.ts';
  export {defaultSave} from './app/game/save.ts';export {WEAPONS,GEAR} from './app/game/data.ts';`,loader:'ts',resolveDir:root},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2022',logLevel:'silent'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const raw=JSON.parse(await readFile(root+'app/game/data/modularWeaponKits.json','utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

test('every installed part exactly reconstructs its native master with no overlapping or missing pixels',async()=>{
  assert.equal(m.MODULAR_WEAPON_KITS.length,raw.kits.length);
  assert.ok(raw.kits.length>=6);
  for(const kit of m.MODULAR_WEAPON_KITS){
    const masterBytes=await readFile(root+'public'+kit.masterSrc);
    assert.equal(hash(masterBytes),kit.masterSha256,kit.id+' immutable master');
    const {data:master,info}=await sharp(masterBytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,kit.width);assert.equal(info.height,kit.height);
    const asset=m.PRODUCED_ARSENAL_ASSETS.find(a=>a.id===kit.visualId);
    const threshold=asset.boundsAlphaMinimum??128;
    assert.equal(threshold,kit.visualId==='city-neca-short-mount-study-v261'?24:128,kit.id+' source alpha threshold');
    let left=kit.width,top=kit.height,right=-1,bottom=-1;
    for(let y=0;y<kit.height;y++)for(let x=0;x<kit.width;x++)if(master[(y*kit.width+x)*4+3]>=threshold){
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    assert.deepEqual(asset.bounds,{x:left,y:top,width:right-left+1,height:bottom-top+1},kit.id+' catalogue alpha>='+threshold+' placement bounds');
    const assembled=Buffer.alloc(master.length),assigned=new Uint8Array(kit.width*kit.height);
    for(const {part,matrix} of m.solveModularWeapon(kit)){
      assert.deepEqual(matrix,{a:1,b:0,c:0,d:1,e:part.sourceRect.x,f:part.sourceRect.y},kit.id+':'+part.id+' native rest pose');
      const bytes=await readFile(root+'public'+part.src);
      assert.equal(hash(bytes),part.sha256);assert.equal(bytes.length,part.bytes);
      const {data,info:partInfo}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
      assert.equal(partInfo.width,part.sourceRect.width);assert.equal(partInfo.height,part.sourceRect.height);
      let visible=0;
      for(let y=0;y<partInfo.height;y++)for(let x=0;x<partInfo.width;x++){
        const from=(y*partInfo.width+x)*4;if(!data[from+3])continue;
        const pixel=(y+part.sourceRect.y)*kit.width+x+part.sourceRect.x;
        assert.equal(assigned[pixel],0,kit.id+' double ownership');assigned[pixel]=1;visible++;
        data.copy(assembled,pixel*4,from,from+4);
      }
      assert.equal(visible,part.visiblePixels);
    }
    for(let i=0;i<master.length;i+=4){
      assert.equal(assembled[i+3],master[i+3],kit.id+' alpha');
      if(master[i+3])assert.ok(assembled.subarray(i,i+4).equals(master.subarray(i,i+4)),kit.id+' visible RGBA');
    }
  }
});

test('invalid graph, duplicated identity, non-finite motion and false source scale fail closed',()=>{
  const first=structuredClone(raw.kits[0]);
  assert.equal(m.compileModularWeaponKits({schemaVersion:1,kits:[first,first]}).length,0);
  for(const damage of [k=>k.sourceScale=.5,k=>k.width=NaN,k=>k.parts[0].parentId=k.parts.at(-1).id,
    k=>k.parts[1].id=k.parts[0].id,k=>k.parts[0].joint.travel=Infinity,k=>k.parts[0].sourceRect.x=-1,
    k=>k.parts[0].src='/outside.png',k=>k.parts[0].joint={type:'hinge',minimum:20,maximum:-20}]){
    const broken=structuredClone(first);damage(broken);
    assert.equal(m.compileModularWeaponKits({schemaVersion:1,kits:[broken]}).length,0);
  }
});

test('child hinges follow their parent pivot while common source scale remains unchanged',()=>{
  const original=raw.kits[0],parts=original.parts.slice(0,3).map(p=>structuredClone(p));
  parts[0].joint={type:'hinge',closedDegrees:90,openDegrees:0};parts[0].pivot={x:100,y:100};
  parts[0].parentId=null;parts[1].parentId=parts[0].id;parts[1].joint={type:'hinge',closedDegrees:30,openDegrees:0};
  parts[1].pivot={x:150,y:100};parts[2].parentId=parts[1].id;parts[2].joint={type:'fixed'};
  const solved=m.solveModularWeapon({...original,parts},{deployment:0});
  const parent=solved.find(p=>p.part.id===parts[0].id).masterMatrix;
  const child=solved.find(p=>p.part.id===parts[1].id).masterMatrix;
  const point=(matrix,p)=>({x:matrix.a*p.x+matrix.c*p.y+matrix.e,y:matrix.b*p.x+matrix.d*p.y+matrix.f});
  const expected=point(parent,parts[1].pivot),actual=point(child,parts[1].pivot);
  assert.ok(Math.abs(actual.x-expected.x)<1e-10&&Math.abs(actual.y-expected.y)<1e-10);
  assert.ok(Math.abs(expected.x-100)<1e-10&&Math.abs(expected.y-150)<1e-10);
  for(const {matrix:a} of solved){
    assert.ok(Math.abs(Math.hypot(a.a,a.b)-1)<1e-10);assert.ok(Math.abs(Math.hypot(a.c,a.d)-1)<1e-10);
    assert.ok(Math.abs(a.a*a.d-a.b*a.c-1)<1e-10);
  }
});

test('bad pose values are bounded without corrupting the part graph',()=>{
  for(const kit of m.MODULAR_WEAPON_KITS){
    assert.deepEqual(m.solveModularWeapon(kit,{deployment:Infinity,recoil:NaN,attack:NaN,phase:Infinity,explode:NaN}),m.solveModularWeapon(kit));
    for(const {matrix:a} of m.solveModularWeapon(kit,{deployment:-5,recoil:8,attack:40,phase:.7,explode:2}))
      assert.ok(Object.values(a).every(Number.isFinite));
  }
});

test('a complete cannon and a separate support never occupy the same attachment twice',()=>{
  const save=m.defaultSave('2026-12-07T12:00:00Z');save.inventory.unlockedWeaponIds=m.WEAPONS.map(w=>w.id);
  save.inventory.unlockedGearIds=m.GEAR.map(g=>g.id);
  const arm=m.equipProducedArsenal(save,'jungle-articulated-arm');assert.equal(arm.ok,true);
  const full=m.equipProducedArsenal(arm.save,'wolf-plasma-caster-avpr');assert.equal(full.ok,true);
  assert.equal(full.save.loadout.weaponIds.includes('articulated-arm'),false);
  const back=m.equipProducedArsenal(full.save,'jungle-articulated-arm');assert.equal(back.ok,true);
  assert.equal(back.save.loadout.weaponIds.includes('articulated-arm'),true);
  const cannon=m.producedArsenalVisualFor(back.save.appearance,'plasma-caster');
  assert.equal(m.producedArsenalCasterIncludesMount(cannon),false);
  assert.deepEqual(back.save.inventory,save.inventory);
});

test('a separated support keeps the exact native pixels and shared scale of its parent assembly',async()=>{
  for(const kit of raw.kits.filter(k=>k.sourceMasterId)){
    const parent=raw.kits.find(k=>k.id===kit.sourceMasterId);assert.ok(parent);
    const child=await sharp(root+'public'+kit.masterSrc).ensureAlpha().raw().toBuffer();
    const master=await sharp(root+'public'+parent.masterSrc).ensureAlpha().raw().toBuffer();
    assert.equal(child.length,master.length);
    for(let i=0;i<child.length;i+=4)if(child[i+3])assert.ok(child.subarray(i,i+4).equals(master.subarray(i,i+4)));
    const a=m.PRODUCED_ARSENAL_ASSETS.find(v=>v.id===kit.id),b=m.PRODUCED_ARSENAL_ASSETS.find(v=>v.id===parent.id);
    assert.ok(Math.abs(m.producedArsenalRigPlacement(a).scale-m.producedArsenalRigPlacement(b).scale)<1e-8);
  }
});
