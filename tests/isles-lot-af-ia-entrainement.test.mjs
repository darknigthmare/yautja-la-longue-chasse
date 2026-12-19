// Lot AF · I-IA-14 et I-IA-15 (ISLES_PRODUCTION_COMPLETE § 10).
// I-IA-14, « humains de Chasse inversée en IA : remplacent les joueurs absents : chercher les pièces, se regrouper,
// relever » : existait sous un autre nom. C'est l'équipe du moteur islesReverseHuntV1 (stepHumans, objective) ; le salon
// (islesReverseHuntV2Net) lui laisse toute place humaine qu'aucun joueur n'occupe. Ce fichier le constate par le jeu.
// I-IA-15, « Yautja de Chasse inversée en IA : mode entraînement côté humain » : manquait. islesReverseHuntTrainingV1
// joue le chasseur par les entrées d'un joueur, à trois niveaux réglés dans la donnée.
// Doc : docs/campagne/ISLES_LOT_AF_BOUCHER_IA_20261219.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesPathV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntV2Net";
export * from "./app/game/isles/islesReverseHuntTrainingV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile('app/game/data/' + file, 'utf8'));
const tuning = await json('islesTuningV1.json'), rules = await json('islesReverseHuntV1.json'), net = await json('islesReverseHuntV2Net.json'), TRAIN = await json('islesReverseHuntTrainingV1.json');
const map = R.parseIslesMapV1(await json('islesMapVerdantV1.json'), 2);
const T = {movement: tuning.movement, cloak: tuning.cloak}, DT = 0.05, SEEDS = [1, 2, 3, 5, 8, 13];
const idle = {...R.NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false};
const step = (state, seconds = DT, input = idle) => { for (let i = 0; i < Math.round(seconds / DT); i++) R.stepReverseHuntV1(state, input, map, rules, T, DT); return state; };
const create = (seed, size) => R.createReverseHuntV1(map, rules, T, seed, size);
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The hunter out of the way: cloaked, on top of the pyramid. */
const hideHunter = state => Object.assign(state.yautja.actor, {x: 70 * 2 + 1, z: 18 * 2 + 1, y: 6.5});
const place = (human, tile) => { const [x, z] = R.nearestWalkableV1(map, ...tile); Object.assign(human, R.tileCenterV1(map, x, z), {path: [], pathTarget: ''}); };

// —— I-IA-14 : l'équipe humaine jouée par l'IA ——

test('I-IA-14 · le salon laisse au moteur toute place humaine sans joueur, et celle d’un joueur parti', () => {
  let lobby = R.createReverseLobbyV2(net, net.maps[0], 5);
  lobby = R.reverseLobbySeatV2(lobby, {from: 'chasseur', side: 'yautja', role: null, ready: true}, net);
  lobby = R.reverseLobbySeatV2(lobby, {from: 'ana', side: 'human', role: 'medic', ready: true}, net);
  const started = R.reverseLobbyStartV2(lobby, 5, net);
  assert.ok(started, 'un seul humain assis suffit');
  assert.equal(started.start.teamSize, 5);
  const state = create(started.start.seed, started.start.teamSize);
  assert.equal(state.humans.length, 5, 'l’équipe est complète');
  const assigned = R.reverseNetAssignV2(started.lobby, state.humans);
  assert.deepEqual(Object.keys(assigned), ['ana']);
  hideHunter(state); step(state, 20);
  const others = state.humans.filter(h => h.id !== assigned.ana);
  assert.equal(others.length, 4);
  assert.ok(others.every(h => h.goal.length > 0), 'les quatre autres ont un but : ' + others.map(h => h.goal).join(', '));
  // Un joueur qui quitte la salle perd son siège ; son humain reste dans la partie, joué par le moteur.
  const left = R.reverseLobbyPresenceV2(started.lobby, ['chasseur']);
  assert.deepEqual(left.seats.map(seat => seat.id), ['chasseur']);
  assert.deepEqual(R.reverseNetAssignV2(left, state.humans), {});
  const before = state.humans.map(h => ({x: h.x, z: h.z}));
  step(state, 10);
  assert.ok(state.humans.every((h, i) => far(h, before[i]) > 1), 'tous avancent encore, sans joueur');
});

