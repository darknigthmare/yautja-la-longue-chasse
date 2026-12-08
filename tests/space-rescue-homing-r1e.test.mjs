import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {playShipAcquisitionV161} from './helpers/ship-receipt-v161.mjs';

const qa=homeworldSceneSsrV78();
const radio=qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const crew=qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const hull=qa.load('app/game/systems/spaceRouteHullR1C.ts');
const saves=qa.load('app/game/save.ts');
const owner='2026-12-08T11:00:00.000Z';
const starter=saves.defaultSave(owner);
starter.profile.rankId='blooded';starter.profile.honor=250;
const owned=playShipAcquisitionV161(qa,starter);
const ship=routes.spacePersonalShipV159(owned);
assert.ok(ship.owned&&ship.instanceId);
const context={ownerCreatedAt:owner,ship};
const proof={ownerCreatedAt:owner,rosterRevision:11,
  crewIds:['star-watch','black-suture','threshold-guard'],
  postIds:['conseil','soins','hangar']};
function act(raw, action, ctx=context) {
  const r=routes.actSpaceRoutesV159(raw,action,ctx);
  assert.equal(r.accepted,true,r.message);
  assert.equal(routes.inspectSpaceRoutesV159(r.state,owner).status,'valid');
  return r.state;
}
function distress(){
  let state=act(null,{kind:'engage',routeId:'route-oseris-nivalis'});
  const damage=hull.recordSpaceRouteBattleHullR1C(undefined,{
    ownerCreatedAt:owner,hullInstanceId:ship.instanceId,shipId:ship.shipId,
    tripId:state.trip.tripId,incidentId:'SPACE-E33',hullLeft:0,
  });
  assert.ok(damage);
  state={...state,hullConditionsR1C:damage};
  assert.equal(routes.inspectSpaceRoutesV159(state,owner).status,'valid');
  return act(state,{kind:'send-distress'});
}
const send=command=>({kind:'rescue-homing',command});
const adjust=(command,direction)=>({kind:'rescue-homing',command,direction});
function tune(state){
  const origin={ownerCreatedAt:owner,tripId:state.trip.tripId,routeId:state.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:state.trip.distressR1C.atLeg};
  const aim=radio.rescueHomingTargetR1E(origin);
  for(let n=0;n<Math.abs(aim.bearing);n++)
    state=act(state,adjust('turn',aim.bearing<0?-1:1));
  for(let n=0;n<aim.band;n++)state=act(state,adjust('band',1));
  state=act(state,send('scan'));
  return state;
}
const current=s=>s.rescueHomingLogR1E?.find(x=>x.tripId===s.trip.tripId)??null;
const read=s=>radio.inspectRescueHomingR1E(current(s),owner).readout;

test('SYS-02 R1E-A: no personal hull or SOS = no triangulation or false rescue reward',()=>{
  const early=act(null,{kind:'engage',routeId:'route-oseris-nivalis'});
  assert.equal(routes.actSpaceRoutesV159(early,send('scan'),context).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(null,send('scan'),context).accepted,false);
  assert.deepEqual(early.arrivals,[]);
  assert.equal(crew.spaceRescueCrewProofR1E(owned),null,'no unearned clan recruitment');
});

test('SYS-02 R1E-A: target is deterministic for this route, this hull and this SOS',()=>{
  const s=distress();
  const origin={ownerCreatedAt:owner,tripId:s.trip.tripId,routeId:s.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:s.trip.distressR1C.atLeg};
  const target=radio.rescueHomingTargetR1E(origin);
  assert.deepEqual(target,radio.rescueHomingTargetR1E(structuredClone(origin)));
  assert.ok(target.bearing>=-2&&target.bearing<=2);
  assert.ok(target.band>=0&&target.band<=2);
  assert.notDeepEqual(target,radio.rescueHomingTargetR1E({...origin,tripId:'voyage-v159-8'}),
    'test campaign should discriminate travel identity');
});

