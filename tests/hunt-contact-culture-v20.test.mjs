import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const sourceUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(sourceUrl, "utf8");
const built = await build({ stdin: {
  contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, makeEnemy, updateRegularEnemy, updateBoss,
  playerMeleeTechnique, updatePlayerMeleeCombat,
  captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { createAiBrain } from './systems/huntSystems';
export const testPlan = (team) => ({ version: 1, method: 'ship', team });
`, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
  sourcefile: fileURLToPath(sourceUrl), loader: "tsx",
}, bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const compiled = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: compiled, exports: compiled.exports,
  require: createRequire(import.meta.url), document: { hidden: false, hasFocus: () => true },
  navigator: { getGamepads: () => [] } });
const r = compiled.exports;

function fixture(missionId = "jungle-vey", team = "solo") {
  const save = r.defaultSave("2026-12-06T00:00:00.000Z"), mission = r.MISSION_BY_ID[missionId];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 44, save.exploration, r.testPlan(team), "culture-v20");
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.aiBrains = {}; state.noiseEvents = []; state.tracks = []; state.scentNodes = [];
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  state.elapsed = 1; state.phase = "tracking";
  Object.assign(state.player, { x: 1450, y: state.world.floorY - state.player.height,
    velocityX: 0, velocityY: 0, grounded: true, cloaked: false, facing: 1 });
  for (const member of state.insertion.companions) member.x = 4000;
  return { save, mission, state };
}

function regular(f, archetype = "rifle-soldier") {
  const enemy = r.makeEnemy("guard", archetype, f.mission.id, 1500, f.state.world.width, 500, 18, 0, 1, 1);
  Object.assign(enemy, { x: 1500, y: f.state.world.floorY - 100, width: 40, height: 100,
    active: true, alive: true, health: 500, maxHealth: 500, facing: 1, attackCooldown: 0,
    knockbackRestY: f.state.world.floorY - 100, waveActivationAt: null, patrolLeft: 1000, patrolRight: 2300 });
  f.state.enemies.push(enemy); f.state.aiBrains[enemy.id] = r.createAiBrain(enemy.id, enemy.kind);
  return enemy;
}

function escortInFront(f, centerX = 1820) {
  const member = f.state.insertion.companions[0];
  Object.assign(member, { x: centerX - member.width / 2, y: f.state.world.floorY - member.height, order: "hold" });
  return member;
}

function tick(f, enemy, delta = .05) {
  f.state.elapsed += delta;
  if (enemy.boss) r.updateBoss(f.state, f.mission, "hunter", delta);
  else r.updateRegularEnemy(f.state, enemy, f.mission, delta);
}

function strike(f, enemy, technique = "throw") {
  const health = enemy.health;
  r.playerMeleeTechnique(f.state, f.save.loadout, f.save.inventory, technique, enemy);
  for (let frame = 0; frame < 30 && enemy.health === health; frame++) {
    f.state.elapsed += .02;
    r.updatePlayerMeleeCombat(f.state, f.mission, .02, false);
  }
  assert.ok(enemy.health < health, "the production melee action must actually strike");
  assert.ok(enemy.alive && enemy.hitStunSeconds > 0 && enemy.knockbackVelocityX > 0);
}

test("a hunter outside the guard's rear field does not hide a visible companion ahead", () => {
  const f = fixture("jungle-vey", "triad"), enemy = regular(f), member = escortInFront(f);
  f.state.player.x = 1320 - f.state.player.width / 2;
  tick(f, enemy);
  assert.equal(f.state.aiBrains[enemy.id].mode, "engage");
  assert.equal(enemy.pendingAttackTargetId, member.id);
});

test("a Yautja selects the nearer thermal contact through cloak before a more distant escort", () => {
  const f = fixture("jungle-vey", "triad"), enemy = regular(f, "bad-blood-initiate");
  escortInFront(f);
  Object.assign(f.state.player, { x: 1570 - f.state.player.width / 2, cloaked: true });
  f.state.mud.thermalVisibility = 1; f.state.mud.cloakShimmer = 0;
  tick(f, enemy);
  assert.equal(enemy.pendingAttackId, "regular-melee");
  assert.equal(enemy.pendingAttackTargetId, "hunter");
});

test("a visible nearby hunter remains the selected target when both bodies can be perceived", () => {
  const f = fixture("jungle-vey", "triad"), enemy = regular(f);
  escortInFront(f); f.state.player.x = 1600;
  tick(f, enemy);
  assert.equal(enemy.pendingAttackTargetId, "hunter");
});

test("a cold cloaked hunter does not conceal an exposed escort from a Yautja", () => {
  const f = fixture("jungle-vey", "triad"), enemy = regular(f, "bad-blood-initiate"), member = escortInFront(f);
  Object.assign(f.state.player, { x: 1620 - f.state.player.width / 2, cloaked: true });
  f.state.mud.thermalVisibility = 0; f.state.mud.cloakShimmer = 0;
  tick(f, enemy);
  assert.equal(f.state.aiBrains[enemy.id].mode, "engage");
  assert.equal(f.state.aiBrains[enemy.id].lastKnownTarget.x, member.x + member.width / 2);
});

test("an escort behind a solid partition does not become a perceived contact", () => {
  const f = fixture("jungle-vey", "triad"), enemy = regular(f);
  escortInFront(f); f.state.player.x = 1320 - f.state.player.width / 2;
  f.state.world.platforms = [{ id: "partition", x: 1700, y: 0, width: 12,
    height: f.state.world.floorY, collision: "solid" }];
  tick(f, enemy);
  assert.equal(f.state.aiBrains[enemy.id].mode, "patrol");
  assert.equal(f.state.aiBrains[enemy.id].lastKnownTarget, null);
  assert.equal(enemy.pendingAttackId, null);
});

for (const signal of ["energy", "vibration"]) {
  test(`Acheron's real ${signal} contact retains the nearer hidden hunter as the selected target`, () => {
    const f = fixture("ruins-ancient-guardian", "triad"), enemy = regular(f);
    escortInFront(f);
    Object.assign(f.state.player, { x: 1320 - f.state.player.width / 2,
      cloaked: true, velocityX: signal === "vibration" ? 276 : 0 });
    f.state.scanPulse = signal === "energy" ? .5 : 0;
    f.state.mud.thermalVisibility = 0; f.state.mud.cloakShimmer = 0;
    tick(f, enemy);
    assert.equal(f.state.aiBrains[enemy.id].mode, "engage");
    assert.equal(f.state.aiBrains[enemy.id].lastKnownTarget.x, 1320);
  });
}

