import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './frontier';
    export * from './stellarVisibility';
    export * from './starCatalog';
    export * from './starflight';
    export * from './galaxyRoutes';
    export {departSystem,startVoyage,navigate} from './navigation';
    export {newSpace,separate,validSpace} from './space';
    export {START_JD} from './physics';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {globeDetail,hiddenGlobe,frontierId,frontierAddress,frontierOwner,nextAddress,EXAMPLE_ADDRESS,FRONTIER_SIZE,FRONTIER_CACHE_LIMIT,
  FRONTIER_LOG_LIMIT,RECENT_SYSTEM_LIMIT,STAR_SYSTEMS,starSystem,stellarPositions,V,norm,sub,starEntryCost,
  newStarflight,starInfo,starLanding,stepStarflight,validStarFlight,starCommand,starTarget,chartObject,
  validCharts,logAction,departSystem,startVoyage,navigate,newSpace,separate,validSpace,START_JD}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const demo=frontierId(EXAMPLE_ADDRESS),other=frontierId(nextAddress(demo)),native='system-nivalis';
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};
const jd=START_JD,home={lat:43.737,lon:7.42};
const clone=value=>JSON.parse(JSON.stringify(value));
function finish(log){
  navigate(log,idle,starInfo(log.interstellar).eta,jd);
  assert.ok(!log.interstellar?.leg&&validSpace(clone(log)),log.interstellar?.warning);
}

test('48-bit addresses are strict and distinct from immutable registered IDs',()=>{
  assert.equal(FRONTIER_SIZE,281474976710656);
  assert.equal(demo,'sys-c0de2a7b104f');
  for(const raw of [EXAMPLE_ADDRESS,' C0de2a7B104F ',demo]){
    assert.equal(frontierId(raw),demo);
    assert.equal(frontierAddress(raw),EXAMPLE_ADDRESS);
  }
  for(const raw of [null,{},'C0DE_2A7B_104F','C0DE-2A7B-104F0','SYS-00','C0DE2A7B-104F',native,'__proto__']){
    assert.equal(frontierId(raw),null);
    if(raw!==native)assert.equal(starSystem(raw),undefined);
  }
  assert.equal(starSystem(demo).name,'Système Féraar 104F');
  assert.equal(starSystem(demo).entry,demo+'-b20');
  assert.equal(chartObject(demo+'-b00').kind,'planet');
  assert.equal(frontierOwner(demo+'-b00'),demo);
  assert.equal(chartObject(demo+'-b99'),undefined);
  assert.equal(STAR_SYSTEMS.length,18);
});

test('1024 addresses, orbital SI units, unique identities, bounded cache and stable regeneration',()=>{
  const first=starSystem(demo),snapshot=clone(first),seen=new Set(),biomes=new Set(),classes=new Set();
  for(let address=EXAMPLE_ADDRESS;seen.size<1024;address=nextAddress(address)){
    const id=frontierId(address),s=starSystem(id);
    assert.ok(!seen.has(id));seen.add(id);
    assert.equal(s.address,address);
    assert.ok(Object.isFrozen(s)&&Object.isFrozen(s.bodies)&&Object.isFrozen(s.pilots));
    assert.ok(s.suns.length===1||s.suns.length===2);
    classes.add(s.starClass.slice(-3,-2));
    assert.ok(s.bodies.some(b=>b.kind==='moon'));
    assert.equal(new Set(s.bodies.map(b=>b.id)).size,s.bodies.length);
    assert.ok(s.pilots.length>0&&s.pilots.length<=5);
    const total=s.suns.reduce((a,b)=>a+b.mass,0),positions=stellarPositions(s,1e9);
    for(const b of s.bodies){
      const host=s.bodies.find(p=>p.id===b.parentId);
      assert.equal(frontierOwner(b.id),id);
      assert.ok(b.mass>0&&b.radius>0&&b.axis>(host?.radius??0)+b.radius);
      assert.ok(b.temperatureK>0);
      if(b.kind==='planet')biomes.add(b.biome);
      const r=norm(sub(positions.get(b.id),host?positions.get(host.id):V()));
      assert.ok(r>=b.axis*(1-b.eccentricity)-.01&&r<=b.axis*(1+b.eccentricity)+.01);
      const period=2*Math.PI*Math.sqrt(b.axis**3/(6.67430e-11*((host?.mass??total)+b.mass)));
      assert.ok(Math.abs(Math.abs(b.period)-period)<.00001);
    }
  }
  assert.equal(classes.size,5);
  assert.equal(biomes.size,8);
  assert.equal(FRONTIER_CACHE_LIMIT,8);
  assert.notEqual(starSystem(demo),first);
  assert.deepEqual(starSystem(demo),snapshot);
  assert.equal(starSystem(demo),starSystem(demo));
});

