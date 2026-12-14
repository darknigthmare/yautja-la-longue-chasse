import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const B = await homeworldSceneSsrV78().load("app/game/systems/spaceBoardingV216.ts");

function solve(kind) {
  // Recherche en largeur sur les actions : une route sûre existe.
  const key = v => [v.x, v.deck, v.turn % 4, v.cloaked, v.alarms, v.taken, v.guards.map(g => g.down).join()].join("|");
  let frontier = [[B.createSpaceBoardingV216(kind), []]]; const seen = new Set();
  while (frontier.length) {
    const next = [];
    for (const [v, path] of frontier) for (const a of B.SPACE_BOARDING_ACTIONS_V216) {
      const n = B.actSpaceBoardingV216(v, a);
      if (n.phase === "success") return [...path, a];
      if (n.phase !== "inside" || n === v) continue;
      const k = key(n); if (seen.has(k)) continue; seen.add(k); next.push([n, [...path, a]]);
    }
    frontier = next;
  }
  return null;
}

test("V216 : l'abordage se gagne pour l'interception et la récupération", () => {
  for (const kind of ["interception", "recovery"]) {
    const path = solve(kind);
    assert.ok(path, kind);
    const result = B.replaySpaceBoardingV216(kind, path);
    assert.equal(result.phase, "success");
    assert.equal(result.x, 0); assert.equal(result.deck, B.SPACE_BOARDING_TUNING_V216.airlockDeck);
    assert.equal(result.taken, true);
  }
});

test("V216 : sans camouflage, trois alertes font échouer", () => {
  let v = B.actSpaceBoardingV216(B.createSpaceBoardingV216("recovery"), "cloak");
  for (let i = 0; i < 10 && v.phase === "inside"; i++) v = B.actSpaceBoardingV216(v, "wait");
  for (let i = 0; i < 4 && v.phase === "inside"; i++) v = B.actSpaceBoardingV216(v, "forward");
  assert.ok(v.alarms > 0);
});

test("V216 : prendre l'objectif exige d'être au fond", () => {
  const v = B.actSpaceBoardingV216(B.createSpaceBoardingV216("recovery"), "take");
  assert.equal(v.taken, false);
});

const centralPickupRoute = [
  "forward", "forward", "forward", "forward", "forward", "wait", "forward", "forward", "take",
];
const wrongPickupRoutes = {
  0: ["forward", "forward", "forward", "forward", "forward", "down", "forward", "forward"],
  2: ["forward", "forward", "forward", "forward", "forward", "up", "strike", "forward", "forward"],
};

for (const kind of ["recovery", "interception"]) {
  for (const deck of [0, 2]) {
    test(`V216 : ${kind} ne prend pas l'objectif depuis le pont ${deck}`, () => {
      const before = B.replaySpaceBoardingV216(kind, wrongPickupRoutes[deck]);
      assert.equal(before.phase, "inside"); assert.equal(before.taken, false);
      assert.equal(before.x, B.SPACE_BOARDING_TUNING_V216.length - 1);
      assert.equal(before.deck, deck);
      const after = B.actSpaceBoardingV216(before, "take");
      const { log: beforeLog, ...beforeState } = before;
      const { log: afterLog, ...afterState } = after;
      assert.deepEqual(afterState, beforeState,
        "An unavailable pickup preserves position, inventory, alerts, guards, turn and phase");
      assert.match(afterLog, /coursive/);
      assert.equal(typeof beforeLog, "string");
    });

    test(`V216 : ${kind} reste à bord au pont ${deck} et ressort par le sas central`, () => {
      let view = B.replaySpaceBoardingV216(kind, centralPickupRoute);
      assert.equal(view.phase, "inside"); assert.equal(view.taken, true);
      assert.equal(view.deck, B.SPACE_BOARDING_TUNING_V216.objectiveDeck);
      const detour = deck === 0 ? ["down"] : ["up", "wait"];
      view = [...detour, ...Array(7).fill("back")].reduce(B.actSpaceBoardingV216, view);
      assert.equal(view.x, 0); assert.equal(view.deck, deck);
      assert.equal(view.taken, true, "The recovered objective remains in hand on the wrong deck");
      assert.equal(view.phase, "inside", "A different deck cannot trigger the successful return");
      assert.match(view.log, /sas de retour.*coursive centrale/);
      const returned = B.actSpaceBoardingV216(view, deck === 0 ? "up" : "down");
      assert.equal(returned.x, 0); assert.equal(returned.deck, B.SPACE_BOARDING_TUNING_V216.airlockDeck);
      assert.equal(returned.taken, true); assert.equal(returned.phase, "success");
      assert.strictEqual(B.actSpaceBoardingV216(returned, "take"), returned,
        "A completed boarding cannot execute another action");
    });
  }
}

const runtime = homeworldSceneSsrV78();
const orders = runtime.load("app/game/systems/clanShipSpaceEncounter.ts");
const { directBoardingV1, directBoardingRefusalV1 } = runtime.load("app/game/systems/clanShipDirectBoardingV1.ts");
const { createSpaceBattleStateV1, SPACE_BATTLE_CONFIG_V1 } = runtime.load("app/game/systems/clanShipSpaceBattleV1.ts");
const pilot = { encounterId: "convoy", seed: 42 };

