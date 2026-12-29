import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Visibility} from '../app/game/spee/Visibility.ts';
import {GroundRing,tangent} from '../app/game/spee/planetGrid.ts';
import {PlanetGround} from '../app/game/spee/PlanetTerrain.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {advanceGeo} from '../app/game/spee/planetGeodesy.ts';

const site={lat:24.3,lon:9.5};
function ringSetup(t){
  const material=new T.MeshBasicMaterial(),ring=new GroundRing(1,material),chart=tangent(site.lat,site.lon);
  t.after(()=>{material.dispose();ring.geometry.dispose();});
  return {ring,chart};
}
test('Clipmap warms the first crossing on the course instead of a spurious diagonal',t=>{
  const {ring,chart}=ringSetup(t);
  ring.update(chart,1.8,0,true);
  const x=ring.forecast(1.8,0,1,.9,1/60);
  assert.ok(Math.abs(x.eta-.2)<1e-10);
  assert.equal(x.dx,4);assert.equal(x.dz,0);
  assert.equal(ring.anticipateStep(x.dx,x.dz,900,Infinity),164);
  ring.update(chart,2.1,0,true);
  assert.equal(ring.stats.reused,164);
  assert.equal(ring.stats.sampled,0);
  assert.equal(ring.warmCount,0);
  const diagonal=ring.forecast(2.2,-1.81,-1,-1,1/60);
  assert.equal(diagonal.dx,-4);assert.equal(diagonal.dz,-4);
  assert.equal(ring.anticipateStep(diagonal.dx,diagonal.dz,1000,Infinity),312);
  ring.cancelForecast();
  assert.equal(ring.warmCount,0);
  assert.equal(ring.forecast(4,0,.01,0,1/60),undefined);
});

test('Descent primes only the future grid, respecting deadlines and origin changes',t=>{
  const {ring,chart}=ringSetup(t);
  assert.equal(ring.prime(chart,1,1,20,0),0);
  assert.equal(ring.prime(chart,1,1,20,Infinity),20);
  assert.equal(ring.prime(chart,1,1,2000,Infinity),1661);
  assert.equal(ring.warmCount,1681);
  ring.update(chart,1,1,true);
  assert.equal(ring.stats.reused,1681);
  assert.equal(ring.stats.sampled,0);
  ring.prime(chart,200,500,40,Infinity);
  ring.update(tangent(-32,176),200,500,true);
  assert.equal(ring.stats.reused,0);
  assert.equal(ring.stats.sampled,1681);
  assert.equal(ring.warmCount,0);
  assert.equal(ring.gpuBytes,194024);
  assert.equal(ring.cpuBytes,ring.gpuBytes+ring.geometry.index.array.byteLength);
});

function rig(t){
  const view=new Visibility(),ground=new PlanetGround(),camera=new T.PerspectiveCamera(60,1,.075,160000);
  t.after(()=>{view.dispose();ground.dispose();});
  const move=(point,agl,speed,vertical,course=0,mode='high')=>{
    const f={...point,heading:course+Math.PI,course,speed,vertical,agl,altitude:surfaceHeight(point.lat,point.lon)+agl,
      time:0,dt:1/60,jd:2451545,thermal:false,onFoot:false};
    camera.position.y=f.altitude+2;
    view.adapt(f.dt,mode);
    view.begin(camera);
    ground.update(f,new T.Vector3(0,1,0),0,view);
    view.finish();
    const s=ground.stats;
    assert.ok(s.resident<=s.active+2);
    assert.ok(s.cpuBytes<=s.cpuLimit&&s.gpuBytes<=s.gpuLimit,JSON.stringify(s));
    assert.ok(s.prefetched<=s.budget);
    return {...s};
  };
  return {move,ground};
}

