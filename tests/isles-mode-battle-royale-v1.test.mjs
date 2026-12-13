import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesModeCommonV1";
export * from "./app/game/isles/islesModeBattleRoyaleV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const data = JSON.parse(await readFile('app/game/data/islesNoteModesV1.json', 'utf8'));
const rules = data.battleRoyale, common = data.common, BOT = common.hunter.bot;

const SIZE = 900, STEP = 0.2, SEED = 20261213, INSTANT = 99999;
const SITES = [
  {id: 'cache-1', kind: 'cache', name: 'la cache du phare', x: 200, z: 250},
  {id: 'cache-2', kind: 'cache', name: 'la cache du col', x: 650, z: 300},
  {id: 'hameau', kind: 'settlement', name: 'le hameau', x: 450, z: 600},
];
const world = () => F.createIslesModeFlatWorldV1(SIZE, SITES.map(site => ({...site})));
const seats = (count = 1, team = 'equipe-1') => Array.from({length: count}, (_, i) => ({id: 'h' + i, name: 'Chasseur ' + (i + 1), x: 0, z: 0, team}));
const create = (settings = {}, seed = SEED) => F.createBattleRoyaleV1(world(), rules, common, seed, {hunters: seats(), ...settings});
const step = (state, w, input = {}) => F.stepBattleRoyaleV1(state, input, STEP, w, rules, common);
const near = (list, at) => list.slice().sort((a, b) => F.islesModeDistanceV1(a, at) - F.islesModeDistanceV1(b, at))[0];
const totalRing = rules.ring.stages.reduce((sum, stage) => sum + stage.waitSeconds + stage.shrinkSeconds, 0);

/** A hunter who fights: stays inside the ring, strikes the nearest rival or creature that comes close. */
function pilot(state, w, hunter) {
  if (hunter.aboard) return {x: hunter.x, z: hunter.z};
  const foes = [...state.hunters.filter(h => h.team !== hunter.team && F.islesModeHunterActiveV1(h)), ...state.units.filter(u => u.alive)]
    .filter(foe => F.islesModeDistanceV1(foe, hunter) <= 25);
  const foe = near(foes, hunter), outside = F.islesModeDistanceV1(hunter, state.ring) > state.ring.radius * 0.5;
  if (foe && !outside) return F.islesModeBotInputV1(hunter, foe, foe.id, STEP, BOT, w, {cloaked: true});
  return F.islesModeBotInputV1(hunter, outside ? state.ring : null, foe?.id ?? null, STEP, BOT, w, {cloaked: true});
}
function play(state, w, drive, limit = totalRing + 400) {
  for (let t = 0; t < limit && !state.outcome; t += STEP) {
    const input = {};
    for (const hunter of state.hunters) if (!hunter.ai) input[hunter.id] = drive(state, w, hunter);
    step(state, w, input);
  }
}

test('le jeu complète les équipes ; tout le monde part à bord du vaisseau', () => {
  const state = create();
  assert.equal(state.mode, 'battle-royale');
  assert.equal(state.phase, 'largage');
  assert.equal(state.teams.length, rules.teams.count);
  assert.equal(state.teams.filter(team => !team.ai).length, 1);
  assert.equal(state.hunters.length, 1 + (rules.teams.count - 1) * rules.teams.size);
  assert.ok(state.hunters.every(h => h.aboard && h.lives === 1), 'une seule vie, à bord au départ');
  assert.equal(new Set(state.teams.map(team => team.name)).size, state.teams.length, 'chaque équipe a son nom');
  assert.equal(state.units.filter(u => u.team === 'survivants').length, rules.survivors.groups * rules.survivors.size);
  assert.equal(state.playerTeam, 'equipe-1');
  assert.deepEqual(create(), state, 'même graine, même partie');
});

test('le chemin du vaisseau change avec la graine et reste sur l’île', () => {
  const paths = new Set();
  for (let seed = 1; seed <= 6; seed++) {
    const {ship} = create({}, seed);
    for (const value of [ship.fromX, ship.fromZ, ship.toX, ship.toZ]) assert.ok(value >= 0 && value <= SIZE);
    paths.add(Math.round(ship.fromX) + ':' + Math.round(ship.fromZ));
  }
  assert.ok(paths.size > 1);
});

