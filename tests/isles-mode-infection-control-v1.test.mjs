import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesModeCommonV1";
export * from "./app/game/isles/islesModeInfectionControlV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const data = JSON.parse(await readFile('app/game/data/islesNoteModesV1.json', 'utf8'));
const rules = data.infectionControl, common = data.common, BOT = common.hunter.bot;

const SIZE = 1200, STEP = 0.2, SEED = 20261213;
const START = {x: 600, z: 600};
/** Five shelters and two inhabited places on a flat square island. */
const SITES = [
  {id: 'egout-nord', kind: 'shelter', name: "l'égout du nord", x: 300, z: 200},
  {id: 'grotte-est', kind: 'shelter', name: "la grotte de l'est", x: 1000, z: 500},
  {id: 'cave-sud', kind: 'shelter', name: 'la cave du sud', x: 650, z: 1050},
  {id: 'tunnel-ouest', kind: 'shelter', name: "le tunnel de l'ouest", x: 150, z: 700},
  {id: 'epave', kind: 'shelter', name: "l'épave", x: 900, z: 150},
  {id: 'hameau', kind: 'settlement', name: 'le hameau', x: 600, z: 400},
  {id: 'port', kind: 'settlement', name: 'le port', x: 500, z: 900},
];
const world = () => F.createIslesModeFlatWorldV1(SIZE, SITES.map(site => ({...site})));
const seats = (count = 1) => Array.from({length: count}, (_, i) => ({id: 'h' + i, name: 'Chasseur ' + (i + 1), x: START.x + i * 2, z: START.z}));
const create = (settings = {}, seed = SEED) => F.createInfectionControlV1(world(), rules, common, seed, {hunters: seats(), ...settings});
const near = (list, at) => list.slice().sort((a, b) => F.islesModeDistanceV1(a, at) - F.islesModeDistanceV1(b, at))[0];

/** A hunter who plays the contract: kills what comes close, searches shelters, burns nests, then fights the queen. */
function pilot(state, w, hunter) {
  const threat = near(state.units.filter(u => u.alive && F.islesModeDistanceV1(u, hunter) <= 40), hunter);
  if (threat) return F.islesModeBotInputV1(hunter, threat, threat.id, STEP, BOT, w);
  if (!state.hive.found) {
    const shelter = near(state.shelters.filter(s => !s.searched), hunter);
    return F.islesModeBotInputV1(hunter, shelter, null, STEP, BOT, w, {interact: true});
  }
  const nest = near(state.nests.filter(n => n.alive), hunter);
  if (nest) return F.islesModeBotInputV1(hunter, nest, nest.id, STEP, BOT, w);
  const queen = state.units.find(u => u.id === state.queenId);
  return F.islesModeBotInputV1(hunter, queen ?? state.hive, queen?.id ?? null, STEP, BOT, w);
}
function play(state, w, drive, limit = 4000) {
  const phases = [state.phase];
  for (let t = 0; t < limit && !state.outcome; t += STEP) {
    const input = {};
    for (const hunter of state.hunters) input[hunter.id] = drive(state, w, hunter);
    F.stepInfectionControlV1(state, input, STEP, w, rules, common);
    if (phases.at(-1) !== state.phase) phases.push(state.phase);
  }
  return phases;
}
const idle = (_state, _w, hunter) => ({x: hunter.x, z: hunter.z});

test('la ruche est cachée dans un des abris candidats, avec ses nids et ses gardes', () => {
  const state = create();
  assert.equal(state.mode, 'infection-control');
  assert.equal(state.phase, 'pistage');
  assert.equal(state.shelters.length, rules.candidateShelters);
  assert.equal(state.shelters.filter(s => s.hive).length, 1);
  assert.equal(state.nests.length, rules.nests.count);
  assert.equal(state.units.filter(u => u.kind === 'guard').length, rules.nests.count * rules.nests.guards);
  assert.equal(state.queenId, null, 'la reine dort au départ');
  assert.equal(state.hive.found, false);
});

test('même graine, même partie ; autre graine, autre ruche possible', () => {
  const a = create(), b = create();
  assert.deepEqual(a, b);
  const dens = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(seed => create({}, seed).shelters.find(s => s.hive).id));
  assert.ok(dens.size > 1, 'la ruche change de lieu selon la graine');
});

