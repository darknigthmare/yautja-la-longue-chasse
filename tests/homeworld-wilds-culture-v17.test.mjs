import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const loader = homeworldSceneSsrV78();
const W = loader.load("app/game/systems/homeworldOpenWorldV225.ts");
const R = loader.load("app/game/systems/homeworldWildsV229.ts");
const owner = "2026-12-05T00:00:00.000Z";
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const hound = { kind: "hound", id: "breche", name: "Brèche", bond: 80 };
const recruits = [
  { kind: "recruit", id: "cold-trace", name: "Trace Froide", bond: 100 },
  { kind: "recruit", id: "ash-scar", name: "Balafre de Cendre", bond: 100 },
];
const elite = W.allEnemiesV229().find(e => e.tier === "élite" && e.behavior === "ambush");

function encounter(key, { hp = 5, phase = "retreat", companions = [], net = true } = {}) {
  // Recovered V17 behavior applies to new trips; unversioned journals retain their historical simulation.
  const s = W.createOpenWorldV225(W.OPEN_FOOT_ID_V227, { companions, net, rulesVersion: 2 });
  const def = W.enemyDefV227(key);
  const home = W.lifeAnchorV227(def.region, def.at);
  const e = { ...s.enemies[key], x: home.x + 100, y: home.y, hp, phase, cool: 2 };
  return {
    ...s, x: e.x + 30, y: e.y, enemies: { [key]: e },
    companions: s.companions.map(c => ({ ...c, x: e.x + 30, y: e.y })),
    hound: s.hound ? { ...s.hound, order: "track", marked: null } : null,
  };
}

function settleAndReload(end, runId, reserveCeded = false) {
  const settled = R.settleWildsV229(null, owner, runId, end, { reserveCeded });
  assert.ok(settled);
  const restored = R.normalizeWildsV229(JSON.parse(JSON.stringify(settled.state)), owner);
  assert.deepEqual(restored, settled.state, "le registre conserve le résultat au rechargement");
  assert.equal(R.settleWildsV229(restored, owner, runId, end, { reserveCeded }), null);
  return settled;
}

test("culture V17 : un Yautja du camp et une houle ne deviennent pas des bêtes de réserve", () => {
  for (const key of ["ruines-badbloods#0", "rivage-houle"]) {
    const r = W.stepOpenWorldV225(encounter(key), { ...idle, interact: true });
    assert.deepEqual(r.state.captured, [], key);
    assert.equal(r.events.some(e => e.type === "enemy-captured"), false, key);
    assert.deepEqual(r.state.takes, [], "le retrait ne devient pas non plus une mise à mort");
    const settled = settleAndReload(r.state, "refused-" + key.replace("#", "-"), true);
    assert.deepEqual(settled.capturedForReserve, []);
    assert.deepEqual(settled.state.captives, []);
    assert.equal(settled.honorDelta, 0);
  }
});

test("culture V17 : la bête capturée reste vivante dans l'événement et dans le rapport", () => {
  const key = "piliers-traqueur-1";
  const r = W.stepOpenWorldV225(encounter(key), { ...idle, interact: true });
  assert.deepEqual(r.state.captured, [key]);
  assert.equal(r.state.kills, 0);
  assert.deepEqual(r.state.takes, []);
  assert.ok(r.events.some(e => e.type === "enemy-captured" && e.enemy === key));
  assert.equal(r.events.some(e => e.type === "enemy-down"), false);
  const kept = settleAndReload(r.state, "capture-reserve-001", true);
  assert.deepEqual(kept.capturedForReserve, [key]);
  assert.equal(kept.state.tally.captures, 1);
  assert.deepEqual(kept.state.trophies, []);
  assert.equal(kept.honorDelta, 0);
  const released = settleAndReload(r.state, "capture-release-001");
  assert.equal(released.state.tally.released, 1);
  assert.deepEqual(released.state.captives, []);
  assert.ok(released.lines.some(line => line.includes("relâchées")));
});

test("culture V17 : une seule action de filet immobilise une seule bête", () => {
  const s = encounter("piliers-traqueur-1");
  s.enemies["piliers-traqueur-2"] = { ...s.enemies["piliers-traqueur-1"], x: s.x + 10 };
  const r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.deepEqual(r.state.captured, ["piliers-traqueur-1"]);
  assert.equal(r.events.filter(e => e.type === "enemy-captured").length, 1);
  assert.equal(r.state.enemies["piliers-traqueur-2"].phase, "retreat");
});

test("culture V17 : la recrue qui termine après le coup du joueur garde sa prise", () => {
  const s = encounter(elite.id, { hp: 34.1, phase: "attack", companions: recruits });
  const r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.equal(r.state.takes.length, 1);
  assert.equal(r.state.takes[0].by, "recruit");
  assert.equal(r.events.find(e => e.type === "enemy-down")?.by, "Trace Froide",
    "ni le coup de 34 du joueur, ni la deuxième recrue ne reprennent le mérite du coup fatal");
  const settled = settleAndReload(r.state, "recruit-finisher-001");
  assert.equal(settled.state.tally.shared, 1);
  assert.equal(settled.state.tally.worthy, 0);
  assert.deepEqual(settled.state.trophies, []);
  assert.equal(settled.honorDelta, 0);
  assert.ok(Object.values(settled.state.materials).some(n => n > 0), "le partage de matériaux prévu reste possible");
});

