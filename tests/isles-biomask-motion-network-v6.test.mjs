import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import {createIslesRoomServerV1} from '../scripts/serve-isles-room-v1.mjs';

const bundle = await build({stdin: {contents: `
export * from './app/game/isles/islesBiomaskNetworkV3';
export * from './app/game/isles/islesHunterPresentationV269';
export * from './app/game/isles/islesRemoteHunterV269';
export * from './app/game/isles/islesRoomV1';
export * from './app/game/isles/islesRealtimeV1';
export * from './app/game/isles/islesNetClientV1';
export * from './app/game/systems/biomaskLifecycleV1';
`, resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false,
platform: 'node', format: 'esm', logLevel: 'silent'});
const G = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const clone = value => JSON.parse(JSON.stringify(value));
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const world = 'view:motion-v6-island', session = 'biomask-motion-v6-session';
const context = {x: 1048, y: 800, facing: 1, grounded: true, alive: true};
const motion = () => ({version: 6, vx: 17.123456789012345, vy: -19.333333333333332,
  lift: 1.75, vz: 3.141592653589793, angle: 1.123456789012345, spin: -2.75,
  age: .9876543212345679, remainder: .003456789012345678});
const resting = () => ({...motion(), vx: 0, vy: 0, lift: 0, vz: 0, spin: 0, age: 1.5, remainder: 0});
const ground = (state = motion()) => ({...G.createBiomaskLifecycleV1('jungle'), condition: 37,
  location: 'ground', ground: {x: 1048, y: 800}, ...(state ? {groundMotionV6: state} : {})});
const snapshot = (mask = ground(), paused = false) => ({world, paused, item: mask ? {mask,
  world: mask.ground || mask.operation?.ground ? world : null,
  elevation: mask.ground || mask.operation?.ground ? 2 : null} : null});
const packet = (snap = snapshot(), seq = 1, t = 10, extra = {}) => ({v: 1, session, revision: 1, seq, t, snapshot: snap, ...extra});
const appearance = {presetId: 'custom', bodyMorphId: 'classic', headStyleId: 'reference', skinId: 'ochre-mottle', biomaskId: 'jungle',
  dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic', armorTintId: 'bronze', trophyAdornmentId: 'none', laserColorId: 'crimson'};
const profile = G.buildIslesHunterAppearanceV269({appearance,
  loadout: {armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['audio-decoy', 'motion-sensor']},
  gauntletVariantId: 'jungle-hunter'});
assert.ok(profile);
const otherProfile = G.buildIslesHunterAppearanceV269({...profile, appearance: {...profile.appearance, biomaskId: 'wolf'}});
const frame = {pose: 'idle', phase: 0, speed: 0, verticalVelocity: 0, maskWorn: false, weaponSlot: 0,
  aiming: false, aimAngle: 0, bladeExtension: 0, cloakProfile: 'classic-1987', cloakAmount: 0};
function store() {
  const value = G.createIslesPresentationStoreV269();
  value.sync([{id: 'owner', presentationSession: session}]);
  assert(value.appearance('owner', {v: 1, session, revision: 1, profile}, 1000));
  assert(value.receivePresentation('owner', {v: 1, session, revision: 1, seq: 1, t: 10, frame}, 1000).accepted);
  return value;
}
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
async function until(read, label) {
  const end = Date.now() + 5000;
  while (Date.now() < end) { const result = read(); if (result) return result; await wait(15); }
  throw Error('timeout ' + label);
}

test('legacy packets keep their original fields and absent or null motion stays at rest', () => {
  for (const mask of [G.createBiomaskLifecycleV1('jungle'), ground(null)]) {
    const raw = packet(snapshot(mask)), clean = G.parseIslesBiomaskPacketV3(raw);
    assert.deepEqual(clean, raw);
    assert.equal('groundMotionV6' in clean.snapshot.item.mask, false);
    const encoded = JSON.stringify(clean);
    assert.equal(JSON.stringify(G.parseIslesBiomaskPacketV3(JSON.parse(encoded))), encoded);
    raw.snapshot.item.mask.groundMotionV6 = null;
    assert.deepEqual(G.parseIslesBiomaskPacketV3(raw), clean);
  }
  assert.deepEqual(G.parseIslesBiomaskPacketV3(packet(snapshot(null))), packet(snapshot(null)));
});

test('V6 transport retains exact rotation, velocities, lift and serialized fractional step', () => {
  const original = freeze(packet()), clean = G.parseIslesBiomaskPacketV3(original);
  assert.deepEqual(clean, original);
  assert.deepEqual(G.parseIslesBiomaskPacketV3(JSON.parse(JSON.stringify(original))), original);
  assert.notEqual(clean.snapshot.item.mask, original.snapshot.item.mask);
  assert.notEqual(clean.snapshot.item.mask.groundMotionV6, original.snapshot.item.mask.groundMotionV6);
  assert.notEqual(clean.snapshot.item.mask.ground, original.snapshot.item.mask.ground);
  clean.snapshot.item.mask.groundMotionV6.remainder = 0;
  clean.snapshot.item.mask.groundMotionV6.angle = 0;
  clean.snapshot.item.mask.condition = 100;
  assert.deepEqual(original.snapshot.item.mask, ground());
});

test('recovery carries the resting angle across the pickup transfer without keeping ground motion on the carried item', () => {
  const started = G.commandBiomaskV1(ground(resting()), {type: 'recover'}, context);
  assert(started.accepted);
  const before = G.parseIslesBiomaskPacketV3(packet(snapshot(started.state))).snapshot.item.mask;
  assert.equal(before.operation.groundAngleV6, resting().angle);
  assert.deepEqual(before.groundMotionV6, resting());
  const elapsed = G.biomaskLifecycleProfileV1('jungle').recover.pickup + .01;
  const carried = G.stepBiomaskV1(started.state, elapsed, context).state;
  assert.equal(carried.location, 'stowed');
  assert.equal(carried.groundMotionV6, undefined);
  const after = G.parseIslesBiomaskPacketV3(packet(snapshot(carried))).snapshot.item.mask;
  assert.equal(after.operation.groundAngleV6, resting().angle);
  assert.equal(after.condition, 37);
  assert.equal(after.groundMotionV6, undefined);
});

test('closed V6 shapes refuse damage, owner, source and repair instructions at every new boundary', () => {
  const changes = [
    p => {p.target = 'local-mask';},
    p => {p.snapshot.item.mask.owner = 'local-owner';},
    p => {p.snapshot.item.mask.groundMotionV6.damage = 100;},
    p => {p.snapshot.item.mask.groundMotionV6.repair = true;},
    p => {p.snapshot.item.mask.groundMotionV6.command = 'recover';},
    p => {p.snapshot.item.mask.groundMotionV6.source = 'https://invalid/physics';},
    p => {p.snapshot.item.mask.groundMotionV6.ground = {x: 0, y: 0};},
    p => {p.snapshot.item.mask.groundMotionV6.toJSON = () => motion();},
  ];
  for (const change of changes) {
    const value = packet(); change(value);
    assert.equal(G.parseIslesBiomaskPacketV3(value), null);
  }
  const recovering = G.commandBiomaskV1(ground(resting()), {type: 'recover'}, context).state;
  const withAction = packet(snapshot(recovering));
  withAction.snapshot.item.mask.operation.action = 'damage-other-mask';
  assert.equal(G.parseIslesBiomaskPacketV3(withAction), null);
});

test('invalid motion, future versions and impossible operation combinations cannot replace an admitted item condition', () => {
  const view = store(), admitted = packet();
  assert(view.biomask('owner', admitted, 1000));
  const expected = clone(view.view('owner', 1200).biomask);
  const changes = [
    p => {p.v = 2;},
    p => {p.snapshot.item.mask.version = 2;},
    p => {p.snapshot.item.mask.groundMotionV6.version = 7;},
    p => {delete p.snapshot.item.mask.groundMotionV6.remainder;},
    p => {p.snapshot.item.mask.groundMotionV6.vx = NaN;},
    p => {p.snapshot.item.mask.groundMotionV6.vy = Infinity;},
    p => {p.snapshot.item.mask.groundMotionV6.vx = 180; p.snapshot.item.mask.groundMotionV6.vy = 1;},
    p => {p.snapshot.item.mask.groundMotionV6.lift = -.1;},
    p => {p.snapshot.item.mask.groundMotionV6.lift = 48.01;},
    p => {p.snapshot.item.mask.groundMotionV6.vz = -600.01;},
    p => {p.snapshot.item.mask.groundMotionV6.angle = Math.PI + .01;},
    p => {p.snapshot.item.mask.groundMotionV6.spin = 8.01;},
    p => {p.snapshot.item.mask.groundMotionV6.age = 3.01;},
    p => {p.snapshot.item.mask.groundMotionV6.remainder = 1 / 120;},
    p => {p.snapshot.item.mask.groundMotionV6.remainder = -.001;},
    p => {p.snapshot.item.mask.groundMotionV6 = [];},
    p => {p.snapshot.item.mask.location = 'worn'; p.snapshot.item.mask.ground = null;},
  ];
  for (const change of changes) {
    const value = packet(snapshot(), 2, 10.1); change(value);
    assert.equal(G.parseIslesBiomaskPacketV3(value), null);
    assert.equal(view.biomask('owner', value, 1100), false);
    assert.deepEqual(view.view('owner', 1200).biomask, expected);
  }
  const movingRecovery = packet(snapshot(ground()), 2, 10.1);
  movingRecovery.snapshot.item.mask.operation = {kind: 'recover', elapsed: .1, destination: 'stowed', forced: false,
    ground: {x: 1048, y: 800}, groundAngleV6: motion().angle};
  assert.equal(G.parseIslesBiomaskPacketV3(movingRecovery), null);
  const mismatch = packet(snapshot(G.commandBiomaskV1(ground(resting()), {type: 'recover'}, context).state));
  mismatch.snapshot.item.mask.operation.groundAngleV6 = 0;
  assert.equal(G.parseIslesBiomaskPacketV3(mismatch), null);
  const nonRecovery = G.commandBiomaskV1(G.createBiomaskLifecycleV1('jungle'), {type: 'remove'}, context).state;
  nonRecovery.operation.groundAngleV6 = 0;
  assert.equal(G.parseIslesBiomaskPacketV3(packet(snapshot(nonRecovery))), null);
});

test('accessors and exotic motion records are refused before a getter or serializer can run', () => {
  let calls = 0;
  const accessor = (target, key) => Object.defineProperty(target, key, {enumerable: true, configurable: true,
    get() { calls++; throw Error('untrusted accessor'); }});
  for (const place of [
    p => accessor(p.snapshot.item.mask, 'groundMotionV6'),
    p => accessor(p.snapshot.item.mask.groundMotionV6, 'angle'),
    p => accessor(p.snapshot.item.mask.groundMotionV6, 'remainder'),
  ]) {
    const value = packet(); place(value);
    assert.equal(G.parseIslesBiomaskPacketV3(value), null);
  }
  const recovering = packet(snapshot(G.commandBiomaskV1(ground(resting()), {type: 'recover'}, context).state));
  accessor(recovering.snapshot.item.mask.operation, 'groundAngleV6');
  assert.equal(G.parseIslesBiomaskPacketV3(recovering), null);
  const hidden = packet(); Object.defineProperty(hidden.snapshot.item.mask.groundMotionV6, 'angle', {value: 1, enumerable: false});
  assert.equal(G.parseIslesBiomaskPacketV3(hidden), null);
  const symbolic = packet(); symbolic.snapshot.item.mask.groundMotionV6[Symbol('owner')] = 'local-owner';
  assert.equal(G.parseIslesBiomaskPacketV3(symbolic), null);
  const inherited = packet(); Object.setPrototypeOf(inherited.snapshot.item.mask.groundMotionV6, {owner: 'local-owner'});
  assert.equal(G.parseIslesBiomaskPacketV3(inherited), null);
  const cycle = packet(); cycle.snapshot.item.mask.groundMotionV6.vx = cycle;
  assert.equal(G.parseIslesBiomaskPacketV3(cycle), null);
  const trapped = packet(); trapped.snapshot.item.mask.groundMotionV6 = new Proxy({}, {getPrototypeOf() {throw Error('metadata trap');}});
  assert.equal(G.parseIslesBiomaskPacketV3(trapped), null);
  assert.equal(calls, 0);
  const inert = packet(); inert.snapshot.item.mask.groundMotionV6 = Object.assign(Object.create(null), motion());
  assert.deepEqual(G.parseIslesBiomaskPacketV3(inert).snapshot.item.mask.groundMotionV6, motion());
});

test('UTF-8 packet budgets reserve 512 bytes for V6 while enforcing the complete envelope and the legacy ceiling', () => {
  const value = packet(), island = '界'.repeat(160);
  value.session = 'a'.repeat(64); value.revision = 2147483647; value.seq = 2147483647;
  value.t = 999999999.1234568; value.baseline = true; value.ageMs = 60000;
  value.snapshot.world = island; value.snapshot.item.world = island;
  value.snapshot.item.elevation = 2.123456789012345;
  Object.assign(value.snapshot.item.mask, {maskId: '界'.repeat(256), condition: 37.123456789012345,
    ground: {x: 1048.1234567890123, y: 800.1234567890123}});
  const bytes = item => Buffer.byteLength(JSON.stringify(item), 'utf8');
  assert(bytes(value) > 2048 && bytes(value) <= 2560);
  assert.deepEqual(G.parseIslesBiomaskPacketV3(value), value);
  const legacy = clone(value); delete legacy.snapshot.item.mask.groundMotionV6;
  assert(bytes(legacy) > 2048);
  assert(G.parseIslesBiomaskSnapshotV3(legacy.snapshot));
  assert.equal(G.parseIslesBiomaskPacketV3(legacy), null);
  legacy.snapshot.item.mask.groundMotionV6 = null;
  assert.equal(G.parseIslesBiomaskPacketV3(legacy), null, 'a null legacy field grants no extra budget');
  value.snapshot.world = value.snapshot.item.world = '界'.repeat(121) + '\ud800'.repeat(39);
  assert(bytes(value.snapshot) <= 2560 && bytes(value) > 2560);
  assert(G.parseIslesBiomaskSnapshotV3(value.snapshot));
  assert.equal(G.parseIslesBiomaskPacketV3(value), null, 'packet metadata counts in the total');
  value.snapshot.world = value.snapshot.item.world = '\ud800'.repeat(160);
  assert.equal(G.parseIslesBiomaskSnapshotV3(value.snapshot), null);
});

test('confirmed motion samples are held without interpolating ground, predicting a bounce or consuming remainder', () => {
  const track = G.createIslesBiomaskTrackV3(), first = packet(), second = packet(snapshot(), 2, 10.1);
  second.snapshot.item.mask.ground = {x: 1050, y: 799};
  Object.assign(second.snapshot.item.mask.groundMotionV6, {angle: .6, age: 1.1, lift: 0, vz: 0, remainder: .001});
  assert(G.receiveIslesBiomaskTrackV3(track, first, 'jungle', 1000, -9000));
  assert(G.receiveIslesBiomaskTrackV3(track, second, 'jungle', 1100, -9000));
  assert.deepEqual(G.viewIslesBiomaskTrackV3(track, 1200).snapshot, first.snapshot);
  assert.deepEqual(G.viewIslesBiomaskTrackV3(track, 1250).snapshot, second.snapshot);
  assert.deepEqual(G.viewIslesBiomaskTrackV3(track, 50000).snapshot, second.snapshot);
  const resumed = clone(G.viewIslesBiomaskTrackV3(track, 50000).snapshot);
  assert.equal(resumed.item.mask.condition, 37);
  const future = packet(snapshot(), 3, 1000);
  assert.equal(G.receiveIslesBiomaskTrackV3(track, future, 'jungle', 1200, -9000), false);
  assert.equal(track.seq, 2);
});

test('pause and late baseline preserve sleeping angle and exact moving state without manufacturing events', () => {
  for (const state of [motion(), resting()]) {
    const track = G.createIslesBiomaskTrackV3();
    const baseline = packet(snapshot(ground(state), true), 8, 10, {baseline: true, ageMs: 2000});
    assert(G.receiveIslesBiomaskTrackV3(track, baseline, 'jungle', 3000));
    const seen = G.viewIslesBiomaskTrackV3(track, 90000);
    assert.deepEqual(seen.snapshot, baseline.snapshot);
    assert.equal(seen.seq, 8);
    assert.equal('events' in seen.snapshot, false);
    assert.equal('contacts' in seen.snapshot.item.mask.groundMotionV6, false);
    seen.snapshot.item.mask.groundMotionV6.angle = 0;
    assert.deepEqual(G.viewIslesBiomaskTrackV3(track, 90001).snapshot, baseline.snapshot);
  }
});

test('membership and clone boundaries isolate foreign condition and motion from the local owned state', () => {
  const local = freeze(snapshot()), before = JSON.stringify(local), view = store();
  assert(view.biomask('owner', packet(local), 1000));
  assert.equal(view.biomask('stranger', packet(snapshot(), 2, 10.1), 1100), false);
  assert.equal(view.biomask('owner', packet(snapshot(), 2, 10.1, {session: 'another-motion-session'}), 1100), false);
  const foreignIdentity = packet(snapshot(), 2, 10.1); foreignIdentity.snapshot.item.mask.maskId = 'wolf';
  assert.equal(view.biomask('owner', foreignIdentity, 1100), false);
  const damagedRemote = packet(snapshot(), 2, 10.1); damagedRemote.snapshot.item.mask.condition = 0;
  assert(view.biomask('owner', damagedRemote, 1100));
  const remote = view.view('owner', 1300).biomask.snapshot;
  assert.equal(remote.item.mask.condition, 0);
  remote.item.mask.condition = 100; remote.item.mask.ground.x = 0;
  remote.item.mask.groundMotionV6.vx = 0; remote.item.mask.groundMotionV6.remainder = 0;
  assert.deepEqual(view.view('owner', 1300).biomask.snapshot, damagedRemote.snapshot);
  assert.equal(JSON.stringify(local), before);
});

test('remote ground geometry receives its own motion copy while the native bitmap and world anchor remain stable', () => {
  const view = store(), local = freeze(snapshot());
  assert(view.biomask('owner', packet(local), 1000));
  const input = {id: 'owner', state: {x: 5, y: 2, z: 5, facing: 1, cloaked: false, health: 100},
    presentation: freeze(view.view('owner', 1200)), nowMs: 1200, seconds: 7, yaw: 0, world};
  const mapper = G.createIslesRemoteHuntersV269(), entities = mapper.entities(input);
  assert.equal(entities.length, 2);
  const piece = entities[1];
  assert.equal(piece.id, 'remote-biomask:owner');
  assert.equal(piece.biomaskOwnerId, 'remote:owner');
  assert.deepEqual([piece.x, piece.y, piece.z], [1048 / 160, 2, 800 / 160]);
  assert.deepEqual(piece.biomaskMotionV6, motion());
  assert.notEqual(piece.biomaskMotionV6, input.presentation.biomask.snapshot.item.mask.groundMotionV6);
  assert.equal(piece.hunterFrame.biomaskV1.groundMotionV6, undefined, 'scene geometry owns lift and rotation once');
  assert.deepEqual(piece.hunterFrame.biomaskV1.ground, {x: 192, y: 436});
  for (const command of ['damage', 'repair', 'command', 'recover']) assert.equal(command in piece, false);
  piece.biomaskMotionV6.angle = -1; piece.biomaskMotionV6.remainder = 0;
  piece.hunterFrame.biomaskV1.condition = 100;
  const moved = mapper.entities({...input, state: {...input.state, x: 1000, z: 1000}, yaw: 2});
  assert.deepEqual(moved[1].biomaskMotionV6, motion());
  assert.deepEqual([moved[1].x, moved[1].y, moved[1].z], [1048 / 160, 2, 800 / 160]);
  assert.deepEqual(local, snapshot());
  assert.equal(mapper.entities({...input, world: 'another-island'}).length, 1);
});

test('room and realtime decoders carry the same read-only V6 payload and reject actor-targeted material commands', () => {
  const value = packet();
  assert.deepEqual(G.parseIslesClientMessageV1(JSON.stringify({t: 'biomask', packet: value})), {t: 'biomask', packet: value});
  assert.deepEqual(G.parseIslesServerMessageV1(JSON.stringify({t: 'biomask', id: 'owner', packet: value})), {t: 'biomask', id: 'owner', packet: value});
  assert.deepEqual(G.islesRealtimeParseV1('biomask', {from: 'owner', packet: value}), {type: 'biomask', from: 'owner', packet: value});
  assert.equal(G.parseIslesClientMessageV1(JSON.stringify({t: 'biomask', id: 'local-owner', packet: value})), null);
  assert.equal(G.islesRealtimeParseV1('biomask', {from: 'owner', target: 'local-owner', packet: value}), null);
  for (const kind of ['damage-biomask', 'impulse-biomask', 'repair-biomask', 'recover-biomask']) {
    assert.equal(G.parseIslesClientMessageV1(JSON.stringify({t: kind, target: 'local-owner', amount: 100})), null);
    assert.equal(G.islesRealtimeParseV1(kind, {from: 'owner', target: 'local-owner', amount: 100}), null);
  }
});

test('actual room clients relay V6 motion, paused resume and a sleeping late baseline without replaying sound or modifying local wear', async () => {
  const service = await createIslesRoomServerV1({preyWanders: false});
  await new Promise(resolve => service.server.listen(0, '127.0.0.1', resolve));
  const url = `ws://127.0.0.1:${service.server.address().port}/isles`, clients = [];
  const connect = name => {const client = G.createIslesNetClientV1(url, name, () => {}); clients.push(client); return client;};
  const local = freeze(snapshot()), before = JSON.stringify(local);
  try {
    const owner = connect('V6 owner'), observer = connect('V6 observer');
    await until(() => owner.status === 'open' && observer.status === 'open', 'two production sockets');
    assert(owner.sendAppearance(profile)); assert(observer.sendAppearance(otherProfile));
    assert(owner.sendPresentation(frame)); assert(observer.sendPresentation({...frame, maskWorn: true}));
    assert(owner.sendBiomask(local));
    await until(() => observer.presentation(owner.id)?.biomask, 'moving shell received');
    assert.deepEqual(observer.presentation(owner.id).biomask.snapshot, local);
    assert.equal(observer.sendBiomask(local), false, 'another profile cannot acquire the owned shell');
    const renderCopy = observer.presentation(owner.id).biomask.snapshot;
    renderCopy.item.mask.groundMotionV6.vx = 0; renderCopy.item.mask.condition = 100;
    assert.deepEqual(observer.presentation(owner.id).biomask.snapshot, local);
    await wait(85); assert(owner.sendBiomask(snapshot(ground(), true)));
    await until(() => observer.presentation(owner.id)?.biomask?.snapshot.paused, 'pause received');
    assert.deepEqual(observer.presentation(owner.id).biomask.snapshot.item.mask.groundMotionV6, motion());
    const sleep = ground(resting()); sleep.condition = 0;
    await wait(85); assert(owner.sendBiomask(snapshot(sleep)));
    await until(() => observer.presentation(owner.id)?.biomask?.snapshot.item.mask.condition === 0, 'sleep received');
    const late = connect('V6 late observer');
    await until(() => late.status === 'open' && late.presentation(owner.id)?.biomask, 'sleeping late baseline');
    assert.deepEqual(late.presentation(owner.id).biomask.snapshot.item.mask, sleep);
    assert.equal(late.biomaskSfx(owner.id)?.batch ?? null, null);
    const retired = owner.id; owner.close();
    await until(() => observer.presentation(retired) === null, 'retired owner removed');
    const resumed = connect('V6 owner resumed'); await until(() => resumed.status === 'open', 'resumed socket');
    assert(resumed.sendAppearance(profile)); assert(resumed.sendPresentation(frame));
    assert(resumed.sendBiomask(snapshot(sleep)));
    await until(() => observer.presentation(resumed.id)?.biomask, 'resumed exact baseline');
    assert.deepEqual(observer.presentation(resumed.id).biomask.snapshot.item.mask, sleep);
    assert.equal(observer.biomaskSfx(resumed.id)?.batch ?? null, null);
    assert.equal(JSON.stringify(local), before);
  } finally {for (const client of clients) client.close(); await service.stop();}
});
