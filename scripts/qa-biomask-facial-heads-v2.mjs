/** Original-source facial raster inspection for the separate Young/Huntress heads.
 * BIOMASK_FACIAL_QA_RUN_ID selects a new immutable evidence folder.
 * BIOMASK_FACIAL_QA_LAUNCH_CONFIG supplies Chromium executablePath/args.
 * Assets are served only from exact HEAD blobs; no placeholders or remote fetch.
 * Existing procedural cues are retargeted to source landmarks, not new drawn frames.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const generatedAt = new Date().toISOString();
const runId = process.env.BIOMASK_FACIAL_QA_RUN_ID ?? generatedAt.replace(/[:.]/g, '-');
assert.match(runId, /^[A-Za-z0-9][A-Za-z0-9._-]*$/);
const output = resolve(root, 'production/biomask-fit-v1/facial-heads-v2', runId);
await mkdir(dirname(output), { recursive: true });
await mkdir(output); // An existing receipt is never overwritten.
const run = promisify(execFile);
const git = args => run('git', args, { cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
  encoding: 'buffer', timeout: 10000, maxBuffer: 8 * 1024 * 1024 }).then(result => result.stdout);
const digest = value => createHash('sha256').update(value).digest('hex');
const gitBlob = value => createHash('sha1').update('blob ' + value.length + '\0').update(value).digest('hex');
const report = {
  schemaVersion: 1, generatedAt, runId,
  scope: 'Actual sampleYautjaFaceV267 and composeYautjaFacialRasterV267 on the two original unmasked head sprites only.',
  contract: { families: ['young', 'huntress'], cues: ['idle', 'observe', 'click', 'growl', 'roar', 'pain', 'blink'],
    normalizedPhases: [0, .25, .5, .75, 1], rasterScale: 3,
    equipment: 'No body, armor, dreadlocks, mask, material, pigment, lens, laser or audio layer.',
    alphaMassRatio: [.85, 1.2], opaqueAreaRatioMinimum: .8, sourceVisibleAlpha: 8,
    forbiddenCanvasBorderPixels: 0, fixedCropPaddingRigPixels: 6 },
  limitations: ['These are the existing procedural facial animations retargeted to separately generated project heads, not newly drawn animation frames or a film-frame reproduction.',
    'Generated source art and manually authored landmarks are not human artistic approval.',
    'Spontaneous blinking is disabled to isolate each authored cue. The explicit blink cue is still rendered.',
    'Idle has no authored duration: its five samples are a neutral one-second observation window.',
    'Pixel checks detect missing sources, gross alpha loss and clipping, but cannot certify anatomy, expression quality or a complete gameplay/audio sequence.'],
  sources: [], assets: [], families: [], captures: [], requests: [], runtimeErrors: [], failedRequests: [], httpErrors: [], passed: false,
};
const fixture = String.raw`
import { HUNTER_HEAD_ART_V62 } from './app/game/hunterHeadArtV62';
import { sampleYautjaFaceV267, YAUTJA_FACE_CUES_V267, YAUTJA_FACE_DURATIONS_V267, deformYautjaFacePointV267 } from './app/game/facialPerformanceV267';
import { composeYautjaFacialRasterV267 } from './app/game/facialCanvasV267';
import registration from './app/game/data/hunterHeadDistinctRegistrationV1.json';
const phases=[0,.25,.5,.75,1],scale=3;
function stats(canvas){
  const g=canvas.getContext('2d',{willReadFrequently:true}),data=g.getImageData(0,0,canvas.width,canvas.height).data;
  let mass=0,visible=0,opaque=0,border=0,left=canvas.width,top=canvas.height,right=-1,bottom=-1;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const a=data[(y*canvas.width+x)*4+3];mass+=a;
    if(a>=200)opaque++;
    if(a>8){visible++;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
      if(x===0||y===0||x===canvas.width-1||y===canvas.height-1)border++;}
  }
  return {data,mass,visible,opaque,border,bounds:{left,top,right,bottom}};
}
async function hash(data){const bytes=await crypto.subtle.digest('SHA-256',data);return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('');}
function numericLeaves(value){return typeof value==='number'?[value]:value&&typeof value==='object'?Object.values(value).flatMap(numericLeaves):[];}
window.facialHeadsQA={async render(family){
  if(!['young','huntress'].includes(family))throw new Error('Unsupported head family');
  const art=HUNTER_HEAD_ART_V62[family],entry=registration[family],image=new Image();
  image.src=art.path;await image.decode();
  if(!image.complete||image.naturalWidth!==entry.width||image.naturalHeight!==entry.height)throw new Error('Original head did not decode at its registered dimensions');
  const baseline=document.createElement('canvas');baseline.width=256*scale;baseline.height=384*scale;
  const b=baseline.getContext('2d',{willReadFrequently:true});b.setTransform(scale,0,0,scale,0,0);
  b.drawImage(image,art.placement.x,art.placement.y,art.placement.width,art.placement.height);
  const neutral=stats(baseline),frames=[];
  const main=document.querySelector('main');main.replaceChildren();
  const title=document.createElement('h1');title.textContent=(family==='young'?'Jeune':'Chasseuse')+' · visage sans équipement';main.append(title);
  const subtitle=document.createElement('p');subtitle.textContent='Sept expressions existantes, cinq phases chacune · sprites originaux et repères propres à la tête';main.append(subtitle);
  const note=document.createElement('p');note.className='note';note.textContent='Déformation procédurale retargetée, pas de nouvelles images dessinées. Sans armure, dreadlocks, biomask, pigments ni effets.';main.append(note);
  const grid=document.createElement('div');grid.className='grid';main.append(grid);
  const pad=6,crop={x:(art.placement.x-pad)*scale,y:(art.placement.y-pad)*scale,
    width:(art.placement.width+2*pad)*scale,height:(art.placement.height+2*pad)*scale};
  for(const cue of YAUTJA_FACE_CUES_V267)for(const phase of phases){
    const duration=YAUTJA_FACE_DURATIONS_V267[cue]||1,now=phase*duration;
    const sample=sampleYautjaFaceV267({morph:family,cue,cueAt:0,now,maskWorn:false,reduceMotion:true});
    if(!numericLeaves(sample).every(Number.isFinite))throw new Error('Non-finite facial channels');
    let meshMaxDisplacement=0;
    for(let row=0;row<=20;row++)for(let col=0;col<=20;col++){
      const x=col/20,y=row/20,p=deformYautjaFacePointV267(x,y,sample);
      if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw new Error('Non-finite facial mesh');
      meshMaxDisplacement=Math.max(meshMaxDisplacement,Math.hypot(p.x-x,p.y-y));
    }
    const composed=composeYautjaFacialRasterV267(image,art.placement,sample,false,scale);
    // The production renderer uses its unchanged source when no channel needs a deformation.
    const output=composed??baseline,measurement=stats(output);
    let changedPixels=0;
    for(let i=0;i<measurement.data.length;i+=4)if(measurement.data[i]!==neutral.data[i]||measurement.data[i+1]!==neutral.data[i+1]
      ||measurement.data[i+2]!==neutral.data[i+2]||measurement.data[i+3]!==neutral.data[i+3])changedPixels++;
    const bounds=measurement.bounds;
    const cropMargin=Math.min(bounds.left-crop.x,bounds.top-crop.y,crop.x+crop.width-1-bounds.right,crop.y+crop.height-1-bounds.bottom);
    const frame={cue,phase,seconds:now,authoredDuration:YAUTJA_FACE_DURATIONS_V267[cue],sample,
      rendered:composed?'procedural-raster':'unchanged-original-source',rasterSize:[output.width,output.height],
      rgbaSha256:await hash(measurement.data),alphaMass:measurement.mass,alphaMassRatio:measurement.mass/neutral.mass,
      visiblePixels:measurement.visible,opaquePixels:measurement.opaque,opaqueAreaRatio:measurement.opaque/neutral.opaque,
      borderPixels:measurement.border,bounds,cropMargin,changedPixels,meshMaxDisplacement};
    frames.push(frame);
    const figure=document.createElement('figure'),caption=document.createElement('figcaption');caption.textContent=cue+' · '+Math.round(phase*100)+' %';figure.append(caption);
    const tile=document.createElement('canvas');tile.width=360;tile.height=360;tile.dataset.facialCue=cue;tile.dataset.facialPhase=String(phase);
    const t=tile.getContext('2d');t.drawImage(output,crop.x,crop.y,crop.width,crop.height,0,0,tile.width,tile.height);figure.append(tile);
    const details=document.createElement('small');details.textContent='Bouche '+sample.jawOpen.toFixed(2)+' · paupière '+sample.leftBlink.toFixed(2);figure.append(details);grid.append(figure);
  }
  const footer=document.createElement('footer');footer.textContent='Raccord et qualité artistique à relire visuellement. Les limites alpha contrôlent seulement une perte grossière de pixels ou un recadrage.';main.append(footer);
  return {family,source:art.path,sourceDimensions:[image.naturalWidth,image.naturalHeight],placement:art.placement,registrationSha256:entry.sha256,
    baseline:{rgbaSha256:await hash(neutral.data),alphaMass:neutral.mass,visiblePixels:neutral.visible,opaquePixels:neutral.opaque,borderPixels:neutral.border,bounds:neutral.bounds},
    crop,frames};
}};
`;
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">'
  + '<title>Visages Jeune et Chasseuse · expressions</title><style>*{box-sizing:border-box}body{margin:0;background:#081713;color:#e5eee7;font:14px/1.45 system-ui}'
  + 'main{width:1110px;padding:20px}h1{font-size:25px;margin:0 0 6px}p{margin:4px 0;color:#bed3c5}.note,footer{font-size:12px;color:#a6c4b1}'
  + '.grid{display:grid;grid-template-columns:repeat(5,206px);gap:10px;margin-top:16px}figure{margin:0;background:#172b21;border:1px solid #33543f}'
  + 'figcaption{padding:5px 8px;color:#dcecd8;font-size:13px;font-weight:600}canvas{display:block;width:204px;height:204px}small{display:block;padding:4px 7px;font-size:10px;color:#abcbb4}footer{margin-top:14px}</style>'
  + '<main></main><script src="/fixture.js"></script></html>';
let browser, server;
const assets = new Map();
try {
  report.sourceCommit = (await git(['rev-parse', 'HEAD'])).toString().trim();
  const registration = JSON.parse(await readFile(resolve(root, 'app/game/data/hunterHeadDistinctRegistrationV1.json'), 'utf8'));
  for (const family of report.contract.families) {
    const path = registration[family].source, file = 'public' + path;
    const sha = (await git(['rev-parse', 'HEAD:' + file])).toString().trim();
    const bytes = await git(['cat-file', 'blob', sha]);
    assert.equal(gitBlob(bytes), sha); assert.equal(digest(bytes), registration[family].sha256,
      'Landmarks do not belong to the exact HEAD source: ' + family);
    assets.set(path, bytes); report.assets.push({ family, path, gitBlob: sha, bytes: bytes.length, sha256: digest(bytes) });
  }
  const bundle = await build({ stdin: { contents: fixture, resolveDir: root, loader: 'ts' },
    bundle: true, platform: 'browser', format: 'iife', write: false, metafile: true, minify: true, logLevel: 'silent' });
  const js = bundle.outputFiles[0].contents;
  report.fixtureSha256 = digest(fixture); report.bundleSha256 = digest(js);
  const inputPaths = [...new Set([relative(root, fileURLToPath(import.meta.url)), 'package-lock.json',
    ...Object.keys(bundle.metafile.inputs).filter(path => path.startsWith('app/')).map(path => path.replace(/ with \{[^}]*\}$/, ''))])].sort();
  for (const path of inputPaths) report.sources.push({ path, sha256: digest(await readFile(resolve(root, path))) });
  server = createServer((req, res) => {
    const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname;
    report.requests.push(path);
    if (path === '/') { res.setHeader('content-type', 'text/html;charset=utf-8'); res.end(html); }
    else if (path === '/fixture.js') { res.setHeader('content-type', 'text/javascript'); res.end(js); }
    else if (assets.has(path)) { res.setHeader('content-type', 'image/png'); res.end(assets.get(path)); }
    else { res.writeHead(404); res.end(path); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  let launch = { executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] };
  if (process.env.BIOMASK_FACIAL_QA_LAUNCH_CONFIG) {
    const raw = await readFile(process.env.BIOMASK_FACIAL_QA_LAUNCH_CONFIG), config = JSON.parse(raw);
    assert.equal(typeof config.executablePath, 'string'); assert.ok(Array.isArray(config.args) && config.args.every(value => typeof value === 'string'));
    launch = { executablePath: config.executablePath, args: config.args }; report.launchConfigSha256 = digest(raw);
  }
  report.launch = launch; browser = await chromium.launch({ ...launch, headless: true }); report.browser = browser.version();
  for (const family of report.contract.families) {
    const context = await browser.newContext({ viewport: { width: 1140, height: 1900 }, deviceScaleFactor: 1,
      locale: 'fr-FR', reducedMotion: 'reduce', serviceWorkers: 'block' });
    try {
      const page = await context.newPage();
      page.on('pageerror', error => report.runtimeErrors.push(error.message));
      page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
      page.on('response', response => { if (response.status() >= 400) report.httpErrors.push({ url: response.url(), status: response.status() }); });
      await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => !!window.facialHeadsQA);
      const evidence = await page.evaluate(family => window.facialHeadsQA.render(family), family);
      report.families.push(evidence);
      assert.equal(evidence.source, registration[family].source); assert.deepEqual(evidence.sourceDimensions, [registration[family].width, registration[family].height]);
      assert.equal(evidence.frames.length, 35); assert.ok(evidence.baseline.visiblePixels > 1000 && evidence.baseline.opaquePixels > 500);
      assert.equal(evidence.baseline.borderPixels, 0, family + ' source clips the rig canvas');
      for (const frame of evidence.frames) {
        assert.deepEqual(frame.rasterSize, [768, 1152]);
        assert.ok(Number.isFinite(frame.alphaMassRatio) && frame.alphaMassRatio >= .85 && frame.alphaMassRatio <= 1.2,
          family + '/' + frame.cue + '/' + frame.phase + ' alpha mass escaped the conservative envelope');
        assert.ok(frame.opaqueAreaRatio >= .8, family + '/' + frame.cue + ' lost substantial opaque artwork');
        assert.equal(frame.borderPixels, 0, family + '/' + frame.cue + ' clips a rig border');
        assert.ok(frame.cropMargin >= 0, family + '/' + frame.cue + ' clips its fixed sheet crop');
        assert.ok(Number.isFinite(frame.meshMaxDisplacement) && frame.meshMaxDisplacement < .15, 'Non-finite or excessive facial deformation');
      }
      for (const cue of report.contract.cues.filter(cue => cue !== 'idle'))
        assert.ok(evidence.frames.some(frame => frame.cue === cue && frame.rendered === 'procedural-raster' && frame.changedPixels > 5), family + '/' + cue + ' never visibly uses its registered deformation');
      const file = family + '-facial-cues.jpg', bytes = await page.locator('main').screenshot({ path: resolve(output, file), type: 'jpeg', quality: 92, animations: 'disabled' });
      report.captures.push({ file, sha256: digest(bytes), bytes: bytes.length, family, source: evidence.source,
        composition: '35 real production-rendered head canvases; fixed crop with six rig pixels padding, uniform presentation size, no source image edits.',
        qualification: 'technical-render-review-only', anatomyOnly: true });
      console.log('ok: ' + family + ' · 35 original-source facial samples');
    } finally { await context.close(); }
  }
  assert.deepEqual(report.runtimeErrors, []); assert.deepEqual(report.failedRequests, []); assert.deepEqual(report.httpErrors, []);
  assert.equal(report.assets.length, 2); assert.equal(report.captures.length, 2);
  report.passed = true;
} catch (error) {
  report.failure = error.stack ?? String(error); throw error;
} finally {
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser?.close();
  if (server?.listening) await new Promise(done => server.close(done));
  console.log(JSON.stringify({ passed: report.passed, families: report.families.length,
    samples: report.families.reduce((n, family) => n + family.frames.length, 0), captures: report.captures.length, report: relative(root, resolve(output, 'report.json')) }));
}
