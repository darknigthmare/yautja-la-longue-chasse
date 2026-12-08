import assert from "node:assert/strict";
import test from "node:test";
import { earthExtractionClock } from "../app/game/systems/earthExtractionWindows.ts";
import { okavangoAdmissionV171, qa, SHIP, saves } from "./helpers/earth-okavango-fixture-v171.mjs";

const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const { save } = okavangoAdmissionV171();
const access = earth.earthOkavangoAccessV171(save, SHIP);
function expedition(timed) {
  let state = null;
  const step = order => {
    const result = earth.commitEarthOkavangoV171(state, order, access);
    assert.ok(result.accepted, JSON.stringify(order));
    state = result.state;
    return result.view;
  };
  step({ kind: "choose-zone", zone: "papyrus" }); step({ kind: timed ? "window-insert" : "insert" });
  const walk = (direction, n) => { for (let i = 0; i < n; i++) step({ kind: "move", direction }); };
  const survey = () => {
    walk("east", 4); step({ kind: "analyse" }); step({ kind: "scan" });
    walk("east", 4); step({ kind: "scan" }); walk("north", 1); walk("west", 3);
    step({ kind: "scan" }); walk("west", 5); walk("south", 1);
  };
  return { step, survey, state: () => state, deny: order => assert.equal(earth.commitEarthOkavangoV171(state, order, access).accepted, false) };
}

test("each zone opens three exact three-minute windows with ten-minute starts and independent waiting costs", () => {
  for (const [zone, first] of [["papyrus",1200],["bank",1800]]) {
    for (const [i, cost] of [[0,0],[1,2],[2,6]]) {
      const start = first + i * 600;
      assert.equal(earthExtractionClock(zone,start - 1).current,-1);
      assert.equal(earthExtractionClock(zone,start).remaining,180);
      assert.equal(earthExtractionClock(zone,start + 179).current,i);
      assert.equal(earthExtractionClock(zone,start + 180).current,-1);
      assert.equal(earthExtractionClock(zone,start).indexCost,cost);
    }
  }
});

test("the original Okavango survey catches a real pass at the deposit, waiting costs are credited once and old journals retain immediate pickup", () => {
  const trip = expedition(true);
  trip.deny({kind:"window-wait"});
  trip.survey();
  trip.deny({kind:"extract"});
  for (const [start, cost] of [[1200,0],[1800,2],[2400,6]]) {
    const v = trip.step({kind:"window-wait"});
    assert.equal(v.extractionSeconds,start); assert.equal(v.field.indice,cost);
    assert.equal(earth.earthOkavangoCanExtractV171(v),true);
    assert.equal(trip.step({kind:"window-tick"}).field.indice,cost);
  }
  trip.deny({kind:"window-wait"});
  const restored=saves.parseSaveImport(saves.exportSave({...save,earthV171:trip.state()}));
  assert.equal(restored.failure,null);
  assert.equal(earth.inspectEarthOkavangoV171(restored.save.earthV171,save.createdAt).view.extractionSeconds,2415);
  assert.equal(trip.step({kind:"extract"}).phase,"returned");
  trip.deny({kind:"window-tick"});
  const legacy=expedition(false); legacy.survey(); legacy.deny({kind:"window-tick"});
  assert.equal(legacy.step({kind:"extract"}).phase,"returned");
});

test("emergency pickup interrupts a timed sortie anywhere and its persisted honor cost is charged once", () => {
  const trip=expedition(true);
  trip.step({kind:"move",direction:"east"});
  const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
  const before=saves.writeSaveWithStatus({...save,earthV171:trip.state()},storage);
  assert.ok(before.persisted,before.failure);
  const reset=trip.step({kind:"window-emergency"});
  assert.equal(reset.phase,"registry");assert.equal(reset.emergencyReturns,1);assert.deepEqual(reset.traces,[]);
  assert.deepEqual(earth.earthPriorSurveyIds(reset),[]);
  trip.deny({kind:"window-emergency"});
  const paid=saves.writeSaveWithStatus({...before.save,earthV171:trip.state()},storage);
  assert.ok(paid.persisted,paid.failure);
  assert.equal(paid.save.profile.honor,Math.max(0,before.save.profile.honor-50));
  assert.equal(saves.writeSaveWithStatus(paid.save,storage).save.profile.honor,paid.save.profile.honor);
});
