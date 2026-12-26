import test from 'node:test';
import assert from 'node:assert/strict';
import {airLayer, airScale, auroraHues, entryHeat, seenFromAbove} from '../app/game/spee/airLayers.ts';

const world = {radius: 6_400_000, kind: 'planet'}, moon = {radius: 900_000, kind: 'moon'};
test('the way out crosses every layer in order, then leaves the air', () => {
  const names = []; for (let h = 100; h < 2e7; h *= 1.2) { const n = airLayer(world, h)?.id ?? 'none'; if (names.at(-1) !== n) names.push(n); }
  assert.deepEqual(names, ['troposphere', 'stratosphere', 'mesosphere', 'ionosphere', 'exosphere', 'none']);
});
test('a small world holds a thinner coat', () => {
  assert.ok(airScale(moon) < airScale(world));
  assert.equal(airLayer(world, 40000).id, 'stratosphere');
  assert.notEqual(airLayer(moon, 40000).id, 'stratosphere');
});
test('the sky of the ground hands over once and for all', () => {
  assert.equal(seenFromAbove(0), 0); assert.equal(seenFromAbove(40000), 1);
  let last = 0; for (let h = 0; h < 40000; h += 500) { assert.ok(seenFromAbove(h) >= last); last = seenFromAbove(h); }
});
test('the hull burns only fast and in the high air', () => {
  assert.equal(entryHeat(world, 42000, 300), 0);
  assert.equal(entryHeat(world, 500, 60000), 0);
  assert.equal(entryHeat(world, 300000, 60000), 0);
  assert.ok(entryHeat(world, 42000, 60000) > .95);
  assert.equal(entryHeat(world, 42000, -60000), entryHeat(world, 42000, 60000));
  assert.ok(entryHeat(moon, 42000 * airScale(moon), 60000) < entryHeat(world, 42000, 60000));
});
test('every world has two colours of polar light', () => {
  for (let i = 0; i < 9; i++) assert.equal(new Set(auroraHues(i)).size, 2);
});
