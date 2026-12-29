import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './convoy';
    export * from './forgeFleet';
    export * from '../systems/mobility/vehicleLiveryV20';
    export {createHomeworldRegionV68} from '../systems/homeworldRegionsV68';
    export {DERELICT_RECOVERY_V23} from '../systems/mobility/derelictRecoveryV23';
    export {TOW_RIG_V24,towPoseV24} from '../systems/mobility/towRigV24';
    export {convoyFrame} from './ConvoyFrames';
    export {TrophyWall,trophySlots,extendedSlots,wallOrder} from './TrophyWall';
    export {yard,yardAt,trailerGuide,trailer,drawbar} from './ConvoyYard';
    export {ConvoyView} from './ConvoyView';
    export {localChart} from './ExoGround';
    export * as T from 'three';
    export * from './convoyPad';
    export * from './motorLedger';
    export * from '../systems/mobility/course';
    export * from '../systems/mobility/garageLedger';
    export * from '../systems/mobility/catalogue';
    export {travelBook,homeGround,validTravels,clanMarks,clearRoom} from './regionalTravels';
    export {CivicSession} from './CivicSession';
    export {byDoor,METRE} from './civicDoors';
    export {standing} from './civicInquiry';
    export {walkable,focusRoom} from './civicWalk';
    export {HOME,HOME_ID} from './exoHome';
    export {countryOf} from './exoReserve';
    export {homeLog,leaveHall,returnToHall} from './reserveDrop';
    export {makeTerrain,rangeTo} from './exoTerrain';
    export {starLanding} from './starflight';
    export {createSpeeState,isSpeeState,step,neutral} from './simulation';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-convoy.test.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {HOME,HOME_ID,byDoor,METRE}=w,door=byDoor.get('deep-forge');
const base=w.createSpeeState(),k=w.countryOf(HOME.body);
const log=w.homeLog({lat:2,lon:2},2461398.5);
w.leaveHall(base,log);
const land=w.makeTerrain(w.starLanding(log.interstellar),undefined,HOME_ID);
const metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>k.point(p.x,p.z);
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);
const height=p=>land.footing(point(p));
function at(s,p){
  const e=s.space.exo;Object.assign(e,point(p));e.floor=height(p);e.motion=0;
}
const floor=new Map();
function speak(p,id){
  if(!floor.has(id)){
    const r=door.room;
    found:for(let x=10;x<r.width;x+=5)for(let y=10;y<r.depth;y+=5){
      const pose={...p,x:x*METRE,z:y*METRE};
      if(!w.walkable(r,pose.x,pose.z))continue;
      const t=w.focusRoom(pose);
      if(t?.kind==='exit'?id==='exit':t?.pointId===id){floor.set(id,pose);break found;}
    }
    assert.ok(floor.has(id),id);
  }
  Object.assign(p,floor.get(id));
}
const adult={rankId:'blooded',hunterName:'Oris',honor:290,exile:false};
const learner={type:'start',modelId:w.SLED,loaned:true};
const round=s=>{assert.equal(w.isSpeeState(s),true,'vérification à chaud');const t=JSON.parse(JSON.stringify(s));
  assert.equal(w.isSpeeState(t),true,'reprise');return t;};
