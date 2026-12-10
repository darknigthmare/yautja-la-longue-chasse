// Targeted real-component browser QA. Assets come from the inspected repository.
// The fixture owns localStorage callbacks; full GameClient save rules are covered separately.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const cwd = process.cwd(), run = promisify(execFile);
const out = resolve(process.env.BIRTH_QA_OUTPUT || 'work/life-paths-v1/birth');
await mkdir(out, { recursive: true });
const artBundle = await build({stdin:{contents:`import {nurseryArtSources,nurseryContinuityArtSourcesV72} from './app/game/nurseryRendering'; import {trainingNurseryArtV214,trainingYouthArtV214} from './app/game/trainingActorArtV214'; export default [...nurseryArtSources(trainingNurseryArtV214('classic-balanced')), ...nurseryContinuityArtSourcesV72(trainingYouthArtV214('classic-balanced').actors.player)];`,resolveDir:cwd,loader:'ts'},bundle:true,format:'esm',platform:'node',write:false,logLevel:'silent'});
const sources = (await import('data:text/javascript;base64,'+Buffer.from(artBundle.outputFiles[0].text).toString('base64'))).default;
const files = new Map();
for(const src of sources){ const {stdout} = await run('git',['show',`HEAD:public${src}`],{cwd,encoding:'buffer',maxBuffer:24*1024*1024}); files.set(src,stdout); console.log('Asset ready',files.size,'/',sources.length,src); }
const built = await build({stdin:{contents:`import React from 'react'; import {createRoot} from 'react-dom/client'; import Nursery from './app/game/NurseryPrologueScreen'; import {DEFAULT_CONTROL_BINDINGS} from './app/game/systems/controlBindings'; const checkpoint = JSON.parse(localStorage.getItem('birth-qa-state')||'null'); createRoot(document.getElementById('root')).render(<Nursery originId='O1' trainingKey='classic-balanced' checkpoint={checkpoint} bindings={DEFAULT_CONTROL_BINDINGS} nextChapterReady soundEnabled={false} onCheckpoint={state=>{ if(window.__qaFailSave) return false; localStorage.setItem('birth-qa-state',JSON.stringify(state)); return true; }} onComplete={async()=>true} onExit={()=>{}}/>);`,resolveDir:cwd,loader:'tsx'},bundle:true,jsx:'automatic',minify:true,define:{'process.env.NODE_ENV':'"production"'},write:false,format:'esm',platform:'browser',loader:{'.css':'local-css'},outdir:'/tmp/birth-ui-memory',logLevel:'silent'});
const js = built.outputFiles.find(f=>f.path.endsWith('.js')).contents;
const css = built.outputFiles.find(f=>f.path.endsWith('.css')).contents;
console.log('Fixture bundle bytes:', js.length);
const server = createServer((req,res)=>{ const path = new URL(req.url,'http://localhost').pathname;
 if(path==='/app.js'){res.writeHead(200,{'content-type':'application/javascript'});res.end(js);return;}
 if(path==='/app.css'){res.writeHead(200,{'content-type':'text/css'});res.end(css);return;}
 if(files.has(path)){res.writeHead(200,{'content-type':path.endsWith('.webp')?'image/webp':'image/png'});res.end(files.get(path));return;}
 if(path==='/'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#100b09;color:#efdfc4;font-family:sans-serif}</style><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script>');return;}
 res.writeHead(404);res.end(); });
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=`http://127.0.0.1:${server.address().port}`, errors=[];
const browser=await chromium.launch({executablePath:process.env.BIRTH_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}); page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url); const canvas=page.locator('canvas');
 await page.locator('canvas[data-nursery-phase="prompt"][data-birth-origin="O1"]').waitFor();
 await canvas.focus(); await page.keyboard.press('ArrowRight',{delay:100});
 assert.equal(await page.locator('[data-birth-choice]').count(),2,'movement must not choose approach');
 await page.locator('[data-birth-choice="0"]').click();
 assert.equal(await canvas.getAttribute('data-birth-position'),'3');
 await canvas.focus(); await page.keyboard.press('ArrowLeft',{delay:100});
 await page.waitForFunction(()=>document.querySelector('canvas').dataset.birthPosition==='2');
 assert.equal(await canvas.getAttribute('data-birth-step'),'0','movement does not accomplish gestures');
 await page.evaluate(()=>window.__qaFailSave=true);
 await page.locator('[data-birth-move="left"]').click();
 assert.equal(await canvas.getAttribute('data-birth-position'),'2','failed write keeps prior position');
 await page.evaluate(()=>window.__qaFailSave=false);
 await page.locator('[data-birth-move="left"]').click();
 await page.locator('[data-birth-act]:not(:disabled)').waitFor();
 await page.locator('[data-birth-act]').click();
 await page.waitForFunction(()=>document.querySelector('canvas').dataset.birthStep==='1');
 await page.screenshot({path:resolve(out,'desktop.png'),fullPage:true});
 await page.reload();
 await page.locator('canvas[data-birth-step="1"]').waitFor();
 assert.equal(await canvas.getAttribute('data-birth-position'),'1','reload preserves first gesture and position');
 for(const target of [4,7]){
  while(Number(await canvas.getAttribute('data-birth-position'))<target){await page.locator('[data-birth-move="right"]').click(); await page.waitForTimeout(30);}
  await page.locator('[data-birth-act]').click();
 }
 await page.locator('[data-birth-continue]').waitFor();
 await page.locator('[data-birth-continue]').click();
 await page.waitForFunction(()=>!document.querySelector('[data-birth-prelude-v1]'));
 assert(await page.locator('[data-nursery-story-card]').count(),'handoff opens original prologue story');
 const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}); mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.goto(url); await mobile.locator('canvas[data-birth-origin="O1"]').waitFor();
 await mobile.locator('[data-birth-choice="1"]').tap();
 const moves=mobile.locator('[data-birth-move]');
 assert.ok((await moves.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height))).every(h=>h>=44));
 await mobile.locator('[data-birth-move="right"]').tap();
 await mobile.waitForFunction(()=>document.querySelector('canvas').dataset.birthPosition==='4');
 assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile fits horizontally');
 await mobile.screenshot({path:resolve(out,'mobile.png'),fullPage:true});
 const memoryBounds=await mobile.locator('[data-birth-memory]').evaluate(node=>({left:node.getBoundingClientRect().left,right:node.getBoundingClientRect().right,width:innerWidth,scrollWidth:node.scrollWidth,clientWidth:node.clientWidth}));
 assert.ok(memoryBounds.right<=memoryBounds.width && memoryBounds.scrollWidth<=memoryBounds.clientWidth,'birth memory text fits its mobile panel');
 assert.deepEqual(errors,[]);
 const result={desktop:{origin:'O1',body:'classic-balanced',approach:0,keyboardMovement:true,saveFailureRetainsPosition:true,reloadRetainsFirstGesture:true,threePhysicalGestures:true,originalPrologueHandoff:true},mobile:{width:390,approach:1,touchMovement:true,targets44px:true,noHorizontalOverflow:true},pageErrors:errors,scope:'Real NurseryPrologueScreen, actual repository assets; fixture checkpoint storage, campaign owner covered by unit tests. Not full GameClient new-game flow.'};
 await writeFile(resolve(out,'report.json'),JSON.stringify(result,null,2)); console.log('QA SUCCESS',JSON.stringify(result));
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
