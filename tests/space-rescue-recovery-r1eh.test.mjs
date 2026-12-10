import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescuePlayerJourneyR1EE} from './helpers/space-rescue-player-campaign-r1ee.mjs';

const qa=homeworldSceneSsrV78();
const recovery=qa.load('app/game/systems/spaceRescueRecoveryR1EH.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const sorties=qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const dock=qa.load('app/game/systems/spaceRescueDockingR1ED.ts');
const walk=qa.load('app/game/systems/spaceRescueWalkR1EE.ts');
const shipInterior=qa.load('app/game/systems/shipInterior25d.ts');
const crew=qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const contacts=qa.load('app/game/systems/spaceTravelBoardingV1.ts');
const journey=createRescuePlayerJourneyR1EE(qa,{hullLeft:10});
const extraction={record:journey.read(journey.received).record,readout:journey.read(journey.received).readout};
const proof=crew.spaceRescueCrewProofR1E(journey.received);
assert.ok(proof);
const enter={kind:'enter',observation:{roomId:'hangar',x:212,y:635}};
const observation=(space,index)=>{
  const {x,y}=walk.rescueWalkCheckpointR1EE(space,index);
  return {space,x,y};
};

function pure(source=extraction) {
  let current=null;
  return {
    source,
    get readout(){return current?.readout;},
    get record(){return current?.record;},
    try(order){return recovery.actRescueRecoveryR1EH(current?.record??null,source.record,source.readout,order);},
    take(order) {
      const next=this.try(order);
      assert.ok(next,`refused ${JSON.stringify(order)} in ${current?.readout.phase}`);
      const restored=recovery.inspectRescueRecoveryR1EH(JSON.parse(JSON.stringify(next.record)),source.record,source.readout);
      assert.deepEqual(restored,next,'every checkpoint is derived from one replayed journal');
      current=next;return current.readout;
    },
    walk(direction) {
      const state=current.readout;
      return this.take({kind:'walk',direction,observation:observation(state.player.space,state.player.checkpoint+direction)});
    },
  };
}
function reserve(m) {m.take({kind:'reserve',proof});return m;}
function boardAtClan(m) {m.take(enter);m.walk(-1);m.walk(-1);}
function flyToSource(m) {
  for(let n=0;m.readout.phase!=='source-passage';n++) {
    assert.ok(n<40,'guided approach has a finite physical path');
    m.take({kind:'flight-step'});
  }
}
function finish(m) {
  while(m.readout.phase==='source-passage'&&m.readout.player.checkpoint>0)m.walk(-1);
  if(m.readout.phase==='source-passage')m.take({kind:'confirm-source'});
  for(let n=0;m.readout.phase!=='closed-returned';n++) {
    assert.ok(n<24,'empty cutter retains its bounded return');
    m.take({kind:'flight-step'});
  }
}
function campaign(source=journey.received) {
  let save=structuredClone(source);
  return {
    get save(){return save;},
    get readout(){return recovery.currentRescueRecoveryR1EH(save.spaceRoutesV159)?.readout;},
    context(over={}) {return {ownerCreatedAt:save.createdAt,ship:routes.spacePersonalShipV159(save),
      rescueCrewProof:crew.spaceRescueCrewProofR1E(save),clanMarks:save.profile.clanMarks,
      rescueRecoveryArrival:save.clanShipDocking?.arrival?{
        missionId:save.clanShipDocking.arrival.missionId,craftInstanceId:save.clanShipDocking.arrival.craftInstanceId,
        roomId:save.clanShipDocking.roomId,
      }:null,...over};},
    try(command,extra={},over={}) {return routes.actSpaceRoutesV159(save.spaceRoutesV159,
      {kind:'rescue-recovery',command,...extra},this.context(over));},
    take(command,extra={}) {
      const result=this.try(command,extra);assert.equal(result.accepted,true,result.message);
      save={...save,spaceRoutesV159:result.state,...(result.clanMarksAfterRescueR1EB===undefined?{}:
        {profile:{...save.profile,clanMarks:result.clanMarksAfterRescueR1EB}})};
      const restored=routes.inspectSpaceRoutesV159(save.spaceRoutesV159,save.createdAt);
      assert.equal(restored.status,'valid');assert.deepEqual(restored.state,save.spaceRoutesV159);
      return result;
    },
  };
}

test('a paid post-E rotation uses the same cutter and actor, leaving extraction and abandoned hull intact',()=>{
  const f=campaign();const original=structuredClone(f.save);
  f.take('reserve');assert.equal(f.save.profile.clanMarks,original.profile.clanMarks-180);
  assert.equal(f.try('reserve').accepted,false,'reservation cannot be charged twice');
  assert.equal(f.readout.phase,'prepared');assert.equal(f.readout.player.location,'clan');
  f.take('enter',{observation:enter.observation});
  for(const checkpoint of [1,0])f.take('walk',{direction:-1,observation:observation('reception',checkpoint)});
  for(let n=0;f.readout.phase!=='source-passage';n++){assert.ok(n<40);f.take('flight-step');}
  for(let checkpoint=5;checkpoint>=0;checkpoint--)f.take('walk',{direction:-1,observation:observation('transfer',checkpoint)});
  f.take('confirm-source');
  assert.equal(routes.actSpaceRoutesV159(f.save.spaceRoutesV159,{kind:'hull-diagnose'},f.context()).accepted,false,
    'being aboard the source cannot discard the still active cutter');
  while(f.readout.phase!=='closed-returned')f.take('flight-step');
  assert.equal(f.readout.actorId,extraction.readout.player.actorId);
  assert.equal(f.readout.player.location,'source');
  assert.equal(f.readout.flight.phase,'closed-no-extraction');
  assert.equal(f.readout.flight.fuelRemaining,0);
  assert.equal(f.readout.flight.pilot.integrityPercent,extraction.readout.pilot.integrityPercent);
  for(const key of ['trip','hullConditionsR1C','distressLogR1C','rescueHomingLogR1E','rescueSortieLogR1EB','arrivals'])
    assert.deepEqual(f.save.spaceRoutesV159[key],original.spaceRoutesV159[key],key);
  assert.equal(f.save.profile.clanMarks,original.profile.clanMarks-180);
  assert.equal(recovery.rescueRecoveryCompletesExtractionR1EH(f.save.spaceRoutesV159,extraction.record.missionId),true);
  const diagnosed=routes.actSpaceRoutesV159(f.save.spaceRoutesV159,{kind:'hull-diagnose'},f.context());
  assert.equal(diagnosed.accepted,true,diagnosed.message);
  const cancelled=routes.actSpaceRoutesV159(diagnosed.state,{kind:'cancel-before-movement'},f.context());
  assert.equal(cancelled.accepted,true,cancelled.message);
  assert.equal(cancelled.state.trip,null);
  assert.equal(routes.inspectSpaceRoutesV159(cancelled.state,f.save.createdAt).status,'valid');
  assert.equal(recovery.rescueRecoveryCompletesExtractionR1EH(cancelled.state,extraction.record.missionId),true,
    'recovered extraction remains history after the personal trip ends');
});

test('reservation refuses absent admission, absent crew, insufficient marks and a hull at zero',()=>{
  const f=campaign();
  for(const over of [{rescueRecoveryArrival:null},{rescueCrewProof:null},{clanMarks:179},
    {rescueRecoveryArrival:{...f.context().rescueRecoveryArrival,roomId:'soins'}},
    {rescueRecoveryArrival:{...f.context().rescueRecoveryArrival,missionId:'other-extraction'}}])
    assert.equal(f.try('reserve',{},over).accepted,false);
  const destroyed=structuredClone(journey.received);
  destroyed.spaceRoutesV159.hullConditionsR1C[0].integrityPercent=0;
  const zero=campaign(destroyed);assert.equal(zero.try('reserve').accepted,false);
  assert.match(zero.try('reserve').message,/0 %/);
  assert.equal(zero.save.spaceRoutesV159.rescueRecoveryLogR1EH,undefined);
});

test('entry needs the real clan threshold and neither vessel nor source handoff can move a crossing actor',()=>{
  const m=reserve(pure());
  for(const value of [{roomId:'hangar',x:820,y:650},{roomId:'soins',x:212,y:635},
    {roomId:'hangar',x:NaN,y:635},{roomId:'hangar',x:212,y:635,facing:1}])
    assert.equal(m.try({kind:'enter',observation:value}),null);
  assert.equal(m.try({kind:'flight-step'}),null);
  m.take(enter);m.walk(-1);
  assert.equal(m.try({kind:'flight-step'}),null);
  assert.equal(m.try({kind:'walk',direction:-1,observation:observation('reception',2)}),null);
  m.walk(-1);flyToSource(m);
  assert.equal(m.try({kind:'confirm-source'}),null);
  assert.equal(m.try({kind:'flight-step'}),null,'cutter cannot close an unconfirmed passenger transfer');
  m.walk(-1);assert.equal(m.try({kind:'flight-step'}),null);
  m.walk(1);assert.equal(m.readout.player.checkpoint,6,'physical retreat to the cutter remains possible');
  finish(m);
});

test('the first 64 walking commands preserve reserved exit steps both before departure and at the source',()=>{
  const cancelled=reserve(pure());cancelled.take(enter);cancelled.walk(-1);cancelled.walk(-1);
  for(let i=0;i<31;i++){cancelled.walk(1);cancelled.walk(-1);}
  assert.equal(cancelled.readout.walkSteps,64);assert.equal(cancelled.readout.player.checkpoint,0);
  assert.equal(cancelled.try({kind:'flight-step'}),null);
  cancelled.walk(1);cancelled.walk(1);cancelled.take({kind:'cancel'});
  assert.equal(cancelled.readout.phase,'cancelled');

  const m=reserve(pure());m.take(enter);m.walk(-1);m.walk(-1);
  for(let i=0;i<30;i++){m.walk(1);m.walk(-1);}
  assert.equal(m.readout.walkSteps,62);flyToSource(m);
  m.walk(-1);m.walk(1);
  assert.equal(m.readout.walkSteps,64);assert.equal(m.readout.player.checkpoint,6);
  assert.equal(m.try({kind:'walk',direction:1,observation:observation('transfer',5)}),null);
  finish(m);
  assert.equal(m.readout.walkSteps,70);assert.ok(m.readout.ordersUsed<recovery.RESCUE_RECOVERY_MAX_ORDERS_R1EH);
});

test('preflight cancellation can be paid again without exhausting a global log or erasing an extraction',()=>{
  const source={...journey.received,profile:{...journey.received.profile,clanMarks:20_000}};
  const f=campaign(source);const original=structuredClone(f.save.spaceRoutesV159.rescueSortieLogR1EB);
  for(let serial=1;serial<=66;serial++) {
    f.take('reserve');assert.equal(f.save.spaceRoutesV159.rescueRecoveryLogR1EH[0].serial,serial);
    assert.equal(f.readout.flightSteps,0);
    f.take('cancel');
  }
  assert.equal(f.save.spaceRoutesV159.rescueRecoveryLogR1EH.length,1);
  assert.equal(f.save.profile.clanMarks,20_000-66*180);
  assert.deepEqual(f.save.spaceRoutesV159.rescueSortieLogR1EB,original);
});

test('the cutter keeps damage already incurred during E instead of receiving free maintenance',()=>{
  const record=structuredClone(extraction.record);
  // The actual original outbound flight now crosses its hazard on the centre
  // lane. Its full extraction still replays; no integrity checkpoint is forged.
  let removed=0;
  record.orders=record.orders.filter(order=>order.kind==='pilot-steer'&&removed<2?(removed++,false):true);
  const {ownerCreatedAt,tripId,routeId,hullInstanceId,atLeg,sourceSystemId}=record;
  const damaged=sorties.inspectRescueSortieR1EB(record,{ownerCreatedAt,tripId,routeId,hullInstanceId,atLeg,sourceSystemId},proof);
  assert.ok(damaged.record);assert.equal(damaged.readout.pilot.integrityPercent,75);
  const m=reserve(pure(damaged));assert.equal(m.readout.flight.pilot.integrityPercent,75);
  boardAtClan(m);flyToSource(m);finish(m);
  assert.equal(m.readout.flight.pilot.integrityPercent,75);
});

test('strict recovery replay rejects fabricated identities, skipped observations and unsupported orders',()=>{
  const m=reserve(pure());boardAtClan(m);flyToSource(m);finish(m);
  for(const mutate of [r=>r.craftInstanceId='another-cutter',r=>r.extractionMissionId='another-extraction',
    r=>r.serial++,r=>r.orders.push({kind:'flight-step'}),r=>r.orders[2].observation=observation('reception',0),
    r=>r.orders.push({kind:'transport-refuel-return'}),r=>r.player={location:'source'}]) {
    const raw=structuredClone(m.record);mutate(raw);
    assert.equal(recovery.inspectRescueRecoveryR1EH(raw,extraction.record,extraction.readout).record,null);
  }
  const cancelled=reserve(pure());cancelled.take({kind:'cancel'});
  assert.equal(cancelled.try(enter),null);
  assert.equal(cancelled.try({kind:'flight-step'}),null);
});

test('pending combat reports refuse a new recovery contract but do not erase an already paid exit',()=>{
  const f=campaign();
  const guard={ownerCreatedAt:f.save.createdAt,ship:routes.spacePersonalShipV159(f.save),unsettledBoarding:true};
  assert.ok(contacts.spaceRescueContactBlockedV1(f.save.spaceRoutesV159,{kind:'rescue-recovery',command:'reserve'},guard));
  f.take('reserve');f.take('enter',{observation:enter.observation});
  assert.equal(contacts.spaceRescueContactBlockedV1(f.save.spaceRoutesV159,{kind:'rescue-recovery',command:'walk',
    direction:-1,observation:observation('reception',1)},guard),null);
});

test('the longest supported eight-sector recovery finishes within its explicit flight and walking reserves',()=>{
  const ownerCreatedAt=journey.received.createdAt;
  let origin;
  for(let i=1;i<100;i++) {
    const candidate={ownerCreatedAt,tripId:`voyage-v159-${i}`,routeId:'recovery-long-route',
      hullInstanceId:'recovery-long-hull',sourceSystemId:'system-oseris',atLeg:8};
    if(!dock.rescueDockingTargetR1ED(candidate).sealUnstable){origin=candidate;break;}
  }
  assert.ok(origin);
  let s=null;
  const take=command=>{s=sorties.actRescueSortieR1EB(s?.record??null,origin,proof,command);assert.ok(s,JSON.stringify(command));};
  for(const kind of ['reserve','configure-pilot','launch'])take(kind==='reserve'?{kind,proof}:{kind});
  take({kind:'pilot-steer',direction:1});take({kind:'pilot-throttle',direction:1});
  for(let i=0;i<8;i++)take({kind:'pilot-burn'});
  take({kind:'pilot-throttle',direction:-1});take({kind:'pilot-steer',direction:-1});
  for(const kind of ['pilot-hold','dock-start','dock-scan'])take({kind});
  while(s.readout.docking.lateral!==s.readout.docking.targetLateral)
    take({kind:'dock-align',direction:Math.sign(s.readout.docking.targetLateral-s.readout.docking.lateral)});
  for(const kind of ['dock-approach','dock-approach','dock-clamp-port','dock-clamp-starboard','dock-seal','dock-equalize','dock-open'])take({kind});
  take({kind:'player-transfer-enter',observation:{roomId:'launch-airlock',...shipInterior.SHIP_INTERIOR_25D_ROOMS['launch-airlock'].station.approach}});
  for(let i=1;i<=6;i++)take({kind:'player-transfer-step',direction:1,observation:observation('transfer',i)});
  while(s.readout.phase!=='at-clan-with-player')take({kind:'safe-return-step'});
  for(const i of [1,2])take({kind:'player-reception-step',observation:observation('reception',i)});
  const m=reserve(pure(s));boardAtClan(m);flyToSource(m);finish(m);
  assert.equal(m.readout.phase,'closed-returned');assert.equal(m.readout.flight.fuelRemaining,0);
  assert.ok(m.readout.flightSteps<recovery.RESCUE_RECOVERY_FLIGHT_STEPS_R1EH);
  assert.equal(m.readout.flight.pilot.integrityPercent,s.readout.pilot.integrityPercent);
});
