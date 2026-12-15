import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// Invoke the actual Canvas fixed-step and native actors, not a second retreat model.
const canvasUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(canvasUrl, "utf8");
const built = await build({
  stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
    export { makeGameState, stepGame, beginBoardingDecisionV13, beginBoardingReturnV13,
      boardingDecisionReportV13, stepBoardingNativeReturnV13, commandHuntCompanion,
      captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint,
      persistencePayloadFor, restoreCheckpoint, updateProjectiles, finishTrophyExtraction,
      retryBoardingNativeCheckpointV13, currentObjective };
    export { projectBoardingNativeEscapeV13, commandBoardingNativePassengersV13,
      boardingNativeAtHatchV13 } from "./systems/shipBoardingNativeSessionV13";
    export { defaultSave } from "./save";
    export { createShipBoardingV1, shipBoardingOutcomeV1 } from "./systems/shipBoardingV1";
    export { prepareBoardingReturnV2, prepareBoardingEscapeV2, boardingEscapeDockedV2 } from "./systems/shipBoardingResolutionV2";
    export const setNativeCheckpoint = (state, callback) => boardingNativePersistenceV13.set(state, callback);
    export const parseTestJson = text => JSON.parse(text);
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
const save = r.defaultSave("2026-12-08T10:00:00.000Z");
const ship = r.createShipBoardingV1({ direction: "attack", shipClassId: "barge-ecorcheuse", seed: 5, approach: "stealth" });
assert.equal(ship.errors.length, 0);
assert.equal(ship.captivesV10.length, 1);

function make({ crew = false, quiet = true } = {}) {
  const state = r.makeGameState(ship.mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, ship.encounterRun, save.exploration,
    crew ? r.parseTestJson('{"version":1,"method":"ship","team":"triad","memberIds":["karhek","saketh"]}') : undefined,
    crew ? "boarding-v6:voyage-v159-4:browser-qa-barge" : undefined,
    undefined, ship.level, undefined, ship.captivesV10);
  state.nativeBoardingV13 = true;
  if (quiet) for (const enemy of state.enemies) enemy.active = false;
  state.player.invulnerability = 0;
  state.projectiles = [];
  return state;
}
function input(held = []) {
  return { keyboardHeld: new Set(held), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: false,
    gamepadDialogActions: [], pointerScreen: null };
}
function tick(state, controls = input(), count = 1, finished = []) {
  for (let frame = 0; frame < count; frame++) r.stepGame(state, ship.mission, save.loadout, save.inventory,
    save.appearance, "hunter", controls, 1 / 60, result => finished.push(result));
  return finished;
}
function plan(state, decision = "withdraw") {
  const report = r.boardingDecisionReportV13(state, ship.mission, "hunter");
  const base = r.shipBoardingOutcomeV1(report, "attack");
  const args = [ship.briefing.decks, 5, "stealth", base.hostileAlertsV2 ?? 0, base.exitVitalsV2,
    base.survivingHostilesV3 ?? [], base.exitPositionV3, 100, report.boardingWorldHazardsV5,
    report.boardingHazardElapsedV5, base.boardingCrewWitnessV6, report.boardingWorldGeometryV7,
    base.boardingCaptivesWitnessV10];
  return decision === "sabotage"
    ? r.prepareBoardingEscapeV2(args[0], args[1], "overload", ...args.slice(2))
    : r.prepareBoardingReturnV2(...args);
}
function start(state, decision = "withdraw") {
  const success = decision !== "withdraw";
  if (success) {
    state.boss.health = 0; state.boss.alive = false;
    state.phase = "trophy";
    r.finishTrophyExtraction(state, ship.mission);
    state.trophyVictory = null;
  }
  assert.equal(r.beginBoardingDecisionV13(state, success ? "success" : "abandoned"), true);
  assert.equal(r.beginBoardingReturnV13(state, { id: 1, decision, initial: plan(state, decision) }), true);
  return state.boardingReturnV13.escape;
}
function atPlayer(state, actor, offset = 0) {
  Object.assign(actor, { x: state.player.x + offset, y: state.world.floorY - actor.height,
    velocityX: 0, velocityY: 0, grounded: true });
  if ("climbing" in actor) actor.climbing = false;
}
function wounded(actor) {
  actor.health = 0; actor.status = "downed"; actor.velocityX = 0;
}

test("V13 decision and return keep the same native actors, brain map and projectile in flight", () => {
  const state = make({ crew: true });
  const world = state.world, player = state.player, enemies = state.enemies, brains = state.aiBrains;
  const companions = state.insertion.companions, captive = state.boardingCaptivesV10[0];
  atPlayer(state, captive, 150);
  for (const [index, member] of companions.entries()) {
    atPlayer(state, member, -100 + index * 30); member.order = "hold";
  }
  const shot = { id: state.nextProjectileId++, x: captive.x - 30, y: captive.y + 40,
    velocityX: 600, velocityY: 0, radius: 5, damage: 17, hostile: true,
    color: "#ffffff", life: 3, source: "enemy", weaponId: null, coverGraceSeconds: 0 };
  state.projectiles.push(shot);
  assert.equal(r.beginBoardingDecisionV13(state, "abandoned"), true);
  const elapsed = state.elapsed;
  tick(state, input(["right"]), 20);
  assert.equal(state.elapsed, elapsed);
  assert.equal(shot.life, 3);
  assert.equal(state.phase, "extraction");
  assert.equal(r.beginBoardingReturnV13(state, { id: 1, decision: "withdraw", initial: plan(state) }), true);
  assert.equal(state.world, world); assert.equal(state.player, player);
  assert.equal(state.enemies, enemies); assert.equal(state.aiBrains, brains);
  assert.equal(state.insertion.companions, companions); assert.equal(state.boardingCaptivesV10[0], captive);
  assert.equal(state.projectiles[0], shot);
  tick(state, input(), 15);
  assert.equal(captive.health, 43);
  assert.equal(state.projectiles.length, 0);
  assert.equal(state.phase, "extraction");
});

test("V13 the decision preview never settles honor or extraction", () => {
  const state = make();
  state.boss.health = 0; state.boss.alive = false; state.phase = "trophy";
  r.finishTrophyExtraction(state, ship.mission); state.trophyVictory = null;
  r.beginBoardingDecisionV13(state, "success");
  const before = JSON.stringify({ honor: state.honor, events: state.honorEvents, objectives: [...state.completedObjectives] });
  r.boardingDecisionReportV13(state, ship.mission, "hunter");
  r.boardingDecisionReportV13(state, ship.mission, "hunter");
  assert.equal(JSON.stringify({ honor: state.honor, events: state.honorEvents, objectives: [...state.completedObjectives] }), before);
  assert.equal(state.dropShip, null);
  assert.equal(state.boardingReturnV13.escape, null);
});

test("V13 the original weapon control still fires the native plasma caster during return", () => {
  const state = make(); start(state);
  const energy = state.player.energy;
  const controls = input(); controls.pressed.add("weapon");
  tick(state, controls);
  assert.ok(state.projectiles.some(projectile => !projectile.hostile && projectile.weaponId === "plasma-caster"));
  assert.ok(state.player.energy < energy);
  assert.ok(state.player.weaponCooldown > 0);
  const objective = r.currentObjective(state, ship.mission);
  assert.match(objective.title, /sas d'amarrage d'origine/);
  assert.doesNotMatch(objective.detail, /balise|stationnaire|à l’est/);
});

test("V13 a refused start leaves the decision and original bodies intact", () => {
  const state = make({ crew: true });
  r.beginBoardingDecisionV13(state, "abandoned");
  const session = state.boardingReturnV13, player = state.player, before = JSON.stringify(state.player);
  let observed;
  r.setNativeCheckpoint(state, () => { observed = r.persistencePayloadFor(state); return false; });
  assert.equal(r.beginBoardingReturnV13(state, { id: 1, decision: "withdraw", initial: plan(state) }), false);
  assert.ok(observed);
  assert.equal(state.boardingReturnV13, session);
  assert.equal(state.player, player); assert.equal(JSON.stringify(player), before);
  assert.equal(state.paused, true);
});

test("V13 the real update retains movement, enemy AI and native pause/resume", () => {
  const state = make();
  start(state);
  const enemy = state.enemies[0];
  Object.assign(enemy, { active: true, x: state.player.x + 450, y: state.world.floorY - enemy.height,
    patrolLeft: state.player.x + 300, patrolRight: state.player.x + 700, facing: -1 });
  const oldX = enemy.x, playerX = state.player.x;
  tick(state, input(["right"]), 12);
  assert.ok(state.player.x > playerX);
  assert.notEqual(enemy.x, oldX);
  const pause = input(); pause.pressed.add("pause"); tick(state, pause);
  assert.equal(state.paused, true);
  const elapsed = state.elapsed, pausedX = state.player.x;
  tick(state, input(["right"]), 20);
  assert.equal(state.elapsed, elapsed); assert.equal(state.player.x, pausedX);
  const resume = input(); resume.pressed.add("pause"); tick(state, resume);
  assert.equal(state.paused, false);
});

test("V13 resume preserves native projectiles, positions, wounds and return metadata", () => {
  const state = make({ crew: true });
  atPlayer(state, state.boardingCaptivesV10[0], 80);
  state.boardingCaptivesV10[0].health = 31;
  state.boardingRaisedAlertIdsV13 = [state.enemies[0].id];
  start(state);
  state.projectiles.push({ id: state.nextProjectileId++, x: 1200, y: state.world.floorY - 80,
    velocityX: -300, velocityY: 40, radius: 5, damage: 9, hostile: true,
    color: "#ffffff", life: 1.8, source: "enemy", weaponId: null, coverGraceSeconds: 0 });
  const payload = r.persistencePayloadFor(state);
  assert.ok(payload); assert.equal(payload.retryCheckpoint, null);
  const decoded = r.deserializeActiveHuntCheckpoint(payload.snapshot, ship.level);
  assert.ok(decoded, "native extraction without a planetary dropship remains restorable");
  const restored = r.restoreCheckpoint(make({ crew: true }), decoded.checkpoint, "resume");
  assert.equal(restored.paused, true);
  assert.equal(restored.projectiles.length, 1);
  assert.equal(restored.projectiles[0].life, 1.8);
  assert.equal(restored.boardingCaptivesV10[0].health, 31);
  assert.equal(restored.boardingReturnV13.phase, "return");
  assert.deepEqual(Array.from(restored.boardingRaisedAlertIdsV13), Array.from(state.boardingRaisedAlertIdsV13));
  assert.equal(restored.boardingReturnV13.escape.hostileAlerts, 1);
  assert.equal(restored.player.x, state.player.x);
  assert.equal(restored.insertion.companions[0].health, state.insertion.companions[0].health);
});

test("V13 native release needs supported bodies and unbroken sight to the restraints", () => {
  const state = make();
  const captive = state.boardingCaptivesV10[0];
  atPlayer(state, captive, 85);
  const escape = start(state);
  const release = () => r.commandBoardingNativePassengersV13(escape, state, { releaseCaptive: true });
  const floor = state.world.floorY;
  const barrier = { id: "cargo-panel", x: state.player.x + 78, y: floor - 76,
    width: 4, height: 44, collision: "solid", protection: 1 };
  captive.grounded = false;
  assert.equal(release().captivesV10[0].status, "restrained");
  captive.grounded = true;
  captive.y -= 50;
  assert.equal(release().captivesV10[0].status, "restrained");
  captive.y += 50;
  state.player.climbing = true;
  assert.equal(release().captivesV10[0].status, "restrained");
  state.player.climbing = false;
  const world = state.world;
  state.world = { ...world, platforms: [...world.platforms, barrier] };
  assert.equal(release().captivesV10[0].status, "restrained");
  state.world = { ...world, covers: [...world.covers, barrier] };
  assert.equal(release().captivesV10[0].status, "restrained");
  state.brokenPillarIds.add(barrier.id);
  const boarded = r.commandBoardingNativePassengersV13(escape, state, { releaseCaptive: true, interact: true });
  assert.equal(captive.status, "freed");
  assert.equal(boarded.captivesV10[0].id, captive.id);
  assert.equal(boarded.captivesV10[0].status, "embarked");
});

test("V13 a trailing captive walks inside the hatch even with the hunter at its far edge", () => {
  const state = make(), captive = state.boardingCaptivesV10[0];
  const hatch = state.insertion.origin.x;
  state.player.x = hatch - 90 - state.player.width / 2;
  captive.status = "freed";
  captive.x = hatch - 160 - captive.width / 2;
  const before = captive.x;
  start(state);
  assert.equal(r.boardingNativeAtHatchV13(state), true);
  tick(state);
  assert.ok(captive.x > before && captive.x - before <= 115 / 60 + .001);
  assert.equal(state.boardingReturnV13.escape.captivesV10[0].status, "freed");
  tick(state, input(), 20);
  assert.ok(Math.abs(captive.x + captive.width / 2 - hatch) <= 145);
  assert.equal(state.boardingReturnV13.escape.captivesV10[0].status, "freed");
  tick(state, input(["interact"]));
  assert.equal(state.boardingCaptivesV10[0], captive);
  assert.equal(state.boardingReturnV13.escape.captivesV10[0].status, "embarked");
});

test("V13 native crew and captive share one physical carry slot without healing", () => {
  const state = make({ crew: true });
  const member = state.insertion.companions[0], captive = state.boardingCaptivesV10[0];
  atPlayer(state, member); atPlayer(state, captive, 12); wounded(member); wounded(captive);
  start(state);
  state.boardingInputV13 = { carryCrew: true, carryCaptive: true };
  tick(state);
  assert.equal(state.boardingReturnV13.escape.crewV6[0].status, "carried");
  assert.equal(state.boardingReturnV13.escape.captivesV10[0].status, "downed");
  assert.equal(member.health, 0); assert.equal(captive.health, 0);
  state.boardingInputV13 = {};
  tick(state, input(["right"]), 12);
  assert.equal(member.x + member.width / 2, state.player.x + state.player.width / 2);
  assert.equal(member.y + member.height, state.player.y + state.player.height);
  assert.equal(member.health, 0);
});

test("V13 dropping the same wounded passenger frees one slot without boarding or healing", () => {
  const state = make({ crew: true });
  const member = state.insertion.companions[0], captive = state.boardingCaptivesV10[0];
  atPlayer(state, member, 20); atPlayer(state, captive, 8);
  wounded(member); wounded(captive);
  start(state);
  const receipts = [];
  r.setNativeCheckpoint(state, () => {
    const { crewV6, captivesV10 } = state.boardingReturnV13.escape;
    receipts.push([crewV6[0].status, captivesV10[0].status]);
    return true;
  });
  state.boardingInputV13 = { carryCaptive: true }; tick(state);
  state.boardingInputV13 = { dropPassenger: true, carryCrew: true }; tick(state, input(), 3);
  assert.equal(state.boardingCaptivesV10[0], captive);
  assert.equal(captive.status, "downed");
  assert.equal(captive.health, 0);
  assert.equal(captive.grounded, true);
  assert.equal(Object.hasOwn(captive, "climbing"), false);
  const spot = captive.x;
  state.boardingInputV13 = { carryCrew: true }; tick(state);
  state.boardingInputV13 = {}; tick(state, input(["right"]), 12);
  assert.equal(captive.x, spot);
  assert.notEqual(member.x + member.width / 2, captive.x + captive.width / 2);
  tick(state, input(), 30);
  state.boardingInputV13 = { dropPassenger: true }; tick(state);
  assert.equal(state.insertion.companions[0], member);
  assert.equal(member.health, 0);
  assert.equal(member.grounded, true);
  assert.deepEqual(receipts, [
    ["downed", "carried"], ["downed", "downed"],
    ["carried", "downed"], ["downed", "downed"],
  ]);
  assert.equal(state.boardingReturnV13.escape.hatchSealed, false);
});

test("V13 a drop needs a stationary hunter and support under the actual passenger", () => {
  const state = make(), captive = state.boardingCaptivesV10[0];
  atPlayer(state, captive); wounded(captive);
  let escape = start(state);
  const command = intent => {
    escape = r.commandBoardingNativePassengersV13(escape, state, intent);
    return escape.captivesV10[0].status;
  };
  const drop = { dropPassenger: true };
  assert.equal(command({ carryCaptive: true }), "carried");
  const player = state.player;
  player.velocityX = 45;
  assert.equal(command(drop), "carried");
  player.velocityX = 0; player.climbing = true;
  assert.equal(command(drop), "carried");
  player.climbing = false; player.grounded = false;
  assert.equal(command(drop), "carried");
  player.grounded = true; player.y -= 140;
  const lip = { id: "catwalk", collision: "one-way", x: player.x - 100,
    y: player.y + player.height, width: 105, height: 15 };
  state.world = { ...state.world, platforms: [lip] };
  assert.equal(command(drop), "carried", "only the wider hunter has support");
  assert.match(escape.event, /appui stable/);
  lip.width = 200;
  assert.equal(command(drop), "downed");
  assert.equal(captive.y + captive.height, lip.y);
  assert.equal(captive.x + captive.width / 2, player.x + player.width / 2);
  assert.equal(captive.velocityX, 0); assert.equal(captive.velocityY, 0);
  assert.equal(command({ carryCaptive: true }), "carried");
});

test("V13 an airborne casualty falls natively before grounded pickup", () => {
  const state = make();
  const captive = state.boardingCaptivesV10[0]; atPlayer(state, captive, 20); wounded(captive);
  captive.y -= 150; captive.grounded = false; captive.velocityY = 70;
  start(state); state.boardingInputV13 = { carryCaptive: true };
  tick(state);
  assert.equal(state.boardingReturnV13.escape.captivesV10[0].status, "downed");
  state.boardingInputV13 = {}; tick(state, input(), 40);
  assert.equal(captive.grounded, true);
  assert.equal(captive.y + captive.height, state.world.floorY);
  state.boardingInputV13 = { carryCaptive: true }; tick(state);
  assert.equal(state.boardingReturnV13.escape.captivesV10[0].status, "carried");
  assert.equal(captive.health, 0);
});

test("V13 real medicomp treatment releases a carried ally and consumes its charge", () => {
  const state = make({ crew: true });
  const member = state.insertion.companions[0]; atPlayer(state, member); wounded(member);
  start(state); state.boardingInputV13 = { carryCrew: true }; tick(state);
  const charges = state.player.medicomps;
  assert.equal(r.commandHuntCompanion(state, member.id, "aid"), true);
  assert.equal(state.player.medicomps, charges - 1);
  assert.equal(member.status, "active");
  assert.equal(state.boardingReturnV13.escape.crewV6[0].status, "active");
  assert.equal(state.boardingReturnV13.escape.crewV6[0].health, member.health);
});

test("V13 refused abandonment rolls back only abandonment and blocks further simulation", () => {
  const state = make({ crew: true }); start(state);
  const before = state.insertion.companions.map(member => member.status);
  r.setNativeCheckpoint(state, () => false);
  state.boardingInputV13 = { leaveCrew: true, leaveCaptives: true };
  tick(state);
  assert.equal(state.boardingCheckpointBlockedV13, true); assert.equal(state.paused, true);
  assert.deepEqual(Array.from(state.insertion.companions, member => member.status), Array.from(before));
  assert.ok(state.boardingReturnV13.escape.crewV6.every(member => member.status !== "left-behind"));
  assert.equal(state.boardingReturnV13.escape.captivesV10[0].status, "restrained");
  const elapsed = state.elapsed;
  const controls = input(["right"]); controls.pressed.add("pause"); tick(state, controls, 20);
  assert.equal(state.elapsed, elapsed);
  r.setNativeCheckpoint(state, () => true);
  assert.equal(r.retryBoardingNativeCheckpointV13(state), true);
  assert.equal(state.boardingCheckpointBlockedV13, false);
  assert.equal(state.paused, true, "a successful retry does not resume a held command");
  assert.equal(state.elapsed, elapsed);
});

test("V13 the original native hatch requires floor footing, boarded people and actual thrust", () => {
  const state = make({ crew: true });
  const captive = state.boardingCaptivesV10[0]; atPlayer(state, captive, 12); captive.status = "freed";
  for (const [index, member] of state.insertion.companions.entries()) {
    atPlayer(state, member, 30 + index * 45); member.order = "hold";
  }
  start(state);
  assert.notEqual(state.boardingReturnV13.escape.progress, state.boardingReturnV13.escape.distance);
  assert.equal(r.boardingNativeAtHatchV13(state), true);
  let checkpoints = 0; r.setNativeCheckpoint(state, () => { checkpoints++; return true; });
  const finished = []; tick(state, input(["interact"]), 220, finished);
  assert.equal(state.boardingReturnV13.escape.hatchSealed, true);
  assert.equal(finished.length, 0);
  assert.ok(state.boardingReturnV13.escape.crewV6.every(member => member.status === "embarked"));
  assert.equal(state.boardingReturnV13.escape.captivesV10[0].status, "embarked");
  assert.ok(checkpoints >= 2, "boarding and hatch sealing publish immediate durable checkpoints");
  const nativeX = state.player.x, enemyX = state.enemies[0].x;
  const frozenShot = { id: state.nextProjectileId++, x: 1200, y: state.world.floorY - 80,
    velocityX: -300, velocityY: 40, radius: 5, damage: 9, hostile: true,
    color: "#ffffff", life: 1.8, source: "enemy", weaponId: null, coverGraceSeconds: 0 };
  state.projectiles.push(frozenShot);
  tick(state, input(["right"]), 180, finished);
  assert.equal(finished.length, 1);
  assert.equal(finished[0].outcome, "abandoned");
  assert.equal(state.player.x, nativeX); assert.equal(state.enemies[0].x, enemyX);
  assert.equal(frozenShot.x, 1200); assert.equal(frozenShot.life, 1.8);
  assert.equal(r.boardingEscapeDockedV2(state.boardingReturnV13.escape), true);
  tick(state, input(["right"]), 20, finished); assert.equal(finished.length, 1);
});

test("V13 native hull altitude prevents an airborne hatch hold", () => {
  const state = make();
  atPlayer(state, state.boardingCaptivesV10[0]); state.boardingCaptivesV10[0].status = "freed";
  start(state);
  state.player.y -= 120; state.player.grounded = false; state.player.velocityY = -80;
  tick(state, input(["interact"]), 8);
  assert.equal(state.boardingReturnV13.escape.hatchSeconds, 0);
  assert.equal(state.boardingReturnV13.escape.hatchSealed, false);
});

test("V13 reactor pressure wounds the real body once and preserves native Second Wind", () => {
  const state = make(); start(state, "sabotage");
  let escape = state.boardingReturnV13.escape;
  escape = { ...escape, sabotageArmed: true, armingSeconds: escape.armingRequiredSeconds,
    breaches: [{ id: "pressure-fixture", from: escape.progress - 50, to: escape.progress + 50,
      kind: "vacuum", damagePerSecond: 100, oxygenPerSecond: 0, sealRequiredSeconds: 4 }],
    sealedBreaches: [], pressureDamageRemainder: 0 };
  state.boardingReturnV13.escape = escape;
  state.player.invulnerability = 1; // pressure is not a second projectile and bypasses its brief protection.
  const health = state.player.health;
  r.stepBoardingNativeReturnV13(state, ship.mission, "hunter", {}, .1, () => {});
  assert.equal(state.player.health, health - state.player.maxHealth * .1);
  assert.equal(state.boardingReturnV13.escape.integrity, 100 * state.player.health / state.player.maxHealth);
  state.player.health = 1; state.player.medicomps = 1;
  r.stepBoardingNativeReturnV13(state, ship.mission, "hunter", {}, .1, () => {});
  assert.equal(state.secondWindUsed, true);
  assert.equal(state.player.medicomps, 0);
  assert.equal(state.boardingReturnV13.escape.status, "running");
  assert.ok(state.player.health > 0);
});