test('une équipe saute au point choisi du chemin, pas avant', () => {
  const state = create(), w = world();
  assert.equal(F.chooseBattleRoyaleDropV1(state, 'equipe-1', 0.8), true);
  const target = F.battleRoyaleShipAtV1(state, 0.8);
  while (state.hunters[0].aboard) { assert.ok(state.ship.t <= 0.8 + 0.05); step(state, w); }
  assert.ok(state.ship.t >= 0.8);
  assert.ok(F.islesModeDistanceV1(state.hunters[0], target) <= rules.ship.dropSpread + rules.ship.speed * STEP + 1);
  assert.ok(state.events.some(event => event.type === 'drop' && event.id === 'h0'));
  assert.equal(F.chooseBattleRoyaleDropV1(state, 'equipe-1', 0.9), false, 'plus de choix une fois au sol');
});

test('tenir l’action fait sauter tout de suite', () => {
  const state = create(), w = world();
  step(state, w, {h0: {x: 0, z: 0, interact: true}});
  assert.equal(state.hunters[0].aboard, false);
  assert.ok(state.teams[0].dropT < 0.1);
});

test('un chasseur à bord n’est ni cible ni tireur', () => {
  const state = create(), w = world(), rival = state.hunters.find(h => h.ai);
  step(state, w, {h0: {x: 0, z: 0, strikes: [{targetId: rival.id, damage: INSTANT}]}});
  assert.equal(rival.out, false);
  assert.equal(rival.health, rival.maxHealth);
});

test('pas de tir sur son équipe ; un rival abattu rapporte de l’honneur et sort pour de bon', () => {
  // Île vide et une seule équipe rivale : seul le coup du chasseur joué compte ici.
  const quiet = {...rules, survivors: {...rules.survivors, groups: 0}}, w = world();
  const state = F.createBattleRoyaleV1(w, quiet, common, SEED, {hunters: seats(2), teamCount: 3});
  const step = (s, _w, input = {}) => F.stepBattleRoyaleV1(s, input, STEP, w, quiet, common);
  F.chooseBattleRoyaleDropV1(state, 'equipe-1', 0);
  while (state.phase === 'largage') step(state, w, {h0: {x: 0, z: 0, cloaked: true}, h1: {x: 0, z: 0, cloaked: true}});
  const [me, mate] = state.hunters, rival = state.hunters.find(h => h.ai && !h.out);
  step(state, w, {h0: {x: me.x, z: me.z, strikes: [{targetId: mate.id, damage: INSTANT}, {targetId: rival.id, damage: INSTANT}]}, h1: {x: mate.x, z: mate.z}});
  assert.equal(mate.out, false);
  assert.equal(me.kills, 1, 'seul le rival compte : le coup sur l’équipier est ignoré');
  assert.equal(rival.out, true);
  assert.equal(rival.recovering, 0, 'pas de retour : une seule vie');
  assert.equal(me.honor, rules.score.hunterKill);
});

test('l’anneau se resserre par paliers et brûle qui reste dehors', () => {
  // Île vide de survivants et de hordes, une seule équipe rivale : rien d'autre que l'anneau ne blesse ici.
  const quiet = {...rules, survivors: {...rules.survivors, groups: 0}, hordes: {...rules.hordes, perStage: 0}}, w = world();
  const state = F.createBattleRoyaleV1(w, quiet, common, SEED, {hunters: seats(), teamCount: 2});
  const advance = input => F.stepBattleRoyaleV1(state, input, STEP, w, quiet, common);
  while (state.phase === 'largage') advance({});
  const start = state.ring.radius, first = rules.ring.stages[0], me = state.hunters[0];
  for (let t = 0; t < first.waitSeconds - 1; t += STEP) advance({h0: {x: state.ring.x, z: state.ring.z, cloaked: true}});
  assert.equal(state.ring.radius, start, 'l’anneau attend avant de bouger');
  for (let t = 0; t < first.shrinkSeconds + 2; t += STEP) advance({h0: {x: state.ring.x, z: state.ring.z, cloaked: true}});
  assert.ok(Math.abs(state.ring.radius - start * first.radiusFactor) < 1, 'rayon du premier palier atteint');
  assert.equal(state.ring.stage, 1);
  assert.equal(me.health, me.maxHealth, 'au centre, l’anneau ne blesse pas');
  const far = {x: state.ring.x > SIZE / 2 ? 1 : SIZE - 1, z: state.ring.z > SIZE / 2 ? 1 : SIZE - 1};
  assert.ok(F.islesModeDistanceV1(far, state.ring) > state.ring.radius);
  advance({h0: {...far, cloaked: true}});
  assert.ok(Math.abs(me.maxHealth - me.health - rules.ring.damagePerSecond * rules.ring.stages[1].damageFactor * STEP) < 1e-9, 'dégâts du palier en cours');
});

