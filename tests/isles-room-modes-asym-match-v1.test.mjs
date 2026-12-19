/** The Isles · lot O (GD6), Story ISLES-LOT-O-ASYM: the online match of « Humains contre yautja ».
 * Pure and deterministic, no network: victory at the trophy threshold, human victories (yautja down, time, escape), surrender
 * and the fault of striking a surrendered human down, the hidden knife drawn from the eldest's seed, drawing it arms again,
 * the knife kill bonus, the eldest's checks of reach and rate, the next eldest taking over, the messages and their bounds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesRoomModesV1";
export {islesRealtimeParseV1} from "./app/game/isles/islesRealtimeV1";
export {migrateIslesProfileV1, defaultIslesProfileV1, recordIslesAsymMatchV1} from "./app/game/isles/islesSaveV1";`,
resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesRoomModesV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const A = rules.asymmetric, X = A.match, T = A.tools;
const reach = range => range + X.maxSpeed * X.lagToleranceSeconds;

/** A running match: yautja `y`, humans `h1` (ARGOS), `h2` (hunter), `h3` (ARGOS). */
function start(seats = [['y', 'yautja'], ['h1', 'argos'], ['h2', 'chasseur-humain'], ['h3', 'argos']]) {
  let lobby = M.createIslesAsymLobbyV1(rules);
  for (const [from, role] of seats) lobby = M.islesAsymSeatV1(lobby, rules, {from, role, ready: true});
  const made = M.createIslesAsymMatchV1(lobby, rules);
  assert.ok(made);
  return made;
}
const hit = (state, from, to, weapon, more = {}) => M.islesAsymHitV1(state, rules, {from, to, damage: A.maxDamage, weapon, distance: 1, ...more});
const tick = (state, dt, present = state.players.map(p => p.id)) => M.stepIslesAsymMatchV1(state, rules, {dt, present});
/** A seed for which the eldest's draw gives (or not) a hidden knife to `who`. */
const seedFor = (who, knife) => { for (let s = 1; s < 10000; s++) if ((M.islesAsymRollV1(s, 'knife:' + who) < X.hiddenKnifeChance) === knife) return s; throw new Error('no seed'); };

test('the data of the match: threshold, knife, takeover and reach are in the JSON, thermal as the perception of the world', () => {
  assert.equal(X.trophiesToWin, 2);
  assert.ok(X.hiddenKnifeChance > 0 && X.hiddenKnifeChance < 1);
  assert.equal(X.takeoverSnapSeconds, 3);
  assert.equal(X.lagToleranceSeconds, 0.3);
  assert.equal(X.hitsPerSecond, 4);
  assert.equal(T.reveal.thermal, living.people.perception.thermalCloaked, 'la thermique garde la portée thermalCloaked');
  assert.ok(T.weapons.knife.range < T.weapons.blade.range, 'le couteau est une arme de contact');
});

test('yautja win at the threshold of trophies taken on armed humans, before the time', () => {
  let state = start();
  state = hit(state, 'y', 'h1', 'blade').state;
  assert.equal(state.trophies, 1);
  assert.equal(M.islesAsymOutcomeV1(state, rules), null, 'un trophée ne suffit pas');
  state = tick(state, 1);
  const second = hit(state, 'y', 'h2', 'plasma', {distance: 40});
  assert.equal(second.honor, A.yautjaKillHonor);
  assert.deepEqual(M.islesAsymOutcomeV1(second.state, rules), {winner: 'yautja', kind: 'chasse', text: M.islesAsymOutcomeTextV1('chasse')});
  assert.equal(second.state.players.find(p => p.id === 'h3').status, 'active', 'pas besoin de tuer tout le monde');
});

test('humans win when every yautja is down, when they hold until the end, or when they escape', () => {
  const weak = start(); weak.players[0].health = 20;
  const shot = hit(weak, 'h1', 'y', 'rifle', {distance: 80});
  assert.equal(shot.downed, true); assert.equal(shot.honor, X.humanKillHonor); assert.equal(shot.knifeKill, false);
  assert.equal(M.islesAsymOutcomeV1(shot.state, rules).kind, 'yautja-abattus');
  assert.equal(M.islesAsymOutcomeV1(shot.state, rules).winner, 'human');
  const held = tick(hit(start(), 'y', 'h1', 'blade').state, A.limitSeconds);
  assert.deepEqual(M.islesAsymOutcomeV1(held, rules), {winner: 'human', kind: 'tenir', text: M.islesAsymOutcomeTextV1('tenir')});
  let fled = tick(start([['y', 'yautja'], ['h1', 'argos']]), A.extractionOpensSeconds);
  assert.equal(M.islesAsymEscapeV1(fled, rules, {id: 'h1', distance: reach(T.extractionRadius) + 1}).escaped, false, 'trop loin de la sortie');
  fled = M.islesAsymEscapeV1(fled, rules, {id: 'h1', distance: T.extractionRadius}).state;
  assert.equal(M.islesAsymOutcomeV1(fled, rules).kind, 'fuite');
});

