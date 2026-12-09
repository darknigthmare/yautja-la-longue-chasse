import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

// The production Canvas is the consumer: no substitute combat or path solver.
const sourceUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(sourceUrl, "utf8");
const built = await build({ stdin: {
  contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, makeEnemy, damageEnemy, updateHuntInsertionCompanions,
  hurtPlayer,
  attachHoundV147, updateHoundV147, houndPreyV147, resolveHoundMotionV147,
  captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint,
  restoreCheckpoint, resultFor, updateObjectiveFlow, emitEnemyFootprint, riteContextV77,
  updateCorpseDiscoveryV112, updateRegularEnemy, updateHuntRitesV77,
  startHuntRiteV77, stepHuntRiteV77, huntRiteMenuSnapshotV77 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { createAiBrain } from './systems/huntSystems';
import { ENEMY_TROPHY_GAMEPLAY_V18_ASSETS as testTrophies } from './enemyTrophyGameplayV18';
export const trophyEnemy = testTrophies.flatMap(entry => entry.enemyIds)
  .find(id => ecologyV8EnemyForId(id) || enemyV7ForId(id));
export const testPlan = () => ({ version: 1, method: 'ship', team: 'triad' });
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

function fixture(missionId = "jungle-vey") {
  const save = r.defaultSave("2026-12-05T00:00:00.000Z"), mission = r.MISSION_BY_ID[missionId];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 44, save.exploration, r.testPlan(), "culture-v18");
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.aiBrains = {}; state.noiseEvents = []; state.tracks = []; state.scentNodes = [];
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  state.elapsed = 1;
  Object.assign(state.player, { x: 450, y: state.world.floorY - state.player.height, facing: 1 });
  for (const [index, member] of state.insertion.companions.entries()) {
    Object.assign(member, { x: index ? 2000 : 500, y: state.world.floorY - member.height,
      order: "hold", attackCooldown: 0 });
  }
  return { save, mission, state, input: { pressed: new Set() } };
}

function prey(f, x = 570, health = 5, archetype = r.trophyEnemy, id = "culture-prey") {
  assert.ok(archetype, "the fixture uses a real roster animal with a trophy definition");
  const enemy = r.makeEnemy(id, archetype, f.mission.id, x, f.state.world.width, health, 18, 0, 1, 1);
  Object.assign(enemy, { x, y: f.state.world.floorY - 100, width: 40, height: 100,
    active: true, alive: true, health, maxHealth: health, waveActivationAt: null, scanned: true,
    pendingAttackId: "regular-melee", pendingAttackTargetId: "karhek" });
  f.state.enemies.push(enemy); f.state.aiBrains[enemy.id] = r.createAiBrain(enemy.id, enemy.kind);
  Object.assign(f.state.aiBrains[enemy.id], { mode: "engage", lostContactSeconds: 0 });
  return enemy;
}

function dog(f, x = 450) {
  r.attachHoundV147(f.state, { id: "culture-hound", name: "Piste", bond: 100,
    catalogueId: null, condition: "ready", appearance: null });
  f.state.houndFieldV147.x = x;
  return f.state.houndFieldV147;
}
function tickDog(f, ticks, order = null) {
  for (let i = 0; i < ticks; i += 1) {
    f.state.elapsed += .1;
    r.updateHoundV147(f.state, f.mission, f.input, .1, i === 0 ? order : null);
  }
}
function wall(f, x = 600, width = 20) {
  f.state.world.platforms = [{ id: "culture-wall", x, y: 0, width,
    height: f.state.world.floorY, collision: "solid" }];
}

test("a companion's real kill clears the group objective without taking personal merit, rites or trophy", () => {
  const f = fixture("ice-cryostalker"), enemy = prey(f);
  r.updateHuntInsertionCompanions(f.state, f.mission, .05);
  assert.equal(enemy.alive, false);
  assert.equal(f.state.supportKills, 1);
  assert.equal(f.state.kills, 0);
  assert.equal(f.state.honor, 0);
  assert.equal(f.state.regularTrophyDrops.length, 0);
  assert.equal(f.state.huntRites.corpses.length, 1, "the physical body remains present for witnesses");
  assert.equal(f.state.huntRites.corpses[0].claimedBy, "karhek");
  assert.equal(f.state.huntRites.completedEventIds.length, 0);
  assert.equal(f.state.honorEvents.length, 1);
  assert.match(f.state.honorEvents[0].label, /Ka’rhek a abattu/);
  assert.equal(f.state.honorEvents[0].value, 0);
  const objective = f.mission.objectives.find(entry => entry.kind === "hunt");
  assert.ok(objective);
  for (let i = 1; i < objective.targetCount; i += 1) {
    prey(f, 570, 5, r.trophyEnemy, `group-prey-${i}`);
    f.state.insertion.companions[0].attackCooldown = 0;
    r.updateHuntInsertionCompanions(f.state, f.mission, .05);
  }
  f.state.phase = "target";
  r.updateObjectiveFlow(f.state, f.mission, "hunter");
  assert.ok(f.state.completedObjectives.has(objective.id), "the group still completes its combat objective");
});

test("the actual fatal impact determines the author, not earlier player damage or later corpse callbacks", () => {
  for (const finisher of ["karhek", "player"]) {
    const f = fixture(), enemy = prey(f, 570, 20);
    r.damageEnemy(f.state, f.mission, enemy, 15, "melee", finisher === "player" ? "karhek" : "player");
    r.damageEnemy(f.state, f.mission, enemy, 5, "melee", finisher);
    const before = plain({ honor: f.state.honorEvents, drops: f.state.regularTrophyDrops, kills: f.state.kills });
    r.damageEnemy(f.state, f.mission, enemy, 999, "weapon", "player");
    assert.deepEqual(plain({ honor: f.state.honorEvents, drops: f.state.regularTrophyDrops, kills: f.state.kills }), before);
    assert.equal(f.state.kills, finisher === "player" ? 1 : 0);
    assert.equal(f.state.huntRites.corpses.length, 1);
    assert.equal(f.state.huntRites.corpses[0].claimedBy, finisher === "player" ? undefined : "karhek");
    assert.equal(f.state.regularTrophyDrops.length, finisher === "player" ? 1 : 0);
  }
});

test("named companion credit survives the production checkpoint codec and final report", () => {
  const f = fixture(); prey(f);
  r.updateHuntInsertionCompanions(f.state, f.mission, .05);
  const decoded = r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, "resume"), 0));
  assert.ok(decoded, "a zero-value factual event is a valid saved report");
  const resumed = r.restoreCheckpoint(fixture().state, decoded.checkpoint, "resume");
  const result = r.resultFor(resumed, f.mission, "hunter", "abandoned");
  assert.equal(result.kills, 0);
  assert.equal(result.trophyClaims.length, 0);
  assert.deepEqual(plain(result.honorEvents), plain(f.state.honorEvents));
  assert.equal(resumed.supportKills, 1);
  assert.equal(resumed.huntRites.corpses.length, 1);
  assert.equal(resumed.huntRites.corpses[0].claimedBy, "karhek");
});

