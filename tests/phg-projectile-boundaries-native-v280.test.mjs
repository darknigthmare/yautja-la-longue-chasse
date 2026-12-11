import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build, stop } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(process.env.PHG_V280_SOURCE ?? root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, playerWeapon, fireHostileProjectile, updateProjectiles, settleRecoverableProjectile, captureCheckpoint,
    serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export function decodeBoundaryCheckpointV280(serialized) { return deserializeActiveHuntCheckpoint(JSON.parse(serialized)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const models = [["combistick", "wolf-combistick-avpr"], ["yautja-bow", "dek-bow-badlands"],
  ["spear-gun", "feral-spear-gun-neca"], ["shuriken", "wolf-shuriken-avpr"]];

function fixture(weaponId = "combistick", modelId = "wolf-combistick-avpr", angle = 0) {
  const save = m.defaultSave("2026-12-10T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", weaponId];
  save.appearance.producedArsenalSelections = { [weaponId]: modelId };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  const enemyTemplate = state.enemies[0];
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height - 90,
    activeWeaponSlot: 1, facing: 1, aiming: true, aimAngle: angle, energy: state.player.maxEnergy });
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const initialAmmo = state.player.weaponAmmo[1];
  m.playerWeapon(state, mission, save.loadout, save.inventory, save.appearance);
  assert.equal(state.projectiles.length, 1, `${modelId}: the actual selected weapon launches`);
  const shot = state.projectiles[0];
  assert.equal(shot.weaponModelId, modelId);
  assert.equal(state.player.weaponAmmo[1], initialAmmo - 1);
  return { save, mission, state, shot, initialAmmo, enemyTemplate };
}

function target(f, offset) {
  const enemy = { ...f.enemyTemplate, active: true, alive: true, health: 500, maxHealth: 500,
    x: f.shot.x + offset, y: f.shot.y - 20, width: 10, height: 40, moveSpeed: 0,
    damage: 0, attackCooldown: 1000, restrainedUntil: 0, hitStunSeconds: 0,
    knockbackVelocityX: 0, knockbackVelocityY: 0, waveActivationAt: null };
  f.state.enemies = [enemy];
  return enemy;
}

function pit(f, from = f.shot.x - 100, width = 200) {
  f.state.world.pits = [{ id: "native-weapon-gap", x: from, width, damage: 20, lethal: false }];
  return f.state.world.pits[0];
}

for (const [weaponId, modelId] of models) test(`${weaponId} cannot strike beyond its remaining native flight time`, () => {
  const f = fixture(weaponId, modelId), enemy = target(f, 45);
  f.shot.coverGraceSeconds = 0;
  f.shot.life = 0.001;
  const origin = { x: f.shot.x, y: f.shot.y }, speed = Math.hypot(f.shot.velocityX, f.shot.velocityY);
  m.updateProjectiles(f.state, f.mission, 0.25);
  assert.equal(enemy.health, 500, "an expired weapon cannot spend the rest of the frame reaching a prey");
  assert.ok(Math.hypot(f.shot.x - origin.x, f.shot.y - origin.y) <= speed * 0.001 + 0.01);
  assert.equal(f.shot.spentPickup, true);
  assert.equal(f.shot.damage, 0);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1, "expiry deposits the paid object without refund");
});

test("delayed launch spends only its residual flight time, then expires at its real point", () => {
  const f = fixture(), enemy = target(f, 45);
  f.shot.launchDelaySeconds = 0.1; f.shot.life = 0.001; f.shot.coverGraceSeconds = 0;
  const x = f.shot.x;
  m.updateProjectiles(f.state, f.mission, 0.2);
  assert.equal(enemy.health, 500);
  assert.ok(f.shot.x - x < 2);
  assert.equal(f.shot.spentPickup, true);
});

test("a restored zero-life projectile cannot deliver an additional contact before becoming a pickup", () => {
  const f = fixture(); target(f, 0);
  f.shot.life = 0; f.shot.coverGraceSeconds = 0;
  const before = { x: f.shot.x, y: f.shot.y };
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const decoded = m.decodeBoundaryCheckpointV280(JSON.stringify(m.serializeActiveHuntCheckpoint(checkpoint, 0)));
  assert.ok(decoded, "a bounded zero-life legacy projectile remains loadable");
  const resumed = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  resumed.paused = false;
  m.updateProjectiles(resumed, f.mission, 1 / 60);
  assert.equal(resumed.enemies[0].health, 500);
  assert.equal(resumed.projectiles[0].x, before.x); assert.equal(resumed.projectiles[0].y, before.y);
  assert.equal(resumed.projectiles[0].spentPickup, true);
});

test("a downward thrown weapon traverses the actual floor opening without landing on an invisible floor", () => {
  const f = fixture("combistick", "wolf-combistick-avpr", Math.PI / 2);
  pit(f); f.state.player.x = 100;
  for (let i = 0; i < 30 && f.shot.y <= f.state.world.floorY + 10; i++) m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.ok(f.shot.y > f.state.world.floorY + 10, "the physical spear enters the same opening as the hunter");
  assert.equal(f.shot.spentPickup ?? false, false, "the void is not a weapon impact");
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
});