test('I-IA-14 · chercher les pièces : chacun part vers une pièce, toutes sont cherchées, puis trouvées', () => {
  const state = create(5); hideHunter(state);
  step(state, 2);
  const goals = state.humans.map(h => h.goal);
  assert.ok(goals.every(goal => goal.startsWith('chercher ')), goals.join(', '));
  assert.deepEqual([...new Set(goals)].sort(), state.pieces.map(piece => 'chercher ' + piece.name).sort(), 'les trois pièces se partagent l’équipe');
  const from = state.humans.map(h => ({x: h.x, z: h.z}));
  step(state, 10);
  assert.ok(state.humans.every((h, i) => far(h, from[i]) > 3), 'chacun marche vers sa pièce');
  while (!state.pieces.every(piece => piece.found) && state.time < rules.durationSeconds) step(state, 1);
  assert.ok(state.pieces.every(piece => piece.found), 'trouvées avant la fin : ' + Math.round(state.time) + ' s');
});

test('I-IA-14 · se regrouper : les pièces trouvées, l’équipe se rassemble au mât ; blessé au contact, un humain se replie vers les siens', () => {
  const state = create(5); hideHunter(state);
  while (state.extraction.phase === 'none' && state.time < rules.durationSeconds) step(state, 1);
  assert.notEqual(state.extraction.phase, 'none', 'l’appel a commencé');
  const up = state.humans.filter(h => h.status === 'active');
  assert.ok(up.length >= 4);
  assert.ok(up.filter(h => far(h, state.mast) <= rules.extraction.piecesRadius).length >= up.length - 1, 'l’équipe près du mât : ' + up.map(h => far(h, state.mast).toFixed(1)).join(', '));
  assert.ok(up.every(h => ['garder la radio', 'appeler l’extraction', 'rejoindre l’hydravion'].includes(h.goal)), up.map(h => h.goal).join(', '));
  // Wounded, the hunter known close by but out of sight: he falls back toward the centre of his armed allies.
  const fight = create(8); step(fight, rules.phases.arrivalEnd + 1);
  const [hurt, ...allies] = fight.humans;
  place(hurt, [40, 60]); allies.forEach((ally, i) => place(ally, [52 + i, 60]));
  hurt.health = 20; hurt.facing = Math.PI / 2;
  Object.assign(fight.yautja.actor, {x: hurt.x - 7, z: hurt.z, cloaked: true, vx: 0, vz: 0});
  fight.known = {x: hurt.x - 7, z: hurt.z, at: fight.time, marked: 0};
  const centre = {x: allies.reduce((s, o) => s + o.x, 0) / allies.length, z: allies.reduce((s, o) => s + o.z, 0) / allies.length}, gap = far(hurt, centre);
  let fellBack = false;
  for (let t = 0; t < 4; t += DT) { step(fight); fight.known = {x: fight.yautja.actor.x, z: fight.yautja.actor.z, at: fight.time, marked: 0}; fellBack ||= hurt.goal === 'repli'; }
  assert.ok(fellBack, 'but « repli » : ' + hurt.goal);
  assert.ok(far(hurt, centre) < gap - 2, 'il se rapproche des siens : ' + gap.toFixed(1) + ' → ' + far(hurt, centre).toFixed(1) + ' m');
});

test('I-IA-14 · relever : un équipier à terre est rejoint et relevé avant de se vider', () => {
  const state = create(8, 6); hideHunter(state);
  step(state, rules.phases.arrivalEnd + 1);
  const victim = state.humans.find(h => h.role !== 'medic'), helper = state.humans.find(h => h !== victim && h.role !== 'medic');
  // The others search far from the hunter, who stays unseen: a team that knows him near leaves the wounded to the medic.
  for (const h of state.humans) if (h !== victim && h !== helper) place(h, [20, 64]);
  place(victim, [30, 70]); place(helper, [36, 70]); state.known = null;
  Object.assign(victim, {status: 'downed', health: 0, bleed: rules.downed.bleedSeconds, revive: 0});
  const from = far(helper, victim);
  assert.ok(from > 8);
  let aimed = false;
  while (victim.status === 'downed' && state.time < rules.phases.arrivalEnd + 1 + rules.downed.bleedSeconds) { step(state); aimed ||= helper.goal === 'relever ' + victim.name; }
  assert.ok(aimed, 'but « relever » : ' + helper.goal);
  assert.equal(victim.status, 'active');
  assert.ok(victim.health > 0 && far(helper, victim) < 3);
});

