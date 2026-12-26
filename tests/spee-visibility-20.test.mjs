import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Visibility} from '../app/game/spee/Visibility.ts';
import {IndirectSurface,surfaceCost,surfaceLimit} from '../app/game/spee/VisibilitySurface.ts';
import {softwareAdapter} from '../app/game/spee/VisibilityStars.ts';
import {PlanetCity} from '../app/game/spee/PlanetCity.ts';
import {PlanetGround} from '../app/game/spee/PlanetTerrain.ts';
import {PlanetPasture} from '../app/game/spee/PlanetPasture.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {streamedRegions} from '../app/game/spee/planetObstacles.ts';

const f={lat:24.3,lon:9.5,agl:80,time:0,speed:0,heading:0,thermal:false,jd:2451545};
const altitude=surfaceHeight(f.lat,f.lon),chart=tangent(f.lat,f.lon);
function view(t){
  const v=new Visibility(),c=new T.PerspectiveCamera(60,1,.05,160000);
  c.position.set(0,altitude+3,0);
  t.after(()=>v.dispose());
  return {v,c};
}

test('CPU storage ignores framebuffer dimensions, HIGH accepts 1440p and pressure keeps priority',()=>{
  const cost=(w,h)=>surfaceCost(w,h,20000,90000,1200,152000);
  const a=cost(389,192),b=cost(2560,1440);
  assert.equal(a.ram,b.ram);
  assert.equal(b.bytes-a.bytes,28*(2560*1440-389*192));
  assert.ok(b.bytes<surfaceLimit(0,true)&&b.bytes>surfaceLimit(0));
  assert.ok(surfaceLimit(0,true)>surfaceLimit(1,true));
  assert.equal(surfaceLimit(2,true),surfaceLimit(2));
  assert.ok(cost(3840,2160).bytes>surfaceLimit(0,true));
});

test('Software adapters stay on native WebGL without requesting a swap chain in normal gameplay',()=>{
  for(const a of [{info:{isFallbackAdapter:true}},{isFallbackAdapter:true},
    {info:{architecture:'swiftshader'}},{info:{description:'Mesa llvmpipe'}}])assert.equal(softwareAdapter(a),true);
  assert.equal(softwareAdapter({info:{architecture:'rdna',isFallbackAdapter:false}}),false);
});

test('Oversized traffic remains native while urban shells still fit into the indirect budget',t=>{
  const pass=new IndirectSurface(),set=new Visibility().surface;
  const g=new T.BoxGeometry(),m=new T.MeshLambertMaterial();
  const house=new T.Mesh(g,m),fleet=new T.InstancedMesh(g,m,52);
  set.buildings.push(house);set.traffic.push(fleet);
  t.after(()=>{pass.dispose();g.dispose();m.dispose();fleet.dispose();});
  const w=389,h=192;
  const budget=surfaceCost(w,h,24,36,1,12).bytes;
  pass.plan(set,w,h,budget);
  assert.equal(pass.stats.overBudget,1);
  assert.equal(pass.stats.bytes,budget);
  assert.equal(pass.stats.traffic,0);
  assert.equal(pass.stats.buildings,1);
  assert.ok(house.visible&&fleet.visible);
  assert.ok(pass.same(set,w,h));
  g.getAttribute('normal').needsUpdate=true;
  assert.ok(!pass.same(set,w,h));
  pass.plan(set,w,h,budget*2);
  assert.equal(pass.stats.traffic,52);
  fleet.count=42;assert.ok(!pass.same(set,w,h));
  g.setDrawRange(3,3);pass.plan(set,w,h,budget*2);
  assert.equal(pass.stats.bytes,0);
});

test('Indexed geometry preparation also spreads high index reuse across multiple frames',t=>{
  const pass=new IndirectSurface(),set=new Visibility().surface;
  const g=new T.BoxGeometry(),m=new T.MeshLambertMaterial();
  g.setIndex(Array.from({length:40002},(_,i)=>i%24));
  set.buildings.push(new T.Mesh(g,m));
  t.after(()=>{pass.dispose();g.dispose();m.dispose();});
  pass.plan(set,320,192,surfaceLimit(0));
  pass.pack();assert.equal(pass.faceIndex,16384);
  pass.pack();assert.equal(pass.faceIndex,32768);
  assert.equal(pass.cursor,0);
  assert.equal(pass.vertex,24);
  assert.equal(pass.staging.indices[32231],32231%24);
  assert.equal(pass.stats.uploads,0);
});

test('Distant pasture registers grass and flowers, keeping close pollinators and thermal on WebGL',t=>{
  const {v,c}=view(t),land=new PlanetPasture();
  t.after(()=>land.dispose());
  const point=chart.foot(0,-29);
  const p={lat:point.lat,lon:point.lon,altitude:surfaceHeight(point.lat,point.lon),distance:29,seed:.3,
    biome:'grass',bloom:1,pollination:1,cover:.8,trampled:0};
  const draw=(distance,thermal=false)=>{
    v.begin(c);
    land.update({...f,thermal},chart,[{...p,distance}],v);
    v.finish();return v.surface.pasture.map(m=>m.name).sort();
  };
  assert.deepEqual(draw(29),['fauna-flowers','fauna-meadow']);
  assert.deepEqual(draw(12),[]);
  assert.deepEqual(draw(29,true),[]);
  assert.deepEqual(draw(29),['fauna-flowers','fauna-meadow']);
});

test('Distant harbour masks exclude seawater and never survive a thermal switch',t=>{
  const {v,c}=view(t),ground=new PlanetGround(),sun=new T.Vector3(0,1,0);
  t.after(()=>ground.dispose());
  const draw=(agl,thermal=false)=>{
    v.begin(c);
    ground.update({...f,lat:43.73481,lon:7.42188,altitude:agl,agl,thermal},sun,0,v);
    v.finish();return v.surface.quays.map(m=>m.name);
  };
  assert.deepEqual(draw(60),['OSM · couronnement des quais']);
  assert.deepEqual(draw(60,true),[]);
  assert.deepEqual(draw(5),[]);
});

test('Circulation follows the resident OSM network and stays native at street height',t=>{
  const {v,c}=view(t),city=new PlanetCity();
  t.after(()=>{city.dispose();streamedRegions.delete('s20');});
  const line=[-162,0,162].map(x=>{const p=chart.foot(x,0);return [p.lon,p.lat];});
  streamedRegions.set('s20',{id:'s20',name:'s20',bounds:[9.48,24.28,9.52,24.32],
    origin:[f.lon,f.lat],buildings:[],parks:[],water:[],trees:[],roads:[{id:'via',kind:'primary',oneway:1,line,width:7}]});
  const draw=(agl,thermal=false)=>{
    v.begin(c);city.update({...f,altitude:altitude+agl,agl,thermal},v);v.finish();
    return v.surface.traffic;
  };
  for(let i=0;i<200;i++){draw(65);if(city.stats.traffic.cars)break;}
  assert.ok(draw(65)[0]?.count>0);
  assert.equal(draw(65,true).length,0);
  assert.equal(draw(8).length,0);
  assert.ok(city.stats.traffic.cars>0);
});
