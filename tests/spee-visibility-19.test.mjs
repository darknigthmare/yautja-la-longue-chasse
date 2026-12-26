import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Visibility} from '../app/game/spee/Visibility.ts';
import {IndirectSurface,surfaceCost,surfaceLimit} from '../app/game/spee/VisibilitySurface.ts';
import {PlanetCity} from '../app/game/spee/PlanetCity.ts';
import {PlanetFauna} from '../app/game/spee/PlanetFauna.ts';
import {Woodland} from '../app/game/spee/planetWoodland.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {advanceGeo} from '../app/game/spee/planetGeodesy.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {streamedRegions} from '../app/game/spee/planetObstacles.ts';

const f={lat:24.3,lon:9.5,speed:0,time:1,heading:0,agl:0,jd:2451545,thermal:false,onFoot:true};
const altitude=surfaceHeight(f.lat,f.lon);

test('Indirect surface budgets include exact RGB24 depth, compaction and both APIs without a JS image',()=>{
  const cost=surfaceCost(389,192,72,108,9,108);
  assert.equal(cost.plane,389*4*192);
  assert.equal(cost.bytes,cost.plane*7+(72*12+108+9*24+44)*4+16+16*108);
  assert.equal(cost.ram,(72*12+108+9*48+44)*4);
  assert.ok(surfaceCost(1920,1080,0,0,0,0).bytes<surfaceLimit(0));
  assert.ok(surfaceCost(1920,1080,0,0,0,0).bytes>surfaceLimit(1));
  assert.ok(surfaceCost(3840,2160,0,0,0,0).bytes>surfaceLimit(0));
  assert.ok(surfaceLimit(1)>surfaceLimit(2));
});

test('City, mapped woodland and animals register actual far geometry only and reset on thermal vision',t=>{
  const v=new Visibility(),camera=new T.PerspectiveCamera(60,1,.05,160000);
  const city=new PlanetCity(),fauna=new PlanetFauna(),trees=new Woodland();
  const here=tangent(f.lat,f.lon);
  t.after(()=>{v.dispose();city.dispose();fauna.dispose();trees.dispose();streamedRegions.delete('s19');});
  const buildings=[.002,.0103].map((dy,i)=>({
    id:String(i),height:40,ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[f.lon+x*.0001,f.lat+dy+y*.0001]),
  }));
  streamedRegions.set('s19',{id:'s19',name:'s19',bounds:[9.48,24.28,9.52,24.32],
    origin:[f.lon,f.lat],buildings,parks:[],water:[],trees:[[f.lon,f.lat+.001],[f.lon,f.lat+.00025]],roads:[]});
  camera.position.y=altitude+3;
  const sample=distance=>({...advanceGeo(f,0,distance),altitude,distance,id:'deer',
    species:'deer',heading:0,state:'alert',speed:0,scale:1,strength:1});
  function draw(thermal=false,range=90){
    const frame={...f,altitude,thermal};
    v.begin(camera);
    city.update(frame,v);
    trees.update(frame,here,v);
    fauna.update(frame,{animals:[sample(range)],tracks:[]},v);
    v.finish();return v.surface;
  }
  for(let i=0;i<200;i++){draw();if(!city.stats.queued&&!trees.stats.prepared&&city.stats.resident===2)break;}
  const set=draw();
  assert.ok(set.buildings.length>0,JSON.stringify(city.stats));
  assert.ok(set.buildings.every(m=>!m.material.map&&m.geometry.index));
  assert.ok(set.trees.length>0,JSON.stringify(trees.stats));
  assert.ok(set.trees.every(m=>m.name.endsWith('-loin')&&m.count>0));
  assert.ok(set.creatures.length>0,JSON.stringify(fauna.stats));
  assert.ok(set.creatures.every(m=>m.count>0&&!m.material.transparent));
  for(const list of Object.values(set))for(const m of list)assert.ok(m.visible&&m.isMesh&&m.geometry.attributes.normal);
  assert.equal(draw(false,18).creatures.length,0);
  assert.deepEqual(draw(true),{buildings:[],trees:[],creatures:[],traffic:[],quays:[],pasture:[]});
  camera.rotation.y=Math.PI;
  assert.equal(draw().creatures.length,0);
  assert.ok(fauna.stats.resident===1&&city.stats.resident===2&&trees.stats.sectors>0);
  camera.rotation.y=0;assert.ok(draw().creatures.length>0);
  v.begin(camera);assert.deepEqual(v.surface,{buildings:[],trees:[],creatures:[],traffic:[],quays:[],pasture:[]});
});

test('Inactive and incompatible renderers never suppress the native draw or allocate readback planes',()=>{
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial());
  const set={buildings:[mesh],trees:[],creatures:[],traffic:[],quays:[],pasture:[]};
  const pass=new IndirectSurface(),camera=new T.PerspectiveCamera();
  const r={getDrawingBufferSize:s=>s.set(300,150),capabilities:{logarithmicDepthBuffer:true}};
  for(let i=0;i<90;i++)pass.update(r,camera,null,set,i,12*1048576);
  assert.ok(mesh.visible&&!pass.mesh.visible);assert.equal(pass.stats.bytes,0);
  assert.equal(pass.stats.failures,0);assert.equal(pass.stats.draws,0);
  pass.dispose();pass.dispose();mesh.geometry.dispose();mesh.material.dispose();
});
