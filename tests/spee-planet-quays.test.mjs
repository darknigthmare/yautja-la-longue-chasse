import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as tick} from 'node:timers/promises';
import * as T from 'three';
import {geoToENU,MONACO} from '../app/game/spee/geo.ts';
import {osmRegion} from '../app/game/spee/osm.ts';
import {surfacePoint,withSurfaceV10} from '../app/game/spee/planetSurface.ts';
import {portBank} from '../app/game/spee/planetBanks.ts';
import {PlanetGround} from '../app/game/spee/PlanetTerrain.ts';
import {StreetStream,streetWindow} from '../app/game/spee/planetStreets.ts';
import {streamedRegions} from '../app/game/spee/planetObstacles.ts';

const deck={lat:43.73481,lon:7.42188,altitude:0};
const close=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const sample=p=>surfacePoint(p.lat,p.lon);

test('Port Hercule deck matches the nearest WGS84 survey edge and its vertical waterline',()=>{
  const data=osmRegion({...MONACO,id:'riviera'});
  let nearest=Infinity;
  for(const water of data.water)for(const ring of [water.ring,...water.holes??[]]){
    const points=ring.map(([lon,lat])=>geoToENU({lat,lon,altitude:0},deck));
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      const x=b.east-a.east,y=b.north-a.north;
      const t=Math.max(0,Math.min(1,-(a.east*x+a.north*y)/(x*x+y*y||1)));
      nearest=Math.min(nearest,Math.hypot(a.east+t*x,a.north+t*y));
    }
  }
  const bank=sample(deck);
  close(nearest,bank.shore,.004);
  assert.ok(!bank.wet&&bank.shore>1&&bank.shore<1.5);
  close(bank.height,2.2);
  const wet=surfacePoint(43.7352572,7.4251594);
  assert.ok(wet.wet&&wet.shore<0&&wet.height===0);
});

test('The joined Riviera bridges clipped district edges and restores legacy heights after a nested migration',()=>{
  const post={lat:43.7480064,lon:7.43964};
  assert.ok(sample(post).wet);
  const old=withSurfaceV10(()=>sample(post));
  assert.ok(!old.wet);
  close(old.height,1.63496448);
  assert.throws(()=>withSurfaceV10(()=>withSurfaceV10(()=>{throw Error('migration');})),/migration/);
  assert.equal(sample(post).height,0);
  for(const lon of [7.408,7.412,7.432,7.458]){
    const a=surfacePoint(43.74,lon-1e-9),b=surfacePoint(43.74,lon+1e-9);
    close(a.height,b.height);
    close(a.shore,b.shore);
  }
  const lat=43.745;
  assert.equal(portBank(lat,7.473).weight,1);
  assert.ok(portBank(lat,7.475).weight<1);
  assert.equal(portBank(lat,7.479),undefined);
  assert.deepEqual(surfacePoint(lat,7.479),withSurfaceV10(()=>surfacePoint(lat,7.479)));
  for(const lon of [7.394,7.473]){
    const a=surfacePoint(lat,lon-1e-9),b=surfacePoint(lat,lon+1e-9);
    close(a.height,b.height);
    close(a.shore,b.shore);
  }
});

test('Close harbour meshes follow the ground chart and release all GPU resources on departure',t=>{
  const ground=new PlanetGround(),sun=new T.Vector3(0,1,0);
  t.after(()=>ground.dispose());
  const frame={...deck,speed:0,agl:1.75,time:0,thermal:false};
  ground.update(frame,sun);
  const wall=ground.root.getObjectByName('OSM · couronnement des quais');
  const sea=ground.root.getObjectByName('OSM · bassin au niveau marin');
  assert.ok(wall&&sea&&wall.geometry.index.count>100);
  assert.ok(sea.material.uniforms.dockCenter.value.z>0);
  for(const mesh of [wall,sea]){
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  }
  const ring=ground.root.getObjectByName('WGS84-0.5');
  assert.ok(ring.geometry.attributes.harbour.array.some(value=>value===1));
  assert.equal(ring.material,sea.material);
  let disposed=0;
  for(const item of [wall.geometry,sea.geometry])item.addEventListener('dispose',()=>disposed++);
  ground.update({...frame,thermal:true},sun);
  assert.ok(wall.material.emissive.getHex()>0);
  assert.equal(disposed,0);
  ground.update({...frame,agl:200000},sun);
  assert.equal(disposed,2);
  assert.equal(sea.material.uniforms.dockCenter.value.z,0);
  assert.ok(!wall.parent&&!sea.parent);
});

test('Rapid manual approach preloads the next XYZ column and keeps the current tile through a guidance change',async t=>{
  const stream=new StreetStream();
  t.after(()=>stream.close());
  const frame={lat:.001,lon:179.9999,course:Math.PI/2,agl:700,speed:480,auto:false,onFoot:false,landing:false,target:null};
  const here=streetWindow(frame.lat,frame.lon)[0];
  const next=streetWindow(frame.lat,-179.999)[0];
  const target=streetWindow(MONACO.lat,MONACO.lon)[0];
  stream.select([here,next,target].map(r=>new File([],r.key.replaceAll('/','-')+'.pbf')));
  stream.update(frame);stream.update(frame);
  assert.equal(stream.status().loading,2);
  // A decoder may return control to the game mid-tile under load. Let both
  // reads settle without presenting a frame, then verify the commit order.
  async function ready(){
    const end=performance.now()+5000;
    while(stream.status().loading){
      assert.ok(performance.now()<end);
      await tick();
    }
  }
  await ready();
  assert.equal(stream.metrics.waiting,2);
  stream.update(frame);
  assert.deepEqual([...streamedRegions.keys()],[here.key]);
  stream.update(frame);
  assert.ok(streamedRegions.has(next.key));
  const guided={...frame,auto:true,target:MONACO};
  stream.update(guided);await ready();stream.update(guided);
  assert.ok(streamedRegions.has(here.key)&&streamedRegions.has(target.key));
  stream.update({...frame,...MONACO});
  assert.deepEqual([...streamedRegions.keys()],[target.key]);
  assert.ok(stream.status().loaded<=9);
});
