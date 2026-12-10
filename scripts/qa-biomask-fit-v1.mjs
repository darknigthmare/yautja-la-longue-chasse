/** Bare-anatomy browser contract for the real biomask editor and both renderers.
 * BIOMASK_QA_PHASE=primary|remaining|matrix|modular selects an independent batch.
 * Unset it for all batches. BIOMASK_QA_RUN_ID names a new evidence folder.
 * BIOMASK_QA_LAUNCH_CONFIG may name a JSON file with executablePath and args.
 * BIOMASK_QA_GIT_SOURCE may supply missing local blobs, verified against HEAD.
 * No remote asset fetching, placeholder art, hidden load errors or calibration writes.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile, mkdtemp, rm, access } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const phase = process.env.BIOMASK_QA_PHASE ?? 'all';
assert.ok(['all', 'primary', 'remaining', 'matrix', 'modular'].includes(phase), 'Unknown QA phase');
const generatedAt = new Date().toISOString();
const runId = process.env.BIOMASK_QA_RUN_ID ?? generatedAt.replace(/[:.]/g, '-');
assert.match(runId, /^[A-Za-z0-9][A-Za-z0-9._-]*$/, 'Run ID must be a plain directory name');
const relativeOutput = 'production/biomask-fit-v1/bare-anatomy/' + runId;
const output = resolve(root, relativeOutput);
const reportFile = 'report-' + phase + '.json';
assert.equal(await access(resolve(output, reportFile)).then(() => true, () => false), false,
  'Historical receipt already exists; choose a fresh BIOMASK_QA_RUN_ID');
await mkdir(output, { recursive: true });
const work = await mkdtemp(resolve(tmpdir(), 'biomask-fit-bare-v1-'));
const run = promisify(execFile);
const gitEnv = { ...process.env, GIT_NO_LAZY_FETCH: '1' };
const git = (args, cwd = root) => run('git', args, { cwd, env: gitEnv, timeout: 10000,
  encoding: 'buffer', maxBuffer: 16 * 1024 * 1024 }).then(result => result.stdout);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
// The wider close-up retains the entire previous camera region and adds room
// on every edge. Rig scale and appearance settings stay identical in both paths.
const cameras = {
  head: { cssSize: [320, 264], rigScale: 2, translation: [-120, 9] },
  body: { cssSize: [260, 384], rigScale: 1, translation: [0, 0] },
};
const previewColumnWidth = Math.max(...Object.values(cameras).map(camera => camera.cssSize[0]));
const report = {
  generatedAt, runId, phase, source: (await git(['rev-parse', 'HEAD'])).toString().trim(),
  scope: 'Real BiomaskFitEditorV1, HunterRigPreview and drawTraversalAvatarV246; inspectionMode=biomask, anatomy and selected mask only.',
  cssMatrixTolerance: 0.001,
  contract: { inspectionMode: 'biomask', expectedBodyLayers: 15, mandatoryHeadStyle: 'reference',
    optionalHeadStyle: 'legacy-clan', cameras,
    maskFraming: 'Every nontransparent source pixel, mapped through the registered rectangle and each renderer matrix, must fit inside the viewport content box.' },
  limitations: ['Test adjustment values are not production calibrations or a 1:1 artistic validation.',
    'Reference young/huntress currently reuse classic head artwork; distinct fit keys do not create distinct anatomy.',
    'No worn equipment layers, net, separate dreadlocks, pigments, animated eyes or visual effects are permitted in these captures.',
    'Details already painted into anatomical source images are retained; this mode does not repaint those images.',
    'Fixture save/reload exercises the real fit-profile normalizer; campaign persistence has separate Node tests.',
    'Physical shell volume and dedicated front/back artwork are outside this 2D inspection.'],
  workingSources: [], tests: [], captures: [], assets: [], unavailableAssets: [], skippedCases: [],
  layerChecks: [], runtimeErrors: [], failedRequests: [], requestFailures: [],
};

const fixture = String.raw`
import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import BiomaskFitEditorV1 from './app/game/BiomaskFitEditorV1';
import { HunterRigPreview } from './app/game/HunterRigPreview';
import { hunterMaskFitV1 } from './app/game/hunterVisuals';
import { normalizeBiomaskFitProfilesV1 } from './app/game/biomaskFitProfilesV1';
import { solveHunterRig } from './app/game/hunterRig';
import { traversalAvatarLayersV246, drawTraversalAvatarV246 } from './app/game/homeworldTraversalAvatarV246';
import { hunterAppearanceHasMask, userHunterBiomaskFitV1, USER_HUNTER_BODY_SLOTS } from './app/game/userHunterVariants';
const cameras = ${JSON.stringify(cameras)};
const morphs = ['classic','elder','super','feral','huntress','young'];
const base = { presetId:'custom', bodyMorphId:'super', headStyleId:'reference', biomaskId:'jungle',
  skinId:'ochre-mottle', dreadStyleId:'classic', dreadTintId:'obsidian', armorStyleId:'classic',
  armorTintId:'bronze', trophyAdornmentId:'none', laserColorId:'crimson' };
const loadout = { armorId:'scout', weaponIds:[], gearIds:[], inspectionMode:'biomask' };
function Rig({ appearance, frame, pose, facing, camera }) {
  const view=cameras[camera];
  return <HunterRigPreview appearance={appearance} armorId='scout' weaponIds={[]} gearIds={[]}
    inspectionMode='biomask' size={256*view.rigScale} rigFrame={frame} pose={pose} facing={facing} phase={.37}
    style={{position:'absolute',left:view.translation[0],top:view.translation[1]}} />;
}
function CanvasRig({ appearance, frame, token, camera }) {
  const ref = useRef(null);
  const view=cameras[camera];
  useEffect(() => {
    const canvas=ref.current, g=canvas.getContext('2d');
    let active=true, timer, attempts=0;
    canvas.dataset.ready='null';
    const paint=()=>{
      if(!active)return;
      g.setTransform(2,0,0,2,0,0); g.clearRect(0,0,...view.cssSize);
      g.translate(...view.translation);g.scale(view.rigScale,view.rigScale);
      const draws=[], pathPaints=[];
      const originalDraw=g.drawImage;
      const originals=Object.fromEntries(['fill','stroke','fillRect','fillText','strokeText'].map(key=>[key,g[key]]));
      g.drawImage=function(image,...args){
        draws.push({kind:image instanceof HTMLImageElement?'image':image instanceof HTMLCanvasElement?'canvas':'other',
          src:image instanceof HTMLImageElement?new URL(image.currentSrc||image.src,location.href).pathname:null,filter:g.filter});
        return originalDraw.call(this,image,...args);
      };
      for(const [key,original] of Object.entries(originals))g[key]=function(...args){pathPaints.push(key);return original.apply(this,args)};
      let state;
      try{state=drawTraversalAvatarV246(g,{appearance,...loadout},frame)}
      finally{g.drawImage=originalDraw;Object.assign(g,originals)}
      const layers=traversalAvatarLayersV246({appearance,...loadout},frame);
      const mask=layers.find(row=>row.id==='biomask'||row.userPartSlot==='mask');
      canvas.dataset.matrix=JSON.stringify(mask?.matrix??null);
      canvas.dataset.maskGeometry=JSON.stringify(mask?{src:mask.src,placement:mask.placement??{x:0,y:0,width:256,height:384},matrix:mask.matrix}:null);
      canvas.dataset.layers=JSON.stringify(layers.map(row=>({id:row.id,src:row.src,bone:row.bone,
        userPartSlot:row.userPartSlot??null,maskSrc:row.maskSrc??null,backpack:!!row.backpack,scabbard:!!row.scabbard})));
      canvas.dataset.draws=JSON.stringify(draws);canvas.dataset.pathPaints=JSON.stringify(pathPaints);
      canvas.dataset.ready=JSON.stringify(state);canvas.dataset.token=token;
      if(state.ready===state.selected||state.failed>0||++attempts>=300)clearInterval(timer);
    };
    timer=setInterval(paint,100);paint();
    return ()=>{active=false;clearInterval(timer)};
  },[appearance,frame,token,camera,view]);
  return <canvas ref={ref} data-live-canvas width={view.cssSize[0]*2} height={view.cssSize[1]*2} style={{width:view.cssSize[0],height:view.cssSize[1]}}/>;
}
function App(){
  const [appearance,setAppearance]=useState(base),[pose,setPose]=useState('idle'),[facing,setFacing]=useState(1);
  const [disabled,setDisabled]=useState(false),[camera,setCamera]=useState('head');
  const frame=useMemo(()=>solveHunterRig({pose,facing,phase:.37,speed:pose==='run'?170:0,aimAngle:0}),[pose,facing]);
  const token=JSON.stringify({appearance,pose,facing,camera});
  const fit=appearance.userVariant?userHunterBiomaskFitV1(appearance):appearance.biomaskId?hunterMaskFitV1(appearance):null;
  const maskWorn=hunterAppearanceHasMask(appearance);
  useEffect(()=>{
    window.__biomaskQA={appearance,fit,pose,facing,disabled,token,camera,cameras,maskWorn,bodySlots:USER_HUNTER_BODY_SLOTS,
      assetsFor:(morph,style,mask)=>[...new Set(traversalAvatarLayersV246({appearance:{...base,bodyMorphId:morph,headStyleId:style,biomaskId:mask},...loadout},solveHunterRig({pose:'idle',facing:1,phase:.37})).map(row=>row.src))],
      modularAssetsFor:()=>[...new Set(traversalAvatarLayersV246({appearance:{...base,userVariant:{variantId:'observations-spiked-tail',partOverrides:{}}},...loadout},solveHunterRig({pose:'idle',facing:1,phase:.37})).map(row=>row.src))]};
  },[appearance,fit,pose,facing,disabled,token,camera,maskWorn]);
  const choose=(field,value)=>setAppearance(current=>({...current,[field]:value}));
  return <main><header><p className='eyebrow'>YAUTJA · ESSAYAGE SUR ANATOMIE NUE</p><h1>La tête et son biomask</h1>
    <p>Sans armure ni accessoires. Les valeurs d’essai ne constituent pas une calibration artistique.</p></header>
    <nav aria-label='Sélection du cas'><label>Gabarit<select data-qa-morph value={appearance.bodyMorphId} onChange={e=>choose('bodyMorphId',e.target.value)}>{morphs.map(m=><option key={m}>{m}</option>)}</select></label>
    <label>Tête<select data-qa-style value={appearance.headStyleId} onChange={e=>choose('headStyleId',e.target.value)}><option>reference</option><option>legacy-clan</option></select></label>
    <label>Masque<select disabled={!!appearance.userVariant} data-qa-mask value={appearance.biomaskId??''} onChange={e=>choose('biomaskId',e.target.value||null)}><option value=''>Aucun</option><option>jungle</option><option>city</option><option>feral</option></select></label>
    <label>Pose<select data-qa-pose value={pose} onChange={e=>setPose(e.target.value)}><option>idle</option><option>run</option><option>jump</option></select></label>
    <label>Cadrage<select data-qa-camera value={camera} onChange={e=>setCamera(e.target.value)}><option value='head'>Tête</option><option value='body'>Corps entier</option></select></label>
    <button data-qa-facing onClick={()=>setFacing(facing===1?-1:1)}>Orientation : {facing===1?'droite':'gauche'}</button>
    <button data-qa-disabled onClick={()=>setDisabled(!disabled)}>{disabled?'Déverrouiller':'Verrouiller'}</button>
    <button data-qa-save onClick={()=>localStorage.setItem('biomask-fit-bare-qa',JSON.stringify(appearance))}>Sauver l’essai</button>
    <button data-qa-load onClick={()=>{const s=JSON.parse(localStorage.getItem('biomask-fit-bare-qa')||'null');if(s)setAppearance({...s,biomaskFitsV1:normalizeBiomaskFitProfilesV1(s.biomaskFitsV1)})}}>Recharger l’essai</button>
    <button data-qa-modular onClick={()=>setAppearance(current=>({...current,userVariant:current.userVariant?undefined:{variantId:'observations-spiked-tail',partOverrides:{}}}))}>Corps modulaire Spiked Tail</button>
    {appearance.userVariant&&<button data-qa-modular-mask onClick={()=>setAppearance(current=>{
      const parts={...current.userVariant.partOverrides};if(parts.mask===null)delete parts.mask;else parts.mask=null;
      return {...current,userVariant:{...current.userVariant,partOverrides:parts}};
    })}>{maskWorn?'Retirer':'Remettre'} le masque modulaire</button>}</nav>
    <div className='workbench'><section className='previews' data-qa-previews>
      <h2>{appearance.userVariant?'Spiked Tail modulaire':appearance.bodyMorphId+' · '+appearance.headStyleId} · {pose} · {facing===1?'droite':'gauche'} · {maskWorn?'masque porté':'tête nue'}</h2>
      <figure><figcaption>DOM · anatomie et masque uniquement</figcaption><div className='viewport' data-camera={camera} data-live-dom><Rig appearance={appearance} frame={frame} pose={pose} facing={facing} camera={camera}/></div></figure>
      <figure><figcaption>Canvas · mêmes sources et raccord</figcaption><div className='viewport' data-camera={camera}><CanvasRig appearance={appearance} frame={frame} token={token} camera={camera}/></div></figure>
      <p className='caption'>Ressources originales, chargement de toutes les couches vérifié. Réglages d’essai, sans certification 1:1.</p>
    </section><section className='controls'><BiomaskFitEditorV1 appearance={appearance} onChange={setAppearance} disabled={disabled}/></section></div>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
`;
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QA biomask · anatomie nue</title><link rel="stylesheet" href="/fixture.css"><style>
*{box-sizing:border-box}body{margin:0;background:#081713;color:#e5eee7;font:14px/1.45 system-ui}main{max-width:1220px;margin:auto;padding:20px}
header{border-bottom:1px solid #335347;margin-bottom:16px;padding-bottom:12px}.eyebrow{letter-spacing:.18em;color:#a6d9ba;font-size:11px}h1{font-size:28px;margin:6px 0}header p{margin:5px 0;color:#bccfc3}
nav{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}nav label{display:flex;flex-direction:column;font-size:11px;color:#a8c4b4}select,button{font:inherit;padding:5px 8px;background:#163025;border:1px solid #4f7460;border-radius:4px;color:#edf6ee}button{cursor:pointer;align-self:end}nav button{min-height:31px}
.workbench{display:grid;grid-template-columns:${previewColumnWidth*2+16}px minmax(0,1fr);gap:18px}.previews{display:grid;grid-template-columns:repeat(2,${previewColumnWidth}px);gap:16px;align-content:start;align-self:start}.previews h2{grid-column:1/-1;font-size:14px;margin:0;font-weight:600}figure{margin:0}figcaption{padding:7px 10px;background:#1a3228;border:1px solid #315541;border-bottom:0;font-size:12px;color:#c1dfc7}.viewport{position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#294333,#101f18);border:1px solid #315541}${Object.entries(cameras).map(([name,camera])=>'.viewport[data-camera="'+name+'"]{width:'+camera.cssSize[0]+'px;height:'+camera.cssSize[1]+'px}').join('')}.caption{grid-column:1/-1;color:#a7c3b0;font-size:12px}.controls{min-width:0}
@media(max-width:900px){.workbench{grid-template-columns:1fr}.previews{justify-content:center}}
@media(max-width:560px){main{padding:12px}h1{font-size:23px}.previews{grid-template-columns:${previewColumnWidth}px}.previews .caption{max-width:${previewColumnWidth}px}.controls{width:100%}nav{gap:6px}}
</style><div id="root"></div><script src="/fixture.js"></script></html>`;

const assetJobs = new Map();
const assetAvailability = new Map();
let activeAssets = 0;
const waitingAssets = [];
async function limit(job) {
  if (activeAssets >= 3) await new Promise(resolve => waitingAssets.push(resolve));
  activeAssets++;
  try { return await job(); } finally { activeAssets--; waitingAssets.shift()?.(); }
}
function asset(path) {
  if (!assetJobs.has(path)) assetJobs.set(path, limit(async () => {
    let sha;
    try { sha = (await git(['rev-parse', 'HEAD:public' + path])).toString().trim(); }
    catch { assetAvailability.set(path, { path, available: false, reason: 'not present in HEAD tree' }); return null; }
    for (const repo of [root, process.env.BIOMASK_QA_GIT_SOURCE].filter(Boolean)) {
      try {
        const bytes = await git(['cat-file', 'blob', sha], repo);
        assert.equal(createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex'), sha);
        const entry = { path, blob: sha, bytes: bytes.length,
          source: repo === root ? 'checkout object' : 'matching local clone object' };
        report.assets.push(entry); assetAvailability.set(path, { ...entry, available: true }); return bytes;
      } catch { /* The same exact blob may be present in the optional local clone. */ }
    }
    assetAvailability.set(path, { path, blob: sha, available: false, reason: 'exact blob unavailable locally' });
    return null;
  }));
  return assetJobs.get(path);
}
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
  try {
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
  } catch (error) { res.writeHead(500).end(String(error)); }
});

