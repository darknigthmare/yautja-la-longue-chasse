import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url), loaded = { exports: {} };
const bundle = await build({ stdin: { contents: `
  export * as api from './app/game/systems/badBloodNativeV3';
  export * as justice from './app/game/systems/justice';
  export * as active from './app/game/systems/activeHuntSave';
  export * as hardcore from './app/game/systems/hardcoreV155';
  export * as saves from './app/game/save';
  export {default as LifeMemory} from './app/game/LifeMemoryV2';
  export {default as JusticePanel} from './app/game/JusticePanel';
  export {default as NativeHost} from './app/game/BadBloodNativeHuntV3';
  export {default as HardcorePanel} from './app/game/HardcoreChroniclePanelV155';
`, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, write: false, format: 'cjs', platform: 'node',
  packages: 'external', jsx: 'automatic', logLevel: 'silent', plugins: [{ name: 'css-classes-only', setup(builder) {
    builder.onLoad({ filter: /\.module\.css$/ }, () => ({ contents: 'export default new Proxy({}, {get:(_, key)=>String(key)})', loader: 'js' }));
  } }] });
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const { api, justice, active, hardcore, saves, LifeMemory, JusticePanel, NativeHost, HardcorePanel } = loaded.exports;
const OWNER = '2026-12-09T19:00:00.000Z';
function adult() {
  const save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: 'blooded', acquiredRankIdV166: 'blooded', honor: 5000 };
  return save;
}
const state = s => s.badBloodNativeV3;
const run = s => state(s).active;
const copy = v => JSON.parse(JSON.stringify(v));
const raw = (s, command) => api.actBadBloodNativeV3(s, { ...command, expectedRevision: state(s)?.revision ?? 0 });
function order(s, command) {
  const before = JSON.stringify(s), r = raw(s, command);
  assert.equal(r.ok, true, r.message);
  assert.equal(JSON.stringify(s), before, 'immutable campaign state');
  assert.equal(api.inspectBadBloodNativeV3(state(r.save), OWNER).status, 'valid');
  assert.equal(api.nativePredationJusticeConsistentV3(r.save), true);
  assert.equal(api.badBloodNativeSuccessorV3(s, r.save), true);
  return r.save;
}
function snapshot(r, { health = r.maxHealth, elapsed = 1, assault = !!r.assault, killed = !!r.murder,
  playerHealth = 100, extracted = false, x = 160 } = {}) {
  // Persistence contract fixture. The separate native canvas tests exercise
  // collision, damage and complete native checkpoint serialization.
  const checkpoint = { customLevelV1: r.levelBinding, elapsed, phase: extracted ? 'finished' : killed ? 'extraction' : 'hunt',
    badBloodNativeV3: { runId: r.runId, targetId: r.targetId, consent: assault, assault, killed, extracted },
    boss: { id: 'mission-boss', health, maxHealth: r.maxHealth, alive: health > 0, active: true },
    player: { health: playerHealth, maxHealth: 100, x, y: 508, width: 72, height: 116 } };
  return { snapshot: { version: 1, nextCheckpointIndex: 0,
    checksum: active.activeHuntSnapshotChecksum(JSON.stringify(checkpoint)), checkpoint }, retryCheckpoint: null, elapsed };
}
function hit(s, before, after, elapsed, options = {}) {
  const r = run(s), strike = { targetId: r.targetId, enemyId: 'mission-boss', attacker: 'player',
    healthBefore: before, healthAfter: after, maxHealth: r.maxHealth, elapsed, consent: true };
  return order(s, { type: 'strike', runId: r.runId, strike,
    persistence: snapshot(r, { health: after, elapsed, assault: true, killed: after === 0, ...options }) });
}
function finish(s, { health = run(s).murder ? 0 : run(s).maxHealth, elapsed = 10,
  playerHealth = 100, extracted = true, at } = {}) {
  const r = run(s), world = api.createBadBloodNativeHuntV3(r.targetId).level.world;
  const persistence = snapshot(r, { health, elapsed, playerHealth, extracted, x: extracted ? world.extraction.x - 36 : 160 });
  return order(s, { type: 'finish', runId: r.runId, persistence, ...(at === undefined ? {} : { at }),
    result: { outcome: playerHealth === 0 ? 'failed' : extracted ? 'success' : 'abandoned',
      elapsedSeconds: elapsed, extracted, targetHealth: health, playerHealth } });
}

