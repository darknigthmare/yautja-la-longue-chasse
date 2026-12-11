import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const simulation = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const hybrid = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const tactics = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const habitats = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const saves = source.load('app/game/save.ts');
const catalogue = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const sceneId = 'vharuun-floodplain';
const cover = habitats.reserveHuntHabitatSceneV1(sceneId).covers.find(item => item.kind === 'fern');
const center = { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 };

// Fixed historical geometry: the current preparation default has a separate layout.
function launch(definitionId = 'ilya-rhen', version) {
  const field = tactics.enableReserveHuntTacticsV1(hybrid.upgradeReserveHuntFieldV2(simulation.createReserveHuntFieldV1({
    runId: 'habitat:motion:2', shipId: 'classic-predator-spaceship',
    draft: { ...domain.createReserveHuntV1('habitat-motion').draft, worldId: 'vharuun', headStartSeconds: 0 },
    loadout: saves.defaultSave().loadout, paidCost: 64, launchRevision: 1,
    prey: [{ id: 'prey:0', definitionId, source: 'stasis' }], supports: [],
  })));
  return version === undefined ? field : habitat.enableReserveHuntHabitatV1(field, version);
}
function step(field, input = {}, count = 1) {
  for (let i = 0; i < count; i++) {
    field = simulation.stepReserveHuntField(field, input);
    assert(simulation.reserveHuntFieldValidV1(field), `valid checkpoint at tick ${field.tick}`);
  }
  return field;
}
function place(field, id, point) {
  const actor = id === 'player' ? field.player : field.prey.find(item => item.id === id);
  const motion = id === 'player' ? field.hybrid.player : field.hybrid.actors[id];
  Object.assign(actor, point);
  Object.assign(motion, { sceneId, z: 0, vz: 0, grounded: true, lastSafeX: point.x, lastSafeY: point.y,
    lastPortalTick: 0, route: [], routeGoal: '', routeTick: field.tick });
  Object.assign(field.hybrid.habitat.actors[id], { perchId: null, traversal: null, exposedUntil: 0, movingUntil: 0,
    canopyUntil: 0, shelter: null });
  if (id === 'player') {
    field.hybrid.sceneId = sceneId; field.hybrid.transition = null;
    if (!field.hybrid.visitedSceneIds.includes(sceneId)) field.hybrid.visitedSceneIds.push(sceneId);
  } else {
    actor.status = 'active'; actor.hp = catalogue.reservePreyV1(actor.definitionId).maxHealth;
    Object.assign(field.hybrid.tactics.prey[id], { intent: 'unaware', alert: 0, lastKnown: null, attack: null,
      phaseUntil: 0, revealedUntil: 0, lookX: 1, lookY: 0, home: { sceneId, ...point, z: 0 } });
  }
}
function walking(definitionId = 'ilya-rhen', version = 2) {
  let field = launch(definitionId, version);
  field.prey[0].status = 'escaped';
  field = step(field, {}, 620);
  place(field, 'player', { x: 1460, y: 510 });
  place(field, 'prey:0', center);
  assert(simulation.reserveHuntFieldValidV1(field));
  return field;
}

test('motion rules are chosen once at launch; the default and existing habitats keep version 1', () => {
  const initial = launch(), bytes = JSON.stringify(initial);
  const old = habitat.enableReserveHuntHabitatV1(initial);
  const modern = habitat.enableReserveHuntHabitatV1(initial, 2);
  assert.equal(JSON.stringify(initial), bytes);
  assert.equal(old.hybrid.habitat.version, 1);
  assert.equal(modern.hybrid.habitat.version, 2);
  assert.deepEqual(habitat.enableReserveHuntHabitatV1(old, 2), old, 'an existing launch is not upgraded');
  assert.deepEqual(habitat.enableReserveHuntHabitatV1(modern), modern, 'an existing launch is not downgraded');
  for (const field of [old, modern]) assert(simulation.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(field))));
  assert.throws(() => habitat.enableReserveHuntHabitatV1(initial, 99), /Version/);
  assert.throws(() => habitat.enableReserveHuntHabitatV1(step(initial), 2), /lancement/);
  for (const invalid of [0, 4, 99, '2', null]) {
    const candidate = structuredClone(modern); candidate.hybrid.habitat.version = invalid;
    assert.equal(simulation.reserveHuntFieldValidV1(candidate), false);
  }
});

