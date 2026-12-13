import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesModeCommonV1";
export * from "./app/game/isles/islesModeReserveHuntV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const data = JSON.parse(await readFile('app/game/data/islesNoteModesV1.json', 'utf8'));
const rules = data.reserveHunt, common = data.common, BOT = common.hunter.bot;

const SIZE = 800, STEP = 0.2, SEED = 20261213, INSTANT = 99999;
const START = {x: 400, z: 400};
const SITES = [
  {id: 'largage-nord', kind: 'drop', name: 'la clairière du nord', x: 400, z: 150},
  {id: 'largage-est', kind: 'drop', name: "la crête de l'est", x: 650, z: 450},
  {id: 'largage-sud', kind: 'drop', name: 'la plage du sud', x: 300, z: 680},
  {id: 'quai', kind: 'exit', name: 'le quai', x: 20, z: 400},
  {id: 'piste', kind: 'exit', name: 'la piste', x: 780, z: 100},
];
const world = () => F.createIslesModeFlatWorldV1(SIZE, SITES.map(site => ({...site})));
const seats = (count = 1) => Array.from({length: count}, (_, i) => ({id: 'h' + i, name: 'Chasseur ' + (i + 1), x: START.x + i * 2, z: START.z}));
const create = (settings = {}, seed = SEED) => F.createReserveHuntModeV1(world(), rules, common, seed, {hunters: seats(), ...settings});
const step = (state, w, input = {}) => F.stepReserveHuntModeV1(state, input, STEP, w, rules, common);
const near = (list, at) => list.slice().sort((a, b) => F.islesModeDistanceV1(a, at) - F.islesModeDistanceV1(b, at))[0];
const unitOf = (state, entry) => state.units.find(u => u.id === entry.id);
const lotSize = id => rules.lots[id].prey.reduce((sum, item) => sum + item.count, 0) + 1;

/** A hunter who hunts: takes the trophy of what lies dead, else walks to the nearest prey and strikes at blade range. */
function pilot(state, w, hunter) {
  const bodies = state.entries.filter(e => e.status === 'abattue').map(e => unitOf(state, e));
  const threat = near(state.units.filter(u => u.alive && F.islesModeDistanceV1(u, hunter) <= 12), hunter);
  if (threat && state.phase === 'chasse') return F.islesModeBotInputV1(hunter, threat, threat.id, STEP, BOT, w);
  if (bodies.length) return F.islesModeBotInputV1(hunter, near(bodies, hunter), null, STEP, BOT, w, {interact: true});
  const alpha = state.entries.find(e => e.alpha && e.status === 'libre');
  const prey = alpha ? unitOf(state, alpha) : near(state.units.filter(u => u.alive), hunter);
  if (!prey || state.phase !== 'chasse') return {x: hunter.x, z: hunter.z};
  return F.islesModeBotInputV1(hunter, prey, prey.id, STEP, BOT, w);
}
function play(state, w, drive, limit = rules.durationSeconds + 60) {
  for (let t = 0; t < limit && !state.outcome; t += STEP) {
    const input = {};
    for (const hunter of state.hunters) input[hunter.id] = drive(state, w, hunter);
    step(state, w, input);
  }
}
const idle = (_state, _w, hunter) => ({x: hunter.x, z: hunter.z, cloaked: true});

test('le lot est largué loin des chasseurs, avec sa pièce maîtresse et son quota', () => {
  const state = create();
  assert.equal(state.mode, 'reserve-hunt');
  assert.equal(state.phase, 'lacher');
  assert.equal(state.lot, rules.defaultLot);
  assert.equal(state.entries.length, lotSize(rules.defaultLot));
  assert.equal(state.entries.filter(e => e.alpha).length, 1);
  const alpha = state.entries.find(e => e.alpha);
  assert.equal(alpha.kind, rules.lots[rules.defaultLot].alpha);
  assert.equal(alpha.value, rules.prey[alpha.kind].honor * rules.alpha.honor);
  assert.equal(state.quota, Math.ceil(state.entries.reduce((sum, e) => sum + e.value, 0) * rules.quotaShare));
  for (const unit of state.units) assert.ok(F.islesModeDistanceV1(unit, START) >= rules.minDropMeters, 'aucune proie larguée sur le chasseur');
  assert.deepEqual(create(), state, 'même graine, même partie');
});

