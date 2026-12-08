import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescueCampaignR1E,rescueCampaignCheckpointR1E} from './helpers/space-rescue-campaign-r1e.mjs';

const qa=homeworldSceneSsrV78();
const sorties=qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const radio=qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const hull=qa.load('app/game/systems/spaceRouteHullR1C.ts');
const saves=qa.load('app/game/save.ts');
const crew=qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const owner='2026-12-08T12:45:00.000Z';
const owned=createRescueCampaignR1E(qa,owner);
owned.profile.clanMarks=360; // Opening test balance: two reservations worth of marks.
const ship=routes.spacePersonalShipV159(owned);
assert.ok(ship.owned && ship.instanceId);
const proof=crew.spaceRescueCrewProofR1E(owned);
assert.ok(proof);
const context={ownerCreatedAt:owner,ship,clanMarks:owned.profile.clanMarks,rescueCrewProof:proof};
const sortie=command=>({kind:'rescue-sortie',command});
const homing=command=>({kind:'rescue-homing',command});
function act(state,action,ctx=context) {
  const result=routes.actSpaceRoutesV159(state,action,ctx);
  assert.equal(result.accepted,true,result.message);
  assert.equal(routes.inspectSpaceRoutesV159(result.state,owner).status,'valid');
  return result;
}
function distress(percent=0) {
  let state=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;
  const damage=hull.recordSpaceRouteBattleHullR1C(undefined,{
    ownerCreatedAt:owner,hullInstanceId:ship.instanceId,shipId:ship.shipId,
    tripId:state.trip.tripId,incidentId:'SPACE-E33',hullLeft:percent,
  });
  assert.ok(damage);
  state={...state,hullConditionsR1C:damage};
  return act(state,{kind:'send-distress'}).state;
}
function acknowledged(percent=0) {
  let s=distress(percent);
  const origin={ownerCreatedAt:owner,tripId:s.trip.tripId,routeId:s.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:s.trip.distressR1C.atLeg};
  const aim=radio.rescueHomingTargetR1E(origin);
  for(let n=0;n<Math.abs(aim.bearing);n++)
    s=act(s,{kind:'rescue-homing',command:'turn',direction:aim.bearing<0?-1:1}).state;
  for(let n=0;n<aim.band;n++)
    s=act(s,{kind:'rescue-homing',command:'band',direction:1}).state;
  for(const command of ['scan','transmit','request-clan'])
    s=act(s,homing(command)).state;
  assert.equal(s.distressLogR1C[0].status,'relay-acknowledged');
  return s;
}
function info(s) {
  const d=s.distressLogR1C.find(x=>x.tripId===s.trip.tripId);
  const rec=s.rescueSortieLogR1EB.find(x=>x.tripId===d.tripId);
  const origin={ownerCreatedAt:owner,tripId:d.tripId,routeId:d.routeId,
    hullInstanceId:d.hullInstanceId,atLeg:d.atLeg,sourceSystemId:d.originSystemId};
  return sorties.inspectRescueSortieR1EB(rec,origin,proof);
}

test('SYS-02 R1E-B refuses dispatch before genuine SOS and clan radio ack',()=>{
  let s=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;
  assert.equal(routes.actSpaceRoutesV159(s,sortie('reserve'),context).accepted,false);
  s=distress();
  assert.equal(routes.actSpaceRoutesV159(s,sortie('reserve'),context).accepted,false);
  assert.equal(s.rescueSortieLogR1EB,undefined);
});

test('reservation costs real clan marks exactly once, same state transition as the manifest',()=>{
  const s=acknowledged();
  const result=act(s,sortie('reserve'));
  assert.equal(result.clanMarksAfterRescueR1EB,180);
  assert.equal(result.state.rescueSortieLogR1EB.length,1);
  assert.equal(info(result.state).readout.phase,'prepared');
  assert.equal(info(result.state).record.feeMarks,180);
  assert.equal(info(result.state).record.craftInstanceId,
    sorties.rescueSortieCraftInstanceR1EB(owner,s.trip.tripId));
  assert.equal(routes.actSpaceRoutesV159(result.state,sortie('reserve'),context).accepted,false);
  assert.equal(result.state.arrivals.length,0);
  assert.equal(result.state.trip.manifest.shipId,ship.shipId);
});