for (const definitionId of ['ilya-rhen', 'marek-toll', 'sere-voss']) {
  test(`slow native walking is visible through foliage for ${definitionId}, only with the new rules`, () => {
    for (const version of [1, 2]) {
      const before = walking(definitionId, version), after = step(before);
      const moved = Math.hypot(after.prey[0].x - before.prey[0].x, after.prey[0].y - before.prey[0].y);
      assert(moved > .5 && moved < 2, `real AI movement below the old cutoff: ${moved}`);
      const result = habitat.reserveHuntActorCoverV1(after, 'prey:0');
      assert.equal(result.reason, version === 2 ? 'moving' : 'hidden');
      assert.equal(habitat.reserveHuntHabitatCanSeeV1(after, { x: after.prey[0].x - 130, y: after.prey[0].y }, 0, 'prey:0'), version === 2);
      assert(habitat.reserveHuntHabitatCanSeeV1(after, { x: after.prey[0].x - 35, y: after.prey[0].y }, 0, 'prey:0'), 'nearby observer still sees the prey');
      assert.equal(habitat.reserveHuntHabitatCanSeeV1(after, { x: after.prey[0].x - 280, y: after.prey[0].y }, 0, 'prey:0'), false, 'movement does not expose the prey at every distance');
    }
  });
}

test('numerical jitter does not open cover; recorded motion expires after six still ticks', () => {
  const before = walking(), jitter = structuredClone(before);
  jitter.tick += 1; jitter.prey[0].x += .0001;
  habitat.recordReserveHuntHabitatMotionV1(jitter, before);
  assert.equal(habitat.reserveHuntActorCoverV1(jitter, 'prey:0').reason, 'hidden');
  let moving = step(before);
  assert.equal(habitat.reserveHuntActorCoverV1(moving, 'prey:0').reason, 'moving');
  // A stunned actor really stops navigating; this is the same physical stop
  // used by neutralisation, without manufacturing an extra impact/exposure.
  moving.prey[0].status = 'stunned'; moving.prey[0].stun = 100; moving.prey[0].stunnedUntil = moving.tick + 450;
  moving = step(moving, {}, 5);
  assert.equal(habitat.reserveHuntActorCoverV1(moving, 'prey:0').reason, 'moving');
  moving = step(moving);
  assert.equal(habitat.reserveHuntActorCoverV1(moving, 'prey:0').reason, 'hidden');
});

test('walking cannot hide a prey already visible from an elevated observer with the new rules', () => {
  for (const version of [1, 2]) {
    const before = walking('sere-voss', version);
    const observer = { x: center.x - 230, y: center.y };
    assert(habitat.reserveHuntHabitatCanSeeV1(before, observer, 150, 'prey:0'));
    const moving = structuredClone(before); moving.hybrid.habitat.actors['prey:0'].movingUntil = moving.tick + 6;
    assert.equal(habitat.reserveHuntHabitatCanSeeV1(moving, observer, 150, 'prey:0'), version === 2);
    assert.equal(habitat.reserveHuntHabitatCanSeeV1(moving, observer, 0, 'prey:0'), false);
  }
});

test('a saved moving or stopped prey resumes with the same future and perception window', () => {
  let field = step(walking('marek-toll'), {}, 7);
  assert.equal(habitat.reserveHuntActorCoverV1(field, 'prey:0').reason, 'moving');
  let restored = JSON.parse(JSON.stringify(field));
  assert(simulation.reserveHuntFieldValidV1(restored));
  for (let tick = 0; tick < 25; tick++) {
    field = step(field); restored = step(restored);
    assert.deepEqual(restored, field);
    assert.deepEqual(habitat.reserveHuntActorCoverV1(restored, 'prey:0'), habitat.reserveHuntActorCoverV1(field, 'prey:0'));
  }
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  field = step(field, {}, 3); restored = JSON.parse(JSON.stringify(field));
  for (let tick = 0; tick < 7; tick++) {
    field = step(field); restored = step(restored); assert.deepEqual(restored, field);
  }
});
