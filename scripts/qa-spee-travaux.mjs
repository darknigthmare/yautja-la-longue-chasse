import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';

const buildResult=await build({stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
  export {starSystem} from './starCatalog';
  export {makeTerrain,travel} from './exoTerrain';
  export {editSites} from './digSites';
  export {ExoGround,LOD} from './ExoGround';
`},write:false,bundle:true,platform:'node',format:'esm'});
const {starSystem,makeTerrain,travel,editSites,ExoGround,LOD}=await import('data:text/javascript;base64,'+Buffer.from(buildResult.outputFiles[0].contents).toString('base64'));
const percentile=(v,k)=>Number(v.slice().sort((a,b)=>a-b)[Math.floor(v.length*k)].toFixed(3));
const summary=v=>({n:v.length,median:percentile(v,.5),p95:percentile(v,.95),p99:percentile(v,.99)});

const results=[];
for(const [system,body,origin] of [
  ['sys-c0de2a7b104f','sys-c0de2a7b104f-b00',{lat:-40,lon:12.21}],
  ['system-nivalis','planet-nivalis-k',{lat:89.99997,lon:179.99999}],
]){
  const b=starSystem(system).bodies.find(n=>n.id===body),terrain=makeTerrain(b),ground=new ExoGround(null);
  const a=performance.now();ground.update(origin,b,terrain,0);
  const initial=performance.now()-a,far=ground.far.geometry.getAttribute('position').version;
  const near=ground.mesh.geometry.getAttribute('position');
  const times=[],frames=[],full=[];
  for(let n=0;n<160;n++){
    const heading=n*.61,points=Array.from({length:6},(_,j)=>travel(origin,heading,5+j*2,b.radius));
    const begin=performance.now();
    const patch=editSites([],system,body,b.radius,points);
    assert.ok(patch);
    const field=makeTerrain(b,patch.next,system);
    const chart=ground.update(origin,b,field,0,patch.marks);
    const end=performance.now();
    if(n>=32)times.push(end-begin);
    assert.ok(Math.abs(terrain.sample(points[2])-chart.terrain.sample(points[2])-2)<.00001);
    const before=performance.now();
    ground.update(origin,b,terrain,0,patch.marks);
    if(n>=32)frames.push(performance.now()-before);
  }
  assert.equal(ground.far.geometry.getAttribute('position').version,far);
  assert.equal(ground.mesh.geometry.getAttribute('position'),near);
  for(let i=0;i<5;i++){
    const p=travel(origin,i,10+i*2,b.radius);
    const start=performance.now();ground.update(p,b,terrain,0);full.push(performance.now()-start);
  }
  const walks=[];
  for(const [speed,hz] of [[4,60],[9,30]]){
    const step=speed/hz,duration=Math.ceil(220/step),all=[],shifts=[],horizon=[],slices=[];
    const walking=new ExoGround(null),foot=walking.mesh.geometry.getAttribute('position'),sky=walking.far.geometry.getAttribute('position');
    walking.update(origin,b,terrain,0);
    for(let i=1;i<=duration;i++){
      const p=travel(origin,1.93,step*i,b.radius),v=foot.version,w=sky.version;
      const start=performance.now(),chart=walking.update(p,b,terrain,0),elapsed=performance.now()-start;
      assert.ok(Math.hypot(chart.position(p).x,chart.position(p).z)<8.05);
      all.push(elapsed);
      if(v!==foot.version)shifts.push(elapsed);
      if(w!==sky.version)horizon.push(elapsed);
      if(elapsed>.01)slices.push(elapsed);
    }
    walks.push({speed,hz,allMs:summary(all),shiftMs:summary(shifts),horizonMs:summary(horizon),
      activeMs:summary(slices),over4ms:all.filter(d=>d>4).length,totalMs:+all.reduce((a,b)=>a+b).toFixed(2),progress:walking.scheduling});
  }
  results.push({system,body,arrivalMs:+initial.toFixed(3),cutMs:summary(times),restoreMs:summary(frames),jumpMs:summary(full),walks});
}
console.log(JSON.stringify({scope:'CPU only · radial ground meshes · no GPU, browser or disk',vertices:LOD.near.rings*LOD.near.spokes+1,results},null,2));
