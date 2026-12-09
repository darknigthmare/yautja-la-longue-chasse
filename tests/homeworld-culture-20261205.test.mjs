import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const W = source.load("app/game/systems/homeworldOpenWorldV225.ts");
const R = source.load("app/game/systems/homeworldWildsV229.ts");
const LEDGER = source.load("app/game/systems/mobility/ledger.ts");
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const owner = "2026-12-05T00:00:00.000Z";
const hound = { kind: "hound", id: "breche", name: "Brèche", bond: 80 };
const recruits = [
  { kind: "recruit", id: "trace", name: "Trace Froide", bond: 100 },
  { kind: "recruit", id: "balafre", name: "Balafre de Cendre", bond: 100 },
];

function encounter({ rulesVersion = 2, hp = 0.1, companions = [hound, ...recruits], patrol = false, wounded = false } = {}) {
  const initial = W.createOpenWorldV225(W.OPEN_FOOT_ID_V227, { companions, rulesVersion });
  const key = "camp-glass-desert-0-2";
  const enemy = initial.enemies[key];
  const position = patrol ? W.lifeAnchorV227("glass-desert", {
    f: .1 + .3 * (.5 + .5 * Math.sin("glass-desert".length)), side: 400 * Math.cos("glass-desert".length),
  }) : enemy;
  return { key, state: { ...initial, x: position.x + 30, y: position.y, houndWounded: wounded,
    hound: initial.hound ? { ...initial.hound, order: "track" } : null,
    companions: initial.companions.map((c, i) => ({ ...c, x: position.x + 50 + i * 10, y: position.y })),
    enemies: { [key]: { ...enemy, x: position.x, y: position.y, phase: "attack", hp, cool: 10 } },
  } };
}

function retreating(key, modelId = W.OPEN_FOOT_ID_V227) {
  const state = W.createOpenWorldV225(modelId, { rulesVersion: 2, net: true });
  const definition = W.enemyDefV227(key);
  const home = W.lifeAnchorV227(definition.region, definition.at);
  const enemy = { ...state.enemies[key], x: home.x + 100, y: home.y, hp: 5, phase: "retreat", cool: 2 };
  return { ...state, x: enemy.x + 30, y: enemy.y, enemies: { [key]: enemy } };
}

test("a live net capture stays alive in the event, field message and return settlement", () => {
  const base = W.createOpenWorldV225(W.OPEN_FOOT_ID_V227, { rulesVersion: 2, net: true });
  const key = Object.keys(base.enemies).find(id => W.enemyDefV227(id).capturable && W.enemyDefV227(id).tier === "commun");
  const prey = base.enemies[key];
  const before = { ...base, x: prey.x + 40, y: prey.y, enemies: { [key]: { ...prey, phase: "retreat", hp: 5 } } };
  const after = W.stepOpenWorldV225(before, { ...idle, interact: true });
  const captured = after.events.find(event => event.type === "enemy-captured");
  assert.ok(captured);
  assert.equal(after.events.some(event => event.type === "enemy-down"), false);
  assert.match(W.openWorldTakeMessageV225(captured), /^Capture vivante au filet : /);
  assert.doesNotMatch(W.openWorldTakeMessageV225(captured), /abattu|tué/);
  assert.equal(after.state.kills, 0);
  assert.deepEqual(after.state.takes, []);
  assert.equal(after.state.enemies[key].hp, 5);
  const report = R.settleWildsV229(null, owner, "capture-run-001", after.state, { reserveCeded: true });
  assert.equal(report.honorDelta, 0);
  assert.deepEqual(report.state.trophies, []);
  assert.equal(report.state.tally.captures, 1);
  assert.deepEqual(report.capturedForReserve, [key.split("#")[0]]);
});

test("new capture rules exclude Yautja and natural threats while historical journeys retain their outcome", () => {
  for (const key of ["ruines-badbloods#0", "rivage-houle"]) {
    assert.equal(W.enemyDefV227(key).capturable, false);
    const before = retreating(key);
    const current = W.stepOpenWorldV225(before, { ...idle, interact: true });
    assert.deepEqual(current.state.captured, [], key);
    assert.deepEqual(current.state.takes, [], key);
    assert.equal(current.events.some(event => event.type === "enemy-captured" || event.type === "enemy-down"), false);
    const report = R.settleWildsV229(null, owner, "capture-refused-" + key.replace("#", "-"), current.state, { reserveCeded: true });
    assert.ok(report);
    assert.deepEqual(report.capturedForReserve, []);
    assert.deepEqual(report.state.captives, []);
    assert.equal(report.honorDelta, 0);
    const historical = { ...before };
    delete historical.rulesVersion;
    assert.deepEqual(W.stepOpenWorldV225(historical, { ...idle, interact: true }).state.captured, [key.split("#")[0]]);
  }
  const animal = W.enemyDefV227("piliers-traqueur-1");
  assert.equal(animal.capturable, true);
  assert.equal(W.stepOpenWorldV225(retreating(animal.id), { ...idle, interact: true }).state.captured[0], animal.id);
});

