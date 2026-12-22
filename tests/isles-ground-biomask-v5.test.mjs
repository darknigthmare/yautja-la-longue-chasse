import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { R, flatMap, freeShotFixture, freeRules, living, reverseRules, reverseSource, T, idleReverse } from "./helpers/isles-shot-runtime-v3.mjs";

const alpha = { x: 176, y: 404, width: 32, height: 32 };
const surface = (more = {}) => R.createIslesGroundMaskSurfaceV5({ ownerId: "me", session: 1, maskId: "jungle", world: "free:test",
  ground: { x: 11, y: 0, z: 11.3 }, width: 384, height: 512, footY: 436, alpha, ...more });
const ray = (s = surface(), more = {}) => R.resolveIslesShotV3({ map: flatMap(), sourceId: "human-test",
  origin: { x: 11, y: .1, z: 19 }, aimPoint: { x: 11, y: .1, z: 10 }, range: 24,
  target: R.islesShotTargetV3({ x: 11, y: 0, z: 11, grounded: true }), groundBiomaskV5: s, ...more });
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} should equal ${b}`);
function settle(f) {
  for (let frame = 0; frame < 240; frame++) R.stepIslesBiomaskV1(f.session, 1 / 60, f.input);
  const ground = R.islesGroundBiomaskV1(f.session);
  Object.assign(f.input.actor, { x: ground.x, y: ground.y, z: ground.z });
}

function fixture(actor = { x: 11, y: 0, z: 11 }) {
  const appearance = { biomaskId: "jungle" }, session = R.createIslesBiomaskV1(appearance, "free:test");
  const input = { actor: { ...actor, health: 240, grounded: true, facing: 0 }, groundAt: () => actor.y, clear: () => true };
  assert.equal(R.commandIslesBiomaskV1(session, { type: "drop" }, input).accepted, true);
  R.stepIslesBiomaskV1(session, 2, input);
  const ground = R.islesGroundBiomaskV1(session);
  const geometry = surface({ ground, session: R.islesBiomaskContactSessionV5(session) });
  const contact = R.sweepIslesGroundMaskV5({ x: ground.x, y: ground.y + .1, z: ground.z + 5 }, { x: ground.x, y: ground.y + .1, z: ground.z - 5 }, 0, geometry);
  return { appearance, session, input, ground, geometry, contact,
    hit(amount = 14, point = contact) { return R.damageIslesGroundBiomaskV5(session, { amount, contact: point }, input); } };
}

test("the measured alpha offset around x192 is retained in a fixed envelope, independent of view yaw", () => {
  const shifted = { x: 200, y: 404, width: 32, height: 32 }, s = surface({ alpha: shifted });
  close(s.right, .25); close(s.left, -.25); close(s.front, .25); close(s.bottom, 0); close(s.top, .2);
  for (const yaw of [0, Math.PI / 4, Math.PI / 2, Math.PI, -2.3]) {
    assert.deepEqual(surface({ alpha: shifted, yaw }), s, "an observer yaw has no authority over contact geometry");
    for (const pixel of [shifted.x, shifted.x + shifted.width]) {
      const offset = (pixel - 192) / 160;
      assert.ok(Math.abs(Math.cos(yaw) * offset) <= s.right + 1e-12);
      assert.ok(Math.abs(Math.sin(yaw) * offset) <= s.front + 1e-12);
    }
  }
  close(s.bounds.min.y, 0); close(s.bounds.max.y, .2);
});

test("missing, empty, unreadable-size or invalid alpha cannot create a mask collider", () => {
  for (const patch of [{ alpha: null }, { alpha: { ...alpha, width: 0 } }, { alpha: { ...alpha, x: -1 } },
    { alpha: { ...alpha, x: 380 } }, { width: 256 }, { height: 384 }, { session: 0 }, { ground: { x: NaN, y: 0, z: 1 } }])
    assert.equal(surface(patch), null);
  assert.equal(R.sweepIslesGroundMaskV5({ x: 11, y: .1, z: 19 }, { x: 11, y: .1, z: 10 }, 4, null), null);
});

test("the first ray contact is on the measured box and ties remain with an earlier solid", () => {
  const s = surface(), from = { x: 11, y: .1, z: 19 }, to = { x: 11, y: .1, z: 10 };
  const contact = R.sweepIslesGroundMaskV5(from, to, 0, s);
  close(contact.point.z, s.bounds.max.z); assert.deepEqual(contact.normal, { x: 0, y: 0, z: 1 });
  close(contact.distance, from.z - s.bounds.max.z);
  assert.equal(R.sweepIslesGroundMaskV5(from, to, 0, s, contact.time), null);
  assert.equal(R.sweepIslesGroundMaskV5(from, to, 0, s, contact.time - .01), null);
});

test("the real projectile radius keeps rounded corners, without an inflated square hit", () => {
  const s = surface({ ground: { x: 0, y: 0, z: 0 } });
  assert.equal(R.sweepIslesGroundMaskV5({ x: .19, y: .29, z: -2 }, { x: .19, y: .29, z: 2 }, .1, s), null);
  assert.ok(R.sweepIslesGroundMaskV5({ x: .16, y: .26, z: -2 }, { x: .16, y: .26, z: 2 }, .1, s));
  const nearest = R.closestIslesGroundMaskPointV5({ x: .5, y: .5, z: .5 }, s);
  close(nearest.distance, Math.hypot(.4, .3, .4));
  assert.equal(R.radialIslesGroundMaskV5({ x: .5, y: .5, z: .5 }, nearest.distance - .001, s), null);
});

test("hitscan chooses the ground piece before the body, while a body in front retains health contact", () => {
  const front = ray(); assert.equal(front.hit, false); assert.equal(front.contact, null); assert.equal(front.reason, "ground-object");
  assert.equal(front.groundContactV5.sourceId, "human-test");
  assert.equal(ray(surface({ ground: { x: 11, y: 0, z: 10 } })).contact.zone, "legs");
  assert.equal(ray(null).contact.zone, "legs");
});

test("the actual crossed terrain column and range can reject a potential ground contact", () => {
  const map = flatMap(); map.kinds[7 * map.width + 5] = "wall"; map.heights[7 * map.width + 5] = 2;
  assert.equal(ray(surface(), { map }).reason, "cover");
  const short = ray(surface(), { range: 2 }); assert.equal(short.groundContactV5, undefined);
  const elevated = surface({ ground: { x: 11, y: 7, z: 11.3 } });
  const clear = R.sweepIslesGroundMaskV5({ x: 11, y: 7.1, z: 19 }, { x: 11, y: 7.1, z: 10 }, 0, elevated);
  close(clear.ground.y, 7); close(clear.point.y, 7.1);
});

test("ground damage reuses lifecycle condition, cues and broken recoverability without emergency removal", () => {
  const f = fixture(); const first = f.hit(23);
  assert.equal(first.accepted, true); assert.equal(f.session.item.mask.condition, 77);
  assert.deepEqual(first.events.map(e => e.type), ["ground-damage"]); assert.deepEqual(first.sounds, ["mask-damage"]);
  const broken = f.hit(100); assert.equal(f.session.item.mask.condition, 0); assert.equal(f.session.item.mask.location, "ground");
  assert.equal(f.session.item.mask.operation, null);
  assert.deepEqual(broken.events.map(e => e.type), ["ground-damage", "ground-failure"]);
  assert.deepEqual(broken.sounds, ["mask-damage", "mask-ground"]);
  assert.deepEqual(f.hit(12).events.map(e => e.type), ["ground-damage"], "failure is not repeated on a broken shell");
  assert.equal(R.commandIslesBiomaskV1(f.session, { type: "recover" }, f.input).reason, "moving");
  settle(f);
  assert.equal(R.commandIslesBiomaskV1(f.session, { type: "recover" }, f.input).accepted, true);
  R.stepIslesBiomaskV1(f.session, 1, f.input);
  assert.equal(f.session.item.mask.condition, 0); assert.equal(f.session.item.mask.location, "stowed");
  assert.equal(R.commandIslesBiomaskV1(f.session, { type: "equip" }, f.input).reason, "broken");
  const saved = R.exportIslesBiomasksV1(f.session, f.input), reopened = R.createIslesBiomaskV1(f.appearance, f.session.world, saved);
  assert.equal(reopened.ledger.items.length, 1); assert.equal(reopened.item.mask.condition, 0);
});

test("owner, session, identity, terrain and elevation prevent stale or foreign contacts", () => {
  const f = fixture(); const before = structuredClone(f.session.item);
  for (const patch of [{ ownerId: "remote:other" }, { session: f.contact.session + 1 }, { maskId: "other" }, { world: "free:other" },
    { ground: { ...f.ground, x: f.ground.x + .01 } }, { ground: { ...f.ground, y: f.ground.y + 1 } }]) {
    assert.equal(f.hit(14, { ...f.contact, ...patch }).accepted, false); assert.deepEqual(f.session.item, before);
  }
  const reopened = R.createIslesBiomaskV1(f.appearance, f.session.world, R.exportIslesBiomasksV1(f.session, f.input));
  assert.equal(R.damageIslesGroundBiomaskV5(reopened, { amount: 14, contact: f.contact }, f.input).accepted, false);
  f.input.actor.x += 30;
  assert.equal(f.hit(14).accepted, true, "moving the owner does not move or protect the dropped object");
});

test("pause and the real pickup boundary invalidate damage; a material hit interrupts the earlier reach", () => {
  const f = fixture(); f.input.paused = true; assert.equal(f.hit().reason, "paused"); assert.equal(f.session.item.mask.condition, 100);
  f.input.paused = false;
  assert.equal(R.commandIslesBiomaskV1(f.session, { type: "recover" }, f.input).accepted, true);
  R.stepIslesBiomaskV1(f.session, .3, f.input); assert.equal(f.hit().accepted, true);
  R.stepIslesBiomaskV1(f.session, .2, f.input); assert.equal(f.session.item.mask.location, "ground");
  assert.equal(f.session.item.mask.operation, null);
  settle(f); assert.equal(R.commandIslesBiomaskV1(f.session, { type: "recover" }, f.input).accepted, true);
  R.stepIslesBiomaskV1(f.session, .5, f.input); assert.equal(f.session.item.mask.location, "stowed");
  assert.equal(f.hit().accepted, false); assert.equal(f.session.item.mask.condition, 86);
  assert.equal(f.session.ledger.items.length, 1);
  for (const amount of [-1, NaN, Infinity]) assert.equal(f.hit(amount).accepted, false);
});

test("real Free NPC fire damages the dropped mask once per shot and leaves hunter health intact", () => {
  const fight = freeShotFixture(20), f = fixture(fight.state.player.actor), receipts = [], hp = fight.state.player.health;
  fight.state.groundBiomaskV5 = () => f.geometry;
  fight.state.damageGroundBiomaskV5 = (amount, contact) => receipts.push({ amount, contact, result: f.hit(amount, contact) });
  for (let shot = 0; shot < 8; shot++) { fight.state.rng = 20; fight.shooter.fireTimer = 0; fight.step(); }
  assert.equal(receipts.length, 8); assert.ok(receipts.every(r => r.amount === freeRules.bounty.damage && r.result.accepted));
  assert.equal(fight.contacts.length, 0); assert.equal(fight.state.player.health, hp);
  assert.equal(f.session.item.mask.condition, 0); assert.equal(f.session.item.mask.location, "ground");
  fight.step(); assert.equal(receipts.length, 8, "the NPC cadence is not bypassed by contact reporting");
});

test("the actual living-world gunman emits a separate ground hit with its authored damage and no body hit", () => {
  const map = flatMap(), world = { map, sites: [], placeAt: () => ({ islandId: "test", island: "Test", zone: null }) };
  const rules = structuredClone(living.people), f = fixture();
  const state = R.islesPeopleSpawnNamedV1(R.createIslesPeopleV1(1), rules, world, { id: "named-shooter", type: "braconnier", x: 11, z: 19 });
  Object.assign(state.people[0], { state: "combat", fireTimer: 0, seen: 9, reportTimer: 999, lookTimer: 0, yaw: Math.PI, timer: 99 });
  Object.assign(state, { rng: 20, scanTimer: 999, scanCell: "0:0", settled: true, period: "day" });
  const player = { ...f.input.actor, cloaked: false, moving: false, shotTargetV3: R.islesShotTargetV3(f.input.actor), groundBiomaskV5: f.geometry };
  const result = R.stepIslesPeopleV1(state, rules, world, player, { hour: 12, day: 0 }, { humanSight: 1, noiseCover: 0 }, 1 / 60);
  const shot = result.events.find(event => event.type === "shot");
  assert.ok(shot.groundHitV5); assert.equal(shot.hit, false); assert.equal(shot.damage, 0); assert.equal(shot.contactV3, undefined);
  assert.equal(shot.groundHitV5.amount, rules.types.braconnier.damage);
  assert.equal(f.hit(shot.groundHitV5.amount, shot.groundHitV5.contact).accepted, true);
  assert.equal(result.state.people[0].fireTimer, rules.types.braconnier.fireSeconds);
});

for (const downed of [false, true]) test(`the actual Reverse ${downed ? "downed pistol" : "standing rifle"} can strike the measured local piece`, () => {
  const map = R.parseIslesMapV1(reverseSource, 2); let feet;
  for (let z = 6; !feet && z < map.depth - 6; z++) for (let x = 6; !feet && x < map.width - 6; x++) {
    if ([0, 1, 2, 3, 4].every(n => R.heightAtV1(map, x, z + n) === 0 && R.isWalkableV1(map, x, z + n))) feet = R.tileCenterV1(map, x, z);
  }
  assert.ok(feet); let found;
  // Bounded deterministic seeds select a real low shot, without altering the
  // producer's accuracy or aiming separately at an object it cannot perceive.
  for (let seed = 1; seed <= 2048 && !found; seed++) {
    const state = R.createReverseHuntV1(map, reverseRules, T, 11, 6), human = state.humans.find(h => h.role === "marksman");
    Object.assign(state.yautja.actor, { ...feet, y: 0, grounded: true, climbing: false, cloaked: false, facing: 0, vx: 0, vy: 0, vz: 0 });
    Object.assign(human, { x: feet.x, z: feet.z + 8, facing: Math.PI, fireTimer: 0, health: downed ? 0 : reverseRules.humanHealth,
      status: downed ? "downed" : "active", bleed: 30, surrenderDecided: true, seenAt: state.time });
    state.humans = [human]; state.wildlife = []; state.herds = []; state.traps = []; state.rng = seed;
    const f = fixture(state.yautja.actor), hp = state.yautja.health, contacts = [];
    state.groundBiomaskV5 = () => f.geometry;
    state.damageGroundBiomaskV5 = (amount, contact) => contacts.push({ amount, contact, result: f.hit(amount, contact) });
    R.stepReverseHuntV1(state, idleReverse, map, reverseRules, T, 1 / 60);
    if (contacts.length) found = { state, human, hp, contacts, f, seed };
  }
  assert.ok(found, "an authored real shot must reach the small native-derived volume");
  assert.equal(found.contacts.length, 1); assert.equal(found.contacts[0].result.accepted, true);
  assert.equal(found.contacts[0].contact.origin.y, downed ? .45 : 1.35);
  assert.equal(found.contacts[0].amount, downed ? reverseRules.downed.pistolDamage : reverseRules.roles.marksman.damage);
  assert.equal(found.state.yautja.health, found.hp);
  assert.equal(found.human.fireTimer, downed ? reverseRules.downed.pistolSeconds : reverseRules.roles.marksman.fireSeconds);
});

const kit = (weapon = "rifle") => ({ armorId: "hunter", weaponIds: [weapon, "wristblades"], gearIds: ["netgun", "snare"] });
function equipmentFixture(weapon = "rifle", more = {}) {
  const loadout = kit(weapon), state = R.createIslesEquipmentV268(loadout);
  const geometry = surface({ ground: { x: 10, y: 0, z: 14 } });
  const input = { dt: .05, actor: { x: 10, y: 0, z: 10, facing: 0, grounded: true }, loadout,
    health: 200, maxHealth: 240, targets: [], clear: () => true, groundBiomaskV5: geometry, aimPoint: { x: 10, y: .1, z: 14 }, ...more };
  const results = [];
  const step = more => { const r = R.stepIslesEquipmentV268(state, { ...input, ...more }); results.push(r); return r; };
  return { state, input, geometry, results, step,
    shots() { return results.flatMap(r => r.groundBiomaskHitsV5); },
    fire(charge = 0) { step({ firePressed: true, fireHeld: charge > 0 }); for (let i = 0; i < charge / .05; i++) step({ fireHeld: true }); step({ fireHeld: false }); for (let i = 0; i < 80; i++) step({}); } };
}

test("the actual rifle launch, flight and range hit the ground piece once using the authored projectile radius", () => {
  const f = equipmentFixture(); f.fire(); assert.equal(f.shots().length, 1);
  assert.equal(f.shots()[0].kind, "projectile"); assert.equal(f.shots()[0].weapon, "rifle");
  assert.ok(f.shots()[0].amount > 0); assert.ok(f.shots()[0].contact.point.y <= f.geometry.top);
  assert.equal(f.results.flatMap(r => r.hits).length, 0, "an object does not become an NPC or honour target");
});

test("earlier body and terrain contacts stop a single-hit round before a mask behind them", () => {
  const body = equipmentFixture("rifle", { targets: [{ id: "body", x: 10, y: 0, z: 12 }] }); body.fire();
  assert.equal(body.shots().length, 0); assert.equal(body.results.flatMap(r => r.hits).length, 1);
  const cover = equipmentFixture("rifle", { clear: (a, b) => !(a.z <= 12 && b.z >= 12) }); cover.fire();
  assert.equal(cover.shots().length, 0);
});

test("a charged plasma splash uses nearest measured surface, avoids direct+splash duplication, and respects cover", () => {
  const options = { targets: [{ id: "body", x: 10, y: 0, z: 13 }], aimPoint: { x: 10, y: 1, z: 13 } };
  const f = equipmentFixture("plasma-caster", options); f.fire(.7);
  assert.equal(f.shots().length, 1); assert.equal(f.shots()[0].kind, "splash");
  const primary = f.results.flatMap(r => r.hits)[0]; assert.ok(f.shots()[0].amount < primary.amount * .45);
  const blocked = equipmentFixture("plasma-caster", { ...options, clear: (_a, b) => b.y > .3 }); blocked.fire(.7);
  assert.equal(blocked.shots().length, 0); assert.ok(blocked.results.some(r => r.hits.length));
  const direct = equipmentFixture("plasma-caster"); direct.fire(.7); assert.equal(direct.shots().length, 1);
  assert.equal(direct.shots()[0].kind, "projectile");
});

test("the real active melee window reaches the surface once; rear, out-of-reach and covered pieces are excluded", () => {
  const simulate = patch => { const f = equipmentFixture("wristblades", { groundBiomaskV5: surface({ ground: { x: 10, y: 0, z: 10.7 } }), ...patch });
    f.step({ melee: true }); for (let i = 0; i < 20; i++) f.step({}); return f; };
  const hit = simulate({}); assert.equal(hit.shots().length, 1); assert.equal(hit.shots()[0].kind, "melee");
  for (const patch of [{ groundBiomaskV5: surface({ ground: { x: 10, y: 0, z: 16 } }) },
    { groundBiomaskV5: surface({ ground: { x: 10, y: 0, z: 8.8 } }) }, { clear: () => false }]) assert.equal(simulate(patch).shots().length, 0);
});

test("pause, absent alpha and harmless gear cannot damage a ground piece", () => {
  for (const patch of [{ paused: true }, { groundBiomaskV5: null }]) { const f = equipmentFixture("rifle", patch); f.fire(); assert.equal(f.shots().length, 0); }
  const f = equipmentFixture(); f.step({ gear: 0 }); f.step({ gear: 1 }); for (let i = 0; i < 20; i++) f.step({}); assert.equal(f.shots().length, 0);
});

test("returning and recoverable weapons keep their actual recovery after striking the piece", () => {
  const disc = equipmentFixture("smart-disc"), before = disc.state.ammo["smart-disc"]; disc.fire();
  assert.equal(disc.shots().length, 1); assert.equal(disc.state.ammo["smart-disc"], before);
  const stick = equipmentFixture("combistick"); stick.fire(); const dropped = stick.state.projectiles.find(p => p.dropped); assert.ok(dropped);
  const count = stick.state.ammo.combistick; stick.input.actor = { ...stick.input.actor, x: dropped.x, z: dropped.z };
  stick.step({}); stick.step({}); assert.equal(stick.state.ammo.combistick, count + 1); assert.equal(stick.shots().length, 1);
});

test("a penetrating recoverable weapon stops at a later wall, never back before the mask it crossed", () => {
  const f = equipmentFixture("shuriken"), end = 14.15;
  f.input.clear = (a, b) => !(a.z < end && b.z >= end); f.fire();
  assert.equal(f.shots().length, 1);
  const dropped = f.state.projectiles.find(p => p.dropped); assert.ok(dropped);
  assert.ok(dropped.z > f.geometry.bounds.max.z);
  assert.ok(dropped.z <= end && end - dropped.z < .00001);
});

test("ground events retain the terrain anchor and only the explicit physical cues cross the audio protocol", () => {
  const f = fixture(), result = f.hit(100), actor = { ...f.input.actor, x: 50 };
  const event = R.islesBiomaskSfxEventV4(f.session, result.events, actor);
  assert.deepEqual(event.events.map(e => e.position), [f.ground, f.ground]);
  const packet = R.parseIslesBiomaskSfxPacketV4({ ...event, v: 1, session: "ground-mask-session-v5", revision: 1, seq: 1, t: 1 });
  assert.deepEqual(packet.events.map(e => e.type), ["ground-damage", "ground-failure"]);
  for (const type of ["boot", "failure", "interrupted"]) assert.equal(R.islesBiomaskWorldSfxV4(type, "jungle"), null);
  assert.equal(R.islesBiomaskWorldSfxV4("air-release", "feral"), null);
});

test("local object impacts use bounded spatial channels, immediate stop, and no unlock replay", () => {
  let now = 1000, ready = true; const channels = [], listener = { x: 0, y: 0, z: 0, yaw: 0 };
  const sound = R.createIslesLocalGroundMaskAudioV5({ nowMs: () => now, createChannel: () => {
    const channel = { spatial: [], calls: 0, stops: 0, disposed: 0, setSpatial(gain, pan) { this.spatial.push({ gain, pan }); },
      play() { this.calls++; return ready; }, stop() { this.stops++; }, dispose() { this.disposed++; } }; channels.push(channel); return channel;
  } });
  const event = [{ type: "ground-damage", position: { x: 3, y: 0, z: 0 } }];
  assert.equal(sound.play(event, "jungle", listener), 1); assert.ok(channels[0].spatial[0].pan > 0);
  sound.update({ ...listener, yaw: Math.PI }); assert.ok(channels[0].spatial.at(-1).pan < 0);
  sound.update(listener, true); assert.equal(channels[0].stops, 1);
  ready = false; assert.equal(sound.play(event, "jungle", listener), 0); ready = true; now += 10; sound.update(listener);
  assert.equal(channels.length, 2); assert.equal(channels[1].calls, 1);
  assert.equal(sound.play([{ ...event[0], position: { x: 100, y: 0, z: 0 } }], "jungle", listener), 0);
  for (let i = 0; i < 8; i++) sound.play(event, "jungle", listener);
  assert.equal(channels.length, 6, "at most four local one-shots coexist"); sound.dispose();
  assert.ok(channels.every(c => c.disposed === 1));
});

test("the real host receiver rejects paused/dead/stale frames and records only successful local contacts", () => {
  const source = ts.createSourceFile("IslesModeV1.tsx", readFileSync(new URL("../app/game/IslesModeV1.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const names = ["groundBiomaskSurfaceV5", "receiveGroundMaskHitV5"], declarations = {};
  function walk(node) { if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && names.includes(node.name.text)) declarations[node.name.text] = node.initializer.getText(source); ts.forEachChild(node, walk); }
  walk(source); for (const name of names) assert.ok(declarations[name]);
  const f = fixture(); let current = f.geometry, health = 240; const calls = [];
  const environment = { ...R, scene: { groundBiomaskSurfaceV5: () => current }, biomask: f.session, actor: f.input.actor,
    health: () => health, match: null, free: null, biomaskInput: () => f.input, biomaskResult: r => { calls.push(r); return r.accepted; } };
  const js = ts.transpileModule(`let pausedNow=false,seconds=1;const groundMaskContactsV5=[];const groundBiomaskSurfaceV5=${declarations.groundBiomaskSurfaceV5};
    const receive=${declarations.receiveGroundMaskHitV5};return{receive,receipts:groundMaskContactsV5,pause:value=>pausedNow=value};`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  const host = new Function(...Object.keys(environment), js)(...Object.values(environment));
  host.pause(true); assert.equal(host.receive(14, f.contact, "npc", "hitscan"), false); host.pause(false);
  health = 0; assert.equal(host.receive(14, f.contact, "npc", "hitscan"), false); health = 240;
  current = { ...f.geometry, session: f.geometry.session + 1 }; assert.equal(host.receive(14, f.contact, "npc", "hitscan"), false);
  current = f.geometry; assert.equal(host.receive(14, f.contact, "npc", "hitscan"), true);
  assert.equal(host.receipts.length, 1); assert.equal(host.receipts[0].after, 86); assert.equal(calls.length, 1);
});
