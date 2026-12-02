import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const W = homeworldSceneSsrV78().load("app/game/systems/homeworldOpenWorldV225.ts");
const R = homeworldSceneSsrV78().load("app/game/systems/homeworldWildsV229.ts");
const LIFE = homeworldSceneSsrV78().load("app/game/systems/openWorldLifeV227.ts");
const owner = "2026-01-01T00:00:00.000Z";
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const take = (o) => ({ enemy: "camp-x", label: "Bête", region: "glass-desert", by: "player", tier: "commun", level: 5, materials: ["os"], raider: false, tick: 1, ...o });
const end = (o) => ({ ...W.createOpenWorldV225("sand_skimmer"), ...o });

test("V229 : densité de monde partagé — bestiaire régional, camps nombreux mais tous sur leur territoire", () => {
  const all = W.allEnemiesV229();
  const total = all.reduce((n, e) => n + e.count, 0);
  assert.ok(total >= 150, "monde peuplé : " + total);
  for (const e of all) assert.equal(W.regionAtV225(W.lifeAnchorV227(e.region, e.at))?.id, e.region, e.id);
  for (const [region, list] of Object.entries(LIFE.BESTIARY_V229)) {
    assert.deepEqual(list.map(s => s.tier).sort(), ["commun", "meute", "nommé", "élite"].sort(), region);
    assert.equal(all.filter(e => e.region === region && e.tier === "nommé").length, 1, region + " : une bête nommée");
  }
});

test("V229 : code d'honneur — trophée au tueur, rien pour la prise d'une recrue, Bad Blood = Enforcer, plafond par espèce", () => {
  const takes = [take({ tier: "élite", enemy: "camp-a", label: "Fouisseur ancien" }), take({ by: "recruit", tier: "élite", enemy: "camp-b" }),
    take({ by: "hound", tier: "nommé", enemy: "nomme-reine", label: "Reine" }), take({ raider: true, label: "Pillard Bad Blood", enemy: "pillard#0" }),
    ...[1, 2, 3, 4, 5].map(i => take({ enemy: "camp-c#" + i }))];
  const r = R.settleWildsV229(null, owner, "run-00000001", end({ takes, prayed: ["cendre-autel"], looted: ["verre-epave"], captured: ["camp-z"] }), { reserveCeded: false });
  assert.deepEqual(r.state.trophies.map(t => [t.id, t.by]), [["camp-a", "player"], ["nomme-reine", "hound"]]);
  assert.equal(r.state.tally.shared, 1);
  assert.equal(r.state.tally.badBloods, 1);
  const expected = 4 * 5 + 10 * 5 + 15 + 3 * 5 + 5;
  assert.equal(r.honorDelta, expected, "élite + nommé + Bad Blood + 3 communes (plafond) + sanctuaire");
  assert.equal(r.state.materials["métal récupéré"], 3);
  assert.equal(r.state.tally.released, 1, "sans réserve, la capture est relâchée");
  assert.equal(R.settleWildsV229(r.state, owner, "run-00000001", end({ takes }), { reserveCeded: false }), null, "une traversée ne se règle qu'une fois");
  const again = R.settleWildsV229(r.state, owner, "run-00000002", end({ takes: [take({ by: "player", tier: "nommé", enemy: "nomme-reine" })], prayed: ["cendre-autel"], captured: ["camp-z"] }), { reserveCeded: true });
  assert.equal(again.state.trophies.filter(t => t.id === "nomme-reine").length, 1, "la bête nommée n'a qu'un trophée");
  assert.deepEqual(again.capturedForReserve, ["camp-z"]);
  assert.equal(again.honorDelta, 10 * 5, "sanctuaire déjà honoré");
  assert.ok(R.normalizeWildsV229(JSON.parse(JSON.stringify(again.state)), owner));
});

test("V229 : filet sur une bête blessée qui fuit ; réapparition du camp ; charge montée au lien 75", () => {
  const key = Object.keys(W.createOpenWorldV225(W.OPEN_FOOT_ID_V227).enemies).find(k => W.enemyDefV227(k).capturable && W.enemyDefV227(k).tier === "commun" && W.enemyDefV227(k).behavior === "ambush");
  let s = W.createOpenWorldV225(W.OPEN_FOOT_ID_V227, { net: true });
  const e = s.enemies[key];
  s = { ...s, x: e.x + 40, y: e.y, enemies: { ...s.enemies, [key]: { ...e, phase: "retreat", hp: 5 } } };
  const r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.deepEqual(r.state.captured, [key.split("#")[0]]);
  assert.equal(r.state.enemies[key].phase, "down");
  assert.ok(r.state.enemies[key].t > r.state.tick, "réapparition programmée");
  const noNet = W.stepOpenWorldV225({ ...s, net: false }, { ...idle, interact: true });
  assert.deepEqual(noNet.state.captured, []);
});

test("V229 : la prise est attribuée (joueur) et enregistrée dans la traversée", () => {
  const key = Object.keys(W.createOpenWorldV225("sand_skimmer").enemies).find(k => W.enemyDefV227(k).tier === "commun");
  let s = W.createOpenWorldV225(W.OPEN_FOOT_ID_V227);
  const e = s.enemies[key];
  s = { ...s, x: e.x + 30, y: e.y, enemies: { ...s.enemies, [key]: { ...e, phase: "attack", hp: 10 } } };
  const r = W.stepOpenWorldV225(s, { ...idle, interact: true });
  assert.equal(r.state.takes.length, 1);
  assert.equal(r.state.takes[0].by, "player");
});
