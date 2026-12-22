/** Offline QA only. YAUTJA_BASE_DIR is an extracted, read-only producer, not an installation. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, realpathSync, rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openBaseA03} from '../app/game/spee/adapters/base/readOnlyA03.ts';

const sha256 = data => createHash('sha256').update(data).digest('hex');
const report = {ok: false, node: process.version};

function freshExport(base, consumer) {
  const temp = realpathSync(tmpdir());
  assert(temp !== base && !temp.startsWith(base + sep), 'os.tmpdir() dans YAUTJA_BASE_DIR');
  const dir = mkdtempSync(join(temp, 'spee-base-a03-'));
  try {
    const file = join(dir, 'snapshot.json');
    execFileSync(process.execPath, [join(base, 'scripts/export.mjs'), '--consumer', consumer, '--out', file],
      {cwd: dir, stdio: 'pipe'});
    return readFileSync(file);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
}

// No disk bundle, server or game page. A locally fulfilled secure origin enables Web Crypto.
async function chromiumBench(base, bytes, pin, keys, expected) {
  const require = createRequire(import.meta.url);
  const {chromium} = require('playwright');
  const ts = require('typescript');
  const source = readFileSync(new URL('../app/game/spee/adapters/base/readOnlyA03.ts', import.meta.url), 'utf8');
  const adapter = ts.transpileModule(source, {compilerOptions: {
    module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022,
  }}).outputText;
  const moduleUrl = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({offline: true, serviceWorkers: 'block'});
    const origin = 'https://a03.invalid/';
    let requests = 0;
    await page.route('**/*', route => {
      if (route.request().url() === origin && route.request().isNavigationRequest()) {
        return route.fulfill({contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">'});
      }
      requests++;
      return route.abort();
    });
    await page.goto(origin);
    const result = await page.evaluate(async ({adapter, producer, payload, pin, keys}) => {
      const {openBaseA03} = await import(adapter);
      const {createRegistry} = await import(producer);
      const good = Uint8Array.from(atob(payload), c => c.charCodeAt(0));
      const bad = good.slice();
      bad[1] = 32; // Same length and JSON, different bytes.
      let active;
      const read = () => keys.map(key => active?.resolve(key) ?? {...key, status: 'unmapped', candidates: [], relations: []});
      async function rejectCopy() {
        try {
          active = await openBaseA03(bad, pin, createRegistry);
        } catch (error) {
          if (error.message === 'A03: file.sha256') return;
          throw error;
        }
        throw Error('Copie altérée acceptée');
      }
      await rejectCopy();
      const cold = read();
      active = await openBaseA03(good, pin, createRegistry);
      const previous = active, before = read();
      await rejectCopy();
      return {offline: !navigator.onLine, cold, before, after: read(), retained: previous === active,
        versions: [previous.version, active.version]};
    }, {adapter: moduleUrl(adapter), producer: moduleUrl(readFileSync(join(base, 'src/index.mjs'))),
      payload: bytes.toString('base64'), pin, keys});
    assert(result.offline && result.retained);
    assert.equal(requests, 0);
    assert.deepEqual(result.cold, keys.map(key => ({...key, status: 'unmapped', candidates: [], relations: []})));
    assert.deepEqual(result.before, expected);
    assert.deepEqual(result.after, expected);
    return {version: browser.version(), offline: result.offline, requests, cold: result.cold.map(r => r.status),
      retained: result.retained, versions: result.versions};
  } finally {
    await browser.close();
  }
}

async function run() {
  if (!process.env.YAUTJA_BASE_DIR?.trim()) throw Error('YAUTJA_BASE_DIR manquant');
  const base = realpathSync(process.env.YAUTJA_BASE_DIR);
  const pin = JSON.parse(readFileSync(new URL('../tests/fixtures/spee-base-a03.lock.json', import.meta.url), 'utf8'));
  report.base_sha = pin.base_sha;
  // The extraction has no .git. Check the Git blob IDs before executing any producer code.
  for (const [path, expected] of Object.entries(pin.producer_blobs)) {
    const data = readFileSync(join(base, path));
    const blob = createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
    assert.equal(blob, expected, `Blob Base divergent : ${path}`);
  }
  report.producer_blobs = Object.keys(pin.producer_blobs).length;
  const {validateLocal} = await import(pathToFileURL(join(base, 'scripts/validate.mjs')));
  const {d, errors} = validateLocal();
  assert.deepEqual(errors, []);
  const {dataset_sha256, ...corpus} = d;
  // scripts/lib.mjs hashes the ordered, unfiltered dataset BEFORE attaching its digest.
  report.dataset_sha256 = sha256(JSON.stringify(corpus, null, 2) + '\n');
  assert.equal(report.dataset_sha256, pin.dataset_sha256);
  assert.equal(report.dataset_sha256, dataset_sha256);

  const {consumer} = pin.options;
  const bytes = freshExport(base, consumer);
  report.file = {bytes: bytes.length, sha256: sha256(bytes)};
  assert.equal(report.file.bytes, pin.file.bytes);
  assert.equal(report.file.sha256, pin.file.sha256);
  assert(bytes.equals(readFileSync(join(base, pin.file.path))), 'Export versionné différent de l’export neuf');
  report.identical_to_published_file = true;
  const {schema, sources, works, entities, bindings, relations} = JSON.parse(bytes);
  report.schema = schema;
  report.counts = {entities: entities.length, works: works.length, sources: sources.length,
    bindings: bindings.length, local_keys: new Set(bindings.map(b => b.local_id)).size, relations: relations.length};
  report.source_ids_without_publisher = sources.filter(s => s.publisher === undefined).map(s => s.id);
  assert.deepEqual(report.source_ids_without_publisher, pin.source_ids_without_publisher);

  const {createRegistry} = await import(pathToFileURL(join(base, 'src/index.mjs')));
  const reader = await openBaseA03(bytes, pin, createRegistry);
  report.collection = pin.collection;
  const keys = pin.expectations.map(({local_id}) => ({consumer, collection: pin.collection, local_id}));
  assert.equal(keys.length, 3);
  assert.equal(new Set(keys.map(key => key.local_id)).size, 3);
  const expected = pin.expectations.map((item, i) => ({...keys[i], ...item}));
  const actual = keys.map(key => reader.resolve(key));
  assert.deepEqual(actual, expected);
  report.version = reader.version;
  report.options = pin.options;
  report.results = actual.map(({local_id, status, candidates, relations}) => ({local_id, status,
    candidates: candidates.map(({id, verification, binding_id}) => ({id, verification, binding_id})), relations}));

  const altered = Buffer.from(bytes);
  assert.equal(altered[1], 10);
  altered[1] = 32; // Replace the opening LF with a space: even the parsed object is identical.
  await assert.rejects(openBaseA03(altered, pin, createRegistry), {message: 'A03: file.sha256'});
  report.tampered_copy_rejected = true;
  report.chromium = await chromiumBench(base, bytes, pin, keys, expected);
  report.ok = true;
}

try {
  await run();
} catch (error) {
  report.error = error.message;
  process.exitCode = 1;
}
console.log(JSON.stringify(report, null, 2));
