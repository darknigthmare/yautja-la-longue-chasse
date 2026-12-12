// Actual production panels, reducers, save writer and native image assets.
// Test-only host supplies prepared campaign states and station coordinates;
// this is not a full GameClient navigation or 108 level traversal test.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { nativeApprenticeQaV3 } from '../tests/helpers/apprentice-native-v3.mjs';
import { apprenticeLoyaltyFixtureV4 } from '../tests/fixtures/apprentice-loyalty-v4/campaign.mjs';

const cwd = process.cwd(), run = promisify(execFile);
const output = resolve(process.env.APPRENTICE_LOYALTY_QA_OUTPUT || 'work/life-paths-v4/apprentice-loyalty');
await mkdir(output, { recursive: true });
const { load } = await nativeApprenticeQaV3({ modules: ['app/game/systems/companionLoyaltyContractsV1.ts'] });
const f = apprenticeLoyaltyFixtureV4(load), velka = apprenticeLoyaltyFixtureV4(load, { id: 'apprentice-velka' });
const roster = load('app/game/systems/apprenticeRosterV2.ts').APPRENTICE_ROSTER_V2;
const ready = f.ready(), pending = f.fieldHunt(f.perform(ready, { type: 'begin-loyalty', id: f.id })).save;
let final = velka.begun();
for (const chapter of velka.contract.chapters) {
  final = velka.fieldHunt(final, chapter).save;
  if (chapter.chapter < 6) final = velka.perform(final, { type: 'loyalty-respond', id: velka.id, choiceId: 'respect' });
}
const fixtures = { ready, pending, final, mobile: pending };
const built = await build({ stdin: { contents: `
import React, {useState} from 'react'; import {createRoot} from 'react-dom/client';
import Mentorship from './app/game/ApprenticeMentorshipPanelV2';
import Residence from './app/game/CompanionResidencePanel';
import {actCompanionResidence} from './app/game/systems/companionResidence';
import {actApprenticeMentorshipV2} from './app/game/systems/apprenticeMentorshipV2';
import {SHIP_INTERIOR_25D_ROOMS} from './app/game/systems/shipInterior25d';
import {loadSaveWithStatus,writeSaveWithStatus,exportSave} from './app/game/save';
const fixtures=${JSON.stringify(fixtures)}, scenario=new URLSearchParams(location.search).get('scenario')||'ready';
const key='apprentice-loyalty-v4-'+scenario, shipId=${JSON.stringify(f.shipId)};
if(!localStorage.getItem(key))localStorage.setItem(key,exportSave(fixtures[scenario]||fixtures.ready));
const storage={get length(){return localStorage.length},key:i=>localStorage.key(i),getItem:k=>localStorage.getItem(k),
  setItem:(k,v)=>{if(window.__qaDenyWrite)throw Error('quota exceeded');localStorage.setItem(k,v)},removeItem:k=>localStorage.removeItem(k)};
function Host(){
 const [save,setSave]=useState(()=>loadSaveWithStatus(storage,key).save),[mode,setMode]=useState('mentor'),[room,setRoom]=useState('clan-archives');
 window.__qaSave=()=>save;window.__qaDisk=()=>localStorage.getItem(key);
 const observe=()=>({site:'personal',roomId:room,...SHIP_INTERIOR_25D_ROOMS[room].station.approach});
 const commit=next=>{const written=writeSaveWithStatus(next,storage,key);if(written.persisted)setSave(written.save);return written.persisted};
 const action=(command,observation)=>{const result=actCompanionResidence(command,{save,selectedShipId:shipId,ownedShipIds:[shipId],active:true,site:'personal',observation});
  if(!result.accepted)return false;if(!result.changed)return true;return commit({...save,companionResidence:result.state,profile:{...save.profile,clanMarks:result.clanMarks},...(result.expeditionRoster?{expeditionRoster:result.expeditionRoster}:{})});};
 const mentor=command=>{const result=actApprenticeMentorshipV2(save,command);return result.ok&&commit({...save,apprenticeMentorshipV2:result.state});};
 return <><nav aria-label='Hôte de recette'><button data-qa-mentor onClick={()=>setMode('mentor')}>Dossier des apprentis</button><button data-qa-away onClick={()=>setRoom('training-arena')}>Poste de formation</button></nav>
 {mode==='mentor'?<Mentorship save={save} onAction={mentor} onOpenCompanions={()=>{setRoom('clan-archives');setMode('residence')}} onPrepareHunt={mission=>{window.__qaBriefing=mission;return true}}/>
 :<Residence controlled={{save,selectedShipId:shipId,ownedShipIds:[shipId],onAction:action}} site='personal' suspended={false} stationId={room} observe={observe} onNavigate={setRoom}/>}</>;
}
createRoot(document.getElementById('root')).render(<Host/>);
`, resolveDir: cwd, loader: 'tsx' }, bundle: true, jsx: 'automatic', write: false, format: 'esm', platform: 'browser',
  minify: true, define: { 'process.env.NODE_ENV': '"production"' }, loader: { '.css': 'local-css' },
  outdir: '/tmp/apprentice-loyalty-ui-memory', logLevel: 'silent' });
