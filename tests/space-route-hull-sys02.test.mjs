import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const qa = homeworldSceneSsrV78();
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const hull = qa.load('app/game/systems/spaceRouteHullR1C.ts');
const battle = qa.load('app/game/systems/spaceRouteIncidentBattleV1.ts');
const engine = qa.load('app/game/systems/clanShipSpaceBattleV1.ts');
const saves = qa.load('app/game/save.ts');
const catalogue = qa.load('app/game/shipCatalogue.ts');
const owner = '2026-12-08T10:00:00.000Z';
const save = saves.defaultSave(owner);
save.profile.honor = 250; save.profile.rankId = 'blooded';
const owned = playShipAcquisitionV161(qa, save);
const physical = routes.spacePersonalShipV159(owned);
assert.equal(physical.owned,true);
assert.ok(physical.instanceId);
const ctx = { ownerCreatedAt:owner, ship:physical };

function atCombatIncident(fromSequence=1) {
  for (let sequence=fromSequence;sequence<=170;sequence++) {
    for (const entry of routes.SPACE_ROUTES_V159) {
      const drawn=routes.drawSpaceIncidentV159(routes.spaceTripIdV159(sequence),entry.id);
      if (!drawn || !battle.spaceRouteIncidentBattleProfileV1(drawn.incidentId)) continue;
      const [fromSystemId,toSystemId]=entry.systems;
      const result={
        version:1,ownerCreatedAt:owner,tripSequence:sequence,
        location:{kind:'route',routeId:entry.id,fromSystemId,toSystemId},
        currentSystemId:fromSystemId,
        trip:{tripId:routes.spaceTripIdV159(sequence),routeId:entry.id,fromSystemId,toSystemId,
          manifest:{shipId:physical.shipId},legsTotal:entry.legs,legsDone:drawn.atLeg,
          incident:{...drawn,option:null}},
        incidentLog:[],arrivals:[],
      };
      if (routes.inspectSpaceRoutesV159(result,owner).status==='valid') return result;
    }
  }
  throw Error('A combat incident must exist in the existing authored route pools.');
}
function act(raw, action, context=ctx) {
  const result=routes.actSpaceRoutesV159(raw,action,context);
  assert.equal(result.accepted,true,result.message);
  assert.equal(routes.inspectSpaceRoutesV159(result.state,owner).status,'valid');
  return result.state;
}
function settleAtHull(integrityPercent,raw=atCombatIncident()) {
  const pilot=battle.pendingSpaceRouteIncidentPilotV1(raw,physical);
  assert.ok(pilot);
  const report=battle.spaceRouteIncidentBattleReportV1(
    {outcome:'victory',dishonour:0,hullLeft:integrityPercent},null,{observeHull:true});
  assert.equal(report.hullLeft,integrityPercent);
  const committed=battle.resolveSpaceRouteIncidentBattleV1(raw,
    {incidentId:pilot.incidentId,tripId:pilot.tripId,report},ctx);
  assert.equal(committed.accepted,true,committed.message);
  assert.equal(routes.inspectSpaceRoutesV159(committed.state,owner).status,'valid');
  return committed.state;
}
const currentHull=state=>routes.spaceHullForPersonalShipV159(state,physical);

test('SYS-02 R1C — initial hull is the actual acquired V161 instance and other saves cannot borrow it',()=>{
  const state=settleAtHull(31);
  const damage=currentHull(state);
  assert.equal(damage.ownerCreatedAt,owner);
  assert.equal(damage.hullInstanceId,physical.instanceId);
  assert.equal(damage.shipId,physical.shipId);
  assert.equal(damage.integrityPercent,31);
  assert.equal(damage.lastBattleIncidentId,state.trip.incident.incidentId);
  assert.equal(hull.routeHullStatusR1C(31),'restricted');
  assert.equal(routes.spaceHullForPersonalShipV159(state,
    {...physical,instanceId:'other-instance'}),null);
  const old=routes.createSpaceRoutesV159(owner);
  assert.equal(Object.hasOwn(old,'hullConditionsR1C'),false);
  assert.equal(routes.inspectSpaceRoutesV159(old,owner).status,'valid');
});

