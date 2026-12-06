/** Real keyboard/click checks for the standalone and the existing archive bridge. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildArchiveDlcFiles } from '../../../../scripts/prepare-archive-dlc-runtime.mjs';
import { GAME_DATA } from '../src/game-data.mjs';
import { characterArtId, sceneArtPlan } from '../src/art-runtime.mjs';

const require = createRequire(import.meta.url), { chromium } = require('playwright-core');
const directory = dirname(fileURLToPath(import.meta.url)), packRoot = resolve(directory, '..'), repo = resolve(directory, '../../../..');
const output = resolve(process.argv[2] || resolve(packRoot, `../qa/manual-rechecks/${Date.now()}-browser`));
await mkdir(output, { recursive: true });
const catalogue = JSON.parse(await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json'), 'utf8'));
const pack = catalogue.find(item => item.id === 'predator-1987');
const files = await buildArchiveDlcFiles(pack, repo);
const standalone = await readFile(resolve(packRoot, 'JOUER_PREDATOR_1987.html'));
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
const runtimeFiles = new Map(await Promise.all(build.assets.map(async asset => ['/' + asset.runtimePath, await readFile(resolve(packRoot, asset.runtimePath))])));
const errors = [], checks = [], captures = [], sceneSnapshots = [], chapterRenderReview = [];
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  let bytes, type='text/html';
  if (path === '/standalone') bytes=standalone;
  else if (runtimeFiles.has(path)) {bytes=runtimeFiles.get(path);type='image/webp';}
  else if (path === '/harness') bytes='<!doctype html><html><body style="margin:0"><iframe id="reader" style="border:0;width:100vw;height:100vh" src="/installed/index.html?owner=predator-v04-qa"></iframe><script>window.received=[];window.addEventListener("message",e=>window.received.push(e.data));</script></body></html>';
  else if (path.startsWith('/installed/')) {const file=path.slice('/installed/'.length);bytes=files.get(file);type=file.endsWith('.webp')?'image/webp':file.endsWith('.js')?'text/javascript':file.endsWith('.json')?'application/json':'text/html';}
  if(bytes===undefined){response.writeHead(404);response.end('Not found');return;}
  response.writeHead(200,{'Content-Type':type+';charset=utf-8','Cache-Control':'no-store'});response.end(bytes);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.PREDATOR_CHROMIUM_PATH?{executablePath:process.env.PREDATOR_CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1280,height:850}}),page=await context.newPage();
page.on('pageerror',error=>errors.push(String(error)));
const snapshot=target=>target.evaluate(()=>window.Predator1987ReadOnly.snapshot());
async function moveTo(target,x){const before=await snapshot(target);const key=before.x<x?'d':'q';await page.keyboard.down(key);await target.waitForFunction(({x,forward})=>forward?window.Predator1987ReadOnly.snapshot().x>=x:window.Predator1987ReadOnly.snapshot().x<=x,{x,forward:before.x<x},{timeout:20000});await page.keyboard.up(key);}
async function capture(name){const path=resolve(output,name+'.png');await page.screenshot({path});captures.push(name+'.png');sceneSnapshots.push({capture:name+'.png',...await snapshot(page)});}
async function openChapter(id){await page.keyboard.press('Escape');await page.locator('[data-campaign="'+(id.startsWith('H')?'human':'predator')+'"]').click();await page.locator('.chapterPick').filter({hasText:id+' ·'}).click();}
try {
  await page.goto(base+'/standalone');
  await page.waitForFunction(()=>document.body.dataset.artReady==='true');
  let art=await page.evaluate(()=>window.__PREDATOR_ART_STATUS__);
  assert.equal(art.length,build.totalAssetCount);assert.ok(art.every(x=>x.status==='ready'));checks.push('All declared image bytes decoded in Chromium');
  await page.getByRole('button',{name:'Arrivée côtière · prologue',exact:true}).click();
  await moveTo(page,640);
  await capture('01-arrival-beach');
  let before=await snapshot(page);await page.keyboard.press('j');await page.keyboard.press('k');let after=await snapshot(page);
  assert.equal(after.ammo,before.ammo);assert.equal(after.kills,0);assert.deepEqual(after.trophies,[]);checks.push('Arrival rejects combat actions');
  await moveTo(page,1280);await page.keyboard.press('e');
  await page.getByRole('button',{name:'Chapitre suivant',exact:true}).click();
  await moveTo(page,1120);await capture('02-arrival-base');
  await moveTo(page,1640);await page.keyboard.press('e');
  await page.getByRole('button',{name:'Rejoindre le briefing',exact:true}).click();
  after=await snapshot(page);assert.equal(after.chapterId,'H01');assert.equal(after.prologue,false);assert.deepEqual(after.completedArrival,['A01','A02']);checks.push('Two arrival stages complete through real movement/interactions and connect to H01');
  await moveTo(page,1190);await capture('03-briefing');
  await page.reload();await page.waitForFunction(()=>document.body.dataset.artReady==='true');
  assert.deepEqual((await snapshot(page)).completedArrival,['A01','A02']);checks.push('Arrival completion survives a browser reload');
  await page.getByRole('button',{name:'Carnet visuel',exact:true}).click();
  assert.equal(await page.locator('[data-art-id]').count(),build.totalAssetCount);
  await page.locator('[data-review-location="L27"]').click();
  assert.equal((await snapshot(page)).mode,'review');await moveTo(page,1200);await capture('04-waterfall-review');
  checks.push('Gallery and explicit non-campaign panorama are accessible');
  await openChapter('H05');await moveTo(page,1480);await capture('05-camp-raid');
  await openChapter('H09');await capture('06-night-bivouac');
  await page.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().stepIndex===1,null,{timeout:10000});
  await moveTo(page,1050);await page.keyboard.press('f');await moveTo(page,1710);await page.keyboard.press('f');
  assert.equal((await snapshot(page)).stepIndex,3);await capture('06b-day-net');
  await openChapter('P06');await moveTo(page,1510);await capture('06c-predator-day-net');
  checks.push('H09 changes from night rest to daytime trap construction; P06 trap renders in daylight');
  await openChapter('H15');await moveTo(page,1000);
  await page.keyboard.press('j');await page.keyboard.press('j');await page.keyboard.press('j');
  assert.equal((await snapshot(page)).stepIndex,1);await capture('07-human-masked-duel');
  await page.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().stepIndex===2,null,{timeout:15000});
  await moveTo(page,1780);await page.keyboard.press('e');assert.equal((await snapshot(page)).stepIndex,3);await capture('07b-human-unmasked-duel');
  checks.push('H15 reaches the mask-removal beat through three hits, survival and the physical interaction');
  await openChapter('H13');
  await capture('09-river-before-mud');
  await moveTo(page,1400);await page.keyboard.press('e');
  assert.equal((await snapshot(page)).stepIndex,2);await capture('10-first-mud-cache');
  checks.push('H13 leaves the waterfall, reaches the mud interaction and changes to the first mud state');
  await openChapter('P12');
  await capture('08-predator-masked-duel');
  await page.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().stepIndex===1,null,{timeout:15000});
  await page.keyboard.press('k');assert.equal((await snapshot(page)).stepIndex,2);assert.equal((await snapshot(page)).targets.find(x=>x.id==='dutch').alive,true);
  await moveTo(page,1650);await page.keyboard.press('e');
  assert.equal((await snapshot(page)).stepIndex,3);
  await page.keyboard.press('c');await page.keyboard.press('v');await page.keyboard.press('k');
  after=await snapshot(page);assert.equal(after.cloak,false);assert.equal(after.thermal,false);assert.equal(after.stepIndex,3);
  await moveTo(page,900);await page.keyboard.press('j');after=await snapshot(page);assert.equal(after.stepIndex,4);assert.equal(after.targets.find(x=>x.id==='dutch').alive,true);assert.ok(!after.trophies.includes('dutch'));
  await capture('11-unmasked-duel');
  checks.push('P12 removes mask/caster after interaction, blocks their powers and requires a separate close attack');
  await openChapter('P07');await moveTo(page,900);await page.keyboard.press('v');
  await page.keyboard.press('k');after=await snapshot(page);assert.equal(after.stepIndex,2);assert.equal(after.targets.find(x=>x.id==='mac').alive,false);
  await page.keyboard.press('k');after=await snapshot(page);assert.equal(after.stepIndex,3);assert.equal(after.targets.find(x=>x.id==='dillon').alive,true);assert.equal(after.targets.find(x=>x.id==='dillon').wounded,true);
  await page.keyboard.press('j');assert.equal((await snapshot(page)).stepIndex,3);
  await moveTo(page,1420);await page.keyboard.press('j');after=await snapshot(page);assert.equal(after.stepIndex,4);assert.equal(after.targets.find(x=>x.id==='dillon').alive,false);
  checks.push('P07 uses plasma for Mac and a surviving arm hit followed by real close melee for Dillon');
  const knownArt=new Set(build.assets.map(x=>x.id));
  for(const campaign of GAME_DATA.campaigns)for(const chapter of campaign.chapters){
    await openChapter(chapter.id);await page.waitForTimeout(100);
    const state=await snapshot(page),location=GAME_DATA.locations.find(x=>x.id===chapter.location),plan=sceneArtPlan(location,chapter,{stepIndex:0});
    const expected=new Set([plan.background,...plan.props.map(x=>x.asset)].filter(Boolean));
    for(const id of [chapter.playable,...(chapter.companions||[]),...(chapter.targets||[]),...(chapter.observers||[]).map(x=>x.id),...(chapter.boss?[chapter.boss]:[]),...(chapter.enemies?['guerrilla']:[])])for(const asset of characterArtId(id,{civilian:chapter.costume==='civilian',chapterId:chapter.id,stepIndex:0}))expected.add(asset);
    const missingArt=[...expected].filter(id=>!knownArt.has(id));
    assert.equal(state.chapterId,chapter.id);assert.equal(state.mode,'play');assert.ok(state.art.every(x=>x.status==='ready'));
    chapterRenderReview.push({chapterId:chapter.id,locationId:state.locationId,stepIndex:state.stepIndex,drawnAssets:state.drawnAssets,expectedAssets:[...expected],missingArt,assertion:'render-selection-only; no chapter-victory assertion'});
  }
  assert.equal(chapterRenderReview.length,28);assert.ok(chapterRenderReview.every(x=>x.missingArt.length===0));
  checks.push('All 28 campaign chapters selected and rendered in the same loaded document, with no missing declared sprite IDs');
  await page.goto(base+'/harness');
  const frame=page.frames().find(frame=>frame.url().includes('/installed/'))||await new Promise(resolve=>page.once('framenavigated',resolve));
  await frame.waitForFunction(()=>window.YautjaArchiveHost?.ready&&document.body.dataset.artReady==='true');
  assert.deepEqual((await snapshot(frame)).completedArrival,[]);
  checks.push('Native owner save is isolated from the completed standalone arrival');
  await frame.getByRole('button',{name:'Arrivée côtière · prologue',exact:true}).click();
  await moveTo(frame,680);before=await snapshot(frame);
  await frame.evaluate(()=>window.YautjaArchiveHost.setPaused(true));await page.keyboard.down('d');await page.waitForTimeout(120);await page.keyboard.up('d');
  after=await snapshot(frame);assert.equal(after.x,before.x);
  await frame.evaluate(()=>window.YautjaArchiveHost.setPaused(false));await moveTo(frame,760);assert.ok((await snapshot(frame)).x>before.x);checks.push('Mausoleum archive bridge pauses and resumes simulation');
  await page.keyboard.press('Alt+Escape');await page.waitForFunction(()=>window.received.some(value=>value.type==='yautja:archive-dlc:return'&&value.id==='predator-1987'));
  checks.push('Archive return shortcut posts the existing Mausoleum return event');
  assert.deepEqual(errors,[]);
  const report={version:pack.version,standaloneSha256:createHash('sha256').update(standalone).digest('hex'),assetBuild:{total:build.totalAssetCount,generated:build.generatedAssetCount,reused:build.reusedAssetCount},viewport:{width:1280,height:850},checks,captures,sceneSnapshots,chapterRenderReview,errors,limitations:['Static poses; no frame-by-frame animation certification','28 chapter selections are a rendering review, not 28 completed missions','Browser checks do not certify artistic 1:1 fidelity','Native archive bridge tested in an isolated host, not a full campaign save slot UI']};
  await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({passed:checks.length,assets:build.totalAssetCount,output,errors}));
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
