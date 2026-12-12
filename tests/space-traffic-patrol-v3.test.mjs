import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";

const qa = homeworldSceneSsrV78();
const patrol = qa.load("app/game/systems/spaceTrafficPatrolV3.ts");
const traffic = qa.load("app/game/systems/interstellarTrafficV2.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const saves = qa.load("app/game/save.ts");
const registry = qa.load("app/game/galaxyRegistry.ts");
const owner = "2026-12-07T08:30:00.000Z";
const systemId = "system-oseris";

function ownedSave() {
  const save = saves.defaultSave(owner);
  save.profile.honor = 250;
  save.profile.rankId = "blooded";
  return playShipAcquisitionV161(qa, save);
}
const acquired = ownedSave();
const ship = routes.spacePersonalShipV159(acquired);
assert(ship.owned && ship.shipId, "Real V161 ship receipt required");
const context = (save = acquired, confirmedYear = null) =>
  ({ ownerCreatedAt: owner, ship: routes.spacePersonalShipV159(save), confirmedYear });
const view = (year = null, sys = systemId, journal = []) =>
  patrol.movingTrafficForV3({ systemId: sys, campaignOwner: owner, confirmedYear: year }, journal);
const initial = view()[0];
const nearby = (contact = initial) => ({ x: contact.x, y: contact.y });
const action = (kind, contact = initial, pos = nearby(contact)) => ({
  kind, systemId, flightHull: ship.shipId,
  contactId: contact.id, position: pos, aspect: 1.77,
});
const start = (raw, a, ctx = context()) => routes.actSpaceRoutesV159(raw, a, ctx);
const accepted = (raw, a, ctx = context()) => {
  const result = start(raw, a, ctx);
  assert(result.accepted, result.message);
  return result.state;
};

test("18 registered systems produce deterministic Yautja patrols from the shared registry", () => {
  assert.equal(registry.GALAXY_SYSTEM_REGISTRY.length, 18);
  for (const system of registry.GALAXY_SYSTEM_REGISTRY) {
    const contacts = view(null, system.id);
    assert(contacts.length >= 1, system.id);
    assert(contacts.every(item => item.systemId === system.id));
    assert.deepEqual(contacts, view(null, system.id));
    for (const contact of contacts) {
      const t0 = patrol.patrolContactPositionV3(contact, 0);
      assert(Math.abs(t0.x - contact.x) < 0.02);
      const t8 = patrol.patrolContactPositionV3(contact, 8);
      assert(t8.x >= 7 && t8.x <= 86);
      assert(t8.y >= 12 && t8.y <= 82);
      assert.notDeepEqual(t0, t8, contact.id);
    }
  }
  assert.deepEqual(view(null, "system-never-existed"), []);
});

test("saved watches move on deliberate lookout steps and survive strict V159 readback", () => {
  const original = routes.createSpaceRoutesV159(owner);
  const next = accepted(original, { kind: "traffic-watch", systemId, flightHull: ship.shipId });
  assert.equal(next.trafficWatchV3[0].tick, 1);
  assert.equal(next.trafficWatchV3[0].year, null);
  const moving = view(null, systemId, next.trafficWatchV3);
  assert.notDeepEqual({ x: moving[0].x, y: moving[0].y }, nearby());
  assert.equal(routes.inspectSpaceRoutesV159(next, owner).status, "valid");
  assert.deepEqual(routes.normalizeSpaceRoutesV159(structuredClone(next), owner).trafficWatchV3, next.trafficWatchV3);
  assert.equal(original.trafficWatchV3, undefined, "old save must not mutate");
  const legacy = { ...next };
  delete legacy.trafficWatchV3;
  assert.equal(routes.inspectSpaceRoutesV159(legacy, owner).status, "valid");
});

test("real flight coordinates are required for identification, hail and three distinct shadow turns", () => {
  assert(initial?.faction === "yautja");
  assert.equal(start(null, action("traffic-hail")).accepted, false, "hails require scan");
  assert.equal(start(null, action("traffic-identify", initial, { x: 99, y: 1 })).accepted, false, "remote scan rejected");
  let s = accepted(null, action("traffic-identify"));
  const old = structuredClone(s);
  assert.equal(s.trafficWatchV3[0].reports[0].identified, true);
  assert.equal(start(s, action("traffic-identify")).accepted, false, "no duplicated discovery");
  s = accepted(s, action("traffic-hail"));
  assert.equal(s.trafficWatchV3[0].reports[0].hailed, true);
  assert.equal(start(s, action("traffic-hail")).accepted, false, "no duplicated hail");
  assert.equal(old.trafficWatchV3[0].reports[0].hailed, false, "journal must remain immutable");
  s = accepted(s, action("traffic-shadow"));
  assert.equal(s.trafficWatchV3[0].reports[0].tracks, 1);
  assert.equal(start(s, action("traffic-shadow")).accepted, false, "the same turn cannot be used twice");
  for (let turn = 1; turn <= 2; turn++) {
    s = accepted(s, { kind: "traffic-watch", systemId, flightHull: ship.shipId });
    const contact = view(null, systemId, s.trafficWatchV3).find(entry => entry.id === initial.id);
    s = accepted(s, action("traffic-shadow", initial, nearby(contact)));
    assert.equal(s.trafficWatchV3[0].reports[0].tracks, turn + 1);
  }
  assert.equal(start(s, action("traffic-shadow")).accepted, false, "tracking cannot mint unlimited rewards");
  assert.equal(routes.inspectSpaceRoutesV159(s, owner).status, "valid");
  assert.equal(s.profile, undefined);
  assert.equal(s.resources, undefined);
});

test("ship ownership, real system, active route and docking protect the patrol action", () => {
  const young = saves.defaultSave(owner);
  assert.equal(start(null, action("traffic-watch"), context(young)).accepted, false);
  assert.equal(start(null, { ...action("traffic-watch"), flightHull: "invented" }).accepted, false);
  assert.equal(start(null, { ...action("traffic-watch"), systemId: "system-nivalis" }).accepted, false);
  const route = accepted(null, { kind: "engage", routeId: "route-oseris-nivalis" });
  assert.equal(start(route, action("traffic-identify")).accepted, false, "no actions while travelling");
  const docked = { ...acquired, clanShipDocking: { status: "aboard" } };
  assert.equal(start(null, action("traffic-watch"), context(docked)).accepted, false);
});

test("tampered traffic saves are not silently discarded and previous saves remain compatible", () => {
  const original = accepted(null, action("traffic-identify"));
  const fake = structuredClone(original);
  fake.trafficWatchV3[0].reports[0].id = "uss-sulaco-2179";
  assert.equal(routes.inspectSpaceRoutesV159(fake, owner).status, "invalid-save");
  assert.equal(start(fake, action("traffic-watch")).accepted, false);
  const badYear = structuredClone(original);
  badYear.trafficWatchV3[0].year = 123456;
  assert.equal(routes.inspectSpaceRoutesV159(badYear, owner).status, "invalid-save");
  const duplicate = structuredClone(original);
  duplicate.trafficWatchV3.push(structuredClone(duplicate.trafficWatchV3[0]));
  assert.equal(routes.inspectSpaceRoutesV159(duplicate, owner).status, "invalid-save");
  const forgedPosition = structuredClone(original);
  forgedPosition.trafficWatchV3[0].reports[0].scanObservation.position = { x: 99, y: 1 };
  assert.equal(routes.inspectSpaceRoutesV159(forgedPosition, owner).status, "invalid-save");
  const falseProgress = structuredClone(original);
  falseProgress.trafficWatchV3[0].reports[0].tracks = 3;
  falseProgress.trafficWatchV3[0].reports[0].lastTrackTick = 3;
  assert.equal(routes.inspectSpaceRoutesV159(falseProgress, owner).status, "invalid-save");
  const fakeHail = structuredClone(original);
  fakeHail.trafficWatchV3[0].reports[0].hailed = true;
  assert.equal(routes.inspectSpaceRoutesV159(fakeHail, owner).status, "invalid-save");
  const erased = structuredClone(original);
  erased.trafficWatchV3 = [];
  assert.equal(routes.inspectSpaceRoutesV159(erased, owner).status, "invalid-save");
});

test("historic and unconfirmed eras cannot produce USCM/Engineer patrol reports", () => {
  for (const year of [null, 1719, 1942]) {
    const contacts = view(year);
    assert(contacts.every(entry => !["uscm", "engineer", "human-civilian"].includes(entry.faction)));
  }
  for (const year of [2179, 2204]) {
    const contacts = view(year);
    assert(contacts.every(entry => entry.faction !== "engineer"));
    const watch = accepted(null, {
      kind: "traffic-watch", systemId, flightHull: ship.shipId,
    }, context(acquired, year));
    assert.equal(watch.trafficWatchV3[0].year, year);
  }
  const inUnconfirmed = start(null, {
    ...action("traffic-identify"), contactId: "uscm-system-oseris",
  }, context());
  assert.equal(inUnconfirmed.accepted, false);
});

test("UI wired to V159, patrol position and persistence, not to an image-only button", () => {
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  const client = fs.readFileSync("app/game/GameClient.tsx", "utf8");
  assert.match(map, /data-galaxy-patrol-watch/);
  assert.match(map, /data-traffic-identify/);
  assert.match(map, /data-traffic-hail/);
  assert.match(map, /data-traffic-shadow/);
  assert.match(map, /movingTrafficForV3/);
  assert.match(map, /trafficWatchForV3/);
  assert.match(client, /confirmedYear: current\.warpEpochsV165/);
});