function ready(kind) {
  let state = orders.createClanShipSpaceEncounter(kind);
  for (const type of ["scan", "scan", "manoeuvre", "brace", "disrupt", "brace", "disrupt", "brace", "manoeuvre", "brace"]) {
    const step = orders.actClanShipSpaceEncounter(state, { type, expectedTurn: state.turn });
    assert.ok(step.accepted, type + " " + step.message);
    state = step.state;
  }
  return state;
}

test("only a legal, unchanged contact can return an order to its operation", () => {
  assert.equal(directBoardingV1(orders.createClanShipSpaceEncounter("interception"), pilot), null);
  for (const kind of ["interception", "recovery"]) {
    const state = ready(kind);
    const mission = directBoardingV1(state, pilot);
    assert.equal(mission.kind, kind);
    assert.equal(mission.turn, state.turn);
    assert.deepEqual(directBoardingV1(structuredClone(state), pilot), mission);
    assert.equal(directBoardingV1(state), null);
    assert.equal(directBoardingV1(state, pilot, ["brace"]), null);
    assert.equal(directBoardingV1({ ...state, kind: "escort" }, pilot), null);
    for (const changed of [{ encounterId: "changed" }, { seed: 81 }])
      assert.notEqual(directBoardingV1(state, { ...pilot, ...changed }).key, mission.key);
    const command = { type: "board", expectedTurn: mission.turn };
    const confirmed = orders.actClanShipSpaceEncounter(state, command);
    assert.equal(confirmed.accepted, true);
    assert.equal(confirmed.state.status, kind === "recovery" ? "active" : "victory");
    assert.equal(orders.actClanShipSpaceEncounter(confirmed.state, command).accepted, false);
    assert.equal(directBoardingV1(confirmed.state, pilot), null);
  }
});

test("a prize requires a confirmed return and the clan's acceptance", () => {
  const claim = { outcome: "captured", shipFate: "prize", returnedToAirlock: true, dishonour: 0 };
  assert.equal(directBoardingRefusalV1(claim), null);
  for (const patch of [{ outcome: "lost" }, { outcome: "withdrawn" }, { outcome: "destroyed" },
    { outcome: "extracted" }, { shipFate: "spared" }, { returnedToAirlock: false },
    { returnedToAirlock: undefined }, { dishonour: NaN }, { dishonour: -1 },
    { dishonour: SPACE_BATTLE_CONFIG_V1.honour.victoryRefusedAtMarks }, { reactorDisarmedV5: true },
    { sabotageMethod: "charges" }, { aftermathV9: { fate: "destroyed" } }])
    assert.ok(directBoardingRefusalV1({ ...claim, ...patch }));
});

test("the clan order mounts the real seeded boarding briefing with the hunter's controls", () => {
  const Scene = runtime.load("app/game/SpaceBoardingV216.tsx").default;
  const { createDevSave, resolveDevDestination } = runtime.load("app/dev/destinations.ts");
  const save = createDevSave(resolveDevDestination("dev-space-boarding"));
  const hunter = { loadout: save.loadout, inventory: save.inventory, appearance: save.appearance,
    difficulty: save.settings.difficultyId, controlBindings: save.settings.controlBindings };
  for (const kind of ["interception", "recovery"]) {
    const mission = directBoardingV1(ready(kind), pilot);
    const html = renderToStaticMarkup(createElement(Scene, {
      mission, hunter, suspended: true, onExit: assert.fail, onComplete: assert.fail,
    }));
    const target = createSpaceBattleStateV1(mission.seed).enemy.classId;
    const { createIntegratedShipBoardingV14 } = runtime.load("app/game/systems/shipBoardingLayoutV14.ts");
    const expected = createIntegratedShipBoardingV14({
      direction: "attack", shipClassId: target, seed: mission.seed, approach: "assault",
    });
    assert.deepEqual(expected.errors, []);
    assert.ok(html.includes('data-level-id="' + expected.level.id + '"'));
    assert.ok(html.includes('data-direct-boarding="' + kind + '"'));
    assert.match(html, /data-ship-boarding-v1="briefing"/);
    assert.match(html, /data-boarding-contract/);
    assert.match(html, /data-boarding-approach="stealth"/);
    assert.match(html, /data-boarding-approach="assault"/);
    assert.match(html, /<section[^>]* inert/);
    assert.doesNotMatch(html, /gridcell|data-space-boarding-turn/);
  }
});

test("the periodic slot rotation yields to live clan input and resumes at the table", () => {
  const source = readFileSync(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
  const call = source.indexOf('void saveManagedCheckpoint("auto")');
  const start = source.lastIndexOf("window.setInterval(", call);
  const end = source.indexOf("}, 30000);", call);
  assert.ok(start >= 0 && end > call);
  let tick;
  const writes = [];
  const context = {
    screen: "clan-ship", saveRef: { current: {} }, activeWarpPrototypeSearchV10: () => false,
    window: { setInterval: fn => { tick = fn; } }, saveManagedCheckpoint: kind => writes.push(kind),
    document: { hidden: false, querySelector: selector => {
      assert.equal(selector, "[data-clan-operations][data-clan-realtime]");
      return controlling ? {} : null;
    } },
  };
  let controlling = false;
  runInNewContext(source.slice(start, end + "}, 30000);".length), context);
  tick();
  controlling = true;
  tick(); tick();
  assert.deepEqual(writes, ["auto"]);
  controlling = false;
  tick();
  context.document.hidden = true;
  tick();
  assert.deepEqual(writes, ["auto", "auto"]);
});
