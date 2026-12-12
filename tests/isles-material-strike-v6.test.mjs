import assert from "node:assert/strict";
import test from "node:test";
import { R, flatMap, freeWorld, freeRules, reverseRules, reverseSource, living, T, idleFree, idleReverse } from "./helpers/isles-material-strike-runtime-v6.mjs";

const dt = 1 / 60;
const point = (z, y = 0, x = 11) => ({ x, y, z });
const surface = (z, more = {}) => R.createIslesGroundMaskSurfaceV5({ ownerId: "me", session: 1,
  maskId: "jungle", world: "material:test", ground: point(z), width: 384, height: 512, footY: 436,
  alpha: { x: 176, y: 404, width: 32, height: 32 }, ...more });
const strike = (more = {}) => R.interceptIslesMaterialStrikeV6({ kind: "bite", sourceId: "source",
  from: point(10), target: point(11.5), range: 1.6, surface: surface(10.7), clear: () => true, ...more });
const actor = (z = 12) => ({ ...point(z), grounded: true, climbing: false, swimming: false,
  cloaked: false, facing: Math.PI, vx: 0, vy: 0, vz: 0, health: 100 });
const clearWeather = { humanSight: 1, noiseCover: 0 };

test("the actual short bite and descending strike return first material contact and an incoming normal", () => {
  for (const contact of [strike(), strike({ kind: "melee", target: point(12), range: 2, surface: surface(11.5) })]) {
    assert.ok(contact);
    assert.equal(contact.sourceId, "source");
    assert.ok(contact.normal.x * contact.direction.x + contact.normal.y * contact.direction.y +
      contact.normal.z * contact.direction.z < 0, "the normal opposes the incoming strike, including a top contact");
    assert.ok(contact.point.y <= .2 + 1e-8 && contact.point.y >= 0);
    assert.ok(contact.distance > 0 && contact.distance < contact.range);
  }
});

test("body front and ties take priority; a shell behind or beside the target never steals its hit", () => {
  assert.equal(strike({ surface: surface(11.6) }), null);
  assert.equal(strike({ surface: surface(10.7, { ground: point(10.7, 0, 11.6) }) }), null);
  const first = strike();
  const length = Math.hypot(1.5, .18 - .35);
  assert.equal(strike({ targetRadius: length - first.distance - .1 }), null);
  assert.equal(strike({ target: point(10) }), null, "overlapping bodies retain priority");
});

test("cover, elevation, live-surface absence, short reach and invalid geometry reject contacts", () => {
  for (const more of [{ clear: () => false }, { surface: null }, { surface: surface(10.7, { ground: point(10.7, 2) }) },
    { range: .1 }, { range: NaN }, { range: Infinity }, { range: 0 }, { targetRadius: 0 },
    { from: point(NaN) }, { target: point(Infinity) }]) assert.equal(strike(more), null);
});

test("the actual crossed terrain column blocks a short material sweep before the shell", () => {
  const map = flatMap(), input = { from: point(11.8), target: point(13.3), surface: surface(12.5),
    clear: (from, to) => R.islesShotLineClearV3(map, from, to) };
  assert.ok(strike(input));
  map.kinds[6 * map.width + 5] = "wall"; map.heights[6 * map.width + 5] = 2;
  assert.equal(strike(input), null);
});

function freeFixture() {
  const world = { ...freeWorld(), map: flatMap() };
  world.map.markers = freeWorld().map.markers;
  const state = R.createFreeHuntV1(freeWorld(), freeRules, T, R.defaultIslesProfileV1(), 7);
  // The actual moonless-night population produces the legendary; no fabricated
  // NPC or alternative strike function replaces the production branch.
  state.worldStart = (2 * 24 + 22 - freeRules.clock.startHour) * freeRules.clock.realSecondsPerHour;
  const lair = R.tileCenterV1(freeWorld().map, ...freeWorld().map.markers.legendary[0]);
  Object.assign(state.player.actor, { ...lair, y: 0 });
  R.stepFreeHuntV1(state, idleFree, freeWorld(), freeRules, T, dt);
  const beast = state.npcs.find(npc => npc.unique === "legendary");
  assert.ok(beast, "the authored legendary is the native biting actor");
  Object.assign(state.player.actor, actor());
  Object.assign(beast, { ...point(10.5), fireTimer: 0, health: beast.maxHealth, hurt: true, state: "combat", timer: 99 });
  state.npcs = [beast]; state.popTimer = 999;
  const groundHits = [], bodyHits = [];
  state.groundBiomaskV5 = () => surface(11.2);
  state.damageGroundBiomaskV6 = (amount, contact) => groundHits.push({ amount, contact });
  state.mitigateDamageV268 = (amount, id, contact) => { bodyHits.push({ amount, id, contact }); return amount; };
  return { state, beast, world, groundHits, bodyHits,
    step() { R.stepFreeHuntV1(state, idleFree, world, freeRules, T, dt); } };
}

