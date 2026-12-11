import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";

const qa = homeworldSceneSsrV78();
const stations = qa.load("app/game/systems/spaceStationOpsV3.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const registry = qa.load("app/game/galaxyRegistry.ts");
const saves = qa.load("app/game/save.ts");
const owner = "2026-12-07T10:00:00.000Z";
const save = saves.defaultSave(owner);
save.profile.honor = 250;
save.profile.rankId = "blooded";
const acquired = playShipAcquisitionV161(qa, save);
const ship = routes.spacePersonalShipV159(acquired);
assert(ship.owned && ship.shipId);

const chartedLocations = registry.GALAXY_SYSTEM_REGISTRY.flatMap(system =>
  system.bodies.filter(body => body.type === "station").map(body => ({
    stationId: body.id, systemId: system.id,
  })));
const locations = chartedLocations.filter(location => stations.stationProfileV3(location.stationId));
const chartOnlyLocations = chartedLocations.filter(location => !stations.stationProfileV3(location.stationId));
const action = (loc, step, hull = ship.shipId) => ({
  kind: step.order, systemId: loc.systemId, stationId: loc.stationId,
  flightHull: hull, position: step.position, aspect: 16 / 9,
});

test("six operational stations preserve their protocols while seven further stations are charted only", () => {
  assert.equal(chartedLocations.length, 13);
  assert.equal(chartOnlyLocations.length, 7);
  assert.equal(locations.length, 6);
  assert.equal(new Set(locations.map(location => location.stationId)).size, 6);
  for (const loc of locations) {
    assert(stations.stationLocationV3(loc.stationId));
    assert(stations.stationProfileV3(loc.stationId));
    const steps = stations.stationReconStepsV3(loc.stationId);
    assert.deepEqual(steps.map(step => step.order), ["station-scan", "station-align", "station-archive"]);
    assert.equal(new Set(steps.map(step => step.position.x + "/" + step.position.y)).size, 3);
    for (const step of steps) {
      assert(step.position.x >= 12 && step.position.x <= 77);
      assert(step.position.y >= 16 && step.position.y <= 75);
    }
  }
  for (const loc of chartOnlyLocations) {
    assert(stations.stationLocationV3(loc.stationId));
    assert.equal(stations.stationProfileV3(loc.stationId), null);
    assert.deepEqual(stations.stationReconStepsV3(loc.stationId), []);
  }
});

test("three real flight gestures produce a durable station dossier without inventing docking", () => {
  for (const loc of locations) {
    let journal = [];
    const steps = stations.stationReconStepsV3(loc.stationId);
    const confirmedYear = stations.stationProfileV3(loc.stationId).confirmedEra ? 2204 : null;
    const rejected = stations.performStationReconV3(journal, action(loc, steps[1]), confirmedYear);
    assert.equal(rejected.accepted, false, loc.stationId);
    for (let i = 0; i < steps.length; i++) {
      const result = stations.performStationReconV3(journal, action(loc, steps[i]), confirmedYear);
      assert.equal(result.accepted, true, loc.stationId + " stage " + i + " " + result.message);
      journal = result.journal;
      assert.equal(journal[0].stage, i + 1);
      assert.deepEqual(stations.readStationReconV3(journal), journal);
    }
    const replay = stations.performStationReconV3(journal, action(loc, steps[2]), confirmedYear);
    assert.equal(replay.accepted, false);
    assert.deepEqual(replay.journal, journal);
    assert(!JSON.stringify(journal).includes("clanMarks"));
    assert(!JSON.stringify(journal).includes("docked"));
  }
});

test("human archival stations cannot be physically surveyed in 1719 or an unconfirmed age", () => {
  for (const loc of locations.filter(item => stations.stationProfileV3(item.stationId).confirmedEra)) {
    const first = stations.stationReconStepsV3(loc.stationId)[0];
    for (const year of [null, 1719, 1942]) {
      assert.equal(stations.performStationReconV3([], action(loc, first), year).accepted, false);
    }
    assert.equal(stations.performStationReconV3([], action(loc, first), 2204).accepted, true);
  }
  assert.equal(stations.stationLocationV3("station-uss-sulaco"), null);
  assert.deepEqual(stations.stationReconStepsV3("station-invented"), []);
});

test("orbital station actions on V159 reject wrong-system and unowned ships", () => {
  const target = locations[0];
  const step = stations.stationReconStepsV3(target.stationId)[0];
  const attempted = action(target, step);
  assert.equal(routes.actSpaceRoutesV159(null, attempted,
    { ownerCreatedAt: owner, ship }).accepted, false);
  assert.equal(routes.actSpaceRoutesV159(null, attempted,
    { ownerCreatedAt: owner, ship: routes.spacePersonalShipV159(save), confirmedYear: 2204 }).accepted, false);
  const local = {
    ...routes.createSpaceRoutesV159(owner),
    currentSystemId: target.systemId,
    location: { kind: "system", systemId: target.systemId },
  };
  assert.equal(routes.inspectSpaceRoutesV159(local, owner).status, "valid");
  const ctx = { ownerCreatedAt: owner, ship, confirmedYear: 2204 };
  const accepted = routes.actSpaceRoutesV159(local, attempted, ctx);
  assert.equal(accepted.accepted, true, accepted.message);
  assert.equal(accepted.state.stationReconV3[0].stage, 1);
  assert.equal(routes.inspectSpaceRoutesV159(accepted.state, owner).status, "valid");
  const mismatch = routes.actSpaceRoutesV159(accepted.state, action(target, stations.stationReconStepsV3(target.stationId)[1], "invented"), ctx);
  assert.equal(mismatch.accepted, false);
});

test("invalid station reports fail safe at the save boundary", () => {
  const target = locations[0];
  const local = {
    ...routes.createSpaceRoutesV159(owner),
    currentSystemId: target.systemId,
    location: { kind: "system", systemId: target.systemId },
  };
  const initial = routes.actSpaceRoutesV159(local, action(target, stations.stationReconStepsV3(target.stationId)[0]),
    { ownerCreatedAt: owner, ship, confirmedYear: 2204 });
  assert(initial.accepted);
  const stale = structuredClone(initial.state);
  stale.stationReconV3[0].stationId = "station-fictitious";
  assert.equal(routes.inspectSpaceRoutesV159(stale, owner).status, "invalid-save");
  const duplicate = structuredClone(initial.state);
  duplicate.stationReconV3.push(structuredClone(duplicate.stationReconV3[0]));
  assert.equal(routes.inspectSpaceRoutesV159(duplicate, owner).status, "invalid-save");
  const fabricated = structuredClone(initial.state);
  fabricated.stationReconV3[0].observations[0].position = { x: 0, y: 0 };
  assert.equal(routes.inspectSpaceRoutesV159(fabricated, owner).status, "invalid-save");
  const skipped = structuredClone(initial.state);
  skipped.stationReconV3[0].stage = 3;
  assert.equal(routes.inspectSpaceRoutesV159(skipped, owner).status, "invalid-save");
  const reordered = structuredClone(initial.state);
  reordered.stationReconV3[0].observations[0].order = "station-archive";
  assert.equal(routes.inspectSpaceRoutesV159(reordered, owner).status, "invalid-save");
  const legacy = structuredClone(initial.state);
  delete legacy.stationReconV3;
  assert.equal(routes.inspectSpaceRoutesV159(legacy, owner).status, "valid");
});

test("station UI uses action contracts and actual three-step map positions", () => {
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  const route = fs.readFileSync("app/game/systems/spaceRoutesV159.ts", "utf8");
  assert.match(map, /data-station-recon=/);
  assert.match(map, /data-station-confirm=/);
  assert.match(map, /stationReconStepsV3/);
  assert.match(route, /stationReconV3/);
  assert.match(route, /performStationReconV3/);
});
