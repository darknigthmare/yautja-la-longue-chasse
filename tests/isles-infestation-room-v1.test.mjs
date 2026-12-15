import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationRoomV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8')).room;
const S = R.creatureSide, HOST = 'h1', ANA = 'p2', BO = 'p3', CY = 'p4', SPEED = 6, TICK = 1 / S.intentHz;
const BITE = S.actions.default.bite, LEAP = S.actions.default.leap;

const creature = (id, more = {}) => ({id, x: 0, z: 0, alive: true, caste: 'guard', speed: SPEED, ...more});
const QUEEN = creature('reine', {caste: 'queen', queen: true, speed: 3});
const context = (more = {}) => ({now: 100, enabled: true, players: [HOST, ANA, BO, CY], creatures: [creature('c2'), creature('c1'), QUEEN],
  targets: [{id: 'chasseur', x: 1, z: 0}, {id: 'enfant', x: 1, z: 0, protected: true}, {id: 'loin', x: 50, z: 0}], ...more});
const host = (state, message, ctx = context()) => M.hostInfestationRoomMessageV1(state, R, message, ctx);
const claim = (from, more = {}) => ({type: 'inf-claim', from, role: 'creature', ...more});
const intent = (from, seq, more = {}) => ({type: 'inf-intent', from, seq, creature: 'c1', x: 0, z: 0, facing: 0, ...more});
/** A host state where `from` already leads a creature. */
const leading = (from = ANA, more = {}) => host(M.createInfestationRoomHostStateV1(), claim(from, more)).state;

test('les règles exportées sont celles du fichier de données', () => {
  assert.deepEqual(M.ISLES_INFESTATION_ROOM_RULES_V1, R);
});

test('protocole : chaque message valide est relu tel quel', () => {
  const messages = [
    ['inf-claim', {from: ANA, role: 'creature'}], ['inf-claim', {from: ANA, role: 'queen', creature: 'reine'}], ['inf-release', {from: ANA}],
    ['inf-intent', {from: ANA, seq: 3, creature: 'c1', x: 1.5, z: -2, facing: 0.4}], ['inf-intent', {from: ANA, seq: 4, creature: 'c1', x: 1, z: 2, facing: 0, action: 'bite', target: 'chasseur'}],
    ['inf-grant', {from: HOST, to: ANA, creature: 'c1', role: 'creature', epoch: 1}], ['inf-deny', {from: HOST, to: ANA, reason: 'full'}],
    ['inf-revoke', {from: HOST, to: ANA, creature: 'c1', reason: 'dead'}], ['inf-correct', {from: HOST, to: ANA, seq: 3, creature: 'c1', x: 0, z: 0}],
    ['inf-deed', {from: HOST, by: ANA, deed: 'queen', target: 'reine'}], ['inf-score', {from: HOST, rows: [{id: ANA, kills: 3, queens: 1, hosts: 2, downed: 0, taken: 0}]}],
  ];
  for (const [event, payload] of messages) assert.deepEqual(M.infestationRoomParseV1(event, JSON.parse(JSON.stringify(payload))), {type: event, ...payload}, event);
  for (const reason of Object.keys(R.reasons)) assert.ok(M.infestationRoomParseV1('inf-deny', {from: HOST, to: ANA, reason}), 'raison ' + reason);
});

