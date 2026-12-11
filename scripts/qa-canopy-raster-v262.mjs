/** Same-source pixel comparison and interleaved software-raster measurements. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = resolve(root, 'production/freeroam-continuation-v262/canopy-performance');
const out = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(out, { recursive: true });
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const sourcePath = 'public/game/mobility/canopy-v260/deployed.png', source = await readFile(resolve(root, sourcePath));
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {canopyWingImageV261,CANOPY_WING_RIG_V261} from './app/game/canopyWingRigV261';
import {canopyWingImageV262,canopyWingRasterScaleV262} from './app/game/canopyWingRasterV262';
const image=new Image();image.src='/source.png';
const makeCanvas=(w)=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=Math.round(w*2/3);return canvas;};
const render=(fn,owner,progress,width,canvas)=>{const g=canvas.getContext('2d',{willReadFrequently:true});g.clearRect(0,0,canvas.width,canvas.height);
 const surface=fn(owner,image,progress,width);g.drawImage(surface,0,0,canvas.width,canvas.height);return g;};
const methods={V261:(o,i,t)=>canopyWingImageV261(o,i,t),V262:canopyWingImageV262};
const difference=(a,b)=>{let changedPixels=0,maxChannelDifference=0,lostOpaquePixels=0,addedOpaquePixels=0;
 for(let i=0;i<a.length;i+=4){let changed=false;for(let c=0;c<4;c++){const d=Math.abs(a[i+c]-b[i+c]);if(d)changed=true;maxChannelDifference=Math.max(maxChannelDifference,d);}
  if(changed)changedPixels++;if(a[i+3]>128&&b[i+3]<8)lostOpaquePixels++;if(b[i+3]>128&&a[i+3]<8)addedOpaquePixels++;}
 return {changedPixels,maxChannelDifference,lostOpaquePixels,addedOpaquePixels};};
const stats=(samples)=>{const sorted=[...samples].sort((a,b)=>a-b);return {samples,median:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)],maximum:sorted.at(-1)};};
window.run=async()=>{
 await image.decode();const pixelChecks=[],endpoints=[],cold=[],measurements=[];
 for(const [name,fn]of Object.entries(methods)){const owner={},canvas=makeCanvas(768),start=performance.now();
  render(fn,owner,.5,768,canvas).getImageData(384,256,1,1);cold.push({name,ms:performance.now()-start,note:'First composition in this process, decoded source; not a loading benchmark.'});}
 for(const progress of [0,.1,.28,.5,.66,.9,.999999,1]){
  const a=makeCanvas(768),b=makeCanvas(768);const before=render(methods.V261,{},progress,768,a).getImageData(0,0,768,512).data;
  const after=render(methods.V262,{},progress,768,b).getImageData(0,0,768,512).data;
  pixelChecks.push({progress,raster:[768,512],...difference(before,after)});
 }
 for(const width of [220,440,768,1000]){
  const a=makeCanvas(width),b=makeCanvas(width),owner={};
  const sourcePixels=render(methods.V262,owner,1,width,a).getImageData(0,0,a.width,a.height).data;
  const lastPixels=render(methods.V262,owner,.999999,width,b).getImageData(0,0,b.width,b.height).data;
  endpoints.push({width,rasterWidth:1536*canopyWingRasterScaleV262(width),...difference(sourcePixels,lastPixels)});
 }
 const gallery=document.querySelector('canvas'),g=gallery.getContext('2d');gallery.width=960;gallery.height=1060;
 g.fillStyle='#18221f';g.fillRect(0,0,960,1060);g.fillStyle='#e2e5d7';g.font='600 23px sans-serif';g.fillText('Canopy · mêmes pixels source, coût de composition',24,34);
 for(const [row,progress]of [0,.5,.999999].entries())for(const [column,[name,fn]]of Object.entries(methods).entries()){
  const x=column*480+20,y=row*330+80;g.fillStyle='#24342e';g.fillRect(x,y,440,300);g.fillStyle='#e2e5d7';g.font='16px sans-serif';
  g.fillText(name+' · ouverture '+progress,x+12,y+23);g.drawImage(fn({},image,progress,440),x,y+30,440,440*2/3);
 }
 // Alternating order per frame limits systematic warm-up/order bias. Each pair
 // includes actual raster completion via readback; it is not submission time.
 for(const width of [220,440,768]){
  const owners={V261:{},V262:{}},canvases={V261:makeCanvas(width),V262:makeCanvas(width)},samples={V261:[],V262:[]};
  for(let i=0;i<120;i++){await new Promise(requestAnimationFrame);const progress=(i%47)/47;
   for(const name of i%2?['V262','V261']:['V261','V262']){const canvas=canvases[name],start=performance.now();
    render(methods[name],owners[name],progress,width,canvas).getImageData(Math.floor(width/2),Math.floor(canvas.height/2),1,1);
    if(i>=20)samples[name].push(performance.now()-start);}}
  measurements.push({displayWidth:width,displayHeight:canvases.V261.height,rasterV261:768,rasterV262:1536*canopyWingRasterScaleV262(width),V261:stats(samples.V261),V262:stats(samples.V262)});
 }
 const paused=[];
 for(const [name,fn]of Object.entries(methods)){const owner={},canvas=makeCanvas(220);render(fn,owner,.5,220,canvas).getImageData(0,0,1,1);const samples=[];
  for(let i=0;i<40;i++){const start=performance.now();render(fn,owner,.5,220,canvas).getImageData(110,73,1,1);samples.push(performance.now()-start);}paused.push({name,...stats(samples)});}
 return {sourceSize:CANOPY_WING_RIG_V261.sourceSize,pixelChecks,endpoints,cold,measurements,paused,warmupFrames:20,sampledFrames:100,includesReadback:true,
  scope:'Isolated real Canopy compositors in Chromium software rasterization; display-sized surfaces, alternating measurement order. Not full-game FPS or hardware certification.'};
};
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', metafile: true, logLevel: 'silent' });
const dependencies = Object.keys(compiled.metafile.inputs).filter(path => path !== '<stdin>');
const fingerprints = async () => Object.fromEntries(await Promise.all(dependencies.map(async path => [path, sha(await readFile(resolve(root, path)))])));
const sourceHashes = await fingerprints(), errors = [];
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#18221f}canvas{display:block}</style><canvas></canvas><script src="/qa.js"></script>'); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(compiled.outputFiles[0].text); }
  if (req.url === '/source.png') { res.setHeader('content-type', 'image/png'); return res.end(source); }
  res.writeHead(204);res.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser, report;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1000, height: 1100 }, deviceScaleFactor: 1 });
  const page = await context.newPage();page.on('pageerror', error => errors.push(String(error)));
  await page.goto('http://127.0.0.1:' + server.address().port);await page.waitForFunction(() => !!window.run);
  const result = await page.evaluate(() => window.run());
  const capture = resolve(out, 'comparison.png');await page.locator('canvas').screenshot({ path: capture });
  const finalHashes = await fingerprints();assert.deepEqual(finalHashes, sourceHashes, 'Measured sources changed during run');
  report = { status: 'pending', ...result, browserVersion: browser.version(), sourceHashes,
    image: { path: sourcePath, sha256: sha(source) }, capture: { path: capture, sha256: sha(await readFile(capture)) }, errors };
  for (const check of result.pixelChecks) assert.equal(check.maxChannelDifference, 0, 'At the same 768 raster, cached stationary pixels must be identical to V261');
  for (const check of result.endpoints) { assert.equal(check.lostOpaquePixels, 0); assert.equal(check.addedOpaquePixels, 0); }
  assert.deepEqual(errors, []);report.status='PASS';
  await writeFile(resolve(out, 'report.json'),JSON.stringify(report,null,2)+'\n');
  await writeFile(resolve(outputRoot, 'latest-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({status:report.status,attempt:out,pixelChecks:result.pixelChecks,endpoints:result.endpoints,
    measurements:result.measurements.map(m=>({displayWidth:m.displayWidth,raster:m.rasterV262,V261:{median:m.V261.median,p95:m.V261.p95},V262:{median:m.V262.median,p95:m.V262.p95}}))}));
} catch (error) {
  await writeFile(resolve(out,'failure.json'),JSON.stringify({status:'FAILED',error:String(error),report,sourceHashes,errors},null,2)+'\n');throw error;
} finally { await browser?.close();await new Promise(resolve => server.close(resolve)); }
