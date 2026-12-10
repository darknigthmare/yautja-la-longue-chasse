import assert from "node:assert/strict";
import test from "node:test";
import {build,stop} from "esbuild";
const bundle=await build({stdin:{contents:`export * from './app/game/isles/islesPlasmaLockV284';
export {stepHuntPlasmaLock} from './app/game/systems/huntPlasmaTargeting';`,resolveDir:process.cwd(),loader:"ts"},
  bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));stop();
const input=(extra={})=>({origin:{x:10,y:1.35,z:10},target:{id:"human",x:10,y:0,z:30,health:100},dt:.1,
  enabled:true,stabilized:false,maximumRange:35,clear:()=>true,...extra});

test("the three-dimensional adapter uses the native acquisition clock",()=>{
  const native=G.stepHuntPlasmaLock(null,{origin:{x:0,y:0},aimPoint:{x:800,y:0},maximumRange:1400,
    targets:[{id:"human",x:782,y:-15.12,width:36,height:36,active:true,alive:true}],deltaSeconds:.1,isBlocked:()=>false});
  const actual=G.stepIslesPlasmaLockV284(null,input());
  assert.equal(actual.progress,native.progress);assert.deepEqual(actual.point,{x:10,y:1,z:30});
  const stable=G.stepIslesPlasmaLockV284(null,input({stabilized:true}));
  assert.equal(stable.progress,actual.progress*1.4);
  assert.equal(G.stepIslesPlasmaLockV284(actual,input({dt:.28})).progress,1);
  assert.equal(G.stepIslesPlasmaLockV284(stable,input({stabilized:true,dt:.18})).progress,1);
});

test("stabilization cannot extend range, including targets outside a three-dimensional sphere",()=>{
  for(const stabilized of [false,true]){
    assert.equal(G.stepIslesPlasmaLockV284(null,input({stabilized,target:{id:"far",x:10,y:0,z:46}})),null);
    assert.equal(G.stepIslesPlasmaLockV284(null,input({stabilized,target:{id:"high",x:10,y:29,z:40}})),null);
    assert.ok(G.stepIslesPlasmaLockV284(null,input({stabilized,target:{id:"near",x:10,y:0,z:44}})));
  }
});

test("mask permission, actual obstruction, death and target changes invalidate the old lock",()=>{
  const locked=G.stepIslesPlasmaLockV284(null,input({dt:1}));assert.equal(locked.progress,1);
  for(const extra of [{enabled:false},{clear:()=>false},{target:null},{target:{id:"human",x:10,y:0,z:30,health:0}},
    {target:{id:"human",x:NaN,y:0,z:30}}])assert.equal(G.stepIslesPlasmaLockV284(locked,input(extra)),null);
  const changed=G.stepIslesPlasmaLockV284(locked,input({target:{id:"second",x:10,y:0,z:30,health:80},dt:.01}));
  assert.equal(changed.targetId,"second");assert.ok(changed.progress<.03);
});

test("render-sized zero or invalid time cannot add lock progress",()=>{
  const prior=G.stepIslesPlasmaLockV284(null,input()),copy=structuredClone(prior);
  for(const dt of [0,-5,NaN])assert.equal(G.stepIslesPlasmaLockV284(prior,input({dt})).progress,prior.progress);
  assert.deepEqual(prior,copy);
});
