import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {withCuts} from '../app/game/spee/earthCuts.ts';
import {FrustumBatch} from '../app/game/spee/FrustumBatch.ts';
import {Visibility,detailBand} from '../app/game/spee/Visibility.ts';
import {PlanetCity} from '../app/game/spee/PlanetCity.ts';
import {PlanetFauna} from '../app/game/spee/PlanetFauna.ts';
import {PlanetGround} from '../app/game/spee/PlanetTerrain.ts';
import {GroundCover} from '../app/game/spee/planetCover.ts';
import {GroundRing,tangent} from '../app/game/spee/planetGrid.ts';
import {advanceGeo} from '../app/game/spee/planetGeodesy.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {streamedRegions} from '../app/game/spee/planetObstacles.ts';
import {StreetStream,streetWindow} from '../app/game/spee/planetStreets.ts';

const f={lat:24.3,lon:9.5,speed:0,time:1,heading:0,agl:0,jd:2451545,thermal:false,onFoot:true};
const altitude=surfaceHeight(f.lat,f.lon);
const rig=t=>{
  const view=new Visibility(),camera=new T.PerspectiveCamera(60,1,.05,160000);
  t.after(()=>view.dispose());
  return {view,camera};
};

test('Hysteresis crosses multiple bands on a jump and forgets departing residents',t=>{
  const {view,camera}=rig(t),limits=[24,48];
  const sample=distance=>{
    view.begin(camera);
    const lod=view.lod('herd',distance,limits);
    view.finish();
    return lod;
  };
  assert.deepEqual([23,24,25,26,27,24,22,21,80,5].map(sample),[0,0,0,0,1,1,1,0,2,0]);
  assert.equal(view.stats.transitions,1);
  view.begin(camera);view.finish();
  assert.equal(view.stats.levels,0);
  assert.equal(sample(25),1);
  assert.equal(detailBand(48,limits),2);
});

test('Rotating or occluding a ground ring changes its index prefix without resampling terrain',t=>{
  const {view,camera}=rig(t),world=new T.Matrix4(),chart=tangent(f.lat,f.lon);
  const material=new T.MeshBasicMaterial(),ring=new GroundRing(1,material);
  t.after(()=>{material.dispose();ring.geometry.dispose();});
  camera.position.y=altitude+2;
  const draw=(angle,pass)=>{
    camera.rotation.set(-.2,angle,0,'YXZ');
    view.begin(camera,pass);
    ring.update(chart,0,0,true,view,world);
    view.finish();
    assert.equal(ring.geometry.drawRange.count,ring.stats.submitted*3);
    return ring.geometry.index.array.slice(0,ring.geometry.drawRange.count);
  };
  const north=draw(0),v=ring.geometry.attributes.position.version;
  assert.ok(ring.stats.drawn>0&&ring.stats.drawn<ring.stats.tiles);
  assert.ok(ring.stats.submitted<ring.stats.triangles);
  draw(0);
  assert.equal(ring.stats.compacted,0);
  assert.notDeepEqual(draw(Math.PI),north);
  assert.equal(ring.stats.sampled,0);
  const keys=new Set();
  draw(0,{visible(key,bounds){assert.ok(!bounds.isEmpty());keys.add(key);return false;}});
  assert.equal(keys.size,16);
  assert.equal(ring.mesh.visible,false);
  assert.equal(ring.stats.submitted,0);
  assert.deepEqual(draw(0),north);
  assert.equal(ring.geometry.attributes.position.version,v);
});

test('Prefetch samples the exposed strips once and respects deadlines, turns and rebasing',t=>{
  const material=new T.MeshBasicMaterial(),ring=new GroundRing(1,material);
  const chart=tangent(f.lat,f.lon);
  t.after(()=>{material.dispose();ring.geometry.dispose();});
  ring.update(chart,0,0,true);
  assert.equal(ring.stats.sampled,41**2);
  assert.equal(ring.anticipate(1,-1,50,0),0);
  assert.equal(ring.anticipate(1,-1,50,Infinity),50);
  assert.equal(ring.anticipate(1,-1,500,Infinity),262);
  assert.equal(ring.anticipate(1,-1,500,Infinity),0);
  ring.update(chart,4,-4,true);
  assert.equal(ring.stats.reused,312);
  assert.equal(ring.stats.sampled,0);
  ring.anticipate(1,0,12,Infinity);
  assert.equal(ring.anticipate(-1,0,500,Infinity),164);
  ring.update(chart,0,-4,true);
  assert.equal(ring.stats.reused,164);
  ring.anticipate(1,0,12,Infinity);
  ring.update(tangent(-f.lat,-f.lon),4,-4,true);
  assert.equal(ring.stats.reused,0);
  assert.equal(ring.stats.sampled,41**2);
});