test("a real Free legendary bite hits the shell once and preserves its native cooldown and damage", () => {
  const f = freeFixture(), health = f.state.player.health;
  f.step();
  assert.equal(f.groundHits.length, 1);
  assert.equal(f.groundHits[0].amount, freeRules.legendary.damage);
  assert.equal(f.groundHits[0].contact.kind, "bite");
  assert.equal(f.groundHits[0].contact.sourceId, f.beast.id);
  assert.equal(f.state.player.health, health); assert.deepEqual(f.bodyHits, []);
  f.step(); assert.equal(f.groundHits.length, 1);
  assert.ok(f.beast.fireTimer > 1);
});

test("Free target priority, vertical reach and a freshly removed shell preserve native outcomes", () => {
  const behind = freeFixture(); behind.state.groundBiomaskV5 = () => surface(12.1); behind.step();
  assert.equal(behind.groundHits.length, 0); assert.equal(behind.bodyHits.length, 1);
  const high = freeFixture(); Object.assign(high.state.player.actor, { y: 5, grounded: false }); high.step();
  assert.equal(high.groundHits.length, 0); assert.equal(high.bodyHits.length, 0);
  const moved = freeFixture(); let current = surface(11.2); moved.state.groundBiomaskV5 = () => current;
  moved.step(); current = null; moved.beast.fireTimer = 0; moved.step();
  assert.equal(moved.groundHits.length, 1); assert.equal(moved.bodyHits.length, 1);
});

test("a Free bite aimed at the nearer real companion can meet the local shell before that companion", () => {
  const f = freeFixture(), supportHits = [];
  f.state.player.actor.z = 13;
  f.state.supportTargetsV268 = [{ id: "companion", ...point(12), health: 100 }];
  f.state.damageSupportV268 = (id, amount) => supportHits.push({ id, amount });
  f.step(); assert.equal(f.groundHits.length, 1); assert.equal(supportHits.length, 0); assert.equal(f.bodyHits.length, 0);
  f.state.groundBiomaskV5 = () => null; f.beast.fireTimer = 0; f.step();
  assert.deepEqual(supportHits, [{ id: "companion", amount: freeRules.legendary.damage }]);
  assert.equal(f.bodyHits.length, 0);
});

function reverseFixture(mode = "wildlife") {
  const authored = R.parseIslesMapV1(reverseSource, 2), map = flatMap();
  const state = R.createReverseHuntV1(authored, reverseRules, T, 11, 6);
  Object.assign(state.yautja.actor, actor());
  const human = state.humans.find(h => h.role === "marksman"), beast = state.wildlife[0];
  assert.ok(human && beast);
  Object.assign(human, { ...point(mode === "duel" ? 10.1 : 25), facing: 0, fireTimer: 0,
    seenAt: state.time, status: "active", surrenderDecided: true, path: [], pathKey: "", health: reverseRules.humanHealth });
  Object.assign(beast, { ...point(10.7), attackTimer: 0, fleeing: 0, wanderX: 11, wanderZ: 10.7 });
  state.humans = [human]; state.wildlife = mode === "duel" ? [] : [beast]; state.herds = []; state.traps = [];
  if (mode === "duel") state.yautja.duel = { phase: "active", humanId: human.id, timer: 0 };
  const groundHits = [], bodyHits = [];
  state.groundBiomaskV5 = () => surface(mode === "duel" ? 11.6 : 11.35);
  state.damageGroundBiomaskV6 = (amount, contact) => groundHits.push({ amount, contact });
  state.mitigateDamageV268 = (amount, id, contact) => { bodyHits.push({ amount, id, contact }); return amount; };
  return { state, map, human, beast, groundHits, bodyHits,
    step() { R.stepReverseHuntV1(state, idleReverse, map, reverseRules, T, dt); } };
}

