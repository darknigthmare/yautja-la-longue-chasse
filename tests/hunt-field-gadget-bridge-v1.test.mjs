import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './huntFieldGadgetBridgeV1.ts';
  export * from './systems/fieldGadgetsV1.ts';
  export { stepArsenalFieldGadgetsV1 } from './systems/arsenal.ts';
  export { createTrackMark } from './systems/huntSystems.ts';
  export { createRitesOfHuntV77, registerRitePreyV77, normalizeRitesOfHuntV77 } from './systems/ritesOfHuntV77.ts';
  export { ritePreyProofsV77, restoreRitesRuntimeV77 } from './systems/huntRitesRuntimeV77.ts';
`, resolveDir: fileURLToPath(new URL("../app/game", import.meta.url)), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node" });
const r = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

function nativeTrack(id, sourceId, x = 130) {
  return { ...r.createTrackMark({ id, sourceId, position: { x, y: 590 }, facing: 1, velocityX: 120, elapsedSeconds: 8,
    surface: { id: "mud", x: 0, y: 590, width: 900, height: 20, material: "mud", footprintPersistenceSeconds: 40,
      scentRetention: 1, movementMultiplier: 1, baseNoise: 0.1, mudDepth: 0.4 },
    mud: { coating: 0.2, wetness: 0.3, thermalVisibility: 1, cloakShimmer: 0, footprintMultiplier: 1, scentMultiplier: 1 } }),
    ownerId: sourceId, ownerLabel: "Piste constatée", ownerSpecies: "beast", strideIndex: 1 };
}
function fixture() {
  const enemy = { id: "prey-1", archetype: "jungle-hunter", kind: "beast", x: 100, y: 500, width: 40, height: 90,
    health: 0, maxHealth: 100, alive: false, active: true, boss: false, riteDefeatedAt: 5 };
  const boss = { ...enemy, id: "apex", boss: true, alive: true, health: 100, x: 900, riteDefeatedAt: undefined };
  let rites = r.createRitesOfHuntV77("run-native", "jungle-vey"); rites.elapsed = 10;
  const proof = r.ritePreyProofsV77([enemy], value => value)[0];
  const registered = r.registerRitePreyV77(rites, proof, { runId: rites.runId, missionId: rites.missionId,
    actor: { x: 110, y: 590 }, health: 100, suspended: false, flayingToolOwned: true, prey: [proof], supports: [] });
  assert.equal(registered.accepted, true);
  return { insertionRunId: "run-native", elapsed: 10, paused: false, phase: "tracking",
    player: { x: 90, y: 500, width: 40, height: 90, health: 100, grounded: true, maskOn: true, melee: { phase: "idle" } },
    world: { missionId: "jungle-vey", platforms: [], covers: [] },
    arsenal: { schemaVersion: 1, difficultyId: "hunter", elapsedSeconds: 10, sequence: 0,
      slots: ["wolf-trace-syringe", "wolf-cleaner"].map((gearId, slotIndex) => ({ slotIndex, gearId, upgradeLevel: 0,
        charges: 3 - slotIndex, maxCharges: 3 - slotIndex, cooldownRemainingSeconds: 0 })), activeEffects: [] },
    huntRites: registered.state, enemies: [enemy], boss, brokenPillarIds: new Set(),
    tracks: [nativeTrack("native-footprint", enemy.id), nativeTrack("own-footprint", "hunter", 160)],
    regularTrophyDrops: [{ id: "drop-1", enemyRuntimeId: enemy.id, sourceEnemyId: enemy.archetype, collected: true }],
    fieldGadgetsV1: r.createFieldGadgetsV1("run-native", "jungle-vey"), noiseEvents: [] };
}
function complete(state, kind, traceId) {
  const begun = r.commandFieldGadgetV1(state.fieldGadgetsV1, { kind, targetId: traceId }, r.buildHuntFieldGadgetContextV1(state));
  assert.equal(begun.accepted, true, begun.message);
  state.fieldGadgetsV1 = begun.state;
  state.elapsed += kind === "sample" ? 1.6 : 1.8;
  const completed = r.stepArsenalFieldGadgetsV1(state.arsenal, state.fieldGadgetsV1, r.buildHuntFieldGadgetContextV1(state));
  state.arsenal = completed.arsenal; state.fieldGadgetsV1 = completed.fieldGadgets;
  return r.applyHuntFieldGadgetEventsV1(state, completed.events);
}

test("bridge maps native timestamps and evidence only, without reading a hidden living actor position", () => {
  const state = fixture();
  const hidden = { id: "hidden", archetype: "hidden-kind", kind: "beast", alive: true, active: true, health: 80, boss: false,
    get x() { throw new Error("Unseen enemy x was queried"); }, get y() { throw new Error("Unseen enemy y was queried"); }, width: 40, height: 90 };
  state.enemies.push(hidden);
  state.tracks.push(nativeTrack("real-hidden-footprint", hidden.id, 180), nativeTrack("orphan", "missing-source"));
  const context = r.buildHuntFieldGadgetContextV1(state);
  const mapped = context.traces.find(trace => trace.id === "track:real-hidden-footprint");
  assert.equal(mapped.x, 180);
  assert.equal(mapped.createdAt, state.tracks[2].createdAtSeconds);
  assert.equal(mapped.expiresAt, state.tracks[2].createdAtSeconds + state.tracks[2].lifetimeSeconds);
  assert.equal(context.traces.some(trace => trace.id === "track:orphan"), false);
  assert.equal(context.traces.find(trace => trace.sourceId === "hunter").sampleable, false);
  assert.equal(context.traces.find(trace => trace.id === "corpse:prey-1").signature, context.traces[0].signature);
});

test("only an exact native death proof yields a corpse; boss/loot/quest protection blocks cleanup", () => {
  for (const change of [
    state => { state.enemies[0].alive = true; },
    state => { state.enemies[0].health = 1; },
    state => { state.enemies[0].archetype = "different-source"; },
    state => { state.enemies[0].riteDefeatedAt = 6; },
    state => { state.enemies[0].x += 10; },
    state => { state.enemies[0].boss = true; },
  ]) {
    const state = fixture(); change(state);
    assert.equal(r.buildHuntFieldGadgetContextV1(state).traces.some(trace => trace.kind === "corpse"), false);
  }
  const state = fixture(); state.regularTrophyDrops[0].collected = false;
  const blocked = r.buildHuntFieldGadgetContextV1(state).traces.find(trace => trace.kind === "corpse");
  assert.equal(blocked.cleanable, false);
  assert.equal(blocked.trophyResolved, false);
  state.regularTrophyDrops[0].collected = true; state.protectedFieldSourceIdsV1 = ["prey-1"];
  assert.equal(r.buildHuntFieldGadgetContextV1(state).traces.find(trace => trace.kind === "corpse").protected, true);
});

test("nearest selection uses real walls and surviving cover, with the original contact radius", () => {
  const state = fixture(); state.tracks = [nativeTrack("far", "prey-1", 190)];
  state.huntRites.corpses = []; state.huntRites.completedEventIds = [];
  state.world.platforms = [{ x: 140, y: 490, width: 20, height: 150, collision: "solid" }];
  assert.equal(r.nearestHuntFieldGadgetTraceV1(r.buildHuntFieldGadgetContextV1(state), "sample"), null);
  state.world.platforms[0].collision = "one-way";
  assert.equal(r.nearestHuntFieldGadgetTraceV1(r.buildHuntFieldGadgetContextV1(state), "sample").id, "track:far");
  state.world.covers = [{ id: "pillar", x: 140, y: 490, width: 20, height: 150, protection: 1 }];
  assert.equal(r.nearestHuntFieldGadgetTraceV1(r.buildHuntFieldGadgetContextV1(state), "sample"), null);
  state.brokenPillarIds.add("pillar");
  assert.ok(r.nearestHuntFieldGadgetTraceV1(r.buildHuntFieldGadgetContextV1(state), "sample"));
  state.tracks[0].x = 197;
  assert.equal(r.nearestHuntFieldGadgetTraceV1(r.buildHuntFieldGadgetContextV1(state), "sample"), null);
});

test("a consumed real footprint is removed without touching its owner or adjacent traces", () => {
  const state = fixture();
  const before = structuredClone(state.enemies);
  const applied = complete(state, "clean", "track:native-footprint");
  assert.deepEqual(applied.cleanedTraceIds, ["track:native-footprint"]);
  assert.deepEqual(state.tracks.map(track => track.id), ["own-footprint"]);
  assert.deepEqual(state.enemies, before);
  assert.equal(state.arsenal.slots[1].charges, 1);
  assert.equal(applied.noiseEvents.length, 1);
  assert.equal(applied.noiseEvents[0].sourceId, "hunter");
});

test("body cleanup preserves native rite/save validation and never changes loot, honor or death", () => {
  const state = fixture();
  state.huntRites.corpses[0].flayed = true;
  state.huntRites.completedEventIds = ["flay:prey-1"];
  state.huntRites.carryingCorpseId = "prey-1";
  const beforeEnemies = structuredClone(state.enemies), beforeDrops = structuredClone(state.regularTrophyDrops);
  const beforeScores = [state.huntRites.honorDelta, state.huntRites.awareness, state.huntRites.fear];
  const applied = complete(state, "clean", "corpse:prey-1");
  assert.deepEqual(applied.cleanedTraceIds, ["corpse:prey-1"]);
  assert.equal(state.huntRites.corpses[0].erased, true);
  assert.equal(state.huntRites.carryingCorpseId, null);
  assert.deepEqual(state.huntRites.completedEventIds, ["flay:prey-1", "erase:prey-1"]);
  assert.deepEqual([state.huntRites.honorDelta, state.huntRites.awareness, state.huntRites.fear], beforeScores);
  assert.deepEqual(state.enemies, beforeEnemies);
  assert.deepEqual(state.regularTrophyDrops, beforeDrops);
  assert.ok(r.normalizeRitesOfHuntV77(state.huntRites, "run-native", "jungle-vey"));
  assert.ok(r.restoreRitesRuntimeV77(state.huntRites, "run-native", "jungle-vey", state.enemies, state.elapsed,
    value => value, { flayingToolOwned: true }));
  assert.equal(r.buildHuntFieldGadgetContextV1(state).traces.some(trace => trace.kind === "corpse"), false);
});

test("forged/late cleanup cannot erase a living actor, a protected trophy or a foreign run", () => {
  for (const change of [
    state => { state.enemies[0].alive = true; },
    state => { state.regularTrophyDrops[0].collected = false; },
    state => { state.insertionRunId = "foreign-run"; },
    state => { state.protectedFieldSourceIdsV1 = ["prey-1"]; },
  ]) {
    const state = fixture(); change(state);
    const event = { kind: "cleaned", id: "run-native:field:1", traceId: "corpse:prey-1", sourceId: "prey-1", traceKind: "corpse", at: 10 };
    assert.equal(r.applyHuntFieldGadgetEventsV1(state, [event]).cleanedTraceIds.length, 0);
    assert.equal(state.huntRites.corpses[0].erased, false);
  }
});

test("a renewed browser session keeps the stable local evidence identity without accepting a foreign encounter", () => {
  const state = fixture();
  state.insertion = { runId: state.huntRites.runId };
  state.insertionRunId = "renewed-browser-session";
  const context = r.buildHuntFieldGadgetContextV1(state);
  assert.equal(context.runId, state.huntRites.runId);
  assert.equal(context.suspended, false);
  const cleaned = complete(state, "clean", "corpse:prey-1");
  assert.deepEqual(cleaned.cleanedTraceIds, ["corpse:prey-1"]);
  assert.equal(state.arsenal.slots[1].charges, 1);
  state.insertion.runId = "foreign-local-encounter";
  assert.equal(r.buildHuntFieldGadgetContextV1(state).suspended, true);
});

test("removing the biomask stops samples and scan refresh, while cleaning remains available", () => {
  const state = fixture();
  complete(state, "sample", "track:native-footprint");
  assert.ok(state.fieldGadgetsV1.observations.length);
  const observedAt = state.fieldGadgetsV1.observations[0].observedAt;
  state.player.maskOn = false; state.elapsed += 0.5;
  const context = r.buildHuntFieldGadgetContextV1(state);
  assert.equal(context.scanEnabled, false);
  assert.equal(r.nearestHuntFieldGadgetTraceV1(context, "sample"), null);
  assert.ok(r.nearestHuntFieldGadgetTraceV1(context, "clean"));
  const stepped = r.stepArsenalFieldGadgetsV1(state.arsenal, state.fieldGadgetsV1, context);
  assert.equal(stepped.fieldGadgets.observations[0].observedAt, observedAt);
});

test("vacuum drops contact noise and repeated cleanup effects remain idempotent", () => {
  const state = fixture();
  state.world.missionId = state.huntRites.missionId = state.fieldGadgetsV1.missionId = "ruins-ancient-guardian";
  const applied = complete(state, "clean", "corpse:prey-1");
  assert.equal(applied.noiseEvents.length, 0);
  assert.equal(applied.cleanedTraceIds.length, 1);
  const repeated = r.applyHuntFieldGadgetEventsV1(state, [{ kind: "cleaned", id: "run-native:field:1", traceId: "corpse:prey-1", sourceId: "prey-1", traceKind: "corpse", at: state.elapsed }]);
  assert.equal(repeated.cleanedTraceIds.length, 0);
  assert.equal(state.huntRites.completedEventIds.filter(id => id === "erase:prey-1").length, 1);
});
