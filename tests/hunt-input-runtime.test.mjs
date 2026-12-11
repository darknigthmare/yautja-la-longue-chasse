import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { build } from "esbuild";
import { stepHuntPlasmaLock } from "../app/game/systems/huntPlasmaTargeting.ts";
import { huntStructuralBarrierV94 } from "../app/game/systems/huntStructuralBarrierV94.ts";
import { hunterWeaponChargeRatio, hunterWeaponUsesHandAim, hunterWeaponUsesWristAim, sweptProjectileImpactTime } from "../app/game/systems/huntSystems.ts";

const jumpBundle = await build({ stdin: { contents: 'export * from "./app/game/producedArsenal"; export * from "./app/game/userHunterVariants"; export * from "./app/game/hunterRig"; export * from "./app/game/hunterAssembliesV188"; export * from "./app/game/systems/huntCasterMotionV1"; export { interruptPredatorLeap } from "./app/game/systems/predatorLeapHunt"; export { freshJumpAssistState } from "./app/game/systems/jumpAssist"; export { OSERIS_VERTICAL_BOUNDS, PILOT_MISSION_ID } from "./app/game/systems/metroidvaniaPilot"; export { DEFAULT_HUNT_GAMEPAD_V112 } from "./app/game/systems/huntAccessibilityV112"; export { houndStickOrderV147 } from "./app/game/systems/huntingHoundsV147"; export { WEAPON_BY_ID } from "./app/game/data"; export { resolveWeaponModelAttack, resolveWeaponModelGameplay, weaponModelChargeRatio } from "./app/game/systems/weaponModelGameplay"; export { effectiveWeaponStats } from "./app/game/systems/arsenal";', resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node" });
const jumpModule = { exports: {} };
runInNewContext(jumpBundle.outputFiles[0].text, { module: jumpModule, exports: jumpModule.exports });
const { freshJumpAssistState, OSERIS_VERTICAL_BOUNDS, PILOT_MISSION_ID, DEFAULT_HUNT_GAMEPAD_V112, houndStickOrderV147, WEAPON_BY_ID } = jumpModule.exports;

const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function runtimeFunction(name, dependencies) {
  const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(declaration);
  const code = ts.transpileModule(declaration.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  return runInNewContext(`${code}\n${name};`, dependencies);
}
function fixture() {
  const pad = index => ({ index, connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) });
  const primary = pad(2);
  const pads = [null, null, primary];
  const document = { hidden: false, hasFocus: () => true };
  const navigator = { getGamepads: () => pads };
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(), previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [] };
  const poll = runtimeFunction("pollGamepad", { document, navigator, DEFAULT_HUNT_GAMEPAD_V112, houndStickOrderV147 });
  const messages = [];
  // These input-only states have no insertion; use the actual pod guard when
  // stepGame checks a terminal phase instead of replacing it with a no-op.
  const updateHuntPodRecovery = runtimeFunction("updateHuntPodRecovery", {});
  const dependencies = { ...jumpModule.exports, freshJumpAssistState, updateHuntPodRecovery,
    boardingNativeHuntLifecycleV14: new WeakMap(), pollGamepad: poll,
    consume: (hub, action) => hub.pressed.delete(action), announce: (_state, message) => messages.push(message) };
  for (const name of ["clearHuntScoutTargetV4", "interruptPlayerWeapons", "stepHuntSimulation"])
    dependencies[name] = runtimeFunction(name, dependencies);
  const step = runtimeFunction("stepGame", dependencies);
  return { pad, primary, pads, document, navigator, input, poll: () => poll(input), messages, step: state => {
    // Paused/terminal input fixtures retain the native weapon-interruption
    // fields. They have no boarding lifecycle or active weapon mechanism.
    state.player ??= { weaponChargeSeconds: 0 }; state.projectiles ??= [];
    return step(state, {}, {}, {}, {}, "hunter", input, 1 / 60, () => {});
  } };
}

test("a connected pad outside slot zero controls the hunt and keeps its slot", () => {
  const f = fixture();
  assert.equal(f.poll(), null);
  assert.equal(f.input.activeGamepadIndex, 2);
  f.primary.buttons[2].pressed = true; f.poll();
  assert.equal(f.input.pressed.delete("melee"), true);
  f.poll(); assert.equal(f.input.pressed.size, 0, "holding does not create repeated actions");
  f.pads[0] = f.pad(0); f.pads[0].buttons[7].pressed = true;
  f.primary.buttons[2].pressed = false; f.poll();
  assert.equal(f.input.activeGamepadIndex, 2);
  assert.equal(f.input.pressed.has("weapon"), false);
});

test("connecting while an attack is held requires neutral before accepting it", () => {
  const f = fixture();
  f.primary.buttons[7].pressed = true;
  f.poll(); f.poll();
  assert.equal(f.input.pressed.size, 0);
  f.primary.buttons[7].pressed = false; f.poll();
  f.primary.buttons[7].pressed = true; f.poll();
  assert.equal(f.input.pressed.has("weapon"), true);
});

test("controller reconnection requires a centered right stick before ordering the hound", () => {
  const f = fixture();
  f.primary.axes[2] = 0.9;
  f.poll();
  f.poll();
  assert.equal(f.input.gamepadNeedsNeutral, true);
  assert.equal(f.input.gamepadHoundOrderV147, null);
  f.primary.axes[2] = 0;
  f.poll();
  f.primary.axes[2] = 0.9;
  f.poll();
  assert.equal(f.input.gamepadHoundOrderV147, "drive");

  f.pads[2] = null;
  assert.equal(f.poll(), "gamepad-disconnected");
  assert.equal(f.input.gamepadHoundOrderV147, null);
  f.pads[2] = f.primary;
  f.poll();
  f.poll();
  assert.equal(f.input.gamepadHoundOrderV147, null);
  f.primary.axes[2] = 0;
  f.poll();
  f.primary.axes[2] = -0.9;
  f.poll();
  assert.equal(f.input.gamepadHoundOrderV147, "attack");
});

test("a right-stick order during the pause is discarded without advancing the hunt", () => {
  const f = fixture();
  f.poll();
  const state = { phase: "tracking", paused: true, elapsed: 20 };
  f.primary.axes[2] = 0.9;
  f.step(state);
  assert.equal(state.elapsed, 20);
  assert.equal(f.input.gamepadHoundOrderV147, null);
  f.poll();
  assert.equal(f.input.gamepadHoundOrderV147, null, "a held stick must not regain its queued order");
});

test("active gamepad loss pauses before simulation time can advance", () => {
  const f = fixture(); f.poll();
  f.primary.axes[0] = 1; f.poll();
  f.pads[2] = null;
  const state = { phase: "tracking", paused: false, elapsed: 20 };
  f.step(state);
  assert.equal(state.paused, true);
  assert.equal(state.elapsed, 20);
  assert.equal(f.input.gamepadHeld.size, 0);
  assert.equal(f.input.pressed.size, 0);
  assert.match(f.messages[0], /déconnectée/);
});

test("focus loss cannot be bypassed by Start and requires neutral on return", () => {
  const f = fixture(); f.poll();
  f.document.hidden = true;
  f.primary.buttons[9].pressed = true;
  const state = { phase: "tracking", paused: false, elapsed: 20 };
  f.step(state);
  assert.equal(state.paused, true);
  f.document.hidden = false;
  f.step(state);
  assert.equal(state.paused, true, "held Start cannot resume immediately");
  assert.equal(f.input.pressed.size, 0);
  f.primary.buttons[9].pressed = false; f.poll();
  f.primary.buttons[9].pressed = true; f.poll();
  assert.equal(f.input.pressed.has("pause"), true);
});

test("a denied gamepad API never crashes or clears keyboard controls", () => {
  const f = fixture(); f.poll();
  f.navigator.getGamepads = () => { throw new Error("SecurityError"); };
  f.input.keyboardHeld.add("left");
  assert.equal(f.poll(), "gamepad-disconnected");
  assert.equal(f.input.keyboardHeld.has("left"), true);
  f.input.houndDirectOrderV147 = "recall";
  assert.equal(f.poll(), null, "disconnection is reported once");
  assert.equal(f.input.houndDirectOrderV147, "recall", "a HUD order survives absent or denied gamepad polling");
});

test("Start cannot change the paused state of a finished or dead hunt", () => {
  for (const phase of ["dead", "finished"]) {
    const f = fixture(); f.poll();
    f.primary.buttons[9].pressed = true;
    const state = { phase, paused: true, elapsed: 30 };
    f.step(state);
    assert.equal(state.paused, true);
    assert.equal(state.elapsed, 30);
    assert.equal(f.input.pressed.size, 0);
  }
});


test("gamepad dialog actions are edge-triggered and do not repeat while held", () => {
  const f = fixture(); f.poll();
  f.primary.axes[1] = 1; f.poll(); f.poll();
  assert.deepEqual(Array.from(f.input.gamepadDialogActions), ["next"]);
  f.primary.buttons[0].pressed = true; f.poll(); f.poll();
  assert.deepEqual(Array.from(f.input.gamepadDialogActions), ["next", "activate"]);
});

test("pause and death dialogs can move focus and activate a button entirely from the pad", () => {
  const activate = [];
  const ownerDocument = { activeElement: null };
  const buttons = ["retry", "suspend", "return"].map(name => ({ focus() { ownerDocument.activeElement = this; }, click() { activate.push(name); } }));
  ownerDocument.activeElement = buttons[0];
  const dialog = { ownerDocument, querySelectorAll: () => buttons };
  const navigate = runtimeFunction("navigateHuntDialogWithGamepad", {});
  navigate(dialog, ["previous"]);
  assert.equal(ownerDocument.activeElement, buttons[2], "navigation wraps in the dialog");
  navigate(dialog, ["next", "activate"]);
  assert.deepEqual(activate, ["retry"]);
  navigate(null, ["activate"]);
  assert.equal(activate.length, 1, "no background action without an open dialog");
});


test("controller aim ignores a stale mouse position while pointer aim remains precise", () => {
  const bind = jumpModule.exports.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
  const nativeAim = { ...jumpModule.exports, hunterWeaponUsesWristAim, HUNTER_BIND_FRAME: bind };
  const hunterWeaponProjectileOrigin = runtimeFunction("hunterWeaponProjectileOrigin", nativeAim);
  const hunterModelUsesWristAimV275 = runtimeFunction("hunterModelUsesWristAimV275", nativeAim);
  const wristCannonActionBlocked = runtimeFunction("wristCannonActionBlocked", {});
  const wristCannonAimAngle = runtimeFunction("wristCannonAimAngle", { wristCannonActionBlocked });
  const updateAim = runtimeFunction("updateAimState", {
    isHeld: (input, action) => input.keyboardHeld.has(action) || input.gamepadHeld.has(action),
    equippedWeapon: () => ({ id: "plasma-caster" }), selectedHandWeapon: () => null,
    solvePlayerRigFrame: () => ({ ...bind, anchors: { ...bind.anchors, muzzle: { x: 0, y: 50 } } }),
    distance: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    clamp: (n, min, max) => Math.max(min, Math.min(max, n)), VIEW_HEIGHT: 720,
    PILOT_MISSION_ID, OSERIS_VERTICAL_BOUNDS,
    // Keep this aim fixture's declared range, with real charge/energy stats.
    effectiveWeaponStats: (weaponId, level) => ({ ...jumpModule.exports.effectiveWeaponStats(weaponId, level), rangePx: 820 }),
    selectedProducedArsenal: jumpModule.exports.selectedProducedArsenal,
    resolveWeaponModelAttack: jumpModule.exports.resolveWeaponModelAttack,
    resolveWeaponModelGameplay: jumpModule.exports.resolveWeaponModelGameplay,
    weaponModelChargeRatio: jumpModule.exports.weaponModelChargeRatio,
    hunterModelUsesWristAimV275, wristCannonActionBlocked, wristCannonAimAngle,
    huntCasterReadyV1: jumpModule.exports.huntCasterReadyV1,
    stepHuntCasterMotionV1: jumpModule.exports.stepHuntCasterMotionV1,
    WEAPON_BY_ID, hunterWeaponChargeRatio, hunterWeaponUsesHandAim, hunterWeaponUsesWristAim,
    stepHuntPlasmaLock, huntStructuralBarrierV94, sweptProjectileImpactTime,
    hunterWeaponProjectileOrigin, producedArsenalVisualFor: jumpModule.exports.producedArsenalVisualFor,
    hunterInitialMaskState: runtimeFunction("hunterInitialMaskState", nativeAim),
  });
  const input = { keyboardHeld: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: { x: 100, y: 100 } };
  const state = { player: { aiming: false, maskOn: true, activeWeaponSlot: 1, weaponCooldown: 0, weaponChargeSeconds: 0, aimPoint: { x: 0, y: 0 }, facing: 1 }, cameraX: 0, cameraY: 0, world: { width: 8400, floorY: 624, missionId: "ice-cryostalker", platforms: [], covers: [] }, boss: { active: false }, enemies: [{ id: "active-prey", x: 600, y: 30, width: 40, height: 40, alive: true, active: true }] };
  updateAim(state, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
  assert.deepEqual(state.player.aimPoint, { x: 100, y: 100 });
  input.keyboardHeld.clear(); input.gamepadHeld.add("aim");
  updateAim(state, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
  assert.deepEqual(state.player.aimPoint, { x: 620, y: 46.8 });

  assert.equal(state.plasmaLock.targetId, "active-prey");

  input.gamepadHeld.clear();
  input.accessibility = { aimInput: "toggle" };
  input.gamepadAimToggleV112 = true;
  input.keyboardHeld.add("aim");
  updateAim(state, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
  assert.deepEqual(state.player.aimPoint, { x: 620, y: 46.8 }, "latched gamepad aim remains independent of the pointer");
  input.gamepadAimToggleV112 = false;
  state.world.missionId = PILOT_MISSION_ID; state.cameraY = -560;
  input.pointerScreen = { x: 100, y: 140 };
  updateAim(state, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
  assert.deepEqual(state.player.aimPoint, { x: 100, y: -420 }, "pointer screen coordinates follow the vertical world camera");
  input.pointerScreen.y = -400;
  updateAim(state, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
  assert.equal(state.player.aimPoint.y, OSERIS_VERTICAL_BOUNDS.minY, "pointer aim remains inside the authored Oseris ceiling");

  input.gamepadHeld.add("aim");
  for (let frame = 0; frame < 24; frame += 1) {
    updateAim(state, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
  }
  assert.equal(state.plasmaLock.progress, 1);

  for (const blocked of [
    { trophyExtracting: true },
    { trophyVictory: { complete: false } },
    { dropShip: { phase: "boarding" } },
    { player: { ...state.player, melee: { phase: "active", defensePhase: "neutral" } } },
    { player: { ...state.player, melee: { phase: "idle", defensePhase: "parry" } } },
    { player: { ...state.player, melee: { phase: "idle", defensePhase: "dodge" } } },
    { player: { ...state.player, medicompTreatment: { interrupted: false } } },
  ]) {
    const restricted = { ...state, player: { ...state.player }, ...blocked };
    restricted.player.aimPoint = { ...state.player.aimPoint };
    updateAim(restricted, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
    assert.equal(restricted.player.aiming, true, "the aim command remains available to the parry handler");
    assert.equal(restricted.plasmaLock, null);
    assert.equal(restricted.player.weaponChargeSeconds, 0);
  }

  state.energyWeaponsLocked = true;
  updateAim(state, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
  assert.equal(state.plasmaLock, null);
  assert.equal(state.player.weaponChargeSeconds, 0);

  state.energyWeaponsLocked = false;
  state.player.maskOn = false;
  updateAim(state, input, { weaponIds: ["wristblades", "plasma-caster"] }, 1 / 60, { weaponUpgrades: {} }, { biomaskId: "classic" });
  assert.equal(state.plasmaLock, null);
  assert.ok(state.player.weaponChargeSeconds > 0, "a manual shot can still charge with the biomask removed");
});
