/** Actual Isles UI + unmodified Three/WebGL2. Existing QA setters are never called. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url)),execute=promisify(execFile);
const preflight=process.argv.includes('--preflight');
const handsOnly=process.argv.includes('--hands-only');
assert.ok(!handsOnly||preflight,'Presentation-only calibration must be marked preflight');
const out=path.resolve(root,process.env.ISLES_FPS_OUTPUT??`production/fps-20261210/isles-${preflight?'preflight':'final'}`);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),sources={},assets={},assetErrors=[];
await fs.mkdir(out,{recursive:true});
const built=await build({absWorkingDir:root,entryPoints:['tests/browser/isles-fps-20261210.fixture.tsx'],bundle:true,write:false,metafile:true,
  platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outdir:'fixture',loader:{'.module.css':'local-css'},external:['/game/*'],
  define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},logLevel:'silent',
  plugins:[{name:'record-actual-input-bytes',setup(builder){builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/,namespace:'file'},async args=>{
    const bytes=await fs.readFile(args.path),file=path.relative(root,args.path);sources[file]=sha(bytes);
    return{contents:bytes,resolveDir:path.dirname(args.path),loader:args.path.endsWith('.module.css')?'local-css':args.path.endsWith('.mjs')?'js':path.extname(args.path).slice(1)};
  });}}]});
const outputs=new Map(built.outputFiles.map(file=>['/'+path.basename(file.path),file.contents]));
for(const file of ['scripts/qa-isles-fps-20261210.mjs','scripts/qa-fps-materialize-native-20261210.mjs','package.json','package-lock.json'])sources[file]=sha(await fs.readFile(path.join(root,file)));
const sourceCommit=(await execute('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'})).stdout.trim();
const report={schema:1,startedAt:new Date().toISOString(),phase:preflight?'exploratory-preflight':'targeted-ui',status:'RUNNING',sourceCommit,
  scope:'Actual IslesModeV1, native initial spawn and defaultSave loadout, unmodified Three/WebGL2 via software SwiftShader. No GameClient, campaign reward, placement, time acceleration or outcome injection.',
  command:{args:process.argv.slice(2),output:path.relative(root,out)},sourceSha256:sources,bundleSha256:Object.fromEntries([...outputs].map(([file,bytes])=>[file,sha(bytes)])),
  checks:[],captures:[],errors:[],httpErrors:[],limitations:['State witnesses and human image review are separate.','Software WebGL in a headless browser is not physical GPU performance or franchise 1:1 artwork certification.']};
if(process.argv.includes('--bundle-only')){report.status='BUNDLE_ONLY_NO_BROWSER';await fs.writeFile(path.join(out,'isles-fps.json'),JSON.stringify(report,null,2)+'\n');console.log('Bundle ready; no browser launched.');process.exit(0);}

const pending=new Map();let materialize=Promise.resolve();
async function publicBytes(urlPath){
  assert.ok(/^\/(game|audio|sprites)\/[a-zA-Z0-9._/-]+$/.test(urlPath)&&!urlPath.split('/').some(part=>part==='.'||part==='..'),'Literal native public path required');
  if(!pending.has(urlPath))pending.set(urlPath,(async()=>{
    const file='public'+urlPath,destination=path.join(root,file);let bytes;
    try{bytes=await fs.readFile(destination);}catch(error){
      if(error.code!=='ENOENT')throw error;
      // Serial restoration avoids concurrent writes to the materialization ledger.
      materialize=materialize.catch(()=>{}).then(()=>execute(process.execPath,['scripts/qa-fps-materialize-native-20261210.mjs',file],{cwd:root,maxBuffer:1024*1024}));
      await materialize;bytes=await fs.readFile(destination);
    }
    assets[file]={sha256:sha(bytes),bytes:bytes.length};return bytes;
  })());
  return pending.get(urlPath);
}
const mime={'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.glb':'model/gltf-binary','.gltf':'model/gltf+json'};
const server=createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  try{
    if(outputs.has(pathname)){res.writeHead(200,{'content-type':mime[path.extname(pathname)],'cache-control':'no-store'});res.end(outputs.get(pathname));return;}
    if(pathname==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/isles-fps-20261210.fixture.css"><div id="root"></div><script type="module" src="/isles-fps-20261210.fixture.js"></script>');return;}
    const bytes=await publicBytes(decodeURIComponent(pathname));res.writeHead(200,{'content-type':mime[path.extname(pathname)]??'application/octet-stream','cache-control':'no-store'});res.end(bytes);
  }catch(error){assetErrors.push({path:pathname,error:String(error)});res.writeHead(404);res.end('Missing verified native resource');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
let browser;
const state=page=>page.evaluate(()=>{const q=window.__islesV1;return{actor:structuredClone(q.actor()),equipment:structuredClone(q.equipment()),firstPerson:structuredClone(q.firstPerson()),seconds:q.seconds(),paused:q.paused(),vision:q.vision(),mask:q.mask(),stats:structuredClone(q.stats())};});
const check=(name,data={})=>{report.checks.push({name,status:'PASS',...data});console.log('PASS '+name);};
async function shot(page,name){const bytes=await page.screenshot();await fs.writeFile(path.join(out,name+'.png'),bytes);report.captures.push({file:name+'.png',sha256:sha(bytes),state:await state(page),scope:'Full viewport; visible parts only. A screenshot does not establish hidden attachment geometry.'});}
async function pause(page){await page.keyboard.press('Escape');await page.waitForFunction(()=>window.__islesV1?.paused());}
async function resume(page){await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await page.waitForFunction(()=>!window.__islesV1.paused());}
async function mode(page,label,expected){
  if(!(await state(page)).paused)await pause(page);
  const before=await state(page);await page.getByRole('button',{name:label,exact:true}).click();
  await page.waitForFunction(value=>document.querySelector('[data-isles-presentation]')?.getAttribute('data-isles-presentation')===value,expected);
  const after=await state(page);for(const field of ['x','y','z'])assert.equal(after.actor[field],before.actor[field]);assert.deepEqual(after.equipment.ammo,before.equipment.ammo);assert.deepEqual(after.equipment.charges,before.equipment.charges);for(const field of ['energy','stamina','medicomps','heat'])assert.equal(after.equipment[field],before.equipment[field]);
  await resume(page);return{before,after};
}
async function simulationWait(page,seconds){const from=(await state(page)).seconds;await page.waitForFunction(([start,length])=>window.__islesV1.seconds()>=start+length,[from,seconds],{timeout:30000});}
async function pressFor(page,code,seconds=.3){await page.keyboard.down(code);try{await simulationWait(page,seconds);}finally{await page.keyboard.up(code);}}
async function settleCaster(page){
  await page.waitForFunction(()=>window.__islesV1.equipment().selected===1);
  // The legacy DOM readout is intentionally inside closed details in FPS;
  // its updated text is still a valid readiness witness, not a visible panel.
  await page.getByText('Plasmacaster',{exact:true}).waitFor({state:'attached'});await page.waitForLoadState('networkidle');
  await page.waitForFunction(()=>{const view=window.__islesV1.firstPerson();return view.hands?.weaponId==='plasma-caster'&&view.assets?.length>0&&view.assets.every(asset=>asset.ready);});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
async function plasmaShot(page,name){
  const before=await state(page);await page.keyboard.press('KeyF');await page.waitForFunction(sequence=>window.__islesV1.equipment().sequence>sequence,before.equipment.sequence);
  const after=await state(page);assert.ok(after.equipment.energy<before.equipment.energy);assert.ok(after.equipment.projectiles.every(p=>p.y>=after.actor.y-.15),'No observed live projectile may continue below the native level road');
  await shot(page,name+'-actual-shot');check(name+' native plasma shot',{before:before.equipment,after:after.equipment,limit:'Actual projectile sequence and energy consumption; no kill or encounter victory claimed. A single observed state does not certify every flight frame.'});return after;
}
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browser=browser.version();
  const viewports=[{width:1100,height:760},{width:390,height:844}].filter(viewport=>!process.env.ISLES_FPS_VIEWPORT||(viewport.width===390?'portrait':'desktop')===process.env.ISLES_FPS_VIEWPORT);
  assert.ok(viewports.length>0,'An actual viewport must be selected');
  for(const viewport of viewports){
    const name=viewport.width===390?'portrait':'desktop',context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:viewport.width===390}),page=await context.newPage();page.setDefaultTimeout(30000);
    page.on('pageerror',error=>report.errors.push({case:name,error:error.message}));page.on('response',response=>{if(response.url().startsWith(origin)&&response.status()>=400)report.httpErrors.push({case:name,url:response.url(),status:response.status()});});
    try{
      await page.goto(origin);await page.locator('[data-isles-start=view]').click();
      await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.stats().drawCalls>0&&typeof window.__islesV1.firstPerson==='function',null,{timeout:240000});
      const gl=await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').evaluate(canvas=>{const context=canvas.getContext('webgl2');return context?{version:context.getParameter(context.VERSION),renderer:context.getParameter(context.RENDERER)}:null;});assert.ok(gl&&/WebGL 2/.test(gl.version));
      check(name+' actual WebGL2 native scene',{gl,stats:(await state(page)).stats});await shot(page,name+'-isometric');
      await mode(page,'FPS mobile','fps-mobile');const mobile=await state(page);await shot(page,name+'-mobile');
      if(handsOnly){await page.keyboard.press('KeyU');await settleCaster(page);await shot(page,name+'-caster-calibration');check(name+' native caster rest presentation',{limit:'Presentation only, after the actual weapon label and requested images have settled; no shot, terrain, fixed-post or complete flow claim.'});continue;}
      for(const [code,key]of [['ArrowLeft','Enter'],['ArrowRight','Space']]){
        const button=page.locator(`[data-isles-look=${code}]`);await button.focus();const before=await state(page);await pressFor(page,key,.15);const after=await state(page);assert.notEqual(after.firstPerson.yaw,before.firstPerson.yaw);assert.equal(after.actor.y,before.actor.y);assert.equal(after.actor.grounded,true);
      }
      const rightButton=page.locator('[data-isles-look=ArrowRight]'),nextButton=page.locator('[data-isles-look=ArrowUp]');await rightButton.focus();await page.keyboard.down('Space');
      try{await simulationWait(page,.15);await page.keyboard.press('Tab');assert.equal(await nextButton.evaluate(node=>document.activeElement===node),true);const released=(await state(page)).firstPerson.yaw;await simulationWait(page,.2);assert.equal((await state(page)).firstPerson.yaw,released);}finally{await page.keyboard.up('Space');}
      assert.equal(await nextButton.evaluate(node=>document.activeElement===node),true);await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();check(name+' keyboard look buttons and Tab release preserve focus');
      await pressFor(page,'ArrowDown',.25);const aimed=await state(page);assert.ok(aimed.firstPerson.pitch<mobile.firstPerson.pitch);assert.ok(aimed.firstPerson.aimPoint);assert.equal(aimed.firstPerson.targetId,null);
      const projection=await page.evaluate(()=>{const q=window.__islesV1,p=q.firstPerson().aimPoint;return q.project(p.x,p.y,p.z);});
      assert.ok(Math.abs(aimed.firstPerson.aimPoint.y-aimed.actor.y)<.15,'The downward ray must stop on the native level road, not below the terrain');
      assert.ok(Math.hypot(projection.x-aimed.firstPerson.reticle.x,projection.y-aimed.firstPerson.reticle.y)<.1,'The actual Three projection must meet the reticle');
      report.checks.push({name:name+' manual downward aim stops on native test-island ground',status:'PASS',before:mobile.firstPerson,after:aimed.firstPerson,projection,limit:'No nearby enemy is arranged in this native test island; this is not an enemy-nearby auto-snap witness.'});
      await page.keyboard.press('KeyU');await settleCaster(page);
      await plasmaShot(page,name+'-mobile');
      const start=(await state(page)).actor;await pressFor(page,'KeyW',.35);await simulationWait(page,.25);const moved=(await state(page)).actor;assert.ok(Math.hypot(moved.x-start.x,moved.z-start.z)>.1);check(name+' native mobile movement');
      await pause(page);const paused=await state(page);await page.keyboard.press('KeyF');await page.waitForTimeout(200);const still=await state(page);assert.equal(still.seconds,paused.seconds);assert.deepEqual(still.equipment.ammo,paused.equipment.ammo);await resume(page);check(name+' pause blocks simulation and fire');
      await page.waitForFunction(()=>{const a=window.__islesV1.actor();return a.grounded&&!a.swimming&&!a.climbing&&Math.hypot(a.vx,a.vz)<.1;});
      await mode(page,'Poste d’affût','fps-fixed');const post=await state(page);assert.ok(post.firstPerson.post);assert.ok(post.firstPerson.camera);await pressFor(page,'KeyW',.3);await pressFor(page,'ArrowRight',.2);const fixed=await state(page);
      assert.deepEqual(fixed.firstPerson.post,post.firstPerson.post);assert.deepEqual(fixed.firstPerson.camera,post.firstPerson.camera);for(const field of ['x','y','z'])assert.equal(fixed.actor[field],post.actor[field]);assert.notEqual(fixed.firstPerson.yaw,post.firstPerson.yaw);await shot(page,name+'-fixed-reticle');check(name+' fixed camera anchor with independent aim');
      const fixedShot=await plasmaShot(page,name+'-fixed');assert.deepEqual(fixedShot.firstPerson.camera,post.firstPerson.camera);
      await page.keyboard.press('KeyX');await page.waitForFunction(()=>window.__islesV1.vision()!=='normal');await shot(page,name+'-vision');await page.keyboard.press('KeyO');await page.waitForFunction(()=>!window.__islesV1.mask()&&window.__islesV1.vision()==='normal');await shot(page,name+'-mask-off');await page.keyboard.press('KeyO');check(name+' native mask and vision');
      if(name==='portrait'){
        const look=page.locator('[data-isles-look=ArrowLeft]'),box=await look.boundingBox();assert.ok(box);const before=(await state(page)).firstPerson.yaw,cdp=await context.newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]});await simulationWait(page,.2);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();assert.notEqual((await state(page)).firstPerson.yaw,before);check('portrait native touch-held look control',{limit:'Chromium emulated touch input, not a physical touchscreen.'});
      }
      const beforeDodge=await state(page);await page.keyboard.press('AltLeft');await page.waitForFunction(()=>window.__islesV1.firstPerson().mode==='fps-mobile');const afterDodge=await state(page);
      assert.ok(Math.hypot(afterDodge.actor.x-beforeDodge.actor.x,afterDodge.actor.z-beforeDodge.actor.z)>.025);assert.equal(afterDodge.firstPerson.post,null);check(name+' native dodge physically releases the fixed post',{before:beforeDodge.firstPerson,after:afterDodge.firstPerson});
      await mode(page,'Vue isométrique','isometric');check(name+' return to native isometric presentation');
      await pause(page);await page.getByRole('button',{name:'Retour aux Îles',exact:true}).click();await page.locator('[data-isles-hub-v1]').waitFor();await page.getByRole('button',{name:'Retour au menu',exact:true}).click();await page.locator('[data-isles-fps-fixture-exited]').waitFor();
      assert.ok(await page.evaluate(()=>localStorage.getItem(window.__fpsLatestFixture.campaignKey)===window.__fpsLatestFixture.campaignBytes));check(name+' exit and campaign bytes unchanged');
    }finally{await context.close();}
  }
  report.status='PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE';
}catch(error){report.status='FAIL';report.failure=String(error.stack??error);process.exitCode=1;console.error(report.failure);}
finally{
  await browser?.close();await new Promise(resolve=>server.close(resolve));report.assets=assets;report.assetErrors=assetErrors;report.changedInputs=[];report.changedAssets=[];
  for(const[file,hash]of Object.entries(sources))if(sha(await fs.readFile(path.join(root,file)))!==hash)report.changedInputs.push(file);
  for(const[file,entry]of Object.entries(assets))if(sha(await fs.readFile(path.join(root,file)))!==entry.sha256)report.changedAssets.push(file);
  report.technicalPass=report.status==='PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE'&&report.errors.length===0&&report.httpErrors.length===0&&assetErrors.length===0&&(preflight||(report.changedInputs.length===0&&report.changedAssets.length===0));
  report.eligibleForUiQualification=!preflight&&report.technicalPass;
  if(!report.technicalPass&&report.status==='PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE'){report.status='FAIL_TECHNICAL';process.exitCode=1;}
  report.finishedAt=new Date().toISOString();await fs.writeFile(path.join(out,'isles-fps.json'),JSON.stringify(report,null,2)+'\n');
}
assert.ok(report.checks.length>0);assert.equal(report.status,'PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE');assert.deepEqual(report.errors,[]);assert.deepEqual(report.httpErrors,[]);assert.deepEqual(assetErrors,[]);if(!preflight){assert.deepEqual(report.changedInputs,[]);assert.deepEqual(report.changedAssets,[]);}