test('SYS-02 R1C — real-time battle starts on the last saved hull, not regenerated at 100%',()=>{
  const state=settleAtHull(31);
  const pilot=battle.pendingSpaceRouteIncidentPilotV1(state,physical);
  assert.equal(pilot,null,'finished incident may not be fought again');
  const next=engine.createSpaceBattleStateV1(7,{initialHullPercent:currentHull(state).integrityPercent});
  const old=engine.createSpaceBattleStateV1(7);
  assert.equal(next.player.hull,engine.SPACE_BATTLE_CONFIG_V1.player.hull*0.31);
  assert.equal(old.player.hull,engine.SPACE_BATTLE_CONFIG_V1.player.hull);
  assert.throws(()=>engine.createSpaceBattleStateV1(7,{initialHullPercent:101}),/invalide/);
  assert.throws(()=>engine.createSpaceBattleStateV1(7,{initialHullPercent:-1}),/invalide/);
  assert.equal(engine.spaceBattleResultV1({...next,outcome:'defeat'}).hullLeft,31);
  const component=readFileSync('app/game/ClanShipSpaceBattleV1.tsx','utf8');
  const handoff=readFileSync('app/game/SpaceRouteIncidentBattleHandoffV1.tsx','utf8');
  const client=readFileSync('app/game/GameClient.tsx','utf8');
  assert.match(component,/createSpaceBattleStateV1\(seed, \{ initialHullPercent \}\)/);
  assert.match(handoff,/observeHull: true/);
  assert.match(client,/initialHullPercent=\{spaceHullForPersonalShipV159/);
});

test('SYS-02 R1C — diagnostic and provisional stabilization allow cautious navigation, never heal',()=>{
  let state=settleAtHull(31);
  const before=structuredClone(state);
  const denied=routes.actSpaceRoutesV159(state,{kind:'advance'},ctx);
  assert.equal(denied.accepted,false);
  assert.match(denied.message,/diagnostic/i);
  assert.deepEqual(state,before,'rejection must not mutate saved state');
  assert.equal(routes.actSpaceRoutesV159(state,{kind:'hull-stabilize'},ctx).accepted,false);
  state=act(state,{kind:'hull-diagnose'});
  assert.equal(currentHull(state).diagnosed,true);
  assert.equal(currentHull(state).integrityPercent,31);
  state=act(state,{kind:'hull-stabilize'});
  assert.equal(currentHull(state).stabilized,true);
  assert.equal(currentHull(state).integrityPercent,31);
  assert.equal(routes.actSpaceRoutesV159(state,{kind:'hull-stabilize'},ctx).accepted,false);
  state=act(state,{kind:'advance'});
  assert.equal(currentHull(state).integrityPercent,31);
});

test('SYS-02 R1C — return pilot is throttled when hull is damaged and stays damaged after re-berth',()=>{
  let state=settleAtHull(31);
  state=act(state,{kind:'hull-diagnose'});
  state=act(state,{kind:'hull-stabilize'});
  state=act(state,{kind:'begin-return'});
  const legs=state.trip.returnV1.startedFromLeg;
  for(let i=0;i<legs;i++){
    while(state.trip.returnV1.lateral!==0)
      state=act(state,{kind:'return-steer',direction:state.trip.returnV1.lateral>0?-1:1});
    state=act(state,{kind:'return-align'});
    state=act(state,{kind:'return-throttle',direction:1});
    assert.equal(routes.actSpaceRoutesV159(state,{kind:'return-throttle',direction:1},ctx).accepted,false,
      'restricted hull cannot reach unsafe two-cran thrust');
    state=act(state,{kind:'return-burn'});
  }
  assert.equal(state.trip.returnV1.phase,'brake');
  state=act(state,{kind:'return-throttle',direction:-1});
  state=act(state,{kind:'return-dock'});
  assert.equal(state.trip,null);
  assert.equal(state.retreatLogV1.length,1);
  assert.equal(state.arrivals.length,0);
  assert.equal(currentHull(state).integrityPercent,31);
});

test('SYS-02 R1C — new battle observations can only reduce health, never reset it',()=>{
  const record={
    ownerCreatedAt:owner,hullInstanceId:physical.instanceId,shipId:physical.shipId,
    tripId:'voyage-v159-1',incidentId:'SPACE-E05',hullLeft:50,
  };
  const first=hull.recordSpaceRouteBattleHullR1C(undefined,record);
  assert.equal(first[0].integrityPercent,50);
  assert.equal(hull.recordSpaceRouteBattleHullR1C(first,record),null,'same evidence cannot replay');
  const higher=hull.recordSpaceRouteBattleHullR1C(first,{...record,tripId:'voyage-v159-2',hullLeft:99});
  assert.deepEqual(higher,first,'a later battle with no hull hit must not repair or undo stabilization');
  const worse=hull.recordSpaceRouteBattleHullR1C(higher,{...record,tripId:'voyage-v159-3',hullLeft:9});
  assert.equal(worse[0].integrityPercent,9);
  assert.equal(hull.routeHullStatusR1C(worse[0].integrityPercent),'critical');
  assert.equal(hull.recordSpaceRouteBattleHullR1C(first,{...record,hullLeft:NaN}),null);
  assert.equal(hull.recordSpaceRouteBattleHullR1C(first,{...record,shipId:'missing-hull'}),null);
});

test('SYS-02 R1C — observed battle report opt-in never changes legacy sourced-choice reports',()=>{
  const old=battle.spaceRouteIncidentBattleReportV1({outcome:'retreat',dishonour:0,hullLeft:10});
  assert.deepEqual(old,{outcome:'retreat',dishonour:0,via:'battle'});
  const newReport=battle.spaceRouteIncidentBattleReportV1({outcome:'retreat',dishonour:0,hullLeft:10},
    null,{observeHull:true});
  assert.deepEqual(newReport,{outcome:'retreat',dishonour:0,via:'battle',hullLeft:10});
  assert.equal(battle.spaceRouteIncidentBattleReportV1({outcome:'victory',dishonour:0,hullLeft:-1},
    null,{observeHull:true}),null);
  const raw=atCombatIncident();
  const pilot=battle.pendingSpaceRouteIncidentPilotV1(raw,physical);
  assert.equal(battle.resolveSpaceRouteIncidentBattleV1(raw,
    {tripId:pilot.tripId,incidentId:pilot.incidentId,
      report:{outcome:'victory',dishonour:0,via:'battle',hullLeft:101}},ctx).accepted,false);
});

test('SYS-02 R1C — saved, imported hull remains damaged and refuses forged records',()=>{
  const state=settleAtHull(31);
  const exported=saves.parseSaveImport(saves.exportSave({...owned,spaceRoutesV159:state}));
  assert.ok(exported.save,exported.failure);
  assert.equal(currentHull(exported.save.spaceRoutesV159).integrityPercent,31);
  const altered=[x=>{x.hullConditionsR1C[0].integrityPercent=101;},
    x=>{x.hullConditionsR1C[0].hullInstanceId='other';x.hullConditionsR1C[0].version=2;},
    x=>{x.hullConditionsR1C[0].stabilized=true;},
    x=>{x.hullConditionsR1C.push({...x.hullConditionsR1C[0]});},
    x=>{x.hullConditionsR1C[0].ownerCreatedAt='foreign';}];
  for(const breakState of altered){
    const changed=structuredClone(state);breakState(changed);
    assert.equal(routes.inspectSpaceRoutesV159(changed,owner).status,'invalid-save');
    assert.equal(saves.parseSaveImport(JSON.stringify({...owned,spaceRoutesV159:changed})).failure,'invalid-save');
  }
});

test('SYS-02 R1C — critical hull can send an SOS without receiving a fictitious rescue',()=>{
  let state=settleAtHull(9);
  state=act(state,{kind:'send-distress'});
  assert.ok(state.trip.distressR1C);
  assert.equal(state.trip.distressR1C.hullInstanceId,physical.instanceId);
  assert.equal(state.distressLogR1C.length,1);
  assert.equal(state.distressLogR1C[0].status,'sent-unacknowledged');
  assert.equal(state.arrivals.length,0);
  assert.equal(routes.actSpaceRoutesV159(state,{kind:'send-distress'},ctx).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(state,{kind:'advance'},ctx).accepted,false);
  state=act(state,{kind:'hull-diagnose'});
  state=act(state,{kind:'hull-stabilize'});
  state=act(state,{kind:'advance'});
  assert.ok(state.trip?.distressR1C,'beacon remains anchored to the earlier leg');
  assert.equal(routes.inspectSpaceRoutesV159(state,owner).status,'valid');
  const html=qa.render('app/game/SpaceRoutesPanelV159.tsx',{
    ownerCreatedAt:owner,state,ship:physical,
    onAction:()=>({accepted:false,changed:false,state,message:''}),
  });
  assert.match(html,/data-space-hull-r1c="critical"/);
  assert.match(html,/Balise de détresse émise/);
  // A return is not a fake rescue: the signal's origin remains in the journal
  // even when the ship later reaches a system under its own power.
  state=act(state,{kind:'begin-return'});
  while(state.trip?.returnV1) {
    if(state.trip.returnV1.phase==='align'){
      while(state.trip.returnV1.lateral!==0)
        state=act(state,{kind:'return-steer',direction:state.trip.returnV1.lateral>0?-1:1});
      state=act(state,{kind:'return-align'});
    } else if(state.trip.returnV1.phase==='burn'){
      state=act(state,{kind:'return-throttle',direction:1});
      state=act(state,{kind:'return-burn'});
    } else {
      state=act(state,{kind:'return-throttle',direction:-1});
      state=act(state,{kind:'return-dock'});
    }
  }
  assert.equal(state.trip,null);
  assert.equal(state.distressLogR1C.length,1);
  const docked=qa.render('app/game/SpaceRoutesPanelV159.tsx',{
    ownerCreatedAt:owner,state,ship:physical,
    onAction:()=>({accepted:false,changed:false,state,message:''}),
  });
  assert.match(docked,/data-space-last-distress-r1c/);
  const duplicate=structuredClone(state);
  duplicate.distressLogR1C.push(duplicate.distressLogR1C[0]);
  assert.equal(routes.inspectSpaceRoutesV159(duplicate,owner).status,'invalid-save');
});

test('SYS-02 R1C — destroyed hull refuses propulsion and keeps a call for future rescue',()=>{
  let state=settleAtHull(0);
  assert.equal(hull.routeHullStatusR1C(currentHull(state).integrityPercent),'disabled');
  assert.equal(routes.actSpaceRoutesV159(state,{kind:'advance'},ctx).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(state,{kind:'begin-return'},ctx).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(state,{kind:'hull-diagnose'},ctx).accepted,false);
  state=act(state,{kind:'send-distress'});
  assert.ok(state.trip.distressR1C);
  assert.equal(state.currentSystemId,state.trip.fromSystemId);
  assert.equal(state.location.kind,'route');
});

test('SYS-02 R1C — UI shows real damage and controls but no completed repairs or rescue',()=>{
  const state=settleAtHull(28);
  const html=qa.render('app/game/SpaceRoutesPanelV159.tsx',{
    ownerCreatedAt:owner,state,ship:physical,
    onAction:()=>({accepted:false,changed:false,state,message:''}),
  });
  assert.match(html,/data-space-hull-r1c="restricted"/);
  assert.match(html,/Intégrité réellement constatée au combat/);
  assert.match(html,/Diagnostiquer les avaries/);
  assert.doesNotMatch(html,/Balise de détresse émise/);
  assert.doesNotMatch(html,/Réparation effectuée/);
});
