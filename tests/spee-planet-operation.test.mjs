import test from 'node:test';
import {undulation} from '../app/game/spee/earthDatum.ts';
import assert from 'node:assert/strict';
import {MONACO} from '../app/game/spee/geo.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {cityRoof,streamedRegions} from '../app/game/spee/planetObstacles.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {selectPlanetDEM,updatePlanetDEM,closePlanetDEM,planetDemStatus} from '../app/game/spee/planetDEM.ts';
import {
  FLIGHT_KEY,flightAction,flightFrame,flightInfo,isPlanetFlight,newFlight,observeFlight,rebasePlanetFlight,
  restoreFlight,saveFlight,setFlightTarget,stepFlight,
} from '../app/game/spee/planetFlight.ts';

const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
const sahara={lat:24.3,lon:9.5};
const lake={lat:46.45,lon:6.53};
const bank={lat:46.41039,lon:6.53217};
const paris={lat:48.86,lon:2.35};
const close=(a,b,t=.001)=>assert.ok(Math.abs(a-b)<t,a+' ≠ '+b);
const op=s=>flightAction(s,'operation');
const phase=s=>flightInfo(s).operation.phase;
function flight(p=sahara,altitude=408000){
  const s=newFlight(p,START_JD,altitude);
  s.fast=3;
  return s;
}
function until(s,done,seconds=50){
  for(let i=0;i<seconds*20&&!done(s);i++) stepFlight(s,idle,.05);
  assert.ok(isPlanetFlight(s));
  assert.ok(done(s),'Inattendu · '+phase(s)+' · '+flightInfo(s).prompt);
}
function surface(s){
  const h=surfaceHeight(s.lat,s.lon);
  close(s.altitude-s.agl,h);
  assert.ok(s.onFoot||s.agl>=3);
  assert.ok(isPlanetFlight(s));
}
function atPost(){
  const s=flight(paris,100);
  op(s);until(s,p=>p.onFoot);
  op(s);until(s,p=>!p.auto);
  return s;
}
function storage(t){
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),
  }});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;});
  return data;
}

const adjust=({lat,lon},raw)=>raw+undulation(lat,lon,'EGM96')-undulation(lat,lon);

test('A complete powered sortie remains continuous through entry, landing, survey and extraction after reload',t=>{
  const data=storage(t);
  let s=flight();
  const phases=[];
  let peak=0,lastAltitude=s.altitude;
  op(s);
  for(let i=0;i<1500;i++){
    const wasFoot=s.onFoot;
    stepFlight(s,idle,1/30);
    const info=flightInfo(s).operation;
    surface(s);
    const frame=flightFrame(s,1/30);
    assert.equal(frame.mask,s.mask);
    assert.equal(frame.charge,s.charge);
    assert.equal(frame.vertical,s.vertical);
    assert.equal(frame.entryHeat,info.heat);
    assert.ok(info.heat>=0&&info.heat<=1);
    peak=Math.max(peak,info.heat);
    if(wasFoot!==s.onFoot)assert.ok(Math.abs(s.altitude-lastAltitude)<5);
    lastAltitude=s.altitude;
    if(info.phase===phases.at(-1))continue;
    phases.push(info.phase);
    assert.ok(saveFlight(s));
    assert.equal(JSON.parse(data.get(FLIGHT_KEY)).version,2);
    const resumed=restoreFlight();
    assert.deepEqual(resumed,s);
    s=resumed;
    if(info.phase==='survey'){
      assert.ok(s.onFoot&&s.ship);
      if(phases.length===4){
        close(info.distance,32);
        assert.equal(observeFlight(s),false);
      }else close(info.distance,0,.05);
      op(s);
    }
    if(info.phase==='complete')break;
  }
  assert.ok(peak>.5);
  assert.deepEqual(phases,['entry','braking','landing','survey','walk','survey','return','ascent','complete']);
  const receipt=flightInfo(s).operation.observation;
  close(s.altitude,408000);
  assert.ok(s.jd>receipt.jd&&receipt.jd>START_JD);
  close(receipt.altitude,surfaceHeight(receipt.lat,receipt.lon));
  close(inverseGeo(sahara,receipt).metres,41,.05);
  close(inverseGeo(s,sahara).metres,0);
  assert.ok(!s.auto&&!s.onFoot&&!s.ship&&!s.assist);
  op(s);
  assert.equal(phase(s),'entry');
});

