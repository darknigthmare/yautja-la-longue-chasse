import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const bundle = await build({
  stdin: {
    contents: `${source}
export { makeGameState, stepGame, hurtPlayer, snapshot, captureCheckpoint, restoreCheckpoint,
  serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, nativeHuntFpsFrameV1, createEmptyHunterAssetBank };
export { defaultSave } from "./save";
export { MISSION_BY_ID } from "./data";
export { DEFAULT_HUNT_ACCESSIBILITY_V112 } from "./systems/huntAccessibilityV112";
export const decodeStoredCheckpoint = serialized => deserializeActiveHuntCheckpoint(JSON.parse(serialized));`,
    resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
    loader: "tsx",
  },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"],
});
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, {
  module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true },
  navigator: { getGamepads: () => [] },
});
const runtime = compiled.exports;

function fixture() {
  const save = runtime.defaultSave("2026-11-28T00:00:00.000Z");
  const mission = runtime.MISSION_BY_ID["jungle-vey"];
  const state = runtime.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 0, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = [];
  state.insertion.patrolIds = [];
  state.insertion.alertedIds = [];
  state.player.health = state.player.maxHealth * 0.35;
  state.player.medicomps = 1;
  const input = {
    pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null,
  };
  const f = {
    state, mission, input, save,
    tick(frames = 1) {
      for (let frame = 0; frame < frames; frame += 1) {
        runtime.stepGame(f.state, mission, save.loadout, save.inventory, save.appearance,
          "hunter", input, 1 / 60, () => {});
      }
    },
    press(action) {
      input.pressed.add(action);
      f.tick();
    },
  };
  return f;
}

test("the actual FPS frame presents finite native healing progress and clears the tools on interruption", () => {
  const f = fixture();
  const assets = runtime.createEmptyHunterAssetBank();
  const context = new Proxy({ canvas: { width: 640, height: 480 } }, {
    get: (target, key) => key in target ? target[key] : () => {},
  });
  const medical = () => runtime.nativeHuntFpsFrameV1(context, f.state, f.mission,
    f.save.loadout, f.save.appearance, assets, { mode: "mobile", pointer: null }, false, 1).hands.medicalAction;
  const checkProgress = (phase) => {
    const action = medical();
    assert.ok(action);
    assert.equal(action.kind, "medicomp");
    assert.equal(action.phase, phase);
    assert.ok(Number.isFinite(action.progress), "the host must never publish NaN to the foreground selector");
    assert.ok(action.progress > 0 && action.progress < 1);
  };
  assert.equal(medical(), null);
  f.press("heal");
  f.tick(6);
  checkProgress("prepare");
  assert.equal(f.state.player.medicomps, 1, "presentation does not consume preparation's native charge");
  const health = f.state.player.health;
  f.tick(40);
  checkProgress("apply");
  assert.equal(f.state.player.medicomps, 0, "the native transition owns the charge debit");
  assert.equal(f.state.player.health, health, "the foreground never heals before the native action completes");
  f.input.keyboardHeld.add("right");
  f.tick();
  assert.equal(f.state.player.medicompTreatment.interrupted, true);
  assert.equal(medical(), null, "interrupted treatment releases the medical presentation immediately");
});

test("movement preserves preparation and performs the command without consuming a charge", () => {
  const f = fixture();
  const { player } = f.state;
  f.press("heal");
  f.tick(12);
  const x = player.x;
  const remaining = player.medicompTreatment.remainingSeconds;
  f.input.keyboardHeld.add("right");
  f.tick(10);
  f.input.keyboardHeld.delete("right");
  assert.ok(player.x > x);
  assert.equal(player.medicompTreatment.phase, "preparation");
  assert.equal(player.medicompTreatment.interrupted, true);
  assert.equal(player.medicompTreatment.remainingSeconds, remaining);
  assert.equal(player.medicomps, 1);
  assert.equal(f.state.soundEvents.filter(sound => sound === "medicomp").length, 0);
  f.press("heal");
  f.tick(40);
  assert.equal(player.medicompTreatment.phase, "application");
  assert.equal(player.medicomps, 0);
  assert.equal(f.state.soundEvents.filter(sound => sound === "medicomp").length, 1);
  assert.equal(f.state.noiseEvents.filter(event => event.kind === "medicomp").length, 1);
});

