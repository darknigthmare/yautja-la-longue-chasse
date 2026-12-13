/** Real renderer, recovered PNGs and real mount/dismount state, in a small review scene. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = resolve(root, 'production/freeroam-continuation-v260/canopy/browser');
const out = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(out, { recursive: true });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
import {CANOPY_GLIDER_ART_V260,stepCanopyGliderPresentationV260} from './app/game/homeworldCanopyGliderV260';
import {traversalMountedPoseV246,traversalTransportGeometryV246} from './app/game/homeworldTraversalRiderV246';
import {traversalInspectionAppearanceV260,traversalAvatarLayersV246} from './app/game/homeworldTraversalAvatarV246';
import {hunterWorldMorphologyV1} from './app/game/hunterWorldMorphologyV1';
import {selectUserHunterVariant,USER_HUNTER_VARIANTS} from './app/game/userHunterVariants';
import {createOpenWorldV225,stepOpenWorldV225,traversalMobilityActionV238} from './app/game/systems/homeworldOpenWorldV225';
import {defaultSave} from './app/game/save';
const base=defaultSave('2026-12-10T00:00:00.000Z').appearance,canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const initial=()=>createOpenWorldV225('canopy_glider',{worldVersion:231,roadNetworkVersion:237,traversalMobilityVersion:238});
const idle={throttle:0,turn:0,brake:false};
const native=['classic','elder','super','feral','huntress','young'];
const modular=['series03-bone-crown-lineart','observations-spiked-tail'];
window.qa={sim:initial(),presentation:undefined,manualProgress:null,reduced:false,bodySet:'native',results:[],events:[]};
const update=()=>{const q=window.qa;q.presentation=stepCanopyGliderPresentationV260(q.presentation,
 {modelId:q.sim.modelId,mounted:q.sim.mode==='vehicle',tick:q.sim.tick,reducedMotion:q.reduced});};update();
const appearance=id=>USER_HUNTER_VARIANTS.some(v=>v.id===id)?selectUserHunterVariant(base,id):{...base,bodyMorphId:id};
window.qa.render=()=>{
 const q=window.qa,bodies=q.bodySet==='native'?native:modular;
 canvas.width=1440;canvas.height=100+bodies.length*320;
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#e2e5d7';g.font='600 25px sans-serif';
 g.fillText('Canopy — harnais suspendu et anatomies sans équipement',24,34);
 g.font='15px sans-serif';g.fillStyle='#b8c5bd';g.fillText('Quatre poses illustrées • appuis ajustés • création originale du projet',24,62);
 const presentation=q.manualProgress===null?q.presentation:{...q.presentation,progress:q.manualProgress};
 const results=[];
 for(const[row,id]of bodies.entries())for(const[column,heading]of[Math.PI,0].entries()){
  const x=360+column*720,y=390+row*320,zoom=2.2,a=appearance(id),bare=traversalInspectionAppearanceV260(a);
  const visual={appearance:a,armorId:'berserker',weaponIds:['wristblades','plasma-caster'],inspectionHideEquipmentV260:true};
  g.fillStyle='#24342e';g.fillRect(column*720+8,80+row*320,704,311);
  let counts={selected:0,ready:0,error:0};
  const kind=drawTraversalTransportV246(g,{x,y},'vehicle','canopy_glider',heading,zoom,q.sim.mode==='vehicle'
   ?{visual,speed:q.sim.speed,distance:q.sim.distance,reducedMotion:q.reduced,report:(selected,ready,error)=>{counts={selected,ready,error};}}:undefined,presentation);
  const size=hunterWorldMorphologyV1(bare),geo=traversalTransportGeometryV246(CANOPY_GLIDER_ART_V260,1536,1024,heading,zoom,{x,y});
  const pose=traversalMountedPoseV246(bare,CANOPY_GLIDER_ART_V260,geo,q.sim.speed,q.sim.distance,q.reduced,size.heightScale,size.widthScale);
  results.push({id,heading,kind,...counts,source:canvas.dataset.canopyGliderArtV260,progress:presentation.progress,mode:q.sim.mode,
   contacts:pose.contactError,anatomyLayers:traversalAvatarLayersV246(visual,pose.frame,true).map(l=>({id:l.id,slot:l.userPartSlot??null}))});
  g.textAlign='center';g.fillStyle='#e0e5d7';g.font='14px sans-serif';g.fillText(id+' / '+(column?'droite':'gauche'),x,y-8);g.textAlign='left';
 }
 q.results=results;document.querySelector('#status').textContent=q.sim.mode+' / tick '+q.sim.tick+' / ouverture '+presentation.progress.toFixed(3);
};
window.qa.advance=(count)=>{for(let i=0;i<count;i++){window.qa.sim=stepOpenWorldV225(window.qa.sim,idle).state;update();}window.qa.render();};
window.qa.toggle=()=>{const q=window.qa;q.manualProgress=null;const result=stepOpenWorldV225(q.sim,{...idle,toggleMobility:true});q.sim=result.state;q.events.push(...result.events);update();q.render();};
window.qa.action=()=>traversalMobilityActionV238(window.qa.sim);
window.qa.reset=()=>{const q=window.qa;q.sim=initial();q.presentation=undefined;q.manualProgress=null;update();q.render();};
document.querySelector('#toggle').onclick=()=>window.qa.toggle();
document.querySelector('#advance').onclick=()=>window.qa.advance(24);
document.querySelector('#reduced').onchange=event=>{window.qa.reduced=event.target.checked;update();window.qa.render();};
document.querySelector('#phase').onchange=event=>{window.qa.manualProgress=Number(event.target.value);window.qa.render();};
document.querySelector('#bodyset').onchange=event=>{window.qa.bodySet=event.target.value;window.qa.render();};
window.qa.render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', metafile: true, logLevel: 'silent' });
const sourcePaths = Object.keys(compiled.metafile.inputs).filter(file => file !== '<stdin>');
const sourceHashes = async () => Object.fromEntries(await Promise.all(sourcePaths.map(async file => [file, hash(await readFile(resolve(root, file)))])));
const codeSha256 = await sourceHashes();
const assets = new Map(), assetErrors = [], pageErrors = [], cases = [], captures = [];
const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f;color:#ddd}canvas{display:block}button,select,label{margin:8px}#status{padding:10px}</style><button id="toggle">Monter / descendre</button><button id="advance">Avancer 24 ticks</button><label><input id="reduced" type="checkbox">Mouvement réduit</label><select id="phase"><option value="1">Déployé</option><option value="0">Replié</option><option value="0.28">Ouverture partielle</option><option value="0.66">Ouverture intermédiaire</option></select><select id="bodyset"><option value="native">Six anatomies natives</option><option value="modular">Deux corps modulaires</option></select><div id="status"></div><canvas></canvas><script src="/qa.js"></script>'); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(compiled.outputFiles[0].text); }
  if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const source = decodeURIComponent((req.url ?? '/').split('?')[0]), path = resolve(root, 'public', '.' + source);
  if (!path.startsWith(resolve(root, 'public') + sep)) { res.writeHead(400); return res.end(); }
  try { let bytes = assets.get(source);
    if (!bytes) { bytes = readPublicAssetV252(root, source); if (!bytes) throw new Error('Public asset unavailable'); assets.set(source, bytes); }
    res.setHeader('content-type', mime[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  } catch { assetErrors.push(source); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser, stage = 'launch';
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(String(error)));
  const url = 'http://127.0.0.1:' + server.address().port;
  const ready = async (target, source = 'suspended-harness') => target.waitForFunction(expected => {
    window.qa.render(); return window.qa.results.length > 0 && window.qa.results.every(item => item.kind === 'catalogue'
      && item.source === expected && (item.mode === 'foot' || item.selected > 0 && item.selected === item.ready));
  }, source, { polling: 300, timeout: 60000 });
  const capture = async (target, name) => { const path = resolve(out, name); await target.locator('canvas').screenshot({ path }); captures.push(path); };
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  stage = 'six-native-and-two-modular-anatomies';
  for (const bodySet of ['native', 'modular']) {
    await page.locator('#bodyset').selectOption(bodySet);
    for (const progress of ['1', '0', '.28', '.66']) {
      await page.locator('#phase').selectOption(progress.startsWith('.') ? '0' + progress : progress);
      await ready(page);
      const results = await page.evaluate(() => window.qa.results);
      assert.ok(results.every(item => item.error < .00002));
      cases.push(...results);
      if (progress === '1' || bodySet === 'modular') await capture(page, bodySet + '-phase-' + progress.replace('.', '-') + '.png');
    }
  }
  stage = 'real-mount-dismount-and-pause';
  await page.evaluate(() => window.qa.reset()); await ready(page);
  const firstAction = await page.evaluate(() => window.qa.action()); assert.equal(firstAction.available, true);
  await page.locator('#toggle').click();
  assert.equal(await page.evaluate(() => window.qa.sim.mode), 'foot');
  assert.equal(await page.evaluate(() => window.qa.presentation.progress), 1);
  await page.locator('#advance').click();
  assert.equal(await page.evaluate(() => window.qa.presentation.progress), .5);
  await capture(page, 'parking-halfway.png');
  const paused = await page.evaluate(() => { const before = JSON.stringify(window.qa.presentation); window.qa.render(); window.qa.render(); return { before, after: JSON.stringify(window.qa.presentation) }; });
  assert.equal(paused.before, paused.after);
  await page.locator('#advance').click(); assert.equal(await page.evaluate(() => window.qa.presentation.progress), 0);
  await capture(page, 'parked-folded.png');
  const resumeAction = await page.evaluate(() => window.qa.action()); assert.equal(resumeAction.available, true);
  await page.locator('#toggle').click(); assert.equal(await page.evaluate(() => window.qa.sim.mode), 'vehicle');
  assert.equal(await page.evaluate(() => window.qa.presentation.progress), 0);
  await page.locator('#advance').click(); assert.equal(await page.evaluate(() => window.qa.presentation.progress), .5);
  await ready(page); await capture(page, 'remount-halfway.png');
  await page.locator('#reduced').check(); assert.equal(await page.evaluate(() => window.qa.presentation.progress), 1);
  const interactions = await page.evaluate(() => ({ events: window.qa.events, stateKeys: Object.keys(window.qa.sim),
    presentation: window.qa.presentation, saveContainsPresentation: JSON.stringify(window.qa.sim).includes('canopyPresentation') }));
  assert.equal(interactions.saveContainsPresentation, false);
  assert.ok(interactions.events.filter(event => event.type === 'mobility').every(event => event.accepted));
  stage = 'partial-source-failure-and-reload';
  const outage = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  outage.on('pageerror', error => pageErrors.push(String(error)));
  await outage.route('**/canopy-v260/opening-half.png', route => route.fulfill({ status: 503, body: 'Injected source outage' }));
  await outage.goto(url, { waitUntil: 'domcontentloaded' }); await ready(outage, 'legacy-gondola');
  assert.ok((await outage.evaluate(() => window.qa.results)).every(item => item.selected === item.ready));
  await capture(outage, 'missing-pose-retains-whole-legacy-assembly.png');
  await outage.unroute('**/canopy-v260/opening-half.png'); await outage.reload({ waitUntil: 'domcontentloaded' }); await ready(outage);
  await capture(outage, 'same-url-recovers-after-reload.png'); await outage.close();
  assert.deepEqual(pageErrors, []); assert.deepEqual(assetErrors, []);
  assert.deepEqual(await sourceHashes(), codeSha256, 'Bundled sources remain stable throughout this recipe');
  const report = { status: 'passed', cases, compositions: cases.length, interactions,
    sourceFailure: { injected503: '/game/mobility/canopy-v260/opening-half.png', fallback: 'whole-legacy-gondola', recoveredBy: 'same-url-reload' },
    captures: await Promise.all(captures.map(async path => ({ path, sha256: hash(await readFile(path)) }))), codeSha256,
    bundleSha256: hash(compiled.outputFiles[0].text), assets: Object.fromEntries([...assets].map(([src, bytes]) => [src, hash(bytes)])), assetErrors, pageErrors,
    limitations: ['Isolated production renderer with the actual travel state; not a whole campaign walkthrough.',
      'Original suspended harness, four illustrated poses blended; no skeletal wing animation, aerodynamic model or dorsal carrying state.',
      'Technical and visual review do not certify artistic 1:1 fidelity.'] };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'passed', compositions: cases.length, assetCount: assets.size, out }));
} catch (error) {
  await writeFile(resolve(out, 'failure.json'), JSON.stringify({ status: 'failed', stage, message: String(error), codeSha256, assetErrors, pageErrors }, null, 2) + '\n');
  throw error;
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
