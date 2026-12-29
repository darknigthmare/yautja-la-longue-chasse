import test from 'node:test';
import {undulation} from '../app/game/spee/earthDatum.ts';
import assert from 'node:assert/strict';
import {MONACO} from '../app/game/spee/geo.ts';
import {selectPlanetDEM,updatePlanetDEM,closePlanetDEM,planetDemStatus} from '../app/game/spee/planetDEM.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {surfaceHeight,withSurfaceV10} from '../app/game/spee/planetSurface.ts';
import {cityRoof,streamedRegions} from '../app/game/spee/planetObstacles.ts';
import {WINCH_HOVER,WINCH_GRIP,WINCH_ANCHOR,WINCH_CLEARANCE,winchTravel,WELL_Z} from '../app/game/spee/planetFrame.ts';
import {clearWinch,integrateWinch,winchDrive,winchPose,HOIST_TIME,LOWER_TIME} from '../app/game/spee/planetWinch.ts';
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

const adjust=({lat,lon},raw)=>raw+undulation(lat,lon,'EGM96')-undulation(lat,lon);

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
    if(r.phase==='hoist'||r.phase==='stow')close(r.lift+WINCH_GRIP+r.drop,WINCH_HOVER+WINCH_ANCHOR);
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
    if(r.lift>0)close(r.lift+WINCH_GRIP+r.drop,WINCH_HOVER+WINCH_ANCHOR);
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
  close(before.altitude,adjust(s,2510));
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

test('Cable geometry, local wind, inertia and changing drum load agree through docking',t=>{
  storage(t);
  let s=ground(paris,true);
  call(s);
  until(s,s=>s.recall.phase==='lower');
  let drifting=false,loaded=false,peak=0;
  while(s.recall.phase!=='stow'){
    const r=frame(s).recall;
    close(r.cable,Math.hypot(r.drop,r.swayX,r.swayZ),1e-8);
    if(r.lift)close(r.lift+WINCH_GRIP+r.drop,WINCH_HOVER+WINCH_ANCHOR);
    if(r.angle>.4&&r.phase==='lower')drifting=true;
    if(r.lift>2&&r.lift<6){
      assert.ok(r.tension>900&&r.tension<2000);
      if(!loaded){
        assert.ok(r.cable>r.drop);
        const a=resume(s);
        stepFlight(a,idle,.05);stepFlight(s,idle,.05);
        assert.deepEqual(frame(a),frame(s));
        loaded=true;
      }
    }
    peak=Math.max(peak,Math.hypot(r.swayX,r.swayZ));
    stepFlight(s,idle,.05);
  }
  assert.ok(drifting&&loaded&&peak>.1);
  until(s,s=>frame(s).recall?.seat>.5);
  const docked=frame(s).recall;
  close(docked.cable+docked.tension+docked.angle,0);
  close(winchTravel(docked.lift),WELL_Z);
  s=resume(s);
  call(s);
  stepFlight(s,idle,.25);
  assert.ok(frame(s).recall.seat<docked.seat);
  until(s,s=>!s.recall);
  assert.ok(s.onFoot&&s.operation.phase==='survey');
});

test('A crosswind loads the line and drift persists briefly after the gust ends',()=>{
  const drive=winchDrive(LOWER_TIME+1.5,0);
  const wind={windX:9,windZ:-4,gust:12},calm={windX:0,windZ:0,gust:0};
  let active;
  for(let i=0;i<120;i++)active=integrateWinch(active,drive,wind,i/120,0,1/120,false);
  assert.ok(active.x>0&&active.z<0&&active.vx>0&&active.vz<0);
  const drifting=integrateWinch(active,drive,calm,1,0,1/120,false);
  assert.ok(drifting.x>active.x&&drifting.z<active.z&&drifting.vx<active.vx);
  let braking=drifting;
  for(let i=0;i<240;i++)braking=integrateWinch(braking,drive,wind,i/120,0,1/120,true);
  assert.ok(Math.hypot(braking.x,braking.z)<.03);
});