test('four original adults have real custom levels, individual recipes and no ordinary campaign rewards', () => {
  assert.equal(api.NATIVE_PREDATION_TARGETS_V3.length, 4);
  const looks = new Set(), bindings = new Set();
  for (const target of api.NATIVE_PREDATION_TARGETS_V3) {
    const h = api.createBadBloodNativeHuntV3(target.id);
    assert.deepEqual(h.errors, [], `${target.id}: ${h.errors.join(', ')}`);
    assert.equal(h.level.authoredScene, undefined, 'normal native checkpoints remain available');
    assert.equal(h.level.world.width >= 3920, true);
    assert.equal(h.level.world.covers.some(c => c.solid), true);
    assert.equal(h.level.world.climbables.length > 0, true);
    assert.deepEqual(h.mission.baseRewards, { honor: 0, clanMarks: 0 });
    assert.deepEqual(h.mission.honorRules, []); assert.deepEqual(h.mission.enemyWaves, []);
    assert.equal(h.mission.objectives.every(o => o.honorBonus === 0), true);
    assert.equal(h.mission.boss.phases.length, 1, 'no fabricated duel or self-destruct phase');
    assert.equal(h.mission.targetName, target.name);
    assert.equal(api.createBadBloodNativeHuntV3(target.id), h, 'stable identity for native runtime');
    looks.add(JSON.stringify(api.nativePredationAppearanceV3(target.id))); bindings.add(h.level.id);
  }
  assert.equal(looks.size, 4); assert.equal(bindings.size, 4);
  assert.equal(api.createBadBloodNativeHuntV3('film-hero'), null);
});

test('departure creates no crime; a physically verified peaceful return stays replayable', () => {
  const base = adult(); let s = order(base, { type: 'start', targetId: 'NBP-01' });
  assert.deepEqual(s.justice, base.justice); assert.equal(s.profile.honor, base.profile.honor);
  s = order(s, { type: 'checkpoint', runId: run(s).runId, persistence: snapshot(run(s)) });
  const stale = copy(s);
  s = finish(s);
  assert.equal(raw(s, { type: 'checkpoint', runId: run(s).runId, persistence: snapshot(run(s)) }).ok, false);
  s = order(s, { type: 'settle', runId: run(s).runId });
  assert.equal(state(s).peacefulReturns, 1); assert.equal(state(s).records.length, 0);
  assert.equal(api.getBadBloodNativeViewV3(s).targets[0].available, true);
  assert.deepEqual(s.missionProgress, base.missionProgress); assert.deepEqual(s.trophies, base.trophies);
  assert.equal(api.badBloodNativeSuccessorV3(s, stale), false, 'an earlier state cannot replace the return');
});

test('the first landed hit commits one identified offence and 120 honour, then a lethal hit escalates without duplicate assault', () => {
  const base = adult(); let s = order(base, { type: 'start', targetId: 'NBP-02' });
  const max = run(s).maxHealth;
  s = hit(s, max, max - 10, 2);
  assert.equal(s.profile.honor, base.profile.honor - 120);
  assert.equal(s.justice.declaration, 'bad-blood'); assert.equal(s.justice.incidents.length, 1);
  assert.equal(s.justice.incidents[0].kind, 'yautja-premeditated-assault');
  assert.equal(s.justice.evidence[0].kind, 'victim-mask-record');
  assert.equal(s.justice.evidence[0].transmittedTo.includes('homeworld'), true);
  const once = copy(s);
  // Intermediate native hits need no second offence but cannot heal the body.
  s = order(s, { type: 'checkpoint', runId: run(s).runId, persistence: snapshot(run(s), { health: max - 50, elapsed: 3 }) });
  s = hit(s, 22, 0, 4);
  assert.equal(s.profile.honor, base.profile.honor - 500);
  assert.equal(s.justice.incidents.length, 1); assert.equal(s.justice.incidents[0].kind, 'yautja-murder');
  assert.equal(s.profile.acquiredRankIdV166, 'blooded');
  assert.equal(raw(s, { type: 'strike', runId: run(s).runId, strike: run(s).murder, persistence: run(s).persistence }).ok, false);
  assert.equal(api.badBloodNativeSuccessorV3(s, once), false);
  s = finish(s, { health: 0 }); s = order(s, { type: 'settle', runId: run(s).runId });
  assert.equal(state(s).records[0].murder.healthAfter, 0); assert.equal(state(s).active, null);
  assert.equal(api.getBadBloodNativeViewV3(s).targets[1].outcome, 'killed');
  assert.equal(raw(s, { type: 'start', targetId: 'NBP-02' }).ok, false);
  for (const field of ['inventory', 'trophies', 'statistics', 'missionProgress', 'codex']) assert.deepEqual(s[field], base[field], field);
});

