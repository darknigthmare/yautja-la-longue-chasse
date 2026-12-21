// Lot AR (Story ISLES-LOT-AR) · 1. aucune bête dans l'arène d'un boss de mission pendant le combat (islesBossArenaV1) ;
// 2. réglages propres à l'entraînement de la Chasse inversée (islesReverseHuntTrainingV1.json, `match`), sans toucher le
// multijoueur ni islesReverseHuntV1.json. Doc : docs/campagne/ISLES_LOT_AR_ARENE_ENTRAINEMENT_20261221.md.
// Déterministe : graines fixes, aucun navigateur.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntTrainingV1";
export * from "./app/game/isles/islesReverseTrainingHostV1";
export * from "./app/game/isles/islesBossArenaV1";`, resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile('app/game/data/' + file, 'utf8'));
const BOSSES = await json('islesBossesV1.json'), ARENA = await json('islesBossArenaV1.json');
const tuning = await json('islesTuningV1.json'), RULES = await json('islesReverseHuntV1.json'), TRAIN = await json('islesReverseHuntTrainingV1.json');
const map = R.parseIslesMapV1(await json('islesMapVerdantV1.json'), 2);
const T = {movement: tuning.movement, cloak: tuning.cloak}, DT = 0.05, SEEDS = [1, 2, 3, 5, 8, 13, 21], LEVELS = Object.keys(TRAIN.levels);
const fight = (boss, status = 'fighting', origin = {x: 100, z: -40}) => ({boss, status, origin});
const reach = def => Math.max(...def.phases.flatMap(p => p.attacks.map(a => a.range)));

// ---------- 1. L'arène ----------

test('arène : laisse + plus longue portée du boss, pour les boss de mission seulement, pendant le combat et le choix', () => {
  const hale = R.islesBossArenaV1(fight('hale'), BOSSES.bosses.hale, ARENA), kost = R.islesBossArenaV1(fight('kost'), BOSSES.bosses.kost, ARENA);
  assert.equal(hale.radius, BOSSES.bosses.hale.leash + reach(BOSSES.bosses.hale));
  assert.equal(kost.radius, BOSSES.bosses.kost.leash + reach(BOSSES.bosses.kost));
  assert.deepEqual([hale.x, hale.z], [100, -40]);
  assert.ok(BOSSES.bosses.hale.mission === 'I-MP-08' && BOSSES.bosses.kost.mission === 'I-MP-07');
  assert.ok(R.islesBossArenaV1(fight('hale', 'awaitingChoice'), BOSSES.bosses.hale, ARENA), 'le choix final garde l’arène fermée');
  for (const status of ['defeated', 'resolved']) assert.equal(R.islesBossArenaV1(fight('hale', status), BOSSES.bosses.hale, ARENA), null, status);
  assert.equal(R.islesBossArenaV1(fight('traqueur'), {leash: 30, phases: []}, ARENA), null, 'un boss sans mission (traque, rival) n’ouvre pas d’arène');
  assert.equal(R.islesBossArenaV1(null, BOSSES.bosses.hale, ARENA), null);
});

test('une bête dehors s’arrête au bord ; hors combat rien ne change', () => {
  const arena = R.islesBossArenaV1(fight('kost', 'fighting', {x: 0, z: 0}), BOSSES.bosses.kost, ARENA);
  let beast = {x: arena.radius + 20, z: 0};
  for (let i = 0; i < 400; i++) {
    const want = {x: beast.x - 6 * DT, z: beast.z + 0.3 * DT};
    beast = R.islesBossArenaKeepOutV1(arena, beast, want, DT, ARENA);
    assert.ok(!R.islesBossArenaInsideV1(arena, beast), 'pas ' + i + ' : la bête est entrée');
  }
  assert.ok(Math.hypot(beast.x, beast.z) <= arena.radius + ARENA.edgeMeters + 1e-9, 'elle attend au bord');
  const free = {x: 3, z: 4};
  assert.deepEqual(R.islesBossArenaKeepOutV1(null, {x: 50, z: 0}, free, DT, ARENA), free, 'sans arène, la position du pas est gardée');
});

test('une bête dans l’arène au début du combat en sort en marchant, sans saut', () => {
  const arena = R.islesBossArenaV1(fight('hale', 'fighting', {x: 0, z: 0}), BOSSES.bosses.hale, ARENA);
  let beast = {x: 30, z: 40}, steps = 0;
  while (R.islesBossArenaInsideV1(arena, beast) && steps < 100000) {
    const toward = {x: beast.x - 4 * DT * 0.6, z: beast.z - 4 * DT * 0.8}; // la bête voudrait aller vers le centre (le chasseur)
    const next = R.islesBossArenaKeepOutV1(arena, beast, toward, DT, ARENA);
    const moved = Math.hypot(next.x - beast.x, next.z - beast.z);
    assert.ok(moved <= Math.max(4 * DT, ARENA.exitMetersPerSecond * DT) + 1e-9, 'pas de téléportation : ' + moved);
    assert.ok(Math.hypot(next.x, next.z) > Math.hypot(beast.x, beast.z), 'elle s’éloigne du centre');
    beast = next; steps++;
  }
  assert.ok(!R.islesBossArenaInsideV1(arena, beast));
  const seconds = steps * DT, expected = (arena.radius - 50) / ARENA.exitMetersPerSecond;
  assert.ok(seconds <= expected + 1, `sortie en ${seconds.toFixed(1)} s (au plus ${expected.toFixed(1)} s)`);
});

test('le mode branche l’arène sur la faune et les bêtes de quarantaine, et ne frappe pas le chasseur dans l’arène', async () => {
  const mode = await readFile('app/game/IslesModeV1.tsx', 'utf8');
  assert.match(mode, /islesBossArenaV1\(living\.boss, living\.boss \? bossRules\.bosses\[living\.boss\.boss\]/);
  assert.match(mode, /animals: living\.fauna\.animals\.map\(animal => \{\s*const was = faunaBeforeArena\.get/);
  assert.match(mode, /else if\(!living\.riding&&!islesBossArenaInsideV1\(qaBossArena,actor\)\)\{living\.health -= recordIslesDamageV1\(damageLedger,"bete"/);
  assert.match(mode, /islesBossArenaKeepOutV1\(qaBossArena, beast, out\.state, dt\)/);
  assert.match(mode, /out\.hunterDamage > 0 && living\.deadFor <= 0 && !islesBossArenaInsideV1\(qaBossArena, actor\)\) \{ living\.health -= recordIslesDamageV1\(damageLedger, "bete"/);
});

test('les valeurs des boss et le moteur partagé de la Chasse inversée ne changent pas', () => {
  for (const file of ['app/game/data/islesBossesV1.json', 'app/game/data/islesReverseHuntV1.json']) {
    const head = execFileSync('git', ['show', 'HEAD:' + file], {encoding: 'utf8', maxBuffer: 1 << 26});
    assert.deepEqual(JSON.parse(head), file.endsWith('islesBossesV1.json') ? BOSSES : RULES, file);
  }
});

// ---------- 2. L'entraînement ----------

/** A whole match: the training hunter of a level against the team of the engine. */
function play(levelId, seed, rules, level, training = TRAIN) {
  const state = R.createReverseHuntV1(map, rules, T, seed);
  let memory = R.createReverseTrainingV1(), health = state.yautja.health, hurtAt = -Infinity, underFire = 0;
  while (!state.outcome && state.time < rules.durationSeconds + 60) {
    if (state.yautja.health < health) hurtAt = state.time;
    health = state.yautja.health;
    const decided = R.reverseTrainingDecideV1(state, map, rules, level, memory, training);
    memory = decided.memory;
    if (decided.input.trophyHeld && state.time - hurtAt < training.trophyCalmSeconds) underFire++;
    R.stepReverseHuntV1(state, decided.input, map, rules, T, DT);
  }
  return {state, underFire};
}
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

test('la surcouche ne touche pas les règles partagées et n’applique que les facteurs écrits', () => {
  const frozen = structuredClone(RULES), out = R.reverseTrainingMatchRulesV1(RULES, 'chasseur', TRAIN), m = TRAIN.match;
  assert.deepEqual(RULES, frozen, 'les règles partagées ne sont pas modifiées');
  assert.notEqual(out, RULES);
  assert.equal(out.yautja.strikeDamage, RULES.yautja.strikeDamage * m.damageToHumans);
  assert.equal(out.yautja.plasmaDamage, RULES.yautja.plasmaDamage * m.damageToHumans);
  assert.equal(out.roles.marksman.damage, RULES.roles.marksman.damage * m.damageToHunter);
  assert.equal(out.roles.demolition.trapDamage, RULES.roles.demolition.trapDamage * m.damageToHunter);
  assert.equal(out.wildlife.damage, RULES.wildlife.damage * m.damageToHunter);
  assert.equal(out.duel.humanDamage, RULES.duel.humanDamage * m.damageToHunter);
  assert.equal(out.downed.pistolDamage, RULES.downed.pistolDamage * m.damageToHunter);
  assert.equal(out.extraction.arrivalSeconds, m.arrivalSeconds);
  assert.equal(out.yautja.health, RULES.yautja.health, 'la vie du chasseur reste celle du moteur');
  assert.equal(out.durationSeconds, RULES.durationSeconds, 'la durée annoncée ne change pas');
  const {match, ...without} = TRAIN;
  assert.ok(match);
  assert.equal(R.reverseTrainingMatchRulesV1(RULES, 'chasseur', without), RULES, 'sans surcouche, mêmes règles');
  for (const id of LEVELS) {
    assert.equal(TRAIN.levels[id].restSeconds, undefined, id + ' : le rythme est dans `match`, pas dans le niveau partagé');
    assert.equal(R.reverseTrainingMatchLevelV1(id, TRAIN).restSeconds, m.levels[id].restSeconds, id);
    assert.equal(R.createIslesReverseTrainingHostV1(id).level.restSeconds, m.levels[id].restSeconds, id + ' : l’hôte joue le rythme');
  }
});

test('le multijoueur ne change pas d’un octet : parties du moteur partagé, mêmes graines, mêmes empreintes qu’avant le lot', () => {
  // Empreintes relevées sur main avant le lot AR (moteur et règles partagés, chasseur joué par les entrées du niveau « chasseur »).
  const before = {1: 'eacd69927546d272', 2: 'b86f01f7578b6c0c', 3: 'e2a56183bc26c97f'};
  const level = TRAIN.levels.chasseur;
  for (const [seed, hash] of Object.entries(before)) {
    const {state} = play('chasseur', Number(seed), RULES, level);
    assert.equal(createHash('sha256').update(JSON.stringify(state)).digest('hex').slice(0, 16), hash, 'graine ' + seed);
  }
});

const BEFORE = Object.fromEntries(LEVELS.map(id => [id, SEEDS.map(seed => play(id, seed, RULES, TRAIN.levels[id]).state.time)]));
const AFTER = Object.fromEntries(LEVELS.map(id => [id, SEEDS.map(seed => play(id, seed, R.reverseTrainingMatchRulesV1(RULES, id, TRAIN), R.reverseTrainingMatchLevelV1(id, TRAIN)))]));

test('durée d’une partie d’entraînement : au moins le tiers des 15 min annoncées en médiane, et deux fois plus qu’avant', () => {
  for (const id of LEVELS) {
    const before = median(BEFORE[id]), after = median(AFTER[id].map(run => run.state.time));
    assert.ok(after >= RULES.durationSeconds / 3, `${id} : médiane ${after.toFixed(0)} s`);
    assert.ok(after >= 2 * before, `${id} : ${before.toFixed(0)} s → ${after.toFixed(0)} s`);
    assert.ok(AFTER[id].every(run => run.state.outcome && run.state.time <= RULES.durationSeconds + DT), id + ' : chaque partie se termine dans le temps annoncé');
  }
});

test('avec la surcouche, aucun trophée sous le feu, et l’Ancien reste le plus dangereux', () => {
  for (const id of LEVELS) for (const run of AFTER[id]) assert.equal(run.underFire, 0, id);
  const wins = id => AFTER[id].filter(run => run.state.outcome.winner === 'yautja').length;
  assert.ok(wins('ancien') > wins('jeune-sang') && wins('ancien') >= wins('chasseur'), `victoires : ${LEVELS.map(id => id + ' ' + wins(id)).join(', ')}`);
});
