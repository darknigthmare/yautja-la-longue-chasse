import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIOMASK_RECOVERY_RANGE_V1, biomaskLifecycleProfileV1, biomaskOnlineV1, biomaskWornV1,
  createBiomaskLifecycleV1, normalizeBiomaskLifecycleV1, isBiomaskRuntimeConsistentV1, commandBiomaskV1,
  stepBiomaskV1, damageBiomaskV1, interruptBiomaskV1,
} from '../app/game/systems/biomaskLifecycleV1.ts';

const actor = { x: 100, y: 200, alive: true, grounded: true, facing: 1,
  dropPosition: { x: 124, y: 200 } };
const types = output => output.events.map(event => event.type);
const start = (state, type, context = actor) => {
  const output = commandBiomaskV1(state, { type }, context);
  assert.equal(output.accepted, true, output.reason);
  return output.state;
};
const tick = (state, delta, context = actor) => stepBiomaskV1(state, delta, context).state;
const deposited = (maskId = 'jungle') => tick(start(createBiomaskLifecycleV1(maskId), 'drop'), 5);
const roundtrip = state => {
  const restored = normalizeBiomaskLifecycleV1(JSON.parse(JSON.stringify(state)), state.maskId);
  assert.deepEqual(restored, state);
  return restored;
};

test('disconnect, physical removal, seating and boot are distinct gameplay boundaries', () => {
  let state = start(createBiomaskLifecycleV1('jungle'), 'remove');
  state = tick(state, .41);
  assert.equal(biomaskOnlineV1(state), true);
  const disconnected = stepBiomaskV1(state, .02, actor);
  state = disconnected.state;
  assert.deepEqual(types(disconnected), ['seal-release', 'air-release']);
  assert.equal(biomaskOnlineV1(state), false);
  assert.equal(biomaskWornV1(state), true);
  state = tick(state, .52);
  assert.equal(biomaskWornV1(state), false);
  assert.equal(state.location, 'stowed');
  assert.equal(state.operation.kind, 'remove');
  state = tick(state, 1);
  assert.equal(state.operation, null);
  state = start(state, 'equip');
  state = tick(state, .8);
  assert.equal(biomaskWornV1(state), true);
  assert.equal(biomaskOnlineV1(state), false);
  const booted = stepBiomaskV1(state, .61, actor);
  state = booted.state;
  assert.deepEqual(types(booted), ['connect', 'boot']);
  assert.equal(biomaskOnlineV1(state), true);
  assert.equal(state.condition, 100);
});

test('a skipped frame crosses all cues exactly once and has the same final physical item', () => {
  const initial = start(createBiomaskLifecycleV1('jungle'), 'drop');
  const large = stepBiomaskV1(initial, 10, actor);
  let smallState = initial;
  const smallEvents = [];
  for (let index = 0; index < 200; index++) {
    const output = stepBiomaskV1(smallState, .01, actor);
    smallState = output.state; smallEvents.push(...output.events);
  }
  assert.deepEqual(smallState, large.state);
  assert.deepEqual(smallEvents, large.events);
  assert.deepEqual(types(large), ['seal-release', 'air-release', 'detach', 'ground-impact']);
  assert.deepEqual(types(stepBiomaskV1(large.state, 10, actor)), []);
  assert.equal(large.state.location, 'ground');
  assert.deepEqual(large.state.ground, actor.dropPosition);
});

test('only the sealed classic profile releases a hose puff; Feral keeps its own timing', () => {
  const outputs = ['jungle', 'feral', 'wolf', 'user-variant:custom-mask'].map(id =>
    stepBiomaskV1(start(createBiomaskLifecycleV1(id), 'remove'), 3, actor));
  assert.equal(types(outputs[0]).includes('air-release'), true);
  for (const output of outputs.slice(1)) assert.equal(types(output).includes('air-release'), false);
  assert.ok(biomaskLifecycleProfileV1('feral').remove.duration < biomaskLifecycleProfileV1('jungle').remove.duration);
});

test('actual head damage forces critical removal, allows salvage and never equips a broken mask', () => {
  const fresh = createBiomaskLifecycleV1('jungle');
  const output = damageBiomaskV1(fresh, { amount: 125, hit: 'head' }, actor);
  assert.deepEqual(types(output), ['impact', 'failure']);
  assert.equal(output.state.condition, 0);
  assert.equal(output.state.operation.forced, true);
  assert.equal(biomaskWornV1(output.state), true);
  assert.equal(biomaskOnlineV1(output.state), false);
  let state = tick(output.state, 5);
  assert.equal(state.location, 'ground');
  state = tick(start(roundtrip(state), 'recover'), 2);
  assert.equal(state.location, 'stowed');
  assert.equal(state.ground, null);
  assert.equal(state.condition, 0);
  assert.equal(commandBiomaskV1(state, { type: 'equip' }, actor).reason, 'broken');
  assert.equal(commandBiomaskV1(state, { type: 'toggle' }, actor).reason, 'broken');
  assert.equal(fresh.condition, 100);
});

