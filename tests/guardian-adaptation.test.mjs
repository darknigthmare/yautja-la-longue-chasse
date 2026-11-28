import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { build } from "esbuild";
const systemsSource = await readFile(new URL("../app/game/systems/huntSystems.ts", import.meta.url), "utf8");
const systemsCode = ts.transpileModule(systemsSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const hunt = await import(`data:text/javascript;base64,${Buffer.from(systemsCode).toString("base64")}`);
const canvasSource = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const canvasAst = ts.createSourceFile("HuntCanvas.tsx", canvasSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
// The save probe uses the complete production closure: discovery, rites,
// insertion, geometry and clone helpers must not be replaced with test stubs.
const nativeBundle = await build({ stdin: {
  contents: `${canvasSource.replace("export default function HuntCanvas", "function HuntCanvas")}
export { makeGameState, captureCheckpoint, restoreCheckpoint, playerWeapon, updateBoss };
export { defaultSave } from "./save";
export { MISSION_BY_ID } from "./data";
`, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), loader: "tsx",
}, bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const nativeModule = { exports: {} };
runInNewContext(nativeBundle.outputFiles[0].text, { module: nativeModule, exports: nativeModule.exports, require: createRequire(import.meta.url) });
const native = nativeModule.exports;
function canvasFunction(name, dependencies) {
  const node = canvasAst.statements.find((candidate) => ts.isFunctionDeclaration(candidate) && candidate.name?.text === name);
  assert.ok(node, `${name}: missing Canvas integration`);
  const code = ts.transpileModule(node.getText(canvasAst), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  return runInNewContext(`${code}\n${name};`, dependencies);
}
const input = (changes = {}) => ({
  deltaSeconds: 0.1, elapsedSeconds: 1, healthRatio: 0.9,
  distanceToPlayer: 300, lineOfSight: true, playerCloaked: false,
  playerOnHighGround: false, playerUsedRangedWeapon: false,
  playerUsedEnergyWeapon: false, bossHitPillar: false,
  disabledConsoleId: null, activeSupportCount: 0, ...changes,
});
const fresh = () => hunt.createBossMechanicState("ruins-ancient-guardian");
const advance = (state, changes = {}) => hunt.stepBossMechanics(state, input(changes));
const shot = (state, changes = {}) => advance(state, {
  playerUsedRangedWeapon: true, playerUsedEnergyWeapon: true, ...changes,
});
function warning() {
  let state = fresh();
  for (let index = 0; index < 3; index += 1) state = shot(state).state;
  return state;
}
function field() {
  return advance(warning(), { deltaSeconds: hunt.GUARDIAN_ADAPTATION.warningSeconds }).state;
}

test("three observed energy discharges start a warning before any field or resource lock", () => {
  let state = fresh();
  for (let count = 1; count <= 2; count += 1) {
    const step = shot(state);
    assert.equal(step.state.guardianAdaptation.energyUses, count);
    assert.equal(step.decision.energyWeaponsLocked, false);
    assert.equal(step.effects.length, 0);
    state = advance(step.state).state;
    assert.equal(state.guardianAdaptation.energyUses, count, "idle frame is not another shot");
  }
  const third = shot(state);
  assert.equal(third.state.guardianAdaptation.warningSeconds, 1.6);
  assert.equal(third.state.guardianAdaptation.fieldSeconds, 0);
  assert.equal(third.decision.energyWeaponsLocked, false);
  assert.equal(third.decision.attackId, null);
  assert.equal(third.decision.movement, "hold");
  assert.deepEqual(third.effects.map(({ kind }) => kind), ["guardian-adaptive-warning"]);
});

test("hidden, cloaked and distant energy shots are not counted; observation memory expires", () => {
  for (const hidden of [{ lineOfSight: false }, { playerCloaked: true }, { distanceToPlayer: 721 }]) {
    let state = fresh();
    for (let index = 0; index < 4; index += 1) state = shot(state, hidden).state;
    assert.equal(state.guardianAdaptation.energyUses, 0);
    assert.equal(state.guardianAdaptation.warningSeconds, 0);
  }
  let state = shot(shot(fresh()).state).state;
  state = advance(state, { deltaSeconds: 8.1 }).state;
  assert.equal(state.guardianAdaptation.energyUses, 0);
  assert.equal(shot(state).state.guardianAdaptation.energyUses, 1);
});

test("an observed kinetic shot interrupts energy repetition", () => {
  const state = shot(shot(fresh()).state).state;
  const varied = advance(state, { playerUsedRangedWeapon: true });
  assert.equal(varied.state.guardianAdaptation.energyUses, 0);
  assert.equal(shot(varied.state).state.guardianAdaptation.warningSeconds, 0);
});

test("the warned field persists beyond one tick then expires without renewal", () => {
  const prepared = warning();
  const early = advance(prepared, { deltaSeconds: 1 });
  assert.equal(early.decision.energyWeaponsLocked, false);
  assert.ok(early.state.guardianAdaptation.warningSeconds > 0);
  const activated = advance(early.state, { deltaSeconds: 0.61 });
  assert.equal(activated.decision.energyWeaponsLocked, true);
  assert.deepEqual(activated.effects.map(({ kind }) => kind), ["guardian-adaptive-field"]);
  const next = advance(activated.state, { deltaSeconds: 0.2, healthRatio: 0.2, playerUsedEnergyWeapon: true });
  assert.equal(next.decision.energyWeaponsLocked, true, "no next-tick reset");
  assert.ok(next.state.guardianAdaptation.fieldSeconds < activated.state.guardianAdaptation.fieldSeconds);
  assert.equal(next.effects.length, 0, "phase changes and injected shots cannot renew an active field");
  const expired = advance(next.state, { deltaSeconds: 4.5 });
  assert.equal(expired.decision.energyWeaponsLocked, false);
  assert.equal(expired.state.guardianAdaptation.fieldSeconds, 0);
});

for (const [name, escape] of Object.entries({
  cover: { lineOfSight: false }, cloak: { playerCloaked: true }, range: { distanceToPlayer: 730 },
})) {
  test(`${name} cancels the warning before any field activates`, () => {
    const escaped = advance(warning(), escape);
    assert.equal(escaped.state.guardianAdaptation.warningSeconds, 0);
    assert.equal(escaped.decision.energyWeaponsLocked, false);
    assert.deepEqual(escaped.effects.map(({ kind }) => kind), ["guardian-adaptive-evaded"]);
    const returned = advance(escaped.state);
    assert.equal(returned.effects.length, 0);
    assert.equal(returned.state.guardianAdaptation.fieldSeconds, 0);
  });
}

test("cover or range releases energy weapons while a running field keeps its original deadline", () => {
  const active = field();
  const escaped = advance(active, { lineOfSight: false });
  assert.equal(escaped.decision.energyWeaponsLocked, false);
  assert.ok(escaped.state.guardianAdaptation.fieldSeconds > 0);
  const returned = advance(escaped.state);
  assert.equal(returned.decision.energyWeaponsLocked, true);
  assert.ok(returned.state.guardianAdaptation.fieldSeconds < active.guardianAdaptation.fieldSeconds);
});

test("legacy checkpoints initialize adaptation safely and new checkpoints resume the exact timer", () => {
  const legacy = fresh();
  delete legacy.guardianAdaptation;
  assert.equal(shot(legacy).state.guardianAdaptation.energyUses, 1);
  const saved = advance(field(), { deltaSeconds: 0.4 }).state;
  const restored = JSON.parse(JSON.stringify(saved));
  assert.deepEqual(advance(restored), advance(saved));
  const clone = canvasFunction("cloneBossMechanics", {})(saved);
  clone.guardianAdaptation.fieldSeconds = 0;
  assert.ok(saved.guardianAdaptation.fieldSeconds > 0, "checkpoint cloning does not alias the live timer");
});

test("restoring an old dead-boss checkpoint releases its stale energy lock", () => {
  const save = native.defaultSave("2026-11-05T00:00:00.000Z");
  const mission = native.MISSION_BY_ID["ruins-ancient-guardian"];
  const state = native.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, "guardian-legacy-resume", save.exploration);
  state.phase = "trophy"; state.elapsed = 300; state.boss.alive = false; state.boss.health = 0;
  state.energyWeaponsLocked = true;
  const checkpoint = native.captureCheckpoint(state, "resume");
  delete checkpoint.bossMechanics.guardianAdaptation;
  delete checkpoint.huntRites;
  delete checkpoint.ecosystem;
  delete checkpoint.insertion;
  for (const mode of ["resume", "retry"]) {
    const restored = native.restoreCheckpoint(state, checkpoint, mode);
    assert.equal(restored.energyWeaponsLocked, false, `${mode}: no permanent postmortem lock`);
    assert.equal(restored.boss.alive, false);
  }
  assert.equal(checkpoint.energyWeaponsLocked, true, "normalization does not mutate the saved input");
  const living = { ...checkpoint, boss: { ...checkpoint.boss, alive: true, health: 30 }, bossMechanics: field() };
  assert.equal(native.restoreCheckpoint(state, living, "resume").energyWeaponsLocked, true,
    "an actual living-boss field survives restoration until the next decision");
});

function weaponRuntime(weaponId = "plasma-caster") {
  const save = native.defaultSave("2026-11-05T00:00:00.000Z");
  const mission = native.MISSION_BY_ID["ruins-ancient-guardian"];
  const loadout = { ...save.loadout, weaponIds: [weaponId, "wristblades"] };
  const state = native.makeGameState(mission, loadout, save.inventory, "hunter", save.appearance,
    false, false, "guardian-weapon-runtime", save.exploration);
  state.phase = "target";
  state.player.activeWeaponSlot = 0;
  state.player.energy = 100;
  return {
    mission,
    state,
    fire: () => native.playerWeapon(state, mission, loadout, save.inventory),
  };
}

test("a locked charged shot leaves the real muzzle, pays once and follows the target point", () => {
  const runtime = weaponRuntime();
  const { state } = runtime;
  state.player.aiming = true;
  state.player.maskOn = true;
  state.player.aimAngle = 0;
  state.player.weaponChargeSeconds = 1.1;
  const point = { x: state.player.x + 200, y: state.player.y - 90 };
  state.plasmaLock = { targetId: "test-prey", point, progress: 1 };

  runtime.fire();
  assert.equal(state.projectiles.length, 1);
  const shot = state.projectiles[0];
  const correction = Math.atan2(point.y - shot.y, point.x - shot.x);
  assert.ok(Math.abs(Math.atan2(shot.velocityY, shot.velocityX) - correction) < 0.00001);
  assert.equal(shot.damage, 95);
  assert.ok(Math.abs(state.player.energy - 63.7) < 0.00001);
  assert.equal(state.player.weaponChargeSeconds, 0);
  runtime.fire();
  assert.equal(state.projectiles.length, 1, "cooldown prevents another charge or projectile");
  assert.ok(Math.abs(state.player.energy - 63.7) < 0.00001);
});

test("actual accepted Canvas energy shots drive the counter while blocked attempts consume nothing", () => {
  const runtime = weaponRuntime();
  let boss = fresh();
  for (let count = 0; count < 3; count += 1) {
    runtime.state.player.weaponCooldown = 0;
    runtime.state.playerUsedEnergyWeapon = false;
    runtime.state.playerUsedRangedWeapon = false;
    runtime.fire();
    boss = advance(boss, {
      playerUsedEnergyWeapon: runtime.state.playerUsedEnergyWeapon,
      playerUsedRangedWeapon: runtime.state.playerUsedRangedWeapon,
    }).state;
  }
  assert.equal(runtime.state.projectiles.length, 3);
  assert.equal(boss.guardianAdaptation.warningSeconds, 1.6);
  runtime.state.energyWeaponsLocked = true;
  runtime.state.player.weaponCooldown = 0;
  runtime.state.playerUsedEnergyWeapon = false;
  runtime.state.playerUsedRangedWeapon = false;
  const energy = runtime.state.player.energy;
  runtime.fire();
  assert.equal(runtime.state.player.energy, energy);
  assert.equal(runtime.state.projectiles.length, 3);
  assert.equal(runtime.state.playerUsedEnergyWeapon, false);
  const kinetic = weaponRuntime("yautja-bow");
  kinetic.state.energyWeaponsLocked = true;
  kinetic.fire();
  assert.equal(kinetic.state.projectiles.length, 1, "kinetic fire remains available under the lock");
  assert.equal(kinetic.state.playerUsedEnergyWeapon, false);
});

test("Canvas keeps the timed lock and only neutralizes exposed nearby plasma", () => {
  const runtime = weaponRuntime();
  const { mission, state } = runtime;
  state.elapsed = 10;
  state.world = { ...state.world, covers: [], platforms: [] };
  state.bossMechanics = { ...warning(), guardianAdaptation: { ...warning().guardianAdaptation, warningSeconds: 0.1 } };
  Object.assign(state.boss, {
    active: true,
    alive: true,
    health: state.boss.maxHealth * 0.9,
    x: 40,
    y: state.world.floorY - state.boss.height,
    knockbackRestY: state.world.floorY - state.boss.height,
    patrolLeft: 40,
  });
  Object.assign(state.player, {
    x: 300,
    y: state.world.floorY - state.player.height,
    grounded: true,
  });
  runtime.fire();
  const projectile = state.projectiles[0];
  state.player.energy = 100;
  state.player.weaponCooldown = 0;
  state.playerUsedRangedWeapon = false;
  state.playerUsedEnergyWeapon = false;
  const projectileY = state.boss.y + state.boss.height * 0.5;
  state.projectiles = [
    { ...projectile, id: "plasma", x: 120, y: projectileY },
    { ...projectile, id: "far-plasma", x: 1500, y: projectileY },
    { ...projectile, id: "arrow", weaponId: "yautja-bow", x: 120, y: projectileY },
    { ...projectile, id: "disc", weaponId: "smart-disc", x: 120, y: projectileY },
    { ...projectile, id: "hostile", hostile: true, x: 120, y: projectileY },
  ];

  native.updateBoss(state, mission, "hunter", 0.1);
  assert.equal(state.energyWeaponsLocked, true);
  assert.equal(Array.from(state.projectiles, ({ id }) => id).join(","), "far-plasma,arrow,disc,hostile");
  assert.equal(state.player.energy, 76);
  assert.equal(state.player.weaponCooldown, 0, "field does not also lock kinetic attacks");

  native.updateBoss(state, mission, "hunter", 0.1);
  assert.equal(state.energyWeaponsLocked, true);
  assert.equal(state.player.energy, 76, "activation drain occurs only once");
  assert.match(state.message, /armes cinétiques/);
});