test("another hunter's corpse remains discoverable while every appropriation command is refused", () => {
  const f = fixture(), enemy = prey(f);
  r.updateHuntInsertionCompanions(f.state, f.mission, .05);
  Object.assign(f.state.player, { x: enemy.x, y: f.state.world.floorY - f.state.player.height, grounded: true });
  const witness = prey(f, 690, 50, "rifle-soldier", "witness"); witness.facing = -1;
  r.updateCorpseDiscoveryV112(f.state);
  assert.ok(f.state.ecosystem.receipts.some(entry => entry.corpseId === enemy.id && entry.actorId === witness.id));
  const context = r.riteContextV77(f.state);
  const menu = r.huntRiteMenuSnapshotV77(f.state.huntRites, context.actor, enemy.id, true,
    { flayingToolOwned: true, acceptSpecimen: () => true, grounded: true });
  assert.ok(menu.canAnalyze); assert.ok(menu.claimLockedReason);
  assert.match(menu.label, /prise de Ka’rhek/);
  assert.equal(menu.canFlay, false); assert.equal(menu.canCarry, false); assert.equal(menu.canHang, false);
  assert.ok(menu.parts.every(part => !part.available));
  for (const action of ["mark", "flay", "hang", "carry", "erase", "harvest-hide", "harvest-bone", "harvest-tissue"]) {
    const attempt = r.startHuntRiteV77(f.state.huntRites, enemy.id, action, context, { confirmDishonor: true });
    assert.equal(attempt.accepted, false, action);
    assert.match(attempt.message, /Aucun partage/);
    assert.equal(attempt.state.operation, null);
  }
  const analysis = r.startHuntRiteV77(f.state.huntRites, enemy.id, "analyze", context);
  assert.equal(analysis.accepted, true);
  let state = analysis.state;
  for (let i = 0; i < 15; i += 1) state = r.stepHuntRiteV77(state, .1, context).state;
  assert.equal(state.corpses[0].analyzed, true);
  assert.equal(state.corpses[0].claimedBy, "karhek");
  assert.equal(state.specimensV112.length, 0);
});

