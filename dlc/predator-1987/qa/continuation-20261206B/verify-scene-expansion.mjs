/** Candidate 6 scene expansion evidence; preserves the earlier report. Uses real clicks/keys and the production read-only snapshot. */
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
const output = resolve(process.argv[2] || resolve(here,'browser-scene-expansion-01'));
assert.ok(!existsSync(resolve(output,'scene-expansion-report.json')),'Preserve earlier QA receipts; choose a fresh output directory.');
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
const installedRoot = await mkdtemp(resolve(tmpdir(), 'predator-continuation-20261206B-'));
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
  await page.goto(base + '/standalone'); await ready(page);
  await check('All native-resolution images decode; declared drawn cycles remain distinct from VFX stills', async () => {
    const state = await snapshot(page);
    assert.equal(state.art.length, build.totalAssetCount);
    assert.ok(state.art.every(asset => asset.status === 'ready'));
    assert.equal(build.articulatedSequenceCount, 2);
    assert.equal(build.articulatedFrameCount, 12);
    assert.ok(!build.assets.some(asset => asset.id === 'insertion-door-minigun'));
  });
  await check('Arrival renders the ground crew and restrained rotor dust without enabling combat', async () => {
    await page.getByRole('button', {name:'Arrivée côtière · prologue',exact:true}).click();
    await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic === null);
    await moveTo(page, 600);
    await drawn('military-ground-crew'); await drawn('rotor-dust');
    const before = await snapshot(page);
    await page.keyboard.press('j'); await page.keyboard.press('k');
    const after = await snapshot(page);
    assert.equal(after.ammo,before.ammo); assert.equal(after.kills,0);
    await capture('01-coastal-ground-crew-dust');
    await moveTo(page,1280);await page.keyboard.press('e');
    await page.getByRole('button',{name:'Chapitre suivant',exact:true}).click();
  });
  await check('Coastal props belong to the village scene and coexist with its noncombatants', async () => {
    await moveTo(page,1640);
    for (const id of ['coastal-firewood','coastal-masonry-blocks','coastal-campfire']) await drawn(id);
    await capture('02-coastal-firewood-blocks-fire');
    await moveTo(page,1640);await page.keyboard.press('e');
    await page.getByRole('button',{name:'Rejoindre le briefing',exact:true}).click();
  });
  await check('The nine-second insertion connects cockpit, seated crew and a partial door portrait before rappel', async () => {
    await openChapter('H01');await moveTo(page,1180);await page.keyboard.press('e');await moveTo(page,2390);
    await drawn('insertion-cockpit-background');await drawn('insertion-pilot-back');
    const cockpit = await snapshot(page);
    assert.equal(cockpit.insertionView,'cockpit');
    assert.ok(cockpit.drawnAssets.includes('huey-bell212'));
    await capture('03-insertion-cockpit');
    const groups=[['hawkins','dutch'],['billy'],['mac','blain'],['dillon','poncho']];
    for (let shot=0;shot<4;shot++) {
      await page.waitForFunction(shot => {
        const s=window.Predator1987ReadOnly.snapshot();return s.insertionView==='cabin'&&s.insertionShot===shot;
      },shot);
      const state=await snapshot(page);
      for (const id of groups[shot]) assert.ok(state.drawnAssets.includes(id+'-insertion-seated'));
      await capture('04-insertion-cabin-'+shot);
    }
    await page.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().insertionView==='door-portrait');
    const last=await snapshot(page);assert.ok(last.drawnAssets.includes('insertion-door-gunner'));
    assert.ok(!last.drawnAssets.includes('insertion-door-minigun'));
    await capture('05-insertion-door-portrait');
    const result=await watchCinematic('commando-rappel','06-insertion-rappel');
    assert.equal(result.after.mode,'chapterDone');assert.ok(result.progressAtStart.human.completed.includes('H01'));
  });
  await check('The low watchpost replaces the generic first hut and the bridge remains scenery', async () => {
    await openChapter('H04');await moveTo(page,1200);await drawn('camp-watchpost');await capture('07-camp-low-watchpost');
    await moveTo(page,1770);
    await drawn('camp-footbridge');
    await capture('08-camp-bridge-reconnaissance');
    const before=await snapshot(page);await moveTo(page,1920);const after=await snapshot(page);
    assert.equal(after.lane,before.lane,'The background bridge must not invent a gameplay lane.');
  });
  await check('The camp room insert follows the twelve eliminations and restores H05 step 1', async () => {
    await openChapter('H05');
    for(const [x,targetKills] of [[800,3],[1400,6],[2000,9],[2600,12]]) {
      if((await snapshot(page)).cinematic)break;
      await moveTo(page,x);
      if(x===1400){await drawn('camp-supply-sacks');await drawn('camp-woven-basket');await capture('08b-camp-supplies-before-assault');}
      for(let shot=0;shot<6&&(await snapshot(page)).kills<targetKills;shot++)await page.keyboard.press('j');
      assert.ok((await snapshot(page)).kills>=targetKills,'Eliminate three nearby guards at each firing position.');
    }
    const result=await watchCinematic('camp-rest-hut-background','09-camp-rest-hut');
    assert.equal(result.before.cinematic.id,'camp-rest-hut-insert');
    assert.equal(result.before.cinematic.seconds,3.5);assert.equal(result.before.kills,12);assert.equal(result.before.stepIndex,1);
    assert.ok(result.before.drawnAssets.includes('camp-earthenware-jug'));
    const jug=result.before.drawnSprites.find(s=>s.id==='camp-earthenware-jug');
    assert.ok(Math.abs(jug.x-934.4)<1&&Math.abs(jug.y-378.72)<1,'The jar base remains on the measured table point.');
    assert.equal(result.after.chapterId,'H05');assert.equal(result.after.stepIndex,1);assert.equal(result.after.x,result.before.x);
    assert.ok(!result.progressAtStart.human.completed.includes('H05'));
    for(const [x,id,name] of [[1460,'camp-fire-smoke','10a-camp-fire-after-assault'],[2600,'camp-wood-debris','10b-camp-debris-after-assault']]){
      await moveTo(page,x);await drawn(id);
      const state=await snapshot(page),prop=state.drawnSprites.find(s=>s.id===id);
      assert.ok(prop.x-prop.width/2>=0&&prop.x+prop.width/2<=1280,'The inspected prop is fully inside the captured viewport.');
      await capture(name);
    }
  });
  await check('Waterfall spray appears only as the falling sprite reaches the basin', async () => {
    await openChapter('H12');await moveTo(page,960);
    await page.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().stepIndex===2);
    await moveTo(page,1810);await page.keyboard.press('e');await moveTo(page,2370);
    await drawn('dutch-waterfall-fall');
    const early=await snapshot(page);assert.equal(early.cinematic?.id,'waterfall-descent');
    assert.ok(!early.drawnAssets.includes('waterfall-spray'));
    await drawn('waterfall-spray');await capture('11-waterfall-surface-spray');
    await page.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().cinematic===null);
    assert.equal((await snapshot(page)).mode,'chapterDone');
  });
  await check('Cloak arcs are attached to the existing Hunter only during the river failure', async () => {
    await openChapter('P10');await moveTo(page,920);await page.keyboard.press('v');
    await moveTo(page,1500);await drawn('cloak-malfunction-arcs');
    await page.keyboard.press('v');
    const state=await snapshot(page);
    assert.equal(state.stepIndex,2);assert.ok(state.drawnAssets.includes('jungle-hunter'));
    assert.equal(state.drawnSprites.filter(s=>s.id==='cloak-malfunction-arcs').length,3);
    await capture('12-hunter-cloak-failure');
    await page.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().stepIndex===3);
    assert.ok(!(await snapshot(page)).drawnAssets.includes('cloak-malfunction-arcs'));
  });
  await check('Night impact sprites are triggered by an actual attack and expire', async () => {
    await openChapter('H15');await moveTo(page,1100);
    assert.ok(!(await snapshot(page)).drawnAssets.includes('impact-sparks'));
    await page.keyboard.press('k');
    await drawn('impact-sparks');await drawn('night-impact-fire');await capture('13-night-impact-fire-sparks');
    await page.waitForTimeout(550);
    const after=await snapshot(page);assert.ok(!after.drawnAssets.includes('impact-sparks'));assert.ok(!after.drawnAssets.includes('night-impact-fire'));
  });
  await check('The canonical Predator shot produces sparks while Dutch remains alive', async () => {
    await openChapter('P12');await page.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().stepIndex===1);
    await moveTo(page,900);await page.keyboard.press('k');await drawn('impact-sparks');
    const state=await snapshot(page);assert.equal(state.stepIndex,2);assert.ok(state.targets.find(t=>t.id==='dutch').alive);
    assert.ok(!state.drawnAssets.includes('night-impact-fire'));await capture('14-plasma-impact-canonical-survival');
    await moveTo(page,1650);await page.keyboard.press('e');await moveTo(page,900);await page.keyboard.press('j');
    await moveTo(page,2210);await page.keyboard.press('e');await moveTo(page,2390);await page.keyboard.press('e');
  });
  await check('The distant blast is framed by the transparent cockpit rim and preserves the result', async () => {
    const result=await watchCinematic('extraction-cockpit-overlay','15-blast-through-cockpit');
    assert.ok(result.before.drawnAssets.includes('blast-mushroom-background'));
    const rim=result.before.drawnSprites.find(s=>s.id==='extraction-cockpit-overlay');
    assert.ok(rim.width>=1279&&rim.height>=719);
    assert.equal(result.after.mode,'chapterDone');assert.ok(result.progressAtStart.predator.completed.includes('P12'));
    assert.ok(result.after.targets.find(t=>t.id==='dutch').alive);assert.ok(!result.after.trophies.includes('dutch'));
  });
  await check('The folder reader uses the same prepared image set and supports its pause protocol', async () => {
    await page.goto(base+'/harness');
    const frame=page.frames().find(frame=>frame.url().includes('/installed/'));assert.ok(frame);await ready(frame);
    await openChapter('H04',frame);await moveTo(frame,1200);await drawn('camp-watchpost',frame);
    await capture('16-installed-camp',frame);
    const count=await frame.evaluate(()=>window.__PREDATOR_ART_STATUS__.length);assert.equal(count,build.totalAssetCount);
    await frame.evaluate(()=>window.YautjaArchiveHost.setPaused(true));
    const before=await snapshot(frame);await page.keyboard.down('d');await page.waitForTimeout(120);await page.keyboard.up('d');
    assert.equal((await snapshot(frame)).x,before.x);
  });
  assert.deepEqual(errors,[]);assert.deepEqual(httpFailures,[]);
  checks.push('No browser exception or HTTP asset failure');
} catch(error){failure=String(error.stack||error);await capture('failure').catch(()=>{});}
finally {
  const sourcesAfter=await sourceHashes(),stable=JSON.stringify(sourcesBefore)===JSON.stringify(sourcesAfter);
  if(!stable)failure ||= 'Source files changed during the browser review.';
  const report={review:'predator-1987-scene-expansion-20261206B',generatedAt:new Date().toISOString(),version:build.version,
    htmlSha256:build.htmlSha256,totalAssetCount:build.totalAssetCount,browserVersion:browser.version(),executablePath,
    sourceHashesBefore:sourcesBefore,sourceHashesAfter:sourcesAfter,sourceStable:stable,preparationSha256,
    checks,captures,states,cinematicSaves,layouts,errors,httpFailures,failure,passed:!failure,
    limitations:['Real desktop Chromium inputs and production read-only snapshots; no physical mobile device test.',
      'Generated stills and procedural fades do not certify film timing, articulated cycles, or human canonical 1:1 approval.',
      'Door-mounted M134 generation was blocked and is not included in the delivered PNG set.']};
  await writeFile(resolve(output,'scene-expansion-report.json'),JSON.stringify(report,null,2)+'\n');
  await writeFile(resolve(output,'asset-build.source.json'),JSON.stringify(build,null,2)+'\n');
  await writeFile(resolve(output,'verification-script.source.txt'),await readFile(fileURLToPath(import.meta.url)));
  await browser.close();await new Promise(resolve=>server.close(resolve));await rm(installedRoot,{recursive:true,force:true});
  console.log(JSON.stringify({passed:!failure,checks:checks.length,captures:captures.length,htmlSha256:build.htmlSha256,failure}));
}
if(failure)process.exitCode=1;
