import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesRealtimeV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const ROOM = JSON.parse(readFileSync(new URL('../app/game/data/islesRoomV1.json', import.meta.url), 'utf8'));
const STATE = {x: 10, y: 2, z: 20, facing: 0.5, cloaked: false, health: 200, riding: null, inside: null};
const HUNTERS = [{id: 'a', name: 'Alpha', joinedAt: 1}, {id: 'b', name: 'Bravo', joinedAt: 2}, {id: 'c', name: 'Charlie', joinedAt: 3}];

/** A fake Realtime server: one channel per topic, presence kept per key, broadcasts to the others (self: false). */
function fakeHub() {
  const sockets = [], presence = new Map();
  const deliver = (socket, frame) => socket.onmessage?.({data: JSON.stringify(frame)});
  return {
    sockets,
    open() {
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
        close() { this.readyState = 3; presence.delete(this.key); this.onclose?.(); }};
      sockets.push(socket);
      queueMicrotask(() => socket.onopen?.());
      return socket;
    },
    /** Sends a raw broadcast as if from a modified client (nothing checked on the way). */
    inject(topic, event, payload) { for (const s of sockets) if (s.topic === topic) deliver(s, {topic, event: 'broadcast', payload: {type: 'broadcast', event, payload}}); },
  };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
const mission = (from, id, step, status) => ({type: 'mission', from, mission: id, step, status});
const say = (from, phrase) => ({type: 'say', from, phrase});

test('room data: a closed list of at most 8 French phrases with unique ids, a killer share above half, a range in metres', () => {
  const phrases = ROOM.say.phrases;
  assert.ok(phrases.length > 0 && phrases.length <= R.ISLES_ROOM_MAX_PHRASES_V1);
  assert.equal(new Set(phrases.map(p => p.id)).size, phrases.length);
  for (const label of ['Ici', 'Proie en vue', 'Attends', 'Repli', 'Bien chassé']) assert.ok(phrases.some(p => p.text === label), label);
  assert.ok(ROOM.trophy.killerShare > 0.5 && ROOM.trophy.killerShare <= 1);
  assert.ok(ROOM.trophy.rangeMeters > 0);
  assert.ok(ROOM.say.minIntervalMs >= 1000, 'au plus une phrase par seconde');
  assert.deepEqual(R.ISLES_ROOM_RULES_V1, ROOM);
});

test('the new messages are checked: types, bounds, lengths, the closed list; the killer is always the sender', () => {
  const P = R.islesRealtimeParseV1;
  assert.deepEqual(P('mission', {from: 'a', mission: 'I-MP-02', step: 1, status: 'step'}), mission('a', 'I-MP-02', 1, 'step'));
  for (const bad of [{mission: '', step: 0, status: 'started'}, {mission: 'x'.repeat(33), step: 0, status: 'started'}, {mission: 'I-MP-02', step: -1, status: 'step'},
    {mission: 'I-MP-02', step: 1.5, status: 'step'}, {mission: 'I-MP-02', step: 64, status: 'step'}, {mission: 'I-MP-02', step: '1', status: 'step'},
    {mission: 'I-MP-02', step: 0, status: 'won'}, {mission: 3, step: 0, status: 'done'}]) assert.equal(P('mission', {from: 'a', ...bad}), null, JSON.stringify(bad));
  const trophy = {from: 'a', target: 'leg:hales-pride', kind: 'animal', by: 'a', honor: 120, fault: false, near: [{id: 'b', meters: 12.5}]};
  assert.deepEqual(P('trophy', trophy), {type: 'trophy', ...trophy});
  for (const bad of [{by: 'b'}, {by: undefined}, {honor: Infinity}, {honor: 1e6}, {honor: '120'}, {fault: 'non'}, {kind: 'hunter'}, {target: ''},
    {near: 'b'}, {near: [{id: 'a', meters: 1}]}, {near: [{id: 'b', meters: 1}, {id: 'b', meters: 2}]}, {near: [{id: 'b', meters: -1}]},
    {near: [{id: 'b', meters: NaN}]}, {near: [{id: 'x'.repeat(65), meters: 1}]}, {near: ['b', 'c', 'd', 'e', 'f', 'g'].map(id => ({id, meters: 1}))}]) {
    assert.equal(P('trophy', {...trophy, ...bad}), null, JSON.stringify(bad));
  }
  assert.deepEqual(P('say', {from: 'a', phrase: 'prey'}), say('a', 'prey'));
  assert.equal(P('say', {from: 'a', phrase: 'Proie en vue'}), null, 'un identifiant, pas un texte');
  assert.equal(P('say', {from: 'a', phrase: 'insulte libre'}), null, 'jamais de texte libre');
  assert.equal(P('say', {from: 'a', text: 'bonjour'}), null);
  assert.equal(P('say', {from: 'a', phrase: 7}), null);
  assert.equal(P('mission', {mission: 'I-MP-02', step: 0, status: 'started'}), null, 'sans expéditeur');
});

