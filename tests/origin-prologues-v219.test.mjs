import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const P = homeworldSceneSsrV78().load("app/game/systems/originProloguesV219.ts");
const L = homeworldSceneSsrV78().load("app/game/systems/originPrologueLayoutsV219.ts");

export function solvePrologue(missionId, choice) {
  const key = r => [r.x, r.y, r.turn % 60, r.alarms, r.hits, r.done.join("")].join("|");
  let frontier = [[P.prologueStartV219(missionId, choice), []]]; const seen = new Set();
  for (let depth = 0; depth < 70 && frontier.length; depth++) {
    const next = [];
    for (const [r, path] of frontier) for (const a of P.PROLOGUE_ACTIONS_V219) {
      const n = P.prologueActV219(r, a);
      if (n.phase === "success") return [...path, a];
      if (n.phase !== "play" || n === r) continue;
      const k = key(n); if (seen.has(k)) continue; seen.add(k); next.push([n, [...path, a]]);
    }
    frontier = next.slice(0, 40000);
  }
  return null;
}

test("V219 : 30 missions, plans rectangulaires, objets présents, intentions du classeur", () => {
  for (const o of P.ORIGIN_PROLOGUE_IDS_V219) for (const id of P.prologueMissionIdsV219(o)) {
    const l = L.ORIGIN_PROLOGUE_LAYOUTS_V219[id], s = P.prologueSceneV219(id);
    assert.ok(l && s, id);
    assert.ok(l.rows.every(r => r.length === l.rows[0].length), id + " largeur");
    for (const k of Object.keys(l.objects)) assert.ok(l.rows.some(r => r.includes(k)), id + " objet " + k);
    assert.ok(P.prologueLinesV219(id, "OUV").length > 0, id + " ouverture");
  }
});

for (const o of ["O1", "O2", "O3", "O4", "O5"]) test("V219 : chaque intention de " + o + " se gagne au clavier", () => {
  for (const id of P.prologueMissionIdsV219(o)) for (const c of P.prologueSceneV219(id).choices) {
    const path = solvePrologue(id, c.id);
    assert.ok(path, id + " " + c.id + " insoluble");
    assert.equal(P.replayPrologueV219(id, c.id, path).phase, "success");
  }
});

test("V219 : registre — ordre des missions, résolu séparé du succès, renoncement", () => {
  let origin = { originId: "O1", source: "creation", consumed: [] };
  assert.equal(P.prologueCurrentV219(origin, false), null, "prologue commun requis");
  assert.equal(P.prologueCurrentV219(origin, true), "O1-M01");
  const win = P.replayPrologueV219("O1-M01", "A", solvePrologue("O1-M01", "A"));
  const rec = P.recordPrologueV219(origin, win, true);
  assert.ok(rec.ok);
  origin = rec.state;
  assert.deepEqual(P.prologueMissionStateV219(origin, "O1-M01"), { missionId: "O1-M01", resolved: true, success: true, choice: "A" });
  assert.equal(P.prologueCurrentV219(origin, true), "O1-M02");
  assert.equal(P.recordPrologueV219(origin, win, true).ok, false, "aucune réécriture");
  let fail = P.prologueStartV219("O1-M02", "A");
  while (fail.phase === "play") fail = P.prologueActV219(fail, "wait");
  assert.equal(fail.phase, "failed");
  assert.equal(P.recordPrologueV219(origin, { ...fail, phase: "success" }, true).ok, false, "issue falsifiée refusée");
  assert.equal(P.recordPrologueV219(origin, fail, true).ok, false, "un échec sans renoncement n'écrit rien");
  const gave = P.recordPrologueV219(origin, fail, true, true);
  assert.ok(gave.ok);
  assert.deepEqual(P.prologueMissionStateV219(gave.state, "O1-M02").success, false);
  assert.equal(P.prologueCurrentV219({ originId: "O6", source: "creation", consumed: [] }, true), null, "O6 a ses scènes propres");
});

test("V219 : geste interdit sur un mannequin attaché (O4-M03)", () => {
  let r = P.prologueStartV219("O4-M03", "A");
  for (const a of ["down", "right"]) r = P.prologueActV219(r, a);
  r = P.prologueActV219(r, "act");
  assert.equal(r.alarms >= 1, true);
});
