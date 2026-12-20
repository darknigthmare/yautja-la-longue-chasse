// Lot AM (Story ISLES-LOT-AM) · pourquoi la recette navigateur du lot AK compte un « trophée sous le feu » (1 lecture sur 13)
// quand les tests pas à pas en comptent zéro. Ce test rejoue la LECTURE de la recette (scripts/qa-isles-lot-ak-20261220.mjs,
// scène `entrainement`) sur des parties déterministes : toutes les 350 ms, après le pas du moteur, elle lit l'intention
// (décidée AVANT le pas) et la vie (APRÈS le pas), et date le coup à l'instant de sa propre lecture.
// Deux écarts de mesure en sortent, sans que la règle (`trophyCalmSeconds`) soit jamais enfreinte à sa propre horloge :
//   - même pas : le coup tombe dans le pas dont l'intention « trophée » venait d'être décidée ; lâchée au pas suivant ;
//   - retard de lecture : la recette date le coup jusqu'à 350 ms après la règle ; quand le chasseur reprend le trophée
//     exactement `trophyCalmSeconds` après le coup, la recette le croit encore sous le feu.
// Doc : docs/campagne/ISLES_LOT_AM_CARTE_HALE_20261220.md. Graines fixes, aucun hasard hors du moteur.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntTrainingV1";
export * from "./app/game/isles/islesReverseTrainingHostV1";`, resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile('app/game/data/' + file, 'utf8'));
const tuning = await json('islesTuningV1.json'), rules = await json('islesReverseHuntV1.json'), TRAIN = await json('islesReverseHuntTrainingV1.json');
const map = R.parseIslesMapV1(await json('islesMapVerdantV1.json'), 2);
const T = {movement: tuning.movement, cloak: tuning.cloak}, DT = 0.05, SEEDS = [1, 2, 3, 5, 8, 13], LEVELS = Object.keys(TRAIN.levels);
/** Période de lecture de la recette (350 ms d'attente entre deux lectures), en pas du moteur. */
const READ_EVERY = Math.round(0.35 / DT), CALM = TRAIN.trophyCalmSeconds;

/** Une partie entière par l'hôte du jeu (décision, garde de la ville, moteur), lue comme la recette la lit, décalée de `offset` pas. */
function play(levelId, seed, offset) {
  let state = R.createReverseHuntV1(map, rules, T, seed);
  const host = R.createIslesReverseTrainingHostV1(levelId);
  const out = {reads: 0, trophyReads: 0, flagged: 0, sameStep: 0, late: 0, real: 0, ruleBroken: 0, droppedNext: 0, hitOnTrophy: 0};
  let step = 0, qaHealth = state.yautja.health, qaHurtAt = -Infinity, pending = false;
  while (!state.outcome && state.time < rules.durationSeconds + 60) {
    const before = state.yautja.health;
    state = host.step(state, R.NO_MOVE_INPUT_V1 ?? {}, map, rules, T, DT);
    const view = host.view(state), hitThisStep = state.yautja.health < before, ruleHurtAt = view.hurtAt ?? -Infinity;
    // À l'horloge de la règle : une intention « trophée » décidée moins de CALM après un coup qu'elle a vu.
    if (view.intent === 'trophée' && state.time - DT - ruleHurtAt < CALM - 1e-9) out.ruleBroken++;
    if (pending) { pending = false; if (view.intent !== 'trophée') out.droppedNext++; }
    if (hitThisStep && view.intent === 'trophée' && !state.outcome) { pending = true; out.hitOnTrophy++; }
    if (++step % READ_EVERY !== offset) continue;
    // La lecture de la recette, telle quelle.
    out.reads++;
    const dropped = state.yautja.health < qaHealth;
    if (dropped) qaHurtAt = state.time;
    qaHealth = state.yautja.health;
    if (view.intent !== 'trophée') continue;
    out.trophyReads++;
    if (state.time - qaHurtAt < CALM) {
      out.flagged++;
      if (state.time - ruleHurtAt < CALM) out.real++;
      else if (dropped && hitThisStep) out.sameStep++;
      else out.late++;
    }
  }
  return out;
}
const sum = (runs, key) => runs.reduce((total, run) => total + run[key], 0);
const RUNS = LEVELS.flatMap(level => SEEDS.flatMap(seed => Array.from({length: READ_EVERY}, (_, offset) => ({level, seed, offset, ...play(level, seed, offset)}))));

test('à l’horloge de la règle, aucune intention « trophée » moins de `trophyCalmSeconds` après un coup vu, à aucun niveau', () => {
  assert.ok(CALM > 0);
  assert.equal(sum(RUNS, 'ruleBroken'), 0);
  assert.equal(sum(RUNS, 'real'), 0, 'aucune lecture de la recette ne tombe sur un trophée que la règle savait sous le feu');
});

test('la lecture de la recette du lot AK compte pourtant des « trophées sous le feu » : même pas, ou coup daté en retard', () => {
  const flagged = sum(RUNS, 'flagged'), sameStep = sum(RUNS, 'sameStep'), late = sum(RUNS, 'late');
  assert.ok(sum(RUNS, 'trophyReads') > 0, 'des trophées sont lus');
  assert.ok(flagged > 0, 'la mesure de la recette signale des lectures que la règle ne connaît pas');
  assert.equal(flagged, sameStep + late, 'chaque lecture signalée est un des deux écarts de mesure');
});

test('un coup tombé dans le pas d’une intention « trophée » la fait lâcher dès le pas suivant', () => {
  // `droppedNext` compte les pas où, juste après un tel coup, l'intention n'est plus « trophée ».
  const hits = RUNS.filter(run => run.offset === 0);
  assert.ok(sum(hits, 'hitOnTrophy') > 0, 'le cas se produit');
  for (const run of hits) assert.equal(run.droppedNext, run.hitOnTrophy, run.level + ' ' + run.seed);
});

test('rapport : part de chaque écart (lu par la doc du lot)', () => {
  const by = level => { const runs = RUNS.filter(run => run.level === level);
    return {lectures: sum(runs, 'reads'), trophee: sum(runs, 'trophyReads'), signalees: sum(runs, 'flagged'), memePas: sum(runs, 'sameStep'), retard: sum(runs, 'late'), reelles: sum(runs, 'real'), lacheAuPasSuivant: sum(runs, 'droppedNext')}; };
  const report = Object.fromEntries(LEVELS.map(level => [level, by(level)]));
  console.log('LOT-AM lecture ' + JSON.stringify(report));
  assert.ok(Object.values(report).every(line => line.reelles === 0));
});
