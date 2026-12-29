import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './clanWatch';
    export {SpearView} from './SpearView';
    export {spearSize,spearAngles} from './orbitalSpear';
    export {HUNTERS} from './yautjaRoster';
    export {survivor} from './exoClinic';
    export {FLAGSHIP_HULL_IDS} from '../systems/flagshipHulls';
    export * from './hullWalk';
    export {newLife,fullSuit} from './shipLife';
    export {railPose,railEnd,stranded,railPost,airReserve,railFloor,dorsalHeight,railLine,shortLine} from './hullRail';
    export {HullWalkView} from './HullWalkView';
    export {Carrier} from './Carrier';
    export {createSpeeStore} from './storage';
    export {Raycaster,Quaternion,Vector3,PerspectiveCamera} from 'three';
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
const {SpearView,spearSize,spearAngles,HUNTERS,survivor,FLAGSHIP_HULL_IDS,hasLauncher,railLine,shortLine,fullSuit,railPose,railEnd,stranded,railPost,airReserve,railFloor,dorsalHeight,HullWalkView,
  Carrier,createSpeeStore,Raycaster,Quaternion,Vector3,PerspectiveCamera,isSpeeState,DeckGuide,hullAction,reach,speedOf,nextRelay,stations,tether,newLife,departSystem,openHatch,leaveHelm,takeHelm,pilotSpace,createSpeeState,step,neutral,deckOptions,evidence,deckAction,stops,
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
  for(const k of ['circle','medical','quarters','armory','archives','engine','lock','bridge','hold','vivarium','trophies','forge','gate'])walk(s,k);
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
  assert.equal(Object.keys(stops).length,14);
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
function joinRail(s,side){
  assert.ok(deckAction(s,[],care,'outside'));
  hullAction(s,side<0?'port':'starboard');
  assert.equal(s.hullWalk.rail.side,side);
}
function advance(s,target){
  const p=s.hullWalk,side=p.rail.side;
  const walk=Math.round((target-p.x*side)*15);
  tick(s,Math.abs(walk),{forward:Math.sign(walk)});
  tick(s,1);
  assert.ok(Math.abs(target-p.x*side)<.1);
}

test('secouriste, harnais, remorquage et réparations des deux flancs persistent sans double dépense',async()=>{
  let s=pressureBay();
  const store=createSpeeStore('rail-20');
  async function restart(){
    const current=s.hullWalk;
    const saved=await store.exportSave(s);
    s=(await store.previewImport(saved)).state;
    store.cancelImport();
    assert.deepEqual(s.hullWalk,current);
  }
  for(const side of [-1,1]){
    s.shipLife.patches=2;
    joinRail(s,side);
    const air=side<0?150:165;
    assert.equal(s.hullWalk.air,air);
    advance(s,stranded(side));
    assert.equal(s.hullWalk.rail.medic,stranded(side));
    hullAction(s,'use');tick(s,70);await restart();
    assert.equal(s.hullWalk.check,0);
    tick(s,1,{forward:1});tick(s,1);
    assert.equal(s.hullWalk.check,null);
    assert.ok(!s.hullWalk.rail.tow);
    hullAction(s,'use');tick(s,181);
    assert.ok(s.hullWalk.rail.tow);
    const place=s.hullWalk.x;
    tick(s,60);
    assert.equal(s.hullWalk.x,place);
    assert.ok(s.hullWalk.rail.medic<stranded(side)-4);
    await restart();
    for(const i of [1,2]){
      advance(s,railPost(side,i));
      hullAction(s,'use');tick(s,181);await restart();
      assert.equal(s.shipLife.patches,3-i);
      const calls=[];
      hullAction(s,'use','eyes',()=>undefined);
      assert.equal(s.shipLife.patches,3-i);
      hullAction(s,'use','eyes',part=>{calls.push(part);return part;});
      assert.deepEqual(calls,[i===1?side<0?'gunPort':'gunStarboard':side<0?'port':'starboard']);
      assert.equal(s.shipLife.patches,2-i);
    }
    assert.equal(s.shipLife.recovered,side<0?1:3);
    assert.equal(fullSuit(s.shipLife),air+15);
    hullAction(s,'reel');tick(s,90);
    assert.ok(s.hullWalk.reel);
    await restart();tick(s,1450);
    assert.equal(s.hullWalk,undefined);
    assert.ok(isSpeeState(s));
  }
  assert.equal(s.shipLife.repairs,4);
  assert.equal(s.shipLife.flanks,15);
  joinRail(s,1);tick(s,120);
  assert.equal(s.hullWalk.rail.medic,0);
  assert.equal(s.hullWalk.air<180&&s.hullWalk.air>177,true);
  hullAction(s,'use');assert.equal(s.hullWalk.rail,undefined);
  hullAction(s,'use');assert.equal(s.hullWalk,undefined);
});

test('la réserve de retour suit les deux chariots, un rappel sans déverrouillage laisse le secours disponible',()=>{
  let s=pressureBay();joinRail(s,1);
  tick(s,640);
  assert.equal(s.hullWalk.x,0);
  s.hullWalk.air=airReserve(s.hullWalk)+.01;
  tick(s,1);assert.ok(s.hullWalk.reel);s=load(s);
  tick(s,180);assert.ok(s.hullWalk);
  tick(s,440);assert.equal(s.hullWalk,undefined);
  assert.equal(s.shipLife.recovered,undefined);
  joinRail(s,1);tick(s,1800,{sprint:true,forward:1});
  assert.equal(s.hullWalk.x,railEnd);
  s.hullWalk.air=airReserve(s.hullWalk)+.01;
  tick(s,2);s=load(s);
  assert.ok(s.hullWalk.reel);
  while(s.hullWalk){assert.ok(s.hullWalk.air>7.5);tick(s,1);}
  assert.ok(!s.shipLife.recovered);
});

test('le rail est un appui borné et les imports impossibles sont refusés',()=>{
  const s=pressureBay();joinRail(s,-1);
  tick(s,330,{forward:1,right:1});tick(s,1);
  const a=s.hullWalk,b=a.rail;
  assert.ok(isSpeeState(s));
  hullAction(s,'starboard');assert.equal(b.side,-1);
  hullAction(s,'use');assert.equal(a.check,null);
  for(const change of [{side:0},{medic:-1},{medic:64},{medic:0,tow:true},{tow:1},{fake:true}]){
    assert.throws(()=>load({...s,hullWalk:{...a,rail:{...b,...change}}}));
  }
  for(const change of [{x:1.9},{x:-railEnd-.001},{z:2},{reel:true,boots:true},{air:6},{check:0},{rail:null},{rail:[]},{rail:undefined,y:2,boots:true}]){
    assert.throws(()=>load({...s,hullWalk:{...a,...change}}));
  }
  for(const change of [{recovered:1},{recovered:4},{flanks:-1},{flanks:16},{recovered:1.2}]){
    assert.throws(()=>load({...s,shipLife:{...s.shipLife,...change}}));
  }
});

test('une excursion sur un flanc conserve le point d’ancrage, borne la dérive et revient par la voie',()=>{
  let s=pressureBay();joinRail(s,1);
  advance(s,92);const anchor=s.hullWalk.x;
  hullAction(s,'use');tick(s,4);assert.equal(s.hullWalk.check,1);
  hullAction(s,'boots');tick(s,120,{lift:1,forward:.5});
  const p=s.hullWalk;
  assert.ok(!p.boots&&p.check===null&&p.y>2);
  assert.equal(p.rail.anchor,anchor);assert.ok(Math.abs(railLine(p)-shortLine)<.00001);
  hullAction(s,'use');hullAction(s,'boots');assert.equal(p.check,null);assert.ok(!p.boots);
  hullAction(s,'steady');assert.equal(speedOf(p),0);
  s=load(s);assert.deepEqual(s.hullWalk.rail,p.rail);
  for(const a of [null,anchor+12,-5,Infinity])assert.throws(()=>load({...s,hullWalk:{...p,rail:{...p.rail,anchor:a}}}));
  tick(s,95,{lift:-1});hullAction(s,'boots');assert.ok(s.hullWalk.boots);
  assert.equal(s.hullWalk.rail.anchor,undefined);
  hullAction(s,'boots');tick(s,75,{lift:1});hullAction(s,'reel');
  s=load(s);assert.ok(s.hullWalk.reel&&s.hullWalk.y>0);
  tick(s,1000);assert.equal(s.hullWalk,undefined);
});

test('les voies passent au-dessus des membrures et la caméra reste hors coque lors du roulis',t=>{
  const carrier=new Carrier(),view=new HullWalkView();
  const ray=new Raycaster(),eye=new PerspectiveCamera(65,1.6,.04,3000),s=pressureBay();
  const attitude=new Quaternion().setFromAxisAngle(new Vector3(1,2,1).normalize(),1.7);
  const down=new Vector3(0,-1,0),point=new Vector3();
  let clearance=100;
  joinRail(s,1);s.third=true;
  try{
    for(const side of [-1,1]){
      s.hullWalk.rail.side=side;
      for(let d=0;d<railEnd;d+=2){
        const {x,y}=railPose(side*d);
        assert.ok(Math.abs(railFloor(x)-y)<.013);
        s.hullWalk.x=side*d;
        for(const z of [-2,0,3.8]){
          ray.set(point.set(x,150,120+z),down);
          const surface=ray.intersectObject(carrier.root,true)[0].point;
          const margin=dorsalHeight+y-surface.y;
          assert.ok(margin>.19,[x,z,margin].join());
          clearance=Math.min(clearance,margin);
        }
        for(const heading of [0,side*Math.PI/2,-side*Math.PI/2]){
          s.yaw=heading;
          view.update(s,eye,attitude);
          const camera=eye.position.clone().applyQuaternion(attitude.clone().invert());
          assert.ok(camera.y>=dorsalHeight+railFloor(camera.x)+.64);
          const actor=view.root.children.find(child=>child.name==='eva-scout');
          const look=new Vector3(0,0,-1).applyQuaternion(eye.quaternion);
          const centre=actor.position.clone().add(view.root.position).applyQuaternion(attitude);
          assert.ok(centre.sub(eye.position).dot(look)>1.5);
        }
      }
    }
    t.diagnostic('Voie '+railEnd.toFixed(2)+' m, dégagement minimal échantillonné '+clearance.toFixed(2)+' m');
  }finally{carrier.dispose();view.dispose();}
});

test('Le module orbital est installé à la forge pour un propriétaire et une coque',()=>{
  const s=createSpeeState(),authorized={...care,blooded:true};
  s.survivor=survivor('2026-07-12T10:00:00.000Z');
  assert.equal(deckAction(s,[],authorized,'orbital'),undefined);
  walk(s,'forge');
  assert.equal(deckAction(s,[],care,'orbital'),undefined);
  assert.equal(hasLauncher(s),false);
  assert.equal(deckOptions(s,[],true,undefined,true).options.find(o=>o.action==='orbital').disabled,false);
  assert.match(deckAction(s,[],authorized,'orbital'),/Module orbital/);
  assert.equal(deckAction(s,[],authorized,'orbital'),undefined);
  assert.deepEqual(s.watch.bins,newWatch().bins);
  const resumed=load(s);
  assert.equal(hasLauncher(resumed),true);
  assert.equal(hasLauncher(resumed,HUNTERS[1].id),false);
  resumed.manifest.hull=FLAGSHIP_HULL_IDS[1];
  assert.equal(hasLauncher(resumed),false);
  assert.match(deckAction(resumed,[],authorized,'orbital'),/Module orbital/);
  assert.equal(hasLauncher(load(resumed)),true);
  const m=resumed.watch.launchers[0];
  for(const forged of [[m,m],[{...m,hunter:'inconnu'}],[{...m,hull:'vide'}],[{...m,charge:999}],[],null]){
    assert.equal(validWatch({...resumed.watch,launchers:forged},resumed.time),false);
  }
});

test('Drop Spear · gabarit fermé du catalogue et débattement des trois bras',()=>{
  const rig=new SpearView(),root=rig.root;
  const f={lat:24.3,lon:9.5,altitude:300,time:22,payload:{kind:'spear',phase:'opening',heading:1.75,open:0,heat:.68,gap:32}};
  const measure=open=>{
    f.payload.open=open;
    rig.update(f);root.updateMatrixWorld(true);
    let radius=0,lo=Infinity,hi=-Infinity;
    root.traverseVisible(o=>{
      if(!o.isMesh||o.name==='spear-shock')return;
      const p=o.geometry.getAttribute('position'),a=new Vector3();
      for(let i=0;i<p.count;i++){
        a.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(root.position);
        radius=Math.max(radius,Math.hypot(a.x,a.z));lo=Math.min(lo,a.y);hi=Math.max(hi,a.y);
      }
    });
    for(const i of spearAngles.keys()){
      const joint=root.getObjectByName('orbital-hinge-'+i);
      assert.equal(joint.parent.rotation.y,spearAngles[i]);
      assert.equal(joint.rotation.x,open*spearSize.angle);
      assert.equal(joint.position.y,spearSize.hinge);
    }
    return {radius,lo,hi};
  };
  const closed=measure(0),part=measure(.5),open=measure(1);
  assert.ok(Math.abs(closed.hi-closed.lo-3.1)<1e-4);
  assert.ok(closed.radius*2<=1.1&&closed.radius*2>1.099);
  assert.ok(part.radius>closed.radius&&part.radius<open.radius);
  assert.ok(open.radius>2.55&&open.radius<2.61&&open.lo>=0&&open.hi<2.08);
  const a={...f,spear:{lat:f.lat,lon:f.lon,heading:1.75,at:f.time,used:false}};
  rig.update(a);
  assert.ok(root.getObjectByName('spear-shock').visible);
  rig.update({...a,time:f.time+1});
  assert.ok(!root.getObjectByName('spear-shock').visible);
  assert.ok(root.getObjectByName('spear-homing').visible);
  rig.update({...a,lat:50,payload:undefined});
  assert.ok(!root.visible);
});
