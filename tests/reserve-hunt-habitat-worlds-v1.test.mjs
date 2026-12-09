import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const scenes = worlds.RESERVE_HUNT_WORLDS_V2.flatMap(world => world.scenes);
const clear = (scene, point) => worlds.reserveScenePointClearV2(scene, point, 18)
  && !scene.hazards.some(rect => worlds.reservePointInRectV2(point, rect, 18));

function reachable(scene, origin) {
  const step = 18, cols = Math.floor(scene.width / step), rows = Math.floor(scene.height / step);
  const point = i => ({ x: (i % cols) * step + step / 2, y: Math.floor(i / cols) * step + step / 2 });
  const segment = (a, b) => {
    const n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 4);
    for (let i = 0; i <= n; i++) {
      const t = n ? i / n : 0;
      if (!clear(scene, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) return false;
    }
    return true;
  };
  const neighbours = value => {
    const col = Math.round((value.x - step / 2) / step), row = Math.round((value.y - step / 2) / step), out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = col + dx, y = row + dy, i = y * cols + x;
      if (x >= 0 && x < cols && y >= 0 && y < rows && segment(value, point(i))) out.push(i);
    }
    return out;
  };
  const queue = neighbours(origin), seen = new Set(queue);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const i = queue[cursor], x = i % cols, y = Math.floor(i / cols);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = x + dx, ny = y + dy, next = ny * cols + nx;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || seen.has(next)) continue;
      if (segment(point(i), point(next))) { seen.add(next); queue.push(next); }
    }
  }
  return value => neighbours(value).some(i => seen.has(i));
}

for (const item of habitat.RESERVE_HABITAT_SCENES_V1) {
  test(`${item.sceneId} : accès, ramures, couvert et retour compatibles avec le vrai sol`, () => {
    const scene = scenes.find(scene => scene.id === item.sceneId);
    assert.equal(scene.mode, 'belt');
    const canReach = reachable(scene, scene.spawn);
    const ids = [...item.trees, ...item.perches, ...item.links, ...item.covers].map(row => row.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const portal of scene.portals) assert(canReach(portal.spawn), `arrivée libre ${portal.id}`);
    for (const tree of item.trees) {
      const perch = item.perches.find(perch => perch.id === tree.entryPerchId);
      assert(perch && perch.treeId === tree.id);
      assert(canReach(tree), `montée et descente accessibles ${tree.id}`);
      assert.deepEqual({ x: tree.x, y: tree.y }, { x: perch.x, y: perch.y });
    }
    for (const perch of item.perches) {
      assert(perch.z >= 110 && perch.z <= 180);
      for (let x = perch.x - perch.width / 2; x <= perch.x + perch.width / 2; x += 2)
        assert(clear(scene, { x, y: perch.y }), `branche et descente sans blocage ${perch.id}:${x}`);
      assert(item.links.some(link => link.fromPerchId === perch.id || link.toPerchId === perch.id), 'chaque perchoir a une liaison');
    }
    for (const link of item.links) {
      const a = item.perches.find(perch => perch.id === link.fromPerchId), b = item.perches.find(perch => perch.id === link.toPerchId);
      assert(a && b && a.id !== b.id);
      assert(Math.hypot(a.x - b.x, a.y - b.y) <= 330, 'transfert borné');
      for (let i = 0; i <= 100; i++) assert(clear(scene, { x: a.x + (b.x - a.x) * i / 100, y: a.y + (b.y - a.y) * i / 100 }), `trajet ${link.id}:${i}`);
    }
    const groundCovers = item.covers.filter(cover => cover.kind !== 'canopy');
    const depthBands = new Set();
    for (const cover of groundCovers) {
      const center = { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 };
      assert(canReach(center), `cachette accessible ${cover.id}`);
      assert(cover.width >= 150 && cover.height >= 90, 'espace pour une approche et un contournement');
      assert(cover.minZ === 0 && cover.maxZ > 0 && cover.density > 0 && cover.density <= 1);
      depthBands.add(Math.min(2, Math.floor(center.y / scene.height * 3)));
    }
    assert.equal(depthBands.size, 3, 'cachettes distribuées sur les trois profondeurs');
    if (scene.worldId === 'vharuun' || scene.worldId === 'avar-kesh') {
      assert.equal(item.trees.length, 6);
      assert.equal(new Set(item.perches.map(perch => perch.y)).size, 2, 'ramures à deux profondeurs distinctes');
    } else assert.equal(item.trees.length, 0, 'pas de forêt ajoutée aux biomes minéraux');
  });
}

test('habitats réservés aux huit arènes et ressources natives présentes', () => {
  assert.deepEqual(habitat.RESERVE_HABITAT_SCENES_V1.map(item => item.sceneId).sort(), scenes.filter(scene => scene.mode === 'belt').map(scene => scene.id).sort());
  for (const scene of scenes.filter(scene => scene.mode !== 'belt')) assert.equal(habitat.reserveHuntHabitatSceneV1(scene.id), undefined);
  const art = new Set(Object.values(habitat.RESERVE_HABITAT_ART_V1));
  for (const item of habitat.RESERVE_HABITAT_SCENES_V1) for (const row of [...item.trees, ...item.covers]) if (row.art) art.add(row.art);
  for (const resource of art) assert(fs.existsSync(path.resolve('public', '.' + resource)), `ressource native ${resource}`);
});