test('protocole : tout message mal formé, trop long ou portant autre chose est refusé', () => {
  const row = {id: ANA, kills: 1, queens: 0, hosts: 0, downed: 0, taken: 0}, long = 'x'.repeat(65);
  const bad = [
    ['inf-claim', null], ['inf-claim', []], ['inf-claim', {role: 'creature'}], ['inf-claim', {from: '', role: 'creature'}], ['inf-claim', {from: long, role: 'creature'}],
    ['inf-claim', {from: ANA, role: 'reine'}], ['inf-claim', {from: ANA, role: 'creature', creature: 7}], ['inf-claim', {from: ANA, role: 'creature', extra: 1}],
    ['inf-release', {from: ANA, creature: 'c1'}],
    ['inf-intent', {from: ANA, seq: -1, creature: 'c1', x: 0, z: 0, facing: 0}], ['inf-intent', {from: ANA, seq: 1.5, creature: 'c1', x: 0, z: 0, facing: 0}],
    ['inf-intent', {from: ANA, seq: 1, creature: 'c1', x: NaN, z: 0, facing: 0}], ['inf-intent', {from: ANA, seq: 1, creature: 'c1', x: 1e9, z: 0, facing: 0}],
    ['inf-intent', {from: ANA, seq: 1, creature: 'c1', x: '0', z: 0, facing: 0}], ['inf-intent', {from: ANA, seq: 1, creature: 'c1', x: 0, z: 0, facing: 0, target: 'chasseur'}],
    ['inf-intent', {from: ANA, seq: 1, creature: 'c1', x: 0, z: 0, facing: 0, action: 'x'.repeat(25)}], ['inf-intent', {from: ANA, seq: 1, creature: 'c1', x: 0, z: 0, facing: 0, damage: 999}],
    ['inf-grant', {from: HOST, to: ANA, creature: 'c1', role: 'creature'}], ['inf-deny', {from: HOST, to: ANA, reason: 'parce que'}],
    ['inf-revoke', {from: HOST, to: ANA, creature: long, reason: 'dead'}], ['inf-correct', {from: HOST, to: ANA, seq: 1, creature: 'c1', x: 0}],
    ['inf-deed', {from: HOST, by: ANA, deed: 'triche', target: 'c1'}], ['inf-deed', {from: HOST, by: ANA, deed: 'kill', target: 'c1', honor: 9999}],
    ['inf-score', {from: HOST, rows: 'x'}], ['inf-score', {from: HOST, rows: [row, row]}], ['inf-score', {from: HOST, rows: [{...row, kills: -1}]}], ['inf-score', {from: HOST, rows: [{...row, bonus: 1}]}],
    ['inf-score', {from: HOST, rows: Array.from({length: R.maxRows + 1}, (_, i) => ({...row, id: 'p' + i}))}],
    ['state', {from: ANA}], ['inf-inconnu', {from: ANA}], [undefined, {from: ANA}],
  ];
  for (const [event, payload] of bad) assert.equal(M.infestationRoomParseV1(event, payload), null, event + ' ' + JSON.stringify(payload));
});

test('l’hôte de la salle est le plus ancien présent', () => {
  assert.equal(M.infestationRoomHostV1([{id: 'b', joinedAt: 20}, {id: 'a', joinedAt: 30}, {id: 'c', joinedAt: 10}]), 'c');
  assert.equal(M.infestationRoomHostV1([{id: 'b', joinedAt: 5}, {id: 'a', joinedAt: 5}]), 'a', 'à égalité : le plus petit identifiant');
  assert.equal(M.infestationRoomHostV1([]), null);
});

test('classement : créatures, reines et hôtes délivrés ; un fait ne compte qu’une fois', () => {
  let board = M.createInfestationBoardV1();
  const deed = (by, kind, target) => { board = M.applyInfestationRoomDeedV1(board, {by, deed: kind, target}); };
  for (let i = 0; i < 6; i++) deed(ANA, 'kill', 'a' + i);
  deed(BO, 'queen', 'reine'); deed(BO, 'kill', 'b1'); deed(CY, 'host', 'h1'); deed(CY, 'host', 'h2'); deed(CY, 'kill', 'c9');
  const before = board;
  deed(CY, 'kill', 'a0'); deed(ANA, 'queen', 'reine'); deed(ANA, 'kill', 'reine'); deed(ANA, 'host', 'h1');
  assert.equal(board, before, 'déjà attribué : même tableau');
  const view = M.infestationScoreboardV1(R, board, {[HOST]: 'Hôte', [ANA]: 'Ana', [BO]: 'Bo', [CY]: 'Cy'});
  assert.deepEqual(view.hunters.map(row => row.name), ['Bo', 'Cy', 'Ana', 'Hôte']);
  const bo = view.hunters[0];
  assert.deepEqual([bo.kills, bo.queens, bo.points, bo.rank], [2, 1, R.score.queen + R.score.kill, 1], 'une reine compte aussi comme créature');
  assert.equal(view.hunters[1].points, 2 * R.score.hostDelivered + R.score.kill); assert.equal(view.hunters[2].points, 6 * R.score.kill);
  assert.deepEqual(view.hunters.map(row => row.rank), [1, 2, 3, 4]);
  assert.deepEqual(view.total, {kills: 9, queens: 1, hosts: 2, points: bo.points + view.hunters[1].points + view.hunters[2].points});
  assert.deepEqual(view.creatures, []);
});

