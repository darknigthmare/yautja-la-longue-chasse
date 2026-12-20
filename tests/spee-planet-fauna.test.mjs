import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { PlanetFauna } from '../app/game/spee/PlanetFauna.ts';
import { PlanetEcology, speciesNames } from '../app/game/spee/planetEcology.ts';
import { surfaceHeight } from '../app/game/spee/planetSurface.ts';
import { advanceGeo } from '../app/game/spee/planetGeodesy.ts';
import { tangent } from '../app/game/spee/planetGrid.ts';
import { geoToECEF } from '../app/game/spee/geo.ts';
import { START_JD } from '../app/game/spee/physics.ts';

const observer=(lat=46.41039,lon=6.53217)=>({
  lat,lon,altitude:surfaceHeight(lat,lon),heading:0,pitch:0,jd:START_JD,
  agl:0,thermal:false,onFoot:true,cloak:true,third:false,ship:null,time:1,dt:0,speed:0,
});
function animal(f,options={}){
  const {lat,lon}=advanceGeo(f,Math.PI/2,options.distance??5);
  return {lat,lon,altitude:surfaceHeight(lat,lon),distance:5,id:'0-12-34-1',
    species:'deer',heading:0,state:'alert',speed:0,scale:1,...options};
}

function scene(t){
  const view=new PlanetFauna();
  t.after(()=>view.dispose());
  return Object.fromEntries([['view',view],...view.root.children.map(m=>[m.name.slice(6),m])]);
}
function matrix(mesh,i=0){
  const m=new T.Matrix4();
  mesh.getMatrixAt(i,m);
  return m;
}
const active=mesh=>mesh.instanceMatrix.array.slice(0,mesh.count*16);
function matching(mesh,hex){
  const indices=[];
  const color=new T.Color();
  for(let i=0;i<mesh.count;i++){
    mesh.getColorAt(i,color);
    if(color.getHex()===hex)indices.push(i);
  }
  return indices;
}

test('SPEE · the same WGS84 positions, headings and physical scale survive moving the origin across ±180° and near the poles',t=>{
  const {view,trunks}=scene(t);
  for(const f of [observer(0,179.99999),observer(89.99999,0),observer(-89.99999,180),observer(27.988,86.9)]){
    const a=animal(f,{heading:1.55});
    const origin=tangent(f.lat,f.lon),site=tangent(a.lat,a.lon);
    view.update(f,{animals:[a],tracks:[]});
    const body=matrix(trunks).premultiply(origin.matrix);
    const base=geoToECEF(a);
    const up=new T.Vector3().setFromMatrixColumn(site.matrix,1);
    const delta=new T.Vector3().setFromMatrixPosition(body).sub(base);
    assert.ok(Math.abs(delta.dot(up)-.87)<.012);
    assert.ok(delta.cross(up).length()<.002);
    const forward=new T.Vector3(0,0,-1).transformDirection(body).transformDirection(site.inverse);
    assert.ok(Math.abs(Math.atan2(forward.x,-forward.z)-a.heading)<1e-5);
    assert.ok(Math.abs(new T.Vector3().setFromMatrixColumn(body,2).length()-.68)<1e-6);
  }
});

test('SPEE · five builds, reduced detail with distance and young animals with no adult rack',t=>{
  const {view,trunks,limbs,joints}=scene(t);
  const f=observer(),builds=new Set();
  for(const species of Object.keys(speciesNames)){
    const a=Object.freeze(animal(f,{species}));
    view.update(f,{animals:[a],tracks:[]});
    builds.add(new T.Vector3().setFromMatrixScale(matrix(trunks)).toArray().map(n=>n.toFixed(2)).join());
    const adult=limbs.count,near=joints.count;
    view.update(f,{animals:[{...a,scale:.79}],tracks:[]});
    assert.ok(limbs.count<adult);
    view.update(f,{animals:[animal(f,{species,distance:74})],tracks:[]});
    assert.ok(joints.count<near&&limbs.count<adult);
  }
  assert.equal(builds.size,5);
});

test('SPEE · breathing, stride, grazing and a continuous alert response stay still while paused',t=>{
  const {view,trunks,joints,limbs}=scene(t);
  const f=observer(),a=animal(f,{speed:1,state:'walk'});
  const show=(time,options={})=>view.update({...f,time,thermal:true},{animals:[{...a,...options}],tracks:[]});
  show(1);
  const still=active(limbs),chest=active(trunks);
  show(1);
  assert.deepEqual(active(limbs),still);
  show(1.13);
  assert.notDeepEqual(active(limbs),still);
  assert.notDeepEqual(active(trunks),chest);
  const nose=()=>{
    // Identify the warm muzzle by its width. Ears may point ahead of a tilted nose.
    const warm=matching(joints,0xff7020);
    return warm.map(i=>matrix(joints,i)).find(m=>Math.abs(new T.Vector3().setFromMatrixScale(m).x-.065)<1e-5).elements[13];
  };
  show(1.92,{state:'graze',speed:0});
  const low=nose();
  show(1.94,{state:'alert',speed:0});
  const rising=nose();
  show(2.50,{state:'alert',speed:0});
  assert.ok(low<rising&&rising<nose()&&nose()-low>.65);
  show(2.76,{state:'flee',speed:10});
  assert.ok(active(limbs).every(Number.isFinite));
});