function pilot(s=structuredClone(base),actor=adult){
  const c=new w.CivicSession(),context=w.standing(1,1);
  const act=o=>c.order(s,typeof o==='string'?{do:o}:o,context,undefined,actor);
  const desk=request=>act({do:'garage',request});
  const run=(order,runId=s.provinces?.motors?.ledger.active?.id)=>act({do:'convoy',request:{order,runId}});
  function forge(){
    at(s,door);
    assert.ok(c.enter(s));speak(s.civic.inside,'forge-service');
    assert.ok(act('act'));assert.equal(c.speech.point,'forge-service');
    assert.ok(desk({order:'open'}));
  }
  function exit(){
    assert.ok(act('close'));speak(s.civic.inside,'exit');
    assert.ok(act('act'));assert.ok(!s.civic.inside);round(s);
  }
  function choose(action,ok=true){
    const req={order:'choose',revision:c.garage.revision,action};
    assert.ok(desk(req));assert.equal(c.garage.note.ok,ok,c.garage.note.message);
    assert.equal(desk(req),false,'le second clic est périmé');
    round(s);
  }
  function start(action=learner){
    forge();choose(action);exit();
    assert.equal(run('mount'),false);
    at(s,w.depotWalk);
    assert.equal(c.read(s).street.depot.ready,true);assert.ok(run('mount'));round(s);
  }
  return {s,c,act,desk,run,forge,exit,choose,start};
}
test('Convois · contrat au bon comptoir, une seule réservation et retrait physique',()=>{
  const {s,c,desk,run,forge,choose,exit}=pilot();
  assert.ok(!desk({order:'open'}));
  forge();
  choose({type:'buy',modelId:w.BIKE,expectedCost:420},false);
  assert.equal(s.provinces?.motors,undefined);
  choose(learner);
  choose(learner,false);choose('cancel');choose(learner);
  const b=s.provinces,q=b.motors,l=q.ledger;
  assert.equal(l.nextRunId,3);assert.equal(q.waiting,true);
  assert.equal(w.mountedRun(b),undefined);assert.equal(q.guide,'out');
  exit();
  assert.deepEqual(c.read(s).street.road.target.at,w.accessRoad[1]);
  assert.equal(run('mount'),false);
  const saved=round(s);
  saved.provinces.motors.ledger.active.course.tick=3;
  assert.equal(w.isSpeeState(saved),false);
  at(s,w.depotWalk);assert.ok(!run('mount',1));assert.ok(run('mount'));
  assert.ok(!run('mount'));assert.ok(!run('lift'));
  round(s);
  assert.ok(!run('tow'));assert.ok(run('finish'));
  assert.equal(q.ledger.circulationPermit,false);
  assert.equal(s.provinces.motors.guide,'back');
  const foot=w.homeGround(s.space);
  close(metres(foot,w.departure),1.55,1e-4);
  round(s);
});
test('Convois · les 10 tronçons restent accessibles dans les deux sens, sans coupe dans la pente',()=>{
  const {s,forge,choose,exit}=pilot();
  forge();choose(learner);exit();
  const walk=(goal,out)=>{
    const seen=new Set();
    for(let i=0;i<9800;i++){
      const p=w.homeGround(s.space);
      if(metres(goal,p)<.48)break;
      const {remaining,node,target}=w.guideToPad(p,out);
      if(!seen.has(node)){seen.add(node);round(s);}
      assert.ok(remaining>=0);
      const e=s.space.exo;
      // Use the very bearing shown by the HUD, not the next known point.
      e.heading=Math.atan2(target.x-p.x,p.z-target.z);
      w.step(s,{...w.neutral(),forward:1,sprint:true});
      assert.ok(e.motion,target.name);
    }
    assert.ok(metres(goal,w.homeGround(s.space))<.48);
    assert.equal(seen.size,w.accessRoad.length-1);
  };
  walk(w.accessRoad.at(-1),true);assert.ok(w.depotVisit(s,w.homeGround(s.space)).ready);
  walk(w.accessRoad[0],false);
});
/** Brake before tight bends. The route has no control over keys in
 * the game. This test drives along the markings like a human with a map. */
