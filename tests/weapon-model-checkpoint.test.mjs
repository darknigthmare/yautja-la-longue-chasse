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
  export {makeGameState, captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint,
    playerMelee, playerMeleeTechnique, updatePlayerMeleeCombat, updateWeaponBleeding, stepGame, damageEnemy};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export * from './systems/weaponModelGameplay';
  export function decodeWeaponCheckpointJson(serialized) { return deserializeActiveHuntCheckpoint(JSON.parse(serialized)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const save = m.defaultSave("2026-12-07T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  const cannon = m.resolveWeaponModelGameplay("wrist-cannon", "assassin-wrist-cannon-neca");
  const rifle = m.resolveWeaponModelGameplay("rifle", "broken-tusk-rifle-neca");
  const drone = m.resolveWeaponModelGameplay("recon-drone", "witch-scout-drone-phg");
  let mechanics = m.requestWeaponMechanismFire(undefined, cannon, -1).state;
  for (let shot = 0; shot < 4; shot++) mechanics = m.requestWeaponMechanismFire(mechanics, rifle, 8 - shot).state;
  mechanics = m.selectWeaponMechanism(mechanics, drone, -1);
  mechanics.droneModelId = drone.modelId; mechanics.droneRemainingSeconds = 3.2; mechanics.dronePulseRemainingSeconds = 0.4;
  mechanics = m.requestWeaponMechanismFire(mechanics, rifle, 4).state;
  state.player.weaponMechanics = mechanics;
  return { state, save, mission, cannon, rifle, drone };
}

test("the actual hunt checkpoint encoder and decoder preserve heat, magazines, reload and deployed drone without aliasing", () => {
  const f = fixture();
  assert.equal(f.state.player.weaponMechanics.models[f.rifle.modelId].reloadRemainingSeconds, 1.8);
  const expected = plain(f.state.player.weaponMechanics);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const saved = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(saved);
  const decoded = m.decodeWeaponCheckpointJson(JSON.stringify(saved));
  assert.ok(decoded, "real schema/checksum/bounds validation accepts the gameplay state");
  assert.deepEqual(plain(decoded.checkpoint.player.weaponMechanics), expected);
  f.state.player.weaponMechanics.models[f.cannon.modelId].heat = 99;
  f.state.player.weaponMechanics.droneRemainingSeconds = 1;
  assert.deepEqual(plain(checkpoint.player.weaponMechanics), expected, "capturing a checkpoint owns independent mechanical state");
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(restored.player.weaponMechanics), expected);
  restored.player.weaponMechanics.models[f.rifle.modelId].magazineRemaining = 2;
  assert.equal(decoded.checkpoint.player.weaponMechanics.models[f.rifle.modelId].magazineRemaining, 0);
});

test("real checkpoint validation rejects impossible weapon states and still accepts legacy snapshots", () => {
  const f = fixture(), checkpoint = m.captureCheckpoint(f.state, "resume");
  const legacy = { ...checkpoint, player: { ...checkpoint.player } };
  delete legacy.player.weaponMechanics;
  assert.ok(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(legacy, 0)));
  const previous = plain(checkpoint.player.weaponMechanics);
  delete previous.droneModelId; delete previous.droneRemainingSeconds; delete previous.dronePulseRemainingSeconds;
  assert.ok(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint({ ...checkpoint,
    player: { ...checkpoint.player, weaponMechanics: previous } }, 0)));
  const invalid = [
    state => { state.models[f.cannon.modelId].heat = 101; },
    state => { state.models[f.rifle.modelId].magazineRemaining = 5; },
    state => { state.models[f.rifle.modelId].reloadRemainingSeconds = 2; },
    state => { state.droneRemainingSeconds = 7; },
    state => { state.droneModelId = f.rifle.modelId; },
    state => { state.activeModelId = "missing-model"; },
  ];
  for (const tamper of invalid) {
    const mechanics = plain(checkpoint.player.weaponMechanics); tamper(mechanics);
    const snapshot = m.serializeActiveHuntCheckpoint({ ...checkpoint,
      player: { ...checkpoint.player, weaponMechanics: mechanics } }, 0);
    assert.ok(snapshot, "the checksum is recomputed so this reaches the semantic validator");
    assert.equal(m.deserializeActiveHuntCheckpoint(snapshot), null);
  }
});