test("a spent native weapon falls into a pit and is removed without a remote refund", () => {
  const f = fixture(); pit(f); f.state.player.x = 100;
  m.settleRecoverableProjectile(f.state, f.shot);
  let crossedFloor = false;
  for (let i = 0; i < 180 && f.state.projectiles.length; i++) {
    m.updateProjectiles(f.state, f.mission, 1 / 60);
    crossedFloor ||= f.shot.y > f.state.world.floorY + f.shot.radius;
  }
  assert.equal(crossedFloor, true);
  assert.equal(f.state.projectiles.length, 0, "an inaccessible object is not retained forever on an invisible support");
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
  m.updateProjectiles(f.state, f.mission, 2);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
  const decoded = m.decodeBoundaryCheckpointV280(JSON.stringify(m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.state, "resume"), 0)));
  assert.ok(decoded, "loss does not require inventing a refundable world object in the checkpoint");
  const resumed = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(resumed.projectiles.length, 0);
  assert.equal(resumed.player.weaponAmmo[1], f.initialAmmo - 1);
});

test("a spent pickup on a real bridge over a pit still lands, saves and can be collected once", () => {
  const f = fixture(); pit(f); f.state.player.x = 100;
  const bridge = { id: "pit-bridge", x: f.shot.x - 30, y: f.state.world.floorY - 30,
    width: 60, height: 4, collision: "one-way" };
  f.state.world.platforms = [bridge];
  m.settleRecoverableProjectile(f.state, f.shot);
  for (let i = 0; i < 60; i++) m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.shot.y + f.shot.radius, bridge.y);
  assert.equal(f.state.projectiles.length, 1);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const decoded = m.decodeBoundaryCheckpointV280(JSON.stringify(m.serializeActiveHuntCheckpoint(checkpoint, 0)));
  assert.ok(decoded, "native semantic checkpoint retains the paid physical pickup");
  const resumed = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(resumed.projectiles[0]), plain(f.shot));
  resumed.paused = false;
  Object.assign(resumed.player, { x: f.shot.x - resumed.player.width / 2,
    y: bridge.y - resumed.player.height, activeWeaponSlot: 0 });
  m.updateProjectiles(resumed, f.mission, 1 / 60);
  assert.equal(resumed.projectiles.length, 0);
  assert.equal(resumed.player.weaponAmmo[1], f.initialAmmo);
  m.updateProjectiles(resumed, f.mission, 1);
  assert.equal(resumed.player.weaponAmmo[1], f.initialAmmo);
});

test("a gap narrower than the pickup body retains a real edge support", () => {
  const f = fixture(); pit(f, f.shot.x - f.shot.radius / 2, f.shot.radius);
  f.state.player.x = 100;
  m.settleRecoverableProjectile(f.state, f.shot);
  for (let i = 0; i < 60; i++) m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 1);
  assert.equal(f.shot.y + f.shot.radius, f.state.world.floorY);
});

test("an actual enemy shot expires before reaching the hunter beyond its remaining range", () => {
  const f = fixture(); f.state.projectiles = [];
  f.state.player.invulnerability = 0;
  const origin = { x: f.state.player.x - 45, y: f.state.player.y + f.state.player.height * 0.4 };
  m.fireHostileProjectile(f.state, f.enemyTemplate, 30, 600, "#fff", "enemy", 0,
    { x: f.state.player.x + f.state.player.width / 2, y: origin.y }, origin);
  const hostile = f.state.projectiles[0], health = f.state.player.health;
  assert.equal(hostile.hostile, true);
  hostile.life = 0.001;
  m.updateProjectiles(f.state, f.mission, 0.25);
  assert.equal(f.state.player.health, health);
  assert.equal(f.state.projectiles.length, 0);
  assert.ok(hostile.x - origin.x <= 0.601);
});

test("a contact inside the remaining flight window still damages the real target", () => {
  const f = fixture(), enemy = target(f, 20);
  f.shot.life = 0.1; f.shot.coverGraceSeconds = 0;
  m.updateProjectiles(f.state, f.mission, 0.25);
  assert.ok(enemy.health < 500);
  assert.equal(f.shot.spentPickup, true);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
});

test("a Smart Disc can enter a pit opening and return through that opening to the real glove", () => {
  const f = fixture("smart-disc", "smart-disc-phg", Math.PI / 2);
  pit(f);
  for (let i = 0; i < 30 && f.shot.y <= f.state.world.floorY + 10; i++) m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.ok(f.shot.y > f.state.world.floorY + 10);
  assert.equal(f.shot.returning, false, "there was no solid impact at the opening");
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.shot.returning, true, "use the actual selected-disc recall command");
  for (let i = 0; i < 120 && f.state.projectiles.length; i++) m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo);
});

test("an expiry already below an open floor never teleports its pickup back onto the rim", () => {
  const f = fixture(); pit(f); f.state.player.x = 100;
  f.shot.y = f.state.world.floorY + 15; f.shot.life = 0;
  m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.shot.y, f.state.world.floorY + 15);
  assert.equal(f.shot.spentPickup, true);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
});
