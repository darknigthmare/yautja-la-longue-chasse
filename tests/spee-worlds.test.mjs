import test from 'node:test';
import assert from 'node:assert/strict';
import { enuToGeo, MONACO } from '../app/game/spee/geo.ts';
import { createElevation } from '../app/game/spee/elevation.ts';
import { BODIES, BODY, J2000, position } from '../app/game/spee/solar.ts';
import { START_JD, atmosphere, sunPosition, localSun } from '../app/game/spee/physics.ts';
import {
  SOLID_IDS, WORLD_SITES, worldSite, resolveWorldSite, bodyId, profile, worldAir,
  surfaceSun, sitePosition, eclipticToBody, worldSun,
} from '../app/game/spee/worlds.ts';

const close = (x, y, error = 1e-10) => assert.ok(Math.abs(x - y) < error, x + ' ≠ ' + y);
const norm = v => Math.hypot(v.x, v.y, v.z);
const dot = (a, b) => a.x*b.x + a.y*b.y + a.z*b.z;
const sub = (a, b) => ({ x: a.x-b.x, y: a.y-b.y, z: a.z-b.z });
const exclusion = ['sun', 'earth', 'jupiter', 'saturn', 'uranus', 'neptune'];

test('Only the 29 solid extraterrestrial bodies have selectable sites, each with a lit landmark at departure', () => {
  assert.deepEqual([...SOLID_IDS].sort(), BODIES.map(b => b.id).filter(id => !exclusion.includes(id)).sort());
  assert.equal(SOLID_IDS.length, 29);
  assert.equal(new Set(WORLD_SITES.map(s => s.id)).size, WORLD_SITES.length);
  for (const id of SOLID_IDS) {
    const sites = WORLD_SITES.filter(s => bodyId(s) === id);
    assert.ok(sites.length >= (['moon','mars'].includes(id) ? 5 : 1), id);
    assert.ok(sites.some(s => surfaceSun(s, START_JD).y > .27), id);
    const p = profile(id);
    assert.ok(p.orbit > p.interfaceHeight && p.interfaceHeight > 300);
    for (const color of [p.sky, p.ground]) assert.match(color, /^#[0-9a-f]{6}$/i);
    for (const site of sites) {
      assert.strictEqual(resolveWorldSite(site.id), site);
      assert.ok(site.id.length < 55 && !site.id.includes('/') && site.name.length);
      assert.ok(Math.abs(site.lat) <= 90 && site.lon >= -180 && site.lon < 180);
      assert.equal(createElevation(site), null);
    }
    assert.equal(createElevation(worldSite(id, MONACO.lat, MONACO.lon)), null);
  }
  for (const id of [...exclusion, '__proto__', 'constructor', '']) {
    assert.equal(worldSite(id, 0, 0), undefined);
    if (id !== 'earth') assert.throws(() => profile(id), RangeError);
  }
});

test('World coordinates round-trip through canonical, bounded save identifiers', () => {
  const anchors = [];
  for (const id of SOLID_IDS) {
    for (const [lat, lon] of [[90, 45], [-90, 167], [20.010009, 540], [-33.7, -179.99999]]) {
      const site = worldSite(id, lat, lon);
      assert.ok(site && site.id.length < 55 && !site.id.includes('/'));
      assert.equal(bodyId(site), id);
      if (Math.abs(lat) === 90) assert.equal(site.lon, 0);
      if (lon === 540) assert.equal(site.lon, -180);
      anchors.push(site);
    }
  }
  for (const site of anchors) assert.deepEqual(resolveWorldSite(site.id), site);
  for (const bad of [NaN, Infinity, -Infinity, 90.01, -90.01]) assert.equal(worldSite('mars', bad, 0), undefined);
  assert.equal(worldSite('moon', 0, Infinity), undefined);
  for (const bad of [null, 'mars@NaN,3', 'moon@0,-0', 'moon@90,120', 'mars@0,180', 'mars@3.00,1',
    'moon@1,2/withdraw', 'moon@1,2,3', 'moon@-1e3,0', 'earth@0,0', 'constructor', 'x'.repeat(55)]) {
    assert.equal(resolveWorldSite(bad), undefined);
  }
});

test('Air, vacuum and gravity are continuous and bounded through each powered corridor', () => {
  for (const id of SOLID_IDS) {
    const model = profile(id), body = BODY[id], base = worldAir(id, 0);
    close(base.gravity, body.gravity);
    close(base.kelvin, model.temperature);
    close(base.pascal, model.pressure);
    close(worldAir(id, body.radius).gravity, body.gravity / 4);
    assert.deepEqual(worldAir(id, -300), base);
    let previous = base;
    for (let k = 1; k <= 120; k++) {
      const air = worldAir(id, model.orbit * k / 120);
      assert.ok(Object.values(air).every(n => Number.isFinite(n) && n >= 0));
      assert.ok(air.kelvin > 0 && air.gravity < previous.gravity && air.pascal <= previous.pascal);
      if (model.vacuum) assert.equal(air.density + air.sound + air.pascal, 0);
      previous = air;
    }
  }
  for (const [id, density] of [['venus',65.2], ['mars',.0151], ['titan',5.26]]) {
    close(worldAir(id, 0).density, density, density * .01);
  }
  for (const [id, layer] of [['venus',70000], ['titan',40000], ['mars',50000], ['triton',18000]]) {
    const r = BODY[id].radius, h = layer*r/(r-layer);
    const a = worldAir(id, h - .01), b = worldAir(id, h + .01);
    close(a.kelvin, b.kelvin, .001);
    close(a.pascal / b.pascal, 1, .00001);
  }
  assert.throws(() => worldAir('moon', NaN), RangeError);
});

test('Local east, up and south map to the spherical tangent frame and keep real WGS84 on Earth', () => {
  const p = { x: 120, y: 80, z: -310 };
  assert.equal(bodyId(MONACO), 'earth');
  assert.deepEqual(sitePosition(MONACO, p), enuToGeo({ east: 120, north: 310, up: 80 }, MONACO));
  assert.deepEqual(worldAir('earth', 1000), atmosphere(1000));
  assert.deepEqual(worldSun('earth', START_JD), sunPosition(START_JD));
  assert.deepEqual(surfaceSun(MONACO, START_JD), localSun(START_JD, MONACO.lat, MONACO.lon));
  for (const id of SOLID_IDS) {
    const r = BODY[id].radius, origin = worldSite(id, 0, 0);
    const coord = sitePosition(origin, p);
    const lat = coord.lat * Math.PI/180, lon = coord.lon * Math.PI/180;
    close((r + coord.altitude) * Math.cos(lat) * Math.cos(lon), r + p.y, 1e-7);
    close((r + coord.altitude) * Math.cos(lat) * Math.sin(lon), p.x, 1e-7);
    close((r + coord.altitude) * Math.sin(lat), -p.z, 1e-7);
    assert.ok(sitePosition(worldSite(id, 0, 179.99999), p).lon < 0);
    assert.ok(sitePosition(worldSite(id, 90, 0), p).lat < 90);
  }
});

test('Body frames rotate the Sun, parents and local horizon consistently, preserving lengths and angles', () => {
  for (const jd of [J2000, START_JD, START_JD + 37.5]) for (const id of [...SOLID_IDS, 'earth']) {
    const body = BODY[id], center = position(id, jd);
    const ray = eclipticToBody(id, jd, center);
    const light = worldSun(id, jd);
    close(norm(ray) / norm(center), 1);
    close(norm(light), 1);
    close(dot(light, ray) / norm(ray), -1, id === 'earth' ? 1e-6 : 1e-10);
    if (id === 'earth') continue;
    const subsolar = worldSite(id, Math.asin(light.z)*180/Math.PI, Math.atan2(light.y, light.x)*180/Math.PI);
    close(surfaceSun(subsolar, jd).y, 1);
    const local = surfaceSun(worldSite(id, 0, 0), jd);
    close(local.x, light.y);
    close(local.y, light.x);
    close(local.z, -light.z);
    if (body.kind === 'moon') {
      const parent = eclipticToBody(id, jd, sub(position(body.parent, jd), center));
      close(parent.x / norm(parent), 1, id === 'moon' ? .025 : 1e-10);
    }
  }
});

test('Date drives lunar lighting, with the near side dark at new Moon and bright at full Moon', () => {
  const moon = worldSite('moon', 0, 0);
  assert.ok(surfaceSun(moon, START_JD).y < -.86);
  assert.ok(surfaceSun(moon, START_JD + 13).y > .98);
});