test('fouiller un abri vide laisse un indice de distance et de direction', () => {
  const state = create(), w = world();
  const empty = state.shelters.find(s => !s.hive);
  for (let t = 0; t < rules.searchSeconds + 1; t += STEP) F.stepInfectionControlV1(state, {h0: {x: empty.x, z: empty.z, interact: true}}, STEP, w, rules, common);
  assert.equal(empty.searched, true);
  assert.match(empty.clue, /^(traces fraîches|traces anciennes|aucune trace), (au|à l')/);
  assert.equal(state.phase, 'pistage');
  assert.equal(state.hive.found, false);
});

test('rester à côté d’un abri sans tenir l’action ne le fouille pas', () => {
  const state = create(), w = world();
  const empty = state.shelters.find(s => !s.hive);
  for (let t = 0; t < rules.searchSeconds * 2; t += STEP) F.stepInfectionControlV1(state, {h0: {x: empty.x, z: empty.z}}, STEP, w, rules, common);
  assert.equal(empty.searched, false);
});

test('une partie se gagne : pistage, nettoyage, reine abattue', () => {
  const state = create({difficulty: 'initie'}), w = world();
  const phases = play(state, w, pilot);
  assert.ok(state.outcome, 'la partie se termine');
  assert.equal(state.outcome.won, true, state.outcome.text);
  assert.equal(state.outcome.kind, 'reine-abattue');
  assert.deepEqual(phases, ['pistage', 'nettoyage', 'reine', 'termine']);
  assert.ok(state.hive.nestsDestroyed >= rules.queen.wakesAfterNests);
  assert.ok(state.outcome.honor >= rules.castes.queen.honor, 'la reine compte dans l’honneur');
  assert.equal(state.outcome.ranking[0].id, 'h0');
});

test('une partie se perd par essaimage quand personne n’arrête les ravisseurs', () => {
  const state = create({difficulty: 'initie'}), w = world();
  play(state, w, idle);
  assert.equal(state.outcome.won, false);
  assert.equal(state.outcome.kind, 'essaimage');
  assert.equal(state.hive.brood, rules.swarmAtBrood);
  assert.ok(state.hostsTaken >= rules.swarmAtBrood);
});

test('une partie se perd au temps quand le contrat est court', () => {
  const state = create({difficulty: 'initie', durationSeconds: 60}), w = world();
  play(state, w, idle);
  assert.equal(state.outcome.kind, 'temps-ecoule');
  assert.equal(state.outcome.won, false);
});

test('une partie se perd quand le dernier chasseur tombe (Ancien : une vie)', () => {
  const state = create({difficulty: 'ancien'}), w = world();
  // Il marche droit dans la chambre de la reine et n'en bouge plus, sans frapper.
  play(state, w, (_s, _w, hunter) => { const at = {x: hunter.x, z: hunter.z}; F.moveIslesModeTowardV1(at, state.hive, BOT.speed, STEP, w); return at; });
  assert.equal(state.outcome.won, false);
  assert.equal(state.outcome.kind, 'chasseurs-tombes');
  assert.equal(state.hunters[0].out, true);
});

test('abattre un ravisseur chargé délivre l’hôte et rapporte de l’honneur', () => {
  const state = create({difficulty: 'initie'}), w = world();
  let saved = false;
  for (let t = 0; t < 900 && !saved; t += STEP) {
    const hunter = state.hunters[0], carrier = state.units.find(u => u.kind === 'raider' && u.stage === 2);
    const input = carrier ? {x: carrier.x, z: carrier.z, strikes: [{targetId: carrier.id, damage: 999}]} : {x: hunter.x, z: hunter.z};
    F.stepInfectionControlV1(state, {h0: input}, STEP, w, rules, common);
    saved = state.hostsSaved > 0;
  }
  assert.equal(state.hostsSaved, 1);
  assert.ok(state.events.some(event => event.type === 'host-saved'));
  assert.equal(state.hunters[0].honor, rules.castes.raider.honor + rules.score.hostSaved);
});

test('à plusieurs, la ruche est plus solide et le contrat reste gagnable', () => {
  const solo = create({difficulty: 'initie'}), group = create({difficulty: 'initie', hunters: seats(3)}), w = world();
  assert.ok(group.nests[0].health > solo.nests[0].health);
  play(group, w, pilot);
  assert.equal(group.outcome.won, true, group.outcome.text);
  assert.equal(group.outcome.ranking.length, 3);
});

test('l’état se sauvegarde et reprend à l’identique', () => {
  const a = create({difficulty: 'initie'}), w = world();
  for (let t = 0; t < 200; t += STEP) F.stepInfectionControlV1(a, {h0: pilot(a, w, a.hunters[0])}, STEP, w, rules, common);
  const b = F.restoreInfectionControlV1(F.serializeInfectionControlV1(a));
  assert.ok(b);
  a.events = [];
  assert.deepEqual(b, a);
  for (const state of [a, b]) play(state, w, pilot);
  assert.deepEqual(b.outcome, a.outcome, 'la partie reprise finit comme l’originale');
  assert.equal(F.restoreInfectionControlV1('{"mode":"xeno-invasion"}'), null);
  assert.equal(F.restoreInfectionControlV1('pas du json'), null);
  assert.equal(F.restoreInfectionControlV1(F.serializeInfectionControlV1(a).replace('"time":', '"time":null,"t":')), null);
});

test('le HUD nomme l’objectif de chaque phase', () => {
  const state = create();
  const hud = F.infectionControlHudV1(state, rules);
  assert.equal(hud.objective, 'Fouiller les abris pour trouver la ruche');
  assert.equal(hud.remaining, rules.durationSeconds);
  assert.equal(hud.brood, '0 / ' + rules.swarmAtBrood);
});