test('both hulls can dock, transfer, reverse after reload, and return to the original solar frame',()=>{
  for(const skiff of [true,false]){
    let log=newSpace(home);if(skiff)separate(log);
    if(!skiff){log.reserve=80;startVoyage(log,jd);}
    const initial=clone(log),cost=starEntryCost(skiff);
    assert.ok(departSystem(log,demo,jd,11));finish(log);
    assert.equal(starLanding(log.interstellar),null);
    assert.ok(starCommand(log.interstellar,'dock'));
    assert.ok(!departSystem(log,other,jd));
    assert.ok(starCommand(log.interstellar,'dock'));
    const original=clone(log.interstellar),solar=clone(log.charts.departure);
    assert.ok(!departSystem(log,demo,jd));
    assert.ok(departSystem(log,other,jd));
    assert.ok(!departSystem(log,native,jd));
    navigate(log,idle,2,jd);log=clone(log);
    assert.ok(validSpace(log));
    const f=log.interstellar;
    for(const source of [null,{...original,origin:original},{...original,charge:1},{...original,systemId:other}]){
      assert.ok(!validStarFlight({...f,origin:source}));
    }
    assert.ok(starCommand(f,'jump'));finish(log);
    assert.equal(f.systemId,demo);assert.ok(!f.origin);
    assert.deepEqual(f.position,original.position);
    assert.deepEqual(f.velocity,original.velocity);
    assert.ok(Math.abs(f.time-original.time-4)<1e-6);
    assert.equal(f.charge,original.charge-cost);
    assert.ok(departSystem(log,native,jd));finish(log);
    assert.equal(log.interstellar.systemId,native);assert.ok(!log.interstellar.origin);
    assert.ok(!departSystem(log,demo,jd));
    navigate(log,idle,16,jd);
    assert.ok(departSystem(log,other,jd));finish(log);
    assert.deepEqual(log.charts.departure,solar);
    assert.ok(starCommand(log.interstellar,'return'));finish(log);
    assert.ok(!log.interstellar&&!log.charts.departure);
    assert.deepEqual(log.carrier,initial.carrier);
    if(skiff)assert.deepEqual(log.skiff,initial.skiff);
    else assert.equal(log.voyage.skiff,false);
  }
});

test('a sampled contract survives cache and recent-history eviction, is deliverable only at its source',()=>{
  const log=newSpace(home);
  assert.ok(departSystem(log,demo,jd));finish(log);
  const f=log.interstellar;
  assert.ok(starCommand(f,'dock'));logAction(log,'job',jd);
  const job=log.charts.contract;
  assert.equal(job.object,demo+'-b00');
  assert.ok(starCommand(f,'dock')&&starTarget(f,job.object)&&starCommand(f,'jump'));finish(log);
  assert.equal(starLanding(f).id,job.object);
  logAction(log,'scan',jd);
  assert.ok(job.sampled);
  const saved=STAR_SYSTEMS.find(s=>chartObject(s.entry).kind==='station').entry;
  log.charts.completed.push(saved);log.charts.observations[saved]=jd;
  let address=EXAMPLE_ADDRESS;
  for(let i=0;i<FRONTIER_LOG_LIMIT+3;i++){
    do{address=nextAddress(address);}while(chartObject(starSystem(frontierId(address)).entry).kind!=='station');
    const id=frontierId(address);
    navigate(log,idle,10,jd);
    assert.ok(departSystem(log,id,jd));finish(log);
    assert.ok(starCommand(log.interstellar,'dock'));
    logAction(log,'scan',jd+i);
    logAction(log,'job',jd+i);
    assert.equal(log.charts.contract,job);
    assert.ok(starCommand(log.interstellar,'dock'));
  }
  assert.equal(log.charts.recent.length,RECENT_SYSTEM_LIMIT);
  assert.ok(!log.charts.recent.includes(demo));
  assert.equal(Object.keys(log.charts.observations).length,FRONTIER_LOG_LIMIT+1);
  assert.ok(log.charts.observations[job.object]&&log.charts.observations[saved]);
  navigate(log,idle,10,jd);
  assert.ok(departSystem(log,demo,jd));finish(log);
  assert.ok(starCommand(log.interstellar,'dock'));logAction(log,'job',jd);
  assert.deepEqual(log.charts.completed,[saved,job.station]);
  assert.ok(!log.charts.contract);
  assert.ok(validSpace(clone(log)));
  for(const patch of [{recent:[demo,demo]},{recent:[native]},{recent:[EXAMPLE_ADDRESS]},
    {completed:[demo+'-b99']},{observations:{[demo+'-b99']:jd}},
    {observations:{...log.charts.observations,[other+'-b01']:jd}}]){
    assert.equal(validCharts({...log.charts,...patch}),false);
  }
});