test('SYS-02 R1E-A: cap / bande / echo must be tuned before a radio transmission',()=>{
  let s=distress();
  assert.equal(routes.actSpaceRoutesV159(s,send('transmit'),context).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,send('request-clan'),context).accepted,false);
  s=tune(s);
  assert.equal(read(s).phase,'locked');
  assert.equal(read(s).quality,100);
  assert.ok(read(s).echoes>0);
  assert.equal(s.distressLogR1C[0].status,'sent-unacknowledged');
  s=act(s,send('transmit'));
  assert.equal(read(s).phase,'transmitted');
  assert.equal(routes.actSpaceRoutesV159(s,send('transmit'),context).accepted,false);
  assert.equal(s.trip.distressR1C.hullInstanceId,ship.instanceId);
  assert.equal(s.arrivals.length,0);
  assert.equal(s.location.kind,'route');
});

test('SYS-02 R1E-A: a clan answer requires a three-person roster proof; it does not dispatch a ship',()=>{
  let s=act(tune(distress()),send('transmit'));
  assert.equal(routes.actSpaceRoutesV159(s,send('request-clan'),context).accepted,false);
  const updated=act(s,send('request-clan'),{...context,rescueCrewProof:proof});
  assert.equal(read(updated).phase,'acknowledged');
  assert.deepEqual(read(updated).proof,proof);
  assert.equal(updated.distressLogR1C[0].status,'relay-acknowledged');
  const missingRoster={...owned,spaceRoutesV159:updated};
  assert.throws(()=>saves.exportSave(missingRoster),
    'a radio proof cannot export three unearned clan recruits');
  assert.equal(saves.parseSaveImport(JSON.stringify(missingRoster)).failure,
    'invalid-save','import also rejects three unearned clan recruits');
  assert.deepEqual(updated.arrivals,[]);
  assert.equal(updated.trip.manifest.shipId,ship.shipId);
  assert.equal(routes.actSpaceRoutesV159(updated,send('request-clan'),
    {...context,rescueCrewProof:proof}).accepted,false);
});

test('SYS-02 R1E-A: radio journal is replayed and forged commands/proofs are rejected',()=>{
  const valid=act(tune(distress()),send('transmit'));
  const forged=[
    x=>{x.orders.push({kind:'request-clan',proof:{...proof,crewIds:['invented','black-suture','threshold-guard']}});},
    x=>{x.orders.push({kind:'transmit'});},
    x=>{x.orders.push({kind:'turn',direction:99});},
    x=>{x.atLeg=78;},
    x=>{x.ownerCreatedAt='foreign';},
    x=>{x.tripId='voyage-v159-99';},
    x=>{x.orders.push({kind:'scan',bonus:100});},
  ];
  for(const mutate of forged){
    const changed=structuredClone(valid);
    mutate(changed.rescueHomingLogR1E[0]);
    assert.equal(routes.inspectSpaceRoutesV159(changed,owner).status,'invalid-save');
    assert.equal(routes.actSpaceRoutesV159(changed,send('scan'),context).accepted,false);
  }
  const duplicated=structuredClone(valid);
  duplicated.rescueHomingLogR1E.push(structuredClone(duplicated.rescueHomingLogR1E[0]));
  assert.equal(routes.inspectSpaceRoutesV159(duplicated,owner).status,'invalid-save');
  const falseAck=structuredClone(valid);
  falseAck.distressLogR1C[0].status='relay-acknowledged';
  assert.equal(routes.inspectSpaceRoutesV159(falseAck,owner).status,'invalid-save');
});

test('SYS-02 R1E-A: radio can resume after SaveGame export/import, no duplicate distress',()=>{
  let s=distress();
  const target=radio.rescueHomingTargetR1E({
    ownerCreatedAt:owner,tripId:s.trip.tripId,routeId:s.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:0,
  });
  s=act(s,adjust('turn',target.bearing>=0?1:-1));
  const loaded=saves.parseSaveImport(saves.exportSave({...owned,spaceRoutesV159:s}));
  assert.ok(loaded.save,loaded.failure);
  assert.deepEqual(loaded.save.spaceRoutesV159,s);
  const after=loaded.save.spaceRoutesV159;
  assert.equal(after.distressLogR1C.length,1);
  assert.equal(after.rescueHomingLogR1E.length,1);
  assert.equal(routes.actSpaceRoutesV159(after,{kind:'send-distress'},context).accepted,false);
  assert.equal(after.trip.tripId,s.trip.tripId);
});

