import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const radar=qa.load("app/game/systems/galaxyOperationalRadarV4.ts");
const registry=qa.load("app/game/galaxyRegistry.ts");
const hunts=qa.load("app/game/systems/spaceHuntSitesV4.ts");
const signals=qa.load("app/game/systems/orbitalSignalsV175.ts");
const ports=qa.load("app/game/systems/spaceStationPortV6.ts");

const intel=(id,year=null,other={})=>radar.galaxyOperationalContactsV4({
  systemId:id,confirmedYear:year,...other,
});

test("radar plots only real stellar bodies or authored orbital signals, with source and bounded coordinates",()=>{
  assert.deepEqual(radar.auditGalaxyOperationalRadarV4(),[]);
  assert.deepEqual(intel("system-not-real"),[]);
  assert.deepEqual(intel(null),[]);
  for(const system of registry.GALAXY_SYSTEM_REGISTRY){
    const contacts=intel(system.id);
    assert.equal(new Set(contacts.map(item=>item.id)).size,contacts.length,system.id);
    const sig=signals.orbitalSignalsInV175(system.id);
    for(const entry of contacts){
      assert.equal(entry.systemId,system.id);
      if(entry.bodyId){
        const body=system.bodies.find(item=>item.id===entry.bodyId);
        assert(body,entry.id);
        assert.deepEqual(entry.position,body.position,entry.id);
      }else{
        assert.equal(entry.kind,"signal");
        assert(sig.some(item=>entry.id==="signal:"+item.id));
      }
      assert(entry.position.x>=0&&entry.position.x<=100);
      assert(entry.position.y>=0&&entry.position.y<=100);
      assert(entry.count>=1);
      assert(["space-hunt-v4","galaxy-registry","station-port-v6","orbital-signal-v175"].includes(entry.source));
    }
  }
});

test("real space hunt sites split physical prey from biomask archives rather than resurrecting skull owners",()=>{
  const all=registry.GALAXY_SYSTEM_REGISTRY.flatMap(system=>intel(system.id));
  const summary=radar.galaxyRadarSummaryV4(all);
  assert.equal(summary.hunts,hunts.SPACE_HUNT_SITES_V4.filter(site=>site.kind!=="memory").length);
  assert.equal(summary.archives,hunts.SPACE_HUNT_SITES_V4.filter(site=>site.kind==="memory").length);
  assert(summary.hunts>0&&summary.archives>0);
  assert(all.filter(item=>item.kind==="hunt").every(item=>item.threat!==null));
  assert(all.filter(item=>item.kind==="archive").every(item=>item.detail.includes("Simulations")));
  assert(all.filter(item=>item.kind==="archive").every(item=>item.title.includes("biomask")));
});

test("station port markers use REAL station registry and obey timeline without granting docking",()=>{
  const all=registry.GALAXY_SYSTEM_REGISTRY.flatMap(system=>intel(system.id));
  const actual=all.filter(item=>item.kind==="station");
  assert.equal(actual.length,ports.SPACE_STATION_PORTS_V6.length);
  for(const item of actual){
    const port=ports.stationPortSpecV6(item.bodyId);
    assert(port);
    assert.equal(item.count,port.rooms.length);
    assert.equal(item.source,"station-port-v6");
  }
  const stationId="station-acheron-orbital-city";
  const get=year=>intel("system-acheron",year).find(item=>item.id==="port:"+stationId);
  assert.equal(get(null).era,"unconfirmed");
  assert.equal(get(null).approachable,false);
  assert.equal(get(1800).era,"outside-era");
  assert.equal(get(1800).approachable,false);
  assert.equal(get(2204).era,"compatible");
  assert.equal(get(2204).approachable,true);
  const portContact=get(2204);
  assert(portContact.detail.includes("Relevé orbital"));
  const out=intel("system-vardos",2204).find(x=>x.id==="hunt:station-vardos-shipyard");
  assert(out&&out.threat!==null);
  const early=intel("system-vardos",1800).find(x=>x.id==="hunt:station-vardos-shipyard");
  assert(early);
  assert(["outside-era","no-era-rule"].includes(early.era),
    "a mixed cohort can still contain original non-human eras");
});

test("real reserve and protected security territories come from authored Kaail/Vardos bodies",()=>{
  const reserve=intel("system-kaail").filter(x=>x.kind==="reserve");
  assert.equal(reserve.length,4);
  assert.deepEqual(reserve.map(x=>x.bodyId).sort(),
    ["planet-kaail-prime","planet-kaail-rook","planet-kaail-mora","moon-kaail-watch"].sort());
  assert(intel("system-vardos").some(x=>x.kind==="security"));
  const src=fs.readFileSync("app/game/systems/galaxyOperationalRadarV4.ts","utf8");
  assert.match(src,/ClanWars V96 procedural worlds have NO canonical orbital/);
  assert.doesNotMatch(src,/WAR_PLANETS_V96/);
});

test("real scan receipts and station observations update dossier status, not mission ownership",()=>{
  const first=intel("system-kaail",2204);
  const identified=intel("system-kaail",2204,{
    surveyedBodyIds:["planet-kaail-prime"],
    stationRecon:[{stationId:"station-herd-sanctuary",shipId:"classic-predator-spaceship",
      stage:3,observations:[]}],
  });
  assert(first.some(x=>x.bodyId==="planet-kaail-prime"&&!x.surveyed));
  assert(identified.some(x=>x.bodyId==="planet-kaail-prime"&&x.surveyed));
  assert(identified.find(x=>x.id==="port:station-herd-sanctuary").detail.includes("3/3"));
  assert.equal(first.some(x=>x.kind==="station"&&x.approachable),true);
  assert.equal("marks" in identified[0],false);
});

test("live orbital signals point to their next actual observation, not a fictional random spawn",()=>{
  const system=registry.GALAXY_SYSTEM_REGISTRY.find(s=>signals.orbitalSignalsInV175(s.id).length>0);
  assert(system);
  const signal=signals.orbitalSignalsInV175(system.id)[0];
  const entry=intel(system.id).find(x=>x.id==="signal:"+signal.id);
  assert(entry);
  assert.deepEqual(entry.position,signal.steps[0].position);
  assert.equal(entry.source,"orbital-signal-v175");
  const receipt={signalId:signal.id,systemId:system.id,shipId:"classic-predator-spaceship",
    observations:[{order:signal.steps[0].order,position:signal.steps[0].position,aspect:16/9}]};
  const moved=intel(system.id,null,{orbitalReceipts:[receipt]});
  const next=moved.find(x=>x.id==="signal:"+signal.id);
  assert(next);
  assert.deepEqual(next.position,signal.steps[1].position);
});
