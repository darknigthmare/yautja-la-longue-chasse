import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const qa = homeworldSceneSsrV78();
const cl = qa.load("app/game/systems/clanLeaderV212.ts");
const qd = qa.load("app/game/systems/queenDescent.ts");
const saves = qa.load("app/game/save.ts");

const owner = "2026-12-01T00:00:00.000Z";
const elder = { owner, rank: "elder", honor: 12_500, reserveSurveyArchived: true };
const act = (s, cmd, ctx = elder) => { const r = cl.actClanLeaderV212(s, cmd, ctx); assert.ok(r.ok, r.message); return r.state; };

/** Joue une ruche écrite jusqu'à la reine du 5e palier, puis remonte. */
function clearHive(s, hiveId) {
  const rev = () => s.hives[hiveId]?.descent.revision ?? 0;
  s = act(s, { type: "hive", hiveId, action: "enter", revision: rev() });
  for (let guard = 0; guard < 400; guard++) {
    const run = s.hives[hiveId].descent.run;
    if (!run) { s = act(s, { type: "hive", hiveId, action: "enter", revision: rev() }); continue; }
    if (run.enemyHealth === 0) {
      if (run.floor >= 5) return act(s, { type: "hive", hiveId, action: "extract", revision: rev() });
      s = act(s, { type: "hive", hiveId, action: "advance", revision: rev() }); continue;
    }
    const p = qd.queenDescentDanger(run.floor, run.turn);
    const action = run.lane === p.opening ? "strike" : "guard"; // tenir sa voie, garde levée, frapper quand l'ouverture passe
    s = act(s, { type: "hive", hiveId, action, revision: rev() });
  }
  throw Error("ruche non terminée");
}
const winDuels = s => {
  const counter = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
  for (let g = 0; g < 200 && !s.leads; g++) {
    const v = s.duels.at(-1), id = s.path === "defi" ? "defi" : "succession-" + s.duels.length, d = cl.CLAN_DUELS_V212[id];
    const action = v.phase === "decision" ? "spare" : v.opening ? "strike" : counter[d.cues[(d.vitality - v.targetHealth) % d.cues.length].kind];
    s = act(s, { type: "duel", action });
  }
  return s;
};

test("V212 : trois ruches écrites, honneur 12 000 et Elder ouvrent les trois voies", () => {
  let s = null;
  assert.equal(cl.actClanLeaderV212(s, { type: "hive", hiveId: "xp-z08-puits", action: "enter", revision: 0 }, elder).ok, false, "ordre des ruches");
  assert.equal(cl.actClanLeaderV212(s, { type: "hive", hiveId: "xp-z05-faille", action: "enter", revision: 0 }, { ...elder, rank: "elite" }).ok, false);
  s = cl.emptyClanLeaderV212(owner);
  for (const h of cl.WRITTEN_HIVES_V212) s = clearHive(s, h.id);
  assert.equal(cl.writtenHivesClearedV212(s), 3);
  assert.equal(cl.actClanLeaderV212(s, { type: "choose-path", path: "defi" }, { ...elder, honor: 11_999 }).ok, false);
  for (const path of ["defi", "succession"]) {
    let p = act(s, { type: "choose-path", path });
    p = winDuels(p);
    assert.ok(p.leads, path);
    assert.match(cl.clanLeaderTitleV212(p), /^Clan Leader/);
    assert.deepEqual(cl.normalizeClanLeaderV212(JSON.parse(JSON.stringify(p)), owner), p);
  }
  let f = act(s, { type: "choose-path", path: "fondation" });
  assert.equal(cl.actClanLeaderV212(f, { type: "declare", name: "Clan des Cendres" }, elder).ok, false, "deux fidèles requis");
  f = act(act(f, { type: "recruit", followerId: "saar" }), { type: "recruit", followerId: "vek" });
  f = act(f, { type: "declare", name: "Clan des <Cendres>" });
  assert.equal(f.clanName, "Clan des Cendres");
  f = act(f, { type: "claim-reserve" });
  assert.equal(f.reserveCeded, true);
  assert.equal(cl.actClanLeaderV212(act(s, { type: "choose-path", path: "defi" }), { type: "claim-reserve" }, elder).ok, false);
});

test("V212 : un titre fabriqué est écarté à la lecture et la sauvegarde reste valide", () => {
  const forged = { ...cl.emptyClanLeaderV212(owner), path: "defi", leads: true, duels: [] };
  assert.equal(cl.normalizeClanLeaderV212(forged, owner), undefined);
  const save = saves.defaultSave(owner);
  const parsed = saves.parseSaveImport(JSON.stringify({ ...save, clanLeaderV212: forged }));
  assert.equal(parsed.failure, null);
  assert.equal(parsed.save.clanLeaderV212, undefined);
});
