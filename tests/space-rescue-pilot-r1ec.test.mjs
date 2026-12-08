import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescueCampaignR1E,rescueCampaignCheckpointR1E} from './helpers/space-rescue-campaign-r1e.mjs';

const qa=homeworldSceneSsrV78();
const radio=qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const sortie=qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const pilot=qa.load('app/game/systems/spaceRescuePilotR1EC.ts');
const hull=qa.load('app/game/systems/spaceRouteHullR1C.ts');
const saves=qa.load('app/game/save.ts');
const crew=qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const owner='2026-12-08T15:15:00.000Z';
const owned=createRescueCampaignR1E(qa,owner);
const ship=routes.spacePersonalShipV159(owned);
assert.ok(ship.owned&&ship.instanceId);
const proof=crew.spaceRescueCrewProofR1E(owned);
assert.ok(proof,'the recruited officers must be available at their actual posts');
const context={ownerCreatedAt:owner,ship,clanMarks:owned.profile.clanMarks,rescueCrewProof:proof};
const cutter=command=>({kind:'rescue-sortie',command});
const steering=(command,direction)=>({kind:'rescue-sortie',command,direction});
const beacon=command=>({kind:'rescue-homing',command});
function take(raw,action,ctx=context) {
  const result=routes.actSpaceRoutesV159(raw,action,ctx);
  assert.equal(result.accepted,true,result.message);
  assert.equal(routes.inspectSpaceRoutesV159(result.state,owner).status,'valid');
  if(action.kind==='rescue-sortie'&&action.command==='reserve')
    assert.equal(result.clanMarksAfterRescueR1EB,ctx.clanMarks-sortie.RESCUE_SORTIE_PRICE_R1EB);
  return result.state;
}
function ready() {
  let s=take(null,{kind:'engage',routeId:'route-oseris-nivalis'});
  const damage=hull.recordSpaceRouteBattleHullR1C(undefined,{
    ownerCreatedAt:owner,hullInstanceId:ship.instanceId,shipId:ship.shipId,
    tripId:s.trip.tripId,incidentId:'SPACE-E33',hullLeft:0});
  assert.ok(damage);
  s=take({...s,hullConditionsR1C:damage},{kind:'send-distress'});
  const origin={ownerCreatedAt:owner,tripId:s.trip.tripId,routeId:s.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:s.trip.distressR1C.atLeg};
  const aim=radio.rescueHomingTargetR1E(origin);
  for(let i=0;i<Math.abs(aim.bearing);i++)
    s=take(s,{kind:'rescue-homing',command:'turn',direction:aim.bearing<0?-1:1});
  for(let i=0;i<aim.band;i++)
    s=take(s,{kind:'rescue-homing',command:'band',direction:1});
  for(const cmd of ['scan','transmit','request-clan'])s=take(s,beacon(cmd));
  s=take(s,cutter('reserve'));
  return s;
}
function info(s) {
  const signal=s.distressLogR1C.find(v=>v.tripId===s.trip.tripId);
  const rec=s.rescueSortieLogR1EB.find(v=>v.tripId===s.trip.tripId);
  const origin={ownerCreatedAt:owner,tripId:signal.tripId,routeId:signal.routeId,
    hullInstanceId:signal.hullInstanceId,atLeg:signal.atLeg,
    sourceSystemId:signal.originSystemId};
  return sortie.inspectRescueSortieR1EB(rec,origin,proof).readout;
}
function launch() {
  let s=ready();
  s=take(s,cutter('configure-pilot'));
  s=take(s,cutter('launch'));
  return s;
}
const command=(s,cmd)=>take(s,cutter(cmd));
const tune=(s,cmd,dir)=>take(s,steering(cmd,dir));

