import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, contents: `
export * from './app/game/systems/planetaryExpeditionV4';
export * from './app/game/systems/planetaryFaunaV4';
export * from './app/game/systems/planetarySceneCheckpointV4';
export * from './app/game/systems/planetaryExpeditionV3';
export * from './app/game/systems/planetaryFaunaV3';
export * from './app/game/systems/planetarySceneCheckpointV3';
export * from './app/game/systems/planetaryExpeditionV2';
export * from './app/game/systems/planetaryExpeditionV1';
export * from './app/game/systems/planetaryRegionsV2';
export * from './app/game/systems/planetaryDestinationsV1';
export { huntCustomLevelBindingV1,validateHuntCustomLevelV1 } from './app/game/systems/huntCustomLevelV1';
export { activeHuntSnapshotChecksum } from './app/game/systems/activeHuntSave';
export { DIFFICULTY_BY_ID } from './app/game/data';
export { ecologyV8EnemyForId } from './app/game/ecologyV8';
export { ecologyV8RuntimeProfile } from './app/game/ecologyEncounterV8';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-11T15:40:00.000Z', BODY = 'planet-nivalis-c', REGION = BODY + '-region-1';
const worlds = m.PLANETARY_DESTINATIONS_V1.filter(world => world.access === 'survey-expedition');
const clone = value => JSON.parse(JSON.stringify(value));
const contacts = (state, bodyId = BODY, index = 1) => state.bodies[bodyId].regions[`${bodyId}-region-${index}`].contacts;
function begin(previous, { bodyId = BODY, index = 1, routeId = 'low', ...extra } = {}, departure = {}) {
  const change = m.beginPlanetaryExpeditionV4(previous, OWNER, { bodyId, regionId: `${bodyId}-region-${index}`, routeId, ...extra }, departure);
  assert.equal(change.accepted, true, change.message);
  assert.deepEqual(m.normalizePlanetaryExpeditionsV4(clone(change.state), OWNER), change.state);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV4(previous, change.state, OWNER), true);
  return change.state;
}
function reportFor(state, { actors = [], elapsedSeconds = 120, difficulty = 'hunter', active = true } = {}) {
  const a = state.active, version = a.encounterVersion;
  const level = m[`buildPlanetaryExpeditionLevelV${version}`](a);
  return { ...m[`planetaryExpeditionIdentityV${version}`](a), elapsedSeconds,
    actors: level.authoredScene.actors.map((actor, index) => {
      const options = actors[index] ?? {}, start = a.encountersAtDeparture[index];
      const profile = m.ecologyV8RuntimeProfile(m.ecologyV8EnemyForId(actor.rosterId));
      const scale = m.DIFFICULTY_BY_ID[options.difficulty ?? difficulty];
      assert.ok(scale);
      const maxHealth = actor.health * scale.enemyHealthMultiplier * profile.healthScale;
      const health = maxHealth * (options.ratio ?? start.healthRatio), scanned = options.scanned ?? start.observed;
      return { actorId: actor.id, rosterId: actor.rosterId, active: options.active ?? active, alive: health > 0, health, maxHealth,
        scanned, observedAtSeconds: options.observedAtSeconds === undefined ? scanned && !start.observed ? 20 : null : options.observedAtSeconds };
    }) };
}
function resultFor(state, { outcome = 'success', completed, ...options } = {}) {
  const version = state.active.encounterVersion, level = m[`buildPlanetaryExpeditionLevelV${version}`](state.active);
  const report = reportFor(state, options), scene = level.authoredScene;
  return { missionId: level.world.missionId, outcome, elapsedSeconds: report.elapsedSeconds,
    completedObjectiveIds: completed ?? [...scene.objectives.map(objective => objective.id), ...(outcome === 'success' ? [scene.extractionObjectiveId] : [])],
    [`planetaryEncounterReportV${version}`]: report, honorEarned: 999999, creditsEarned: 999999, trophyClaims: ['invented'] };
}
function settle(state, options) {
  const change = m.settlePlanetaryExpeditionV4(state, OWNER, state.active.runId, resultFor(state, options));
  assert.equal(change.accepted, true, change.message);
  assert.deepEqual(m.normalizePlanetaryExpeditionsV4(clone(change.state), OWNER), change.state);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV4(state, change.state, OWNER), true);
  return change.state;
}
const rejected = (state, result) => assert.equal(m.settlePlanetaryExpeditionV4(state, OWNER, state.active.runId, result).accepted, false);

test('130 fixed individuals across 240 layouts preserve all 120 V3 bodies and place ten optional additions at exactly eight sites', () => {
  const individuals = new Set(), rosters = new Set(), addedSites = new Set(); let layouts = 0;
  assert.equal(m.PLANETARY_FAUNA_SITES_V4.length, 8);
  for (const world of worlds) {
    let previous;
    for (const region of m.planetaryRegionsV2(world.bodyId)) {
      let geometry;
      for (const routeId of ['low', 'high']) {
        const state = begin(previous, { bodyId: world.bodyId, index: region.index, routeId });
        const level = m.buildPlanetaryExpeditionLevelV4(state.active), definitions = m.planetaryFaunaEncountersV4(world.bodyId, region.id);
        assert.deepEqual(m.validateHuntCustomLevelV1(level), [], level.id);
        assert.ok(level.authoredScene.actors.length >= 1 && level.authoredScene.actors.length <= 3);
        assert.equal(level.authoredScene.actors.length, definitions.length);
        assert.equal(level.authoredScene.objectives.some(objective => objective.targetActorIds.length || objective.action === 'defeat'), false);
        const legacy = m.planetaryFaunaEncounterV3(world.bodyId, region.id);
        for (const [key, value] of Object.entries(legacy)) assert.deepEqual(definitions[0][key], value, `legacy ${region.id}/${key}`);
        const oldLevel = m.buildPlanetaryExpeditionLevelV3({ ...state.active, encounterVersion: 3,
          encountersAtDeparture: [state.active.encountersAtDeparture[0]] });
        for (const key of ['id', 'rosterId', 'x', 'y', 'width', 'height', 'patrol', 'health', 'damage', 'moveSpeed', 'sprite'])
          assert.deepEqual(level.authoredScene.actors[0][key], oldLevel.authoredScene.actors[0][key], key);
        const bodies = level.authoredScene.actors.map(actor => [actor.id, actor.rosterId, actor.x, actor.y, actor.width, actor.height, actor.patrol]);
        if (geometry) assert.deepEqual(bodies, geometry, 'both approaches retain the same bodies and territories'); else geometry = bodies;
        for (const [index, actor] of level.authoredScene.actors.entries()) {
          const left = actor.patrol.minX - actor.width / 2, right = actor.patrol.maxX + actor.width / 2, top = actor.y - actor.height;
          assert.equal(actor.y, level.world.floorY);
          assert.ok(left > 1100 + 76, 'entire patrol body stays outside camp, landing and entrance');
          assert.ok(right < level.world.width);
          assert.ok(actor.enabledAfter.endsWith(region.kind === 'interior' ? '-entry' : '-camp'));
          for (const pit of level.world.pits ?? []) assert.ok(right <= pit.x || left >= pit.x + pit.width, 'no patrol above a pit');
          for (const platform of level.world.platforms.filter(platform => platform.collision === 'solid'))
            assert.ok(right <= platform.x || left >= platform.x + platform.width || top >= platform.y + platform.height || actor.y <= platform.y,
              `${actor.id} patrol clear of solid ${platform.id}`);
          if (index > 0) {
            addedSites.add(region.id);
            for (const hazard of level.world.hazards) assert.ok(right <= hazard.x || left >= hazard.x + hazard.width,
              `${actor.id} patrol clear of hazard ${hazard.id}`);
          }
          const ecology = m.ecologyV8EnemyForId(actor.rosterId);
          assert.equal(ecology.distribution, 'common');
          assert.equal(ecology.homePlanetId, null);
          individuals.add(actor.id); rosters.add(actor.rosterId);
        }
        if (/vardos|carcer/.test(world.bodyId)) assert.equal(definitions.length, 1, 'no neutral Vardos inhabitants turned into targets');
        layouts++; previous = settle(state);
      }
    }
  }
  assert.equal(layouts, 240); assert.equal(individuals.size, 130); assert.equal(addedSites.size, 8);
  assert.deepEqual([...addedSites].sort(), m.PLANETARY_FAUNA_SITES_V4.map(site => site.regionId).sort());
  assert.deepEqual([...rosters].sort(), ['common--bad-blood-scout', 'common--colonial-patrol', 'common--interplanetary-scavenger',
    'common--spore-tick', 'common--wandering-xeno-drone', 'common--weyland-security-synth']);
});

test('active V1/V2/V3 are never migrated; closed V3 keeps the exact dead observed animal, date, logistics and historical receipt', () => {
  const v1 = m.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'low');
  const v2 = m.beginPlanetaryExpeditionV2(undefined, OWNER, { bodyId: BODY, regionId: REGION, routeId: 'low' });
  const v3 = m.beginPlanetaryExpeditionV3(undefined, OWNER, { bodyId: BODY, regionId: REGION, routeId: 'low' }, { elapsedGameMsAtDeparture: 60000 });
  for (const old of [v1, v2, v3]) {
    assert.equal(old.accepted, true); const before = clone(old.state);
    assert.equal(m.normalizePlanetaryExpeditionsV4(old.state, OWNER), null);
    assert.equal(m.beginPlanetaryExpeditionV4(old.state, OWNER, { bodyId: BODY, regionId: REGION, routeId: 'low' }).accepted, false);
    assert.deepEqual(old.state, before);
  }
  const oldResult = resultFor(v3.state, { actors: [{ ratio: 0, scanned: true, observedAtSeconds: 21.125 }] });
  const old = m.settlePlanetaryExpeditionV3(v3.state, OWNER, v3.state.active.runId, oldResult);
  assert.equal(old.accepted, true);
  const migrated = m.normalizePlanetaryExpeditionsV4(old.state, OWNER);
  assert.ok(migrated); assert.deepEqual(m.normalizePlanetaryExpeditionsV4(clone(migrated), OWNER), migrated);
  assert.deepEqual(contacts(migrated)[0], old.state.bodies[BODY].regions[REGION].fauna);
  assert.equal(contacts(migrated)[0].firstObservedGameMs, 81125);
  assert.deepEqual(contacts(migrated).slice(1), m.initialPlanetaryFaunaV4(BODY, REGION).slice(1));
  assert.deepEqual(migrated.lastReturn, old.state.lastReturn);
  assert.deepEqual(migrated.settledRunIds, old.state.settledRunIds);
  assert.deepEqual(m.planetaryLogisticsV4(migrated, BODY), m.planetaryLogisticsV3(old.state, BODY));
  assert.equal(m.isPlanetaryExpeditionsSuccessorV4(old.state, migrated, OWNER), true);
  const next = begin(old.state, { routeId: 'high' });
  assert.deepEqual(next.lastReturn, old.state.lastReturn);
  assert.equal(next.active.encountersAtDeparture[0].healthRatio, 0);
  assert.equal(m.normalizePlanetaryExpeditionsV3(next, OWNER), null);
  const closed = settle(next);
  assert.equal('planetaryEncounterReportV4' in closed.lastReturn, true);
  assert.equal('planetaryEncounterReportV3' in closed.lastReturn, false);
  assert.deepEqual(contacts(closed)[0], contacts(migrated)[0]);
});

test('closed V1/V2 migration adds pristine contacts without retroactive observations or material', () => {
  const oldEmpty = m.emptyPlanetaryExpeditionsV1(OWNER);
  assert.equal(m.normalizePlanetaryExpeditionsV4(oldEmpty, OWNER).version, 4);
  const started = m.beginPlanetaryExpeditionV2(undefined, OWNER, { bodyId: BODY, regionId: REGION, routeId: 'low' });
  const level = m.buildPlanetaryExpeditionLevelV2(started.state.active), scene = level.authoredScene;
  const old = m.settlePlanetaryExpeditionV2(started.state, OWNER, started.state.active.runId, { missionId: level.world.missionId,
    outcome: 'success', elapsedSeconds: 120, completedObjectiveIds: [...scene.objectives.map(o => o.id), scene.extractionObjectiveId] });
  assert.equal(old.accepted, true);
  const migrated = m.normalizePlanetaryExpeditionsV4(old.state, OWNER);
  assert.deepEqual(contacts(migrated), m.initialPlanetaryFaunaV4(BODY, REGION));
  assert.deepEqual(m.planetaryLogisticsV4(migrated, BODY), m.planetaryLogisticsV2(old.state, BODY));
  assert.equal(migrated.lastReturn, null);
  assert.deepEqual(migrated.settledRunIds, old.state.settledRunIds);
});

test('ordered bounded contact readers refuse missing, duplicate, foreign, reordered and malformed state', () => {
  const state = begin(undefined), departure = state.active.encountersAtDeparture, progress = contacts(state);
  assert.deepEqual(m.planetaryFaunaEncountersV4('unknown', 'unknown'), []);
  assert.deepEqual(m.initialPlanetaryFaunaV4('unknown', 'unknown'), []);
  assert.equal(m.readPlanetaryEncounterReportV4({}, null), null);
  assert.equal(m.planetaryEncounterReportFromNativeV4(null, 0, []), null);
  for (const edit of [list => list.pop(), list => list.push(list[0]), list => list.reverse(), list => { list[2] = list[1]; },
    list => { list[1].actorId += '-foreign'; }, list => { list[2].rosterId = 'common--bad-blood-scout'; },
    list => { list[1].healthRatio = 1.01; }, list => { list[2].observed = 1; }, list => { list[1].unexpected = true; }]) {
    const raw = clone(departure); edit(raw); assert.equal(m.readPlanetaryFaunaDepartureV4(raw, BODY, REGION), null);
  }
  for (const edit of [list => list.reverse(), list => { list[1].firstObservedGameMs = 0; },
    list => { list[2].observed = true; }, list => { list[1].firstObservedGameMs = -1; }, list => { delete list[2].firstObservedGameMs; }]) {
    const raw = clone(progress); edit(raw); assert.equal(m.readPlanetaryFaunaProgressV4(raw, BODY, REGION), null);
  }
  for (const invalidActor of [null, false, 2, 'actor', [], {}]) {
    const raw = clone(progress); raw[1] = invalidActor;
    assert.equal(m.readPlanetaryFaunaProgressV4(raw, BODY, REGION), null);
  }
});

test('each of three contacts retains independent health, death and first observation across both approaches and difficulty changes', () => {
  const first = begin(undefined, {}, { elapsedGameMsAtDeparture: 90000 });
  const closed = settle(first, { outcome: 'abandoned', actors: [{ ratio: .8 },
    { ratio: .3141592653589793, scanned: true, observedAtSeconds: 25.75 }, { ratio: .2 }] });
  assert.equal(contacts(closed)[1].firstObservedGameMs, 115750);
  assert.equal(contacts(closed)[0].observed, false); assert.equal(contacts(closed)[2].observed, false);
  const high = begin(closed, { routeId: 'high' }, { elapsedGameMsAtDeparture: 180000 });
  assert.deepEqual(high.active.encountersAtDeparture, contacts(closed).map(actor => ({ actorId: actor.actorId,
    rosterId: actor.rosterId, healthRatio: actor.healthRatio, observed: actor.observed })));
  const next = settle(high, { difficulty: Object.keys(m.DIFFICULTY_BY_ID).at(-1), actors: [{},
    { ratio: .25, scanned: true }, { ratio: 0, scanned: true, observedAtSeconds: 60 }] });
  assert.equal(contacts(next)[0].healthRatio, contacts(closed)[0].healthRatio);
  assert.equal(contacts(next)[1].firstObservedGameMs, 115750);
  assert.equal(contacts(next)[2].firstObservedGameMs, 240000);
  assert.equal(contacts(next)[2].healthRatio, 0);
  const revisit = begin(next), revived = resultFor(revisit, { actors: [{}, {}, { ratio: .001 }] });
  rejected(revisit, revived);
  rejected(revisit, resultFor(revisit, { actors: [{}, { ratio: .5 }, {}] }));
  rejected(revisit, resultFor(revisit, { actors: [{}, { scanned: false }, {}] }));
  const final = settle(revisit);
  assert.deepEqual(contacts(final), contacts(next));
  assert.equal(final.bodies[BODY].claimedCacheRegionIds.length, 1);
  assert.equal('honorEarned' in final || 'creditsEarned' in final || 'trophyClaims' in final, false);
});

test('report validation includes the second and third bodies and one common difficulty, without invoking accessors', () => {
  const state = begin(undefined), good = resultFor(state), field = 'planetaryEncounterReportV4';
  for (const edit of [r => { delete r[field]; }, r => { r[field].version = 3; }, r => { r[field].runId += '-foreign'; },
    r => { r[field].actors.pop(); }, r => { r[field].actors.push(r[field].actors[0]); }, r => { r[field].actors.reverse(); },
    r => { r[field].actors[1].actorId += '-foreign'; }, r => { r[field].actors[2].rosterId = 'invented'; },
    r => { r[field].actors[2].health = -1; }, r => { r[field].actors[1].maxHealth = 9999; }, r => { r[field].actors[2].alive = false; },
    r => { r[field].actors[1].active = false; }, r => { r[field].actors[2].scanned = true; },
    r => { r[field].actors[2].observedAtSeconds = 121; }, r => { r[field].actors[1].scanned = true; r[field].actors[1].observedAtSeconds = 0; },
    r => { r[field].elapsedSeconds = 119; }, r => { r[field].actors[2].unexpected = 1; }]) {
    const candidate = clone(good); edit(candidate); rejected(state, candidate);
  }
  const otherDifficulty = Object.values(m.DIFFICULTY_BY_ID).find(value => value.enemyHealthMultiplier !== m.DIFFICULTY_BY_ID.hunter.enemyHealthMultiplier).id;
  rejected(state, resultFor(state, { actors: [{}, { difficulty: otherDifficulty }, {}] }));
  let invoked = false;
  const accessor = { ...good }; Object.defineProperty(accessor, field, { get() { invoked = true; return good[field]; } });
  rejected(state, accessor); assert.equal(invoked, false);
  assert.equal(m.settlePlanetaryExpeditionV3(state, OWNER, state.active.runId, good).accepted, false);
});

test('dormant contacts cannot acquire damage or an observation before the actual camp/entry objective', () => {
  const state = begin(undefined), level = m.buildPlanetaryExpeditionLevelV4(state.active);
  const options = { outcome: 'abandoned', completed: [level.authoredScene.objectives[0].id], active: false, elapsedSeconds: 20 };
  const closed = settle(state, options);
  assert.deepEqual(contacts(closed), contacts(state));
  rejected(state, resultFor(state, { ...options, actors: [{}, { ratio: .5 }, {}] }));
  rejected(state, resultFor(state, { ...options, actors: [{}, {}, { scanned: true, observedAtSeconds: 10 }] }));
});

test('floating point tolerance never heals and inherited scans never replace their original date', () => {
  const first = settle(begin(undefined), { actors: [{}, { ratio: .123456789012345, scanned: true, observedAtSeconds: 30.25 }, {}] });
  const state = begin(first);
  const closed = settle(state, { actors: [{}, { ratio: contacts(first)[1].healthRatio + 2e-16 }, {}] });
  assert.equal(contacts(closed)[1].healthRatio, contacts(first)[1].healthRatio);
  assert.equal(contacts(closed)[1].firstObservedGameMs, contacts(first)[1].firstObservedGameMs);
  assert.equal(closed.lastReturn.planetaryEncounterReportV4.actors[1].observedAtSeconds, null);
});

test('the exact return receipt gates the writer and forbids replay, idle edits, forged material and foreign owners', () => {
  const state = begin(undefined), closed = settle(state, { actors: [{}, { ratio: .5, scanned: true }, { ratio: .25 }] });
  assert.equal(m.settlePlanetaryExpeditionV4(closed, OWNER, state.active.runId, resultFor(state)).accepted, false);
  assert.equal(m.normalizePlanetaryExpeditionsV4(closed, OWNER + '-other'), null);
  for (const edit of [s => { contacts(s)[1].healthRatio = 1; }, s => { contacts(s)[1].firstObservedGameMs++; },
    s => { contacts(s)[2].healthRatio = .1; }, s => { s.bodies[BODY].claimedCacheRegionIds.push(BODY + '-region-2'); },
    s => { s.lastReturn.elapsedSeconds--; }, s => { s.lastReturn = null; }, s => { s.settledRunIds.push(s.settledRunIds[0]); }]) {
    const forged = clone(closed); edit(forged); assert.equal(m.isPlanetaryExpeditionsSuccessorV4(state, forged, OWNER), false);
  }
  const idle = clone(closed); contacts(idle)[2].healthRatio = .1;
  assert.equal(m.isPlanetaryExpeditionsSuccessorV4(closed, idle, OWNER), false);
  const forged = clone(closed); forged.lastReturn.planetaryEncounterReportV3 = forged.lastReturn.planetaryEncounterReportV4;
  assert.equal(m.normalizePlanetaryExpeditionsV4(forged, OWNER), null);
});

test('camp allocation stays bounded and optional contacts award no additional material on failure or extraction', () => {
  let closed = settle(begin(undefined));
  const state = begin(closed, { allocateCampKit: true });
  assert.equal(m.planetaryLogisticsV4(state, BODY).reserved, 1);
  closed = settle(state, { outcome: 'failed', actors: [{ ratio: 0 }, { ratio: 0 }, { ratio: 0 }] });
  assert.deepEqual(m.planetaryLogisticsV4(closed, BODY), { earned: 1, established: 1, reserved: 0, available: 0, capacity: 3 });
  assert.equal(closed.bodies[BODY].regions[REGION].campEstablished, true);
  const revisit = begin(closed, { insertionSiteId: 'camp' });
  assert.equal(m.buildPlanetaryExpeditionLevelV4(revisit.active).world.spawn.x, 720);
  assert.equal(m.beginPlanetaryExpeditionV4(closed, OWNER, { bodyId: BODY, regionId: BODY + '-region-2', routeId: 'low', allocateCampKit: true }).accepted, false);
  const final = settle(revisit);
  assert.equal(final.bodies[BODY].claimedCacheRegionIds.length, 1);
  assert.equal(contacts(final).every(actor => actor.healthRatio === 0), true);
});

test('multi-contact domain envelope rejects mixed markers, order, stats and reports and cannot bypass the complete native decoder', () => {
  const state = begin(undefined), level = m.buildPlanetaryExpeditionLevelV4(state.active), identity = m.planetaryExpeditionIdentityV4(state.active);
  const report = reportFor(state, { elapsedSeconds: 20 }), done = level.authoredScene.objectives.slice(0, 2), hold = done[1].sites[0];
  const runtime = { completedSiteIds: done.flatMap(objective => objective.sites.map(site => site.id)), heldSeconds: { [hold.id]: hold.holdSeconds }, lastMessage: null };
  const point = { customLevelV1: m.huntCustomLevelBindingV1(level), elapsed: 20, phase: 'target', completedObjectives: done.map(o => o.id),
    player: { health: 100 }, bossMechanics: { missionId: level.world.missionId }, boss: { active: false, alive: false, health: 0 },
    trophyCarried: false, trophyClaim: null, trophyQuality: null, dropShip: null,
    enemies: level.authoredScene.actors.map((actor, index) => {
      const profile = m.ecologyV8RuntimeProfile(m.ecologyV8EnemyForId(actor.rosterId)), body = report.actors[index];
      return { id: actor.id, authoredActorIdV1: actor.id, authoredRosterIdV1: actor.rosterId, archetype: actor.rosterId,
        kind: profile.kind, boss: false, active: true, alive: true, scanned: false, x: actor.x - actor.width / 2, y: actor.y - actor.height,
        width: actor.width, height: actor.height, health: body.health, maxHealth: body.maxHealth,
        damage: actor.damage * m.DIFFICULTY_BY_ID.hunter.enemyDamageMultiplier * profile.damageScale, moveSpeed: actor.moveSpeed * profile.speedScale,
        factionId: `authored:${level.authoredScene.missionKey}`, patrolLeft: actor.patrol.minX - actor.width / 2, patrolRight: actor.patrol.maxX - actor.width / 2 };
    }) };
  const base = { version: 1, nextCheckpointIndex: 0, checksum: m.activeHuntSnapshotChecksum(JSON.stringify(point)), checkpoint: point };
  const snapshot = m.stampPlanetarySceneCheckpointV4(base, identity, level, runtime);
  assert.ok(snapshot, 'declared fixture satisfies only the domain envelope, not native equipment/physics/AI');
  assert.equal(base.checkpoint.planetarySceneV4, undefined);
  assert.deepEqual(m.planetarySceneRuntimeFromCheckpointV4(snapshot, identity, level), runtime);
  assert.equal(m.checkpointPlanetaryExpeditionV4(state, OWNER, state.active.runId, { snapshot, retryCheckpoint: null, elapsed: 20 }).accepted, false);
  assert.equal(m.planetarySceneCheckpointEnvelopeValidV3(snapshot, { ...identity, version: 3, runId: identity.runId.replace('px4-', 'px3-') }, level), false);
  for (const edit of [p => { p.enemies.reverse(); }, p => { p.enemies[2].id += '-foreign'; },
    p => { p.enemies[1].damage *= 2; }, p => { p.enemies[2].moveSpeed += 1; },
    p => { p.planetarySceneV3 = { ...p.planetarySceneV4, version: 3 }; }, p => { p.planetarySceneV1 = {}; },
    p => { p.planetarySceneV4.encounterReport.actors[2].health -= 1; }, p => { p.planetarySceneV4.encounterReport.actors.pop(); }]) {
    const altered = clone(snapshot); edit(altered.checkpoint);
    altered.checksum = m.activeHuntSnapshotChecksum(JSON.stringify(altered.checkpoint));
    assert.equal(m.planetarySceneCheckpointEnvelopeValidV4(altered, identity, level), false);
  }
});
