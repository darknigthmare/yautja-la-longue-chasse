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
  export {makeGameState, activateGearSlot, updateHuntTraps, playerWeapon, updateProjectiles,
    playerMelee, playerMeleeTechnique, updatePlayerMeleeCombat, damageEnemy,
    captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {tickArsenalRuntime} from './systems/arsenal';
  export {resolveHuntMeleeHitbox, currentHuntMeleeAttack} from './systems/huntMeleeCombat';
  export function decodeDeviceContactCheckpointV279(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;

/** Paid native commands and unmodified combat integrators. Device/actor positions
 * form controlled encounters, using the same body dimensions as the live scene. */
function fixture(kind = "audio-decoy", weaponId = "combistick", modelId = "city-combistick") {
  const save = m.defaultSave("2026-12-10T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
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
  assert.ok(enemy, "the authored mission supplies the enemy body");
  Object.assign(enemy, { active: true, alive: true, health: 500, maxHealth: 500,
    x: 2600, y: state.world.floorY - enemy.height, velocityX: 0, velocityY: 0,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  if (kind !== "motion-sensor") Object.assign(state.mimicryProgramV275[kind], {
    placement: "ground", trigger: "repeat", clipId: "yautja-roar",
  });
  return { save, mission, state, enemy, initialCharges: state.arsenal.slots[0].charges };
}
function devices(f) { return [...f.state.traps, ...f.state.motionSensorsV275]; }
function deploy(f) {
  const before = f.state.arsenal.slots[0].charges, existing = new Set(devices(f).map(device => device.id));
  m.activateGearSlot(f.state, 0);
  assert.equal(f.state.arsenal.slots[0].charges, before - 1, "the native command spends one real charge");
  const device = devices(f).find(item => !existing.has(item.id)); assert.ok(device);
  return device;
}
function placeDevice(device, point) {
  const dx = point.x - device.x, dy = point.y - device.y;
  device.x = point.x; device.y = point.y;
  const physical = device.mimicryV275 ?? device;
  physical.origin.x += dx; physical.origin.y += dy;
  physical.destination.x += dx; physical.destination.y += dy;
}
function tickDevices(f, delta) {
  f.state.elapsed += delta; f.state.huntRites.elapsed = f.state.elapsed;
  f.state.arsenal = m.tickArsenalRuntime(f.state.arsenal, delta);
  m.updateHuntTraps(f.state, delta);
}
function resume(f) {
  const encoded = m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.state, "resume"), 0);
  assert.ok(encoded);
  const decoded = m.decodeDeviceContactCheckpointV279(JSON.stringify(encoded));
  assert.ok(decoded, "the real save codec accepts the physical contact and its hit ledger");
  f.state = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume"); f.state.paused = false;
}
function armMelee(f) {
  f.state.player.activeWeaponSlot = 0;
  m.playerMelee(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.player.melee.phase, "startup");
}
function enterMeleeContact(f) {
  m.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + .001, false);
  assert.equal(f.state.player.melee.phase, "active");
}
function meleePoint(f, distance = 24) {
  return { x: f.state.player.x + f.state.player.width * .54 + distance,
    y: f.state.player.y + f.state.player.height * .6 };
}
function obstacle(f, type, x) {
  const box = { id: "device-contact-obstacle", x, y: 0, width: 3, height: f.state.world.floorY,
    protection: 1, destructible: false };
  if (type === "wall") f.state.world.platforms.push({ ...box, collision: "solid" });
  else f.state.world.covers.push(box);
  return box;
}

for (const kind of ["audio-decoy", "snare", "motion-sensor"]) {
  test(`freshly launched Combistick hits an exposed ${kind} during its initial grace`, () => {
    const f = fixture(kind), device = deploy(f), ammo = f.state.player.weaponAmmo[1];
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    const shot = f.state.projectiles[0]; assert.ok(shot);
    assert.ok(shot.coverGraceSeconds > .1); assert.equal(shot.recovery, "pickup");
    assert.equal(f.state.player.weaponAmmo[1], ammo - 1);
    const startX = shot.x;
    placeDevice(device, { x: startX + shot.radius + 32, y: shot.y });
    assert.ok(device.x - 12 > startX + shot.radius, "the device does not contain the launch origin");
    m.updateProjectiles(f.state, f.mission, .1);
    assert.equal(devices(f).length, 0, "launch grace must not bypass an exposed physical device");
    assert.equal(shot.spentPickup, true); assert.equal(shot.damage, 0);
    assert.ok(shot.x < device.x, "the paid spear stops at its first contact");
    assert.equal(f.state.projectiles.length, 1);
    assert.equal(f.state.player.weaponAmmo[1], ammo - 1, "impact does not refund the spear remotely");
    assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
    Object.assign(f.state.player, { x: shot.x - f.state.player.width / 2, y: shot.y - f.state.player.height / 2 });
    m.updateProjectiles(f.state, f.mission, 1 / 60);
    assert.equal(f.state.projectiles.length, 0); assert.equal(f.state.player.weaponAmmo[1], ammo);
    m.updateProjectiles(f.state, f.mission, .1);
    assert.equal(f.state.player.weaponAmmo[1], ammo, "only one physical weapon can be recovered");
  });
}

test("launch grace excludes only the containing device and preserves the next device and wall contacts", () => {
  for (const second of ["device", "wall", "open"]) {
    const f = fixture("snare"), containing = deploy(f);
    f.state.arsenal = m.tickArsenalRuntime(f.state.arsenal, 30);
    const farther = second === "device" ? deploy(f) : null;
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    const shot = f.state.projectiles[0]; assert.ok(shot);
    const origin = { x: shot.x, y: shot.y };
    placeDevice(containing, origin);
    if (farther) placeDevice(farther, { x: origin.x + shot.radius + 32, y: origin.y });
    if (second === "wall") obstacle(f, "wall", origin.x + shot.radius + 16);
    m.updateProjectiles(f.state, f.mission, .1);
    assert.ok(devices(f).some(device => device.id === containing.id), "leaving a containing device retains launch grace");
    if (farther) assert.ok(!devices(f).some(device => device.id === farther.id), "another device has full physical contact");
    assert.equal(!!shot.spentPickup, second !== "open");
    assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - (farther ? 2 : 1));
  }
});

test("grace stays at the actual launch origin when a flying device reaches a later frame, including after resume", () => {
  for (const restore of [false, true]) {
    const f = fixture("motion-sensor"), device = deploy(f);
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    let shot = f.state.projectiles[0]; assert.ok(shot);
    const origin = { x: shot.x, y: shot.y };
    placeDevice(device, { x: origin.x + 200, y: origin.y - 100 });
    m.updateProjectiles(f.state, f.mission, .04);
    assert.ok(shot.x - origin.x > shot.radius + 12, "the second frame begins outside the real muzzle");
    placeDevice(device, { x: shot.x, y: shot.y });
    if (restore) { resume(f); shot = f.state.projectiles[0]; }
    m.updateProjectiles(f.state, f.mission, .02);
    assert.equal(devices(f).length, 0, "another device entering the current position never inherits the original launch grace");
    assert.equal(shot.spentPickup, true);
    assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
  }
});

test("the actual muzzle is copied into checkpoints, validated on restore and optional for legacy projectiles", () => {
  const f = fixture();
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  const shot = f.state.projectiles[0], origin = { x: shot.x, y: shot.y };
  assert.deepEqual({ ...shot.launchGraceOriginV279 }, origin);
  m.updateProjectiles(f.state, f.mission, .04);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  assert.notEqual(checkpoint.projectiles[0].launchGraceOriginV279, shot.launchGraceOriginV279);
  checkpoint.projectiles[0].launchGraceOriginV279.x += 12;
  assert.deepEqual({ ...shot.launchGraceOriginV279 }, origin, "editing a captured copy cannot move the live launch origin");
  const decode = value => {
    const encoded = m.serializeActiveHuntCheckpoint(value, 0);
    return encoded ? m.decodeDeviceContactCheckpointV279(JSON.stringify(encoded)) : null;
  };
  for (const invalid of [null, { x: 0 }, { x: "0", y: 1 }, { x: 1e11, y: 1 }, { x: 1, y: 1, deviceId: "forged" }]) {
    const corrupt = m.captureCheckpoint(f.state, "resume");
    corrupt.projectiles[0].launchGraceOriginV279 = invalid;
    assert.equal(decode(corrupt), null, "untrusted origin fields must fail closed");
  }
  const legacy = m.captureCheckpoint(f.state, "resume");
  delete legacy.projectiles[0].launchGraceOriginV279;
  assert.ok(decode(legacy), "pre-V279 projectiles remain valid without guessing their historical origin");
  resume(f);
  assert.deepEqual({ ...f.state.projectiles[0].launchGraceOriginV279 }, origin);
});

for (const kind of ["audio-decoy", "snare", "motion-sensor"]) {
  test(`native blade contact neutralizes ${kind} once, only in active frames, including after resume`, () => {
    const f = fixture(kind), device = deploy(f);
    placeDevice(device, meleePoint(f));
    armMelee(f);
    m.updatePlayerMeleeCombat(f.state, f.mission, .001, false);
    assert.equal(devices(f).length, 1, "startup is not a damaging contact");
    enterMeleeContact(f);
    assert.equal(devices(f).length, 0, "the native blade hitbox intersects and neutralizes the paid device");
    assert.ok(f.state.player.melee.hitTargetIds.includes(device.id), "device contact belongs to the real action hit ledger");
    assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
    resume(f);
    m.updatePlayerMeleeCombat(f.state, f.mission, .001, false);
    for (let i = 0; i < 3; i++) tickDevices(f, 5);
    assert.equal(devices(f).length, 0, "a checkpoint cannot resurrect a severed device");
    assert.equal(f.state.mimicryAudioEventsV275.length, 0);
    assert.equal(Object.keys(f.state.motionRevealsV275).length, 0);
    assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1, "neutralization refunds no device charge");
    assert.ok(f.state.enemies.every(enemy => enemy.restrainedUntil <= f.state.elapsed));
  });
}

