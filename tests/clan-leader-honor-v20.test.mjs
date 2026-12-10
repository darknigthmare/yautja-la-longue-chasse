import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const cl = qa.load("app/game/systems/clanLeaderV212.ts");
const qd = qa.load("app/game/systems/queenDescent.ts");
const saves = qa.load("app/game/save.ts");
const owner = "2026-12-06T10:00:00.000Z";
const elder = { owner, rank: "elder", honor: 12_000, reserveSurveyArchived: true };
const lowHonor = { ...elder, honor: 11_999 };
const act = (state, command, ctx = elder) => {
  const result = cl.actClanLeaderV212(state, command, ctx);
  assert.equal(result.ok, true, result.message);
  return result.state;
};

// Elder eligibility is a fixture; the three written hives are actually played.
let writtenHives = cl.emptyClanLeaderV212(owner);
for (const hive of cl.WRITTEN_HIVES_V212) {
  for (let guard = 0; guard < 600 && !writtenHives.hives[hive.id]?.crest; guard++) {
    const current = writtenHives.hives[hive.id], run = current?.descent.run;
    const action = !run ? "enter" : run.enemyHealth === 0 ? run.floor >= 5 ? "extract" : "advance"
      : run.lane === qd.queenDescentDanger(run.floor, run.turn).opening ? "strike" : "guard";
    writtenHives = act(writtenHives, { type: "hive", hiveId: hive.id, action, revision: current?.descent.revision ?? 0 });
  }
  assert.ok(writtenHives.hives[hive.id]?.crest);
}
const choose = path => act(structuredClone(writtenHives), { type: "choose-path", path });
const counter = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
function nextDuelAction(state) {
  const view = state.duels.at(-1), id = state.path === "defi" ? "defi" : "succession-" + state.duels.length;
  const duel = cl.CLAN_DUELS_V212[id];
  return view.phase === "decision" ? "spare" : view.opening ? "strike"
    : counter[duel.cues[(duel.vitality - view.targetHealth) % duel.cues.length].kind];
}
function playUntil(state, finished) {
  for (let guard = 0; guard < 100 && !finished(state); guard++) state = act(state, { type: "duel", action: nextDuelAction(state) });
  assert.ok(finished(state));
  return state;
}
function roundTrip(state, honor = lowHonor.honor) {
  const save = saves.defaultSave(owner);
  save.profile.honor = honor;
  save.clanLeaderV212 = state;
  const imported = saves.parseSaveImport(saves.exportSave(save));
  assert.equal(imported.failure, null);
  assert.equal(imported.save.profile.honor, honor);
  assert.deepEqual(imported.save.clanLeaderV212, state);
  return imported.save.clanLeaderV212;
}
function locked(state, commands) {
  const before = structuredClone(state);
  assert.equal(cl.clanLeaderAccessV212(state, lowHonor).paths, false);
  for (const command of commands) {
    const result = cl.actClanLeaderV212(state, command, lowHonor);
    assert.equal(result.ok, false, "the current honor must lock " + command.type);
    assert.match(result.message, /Honneur : 11999 \/ 12000/);
    assert.deepEqual(state, before, "a refusal preserves every recorded gesture");
  }
}

test("V20 : la fondation se reverrouille après une perte d’honneur et reprend avec les mêmes fidèles", () => {
  let state = act(choose("fondation"), { type: "recruit", followerId: "saar" });
  state = roundTrip(state);
  locked(state, [{ type: "recruit", followerId: "vek" }, { type: "declare", name: "Les Veilleurs" }]);
  state = act(state, { type: "recruit", followerId: "vek" });
  state = roundTrip(state);
  locked(state, [{ type: "declare", name: "Les Veilleurs" }]);
  state = act(state, { type: "declare", name: "Les Veilleurs" });
  assert.equal(state.leads, true);
  assert.deepEqual(state.followers, ["saar", "vek"]);
});

test("V20 : le défi garde son ouverture puis sa décision, sans accorder le titre sous le seuil", () => {
  let state = choose("defi");
  state = act(state, { type: "duel", action: nextDuelAction(state) });
  assert.equal(state.duels[0].opening, true);
  state = roundTrip(state);
  locked(state, [{ type: "duel", action: "strike" }]);
  state = playUntil(state, value => value.duels.at(-1).phase === "decision");
  state = roundTrip(state);
  locked(state, [{ type: "duel", action: "spare" }, { type: "duel", action: "finish" }]);
  assert.equal(state.leads, false);
  state = act(state, { type: "duel", action: "spare" });
  assert.equal(state.leads, true);
});

test("V20 : la succession conserve le premier duel gagné et reprend le second au seuil retrouvé", () => {
  let state = playUntil(choose("succession"), value => value.duels.length === 2);
  const firstWon = structuredClone(state.duels[0]);
  assert.equal(firstWon.phase, "honored");
  state = roundTrip(state);
  locked(state, [{ type: "duel", action: nextDuelAction(state) }]);
  state = playUntil(state, value => value.leads);
  assert.deepEqual(state.duels[0], firstWon);
  assert.equal(state.leads, true);
});

test("V20 : un titre déjà gagné et sa réserve restent acquis après perte d’honneur et export/import", () => {
  let state = playUntil(choose("defi"), value => value.leads);
  state = roundTrip(state, 0);
  assert.match(cl.clanLeaderTitleV212(state), /^Clan Leader/);
  state = act(state, { type: "claim-reserve" }, { ...elder, honor: 0 });
  state = roundTrip(state, 0);
  assert.equal(state.leads, true);
  assert.equal(state.reserveCeded, true);
});

test("V20 : les ruches préparatoires restent accessibles à Elder avant les 12 000 d’honneur", () => {
  const state = act(null, { type: "hive", hiveId: cl.WRITTEN_HIVES_V212[0].id, action: "enter", revision: 0 }, lowHonor);
  assert.ok(state.hives[cl.WRITTEN_HIVES_V212[0].id].descent.run);
  assert.equal(state.path, null);
});

test("V20 : le panneau montre le verrou de la fondation et désactive les gestes sans effacer les fidèles", () => {
  const state = act(choose("fondation"), { type: "recruit", followerId: "saar" });
  const html = qa.render("app/game/ClanLeaderPanelV212.tsx", { state, ctx: lowHonor, disabled: false, onCommand: () => ({ ok: false, message: "unused SSR" }) });
  assert.match(html, /Voie suspendue/);
  assert.match(html, /Honneur : 11999 \/ 12000/);
  assert.match(html, /Ceux qui te suivent \(1\)/);
  const controls = [...html.matchAll(/<(button|input)\b[^>]*>/g)].map(match => match[0]);
  assert.equal(controls.length, 6);
  for (const control of controls) assert.match(control, /\bdisabled=""/, control);
  const resumed = qa.render("app/game/ClanLeaderPanelV212.tsx", { state, ctx: elder, disabled: false, onCommand: () => ({ ok: true, message: "unused SSR" }) });
  assert.doesNotMatch(resumed, /Voie suspendue/);
  assert.match(resumed, /<button type="button">Vek/);
});
