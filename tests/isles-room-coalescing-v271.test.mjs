import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {build} from 'esbuild';
import {createIslesRoomServerV1, loadIslesRoomV1} from '../scripts/serve-isles-room-v1.mjs';

const {module: roomModule, tuning, map} = await loadIslesRoomV1();
const bundle = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterPresentationV269";export * from "./app/game/isles/islesVocalProtocolV270";',
  resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const session = 'native-room-burst-v271';
const profile = M.buildIslesHunterAppearanceV269({appearance: {presetId: 'custom', bodyMorphId: 'classic', headStyleId: 'reference', skinId: 'ochre-mottle', biomaskId: 'jungle',
  dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic', armorTintId: 'bronze', trophyAdornmentId: 'skull-spine', laserColorId: 'crimson'},
  loadout: {armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['audio-decoy', 'motion-sensor']}, gauntletVariantId: 'jungle-hunter'});
assert.ok(profile);
const frame = {pose: 'idle', phase: 0, speed: 0, verticalVelocity: 0, maskWorn: true, weaponSlot: 0, aiming: false, aimAngle: 0,
  bladeExtension: 0, cloakProfile: 'surface-2010', cloakAmount: 0};
const appearance = (revision = 1) => ({v: 1, session, revision, profile});
const pose = (seq, t, extra = {}) => ({v: 1, session, revision: 1, seq, t, frame, ...extra});
const start = (seq, t, extra = {}) => ({v: 1, session, revision: 1, seq, t, action: 'start', cue: 'growl', variant: 2, duration: 1.6, maskClosed: true, ...extra});
const stop = (seq, t, extra = {}) => ({v: 1, session, revision: 1, seq, t, action: 'stop', ...extra});
const messages = result => result.outbound.map(delivery => delivery.message);
function setup() {
  const room = roomModule.createIslesRoomV1({map, net: tuning.net, runSpeed: tuning.movement.runSpeed, preyWanders: false});
  const id = room.join('Actor', 0, session).id, observer = room.join('Observer', 0, 'native-room-observer-v271').id;
  assert.ok(room.appearance(id, appearance(), 0));
  assert.equal(room.presentation(id, pose(1, 10), 1)?.packet.seq, 1);
  return {room, id, observer};
}
function queueBurst(room, id, voice = start(1, 10.9)) {
  assert.equal(room.presentation(id, pose(2, 10.1), 2)?.packet.seq, 2);
  assert.equal(room.presentation(id, pose(3, 10.9), 2.001), null);
  assert.equal(room.vocal(id, voice, 2.002), null);
}

test('a queued old-to-fresh burst retains the latest pose and source age, then emits pose before the live start', () => {
  const {room, id, observer} = setup();
  queueBurst(room, id);
  const replay = room.presentationReplay(2.002).find(message => message.t === 'presentation');
  assert.equal(replay.packet.seq, 3);
  assert.ok(Math.abs(replay.packet.ageMs - 102) < 1e-8, 'replay uses t=10.9 mapped to 1.9s, not its 2.001s receipt');
  assert.equal(replay.packet.baseline, true);
  assert.deepEqual(room.tick(2.039, .039).outbound, [], 'pose and voice retain the 40ms publication budget');
  const deliveries = room.tick(2.067, .028).outbound;
  assert.deepEqual(deliveries.map(delivery => [delivery.message.t, delivery.message.packet.seq]), [['presentation', 3], ['vocal', 1]]);
  assert.deepEqual(deliveries[1].audience, [id, observer]);
  assert.equal(deliveries[1].message.packet.t, 10.9, 'buffering cannot re-anchor the actual audio start');
  assert.deepEqual(room.tick(2.134, .067).outbound, [], 'a live start and a pose are each emitted once');
  assert.equal(room.presentationReplay(2.134).some(message => message.t === 'vocal'), false);
});

test('only the latest validated pose survives a room burst; invalid packets cannot overwrite it or open the budget', () => {
  const {room, id} = setup();
  assert.ok(room.presentation(id, pose(2, 10.1), 2));
  for (let seq = 3; seq <= 8; seq++) assert.equal(room.presentation(id, pose(seq, 10.89 + seq / 1000), 2 + seq / 1000), null);
  for (const [owner, packet, at] of [
    [id, pose(7, 10.99), 2.009], [id, pose(9, 10.1), 2.009], [id, pose(9, 10.99, {revision: 2}), 2.009],
    [id, pose(9, 10.99, {session: 'another-room-session'}), 2.009], ['unknown', pose(9, 10.99), 2.009],
    [id, pose(9, 10.99), 2.007], [id, pose(9, 10.99, {frame: {...frame, speed: Infinity}}), 2.1],
  ]) assert.equal(room.presentation(owner, packet, at), null);
  assert.equal(room.presentationReplay(2.009).find(message => message.t === 'presentation').packet.seq, 8);
  assert.deepEqual(messages(room.tick(2.067, .067)).map(message => message.packet.seq), [8]);
  assert.equal(room.presentation(id, pose(9, 11.07), 2.071), null);
  assert.deepEqual(room.tick(2.106, .039).outbound, []);
  assert.deepEqual(messages(room.tick(2.134, .028)).map(message => message.packet.seq), [9]);
});

test('a previously emitted required pose can release a voice despite a newer coalesced pose', () => {
  const {room, id} = setup();
  queueBurst(room, id);
  assert.equal(room.presentation(id, pose(4, 10.96), 2.045)?.packet.seq, 4);
  assert.equal(room.presentation(id, pose(5, 10.97), 2.05), null);
  const first = messages(room.tick(2.067, .017));
  assert.deepEqual(first.map(message => message.t), ['vocal'], 'seq4 already supplied the required fresh pose; seq5 must not starve audio');
  assert.equal(first[0].packet.seq, 1);
  assert.deepEqual(messages(room.tick(2.134, .067)).map(message => [message.t, message.packet.seq]), [['presentation', 5]]);
});

test('an immediate stop cancels a queued start and retains the reserved stop capacity', () => {
  const {room, id} = setup();
  queueBurst(room, id);
  assert.equal(room.vocal(id, stop(2, 10.91), 2.003)?.packet.action, 'stop');
  assert.equal(room.vocal(id, stop(3, 10.92), 2.004), null, 'one accepted start reserves one stop only');
  assert.deepEqual(messages(room.tick(2.067, .063)).map(message => message.t), ['presentation']);
  assert.equal(room.vocal(id, start(1, 11), 2.068), null, 'the cancelled start cannot replay with a newer t');
  assert.deepEqual(room.tick(2.134, .066).outbound, []);
});

test('queued starts expire by original source age or actual duration, and never revive after fresh poses', () => {
  for (const {voice, flushAt} of [{voice: start(1, 10.9), flushAt: 2.151}, {voice: start(1, 10.999, {duration: .025}), flushAt: 2.067}]) {
    const {room, id} = setup(); queueBurst(room, id, voice);
    assert.deepEqual(messages(room.tick(flushAt, flushAt - 2)).map(message => message.t), ['presentation']);
    assert.ok(room.presentation(id, pose(4, 11.2), 2.22));
    assert.equal(room.vocal(id, {...voice, t: 11.2}, 2.221), null, 'a consumed sequence cannot acquire a fresh timestamp');
    assert.deepEqual(room.tick(2.29, .07).outbound, []);
  }
});

test('the 250ms voice admission and 750ms pose freshness limits are still enforced', () => {
  for (const {latestT, voiceT} of [{latestT: 10.9, voiceT: 10.749}, {latestT: 10.1, voiceT: 11}]) {
    const {room, id} = setup();
    assert.ok(room.presentation(id, pose(2, 10.1), 2));
    assert.equal(room.presentation(id, pose(3, latestT), 2.001), null);
    assert.equal(room.vocal(id, start(1, voiceT), 2.002), null);
    assert.deepEqual(messages(room.tick(2.067, .067)).map(message => message.t), ['presentation']);
  }
});

test('a delayed live start is addressed only to its original seats; a late join gets a baseline and no voice history', () => {
  const {room, id, observer} = setup(); queueBurst(room, id);
  const late = room.join('Late', 2.05, 'native-room-late-v271').id;
  const deliveries = room.tick(2.067, 0).outbound;
  assert.deepEqual(deliveries[1].audience, [id, observer]);
  assert.equal(deliveries[1].audience.includes(late), false);
  assert.equal(room.presentationReplay(2.067).some(message => message.t === 'vocal'), false);
  assert.equal(room.presentationReplay(2.067).find(message => message.t === 'presentation').packet.baseline, true);
  assert.deepEqual(room.tick(2.134, .067).outbound, []);
});

test('appearance revision and actor departure discard pending pose and voice; departed audience seats are removed', () => {
  const revision = setup(); queueBurst(revision.room, revision.id);
  assert.equal(revision.room.appearance(revision.id, appearance(2), 2.01)?.t, 'appearance');
  assert.deepEqual(revision.room.tick(2.067, .057).outbound, []);
  assert.equal(revision.room.presentationReplay(2.067).some(message => message.t === 'presentation'), false);
  assert.equal(revision.room.presentation(revision.id, pose(4, 10.99), 2.068), null, 'old revision cannot restore a queued frame');
  assert.ok(revision.room.presentation(revision.id, pose(4, 11.08, {revision: 2}), 2.08));
  assert.equal(revision.room.vocal(revision.id, start(2, 11.08), 2.081), null);
  assert.ok(revision.room.vocal(revision.id, start(3, 11.08, {revision: 2}), 2.082));

  const departed = setup(); queueBurst(departed.room, departed.id); departed.room.leave(departed.id);
  assert.deepEqual(departed.room.tick(2.067, .067).outbound, []);
  assert.deepEqual(departed.room.presentationReplay(2.067), []);
  assert.equal(departed.room.vocal(departed.id, start(2, 11), 2.068), null);
  const audience = setup(); queueBurst(audience.room, audience.id); audience.room.leave(audience.observer);
  assert.deepEqual(audience.room.tick(2.067, .067).outbound[1].audience, [audience.id]);
});

test('at most one pending voice survives replacements; quota refusals consume it without spending a second flush token', () => {
  const replacement = setup(); queueBurst(replacement.room, replacement.id);
  for (let seq = 2; seq <= 4; seq++) assert.equal(replacement.room.vocal(replacement.id, start(seq, 10.9), 2.002), null);
  assert.deepEqual(messages(replacement.room.tick(2.067, .067)).map(message => [message.t, message.packet.seq]), [['presentation', 3], ['vocal', 4]]);
  assert.ok(replacement.room.vocal(replacement.id, stop(5, 10.97), 2.068), 'flushing a start does not spend its reserved stop');
  assert.ok(replacement.room.vocal(replacement.id, start(6, 11.12), 2.128), 'one token regenerates from the original admission, with no second charge at flush');

  const exhausted = setup(); queueBurst(exhausted.room, exhausted.id);
  for (let seq = 2; seq <= 5; seq++) assert.equal(exhausted.room.vocal(exhausted.id, start(seq, 10.9), 2.002), null);
  assert.deepEqual(messages(exhausted.room.tick(2.067, .067)).map(message => message.t), ['presentation'], 'denied fifth replacement invalidates the prior queued voice');
  assert.ok(exhausted.room.vocal(exhausted.id, stop(6, 10.97), 2.068));
});

test('older event sequences and wrong-session starts cannot erase the pending event, but a consumed newer invalid event can', () => {
  const preserved = setup(); queueBurst(preserved.room, preserved.id, start(2, 10.9));
  for (const packet of [stop(1, 10.91), start(2, 10.92), start(3, 10.92, {session: 'another-room-session'})]) {
    assert.equal(preserved.room.vocal(preserved.id, packet, 2.003), null);
  }
  assert.equal(messages(preserved.room.tick(2.067, .067)).at(-1).packet.seq, 2);
  const invalidated = setup(); queueBurst(invalidated.room, invalidated.id);
  assert.equal(invalidated.room.vocal(invalidated.id, start(2, 30), 2.003), null, 'new future event is consumed by the vocal store');
  assert.deepEqual(messages(invalidated.room.tick(2.067, .067)).map(message => message.t), ['presentation']);
});

test('a baseline replay reports source-mapped age even when the most recent receipt is old or carries baseline age', () => {
  const {room, id} = setup();
  assert.ok(room.presentation(id, pose(2, 10.1), 2));
  const older = room.presentationReplay(2.001).find(message => message.t === 'presentation');
  assert.ok(Math.abs(older.packet.ageMs - 901) < 1e-8, 'a new receipt cannot make t=10.1 fresh');
  assert.equal(room.presentation(id, pose(3, 10.2, {baseline: true, ageMs: 3000}), 2.002), null);
  const aged = room.presentationReplay(2.003).find(message => message.t === 'presentation');
  assert.ok(Math.abs(aged.packet.ageMs - 3001) < 1e-8);
  const observer = M.createIslesPresentationStoreV269(); observer.sync([{id, presentationSession: session}]);
  assert.ok(observer.appearance(id, appearance(), 7000));
  assert.ok(observer.presentation(id, aged.packet, 7000));
  assert.ok(Math.abs(observer.view(id, 7000).ageMs - 3001) < 1e-8);
  assert.equal(observer.view(id, 7000).fresh, false);
});

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(predicate, label) {
  const end = Date.now() + 3000;
  while (Date.now() < end) { const result = predicate(); if (result) return result; await delay(10); }
  throw new Error('timeout: ' + label);
}
async function connected(service, name, ownSession, sockets, hello = true) {
  const socket = new WebSocket('ws://127.0.0.1:' + service.server.address().port + '/isles'), received = [];
  sockets.push(socket); socket.addEventListener('message', event => received.push(JSON.parse(event.data)));
  await once(socket, 'open');
  const send = message => socket.send(JSON.stringify(message));
  const join = async () => { send({t: 'hello', protocol: 1, name, presentationSession: ownSession}); return until(() => received.find(message => message.t === 'welcome'), name); };
  const welcome = hello ? await join() : null;
  return {socket, received, send, join, id: welcome?.id};
}

test('the real WS service flushes pose before start on tick/join, excludes the late seat, and keeps source-aged replay', async () => {
  let now = 0;
  const service = await createIslesRoomServerV1({clock: () => now, preyWanders: false}), sockets = [];
  await new Promise(resolve => service.server.listen(0, '127.0.0.1', resolve));
  try {
    const a = await connected(service, 'Actor', session, sockets), b = await connected(service, 'Observer', 'native-room-ws-observer', sockets);
    const late = await connected(service, 'Late', 'native-room-ws-late', sockets, false);
    a.send({t: 'appearance', packet: appearance()}); now = 1; a.send({t: 'presentation', packet: pose(1, 10)});
    await until(() => b.received.some(message => message.t === 'presentation' && message.packet.seq === 1), 'established source clock');
    now = 2;
    a.send({t: 'presentation', packet: pose(2, 10.1)});
    a.send({t: 'presentation', packet: pose(3, 10.9)});
    a.send({t: 'vocal', packet: start(1, 10.9)});
    // This same-socket frame is processed after the voice, giving a transport receipt barrier.
    a.send({t: 'strike', seq: 1, target: 'barrier'});
    await until(() => a.received.some(message => message.t === 'strike-result' && message.seq === 1), 'voice queued in real WS handler');
    assert.equal(service.room.presentationReplay(2).find(message => message.t === 'presentation').packet.seq, 3);
    assert.equal(b.received.some(message => message.t === 'vocal'), false);
    now = 2.067;
    await late.join();
    await until(() => b.received.some(message => message.t === 'vocal'), 'ordered pending voice delivered');
    await until(() => late.received.some(message => message.t === 'presentation' && message.packet.baseline), 'late baseline');
    const bEvents = b.received.filter(message => message.t === 'presentation' || message.t === 'vocal');
    assert.deepEqual(bEvents.slice(-2).map(message => [message.t, message.packet.seq]), [['presentation', 3], ['vocal', 1]]);
    assert.equal(bEvents.at(-1).id, a.id);
    assert.equal(bEvents.at(-1).packet.t, 10.9);
    assert.equal(late.received.some(message => message.t === 'vocal' && message.packet.action === 'start'), false);
    const baseline = late.received.find(message => message.t === 'presentation' && message.packet.baseline);
    assert.ok(Math.abs(baseline.packet.ageMs - 167) < 1e-8);
    now = 2.134; await delay(90);
    assert.equal(b.received.filter(message => message.t === 'vocal').length, 1);
    assert.equal(late.received.some(message => message.t === 'vocal'), false);
  } finally { for (const socket of sockets) socket.close(); await service.stop(); }
});

test('the real WS service forwards a stop immediately while its cancelled pending start never escapes at the next tick', async () => {
  let now = 0;
  const service = await createIslesRoomServerV1({clock: () => now, preyWanders: false}), sockets = [];
  await new Promise(resolve => service.server.listen(0, '127.0.0.1', resolve));
  try {
    const a = await connected(service, 'Actor', session, sockets), b = await connected(service, 'Observer', 'native-room-ws-stop', sockets);
    a.send({t: 'appearance', packet: appearance()}); now = 1; a.send({t: 'presentation', packet: pose(1, 10)});
    await until(() => b.received.some(message => message.t === 'presentation'), 'established pose');
    now = 2;
    for (const packet of [pose(2, 10.1), pose(3, 10.9)]) a.send({t: 'presentation', packet});
    a.send({t: 'vocal', packet: start(1, 10.9)}); a.send({t: 'vocal', packet: stop(2, 10.91)});
    await until(() => b.received.some(message => message.t === 'vocal' && message.packet.action === 'stop'), 'stop bypasses delayed publication');
    assert.deepEqual(b.received.filter(message => message.t === 'vocal').map(message => message.packet.action), ['stop']);
    now = 2.067;
    await until(() => b.received.some(message => message.t === 'presentation' && message.packet.seq === 3), 'pending pose flush');
    await delay(80);
    assert.deepEqual(b.received.filter(message => message.t === 'vocal').map(message => message.packet.action), ['stop']);
  } finally { for (const socket of sockets) socket.close(); await service.stop(); }
});
