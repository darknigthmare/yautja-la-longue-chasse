import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { MONACO, VERDANT, SITES } from '../app/game/spee/geo.ts';
import { START_JD } from '../app/game/spee/physics.ts';
import { profile, WORLD_SITES } from '../app/game/spee/worlds.ts';
import { weather } from '../app/game/spee/weather.ts';

const at = (hours, minutes = 0, seconds = 0) => START_JD + ((hours - 13)*3600 + minutes*60 + seconds) / 86400;
const normalized = ['cloud', 'precipitation', 'fog', 'dust', 'lightning'];
const physical = [...normalized, 'temperature', 'windX', 'windZ', 'gust', 'visibility'];
const byId = id => WORLD_SITES.find(site => site.id === id);

test('ATM-04/11 · the same date, world and coordinates reproduce the same weather in any order', () => {
  const sites = [...SITES, ...WORLD_SITES];
  const before = sites.map(site => weather(site, START_JD));
  for (const site of sites) weather(site, START_JD + 31.768);
  for (let i = sites.length - 1; i >= 0; i--) {
    const restored = JSON.parse(JSON.stringify(sites[i]));
    assert.deepEqual(weather(restored, START_JD), before[i]);
    assert.deepEqual(weather({ ...restored, id: 'alternate' }, START_JD), before[i]);
  }
  for (const invalid of [NaN, Infinity, -Infinity]) {
    assert.throws(() => weather(MONACO, invalid), RangeError);
    assert.throws(() => weather({ ...MONACO, lon: invalid }, START_JD), RangeError);
  }
  assert.throws(() => weather({ ...VERDANT, lat: 91 }, START_JD), RangeError);
});

test('Weather fields stay continuous at the antimeridian, the poles, UTC midnight and cell crossings', () => {
  const sample = (lat, lon, jd = START_JD) => weather({ ...MONACO, lat, lon }, jd);
  for (const lat of [-90, 90]) assert.deepEqual(sample(lat, -135), sample(lat, 84));
  assert.deepEqual(sample(30, 180), sample(30, -180));
  assert.deepEqual(sample(-44, 27), sample(-44, 387));
  for (const [a, b] of [
    [sample(5, 179.9999999), sample(5, -179.9999999)],
    [sample(-4.0000001, -70), sample(-3.9999999, -70)],
    [sample(23, 12, at(24, 0, -.001)), sample(23, 12, at(24, 0, .001))],
  ]) for (const k of physical) {
    assert.ok(Math.abs(a[k] - b[k]) < (k === 'visibility' ? 5 : .01), k + ' discontinuity');
  }
  const sea = sample(43, 7), high = weather({ ...MONACO, lat: 43, lon: 7, altitude: 1000 }, START_JD);
  assert.ok(Math.abs(sea.temperature - high.temperature - 6.5) < 1e-8);
  const solstice = Date.UTC(2026, 5, 21, 12) / 86400000 + 2440587.5;
  assert.ok(sample(55, 0, solstice).temperature > sample(-55, 0, solstice).temperature + 12);
  assert.notDeepEqual(sample(0, -30), sample(0, 30));
});

test('ATM-07 · fronts, precipitation and thunderstorms remain finite and obey each atmosphere', () => {
  const seen = new Set();
  for (const site of [...SITES, ...WORLD_SITES]) {
    const id = site.bodyId ?? 'earth';
    for (let n = 0; n < 72; n++) {
      const w = weather(site, START_JD + n/24);
      seen.add(w.kind);
      for (const k of normalized) assert.ok(0 <= w[k] && w[k] <= 1, k);
      assert.ok(physical.every(k => Number.isFinite(w[k])));
      assert.ok(w.name && w.temperature > 0 && w.visibility > 0 && w.visibility <= 200000);
      assert.ok(w.gust >= Math.hypot(w.windX, w.windZ));
      if (profile(id).vacuum) {
        assert.equal(w.kind, 'clear');
        for (const k of [...normalized, 'windX', 'windZ', 'gust']) assert.equal(w[k], 0);
      }
      if (!['earth', 'titan'].includes(id)) assert.equal(w.precipitation, 0);
      if (id !== 'earth') assert.equal(w.lightning, 0);
      if (w.kind === 'snow') assert.ok(w.temperature < 273.15 && id === 'earth');
      if (w.kind === 'rain' && id === 'earth') assert.ok(w.temperature >= 273.15);
    }
  }
  assert.deepEqual([...seen].sort(), ['clear', 'cloud', 'dust', 'haze', 'rain', 'snow', 'storm']);
});

