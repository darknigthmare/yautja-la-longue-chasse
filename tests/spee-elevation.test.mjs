import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { attachElevation, createElevation, detachElevation, elevationMSL } from '../app/game/spee/elevation.ts';
import { readHGT } from '../app/game/spee/hgt.ts';
import { enuToGeo, OSM_SITES, VERDANT } from '../app/game/spee/geo.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';
import region from '../app/game/spee/data/elevationRiviera.json' with { type: 'json' };
import world from '../app/game/spee/data/elevationWorld.json' with { type: 'json' };
import alps from '../app/game/spee/data/elevationVaduz.json' with { type: 'json' };

const port = { lat: 43.735143, lon: 7.422074, altitude: 0, fictional: false };

test('Offline samples retain the signed 16-bit layout and reproducible transformation digests', () => {
  for (const [grid, digest] of [
    [region, 'a7454e97d21ab7d7175fd03887e2d24f971061f6e7f687568c183199a6c18f63'],
    [world, 'a0e2b171692365d69efaa49cf47892aa741f64eea5185d642673ae29a5202ae5'],
    [alps, 'b60290112e14f3454a76eeef5a5501a3cecef091c24d7fbe35fef64e8f5c779f'],
  ]) {
    const bytes = Buffer.from(grid.int16BE, 'base64');
    assert.equal(bytes.length, grid.width * grid.height * 2);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
  }
  assert.equal(region.datum, 'EGM96');
  assert.equal(world.datum, 'sea level');
  assert.equal(alps.datum, 'EGM2008');
  assert.equal(region.filled, 1574);
  assert.equal(region.missing, 21);
});

test('Copernicus GLO-30 · Vaduz preserves the source grid and a usable landing area', () => {
  const site = OSM_SITES.find(s => s.id === 'vaduz');
  const model = createTerrain(site);
  const local = model.elevation;
  assert.equal(local.source, 'Copernicus GLO-30');
  assert.equal(local.resolutionM, 31);
  // Original radiopath posts (1873..1874, 3095..3096) are 458,459 and 460,459.
  const expected = (458 + .1412) * (1 - .5356) + (460 - .1412) * .5356;
  assert.ok(Math.abs(local.originMSL - expected) < 1e-8);
  assert.equal(local.relativeHeight(0, 0), 0);
  assert.equal(model.landing(0, 0), null);
  assert.ok(local.relativeHeight(200, 40) > 5);
  assert.equal(local.relativeHeight(12000, 0), null);
  assert.equal(createElevation({ ...site, bodyId: 'moon' }), null);
  assert.ok(createElevation({ ...site, lat: 47.04, lon: 9.62 }));
  assert.equal(createElevation({ ...site, lat: 47.03999 }), null);
});

test('ETOPO1 · known source pixels, pole invariance, seam interpolation and signed ocean depths', () => {
  for (const lon of [-540, -180, 0, 60, 180, 720]) {
    assert.equal(elevationMSL(90, lon), -4228);
    assert.equal(elevationMSL(-90, lon), 2745);
  }
  assert.equal(elevationMSL(0, -180), -5255);
  assert.equal(elevationMSL(0, 180), -5255);
  assert.equal(elevationMSL(0, 179.5), -5339.5);
  assert.equal(elevationMSL(0, -180.5), -5339.5);
  assert.equal(elevationMSL(28, 87), 5380);
  assert.equal(elevationMSL(-7, -70), 168);
  assert.equal(elevationMSL(.5, .5), (-4935 - 4867 - 4908 - 4919) / 4);
  assert.equal(elevationMSL(91, 4), null);
  assert.equal(elevationMSL(NaN, 4), null);
  assert.equal(elevationMSL(0, Infinity), null);
});

test('SRTM3 · Port Hercule uses the original four EGM96 nodes without modifying the WGS84 origin', () => {
  const local = createElevation(Object.freeze(port));
  assert.equal(local.source, 'SRTM3');
  assert.equal(local.resolutionM, 93);
  // Original HGT columns 506, 507 and rows 317, 318 contain 8, 0 and 4, 0 m.
  const expected = (8 * (1 - .8284) + 4 * .8284) * (1 - .4888);
  assert.ok(Math.abs(local.originMSL - expected) < 1e-8);
  assert.equal(port.altitude, 0);
  assert.equal(local.relativeHeight(0, 0), 0);
  assert.ok(local.relativeHeight(100, 0) < -2);
  assert.ok(local.relativeHeight(-100, 0) > 10);
});

test('SRTM3 · the fast east/south sampler agrees with ECEF/ENU across the three coastal sites', () => {
  for (const [site, expectedMetres] of [
    [port, 2],
    [{ ...port, lat: 43.719089, lon: 7.40568 }, 2],
    [{ ...port, lat: 43.761756, lon: 7.467312 }, 161],
  ]) {
    const local = createElevation(site);
    assert.equal(Math.round(local.originMSL), expectedMetres);
    for (const [east, north] of [[-500, 300], [1000, -1000], [2000, 1000], [13000, 15000]]) {
      const sample = createElevation(enuToGeo({ east, north, up: 0 }, site));
      const delta = local.relativeHeight(east, -north);
      assert.ok(sample && Number.isFinite(delta));
      assert.ok(Math.abs(local.originMSL + delta - sample.originMSL) < 1e-6);
    }
  }
});

