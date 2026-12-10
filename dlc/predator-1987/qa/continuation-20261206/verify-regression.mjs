/** Candidate 5 regression evidence; preserves the earlier report. Uses real clicks/keys and the production read-only snapshot. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, createReadStream } from 'node:fs';
import { tmpdir } from 'node:os';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildArchiveDlcFiles } from '../../../../scripts/prepare-archive-dlc-runtime.mjs';

const require = createRequire(import.meta.url), { chromium } = require('playwright-core');
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..'), packRoot = resolve(here, '../../v0.4.0');
const output = resolve(process.argv[2] || here);
await mkdir(output, { recursive: true });
const digest = value => createHash('sha256').update(value).digest('hex');
const trackedSources = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-manifest.json',
  'src/art-runtime.mjs', 'src/art-sequences.json', 'src/browser-engine.js', 'src/game-data.json', 'src/progress.mjs',
  'src/styles.css', 'src/template.html', 'scripts/build.mjs'];
const sourceHashes = async () => Object.fromEntries(await Promise.all(trackedSources.map(async path => [path, digest(await readFile(resolve(packRoot, path)))])));
const sourcesBefore = await sourceHashes();
const preparationSource = resolve(repo, 'scripts/prepare-archive-dlc-runtime.mjs');
const preparationSha256 = digest(await readFile(preparationSource));
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
assert.equal(build.delivery, 'relative-images', 'Build the current folder player before this review');
const catalogue = JSON.parse(await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json'), 'utf8'));
const pack = catalogue.find(value => value.id === 'predator-1987');
const installed = await buildArchiveDlcFiles(pack, repo);
const standalone = await readFile(resolve(packRoot, build.entry));
assert.equal(digest(standalone), build.htmlSha256);
// Stream files on demand. The archive preparer is exercised once, then its byte
// map is released before Chromium decodes the native-size image library.
const installedRoot = await mkdtemp(resolve(tmpdir(), 'predator-continuation-20261206-'));
const installedPaths = new Map();
for (const [path, bytes] of installed) {
  const destination = resolve(installedRoot, path);
  await mkdir(dirname(destination), {recursive: true});
  await writeFile(destination, bytes);
  installedPaths.set(path, destination);
}
installed.clear();
const runtimeImages = new Map(build.assets.map(asset => ['/' + asset.runtimePath, resolve(packRoot, asset.runtimePath)]));
const checks = [], captures = [], layouts = [], errors = [], httpFailures = [], states = [], cinematicSaves = [];
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  let bytes, servedPath, type = 'text/html';
  if (path === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  if (path === '/standalone') bytes = standalone;
  else if (runtimeImages.has(path)) { servedPath = runtimeImages.get(path); type = 'image/webp'; }
  else if (path === '/harness') bytes = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id="reader" style="border:0;width:100vw;height:100dvh" src="/installed/index.html?owner=predator-continuation-qa"></iframe><script>window.received=[];window.addEventListener("message",e=>window.received.push(e.data));</script></body></html>';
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
const executablePath = process.env.PREDATOR_CHROMIUM_PATH
  || [chromium.executablePath(), '/tmp/chromium', '/usr/bin/chromium'].find(path => existsSync(path));
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
const page = await context.newPage();
page.on('pageerror', error => errors.push(String(error)));
page.on('response', response => { if (response.status() >= 400) httpFailures.push({ url: new URL(response.url()).pathname, status: response.status() }); });
const snapshot = target => target.evaluate(() => window.Predator1987ReadOnly.snapshot());
const ready = target => target.waitForFunction(() => document.body.dataset.artReady === 'true');
async function check(label, run) {
  await run(); checks.push(label); console.log('PASS ' + label);
}
async function moveTo(target, x) {
  const before = await snapshot(target), forward = before.x < x;
  if (Math.abs(before.x - x) < 8) return;
  const key = forward ? 'd' : 'q';
  await page.keyboard.down(key);
  try {
    await target.waitForFunction(({ x, forward }) => {
      const state = window.Predator1987ReadOnly.snapshot();
      return forward ? state.x >= x : state.x <= x;
    }, { x, forward }, { timeout: 20000 });
  } finally { await page.keyboard.up(key); }
  await page.waitForTimeout(100);
}
async function capture(name, target = page) {
  const filename = name + '.png';
  await page.screenshot({ path: resolve(output, filename) });
  captures.push(filename); states.push({ capture: filename, ...await snapshot(target) });
}
async function openChapter(id, target = page) {
  await page.keyboard.press('Escape');
  await target.locator('[data-campaign="' + (id.startsWith('H') ? 'human' : 'predator') + '"]').click();
  await target.locator('.chapterPick').filter({ hasText: id + ' ·' }).click();
  await target.waitForFunction(id => window.Predator1987ReadOnly.snapshot().chapterId === id, id);
}
async function drawn(id, target = page) {
  await target.waitForFunction(id => window.Predator1987ReadOnly.snapshot().drawnAssets.includes(id), id, { timeout: 5000 });
}
async function watchCinematic(asset, captureName, target = page) {
  await target.waitForFunction(asset => {
    const state = window.Predator1987ReadOnly.snapshot();
    return state.cinematic && state.drawnAssets.includes(asset);
  }, asset, { timeout: 15000 });
  const before = await snapshot(target);
  const progressAtStart = await target.evaluate(() => JSON.parse(localStorage.getItem('yautja.predator1987.v04') || 'null'));
  cinematicSaves.push({ cinematicId: before.cinematic.id, chapterId: before.chapterId,
    human: progressAtStart?.human, predator: progressAtStart?.predator, arrival: progressAtStart?.arrival });
  assert.ok(before.cinematic.id && before.cinematic.seconds > 0);
  await capture(captureName, target);
  await page.keyboard.down('d'); await page.waitForTimeout(140); await page.keyboard.up('d');
  for (const key of ['j', 'k', 'e', 'f', 'c', 'v']) await page.keyboard.press(key);
  const during = await snapshot(target);
  assert.equal(during.cinematic?.id, before.cinematic.id);
  assert.equal(during.x, before.x, 'Cinematic movement is frozen');
  assert.equal(during.ammo, before.ammo, 'Cinematic attacks do not consume ammunition');
  assert.equal(during.energy, before.energy, 'Cinematic actions do not alter energy');
  await target.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic === null, null, { timeout: 15000 });
  return { before, after: await snapshot(target), progressAtStart };
}
async function layout(label, target = page) {
  const result = await target.evaluate(() => {
    const rect = element => { const r = element.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; };
    return { viewport: { width: innerWidth, height: innerHeight }, documentWidth: document.documentElement.scrollWidth,
      stage: rect(document.querySelector('.stage')), canvas: rect(document.querySelector('canvas')),
      overlays: [...document.querySelectorAll('.overlay:not(.hidden) .panel')].map(rect) };
  });
  layouts.push({ label, ...result });
  assert.ok(result.documentWidth <= result.viewport.width + 1, label + ': horizontal page overflow');
  assert.ok(result.stage.x >= -1 && result.stage.right <= result.viewport.width + 1, label + ': stage clipped horizontally');
  for (const panel of result.overlays) {
    assert.ok(panel.x >= -1 && panel.right <= result.viewport.width + 1, label + ': panel clipped horizontally');
    assert.ok(panel.y >= -1 && panel.bottom <= result.viewport.height + 1, label + ': panel clipped vertically');
  }
  return result;
}
async function mobileHudLayout(width) {
  const result = await page.evaluate(() => {
    const raw = element => {
      const r = element.getBoundingClientRect();
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const canvas = raw(document.querySelector('canvas'));
    const panels = [...document.querySelectorAll('.chapterCard,.objectiveCard,.meterCard,.hint,.toast.show,.planeBadge')]
      .filter(element => {
        const style = getComputedStyle(element), r = element.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > .05 && r.width > 0 && r.height > 0;
      }).map(element => ({ selector: element.className, text: element.textContent.trim(), ...raw(element) }));
    const clips = panels.map(r => ({ x: Math.max(r.x, canvas.x), right: Math.min(r.right, canvas.right),
      y: Math.max(r.y, canvas.y), bottom: Math.min(r.bottom, canvas.bottom) })).filter(r => r.right > r.x && r.bottom > r.y);
    const xs = [...new Set(clips.flatMap(r => [r.x, r.right]))].sort((a, b) => a - b);
    let covered = 0;
    for (let i = 0; i < xs.length - 1; i++) {
      const spans = clips.filter(r => r.x < xs[i + 1] && r.right > xs[i]).map(r => [r.y, r.bottom]).sort((a, b) => a[0] - b[0]);
      let end = -Infinity, height = 0;
      for (const [top, bottom] of spans) { height += Math.max(0, bottom - Math.max(top, end)); end = Math.max(end, bottom); }
      covered += (xs[i + 1] - xs[i]) * height;
    }
    return { canvas, panels, hudBoundsCoverageFraction: covered / (canvas.width * canvas.height), viewport: { width: innerWidth, height: innerHeight } };
  });
  layouts.push({ label: width + '-hud-visibility', ...result });
  assert.ok(result.panels.some(panel => panel.selector.includes('chapterCard') && panel.text.includes('A01')),
    width + ': chapter information should remain visible');
  assert.ok(result.panels.some(panel => panel.selector.includes('objectiveCard') && panel.text),
    width + ': current objective should remain visible');
  assert.ok(result.hudBoundsCoverageFraction < .5,
    width + ': the HUD bounding boxes cover at least half the playable image (' + result.hudBoundsCoverageFraction.toFixed(3) + ')');
  for (const panel of result.panels) {
    assert.ok(panel.x >= -1 && panel.y >= -1 && panel.right <= result.viewport.width + 1 && panel.bottom <= result.viewport.height + 1,
      width + ': visible HUD panel is clipped by the viewport: ' + panel.selector);
  }
}

let failure;
try {
  await check('Offline folder loads every declared image via file URLs with no fetch', async () => {
    const offlineContext = await browser.newContext({ viewport: { width: 1280, height: 850 } });
    const local = await offlineContext.newPage(), requests = [], localErrors = [];
    local.on('request', request => requests.push(request.url()));
    local.on('pageerror', error => localErrors.push(String(error)));
    await local.addInitScript(() => { window.fetch = () => { throw new Error('Offline folder must not require fetch'); }; });
    await local.goto(pathToFileURL(resolve(packRoot, build.entry)).href);
    await ready(local);
    const status = await local.evaluate(() => window.__PREDATOR_ART_STATUS__);
    assert.equal(status.length, build.totalAssetCount); assert.ok(status.every(asset => asset.status === 'ready'));
    assert.ok(requests.every(url => url.startsWith('file:'))); assert.deepEqual(localErrors, []);
    await offlineContext.close();
  });
  await page.goto(base + '/standalone'); await ready(page);
  await check('Published folder decodes the final image count through HTTP', async () => {
    const status = await page.evaluate(() => window.__PREDATOR_ART_STATUS__);
    assert.equal(status.length, build.totalAssetCount); assert.ok(status.every(asset => asset.status === 'ready'));
    await layout('desktop-menu');
  });
  await check('Orbital prologue shows Earth and ship before the existing coastal arrival', async () => {
    await page.getByRole('button', { name: 'Arrivée côtière · prologue', exact: true }).click();
    const result = await watchCinematic('orbital-earth-background', '00-orbital-prologue');
    assert.ok(result.before.drawnAssets.includes('orbital-hunter-ship'));
    assert.equal(result.after.chapterId, 'A01'); assert.equal(result.after.stepIndex, 0);
    assert.deepEqual(result.after.completedArrival, []);
  });
  await check('Coastal arrival remains peaceful and both stages connect to briefing', async () => {
    await moveTo(page, 600); await drawn('huey-bell212'); await capture('01-coastal-arrival');
    const before = await snapshot(page); await page.keyboard.press('j'); await page.keyboard.press('k');
    const after = await snapshot(page); assert.equal(after.ammo, before.ammo); assert.equal(after.kills, 0); assert.deepEqual(after.trophies, []);
    await moveTo(page, 1280); await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Chapitre suivant', exact: true }).click();
    await moveTo(page, 1120); await capture('02-coastal-base');
    await moveTo(page, 1640); await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Rejoindre le briefing', exact: true }).click();
    assert.equal((await snapshot(page)).chapterId, 'H01');
    await page.reload(); await ready(page);
    assert.deepEqual((await snapshot(page)).completedArrival, ['A01', 'A02']);
  });
  await check('Briefing connects the cabin and rappel before the unchanged chapter result', async () => {
    await openChapter('H01'); await moveTo(page, 1180); await page.keyboard.press('e');
    assert.equal((await snapshot(page)).stepIndex, 1);
    await moveTo(page, 2390); assert.equal((await snapshot(page)).stepIndex, 2);
    await drawn('helicopter-insertion-background'); await capture('02b-insertion-flight');
    const before = await snapshot(page); await page.keyboard.down('d'); await page.waitForTimeout(140); await page.keyboard.up('d');
    await page.keyboard.press('j'); await page.keyboard.press('k');
    const after = await snapshot(page); assert.equal(after.x, before.x); assert.equal(after.ammo, before.ammo);
    const rappel = await watchCinematic('commando-rappel', '02c-canopy-rappel');
    assert.ok(rappel.before.drawnAssets.includes('insertion-canopy-background'));
    assert.equal(rappel.after.chapterId, 'H01'); assert.equal(rappel.after.mode, 'chapterDone');
    assert.ok(rappel.progressAtStart.human.completed.includes('H01')); assert.equal(rappel.progressAtStart.human.unlocked, 1);
    assert.ok(await page.getByRole('button', { name: 'Chapitre suivant', exact: true }).isVisible());
  });
  await check('Camp renders pump and pickup with current scene assets', async () => {
    await openChapter('H05'); await moveTo(page, 1330);
    await drawn('camp-water-pump'); await capture('03-camp');
    const state = await snapshot(page);
    assert.ok(state.drawnAssets.includes('guerrilla-pickup'));
    assert.ok(state.drawnLinks.some(link => link.id === 'camp-pump-belt'), 'Pickup and pump connection must be drawn');
    if (build.assets.some(asset => asset.id === 'camp-satchel')) {
      assert.ok(state.drawnAssets.includes('camp-satchel'));
      const pickup = state.drawnSprites.find(sprite => sprite.id === 'guerrilla-pickup');
      const satchel = state.drawnSprites.find(sprite => sprite.id === 'camp-satchel');
      assert.ok(satchel.x >= pickup.x - pickup.width / 2 && satchel.x <= pickup.x + pickup.width / 2,
        'The satchel remains horizontally inside the truck body');
      assert.ok(satchel.y < pickup.y && satchel.y > pickup.y - pickup.height,
        'The satchel sits in the truck body instead of on the ground');
    }
  });
  await check('Camp office insert follows the confrontation and restores the same chapter position', async () => {
    await openChapter('H06'); await moveTo(page, 1600);
    assert.equal((await snapshot(page)).stepIndex, 1);
    const before = await snapshot(page); await page.keyboard.press('e');
    const result = await watchCinematic('camp-office-background', '03a-camp-office');
    assert.equal(result.before.cinematic.id, 'camp-office-insert');
    assert.ok(!result.progressAtStart.human.completed.includes('H06'), 'An interior insert must not mark the chapter complete');
    assert.equal(result.after.chapterId, 'H06'); assert.equal(result.after.stepIndex, 2);
    assert.equal(result.after.x, before.x); assert.equal(result.after.mode, 'play');
    await page.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().drawnAssets.includes('camp-office-background'));
  });
  await check('Post-barrage inspection reveals the dedicated green-blood leaf', async () => {
    await openChapter('H08'); await moveTo(page, 2420);
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 2, null, { timeout: 15000 });
    await drawn('green-blood-leaf'); await drawn('mac-minigun'); await capture('03b-green-blood-leaf');
  });
  await check('Predator can use the separate medical kit once during the retreat', async () => {
    await openChapter('P05'); await moveTo(page, 2700);
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, { timeout: 15000 });
    await drawn('medical-kit-open'); await capture('04-medical-kit');
    await page.keyboard.press('e'); assert.equal((await snapshot(page)).medicalTreated, true);
    const after = await snapshot(page); await page.keyboard.press('e');
    assert.equal((await snapshot(page)).medicalTreated, true); assert.equal((await snapshot(page)).stepIndex, after.stepIndex);
  });
  await check('Net capture uses the occupied pose, freezes movement and releases into the torn state', async () => {
    await openChapter('P06'); await moveTo(page, 1100); await drawn('trap-net'); await capture('05-net-intact');
    await page.keyboard.down('z');
    try { await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().lane === 2); }
    finally { await page.keyboard.up('z'); }
    await moveTo(page, 1490); await page.keyboard.press('e');
    assert.equal((await snapshot(page)).stepIndex, 1, 'Canopy interaction cannot skip the capture');
    assert.equal((await snapshot(page)).netCaptured, false);
    await page.keyboard.down('s');
    try { await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().netCaptured, null, { timeout: 10000 }); }
    finally { await page.keyboard.up('s'); }
    await drawn('trap-net-occupied'); await capture('05b-net-occupied');
    const trapped = await snapshot(page);
    assert.equal(trapped.stepIndex, 1); assert.ok(!trapped.drawnAssets.includes('jungle-hunter'), 'The free Hunter must not duplicate the captive composite');
    await page.keyboard.down('d'); await page.waitForTimeout(140); await page.keyboard.up('d');
    await page.keyboard.press('c'); await page.keyboard.press('k');
    assert.equal((await snapshot(page)).x, trapped.x); assert.equal((await snapshot(page)).cloak, false);
    await page.keyboard.press('e'); assert.equal((await snapshot(page)).stepIndex, 2);
    assert.equal((await snapshot(page)).netCaptured, false);
    await drawn('trap-net-torn'); await capture('06-net-torn');
  });
  await check('Daytime trap construction exposes the guarded Mac razor detail', async () => {
    await openChapter('H09');
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, { timeout: 10000 });
    await moveTo(page, 1050); await page.keyboard.press('f');
    await moveTo(page, 1710); await page.keyboard.press('f');
    assert.equal((await snapshot(page)).stepIndex, 3);
    await drawn('mac-razor'); await capture('06b-day-watch-razor');
  });
  await check('Waterfall to mud changes Dutch costume after the river interaction', async () => {
    await openChapter('H13'); await drawn('waterfall-background'); await capture('07-waterfall');
    await moveTo(page, 1380); await page.keyboard.press('e');
    assert.equal((await snapshot(page)).stepIndex, 2); await drawn('dutch-mud-vest'); await capture('08-mud-cover');
  });
  await check('Final duel removes mask/caster and keeps Dutch alive through melee', async () => {
    await openChapter('P12');
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, { timeout: 15000 });
    await moveTo(page, 900); await page.keyboard.press('k'); assert.equal((await snapshot(page)).stepIndex, 2);
    await moveTo(page, 1650); await page.keyboard.press('e'); assert.equal((await snapshot(page)).stepIndex, 3);
    await drawn('jungle-hunter-unmasked'); await capture('09-unmasked-duel');
    assert.ok((await snapshot(page)).drawnLinks.some(link => link.id === 'counterweight-suspension'));
    await page.keyboard.press('c'); await page.keyboard.press('v'); await page.keyboard.press('k');
    const blocked = await snapshot(page); assert.equal(blocked.cloak, false); assert.equal(blocked.thermal, false); assert.equal(blocked.stepIndex, 3);
    await moveTo(page, 900); await page.keyboard.press('j');
    const after = await snapshot(page); assert.equal(after.stepIndex, 4); assert.equal(after.targets.find(target => target.id === 'dutch').alive, true); assert.ok(!after.trophies.includes('dutch'));
    await moveTo(page, 2210); await page.keyboard.press('e');
    await drawn('hunter-wristbomb-open-r2'); await capture('10-final-countdown');
    assert.ok(!(await snapshot(page)).drawnLinks.some(link => link.id === 'counterweight-suspension'));
  });
  await check('Predator self-destruct reaches the distant blast and records its chapter result', async () => {
    await moveTo(page, 2390); await page.keyboard.press('e');
    const result = await watchCinematic('blast-mushroom-background', '10b-predator-distant-blast');
    assert.equal(result.after.chapterId, 'P12'); assert.equal(result.after.mode, 'chapterDone');
    assert.ok(result.progressAtStart.predator.completed.includes('P12')); assert.equal(result.progressAtStart.predator.unlocked, 11);
    assert.equal(result.after.targets.find(target => target.id === 'dutch').alive, true);
    assert.ok(!result.after.trophies.includes('dutch'));
  });
  await check('Human duel escape reaches the same blast without changing chapter indices', async () => {
    await openChapter('H15'); await moveTo(page, 1500);
    for (let shot = 0; shot < 3; shot++) await page.keyboard.press('j');
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 2, null, { timeout: 12000 });
    await moveTo(page, 1780); await page.keyboard.press('e');
    assert.equal((await snapshot(page)).stepIndex, 3);
    await moveTo(page, 2260); await page.keyboard.press('e');
    assert.equal((await snapshot(page)).stepIndex, 4);
    await moveTo(page, 2510);
    const result = await watchCinematic('blast-mushroom-background', '10c-human-distant-blast');
    assert.equal(result.after.chapterId, 'H15'); assert.equal(result.after.mode, 'chapterDone');
    assert.ok(result.progressAtStart.human.completed.includes('H15')); assert.equal(result.progressAtStart.human.unlocked, 15);
  });
  await check('Extraction boards the cabin and freezes movement and combat during flight', async () => {
    await openChapter('H16');
    if (build.assets.some(asset => asset.id === 'blast-aftermath-background')) await drawn('blast-aftermath-background');
    await capture('11a-extraction-exterior');
    await moveTo(page, 1830); await page.keyboard.press('e');
    assert.equal((await snapshot(page)).stepIndex, 2); await drawn('helicopter-cabin-background');
    await drawn('extraction-pilot');
    for (const id of ['dutch-extraction-seated', 'anna-extraction-seated']) {
      if (build.assets.some(asset => asset.id === id)) await drawn(id);
    }
    await capture('11-extraction-cabin');
    const before = await snapshot(page); await page.keyboard.down('d'); await page.waitForTimeout(180); await page.keyboard.up('d');
    await page.keyboard.press('j'); const after = await snapshot(page); assert.equal(after.x, before.x); assert.equal(after.ammo, before.ammo);
  });
  for (const width of [390, 320]) await check('Menus, gallery, keyboard play and HUD remain usable at ' + width + ' px', async () => {
    await page.setViewportSize({ width, height: 844 });
    await page.keyboard.press('Escape'); await layout(width + '-menu');
    await page.getByRole('button', { name: 'Carnet visuel', exact: true }).click();
    assert.equal(await page.locator('[data-art-id]').count(), build.totalAssetCount);
    await page.getByRole('button', { name: 'Retour aux campagnes', exact: true }).click();
    await page.getByRole('button', { name: 'Arrivée côtière · prologue', exact: true }).click();
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic === null, null, { timeout: 10000 });
    await moveTo(page, 600); await layout(width + '-play'); await mobileHudLayout(width); await capture('12-mobile-' + width);
    await page.keyboard.press('Escape');
    await page.locator('[data-campaign="human"]').click();
    await page.locator('.chapterPick').filter({ hasText: 'H16 ·' }).click();
    assert.equal((await snapshot(page)).chapterId, 'H16');
  });
  await page.setViewportSize({ width: 1280, height: 850 });
  await check('Mausoleum bridge isolates the owner, releases held input, pauses and resumes', async () => {
    await page.goto(base + '/harness');
    const frame = page.frames().find(frame => frame.url().includes('/installed/'));
    assert.ok(frame); await frame.waitForFunction(() => window.YautjaArchiveHost?.ready && document.body.dataset.artReady === 'true');
    assert.deepEqual((await snapshot(frame)).completedArrival, []);
    await frame.getByRole('button', { name: 'Arrivée côtière · prologue', exact: true }).click();
    await frame.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic?.id === 'orbital-prologue');
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(true));
    const pausedFilm = await snapshot(frame); await page.waitForTimeout(180);
    assert.equal((await snapshot(frame)).cinematic.elapsed, pausedFilm.cinematic.elapsed, 'A paused host also freezes the cinematic clock');
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(false));
    await watchCinematic('orbital-earth-background', '13a-mausoleum-orbit', frame);
    await moveTo(frame, 600); await page.keyboard.down('d'); await page.waitForTimeout(70);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(true));
    const paused = await snapshot(frame); await page.waitForTimeout(180);
    assert.equal((await snapshot(frame)).x, paused.x);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(false)); await page.waitForTimeout(150);
    assert.equal((await snapshot(frame)).x, paused.x, 'Held input is released on pause');
    await page.keyboard.up('d'); await moveTo(frame, 760); assert.ok((await snapshot(frame)).x > paused.x);
    await capture('13-mausoleum-reader', frame);
    await page.keyboard.press('Alt+Escape');
    await page.waitForFunction(() => window.received.some(value => value.type === 'yautja:archive-dlc:return' && value.id === 'predator-1987'));
  });
  assert.deepEqual(httpFailures, []); assert.deepEqual(errors, []);
  await check('A controlled missing Huey image does not break play or return controls', async () => {
    await page.route('**/runtime-assets/huey-bell212.webp', route => route.fulfill({ status: 404, contentType: 'text/plain', body: 'Intentional image failure' }));
    await page.goto(base + '/harness');
    const frame = page.frames().find(frame => frame.url().includes('/installed/'));
    await frame.waitForFunction(() => window.YautjaArchiveHost?.ready && document.body.dataset.artReady === 'true');
    const status = await frame.evaluate(() => window.__PREDATOR_ART_STATUS__);
    assert.equal(status.find(asset => asset.id === 'huey-bell212').status, 'error');
    assert.ok(status.filter(asset => asset.id !== 'huey-bell212').every(asset => asset.status === 'ready'));
    await frame.getByRole('button', { name: 'Arrivée côtière · prologue', exact: true }).click();
    await frame.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic === null, null, { timeout: 10000 });
    await moveTo(frame, 640); assert.equal((await snapshot(frame)).mode, 'play');
    await capture('14-missing-huey-fallback', frame);
    await page.keyboard.press('Alt+Escape');
    await page.waitForFunction(() => window.received.some(value => value.type === 'yautja:archive-dlc:return'));
    assert.equal(await frame.evaluate(() => window.YautjaArchiveHost.errorReason), null);
    await page.unroute('**/runtime-assets/huey-bell212.webp');
  });
  await check('A missing occupied-net image preserves a visible player and an escape interaction', async () => {
    await page.route('**/runtime-assets/trap-net-occupied.webp', route => route.fulfill({ status: 404, contentType: 'text/plain', body: 'Intentional occupied-net image failure' }));
    await page.goto(base + '/standalone'); await ready(page);
    const status = await page.evaluate(() => window.__PREDATOR_ART_STATUS__);
    assert.equal(status.find(asset => asset.id === 'trap-net-occupied').status, 'error');
    assert.ok(status.filter(asset => asset.id !== 'trap-net-occupied').every(asset => asset.status === 'ready'));
    await openChapter('P06'); await moveTo(page, 1490);
    assert.equal((await snapshot(page)).netCaptured, false, 'A failed image must not trap an invisible player');
    await drawn('jungle-hunter'); await capture('15-missing-occupied-net-fallback');
    await page.keyboard.press('e'); assert.equal((await snapshot(page)).stepIndex, 2);
    await drawn('trap-net-torn');
    await page.unroute('**/runtime-assets/trap-net-occupied.webp');
  });
  assert.deepEqual(errors, []);
  assert.ok(httpFailures.every(failure => failure.status === 404 &&
    ['/runtime-assets/huey-bell212.webp', '/runtime-assets/trap-net-occupied.webp'].some(path => failure.url.endsWith(path))));
  assert.deepEqual(await sourceHashes(), sourcesBefore, 'The source/build changed during verification');
  assert.equal(digest(await readFile(preparationSource)), preparationSha256, 'The archive preparation changed during verification');
} catch (error) {
  failure = { message: String(error), stack: error.stack };
  await page.screenshot({ path: resolve(output, 'failure.png') }).catch(() => {});
} finally {
  const report = {
    version: pack.version, buildVersion: build.version, browser: await browser.version(),
    environment: { node: process.version, sharp: require('sharp').versions.sharp, playwrightCore: require('playwright-core/package.json').version },
    sourceHashes: sourcesBefore, verificationScriptSha256: digest(await readFile(fileURLToPath(import.meta.url))), preparationSha256, htmlSha256: digest(standalone), assetBuild: { total: build.totalAssetCount,
      active: build.activeAssetCount, generated: build.generatedAssetCount, reused: build.reusedAssetCount, archived: build.archivedStudyCount },
    status: failure ? 'failed' : 'passed', checks, captures, states, cinematicSaves, layouts, errors, httpFailures, failure,
    limitations: ['Real interaction checks cover the listed routes, not every campaign chapter.',
      'Mobile checks use the existing keyboard controls; touch controls are not asserted.',
      'Articulated sheets are checked separately by verify-motion-scenes.mjs; rendering alone does not certify artistic1:1 fidelity.',
      'The Mausoleum bridge runs in a local iframe harness, not the complete production host application.'],
  };
  await writeFile(resolve(output, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); await new Promise(resolve => server.close(resolve));
  await rm(installedRoot, {recursive: true, force: true});
  await writeFile(resolve(output, 'verification-script.source.txt'), await readFile(fileURLToPath(import.meta.url)));
  await writeFile(resolve(output, 'asset-build.source.json'), JSON.stringify(build, null, 2) + '\n');
}
if (failure) { console.error(failure.message); process.exitCode = 1; }
else console.log(JSON.stringify({ passed: checks.length, assets: build.totalAssetCount, captures: captures.length, output }));
