import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const W = homeworldSceneSsrV78().load("app/game/systems/homeworldOpenWorldV225.ts");
const LIFE = homeworldSceneSsrV78().load("app/game/systems/openWorldLifeV227.ts");
const LEDGER = homeworldSceneSsrV78().load("app/game/systems/mobility/ledger.ts");
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };

function driveTo(s, target, segs, max = 60 * 300) {
  for (let i = 0; i < max; i++) {
    const d = Math.hypot(target.x - s.x, target.y - s.y);
    const want = Math.atan2(target.y - s.y, target.x - s.x), diff = Math.atan2(Math.sin(want - s.heading), Math.cos(want - s.heading));
    const input = d < 110 ? { ...idle, brake: true } : { ...idle, throttle: Math.abs(diff) > 1.2 ? 0 : 1, steer: Math.abs(diff) < .05 ? 0 : diff > 0 ? 1 : -1 };
    if (d < 110 && Math.abs(s.speed) < 2) return s;
    if (segs) W.encodeTravelInputV227(segs, input);
    s = W.stepOpenWorldV225(s, input).state;
    if (s.condition <= 0 || s.health <= 0) return s;
  }
  return s;
}

test("V227 : peu d'ennemis par région, chacun à sa place (désert : 3 fouisseurs, aucun ailleurs)", () => {
  const byRegion = {};
  for (const e of LIFE.LIFE_ENEMIES_V227) byRegion[e.region] = (byRegion[e.region] ?? 0) + e.count;
  for (const n of Object.values(byRegion)) assert.ok(n <= 5, "pas de foule");
  assert.equal(LIFE.LIFE_ENEMIES_V227.filter(e => e.region === "glass-desert").every(e => e.behavior === "burrow"), true);
  for (const e of LIFE.LIFE_ENEMIES_V227) assert.equal(W.regionAtV225(W.lifeAnchorV227(e.region, e.at))?.id, e.region, e.id + " sur son territoire");
  for (const p of LIFE.LIFE_POIS_V227) assert.equal(W.regionAtV225(W.lifeAnchorV227(p.region, p.at))?.id, p.region, p.id + " sur son territoire");
});

test("V227 : le fouisseur reste caché, prévient (tremblement), puis jaillit", () => {
  const key = "verre-fouisseur-1", anchor = W.lifeAnchorV227("glass-desert", { f: .18, side: 600 });
  let s = { ...W.createOpenWorldV225("sand_skimmer"), x: anchor.x + 300, y: anchor.y };
  let r = W.stepOpenWorldV225(s, idle);
  assert.ok(r.events.some(e => e.type === "threat" && e.enemy === key));
  s = r.state;
  assert.equal(s.enemies[key].phase, "warning");
  for (let i = 0; i < 95; i++) s = W.stepOpenWorldV225(s, idle).state;
  assert.equal(s.enemies[key].phase, "attack");
});

test("V227 : à pied, on frappe une bête (E) ; village = repos ; lieux découverts", () => {
  const anchor = W.lifeAnchorV227("pillar-jungle", { f: .2, side: 400 });
  let s = { ...W.createOpenWorldV225(W.OPEN_FOOT_ID_V227), x: anchor.x + 200, y: anchor.y };
  let down = false, fled = false;
  for (let i = 0; i < 60 * 20 && !down && !fled; i++) { const r = W.stepOpenWorldV225(s, { ...idle, interact: true }); s = r.state; down = r.events.some(e => e.type === "enemy-down"); fled = s.enemies["piliers-traqueur-1"].phase === "retreat"; if (s.health <= 0) break; }
  assert.ok(down || fled, "la bête tombe ou rompt, blessée");
  assert.ok(s.health > 0);
  const village = W.lifePoiPositionV227("piliers-branches");
  let v = { ...W.createOpenWorldV225(W.OPEN_FOOT_ID_V227), x: village.x, y: village.y, energy: 20, health: 40 };
  const r = W.stepOpenWorldV225(v, { ...idle, interact: true });
  assert.ok(r.events.some(e => e.type === "rest"));
  assert.equal(r.state.health, 100);
  assert.ok(r.state.discovered.includes("piliers-branches"));
});

test("V227 : convoi attaqué par des pillards, les recrues le défendent", () => {
  const recruits = [{ kind: "recruit", id: "cold-trace", name: "Trace Froide", bond: 100 }, { kind: "recruit", id: "ash-scar", name: "Balafre de Cendre", bond: 100 }];
  let s = W.createOpenWorldV225("sand_skimmer", { convoy: "dunes-crossing", companions: recruits });
  s = { ...s, convoy: { ...s.convoy, loaded: true }, x: 6000, y: 6200 };
  let raid = false, repelled = false;
  for (let i = 0; i < 60 * 60 && !repelled; i++) {
    const r = W.stepOpenWorldV225(s, { ...idle, brake: true }); s = r.state;
    raid ||= r.events.some(e => e.type === "raid"); repelled = s.raid === "repelled";
  }
  assert.ok(raid, "attaque déclenchée");
  assert.ok(repelled || s.raid === "lost", "issue de l'attaque");
});

test("V227 : la traversée est rejouée par le registre (usure et énergie inscrites)", () => {
  const owner = "2026-01-01T00:00:00.000Z";
  const setup = { companions: [], convoy: null, expeditions: [] };
  const segs = [];
  driveTo(W.createOpenWorldV225("sand_skimmer", { energy: 80, condition: 90 }), W.openRegionV225("ash-marches").gate, segs, 60 * 30);
  const end = W.replayOpenTravelV227("sand_skimmer", { energy: 80, condition: 90 }, setup, segs);
  assert.ok(end.distance > 0);
  assert.ok(W.validTravelSegmentsV227(segs));
  assert.equal(W.validTravelSegmentsV227([[2, 0, 0, 1]]), false);
  assert.ok(LEDGER.inspectMobilityLedger);
});
