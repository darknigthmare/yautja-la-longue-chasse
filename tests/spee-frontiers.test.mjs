import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/earthRegister';
    export * from './app/game/spee/expeditionArchive';
    export {FieldKit,FIELD_KEY} from './app/game/spee/fieldKit';
    export {flightOwner,localOwner} from './app/game/spee/earthVisor';
    export {HUNTERS} from './app/game/spee/yautjaRoster';
    export {Expedition} from './app/game/spee/Expedition';
    export * from './app/game/spee/galaxyRoutes';
    export {landingPad,newFlight,flightAction,flightFrame,stepFlight} from './app/game/spee/planetFlight';
    export {surfacePoint} from './app/game/spee/planetSurface';
    export {advanceGeo,inverseGeo} from './app/game/spee/planetGeodesy';
    export {START_JD} from './app/game/spee/physics';
    export {position} from './app/game/spee/solar';
    export {starInfo,starCommand,starTarget,STAR_SYSTEMS,STAR_RETURN_COST,starEntryCost} from './app/game/spee/starflight';
    export {departSystem,startVoyage,navigate} from './app/game/spee/navigation';
    export {newSpace,separate,validSpace} from './app/game/spee/space';
    export {neutral,createSpeeState} from './app/game/spee/simulation';
    export {createSpeeStore} from './app/game/spee/storage';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {flightOwner,localOwner,HUNTERS,FieldKit,FIELD_KEY,packExpedition,openExpedition,restoreExpedition,Expedition,earthSites,EARTH_REGISTER,newRegister,isRegister,readRegister,keepRegister,assignSite,activeSite,patrol,
  fieldReading,inspectMark,advanceRegister,landingPad,newFlight,flightAction,flightFrame,stepFlight,
  surfacePoint,advanceGeo,inverseGeo,START_JD,position,neutral,newSpace,separate,validSpace,createSpeeState,createSpeeStore,
  departSystem,startVoyage,navigate,starInfo,starCommand,starTarget,STAR_SYSTEMS,STAR_RETURN_COST,starEntryCost,
  stationJob,logAction,validCharts,chartObject,surveyRange}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const idle=neutral(),home={lat:43.737,lon:7.42},jd=START_JD;
const near=(x,y,tolerance=1e-5)=>assert.ok(Math.abs(x-y)<tolerance,x+' ≠ '+y);
function observer(r,overrides={}){
  const site=activeSite(r);
  return {...site.point,heading:Math.PI,mask:true,charge:100,cloak:false,onFoot:true,jd,ship:site,...overrides};
}
function storage(t,memory){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:memory});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
}

test('Register assignments, range, aim, mask and power gate the visit and the report',()=>{
  const r=newRegister();
  assert.equal(earthSites.length,20);
  assert.deepEqual(earthSites.map(s=>s.id),Array.from({length:20},(_,i)=>i+1));
  assert.equal(fieldReading(r,{}),null);
  for(const id of [0,21,1.5,NaN,'5'])assert.equal(assignSite(r,id),false);
  assert.ok(assignSite(r,1));assert.ok(assignSite(r,14));
  assert.equal(activeSite(r).kind,'inscribe');
  assert.ok(assignSite(r,19));assert.equal(activeSite(r).kind,'absence');
  const site=activeSite(r);
  const position=advanceGeo(site.point,0,6);
  const facing=observer(r,{...position,heading:Math.PI,cloak:true});
  for(const bad of [{mask:false},{charge:0},{heading:0},{onFoot:false},advanceGeo(site.point,0,8)]){
    assert.equal(inspectMark(r,{...facing,...bad}),false);
  }
  assert.equal(advanceRegister(r,{...facing,onFoot:false},true,1),'');
  assert.ok(inspectMark(r,facing));assert.ok(!inspectMark(r,facing));
  assert.ok(!assignSite(r,1));assert.ok(assignSite(r,19));assert.ok(r.trip.scanned);
  near(fieldReading(r,facing).metres,inverseGeo(facing,site).metres);
  const aboard={...facing,...site,onFoot:false};
  for(const [frame,was] of [[aboard,false],[facing,true],[{...aboard,...advanceGeo(site,0,12001)},true]]){
    assert.equal(advanceRegister(r,frame,was,.1),'');
  }
  assert.match(advanceRegister(r,aboard,true,.1),/1 \/ 20/);
  assert.deepEqual(r.reports,[{id:19,jd,seen:false}]);assert.equal(r.trip,null);
  assert.ok(!assignSite(r,19));assert.equal(advanceRegister(r,aboard,true,.1),'');
});