test("Acheron's energy detector cannot prefer a hunter shielded by solid geometry", () => {
  const f = fixture("ruins-ancient-guardian", "triad"), enemy = regular(f), member = escortInFront(f);
  Object.assign(f.state.player, { x: 1320 - f.state.player.width / 2, cloaked: true });
  f.state.scanPulse = .5; f.state.mud.thermalVisibility = 0; f.state.mud.cloakShimmer = 0;
  f.state.world.platforms = [{ id: "shield", x: 1410, y: 0, width: 12,
    height: f.state.world.floorY, collision: "solid" }];
  tick(f, enemy);
  assert.equal(enemy.pendingAttackTargetId, member.id);
});

for (const bossTarget of [false, true]) {
  test(`a real heavy strike cannot push ${bossTarget ? "the Pariah" : "an ordinary prey"} through a solid wall`, () => {
    const f = fixture(bossTarget ? "volcano-bad-blood" : "jungle-vey");
    const enemy = bossTarget ? f.state.boss : regular(f);
    if (bossTarget) Object.assign(enemy, { x: 1500, y: f.state.world.floorY - enemy.height,
      active: true, facing: -1, patrolLeft: 1000, patrolRight: 2300,
      knockbackRestY: f.state.world.floorY - enemy.height });
    const wallX = enemy.x + enemy.width + 8;
    f.state.world.platforms = [{ id: "wall", x: wallX, y: 0, width: 12,
      height: f.state.world.floorY, collision: "solid" }];
    strike(f, enemy, "heavy");
    tick(f, enemy);
    assert.ok(enemy.x + enemy.width <= wallX + .0001,
      "the live hit reaction must stop at the contacted face");
    assert.equal(enemy.knockbackVelocityX, 0);
  });
}

