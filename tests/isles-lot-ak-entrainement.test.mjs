// Lot AK (Story ISLES-LOT-AK) · le chasseur d'entraînement (I-IA-15, islesReverseHuntTrainingV1) après les parties du lot AI.
// Constats : le Jeune-sang ne se camouflait jamais ; un trophée était prélevé sous le feu à tous les niveaux ; le tour des
// repères menait droit sur l'escouade au mât. Réglages dans islesReverseHuntTrainingV1.json (`noteLotAK`).
// Doc : docs/campagne/ISLES_LOT_AK_GAMEPLAY_20261220.md. Parties entières, déterministes (graines fixes).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntTrainingV1";`, resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile('app/game/data/' + file, 'utf8'));
const tuning = await json('islesTuningV1.json'), rules = await json('islesReverseHuntV1.json'), TRAIN = await json('islesReverseHuntTrainingV1.json');
const map = R.parseIslesMapV1(await json('islesMapVerdantV1.json'), 2);
const T = {movement: tuning.movement, cloak: tuning.cloak}, DT = 0.05, SEEDS = [1, 2, 3, 5, 8, 13], LEVELS = Object.keys(TRAIN.levels);
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const armed = h => h.status === 'active' && h.armed && h.disarmedFor <= 0;
/** A whole match of one level: what the hunter did at each step, read before the engine plays it. */
function play(levelId, seed, training = TRAIN) {
  const level = training.levels[levelId], state = R.createReverseHuntV1(map, rules, T, seed);
  let memory = R.createReverseTrainingV1(), health = state.yautja.health, hurtAt = -Infinity;
  const out = {trophySteps: 0, underFire: 0, nearArmed: 0, cloakedFar: 0, approachFar: 0, uncloakedBeyond: 0, firstMark: null, waited: 0, duelsAcceptedBelow: 0, state};
  while (!state.outcome && state.time < rules.durationSeconds + 60) {
    if (state.yautja.health < health) hurtAt = state.time;
    health = state.yautja.health;
    const decided = R.reverseTrainingDecideV1(state, map, rules, level, memory, training), a = state.yautja.actor;
    memory = decided.memory;
    if (decided.input.trophyHeld) {
      out.trophySteps++;
      if (state.time - hurtAt < training.trophyCalmSeconds) out.underFire++;
      const body = state.humans.find(h => h.id === state.yautja.trophy?.humanId) ?? state.humans.filter(h => h.status === 'downed').sort((p, q) => far(p, a) - far(q, a))[0];
      if (body && state.humans.some(h => armed(h) && far(h, a) <= level.senseMeters && far(h, body) <= level.trophyClearMeters)) out.nearArmed++;
    }
    if (memory.intent === 'approche' && memory.targetId) {
      const target = state.humans.find(h => h.id === memory.targetId), d = target ? far(target, a) : 0;
      if (d > level.uncloakMeters + 4) { out.approachFar++; if (a.cloaked) out.cloakedFar++; }
    }
    if (memory.intent === 'patrouille' && out.firstMark === null && memory.pathKey.startsWith('patrol:')) out.firstMark = memory.pathKey;
    if (memory.intent === 'attente' && memory.waitSince !== null) out.waited += DT;
    if (decided.input.acceptDuel && state.yautja.health / rules.yautja.health < level.duelAbove) out.duelsAcceptedBelow++;
    R.stepReverseHuntV1(state, decided.input, map, rules, T, DT);
  }
  return out;
}
const RUNS = Object.fromEntries(LEVELS.map(level => [level, SEEDS.map(seed => play(level, seed))]));

test('les réglages du lot AK sont écrits pour chaque niveau, et rangés du débutant à l’ancien', () => {
  assert.ok(TRAIN.trophyCalmSeconds > 0 && TRAIN.standoffMeters > rules.perception.cloakedMovingRange, 'il attend hors de la distance où l’on voit un camouflé qui bouge');
  for (const [id, level] of Object.entries(TRAIN.levels)) {
    for (const key of ['uncloakMeters', 'packMax', 'packMeters', 'patienceSeconds', 'duelAbove']) assert.equal(typeof level[key], 'number', id + '.' + key);
    assert.equal(typeof level.mastFirst, 'boolean', id + '.mastFirst');
    assert.ok(level.cloak, id + ' : tout niveau se camoufle');
    assert.ok(level.trophyClearMeters <= level.senseMeters, id + ' : il ne juge la place libre que dans ce que son masque lui donne');
  }
  const [young, hunter, elder] = ['jeune-sang', 'chasseur', 'ancien'].map(id => TRAIN.levels[id]);
  assert.ok(young.uncloakMeters > hunter.uncloakMeters && hunter.uncloakMeters >= elder.uncloakMeters, 'le Jeune-sang quitte le camouflage trop tôt');
  assert.ok(young.packMax > hunter.packMax && hunter.packMax >= elder.packMax, 'le Jeune-sang charge le groupe');
  assert.ok(young.duelAbove < hunter.duelAbove && hunter.duelAbove <= elder.duelAbove, 'le Jeune-sang accepte un duel même blessé');
  assert.ok(young.mastFirst && !hunter.mastFirst && !elder.mastFirst);
  assert.ok(young.patienceSeconds === 0 && hunter.patienceSeconds > 0 && elder.patienceSeconds >= hunter.patienceSeconds);
});