function lap(q){
  const {s,c,run}=q,a=w.mountedRun(s.provinces);
  const pts=w.trafficLane(a.route).slice(1);
  const owned=w.runOwner(s.provinces.motors.ledger,a);
  const levels=owned?.upgrades??w.emptyMobilityLevels();
  let loads=0,motion=0,copy;
  function drive(input){
    const v=a.course;
    if(input.interact){
      assert.ok(c.read(s).driver.loading);
      assert.ok(run('lift'));loads++;assert.ok(!run('lift'));
    }
    const expected=w.stepMobilityCourse(v,input,a.modelId,levels,a.route);
    const p=w.homeGround(s.space);
    w.step(s,{...w.neutral(),forward:input.throttle,right:input.steer,brake:input.brake});
    assert.deepEqual(a.course,expected);
    motion+=metres(p,w.homeGround(s.space));
    if(a.course.tick%180===0)round(s);
    if(a.course.cargoKg&&!copy)copy=round(s);
  }
  for(const [i,{x,y}] of pts.entries()){
    let arrived=false;
    for(let n=0;n<2300;n++){
      const v=a.course,d=Math.hypot(x-v.x,y-v.y);
      const delta=Math.atan2(y-v.y,x-v.x)-v.heading;
      const err=Math.atan2(Math.sin(delta),Math.cos(delta));
      const brake=d<v.speed**2/(v.cargoKg===150?330:480)+1.62||Math.abs(err)>.18;
      const steer=Math.abs(err)>.021&&d>2.42?Math.sign(err):0;
      const input={throttle:!brake&&v.speed<85?1:0,steer,brake,boost:false,interact:false};
      if(d<3.12&&Math.abs(v.speed)<1){
        if(i===1||i===pts.length-1)drive({...input,interact:true,brake:true});
        if(i===1){
          assert.ok(a.course.cargoKg);
          let wait=0;
          while(!w.priorityReady(a)&&++wait<2650)drive({...input,brake:true,steer:0,throttle:0});
          assert.ok(w.priorityReady(a));
        }
        arrived=true;break;
      }
      drive(input);
    }
    assert.ok(arrived,JSON.stringify({x,y,v:a.course}));
  }
  assert.equal(loads,2);assert.equal(c.read(s).driver.action,'Valider la sortie');
  assert.equal(a.course.impacts,0);
  assert.ok(copy);close(motion,a.course.distance*w.M,.005);
  assert.ok(run('finish'));assert.ok(!run('finish'));
  round(s);
  return copy;
}
test('Convois · chaque entrée 3D reproduit le moteur d’origine, y compris chargement et seconde sortie sur Grav-Sled personnel',()=>{
  const q=pilot(),{s,run,act,forge,choose,exit}=q;
  q.start();
  assert.ok(!act('guide'));assert.ok(!run('lift'));
  const loaded=lap(q),b=s.provinces,l=b.motors.ledger;
  assert.ok(l.circulationPermit);assert.equal(l.trainingReward.status,'available');
  assert.equal(l.owned.length,0);
  assert.equal(w.mountedRun(loaded.provinces).course.cargoKg,25);
  for(const twist of [
    t=>t.space.exo.lat+=.0002,t=>delete t.provinces.motors.ledger.active,
    t=>t.provinces.motors.ledger.active.course.distance=1,
    t=>t.provinces.motors.guide='back',t=>t.provinces.motors.waiting=true,
  ]){
    const altered=structuredClone(loaded);twist(altered);assert.ok(!w.isSpeeState(altered));
  }
  forge();assert.ok(!b.motors.guide);
  choose({type:'claim-training',rewardRunId:l.trainingReward.runId+1},false);
  choose({type:'claim-training',rewardRunId:l.trainingReward.runId});exit();
  assert.equal(b.motors.ledger.owned.length,1);
  q.start({...learner,loaned:false});lap(q);
  const owned=b.motors.ledger.owned[0];
  assert.ok(owned.condition<100&&owned.energy<100);
  close(owned.distance,b.motors.ledger.lastReport.distance+l.trainingReward.course.distance);
  assert.ok(owned.condition<l.trainingReward.course.condition&&owned.energy<l.trainingReward.course.energy);
  q.start({...learner,loaned:false});
  for(let i=0;i<97;i++)w.step(s,{...w.neutral(),forward:1,sprint:true});
  assert.equal(run('finish'),false);
  const p=w.homeGround(s.space);
  assert.ok(!run('tow'));
  for(let i=0;i<60;i++)w.step(s,{...w.neutral(),brake:true});
  const stopped=w.homeGround(s.space),debt=w.mobilityRecoveryFee(w.mountedRun(b));assert.ok(debt);
  assert.ok(metres(p,stopped)>0);assert.ok(run('tow'));assert.equal(b.motors.ledger.recoveryDebt,debt);
  close(metres(stopped,w.homeGround(s.space)),0);round(s);
});
test('Convois · le permis d’initiation ne crée ni don ni propriété avant le rang requis',()=>{
  const q=pilot(undefined,{...adult,rankId:'young-blood'});
  q.start();lap(q);
  const {s}=q,b=s.provinces;
  assert.ok(!b.motors.ledger.trainingReward);
  assert.ok(w.mobilityCoursePassed(b.motors.initiation));
  assert.equal(b.motors.ledger.owned.length,0);
  const tamper=round(s);delete tamper.provinces.motors.initiation;
  assert.ok(!w.isSpeeState(tamper));
  q.forge();q.choose({type:'claim-training',rewardRunId:1},false);q.exit();
  const after=pilot(s);after.start();lap(after);
  assert.equal(b.motors.ledger.trainingReward.status,'available');assert.ok(!b.motors.initiation);
});
test('Convois · durée limite, panne et rapatriement d’urgence sans récompense',()=>{
  const {s,start,run}=pilot();
  start();
  const b=s.provinces,a=w.mountedRun(b);
  for(let i=0;i<83;i++)w.step(s,{...w.neutral(),forward:1});
  assert.ok(!run('finish'));assert.ok(a.course.speed);
  a.course.tick=w.COURSE_MAX_TICKS-1;
  b.motors.ledger.revision+=a.course.tick-83;
  w.step(s,{...w.neutral(),forward:1});
  assert.equal(a.course.tick,w.COURSE_MAX_TICKS);assert.equal(a.course.speed,0);round(s);
  const rec=round(s);
  w.clearRoom(rec);round(rec);assert.ok(!w.mountedRun(rec.provinces));assert.ok(!rec.provinces.motors.guide);
  assert.ok(run('tow'));round(s);assert.equal(b.motors.ledger.lastReport.result,'recovered');
  assert.ok(!b.motors.ledger.circulationPermit);assert.equal(b.motors.ledger.recoveryDebt,0);
});

