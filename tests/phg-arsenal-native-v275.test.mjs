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
  export {makeGameState, playerWeapon, playerMelee, playerMeleeTechnique, updatePlayerMeleeCombat,
    updateProjectiles, updatePlayer, updateAimState, updatePlayerWeaponMechanics, updateWeaponBleeding,
    selectWeaponSlot, captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint,
    restoreCheckpoint, stepGame, damageEnemy, fireHuntNetV275, activateGearSlot, updateRegularEnemy, updateBoss, drawHunterProjectile};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {createArsenalRuntime, effectiveGearStats, tickArsenalRuntime} from './systems/arsenal';
  export {resolveWeaponModelGameplay} from './systems/weaponModelGameplay';
  export {currentHuntMeleeAttack} from './systems/huntMeleeCombat';
  export function decodePhgCheckpointJson(serialized) { return deserializeActiveHuntCheckpoint(JSON.parse(serialized)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const input = () => ({ pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
  previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
  gamepadDialogActions: [], pointerScreen: null });

function fixture(weaponId, modelId, missionId = "jungle-vey") {
  const save = m.defaultSave("2026-12-09T12:00:00.000Z"), mission = m.MISSION_BY_ID[missionId];
  save.loadout.weaponIds = ["wristblades", weaponId];
  save.appearance.producedArsenalSelections = { [weaponId]: modelId };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  const enemyTemplate = state.enemies[0];
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height,
    activeWeaponSlot: 1, facing: 1, aiming: true, aimAngle: 0, grounded: true,
    energy: state.player.maxEnergy, stamina: state.player.maxStamina });
  state.player.aimPoint = { x: 1650, y: state.player.y + state.player.height / 2 };
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  return { save, mission, state, enemyTemplate, weaponId, modelId };
}
function fire(f) {
  f.state.player.weaponCooldown = 0;
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
}
function enemyAt(f, x, y = f.state.player.y, id = f.enemyTemplate.id) {
  const enemy = { ...f.enemyTemplate, id, active: true, alive: true, health: 500, maxHealth: 500, scanned: true,
    x, y, width: 42, height: 100, moveSpeed: 0, damage: 0, attackCooldown: 1000, restrainedUntil: 0,
    hitStunSeconds: 0, knockbackVelocityX: 0, knockbackVelocityY: 0, waveActivationAt: null };
  f.state.enemies.push(enemy); return enemy;
}
function roundtrip(f) {
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const encoded = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  const decoded = m.decodePhgCheckpointJson(JSON.stringify(encoded));
  assert.ok(decoded, "real schema/checksum validation accepts the native weapon state");
  return { checkpoint, decoded, restored: m.restoreCheckpoint(f.state, decoded.checkpoint, "resume") };
}

