import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const terrain = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatWorldsV2.ts');
const geometry = source.load('app/game/systems/reserveHuntHabitatGeometryV2.ts');
const physics = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const deployment = source.load('app/game/systems/reserveHuntDeploymentV1.ts');
const shots = source.load('app/game/systems/reserveHuntOrbitalShotV3.ts');
const { enableReserveHuntTacticsV1 } = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const { enableReserveHuntHabitatV1 } = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const { enableReserveHuntCanopyV1 } = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const { enableReserveHuntRescueV1 } = source.load('app/game/systems/reserveHuntRescueV1.ts');
const catalogue = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const scales = source.load('app/game/systems/reserveHuntVisualScaleV3.ts');
const art = source.load('app/game/systems/reserveHuntArtPresentationV5.ts');

test('four current territories preserve the four historical world identities and enlarge each real sector', () => {
  assert.equal(terrain.RESERVE_HUNT_WORLDS_V2.length, 4);
  assert.equal(terrain.RESERVE_HUNT_WORLDS_V3.length, 4);
  assert.equal(catalogue.RESERVE_HUNT_CURRENT_WORLDS_V3.length, 4);
  for (const [i, world] of terrain.RESERVE_HUNT_WORLDS_V3.entries()) {
    const old = terrain.RESERVE_HUNT_WORLDS_V2[i];
    assert.equal(terrain.reserveHuntWorldV2(old.id), old);
    assert.equal(world.scenes.length, old.scenes.length);
    assert.notEqual(world.id, old.id);
    assert.equal(catalogue.reserveNativePreyV1(world.id).id, catalogue.reserveNativePreyV1(old.id).id);
    world.scenes.forEach((scene, index) => {
      const original = old.scenes[index];
      assert(scene.width >= original.width * 2.399);
      assert(scene.height >= original.height);
      assert(scene.props.length > original.props.length);
      assert(scene.mode === 'side' || scene.width * scene.height > original.width * original.height * 4);
      for (const gap of scene.gaps) assert.equal(gap.width, original.gaps.find(item => item.id === gap.id).width);
    });
  }
});

