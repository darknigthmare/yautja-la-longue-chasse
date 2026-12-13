import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, contents: `
export * from './app/game/systems/planetaryExpeditionV3';
export * from './app/game/systems/planetaryFaunaV3';
export * from './app/game/systems/planetarySceneCheckpointV3';
export * from './app/game/systems/planetaryExpeditionV2';
export * from './app/game/systems/planetaryExpeditionV1';
export * from './app/game/systems/planetaryRegionsV2';
export * from './app/game/systems/planetaryDestinationsV1';
export { planetarySceneCheckpointEnvelopeValidV1 } from './app/game/systems/planetarySceneCheckpointV1';
export { huntCustomLevelBindingV1,validateHuntCustomLevelV1 } from './app/game/systems/huntCustomLevelV1';
export { activeHuntSnapshotChecksum } from './app/game/systems/activeHuntSave';
export { DIFFICULTY_BY_ID } from './app/game/data';
export { ecologyV8EnemyForId } from './app/game/ecologyV8';
export { ecologyV8RuntimeProfile } from './app/game/ecologyEncounterV8';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-10T20:00:00.000Z';
const worlds = m.PLANETARY_DESTINATIONS_V1.filter(x => x.access === 'survey-expedition');
const BODY = worlds[0].bodyId;
const clone = x => JSON.parse(JSON.stringify(x));
function begin(previous, { bodyId = BODY, index = 1, routeId = 'low', ...extra } = {}, departure = {}) {
  const r = m.beginPlanetaryExpeditionV3(previous, OWNER, { bodyId, regionId: `${bodyId}-region-${index}`, routeId, ...extra }, departure);
  assert.equal(r.accepted, true, r.message);
  assert.deepEqual(m.normalizePlanetaryExpeditionsV3(clone(r.state), OWNER), r.state);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV3(previous, r.state, OWNER), true, 'actual begin passes writer guard');
  return r.state;
}
function reportFor(state, { ratio, scanned, observedAtSeconds, elapsedSeconds = 120, active = true, difficulty = 'hunter' } = {}) {
  const a = state.active, level = m.buildPlanetaryExpeditionLevelV3(a), actor = level.authoredScene.actors[0];
  const profile = m.ecologyV8RuntimeProfile(m.ecologyV8EnemyForId(actor.rosterId));
  const scale = m.DIFFICULTY_BY_ID[difficulty] ?? Object.values(m.DIFFICULTY_BY_ID).find(d => d.enemyHealthMultiplier === 1);
  const maxHealth = actor.health * scale.enemyHealthMultiplier * profile.healthScale;
  const starting = a.encountersAtDeparture[0];
  const health = maxHealth * (ratio ?? starting.healthRatio);
  const observed = scanned ?? starting.observed;
  return { ...m.planetaryExpeditionIdentityV3(a), elapsedSeconds,
    actors: [{ actorId: actor.id, rosterId: actor.rosterId, active, alive: health > 0, health, maxHealth,
      scanned: observed, observedAtSeconds: observedAtSeconds ?? (observed && !starting.observed ? 20 : null) }] };
}
function resultFor(state, { outcome = 'success', completed, ...options } = {}) {
  const level = m.buildPlanetaryExpeditionLevelV3(state.active), scene = level.authoredScene;
  const report = reportFor(state, options);
  return { missionId: level.world.missionId, outcome, elapsedSeconds: report.elapsedSeconds,
    completedObjectiveIds: completed ?? [...scene.objectives.map(o => o.id), ...(outcome === 'success' ? [scene.extractionObjectiveId] : [])],
    planetaryEncounterReportV3: report, honorEarned: 999999, creditsEarned: 999999, trophyClaims: ['invented'] };
}
function settle(state, options) {
  const result = resultFor(state, options), r = m.settlePlanetaryExpeditionV3(state, OWNER, state.active.runId, result);
  assert.equal(r.accepted, true, r.message);
  assert.deepEqual(m.normalizePlanetaryExpeditionsV3(clone(r.state), OWNER), r.state);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV3(state, r.state, OWNER), true, 'actual return receipt passes writer guard');
  return r.state;
}
const fauna = (state, bodyId = BODY, index = 1) => state.bodies[bodyId].regions[`${bodyId}-region-${index}`].fauna;
const rejected = (state, result) => assert.equal(m.settlePlanetaryExpeditionV3(state, OWNER, state.active.runId, result).accepted, false);

test('120 persistent individuals across 240 valid layouts use precisely two existing species, with no mandatory fauna objective', () => {
  const individuals = new Set(), species = new Set(); let count = 0;
  for (const world of worlds) {
    let previous;
    for (const region of m.planetaryRegionsV2(world.bodyId)) {
      let expected;
      for (const routeId of ['low', 'high']) {
        const state = begin(previous, { bodyId: world.bodyId, index: region.index, routeId });
        const level = m.buildPlanetaryExpeditionLevelV3(state.active), actor = level.authoredScene.actors[0];
        assert.deepEqual(m.validateHuntCustomLevelV1(level), [], level.id);
        assert.equal(level.authoredScene.actors.length, 1);
        assert.equal(level.authoredScene.objectives.some(o => o.targetActorIds.length || o.action === 'defeat'), false);
        assert.equal(actor.y, level.world.floorY); assert.ok(actor.x > 2400);
        assert.ok(actor.enabledAfter.endsWith(region.kind === 'interior' ? '-entry' : '-camp'));
        assert.equal(actor.planetaryFaunaV3.healthRatio, 1);
        const geometry = [actor.id, actor.rosterId, actor.x, actor.y, actor.width, actor.height, actor.patrol];
        if (expected) assert.deepEqual(geometry, expected, 'same local individual and support on both routes'); else expected = geometry;
        if (region.kind === 'interior') {
          const roof = level.world.platforms.find(p => p.id.endsWith('-roof'));
          assert.ok(actor.y - actor.height > roof.y + roof.height);
        }
        individuals.add(actor.id); species.add(actor.rosterId); count++;
        previous = settle(state);
      }
    }
  }
  assert.equal(individuals.size, 120); assert.equal(count, 240);
  assert.deepEqual([...species].sort(), ['common--interplanetary-scavenger', 'common--spore-tick']);
});

test('closed V1/V2 migrate knowledge and kits without retrospective fauna; active scenes are strictly refused', () => {
  const v1 = m.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'low');
  assert.equal(v1.accepted, true); assert.equal(m.normalizePlanetaryExpeditionsV3(v1.state, OWNER), null);
  const v2 = m.beginPlanetaryExpeditionV2(undefined, OWNER, { bodyId: BODY, regionId: `${BODY}-region-1`, routeId: 'low' });
  assert.equal(v2.accepted, true); assert.equal(m.normalizePlanetaryExpeditionsV3(v2.state, OWNER), null);
  const level = m.buildPlanetaryExpeditionLevelV2(v2.state.active);
  const closed = m.settlePlanetaryExpeditionV2(v2.state, OWNER, v2.state.active.runId, { missionId: level.world.missionId,
    outcome: 'success', elapsedSeconds: 120, completedObjectiveIds: [...level.authoredScene.objectives.map(o => o.id), level.authoredScene.extractionObjectiveId] });
  assert.equal(closed.accepted, true);
  const migrated = m.normalizePlanetaryExpeditionsV3(closed.state, OWNER);
  assert.equal(migrated.version, 3); assert.equal(migrated.lastReturn, null);
  assert.deepEqual(migrated.settledRunIds, closed.state.settledRunIds);
  assert.deepEqual(m.planetaryLogisticsV3(migrated, BODY), m.planetaryLogisticsV2(closed.state, BODY));
  assert.deepEqual(fauna(migrated), m.initialPlanetaryFaunaV3(BODY, `${BODY}-region-1`));
  const next = begin(closed.state);
  assert.ok(next.active.runId.startsWith('px3-'));
  assert.equal(m.normalizePlanetaryExpeditionsV2(next, OWNER), null);
});

test('observation requires a living nearby body and true LOS; pure predicate does not replace native scan proof', () => {
  const player = { x: 0, y: 0, width: 72, height: 116, health: 100 };
  const actor = { x: 150, y: 41, width: 90, height: 75, health: 40, alive: true, active: true };
  assert.equal(m.planetaryFaunaCanObserveV3(player, actor, true), true);
  assert.equal(m.planetaryFaunaCanObserveV3(player, actor, false), false);
  for (const change of [{ alive: false, health: 0 }, { active: false }, { x: 500 }, { y: 400 }, { x: NaN }])
    assert.equal(m.planetaryFaunaCanObserveV3(player, { ...actor, ...change }, true), false);
  const state = begin(undefined, {}, { elapsedGameMsAtDeparture: 60000 });
  const closed = settle(state, { scanned: true, ratio: .75, observedAtSeconds: 21.125, outcome: 'abandoned' });
  assert.equal(fauna(closed).observed, true); assert.equal(fauna(closed).firstObservedGameMs, 81125);
  const revisit = begin(closed, { routeId: 'high' });
  assert.equal(revisit.active.encountersAtDeparture[0].observed, true);
  assert.equal(m.buildPlanetaryExpeditionLevelV3(revisit.active).authoredScene.actors[0].planetaryFaunaV3.observed, true);
});

test('remaining health persists across returns and difficulty scales; zero never resurrects and death does not block extraction', () => {
  let state = begin(undefined);
  let closed = settle(state, { ratio: .3141592653589793, outcome: 'abandoned' });
  assert.ok(Math.abs(fauna(closed).healthRatio - .3141592653589793) < 1e-15);
  state = begin(closed, { routeId: 'high' });
  rejected(state, resultFor(state, { ratio: .5 }));
  const difficulty = Object.keys(m.DIFFICULTY_BY_ID).at(-1);
  closed = settle(state, { ratio: 0, difficulty });
  assert.equal(fauna(closed).healthRatio, 0); assert.equal(fauna(closed).observed, false);
  state = begin(closed);
  assert.equal(m.buildPlanetaryExpeditionLevelV3(state.active).authoredScene.actors[0].planetaryFaunaV3.healthRatio, 0);
  rejected(state, resultFor(state, { ratio: .000001 }));
  closed = settle(state, { ratio: 0 });
  assert.equal(closed.bodies[BODY].claimedCacheRegionIds.length, 1, 'fauna gives no additional cache');
  assert.equal(fauna(closed).healthRatio, 0);
  assert.equal('honorEarned' in closed || 'creditsEarned' in closed || 'trophyClaims' in closed, false);
});

test('float tolerance never heals and an inherited observation never fabricates a fresh timestamp', () => {
  const first = settle(begin(undefined), { ratio: .123456789012345, scanned: true, observedAtSeconds: 30.25 });
  const state = begin(first);
  const returned = settle(state, { ratio: fauna(first).healthRatio + 2e-16, scanned: true });
  assert.equal(fauna(returned).healthRatio, fauna(first).healthRatio);
  assert.equal(fauna(returned).firstObservedGameMs, fauna(first).firstObservedGameMs);
  assert.equal(returned.lastReturn.planetaryEncounterReportV3.actors[0].observedAtSeconds, null);
});

test('reports reject foreign identity, absent or duplicated fauna, forged observation time and malformed native state', () => {
  const state = begin(undefined), good = resultFor(state);
  for (const edit of [
    r => { delete r.planetaryEncounterReportV3; },
    r => { r.planetaryEncounterReportV3.runId += '-foreign'; },
    r => { r.planetaryEncounterReportV3.regionId += '-foreign'; },
    r => { r.planetaryEncounterReportV3.actors[0].actorId += '-foreign'; },
    r => { r.planetaryEncounterReportV3.actors[0].rosterId = 'invented'; },
    r => { r.planetaryEncounterReportV3.actors.push(r.planetaryEncounterReportV3.actors[0]); },
    r => { r.planetaryEncounterReportV3.actors = []; },
    r => { r.planetaryEncounterReportV3.actors[0].health = -1; },
    r => { r.planetaryEncounterReportV3.actors[0].maxHealth = 9999; },
    r => { r.planetaryEncounterReportV3.actors[0].alive = false; },
    r => { r.planetaryEncounterReportV3.actors[0].scanned = true; },
    r => { r.planetaryEncounterReportV3.actors[0].observedAtSeconds = 121; },
    r => { r.planetaryEncounterReportV3.actors[0].scanned = true; r.planetaryEncounterReportV3.actors[0].observedAtSeconds = 0; },
    r => { r.planetaryEncounterReportV3.elapsedSeconds = 119; },
  ]) { const candidate = clone(good); edit(candidate); rejected(state, candidate); }
  let invoked = false;
  const accessor = { ...good }; Object.defineProperty(accessor, 'planetaryEncounterReportV3', { get() { invoked = true; return good.planetaryEncounterReportV3; } });
  rejected(state, accessor); assert.equal(invoked, false);
  for (const raw of [null, [], '{}', { version: 9 }, { ...state, lastReturn: {} }]) assert.equal(m.normalizePlanetaryExpeditionsV3(raw, OWNER), null);
});

test('exact terminal receipt gates writer, rejects replay and cannot mint idle knowledge, kits or health', () => {
  const state = begin(undefined), closed = settle(state, { ratio: .5, scanned: true });
  rejected({ ...state, active: { ...state.active, runId: state.active.runId + 'x' } }, resultFor(state));
  assert.equal(m.settlePlanetaryExpeditionV3(closed, OWNER, state.active.runId, resultFor(state)).accepted, false);
  for (const edit of [
    s => { s.bodies[BODY].regions[`${BODY}-region-1`].fauna.healthRatio = 1; },
    s => { s.bodies[BODY].regions[`${BODY}-region-1`].fauna.firstObservedGameMs += 1; },
    s => { s.bodies[BODY].claimedCacheRegionIds.push(`${BODY}-region-2`); },
    s => { s.lastReturn.elapsedSeconds -= 1; },
    s => { s.lastReturn = null; },
  ]) { const forged = clone(closed); edit(forged); assert.equal(m.isPlanetaryExpeditionsSuccessorV3(state, forged, OWNER), false); }
  const idle = clone(closed); idle.bodies[BODY].regions[`${BODY}-region-1`].fauna.healthRatio = .25;
  assert.equal(m.isPlanetaryExpeditionsSuccessorV3(closed, idle, OWNER), false, 'unreceipted idle damage is also refused');
});

test('camp kits retain the V2 bound and an abandoned optional encounter cannot award material', () => {
  let closed = settle(begin(undefined));
  const state = begin(closed, { allocateCampKit: true });
  assert.equal(m.planetaryLogisticsV3(state, BODY).reserved, 1);
  closed = settle(state, { outcome: 'failed', ratio: .4, scanned: true });
  assert.equal(closed.bodies[BODY].regions[`${BODY}-region-1`].campEstablished, true);
  assert.deepEqual(m.planetaryLogisticsV3(closed, BODY), { earned: 1, established: 1, reserved: 0, available: 0, capacity: 3 });
  const revisit = begin(closed, { insertionSiteId: 'camp' });
  const level = m.buildPlanetaryExpeditionLevelV3(revisit.active);
  assert.deepEqual(m.validateHuntCustomLevelV1(level), []);
  assert.ok(level.world.extraction.x < level.world.spawn.x);
  assert.equal(level.restrictions?.observationOnly, undefined);
});

test('V3 envelope does not bypass the complete native decoder at the campaign write boundary', () => {
  const state = begin(undefined), level = m.buildPlanetaryExpeditionLevelV3(state.active), actor = level.authoredScene.actors[0];
  const report = reportFor(state, { elapsedSeconds: 20 }), r = report.actors[0];
  const profile = m.ecologyV8RuntimeProfile(m.ecologyV8EnemyForId(actor.rosterId));
  const done = level.authoredScene.objectives.slice(0, 2), hold = done[1].sites[0];
  const runtime = { completedSiteIds: done.flatMap(o => o.sites.map(s => s.id)), heldSeconds: { [hold.id]: hold.holdSeconds }, lastMessage: null };
  const point = { customLevelV1: m.huntCustomLevelBindingV1(level), elapsed: 20, phase: 'target',
    completedObjectives: done.map(o => o.id), player: { health: 100 }, bossMechanics: { missionId: level.world.missionId },
    boss: { active: false, alive: false, health: 0 }, trophyCarried: false, trophyClaim: null, trophyQuality: null, dropShip: null,
    enemies: [{ id: actor.id, authoredActorIdV1: actor.id, authoredRosterIdV1: actor.rosterId, archetype: actor.rosterId,
      kind: profile.kind, boss: false, active: true, alive: true, scanned: false, x: actor.x - actor.width / 2, y: actor.y - actor.height,
      width: actor.width, height: actor.height, health: r.health, maxHealth: r.maxHealth, damage: actor.damage * profile.damageScale,
      moveSpeed: actor.moveSpeed * profile.speedScale, factionId: `authored:${level.authoredScene.missionKey}`,
      patrolLeft: actor.patrol.minX - actor.width / 2, patrolRight: actor.patrol.maxX - actor.width / 2 }] };
  const base = { version: 1, nextCheckpointIndex: 0, checksum: m.activeHuntSnapshotChecksum(JSON.stringify(point)), checkpoint: point };
  const snapshot = m.stampPlanetarySceneCheckpointV3(base, m.planetaryExpeditionIdentityV3(state.active), level, runtime);
  assert.ok(snapshot, 'fixture satisfies only the domain envelope');
  assert.equal(m.planetarySceneCheckpointEnvelopeValidV1(snapshot, state.active, level), false);
  assert.equal(m.checkpointPlanetaryExpeditionV3(state, OWNER, state.active.runId, { snapshot, retryCheckpoint: null, elapsed: 20 }).accepted, false,
    'missing native arsenal/physics/AI cannot enter the actual journal');
  assert.equal(base.checkpoint.planetarySceneV3, undefined, 'stamp never mutates original snapshot');
});