test("native handheld and Eye of Ra consume their own magazines, reload without reserve ammo, and never charge on aim", () => {
  const shots = [];
  for (const modelId of ["handheld-plasma-caster-phg", "anubis-eye-of-ra-phg"]) {
    const f = fixture("energy-rifle", modelId), profile = m.resolveWeaponModelGameplay(f.weaponId, modelId);
    const heldAim = input(); heldAim.keyboardHeld.add("aim");
    m.updateAimState(f.state, heldAim, f.save.loadout, 1, f.save.inventory, f.save.appearance);
    assert.equal(f.state.player.weaponChargeSeconds, 0);
    for (let shot = 0; shot < profile.magazineCapacity; shot++) {
      f.state.player.energy = f.state.player.maxEnergy;
      fire(f);
      assert.equal(f.state.projectiles.length, shot + 1);
    }
    const first = f.state.projectiles[0]; assert.equal(first.weaponModelId, modelId);
    const beforeY = first.y, beforeVy = first.velocityY;
    m.updateProjectiles(f.state, f.mission, 0.1);
    assert.ok(first.y > beforeY); assert.ok(first.velocityY > beforeVy, "actual projectile flight applies the model's arc");
    shots.push({ speed: Math.abs(first.velocityX), arc: first.velocityY - beforeVy });
    f.state.player.energy = f.state.player.maxEnergy;
    const energy = f.state.player.energy, count = f.state.projectiles.length;
    fire(f);
    assert.equal(f.state.projectiles.length, count); assert.equal(f.state.player.energy, energy, "reload attempt cannot spend shot energy");
    assert.equal(f.state.player.weaponMechanics.models[modelId].reloadRemainingSeconds, profile.reloadSeconds);
    m.updatePlayerWeaponMechanics(f.state, f.save.loadout, f.save.appearance, profile.reloadSeconds / 2);
    const { restored } = roundtrip(f);
    assert.equal(restored.player.weaponMechanics.models[modelId].magazineRemaining, 0);
    assert.equal(restored.player.weaponMechanics.models[modelId].reloadRemainingSeconds, profile.reloadSeconds / 2);
    m.selectWeaponSlot(f.state, f.save.loadout, 0, f.save.appearance);
    m.selectWeaponSlot(f.state, f.save.loadout, 1, f.save.appearance);
    assert.equal(f.state.player.weaponMechanics.models[modelId].magazineRemaining, 0);
    fire(f);
    m.updatePlayerWeaponMechanics(f.state, f.save.loadout, f.save.appearance, profile.reloadSeconds);
    assert.equal(f.state.player.weaponMechanics.models[modelId].magazineRemaining, profile.magazineCapacity);
    fire(f); assert.equal(f.state.player.weaponMechanics.models[modelId].magazineRemaining, profile.magazineCapacity - 1);
    assert.equal(f.state.player.weaponAmmo[1], -1, "energy magazines do not mint kinetic reserve ammunition");
  }
  assert.ok(shots[1].speed > shots[0].speed); assert.ok(shots[1].arc < shots[0].arc);
});

test("native Trident throws exactly one object, falls back to blades, and resume/retry/recovery cannot duplicate it", () => {
  const f = fixture("polearm", "gladiator-trident-phg");
  assert.equal(f.state.player.weaponAmmo[1], 1);
  fire(f); assert.equal(f.state.projectiles.length, 1); assert.equal(f.state.player.weaponAmmo[1], 0);
  const shot = f.state.projectiles[0]; assert.equal(shot.recovery, "pickup"); assert.equal(shot.maximumAmmo, 1);
  fire(f); assert.equal(f.state.projectiles.length, 1);
  m.playerMelee(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.player.melee.profile.weaponId, "wristblades", "no invisible melee Trident after throwing the only copy");
  const { checkpoint, restored } = roundtrip(f);
  assert.equal(restored.player.weaponAmmo[1], 0); assert.equal(restored.projectiles.length, 1);
  const duplicate = { ...checkpoint, projectiles: [checkpoint.projectiles[0], { ...checkpoint.projectiles[0], id: 987 }] };
  assert.equal(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(duplicate, 0)), null);
  const legacyDuplicate = { ...duplicate, player: { ...duplicate.player } }; delete legacyDuplicate.player.weaponAmmoLimitsV275;
  assert.equal(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(legacyDuplicate, 0)), null);
  const retryCheckpoint = m.captureCheckpoint(f.state, "retry");
  assert.equal(retryCheckpoint.projectiles.length, 0);
  assert.equal(m.restoreCheckpoint(f.state, retryCheckpoint, "retry").player.weaponAmmo[1], 1);
  enemyAt(f, shot.x + 95, shot.y - 20);
  m.updateProjectiles(f.state, f.mission, 0.2);
  assert.equal(shot.spentPickup, true); assert.equal(f.state.player.weaponAmmo[1], 0);
  Object.assign(f.state.player, { x: shot.x - f.state.player.width / 2, y: shot.y - f.state.player.height / 2 });
  m.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0); assert.equal(f.state.player.weaponAmmo[1], 1);
  m.updateProjectiles(f.state, f.mission, 1); assert.equal(f.state.player.weaponAmmo[1], 1);
});

