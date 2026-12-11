import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { build } from 'esbuild';

// Invoke the actual campaign root callbacks. Only their React/UI boundaries
// are supplied; reducers, save normalization and the storage guard are real.
const root = fileURLToPath(new URL('../', import.meta.url));
const source = ts.createSourceFile('GameClient.tsx', readFileSync(new URL('../app/game/GameClient.tsx', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = new Set(['beginPlanetarySceneV1', 'checkpointPlanetarySceneV1', 'reportPlanetaryReturnV1', 'transferPlanetaryCampV1']);
const callbacks = new Map();
function visit(node) {
  if (ts.isVariableDeclaration(node) && names.has(node.name.getText(source))) {
    callbacks.set(node.name.getText(source), ts.transpileModule(`(${node.initializer.getText(source)})`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    }).outputText);
  }
  ts.forEachChild(node, visit);
}
visit(source);
assert.equal(callbacks.size, names.size);
const built = await build({ stdin: { resolveDir: root, contents: `
export { defaultSave, writeSaveWithStatus, loadSaveWithStatus } from './app/game/save';
export * from './app/game/systems/planetaryExpeditionV1';
export * from './app/game/systems/planetaryExpeditionV2';
export * from './app/game/systems/planetaryExpeditionV3';
export * from './app/game/systems/planetaryExpeditionV4';
export * from './app/game/systems/planetaryFaunaV3';
export * from './app/game/systems/planetaryCampCargoV1';
export { ecologyV8EnemyForId } from './app/game/ecologyV8';
export { ecologyV8RuntimeProfile } from './app/game/ecologyEncounterV8';
export { DIFFICULTY_BY_ID } from './app/game/data';
export { planetaryDepartureConditionsV1 } from './app/game/systems/planetaryCampaignV1';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-10T22:00:00.000Z', BODY = 'planet-oseris-vi', KEY = 'planetary-root-dispatch-v3';
class MemoryStorage {
  data = new Map();
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
}
function fixture(initial = api.defaultSave(OWNER), allowWrite = true) {
  const storage = new MemoryStorage(), facts = { openings: [], screens: [], messages: [], writes: [], approaches: [] };
  const env = { ...api, saveRef: { current: initial }, screen: 'map', settingsOpen: false, archiveTransferBusy: false,
    archiveRecoveryIssue: null, campaignSaveBusy: false, activeHuntSessionRef: { current: null }, resumableHunt: null,
    spaceTravelFightingV1: false, temporalDecisionOpen: false, planetaryClockRefV1: { current: { elapsedGameMs: 654321 } },
    planetarySceneOpenV1: true, planetaryWriteStateRefV1: { current: { pending: null } },
    // Physical acquisition/travel/approach have their own unchanged integration
    // suite. This host boundary isolates dispatch and durable confirmation.
    planetaryExpeditionAccessV1: (_save, bodyId, approach, time) => {
      facts.approaches.push({ bodyId, approach, time }); return { allowed: true, reason: 'Fixture arrival already authorized' };
    },
    setToast: value => facts.messages.push(value), setScreen: value => facts.screens.push(value),
    setPlanetarySceneOpenV1: value => facts.openings.push(value),
    commitPlanetaryCampaignV1: (key, candidate) => {
      facts.writes.push({ key, candidate });
      if (!allowWrite) return false;
      const written = api.writeSaveWithStatus(candidate, storage, KEY);
      if (!written.persisted || written.failure) return false;
      env.saveRef.current = written.save; return true;
    },
  };
  const mount = name => new Function(...Object.keys(env), `return ${callbacks.get(name)}`)(...Object.values(env));
  return { env, facts, storage, begin: mount('beginPlanetarySceneV1'), checkpoint: mount('checkpointPlanetarySceneV1'),
    report: mount('reportPlanetaryReturnV1'), transfer: mount('transferPlanetaryCampV1') };
}
const options = { regionId: BODY + '-region-1', insertionSiteId: 'landing', allocateCampKit: false };

test('the real campaign departure writes V4 before opening, with the exact active clock and orbital conditions', () => {
  const f = fixture();
  assert.equal(f.begin(BODY, 'low', { fixture: 'approach' }, options), true);
  assert.deepEqual(f.facts.openings, [true]);
  const journal = f.env.saveRef.current.planetaryExpeditionsV1;
  assert.equal(journal.version, 4); assert.equal(journal.active.encounterVersion, 4);
  assert.equal(journal.active.elapsedGameMsAtDeparture, 654321);
  assert.deepEqual(journal.active.surfaceConditionsAtDeparture, api.planetaryDepartureConditionsV1(BODY, 654321));
  assert.ok(journal.active.encountersAtDeparture.length >= 1 && journal.active.encountersAtDeparture.length <= 3);
  assert.equal(api.loadSaveWithStatus(f.storage, KEY).save.planetaryExpeditionsV1.active.runId, journal.active.runId);
  const cargo = api.loadSaveWithStatus(f.storage, KEY).save.planetaryCampCargoV1;
  assert.equal(cargo.active.runId, journal.active.runId);
  assert.deepEqual(cargo.active.carried, { 'wolf-trace-syringe': 0, 'wolf-cleaner': 0 });
});

test('the real root refuses unowned cargo before committing or opening the scene', () => {
  const f = fixture();
  assert.equal(f.begin(BODY, 'low', {}, { ...options, campCargo: { 'wolf-trace-syringe': 1, 'wolf-cleaner': 0 } }), false);
  assert.equal(f.facts.writes.length, 0); assert.deepEqual(f.facts.openings, []);
});

test('the actual root rejects foreign departure fields instead of silently discarding them', () => {
  for (const invalid of [{ ...options, extra: true }, null, []]) {
    const f = fixture();
    assert.equal(f.begin(BODY, 'low', {}, invalid), false);
    assert.equal(f.facts.writes.length, 0); assert.deepEqual(f.facts.openings, []);
  }
});

test('the actual camp callback cannot transfer from an unverified landing position', () => {
  const f = fixture(); assert.equal(f.begin(BODY, 'low', {}, options), true);
  const before = f.env.saveRef.current, count = f.facts.writes.length;
  assert.equal(f.transfer({ runId: before.planetaryExpeditionsV1.active.runId,
    expectedRevision: before.planetaryCampCargoV1.revision, direction: 'withdraw', gearId: 'wolf-cleaner', quantity: 1 }), false);
  assert.equal(f.env.saveRef.current, before); assert.equal(f.facts.writes.length, count);
});

test('an unconfirmed V4 departure never opens the field or replaces the current campaign', () => {
  const before = api.defaultSave(OWNER), f = fixture(before, false);
  assert.equal(f.begin(BODY, 'low', {}, options), false);
  assert.equal(f.env.saveRef.current, before); assert.deepEqual(f.facts.openings, []);
  assert.equal(f.facts.writes[0].candidate.planetaryExpeditionsV1.version, 4);
});

test('a V4 source cannot use an empty checkpoint or a V2-shaped terminal report to erase its contacts', () => {
  const f = fixture(); assert.equal(f.begin(BODY, 'low', {}, options), true);
  const before = f.env.saveRef.current, active = before.planetaryExpeditionsV1.active, writes = f.facts.writes.length;
  assert.equal(f.checkpoint(active.runId, { snapshot: {}, retryCheckpoint: null, elapsed: 0 }), false);
  const level = api.buildPlanetaryExpeditionLevelV4(active);
  assert.equal(f.report(active.runId, { missionId: level.world.missionId, outcome: 'abandoned', elapsedSeconds: 0, completedObjectiveIds: [] }), false);
  assert.equal(f.env.saveRef.current, before); assert.equal(f.facts.writes.length, writes);
  assert.deepEqual(f.facts.openings, [true]); assert.deepEqual(f.facts.screens, []);
});

for (const version of [1, 2, 3]) test(`the actual root still settles an active V${version} through its original reducer`, () => {
  const initial = api.defaultSave(OWNER);
  const started = version === 1 ? api.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'low')
    : (version === 3 ? api.beginPlanetaryExpeditionV3 : api.beginPlanetaryExpeditionV2)(undefined, OWNER,
      { bodyId: BODY, routeId: 'low', ...options });
  assert.equal(started.accepted, true);
  const f = fixture({ ...initial, planetaryExpeditionsV1: started.state });
  const level = version === 1 ? api.buildPlanetaryExpeditionLevelV1(BODY, 'low')
    : (version === 3 ? api.buildPlanetaryExpeditionLevelV3 : api.buildPlanetaryExpeditionLevelV2)(started.state.active);
  let encounter = {};
  if (version === 3) {
    const actor = level.authoredScene.actors[0], profile = api.ecologyV8RuntimeProfile(api.ecologyV8EnemyForId(actor.rosterId));
    const maxHealth = actor.health * api.DIFFICULTY_BY_ID.hunter.enemyHealthMultiplier * profile.healthScale;
    encounter = { planetaryEncounterReportV3: { ...api.planetaryExpeditionIdentityV3(started.state.active), elapsedSeconds: 0,
      actors: [{ actorId: actor.id, rosterId: actor.rosterId, active: false, alive: true, health: maxHealth, maxHealth,
        scanned: false, observedAtSeconds: null }] } };
  }
  assert.equal(f.report(started.state.active.runId, { missionId: level.world.missionId, outcome: 'abandoned', elapsedSeconds: 0,
    completedObjectiveIds: [], ...encounter }), true);
  assert.equal(f.env.saveRef.current.planetaryExpeditionsV1.version, version);
  assert.equal(f.env.saveRef.current.planetaryExpeditionsV1.active, null);
  assert.deepEqual(f.facts.openings, [false]); assert.deepEqual(f.facts.screens, ['map']);
  assert.equal(f.begin(BODY, 'low', {}, options), true, 'the following departure adopts V4 only after the old scene closes');
  assert.equal(f.env.saveRef.current.planetaryExpeditionsV1.version, 4);
});