for (const mode of ["wildlife", "duel"]) test(`the real Reverse ${mode} action intercepts before body damage and keeps its cadence`, () => {
  const f = reverseFixture(mode), health = f.state.yautja.health; f.step();
  assert.equal(f.groundHits.length, 1);
  assert.equal(f.groundHits[0].contact.kind, mode === "duel" ? "melee" : "bite");
  assert.equal(f.groundHits[0].amount, mode === "duel" ? reverseRules.duel.humanDamage : reverseRules.wildlife.damage);
  assert.equal(f.state.yautja.health, health); assert.deepEqual(f.bodyHits, []);
  f.step(); assert.equal(f.groundHits.length, 1);
  f.state.groundBiomaskV5 = () => surface(12.2);
  if (mode === "duel") f.human.fireTimer = 0; else f.beast.attackTimer = 0;
  f.step(); assert.equal(f.bodyHits.length, 1);
});

test("Reverse wildlife keeps the chosen companion body behind an intercepted local shell", () => {
  const f = reverseFixture(), supportHits = [];
  f.state.yautja.actor.z = 13.5;
  f.state.supportTargetsV268 = [{ id: "companion", ...point(12), health: 100 }];
  f.state.damageSupportV268 = (id, amount) => supportHits.push({ id, amount });
  f.step(); assert.equal(f.groundHits.length, 1); assert.equal(supportHits.length, 0);
  f.state.groundBiomaskV5 = () => null; f.beast.attackTimer = 0; f.step();
  assert.deepEqual(supportHits, [{ id: "companion", amount: reverseRules.wildlife.damage }]);
  assert.equal(f.bodyHits.length, 0);
});

function peopleFixture(type = "chien", seed = 29) {
  const map = flatMap(), world = { map, sites: [], placeAt: () => ({ islandId: "test", island: "Test", zone: null }) };
  const rules = structuredClone(living.people);
  const state = R.islesPeopleSpawnNamedV1(R.createIslesPeopleV1(1), rules, world, { id: "material-attacker", type, x: 11, z: 10.5 });
  const person = state.people[0]; assert.ok(person);
  Object.assign(person, { ...point(10.5), state: "combat", armed: true, fireTimer: 0, seen: 9, reportTimer: 999, lookTimer: 999, yaw: 0, timer: 99 });
  Object.assign(state, { rng: seed, scanTimer: 999, scanCell: "0:0", settled: true, period: "day" });
  const player = { ...point(type === "chien" ? 12 : 12.5), cloaked: false, moving: false,
    groundBiomaskV6: () => surface(type === "chien" ? 11.2 : 12) };
  return { map, world, rules, player, state,
    step() { const out = R.stepIslesPeopleV1(this.state, rules, world, player, { hour: 12, day: 0 }, clearWeather, dt); this.state = out.state; return out; } };
}

for (const type of ["chien", "bucheron"]) test(`People ${type} uses the executed seeded action and emits a separate material payload`, () => {
  const f = peopleFixture(type), before = f.state.rng;
  const hit = f.step().events.find(event => event.type === "shot"); assert.ok(hit);
  assert.equal(hit.hit, false); assert.equal(hit.damage, 0); assert.ok(hit.groundHitV6);
  assert.equal(hit.groundHitV6.amount, f.rules.types[type].damage);
  assert.equal(hit.groundHitV6.kind, type === "chien" ? "bite" : "melee");
  assert.equal(hit.contactV3, undefined); assert.equal(hit.groundHitV5, undefined);
  assert.notEqual(f.state.rng, before);
  assert.equal(f.step().events.filter(event => event.type === "shot").length, 0);
  const baseline = peopleFixture(type); delete baseline.player.groundBiomaskV6;
  const body = baseline.step().events.find(event => event.type === "shot");
  assert.equal(body.hit, true); assert.equal(baseline.state.rng, f.state.rng, "the ground contact draws no extra random value");
});