test('a human who surrenders is unarmed: striking him down is a fault; sparing him gives honour', () => {
  let state = start();
  const out = M.islesAsymSurrenderV1(state, rules, {id: 'h1', seed: seedFor('h1', false)});
  assert.equal(out.surrendered, true); assert.equal(out.knife, false);
  state = out.state;
  const h1 = state.players.find(p => p.id === 'h1');
  assert.equal(h1.armed, false); assert.equal(h1.surrendered, true);
  assert.equal(hit(state, 'h1', 'y', 'rifle').reason, 'unarmed', 'il a lâché son arme');
  assert.equal(M.islesAsymSurrenderV1(state, rules, {id: 'y', seed: 1}).surrendered, false, 'un yautja ne se rend pas');
  assert.equal(M.islesAsymEscapeV1(tick(state, A.extractionOpensSeconds), rules, {id: 'h1'}).escaped, false, 'un humain rendu ne fuit pas');
  const finish = hit(state, 'y', 'h1', 'blade');
  assert.equal(finish.fault, true); assert.equal(finish.honor, 0);
  assert.equal(finish.state.trophies, 0, 'pas de trophée sur un désarmé');
  assert.equal(finish.state.players.find(p => p.id === 'y').status, 'disgraced');
  assert.equal(M.islesAsymOutcomeV1(finish.state, rules).kind, 'deshonneur');
  // spared to the end: the others hold, the yautja gains spareHonor for the spared one.
  const end = tick(state, A.limitSeconds), outcome = M.islesAsymOutcomeV1(end, rules);
  assert.equal(outcome.kind, 'tenir');
  assert.equal(M.islesAsymSettleV1(end, rules, outcome).players.find(p => p.id === 'y').honor, X.spareHonor);
});

test('the hidden knife is drawn from the eldest seed, the same every time, and never sent in a snapshot', () => {
  const seed = seedFor('h1', true);
  const a = M.islesAsymSurrenderV1(start(), rules, {id: 'h1', seed}), b = M.islesAsymSurrenderV1(start(), rules, {id: 'h1', seed});
  assert.equal(a.knife, true); assert.equal(b.knife, true, 'même graine, même tirage');
  assert.equal(a.state.players.find(p => p.id === 'h1').knife, 'hidden');
  const snap = M.islesAsymSnapOfV1(a.state);
  assert.equal(snap.players.find(p => p.id === 'h1').knife, 'none', 'les autres ne voient pas le couteau');
  assert.equal(snap.hits, undefined);
  let hidden = 0;
  for (let s = 1; s <= 2000; s++) if (M.islesAsymRollV1(s, 'knife:h1') < X.hiddenKnifeChance) hidden++;
  assert.ok(Math.abs(hidden / 2000 - X.hiddenKnifeChance) < 0.05, 'la fréquence suit hiddenKnifeChance');
  const wire = {from: 'y', match: 1, exit: {x: 0, z: 0}, state: {...snap, players: snap.players.map(p => p.id === 'h1' ? {...p, knife: 'hidden'} : p)}};
  assert.equal(M.islesRealtimeParseV1('asymStart', wire), null, 'un couteau caché n’est jamais accepté sur le réseau');
});

test('drawing the knife arms again; the knife strikes at contact after the draw; a knife kill gives the bonus', () => {
  let state = M.islesAsymSurrenderV1(start(), rules, {id: 'h1', seed: seedFor('h1', true)}).state;
  assert.equal(M.islesAsymKnifeDrawV1(state, rules, {id: 'h2'}).drawn, false, 'sans couteau caché, rien à dégainer');
  state = M.islesAsymKnifeDrawV1(state, rules, {id: 'h1'}).state;
  const h1 = state.players.find(p => p.id === 'h1');
  assert.equal(h1.armed, true); assert.equal(h1.surrendered, false); assert.equal(h1.knife, 'drawn');
  assert.equal(hit(state, 'h1', 'y', 'knife').reason, 'weapon', 'encore en train de dégainer');
  state = tick(state, T.knifeDrawSeconds);
  assert.equal(hit(state, 'h1', 'y', 'knife', {distance: reach(T.weapons.knife.range) + 0.1}).reason, 'range', 'contact seulement');
  assert.equal(hit(state, 'h2', 'y', 'knife').reason, 'weapon', 'pas de couteau pour un autre');
  // armed again: the yautja may strike him down without fault.
  const answer = hit(state, 'y', 'h1', 'blade');
  assert.equal(answer.fault, false); assert.equal(answer.state.trophies, 1);
  state.players.find(p => p.id === 'y').health = 50;
  const stab = hit(state, 'h1', 'y', 'knife');
  assert.equal(stab.downed, true); assert.equal(stab.knifeKill, true);
  assert.equal(stab.honor, X.humanKillHonor + X.hiddenKnifeKillBonus);
  assert.ok(stab.honor > hit(state, 'h2', 'y', 'rifle').honor, 'le couteau rapporte plus');
});