const js = built.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = built.outputFiles.find(file => file.path.endsWith('.css')).contents;
const assets = new Map(), assetFailures = [], browserErrors = [];
async function asset(path) {
  if (!assets.has(path)) assets.set(path, (async () => {
    const local = resolve(cwd, `public${path}`);
    if (existsSync(local)) return readFile(local);
    const { stdout } = await run('git', ['show', `HEAD:public${path}`], { cwd, encoding: 'buffer', maxBuffer: 16 * 1024 * 1024 });
    return stdout;
  })());
  return assets.get(path);
}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/app.js') { res.writeHead(200, { 'content-type': 'application/javascript' }); res.end(js); return; }
  if (path === '/app.css') { res.writeHead(200, { 'content-type': 'text/css' }); res.end(css); return; }
  if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  if (path.startsWith('/game/') && !path.includes('..')) {
    try { const bytes = await asset(path); res.writeHead(200, { 'content-type': path.endsWith('.webp') ? 'image/webp' : 'image/png' }); res.end(bytes); }
    catch (error) { assetFailures.push({ path, error: String(error) }); res.writeHead(404); res.end(); }
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end('<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;padding:16px;background:#081511;color:#e3e7d8;font-family:Arial,sans-serif}nav{display:flex;gap:8px;margin-bottom:12px}nav button{padding:10px;font:inherit}button{max-width:100%}</style><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script></html>');
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`, results = [];
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.APPRENTICE_LOYALTY_QA_BROWSER ||
    (existsSync('/tmp/chromium') ? '/tmp/chromium' : existsSync('/usr/lib/chromium/chromium') ? '/usr/bin/chromium' : undefined),
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-background-networking'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage(); page.on('pageerror', error => browserErrors.push(error.stack || error.message));
  const arc = (page, id = f.id) => page.evaluate(id => window.__qaSave().companionResidence.loyalty?.find(row => row.id === id), id);
  const openArchives = async (page, id) => {
    await page.locator(`[data-apprentice-loyalty-v4="${id}"]`).getByRole('button', { name: 'Rejoindre son dossier aux archives' }).click();
    await page.locator('[data-companion-residence-panel] > summary').click();
    await page.locator(`[data-companion-loyalty="${id}"]`).waitFor();
  };
  const noOverflow = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  await page.goto(url + '/?scenario=ready');
  await page.locator('[data-apprentice-panel]').waitFor();
  for (const profile of roster) {
    await page.locator(`[data-apprentice-select="${profile.id}"]`).click();
    await page.locator(`[data-apprentice-loyalty-v4="${profile.id}"]`).waitFor();
    assert.equal(await page.locator(`[data-apprentice-loyalty-v4="${profile.id}"] ol li`).count(), 6);
  }
  await noOverflow(page); results.push('20 individual dossiers and 120 visible chapter entries');
  await page.locator(`[data-apprentice-select="${f.id}"]`).click();
  await page.locator(`[data-apprentice-dossier="${f.id}"] img`).evaluate(img => img.decode());
  await openArchives(page, f.id);
  await page.locator(`[data-companion-loyalty-start="${f.id}"]`).click();
  assert.equal((await arc(page)).status, 'active'); assert.equal((await arc(page)).receipts.length, 0);
  await page.reload();
  await page.locator(`[data-apprentice-loyalty-briefing="${f.id}"]`).click();
  assert.equal(await page.evaluate(() => window.__qaBriefing), f.contract.chapters[0].missionId);
  await page.locator(`[data-apprentice-loyalty-v4="${f.id}"]`).screenshot({ path: resolve(output, 'kaira-active-desktop.png') });
  results.push('Archive acceptance persists and next briefing callback receives the actual first mission');

  await page.goto(url + '/?scenario=pending'); await openArchives(page, f.id);
  const choice = id => `[data-companion-loyalty-choice="${f.contract.chapters[0].questId}:${id}"]`;
  const before = await page.evaluate(() => window.__qaDisk());
  await page.locator(choice('rupture')).click();
  assert.equal(await page.evaluate(() => window.__qaDisk()), before);
  assert.equal((await arc(page)).chapterIndex, 0);
  assert.match(await page.locator('[data-companion-residence-panel]').innerText(), /Kaïra-Thal refuse/);
  await page.locator('[data-qa-away]').click();
  assert.equal(await page.locator(choice('respect')).isDisabled(), true);
  await page.getByRole('button', { name: 'Rejoindre les archives', exact: true }).click();
  await page.evaluate(() => { window.__qaDenyWrite = true; });
  await page.locator(choice('respect')).click();
  assert.equal(await page.evaluate(() => window.__qaDisk()), before);
  assert.equal((await arc(page)).chapterIndex, 0);
  assert.match(await page.locator('[data-companion-residence-panel]').innerText(), /campagne n’a pas confirmé/);
  await page.locator(`[data-companion-loyalty="${f.id}"]`).screenshot({ path: resolve(output, 'kaira-pending-archive.png') });
  await page.reload(); await openArchives(page, f.id);
  assert.equal((await arc(page)).status, 'awaiting-debrief');
  await page.locator(choice('respect')).click();
  assert.equal((await arc(page)).chapterIndex, 1);
  await page.reload(); assert.equal((await arc(page)).chapterIndex, 1);
  results.push('Personal refusal, actual station gate, quota refusal, reload and successful retry preserve one receipt');

  await page.goto(url + '/?scenario=final'); await openArchives(page, velka.id);
  assert.match(await page.locator(`[data-companion-loyalty="${velka.id}"]`).innerText(), /ferme ses départs dans ta triade/);
  await page.locator(`[data-companion-loyalty-choice="${velka.contract.chapters[5].questId}:independent"]`).click();
  assert.equal((await arc(page, velka.id)).status, 'independent');
  await page.reload(); await page.locator(`[data-apprentice-loyalty-v4="${velka.id}"]`).waitFor();
  assert.match(await page.locator(`[data-apprentice-native-dossier="${velka.id}"]`).innerText(), /Route indépendante/);
  assert.equal(await page.locator(`[data-apprentice-loyalty-briefing="${velka.id}"]`).count(), 0);
  await page.locator(`[data-apprentice-loyalty-v4="${velka.id}"]`).screenshot({ path: resolve(output, 'velka-independent-desktop.png') });
  results.push('Velka final consequence is explained before choice, persists and removes further briefing');
  await context.close();

  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const mobile = await mobileContext.newPage(); mobile.on('pageerror', error => browserErrors.push(error.stack || error.message));
  await mobile.goto(url + '/?scenario=mobile');
  await mobile.locator(`[data-apprentice-loyalty-v4="${f.id}"]`).waitFor();
  await noOverflow(mobile);
  await mobile.locator(`[data-apprentice-loyalty-v4="${f.id}"]`).screenshot({ path: resolve(output, 'kaira-pending-mobile.png') });
  await openArchives(mobile, f.id);
  assert.equal(await mobile.locator(choice('respect')).isEnabled(), true);
  await mobile.locator(choice('respect')).tap(); assert.equal((await arc(mobile)).chapterIndex, 1);
  await noOverflow(mobile); results.push('390px touch and reduced motion: readable pending story and functional archive decision');
  await mobileContext.close();
  assert.deepEqual(browserErrors, []); assert.deepEqual(assetFailures, []);
  await writeFile(resolve(output, 'report.json'), JSON.stringify({ status: 'passed',
    scope: 'Actual production panels/reducers/writer, prepared campaign and native extraction boundaries, test host station coordinates',
    fullGameClientNavigation: false, completeLevelTraversals: 0, viewport: [1280, 390], results,
    loadedAssetCount: assets.size, browserErrors, assetFailures }, null, 2));
  console.log(JSON.stringify({ status: 'passed', results, output }, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
