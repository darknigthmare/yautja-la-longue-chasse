import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: "export * from './app/game/systems/shipBoardingJournalV2'; export { spaceRouteV159 } from './app/game/systems/spaceRoutesV159';",
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
  loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const owner = "2026-12-07T12:00:00.000Z";
const event = (n, result = { outcome: "destroyed", shipFate: "destroyed", approach: "stealth",
  dishonour: 1, escapeSeconds: 40, escapeIntegrity: 80, sabotageMethod: "charges" }, marksDelta = 25) => ({
  tripId: "voyage-v159-" + n, contactId: "epine-ronce-grise", shipClassId: "rodeur-epine",
  shipName: "Rôdeur Épine", result, marksDelta,
});

test("optional journal preserves legacy saves and is tied to exact campaign owner", () => {
  assert.deepEqual(m.inspectShipBoardingJournalV2(undefined, owner), { status: "absent", state: null });
  const journal = m.appendShipBoardingJournalV2(null, owner, event(1));
  assert.equal(m.inspectShipBoardingJournalV2(journal, owner).status, "valid");
  assert.equal(m.inspectShipBoardingJournalV2(journal, "foreign-owner").status, "invalid-save");
  assert.equal(m.inspectShipBoardingJournalV2({ ...journal, version: 2 }, owner).status, "future-version");
});

test("journal stores real fate, honour and evacuation timing; retries cannot overwrite", () => {
  const a = m.appendShipBoardingJournalV2(null, owner, event(1));
  assert.ok(a);
  assert.equal(a.entries[0].fate, "destroyed");
  assert.equal(a.entries[0].sabotageMethod, "charges");
  assert.deepEqual(m.appendShipBoardingJournalV2(a, owner, event(1)), a);
  assert.equal(m.appendShipBoardingJournalV2(a, owner,
    event(1, { outcome: "captured", dishonour: 0, shipFate: "prize" })), null);
  assert.equal(m.appendShipBoardingJournalV2(a, owner,
    event(2, { outcome: "extracted", shipFate: "prize", dishonour: 0 })), null);
});

test("bounded history keeps latest results and refuses corrupted or duplicate imports", () => {
  let journal = null;
  for (let i = 1; i <= 45; i++) {
    journal = m.appendShipBoardingJournalV2(journal, owner, event(i));
    assert.ok(journal);
  }
  assert.equal(journal.entries.length, m.SHIP_BOARDING_JOURNAL_LIMIT_V2);
  assert.equal(journal.entries[0].tripId, "voyage-v159-6");
  const dup = structuredClone(journal);
  dup.entries.push({ ...dup.entries[0] });
  assert.equal(m.inspectShipBoardingJournalV2(dup, owner).status, "invalid-save");
  const broken = structuredClone(journal);
  broken.entries[0].marksDelta = NaN;
  assert.equal(m.inspectShipBoardingJournalV2(broken, owner).status, "invalid-save");
});

test("the journal keeps a failed sabotage with unconfirmed destruction without falsely claiming a wreck", () => {
  const report = { outcome: "lost", shipFate: "undetermined", approach: "assault",
    sabotageMethod: "overload", dishonour: 0, escapeSeconds: 8, escapeIntegrity: 0 };
  const journal = m.appendShipBoardingJournalV2(null, owner, event(2, report, -10));
  assert.ok(journal);
  assert.equal(journal.entries[0].fate, "undetermined");
  assert.equal(journal.entries[0].outcome, "lost");
  assert.equal(m.inspectShipBoardingJournalV2(journal, owner).status, "valid");
});

test("real hostile alerts are optional on old journals, bounded and never fabricated", () => {
  const a = m.appendShipBoardingJournalV2(null, owner, event(13, {
    outcome: "destroyed", shipFate: "destroyed", approach: "stealth", dishonour: 0,
    sabotageMethod: "charges", hostileAlertsV2: 4, escapeSeconds: 30, escapeIntegrity: 80,
  }));
  assert.ok(a);
  assert.equal(a.entries[0].hostileAlertsV2, 4);
  assert.equal(m.inspectShipBoardingJournalV2(a, owner).status, "valid");
  const invalid = structuredClone(a);
  invalid.entries[0].hostileAlertsV2 = -1;
  assert.equal(m.inspectShipBoardingJournalV2(invalid, owner).status, "invalid-save");
  const old = m.appendShipBoardingJournalV2(null, owner, event(14));
  assert.equal(m.inspectShipBoardingJournalV2(old, owner).status, "valid");
  assert.equal(old.entries[0].hostileAlertsV2, undefined);
});

test("V3 journal admits genuine hostile-contact outcomes while preserving previous save formats", () => {
  const report = { outcome: "extracted", shipFate: "spared", approach: "stealth",
    dishonour: 0, hostileAlertsV2: 2, returnContactsV3: { evaded: 1, repelled: 2 } };
  const history = m.appendShipBoardingJournalV2(null, owner, event(21, report, 10));
  assert.ok(history);
  assert.equal(history.entries[0].contactsEvadedV3, 1);
  assert.equal(history.entries[0].contactsRepelledV3, 2);
  assert.equal(m.inspectShipBoardingJournalV2(history, owner).status, "valid");
  const forged = structuredClone(history);
  forged.entries[0].contactsRepelledV3 = 45;
  assert.equal(m.inspectShipBoardingJournalV2(forged, owner).status, "invalid-save");
});

