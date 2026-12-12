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
  export {makeGameState, activateGearSlot, updateHuntTraps, playerWeapon, updateProjectiles, fireHostileProjectile,
    captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {tickArsenalRuntime} from './systems/arsenal';
  export function decodeDeviceFlightCheckpointV278(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;

/** Use the paid equipment command and native ballistic update. Controlled world
 * geometry isolates first-contact ordering without replacing either integrator. */
function fixture(kind = "audio-decoy", weaponId = "smart-disc", modelId = "smart-disc-phg") {
  const save = m.defaultSave("2026-12-10T09:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.gearIds = [kind, kind === "snare" ? "audio-decoy" : "snare"];
  save.inventory.unlockedGearIds = [...new Set([...save.inventory.unlockedGearIds, ...save.loadout.gearIds])];
  save.loadout.weaponIds = ["wristblades", weaponId];
  save.appearance.producedArsenalSelections = { [weaponId]: modelId };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.phase = "tracking"; state.paused = false; state.elapsed = 10; state.huntRites.elapsed = 10;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height,
    previousY: state.world.floorY - state.player.height, grounded: true, climbing: false,
    facing: 1, aiming: true, aimAngle: 0, activeWeaponSlot: 1, velocityX: 0, velocityY: 0,
    weaponCooldown: 0, invulnerability: 0, energy: state.player.maxEnergy });
  state.player.aimPoint = { x: 1330, y: state.world.floorY - 18 };
  const enemy = state.enemies[0];
  assert.ok(enemy, "the authored mission supplies the projectile's source actor");
  Object.assign(enemy, { active: true, alive: true, health: 500, maxHealth: 500,
    x: 2600, y: state.world.floorY - enemy.height, velocityX: 35, velocityY: 0,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  if (kind !== "motion-sensor") Object.assign(state.mimicryProgramV275[kind], {
    placement: "throw", trigger: "repeat", clipId: "yautja-roar",
  });
  const charge = state.arsenal.slots[0].charges;
  m.activateGearSlot(state, 0);
  assert.equal(state.arsenal.slots[0].charges, charge - 1);
  const f = { save, mission, state, enemy, charge };
  tick(f, .18);
  const device = devices(f)[0];
  assert.ok(device);
  assert.equal(device.mimicryV275?.phase ?? device.phase, "flying");
  return { ...f, device };
}
function devices(f) { return [...f.state.traps, ...f.state.motionSensorsV275]; }
function tick(f, delta) {
  f.state.elapsed += delta; f.state.huntRites.elapsed = f.state.elapsed;
  f.state.arsenal = m.tickArsenalRuntime(f.state.arsenal, delta);
  m.updateHuntTraps(f.state, delta);
}
function shootAcross(f, { y = f.device.y, originX = f.device.x + 80,
  targetX = f.device.x - 100, source = "enemy", damage = 20 } = {}) {
  m.fireHostileProjectile(f.state, f.enemy, damage, 1000, "#fff", source, 0,
    { x: targetX, y }, { x: originX, y });
  const shot = f.state.projectiles.at(-1);
  assert.equal(shot.hostile, true);
  m.updateProjectiles(f.state, f.mission, .18);
  return shot;
}
function wall(f, x) {
  f.state.world.platforms.push({ id: "device-flight-wall", x, y: 0, width: 3,
    height: f.state.world.floorY, collision: "solid" });
}
function decode(f) {
  const encoded = m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.state, "resume"), 0);
  assert.ok(encoded);
  const decoded = m.decodeDeviceFlightCheckpointV278(JSON.stringify(encoded));
  assert.ok(decoded, "the native archive codec accepts the destroyed-device state");
  return decoded;
}

for (const kind of ["audio-decoy", "snare", "motion-sensor"]) {
  test(`native ${kind} destroyed in flight never arms, emits or refunds after resume`, () => {
    const f = fixture(kind);
    const health = f.state.player.health;
    shootAcross(f);
    assert.equal(devices(f).length, 0, "the native projectile must intercept a flying device");
    assert.equal(f.state.projectiles.length, 0, "one projectile is consumed at its first contact");
    assert.equal(f.state.player.health, health);
    assert.equal(f.state.arsenal.slots[0].charges, f.charge - 1);
    const archive = decode(f);
    f.state = m.restoreCheckpoint(f.state, archive.checkpoint, "resume"); f.state.paused = false;
    assert.equal(devices(f).length, 0, "resume must not resurrect the paid device");
    for (let i = 0; i < 3; i++) tick(f, 5);
    assert.equal(devices(f).length, 0);
    assert.equal(f.state.arsenal.slots[0].charges, f.charge - 1, "destruction grants no recoverable charge");
    assert.equal(f.state.mimicryAudioEventsV275.length, 0);
    assert.equal(f.state.noiseEvents.filter(event => event.decoyDeviceId === f.device.id).length, 0);
    assert.equal(Object.keys(f.state.motionRevealsV275).length, 0);
    assert.ok(f.state.enemies.every(enemy => enemy.restrainedUntil <= f.state.elapsed));
    m.activateGearSlot(f.state, 0);
    assert.equal(devices(f).length, 1, "a later independent deployment remains available");
    assert.equal(f.state.arsenal.slots[0].charges, f.charge - 2, "the next command pays exactly one new charge");
    m.activateGearSlot(f.state, 0);
    assert.equal(devices(f).length, 1, "the normal gear cooldown still prevents duplication");
    assert.equal(f.state.arsenal.slots[0].charges, f.charge - 2);
  });
}

test("the first wall or flying device decides the native shot contact in both orders", () => {
  for (const obstacleFirst of [true, false]) {
    const f = fixture("snare"), x = f.device.x;
    wall(f, x + (obstacleFirst ? 45 : -45));
    shootAcross(f);
    assert.equal(devices(f).length, obstacleFirst ? 1 : 0,
      obstacleFirst ? "a wall shields the device behind it" : "the exposed flying device is struck before the wall");
    assert.equal(f.state.projectiles.length, 0);
    assert.equal(f.state.arsenal.slots[0].charges, f.charge - 1);
  }
});

test("a flying device only intercepts fire when it is ahead of the actual actor contact", () => {
  for (const actorFirst of [true, false]) {
    const f = fixture("audio-decoy"), player = f.state.player;
    player.x = f.device.x + (actorFirst ? 35 : -75);
    player.y = f.device.y - player.height / 2;
    const health = player.health;
    shootAcross(f);
    assert.equal(devices(f).length, actorFirst ? 1 : 0);
    if (actorFirst) assert.ok(player.health < health, "the shot cannot skip an actor to strike a farther device");
    else assert.equal(player.health, health, "a nearer device consumes the shot before the actor");
    assert.equal(f.state.projectiles.length, 0);
  }
});

test("native projectile radius governs grazing device contact during flight and after landing", () => {
  for (const landed of [true, false]) for (const source of ["enemy", "boss"]) {
    const f = fixture("motion-sensor");
    if (landed) { tick(f, 1.5); f.device = devices(f)[0]; }
    // The device's top is y-10: a radius-9 boss shot at y-18 overlaps,
    // while a radius-5 ordinary shot clears it. Neither centre crosses it.
    shootAcross(f, { source, y: f.device.y - 18 });
    assert.equal(devices(f).length, source === "boss" ? 0 : 1,
      `${landed ? "landed" : "flying"} ${source}: use the shot's actual radius`);
  }
});

test("a paid Combistick remains one recoverable weapon after intercepting a flying trap", () => {
  const f = fixture("snare", "combistick", "city-combistick"), ammo = f.state.player.weaponAmmo[1];
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  const shot = f.state.projectiles[0];
  assert.ok(shot); assert.equal(shot.recovery, "pickup");
  assert.equal(f.state.player.weaponAmmo[1], ammo - 1);
  // Keep the paid native model/slot and place its next swept segment in the
  // encounter fixture, away from launch grace and unrelated character poses.
  Object.assign(shot, { x: f.device.x - 60, y: f.device.y, velocityX: 1000, velocityY: 0, coverGraceSeconds: 0 });
  m.updateProjectiles(f.state, f.mission, .1);
  assert.equal(devices(f).length, 0);
  assert.equal(f.state.projectiles.length, 1);
  assert.equal(shot.spentPickup, true); assert.equal(shot.damage, 0);
  assert.equal(shot.weaponModelId, "city-combistick");
  assert.equal(f.state.player.weaponAmmo[1], ammo - 1, "no remote refund at impact");
  Object.assign(f.state.player, { x: shot.x - f.state.player.width / 2, y: shot.y - f.state.player.height / 2 });
  m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0); assert.equal(f.state.player.weaponAmmo[1], ammo);
  m.updateProjectiles(f.state, f.mission, .1);
  assert.equal(f.state.player.weaponAmmo[1], ammo, "pickup is not repeatable");
  assert.equal(f.state.arsenal.slots[0].charges, f.charge - 1, "recovering the weapon does not refund its destroyed target");
});