test("native Jotun rejects an airborne blast without state or resource costs and its grounded wave pushes visible prey", () => {
  const f = fixture("wrist-gauntlet", "jotun-shock-gauntlet-phg");
  const enemy = enemyAt(f, f.state.player.x + 220);
  f.state.player.grounded = false;
  const resources = [f.state.player.energy, f.state.player.stamina];
  fire(f); assert.equal(f.state.projectiles.length, 0); assert.equal(enemy.health, 500);
  assert.deepEqual([f.state.player.energy, f.state.player.stamina], resources);
  assert.equal(f.state.player.weaponMechanics, undefined);
  f.state.player.grounded = true;
  fire(f); assert.ok(enemy.health < 500); assert.ok(enemy.knockbackVelocityX > 0);
  assert.ok(f.state.player.energy < resources[0]);
});

test("native Exalted heavy attack lunges during contact and remains blocked by the ordinary world solver", () => {
  for (const blocked of [false, true]) {
    const f = fixture("sword", "exalted-dual-swords-phg"), player = f.state.player;
    if (blocked) f.state.world.platforms = [{ id: "lunge-wall", x: player.x + player.width + 2,
      y: player.y - 40, width: 10, height: player.height + 80, collision: "solid" }];
    m.playerMeleeTechnique(f.state, f.save.loadout, f.save.inventory, "heavy", null, f.save.appearance);
    assert.equal(player.melee.profile.modelId, f.modelId);
    m.updatePlayerMeleeCombat(f.state, f.mission, player.melee.phaseRemainingSeconds + 0.001, false);
    assert.equal(player.melee.phase, "active"); assert.equal(m.currentHuntMeleeAttack(player.melee).breaksGuard, true);
    const start = player.x;
    m.updatePlayer(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", input(), 0.08, () => {});
    if (blocked) assert.ok(player.x + player.width <= f.state.world.platforms[0].x + 1e-6);
    else assert.ok(player.x > start + 5, "the authored heavy swing physically advances the player");
  }
});

test("native Father blade inflicts a saved, pause-safe burn only on damaging blade contact", () => {
  const f = fixture("sword", "father-yautja-sword-phg"), enemy = enemyAt(f, f.state.player.x + f.state.player.width + 4);
  m.playerMelee(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(enemy.weaponBurnV275, undefined);
  m.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + 0.001, false);
  assert.ok(enemy.health < 500); assert.equal(enemy.weaponBurnV275.modelId, f.modelId);
  const before = enemy.health;
  m.updateWeaponBleeding(f.state, f.mission, 0.2);
  assert.equal(enemy.health, before);
  const { checkpoint, restored } = roundtrip(f), expected = plain(enemy.weaponBurnV275);
  assert.deepEqual(plain(restored.enemies[0].weaponBurnV275), expected);
  m.updateWeaponBleeding(restored, f.mission, 10); assert.equal(restored.enemies[0].health, before, "paused restore cannot advance burning");
  restored.paused = false;
  m.updateWeaponBleeding(restored, f.mission, 0.3); assert.ok(restored.enemies[0].health < before);
  assert.deepEqual(plain(checkpoint.enemies[0].weaponBurnV275), expected, "pulse must not mutate the captured checkpoint");
  const changes = [{ weaponId: "wrist-cannon" }, { targetPart: "morsure" }, { remainingSeconds: 100 },
    { pulseRemainingSeconds: 0 }, { modelId: "invented-weapon" }];
  for (const change of changes) {
    const invalid = { ...checkpoint, enemies: checkpoint.enemies.map((value, i) => i ? value :
      { ...value, weaponBurnV275: { ...value.weaponBurnV275, ...change } }) };
    assert.equal(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(invalid, 0)), null);
  }
  const legacy = { ...checkpoint, enemies: checkpoint.enemies.map(value => ({ ...value })) };
  delete legacy.enemies[0].weaponBurnV275;
  assert.ok(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(legacy, 0)));
  restored.enemies[0].health = 1;
  m.updateWeaponBleeding(restored, f.mission, 0.5);
  assert.equal(restored.enemies[0].alive, false); assert.equal(restored.enemies[0].weaponBurnV275, undefined);
  const kills = restored.kills; m.updateWeaponBleeding(restored, f.mission, 10); assert.equal(restored.kills, kills);
  const thrown = fixture("sword", f.modelId), thrownEnemy = enemyAt(thrown, thrown.state.player.x + thrown.state.player.width + 4);
  m.playerMeleeTechnique(thrown.state, thrown.save.loadout, thrown.save.inventory, "throw", thrownEnemy, thrown.save.appearance);
  m.updatePlayerMeleeCombat(thrown.state, thrown.mission, thrown.state.player.melee.phaseRemainingSeconds + 0.001, false);
  assert.equal(thrownEnemy.weaponBurnV275, undefined, "body projection cannot transfer the blade's heated edge");
});