test('Ground levels morph before eviction, then dispose after the orbital grace period',t=>{
  const {view,camera}=rig(t),ground=new PlanetGround(),sun=new T.Vector3(0,1,0);
  t.after(()=>ground.dispose());
  const step=agl=>{
    camera.position.y=altitude+agl+2;
    view.begin(camera);
    ground.update({...f,agl,altitude:altitude+agl,speed:2},sun,1,view);
    view.finish();
    assert.ok(ground.stats.resident<=ground.stats.active+2);
    assert.ok(ground.stats.prefetched<=ground.stats.budget);
    return ground.stats.active;
  };
  const n=step(100);
  assert.equal(step(115),n);
  assert.equal(step(124),n-1);
  assert.equal(step(113),n-1);
  assert.equal(step(109),n);
  assert.equal(step(110000),0);
  assert.ok(ground.stats.resident>0);
  for(let i=0;i<45;i++)step(110000);
  assert.equal(ground.stats.resident,0);
  assert.equal(ground.coverStats.submitted,0);
});

test('A complete forest patch survives a 180° turn with matching matrix and colour slots',t=>{
  const {view,camera}=rig(t),chart=tangent(f.lat,f.lon),cover=new GroundCover();
  t.after(()=>cover.dispose());
  let samples=0;
  chart.project=(x,z)=>{samples++;return {...chart.foot(x,z),x,z,y:0,shore:5,biome:'forest',wet:false};};
  camera.position.y=1.5;
  const draw=angle=>{
    camera.rotation.set(-.2,angle,0,'YXZ');
    view.begin(camera);
    cover.update(chart,0,0,1,0,false,camera);
    view.finish();
    return cover.root.children.map(m=>[m.instanceMatrix.array.slice(0,m.count*16),m.instanceColor.array.slice(0,m.count*3)]);
  };
  const north=draw(0),total=samples,stats=cover.stats;
  assert.ok(stats.resident>512&&stats.submitted>0&&stats.submitted<stats.visible&&stats.visible<stats.resident);
  const versions=()=>cover.root.children.map(m=>m.instanceMatrix.version);
  const initial=versions();
  draw(0);
  assert.deepEqual(versions(),initial);
  assert.notDeepEqual(draw(Math.PI),north);
  assert.deepEqual(draw(0),north);
  assert.equal(samples,total);
  cover.update(chart,0,0,1,0,false);
  assert.equal(cover.stats.submitted,stats.resident);
  cover.update(chart,0,0,22,0,false,camera);
  assert.equal(cover.stats.submitted,0);
});

test('Off-screen animals and tracks stay in the snapshot without producing instance draws',t=>{
  const {view,camera}=rig(t),fauna=new PlanetFauna();
  t.after(()=>fauna.dispose());
  camera.position.y=altitude+1.6;
  const sample=(heading,distance)=>({...advanceGeo(f,heading,distance),altitude,distance,
    id:String(heading),species:'deer',heading,state:'alert',speed:0,scale:1,strength:1});
  const snapshot={animals:[sample(0,23),sample(Math.PI,60)],tracks:[sample(0,10),sample(Math.PI,10)]};
  const draw=angle=>{
    camera.rotation.y=angle;
    view.begin(camera);
    fauna.update({...f,altitude},snapshot,view);
    view.finish();
    assert.equal(view.stats.levels,2);
    assert.equal(view.stats.frustum,2);
    return {...fauna.stats};
  };
  assert.deepEqual(draw(0),{resident:2,drawn:1,tracks:2,visibleTracks:1,near:1,detailed:1});
  snapshot.animals[0].distance=25;
  assert.equal(draw(Math.PI).near,0);
  assert.equal(draw(0).detailed,1);
  snapshot.animals[0].distance=27;
  assert.equal(draw(0).detailed,0);
});

test('Hidden city cells retain their meshes, with bounded vertex preloading and no extra draws',t=>{
  const {view,camera}=rig(t),city=new PlanetCity();
  t.after(()=>{city.dispose();streamedRegions.delete('s14');});
  const buildings=[.004,-.004,.0139].map((dy,i)=>({
    id:String(i),height:30,ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[f.lon+x*.0001,f.lat+dy+y*.0001]),
  }));
  streamedRegions.set('s14',{id:'s14',name:'s14',bounds:[9.48,24.28,9.52,24.32],
    origin:[f.lon,f.lat],buildings,parks:[],water:[],trees:[],roads:[]});
  camera.position.y=altitude+15;
  function draw(yaw){
    camera.rotation.y=yaw;
    view.begin(camera);
    city.update(f,view);
    view.finish();
    assert.ok(city.stats.bytes<=city.stats.budget);
    assert.ok(view.stats.staged<=2&&view.stats.stagedBytes<=view.stats.uploadBudget);
    for(const proxy of view.preload.children){
      assert.equal(proxy.material.visible,false);
      assert.equal(proxy.frustumCulled,false);
      proxy.geometry.attributes.position.onUploadCallback();
    }
    assert.equal(view.stats.uploaded,view.stats.staged);
  }
  for(let i=0;i<700;i++){draw(0);if(!city.stats.queued)break;}
  assert.equal(city.stats.queued,0);
  assert.ok(city.stats.previews>0);
  const {resident,drawn,preloaded,built}=city.stats;
  assert.deepEqual([resident,drawn,preloaded],[3,1,1]);
  const groups=city.root.children[0].children;
  const north=groups.find(g=>g.visible);
  draw(Math.PI);
  assert.equal(north.visible,false);
  assert.equal(city.stats.drawn,1);
  assert.equal(city.stats.built,built);
  assert.equal(city.stats.resident,resident);
  draw(0);
  assert.equal(north.visible,true);
  assert.equal(view.stats.staged,0);
});