test('A descent into a new level reuses the prefetched grid without adding draws before touchdown',t=>{
  const {move,ground}=rig(t);
  let sample=move(site,150,0,-20);
  const active=sample.active;
  for(let i=0;i<60&&sample.warm<1681;i++)sample=move(site,150,0,-20);
  assert.ok(sample.warm>0);
  assert.equal(sample.active,active);
  assert.ok(Math.abs(sample.lead-2)<.01);
  const lower=move(site,109,0,-20);
  assert.equal(lower.active,active+1);
  assert.equal(lower.reused,sample.warm);
  assert.equal(lower.sampled,1681-sample.warm);
  const walk=move(site,0,0,0);
  assert.equal(walk.warm+walk.lead,0);
  ground.dispose();
  assert.equal(ground.stats.gpuBytes+ground.stats.cpuBytes,0);
});

test('A turn, a polar rebase and an economy switch keep the resident grid within both budgets',t=>{
  const {move}=rig(t);
  const start={lat:89.96,lon:179.999};
  const normal=move(start,40,25,0,1.5);
  for(let i=1;i<=38;i++){
    const p=advanceGeo(start,1.5,2*(i<20?i:40-i));
    const s=move(p,40,25,0,i<20?1.5:1.5+Math.PI,'eco');
    assert.ok(s.cpuLimit<normal.cpuLimit&&s.gpuLimit<normal.gpuLimit);
    assert.equal(s.budget,64);
    assert.ok(s.active>=13&&s.tiles>0);
  }
  const rebase=move(site,40,0,0);
  assert.equal(rebase.warm+rebase.reused,0);
  assert.equal(rebase.sampled,1681*rebase.active);
});

test('Éclairage des pentes · une même normale sur le bord de deux anneaux, y compris au défilement',t=>{
  const material=new T.MeshBasicMaterial();
  const fine=new GroundRing(8,material),parent=new GroundRing(16,material);
  t.after(()=>{material.dispose();fine.geometry.dispose();parent.geometry.dispose();});
  const chart=tangent(27.988,86.925);
  // A measured ramp and a ridge reveal both orientation errors and stale
  // neighbours at a wrap of the toroidal vertex buffer.
  chart.project=(x,z)=>({x,z,y:.85*x-.32*z+26*Math.cos(z*.051)+4*Math.sin(x*.082),
    height:5000,wet:false,biome:'ice',lat:28,lon:87,shore:6000});
  const id=(i,j)=>(i%41+41)%41+41*((j%41+41)%41);
  const a=fine.geometry.attributes,b=parent.geometry.attributes;
  for(const [x,z] of [[0,0],[24,44],[-52,110],[-183,-58],[460,128],[470,153]]){
    parent.update(chart,x,z,false);
    fine.update(chart,x,z,true,undefined,undefined,parent);
    const cold=new GroundRing(8,material);
    cold.update(chart,x,z,true,undefined,undefined,parent);
    for(const k of ['fineNormal','parentNormal','groundData','soilFlags','position']){
      assert.deepEqual(a[k].array,cold.geometry.attributes[k].array,k);
    }
    cold.geometry.dispose();
    for(let i=0;i<41*41;i++){
      const n=new T.Vector3().fromBufferAttribute(a.fineNormal,i);
      assert.ok(Math.abs(n.length()-1)<.007&&n.y>0&&n.x<0);
      assert.equal(a.soilFlags.getY(i),1);
      const ix=a.gridPoint.getX(i)/16,iz=a.gridPoint.getY(i)/16;
      if(Number.isInteger(ix)&&Number.isInteger(iz)){
        const j=id(ix,iz);
        for(let q=0;q<3;q++)assert.equal(a.parentNormal.array[3*i+q],b.fineNormal.array[3*j+q]);
      }
    }
    assert.equal(fine.gpuBytes,194024);
  }
  const last=a.fineNormal.version;
  fine.update(chart,470,153,true,undefined,undefined,parent);
  assert.equal(a.fineNormal.version,last);
  assert.equal(fine.stats.sampled,0);
});