test('a single lethal hit applies both consequences; retreat and failure preserve the individual victim', () => {
  for (const playerHealth of [100, 0]) {
    let s = order(adult(), { type: 'start', targetId: 'NBP-03' });
    s = hit(s, run(s).maxHealth, 0, 1);
    assert.equal(s.profile.honor, 4500); assert.deepEqual(run(s).assault, run(s).murder);
    s = finish(s, { health: 0, playerHealth, extracted: false });
    s = order(s, { type: 'settle', runId: run(s).runId });
    assert.equal(state(s).records[0].result.outcome, playerHealth === 0 ? 'failed' : 'abandoned');
    assert.equal(state(s).records[0].murder.healthAfter, 0);
  }
  let s = order(adult(), { type: 'start', targetId: 'NBP-04' });
  s = hit(s, run(s).maxHealth, run(s).maxHealth - 5, 1);
  s = finish(s, { health: run(s).maxHealth - 5, extracted: false });
  s = order(s, { type: 'settle', runId: run(s).runId });
  assert.equal(api.getBadBloodNativeViewV3(s).targets[3].outcome, 'survived');
  assert.equal(raw(s, { type: 'start', targetId: 'NBP-04' }).ok, false);
});

test('ownership, checksum, consent, real enemy identity, clock and physical extraction are enforced', () => {
  let s = order(adult(), { type: 'start', targetId: 'NBP-01' });
  const r = run(s), validHit = { targetId: r.targetId, enemyId: 'mission-boss', attacker: 'player',
    healthBefore: r.maxHealth, healthAfter: r.maxHealth - 10, maxHealth: r.maxHealth, elapsed: 2, consent: true };
  const p = snapshot(r, { health: validHit.healthAfter, elapsed: 2, assault: true });
  for (const change of [{ consent: false }, { attacker: 'hound' }, { enemyId: 'unique-story-npc' }, { healthBefore: r.maxHealth + 1 }, { healthAfter: r.maxHealth }, { targetId: 'NBP-04' }])
    assert.equal(raw(s, { type: 'strike', runId: r.runId, strike: { ...validHit, ...change }, persistence: p }).ok, false);
  assert.equal(raw(s, { type: 'strike', runId: 'foreign-run', strike: validHit, persistence: p }).ok, false);
  const tampered = copy(p); tampered.snapshot.checkpoint.boss.health = 0;
  assert.equal(raw(s, { type: 'strike', runId: r.runId, strike: validHit, persistence: tampered }).ok, false);
  assert.equal(raw(s, { type: 'checkpoint', runId: r.runId, persistence: p }).ok, false, 'checkpoint alone cannot create a crime');
  const farExit = snapshot(r, { elapsed: 3, extracted: true });
  assert.equal(raw(s, { type: 'finish', runId: r.runId, persistence: farExit,
    result: { outcome: 'success', elapsedSeconds: 3, extracted: true, targetHealth: r.maxHealth, playerHealth: 100 } }).ok, false);
  s = order(s, { type: 'strike', runId: r.runId, strike: validHit, persistence: p });
  assert.equal(raw(s, { type: 'checkpoint', runId: r.runId, persistence: snapshot(run(s), { health: r.maxHealth, elapsed: 4 }) }).ok, false);
  assert.equal(raw(s, { type: 'checkpoint', runId: r.runId, persistence: snapshot(run(s), { health: validHit.healthAfter, elapsed: 1 }) }).ok, false);
  const foreign = copy(state(s)); foreign.ownerCreatedAt = 'foreign';
  assert.equal(api.inspectBadBloodNativeV3(foreign, OWNER).status, 'invalid-save');
  assert.equal(api.inspectBadBloodNativeV3({ version: 4 }, OWNER).status, 'future-version');
  assert.equal(api.inspectBadBloodNativeV3(null, OWNER).status, 'absent');
  assert.equal(api.inspectBadBloodNativeV3(JSON.parse(JSON.stringify(state(s))), OWNER).status, 'valid');
});