test('mission: the eldest has the last word, the others only move the room forward, a done counts once for those who followed', () => {
  const ctx = {self: 'c', hunters: HUNTERS, steps: {'I-MP-02': 3, 'I-MP-03': 3}};
  const M = (local, messages, context = ctx) => R.islesRoomMissionV1(local, messages, context);
  // The eldest starts: everyone follows.
  let r = M(R.ISLES_ROOM_NO_MISSION_V1, [mission('a', 'I-MP-02', 0, 'started')]);
  assert.deepEqual([r.mission, r.changed, r.completed], [{mission: 'I-MP-02', step: 0, status: 'started'}, true, null]);
  // A companion cannot start a mission of its own, nor fail the room's mission, nor go back.
  assert.equal(M(R.ISLES_ROOM_NO_MISSION_V1, [mission('b', 'I-MP-03', 0, 'started')]).changed, false);
  const at1 = {mission: 'I-MP-02', step: 1, status: 'step'};
  assert.equal(M(at1, [mission('b', 'I-MP-02', 1, 'failed')]).changed, false);
  assert.equal(M(at1, [mission('b', 'I-MP-02', 0, 'step')]).changed, false);
  assert.equal(M(at1, [mission('b', 'I-MP-03', 2, 'step')]).changed, false, 'une autre mission');
  // A companion further on: the room joins its step.
  assert.deepEqual(M(at1, [mission('b', 'I-MP-02', 2, 'step')]).mission, {mission: 'I-MP-02', step: 2, status: 'step'});
  // The eldest included: a companion's progress reaches the leader too.
  assert.deepEqual(M(at1, [mission('b', 'I-MP-02', 2, 'step')], {...ctx, self: 'a'}).mission.step, 2);
  // The eldest has the last word, even backwards, and can switch mission or fail it.
  assert.deepEqual(M({mission: 'I-MP-02', step: 2, status: 'step'}, [mission('a', 'I-MP-02', 1, 'step')]).mission.step, 1);
  assert.deepEqual(M(at1, [mission('a', 'I-MP-03', 0, 'started')]).mission, {mission: 'I-MP-03', step: 0, status: 'started'});
  r = M(at1, [mission('a', 'I-MP-02', 1, 'failed')]);
  assert.deepEqual([r.mission.status, r.failed, r.completed], ['failed', 'I-MP-02', null]);
  // A done from a companion ends it for everyone who followed, once.
  r = M(at1, [mission('b', 'I-MP-02', 2, 'done'), mission('a', 'I-MP-02', 2, 'done')]);
  assert.deepEqual([r.mission, r.completed], [{mission: 'I-MP-02', step: 2, status: 'done'}, 'I-MP-02']);
  assert.equal(M(r.mission, [mission('a', 'I-MP-02', 2, 'done')]).completed, null, 'pas deux fois');
  // Someone who did not follow the mission takes the state of the eldest but gets no completion.
  r = M(R.ISLES_ROOM_NO_MISSION_V1, [mission('a', 'I-MP-02', 2, 'done')]);
  assert.deepEqual([r.mission.status, r.completed], ['done', null]);
  // Ignored: one's own echo, a hunter who left, an unknown mission, a step past the end.
  assert.equal(M(at1, [mission('c', 'I-MP-02', 2, 'step')]).changed, false);
  assert.equal(M(at1, [mission('z', 'I-MP-02', 2, 'step')]).changed, false);
  assert.equal(M(at1, [mission('a', 'I-MP-99', 0, 'started')]).changed, false);
  assert.equal(M(at1, [mission('a', 'I-MP-02', 3, 'step')]).changed, false);
  assert.equal(M(at1, [mission('a', 'I-MP-99', 0, 'started')], {self: 'c', hunters: HUNTERS}).changed, true, 'sans liste, toute mission valide');
  // The eldest leaves: the next one leads.
  assert.deepEqual(M(at1, [mission('b', 'I-MP-02', 0, 'step')], {...ctx, hunters: HUNTERS.slice(1)}).mission.step, 0);
  // Other messages change nothing and the local object is returned as it is.
  r = M(at1, [{type: 'clock', from: 'a', seconds: 5}]);
  assert.equal(r.mission, at1);
});

