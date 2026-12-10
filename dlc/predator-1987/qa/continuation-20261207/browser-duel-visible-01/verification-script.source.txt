/** Candidate 7: real inputs, native artwork, scene transitions, and host pause. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildArchiveDlcFiles } from '../../../../scripts/prepare-archive-dlc-runtime.mjs';

const require = createRequire(import.meta.url), { chromium } = require('playwright-core');
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..'), packRoot = resolve(here, '../../v0.4.0');
const output = resolve(process.argv[2] || resolve(here, 'browser-scenes-01'));
const scope = process.argv[3] || 'all';
assert.ok(['all', 'duel'].includes(scope), 'Supported scopes: all, duel.');
assert.ok(!existsSync(resolve(output, 'scene-continuation-report.json')), 'Choose a new directory; preserve previous receipts.');
await mkdir(output, { recursive: true });
const digest = value => createHash('sha256').update(value).digest('hex');
const trackedSources = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-manifest.json',
  'src/art-runtime.mjs', 'src/art-sequences.json', 'src/browser-engine.js', 'src/game-data.json',
  'src/progress.mjs', 'src/styles.css', 'src/template.html', 'scripts/build.mjs'];
const sourceHashes = async () => Object.fromEntries(await Promise.all(trackedSources.map(async path => [path, digest(await readFile(resolve(packRoot, path)))])));
const sourcesBefore = await sourceHashes();
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
assert.equal(build.version, '0.4.0-candidate.7');
assert.equal(build.delivery, 'relative-images');
const standalone = await readFile(resolve(packRoot, build.entry));
assert.equal(digest(standalone), build.htmlSha256);
const catalogue = JSON.parse(await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json'), 'utf8'));
const installed = await buildArchiveDlcFiles(catalogue.find(value => value.id === 'predator-1987'), repo);
const installedRoot = await mkdtemp(resolve(tmpdir(), 'predator-continuation-20261207-'));
const installedPaths = new Map();
for (const [path, bytes] of installed) {
  const destination = resolve(installedRoot, path);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes);
  installedPaths.set(path, destination);
}
installed.clear();
const runtimeImages = new Map(build.assets.map(asset => ['/' + asset.runtimePath, resolve(packRoot, asset.runtimePath)]));
const checks = [], captures = [], states = [], errors = [], httpFailures = [];
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  let bytes, servedPath, type = 'text/html';
  if (path === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  if (path === '/standalone') bytes = standalone;
  else if (runtimeImages.has(path)) { servedPath = runtimeImages.get(path); type = 'image/webp'; }
  else if (path === '/harness') bytes = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id="reader" style="border:0;width:100vw;height:100dvh" src="/installed/index.html?owner=predator-continuation-qa"></iframe></body></html>';
  else if (path.startsWith('/installed/')) {
    const relative = path.slice('/installed/'.length); servedPath = installedPaths.get(relative);
    type = relative.endsWith('.webp') ? 'image/webp' : relative.endsWith('.js') ? 'text/javascript' : relative.endsWith('.json') ? 'application/json' : 'text/html';
  }
  if (bytes === undefined && !servedPath) { response.writeHead(404); response.end('Not found'); return; }
  response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  if (servedPath) createReadStream(servedPath).pipe(response); else response.end(bytes);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const executablePath = process.env.PREDATOR_CHROMIUM_PATH || [chromium.executablePath(), '/tmp/chromium', '/usr/bin/chromium'].find(path => existsSync(path));
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
const page = await context.newPage();
page.on('pageerror', error => errors.push(String(error)));
page.on('response', response => { if (response.status() >= 400) httpFailures.push({ path: new URL(response.url()).pathname, status: response.status() }); });
const snapshot = target => target.evaluate(() => window.Predator1987ReadOnly.snapshot());
const ready = target => target.waitForFunction(() => document.body.dataset.artReady === 'true');
const drawn = (id, target = page) => target.waitForFunction(id => window.Predator1987ReadOnly.snapshot().drawnAssets.includes(id), id, { timeout: 5000 });
const step = (index, target = page) => target.waitForFunction(index => window.Predator1987ReadOnly.snapshot().stepIndex === index, index, { timeout: 15000 });
async function check(label, run) {
  if (scope === 'duel' && !label.startsWith('Predator duel')) return;
  await run(); checks.push(label); console.log('PASS ' + label);
}
async function moveTo(target, x) {
  const before = await snapshot(target), forward = before.x < x;
  if (Math.abs(before.x - x) < 8) return;
  const key = forward ? 'd' : 'q';
  await page.keyboard.down(key);
  try {
    await target.waitForFunction(({ x, forward }) => {
      const state = window.Predator1987ReadOnly.snapshot(); return forward ? state.x >= x : state.x <= x;
    }, { x, forward }, { timeout: 20000 });
  } finally { await page.keyboard.up(key); }
  await page.waitForTimeout(70);
}
async function capture(name, target = page) {
  const filename = name + '.png', before = await snapshot(target);
  await page.screenshot({ path: resolve(output, filename) });
  captures.push(filename); states.push({ capture: filename, before, after: await snapshot(target) });
}
async function openChapter(id, target = page) {
  await page.keyboard.press('Escape');
  await target.locator('[data-campaign="' + (id.startsWith('H') ? 'human' : 'predator') + '"]').click();
  await target.locator('.chapterPick').filter({ hasText: id + ' ·' }).click();
  await target.waitForFunction(id => window.Predator1987ReadOnly.snapshot().chapterId === id, id);
}

let failure;
try {
  await page.goto(base + '/standalone'); await ready(page);
  await check('150 delivered images decode; 2 articulated sheets retain 12 cells', async () => {
    const state = await snapshot(page);
    assert.equal(state.art.length, 150); assert.ok(state.art.every(asset => asset.status === 'ready'));
    assert.equal(build.articulatedSequenceCount, 2); assert.equal(build.articulatedFrameCount, 12);
  });
  await check('Briefing photographs sit on the desk and gain a readable detail; the cable belongs to the briefing', async () => {
    await openChapter('H01'); await moveTo(page, 1180);
    await drawn('recon-photographs'); await drawn('briefing-hanging-cable');
    const before = await snapshot(page), photos = before.drawnSprites.filter(s => s.id === 'recon-photographs');
    assert.equal(photos.length, 2); assert.ok(photos.some(s => s.layer === 'detail'));
    await capture('01-briefing-photographs-cable');
    await page.keyboard.press('e'); await step(1);
    const after = await snapshot(page);
    assert.ok(!after.drawnAssets.includes('recon-photographs')); assert.ok(!after.drawnAssets.includes('briefing-hanging-cable'));
  });
  await check('Camp storage crates render on the ground without claiming their contents', async () => {
    await openChapter('H05');
    for (const [x, targetKills] of [[800, 3], [1400, 6], [2000, 9], [2600, 12]]) {
      await moveTo(page, x);
      for (let shot = 0; shot < 8 && (await snapshot(page)).kills < targetKills; shot++) await page.keyboard.press('j');
      assert.ok((await snapshot(page)).kills >= targetKills);
    }
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic === null, null, { timeout: 10000 });
    await moveTo(page, 2700); await drawn('camp-storage-crates-stack');
    await capture('02-camp-storage-crates');
  });
  await check('Human barrage emits a puff on a real shot, then replaces the forest only after the firing phase', async () => {
    await openChapter('H08'); await moveTo(page, 820); await step(1);
    let state = await snapshot(page);
    assert.ok(state.drawnAssets.includes('jungle-background')); assert.ok(!state.drawnAssets.includes('barrage-aftermath-background'));
    const ammunition = state.ammo;
    await page.keyboard.press('j'); await drawn('barrage-smoke-puff');
    assert.equal((await snapshot(page)).ammo, ammunition - 1);
    await capture('03-human-barrage-shot');
    await step(2); await moveTo(page, 2150);
    for (const id of ['barrage-aftermath-background', 'barrage-smoke-haze', 'barrage-cut-palm']) await drawn(id);
    state = await snapshot(page); assert.ok(!state.drawnAssets.includes('jungle-background'));
    await capture('04-human-barrage-aftermath');
  });
  await check('Anna carries gathered vines during daylight preparation and returns to her ordinary pose afterwards', async () => {
    await openChapter('H09');
    assert.ok(!(await snapshot(page)).drawnAssets.includes('anna-gathered-vines'));
    await step(1); await moveTo(page, 1050); await drawn('anna-gathered-vines');
    await capture('05-anna-daylight-vines');
    await page.keyboard.press('f'); await step(2); await moveTo(page, 1710);
    await drawn('anna-gathered-vines'); await page.keyboard.press('f'); await step(3);
    await page.waitForTimeout(80);
    assert.ok(!(await snapshot(page)).drawnAssets.includes('anna-gathered-vines'));
  });
  await check('Dutch uses wet guard, ground-only root crawl, and a movement-only final running pose', async () => {
    await openChapter('H15'); await moveTo(page, 1100);
    for (let shot = 0; shot < 3; shot++) await page.keyboard.press('j');
    await step(2); await moveTo(page, 1780); await drawn('dutch-duel-wet');
    assert.ok(!(await snapshot(page)).drawnAssets.includes('dutch-extraction'));
    await capture('06-dutch-wet-duel');
    await page.keyboard.press('e'); await step(3); await moveTo(page, 1520);
    await drawn('dutch-root-crawl');
    await page.keyboard.down('z'); await page.waitForTimeout(160); await page.keyboard.up('z');
    assert.equal((await snapshot(page)).lane, 0, 'Crawling must remain on the ground beneath the roots.');
    await capture('07-dutch-beneath-roots');
    await moveTo(page, 1780); await capture('08-dutch-root-exit');
    await moveTo(page, 2260); await page.keyboard.press('e'); await step(4);
    await page.keyboard.down('d');
    try { await drawn('dutch-final-run'); await capture('09-dutch-final-run'); }
    finally { await page.keyboard.up('d'); }
    await page.waitForTimeout(100);
    const stopped = await snapshot(page);
    assert.ok(!stopped.drawnAssets.includes('dutch-final-run')); assert.ok(stopped.drawnAssets.includes('dutch-extraction'));
    await capture('10-dutch-rest-after-running');
  });
  await check('Predator duel retains Dutch alive in wet guard and never gives the distant target a root crawl', async () => {
    await openChapter('P12'); await step(1); await moveTo(page, 700); await page.keyboard.press('k');
    await step(2); await drawn('dutch-duel-wet');
    let state = await snapshot(page); assert.ok(state.targets.find(t => t.id === 'dutch').alive);
    await capture('11-predator-duel-wet-dutch');
    await moveTo(page, 1650); await page.keyboard.press('e'); await step(3);
    await moveTo(page, 900); await page.keyboard.press('j'); await step(4);
    await drawn('dutch-duel-wet'); state = await snapshot(page);
    assert.ok(!state.drawnAssets.includes('dutch-root-crawl')); assert.ok(state.targets.find(t => t.id === 'dutch').alive);
    assert.ok(!state.trophies.includes('dutch'));
    await moveTo(page, 700); await capture('11b-predator-unmasked-visible-duel');
  });
  await check('Installed reader shows deterministic NPC barrage, preserves it under host pause, and resumes to aftermath', async () => {
    await page.goto(base + '/harness');
    const frame = page.frames().find(frame => frame.url().includes('/installed/')); assert.ok(frame); await ready(frame);
    await openChapter('P05', frame); await moveTo(frame, 1340); await drawn('barrage-smoke-puff', frame);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(true));
    const before = await snapshot(frame), puffs = before.drawnSprites.filter(s => s.id === 'barrage-smoke-puff');
    assert.ok(puffs.length > 0);
    await capture('12-installed-barrage-paused', frame);
    await page.keyboard.down('d'); await page.waitForTimeout(900); await page.keyboard.up('d');
    const paused = await snapshot(frame);
    assert.equal(paused.x, before.x); assert.equal(paused.stepIndex, before.stepIndex);
    assert.deepEqual(paused.drawnSprites.filter(s => s.id === 'barrage-smoke-puff'), puffs);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(false));
    await step(1, frame); await moveTo(frame, 2180);
    for (const id of ['barrage-aftermath-background', 'barrage-smoke-haze', 'barrage-cut-palm']) await drawn(id, frame);
    await capture('13-installed-barrage-aftermath', frame);
  });
  assert.deepEqual(errors, []); assert.deepEqual(httpFailures, []);
  checks.push('No browser exception or failed image request');
} catch (error) { failure = String(error.stack || error); await capture('failure').catch(() => {}); }
finally {
  const sourcesAfter = await sourceHashes(), stable = JSON.stringify(sourcesBefore) === JSON.stringify(sourcesAfter);
  if (!stable) failure ||= 'Source files changed during browser verification.';
  const report = { review: 'predator-1987-scene-continuation-20261207', scope, generatedAt: new Date().toISOString(),
    version: build.version, htmlSha256: build.htmlSha256, totalAssetCount: build.totalAssetCount,
    browserVersion: browser.version(), executablePath, sourceHashesBefore: sourcesBefore, sourceHashesAfter: sourcesAfter,
    sourceStable: stable, checks, captures, states, errors, httpFailures, failure, passed: !failure,
    limitations: ['Real desktop keyboard/click inputs; no full campaign playthrough or physical mobile-device test.',
      'Still poses and procedural presentation effects do not certify articulated animation or canonical 1:1 fidelity.',
      'Dutch H15:0 still uses the generic attack mechanics; no missing bow generation was retried.'] };
  await writeFile(resolve(output, 'scene-continuation-report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'asset-build.source.json'), JSON.stringify(build, null, 2) + '\n');
  await writeFile(resolve(output, 'verification-script.source.txt'), await readFile(fileURLToPath(import.meta.url)));
  await browser.close(); await new Promise(resolve => server.close(resolve)); await rm(installedRoot, { recursive: true, force: true });
  console.log(JSON.stringify({ passed: !failure, checks: checks.length, captures: captures.length, htmlSha256: build.htmlSha256, failure }));
}
if (failure) process.exitCode = 1;
