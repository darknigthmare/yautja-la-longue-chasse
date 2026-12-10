import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build, stop } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, playerWeapon, updateProjectiles, snapshot, stepGame, captureCheckpoint,
    serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {createMimicryTrapV275} from './systems/mimicryTrapsV275';
  export function decodeDiscCheckpointV277(serialized) { return deserializeActiveHuntCheckpoint(JSON.parse(serialized)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function fixture(modelId = "smart-disc-phg", angle = 0, weaponId = "smart-disc") {
  const save = m.defaultSave("2026-12-09T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", weaponId];
  save.appearance.producedArsenalSelections = { [weaponId]: modelId };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height - 180,
    activeWeaponSlot: 1, facing: 1, aiming: true, aimAngle: angle, energy: state.player.maxEnergy });
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const initialAmmo = state.player.weaponAmmo[1];
  m.playerWeapon(state, mission, save.loadout, save.inventory, save.appearance);
  assert.equal(state.projectiles.length, 1, `${modelId}: the real equipped model launches`);
  const shot = state.projectiles[0];
  assert.equal(shot.weaponModelId, modelId); assert.equal(shot.recovery, "return");
  assert.equal(state.player.weaponAmmo[1], initialAmmo - 1);
  return { save, mission, state, shot, initialAmmo };
}

function recall(f) {
  m.updateProjectiles(f.state, f.mission, 0.12);
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.shot.returning, true, "use the native recall command while its throw cooldown is active");
}

function blockedReturn(f, obstacle = "wall", delta = 0.5) {
  recall(f);
  const barrier = { id: "return-barrier", x: f.shot.x - 35, y: 0,
    width: 2, height: f.state.world.floorY, collision: "solid" };
  if (obstacle === "cover") f.state.world.covers = [{ ...barrier, protection: 1, destructible: false }];
  else f.state.world.platforms = [barrier];
  m.updateProjectiles(f.state, f.mission, delta);
  assert.equal(f.state.projectiles.length, 1, "the blocked weapon remains at the struck surface");
  assert.equal(f.shot.spentPickup, true); assert.equal(f.shot.recovery, "pickup");
  assert.equal(f.shot.returning, false); assert.equal(f.shot.damage, 0);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1, "no remote refund through the barrier");
  assert.ok(Math.abs(f.shot.x - f.shot.radius - barrier.x - barrier.width) < 1e-5,
    "the returning disc stops on the outward face of the first physical obstacle");
  return barrier;
}

function collectOnce(f) {
  f.state.world.platforms = []; f.state.world.covers = [];
  f.state.player.activeWeaponSlot = 0;
  const otherAmmo = f.state.player.weaponAmmo[0];
  Object.assign(f.state.player, { x: f.shot.x - f.state.player.width / 2,
    y: f.shot.y + f.shot.radius - f.state.player.height });
  m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo, "pickup restores the original slot, even while blades are selected");
  assert.equal(f.state.player.weaponAmmo[0], otherAmmo);
  m.updateProjectiles(f.state, f.mission, 1);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo, "a collected disc cannot refund a second charge");
}

test("PHG, City and Ancient discs deposit a harmless physical weapon when a wall blocks their return", () => {
  for (const modelId of ["smart-disc-phg", "city-smart-disc", "cleopatra-ancient-disc-phg"]) {
    const f = fixture(modelId); blockedReturn(f);
    const deposited = plain(f.shot);
    m.updateProjectiles(f.state, f.mission, 0);
    assert.deepEqual(plain(f.shot), deposited, "zero time preserves the drop");
    m.updateProjectiles(f.state, f.mission, 0.05);
    assert.ok(f.shot.y > deposited.y, "the spent disc falls from the real collision height");
    assert.equal(f.shot.weaponModelId, modelId, "the pickup keeps the actually thrown variant");
    collectOnce(f);
  }
});

test("the final return segment must clear solid walls and protective covers before a disc can be caught", () => {
  for (const obstacle of ["wall", "cover"]) {
    const f = fixture();
    blockedReturn(f, obstacle, 0.5); // This coarse step would reach the hunter in the old flight solver.
    assert.equal(m.snapshot(f.state, f.mission).smartDiscFlight, null, "a dropped disc is no longer advertised as flying");
    const before = plain(f.shot);
    f.state.player.weaponCooldown = 0;
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    assert.deepEqual(plain(f.shot), before, "pressing recall cannot relaunch a deposited disc");
    assert.equal(f.state.projectiles.length, 1);
  }
});

test("return grace only lets a disc leave its last cover face, never turn back through that cover", () => {
  const f = fixture();
  const cover = { id: "last-hit-cover", x: f.shot.x + 40, y: 0,
    width: 3, height: f.state.world.floorY, protection: 1, destructible: false };
  f.state.world.covers = [cover];
  m.updateProjectiles(f.state, f.mission, 0.1);
  assert.equal(f.shot.returning, true);
  assert.ok(f.shot.coverGraceSeconds > 0);
  assert.ok(Math.abs(f.shot.x + f.shot.radius - cover.x) < 1e-5);
  // The hunter has crossed an adjacent passage before the next return step.
  f.state.player.x = cover.x + cover.width + 20;
  m.updateProjectiles(f.state, f.mission, 0.1);
  assert.equal(f.state.projectiles.length, 1);
  assert.equal(f.shot.spentPickup, true, "return grace cannot turn into permission to enter the wall");
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
  assert.ok(Math.abs(f.shot.x + f.shot.radius - cover.x) < 1e-5, "deposit on the same accessible side");
});

