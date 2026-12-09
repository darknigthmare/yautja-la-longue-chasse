import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

// Exercise the live Canvas perception, decisions, collision and archive consumers.
const sourceUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(sourceUrl, "utf8");
const built = await build({ stdin: {
  contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, makeEnemy, updateRegularEnemy, updateBoss, emitNoise,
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
const plain = value => JSON.parse(JSON.stringify(value));

function fixture(missionId = "jungle-vey", team = "triad") {
  const save = r.defaultSave("2026-12-05T00:00:00.000Z"), mission = r.MISSION_BY_ID[missionId];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 44, save.exploration, r.testPlan(team), "culture-v19");
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.aiBrains = {}; state.noiseEvents = []; state.tracks = []; state.scentNodes = [];
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  state.elapsed = 1; state.phase = "tracking";
  Object.assign(state.player, { x: 1750, y: state.world.floorY - state.player.height,
    velocityX: 0, velocityY: 0, grounded: true, cloaked: false, facing: -1 });
  for (const member of state.insertion.companions) member.x = 4000;
  return { save, mission, state };
}

function regular(f) {
  const enemy = r.makeEnemy("guard", "rifle-soldier", f.mission.id, 1500, f.state.world.width, 100, 18, 0, 1, 1);
  Object.assign(enemy, { x: 1500, y: f.state.world.floorY - 100, width: 40, height: 100,
    active: true, alive: true, health: 100, maxHealth: 100, facing: 1, attackCooldown: 0,
    knockbackRestY: f.state.world.floorY - 100, waveActivationAt: null, patrolLeft: 1000, patrolRight: 2200 });
  f.state.enemies.push(enemy); f.state.aiBrains[enemy.id] = r.createAiBrain(enemy.id, enemy.kind);
  return enemy;
}

function pariah() {
  const f = fixture("volcano-bad-blood", "solo"), boss = f.state.boss;
  Object.assign(boss, { x: 1500, y: f.state.world.floorY - boss.height,
    active: true, alive: true, facing: 1, patrolLeft: 1000, patrolRight: 2300,
    knockbackRestY: f.state.world.floorY - boss.height });
  f.state.bossMechanics.attackCooldownSeconds = 0;
  return f;
}

function tickBoss(f, delta = .05) {
  f.state.elapsed += delta;
  r.updateBoss(f.state, f.mission, "hunter", delta);
}

function wall(f, x) {
  f.state.world.platforms = [{ id: "culture-wall", x, y: 0, width: 18,
    height: f.state.world.floorY, collision: "solid" }];
}

test("the leader's actual ten-percent camouflage never conceals a visible escort", () => {
  const f = fixture(), enemy = regular(f), member = f.state.insertion.companions[0];
  f.state.player.x = 2300;
  member.x = 1820 - member.width / 2;
  member.y = f.state.world.floorY - member.height;
  f.state.camouflageV146 = .9;
  r.updateRegularEnemy(f.state, enemy, f.mission, .05);
  assert.equal(f.state.aiBrains[enemy.id].mode, "engage");
  assert.equal(enemy.pendingAttackId, "regular-ranged");
  assert.equal(enemy.pendingAttackTargetId, member.id);
});

for (const kind of ["high", "wall", "receding", "spent"]) {
  test(`a ${kind} projectile does not fabricate a perceived incoming threat`, () => {
    const f = fixture(), enemy = regular(f);
    f.state.world.covers = [{ id: "available-cover", x: 1200, y: 500, width: 60,
      height: 124, protection: .9, destructible: false }];
    f.state.projectiles = [{ id: 1, x: 1450, y: enemy.y + 45, velocityX: 500, velocityY: 0,
      radius: 5, damage: 20, hostile: false, life: 1, coverGraceSeconds: 0,
      color: "#fff", source: "weapon", weaponId: "combistick" }];
    const projectile = f.state.projectiles[0];
    if (kind === "high") projectile.y = enemy.y - 400;
    if (kind === "wall") wall(f, 1470);
    if (kind === "receding") projectile.velocityX = -500;
    if (kind === "spent") Object.assign(projectile, { damage: 0, velocityX: 0, spentPickup: true });
    r.updateRegularEnemy(f.state, enemy, f.mission, .05);
    assert.equal(f.state.aiBrains[enemy.id].mode, "engage");
  });
}

test("an incoming projectile in view still lets the threatened guard choose available cover", () => {
  const f = fixture(), enemy = regular(f);
  f.state.world.covers = [{ id: "available-cover", x: 1200, y: 500, width: 60,
    height: 124, protection: .9, destructible: false }];
  f.state.projectiles = [{ id: 1, x: 1620, y: enemy.y + 45, velocityX: -500, velocityY: 0,
    radius: 5, damage: 20, hostile: false, life: 1, coverGraceSeconds: 0,
    color: "#fff", source: "weapon", weaponId: "combistick" }];
  r.updateRegularEnemy(f.state, enemy, f.mission, .05);
  assert.equal(f.state.aiBrains[enemy.id].mode, "cover");
  assert.equal(f.state.aiBrains[enemy.id].coverId, "available-cover");
});

test("a structural wall interrupts the Pariah's warning and blocks fresh hidden aim", () => {
  const f = pariah();
  tickBoss(f);
  assert.ok(f.state.boss.pendingAttackId, "visible hunter still triggers the authored attack");
  wall(f, 1680);
  f.state.player.x = 1950;
  for (let i = 0; i < 30; i++) tickBoss(f);
  assert.equal(f.state.boss.pendingAttackId, null);
  assert.equal(f.state.projectiles.length, 0);
  assert.ok(f.state.boss.x + f.state.boss.width <= 1680.001);
});

test("the Pariah searches the same last observation when hidden prey moves to either side", () => {
  const outcomes = [1100, 2100].map(hiddenX => {
    const f = pariah();
    tickBoss(f);
    const observed = plain(f.state.aiBrains[f.state.boss.id].lastKnownTarget);
    Object.assign(f.state.player, { x: hiddenX, cloaked: true, velocityX: 0 });
    f.state.mud.cloakShimmer = 0; f.state.mud.thermalVisibility = 0;
    for (let i = 0; i < 50; i++) tickBoss(f);
    assert.deepEqual(plain(f.state.aiBrains[f.state.boss.id].lastKnownTarget), observed);
    assert.equal(f.state.projectiles.length, 0);
    return plain({ x: f.state.boss.x, facing: f.state.boss.facing, observed,
      sequence: f.state.bossMechanics.sequence, pending: f.state.boss.pendingAttackId });
  });
  assert.deepEqual(outcomes[0], outcomes[1]);
});

test("an audible cue directs the Pariah toward its emission, independently of the hidden speaker", () => {
  const outcomes = [1100, 2100].map(hiddenX => {
    const f = pariah();
    Object.assign(f.state.player, { x: hiddenX, cloaked: true, velocityX: 0 });
    f.state.mud.cloakShimmer = 0; f.state.mud.thermalVisibility = 0;
    r.emitNoise(f.state, "weapon", 1, 620, { x: 1300, y: f.state.world.floorY - 60 });
    tickBoss(f);
    const remembered = f.state.aiBrains[f.state.boss.id].lastKnownTarget;
    assert.ok(remembered && remembered.x < f.state.boss.x);
    assert.ok(f.state.boss.velocityX < 0);
    assert.equal(f.state.boss.pendingAttackId, null);
    return plain({ remembered, x: f.state.boss.x, facing: f.state.boss.facing });
  });
  assert.deepEqual(outcomes[0], outcomes[1]);
});

test("cloak alone leaves a thermal cue, while suppressing both sensors cancels a real attack", () => {
  const f = pariah();
  Object.assign(f.state.player, { cloaked: true, velocityX: 0 });
  f.state.mud.cloakShimmer = 0; f.state.mud.thermalVisibility = 1;
  tickBoss(f);
  assert.ok(f.state.boss.pendingAttackId, "the hunter retains thermal perception through cloak");
  f.state.mud.thermalVisibility = 0;
  tickBoss(f);
  assert.equal(f.state.boss.pendingAttackId, null);
  assert.equal(f.state.boss.telegraph, 0);
});

test("fresh sight after a blocked search restores the Pariah's real attack sequence", () => {
  const f = pariah();
  tickBoss(f);
  wall(f, 1680); f.state.player.x = 1950;
  for (let i = 0; i < 100; i++) tickBoss(f);
  assert.ok(f.state.boss.x + f.state.boss.width <= 1680.001);
  assert.equal(f.state.projectiles.length, 0);
  f.state.world.platforms = [];
  for (let i = 0; i < 40; i++) tickBoss(f);
  assert.ok(f.state.projectiles.length > 0);
  assert.deepEqual(plain(f.state.aiBrains[f.state.boss.id].lastKnownTarget), {
    x: f.state.player.x + f.state.player.width / 2,
    y: f.state.player.y + f.state.player.height / 2,
  });
});

test("the Pariah's last observation survives the actual checkpoint codec without learning the resumed position", () => {
  const f = pariah();
  tickBoss(f);
  const observed = plain(f.state.aiBrains[f.state.boss.id].lastKnownTarget);
  Object.assign(f.state.player, { x: 1100, cloaked: true, velocityX: 0 });
  f.state.mud.cloakShimmer = 0; f.state.mud.thermalVisibility = 0;
  tickBoss(f);
  const decoded = r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, "resume"), 0));
  assert.ok(decoded);
  f.state = r.restoreCheckpoint(pariah().state, decoded.checkpoint, "resume");
  f.state.paused = false;
  assert.deepEqual(plain(f.state.aiBrains[f.state.boss.id].lastKnownTarget), observed);
  tickBoss(f);
  assert.deepEqual(plain(f.state.aiBrains[f.state.boss.id].lastKnownTarget), observed);
  assert.equal(f.state.boss.pendingAttackId, null);
  assert.equal(f.state.projectiles.length, 0);
});