test("real space route and leg are stored for wreck history without minting salvage coordinates", () => {
  const route = m.spaceRouteV159("route-oseris-cinder");
  assert.ok(route && route.legs >= 2);
  const eventWithPosition = {
    ...event(23), routeId: route.id, atLeg: 1,
    fromSystemId: route.systems[0], toSystemId: route.systems[1],
  };
  const saved = m.appendShipBoardingJournalV2(null, owner, eventWithPosition);
  assert.ok(saved);
  assert.equal(saved.entries[0].routeId, route.id);
  assert.equal(saved.entries[0].atLeg, 1);
  assert.equal(m.inspectShipBoardingJournalV2(saved, owner).status, "valid");
  assert.equal(m.appendShipBoardingJournalV2(null, owner, {
    ...eventWithPosition, atLeg: route.legs + 1,
  }), null, "an impossible leg cannot become a persistent wreck");
  assert.equal(m.appendShipBoardingJournalV2(null, owner, {
    ...eventWithPosition, routeId: "route-inexistante",
  }), null);
  const broken = structuredClone(saved);
  delete broken.entries[0].toSystemId;
  assert.equal(m.inspectShipBoardingJournalV2(broken, owner).status, "invalid-save");
  const old = m.appendShipBoardingJournalV2(null, owner, event(24));
  assert.equal(m.inspectShipBoardingJournalV2(old, owner).status, "valid",
    "old records did not have route segments and must remain loadable");
});

test("V5 final chronicle records actual disarm without pretending to destroy or own a hull",()=>{
  const rescued={outcome:"extracted",shipFate:"spared",approach:"stealth",
    dishonour:0,reactorDisarmedV5:true};
  const saved=m.appendShipBoardingJournalV2(null,owner,event(31,rescued,8));
  assert.ok(saved);
  assert.equal(saved.entries[0].reactorDisarmedV5,true);
  assert.equal(saved.entries[0].sabotageMethod,null);
  assert.equal(m.inspectShipBoardingJournalV2(saved,owner).status,"valid");
  const falseDestruction=structuredClone(saved);
  falseDestruction.entries[0].outcome="destroyed";
  assert.equal(m.inspectShipBoardingJournalV2(falseDestruction,owner).status,"invalid-save");
  const falseAcquisition=structuredClone(saved);
  falseAcquisition.entries[0].fate="prize";
  assert.equal(m.inspectShipBoardingJournalV2(falseAcquisition,owner).status,"invalid-save");
  const old=m.appendShipBoardingJournalV2(null,owner,event(32));
  assert.equal(old.entries[0].reactorDisarmedV5,undefined);
});

test("V6 journal records exact rescued and missing crew counts without implying fleet ownership",()=>{
  const rescued={outcome:"extracted",shipFate:"spared",approach:"stealth",
    dishonour:0,boardingCrewOutcomeV6:{
      version:1,runId:"boarding-v6:voyage-v159-61:epine-ronce-grise",
      plan:{version:1,method:"ship",team:"triad",memberIds:["karhek","saketh"]},
      members:[{id:"karhek",status:"extracted",health:83,maxHealth:100},
        {id:"saketh",status:"left-behind",health:98,maxHealth:120}],
      extracted:["karhek"],leftBehind:["saketh"],injured:["karhek"],
    }};
  const saved=m.appendShipBoardingJournalV2(null,owner,event(61,rescued,8));
  assert.ok(saved);
  assert.equal(saved.entries[0].crewExtractedV6,1);
  assert.equal(saved.entries[0].crewMissingV6,1);
  assert.equal(saved.entries[0].fate,"spared");
  assert.equal(m.inspectShipBoardingJournalV2(saved,owner).status,"valid");
  const tooMany=structuredClone(saved);
  tooMany.entries[0].crewExtractedV6=2;
  assert.equal(m.inspectShipBoardingJournalV2(tooMany,owner).status,"invalid-save");
  const oneSided=structuredClone(saved);
  delete oneSided.entries[0].crewMissingV6;
  assert.equal(m.inspectShipBoardingJournalV2(oneSided,owner).status,"invalid-save");
  const historical=m.appendShipBoardingJournalV2(null,owner,event(62));
  assert.equal(historical.entries[0].crewExtractedV6,undefined);
});

test("V10 journal records only confirmed original captive rescue and remaining life signs",()=>{
  const rescue={outcome:"extracted",shipFate:"spared",approach:"stealth",
    dishonour:0,boardingCaptivesOutcomeV10:{
      rescued:["barge-ecorcheuse-captive-01"],missing:[],dead:[],
    }};
  const saved=m.appendShipBoardingJournalV2(null,owner,{
    ...event(71,rescue,11),shipClassId:"barge-ecorcheuse",shipName:"Barge écorcheuse",
  });
  assert.ok(saved);
  assert.equal(saved.entries[0].captivesRescuedV10,1);
  assert.equal(saved.entries[0].captivesMissingV10,0);
  assert.equal(saved.entries[0].captivesDeadV10,0);
  assert.equal(saved.entries[0].fate,"spared");
  assert.equal(m.inspectShipBoardingJournalV2(saved,owner).status,"valid");
  const falseDead=structuredClone(saved);
  falseDead.entries[0].captivesDeadV10=1;
  assert.equal(m.inspectShipBoardingJournalV2(falseDead,owner).status,"valid",
    "journal only bounds counts; final campaign receipt separately checks original actor identity");
  falseDead.entries[0].captivesRescuedV10=3;
  assert.equal(m.inspectShipBoardingJournalV2(falseDead,owner).status,"invalid-save");
  const absent=m.appendShipBoardingJournalV2(null,owner,event(72));
  assert.equal(absent.entries[0].captivesRescuedV10,undefined);
  assert.equal(m.inspectShipBoardingJournalV2(absent,owner).status,"valid");
});