test('the eldest checks reach, rate, weapon of the role and bounds the damage', () => {
  const state = start();
  assert.equal(hit(state, 'y', 'h1', 'blade', {distance: reach(T.weapons.blade.range) + 0.01}).reason, 'range');
  assert.equal(hit(state, 'y', 'h1', 'blade', {distance: reach(T.weapons.blade.range)}).reason, 'hit');
  assert.equal(hit(state, 'y', 'h1', 'blade', {distance: Infinity}).reason, 'range', 'position inconnue');
  assert.equal(hit(state, 'h1', 'y', 'shotgun').reason, 'weapon', 'le fusil à pompe n’est pas de l’ARGOS');
  assert.equal(hit(state, 'y', 'h1', 'rifle').reason, 'weapon');
  assert.equal(hit(state, 'h1', 'y', 'rifle', {damage: 1e4}).damage, T.weapons.rifle.damage);
  let s = state;
  for (let i = 0; i < X.hitsPerSecond; i++) { const out = hit(s, 'h1', 'y', 'rifle', {damage: 1}); assert.equal(out.reason, 'hit'); s = out.state; }
  assert.equal(hit(s, 'h1', 'y', 'rifle', {damage: 1}).reason, 'rate', 'pas plus de hitsPerSecond coups par seconde');
  assert.equal(hit(s, 'h2', 'y', 'rifle', {damage: 1}).reason, 'hit', 'le débit est compté par joueur');
  assert.equal(hit(tick(s, 1), 'h1', 'y', 'rifle', {damage: 1}).reason, 'hit', 'une seconde plus tard');
});

test('reveal: lamp for every human, thermal for ARGOS only, within reach; the yautja stays marked revealSeconds', () => {
  const state = start();
  const lamp = M.islesAsymRevealV1(state, rules, {from: 'h2', to: 'y', means: 'lamp', distance: T.reveal.lamp});
  assert.equal(lamp.revealed, true);
  assert.equal(lamp.state.players.find(p => p.id === 'y').revealedUntil, X.revealSeconds);
  assert.equal(M.islesAsymRevealV1(state, rules, {from: 'h2', to: 'y', means: 'thermal', distance: 1}).revealed, false, 'thermique réservée à l’ARGOS');
  assert.equal(M.islesAsymRevealV1(state, rules, {from: 'h1', to: 'y', means: 'thermal', distance: 1}).revealed, true);
  assert.equal(M.islesAsymRevealV1(state, rules, {from: 'h1', to: 'y', means: 'thermal', distance: reach(T.reveal.thermal) + 1}).revealed, false);
  assert.equal(M.islesAsymRevealV1(state, rules, {from: 'y', to: 'h1', means: 'lamp', distance: 1}).revealed, false);
});

test('the next eldest resumes from a snapshot younger than takeoverSnapSeconds, else the match is void', () => {
  assert.equal(M.islesAsymTakeoverV1(rules, {snapAgeSeconds: 0.5}), 'resume');
  assert.equal(M.islesAsymTakeoverV1(rules, {snapAgeSeconds: X.takeoverSnapSeconds - 0.01}), 'resume');
  assert.equal(M.islesAsymTakeoverV1(rules, {snapAgeSeconds: X.takeoverSnapSeconds}), 'void');
  assert.equal(M.islesAsymTakeoverV1(rules, {snapAgeSeconds: NaN}), 'void');
  let state = hit(start(), 'y', 'h1', 'blade').state;
  state = tick(state, 12.5);
  const again = M.islesAsymMatchOfSnapV1(M.islesAsymSnapOfV1(state));
  assert.equal(again.time, 12.5); assert.equal(again.trophies, 1);
  assert.deepEqual(again.players, state.players);
  const left = tick(again, 0.5, ['h1', 'h2', 'h3']);
  assert.equal(left.players.find(p => p.id === 'y').status, 'left', 'une déconnexion passe en left');
});

test('children are never a role nor a target', () => {
  for (const [type, def] of Object.entries(living.people.types)) {
    if (def.child || def.minor) assert.equal(M.islesAsymWorldTargetV1({child: !!def.child, minor: !!def.minor, armed: false}).allowed, false, type);
  }
  assert.equal(Object.values(A.roles).every(role => role.adult && role.armed), true);
  let lobby = M.createIslesAsymLobbyV1(rules);
  lobby = M.islesAsymSeatV1(lobby, rules, {from: 'k', role: 'enfant', ready: true});
  assert.equal(lobby.seats.length, 0);
});

