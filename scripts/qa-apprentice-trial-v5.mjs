/** Actual trial panel + physical residence renderer, production writer and CSS.
 * The returned hunt is a declared CPU fixture admission, not browser combat. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
import { chromium } from 'playwright-core';
import { apprenticeTrialQaV5, apprenticeTrialFixtureV5, apprenticeTrialBrowserGlobalsV5 } from '../tests/helpers/apprentice-trial-v5-fixture.mjs';

const root = process.cwd(), out = resolve(process.env.APPRENTICE_TRIAL_QA_OUTPUT || 'docs/qa/life-paths-v5-20261210/apprentice/browser');
const rigDiagnostic = process.env.APPRENTICE_TRIAL_QA_RIG_DIAGNOSTIC === '1';
await mkdir(out, { recursive: true });
const restore = apprenticeTrialBrowserGlobalsV5();
const qa = await apprenticeTrialQaV5(), f = apprenticeTrialFixtureV5(qa, { id: 'apprentice-narek' });
const trained = f.trained(), returned = f.returned(), ready = f.heal(returned.after);
const assembled = f.teach(ready, { type: 'trial-assemble', id: f.id, host: f.host, observation: f.context(ready).observation });
const presence = qa.load('app/game/systems/companionResidence.ts').companionResidencePresence;
const participants = presence(ready, f.host).filter(row => f.plan.memberIds.includes(row.id)).map(row => ({ id: row.id, name: row.definition.name, roomId: row.roomId }));
const trial = ready.apprenticeMentorshipV2.records.find(row => row.id === f.id).trialV5;
const observations = Object.fromEntries([...new Set(['clan-archives', 'training-arena', ...participants.map(row => row.roomId)])].map(room => [room, f.context(ready, room).observation]));
const fixtures = { trained, returned: ready };

// Select only resources referenced by the two actual room renders. CSS mask
// URLs are included as well as img/src/preload URLs. No art family is fetched.
const selected = new Set();
for (const save of [ready, assembled]) for (const roomId of new Set(['clan-archives', ...participants.map(row => row.roomId)])) {
  const html = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: f.host.kind, shipId: f.shipId, roomId }).replaceAll('&quot;', '"').replaceAll('&#x27;', "'");
  for (const match of html.matchAll(/\/game\/[^\s"'<>);]+/g)) selected.add('public' + match[0]);
}
restore();
const tracked = execFileSync('git', ['ls-tree', '-r', 'HEAD', '--', ...selected], { encoding: 'utf8', timeout: 10000 }).trim().split('\n').filter(Boolean).map(line => {
  const [metadata, path] = line.split('\t'); return { path, gitBlob: metadata.trim().split(/\s+/)[2] };
});
assert.ok(tracked.length <= 180, 'bounded two-person room images');
assert.equal(tracked.length, selected.size, 'every selected image exists in the repository');
const gitOid = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
const missing = [];
for (const item of tracked) {
  if (!existsSync(item.path)) missing.push(item);
  else assert.equal(gitOid(await readFile(item.path)), item.gitBlob, `existing image differs from repository: ${item.path}`);
}
console.log(`Trial fixture returned with ${trial.receipt.native.opponent.strikes} personal strikes; ${tracked.length} exact room images selected, ${missing.length} absent.`);
const assetFailures = [], queue = [...missing], deadline = Date.now() + 45000, run = promisify(execFile);
let fetchedBytes = 0;
if (missing.length && process.env.APPRENTICE_TRIAL_QA_FETCH_ASSETS === '1') {
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (queue.length && Date.now() < deadline) {
      const item = queue.shift();
      try {
        const { stdout } = await run('git', ['show', `HEAD:${item.path}`], { encoding: 'buffer', timeout: Math.min(12000, deadline - Date.now()), killSignal: 'SIGKILL', maxBuffer: 8 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
        fetchedBytes += stdout.length; assert.ok(fetchedBytes <= 64 * 1024 * 1024, 'bounded existing room bytes');
        assert.equal(gitOid(stdout), item.gitBlob); await mkdir(dirname(item.path), { recursive: true }); await writeFile(item.path, stdout);
      } catch (error) { assetFailures.push({ path: item.path, error: String(error.message).slice(0, 250) }); }
    }
  }));
}
const assets = [];
for (const item of tracked) {
  if (!existsSync(item.path)) { assets.push({ ...item, available: false }); continue; }
  const bytes = await readFile(item.path); assets.push({ ...item, available: true, bytes: bytes.length, matchesGitBlob: gitOid(bytes) === item.gitBlob, sha256: createHash('sha256').update(bytes).digest('hex') });
}
await writeFile(resolve(out, 'selected-assets.json'), JSON.stringify(assets, null, 2) + '\n');
await writeFile(resolve(out, 'fixture-admissions.json'), JSON.stringify({
  apprenticeId: f.id, name: f.profile.name, family: f.family, host: f.host, participants, observation: observations['clan-archives'], receipt: trial.receipt,
  admissions: ['Prior campaign, recruitment and teaching progression use the existing fixture reducers; this is not a full browser campaign.',
    'The canonical CPU helper admits a clear test arena and ordinary hostile. Personal strikes, witness and paired extraction use the actual native frame loop.',
    'Mission objective and trophy completion are admitted at the extraction boundary by that helper.',
    'Care after return uses the production care reducer.', 'Browser location is admitted at the actual station approach from context().observation; no free traversal of the ship is claimed.',
    'The review viewport frames the unmodified CompanionQuartersScene; it is not the complete ship background or GameClient navigation.'],
}, null, 2) + '\n');

const sourcePaths = ['app/game/ApprenticeTrialPanelV5.tsx', 'app/game/ApprenticeTrialPanelV5.module.css', 'app/game/CompanionQuartersScene.tsx', 'app/game/CompanionQuartersScene.module.css',
  'app/game/HunterRigPreview.tsx', 'app/game/systems/apprenticeTrialV5.ts', 'app/game/systems/apprenticeTrialNativeV5.ts', 'app/game/systems/apprenticeTrialProfilesV5.ts',
  'app/game/systems/apprenticeMentorshipV2.ts', 'app/game/systems/companionResidence.ts', 'app/game/save.ts', 'app/game/types.ts', 'app/globals.css',
  'tests/helpers/apprentice-trial-v5-fixture.mjs', 'scripts/qa-apprentice-trial-v5.mjs'];
const hashes = async () => Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, createHash('sha256').update(await readFile(path)).digest('hex')])));
const sourceHashes = await hashes();
const bundle = await build({ stdin: { contents: `
import React,{useState,useRef,useLayoutEffect} from 'react'; import {createRoot} from 'react-dom/client';
import Panel from './app/game/ApprenticeTrialPanelV5'; import Scene from './app/game/CompanionQuartersScene';
import Rig from './app/game/HunterRigPreview';
import {expeditionMemberAppearance,expeditionMemberLoadout} from './app/game/systems/planetInsertion';
import {companionWardrobeAppearanceV21,companionWardrobeForV21,isOriginalYautjaWardrobeEligibleV21} from './app/game/systems/companionWardrobeV21';
import {acolyteBracerAppearanceV24,acolyteBracerForV24} from './app/game/systems/companionBracerV24';
import {actApprenticeMentorshipV2} from './app/game/systems/apprenticeMentorshipV2';
import {companionResidencePresence} from './app/game/systems/companionResidence';
import {writeSaveWithStatus,loadSaveWithStatus} from './app/game/save';
const fixtures=${JSON.stringify(fixtures)}, host=${JSON.stringify(f.host)}, id=${JSON.stringify(f.id)}, participants=${JSON.stringify(participants)}, observations=${JSON.stringify(observations)};
const scenario=new URLSearchParams(location.search).get('scenario')==='returned'?'returned':'trained', key='apprentice-trial-v5:'+scenario;
const storage={get length(){return localStorage.length},key:i=>localStorage.key(i),getItem:k=>localStorage.getItem(k),
 setItem:(k,v)=>{if(window.__qaRejectWrites)throw new Error('QA quota rejection');localStorage.setItem(k,v)},removeItem:k=>localStorage.removeItem(k)};
if(!localStorage.getItem(key)){const written=writeSaveWithStatus(fixtures[scenario],storage,key);if(!written.persisted)throw Error('Initial fixture write: '+written.failure);}
function Viewport({save,view}){
 const ref=useRef(null),[width,setWidth]=useState(660),camera=view.kind==='archives'?{x:290,y:320,w:660,h:300}:{x:350,y:30,w:600,h:340};
 useLayoutEffect(()=>{const node=ref.current,observer=new ResizeObserver(()=>setWidth(node.clientWidth));setWidth(node.clientWidth);observer.observe(node);return()=>observer.disconnect()},[]);
 const scale=width/camera.w;
 return <section className='qa-physical'><h2>{view.kind==='archives'?'Présence aux archives':'Présence dans le quartier'}</h2>
 <div ref={ref} data-qa-physical-scene data-qa-room={view.roomId} className='qa-viewport' style={{aspectRatio:camera.w+'/'+camera.h}}>
  <div style={{position:'absolute',width:1220,height:800,transformOrigin:'0 0',transform:'scale('+scale+') translate('+(-camera.x)+'px,'+(-camera.y)+'px)'}}>
   <Scene save={save} site={host.kind} shipId={host.shipId} roomId={view.roomId}/>
  </div>
 </div></section>;
}
function App(){
 const [save,setSave]=useState(()=>loadSaveWithStatus(storage,key).save),current=useRef(save),[view,setView]=useState({kind:'dossier',roomId:'clan-archives'});
 window.__qaSave=save;window.__qaDisk=()=>localStorage.getItem(key);window.__qaPresence=companionResidencePresence(save,host);
 const look=acolyteBracerAppearanceV24(companionWardrobeAppearanceV21(expeditionMemberAppearance(id),isOriginalYautjaWardrobeEligibleV21(id)?companionWardrobeForV21(save.companionResidence,id):null),acolyteBracerForV24(save.companionResidence,id));
 window.__qaRigLook=look;
 const action=command=>{
  const result=actApprenticeMentorshipV2(current.current,command);const attempt={command:JSON.parse(JSON.stringify(command)),accepted:false};(window.__qaAttempts??=[]).push(attempt);
  if(!result.ok){(window.__qaCommandErrors??=[]).push(result.message);return false;}
  const written=writeSaveWithStatus({...current.current,apprenticeMentorshipV2:result.state},storage,key);attempt.persisted=written.persisted;attempt.failure=written.failure??null;
  if(!written.persisted)return false;attempt.accepted=true;current.current=written.save;setSave(written.save);return true;
 };
 return <><header className='qa-header'><p>Recette ciblée · positions de poste admises</p><h1>Le retour personnel de Narek-Voss</h1>
 <p>Le combat du retour est qualifié par le moteur CPU. Cette page vérifie la présence, les choix et leur sauvegarde.</p></header>
 <nav aria-label='Postes de la recette' className='qa-nav'><a href='/?scenario=trained'>Scénario de préparation</a><a href='/?scenario=returned'>Charger le retour natif admis</a>
 <button data-qa-archives onClick={()=>setView({kind:'archives',roomId:'clan-archives'})}>Archives de la coque</button>
 <button data-qa-training onClick={()=>setView({kind:'training',roomId:'training-arena'})}>Poste de formation</button>
 {participants.map(person=><button key={person.id} data-qa-quarter={person.id} onClick={()=>setView({kind:'quarters',roomId:person.roomId})}>Quartier de {person.name}</button>)}</nav>
 {['archives','quarters'].includes(view.kind)&&<Viewport save={save} view={view}/>}
 <Panel save={save} id={id} onAction={action} host={view.kind==='dossier'?undefined:host}
  observe={()=>observations[view.roomId]} onOpenArchives={()=>setView({kind:'archives',roomId:'clan-archives'})}
  onPrepareHunt={mission=>{window.__qaPreparedMission=mission}}/>
 {new URLSearchParams(location.search).has('rig-review')&&<aside data-qa-rig-comparison><h2>Contrôle isolé du même rig natif</h2>
 <p>Pose idle, phase 0, speed 0, facing 1, maskWorn=true. Même rig de 108 pixels, agrandi uniformément deux fois dans ce cadre de contrôle.</p>
 <div style={{width:216,height:324,position:'relative'}}><Rig appearance={look} {...expeditionMemberLoadout(id)} size={108} pose='idle' phase={0} speed={0} facing={1} maskWorn={true} label='Narek-Voss · comparaison native' style={{transform:'scale(2)',transformOrigin:'0 0'}}/></div></aside>}
 </>;
}createRoot(document.getElementById('root')).render(<App/>);
`, resolveDir: root, loader: 'tsx' }, bundle: true, minify: true, jsx: 'automatic', write: false, format: 'esm', platform: 'browser',
  define: { 'process.env.NODE_ENV': '"production"' }, loader: { '.css': 'local-css' }, external: ['/game/*'], outdir: '/tmp/apprentice-trial-v5-browser', logLevel: 'silent' });
assert.deepEqual(await hashes(), sourceHashes, 'production sources remain stable while bundling this review');
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents, css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const globals = (await postcss([tailwindcss()]).process(await readFile('app/globals.css', 'utf8'), { from: resolve('app/globals.css') })).css;
const missingRequests = new Set(), servedAssets = new Set();
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (path === '/app.js') { response.writeHead(200, { 'content-type': 'application/javascript' }); response.end(js); }
  else if (path === '/app.css') { response.writeHead(200, { 'content-type': 'text/css' }); response.end(css); }
  else if (path === '/global.css') { response.writeHead(200, { 'content-type': 'text/css' }); response.end(globals); }
  else if (path.startsWith('/game/') && !path.includes('..')) {
    try { const bytes = await readFile(resolve('public', '.' + path)); servedAssets.add(path); response.writeHead(200, { 'content-type': ({ '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' })[extname(path)] ?? 'application/octet-stream' }); response.end(bytes); }
    catch { missingRequests.add(path); response.writeHead(404); response.end(); }
  } else if (path === '/favicon.ico') { response.writeHead(204); response.end(); }
  else if (path === '/') { response.writeHead(200, { 'content-type': 'text/html' }); response.end('<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/global.css"><link rel="stylesheet" href="/app.css"><style>body{padding:16px}#root{max-width:1080px;margin:auto}.qa-header{margin-bottom:20px}.qa-header p{margin:8px 0;color:#acbeb0;line-height:1.55}.qa-header h1{font-size:clamp(22px,4vw,32px)}.qa-nav{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}.qa-nav button,.qa-nav a{min-height:44px;padding:10px 12px;border:1px solid #728575;border-radius:6px;background:#1a2e25;color:#e3e7d8;font:inherit;font-size:13px}.qa-physical{padding:12px;border:1px solid #728575;border-radius:10px;background:#101b1a}.qa-physical h2{font-size:17px;margin:0 0 8px}.qa-viewport{width:100%;position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 80%,#31483a,#13221b 70%);border:1px solid #405345}</style><div id="root"></div><script type="module" src="/app.js"></script></html>'); }
  else { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: process.env.APPRENTICE_TRIAL_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : chromium.executablePath()), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const report = { scope: 'Actual ApprenticeTrialPanelV5 + CompanionQuartersScene and production save writer in a declared QA host; canonical CPU-return admission, no browser combat or full GameClient navigation.', sourceHashes,
  mode: rigDiagnostic ? 'isolated-native-rig-comparison' : 'ceremony-and-persistence',
  bundleSha256: createHash('sha256').update(js).digest('hex'), apprenticeId: f.id, witnessId: trial.receipt.native.intent.witnessId, desktop: '1280x900', mobile: '390x844',
  selectedAssets: assets.length, selectedAssetsMissing: assets.filter(item => !item.available).length, assetPreparationFailures: assetFailures, checks: {}, pageErrors: [], commandErrors: [] };
const url = `http://127.0.0.1:${server.address().port}/`, ids = participants.map(row => row.id).sort();
const record = page => page.evaluate(id => window.__qaSave.apprenticeMentorshipV2.records.find(row => row.id === id), f.id);
const shoot = async (page, name) => { await page.screenshot({ path: resolve(out, name + '.png'), fullPage: true }); };
const imagesReady = async page => {
  await page.waitForFunction(() => [...document.images].every(img => img.complete), undefined, { timeout: 30000 });
  assert.deepEqual(await page.locator('img').evaluateAll(images => images.filter(img => img.naturalWidth === 0).map(img => img.getAttribute('src'))), [], 'actual room image layers decode');
};
const bodies = async page => {
  await page.waitForFunction(() => document.querySelectorAll('[data-companion-ceremony-v5] [data-hunter-rig]').length === 2);
  await imagesReady(page);
  assert.deepEqual(await page.locator('[data-companion-ceremony-v5]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-companion-ceremony-v5')).sort()), ids);
  assert.equal(await page.locator('[data-companion-module] [data-companion-avatar]').count(), 0, 'guests are not duplicated in their ordinary quarters');
  for (const id of ids) {
    const rig = page.locator(`[data-companion-ceremony-v5="${id}"] [data-hunter-rig]`); assert.equal(await rig.isVisible(), true);
    assert.ok(await rig.locator('[data-rig-slot]').count() >= 15, 'a real articulated rig is present');
    const bounds = await rig.boundingBox(), viewport = await page.locator('[data-qa-physical-scene]').boundingBox();
    assert.ok(bounds.width > 40 && bounds.height > 60 && bounds.x >= viewport.x && bounds.y >= viewport.y && bounds.x + bounds.width <= viewport.x + viewport.width && bounds.y + bounds.height <= viewport.y + viewport.height, 'both complete rig viewports remain framed');
    const label = await page.locator(`[data-companion-ceremony-v5="${id}"] > div:not([data-companion-avatar])`).boundingBox();
    assert.ok(label && label.y >= viewport.y && label.y + label.height <= viewport.y + viewport.height, 'both ceremony labels remain fully visible');
  }
};
const noOverflow = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal overflow');
const listen = page => page.on('pageerror', error => report.pageErrors.push(error.message));
try {
  assert.equal(report.selectedAssetsMissing, 0, 'materialize selected existing images or pass APPRENTICE_TRIAL_QA_FETCH_ASSETS=1');
  if (rigDiagnostic) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }); listen(page);
    await page.goto(url + '?scenario=returned&rig-review=1'); await page.locator('[data-qa-archives]').click(); await page.locator('[data-apprentice-trial-assemble]').click(); await bodies(page);
    const archive = page.locator(`[data-companion-ceremony-v5="${f.id}"] [data-hunter-rig]`), isolated = page.locator('[data-qa-rig-comparison] [data-hunter-rig]');
    const geometry = locator => locator.evaluate(root => {
      const bounds=root.getBoundingClientRect(),mask=root.getAttribute('data-mask');
      const layer=slot=>{const node=root.querySelector('[data-rig-slot="'+slot+'"]'),box=node.getBoundingClientRect(),parents=[];
        for(let here=node;here&&here!==root;here=here.parentElement)parents.push({tag:here.tagName,transform:here.style.transform,left:here.style.left,top:here.style.top,width:here.style.width,height:here.style.height});
        return {src:node.getAttribute('src'),parents,relative:{x:(box.x-bounds.x)/bounds.width,y:(box.y-bounds.y)/bounds.height,width:box.width/bounds.width,height:box.height/bounds.height}}};
      return {mask,body:root.getAttribute('data-body-morph'),headStyle:root.getAttribute('data-head-style'),pose:root.getAttribute('data-pose'),facing:root.getAttribute('data-profile-facing'),head:layer('body-head'),biomask:layer('mask-'+mask)};
    });
    const actual=await geometry(archive), plain=await geometry(isolated);
    assert.equal(actual.mask,await page.evaluate(()=>window.__qaRigLook.biomaskId));assert.equal(plain.mask,actual.mask);
    for(const key of ['head','biomask']){assert.equal(actual[key].src,plain[key].src);assert.deepEqual(actual[key].parents,plain[key].parents);
      for(const field of ['x','y','width','height'])assert.ok(Math.abs(actual[key].relative[field]-plain[key].relative[field])<0.0001,'identical local geometry independently of review camera');}
    report.checks.sameNativeHeadAndMaskGeometryWithoutCamera=true;
    report.rigComparison={appearance:await page.evaluate(()=>window.__qaRigLook),pose:{size:108,pose:'idle',phase:0,speed:0,facing:1,maskWorn:true},archive:actual,isolated:plain,
      interpretation:'The same head/mask resources and identical internal transforms reproduce the visible alignment outside CompanionQuartersScene. The review camera uses only common positive scale and translation; no mask matrix was modified.'};
    await archive.screenshot({path:resolve(out,'narek-archive-rig.png')});await isolated.screenshot({path:resolve(out,'narek-isolated-rig.png')});
    report.commandErrors.push(...await page.evaluate(()=>window.__qaCommandErrors??[]));await page.close();
  } else {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }); listen(page);
  await page.goto(url + '?scenario=trained'); await page.locator('[data-apprentice-trial-prepare]').click();
  assert.equal((await record(page)).trialV5.status, 'prepared'); await page.getByRole('button', { name: 'Préparer sa chasse et sa triade', exact: true }).click();
  assert.equal(await page.evaluate(() => window.__qaPreparedMission), f.profile.missionId); report.checks.preparationAndBriefingRequest = true;
  await shoot(page, 'preparation-desktop');
  await page.getByRole('link', { name: 'Charger le retour natif admis', exact: true }).click();
  await page.locator('[data-apprentice-trial-proof]').waitFor(); const proof = (await record(page)).trialV5.receipt;
  assert.deepEqual(proof, trial.receipt); assert.equal((await record(page)).trialV5.status, 'awaiting-ceremony'); report.checks.actualReturnedProofDisplayed = true;
  await page.locator('[data-qa-training]').click(); assert.equal(await page.locator('[data-apprentice-trial-assemble]').isDisabled(), true); report.checks.wrongStationCannotAssemble = true;
  await page.locator('[data-qa-archives]').click(); await page.locator('[data-apprentice-trial-assemble]').click(); await bodies(page);
  await shoot(page, 'assembly-desktop'); report.checks.twoPhysicalArchiveGuests = true;
  for (const person of participants) {
    await page.locator(`[data-qa-quarter="${person.id}"]`).click();
    assert.equal(await page.locator(`[data-companion-module="${person.id}"] [data-companion-avatar="${person.id}"]`).count(), 0);
  }
  report.checks.noQuarterDuplicates = true;
  await page.locator('[data-qa-archives]').click(); await page.locator('[data-apprentice-trial-recognize="defer"]').click();
  assert.deepEqual((await record(page)).trialV5.receipt, proof); assert.equal((await record(page)).trialV5.assembly, null); assert.equal((await record(page)).trialV5.status, 'awaiting-ceremony');
  for (const person of participants) {
    await page.locator(`[data-qa-quarter="${person.id}"]`).click(); await imagesReady(page);
    assert.equal(await page.locator(`[data-companion-module="${person.id}"] [data-companion-avatar="${person.id}"] [data-hunter-rig]`).isVisible(), true);
  }
  report.checks.deferPreservesProofAndReturnsBothGuests = true;
  await page.locator('[data-qa-archives]').click(); await page.locator('[data-apprentice-trial-assemble]').click(); await bodies(page);
  const before = await record(page), disk = await page.evaluate(() => window.__qaDisk()); await page.evaluate(() => { window.__qaRejectWrites = true; });
  await page.locator('[data-apprentice-trial-recognize="shared"]').click(); await page.getByRole('status').filter({ hasText: 'L’enregistrement a été refusé' }).waitFor();
  assert.deepEqual(await record(page), before); assert.equal(await page.evaluate(() => window.__qaDisk()), disk); await bodies(page); await shoot(page, 'refused-save-desktop');
  await page.evaluate(() => { window.__qaRejectWrites = false; }); await page.locator('[data-apprentice-trial-recognize="shared"]').click();
  await page.locator('[data-apprentice-rank-v5="blooded"]').waitFor();
  const attempts = await page.evaluate(() => window.__qaAttempts.slice(-2)); assert.deepEqual(attempts[0].command, attempts[1].command); assert.equal(attempts[0].persisted, false); assert.equal(attempts[1].persisted, true);
  const recognized = await record(page); assert.deepEqual(recognized.trialV5.receipt, proof); assert.equal(recognized.trialV5.ceremony.kind, 'shared');
  report.checks.refusedWritePreservesSameCeremonyAndRetry = true; await page.reload(); await page.locator('[data-apprentice-rank-v5="blooded"]').waitFor();
  assert.deepEqual(await record(page), recognized); assert.match(await page.locator('[data-apprentice-rank-v5]').innerText(), /Narek-Voss, Blooded/); report.checks.bloodedAndProofSurviveReload = true;
  await shoot(page, 'blooded-desktop'); report.commandErrors.push(...await page.evaluate(() => window.__qaCommandErrors ?? [])); await page.close();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); listen(mobile);
  await mobile.goto(url + '?scenario=returned'); await mobile.getByRole('button', { name: 'Rejoindre les archives pour les inviter', exact: true }).tap();
  await mobile.locator('[data-apprentice-trial-assemble]').tap(); await bodies(mobile); await noOverflow(mobile); await shoot(mobile, 'assembly-mobile');
  report.checks.mobileTwoBodiesAndNoOverflow = true;
  await mobile.locator('[data-apprentice-trial-recognize="quiet"]').tap(); await mobile.locator('[data-apprentice-rank-v5="blooded"]').waitFor();
  const quiet = await record(mobile); assert.equal(quiet.trialV5.ceremony.kind, 'quiet'); assert.deepEqual(quiet.trialV5.receipt, proof);
  await mobile.reload(); await mobile.locator('[data-apprentice-rank-v5="blooded"]').waitFor(); assert.deepEqual(await record(mobile), quiet); await noOverflow(mobile);
  await shoot(mobile, 'blooded-mobile'); report.checks.mobileQuietRecognitionAndReload = true;
  report.commandErrors.push(...await mobile.evaluate(() => window.__qaCommandErrors ?? [])); await mobile.close();
  }
  assert.deepEqual(report.pageErrors, []); assert.deepEqual(report.commandErrors, []); assert.deepEqual([...missingRequests], [], 'no room image substitutes or missing layers'); report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = error.stack ?? String(error);
  for (const [index, page] of browser.contexts().flatMap(context => context.pages()).entries()) {
    try { await shoot(page, `failure-${index}`); report.lastUi = (await page.locator('body').innerText()).slice(0, 13000); report.commandErrors.push(...await page.evaluate(() => window.__qaCommandErrors ?? [])); } catch {}
  }
} finally {
  report.missingAssetRequests = [...missingRequests].sort(); report.servedAssetCount = servedAssets.size;
  await writeFile(resolve(out, rigDiagnostic ? 'rig-comparison.json' : 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, checks: report.checks, pageErrors: report.pageErrors, commandErrors: report.commandErrors, missingRequests: report.missingAssetRequests, failure: report.failure }, null, 2));
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
if (report.status !== 'passed') process.exitCode = 1;
