import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './earthRegister';
    export * from './earthOrders';
    export * from './earthFlood';
    export * from './planetFlight';
    export * from './expeditionArchive';
    export {EarthLandmarks} from './EarthLandmarks';
    export {surfacePoint} from './planetSurface';
    export {inverseGeo} from './planetGeodesy';
    export {FieldKit} from './fieldKit';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {newRegister,isRegister,activeSite,earthSites,assignSite,acceptOrder,abandonField,advanceRegister,inspectMark,
  fieldReading,patrol,orders,nextClue,qualification,floodFor,floodBlock,floodAt,fieldPoint,channel,waitAtRefuge,
  shelterReading,stepFlight,newFlight,flightFrame,isPlanetFlight,flightAction,surfacePoint,inverseGeo,
  packExpedition,openExpedition,FieldKit,EarthLandmarks}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const jd=2461000;
const idle={yaw:0,pitch:0,right:0,lift:0,forward:0,sprint:false};
const run={...idle,forward:1,sprint:true};
const near=(x,y,epsilon=.001)=>assert.ok(Math.abs(x-y)<epsilon,x+' vs '+y);
function land(r){
  const site=activeSite(r),s=newFlight(site,jd,surfacePoint(site.lat,site.lon).height+3);
  function tick(c=idle,dt=.1){
    const was=s.onFoot;
    stepFlight(s,c,dt,false,r);
    return advanceRegister(r,flightFrame(s,dt),was,dt);
  }
  flightAction(s,'interact');
  for(let i=0;i<60&&!s.onFoot;i++)tick();
  assert.ok(s.onFoot&&s.ship&&isPlanetFlight(s));
  function walk(point){
    for(let i=0;i<90;i++){
      const to=inverseGeo(s,point);
      if(to.metres<.4)return;
      s.heading=to.heading;
      tick(run);
    }
    assert.fail('Marche bloquée · '+s.obstacle);
  }
  return {s,tick,walk};
}
for(const id of [1,2,3,5,7,8,10,14]){
  test('SYS03 · '+id+' · alerte, fermeture, détour au refuge, attente unique et reprise',async()=>{
    const r=newRegister();assignSite(r,id);
    const {s,tick,walk}=land(r),site=activeSite(r);
    const low=floodFor(r);
    assert.equal(low.phase,'low');assert.equal(low.revision,0);
    r.trip.elapsed=.24*low.period;
    const alert=floodFor(r);
    assert.equal(alert.phase,'alert');assert.ok(alert.remaining>3);assert.ok(!alert.closed);
    r.trip.elapsed=.49*low.period;
    const high=floodFor(r);
    assert.equal(high.revision,1);assert.ok(high.closed);
    assert.equal(waitAtRefuge(r,s),'');
    for(let i=0;i<32;i++)tick(run);
    assert.equal(s.obstacle,'flood');assert.ok(isPlanetFlight(s));
    assert.ok(inverseGeo(s,site).metres<22);
    const before=structuredClone(r);
    tick(idle,0);assert.deepEqual(r,before);
    const archive=await packExpedition('mission',r,new FieldKit());
    const loaded=(await openExpedition(archive,new FieldKit())).register;
    assert.deepEqual(floodFor(loaded),floodFor(r));
    walk(fieldPoint(site,0,12));
    walk(fieldPoint(site,20,12));
    walk(high.refuge);
    assert.ok(floodFor(r).closed&&shelterReading(high,s).inside);
    assert.equal(floodAt(high,s),0);
    const clock=s.time,date=s.jd,elapsed=r.trip.elapsed;
    assert.match(waitAtRefuge(r,s),/Passage ouvert/);
    const waited=s.time-clock;
    near(r.trip.elapsed-elapsed,waited);
    near((s.jd-date)*86400,waited);
    assert.equal(floodFor(r).revision,2);assert.equal(waitAtRefuge(r,s),'');near(s.time-clock,waited);
    assert.ok(isPlanetFlight(s)&&isRegister(r));
    walk(site.point);
    assert.ok(inspectMark(r,flightFrame(s,0)));
  });
}
test('Immersion, vapeur et sortie vers le sec, y compris au centre de la lame',()=>{
  const r=newRegister();assignSite(r,10);
  const {s,tick,walk}=land(r),site=activeSite(r);
  const f=floodFor(r),z=channel(f,0);
  walk(fieldPoint(site,0,z));
  r.trip.elapsed=f.period*.5;
  s.cloak=s.thermal=true;tick();
  assert.ok(!s.cloak&&!s.thermal);
  const high=floodFor(r),mid=fieldPoint(site,0,z),out=fieldPoint(site,0,z+1);
  near(floodAt(high,mid),2.4);
  assert.ok(floodBlock(high,out,mid));assert.ok(!floodBlock(high,mid,out));
  walk(fieldPoint(site,0,z+(floodAt(high,s)>2.39?8:0)));
  const view=new EarthLandmarks();
  view.update(flightFrame(s,0),r);
  assert.ok(view.root.visible&&view.flood.visible&&view.flood.steam.visible);
  const geo=view.flood.river.geometry;
  assert.ok(geo.boundingSphere.radius>16);
  assert.ok(geo.attributes.position.array.every(Number.isFinite));
  r.trip.elapsed=0;view.update(flightFrame(s,0),r);
  assert.ok(!view.flood.steam.visible&&!view.flood.river.visible);
  view.dispose();assert.equal(view.root.children.length,0);
});
test('01A · atterrissage réel, visée, deuxième indice thermique, retour, dépôt unique',()=>{
  const r=newRegister();
  assert.ok(acceptOrder(r,'T-CT-01A'));
  const {s,walk,tick}=land(r);
  walk(nextClue(r).point);
  const frame=()=>flightFrame(s,0);
  assert.ok(inspectMark(r,frame()));
  assert.ok(!inspectMark(r,frame()));
  assert.equal(r.trip.stage,1);assert.ok(!r.trip.scanned&&isRegister(r));
  assert.ok(!assignSite(r,1)&&!acceptOrder(r,'T-CT-03A'));
  assert.ok(acceptOrder(r,'T-CT-01A'));assert.equal(r.trip.stage,1);
  walk(nextClue(r).point);
  assert.match(fieldReading(r,frame()).objective,/thermique/);
  assert.ok(!inspectMark(r,frame()));
  flightAction(s,'thermal');assert.ok(inspectMark(r,frame()));
  assert.equal(qualification(r).done.size,0);
  flightAction(s,'guide');
  for(let i=0;i<100&&s.auto;i++)tick();
  flightAction(s,'interact');
  assert.ok(!s.onFoot);
  assert.match(advanceRegister(r,frame(),true,.02),/Contrat déposé/);
  assert.equal(advanceRegister(r,frame(),true,.02),'');
  assert.ok(!acceptOrder(r,'T-CT-01A')&&isRegister(r));
  assert.deepEqual(r.reports,[]);
  assert.ok(assignSite(r,1));
});

