import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import {
  SITES, VERDANT, WGS84, geoToECEF, ecefToGeo, geoToENU, enuToGeo, localFrame, wrapLongitude,
} from '../app/game/spee/geo.ts';
import archives from '../app/game/earthArchiveSitesV211.json' with { type: 'json' };
import land from '../app/game/data/earthLandNaturalEarth110mV126.json' with { type: 'json' };

const equator = { lat: 0, lon: 0, altitude: 0 };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const tolerance = .01;

test('B01 · independently calculated EPSG:4978 control vectors in metres', () => {
  const cases = [
    [equator, { x: 6378137, y: 0, z: 0 }],
    [{ lat: 0, lon: 90, altitude: 0 }, { x: 0, y: 6378137, z: 0 }],
    [{ lat: 90, lon: 0, altitude: 0 }, { x: 0, y: 0, z: 6356752.314245179 }],
    [{ lat: -90, lon: 120, altitude: 0 }, { x: 0, y: 0, z: -6356752.314245179 }],
    [{ lat: 0, lon: -180, altitude: 0 }, { x: -6378137, y: 0, z: 0 }],
    [{ lat: 0, lon: 180, altitude: 0 }, { x: -6378137, y: 0, z: 0 }],
    // sin(45°) = cos(45°) = 1/√2, evaluated independently in decimal arithmetic.
    [{ lat: 45, lon: 45, altitude: -425 }, { x: 3194206.645060574, y: 3194206.645060574, z: 4487047.888483916 }],
    [{ lat: 45, lon: 45, altitude: 408000 }, { x: 3398419.145060574, y: 3398419.145060574, z: 4775847.975590031 }],
  ];
  for (const [source, expected] of cases) {
    assert.ok(distance(geoToECEF(source), expected) < tolerance);
    assert.ok(distance(geoToECEF(ecefToGeo(expected)), expected) < tolerance);
  }
  assert.deepEqual(localFrame(equator).toECEF({east: 1, north: 2, up: 3}), {x: 6378140, y: 1, z: 2});
});

test('QA-013 · cross cell boundaries and change local origins without changing ECEF position', context => {
  context.diagnostic('lat ° | lon ° | h m | ECEF → ENU → new origin → ECEF error m');
  const points = [equator,
    { lat: 90, lon: 12, altitude: 0 }, { lat: -90, lon: 54, altitude: 0 },
    { lat: 89.999999, lon: 1, altitude: 200 }, { lat: -89.999999, lon: 1, altitude: -800 },
    { lat: 0, lon: 179.99999, altitude: -10 }, { lat: 0, lon: -179.99999, altitude: 100 },
    { lat: 17, lon: -111, altitude: 35_786_000 }, { lat: -56, lon: 61, altitude: 384_400_000 },
    VERDANT,
  ];
  let maximum = 0;
  for (const origin of points) {
    const frame = localFrame(origin);
    const newOrigin = enuToGeo({east: 2_000, north: -2_000, up: 32}, origin);
    const next = localFrame(newOrigin);
    let error = distance(geoToECEF(origin), geoToECEF(ecefToGeo(geoToECEF(origin))));
    for (const east of [1_999.999, 2_000, 2_000.001]) {
      const absolute = frame.toECEF({east, north: -1_999, up: 33});
      const local = geoToENU(ecefToGeo(absolute), origin);
      const rebased = next.toENU(frame.toECEF(local));
      const restored = geoToECEF(enuToGeo(rebased, newOrigin));
      error = Math.max(error, distance(absolute, restored));
    }
    context.diagnostic([origin.lat, origin.lon, origin.altitude, error].join(' | '));
    maximum = Math.max(maximum, error);
    assert.ok(error < tolerance);
  }
  context.diagnostic('Maximum ' + maximum + ' m. Poles use the origin meridian or Greenwich without a local frame.');
});

test('Poles keep a defined east axis and nearby longitudes use the short crossing', () => {
  assert.equal(ecefToGeo({ x: 0, y: 0, z: WGS84.b }).lon, 0);
  for (const lat of [-90, 90]) {
    const pole = { lat, lon: 90, altitude: 0 };
    assert.equal(enuToGeo({ east: 0, north: 0, up: 1 }, pole).lon, 90);
    assert.ok(Math.abs(localFrame(pole).toECEF({ east: 1, north: 0, up: 0 }).x + 1) < tolerance);
  }
  const east = geoToENU({ ...equator, lon: -179.99999 }, { ...equator, lon: 179.99999 }).east;
  assert.ok(Math.abs(east - 2.22639) < tolerance);
  assert.equal(wrapLongitude(540), -180);
  assert.equal(wrapLongitude(-541), 179);
});

test('Invalid positions never reset the previous frame or produce an earth-centre landing', () => {
  const frame = localFrame(VERDANT);
  assert.throws(() => localFrame({ ...equator, lat: 91 }), RangeError);
  assert.throws(() => geoToECEF({ ...equator, lon: NaN }), RangeError);
  assert.throws(() => ecefToGeo({x: 0, y: 0, z: 0}), RangeError);
  assert.throws(() => enuToGeo({east: 0, north: 1, up: Infinity}, equator), RangeError);
  assert.deepEqual(frame.toECEF({east: 0, north: 0, up: 0}), geoToECEF(VERDANT));
});

test('V211 archive identity and isolated fictional free-map anchor on the Natural Earth overview', async () => {
  assert.equal(new Set(SITES.map(site => site.id)).size, SITES.length);
  for (const row of archives) {
    const id = 'earth-' + String(row.site).padStart(2, '0');
    assert.equal(SITES.find(site => site.id === id)?.name, row.region);
  }
  assert.deepEqual(SITES.filter(site => site.fictional), [VERDANT]);
  assert.equal(VERDANT.id, 'isles-verdant-free-v1');
  const bundle = await build({ entryPoints: ['app/game/earthGeoReferenceV147.ts'],
    bundle: true, platform: 'node', write: false, format: 'esm', logLevel: 'silent' });
  const { earthLandContainsV147 } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  // Generalised 1:110m check only. This cannot rule out tiny unmapped islands.
  assert.equal(earthLandContainsV147(land, 2.35, 48.85), true);
  for (let east = -5_000; east <= 5_000; east += 500) {
    for (let north = -5_000; north <= 5_000; north += 500) {
      const { lat, lon } = enuToGeo({ east, north, up: 0 }, VERDANT);
      assert.equal(earthLandContainsV147(land, lon, lat), false);
    }
  }
});