test("native Crossbolt uses its own guided projectile; the Feral figure spear gun stays ballistic and walls stop both", () => {
  for (const modelId of ["feral-crossbolt-gun-phg", "feral-spear-gun-neca"]) {
    const f = fixture("spear-gun", modelId);
    f.state.player.y -= 200;
    const ammo = f.state.player.weaponAmmo[1]; fire(f);
    assert.equal(f.state.projectiles.length, 1); const shot = f.state.projectiles[0]; assert.equal(shot.weaponModelId, modelId);
    assert.equal(f.state.player.weaponAmmo[1], ammo - 1);
    f.state.player.aimPoint = { x: shot.x + 150, y: shot.y - 100 };
    m.updateProjectiles(f.state, f.mission, 0.1);
    assert.equal(shot.velocityY < 0, modelId === "feral-crossbolt-gun-phg");
    const wall = { id: "guidance-wall", x: shot.x + 40, y: shot.y - 200, width: 4, height: 400, collision: "solid" };
    f.state.world.platforms = [wall]; f.state.player.aimPoint = { x: shot.x + 300, y: shot.y };
    m.updateProjectiles(f.state, f.mission, 0.2);
    assert.equal(shot.spentPickup, true); assert.ok(shot.x + shot.radius <= wall.x + 1e-6);
  }
});

test("native Oni throws its chain and pulls a distant victim; the Wolf whip retains close melee", () => {
  const oni = fixture("whip", "oni-chain-whip-phg"); fire(oni);
  assert.equal(oni.state.projectiles.length, 1); const shot = oni.state.projectiles[0]; assert.equal(shot.weaponModelId, oni.modelId);
  const enemy = enemyAt(oni, shot.x + 250, shot.y - 25);
  m.updateProjectiles(oni.state, oni.mission, 0.3);
  assert.ok(enemy.health < 500); assert.ok(enemy.knockbackVelocityX < 0); assert.ok(enemy.restrainedUntil > oni.state.elapsed);
  assert.equal(oni.state.projectiles.length, 0);
  const wolf = fixture("whip", "wolf-whip-avpr"); fire(wolf);
  assert.equal(wolf.state.projectiles.length, 0); assert.equal(wolf.state.player.melee.profile.weaponId, "whip");
});