for (const world of terrain.RESERVE_HUNT_WORLDS_V3) {
  test(`${world.name}: connected thresholds, mount passages and physical paths between every entry`, () => {
    assert(terrain.reserveSceneRouteV2(world, world.entrySceneId, world.escape.sceneId, true));
    for (const scene of world.scenes) {
      assert(terrain.reserveSceneRouteV2(world, world.entrySceneId, scene.id));
      assert(terrain.reserveSceneRouteV2(world, scene.id, world.entrySceneId));
      for (const portal of scene.portals) {
        const to = terrain.reserveHuntSceneV2(world.id, portal.targetSceneId);
        assert(to.portals.some(back => back.id === portal.targetPortalId && back.targetSceneId === scene.id));
        const radius = portal.clearance === 'wide' ? 34 : 18;
        assert(terrain.reserveScenePointClearV2(scene, portal, radius), portal.id);
        assert(terrain.reserveScenePointClearV2(scene, portal.spawn, radius), portal.id + ':spawn');
        assert(Math.hypot(portal.x - portal.spawn.x, portal.y - portal.spawn.y) > portal.radius);
      }
      if (scene.mode === 'side') continue;
      for (const radius of [18, 34]) for (const start of scene.portals) for (const end of scene.portals) {
        if (radius === 34 && (start.clearance !== 'wide' || end.clearance !== 'wide')) continue;
        const path = physics.reserveHybridPathV2(scene, start.spawn, end, radius);
        assert(path.length, `${scene.id}: physical route`);
        assert(Math.hypot(path.at(-1).x - end.x, path.at(-1).y - end.y) < .01);
        let previous = start.spawn;
        for (const next of path) {
          const length = Math.hypot(next.x - previous.x, next.y - previous.y), steps = Math.ceil(length / 8);
          for (let k = 0; k <= steps; k++) {
            const t = steps ? k / steps : 0;
            assert(terrain.reserveScenePointClearV2(scene, { x: previous.x + (next.x - previous.x) * t,
              y: previous.y + (next.y - previous.y) * t }, radius), `${scene.id}: body crosses blocker`);
          }
          previous = next;
        }
      }
    }
  });
  test(`${world.name}: art tops, useful cover and real canopy spans match the expanded physics`, () => {
    for (const scene of world.scenes) {
      for (const [index, platform] of scene.platforms.entries()) {
        const previous = scene.platforms[index - 1];
        const rise = platform.z - (previous?.z ?? 0), p = physics.RESERVE_HYBRID_PHYSICS_V2;
        assert(rise <= terrain.RESERVE_TERRAIN_METRICS_V2.stepHeight, scene.id + ': accessible step height');
        if (previous && rise >= 0) {
          const flight = (p.jumpVelocity + Math.sqrt(p.jumpVelocity ** 2 - 2 * p.gravity * rise)) / p.gravity;
          assert(platform.x - previous.x - previous.width < p.walkSpeed * flight * .8, scene.id + ': aerial path has a safe landing');
        }
        const prop = scene.props.find(prop => prop.id === platform.id);
        assert(prop, `${scene.id}/${platform.id}: visible platform`);
        assert.equal(prop.width, platform.width);
        assert.equal(prop.x, platform.x + platform.width / 2);
        assert.equal(prop.z + prop.height, platform.z);
      }
      const foliage = habitat.reserveHuntHabitatSceneForRulesV1(scene.id, 3);
      assert(foliage.covers.length >= 3, scene.id);
      if (catalogue.reserveWorldV1(world.id).biome === 'jungle') {
        assert(foliage.trees.length >= 2, scene.id + ': trees remain climbable in every jungle sector');
        assert(foliage.links.length >= 1, scene.id + ': at least one genuine branch-to-branch route');
      }
      assert.equal(new Set(foliage.covers.map(cover => [cover.x, cover.y, cover.width, cover.height, cover.minZ].join(':'))).size, foliage.covers.length, scene.id + ': distinct cover footprints');
      for (const cover of foliage.covers) {
        assert(cover.x >= 0 && cover.y >= 0 && cover.x + cover.width <= scene.width && cover.y + cover.height <= scene.height);
        if (cover.kind !== 'canopy' && cover.minZ === 0)
          assert(terrain.reserveScenePointClearV2(scene, { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 }), cover.id);
      }
      for (const tree of foliage.trees) {
        const perch = foliage.perches.find(p => p.id === tree.entryPerchId);
        const ground = geometry.reserveHuntHabitatLandingPointV2(scene, tree, perch.z);
        assert(ground, tree.id);
        assert(geometry.reserveHuntHabitatArcClearV2(scene, ground, perch), tree.id);
      }
      for (const link of foliage.links) {
        const a = foliage.perches.find(p => p.id === link.fromPerchId), b = foliage.perches.find(p => p.id === link.toPerchId);
        assert(Math.hypot(a.x - b.x, a.y - b.y) <= 300);
        assert(geometry.reserveHuntHabitatArcClearV2(scene, a, b, 48), link.id);
      }
    }
  });
}

function fixture(worldId, sourceKind = 'stasis') {
  const owner = '2026-12-11T00:00:00.000Z', runId = `reserve:${owner}:1`;
  const prey = (sourceKind === 'wild' ? [catalogue.reserveNativePreyV1(worldId).id] : ['sere-voss', 'cryo-slate'])
    .map((definitionId, i) => ({ id: `fixture:${i}`, definitionId, source: sourceKind }));
  const draft = { ...domain.createReserveHuntV1(owner).draft, worldId, source: sourceKind, preyIds: sourceKind === 'wild' ? [] : prey.map(p => p.id), headStartSeconds: 0, allyIds: ['karhek'] };
  const base = sim.createReserveHuntFieldV1({ runId, shipId: 'game-preserve-ship', draft, paidCost: 100, launchRevision: 1, prey,
    loadout: { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['netgun', 'motion-sensor'] },
    supports: [{ id: 'karhek', name: 'Ka’rhek', kind: 'acolyte', maxHealth: 100 }] });
  return deployment.enableReserveHuntDeploymentV1(enableReserveHuntRescueV1(enableReserveHuntCanopyV1(enableReserveHuntHabitatV1(
    enableReserveHuntTacticsV1(physics.upgradeReserveHuntFieldV2(base)), 3))));
}

