// Lot J (ISLES_DECISIONS_DESIGN_20261215.md, GD4 et IA9) : game over avec relève ou autodestruction, difficulté de l'IA.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

async function load(entry) {
  const bundled = await build({stdin: {contents: 'export * from "./' + entry + '";', resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
}
const G = await load('app/game/isles/islesGameOverV1');
const A = await load('app/game/isles/islesAiDifficultyV1');
const S = await load('app/game/isles/islesBibleSuiteSettingsV1');
const data = JSON.parse(await readFile('app/game/data/islesEchecDifficulteV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const mode = await readFile('app/game/IslesModeV1.tsx', 'utf8');
const R = data.gameOver;

test('GD4 : l’écran propose la relève au dernier repaire et l’autodestruction', () => {
  const state = G.openIslesGameOverV1({carried: 2});
  const view = G.islesGameOverViewV1(state, R);
  assert.deepEqual(view.options.map(o => o.id), ['rise', 'selfDestruct']);
  assert.match(view.options[0].label, /Relève au dernier repaire/);
  assert.match(view.options[0].detail, /trophée .* perdu/);
  assert.match(view.options[1].label, /Autodestruction/);
  assert.equal(view.canChoose, false, 'pas de choix involontaire avant le délai');
  assert.equal(view.carried, 2);
});

test('relève : choisie après le délai, le chasseur se relève au pas suivant', () => {
  let state = G.openIslesGameOverV1({carried: 0});
  assert.equal(G.chooseIslesGameOverV1(state, R, 'rise'), state, 'refusé avant minChoiceSeconds');
  state = G.stepIslesGameOverV1(state, R, R.minChoiceSeconds).state;
  assert.equal(G.stepIslesGameOverV1(state, R, 5).rise, false, 'sans choix, il reste à terre');
  state = G.chooseIslesGameOverV1(state, R, 'rise');
  const out = G.stepIslesGameOverV1(state, R, 0.016);
  assert.equal(out.rise, true);
  assert.equal(out.text, R.rise.after);
});

test('autodestruction : mise en scène par étapes, lumière, puis relève sans conséquence', () => {
  let state = G.stepIslesGameOverV1(G.openIslesGameOverV1({carried: 1}), R, R.minChoiceSeconds).state;
  state = G.chooseIslesGameOverV1(state, R, 'selfDestruct');
  assert.equal(state.phase, 'selfDestruct');
  assert.equal(G.chooseIslesGameOverV1(state, R, 'rise'), state, 'le geste commencé va à son terme');
  const lit = [];
  let rose = null;
  for (let t = 0; t < R.selfDestruct.seconds + 1 && !rose; t += 0.5) {
    const out = G.stepIslesGameOverV1(state, R, 0.5);
    state = out.state;
    if (out.rise) rose = out; else lit.push(G.islesGameOverViewV1(state, R).staging.lit);
  }
  assert.ok(rose, 'la relève suit la mise en scène');
  assert.equal(rose.text, R.selfDestruct.after);
  assert.deepEqual(Object.keys(rose).sort(), ['rise', 'state', 'text'], 'ni dégâts, ni faute, ni alerte, ni sauvegarde');
  assert.ok(lit.at(-1) === R.selfDestruct.beats.length && lit[0] >= 1, 'les glyphes s’allument un à un');
  for (const beat of R.selfDestruct.beats) assert.doesNotMatch(beat.text, /sang|gore|chair|crâne|explos/i, 'geste digne, sans gore');
});

test('GD4 : le trophée porté est perdu ; la règle ancienne (posé sur place) reste possible par la donnée', () => {
  const trophies = {taking: {id: 'x', progress: 1}, carried: [{id: 'a'}, {id: 'b'}], taken: [], kills: {}, drops: []};
  const out = G.islesGameOverTrophiesV1(R, trophies);
  assert.equal(out.lost, 2);
  assert.deepEqual(out.trophies.carried, []);
  assert.equal(out.trophies.taking, null);
  assert.equal(G.islesGameOverTrophiesV1({...R, carriedTrophies: 'dropped'}, trophies), null);
});

test('l’autodestruction du game over ne touche ni le monde ni la sauvegarde', () => {
  const start = mode.indexOf('Lot J (GD4): the hunter rises only once');
  // La mise en scène de l'écran (jusqu'au décompte de la relève) ; la relève rend ensuite l'instantané de la chute (test suivant).
  const block = mode.slice(start, mode.indexOf('living.deadFor -= dt;', start));
  assert.ok(start > 0 && block.length > 0);
  assert.doesNotMatch(block, /blast-inhabited|bibleFaults|worldProfile|worldDirty|living\.people|islesPeopleTrespassV1/);
  assert.doesNotMatch(mode, /gameOver[^\n]*(bibleV1|worldProfile\.)/, 'aucun champ de profil pour le game over');
});

const alertOf = (level, x = 10) => ({level, x, z: 20, quiet: 5, hold: 0, reinforced: level, searchRadius: 40 * level, service: 'police'});
const notorietyOf = score => ({day: 3, islands: {calder: {score, peak: score, evidence: 1, events: 2, civilKills: 0, armedKills: 1, facts: ['lame'], lastChildMinute: null}}});
const fallOf = () => ({alert: alertOf(2), notoriety: notorietyOf(30), honor: 120, profileHonor: 500, reputationPenalty: 1});

test('GD4 précisée : la relève rend l’instantané de la chute (alerte, recherche, notoriété, honneur, réputation)', () => {
  const before = fallOf();
  const snap = G.takeIslesFallSnapshotV1(before);
  // Ce que le monde a fait pendant que le chasseur gisait : le corps vu, l'alerte montée, l'île qui le connaît mieux, un enfant effrayé.
  before.alert.level = 5; before.notoriety.islands.calder.score = 99;
  assert.equal(snap.alert.level, 2, 'instantané copié en profondeur');
  const now = {alert: alertOf(5, 300), notoriety: notorietyOf(80), honor: 90, profileHonor: 470, reputationPenalty: 3};
  const back = G.restoreIslesFallSnapshotV1(R, snap, now);
  assert.deepEqual(back.alert, alertOf(2), 'niveau, point connu, rayon de recherche, renforts et service d’avant la chute');
  assert.deepEqual(back.notoriety, notorietyOf(30));
  assert.equal(back.honor, 120);
  assert.equal(back.profileHonor, 500);
  assert.equal(back.reputationPenalty, 1);
  back.alert.level = 4;
  assert.equal(snap.alert.level, 2, 'rendre l’instantané ne le partage pas');
});

test('GD4 précisée : la chute ne coûte rien et n’efface pas un gain versé entre-temps ; sans profil, rien à rendre', () => {
  const snap = G.takeIslesFallSnapshotV1(fallOf());
  const back = G.restoreIslesFallSnapshotV1(R, snap, {alert: alertOf(0), notoriety: notorietyOf(30), honor: 150, profileHonor: 530, reputationPenalty: 0});
  assert.equal(back.honor, 150); assert.equal(back.profileHonor, 530); assert.equal(back.reputationPenalty, 0);
  assert.deepEqual(back.alert, alertOf(2), 'l’alerte retombée par la mort revient aussi à son état d’avant');
  const bare = {alert: alertOf(1), notoriety: notorietyOf(0), honor: 5, profileHonor: null, reputationPenalty: null};
  const out = G.restoreIslesFallSnapshotV1(R, G.takeIslesFallSnapshotV1(bare), {...bare, honor: 2});
  assert.equal(out.profileHonor, null); assert.equal(out.reputationPenalty, null); assert.equal(out.honor, 5);
  // Déterministe : deux relèves du même instantané donnent le même état.
  assert.deepEqual(G.restoreIslesFallSnapshotV1(R, snap, fallOf()), G.restoreIslesFallSnapshotV1(R, snap, fallOf()));
});

test('GD4 précisée : `forgetFall: false` ou sans instantané, l’état présent reste (ancienne règle)', () => {
  assert.equal(R.forgetFall, true, 'la donnée applique la règle');
  const now = {alert: alertOf(3), notoriety: notorietyOf(9), honor: 1, profileHonor: 2, reputationPenalty: 4};
  assert.equal(G.restoreIslesFallSnapshotV1({...R, forgetFall: false}, G.takeIslesFallSnapshotV1(fallOf()), now), now);
  assert.equal(G.restoreIslesFallSnapshotV1(R, null, now), now);
});

test('GD4 précisée : le mode prend l’instantané à la chute, avant la règle de mort, et le rend à la relève, quel que soit le choix', () => {
  const fall = mode.indexOf('fallSnapshot = takeIslesFallSnapshotV1(');
  assert.ok(fall > 0 && fall < mode.indexOf('islesPeopleAfterDeathV1(living.people, peopleRules)', fall), 'instantané avant islesPeopleAfterDeathV1');
  const rise = mode.indexOf('const rose = islesSuite2RespawnV1(');
  const restore = mode.indexOf('restoreIslesFallSnapshotV1(gameOverRules, fallSnapshot', rise);
  assert.ok(rise > 0 && restore > rise && restore < fall, 'rendu au moment de la relève (relève ou autodestruction)');
  const block = mode.slice(restore, mode.indexOf('fallSnapshot = null;', restore));
  for (const field of [/living\.people = \{\.\.\.living\.people, alert: back\.alert\}/, /notoriety: back\.notoriety/, /living\.honor = back\.honor/,
    /worldProfile\.honor = back\.profileHonor/, /worldProfile\.reputationPenalty = back\.reputationPenalty/, /worldProfile\.residentsV1 = /])
    assert.match(block, field);
  assert.doesNotMatch(block, /trophies/, 'le trophée porté reste perdu');
  assert.match(R.rise.after, /n’a jamais eu lieu/);
  assert.match(R.rise.after, /trophée porté est perdu/);
  assert.match(R.selfDestruct.after, /trophée porté est perdu/);
});

test('IA9 : trois préréglages et trois curseurs dans la donnée', () => {
  assert.deepEqual(Object.keys(data.difficulty.presets), ['initie', 'chasseur', 'aine']);
  assert.deepEqual(Object.keys(data.difficulty.sliders), ['perception', 'aggression', 'reaction']);
  const p = data.difficulty.presets;
  assert.ok(p.initie.perception < p.chasseur.perception && p.chasseur.perception < p.aine.perception);
  assert.ok(p.initie.reaction > p.chasseur.reaction && p.chasseur.reaction > p.aine.reaction, 'Initié réagit plus tard');
  assert.deepEqual(A.islesAiMultipliersV1(null), {perception: 1, aggression: 1, reaction: 1});
});

test('IA9 : un curseur passe en « personnalisé », borné et au pas ; revenir aux valeurs d’un préréglage le retrouve', () => {
  const base = A.defaultIslesAiDifficultyV1();
  const moved = A.setIslesAiSliderV1(base, 'perception', 9);
  assert.equal(moved.preset, 'personnalise');
  assert.equal(moved.perception, data.difficulty.sliders.perception.max);
  assert.equal(A.setIslesAiSliderV1(moved, 'perception', 1).preset, 'chasseur');
  assert.equal(A.setIslesAiSliderV1(base, 'reaction', 1.234).reaction, 1.25);
});

test('IA9 : les réglages de l’IA sont enregistrés dans les préférences existantes ; un ancien profil se lit', () => {
  const settings = S.createIslesSuiteSettingsV1();
  assert.equal(settings.ai.preset, 'chasseur');
  const custom = {...settings, ai: A.setIslesAiSliderV1(A.islesAiPresetV1('aine'), 'aggression', 0.6)};
  const back = S.normalizeIslesSuiteSettingsV1(S.serializeIslesSuiteSettingsV1(custom));
  assert.deepEqual(back.ai, custom.ai);
  const old = {...S.serializeIslesSuiteSettingsV1(settings)}; delete old.ai;
  assert.equal(S.normalizeIslesSuiteSettingsV1(old).ai.preset, 'chasseur', 'profil antérieur au lot J');
  assert.equal(S.normalizeIslesSuiteSettingsV1({...old, ai: {preset: 'roi', perception: 'x'}}).ai.preset, 'chasseur');
  const preset = S.normalizeIslesSuiteSettingsV1({...old, ai: {preset: 'initie', perception: 1.5}});
  assert.equal(preset.ai.perception, data.difficulty.presets.initie.perception, 'un préréglage garde ses propres valeurs');
});

test('IA9 : les multiplicateurs règlent les sens et les réactions des humains, jamais ceux des enfants', () => {
  const rules = living.people;
  assert.equal(A.islesAiPeopleRulesV1(rules, {perception: 1, aggression: 1, reaction: 1}), rules, 'neutre : la donnée elle-même');
  const m = {perception: 1.25, aggression: 1.3, reaction: 0.75};
  const hard = A.islesAiPeopleRulesV1(rules, m);
  assert.equal(A.islesAiPeopleRulesV1(rules, m), hard, 'mis en cache');
  assert.equal(hard.perception.dayRange, rules.perception.dayRange * 1.25);
  assert.equal(hard.perception.cloakedMoving, rules.perception.cloakedMoving * 1.25);
  assert.equal(hard.perception.reportSeconds, rules.perception.reportSeconds * 0.75);
  const armed = Object.entries(rules.types).find(([, t]) => t.armed && typeof t.accuracy === 'number' && typeof t.fireSeconds === 'number');
  assert.ok(armed);
  assert.equal(hard.types[armed[0]].accuracy, Math.min(data.difficulty.maxAccuracy, armed[1].accuracy * 1.3));
  assert.equal(hard.types[armed[0]].fireSeconds, armed[1].fireSeconds * 0.75);
  for (const [id, type] of Object.entries(rules.types)) if (type.child || type.minor) assert.equal(hard.types[id], type, id + ' inchangé');
  assert.deepEqual(hard.code, rules.code, 'le code d’honneur n’est pas touché');
  const easy = A.islesAiPeopleRulesV1(rules, {perception: 0.75, aggression: 0.7, reaction: 1.4});
  assert.ok(easy.perception.nightRange < rules.perception.nightRange && easy.perception.reportSeconds > rules.perception.reportSeconds);
});

test('IA9 : les multiplicateurs règlent la vue, l’attaque et la poursuite des bêtes', () => {
  const rules = {species: {}, islands: {}};
  const scaled = A.islesAiFaunaRulesV1(rules, {perception: 0.5, aggression: 2, reaction: 1.5});
  const T = {sightDay: 26, attackSeconds: 1.5, chaseMeters: 70};
  assert.equal(scaled.faunaTuning.sightDay, T.sightDay * 0.5);
  assert.equal(scaled.faunaTuning.attackSeconds, T.attackSeconds * 1.5);
  assert.equal(scaled.faunaTuning.chaseMeters, T.chaseMeters * 2);
});

test('le mode lit les multiplicateurs à un seul endroit et les donne aux humains et aux bêtes', () => {
  assert.equal((mode.match(/islesAiMultipliersV1\(/g) ?? []).length, 1);
  assert.match(mode, /islesAiPeopleRulesV1\(living\.eventPeopleRules, aiMultipliers\(\)\)/);
  assert.match(mode, /stepIslesFaunaV1\(living\.fauna, islesAiFaunaRulesV1\(faunaRules, aiMultipliers\(\)\)/);
});