test('trophy: the killer keeps the bulk, the companions in range share the rest, a fault gives nothing to anyone', () => {
  const rules = ROOM.trophy, S = R.islesRoomTrophyShareV1;
  const total = r => r.shares.reduce((sum, s) => sum + s.honor, 0);
  // Alone: everything to the killer.
  let r = S({by: 'a', honor: 100, fault: false, near: []}, HUNTERS, rules);
  assert.deepEqual(r.shares, [{id: 'a', honor: 100, role: 'killer'}]);
  // Two companions in range, one too far, one gone, one being the killer itself.
  r = S({by: 'a', honor: 100, fault: false, near: [{id: 'c', meters: 10}, {id: 'b', meters: rules.rangeMeters}, {id: 'd', meters: 5}, {id: 'a', meters: 0}]}, HUNTERS, rules);
  assert.deepEqual(r.shares, [{id: 'a', honor: 76, role: 'killer'}, {id: 'b', honor: 12, role: 'companion'}, {id: 'c', honor: 12, role: 'companion'}]);
  assert.equal(total(r), 100, 'aucun honneur créé');
  r = S({by: 'a', honor: 100, fault: false, near: [{id: 'b', meters: rules.rangeMeters + 0.1}]}, HUNTERS, rules);
  assert.deepEqual(r.shares, [{id: 'a', honor: 100, role: 'killer'}], 'hors de portée');
  // Five companions: the killer keeps at least its share.
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({id, name: id, joinedAt: i}));
  r = S({by: 'a', honor: 333, fault: false, near: six.slice(1).map(h => ({id: h.id, meters: 1}))}, six, rules);
  assert.ok(r.shares[0].honor >= 333 * rules.killerShare && total(r) === 333);
  // A fault (a civilian) or a kill without honour: nothing for anyone.
  r = S({by: 'a', honor: -500, fault: true, near: [{id: 'b', meters: 1}]}, HUNTERS, rules);
  assert.deepEqual(r, {fault: true, shares: [{id: 'a', honor: 0, role: 'killer'}]});
  r = S({by: 'a', honor: 300, fault: true, near: [{id: 'b', meters: 1}]}, HUNTERS, rules);
  assert.equal(total(r), 0, 'une faute ne rapporte jamais');
  assert.equal(total(S({by: 'a', honor: 0, fault: false, near: [{id: 'b', meters: 1}]}, HUNTERS, rules)), 0);
  // A killer who is not in the room: no share at all.
  assert.deepEqual(S({by: 'z', honor: 100, fault: false, near: [{id: 'b', meters: 1}]}, HUNTERS, rules).shares, []);
});

test('markers: the companions on the surface where they stand, below at the entrance of their place or excluded', () => {
  const remotes = [
    {id: 'c', name: 'Charlie', state: {...STATE, x: 5, z: 6, cloaked: true}},
    {id: 'b', name: 'Bravo', state: {...STATE, x: 1, z: 2}},
    {id: 'd', name: 'Delta', state: {...STATE, x: 99999, z: 99999, inside: 'cave-ember'}},
    {id: 'e', name: 'Echo', state: {...STATE, x: 99999, z: 99999, inside: 'metro-unknown'}},
    {id: 'f', name: 'Foxtrot', state: {...STATE, health: 0}},
  ];
  const entranceOf = place => place === 'cave-ember' ? {x: 300, z: -40} : null;
  assert.deepEqual(R.islesRoomMarkersV1(remotes, entranceOf), [
    {id: 'b', x: 1, z: 2, label: 'Bravo', tone: 'hunter'},
    {id: 'c', x: 5, z: 6, label: 'Charlie', tone: 'cloaked'},
    {id: 'd', x: 300, z: -40, label: 'Delta', tone: 'below'},
    {id: 'f', x: 10, z: 20, label: 'Foxtrot', tone: 'down'},
  ]);
  assert.deepEqual(R.islesRoomMarkersV1(remotes).map(m => m.id), ['b', 'c', 'f'], 'sans entrée connue, les chasseurs sous terre sont exclus');
  assert.deepEqual(R.islesRoomMarkersV1([]), []);
});