/** A returning visitor with recorded patrols. Each V68 report covers
 * two marks. No direct write to the balance or any vehicle receipt. */
function veteran(){
  const s=structuredClone(base),b=w.travelBook(s),serial=1201,id='ash-marches';
  b.trips[id]={serial,run:w.createHomeworldRegionV68(id,'spee:'+id+':'+serial,true)};
  const actor={...adult,display:{id:'clan-1',takenJd:2461390,hungJd:2461391,value:31}};
  const q=pilot(round(s),actor);
  assert.equal(w.clanMarks(q.s.provinces),2400);
  q.start();lap(q);
  return {...q,actor,book:()=>q.s.provinces.motors.ledger,marks:()=>w.clanMarks(q.s.provinces)};
}
const buy={type:'buy',modelId:w.BIKE,expectedCost:w.mobilityDefinition(w.BIKE).purchasePrice};
test('Forges · prix des trois niveaux, deux châssis distincts et frais de peinture conservés à la reprise',()=>{
  const q=veteran(),{s,book,marks,forge,choose,exit}=q;
  forge();choose({...buy,expectedCost:buy.expectedCost+1},false);choose(buy);
  choose({...buy,type:'buy-chassis-v21'});
  let spent=2*buy.expectedCost;
  const chassisIdV21=book().chassisV21.entries[0].chassisIdV21;
  const extra={modelId:w.BIKE,chassisIdV21};
  assert.equal(marks(),2400-spent);
  for(const m of w.MOBILITY_MODULES){
    for(let i=0;i<3;i++){
      const price=m.price*2**i;
      const action={type:'upgrade',...extra,module:m.id,expectedCost:price};
      assert.equal(w.mobilityServiceQuote(book(),w.BIKE,'upgrade',m.id,chassisIdV21),price);
      if(marks()<price){choose(action,false);break;}
      choose(action);spent+=price;
      assert.equal(marks(),2400-spent);
    }
    assert.equal(book().owned.find(t=>t.id===w.BIKE).upgrades[m.id],0);
  }
  const paint=w.normalizeVehicleLiveryV20(w.VEHICLE_LIVERY_PRESETS_V20[2].paint);
  const repaint={type:'paint',modelId:w.BIKE,paint,expectedCost:w.VEHICLE_LIVERY_COST_V20};
  assert.ok(marks()>=repaint.expectedCost);
  choose(repaint);choose(repaint,false);
  assert.equal(marks(),2400-spent-repaint.expectedCost);
  assert.equal(s.provinces.motors.serviceMarks,repaint.expectedCost);
  assert.deepEqual(book().owned[0].liveryV20,paint);
  assert.ok(!book().chassisV21.entries[0].liveryV20);
  exit();
  for(const twist of [
    t=>t.ledger.owned[0].upgrades.drive=1,
    t=>t.ledger.chassisV21.entries[0].upgrades.armor--,
    t=>t.ledger.chassisV21.entries[0].liveryV20=paint,
    t=>t.ledger.spentMarks--,t=>t.serviceMarks=0,
  ]){const bad=round(s);twist(bad.provinces.motors);assert.ok(!w.isSpeeState(bad));}
  q.start({...extra,type:'start',loaned:false});
  assert.equal(w.mountedRun(s.provinces).chassisIdV21,chassisIdV21);
  lap(q);assert.ok(book().chassisV21.entries[0].distance>0);
  assert.equal(book().owned[0].distance,0);
});

