import test from 'node:test';
import assert from 'node:assert/strict';
import {MONACO} from '../app/game/spee/geo.ts';
import {selectPlanetDEM,updatePlanetDEM,closePlanetDEM,planetDemStatus} from '../app/game/spee/planetDEM.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {cityRoof,streamedRegions} from '../app/game/spee/planetObstacles.ts';
import {WINCH_HOVER,WINCH_GRIP,WINCH_ANCHOR,WINCH_CLEARANCE} from '../app/game/spee/planetFrame.ts';
import {FLIGHT_KEY,flightAction,flightFrame,flightInfo,isPlanetFlight,newFlight,observeFlight,
  rebasePlanetFlight,restoreFlight,saveFlight,stepFlight} from '../app/game/spee/planetFlight.ts';

const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
const sahara={lat:24.3,lon:9.5};
const paris={lat:48.86,lon:2.35};
const close=(a,b,t=.00001)=>assert.ok(Math.abs(a-b)<t,a+' ≠ '+b);
const call=s=>flightAction(s,'recall');
const info=s=>flightInfo(s).recall;
const frame=s=>flightFrame(s,.05);
const height=p=>surfaceHeight(p.lat,p.lon);
function until(s,done){
  for(let i=0;i<1200&&!done(s);i++)stepFlight(s,idle,.05);
  assert.ok(isPlanetFlight(s));
  assert.ok(done(s),'Inattendu · '+info(s).hint);
}
function ground(p=paris,post=false){
  const s=newFlight(p,START_JD,height(p)+12);
  flightAction(s,post?'operation':'interact');
  until(s,s=>s.onFoot);
  if(post){
    flightAction(s,'operation');
    until(s,s=>!s.auto);
    assert.equal(s.operation.phase,'survey');
  }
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
function resume(s){
  assert.ok(saveFlight(s));
  const next=restoreFlight();
  assert.deepEqual(next,s);
  assert.deepEqual(frame(next),frame(s));
  return next;
}
function house(t,p,id='recall',size=2){
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>{
    const point=advanceGeo(p,Math.atan2(x,-z),size*Math.SQRT2);
    return [point.lon,point.lat];
  });
  const {lat,lon}=p;
  streamedRegions.set(id,{id,name:'Site de contrôle',bounds:[lon-.01,lat-.01,lon+.01,lat+.01],origin:[lon,lat],
    buildings:[{id:'house',height:80,ring}],parks:[],water:[],trees:[],roads:[]});
  t.after(()=>streamedRegions.delete(id));
}

test('Remote extraction has a moving ship, a taut cable and a resumable survey through orbital handoff',t=>{
  storage(t);
  let s=ground(paris,true);
  const berth={...s.ship};
  assert.ok(observeFlight(s));
  const record={...s.operation.observation};
  call(s);
  assert.ok(!s.auto&&!s.assist&&!s.braking);
  const phases=new Set();
  let approach=Infinity,progress=-1,lift=0;
  while(s.onFoot&&progress<1){
    const f=frame(s),r=f.recall;
    assert.ok(r&&r.progress>progress);
    progress=r.progress;
    if(!phases.has(r.phase)){
      phases.add(r.phase);
      s=resume(s);
      for(const action of ['operation','guide','interact','descend','ascend'])flightAction(s,action);
      assert.ok(!flightInfo(s).operation.enabled&&!flightInfo(s).enabled);
      assert.ok(!observeFlight(s));
    }
    assert.deepEqual(s.ship,berth);
    close(inverseGeo(s,record).metres,0);
    const distance=inverseGeo(f.ship,s).metres;
    assert.ok(distance<=approach+.001);
    approach=distance;
    assert.ok(r.lift>=lift&&r.cable>=0);
    lift=r.lift;
    if(r.phase==='inbound'){
      assert.ok(r.altitude>=Math.max(height(f.ship),s.altitude)+20);
      assert.ok(r.speed>0);
    }
    if(r.cable>0||r.lift>0){
      close(distance,0);
      close(r.altitude-s.altitude,WINCH_HOVER);
      close(r.speed,0);close(r.vertical,0);
    }
    if(r.phase==='hoist'||r.phase==='stow')close(r.lift+WINCH_GRIP+r.cable,WINCH_HOVER+WINCH_ANCHOR);
    if(r.phase!=='stow')assert.ok(r.lift<=WINCH_HOVER-WINCH_CLEARANCE);
    stepFlight(s,idle,.05);
  }
  assert.deepEqual([...phases],['launch','inbound','hover','lower','hoist','stow']);
  assert.ok(lift>15&&!s.recall&&!s.ship&&!s.route.length&&s.assist==='ascend');
  assert.equal(s.operation.phase,'ascent');
  s.fast=3;s=resume(s);
  until(s,s=>!s.assist);
  close(s.altitude,408000);
  assert.equal(s.operation.phase,'complete');
  assert.deepEqual(s.operation.observation,record);
});