test("native blades require actual device overlap and an unblocked path for both orientations", () => {
  for (const facing of [-1, 1]) for (const geometry of ["wall", "cover", "behind", "above", "open"]) {
    const f = fixture("audio-decoy"), device = deploy(f);
    f.state.player.facing = facing;
    const center = f.state.player.x + f.state.player.width / 2;
    placeDevice(device, { x: center + facing * (geometry === "behind" ? -36 : 36),
      y: geometry === "above" ? f.state.player.y - 30 : meleePoint(f).y });
    const blocked = geometry === "wall" || geometry === "cover";
    if (blocked) obstacle(f, geometry, center + facing * 15);
    armMelee(f); enterMeleeContact(f);
    assert.equal(devices(f).length, geometry === "open" ? 0 : 1, `${facing}:${geometry}`);
    if (blocked) {
      f.state.world.platforms = []; f.state.world.covers = [];
      m.updatePlayerMeleeCombat(f.state, f.mission, .001, false);
      assert.equal(devices(f).length, 0, "opening the path during the same active swing permits the actual contact");
    }
  }
});

test("devices and actors share nearest contact order and the same per-swing limit across resume", () => {
  for (const deviceFirst of [true, false]) {
    const f = fixture("snare"), point = meleePoint(f);
    f.state.mimicryProgramV275.snare.trigger = "proximity";
    const paid = deploy(f);
    tickDevices(f, 30);
    const device = devices(f).find(item => item.id === paid.id); assert.ok(device);
    const farther = deploy(f);
    placeDevice(device, { x: point.x + (deviceFirst ? 0 : 16), y: point.y });
    placeDevice(farther, { x: point.x + 32, y: point.y });
    Object.assign(f.enemy, { x: point.x + (deviceFirst ? 16 : 0) - f.enemy.width / 2,
      y: f.state.player.y, health: 500, maxHealth: 500 });
    armMelee(f); enterMeleeContact(f);
    assert.equal(m.currentHuntMeleeAttack(f.state.player.melee).maxTargetHits, 2, "the real blade profile allows two contacts");
    assert.equal(devices(f).length, 1);
    assert.equal(devices(f)[0].id, farther.id, "the farther device lies beyond the shared hit budget");
    assert.ok(f.enemy.health < 500);
    assert.equal(f.state.player.melee.hitTargetIds.length, 2);
    assert.equal(f.state.player.melee.hitTargetIds[0], deviceFirst ? device.id : f.enemy.id);
    const after = f.enemy.health;
    resume(f);
    m.updatePlayerMeleeCombat(f.state, f.mission, .001, false);
    assert.equal(devices(f).length, 1);
    assert.equal(devices(f)[0].id, farther.id);
    assert.equal(f.state.enemies[0].health, after, "the resumed active swing cannot buy a second contact");
    assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 2);
  }
});

