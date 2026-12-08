import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const fleet=qa.load("app/game/systems/spaceFleetInterceptionV14.ts");
const patrol=qa.load("app/game/systems/spaceTrafficPatrolV3.ts");
const traffic=qa.load("app/game/systems/interstellarTrafficV2.ts");
const registry=qa.load("app/game/galaxyRegistry.ts");
const owner="2026-12-07T08:30:00.000Z";
const context={systemId:"system-oseris",campaignOwner:owner,confirmedYear:null};
const chosen=traffic.interstellarTrafficForV2(context)[0];
assert(chosen);
const position=tick=>patrol.patrolContactPositionV3(chosen,tick);
const action=(kind,tick)=>({
  kind,systemId:context.systemId,contactId:chosen.id,
  flightHull:"classic-predator-spaceship",position:position(tick),aspect:16/9,
});
const commit=(journal,act)=>{
  const result=patrol.actSpaceTrafficPatrolV3(journal,act,owner,null);
  assert(result.accepted,result.message);
  return result.journal;
};
const observed=()=>{
  const known=commit([],action("traffic-identify",0));
  const moved=commit(known,{kind:"traffic-watch",systemId:context.systemId,
    flightHull:"classic-predator-spaceship"});
  return commit(moved,action("traffic-shadow",1));
};

test("prediction is unavailable until a genuine sequential shadow observation is saved",()=>{
  assert.deepEqual(fleet.auditSpaceFleetInterceptionV14(),[]);
  const original=fleet.spaceFleetInterceptV14(context,[],position(0),16/9,chosen.id);
  assert(original);
  assert.equal(original.status,"unidentified");
  assert.equal(original.intercept,null);
  assert.equal(original.canPlotIntercept,false);
  const known=commit([],action("traffic-identify",0));
  const before=fleet.spaceFleetInterceptV14(context,known,position(0),16/9,chosen.id);
  assert.equal(before.status,"identified");
  assert.equal(before.intercept,null);
  assert.equal(before.stepsRecorded,0);
  assert.equal(patrol.readSpaceTrafficJournalV3(known,owner)?.length,1);
});

test("interception targets the actual NEXT patrol tick, never a fictional instant boarding",()=>{
  const journal=observed();
  const report=patrol.trafficWatchForV3(journal,context.systemId,null).reports[0];
  assert.equal(report.tracks,1);
  const predicted=fleet.spaceFleetInterceptV14(context,journal,position(1),16/9,chosen.id);
  assert.equal(predicted.status,"tracking");
  assert.equal(predicted.stepsRecorded,1);
  assert.equal(predicted.stepsRequired,patrol.SPACE_TRAFFIC_SHADOW_STEPS_V3);
  assert.equal(predicted.nextWatchTick,2);
  assert.equal(predicted.canPlotIntercept,true);
  assert.deepEqual(predicted.current,position(1));
  assert.deepEqual(predicted.intercept,position(2));
  assert(predicted.distanceToContact<.01);
  assert(predicted.distanceToIntercept>=0);
  assert(Number.isInteger(predicted.headingDegrees)&&predicted.headingDegrees>=0);
  assert.equal("boarding" in predicted,false);
  assert.equal("shipOwned" in predicted,false);
});

test("three physically observed shadow ticks produce a charted course preserved by the V3 save reader",()=>{
  let journal=observed();
  for(let tick=2;tick<=3;tick++){
    journal=commit(journal,{kind:"traffic-watch",systemId:context.systemId,
      flightHull:"classic-predator-spaceship"});
    journal=commit(journal,action("traffic-shadow",tick));
  }
  assert.deepEqual(patrol.readSpaceTrafficJournalV3(journal,owner),journal);
  const projection=fleet.spaceFleetInterceptV14(context,journal,position(3),16/9,chosen.id);
  assert.equal(projection.status,"course-charted");
  assert.equal(projection.stepsRecorded,3);
  assert.equal(projection.canShadowNow,false);
  assert(projection.canPlotIntercept);
  assert.equal(projection.nextWatchTick,4);
  assert.deepEqual(projection.intercept,position(4));
  const denied=patrol.actSpaceTrafficPatrolV3(journal,action("traffic-shadow",3),owner,null);
  assert.equal(denied.accepted,false,"fourth shadow would fabricate a new report");
});

test("only registered worlds and real contact IDs can generate a radar intercept",()=>{
  assert.equal(fleet.spaceFleetInterceptV14({...context,systemId:"fake"},[],position(0),16/9,chosen.id),null);
  assert.equal(fleet.spaceFleetInterceptV14(context,[],position(0),16/9,"fake"),null);
  assert.equal(fleet.spaceFleetInterceptV14({...context,campaignOwner:""},[],position(0),16/9,chosen.id),null);
  assert.equal(fleet.spaceFleetInterceptV14(context,[],{x:NaN,y:0},16/9,chosen.id),null);
  assert.equal(fleet.spaceFleetInterceptV14(context,[],position(0),0,chosen.id),null);
  for(const system of registry.GALAXY_SYSTEM_REGISTRY){
    const c={...context,systemId:system.id,confirmedYear:null};
    const contacts=traffic.interstellarTrafficForV2(c);
    for(const entry of contacts){
      const projection=fleet.spaceFleetInterceptV14(c,[],{x:50,y:50},16/9,entry.id);
      assert(projection,entry.id);
      assert.equal(projection.canPlotIntercept,false);
      assert(projection.nearbyEchoes>=0);
      assert(projection.caution.length>=20);
    }
  }
});

test("human/USCM sightings retain explicit chronology and never create unconditional combat rights",()=>{
  let military=0,humans=0;
  for(const system of registry.GALAXY_SYSTEM_REGISTRY){
    const contextYear={...context,systemId:system.id,confirmedYear:2204};
    const contacts=traffic.interstellarTrafficForV2(contextYear);
    for(const entry of contacts.filter(x=>x.faction==="uscm"||x.faction==="human-civilian")){
      const forecast=fleet.spaceFleetInterceptV14(contextYear,[],{x:50,y:50},16/9,entry.id);
      assert(forecast);
      assert.equal(forecast.canPlotIntercept,false);
      assert(/Aucune|uniquement|sans droit/.test(forecast.caution));
      if(entry.faction==="uscm")military++;else humans++;
    }
  }
  assert(military>0&&humans>0);
  const unknown=traffic.interstellarTrafficForV2(context);
  assert(!unknown.some(x=>x.faction==="human-civilian"||x.faction==="uscm"));
});

test("V14 UI routes the pilot to the real next watch location; no new contact or player ownership is minted",()=>{
  const map=fs.readFileSync("app/game/GalaxyMapPanel.tsx","utf8");
  const model=fs.readFileSync("app/game/systems/spaceFleetInterceptionV14.ts","utf8");
  const styles=fs.readFileSync("app/game/GalaxyStrategicV1.module.css","utf8");
  assert.match(map,/data-fleet-intercept-v14=/);
  assert.match(map,/data-plot-intercept-v14=/);
  assert.match(map,/data-predicted-fleet-position-v14=/);
  assert.match(map,/spaceFleetInterceptV14/);
  assert.match(map,/traceFlightTarget\("intercept-"\+fleetPredictionV14.id/);
  assert.match(map,/galaxyFlightPointFromMapPosition\(intercept,stageAspectRef\.current\)/);
  assert.match(styles,/\.interceptGhost/);
  assert.match(model,/SPACE_TRAFFIC_SHADOW_STEPS_V3/);
  assert.doesNotMatch(model,/grantShip|awardCredits|resolveSpaceTravelContactV1|actSpaceRoutesV159/);
});