test('Cancelling in the air lowers the pilot, retracts the cable and lands back on the original pad',t=>{
  storage(t);
  let s=ground(MONACO,true);
  const berth={...s.ship};
  call(s);
  until(s,s=>frame(s).recall?.lift>10);
  const start=frame(s);
  flightAction(s,'brake');
  close(frame(s).recall.lift,start.recall.lift);
  assert.ok(!info(s).enabled);
  const phases=new Set();
  let last=start.recall;
  while(s.recall){
    call(s);
    const r=frame(s).recall;
    if(!phases.has(r.phase)){phases.add(r.phase);s=resume(s);}
    assert.ok(r.progress<=last.progress&&r.lift<=last.lift);
    if(r.lift>0)close(r.lift+WINCH_GRIP+r.cable,WINCH_HOVER+WINCH_ANCHOR);
    if(r.phase!=='abort')close(r.cable+r.lift,0);
    last=r;
    stepFlight(s,idle,.05);
  }
  assert.deepEqual([...phases],['abort','returning','park']);
  assert.ok(s.onFoot&&!s.auto&&info(s).enabled);
  assert.deepEqual(frame(s).ship,berth);
  assert.equal(s.operation.phase,'survey');
  assert.ok(observeFlight(s));
  call(s);stepFlight(s,idle,.75);
  stepFlight(s,{...idle,right:1},.05);
  assert.equal(s.recall.reason,'pilot');
  until(s,s=>!s.recall);
  assert.equal(s.operation.phase,'return');
  assert.ok(isPlanetFlight(s));
});

test('A storm prevents launch and interrupts a hoist without discarding the observation',t=>{
  storage(t);
  let s=ground(MONACO,true);
  const date=s.jd;
  s.jd=START_JD+11.75;
  assert.equal(info(s).weather,'Orage');
  assert.ok(info(s).block&&!info(s).enabled);
  call(s);
  assert.ok(!s.recall);
  s.jd=date;
  assert.ok(observeFlight(s));
  call(s);
  until(s,s=>frame(s).recall?.lift>5);
  s.jd=START_JD+11.75;
  stepFlight(s,idle,.05);
  assert.equal(s.recall.reason,'weather');
  assert.equal(info(s).phase,'abort');
  s=resume(s);
  until(s,s=>!s.recall);
  assert.ok(s.onFoot&&!s.auto&&!info(s).enabled);
  flightAction(s,'operation');
  until(s,s=>!s.onFoot);
  assert.equal(s.operation.phase,'ascent');
});

test('An obstructed winch column redirects the pilot on foot before launch, without walking through a wall',t=>{
  storage(t);
  let s=ground(sahara,true);
  const start={lat:s.lat,lon:s.lon};
  house(t,advanceGeo(s,s.heading,5));
  assert.ok(cityRoof(s.lat,s.lon,9)!==null&&cityRoof(s.lat,s.lon,.42)===null);
  assert.equal(info(s).label,'Chercher un repli');
  call(s);
  assert.equal(s.recall.phase,'relocate');
  const point={...s.recall.point};
  assert.ok(inverseGeo(start,point).metres>5);
  assert.equal(cityRoof(point.lat,point.lon,9),null);
  stepFlight(s,idle,.5);
  s=resume(s);
  assert.ok(inverseGeo(start,s).metres>1);
  while(s.recall.phase==='relocate'){
    assert.equal(cityRoof(s.lat,s.lon,.42),null);
    close(inverseGeo(s.ship,frame(s).ship).metres,0);
    stepFlight(s,idle,.05);
  }
  assert.equal(s.recall.phase,'launch');
  close(inverseGeo(point,s).metres,0);
  until(s,s=>!s.onFoot);
  assert.ok(!s.operation&&s.assist==='ascend');
});