function refit(q){
  const {s,book,actor,marks}=q;
  assert.ok(!w.alcovePlan(s,actor));
  w.returnToHall(s);
  s.player={x:0,y:0,z:17};
  assert.ok(!w.alcovePlan(s,actor));
  s.player.x=5;round(s);
  const old=marks(),plan=w.alcovePlan(s,actor);
  const {revision,id,cost}=plan;
  assert.equal(plan.why,undefined);
  assert.equal(plan.slots,4);assert.equal(cost,120);
  assert.ok(!w.refitHall(s,actor,id,revision-1,cost));
  assert.ok(!w.refitHall(s,actor,'témoin absent',revision,cost));
  assert.ok(!w.refitHall(s,{...actor,exile:true},id,revision,cost));
  assert.ok(!w.refitHall(s,{...actor,display:{...actor.display,hungJd:null}},id,revision,cost)?.ok);
  assert.ok(!w.refitHall(s,actor,id,revision,1)?.ok);
  assert.equal(marks(),old);
  const refit=w.refitHall(s,actor,id,revision,cost);
  assert.equal(refit?.ok,true,refit?.message);
  assert.equal(book().trophyHallRefit.trophyId,id);
  assert.equal(book().owned.filter(o=>o.id===w.CARRIER).length,1);
  assert.ok(!w.refitHall(s,actor,id,revision,cost));
  assert.equal(w.alcovePlan(s,actor).slots,6);
  assert.equal(marks(),old-cost);round(s);
  w.leaveHall(s,w.homeLog({lat:2,lon:2},2461398.5));round(s);
}
test('Forges · devant le mur, les deux alcôves et le porteur partagent une preuve et un paiement',()=>{
  const q=veteran();
  refit(q);
  const t=round(q.s);delete t.provinces.motors.ledger.trophyHallRefit;assert.ok(!w.isSpeeState(t));
  q.start({type:'start',modelId:w.CARRIER,route:'trophy-convoy',loaned:false});
  assert.equal(w.mountedRun(q.s.provinces).modelId,w.CARRIER);
  assert.ok(q.run('finish'));round(q.s);
});