test('ATM-13 · both reference descents stay open before the later fronts and local lightning', () => {
  for (const site of [VERDANT, MONACO]) {
    for (let elapsed = 0; elapsed <= 2400; elapsed += 10) {
      const current = weather(site, START_JD + elapsed/86400);
      assert.equal(current.kind, 'clear');
      assert.ok(current.visibility > 100000 && current.gust < 7);
    }
  }
  const strike = weather(VERDANT, at(16, 55, 15.1));
  assert.equal(strike.kind, 'storm');
  assert.ok(strike.precipitation > .9 && strike.lightning > .9 && strike.visibility < 2500);
  assert.equal(weather(VERDANT, at(16, 55, 14)).lightning, 0);
  assert.equal(weather(VERDANT, at(16, 55, 16)).lightning, 0);
  assert.equal(weather(MONACO, at(29, 15)).kind, 'rain');
  assert.equal(weather(SITES.find(s => s.name === 'Brooks Range'), at(29, 15)).kind, 'snow');
  assert.equal(weather(byId('mars-jezero'), at(20, 40)).kind, 'dust');
  assert.equal(weather(byId('titan-huygens'), at(19, 45)).name, 'Pluie de méthane');
  assert.equal(weather(byId('venus-venera'), at(13)).kind, 'haze');
});

test('ATM-08 · lateral drift follows the wind, with station keeping and pad guidance compensating', async () => {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('../app/game/spee/simulation.ts', import.meta.url))],
    format: 'esm', platform: 'node', bundle: true, write: false,
  });
  const { createSpeeState, step, neutral, missionJD } = await import(
    'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
  for (const site of [MONACO, VERDANT, byId('mars-jezero'), byId('moon-tranquility')]) {
    const ground = { site, districts: [], height: () => 0, clearance: () => 0, limit: 350, pad: { x: 70, z: 0 } };
    const state = { ...createSpeeState(), siteId: site.id, phase: 'flight', epoch: at(16, 55),
      ship: { x: 0, y: 120, z: 0 }, location: site.bodyId ?? 'earth' };
    const resumed = JSON.parse(JSON.stringify(state));
    for (let i=0; i<10; i++) {
      const inputs = { ...neutral(), forward: 1 };
      step(state, inputs, ground);
      step(resumed, inputs, ground);
      assert.deepEqual(resumed, state);
      const w = weather(site, missionJD(state));
      const driftZ = state.vz + 14;
      assert.ok(Math.hypot(state.vx, driftZ) <= 3.00001);
      assert.ok(Math.abs(state.vx*w.windZ - driftZ*w.windX) < 1e-8);
      if (w.gust) assert.ok(state.vx*w.windX + driftZ*w.windZ > 0);
      else assert.equal(Math.hypot(state.vx, driftZ), 0);
    }
    const saved = { ...state.ship };
    step(state, neutral(), ground);
    assert.deepEqual(state.ship, saved);
    state.auto = true;
    for (let i=0; i<370 && state.auto; i++) step(state, neutral(), ground);
    assert.equal(state.auto, false);
    assert.ok(Math.hypot(state.ship.x - ground.pad.x, state.ship.z - ground.pad.z) < 1e-6);
  }
});