test('chaque lot des données respecte le code ; un lot désarmé ou inconnu est refusé', () => {
  for (const id of Object.keys(rules.lots)) assert.deepEqual(F.reserveHuntLotIssuesV1(rules, id), [], id);
  assert.equal(F.reserveHuntLotIssuesV1(rules, 'lot-fantome').length, 1);
  const soft = structuredClone(rules);
  soft.prey.braconnier.armed = false;
  assert.match(F.reserveHuntLotIssuesV1(soft, 'lot-cotier')[0], /capable de se défendre/);
  assert.throws(() => F.createReserveHuntModeV1(world(), soft, common, SEED, {hunters: seats(), lot: 'lot-cotier'}), /capable de se défendre/);
});

test('pendant l’avance, les coups sont refusés ; la chasse s’ouvre ensuite', () => {
  const state = create({headStartSeconds: 30}), w = world(), prey = state.units[0];
  assert.equal(state.headStart, 30);
  step(state, w, {h0: {x: prey.x, z: prey.z, cloaked: true, strikes: [{targetId: prey.id, damage: INSTANT}]}});
  assert.equal(prey.alive, true);
  assert.ok(state.events.some(event => event.type === 'head-start-held'));
  for (let t = 0; t < 30; t += STEP) step(state, w, {h0: idle(state, w, state.hunters[0])});
  assert.equal(state.phase, 'chasse');
  assert.equal(create({headStartSeconds: 0}).phase, 'chasse', 'sans avance, la chasse est ouverte tout de suite');
  assert.equal(create({headStartSeconds: 7}).headStart, rules.defaultHeadStart, 'une avance hors liste revient au réglage par défaut');
});

test('l’honneur vient du trophée ; une mise à mort propre vaut davantage', () => {
  const state = create({headStartSeconds: 0}), w = world(), me = state.hunters[0];
  const [first, second] = state.entries.filter(e => !e.alpha && e.kind === 'braconnier').map(e => unitOf(state, e));
  step(state, w, {h0: {x: first.x, z: first.z, cloaked: true, strikes: [{targetId: first.id, damage: INSTANT}]}});
  assert.equal(me.honor, 0, 'rien tant que le trophée n’est pas pris');
  assert.equal(state.entries.find(e => e.id === first.id).status, 'abattue');
  for (let t = 0; t < rules.trophySeconds + STEP; t += STEP) step(state, w, {h0: {x: first.x, z: first.z, cloaked: true, interact: true}});
  const clean = Math.round(rules.prey.braconnier.honor * rules.cleanKillFactor);
  assert.equal(me.honor, clean);
  step(state, w, {h0: {x: second.x + rules.cleanKillMeters * 5, z: second.z, cloaked: true, strikes: [{targetId: second.id, damage: INSTANT}]}});
  for (let t = 0; t < rules.trophySeconds + STEP; t += STEP) step(state, w, {h0: {x: second.x, z: second.z, cloaked: true, interact: true}});
  assert.equal(me.honor, clean + rules.prey.braconnier.honor, 'tuée de loin : trophée au prix simple');
  assert.equal(state.taken, me.honor);
});

test('une partie se gagne : pièce maîtresse et quota rapportés', () => {
  const state = create({difficulty: 'initie'}), w = world();
  play(state, w, pilot);
  assert.ok(state.outcome, 'la partie se termine');
  assert.equal(state.outcome.won, true, state.outcome.text);
  assert.equal(state.outcome.kind, 'piece-maitresse');
  assert.equal(state.entries.find(e => e.alpha).status, 'trophee');
  assert.ok(state.taken >= state.quota);
  assert.ok(state.outcome.honor >= state.quota);
});

test('une partie se perd au temps quand personne ne chasse', () => {
  const state = create({difficulty: 'initie', durationSeconds: 120}), w = world();
  play(state, w, idle);
  assert.equal(state.outcome.won, false);
  assert.equal(state.outcome.kind, 'temps-ecoule');
});