test('absence of funds, false roster or unavailable posts cannot reserve a cutter',()=>{
  const s=acknowledged();
  assert.equal(routes.actSpaceRoutesV159(s,sortie('reserve'),{...context,clanMarks:179}).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,sortie('reserve'),{...context,rescueCrewProof:null}).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,sortie('reserve'),
    {...context,rescueCrewProof:{...proof,rosterRevision:3}}).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,sortie('reserve'),{...context,clanMarks:-5}).accepted,false);
});

test('a beacon left behind after moving cannot debit marks or dispatch a cutter to the wrong sector',()=>{
  let s=acknowledged(10);
  s=act(s,{kind:'hull-diagnose'}).state;
  s=act(s,{kind:'hull-stabilize'}).state;
  s=act(s,{kind:'advance'}).state;
  assert.equal(s.trip.legsDone,1);
  assert.equal(s.trip.distressR1C.atLeg,0);
  const before=structuredClone(s);
  const result=routes.actSpaceRoutesV159(s,sortie('reserve'),context);
  assert.equal(result.accepted,false);
  assert.equal(result.clanMarksAfterRescueR1EB,undefined);
  assert.deepEqual(s,before);
  assert.equal(s.rescueSortieLogR1EB,undefined);
  assert.ok(saves.parseSaveImport(saves.exportSave(rescueCampaignCheckpointR1E(owned,s))).save);
});

test('a historical cutter at an obsolete beacon may return but cannot establish a new docking contact',()=>{
  let s=act(acknowledged(),sortie('reserve')).state;
  // An old version allowed the hull to move before reservation. Preserve that
  // readable checkpoint, while preventing it from claiming a new rendezvous.
  s.trip.legsDone=1;
  assert.equal(routes.inspectSpaceRoutesV159(s,owner).status,'valid');
  for(const command of ['configure-pilot','launch'])s=act(s,sortie(command)).state;
  for(const command of ['pilot-steer','pilot-throttle'])
    s=act(s,{kind:'rescue-sortie',command,direction:1}).state;
  s=act(s,sortie('pilot-burn')).state;
  for(const command of ['pilot-throttle','pilot-steer'])
    s=act(s,{kind:'rescue-sortie',command,direction:-1}).state;
  s=act(s,sortie('pilot-hold')).state;
  assert.equal(routes.actSpaceRoutesV159(s,sortie('dock-start'),context).accepted,false);
  s=act(s,sortie('recall')).state;
  for(const command of ['pilot-steer','pilot-throttle'])
    s=act(s,{kind:'rescue-sortie',command,direction:1}).state;
  s=act(s,sortie('pilot-burn')).state;
  for(const command of ['pilot-throttle','pilot-steer'])
    s=act(s,{kind:'rescue-sortie',command,direction:-1}).state;
  s=act(s,sortie('pilot-dock')).state;
  assert.equal(info(s).readout.phase,'closed-no-extraction');
  assert.equal(s.trip.legsDone,1);
  assert.equal(s.trip.distressR1C.atLeg,0);
  assert.equal(s.arrivals.length,0);
  assert.ok(saves.parseSaveImport(saves.exportSave(rescueCampaignCheckpointR1E(owned,s))).save);
});