const register=(q)=>w.motorDesk(q.s,q.actor,1);
function offer(q,type){
  const row=w.exchanges(register(q)).find(r=>r.action?.type===type);
  assert.ok(row,type);assert.ok(!row.reason,row.reason);
  return row.action;
}
function service(q,type,id=w.BIKE,chassis){
  const slot=w.fleet(q.book()).find(v=>v.record.id===id&&v.chassisIdV21===chassis);
  assert.ok(slot);
  const row=w.workOrders(q.book(),slot).find(r=>r.action?.type===type);
  assert.ok(row,type);return row.action;
}
function mission(q,id){
  const row=w.departures(register(q)).find(r=>r.id===id);
  assert.ok(row,id);assert.ok(!row.offer.reason,row.offer.reason);
  q.start(row.offer.action);return lap(q);
}
test('Trajets · livraison et épave par les trois balises, coût exact des pièces avant et après le don',()=>{
  const q=veteran(),{s,marks,book,forge,exit,choose}=q;
  forge();choose(offer(q,'buy'));
  const cooling=()=>service(q,'claim-forge-cooling');
  const upgrade=(id)=>{
    const l=book(),slot=w.fleet(l)[0];
    const action=w.workOrders(l,slot).find(v=>v.action?.module===id).action;
    const before=marks();choose(action);assert.equal(before-marks(),action.expectedCost);
  };
  upgrade('cooling');upgrade('armor');exit();
  const before=marks();
  mission(q,'forge-delivery');
  assert.equal(marks(),before+w.FORGE_DELIVERY_MARKS);
  forge();
  const grant=cooling();choose(grant);choose(grant,false);
  assert.equal(book().owned[0].upgrades.cooling,2);
  assert.equal(marks(),before+w.FORGE_DELIVERY_MARKS);
  upgrade('cooling');exit();
  mission(q,'wreck-recovery');
  const beforeArmor=marks();
  forge();const kit=service(q,'install-wreck-armor-v22');
  choose(kit);choose(kit,false);assert.equal(beforeArmor-marks(),kit.expectedCost);
  assert.equal(book().owned[0].upgrades.armor,2);
  upgrade('armor');
  const l=book().owned[0].upgrades;
  assert.equal(l.armor,3);assert.equal(l.cooling,3);
  exit();round(s);
  const bad=round(s);bad.provinces.motors.ledger.forgeCoolingRewardV1.priorLevel=0;assert.ok(!w.isSpeeState(bad));
});
test('Porteurs · coffre de 75 kg et carcasse de 150 kg, remise ou restitution exclusive puis essai du châssis restauré',()=>{
  const q=veteran(),{s,book,actor,forge,choose,marks,exit}=q;
  const loan=mission(q,'trophy-convoy');
  assert.equal(w.mountedRun(loan.provinces).course.cargoKg,75);
  assert.equal(book().owned.length,0);
  refit(q);
  forge();choose(buy);choose(offer(q,'authorize-derelict-v23'));exit();
  mission(q,'own-carrier');
  const heavy=mission(q,'derelict-haul');
  const claw=w.mountedRun(heavy.provinces).course;
  assert.equal(claw.cargoKg,150);assert.equal(claw.towV24.integrity,100);
  const a=w.mountedRun(heavy.provinces);
  assert.ok(heavy.third&&!w.watchingTow(a));
  w.cycleConvoyView(heavy);assert.ok(!heavy.third);
  w.cycleConvoyView(heavy);assert.ok(heavy.third&&w.watchingTow(a));
  assert.ok(!w.watchingTow(w.mountedRun(round(heavy).provinces)));
  const scene=new w.ConvoyView(),at=heavy.space.exo,chart=w.localChart(at,land);
  const seat=scene.update({country:k,roads:heavy.provinces,time:2},chart,chart.position(at),at.heading,.016,true);
  close(seat.load.distanceTo(seat.body.position),w.M*(w.TOW_RIG_V24.hitchOffset+w.TOW_RIG_V24.hitchToCenter),.007);
  assert.ok(scene.line.visible);
  const pivot=w.towPoseV24(claw.x,claw.y,claw.heading,claw.towV24.heading).hitch;
  const hook=new w.T.Vector3(0,.5,0).applyQuaternion(scene.line.quaternion)
    .multiplyScalar(scene.line.scale.y).add(scene.line.position);
  close(hook.distanceTo(w.yardAt(pivot,.932)),0);
  assert.equal(scene.signals.y,0);
  claw.towV24.integrity=59;
  scene.update({country:k,roads:heavy.provinces,time:2},chart,chart.position(at),at.heading,.016,true);
  assert.equal(scene.signals.y,1);
  scene.dispose();
  w.cycleConvoyView(heavy);assert.ok(heavy.third&&!w.watchingTow(a));
  delete claw.towV24;assert.ok(!w.isSpeeState(heavy));
  assert.equal(book().derelictV23.recovered.towIntegrityV24,100);
  const other=pilot(round(s),actor);
  const returned=offer(q,'return-derelict-to-clan-v23'),restore=offer(q,'commission-derelict-v23');
  other.forge();other.choose(returned);other.choose(restore,false);other.exit();
  assert.ok(!other.s.provinces.motors.ledger.derelictV23.commissioned);
  forge();const n=marks();choose(restore);choose(returned,false);assert.equal(n-marks(),restore.expectedCost);
  const hull=book().derelictV23.commissioned.vehicle,id=hull.chassisIdV21;
  assert.equal(hull.condition,20);assert.equal(hull.energy,5);
  const start={type:'start',modelId:w.BIKE,loaned:false,chassisIdV21:id};
  choose(start,false);
  const fix=service(q,'maintenance-v266',w.BIKE,id);
  const before=marks();choose({...fix,expectedRechargeCost:0},false);
  assert.equal(marks(),before);choose(fix);
  assert.equal(marks(),before-fix.expectedCost);exit();
  assert.equal(book().derelictV23.commissioned.vehicle.energy,100);
  mission(q,id);
  assert.ok(book().derelictV23.commissioned.vehicle.distance>0);
  assert.equal(book().owned.find(t=>t.id===w.BIKE).distance,0);
});

