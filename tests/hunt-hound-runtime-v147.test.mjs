import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import ts from "typescript";

// Exercise the real Canvas callbacks and snapshot readers. Only browser imports
// and rendering are excluded; no second implementation of combat is supplied.
const sourceUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(sourceUrl, "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let restartStatements;
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(ast) === "restart" &&
      node.initializer && ts.isArrowFunction(node.initializer) && ts.isBlock(node.initializer.body)) {
    const statements = [...node.initializer.body.statements];
    const afterReset = statements.findIndex(statement =>
      ts.isIfStatement(statement) && statement.expression.getText(ast) === "input.accessibility");
    assert.ok(afterReset > 0);
    restartStatements = statements.slice(0, afterReset).map(statement => statement.getText(ast)).join("\n");
  }
  ts.forEachChild(node, visit);
}
visit(ast);
assert.ok(restartStatements, "test the actual beginning of the retry callback");
const built = await build({
  stdin: {
    contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, makeEnemy, damageEnemy, attachHoundV147, updateHoundV147,
  captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint,
  restoreCheckpoint, resultFor };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export * from './systems/huntingHoundsV147';
export const testPlan = () => ({ version: 1, method: 'ship', team: 'solo' });
export const decodeHoundJSON = serialized => deserializeActiveHuntCheckpoint(JSON.parse(serialized));
export function restartGameForTest(game, mission, save, frozenHound) {
  const hardcoreHunt = false, loadout = save.loadout, inventory = save.inventory;
  const difficulty = 'hunter', appearance = save.appearance, reducedGore = false, screenShake = false;
  const ecologyRunSeed = 44;
  // Supply the current callback's frozen owners explicitly. This scenario is
  // a normal solo hunt without a boarding, capture, trauma or supply lease;
  // browser audio is outside this CPU fixture. The callback and every hound
  // state/retry assertion below remain the production implementation.
  const frozenReserveCaptureV2 = undefined, frozenPreyContinuityV1 = undefined;
  const frozenBoardingCaptivesV10 = undefined, frozenPlayerRecoverySpeedV1 = 1;
  const frozenSupportSortieV2 = undefined, frozenFieldSupplyFlightV3 = undefined;
  const frozenBiomaskFlightV2 = game.biomaskFlightV2 === undefined ? undefined : structuredClone(game.biomaskFlightV2);
  const frozenPlayerInjuryModeV1 = 'standard', frozenPlayerTraumaEnabledV1 = false;
  const frozenNativeBoardingV13 = false, frozenMimicryClipIdsV275 = [], frozenMimicryProfileV276 = null;
  const stopMimicryPreviewV277 = () => undefined, makeMimicryAudioV275 = () => ({ dispose() {} });
  let mimicryAudioV275 = makeMimicryAudioV275(), nativeDecisionNotifiedV13 = false;
  const attachNativeBoardingPersistenceV13 = () => undefined;
  const companionDeathCallbacksRefV4 = { current: { write: () => true } };
  const assets = createEmptyHunterAssetBank();
  ${restartStatements}
  return game;
}
`,
    resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
    sourcefile: fileURLToPath(sourceUrl), loader: "tsx",
  },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const compiled = { exports: {} };
runInNewContext(built.outputFiles[0].text, {
  module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] }, structuredClone,
});
const api = compiled.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const save = api.defaultSave("2026-12-05T00:00:00.000Z");
  const mission = api.MISSION_BY_ID["jungle-vey"];
  const state = api.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 44, save.exploration, api.testPlan(), "hound-runtime");
  state.enemies = []; state.aiBrains = {}; state.noiseEvents = []; state.tracks = []; state.scentNodes = [];
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const roster = api.recruitHoundV147(api.emptyHuntingHoundsV147(),
    { id: "brume", name: "Brume", catalogueId: "original-companion-01" }).state;
  const hound = { ...roster.hounds[0], bond: 100 };
  api.attachHoundV147(state, hound);
  state.elapsed = 1;
  return { save, mission, state, hound, input: { pressed: new Set() } };
}

function prey(f, health = 8, id = "hound-prey") {
  const x = f.state.player.x + f.state.player.width / 2 + 10;
  const enemy = api.makeEnemy(id, "hell-hound-stalker", f.mission.id, x, f.state.world.width, 100, 18, 0, 1, 1);
  Object.assign(enemy, { x, y: f.state.world.floorY - 60, width: 40, height: 60,
    active: true, alive: true, health, maxHealth: 100, scanned: true, damage: 10,
    waveActivationAt: null, knockbackRestY: f.state.world.floorY - 60 });
  f.state.enemies.push(enemy);
  f.state.houndFieldV147.x = x + enemy.width / 2;
  return enemy;
}

function tick(f, order = null) {
  f.state.elapsed += 0.1;
  api.updateHoundV147(f.state, f.mission, f.input, 0.1, order);
}

function checkpointOf(state, mode = "resume") {
  const checkpoint = api.captureCheckpoint(state, mode);
  const json = JSON.stringify(api.serializeActiveHuntCheckpoint(checkpoint, state.nextCheckpointIndex));
  const decoded = api.decodeHoundJSON(json);
  assert.ok(decoded, "the real checksummed archive must load");
  return decoded.checkpoint;
}

test("the Canvas attributes a lethal bite to the hound once and preserves it in its mission report", () => {
  const f = fixture(), enemy = prey(f);
  tick(f, "attack");
  assert.equal(enemy.alive, false);
  assert.equal(f.state.kills, 1);
  const event = f.state.honorEvents.find(entry => entry.id === `kill-${enemy.id}`);
  assert.deepEqual(plain(event), { id: `kill-${enemy.id}`, label: "Proie abattue par ton chien", value: 1, kind: "honorable-kill" });
  const dropCount = f.state.regularTrophyDrops.length;
  tick(f); tick(f);
  api.damageEnemy(f.state, f.mission, enemy, 100, "weapon");
  assert.equal(f.state.kills, 1);
  assert.equal(f.state.honorEvents.filter(entry => entry.id === event.id).length, 1);
  assert.equal(f.state.regularTrophyDrops.length, dropCount);
  assert.equal(f.state.houndFieldV147.ordersCompleted, 1);
  const report = api.resultFor(f.state, f.mission, "hunter", "abandoned");
  assert.deepEqual(plain(report.honorEvents.find(entry => entry.id === event.id)), plain(event));
  assert.equal(report.houndV147.ordersCompleted, 1);
  const resumed = api.restoreCheckpoint(fixture().state, checkpointOf(f.state), "resume");
  assert.deepEqual(plain(resumed.honorEvents.find(entry => entry.id === event.id)), plain(event));
});

test("real melee and projectile kills retain their values and bites retain their previous tissue damage", () => {
  const cases = [["melee", 3, "Mise à mort rapprochée"], ["weapon", 1, "Proie neutralisée"], ["hound", 1, "Proie abattue par ton chien"]];
  const integrityLoss = {};
  for (const [source, value, label] of cases) {
    const f = fixture(), enemy = prey(f);
    api.damageEnemy(f.state, f.mission, enemy, 12, source);
    const event = f.state.honorEvents.find(entry => entry.id === `kill-${enemy.id}`);
    assert.equal(event.value, value); assert.equal(event.label, label);
    assert.equal(event.kind, "honorable-kill");
    integrityLoss[source] = enemy.riteIntegrityLossV112;
  }
  assert.equal(integrityLoss.hound, integrityLoss.weapon);
  assert.ok(integrityLoss.melee < integrityLoss.weapon);
});

test("a nonlethal bite does not take credit for the hunter's subsequent finishing blow", () => {
  const f = fixture(), enemy = prey(f, 80);
  tick(f, "attack");
  assert.equal(enemy.health, 68);
  assert.equal(f.state.kills, 0);
  api.damageEnemy(f.state, f.mission, enemy, 68, "melee");
  tick(f);
  const event = f.state.honorEvents.find(entry => entry.id === `kill-${enemy.id}`);
  assert.equal(event.label, "Mise à mort rapprochée");
  assert.equal(event.value, 3);
  assert.equal(f.state.honorEvents.filter(entry => entry.id === event.id).length, 1);
  assert.equal(f.state.kills, 1);
});

test("the hound neither attacks the main target nor an out-of-reach prey", () => {
  const f = fixture(), enemy = prey(f, 80);
  enemy.y = f.state.world.floorY - enemy.height - 70;
  f.state.boss.active = true; f.state.boss.alive = true;
  f.state.enemies.push(f.state.boss);
  const bossHealth = f.state.boss.health;
  tick(f, "attack");
  assert.match(f.state.message, /aucune proie au sol/);
  assert.equal(enemy.health, 80); assert.equal(f.state.boss.health, bossHealth);
  assert.equal(f.state.kills, 0);
});

test("a genuine order and cooldown survive a cold resume without being issued or rewarded twice", () => {
  const f = fixture(), enemy = prey(f, 80);
  tick(f, "attack");
  const expected = plain(f.state.houndFieldV147);
  assert.ok(expected.biteCooldown > 0);
  assert.equal(expected.order, "attack");
  const restored = api.restoreCheckpoint(fixture().state, checkpointOf(f.state), "resume");
  assert.deepEqual(plain(restored.houndFieldV147), expected);
  assert.equal(restored.paused, true);
  f.state = restored;
  tick(f);
  assert.deepEqual(plain(f.state.houndFieldV147), expected, "the restored pause freezes the order and cooldown");
  f.state.paused = false;
  tick(f);
  assert.equal(f.state.enemies.find(entry => entry.id === enemy.id).health, 68);
  assert.equal(f.state.houndFieldV147.ordersCompleted, 0);
  assert.ok(f.state.houndFieldV147.biteCooldown < expected.biteCooldown);
});

for (const injury of ["wounded", "dead"]) {
  test(`retry of an earlier checkpoint preserves the hound's ${injury} condition, including after reload`, () => {
    const f = fixture(); prey(f, 80);
    tick(f, "attack");
    const retry = checkpointOf(f.state, "retry");
    f.state.houndFieldV147 = api.damageHoundFieldV147(f.state.houndFieldV147,
      injury === "dead" ? 1000 : f.state.houndFieldV147.maxHealth * 0.7);
    const health = f.state.houndFieldV147.health;
    // Reload the current state first, then retry its separately saved earlier relay.
    f.state = api.restoreCheckpoint(fixture().state, checkpointOf(f.state), "resume");
    f.state = api.restoreCheckpoint(f.state, retry, "retry");
    assert.equal(f.state.houndFieldV147.health, health);
    assert.equal(f.state.houndFieldV147.dead, injury === "dead");
    assert.equal(f.state.houndFieldV147.order, "recall");
    assert.equal(f.state.houndFieldV147.targetId, null);
    assert.equal(f.state.houndFieldV147.ordersCompleted, retry.houndFieldV147.ordersCompleted);
    const before = f.state.enemies[0].health;
    tick(f, "attack");
    assert.equal(f.state.enemies[0].health, before);
    const report = api.resultFor(f.state, f.mission, "hunter", "abandoned");
    assert.equal(report.houndV147.died, injury === "dead");
    if (injury === "wounded") assert.equal(report.houndV147.wounded, true);
  });
}