test('Starting in geodesic transit defers descent to the chosen point and checks the final bearing',()=>{
  const s=flight(MONACO);
  setFlightTarget(s,sahara);
  op(s);
  assert.equal(phase(s),'approach');
  until(s,p=>!p.auto);
  assert.equal(phase(s),'entry');
  close(inverseGeo(s,sahara).metres,0);
  until(s,p=>p.onFoot);
  close(inverseGeo(s.ship,sahara).metres,0);
  assert.ok(flightInfo(s).operation.post);
});

test('An unsafe shore, open water, a cliff and an occupied city block cannot engage automatic insertion',()=>{
  const wall=advanceGeo(MONACO,Math.PI*1.5,80);
  const height=cityRoof(wall.lat,wall.lon,9);
  assert.ok(height>0);
  for(const p of [lake,{lat:0,lon:-35},{lat:27.68,lon:87.04},wall]){
    const s=flight(p);
    const before=structuredClone(s);
    op(s);
    assert.deepEqual(s,before);
    assert.equal(flightInfo(s).operation.enabled,false);
    assert.equal(phase(s),'idle');
  }
  const s=flight();
  setFlightTarget(s,lake);
  op(s);
  assert.ok(s.auto&&!s.operation);
  until(s,p=>!p.auto);
  assert.equal(flightInfo(s).operation.hint,'Surface en eau');
  assert.ok(!s.onFoot&&!s.landing);
});

test('Observation is local to the post and consumes a charged mask. The pilot can interrupt and resume the return',()=>{
  const s=atPost();
  flightAction(s,'mask');
  assert.equal(observeFlight(s),false);
  assert.equal(flightInfo(s).operation.enabled,false);
  flightAction(s,'mask');
  s.charge=4;
  op(s);
  assert.equal(phase(s),'survey');
  stepFlight(s,idle,1);
  const before=s.charge;
  assert.ok(observeFlight(s));
  close(s.charge,before-5);
  assert.equal(observeFlight(s),false);
  stepFlight(s,idle,.15);
  assert.ok(s.auto&&s.onFoot);
  const receipt=flightInfo(s).operation.observation;
  stepFlight(s,{...idle,right:1},.2);
  assert.equal(s.auto,false);
  assert.deepEqual(flightInfo(s).operation.observation,receipt);
  op(s);until(s,p=>!p.onFoot);
  assert.equal(phase(s),'ascent');
  until(s,p=>!p.assist);
  assert.equal(phase(s),'complete');
  assert.deepEqual(flightInfo(s).operation.observation,receipt);
  flightAction(s,'interact');
  until(s,p=>p.onFoot);
  assert.equal(phase(s),'idle');
});

test('A manual command, a brake and a second insertion order return control without landing or teleporting',()=>{
  for(const mode of ['brake','operation','roll']){
    const s=flight(bank);
    op(s);
    until(s,p=>p.agl<60000);
    const previous=s.altitude,speed=Math.abs(s.vertical);
    if(mode==='roll')stepFlight(s,{...idle,right:1},.01);
    else flightAction(s,mode);
    assert.equal(phase(s),'idle');
    assert.ok(!s.assist&&!s.landing&&!s.auto);
    assert.ok(Math.abs(previous-s.altitude)<=speed*s.rate*.01+.001);
    until(s,p=>Math.abs(p.vertical)<.01&&!p.speed);
    assert.ok(!s.onFoot);
    surface(s);
  }
  const s=flight(bank,500);
  op(s);until(s,p=>p.onFoot);
  op(s);stepFlight(s,idle,.5);
  assert.equal(phase(s),'walk');
  op(s);
  assert.ok(!s.auto);
  assert.equal(phase(s),'survey');
  flightAction(s,'back');
  assert.equal(phase(s),'idle');
  surface(s);
});

