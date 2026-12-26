import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './clanWatch';
    export * from './hullWalk';
    export {newLife} from './shipLife';
    export {DeckGuide} from './clanRoute';
    export {hangarBlocked} from './Hangar';
    export {departSystem} from './navigation';
    export {openHatch} from './clanDeck';
    export {isSpeeState,createSpeeState,step,neutral,leaveHelm,takeHelm,pilotSpace} from './simulation';
    export {migrateSpeeState} from './storage';
    export {openExchange} from './portMarket';
    export {newSpace} from './space';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {isSpeeState,DeckGuide,hullAction,reach,speedOf,nextRelay,stations,tether,newLife,departSystem,openHatch,leaveHelm,takeHelm,pilotSpace,createSpeeState,step,neutral,deckOptions,evidence,deckAction,stops,
  migrateSpeeState,hangarBlocked,openExchange,newSpace,validWatch,newWatch,riteTime}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const load=s=>migrateSpeeState(JSON.parse(JSON.stringify(s)));
const care={whole:true,rest(){},treat(){assert.fail('unnecessary care');}};
function walk(s,destination){
  const guide=new DeckGuide(),p=s.player,start=s.time;
  assert.ok(guide.start(s,destination),destination);
  while(guide.goal&&s.time-start<55){
    step(s,guide.drive(s,neutral()));
    assert.ok(!hangarBlocked(p.x,p.z,undefined,s.shipLife,!!s.underway));
  }
  assert.equal(guide.goal,null,destination+' '+JSON.stringify(p));
  const q=stops[destination];
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.06);
  return deckOptions(s,[],true);
}
test('first watch on foot, ordered work, saved witness, one inscription',()=>{
  let s=createSpeeState();
  const doIt=(act,id)=>deckAction(s,[],care,act,id);
  assert.equal(doIt('order'),undefined);
  for(const [to,action] of [['quarters','order'],['forge','make'],['hold','fit'],['circle','call']]){
    const {at,options:[first]}=walk(s,to);
    assert.equal(at,to);assert.equal(first.action,action);
    assert.ok(doIt(action,first.id));assert.equal(doIt(action,first.id),undefined);
    s=load(s);
  }
  assert.equal(s.watch.bins.plate,1);
  assert.equal(doIt('inscribe'),undefined);
  for(let i=0;i<riteTime*60+1;i++)step(s,neutral());
  assert.ok(doIt('inscribe'));
  s=load(s);assert.deepEqual(s.watch.marks,['watch']);
  assert.equal(doIt('inscribe'),undefined);assert.equal(doIt('call','watch'),undefined);
  assert.deepEqual(evidence(s,[]),[]);
  const before=structuredClone(s.watch);
  assert.equal(doIt('replay','unknown'),undefined);
  assert.ok(doIt('replay','watch'));
  s=load(s);s.time+=6;
  assert.equal(doIt('inscribe'),undefined);
  assert.ok(doIt('dismiss'));assert.deepEqual(s.watch,before);
  for(const change of [{marks:['watch','watch']},{last:s.time+1},{pending:{id:'watch',start:s.time}},{shift:'off'},{bins:null}]){
    assert.throws(()=>load({...s,watch:{...s.watch,...change}}));
  }
});
test('all deck stops are joined and a manual gesture cancels the route immediately',()=>{
  const s=createSpeeState();
  for(const k of ['circle','medical','quarters','armory','archives','engine','lock','bridge','hold','trophies','forge','gate'])walk(s,k);
  const g=new DeckGuide();
  assert.ok(g.start(s,'hold'));
  const hand={...neutral(),right:1};
  assert.equal(g.drive(s,hand),hand);assert.equal(g.goal,null);
});
test('the witness sees provenance and hung pieces only, validates again and does not pay twice',()=>{
  const s=createSpeeState();Object.assign(s.player,stops.circle);
  const t={id:'system-1/planet-1/-7,1,2/123',value:8,style:'duel',takenJd:1,hungJd:2};
  for(const bad of [{style:'massacre'},{style:'child'},{value:0},{takenJd:null},{hungJd:null}]){
    assert.deepEqual(evidence(s,[{...t,...bad}]),[]);
  }
  const key='hunt:'+t.id;
  assert.ok(deckAction(s,[t],care,'call',key));s.time+=6;
  assert.equal(deckAction(s,[],care,'inscribe'),undefined);
  assert.ok(deckAction(s,[],care,'dismiss'));
  assert.ok(deckAction(s,[t],care,'call',key));s.time+=6;
  assert.ok(deckAction(s,[t],care,'inscribe'));
  assert.deepEqual(evidence(s,[t]),[]);assert.ok(validWatch(s.watch,s.time));
  assert.equal(t.value,8);
});
test('supplies pass from the hold to the bins only up to capacity and are actually spent',()=>{
  const s=createSpeeState();s.watch=newWatch();s.space=newSpace({lat:30,lon:12});
  s.space.reserve=75;
  const x=openExchange(s.space,0);x.hold.aid=3;s.watch.bins.aid=11;
  Object.assign(s.player,stops.hold);
  assert.ok(deckAction(s,[],care,'stow'));assert.equal(x.hold.aid,2);
  assert.equal(deckAction(s,[],care,'stow'),undefined);
  assert.ok(deckAction(s,[],care,'power'));assert.equal(s.space.reserve,100);
  assert.equal(deckAction(s,[],care,'power'),undefined);
  Object.assign(s.player,stops.medical);
  let paid=0;
  assert.equal(deckAction(s,[],care,'treat'),undefined);
  assert.ok(deckAction(s,[],{...care,whole:false,treat(){paid++;}},'treat'));
  assert.equal(s.watch.bins.aid,11);assert.equal(paid,1);
});

