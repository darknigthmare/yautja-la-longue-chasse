import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, playerWeapon, updateProjectiles, stepGame, captureCheckpoint,
    serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export function decodeRecoveryCheckpointJson(serialized) { return deserializeActiveHuntCheckpoint(JSON.parse(serialized)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const models = [["combistick", "wolf-combistick-avpr"], ["yautja-bow", "dek-bow-badlands"],
  ["spear-gun", "feral-spear-gun-neca"], ["shuriken", "wolf-shuriken-avpr"]];

function fixture(weaponId = "combistick", modelId = "wolf-combistick-avpr", angle = 0) {
  const save = m.defaultSave("2026-12-07T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", weaponId];
  save.appearance.producedArsenalSelections = { [weaponId]: modelId };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  const enemyTemplate = state.enemies[0];
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height - 240,
    activeWeaponSlot: 1, facing: 1, aiming: true, aimAngle: angle, energy: state.player.maxEnergy });
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const initialAmmo = state.player.weaponAmmo[1];
  m.playerWeapon(state, mission, save.loadout, save.inventory, save.appearance);
  assert.equal(state.projectiles.length, 1, `${modelId}: real launch`);
  const shot = state.projectiles[0];
  assert.equal(shot.weaponModelId, modelId); assert.equal(shot.recovery, "pickup");
  assert.equal(state.player.weaponAmmo[1], initialAmmo - 1);
  return { save, mission, state, shot, initialAmmo, enemyTemplate };
}

function impact(f) {
  const { state, shot, enemyTemplate } = f;
  const originY = shot.y;
  state.enemies = Array.from({ length: shot.maxTargetHits }, (_, index) => ({ ...enemyTemplate,
    id: index ? `${enemyTemplate.id}-recovery-${index}` : enemyTemplate.id,
    active: true, alive: true, health: 500, maxHealth: 500, scanned: true,
    x: shot.x + 40 + 30 * index, y: originY - 10, width: 10, height: 20,
    moveSpeed: 0, damage: 0, attackCooldown: 1000, restrainedUntil: 0, hitStunSeconds: 0,
    knockbackVelocityX: 0, knockbackVelocityY: 0, waveActivationAt: null }));
  m.updateProjectiles(state, f.mission, 0.15);
  assert.equal(shot.spentPickup, true); assert.equal(shot.damage, 0);
  assert.equal(shot.y, originY, "becoming recoverable preserves the actual impact height");
  assert.equal(shot.velocityY, 0);
  assert.ok(state.enemies.every(enemy => enemy.health < 500), "the real throw reaches its authored contact cap");
}

function land(f) {
  const previousHealth = f.state.enemies.map(enemy => enemy.health);
  let previousY = f.shot.y;
  for (let frame = 0; frame < 180; frame++) {
    m.updateProjectiles(f.state, f.mission, 1 / 60);
    assert.ok(f.shot.y >= previousY - 1e-7, "a falling pickup cannot teleport onto a support above it");
    assert.ok(f.state.projectiles.includes(f.shot), "the charge remains in the world until collected");
    assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
    previousY = f.shot.y;
    if (f.shot.velocityY === 0) {
      assert.deepEqual(f.state.enemies.map(enemy => enemy.health), previousHealth, "the spent object deals no falling damage");
      return;
    }
  }
  assert.fail("the pickup did not reach a support within three simulation seconds");
}

function collectOnce(f) {
  f.state.player.activeWeaponSlot = 0;
  const otherAmmo = f.state.player.weaponAmmo[0];
  Object.assign(f.state.player, { x: f.shot.x - f.state.player.width / 2,
    y: f.shot.y + f.shot.radius - f.state.player.height });
  m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo, "restore the original slot, even while backup blades are selected");
  assert.equal(f.state.player.weaponAmmo[0], otherAmmo);
  m.updateProjectiles(f.state, f.mission, 1);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo, "a collected object cannot restore a second charge");
}

test("real recoverable weapon families fall to the first solid, one-way or protective-cover support below impact", () => {
  for (const [weaponId, modelId] of models) for (const supportKind of ["solid", "one-way", "cover"]) {
    const f = fixture(weaponId, modelId), { shot, state } = f;
    const upper = { id: "upper", x: shot.x + 20, y: shot.y - 50, width: 200, height: 5, collision: "solid" };
    const lower = { ...upper, id: "lower", y: shot.y + 160 };
    const support = { ...upper, id: "first-support", y: shot.y + 80, collision: supportKind };
    state.world.platforms = [lower, upper];
    if (supportKind === "cover") state.world.covers = [{ ...support, protection: 1, destructible: true }];
    else state.world.platforms.push(support);
    impact(f);
    const before = plain(shot);
    m.updateProjectiles(state, f.mission, 0);
    assert.deepEqual(plain(shot), before, "zero simulation time cannot advance a fall");
    land(f);
    assert.ok(Math.abs(shot.y - (support.y - shot.radius)) < 1e-6, `${modelId}:${supportKind}: use the nearest support`);
    assert.ok(shot.y < state.world.floorY - shot.radius, "keep an elevated charge on its elevated route");
    collectOnce(f);
  }
});

