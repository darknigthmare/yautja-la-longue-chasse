import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

// Run the actual Canvas decisions, attack warnings, damage and checkpoint code.
const sourceUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(sourceUrl, "utf8");
const built = await build({
  stdin: {
    contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, makeEnemy, updateRegularEnemy, emitNoise, damageEnemy,
  playerMeleeTechnique, updatePlayerMeleeCombat, captureCheckpoint,
  serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint };
export { createAiBrain } from './systems/huntSystems';
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export const testPlan = team => ({ version: 1, method: 'ship', team });
`,
    resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
    sourcefile: fileURLToPath(sourceUrl),
    loader: "tsx",
  },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const compiled = { exports: {} };
runInNewContext(built.outputFiles[0].text, {
  module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] },
});
const r = compiled.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function fixture(team = "solo", missionId = "jungle-vey") {
  const save = r.defaultSave("2026-12-05T00:00:00.000Z");
  const mission = r.MISSION_BY_ID[missionId];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 44, save.exploration, r.testPlan(team), "contact-test");
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.aiBrains = {}; state.noiseEvents = []; state.tracks = []; state.scentNodes = [];
  const insertionSearchUntil = state.insertion.searchUntil;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.searchUntil = 0;
  for (const companion of state.insertion.companions) companion.x = 4000;
  Object.assign(state.player, { x: 1570, y: state.world.floorY - state.player.height,
    velocityX: 0, velocityY: 0, grounded: true, cloaked: false, facing: -1 });
  state.elapsed = 1; state.nextSignalId = 1;
  return { save, mission, state, insertionSearchUntil };
}

function regular(f, id = "guard", archetype = "rifle-soldier", x = 1500) {
  const enemy = r.makeEnemy(id, archetype, f.mission.id, x, f.state.world.width, 100, 18, 0, 1, 1);
  Object.assign(enemy, { x, y: f.state.world.floorY - 100, width: 40, height: 100,
    active: true, alive: true, health: 100, maxHealth: 100, facing: 1, attackCooldown: 0,
    knockbackRestY: f.state.world.floorY - 100, waveActivationAt: null, patrolLeft: 1000, patrolRight: 2200 });
  f.state.enemies.push(enemy); f.state.aiBrains[id] = r.createAiBrain(id, enemy.kind);
  return enemy;
}

function tick(f, enemy, delta = 0.05) {
  f.state.elapsed += delta;
  r.updateRegularEnemy(f.state, enemy, f.mission, delta);
}

function hideHunter(f, x = 1800) {
  Object.assign(f.state.player, { x, cloaked: true, velocityX: 0 });
  f.state.mud.cloakShimmer = 0; f.state.mud.thermalVisibility = 0;
}

for (const team of ["solo", "triad"]) {
  for (const barrier of ["wall", "opaque-cover"]) {
    for (const archetype of ["rifle-soldier", "bad-blood-initiate"]) {
      test(`${team}/${archetype}: ${barrier} interrupts a real attack; fresh sight restores combat`, () => {
        const f = fixture(team), enemy = regular(f, "guard", archetype);
        tick(f, enemy);
        assert.ok(enemy.pendingAttackId, "visible prey must still provoke a telegraphed attack");
        const remembered = plain(f.state.aiBrains[enemy.id].lastKnownTarget);
        const health = f.state.player.health;
        f.state.player.x = 1700;
        if (barrier === "wall") f.state.world.platforms = [{ id: "wall", x: 1550, y: 0,
          width: 10, height: f.state.world.floorY, collision: "solid" }];
        else f.state.world.covers = [{ id: "cover", x: 1550, y: 0,
          width: 10, height: f.state.world.floorY, protection: 1, destructible: true }];
        tick(f, enemy);
        assert.equal(enemy.pendingAttackId, null, "solo and escort hunts use the same contact gate");
        assert.deepEqual(plain(f.state.aiBrains[enemy.id].lastKnownTarget), remembered);
        for (let i = 0; i < 10; i++) tick(f, enemy);
        assert.equal(f.state.projectiles.length, 0, "an old warning cannot aim through the obstacle");
        assert.equal(f.state.player.health, health);
        f.state.world.platforms = []; f.state.world.covers = []; f.state.player.x = 1570;
        for (let i = 0; i < 45; i++) tick(f, enemy);
        assert.ok(f.state.projectiles.length > 0 || f.state.player.health < health,
          "reacquired prey is still attacked after the existing cooldown");
      });
    }
  }
}

test("a wild predator can acquire and attack visible prey without a pre-seeded combat mode", () => {
  const f = fixture(), enemy = regular(f, "beast", "hell-hound-stalker");
  tick(f, enemy);
  assert.equal(f.state.aiBrains[enemy.id].mode, "engage");
  assert.equal(enemy.pendingAttackId, "regular-melee");
  const health = f.state.player.health;
  for (let i = 0; i < 20; i++) tick(f, enemy);
  assert.ok(f.state.player.health < health);
});

test("a pursuing ground hunter stops at structural walls, then closes to its real blade reach when the route opens", () => {
  const f = fixture(), enemy = regular(f, "pursuer", "bad-blood-initiate");
  enemy.moveSpeed = 110; f.state.player.x = 1800;
  tick(f, enemy);
  assert.equal(f.state.aiBrains[enemy.id].mode, "engage");
  f.state.world.platforms = [{ id: "route-wall", x: 1580, y: 0, width: 8,
    height: f.state.world.floorY, collision: "solid" }];
  for (let i = 0; i < 90; i++) {
    tick(f, enemy);
    assert.ok(enemy.x + enemy.width <= 1580.001, "a remembered target is not a route through the wall");
  }
  assert.equal(f.state.damageTaken, 0);
  f.state.world.platforms = [];
  for (let i = 0; i < 160; i++) tick(f, enemy);
  assert.ok(f.state.damageTaken > 0, "the hunter must reach a stationary visible prey instead of stopping outside melee range");
});

test("a gravely wounded yautja can interrupt its attack and retreat without completing a stale warning", () => {
  const f = fixture(), enemy = regular(f, "wounded", "bad-blood-initiate");
  enemy.moveSpeed = 110;
  tick(f, enemy);
  assert.equal(enemy.pendingAttackId, "regular-melee");
  enemy.health = 2;
  const startX = enemy.x, health = f.state.player.health;
  tick(f, enemy);
  assert.equal(f.state.aiBrains[enemy.id].mode, "flee");
  assert.equal(enemy.pendingAttackId, null);
  assert.ok(enemy.x < startX);
  for (let i = 0; i < 20; i++) tick(f, enemy);
  assert.equal(f.state.player.health, health);
});

test("sound occlusion follows the emitted sound, independently of its hidden owner's later position", () => {
  const brains = [1350, 1800].map(x => {
    const f = fixture(), enemy = regular(f);
    hideHunter(f, x);
    f.state.world.covers = [{ id: "screen", x: 1550, y: 0, width: 10,
      height: f.state.world.floorY, protection: 1, destructible: false }];
    r.emitNoise(f.state, "weapon", 1, 500, { x: 1200, y: enemy.y + enemy.height / 2 });
    tick(f, enemy);
    return plain(f.state.aiBrains[enemy.id]);
  });
  assert.deepEqual(brains[0], brains[1]);
  assert.ok(brains[0].lastKnownTarget.x < 1300, "the old sound is localized, not the current hunter");
});

test("a radio report shares the last observation, initializes receivers and preserves their own fresh sight", () => {
  const f = fixture(), sender = regular(f, "sender"), receiver = regular(f, "receiver", "rifle-soldier", 1650);
  const engaged = regular(f, "engaged", "rifle-soldier", 1700);
  hideHunter(f, 1200);
  Object.assign(f.state.aiBrains[sender.id], { mode: "cover", timeInMode: 1.5,
    lastKnownTarget: { x: 1850, y: 560 }, lostContactSeconds: 0 });
  delete f.state.aiBrains[receiver.id];
  Object.assign(f.state.aiBrains[engaged.id], { mode: "engage", lastKnownTarget: { x: 1900, y: 550 }, lostContactSeconds: 0 });
  tick(f, sender);
  assert.equal(f.state.aiBrains[receiver.id].mode, "search");
  assert.deepEqual(plain(f.state.aiBrains[receiver.id].lastKnownTarget), { x: 1850, y: 560 });
  assert.deepEqual(plain(f.state.aiBrains[engaged.id].lastKnownTarget), { x: 1900, y: 550 });
  assert.equal(f.state.aiBrains[engaged.id].mode, "engage");
});

test("an actor without any observed target does not manufacture a report for nearby partners", () => {
  const f = fixture(), sender = regular(f, "sender"), receiver = regular(f, "receiver", "rifle-soldier", 1650);
  hideHunter(f);
  Object.assign(f.state.aiBrains[sender.id], { mode: "cover", timeInMode: 1.5 });
  tick(f, sender);
  assert.equal(f.state.aiBrains[receiver.id].mode, "patrol");
  assert.equal(f.state.aiBrains[receiver.id].lastKnownTarget, null);
  assert.equal(f.state.noiseEvents.length, 0);
});

test("local animal calls reveal the caller only to receivers that can actually hear it", () => {
  const f = fixture(), sender = regular(f, "caller", "hell-hound-stalker");
  const near = regular(f, "near", "hell-hound-stalker", 1400);
  regular(f, "near-two", "hell-hound-stalker", 1450);
  const blocked = regular(f, "blocked", "hell-hound-stalker", 1900);
  f.state.world.platforms = [{ id: "sound-screen", x: 1750, y: 0, width: 10,
    height: f.state.world.floorY, collision: "solid" }];
  tick(f, sender);
  assert.equal(f.state.aiBrains[sender.id].mode, "coordinate");
  assert.deepEqual(plain(f.state.aiBrains[near.id].lastKnownTarget),
    { x: sender.x + sender.width / 2, y: sender.y + sender.height / 2 });
  assert.equal(f.state.aiBrains[blocked.id].lastKnownTarget, null);
  assert.equal(f.state.aiBrains[blocked.id].mode, "patrol");
});

test("vacuum prevents local animal calls while the observed target can still be engaged", () => {
  const f = fixture("solo", "ruins-ancient-guardian"), sender = regular(f, "caller", "hell-hound-stalker");
  const near = regular(f, "near", "hell-hound-stalker", 1400);
  regular(f, "near-two", "hell-hound-stalker", 1450);
  tick(f, sender);
  assert.equal(f.state.aiBrains[sender.id].mode, "engage");
  assert.equal(f.state.aiBrains[near.id].lastKnownTarget, null);
  assert.equal(f.state.noiseEvents.length, 0);
});

test("current and legacy solo checkpoints keep remembered contact and cancel a hidden target's old warning", () => {
  for (const legacy of [false, true]) {
    const f = fixture(), enemy = regular(f);
    tick(f, enemy);
    assert.equal(enemy.pendingAttackTargetId, "hunter");
    f.state.insertion.searchUntil = f.insertionSearchUntil;
    const checkpoint = r.captureCheckpoint(f.state, "resume");
    if (legacy) delete checkpoint.enemies[0].pendingAttackTargetId;
    const decoded = r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(checkpoint, 0));
    assert.ok(decoded, "optional attack ownership must not change the archive version");
    f.state = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
    const resumed = f.state.enemies.find(actor => actor.id === enemy.id);
    const remembered = plain(f.state.aiBrains[enemy.id].lastKnownTarget);
    hideHunter(f, 2100);
    tick(f, resumed);
    assert.equal(resumed.pendingAttackId, null);
    assert.deepEqual(plain(f.state.aiBrains[enemy.id].lastKnownTarget), remembered);
    assert.equal(f.state.projectiles.length, 0);
  }
});

test("a close boss victory keeps its points without certifying a duel", () => {
  for (const [source, value] of [["melee", 18], ["weapon", 10]]) {
    const f = fixture();
    Object.assign(f.state.boss, { active: true, alive: true, health: 1, scanned: true });
    r.damageEnemy(f.state, f.mission, f.state.boss, 2, source);
    const victory = f.state.honorEvents.find(event => event.id === "boss-honorable-kill");
    assert.equal(victory.value, value);
    assert.equal(victory.kind, "honorable-kill");
  }
});

test("a completed execution reports the physical outcome without an automatic moral verdict", () => {
  const f = fixture(), enemy = regular(f);
  f.state.player.x = 1550;
  enemy.health = 10;
  r.playerMeleeTechnique(f.state, f.save.loadout, f.save.inventory, "execution", enemy);
  for (let i = 0; i < 20; i++) r.updatePlayerMeleeCombat(f.state, f.mission, 0.05, false);
  assert.equal(enemy.alive, false, f.state.message);
  assert.equal(f.state.message, "Exécution accomplie : adversaire abattu.");
  assert.equal(f.state.honorEvents.find(event => event.id === `kill-${enemy.id}`).value, 3);
});