function renderCost(group){
  let triangles=0,meshes=0;
  group.traverseVisible(m=>{
    if(!m.isMesh)return;
    meshes++;
    triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
    assert.ok(m.frustumCulled);
  });
  return {triangles,meshes};
}
test('Châssis · enveloppes du classeur, guidon déployé, axes des buses et frein avant ou arrière',()=>{
  const sizes=new Map([[w.BIKE,[4.2,1.5,1.45]],[w.SLED,[2.3,.8,.35]],[w.SKIMMER,[5.4,2.4,1.1]],[w.CARRIER,[3.4,1.8,.9]]]);
  for(const [id,[length,width,height]] of sizes){
    const machine=w.convoyFrame(id),at=()=>new w.T.Box3().setFromObject(machine.root,true);
    const box=at(),span=box.getSize(new w.T.Vector3());
    close(box.min.y,0);close(span.z,length);close(span.x,width);close(span.y,height);
    assert.ok(machine.jets.length>=2&&machine.reverse.length>=2);
    assert.ok(machine.jets.every(p=>p.z>0)&&machine.reverse.every(p=>p.z<0));
    const {pose}=machine;
    assert.ok(pose.grip.z<pose.hip.z&&pose.boot.y<pose.hip.y);
    assert.ok(pose.eye.y>pose.grip.y&&pose.eye.z>pose.grip.z);
    assert.ok(renderCost(machine.root).triangles<12500);
    machine.deploy(1);
    if(id===w.SLED)assert.ok(at().max.y>1.3);
    machine.deploy(0);close(at().max.y,height);
    const c=w.createMobilityCourse(),a={course:c,modelId:id};
    const input={throttle:1,steer:-1,brake:false,boost:true};
    c.speed=70;
    const thrust=(p)=>w.thrustOf(a,true,{...input,...p}).force;
    assert.ok(thrust({})>thrust({boost:false}));
    assert.ok(thrust({brake:true})<0);
    assert.equal(thrust({throttle:0}),0);
    c.speed=-20;
    assert.ok(thrust({brake:true})>0);assert.ok(thrust({throttle:-1})<0);
    assert.equal(w.thrustOf(a,false,input).force,0);
    c.energy=0;assert.equal(thrust({}),0);
  }
});
test('Treuil · tampons alignés sur le rectangle articulé et bagues de la barre entre ses pivots',()=>{
  const rig=w.trailer(),bar=w.drawbar(),r=w.TOW_RIG_V24;
  const bounds=o=>new w.T.Box3().setFromObject(o,true),{min,max}=bounds(rig);
  close(max.x,r.halfWidth*w.M);close(min.x,-r.halfWidth*w.M);
  close(max.z,r.halfLength*w.M);close(min.z,-r.hitchToCenter*w.M-.328);
  close(bounds(bar).min.y,-.5);close(bounds(bar).max.y,.5);
  assert.equal(renderCost(rig).meshes+renderCost(bar).meshes,4);
  assert.ok(renderCost(rig).triangles+renderCost(bar).triangles<5400);
});
test('Garage · 360°, budget lointain, seuils distincts, cache puis libération sur l’autre hémisphère',()=>{
  const depot=new w.ConvoyView(),home={time:1,country:k};
  function render(x,yaw=0,dt=1/60){
    const here=x===null?{lat:-origin.lat,lon:origin.lon>0?origin.lon-180:origin.lon+180}:point({...w.circuit,x:w.circuit.x+x});
    const chart=w.localChart(here,land);
    depot.update(home,chart,chart.position(here),yaw,dt,false);
    return renderCost(depot.root);
  }
  const origin=point(w.circuit);
  const proxy=render(420);
  assert.ok(proxy.meshes<=2&&proxy.triangles<180);
  assert.ok(!depot.field);render(360);
  assert.ok(depot.field);
  const near=render(125),parked=depot.fleet[0].root;
  assert.ok(near.triangles<30500&&near.triangles>20000&&near.meshes<32);
  assert.equal(parked.children[0].geometry,depot.fleet[1].root.children[0].geometry);
  for(let n=0;n<16;n++)assert.deepEqual(render(0,n*Math.PI/8),near);
  assert.equal(depot.fleet[0].root,parked);
  assert.deepEqual(render(245),near);assert.deepEqual(render(278),proxy);
  assert.deepEqual(render(245),proxy);assert.deepEqual(render(224),near);
  assert.deepEqual(render(null),{meshes:0,triangles:0});
  assert.equal(depot.fleet[0].root,parked);
  let freed=0;
  parked.children[0].geometry.addEventListener('dispose',()=>freed++);
  render(null,0,5.1);assert.equal(freed,1);assert.equal(depot.fleet.length,0);
  assert.ok(!depot.field&&!depot.shell);depot.dispose();
});
test('Porteurs · priorité et virages du convoi à huit horaires, sans séquence de pilotage automatique',()=>{
  const route='derelict-haul',levels=w.emptyMobilityLevels();
  const brake={throttle:0,brake:true,steer:0,boost:false,interact:false};
  for(const wait of [0,20,78,214,508,916,1281,1600]){
    const a={modelId:w.CARRIER,route,course:w.createMobilityCourse()};
    const play=input=>a.course=w.stepMobilityCourse(a.course,input,a.modelId,levels,route);
    for(let i=0;i<wait;i++)play(brake);
    for(const [i,target] of w.trafficLane(route).slice(1).entries()){
      const {x,y}=target;
      for(let j=0;j<=1980;j++){
        assert.ok(j<1980,JSON.stringify({wait,i,v:a.course}));
        const v=a.course,d=Math.hypot(y-v.y,x-v.x);
        if(d<3.12&&Math.abs(v.speed)<1){
          if(i===1){
            assert.equal(w.hitchPreview(a).blocked,false);
            assert.equal(w.hitchPreview({...a,course:{...v,heading:0}}).blocked,true);
            play({...brake,interact:true});
            assert.equal(a.course.cargoKg,150);
            for(let n=0;n<2550&&!w.priorityReady(a);n++)play(brake);
            assert.ok(w.priorityReady(a));
          }else if(target===w.trafficLane(route).at(-1))play({...brake,interact:true});
          break;
        }
        const dy=Math.atan2(y-v.y,x-v.x)-v.heading;
        const err=Math.atan2(Math.sin(dy),Math.cos(dy));
        const slow=d<v.speed**2/(v.cargoKg?330:480)+1.62||Math.abs(err)>.18;
        play({...brake,brake:slow,throttle:!slow&&v.speed<85?1:0,steer:Math.abs(err)>.021&&d>2.42?Math.sign(err):0});
      }
    }
    assert.ok(w.mobilityCoursePassed(a.course));
    assert.equal(a.course.impacts,0);assert.equal(a.course.towV24.integrity,100);
  }
});