test("a new net action consumes its cooldown and cannot capture two nearby creatures at once", () => {
  const before = retreating("piliers-traqueur-1");
  before.enemies["piliers-traqueur-2"] = { ...before.enemies["piliers-traqueur-1"], x: before.x + 10 };
  const first = W.stepOpenWorldV225(before, { ...idle, interact: true });
  assert.deepEqual(first.state.captured, ["piliers-traqueur-1"]);
  assert.equal(first.events.filter(event => event.type === "enemy-captured").length, 1);
  assert.equal(first.state.hitCooldownLife, .45);
  assert.equal(first.state.enemies["piliers-traqueur-2"].phase, "retreat");
  const second = W.stepOpenWorldV225(first.state, { ...idle, interact: true });
  assert.deepEqual(second.state.captured, first.state.captured);
  assert.equal(second.events.some(event => event.type === "enemy-captured"), false);
  const historical = { ...before };
  delete historical.rulesVersion;
  const old = W.stepOpenWorldV225(historical, { ...idle, interact: true });
  assert.deepEqual(old.state.captured, ["piliers-traqueur-1", "piliers-traqueur-2"]);
  assert.equal(old.state.hitCooldownLife, 0);
});

test("collapse in a new trip immediately stops retaliation and village rest within the fatal step", () => {
  const key = "piliers-traqueur-1";
  for (const hitCooldownLife of [0, 1]) {
    const before = retreating(key);
    Object.assign(before, W.lifePoiPositionV227("piliers-branches"), { health: 1, hitCooldownLife });
    Object.assign(before.enemies[key], { x: before.x + 20, y: before.y, hp: 10, phase: "attack", cool: 0 });
    const after = W.stepOpenWorldV225(before, { ...idle, interact: true });
    assert.equal(after.state.health, 0);
    assert.equal(after.state.speed, 0);
    assert.equal(after.state.tick, before.tick + 1);
    assert.equal(after.state.enemies[key].hp, 10);
    assert.deepEqual(after.state.takes, []);
    assert.equal(after.events.filter(event => event.type === "down").length, 1);
    assert.equal(after.events.some(event => event.type === "rest" || event.type === "enemy-down"), false);
    assert.deepEqual(W.stepOpenWorldV225(after.state, { ...idle, interact: true }).events, []);
    assert.equal(W.orderHoundV225(after.state, "attack"), after.state);
    const historical = { ...before };
    delete historical.rulesVersion;
    const old = W.stepOpenWorldV225(historical, { ...idle, interact: true });
    if (hitCooldownLife) {
      assert.equal(old.state.health, 100, "historical rest after collapse stays unchanged");
      assert.equal(old.events.some(event => event.type === "rest"), true);
    } else assert.equal(old.state.kills, 1, "historical retaliation stays unchanged");
  }
});

test("natural hazards emit one immediate down event in new journeys on foot or aboard a vehicle", () => {
  for (const modelId of [W.OPEN_FOOT_ID_V227, "sand_skimmer"]) {
    const before = retreating("verre-fouisseur-1", modelId);
    Object.assign(before, { tick: 900, health: .001, condition: .001 });
    assert.equal(W.hazardActiveV225(W.regionAtV225(before), before.tick), true);
    assert.equal(W.onRoadV225(before, before.openTrails), null);
    const after = W.stepOpenWorldV225(before, { ...idle, interact: true });
    assert.equal(modelId === W.OPEN_FOOT_ID_V227 ? after.state.health : after.state.condition, 0);
    assert.equal(after.events.filter(event => event.type === "down").length, 1);
    assert.deepEqual(after.state.captured, []);
    assert.deepEqual(after.state.takes, []);
    assert.equal(after.state.speed, 0);
    assert.equal(after.state.tick, before.tick + 1);
    assert.deepEqual(W.stepOpenWorldV225(after.state, idle).events, []);
    const historical = { ...before };
    delete historical.rulesVersion;
    const old = W.stepOpenWorldV225(historical, idle);
    assert.equal(old.events.some(event => event.type === "down"), false);
  }
});