test('classement : égalités départagées par reines, hôtes puis créatures ; même rang si tout est égal', () => {
  const rows = {a: {id: 'a', kills: R.score.queen, queens: 0, hosts: 0, downed: 0, taken: 0}, b: {id: 'b', kills: 1, queens: 1, hosts: 0, downed: 0, taken: 0},
    c: {id: 'c', kills: 2, queens: 0, hosts: 0, downed: 0, taken: 0}, d: {id: 'd', kills: 2, queens: 0, hosts: 0, downed: 0, taken: 0}};
  const view = M.infestationScoreboardV1(R, {rows, attributed: {}}, {});
  assert.deepEqual(view.hunters.map(row => row.id), ['b', 'a', 'c', 'd'], 'à points égaux, la reine passe devant');
  assert.equal(view.hunters[0].points, view.hunters[1].points);
  assert.deepEqual(view.hunters.map(row => row.rank), [1, 2, 3, 3]);
  assert.equal(view.hunters[1].name, 'a', 'un joueur parti garde sa ligne');
  const many = Object.fromEntries(Array.from({length: R.maxRows + 4}, (_, i) => ['z' + i, {id: 'z' + i, kills: i, queens: 0, hosts: 0, downed: 0, taken: 0}]));
  assert.equal(M.infestationScoreboardV1(R, {rows: many, attributed: {}}, {}).hunters.length, R.maxRows);
});

test('classement : le camp des créatures a le sien', () => {
  let board = M.createInfestationBoardV1();
  for (const [by, kind, target] of [[ANA, 'hunter-downed', 'x1'], [ANA, 'host-taken', 'y1'], [BO, 'host-taken', 'y2'], [BO, 'kill', 'k1']]) board = M.applyInfestationRoomDeedV1(board, {by, deed: kind, target});
  const view = M.infestationScoreboardV1(R, board, {[ANA]: 'Ana', [BO]: 'Bo', [CY]: 'Cy'}, [CY]);
  assert.deepEqual(view.creatures.map(row => [row.name, row.points]), [['Ana', R.creatureScore.hunterDowned + R.creatureScore.hostTaken], ['Bo', R.creatureScore.hostTaken], ['Cy', 0]]);
  assert.deepEqual(view.hunters.map(row => row.name), ['Bo'], 'qui n’a dirigé que des créatures n’est pas classé chasseur');
});

test('demande : l’hôte accorde une créature libre, la première par identifiant, ou celle demandée', () => {
  const fresh = M.createInfestationRoomHostStateV1();
  const first = host(fresh, claim(ANA));
  assert.deepEqual(first.out, [{type: 'inf-grant', to: ANA, creature: 'c1', role: 'creature', epoch: 1}]);
  assert.deepEqual(fresh, M.createInfestationRoomHostStateV1(), 'état d’entrée intact');
  const second = host(first.state, claim(BO));
  assert.deepEqual(second.out, [{type: 'inf-grant', to: BO, creature: 'c2', role: 'creature', epoch: 2}]);
  assert.deepEqual(host(fresh, claim(ANA, {creature: 'c2'})).out[0].creature, 'c2');
  assert.deepEqual(host(fresh, claim(HOST)).out[0].type, 'inf-grant', 'l’hôte peut aussi diriger une créature');
  assert.deepEqual(host(fresh, claim(ANA, {role: 'queen'})).out, [{type: 'inf-grant', to: ANA, creature: 'reine', role: 'queen', epoch: 1}]);
});

