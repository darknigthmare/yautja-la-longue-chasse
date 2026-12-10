import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './systems/houndTrackingV4.ts';
  export * from './huntHoundTrackingBridgeV4.ts';
  export * from './systems/huntingHoundsV147.ts';
  export * from './systems/fieldGadgetsV1.ts';
  export { buildHuntFieldGadgetContextV1, applyHuntFieldGadgetEventsV1 } from './huntFieldGadgetBridgeV1.ts';
  export { stepArsenalFieldGadgetsV1 } from './systems/arsenal.ts';
  export { createTrackMark } from './systems/huntSystems.ts';
  export { createRitesOfHuntV77 } from './systems/ritesOfHuntV77.ts';
`, resolveDir: fileURLToPath(new URL("../app/game", import.meta.url)), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const r = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

const scope = { runId: "local-encounter", missionId: "jungle-vey", houndId: "breche", now: 10 };
const hound = { id: "breche", catalogueId: "tracker-hound-2010", name: "Brèche", condition: "ready", bond: 100,
  sessionId: null, sessionGain: 0, woundedAt: null, diedAt: null };
function evidence(id = "one", x = 120, createdAt = 8, sourceId = "prey-1") {
  return { id: `track:${id}`, sourceId, signature: `owner:${sourceId}`, kind: "footprint", x, y: 590,
    createdAt, expiresAt: 50, sampleable: true, cleanable: true };
}
function context(change = {}) {
  return { runId: scope.runId, missionId: scope.missionId, now: 10, tracking: true,
    hound: { id: scope.houndId, x: 0, y: 590, available: true, tracker: true },
    traces: [evidence()], sample: null, observations: [], cleanedIds: [], canSense: () => true, blocked: () => null, ...change };
}
function nativeTrack(id, x = 130, at = 8, sourceId = "prey-1") {
  return { ...r.createTrackMark({ id, sourceId, position: { x, y: 590 }, facing: 1, velocityX: 120, elapsedSeconds: at,
    surface: { id: "mud", x: 0, y: 590, width: 900, height: 20, material: "mud", footprintPersistenceSeconds: 50,
      scentRetention: 1, movementMultiplier: 1, baseNoise: 0.1, mudDepth: 0.4 },
    mud: { coating: 0.2, wetness: 0.3, thermalVisibility: 1, cloakShimmer: 0, footprintMultiplier: 1, scentMultiplier: 1 } }), ownerId: sourceId };
}
function fixture() {
  const prey = { id: "prey-1", archetype: "native-prey", kind: "beast", x: 800, y: 500, width: 40, height: 90,
    health: 100, maxHealth: 100, alive: true, active: true, boss: false };
  const boss = { ...prey, id: "apex", boss: true, x: 1200 };
  const scene = { insertion: { runId: scope.runId }, insertionRunId: "browser-owner-that-may-change", elapsed: 10, paused: false, phase: "tracking",
    player: { x: 0, y: 500, width: 40, height: 90, health: 100, grounded: true, maskOn: true, melee: { phase: "idle" } },
    world: { missionId: scope.missionId, floorY: 590, platforms: [], covers: [] },
    arsenal: { schemaVersion: 1, difficultyId: "hunter", elapsedSeconds: 10, sequence: 0,
      slots: ["wolf-trace-syringe", "wolf-cleaner"].map((gearId, slotIndex) => ({ slotIndex, gearId, upgradeLevel: 0,
        charges: 3 - slotIndex, maxCharges: 3 - slotIndex, cooldownRemainingSeconds: 0 })), activeEffects: [] },
    huntRites: r.createRitesOfHuntV77(scope.runId, scope.missionId), enemies: [prey, boss], boss,
    brokenPillarIds: new Set(), tracks: [nativeTrack("one", 160)], regularTrophyDrops: [],
    fieldGadgetsV1: r.createFieldGadgetsV1(scope.runId, scope.missionId), noiseEvents: [] };
  const field = r.issueHoundOrderV147(r.createHoundFieldV147(hound, { x: 40, y: 590 }), "track", 100).field;
  return { scene, field };
}
function tick(fixture, { dt = 0.05, leash, restart, prey = [] } = {}) {
  const result = r.stepHuntHoundTrackingV4(fixture.scene, fixture.field, { dt,
    player: { x: fixture.scene.player.x + fixture.scene.player.width / 2, y: fixture.scene.world.floorY }, prey, leash, restart });
  fixture.field = result.field; fixture.scene.houndTrackingV4 = result.state; fixture.scene.elapsed += dt;
  return result;
}
function sampled(scene, traceId = "track:one") {
  const begun = r.commandFieldGadgetV1(scene.fieldGadgetsV1, { kind: "sample", targetId: traceId }, r.buildHuntFieldGadgetContextV1(scene));
  assert.equal(begun.accepted, true, begun.message); scene.fieldGadgetsV1 = begun.state; scene.elapsed += 1.6;
  const done = r.stepArsenalFieldGadgetsV1(scene.arsenal, scene.fieldGadgetsV1, r.buildHuntFieldGadgetContextV1(scene));
  scene.arsenal = done.arsenal; scene.fieldGadgetsV1 = done.fieldGadgets;
  r.applyHuntFieldGadgetEventsV1(scene, done.events);
  assert.ok(scene.fieldGadgetsV1.sample);
}

test("pure tracking acquires only locally sensed evidence and never an unseen distant trace", () => {
  const start = r.createHoundTrackingV4(scope);
  assert.equal(r.stepHoundTrackingV4(start, context({ traces: [evidence("far", 900)] })).state.phase, "seeking");
  assert.equal(r.stepHoundTrackingV4(start, context({ canSense: () => false })).state.target, null);
  const actual = r.stepHoundTrackingV4(start, context());
  assert.equal(actual.state.target.x, 120); assert.equal(actual.state.target.origin, "hound");
  assert.equal(actual.state.phase, "following"); assert.equal(actual.events.length, 0);
  assert.equal(start.phase, "idle");
});

test("calibrated Wolf readings are exact observed points and forged/stale readings cannot become a waypoint", () => {
  const trace = evidence("far", 420);
  const sample = { signature: trace.signature, traceId: trace.id, sampledAt: 9, expiresAt: 54 };
  const reading = { traceId: trace.id, sourceId: trace.sourceId, signature: trace.signature, x: trace.x, y: trace.y,
    createdAt: trace.createdAt, observedAt: 9.5, expiresAt: 15.5 };
  const base = context({ traces: [trace], sample, observations: [reading] });
  assert.equal(r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), base).state.target.origin, "wolf");
  for (const change of [{ x: 421 }, { createdAt: 7 }, { sourceId: "apex" }, { observedAt: 11 }, { observedAt: 8.5 },
    { expiresAt: 20 }, { expiresAt: 9 }, { signature: "owner:someone-else" }, { traceId: "track:invented" }]) {
    assert.equal(r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), { ...base, observations: [{ ...reading, ...change }] }).state.target, null);
  }
  assert.equal(r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), { ...base, traces: [] }).state.target, null);
  assert.equal(r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), { ...base, cleanedIds: [trace.id] }).state.target, null);
});

test("tracking rejects hunter trails, future/expired evidence and footprints above the ground hound", () => {
  for (const trace of [evidence("own", 10, 8, "hunter"), { ...evidence(), createdAt: 11 }, { ...evidence(), expiresAt: 10 },
    { ...evidence(), x: NaN }, { ...evidence(), y: 400 }]) {
    assert.equal(r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), context({ traces: [trace] })).state.target, null);
  }
});

test("a reached trace is sniffed once, then the actual trail ends without following its owner", () => {
  let state = r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), context()).state;
  let step = r.stepHoundTrackingV4(state, context({ now: 10.1, hound: { id: "breche", x: 120, y: 590, available: true } }));
  assert.equal(step.state.phase, "sniffing"); assert.equal(step.events[0].first, true); state = step.state;
  step = r.stepHoundTrackingV4(state, context({ now: 10.3, hound: { id: "breche", x: 120, y: 590, available: true } }));
  assert.equal(step.state.sniffUntil, state.sniffUntil); assert.equal(step.events.length, 0);
  step = r.stepHoundTrackingV4(step.state, context({ now: 11 }));
  assert.equal(step.state.phase, "seeking"); assert.equal(step.state.target, null);
  step = r.stepHoundTrackingV4(step.state, context({ now: 15.2 }));
  assert.equal(step.state.phase, "lost"); assert.equal(step.events[0].type, "trail-lost");
  const stillLost = r.stepHoundTrackingV4(step.state, context({ now: 15.3 }));
  assert.equal(stillLost.state.phase, "lost"); assert.deepEqual(stillLost.events, []);
});

test("new actual evidence resumes the same signature; an unrelated fresher trail never hijacks it", () => {
  const close = context({ traces: [evidence("one", 0)], hound: { id: "breche", x: 0, y: 590, available: true } });
  const reached = r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), close).state;
  const next = r.stepHoundTrackingV4(reached, context({ now: 11,
    traces: [evidence("one", 0), evidence("next", 160, 10.2), evidence("other", 60, 10.5, "other-prey")] }));
  assert.equal(next.state.target.traceId, "track:next"); assert.equal(next.state.sourceId, "prey-1");
  assert.equal(next.state.credited, true); assert.equal(next.state.phase, "following");
});

test("removed evidence loses the trail once and cannot reappear from memory after cleanup", () => {
  const acquired = r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), context()).state;
  let step = r.stepHoundTrackingV4(acquired, context({ now: 10.1, cleanedIds: ["track:one"] }));
  assert.equal(step.state.phase, "lost"); assert.equal(step.state.target, null); assert.equal(step.events.length, 1);
  step = r.stepHoundTrackingV4(step.state, context({ now: 10.2, traces: [] }));
  assert.equal(step.state.phase, "lost"); assert.equal(step.events.length, 0);
});

test("pause and foreign/backward clocks cannot age, renew or mutate the tracking state", () => {
  const acquired = r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), context()).state;
  for (const change of [{ suspended: true, now: 200 }, { now: 9 }, { runId: "different-run" }, { missionId: "different-mission" },
    { hound: { id: "different-hound", x: 0, y: 590, available: true } }]) {
    const step = r.stepHoundTrackingV4(acquired, context(change));
    assert.equal(step.state, acquired); assert.deepEqual(step.events, []);
  }
});

test("recall and an unavailable hound interrupt tracking and clear its destination", () => {
  const acquired = r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), context()).state;
  for (const change of [{ tracking: false }, { hound: { id: "breche", x: 0, y: 590, available: false } }]) {
    const step = r.stepHoundTrackingV4(acquired, context(change));
    assert.equal(step.state.phase, "idle"); assert.equal(step.state.target, null);
    assert.equal(step.events[0].type, "tracking-interrupted");
  }
});

test("native bridge follows real footprints without querying a hidden living actor's current coordinates", () => {
  const f = fixture();
  Object.defineProperties(f.scene.enemies[0], { x: { get() { throw new Error("Hidden living x read"); } },
    y: { get() { throw new Error("Hidden living y read"); } } });
  const step = tick(f);
  assert.equal(step.state.target.x, 160); assert.ok(step.field.x > 40); assert.equal(step.field.y, 590);
  assert.deepEqual(step.events, []); assert.equal(step.state.runId, scope.runId);
  assert.equal(step.state.houndId, f.field.houndId);
});

test("a mobile prey cannot drag a stored footprint or create a live enemy mark", () => {
  const f = fixture(); const events = [];
  for (let i = 0; i < 145; i++) {
    f.scene.enemies[0].x += 40;
    const step = tick(f); events.push(...step.events, ...step.trackingEvents);
    if (step.state.target) assert.equal(step.state.target.x, 160);
  }
  assert.equal(f.scene.houndTrackingV4.phase, "lost"); assert.ok(f.field.x <= 160);
  assert.equal(f.field.ordersCompleted, 1); assert.equal(events.filter(event => event.type === "evidence-reached").length, 1);
  assert.equal(events.some(event => event.type === "marked" || event.type === "bite" || event.type === "push"), false);
  assert.equal(f.scene.enemies[0].health, 100);
});

test("completed Wolf sampling directs the actual hound to optical evidence without another charge debit", () => {
  const f = fixture(); f.scene.player.x = 120;
  f.scene.tracks.push(nativeTrack("distant", 490, 9.5));
  sampled(f.scene);
  const charges = f.scene.arsenal.slots[0].charges;
  const sample = structuredClone(f.scene.fieldGadgetsV1.sample);
  const step = tick(f);
  assert.equal(step.state.target.traceId, "track:distant"); assert.equal(step.state.target.origin, "wolf");
  assert.equal(step.state.target.x, 490); assert.equal(f.scene.arsenal.slots[0].charges, charges);
  assert.deepEqual(f.scene.fieldGadgetsV1.sample, sample);
});

test("mask loss prevents new optical acquisition but does not disable the hound's actual nose", () => {
  const f = fixture(); f.scene.player.maskOn = false;
  const step = tick(f);
  assert.equal(step.state.phase, "following"); assert.equal(step.state.target.origin, "hound");
  assert.equal(f.scene.arsenal.slots[0].charges, 3);
});

test("a remembered point stops at native solid walls and resumes when the same wall becomes one-way", () => {
  const f = fixture(); tick(f);
  const before = f.field.x;
  f.scene.world.platforms.push({ x: 90, y: 480, width: 12, height: 110, collision: "solid" });
  let step = tick(f);
  assert.equal(step.state.phase, "blocked"); assert.equal(step.state.blockedReason, "obstacle"); assert.equal(step.field.x, before);
  f.scene.world.platforms[0].collision = "one-way";
  step = tick(f);
  assert.equal(step.state.phase, "following"); assert.ok(step.field.x > before);
});

test("surviving native cover blocks a free hound; destroying that cover opens its trail", () => {
  const f = fixture(); tick(f); const before = f.field.x;
  f.scene.world.covers.push({ id: "pillar", x: 90, y: 480, width: 12, height: 110, protection: 1 });
  let step = tick(f); assert.equal(step.state.blockedReason, "obstacle"); assert.equal(f.field.x, before);
  f.scene.brokenPillarIds.add("pillar"); step = tick(f);
  assert.equal(step.state.phase, "following"); assert.ok(step.field.x > before);
});

test("the actual short leash stops tracking before evidence, and releasing permits progress without teleporting", () => {
  const f = fixture(); f.scene.tracks = [nativeTrack("tether-target", 260)];
  const leash = { hand: { x: 10, y: 566 }, collarOffset: { x: 0, y: -24 }, obstacles: [] };
  const clipped = r.issueHoundLeashV1(f.field, true, { ...leash, length: 100 }); assert.equal(clipped.ok, true); f.field = clipped.field;
  let step;
  for (let i = 0; i < 35; i++) step = tick(f, { leash });
  assert.equal(step.state.phase, "blocked"); assert.equal(step.state.blockedReason, "leash");
  assert.ok(f.field.x <= 110.001); assert.equal(f.field.ordersCompleted, 0); assert.equal(f.field.leashV1.length, 100);
  const before = f.field.x;
  f.field = r.issueHoundLeashV1(f.field, false, leash).field;
  step = tick(f, { leash });
  assert.ok(step.field.x > before && step.field.x - before <= r.HOUND_APTITUDES_V147.tracker.speed * 0.05 + 1e-6);
  for (let i = 0; i < 15; i++) step = tick(f, { leash });
  assert.equal(f.field.ordersCompleted, 1); assert.equal(f.field.leashV1.attached, false);
});

test("paused native scene and zero delta preserve motion, clocks, leash and sniff progress exactly", () => {
  const f = fixture(); tick(f);
  const previous = f.scene.houndTrackingV4, field = f.field;
  f.scene.paused = true; f.scene.elapsed = 500;
  let step = r.stepHuntHoundTrackingV4(f.scene, field, { dt: 0.1, player: { x: 0, y: 590 }, prey: [], restart: true });
  assert.equal(step.state, previous); assert.equal(step.field, field); assert.deepEqual(step.events, []);
  f.scene.paused = false; f.scene.elapsed = previous.elapsed;
  step = r.stepHuntHoundTrackingV4(f.scene, field, { dt: 0, player: { x: 0, y: 590 }, prey: [] });
  assert.equal(step.state, previous); assert.equal(step.field, field);
});

test("native recall interrupts the trail immediately and native attack retains its original combat results", () => {
  const f = fixture(); tick(f); const before = f.field.x;
  f.field = r.issueHoundOrderV147(f.field, "recall", 100).field;
  const recalled = tick(f);
  assert.equal(recalled.state.phase, "idle"); assert.equal(recalled.field.targetId, null); assert.ok(recalled.field.x < before);
  const prey = [{ id: "prey-1", x: f.field.x + 5, y: 590, alive: true }];
  f.field = r.issueHoundOrderV147(f.field, "attack", 100, "prey-1").field;
  const expected = r.stepHoundFieldV147(f.field, { dt: 0.05, player: { x: 20, y: 590 }, prey });
  const actual = tick(f, { prey });
  assert.deepEqual(actual.field, expected.field); assert.deepEqual(actual.events, expected.events);
  assert.ok(actual.events.some(event => event.type === "bite"));
});

test("accepted repeated Pister and tracker signature cannot farm the same source's completed-order credit", () => {
  const f = fixture(); f.scene.tracks = [nativeTrack("close", 45)];
  let step = tick(f); assert.equal(step.field.ordersCompleted, 1);
  f.field = r.issueHoundOrderV147(f.field, "track", 100).field;
  step = tick(f, { restart: true }); assert.equal(step.field.ordersCompleted, 1);
  f.field = r.issueHoundOrderV147(f.field, "signature", 100).field;
  step = tick(f, { restart: true }); assert.equal(step.field.ordersCompleted, 1); assert.equal(step.field.order, "signature");
  assert.equal(step.state.phase, "sniffing"); assert.deepEqual(step.events, []);
});

test("checkpoint round trip keeps the observed point and cannot renew its lifespan or credit", () => {
  const f = fixture(); tick(f);
  const raw = JSON.parse(JSON.stringify(r.snapshotHoundTrackingV4(f.scene.houndTrackingV4)));
  const restored = r.restoreHuntHoundTrackingV4(raw, f.scene, f.field);
  assert.deepEqual(restored, raw); assert.notEqual(restored.target, raw.target);
  const beforeExpiry = restored.target.expiresAt;
  raw.target.x = 9999; assert.equal(restored.target.x, 160);
  f.scene.houndTrackingV4 = restored;
  let step = tick(f); assert.equal(step.state.target.expiresAt, beforeExpiry);
  for (let i = 0; i < 8; i++) step = tick(f);
  assert.equal(f.field.ordersCompleted, 1);
  const reached = r.snapshotHoundTrackingV4(f.scene.houndTrackingV4);
  assert.ok(r.restoreHuntHoundTrackingV4(reached, f.scene, f.field));
  f.scene.houndTrackingV4 = r.restoreHuntHoundTrackingV4(reached, f.scene, f.field);
  for (let i = 0; i < 6; i++) tick(f);
  assert.equal(f.field.ordersCompleted, 1);
});

test("strict checkpoint validation rejects ownership, timing, phase and invented trace mutations", () => {
  const f = fixture(); tick(f);
  const valid = r.snapshotHoundTrackingV4(f.scene.houndTrackingV4);
  const changes = [
    value => { value.version = 3; }, value => { value.runId = "other"; }, value => { value.missionId = "other"; }, value => { value.houndId = "other"; },
    value => { value.elapsed = 1e9; }, value => { value.phase = "teleport"; }, value => { value.phaseSince = value.elapsed + 1; },
    value => { value.target.createdAt = value.elapsed + 1; }, value => { value.target.observedAt = -1; },
    value => { value.target.expiresAt += 30; }, value => { value.target.x = NaN; }, value => { value.sourceId = "hunter"; },
    value => { value.sourceId = "other"; }, value => { value.target = null; }, value => { value.sniffUntil = 900; },
    value => { value.blockedReason = "leash"; }, value => { value.credited = "yes"; },
  ];
  for (const change of changes) {
    const corrupted = structuredClone(valid); change(corrupted);
    assert.equal(r.restoreHoundTrackingV4(corrupted, { ...scope, now: f.scene.elapsed }), null);
  }
  const moved = structuredClone(valid); moved.target.x += 1;
  assert.equal(r.restoreHuntHoundTrackingV4(moved, f.scene, f.field), null);
  const invented = structuredClone(valid); invented.target.traceId = "track:invented";
  assert.equal(r.restoreHuntHoundTrackingV4(invented, f.scene, f.field), null);
  f.scene.fieldGadgetsV1.cleanedIds.push(valid.target.traceId);
  assert.equal(r.restoreHuntHoundTrackingV4(valid, f.scene, f.field), null);
  assert.equal(r.restoreHoundTrackingV4(undefined, scope), null);
});

test("checkpoint and UI copy only the known state; no scene actors or queued marks are serialized", () => {
  const state = r.stepHoundTrackingV4(r.createHoundTrackingV4(scope), context()).state;
  state.actors = [{ x: 900 }]; state.events = [{ type: "marked" }]; state.target.hiddenActorX = 999;
  const snapshot = r.snapshotHoundTrackingV4(state);
  assert.equal("actors" in snapshot, false); assert.equal("events" in snapshot, false); assert.equal("hiddenActorX" in snapshot.target, false);
  const ui = r.houndTrackingUiV4(snapshot);
  assert.equal(ui.phase, "following"); assert.deepEqual(ui.target, { x: 120, y: 590 }); assert.notEqual(ui.target, snapshot.target);
  assert.match(ui.detail, /empreinte/); assert.equal(r.houndTrackingUiV4().phase, "idle");
});
