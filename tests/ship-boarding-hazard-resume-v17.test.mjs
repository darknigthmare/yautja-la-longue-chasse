import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// Run the actual Canvas atmosphere step, checkpoint writer, archive inspector,
// decoder and restore in one realm. Body poses are controlled to isolate
// atmosphere accounting; no substitute damage or serialization rules are used.
const canvasUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(canvasUrl, "utf8");
const built = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, persistencePayloadFor, deserializeActiveHuntCheckpoint, restoreCheckpoint,
  beginBoardingDecisionV13, boardingDecisionReportV13, beginBoardingReturnV13,
  stepBoardingNativeReturnV13, damageEnemy, finishTrophyExtraction, stepTrophyVictory };
export * from "./systems/shipBoardingNativeResumeV14";
export { prepareBoardingEscapeV2 } from "./systems/shipBoardingResolutionV2";
export { defaultSave } from "./save";
export { createShipBoardingV1, shipBoardingOutcomeV1 } from "./systems/shipBoardingV1";
export const json = text => JSON.parse(text);
`, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", loader: { ".module.css": "empty" },
  external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  TextEncoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = value => r.json(JSON.stringify(value));
const compare = value => JSON.parse(JSON.stringify(value));
const owner = "2026-12-09T09:00:00.017Z";
const contact = plain({ tripId: "voyage-v159-4", contactId: "barge-hazards-v17", routeId: "route-oseris-cinder",
  atLeg: 2, shipClassId: "barge-ecorcheuse", seed: 5 });
const ship = r.createShipBoardingV1({ direction: "attack", shipClassId: contact.shipClassId, seed: contact.seed, approach: "stealth" });
assert.equal(ship.errors.length, 0);
const plan = plain({ version: 1, method: "ship", team: "triad", memberIds: ["karhek", "saketh"] });

function fresh() {
  const save = r.defaultSave(owner);
  const configuration = plain({ loadout: save.loadout, inventory: save.inventory, appearance: save.appearance, difficulty: "hunter" });
  const state = r.makeGameState(ship.mission, configuration.loadout, configuration.inventory, "hunter", configuration.appearance,
    false, false, ship.encounterRun, undefined, plan, `boarding-v6:${contact.tripId}:${contact.contactId}`,
    undefined, ship.level, undefined, ship.captivesV10);
  state.nativeBoardingV13 = true;
  return { state, configuration, base: null };
}
function place(body, centerX, feetY) {
  Object.assign(body, { x: centerX - body.width / 2, y: feetY - body.height, velocityX: 0, velocityY: 0, grounded: true });
  if ("climbing" in body) body.climbing = false;
}
function tick(f, input = {}, dt = 1 / 60) {
  f.state.elapsed += dt;
  r.stepBoardingNativeReturnV13(f.state, ship.mission, "hunter", plain(input), dt,
    () => { throw new Error("This bounded atmosphere fixture must remain alive and unresolved"); });
}
function until(f, input, check, limit = 500) {
  for (let frame = 0; frame < limit && !check(f.state.boardingReturnV13.escape); frame++) tick(f, input);
  assert.ok(check(f.state.boardingReturnV13.escape), "native hold completed within its declared bound");
}
function capture(f) {
  const payload = r.persistencePayloadFor(f.state);
  assert.ok(payload);
  const saved = r.captureShipBoardingNativeResumeV14(owner, contact, "stealth", f.configuration, f.base, payload);
  assert.ok(saved, "the production archive accepts the actual current atmosphere frame");
  assert.equal(saved.version, 3, "V16 checkpoint format remains compatible");
  return plain(saved);
}
function returning(method) {
  const f = fresh(), state = f.state;
  state.elapsed = 20;
  state.boss.active = true;
  r.damageEnemy(state, ship.mission, state.boss, state.boss.health + 10, "melee");
  place(state.player, state.boss.x + state.boss.width / 2, state.world.floorY);
  state.trophyExtracting = true;
  state.trophyRitual = plain({ status: "complete", sequence: [], progress: 1 });
  r.finishTrophyExtraction(state, ship.mission);
  assert.equal(state.phase, "extraction");
  // Complete the genuine trophy presentation before isolating the atmosphere
  // step. The production hurtPlayer deliberately protects an unfinished pose;
  // bypassing that presentation would test an invulnerable hunter forever.
  const presentationSeconds = state.trophyVictory.durationSeconds + .01;
  state.trophyVictory = r.stepTrophyVictory(state.trophyVictory, presentationSeconds);
  state.elapsed += presentationSeconds;
  assert.equal(state.trophyVictory.complete, true);
  for (const enemy of state.enemies) enemy.active = false;
  for (const actor of state.insertion.companions) actor.order = "hold";
  assert.equal(r.beginBoardingDecisionV13(state, "success"), true);
  const report = r.boardingDecisionReportV13(state, ship.mission, "hunter");
  f.base = r.shipBoardingOutcomeV1(report, "attack");
  const initial = r.prepareBoardingEscapeV2(ship.briefing.decks, contact.seed, method, "stealth",
    f.base.hostileAlertsV2 ?? 0, f.base.exitVitalsV2, f.base.survivingHostilesV3 ?? [], f.base.exitPositionV3,
    100, report.boardingWorldHazardsV5, state.elapsed, f.base.boardingCrewWitnessV6,
    report.boardingWorldGeometryV7, f.base.boardingCaptivesWitnessV10);
  assert.equal(r.beginBoardingReturnV13(state, plain({ id: 1, decision: "sabotage", initial })), true);
  const escape = state.boardingReturnV13.escape;
  place(state.player, state.world.width - (escape.armingAt - 24), state.world.floorY);
  until(f, { interact: true }, value => value.sabotageArmed);
  until(f, { disarm: true }, value => value.reactorDisarmedV5);
  assert.equal(state.boardingReturnV13.decision, "leave");
  return f;
}
function projection(state) {
  return compare({ elapsed: state.elapsed, playerHealth: state.player.health, damageTaken: state.damageTaken,
    escape: state.boardingReturnV13.escape, crew: state.insertion.companions, captive: state.boardingCaptivesV10 });
}

for (const [method, kind] of [["overload", "vacuum"], ["charges", "fire"], ["delayed", "coolant"]]) {
  test(`V17 ${kind} keeps native exposure and fractional wounds identical across V14 save/restore after disarm`, () => {
    const f = returning(method), state = f.state;
    const breach = state.boardingReturnV13.escape.breaches[0];
    assert.equal(breach.kind, kind);
    const center = state.world.width - (breach.from + breach.to) / 2;
    for (const body of [state.player, ...state.insertion.companions, ...state.boardingCaptivesV10])
      place(body, center, state.world.floorY);
    // Capture between integer damage boundaries, with three real actor types.
    for (let n = 0; n < 7; n++) tick(f, {}, .017);
    const saved = capture(f), snapshot = saved.nativeV14.snapshot;
    const escaped = state.boardingReturnV13.escape;
    assert.ok(escaped.pressureDamageRemainder > 0);
    assert.ok(escaped.crewV6[0].damageRemainderV8 > 0);
    assert.ok(escaped.captivesV10[0].damageRemainder > 0);
    assert.equal(escaped.sabotageArmed, false);
    assert.equal(escaped.reactorDisarmedV5, true);
    assert.equal(escaped.secondsLeft, 0);
    const decoded = r.deserializeActiveHuntCheckpoint(snapshot, ship.level);
    assert.ok(decoded);
    const resumed = fresh(); resumed.base = f.base;
    resumed.state = r.restoreCheckpoint(resumed.state, decoded.checkpoint, "resume");
    assert.equal(resumed.state.paused, true);
    assert.deepEqual(projection(resumed.state), projection(state), "loading cannot reapply or remove the current damage fraction");
    resumed.state.paused = false;
    for (let frame = 0; frame < 60; frame++) {
      tick(f); tick(resumed);
      assert.deepEqual(projection(resumed.state), projection(state), `same physical damage on native frame ${frame}`);
      if (frame % 10 === 0) capture(resumed);
    }
    assert.ok(state.player.health < snapshot.checkpoint.player.health);
    assert.ok(state.boardingCaptivesV10[0].health < snapshot.checkpoint.boardingCaptivesV10[0].health);
    assert.ok(state.insertion.companions[0].health < snapshot.checkpoint.insertion.companions[0].health);
  });
}

test("V17 a physically sealed native valve stays sealed through archive/restore and cannot hurt its occupants", () => {
  const f = returning("overload"), state = f.state;
  const breach = state.boardingReturnV13.escape.breaches[0];
  place(state.player, state.world.width - (breach.from - 24), state.world.floorY);
  until(f, { interact: true }, value => value.sealedBreaches.includes(breach.id));
  const center = state.world.width - (breach.from + breach.to) / 2;
  for (const body of [state.player, ...state.insertion.companions, ...state.boardingCaptivesV10])
    place(body, center, state.world.floorY);
  tick(f);
  const saved = capture(f), decoded = r.deserializeActiveHuntCheckpoint(saved.nativeV14.snapshot, ship.level);
  assert.ok(decoded);
  const resumed = fresh(); resumed.base = f.base;
  resumed.state = r.restoreCheckpoint(resumed.state, decoded.checkpoint, "resume");
  resumed.state.paused = false;
  const before = projection(resumed.state);
  for (let frame = 0; frame < 90; frame++) tick(resumed);
  const after = projection(resumed.state);
  assert.deepEqual(after.escape.sealedBreaches, [breach.id]);
  assert.equal(after.playerHealth, before.playerHealth);
  assert.deepEqual(after.crew.map(actor => actor.health), before.crew.map(actor => actor.health));
  assert.deepEqual(after.captive.map(actor => actor.health), before.captive.map(actor => actor.health));
  assert.ok(after.escape.oxygenPercent >= before.escape.oxygenPercent);
  capture(resumed);
});
