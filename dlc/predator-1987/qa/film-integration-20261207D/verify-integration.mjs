/** Integration D: real inputs, native supports, rendered cinematic phases and reader pause. */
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
const output = resolve(process.argv[2] || resolve(here, 'browser-final'));
const evidenceStage = process.argv[3] || 'final';
assert.ok(['intermediate', 'final'].includes(evidenceStage), 'Use intermediate or final evidence.');
assert.ok(!existsSync(resolve(output, 'film-integration-report.json')), 'Choose a new directory; preserve previous receipts.');
await mkdir(output, { recursive: true });
const digest = value => createHash('sha256').update(value).digest('hex');
const trackedSources = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-manifest.json',
  'src/art-runtime.mjs', 'src/film-completion.mjs', 'src/art-sequences.json', 'src/browser-engine.js', 'src/game-data.json',
  'src/progress.mjs', 'src/styles.css', 'src/template.html', 'scripts/build.mjs'];
const sourceHashes = async () => Object.fromEntries(await Promise.all(trackedSources.map(async path => [path, digest(await readFile(resolve(packRoot, path)))])));
const sourcesBefore = await sourceHashes();
const verificationScriptBefore = await readFile(fileURLToPath(import.meta.url));
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
assert.equal(build.version, process.env.PREDATOR_QA_VERSION || '0.4.0-candidate.10');
assert.equal(build.delivery, 'relative-images');
const standalone = await readFile(resolve(packRoot, build.entry));
assert.equal(digest(standalone), build.htmlSha256);
const bundleMatchesSources = {};
for (const path of ['src/browser-engine.js', 'src/art-runtime.mjs', 'src/film-completion.mjs', 'src/progress.mjs', 'src/styles.css', 'src/game-data.json', 'src/art-manifest.json']) {
  let source = await readFile(resolve(packRoot, path), 'utf8');
  if (path.endsWith('.mjs')) source = source.replace(/^export /gm, '');
  if (path.endsWith('.json')) source = JSON.stringify(JSON.parse(source)).replace(/</g, '\\u003c');
  else if (!path.endsWith('.css')) source = source.replace(/<\//g, '<\\/');
  bundleMatchesSources[path] = standalone.toString().includes(source);
}
if (evidenceStage === 'final') assert.ok(Object.values(bundleMatchesSources).every(Boolean), 'Rebuild the player before final evidence: source modules must match the delivered HTML.');
const catalogueBytes = await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json'));
const catalogue = JSON.parse(catalogueBytes);
const pack = catalogue.find(value => value.id === 'predator-1987');
assert.equal(pack.version, build.version);
const installed = await buildArchiveDlcFiles(pack, repo);
const installedDescriptor = JSON.parse(installed.get('installed.json'));
assert.equal(installedDescriptor.version, build.version);
assert.equal(installedDescriptor.sourceSha256, build.htmlSha256);
const preparedHashes = Object.fromEntries([...installed].map(([path, bytes]) => [path, digest(bytes)]));
const installedRoot = await mkdtemp(resolve(tmpdir(), 'predator-integration-20261207D-'));
const installedPaths = new Map();
for (const [path, bytes] of installed) {
  const destination = resolve(installedRoot, path);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes);
  installedPaths.set(path, destination);
}
installed.clear();
const runtimeImages = new Map(build.assets.map(asset => ['/' + asset.runtimePath, resolve(packRoot, asset.runtimePath)]));
const checks = [], captures = [], states = [], errors = [], httpFailures = [], measurements = [];
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  let bytes, servedPath, type = 'text/html';
  if (path === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  if (path === '/standalone') bytes = standalone;
  else if (runtimeImages.has(path)) { servedPath = runtimeImages.get(path); type = 'image/webp'; }
  else if (path === '/harness') bytes = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id="reader" style="border:0;width:100vw;height:100dvh" src="/installed/index.html?owner=predator-integration-d-qa&host=mausoleum"></iframe></body></html>';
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
const drawn = (ids, target = page) => target.waitForFunction(ids => {
  const rendered = window.Predator1987ReadOnly.snapshot().drawnAssets;
  return ids.every(id => rendered.includes(id));
}, Array.isArray(ids) ? ids : [ids], { timeout: 5000 });
const step = (index, target = page) => target.waitForFunction(index => window.Predator1987ReadOnly.snapshot().stepIndex === index, index, { timeout: 15000 });
async function check(label, run) {
  await run(); checks.push(label); console.log('PASS ' + label);
}
async function moveTo(target, x) {
  await target.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().cinematic, null, { timeout: 15000 });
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
const spritesOf = (state, id) => state.drawnSprites.filter(sprite => sprite.id === id);
function uniqueSprite(state, id) {
  const matches = spritesOf(state, id); assert.equal(matches.length, 1, id + ' is drawn once'); return matches[0];
}
const tools = ['medical-oval-instrument-large', 'medical-oval-instrument-small', 'medical-surgical-clamp', 'medical-veterinary-injector'];
const modularBriefing = ['briefing-modular-background', 'command-desk-empty', 'briefing-ceiling-fan', 'briefing-green-lamp', 'briefing-bottles'];
function assertMedicalAssembly(state, layer) {
  assert.ok(!state.drawnAssets.includes('medical-kit-open'), 'The painted kit is replaced by the empty case.');
  const kit = uniqueSprite(state, 'medical-kit-empty'); assert.equal(kit.layer, layer);
  for (const id of tools) {
    const instrument = uniqueSprite(state, id);
    assert.equal(instrument.layer, layer, id + ' belongs to the case plane, not a detail panel');
    assert.ok(instrument.x > kit.x - kit.width * .6 && instrument.x < kit.x + kit.width * .6, id + ' remains within the case region');
    assert.ok(instrument.y > kit.y - kit.height * 1.2 && instrument.y < kit.y + kit.height * .25, id + ' remains near the tray');
    assert.ok(state.drawnSprites.indexOf(instrument) > state.drawnSprites.indexOf(kit), 'Tools draw after their support');
  }
  assert.ok(!state.drawnSprites.some(sprite => sprite.id.startsWith('medical-') && sprite.layer === 'detail'));
}

const inventory = JSON.parse(await readFile(resolve(packRoot, 'docs/FILM_COMPLETION_ASSETS_20261207C.json'), 'utf8'));
let failure;
try {
  await page.goto(base + '/standalone'); await ready(page);
  await check('Every delivered runtime image decodes; the four existing sequences retain 20 cells', async () => {
    const state = await snapshot(page);
    assert.equal(state.art.length, build.totalAssetCount);
    assert.ok(state.art.every(asset => asset.status === 'ready'));
    assert.equal(build.articulatedSequenceCount, 4); assert.equal(build.articulatedFrameCount, 20);
  });
  await page.goto(base + '/harness');
  const frame = page.frames().find(frame => frame.url().includes('/installed/')); assert.ok(frame); await ready(frame);
  const resume = () => frame.evaluate(() => window.YautjaArchiveHost.setPaused(false));
  // Every normal pause waits for the expected rendered images. A state change
  // alone is insufficient: it can precede the first requestAnimationFrame.
  const freezeAfterDraw = async ids => {
    await drawn(ids, frame);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(true));
    const state = await snapshot(frame);
    for (const id of Array.isArray(ids) ? ids : [ids]) assert.ok(state.drawnAssets.includes(id));
    return state;
  };
  const take = async (name, ids) => { await freezeAfterDraw(ids); await capture(name, frame); await resume(); };
  await check('Briefing objects sit on the modular table and ceiling, without a three-object detail panel', async () => {
    await openChapter('H01', frame); await moveTo(frame, 1180); await drawn(modularBriefing, frame);
    const state = await freezeAfterDraw(modularBriefing), desk = uniqueSprite(state, 'command-desk-empty');
    assert.ok(!state.drawnAssets.includes('briefing-interior-background'));
    assert.ok(!state.drawnAssets.includes('command-desk'));
    for (const id of ['briefing-green-lamp', 'briefing-bottles']) {
      const item = uniqueSprite(state, id); assert.equal(item.layer, 'back');
      assert.ok(Math.abs(item.x - desk.x) < desk.width * .5, id + ' is over the tabletop');
      assert.ok(item.y <= desk.y - desk.height * .65 && item.y >= desk.y - desk.height * 1.05, id + ' rests near the tabletop');
    }
    const fan = uniqueSprite(state, 'briefing-ceiling-fan'); assert.equal(fan.layer, 'back');
    // The suspension meets an interior roof beam, not the canvas border.
    assert.ok(fan.y < 180 && fan.y - fan.height > -20, 'The fan occupies the ceiling region');
    await capture('01-briefing-native-table-and-ceiling', frame); await resume();
    await moveTo(frame, 1240); await drawn(modularBriefing, frame);
    const shifted = await snapshot(frame), nextDesk = uniqueSprite(shifted, 'command-desk-empty');
    for (const id of ['briefing-green-lamp', 'briefing-bottles']) {
      const first = uniqueSprite(state, id), next = uniqueSprite(shifted, id);
      assert.ok(Math.abs((first.x - desk.x) - (next.x - nextDesk.x)) < .01, 'World attachment remains aligned while camera moves');
    }
    assert.ok(Math.abs(uniqueSprite(shifted, 'briefing-ceiling-fan').x - fan.x) < .01, 'Ceiling fan follows the fixed room background');
  });
  await check('Hopper discovery has perched vultures, a one-way departure and anchored narrative silhouettes', async () => {
    await openChapter('H03', frame); await moveTo(frame, 995);
    await take('02-hopper-perched-vultures', 'vulture-perched');
    await moveTo(frame, 1060); const before = await freezeAfterDraw('vulture-flight');
    await capture('03-vulture-flight-paused', frame); await page.waitForTimeout(500);
    const after = await snapshot(frame); assert.equal(after.vultureFlightElapsed, before.vultureFlightElapsed);
    assert.deepEqual(spritesOf(after, 'vulture-flight'), spritesOf(before, 'vulture-flight'));
    await resume(); await moveTo(frame, 1690);
    const expected = ['jungle-moss-trunk', 'jungle-hanging-moss-curtain', 'previous-team-support-branch', 'previous-team-hanging-shadow', 'jungle-canopy', 'jungle-ground-leaflitter'];
    await drawn(expected, frame); assert.ok(!(await snapshot(frame)).drawnAssets.some(id => id.startsWith('vulture-')));
    await take('04-hopper-canopy-support-and-shadows', expected);
    await moveTo(frame, 980); assert.ok(!(await snapshot(frame)).drawnAssets.some(id => id.startsWith('vulture-')));
  });
  await check('Reconnaissance shows the generator pickup, pump, guard and bearded leader on the distant plane', async () => {
    await openChapter('H04', frame); await moveTo(frame, 1600);
    const expected = ['guerrilla-pickup-on-blocks', 'camp-water-pump', 'camp-pump-outflow', 'guerrilla-straw-hat', 'guerrilla-bearded-leader'];
    const state = await freezeAfterDraw(expected);
    for (const id of expected) assert.equal(uniqueSprite(state, id).layer, 'distant');
    assert.ok(state.drawnLinks.some(link => link.id === 'camp-pump-belt-recon'));
    assert.equal(state.enemies.length, 0, 'Observation props do not add combat targets');
    assert.equal(state.stepIndex, 0, 'Walking to the view does not automatically complete the scan');
    await capture('04b-camp-reconnaissance-distant-figures', frame); await resume();
  });
  await check('Camp opponents use five appearances; the pickup, belt and outflow are connected visually', async () => {
    await openChapter('H05', frame); await moveTo(frame, 870);
    const expected = ['guerrilla-straw-hat', 'guerrilla-olive-beret', 'guerrilla-machine-gunner', 'guerrilla-camp-camo', 'guerrilla-pickup-on-blocks', 'camp-water-pump', 'camp-pump-outflow', 'camp-earth-ground'];
    await drawn(expected, frame); const state = await snapshot(frame);
    assert.equal(new Set(state.enemies.map(enemy => enemy.artId)).size, 5);
    assert.equal(state.enemies.length, 12); assert.ok(state.enemies.every(enemy => enemy.alive));
    assert.ok(state.drawnLinks.some(link => link.id === 'camp-pump-belt'));
    assert.ok(!state.drawnAssets.includes('guerrilla-pickup')); assert.ok(!state.drawnAssets.includes('camp-fuel-jerrycan-red'));
    await take('05-camp-variants-pickup-pump', expected);
  });
  await check('A grenade draws native compact particles below the flying pose, freezes and expires with simulation time', async () => {
    await page.keyboard.press('k');
    const expected = ['guerrilla-airborne', 'night-impact-fire', 'impact-sparks', 'barrage-smoke-puff'];
    const before = await freezeAfterDraw(expected); assert.ok(before.kills > 0); assert.ok(before.enemies.some(enemy => !enemy.alive));
    const firstAirborne = before.drawnSprites.findIndex(sprite => sprite.id === 'guerrilla-airborne');
    for (const id of expected.slice(1)) assert.ok(before.drawnSprites.findIndex(sprite => sprite.id === id) < firstAirborne);
    const flatColors = await frame.evaluate(() => {
      const canvas = document.querySelector('canvas'), pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let orange = 0, red = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] === 255 && pixels[i + 1] === 157 && pixels[i + 2] === 71) orange++;
        if (pixels[i] === 208 && pixels[i + 1] === 77 && pixels[i + 2] === 72) red++;
      }
      return { opaqueOrangePixels: orange, opaqueRedPixels: red };
    });
    measurements.push({ capture: '06-camp-native-effects-and-airborne.png', ...flatColors });
    assert.ok(flatColors.opaqueOrangePixels < 50 && flatColors.opaqueRedPixels < 50, 'No broad opaque primitive disc remains');
    await capture('06-camp-native-effects-and-airborne', frame); await page.waitForTimeout(500);
    const after = await snapshot(frame); assert.equal(after.kills, before.kills);
    assert.deepEqual(spritesOf(after, 'guerrilla-airborne'), spritesOf(before, 'guerrilla-airborne'));
    await resume(); await page.waitForTimeout(1350); assert.ok(!(await snapshot(frame)).drawnAssets.includes('guerrilla-airborne'));
  });
  await check('After an actual completed assault, the loose straw hat rests on the camp support', async () => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const state = await snapshot(frame), alive = state.enemies.filter(enemy => enemy.alive);
      if (!alive.length) break;
      assert.ok(state.ammo >= 3, 'The encounter remains completable with its real ammunition');
      await moveTo(frame, Math.max(150, alive[0].x + 100));
      const before = await snapshot(frame); await page.keyboard.press('k');
      await frame.waitForFunction(kills => window.Predator1987ReadOnly.snapshot().kills > kills, before.kills, { timeout: 5000 });
    }
    await step(1, frame); assert.equal((await snapshot(frame)).kills, 12);
    // Keep the squad to the left of the support so the hat is inspectable.
    await moveTo(frame, 150);
    const state = await freezeAfterDraw(['camp-straw-hat-resting', 'camp-watchpost']);
    const hat = uniqueSprite(state, 'camp-straw-hat-resting'), support = uniqueSprite(state, 'camp-watchpost');
    assert.equal(hat.layer, 'back');
    assert.ok(Math.abs(hat.x - support.x) < support.width * .5);
    assert.ok(hat.y > support.y - support.height && hat.y < support.y - support.height * .65,
      'The hat lower edge belongs to the upper sack band');
    assert.ok(state.drawnSprites.indexOf(hat) > state.drawnSprites.indexOf(support));
    assert.ok(!state.drawnAssets.includes('camp-pump-outflow'), 'The outflow is removed after the assault');
    await capture('06b-camp-aftermath-supported-straw-hat', frame); await resume();
  });
  await check('The distant wreck draws behind the near burned hut and fire; the scorpion remains in its departure insert', async () => {
    await openChapter('H06', frame); await moveTo(frame, 400);
    const expected = ['camp-helicopter-burned', 'guerrilla-hut-burned', 'camp-fire-smoke'];
    const state = await freezeAfterDraw(expected), wreckIndex = state.drawnSprites.findIndex(sprite => sprite.id === expected[0]);
    for (const id of expected.slice(1)) assert.ok(wreckIndex < state.drawnSprites.findIndex(sprite => sprite.id === id), 'Distant aircraft is painted first');
    assert.equal(uniqueSprite(state, 'camp-helicopter-burned').layer, 'distant');
    await capture('07-distant-wreck-behind-burned-hut', frame); await resume();
    await moveTo(frame, 1185); await step(1, frame); await moveTo(frame, 1600); await page.keyboard.press('e'); await step(2, frame);
    await moveTo(frame, 2080); await take('08-scorpion-departure', 'scorpion-yellow');
  });
  await check('The boar keeps its night scene; leaf cover and low tripwire follow daytime preparation', async () => {
    await openChapter('H09', frame); await moveTo(frame, 620); await take('09-existing-boar-night', 'boar');
    await step(1, frame); await moveTo(frame, 1050); await page.keyboard.press('f'); await step(2, frame);
    await moveTo(frame, 1650); await drawn('trap-leaf-cover', frame);
    assert.ok((await snapshot(frame)).drawnLinks.some(link => link.id === 'trap-low-tripwire'));
    await take('10-day-trap-leaf-cover', 'trap-leaf-cover');
    await moveTo(frame, 1930); await take('11-heart-leaf-jungle-layer', 'jungle-heart-leaf');
  });
  await check('The closed medical panel opens into the assembled close-up, two treatment poses and the open world case', async () => {
    await openChapter('P05', frame); await moveTo(frame, 2600); await step(1, frame);
    const state = await freezeAfterDraw(['medical-kit-panel-closed', 'medical-tree-perch']);
    assert.equal(state.medicalTreated, false);
    assert.equal(uniqueSprite(state, 'medical-kit-panel-closed').layer, 'back');
    assert.ok(!state.drawnAssets.includes('medical-kit-empty') && !state.drawnAssets.includes('medical-kit-open'));
    assert.ok(tools.every(id => !state.drawnAssets.includes(id)), 'Individual tools appear only after the panel opens');
    await capture('12-medical-kit-closed-panel-before-treatment', frame); await resume();
    await page.keyboard.press('e');
    await frame.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic?.id === 'hunter-treatment');
    const close = await freezeAfterDraw(['medical-kit-empty', ...tools]);
    assert.ok(close.cinematic.elapsed < .75, 'The first cinematic phase is the assembled case');
    assertMedicalAssembly(close, 'cinematic');
    assert.ok(!close.drawnAssets.includes('hunter-healing-prep') && !close.drawnAssets.includes('hunter-healing-apply'));
    assert.ok(uniqueSprite(close, 'medical-kit-empty').width >= 900, 'The initial view is a real case close-up');
    await capture('13-medical-treatment-case-closeup', frame); await resume();
    await drawn('hunter-healing-prep', frame); const prep = await freezeAfterDraw('hunter-healing-prep');
    assert.ok(prep.cinematic.elapsed >= .75 && prep.cinematic.elapsed < 1.5);
    await capture('14-medical-treatment-preparation', frame); await resume();
    await drawn('hunter-healing-apply', frame); const apply = await freezeAfterDraw('hunter-healing-apply');
    assert.ok(apply.cinematic.elapsed >= 1.5);
    await capture('15-medical-treatment-application', frame); await resume();
    await frame.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().cinematic, null, { timeout: 5000 });
    const after = await freezeAfterDraw(['medical-kit-empty', 'medical-tree-perch', ...tools]);
    assert.equal(after.medicalTreated, true); assertMedicalAssembly(after, 'back');
    assert.ok(!after.drawnAssets.includes('medical-kit-panel-closed'));
    await capture('15b-medical-kit-open-world-after-treatment', frame); await resume();
  });
  await check('Final hunt wet ground, web and fallen branch props preserve the combat stage', async () => {
    await openChapter('H15', frame); await moveTo(frame, 1250);
    await take('16-final-hunt-wet-ground-web', ['jungle-orb-web', 'wet-jungle-ground']);
    await moveTo(frame, 1940); await drawn('jungle-fallen-branches', frame); assert.equal((await snapshot(frame)).stepIndex, 0);
    await take('17-final-hunt-fallen-branches', 'jungle-fallen-branches');
  });
  const observed = new Set(states.flatMap(state => state.before.drawnAssets));
  const required = [...inventory.assets.filter(asset => asset.enabled !== false).map(asset => asset.id), ...modularBriefing.slice(0, 2),
    'medical-kit-empty', 'medical-kit-panel-closed', 'camp-straw-hat-resting', 'guerrilla-bearded-leader'];
  assert.deepEqual(required.filter(id => !observed.has(id)), [], 'Every active C addition and each D support is seen in a captured playable state');
  assert.ok(!observed.has('camp-fuel-jerrycan-red'));
  checks.push('All ' + inventory.activeCandidateCount + ' active C additions and the six D additions observed; uncertain red study excluded');
  assert.deepEqual(errors, []); assert.deepEqual(httpFailures, []);
  checks.push('No browser exception or failed image request');
} catch (error) {
  failure = String(error.stack || error);
  await capture('failure-unpaused-diagnostic', page.frames().find(frame => frame.url().includes('/installed/')) || page).catch(() => {});
} finally {
  const sourcesAfter = await sourceHashes(), catalogueAfter = await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json'));
  const verificationScriptAfter = await readFile(fileURLToPath(import.meta.url));
  const stable = JSON.stringify(sourcesBefore) === JSON.stringify(sourcesAfter)
    && digest(catalogueBytes) === digest(catalogueAfter) && digest(verificationScriptBefore) === digest(verificationScriptAfter);
  if (!stable && evidenceStage === 'final') failure ||= 'Source files changed during final browser verification.';
  const report = { review: 'predator-1987-film-integration-20261207D', evidenceStage, generatedAt: new Date().toISOString(), version: build.version,
    htmlSha256: build.htmlSha256, bundleMatchesSources, catalogueSha256: digest(catalogueBytes), catalogueSha256After: digest(catalogueAfter), installedDescriptor, preparedHashes,
    verificationScriptSha256: digest(verificationScriptBefore), verificationScriptSha256After: digest(verificationScriptAfter),
    totalAssetCount: build.totalAssetCount, baselineNewAssetCount: inventory.generatedCount, baselineActiveNewAssetCount: inventory.activeCandidateCount,
    browserVersion: browser.version(), executablePath, sourceHashesBefore: sourcesBefore, sourceHashesAfter: sourcesAfter, sourceStable: stable,
    checks, captures, states, measurements, errors, httpFailures, failure, passed: !failure,
    finalEvidenceEligible: evidenceStage === 'final' && stable && Object.values(bundleMatchesSources).every(Boolean) && !failure,
    limitations: ['Actual keyboard/click inputs in the archive preparer and real iframe pause bridge; no navigation through the full React Mausoleum UI.',
      'Desktop Chromium only; no full campaign playthrough or physical mobile-device test.',
      'Rendered assets and bounding boxes do not prove exact film dimensions, every opaque-pixel support contact or human artistic approval.',
      'The pump belt and outflow are static visual connections; the restrained hanging silhouettes and vulture trajectory are qualified adaptations.',
      ...(evidenceStage === 'intermediate' ? ['Intermediate build review only; later source changes require a separate final receipt.'] : [])] };
  await writeFile(resolve(output, 'film-integration-report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'asset-build.source.json'), JSON.stringify(build, null, 2) + '\n');
  await writeFile(resolve(output, 'verification-script.source.txt'), verificationScriptBefore);
  await browser.close(); await new Promise(resolve => server.close(resolve)); await rm(installedRoot, { recursive: true, force: true });
  console.log(JSON.stringify({ passed: !failure, evidenceStage, sourceStable: stable, checks: checks.length, captures: captures.length, htmlSha256: build.htmlSha256, failure }));
}
if (failure) process.exitCode = 1;