test('The route clears a tall intermediate roof and can be replanned when survey data changes',t=>{
  const s=ground(sahara,true);
  const p=advanceGeo(s.ship,inverseGeo(s.ship,s).heading,21);
  house(t,p);
  assert.ok(cityRoof(p.lat,p.lon,1)>height(p)+75);
  call(s);
  until(s,s=>s.recall?.phase==='inbound');
  assert.ok(frame(s).recall.altitude>=cityRoof(p.lat,p.lon,1)+24);
  house(t,advanceGeo(s,s.heading,6),'late-building');
  rebasePlanetFlight(s);
  assert.ok(!s.recall&&s.recallIssue==='terrain'&&s.onFoot);
  call(s);
  assert.equal(s.recall.phase,'relocate');
  call(s);
  assert.ok(!s.recall&&s.onFoot);
});

test('Bookmarks reject invalid clocks, displaced hooks, impossible phases and conflicting pilot controls',t=>{
  const data=storage(t);
  const s=ground();
  call(s);stepFlight(s,idle,.25);
  for(const change of [{elapsed:-.5},{elapsed:1200},{point:{lat:90,lon:0}},{phase:'hoist'},
    {phase:'abort'},{reason:'other'},{ceiling:-1},{velocity:2},{point:null}]){
    const altered={...s,recall:{...s.recall,...change}};
    assert.ok(!isPlanetFlight(altered));
    data.set(FLIGHT_KEY,JSON.stringify({version:2,state:altered}));
    assert.equal(restoreFlight(),undefined);
  }
  assert.ok(!isPlanetFlight({...s,auto:true}));
  assert.ok(!isPlanetFlight({...s,braking:true}));
  call(s);
  until(s,s=>!s.recall);
  assert.ok(flightInfo(s).enabled);
  flightAction(s,'interact');
  assert.ok(!s.onFoot&&!info(s).enabled);
  call(s);
  assert.ok(!s.recall);
});

test('A temporary HGT file can disappear mid-hoist while the pilot retains the same height on the line',async t=>{
  storage(t);t.after(closePlanetDEM);
  const s=newFlight(sahara,START_JD,height(sahara)+12);
  const words=new Int16Array(1201**2).fill(2510);
  selectPlanetDEM([new File([Buffer.from(words.buffer).swap16()],'N24E009.hgt')]);
  assert.equal(updatePlanetDEM(s),false);
  const limit=performance.now()+5000;
  while(planetDemStatus().loading){
    assert.ok(performance.now()<limit);
    await new Promise(r=>setTimeout(r,5));
  }
  assert.ok(updatePlanetDEM(s));
  rebasePlanetFlight(s);
  flightAction(s,'interact');
  until(s,s=>s.onFoot);
  call(s);
  until(s,s=>frame(s).recall?.lift>8);
  const before=frame(s);
  close(before.altitude,2510);
  assert.ok(saveFlight(s));
  assert.deepEqual(frame(s),before);
  closePlanetDEM();
  const next=restoreFlight();
  assert.ok(next&&isPlanetFlight(next));
  assert.ok(next.altitude<1500);
  close(frame(next).recall.lift,before.recall.lift);
  close(frame(next).recall.cable,before.recall.cable);
  until(next,s=>!s.onFoot);
  assert.equal(next.assist,'ascend');
});

test('The ship traverses the date line and leaves the South Pole by continuous geodesic motion',()=>{
  for(const p of [{lat:-85,lon:179.99999},{lat:-90,lon:-180}]){
    const s=newFlight(p,START_JD,height(p)+12);
    if(p.lat===-85)s.heading=Math.PI*1.5;
    flightAction(s,'operation');
    until(s,s=>s.onFoot);
    flightAction(s,'operation');
    until(s,s=>!s.auto);
    if(p.lat===-85)assert.ok(s.lon<0);
    call(s);
    assert.ok(s.recall);
    let previous=s.ship;
    while(s.onFoot){
      const f=frame(s);
      assert.ok(inverseGeo(previous,f.ship).metres<2.1);
      assert.ok(Number.isFinite(f.ship.heading));
      previous=f.ship;
      stepFlight(s,idle,.05);
    }
    close(inverseGeo(previous,s).metres,0);
    assert.ok(isPlanetFlight(s));
  }
});

test('A confined pedestrian keeps manual controls if no safe path reaches an alternate pickup',t=>{
  const s=ground(sahara,true);
  for(let i=0;i<8;i++)house(t,advanceGeo(s,i*Math.PI/4,4),'enclosure-'+i,1.8);
  const before=frame(s);
  call(s);
  assert.ok(!s.recall&&s.recallIssue==='terrain');
  assert.deepEqual(frame(s),before);
  assert.ok(isPlanetFlight(s));
  stepFlight(s,{...idle,right:1},.1);
  assert.ok(!s.recallIssue&&s.speed>0);
});