test("a hit interrupts the paid application and a reload preserves its exact progress", () => {
  const f = fixture();
  const { player } = f.state;
  player.cloaked = true;
  f.press("heal");
  assert.equal(player.cloaked, false);
  f.tick(53);
  assert.equal(player.medicompTreatment.phase, "application");
  const remaining = player.medicompTreatment.remainingSeconds;
  runtime.hurtPlayer(f.state, 6, f.mission);
  const damagedHealth = player.health;
  assert.equal(player.medicompTreatment.interrupted, true);
  f.tick(90);
  assert.equal(player.health, damagedHealth);
  assert.equal(player.medicomps, 0);
  assert.equal(player.medicompTreatment.remainingSeconds, remaining);
  const checkpoint = runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(f.state, "resume"), 0);
  const decoded = runtime.decodeStoredCheckpoint(JSON.stringify(checkpoint));
  assert.ok(decoded);
  const restored = fixture();
  restored.state = runtime.restoreCheckpoint(restored.state, decoded.checkpoint, "resume");
  assert.equal(restored.state.paused, true);
  const restoredPlayer = restored.state.player;
  assert.equal(restoredPlayer.medicompTreatment.remainingSeconds, remaining);
  assert.equal(restoredPlayer.medicomps, 0);
  assert.equal(runtime.snapshot(restored.state, restored.mission).medicompTreatment.interrupted, true);
  restored.press("pause");
  restored.tick(90);
  assert.equal(restoredPlayer.health, damagedHealth);
  restored.press("heal");
  restored.tick(90);
  assert.equal(restoredPlayer.medicompTreatment, undefined);
  assert.equal(restoredPlayer.health, damagedHealth + restoredPlayer.maxHealth * 0.46);
  assert.equal(restoredPlayer.medicomps, 0);
  assert.equal(restored.state.soundEvents.filter(sound => sound === "medicomp").length, 0);
});

test("pause freezes a treatment, and Second Wind still spends a separate available charge", () => {
  const f = fixture();
  const player = f.state.player;
  player.medicomps = 2;
  f.press("heal");
  f.tick(47);
  assert.equal(player.medicomps, 1);
  const remaining = player.medicompTreatment.remainingSeconds;
  f.press("pause");
  f.tick(120);
  assert.equal(player.medicompTreatment.remainingSeconds, remaining);
  f.press("pause");
  runtime.hurtPlayer(f.state, player.health + 1, f.mission);
  assert.equal(f.state.secondWindUsed, true);
  assert.equal(player.health, player.maxHealth * 0.3);
  assert.equal(player.medicomps, 0);
  assert.equal(player.medicompTreatment.interrupted, true);
  f.press("heal");
  f.tick(90);
  assert.equal(player.medicomps, 0);
  assert.equal(player.medicompTreatment, undefined);
  assert.ok(Math.abs(player.health - player.maxHealth * 0.76) < 1e-8);
});

test("legacy checkpoints load without a treatment and an invalid treatment is rejected", () => {
  const f = fixture();
  const checkpoint = runtime.captureCheckpoint(f.state, "resume");
  const legacy = runtime.serializeActiveHuntCheckpoint(checkpoint, 0);
  const decoded = runtime.decodeStoredCheckpoint(JSON.stringify(legacy));
  assert.ok(decoded);
  assert.equal(decoded.checkpoint.player.medicompTreatment, undefined);
  for (const treatment of [
    { phase: "rest", remainingSeconds: 0.3, interrupted: true },
    { phase: "application", remainingSeconds: -1, interrupted: true },
    { phase: "preparation", remainingSeconds: 4, interrupted: true },
    { phase: "application", remainingSeconds: 0.4, interrupted: "true" },
  ]) {
    const corrupt = { ...checkpoint, player: { ...checkpoint.player, medicompTreatment: treatment } };
    const encoded = runtime.serializeActiveHuntCheckpoint(corrupt, 0);
    assert.ok(encoded);
    assert.equal(runtime.decodeStoredCheckpoint(JSON.stringify(encoded)), null);
  }
});


test("latched aim interrupts treatment exactly like physical aim", () => {
  const f = fixture();
  const { player } = f.state;
  f.input.accessibility = { ...runtime.DEFAULT_HUNT_ACCESSIBILITY_V112, aimInput: "toggle" };
  const toggleAim = () => {
    f.input.keyboardHeld.add("aim");
    f.tick();
    f.input.keyboardHeld.delete("aim");
    f.tick();
  };

  toggleAim();
  assert.equal(f.input.holdTogglesV112.aimLatched, true);
  f.press("heal");
  assert.equal(player.medicompTreatment, undefined);
  assert.equal(player.medicomps, 1);

  toggleAim();
  f.press("heal");
  f.tick(16);
  assert.equal(player.weaponChargeSeconds, 0);
  const remaining = player.medicompTreatment.remainingSeconds;
  toggleAim();
  assert.equal(player.medicompTreatment.interrupted, true);
  assert.equal(player.medicompTreatment.remainingSeconds, remaining);
  assert.equal(player.medicomps, 1);
});

test("a Wristcomp field survey interrupts a paid treatment without losing the dose", () => {
  const f = fixture();
  const { player } = f.state;
  f.press("heal");
  f.tick(45);
  assert.equal(player.medicompTreatment.phase, "application");
  const remaining = player.medicompTreatment.remainingSeconds;
  f.press("wristcompTrack");
  assert.equal(f.state.wristcomp.reading.mode, "tracks");
  assert.equal(player.medicompTreatment.interrupted, true);
  assert.equal(player.medicompTreatment.remainingSeconds, remaining);
  assert.equal(player.medicomps, 0);
  f.press("heal");
  f.tick(80);
  assert.equal(player.medicompTreatment, undefined);
  assert.equal(player.medicomps, 0);
});
