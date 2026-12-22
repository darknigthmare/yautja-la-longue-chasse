/** Sample the real coastal route without WebGL. Check mesh accounting at
 * every step and release the entire local cache at the end of the run. */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { MONACO } from '../app/game/spee/geo.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';
import { walkingRoute } from '../app/game/spee/rivieraWalk.ts';

const bundle=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export { PerspectiveCamera } from 'three';
    export { rivieraBlocks } from './app/game/spee/osmView';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {PerspectiveCamera,rivieraBlocks}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const model=createTerrain({...MONACO,id:'riviera'});
const cache=rivieraBlocks(model.city),{group,stats}=cache;
const camera=new PerspectiveCamera();
const cells=group.children.slice();
const parents=cells.map(c=>c.geometry);
const released=new WeakSet();
const observed=new WeakSet();
const peak={loaded:0,detailBytes:0,trimBytes:0,meshBytes:0};
let samples=0,metres=0,releases=0,exposed=0,missingNear=0;
function sample({x,z}) {
  samples++;
  camera.position.set(x,model.height(x,z)+1.7,z);
  const old=stats.built;
  cache.update(camera,2200,1.7,0);
  assert(stats.built-old<=2);
  assert.equal(stats.built-stats.evicted,stats.loaded);
  peak.loaded=Math.max(peak.loaded,stats.loaded);
  peak.detailBytes=Math.max(peak.detailBytes,stats.detailBytes);
  peak.trimBytes=Math.max(peak.trimBytes,stats.trimBytes);
  peak.meshBytes=Math.max(peak.meshBytes,stats.baseBytes+stats.detailBytes+stats.trimBytes);
  for(const [i,cell] of cells.entries()) {
    const mesh=cell.geometry;
    assert(!released.has(mesh));
    const gap=parents[i].boundingBox.distanceToPoint(camera.position);
    if(gap<820) {
      assert(cell.visible);
      if(mesh===parents[i])missingNear++;
    }
    if(mesh!==parents[i]&&!observed.has(mesh)) {
      exposed++;
      observed.add(mesh);
      mesh.addEventListener('dispose',()=>{
        assert(!released.has(mesh));
        released.add(mesh);
        releases++;
      });
    }
  }
}

const trip=walkingRoute(1,2);
assert(trip.length>2);
for(let i=0;i<stats.cells;i++){
  sample(trip[0]);
  if(!stats.queued)break;
}
assert.equal(stats.queued,0);
missingNear=0;
for(const path of [trip,walkingRoute(2,1)]) {
  for(let n=1;n<path.length;n++) {
    const a=path[n-1],b=path[n];
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    const count=Math.ceil(length/5);
    for(let i=1;i<=count;i++)sample({x:a.x+(b.x-a.x)*i/count,z:a.z+(b.z-a.z)*i/count});
    metres+=length;
  }
  console.log(JSON.stringify({metres,samples,missingNear,exposed,releases,peak,...stats}));
}
assert(metres>16000);
assert.equal(missingNear,0);
assert(stats.evicted>0);
assert(peak.loaded<stats.cells);
cache.dispose();
assert.equal(releases,exposed);
assert.equal(stats.loaded+stats.detailBytes+stats.trimBytes+stats.baseBytes,0);
console.log('All displayed facade meshes released',releases);
