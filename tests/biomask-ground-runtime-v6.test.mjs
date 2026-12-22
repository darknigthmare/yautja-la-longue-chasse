import assert from 'node:assert/strict';
import test from 'node:test';
import { damageGroundBiomaskV6, stepGroundBiomaskV6 } from '../app/game/biomaskGroundRuntimeV6.ts';
import { isBiomaskGroundMotionMovingV6, stepBiomaskGroundMotionV6 } from '../app/game/biomaskGroundMotionV6.ts';
import { R } from './helpers/isles-shot-runtime-v3.mjs';

const plain = value => JSON.parse(JSON.stringify(value));
const context = { x: 100, y: 200, alive: true, grounded: true, facing: 1, dropPosition: { x: 100, y: 200 } };
const resolve = (_from, to) => ({ point: to });
function shell() {
  const command = R.commandBiomaskV1(R.createBiomaskLifecycleV1('jungle'), { type: 'drop' }, context);
  return R.stepBiomaskV1(command.state, 2, context).state;
}
const hit = (state, amount = 40, direction = { x: 1, y: 0 }) => damageGroundBiomaskV6(state,
  { amount, maskId: state.maskId, ground: state.ground }, direction);
function rest(state) {
  const events = [];
  for (let i = 0; i < 400 && isBiomaskGroundMotionMovingV6(state.groundMotionV6); i++) {
    const stepped = stepGroundBiomaskV6(state, 1 / 120, { resolve });
    assert.equal(stepped.accepted, true); state = stepped.state; events.push(...stepped.events);
  }
  assert.equal(isBiomaskGroundMotionMovingV6(state.groundMotionV6), false);
  return { state, events };
}
function island() {
  const appearance = { biomaskId: 'jungle' }, session = R.createIslesBiomaskV1(appearance, 'free:v6');
  const input = { actor: { x: 11, y: 0, z: 11, facing: 0, health: 200, grounded: true }, groundAt: () => 0, clear: () => true };
  assert(R.commandIslesBiomaskV1(session, { type: 'drop' }, input).accepted);
  R.stepIslesBiomaskV1(session, 2, input);
  const ground = R.islesGroundBiomaskV1(session);
  const surface = R.createIslesGroundMaskSurfaceV5({ ownerId: 'me', session: R.islesBiomaskContactSessionV5(session),
    world: session.world, maskId: 'jungle', ground, width: 384, height: 512, footY: 436,
    alpha: { x: 176, y: 404, width: 32, height: 32 } });
  const contact = R.sweepIslesGroundMaskV5({ ...ground, y: .1, z: ground.z + 2 }, { ...ground, y: .1, z: ground.z - 2 }, 0, surface);
  return { appearance, session, input, ground, surface, contact,
    hit(amount = 40) { return R.damageIslesGroundBiomaskV5(session, { amount, contact }, input); } };
}

test('one material hit moves the same shell and landing never applies another condition loss', () => {
  const original = shell(), before = plain(original), struck = hit(original);
  assert.deepEqual(original, before); assert.equal(struck.state.condition, 60);
  assert.equal(struck.state.maskId, original.maskId); assert.equal(struck.state.location, 'ground');
  assert.deepEqual(struck.events.map(e => e.type), ['ground-damage']);
  const settled = rest(struck.state);
  assert(settled.state.ground.x > original.ground.x);
  assert.equal(settled.state.ground.y, original.ground.y);
  assert.equal(settled.state.condition, 60);
  assert(settled.events.length > 0); assert(settled.events.every(e => e.type === 'ground-impact'));
  assert.notEqual(settled.state.groundMotionV6.angle, 0);
  assert.equal(stepGroundBiomaskV6(settled.state, .1, { resolve }).state, settled.state);
  assert.deepEqual(stepGroundBiomaskV6(settled.state, .1, { resolve }).events, []);
});

test('broken material remains mobile and recoverable without repeating failure or healing', () => {
  const broken = hit(shell(), 150), kicked = hit(broken.state, 14);
  assert.deepEqual(broken.events.map(e => e.type), ['ground-damage', 'ground-failure']);
  assert.deepEqual(kicked.events.map(e => e.type), ['ground-damage']);
  assert.equal(R.commandBiomaskV1(kicked.state, { type: 'recover' }, context).reason, 'moving');
  const { state } = rest(kicked.state);
  const recovered = R.commandBiomaskV1(state, { type: 'recover' }, { ...context, ...state.ground });
  assert(recovered.accepted); assert.equal(recovered.state.operation.groundAngleV6, state.groundMotionV6.angle);
  const carried = R.stepBiomaskV1(recovered.state, 1, { ...context, ...state.ground }).state;
  assert.equal(carried.location, 'stowed'); assert.equal(carried.condition, 0); assert.equal(carried.groundMotionV6, undefined);
  assert.equal(R.commandBiomaskV1(carried, { type: 'equip' }, context).reason, 'broken');
});