test('chat: the closed list only, one phrase a second per hunter, the last ones kept with author and age', () => {
  const rules = {...ROOM.say, keep: 3, maxAgeSeconds: 10};
  const C = (log, messages, now) => R.islesRoomChatV1(log, messages, now, HUNTERS, rules);
  let log = C([], [say('a', 'here'), say('b', 'prey'), say('a', 'wait'), say('z', 'here'), say('c', 'nimporte')], 1000);
  assert.deepEqual(log.map(l => [l.name, l.text]), [['Alpha', 'Ici'], ['Bravo', 'Proie en vue']], 'deux phrases trop proches, un absent, une hors liste');
  log = C(log, [say('a', 'wait')], 1999);
  assert.equal(log.length, 2, 'moins d’une seconde après');
  log = C(log, [say('a', 'wait'), say('c', 'well')], 2000);
  assert.deepEqual(log.map(l => l.text), ['Proie en vue', 'Attends', 'Bien chassé'], 'les 3 dernières');
  assert.deepEqual(R.islesRoomChatViewV1(log, 4500).map(l => [l.name, l.text, l.ageSeconds]), [['Bravo', 'Proie en vue', 3], ['Alpha', 'Attends', 2], ['Charlie', 'Bien chassé', 2]]);
  assert.deepEqual(C(log, [], 12001).map(l => l.text), [], 'oubliées après 10 s');
});

test('through the room: mission, trophy and say go across checked; say is limited to one a second; a forged message is ignored', async () => {
  const hub = fakeHub();
  let now = 1000;
  const make = (id, name) => R.createIslesRealtimeClientV1({projectUrl: 'https://example.supabase.co', publishableKey: 'pk', code: 'ABC2D3', id, name,
    open: url => hub.open(url), clock: () => now, setInterval: () => 0, clearInterval: () => {}});
  const a = make('a', 'Alpha'); await tick(); now += 10;
  const b = make('b', 'Bravo'); await tick();
  assert.equal(a.send({type: 'mission', mission: 'I-MP-02', step: 0, status: 'started'}), true);
  assert.equal(a.send({type: 'trophy', target: 'leg:hales-pride', kind: 'animal', honor: 120, fault: false, near: [{id: 'b', meters: 8}]}), true);
  assert.equal(a.send({type: 'say', phrase: 'prey'}), true);
  now += 999;
  assert.equal(a.send({type: 'say', phrase: 'here'}), false, 'moins d’une seconde');
  now += 1;
  assert.equal(a.send({type: 'say', phrase: 'here'}), true);
  assert.equal(a.send({type: 'say', phrase: 'texte libre'}), false, 'hors liste, rien ne part');
  assert.equal(a.send({type: 'mission', mission: 'I-MP-02', step: 99, status: 'step'}), false, 'hors bornes, rien ne part');
  const got = b.take();
  assert.deepEqual(got.map(m => m.type), ['mission', 'trophy', 'say', 'say']);
  assert.equal(got[1].by, 'a', 'le tueur est l’expéditeur');
  assert.deepEqual(R.islesRoomMissionV1(R.ISLES_ROOM_NO_MISSION_V1, got, {self: 'b', hunters: b.hunters()}).mission, {mission: 'I-MP-02', step: 0, status: 'started'});
  assert.deepEqual(R.islesRoomTrophyShareV1(got[1], b.hunters()).shares.map(s => [s.id, s.honor]), [['a', 90], ['b', 30]]);
  assert.deepEqual(R.islesRoomChatViewV1(R.islesRoomChatV1([], got, now, b.hunters()), now).map(l => l.text), ['Proie en vue']);
  // A modified client: a trophy claimed for someone else, free text, an unknown type from a newer client.
  hub.inject('realtime:isles:ABC2D3', 'trophy', {from: 'a', target: 'x', kind: 'animal', by: 'b', honor: 1, fault: false, near: []});
  hub.inject('realtime:isles:ABC2D3', 'say', {from: 'a', phrase: 'bonjour à tous'});
  hub.inject('realtime:isles:ABC2D3', 'emote', {from: 'a', id: 'wave'});
  assert.deepEqual(b.take(), []);
  // The old messages still go across unchanged.
  a.send({type: 'kill', target: 'leg:hales-pride', kind: 'animal'});
  assert.deepEqual(b.take(), [{type: 'kill', from: 'a', target: 'leg:hales-pride', kind: 'animal'}]);
});