test('Serekh-9 · mandibules authentiques, remise unique au comptoir et traversée chargée du Skimmer',()=>{
  const q=pilot(),{s,forge,choose,exit}=q;
  const log=JSON.parse(readFileSync(new URL('fixtures/spee-chasses-v34.json',import.meta.url)));
  const b=w.travelBook(s);
  b.trails={version:1,serial:4,result:'success',active:null,log:log.slice(0,4)};
  const claim={type:'claim-sand-skimmer',trophyId:'spee-desert-sandmaw-5'};
  forge();choose(claim,false);exit();
  q.start();lap(q);
  forge();choose(claim,false);
  b.trails.log.push(log[4]);b.trails.serial=5;
  round(s);
  const d=w.motorDesk(s,adult,0),marks=w.clanMarks(b);
  const get=w.exchanges(d).find(o=>o.action?.type===claim.type);
  assert.ok(get&&!get.reason);assert.deepEqual(get.action,claim);
  choose({...claim,trophyId:claim.trophyId+'0'},false);
  choose(get.action);choose(claim,false);exit();
  const ledger=b.motors.ledger;
  assert.equal(ledger.owned.filter(v=>v.id===w.SKIMMER).length,1);
  assert.equal(w.clanMarks(b),marks);
  assert.equal(ledger.sandSkimmer.trophyId,claim.trophyId);
  for(const twist of [v=>v.sandSkimmer.trophyId='import',v=>delete v.sandSkimmer,
    v=>v.sandSkimmer.claimedAt='2020-05-01T04:55:32.000Z']){
    const altered=round(s);twist(altered.provinces.motors.ledger);
    assert.ok(!w.isSpeeState(altered));
  }
  const offer=w.departures(w.motorDesk(s,adult,0)).find(o=>o.model===w.SKIMMER).offer;
  assert.ok(!offer.reason);assert.equal(offer.action.route,'dunes-crossing');
  q.start(offer.action);
  const loaded=lap(q);
  assert.equal(w.mountedRun(loaded.provinces).course.cargoKg,25);
  assert.equal(b.motors.ledger.lastReport.route,'dunes-crossing');
  assert.equal(b.motors.ledger.lastReport.result,'passed');
  assert.equal(w.clanMarks(b),marks);
  assert.deepEqual(b.trails.log,log.slice(0,5));
});
