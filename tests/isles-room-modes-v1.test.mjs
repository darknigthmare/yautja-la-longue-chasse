/** The Isles · lot O (GD6): the three modes of a room — cooperation, rivalry between hunters, humans against yautja.
 * Pure rules: mode held by the eldest, compared trophies, honour challenges, non-lethal blows outside a consented duel,
 * roles, lobby and victory conditions of the asymmetric mode, and the checks of their messages on the room channel. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesRoomModesV1";
export {islesRealtimeParseV1} from "./app/game/isles/islesRealtimeV1";
export {createIslesHunterPvpV1, resolveIslesHunterHitV1, challengeIslesHunterDuelV1, answerIslesHunterDuelV1} from "./app/game/isles/islesHunterPvpV1";`,
resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesRoomModesV1.json', 'utf8'));
const pvpRules = JSON.parse(await readFile('app/game/data/islesHunterPvpV1.json', 'utf8'));
const people = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8')).people;
const R = rules.rivalry, A = rules.asymmetric;
const trophy = (by, target, more = {}) => ({by, target, kind: 'animal', honor: 10, fault: false, ...more});
const hunters = [{id: 'a', name: 'Ana'}, {id: 'b', name: 'Bel'}, {id: 'c', name: 'Cid'}];

// ---- Mode of the room ----

test('a room has three modes, cooperation by default, held by the eldest only', () => {
  assert.deepEqual(Object.keys(rules.modes).sort(), ['asymetrique', 'cooperation', 'rivalite']);
  assert.equal(M.normalizeIslesRoomModeV1(undefined, rules), 'cooperation');
  assert.equal(M.normalizeIslesRoomModeV1('rivalite', rules), 'rivalite');
  assert.equal(M.normalizeIslesRoomModeV1('battle', rules), 'cooperation');
  assert.equal(M.setIslesRoomModeV1('cooperation', {from: 'b', eldest: 'a', mode: 'rivalite'}, rules), 'cooperation', 'un compagnon ne change pas le mode');
  assert.equal(M.setIslesRoomModeV1('cooperation', {from: 'a', eldest: 'a', mode: 'rivalite'}, rules), 'rivalite');
  assert.equal(M.setIslesRoomModeV1('cooperation', {from: 'a', eldest: null, mode: 'rivalite'}, rules), 'cooperation');
  assert.equal(M.setIslesRoomModeV1('cooperation', {from: 'a', eldest: 'a', mode: 'pvp'}, rules), 'cooperation');
  for (const id of Object.keys(rules.modes)) {
    const [min, max] = rules.modes[id].players;
    assert.ok(min >= 2 && max <= 6, 'de 2 à 6 joueurs comme la salle');
    assert.equal(M.islesRoomModeCanStartV1(id, rules, min - 1).ok, false);
    assert.equal(M.islesRoomModeCanStartV1(id, rules, min).ok, true);
    assert.equal(M.islesRoomModeCanStartV1(id, rules, max + 1).ok, false);
  }
});

// ---- Rivalry: compared trophies ----

test('the board compares trophies, honour and faults of each hunter of the room', () => {
  let log = [];
  for (const t of [trophy('a', 'deer:1', {honor: 10}), trophy('b', 'boar:2', {honor: 25}), trophy('a', 'wolf:3', {honor: 20}),
    trophy('b', 'person:9', {kind: 'person', honor: 0, fault: true}), trophy('a', 'deer:1', {honor: 10})]) log = M.islesRivalryRecordV1(log, t, rules);
  assert.equal(log.length, 4, 'une même cible ne compte qu’une fois');
  const board = M.islesRivalryBoardV1(log, hunters);
  assert.deepEqual(board.map(row => row.id), ['a', 'b', 'c']);
  assert.deepEqual(board[0], {id: 'a', name: 'Ana', rank: 1, trophies: 2, honor: 30, best: 20, faults: 0});
  assert.deepEqual(board[1], {id: 'b', name: 'Bel', rank: 2, trophies: 1, honor: 25, best: 25, faults: 1});
  assert.deepEqual(board[2], {id: 'c', name: 'Cid', rank: 3, trophies: 0, honor: 0, best: 0, faults: 0}, 'un chasseur sans trophée figure au tableau');
  const tied = M.islesRivalryBoardV1([trophy('b', 'x', {honor: 5}), trophy('a', 'y', {honor: 5})], hunters.slice(0, 2));
  assert.equal(tied[0].rank, 1); assert.equal(tied[1].rank, 1, 'égalité : même rang');
  assert.deepEqual(M.islesRivalryBoardV1([trophy('z', 'q')], hunters.slice(0, 1)).map(r => r.id), ['a'], 'un absent ne figure pas');
});

test('the log is bounded', () => {
  let log = [];
  for (let i = 0; i < R.maxTrophies + 10; i++) log = M.islesRivalryRecordV1(log, trophy('a', 't' + i), rules);
  assert.equal(log.length, R.maxTrophies);
  assert.equal(log[log.length - 1].target, 't' + (R.maxTrophies + 9));
});

// ---- Rivalry: no lethal friendly fire outside a consented duel ----

const party = (id, health = 100) => ({id, badBlood: false, sanctuary: false, health});

test('in rivalry, a blow between hunters outside a duel never kills nor writes a fault', () => {
  const out = M.resolveIslesHunterHitV1(M.createIslesHunterPvpV1(), pvpRules, {friendlyFire: true}, {attacker: party('a'), target: party('b', 5), damage: 200, timeSeconds: 10});
  assert.ok(out.killed && out.fault, 'le module de combat seul tuerait avec faute');
  const safe = M.islesRoomModeHitV1('rivalite', out, 5, rules);
  assert.equal(safe.killed, false); assert.equal(safe.fault, null);
  assert.equal(safe.damage, 5 - R.nonLethalFloor);
  const floor = M.islesRoomModeHitV1('rivalite', {...out, damage: 3}, R.nonLethalFloor, rules);
  assert.equal(floor.damage, 0, 'au plancher, plus rien ne passe');
  assert.equal(M.islesRoomModeHitV1('cooperation', out, 5, rules), out, 'la coopération garde la règle de la salle');
});

test('in rivalry, a consented duel stays lethal', () => {
  let state = M.challengeIslesHunterDuelV1(M.createIslesHunterPvpV1(), pvpRules, {from: 'a', to: 'b', fromBadBlood: false, toBadBlood: false, distance: 1, timeSeconds: 0}).state;
  state = M.answerIslesHunterDuelV1(state, pvpRules, {from: 'b', to: 'a', accept: true, distance: 1, timeSeconds: 0}).state;
  const out = M.resolveIslesHunterHitV1(state, pvpRules, {friendlyFire: false}, {attacker: party('a'), target: party('b', 5), damage: 50, timeSeconds: 1});
  assert.equal(out.reason, 'duel');
  const kept = M.islesRoomModeHitV1('rivalite', out, 5, rules);
  assert.equal(kept.killed, true); assert.equal(kept.honor, pvpRules.duel.winnerHonor);
});

// ---- Rivalry: honour challenges ----

const fresh = () => M.createIslesHonorChallengesV1();
function running(kind = 'premier-trophee', at = 0) {
  const asked = M.proposeIslesHonorChallengeV1(fresh(), rules, {from: 'a', to: 'b', kind, timeSeconds: at, present: ['a', 'b', 'c']});
  assert.ok(asked.accepted, asked.message);
  const answered = M.answerIslesHonorChallengeV1(asked.state, rules, {from: 'b', to: 'a', accept: true, timeSeconds: at});
  assert.ok(answered.started);
  return answered.state;
}

test('a challenge is proposed to a hunter present, of a known kind, one at a time', () => {
  const ok = (input) => M.proposeIslesHonorChallengeV1(fresh(), rules, {from: 'a', to: 'b', kind: 'premier-trophee', timeSeconds: 0, present: ['a', 'b'], ...input}).accepted;
  assert.equal(ok({}), true);
  assert.equal(ok({to: 'a'}), false, 'pas contre soi-même');
  assert.equal(ok({to: 'z'}), false, 'pas contre un absent');
  assert.equal(ok({kind: 'tuer-un-civil'}), false, 'seulement les défis des données');
  const busy = M.proposeIslesHonorChallengeV1(running(), rules, {from: 'c', to: 'b', kind: 'premier-trophee', timeSeconds: 1, present: ['a', 'b', 'c']});
  assert.equal(busy.accepted, false, 'un défi à la fois');
});

test('a refused or unanswered challenge is removed without cost', () => {
  const asked = M.proposeIslesHonorChallengeV1(fresh(), rules, {from: 'a', to: 'b', kind: 'premier-trophee', timeSeconds: 0, present: ['a', 'b']}).state;
  assert.equal(M.answerIslesHonorChallengeV1(asked, rules, {from: 'b', to: 'a', accept: false, timeSeconds: 1}).state.challenges.length, 0);
  assert.equal(M.answerIslesHonorChallengeV1(asked, rules, {from: 'a', to: 'b', accept: true, timeSeconds: 1}).started, false, 'seul le défié répond');
  const late = M.stepIslesHonorChallengesV1(asked, rules, {timeSeconds: R.challengeAnswerSeconds + 1, present: ['a', 'b']});
  assert.equal(late.state.challenges.length, 0);
  assert.deepEqual(late.events.map(e => e.type), ['expired']);
});

test('first to the count of clean animal trophies wins the stake', () => {
  let state = running('premier-trophee');
  let out = M.recordIslesHonorChallengesV1(state, rules, trophy('c', 'deer:1'), 5);
  assert.equal(out.events.length, 0, 'un tiers ne compte pas');
  out = M.recordIslesHonorChallengesV1(out.state, rules, trophy('a', 'person:4', {kind: 'person', honor: 30}), 6);
  assert.equal(out.events.length, 0, 'une personne n’est jamais un trophée de défi');
  out = M.recordIslesHonorChallengesV1(out.state, rules, trophy('b', 'boar:2'), 7);
  assert.deepEqual(out.events, [{type: 'won', kind: 'premier-trophee', winner: 'b', loser: 'a', stake: R.challenges['premier-trophee'].stake, why: 'count'}]);
  assert.equal(out.state.challenges.length, 0);
  assert.equal(M.proposeIslesHonorChallengeV1(out.state, rules, {from: 'a', to: 'b', kind: 'premier-trophee', timeSeconds: 8, present: ['a', 'b']}).accepted, false, 'repos après un défi');
});

test('a fault during a challenge loses it', () => {
  const out = M.recordIslesHonorChallengesV1(running('trois-trophees'), rules, trophy('a', 'person:1', {kind: 'person', honor: 0, fault: true}), 3);
  assert.deepEqual(out.events, [{type: 'won', kind: 'trois-trophees', winner: 'b', loser: 'a', stake: R.challenges['trois-trophees'].stake, why: 'fault'}]);
});

test('the most honour at the end of the time wins; equal honour is a draw; a departure cancels', () => {
  let state = running('plus-d-honneur');
  state = M.recordIslesHonorChallengesV1(state, rules, trophy('a', 'x', {honor: 10}), 1).state;
  state = M.recordIslesHonorChallengesV1(state, rules, trophy('b', 'y', {honor: 25}), 2).state;
  const end = R.challenges['plus-d-honneur'].seconds + 1;
  assert.equal(M.stepIslesHonorChallengesV1(state, rules, {timeSeconds: 100, present: ['a', 'b']}).events.length, 0);
  const won = M.stepIslesHonorChallengesV1(state, rules, {timeSeconds: end, present: ['a', 'b']});
  assert.deepEqual(won.events, [{type: 'won', kind: 'plus-d-honneur', winner: 'b', loser: 'a', stake: R.challenges['plus-d-honneur'].stake, why: 'time'}]);
  const tie = M.recordIslesHonorChallengesV1(state, rules, trophy('a', 'z', {honor: 15}), 3).state;
  assert.deepEqual(M.stepIslesHonorChallengesV1(tie, rules, {timeSeconds: end, present: ['a', 'b']}).events, [{type: 'draw', kind: 'plus-d-honneur', a: 'a', b: 'b'}]);
  assert.deepEqual(M.stepIslesHonorChallengesV1(state, rules, {timeSeconds: 5, present: ['a']}).events, [{type: 'cancelled', kind: 'plus-d-honneur', a: 'a', b: 'b'}]);
  const gaveUp = M.withdrawIslesHonorChallengeV1(state, rules, {id: 'a', timeSeconds: 5});
  assert.deepEqual(gaveUp.events, [{type: 'won', kind: 'plus-d-honneur', winner: 'b', loser: 'a', stake: R.challenges['plus-d-honneur'].stake, why: 'withdrawn'}]);
});

// ---- Asymmetric: roles ----

test('every human role is an armed adult; no role nor target is a child', () => {
  const roles = Object.entries(A.roles);
  assert.ok(roles.some(([, r]) => r.side === 'yautja'));
  assert.ok(A.roles.argos && A.roles.argos.side === 'human', 'le rôle ARGOS existe');
  assert.ok(A.roles['chasseur-humain'] && A.roles['chasseur-humain'].side === 'human', 'le chasseur humain armé existe');
  for (const [id, role] of roles) {
    assert.equal(role.adult, true, id + ' est un adulte');
    assert.equal(role.armed, true, id + ' est armé');
    assert.ok(role.weapons.length > 0 && role.health > 0);
  }
  for (const type of Object.keys(people.types).filter(t => people.types[t].child || people.types[t].minor)) {
    assert.equal(M.islesAsymWorldTargetV1({child: !!people.types[type].child, minor: !!people.types[type].minor, armed: false}).allowed, false, type + ' n’est jamais ciblable');
  }
  assert.deepEqual(M.islesAsymWorldTargetV1({child: false, minor: false, armed: true}), {allowed: true, fault: false});
  assert.deepEqual(M.islesAsymWorldTargetV1({child: false, minor: false, armed: false}), {allowed: true, fault: true});
});

// ---- Asymmetric: lobby ----

function lobbyOf(seats) {
  let lobby = M.createIslesAsymLobbyV1(rules);
  for (const [from, role] of seats) lobby = M.islesAsymSeatV1(lobby, rules, {from, role, ready: true});
  return lobby;
}

test('the lobby seats one to three yautja and at least as many armed humans', () => {
  const lobby = lobbyOf([['a', 'yautja'], ['b', 'argos'], ['c', 'chasseur-humain']]);
  assert.deepEqual(lobby.seats.map(s => [s.id, s.side, s.role]), [['a', 'yautja', 'yautja'], ['b', 'human', 'argos'], ['c', 'human', 'chasseur-humain']]);
  assert.deepEqual(M.islesAsymCanStartV1(lobby, rules), {ok: true, reason: ''});
  assert.equal(M.islesAsymCanStartV1(lobbyOf([['a', 'yautja']]), rules).ok, false, 'il faut des humains');
  assert.equal(M.islesAsymCanStartV1(lobbyOf([['b', 'argos'], ['c', 'argos']]), rules).ok, false, 'il faut un yautja');
  assert.equal(M.islesAsymCanStartV1(lobbyOf([['a', 'yautja'], ['d', 'yautja'], ['b', 'argos']]), rules).ok, false, 'pas plus de yautja que d’humains');
  assert.equal(M.islesAsymCanStartV1(M.islesAsymSeatV1(lobby, rules, {from: 'b', role: 'argos', ready: false}), rules).ok, false, 'tous prêts');
  const full = lobbyOf([['a', 'yautja'], ['b', 'yautja'], ['c', 'yautja'], ['d', 'argos'], ['e', 'argos'], ['f', 'argos']]);
  assert.equal(full.seats.length, 6);
  assert.equal(M.islesAsymSeatV1(full, rules, {from: 'g', role: 'argos', ready: true}), full, 'six joueurs au plus');
  assert.equal(M.islesAsymSeatV1(full, rules, {from: 'f', role: 'yautja', ready: true}).seats.filter(s => s.side === 'yautja').length, 3, 'trois yautja au plus');
  assert.equal(M.islesAsymSeatV1(lobby, rules, {from: 'x', role: 'enfant', ready: true}), lobby, 'un rôle inconnu est refusé');
  assert.equal(M.islesAsymSeatV1(lobby, rules, {from: 'b', role: 'none', ready: false}).seats.length, 2);
  assert.equal(M.islesAsymLobbyPresenceV1(lobby, ['a', 'b']).seats.length, 2);
});

// ---- Asymmetric: match and victory conditions ----

function match(seats = [['a', 'yautja'], ['b', 'argos'], ['c', 'chasseur-humain']]) {
  const made = M.createIslesAsymMatchV1(lobbyOf(seats), rules);
  assert.ok(made, 'la partie se crée');
  return made;
}
const hitBy = (state, from, to, damage, weapon) => M.islesAsymHitV1(state, rules, {from, to, damage, weapon});

test('a match takes the health of the roles and refuses blows within a side or with a weapon not of the role', () => {
  const state = match();
  assert.equal(state.players.find(p => p.id === 'b').health, A.roles.argos.health);
  assert.equal(hitBy(state, 'b', 'c', 50, 'rifle').reason, 'same-side');
  assert.equal(hitBy(state, 'a', 'b', 50, 'rifle').reason, 'weapon');
  assert.equal(hitBy(state, 'a', 'a', 50, 'blade').reason, 'invalid');
  assert.equal(hitBy(state, 'a', 'b', -1, 'blade').reason, 'invalid');
  const blow = hitBy(state, 'b', 'a', A.maxDamage * 10, 'rifle');
  assert.equal(blow.damage, Math.min(A.maxDamage, A.tools.weapons.rifle.damage), 'dégâts bornés par la manche et par l’arme');
});

test('yautja win when every human is down', () => {
  let state = match();
  let out = hitBy(state, 'a', 'b', 400, 'blade');
  assert.equal(out.downed, true); assert.equal(out.honor, A.yautjaKillHonor); assert.equal(out.fault, false);
  state = out.state;
  assert.equal(M.islesAsymOutcomeV1(state, rules), null);
  state = hitBy(state, 'a', 'c', 400, 'plasma').state;
  assert.deepEqual(M.islesAsymOutcomeV1(state, rules), {winner: 'yautja', kind: 'chasse', text: M.islesAsymOutcomeTextV1('chasse')});
  assert.equal(hitBy(state, 'a', 'c', 10, 'blade').reason, 'out', 'un humain à terre n’est plus frappé');
});

test('humans win by escaping once the way out is open', () => {
  let state = match();
  assert.equal(M.islesAsymEscapeV1(state, rules, {id: 'b', timeSeconds: 10}).escaped, false, 'sortie fermée');
  state = M.stepIslesAsymMatchV1(state, rules, {dt: A.extractionOpensSeconds, present: ['a', 'b', 'c']});
  assert.equal(M.islesAsymEscapeV1(state, rules, {id: 'a', timeSeconds: state.time}).escaped, false, 'un yautja ne fuit pas');
  state = M.islesAsymEscapeV1(state, rules, {id: 'b', timeSeconds: state.time}).state;
  assert.equal(M.islesAsymOutcomeV1(state, rules), null, 'un humain reste en jeu');
  state = hitBy(state, 'a', 'c', 400, 'blade').state;
  assert.equal(M.islesAsymOutcomeV1(state, rules).kind, 'fuite');
  assert.equal(M.islesAsymOutcomeV1(state, rules).winner, 'human');
});

test('humans win by bringing every yautja down, or by holding until the end', () => {
  const weak = match(); weak.players.find(p => p.id === 'a').health = 10;
  const down = hitBy(weak, 'b', 'a', 400, 'rifle').state;
  assert.equal(M.islesAsymOutcomeV1(down, rules).kind, 'yautja-abattus');
  const held = M.stepIslesAsymMatchV1(match(), rules, {dt: A.limitSeconds, present: ['a', 'b', 'c']});
  assert.deepEqual(M.islesAsymOutcomeV1(held, rules), {winner: 'human', kind: 'tenir', text: M.islesAsymOutcomeTextV1('tenir')});
});

test('a yautja who strikes down an unarmed human is disgraced and leaves the match', () => {
  let state = match([['a', 'yautja'], ['d', 'yautja'], ['b', 'argos'], ['c', 'chasseur-humain']]);
  state = {...state, players: state.players.map(p => p.id === 'b' ? {...p, armed: false} : p)};
  const out = hitBy(state, 'a', 'b', 400, 'blade');
  assert.equal(out.fault, true); assert.equal(out.honor, 0);
  assert.equal(out.state.players.find(p => p.id === 'a').status, 'disgraced');
  assert.equal(M.islesAsymOutcomeV1(out.state, rules), null, 'l’autre yautja chasse encore');
  const both = hitBy(out.state, 'd', 'c', 400, 'blade');
  assert.equal(M.islesAsymOutcomeV1(both.state, rules).winner, 'yautja');
});

test('a player who leaves is out; when all yautja leave the humans win by abandonment', () => {
  const left = M.stepIslesAsymMatchV1(match(), rules, {dt: 1, present: ['b', 'c']});
  assert.equal(left.players.find(p => p.id === 'a').status, 'left');
  assert.equal(M.islesAsymOutcomeV1(left, rules).kind, 'abandon');
  assert.equal(M.islesAsymOutcomeV1(left, rules).winner, 'human');
});

// ---- Messages on the room channel ----

test('the room channel checks the messages of the modes and the duel', () => {
  const P = (event, payload) => M.islesRealtimeParseV1(event, payload);
  assert.deepEqual(P('roomMode', {from: 'a', mode: 'rivalite'}), {type: 'roomMode', from: 'a', mode: 'rivalite'});
  assert.equal(P('roomMode', {from: 'a', mode: 'deathmatch'}), null);
  assert.deepEqual(P('duel', {from: 'a', to: 'b', action: 'challenge'}), {type: 'duel', from: 'a', to: 'b', action: 'challenge'});
  assert.equal(P('duel', {from: 'a', to: 'a', action: 'challenge'}), null);
  assert.deepEqual(P('honorChallenge', {from: 'a', to: 'b', action: 'propose', kind: 'premier-trophee'}),
    {type: 'honorChallenge', from: 'a', to: 'b', action: 'propose', kind: 'premier-trophee'});
  assert.equal(P('honorChallenge', {from: 'a', to: 'b', action: 'propose'}), null, 'une proposition nomme son défi');
  assert.equal(P('honorChallenge', {from: 'a', to: 'b', action: 'propose', kind: 'x'}), null);
  assert.deepEqual(P('honorChallenge', {from: 'b', to: 'a', action: 'accept'}), {type: 'honorChallenge', from: 'b', to: 'a', action: 'accept'});
  assert.deepEqual(P('asymSeat', {from: 'b', role: 'argos', ready: true}), {type: 'asymSeat', from: 'b', role: 'argos', ready: true});
  assert.equal(P('asymSeat', {from: 'b', role: 'enfant', ready: true}), null);
  const lobby = lobbyOf([['a', 'yautja'], ['b', 'argos']]);
  assert.deepEqual(P('asymLobby', {from: 'a', lobby: JSON.parse(JSON.stringify(lobby))}), {type: 'asymLobby', from: 'a', lobby});
  assert.equal(P('asymLobby', {from: 'a', lobby: {...lobby, seats: Array.from({length: 7}, (_, i) => ({id: 'p' + i, side: 'human', role: 'argos', ready: true}))}}), null);
  assert.equal(P('asymLobby', {from: 'a', lobby: {...lobby, seats: [{id: 'b', side: 'yautja', role: 'argos', ready: true}]}}), null, 'le côté suit le rôle');
});

test('only the eldest\'s lobby is followed', () => {
  const lobby = lobbyOf([['a', 'yautja'], ['b', 'argos']]);
  const current = M.createIslesAsymLobbyV1(rules);
  assert.equal(M.islesAsymLobbyFollowV1(current, {from: 'b', lobby}, 'a'), current);
  assert.equal(M.islesAsymLobbyFollowV1(current, {from: 'a', lobby}, 'a'), lobby);
});

// ISLES-LOT-Q : la sortie des humains tombe sur la terre ferme, jamais en mer.
test('LOT-Q : la sortie de l\'asymétrique se pose sur la terre, déterministe ; sans terre, le point tiré reste', () => {
  const d = A.tools.extractionDistance, from = {x: 1000, z: 1000};
  const drawn = M.islesAsymExitV1(rules, {...from, seed: 77});
  assert.ok(Math.abs(Math.hypot(drawn.x - from.x, drawn.z - from.z) - d) < 1e-6);
  // La terre est seulement le demi-plan ouest du point de départ : toute sortie à l'est tomberait à l'eau.
  const westLand = (x) => x < from.x - 1;
  for (let seed = 1; seed <= 40; seed++) {
    const exit = M.islesAsymExitV1(rules, {...from, seed}, westLand);
    assert.ok(westLand(exit.x, exit.z), 'graine ' + seed + ' : sortie à terre');
    assert.ok(Math.hypot(exit.x - from.x, exit.z - from.z) <= d + 1e-6);
    assert.deepEqual(exit, M.islesAsymExitV1(rules, {...from, seed}, westLand), 'déterministe');
  }
  // Une terre seulement proche : la sortie se rapproche.
  const near = M.islesAsymExitV1(rules, {...from, seed: 5}, (x, z) => Math.hypot(x - from.x, z - from.z) < d * 0.6);
  assert.ok(Math.hypot(near.x - from.x, near.z - from.z) < d * 0.6);
  assert.deepEqual(M.islesAsymExitV1(rules, {...from, seed: 5}, () => false), M.islesAsymExitV1(rules, {...from, seed: 5}));
  // Le point tiré déjà à terre est gardé tel quel.
  assert.deepEqual(M.islesAsymExitV1(rules, {...from, seed: 5}, () => true), M.islesAsymExitV1(rules, {...from, seed: 5}));
});
