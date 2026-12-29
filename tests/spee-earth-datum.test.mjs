import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceBiome,surfacePoint,withSurfaceV10} from '../app/game/spee/planetSurface.ts';
import {closePlanetDEM,demDetail,selectPlanetDEM,planetDemStatus,updatePlanetDEM} from '../app/game/spee/planetDEM.ts';
import {undulation} from '../app/game/spee/earthDatum.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {FLIGHT_KEY,flightAction,flightFrame,flightInfo,isPlanetFlight,newFlight,restoreFlight,saveFlight,stepFlight} from '../app/game/spee/planetFlight.ts';
import {inverseGeo} from '../app/game/spee/planetGeodesy.ts';

const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
const point=(lat,lon)=>({lat,lon});
const polder=point(52.294,4.76),badwater=point(36.24,-116.82),dead=point(31.5,35.5);
const close=(actual,target)=>assert.ok(Math.abs(actual-target)<.00001,actual+' ≠ '+target);
function memory(t){
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v),
  }});
  t.after(()=>{if(before)Object.defineProperty(globalThis,'localStorage',before);else delete globalThis.localStorage;});
  return data;
}

test('A negative geoid altitude never implies a flooded bank',()=>{
  for(const [lat,lon,msl] of [[52.294,4.76,-4],[52,4.63,-6],[31.865,35.45,-227.8],[36.24,-116.82,-85.27]]){
    const p=surfacePoint(lat,lon);
    assert.ok(!p.wet&&p.shore>0);
    close(p.height,msl);
    assert.notEqual(surfaceBiome(lat,lon,p.height,p.wet),'ocean');
  }
  for(const [lat,lon,msl] of [[31.5,35.5,-422],[42,51,-28],[32.8,35.58,-212],[0,-30,0]]){
    const p=surfacePoint(lat,lon);
    assert.ok(p.wet&&p.shore<0);
    close(p.height,msl);
    const s=newFlight({lat,lon},START_JD,msl-10);
    assert.equal(s.agl,3);
    close(s.altitude,msl+3);
    flightAction(s,'interact');
    assert.ok(!s.landing&&!flightInfo(s).enabled);
    assert.ok(isPlanetFlight(s));
  }
});

test('Flight, touch-down, walking, storage and return all use the same signed datum',t=>{
  memory(t);
  for(const pos of [polder,badwater,point(31.865,35.45)]){
    const ground=surfacePoint(pos.lat,pos.lon).height;
    let s=newFlight(pos,START_JD,ground+7);
    flightAction(s,'interact');
    for(let i=0;i<60&&!s.onFoot;i++)stepFlight(s,idle,.25);
    assert.ok(s.onFoot&&s.altitude<0&&s.agl===0);
    const start=structuredClone(s);
    for(let i=0;i<90;i++)stepFlight(s,{...idle,forward:1},1/60);
    assert.ok(inverseGeo(s,start).metres>2);
    close(s.altitude,surfacePoint(s.lat,s.lon).height);
    assert.ok(saveFlight(s));
    const loaded=restoreFlight();
    assert.deepEqual(loaded,s);
    s=loaded;
    flightAction(s,'guide');
    for(let i=0;i<200&&s.auto;i++)stepFlight(s,idle,.1);
    assert.ok(flightInfo(s).enabled);
    flightAction(s,'interact');
    assert.ok(!s.onFoot&&isPlanetFlight(s));
    const f=flightFrame(s,.02);
    close(f.altitude,ground+f.agl);
    for(let i=0;i<60;i++)stepFlight(s,{...idle,lift:-1},1/60);
    assert.equal(s.agl,3);
    assert.ok(isPlanetFlight(s));
  }
});

test('Bookmarks over the legacy raised Dead Sea keep their clearance and reject altered heights',t=>{
  const data=memory(t);
  const old=withSurfaceV10(()=>newFlight(dead,START_JD,30.1));
  assert.equal(old.agl,30);
  const put=state=>data.set(FLIGHT_KEY,JSON.stringify({version:2,state}));
  put(old);
  const now=restoreFlight();
  close(now.agl,old.agl);
  close(now.altitude,-392);
  assert.ok(isPlanetFlight(now)&&saveFlight(now));
  put({...old,altitude:-520});
  assert.equal(restoreFlight(),undefined);
  put({...old,altitude:29});
  assert.equal(restoreFlight(),undefined);
});

test('HGT elevation zero on dry land stays dry, signed detail wins and saves rebase without the file',async t=>{
  memory(t);
  t.after(closePlanetDEM);
  const p={...polder,agl:12,onFoot:false,landing:false};
  for(const level of [0,-5]){
    const raw=Buffer.from(new Int16Array(1201**2).fill(level).buffer).swap16();
    selectPlanetDEM([new File([raw],'N52E004.hgt')]);
    updatePlanetDEM(p);
    for(let i=0;planetDemStatus().loading&&i<200;i++)await new Promise(r=>setTimeout(r,5));
    updatePlanetDEM(p);
    assert.equal(demDetail(p.lat,p.lon)?.height,level);
    const ground=surfacePoint(p.lat,p.lon);
    assert.ok(!ground.wet);
    const adjusted=level+undulation(p.lat,p.lon,'EGM96')-undulation(p.lat,p.lon);
    close(ground.height,adjusted);
    assert.notEqual(surfaceBiome(p.lat,p.lon,level,false),'ocean');
    const s=newFlight(p,START_JD,adjusted+9);
    assert.ok(flightInfo(s).enabled&&saveFlight(s));
    close(restoreFlight().altitude,adjusted+9);
    closePlanetDEM();
    close(restoreFlight().agl,9);
    close(restoreFlight().altitude,5);
  }
});
