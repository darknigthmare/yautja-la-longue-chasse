import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { PlanetFauna } from '../app/game/spee/PlanetFauna.ts';
import { PlanetEcology, speciesNames, yukonCentre } from '../app/game/spee/planetEcology.ts';
import { surfaceHeight } from '../app/game/spee/planetSurface.ts';
import { advanceGeo } from '../app/game/spee/planetGeodesy.ts';
import { tangent } from '../app/game/spee/planetGrid.ts';
import { groundECEF } from '../app/game/spee/earthDatum.ts';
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
    const base=groundECEF(a);
    const up=new T.Vector3().setFromMatrixColumn(site.matrix,1);
    const delta=new T.Vector3().setFromMatrixPosition(body).sub(base);
    assert.ok(Math.abs(delta.dot(up)-.87)<.012);
    assert.ok(delta.cross(up).length()<.002);
    const forward=new T.Vector3(0,0,-1).transformDirection(body).transformDirection(site.inverse);
    assert.ok(Math.abs(Math.atan2(forward.x,-forward.z)-a.heading)<1e-5);
    assert.ok(Math.abs(new T.Vector3().setFromMatrixColumn(body,2).length()-.68)<1e-6);
  }
});

test('SPEE · six builds, reduced detail with distance and age independent of adult scale',t=>{
  const {view,trunks,limbs,joints}=scene(t);
  const f=observer(),builds=new Set();
  for(const species of Object.keys(speciesNames)){
    const a=Object.freeze(animal(f,{species}));
    view.update(f,{animals:[a],tracks:[]});
    builds.add(new T.Vector3().setFromMatrixScale(matrix(trunks)).toArray().map(n=>n.toFixed(2)).join());
    const adult=limbs.count,near=joints.count;
    view.update(f,{animals:[{...a,scale:.79}],tracks:[]});
    assert.equal(limbs.count,adult);
    view.update(f,{animals:[{...a,scale:.89,juvenile:true}],tracks:[]});
    assert.ok(limbs.count<adult);
    view.update(f,{animals:[animal(f,{species,distance:74})],tracks:[]});
    assert.ok(joints.count<near&&limbs.count<adult);
  }
  assert.equal(builds.size,6);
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
  // No network in the test. The first draw is already the regional
  // silhouette, in the same position, without the old generic torso.
  const body=view.root.getObjectByName('fauna-'+eco.animals[0].kind);
  assert.ok(body.visible&&body.count>0);
  assert.ok(body.geometry.index.count>0);
  assert.equal(trunks.count,0);
  assert.ok(prints.count>0);
  assert.deepEqual(eco,before);
});