test('Excessive swing below the weather cut-off engages the brake, survives a reload and returns the survey',t=>{
  storage(t);
  let s=ground(paris,true);
  s.jd=START_JD+13.5;
  assert.ok(observeFlight(s));
  assert.ok(info(s).enabled&&info(s).gust<16);
  call(s);
  until(s,s=>info(s).emergency);
  assert.equal(s.recall.reason,'swing');
  assert.equal(info(s).safety,'Déport excessif');
  assert.ok(s.recall.brake>0&&info(s).lift>0);
  const held=info(s).lift;
  s=resume(s);
  stepFlight(s,idle,.2);
  close(info(s).lift,held);
  until(s,s=>!s.recall);
  assert.ok(s.onFoot&&!s.auto&&s.operation.phase==='return');
  assert.equal(s.recallIssue,'swing');
  flightAction(s,'operation');
  until(s,s=>!s.onFoot);
  assert.equal(s.operation.phase,'ascent');
});

test('Swept clearance includes the moving trolley and the full body around the slanted cable',t=>{
  const high=winchPose(winchDrive(LOWER_TIME+HOIST_TIME));
  const low=winchPose(winchDrive(LOWER_TIME+1.5));
  const bent=winchPose(winchDrive(LOWER_TIME+1.5),{x:1.2,z:0,vx:0,vz:0});
  assert.ok(clearWinch(sahara,height(sahara),high,high));
  house(t,advanceGeo(sahara,Math.PI,WELL_Z),'trolley',.28);
  assert.ok(!clearWinch(sahara,height(sahara),high,high));
  assert.ok(clearWinch(sahara,height(sahara),high,high,Math.PI));
  house(t,advanceGeo(sahara,Math.PI/2,1.52),'swing',.22);
  assert.ok(clearWinch(sahara,height(sahara),low,low));
  assert.ok(!clearWinch(sahara,height(sahara),low,bent));
});

test('A newly mapped wall near a suspended pilot triggers an emergency return instead of boarding',t=>{
  storage(t);
  let s=ground(sahara,true);
  call(s);
  until(s,s=>info(s).lift>6);
  const prior=frame(s);
  house(t,advanceGeo(s,s.heading,5),'winch-wall');
  rebasePlanetFlight(s);
  assert.equal(s.recall?.reason,'obstacle');
  close(info(s).lift,prior.recall.lift);
  assert.equal(info(s).safety,'Obstacle sur le trajet');
  s=resume(s);
  until(s,s=>!s.recall);
  assert.ok(s.ship&&s.onFoot&&!s.assist);
  assert.equal(s.recallIssue,'obstacle');
});

test('Legacy v2 timestamps remain attached to the same part of the hoist and forged momentum is rejected',t=>{
  const data=storage(t);
  const s=ground(paris,true);
  call(s);until(s,s=>info(s).lift>4);
  const legacy=structuredClone(s);
  delete legacy.recall.dynamic;
  delete legacy.recall.swing;
  legacy.recall.elapsed-=LOWER_TIME-2.6;
  data.set(FLIGHT_KEY,JSON.stringify({version:2,state:legacy}));
  const next=restoreFlight();
  assert.ok(next.recall.dynamic);
  close(info(next).lift,info(s).lift);
  assert.equal(info(next).phase,'hoist');
  for(const change of [{swing:null},{swing:{x:50,z:0,vx:0,vz:0}},{swing:{x:0,z:0,vx:30,vz:2}},
    {swing:{x:0,z:0,vx:0,vz:0,hidden:1}},{dynamic:false},{brake:.32},{reason:'other'}]){
    const altered={...s,recall:{...s.recall,...change}};
    assert.ok(!isPlanetFlight(altered));
    data.set(FLIGHT_KEY,JSON.stringify({version:2,state:altered}));
    assert.equal(restoreFlight(),undefined);
  }
});

test('SPEE 10 harbour bookmarks retain pilot coordinates or resume in a safe hover over newly surveyed water',t=>{
  const data=storage(t);
  for(const p of [MONACO,{lat:43.7480064,lon:7.43964}]){
    const old=withSurfaceV10(()=>ground(p,true));
    assert.ok(old.onFoot&&!isPlanetFlight(old));
    data.set(FLIGHT_KEY,JSON.stringify({version:2,state:old}));
    const s=restoreFlight();
    assert.ok(s&&isPlanetFlight(s));
    close(s.lat,old.lat);close(s.lon,old.lon);
    if(p===MONACO){
      assert.ok(s.onFoot&&s.ship);close(s.altitude,height(s));
    }else{
      assert.ok(!s.onFoot&&!s.operation&&!s.ship);
      assert.equal(s.recovery,'water');assert.ok(s.agl>=12);
    }
  }
});
