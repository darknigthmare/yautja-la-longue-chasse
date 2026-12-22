import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({stdin:{contents:`export * from './app/game/modularWeapons.ts';export * from './app/game/modularWeaponInspection.ts';`,
  loader:'ts',resolveDir:root},bundle:true,write:false,format:'esm',platform:'node',target:'es2022',logLevel:'silent'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const transform=(matrix,x,y)=>({x:matrix.a*x+matrix.c*y+matrix.e,y:matrix.b*x+matrix.d*y+matrix.f});
const inside=(b,p)=>p.x>=b.x-1e-8&&p.x<=b.x+b.width+1e-8&&p.y>=b.y-1e-8&&p.y<=b.y+b.height+1e-8;
function assertContained(kit,pose,bounds){
  assert.ok(Object.values(bounds).every(Number.isFinite)&&bounds.width>0&&bounds.height>0,kit.id+' finite camera');
  for(const {part,matrix}of m.solveModularWeapon(kit,pose)){
    for(const [x,y]of [[0,0],[part.sourceRect.width,0],[0,part.sourceRect.height],[part.sourceRect.width,part.sourceRect.height]])
      assert.ok(inside(bounds,transform(matrix,x,y)),kit.id+':'+part.id+' complete transformed part');
    const radius=Math.min(kit.width,kit.height)*.008+2;
    const px=part.pivot.x-part.sourceRect.x,py=part.pivot.y-part.sourceRect.y;
    for(const [x,y]of [[px-radius,py-radius],[px+radius,py-radius],[px-radius,py+radius],[px+radius,py+radius]])
      assert.ok(inside(bounds,transform(matrix,x,y)),kit.id+':'+part.id+' complete pivot');
    assert.ok(Math.abs(Math.hypot(matrix.a,matrix.b)-1)<1e-10,kit.id+' common native scale');
  }
}

test('every installed kit stays completely framed in deployed, retracted and exploded inspection poses',()=>{
  for(const kit of m.MODULAR_WEAPON_KITS)for(const deployment of [0,.5,1])for(const explode of [0,1])for(const phase of [0,.25,.5,.75,.875]){
    const pose={deployment,explode,phase,attack:1};
    assertContained(kit,pose,m.modularWeaponInspectionBounds(kit,pose));
  }
});

test('one stable chain-cycle frame contains all 257 tested phases without changing native transforms',()=>{
  for(const kit of m.MODULAR_WEAPON_KITS.filter(k=>k.parts.some(p=>p.joint.type==='chain'))){
    for(const deployment of [0,1])for(const explode of [0,1]){
      const bounds=m.modularWeaponInspectionBounds(kit,{deployment,explode,attack:1,phase:0},true);
      for(let n=0;n<=256;n++)assertContained(kit,{deployment,explode,attack:1,phase:n/256},bounds);
    }
  }
});

// The baseline of 8 December was measured before the plasmacaster folded against the back. Its rows are
// replayed with the joints of that day; the current joints must stay completely framed as well.
const baselineJoints={'wolf-plasma-caster-avpr':{'support-arm':{closedDegrees:-14,minimum:-14},
  cannon:{closedDegrees:-12,minimum:-12,maximum:10}}};
function kitAtBaseline(kit){
  const joints=baselineJoints[kit.id];if(!joints)return kit;
  for(const id of Object.keys(joints))assert.ok(kit.parts.some(part=>part.id===id),kit.id+':'+id+' still exists');
  return {...kit,parts:kit.parts.map(part=>joints[part.id]?{...part,joint:{...part.joint,...joints[part.id]}}:part)};
}

test('the formerly clipped native alpha pixels of nine existing models are now in frame',async()=>{
  const baseline=JSON.parse(await readFile(root+'production/modular-weapons-20261207/qa/inspector-20261208/before-clipping.json','utf8'));
  const affected=baseline.results.filter(row=>row.clippedPositiveAlphaPixels>0);assert.equal(affected.length,9);
  for(const row of affected){
    const current=m.modularWeaponKit(row.id),replayed=kitAtBaseline(current);
    for(const kit of new Set([replayed,current])){
      const bounds=m.modularWeaponInspectionBounds(kit,row.pose),pad=Math.min(kit.width,kit.height)*.32;
      const old={x:-pad,y:-pad,width:kit.width+2*pad,height:kit.height+2*pad};let oldClipped=0;
      for(const {part,matrix}of m.solveModularWeapon(kit,row.pose)){
        const {data,info}=await sharp(root+'public'+part.src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
        for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>0){
          const point=transform(matrix,x+.5,y+.5);if(!inside(old,point))oldClipped++;
          assert.ok(inside(bounds,point),kit.id+' visible native pixel retained');
        }
      }
      if(kit===replayed)assert.equal(oldClipped,row.clippedPositiveAlphaPixels,kit.id+' reproduced baseline clipping');
    }
  }
});