test("a coarse falling step cannot skip a thin first support or land on a platform above the deposit", () => {
  const f = fixture(), { shot, state } = f;
  const support = { id: "thin-first", x: shot.x + 20, y: shot.y + 40, width: 200, height: 1, collision: "one-way" };
  state.world.platforms = [{ ...support, id: "farther-listed-first", y: shot.y + 150 },
    { ...support, id: "overhead", y: shot.y - 60, collision: "solid" }, support];
  impact(f);
  m.updateProjectiles(state, f.mission, 0.6);
  assert.ok(Math.abs(shot.y - (support.y - shot.radius)) < 1e-6);
  assert.equal(shot.velocityY, 0);

  const aboveOnly = fixture();
  aboveOnly.state.world.platforms = [{ ...support, x: aboveOnly.shot.x + 20, y: aboveOnly.shot.y - 60, collision: "one-way" }];
  impact(aboveOnly); land(aboveOnly);
  assert.equal(aboveOnly.shot.y, aboveOnly.state.world.floorY - aboveOnly.shot.radius);
});

test("a real side-face impact drops beside the wall and never climbs onto its higher top", () => {
  const f = fixture(), { shot, state } = f, impactY = shot.y;
  const wall = { id: "side-face", x: shot.x + 35, y: impactY - 80, width: 12, height: 180, collision: "solid" };
  const support = { id: "below-wall", x: shot.x + 10, y: impactY + 140, width: 200, height: 4, collision: "one-way" };
  state.world.platforms = [wall, support];
  m.updateProjectiles(state, f.mission, 0.2);
  assert.equal(shot.spentPickup, true); assert.equal(shot.y, impactY);
  assert.ok(Math.abs(shot.x + shot.radius - wall.x) < 1e-6, "deposit remains against the struck side");
  land(f);
  assert.ok(Math.abs(shot.y - (support.y - shot.radius)) < 1e-6);
  assert.ok(Math.abs(shot.x + shot.radius - wall.x) < 1e-6, "falling does not move through the side face");
  collectOnce(f);
});

test("an expired throw falls through open space and a downward throw meets the global floor without an upward snap", () => {
  const expired = fixture();
  for (let frame = 0; frame < 180 && !expired.shot.spentPickup; frame++) m.updateProjectiles(expired.state, expired.mission, 1 / 60);
  assert.equal(expired.shot.spentPickup, true);
  assert.ok(expired.shot.y < expired.state.world.floorY - expired.shot.radius);
  land(expired);
  assert.equal(expired.shot.y, expired.state.world.floorY - expired.shot.radius);
  collectOnce(expired);

  const downward = fixture("combistick", "wolf-combistick-avpr", Math.PI / 2);
  let previousY = downward.shot.y;
  for (let frame = 0; frame < 180 && !downward.shot.spentPickup; frame++) {
    m.updateProjectiles(downward.state, downward.mission, 1 / 60);
    assert.ok(downward.shot.y >= previousY - 1e-7);
    assert.ok(downward.shot.y <= downward.state.world.floorY - downward.shot.radius + 1e-6,
      "the real outbound projectile cannot pass below the global floor before becoming recoverable");
    previousY = downward.shot.y;
  }
  assert.equal(downward.shot.spentPickup, true);
  assert.ok(Math.abs(downward.shot.y - (downward.state.world.floorY - downward.shot.radius)) < 1e-6);
  collectOnce(downward);
});

test("a removed platform or destroyed cover releases its pickup onto the next surviving support", () => {
  for (const coverSupport of [false, true]) {
    const f = fixture(), { shot, state } = f;
    const support = { id: "removable", x: shot.x + 20, y: shot.y + 60, width: 200, height: 5, collision: "solid" };
    if (coverSupport) state.world.covers = [{ ...support, protection: 1, destructible: true }];
    else state.world.platforms = [support];
    impact(f); land(f);
    assert.ok(Math.abs(shot.y - (support.y - shot.radius)) < 1e-6);
    if (coverSupport) state.brokenPillarIds.add(support.id);
    else state.world.platforms = [];
    land(f);
    assert.equal(shot.y, state.world.floorY - shot.radius);
    collectOnce(f);
  }
});

test("falling pickups survive real resume serialization while retry refunds once and clears the projectile", () => {
  const f = fixture(); impact(f);
  m.updateProjectiles(f.state, f.mission, 0.08);
  assert.ok(f.shot.velocityY > 0);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const envelope = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  const decoded = m.decodeRecoveryCheckpointJson(JSON.stringify(envelope));
  assert.ok(decoded, "the real checksum and semantic decoder accept the falling pickup");
  const expected = plain(f.shot);
  const resumed = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(resumed.projectiles[0]), expected);
  assert.equal(resumed.player.weaponAmmo[1], f.initialAmmo - 1);
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  assert.equal(resumed.paused, true);
  m.stepGame(resumed, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", input, 1, () => {});
  assert.deepEqual(plain(resumed.projectiles[0]), expected, "the paused resume cannot advance or collect the falling object");
  resumed.paused = false;
  const resumedShot = resumed.projectiles[0];
  collectOnce({ ...f, state: resumed, shot: resumedShot });
  assert.deepEqual(plain(checkpoint.projectiles[0]), expected, "collecting cannot mutate the stored object");

  const retryCheckpoint = m.captureCheckpoint(f.state, "retry");
  const retry = m.restoreCheckpoint(f.state, retryCheckpoint, "retry");
  assert.equal(retry.player.weaponAmmo[1], f.initialAmmo);
  assert.equal(retry.projectiles.length, 0, "retry cannot leave a refunded charge in the world");
  m.updateProjectiles(retry, f.mission, 1);
  assert.equal(retry.player.weaponAmmo[1], f.initialAmmo);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1, "checkpoint capture does not mutate live ammunition");
});
