import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleAnnexActorsV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesBibleAnnexActorsV1.json', 'utf8'));
const annexes = JSON.parse(await readFile('app/game/data/islesStoryAnnexesV2.json', 'utf8'));
const models = JSON.parse(await readFile('app/game/data/islesModelsV1.json', 'utf8')).models;
const spawn = (type, kind, n = 0, extra = {}) => ({id: `an:I-AN-99:${type}:${n}`, annex: 'I-AN-99', tag: type, kind, type, x: 100, z: 100, ...extra});
const far = {x: 9000, z: 9000, swimming: false};

test('every animal, vehicle and thing of the 33 side missions has a body, with a model that exists or a volume', () => {
  const types = new Set(annexes.annexes.flatMap(annex => annex.cast.filter(cast => cast.kind !== 'person').map(cast => cast.type)));
  assert.ok(types.size >= 10);
  for (const type of types) {
    const spec = rules.types[type];
    assert.ok(spec, `type ${type}`);
    if (spec.model) assert.ok(models[spec.model], `modèle ${spec.model}`);
    else assert.equal(spec.size.length, 3, `volume de ${type}`);
    if (spec.target) assert.ok(spec.health > 0, `vie de ${type}`);
  }
  assert.equal(rules.types.zebre.target, false, 'les zèbres sont protégés, pas des cibles');
});

test('people and unknown types get no body here; the others start at their point, their rounds spread', () => {
  const actors = A.createIslesAnnexActorsV1(rules, [spawn('braconnier', 'person'), spawn('ovni', 'prop'), spawn('pickup', 'vehicle', 0), spawn('pickup', 'vehicle', 1)]);
  assert.deepEqual(actors.map(actor => actor.id), ['an:I-AN-99:pickup:0', 'an:I-AN-99:pickup:1']);
  assert.notEqual(actors[0].clock, actors[1].clock);
  assert.equal(actors[0].health, rules.types.pickup.health);
});

test('a 4×4 drives its round, a plane runs its runway back and forth, a cage stays put', () => {
  let actors = A.createIslesAnnexActorsV1(rules, [spawn('pickup', 'vehicle'), spawn('avion-brousse', 'vehicle'), spawn('cage', 'prop')]);
  for (let i = 0; i < 20; i++) actors = A.stepIslesAnnexActorsV1(actors, rules, {dt: 0.5, hunter: far}).actors;
  const [pickup, plane, cage] = actors;
  assert.ok(Math.abs(Math.hypot(pickup.x - 100, pickup.z - 100) - rules.types.pickup.radius) < 1e-6, 'sur son cercle');
  assert.ok(Math.abs(plane.z - (100 + rules.types['avion-brousse'].speed * 10)) < 1e-6, 'sur sa piste');
  assert.deepEqual([cage.x, cage.z], [100, 100]);
  const back = A.islesAnnexActorRoundV1(rules.types['avion-brousse'], {x: 0, z: 0}, (rules.types['avion-brousse'].length * 1.5) / rules.types['avion-brousse'].speed);
  assert.ok(Math.abs(back.z - rules.types['avion-brousse'].length / 2) < 1e-6 && back.facing === Math.PI, 'il revient');
});

test('weapons destroy a target: « destroyed » for a vehicle, « killed » for a beast; once only; never a zebra', () => {
  let actors = A.createIslesAnnexActorsV1(rules, [spawn('pickup', 'vehicle'), spawn('requin', 'animal'), spawn('zebre', 'animal')]);
  const ids = actors.map(actor => actor.id);
  const out = A.stepIslesAnnexActorsV1(actors, rules, {dt: 0.1, hunter: far, hits: [{id: ids[0], damage: 500, blade: false}, {id: ids[1], damage: 500, blade: true}, {id: ids[2], damage: 500, blade: true}]});
  assert.deepEqual(out.events, [{type: 'destroyed', tag: 'pickup', annex: 'I-AN-99'},
    {type: 'killed', kind: 'animal', tag: 'requin', annex: 'I-AN-99', by: 'hunter', weapon: 'blade', armed: false}]);
  actors = out.actors;
  assert.equal(actors[2].destroyed, false);
  const again = A.stepIslesAnnexActorsV1(actors, rules, {dt: 1, hunter: far, hits: [{id: ids[0], damage: 500, blade: false}]});
  assert.deepEqual(again.events, []);
  assert.deepEqual([again.actors[0].x, again.actors[0].z], [actors[0].x, actors[0].z], 'l’épave reste où elle est tombée');
});