test('outbound legs burn finite fuel and reach only the beacon zone, not an extraction',()=>{
  let s=act(acknowledged(),sortie('reserve')).state;
  const initial=info(s).readout;
  assert.equal(initial.fuelLoaded,4);
  assert.equal(routes.actSpaceRoutesV159(s,sortie('fly-leg'),context).accepted,false);
  s=act(s,sortie('launch')).state;
  assert.equal(info(s).readout.phase,'outbound');
  s=act(s,sortie('fly-leg')).state;
  assert.equal(info(s).readout.phase,'on-station');
  assert.equal(info(s).readout.fuelRemaining,initial.fuelLoaded-1);
  assert.equal(routes.actSpaceRoutesV159(s,sortie('fly-leg'),context).accepted,false);
  assert.equal(s.arrivals.length,0);
  assert.equal(s.location.kind,'route');
  assert.equal(s.trip.distressR1C.hullInstanceId,ship.instanceId);
});

test('recall must fly home leg by leg, and closes without passengers or bounty',()=>{
  let s=act(acknowledged(),sortie('reserve')).state;
  s=act(s,sortie('launch')).state;
  s=act(s,sortie('fly-leg')).state;
  s=act(s,sortie('recall')).state;
  assert.equal(info(s).readout.phase,'inbound');
  assert.equal(info(s).readout.legsFromBase,1);
  s=act(s,sortie('home-leg')).state;
  assert.equal(info(s).readout.phase,'closed-no-extraction');
  assert.equal(info(s).readout.legsFromBase,0);
  assert.equal(info(s).readout.fuelRemaining,2);
  assert.equal(routes.actSpaceRoutesV159(s,sortie('home-leg'),context).accepted,false);
  assert.equal(s.incidentLog.length,0);
  assert.equal(s.arrivals.length,0);
  assert.deepEqual(s.retreatLogV1??[],[]);
});

test('unreturned active cutter prevents the personal ship from erasing mission by travel or retreat',()=>{
  let s=act(acknowledged(),sortie('reserve')).state;
  s=act(s,sortie('launch')).state;
  for(const action of [{kind:'advance'},{kind:'cancel-before-movement'},{kind:'begin-return'}]){
    const result=routes.actSpaceRoutesV159(s,action,context);
    assert.equal(result.accepted,false);
    assert.match(result.message,/sortie de secours/i);
  }
  s=act(s,sortie('recall')).state;
  assert.equal(info(s).readout.phase,'closed-no-extraction');
});

test('tampering with craft identity, owner, fuel log and impossible movement rejected on load',()=>{
  const s=act(acknowledged(),sortie('reserve')).state;
  for(const [key,value] of [
    ['craftInstanceId','fake'],['ownerCreatedAt','2025-01-01'],
    ['feeMarks',0],['atLeg',99],['routeId','route-nowhere'],
  ]){
    const altered=structuredClone(s);
    altered.rescueSortieLogR1EB[0][key]=value;
    assert.equal(routes.inspectSpaceRoutesV159(altered,owner).status,'invalid-save',key);
  }
  const impossible=structuredClone(s);
  impossible.rescueSortieLogR1EB[0].orders.push({kind:'fly-leg'});
  assert.equal(routes.inspectSpaceRoutesV159(impossible,owner).status,'invalid-save');
});

test('a sortie without valid radio history, or with a duplicated record, cannot import',()=>{
  const s=act(acknowledged(),sortie('reserve')).state;
  const checkpoint=rescueCampaignCheckpointR1E(owned,s);
  const valid=saves.parseSaveImport(saves.exportSave(checkpoint));
  assert.ok(valid.save,valid.failure);
  assert.equal(valid.save.profile.clanMarks,180);
  assert.deepEqual(info(valid.save.spaceRoutesV159),info(s));
  const missingRadio=structuredClone(s);
  delete missingRadio.rescueHomingLogR1E;
  assert.equal(routes.inspectSpaceRoutesV159(missingRadio,owner).status,'invalid-save');
  const doubled=structuredClone(s);
  doubled.rescueSortieLogR1EB.push(structuredClone(doubled.rescueSortieLogR1EB[0]));
  assert.equal(routes.inspectSpaceRoutesV159(doubled,owner).status,'invalid-save');
  for(const invalidRoutes of [missingRadio,doubled]){
    const invalid={...checkpoint,spaceRoutesV159:invalidRoutes};
    assert.throws(()=>saves.exportSave(invalid),/invalid campaign save/);
    assert.equal(saves.parseSaveImport(JSON.stringify(invalid)).failure,'invalid-save');
  }
  const missingRecruitments=structuredClone(checkpoint);
  missingRecruitments.clanShipOperations.recruitedNpcIds=
    missingRecruitments.clanShipOperations.recruitedNpcIds.filter(id=>id!=='star-watch');
  assert.throws(()=>saves.exportSave(missingRecruitments),/invalid campaign save/);
  assert.equal(saves.parseSaveImport(JSON.stringify(missingRecruitments)).failure,
    'invalid-save','source campaign cannot forge missing historical clan recruitments');
});

