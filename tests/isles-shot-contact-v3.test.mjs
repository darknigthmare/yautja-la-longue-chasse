import assert from "node:assert/strict";
import test from "node:test";
import { R, flatMap, freeShotFixture, freeRules, living, reverseRules, reverseSource, T, idleReverse } from "./helpers/isles-shot-runtime-v3.mjs";

const target = (more = {}) => R.islesShotTargetV3({ x: 11, y: 0, z: 11, facing: 0, grounded: true, ...more });
const origin = { x: 11, y: 1.35, z: 19 };
const ray = (zone, more = {}) => {
  const body = more.target ?? target();
  return R.resolveIslesShotV3({ map: flatMap(), sourceId: "human-test", origin, range: 24,
    target: body, aimPoint: body.volumes.find(v => v.zone === zone)?.center ?? body.volumes[0].center, ...more });
};
const stamp = (map, x, z, height, kind = "wall") => {
  map.kinds[z * map.width + x] = kind; map.heights[z * map.width + x] = height;
};

test("the first intersected head, torso and leg surfaces retain metre-space geometry", () => {
  for (const zone of ["head", "torso", "legs"]) {
    const out = ray(zone), c = out.contact;
    assert.equal(out.hit, true); assert.equal(c.zone, zone);
    assert.deepEqual(c.origin, origin); assert.deepEqual(c.targetFeet, { x: 11, y: 0, z: 11 });
    assert.equal(c.targetHeight, 2.17625); assert.equal(c.targetProfile, "registered-native-upright-v3");
    assert.ok(Math.abs(Math.hypot(c.point.x - origin.x, c.point.y - origin.y, c.point.z - origin.z) - c.distance) < 1e-10);
    assert.ok(Math.abs(Math.hypot(c.normal.x, c.normal.y, c.normal.z) - 1) < 1e-10);
    const v = c.targetVolume;
    const surface = ((c.point.x - v.center.x) / v.radii.x) ** 2 + ((c.point.y - v.center.y) / v.radii.y) ** 2 + ((c.point.z - v.center.z) / v.radii.z) ** 2;
    assert.ok(Math.abs(surface - 1) < 1e-8, "the reported contact lies on the actual tested ellipsoid");
  }
});

test("distance, an off-body ray and a ray pointing away cannot manufacture a contact", () => {
  assert.equal(ray("head", { range: 2 }).reason, "range");
  assert.equal(ray("head", { aimPoint: { x: 21, y: 10, z: 11 } }).reason, "miss");
  assert.equal(ray("head", { aimPoint: { x: 11, y: 1.35, z: 22 } }).reason, "miss");
  const high = target({ y: 30 });
  assert.equal(ray("head", { target: high, range: 24 }).reason, "range", "range is 3D, not only the 8m floor distance");
});

test("a low real map column hides the torso but allows a ray over it to the head", () => {
  const map = flatMap(); stamp(map, 5, 6, 1.5, "crate");
  assert.equal(ray("torso", { map }).reason, "cover");
  assert.equal(ray("head", { map }).contact.zone, "head");
  stamp(map, 5, 6, 3);
  assert.equal(ray("head", { map }).reason, "cover");
});

test("column traversal checks thin diagonal corners, endpoint tiles and elevated terrain", () => {
  const map = flatMap(); stamp(map, 5, 5, 2);
  assert.equal(R.islesShotLineClearV3(map, { x: 8, y: 1.35, z: 12.001 }, { x: 12.001, y: 1.35, z: 8 }), false);
  assert.equal(R.islesShotLineClearV3(map, { x: 8, y: 2.01, z: 12.001 }, { x: 12.001, y: 2.01, z: 8 }), true);
  assert.equal(R.islesShotLineClearV3(map, { x: 11, y: 1, z: 11 }, { x: 11, y: 1, z: 13 }), false, "a muzzle inside a solid is blocked");
  assert.equal(R.islesShotLineClearV3(map, { x: 11, y: 1, z: 9 }, { x: 11, y: 1, z: 11 }), false, "target tile is checked too");
  const raised = flatMap(); raised.heights.fill(7);
  const contact = ray("head", { map: raised, origin: { ...origin, y: origin.y + 7 }, target: target({ y: 7 }) }).contact;
  assert.equal(contact.targetFeet.y, 7); assert.ok(contact.point.y > 8.6);
});