test('une partie se perd quand trop de proies gagnent une sortie', () => {
  // Quota relevé : les trois braconniers partis, ce qui reste du lot ne suffit plus.
  const strict = {...rules, quotaShare: 0.9}, w = world();
  const state = F.createReserveHuntModeV1(w, strict, common, SEED, {hunters: seats(), difficulty: 'initie', lot: 'lot-cotier'});
  for (let t = 0; t < rules.durationSeconds && !state.outcome; t += STEP) F.stepReserveHuntModeV1(state, {h0: {x: 400, z: 790, cloaked: true}}, STEP, w, strict, common);
  assert.ok(state.entries.some(e => e.status === 'echappee'), 'des proies ont quitté l’île');
  assert.ok(state.log.some(line => line.text.includes("quitte l'île par")));
  assert.equal(state.outcome.won, false);
  assert.equal(state.outcome.kind, 'quota-hors-atteinte');
  assert.ok(F.reserveHuntReachableV1(state) < state.quota);
});

test('la fuite de la pièce maîtresse clôt la chasse', () => {
  const flighty = structuredClone(rules);
  flighty.prey['rodeur-des-recifs'].behaviour = 'fuit';
  const w = world(), state = F.createReserveHuntModeV1(w, flighty, common, SEED, {hunters: seats(), difficulty: 'initie'});
  for (let t = 0; t < rules.durationSeconds && !state.outcome; t += STEP) F.stepReserveHuntModeV1(state, {h0: {x: 400, z: 790, cloaked: true}}, STEP, w, flighty, common);
  assert.equal(state.outcome.won, false);
  assert.ok(['piece-echappee', 'quota-hors-atteinte'].includes(state.outcome.kind), state.outcome.kind);
  assert.ok(state.entries.some(e => e.status === 'echappee'));
});

test('une partie se perd quand le dernier chasseur tombe (Ancien : une vie)', () => {
  const state = create({difficulty: 'ancien', lot: 'lot-du-jugement', headStartSeconds: 0}), w = world();
  play(state, w, (_s, _w, hunter) => ({x: hunter.x, z: hunter.z}));
  assert.equal(state.outcome.won, false);
  assert.equal(state.outcome.kind, 'chasseurs-tombes');
});

test('en salle, le classement distingue celui qui rapporte le plus', () => {
  const state = create({difficulty: 'initie', hunters: seats(3)}), w = world();
  play(state, w, pilot);
  assert.equal(state.outcome.ranking.length, 3);
  const honors = state.outcome.ranking.map(row => row.honor);
  assert.deepEqual(honors, honors.slice().sort((a, b) => b - a));
  assert.equal(honors.reduce((sum, value) => sum + value, 0), state.taken);
});

test('l’état se sauvegarde et reprend à l’identique', () => {
  const a = create({difficulty: 'initie'}), w = world();
  for (let t = 0; t < 60; t += STEP) step(a, w, {h0: pilot(a, w, a.hunters[0])});
  const b = F.restoreReserveHuntModeV1(F.serializeReserveHuntModeV1(a));
  assert.ok(b);
  a.events = [];
  assert.deepEqual(b, a);
  for (const state of [a, b]) play(state, w, pilot);
  assert.deepEqual(b.outcome, a.outcome);
  assert.equal(F.restoreReserveHuntModeV1('{"version":1,"mode":"battle-royale"}'), null);
});

test('le HUD suit l’avance, le quota et la pièce maîtresse', () => {
  const state = create();
  const hud = F.reserveHuntHudV1(state);
  assert.equal(hud.objective, 'Laisser aux proies leur avance');
  assert.equal(hud.quota, '0 / ' + state.quota);
  assert.equal(hud.free, state.entries.length);
  assert.equal(hud.alpha, 'libre');
});

test('les quatre modes des notes ont chacun leur entrée de menu', () => {
  assert.deepEqual(data.menu.map(item => item.id), ['infection-control', 'xeno-invasion', 'battle-royale', 'reserve-hunt']);
  for (const item of data.menu) for (const key of ['label', 'tagline', 'players', 'minutes', 'start']) assert.ok(item[key].length > 0, item.id + '.' + key);
});