test('demande : chaque refus a sa raison, et sa phrase en français', () => {
  const fresh = M.createInfestationRoomHostStateV1(), one = leading(ANA);
  const reason = step => { assert.equal(step.out.length, 1); assert.equal(step.out[0].type, 'inf-deny'); return step.out[0].reason; };
  assert.equal(reason(host(fresh, claim(ANA), context({enabled: false}))), 'disabled');
  assert.equal(reason(host(one, claim(ANA), context({now: 100 + S.claimCooldownSeconds}))), 'already');
  assert.equal(reason(host(one, claim(ANA), context({now: 101}))), 'too-soon');
  assert.equal(reason(host(one, claim(BO, {creature: 'c1'}))), 'taken');
  assert.equal(reason(host(fresh, claim(ANA, {creature: 'absente'}))), 'unavailable');
  assert.equal(reason(host(fresh, claim(ANA, {creature: 'reine'}))), 'unavailable', 'la reine ne se prend pas comme une créature');
  assert.equal(reason(host(fresh, claim(ANA), context({creatures: [creature('c1', {alive: false}), creature('c2', {controllable: false})]}))), 'unavailable');
  assert.equal(reason(host(fresh, claim(ANA, {role: 'queen'}), context({allowQueen: false}))), 'no-queen');
  assert.equal(reason(host(fresh, claim(ANA, {role: 'queen'}), context({creatures: [creature('c1')]}))), 'no-queen');
  assert.equal(reason(host(leading(ANA, {role: 'queen'}), claim(BO, {role: 'queen'}))), 'taken');
  const two = host(one, claim(BO)).state;
  assert.equal(Object.keys(two.controllers).length, S.maxPlayers);
  assert.equal(reason(host(two, claim(CY))), 'full');
  assert.equal(reason(host(fresh, claim(ANA), context({players: [ANA]}))), 'min-hunters', 'seul dans la salle');
  assert.equal(reason(host(one, claim(HOST), context({players: [HOST, ANA]}))), 'min-hunters', 'il resterait zéro chasseur');
  for (const key of ['disabled', 'full', 'min-hunters', 'already', 'taken', 'unavailable', 'no-queen', 'too-soon', 'dead', 'left', 'released', 'host-changed']) assert.ok(R.reasons[key].length > 5, key);
  const stranger = host(fresh, claim('intrus'));
  assert.deepEqual(stranger.out, []); assert.equal(stranger.refused, 'unknown-player');
});

test('intention : acceptée dans l’ordre et à portée de déplacement, sinon corrigée', () => {
  const state = leading();
  const reach = SPEED * TICK * S.speedTolerance + S.reachSlackMeters;
  const ok = host(state, intent(ANA, 1, {x: reach - 0.01, facing: 1.2}), context({now: 100 + TICK}));
  assert.deepEqual(ok.intent, {by: ANA, creature: 'c1', x: reach - 0.01, z: 0, facing: 1.2}); assert.deepEqual(ok.out, []); assert.equal(ok.refused, undefined);
  assert.equal(host(ok.state, intent(ANA, 1), context({now: 100 + 2 * TICK})).refused, 'stale');
  assert.equal(host(ok.state, intent(ANA, 0), context({now: 100 + 2 * TICK})).refused, 'stale');
  const far = host(state, intent(ANA, 1, {x: reach + 0.01}), context({now: 100 + TICK}));
  assert.equal(far.intent, undefined); assert.equal(far.refused, 'reach');
  assert.deepEqual(far.out, [{type: 'inf-correct', to: ANA, seq: 1, creature: 'c1', x: 0, z: 0}]);
  assert.equal(host(far.state, intent(ANA, 1), context({now: 100 + 2 * TICK})).refused, 'stale', 'la séquence corrigée est consommée');
  // A long silence does not buy a teleport.
  const idle = host(state, intent(ANA, 1, {x: SPEED * 30}), context({now: 160}));
  assert.equal(idle.refused, 'reach');
  const capped = SPEED * S.maxReachSeconds * S.speedTolerance + S.reachSlackMeters;
  assert.ok(host(state, intent(ANA, 1, {x: capped - 0.01}), context({now: 160})).intent);
});