test("a return whose lifetime expires deposits at its last reachable point instead of completing a coarse catch", () => {
  const f = fixture(); recall(f);
  const position = { x: f.shot.x, y: f.shot.y };
  f.shot.life = 0.001;
  m.updateProjectiles(f.state, f.mission, 0.5);
  assert.equal(f.state.projectiles.length, 1);
  assert.equal(f.shot.spentPickup, true); assert.equal(f.shot.recovery, "pickup");
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
  assert.ok(Math.hypot(f.shot.x - position.x, f.shot.y - position.y) <= f.shot.flightSpeed * 0.001 + 1e-5,
    "the expired disc cannot spend the rest of the frame travelling through the world");
  collectOnce(f);
});

test("the final return segment can strike an actual mimicry device without remotely refunding the disc", () => {
  const f = fixture(); recall(f);
  const hunter = { x: f.state.player.x + f.state.player.width / 2,
    y: f.state.player.y + f.state.player.height * 0.45 };
  const point = { x: (f.shot.x + hunter.x) / 2, y: (f.shot.y + hunter.y) / 2 };
  const device = m.createMimicryTrapV275({ id: "audio-decoy:0", ownerId: "hunter", kind: "audio-decoy",
    origin: point, destination: point, facing: 1, elapsedSeconds: f.state.elapsed,
    configuration: { clipId: "yautja-click", trigger: "proximity" }, placement: "ground" });
  assert.equal(device.ok, true);
  f.state.traps = [device.trap];
  m.updateProjectiles(f.state, f.mission, 0.5);
  assert.equal(f.state.traps.length, 0, "the first device on the native sweep is neutralized");
  assert.equal(f.state.projectiles.length, 1);
  assert.equal(f.shot.spentPickup, true); assert.equal(f.shot.damage, 0);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
  collectOnce(f);
});

test("a downward outbound disc meets the world floor and can still return on an unobstructed route", () => {
  const f = fixture("smart-disc-phg", Math.PI / 2);
  f.state.player.aiming = false;
  for (let frame = 0; frame < 60 && !f.shot.returning; frame++) m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.shot.returning, true);
  assert.ok(f.shot.y <= f.state.world.floorY - f.shot.radius + 1e-5, "the disc cannot fly below the solid world floor");
  for (let frame = 0; frame < 180 && f.state.projectiles.length; frame++) m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo, "a clear physical return still catches normally");
});

test("a dropped disc cannot be collected through a thin wall even when pickup and actor rectangles overlap", () => {
  const f = fixture(); blockedReturn(f);
  f.state.world.platforms = []; f.state.world.covers = [];
  m.updateProjectiles(f.state, f.mission, 1);
  const wall = { id: "pickup-wall", x: f.shot.x - f.shot.radius - 3, y: 0,
    width: 1, height: f.state.world.floorY, collision: "solid" };
  f.state.world.platforms = [wall];
  Object.assign(f.state.player, { x: wall.x - f.state.player.width - 0.5,
    y: f.shot.y + f.shot.radius - f.state.player.height });
  m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 1, "a nearby unreachable disc remains in the world");
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo - 1);
  f.state.world.platforms = [];
  m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0, "opening the path allows the same physical pickup");
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo);
});

test("deposited Smart Discs survive native checkpoint resume, pause and retry with exactly one owned copy", () => {
  const f = fixture(); blockedReturn(f);
  m.updateProjectiles(f.state, f.mission, 0.05);
  const saved = m.captureCheckpoint(f.state, "resume");
  const envelope = m.serializeActiveHuntCheckpoint(saved, 0);
  const decoded = m.decodeDiscCheckpointV277(JSON.stringify(envelope));
  assert.ok(decoded, "the real checksum and semantic decoder retain the deposited return weapon");
  const expected = plain(f.shot);
  const resumed = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(resumed.projectiles[0]), expected);
  assert.equal(resumed.player.weaponAmmo[1], f.initialAmmo - 1);
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  assert.equal(resumed.paused, true);
  m.stepGame(resumed, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", input, 1, () => {});
  assert.deepEqual(plain(resumed.projectiles[0]), expected, "paused resume does not move or refund the stored object");
  resumed.paused = false;
  collectOnce({ ...f, state: resumed, shot: resumed.projectiles[0] });
  assert.deepEqual(plain(saved.projectiles[0]), expected, "collecting after resume cannot mutate the checkpoint");

  const duplicated = m.captureCheckpoint(f.state, "resume");
  duplicated.player.weaponAmmo[1] = f.initialAmmo;
  assert.equal(m.decodeDiscCheckpointV277(JSON.stringify(m.serializeActiveHuntCheckpoint(duplicated, 0))), null,
    "a forged carried copy plus the dropped copy is rejected even with a recomputed envelope checksum");
  const retried = m.restoreCheckpoint(f.state, m.captureCheckpoint(f.state, "retry"), "retry");
  assert.equal(retried.player.weaponAmmo[1], f.initialAmmo);
  assert.equal(retried.projectiles.length, 0, "retry refunds and removes the world copy together");
  m.updateProjectiles(retried, f.mission, 1);
  assert.equal(retried.player.weaponAmmo[1], f.initialAmmo);
});

test("the separate cabled grappling hook retains its historical blocked-return safety recovery", () => {
  const f = fixture("lasershot-assault-cannon-neca", 0, "grappling-hook");
  recall(f);
  f.state.world.platforms = [{ id: "claw-wall", x: f.shot.x - 35, y: 0,
    width: 2, height: f.state.world.floorY, collision: "solid" }];
  m.updateProjectiles(f.state, f.mission, 0.5);
  assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.player.weaponAmmo[1], f.initialAmmo);
});