test('The survey post stays reachable across the date line, at a pole, on a lakeshore and beside surveyed buildings',()=>{
  for(const p of [MONACO,bank,{lat:-90,lon:-180},{lat:-85,lon:179.99999}]){
    const s=flight(p,12000);
    if(p.lon===179.99999)s.heading=Math.PI*1.5;
    op(s);
    until(s,p=>p.onFoot);
    op(s);until(s,p=>!p.auto);
    if(p.lon===179.99999)assert.ok(s.lon<0);
    assert.ok(observeFlight(s));
    until(s,p=>p.operation?.phase==='complete');
    close(s.altitude,408000);
    close(inverseGeo(p,s).metres,0);
    surface(s);
  }
});

test('A bookmark rejects fabricated phases, malformed receipts and remote ground posts',t=>{
  const data=storage(t);
  const s=atPost();
  assert.ok(saveFlight(s));
  const saved=data.get(FLIGHT_KEY);
  for(const operation of [null,{},[],{phase:'launch'},{phase:'ascent'},{phase:'survey',post:lake},
    {phase:'walk',post:s.operation.post},{phase:'survey',post:{...s.operation.post,z:1}},
    {phase:'return',observation:{...s.operation.post,jd:s.jd+1,altitude:s.altitude}}]){
    assert.equal(saveFlight({...s,operation}),false);
    assert.equal(data.get(FLIGHT_KEY),saved);
    data.set(FLIGHT_KEY,JSON.stringify({version:2,state:{...s,operation}}));
    assert.equal(restoreFlight(),undefined);
    data.set(FLIGHT_KEY,saved);
  }
});

test('An old flight above a newly occupied roof resumes at a safe clearance and manual descent holds it',t=>{
  const data=storage(t);
  const p=advanceGeo(MONACO,Math.PI*1.5,80);
  const top=cityRoof(p.lat,p.lon,9);
  const s=flight(p,0);
  assert.equal(flightInfo(s).roofClearance,3);
  const old={...s,agl:3,altitude:surfaceHeight(p.lat,p.lon)+3};
  assert.ok(old.altitude<top);
  data.set(FLIGHT_KEY,JSON.stringify({version:2,state:old}));
  const resumed=restoreFlight();
  assert.equal(resumed.recovery,'building');
  close(resumed.altitude,top+12);
  flightAction(resumed,'descend');
  until(resumed,p=>!p.assist);
  close(flightInfo(resumed).roofClearance,12);
  for(let i=0;i<100;i++){
    stepFlight(resumed,{...idle,lift:-1},.05);
    assert.ok(flightInfo(resumed).roofClearance>=3-1e-6);
  }
  close(resumed.altitude,top+3);
  assert.equal(flightInfo(resumed).prompt,'Bâtiment sous la coque');
});

test('A streamed HGT approach saves against shipped relief without altering the live mission or requiring its files',async t=>{
  storage(t);t.after(closePlanetDEM);
  const s=flight(sahara,surfaceHeight(sahara.lat,sahara.lon)+300);
  await install(s,'N24E009.hgt');
  close(s.altitude,adjust(s,2810));
  close(s.agl,300);
  op(s);until(s,p=>p.onFoot);
  close(s.altitude,adjust(s,2510));
  const current=structuredClone(s);
  assert.ok(saveFlight(s));
  assert.deepEqual(s,current);
  const reloaded=restoreFlight();
  assert.ok(reloaded.onFoot);
  close(reloaded.altitude,adjust(reloaded,2510));
  closePlanetDEM();
  const permanent=restoreFlight();
  assert.ok(permanent.onFoot);
  close(permanent.altitude,surfaceHeight(s.lat,s.lon));
  assert.ok(Math.abs(permanent.altitude-s.altitude)>100);
  assert.equal(phase(permanent),'survey');
  surface(permanent);
});

