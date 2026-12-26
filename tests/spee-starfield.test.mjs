import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
  export * from './app/game/spee/starfield';
  export {generateFrontier, frontierId, EXAMPLE_ADDRESS} from './app/game/spee/frontier';
  export {STAR_SYSTEMS, starSystem, sub, unit} from './app/game/spee/starCatalog';
  export {newSpace, separate, validSpace} from './app/game/spee/space';
  export {departSystem} from './app/game/spee/navigation';
  export {farUnder} from './app/game/spee/spaceSight';
  export {START_JD} from './app/game/spee/physics';
`}, bundle: true, format: 'esm', platform: 'node', write: false});
const S = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const home = S.frontierId(S.EXAMPLE_ADDRESS), toward = (from, star) => S.unit(S.sub(star.centreM, from));

test('every point of the sky is a system that exists, where it is seen', () => {
  const sky = S.skyOf(home);
  assert.ok(sky.length > 1500 && sky.length < 5000, String(sky.length));
  assert.equal(new Set(sky.map(s => s.id)).size, sky.length);
  assert.ok(!sky.some(s => s.id === home));
  for (const s of sky.filter((_, i) => i % 97 === 0 && i)) {
    const system = S.starSystem(s.id);
    assert.equal(system.starName, s.name);
    assert.deepEqual(system.centreM, s.centreM);
    assert.ok(s.light > 0 && s.light <= 1);
  }
});
test('the sky is the same on every visit', () => {
  const first = S.skyOf(home).map(s => s.id + s.name + s.light); S.skyOf(S.STAR_SYSTEMS[0].id);
  assert.deepEqual(S.skyOf(home).map(s => s.id + s.name + s.light), first);
});
test('a far star stays in the sky while the ship comes nearer', () => {
  const start = S.placeOf(home), far = S.skyOf(home).filter(s => s.id.startsWith('sys-')).at(-1);
  // Half way there, then again: it must be in the sky of each stop.
  let from = start;
  for (let i = 0; i < 8; i++) {
    const cell = k => Math.round((from[k] + (far.centreM[k] - from[k]) / 2) / (8 * 299792458 * 31557600) + 32767.5);
    const stop = S.systemAt([cell('x'), cell('y'), cell('z')]);
    if (stop === far.id) return;
    assert.ok(S.skyOf(stop).some(s => s.id === far.id), 'stop ' + i);
    from = S.placeOf(stop);
  }
});
test('the nose picks the star in front of it, never one beside, and a world hides it', () => {
  const from = S.placeOf(home), sky = S.skyOf(home), star = sky.reduce((a, b) => b.light > a.light ? b : a), nose = toward(from, star);
  const seen = S.starUnder(nose, from, sky);
  assert.equal(seen.star.id, star.id);
  assert.ok(seen.lightYears > 0);
  assert.equal(S.starUnder({x: 0, y: 1, z: 0}, from, [star]), null);
  assert.equal(S.farUnder(nose, home, {id: 'any'}), null);
});
test('a scan names the nearest first', () => {
  const near = S.nearestStars(S.placeOf(home), S.skyOf(home));
  assert.ok(near.length > 5);
  for (let i = 1; i < near.length; i++) assert.ok(near[i].lightYears >= near[i - 1].lightYears);
});
test('a measured star of the home sky leads to a system in its direction', () => {
  const list = S.homeSky([1, 0, 0, 0, .6, .8], [-1.44, 5]).slice(S.STAR_SYSTEMS.length);
  assert.equal(list.length, 2);
  const seen = toward(S.homeCentre, list[1]);
  assert.ok(Math.abs(seen.y - .6) < 1e-9 && Math.abs(seen.z - .8) < 1e-9);
  assert.ok(S.starSystem(list[1].id));
  const near = S.unit(S.sub(S.starSystem(list[1].id).centreM, S.homeCentre));
  assert.ok(near.y * .6 + near.z * .8 > .95);
});
test('the pilot reaches the star that was aimed at, and the save stays valid', () => {
  const log = S.newSpace({lat: 0, lon: 0}); S.separate(log); log.free = true; log.reserve = 100;
  const star = S.skyOf(home)[40];
  assert.ok(S.departSystem(log, star.id, S.START_JD, 0), log.warning);
  assert.equal(log.interstellar.systemId, star.id);
  assert.ok(S.validSpace(log));
});
