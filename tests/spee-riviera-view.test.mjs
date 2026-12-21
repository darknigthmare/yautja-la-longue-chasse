import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { MONACO } from '../app/game/spee/geo.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';

const bundle=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export * as T from 'three';
    export { Terrain } from './app/game/spee/Terrain';
    export { rivieraBlocks,streetMap,streetDetail,focusStreets } from './app/game/spee/osmView';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {T,Terrain,rivieraBlocks,streetMap,streetDetail,focusStreets}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const site={...MONACO,id:'riviera'};
const model=createTerrain(site);

test('Riviera keeps each real footprint in one cell and restores the local ground and trim after a flight',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.05,6000);
  const view=new Terrain(scene,site,model);
  const buildings=scene.getObjectByName('osm-buildings');
  const cells=buildings.children.slice();
  assert.ok(cells.length>5);
  const roofs=new Map();
  const key=(x,y,z)=>[x,y,z].map(Math.fround).join(',');
  for (const b of model.city.buildings) for(const ring of [b.ring,...b.holes]) {
    for(const {x,z} of ring) {
      const k=key(x,b.roof,z);
      roofs.set(k,(roofs.get(k)??0)+1);
    }
  }
  for(const cell of cells) {
    const {position,district}=cell.geometry.attributes;
    for(let i=0;i<position.count;i++) {
      if(district.getX(i)!==4) continue;
      const k=key(position.getX(i),position.getY(i),position.getZ(i));
      const count=roofs.get(k);
      assert.ok(count>0);
      if(count===1) roofs.delete(k);
      else roofs.set(k,count-1);
    }
  }
  assert.equal(roofs.size,0);
  let ground;
  scene.traverse(o=>{if(o.isMesh && o.material.aoMap) ground=o;});
  let shapeDisposes=0;
  let previousShape;
  const seen=new Set();
  for(const [index,altitude,verified] of [[0,2,0],[1,2,1],[2,2,3],[0,5200,3],[0,2,7]]) {
    const {x,z}=model.districts[index];
    const y=model.height(x,z);
    camera.position.set(x,y+altitude,z);
    view.update(index,camera,false,{x:0,y:1,z:0},0,2461120,{waypoint:index,verified});
    scene.updateMatrixWorld();
    const marker=scene.getObjectByName('district-beacon-'+index);
    assert.ok(marker.position.distanceTo(model.districts[index].beacon)<.001);
    const trim=scene.getObjectByName('riviera-trim');
    if(altitude>720) {
      assert.equal(trim.visible,false);
      assert.ok(ground.geometry.drawRange.count<ground.geometry.index.count*.7);
      continue;
    }
    assert.ok(trim.visible);
    assert.ok(trim.geometry.attributes.position.count>0);
    if(trim.geometry!==previousShape) {
      previousShape=trim.geometry;
      previousShape.addEventListener('dispose',()=>shapeDisposes++);
      seen.add(previousShape);
    }
    assert.equal(marker.children[2].material.color.getHex(),verified===7?0x53fff2:0xffb534);
    assert.ok(cells.some(b=>!b.visible));
    for (const cell of cells) {
      if(cell.geometry.boundingBox.distanceToPoint(camera.position)<300) assert.ok(cell.visible);
    }
    for (const [dx,dz] of [[1.8,-2.5],[86.6,13],[-203,-71.38],[5,390]]) {
      const ray=new T.Raycaster(new T.Vector3(x+dx,2000,z+dz),new T.Vector3(0,-1,0));
      const [hit]=ray.intersectObject(ground,false);
      assert.ok(Math.abs(hit.point.y-model.height(x+dx,z+dz))<.001);
    }
  }
  const materials=new Set(cells.map(c=>c.material));
  let freed=0;
  for(const cell of cells) cell.geometry.addEventListener('dispose',()=>freed++);
  for(const mat of materials) mat.addEventListener('dispose',()=>freed++);
  view.dispose();
  assert.equal(freed,cells.length+materials.size);
  assert.equal(shapeDisposes,seen.size);
  assert.equal(scene.children.length,0);
});

test('The detailed raster follows the camera, reuses its canvas and stays fixed between cell changes',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'document');
  t.after(()=>{if(old) Object.defineProperty(globalThis,'document',old);else delete globalThis.document;});
  let allocated=0;
  const g=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{
    get:(obj,key)=>obj[key]??(()=>{}),
  });
  globalThis.document={createElement:()=>{allocated++;return {getContext:()=>g};}};
  const map=streetMap(model.city);
  const mat={map};
  streetDetail(mat,null,9216);
  const shader={fragmentShader:'#include <map_fragment>',uniforms:{}};
  mat.onBeforeCompile(shader);
  const texture=shader.uniforms.streetClose.value,focus=shader.uniforms.focusCenter.value;
  for(const d of model.districts) {
    const eye=new T.Vector3(d.x,0,d.z);
    focusStreets(map,eye);
    const last=texture.version;
    assert.ok(Math.abs(focus.x-eye.x)<=48 && Math.abs(focus.y-eye.z)<=48);
    focusStreets(map,eye);
    assert.equal(texture.version,last);
  }
  assert.equal(allocated,2);
  let releases=0;
  texture.addEventListener('dispose',()=>releases++);
  map.dispose();
  assert.equal(releases,1);
});

test('Riviera · warm facade cells in order, keep the parent, evict on crossings and release both meshes',t=>{
  const cache=rivieraBlocks(model.city), {stats,group}=cache;
  const camera=new T.PerspectiveCamera();
  const parents=group.children.map(c=>c.geometry);
  assert(stats.baseBytes>0&&stats.loaded===0);
  const disposed=new Set();
  for(const g of parents) g.addEventListener('dispose',()=>disposed.add(g));
  function step(x,z,y=model.height(x,z)+3) {
    camera.position.set(x,y,z);
    const before=stats.built;
    cache.update(camera,2200,y-model.height(x,z),0);
    assert(stats.built-before<=2);
    assert(stats.detailBytes>=0);
    assert.equal(stats.built-stats.evicted,stats.loaded);
    for(let i=0;i<parents.length;i++){
      const mesh=group.children[i];
      if(mesh.geometry!==parents[i]) {
        assert(mesh.geometry.attributes.uv);
        assert.deepEqual(mesh.geometry.boundingBox,parents[i].boundingBox);
      }
    }
  }
  function visit(index){
    const {x,z}=model.districts[index];
    step(x,z);
    assert(stats.queued>0);
    for(let i=0;i<100&&stats.queued;i++) step(x,z);
    assert.equal(stats.queued,0);
    assert(stats.loaded>0&&stats.loaded<stats.cells);
    t.diagnostic(JSON.stringify({index,...stats}));
    return stats.detailBytes;
  }
  const bytes=visit(0);
  const builds=stats.built;
  step(.03,.001);step(0,0);
  assert.equal(stats.built,builds);
  visit(1);visit(2);
  assert(stats.evicted>0);
  step(0,0,5100);
  assert.equal(stats.loaded,0);
  assert.equal(stats.detailBytes,0);
  assert.equal(visit(0),bytes);
  assert.equal(disposed.size,0);
  cache.dispose();
  assert.equal(stats.loaded,0);
  assert.equal(stats.detailBytes+stats.baseBytes+stats.trimBytes,0);
  assert.equal(disposed.size,parents.length);
  assert.equal(group.children.length,0);
});