test('intention : seul le joueur désigné dirige sa créature', () => {
  const state = leading();
  assert.equal(host(state, intent(BO, 1)).refused, 'no-controller');
  assert.equal(host(state, intent(ANA, 1, {creature: 'c2'})).refused, 'no-controller');
  assert.equal(host(state, intent('intrus', 1)).refused, 'unknown-player');
  for (const type of ['inf-grant', 'inf-deed', 'inf-score', 'inf-revoke', 'inf-deny', 'inf-correct']) {
    const forged = host(state, {type, from: ANA, to: ANA, by: ANA, creature: 'reine', role: 'queen', epoch: 99, deed: 'queen', target: 'reine', rows: [], reason: 'dead', seq: 1, x: 0, z: 0});
    assert.equal(forged.refused, 'not-host-message'); assert.equal(forged.state, state); assert.deepEqual(forged.out, []);
  }
});

test('intention : action permise à la caste, hors délai, à portée ; jamais sur une cible protégée', () => {
  const state = leading(), at = seconds => context({now: 100 + seconds});
  const bite = host(state, intent(ANA, 1, {action: 'bite', target: 'chasseur'}), at(TICK));
  assert.deepEqual(bite.intent.action, {id: 'bite', target: 'chasseur'});
  const soon = host(bite.state, intent(ANA, 2, {action: 'bite', target: 'chasseur'}), at(TICK + BITE.cooldownSeconds / 2));
  assert.equal(soon.refused, 'action-cooldown'); assert.equal(soon.intent.action, undefined); assert.ok(soon.intent, 'le déplacement reste accepté');
  assert.ok(host(soon.state, intent(ANA, 3, {action: 'bite', target: 'chasseur'}), at(TICK + BITE.cooldownSeconds)).intent.action, 'un refus ne relance pas le délai');
  for (const [more, refused] of [[{action: 'bite', target: 'enfant'}, 'action-target'], [{action: 'leap', target: 'enfant'}, 'action-target'], [{action: 'bite', target: 'loin'}, 'action-target'],
    [{action: 'bite', target: 'absent'}, 'action-target'], [{action: 'bite'}, 'action-target'], [{action: 'hiss', target: 'chasseur'}, 'action-target'],
    [{action: 'lay'}, 'action-unknown'], [{action: 'tir-plasma', target: 'chasseur'}, 'action-unknown']]) {
    const step = host(state, intent(ANA, 1, more), at(TICK));
    assert.equal(step.refused, refused, JSON.stringify(more)); assert.equal(step.intent.action, undefined);
  }
  assert.ok(LEAP.rangeMeters > BITE.rangeMeters);
  assert.deepEqual(host(state, intent(ANA, 1, {action: 'hiss'}), at(TICK)).intent.action, {id: 'hiss'});
  const queen = leading(ANA, {role: 'queen'});
  assert.deepEqual(host(queen, intent(ANA, 1, {creature: 'reine', action: 'lay'}), at(TICK)).intent.action, {id: 'lay'});
  assert.equal(host(queen, intent(ANA, 1, {creature: 'reine', action: 'leap', target: 'chasseur'}), at(TICK)).refused, 'action-unknown');
});

test('reprise : créature morte, joueur parti, camp fermé, créature rendue', () => {
  const state = host(leading(), claim(BO)).state;
  const dead = M.syncInfestationRoomHostV1(state, context({creatures: [creature('c1', {alive: false}), creature('c2')]}));
  assert.deepEqual(dead.out, [{type: 'inf-revoke', to: ANA, creature: 'c1', reason: 'dead'}]); assert.deepEqual(Object.keys(dead.state.controllers), [BO]);
  assert.deepEqual(M.syncInfestationRoomHostV1(state, context({players: [HOST, ANA, CY]})).out, [{type: 'inf-revoke', to: BO, creature: 'c2', reason: 'left'}]);
  assert.equal(M.syncInfestationRoomHostV1(state, context({enabled: false})).out.length, 2);
  const calm = M.syncInfestationRoomHostV1(state, context());
  assert.equal(calm.state, state); assert.deepEqual(calm.out, []);
  const late = host(state, intent(ANA, 1), context({creatures: [creature('c2')]}));
  assert.deepEqual(late.out, [{type: 'inf-revoke', to: ANA, creature: 'c1', reason: 'dead'}]); assert.equal(late.intent, undefined);
  const released = host(state, {type: 'inf-release', from: ANA});
  assert.deepEqual(released.out, [{type: 'inf-revoke', to: ANA, creature: 'c1', reason: 'released'}]);
  assert.equal(host(released.state, claim(CY, {creature: 'c1'})).out[0].type, 'inf-grant', 'la créature rendue est libre');
  assert.equal(host(released.state, {type: 'inf-release', from: ANA}).refused, 'no-controller');
});

