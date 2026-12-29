import test from 'node:test';
import assert from 'node:assert/strict';
import {MONACO,WGS84} from '../app/game/spee/geo.ts';
import {ellipsoidal} from '../app/game/spee/earthDatum.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {ATMOSPHERE,bankAngle,enterAtmosphere,leaveAtmosphere} from '../app/game/spee/pilotTransition.ts';
import {MAX_BANK,MAX_PITCH,SKIFF_LIMIT} from '../app/game/spee/planetFrame.ts';
import {FLIGHT_KEY,flightAction,flightFrame,flightInfo,isPlanetFlight,newFlight,restoreFlight,saveFlight,
  setFlightTarget,stepFlight} from '../app/game/spee/planetFlight.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {cityRoof} from '../app/game/spee/planetObstacles.ts';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';

const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
const place={lat:24.3,lon:9.5};
const h={...place,heading:-.32,pitch:-1.54,roll:.32,altitude:ATMOSPHERE,east:3200,north:-2000,up:-9800};
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b);
const angle=(a,b,tol=1e-8)=>close(Math.sin((a-b)*.5),0,tol);
const energy=s=>Math.hypot(s.speed,s.vertical);
const from=p=>enterAtmosphere({...h,...p},START_JD);
function run(s,seconds,c={}){
  for(let i=0;i<Math.round(seconds*60);i++)stepFlight(s,{...idle,...c},1/60);
  assert.ok(isPlanetFlight(s));
}
function until(s,done,c={},seconds=60){
  for(let i=0;i<seconds*20&&!done();i++)stepFlight(s,{...idle,...c},.05);
  assert.ok(isPlanetFlight(s));
  assert.ok(done(),JSON.stringify(s).slice(0,600));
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

test('Both helms preserve all three velocity components independently of nose, trim, date and camera',()=>{
  for(const entry of [h,{...h,east:0,north:0,up:-SKIFF_LIMIT,pitch:-MAX_PITCH},
    {...h,east:-11000,north:50,up:-1200,lat:-90,lon:-180,heading:Math.PI},
    {...h,east:0,north:0,up:0,lat:90,lon:168.92,roll:undefined}]){
    const s=enterAtmosphere(entry,START_JD,true,false);
    const f=flightFrame(s,0),restored=leaveAtmosphere(s);
    assert.ok(isPlanetFlight(s)&&s.manual&&f.manual&&!f.third);
    assert.equal(s.fast,3);assert.equal(s.jd,START_JD);
    for(const key of ['east','north','up','lat','lon','altitude','pitch'])close(restored[key],entry[key],1e-9);
    angle(restored.heading,entry.heading);angle(f.heading,entry.heading);
    close(f.roll,entry.roll??0);close(f.vertical,entry.up);
    close(f.speed,Math.hypot(entry.east,entry.north));
    angle(f.course,f.speed?Math.atan2(entry.east,entry.north):entry.heading);
  }
  assert.throws(()=>from({east:12000}),RangeError);
  assert.throws(()=>from({up:NaN}),RangeError);
  const s=from({});
  const old=energy(s);
  run(s,1/60);
  assert.ok(energy(s)>.999*old&&s.vertical< -9700&&s.altitude<ATMOSPHERE);
});

test('Upward crossing consumes only the exact fraction of controls and clocks before the seam',()=>{
  for(const boost of [false,true]){
    const s=enterAtmosphere({...h,altitude:119997,east:2300,north:-1450,up:300,pitch:.43},START_JD,boost);
    const start=structuredClone(s),c={...idle,yaw:.55,pitch:.42,roll:.7};
    const remaining=stepFlight(s,c,.2,true);
    assert.ok(remaining>0&&remaining<.2);
    close(ellipsoidal(s).altitude,ATMOSPHERE,1e-8);
    close(remaining+s.time,.2,1e-10);
    const factor=boost?128:1;
    close(s.time*factor,.01,1e-7);
    close((s.jd-start.jd)*86400,.01,.0001);
    const arrival=advanceGeo(start,start.course,start.speed*.01*WGS84.a/(WGS84.a+119998.5));
    close(inverseGeo(s,arrival).metres,0,.001);
    angle(s.heading,start.heading+c.yaw*.78*s.time+arrival.heading-start.course);
    close(s.pitch,start.pitch+c.pitch*.78*s.time);
    close(s.roll,bankAngle(start.roll,c,s.time));
    const helm=leaveAtmosphere(s);
    close(helm.up,300,.001);
    close(Math.hypot(helm.east,helm.north),start.speed,.001);
    const frozen=structuredClone(s);
    close(stepFlight(s,c,.2,true),.2);
    assert.deepEqual(s,frozen);
  }
});

test('Manual upward handoff responds to a held stick even from zero vertical speed',()=>{
  const s=from({altitude:119999.6,up:0,east:0,north:0,pitch:Math.PI/6,heading:0,roll:0});
  const c={...idle,forward:1,sprint:true};
  const remaining=stepFlight(s,c,.2,true);
  const expected=Math.sqrt(.8/144);
  close(.2-remaining,expected,1e-6);
  close(ellipsoidal(s).altitude,ATMOSPHERE);
  close(s.vertical,144*expected,.001);
  close(s.speed,288*Math.cos(Math.PI/6)*expected,.001);
  const standalone=from({altitude:119990,up:200,east:0,north:0});
  assert.equal(stepFlight(standalone,c,.2),undefined);
  assert.ok(ellipsoidal(standalone).altitude>ATMOSPHERE);
});

test('Neutral throttle retains vacuum momentum. Nose rotation, reverse thrust and braking have independent effects',()=>{
  const s=from({altitude:122000,heading:Math.PI/2,pitch:Math.PI/6,roll:0,east:0,north:0,up:0});
  run(s,1,{forward:1});
  close(energy(s),48,.001);close(s.vertical,24,.0001);
  close(s.speed,48*Math.cos(Math.PI/6),.001);
  const speed=s.speed,vertical=s.vertical,course=s.course;
  run(s,1,{yaw:1,pitch:-.5});
  close(s.speed,speed);close(s.vertical,vertical);
  angle(s.course,course,2e-5);
  assert.ok(s.roll>.15&&s.heading-s.course>.75&&s.pitch<.15);
  flightAction(s,'back');
  run(s,.25);assert.ok(s.speed>0&&s.speed<speed&&s.vertical>0);
  until(s,()=>!s.braking);
  close(energy(s),0);
  const parked=structuredClone(s);
  run(s,1);close(inverseGeo(s,parked).metres,0);close(s.altitude,parked.altitude);
  run(s,1,{forward:-1});
  assert.ok(s.vertical<0);
  angle(s.course,s.heading+Math.PI,1e-5);
});

test('Commanded bank curves a low pass in the direction of the lowered wing and self-levels on release',()=>{
  const altitude=surfaceHeight(place.lat,place.lon)+650;
  const level=from({heading:0,roll:0,pitch:0,altitude,east:0,north:110,up:0});
  const right=structuredClone(level),left=structuredClone(level);
  run(right,1,{roll:1});run(left,1,{roll:-1});run(level,1);
  assert.ok(right.roll>1&&left.roll< -1);
  assert.ok(right.lon>level.lon&&left.lon<level.lon);
  close(right.speed,left.speed,.01);
  assert.ok(level.speed<110&&level.speed>30);
  run(right,4);close(right.roll,0);
  const a=bankAngle(0,{...idle,right:1},.2);
  assert.ok(a>0&&a<MAX_BANK);
  close(bankAngle(0,{...idle,roll:1},.2),bankAngle(bankAngle(0,{...idle,roll:1},.1),{...idle,roll:1},.1));
});

test('Maximum entry speed dissipates under atmospheric drag, preserves terrain clearance and permits a precise sortie',()=>{
  const s=enterAtmosphere({...h,east:0,north:0,up:-SKIFF_LIMIT,pitch:-MAX_PITCH},START_JD,true);
  let speed=SKIFF_LIMIT,wasLow=false;
  for(let i=0;i<800&&s.agl>3;i++){
    const handoff=stepFlight(s,{...idle,lift:-1,sprint:true},.05,true);
    assert.equal(handoff,undefined);
    assert.ok(s.agl>=3&&Math.abs(s.vertical)<=SKIFF_LIMIT&&isPlanetFlight(s));
    if(s.altitude<80000&&s.agl>1000)assert.ok(Math.abs(s.vertical)<speed+.01);
    if(s.agl<30){assert.equal(s.rate,1);wasLow=true;}
    speed=Math.abs(s.vertical);
  }
  assert.ok(wasLow);
  close(s.agl,3);close(s.vertical,0);
  flightAction(s,'interact');
  until(s,()=>s.onFoot);
  assert.equal(flightFrame(s,0).manual,false);
  assert.throws(()=>leaveAtmosphere(s),RangeError);
  flightAction(s,'pilot');assert.ok(s.manual);
  flightAction(s,'interact');
  assert.ok(!s.onFoot&&flightInfo(s).manual);
  run(s,1,{lift:.25});
  assert.ok(s.agl>3&&s.agl<8);
  flightAction(s,'brake');until(s,()=>!s.braking);
  assert.ok(!s.speed&&!s.vertical);
});

test('A pilot can hand over to a local guide and take back the stick without discarding momentum',()=>{
  const s=newFlight(place,START_JD,5000);
  assert.equal(flightInfo(s).manual,false);
  flightAction(s,'pilot');
  assert.equal(flightInfo(s).manual,true);
  const target=advanceGeo(s,0,500);
  setFlightTarget(s,target);
  assert.ok(!flightInfo(s).manual&&s.manual);
  s.fast=0;run(s,.5);
  assert.ok(s.speed>0&&s.auto);
  const speed=s.speed;
  run(s,1/60,{right:1});
  assert.ok(!s.auto&&flightInfo(s).manual&&s.speed>speed*.9);
  flightAction(s,'descend');
  assert.ok(s.assist&&!flightInfo(s).manual);
  s.fast=3;until(s,()=>!s.assist);
  close(s.agl,12);
  assert.ok(flightInfo(s).manual);
  flightAction(s,'pilot');
  assert.ok(!s.manual&&!s.roll);
});

test('The same geodesic transport applies to the pilot and a coasting vector across the pole and the date line',()=>{
  for(const start of [{lat:89.999,lon:73,north:900,east:0},{lat:0,lon:179.999,north:0,east:900}]){
    const s=from({...start,up:0,heading:.35,pitch:0,roll:0});
    const old=s.heading-s.course;
    run(s,.5);
    angle(s.heading-s.course,old);
    assert.ok(s.lon<0);
    close(s.speed,900,.01);
  }
});

test('The manual sweep blocks a wall at low altitude and does not jump onto its roof',()=>{
  const s=from({...ellipsoidal({...MONACO,altitude:15}),heading:Math.PI*1.5,pitch:0,roll:0,east:0,north:0,up:0});
  until(s,()=>!!s.refusal,{forward:1,sprint:true});
  assert.equal(s.refusal,'Façade · remonte la coque');
  assert.equal(cityRoof(s.lat,s.lon,9),null);
  close(s.speed,0);close(s.altitude,15);
  run(s,1,{lift:1});
  assert.ok(s.altitude>15&&!s.refusal);
});

test('Version 2 remembers manual flight, rejects illegal bank and leaves classic bookmarks unchanged',t=>{
  const data=storage(t),s=from({});
  run(s,.1,{roll:-1});
  assert.ok(saveFlight(s));
  const copy=restoreFlight();
  assert.deepEqual(copy,s);
  const original=data.get(FLIGHT_KEY);
  for(const bad of [{manual:'yes'},{roll:2},{roll:null},{roll:NaN},{manual:false,roll:.3}]){
    assert.ok(!saveFlight({...s,...bad}));
    assert.equal(data.get(FLIGHT_KEY),original);
  }
  const classic=newFlight(place,START_JD);
  assert.ok(saveFlight(classic));
  assert.deepEqual(restoreFlight(),classic);
});
