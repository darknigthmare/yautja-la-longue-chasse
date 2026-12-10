import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { buildPredatorDlc } from '../dlc/predator-1987/v0.4.0/scripts/build.mjs';
import { buildArchiveDlcFiles, prepareArchiveDlcRuntime } from '../scripts/prepare-archive-dlc-runtime.mjs';

const require = createRequire(import.meta.url), sharp = require('sharp');
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(repo, 'dlc/predator-1987/v0.4.0/src');
const digest = value => createHash('sha256').update(value).digest('hex');

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'predator-folder-packaging-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const packRoot = join(root, 'source');
  await mkdir(join(packRoot, 'src'), { recursive: true });
  await mkdir(join(packRoot, 'assets'), { recursive: true });
  // Include opaque, partially transparent and fully transparent pixels in the fixture.
  const pixels = Buffer.from([240, 20, 30, 255, 35, 120, 25, 128, 12, 210, 230, 0, 40, 50, 60, 255]);
  const png = await sharp(pixels, { raw: { width: 2, height: 2, channels: 4 } }).png().toBuffer();
  await writeFile(join(packRoot, 'assets/sample-art.png'), png);
  await writeFile(join(packRoot, 'src/game-data.json'), JSON.stringify({ title: 'Packaging fixture', version: 'test-1' }));
  await writeFile(join(packRoot, 'src/art-manifest.json'), JSON.stringify({ assets: [
    { id: 'sample-art', path: 'assets/sample-art.png', sha256: digest(png), status: 'generated-candidate' },
  ] }));
  for (const name of ['art-runtime.mjs', 'film-completion.mjs', 'progress.mjs']) await copyFile(join(source, name), join(packRoot, 'src', name));
  await writeFile(join(packRoot, 'src/styles.css'), 'body{margin:0}');
  await writeFile(join(packRoot, 'src/template.html'), '<!doctype html><html><head><title>__TITLE__</title><style>__CSS__</style></head><body><canvas></canvas><script>window.__GAME_DATA__=__DATA__;window.__PREDATOR_ART_MANIFEST__=__ART_MANIFEST__;window.__PREDATOR_ART_SOURCES__=__ART_SOURCES__;</script><script>__MODULES__</script><script>__ENGINE__</script></body></html>');
  await writeFile(join(packRoot, 'src/browser-engine.js'), 'window.__packagingBank=window.__PREDATOR_ART_API__.createSpriteBank(window.__PREDATOR_ART_MANIFEST__,window.__PREDATOR_ART_SOURCES__);window.__packagingBank.ready.then(()=>{window.__packagingStatus=window.__packagingBank.summary();document.body.dataset.packagingReady="true";});');
  const pack = { id: 'packaging-test', version: 'test-1', sourceRoot: 'source', entry: 'JOUER_PREDATOR_1987.html', include: [] };
  const build = await buildPredatorDlc({ root: packRoot });
  return { root, packRoot, pack, build, png };
}