test('faits : l’hôte attribue une fois et l’annonce ; le tableau part aux retardataires', () => {
  let state = M.createInfestationRoomHostStateV1();
  const first = M.hostInfestationRoomDeedV1(state, {by: ANA, deed: 'kill', target: 'c1'});
  assert.deepEqual(first.out, [{type: 'inf-deed', by: ANA, deed: 'kill', target: 'c1'}]);
  state = first.state;
  const twice = M.hostInfestationRoomDeedV1(state, {by: BO, deed: 'kill', target: 'c1'});
  assert.equal(twice.refused, 'duplicate'); assert.deepEqual(twice.out, []); assert.equal(twice.state, state);
  state = M.hostInfestationRoomDeedV1(state, {by: BO, deed: 'host', target: 'h1'}).state;
  const score = M.infestationRoomScoreMessageV1(R, state.board);
  assert.deepEqual(score, {type: 'inf-score', rows: [{id: ANA, kills: 1, queens: 0, hosts: 0, downed: 0, taken: 0}, {id: BO, kills: 0, queens: 0, hosts: 1, downed: 0, taken: 0}]});
  assert.deepEqual(M.infestationRoomParseV1('inf-score', {from: HOST, rows: JSON.parse(JSON.stringify(score.rows))}).rows, score.rows);
});

test('client : ne croit que l’hôte', () => {
  const view = M.createInfestationRoomViewV1();
  const take = (v, message, hostId = HOST, self = ANA) => M.reduceInfestationRoomViewV1(v, R, message, hostId, self);
  for (const forged of [{type: 'inf-grant', from: BO, to: BO, creature: 'reine', role: 'queen', epoch: 9}, {type: 'inf-deed', from: BO, by: BO, deed: 'queen', target: 'reine'},
    {type: 'inf-score', from: BO, rows: [{id: BO, kills: 999, queens: 99, hosts: 99, downed: 0, taken: 0}]}, {type: 'inf-revoke', from: BO, to: ANA, creature: 'c1', reason: 'dead'}])
    assert.equal(take(view, forged), view, forged.type + ' d’un autre que l’hôte');
  assert.equal(take(view, {type: 'inf-deed', from: HOST, by: BO, deed: 'kill', target: 'c1'}, null), view, 'sans hôte connu : rien');
  const granted = take(view, {type: 'inf-grant', from: HOST, to: ANA, creature: 'c1', role: 'creature', epoch: 1});
  assert.deepEqual(granted.controllers, {[ANA]: {creature: 'c1', role: 'creature', epoch: 1}});
  assert.equal(take(granted, {type: 'inf-grant', from: HOST, to: ANA, creature: 'c2', role: 'creature', epoch: 1}), granted, 'un accord plus ancien est ignoré');
  const moved = take(granted, {type: 'inf-grant', from: HOST, to: BO, creature: 'c1', role: 'creature', epoch: 2});
  assert.deepEqual(Object.keys(moved.controllers), [BO], 'une créature, un seul meneur');
  const corrected = take(granted, {type: 'inf-correct', from: HOST, to: ANA, seq: 4, creature: 'c1', x: 3, z: 2});
  assert.deepEqual(corrected.correction, {seq: 4, creature: 'c1', x: 3, z: 2});
  assert.equal(take(granted, {type: 'inf-correct', from: HOST, to: BO, seq: 4, creature: 'c1', x: 3, z: 2}), granted);
  const revoked = take(corrected, {type: 'inf-revoke', from: HOST, to: ANA, creature: 'c1', reason: 'dead'});
  assert.deepEqual(revoked.controllers, {}); assert.deepEqual(revoked.notice, {reason: 'dead', text: R.reasons.dead}); assert.equal(revoked.correction, null);
  assert.equal(take(granted, {type: 'inf-revoke', from: HOST, to: ANA, creature: 'c2', reason: 'dead'}), granted, 'reprise d’une autre créature : ignorée');
  assert.deepEqual(take(view, {type: 'inf-deny', from: HOST, to: ANA, reason: 'full'}).notice, {reason: 'full', text: R.reasons.full});
  assert.equal(take(view, {type: 'inf-deny', from: HOST, to: BO, reason: 'full'}), view);
});

