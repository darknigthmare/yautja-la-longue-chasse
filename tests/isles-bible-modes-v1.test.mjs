import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleModesV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const RULES = JSON.parse(await readFile('app/game/data/islesBibleModesV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const freeHunt = JSON.parse(await readFile('app/game/data/islesFreeHuntV1.json', 'utf8'));

const GROUP = 'contrat-de-groupe', RACE = 'course-aux-trophees', GAME = 'grand-gibier', SEED = 20261213;
const M = RULES.modes, FAULT = RULES.fault;
const hunters = (count, reputation = 10) => Array.from({length: count}, (_, i) => ({id: 'h' + (i + 1), reputation}));
const ids = count => hunters(count).map(hunter => hunter.id);
/** Applies events and steps in order: a number is seconds of time, an object an event. */
function play(state, ...moves) {
  const notes = [];
  for (const move of moves) {
    const out = typeof move === 'number' ? F.stepIslesBibleModeV1(state, RULES, move, {'hales-pride': 'Hale’s Pride'}) : F.islesBibleModeEventV1(state, RULES, move);
    if (out.state.phase !== state.phase) assert.ok(F.ISLES_BIBLE_MODE_TRANSITIONS_V1[state.phase].includes(out.state.phase));
    state = out.state; notes.push(...out.notes);
  }
  return {state, notes};
}
const kill = (by, target, more = {}) => ({kind: 'kill', by, target, honor: 15, ...more});

test('the data: players and lengths of the Bible; group contracts open at rank 4 and aim at armed humans; known legendaries', () => {
  assert.deepEqual([M[GROUP].players, M[GROUP].minutes], [[2, 4], [15, 25]]);
  assert.deepEqual([M[RACE].players, M[RACE].minutes], [[2, 8], [20, 20]]);
  assert.deepEqual([M[GAME].players, M[GAME].minutes], [[2, 8], [30, 30]]);
  assert.equal(M[GROUP].reputation, 4, 'Bible, réputation : le rang 4 ouvre les contrats de groupe');
  assert.deepEqual([M[RACE].killSteal, M[GROUP].killSteal, M[GAME].killSteal], [true, false, false], 'vol de mise à mort : en Course aux trophées seulement');
  assert.equal(FAULT, freeHunt.honor.fault); assert.equal(M[GAME].reward, freeHunt.legendary.reward);
  const altarMax = Math.max(...freeHunt.contracts.templates.map(contract => contract.reward));
  for (const contract of M[GROUP].contracts) {
    assert.ok(contract.minutes >= 15 && contract.minutes <= 25 && contract.text, contract.id);
    assert.ok(contract.reward > altarMax, contract.id + ' : plus difficile, donc mieux payé qu’un contrat de l’autel');
    for (const objective of contract.objectives) assert.ok(living.people.types[objective.target]?.armed && objective.count > 0 && objective.perPlayer > 0 && objective.text, contract.id);
  }
  for (const id of M[GAME].legendaries) assert.ok(living.legendaries.some(legendary => legendary.id === id), id);
  assert.ok(M[GAME].appearAfterSeconds < M[GAME].minutes[1] * 60 && M[GAME].markPrioritySeconds > 0);
});

test('starting: enough hunters and not too many, each of the rank asked for, nobody twice', () => {
  const can = (mode, players) => F.islesBibleModeCanStartV1(RULES, mode, players).ok;
  assert.deepEqual([1, 2, 4, 5].map(n => can(GROUP, hunters(n))), [false, true, true, false]);
  assert.deepEqual([1, 2, 8, 9].map(n => can(RACE, hunters(n))), [false, true, true, false]);
  assert.deepEqual([1, 2, 8, 9].map(n => can(GAME, hunters(n))), [false, true, true, false]);
  assert.equal(can(GROUP, [...hunters(2), {id: 'jeune', reputation: 3}]), false);
  assert.equal(can(RACE, [...hunters(2), {id: 'jeune', reputation: 1}]), true);
  assert.equal(can(RACE, [...hunters(2), {id: 'h1', reputation: 5}]), false);
  for (const refusal of [F.islesBibleModeCanStartV1(RULES, GROUP, hunters(1)), F.islesBibleModeCanStartV1(RULES, GROUP, hunters(3, 2))]) assert.ok(refusal.reason.startsWith('Contrat de groupe'));
  assert.equal(F.islesBibleModeCanStartV1(RULES, GAME, hunters(3)).reason, '');
});

test('Contrat de groupe: objectives grow with the group; kills of all count together; done in time pays everyone', () => {
  const contract = M[GROUP].contracts.find(item => item.id === 'groupe-cartel'), objective = contract.objectives[0];
  const two = F.createIslesBibleModeV1(RULES, GROUP, ids(2), SEED, {contract: contract.id});
  const four = F.createIslesBibleModeV1(RULES, GROUP, ids(4), SEED, {contract: contract.id});
  assert.deepEqual([two.phase, two.limitSeconds, two.contract.need, four.contract.need], ['running', contract.minutes * 60, [objective.count], [objective.count + 2 * objective.perPlayer]]);
  // The contract drawn from the seed is always the same, and one of the list.
  const drawn = F.createIslesBibleModeV1(RULES, GROUP, ids(2), SEED).contract.id;
  assert.equal(F.createIslesBibleModeV1(RULES, GROUP, ids(3), SEED).contract.id, drawn);
  assert.ok(M[GROUP].contracts.some(item => item.id === drawn));
  const frozen = JSON.stringify(two);
  const kills = Array.from({length: objective.count}, (_, i) => kill(i % 2 ? 'h1' : 'h2', 'cartel'));
  const done = play(two, 5 * 60, kill('h1', 'braconnier'), ...kills);
  assert.equal(JSON.stringify(two), frozen, 'l’état donné ne change pas');
  const minutesLeft = contract.minutes - 5, time = Math.min(M[GROUP].timeBonus.max, minutesLeft * M[GROUP].timeBonus.perMinuteLeft), clean = Math.round(contract.reward * M[GROUP].cleanBonus);
  assert.deepEqual([done.state.phase, done.state.outcome.reason, done.state.outcome.winners], ['ended', 'contract-done', ['h1', 'h2']]);
  assert.deepEqual(done.state.outcome.honor, {h1: contract.reward + time + clean, h2: contract.reward + time + clean});
  assert.deepEqual(done.notes.map(note => note.kind), ['objective', 'ended']);
  // After the end nothing changes.
  assert.equal(play(done.state, kill('h1', 'cartel'), 60, {kind: 'fault', player: 'h1'}).state, done.state);
  // A fault costs the one who made it, and the clean bonus to all.
  const dirty = play(two, {kind: 'fault', player: 'h2'}, ...kills, 0).state.outcome.honor;
  const fullTime = Math.min(M[GROUP].timeBonus.max, contract.minutes * M[GROUP].timeBonus.perMinuteLeft);
  assert.deepEqual(dirty, {h1: contract.reward + fullTime, h2: contract.reward + fullTime + FAULT});
  // A condition: seen kills do not count for an « unseen » objective.
  const argos = F.createIslesBibleModeV1(RULES, GROUP, ids(2), SEED, {contract: 'groupe-argos'});
  assert.deepEqual(play(argos, kill('h1', 'argos', {seen: true}), kill('h1', 'argos'), kill('h2', 'argos', {seen: false}), kill('h2', 'militaire')).state.contract.done, [1, 1]);
});

test('Contrat de groupe: lost when the time is over, when the group falls too often, or when too few hunters stay', () => {
  const start = F.createIslesBibleModeV1(RULES, GROUP, ids(3), SEED, {contract: 'groupe-braconniers'});
  const late = play(start, kill('h1', 'braconnier', {blade: true}), {kind: 'fault', player: 'h3'}, start.limitSeconds - 1, 5);
  assert.deepEqual([late.state.phase, late.state.seconds, late.state.outcome.reason, late.state.outcome.winners], ['ended', start.limitSeconds, 'contract-time', []]);
  assert.deepEqual(late.state.outcome.honor, {h1: 0, h2: 0, h3: FAULT}, 'rien n’est payé, la faute reste');
  const allowed = M[GROUP].downsPerPlayer * 3, down = {kind: 'down', player: 'h1'};
  assert.equal(play(start, ...Array(allowed).fill(down)).state.phase, 'running');
  assert.equal(play(start, ...Array(allowed + 1).fill(down)).state.outcome.reason, 'contract-downs');
  assert.equal(play(start, {kind: 'leave', player: 'h1'}).state.phase, 'running', 'deux chasseurs suffisent');
  const left = play(start, {kind: 'leave', player: 'h1'}, {kind: 'leave', player: 'h2'});
  assert.deepEqual([left.state.outcome.reason, left.state.outcome.winners], ['abandoned', []]);
  // The one who left takes nothing when the others finish.
  const need = start.contract.need[0], rest = play(start, {kind: 'leave', player: 'h3'}, kill('h3', 'braconnier', {blade: true}), ...Array(need).fill(kill('h1', 'braconnier', {blade: true})));
  assert.deepEqual([rest.state.outcome.winners, rest.state.outcome.honor.h3], [['h1', 'h2'], 0]);
});

test('Course aux trophées: only trophies brought back count; the kill goes to who gives the blow; a fallen hunter loses what he carries', () => {
  const start = F.createIslesBibleModeV1(RULES, RACE, ids(3), SEED);
  assert.equal(start.limitSeconds, 20 * 60);
  const game = play(start,
    kill('h1', 'cartel', {honor: 30}), kill('h1', 'jaguar', {honor: 20}), 60, {kind: 'deliver', by: 'h1'},
    // h2 marked the prey; h3 gives the blow: in this mode the trophy is h3's.
    {kind: 'mark', by: 'h2'}, kill('h3', 'argos', {honor: 30}), 60, {kind: 'deliver', by: 'h3'},
    kill('h2', 'lion', {honor: 500}), {kind: 'down', player: 'h2'}, {kind: 'deliver', by: 'h2'},
    kill('h1', 'cartel', {honor: 400}), {kind: 'deliver', by: 'h2'});
  assert.deepEqual(F.islesBibleModeStandingsV1(RULES, game.state), [
    {id: 'h1', score: 50, trophies: 2, carried: 1, left: false}, {id: 'h3', score: 30, trophies: 1, carried: 0, left: false}, {id: 'h2', score: 0, trophies: 0, carried: 0, left: false}]);
  assert.equal(game.state.phase, 'running');
  const over = play(game.state, 20 * 60);
  assert.deepEqual([over.state.outcome.reason, over.state.outcome.winners, over.state.outcome.honor], ['race-over', ['h1'], {h1: 50, h2: 0, h3: 30}], 'le trophée encore porté ne compte pas');
  // A fault costs honour and can cost the race.
  const fault = play(start, kill('h1', 'cartel', {honor: 100}), {kind: 'deliver', by: 'h1'}, {kind: 'fault', player: 'h1'}, kill('h2', 'cartel', {honor: 30}), {kind: 'deliver', by: 'h2'}, 20 * 60);
  assert.deepEqual([fault.state.outcome.winners, fault.state.outcome.honor.h1], [['h2'], 100 + FAULT]);
  // Equal honour: the most trophies, then the first to bring his last one; a true tie is shared.
  const tie = (...moves) => play(start, ...moves, 20 * 60).state.outcome.winners;
  assert.deepEqual(tie(kill('h1', 'a', {honor: 40}), {kind: 'deliver', by: 'h1'}, kill('h2', 'a', {honor: 20}), kill('h2', 'b', {honor: 20}), {kind: 'deliver', by: 'h2'}), ['h2']);
  assert.deepEqual(tie(kill('h1', 'a', {honor: 40}), kill('h2', 'a', {honor: 40}), 10, {kind: 'deliver', by: 'h2'}, 10, {kind: 'deliver', by: 'h1'}), ['h2']);
  assert.deepEqual(tie(kill('h1', 'a', {honor: 40}), kill('h2', 'a', {honor: 40}), 10, {kind: 'deliver', by: 'h2'}, {kind: 'deliver', by: 'h1'}), ['h1', 'h2']);
  // Nothing brought back: nobody wins. Too few hunters left: the race is counted at once.
  assert.deepEqual([play(start, kill('h1', 'a'), 20 * 60).state.outcome.reason, play(start, 20 * 60).state.outcome.winners], ['race-nobody', []]);
  const alone = play(start, kill('h3', 'a', {honor: 40}), {kind: 'deliver', by: 'h3'}, {kind: 'leave', player: 'h1'}, {kind: 'leave', player: 'h2'});
  assert.deepEqual([alone.state.phase, alone.state.outcome.winners], ['ended', ['h3']]);
  // Events of strangers and of those who left change nothing.
  assert.equal(play(start, kill('inconnu', 'a'), {kind: 'deliver', by: 'inconnu'}).state, start);
});

test('Grand gibier: the legendary appears after its delay; the first clean kill wins; a stolen kill goes to the first marker', () => {
  const start = F.createIslesBibleModeV1(RULES, GAME, ids(3), SEED, {legendary: 'hales-pride'}), APPEAR = M[GAME].appearAfterSeconds, PRIORITY = M[GAME].markPrioritySeconds;
  assert.deepEqual([start.limitSeconds, start.legendary.appeared], [30 * 60, false]);
  // The draw: always the same for a seed, one of the list, among those available.
  const drawn = seed => F.createIslesBibleModeV1(RULES, GAME, ids(2), seed).legendary.id;
  assert.equal(drawn(SEED), drawn(SEED)); assert.ok(new Set(Array.from({length: 40}, (_, i) => drawn(i))).size > 1);
  for (let i = 0; i < 40; i++) assert.ok(M[GAME].legendaries.includes(drawn(i)));
  assert.equal(F.createIslesBibleModeV1(RULES, GAME, ids(2), SEED, {available: ['roi-des-glaces']}).legendary.id, 'roi-des-glaces');
  const early = play(start, APPEAR - 1, {kind: 'mark', by: 'h1'}, kill('h1', 'lion', {legendary: 'hales-pride'}));
  assert.deepEqual([early.state.phase, early.state.legendary.markedBy, early.notes.length], ['running', null, 0], 'avant son apparition, rien');
  const out = play(start, APPEAR);
  assert.deepEqual(out.notes, [{kind: 'appeared', legendary: 'hales-pride', text: 'Un légendaire est sur l’île : Hale’s Pride.'}]);
  // A clean kill: no fault, nobody else's fresh mark.
  const clean = play(out.state, kill('h2', 'hyene'), {kind: 'mark', by: 'h2'}, 30, kill('h2', 'lion', {legendary: 'hales-pride', honor: 500}));
  assert.deepEqual([clean.state.outcome.reason, clean.state.outcome.winners, clean.state.outcome.honor], ['clean-kill', ['h2'], {h1: 0, h2: M[GAME].reward, h3: 0}]);
  // Stolen while the first marker holds his priority: the prey goes to the marker, the thief takes a fault.
  const theft = play(out.state, {kind: 'mark', by: 'h1'}, {kind: 'mark', by: 'h3'}, PRIORITY - 1, kill('h3', 'lion', {legendary: 'hales-pride'}));
  assert.deepEqual([theft.state.legendary.markedBy, theft.state.outcome.reason, theft.state.outcome.winners, theft.state.outcome.honor], ['h1', 'theft', ['h1'], {h1: M[GAME].reward, h2: 0, h3: FAULT}]);
  // The priority lapses: after it anyone may kill cleanly, and mark anew.
  const lapsed = play(out.state, {kind: 'mark', by: 'h1'}, PRIORITY, {kind: 'mark', by: 'h3'}, kill('h3', 'lion', {legendary: 'hales-pride'}));
  assert.deepEqual([lapsed.state.legendary.markedBy, lapsed.state.outcome.reason, lapsed.state.outcome.winners], ['h3', 'clean-kill', ['h3']]);
  assert.deepEqual(play(out.state, {kind: 'mark', by: 'h1'}, {kind: 'leave', player: 'h1'}, kill('h3', 'lion', {legendary: 'hales-pride'})).state.outcome.winners, ['h3'], 'le marqueur parti n’a plus de priorité');
  // A hunter who committed a fault cannot win: the legendary dies and nobody wins.
  const unclean = play(out.state, {kind: 'fault', player: 'h2'}, kill('h2', 'lion', {legendary: 'hales-pride'}));
  assert.deepEqual([unclean.state.outcome.reason, unclean.state.outcome.winners, unclean.state.outcome.honor.h2], ['unclean', [], FAULT]);
  // Another prey, or another legendary, does not end the game; the time does, without a winner.
  const gone = play(out.state, kill('h1', 'lion'), kill('h1', 'ours-brun', {legendary: 'vieille-griffe'}), 30 * 60);
  assert.deepEqual([gone.state.seconds, gone.state.outcome.reason, gone.state.outcome.winners], [30 * 60, 'gone', []]);
  assert.deepEqual(play(out.state, {kind: 'leave', player: 'h1'}, {kind: 'leave', player: 'h2'}).state.outcome.reason, 'abandoned');
});
