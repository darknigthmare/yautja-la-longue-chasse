import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const W = qa.load("app/game/systems/homeworldOpenWorldV225.ts");
const T = qa.load("app/game/systems/openTravelSettlementV229.ts");
const E = qa.load("app/game/systems/endgameV213.ts");
const S = qa.load("app/game/save.ts");
const owner = "2026-01-01T00:00:00.000Z";
const species = "camp-pillar-jungle-2-1";
const exit = { completedAt: "2026-01-01T01:00:00.000Z",
  setup: { companions: [], convoy: null, expeditions: [], net: true, rulesVersion: 2, houndOrders: [] },
  segments: [[0, 0, 4, 1]] };
const travel = { runId: "first-reserve-capture", ownerCreatedAt: owner, modelId: "foot", isMount: false, expectedRevision: null };

function saveWithReserve() {
  const save = S.defaultSave(owner);
  save.clanLeaderV212 = { ...save.clanLeaderV212, reserveCeded: true };
  delete save.endgameV213;
  return save;
}
function replayedCapture(t, captured = [species]) {
  // This unit test controls the terminal replay result only. Settlement, the
  // endgame factory and save normalization execute their production code.
  t.mock.method(W, "replayOpenTravelV227", () => ({ ...W.createOpenWorldV225("foot", { net: true }), captured }));
}

test("la première capture initialise la réserve différée et survit au rechargement sans doublon", t => {
  replayedCapture(t);
  const before = saveWithReserve();
  const bytes = JSON.stringify(before);
  const settled = T.prepareOpenTravelSettlementV229(before, exit, travel);
  assert.equal(settled.status, "ready");
  assert.equal(JSON.stringify(before), bytes, "la préparation reste sans mutation");
  assert.deepEqual(settled.update.endgameV213, { ...E.emptyEndgameV213(owner), wildReserve: [species] });
  assert.equal(settled.update.homeworldWildsV229.tally.captures, 1);
  assert.equal(settled.update.homeworldWildsV229.captives[0].species, species);
  const reloaded = S.normalizeSave(JSON.parse(JSON.stringify({ ...before, ...settled.update })));
  assert.deepEqual(reloaded.endgameV213.wildReserve, [species]);
  assert.equal(T.prepareOpenTravelSettlementV229(reloaded, exit, travel).status, "already-settled");
  assert.deepEqual(reloaded.endgameV213.wildReserve, [species]);
});

test("une réserve déjà utilisée conserve ses captures et les autres progressions", t => {
  replayedCapture(t);
  const before = saveWithReserve();
  before.endgameV213 = { ...E.emptyEndgameV213(owner), wildReserve: ["camp-glass-desert-2-1"],
    warlord: true, philosopher: true, arenaHunts: 7 };
  const settled = T.prepareOpenTravelSettlementV229(before, exit, travel);
  assert.equal(settled.status, "ready");
  assert.deepEqual(settled.update.endgameV213, { ...before.endgameV213,
    wildReserve: ["camp-glass-desert-2-1", species] });
});

test("sans cession ou sans capture, aucun registre endgame différé n'est créé", t => {
  replayedCapture(t);
  const before = saveWithReserve();
  before.clanLeaderV212.reserveCeded = false;
  const released = T.prepareOpenTravelSettlementV229(before, exit, travel);
  assert.equal(released.status, "ready");
  assert.equal(released.update.endgameV213, undefined);
  assert.equal(released.update.homeworldWildsV229.tally.released, 1);
  t.mock.restoreAll();
  replayedCapture(t, []);
  const empty = T.prepareOpenTravelSettlementV229(saveWithReserve(), exit, travel);
  assert.equal(empty.status, "ready");
  assert.equal(empty.update.endgameV213, undefined);
});