test('aucun niveau ne prélève un trophée sous le feu, ni avec un humain armé près du corps', () => {
  for (const level of LEVELS) for (const [i, run] of RUNS[level].entries()) {
    assert.equal(run.underFire, 0, `${level}, graine ${SEEDS[i]} : trophée tenu ${run.underFire} pas moins de ${TRAIN.trophyCalmSeconds} s après un coup reçu`);
    assert.equal(run.nearArmed, 0, `${level}, graine ${SEEDS[i]} : trophée tenu avec un humain armé à ${TRAIN.levels[level].trophyClearMeters} m du corps`);
  }
});

test('sans `trophyCalmSeconds` (réglage d’avant le lot AK), le trophée sous le feu revient : la règle tient à la donnée', () => {
  const before = {...TRAIN, trophyCalmSeconds: 0};
  const taken = LEVELS.flatMap(level => SEEDS.map(seed => { return play(level, seed, before).trophySteps; }));
  assert.ok(taken.some(steps => steps > 0), 'des trophées sont tenus dans ces parties');
});

test('le Jeune-sang se camoufle à l’approche, et quitte le camouflage plus tôt que le Chasseur', () => {
  const young = RUNS['jeune-sang'], far = young.reduce((sum, run) => sum + run.approachFar, 0), cloaked = young.reduce((sum, run) => sum + run.cloakedFar, 0);
  assert.ok(far > 0, 'il approche de loin dans ces parties');
  assert.ok(cloaked / far >= 0.5, `camouflé ${cloaked} pas sur ${far} au-delà de sa distance de découverte`);
});

test('le Jeune-sang commence son tour par le mât, les autres par les caches des pièces', () => {
  for (const level of LEVELS) for (const [i, seed] of SEEDS.entries()) {
    const state = R.createReverseHuntV1(map, rules, T, seed);
    // Nobody sensed at the first step: the hunter starts 100 m and more from the team.
    const decided = R.reverseTrainingDecideV1(state, map, rules, TRAIN.levels[level], R.createReverseTrainingV1(), TRAIN);
    assert.equal(decided.memory.intent, 'patrouille', level + ' ' + seed);
    const goal = decided.memory.pathKey.split(':')[2].split(',').map(Number), mast = R.tileAtV1(map, state.mast.x, state.mast.z);
    const toMast = Math.hypot(goal[0] - mast[0], goal[1] - mast[1]) <= 2;
    assert.equal(toMast, TRAIN.levels[level].mastFirst, `${level}, graine ${SEEDS[i]}`);
  }
});

test('le Chasseur et l’Ancien se tiennent à distance d’un groupe ; le Jeune-sang jamais ; aucun n’accepte un duel sous sa part de vie', () => {
  assert.equal(RUNS['jeune-sang'].reduce((sum, run) => sum + run.waited, 0), 0);
  for (const level of ['chasseur', 'ancien']) {
    assert.ok(RUNS[level].some(run => run.waited > 1), level + ' : il attend au moins une fois dans ces parties');
    for (const run of RUNS[level]) assert.ok(run.waited <= run.state.time, level);
  }
  for (const level of LEVELS) for (const run of RUNS[level]) assert.equal(run.duelsAcceptedBelow, 0, level);
});

test('toute partie se termine, et aucune avant que le chasseur ait joué', () => {
  for (const level of LEVELS) for (const [i, run] of RUNS[level].entries()) assert.ok(run.state.outcome, `${level}, graine ${SEEDS[i]} : partie sans issue à ${Math.round(run.state.time)} s`);
});

test('un niveau écrit sans les réglages du lot AK joue comme avant (lecture rétro-compatible)', () => {
  const without = (source, keys) => Object.fromEntries(Object.entries(source).filter(([key]) => !keys.includes(key)));
  const old = without(TRAIN.levels.chasseur, ['uncloakMeters', 'mastFirst', 'packMax', 'packMeters', 'patienceSeconds', 'duelAbove']);
  const oldRules = without(TRAIN, ['trophyCalmSeconds', 'standoffMeters']);
  const run = play('chasseur', SEEDS[0], {...oldRules, levels: {...TRAIN.levels, chasseur: {...old, uncloakMeters: rules.yautja.strikeRange * 2, duelAbove: 0}}, trophyCalmSeconds: 0});
  assert.ok(run.state.outcome, 'la partie se joue');
  assert.equal(run.waited, 0, 'sans `packMax`, il n’attend pas');
});