test('Manual low flight stops at a facade, guidance climbs before crossing, and the scout cannot walk through it',()=>{
  const s=flight(MONACO,15);
  s.fast=0;
  s.heading=Math.PI*1.5;
  for(let i=0;i<200&&!s.refusal;i++){
    const old=s.altitude;
    stepFlight(s,{...idle,forward:1},.05);
    assert.ok(s.altitude<old+1);
  }
  assert.equal(s.refusal,'Façade · remonte la coque');
  assert.equal(s.speed,0);
  assert.equal(cityRoof(s.lat,s.lon,9),null);
  const target=advanceGeo(MONACO,Math.PI*1.5,80);
  const top=cityRoof(target.lat,target.lon,9);
  assert.ok(top>s.altitude);
  setFlightTarget(s,target);
  for(let i=0;i<450&&s.auto;i++){
    const old=s.altitude;
    stepFlight(s,idle,.05);
    assert.ok(s.altitude<old+1.5);
    surface(s);
  }
  assert.ok(!s.auto&&s.altitude>=top+3);
  close(inverseGeo(s,target).metres,0);
  const scout=flight(MONACO,15);
  scout.heading=Math.PI*.5;
  flightAction(scout,'interact');
  until(scout,p=>p.onFoot);
  for(let i=0;i<100&&!scout.obstacle;i++)stepFlight(scout,{...idle,forward:1},.05);
  assert.equal(scout.obstacle,'building');
  assert.equal(cityRoof(scout.lat,scout.lon,.42),null);
});

async function install(s,name){
  const words=new Int16Array(1201**2).fill(2510);
  selectPlanetDEM([new File([Buffer.from(words.buffer).swap16()],name)]);
  assert.equal(updatePlanetDEM(s),false);
  const limit=performance.now()+5000;
  while(planetDemStatus().loading){
    assert.ok(performance.now()<limit);
    await new Promise(r=>setTimeout(r,5));
  }
  assert.ok(updatePlanetDEM(s));
  rebasePlanetFlight(s);
}

test('A temporarily flattened slope does not strand a walker when the original HGT file is absent on reload',async t=>{
  storage(t);t.after(closePlanetDEM);
  const p={lat:27.68,lon:87.04};
  const s=flight(p,surfaceHeight(p.lat,p.lon)+50);
  assert.equal(flightInfo(s).enabled,false);
  await install(s,'N27E087.hgt');
  op(s);until(s,p=>p.onFoot);
  assert.ok(saveFlight(s));
  assert.ok(s.onFoot&&s.operation.post);
  closePlanetDEM();
  const safe=restoreFlight();
  assert.ok(!safe.onFoot&&!safe.ship&&!safe.operation&&!safe.auto);
  assert.equal(safe.recovery,'slope');
  close(safe.agl,12);
  surface(safe);
});

test('A streamed footprint appearing below the vehicle interrupts insertion and clears its new roof',t=>{
  const id='survey-post-tile';
  t.after(()=>streamedRegions.delete(id));
  const s=flight(sahara,surfaceHeight(sahara.lat,sahara.lon)+25);
  op(s);
  assert.equal(phase(s),'braking');
  const ring=[[9.4998,24.2998],[9.5002,24.2998],[9.5002,24.3002],[9.4998,24.3002]];
  streamedRegions.set(id,{id,name:'Site de contrôle',bounds:[9.499,24.299,9.501,24.301],origin:[9.5,24.3],
    buildings:[{id:'house',height:80,ring}],parks:[],water:[],trees:[],roads:[]});
  rebasePlanetFlight(s);
  assert.ok(!s.auto&&!s.assist&&!s.operation&&!s.landing);
  assert.equal(s.recovery,'building');
  close(flightInfo(s).roofClearance,12);
  surface(s);
  streamedRegions.delete(id);
  const previous=s.altitude;
  rebasePlanetFlight(s);
  close(s.altitude,previous);
  assert.equal(flightInfo(s).roofClearance,null);
  surface(s);
});
