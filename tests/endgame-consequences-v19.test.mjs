import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const endgame = qa.load("app/game/systems/endgameV213.ts");
const saves = qa.load("app/game/save.ts");
const owner = "2026-12-05T00:00:00.000Z";
const context = { owner, clanLeader: true, reserveCeded: true, longMemory: false, successor: false };
const plain = value => JSON.parse(JSON.stringify(value));
const act = (state, command) => {
  const result = endgame.actEndgameV213(state, command, context);
  assert.equal(result.ok, true, result.message);
  return result;
};
const sequence = (state, type, actions) => {
  let result;
  for (const action of actions) { result = act(state, { type, action }); state = result.state; }
  return result;
};
const warlord = () => ({ ...endgame.emptyEndgameV213(owner), warlord: true,
  held: { "roche-voilee": 3, dorsale: 3, moraine: 3 }, arenaHunts: 7, dishonor: 2,
  reserve: ["civilian", "mercenary", "cryostalker", "mercenary"], hold: ["mercenary"],
  wildReserve: ["prise-native-a", "prise-native-a", "prise-native-b"] });
const defend = state => act(state, { type: "defend-start", territory: "roche-voilee" }).state;
const roundTrip = state => {
  const imported = saves.parseSaveImport(saves.exportSave({ ...saves.defaultSave(owner), endgameV213: state }));
  assert.equal(imported.failure, null);
  assert.deepEqual(plain(imported.save.endgameV213), plain(state));
  return imported.save.endgameV213;
};

test("an arena escape removes exactly the engaged captive occurrence, without merit or unrelated losses", () => {
  const before = warlord(), original = plain(before);
  const entered = act(before, { type: "arena-start", captive: "mercenary" }).state;
  // Charge, then guard: dodge without opening a strike, then miss the escape cue.
  const result = sequence(entered, "arena", ["dodge", "dodge", "strike"]);
  assert.equal(result.state.arena, null);
  assert.deepEqual(result.state.reserve, ["civilian", "cryostalker", "mercenary"]);
  assert.deepEqual(result.state.hold, before.hold);
  assert.deepEqual(result.state.wildReserve, before.wildReserve);
  assert.deepEqual(result.state.held, before.held);
  assert.equal(result.state.arenaHunts, before.arenaHunts);
  assert.equal(result.state.dishonor, before.dishonor);
  assert.match(result.message, /Mercenaire armé s’échappe de la réserve/);
  assert.deepEqual(plain(before), original, "the source campaign remains untouched");
});

test("the hunter's arena defeat does not invent an escape or consume the captive", () => {
  const before = warlord();
  const entered = act(before, { type: "arena-start", captive: "mercenary" }).state;
  // Lose two health, close the escape route, waste the opening, then take the final hit.
  const result = sequence(entered, "arena", ["strike", "strike", "pursue", "dodge", "strike"]);
  assert.equal(result.state.arena, null);
  assert.deepEqual(result.state.reserve, before.reserve);
  assert.deepEqual(result.state.wildReserve, before.wildReserve);
  assert.equal(result.state.arenaHunts, before.arenaHunts);
  assert.equal(result.state.dishonor, before.dishonor);
  assert.match(result.message, /chasseur est à terre/i);
  assert.doesNotMatch(result.message, /s’échappe/);
});

test("a lost defence removes one regular captive before touching the native reserve", () => {
  const before = { ...endgame.emptyEndgameV213(owner), reserve: ["mercenary", "cryostalker", "mercenary"],
    wildReserve: ["prise-native-a", "prise-native-a"], hold: ["civilian"] };
  for (const actions of [["strike", "strike", "strike"], ["parry", "strike", "feint", "strike", "strike"]]) {
    const result = sequence(defend(before), "defend", actions);
    assert.equal(result.state.intrusion, null);
    assert.deepEqual(result.state.reserve, ["cryostalker", "mercenary"]);
    assert.deepEqual(result.state.wildReserve, before.wildReserve);
    assert.deepEqual(result.state.hold, before.hold);
    assert.deepEqual(result.state.held, before.held);
    assert.equal(result.state.dishonor, before.dishonor);
    assert.equal(result.state.arenaHunts, before.arenaHunts);
    assert.equal((result.message.match(/captif s’échappe/gi) ?? []).length, 1);
    assert.match(result.message, /Un captif s’échappe de la réserve/);
  }
});

test("a reserve containing only native captures loses exactly one occurrence on defeat", () => {
  const before = { ...endgame.emptyEndgameV213(owner), wildReserve: ["prise-native-a", "prise-native-a", "prise-native-b"] };
  const result = sequence(defend(before), "defend", ["strike", "strike", "strike"]);
  assert.equal(result.state.intrusion, null);
  assert.deepEqual(result.state.reserve, []);
  assert.deepEqual(result.state.wildReserve, ["prise-native-a", "prise-native-b"]);
  assert.match(result.message, /Un captif s’échappe de la réserve/);
  roundTrip(result.state);
});

test("an old ongoing defence with an empty reserve neither invents an escape nor creates native captures", () => {
  const started = defend({ ...endgame.emptyEndgameV213(owner), reserve: ["mercenary"] });
  const old = { ...started, reserve: [] };
  assert.equal(Object.hasOwn(old, "wildReserve"), false);
  const result = sequence(roundTrip(old), "defend", ["strike", "strike", "strike"]);
  assert.equal(result.state.intrusion, null);
  assert.deepEqual(result.state.reserve, []);
  assert.equal(Object.hasOwn(result.state, "wildReserve"), false);
  assert.doesNotMatch(result.message, /captif.*échappe/i);
  assert.equal(endgame.actEndgameV213(result.state, { type: "defend-start", territory: "roche-voilee" }, context).ok, false);
});

test("a resumed arena escape survives real export/import and cannot consume another occurrence twice", () => {
  const started = act(warlord(), { type: "arena-start", captive: "mercenary" }).state;
  const poised = sequence(started, "arena", ["dodge", "dodge"]).state;
  const resumed = roundTrip(poised);
  const escaped = act(resumed, { type: "arena", action: "strike" }).state;
  const restored = roundTrip(escaped);
  assert.deepEqual(restored.reserve, ["civilian", "cryostalker", "mercenary"]);
  assert.equal(endgame.actEndgameV213(restored, { type: "arena", action: "strike" }, context).ok, false);
  assert.deepEqual(restored.reserve, ["civilian", "cryostalker", "mercenary"]);
});
