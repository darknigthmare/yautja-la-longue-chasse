/** Browser contract for real biomask controls, DOM rig and traversal Canvas.
 * Optional BIOMASK_QA_GIT_SOURCE reads missing blobs from another local clone,
 * always using the current checkout's exact blob SHA. No network asset fetches.
 * BIOMASK_QA_PHASE=primary|remaining|matrix runs independent, smaller batches;
 * unset it for the complete contract. Receipts stay separate for each phase.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'production/biomask-fit-v1/browser');
const work = await mkdtemp(resolve(tmpdir(), 'biomask-fit-v1-'));
const run = promisify(execFile);
const gitEnv = { ...process.env, GIT_NO_LAZY_FETCH: '1' };
const git = (args, cwd = root) => run('git', args, { cwd, env: gitEnv, timeout: 10000,
  encoding: 'buffer', maxBuffer: 16 * 1024 * 1024 }).then(result => result.stdout);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const phase = process.env.BIOMASK_QA_PHASE ?? 'all';
assert.ok(['all', 'primary', 'remaining', 'matrix'].includes(phase), 'Unknown QA phase');
const report = {
  generatedAt: new Date().toISOString(), source: (await git(['rev-parse', 'HEAD'])).toString().trim(),
  phase, memoryBefore: (await readFile('/proc/meminfo', 'utf8').catch(() => '')).split('\n').filter(line => /^Mem(Total|Available|Free):/.test(line)),
  scope: 'Real BiomaskFitEditorV1, HunterRigPreview and drawTraversalAvatarV246 in a local React browser fixture.',
  cssMatrixTolerance: 0.001, // Browser serializes computed CSS matrices to reduced precision.

  limitations: ['Fixture save/reload uses the real fit-profile normalizer; campaign persistence is checked by separate Node tests.',
    'Adjustment values are test inputs, not authored calibrations or a 1:1 artistic validation.',
    'The preview and traversal renderers have different accessory sets; comparisons target the same mask attachment.',
    'Dedicated front/back projections and physical shell volume are outside this 2D fit contract.'],
  workingSources: [], tests: [], captures: [], assets: [], unavailableAssets: [], runtimeErrors: [], failedRequests: [],
};
for (const path of ['app/game/BiomaskFitEditorV1.tsx', 'app/game/biomaskFitProfilesV1.ts', 'app/game/data/biomaskFitCatalogueV1.json', 'app/game/hunterVisuals.ts',
  'app/game/HunterRigPreview.tsx', 'app/game/homeworldTraversalAvatarV246.ts', 'app/game/userHunterVariants.ts'])
  report.workingSources.push({ path, sha256: digest(await readFile(resolve(root, path))) });

const fixture = `
import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import BiomaskFitEditorV1 from './app/game/BiomaskFitEditorV1';
import { HunterRigPreview } from './app/game/HunterRigPreview';
import { hunterMaskFitV1 } from './app/game/hunterVisuals';
import { normalizeBiomaskFitProfilesV1 } from './app/game/biomaskFitProfilesV1';
import { solveHunterRig } from './app/game/hunterRig';
import { traversalAvatarLayersV246, drawTraversalAvatarV246 } from './app/game/homeworldTraversalAvatarV246';
import { userHunterBiomaskFitV1 } from './app/game/userHunterVariants';
const morphs = ['classic','elder','super','feral','huntress','young'];
const base = { presetId:'custom', bodyMorphId:'super', headStyleId:'reference', biomaskId:'jungle',
  skinId:'ochre-mottle', dreadStyleId:'classic', dreadTintId:'obsidian', armorStyleId:'classic',
  armorTintId:'bronze', trophyAdornmentId:'none', laserColorId:'crimson' };
const loadout = { armorId:'scout', weaponIds:[], gearIds:[] };
function Rig({ appearance, frame, pose, facing }) {
  return <HunterRigPreview appearance={appearance} armorId='scout' weaponIds={[]} showArmor={false}
    showGauntlet={false} size={512} rigFrame={frame} pose={pose} facing={facing} phase={.37}
    style={{position:'absolute',left:-132,top:-3}} />;
}
function CanvasRig({ appearance, frame }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas=ref.current, g=canvas.getContext('2d');
    let active=true, timer, attempts=0;
    const paint=()=>{
      if(!active)return;
      g.setTransform(2,0,0,2,0,0); g.clearRect(0,0,260,240);
      g.translate(-132,-3); g.scale(2,2);
      const state=drawTraversalAvatarV246(g,{appearance,...loadout},frame);
      const mask=traversalAvatarLayersV246({appearance,...loadout},frame).find(row=>row.id==='biomask'||row.userPartSlot==='mask');
      canvas.dataset.matrix=JSON.stringify(mask?.matrix??null);
      canvas.dataset.ready=JSON.stringify(state);
      if(state.ready===state.selected||++attempts>=30)clearInterval(timer);
    };
    timer=setInterval(paint,200); paint();
    return ()=>{active=false;clearInterval(timer)};
  },[appearance,frame]);
  return <canvas ref={ref} data-live-canvas width={520} height={480} style={{width:260,height:240}}/>;
}
function App(){
  const [appearance,setAppearance]=useState(base),[pose,setPose]=useState('idle'),[facing,setFacing]=useState(1);
  const [disabled,setDisabled]=useState(false),[matrixView,setMatrixView]=useState(false);
  const frame=useMemo(()=>solveHunterRig({pose,facing,phase:.37,speed:pose==='run'?170:0,aimAngle:0}),[pose,facing]);
  const fit=appearance.userVariant?userHunterBiomaskFitV1(appearance):appearance.biomaskId?hunterMaskFitV1(appearance):null;
  useEffect(()=>{window.__biomaskQA={appearance,fit,pose,facing,disabled};},[appearance,fit,pose,facing,disabled]);
  const choose=(field,value)=>setAppearance(current=>({...current,[field]:value}));
  return <main><header><p className='eyebrow'>YAUTJA · ESSAYAGE TECHNIQUE</p><h1>Un raccord propre à chaque tête</h1>
    <p>Échantillon de vérification : les réglages ci-dessous sont des essais, sans certification artistique.</p></header>
    <nav aria-label='Sélection du cas'><label>Gabarit<select data-qa-morph value={appearance.bodyMorphId} onChange={e=>choose('bodyMorphId',e.target.value)}>{morphs.map(m=><option key={m}>{m}</option>)}</select></label>
    <label>Tête<select data-qa-style value={appearance.headStyleId} onChange={e=>choose('headStyleId',e.target.value)}><option>reference</option><option>legacy-clan</option></select></label>
    <label>Masque<select data-qa-mask value={appearance.biomaskId??''} onChange={e=>choose('biomaskId',e.target.value||null)}><option value=''>Aucun</option><option>jungle</option><option>city</option><option>feral</option></select></label>
    <label>Pose<select data-qa-pose value={pose} onChange={e=>setPose(e.target.value)}><option>idle</option><option>run</option><option>jump</option></select></label>
    <button data-qa-facing onClick={()=>setFacing(facing===1?-1:1)}>Orientation : {facing===1?'droite':'gauche'}</button>
    <button data-qa-disabled onClick={()=>setDisabled(!disabled)}>{disabled?'Déverrouiller':'Verrouiller'}</button>
    <button data-qa-save onClick={()=>localStorage.setItem('biomask-fit-qa',JSON.stringify(appearance))}>Sauver l’essai</button>
    <button data-qa-load onClick={()=>{const s=JSON.parse(localStorage.getItem('biomask-fit-qa')||'null');if(s)setAppearance({...s,biomaskFitsV1:normalizeBiomaskFitProfilesV1(s.biomaskFitsV1)})}}>Recharger l’essai</button>
    <button data-qa-matrix onClick={()=>setMatrixView(!matrixView)}>Six gabarits</button>
    <button data-qa-modular onClick={()=>setAppearance(current=>({...current,userVariant:current.userVariant?undefined:{variantId:'observations-spiked-tail',partOverrides:{}}}))}>Corps modulaire</button></nav>
    <div className='workbench'><section className='previews'><figure><figcaption>DOM · aperçu animé</figcaption><div className='viewport' data-live-dom><Rig appearance={appearance} frame={frame} pose={pose} facing={facing}/></div></figure>
    <figure><figcaption>Canvas · traversée Homeworld</figcaption><div className='viewport'><CanvasRig appearance={appearance} frame={frame}/></div></figure>
    <p className='caption'>Masque et tête utilisent les ressources originales du dépôt. Les deux vues partagent la correction de raccord.</p></section>
    <section className='controls'><BiomaskFitEditorV1 appearance={appearance} onChange={setAppearance} disabled={disabled}/></section></div>
    {matrixView&&<section className='matrix' data-qa-matrix-view>{morphs.map(m=><figure key={m}><figcaption>{m} · Jungle</figcaption><div className='viewport'><Rig appearance={{...base,bodyMorphId:m,biomaskFitsV1:appearance.biomaskFitsV1}} frame={solveHunterRig({pose:'idle',facing:1,phase:.37})} pose='idle' facing={1}/></div></figure>)}</section>}
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
`;
const files = await build({ stdin: { contents: fixture, resolveDir: root, loader: 'tsx', sourcefile: 'qa-biomask-fit-v1.tsx' },
  absWorkingDir: root, bundle: true, jsx: 'automatic', platform: 'browser', format: 'iife',
  outfile: resolve(work, 'fixture.js'), write: true, minify: true, logLevel: 'silent',
  define: { 'process.env.NODE_ENV': '"production"' }, loader: { '.css': 'local-css' }, external: ['/game/*', '/assets/*'] });
void files;
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QA raccord biomask V1</title><link rel="stylesheet" href="/fixture.css"><style>
*{box-sizing:border-box}body{margin:0;background:#081713;color:#e5eee7;font:14px/1.45 system-ui}main{max-width:1220px;margin:auto;padding:20px}
header{border-bottom:1px solid #335347;margin-bottom:16px;padding-bottom:12px}.eyebrow{letter-spacing:.18em;color:#a6d9ba;font-size:11px}h1{font-size:28px;margin:6px 0}header p{margin:5px 0;color:#bccfc3}
nav{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}nav label{display:flex;flex-direction:column;font-size:11px;color:#a8c4b4}select,button{font:inherit;padding:5px 8px;background:#163025;border:1px solid #4f7460;border-radius:4px;color:#edf6ee}button{cursor:pointer;align-self:end}nav button{min-height:31px}
.workbench{display:grid;grid-template-columns:552px minmax(0,1fr);gap:18px}.previews{display:grid;grid-template-columns:repeat(2,260px);gap:16px;align-content:start}figure{margin:0}figcaption{padding:7px 10px;background:#1a3228;border:1px solid #315541;border-bottom:0;font-size:12px;color:#c1dfc7}.viewport{position:relative;width:260px;height:240px;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#294333,#101f18);border:1px solid #315541}.caption{grid-column:1/-1;color:#a7c3b0;font-size:12px}.controls{min-width:0}.matrix{display:grid;grid-template-columns:repeat(3,260px);gap:14px;justify-content:center;margin-top:16px}
@media(max-width:900px){.workbench{grid-template-columns:1fr}.previews{justify-content:center}.matrix{grid-template-columns:repeat(2,260px)}}
@media(max-width:560px){main{padding:12px}h1{font-size:23px}.previews,.matrix{grid-template-columns:260px}.previews .caption{max-width:260px}.controls{width:100%}nav{gap:6px}}
</style><div id="root"></div><script src="/fixture.js"></script></html>`;

const assetJobs = new Map();
let active = 0;
const waiting = [];
async function limit(job) {
  if (active >= 3) await new Promise(resolve => waiting.push(resolve));
  active++;
  try { return await job(); } finally { active--; waiting.shift()?.(); }
}
function asset(path) {
  if (!assetJobs.has(path)) assetJobs.set(path, limit(async () => {
    const file = 'public' + path;
    let sha;
    try { sha = (await git(['rev-parse', 'HEAD:' + file])).toString().trim(); } catch { return null; }
    const candidates = [root, process.env.BIOMASK_QA_GIT_SOURCE].filter(Boolean);
    for (const repo of candidates) {
      try {
        const bytes = await git(['cat-file', 'blob', sha], repo);
        const actual = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
        if (actual !== sha) throw new Error('Blob digest mismatch');
        report.assets.push({ path, blob: sha, bytes: bytes.length, source: repo === root ? 'checkout object' : 'matching local clone object' });
        return bytes;
      } catch { /* Try the optional local clone; never fetch remote assets. */ }
    }
    report.unavailableAssets.push({ path, blob: sha });
    return null;
  }));
  return assetJobs.get(path);
}
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
  if (path === '/') { res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }).end(html); return; }
  if (path === '/favicon.ico') { res.writeHead(204).end(); return; }
  if (path === '/fixture.js' || path === '/fixture.css') {
    const bytes = await readFile(resolve(work, '.' + path)).catch(() => null);
    res.writeHead(bytes ? 200 : 404, { 'content-type': mime[extname(path)] }).end(bytes); return;
  }
  const safe = resolve(root, 'public', '.' + path).startsWith(resolve(root, 'public') + sep)
    && (path.startsWith('/game/') || path.startsWith('/assets/user-variants/')) && mime[extname(path)];
  const bytes = safe ? await asset(path) : null;
  res.writeHead(bytes ? 200 : 404, { 'content-type': mime[extname(path)] ?? 'text/plain' }).end(bytes ?? path);
});