for (const injury of ["healthy", "wounded", "dead"]) {
  test(`the real retry callback keeps the ${injury} hound before the first relay`, () => {
    const f = fixture();
    f.state.lastCheckpoint = null;
    if (injury !== "healthy") f.state.houndFieldV147 = api.damageHoundFieldV147(f.state.houndFieldV147,
      injury === "dead" ? 1000 : f.state.houndFieldV147.maxHealth * 0.7);
    const health = f.state.houndFieldV147.health;
    f.state = api.restartGameForTest(f.state, f.mission, f.save, f.hound);
    assert.ok(f.state.houndFieldV147, "restarting from insertion cannot remove the joined animal");
    assert.equal(f.state.houndFieldV147.houndId, f.hound.id);
    assert.equal(f.state.houndV147.name, f.hound.name);
    assert.equal(f.state.houndFieldV147.health, health);
    assert.equal(f.state.houndFieldV147.dead, injury === "dead");
    assert.equal(f.state.houndFieldV147.wounded, injury === "wounded");
    assert.equal(f.state.houndFieldV147.order, "recall");
    assert.equal(f.state.houndFieldV147.ordersCompleted, 0);
  });
}

test("a missing historical field remains compatible but invalid or future hound data cannot revive it", () => {
  const f = fixture(), checkpoint = api.captureCheckpoint(f.state, "resume");
  const historical = { ...checkpoint }; delete historical.houndFieldV147;
  assert.ok(api.deserializeActiveHuntCheckpoint(api.serializeActiveHuntCheckpoint(historical, 0)));
  const oldRestored = api.restoreCheckpoint(f.state, historical, "resume");
  assert.equal(oldRestored.houndFieldV147.houndId, f.hound.id);
  for (const patch of [{ version: 999 }, { health: 0, dead: false }, { houndId: "" }]) {
    const bad = { ...checkpoint, houndFieldV147: { ...checkpoint.houndFieldV147, ...patch } };
    assert.equal(api.deserializeActiveHuntCheckpoint(api.serializeActiveHuntCheckpoint(bad, 0)), null);
  }
  const foreign = { ...checkpoint, houndFieldV147: { ...checkpoint.houndFieldV147, houndId: "another-hound" } };
  const rejected = api.restoreCheckpoint(f.state, foreign, "resume");
  assert.match(rejected.message, /reprise refusée/);
  assert.equal(rejected.houndFieldV147, f.state.houndFieldV147);
});

test("a supported low-health archive cannot bypass the wounded hound's recall restriction", () => {
  const f = fixture();
  const serialized = api.snapshotHoundFieldV147({ ...f.state.houndFieldV147,
    health: 1, wounded: false, order: "attack", targetId: "prey", orderDone: false });
  const restored = api.restoreHoundFieldV147(serialized);
  assert.equal(restored.wounded, true);
  assert.equal(restored.order, "recall");
  assert.equal(restored.orderDone, true);
  assert.equal(restored.targetId, null);
  assert.equal(api.issueHoundOrderV147(restored, "attack", 100, "prey").reason, "wounded");
});