test('SPEE · six reusable batches, hard limits, no stale animals after ascent and release of GPU resources',()=>{
  const view=new PlanetFauna();
  const parent=new T.Group();
  parent.add(view.root);
  const f=observer();
  const eco={animals:Array.from({length:26},(_,i)=>animal(f,{species:'deer',scale:.79,juvenile:true,id:String(i)})),
    tracks:Array(110).fill({...animal(f,{species:'boar'}),left:false,strength:1,age:0})};
  const meshes=view.root.children;
  assert.equal(meshes.length,6);
  view.update(f,eco);
  assert.equal(view.root.getObjectByName('fauna-trunks').count,24);
  assert.equal(view.root.getObjectByName('fauna-prints').count,400);
  assert.ok(!view.root.getObjectByName('fauna-skulls').visible);
  for(const a of eco.animals)Object.assign(a,{species:'wolf',juvenile:false,state:'chase',speed:10});
  for(const track of eco.tracks)track.species='wolf';
  const resources=new Set();
  for(const thermal of [false,true]){
    view.update({...f,thermal},eco);
    assert.equal(view.root.getObjectByName('fauna-skulls').count,24);
    assert.equal(view.root.getObjectByName('fauna-prints').count,700);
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

test('SPEE · wolf stalking, prey tracking, a moving gallop and lowered feeding jaws',t=>{
  const {view,trunks,skulls,joints,limbs}=scene(t);
  const f=observer();
  const wolf=animal(f,{species:'wolf',preyId:'calf',state:'stalk',speed:.75});
  const prey=animal(f,{id:'calf',juvenile:true,scale:.76,distance:11});
  const show=(time,options={},target=prey)=>{
    view.update({...f,time},{animals:[{...wolf,...options},target],tracks:[]});
    return matrix(skulls);
  };
  const stalking=show(1);
  assert.ok(matrix(trunks).elements[13]-wolf.altitude<.55);
  const direction=new T.Vector3(0,0,-1).transformDirection(stalking);
  assert.ok(direction.x>.4&&direction.z<-.83);
  const other=show(1,{},animal(f,{id:'calf',distance:1}));
  assert.ok(new T.Vector3(0,0,-1).transformDirection(other).x<-.4);
  const sprint=show(1.7,{state:'chase',speed:10});
  const stride=active(limbs);
  show(1.82,{state:'chase',speed:10});
  assert.notDeepEqual(active(limbs),stride);
  const low=show(2.78,{state:'feed',speed:0});
  assert.ok(sprint.elements[13]-low.elements[13]>.18);
  const jaws=active(joints);
  show(2.85,{state:'feed',speed:0});
  assert.notDeepEqual(active(joints),jaws);
});

test('SPEE · wolf pad, toes and paired claw tips shrink and rotate together',t=>{
  const {view,prints}=scene(t);
  const f=observer();
  const track={...animal(f,{species:'wolf'}),strength:1,age:1,left:true};
  const show=options=>{
    view.update(f,{animals:[],tracks:[{...track,...options}]});
    assert.equal(prints.count,7);
    return Array.from({length:7},(_,i)=>new T.Vector3().setFromMatrixPosition(matrix(prints,i)));
  };
  const extent=(points,axis)=>Math.max(...points.map(p=>p[axis]))-Math.min(...points.map(p=>p[axis]));
  const north=show({});
  assert.ok(extent(north,'z')>.077);
  assert.ok(north.filter(p=>p.z<north[0].z-.07).length===2);
  assert.ok(north.filter(p=>p.z<north[0].z-.02&&p.z>=north[0].z-.07).length===4);
  const east=show({heading:Math.PI/2});
  assert.ok(east.filter(p=>p.x>east[0].x+.07).length===2);
  const small=show({scale:.55,strength:.8});
  assert.ok(Math.abs(extent(small,'z')/extent(north,'z')-.44)<.001);
});

test('SPEE · winter guard hairs, hemispheres, thermal contrast and equatorial stability',t=>{
  const {view,trunks}=scene(t);
  const fur=(latitude,jd,thermal=false)=>{
    const f=observer(latitude,34);
    view.update({...f,jd,thermal},{animals:[animal(f,{species:'wolf'})],tracks:[]});
    const color=new T.Color();
    trunks.getColorAt(0,color);
    return color.g;
  };
  const june=START_JD+92,december=START_JD+276;
  assert.ok(fur(65,june)<fur(65,december));
  assert.ok(fur(-50,june)>fur(-50,december));
  assert.ok(fur(65,june,true)>fur(65,december,true));
  assert.equal(fur(0,june),fur(0,december));
});

test('SPEE · raised display posture and changing juvenile proportions',t=>{
  const {view,trunks,limbs}=scene(t);
  const f=observer();
  const show=(time,options)=>{
    view.update({...f,time},{animals:[animal(f,{state:'walk',...options})],tracks:[]});
    // The highest tip of a branch rises with the articulated head.
    return Math.max(...Array.from({length:limbs.count},(_,i)=>matrix(limbs,i).elements[13]));
  };
  const neutral=show(0,{});
  assert.ok(show(.8,{state:'display'})-neutral>.07);
  show(2,{juvenile:true,scale:.51});
  const early=new T.Vector3().setFromMatrixScale(matrix(trunks)).z/.51;
  show(3,{juvenile:true,scale:.89});
  const late=new T.Vector3().setFromMatrixScale(matrix(trunks)).z/.89;
  assert.ok(early<late&&late<.68);
});

test('SPEE · live Yukon encounter renders the wolf, tracks and calf on the game clock',t=>{
  const {view,skulls,prints}=scene(t);
  const jd=START_JD+35.24/86400;
  const {lat,lon}=yukonCentre(jd);
  const field=new PlanetEcology();
  const frame={...observer(lat,lon),jd,thermal:true};
  const wolf=field.update(frame).animals.find(a=>a.species==='wolf'&&a.state==='chase');
  assert.ok(wolf);
  const site=advanceGeo(wolf,Math.PI,4);
  const f={...frame,...site,altitude:surfaceHeight(site.lat,site.lon)};
  const snapshot=field.update(f);
  assert.ok(snapshot.animals.some(a=>a.id===wolf.preyId&&a.juvenile));
  assert.ok(snapshot.tracks.some(a=>a.species==='wolf'&&a.distance<18));
  view.update(f,snapshot);
  assert.equal(skulls.visible,false);
  for(const name of ['loup','renne']){
    const regional=view.root.getObjectByName('fauna-'+name);
    assert.ok(regional.visible&&regional.count>0&&regional.material.isShaderMaterial);
  }
  assert.ok(prints.count>0);
});
