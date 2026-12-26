// The Isles · the props modelled in Blender (islesDecorKitV1): every prop of the scene is in a published sheet, with its three
// levels of detail, at a true size, standing on the ground.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {decorKitDataV1 as kit, decorLevelV1, decorSheetOfV1, decorTintsV1} from '../app/game/isles/islesDecorKitV1.ts';

const scene = await readFile('app/game/isles/islesSceneV1.ts', 'utf8');
const table = scene.slice(scene.indexOf('const PROP_SHAPES'), scene.indexOf('const KIND_COLORS'));
const drawn = [...table.matchAll(/^ {2}"?([a-z-]+)"?: \{/gm)].map(match => match[1]);

test('every prop of the scene has a sheet, and only one', () => {
  assert.ok(drawn.length > 100, String(drawn.length));
  assert.deepEqual(drawn.filter(prop => !decorSheetOfV1(prop)), []);
  const all = Object.values(kit.sheets).flat(); assert.equal(new Set(all).size, all.length);
  for (const [prop, colors] of Object.entries(kit.tints)) { assert.ok(all.includes(prop), prop); for (const color of colors) assert.match(color, /^#[0-9a-f]{6}$/); }
  assert.deepEqual(decorTintsV1('barrel', ['#112233']), ['#112233']);
});

test('each sheet holds its props at three levels, on the ground, at a true size', async () => {
  for (const [sheet, props] of Object.entries(kit.sheets)) {
    const file = await readFile('public/game/models/decor/' + sheet + '.glb'), gltf = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
    assert.equal(gltf.materials.length, 1, sheet); assert.ok(gltf.materials[0].normalTexture && gltf.materials[0].occlusionTexture, sheet);
    for (const prop of props) {
      const counts = ['', '_1', '_2'].map(level => {
        const node = gltf.nodes.find(item => item.name === prop + level); assert.ok(node, prop + level);
        const {attributes, indices} = gltf.meshes[node.mesh].primitives[0], box = gltf.accessors[attributes.POSITION]; assert.ok('COLOR_0' in attributes, prop);
        const low = box.min[1] / 32767 * node.scale[1], high = box.max[1] / 32767 * node.scale[1];
        assert.ok(low > -1.3 && low < 0.35 && high > 0.02 && high < 38, `${prop + level} ${low} ${high}`);
        return gltf.accessors[indices].count / 3;
      });
      assert.ok(counts[0] <= 12_100 && counts[1] <= counts[0] && counts[2] <= counts[1], prop + ' ' + counts);
    }
  }
});

test('detail follows the eye: full close by, middle around, coarse in the far ring', () => {
  assert.equal(decorLevelV1(false, true, 0, 'high'), 0); assert.equal(decorLevelV1(false, true, 60, 'high'), 1);
  assert.equal(decorLevelV1(false, false, 0, 'high'), 1); assert.equal(decorLevelV1(true, true, 0, 'high'), 2);
  assert.equal(decorLevelV1(false, true, 0, 'low'), 1);
});