test("a real throw cannot launch its target through a low solid ceiling", () => {
  const f = fixture(), enemy = regular(f), underside = enemy.y - 4;
  f.state.world.platforms = [{ id: "ceiling", x: enemy.x - 5, y: underside - 12,
    width: 180, height: 12, collision: "solid" }];
  strike(f, enemy);
  tick(f, enemy);
  assert.ok(enemy.y >= underside - .0001);
  assert.equal(enemy.knockbackVelocityY, 0);
});

test("a real throw still recoils freely through a one-way underside and settles on the floor", () => {
  const f = fixture(), enemy = regular(f), original = { x: enemy.x, y: enemy.y };
  const underside = enemy.y - 4;
  f.state.world.platforms = [{ id: "one-way", x: enemy.x - 5, y: underside - 12,
    width: 180, height: 12, collision: "one-way" }];
  strike(f, enemy); tick(f, enemy);
  assert.ok(enemy.x > original.x && enemy.y < underside && enemy.knockbackVelocityY < 0);
  for (let frame = 0; frame < 35; frame++) tick(f, enemy);
  assert.ok(enemy.x > original.x);
  assert.equal(enemy.y, original.y);
  assert.equal(enemy.knockbackVelocityY, 0);
});

test("a suspended live recoil keeps its impulse in the actual codec and stops at the same wall after resuming", () => {
  const f = fixture(), enemy = regular(f), wallX = enemy.x + enemy.width + 8;
  f.state.world.platforms = [{ id: "wall", x: wallX, y: 0, width: 12,
    height: f.state.world.floorY, collision: "solid" }];
  strike(f, enemy, "heavy");
  const geometry = f.state.world;
  const snapshot = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, "resume"), 0);
  const decoded = r.deserializeActiveHuntCheckpoint(snapshot);
  assert.ok(decoded);
  f.state = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  const resumed = f.state.enemies.find(candidate => candidate.id === enemy.id);
  assert.notEqual(resumed, enemy, "the production restore must actually replace the actors");
  assert.equal(resumed.knockbackVelocityX, enemy.knockbackVelocityX);
  assert.equal(resumed.knockbackVelocityY, enemy.knockbackVelocityY);
  f.state.world = geometry;
  tick(f, resumed);
  assert.ok(resumed.x + resumed.width <= wallX + .0001);
  assert.equal(resumed.knockbackVelocityX, 0);
});

test("the perceived escort's attack identity survives suspension without retargeting the warning to the hunter", () => {
  const f = fixture("jungle-vey", "triad"), enemy = regular(f), member = escortInFront(f);
  f.state.player.x = 1320 - f.state.player.width / 2;
  tick(f, enemy);
  assert.equal(enemy.pendingAttackTargetId, member.id);
  const geometry = f.state.world;
  const decoded = r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, "resume"), 0));
  assert.ok(decoded);
  f.state = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  const resumed = f.state.enemies.find(candidate => candidate.id === enemy.id);
  assert.notEqual(resumed, enemy);
  f.state.world = geometry; f.state.player.x = 1600;
  tick(f, resumed);
  assert.equal(resumed.pendingAttackTargetId, member.id);
  assert.equal(f.state.aiBrains[resumed.id].lastKnownTarget.x, member.x + member.width / 2);
});