test("new trips attribute the decisive blow to its actual contributor and share companions' trophies", () => {
  for (const [hp, interact, expected, speaker] of [
    [10, true, "player", "toi"], [34.1, true, "hound", "Brèche"],
    [.1, false, "hound", "Brèche"], [.3, false, "recruit", "Trace Froide"],
    [.5, false, "recruit", "Balafre de Cendre"],
  ]) {
    const { state, key } = encounter({ hp });
    const after = W.stepOpenWorldV225(state, { ...idle, interact });
    assert.equal(after.state.takes.length, 1, `${hp} HP`);
    assert.equal(after.state.takes[0].by, expected, `${hp} HP`);
    assert.equal(after.events.find(event => event.type === "enemy-down" && event.enemy === key).by, speaker);
    const report = R.settleWildsV229(null, owner, "attribution-run", after.state, { reserveCeded: false });
    assert.equal(report.state.trophies.length, expected === "recruit" ? 0 : 1);
    assert.equal(report.honorDelta > 0, expected !== "recruit");
    assert.equal(report.state.tally.shared, expected === "recruit" ? 1 : 0);
  }
  const { state } = encounter({ patrol: true, companions: [] });
  const after = W.stepOpenWorldV225(state, idle);
  assert.equal(after.state.takes[0].by, "patrol");
  const report = R.settleWildsV229(null, owner, "patrol-run-001", after.state, { reserveCeded: false });
  assert.equal(report.honorDelta, 0);
  assert.deepEqual(report.state.trophies, []);
});

test("unversioned travel preserves historical attribution without rewriting its outcome", () => {
  const { state } = encounter({ rulesVersion: undefined, hp: .1 });
  // The helper's default selects V2; this explicit historical state omits the field.
  delete state.rulesVersion;
  const old = W.stepOpenWorldV225(state, idle);
  const revised = W.stepOpenWorldV225({ ...state, rulesVersion: 2 }, idle);
  assert.equal(old.state.takes[0].by, "recruit");
  assert.equal(revised.state.takes[0].by, "hound");
  assert.equal(old.state.kills, revised.state.kills);
  assert.deepEqual(old.state.enemies, revised.state.enemies);
  assert.equal("rulesVersion" in old.state, false);
});

test("a wounded hound in a new trip recalls, cannot attack again and receives no fictional kill", () => {
  const { state, key } = encounter({ companions: [hound], wounded: true });
  const refused = W.orderHoundV225(state, "attack");
  assert.match(refused.log, /blessé/);
  const after = W.stepOpenWorldV225(refused, idle);
  assert.equal(after.state.hound.order, "recall");
  assert.equal(after.state.hound.marked, null);
  assert.equal(after.state.enemies[key].hp, state.enemies[key].hp);
  assert.deepEqual(after.state.takes, []);
  const injury = encounter({ companions: [hound], hp: 100 });
  injury.state.enemies[injury.key].cool = 0;
  const hit = W.stepOpenWorldV225(injury.state, idle);
  assert.equal(hit.state.houndWounded, true);
  assert.equal(hit.state.hound.order, "recall");
  assert.equal(hit.state.enemies[injury.key].hp, 100);
});