test('XYZ 360° window returns across the dateline from one cached column without another read',async t=>{
  const stream=new StreetStream();
  t.after(()=>stream.close());
  const a={...f,lat:.001,lon:179.9999,onFoot:false,agl:100};
  const b={...a,lon:-179.9999};
  const keys=frame=>streetWindow(frame.lat,frame.lon).map(tile=>tile.key);
  const files=Array.from(new Set([...keys(a),...keys(b)]),key=>new File([],key.replaceAll('/','-')+'.pbf'));
  stream.select(files);
  async function settle(frame){
    for(let i=0;i<15;i++){
      const before=stream.metrics.committed;
      stream.update(frame);
      await new Promise(resolve=>setImmediate(resolve));
      const {active,queued,waiting,cached,cacheLimit,committed,resident,limit}=stream.metrics;
      assert.ok(active<=2&&resident+queued+waiting+active<=limit&&cached<=cacheLimit);
      assert.ok(committed-before<=1);
      if(!active&&!queued&&!waiting)break;
    }
    assert.deepEqual(new Set(streamedRegions.keys()),new Set(keys(frame)));
  }
  await settle(a);await settle(b);
  assert.equal(stream.metrics.cached,3);
  assert.equal(stream.metrics.requested,12);
  await settle(a);
  assert.equal(stream.metrics.requested,12);
  assert.equal(stream.metrics.reused,3);
  assert.equal(stream.metrics.evicted,6);
  stream.select(files);
  assert.equal(stream.metrics.cached,0);
});

test('CPU batch follows Three.js sphere tests across transformed, rotated and rebased frusta',t=>{
  const {camera}=rig(t),batch=new FrustumBatch();
  t.after(()=>batch.dispose());
  const count=407,bounds=new Float32Array(count*4),frustum=new T.Frustum(),sphere=new T.Sphere();
  for(let i=0;i<count;i++){
    bounds.set([Math.sin(i*13.2)*95,i%31-15,Math.cos(i*.72)*105,(i%7+1)*.52],4*i);
  }
  camera.far=90;
  camera.aspect=1.6;
  camera.updateProjectionMatrix();
  for(let i=0;i<8;i++){
    const world=new T.Matrix4().makeRotationY(.13*i).setPosition(12000*i,1200,-56000);
    camera.position.set(12000*i-25,1203,-56000);
    camera.rotation.set(-.19,i*Math.PI/4,0,'YXZ');
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const mask=batch.mask(camera,world,bounds,count,i);
    let visible=0;
    for(let j=0;j<count;j++){
      sphere.center.fromArray(bounds,4*j).applyMatrix4(world);
      sphere.radius=bounds[4*j+3]+.005;
      const expected=Number(frustum.intersectsSphere(sphere));
      assert.equal(mask[j],expected);
      visible+=expected;
    }
    assert.equal(batch.stats.mode,'CPU');
    assert.ok(visible>0&&visible<count);
    assert.equal(batch.stats.visible,visible);
  }
  assert.throws(()=>batch.mask(camera,new T.Matrix4(),bounds,count+1,0),RangeError);
});

test('An excavation invalidates cached ground samples and the old occlusion keys',t=>{
  const {view,camera}=rig(t),ground=new PlanetGround(),sun=new T.Vector3(0,1,0);
  t.after(()=>ground.dispose());
  camera.position.y=altitude+2;
  const draw=()=>{
    const probes=new Set();
    view.begin(camera,{visible(key){probes.add(key);return true;}});
    ground.update({...f,speed:2,altitude},sun,1,view);
    view.finish();
    return {probes,height:ground.root.getObjectByName('WGS84-0.5').geometry.attributes.position.getY(0)};
  };
  const old=draw();
  withCuts([{lat:f.lat,lon:f.lon}],()=>{
    ground.invalidate();
    const current=draw();
    assert.ok(Math.abs(old.height-current.height-1.6)<.001);
    assert.ok(current.probes.size>0);
    for(const key of current.probes)assert.equal(old.probes.has(key),false);
    assert.equal(ground.stats.reused,0);
    assert.ok(ground.stats.sampled>0);
  });
  ground.invalidate();
  assert.equal(draw().height,old.height);
});

test('The strand washed by the sea stays bare, while a lake bank keeps its plants',t=>{
  const planted=(shore,inland)=>{
    const chart=tangent(f.lat,f.lon),cover=new GroundCover();
    t.after(()=>cover.dispose());
    chart.project=(x,z)=>({...chart.foot(x,z),x,z,y:0,shore,inland,biome:'forest',wet:false});
    cover.update(chart,0,0,1,0,false);
    return cover.stats.resident;
  };
  assert.equal(planted(1.5),0);
  const edge=planted(4),meadow=planted(8);
  assert.ok(edge>0&&edge<meadow);
  assert.equal(planted(1.5,'lake'),meadow);
});