test('chaque resserrement fait entrer des hordes sur l’île', () => {
  const state = create({teamCount: 2}), w = world();
  while (state.phase === 'largage') step(state, w);
  assert.equal(state.units.filter(u => u.team === 'horde').length, 0);
  for (let t = 0; t < rules.ring.stages[0].waitSeconds + 1 && !state.outcome; t += STEP) step(state, w, {h0: {x: 1, z: 1, cloaked: true}});
  assert.ok(state.log.some(line => line.text.includes('des hordes entrent')));
  assert.ok(state.events.length >= 0);
  assert.ok(state.nextId > rules.survivors.groups * rules.survivors.size + rules.hordes.perStage * rules.hordes.size);
});

test('une partie se gagne : la dernière équipe debout l’emporte', () => {
  const state = create({difficulty: 'initie', hunters: seats(2), teamCount: 3}), w = world();
  play(state, w, pilot);
  assert.ok(state.outcome, 'la partie se termine');
  assert.equal(state.outcome.won, true, state.outcome.text);
  assert.equal(state.outcome.kind, 'derniere-equipe');
  assert.equal(F.battleRoyaleTeamStatusV1(state, 'equipe-1'), 'victorieuse');
  assert.deepEqual(state.teams.map(team => team.place).sort(), [1, 2, 3]);
  assert.ok(state.outcome.honor >= rules.score.win);
});

test('une partie se perd : l’équipe qui marche à découvert sur ses rivaux sans frapper est éliminée', () => {
  const state = create(), w = world();
  play(state, w, (_s, _w, hunter) => {
    const rival = near(state.hunters.filter(h => h.team !== hunter.team && F.islesModeHunterActiveV1(h)), hunter);
    return F.islesModeBotInputV1(hunter, hunter.aboard ? null : rival ?? null, null, STEP, BOT, w);
  });
  assert.equal(state.outcome.won, false);
  assert.equal(state.outcome.kind, 'equipe-eliminee');
  assert.equal(F.battleRoyaleTeamStatusV1(state, 'equipe-1'), 'eliminee');
  assert.ok(state.teams.find(team => team.id === 'equipe-1').place > 1);
});

test('en salle, la partie va au bout même après l’élimination de l’équipe suivie', () => {
  const state = create({endWhenPlayerOut: false}), w = world();
  F.chooseBattleRoyaleDropV1(state, 'equipe-1', 0);
  play(state, w, (_s, _w, hunter) => ({x: 1, z: 1, cloaked: hunter.out}));
  assert.ok(state.outcome);
  assert.equal(state.outcome.won, false);
  assert.equal(state.teams.filter(team => team.place === 1).length, 1, 'un seul vainqueur');
  assert.deepEqual(state.teams.map(team => team.place).sort((a, b) => a - b), state.teams.map((_, i) => i + 1));
  const winner = state.teams.find(team => team.place === 1);
  assert.ok(F.battleRoyaleTeamHonorV1(state, rules, winner.id) >= rules.score.win);
});

test('le resserrement final garantit une fin de partie', () => {
  for (const seed of [3, 11, 42]) {
    const state = create({endWhenPlayerOut: false}, seed), w = world();
    play(state, w, pilot);
    assert.ok(state.outcome, 'graine ' + seed + ' : la partie se termine');
    assert.ok(state.time <= totalRing + 400);
  }
});

test('l’état se sauvegarde et reprend à l’identique', () => {
  const a = create({difficulty: 'initie', hunters: seats(2), teamCount: 3}), w = world();
  for (let t = 0; t < 60; t += STEP) step(a, w, Object.fromEntries(a.hunters.filter(h => !h.ai).map(h => [h.id, pilot(a, w, h)])));
  const b = F.restoreBattleRoyaleV1(F.serializeBattleRoyaleV1(a));
  assert.ok(b);
  a.events = [];
  assert.deepEqual(b, a);
  for (const state of [a, b]) play(state, w, pilot);
  assert.deepEqual(b.outcome, a.outcome);
  assert.equal(F.restoreBattleRoyaleV1('{"version":1,"mode":"reserve-hunt"}'), null);
});

test('le HUD suit les équipes en lice et le palier', () => {
  const state = create();
  const hud = F.battleRoyaleHudV1(state, rules);
  assert.equal(hud.teamsLeft, rules.teams.count);
  assert.equal(hud.stage, '1 / ' + rules.ring.stages.length);
  assert.equal(hud.objective, 'Choisir où sauter le long du chemin du vaisseau');
});