test("new hound orders round-trip in their exact tick order and reproduce the played trip", () => {
  const setup = { companions: [hound], convoy: null, expeditions: [], rulesVersion: 2, houndOrders: [] };
  const segments = [];
  let live = W.createOpenWorldV225("sand_skimmer", { companions: setup.companions, rulesVersion: 2 });
  const step = input => { W.encodeTravelInputV227(segments, input); live = W.stepOpenWorldV225(live, input).state; };
  const order = command => {
    live = W.recordTravelHoundOrderV227(live, setup.houndOrders, command);
  };
  order("track");
  assert.ok(live.hound.marked, live.log);
  order("drive");
  for (let i = 0; i < 60; i++) step({ ...idle, brake: true });
  order("attack");
  for (let i = 0; i < 60 * 20 && !live.hound.down.length; i++) step({ ...idle, brake: true });
  assert.equal(live.hound.down.length, 1);
  // An order after the last simulated movement must also be retained.
  order("recall");
  const restored = JSON.parse(JSON.stringify({ setup, segments }));
  assert.equal(W.validTravelSetupV227(restored.setup), true);
  assert.equal(W.validTravelSegmentsV227(restored.segments), true);
  const replayed = W.replayOpenTravelV227("sand_skimmer", { energy: 100, condition: 100 }, restored.setup, restored.segments);
  assert.deepEqual(replayed, live);
  const report = R.settleWildsV229(null, owner, "hound-replay-001", replayed, { reserveCeded: false });
  assert.equal(report.houndBond, 2);
  const restoredReport = R.normalizeWildsV229(JSON.parse(JSON.stringify(report.state)), owner);
  assert.deepEqual(restoredReport, report.state);
  assert.equal(R.settleWildsV229(restoredReport, owner, "hound-replay-001", replayed, { reserveCeded: false }), null);
  const ledger = LEDGER.createMobilityLedger(owner);
  ledger.circulationPermit = true;
  ledger.owned.push({ id: "sand_skimmer", acquiredBy: "quest", condition: 100, energy: 100, bond: 0,
    distance: 0, upgrades: { drive: 0, armor: 0, cargo: 0, cooling: 0 } });
  const campaign = { createdAt: owner, prologue: null, profile: { clanMarks: 1000, rankId: "blooded", honor: 300 }, mobilityV1: ledger };
  const command = { type: "open-travel", modelId: "sand_skimmer", ownerCreatedAt: owner, expectedRevision: 0, ...restored };
  const stored = LEDGER.actMobility(campaign, command);
  assert.equal(stored.accepted, true, stored.message);
  assert.equal(stored.state.owned[0].energy, live.energy);
  assert.equal(stored.state.owned[0].condition, live.condition);
  assert.equal(stored.state.owned[0].distance, live.distance);
  assert.equal(LEDGER.actMobility(campaign, { ...command, setup: { ...restored.setup, rulesVersion: 3 } }).accepted, false);
  const withoutOrders = W.replayOpenTravelV227("sand_skimmer", { energy: 100, condition: 100 }, { ...setup, houndOrders: [] }, segments);
  assert.equal(withoutOrders.hound.down.length, 0, "orders materially affect the replay");
});

test("travel validators reject future rules and malformed order journals while retaining old journals", () => {
  const legacy = { companions: [hound], convoy: null, expeditions: [] };
  assert.equal(W.validTravelSetupV227(legacy), true);
  const current = { ...legacy, rulesVersion: 2, houndOrders: [{ tick: 0, order: "track" }, { tick: 0, order: "recall" }] };
  assert.equal(W.validTravelSetupV227(current), true);
  for (const invalid of [
    { ...current, rulesVersion: 3 }, { ...current, rulesVersion: 1 },
    { ...legacy, houndOrders: [] }, { ...current, houndOrders: null },
    { ...current, houndOrders: [{ tick: -1, order: "track" }] },
    { ...current, houndOrders: [{ tick: .5, order: "track" }] },
    { ...current, houndOrders: [{ tick: W.OPEN_TRAVEL_MAX_TICKS_V227 + 1, order: "track" }] },
    { ...current, houndOrders: [{ tick: 0, order: "teleport" }] },
    { ...current, houndOrders: [{ tick: 4, order: "track" }, { tick: 3, order: "recall" }] },
  ]) assert.equal(W.validTravelSetupV227(invalid), false);
  const old = W.replayOpenTravelV227("sand_skimmer", { energy: 100, condition: 100 }, legacy, [[0, 0, 0, 3]]);
  assert.equal("rulesVersion" in old, false);
  assert.equal(old.hound.order, "recall");
  const oldOrders = [];
  const oldCommand = W.recordTravelHoundOrderV227(old, oldOrders, "track");
  assert.equal("rulesVersion" in oldCommand, false);
  assert.deepEqual(oldOrders, [], "a legacy state is not silently upgraded to a V2 journal");
  const full = Array.from({ length: 20000 }, () => ({ tick: 0, order: "recall" }));
  const newTrip = W.createOpenWorldV225("sand_skimmer", { companions: [hound], rulesVersion: 2 });
  const refused = W.recordTravelHoundOrderV227(newTrip, full, "track");
  assert.equal(full.length, 20000);
  assert.deepEqual(refused.hound, newTrip.hound, "a command outside the recordable limit is not played");
  assert.match(refused.log, /relevé des ordres est plein/);
});
