import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: ['islesSaveV1', 'islesBibleSaveV1', 'islesHunterBadBloodStatusV1', 'islesHunterTravelV1', 'islesSeasonsV1', 'islesGrayhavenCampaignV1']
  .map(name => `export * from "./app/game/isles/${name}";`).join('\n'), resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const V = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const badBlood = JSON.parse(await readFile('app/game/data/islesHunterBadBloodStatusV1.json', 'utf8'));
const seasons = JSON.parse(await readFile('app/game/data/islesSeasonsV1.json', 'utf8'));
const NOW = Date.UTC(2026, 11, 13);
/** A profile as written before the Bible's systems. */
const OLD = {version: 1, readyWeapon: 'plasma', honor: 420, reputationPenalty: 1, faults: 2, worldSeconds: 900, trophies: [], lairs: ['verdant-chutes'], fragments: [], codex: [],
  bountiesClaimed: [], legendariesTaken: ['balafre'], trialBestSeconds: null, trialMedals: [], missions: {'I-MP-01': 'done'}, contracts: {day: 3, accepted: [], done: [], progress: {}}};
const memory = () => { const data = new Map(); return {getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); }}; };

test('an old profile reads as before and is written back without the sub-document', () => {
  const migrated = V.migrateIslesProfileV1(OLD);
  assert.equal('bibleV1' in migrated, false);
  assert.deepEqual(migrated, V.migrateIslesProfileV1(JSON.parse(JSON.stringify(migrated))));
  assert.equal(migrated.honor, OLD.honor);
  assert.deepEqual(migrated.legendariesTaken, OLD.legendariesTaken);
  assert.equal('bibleV1' in V.migrateIslesProfileV1({...OLD, bibleV1: {}}), false, 'un sous-document vide ne s’écrit pas');
  assert.equal('bibleV1' in V.defaultIslesProfileV1(), false);
});

test('every part of the sub-document survives a save and a load', () => {
  const fault = V.recordIslesHunterFaultV1(V.createIslesHunterBadBloodV1(), badBlood, {kind: Object.keys(badBlood.faults)[0], atSeconds: 50, place: 'Verdant', witnesses: 2});
  const season = V.islesSeasonProgressAtV1(null, seasons, NOW).progress;
  const travel = {phase: 'landed', untilSeconds: 300, pad: {x: 10, z: 20}, to: null, readyAtSeconds: 450};
  const grayhaven = {...V.createIslesGrayhavenV1(), done: {'I-GH-01': 'done'}, routes: {'I-GH-01': 'egout'}, flags: ['benedict-met'], items: [{id: 'carte', label: 'Carte de Benedict', kind: 'map'}], traces: [3, 7]};
  const bibleV1 = {season: {...season, honor: 120, done: ['c1'], opened: true}, cosmetics: ['cape-cendre'], badBlood: fault.state, reputation: {best: 4, special: []},
    trophyRoom: {placed: {'wall-1': 't1'}}, travel, scenes: {done: ['I-SC-08'], flags: ['hale-dead'], missionsDone: ['I-MP-01']},
    annexes: {done: {'I-AN-01': {kept: true, choice: 'spare'}}, triggers: {'I-AN-02': 2}, flags: ['ortiz-honored']},
    tribunal: {status: 'summoned', day: 4, seconds: 0, line: 0, severity: 2, verdict: null}, grayhaven: V.islesGrayhavenToSaveV1(grayhaven),
    contamination: {gauge: 0.4, waterDay: 2}, cordonDone: ['gh-relais'], bountyClaims: {'prime-1': 2}, honored: ['ortiz'], survivor: {xp: 300, matches: 5, escapes: 2}};
  const store = memory();
  assert.equal(V.saveIslesProfileV1(store, {...V.migrateIslesProfileV1(OLD), bibleV1}), true);
  const {profile, warning} = V.loadIslesProfileV1(store);
  assert.equal(warning, null);
  // A ship on the ground is never kept across sessions: only its cooldown is.
  assert.deepEqual(profile.bibleV1, JSON.parse(JSON.stringify({...bibleV1, travel: {...V.createIslesHunterTravelV1(), readyAtSeconds: 450}})));
  assert.deepEqual(V.migrateIslesProfileV1(profile), profile, 'idempotent');
  const back = V.islesGrayhavenFromSaveV1(profile.bibleV1.grayhaven);
  assert.equal(back.phase, 'idle');
  assert.deepEqual(back.traces, [3, 7]);
  assert.equal(V.islesContaminationFromSaveV1(profile.bibleV1.contamination).gauge, 0.4);
  assert.equal(V.islesContaminationFromSaveV1(undefined).gauge, 0);
});

