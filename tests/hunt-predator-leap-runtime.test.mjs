import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const built = await build({ stdin: { contents: source + `
 export {makeGameState,updatePlayer,solvePlayerRigFrame,captureCheckpoint,restoreCheckpoint,HUNT_CONTROL_ACTIONS,isHeldKeyboardAction};
 export {defaultSave} from "./save"; export {MISSION_BY_ID} from "./data";
 export {predatorLeapState,predatorLeapPreview,interruptPredatorLeap} from "./systems/predatorLeapHunt";
`, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: "HuntCanvas.tsx", loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", logLevel: "silent",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"] });
const compiled = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const rt = compiled.exports;
const near = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, `${a} expected ${b}`);

function fixture(morph = "classic", platforms = []) {
  const save = rt.defaultSave("2026-12-08T00:00:00Z");
  save.appearance = { ...save.appearance, userVariant: undefined, bodyMorphId: morph };
  const mission = rt.MISSION_BY_ID["jungle-vey"];
  const state = rt.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, "leap-runtime", save.exploration);
  state.world = { ...state.world, floorY: 624, minY: 0, width: 4000, platforms, climbables: [], hazards: [] };
  state.boss.active = true; state.enemies = [];
  Object.assign(state.player, { x: 200, y: 624 - state.player.height, previousY: 624 - state.player.height,
    velocityX: 0, velocityY: 0, grounded: true, climbing: false, stamina: 100, maxStamina: 100 });
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const tick = (delta = 1 / 60) => { state.elapsed += delta; rt.updatePlayer(state, mission, save.loadout, save.inventory, save.appearance, "hunter", input, delta, () => {}); };
  const hold = () => { input.keyboardHeld.add("leap"); input.pressed.add("leap"); tick(); };
  const charge = () => { hold(); for (let i = 0; i < 40; i++) tick(); };
  const release = () => { input.keyboardHeld.delete("leap"); tick(); };
  return { state, save, input, tick, hold, charge, release };
}

test("the actual Hunt input map supports the remappable held leap separately from jump", () => {
  assert.equal(rt.HUNT_CONTROL_ACTIONS["hunt.leap"], "leap");
  assert.equal(rt.isHeldKeyboardAction("leap"), true);
  assert.equal(rt.HUNT_CONTROL_ACTIONS["hunt.jump"], "jump");
});

test("actual updatePlayer consumes endurance once, preserves momentum and lands at the preview", () => {
  for (const morph of ["classic", "elder", "super", "feral", "huntress", "young"]) {
    const f = fixture(morph), originalX = f.state.player.x;
    f.charge();
    const plan = rt.predatorLeapPreview(f.state);
    assert.ok(plan?.valid, morph);
    near(f.state.player.stamina, 100);
    f.release();
    near(f.state.player.stamina, 62);
    assert.equal(rt.predatorLeapState(f.state).phase, "flight");
    assert.ok(f.state.player.velocityX > 500, morph + " must retain its horizontal leap impulse");
    const frame = rt.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.save.appearance);
    assert.ok(Object.values(frame.bones).every(bone => Object.values(bone).every(Number.isFinite)));
    for (let i = 0; i < 120 && !f.state.player.grounded; i++) f.tick();
    near(f.state.player.x + f.state.player.width / 2, plan.landing.x);
    near(f.state.player.y + f.state.player.height, plan.landing.y);
    assert.ok(f.state.player.x > originalX + 500);
    near(f.state.player.stamina, 62);
    f.tick(); assert.equal(rt.predatorLeapState(f.state).phase, "land");
    for (let i = 0; i < 12; i++) f.tick();
    near(f.state.player.x + f.state.player.width / 2, plan.landing.x);
    assert.equal(f.state.soundEvents.filter(id => id === "jump").length, 1);
  }
});

test("blocked actual launch leaves collision position and stamina intact", () => {
  const wall = { id: "wall", x: 360, y: 0, width: 20, height: 624, collision: "solid", routeId: "ground", material: "stone", noiseMultiplier: 1, trackPersistence: 1 };
  const f = fixture("classic", [wall]);
  f.charge(); assert.equal(rt.predatorLeapPreview(f.state).valid, false);
  f.release();
  assert.equal(rt.predatorLeapState(f.state).phase, "idle");
  near(f.state.player.x, 200); near(f.state.player.stamina, 100);
  assert.equal(f.state.soundEvents.filter(id => id === "jump").length, 0);
});

test("actual touch cancellation and aiming cancel preparation without releasing a leap", () => {
  for (const kind of ["pointer-cancel", "aim", "pause"]) {
    const f = fixture(); f.charge();
    if (kind === "pointer-cancel") f.input.leapCancelled = true;
    if (kind === "aim") f.input.keyboardHeld.add("aim");
    if (kind === "pause") rt.interruptPredatorLeap(f.state);
    f.release();
    assert.equal(rt.predatorLeapState(f.state).phase, "idle", kind);
    assert.equal(f.state.player.grounded, true, kind);
    near(f.state.player.stamina, 100);
    assert.equal(f.state.soundEvents.filter(id => id === "jump").length, 0);
  }
});

test("actual checkpoints never contain or replay a prepared leap", () => {
  const f = fixture(); f.charge();
  const checkpoint = rt.captureCheckpoint(f.state, "resume");
  assert.doesNotMatch(JSON.stringify(checkpoint), /"(?:[^"\n]*leap[^"\n]*|requiresRelease|chargeSeconds)"\s*:/i);
  const restored = rt.restoreCheckpoint(f.state, checkpoint, "resume");
  assert.equal(rt.predatorLeapState(restored).phase, "idle");
  assert.equal(rt.predatorLeapPreview(restored), null);
  assert.equal(restored.player.stamina, 100);
});
