/** Candidate 9: native missing-film assets, actual inputs and installed-reader pause. */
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
const output = resolve(process.argv[2] || resolve(here, 'browser-01'));
const scope = process.argv[3] || 'all';
assert.ok(['all', 'duel'].includes(scope), 'Supported scopes: all, duel.');
assert.ok(!existsSync(resolve(output, 'film-completion-report.json')), 'Choose a new directory; preserve previous receipts.');
await mkdir(output, { recursive: true });
const digest = value => createHash('sha256').update(value).digest('hex');
const trackedSources = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-manifest.json',
  'src/art-runtime.mjs', 'src/film-completion.mjs', 'src/art-sequences.json', 'src/browser-engine.js', 'src/game-data.json',
  'src/progress.mjs', 'src/styles.css', 'src/template.html', 'scripts/build.mjs'];
const sourceHashes = async () => Object.fromEntries(await Promise.all(trackedSources.map(async path => [path, digest(await readFile(resolve(packRoot, path)))])));
const sourcesBefore = await sourceHashes();
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
assert.equal(build.version, '0.4.0-candidate.9');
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
  await run(); checks.push(label); console.log('PASS ' + label);
}
async function moveTo(target, x) {
  await target.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().cinematic, null, {timeout: 15000});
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

const inventory=JSON.parse(await readFile(resolve(packRoot,'docs/FILM_COMPLETION_ASSETS_20261207C.json'),'utf8'));
let failure;
try {
  await page.goto(base+'/standalone'); await ready(page);
  await check('Every delivered native image decodes; the four existing sequences retain 20 cells',async()=>{
    const state=await snapshot(page);
    assert.equal(state.art.length,build.totalAssetCount);
    assert.ok(state.art.every(asset=>asset.status==='ready'));
    assert.equal(build.articulatedSequenceCount,4);assert.equal(build.articulatedFrameCount,20);
  });
  await page.goto(base+'/harness');
  const frame=page.frames().find(frame=>frame.url().includes('/installed/')); assert.ok(frame);await ready(frame);
  const freeze=()=>frame.evaluate(()=>window.YautjaArchiveHost.setPaused(true));
  const resume=()=>frame.evaluate(()=>window.YautjaArchiveHost.setPaused(false));
  const take=async(name)=>{await freeze();await capture(name,frame);await resume();};
  await check('Briefing details display the three modular objects beside the existing photographs',async()=>{
    await openChapter('H01',frame);await moveTo(frame,1180);
    for(const id of ['briefing-ceiling-fan','briefing-green-lamp','briefing-bottles','recon-photographs'])await drawn(id,frame);
    const state=await snapshot(frame);
    assert.equal(state.drawnSprites.filter(s=>s.id==='briefing-green-lamp').length,1);
    assert.equal(state.drawnSprites.find(s=>s.id==='briefing-green-lamp').layer,'detail');
    await take('01-briefing-modular-details');
  });
  await check('Hopper discovery has perched vultures, a one-way departure and anchored narrative silhouettes',async()=>{
    await openChapter('H03',frame);await moveTo(frame,995);await drawn('vulture-perched',frame);
    await take('02-hopper-perched-vultures');
    await moveTo(frame,1060);await drawn('vulture-flight',frame);await freeze();
    const before=await snapshot(frame);await capture('03-vulture-flight-paused',frame);
    await page.waitForTimeout(500);const after=await snapshot(frame);
    assert.equal(after.vultureFlightElapsed,before.vultureFlightElapsed);
    assert.deepEqual(after.drawnSprites.filter(s=>s.id==='vulture-flight'),before.drawnSprites.filter(s=>s.id==='vulture-flight'));
    await resume();await moveTo(frame,1690);
    for(const id of ['jungle-moss-trunk','jungle-hanging-moss-curtain','previous-team-support-branch','previous-team-hanging-shadow','jungle-canopy','jungle-ground-leaflitter'])await drawn(id,frame);
    assert.ok(!(await snapshot(frame)).drawnAssets.some(id=>id.startsWith('vulture-')));
    await take('04-hopper-canopy-support-and-shadows');
    await moveTo(frame,980);assert.ok(!(await snapshot(frame)).drawnAssets.some(id=>id.startsWith('vulture-')));
  });
  await check('Camp opponents use all five stable appearances and the corrected pickup drives its pump',async()=>{
    await openChapter('H05',frame);await moveTo(frame,870);
    for(const id of ['guerrilla-straw-hat','guerrilla-olive-beret','guerrilla-machine-gunner','guerrilla-camp-camo','guerrilla-pickup-on-blocks','camp-water-pump','camp-pump-outflow','camp-earth-ground'])await drawn(id,frame);
    const state=await snapshot(frame);
    assert.equal(new Set(state.enemies.map(e=>e.artId)).size,5);
    assert.equal(state.enemies.length,12);assert.ok(state.enemies.every(e=>e.alive));
    assert.ok(state.drawnLinks.some(link=>link.id==='camp-pump-belt'));
    assert.ok(!state.drawnAssets.includes('guerrilla-pickup'));
    assert.ok(!state.drawnAssets.includes('camp-fuel-jerrycan-red'));
    await take('05-camp-variants-pickup-pump');
  });
  await check('An actual grenade death emits an intact flying pose which freezes and expires with simulation time',async()=>{
    await page.keyboard.press('k');await drawn('guerrilla-airborne',frame);await freeze();
    const before=await snapshot(frame);assert.ok(before.kills>0);assert.ok(before.enemies.some(e=>!e.alive));
    await capture('06-camp-airborne-stunt-pose',frame);await page.waitForTimeout(500);
    const after=await snapshot(frame);assert.equal(after.kills,before.kills);
    assert.deepEqual(after.drawnSprites.filter(s=>s.id==='guerrilla-airborne'),before.drawnSprites.filter(s=>s.id==='guerrilla-airborne'));
    await resume();await page.waitForTimeout(1350);assert.ok(!(await snapshot(frame)).drawnAssets.includes('guerrilla-airborne'));
  });
  await check('Aftermath aircraft appears on departure and the scorpion belongs to the later close insert',async()=>{
    await openChapter('H06',frame);await moveTo(frame,400);await drawn('camp-helicopter-burned',frame);
    await take('07-camp-burned-helicopter');
    await moveTo(frame,1185);await step(1,frame);await moveTo(frame,1600);await page.keyboard.press('e');await step(2,frame);
    await moveTo(frame,2080);await drawn('scorpion-yellow',frame);await take('08-scorpion-departure');
  });
  await check('The existing boar stays in its night scene; new leaf cover and low tripwire follow daytime preparation',async()=>{
    await openChapter('H09',frame);await moveTo(frame,620);await drawn('boar',frame);await take('09-existing-boar-night');
    await step(1,frame);await moveTo(frame,1050);await page.keyboard.press('f');await step(2,frame);
    await moveTo(frame,1650);await drawn('trap-leaf-cover',frame);
    assert.ok((await snapshot(frame)).drawnLinks.some(link=>link.id==='trap-low-tripwire'));
    await take('10-day-trap-leaf-cover');
    await moveTo(frame,1930);await drawn('jungle-heart-leaf',frame);await take('11-heart-leaf-jungle-layer');
  });
  await check('Medical instruments remain on the supported kit and have four readable close views',async()=>{
    await openChapter('P05',frame);await moveTo(frame,2700);await step(1,frame);
    for(const id of ['medical-kit-open','medical-tree-perch','medical-oval-instrument-large','medical-oval-instrument-small','medical-surgical-clamp','medical-veterinary-injector'])await drawn(id,frame);
    await take('12-medical-kit-perch-and-instruments');
    await page.keyboard.press('e');await frame.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().cinematic?.id==='hunter-treatment');
    await take('13-medical-treatment-instrument-details');
  });
  await check('The final hunt receives its wet ground, web and fallen branch props without changing the combat stage',async()=>{
    await openChapter('H15',frame);await moveTo(frame,1250);await drawn('jungle-orb-web',frame);await drawn('wet-jungle-ground',frame);
    await take('14-final-hunt-wet-ground-web');
    await moveTo(frame,1940);await drawn('jungle-fallen-branches',frame);assert.equal((await snapshot(frame)).stepIndex,0);
    await take('15-final-hunt-fallen-branches');
  });
  const observed=new Set(states.flatMap(state=>state.before.drawnAssets));
  const missing=inventory.assets.filter(asset=>asset.enabled!==false&&!observed.has(asset.id)).map(asset=>asset.id);
  assert.deepEqual(missing,[],'Every new active candidate must be seen in a captured playable state');
  assert.ok(!observed.has('camp-fuel-jerrycan-red'));
  checks.push('All '+inventory.activeCandidateCount+' active new candidates observed in playable captures; uncertain red study excluded');
  assert.deepEqual(errors,[]);assert.deepEqual(httpFailures,[]);
  checks.push('No browser exception or failed image request');
} catch(error){failure=String(error.stack||error);await capture('failure',page.frames().find(f=>f.url().includes('/installed/'))||page).catch(()=>{});}
finally {
  const sourcesAfter=await sourceHashes(),stable=JSON.stringify(sourcesBefore)===JSON.stringify(sourcesAfter);
  if(!stable)failure||='Source files changed during browser verification.';
  const report={review:'predator-1987-film-completion-20261207C',generatedAt:new Date().toISOString(),version:build.version,
    htmlSha256:build.htmlSha256,totalAssetCount:build.totalAssetCount,newAssetCount:inventory.generatedCount,activeNewAssetCount:inventory.activeCandidateCount,
    browserVersion:browser.version(),executablePath,sourceHashesBefore:sourcesBefore,sourceHashesAfter:sourcesAfter,sourceStable:stable,
    checks,captures,states,errors,httpFailures,failure,passed:!failure,
    limitations:['Desktop Chromium with actual keyboard and click input; no full campaign playthrough or physical mobile-device test.',
      'Reference-guided candidates and procedural motion do not establish human artistic approval, extra drawn frames, or canonical 1:1 fidelity.',
      'The hanging remains use intentionally restrained shadow silhouettes; the unverified red fuel-can study is excluded.']};
  await writeFile(resolve(output,'film-completion-report.json'),JSON.stringify(report,null,2)+'\n');
  await writeFile(resolve(output,'asset-build.source.json'),JSON.stringify(build,null,2)+'\n');
  await writeFile(resolve(output,'verification-script.source.txt'),await readFile(fileURLToPath(import.meta.url)));
  await browser.close();await new Promise(resolve=>server.close(resolve));await rm(installedRoot,{recursive:true,force:true});
  console.log(JSON.stringify({passed:!failure,checks:checks.length,captures:captures.length,htmlSha256:build.htmlSha256,failure}));
}
if(failure)process.exitCode=1;