test("People respects a live null surface, attack misses, height, restraint and blocked perception", () => {
  const absent = peopleFixture(); absent.player.groundBiomaskV5 = surface(11.2); absent.player.groundBiomaskV6 = () => null;
  assert.equal(absent.step().events.find(event => event.type === "shot").groundHitV6, undefined, "null must not revive the stale V5 snapshot");
  const missed = peopleFixture(); missed.rules.types.chien.accuracy = 0;
  const miss = missed.step().events.find(event => event.type === "shot"); assert.equal(miss.hit, false); assert.equal(miss.groundHitV6, undefined);
  for (const set of [f => { f.player.y = 5; }, f => { f.state.people[0].restrainedForV268 = 1; },
    f => { f.map.kinds[5 * f.map.width + 5] = "wall"; f.map.heights[5 * f.map.width + 5] = 4; }]) {
    const f = peopleFixture(); set(f);
    assert.equal(f.step().events.filter(event => event.type === "shot" && event.groundHitV6).length, 0);
  }
});

test("People keeps the companion identity while diverting its bite into a ground contact", () => {
  const f = peopleFixture(); f.player.z = 14;
  f.player.supportTargetsV268 = [{ id: "companion", ...point(12), health: 100 }];
  const shot = f.step().events.find(event => event.type === "shot");
  assert.ok(shot.groundHitV6); assert.equal(shot.hit, false); assert.equal(shot.damage, 0);
  assert.equal(shot.targetId, "companion"); assert.equal(shot.groundHitV6.sourceId, "material-attacker");
});

function faunaFixture() {
  const map = flatMap(), world = { map, sites: [], placeAt: () => ({ islandId: "test" }),
    tileAt: (x, z) => ({ kind: R.kindAtV1(map, x, z), height: R.heightAtV1(map, x, z), base: 0 }) };
  const legend = { id: "bite-test", name: "Jaguar", species: "jaguar", island: "", zone: "", chance: 1, health: 1, damage: 1, honor: 1 };
  let state = R.islesFaunaSpawnLegendaryV1(R.createIslesFaunaV1(1), living, world, legend, point(10.5));
  assert.equal(state.animals.length, 1);
  Object.assign(state.animals[0], { ...point(10.5), state: "hunt", alarm: 2, timer: 1, attackTimer: 0 });
  state = { ...state, scanTimer: 999, scanCell: "0:0" };
  const player = { ...point(11.75), cloaked: false, moving: false, groundBiomaskV6: () => surface(11.15) };
  return { state, player, world,
    step() { const out = R.stepIslesFaunaV1(this.state, living, world, player, { hour: 22, day: 0 }, clearWeather, dt); this.state = out.state; return out; } };
}

test("living fauna emits a ground-hit in place of its actual bite, then observes the original timer", () => {
  const f = faunaFixture(), out = f.step();
  const hit = out.events.find(event => event.type === "ground-hit"); assert.ok(hit);
  assert.equal(hit.hit.amount, living.species.jaguar.damage); assert.equal(hit.hit.kind, "bite");
  assert.equal(out.events.filter(event => event.type === "attack").length, 0);
  assert.equal(f.step().events.filter(event => event.type === "ground-hit").length, 0);
  f.state.animals[0].attackTimer = 0; f.player.groundBiomaskV6 = () => null;
  assert.ok(f.step().events.some(event => event.type === "attack"));
});

test("fauna cannot strike an elevated hunter, a shell off the action axis, or from restraint", () => {
  const high = faunaFixture(); high.player.y = 6;
  assert.equal(high.step().events.filter(event => event.type === "ground-hit" || event.type === "attack").length, 0);
  const aside = faunaFixture(); aside.player.groundBiomaskV6 = () => surface(11.15, { ground: point(11.15, 0, 12) });
  const out = aside.step(); assert.ok(out.events.some(event => event.type === "attack"));
  assert.equal(out.events.filter(event => event.type === "ground-hit").length, 0);
  const tied = faunaFixture(); tied.state.animals[0].restrainedForV268 = 1;
  assert.equal(tied.step().events.length, 0);
});