test('a material hit cancels a hand recovery before pickup; no remote transfer follows', () => {
  const recovering = R.stepBiomaskV1(R.commandBiomaskV1(shell(), { type: 'recover' }, context).state, .3, context).state;
  const kicked = hit(recovering, 14);
  assert.equal(kicked.state.operation, null); assert.equal(kicked.state.location, 'ground');
  assert.deepEqual(kicked.events.map(e => e.type), ['ground-damage', 'interrupted']);
  assert.equal(R.stepBiomaskV1(kicked.state, .2, context).state.location, 'ground');
  const settled = rest(kicked.state).state;
  assert(R.commandBiomaskV1(settled, { type: 'recover' }, { ...context, ...settled.ground }).accepted);
});

test('zero or invalid impulses and stale contact positions cannot modify the shell', () => {
  const state = shell();
  assert.equal(hit(state, 0).state, state);
  assert.equal(hit(state, -1).accepted, false);
  assert.equal(hit(state, 4, { x: NaN, y: 0 }).accepted, false);
  assert.equal(hit(state, 4, { x: 1e8, y: 0 }).accepted, false);
  const moving = hit(state).state, moved = stepGroundBiomaskV6(moving, .1, { resolve }).state;
  assert.equal(damageGroundBiomaskV6(moved, { amount: 40, maskId: state.maskId, ground: state.ground }, { x: 1, y: 0 }).accepted, false);
  assert.equal(moved.condition, 60);
});

test('the strict lifecycle reader preserves exact mid-flight state and rejects corrupted motion', () => {
  const state = stepGroundBiomaskV6(hit(shell()).state, .107, { resolve }).state;
  const saved = R.normalizeBiomaskLifecycleV1(plain(state)); assert.deepEqual(saved, state);
  const next = stepGroundBiomaskV6(state, .137, { resolve });
  assert.deepEqual(stepGroundBiomaskV6(saved, .137, { resolve }), next);
  for (const patch of [{ version: 7 }, { lift: -1 }, { vx: Infinity }, { remainder: 1 }, { angle: 4 }])
    assert.equal(R.normalizeBiomaskLifecycleV1({ ...state, groundMotionV6: { ...state.groundMotionV6, ...patch } }), null);
  assert.equal(R.normalizeBiomaskLifecycleV1({ ...state, location: 'stowed', ground: null }), null);
  assert.equal(R.normalizeBiomaskLifecycleV1({ ...state, operation: { kind: 'recover', elapsed: .1, destination: 'stowed', forced: false, ground: state.ground } }), null);
  assert.deepEqual(R.normalizeBiomaskLifecycleV1(shell()), shell());
});

test('a retained resting angle survives the pickup tick and is cleared from ground motion', () => {
  const atRest = rest(hit(shell()).state).state;
  const started = R.commandBiomaskV1(atRest, { type: 'recover' }, { ...context, ...atRest.ground }).state;
  assert.deepEqual(R.normalizeBiomaskLifecycleV1(started), started);
  const transferred = R.stepBiomaskV1(started, .49, { ...context, ...atRest.ground }).state;
  assert.equal(transferred.location, 'stowed'); assert.equal(transferred.groundMotionV6, undefined);
  assert.equal(transferred.operation.groundAngleV6, atRest.groundMotionV6.angle);
  assert.deepEqual(R.normalizeBiomaskLifecycleV1(transferred), transferred);
});

test('Isles converts the admitted impact normal into planar motion without actor damage', () => {
  const f = island(); const actor = plain(f.input.actor); assert(f.hit().accepted);
  R.stepIslesBiomaskV1(f.session, .1, f.input);
  const ground = R.islesGroundBiomaskV1(f.session);
  assert(ground.z < f.ground.z); assert.equal(ground.x, f.ground.x); assert.equal(ground.y, 0);
  assert.deepEqual(f.input.actor, actor); assert.equal(f.session.item.mask.condition, 60);
  assert.equal(f.session.ledger.items.length, 1);
});

