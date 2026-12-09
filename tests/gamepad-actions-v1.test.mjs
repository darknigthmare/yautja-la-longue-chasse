// Gamepad actions V1 — deadzone, edges, per-scene mapping, no pad. See docs/MANETTE_20261206.md.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GAMEPAD_MAPPING_V1, GAMEPAD_TUNING_V1, PAD_BUTTON_V1, SPACE_BATTLE_PAD_HOLDS_V1, freshPadEdgeStateV1,
  padAxisV1, padDirectionsV1, padMenuDirectionV1, pickPadV1, readPadsV1, sceneOwnsGamepadV1, stepPadActionsV1,
} from "../app/game/systems/gamepadActionsV1.ts";
import { DEFAULT_HUNT_GAMEPAD_V112 } from "../app/game/systems/huntAccessibilityV112.ts";

const pad = ({ axes = [0, 0, 0, 0], down = [], index = 0, connected = true } = {}) => ({
  connected, index, id: "fake-xbox",
  axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })),
});
const neutralState = () => stepPadActionsV1(freshPadEdgeStateV1(), pad(), GAMEPAD_MAPPING_V1.hunt).state;

test("deadzone: small stick noise is zero, values past the threshold pass through clamped", () => {
  assert.equal(padAxisV1(pad({ axes: [0.2] }), 0, GAMEPAD_TUNING_V1.moveDeadzoneX), 0);
  assert.equal(padAxisV1(pad({ axes: [-0.6] }), 0, GAMEPAD_TUNING_V1.moveDeadzoneX), -0.6);
  assert.equal(padAxisV1(pad({ axes: [1.4] }), 0, 0.2), 1);
  assert.equal(padAxisV1(pad({ axes: [Number.NaN] }), 0, 0.2), 0);
  assert.deepEqual(padDirectionsV1(pad({ axes: [0.24, 0.29] })), { left: false, right: false, up: false, down: false });
});

test("movement: left stick and d-pad both give directions", () => {
  assert.deepEqual(padDirectionsV1(pad({ axes: [0.8, -0.5] })), { left: false, right: true, up: true, down: false });
  assert.deepEqual(padDirectionsV1(pad({ down: [PAD_BUTTON_V1.LEFT, PAD_BUTTON_V1.DOWN] })), { left: true, right: false, up: false, down: true });
  assert.equal(padMenuDirectionV1(pad({ axes: [0.3, 0] })), null);
  assert.equal(padMenuDirectionV1(pad({ axes: [-0.9, 0.2] })), "left");
  assert.equal(padMenuDirectionV1(pad({ down: [PAD_BUTTON_V1.DOWN], axes: [0, -1] })), "down");
});

test("edges: a press counts once, holding it is held only, release re-arms", () => {
  let state = neutralState();
  let frame = stepPadActionsV1(state, pad({ down: [PAD_BUTTON_V1.A] }), GAMEPAD_MAPPING_V1.hunt);
  assert.deepEqual([...frame.pressed], ["jump"]);
  frame = stepPadActionsV1(frame.state, pad({ down: [PAD_BUTTON_V1.A] }), GAMEPAD_MAPPING_V1.hunt);
  assert.deepEqual([...frame.pressed], []);
  assert.deepEqual([...frame.held], ["jump"]);
  frame = stepPadActionsV1(frame.state, pad(), GAMEPAD_MAPPING_V1.hunt);
  frame = stepPadActionsV1(frame.state, pad({ down: [PAD_BUTTON_V1.A] }), GAMEPAD_MAPPING_V1.hunt);
  assert.deepEqual([...frame.pressed], ["jump"]);
});

test("edges: a button already held when the pad appears needs a release first", () => {
  let frame = stepPadActionsV1(freshPadEdgeStateV1(), pad({ down: [PAD_BUTTON_V1.START] }), GAMEPAD_MAPPING_V1.hunt);
  assert.equal(frame.pressed.size, 0);
  frame = stepPadActionsV1(frame.state, pad({ down: [PAD_BUTTON_V1.START] }), GAMEPAD_MAPPING_V1.hunt);
  assert.equal(frame.pressed.size, 0);
  frame = stepPadActionsV1(frame.state, pad(), GAMEPAD_MAPPING_V1.hunt);
  frame = stepPadActionsV1(frame.state, pad({ down: [PAD_BUTTON_V1.START] }), GAMEPAD_MAPPING_V1.hunt);
  assert.deepEqual([...frame.pressed], ["pause"]);
});

