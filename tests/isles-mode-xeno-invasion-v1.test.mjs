import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesModeCommonV1";
export * from "./app/game/isles/islesModeXenoInvasionV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const data = JSON.parse(await readFile('app/game/data/islesNoteModesV1.json', 'utf8'));
const rules = data.xenoInvasion, common = data.common, BOT = common.hunter.bot;

const SIZE = 1000, STEP = 0.2, SEED = 20261213, INSTANT = 99999;
const START = {x: 500, z: 500};
/** Five shelters for the foci and two landings on a flat square island. */
const SITES = [
  {id: 'egout', kind: 'shelter', name: "l'égout", x: 300, z: 300},
  {id: 'grotte', kind: 'shelter', name: 'la grotte', x: 700, z: 300},
  {id: 'cave', kind: 'shelter', name: 'la cave', x: 500, z: 620},
  {id: 'tunnel', kind: 'shelter', name: 'le tunnel', x: 250, z: 700},
  {id: 'epave', kind: 'shelter', name: "l'épave", x: 760, z: 720},
  {id: 'port', kind: 'landing', name: 'le port', x: 40, z: 500},
  {id: 'piste', kind: 'landing', name: 'la piste', x: 960, z: 500},
];
const world = () => F.createIslesModeFlatWorldV1(SIZE, SITES.map(site => ({...site})));
const seats = (count = 1) => Array.from({length: count}, (_, i) => ({id: 'h' + i, name: 'Chasseur ' + (i + 1), x: START.x + i * 2, z: START.z}));
const create = (settings = {}, seed = SEED) => F.createXenoInvasionV1(world(), rules, common, seed, {hunters: seats(), ...settings});
const near = (list, at) => list.slice().sort((a, b) => F.islesModeDistanceV1(a, at) - F.islesModeDistanceV1(b, at))[0];
const step = (state, w, input) => F.stepXenoInvasionV1(state, input, STEP, w, rules, common);

/** A hunter who races: clears what bites him, kills the nearest core, holds the action to take the trophy. */
function pilot(state, w, hunter) {
  const threat = near(state.units.filter(u => u.alive && u.team === 'foyer' && F.islesModeDistanceV1(u, hunter) <= 30), hunter);
  if (threat) return F.islesModeBotInputV1(hunter, threat, threat.id, STEP, BOT, w);
  const focus = near(state.foci.filter(f => f.status === 'actif'), hunter);
  if (!focus) return {x: hunter.x, z: hunter.z};
  return F.islesModeBotInputV1(hunter, focus, focus.coreHealth > 0 ? focus.id : null, STEP, BOT, w, {interact: focus.coreHealth <= 0});
}
function play(state, w, drive, limit = 3000) {
  for (let t = 0; t < limit && !state.outcome; t += STEP) {
    const input = {};
    for (const hunter of state.hunters) input[hunter.id] = drive(state, w, hunter);
    step(state, w, input);
  }
}
const idle = (_state, _w, hunter) => ({x: hunter.x, z: hunter.z, cloaked: true});

test('les foyers sont posés dans les abris, chacun avec ses défenseurs', () => {
  const state = create();
  assert.equal(state.mode, 'xeno-invasion');
  assert.equal(state.foci.length, rules.foci.count);
  assert.ok(state.foci.every(f => f.status === 'actif' && f.coreHealth === f.coreMax));
  for (const focus of state.foci) assert.equal(state.units.filter(u => u.tag === focus.id).length, rules.foci.defenders);
  assert.equal(state.squads.length, 0, 'aucune escouade avant le premier débarquement');
  assert.deepEqual(create(), state, 'même graine, même partie');
});

test('une escouade débarque à l’heure dite et vise un foyer', () => {
  const state = create(), w = world();
  for (let t = 0; t <= rules.squads.firstAtSeconds + STEP; t += STEP) step(state, w, {h0: idle(state, w, state.hunters[0])});
  assert.equal(state.squads.length, 1);
  assert.equal(state.units.filter(u => u.team === 'humains').length, rules.squads.size);
  assert.ok(state.foci.some(f => f.id === state.squads[0].focusId));
  assert.ok(state.log.some(line => line.text === 'Une escouade de purge débarque.'));
});

test('tuer le cœur ne suffit pas : il faut tenir l’action pour prendre le trophée', () => {
  const state = create(), w = world(), focus = state.foci[0];
  for (const unit of state.units) if (unit.tag === focus.id) unit.alive = false;
  step(state, w, {h0: {x: focus.x, z: focus.z, strikes: [{targetId: focus.id, damage: INSTANT}]}});
  assert.equal(focus.coreHealth, 0);
  assert.equal(focus.status, 'actif');
  assert.equal(state.score.hunters, 0);
  for (let t = 0; t < rules.foci.trophySeconds + STEP; t += STEP) step(state, w, {h0: {x: focus.x, z: focus.z, interact: true}});
  assert.equal(focus.status, 'purge');
  assert.equal(state.score.hunters, 1);
  assert.equal(state.hunters[0].honor, rules.foci.honor);
});