test('cosmetic damage survives remove, deposit, recovery and boot without imposing failure', () => {
  let state = damageBiomaskV1(createBiomaskLifecycleV1('jungle'), { amount: 63, hit: 'head' }, actor).state;
  assert.equal(state.condition, 37);
  assert.equal(state.operation, null);
  assert.equal(biomaskOnlineV1(state), true);
  state = tick(start(state, 'drop'), 5);
  state = tick(start(roundtrip(state), 'recover'), 5);
  state = tick(start(state, 'equip'), 5);
  assert.equal(biomaskOnlineV1(state), true);
  assert.equal(roundtrip(state).condition, 37);
});

test('body hits, invalid damage and strikes against a stowed or ground mask cannot change it', () => {
  const fresh = createBiomaskLifecycleV1('jungle');
  assert.strictEqual(damageBiomaskV1(fresh, { amount: 100, hit: 'body' }, actor).state, fresh);
  for (const amount of [NaN, Infinity, -Infinity, -1]) {
    const output = damageBiomaskV1(fresh, { amount, hit: 'head' }, actor);
    assert.equal(output.reason, 'invalid-damage');
    assert.strictEqual(output.state, fresh);
  }
  assert.deepEqual(damageBiomaskV1(fresh, { amount: 0, hit: 'head' }, actor).events, []);
  for (const state of [createBiomaskLifecycleV1('jungle', false), deposited()]) {
    const output = damageBiomaskV1(state, { amount: 100, hit: 'head' }, actor);
    assert.equal(output.reason, 'not-worn');
    assert.strictEqual(output.state, state);
  }
});

test('repeated damage at zero never restarts the forced removal or repeats failure', () => {
  let state = damageBiomaskV1(createBiomaskLifecycleV1('jungle'), { amount: 100, hit: 'head' }, actor).state;
  state = tick(state, .6);
  const output = damageBiomaskV1(state, { amount: 90, hit: 'head' }, actor);
  assert.strictEqual(output.state, state);
  assert.deepEqual(output.events, []);
  assert.equal(output.state.operation.elapsed, .6);
});

test('interruption never reconnects a released cable or grants an unfinished calibration', () => {
  const remove = start(createBiomaskLifecycleV1('jungle'), 'remove');
  const early = interruptBiomaskV1(tick(remove, .2), actor).state;
  assert.equal(early.location, 'worn');
  assert.equal(biomaskOnlineV1(early), true);
  const released = interruptBiomaskV1(tick(remove, .5), actor).state;
  assert.equal(released.location, 'stowed');
  assert.equal(biomaskOnlineV1(released), false);
  const equip = start(createBiomaskLifecycleV1('jungle', false), 'equip');
  const seated = tick(equip, 1.2);
  assert.equal(biomaskWornV1(seated), true);
  assert.equal(biomaskOnlineV1(seated), false);
  assert.equal(interruptBiomaskV1(seated, actor).state.location, 'stowed');
  const booted = tick(equip, 1.45);
  assert.equal(biomaskOnlineV1(interruptBiomaskV1(booted, actor).state), true);
});

test('pickup needs proximity and a clear path at both request and hand contact', () => {
  const state = deposited();
  assert.equal(commandBiomaskV1(state, { type: 'recover' }, { ...actor, obstructed: true }).reason, 'obstructed');
  assert.equal(commandBiomaskV1(state, { type: 'recover' }, { ...actor, x: 1000 }).reason, 'too-far');
  const reaching = start(state, 'recover');
  for (const context of [{ ...actor, x: 1000 }, { ...actor, obstructed: true }]) {
    const output = stepBiomaskV1(reaching, .6, context);
    assert.equal(output.accepted, false);
    assert.equal(output.state.location, 'ground');
    assert.equal(output.state.operation, null);
    assert.deepEqual(output.state.ground, state.ground);
    assert.equal(types(output).includes('pickup'), false);
  }
  const exactRange = { ...actor, x: state.ground.x + BIOMASK_RECOVERY_RANGE_V1 };
  assert.equal(commandBiomaskV1(state, { type: 'recover' }, exactRange).accepted, true);
});