test('SPEE · visible cloven prints follow strength, terrain and heading, with dewclaws on boar tracks',t=>{
  const {view,prints}=scene(t);
  const f=observer();
  const track={...animal(f),age:0,strength:1,left:true};
  const show=(options={},where=f)=>view.update(where,{animals:[],tracks:[{...track,...options}]});
  show();
  assert.equal(prints.count,2);
  const fresh=matrix(prints);
  const length=m=>new T.Vector3().setFromMatrixColumn(m,2).length();
  const up=new T.Vector3().setFromMatrixColumn(fresh,1).normalize();
  const site=tangent(track.lat,track.lon);
  const expected=new T.Vector3(site.project(-.12,0).y-site.project(.12,0).y,.24,site.project(0,-.12).y-site.project(0,.12).y).normalize();
  assert.ok(up.dot(expected)>.999);
  show({strength:.45});
  assert.ok(length(matrix(prints))<length(fresh)*.6);
  show({heading:Math.PI/2,species:'boar'});
  assert.equal(prints.count,4);
  assert.ok(Math.abs(matrix(prints).elements[8])>.04);
  show({strength:0});
  assert.equal(prints.count,0);
  show({distance:19});
  assert.equal(prints.count,0);
  show({},{...f,onFoot:false});
  assert.equal(prints.count,0);
});

test('SPEE · thermal view separates antlers, body and limbs, respects depth and restores daylight materials',t=>{
  const {view,trunks,joints,limbs,shadows}=scene(t);
  const f=observer(),eco={animals:[animal(f)],tracks:[]};
  const materials=[trunks,joints,limbs].map(m=>m.material);
  view.update(f,eco);
  assert.ok(shadows.visible);
  view.update({...f,thermal:true},eco);
  assert.ok(!shadows.visible&&trunks.material.isShaderMaterial);
  assert.ok(trunks.material.depthTest&&trunks.material.depthWrite);
  assert.ok(matching(trunks,0xffdb55).length===1);
  assert.ok(matching(limbs,0x842642).length>0&&matching(limbs,0xff7020).length>0);
  const animals=['reindeer','gazelle'].map((species,i)=>animal(f,{species,id:String(i)}));
  view.update({...f,thermal:true},{animals,tracks:[]});
  const heat=i=>{
    const color=new T.Color();
    trunks.getColorAt(i,color);
    return color.g;
  };
  assert.ok(heat(1)>heat(0));
  view.update(f,eco);
  [trunks,joints,limbs].forEach((m,i)=>assert.equal(m.material,materials[i]));
});

test('SPEE · stationary impressions follow the floating origin and retain the correct location after re-sorting',t=>{
  const {view,prints}=scene(t);
  const f=observer(),tracks=[2,4].map(distance=>({...animal(f,{distance}),strength:1,left:true,age:0}));
  const show=(eye,order)=>{
    view.update(eye,{animals:[],tracks:order});
    const m=matrix(prints).premultiply(tangent(eye.lat,eye.lon).matrix);
    return new T.Vector3().setFromMatrixPosition(m);
  };
  const first=show(f,tracks);
  const moved={...f,...advanceGeo(f,.7,1.3)};
  assert.ok(show(moved,tracks).distanceTo(first)<.002);
  assert.ok(show(moved,[...tracks].reverse()).distanceTo(first)>1.9);
  assert.ok(show(moved,tracks).distanceTo(first)<.002);
});

test('SPEE · a global ecology frame reaches the renderer without mutating simulation state',t=>{
  const {view,trunks,prints}=scene(t);
  const f=observer(24.300176141,9.499746695);
  const eco=new PlanetEcology().update(f),before=structuredClone(eco);
  assert.ok(eco.animals.some(a=>a.species==='gazelle'&&a.distance<15));
  view.update(f,eco);
  assert.ok(trunks.count>0);
  assert.ok(prints.count>0);
  assert.deepEqual(eco,before);
});

test('SPEE · five reusable batches, hard limits, no stale animals after ascent and release of GPU resources',()=>{
  const view=new PlanetFauna();
  const parent=new T.Group();
  parent.add(view.root);
  const f=observer();
  const eco={animals:Array.from({length:26},(_,i)=>animal(f,{species:'deer',scale:.79,id:String(i)})),
    tracks:Array(110).fill({...animal(f,{species:'boar'}),left:false,strength:1,age:0})};
  const meshes=view.root.children;
  assert.equal(meshes.length,5);
  view.update(f,eco);
  assert.equal(view.root.getObjectByName('fauna-trunks').count,24);
  assert.equal(view.root.getObjectByName('fauna-prints').count,400);
  const resources=new Set();
  for(const thermal of [false,true]){
    view.update({...f,thermal},eco);
    for(const mesh of meshes){
      assert.ok(mesh.count<=mesh.instanceMatrix.count);
      assert.ok(active(mesh).every(Number.isFinite));
      resources.add(mesh);resources.add(mesh.material);resources.add(mesh.geometry);
    }
  }
  view.update({...f,agl:280},eco);
  assert.ok(!view.root.visible&&meshes.every(m=>!m.count&&!m.visible));
  view.update(f,eco);
  view.update(f,null);
  assert.ok(!view.root.visible);
  for(const item of resources)item.addEventListener('dispose',()=>resources.delete(item));
  view.dispose();
  assert.equal(resources.size,0);
  assert.equal(parent.children.length,0);
});