let browser, context, page;
const near = (a, b) => Math.abs(a - b) < 1e-5;
const state = () => page.evaluate(() => {
  const { appearance, fit, pose, facing, disabled, token, camera, maskWorn } = window.__biomaskQA;
  return { appearance, fit, pose, facing, disabled, token, camera, maskWorn };
});
async function loaded() {
  await page.waitForFunction(() => {
    const qa=window.__biomaskQA, canvas=document.querySelector('[data-live-canvas]');
    const ready=JSON.parse(canvas?.dataset.ready??'null');
    const images=[...document.querySelectorAll('[data-live-dom] img')];
    return qa&&canvas?.dataset.token===qa.token&&ready?.selected>0&&ready.ready===ready.selected&&ready.failed===0
      &&images.length===ready.selected&&images.every(img=>img.complete&&img.naturalWidth>0&&img.naturalHeight>0);
  }, null, { timeout: 60000 });
  await page.evaluate(async () => { await Promise.all([...document.querySelectorAll('[data-live-dom] img')].map(img=>img.decode())); });
}
async function choose(field, value) {
  await page.locator('[data-qa-' + field + ']').selectOption(value);
  await page.waitForFunction(({ field, value }) => {
    const qa=window.__biomaskQA;
    const actual=field==='morph'?qa?.appearance.bodyMorphId:field==='style'?qa?.appearance.headStyleId:field==='mask'?qa?.appearance.biomaskId??'':field==='camera'?qa?.camera:qa?.pose;
    return actual===value;
  }, { field, value });
  await loaded();
}
async function fill(field, value) {
  const before = (await state()).token;
  await page.locator('[data-biomask-fit-value="' + field + '"]').fill(String(value));
  await page.locator('[data-biomask-fit-value="' + field + '"]').blur();
  await page.waitForFunction(previous => window.__biomaskQA?.token !== previous, before);
  await loaded();
}
async function compareMatrices() {
  await loaded();
  const both = await page.evaluate(() => {
    const node=document.querySelector('[data-live-dom] [data-rig-placement^="mask-"], [data-live-dom] [data-rig-placement="user-variant-mask"]');
    const a=node?new DOMMatrix(getComputedStyle(node).transform):null;
    const rig=document.querySelector('[data-live-dom] [data-hunter-rig]');
    const scale=rig?parseFloat(getComputedStyle(rig).width)/256:1;
    return { dom:a?{a:a.a,b:a.b,c:a.c,d:a.d,e:a.e/scale,f:a.f/scale}:null,
      canvas:JSON.parse(document.querySelector('[data-live-canvas]').dataset.matrix??'null') };
  });
  if (!(await state()).maskWorn) {
    assert.equal(both.dom, null); assert.equal(both.canvas, null); return both;
  }
  assert.ok(both.dom && both.canvas, 'Both renderers must actually contain the worn mask');
  for (const key of ['a','b','c','d','e','f']) assert.ok(Math.abs(both.dom[key]-both.canvas[key])<report.cssMatrixTolerance,
    key+' DOM/Canvas mismatch '+JSON.stringify(both));
  return both;
}
async function checkMaskFraming(label) {
  const framing=await page.evaluate(() => {
    const qa=window.__biomaskQA;
    if(!qa.maskWorn)return null;
    const viewport=document.querySelector('[data-live-dom]'),rig=viewport.querySelector('[data-hunter-rig]');
    const node=viewport.querySelector('[data-rig-placement^="mask-"], [data-rig-placement="user-variant-mask"]');
    const img=node?.querySelector('img'),canvas=document.querySelector('[data-live-canvas]');
    const geometry=JSON.parse(canvas.dataset.maskGeometry??'null');
    if(!img||!geometry)throw new Error('Missing mask geometry for framing check');
    const src=new URL(img.currentSrc||img.src,location.href).pathname;
    if(src!==geometry.src)throw new Error('Mask sources differ during framing check');
    // Scan alpha once per source. Per-row extremities preserve exact affine
    // bounds, unlike rotating a rectangle that includes transparent PNG margins.
    const cache=window.__biomaskAlphaRows??(window.__biomaskAlphaRows=new Map());
    if(!cache.has(src)){
      const sample=document.createElement('canvas');sample.width=img.naturalWidth;sample.height=img.naturalHeight;
      const g=sample.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
      const pixels=g.getImageData(0,0,sample.width,sample.height).data,rows=[];
      let nontransparentPixels=0;
      for(let y=0;y<sample.height;y++){
        let left=sample.width,right=-1;
        for(let x=0;x<sample.width;x++)if(pixels[(y*sample.width+x)*4+3]>0){left=Math.min(left,x);right=x;nontransparentPixels++}
        if(right>=0)rows.push([y,left,right+1]);
      }
      cache.set(src,{width:sample.width,height:sample.height,rows,nontransparentPixels});
    }
    const alpha=cache.get(src);
    if(!alpha.nontransparentPixels)throw new Error('Selected mask source is entirely transparent');
    const bound=(placement,matrix,scale,translation,size)=>{
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
      for(const [y,x0,x1] of alpha.rows)for(const [x,py] of [[x0,y],[x1,y],[x0,y+1],[x1,y+1]]){
        const px=placement.x+x/alpha.width*placement.width,p=placement.y+py/alpha.height*placement.height;
        const cx=(matrix.a*px+matrix.c*p+matrix.e)*scale+translation[0];
        const cy=(matrix.b*px+matrix.d*p+matrix.f)*scale+translation[1];
        left=Math.min(left,cx);right=Math.max(right,cx);top=Math.min(top,cy);bottom=Math.max(bottom,cy);
      }
      return {bounds:{left,top,right,bottom},viewport:size,margin:Math.min(left,top,size[0]-right,size[1]-bottom)};
    };
    const imageStyle=getComputedStyle(img),rigStyle=getComputedStyle(rig),view=qa.cameras[qa.camera];
    return {src,alphaThreshold:1,sourceSize:[alpha.width,alpha.height],nontransparentPixels:alpha.nontransparentPixels,
      dom:bound({x:parseFloat(imageStyle.left),y:parseFloat(imageStyle.top),width:parseFloat(imageStyle.width),height:parseFloat(imageStyle.height)},
        new DOMMatrix(getComputedStyle(node).transform),1,[parseFloat(rigStyle.left),parseFloat(rigStyle.top)],
        [viewport.clientWidth,viewport.clientHeight]),
      canvas:bound(geometry.placement,geometry.matrix,view.rigScale,view.translation,
        [canvas.parentElement.clientWidth,canvas.parentElement.clientHeight])};
  });
  if(framing)for(const renderer of ['dom','canvas'])assert.ok(Number.isFinite(framing[renderer].margin)&&framing[renderer].margin>=0,
    label+' clips visible mask pixels in '+renderer+': '+JSON.stringify(framing));
  return framing;
}
async function inspectLayers(label) {
  await loaded();
  const check = await page.evaluate(() => {
    const root=document.querySelector('[data-live-dom]'), rig=root.querySelector('[data-hunter-rig]');
    const canvas=document.querySelector('[data-live-canvas]');
    const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    let visiblePixels=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>0)visiblePixels++;
    const qa=window.__biomaskQA;
    return { inspectionMode:rig?.dataset.inspectionMode, mask:qa.maskWorn?(qa.fit?.maskPartId??qa.appearance.biomaskId):null,
      variant:qa.appearance.userVariant?.variantId??null,bodySlots:qa.bodySlots,camera:qa.camera,
      morph:window.__biomaskQA.appearance.bodyMorphId, style:window.__biomaskQA.appearance.headStyleId,
      pose:window.__biomaskQA.pose, facing:window.__biomaskQA.facing,
      images:[...root.querySelectorAll('img')].map(img=>({slot:img.dataset.rigSlot??null,
        src:new URL(img.currentSrc||img.src,location.href).pathname,loaded:img.complete&&img.naturalWidth>0})),
      forbiddenDom:root.querySelectorAll('canvas,svg,[data-rig-dread-inner],[data-native-armor-source],[data-rig-armor-wrap],[data-rig-biomask-pigment-v131],[data-rig-skin-marks-v146],[data-hunter-laser-emitter],[data-hunter-rig-reticle],[data-mounted-carry]').length,
      layers:JSON.parse(canvas.dataset.layers), draws:JSON.parse(canvas.dataset.draws),
      pathPaints:JSON.parse(canvas.dataset.pathPaints), ready:JSON.parse(canvas.dataset.ready), visiblePixels };
  });
  assert.equal(check.inspectionMode, 'biomask', label+' must use the dedicated inspection mode');
  assert.equal(check.forbiddenDom, 0, label+' contains equipment, accessory or effect DOM');
  assert.equal(check.images.length, 15 + (check.mask ? 1 : 0), label+' must contain all 15 anatomy segments and at most one mask');
  const allowedSlots=new Set(check.bodySlots.map(slot=>'user-variant-'+slot).concat('user-variant-mask'));
  assert.ok(check.images.every(image=>image.loaded&&(check.variant?allowedSlots.has(image.slot):/^body-/.test(image.slot)||/^mask-/.test(image.slot))), label+' has a missing or unexpected DOM image');
  assert.ok(check.layers.every(layer=>(check.variant?check.bodySlots.includes(layer.userPartSlot)||layer.userPartSlot==='mask':/^body-/.test(layer.id)||layer.id==='biomask')&&!layer.maskSrc&&!layer.backpack&&!layer.scabbard), label+' has a non-anatomical Canvas layer');
  assert.deepEqual(check.images.map(image=>image.src).sort(), check.layers.map(layer=>layer.src).sort(), label+' changes source art between DOM and Canvas');
  assert.equal(check.ready.failed, 0); assert.equal(check.ready.ready, check.ready.selected);
  assert.equal(check.draws.length, check.layers.length, label+' draws an extra overlay or omits a layer');
  assert.ok(check.draws.every(draw=>draw.kind==='image'), label+' uses an offscreen material/effect canvas');
  assert.deepEqual(check.draws.map(draw=>draw.src).sort(), check.layers.map(layer=>layer.src).sort(), label+' draws unexpected source images');
  assert.equal(check.pathPaints.length, 0, label+' paints vector effects');
  assert.ok(check.visiblePixels>1000, label+' has no meaningful painted anatomy');
  const matrices=await compareMatrices();
  const maskFraming=await checkMaskFraming(label);
  report.layerChecks.push({ label, ...check, matrices, maskFraming });
  return { check, matrices };
}
async function capture(name, selector = '[data-qa-previews]') {
  const evidence=await inspectLayers(name);
  const filename=phase+'-'+name+'.jpg';
  await page.locator(selector).screenshot({path:resolve(output,filename),type:'jpeg',quality:85,animations:'disabled'});
  const bytes=await readFile(resolve(output,filename));
  report.captures.push({file:filename,bytes:bytes.length,sha256:digest(bytes),
    case:{morph:evidence.check.variant??evidence.check.morph,style:evidence.check.variant?'modular':evidence.check.style,mask:evidence.check.mask,pose:evidence.check.pose,facing:evidence.check.facing,camera:evidence.check.camera},
    allSelectedLayersLoaded:true,inspectionMode:'biomask'});
}
async function bodyCell(morph, masked) {
  await choose('camera','body');
  await inspectLayers('full-body-'+morph+'-'+(masked?'worn':'bare'));
  const bytes=await page.locator('[data-live-dom]').screenshot({type:'png',animations:'disabled'});
  return { morph, png:bytes.toString('base64'), sha256:digest(bytes) };
}
/** A contact sheet of already-checked screenshots; only one live rig was decoded at a time. */
async function bodySheet(cells, masked) {
  assert.equal(cells.length,6,'The contact sheet needs all six checked morphs');
  const title=masked?'Six gabarits · biomask Jungle':'Six gabarits · tête nue';
  const labels={classic:'Classique',elder:'Ancien',super:'Super',feral:'Feral',huntress:'Chasseuse',young:'Jeune'};
  const gallery=await context.newPage();
  try {
    await gallery.setViewportSize({width:980,height:1120});
    await gallery.setContent('<!doctype html><html lang="fr"><meta charset="utf-8"><style>'+
      '*{box-sizing:border-box}body{margin:0;background:#081713;color:#e5eee7;font:14px/1.45 system-ui}'+
      'main{width:852px;padding:20px}h1{font-size:23px;margin:0 0 6px}p{color:#bbd1c3;font-size:12px;margin:0 0 15px}'+
      '.grid{display:grid;grid-template-columns:repeat(3,260px);gap:16px}figure{margin:0}figcaption{padding:7px 10px;background:#1a3228;border:1px solid #315541}'+
      'img{display:block;width:260px;height:384px}footer{margin-top:14px;color:#bbd1c3;font-size:11px}</style>'+
      '<main data-body-gallery><h1>'+title+'</h1><p>Anatomie nue, sans armure ni accessoires · même pose idle, même zoom · style reference</p><div class="grid">'+
      cells.map(cell=>'<figure><figcaption>'+labels[cell.morph]+'</figcaption><img alt="'+labels[cell.morph]+'" src="data:image/png;base64,'+cell.png+'"></figure>').join('')+
      '</div><footer>Sources originales conservées. Young et Chasseuse partagent actuellement la tête de référence Classique. Essayage technique, sans validation artistique 1:1.</footer></main></html>');
    await gallery.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode()));if([...document.images].some(img=>!img.complete||img.naturalWidth===0))throw new Error('Contact sheet image failed to decode')});
    const filename=phase+'-six-gabarits-corps-entier-'+(masked?'jungle':'tete-nue')+'.jpg';
    const bytes=await gallery.locator('[data-body-gallery]').screenshot({type:'jpeg',quality:90,path:resolve(output,filename)});
    report.captures.push({file:filename,bytes:bytes.length,sha256:digest(bytes),inspectionMode:'biomask',allSelectedLayersLoaded:true,
      case:{morph:'six-reference',style:'reference',mask:masked?'jungle':null,pose:'idle',facing:1,camera:'body'},
      composition:'Six sequential checked DOM screenshots at identical camera settings; no pose, scale or source-art edits during assembly.',
      sourceScreenshots:cells.map(({morph,sha256})=>({morph,sha256}))});
  } finally { await gallery.close(); }
}
async function availableCase(morph, style, optional = false) {
  const paths=await page.evaluate(({morph,style})=>[...new Set([null,'jungle'].flatMap(mask=>window.__biomaskQA.assetsFor(morph,style,mask)))],{morph,style});
  const result=await Promise.all(paths.map(async path=>({path,ok:!!await asset(path)})));
  const missing=result.filter(row=>!row.ok).map(row=>assetAvailability.get(row.path));
  if (missing.length && optional) { report.skippedCases.push({morph,style,reason:'Exact source blobs unavailable; no substitute images used.',missing}); return false; }
  assert.deepEqual(missing, [], 'Missing required '+morph+'/'+style+' assets: '+JSON.stringify(missing));
  return true;
}
async function test(name, job) { await job(); report.tests.push({name,passed:true}); console.log('ok: '+name); }
async function openPage() {
  await context?.close();
  context=await browser.newContext({viewport:{width:1200,height:900},reducedMotion:'reduce',deviceScaleFactor:1,locale:'fr-FR',serviceWorkers:'block'});
  page=await context.newPage();
  page.on('pageerror',error=>report.runtimeErrors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)report.failedRequests.push({path:new URL(response.url()).pathname,status:response.status()})});
  page.on('requestfailed',request=>report.requestFailures.push({path:new URL(request.url()).pathname,error:request.failure()?.errorText}));
  await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'networkidle',timeout:60000});
  await page.waitForSelector('[data-biomask-fit-editor]');await loaded();
}

