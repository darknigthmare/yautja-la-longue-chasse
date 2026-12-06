/** Targeted follow-up to browser-pass-03. No state injection; real keys/clicks. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url), { chromium } = require('playwright-core');
const here = dirname(fileURLToPath(import.meta.url)), packRoot = resolve(here, '../../v0.4.0');
const output = resolve(process.argv[2] || resolve(here, 'browser-visual-final'));
await mkdir(output, { recursive: true });
const digest = value => createHash('sha256').update(value).digest('hex');
const paths = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-manifest.json', 'src/art-runtime.mjs',
  'src/browser-engine.js', 'src/game-data.json', 'src/styles.css'];
const hashes = async () => Object.fromEntries(await Promise.all(paths.map(async path => [path, digest(await readFile(resolve(packRoot, path)))])));
const sourceHashes = await hashes();
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
assert.equal(sourceHashes[build.entry], build.htmlSha256);
const files = new Map([['/', { path: build.entry, type: 'text/html' }],
  ...build.assets.map(asset => ['/' + asset.runtimePath, { path: asset.runtimePath, type: 'image/webp' }])]);
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  const file = files.get(path);
  if (!file) { response.writeHead(404); response.end('Not found'); return; }
  response.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': 'no-store' });
  createReadStream(resolve(packRoot, file.path)).pipe(response);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const executablePath = process.env.PREDATOR_CHROMIUM_PATH
  || [chromium.executablePath(), '/tmp/chromium', '/usr/bin/chromium'].find(path => existsSync(path));
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
const page = await context.newPage();
const checks = [], states = [], errors = [], httpFailures = [], captures = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('response', response => { if (response.status() >= 400) httpFailures.push({ path: new URL(response.url()).pathname, status: response.status() }); });
const snapshot = () => page.evaluate(() => window.Predator1987ReadOnly.snapshot());
const drawn = id => page.waitForFunction(id => window.Predator1987ReadOnly.snapshot().drawnAssets.includes(id), id);
const notDrawn = id => page.waitForFunction(id => !window.Predator1987ReadOnly.snapshot().drawnAssets.includes(id), id);
async function check(label, run) { await run(); checks.push(label); console.log('PASS ' + label); }
async function capture(name) {
  const file = name + '.png'; await page.screenshot({ path: resolve(output, file) });
  captures.push(file); states.push({ capture: file, ...await snapshot() });
}
async function openChapter(id) {
  await page.keyboard.press('Escape');
  await page.locator('[data-campaign="' + (id.startsWith('H') ? 'human' : 'predator') + '"]').click();
  await page.locator('.chapterPick').filter({ hasText: id + ' ·' }).click();
  await page.waitForFunction(id => window.Predator1987ReadOnly.snapshot().chapterId === id, id);
}
async function moveTo(x) {
  const before = await snapshot(), forward = before.x < x, key = forward ? 'd' : 'q';
  if (Math.abs(before.x - x) < 8) return;
  await page.keyboard.down(key);
  try { await page.waitForFunction(({ x, forward }) => {
    const state = window.Predator1987ReadOnly.snapshot(); return forward ? state.x >= x : state.x <= x;
  }, { x, forward }, { timeout: 20000 }); }
  finally { await page.keyboard.up(key); }
  await page.waitForTimeout(100);
}
async function changeLane(target) {
  const before = await snapshot(), key = target > before.lane ? 'z' : 's';
  if (target === before.lane) return;
  await page.keyboard.down(key);
  try { await page.waitForFunction(target => window.Predator1987ReadOnly.snapshot().lane === target, target); }
  finally { await page.keyboard.up(key); }
}
function assertNetRopes(state) {
  const ropes = state.drawnLinks.filter(link => link.id.startsWith('net-suspension-'));
  assert.equal(ropes.length, 2);
  assert.ok(ropes.every(link => Math.min(link.from.y, link.to.y) <= 0), 'Both suspension ropes reach the upper frame edge');
  assert.ok(ropes.every(link => Math.max(link.from.y, link.to.y) > 200), 'The ropes connect to the visible net');
}
let failure;
try {
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  await page.waitForFunction(() => document.body.dataset.artReady === 'true');
  const loaded = await page.evaluate(() => window.__PREDATOR_ART_STATUS__);
  assert.equal(loaded.length, build.totalAssetCount); assert.ok(loaded.every(asset => asset.status === 'ready'));
  await check('Ground net scenery hides the traversal beam; canopy movement renders it beneath the player', async () => {
    await openChapter('P06'); await moveTo(1100); await drawn('trap-net'); await notDrawn('log-bridge');
    assertNetRopes(await snapshot()); await capture('01-ground-net-without-beam');
    await changeLane(2); await drawn('log-bridge'); await capture('02-canopy-traversal-beam');
    await changeLane(0); await notDrawn('log-bridge');
  });
  await check('Occupied and torn nets retain suspension ropes outside the frame without a ground beam', async () => {
    await moveTo(1490); await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().netCaptured);
    await drawn('trap-net-occupied'); await notDrawn('log-bridge');
    const state = await snapshot(); assert.equal(state.lane, 0); assert.ok(!state.drawnAssets.includes('jungle-hunter'));
    assertNetRopes(state); await capture('03-occupied-net-without-beam');
    await page.keyboard.press('e'); await drawn('trap-net-torn'); await notDrawn('log-bridge');
    assert.equal((await snapshot()).netCaptured, false); assertNetRopes(await snapshot()); await capture('04-torn-net-without-beam');
  });
  await check('Ground duel preserves the shelter, stakes and suspended counterweight without the traversal beam', async () => {
    await openChapter('P12');
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, { timeout: 12000 });
    await moveTo(900); await page.keyboard.press('k');
    await moveTo(1650); await page.keyboard.press('e');
    assert.equal((await snapshot()).stepIndex, 3);
    for (const id of ['jungle-hunter-unmasked', 'final-rock-shelter', 'spike-trap', 'counterweight-log']) await drawn(id);
    await notDrawn('log-bridge');
    assert.ok((await snapshot()).drawnLinks.some(link => link.id === 'counterweight-suspension'));
    await capture('05-ground-duel-without-beam');
  });
  assert.deepEqual(errors, []); assert.deepEqual(httpFailures, []);
  assert.deepEqual(await hashes(), sourceHashes, 'Source/build changed during the targeted verification');
} catch (error) {
  failure = { message: String(error), stack: error.stack };
  await page.screenshot({ path: resolve(output, 'failure.png') }).catch(() => {});
} finally {
  const report = { schema: 'predator-targeted-visual-followup/1', version: build.version, status: failure ? 'failed' : 'passed',
    browser: await browser.version(), node: process.version, playwrightCore: require('playwright-core/package.json').version,
    sourceHashes, verificationScriptSha256: digest(await readFile(fileURLToPath(import.meta.url))),
    htmlSha256: build.htmlSha256, totalAssetCount: build.totalAssetCount, checks, captures, states, errors, httpFailures, failure,
    scope: 'Final visual delta only. The previous complete 21-check run remains browser-pass-03.',
    server: 'One Chromium context/page. HTTP image files streamed on demand without retained asset buffers.',
    limitations: ['Screenshots require separate visual inspection.', 'No whole-host application build or artistic 1:1 approval is implied.'] };
  await writeFile(resolve(output, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
if (failure) { console.error(failure.message); process.exitCode = 1; }
else console.log(JSON.stringify({ passed: checks.length, assets: build.totalAssetCount, captures: captures.length, output }));