test("a returning Smart Disc deposits once when a flying device blocks its final path", () => {
  const f = fixture("audio-decoy"), ammo = f.state.player.weaponAmmo[1];
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  const shot = f.state.projectiles[0];
  assert.ok(shot); assert.equal(shot.recovery, "return");
  assert.equal(f.state.player.weaponAmmo[1], ammo - 1);
  Object.assign(f.state.player, { x: f.device.x - 150 - f.state.player.width / 2,
    y: f.device.y - f.state.player.height * .45 });
  Object.assign(shot, { x: f.device.x + 80, y: f.device.y, returning: true, outboundSeconds: 0,
    velocityX: -1000, velocityY: 0, flightSpeed: 1000, coverGraceSeconds: 0 });
  m.updateProjectiles(f.state, f.mission, .3);
  assert.equal(devices(f).length, 0);
  assert.equal(f.state.projectiles.length, 1);
  assert.equal(shot.recovery, "pickup"); assert.equal(shot.spentPickup, true);
  assert.equal(shot.returning, false); assert.equal(shot.damage, 0);
  assert.equal(shot.weaponModelId, "smart-disc-phg");
  assert.equal(f.state.player.weaponAmmo[1], ammo - 1, "interception prevents the proposed catch from refunding remotely");
  Object.assign(f.state.player, { x: shot.x - f.state.player.width / 2, y: shot.y - f.state.player.height / 2 });
  m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0); assert.equal(f.state.player.weaponAmmo[1], ammo);
  m.updateProjectiles(f.state, f.mission, .1);
  assert.equal(f.state.player.weaponAmmo[1], ammo);
});
