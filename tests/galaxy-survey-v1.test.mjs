import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";

const qa = homeworldSceneSsrV78();
const survey = qa.load("app/game/systems/galaxySurveyV1.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const registry = qa.load("app/game/galaxyRegistry.ts");
const saves = qa.load("app/game/save.ts");
const owner = "2026-12-07T10:00:00.000Z";
const os = registry.GALAXY_SYSTEM_REGISTRY.find(system => system.id === "system-oseris");
assert(os, "Oseris system must exist");

function blooded() {
  const save = saves.defaultSave(owner);
  save.profile.honor = 250;
  save.profile.rankId = "blooded";
  return playShipAcquisitionV161(qa, save);
}
const acquired = blooded();
const ownedShip = routes.spacePersonalShipV159(acquired);
assert(ownedShip.owned && ownedShip.shipId, "Real ship receipt is required by these tests");
const context = (save = acquired) => ({ ownerCreatedAt: owner, ship: routes.spacePersonalShipV159(save) });
const pulse = (systemId = os.id, position = os.bodies[0].position) => ({
  kind: "survey-pulse", systemId, position, aspect: 1.77, flightHull: ownedShip.shipId,
});

test("scanner uses real atlas contacts and persists a strict, additive V159 journal", () => {
  const first = routes.actSpaceRoutesV159(null, pulse(), context());
  assert(first.accepted, first.message);
  assert(first.changed);
  assert.equal(first.state.currentSystemId, "system-oseris");
  assert(first.state.galaxySurveys?.length === 1);
  assert(first.state.galaxySurveys[0].bodyIds.includes(os.bodies[0].id));
  assert.equal(first.state.galaxySurveys[0].pulses, 1);
  assert.equal(first.state.galaxySurveys[0].exposure, 16);
  assert.equal(routes.inspectSpaceRoutesV159(first.state, owner).status, "valid");
  const restored = routes.normalizeSpaceRoutesV159(
    structuredClone(JSON.parse(JSON.stringify(first.state))), owner,
  );
  assert.deepEqual(restored.galaxySurveys, first.state.galaxySurveys);
  assert.equal(restored.arrivals.length, 0);
  assert.equal(restored.incidentLog.length, 0);
  assert.deepEqual(restored.orbitalSignals, undefined);
});

test("a second pulse is incremental, never generates reward or duplicates discoveries", () => {
  const first = routes.actSpaceRoutesV159(null, pulse(), context()).state;
  const again = routes.actSpaceRoutesV159(first, pulse(), context());
  assert(again.accepted, again.message);
  assert.deepEqual(again.state.galaxySurveys[0].bodyIds, first.galaxySurveys[0].bodyIds);
  assert.deepEqual(again.state.galaxySurveys[0].signalIds, first.galaxySurveys[0].signalIds);
  assert.equal(again.state.galaxySurveys[0].pulses, 2);
  assert.equal(again.state.galaxySurveys[0].exposure, 32);
  assert.equal(Object.hasOwn(again.state, "credits"), false);
  assert.equal(Object.hasOwn(again.state, "resources"), false);
});

test("saturation blocks pulse; silent run lowers emission without erasing discoveries", () => {
  let state = null;
  for (let index = 0; index < 6; index += 1) {
    const next = routes.actSpaceRoutesV159(state, pulse(), context());
    assert(next.accepted, next.message);
    state = next.state;
  }
  assert.equal(state.galaxySurveys[0].exposure, 96);
  const blocked = routes.actSpaceRoutesV159(state, pulse(), context());
  assert.equal(blocked.accepted, false);
  assert.deepEqual(blocked.state, state);
  const silent = routes.actSpaceRoutesV159(state, {
    kind: "survey-silence", systemId: os.id, flightHull: ownedShip.shipId,
  }, context());
  assert(silent.accepted, silent.message);
  assert.equal(silent.state.galaxySurveys[0].exposure, 56);
  assert.deepEqual(silent.state.galaxySurveys[0].bodyIds, state.galaxySurveys[0].bodyIds);
  assert.equal(routes.actSpaceRoutesV159(silent.state, pulse(), context()).accepted, true);
});

test("a remote map view, active trip, wrong hull, and docked ship cannot write scans", () => {
  assert.equal(routes.actSpaceRoutesV159(null, pulse("system-nivalis"), context()).accepted, false);
  assert.equal(routes.actSpaceRoutesV159(null, { ...pulse(), flightHull: "invented" }, context()).accepted, false);
  const traveling = routes.actSpaceRoutesV159(null, { kind: "engage", routeId: "route-oseris-nivalis" }, context());
  assert(traveling.accepted);
  assert.equal(routes.actSpaceRoutesV159(traveling.state, pulse(), context()).accepted, false);
  const docked = { ...acquired, clanShipDocking: { status: "aboard" } };
  assert.equal(routes.actSpaceRoutesV159(null, pulse(), context(docked)).accepted, false);
  const young = saves.defaultSave(owner);
  assert.equal(routes.actSpaceRoutesV159(null, pulse(), context(young)).accepted, false);
});

test("bad position, unknown atlas ids and tampered journal cannot corrupt V159 save", () => {
  const bad = routes.actSpaceRoutesV159(null, pulse(os.id, { x: -1, y: 50 }), context());
  assert.equal(bad.accepted, false);
  const first = routes.actSpaceRoutesV159(null, pulse(), context()).state;
  const inventedBody = structuredClone(first);
  inventedBody.galaxySurveys[0].bodyIds.push("planet-not-in-source");
  assert.equal(routes.inspectSpaceRoutesV159(inventedBody, owner).status, "invalid-save");
  const ignored = routes.actSpaceRoutesV159(inventedBody, pulse(), context());
  assert.equal(ignored.accepted, false);
  assert.equal(ignored.state, null);
  const duplicate = structuredClone(first);
  duplicate.galaxySurveys[0].bodyIds.push(duplicate.galaxySurveys[0].bodyIds[0]);
  assert.equal(routes.inspectSpaceRoutesV159(duplicate, owner).status, "invalid-save");
  const old = { ...first };
  delete old.galaxySurveys;
  assert.equal(routes.inspectSpaceRoutesV159(old, owner).status, "valid");
});

test("scan radius is aspect-corrected and only records authored bodies/signals", () => {
  const origin = { x: 0, y: 0 };
  const out = survey.scanGalaxySurveyV1([], { systemId: os.id, position: origin, aspect: 1.77 }, 16);
  assert(out.accepted);
  const validBodies = new Set(os.bodies.map(body => body.id));
  const signals = new Set(qa.load("app/game/systems/orbitalSignalsV175.ts").orbitalSignalsInV175(os.id).map(signal => signal.id));
  assert(out.journal[0].bodyIds.every(id => validBodies.has(id)));
  assert(out.journal[0].signalIds.every(id => signals.has(id)));
  assert.equal(survey.readGalaxySurveyV1(out.journal)?.length, 1);
  assert.equal(survey.readGalaxySurveyV1([{ ...out.journal[0], exposure: 10000 }]), null);
});
