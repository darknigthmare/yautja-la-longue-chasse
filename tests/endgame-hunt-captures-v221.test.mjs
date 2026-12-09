import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const qa = homeworldSceneSsrV78();
const E = qa.load("app/game/systems/endgameV213.ts");
const H = qa.load("app/game/systems/earthFieldHunts.ts");
const saves = qa.load("app/game/save.ts");
const owner = "2026-01-01T00:00:00.000Z";
const ctx = completions => ({ owner, clanLeader: true, reserveCeded: true, longMemory: false, successor: false, huntCompletions: completions });
const counter = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
const act = (state, command, context) => {
  const result = E.actEndgameV213(state, command, context);
  assert.equal(result.ok, true, result.message);
  return result.state;
};
function playCapture(state, context) {
  for (let guard = 0; guard < 40 && state.capture?.view.phase === "duel"; guard++) {
    const { view, captive } = state.capture, hunt = E.RESERVE_CAPTIVES_V213[captive].hunt;
    const action = view.opening ? "strike" : counter[H.currentHuntCue(hunt, view).kind];
    state = act(state, { type: "capture", action }, context);
    assert.doesNotMatch(state.capture.view.lastEvent, /lame touche|tombe|abattu|prélevé/i);
  }
  assert.equal(state.capture?.view.phase, "decision");
  return state;
}

test("V221 : une chasse réussie ouvre une capture jouée, sans créer un animal à bord", () => {
  const context = ctx({ "swamp-hydra": 1 });
  assert.equal(E.actEndgameV213(null, { type: "hunt-capture", missionId: "swamp-hydra" }, ctx({ "swamp-hydra": 0 })).ok, false);
  let state = act(null, { type: "hunt-capture", missionId: "swamp-hydra" }, context);
  assert.deepEqual(state.hold, []);
  assert.equal(state.capture.missionId, "swamp-hydra");
  assert.equal(state.huntCaptures, undefined);
  assert.equal(E.actEndgameV213(state, { type: "hunt-capture", missionId: "swamp-hydra" }, context).ok, false, "pas de seconde capture pendant celle jouée");
  assert.equal(E.actEndgameV213(state, { type: "capture", action: "spare" }, context).ok, false, "aucun embarquement avant immobilisation");
  state = playCapture(state, context);
  assert.deepEqual(H.earthHuntActions(state.capture.view, E.RESERVE_CAPTIVES_V213[state.capture.captive].hunt), ["spare"]);
  assert.equal(E.actEndgameV213(state, { type: "capture", action: "finish" }, context).ok, false);
  const imported = saves.parseSaveImport(JSON.stringify({ ...saves.defaultSave(owner), endgameV213: state }));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.endgameV213.capture, state.capture, "l’import conserve la piste et l’immobilisation réelle");
  state = act(imported.save.endgameV213, { type: "capture", action: "spare" }, context);
  assert.deepEqual(state.hold, ["mire-hydra-young"]);
  assert.equal(state.capture, null);
  assert.equal(state.huntCaptures["swamp-hydra"], 1);
  assert.equal(E.actEndgameV213(state, { type: "hunt-capture", missionId: "swamp-hydra" }, context).ok, false, "une seule capture aboutie par piste");
  state = act(state, { type: "release", captive: "mire-hydra-young" }, context);
  assert.deepEqual(state.reserve, ["mire-hydra-young"]);
  assert.ok(E.normalizeEndgameV213(JSON.parse(JSON.stringify(state)), owner));
});

test("V221 : échec ou libération ne fabrique ni captif, ni trophée, ni réussite de capture", () => {
  const context = ctx({ "swamp-hydra": 1 });
  let state = act(null, { type: "hunt-capture", missionId: "swamp-hydra" }, context);
  for (let i = 0; i < 3; i++) state = act(state, { type: "capture", action: "strike" }, context);
  assert.equal(state.capture, null);
  assert.deepEqual(state.hold, []);
  assert.equal(E.huntCapturesLeftV221(state, context, "swamp-hydra"), 1);
  state = playCapture(act(state, { type: "hunt-capture", missionId: "swamp-hydra" }, context), context);
  state = act(state, { type: "capture-release" }, context);
  assert.equal(state.capture, null);
  assert.deepEqual(state.hold, []);
  assert.equal(E.huntCapturesLeftV221(state, context, "swamp-hydra"), 1);
  assert.equal(state.arenaHunts, 0);
  assert.equal(state.dishonor, 0);
});

test("V221 : archives historiques conservées et piste nouvelle liée à sa vraie espèce", () => {
  const historical = { ...E.emptyEndgameV213(owner), hold: ["cryostalker"], reserve: ["mire-hydra-young"],
    huntCaptures: { "swamp-hydra": 1 }, arenaHunts: 2, dishonor: 1 };
  assert.deepEqual(E.normalizeEndgameV213(JSON.parse(JSON.stringify(historical)), owner), historical);
  const context = ctx({ "swamp-hydra": 2 });
  const state = act(historical, { type: "hunt-capture", missionId: "swamp-hydra" }, context);
  assert.equal(E.normalizeEndgameV213({ ...state, capture: { ...state.capture, captive: "mercenary" } }, owner), undefined);
  assert.equal(E.normalizeEndgameV213({ ...state, capture: { ...state.capture, missionId: "inconnue" } }, owner), undefined);
  assert.equal(E.normalizeEndgameV213({ ...state, huntCaptures: { inconnue: 1 } }, owner), undefined);
  for (const id of Object.values(E.HUNT_CAPTIVES_V221)) assert.ok(id in E.RESERVE_CAPTIVES_V213);
});

test("V221 : un retour ne peut consommer la piste d’une autre campagne ou une réussite absente", () => {
  const context = ctx({ "swamp-hydra": 1 });
  let state = playCapture(act(null, { type: "hunt-capture", missionId: "swamp-hydra" }, context), context);
  assert.equal(E.actEndgameV213(state, { type: "capture", action: "spare" }, { ...context, owner: "other" }).ok, false);
  assert.equal(E.actEndgameV213(state, { type: "capture", action: "spare" }, ctx({ "swamp-hydra": 0 })).ok, false);
  state = act(state, { type: "capture", action: "spare" }, context);
  assert.deepEqual(state.hold, ["mire-hydra-young"]);
});