test("front and rear head surfaces, including a rotated target, remain distinguishable", () => {
  const dot = c => c.normal.x * Math.sin(c.targetVolume.yaw) + c.normal.z * Math.cos(c.targetVolume.yaw);
  const front = ray("head").contact;
  const back = ray("head", { origin: { x: 11, y: 1.35, z: 3 } }).contact;
  assert.equal(back.zone, "head"); assert.ok(dot(front) > 0); assert.ok(dot(back) < 0);
  const turned = target({ facing: Math.PI / 2 });
  assert.ok(dot(ray("head", { target: turned, origin: { x: 19, y: 1.35, z: 11 } }).contact) > 0);
  assert.ok(dot(ray("head", { target: turned, origin: { x: 3, y: 1.35, z: 11 } }).contact) < 0);
});

test("unresolved poses and stale snapshots do not claim a head or mutate the live target", () => {
  for (const pose of [{ grounded: false }, { climbing: true }, { swimming: true }, { grounded: undefined }]) {
    const body = target(pose), hit = ray("head", { target: body });
    assert.equal(body.profile, "unresolved-body-v3"); assert.equal(hit.contact.zone, "unresolved");
  }
  const body = target(), hit = ray("head", { target: body }).contact, snapshot = structuredClone(hit);
  body.feet.x += 3; body.volumes[0].center.y += 4;
  assert.deepEqual(hit, snapshot, "contact evidence is a detached snapshot");
  const atCurrent = R.islesShotTargetAtV3({ x: 11, y: 0, z: 11 }, body);
  assert.equal(atCurrent.profile, "unresolved-body-v3"); assert.equal(atCurrent.feet.x, 11);
});

test("seeded aim error resolves geometry, is deterministic and does not roll a headshot after damage", () => {
  const input = { map: flatMap(), sourceId: "shooter", origin, range: 24, target: target(), accuracy: .375, roll: .2 };
  assert.deepEqual(R.fireIslesEnemyShotV3(input), R.fireIslesEnemyShotV3(input));
  assert.equal(R.fireIslesEnemyShotV3({ ...input, accuracy: 1 }).contact.zone, "torso", "perfect centre-mass aim is centre mass");
  assert.equal(R.fireIslesEnemyShotV3({ ...input, accuracy: 0 }).hit, false);
  for (const invalid of [{ range: Infinity }, { range: -1 }, { aimPoint: { x: NaN, y: 1, z: 2 } }])
    assert.equal(ray("head", invalid).reason, "invalid");
  for (const roll of [-1, 1, NaN]) assert.equal(R.fireIslesEnemyShotV3({ ...input, roll }).reason, "invalid");
});

function peopleFixture(seed = 29) {
  const map = flatMap(), world = { map, sites: [], placeAt: () => ({ islandId: "test", island: "Test", zone: null }) };
  const rules = structuredClone(living.people);
  const state0 = R.islesPeopleSpawnNamedV1(R.createIslesPeopleV1(1), rules, world, { id: "named-shooter", type: "braconnier", x: 11, z: 19 });
  const p = state0.people[0]; assert.ok(p);
  Object.assign(p, { state: "combat", fireTimer: 0, seen: 9, reportTimer: 999, lookTimer: 0, yaw: Math.PI, timer: 99 });
  Object.assign(state0, { rng: seed, scanTimer: 999, scanCell: "0:0", settled: true, period: "day" });
  const player = { x: 11, y: 0, z: 11, cloaked: false, moving: false, shotTargetV3: target() };
  return { map, world, rules, player, state: state0,
    step(dt = 1 / 60) { const result = R.stepIslesPeopleV1(this.state, rules, world, player, { hour: 12, day: 0 }, { humanSight: 1, noiseCover: 0 }, dt); this.state = result.state; return result; } };
}

test("a living-world gunman emits a geometric contact with its unchanged shot damage and cadence", () => {
  const f = peopleFixture();
  const out = f.step(), shot = out.events.find(e => e.type === "shot");
  assert.ok(shot?.hit); assert.ok(shot.contactV3); assert.equal(shot.contactV3.sourceId, "named-shooter");
  assert.equal(shot.damage, f.rules.types.braconnier.damage);
  assert.equal(f.state.people[0].fireTimer, f.rules.types.braconnier.fireSeconds);
  assert.equal(f.step().events.some(e => e.type === "shot"), false, "the contact does not create an extra shot next tick");
});