test('SRTM3 · no invented sample on large voids, outside the tile or on fictional terrain', () => {
  const local = createElevation(port);
  assert.equal(local.relativeHeight(0, -50000), null);
  assert.equal(local.relativeHeight(NaN, 0), null);
  assert.equal(createElevation({ ...port, lon: 7 + 798 / 1200, lat: 44 - 21 / 1200 }), null);
  assert.equal(createElevation({ ...port, lon: 5.38, lat: 43.3 }), null);
  assert.equal(createElevation({ ...port, fictional: true }), null);
  assert.equal(createElevation(VERDANT), null);
});

function hgtFixture(side = 1201) {
  const buffer = new ArrayBuffer(2 * side * side);
  const bytes = new DataView(buffer);
  return { buffer, set: (x, y, h) => bytes.setInt16(2 * (y * side + x), h, false) };
}

test('HGT · signed metre posts run east and then south, including all four edges', () => {
  const tile = hgtFixture();
  tile.set(0, 0, -117);
  tile.set(1200, 0, 2143);
  tile.set(0, 1200, 23);
  tile.set(1200, 1200, 4);
  const { id, sample, resolutionM } = readHGT(tile.buffer, 's15w077.HGT');
  assert.equal(id, 'S15W077');
  assert.equal(resolutionM, 93);
  assert.equal(sample(-14, -77), -117);
  assert.equal(sample(-14, -76), 2143);
  assert.equal(sample(-15, -77), 23);
  assert.equal(sample(-15, -76), 4);
  assert.equal(sample(-14.5, -76.5), 0);
  for (const [lat, lon] of [[-13.999, -77], [-15.001, -76], [-14, -77.01], [-14, -75.99],
    [NaN, -77], [-15, Infinity]]) assert.equal(sample(lat, lon), null);
});

test('HGT · SRTM1 at the antimeridian respects voids only at nonzero weights', () => {
  const tile = hgtFixture(3601);
  tile.set(3598, 1, 120);
  tile.set(3599, 1, 160);
  tile.set(3598, 2, 60);
  tile.set(3599, 2, -40);
  tile.set(3600, 1, -32768);
  tile.set(3600, 2, -12);
  const { sample, resolutionM } = readHGT(tile.buffer, 'N46E179.hgt');
  assert.equal(resolutionM, 31);
  assert.ok(Math.abs(sample(47 - 1.5 / 3600, 180 - 1.75 / 3600) - 82.5) < 1e-8);
  assert.equal(sample(47 - 1 / 3600, 180 - 1 / 3600), 160);
  assert.equal(sample(47 - 1 / 3600, 180), null);
  assert.equal(sample(47 - 1.5 / 3600, 180 - .5 / 3600), null);
  assert.equal(sample(47 - 2 / 3600, -180), -12);
  assert.equal(sample(47 - 2 / 3600, 180), -12);
});

test('HGT · malformed coordinates, filenames and incomplete or oversized buffers are rejected', () => {
  const { buffer } = hgtFixture();
  for (const name of ['N90E000.hgt', 'S91W032.hgt', 'N00E180.hgt', 'N00W181.hgt', 'N1E000.hgt',
    'N43E007.hgt.zip', '../N43E007.hgt', '43.7.hgt']) {
    assert.throws(() => readHGT(buffer, name), RangeError);
  }
  for (const size of [0, 2, buffer.byteLength - 1, buffer.byteLength + 2]) {
    assert.throws(() => readHGT(new ArrayBuffer(size), 'N43E007.hgt'), RangeError);
  }
});

test('HGT · an attached tile drives the collision mesh only for the selected site', t => {
  const site = { ...port, id: 'hgt-field', lat: 43.5, lon: 5.5, biome: 'grass' };
  const tile = hgtFixture();
  for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) {
    tile.set(600 + x, 600 + y, 100 + 2 * x + 5 * y);
  }
  assert.equal(createElevation(site), null);
  attachElevation(site.id, readHGT(tile.buffer, 'N43E005.hgt'));
  t.after(() => detachElevation(site.id));
  assert.equal(createElevation({ ...site, id: 'neighbour' }), null);
  assert.equal(createElevation({ ...site, fictional: true }), null);
  const model = createTerrain(site);
  assert.equal(model.elevation.source, 'HGT');
  assert.equal(model.elevation.originMSL, 100);
  assert.equal(model.height(0, 0), 0);
  const geo = enuToGeo({ east: 96, north: -48, up: 0 }, site);
  const expected = 1200 * (2 * (geo.lon - site.lon) + 5 * (site.lat - geo.lat));
  assert.ok(Math.abs(model.height(96, 48) - expected) < 1e-6);
  assert.equal(model.elevation.relativeHeight(99000, 0), null);
  detachElevation(site.id);
  assert.equal(createElevation(site), null);
});

test('HGT · replacing and detaching a tile never mixes imported and built-in heights', t => {
  const site = { ...port, id: 'hgt-test-port' };
  const tile = hgtFixture();
  tile.set(506, 317, -32768);
  attachElevation(site.id, readHGT(tile.buffer, 'N43E007.hgt'));
  t.after(() => detachElevation(site.id));
  assert.equal(createElevation(site), null);
  attachElevation(site.id, readHGT(hgtFixture().buffer, 'N43E007.hgt'));
  assert.equal(createElevation(site).originMSL, 0);
  assert.equal(createElevation({ ...site, id: 'built-in' }).source, 'SRTM3');
  detachElevation(site.id);
  assert.equal(createElevation(site).source, 'SRTM3');
});
