import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesRealtimeV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const STATE = {x: 10, y: 2, z: 20, facing: 0.5, cloaked: true, health: 200, riding: null, inside: null};

/** A fake Realtime server: one channel per topic, presence kept per key, broadcasts to the others (self: false). */
function fakeHub() {
  const sockets = [], presence = new Map();
  const deliver = (socket, frame) => socket.onmessage?.({data: JSON.stringify(frame)});
  return {
    sockets,
    open(url) {
      assert.match(url, /^wss:\/\/example\.supabase\.co\/realtime\/v1\/websocket\?apikey=pk&vsn=1\.0\.0$/);
      const socket = {readyState: 1, topic: null, key: null, sent: [], onopen: null, onmessage: null, onclose: null, onerror: null,
        send(data) {
          const frame = JSON.parse(data); this.sent.push(frame);
          if (frame.event === 'phx_join') {
            this.topic = frame.topic; this.key = frame.payload.config.presence.key;
            deliver(this, {topic: frame.topic, event: 'phx_reply', ref: frame.ref, payload: {status: 'ok', response: {}}});
          } else if (frame.event === 'presence') {
            presence.set(this.key, {metas: [frame.payload.payload]});
            const state = Object.fromEntries([...presence].filter(([key]) => sockets.some(s => s.key === key && s.topic === this.topic)));
            deliver(this, {topic: this.topic, event: 'presence_state', payload: state});
            for (const other of sockets) if (other !== this && other.topic === this.topic) deliver(other, {topic: this.topic, event: 'presence_diff', payload: {joins: {[this.key]: presence.get(this.key)}, leaves: {}}});
          } else if (frame.event === 'broadcast') {
            for (const other of sockets) if (other !== this && other.topic === this.topic) deliver(other, {topic: this.topic, event: 'broadcast', payload: frame.payload});
          }
        },
        close() {
          if (this.readyState === 3) return;
          this.readyState = 3;
          for (const other of sockets) if (other !== this && other.topic === this.topic && this.key) deliver(other, {topic: this.topic, event: 'presence_diff', payload: {joins: {}, leaves: {[this.key]: {}}}});
          presence.delete(this.key); this.onclose?.();
        }};
      sockets.push(socket);
      queueMicrotask(() => socket.onopen?.());
      return socket;
    },
  };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

test('room codes: six unambiguous characters, typed codes cleaned, and the code gives the seed of the world', () => {
  let n = 0;
  const code = R.islesRoomCodeV1(() => (n++ * 0.37) % 1);
  assert.equal(code.length, 6);
  assert.ok([...code].every(char => R.ISLES_ROOM_ALPHABET_V1.includes(char)) && !/[O0I1]/.test(R.ISLES_ROOM_ALPHABET_V1));
  assert.equal(R.islesRoomCodeParseV1(' ab c2d3 '), 'ABC2D3');
  assert.equal(R.islesRoomCodeParseV1('ABCD0F'), null, 'pas de zéro');
  assert.equal(R.islesRoomCodeParseV1('ABC'), null);
  assert.equal(R.islesRoomSeedV1('ABC2D3'), R.islesRoomSeedV1('ABC2D3'));
  assert.notEqual(R.islesRoomSeedV1('ABC2D3'), R.islesRoomSeedV1('ABC2D4'));
  assert.ok(R.islesRoomSeedV1('ZZZZZZ') >= 1 && R.islesRoomSeedV1('ZZZZZZ') <= 99999);
});

test('every message is checked: types, bounds of the numbers, lengths of the texts', () => {
  assert.deepEqual(R.islesRealtimeParseV1('state', {from: 'a', t: 1, state: STATE}), {type: 'state', from: 'a', t: 1, state: STATE});
  for (const bad of [{...STATE, x: Infinity}, {...STATE, x: 1e9}, {...STATE, cloaked: 'oui'}, {...STATE, riding: 'x'.repeat(65)}, {...STATE, health: 'beaucoup'}]) {
    assert.equal(R.islesRealtimeParseV1('state', {from: 'a', t: 1, state: bad}), null);
  }
  assert.deepEqual(R.islesRealtimeParseV1('kill', {from: 'a', target: '12:4:d:0:1', kind: 'person'}), {type: 'kill', from: 'a', target: '12:4:d:0:1', kind: 'person'});
  assert.equal(R.islesRealtimeParseV1('kill', {from: 'a', target: 'x', kind: 'hunter'}), null, 'pas de tir ami');
  assert.equal(R.islesRealtimeParseV1('clock', {from: 'a', seconds: -5}), null);
  assert.equal(R.islesRealtimeParseV1('event', {from: 'a', id: ''}), null);
  assert.equal(R.islesRealtimeParseV1('state', {t: 1, state: STATE}), null, 'sans expéditeur');
  assert.equal(R.islesRealtimeParseV1('nimporte', {from: 'a'}), null);
});

test('presence: the hunters, the eldest first; a diff adds and removes; the remote view is interpolated in the past', () => {
  const state = {b: {metas: [{name: 'Bravo', joinedAt: 20}]}, a: {metas: [{name: 'Alpha', joinedAt: 10}]}, bad: 'x'};
  assert.deepEqual(R.islesRealtimePresenceV1(state).map(h => h.id), ['a', 'b']);
  const next = R.islesRealtimePresenceDiffV1(state, {joins: {c: {metas: [{name: 'Charlie', joinedAt: 5}]}}, leaves: {a: {}}});
  assert.deepEqual(R.islesRealtimePresenceV1(next).map(h => h.name), ['Charlie', 'Bravo']);
  const samples = [{at: 1000, state: {...STATE, x: 0, facing: 3}}, {at: 1100, state: {...STATE, x: 10, facing: -3}}];
  const mid = R.islesRealtimeInterpolateV1(samples, 1200, 150);
  assert.equal(mid.x, 5);
  assert.ok(Math.abs(mid.facing - (3 + (2 * Math.PI - 6) / 2)) < 1e-9, 'le plus court chemin pour tourner');
  assert.equal(R.islesRealtimeInterpolateV1(samples, 900, 150).x, 0);
  assert.equal(R.islesRealtimeInterpolateV1(samples, 5000, 150).x, 10);
});

test('two hunters in a room: they see each other, the eldest gives the clock, states, kills and events go across; a seventh finds the room full', async () => {
  const hub = fakeHub();
  let now = 1000;
  const make = (id, name) => R.createIslesRealtimeClientV1({projectUrl: 'https://example.supabase.co', publishableKey: 'pk', code: 'ABC2D3', id, name,
    open: url => hub.open(url), clock: () => now, setInterval: () => 0, clearInterval: () => {}});
  const a = make('a', 'Alpha'); await tick(); now += 10;
  const b = make('b', 'Bravo'); await tick();
  assert.deepEqual([a.status, b.status], ['open', 'open']);
  assert.equal(hub.sockets[0].sent[0].topic, 'realtime:isles:ABC2D3');
  assert.deepEqual(a.hunters().map(h => h.name), ['Alpha', 'Bravo']);
  assert.deepEqual([a.eldest(), b.eldest()], [true, false]);
  // States, interpolated 150 ms in the past.
  for (let i = 0; i < 3; i++) { now += 100; a.send({type: 'state', t: i, state: {...STATE, x: i * 10}}); }
  const seen = b.remotes(now);
  assert.deepEqual(seen.map(r => [r.id, r.name]), [['a', 'Alpha']]);
  assert.ok(seen[0].state.x > 0 && seen[0].state.x < 20);
  assert.deepEqual(a.remotes(now), [], 'pas de soi-même');
  a.send({type: 'kill', target: 'leg:hales-pride', kind: 'animal'});
  a.send({type: 'clock', seconds: 3600});
  a.send({type: 'event', id: 'eruption-ember'});
  assert.deepEqual(b.take().map(m => m.type), ['kill', 'clock', 'event']);
  assert.deepEqual(b.take(), []);
  // Seven in the room: the seventh is refused and leaves.
  const more = [];
  for (const id of ['c', 'd', 'e', 'f', 'g']) { now += 10; more.push(make(id, id.toUpperCase())); await tick(); }
  assert.equal(more[3].status, 'open', 'le sixième entre');
  assert.equal(more[4].status, 'full', 'le septième trouve la salle pleine');
  assert.equal(a.hunters().length, 6);
  // The eldest leaves: the next one gives the clock; its states are forgotten.
  a.close();
  assert.equal(b.eldest(), true);
  assert.deepEqual(b.remotes(now).map(r => r.id), []);
});

test('step B: friendly fire and blows between hunters go through the room, checked on both ends', async () => {
  assert.deepEqual(R.islesRealtimeParseV1('roomCombat', {from: 'a', friendlyFire: true}), {type: 'roomCombat', from: 'a', friendlyFire: true});
  assert.equal(R.islesRealtimeParseV1('roomCombat', {from: 'a', friendlyFire: 'oui'}), null);
  assert.deepEqual(R.islesRealtimeParseV1('hunterHit', {from: 'a', to: 'b', damage: 40, weapon: 'blade'}), {type: 'hunterHit', from: 'a', to: 'b', damage: 40, weapon: 'blade'});
  for (const bad of [{to: 'a'}, {damage: 0}, {damage: 1e9}, {weapon: 'fusil'}]) assert.equal(R.islesRealtimeParseV1('hunterHit', {from: 'a', to: 'b', damage: 40, weapon: 'blade', ...bad}), null);
  const hub = fakeHub();
  let now = 1000;
  const make = (id, name) => R.createIslesRealtimeClientV1({projectUrl: 'https://example.supabase.co', publishableKey: 'pk', code: 'FF2D3Q', id, name,
    open: url => hub.open(url), clock: () => now, setInterval: () => 0, clearInterval: () => {}});
  const a = make('a', 'Alpha'); await tick(); now += 10;
  const b = make('b', 'Bravo'); await tick();
  assert.equal(a.send({type: 'roomCombat', friendlyFire: true}), true);
  assert.equal(a.send({type: 'hunterHit', to: 'b', damage: 40, weapon: 'blade'}), true);
  assert.equal(a.send({type: 'hunterHit', to: 'b', damage: 40, weapon: 'fusil'}), false);
  assert.deepEqual(b.take(), [{type: 'roomCombat', from: 'a', friendlyFire: true}, {type: 'hunterHit', from: 'a', to: 'b', damage: 40, weapon: 'blade'}]);
});