test("culture V17 : la première morsure fatale garde son auteur malgré les soutiens suivants", () => {
  const s = encounter(elite.id, { hp: .1, phase: "attack", companions: [hound, ...recruits] });
  const r = W.stepOpenWorldV225(s, idle);
  assert.equal(r.state.takes.length, 1);
  assert.equal(r.state.takes[0].by, "hound");
  assert.equal(r.events.find(e => e.type === "enemy-down")?.by, "Brèche");
  const settled = settleAndReload(r.state, "hound-finisher-001");
  assert.equal(settled.state.trophies.length, 1);
  assert.equal(settled.state.trophies[0].by, "hound");
  assert.ok(settled.lines.some(line => line.includes("abattu par ton chien")));
  assert.equal(settled.state.tally.shared, 0);
});

test("culture V17 : le coup fatal du joueur n'est pas réattribué à un soutien", () => {
  const s = encounter(elite.id, { hp: 10, phase: "attack", companions: [hound, ...recruits] });
  const r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.equal(r.state.takes[0].by, "player");
  assert.equal(r.events.find(e => e.type === "enemy-down")?.by, "toi");
  const settled = settleAndReload(r.state, "player-finisher-001");
  assert.equal(settled.state.trophies[0].by, "player");
  assert.equal(settled.state.tally.worthy, 1);
});

test("culture V17 : les ordres du chien sont rejoués dans leur ordre jusqu'au retour", () => {
  const setup = { companions: [hound], convoy: null, expeditions: [], rulesVersion: 2, houndOrders: [] };
  const segments = [];
  let live = W.createOpenWorldV225(W.OPEN_FOOT_ID_V227, { companions: setup.companions, rulesVersion: setup.rulesVersion });
  live = W.recordTravelHoundOrderV227(live, setup.houndOrders, "track");
  assert.ok(live.hound.marked, "une harde proche a réellement été repérée depuis les Forges");
  live = W.recordTravelHoundOrderV227(live, setup.houndOrders, "attack");
  for (let i = 0; i < 600; i++) {
    W.encodeTravelInputV227(segments, idle);
    live = W.stepOpenWorldV225(live, idle).state;
  }
  assert.ok(live.hound.down.length > 0, "le chien a atteint et abattu la bête marquée");
  live = W.recordTravelHoundOrderV227(live, setup.houndOrders, "track");
  assert.equal(setup.houndOrders.at(-1).tick, 600, "dernier ordre avant le retour, sans pas supplémentaire");
  const savedSetup = JSON.parse(JSON.stringify(setup));
  assert.equal(W.validTravelSetupV227(savedSetup), true);
  assert.equal(W.validTravelSegmentsV227(segments), true);
  const replay = W.replayOpenTravelV227(W.OPEN_FOOT_ID_V227, { energy: 100, condition: 100 }, savedSetup, segments);
  assert.deepEqual(replay, live);
  const report = settleAndReload(replay, "hound-replay-001");
  assert.equal(report.houndBond, 1 + live.hound.down.length);
  const old = W.replayOpenTravelV227(W.OPEN_FOOT_ID_V227, { energy: 100, condition: 100 }, { companions: [hound], convoy: null, expeditions: [] }, segments);
  assert.equal(old.hound.order, "recall", "un ancien relevé sans ordres n'invente aucune chasse du chien");
  assert.deepEqual(old.hound.down, []);
});

test("culture V17 : les ordres rejoués restent soumis au lien et à la validation du relevé", () => {
  const setup = { companions: [{ ...hound, bond: 10 }], convoy: null, expeditions: [], rulesVersion: 2,
    houndOrders: [{ tick: 0, order: "track" }, { tick: 0, order: "attack" }] };
  assert.equal(W.validTravelSetupV227(setup), true);
  const replay = W.replayOpenTravelV227(W.OPEN_FOOT_ID_V227, { energy: 100, condition: 100 }, setup, [[0, 0, 0, 1]]);
  assert.equal(replay.hound.order, "recall");
  assert.deepEqual(replay.hound.down, []);
  for (const houndOrders of [null, [{}], [{ tick: -1, order: "track" }], [{ tick: .5, order: "track" }],
    [{ tick: 0, order: "invented" }], [{ tick: 2, order: "track" }, { tick: 1, order: "recall" }],
    [{ tick: W.OPEN_TRAVEL_MAX_TICKS_V227 + 1, order: "track" }]]) {
    assert.equal(W.validTravelSetupV227({ ...setup, houndOrders }), false, JSON.stringify(houndOrders));
  }
});

test("culture V17 : l'effondrement interrompt la riposte et le repos au village", () => {
  const key = "piliers-traqueur-1";
  const village = W.lifePoiPositionV227("piliers-branches");
  const s = encounter(key, { hp: 10, phase: "attack" });
  Object.assign(s, village, { health: 1, hitCooldownLife: 1 });
  Object.assign(s.enemies[key], { x: s.x + 20, y: s.y, cool: 0 });
  const r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.equal(r.state.health, 0);
  assert.equal(r.events.filter(e => e.type === "down").length, 1);
  assert.equal(r.events.some(e => e.type === "rest" || e.type === "enemy-down"), false);
  assert.deepEqual(r.state.takes, []);
  assert.equal(r.state.enemies[key].hp, 10, "le chasseur effondré ne donne pas une dernière frappe automatique");
  const commands = [];
  assert.equal(W.recordTravelHoundOrderV227(r.state, commands, "attack"), r.state);
  assert.deepEqual(commands, []);
});

test("culture V17 : un danger naturel déclenche aussi le retour après effondrement", () => {
  const s = encounter("verre-fouisseur-1");
  s.tick = 900;
  s.health = .001;
  assert.equal(W.hazardActiveV225(W.regionAtV225(s), s.tick), true);
  assert.equal(W.onRoadV225(s, s.openTrails), null);
  const r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.equal(r.state.health, 0);
  assert.equal(r.events.filter(e => e.type === "down").length, 1);
  assert.deepEqual(r.state.captured, []);
  assert.deepEqual(r.state.takes, []);
  assert.equal(r.state.speed, 0);
});