await mkdir(output, { recursive: true });
let browser;
const near = (a, b) => Math.abs(a - b) < 1e-5;
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
  report.browser = browser.version();
  let page = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  page.on('pageerror', error => report.runtimeErrors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) report.failedRequests.push(new URL(response.url()).pathname); });
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('[data-biomask-fit-editor]');
  const state = () => page.evaluate(() => window.__biomaskQA);
  const fill = async (field, value) => {
    await page.locator('[data-biomask-fit-value="' + field + '"]').fill(String(value));
    await page.locator('[data-biomask-fit-value="' + field + '"]').blur();
    await page.waitForTimeout(140);
  };
  const choose = async (field, value) => { await page.locator('[data-qa-' + field + ']').selectOption(value); await page.waitForTimeout(140); };
  const matrices = () => page.evaluate(() => {
    const node = document.querySelector('[data-live-dom] [data-rig-placement^="mask-"]');
    const a = node ? new DOMMatrix(getComputedStyle(node).transform) : null;
    const scale = node ? node.getBoundingClientRect().width : 0;
    void scale;
    return { dom: a ? { a:a.a,b:a.b,c:a.c,d:a.d,e:a.e/2,f:a.f/2 } : null,
      canvas: JSON.parse(document.querySelector('[data-live-canvas]').dataset.matrix ?? 'null') };
  });
  const compareMatrices = async () => {
    const both = await matrices(); assert.ok(both.dom && both.canvas);
    for (const key of ['a','b','c','d','e','f']) assert.ok(Math.abs(both.dom[key] - both.canvas[key]) < 1e-3, key + ' DOM/Canvas mismatch ' + JSON.stringify(both));
    return both;
  };
  const loadedHeadMask = async () => {
    await page.waitForFunction(() => {
      const root=document.querySelector('[data-live-dom]');
      const mask=root?.querySelector('img[data-rig-slot^="mask-"]');
      const head=root?.querySelector('img[data-rig-slot="body-head"]');
      return mask?.complete&&mask.naturalWidth>0&&head?.complete&&head.naturalWidth>0;
    }, null, { timeout: 15000 });
  };
  const capture = async (name, selector = 'main') => {
    const filename = name + '.jpg';
    await page.locator(selector).screenshot({ path: resolve(output, filename), type: 'jpeg', quality: 78 });
    const bytes=await readFile(resolve(output, filename));
    report.captures.push({ file: filename, bytes: bytes.length, sha256: digest(bytes) });
  };
  const test = async (name, work) => { await work(); report.tests.push({ name, passed: true }); console.log('ok: ' + name); };

  if (phase === 'all' || phase === 'primary') {
  await test('Original Super/Jungle head and mask images really load', loadedHeadMask);
  const before = await compareMatrices();
  await capture('01-super-jungle-base');
  await test('Changing X/Y updates both live renderers with the same correction', async () => {
    await fill('offsetX', 9); await fill('offsetY', -5);
    const after=await compareMatrices(); assert.notDeepEqual(after.dom,before.dom);
    assert.equal((await state()).fit.settings.offsetX,9); assert.equal((await state()).fit.settings.offsetY,-5);
  });
  await test('Default proportion lock and independent width/height controls work', async () => {
    assert.equal(await page.locator('[data-biomask-fit-link]').isChecked(),true);
    await fill('scaleX',110); let s=await state(); assert.ok(near(s.fit.settings.scaleX,1.1)&&near(s.fit.settings.scaleY,1.1));
    await page.locator('[data-biomask-fit-link]').uncheck(); await fill('scaleY',95);
    s=await state(); assert.ok(near(s.fit.settings.scaleX,1.1)&&near(s.fit.settings.scaleY,.95));
    await compareMatrices();
  });
  await page.locator('summary').click(); await fill('rotationDeg',8); await fill('pivotU',35); await fill('depthOffset',-8);
  await compareMatrices(); await loadedHeadMask();
  await capture('02-super-jungle-ajustement-essai');
  const superSettings=(await state()).fit.settings;
  await test('Classic, Super, styles and different masks keep independent values',async()=>{
    await choose('morph','classic'); assert.equal((await state()).fit.settings.offsetX,0); await fill('offsetX',3);
    await choose('morph','super'); assert.deepEqual((await state()).fit.settings,superSettings);
    await choose('style','legacy-clan'); assert.equal((await state()).fit.settings.offsetX,0); await fill('offsetY',4);
    await choose('style','reference'); assert.deepEqual((await state()).fit.settings,superSettings);
    await choose('mask','city'); assert.equal((await state()).fit.settings.offsetX,0);
    await choose('mask','jungle'); assert.deepEqual((await state()).fit.settings,superSettings);
  });
  await test('The same correction follows run/jump and both facings',async()=>{
    for(const pose of ['run','jump','idle']){await choose('pose',pose);await compareMatrices();}
    await page.locator('[data-qa-facing]').click(); await page.waitForTimeout(140); await compareMatrices();
    await page.locator('[data-qa-facing]').click(); await page.waitForTimeout(140);
  });
  await test('Save/reload uses the real profile normalizer and restores the active fit',async()=>{
    await page.locator('[data-qa-save]').click(); await fill('offsetX',-12);
    await page.reload({waitUntil:'networkidle'}); await page.locator('[data-qa-load]').click();await page.waitForTimeout(140);
    assert.deepEqual((await state()).fit.settings,superSettings); await compareMatrices();
  });
  await test('Reset clears only the current mask/head pair',async()=>{
    await page.locator('[data-biomask-fit-reset]').click();await page.waitForTimeout(140);
    assert.equal((await state()).fit.status,'inherited');await choose('morph','classic');assert.equal((await state()).fit.settings.offsetX,3);
    await choose('morph','super');await choose('style','legacy-clan');assert.equal((await state()).fit.settings.offsetY,4);
    await choose('style','reference');
  });
  }
  // Separate the two browser batches to release decoded images and material
  // canvases on constrained local runners. Both batches use the same code.
  if (phase === 'all') {
  await browser.close();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
  page = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  page.on('pageerror', error => report.runtimeErrors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) report.failedRequests.push(new URL(response.url()).pathname); });
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('[data-biomask-fit-editor]');
  report.browserBatches = 2;
  }
  if (phase === 'all' || phase === 'remaining') {
  await test('Disabled editor and unequipped mask expose no active adjustment controls',async()=>{
    await page.locator('[data-qa-disabled]').click();assert.equal(await page.locator('[data-biomask-fit-value="offsetX"]').isDisabled(),true);
    await page.locator('[data-qa-disabled]').click();await choose('mask','');assert.equal(await page.locator('[data-biomask-fit-empty]').count(),1);
    assert.equal(await page.locator('[data-biomask-fit-editor]').count(),0);await choose('mask','jungle');
  });
  await test('Mobile controls stay within the viewport and retain keyboard editing',async()=>{
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await fill('offsetX',2.5);assert.equal((await state()).fit.settings.offsetX,2.5);
    await compareMatrices();await loadedHeadMask();await capture('04-mobile');
  });
  }
  if (phase === 'all' || phase === 'matrix') {
  await page.setViewportSize({width:1200,height:900});
  await test('All six native morphs retain their own selection identity',async()=>{
    const keys=[];
    for(const morph of ['classic','elder','super','feral','huntress','young']){await choose('morph',morph);keys.push((await state()).fit.key);await compareMatrices();}
    assert.equal(new Set(keys).size,6);await choose('morph','super');
  });
  await page.locator('[data-qa-matrix]').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-qa-matrix-view] img[data-rig-slot="body-head"], [data-qa-matrix-view] img[data-rig-slot^="mask-"]')].every(img=>img.complete&&img.naturalWidth>0),null,{timeout:20000});
  await page.waitForTimeout(300);
  await capture('03-six-gabarits','[data-qa-matrix-view]');await page.locator('[data-qa-matrix]').click();
  }
  report.finalState=await state();
  report.imageReadiness=await page.evaluate(()=>[...document.querySelectorAll('[data-live-dom] img')].map(img=>({src:img.getAttribute('src'),loaded:img.complete&&img.naturalWidth>0})));
  assert.equal(report.runtimeErrors.length,0);
  report.passed=true;
} catch (error) {
  report.passed=false;report.failure=error.stack??String(error);throw error;
} finally {
  report.failedRequests=[...new Set(report.failedRequests)];
  const reportFile = phase === 'all' ? 'report.json' : 'report-' + phase + '.json';
  await writeFile(resolve(output,reportFile),JSON.stringify(report,null,2)+'\n');
  await browser?.close();await new Promise(resolve=>server.close(resolve));await rm(work,{recursive:true,force:true});
  console.log(JSON.stringify({passed:report.passed,tests:report.tests.length,captures:report.captures.length,
    loadedAssets:report.assets.length,unavailableAssets:report.unavailableAssets.length,report:'production/biomask-fit-v1/browser/' + reportFile}));
}