test("a native corpse-attached emitter is neutralized by its real blade contact without harming the corpse", () => {
  const f = fixture("audio-decoy");
  Object.assign(f.enemy, { x: f.state.player.x + f.state.player.width / 2 + 55 - f.enemy.width / 2,
    y: f.state.player.y, health: 1 });
  m.damageEnemy(f.state, f.mission, f.enemy, 1000, "melee");
  const corpse = f.state.huntRites.corpses.find(item => item.id === f.enemy.id); assert.ok(corpse);
  Object.assign(f.state.mimicryProgramV275["audio-decoy"], { placement: "corpse", trigger: "armed" });
  const device = deploy(f);
  assert.equal(device.mimicryV275.anchor.corpseId, corpse.id);
  tickDevices(f, .7);
  assert.ok(f.state.mimicryAudioEventsV275.some(event => event.deviceId === device.id));
  const bodyBefore = JSON.stringify(corpse);
  f.state.player.x = corpse.x - f.state.player.width * .54 - 24;
  armMelee(f); enterMeleeContact(f);
  assert.equal(devices(f).length, 0);
  assert.equal(f.state.mimicryAudioEventsV275.length, 0, "neutralization removes the emitter's queued playback");
  assert.equal(JSON.stringify(corpse), bodyBefore, "the blade changes only the attached device, not the dead body's state");
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
  resume(f);
  assert.ok(f.state.huntRites.corpses.some(item => item.id === corpse.id && !item.erased));
  tickDevices(f, 8);
  assert.equal(devices(f).length, 0); assert.equal(f.state.mimicryAudioEventsV275.length, 0);
});