test('closed careers, custody and competing activities prevent autonomous departure or further strikes', () => {
  for (const change of [s => s.lifePathsV1 = { retirement: {} }, s => s.hardcoreV155 = { death: {} },
    s => s.blackGodV162 = { sacrifice: {} }, s => s.reserveHuntV1 = { active: {} },
    s => s.spaceRoutesV159 = { trip: {} }, s => s.apprenticeMentorshipV2 = { active: {} },
    s => s.badBloodPredationV2 = { active: {} }, s => s.companionResidence = { members: [{ deployment: {} }] }]) {
    const s = adult(); change(s);
    assert.equal(raw(s, { type: 'start', targetId: 'NBP-01' }).ok, false);
  }
  const s = order(adult(), { type: 'start', targetId: 'NBP-01' });
  const foreignActivity = { ...s, reserveHuntV1: { active: {} } };
  assert.equal(raw(foreignActivity, { type: 'checkpoint', runId: run(s).runId, persistence: snapshot(run(s)) }).ok, false);
  for (const status of ['active', 'terminal']) {
    const capturing = { ...adult(), reserveCaptureExpeditionV2: { status } };
    assert.equal(raw(capturing, { type: 'start', targetId: 'NBP-01' }).ok, false, `${status} capture still owns the hunter`);
    assert.equal(api.getBadBloodNativeViewV3(capturing).targets.some(target => target.available), false);
    const concurrent = { ...s, reserveCaptureExpeditionV2: { status } };
    assert.equal(raw(concurrent, { type: 'checkpoint', runId: run(s).runId, persistence: snapshot(run(s)) }).ok, false);
  }
  const settledCapture = { ...adult(), reserveCaptureExpeditionV2: { status: 'settled' } };
  assert.equal(api.getBadBloodNativeViewV3(settledCapture).targets[0].available, true);
  assert.equal(run(order(settledCapture, { type: 'start', targetId: 'NBP-01' })).targetId, 'NBP-01', 'a settled capture no longer owns the scene');
  const closed = { ...s, lifePathsV1: { retirement: {} } };
  assert.equal(raw(closed, { type: 'checkpoint', runId: run(s).runId, persistence: snapshot(run(s)) }).ok, false);
  const young = adult(); young.profile.rankId = 'young-blood'; young.profile.acquiredRankIdV166 = 'young-blood';
  assert.equal(raw(young, { type: 'start', targetId: 'NBP-01' }).ok, false);
});

test('eight V2 and native dossiers survive normalization; lawful violence creates no new offence', () => {
  let j = justice.defaultJusticeProgress();
  for (const id of justice.JUSTICE_PREDATION_CASES_V2) j = justice.recordYautjaPredationV2(j, { caseId: id, context: 'unprovoked-ambush', result: 'killed' });
  const restored = justice.normalizeJusticeProgress(JSON.parse(JSON.stringify(j)));
  assert.equal(restored.incidents.length, 8); assert.equal(restored.evidence.length, 8); assert.equal(restored.warrants.length, 8);
  for (const id of justice.JUSTICE_PREDATION_CASES_V2) assert.equal(restored.warrants.some(w => w.incidentId === id), true);
  for (const context of ['recognized-duel', 'self-defense', 'enforcer-mandate', 'declared-clan-war'])
    assert.deepEqual(justice.recordYautjaPredationV2(j, { caseId: 'predation-native01', context, result: 'killed' }), j);
});

test('life memory and judicial UI retain a named native victim even before the terminal report is settled', () => {
  let s = order(adult(), { type: 'start', targetId: 'NBP-04' });
  s = hit(s, run(s).maxHealth, 0, 1);
  const before = JSON.stringify(s);
  const memory = renderToStaticMarkup(React.createElement(LifeMemory, { save: s }));
  assert.match(memory, /Keshra-Tal/); assert.match(memory, /mort consignée/);
  const tribunal = renderToStaticMarkup(React.createElement(JusticePanel, { progress: s.justice, onProgress: () => false, onClose: () => {} }));
  assert.match(tribunal, /Keshra-Tal/); assert.match(tribunal, /Dernier signal du biomasque/);
  assert.equal(JSON.stringify(s), before);
});

test('native host presents each adult, asks for attack consent before mounting, and keeps terminal reports out of the canvas', () => {
  let commands = 0;
  const render = save => renderToStaticMarkup(React.createElement(NativeHost, { save, onCommand: () => { commands++; return true; } }));
  const base = adult(), roster = render(base);
  assert.match(roster, /data-native-predation="roster"/);
  for (const target of api.NATIVE_PREDATION_TARGETS_V3) assert.equal(roster.includes(target.name), true);
  let s = order(base, { type: 'start', targetId: 'NBP-01' });
  const before = JSON.stringify(s), consent = render(s);
  assert.match(consent, /data-native-predation="consent"/);
  assert.match(consent, /Traverser sans autoriser la première frappe/);
  assert.match(consent, /j’autorise une attaque délibérée/);
  assert.doesNotMatch(consent, /data-native-predation="hunt"/);
  assert.equal(JSON.stringify(s), before);
  s = finish(s);
  const debrief = render(s);
  assert.match(debrief, /data-native-predation="debrief"/);
  assert.match(debrief, /Tu n’as pas agressé ce chasseur/);
  assert.doesNotMatch(debrief, /data-native-predation="hunt"/);
  assert.equal(commands, 0, 'rendering does not commit an action or mount the completed native scene');
});

