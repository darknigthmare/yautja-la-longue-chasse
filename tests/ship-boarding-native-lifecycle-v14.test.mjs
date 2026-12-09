import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// Exercise the real Canvas fixed step, native projectiles and archive decoder.
const canvasUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(canvasUrl, "utf8");
const built = await build({
  stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
    export { makeGameState, stepGame, captureCheckpoint, persistencePayloadFor,
      deserializeActiveHuntCheckpoint, restoreCheckpoint, beginBoardingDecisionV13,
      attachBoardingNativeHuntLifecycleV14, checkpointBoardingNativeHuntV14,
      retryBoardingNativeCheckpointV13 };
    export { defaultSave } from "./save";
    export { MISSION_BY_ID } from "./data";
    export { createShipBoardingV1 } from "./systems/shipBoardingV1";
    export const json = text => JSON.parse(text);
  `, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
    sourcefile: fileURLToPath(canvasUrl), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, {
  module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] },
});
const r = mod.exports;
const plain = value => r.json(JSON.stringify(value));
const save = r.defaultSave("2026-12-08T10:00:00.000Z");
const ship = r.createShipBoardingV1({ direction: "attack", shipClassId: "barge-ecorcheuse", seed: 5, approach: "stealth" });
assert.equal(ship.errors.length, 0);

function make({ crew = false, native = true } = {}) {
  const state = r.makeGameState(ship.mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, ship.encounterRun, save.exploration,
    crew ? plain({ version: 1, method: "ship", team: "triad", memberIds: ["karhek", "saketh"] }) : undefined,
    "boarding-v6:voyage-v159-4:v14-test-barge", undefined, ship.level, undefined, ship.captivesV10);
  state.nativeBoardingV13 = native;
  for (const enemy of state.enemies) { enemy.active = false; enemy.waveActivationAt = null; }
  state.player.invulnerability = 0;
  state.projectiles = [];
  return state;
}
function input(held = []) {
  return { keyboardHeld: new Set(held), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: false,
    gamepadDialogActions: [], pointerScreen: null };
}
function tick(state, controls = input(), count = 1, ordinaryFinished = []) {
  for (let frame = 0; frame < count; frame++) r.stepGame(state, ship.mission, save.loadout, save.inventory,
    save.appearance, "hunter", controls, 1 / 60, result => ordinaryFinished.push(result));
  return ordinaryFinished;
}
function own(state, { accepted = true, writes = [], finished = [] } = {}) {
  const owner = { accepted, writes, finished };
  assert.equal(r.attachBoardingNativeHuntLifecycleV14(state, payload => {
    writes.push(payload);
    return typeof owner.accepted === "function" ? owner.accepted(payload) : owner.accepted;
  }, report => finished.push(report)), true);
  return owner;
}
function shootAtPlayer(state, damage) {
  const shot = { id: state.nextProjectileId++, x: state.player.x + state.player.width / 2,
    y: state.player.y + state.player.height / 2, velocityX: 0, velocityY: 0, radius: 5,
    damage, hostile: true, color: "#ffffff", life: 3, source: "enemy", weaponId: null,
    coverGraceSeconds: 0 };
  state.projectiles.push(shot);
  return shot;
}
function addFlight(state) {
  const shot = { id: state.nextProjectileId++, x: 1200, y: state.world.floorY - 80,
    velocityX: 150, velocityY: 0, radius: 5, damage: 9, hostile: true,
    color: "#ffffff", life: 3, source: "enemy", weaponId: null, coverGraceSeconds: 0 };
  state.projectiles.push(shot);
  return shot;
}

test("V14 the first owned checkpoint precedes the first movement and contains no invented result", () => {
  const state = make();
  state.lastCheckpoint = r.captureCheckpoint(state);
  const x = state.player.x, owner = own(state);
  tick(state, input(["right"]));
  assert.ok(owner.writes.length >= 1);
  const initial = owner.writes[0];
  assert.equal(initial.elapsed, 0);
  assert.equal(initial.snapshot.checkpoint.elapsed, 0);
  assert.equal(initial.snapshot.checkpoint.player.x, x);
  assert.equal(initial.snapshot.checkpoint.boardingReturnV13, undefined);
  assert.equal(initial.retryCheckpoint, null, "a route encounter cannot restore a retry relay");
  assert.equal(Object.hasOwn(initial, "result"), false);
  assert.equal(Object.hasOwn(initial, "baseResult"), false);
  assert.equal(owner.finished.length, 0);
  assert.ok(state.elapsed > 0);
  assert.ok(state.player.x > x);
});

test("V14 an initial refusal freezes insertion until an explicit retry and manual resume", () => {
  const state = make({ crew: true }), owner = own(state, { accepted: false });
  const player = state.player, enemies = state.enemies, companions = state.insertion.companions;
  const before = JSON.stringify({ player, enemies, companions });
  tick(state, input(["right"]), 30);
  assert.equal(owner.writes.length, 1, "a refused first receipt is not retried on each animation frame");
  assert.equal(state.elapsed, 0);
  assert.equal(state.paused, true);
  assert.equal(state.boardingCheckpointBlockedV13, true);
  assert.equal(JSON.stringify({ player, enemies, companions }), before);
  owner.accepted = true;
  assert.equal(r.retryBoardingNativeCheckpointV13(state), true);
  assert.equal(owner.writes.length, 2);
  assert.equal(state.boardingCheckpointBlockedV13, false);
  assert.equal(state.paused, true);
  assert.equal(state.player, player); assert.equal(state.enemies, enemies);
  assert.equal(state.insertion.companions, companions);
  tick(state, input(["right"]), 10);
  assert.equal(state.elapsed, 0);
  const resume = input(); resume.pressed.add("pause"); tick(state, resume);
  assert.equal(state.paused, false);
  tick(state, input(["right"]), 10);
  assert.ok(state.elapsed > 0);
});

test("V14 a real projectile wound saves immediately and refusal keeps the wounded actors frozen", () => {
  const state = make({ crew: true }), owner = own(state);
  assert.equal(r.checkpointBoardingNativeHuntV14(state, true), true);
  owner.accepted = false;
  const player = state.player, brains = state.aiBrains, captive = state.boardingCaptivesV10[0];
  const health = player.health;
  shootAtPlayer(state, 17);
  const flight = addFlight(state);
  tick(state);
  assert.equal(player.health, health - 17);
  assert.equal(owner.writes.at(-1).snapshot.checkpoint.player.health, player.health);
  assert.equal(state.boardingCheckpointBlockedV13, true);
  assert.equal(state.paused, true);
  const elapsed = state.elapsed, life = flight.life, x = flight.x;
  const forcedResume = input(["right"]); forcedResume.pressed.add("pause");
  tick(state, forcedResume, 40);
  assert.equal(state.elapsed, elapsed); assert.equal(flight.life, life); assert.equal(flight.x, x);
  owner.accepted = true;
  assert.equal(r.retryBoardingNativeCheckpointV13(state), true);
  assert.equal(state.player, player); assert.equal(state.aiBrains, brains);
  assert.equal(state.boardingCaptivesV10[0], captive);
  assert.equal(player.health, health - 17);
  assert.equal(state.projectiles[0], flight);
  assert.equal(state.paused, true);
});

test("V14 a thrown storage write has the same frozen retry contract as an explicit refusal", () => {
  const state = make(), owner = own(state, { accepted: () => { throw new Error("quota"); } });
  assert.equal(r.checkpointBoardingNativeHuntV14(state, true), false);
  assert.equal(state.boardingCheckpointBlockedV13, true);
  assert.equal(state.paused, true);
  owner.accepted = true;
  assert.equal(r.retryBoardingNativeCheckpointV13(state), true);
  assert.equal(state.elapsed, 0);
});

test("V14 native combat resumes the same wounded crew, projectiles, positions and AI state", () => {
  const state = make({ crew: true }), owner = own(state);
  const guard = state.enemies[0];
  Object.assign(guard, { active: true, x: state.player.x + 450, y: state.world.floorY - guard.height,
    patrolLeft: state.player.x + 300, patrolRight: state.player.x + 700, facing: -1 });
  const guardX = guard.x;
  tick(state, input(["right"]), 12);
  assert.notEqual(guard.x, guardX, "the production enemy AI actually ran before suspension");
  state.insertion.companions[0].health -= 19;
  state.boardingCaptivesV10[0].health -= 11;
  shootAtPlayer(state, 13); addFlight(state); tick(state);
  state.paused = true;
  assert.equal(r.checkpointBoardingNativeHuntV14(state, true), true);
  const payload = owner.writes.at(-1);
  assert.equal(payload.snapshot.checkpoint.boardingReturnV13, undefined);
  const decoded = r.deserializeActiveHuntCheckpoint(payload.snapshot, ship.level);
  assert.ok(decoded, "the production decoder accepts the outbound native snapshot");
  const restored = r.restoreCheckpoint(make({ crew: true }), decoded.checkpoint, "resume");
  assert.equal(restored.paused, true);
  assert.equal(restored.elapsed, state.elapsed);
  assert.equal(restored.player.x, state.player.x);
  assert.equal(restored.player.y, state.player.y);
  assert.equal(restored.player.health, state.player.health);
  assert.deepEqual(plain(restored.projectiles), plain(state.projectiles));
  assert.deepEqual(plain(restored.enemies), plain(state.enemies));
  assert.deepEqual(plain(restored.aiBrains), plain(state.aiBrains));
  assert.deepEqual(plain(restored.insertion.companions), plain(state.insertion.companions));
  assert.deepEqual(plain(restored.boardingCaptivesV10), plain(state.boardingCaptivesV10));
  assert.equal(restored.boardingReturnV13, undefined);
});

test("V14 quiet movement receives a periodic checkpoint without a combat or decision event", () => {
  const state = make(), owner = own(state);
  assert.equal(r.checkpointBoardingNativeHuntV14(state, true), true);
  tick(state, input(), 905);
  assert.ok(owner.writes.some(payload => payload.elapsed >= 15), "fifteen live seconds trigger a checkpoint");
  assert.equal(state.boardingReturnV13, undefined);
  assert.equal(owner.finished.length, 0);
});

test("V14 native weapon use persists the projectile and its consumed resource on that fixed step", () => {
  const state = make(), owner = own(state);
  assert.equal(r.checkpointBoardingNativeHuntV14(state, true), true);
  const energy = state.player.energy;
  const controls = input(); controls.pressed.add("weapon"); tick(state, controls);
  assert.ok(state.projectiles.some(shot => !shot.hostile && shot.weaponId === "plasma-caster"));
  assert.ok(state.player.energy < energy);
  const saved = owner.writes.at(-1).snapshot.checkpoint;
  assert.equal(saved.player.energy, state.player.energy);
  assert.ok(saved.projectiles.some(shot => !shot.hostile && shot.weaponId === "plasma-caster"));
});

test("V14 Second Wind remains real; only the subsequent final death reports once and stops checkpoints", () => {
  const state = make(), owner = own(state);
  const charges = state.player.medicomps;
  assert.ok(charges > 0);
  shootAtPlayer(state, 10_000); tick(state);
  assert.equal(state.secondWindUsed, true);
  assert.equal(state.player.medicomps, charges - 1);
  assert.ok(state.player.health > 0);
  assert.notEqual(state.phase, "dead");
  assert.equal(owner.finished.length, 0);
  assert.equal(owner.writes.at(-1).snapshot.checkpoint.player.medicomps, charges - 1);
  state.player.invulnerability = 0;
  shootAtPlayer(state, 10_000);
  const writes = owner.writes.length, ordinaryFinished = tick(state);
  assert.equal(state.phase, "dead");
  assert.equal(state.paused, true);
  assert.equal(state.player.health, 0);
  assert.equal(owner.finished.length, 1);
  assert.equal(owner.finished[0].outcome, "failed");
  assert.equal(state.failureReported, true);
  assert.equal(ordinaryFinished.length, 0, "the route owner receives the terminal report directly");
  assert.equal(owner.writes.length, writes, "the last living receipt is not recreated after terminal settlement");
  tick(state, input(["right"]), 20);
  assert.equal(owner.finished.length, 1);
  assert.equal(owner.writes.length, writes);
  assert.equal(r.persistencePayloadFor(state), null);
  assert.equal(r.retryBoardingNativeCheckpointV13(state), false);
});

test("V14 entering the real native decision leaves the outbound callback and keeps the original bodies", () => {
  const state = make({ crew: true }), owner = own(state);
  assert.equal(r.checkpointBoardingNativeHuntV14(state, true), true);
  const player = state.player, crew = state.insertion.companions, writes = owner.writes.length;
  assert.equal(r.beginBoardingDecisionV13(state, "abandoned"), true);
  tick(state, input(["right"]), 20);
  assert.equal(owner.writes.length, writes);
  assert.equal(owner.finished.length, 0);
  assert.equal(state.boardingReturnV13.phase, "decision");
  assert.equal(state.player, player); assert.equal(state.insertion.companions, crew);
  assert.equal(state.dropShip, null);
});

test("V14 ownership is opt-in and does not change legacy native or planetary retry persistence", () => {
  const legacy = make();
  legacy.lastCheckpoint = r.captureCheckpoint(legacy);
  assert.ok(r.persistencePayloadFor(legacy).retryCheckpoint);
  legacy.player.medicomps = 0;
  shootAtPlayer(legacy, 10_000);
  assert.equal(tick(legacy).length, 0, "an unowned V13 host still waits for its ordinary failure report");
  assert.equal(legacy.phase, "dead");
  assert.equal(legacy.failureReported, false);
  const mission = r.MISSION_BY_ID["jungle-vey"];
  const planetary = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 1, save.exploration);
  planetary.nativeBoardingV13 = true;
  let calls = 0;
  assert.equal(r.attachBoardingNativeHuntLifecycleV14(planetary, () => { calls++; return true; }, () => calls++), false);
  planetary.lastCheckpoint = r.captureCheckpoint(planetary);
  assert.ok(r.persistencePayloadFor(planetary).retryCheckpoint);
  assert.equal(r.checkpointBoardingNativeHuntV14(planetary, true), false);
  assert.equal(calls, 0);
});