test('SYS-02 R1E-A: long-running radio cannot spawn infinite commands or softlock after 3 wrong pings',()=>{
  let s=distress();
  s=act(s,send('scan'));
  s=act(s,send('scan'));
  s=act(s,send('scan'));
  assert.equal(read(s).echoes,3);
  const target=radio.rescueHomingTargetR1E({
    ownerCreatedAt:owner,tripId:s.trip.tripId,routeId:s.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:0,
  });
  for(let n=0;n<Math.abs(target.bearing);n++)s=act(s,adjust('turn',target.bearing<0?-1:1));
  for(let n=0;n<target.band;n++)s=act(s,adjust('band',1));
  s=act(s,send('scan'));
  assert.equal(read(s).phase,'locked');
  assert.equal(read(s).echoes,3,'display is bounded even when re-pinging');
  assert.equal(read(s).ordersUsed,4+Math.abs(target.bearing)+target.band);
});

test('SYS-02 R1E-A: after ship self-return, a historical radio response stays in the archive',()=>{
  let s=act(tune(distress()),send('transmit'));
  s=act(s,send('request-clan'),{...context,rescueCrewProof:proof});
  // A disabled hull cannot return; verify that this is not a rescue shortcut.
  assert.equal(routes.actSpaceRoutesV159(s,{kind:'begin-return'},context).accepted,false);
  assert.equal(s.trip!==null,true);
  assert.equal(s.rescueHomingLogR1E[0].orders.at(-1).kind,'request-clan');
  assert.equal(s.distressLogR1C[0].status,'relay-acknowledged');
  assert.equal(s.rescueHomingLogR1E.length,1);
});

test('SYS-02 R1E-A: SSR renders radio scanner, actionable controls and honest status',()=>{
  const s=distress();
  const props={ownerCreatedAt:owner,state:s,ship,onAction:()=>({accepted:false,changed:false,state:s,message:'test'}),
    rescueCrewReady:false};
  const screen=qa.render('app/game/SpaceRoutesPanelV159.tsx',props);
  assert.match(screen,/data-rescue-homing-r1e/);
  assert.match(screen,/Console de triangulation/);
  assert.match(screen,/Balayer/);
  assert.match(screen,/Une réponse radio ne signifie pas/);
  const transmitted=act(tune(s),send('transmit'));
  const html=qa.render('app/game/SpaceRoutesPanelV159.tsx',{...props,state:transmitted});
  assert.match(html,/data-radio-phase="transmitted"/);
  assert.match(html,/Demander confirmation aux trois postes du clan/);
  assert.match(html,/Aucune intervention ou navette/);
  assert.match(html,/disabled=""/,'no crew proof means radio acknowledgement is inaccessible');
  assert.match(readFileSync('app/game/GameClient.tsx','utf8'),/spaceRescueCrewProofR1E\(current\)/);
});

test('SYS-02 R1E-A: after 24 commands the radio restarts without suppressing the only SOS',()=>{
  let s=distress();
  for(let i=0;i<24;i++)s=act(s,send('scan'));
  assert.equal(read(s).ordersUsed,24);
  assert.equal(routes.actSpaceRoutesV159(s,send('scan'),context).accepted,false);
  const old=structuredClone(s.distressLogR1C);
  s=act(s,send('reset'));
  assert.deepEqual(s.distressLogR1C,old);
  assert.deepEqual(s.rescueHomingLogR1E,[]);
  assert.equal(s.trip.distressR1C.hullInstanceId,ship.instanceId);
  s=tune(s);
  assert.equal(read(s).phase,'locked');
  s=act(s,send('transmit'));
  s=act(s,send('request-clan'),{...context,rescueCrewProof:proof});
  assert.equal(routes.actSpaceRoutesV159(s,send('reset'),context).accepted,false,
    'an acknowledged signal is a historical radio receipt and cannot be erased');
});