test('Isles pauses, foreign terrains and death cannot advance motion or produce sounds', () => {
  const f = island(); f.hit(); const before = plain(f.session.item);
  for (const kind of ['pause', 'world', 'dead']) {
    f.input.paused = kind === 'pause'; f.session.world = kind === 'world' ? 'free:other' : 'free:v6'; f.input.actor.health = kind === 'dead' ? 0 : 200;
    const result = R.stepIslesBiomaskV1(f.session, .1, f.input);
    assert.deepEqual(f.session.item, before, kind); assert.deepEqual(result.sounds, []); assert.deepEqual(result.events, []);
  }
});

test('Isles will not slide a shell into water or across an unsupported height change', () => {
  for (const terrain of [null, 2]) {
    const f = island(); f.hit();
    f.input.groundAt = (_x, z) => z < f.ground.z ? terrain : 0;
    R.stepIslesBiomaskV1(f.session, .1, f.input);
    assert.deepEqual(R.islesGroundBiomaskV1(f.session), f.ground);
    assert.equal(f.session.item.mask.groundMotionV6.vy, 0);
  }
});

test('Isles uses the measured shell edge when a wall blocks motion', () => {
  const f = island(); f.hit(); f.input.groundSurfaceV6 = () => f.surface;
  const wallZ = f.ground.z - .1;
  f.input.clear = (from, to) => !(from.z >= wallZ && to.z < wallZ);
  const result = R.stepIslesBiomaskV1(f.session, 1 / 120, f.input);
  assert.equal(f.session.item.mask.ground.x, f.ground.x * 160);
  assert.equal(f.session.item.mask.ground.y, f.ground.z * 160);
  assert(f.session.item.mask.groundMotionV6.vy > 0, 'the known wall normal reflects the inward velocity');
  assert(result.events.some(e => e.type === 'ground-impact'));
});

test('Isles ledger roundtrip resumes exact motion without mutating the live session', () => {
  const f = island(); f.hit(); R.stepIslesBiomaskV1(f.session, .107, f.input);
  const before = plain(f.session.item), saved = R.exportIslesBiomasksV1(f.session, f.input);
  assert.deepEqual(f.session.item, before); assert.deepEqual(saved.items[0], before);
  const resumed = R.createIslesBiomaskV1(f.appearance, f.session.world, plain(saved));
  const a = R.stepIslesBiomaskV1(f.session, .137, f.input), b = R.stepIslesBiomaskV1(resumed, .137, f.input);
  assert.deepEqual(resumed.item, f.session.item); assert.deepEqual(b.events, a.events);
});

test('Isles object bitmap stays neutral while the carried rendering copy retains pickup angle', () => {
  const f = island(); f.hit(); R.stepIslesBiomaskV1(f.session, .1, f.input);
  const before = plain(f.session.item), ground = R.islesGroundBiomaskV1(f.session);
  const bitmap = R.islesBiomaskCanvasStateV1(f.session, ground, 1.7, true);
  assert.equal(bitmap.groundMotionV6, undefined); assert.deepEqual(bitmap.ground, { x: 192, y: 436 });
  assert.deepEqual(f.session.item, before);
});

test('a same-step wall and landing retain one sound accepted by both local and remote channels', () => {
  const f = island(); f.hit(); const mask = f.session.item.mask;
  mask.groundMotionV6 = { ...mask.groundMotionV6, vx: 50, vy: 0, lift: .1, vz: -100, age: .2, remainder: 0 };
  const options = { resolve: from => ({ point: from, blocked: true, normal: { x: -1, y: 0 } }) };
  const physical = stepBiomaskGroundMotionV6(mask.ground, mask.groundMotionV6, 1 / 120, options);
  assert.deepEqual(physical.contacts.map(c => c.kind), ['wall', 'bounce']);
  const result = stepGroundBiomaskV6(mask, 1 / 120, options);
  assert.equal(result.events.length, 1); f.session.item.mask = result.state;
  const event = R.islesBiomaskSfxEventV4(f.session, result.events, f.input.actor, { groundAt: f.input.groundAt });
  assert(event); assert(R.parseIslesBiomaskSfxPacketV4({ ...event, v: 1, session: 'motion-audio-v6', revision: 1, seq: 1, t: 1 }));
  let starts = 0;
  const audio = R.createIslesLocalGroundMaskAudioV5({ nowMs: () => 1000, createChannel: () => ({ setSpatial() {}, play() { starts++; return true; }, stop() {}, dispose() {} }) });
  assert.equal(audio.play(event.events, event.maskId, { ...f.input.actor, yaw: 0 }), 1); assert.equal(starts, 1); audio.dispose();
});