test('moving planets do not block neutral jump corridors to aligned stations or moons',()=>{
  for(const address of ['7989-2F76-F407','65D1-F97A-5F86','E56C-35A6-2C9E']){
    const system=frontierId(address);
    let elapsed=0,code=EXAMPLE_ADDRESS;
    while(code!==address&&elapsed<256){code=nextAddress(code);elapsed++;}
    assert.equal(code,address);
    const f=newStarflight({skiff:elapsed%2===0,charge:100},system,elapsed*1000);
    stepStarflight(f,idle,f.leg.duration);
    for(const target of [system+'-b10',starSystem(system).entry]){
      assert.ok(starTarget(f,target)&&starCommand(f,'jump'));
      stepStarflight(f,idle,f.leg.duration/2);
      assert.ok(validStarFlight(clone(f)));
      stepStarflight(f,idle,starInfo(f).eta);
      assert.match(f.warning,/^Arrivée/);
    }
  }
});

test('orbital LOD hysteresis and sphere occlusion keep partial eclipses and visible rings',()=>{
  let detail=0;
  const levels=[20,60,65,57,51,49,360,331,281,279].map(pixels=>detail=globeDetail(detail,pixels));
  assert.deepEqual(levels,[0,0,1,1,1,0,2,2,2,1]);
  const globe=(z,x=0,radius=1,extent=1)=>({b:{radius},extent,offset:V(x,0,z),d:Math.hypot(z,x)});
  const front=globe(5);
  assert.ok(hiddenGlobe(front,globe(10)));
  assert.ok(!hiddenGlobe(front,globe(10,0,1,2.1)));
  assert.ok(!hiddenGlobe(front,globe(10,1.3)));
  assert.ok(!hiddenGlobe(front,globe(-10)));
  assert.ok(!hiddenGlobe(front,globe(10,0,.4)));
  assert.ok(!hiddenGlobe(front,front));
});

test('generated traffic replays after cache churn, including the arrival frame and patrols',()=>{
  const flight=()=>newStarflight({skiff:true,charge:97},demo,4567);
  const a=flight();
  let address=EXAMPLE_ADDRESS;
  for(let i=0;i<FRONTIER_CACHE_LIMIT+3;i++){
    address=nextAddress(address);
    starSystem(frontierId(address));
  }
  const b=flight();
  assert.deepEqual(a,b);
  stepStarflight(a,idle,9);
  stepStarflight(b,idle,9);
  assert.ok(a.contacts.some(ship=>ship.role==='patrol'));
  assert.ok(a.contacts.some(ship=>ship.role==='tug'));
  assert.deepEqual(a,b);
});

test('only old procedural deliveries expire when the station ledger fills',()=>{
  const log=newSpace(home);
  assert.ok(departSystem(log,demo,jd));finish(log);
  const f=log.interstellar;
  assert.ok(starCommand(f,'dock'));logAction(log,'job',jd);
  const job=log.charts.contract;
  job.sampled=true;log.charts.observations[job.object]=jd;
  const nativePort=STAR_SYSTEMS.find(s=>chartObject(s.entry).kind==='station').entry;
  const ledger=log.charts.completed;
  ledger.push(nativePort);
  let address=EXAMPLE_ADDRESS;
  while(ledger.length<=FRONTIER_LOG_LIMIT){
    address=nextAddress(address);
    const system=starSystem(frontierId(address));
    if(chartObject(system.entry).kind==='station')ledger.push(system.entry);
  }
  assert.ok(validCharts(log.charts));
  const expired=ledger[1];
  logAction(log,'job',jd);
  assert.ok(!ledger.includes(expired));
  assert.equal(ledger.at(-1),job.station);
  assert.equal(ledger[0],nativePort);
  assert.equal(ledger.length,FRONTIER_LOG_LIMIT+1);
  assert.ok(validCharts(log.charts));
  assert.ok(!validCharts({...log.charts,completed:[expired,...ledger]}));
});
