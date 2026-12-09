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

const motionSamples = [];
async function sampleMotion(sequenceId, expectedFrames, label) {
  const observed = new Set(); let direction = 'd';
  await page.keyboard.down(direction);
  try {
    for (let i = 0; i < 80; i++) {
      await page.waitForTimeout(25);
      const current = await snapshot(page);
      if (sequenceId === 'dutch-river-swim' && ((direction === 'd' && current.x > 620) || (direction === 'q' && current.x < 260))) {
        await page.keyboard.up(direction); direction = direction === 'd' ? 'q' : 'd'; await page.keyboard.down(direction);
      }
      const pose = current.drawnSprites.find(sprite => sprite.sequence === sequenceId);
      if (pose) observed.add(pose.frameIndex);
      motionSamples.push({label, x: current.x, moving: current.moving, distance: current.motionDistance, pose});
      if ([3, 15, 28].includes(i)) await capture(label + '-moving-' + i);
    }
  } finally { await page.keyboard.up('d'); await page.keyboard.up('q'); }
  await page.waitForTimeout(60);
  assert.equal(observed.size, expectedFrames, label + ': every declared frame must actually be selected during displacement');
  return [...observed].sort((a,b) => a-b);
}
let failure;
try {
  await page.goto(base + '/standalone'); await ready(page);
  await check('The final native sheets and all declared images decode', async () => {
    const status = await page.evaluate(() => window.__PREDATOR_ART_STATUS__);
    assert.equal(status.length, build.totalAssetCount);
    assert.ok(status.every(asset => asset.status === 'ready'));
    assert.equal(build.articulatedSequenceCount, 2);
    assert.equal(build.articulatedFrameCount, 12);
  });
  await check('Dutch walks through eight native cells and returns to his still on release', async () => {
    await openChapter('H02'); await drawn('dutch-combat');
    await sampleMotion('dutch-combat-walk', 8, '01-walk');
    const idle = await snapshot(page);
    assert.equal(idle.moving, false);
    assert.ok(idle.drawnAssets.includes('dutch-combat'));
    assert.ok(!idle.drawnSprites.some(sprite => sprite.sequence === 'dutch-combat-walk'));
    await page.waitForTimeout(160);
    assert.equal((await snapshot(page)).motionDistance, idle.motionDistance);
    await capture('02-walk-idle');
  });
  await check('Opposing directions and world bounds stop gait; reverse movement preserves native cells', async () => {
    await page.keyboard.down('d'); await page.keyboard.down('q'); await page.waitForTimeout(100);
    const stopped = await snapshot(page);
    assert.equal(stopped.moving, false);
    assert.ok(!stopped.drawnSprites.some(sprite => sprite.sequence));
    await page.keyboard.up('d'); await page.waitForTimeout(160);
    const reverse = await snapshot(page);
    assert.ok(reverse.drawnSprites.some(sprite => sprite.sequence === 'dutch-combat-walk' && sprite.flip));
    await capture('03-walk-reverse'); await page.keyboard.up('q');
    await page.keyboard.down('q');
    try { await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().x <= 80); }
    finally { await page.waitForTimeout(90); }
    const boundary = await snapshot(page);
    assert.equal(boundary.moving, false);
    assert.ok(!boundary.drawnSprites.some(sprite => sprite.sequence));
    await page.keyboard.up('q');
  });
  await check('The cabin montage shows all seven seated identities on the existing bench', async () => {
    await openChapter('H01'); await moveTo(page, 1180); await page.keyboard.press('e');
    await moveTo(page, 2390);
    const groups = [['hawkins','dutch'],['billy'],['mac','blain'],['dillon','poncho']];
    const seen = new Set();
    for (let shot = 0; shot < 4; shot++) {
      await page.waitForFunction(shot => window.Predator1987ReadOnly.snapshot().insertionShot === shot, shot);
      const current = await snapshot(page);
      for (const id of groups[shot]) {
        assert.ok(current.drawnAssets.includes(id + '-insertion-seated')); seen.add(id);
      }
      assert.equal(current.drawnAssets.includes('insertion-cassette-player'), shot === 2);
      assert.ok(!current.drawnAssets.includes('helicopter-bench-seat'), 'Use the existing background bench without adding a duplicate seat.');
      assert.ok(!current.drawnAssets.includes('dutch-civilian'));
      await capture('04-insertion-shot-' + shot);
    }
    assert.equal(seen.size, 7);
    const result = await watchCinematic('commando-rappel', '05-insertion-rappel');
    assert.equal(result.after.mode, 'chapterDone');
  });
  await check('The early retreat uses all three supporters without duplicate bodies', async () => {
    await openChapter('H10'); await drawn('poncho-carried-trio');
    const current = await snapshot(page);
    for (const id of ['poncho-wounded','dutch-hunt-late','anna']) assert.ok(!current.drawnAssets.includes(id));
    await capture('06a-early-carried-trio');
  });
  await check('Dutch supports Poncho alone at the later crossing while Anna is ahead', async () => {
    await openChapter('H12'); await drawn('dutch-supporting-poncho-duo'); await drawn('anna');
    const current = await snapshot(page);
    for (const id of ['poncho-wounded','dutch-hunt-late','poncho-carried-trio']) assert.ok(!current.drawnAssets.includes(id));
    const duo = current.drawnSprites.find(sprite => sprite.id === 'dutch-supporting-poncho-duo');
    const anna = current.drawnSprites.find(sprite => sprite.id === 'anna');
    assert.ok(anna.x > duo.x, 'Anna walks ahead instead of being attached to Poncho.');
    await capture('06b-late-carried-duo');
    await moveTo(page, 960);
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 2, null, {timeout: 10000});
    assert.ok(!(await snapshot(page)).drawnAssets.includes('dutch-supporting-poncho-duo'));
  });
  await check('Poncho chapter completion persists before the fall and leads into the water chapter', async () => {
    await moveTo(page, 1810); await page.keyboard.press('e'); await moveTo(page, 2370);
    const result = await watchCinematic('dutch-waterfall-fall', '07-waterfall-descent');
    assert.equal(result.before.cinematic.id, 'waterfall-descent');
    assert.ok(result.progressAtStart.human.completed.includes('H12'));
    assert.equal(result.after.mode, 'chapterDone');
    await page.getByRole('button', {name:'Chapitre suivant', exact:true}).click();
    assert.equal((await snapshot(page)).chapterId, 'H13');
    await drawn('dutch-river-swim-sheet'); await capture('08-swim-idle');
    assert.ok(!(await snapshot(page)).drawnAssets.includes('dutch-river'));
  });
  await check('Swimming selects four arm poses and rests at the waterline without standing', async () => {
    const before = await snapshot(page);
    assert.equal(before.drawnSprites.find(sprite => sprite.sequence === 'dutch-river-swim').frameIndex, 0);
    await page.keyboard.press('z');
    assert.equal((await snapshot(page)).lane, 0);
    await sampleMotion('dutch-river-swim', 4, '09-swim');
    const idle = await snapshot(page);
    assert.equal(idle.stepIndex, 0);
    assert.equal(idle.drawnSprites.find(sprite => sprite.sequence === 'dutch-river-swim').frameIndex, 0);
    assert.ok(!idle.drawnAssets.includes('dutch-river'));
    assert.equal(idle.drawnSprites.find(sprite => sprite.sequence === 'dutch-river-swim').y, 548);
  });
  await check('The shore selects low crawling then the existing mud-vest state at the interaction', async () => {
    await moveTo(page, 1000); await drawn('dutch-bank-crawl');
    const bank = await snapshot(page);
    assert.equal(bank.stepIndex, 1);
    assert.ok(!bank.drawnAssets.includes('dutch-river-swim-sheet'));
    assert.ok(!bank.drawnAssets.includes('dutch-river'));
    assert.ok(bank.drawnSprites.find(sprite => sprite.id === 'dutch-bank-crawl').height < 100);
    await capture('10-bank-crawl');
    await moveTo(page, 1380); await page.keyboard.press('e');
    await drawn('dutch-mud-vest'); assert.equal((await snapshot(page)).stepIndex, 2);
    await capture('11-mud-after-bank');
  });
  await check('The Predator sees the carried target; after the hit the surviving pair stays visible', async () => {
    await openChapter('P09'); await moveTo(page, 900); await drawn('dutch-supporting-poncho-duo');
    const before = await snapshot(page);
    assert.equal(before.targets.find(target => target.id === 'poncho').alive, true);
    await capture('12-predator-carried-target');
    await page.keyboard.press('k');
    const after = await snapshot(page);
    assert.equal(after.targets.find(target => target.id === 'poncho').alive, false);
    assert.equal(after.stepIndex, 1);
    await page.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().drawnAssets.includes('dutch-supporting-poncho-duo'));
    await drawn('dutch-hunt-late'); await drawn('anna');
    await capture('13-carried-survivors');
  });
  await check('The optional medical action shows both treatment states once and resumes at the same position', async () => {
    await openChapter('P05'); await moveTo(page, 2700);
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, {timeout: 15000});
    const before = await snapshot(page); await page.keyboard.press('e');
    await drawn('hunter-healing-prep'); await capture('14-healing-prep');
    assert.equal((await snapshot(page)).medicalTreated, true);
    await drawn('hunter-healing-apply'); await capture('15-healing-apply');
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic === null);
    const after = await snapshot(page);
    assert.equal(after.x, before.x); assert.equal(after.stepIndex, before.stepIndex);
    await page.keyboard.press('e'); await page.waitForTimeout(60);
    const repeated = await snapshot(page);
    assert.equal(repeated.cinematic, null); assert.equal(repeated.medicalTreated, true);
    assert.equal(repeated.hp, after.hp); assert.equal(repeated.energy, after.energy);
  });
  await check('The installed reader pauses sheet motion and releases held input without losing the scene', async () => {
    await page.goto(base + '/harness');
    const frame = page.frames().find(frame => frame.url().includes('/installed/'));
    await frame.waitForFunction(() => window.YautjaArchiveHost?.ready && document.body.dataset.artReady === 'true');
    await openChapter('H02', frame);
    await page.keyboard.down('d'); await page.waitForTimeout(160);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(true));
    const paused = await snapshot(frame); await page.waitForTimeout(180);
    const stillPaused = await snapshot(frame);
    assert.equal(stillPaused.x, paused.x); assert.equal(stillPaused.motionDistance, paused.motionDistance);
    assert.deepEqual(stillPaused.drawnSprites, paused.drawnSprites);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(false));
    await page.waitForTimeout(120);
    assert.equal((await snapshot(frame)).x, paused.x);
    assert.equal((await snapshot(frame)).moving, false);
    await page.keyboard.up('d');
    await capture('16-installed-motion-paused', frame);
  });
  assert.deepEqual(errors, []); assert.deepEqual(httpFailures, []);
  await check('A failed walk sheet keeps the loaded standing sprite and real movement controls', async () => {
    await page.route('**/runtime-assets/dutch-combat-walk-sheet.webp', route => route.fulfill({status:404,contentType:'text/plain',body:'Intentional failed sheet'}));
    await page.goto(base + '/standalone'); await ready(page); await openChapter('H02');
    const before = await snapshot(page); await page.keyboard.down('d'); await page.waitForTimeout(160);
    const after = await snapshot(page); await page.keyboard.up('d');
    assert.ok(after.x > before.x); assert.ok(after.drawnAssets.includes('dutch-combat'));
    assert.ok(!after.drawnSprites.some(sprite => sprite.sequence === 'dutch-combat-walk'));
    await capture('17-missing-walk-sheet');
    await page.unroute('**/runtime-assets/dutch-combat-walk-sheet.webp');
  });
  assert.deepEqual(errors, []);
  assert.ok(httpFailures.every(failure => failure.status === 404 && failure.url.endsWith('/runtime-assets/dutch-combat-walk-sheet.webp')));
  assert.deepEqual(await sourceHashes(), sourcesBefore, 'The tested source/build changed during verification');
} catch (error) {
  failure = {message:String(error),stack:error.stack};
  await page.keyboard.up('d').catch(()=>{}); await page.keyboard.up('q').catch(()=>{});
  await page.screenshot({path:resolve(output,'failure.png')}).catch(()=>{});
} finally {
  const report = {
    version:build.version,browser:await browser.version(),
    environment:{node:process.version,sharp:require('sharp').versions.sharp,playwrightCore:require('playwright-core/package.json').version},
    status:failure?'failed':'passed',sourceHashes:sourcesBefore,htmlSha256:build.htmlSha256,
    verificationScriptSha256:digest(await readFile(fileURLToPath(import.meta.url))),
    checks,captures,states,motionSamples,cinematicSaves,errors,httpFailures,failure,
    limitations:['Two articulated cycles are measured reconstructions, not consecutive film frames or artistic1:1 approval.',
      'Seated/carry/crawl/fall/treatment PNGs remain fixed poses; camera cuts and displacement do not create a full motion cycle.',
      'The installed reader uses a local iframe harness; the full production host and a physical touch device are not asserted.'],
  };
  await writeFile(resolve(output,'motion-scenes-report.json'),JSON.stringify(report,null,2)+'\n');
  await writeFile(resolve(output,'verification-script.source.txt'),await readFile(fileURLToPath(import.meta.url)));
  await writeFile(resolve(output,'asset-build.source.json'),JSON.stringify(build,null,2)+'\n');
  await browser.close(); await new Promise(resolve=>server.close(resolve));
  await rm(installedRoot,{recursive:true,force:true});
}
if(failure){console.error(failure.message);process.exitCode=1;}
else console.log(JSON.stringify({passed:checks.length,assets:build.totalAssetCount,captures:captures.length,output}));