function observe(r,p={}){
  return {...activeSite(r).point,mask:true,charge:100,cloak:false,heading:Math.PI,onFoot:true,jd,ship:activeSite(r),...p};
}
function complete(r,code){
  assert.ok(acceptOrder(r,'T-CT-'+code),code);
  const site=activeSite(r);
  while(!r.trip.scanned){
    const {point,clue}=nextClue(r);
    const frame=observe(r,{...point,thermal:clue.condition==='thermal'});
    if(clue.condition==='high'){
      assert.ok(!inspectMark(r,frame));
      r.trip.elapsed=floodFor(r).period*.55;
    }
    assert.ok(inspectMark(r,frame),code+' '+clue.label);
    assert.ok(isRegister(r));
  }
  const msg=advanceRegister(r,observe(r,{...site,onFoot:false}),true,.05);
  assert.ok(isRegister(r));
  return msg;
}
const path=['01A','01C','02A','02B','06C','09C','10C','12C','14C','16A','18C'];
function promote(r){
  for(const code of path)assert.match(complete(r,code),/déposé/);
  assert.equal(qualification(r).level,3);
}
test('23 reconnaissances sur 20 sites, épreuves successives, Indice, Cleaner et finale ARGOS',async()=>{
  const r=newRegister();
  for(const key of ['01C','06C','12C','18C','19A','20A','C3','21A'])assert.ok(!acceptOrder(r,'T-CT-'+key));
  assert.equal(qualification(r).level,0);
  promote(r);
  assert.ok(!acceptOrder(r,'T-CT-19A'));
  for(const code of ['03A','04A','05A','07A','08C','11C','13C','15A','17A'])assert.match(complete(r,code),/déposé/);
  assert.equal(qualification(r).done.size,20);
  assert.equal(qualification(r).finale,'T-CT-20B');
  Object.assign(r,{index:100,argos:true});r.dossier.peak=100;
  assert.match(complete(r,'C3'),/déposé/);assert.equal(r.index,88);
  assert.match(complete(r,'19A'),/déposé/);
  assert.equal(qualification(r).finale,'T-CT-20A');
  assert.match(complete(r,'20A'),/déposé/);
  assert.equal(qualification(r).done.size,23);
  assert.equal(new Set(orders.map(o=>o.site)).size,earthSites.length);
  assert.equal(qualification(r).honor,23*9);
  assert.ok(!acceptOrder(r,'T-CT-20B'));
  const kit=new FieldKit();
  const text=await packExpedition('mission',r,kit);
  assert.deepEqual((await openExpedition(text,kit)).register,r);
});
test('Discrétion historique et finale conservée après nouvelle sortie',()=>{
  const r=newRegister();promote(r);
  assert.equal(qualification(r).finale,'T-CT-20C');
  assert.match(complete(r,'20C'),/déposé/);
  complete(r,'17A');
  assert.equal(qualification(r).finale,'T-CT-20C');assert.ok(!acceptOrder(r,'T-CT-20B'));
  const noisy=newRegister();noisy.index=48;promote(noisy);
  assert.ok(noisy.index<40);assert.equal(qualification(noisy).finale,'T-CT-20E');
  assert.match(complete(noisy,'20E'),/déposé/);
});
test('Une faute persiste, aucune qualification ou promotion inventée, possibilité de réessayer',()=>{
  const r=newRegister();complete(r,'01A');
  assert.ok(acceptOrder(r,'T-CT-01C'));
  const p=observe(r,patrol(r));
  assert.match(advanceRegister(r,p,true,.01),/Image transmise/);
  assert.match(complete(r,'01C'),/refusé/);
  assert.equal(r.index,8);assert.equal(qualification(r).honor,7);
  assert.ok(!qualification(r).done.has('T-CT-01C'));
  complete(r,'01C');assert.equal(r.index,3);
  assert.ok(acceptOrder(r,'T-CT-02A'));assert.ok(inspectMark(r,observe(r)));
  abandonField(r);assert.equal(r.dossier.faults,2);
  assert.ok(!acceptOrder(r,'T-CT-06C'));
  assert.ok(isRegister(r));
});
test('Lecture version 1 et refus des étapes, résultats et qualifications incohérents',()=>{
  const old={version:1,reports:[],index:0,argos:false,trip:{id:1,scanned:true,seen:false,elapsed:32}};
  assert.ok(isRegister(old));
  const r=newRegister();complete(r,'01A');acceptOrder(r,'T-CT-01C');
  const rec=r.dossier.records[0];
  for(const patch of [{stage:3},{stage:-1},{stage:1.5},{scanned:true},{id:2},{order:'T-CT-06C'},{cloaked:null}]){
    assert.ok(!isRegister({...r,trip:{...r.trip,...patch}}));
  }
  for(const patch of [{peak:101},{faults:-1},{records:[rec,rec]},{records:[{...rec,order:'T-CT-06C'}]},
    {records:[{...rec,jd:0}]},{records:[null]},{rank:3}]){
    assert.ok(!isRegister({...r,dossier:{...r.dossier,...patch}}));
  }
});