test("People without supplied pose metadata only emits unresolved body contacts", () => {
  const f = peopleFixture(); delete f.player.shotTargetV3;
  const shot = f.step().events.find(e => e.type === "shot");
  assert.ok(shot?.hit); assert.equal(shot.contactV3.zone, "unresolved");
});

test("a shot at a visible companion never becomes a local-player mask contact", () => {
  const f = peopleFixture(); f.player.cloaked = true;
  f.player.supportTargetsV268 = [{ id: "companion-own-mask", x: 11, y: 0, z: 17, health: 100, cloaked: false }];
  f.rules.types.braconnier.accuracy = 1; f.rules.tuning = { ...(f.rules.tuning ?? {}), farAimFactor: 0 };
  const shot = f.step().events.find(e => e.type === "shot");
  assert.ok(shot?.hit); assert.equal(shot.targetId, "companion-own-mask"); assert.equal(shot.contactV3, undefined);
});

test("melee and dog events do not acquire a fictional hitscan origin or head contact", () => {
  for (const field of ["melee", "dog"]) {
    const f = peopleFixture(1); f.rules.types.braconnier[field] = true; f.rules.types.braconnier.accuracy = 1;
    f.rules.tuning = { ...(f.rules.tuning ?? {}), farAimFactor: 0 };
    const shot = f.step().events.find(e => e.type === "shot");
    assert.ok(shot?.hit); assert.equal(shot.contactV3, undefined);
  }
});

test("actual Free NPC shots deliver distinct head and torso contacts through the existing mitigation callback", () => {
  for (const [seed, zone] of [[29, "head"], [1, "torso"], [20, "legs"]]) {
    const f = freeShotFixture(seed), initial = f.state.player.health;
    f.step(); assert.equal(f.contacts.length, 1); const hit = f.contacts[0];
    assert.equal(hit.contact.zone, zone); assert.equal(hit.id, f.shooter.id); assert.equal(hit.amount, freeRules.bounty.damage);
    assert.equal(f.state.player.health, initial - hit.amount); assert.equal(f.shooter.fireTimer, freeRules.humans[f.shooter.type].fireSeconds);
    f.step(); assert.equal(f.contacts.length, 1); assert.ok(f.shooter.fireTimer > 0);
  }
});

test("the existing mitigation owns health independently of the raw physically worn mask contact", () => {
  const f = freeShotFixture(29), initial = f.state.player.health;
  const mask = R.createIslesBiomaskV1({ biomaskId: "jungle", presetId: "custom", bodyMorphId: "classic" }, "free:test");
  const input = { actor: { ...f.state.player.actor, health: initial }, groundAt: () => 0, clear: () => true };
  R.commandIslesBiomaskV1(mask, { type: "remove" }, input); R.stepIslesBiomaskV1(mask, .6, input);
  assert.equal(R.biomaskOnlineV1(mask.item.mask), false); assert.equal(R.biomaskWornV1(mask.item.mask), true);
  f.state.mitigateDamageV268 = (amount, _id, contact) => {
    assert.equal(contact.zone, "head"); R.damageIslesBiomaskV1(mask, { amount, hit: "head" }, input); return amount / 2;
  };
  f.step(); assert.equal(f.state.player.health, initial - freeRules.bounty.damage / 2);
  assert.equal(mask.item.mask.condition, 100 - freeRules.bounty.damage * 2.5, "disconnecting electronics does not remove the shell from the ray");
});

test("the authored Verdant ruin blocks a real Free shot even while the gunman's eyes can see the hunter", () => {
  const f = freeShotFixture(1, { hunter: { x: 1119, y: 1, z: 760 }, shooter: { x: 1109, z: 779 } });
  const map = f.world.map, initial = f.state.player.health;
  assert.equal(R.kindAtV1(map, 557, 382), "ruin"); assert.equal(R.heightAtV1(map, 557, 382), 2);
  assert.equal(R.heightAtV1(map, ...R.tileAtV1(map, 1119, 760)), 1, "hunter stands on an authored step");
  assert.equal(R.lineOfSightFreeV1(map, { x: 1109, y: 1.6, z: 779 }, { x: 1119, y: 2.2, z: 760 }, freeRules.perception.bushCover), true);
  f.step(); assert.ok(f.shooter.seeing > 9); assert.equal(f.shooter.fireTimer, 1.4, "the NPC really discharged, consuming its cadence");
  assert.equal(f.contacts.length, 0); assert.equal(f.state.player.health, initial, "the muzzle ray hit the 2m ruin before reaching the actor");
});

