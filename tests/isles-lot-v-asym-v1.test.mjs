// Lot V (Story ISLES-LOT-V): « Humains contre yautja ». A death in the world counts (the yautja wins when the human dies, the
// human wins when the yautja is killed), never as a trophy nor a fault; the return marks of a human spared after his
// surrender, and the bigger reward of his next match won; the new message and the additive save field.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesRoomModesV1";
export {islesRealtimeParseV1} from "./app/game/isles/islesRealtimeV1";
export {migrateIslesProfileV1, defaultIslesProfileV1} from "./app/game/isles/islesSaveV1";`,
resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesRoomModesV1.json', 'utf8'));
const X = rules.asymmetric.match;

function start(seats = [['y', 'yautja'], ['h1', 'argos']]) {
  let lobby = M.createIslesAsymLobbyV1(rules);
  for (const [from, role] of seats) lobby = M.islesAsymSeatV1(lobby, rules, {from, role, ready: true});
  const made = M.createIslesAsymMatchV1(lobby, rules);
  assert.ok(made);
  return made;
}
/** A seed for which the eldest's draw gives (or not) a hidden knife to `who`. */
const seedFor = (who, knife) => { for (let s = 1; s < 5000; s++) if ((M.islesAsymRollV1(s, 'knife:' + who) < X.hiddenKnifeChance) === knife) return s; throw new Error('seed'); };

test('le humain mort dans le monde : le yautja gagne, sans trophée ni faute', () => {
  const out = M.islesAsymFallV1(start(), rules, {id: 'h1'});
  assert.equal(out.fallen, true);
  assert.equal(out.state.trophies, 0);
  const y = out.state.players.find(p => p.id === 'y');
  assert.equal(y.status, 'active'); assert.equal(y.honor, 0);
  assert.deepEqual(M.islesAsymOutcomeV1(out.state, rules)?.winner, 'yautja');
});

test('le yautja mort dans le monde : les humains gagnent', () => {
  const out = M.islesAsymFallV1(start(), rules, {id: 'y'});
  const end = M.islesAsymOutcomeV1(out.state, rules);
  assert.equal(end.winner, 'human'); assert.equal(end.kind, 'yautja-abattus');
});

test('un humain rendu mort dans le monde n’est pas une faute du yautja', () => {
  const surrendered = M.islesAsymSurrenderV1(start(), rules, {id: 'h1', seed: seedFor('h1', false)}).state;
  const out = M.islesAsymFallV1(surrendered, rules, {id: 'h1'});
  assert.equal(out.state.players.find(p => p.id === 'y').status, 'active');
  assert.equal(M.islesAsymOutcomeV1(out.state, rules).winner, 'yautja');
});

test('une chute est refusée pour un joueur hors jeu ou inconnu', () => {
  const once = M.islesAsymFallV1(start(), rules, {id: 'h1'}).state;
  assert.equal(M.islesAsymFallV1(once, rules, {id: 'h1'}).fallen, false);
  assert.equal(M.islesAsymFallV1(once, rules, {id: 'zz'}).fallen, false);
});

test('l’humain rendu et épargné gagne une marque de retour, plafonnée', () => {
  const seats = [['y', 'yautja'], ['h1', 'argos'], ['h2', 'chasseur-humain']];
  let state = M.islesAsymSurrenderV1(start(seats), rules, {id: 'h1', seed: seedFor('h1', false)}).state;
  state = {...state, time: rules.asymmetric.limitSeconds};
  const end = M.islesAsymOutcomeV1(state, rules);
  assert.equal(end.winner, 'human', 'h2 a tenu');
  const me = state.players.find(p => p.id === 'h1');
  assert.deepEqual(M.islesAsymReturnV1(0, me, end, rules), {marks: 1, bonus: 0, spared: true});
  assert.equal(M.islesAsymReturnV1(X.returnMarkMax, me, end, rules).marks, X.returnMarkMax);
});

test('revenu, l’humain qui gagne touche la récompense de ses marques ; perdu, elles s’effacent', () => {
  const me = start().players.find(p => p.id === 'h1');
  assert.deepEqual(M.islesAsymReturnV1(2, me, {winner: 'human', kind: 'fuite'}, rules), {marks: 0, bonus: 2 * X.returnWinHonor, spared: false});
  assert.deepEqual(M.islesAsymReturnV1(2, me, {winner: 'yautja', kind: 'chasse'}, rules), {marks: 0, bonus: 0, spared: false});
  assert.deepEqual(M.islesAsymReturnV1(2, me, {winner: 'human', kind: 'abandon'}, rules), {marks: 2, bonus: 0, spared: false}, 'un abandon ne change rien');
  const y = start().players.find(p => p.id === 'y');
  assert.equal(M.islesAsymReturnV1(2, y, {winner: 'yautja', kind: 'chasse'}, rules).marks, 2, 'joué en yautja, les marques attendent');
});

test('le couteau dégainé ne vaut pas épargné', () => {
  const s = M.islesAsymSurrenderV1(start(), rules, {id: 'h1', seed: seedFor('h1', true)}).state;
  const drawn = M.islesAsymKnifeDrawV1(s, rules, {id: 'h1'}).state.players.find(p => p.id === 'h1');
  assert.equal(M.islesAsymReturnV1(0, drawn, {winner: 'human', kind: 'tenir'}, rules).spared, false);
});

test('le message asymFall passe le contrôle de la salle et sa porte de débit', () => {
  assert.ok(M.ISLES_ASYM_MATCH_EVENTS_V1.includes('asymFall'));
  assert.deepEqual(M.islesRoomModesParseV1('asymFall', {from: 'h1', match: 3}, rules), {type: 'asymFall', from: 'h1', match: 3});
  assert.equal(M.islesRoomModesParseV1('asymFall', {from: 'h1', match: 0}, rules), null);
  assert.ok(X.minIntervalMs.asymFall > 0);
  const gate = M.createIslesAsymGateV1(rules);
  assert.equal(gate.allow({type: 'asymFall', from: 'h1', match: 3}, 1000), true);
  assert.equal(gate.allow({type: 'asymFall', from: 'h1', match: 3}, 1000 + X.minIntervalMs.asymFall - 1), false);
});

test('la sauvegarde garde les marques de retour (champ additif, borné)', () => {
  assert.equal(M.migrateIslesProfileV1({...M.defaultIslesProfileV1(), asymReturnV1: 2}).asymReturnV1, 2);
  assert.equal(M.migrateIslesProfileV1({...M.defaultIslesProfileV1(), asymReturnV1: 99}).asymReturnV1, 9);
  assert.equal('asymReturnV1' in M.migrateIslesProfileV1(M.defaultIslesProfileV1()), false);
  assert.equal('asymReturnV1' in M.migrateIslesProfileV1({...M.defaultIslesProfileV1(), asymReturnV1: 'x'}), false);
});