// —— I-IA-15 : le Yautja d'entraînement ——

/** A whole match of the training hunter against the team of the engine. */
function match(levelId, seed, watch = null) {
  const state = create(seed), level = R.reverseTrainingLevelV1(levelId);
  let memory = R.createReverseTrainingV1();
  const intents = {};
  while (!state.outcome && state.time < rules.durationSeconds + 5) {
    const decided = R.reverseTrainingDecideV1(state, map, rules, level, memory);
    watch?.(state, decided.input, decided.memory);
    R.stepReverseHuntV1(state, decided.input, map, rules, T, DT);
    memory = decided.memory; intents[memory.intent] = (intents[memory.intent] ?? 0) + 1;
  }
  return {state, intents};
}
const LEVELS = Object.keys(TRAIN.levels);
const played = Object.fromEntries(LEVELS.map(id => [id, SEEDS.map(seed => match(id, seed))]));
const wins = id => played[id].filter(run => run.state.outcome?.winner === 'yautja').length;

test('I-IA-15 · la donnée : trois niveaux qui montent, un niveau par défaut, des valeurs saines', () => {
  assert.deepEqual(LEVELS, ['jeune-sang', 'chasseur', 'ancien']);
  assert.ok(TRAIN.levels[TRAIN.default]);
  assert.equal(R.reverseTrainingLevelV1('inconnu'), R.REVERSE_TRAINING_RULES_V1.levels[TRAIN.default]);
  const L = LEVELS.map(id => TRAIN.levels[id]);
  for (let i = 1; i < L.length; i++) {
    assert.ok(L[i].senseMeters > L[i - 1].senseMeters && L[i].reactionSeconds < L[i - 1].reactionSeconds, 'il perçoit plus loin et réagit plus vite');
    assert.ok(L[i].retreatBelow >= L[i - 1].retreatBelow);
  }
  for (const level of L) {
    assert.ok(level.name.length > 0 && level.senseMeters > 0 && level.reactionSeconds >= 0 && level.retreatBelow >= 0 && level.retreatBelow < 1);
    assert.ok(level.plasmaMinMeters > rules.yautja.strikeRange && level.plasmaMinMeters < rules.yautja.plasmaRange);
  }
  assert.ok(TRAIN.strikeShare > 0 && TRAIN.strikeShare <= 1 && TRAIN.plasmaShare > 0 && TRAIN.plasmaShare <= 1);
});

test('I-IA-15 · il joue une partie entière par les entrées d’un joueur, et la partie se rejoue à l’identique', () => {
  for (const id of LEVELS) for (const run of played[id]) assert.ok(run.state.outcome, id + ' : la partie a une issue');
  const again = match('chasseur', 5), first = played.chasseur[SEEDS.indexOf(5)];
  assert.deepEqual(again.state.outcome, first.state.outcome);
  assert.equal(again.state.time, first.state.time);
  assert.deepEqual(again.intents, first.intents);
  assert.deepEqual(again.state.humans.map(h => [h.status, h.x, h.z]), first.state.humans.map(h => [h.status, h.x, h.z]));
  // The inputs are those of a keyboard: a move inside the unit circle, booleans, nothing else.
  const keys = Object.keys({...R.NO_MOVE_INPUT_V1, strike: 0, plasma: 0, trophyHeld: 0, selfDestruct: 0, acceptDuel: 0, thermal: 0}).sort();
  match('ancien', 2, (state, input) => {
    assert.deepEqual(Object.keys(input).sort(), keys);
    assert.ok(Math.hypot(input.moveX, input.moveZ) <= 1 + 1e-9);
  });
  assert.equal(played.ancien[0].state.yautja.health <= rules.yautja.health, true, 'aucune vie en plus');
});