for(const site of earthSites){
  test('Earth '+site.id+' · '+site.name+' · safe landing, walk to the mark and board the same skiff',()=>{
    for(const heading of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
      assert.equal(landingPad({...site,heading})?.block,null,'heading '+heading);
    }
    near(inverseGeo(site,site.point).metres,34,.001);
    let last=surfacePoint(site.lat,site.lon).height;
    for(let i=1;i<=48;i++){
      const p=advanceGeo(site,Math.PI,i),q=surfacePoint(p.lat,p.lon);
      assert.ok(!q.wet&&Math.abs(q.height-last)<=.4,'unwalkable at '+i+' m');last=q.height;
    }
    const r=newRegister(),s=newFlight(site,jd,surfacePoint(site.lat,site.lon).height+3);
    assert.ok(assignSite(r,site.id));
    function tick(c=idle){
      const was=s.onFoot;
      stepFlight(s,c,.1);
      return advanceRegister(r,flightFrame(s,.1),was,.1);
    }
    flightAction(s,'interact');
    for(let i=0;i<60&&!s.onFoot;i++)tick();
    assert.ok(s.onFoot&&s.ship);
    flightAction(s,'cloak');assert.ok(s.cloak);
    for(let i=0;i<35;i++)tick({...idle,forward:1,sprint:true});
    const frame=flightFrame(s,0),b=fieldReading(r,frame);
    assert.ok(b.metres<1&&!b.blocked&&!b.visible,b.metres+' m · '+s.obstacle);
    assert.ok(inspectMark(r,frame));assert.equal(r.reports.length,0);
    flightAction(s,'guide');
    for(let i=0;i<90&&s.auto;i++)tick();
    assert.ok(!s.auto&&s.onFoot&&inverseGeo(s,s.ship).metres<13);
    // E boards synchronously. A later render tick already sees an airborne
    // pilot, so it cannot rediscover the transition or credit the report.
    let saves=0;
    const game=Object.assign(Object.create(Expedition.prototype),{
      state:createSpeeState(),flightCabinet:flightOwner(HUNTERS[0].id,s.mask),
      globeFlight:s,register:r,keepField(){saves++;},rememberFlight(){},refresh(){},
    });
    game.planetAction('interact');assert.ok(!s.onFoot);
    assert.ok(localOwner(game.flightCabinet));
    assert.equal(saves,1);assert.match(game.scanResult,/Rapport déposé/);
    assert.deepEqual(r.reports,[{id:site.id,jd:s.jd,seen:false}]);assert.ok(isRegister(r));
  });
}

test('Patrol time is local, cloak prevents an image and repeated exposure cannot double-charge the index',()=>{
  const r=newRegister();assignSite(r,5);
  const far=observer(r,{...advanceGeo(activeSite(r),0,201)});
  for(const dt of [-1,0,NaN,Infinity])advanceRegister(r,observer(r),true,dt);
  advanceRegister(r,far,true,2);advanceRegister(r,{...far,...activeSite(r),onFoot:false},false,5);
  assert.equal(r.trip.elapsed,0);
  const concealed=observer(r,{...patrol(r),cloak:true});
  assert.ok(!fieldReading(r,concealed).visible);advanceRegister(r,concealed,true,.05);
  assert.ok(!r.trip.seen);near(r.trip.elapsed,.05);
  const found=observer(r,patrol(r));
  assert.ok(fieldReading(r,found).visible);
  assert.match(advanceRegister(r,found,true,.05),/16/);
  assert.equal(advanceRegister(r,found,true,.05),'');assert.equal(r.index,16);
  assert.ok(inspectMark(r,observer(r)));
  advanceRegister(r,observer(r,{onFoot:false}),true,.05);
  assert.ok(r.reports[0].seen);assert.equal(r.index,16);
});