test("the codec rejects invented ownership, unrecorded transfers and foreign trophy work; old personal bodies remain readable", () => {
  const f = fixture(); prey(f); r.updateHuntInsertionCompanions(f.state, f.mission, .05);
  for (const corrupt of [
    checkpoint => { checkpoint.enemies[0].riteClaimantV18 = "invented-hunter"; },
    checkpoint => { checkpoint.huntRites.corpses[0].claimedBy = ""; },
    checkpoint => { delete checkpoint.huntRites.corpses[0].claimedBy; },
    checkpoint => { checkpoint.huntRites.corpses[0].claimedBy = "saketh"; },
    checkpoint => { checkpoint.huntRites.corpses[0].marked = true; },
    checkpoint => { checkpoint.huntRites.specimensV112 = {}; },
  ]) {
    const checkpoint = r.captureCheckpoint(f.state, "resume"); corrupt(checkpoint);
    assert.equal(r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(checkpoint, 0)), null);
  }
  const old = fixture(), enemy = prey(old); r.damageEnemy(old.state, old.mission, enemy, 99, "melee");
  const checkpoint = r.captureCheckpoint(old.state, "resume");
  assert.equal(checkpoint.enemies[0].riteClaimantV18, undefined);
  assert.equal(checkpoint.huntRites.corpses[0].claimedBy, undefined);
  assert.ok(r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(checkpoint, 0)));
});

test("the live hound bite keeps its existing local credit while naming the hound as author", () => {
  const f = fixture(), enemy = prey(f, 500, 5); dog(f, 495);
  tickDog(f, 1, "attack");
  assert.equal(enemy.alive, false);
  assert.equal(f.state.kills, 1);
  assert.equal(f.state.honorEvents[0].value, 1);
  assert.equal(f.state.honorEvents[0].label, "Proie abattue par ton chien");
  assert.equal(f.state.regularTrophyDrops.length, 1);
});

test("a hound cannot designate or bite a hidden prey through a solid wall; open contact restores the hunt", () => {
  const f = fixture(), enemy = prey(f, 700, 60); dog(f); wall(f);
  tickDog(f, 80, "attack");
  assert.equal(enemy.health, 60);
  assert.ok(f.state.houndFieldV147.x < 600);
  f.state.world.platforms = [];
  tickDog(f, 100, "attack");
  assert.equal(enemy.alive, false);
});

test("recall obeys swept collision from both sides of a thin wall without teleporting the hound", () => {
  for (const side of [-1, 1]) {
    const f = fixture(); wall(f, 600, 2);
    dog(f, side < 0 ? 450 : 760);
    f.state.player.x = side < 0 ? 800 : 400;
    tickDog(f, 100, "recall");
    const x = f.state.houndFieldV147.x;
    assert.ok(side < 0 ? x <= 570.001 : x >= 631.999);
    assert.equal(f.state.houndFieldV147.ordersCompleted, 0, "an obstructed recall is not reported as completed");
  }
});

test("an attack already ordered stops after contact is lost and grants no fictitious completion", () => {
  const f = fixture(), enemy = prey(f, 700, 60); dog(f);
  tickDog(f, 1, "attack"); wall(f);
  tickDog(f, 60);
  assert.equal(enemy.health, 60);
  assert.equal(f.state.houndFieldV147.ordersCompleted, 0);
  assert.equal(f.state.houndFieldV147.orderDone, true);
});

test("driving prey respects the prey's own body against a structural wall", () => {
  const f = fixture(), enemy = prey(f, 620, 60); dog(f, 730); wall(f, 560);
  f.state.player.x = 200;
  tickDog(f, 100, "drive");
  assert.ok(enemy.x >= 579.999, "the prey cannot be pushed through the wall toward the hunter");
  assert.ok(enemy.x < 620, "the order still produces real movement before the obstacle");
  assert.equal(f.state.houndFieldV147.ordersCompleted, 0);
});

