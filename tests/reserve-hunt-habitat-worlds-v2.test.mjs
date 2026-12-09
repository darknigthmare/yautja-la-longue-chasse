import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const old = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const data = source.load('app/game/systems/reserveHuntHabitatWorldsV2.ts');
const geometry = source.load('app/game/systems/reserveHuntHabitatGeometryV2.ts');
const scenes = worlds.RESERVE_HUNT_WORLDS_V2.flatMap(world => world.scenes);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('28 secteurs versionnés, 20 ajouts explicites et catalogue historique strictement conservé', () => {
  assert.equal(data.RESERVE_HABITAT_ADDITIONAL_SCENES_V2.length, 20);
  assert.deepEqual(data.RESERVE_HABITAT_SCENES_V2.map(s => s.sceneId).sort(), scenes.map(s => s.id).sort());
  for (const scene of scenes) for (const version of [1, 2]) {
    assert.equal(data.reserveHuntHabitatSceneForRulesV1(scene.id, version), old.reserveHuntHabitatSceneV1(scene.id));
    if (scene.mode !== 'belt') assert.equal(data.reserveHuntHabitatSceneForRulesV1(scene.id, version), undefined);
  }
  for (const historical of old.RESERVE_HABITAT_SCENES_V1) assert.equal(data.reserveHuntHabitatSceneForRulesV1(historical.sceneId, 3), historical);
});

for (const habitat of data.RESERVE_HABITAT_ADDITIONAL_SCENES_V2) test(`${habitat.sceneId} : appuis, arcs, couverts et ressources correspondent au terrain`, () => {
  const scene = scenes.find(s => s.id === habitat.sceneId), ids = [...habitat.trees, ...habitat.perches, ...habitat.links, ...habitat.covers].map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const tree of habitat.trees) {
    const perch = habitat.perches.find(p => p.id === tree.entryPerchId);
    assert(perch && perch.treeId === tree.id);
    assert(geometry.reserveHuntHabitatSupportedV2(scene, { ...tree, z: 0 }), `pied réel ${tree.id}`);
    assert(geometry.reserveHuntHabitatArcClearV2(scene, { ...tree, z: 0 }, perch), `montée ${tree.id}`);
    const landing = geometry.reserveHuntHabitatLandingPointV2(scene, tree, perch.z);
    assert(landing && geometry.reserveHuntHabitatArcClearV2(scene, perch, landing), `descente ${tree.id}`);
    if (scene.mode === 'side') assert.equal(tree.y, scene.height / 2);
    for (let offset = -perch.width / 2; offset <= perch.width / 2; offset += 2)
      assert(geometry.reserveHuntHabitatBodyClearV2(scene, geometry.reserveHuntHabitatPerchPointV2(perch, offset)), `branche ${perch.id}:${offset}`);
    if (scene.mode === 'isometric') {
      const { from, to } = geometry.reserveHuntHabitatPerchSegmentV2(perch);
      const a = worlds.reserveSceneProjectV2(scene, from, from.z), b = worlds.reserveSceneProjectV2(scene, to, to.z);
      assert(Math.abs(a.y - b.y) < .00001 && b.x > a.x, 'le segment physique est horizontal dans la vraie projection');
    }
  }
  for (const link of habitat.links) {
    const a = habitat.perches.find(p => p.id === link.fromPerchId), b = habitat.perches.find(p => p.id === link.toPerchId);
    assert(a && b && a.id !== b.id && gap(a, b) <= 330);
    for (const [from, to] of [[a, b], [b, a]]) assert(geometry.reserveHuntHabitatArcClearV2(scene, from, to, 48), `liaison réciproque ${link.id}`);
  }
  const bands = new Set();
  for (const cover of habitat.covers.filter(c => c.kind !== 'canopy')) {
    bands.add(Math.floor((cover.y + cover.height / 2) / scene.height * 3));
    if (scene.mode === 'side') assert.equal(cover.y + cover.height / 2, scene.height / 2);
    for (let x = cover.x + 18; x <= cover.x + cover.width - 18; x += 8) {
      const ys = scene.mode === 'side' ? [scene.height / 2] : [cover.y + 18, cover.y + cover.height / 2, cover.y + cover.height - 18];
      for (const y of ys) {
        const point = { x, y, z: cover.minZ };
        assert(geometry.reserveHuntHabitatSupportedV2(scene, point), `couvert réellement porté ${cover.id}:${x},${y}`);
        if (cover.minZ < 35) assert(!scene.hazards.some(hazard => worlds.reservePointInRectV2(point, hazard, 18)), `cachette hors danger ${cover.id}`);
      }
    }
  }
  if (scene.mode === 'isometric') assert.equal(bands.size, 3, 'couverts sur les trois profondeurs du sol');
  else assert(habitat.covers.some(c => c.kind !== 'canopy' && c.minZ > 0), 'un couvert porté par un vrai palier');
  assert.equal(habitat.trees.length, ['vharuun', 'avar-kesh'].includes(scene.worldId) ? 4 : 0, 'biome respecté');
  for (const item of [...habitat.trees, ...habitat.covers]) assert(fs.existsSync(path.resolve('public', '.' + item.art)), item.art);
  if (scene.worldId === 'iskhel') assert(habitat.covers.every(c => c.art.includes('/ice/')));
});

test('un trou peut être libre de collision sans constituer un appui ou un objectif d’esquive', () => {
  const scene = worlds.reserveHuntSceneV2('vharuun', 'vharuun-roots'), point = { x: 787.5, y: 120, z: 0 };
  assert(worlds.reserveScenePointClearV2(scene, point));
  assert.equal(geometry.reserveHuntHabitatSupportedV2(scene, point), false);
  assert.equal(geometry.reserveHuntHabitatSupportedSegmentV2(scene, { x: 700, y: 120, z: 0 }, { x: 860, y: 120, z: 0 }), false);
  assert.equal(geometry.reserveHuntHabitatLandingPointV2(scene, point, 210), null);
});