test('two interlocked doors, pressure and fabrication survive a save and never bypass an obstruction',()=>{
  let s=createSpeeState();
  const issue=(action,service=care)=>deckAction(s,[],service,action);
  const wait=n=>{for(let i=0;i<60*n;i++)step(s,neutral());};
  const go=k=>new DeckGuide().start(s,k);
  assert.equal(Object.keys(stops).length,13);
  assert.ok(!go('caisson'));
  walk(s,'engine');
  assert.ok(issue('fabricate'));assert.ok(!issue('fabricate'));
  wait(7);s=load(s);wait(7.1);assert.equal(s.shipLife.patches,1);
  assert.ok(issue('fabricate'));wait(15);assert.ok(!issue('fabricate'));
  assert.equal(s.watch.bins.plate,0);assert.equal(s.shipLife.patches,2);
  walk(s,'lock');s.mask=false;
  assert.ok(!issue('cycle'));assert.ok(issue('maskUp'));
  const x=s.player.x;
  s.player.x=27.8;assert.ok(!issue('cycle'));s.player.x=x;
  assert.ok(issue('cycle'));assert.ok(!issue('cycle'));
  wait(3);s=load(s);
  assert.ok(Math.abs(s.shipLife.pressure-.5)<1e-6);
  for(const outer of [true,false])assert.ok(!openHatch(s.shipLife,outer));
  assert.ok(!go('engine')&&!go('caisson'));
  assert.ok(!pilotSpace(s,'carrier',{lat:0,lon:0}));
  assert.throws(()=>load({...s,mask:false}));
  assert.throws(()=>load({...s,shipLife:{...s.shipLife,cycle:null}}));
  assert.throws(()=>load({...s,player:{...s.player,...stops.engine}}));
  wait(3);s=load(s);assert.equal(s.shipLife.pressure,0);
  assert.ok(!go('engine'));walk(s,'caisson');s=load(s);
  assert.ok(!issue('repair'));assert.ok(issue('seal'));assert.ok(!issue('seal'));
  assert.ok(!issue('repair',{...care,repair:()=>undefined}));
  assert.equal(s.shipLife.patches,1);
  assert.ok(issue('repair',{...care,repair:()=>'Gouverne'}));
  assert.equal(s.shipLife.repairs,1);assert.equal(s.shipLife.patches,0);
  walk(s,'lock');assert.ok(issue('cycle'));wait(4);
  assert.equal(s.shipLife.pressure,1);assert.ok(!go('caisson'));walk(s,'armory');
  assert.ok(load(s).shipLife.seal);
});
test('leaving the helm keeps the same drift, vessel clock and camera, and seals the launch bay',()=>{
  let s=createSpeeState();
  const at={lat:12,lon:20};
  assert.ok(pilotSpace(s,'carrier',at));s.third=false;
  s.space.carrier.east=140;
  const seated=structuredClone(s);
  s.space.boost=true;assert.ok(!leaveHelm(s));s.space.boost=false;
  assert.ok(leaveHelm(s));s=load(s);
  assert.ok(!new DeckGuide().start(s,'gate'));assert.ok(!pilotSpace(s,'free',at));
  for(let i=0;i<80;i++){
    step(s,{...neutral(),forward:1,yaw:.05});step(seated,neutral());
  }
  assert.notEqual(s.space.carrier.lon,at.lon);
  assert.deepEqual(s.space,seated.space);
  assert.equal(s.physical,seated.physical);
  walk(s,'archives');assert.ok(!takeHelm(s));s=load(s);
  walk(s,'bridge');assert.ok(takeHelm(s));
  assert.equal(s.phase,'space');assert.equal(s.third,false);assert.equal(load(s).underway,undefined);
});
test('a committed interstellar crossing finishes while walking and stays on its destination',()=>{
  let s=createSpeeState();
  assert.ok(pilotSpace(s,'carrier',{lat:0,lon:0}));
  const dest='sys-c0de2a7b104f';
  assert.ok(departSystem(s.space,dest,2450000));
  assert.ok(leaveHelm(s));s=load(s);
  const ticks=Math.ceil(s.space.interstellar.leg.duration*60)+10;
  for(let i=0;i<ticks;i++)step(s,neutral());
  assert.ok(!s.space.interstellar.leg);
  assert.equal(s.space.interstellar.systemId,dest);
  s=load(s);assert.ok(takeHelm(s));assert.equal(load(s).space.interstellar.systemId,dest);
});

