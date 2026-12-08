/** Real player input, public host pause, and rendered-pixel receipts for candidate 8. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {existsSync, createReadStream} from 'node:fs';
import {mkdir, mkdtemp, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildArchiveDlcFiles} from '../../../../scripts/prepare-archive-dlc-runtime.mjs';

const require = createRequire(import.meta.url), {chromium} = require('playwright-core'), sharp = require('sharp');
const here = dirname(fileURLToPath(import.meta.url)), repo = resolve(here, '../../../..');
const packRoot = resolve(here, '../../v0.4.0');
const output = resolve(process.argv[2] || resolve(here, 'browser-duel-01'));
const humanUnmaskedOnly = process.argv.includes('--human-unmasked-only');
assert.ok(!existsSync(resolve(output, 'duel-continuation-report.json')), 'Use a fresh output directory to preserve all previous receipts.');
await mkdir(output, {recursive: true});
const digest = value => createHash('sha256').update(value).digest('hex');
const trackedSources = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-manifest.json',
  'src/art-runtime.mjs', 'src/art-sequences.json', 'src/browser-engine.js', 'src/game-data.json',
  'src/progress.mjs', 'src/styles.css', 'src/template.html', 'scripts/build.mjs'];
const sourceHashes = async () => Object.fromEntries(await Promise.all(trackedSources.map(async path => [path, digest(await readFile(resolve(packRoot, path)))])));
const sourcesBefore = await sourceHashes();
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
const manifest = JSON.parse(await readFile(resolve(packRoot, 'src/art-manifest.json'), 'utf8'));
assert.equal(build.delivery, 'relative-images');
const standalone = await readFile(resolve(packRoot, build.entry));
assert.equal(digest(standalone), build.htmlSha256);
const catalogue = JSON.parse(await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json'), 'utf8'));
const installed = await buildArchiveDlcFiles(catalogue.find(value => value.id === 'predator-1987'), repo);
const installedRoot = await mkdtemp(resolve(tmpdir(), 'predator-duel-20261207B-'));
const installedPaths = new Map();
for (const [path, bytes] of installed) {
  const destination = resolve(installedRoot, path); await mkdir(dirname(destination), {recursive: true});
  await writeFile(destination, bytes); installedPaths.set(path, destination);
}
installed.clear();
const runtimeImages = new Map(build.assets.map(asset => ['/' + asset.runtimePath, resolve(packRoot, asset.runtimePath)]));
const checks = [], captures = [], states = [], errors = [], httpFailures = [], pixelSamples = [], disarmedChapterChecks = [];
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  let bytes, servedPath, type = 'text/html';
  if (path === '/favicon.ico') {response.writeHead(204); response.end(); return;}
  if (path === '/standalone') bytes = standalone;
  else if (runtimeImages.has(path)) {servedPath = runtimeImages.get(path); type = 'image/webp';}
  else if (path === '/harness') bytes = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id="reader" style="border:0;width:100vw;height:100dvh" src="/installed/index.html?owner=predator-duel-qa"></iframe></body></html>';
  else if (path.startsWith('/installed/')) {
    const relative = path.slice('/installed/'.length); servedPath = installedPaths.get(relative);
    type = relative.endsWith('.webp') ? 'image/webp' : relative.endsWith('.js') ? 'text/javascript' : relative.endsWith('.json') ? 'application/json' : 'text/html';
  }
  if (bytes === undefined && !servedPath) {response.writeHead(404); response.end('Not found'); return;}
  response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store'});
  if (servedPath) createReadStream(servedPath).pipe(response); else response.end(bytes);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const executablePath = process.env.PREDATOR_CHROMIUM_PATH || [chromium.executablePath(), '/tmp/chromium'].find(path => existsSync(path));
const browser = await chromium.launch({executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage']});
const context = await browser.newContext({viewport: {width: 1280, height: 850}});
const page = await context.newPage();
page.on('pageerror', error => errors.push(String(error)));
page.on('response', response => {if (response.status() >= 400) httpFailures.push({path: new URL(response.url()).pathname, status: response.status()});});
const clockStart = Date.UTC(2026, 11, 7, 12, 0, 0);
await page.clock.install({time: clockStart});
let clockPaused = false, activeTarget = page;
const snapshot = target => target.evaluate(() => window.Predator1987ReadOnly.snapshot());
const advance = milliseconds => page.clock.runFor(milliseconds);
async function until(target, predicate, label, maxMilliseconds = 20000, increment = 100) {
  for (let elapsed = 0; elapsed <= maxMilliseconds; elapsed += increment) {
    const state = await snapshot(target); if (predicate(state)) return state;
    await advance(increment);
  }
  throw new Error('Timed out on simulated input: ' + label + '\n' + JSON.stringify(await snapshot(target)));
}
const step = (index, target = activeTarget) => until(target, state => state.stepIndex === index, 'step ' + index);
async function route(path) {
  await page.goto(base + path);
  const target = path === '/harness' ? page.frames().find(frame => frame.url().includes('/installed/')) : page;
  assert.ok(target, 'The requested production reader exists.'); activeTarget = target;
  let ready = false;
  for (let attempt = 0; attempt < 300; attempt++) {
    ready = await target.evaluate(() => document.body?.dataset.artReady === 'true');
    if (ready) break;
    // Image decoding is an asynchronous browser operation, independent of fake timers.
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(ready, 'Every requested image finished decoding.');
  if (!clockPaused) {
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000)); clockPaused = true;
  }
  await advance(200); return target;
}
async function openChapter(id, target = activeTarget) {
  await page.keyboard.press('Escape');
  await target.locator('[data-campaign="' + (id.startsWith('H') ? 'human' : 'predator') + '"]').click({force: true});
  await target.locator('.chapterPick').filter({hasText: id + ' ·'}).click({force: true});
  await advance(32); assert.equal((await snapshot(target)).chapterId, id);
}
async function moveTo(target, x) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const before = await snapshot(target), distance = x - before.x;
    if (Math.abs(distance) < 6) {await advance(48); return;}
    assert.equal(before.mode, 'play', 'Movement still belongs to the active chapter.');
    const key = distance > 0 ? 'd' : 'q'; await page.keyboard.down(key);
    try {await advance(Math.max(16, Math.min(500, Math.abs(distance) / 270 * 1000)));}
    finally {await page.keyboard.up(key);}
  }
  throw new Error('Movement did not reach ' + x);
}
async function capture(name, target = activeTarget) {
  const filename = name + '.png', before = await snapshot(target);
  await page.screenshot({path: resolve(output, filename)});
  captures.push(filename); states.push({capture: filename, viewport: page.viewportSize(), before, after: await snapshot(target)});
}
async function renderedPixels(name, target, sprite) {
  const crop = {x: Math.max(0, Math.floor(sprite.x - 125)), y: Math.max(0, Math.floor(sprite.y - 225)), width: 250, height: 240};
  const data = await target.evaluate(({x, y, width, height}) => {
    const canvas = document.querySelector('#game');
    width = Math.min(width, canvas.width - x); height = Math.min(height, canvas.height - y);
    return {width, height, rgba: Array.from(canvas.getContext('2d').getImageData(x, y, width, height).data)};
  }, crop);
  const pixels = Buffer.from(data.rgba), filename = name + '-pixels.png';
  await sharp(pixels, {raw: {width: data.width, height: data.height, channels: 4}}).png().toFile(resolve(output, filename));
  const sample = {file: filename, crop, nativeCanvasPixelSha256: digest(pixels),
    frameIndex: sprite.frameIndex, actionElapsed: sprite.actionElapsed, renderedSprite: sprite};
  pixelSamples.push(sample); return sample;
}
async function check(label, run) {await run(); checks.push(label); console.log('PASS ' + label);}
async function punchFrames(target, prefix, sheetId, {hostPause = false} = {}) {
  const before = await snapshot(target), pixels = [], seen = [];
  await page.keyboard.press('j');
  assert.equal((await snapshot(target)).playerAction?.kind, 'punch');
  for (const [index, milliseconds] of [16, 128, 112, 192].entries()) {
    await advance(milliseconds);
    const state = await snapshot(target), sprite = state.drawnSprites.find(sprite => sprite.id === sheetId);
    assert.ok(sprite, 'A native punch frame is actually visible.');
    assert.equal(sprite.frameIndex, index); assert.equal(state.ammo, before.ammo);
    assert.ok(state.playerAction.elapsed < state.playerAction.duration);
    seen.push(sprite.frameIndex);
    await capture(prefix + '-frame-' + index, target);
    pixels.push(await renderedPixels(prefix + '-frame-' + index, target, sprite));
    if (hostPause && index === 1) {
      await target.evaluate(() => window.YautjaArchiveHost.setPaused(true));
      const paused = await snapshot(target);
      await page.keyboard.down('d'); await advance(1200); await page.keyboard.up('d');
      const still = await snapshot(target);
      assert.deepEqual(still.playerAction, paused.playerAction); assert.equal(still.x, paused.x);
      assert.equal(still.stepIndex, paused.stepIndex);
      assert.deepEqual(still.drawnSprites, paused.drawnSprites);
      await capture(prefix + '-host-pause', target);
      await target.evaluate(() => window.YautjaArchiveHost.setPaused(false));
    }
  }
  assert.deepEqual(seen, [0, 1, 2, 3]);
  assert.equal(new Set(pixels.map(sample => sample.nativeCanvasPixelSha256)).size, 4, 'All four visible pose regions have distinct rendered pixels.');
  await advance(240); assert.equal((await snapshot(target)).playerAction, null);
  assert.ok(!(await snapshot(target)).drawnAssets.includes(sheetId), 'The action returns to a still pose.');
}
async function reachPredatorDuel(target) {
  await openChapter('P12', target); await step(1, target); await moveTo(target, 700);
  await page.keyboard.press('k'); await advance(32); await step(2, target);
  assert.ok((await snapshot(target)).targets.find(actor => actor.id === 'dutch').alive);
  await moveTo(target, 1650); await page.keyboard.press('e'); await advance(32); await step(3, target);
  await moveTo(target, 815); await advance(300);
}

let failure;
try {
  await route('/standalone');
  await check('Delivered runtime images decode and both new punch atlases are declared', async () => {
    const state = await snapshot(page);
    assert.equal(state.art.length, build.assets.length); assert.ok(state.art.every(asset => asset.status === 'ready'));
    for (const asset of ['dutch-duel-strike-sheet', 'jungle-hunter-duel-strike-sheet', 'jungle-hunter-fallen', 'forest-hit-splinters']) {
      assert.ok(state.art.some(entry => entry.id === asset));
      const source = manifest.assets.find(entry => entry.id === asset); assert.ok(source);
      assert.equal(digest(await readFile(resolve(packRoot, source.path))), source.sha256);
    }
  });
  if (!humanUnmaskedOnly) await check('H13, H14 and H16 preserve the historical reserve while actual J/K inputs remain disarmed and the HUD shows a dash', async () => {
    for (const id of ['H13', 'H14', 'H16']) {
      await openChapter(id);
      const before = await snapshot(page), hudBefore = await page.locator('#ammoText').textContent();
      assert.equal(before.ammo, 30, id + ' retains the reserve used by existing mastery rules.');
      assert.equal(before.mode, 'play'); assert.equal(hudBefore, '—');
      await page.keyboard.press('j'); await advance(32);
      await page.keyboard.press('k'); await advance(64);
      const after = await snapshot(page), hudAfter = await page.locator('#ammoText').textContent();
      assert.equal(after.ammo, before.ammo); assert.equal(after.playerAction, null);
      assert.equal(after.chapterId, id); assert.equal(after.mode, 'play'); assert.equal(hudAfter, '—');
      disarmedChapterChecks.push({chapterId: id, inputs: ['j', 'k'], hudBefore, hudAfter, before, after});
    }
  });
  await check('Three actual arrow actions advance the opening duel and the following survival segment', async () => {
    await openChapter('H15'); await moveTo(page, 1100);
    for (let shot = 0; shot < 3; shot++) {
      const before = await snapshot(page); await page.keyboard.press('j'); await advance(208);
      const flying = await snapshot(page); assert.equal(flying.playerAction.kind, 'arrow');
      assert.equal(flying.ammo, before.ammo - 1); assert.equal(flying.bossHits, shot);
      assert.ok(flying.drawnSprites.some(sprite => sprite.id === 'dutch-explosive-arrow' && sprite.layer === 'combat-projectile'));
      if (shot === 0) await capture('01-human-arrow-flight');
      await advance(592); assert.equal((await snapshot(page)).bossHits, shot + 1);
    }
    await step(1); await page.keyboard.press('k'); await advance(32);
    assert.equal((await snapshot(page)).playerAction, null);
    await step(2); await moveTo(page, 1780); await advance(1200);
    await capture('02-human-wet-guard');
  });
  if (humanUnmaskedOnly) {
    await check('Dutch renders four native punch poses against the unmasked Hunter after the actual mask-removal interaction', async () => {
      await page.keyboard.press('e'); await advance(32); await step(3);
      const before = await snapshot(page);
      assert.ok(before.drawnAssets.includes('jungle-hunter-unmasked'));
      await punchFrames(page, '12-dutch-unmasked-punch', 'dutch-duel-strike-sheet');
      const after = await snapshot(page);
      assert.equal(after.stepIndex, 3); assert.equal(after.bossHits, 3);
      assert.ok(after.drawnAssets.includes('jungle-hunter-unmasked'));
    });
  } else {
  await check('Dutch renders all four native hand-to-hand poses with stable ammunition and returns to his guard', async () => {
    await punchFrames(page, '03-dutch-punch', 'dutch-duel-strike-sheet');
    assert.equal((await snapshot(page)).stepIndex, 2);
    assert.equal((await snapshot(page)).bossHits, 3);
  });
  await check('The final counterweight leaves the Hunter down while Dutch crawls and escapes', async () => {
    await page.keyboard.press('e'); await advance(32); await step(3); await moveTo(page, 1520);
    assert.ok((await snapshot(page)).drawnAssets.includes('dutch-root-crawl'));
    await capture('04-human-root-crawl');
    await moveTo(page, 2260); await page.keyboard.press('e'); await advance(64); await step(4);
    let state = await snapshot(page), fallen = state.drawnSprites.find(sprite => sprite.id === 'jungle-hunter-fallen');
    assert.ok(fallen); assert.ok(Math.abs(fallen.x + state.camera - 2230) < .01);
    assert.ok(state.drawnSprites.some(sprite => sprite.id === 'counterweight-log' && sprite.layer === 'foreground'));
    await capture('05-human-counterweight-fallen');
    await page.keyboard.down('d'); await advance(400);
    try {
      state = await snapshot(page); fallen = state.drawnSprites.find(sprite => sprite.id === 'jungle-hunter-fallen');
      assert.ok(state.drawnAssets.includes('dutch-final-run')); assert.ok(fallen);
      assert.ok(Math.abs(fallen.x + state.camera - 2230) < .01);
      await capture('06-human-flight-from-fallen');
    } finally {await page.keyboard.up('d');}
    await moveTo(page, 2490); await page.keyboard.down('d'); await advance(160); await page.keyboard.up('d');
    await until(page, state => state.mode === 'chapterDone', 'human chapter completion');
    const completed = await page.evaluate(() => JSON.parse(localStorage.getItem('yautja.predator1987.v04')).human.completed);
    assert.ok(completed.includes('H15'));
  });
  const frame = await route('/harness');
  await check('Installed Predator route reaches the unarmed duel, shows four poses and freezes before impact through the public host', async () => {
    await reachPredatorDuel(frame);
    await punchFrames(frame, '07-predator-punch', 'jungle-hunter-duel-strike-sheet', {hostPause: true});
    await step(4, frame);
    const state = await snapshot(frame); assert.ok(state.targets.find(actor => actor.id === 'dutch').alive);
    assert.ok(!state.trophies.includes('dutch'));
  });
  await check('Installed fallen Predator stays immobile and activates his wrist without moving to the old marker', async () => {
    await moveTo(frame, 2210); await page.keyboard.press('e'); await advance(64); await step(5, frame);
    const before = await snapshot(frame); assert.equal(before.x, 2230); assert.equal(before.lane, 0);
    assert.ok(before.drawnAssets.includes('jungle-hunter-fallen'));
    await page.keyboard.down('d'); await page.keyboard.down('z'); await advance(400);
    await page.keyboard.up('d'); await page.keyboard.up('z');
    await page.keyboard.press('j'); await page.keyboard.press('k'); await advance(32);
    const still = await snapshot(frame); assert.equal(still.x, before.x); assert.equal(still.lane, 0);
    assert.equal(still.playerAction, null); assert.equal(still.energy, before.energy);
    await capture('08-installed-hunter-under-counterweight', frame);
    await page.keyboard.press('e'); await advance(32);
    const completed = await frame.evaluate(() => JSON.parse(window.YautjaArchiveHost.storage.getItem('yautja.predator1987.v04')).predator.completed);
    assert.ok(completed.includes('P12'));
  });
  await check('A real barrage shot emits the new splinters and host pause preserves their rendered event', async () => {
    await openChapter('H08', frame); await moveTo(frame, 820); await step(1, frame);
    const ammunition = (await snapshot(frame)).ammo; await page.keyboard.press('j'); await advance(48);
    const firing = await snapshot(frame);
    assert.equal(firing.ammo, ammunition - 1); assert.ok(firing.drawnAssets.includes('forest-hit-splinters'));
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(true));
    const paused = await snapshot(frame); await capture('09-installed-barrage-splinters', frame);
    await advance(900); assert.deepEqual((await snapshot(frame)).drawnSprites, paused.drawnSprites);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(false)); await advance(500);
    assert.ok(!(await snapshot(frame)).drawnAssets.includes('forest-hit-splinters'));
  });
  await check('A 390 px portrait viewport keeps the duel and final restraint visible and playable by keyboard', async () => {
    await page.setViewportSize({width: 390, height: 844}); await advance(32);
    await reachPredatorDuel(frame); await page.keyboard.press('j'); await advance(256);
    let state = await snapshot(frame); assert.ok(state.drawnAssets.includes('jungle-hunter-duel-strike-sheet'));
    await capture('10-mobile-predator-contact', frame); await advance(400);
    await moveTo(frame, 2210); await page.keyboard.press('e'); await advance(64); await step(5, frame);
    state = await snapshot(frame); assert.ok(state.drawnAssets.includes('jungle-hunter-fallen'));
    assert.equal(state.x, 2230); assert.equal(state.lane, 0);
    const layout = await frame.evaluate(() => ({width: innerWidth, scroll: document.documentElement.scrollWidth,
      canvas: (() => {const rect = document.querySelector('#game').getBoundingClientRect(); return {x: rect.x, y: rect.y, width: rect.width, height: rect.height};})()}));
    assert.ok(layout.scroll <= layout.width); assert.ok(layout.canvas.width > 300);
    assert.ok(layout.canvas.y >= 0 && layout.canvas.y + layout.canvas.height < 844);
    await capture('11-mobile-hunter-under-counterweight', frame);
    await page.keyboard.press('e'); await advance(32);
    assert.equal((await snapshot(frame)).mode, 'chapterDone');
  });
  }
  assert.deepEqual(errors, []); assert.deepEqual(httpFailures, []);
} catch (error) {
  failure = String(error.stack || error); await capture('failure', activeTarget).catch(() => {});
} finally {
  const sourcesAfter = await sourceHashes(), stable = JSON.stringify(sourcesBefore) === JSON.stringify(sourcesAfter);
  if (!stable) failure ||= 'Source files changed during the browser run.';
  const report = {review: 'predator-1987-duel-continuation-20261207B', mode: humanUnmaskedOnly ? 'human-unmasked-supplement' : 'full', generatedAt: new Date().toISOString(),
    version: build.version, htmlSha256: build.htmlSha256, totalAssetCount: build.assets.length,
    browserVersion: browser.version(), executablePath, sourceHashesBefore: sourcesBefore, sourceHashesAfter: sourcesAfter,
    sourceStable: stable, checks, captures, pixelSamples, states, disarmedChapterChecks, errors, httpFailures, failure, passed: !failure,
    inputMethod: 'Real keyboard/mouse events and public YautjaArchiveHost.setPaused; Playwright Clock advances browser time. No private game-state writes.',
    limitations: ['Selected chapter routes, not complete campaign playthroughs or a physical mobile-device test.',
      'Four rendered cells demonstrate native drawings and timed selection; human artistic approval and canonical 1:1 validation remain separate.',
      'The opening arrow uses an existing projectile prop; no complete bow gesture or new bow artwork is claimed.',
      'Pixel crops are read from the actual Canvas 2D output. They include the nearby scene and are reviewed alongside sprite/frame traces.']};
  await writeFile(resolve(output, 'duel-continuation-report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'asset-build.source.json'), JSON.stringify(build, null, 2) + '\n');
  await writeFile(resolve(output, 'verification-script.source.txt'), await readFile(fileURLToPath(import.meta.url)));
  await browser.close(); await new Promise(resolve => server.close(resolve)); await rm(installedRoot, {recursive: true, force: true});
  console.log(JSON.stringify({passed: !failure, checks: checks.length, captures: captures.length,
    nativePixelSamples: pixelSamples.length, htmlSha256: build.htmlSha256, failure}));
}
if (failure) process.exitCode = 1;