test('R1E-C1 must be opted into while prepared and keeps R1E-B old saves readable',()=>{
  let s=ready();
  assert.equal(info(s).pilot,undefined);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('pilot-scan'),context).accepted,false);
  s=take(s,cutter('configure-pilot'));
  assert.equal(info(s).pilot.version,1);
  assert.equal(info(s).phase,'prepared');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('configure-pilot'),context).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('fly-leg'),context).accepted,false);
  let legacy=ready();
  for(const cmd of ['launch','fly-leg','recall','home-leg'])legacy=command(legacy,cmd);
  const imported=saves.parseSaveImport(saves.exportSave(rescueCampaignCheckpointR1E(owned,legacy)));
  assert.ok(imported.save,imported.failure);
  assert.equal(info(imported.save.spaceRoutesV159).pilot,undefined);
  assert.equal(info(imported.save.spaceRoutesV159).phase,'closed-no-extraction');
});

test('R1E-C1 manual arrival and home are two physical-tactical trajectories, never extraction',()=>{
  let s=launch();
  s=command(s,'pilot-scan');
  s=tune(s,'pilot-steer',1);
  s=tune(s,'pilot-throttle',1);
  s=command(s,'pilot-burn');
  assert.equal(info(s).legsFromBase,1);
  assert.equal(info(s).pilot.integrityPercent,100,'lane 1 avoids known hazard');
  assert.equal(info(s).fuelRemaining,3);
  assert.equal(info(s).phase,'outbound','no automatic arrival while under thrust');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('pilot-hold'),context).accepted,false);
  s=tune(s,'pilot-throttle',-1);
  s=tune(s,'pilot-steer',-1);
  s=command(s,'pilot-hold');
  assert.equal(info(s).phase,'on-station');
  assert.equal(info(s).pilot.throttle,0);
  assert.deepEqual(s.arrivals,[]);
  assert.equal(s.trip.manifest.shipId,ship.shipId);
  s=command(s,'recall');
  assert.equal(info(s).phase,'inbound');
  s=tune(s,'pilot-steer',1);
  s=tune(s,'pilot-throttle',1);
  s=command(s,'pilot-burn');
  assert.equal(info(s).legsFromBase,0);
  assert.equal(info(s).fuelRemaining,2);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('pilot-dock'),context).accepted,false);
  s=tune(s,'pilot-throttle',-1);
  s=tune(s,'pilot-steer',-1);
  s=command(s,'pilot-dock');
  assert.equal(info(s).phase,'closed-no-extraction');
  assert.equal(info(s).pilot.integrityPercent,100);
  assert.equal(info(s).pilot.impacts,0);
  assert.equal(s.trip.distressR1C.hullInstanceId,ship.instanceId);
  assert.equal(s.currentSystemId,'system-oseris');
  assert.equal(s.arrivals.length,0);
  assert.equal(s.retreatLogV1?.length??0,0);
});

test('R1E-C1 collision damages only rescue cutter and survives re-import/replay',()=>{
  let s=launch();
  s=tune(s,'pilot-throttle',1);
  s=command(s,'pilot-burn');
  assert.equal(info(s).pilot.impacts,1);
  assert.equal(info(s).pilot.integrityPercent,75);
  assert.equal(s.hullConditionsR1C[0].integrityPercent,0,'personal hull is unchanged');
  const copy=structuredClone(s);
  assert.deepEqual(info(copy),info(s));
  assert.equal(routes.inspectSpaceRoutesV159(copy,owner).status,'valid');
  const saved=rescueCampaignCheckpointR1E(owned,s);
  const loaded=saves.parseSaveImport(saves.exportSave(saved));
  assert.ok(loaded.save,loaded.failure);
  assert.deepEqual(info(loaded.save.spaceRoutesV159),info(s));
  assert.equal(loaded.save.profile.clanMarks,owned.profile.clanMarks-sortie.RESCUE_SORTIE_PRICE_R1EB);
  assert.equal(loaded.save.spaceRoutesV159.hullConditionsR1C[0].integrityPercent,0);
  const reloaded=saves.parseSaveImport(saves.exportSave(loaded.save));
  assert.ok(reloaded.save,reloaded.failure);
  assert.equal(reloaded.save.profile.clanMarks,loaded.save.profile.clanMarks,'replay must not debit the fee twice');
  assert.deepEqual(info(reloaded.save.spaceRoutesV159),info(s));
  const withoutRecruit=structuredClone(saved);
  withoutRecruit.clanShipOperations.recruitedNpcIds=
    withoutRecruit.clanShipOperations.recruitedNpcIds.filter(id=>id!=='star-watch');
  assert.throws(()=>saves.exportSave(withoutRecruit),/invalid campaign save/);
  assert.equal(saves.parseSaveImport(JSON.stringify(withoutRecruit)).failure,'invalid-save',
    'the same receipt must fail when its historical crew is absent');
});

