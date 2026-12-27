// The Isles · the props modelled in Blender (islesDecorKitV1): every prop of the scene is in a published sheet, with its three
// levels of detail, at a true size, standing on the ground.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {decorKitDataV1 as kit, decorLevelV1, decorSheetOfV1, decorTintsV1, turnDecorPartsV1} from '../app/game/isles/islesDecorKitV1.ts';

const json = async file => JSON.parse(await readFile(file, 'utf8')), living = await json('app/game/data/islesLivingWorldV1.json'), traffic = await json('app/game/data/islesTrafficV1.json'), mode = await readFile('app/game/IslesModeV1.tsx', 'utf8');
/** Sheets of machines that are far larger than a prop of the street, or that sit in the water. */
const LIMITS = {vehicules: {triangles: 18_100}, aeronefs: {triangles: 42_100, low: -1.4}, rails: {triangles: 38_100}, bateaux: {triangles: 22_100}, navires: {triangles: 60_100, low: -2.1, high: 45}};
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
        assert.ok(low > (LIMITS[sheet]?.low ?? -1.3) && low < 0.65 && high > 0.02 && high < (LIMITS[sheet]?.high ?? 38), `${prop + level} ${low} ${high}`);
        return gltf.accessors[indices].count / 3;
      });
      assert.ok(counts[0] <= (LIMITS[sheet]?.triangles ?? 12_100) && counts[1] <= counts[0] && counts[2] <= counts[1], prop + ' ' + counts);
    }
  }
});

test('every machine of the game is drawn from a sheet, with the pieces that turn, the lights and the signs', () => {
  const all = new Set(Object.values(kit.sheets).flat());
  for (const [id, spec] of Object.entries(kit.vehicles)) {
    assert.ok(all.has(spec.decor) && spec.url === kit.base + decorSheetOfV1(spec.decor) + '.glb', id);
    for (const part of spec.parts ?? []) { assert.equal(decorSheetOfV1(part.decor), decorSheetOfV1(spec.decor), id); assert.ok(part.rest || 'xyz'.includes(part.spin), id); }
  }
  for (const type of [...Object.keys(living.transports), ...Object.keys(traffic.sea.boats), ...Object.keys(traffic.road.types)]) assert.ok(kit.vehicles[type] || kit.trains[type], type);
  assert.deepEqual(kit.vehicles.feu.lenses.map(lens => lens.color).sort(), ['#3ee06a', '#ff3b30', '#ffb02e']);
  for (const color of kit.vehicles.feu.lenses) assert.ok(mode.includes(`"${color.color}"`), color.color);
  // The cars of a train fill the length its rules give it: the hunter who rides on the roof always has a car under him.
  for (const [kind, cars] of Object.entries(kit.trains)) assert.ok(Math.abs(cars.reduce((sum, car) => sum + car.length, 0) - living.transports[kind].length) < 0.05, kind);
});

test('a rotor spins up in flight and slows to a stop; the landing gear folds', () => {
  const rotor = {rotation: {x: 0, y: 0, z: 0}}, gear = {visible: true}, state = {rate: 0}, parts = [{node: rotor, part: {spin: 'y', at: []}}, {node: gear, part: {rest: true, at: []}}];
  for (let i = 0; i < 100; i++) turnDecorPartsV1(parts, state, true, 0.05);
  assert.ok(state.rate > 0.9 && rotor.rotation.y > 40 && rotor.rotation.x === 0); assert.equal(gear.visible, false);
  for (let i = 0; i < 400; i++) turnDecorPartsV1(parts, state, false, 0.05);
  const stopped = rotor.rotation.y; turnDecorPartsV1(parts, state, false, 0.05); assert.equal(rotor.rotation.y, stopped); assert.equal(gear.visible, true);
});

test('detail follows the eye: full close by, middle around, coarse in the far ring', () => {
  assert.equal(decorLevelV1(false, true, 0, 'high'), 0); assert.equal(decorLevelV1(false, true, 60, 'high'), 1);
  assert.equal(decorLevelV1(false, false, 0, 'high'), 1); assert.equal(decorLevelV1(true, true, 0, 'high'), 2);
  assert.equal(decorLevelV1(false, true, 0, 'low'), 1);
});