test('I-IA-15 · le code tient à tous les niveaux : aucune faute, jamais un coup sur un humain rendu, désarmé ou à terre', () => {
  for (const id of LEVELS) for (const run of played[id]) assert.notEqual(run.state.outcome.kind, 'faute', id);
  for (const id of LEVELS) match(id, 3, (state, input) => {
    if (!input.strike && !input.plasma) return;
    const a = state.yautja.actor, Y = rules.yautja, range = input.strike ? Y.strikeRange : Y.plasmaRange, cone = input.strike ? Y.strikeArcDot : Y.plasmaConeDot;
    const inCone = state.humans.filter(h => (h.status === 'active' || h.status === 'downed') && far(h, a) <= range
      && (far(h, a) < 0.6 || (Math.sin(a.facing) * (h.x - a.x) + Math.cos(a.facing) * (h.z - a.z)) / far(h, a) >= cone)).sort((p, q) => far(p, a) - far(q, a));
    const first = inCone.find(h => h.disarmedFor <= 0) ?? inCone[0];
    assert.ok(first && first.status === 'active' && first.armed && first.disarmedFor <= 0, id + ' frappe ' + JSON.stringify(first && {status: first.status, armed: first.armed}));
  });
  // A surrendered human right in front of it, alone: it does not strike.
  const state = create(5); step(state, rules.phases.arrivalEnd + 1);
  const [yielded, ...rest] = state.humans;
  rest.forEach(h => place(h, [80, 20])); place(yielded, [30, 70]);
  Object.assign(yielded, {armed: false, disarmedFor: 60, surrendered: true});
  Object.assign(state.yautja.actor, {x: yielded.x, z: yielded.z - 1.5, facing: 0, vx: 0, vz: 0});
  let memory = R.createReverseTrainingV1();
  for (let t = 0; t < 5; t += DT) {
    const decided = R.reverseTrainingDecideV1(state, map, rules, R.reverseTrainingLevelV1('ancien'), memory);
    assert.equal(decided.input.strike || decided.input.plasma, false);
    R.stepReverseHuntV1(state, decided.input, map, rules, T, DT); memory = decided.memory;
  }
  assert.equal(state.outcome, null);
  assert.equal(yielded.status, 'active');
});

test('I-IA-15 · un adversaire pour apprendre : le jeune-sang se bat et tombe, l’ancien gagne le plus souvent', () => {
  assert.ok(wins('jeune-sang') < wins('chasseur') || wins('chasseur') < wins('ancien'), LEVELS.map(id => id + ' ' + wins(id)).join(', '));
  assert.ok(wins('jeune-sang') <= 1, 'le jeune-sang laisse l’équipe gagner : ' + wins('jeune-sang') + ' / ' + SEEDS.length);
  assert.ok(wins('ancien') >= SEEDS.length / 2 && wins('ancien') >= wins('jeune-sang') + 3, 'l’ancien : ' + wins('ancien') + ' / ' + SEEDS.length);
  assert.ok(wins('ancien') < SEEDS.length, 'l’équipe peut battre l’ancien');
  for (const run of played['jeune-sang']) assert.ok((run.intents.lame ?? 0) > 0, 'il vient au contact');
  assert.equal(played['jeune-sang'].some(run => run.intents.plasma || run.intents.repli), false, 'ni plasma ni repli au premier niveau');
  assert.ok(played.chasseur.some(run => run.intents.plasma) && played.ancien.some(run => run.intents.repli) && played.ancien.some(run => run.intents['trophée']));
});

test('I-IA-15 · sans personne à portée de masque il patrouille camouflé entre le mât et les caches ; abattu, seul l’ancien déclenche l’autodestruction', () => {
  const state = create(5); state.humans.forEach(h => place(h, [20, 64]));
  Object.assign(state.yautja.actor, {x: 140, z: 150});
  let memory = R.createReverseTrainingV1();
  const level = R.reverseTrainingLevelV1('chasseur'), start = {x: state.yautja.actor.x, z: state.yautja.actor.z};
  let cloaked = 0, steps = 0;
  for (let t = 0; t < 6; t += DT) {
    if (state.humans.some(h => far(h, state.yautja.actor) <= level.senseMeters)) break;
    memory = R.stepReverseTrainingV1(state, memory, map, rules, T, level, DT); steps++;
    assert.equal(memory.intent, 'patrouille'); if (state.yautja.actor.cloaked) cloaked++;
  }
  assert.ok(steps > 40 && far(state.yautja.actor, start) > 5, 'il marche');
  assert.ok(cloaked > steps * 0.8, 'camouflé');
  for (const [id, expected] of [['chasseur', false], ['ancien', true]]) {
    const down = create(5); step(down, 1);
    down.yautja.health = 0; down.yautja.selfDestruct = {phase: 'offered', timer: 0};
    assert.equal(R.reverseTrainingDecideV1(down, map, rules, R.reverseTrainingLevelV1(id), R.createReverseTrainingV1()).input.selfDestruct, expected, id);
  }
});