test("living fauna can intercept a bite toward a nearer companion without emitting its health event", () => {
  const f = faunaFixture(); f.player.z = 14;
  f.player.supportTargetsV268 = [{ id: "companion", ...point(11.75), health: 100 }];
  const out = f.step(); assert.equal(out.events.filter(event => event.type === "ground-hit").length, 1);
  assert.equal(out.events.filter(event => event.type === "attack").length, 0);
  f.state.animals[0].attackTimer = 0; f.player.groundBiomaskV6 = () => null;
  const hit = f.step().events.find(event => event.type === "attack"); assert.equal(hit.targetId, "companion");
});

function supportFixture(kind) {
  const save = R.defaultSave("2026-12-11T00:00:00Z");
  if (kind === "hound") save.houndsV147 = { version: 1, activeHoundId: "owned-hound", hounds: [{
    id: "owned-hound", name: "Hound", catalogueId: "original-companion-01", bond: 100, condition: "ready",
    sessionId: null, sessionGain: 0, woundedAt: null, diedAt: null }] };
  else save.expeditionRoster = { version: 2, ownerCreatedAt: save.createdAt, settledRunIds: [],
    members: [{ id: "karhek", assignedShipId: R.DEFAULT_SHIP_ID, availability: "ready" }] };
  const snapshot = R.createIslesHunterSupportSnapshotV268(save, { shipId: R.DEFAULT_SHIP_ID });
  const state = R.createIslesHunterSupportV268(snapshot, actor(10));
  const target = { id: "enemy", ...point(kind === "hound" ? 10.85 : 12.3), radius: .3,
    health: 100, maxHealth: 100, armed: true, damage: 20, threatening: true };
  const input = { dt, actor: actor(10), targets: [target], clear: () => true, groundAt: () => 0,
    groundBiomaskV6: () => surface(kind === "hound" ? 10.45 : 11.75) };
  if (kind === "hound") assert.equal(R.commandIslesHoundV268(state, "attack", input).accepted, true);
  else { state.companions[0].attackCooldown = 0; state.companions[0].order = "hold"; }
  return { save, snapshot, state, target, input, step() { return R.stepIslesHunterSupportV268(state, input); } };
}

for (const kind of ["hound", "companion"]) test(`the real ${kind} support action separates shell damage from target rewards and retaliation`, () => {
  const f = supportFixture(kind), saved = JSON.stringify(f.save), out = f.step();
  assert.equal(out.groundBiomaskHitsV6.length, 1); assert.equal(out.hits.length, 0); assert.equal(out.pushes.length, 0);
  assert.equal(out.groundBiomaskHitsV6[0].kind, kind === "hound" ? "bite" : "melee");
  assert.equal(f.step().groundBiomaskHitsV6.length, 0);
  assert.equal(JSON.stringify(f.save), saved);
  if (kind === "hound") assert.equal(f.state.hound.field.health, f.state.hound.field.maxHealth);
});

test("an intercepted hound signature consumes the action without successful-order credit", () => {
  const f = supportFixture("hound"); assert.equal(R.commandIslesHoundV268(f.state, "signature", f.input).accepted, true);
  const out = f.step(); assert.equal(out.groundBiomaskHitsV6.length, 1); assert.equal(out.groundBiomaskHitsV6[0].amount, 20);
  assert.equal(f.state.hound.field.orderDone, true); assert.equal(f.state.hound.field.ordersCompleted, 0);
  assert.equal(f.step().groundBiomaskHitsV6.length, 0);
});

test("pause, lock, cover, no prey and a removed surface cannot fabricate support material hits", () => {
  for (const kind of ["hound", "companion"]) {
    for (const patch of [{ paused: true }, { locked: true }, { clear: () => false }, { targets: [] }]) {
      const f = supportFixture(kind); Object.assign(f.input, patch); const out = f.step();
      assert.equal(out.groundBiomaskHitsV6.length, 0); assert.equal(out.hits.length, 0);
    }
    const f = supportFixture(kind); f.input.groundBiomaskV6 = () => null;
    const out = f.step(); assert.equal(out.groundBiomaskHitsV6.length, 0); assert.equal(out.hits.length, 1);
  }
});
