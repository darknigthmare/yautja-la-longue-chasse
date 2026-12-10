import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescueCampaignR1E,rescueCampaignCheckpointR1E} from './helpers/space-rescue-campaign-r1e.mjs';

const qa=homeworldSceneSsrV78();
const radio=qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const sortie=qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const docking=qa.load('app/game/systems/spaceRescueDockingR1ED.ts');
const hull=qa.load('app/game/systems/spaceRouteHullR1C.ts');
const saves=qa.load('app/game/save.ts');
const crew=qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const owner='2026-12-08T15:15:00.000Z';
const owned=createRescueCampaignR1E(qa,owner);
const ship=routes.spacePersonalShipV159(owned);
const proof=crew.spaceRescueCrewProofR1E(owned);
assert.ok(ship.owned&&ship.instanceId);
assert.ok(proof);
const context={ownerCreatedAt:owner,ship,clanMarks:owned.profile.clanMarks,rescueCrewProof:proof};
const cutter=command=>({kind:'rescue-sortie',command});
const directional=(command,direction)=>({kind:'rescue-sortie',command,direction});
const beacon=command=>({kind:'rescue-homing',command});
function take(raw,action) {
  const result=routes.actSpaceRoutesV159(raw,action,context);
  assert.equal(result.accepted,true,result.message);
  assert.equal(routes.inspectSpaceRoutesV159(result.state,owner).status,'valid');
  if(action.kind==='rescue-sortie'&&action.command==='reserve')
    assert.equal(result.clanMarksAfterRescueR1EB,context.clanMarks-sortie.RESCUE_SORTIE_PRICE_R1EB);
  return result.state;
}
function onStation(hold=true){
  let s=take(null,{kind:'engage',routeId:'route-oseris-nivalis'});
  const damage=hull.recordSpaceRouteBattleHullR1C(undefined,{
    ownerCreatedAt:owner,hullInstanceId:ship.instanceId,shipId:ship.shipId,
    tripId:s.trip.tripId,incidentId:'SPACE-E33',hullLeft:0});
  assert.ok(damage);
  s=take({...s,hullConditionsR1C:damage},{kind:'send-distress'});
  const origin={ownerCreatedAt:owner,tripId:s.trip.tripId,routeId:s.trip.routeId,
    hullInstanceId:ship.instanceId,atLeg:s.trip.distressR1C.atLeg,
    sourceSystemId:s.trip.fromSystemId};
  const aim=radio.rescueHomingTargetR1E(origin);
  for(let i=0;i<Math.abs(aim.bearing);i++)
    s=take(s,{kind:'rescue-homing',command:'turn',direction:aim.bearing<0?-1:1});
  for(let i=0;i<aim.band;i++)
    s=take(s,{kind:'rescue-homing',command:'band',direction:1});
  for(const cmd of ['scan','transmit','request-clan'])s=take(s,beacon(cmd));
  for(const cmd of ['reserve','configure-pilot','launch'])s=take(s,cutter(cmd));
  s=take(s,directional('pilot-steer',1));
  s=take(s,directional('pilot-throttle',1));
  s=take(s,cutter('pilot-burn'));
  s=take(s,directional('pilot-throttle',-1));
  s=take(s,directional('pilot-steer',-1));
  if(hold)s=take(s,cutter('pilot-hold'));
  return s;
}
function info(s) {
  const signal=s.distressLogR1C[0];
  const origin={ownerCreatedAt:owner,tripId:signal.tripId,routeId:signal.routeId,
    hullInstanceId:signal.hullInstanceId,atLeg:signal.atLeg,
    sourceSystemId:signal.originSystemId};
  return sortie.inspectRescueSortieR1EB(s.rescueSortieLogR1EB[0],origin,proof).readout;
}
const command=(s,cmd)=>take(s,cutter(cmd));

test('R1E-D1 docking cannot begin before a manually held 2D rescue craft',()=>{
  let s=onStation(false);
  assert.equal(info(s).phase,'outbound');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-start'),context).accepted,false);
  s=command(s,'pilot-hold');
  assert.equal(info(s).phase,'on-station');
  assert.equal(info(s).docking,undefined);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-approach'),context).accepted,false);
  s=command(s,'dock-start');
  assert.equal(info(s).docking.phase,'survey');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-start'),context).accepted,false);
});

test('R1E-D1 safe branch requires scan, exact alignment, two clamps, pressure and reclosure',()=>{
  let s=command(onStation(),'dock-start');
  assert.equal(info(s).docking.sealUnstable,false,'fixture intentionally uses stable procedural seal');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-approach'),context).accepted,false);
  s=command(s,'dock-scan');
  assert.equal(info(s).docking.targetLateral,-1);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-approach'),context).accepted,false);
  s=take(s,directional('dock-align',-1));
  const before=info(s).fuelRemaining;
  s=command(s,'dock-approach');
  assert.equal(info(s).docking.range,1);
  assert.equal(info(s).fuelRemaining,before-1);
  s=command(s,'dock-approach');
  assert.equal(info(s).docking.range,0);
  assert.equal(info(s).docking.phase,'contact');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-seal'),context).accepted,false);
  for(const cmd of ['dock-clamp-port','dock-clamp-starboard','dock-seal','dock-equalize','dock-open'])
    s=command(s,cmd);
  assert.equal(info(s).docking.phase,'open');
  const loaded=saves.parseSaveImport(saves.exportSave(rescueCampaignCheckpointR1E(owned,s)));
  assert.ok(loaded.save,loaded.failure);
  assert.deepEqual(info(loaded.save.spaceRoutesV159),info(s),'open-door state must survive full campaign import');
  s=loaded.save.spaceRoutesV159;
  assert.equal(routes.actSpaceRoutesV159(s,cutter('recall'),context).accepted,false,
    'do not silently depart with pressurized door open');
  assert.equal(s.arrivals.length,0);
  assert.equal(s.hullConditionsR1C[0].integrityPercent,0);
  for(const cmd of ['dock-close','dock-depressurize','dock-unseal',
    'dock-release-starboard','dock-release-port','dock-withdraw'])
    s=command(s,cmd);
  assert.equal(info(s).docking.phase,'clear');
  assert.equal(info(s).docking.portClamp,false);
  assert.equal(info(s).docking.starboardClamp,false);
  assert.equal(info(s).fuelRemaining,before-2);
  s=command(s,'recall');
  assert.equal(info(s).phase,'inbound');
  s=take(s,directional('pilot-throttle',1));
  s=command(s,'pilot-burn');
  s=take(s,directional('pilot-throttle',-1));
  s=command(s,'pilot-dock');
  assert.equal(info(s).phase,'closed-no-extraction');
  assert.equal(s.arrivals.length,0);
  assert.equal(s.trip.manifest.shipId,ship.shipId);
  assert.equal(s.rescueSortieLogR1EB.length,1);
  assert.equal(routes.inspectSpaceRoutesV159(structuredClone(s),owner).status,'valid');
});

