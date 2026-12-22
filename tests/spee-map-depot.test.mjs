import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const executablePath = [process.env.SPEE_QA_CHROMIUM_PATH, chromium.executablePath()]
  .find(path => path && existsSync(path));

// Synthetic extract outside the bundled Riviera tile. No map service or
// network download is used. The bounds put the centre on an exact HGT post.
const xml = `<osm version="0.6">
  <bounds minlat="43.29" minlon="5.37" maxlat="43.30" maxlon="5.38"/>
  <node id="1" lon="5.371" lat="43.293"/>
  <node id="2" lon="5.379" lat="43.294"/>
  <way id="20"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/></way>
</osm>`;

test('OSM + HGT · import, deduplicate, reload the depot before the saved game and restore terrain',
  { skip: !executablePath && 'Set SPEE_QA_CHROMIUM_PATH for the map depot proof.' }, async t => {
    const bundle = await build({
      stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
        export { installMap, loadMaps } from './app/game/spee/mapDepot';
        export { localMaps, hasOSM } from './app/game/spee/osm';
        export { resolveSite } from './app/game/spee/places';
        export { createTerrain } from './app/game/spee/terrainModel';
        export { createElevation } from './app/game/spee/elevation';
        export { createSpeeState } from './app/game/spee/simulation';
        export { createSpeeStore } from './app/game/spee/storage';
        export { SITES } from './app/game/spee/geo';
      ` },
      bundle: true, write: false, format: 'iife', globalName: 'spee', platform: 'browser',
    });
    const browser = await chromium.launch({ executablePath, headless: true, args: ['--disable-dev-shm-usage'] });
    t.after(() => browser.close());
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => route.request().url() === 'https://spee.test/'
      ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>SPEE maps</title>' })
      : route.abort());
    const inject = () => page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.goto('https://spee.test/');
    await inject();

    const install = (name = 'N43E005.hgt') => page.evaluate(async ({ text, name }) => {
      const file = new File([text], 'exercice.osm', { type: 'application/xml' });
      const size = 1201;
      const data = new DataView(new ArrayBuffer(size * size * 2));
      // Synthetic 3-arcsecond tile, increasing by one metre per east or
      // south grid step. At (43.295° N, 5.375° E) column=450 and row=846.
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        data.setInt16(2 * (y * size + x), 250 + (x - 450) + (y - 846), false);
      }
      const grid = new File([data.buffer], name);
      return window.spee.installMap(file, grid);
    }, { text: xml, name });

    await assert.rejects(install('N42E005.hgt'), /couvrant/);
    assert.equal(await page.evaluate(() => window.spee.localMaps.size), 0);
    const site = await install();
    assert.match(site.id, /^map-.+/);
    assert(Math.abs(site.lat - 43.295) < 1e-8 && Math.abs(site.lon - 5.375) < 1e-8);
    const inspect = () => page.evaluate(id => {
      const { SITES, localMaps, hasOSM, resolveSite, createTerrain, createElevation } = window.spee;
      const local = resolveSite(id), ground = createTerrain(local), relief = createElevation(local);
      const other = { ...local, id: 'unrelated' };
      return {
        site: local, ids: [...localMaps.keys()], inCatalog: SITES.some(s => s.id === id),
        otherRegion: hasOSM(other), otherElevation: createElevation(other)?.source ?? null,
        source: relief.source, resolution: relief.resolutionM, altitude: relief.originMSL,
        east: relief.relativeHeight(96, 0), south: relief.relativeHeight(0, 96),
        mesh: ground.height(96, 0), origin: ground.height(0, 0),
        osm: ground.osm, roads: ground.city.roads.map(r => [String(r.id), r.line.length]),
        pad: ground.pad, landing: ground.landing(ground.pad.x, ground.pad.z),
      };
    }, site.id);
    const first = await inspect();
    assert.deepEqual(first.site, site);
    assert.deepEqual(first.ids, [site.id]);
    assert(!first.inCatalog && !first.otherRegion && first.otherElevation === null);
    assert.equal(first.source, 'HGT');
    assert.equal(first.resolution, 93);
    assert.equal(first.altitude, 250);
    assert(first.east > 1.3 && first.east < 1.5 && first.south > 1 && first.south < 1.1);
    assert(Math.abs(first.mesh - first.east) < 1e-5);
    assert.equal(first.origin, 0);
    assert(first.osm);
    assert.deepEqual(first.roads, [['w20.0', 2]]);
    assert.equal(first.landing, null);

    const saved = await page.evaluate(async id => {
      const api = window.spee;
      const terrain = api.createTerrain(api.resolveSite(id));
      const { x, z } = terrain.pad;
      const state = {
        ...api.createSpeeState(), siteId: id, phase: 'landed', visited: true,
        ship: { x, y: terrain.height(x, z), z }, reports: [id + '/survey'], time: 321, physical: 765,
      };
      await api.createSpeeStore('map-pilot').save(state);
      return state;
    }, site.id);
    assert.deepEqual(await install(), site);
    assert.deepEqual(await inspect(), first);

    await page.reload();
    await inject();
    assert(await page.evaluate(id => !window.spee.resolveSite(id) && window.spee.localMaps.size === 0, site.id));
    const resumed = await page.evaluate(async () => {
      await window.spee.loadMaps();
      const store = window.spee.createSpeeStore('map-pilot');
      const state = await store.load();
      return { state, revision: store.revision };
    });
    assert.deepEqual(resumed, { state: saved, revision: 1 });
    assert.deepEqual(await inspect(), first);
    await page.evaluate(() => window.spee.loadMaps());
    assert.deepEqual(await inspect(), first);

    // Corrupt one height sample in this disposable browser profile. The
    // fingerprint must be validated before the package becomes selectable.
    await page.evaluate(id => new Promise((resolve, reject) => {
      const request = indexedDB.open('yautja.spee.maps');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result, tx = db.transaction('sectors', 'readwrite');
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onabort = () => reject(tx.error);
        const store = tx.objectStore('sectors'), read = store.get(id);
        read.onsuccess = () => {
          const row = read.result;
          new Uint8Array(row.hgt.data)[0] ^= 1;
          store.put(row);
        };
      };
    }), site.id);
    await page.reload();
    await inject();
    await assert.rejects(page.evaluate(() => window.spee.loadMaps()), /empreinte/);
    assert.equal(await page.evaluate(id => window.spee.resolveSite(id), site.id), undefined);
    assert.deepEqual(errors, []);
  });