try {
  for (const path of ['scripts/qa-biomask-fit-v1.mjs','app/game/BiomaskFitEditorV1.tsx','app/game/BiomaskFitEditorV1.module.css',
    'app/game/biomaskFitProfilesV1.ts','app/game/data/biomaskFitCatalogueV1.json','app/game/hunterVisuals.ts',
    'app/game/HunterRigPreview.tsx','app/game/homeworldTraversalAvatarV246.ts','app/game/hunterBiomaskInspectionV1.ts',
    'app/game/hunterHeadArtV62.ts','app/game/userHunterVariants.ts'])
    report.workingSources.push({path,sha256:digest(await readFile(resolve(root,path)))});
  await build({stdin:{contents:fixture,resolveDir:root,loader:'tsx',sourcefile:'qa-biomask-fit-bare-v1.tsx'},
    absWorkingDir:root,bundle:true,jsx:'automatic',platform:'browser',format:'iife',outfile:resolve(work,'fixture.js'),
    write:true,minify:true,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},loader:{'.css':'local-css'},external:['/game/*','/assets/*']});
  report.fixtureSha256=digest(Buffer.from(fixture));
  report.bundleSha256=digest(await readFile(resolve(work,'fixture.js')));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let launchConfig;
  if(process.env.BIOMASK_QA_LAUNCH_CONFIG){
    const raw=await readFile(process.env.BIOMASK_QA_LAUNCH_CONFIG);
    launchConfig=JSON.parse(raw.toString('utf8'));
    assert.ok(launchConfig&&typeof launchConfig==='object'&&!Array.isArray(launchConfig),'Invalid browser launch config');
    assert.ok(typeof launchConfig.executablePath==='string'&&launchConfig.executablePath.length>0,'Missing browser executablePath');
    assert.ok(Array.isArray(launchConfig.args)&&launchConfig.args.every(arg=>typeof arg==='string'),'Browser args must be strings');
    report.launchConfigSha256=digest(raw);
  }
  const launch={executablePath:launchConfig?.executablePath??process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,
    args:launchConfig?.args??['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']};
  report.browserLaunch=launch;
  browser=await chromium.launch(launch);
  report.browser=browser.version();report.browserBatches=0;

  if (phase==='all'||phase==='primary') {
    await openPage();report.browserBatches++;
    await test('Bare and worn Super/Jungle use only loaded anatomy and mask layers',async()=>{
      await availableCase('super','reference');await choose('mask','');await capture('01-super-tete-nue');
      await choose('mask','jungle');await capture('02-super-jungle-base');
    });
    const before=await compareMatrices();
    await test('Per-pair position, proportions and pivot change the same DOM/Canvas matrix',async()=>{
      await fill('offsetX',9);await fill('offsetY',-5);
      assert.notDeepEqual((await compareMatrices()).dom,before.dom);
      assert.equal(await page.locator('[data-biomask-fit-link]').isChecked(),true);
      await fill('scaleX',110);let s=await state();assert.ok(near(s.fit.settings.scaleX,1.1)&&near(s.fit.settings.scaleY,1.1));
      await page.locator('[data-biomask-fit-link]').uncheck();await fill('scaleY',95);
      s=await state();assert.ok(near(s.fit.settings.scaleX,1.1)&&near(s.fit.settings.scaleY,.95));
      await page.locator('details > summary').click();await fill('rotationDeg',8);await fill('pivotU',35);await fill('depthOffset',-8);
      await capture('03-super-jungle-reglages-essai');
    });
    const superSettings=(await state()).fit.settings;
    await test('Different morphs and masks retain independent settings',async()=>{
      await choose('morph','classic');assert.equal((await state()).fit.settings.offsetX,0);await fill('offsetX',3);
      await choose('morph','super');assert.deepEqual((await state()).fit.settings,superSettings);
      await choose('mask','city');assert.equal((await state()).fit.settings.offsetX,0);
      await choose('mask','jungle');assert.deepEqual((await state()).fit.settings,superSettings);
    });
    await test('Save/reload restores profiles through the real normalizer',async()=>{
      await page.locator('[data-qa-save]').click();await fill('offsetX',-12);
      await page.reload({waitUntil:'networkidle'});await loaded();
      await page.locator('[data-qa-load]').click();
      await page.waitForFunction(()=>window.__biomaskQA.fit?.settings.offsetX===9);await loaded();
      assert.deepEqual((await state()).fit.settings,superSettings);await inspectLayers('reload-adjusted');
    });
    await test('Reset clears only the current pair',async()=>{
      await page.locator('[data-biomask-fit-reset]').click();
      await page.waitForFunction(()=>window.__biomaskQA.fit?.status==='inherited');await loaded();
      await choose('morph','classic');assert.equal((await state()).fit.settings.offsetX,3);
      await choose('morph','super');assert.equal((await state()).fit.settings.offsetX,0);
    });
  }
  if (phase==='all'||phase==='remaining') {
    await openPage();report.browserBatches++;
    await test('Disabled and unequipped controls preserve the actual naked anatomy',async()=>{
      await page.locator('[data-qa-disabled]').click();assert.equal(await page.locator('[data-biomask-fit-value="offsetX"]').isDisabled(),true);
      await page.locator('[data-qa-disabled]').click();await choose('mask','');
      assert.equal(await page.locator('[data-biomask-fit-empty]').count(),1);assert.equal(await page.locator('[data-biomask-fit-editor]').count(),0);
      await inspectLayers('disabled-then-mask-removed');await choose('mask','jungle');
    });
    await fill('offsetX',6);await page.locator('details > summary').click();await fill('rotationDeg',5);
    await test('Bare and worn attachments remain aligned in run/jump and both facings',async()=>{
      for (const [pose,facing] of [['run',1],['run',-1],['jump',1],['jump',-1]]) {
        await choose('pose',pose);
        if ((await state()).facing!==facing) {await page.locator('[data-qa-facing]').click();await page.waitForFunction(value=>window.__biomaskQA.facing===value,facing);await loaded();}
        const label=pose+'-'+(facing===1?'droite':'gauche');
        await choose('mask','');await capture(label+'-tete-nue');
        await choose('mask','jungle');await capture(label+'-jungle');
      }
      await choose('pose','idle');
    });
    await test('The open Feral visor retains the uncovered head source',async()=>{
      await choose('mask','');
      const bare=await page.locator('[data-live-dom] img[data-rig-slot="body-head"]').getAttribute('src');
      await choose('mask','feral');
      assert.equal(await page.locator('[data-live-dom] img[data-rig-slot="body-head"]').getAttribute('src'),bare);
      await capture('feral-ouvert-sur-super');await choose('mask','jungle');
    });
    await test('Mobile has no horizontal overflow and supports actual keyboard adjustment',async()=>{
      await page.setViewportSize({width:390,height:844});await loaded();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const previous=(await state()).fit.settings.offsetX;
      await page.locator('[data-biomask-fit-control="offsetX"]').focus();await page.keyboard.press('ArrowRight');
      await page.waitForFunction(value=>window.__biomaskQA.fit.settings.offsetX>value,previous);await loaded();
      assert.ok(near((await state()).fit.settings.offsetX,previous+.25));
      await capture('mobile-anatomie-et-reglage','main');
    });
  }
  if (phase==='all'||phase==='matrix') {
    await openPage();report.browserBatches++;
    const keys=[],bareCells=[],wornCells=[];
    await test('Six reference morphs have distinct keys and photographed bare/worn anatomy',async()=>{
      for (const morph of ['classic','elder','super','feral','huntress','young']) {
        await availableCase(morph,'reference');await choose('morph',morph);
        await choose('mask','');await capture('reference-'+morph+'-tete-nue');
        await choose('mask','jungle');keys.push((await state()).fit.key);await capture('reference-'+morph+'-jungle');
        wornCells.push(await bodyCell(morph,true));
        await choose('mask','');bareCells.push(await bodyCell(morph,false));
        await choose('mask','jungle');await choose('camera','head');
      }
      assert.equal(new Set(keys).size,6);
      await bodySheet(bareCells,false);await bodySheet(wornCells,true);
    });
    // Legacy is optional only when the exact immutable artwork is unavailable.
    // Preflight precedes the UI switch: no failing image may be concealed in a capture.
    for (const morph of ['classic','elder','super','feral','huntress','young']) {
      if (!await availableCase(morph,'legacy-clan',true)) continue;
      await test('Legacy '+morph+' bare/worn inspection uses the exact available art',async()=>{
        await choose('morph',morph);await choose('style','legacy-clan');
        await choose('mask','');await capture('legacy-'+morph+'-tete-nue');
        await choose('mask','jungle');assert.ok(!keys.includes((await state()).fit.key));
        await fill('offsetY',2);await capture('legacy-'+morph+'-jungle-essai');
        await choose('style','reference');assert.equal((await state()).fit.settings.offsetY,0);
      });
    }
  }
  if(phase==='all'||phase==='modular'){
    await openPage();report.browserBatches++;
    await test('Spiked Tail retains selected modular anatomy with no independent accessories or fallback',async()=>{
      const paths=await page.evaluate(()=>window.__biomaskQA.modularAssetsFor());
      const available=await Promise.all(paths.map(async path=>({path,ok:!!await asset(path)})));
      assert.ok(available.every(row=>row.ok),'Missing exact modular assets: '+JSON.stringify(available.filter(row=>!row.ok)));
      await page.locator('[data-qa-modular]').click();
      await page.waitForFunction(()=>window.__biomaskQA.appearance.userVariant?.variantId==='observations-spiked-tail');await loaded();
      const key=(await state()).fit.key;assert.match(key,/modular/);
      await page.locator('[data-qa-modular-mask]').click();
      await page.waitForFunction(()=>!window.__biomaskQA.maskWorn);await loaded();await capture('spiked-tail-tete-nue');
      await page.locator('[data-qa-modular-mask]').click();
      await page.waitForFunction(()=>window.__biomaskQA.maskWorn);await loaded();await capture('spiked-tail-masque');
      await fill('offsetX',5);await page.locator('details > summary').click();await fill('rotationDeg',-4);
      await page.locator('[data-qa-facing]').click();await page.waitForFunction(()=>window.__biomaskQA.facing===-1);await loaded();
      assert.equal((await state()).fit.key,key);await capture('spiked-tail-masque-reglage-gauche');
      assert.equal(await page.locator('[data-user-variant-error]').count(),0,'A failed selected image must not be hidden by another anatomy');
    });
  }
  report.finalState=await state();
  await inspectLayers('final-state');
  assert.deepEqual(report.runtimeErrors,[],'Runtime error(s) invalidate this receipt');
  assert.deepEqual(report.failedRequests,[],'HTTP asset failures invalidate this receipt');
  assert.deepEqual(report.requestFailures,[],'Failed browser requests invalidate this receipt');
  report.passed=true;
} catch (error) {
  report.passed=false;report.failure=error.stack??String(error);throw error;
} finally {
  report.unavailableAssets=[...assetAvailability.values()].filter(row=>!row.available);
  report.coverage={referenceCaptures:report.captures.filter(item=>item.case.style==='reference').length,
    legacyCaptures:report.captures.filter(item=>item.case.style==='legacy-clan').length,legacySkipped:report.skippedCases.length};
  await writeFile(resolve(output,reportFile),JSON.stringify(report,null,2)+'\n');
  await browser?.close();
  if(server.listening)await new Promise(resolve=>server.close(resolve));
  await rm(work,{recursive:true,force:true});
  console.log(JSON.stringify({passed:report.passed,tests:report.tests.length,captures:report.captures.length,
    loadedAssets:report.assets.length,unavailableAssets:report.unavailableAssets.length,
    skippedCases:report.skippedCases.length,report:relativeOutput+'/'+reportFile}));
}