test('pickup is a single ownership transfer even when interrupted or spammed', () => {
  let state = deposited();
  assert.equal(commandBiomaskV1(state, { type: 'equip' }, actor).reason, 'not-carried');
  state = start(state, 'toggle');
  assert.equal(commandBiomaskV1(state, { type: 'recover' }, actor).reason, 'busy');
  state = tick(state, .5);
  assert.equal(state.location, 'stowed');
  assert.equal(state.ground, null);
  assert.deepEqual(state.operation.ground, actor.dropPosition);
  state = interruptBiomaskV1(state, actor).state;
  assert.equal(commandBiomaskV1(state, { type: 'recover' }, actor).reason, 'not-on-ground');
  assert.equal(state.condition, 100);
  assert.equal(state.ground, null);
});

test('ground contact belongs to the started gesture and is not dragged by actor movement', () => {
  const dropping = start(createBiomaskLifecycleV1('jungle'), 'drop');
  const output = stepBiomaskV1(dropping, 3, { ...actor, x: 140, dropPosition: { x: 164, y: 200 } });
  assert.deepEqual(output.state.ground, actor.dropPosition);
  assert.deepEqual(output.events.find(event => event.type === 'ground-impact'),
    { type: 'ground-impact', at: 1.42, x: 124, y: 200 });
});

test('hands, ground support and survival are enforced; failure waits without restoring functions', () => {
  const fresh = createBiomaskLifecycleV1('jungle');
  for (const [patch, reason] of [[{ busy: true }, 'busy'], [{ alive: false }, 'unavailable'],
    [{ grounded: false }, 'airborne'], [{ climbing: true }, 'climbing']]) {
    assert.equal(commandBiomaskV1(fresh, { type: 'remove' }, { ...actor, ...patch }).reason, reason);
  }
  const broken = damageBiomaskV1(fresh, { amount: 100, hit: 'head' }, actor).state;
  const waiting = stepBiomaskV1(broken, 2, { ...actor, grounded: false });
  assert.strictEqual(waiting.state, broken);
  assert.equal(biomaskOnlineV1(waiting.state), false);
  assert.equal(tick(waiting.state, 2).location, 'ground');
  const dead = stepBiomaskV1(broken, .1, { ...actor, alive: false });
  assert.equal(dead.state.location, 'ground');
  assert.equal(dead.state.condition, 0);
});

test('every in-progress phase survives JSON round-trip without replaying consumed cues', () => {
  for (const maskId of ['jungle', 'feral', 'custom:bone-mask']) {
    const fresh = createBiomaskLifecycleV1(maskId);
    const ops = [start(fresh, 'remove'), start(fresh, 'drop'),
      start(createBiomaskLifecycleV1(maskId, false), 'equip'), start(deposited(maskId), 'recover')];
    for (const initial of ops) {
      for (const age of [0, .2, .43, .49, .6, .73, .95, 1.09, 1.41, 1.6]) {
        const state = tick(initial, age), restored = roundtrip(state);
        assert.deepEqual(stepBiomaskV1(restored, .2, actor), stepBiomaskV1(state, .2, actor));
      }
    }
  }
});

test('checkpoint validation rejects identity replacement, malformed durability and contradictory physical state', () => {
  const base = createBiomaskLifecycleV1('jungle');
  for (const patch of [
    { version: 2 }, { maskId: 'feral' }, { condition: NaN }, { condition: Infinity },
    { condition: -1 }, { condition: 101 }, { condition: 0 }, { operation: undefined },
    { location: 'ground' }, { ground: { x: 1, y: 2 } },
    { operation: { kind: 'equip', elapsed: .4, destination: 'stowed', forced: false } },
    { operation: { kind: 'remove', elapsed: 2, destination: 'stowed', forced: false } },
  ]) assert.equal(normalizeBiomaskLifecycleV1({ ...base, ...patch }, 'jungle'), null);
  assert.equal(normalizeBiomaskLifecycleV1(undefined, 'jungle'), null);
  assert.equal(normalizeBiomaskLifecycleV1({ ...deposited(), ground: { x: 1, y: Infinity } }), null);
  const malicious = { ...base };
  Object.defineProperty(malicious, 'condition', { enumerable: true, get() { throw Error('must not inspect'); } });
  assert.equal(normalizeBiomaskLifecycleV1(malicious), null);
  assert.equal(normalizeBiomaskLifecycleV1(Object.assign(Object.create({ forged: true }), base)), null);
});