test('ARGOS activates at 60, enlarges patrols, caps at 100 and keeps a floor of 40 after quiet returns',()=>{
  const r=newRegister();
  for(let id=1;id<=13;id++){
    assignSite(r,id);
    const level=Math.floor(Math.min(4,r.index/20));
    const radius={forte:9,moyenne:7,faible:5}[activeSite(r).sensitivity];
    assert.equal(patrol(r).radius,radius+level);
    const old=r.index;
    advanceRegister(r,observer(r,patrol(r)),true,.05);
    assert.equal(r.index,Math.min(100,old+(id===5?16:8)));
    assert.equal(r.argos,r.index>=60);
    assert.ok(inspectMark(r,observer(r)));advanceRegister(r,observer(r,{onFoot:false}),true,.1);
    assert.ok(isRegister(r));
  }
  assert.equal(r.index,100);
  const quiet=newRegister();Object.assign(quiet,{index:47,argos:true});
  for(const [id,index] of [[1,42],[2,40],[3,40]]){
    assignSite(quiet,id);inspectMark(quiet,observer(quiet));
    advanceRegister(quiet,observer(quiet,{onFoot:false}),true,.1);
    assert.ok(quiet.argos&&isRegister(quiet));assert.equal(quiet.index,index);
  }
});

test('Register reloads a pending observation and protects the last valid record against malformed states',t=>{
  const memory=new Map();
  storage(t,{getItem:id=>memory.get(id)??null,setItem:(id,v)=>memory.set(id,v)});
  const r=newRegister();assert.deepEqual(readRegister(),r);
  assignSite(r,2);advanceRegister(r,observer(r,patrol(r)),true,.02);inspectMark(r,observer(r));
  assert.ok(keepRegister(r));assert.deepEqual(readRegister(),r);
  const saved=memory.get(EARTH_REGISTER),report={id:2,jd,seen:true};
  for(const bad of [{version:2},{trip:{...r.trip,elapsed:-1}},{reports:[report]},
    {trip:null,reports:[report,report]},{index:60},{index:39,argos:true},{extra:1}]){
    assert.equal(keepRegister({...r,...bad}),false);assert.equal(memory.get(EARTH_REGISTER),saved);
  }
  const copy=readRegister();advanceRegister(copy,observer(copy,{onFoot:false}),true,.1);
  assert.ok(keepRegister(copy));assert.deepEqual(readRegister().reports,[report]);
  memory.set(EARTH_REGISTER,'{');assert.deepEqual(readRegister(),newRegister());
});
test('Blocked browser storage falls back to an empty register without reporting a successful save',t=>{
  storage(t,{getItem(){throw Error('offline');},setItem(){throw Error('quota');}});
  assert.equal(keepRegister(newRegister()),false);assert.deepEqual(readRegister(),newRegister());
});

const ports=STAR_SYSTEMS.filter(s=>s.bodies.some(b=>b.kind==='station')&&s.bodies.some(b=>b.kind!=='station'));
const system=ports[0];
function completeLeg(log,at=jd){
  const f=log.interstellar;
  const seconds=starInfo(f).eta;
  assert.ok(seconds>0);
  navigate(log,idle,seconds,at);
  assert.ok(!f.leg||!log.interstellar);
  assert.ok(validSpace(log),'invalid space log at '+f.warning);
  return at+seconds/86400;
}
function arrive(skiff=true,place=system){
  const log=newSpace(home);if(skiff)separate(log);
  assert.ok(departSystem(log,place.id,jd));
  assert.ok(validSpace(log));assert.equal(log.charts.departure.local,true);
  assert.equal(log.interstellar.charge,100-starEntryCost(skiff));
  logAction(log,'scan',jd);assert.deepEqual(log.charts.observations,{});
  completeLeg(log);return log;
}
function jump(log,id){
  const f=log.interstellar;
  assert.ok(starTarget(f,id));
  assert.ok(starCommand(f,'jump'),f.warning);
  const old=structuredClone(log.charts);
  logAction(log,'scan',jd);assert.deepEqual(log.charts,old);
  completeLeg(log);
  assert.equal(f.mode,'coast');
  assert.equal(f.anchor,id);assert.equal(f.target,id);
}
async function reload(log){
  const s=createSpeeState();s.phase='space';s.space=log;
  const store=createSpeeStore('frontiers');
  const copy=(await store.previewImport(await store.exportSave(s))).state;
  store.cancelImport();assert.deepEqual(copy.space,JSON.parse(JSON.stringify(log)));
  return copy.space;
}

