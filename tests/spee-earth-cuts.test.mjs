import test from 'node:test';
import {undulation} from '../app/game/spee/earthDatum.ts';
import {demDetail} from '../app/game/spee/planetDEM.ts';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cutAhead,cutRevision,depthAt,setCuts,validCuts,withCuts} from '../app/game/spee/earthCuts.ts';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {newFlight,flightAction,stepFlight,excavateEarth,isPlanetFlight,saveFlight,restoreFlight} from '../app/game/spee/planetFlight.ts';
import {surfacePoint} from '../app/game/spee/planetSurface.ts';
import {GroundRing,tangent} from '../app/game/spee/planetGrid.ts';
import {selectPlanetDEM,updatePlanetDEM,closePlanetDEM,planetDemStatus,withoutPlanetDEM} from '../app/game/spee/planetDEM.ts';

const site={lat:24.3,lon:9.5};
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const read=p=>depthAt(p.lat,p.lon);
const point=p=>surfacePoint(p.lat,p.lon);

test('WGS84 excavation is centred 6 m ahead, crosses seams and rolls off at 4 m',()=>{
  for(const [lat,lon,heading] of [[89.99999,38,0],[-89.99999,23,Math.PI],[0,179.99999,Math.PI/2],[90,-60,.5],[-90,0,1.3]]){
    const from={lat,lon,heading},centre=cutAhead(from);
    near(inverseGeo(from,centre).metres,6);
    assert.ok(validCuts([centre]));
    withCuts([centre],()=>{
      near(read(centre),1.6);
      assert.equal(read(from),0);
      for(const az of [0,Math.PI/2,Math.PI,4.72]){
        near(read(advanceGeo(centre,az,2)),.9);
        near(read(advanceGeo(centre,az,4)),0);
        assert.equal(read(advanceGeo(centre,az,5)),0);
      }
    });
  }
});

test('Depth is bounded, save validation is reentrant and exceptions restore the live cache',t=>{
  t.after(()=>setCuts());
  assert.ok(validCuts([]));
  assert.ok(validCuts(Array(48).fill(site)));
  for(const bad of [null,undefined,{},new Array(1),[null],Array(49).fill(site),[{...site,lat:91}],
    [{...site,lon:180}],[{...site,depth:8}],[{...site,lon:Infinity}],[{...site,lat:'2'}]])assert.ok(!validCuts(bad));
  setCuts([site]);
  const revision=cutRevision();
  setCuts([{...site}]);
  assert.equal(cutRevision(),revision);
  assert.throws(()=>withCuts(undefined,()=>{
    assert.equal(read(site),0);
    withCuts([site,site],()=>near(read(site),1.6));
    assert.equal(read(site),0);
    throw new Error('test interruption');
  }),/test interruption/);
  assert.equal(cutRevision(),revision);
  near(read(site),1.6);
  setCuts();
  assert.ok(cutRevision()>revision);
  assert.equal(read(site),0);
});

test('Dry land collision and half-metre terrain vertices use the same cuts, water and quays stay intact',()=>{
  const base=point(site);
  const material=new T.MeshBasicMaterial(),ring=new GroundRing(.5,material);
  try{
    ring.update(tangent(site.lat,site.lon),0,0,true);
    const positions=ring.geometry.getAttribute('position');
    const before=positions.getY(0);
    withCuts([site],()=>{
      const p=point(site);
      near(base.height-p.height,1.6);
      assert.equal(p.shore,base.shore);
      ring.update(tangent(site.lat,site.lon),0,0,true);
      near(before-positions.getY(0),1.6,.0001);
      near(positions.getY(0),p.height,.0001);
    });
  }finally{ring.geometry.dispose();material.dispose();}
  for(const p of [{lat:0,lon:0},{lat:46.45,lon:6.53},{lat:43.73481,lon:7.42188},{lat:43.74,lon:7.425}]){
    const untouched=point(p);
    assert.ok(untouched.wet||untouched.harbour);
    withCuts([p],()=>assert.deepEqual(point(p),untouched));
  }
});

test('A streamed HGT is excavated once, without changing its stored elevation',async t=>{
  t.after(closePlanetDEM);
  const observer={...site,agl:12,onFoot:false,landing:false};
  const base=point(site).height;
  selectPlanetDEM([new File([new Uint8Array(2*1201**2).fill(1)],'N24E009.hgt')]);
  updatePlanetDEM(observer);
  const until=performance.now()+5000;
  while(planetDemStatus().loading){
    assert.ok(performance.now()<until);
    await new Promise(resolve=>setTimeout(resolve,1));
  }
  updatePlanetDEM(observer);
  const delta=undulation(site.lat,site.lon,'EGM96')-undulation(site.lat,site.lon);
  near(point(site).height,257+delta);
  withCuts([site],()=>{
    near(point(site).height,255.4+delta);
    near(demDetail(site.lat,site.lon).height,257);
    near(withoutPlanetDEM(()=>point(site).height),base-1.6);
  });
  near(point(site).height,257+delta);
});

test('Earth is protected, including on dry land. A version 14 cut remains walkable after saving',t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const storage=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(key,value)=>storage.set(key,value),getItem:key=>storage.get(key)??null,
  }});
  t.after(()=>{
    setCuts();
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  });
  const f=newFlight(site,START_JD);
  const c={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
  flightAction(f,'interact');
  for(let i=0;i<2400&&!f.onFoot;i++)stepFlight(f,c,1/60);
  assert.ok(f.onFoot);
  assert.match(excavateEarth(f),/protégée/);
  assert.equal(f.cuts,undefined);
  c.forward=1;
  for(let i=0;i<560;i++)stepFlight(f,c,1/60);
  const before=structuredClone(f);
  assert.match(excavateEarth(f),/protégée/);
  assert.deepEqual(f,before);
  assert.equal(read(cutAhead(f)),0);
  // Import the same centre a pilot could have created in SPEE 14.
  f.cuts=[cutAhead(f)];
  setCuts(f.cuts);
  const old=structuredClone(f);
  assert.match(excavateEarth(f),/protégée/);
  assert.deepEqual(f,old);
  for(let i=0;i<180&&read(f)<1.599;i++)stepFlight(f,c,1/60);
  assert.ok(read(f)>1.599&&isPlanetFlight(f));
  near(f.altitude-f.agl,point(f).height,.001);
  assert.ok(saveFlight(f));
  setCuts();
  const resumed=restoreFlight();
  assert.deepEqual(resumed,f);
  assert.equal(read(f),0);
  setCuts(resumed.cuts);
  near(resumed.altitude-resumed.agl,point(resumed).height,.001);
  for(let i=0;i<180;i++)stepFlight(resumed,c,1/60);
  assert.ok(isPlanetFlight(resumed));
  assert.equal(read(resumed),0);
});