test('a verified Hardcore death archives the encounter and closes the activity atomically, retaining both people’s actual fate', () => {
  const at = '2026-12-09T20:01:00.000Z';
  for (const [index, target] of api.NATIVE_PREDATION_TARGETS_V3.entries()) {
    const base = adult(); base.hardcoreV155 = hardcore.createHardcoreStateV155(OWNER);
    let s = order(base, { type: 'start', targetId: target.id });
    if (index > 0) s = hit(s, run(s).maxHealth, index === 3 ? 0 : run(s).maxHealth - 5, 1);
    const before = copy(s), r = run(s), health = r.murder ? 0 : r.assault?.healthAfter ?? r.maxHealth;
    const persistence = snapshot(r, { health, playerHealth: 0, elapsed: 10 });
    const command = { type: 'finish', runId: r.runId, persistence,
      result: { outcome: 'failed', elapsedSeconds: 10, extracted: false, targetHealth: health, playerHealth: 0 } };
    assert.equal(raw(s, command).ok, false, 'a real stable wall-clock timestamp is required for Hardcore');
    assert.equal(raw(s, { ...command, at: 'not-a-date' }).ok, false);
    s = order(s, { ...command, at });
    assert.equal(state(s).active, null, 'no dead player remains locked inside a running activity');
    assert.equal(state(s).records.length, 1);
    assert.equal(state(s).records[0].hunterDiedAt, at);
    assert.equal(state(s).records[0].result.playerHealth, 0);
    assert.equal(state(s).lastCommand.at, at);
    assert.equal(hardcore.hardcoreStatusV155(s), 'death-pending');
    assert.deepEqual(s.hardcoreV155.death, { missionId: api.nativePredationDeathPlaceV3(target.id), diedAt: at, closedAt: null });
    assert.equal(s.hardcoreV155.death.missionId.includes('volcano'), false);
    assert.deepEqual(s.justice, before.justice); assert.equal(s.profile.honor, before.profile.honor);
    assert.deepEqual(s.missionProgress, base.missionProgress); assert.deepEqual(s.trophies, base.trophies);
    assert.deepEqual(s.statistics, base.statistics);
    const imported = saves.parseSaveImport(saves.exportSave(s));
    assert.equal(imported.failure, null); assert.equal(imported.save.hardcoreV155.death.diedAt, at);
    assert.equal(state(imported.save).records[0].hunterDiedAt, at);
    const erased = copy(s); erased.hardcoreV155.death = null;
    assert.equal(api.badBloodNativeSuccessorV3(s, erased), false);
    assert.equal(saves.parseSaveImport(JSON.stringify(erased)).save, null);
    assert.equal(raw(s, { type: 'start', targetId: target.id }).ok, false);
    const display = renderToStaticMarkup(React.createElement(HardcorePanel, { save: s, busy: false, onClose: () => ({ ok: false, message: '' }), onMainMenu() {} }));
    assert.equal(display.includes(target.name), true); assert.equal(display.includes(target.place), true);
    if (index === 0) { assert.equal(api.getBadBloodNativeViewV3(s).targets[0].outcome, 'unharmed'); assert.match(display, /personne non agressée/); }
  }
});

test('native activity rejects an unrelated death write; other hunts retain their Hardcore death path once the activity is settled', () => {
  const at = '2026-12-09T20:01:00.000Z';
  const base = adult(); base.hardcoreV155 = hardcore.createHardcoreStateV155(OWNER);
  let s = order(base, { type: 'start', targetId: 'NBP-01' });
  const death = hardcore.recordHardcoreDeathV155(s, 'jungle-vey', at);
  assert.equal(death.ok, true);
  assert.equal(api.badBloodNativeSuccessorV3(s, { ...s, hardcoreV155: death.hardcore }), false);
  s = finish(s); s = order(s, { type: 'settle', runId: run(s).runId });
  assert.equal(api.badBloodNativeSuccessorV3(s, { ...s, hardcoreV155: death.hardcore }), true);
  assert.match(hardcore.hardcoreDeathPlaceLabelV155('jungle-vey'), /chasse/);
  assert.match(hardcore.hardcoreDeathPlaceLabelV155('black-god-trial'), /épreuve du Black God/);
});