test('Each station issues a job in its own system and completed stations never pay twice',()=>{
  assert.ok(ports.length);
  for(const port of ports){
    const log=arrive(true,port),f=log.interstellar;
    assert.equal(stationJob(log),undefined);
    assert.ok(starCommand(f,'dock'),port.name+' · '+f.warning);
    const job=stationJob(log);assert.ok(job&&job.kind!=='station');
    assert.equal(chartObject(job.id),job);
    logAction(log,'job',jd);
    assert.deepEqual(log.charts.contract,{station:port.entry,system:port.id,object:job.id,sampled:false});
    assert.ok(validCharts(log.charts));
    logAction(log,'abandon',jd);assert.ok(!log.charts.contract);
    log.charts.completed.push(port.entry);
    assert.equal(stationJob(log),undefined);
    logAction(log,'job',jd);assert.ok(!log.charts.contract);
  }
});
test('A station requires a fresh sample, a return to the correct berth and one delivery before recharge',async()=>{
  let log=arrive(),f=log.interstellar;
  const station=f.target;
  assert.ok(starCommand(f,'dock'));
  const objects=system.bodies.filter(b=>b.kind!=='station');
  for(const b of objects)log.charts.observations[b.id]=jd-1;
  logAction(log,'job',jd);
  const job=log.charts.contract;
  assert.ok(job&&!job.sampled);
  logAction(log,'job',jd);assert.deepEqual(log.charts.completed,[]);
  assert.ok(starCommand(f,'dock'));
  logAction(log,'abandon',jd);assert.ok(log.charts.contract);
  assert.ok(starTarget(f,job.object));
  const charge=f.charge;
  assert.ok(starInfo(f).range>surveyRange(chartObject(job.object)));
  logAction(log,'scan',jd);assert.equal(f.charge,charge);assert.ok(!job.sampled);
  jump(log,job.object);
  assert.ok(starInfo(f).range<=surveyRange(chartObject(job.object)),f.warning);
  const balance=f.charge;
  logAction(log,'scan',jd);
  assert.equal(f.charge,balance-2);assert.ok(job.sampled);
  assert.equal(log.charts.observations[job.object],jd);
  logAction(log,'job',jd);assert.deepEqual(log.charts.completed,[]);
  log=await reload(log);f=log.interstellar;
  jump(log,station);
  assert.ok(starCommand(f,'dock'),f.warning);
  const before=f.charge;
  logAction(log,'job',jd);
  assert.deepEqual(log.charts.completed,[station]);assert.ok(!log.charts.contract);
  near(f.charge,Math.min(100,before+35));
  logAction(log,'job',jd);near(f.charge,Math.min(100,before+35));
  assert.equal(stationJob(log),undefined);
  navigate(log,idle,8,jd);near(f.charge,100);
  assert.ok(starCommand(f,'dock'));assert.ok(starCommand(f,'return'));
  completeLeg(log);
  assert.ok(!log.interstellar&&!log.voyage&&!log.charts.departure);
  assert.deepEqual((await reload(log)).charts.completed,[station]);
});
test('Scanning requires two units, charging is faster at a berth and station credit is bounded',()=>{
  const log=arrive(false),f=log.interstellar;
  assert.equal(surveyRange(starInfo(f).target),150000);
  f.charge=1;logAction(log,'scan',jd);
  assert.equal(f.charge,1);assert.deepEqual(log.charts.observations,{});
  navigate(log,idle,1,jd);near(f.charge,3.5);
  logAction(log,'scan',jd);near(f.charge,1.5);
  assert.equal(log.charts.observations[f.target],jd);
  assert.ok(!starCommand(f,'return'));assert.ok(starCommand(f,'dock'));
  navigate(log,idle,1,jd);near(f.charge,11.5);
  navigate(log,idle,12,jd);near(f.charge,100);
  assert.ok(!starCommand(f,'return'));
});
test('Chart validation rejects forged observations, duplicated delivery, impossible departure and foreign orders',()=>{
  const log=arrive();assert.ok(starCommand(log.interstellar,'dock'));logAction(log,'job',jd);
  const {contract,departure}=log.charts;
  assert.ok(validCharts(log.charts));
  for(const patch of [{observations:{invalid:jd}},{observations:{[contract.object]:NaN}},
    {completed:[contract.object]},{completed:[contract.station]},
    {completed:[contract.station,contract.station],contract:undefined},{departure:{...departure,reference:'missing'}},
    {departure:{...departure,jd:5}},{contract:{...contract,sampled:true}},
    {contract:{...contract,system:'unknown'}},{contract:{...contract,object:contract.station}},{untracked:true}]){
    const chart={...log.charts,...patch};
    assert.ok(!validCharts(chart));assert.ok(!validSpace({...log,charts:chart}));
  }
});
test('Local skiff and carrier routes restore the original helm, payload and remaining reserve on return',()=>{
  for(const skiff of [false,true]){
    const log=newSpace(home);if(skiff)separate(log);
    const initial=structuredClone(log);
    assert.ok(!departSystem(log,'missing',jd));assert.deepEqual(log,initial);
    log.reserve=starEntryCost(skiff)-1;assert.ok(!departSystem(log,system.id,jd));
    assert.ok(!log.voyage&&!log.charts&&!log.interstellar);
    log.reserve=90;
    assert.ok(departSystem(log,system.id,jd));
    assert.ok(!departSystem(log,system.id,jd));
    const at=completeLeg(log);
    const f=log.interstellar;logAction(log,'scan',at);
    const observed=f.target;
    assert.ok(starCommand(f,'return'));completeLeg(log,at);
    near(log.reserve,90-starEntryCost(skiff)-2-STAR_RETURN_COST);
    assert.ok(!log.interstellar&&!log.voyage&&!log.charts.departure);
    assert.equal(log.charts.observations[observed],at);
    assert.deepEqual(log.carrier,initial.carrier);assert.deepEqual(log.skiff,initial.skiff);
    const charge=log.reserve;navigate(log,idle,1,jd);near(log.reserve,charge+(skiff?2:2.5));
  }
});
test('The heliocentric return follows the moving departure world even across a saved transit',async()=>{
  let log=newSpace(home);separate(log);
  const v=startVoyage(log,jd),before={...v.position};
  assert.ok(departSystem(log,system.id,jd));assert.equal(log.charts.departure.local,false);
  const reference=log.charts.departure.reference;
  navigate(log,idle,2,jd);log=await reload(log);completeLeg(log,jd+2/86400);
  const f=log.interstellar;
  assert.ok(starCommand(f,'return'));const charge=f.charge;
  const arrival=completeLeg(log,jd+2);
  assert.ok(log.voyage&&!log.interstellar&&!log.charts.departure);
  assert.equal(log.voyage.charge,charge);
  const a=position(reference,jd),b=position(reference,arrival);
  for(const axis of ['x','y','z'])near(log.voyage.position[axis]-b[axis],before[axis]-a[axis],.001);
});

