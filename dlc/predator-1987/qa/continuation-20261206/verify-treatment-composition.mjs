/** Focused review of the two full-frame treatment inserts; real P05 clicks/keys only. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {createReadStream, existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../v0.4.0');
const output = resolve(here, 'browser-treatment-composition-01');
assert.ok(!existsSync(resolve(output, 'treatment-composition-report.json')), 'Preserve previous evidence; choose a new output folder for a repeated review.');
await mkdir(output, {recursive: true});
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourcePaths = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-runtime.mjs',
  'src/browser-engine.js', 'src/art-manifest.json', 'src/art-sequences.json', 'src/game-data.json', 'src/template.html'];
const fingerprints = async () => Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, hash(await readFile(resolve(root, path)))])));
const before = await fingerprints();
const buildBytes = await readFile(resolve(root, 'ASSET_BUILD.json'));
const build = JSON.parse(buildBytes);
const html = await readFile(resolve(root, build.entry));
assert.equal(hash(html), build.htmlSha256);
assert.equal(build.totalAssetCount, 117);
assert.equal(build.articulatedSequenceCount, 2);
assert.equal(build.articulatedFrameCount, 12);
const images = new Map(build.assets.map(asset => ['/' + asset.runtimePath, resolve(root, asset.runtimePath)]));
const checks = [], captures = [], errors = [], requestsFailed = [], states = [], frameBounds = [];
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path === '/favicon.ico') {response.writeHead(204); response.end(); return;}
  if (path === '/') {response.writeHead(200, {'Content-Type': 'text/html', 'Cache-Control': 'no-store'}); response.end(html); return;}
  const file = images.get(path);
  if (!file) {response.writeHead(404); response.end('Not found'); return;}
  response.writeHead(200, {'Content-Type': 'image/webp', 'Cache-Control': 'no-store'});
  createReadStream(file).pipe(response);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const {chromium} = createRequire(import.meta.url)('playwright-core');
const executablePath = process.env.PREDATOR_CHROMIUM_PATH || ['/tmp/chromium', chromium.executablePath(), '/usr/bin/chromium'].find(existsSync);
const browser = await chromium.launch({executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage']});
const browserVersion = browser.version();
const context = await browser.newContext({viewport: {width: 1280, height: 850}});
const page = await context.newPage();
page.on('pageerror', error => errors.push(String(error)));
page.on('requestfailed', request => requestsFailed.push({url: request.url(), error: request.failure()?.errorText}));
page.on('response', response => {if (response.status() >= 400) requestsFailed.push({url: response.url(), status: response.status()});});
const snapshot = () => page.evaluate(() => window.Predator1987ReadOnly.snapshot());
let failure = null;
async function inspectState(asset, name) {
  await page.waitForFunction(asset => {
    const state = window.Predator1987ReadOnly.snapshot();
    return state.cinematic?.id === 'hunter-treatment' && state.drawnAssets.includes(asset);
  }, asset, {timeout: 5000});
  const state = await snapshot(), sprite = state.drawnSprites.find(sprite => sprite.id === asset);
  assert.ok(sprite);
  const bounds = {asset, left: sprite.x - sprite.width / 2, right: sprite.x + sprite.width / 2,
    top: sprite.y - sprite.height, bottom: sprite.y, width: sprite.width, height: sprite.height};
  assert.ok(bounds.left <= 0 && bounds.right >= 1280, 'The native side crop boundaries stay outside the cinematic viewport.');
  assert.equal(bounds.top, 0); assert.equal(bounds.bottom, 720);
  assert.ok(Math.abs(bounds.width / bounds.height - 1713 / 918) < 1e-10, 'The native image aspect ratio is preserved.');
  assert.equal(state.drawnSprites.length, 1, 'The close-up contains no remaining walking actor or ground prop.');
  const filename = name + '.png';
  await page.screenshot({path: resolve(output, filename)});
  captures.push({file: filename, sha256: hash(await readFile(resolve(output, filename)))});
  states.push({capture: filename, ...state}); frameBounds.push(bounds);
  checks.push(asset + ': native sides and bottom terminate at the cinematic frame');
}
try {
  await page.goto('http://127.0.0.1:' + server.address().port, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => document.body.dataset.artReady === 'true', null, {timeout: 30000});
  const initial = await snapshot();
  assert.equal(initial.art.length, 117); assert.ok(initial.art.every(asset => asset.status === 'ready'));
  checks.push('All 117 native-resolution runtime images load');
  await page.locator('[data-campaign="predator"]').click();
  await page.locator('.chapterPick').filter({hasText: 'P05 ·'}).click();
  await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().chapterId === 'P05');
  await page.keyboard.down('d');
  try {await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().x >= 2690, null, {timeout: 20000});}
  finally {await page.keyboard.up('d');}
  await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1);
  const retreat = await snapshot();
  await page.keyboard.press('e');
  await inspectState('hunter-healing-prep', '01-healing-prep-full-frame');
  const treatment = await snapshot();
  await page.keyboard.down('d'); await page.waitForTimeout(120); await page.keyboard.up('d');
  for (const key of ['j', 'k', 'e', 'f', 'c', 'v']) await page.keyboard.press(key);
  const locked = await snapshot();
  assert.equal(locked.x, retreat.x); assert.equal(locked.energy, treatment.energy);
  assert.equal(locked.stepIndex, retreat.stepIndex); assert.equal(locked.cinematic?.id, 'hunter-treatment');
  await inspectState('hunter-healing-apply', '02-healing-apply-full-frame');
  await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic === null, null, {timeout: 5000});
  const resumed = await snapshot();
  assert.equal(resumed.x, retreat.x); assert.equal(resumed.stepIndex, retreat.stepIndex);
  assert.equal(resumed.medicalTreated, true); assert.equal(resumed.mode, 'play');
  await page.keyboard.press('e');
  assert.equal((await snapshot()).cinematic, null, 'The treatment cannot restart a second time.');
  checks.push('The existing three-second optional treatment freezes input, resumes in place and remains once-only');
  assert.deepEqual(errors, []); assert.deepEqual(requestsFailed, []);
  checks.push('No browser exception or failed resource request');
} catch (error) {failure = String(error.stack || error);}
finally {
  const after = await fingerprints();
  if (JSON.stringify(before) !== JSON.stringify(after)) failure ||= 'The inspected source changed during this review.';
  const report = {review: 'predator-1987-treatment-composition-20261206-01', generatedAt: new Date().toISOString(),
    version: build.version, htmlSha256: build.htmlSha256, sourceHashesBefore: before, sourceHashesAfter: after,
    sourceStable: JSON.stringify(before) === JSON.stringify(after), browserVersion, executablePath,
    viewport: {width: 1280, height: 850}, checks, captures, frameBounds, states, errors, requestsFailed,
    failure, passed: !failure, limitations: ['Focused desktop browser composition and input review; no physical mobile-device test.',
      'Two generated still states with a cut; no continuous treatment animation or human canonical 1:1 approval.']};
  await writeFile(resolve(output, 'treatment-composition-report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'asset-build.source.json'), buildBytes);
  await writeFile(resolve(output, 'verification-script.source.txt'), await readFile(fileURLToPath(import.meta.url)));
  await browser.close(); await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({passed: report.passed, checks: checks.length, captures: captures.length, htmlSha256: build.htmlSha256, failure}));
}
if (failure) process.exitCode = 1;