function bleedingFixture() {
  const f = fixture();
  f.save.loadout.weaponIds = ["wristblades", "sword"];
  f.save.appearance.producedArsenalSelections = { sword: "samurai-katana-phg" };
  f.state.world = { ...f.state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  const enemy = f.state.enemies[0];
  assert.ok(enemy, "use an actor created by the actual mission factory");
  Object.assign(enemy, { active: true, alive: true, health: 500, maxHealth: 500, scanned: true,
    x: f.state.player.x + f.state.player.width + 4, y: f.state.player.y,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  f.state.enemies = [enemy];
  f.state.insertion.patrolIds = [];
  f.state.insertion.alertedIds = [];
  f.state.player.activeWeaponSlot = 1;
  f.state.player.facing = 1;
  f.state.player.weaponAmmo = [-1, -1];
  f.state.player.weaponAmmoLimitsV275 = [-1, -1]; // Fixture switches the departure loadout to melee.
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  return { ...f, enemy, input };
}

test("the actual katana contact inflicts one wound per swing; a miss, throw or invulnerable hit does not", () => {
  const f = bleedingFixture(), health = f.enemy.health;
  m.playerMelee(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.player.melee.profile.modelId, "samurai-katana-phg");
  assert.equal(f.enemy.weaponBleed, undefined, "startup has no damage or wound");
  m.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + 0.001, false);
  assert.ok(f.enemy.health < health); assert.equal(f.enemy.weaponBleed.stacks, 1);
  m.updatePlayerMeleeCombat(f.state, f.mission, 0.001, false);
  assert.equal(f.enemy.weaponBleed.stacks, 1, "remaining active frames cannot add duplicate wounds");
  const afterContact = f.enemy.health;
  m.updateWeaponBleeding(f.state, f.mission, 1);
  assert.equal(f.enemy.health, afterContact - 3);
  assert.ok(f.enemy.hitFlash > 0, "periodic damage uses the existing combat visual response");

  const miss = bleedingFixture(); miss.enemy.x += 1200;
  m.playerMelee(miss.state, miss.mission, miss.save.loadout, miss.save.inventory, miss.save.appearance);
  m.updatePlayerMeleeCombat(miss.state, miss.mission, miss.state.player.melee.phaseRemainingSeconds + 0.001, false);
  assert.equal(miss.enemy.weaponBleed, undefined); assert.equal(miss.enemy.health, 500);

  const thrown = bleedingFixture();
  m.playerMeleeTechnique(thrown.state, thrown.save.loadout, thrown.save.inventory, "throw", thrown.enemy, thrown.save.appearance);
  assert.equal(thrown.state.player.melee.actionKind, "throw");
  m.updatePlayerMeleeCombat(thrown.state, thrown.mission, thrown.state.player.melee.phaseRemainingSeconds + 0.001, false);
  assert.ok(thrown.enemy.health < 500); assert.equal(thrown.enemy.weaponBleed, undefined);

  const immune = bleedingFixture();
  Object.assign(immune.state.boss, { active: true, alive: true, scanned: true,
    x: immune.enemy.x, y: immune.enemy.y });
  immune.state.enemies = []; immune.state.bossVulnerabilityMultiplier = 0;
  m.playerMelee(immune.state, immune.mission, immune.save.loadout, immune.save.inventory, immune.save.appearance);
  m.updatePlayerMeleeCombat(immune.state, immune.mission, immune.state.player.melee.phaseRemainingSeconds + 0.001, false);
  assert.equal(immune.state.boss.weaponBleed, undefined);
});

test("native bleed damage stops during pause and terminal phases, survives weapon switches, and credits a death once", () => {
  const f = bleedingFixture();
  f.enemy.weaponBleed = m.applyWeaponBleed(undefined, "sword", "samurai-katana-phg");
  f.enemy.health = 2;
  const before = plain(f.enemy.weaponBleed), kills = f.state.kills, honorEvents = f.state.honorEvents.length;
  f.state.paused = true;
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 10, () => {});
  m.updateWeaponBleeding(f.state, f.mission, 10);
  assert.deepEqual(plain(f.enemy.weaponBleed), before); assert.equal(f.enemy.health, 2);
  f.state.paused = false;
  for (const phase of ["dead", "finished"]) {
    f.state.phase = phase; m.updateWeaponBleeding(f.state, f.mission, 10);
    assert.deepEqual(plain(f.enemy.weaponBleed), before); assert.equal(f.enemy.health, 2);
  }
  f.state.phase = "tracking"; f.state.player.activeWeaponSlot = 0;
  m.updateWeaponBleeding(f.state, f.mission, 1);
  assert.equal(f.enemy.health, 0); assert.equal(f.enemy.alive, false); assert.equal(f.enemy.weaponBleed, undefined);
  assert.equal(f.state.kills, kills + 1); assert.equal(f.state.honorEvents.length, honorEvents + 1);
  const trophyCount = f.state.regularTrophyDrops.length;
  m.updateWeaponBleeding(f.state, f.mission, 20);
  assert.equal(f.state.kills, kills + 1); assert.equal(f.state.honorEvents.length, honorEvents + 1);
  assert.equal(f.state.regularTrophyDrops.length, trophyCount);
});

test("the actual simulation loop advances inflicted wounds and a bleeding boss follows the normal victory path", () => {
  const f = bleedingFixture();
  f.enemy.weaponBleed = m.tickWeaponBleed(m.applyWeaponBleed(undefined, "sword", "samurai-katana-phg"), 0.99).state;
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 0.02, () => {});
  assert.equal(f.enemy.health, 497, "the production stepGame loop performs the pulse");
  const boss = bleedingFixture();
  boss.state.enemies = []; boss.state.phase = "target";
  Object.assign(boss.state.boss, { active: true, alive: true, scanned: true, health: 2,
    weaponBleed: m.applyWeaponBleed(undefined, "sword", "samurai-katana-phg") });
  const kills = boss.state.kills;
  m.updateWeaponBleeding(boss.state, boss.mission, 1);
  assert.equal(boss.state.phase, "trophy"); assert.equal(boss.state.boss.health, 0);
  assert.equal(boss.state.boss.weaponBleed, undefined); assert.equal(boss.state.kills, kills + 1);
  assert.ok(boss.state.honorEvents.some(event => event.id === "boss-honorable-kill"));
  const honors = boss.state.honorEvents.length;
  m.updateWeaponBleeding(boss.state, boss.mission, 10);
  assert.equal(boss.state.kills, kills + 1); assert.equal(boss.state.honorEvents.length, honors);
});

