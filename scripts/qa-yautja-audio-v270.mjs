#!/usr/bin/env node
/** Real Web Audio numerical rendering, independent of a device or WebGL scene. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,relative} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
const root=fileURLToPath(new URL('../',import.meta.url)),out=resolve(root,process.env.YAUTJA_AUDIO_REPORT_DIR??'production/continuity-20261208-v270/audio');
await mkdir(out,{recursive:true});const hashes={},sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/yautja-audio-v270.fixture.ts'],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',logLevel:'silent',
  plugins:[{name:'capture-sources',setup(b){b.onLoad({filter:/\.ts$/},async args=>{if(!args.path.startsWith(root)||args.path.includes('node_modules'))return;const bytes=await readFile(args.path);hashes[relative(root,args.path)]=sha(bytes);return{contents:bytes,loader:'ts'};});}}]});
hashes['scripts/qa-yautja-audio-v270.mjs']=sha(await readFile(fileURLToPath(import.meta.url)));
const js=bundle.outputFiles[0].contents,server=createServer((req,res)=>{res.writeHead(200,{'content-type':req.url==='/fixture.js'?'text/javascript':'text/html'});res.end(req.url==='/fixture.js'?js:'<!doctype html><meta charset="utf-8"><title>Yautja V270 audio</title><script type="module" src="/fixture.js"></script>');});
const report={schema:1,createdAt:new Date().toISOString(),scope:'Actual Chromium OfflineAudioContext rendering: spatial routing, movement, playback offsets, receipt expiry and no delayed unlock. Original provisional synthesis; not artistic fidelity or physical-speaker validation.',sourceSha256:hashes,bundleSha256:sha(js),checks:[],errors:[],artifacts:[]};let browser,failure;
const check=async(name,run)=>{try{const evidence=await run();report.checks.push({name,status:'PASS',evidence});console.log('PASS '+name);}catch(error){report.checks.push({name,status:'FAIL',error:String(error)});throw error;}};
try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--autoplay-policy=no-user-gesture-required']});report.browser=browser.version();
  const page=await browser.newPage();page.on('pageerror',error=>report.errors.push(error.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.yautjaAudioQA);
  await check('separate spatial output renders left, centre and right channels correctly',async()=>{const v=await page.evaluate(()=>window.yautjaAudioQA.spatial());assert.ok(v[0].left>.01&&v[0].right<1e-8);assert.ok(v[2].right>.01&&v[2].left<1e-8);assert.ok(Math.abs(v[1].left-v[1].right)<1e-8);assert.ok(v.every(row=>row.source==='recording'&&row.expired));return v;});
  await check('moving a live voice changes its real rendered pan and attenuation',async()=>{const v=await page.evaluate(()=>window.yautjaAudioQA.move());assert.ok(v.before[0]>.01&&v.before[1]<1e-8);assert.ok(v.after[1]>.005&&v.after[0]<1e-8);assert.ok(v.after[1]<v.before[0]);return v;});
  await check('recording resumes at the elapsed sample offset with matching audible content',async()=>{const v=await page.evaluate(()=>window.yautjaAudioQA.offset());assert.equal(v[1].initial,.25);assert.equal(v[1].variant,1);assert.equal(v[1].duration,1);assert.ok(Math.abs(v[0].aligned-v[1].aligned)<.00001);assert.ok(v.every(row=>row.expired&&row.tail<1e-8));return v;});
  await check('a refused one-shot remains silent after unlock',async()=>{const v=await page.evaluate(()=>window.yautjaAudioQA.noReplay());assert.equal(v.accepted,false);assert.equal(v.left,0);assert.equal(v.right,0);return v;});
  await check('owned original synthesis renders with offset and moving spatial bus',async()=>{const v=await page.evaluate(()=>window.yautjaAudioQA.synthesis());assert.equal(v.source,'synth');assert.equal(v.initial,.1);assert.equal(v.expired,true);assert.ok(v.left>0&&v.right>0&&v.left>v.right);const bytes=Buffer.from(v.wave,'base64');delete v.wave;const file='original-synth-spatial-growl.wav';await writeFile(resolve(out,file),bytes);report.artifacts.push({file,sha256:sha(bytes)});return v;});
  assert.deepEqual(report.errors,[]);
}catch(error){failure=error;report.failure=String(error.stack??error);}finally{report.status=failure?'FAIL':'PASS';report.finishedAt=new Date().toISOString();await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(ok=>server.close(ok));}
if(failure)throw failure;console.log(JSON.stringify({status:report.status,checks:report.checks.length,output:out}));
