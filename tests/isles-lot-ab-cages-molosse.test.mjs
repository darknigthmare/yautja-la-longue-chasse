// Lot AB · « Les cages » (I-AN-01) et l'abattoir (I-IL-SW-01) : tuer le légendaire ou la proie que demande la mission
// principale en cours ne fait plus manquer l'objectif « Aucun animal tué par vous » (décision de l'utilisateur :
// exclure le Molosse). Doc : docs/campagne/ISLES_LOT_AB_COMBATS_RESTANTS_20261216.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesStoryAnnexesV2";
export * from "./app/game/isles/islesMissionsV1";
export {islesBibleWorldEventsV1, createIslesBibleRuntimeV1} from "./app/game/isles/islesBibleRuntimeV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const ANNEXES = json('app/game/data/islesStoryAnnexesV2.json');
const MISSIONS = F.islesMissionsWithSignatureV1(F.islesMissionsMergeV1(json('app/game/data/islesMissionsV1.json'), json('app/game/data/islesMissionsIlesV1.json')),
  json('app/game/data/islesLegendaryMindV1.json').islands);
const OPEN = {reputation: 10, missionsDone: {}};

/** I-AN-01 started and at its second step (the guards), the objective still held. */
function cagesUnderWay() {
  let state = F.createIslesStoryAnnexesStateV2();
  const feed = events => { state = F.stepIslesStoryAnnexesV2(ANNEXES, state, OPEN, events, 1).state; };
  feed([{type: 'at', anchor: 'an01-camp', meters: 10}]);
  for (let i = 0; i < 5; i++) feed([{type: 'interact', tag: 'cage'}]);
  assert.equal(state.active['I-AN-01'].step, 1);
  return state;
}
const lostOf = events => F.stepIslesStoryAnnexesV2(ANNEXES, cagesUnderWay(), OPEN, events, 1).events.filter(event => event.annex === 'I-AN-01' && event.type === 'objectiveLost');

test('la donnée de « Les cages » exclut de son objectif la bête que demande une mission en cours', () => {
  const annex = ANNEXES.annexes.find(item => item.id === 'I-AN-01');
  assert.equal(annex.title, 'Les cages');
  assert.deepEqual(annex.objective.ignore, [{type: 'killed', missionTarget: true}]);
});

test('un animal tué par le chasseur fait toujours manquer l\'objectif ; la cible de la mission principale, non', () => {
  assert.equal(lostOf([{type: 'killed', kind: 'animal', by: 'hunter', weapon: 'plasma', armed: false}]).length, 1);
  assert.equal(lostOf([{type: 'killed', kind: 'animal', by: 'hunter', weapon: 'blade', armed: false, missionTarget: true}]).length, 0);
  // Les deux dans le même pas : l'animal ordinaire compte encore.
  assert.equal(lostOf([{type: 'killed', kind: 'animal', by: 'hunter', missionTarget: true}, {type: 'killed', kind: 'animal', by: 'hunter'}]).length, 1);
});

test('une annexe sans `ignore` garde son comportement', () => {
  const others = ANNEXES.annexes.filter(item => item.id !== 'I-AN-01');
  assert.ok(others.every(item => item.objective.ignore === undefined));
});

test('I-IL-SW-01 : seul Le Molosse est la bête voulue, et seulement à l\'étape légendaire', () => {
  const mission = MISSIONS.list.find(item => item.id === 'I-IL-SW-01');
  const legendaryStep = mission.steps.findIndex(step => step.kind === 'legendary');
  const at = step => ({...F.createIslesMissionStateV1(), id: mission.id, step});
  const molosse = {species: 'chien', legendary: 'molosse-de-l-abattoir', island: 'steelwater'};
  assert.equal(F.islesMissionWantsBeastV1(MISSIONS, at(legendaryStep), molosse), true);
  assert.equal(F.islesMissionWantsBeastV1(MISSIONS, at(legendaryStep), {species: 'chien', island: 'steelwater'}), false);
  assert.equal(F.islesMissionWantsBeastV1(MISSIONS, at(legendaryStep), {...molosse, legendary: 'cendre'}), false);
  assert.equal(F.islesMissionWantsBeastV1(MISSIONS, at(0), molosse), false);
  assert.equal(F.islesMissionWantsBeastV1(MISSIONS, F.createIslesMissionStateV1(), molosse), false);
});

test('une étape `prey` : la bête de l\'espèce, sur l\'île de la mission, est voulue ; ailleurs, non', () => {
  const mission = MISSIONS.list.find(item => item.steps.some(step => step.kind === 'prey'));
  assert.ok(mission, 'une mission a une étape prey');
  const index = mission.steps.findIndex(step => step.kind === 'prey'), species = mission.steps[index].species;
  const state = {...F.createIslesMissionStateV1(), id: mission.id, step: index};
  assert.equal(F.islesMissionWantsBeastV1(MISSIONS, state, {species, island: mission.island}), true);
  assert.equal(F.islesMissionWantsBeastV1(MISSIONS, state, {species, island: 'nulle-part'}), false);
  assert.equal(F.islesMissionWantsBeastV1(MISSIONS, state, {species: 'autre', island: mission.island}), false);
});

test('le runtime de la Bible porte `missionTarget` sur l\'événement `killed` de la bête voulue, et seulement elle', () => {
  const rt = F.createIslesBibleRuntimeV1();
  const input = kills => ({dt: 1, nowMs: Date.parse('2026-12-16T12:00:00Z'), worldSeconds: 0, day: 0, hour: 23, hunter: {x: 0, z: 0}, zoneAt: () => null,
    inside: null, island: 'steelwater', night: true, weather: 'clair', reputation: 10, faults: 0, missionsDone: {}, alert: 0, kills});
  const kill = {id: 'leg:molosse-de-l-abattoir', kind: 'animal', type: 'chien', x: 5, z: 5, blade: true, armed: false, honor: 0, label: 'Le Molosse',
    fault: false, seen: false, legendary: 'molosse-de-l-abattoir'};
  const killed = list => F.islesBibleWorldEventsV1(rt, input(list)).events.filter(event => event.type === 'killed');
  assert.equal(killed([{...kill, missionTarget: true}])[0].missionTarget, true);
  assert.equal(killed([kill])[0].missionTarget, undefined);
});