test('legacy R1E-A save still parses and new sortie replay remains deterministic',()=>{
  const base=acknowledged();
  assert.equal(routes.inspectSpaceRoutesV159(base,owner).status,'valid');
  const importedBase=saves.parseSaveImport(saves.exportSave(rescueCampaignCheckpointR1E(owned,base)));
  assert.ok(importedBase.save,importedBase.failure);
  assert.equal(importedBase.save.spaceRoutesV159.rescueSortieLogR1EB,undefined);
  let s=act(base,sortie('reserve')).state;
  s=act(s,sortie('launch')).state;
  s=act(s,sortie('fly-leg')).state;
  const copy=structuredClone(s);
  assert.deepEqual(info(copy).readout,info(s).readout);
  assert.equal(routes.inspectSpaceRoutesV159(copy,owner).status,'valid');
  const imported=saves.parseSaveImport(saves.exportSave(rescueCampaignCheckpointR1E(owned,s)));
  assert.ok(imported.save,imported.failure);
  assert.deepEqual(info(imported.save.spaceRoutesV159),info(s));
  assert.equal(imported.save.profile.clanMarks,180);
});

test('original craft has explicit capacity and no unimplemented towing rights',()=>{
  assert.equal(sorties.RESCUE_CUTTER_R1EB.towCapacity,0);
  assert.equal(sorties.RESCUE_CUTTER_R1EB.passengerPlaces,2);
  assert.equal(sorties.RESCUE_CUTTER_R1EB.medicalBerths,1);
  assert.equal(sorties.RESCUE_CUTTER_R1EB.artStatus,'prototype-no-1to1-sprites');
});


test('bounded SOS history drops archived radio/cutter receipts together without corrupting newer saves',()=>{
  let original=act(acknowledged(),sortie('reserve')).state;
  original=act(original,sortie('recall')).state; // historical sortie is closed without extraction
  const oldSignal=original.distressLogR1C[0];
  const entry=routes.spaceRouteV159(original.trip.routeId);
  const nextId=routes.spaceTripIdV159(65);
  const drawn=routes.drawSpaceIncidentV159(nextId,entry.id);
  const trip={...original.trip,tripId:nextId,legsDone:0,legsTotal:entry.legs,
    incident:drawn?{...drawn,option:null}:null};
  delete trip.distressR1C;
  const olderSignals=Array.from({length:63},(_,i)=>({
    ...oldSignal,tripId:routes.spaceTripIdV159(i+2),
    status:'sent-unacknowledged',
  }));
  const state={...original,tripSequence:65,trip,
    distressLogR1C:[oldSignal,...olderSignals]};
  assert.equal(routes.inspectSpaceRoutesV159(state,owner).status,'valid',
    'synthetic older beacons are separately identified and old sortie is closed');
  const recorded=act(state,{kind:'send-distress'}).state;
  assert.equal(recorded.distressLogR1C.length,64);
  assert.equal(recorded.distressLogR1C[0].tripId,'voyage-v159-2');
  assert.equal(recorded.distressLogR1C.at(-1).tripId,nextId);
  assert.equal(recorded.rescueHomingLogR1E.length,0);
  assert.equal(recorded.rescueSortieLogR1EB.length,0);
  assert.equal(routes.inspectSpaceRoutesV159(recorded,owner).status,'valid');
});