test('a mission of Grayhaven under way is not kept, a judgement is opened again, a closed campaign stays closed', () => {
  assert.equal(V.islesGrayhavenToSaveV1({...V.createIslesGrayhavenV1(), phase: 'active'}).phase, 'idle');
  assert.equal(V.islesGrayhavenToSaveV1({...V.createIslesGrayhavenV1(), phase: 'failed'}).phase, 'idle');
  const judged = V.islesGrayhavenFromSaveV1({...V.normalizeIslesGrayhavenSaveV1(null), phase: 'judgement'});
  assert.equal(judged.phase, 'judgement');
  assert.ok(judged.judgement);
  assert.equal(V.islesGrayhavenFromSaveV1({...V.normalizeIslesGrayhavenSaveV1(null), phase: 'closed', sentence: 'keep'}).sentence, 'keep');
});

test('damaged parts fall back to fresh states and never throw; the rest of the profile is kept', () => {
  const junk = [null, 7, 'x', [], {season: 4, badBlood: 'no', reputation: [], trophyRoom: 3, travel: {phase: 'orbit'}, scenes: 'a', annexes: 9, tribunal: {status: 'riot'},
    grayhaven: {phase: 'active', done: {a: 'maybe'}, traces: ['x', -1, 1e9], items: [{id: 1}]}, contamination: {gauge: NaN, waterDay: -4}, cordonDone: [1, 'x'.repeat(90)],
    bountyClaims: {a: -1, b: 'z'}, honored: [null], survivor: {xp: -3}}];
  for (const bibleV1 of junk) {
    const profile = V.migrateIslesProfileV1({...OLD, bibleV1});
    assert.equal(profile.honor, OLD.honor);
    assert.equal('bibleV1' in profile, false, JSON.stringify(bibleV1));
  }
  const partly = V.migrateIslesProfileV1({...OLD, bibleV1: {contamination: {gauge: 7, waterDay: 1.5}, travel: {phase: 'orbit'}, cordonDone: ['ok', 'ok', 3]}});
  assert.deepEqual(partly.bibleV1, {contamination: {gauge: 1, waterDay: null}, cordonDone: ['ok']});
});

test('the Bible suite sub-document (bibleSuiteV1) survives a save and a load, stays opaque, and junk is dropped', () => {
  const bibleSuiteV1 = {v: 1, rewards: {materials: {bone: 2, leather: 1, components: 3, fragments: 0}, lairs: {}}, flags: ['nihon-open'], unknownFuture: {a: 1}};
  const store = memory();
  assert.equal(V.saveIslesProfileV1(store, {...V.migrateIslesProfileV1(OLD), bibleSuiteV1}), true);
  const {profile} = V.loadIslesProfileV1(store);
  assert.deepEqual(profile.bibleSuiteV1, bibleSuiteV1, 'passed through untouched (the host normalizes it)');
  assert.deepEqual(V.migrateIslesProfileV1(profile), profile, 'idempotent');
  assert.equal('bibleSuiteV1' in V.migrateIslesProfileV1(OLD), false, 'older profiles have no field');
  for (const junk of [null, 7, 'x', [1, 2]]) assert.equal('bibleSuiteV1' in V.migrateIslesProfileV1({...OLD, bibleSuiteV1: junk}), false, JSON.stringify(junk));
});