test('portable expedition verifies every component, retains a copy and refuses stale previews',async()=>{
  const values=new Map();
  const storage={
    getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k),
  };
  const donor=new FieldKit(storage),receiver=new FieldKit();
  donor.creditOre(10);
  const a=newRegister(),b=newRegister();
  assignSite(a,14);assignSite(b,1);
  const mission=await createSpeeStore().exportSave(createSpeeState());
  const text=await packExpedition(mission,a,donor);
  const snapshot=JSON.parse(text);
  assert.equal(await openExpedition(mission,receiver),undefined);
  for(const patch of [{mission:mission+' '},{field:'{}'},{register:b},{other:'hidden'},{digest:'corrupt'}]){
    await assert.rejects(openExpedition(JSON.stringify({...snapshot,...patch}),receiver));
  }
  values.clear();
  const local=new FieldKit(storage);
  storage.setItem(EARTH_REGISTER,JSON.stringify(b));
  const box=await openExpedition(text,local);
  assert.equal(box.mission,mission);
  assert.equal(local.snapshot().ore,0);
  assert.deepEqual(restoreExpedition(box,b,local,storage),a);
  assert.equal(local.snapshot().ore,10);
  assert.deepEqual(JSON.parse(values.get(EARTH_REGISTER+'.previous')),b);
  assert.equal(local.previous().ore,0);
  assert.throws(()=>restoreExpedition(box,b,local,storage));
  const stale=await openExpedition(text,local);
  values.set(FIELD_KEY,'a different tab');
  const current=values.get(EARTH_REGISTER);
  assert.throws(()=>restoreExpedition(stale,a,local,storage));
  assert.equal(values.get(EARTH_REGISTER),current);
  assert.equal(values.get(FIELD_KEY),'a different tab');
});