test('R1E-D1 hull-leak prototype cannot equalize and must use safe disconnection',()=>{
  const leakOwner='2026-12-08T16:00:00.000Z';
  const leakCampaign=createRescueCampaignR1E(qa,leakOwner);
  const leakShip=routes.spacePersonalShipV159(leakCampaign);
  const origin={ownerCreatedAt:leakOwner,tripId:'voyage-v159-1',
    routeId:'route-oseris-nivalis',
    hullInstanceId:leakShip.instanceId,
    atLeg:0,sourceSystemId:'system-oseris'};
  let d=docking.initialRescueDockingR1ED(origin);
  assert.equal(d.sealUnstable,true);
  d=docking.stepRescueDockingR1ED(d,{kind:'dock-scan'},5).docking;
  d=docking.stepRescueDockingR1ED(d,{kind:'dock-approach'},5).docking;
  d=docking.stepRescueDockingR1ED(d,{kind:'dock-approach'},5).docking;
  for(const cmd of ['dock-clamp-port','dock-clamp-starboard','dock-seal'])
    d=docking.stepRescueDockingR1ED(d,{kind:cmd},5).docking;
  assert.equal(docking.stepRescueDockingR1ED(d,{kind:'dock-equalize'},5),null);
  for(const cmd of ['dock-unseal','dock-release-starboard','dock-release-port','dock-withdraw'])
    d=docking.stepRescueDockingR1ED(d,{kind:cmd},5).docking;
  assert.equal(d.phase,'clear');
});

test('R1E-D1 does not permit release of one clamp under pressure',()=>{
  let s=command(onStation(),'dock-start');
  s=command(s,'dock-scan');
  s=take(s,directional('dock-align',-1));
  s=command(s,'dock-approach');
  s=command(s,'dock-approach');
  s=command(s,'dock-clamp-port');
  s=command(s,'dock-clamp-starboard');
  s=command(s,'dock-seal');
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-release-port'),context).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-release-starboard'),context).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s,cutter('dock-withdraw'),context).accepted,false);
  s=command(s,'dock-unseal');
  s=command(s,'dock-release-starboard');
  s=command(s,'dock-release-port');
  s=command(s,'dock-withdraw');
  assert.equal(info(s).docking.phase,'clear');
});

test('R1E-D1 save replay rejects forged open doors or bypassed pressure even after reload',()=>{
  const s=command(onStation(),'dock-start');
  for(const forged of [
    {kind:'dock-open'}, {kind:'dock-equalize'}, {kind:'dock-withdraw'},
    {kind:'dock-align',direction:9},{kind:'dock-clamp-port'},
  ]) {
    const bad=structuredClone(s);
    bad.rescueSortieLogR1EB[0].orders.push(forged);
    assert.equal(routes.inspectSpaceRoutesV159(bad,owner).status,'invalid-save',
      JSON.stringify(forged));
  }
  assert.equal(routes.inspectSpaceRoutesV159(structuredClone(s),owner).status,'valid');
});

test('R1E-D1 opening a dock leaves ownership, campaign time, cargo and personal distress unchanged',()=>{
  let s=command(onStation(),'dock-start');
  const before=structuredClone(s);
  s=command(s,'dock-scan');
  s=take(s,directional('dock-align',-1));
  for(const cmd of ['dock-approach','dock-approach','dock-clamp-port',
    'dock-clamp-starboard','dock-seal','dock-equalize','dock-open'])s=command(s,cmd);
  const loaded=saves.parseSaveImport(saves.exportSave(rescueCampaignCheckpointR1E(owned,s)));
  assert.ok(loaded.save,loaded.failure);
  assert.deepEqual(loaded.save.shipAcquisitionV89,owned.shipAcquisitionV89);
  assert.deepEqual(loaded.save.missionProgress,owned.missionProgress);
  assert.equal(loaded.save.profile.playTimeSeconds,owned.profile.playTimeSeconds);
  assert.deepEqual(loaded.save.spaceRoutesV159.trip.manifest,before.trip.manifest);
  assert.deepEqual(loaded.save.spaceRoutesV159.trip.distressR1C,before.trip.distressR1C);
  assert.deepEqual(loaded.save.spaceRoutesV159.arrivals,before.arrivals);
  assert.deepEqual(loaded.save.spaceRoutesV159.hullConditionsR1C,before.hullConditionsR1C);
  assert.equal(sortie.RESCUE_CUTTER_R1EB.towCapacity,0);
});