test("tracking follows a real retained footprint without locating a hidden animal or repeating the same find", () => {
  const f = fixture(), enemy = prey(f, 800, 60); dog(f, 460); wall(f);
  assert.equal(r.houndPreyV147(f.state, true).length, 0);
  f.state.tracks.push({ id: "left-track", sourceId: enemy.id, ownerId: enemy.id,
    x: 530, y: f.state.world.floorY, createdAtSeconds: .5, lifetimeSeconds: 30, intensity: 1 });
  const sensed = r.houndPreyV147(f.state, true);
  assert.equal(sensed.length, 1); assert.equal(sensed[0].x, 530);
  tickDog(f, 1, "track");
  assert.equal(f.state.houndMarkV147, null, "a trail does not create a moving marker on its unseen owner");
  assert.equal(f.state.houndFieldV147.ordersCompleted, 1);
  assert.ok(f.state.houndFieldV147.markedIds.includes("trail:left-track"));
  enemy.x += 200;
  tickDog(f, 10, "track");
  assert.equal(f.state.houndFieldV147.ordersCompleted, 1);
  assert.equal(f.state.houndMarkV147, null);
});

test("expired, elevated or unobserved tracks do not reveal a hidden prey", () => {
  for (const trace of [
    { x: 530, y: 624, createdAtSeconds: 0, lifetimeSeconds: .1 },
    { x: 530, y: 300, createdAtSeconds: 0, lifetimeSeconds: 30 },
    { x: 750, y: 624, createdAtSeconds: 0, lifetimeSeconds: 30 },
  ]) {
    const f = fixture(), enemy = prey(f, 800, 60); dog(f); wall(f);
    f.state.tracks.push({ id: "unusable-track", sourceId: enemy.id, ...trace });
    assert.equal(r.houndPreyV147(f.state, true).length, 0);
  }
});

test("a visibly marked prey loses its marker when it moves behind a wall", () => {
  const f = fixture(), enemy = prey(f, 530, 60); dog(f, 500);
  tickDog(f, 1, "track");
  assert.equal(f.state.houndMarkV147?.preyId, enemy.id);
  enemy.x = 800; wall(f);
  tickDog(f, 1);
  assert.equal(f.state.houndMarkV147, null);
});

test("the hound cannot complete a kill after the hunter's collapse, pause or mission end", () => {
  for (const stop of [state => { state.player.health = 0; }, state => { state.paused = true; },
    state => { state.phase = "dead"; }, state => { state.phase = "finished"; }]) {
    const f = fixture(), enemy = prey(f, 500, 5); dog(f, 495); stop(f.state);
    tickDog(f, 1, "attack");
    assert.equal(enemy.health, 5); assert.equal(f.state.honorEvents.length, 0);
  }
});

test("an emergency medicomp spends the real charge and restores survival without a moral penalty", () => {
  const f = fixture(), player = f.state.player;
  Object.assign(player, { health: 1, medicomps: 2, energy: 0, invulnerability: 0 });
  f.state.honor = 37;
  const phase = f.state.phase, damageTaken = f.state.damageTaken;
  r.hurtPlayer(f.state, 25, f.mission);
  assert.equal(f.state.secondWindUsed, true);
  assert.equal(player.medicomps, 1);
  assert.equal(player.health, player.maxHealth * .3);
  assert.equal(player.energy, player.maxEnergy * .2);
  assert.equal(player.invulnerability, 2);
  assert.equal(f.state.damageTaken, damageTaken + 25);
  assert.equal(f.state.phase, phase);
  assert.equal(f.state.honor, 37);
  const event = f.state.honorEvents.find(entry => entry.id === "second-wind");
  assert.equal(event?.value, 0);
  assert.equal(event?.kind, "objective");
  assert.match(event?.label, /Soin d’urgence/);
  r.hurtPlayer(f.state, 25, f.mission);
  assert.equal(player.medicomps, 1, "the existing invulnerability still prevents a duplicate use");
  assert.equal(f.state.honorEvents.filter(entry => entry.id === "second-wind").length, 1);
});