test('the folder build retains native PNGs and declares exact local WebP bytes without base64 payloads', async t => {
  const { packRoot, pack, build, png } = await fixture(t);
  const html = await readFile(join(packRoot, pack.entry), 'utf8');
  assert.doesNotMatch(html, /data:image\//);
  assert.match(html, /name="yautja-runtime-manifest" content="ASSET_BUILD.json"/);
  const window = {};
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  runInNewContext(scripts[0][1], { window });
  runInNewContext(scripts[1][1], { window });
  assert.deepEqual({ ...window.__PREDATOR_ART_SOURCES__ }, { 'sample-art': 'runtime-assets/sample-art.webp' });
  const film = window.__PREDATOR_FILM_COMPLETION_API__;
  assert.equal(film.advanceVultureFlight(undefined, { chapterId: 'H03', playerX: 1040 }), 0);
  const treatment = film.completeFilmArtPlan({}, {}, {}, { cinematic: 'hunter-treatment' });
  assert.ok(treatment.props.some(prop => prop.asset === 'medical-surgical-clamp' && prop.depth === 'cinematic'
    && prop.attachment.asset === 'medical-kit-empty'),
    'The real film completion module is exported and usable in the copied HTML package.');
  assert.equal(build.delivery, 'relative-images');
  assert.equal(build.htmlBytes, Buffer.byteLength(html));
  assert.equal(build.htmlSha256, digest(html));
  assert.equal(build.totalRuntimeBytes, build.htmlBytes + build.runtimeAssetBytes);
  assert.equal(build.files.length, 2);
  for (const record of build.files) {
    const bytes = await readFile(join(packRoot, record.path));
    assert.equal(bytes.length, record.bytes, record.path);
    assert.equal(digest(bytes), record.sha256, record.path);
  }
  assert.deepEqual(await readFile(join(packRoot, 'assets/sample-art.png')), png);
  const again = await buildPredatorDlc({ root: packRoot });
  assert.equal(again.assets[0].runtimeSha256, build.assets[0].runtimeSha256, 'unchanged runtime bytes are reusable');
  assert.deepEqual(await readFile(join(packRoot, 'assets/sample-art.png')), png);
});

test('Mausoleum preparation copies only receipted local images and records sizes and hashes', async t => {
  const { root, packRoot, pack, build } = await fixture(t);
  await writeFile(join(packRoot, 'runtime-assets/unlisted.webp'), 'unused old output');
  const files = await buildArchiveDlcFiles(pack, root);
  assert.equal(files.has('assets/sample-art.png'), false);
  assert.equal(files.has('runtime-assets/unlisted.webp'), false);
  assert.equal(files.has('ASSET_BUILD.json'), true);
  assert.equal(digest(files.get('runtime-assets/sample-art.webp')), build.assets[0].runtimeSha256);
  assert.doesNotMatch(String(files.get('index.html')), /<script\b[^>]*>\s*window\./);
  const receipt = JSON.parse(files.get('installed.json'));
  for (const record of receipt.files) {
    assert.equal(Buffer.byteLength(files.get(record.path)), record.bytes, record.path);
    assert.equal(digest(files.get(record.path)), record.sha256, record.path);
  }
  const withExplicitInclude = await buildArchiveDlcFiles({ ...pack, include: ['runtime-assets/sample-art.webp'] }, root);
  assert.equal(digest(withExplicitInclude.get('runtime-assets/sample-art.webp')), build.assets[0].runtimeSha256);
});

test('changed runtime image bytes cannot replace a working installed reader', async t => {
  const { root, packRoot, pack } = await fixture(t), outputRoot = join(root, 'installed');
  await prepareArchiveDlcRuntime({ root, outputRoot, catalogue: [pack] });
  const installedPath = join(outputRoot, pack.id, 'runtime-assets/sample-art.webp');
  const working = await readFile(installedPath);
  const corrupt = Buffer.from(working); corrupt[corrupt.length - 1] ^= 1;
  await writeFile(join(packRoot, 'runtime-assets/sample-art.webp'), corrupt);
  await assert.rejects(() => prepareArchiveDlcRuntime({ root, outputRoot, catalogue: [pack] }), /runtime image does not match its receipt/);
  assert.deepEqual(await readFile(installedPath), working);
});

test('stale player receipts and escaping dependency paths fail before packaging', async t => {
  const { root, packRoot, pack, build } = await fixture(t);
  const entryPath = join(packRoot, pack.entry), html = await readFile(entryPath);
  await writeFile(entryPath, Buffer.concat([html, Buffer.from('\nchanged')]));
  await assert.rejects(() => buildArchiveDlcFiles(pack, root), /player does not match its runtime receipt/);
  await writeFile(entryPath, html);
  build.files.push({ path: '../outside.webp', bytes: 1, sha256: '0'.repeat(64) });
  await writeFile(join(packRoot, 'ASSET_BUILD.json'), JSON.stringify(build));
  await assert.rejects(() => buildArchiveDlcFiles(pack, root), /invalid local runtime image path/);
});

test('both the offline folder and the installed reader decode local images through file URLs', async t => {
  const { chromium } = require('playwright-core');
  const candidates = process.env.PREDATOR_CHROMIUM_PATH ? [process.env.PREDATOR_CHROMIUM_PATH] : [chromium.executablePath(), '/usr/bin/chromium'];
  const executablePath = candidates.find(path => existsSync(path) && spawnSync(path, ['--version'], { stdio: 'ignore', timeout: 5000 }).status === 0);
  if (!executablePath) {
    assert.ok(!process.env.PREDATOR_CHROMIUM_PATH, 'PREDATOR_CHROMIUM_PATH must point to a working browser');
    t.skip('Chromium is required for the file:// packaging smoke test'); return;
  }
  const { root, packRoot, pack } = await fixture(t), copiedFolder = join(root, 'offline-copy');
  await mkdir(join(copiedFolder, 'runtime-assets'), { recursive: true });
  await copyFile(join(packRoot, pack.entry), join(copiedFolder, pack.entry));
  await copyFile(join(packRoot, 'runtime-assets/sample-art.webp'), join(copiedFolder, 'runtime-assets/sample-art.webp'));
  const outputRoot = join(root, 'installed');
  await prepareArchiveDlcRuntime({ root, outputRoot, catalogue: [pack] });
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  t.after(() => browser.close());
  const context = await browser.newContext();
  await context.addInitScript(() => { window.fetch = () => { throw new Error('Offline image packaging must not require fetch'); }; });
  const page = await context.newPage(), requests = [], errors = [];
  page.on('request', request => requests.push(request.url()));
  page.on('pageerror', error => errors.push(String(error)));
  for (const entry of [pathToFileURL(join(copiedFolder, pack.entry)).href,
    pathToFileURL(join(outputRoot, pack.id, 'index.html')).href + '?owner=packaging-test-owner']) {
    await page.goto(entry);
    await page.waitForFunction(() => document.body.dataset.packagingReady === 'true');
    const status = await page.evaluate(() => window.__packagingStatus);
    assert.deepEqual(status.map(image => ({ id: image.id, status: image.status, width: image.width, height: image.height })), [
      { id: 'sample-art', status: 'ready', width: 2, height: 2 },
    ]);
  }
  assert.equal(requests.filter(url => url.endsWith('/runtime-assets/sample-art.webp')).length, 2);
  assert.ok(requests.every(url => url.startsWith('file:')), 'the copied packages require no network resources');
  assert.deepEqual(errors, []);
});