test("a Hydra wound stays on the struck head, preserves the selected target, and ends when that head dies", () => {
  const f = bleedingFixture(), mission = m.MISSION_BY_ID["swamp-hydra"];
  const state = m.makeGameState(mission, f.save.loadout, f.save.inventory, "hunter", f.save.appearance, false, false, 1, f.save.exploration);
  state.enemies = []; state.phase = "target";
  Object.assign(state.boss, { active: true, alive: true, scanned: true, health: 18,
    hydraHeads: { morsure: 2, feinte: 8, bile: 8, target: "bile" },
    weaponBleed: m.applyWeaponBleed(undefined, "sword", "samurai-katana-phg", "morsure") });
  m.updateWeaponBleeding(state, mission, 1);
  assert.equal(state.boss.hydraHeads.morsure, 0); assert.equal(state.boss.hydraHeads.bile, 8);
  assert.equal(state.boss.hydraHeads.target, "bile"); assert.equal(state.boss.health, 16);
  assert.equal(state.boss.weaponBleed, undefined); assert.equal(state.boss.alive, true);
  const checkpoint = m.captureCheckpoint(state, "resume");
  assert.ok(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(checkpoint, 0)));
  const invalid = { ...checkpoint, boss: { ...checkpoint.boss,
    weaponBleed: m.applyWeaponBleed(undefined, "sword", "samurai-katana-phg", "morsure") } };
  assert.equal(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(invalid, 0)), null);
});

test("bleeding checkpoints own independent timers and reject unsupported effects without invalidating old saves", () => {
  const f = bleedingFixture();
  f.enemy.weaponBleed = m.tickWeaponBleed(m.applyWeaponBleed(undefined, "sword", "samurai-katana-phg"), 0.4).state;
  const expected = plain(f.enemy.weaponBleed), checkpoint = m.captureCheckpoint(f.state, "resume");
  const encoded = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  const decoded = m.decodeWeaponCheckpointJson(JSON.stringify(encoded));
  assert.ok(decoded); assert.deepEqual(plain(decoded.checkpoint.enemies[0].weaponBleed), expected);
  f.enemy.weaponBleed.stacks = 3;
  assert.deepEqual(plain(checkpoint.enemies[0].weaponBleed), expected);
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(restored.enemies[0].weaponBleed), expected);
  restored.enemies[0].weaponBleed.remainingSeconds = 1;
  assert.equal(decoded.checkpoint.enemies[0].weaponBleed.remainingSeconds, 3.6);
  const legacy = { ...checkpoint, enemies: checkpoint.enemies.map(enemy => ({ ...enemy })) };
  delete legacy.enemies[0].weaponBleed;
  assert.ok(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(legacy, 0)));
  for (const change of [{ stacks: 4 }, { remainingSeconds: 100 }, { modelId: "invented-bleeding-weapon" },
    { pulseRemainingSeconds: 0 }, { weaponId: "plasma-caster" }, { targetPart: "morsure" }]) {
    const invalid = { ...checkpoint, enemies: checkpoint.enemies.map((enemy, index) => index ? enemy :
      { ...enemy, weaponBleed: { ...expected, ...change } }) };
    assert.equal(m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(invalid, 0)), null);
  }
});