test("a legacy Pariah checkpoint without contact memory resumes without inventing a hidden observation", () => {
  const f = pariah();
  Object.assign(f.state.player, { x: 1900, cloaked: true, velocityX: 0 });
  f.state.mud.cloakShimmer = 0; f.state.mud.thermalVisibility = 0;
  const decoded = r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, "resume"), 0));
  assert.ok(decoded);
  f.state = r.restoreCheckpoint(pariah().state, decoded.checkpoint, "resume");
  f.state.paused = false;
  const x = f.state.boss.x;
  tickBoss(f);
  assert.equal(f.state.aiBrains[f.state.boss.id].lastKnownTarget, null);
  assert.equal(f.state.boss.pendingAttackId, null);
  assert.equal(f.state.boss.x, x);
});

test("the checkpoint still rejects a non-finite recorded Pariah observation", () => {
  const f = pariah(); tickBoss(f);
  const checkpoint = r.captureCheckpoint(f.state, "resume");
  checkpoint.aiBrains[f.state.boss.id].lastKnownTarget.x = NaN;
  assert.equal(r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(checkpoint, 0)), null);
});

test("the encounter's declared duel rule and an already-armed purge survive loss of contact", () => {
  const f = pariah();
  f.state.boss.health = f.state.boss.maxHealth * .5;
  f.state.playerUsedRangedWeapon = true;
  wall(f, 1680);
  tickBoss(f);
  const violation = f.state.honorEvents.find(event => event.id.includes("accept-final-duel"));
  assert.ok(violation);
  assert.equal(violation.value, -30);
  assert.equal(violation.kind, "violation");
  assert.equal(f.state.energyWeaponsLocked, true);
  f.state.playerUsedRangedWeapon = false;
  f.state.boss.health = f.state.boss.maxHealth * .17;
  tickBoss(f);
  const seconds = f.state.bossMechanics.purgeSeconds;
  assert.ok(seconds > 0);
  f.state.boss.alive = false; f.state.boss.health = 0;
  tickBoss(f, .1);
  assert.ok(f.state.bossMechanics.purgeSeconds < seconds);
  assert.equal(f.state.projectiles.length, 0);
});
