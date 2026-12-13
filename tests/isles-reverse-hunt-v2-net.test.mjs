/** The Isles · the protocol of the Chasse inversée online (islesReverseHuntV2Net): checks at arrival, authority of the
 * host, lobby, pace and order, snapshot of a real match. No socket here: the module is pure. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntMapsV1";
export * from "./app/game/isles/islesReverseHuntV2Net";
export {islesRealtimeParseV1} from "./app/game/isles/islesRealtimeV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const N = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const rules = await json('app/game/data/islesReverseHuntV2Net.json');
const HOST = 'host', ANA = 'ana', BEN = 'ben', CLEO = 'cleo';
const wire = value => JSON.parse(JSON.stringify(value));
const press = {moveX: 0.5, moveZ: -0.5, facing: 1, run: true, jump: false, cloak: false, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false, thermal: false};
/** A lobby with the host as hunter and two humans, all ready. */
function readyLobby() {
  let lobby = N.createReverseLobbyV2(rules, 'frostisle', 5);
  lobby = N.reverseLobbySeatV2(lobby, {from: HOST, side: 'yautja', role: null, ready: true}, rules);
  lobby = N.reverseLobbySeatV2(lobby, {from: ANA, side: 'human', role: 'medic', ready: true}, rules);
  return N.reverseLobbySeatV2(lobby, {from: BEN, side: 'human', role: null, ready: true}, rules);
}
/** A real match of the engine, a few seconds in. */
async function match() {
  const tuning = await json('app/game/data/islesTuningV1.json'), base = await json('app/game/data/islesReverseHuntV1.json');
  const map = N.parseIslesMapV1(await json('app/game/data/islesMapVerdantV1.json'), tuning.tileMeters), T = {movement: tuning.movement, cloak: tuning.cloak};
  const state = N.createReverseHuntV1(map, base, T, 11);
  const idle = {...N.NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false};
  for (let i = 0; i < 200; i++) N.stepReverseHuntV1(state, idle, map, base, T, 0.05);
  return state;
}

test('the data lists the nine maps of the chooser and the phrases of the talkies', async () => {
  const first = await json('app/game/data/islesReverseHuntMapsV1.json'), added = await json('app/game/data/islesReverseHuntV2Maps.json');
  assert.deepEqual(rules.maps, [...first.order, ...added.order]);
  const survivor = await json('app/game/data/islesSurvivorV1.json'), base = await json('app/game/data/islesReverseHuntV1.json');
  assert.deepEqual(rules.radio.phrases, survivor.talkie.phrases.map(p => p.id));
  assert.deepEqual(rules.roles, base.roleOrder); assert.deepEqual(rules.teamSizeRange, base.teamSizeRange);
  for (const type of N.REVERSE_NET_EVENTS_V2) assert.ok(rules.minIntervalMs[type] > 0, type);
});

test('every message survives the wire and the checks; unknown fields are dropped', async () => {
  const lobby = readyLobby(), snap = N.reverseNetSnapshotV2(await match(), rules);
  const outcome = {winner: 'humans', kind: 'fuite', humanScore: 300, honor: 0, escaped: 3, alive: 4};
  const cases = [
    ['rh:lobby', {lobby}], ['rh:seat', {side: 'human', role: 'tracker', ready: true}], ['rh:start', {match: 1, map: 'ashgrove', seed: 42, teamSize: 5}],
    ['rh:input', {match: 1, seq: 9, input: press}], ['rh:snap', {match: 1, seq: 3, snap}], ['rh:radio', {match: 1, channel: 2, phrase: 'hunter', x: 12.5, z: 80}],
    ['rh:outcome', {match: 1, outcome}],
  ];
  assert.deepEqual(cases.map(([event]) => event), [...N.REVERSE_NET_EVENTS_V2]);
  for (const [event, body] of cases) {
    const parsed = N.reverseNetParseV2(event, wire({from: HOST, ...body, extra: 'x'}), rules);
    assert.ok(parsed, event);
    assert.deepEqual(parsed, {type: event, from: HOST, ...body}, event);
  }
  assert.equal(snap.humans.length, 5); assert.equal(snap.pieces.length, 3);
});