test("native Wrist Launcher has eight shots, persists depletion and starts burn only after actual impact", () => {
  const f = fixture("wrist-cannon", "city-wrist-launcher-phg"), energy = f.state.player.energy;
  assert.equal(f.state.player.weaponAmmo[1], 8); fire(f);
  assert.equal(f.state.projectiles.length, 1); assert.equal(f.state.player.weaponAmmo[1], 7);
  assert.equal(f.state.player.energy, energy);
  const shot = f.state.projectiles[0]; assert.equal(shot.weaponModelId, f.modelId);
  const enemy = enemyAt(f, shot.x + 100, shot.y - 20);
  assert.equal(enemy.weaponBurnV275, undefined);
  m.updateProjectiles(f.state, f.mission, 0.2);
  assert.ok(enemy.health < 500); assert.equal(enemy.weaponBurnV275.modelId, f.modelId);
  const health = enemy.health; m.updateWeaponBleeding(f.state, f.mission, 0.5); assert.ok(enemy.health < health);
  const { restored } = roundtrip(f); assert.equal(restored.player.weaponAmmo[1], 7);
  assert.equal(restored.enemies[0].weaponBurnV275.modelId, f.modelId);
  f.state = restored; f.state.enemies = []; f.state.projectiles = [];
  m.selectWeaponSlot(f.state, f.save.loadout, 0, f.save.appearance);
  m.selectWeaponSlot(f.state, f.save.loadout, 1, f.save.appearance);
  assert.equal(f.state.player.weaponAmmo[1], 7, "switching cannot refill a partly spent launcher");
  for (let remaining = 7; remaining > 0; remaining--) {
    const before = f.state.projectiles.length; fire(f);
    assert.equal(f.state.projectiles.length, before + 1);
    assert.equal(f.state.player.weaponAmmo[1], remaining - 1);
  }
  f.state = roundtrip(f).restored;
  m.selectWeaponSlot(f.state, f.save.loadout, 0, f.save.appearance);
  m.selectWeaponSlot(f.state, f.save.loadout, 1, f.save.appearance);
  const before = f.state.projectiles.length; fire(f);
  assert.equal(f.state.projectiles.length, before, "a resumed empty launcher cannot fire a ninth shot");
  assert.equal(f.state.player.weaponAmmo[1], 0); assert.equal(f.state.player.energy, energy);
});

test("legacy ten-charge Wrist Launcher saves resume within eight without restoring spent ammunition", () => {
  for (const remaining of [9, 3, 0]) {
    const legacy = fixture("wrist-cannon", "city-wrist-launcher-phg");
    legacy.state.player.weaponAmmoLimitsV275[1] = 10;
    legacy.state.player.weaponAmmo[1] = remaining;
    const { decoded } = roundtrip(legacy);
    const current = fixture("wrist-cannon", "city-wrist-launcher-phg");
    const restored = m.restoreCheckpoint(current.state, decoded.checkpoint, "resume");
    assert.equal(restored.player.weaponAmmoLimitsV275[1], 8);
    assert.equal(restored.player.weaponAmmo[1], Math.min(8, remaining));
    assert.equal(decoded.checkpoint.player.weaponAmmo[1], remaining, "migration must not mutate the stored checkpoint");
  }
});

test("native Alpha Sickle and Elder Sword reach actual contacts through their distinct authored melee profiles", () => {
  const phases = [];
  for (const modelId of ["alpha-sickle-phg", "elder-sword-phg"]) {
    const f = fixture("sword", modelId), enemy = enemyAt(f, f.state.player.x + f.state.player.width + 4);
    fire(f); assert.equal(f.state.projectiles.length, 0); assert.equal(f.state.player.melee.profile.modelId, modelId);
    phases.push(f.state.player.melee.phaseRemainingSeconds);
    m.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + 0.001, false);
    assert.ok(enemy.health < 500);
  }
  assert.notEqual(phases[0], phases[1]);
});


function netFixture() {
  const f = fixture("combistick", "city-combistick");
  f.save.loadout.gearIds = ["netgun", "audio-decoy"];
  f.state.arsenal = m.createArsenalRuntime({ loadout: f.save.loadout, inventory: f.save.inventory, difficultyId: "hunter" });
  return f;
}

