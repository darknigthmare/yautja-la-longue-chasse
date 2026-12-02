import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export {ISLES_UNDERGROUND_LOOK_V1, islesUndergroundLookV1, islesUndergroundCapV1, islesEaseTowardsV1, islesLavaGlowV1} from "./app/game/isles/islesSceneV1";`,
  resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const scene = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const look = JSON.parse(await readFile('app/game/data/islesUndergroundLookV1.json', 'utf8'));
const KINDS = ['cave', 'lava', 'metro', 'interior'];
const COLOR = /^#[0-9a-f]{6}$/i;

test('every kind of place has a complete look, with valid colours and a fog that ends after it starts', () => {
  for (const kind of KINDS) {
    const entry = look.kinds[kind];
    assert.ok(entry, kind);
    for (const key of ['sky', 'fog', 'hemiSky', 'hemiGround', 'ambient', 'lamp', 'cap', 'glow']) assert.match(entry[key], COLOR, kind + ' ' + key);
    for (const key of ['hemi', 'ambientIntensity', 'lampIntensity', 'lampDistance', 'lampDecay', 'lavaEmissive', 'glowIntensity']) {
      assert.ok(Number.isFinite(entry[key]) && entry[key] >= 0, kind + ' ' + key);
    }
    assert.ok(entry.fogFar > entry.fogNear && entry.fogNear >= 0, kind + ' brouillard');
    assert.ok(entry.lavaEmissive <= 1, kind + ' lave');
    assert.deepEqual(scene.islesUndergroundLookV1(kind), entry);
  }
  // Only the lava tunnels glow from the lava nearby.
  assert.ok(look.kinds.lava.glowIntensity > 0);
  for (const kind of ['cave', 'metro', 'interior']) assert.equal(look.kinds[kind].glowIntensity, 0, kind);
  assert.deepEqual(scene.islesUndergroundLookV1('inconnu'), look.kinds.cave);
  assert.deepEqual(scene.ISLES_UNDERGROUND_LOOK_V1, look);
});

test('the cut plane stands capAboveFloor over the floor, and rises with the feet only on a climb', () => {
  const settings = {capAboveFloor: 4, feetSlack: 1.5};
  assert.equal(scene.islesUndergroundCapV1(0, 0, settings), 4);
  assert.equal(scene.islesUndergroundCapV1(-6, -6, settings), -2);
  // A jump (feet up to feetSlack above the floor) leaves the plane where it is.
  assert.equal(scene.islesUndergroundCapV1(0, 1.2, settings), 4);
  // Climbing a 14 m ledge carries the plane up.
  assert.equal(scene.islesUndergroundCapV1(0, 10, settings), 12.5);
  // The data file keeps the plane well under the 40 m rock.
  assert.ok(look.capAboveFloor > 2 && look.capAboveFloor < 40);
});

test('the easing moves towards its target without overshoot', () => {
  assert.equal(scene.islesEaseTowardsV1(0, 10, 6, 0), 0);
  const step = scene.islesEaseTowardsV1(0, 10, 6, 1 / 60);
  assert.ok(step > 0 && step < 10);
  assert.ok(Math.abs(scene.islesEaseTowardsV1(0, 10, 6, 10) - 10) < 1e-9);
  assert.equal(scene.islesEaseTowardsV1(3, 10, 6, -1), 3);
});

test('the lava glow comes from the lava nearby, weighted towards the near tiles', () => {
  const none = () => ({kind: 'rock', height: 40});
  assert.equal(scene.islesLavaGlowV1(none, 10, 10, 6), null);
  // A river of lava along tz = 14 (height -1), the hunter at (10, 10).
  const river = (tx, tz) => tz === 14 ? {kind: 'lava', height: -1} : {kind: 'cave', height: 0};
  const glow = scene.islesLavaGlowV1(river, 10, 10, 6);
  assert.ok(glow);
  assert.equal(glow.z, 14.5);
  assert.ok(Math.abs(glow.x - 10.5) < 1e-9, 'symétrique de part et d\'autre');
  assert.equal(glow.y, -1);
  // Within the 6-tile circle: tz = 14 is 4 tiles away, so |dx| <= sqrt(36 - 16) ≈ 4.47, i.e. 9 tiles.
  assert.equal(glow.count, 9);
  // Two pools: the nearer one pulls the glow towards it.
  const pools = (tx, tz) => (tx === 12 && tz === 10) || (tx === 4 && tz === 10) ? {kind: 'lava', height: 0} : {kind: 'cave', height: 0};
  const pulled = scene.islesLavaGlowV1(pools, 10, 10, 6);
  assert.equal(pulled.count, 2);
  assert.ok(pulled.x > (12.5 + 4.5) / 2, 'plus près de la mare proche');
});