test('a wrong message is ignored: type, bounds, texts, closed lists', async () => {
  const lobby = readyLobby(), snap = N.reverseNetSnapshotV2(await match(), rules), parse = (event, body) => N.reverseNetParseV2(event, wire({from: ANA, ...body}), rules);
  assert.equal(N.reverseNetParseV2('rh:seat', {side: 'human', role: null, ready: true}, rules), null, 'sans expéditeur');
  assert.equal(N.reverseNetParseV2('rh:seat', null, rules), null);
  assert.equal(parse('rh:unknown', {match: 1}), null);
  assert.equal(parse('state', {match: 1}), null);
  assert.equal(parse('rh:seat', {side: 'queen', role: null, ready: true}), null);
  assert.equal(parse('rh:seat', {side: 'human', role: 'general', ready: true}), null);
  assert.equal(parse('rh:start', {match: 1, map: 'atlantis', seed: 1, teamSize: 5}), null);
  assert.equal(parse('rh:start', {match: 1, map: 'verdant', seed: 1, teamSize: 9}), null);
  assert.equal(parse('rh:start', {match: 0, map: 'verdant', seed: 1, teamSize: 5}), null);
  assert.equal(parse('rh:input', {match: 1, seq: 1, input: {...press, moveX: 3}}), null);
  assert.equal(parse('rh:input', {match: 1, seq: 1, input: {...press, run: 'yes'}}), null);
  assert.equal(parse('rh:input', {match: 1, seq: -1, input: press}), null);
  assert.equal(parse('rh:radio', {match: 1, channel: 1, phrase: 'texte libre', x: 0, z: 0}), null);
  assert.equal(parse('rh:radio', {match: 1, channel: 9, phrase: 'ok', x: 0, z: 0}), null);
  assert.equal(parse('rh:radio', {match: 1, channel: 1, phrase: 'ok', x: 1e9, z: 0}), null);
  assert.equal(parse('rh:outcome', {match: 1, outcome: {winner: 'nobody', kind: 'fuite', humanScore: 0, honor: 0, escaped: 0, alive: 0}}), null);
  const bad = change => { const copy = wire(snap); change(copy); return parse('rh:snap', {match: 1, seq: 1, snap: copy}); };
  assert.equal(bad(s => { s.yautja.x = 1e7; }), null);
  assert.equal(bad(s => { s.humans[0].status = 'flying'; }), null);
  assert.equal(bad(s => { s.humans.push(...s.humans, ...s.humans); }), null);
  assert.equal(bad(s => { s.humans[1].id = s.humans[0].id; }), null);
  assert.equal(bad(s => { s.extraction.phase = 'orbit'; }), null);
  assert.equal(bad(s => { s.time = null; }), null);
  const lobbyBad = change => { const copy = wire(lobby); change(copy); return parse('rh:lobby', {lobby: copy}); };
  assert.equal(lobbyBad(l => { l.protocol = 1; }), null);
  assert.equal(lobbyBad(l => { l.seats.push({id: 'zed', side: 'yautja', role: null, ready: true}); }), null, 'deux chasseurs');
  assert.equal(lobbyBad(l => { l.seats.push({id: 'zed', side: 'human', role: 'medic', ready: true}); }), null, 'deux médecins');
  assert.equal(lobbyBad(l => { l.seats[1].id = 'x'.repeat(80); }), null);
  assert.equal(lobbyBad(l => { l.phase = 'paused'; }), null);
});

test('a client without the update ignores the protocol', () => {
  for (const event of N.REVERSE_NET_EVENTS_V2) assert.equal(N.islesRealtimeParseV1(event, {from: HOST, match: 1}), null, event);
});

test('authority: only the host states the lobby, starts, snapshots and ends; players ask, press and speak', async () => {
  const lobby = N.reverseLobbyStartV2(readyLobby(), 77, rules).lobby, snap = N.reverseNetSnapshotV2(await match(), rules);
  const context = {hostId: HOST, lobby}, msg = (type, from, body) => ({type, from, ...body});
  assert.equal(N.reverseNetHostV2([{id: HOST}, {id: ANA}]), HOST); assert.equal(N.reverseNetHostV2([]), null);
  for (const [type, body] of [['rh:lobby', {lobby}], ['rh:start', {match: 1, map: 'verdant', seed: 1, teamSize: 5}], ['rh:snap', {match: 1, seq: 1, snap}],
    ['rh:outcome', {match: 1, outcome: {winner: 'yautja', kind: 'chasse', humanScore: 0, honor: 50, escaped: 0, alive: 0}}]]) {
    assert.equal(N.reverseNetAcceptV2(msg(type, HOST, body), context), true, type + ' de l’hôte');
    assert.equal(N.reverseNetAcceptV2(msg(type, ANA, body), context), false, type + ' d’un autre');
    assert.equal(N.reverseNetAcceptV2(msg(type, HOST, body), {hostId: null, lobby}), false, type + ' sans hôte connu');
  }
  assert.equal(N.reverseNetAcceptV2(msg('rh:snap', HOST, {match: 7, seq: 1, snap}), context), false, 'instantané d’une autre partie');
  assert.equal(N.reverseNetAcceptV2(msg('rh:input', ANA, {match: 1, seq: 1, input: press}), context), true);
  assert.equal(N.reverseNetAcceptV2(msg('rh:input', CLEO, {match: 1, seq: 1, input: press}), context), false, 'joueur sans place');
  assert.equal(N.reverseNetAcceptV2(msg('rh:input', ANA, {match: 2, seq: 1, input: press}), context), false, 'autre partie');
  assert.equal(N.reverseNetAcceptV2(msg('rh:radio', ANA, {match: 1, channel: 1, phrase: 'ok', x: 0, z: 0}), context), true);
  assert.equal(N.reverseNetAcceptV2(msg('rh:radio', HOST, {match: 1, channel: 1, phrase: 'ok', x: 0, z: 0}), context), false, 'le chasseur n’a pas de talkie');
  assert.equal(N.reverseNetAcceptV2(msg('rh:seat', CLEO, {side: 'human', role: null, ready: true}), context), false, 'pas de place pendant la partie');
  assert.equal(N.reverseNetAcceptV2(msg('rh:seat', CLEO, {side: 'human', role: null, ready: true}), {hostId: HOST, lobby: readyLobby()}), true);
  assert.equal(N.reverseNetAcceptV2(msg('rh:input', ANA, {match: 1, seq: 1, input: press}), {hostId: HOST, lobby: readyLobby()}), false, 'pas d’entrée hors partie');
});

