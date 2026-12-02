import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const W = homeworldSceneSsrV78().load("app/game/systems/homeworldOpenWorldV225.ts");
const C = homeworldSceneSsrV78().load("app/game/systems/mobility/catalogue.ts");
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const SKIMMER = "sand_skimmer";

/** Pilote simple : vise un point, freine à l'arrivée. */
function driveTo(s, target, max = 60 * 240) {
  for (let i = 0; i < max; i++) {
    const want = Math.atan2(target.y - s.y, target.x - s.x);
    const diff = Math.atan2(Math.sin(want - s.heading), Math.cos(want - s.heading));
    const d = Math.hypot(target.x - s.x, target.y - s.y);
    if (d < 120) { for (let k = 0; k < 120 && Math.abs(s.speed) > 2; k++) s = W.stepOpenWorldV225(s, { ...idle, brake: true }).state; return s; }
    s = W.stepOpenWorldV225(s, { ...idle, throttle: Math.abs(diff) > 1.2 ? 0 : 1, steer: Math.abs(diff) < .05 ? 0 : diff > 0 ? 1 : -1 }).state;
  }
  return s;
}

test("V225 : dix régions placées par climat, routes depuis la capitale, sentiers ouverts par expédition", () => {
  assert.equal(W.OPEN_REGIONS_V225.length, 10);
  const r = id => W.openRegionV225(id).gate;
  assert.ok(r("cold-crown").y < W.OPEN_WORLD_V225.capital.y, "froid au nord");
  assert.ok(r("leviathan-coast").x < W.OPEN_WORLD_V225.capital.x, "eau à l'ouest");
  assert.ok(r("ash-marches").y > W.OPEN_WORLD_V225.capital.y, "chaleur au sud");
  assert.ok(r("forbidden-reserve").x > W.OPEN_WORLD_V225.capital.x, "Réserve à l'est");
  for (const g of W.OPEN_REGIONS_V225) assert.equal(W.regionAtV225(g.gate).id, g.id);
  for (const [a, b] of W.openRoadsV225()) for (let t = 0; t <= 1; t += .05)
    assert.equal(W.openCollisionV225({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }), false, "route dégagée");
  assert.equal(W.frontierTrailOpenV225(["cold-crown", "storm-chain"], { "cold-crown": {} }), false);
  assert.equal(W.frontierTrailOpenV225(["cold-crown", "storm-chain"], { "cold-crown": {}, "storm-chain": {} }), true);
  const s = W.createOpenWorldV225(SKIMMER, { expeditions: { "cold-crown": 1, "storm-chain": 1 } });
  assert.deepEqual(s.openTrails, [["cold-crown", "storm-chain"]]);
});

test("V225 : on roule de la capitale jusqu'à la porte du Désert de Verre et on y entre", () => {
  let s = W.createOpenWorldV225(SKIMMER);
  s = driveTo(s, W.openRegionV225("glass-desert").gate);
  assert.ok(s.visited.includes("glass-desert"));
  const out = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.deepEqual(out.events.find(e => e.type === "gate"), { type: "gate", regionId: "glass-desert" });
});

test("V225 : convoi des Forges chargé puis livré aux Grottes Thermiques", () => {
  let s = W.createOpenWorldV225(SKIMMER, { convoy: "forge-delivery" });
  const conv = W.OPEN_CONVOYS_V225[0];
  s = driveTo(s, conv.from);
  let r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.ok(r.events.some(e => e.type === "convoy-loaded"), r.state.log);
  s = driveTo(r.state, conv.to, 60 * 400);
  r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.ok(r.events.some(e => e.type === "convoy-delivered"), "livré");
});

test("V225 : chien — ordres selon le lien, pister puis attaquer une harde", () => {
  const hound = { kind: "hound", id: "breche", name: "Brèche", bond: 80 };
  let s = W.createOpenWorldV225(SKIMMER, { companions: [hound] });
  const herd = W.OPEN_HERDS_V225.find(h => h.region === "leviathan-coast");
  s = driveTo(s, herd.anchor);
  s = W.orderHoundV225(s, "track");
  assert.ok(s.hound.marked);
  s = W.orderHoundV225(s, "attack");
  let downed = false;
  for (let i = 0; i < 60 * 60 && !downed; i++) { const r = W.stepOpenWorldV225(s, { ...idle, brake: true }); s = r.state; downed = r.events.some(e => e.type === "hound"); }
  assert.ok(downed);
  const weak = W.orderHoundV225(W.createOpenWorldV225(SKIMMER, { companions: [{ ...hound, bond: 10 }] }), "track");
  assert.match(weak.log, /ne connaît pas encore/);
});

test("V225 : aisance de terrain lue dans le catalogue", () => {
  const desert = W.openRegionV225("glass-desert");
  assert.equal(W.affinityV225(SKIMMER, desert), C.mobilityDefinition(SKIMMER).biomes.some(b => desert.affinity.includes(b) || b.startsWith("tous biomes")) ? 1 : 0);
});