test('a failed installation before pipe connection emits no fictitious decompression', () => {
  const equipping = tick(start(createBiomaskLifecycleV1('jungle', false), 'equip'), .8);
  assert.equal(biomaskWornV1(equipping), true);
  const failed = damageBiomaskV1(equipping, { amount: 100, hit: 'head' }, actor).state;
  assert.equal(failed.operation.elapsed, biomaskLifecycleProfileV1('jungle').remove.disconnect);
  const removed = stepBiomaskV1(failed, 5, actor);
  assert.equal(types(removed).includes('air-release'), false);
  assert.equal(removed.state.location, 'ground');
});

test('a drop from a carried mask skips disconnection and preserves its condition', () => {
  const carried = { ...createBiomaskLifecycleV1('jungle', false), condition: 40 };
  const pending = start(carried, 'drop');
  assert.equal(pending.operation.fromStowed, true);
  assert.equal(pending.operation.elapsed, biomaskLifecycleProfileV1('jungle').remove.detach);
  const resumed = roundtrip(tick(pending, .2));
  assert.equal(resumed.operation.fromStowed, true);
  assert.equal(interruptBiomaskV1(resumed, actor).state.location, 'stowed');
  assert.equal(interruptBiomaskV1(resumed, actor).state.condition, 40);
  const output = stepBiomaskV1(resumed, 2, actor);
  assert.deepEqual(types(output), ['ground-impact']);
  assert.equal(output.state.condition, 40);
  assert.equal(output.state.location, 'ground');
  assert.equal(carried.location, 'stowed');
});

test('the stowed origin cannot be forged onto an early removal, installation or recovery', () => {
  const carried = createBiomaskLifecycleV1('jungle', false);
  const worn = createBiomaskLifecycleV1('jungle');
  for (const pending of [start(worn, 'remove'), start(worn, 'drop'), start(carried, 'equip'), start(deposited(), 'recover')]) {
    const forged = { ...pending, operation: { ...pending.operation, fromStowed: true } };
    assert.equal(normalizeBiomaskLifecycleV1(forged), null);
  }
  const pending = start(carried, 'drop');
  assert.equal(normalizeBiomaskLifecycleV1({ ...pending, operation: { ...pending.operation, fromStowed: false } }), null);
  assert.equal(normalizeBiomaskLifecycleV1({ ...pending, operation: { ...pending.operation, fromStowed: 'true' } }), null);
  assert.equal(start(worn, 'drop').operation.fromStowed, undefined);
});

test('bad clock and position inputs do not erase, repair or advance the item', () => {
  const pending = start(createBiomaskLifecycleV1('jungle'), 'drop');
  for (const delta of [NaN, Infinity, -Infinity, -.01]) {
    const output = stepBiomaskV1(pending, delta, actor);
    assert.equal(output.reason, 'invalid-clock');
    assert.strictEqual(output.state, pending);
  }
  const invalidActor = { ...actor, x: Infinity };
  assert.equal(stepBiomaskV1(pending, .5, invalidActor).reason, 'invalid-position');
  assert.equal(interruptBiomaskV1(pending, invalidActor).reason, 'invalid-position');
  assert.equal(commandBiomaskV1(createBiomaskLifecycleV1('jungle'), { type: 'drop' }, invalidActor).reason, 'invalid-position');
  assert.deepEqual(stepBiomaskV1(pending, 0, actor).events, []);
});

test('all archive boundaries distinguish legacy absence, explicit no-mask and actual electronic state', () => {
  for (const online of [true, false]) assert.equal(isBiomaskRuntimeConsistentV1(undefined, online), true);
  assert.equal(isBiomaskRuntimeConsistentV1(null, false), true);
  assert.equal(isBiomaskRuntimeConsistentV1(null, true), false);
  assert.equal(isBiomaskRuntimeConsistentV1(undefined, 'true'), false);
  const worn = createBiomaskLifecycleV1('jungle');
  assert.equal(isBiomaskRuntimeConsistentV1(worn, true), true);
  assert.equal(isBiomaskRuntimeConsistentV1(worn, false), false);
  const disconnected = tick(start(worn, 'remove'), .5);
  assert.equal(biomaskWornV1(disconnected), true);
  assert.equal(isBiomaskRuntimeConsistentV1(disconnected, false), true);
  assert.equal(isBiomaskRuntimeConsistentV1(disconnected, true), false);
  assert.equal(isBiomaskRuntimeConsistentV1({ ...worn, condition: 900 }, true), false);
});