test('un foyer dont le cœur est mort peut encore être brûlé : trophée perdu', () => {
  const state = create({fociCount: 1}), w = world(), focus = state.foci[0];
  for (const unit of state.units) if (unit.tag === focus.id) unit.alive = false;
  step(state, w, {h0: {x: 5, z: 5, cloaked: true, strikes: [{targetId: focus.id, damage: INSTANT}]}});
  play(state, w, (_s, _w, hunter) => ({x: hunter.x, z: hunter.z, cloaked: true}));
  assert.equal(focus.status, 'brule');
  assert.equal(state.outcome.won, false);
  assert.equal(state.outcome.kind, 'foyers-brules');
});

test('une partie se gagne : le clan prend la majorité des foyers', () => {
  const state = create({difficulty: 'initie'}), w = world();
  play(state, w, pilot);
  assert.ok(state.outcome, 'la partie se termine');
  assert.equal(state.outcome.won, true, state.outcome.text);
  assert.equal(state.outcome.kind, 'foyers-pris');
  assert.ok(state.score.hunters > state.score.humans);
  assert.ok(state.score.hunters * 2 > state.foci.length);
  assert.ok(state.outcome.honor > 0);
});

test('une partie se perd : sans chasseur à l’œuvre, les escouades brûlent les foyers', () => {
  const state = create({difficulty: 'initie'}), w = world();
  play(state, w, idle);
  assert.equal(state.outcome.won, false);
  assert.equal(state.outcome.kind, 'foyers-brules');
  assert.ok(state.score.humans * 2 >= state.foci.length);
  assert.equal(state.score.hunters, 0);
});

test('une partie se perd quand le dernier chasseur tombe (Ancien : une vie)', () => {
  const state = create({difficulty: 'ancien'}), w = world(), focus = state.foci[0];
  play(state, w, () => ({x: focus.x, z: focus.z}));
  assert.equal(state.outcome.kind, 'chasseurs-tombes');
  assert.equal(state.outcome.won, false);
});

test('le temps écoulé donne la victoire aux points seulement si le clan mène', () => {
  const ahead = create({durationSeconds: 20}), w = world(), focus = ahead.foci[0];
  for (const unit of ahead.units) if (unit.tag === focus.id) unit.alive = false;
  step(ahead, w, {h0: {x: focus.x, z: focus.z, strikes: [{targetId: focus.id, damage: INSTANT}]}});
  play(ahead, w, () => ({x: focus.x, z: focus.z, interact: true, cloaked: true}));
  assert.equal(ahead.outcome.kind, 'temps-aux-points');
  assert.equal(ahead.outcome.won, true);
  const level = create({durationSeconds: 20});
  play(level, w, idle);
  assert.equal(level.outcome.kind, 'temps-ecoule');
  assert.equal(level.outcome.won, false);
});

test('le verdict tombe dès que l’issue ne peut plus changer ; l’égalité va aux humains', () => {
  const state = create({fociCount: 4});
  assert.equal(F.xenoInvasionLeaderV1(state), null);
  state.foci[0].status = 'purge'; state.foci[1].status = 'purge'; state.score.hunters = 2;
  assert.equal(F.xenoInvasionLeaderV1(state), null, 'deux sur quatre ne suffisent pas');
  state.foci[2].status = 'brule'; state.foci[3].status = 'brule'; state.score.humans = 2;
  assert.equal(F.xenoInvasionLeaderV1(state), 'humains');
  state.foci[3].status = 'purge'; state.score.humans = 1; state.score.hunters = 3;
  assert.equal(F.xenoInvasionLeaderV1(state), 'clan');
});

test('abattre des soldats armés rapporte de l’honneur et libère la place d’une escouade', () => {
  const state = create(), w = world();
  for (let t = 0; t <= rules.squads.firstAtSeconds + STEP; t += STEP) step(state, w, {h0: idle(state, w, state.hunters[0])});
  const soldiers = state.units.filter(u => u.team === 'humains');
  step(state, w, {h0: {x: 5, z: 5, cloaked: true, strikes: soldiers.map(u => ({targetId: u.id, damage: INSTANT}))}});
  step(state, w, {h0: {x: 5, z: 5, cloaked: true}});
  assert.equal(state.hunters[0].honor, rules.units.soldier.honor * rules.squads.size);
  assert.equal(state.squads.length, 0);
});

test('l’état se sauvegarde et reprend à l’identique', () => {
  const a = create({difficulty: 'initie'}), w = world();
  for (let t = 0; t < 120; t += STEP) step(a, w, {h0: pilot(a, w, a.hunters[0])});
  const b = F.restoreXenoInvasionV1(F.serializeXenoInvasionV1(a));
  assert.ok(b);
  a.events = [];
  assert.deepEqual(b, a);
  for (const state of [a, b]) play(state, w, pilot);
  assert.deepEqual(b.outcome, a.outcome);
  assert.equal(F.restoreXenoInvasionV1('{"version":1,"mode":"infection-control"}'), null);
});

test('le HUD suit la marque des deux camps', () => {
  const state = create();
  assert.deepEqual(F.xenoInvasionHudV1(state), {clan: 0, humans: 0, open: rules.foci.count, remaining: rules.durationSeconds, squads: 0, objective: "Tuer le cœur d'un foyer avant les escouades"});
});