function pressureBay(){
  const s=createSpeeState();
  assert.ok(pilotSpace(s,'carrier',{lat:32,lon:12}));s.space.carrier.east=160;
  assert.ok(leaveHelm(s));walk(s,'lock');
  s.shipLife={...newLife(),seal:true,patches:1,pressure:0};
  walk(s,'caisson');return load(s);
}
function tick(s,n,c={}){
  const cmd={...neutral(),...c};
  for(let i=0;i<n;i++)step(s,cmd);
}
test('carrier exterior keeps ship motion and momentum, intercepts the tether and retracts through a save',()=>{
  let s=pressureBay();
  const lon=s.space.carrier.lon;
  s.shipLife.seal=false;assert.ok(!deckAction(s,[],care,'outside'));
  s.shipLife.seal=true;assert.ok(deckAction(s,[],care,'outside'));
  assert.ok(!new DeckGuide().start(s,'bridge'));
  assert.ok(!deckAction(s,[],care,'repair'));
  assert.ok(!takeHelm(s));
  assert.ok(hullAction(s,'boots'));
  tick(s,60,{forward:1,lift:.4});
  const vy=s.hullWalk.vy;
  tick(s,30);assert.equal(s.hullWalk.vy,vy);s=load(s);
  assert.notEqual(s.space.carrier.lon,lon);
  assert.ok(!s.hullWalk.boots);hullAction(s,'boots');assert.ok(!s.hullWalk.boots);
  tick(s,360,{forward:1});
  assert.ok(Math.abs(reach(s.hullWalk)-tether)<1e-6);
  tick(s,30,{right:1});assert.ok(s.hullWalk.vx>0);
  assert.ok(reach(s.hullWalk)<=tether+.0001);
  hullAction(s,'steady');assert.equal(speedOf(s.hullWalk),0);
  const a=s.hullWalk;
  for(const field of [{x:50},{y:-1},{vx:9},{boots:true,vy:1},{air:-1},{check:7},{check:null,progress:1},{extra:true}]){
    assert.throws(()=>load({...s,hullWalk:{...a,...field}}));
  }
  assert.throws(()=>load({...s,underway:undefined}));
  assert.throws(()=>load({...s,mask:false}));
  hullAction(s,'reel');tick(s,30);s=load(s);
  assert.ok(s.hullWalk.reel);
  tick(s,240,{right:1});assert.equal(s.hullWalk,undefined);
  walk(s,'lock');assert.ok(deckAction(s,[],care,'cycle'));
  tick(s,241);walk(s,'bridge');assert.ok(takeHelm(s));
});
test('three relays require proximity and stability, cancellation, local fault, one expenditure and emergency return',()=>{
  let s=pressureBay();deckAction(s,[],care,'outside');
  tick(s,220,{forward:1});tick(s,1);
  assert.ok(hullAction(s,'use'));tick(s,60);s=load(s);
  assert.equal(s.hullWalk.check,0);
  tick(s,10,{forward:1});assert.equal(s.hullWalk.check,null);
  assert.equal(nextRelay(s),0);
  for(const [i,station] of stations.entries()){
    const {x,y,z}=station;
    Object.assign(s.hullWalk,{x,y,z,boots:!y,vx:0,vy:0,vz:0});
    assert.ok(hullAction(s,'use'));tick(s,181);
    assert.ok((s.shipLife.aligned&(1<<i))!==0);
    s=load(s);
  }
  assert.equal(nextRelay(s),-1);
  let spend=0;
  const repair=()=>{spend++;return 'Dérive';};
  hullAction(s,'use','eyes',repair);assert.equal(spend,0);
  hullAction(s,'use','keel',()=>undefined);assert.equal(s.shipLife.patches,1);
  hullAction(s,'use','keel',repair);hullAction(s,'use','keel',repair);
  assert.equal(spend,1);assert.equal(s.shipLife.patches,0);
  s.hullWalk.air=8.05;tick(s,6);s=load(s);assert.ok(s.hullWalk.reel);
  tick(s,190);assert.ok(!s.hullWalk);
  walk(s,'lock');assert.ok(deckAction(s,[],care,'cycle'));tick(s,241);
  walk(s,'engine');assert.ok(deckAction(s,[],care,'fabricate'));
  tick(s,601);assert.equal(s.shipLife.patches,1);
});
test('quartermaster reserves a plate, pauses on request and refills low stores from actual cargo',()=>{
  let s=createSpeeState();s.space=newSpace({lat:0,lon:0});openExchange(s.space,0);
  walk(s,'quarters');
  assert.ok(deckAction(s,[],care,'delegate'));tick(s,180);s=load(s);
  assert.ok(s.shipLife.crew.started!==null);
  assert.ok(deckAction(s,[],care,'delegate'));tick(s,500);
  assert.equal(s.watch.bins.plate,2);
  assert.ok(deckAction(s,[],care,'delegate'));tick(s,501);s=load(s);
  assert.equal(s.watch.bins.plate,1);assert.notEqual(s.shipLife.job,null);
  tick(s,900);assert.equal(s.shipLife.patches,1);
  const hold=s.space.charts.exchange.hold;hold.plate=2;
  s.watch.bins.aid=0;hold.aid=1;
  tick(s,1600);assert.equal(hold.plate,1);assert.equal(hold.aid,0);
  assert.equal(s.watch.bins.plate,2);assert.equal(s.watch.bins.aid,1);
  assert.equal(s.shipLife.crew.deliveries,3);assert.ok(s.shipLife.crew.fatigue>0);
  assert.throws(()=>load({...s,shipLife:{...s.shipLife,crew:{...s.shipLife.crew,started:s.time+1}}}));
});
test('service gravity changes jump and drift, rejects airborne console use and keeps the seal intact',()=>{
  let s=createSpeeState();walk(s,'engine');
  assert.ok(deckAction(s,[],care,'gravity'));
  tick(s,22,{lift:1});assert.ok(s.player.y>.8);s=load(s);
  assert.ok(!deckAction(s,[],care,'gravity'));
  tick(s,145);assert.equal(s.player.y,0);
  assert.ok(deckAction(s,[],care,'gravity'));assert.equal(s.shipLife.gravity,0);
  tick(s,20,{lift:1});const y=s.player.y;tick(s,25);assert.ok(s.player.y>y);s=load(s);
  tick(s,120);assert.equal(s.player.y,1.35);
  tick(s,90,{lift:-1});assert.equal(s.player.y,0);
  assert.ok(deckAction(s,[],care,'gravity'));assert.equal(s.shipLife.gravity,1);
  assert.throws(()=>load({...s,shipLife:{...s.shipLife,gravity:-1}}));
  assert.equal(isSpeeState({...s,player:null}),false);
});