function reverseFixture(seed = 1, downed = false) {
  const map = R.parseIslesMapV1(reverseSource, 2), state = R.createReverseHuntV1(map, reverseRules, T, 11, 6);
  const human = state.humans.find(h => h.role === "marksman");
  let feet;
  for (let z = 6; !feet && z < map.depth - 6; z++) for (let x = 6; !feet && x < map.width - 6; x++) {
    if ([0, 1, 2, 3, 4].every(n => R.heightAtV1(map, x, z + n) === 0 && R.isWalkableV1(map, x, z + n))) feet = R.tileCenterV1(map, x, z);
  }
  Object.assign(state.yautja.actor, { ...feet, y: 0, grounded: true, climbing: false, cloaked: false, facing: 0, vx: 0, vy: 0, vz: 0 });
  Object.assign(human, { x: feet.x, z: feet.z + 8, facing: Math.PI, fireTimer: 0, health: downed ? 0 : reverseRules.humanHealth,
    status: downed ? "downed" : "active", bleed: 30, surrenderDecided: true, seenAt: state.time });
  state.humans = [human]; state.wildlife = []; state.herds = []; state.traps = []; state.rng = seed;
  const contacts = []; state.mitigateDamageV268 = (amount, id, contact) => { contacts.push({ amount, id, contact }); return amount; };
  return { state, map, human, contacts, step() { R.stepReverseHuntV1(state, idleReverse, map, reverseRules, T, 1 / 60); } };
}

test("Reverse gunfire and the downed pistol use their own explicit muzzle heights", () => {
  for (const downed of [false, true]) {
    let f;
    for (let seed = 1; seed <= 80; seed++) { f = reverseFixture(seed, downed); f.step(); if (f.contacts.length) break; }
    assert.equal(f.contacts.length, 1); assert.ok(f.contacts[0].contact);
    assert.equal(f.contacts[0].contact.origin.y, downed ? .45 : 1.35);
    assert.equal(f.contacts[0].amount, downed ? reverseRules.downed.pistolDamage : reverseRules.roles.marksman.damage);
    assert.equal(f.human.fireTimer, downed ? reverseRules.downed.pistolSeconds : reverseRules.roles.marksman.fireSeconds);
  }
});

test("a fatal Reverse shot prevents later shots in the same step from reaching equipment mitigation", () => {
  const pair = seed => {
    const f = reverseFixture(seed);
    f.state.humans.push({ ...structuredClone(f.human), id: "second-actual-shooter" });
    return f;
  };
  let chosenSeed;
  for (let seed = 1; seed <= 160; seed++) {
    const f = pair(seed); f.step();
    if (f.contacts.length === 2) { chosenSeed = seed; break; }
  }
  assert.ok(chosenSeed, "two real emitted shots must first be shown to reach a living target");
  const fatal = pair(chosenSeed); fatal.state.yautja.health = 1; fatal.step();
  assert.equal(fatal.state.yautja.health, 0);
  assert.equal(fatal.contacts.length, 1, "the already-dead actor cannot consume another defence or wear the mask again");
  assert.ok(fatal.state.humans.every(h => h.fireTimer > 0), "both discharges keep their real cadence");
});

test("an actor turned away still takes head health damage while the normal identifies the rear of the skull", () => {
  const f = freeShotFixture(52); f.state.player.actor.facing = Math.PI;
  f.step(); assert.equal(f.contacts[0].contact.zone, "head");
  const c = f.contacts[0].contact, dot = c.normal.x * Math.sin(c.targetVolume.yaw) + c.normal.z * Math.cos(c.targetVolume.yaw);
  assert.ok(dot < 0, "host can refuse mask wear on the rear surface without undoing health damage");
  assert.equal(f.state.player.health, freeRules.player.health - freeRules.bounty.damage);
});
