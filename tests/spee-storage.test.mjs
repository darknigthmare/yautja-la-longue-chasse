import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const modules = `
  export { createSpeeStore } from './app/game/spee/storage';
  export { newSpace } from './app/game/spee/space';
  export { STAR_SYSTEMS } from './app/game/spee/starCatalog';
  export { createTerrain } from './app/game/spee/terrainModel';
  export { VERDANT } from './app/game/spee/geo';
  export { createWildlife } from './app/game/spee/wildlife';
  export { createSpeeState } from './app/game/spee/simulation';
`;
const bundle = await build({
  stdin: { contents: modules, resolveDir: fileURLToPath(new URL('../', import.meta.url)) },
  bundle: true, write: false, format: 'iife', globalName: 'spee', platform: 'browser', logLevel: 'silent',
});
const script = bundle.outputFiles[0].text;
const { newSpace, STAR_SYSTEMS, createTerrain, VERDANT, createWildlife, createSpeeState, createSpeeStore } = await import('data:text/javascript;base64,' +
  Buffer.from(script + '\nexport const { newSpace, STAR_SYSTEMS, createTerrain, VERDANT, createWildlife, createSpeeState, createSpeeStore } = spee;').toString('base64'));

const added={herd:null,waypoint:0,verified:0,walkFrom:-1,pathIndex:0,wildlife:null};
const oldCatalog = 'spee/local-v1/isles-verdant-free-v1/generator-v1/1/20261128/tile-2m';
function legacyArchive(catalog = oldCatalog, changes = {}) {
  const payload = {
    version: 1, manifest: { carrier: 'clan-ship-01', hull: 'skiff-01', hunter: 'scout-01', cargo: 'survey-kit-01' },
    phase: 'orbit', time: 123, elapsed: 3, siteId: 'isles-verdant-free-v1', reports: ['isles-verdant-free-v1/survey'],
    player: { x: 0, y: 0, z: 1 }, ship: { x: 0, y: 16700000, z: 0 }, yaw: 0, pitch: -.08,
    third: true, vertical: 0, charge: 99, cloak: false, thermal: false, mask: true, auto: false, fast: false,
    scan: 0, observed: false, visited: false, ...changes,
  };
  const body = {
    schema: 'spee/save-v1', worldKey: 'earth-wgs84/enu-metres-v1', profileId: 'pilot', slotId: 'main',
    revision: 7, activeGameSeconds: 123, catalog, payload,
  };
  const serialized=JSON.stringify(body,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v);
  const sha256 = createHash('sha256').update(serialized).digest('hex');
  return JSON.stringify({ ...body, sha256 });
}