test('client : les faits de l’hôte font le tableau, sans double compte ; le tableau complet le remplace', () => {
  let view = M.createInfestationRoomViewV1();
  const deed = {type: 'inf-deed', from: HOST, by: BO, deed: 'kill', target: 'c1'};
  view = M.reduceInfestationRoomViewV1(view, R, deed, HOST, ANA);
  assert.equal(M.reduceInfestationRoomViewV1(view, R, deed, HOST, ANA), view, 'le même fait reçu deux fois');
  assert.equal(view.board.rows[BO].kills, 1);
  const rows = [{id: BO, kills: 5, queens: 1, hosts: 0, downed: 0, taken: 0}, {id: CY, kills: 2, queens: 0, hosts: 3, downed: 0, taken: 0}];
  view = M.reduceInfestationRoomViewV1(view, R, {type: 'inf-score', from: HOST, rows}, HOST, ANA);
  assert.deepEqual(Object.values(view.board.rows), rows);
  assert.equal(M.reduceInfestationRoomViewV1(view, R, deed, HOST, ANA), view, 'un écho tardif ne recompte pas');
});

test('changement d’hôte : le nouvel hôte repart du tableau connu et reprend toutes les créatures', () => {
  let view = M.createInfestationRoomViewV1();
  for (const message of [{type: 'inf-grant', from: HOST, to: BO, creature: 'c2', role: 'creature', epoch: 2}, {type: 'inf-grant', from: HOST, to: ANA, creature: 'reine', role: 'queen', epoch: 1},
    {type: 'inf-deed', from: HOST, by: CY, deed: 'queen', target: 'r0'}]) view = M.reduceInfestationRoomViewV1(view, R, message, HOST, ANA);
  const takeover = M.infestationRoomTakeoverV1(view);
  assert.deepEqual(takeover.out, [{type: 'inf-revoke', to: ANA, creature: 'reine', reason: 'host-changed'}, {type: 'inf-revoke', to: BO, creature: 'c2', reason: 'host-changed'}]);
  assert.deepEqual(takeover.state.controllers, {}); assert.equal(takeover.state.board, view.board);
  assert.equal(M.hostInfestationRoomDeedV1(takeover.state, {by: ANA, deed: 'queen', target: 'r0'}).refused, 'duplicate', 'les faits déjà attribués le restent');
  // The clients follow the new host.
  for (const message of takeover.out) view = M.reduceInfestationRoomViewV1(view, R, {...message, from: ANA}, ANA, BO);
  assert.deepEqual(view.controllers, {}); assert.equal(view.notice.reason, 'host-changed');
});

test('salle : une cible marquée protégée (un enfant) n’est jamais frappée, qui que ce soit qui le demande', () => {
  const state = M.createInfestationRoomHostStateV1();
  const message = {type: 'inf-hit', from: 'b', target: 'kid', damage: 10, weapon: 'wristblades', contact: 'blade', distance: 1};
  const step = M.hostInfestationRoomHitV1(state, {}, message, {now: 1, players: ['a', 'b'], hunters: [{id: 'b', x: 0, z: 0}], targets: [{id: 'kid', x: 0, z: 1, protected: true}]});
  assert.deepEqual([step.accepted, step.refused], [null, 'unknown-target']);
});