test('a shark bites a swimmer within reach, at its cadence; never a hunter on the shore', () => {
  const type = rules.types.requin;
  let actors = A.createIslesAnnexActorsV1(rules, [spawn('requin', 'animal')]);
  const near = (swimming) => ({x: actors[0].x + 1, z: actors[0].z, swimming});
  assert.equal(A.stepIslesAnnexActorsV1(actors, rules, {dt: 0, hunter: near(false)}).hunterDamage, 0);
  let bitten = 0;
  for (let i = 0; i < 10; i++) { const out = A.stepIslesAnnexActorsV1(actors, rules, {dt: 0.5, hunter: near(true)}); actors = out.actors; bitten += out.hunterDamage; }
  assert.equal(bitten, type.bite.damage * Math.ceil(5 / type.bite.cadence));
});

test('zebras flee a hunter who comes near, then wander back to their point', () => {
  let actors = A.createIslesAnnexActorsV1(rules, [spawn('zebre', 'animal')]);
  const close = {x: 105, z: 100, swimming: false};
  actors = A.stepIslesAnnexActorsV1(actors, rules, {dt: 1, hunter: close}).actors;
  assert.ok(actors[0].x < 100 - rules.types.zebre.fleeSpeed + 1e-6, 'il s’enfuit à l’opposé');
  for (let i = 0; i < 400; i++) actors = A.stepIslesAnnexActorsV1(actors, rules, {dt: 0.5, hunter: far}).actors;
  assert.ok(Math.hypot(actors[0].x - 100, actors[0].z - 100) <= rules.types.zebre.radius + rules.types.zebre.speed, 'revenu près de son point');
});

test('G uses the nearest unused thing within reach, one per press; the actors of finished side missions leave', () => {
  let actors = A.createIslesAnnexActorsV1(rules, [spawn('cage', 'prop', 0, {x: 100, z: 100}), spawn('cage', 'prop', 1, {x: 104, z: 100})]);
  actors = A.stepIslesAnnexActorsV1(actors, rules, {dt: 0.1, hunter: {x: 105, z: 100, swimming: false}, use: true}).actors;
  assert.deepEqual(actors.map(actor => actor.used), [false, true]);
  actors = A.stepIslesAnnexActorsV1(actors, rules, {dt: 0.1, hunter: {x: 105, z: 100, swimming: false}, use: true}).actors;
  assert.deepEqual(actors.map(actor => actor.used), [true, true]);
  assert.equal(A.stepIslesAnnexActorsV1(actors, rules, {dt: 0.1, hunter: {x: 105, z: 100, swimming: false}, use: true}).actors.filter(actor => actor.used).length, 2);
  assert.equal(A.islesAnnexActorsActiveV1(actors, {'I-AN-01': {}}).length, 0);
  assert.equal(A.islesAnnexActorsActiveV1(actors, {'I-AN-99': {}}).length, 2);
});

test('sharks and boats are moved to the nearest deep water that holds their whole round; others stay', () => {
  // Water east of x = 200 only.
  const isWater = (x) => x > 200;
  const actors = A.islesAnnexActorsToWaterV1(A.createIslesAnnexActorsV1(rules, [spawn('requin', 'animal'), spawn('pickup', 'vehicle')]), rules, isWater);
  const shark = actors[0], radius = rules.types.requin.radius;
  assert.ok(shark.home.x - radius > 200, 'tout son tour est dans l’eau');
  assert.ok(shark.home.x - radius < 200 + 8 + 1e-6, 'au plus près');
  assert.deepEqual([actors[1].x, actors[1].z], [100, 100]);
  const dry = A.islesAnnexActorsToWaterV1(A.createIslesAnnexActorsV1(rules, [spawn('requin', 'animal')]), rules, () => false);
  assert.deepEqual([dry[0].x, dry[0].z], [100, 100], 'sans eau à portée, il reste');
});