test("no pad: no action, no direction, edge memory reset", () => {
  for (const missing of [null, undefined, pad({ connected: false, down: [0, 9], axes: [1, 1] })]) {
    const frame = stepPadActionsV1(neutralState(), missing, GAMEPAD_MAPPING_V1.hunt);
    assert.equal(frame.pressed.size + frame.held.size, 0);
    assert.deepEqual(frame.directions, { left: false, right: false, up: false, down: false });
    assert.equal(frame.state.needsNeutral, true);
  }
  assert.deepEqual(readPadsV1(undefined), []);
  assert.deepEqual(readPadsV1({ getGamepads() { throw new Error("denied"); } }), []);
  assert.equal(pickPadV1([null, pad({ connected: false })]), null);
  assert.equal(pickPadV1([pad({ index: 0 }), pad({ index: 2 })], 2).index, 2);
  assert.equal(padMenuDirectionV1(null), null);
});

test("hunt mapping mirrors the remappable defaults used by HuntCanvas", () => {
  assert.deepEqual({ ...GAMEPAD_MAPPING_V1.hunt }, { ...DEFAULT_HUNT_GAMEPAD_V112 });
  const m = GAMEPAD_MAPPING_V1.hunt;
  assert.equal(m.jump, PAD_BUTTON_V1.A); assert.equal(m.interact, PAD_BUTTON_V1.B); assert.equal(m.scan, PAD_BUTTON_V1.LB);
  assert.equal(m.cloak, PAD_BUTTON_V1.Y); assert.equal(m.melee, PAD_BUTTON_V1.X); assert.equal(m.weaponNext, PAD_BUTTON_V1.BACK);
  assert.equal(m.pause, PAD_BUTTON_V1.START);
  assert.equal(new Set(Object.values(m)).size, Object.values(m).length, "one action per button");
});

test("space battle mapping matches its controls help and has no duplicate button", () => {
  const m = GAMEPAD_MAPPING_V1["space-battle"];
  assert.equal(new Set(Object.values(m)).size, Object.values(m).length);
  const names = Object.fromEntries(Object.entries(PAD_BUTTON_V1).map(([name, index]) => [index, name]));
  const label = { ...names, [PAD_BUTTON_V1.BACK]: "Select" };
  const help = JSON.parse(readFileSync(new URL("../app/game/data/clanShipSpaceBattleV1.json", import.meta.url), "utf8")).controlsHelp;
  const row = prefix => help.find(entry => entry.action.startsWith(prefix)).gamepad;
  assert.equal(row("Batterie"), label[m.firePlasma]);
  assert.equal(row("Lances"), label[m.fireLance]);
  assert.equal(row("Analyse"), label[m.scan]);
  assert.equal(row("Grappin"), label[m.grapple]);
  assert.equal(row("Camouflage"), label[m.toggleCloak]);
  assert.equal(row("Saut de repli"), label[m.retreat]);
  assert.equal(row("Pause"), "Start");
  assert.deepEqual(SPACE_BATTLE_PAD_HOLDS_V1.map(([, action]) => action), ["firePlasma", "fireLance", "scan", "grapple", "retreat"]);
  let frame = stepPadActionsV1(freshPadEdgeStateV1(), pad(), m);
  frame = stepPadActionsV1(frame.state, pad({ down: [PAD_BUTTON_V1.A, PAD_BUTTON_V1.LB] }), m);
  assert.deepEqual([...frame.pressed].sort(), ["firePlasma", "toggleCloak"]);
});

test("menu mapping: A confirms, B goes back, Start pauses", () => {
  assert.deepEqual({ ...GAMEPAD_MAPPING_V1.menu }, { confirm: 0, back: 1, pause: 9 });
  let frame = stepPadActionsV1(freshPadEdgeStateV1(), pad(), GAMEPAD_MAPPING_V1.menu);
  frame = stepPadActionsV1(frame.state, pad({ down: [PAD_BUTTON_V1.B] }), GAMEPAD_MAPPING_V1.menu);
  assert.deepEqual([...frame.pressed], ["back"]);
});

test("scene ownership: a menu outside an action scene yields the pad; the scene's own root does not", () => {
  const node = (parent = null) => ({ parent, contains(other) { for (let n = other; n; n = n.parent) if (n === this) return true; return false; } });
  const shell = node(), owner = node(), inner = node(owner);
  const doc = list => ({ querySelectorAll: () => list });
  assert.equal(sceneOwnsGamepadV1(doc([]), shell), false);
  assert.equal(sceneOwnsGamepadV1(doc([owner]), shell), true, "clan-war shell must not take B during a real-time run");
  assert.equal(sceneOwnsGamepadV1(doc([owner]), owner), false);
  assert.equal(sceneOwnsGamepadV1(doc([owner]), inner), false);
  assert.equal(sceneOwnsGamepadV1(null, shell), false);
});