test('the gate keeps the pace and the order', () => {
  const gate = N.createReverseNetGateV2(rules), input = (seq, match = 1, from = ANA) => ({type: 'rh:input', from, match, seq, input: press});
  assert.equal(gate.allow(input(1), 1000), true);
  assert.equal(gate.allow(input(2), 1000 + rules.minIntervalMs['rh:input'] - 1), false, 'trop tôt');
  assert.equal(gate.allow(input(2), 1100), true);
  assert.equal(gate.allow(input(2), 1200), false, 'numéro déjà vu');
  assert.equal(gate.allow(input(1), 1300), false, 'numéro plus ancien');
  assert.equal(gate.allow(input(1, 2), 1400), true, 'partie suivante : les numéros repartent');
  assert.equal(gate.allow(input(5, 1), 1500), false, 'partie précédente');
  assert.equal(gate.allow(input(1, 1, BEN), 1400), true, 'un autre joueur a son propre compte');
  const radio = at => gate.allow({type: 'rh:radio', from: ANA, match: 1, channel: 1, phrase: 'ok', x: 0, z: 0}, at);
  assert.equal(radio(0), true); assert.equal(radio(1000), false); assert.equal(radio(1500), true);
  gate.forget(ANA);
  assert.equal(gate.allow(input(1), 1501), true, 'oublié après son départ');
});

test('the lobby: one hunter, humans up to the team size, one human per role, everyone ready to start', () => {
  let lobby = N.createReverseLobbyV2(rules, 'nowhere', 99);
  assert.equal(lobby.map, rules.maps[0]); assert.equal(lobby.teamSize, rules.teamSizeRange[1]); assert.equal(lobby.phase, 'lobby');
  assert.equal(N.reverseLobbyCanStartV2(lobby).reason, 'Il faut un chasseur.');
  lobby = N.reverseLobbySeatV2(lobby, {from: HOST, side: 'yautja', role: null, ready: false}, rules);
  const same = N.reverseLobbySeatV2(lobby, {from: ANA, side: 'yautja', role: null, ready: true}, rules);
  assert.equal(same, lobby, 'la place du chasseur est prise');
  lobby = N.reverseLobbySeatV2(lobby, {from: ANA, side: 'human', role: 'medic', ready: true}, rules);
  assert.equal(N.reverseLobbySeatV2(lobby, {from: BEN, side: 'human', role: 'medic', ready: true}, rules), lobby, 'rôle déjà pris');
  lobby = N.reverseLobbySeatV2(lobby, {from: BEN, side: 'human', role: 'tracker', ready: true}, rules);
  lobby = N.reverseLobbySeatV2(lobby, {from: BEN, side: 'human', role: 'radio', ready: true}, rules);
  assert.deepEqual(lobby.seats.map(s => s.id + ':' + s.role), ['host:null', 'ana:medic', 'ben:radio'], 'changer de rôle garde une seule place');
  assert.equal(N.reverseLobbyCanStartV2(lobby).reason, 'Tous les joueurs ne sont pas prêts.');
  assert.equal(N.reverseLobbyStartV2(lobby, 5, rules), null);
  // The team shrinks to four: with a hunter and four humans the fifth is refused.
  lobby = N.reverseLobbySetV2(lobby, {teamSize: 4, map: 'gullpier', friendlyFire: true}, rules);
  assert.equal(lobby.map, 'gullpier'); assert.equal(lobby.friendlyFire, true); assert.ok(lobby.seats.every(s => !s.ready), 'un réglage changé : tout le monde redit prêt');
  assert.equal(N.reverseLobbySetV2(lobby, {map: 'atlantis'}, rules), lobby);
  for (const id of ['c', 'd']) lobby = N.reverseLobbySeatV2(lobby, {from: id, side: 'human', role: null, ready: true}, rules);
  assert.equal(N.reverseLobbySeatV2(lobby, {from: 'e', side: 'human', role: null, ready: true}, rules), lobby, 'équipe complète');
  assert.ok(N.reverseNetParseV2('rh:lobby', wire({from: HOST, lobby}), rules), 'le salon passe ses propres vérifications');
  // A player leaves the room, another leaves its seat.
  lobby = N.reverseLobbyPresenceV2(lobby, [HOST, ANA, BEN, 'c']);
  lobby = N.reverseLobbySeatV2(lobby, {from: 'c', side: 'none', role: null, ready: false}, rules);
  assert.deepEqual(lobby.seats.map(s => s.id), [HOST, ANA, BEN]);
  for (const seat of lobby.seats) lobby = N.reverseLobbySeatV2(lobby, {from: seat.id, side: seat.side, role: seat.role, ready: true}, rules);
  const started = N.reverseLobbyStartV2(lobby, 123456, rules);
  assert.deepEqual(started.start, {type: 'rh:start', match: 1, map: 'gullpier', seed: 123456, teamSize: 4});
  assert.equal(started.lobby.phase, 'running');
  assert.equal(N.reverseLobbySeatV2(started.lobby, {from: 'z', side: 'human', role: null, ready: true}, rules), started.lobby);
  assert.equal(N.reverseLobbySetV2(started.lobby, {teamSize: 6}, rules), started.lobby);
  const over = N.reverseLobbyEndV2(started.lobby), again = N.reverseLobbyAgainV2(over);
  assert.equal(over.phase, 'over'); assert.equal(again.phase, 'lobby'); assert.ok(again.seats.every(s => !s.ready)); assert.equal(again.match, 1);
  for (const seat of again.seats) lobby = N.reverseLobbySeatV2(lobby === again ? again : lobby, {from: seat.id, side: seat.side, role: seat.role, ready: true}, rules);
});