test('R1E-C1 overburn at 2 throttle must fail without fuel loss or hidden movement',()=>{
  let s=launch();
  s=tune(s,'pilot-throttle',1);
  s=tune(s,'pilot-throttle',1);
  const before=structuredClone(s);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('pilot-burn'),context).accepted,false);
  assert.deepEqual(s,before);
  s=tune(s,'pilot-throttle',-1);
  s=command(s,'pilot-burn');
  assert.equal(info(s).legsFromBase,1);
  assert.equal(info(s).fuelRemaining,3);
});

test('R1E-C1 cannot turn 180 degrees under thrust and cannot dock while still moving',()=>{
  let s=launch();
  s=tune(s,'pilot-throttle',1);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('recall'),context).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('pilot-hold'),context).accepted,false);
  s=tune(s,'pilot-throttle',-1);
  s=command(s,'recall');
  assert.equal(info(s).phase,'closed-no-extraction','abort at departure has no invented return leg');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('pilot-dock'),context).accepted,false);
});

test('R1E-C1 rejects the legacy movement shortcuts after cockpit activation',()=>{
  let s=launch();
  assert.equal(routes.actSpaceRoutesV159(s,cutter('fly-leg'),context).accepted,false);
  s=command(s,'recall');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('home-leg'),context).accepted,false);
});

test('R1E-C1 invalid headings, invisible scans and unsupported orders reject deterministically',()=>{
  let s=launch();
  assert.equal(routes.actSpaceRoutesV159(s,steering('pilot-steer',7),context).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('pilot-hold'),context).accepted,false);
  s=command(s,'pilot-scan');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('pilot-scan'),context).accepted,false);
  assert.ok(pilot.rescuePilotHazardR1EC({
    ownerCreatedAt:owner,tripId:s.trip.tripId,routeId:s.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:s.trip.distressR1C.atLeg,
    sourceSystemId:s.trip.fromSystemId,
  },1).leg>=1);
});

test('R1E-C1 forged command journal fails validation, not just UI preview',()=>{
  let s=launch();
  for(const forged of [
    {kind:'pilot-burn'}, // burn at zero throttle
    {kind:'pilot-steer',direction:5},
    {kind:'pilot-hold'},
    {kind:'pilot-dock'},
    {kind:'home-leg'},
    {kind:'configure-pilot'},
    {kind:'pilot-throttle',direction:-1},
  ]){
    const tampered=structuredClone(s);
    tampered.rescueSortieLogR1EB[0].orders.push(forged);
    assert.equal(routes.inspectSpaceRoutesV159(tampered,owner).status,'invalid-save',
      JSON.stringify(forged));
  }
});

test('R1E-C1 navigation is not a timeline advance, rescue or extra player ship',()=>{
  let s=launch();
  s=tune(s,'pilot-throttle',1);
  s=command(s,'pilot-burn');
  assert.equal(s.trip.tripId,'voyage-v159-1');
  assert.equal(s.trip.legsDone,0);
  assert.equal(s.arrivals.length,0);
  assert.equal(s.location.kind,'route');
  assert.equal(s.hullConditionsR1C[0].hullInstanceId,ship.instanceId);
  assert.equal(s.rescueSortieLogR1EB.length,1);
  const checkpoint=rescueCampaignCheckpointR1E(owned,s);
  const imported=saves.parseSaveImport(saves.exportSave(checkpoint));
  assert.ok(imported.save,imported.failure);
  assert.deepEqual(imported.save.shipAcquisitionV89,owned.shipAcquisitionV89);
  assert.equal(imported.save.profile.playTimeSeconds,owned.profile.playTimeSeconds);
  assert.deepEqual(imported.save.missionProgress,owned.missionProgress);
  assert.equal(imported.save.spaceRoutesV159.trip.tripId,s.trip.tripId);
});