test("native Net Gun pays one gear charge, flies from the hunter, stops at walls and captures only its first prey", () => {
  for (const blocked of [false, true]) {
    const f = netFixture(), player = f.state.player;
    const near = enemyAt(f, player.x + 250), far = enemyAt(f, player.x + 340, player.y, "net-second-target");
    Object.assign(near, { kind: "human", velocityX: 120, telegraph: 0.3, pendingAttackId: "pending-before-net" });
    player.aimPoint = { x: near.x + near.width / 2, y: near.y + near.height / 2 };
    if (blocked) f.state.world.platforms = [{ id: "net-wall", x: player.x + 140, y: player.y - 80,
      width: 4, height: player.height + 160, collision: "solid" }];
    const charges = f.state.arsenal.slots[0].charges, ammo = plain(player.weaponAmmo), health = near.health;
    m.activateGearSlot(f.state, 0);
    assert.equal(f.state.arsenal.slots[0].charges, charges - 1);
    assert.equal(f.state.arsenal.activeEffects.length, 0, "a flying net cannot also remain a teleporting gear effect");
    assert.equal(f.state.traps.length, 0); assert.equal(f.state.projectiles.length, 1);
    assert.equal(near.restrainedUntil, 0, "activation itself cannot capture the chosen target");
    const shot = f.state.projectiles[0]; assert.ok(shot.netCaptureV275); assert.equal(shot.damage, 0);
    let strands = 0, perimeter = 0;
    m.drawHunterProjectile({ globalAlpha: 1, save() {}, restore() {}, beginPath() {}, clip() {}, stroke() {},
      ellipse() { perimeter++; }, moveTo() {}, lineTo() { strands++; } }, f.state, f.save.appearance, {}, shot);
    assert.equal(perimeter, 1); assert.ok(strands >= 8, "the in-flight net reaches the actual Canvas mesh painter");
    assert.ok(shot.x < near.x - 100, "the net must traverse the intervening world");
    m.activateGearSlot(f.state, 0); assert.equal(f.state.projectiles.length, 1); assert.equal(f.state.arsenal.slots[0].charges, charges - 1);
    m.updateProjectiles(f.state, f.mission, 0.5);
    assert.equal(f.state.projectiles.length, 0); assert.equal(near.health, health); assert.equal(far.restrainedUntil, 0);
    assert.deepEqual(plain(player.weaponAmmo), ammo);
    if (blocked) assert.equal(near.restrainedUntil, 0);
    else {
      assert.ok(near.restrainedUntil > f.state.elapsed); assert.ok(near.nettedUntilV275 > f.state.elapsed);
      assert.equal(near.telegraph, 0); assert.equal(near.pendingAttackId, null); assert.equal(near.velocityX, 0);
      const x = near.x; m.updateRegularEnemy(f.state, near, f.mission, 0.1);
      assert.equal(near.x, x); assert.equal(near.pendingAttackId, null, "captured prey cannot immediately restart an attack");
    }
  }
});

test("native missed nets expire at their physical range and collide with the floor without a remote capture", () => {
  const f = netFixture(), origin = { x: f.state.player.x + 50, y: f.state.player.y + 45 };
  const beyond = enemyAt(f, origin.x + 600, origin.y - 25);
  assert.equal(m.fireHuntNetV275(f.state, origin, { x: origin.x + 900, y: origin.y }, 4, 430), true);
  m.updateProjectiles(f.state, f.mission, 2);
  assert.equal(f.state.projectiles.length, 0); assert.equal(beyond.restrainedUntil, 0, "a coarse step cannot lengthen the net's range");
  m.fireHuntNetV275(f.state, origin, { x: origin.x, y: origin.y + 500 });
  const shot = f.state.projectiles[0]; m.updateProjectiles(f.state, f.mission, 0.3);
  assert.equal(f.state.projectiles.length, 0); assert.ok(shot.y <= f.state.world.floorY - shot.radius + 1e-6);
  f.state.paused = true; assert.equal(m.fireHuntNetV275(f.state, origin, origin), false);
});

