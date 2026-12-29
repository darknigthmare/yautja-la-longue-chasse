import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {SurfacePrograms} from '../app/game/spee/SurfacePrograms.ts';

function rig(parallel=true){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),queue=new SurfacePrograms();
  const surface=new T.Group(),distant=new T.Group();
  scene.add(surface,distant);
  const x=new T.Mesh(),y=new T.Mesh(),z=new T.Mesh(),shared=new T.Mesh(x.geometry,x.material);
  x.add(y);surface.add(x,z,shared);distant.add(new T.Mesh());
  let unlock;
  const launches=[],adopted=[];
  const renderer={
    getContext:()=>({isContextLost:()=>false}),
    extensions:{has:key=>key==='KHR_parallel_shader_compile'&&parallel},
    compile:(part,c,s)=>{assert.equal(parallel,false);renderer.compileAsync(part,c,s);},
    compileAsync:(part,c,s)=>{
      assert.equal(c,camera);assert.equal(s,scene);
      const group=[];part.traverse(o=>group.push(o));launches.push(group);
      return new Promise(resolve=>{unlock=resolve;});
    }
  };
  return {x,y,z,renderer,launches,adopted,surface,queue,
    done:async()=>{unlock();await Promise.resolve();},
    step:(ground=false,dt=.016)=>queue.step(renderer,camera,scene,ground,dt,
      ()=>ground?[z]:[surface],part=>part.traverseVisible(o=>adopted.push(o)))};
}

test('Surface · deux programmes par lot, cibles dédupliquées, un seul lot en vol',async()=>{
  for(const parallel of [true,false]){
    const {x,y,z,launches,adopted,surface,queue,step,done}=rig(parallel);
    step(false,.12);step(false,0);assert.equal(queue.waiting,3);assert.equal(launches.length,0);
    step();if(parallel){step();step();}
    assert.deepEqual(launches,[parallel?[x,y]:[x]]);assert.equal(queue.pending,parallel);
    assert.equal(x.parent,surface);assert.equal(y.parent,x);
    await done();
    for(let i=0;i<2&&queue.waiting;i++){step();await done();}
    assert.deepEqual(launches.flat(),[x,y,z]);assert.deepEqual(adopted,[x,y,z]);
    assert.deepEqual(queue.stats,{sent:3,batches:parallel?2:3,errors:0});
    assert.equal(queue.pending,false);step();assert.equal(queue.waiting,0);
  }
});

test('Surface · reprise à pied sans compilation globale, perte du contexte, incident et départ',async()=>{
  const {step,queue,launches,z,renderer,done}=rig();
  step(true);assert.equal(launches.length,0);
  renderer.getContext=()=>({isContextLost:()=>true});step(true);
  assert.equal(launches.length,0);
  renderer.getContext=()=>({isContextLost:()=>false});step(true);
  assert.deepEqual(launches,[[z]]);
  queue.dispose();await done();step(false);
  assert.equal(queue.waiting,0);assert.equal(launches.length,1);
  for(const compile of [()=>{throw Error('context lost');},()=>Promise.reject(Error('context lost'))]){
    const r=rig();r.renderer.compileAsync=compile;r.step();await Promise.resolve();
    assert.equal(r.queue.stats.errors,1);assert.equal(r.queue.waiting,0);r.step();assert.equal(r.queue.stats.batches,1);
  }
});