test('legacy catalogues migrate after integrity verification and preserve gameplay records', async () => {
  const store = createSpeeStore('pilot');
  for (const catalog of ['spee/local-v1', oldCatalog]) {
    const original = legacyArchive(catalog);
    const { state, revision, migrated } = await store.previewImport(original);
    assert(migrated);
    assert.equal(revision, 7);
    assert.equal(state.insertion, 'ship');
    assert.equal(state.physical, 123);
    assert.equal(state.ship.y, 408000);
    assert.equal(state.ship.y, state.orbitHeight);
    assert.deepEqual(state.reports, ['isles-verdant-free-v1/survey']);
    assert.equal(JSON.parse(original).payload.ship.y, 16700000);
    const current = await store.exportSave(state);
    assert.match(JSON.parse(current).catalog, /^spee\/local-v6\//);
    assert.equal((await store.previewImport(current)).migrated, false);
    await assert.rejects(store.previewImport(original.replace('16700000', '16800000')), /altéré/);
  }
  const transit = await store.previewImport(legacyArchive(oldCatalog, { phase: 'descent', ship: { x: 0, y: 70000, z: 0 } }));
  assert.equal(transit.state.ship.y, 70000);
  await assert.rejects(store.previewImport(legacyArchive(oldCatalog, { insertion: 'pod' })), /invalides/);
  await assert.rejects(store.previewImport(legacyArchive(oldCatalog, { phase: 'fall' })), /invalides/);
  await assert.rejects(store.previewImport(legacyArchive(oldCatalog.replace('local-v1', 'local-v2'))), /invalides/);
  await assert.rejects(store.previewImport(legacyArchive(oldCatalog.replace('tile-2m', 'tile-3m'))), /incompatible/);
  assert.equal(store.revision, 0);
});

test('v2 terrestrial saves keep the insertion, clock and position and cannot inject a mission', async () => {
  const store = createSpeeStore('pilot');
  const catalog = oldCatalog.replace('local-v1', 'local-v2');
  const fields = { ...createSpeeState(), time: 123, physical: 375, insertion: 'pod', phase: 'orbit' };
  for (const key of [...Object.keys(added),'location','samples','supply','departedAt','diversion','tracker','traces']) delete fields[key];
  const { migrated, state } = await store.previewImport(legacyArchive(catalog, fields));
  assert.equal(migrated, true);
  assert.equal(state.physical, 375);
  assert.equal(state.insertion, 'pod');
  assert.equal(state.location, 'earth');
  assert.equal(state.supply, 1200);
  await assert.rejects(store.previewImport(legacyArchive(catalog, { ...fields, location:'moon' })), /invalides/);
});

test('v3 expedition resumes on a different body without retrospective tracking credit', async () => {
  const store = createSpeeStore('pilot');
  const catalog = oldCatalog.replace('local-v1', 'local-v3');
  const fields = { ...createSpeeState(), siteId:'moon-tsiolkovskiy', location:'moon', orbitHeight:100000,
    ship:{x:0,y:100000,z:0}, time:123, physical:12000, insertion:'pod', phase:'orbit', reports:['monaco/survey'] };
  for(const key of Object.keys(added)) delete fields[key];
  delete fields.tracker;
  delete fields.traces;
  const { migrated, state } = await store.previewImport(legacyArchive(catalog, fields));
  assert.equal(migrated, true);
  assert.deepEqual(state, {...fields, ...added, tracker:false, traces:0});
  await assert.rejects(store.previewImport(legacyArchive(catalog, {...fields, traces:3})), /invalides/);
  await assert.rejects(store.previewImport(legacyArchive(catalog, {...fields, reports:['isles-verdant-free-v1/trail']})), /invalides/);
  assert.match(JSON.parse(await store.exportSave(state)).catalog, /^spee\/local-v6\//);
});

test('v4 archives keep classical clues and cannot introduce live animals or regional progress',async()=>{
  const store=createSpeeStore('pilot');
  const catalog=oldCatalog.replace('local-v1','local-v4');
  const fields={...createSpeeState(),time:123,physical:123,reports:['isles-verdant-free-v1/trail']};
  for(const key of Object.keys(added)) delete fields[key];
  const {migrated,state}=await store.previewImport(legacyArchive(catalog,fields));
  assert.equal(migrated,true);
  assert.deepEqual(state,{...fields,...added});
  for(const changes of [{wildlife:null},{verified:1},{siteId:'riviera'},{reports:['riviera/survey']},{reports:['isles-verdant-free-v1/wild1']}]){
    await assert.rejects(store.previewImport(legacyArchive(catalog,{...fields,...changes})),/invalides/);
  }
});

test('portable SPEE preview is read-only, scoped to a profile and checks metadata and state', async () => {
  const state = createSpeeState(), store = createSpeeStore('pilot');
  const text = await store.exportSave(state), parsed = JSON.parse(text);
  assert.equal(parsed.schema, 'spee/save-v1');
  assert.match(parsed.sha256, /^[0-9a-f]{64}$/);
  assert.deepEqual((await store.previewImport(text)).state, state);
  assert.equal(store.revision, 0);
  store.cancelImport();
  await assert.rejects(store.importCopy(text), /Prévisualise/);
  await assert.rejects(createSpeeStore('different').previewImport(text), /autre profil/);
  await assert.rejects(store.previewImport(JSON.stringify({ ...parsed, schema: 'spee/save-v2' })), /version/);
  await assert.rejects(store.previewImport(JSON.stringify({ ...parsed, revision: 99 })), /altéré/);
  parsed.payload.time += 1;
  await assert.rejects(store.previewImport(JSON.stringify(parsed)), /altéré/);
  await assert.rejects(store.previewImport(text.slice(0, -5)), /incomplètes/);
  await assert.rejects(store.previewImport('é'.repeat(300000)), /512/);
  await assert.rejects(store.previewImport('{"save":{"version":1}}'), /Format/);
  await assert.rejects(store.exportSave({ ...state, time: Infinity }));
  await assert.rejects(store.exportSave({ ...state, credentials: 'unexpected' }));
  await assert.rejects(store.exportSave({}));
});

test('validation runs even on a correctly checksummed file and a cancelled preview cannot authorize an import', async () => {
  const store = createSpeeStore(), text = await store.exportSave(createSpeeState());
  const body = JSON.parse(text);
  delete body.sha256;
  body.payload.manifest.hull = 'other-vessel';
  const sha256 = createHash('sha256').update(JSON.stringify(body)).digest('hex');
  await assert.rejects(store.previewImport(JSON.stringify({ ...body, sha256 })), /invalides/);
  const pending = store.previewImport(text);
  store.cancelImport();
  await assert.rejects(pending, /annulée/);
  await assert.rejects(store.importCopy(text), /Prévisualise/);
});

test('export snapshots the simulation before awaiting WebCrypto', async () => {
  const state = createSpeeState(), store = createSpeeStore();
  const expected = structuredClone(state), pending = store.exportSave(state);
  state.time += 10;
  const text = await pending;
  assert.deepEqual((await store.previewImport(text)).state, expected);
  await assert.rejects(store.importCopy(text + ' '), /Prévisualise/);
});

const executablePath = [process.env.SPEE_QA_CHROMIUM_PATH, chromium.executablePath()]
  .find(path => path && existsSync(path));
test('IndexedDB serializes two tabs, rotates backups, refuses corrupt saves and preserves native storage',
  { skip: !executablePath && 'Set SPEE_QA_CHROMIUM_PATH for the IndexedDB proof.' }, async () => {
    const browser = await chromium.launch({ executablePath, headless: true, args: ['--disable-dev-shm-usage'] });
    try {
      const session = await browser.newContext();
      await session.route('https://spee.test/**', route =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>SPEE</title>' }));
      async function openTab() {
        const tab = await session.newPage();
        await tab.goto('https://spee.test/');
        await tab.addScriptTag({ content: script });
        await tab.evaluate(() => {
          window.store = window.spee.createSpeeStore('pilot');
          window.initial = window.spee.createSpeeState();
        });
        return tab;
      }
      const a = await openTab(), b = await openTab();
      const native = {
        'yautja-long-hunt.save': 'campaign', 'yautja.isles.profile.v1': 'isles',
        'yautja-long-hunt.the-pit': 'pit', 'yautja.clan-war.rts25d.v244': 'clan',
      };
      await a.evaluate(entries => { for (const [k,v] of Object.entries(entries)) localStorage.setItem(k,v); }, native);
      assert.equal(await a.evaluate(() => window.store.load()), null);
      assert.equal(await b.evaluate(() => window.store.load()), null);
      const save = (tab, time) => tab.evaluate(t =>
        window.store.save({ ...window.initial, time: t }).catch(e => e.message), time);
      const attempts = await Promise.all([save(a, 1), save(b, 2)]);
      assert(attempts.includes(1));
      assert(attempts.some(r => String(r).includes('changé')));
      const winner = attempts[0] === 1 ? 1 : 2;
      assert.equal((await a.evaluate(() => window.store.load())).time, winner);
      assert.equal(await save(a, winner), 1, 'a retried snapshot does not duplicate a receipt');
      await assert.rejects(a.evaluate(async () => {
        const resume = window.store.load();
        const stale = window.store.save({ ...window.initial, time: 12 });
        await resume;
        return stale;
      }), /changé/);

      const revisions = await a.evaluate(async () => {
        const guard = {version:1,guard:30};
        const records = {version:1,entries:{'spee.exo.exposure':guard}};
        const next = { ...window.initial, time: 3, records };
        const first = window.store.save(next);
        next.time++;
        guard.guard=40;
        const second = window.store.save(next);
        next.time++;
        guard.guard=50;
        return Promise.all([first, second]);
      });
      assert.deepEqual(revisions, [2,3]);
      assert.equal((await b.evaluate(() => window.store.load())).time, 4);
      const backup = await a.evaluate(() => window.store.previousCopy());
      assert.equal(JSON.parse(backup).payload.time, 3);
      assert.equal(JSON.parse(backup).payload.records.entries['spee.exo.exposure'].guard,30);

      // Inject failures after the read, both before and after the write request.
      for (const fault of ['QuotaExceededError', 'abort']) {
        const message = await a.evaluate(async mode => {
          const put = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function (...args) {
            if (mode === 'QuotaExceededError') throw new DOMException('Full', mode);
            const request = put.apply(this, args);
            this.transaction.abort();
            return request;
          };
          const records={version:1,entries:{
            'spee.exo.exposure':{version:1,guard:50},
            'spee.exo.first-outing':{version:1,phase:'done',read:0,hurt:0,result:null}
          }};
          try { return await window.store.save({ ...window.initial, time: 5, records }); }
          catch (error) { return error.message; }
          finally { IDBObjectStore.prototype.put = put; }
        }, fault);
        assert.match(message, /insuffisant|indisponible/);
        const intact=await b.evaluate(() => window.store.load());
        assert.equal(intact.time, 4);
        assert.deepEqual(intact.records.entries,{'spee.exo.exposure':{version:1,guard:40}});
        assert.equal(await b.evaluate(() => window.store.previousCopy()), backup);
      }

      const preview = await b.evaluate(t => window.store.previewImport(t), backup);
      assert.equal(preview.state.time, 3);
      assert.deepEqual(await a.evaluate(() => window.store.listSlots()), ['main']);
      const copy = await b.evaluate(t => window.store.importCopy(t), backup);
      assert.notEqual(copy.slotId, 'main');
      assert.equal(copy.state.time, 3);
      assert.equal(copy.state.records.entries['spee.exo.exposure'].guard,30);
      assert.equal((await a.evaluate(id => window.store.load(id), copy.slotId)).time, 3);
      assert.deepEqual(await b.evaluate(() => window.spee.createSpeeStore('other').listSlots()), []);
      assert.equal((await a.evaluate(() => window.store.load())).time, 4);
      assert.deepEqual(await a.evaluate(() => ({ ...localStorage })), native);

      const replaceCurrent = text => b.evaluate(current => new Promise((resolve, reject) => {
        const request = indexedDB.open('yautja.spee');
        request.onsuccess = () => {
          const db = request.result, tx = db.transaction('slots', 'readwrite');
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onabort = () => reject(tx.error);
          tx.objectStore('slots').put({ current, previous: null }, ['pilot','main']);
        };
      }), text);
      const legacy = legacyArchive();
      await replaceCurrent(legacy);
      const upgraded = await a.evaluate(() => window.store.load());
      assert.equal(upgraded.ship.y, 408000);
      assert.equal(await a.evaluate(() => window.store.revision), 7);
      assert.equal(await a.evaluate(state => window.store.save(state), upgraded), 8);
      assert.equal(await a.evaluate(() => window.store.previousCopy()), legacy);
      assert.deepEqual(await a.evaluate(() => window.store.load()), upgraded);

      // A newer client wrote a future header. No implicit downgrade on resume.
      await replaceCurrent('{"schema":"spee/save-v99"}');
      assert.match(await save(a, 6), /changé/);
      await assert.rejects(a.evaluate(() => window.store.load()), /version/);
      await assert.rejects(b.evaluate(() => window.store.load()), /version/);
      assert.match(await save(b, 7), /changé/, 'a failed load does not redirect an autosave to the previous slot');
      assert.equal((await b.evaluate(id => window.store.load(id), copy.slotId)).time, 3);
      assert.deepEqual(await b.evaluate(() => ({ ...localStorage })), native);
    } finally { await browser.close(); }
  });

test('pause menu previews a previous revision, exports JSON, imports on a copy and switches slots',
  { skip: !executablePath && 'Set SPEE_QA_CHROMIUM_PATH for the pause menu proof.' }, async t => {
    const ui = await build({
      stdin: { loader: 'tsx', resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
        import { createRoot } from 'react-dom/client';
        import Archives from './app/game/spee/Archives';
        import { createSpeeStore } from './app/game/spee/storage';
        import { createSpeeState } from './app/game/spee/simulation';
        const store = window.store = createSpeeStore('ui');
        const root = createRoot(document.querySelector('main'));
        function render(state) {
          window.time = state.time;
          root.render(<Archives store={store} state={state} onLoad={render} onBusy={v => window.busy = v} />);
        }
        window.ready = (async () => {
          const state = createSpeeState();
          await store.save(state);
          state.time += 75;
          await store.save(state);
          render(state);
        })();
      ` },
      bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', outdir: 'out',
    });
    const browser = await chromium.launch({ executablePath, headless: true, args: ['--disable-dev-shm-usage'] });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
    page.setDefaultTimeout(5000);
    await page.route('https://spee.test/**', route =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><main></main>' }));
    await page.goto('https://spee.test/');
    await page.addStyleTag({ content: ui.outputFiles.find(file => file.path.endsWith('.css')).text });
    await page.addScriptTag({ content: ui.outputFiles.find(file => file.path.endsWith('.js')).text });
    // Wait for the two actual IndexedDB writes before timing UI interactions.
    await page.evaluate(() => window.ready);
    const click = name => page.getByRole('button', { name, exact: true }).click();
    await click('Version précédente');
    await page.getByRole('heading', { name: /Aperçu .* révision 1/ }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await click('Annuler');
    await page.waitForFunction(() => document.activeElement?.textContent === 'Version précédente');
    assert.deepEqual(await page.evaluate(() => window.store.listSlots()), ['main']);

    const downloaded = page.waitForEvent('download');
    await click('Exporter');
    const file = await downloaded;
    assert.equal(file.suggestedFilename(), 'spee-main-r2.json');
    const input = page.locator('input[type=file]');
    await input.setInputFiles({ name: 'truncated.json', mimeType: 'application/json', buffer: Buffer.from('{') });
    await page.getByRole('alert').waitFor();
    const choosing = page.waitForEvent('filechooser');
    await click('Importer un fichier');
    await (await choosing).setFiles(await file.path());
    await page.getByRole('heading', { name: /Aperçu .* révision 2/ }).waitFor();
    await click('Créer et charger la copie');
    await page.waitForFunction(() => window.store.slotId !== 'main' && !window.busy);
    assert.equal((await page.evaluate(() => window.store.listSlots())).length, 2);
    await page.getByRole('combobox').selectOption('main');
    await click('Charger');
    await page.waitForFunction(() => window.store.slotId === 'main' && !window.busy);
    await click('Version précédente');
    await click('Créer et charger la copie');
    await page.waitForFunction(() => window.time === 0 && !window.busy);
    assert.equal((await page.evaluate(() => window.store.listSlots())).length, 3);
    assert.equal((await page.evaluate(() => window.store.load('main'))).time, 75);
  });

test('v5 retains regional receipts and a live encounter without fabricating a prior herd visit',async()=>{
  const store=createSpeeStore('pilot'),catalog=oldCatalog.replace('local-v1','local-v5');
  const terrain=createTerrain(VERDANT);
  const fields={...createSpeeState(),time:123,physical:123,phase:'foot',visited:true,tracker:true,
    reports:['riviera/route3',VERDANT.id+'/sighting0'],wildlife:createWildlife(terrain),
    player:{x:0,y:terrain.floor(0,8),z:8},ship:{x:0,y:terrain.height(0,0),z:0}};
  delete fields.herd;
  delete fields.wildlife.herd;
  const {migrated,state}=await store.previewImport(legacyArchive(catalog,fields));
  assert(migrated);
  assert.equal(state.herd,null);
  assert.equal(state.wildlife.herd.members.length,18);
  assert.equal(state.wildlife.herd.visits,0);
  assert.deepEqual(state.reports,fields.reports);
  const old=structuredClone(state);
  delete old.herd;
  delete old.wildlife.herd;
  assert.deepEqual(old,fields);
  for(const changes of [{herd:null},{wildlife:{...fields.wildlife,herd:{}}},{reports:['viaduc/survey']}]){
    await assert.rejects(store.previewImport(legacyArchive(catalog,{...fields,...changes})),/invalides/);
  }
  assert.equal((await store.previewImport(await store.exportSave(state))).migrated,false);
});

test('mission exports keep the sealed cargo, receipt history and spent vouchers together',async()=>{
  const state=createSpeeState();
  state.phase='space';
  state.space=newSpace({lat:43.72,lon:7.42});
  const origins=STAR_SYSTEMS.flatMap(s=>s.bodies.filter(b=>b.kind==='station').map(b=>b.id));
  const freight={aboard:origins[0],delivered:origins.slice(1,3),used:1};
  state.space.charts={observations:{},completed:[],freight};
  const store=createSpeeStore('freight');
  const data=await store.exportSave(state);
  const loaded=(await store.previewImport(data)).state;
  store.cancelImport();
  assert.deepEqual(loaded.space.charts.freight,freight);
  freight.aboard=origins[1];
  await assert.rejects(store.exportSave(state));
  freight.aboard=null;
  freight.used=3;
  await assert.rejects(store.exportSave(state));
});