test('orbital release, freefall, canopy and arrival use the saved clock and replay without duplicate cargo', () => {
  for (const world of terrain.RESERVE_HUNT_WORLDS_V3) {
    let field = fixture(world.id);
    const initial = structuredClone(field), phases = new Set(), ids = new Set();
    assert(sim.reserveHuntFieldValidV1(field));
    const landingScene = terrain.reserveHuntSceneV2(world.id, world.entrySceneId);
    const playerFoot = terrain.reserveSceneProjectV2(landingScene, field.player);
    for (const support of field.supports) {
      const allyFoot = terrain.reserveSceneProjectV2(landingScene, support);
      assert(Math.abs(allyFoot.x - playerFoot.x) >= 100, 'native arrival silhouettes remain separated');
    }
    while (field.tick < field.deploymentV1.readyTick) {
      const readout = deployment.reserveHuntDeploymentReadoutV1(field), shot = shots.reserveHuntOrbitalShotV3(field, readout);
      if (shot) { phases.add(shot.phase); shot.events.filter(e => e.phase !== 'waiting').forEach(e => ids.add(e.id)); }
      field = sim.stepReserveHuntField(field, {});
      if (field.tick % 30 === 0) assert(sim.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(field))), `${world.id}/${field.tick}`);
    }
    assert.deepEqual([...phases].sort(), ['bay', 'clouds', 'freefall']);
    initial.deploymentV1.events.forEach(event => assert(ids.has(event.id), `${event.kind}: orbit shot`));
    assert.deepEqual(physics.skipReserveHuntDeploymentV1(initial), field);
    assert.equal(field.phase, 'hunt');
    assert.equal(field.paidCost, initial.paidCost);
    assert.equal(field.deploymentV1.events.filter(event => event.kind === 'cargo').length, 1);
    assert.equal(shots.reserveHuntOrbitalShotV3(field, deployment.reserveHuntDeploymentReadoutV1(field)), null);
  }
  const historic = fixture('vharuun');
  assert.equal(historic.deploymentV1.events[0].releaseTick, 18);
  assert.equal(shots.reserveHuntOrbitalShotV3(historic, deployment.reserveHuntDeploymentReadoutV1(historic)), null);
});

test('wild-fauna departures establish the ship before releasing the actual crew and cargo', () => {
  let field = fixture('vharuun-expanse-v3', 'wild');
  assert(sim.reserveHuntFieldValidV1(field));
  assert.equal(field.deploymentV1.events.filter(event => event.kind === 'prey').length, 0);
  const waiting = shots.reserveHuntOrbitalShotV3(field, deployment.reserveHuntDeploymentReadoutV1(field));
  assert.equal(waiting.phase, 'bay');
  assert.equal(waiting.group, 'hunters');
  const release = Math.min(...field.deploymentV1.events.map(event => event.releaseTick));
  while (field.tick < release + 1) field = sim.stepReserveHuntField(field, {});
  const falling = shots.reserveHuntOrbitalShotV3(field, deployment.reserveHuntDeploymentReadoutV1(field));
  assert.equal(falling.phase, 'freefall');
  assert(falling.events.some(event => event.kind === 'cargo' && event.phase === 'freefall'));
});

test('native human and heavy frames have distinct body scales while proportions and foot anchors stay intact', () => {
  for (const id of ['sere-voss', 'vek-thaar', 'cryo-slate']) {
    const prey = catalogue.reservePreyV1(id), dimensions = scales.reserveHuntPreyDimensionsV3(prey);
    const presentation = art.resolveReserveHuntArtPresentationV5({ art: prey.art, definitionId: id, pose: 'idle', facing: 1, tick: 0 });
    const frame = art.reserveHuntArtGeometryV5(presentation, dimensions.width, dimensions.maxHeight);
    assert(frame && frame.height >= 150, id);
    assert.equal(frame.spriteWidth / frame.spriteHeight, frame.frame.rect[2] / frame.frame.rect[3]);
    assert(Math.abs(frame.top + (presentation.pivot?.[1] ?? frame.frame.rect[3]) * frame.scale - frame.height) < 1e-8);
  }
  assert(scales.reserveHuntSupportDimensionsV3('mount').width > scales.reserveHuntSupportDimensionsV3('hound').width);
});
