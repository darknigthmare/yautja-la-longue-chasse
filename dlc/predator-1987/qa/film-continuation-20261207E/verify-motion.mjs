/** Candidate 11 presentation QA. Real input, read-only snapshots, actual reader pause.
 * No writable game state, clock replacement, seeded RNG or synthetic input dispatch.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildArchiveDlcFiles} from '../../../../scripts/prepare-archive-dlc-runtime.mjs';

const require = createRequire(import.meta.url), {chromium} = require('playwright-core');
const scriptPath = fileURLToPath(import.meta.url), here = dirname(scriptPath);
const repo = resolve(here, '../../../..'), root = resolve(here, '../../v0.4.0');
const output = resolve(process.argv[2] || resolve(here, 'browser-final'));
assert.ok(!existsSync(resolve(output, 'motion-report.json')), 'Choose a new output directory; keep previous receipts.');
await mkdir(output, {recursive: true});
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const tracked = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-manifest.json', 'src/art-runtime.mjs',
  'src/film-completion.mjs', 'src/art-sequences.json', 'src/browser-engine.js', 'src/game-data.json',
  'src/progress.mjs', 'src/styles.css', 'src/template.html', 'scripts/build.mjs'];
const sourceHashes = async () => Object.fromEntries(await Promise.all(tracked.map(async p => [p, hash(await readFile(resolve(root, p)))])));
const sourceHashesBefore = await sourceHashes(), verificationScript = await readFile(scriptPath);
const build = JSON.parse(await readFile(resolve(root, 'ASSET_BUILD.json'), 'utf8'));
assert.equal(build.version, process.env.PREDATOR_QA_VERSION || '0.4.0-candidate.11');
assert.equal(build.totalAssetCount, 198);
const html = await readFile(resolve(root, build.entry));
assert.equal(hash(html), build.htmlSha256);
const bundleMatchesSources = {};
for (const path of ['src/browser-engine.js', 'src/art-runtime.mjs', 'src/film-completion.mjs', 'src/progress.mjs', 'src/styles.css', 'src/game-data.json', 'src/art-manifest.json']) {
  let source = await readFile(resolve(root, path), 'utf8');
  if (path.endsWith('.mjs')) source = source.replace(/^export /gm, '');
  if (path.endsWith('.json')) source = JSON.stringify(JSON.parse(source)).replace(/</g, '\\u003c');
  else if (!path.endsWith('.css')) source = source.replace(/<\//g, '<\\/');
  bundleMatchesSources[path] = html.toString().includes(source);
}
assert.ok(Object.values(bundleMatchesSources).every(Boolean), 'Build before generating browser evidence.');
const catalogueBytes = await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json'));
const pack = JSON.parse(catalogueBytes).find(x => x.id === 'predator-1987');
assert.equal(pack.version, build.version);
// Serve the exact prepared reader files from memory, avoiding a second 180 MB
// disk copy. This exercises the same installer and injected host bridge as D.
const installed = await buildArchiveDlcFiles(pack, repo);
const descriptor = JSON.parse(installed.get('installed.json'));
assert.equal(descriptor.version, build.version); assert.equal(descriptor.sourceSha256, build.htmlSha256);
const preparedHashes = Object.fromEntries([...installed].map(([p, bytes]) => [p, hash(bytes)]));
const checks = [], captures = [], states = [], errors = [], httpFailures = [], measurements = [], inputs = [];
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path === '/favicon.ico') {response.writeHead(204); response.end(); return;}
  let bytes, type = 'text/html';
  if (path === '/harness') bytes = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id="reader" style="border:0;width:100vw;height:100dvh" src="/installed/index.html?owner=predator-motion-e-qa&host=mausoleum"></iframe></body></html>';
  else if (path.startsWith('/installed/')) {
    const relative = path.slice('/installed/'.length); bytes = installed.get(relative);
    type = relative.endsWith('.webp') ? 'image/webp' : relative.endsWith('.js') ? 'text/javascript' : relative.endsWith('.json') ? 'application/json' : 'text/html';
  }
  if (bytes === undefined) {response.writeHead(404); response.end('Not found'); return;}
  response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store'}); response.end(bytes);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const executablePath = process.env.PREDATOR_CHROMIUM_PATH || [chromium.executablePath(), '/tmp/chromium', '/usr/bin/chromium'].find(existsSync);
const browser = await chromium.launch({executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage']});
const context = await browser.newContext({viewport: {width: 1280, height: 850}}), page = await context.newPage();
page.on('pageerror', e => errors.push(String(e)));
page.on('response', r => {if (r.status() >= 400) httpFailures.push({path: new URL(r.url()).pathname, status: r.status()});});
let frame, failure;
const snapshot = () => frame.evaluate(() => window.Predator1987ReadOnly.snapshot());
const resume = () => frame.evaluate(() => window.YautjaArchiveHost.setPaused(false));
const key = async value => {inputs.push({action: 'key', key: value}); await page.keyboard.press(value);};
const waitStep = step => frame.waitForFunction(step => window.Predator1987ReadOnly.snapshot().stepIndex === step, step, {timeout: 20000});
async function openChapter(id) {
  await resume(); await key('Escape');
  await frame.locator('[data-campaign="' + (id.startsWith('H') ? 'human' : 'predator') + '"]').click();
  await frame.locator('.chapterPick').filter({hasText: id + ' ·'}).click();
  await frame.waitForFunction(id => window.Predator1987ReadOnly.snapshot().chapterId === id, id);
  inputs.push({action: 'select-chapter', id});
}
async function moveTo(x) {
  const before = await snapshot(), forward = before.x < x;
  if (Math.abs(before.x - x) < 8) return;
  const direction = forward ? 'd' : 'q'; inputs.push({action: 'move', from: before.x, to: x, key: direction});
  await page.keyboard.down(direction);
  try {await frame.waitForFunction(({x, forward}) => {const s = window.Predator1987ReadOnly.snapshot(); return forward ? s.x >= x : s.x <= x;}, {x, forward}, {timeout: 20000});}
  finally {await page.keyboard.up(direction);}
  await page.waitForTimeout(60);
}
async function freeze(ids = [], condition = {}) {
  await frame.waitForFunction(({ids, c}) => {
    const s = window.Predator1987ReadOnly.snapshot();
    if (c.chapterId && s.chapterId !== c.chapterId) return false;
    if (c.stepIndex !== undefined && s.stepIndex !== c.stepIndex) return false;
    if (!ids.every(id => s.drawnAssets.includes(id))) return false;
    if (c.absentIds?.some(id => s.drawnAssets.includes(id))) return false;
    if (c.linkIds && !c.linkIds.every(id => s.drawnLinks.some(link => link.id === id))) return false;
    if (c.proceduralId && !s.drawnProcedurals.some(p => p.id === c.proceduralId)) return false;
    if (c.captured !== undefined && s.netCaptured !== c.captured) return false;
    const event = c.event ? s.filmPresentation[c.event] : null;
    if (c.event && !event) return false;
    if (c.phase && event?.phase !== c.phase) return false;
    const elapsed = c.vulture ? s.vultureFlightElapsed : event?.elapsed;
    if (c.minElapsed !== undefined && !(elapsed >= c.minElapsed)) return false;
    if (c.maxElapsed !== undefined && !(elapsed < c.maxElapsed)) return false;
    window.YautjaArchiveHost.setPaused(true); return true;
  }, {ids, c: condition}, {timeout: 20000});
  const result = await snapshot(); for (const id of ids) assert.ok(result.drawnAssets.includes(id)); return result;
}
async function capture(name, ids = [], condition = {}) {
  assert.ok(captures.length < 14, 'Reserve at most fifteen captures including a failure diagnostic.');
  const before = await freeze(ids, condition), filename = name + '.png';
  await page.screenshot({path: resolve(output, filename)});
  const after = await snapshot();
  assert.deepEqual(after.filmPresentation, before.filmPresentation, 'Presentation clock advanced while paused.');
  assert.deepEqual(after.drawnSprites, before.drawnSprites, 'Rendered sprite geometry changed while paused.');
  assert.deepEqual(after.drawnLinks, before.drawnLinks, 'Rendered ropes changed while paused.');
  captures.push(filename); states.push({capture: filename, requiredIds: ids, conditions: condition, before, after});
  return before;
}
async function check(label, run) {await run(); checks.push(label); console.log('PASS ' + label);}
async function pixelPatch(centerWorldX) {
  const sampled = await frame.evaluate(center => {
    const s = window.Predator1987ReadOnly.snapshot(), canvas = document.querySelector('canvas');
    const rect = {x: Math.max(0, Math.min(canvas.width - 300, Math.round(center - s.camera - 150))), y: 440, width: 300, height: 160};
    return {rect, pixels: Array.from(canvas.getContext('2d').getImageData(rect.x, rect.y, rect.width, rect.height).data)};
  }, centerWorldX);
  return {rect: sampled.rect, sha256: hash(Buffer.from(sampled.pixels))};
}
try {
  await page.goto('http://127.0.0.1:' + server.address().port + '/harness');
  frame = page.frames().find(f => f.url().includes('/installed/')); assert.ok(frame);
  await frame.waitForFunction(() => document.body.dataset.artReady === 'true');
  await check('The prepared reader decodes all 198 delivered images and keeps the existing twenty atlas cells', async () => {
    const s = await snapshot(); assert.equal(s.art.length, 198); assert.ok(s.art.every(a => a.status === 'ready'));
    assert.equal(build.articulatedSequenceCount, 4); assert.equal(build.articulatedFrameCount, 20);
  });
  await check('Night watch uses an isolated moon shot, framed Mac portraits, then resumes the unchanged trap objective', async () => {
    await openChapter('H09');
    const moon = await capture('01-night-moon-isolated', ['night-moon-background'], {chapterId: 'H09', stepIndex: 0, proceduralId: 'night-moon-establishing'});
    assert.deepEqual(moon.drawnAssets, ['night-moon-background']); assert.equal(moon.drawnSprites.length, 0); assert.equal(moon.drawnLinks.length, 0);
    await resume();
    const watching = await capture('02-mac-night-watch-frame', ['mac-night-sentry', 'mac-hunt', 'boar'], {event: 'sentry', phase: 'watch', minElapsed: 1.1, maxElapsed: 2.2});
    const portrait = watching.drawnSprites.find(p => p.id === 'mac-night-sentry');
    assert.equal(portrait.layer, 'detail'); assert.ok(portrait.width >= 450 && portrait.width <= 510);
    assert.ok(!watching.drawnAssets.includes('night-moon-background'));
    await page.waitForTimeout(320); assert.deepEqual((await snapshot()).filmPresentation, watching.filmPresentation);
    await resume();
    const alert = await capture('03-mac-night-alert-frame', ['mac-night-alert'], {event: 'sentry', phase: 'alert', minElapsed: 2.35, maxElapsed: 3.8});
    assert.ok(!alert.drawnAssets.includes('mac-night-sentry'));
    await resume(); await waitStep(1);
    const day = await snapshot(); assert.equal(day.filmPresentation.sentry, null);
    assert.ok(!day.drawnAssets.some(id => ['mac-night-sentry', 'mac-night-alert', 'night-moon-background'].includes(id)));
    assert.equal(day.hp, moon.hp); assert.equal(day.ammo, moon.ammo); assert.deepEqual(day.trophies, moon.trophies);
    states.push({observation: 'Night inserts have ended at the unchanged first trap objective', state: day});
  });
  await check('Vultures show all three native wing poses, freeze, depart once and reset on chapter reload', async () => {
    await openChapter('H03'); await moveTo(995);
    const perched = await snapshot(); assert.equal(perched.vultureFlightElapsed, null); assert.ok(perched.drawnAssets.includes('vulture-perched'));
    await moveTo(1045);
    await capture('04-vultures-wings-raised', ['vulture-flight'], {vulture: true, minElapsed: .04, maxElapsed: .23});
    await resume(); await capture('05-vultures-wings-level', ['vulture-flight-level'], {vulture: true, minElapsed: .24, maxElapsed: .36});
    await resume(); const low = await capture('06-vultures-wings-lowered', ['vulture-flight-down'], {vulture: true, minElapsed: .38, maxElapsed: .55});
    const birds = low.drawnSprites.filter(p => p.id.startsWith('vulture-flight'));
    assert.equal(birds.length, 2); assert.equal(birds[0].flip, true); assert.equal(birds[1].flip, false);
    await page.waitForTimeout(350); const paused = await snapshot(); assert.equal(paused.vultureFlightElapsed, low.vultureFlightElapsed); assert.deepEqual(paused.drawnSprites, low.drawnSprites);
    await resume(); await frame.waitForFunction(() => window.Predator1987ReadOnly.snapshot().vultureFlightElapsed >= 2.6);
    assert.ok(!(await snapshot()).drawnAssets.some(id => id.startsWith('vulture-')));
    await moveTo(980); assert.ok(!(await snapshot()).drawnAssets.some(id => id.startsWith('vulture-')));
    await openChapter('H03');
    // loadChapter resets the state synchronously; drawnAssets updates on the next
    // natural render. Wait for both observations before checking the reset.
    await frame.waitForFunction(() => {
      const s = window.Predator1987ReadOnly.snapshot();
      return s.mode === 'play' && s.chapterId === 'H03' && s.stepIndex === 0 &&
        s.vultureFlightElapsed === null && s.drawnAssets.includes('vulture-perched');
    });
    const reset = await snapshot(); assert.equal(reset.vultureFlightElapsed, null); assert.ok(reset.drawnAssets.includes('vulture-perched'));
    states.push({observation: 'Reentering H03 restores the perched state', state: reset});
  });
  await check('Human construction connects the covered trigger to the net, then releases leaves and a cut cord', async () => {
    await openChapter('H09'); await waitStep(1); await moveTo(1050); await key('f'); await waitStep(2); await moveTo(1710);
    await capture('07-human-trap-intact-trigger', ['trap-net', 'trap-leaf-cover'], {stepIndex: 2, linkIds: ['trap-trigger-cord', 'trap-low-tripwire']});
    await resume(); await key('f'); await waitStep(3);
    await capture('08-human-trap-occupied-trigger', ['trap-net-occupied', 'trap-leaf-cover'], {stepIndex: 3, linkIds: ['trap-trigger-cord']});
    await resume();
    const escape = await capture('09-human-net-leaf-dispersal', ['trap-net-torn', 'trap-falling-leaf-cluster'], {stepIndex: 4, event: 'netEscape', minElapsed: .35, maxElapsed: 1.4, linkIds: ['trap-trigger-cord-cut']});
    assert.ok(!escape.drawnLinks.some(l => ['trap-trigger-cord', 'trap-low-tripwire'].includes(l.id)));
    await page.waitForTimeout(300); assert.deepEqual((await snapshot()).drawnSprites, escape.drawnSprites);
    await resume(); await frame.waitForFunction(() => {const s = window.Predator1987ReadOnly.snapshot(); return s.stepIndex === 4 && !s.filmPresentation.netEscape && !s.drawnAssets.includes('trap-falling-leaf-cluster');});
  });
  await check('Predator escape requires real capture and E, then shows the same bounded debris event', async () => {
    await openChapter('P06'); await moveTo(1510);
    const captured = await capture('10-predator-net-captured', ['trap-net-occupied', 'trap-leaf-cover'], {stepIndex: 1, captured: true, linkIds: ['trap-trigger-cord']});
    assert.equal(captured.filmPresentation.netEscape, null);
    await resume(); await key('e');
    const released = await capture('11-predator-net-escape-leaves', ['trap-net-torn', 'trap-falling-leaf-cluster'], {stepIndex: 2, captured: false, event: 'netEscape', minElapsed: .35, maxElapsed: 1.4, linkIds: ['trap-trigger-cord-cut']});
    assert.equal(released.hp, captured.hp); assert.equal(released.ammo, captured.ammo); assert.deepEqual(released.trophies, captured.trophies);
    await resume();
  });
  await check('Human ambush moves the existing foliage only during its canonical beat and freezes the actual pixels', async () => {
    await openChapter('H07'); await moveTo(1083);
    const active = await capture('12-hawkins-human-foliage', ['fern-cluster', 'hanging-vines'], {stepIndex: 1, event: 'foliage', minElapsed: .3, maxElapsed: 1.1});
    const first = await pixelPatch(active.filmPresentation.foliage.x);
    await page.waitForTimeout(280); const still = await pixelPatch(active.filmPresentation.foliage.x);
    assert.equal(still.sha256, first.sha256, 'Host pause freezes the actual foliage pixels.');
    await resume(); await freeze(['fern-cluster'], {event: 'foliage', minElapsed: 1.35, maxElapsed: 2.2});
    const later = await pixelPatch(active.filmPresentation.foliage.x);
    assert.notEqual(later.sha256, first.sha256, 'Resumed simulation changes the rendered vegetation region.');
    measurements.push({kind: 'foliage-pixels', before: first, paused: still, afterResume: later});
    await resume(); await waitStep(2); assert.equal((await snapshot()).filmPresentation.foliage, null);
  });
  await check('Predator foliage reacts after an actual Hawkins melee capture, without replaying on the preceding objective', async () => {
    await openChapter('P03'); await key('c'); await waitStep(1); await moveTo(1325); await waitStep(2); await moveTo(925);
    assert.equal((await snapshot()).filmPresentation.foliage, null);
    await key('j');
    const taken = await capture('13-hawkins-predator-foliage', ['fern-cluster', 'hanging-vines'], {stepIndex: 3, event: 'foliage', minElapsed: .55, maxElapsed: 1.4});
    assert.equal(taken.targets.find(t => t.id === 'hawkins')?.alive, false);
    await resume(); await frame.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().filmPresentation.foliage);
  });
  assert.equal(errors.length, 0); assert.equal(httpFailures.length, 0);
} catch (error) {
  failure = error.stack || String(error); console.error(failure);
  try {await page.screenshot({path: resolve(output, 'failure.png')}); if (frame) states.push({failureState: await snapshot()});} catch {}
} finally {
  const sourceHashesAfter = await sourceHashes();
  const stable = JSON.stringify(sourceHashesBefore) === JSON.stringify(sourceHashesAfter);
  const catalogueStable = hash(catalogueBytes) === hash(await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json')));
  const scriptStable = hash(verificationScript) === hash(await readFile(scriptPath));
  const report = {review: 'Predator 1987 continuation E real-input presentation QA', generatedAt: new Date().toISOString(),
    version: build.version, htmlSha256: build.htmlSha256, totalAssetCount: build.totalAssetCount, browserVersion: browser.version(), executablePath,
    bundleMatchesSources, installedDescriptor: descriptor, preparedReaderInMemory: true, preparedHashes,
    sourceHashesBefore, sourceHashesAfter, sourceStable: stable, catalogueStable, verificationScriptSha256: hash(verificationScript), scriptStable,
    checks, captures, states, measurements, inputs, errors, httpFailures,
    passed: !failure && stable && catalogueStable && scriptStable && errors.length === 0 && httpFailures.length === 0,
    failure: failure || null, limitations: ['Targeted chapter interactions, not a complete campaign playthrough.', 'Desktop Chromium only.',
      'Snapshots establish selected artwork and chronology; the saved screenshots still require visual review.',
      'Three separate vulture wing poses do not establish film-frame-exact motion or artistic approval.']};
  await writeFile(resolve(output, 'motion-report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'verification-script.source.txt'), verificationScript);
  await writeFile(resolve(output, 'asset-build.source.json'), JSON.stringify(build, null, 2) + '\n');
  await browser.close(); await new Promise(r => server.close(r)); installed.clear();
  console.log(JSON.stringify({passed: report.passed, checks: checks.length, captures: captures.length, sourceStable: stable, output}));
  if (!report.passed) process.exitCode = 1;
}
