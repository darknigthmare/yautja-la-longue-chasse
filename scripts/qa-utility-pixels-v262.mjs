/** Small native-pixel fixture: no world, character palettes or unrelated image packs. */
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(await readFile(resolve(root, 'app/game/data/homeworldUtilityFootplatesV262.json'), 'utf8'));
const only = process.argv.find(arg => arg.startsWith('--model='))?.slice(8);
const models = config.profiles.filter(r => !only || r.id === only);
const out = resolve(root, 'production/freeroam-continuation-v262/utilities/pixels', new Date().toISOString().replaceAll(':', '-'));
await mkdir(out, { recursive: true });
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {traversalUtilityFootplatesV262,utilityFootplatePoseV262,drawUtilityFootplateBaseV262,drawUtilityFootplatePassV262,UTILITY_ACTUATOR_V262} from './app/game/homeworldUtilityFootplatesV262';
window.proof=async(model)=>{
 const rig=traversalUtilityFootplatesV262(model,'vehicle'),image=async src=>{const i=new Image();i.src=src;await i.decode();return i;};
 const [master,floor,kit]=await Promise.all([image(rig.source),image(rig.floor),image(UTILITY_ACTUATOR_V262.src)]);
 const create=()=>{const c=document.createElement('canvas');c.width=1536;c.height=1024;return c;};
 const geometry={width:1536,height:1024,zoom:1,flip:1,facing:-1,origin:{x:768,y:1024},rotation:0,point:p=>({x:p.x*1536,y:p.y*1024})};
 const rest=Object.fromEntries(rig.plates.map(p=>[p.contact,{x:p.sourceContact[0],y:p.sourceContact[1]}]));
 const target=Object.fromEntries(rig.plates.map((p,i)=>[p.contact,{x:p.sourceContact[0]+(i?77:30),y:p.sourceContact[1]-(i?30:20)}]));
 const draw=(c,contacts,src=master,f=floor,a=kit)=>{const pose=utilityFootplatePoseV262(rig,geometry,contacts),g=c.getContext('2d');drawUtilityFootplateBaseV262(g,src,f,pose);for(const pass of ['far','far-rim','near','near-rim'])drawUtilityFootplatePassV262(g,src,a,pose,pass);};
 const a=create(),b=create(),c=create();a.getContext('2d').drawImage(master,0,0);draw(b,rest);draw(c,target);
 const bytes=x=>x.getContext('2d').getImageData(0,0,1536,1024).data;
 const [aa,bb,cc]=[bytes(a),bytes(b),bytes(c)];let restDifferent=0,opaqueLost=0,changed=0;
 for(let n=0;n<aa.length;n+=4){if(aa[n]!==bb[n]||aa[n+1]!==bb[n+1]||aa[n+2]!==bb[n+2]||aa[n+3]!==bb[n+3])restDifferent++;if(aa[n+3]>200&&cc[n+3]<200)opaqueLost++;if(aa[n]!==cc[n]||aa[n+1]!==cc[n+1]||aa[n+2]!==cc[n+2]||aa[n+3]!==cc[n+3])changed++;}
 const synthetic=create(),sg=synthetic.getContext('2d'),clean=create(),blank=create();sg.fillStyle='#008000';sg.fillRect(0,0,1536,1024);clean.getContext('2d').fillStyle='#0000ff';clean.getContext('2d').fillRect(0,0,1536,1024);
 for(const [index,p]of rig.plates.entries()){sg.fillStyle=index?'#ffff00':'#ff0000';sg.beginPath();p.surface.forEach(([x,y],i)=>i?sg.lineTo(x,y):sg.moveTo(x,y));sg.closePath();sg.fill();}
 const forced=Object.fromEntries(rig.plates.map((p,i)=>[p.contact,{x:p.sourceContact[0]+(i?180:0),y:p.sourceContact[1]-150}]));
 const owner=create();draw(owner,forced,synthetic,clean,blank);
 const at=p=>[...owner.getContext('2d').getImageData(p.x,p.y,1,1).data];
 c.id='moving';document.body.append(c);
 const d=create();d.width=1200;d.height=600;const dg=d.getContext('2d');dg.fillStyle='#24342e';dg.fillRect(0,0,1200,600);
 const points=rig.plates.flatMap(p=>p.surface),left=Math.min(...points.map(p=>p[0]))-30,top=Math.min(...points.map(p=>p[1]))-70;
 dg.imageSmoothingEnabled=false;dg.drawImage(c,left,top,300,150,0,0,1200,600);d.id='detail';document.body.append(d);
 return{model,restDifferent,opaqueLost,changed,oldSurfacePixels:rig.plates.map(p=>at({x:p.sourceContact[0],y:p.sourceContact[1]})),newSurfacePixels:rig.plates.map(p=>at(forced[p.contact]))};
};
` }, bundle: true, write: false, platform: 'browser', format: 'iife', logLevel: 'silent' });
stop();
const sourceHashes = {};
for (const path of ['app/game/homeworldUtilityFootplatesV262.ts', 'app/game/data/homeworldUtilityFootplatesV262.json'])
  sourceHashes[path] = createHash('sha256').update(await readFile(resolve(root, path))).digest('hex');
const files = new Map();
for (const path of [...new Set([config.actuator.src, ...models.flatMap(r => [r.source, r.floor])])]) files.set(path, await readFile(resolve(root, 'public' + path)));
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<style>body{margin:0;background:#24342e}canvas{display:block}</style><script src="/qa.js"></script>'); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(compiled.outputFiles[0].text); }
  const file = files.get(req.url); if (file) { res.setHeader('content-type', 'image/png'); return res.end(file); }
  res.writeHead(404);res.end();
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const results = [], captures = [];let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--disable-gpu','--js-flags=--max-old-space-size=128'] });
  const context = await browser.newContext({ viewport: { width: 1536, height: 1100 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  for (const rig of models) {
    await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'load' });
    const result = await page.evaluate(id => window.proof(id), rig.id); results.push(result);
    for (const name of ['moving','detail']) { const path = resolve(out, rig.id + '-' + name + '.png'); await page.locator('#' + name).screenshot({ path }); captures.push(path); }
    assert.equal(result.restDifferent, 0); assert.equal(result.opaqueLost, 0);
    assert.deepEqual(result.oldSurfacePixels, [[0,0,255,255],[0,0,255,255]]);
    assert.deepEqual(result.newSurfacePixels, [[255,0,0,255],[255,255,0,255]]);
  }
  const report = { status: 'passed', results, captures, sourceHashes, scope: 'Native surface pixels and mechanical parts only; no character anatomy or gameplay claim.' };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2));console.log(JSON.stringify(report, null, 2));
} catch (error) {
  await writeFile(resolve(out, 'failure.json'), JSON.stringify({ status: 'failed', error: String(error), results, captures, sourceHashes }, null, 2));throw error;
} finally { await browser?.close(); await new Promise(r => server.close(r)); }