test("native net flight and confirmed wrapping survive resume without aliased timers, free charges or paused movement", () => {
  const f = netFixture(), enemy = enemyAt(f, f.state.player.x + 300);
  f.state.player.aimPoint = { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 };
  m.activateGearSlot(f.state, 0); const shot = f.state.projectiles[0], charges = f.state.arsenal.slots[0].charges;
  const { checkpoint, restored } = roundtrip(f), expected = plain(shot);
  assert.deepEqual(plain(restored.projectiles[0]), expected);
  shot.netCaptureV275.durationSeconds = 12;
  assert.notEqual(checkpoint.projectiles[0].netCaptureV275.durationSeconds, 12);
  m.stepGame(restored, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", input(), 1, () => {});
  assert.deepEqual(plain(restored.projectiles[0]), expected); assert.equal(restored.arsenal.slots[0].charges, charges);
  restored.paused = false; restored.world = { ...f.state.world };
  m.updateProjectiles(restored, f.mission, 0.5);
  assert.ok(restored.enemies[0].nettedUntilV275 > restored.elapsed);
  const captured = roundtrip({ ...f, state: restored });
  assert.equal(captured.restored.enemies[0].nettedUntilV275, restored.enemies[0].nettedUntilV275);
  for (const change of [{ damage: 1 }, { hostile: true }, { maxTargetHits: 2 }, { recovery: "pickup" },
    { netCaptureV275: { durationSeconds: 30 } }, { weaponId: "smart-disc" }]) {
    const invalid = { ...checkpoint, projectiles: [{ ...checkpoint.projectiles[0], ...change }] };
    assert.equal(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(invalid, 0)), null);
  }
  const invalidWrapping = { ...captured.checkpoint, enemies: captured.checkpoint.enemies.map(value =>
    ({ ...value, nettedUntilV275: captured.checkpoint.elapsed + 13 })) };
  assert.equal(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(invalidWrapping, 0)), null);
  restored.elapsed = restored.enemies[0].nettedUntilV275 + 0.1;
  m.updateWeaponBleeding(restored, f.mission, 0.1); assert.equal(restored.enemies[0].nettedUntilV275, undefined);
});

test("native Apex net resistance shortens capture and prevents new attacks while immobilized", () => {
  const f = netFixture(), boss = f.state.boss, player = f.state.player;
  f.state.phase = "target";
  Object.assign(boss, { active: true, alive: true, x: player.x + 250, y: player.y, width: 42, height: 100,
    health: 500, maxHealth: 500, damage: 0, velocityX: 0, hitStunSeconds: 0,
    knockbackVelocityX: 0, knockbackVelocityY: 0, knockbackRestY: player.y,
    restrainedUntil: 0, telegraph: 0.2, pendingAttackId: "apex-before-net", attackCooldown: 0 });
  const origin = { x: player.x + player.width / 2, y: player.y + player.height / 2 };
  m.fireHuntNetV275(f.state, origin, { x: boss.x + boss.width / 2, y: boss.y + boss.height / 2 });
  m.updateProjectiles(f.state, f.mission, 0.4);
  assert.ok(boss.nettedUntilV275 > f.state.elapsed); assert.ok(boss.nettedUntilV275 - f.state.elapsed < 2);
  assert.equal(boss.pendingAttackId, null);
  const x = boss.x, existingEnemies = f.state.enemies.length;
  f.state.bossMechanics.attackCooldownSeconds = 0;
  for (let frame = 0; frame < 5; frame++) { f.state.elapsed += 0.1; m.updateBoss(f.state, f.mission, "hunter", 0.1); }
  assert.equal(boss.x, x); assert.equal(boss.pendingAttackId, null);
  assert.ok(f.state.projectiles.every(projectile => !projectile.hostile));
  assert.equal(f.state.enemies.length, existingEnemies, "restraint does not emit a new reinforcement action");
});
