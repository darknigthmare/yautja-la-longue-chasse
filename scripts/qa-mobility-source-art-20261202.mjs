/** Real garage component and existing campaign writer in the native mobility harness.
 * This is not a full Homeworld journey or human art approval. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright-core';
const root=process.cwd(),bundle=path.join(root,'outputs/qa-mobility-native');
const out=path.join(root,'outputs/qa-mobility-source-art-20261202');
fs.mkdirSync(out,{recursive:true});
const manifest=JSON.parse(fs.readFileSync('app/game/systems/mobility/source-art-20261202.json','utf8'));
const report={schema:'yautja.mobility-source-browser.20261202',sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 scope:'Native garage component + real campaign writer fixture; desktop and Chromium touch. No complete Homeworld approach or human art approval.',
 sourceArtCommit:manifest.sourceCommit,checks:[],scenarios:[],errors:[],passed:false,artValidated:false,canonValidated:false};
const check=(name,value)=>{assert(value,name);report.checks.push({name,passed:true});};
let server,browser,page;
try{
 for(const art of manifest.entries.filter(entry=>entry.eligible)){
  const bytes=fs.readFileSync('public'+art.src);
  check('native source hash '+art.id,createHash('sha256').update(bytes).digest('hex')===art.sha256);
 }
 execFileSync(process.execPath,['scripts/build-mobility-browser-fixture.mjs'],{stdio:'inherit'});
 server=http.createServer((request,response)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(request.url??'/','http://localhost').pathname);}catch{response.writeHead(400);response.end();return;}
  const base=pathname.startsWith('/game/')?path.join(root,'public'):bundle;
  const file=path.resolve(base,pathname==='/'?'index.html':'.'+pathname);
  if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){response.writeHead(404);response.end();return;}
  response.writeHead(200,{'content-type':({'.js':'application/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.webp':'image/webp'})[path.extname(file)]??'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 report.browserVersion=browser.version();
 for(const device of [{id:'desktop',width:1280,height:1100,touch:false},{id:'touch-390',width:390,height:844,touch:true}]){
  const context=await browser.newContext({viewport:{width:device.width,height:device.height},hasTouch:device.touch});
  page=await context.newPage();page.on('pageerror',error=>report.errors.push({device:device.id,message:String(error)}));
  await page.goto(origin,{waitUntil:'domcontentloaded'});
  await page.locator('[data-mobility-garage]').waitFor();
  const stored=()=>page.evaluate(()=>localStorage.getItem('yautja-long-hunt.save'));
  const baseline=await stored();assert(baseline);
  const press=async locator=>device.touch?locator.tap():locator.click();
  const select=async id=>press(page.locator('[data-mobility-model="'+id+'"]'));
  const ready=async id=>{
   const preview=page.locator('[data-mobility-source-model="'+id+'"]');
   await preview.waitFor();
   await page.waitForFunction(id=>document.querySelector('[data-mobility-source-model="'+id+'"]')?.getAttribute('data-mobility-source-state')==='ready',id,{timeout:15000});
   await preview.scrollIntoViewIfNeeded();return preview;
  };
  for(const art of manifest.entries.filter(entry=>entry.eligible)){
   await select(art.id);const preview=await ready(art.id);
   const observed=await preview.locator('img').evaluate(async image=>{
    await image.decode();const box=image.getBoundingClientRect(),style=getComputedStyle(image);
    return {path:new URL(image.currentSrc).pathname,width:image.naturalWidth,height:image.naturalHeight,objectFit:style.objectFit,
     box:{x:box.x,y:box.y,width:box.width,height:box.height},viewportWidth:innerWidth};
   });
   check(device.id+' exact decoded source '+art.id,observed.path===art.src&&observed.width===art.width&&observed.height===art.height);
   check(device.id+' complete proportional frame '+art.id,observed.objectFit==='contain'&&observed.box.x>=-1&&observed.box.x+observed.box.width<=observed.viewportWidth+1);
   check(device.id+' original model selected '+art.id,await page.locator('[data-mobility-model="'+art.id+'"]').getAttribute('aria-pressed')==='true');
   check(device.id+' no campaign mutation '+art.id,await stored()===baseline);
   const record={id:device.id+':'+art.id,modelId:art.id,source:art.src,sourceBlob:art.sourceBlob,sha256:art.sha256,observed,passed:true,capture:null};
   if(!art.alreadyPublic){
    const filename=device.id+'-'+String(art.index).padStart(2,'0')+'-'+art.id+'.png',full=path.join(out,filename);
    await preview.screenshot({path:full});record.capture={path:filename,sha256:createHash('sha256').update(fs.readFileSync(full)).digest('hex'),status:'CAPTURED_UNREVIEWED_ART'};
   }
   report.scenarios.push(record);
  }
  for(const art of manifest.entries.filter(entry=>!entry.eligible)){
   await select(art.id);const preview=page.locator('[data-mobility-source-model="'+art.id+'"]');
   check(device.id+' source correction retained '+art.id,await preview.getAttribute('data-mobility-source-state')==='correction-required'&&await preview.locator('img').count()===0);
   check(device.id+' exclusion does not mutate campaign '+art.id,await stored()===baseline);
  }
  const retry=manifest.entries.find(entry=>entry.id==='thunder_fang_warbike');
  const route=origin+retry.src;
  await context.route(route,handler=>handler.abort('failed'));
  await select('blade_fighter_k93');await select(retry.id);
  const failed=page.locator('[data-mobility-source-model="'+retry.id+'"]');
  await page.waitForFunction(id=>document.querySelector('[data-mobility-source-model="'+id+'"]')?.getAttribute('data-mobility-source-state')==='failed',retry.id);
  check(device.id+' failed source stays with selected model',await failed.locator('img').count()===0&&await stored()===baseline);
  await context.unroute(route);
  await press(failed.getByRole('button',{name:'Recharger cette vue',exact:true}));
  const recovered=await ready(retry.id);
  check(device.id+' retry restores the same original source',new URL(await recovered.locator('img').getAttribute('src'),origin).pathname===retry.src&&await stored()===baseline);
  await context.close();page=null;
 }
 check('no browser exceptions',report.errors.length===0);report.passed=true;
}catch(error){report.failure=String(error);if(page)await page.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});console.error(error);}
finally{
 if(browser)await browser.close();
 if(server?.listening)await new Promise(resolve=>server.close(resolve));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,scenarios:report.scenarios.length,output:out}));
process.exitCode=report.passed?0:1;