test('messages of the match: checked, bounded, and those of another match are told apart', () => {
  const P = M.islesRealtimeParseV1;
  const state = M.islesAsymSnapOfV1(start());
  const exit = {x: 10, z: -4};
  assert.deepEqual(P('asymStart', {from: 'y', match: 3, exit, state: JSON.parse(JSON.stringify(state))}), {type: 'asymStart', from: 'y', match: 3, exit, state});
  assert.equal(P('asymSnap', {from: 'y', match: 3, seq: 7, exit, state}).seq, 7);
  for (const match of [0, 100001, 1.5, '3', undefined]) assert.equal(P('asymSurrender', {from: 'h1', match}), null, 'match ' + match);
  assert.deepEqual(P('asymHit', {from: 'h1', match: 3, to: 'y', weapon: 'rifle', damage: 20}), {type: 'asymHit', from: 'h1', match: 3, to: 'y', weapon: 'rifle', damage: 20});
  assert.equal(P('asymHit', {from: 'h1', match: 3, to: 'y', weapon: 'laser', damage: 20}), null);
  assert.equal(P('asymHit', {from: 'h1', match: 3, to: 'y', weapon: 'rifle', damage: A.maxDamage + 1}), null);
  assert.equal(P('asymHit', {from: 'h1', match: 3, to: 'h1', weapon: 'rifle', damage: 1}), null);
  assert.equal(P('asymReveal', {from: 'h1', match: 3, to: 'y', means: 'sonar'}), null);
  assert.equal(P('asymReveal', {from: 'h1', match: 3, to: 'y', means: 'dog'}).means, 'dog');
  assert.deepEqual(P('asymSecret', {from: 'y', match: 3, to: 'h1', knife: true}), {type: 'asymSecret', from: 'y', match: 3, to: 'h1', knife: true});
  assert.equal(P('asymSecret', {from: 'y', match: 3, to: 'h1', knife: false}), null);
  assert.deepEqual(P('asymKnife', {from: 'h1', match: 3}), {type: 'asymKnife', from: 'h1', match: 3});
  assert.equal(P('asymResult', {from: 'y', match: 3, winner: 'yautja', kind: 'victoire', state}), null);
  assert.equal(P('asymResult', {from: 'y', match: 3, winner: 'human', kind: 'tenir', state}).kind, 'tenir');
  assert.equal(P('asymSnap', {from: 'y', match: 3, seq: 1, exit: {x: 1e6, z: 0}, state}), null, 'sortie hors bornes');
  assert.equal(P('asymSnap', {from: 'y', match: 3, seq: 1, exit, state: {...state, players: state.players.map(p => ({...p, health: 1e5}))}}), null, 'vie hors bornes');
  // the gate: increasing (match, seq) and the rate of each type.
  const gate = M.createIslesAsymGateV1(rules);
  assert.equal(gate.allow({type: 'asymSnap', from: 'y', match: 3, seq: 5}, 0), true);
  assert.equal(gate.allow({type: 'asymSnap', from: 'y', match: 3, seq: 6}, 50), false, 'trop tôt');
  assert.equal(gate.allow({type: 'asymSnap', from: 'y', match: 3, seq: 5}, 1000), false, 'séquence rejouée');
  assert.equal(gate.allow({type: 'asymSnap', from: 'y', match: 2, seq: 99}, 2000), false, 'ancienne manche');
  assert.equal(gate.allow({type: 'asymSnap', from: 'y', match: 3, seq: 6}, 3000), true);
  assert.equal(gate.allow({type: 'asymSurrender', from: 'h1', match: 3}, 3000), true);
  assert.equal(gate.allow({type: 'asymSurrender', from: 'h1', match: 3}, 3000 + X.minIntervalMs.asymSurrender - 1), false);
});

test('the record of matches is additive in the profile', () => {
  const fresh = M.defaultIslesProfileV1();
  assert.equal(fresh.asymRecordV1, undefined);
  assert.equal(M.migrateIslesProfileV1({...fresh}).asymRecordV1, undefined, 'absent des anciens profils');
  const rec = M.recordIslesAsymMatchV1(M.recordIslesAsymMatchV1(undefined, 'yautja'), 'human');
  assert.deepEqual(rec, {played: 2, wonYautja: 1, wonHuman: 1});
  assert.deepEqual(M.migrateIslesProfileV1({...fresh, asymRecordV1: rec}).asymRecordV1, rec);
  assert.deepEqual(M.migrateIslesProfileV1({...fresh, asymRecordV1: {played: 1, wonYautja: 9, wonHuman: 9}}).asymRecordV1, {played: 1, wonYautja: 1, wonHuman: 0});
});