test('the host leaves: a running match is abandoned, a lobby goes on', () => {
  const running = N.reverseLobbyStartV2(readyLobby(), 1, rules).lobby;
  assert.deepEqual(N.reverseLobbyHostLeftV2(running), {lobby: {...running, phase: 'over'}, abandoned: true});
  const waiting = readyLobby();
  assert.deepEqual(N.reverseLobbyHostLeftV2(waiting), {lobby: waiting, abandoned: false});
});

test('seated humans follow a human of the match: the role they asked for when the draw gives it', async () => {
  const state = await match(), lobby = readyLobby(), assigned = N.reverseNetAssignV2(lobby, state.humans);
  const medic = state.humans.find(h => h.role === 'medic');
  if (medic) assert.equal(assigned[ANA], medic.id);
  assert.ok(assigned[ANA] && assigned[BEN] && assigned[ANA] !== assigned[BEN]);
  assert.equal(assigned[HOST], undefined);
});

test('inputs and snapshots: the move stays in the unit circle, a cloaked hunter is hidden from the humans, positions blend', async () => {
  const input = N.reverseNetEngineInputV2({...press, moveX: 1, moveZ: 1, plasma: true});
  assert.ok(Math.abs(Math.hypot(input.moveX, input.moveZ) - 1) < 1e-9); assert.equal(input.plasma, true); assert.equal('facing' in input, false);
  const state = await match(), a = N.reverseNetSnapshotV2(state, rules);
  state.yautja.actor.cloaked = true; state.yautja.actor.revealSeconds = 0; state.yautja.actor.x += 10; state.humans[0].x += 4;
  const b = N.reverseNetSnapshotV2(state, rules);
  assert.equal(N.reverseNetViewV2(b, 'human').hunterHidden, true); assert.equal(N.reverseNetViewV2(b, 'human').yautja.x, 0);
  assert.equal(N.reverseNetViewV2(b, 'yautja').hunterHidden, false); assert.equal(N.reverseNetViewV2(b, 'yautja').yautja.x, b.yautja.x);
  state.yautja.actor.revealSeconds = 2;
  assert.equal(N.reverseNetViewV2(N.reverseNetSnapshotV2(state, rules), 'human').hunterHidden, false, 'révélé : visible');
  const mid = N.reverseNetInterpolateV2(a, b, 0.5);
  assert.ok(Math.abs(mid.yautja.x - (a.yautja.x + 5)) < 0.02); assert.ok(Math.abs(mid.humans[0].x - (a.humans[0].x + 2)) < 0.02);
  assert.equal(mid.yautja.cloaked, true);
  assert.deepEqual(N.reverseNetInterpolateV2(a, b, 7), b);
});
