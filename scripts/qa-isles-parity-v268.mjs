#!/usr/bin/env node
/** Actual IslesModeV1/Three scene, native asset blobs and public input handlers. No replacement renderer. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,relative,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import sharp from 'sharp';
import {chromium} from 'playwright-core';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
import {createPinnedNativeAudioServer20261208} from './qa-native-audio-server-20261208.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,process.env.ISLES_PARITY_REPORT_DIR??'production/restoration-20261208/isles');
await mkdir(out,{recursive:true});
const native=createPinnedNativePublicServerV94({root}),audio=await createPinnedNativeAudioServer20261208({root});
const hashes={};
const sourceEvidence={name:'actual-isles-sources',setup(builder){
  builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/},async args=>{
    if(!args.path.startsWith(root)||args.path.includes('/node_modules/'))return;
    const contents=await readFile(args.path),path=relative(root,args.path).replaceAll('\\','/');
    hashes[path]=createHash('sha256').update(contents).digest('hex');
    const extension=extname(args.path),loader=args.path.endsWith('.module.css')?'local-css':extension==='.mjs'?'js':extension.slice(1);
    return{contents,loader};
  });
}};
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/isles-parity.fixture.tsx'],bundle:true,write:false,
  platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outfile:'fixture.js',loader:{'.module.css':'local-css'},external:['/game/*'],
  plugins:[sourceEvidence],define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},logLevel:'silent'});
const js=bundle.outputFiles.find(file=>file.path.endsWith('.js')),css=bundle.outputFiles.find(file=>file.path.endsWith('.css'));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Isles · intégration</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}button{cursor:pointer}</style><body><div id="root"></div><script type="module" src="/fixture.js"></script>';
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});res.end(html);return;}
  if(path==='/fixture.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(js.contents);return;}
  if(path==='/fixture.css'){res.writeHead(200,{'content-type':'text/css'});res.end(css?.contents??'');return;}
  if(await audio.serve(req,res)||await native.serve(req,res))return;
  res.writeHead(404);res.end();
});
let browser,failure;
const report={schema:1,date:'2026-12-08',checks:[],captures:[],errors:[],warnings:[],sourceHashes:hashes,bundleSha256:createHash('sha256').update(js.contents).digest('hex'),
  limitations:['Actual modular hunter is a depth-tested native CanvasTexture in the 3D world, not a new fully 3D avatar.',
    'The local hunter and admitted campaign partners use their native modular appearances; remote network players keep their pre-existing representation.',
    'Software Chromium validates behavior and rendering; it does not certify target-device performance or franchise 1:1 fidelity.',
    'Arrangement hooks only place the actor/target for deterministic combat; outcomes still require public input and production reducers.']};
const check=(name,detail={})=>{report.checks.push({name,status:'PASS',...detail});console.log('PASS '+name);};
try{
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH??'/tmp/chromium',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--in-process-gpu','--no-zygote',
      '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:900}});page.setDefaultTimeout(25000);
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text());else if(message.type()==='warning')report.warnings.push(message.text());});
  const origin='http://127.0.0.1:'+server.address().port;native.observe(page,origin);
  const pendingNative=new Map();let lastNativeEvent=Date.now();
  page.on('request',request=>{const url=new URL(request.url());if(url.origin===origin&&/^\/(audio|game)\//.test(url.pathname)){pendingNative.set(request,url.pathname);lastNativeEvent=Date.now();}});
  const finishNative=request=>{if(pendingNative.delete(request))lastNativeEvent=Date.now();};
  page.on('requestfinished',finishNative);
  page.on('requestfailed',finishNative);
  const settleNative=async()=>{
    // Audio preloads continue after the manifest; wait for their real responses, never suppress ERR_ABORTED.
    await page.waitForLoadState('networkidle',{timeout:240000});
    const deadline=Date.now()+240000;while((pendingNative.size||Date.now()-lastNativeEvent<750)&&Date.now()<deadline)await page.waitForTimeout(100);
    assert.deepEqual([...pendingNative.values()],[],'native image/model/audio responses must finish before teardown');
  };
  const quit=async()=>{await settleNative();await page.getByRole('button',{name:'Quitter',exact:true}).click();await settleNative();};
  const state=()=>page.evaluate(()=>{const q=window.__islesV1;return{actor:q.actor(),equipment:q.equipment(),leap:q.leap(),vision:q.vision(),paused:q.paused(),mask:q.mask(),seconds:q.seconds(),face:q.face(),stats:q.stats()};});
  const shot=async(name,ui=false)=>{
    const bytes=ui?await page.screenshot():Buffer.from((await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').evaluate(canvas=>canvas.toDataURL('image/png'))).split(',')[1],'base64');
    await writeFile(resolve(out,name+'.png'),bytes);report.captures.push({file:name+'.png',sha256:createHash('sha256').update(bytes).digest('hex')});return bytes;
  };
  const start=async kind=>{
    // Every live mode owns an audio service. Complete its real manifest request before testing disposal.
    const manifest=page.waitForResponse(response=>new URL(response.url()).pathname==='/audio/manifest.json',{timeout:240000});
    await page.locator(`[data-isles-start="${kind}"]`).click();
    await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady,null,{timeout:240000});
    await page.waitForFunction(()=>window.__islesV1.seconds()>.1);
    assert.equal((await state()).stats.hunterMissing,0,'native modular assets must all load');
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();
    const response=await manifest;assert.equal(response.status(),200);assert.equal(await response.finished(),null);
  };
  await page.goto(origin,{timeout:240000});await page.bringToFront();
  await start('view');
  const initial=await state();check('real native avatar loaded in Isles WebGL scene',initial.stats);
  assert.deepEqual(await page.evaluate(()=>({hound:window.__islesV1.support().hound,companions:window.__islesV1.support().companions.length})),{hound:null,companions:0});
  check('default campaign never receives unowned partners or a hound');
  const natural=await shot('01-natural');
  let thermal;
  for(const mode of ['thermal','electro','predtech','normal']){
    await page.keyboard.press('KeyX');await page.waitForFunction(mode=>window.__islesV1.vision()===mode,mode);
    const bytes=await shot('02-vision-'+mode);if(mode==='thermal')thermal=bytes;
  }
  const countBlue=async bytes=>{const{data}=await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true});let blue=0;for(let i=0;i<data.length;i+=3)if(data[i+2]>data[i]*1.8&&data[i+2]>data[i+1]*1.15)blue++;return blue;};
  const blueNormal=await countBlue(natural),blueThermal=await countBlue(thermal);
  assert.ok(blueThermal>blueNormal+10000,'cold terrain/vegetation must actually render blue');
  check('four material visions through real keyboard controls',{blueNormal,blueThermal});
  await page.keyboard.press('KeyO');await page.waitForFunction(()=>!window.__islesV1.mask());
  await page.keyboard.press('KeyX');assert.equal((await state()).vision,'normal');
  await page.keyboard.press('KeyO');await page.waitForFunction(()=>window.__islesV1.mask());
  await page.keyboard.press('KeyL');await page.waitForFunction(()=>window.__islesV1.face().maskFlashAt>0);
  check('mask removal gates spectral vision; manual eye pulse starts');
  await page.keyboard.press('Semicolon');await page.waitForFunction(()=>window.__islesV1.face().audioAge!==null);
  assert.equal((await state()).face.cue,'click');check('manual voice and facial clock share the actual audio receipt');
  await page.keyboard.press('KeyC');await page.waitForFunction(()=>window.__islesV1.actor().cloaked);
  const cloakedAt=(await state()).seconds;await page.waitForFunction(at=>window.__islesV1.seconds()>at+1,cloakedAt);
  await shot('03-camouflage');
  await page.keyboard.press('KeyC');await page.waitForFunction(()=>!window.__islesV1.actor().cloaked);check('cloak and decloak use actual scene refraction');
  const beforeLeap=await state();await page.keyboard.down('KeyB');
  await page.waitForFunction(()=>window.__islesV1.leap().phase==='aim'&&window.__islesV1.leap().charge>.7);
  await shot('04-leap-aim');await page.keyboard.up('KeyB');
  await page.waitForFunction(()=>window.__islesV1.leap().phase==='flight');const flight=await state();
  assert.equal(flight.actor.grounded,false);assert.ok(flight.equipment.stamina<beforeLeap.equipment.stamina);
  await shot('05-leap-flight');
  await page.waitForFunction(()=>window.__islesV1.actor().grounded&&window.__islesV1.leap().phase==='idle');
  const landing=await state();assert.ok(Math.hypot(landing.actor.x-beforeLeap.actor.x,landing.actor.z-beforeLeap.actor.z)>6);
  check('charged native modular leap consumes stamina and lands on real terrain',{from:beforeLeap.actor,to:landing.actor});
  await page.keyboard.down('KeyB');await page.waitForFunction(()=>window.__islesV1.leap().phase==='aim');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>window.__islesV1.paused());
  const frozen=await state();await page.waitForTimeout(300);assert.equal((await state()).seconds,frozen.seconds);assert.equal((await state()).face.audioAge,null);
  await page.keyboard.up('KeyB');await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
  await page.waitForFunction(()=>!window.__islesV1.paused());assert.equal((await state()).leap.phase,'idle');check('pause freezes simulation/audio and cancels pending leap');
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForFunction(()=>window.__islesV1.paused());
  await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();check('focus loss requires explicit resume');
  await page.getByRole('button',{name:'Mode photo',exact:true}).click();
  await page.waitForFunction(()=>window.__islesV1.paused());
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Enregistrer l’image',exact:true}).click();
  const png=await download;await png.saveAs(resolve(out,'06-photo-download.png'));
  assert.ok((await readFile(resolve(out,'06-photo-download.png'))).length>1000);
  await page.getByRole('button',{name:'Revenir à la chasse',exact:true}).click();check('photo mode captures the actual paused WebGL canvas');
  await page.setViewportSize({width:390,height:844});
  // ISLES-HUD-BIOMASK-V2: on keyboard the ability bar shows while ² (Backquote) is held.
  await page.keyboard.down('Backquote');await page.locator('[data-isles-action="KeyX"]').click();await page.waitForFunction(()=>window.__islesV1.vision()==='thermal');
  await shot('07-mobile-controls',true);await page.keyboard.up('Backquote');assert.ok(await page.getByRole('button',{name:'Déplacement ↑',exact:true}).isVisible());
  check('mobile field controls invoke the same real actions');
  await page.setViewportSize({width:1280,height:900});await quit();
  await start('reverse');
  const target=await page.evaluate(()=>{const q=window.__islesV1,m=q.match(),h=m.humans.find(h=>h.status==='active'&&h.armed);q.place(h.x,h.z-1.4);return{id:h.id,health:h.health};});
  await page.keyboard.press('KeyE');await page.waitForFunction(({id,health})=>window.__islesV1.match().humans.find(h=>h.id===id).health<health,target);
  check('equipped melee damages a real reverse-hunt opponent through honor reducer',target);
  await page.keyboard.press('KeyU');await page.keyboard.down('KeyF');await page.waitForFunction(()=>window.__islesV1.equipment().chargeSeconds>.3);
  const preShot=await state();await page.keyboard.up('KeyF');await page.waitForFunction(energy=>window.__islesV1.equipment().energy<energy,preShot.equipment.energy-2);
  assert.ok((await state()).equipment.heat>0);await shot('08-reverse-combat');check('equipped plasma shot consumes shared energy and raises heat');
  await quit();
  await start('free');
  await page.keyboard.press('Digit9');await page.waitForFunction(()=>window.__islesV1.equipment().gadgets.some(g=>g.gear==='motion-sensor'));
  await page.keyboard.press('Digit0');await page.waitForFunction(()=>window.__islesV1.equipment().gadgets.some(g=>g.gear==='audio-decoy'));
  await page.evaluate(()=>window.__islesV1.save());
  assert.ok(await page.evaluate(()=>!!localStorage.getItem('yautja.isles.profile.v1')));
  assert.equal(await page.evaluate(()=>localStorage.getItem('yautja-long-hunt.save')===window.__islesCampaignBefore),true);
  await shot('09-free-hunt');check('free-hunt gadgets and separate persistent profile preserve campaign bytes');
  await quit();
  assert.equal(await page.evaluate(()=>window.__islesV1),undefined);
  check('quitting disposes scene and transient input/audio ownership');
  await page.goto(origin+'/?owned=1',{timeout:240000});await start('free');
  await page.waitForFunction(()=>window.__islesV1.stats().nativeSupportReady===2&&window.__islesV1.stats().houndReady,null,{timeout:240000});
  assert.equal((await state()).stats.nativeSupportMissing,0,'all native partner assets must load');
  assert.deepEqual(await page.evaluate(()=>window.__islesV1.support().companions.map(m=>m.id)),['karhek','saketh']);
  await page.keyboard.press('KeyQ');await page.locator('[data-isles-support-panel]').waitFor();
  await page.getByRole('button',{name:'Tenir',exact:true}).first().click();
  await page.waitForFunction(()=>window.__islesV1.support().companions[0].order==='hold');
  assert.equal(await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').evaluate(canvas=>document.activeElement===canvas),true,'pointer order must return keyboard movement focus');
  await page.getByRole('button',{name:'Tenir',exact:true}).first().focus();await page.keyboard.press('Enter');
  assert.equal(await page.getByRole('button',{name:'Tenir',exact:true}).first().evaluate(button=>document.activeElement===button),true,'keyboard button activation preserves panel focus');
  await shot('10-owned-native-support',true);
  await page.getByRole('button',{name:'Fermer · Q',exact:true}).click();
  check('owned ship-admitted partners and hound render native assets and obey real orders');
  // Arrange only real actors on a clear authored corridor. A native enemy cadence/roll must cause the injury.
  const escortThreat=await page.evaluate(()=>{
    const q=window.__islesV1,f=q.free(),m=q.world().map,n=f.npcs.find(n=>n.role==='human'&&n.armed&&n.state!=='dead');
    if(!n)throw Error('No existing armed human for escort scenario');
    const cx=Math.floor(n.x/m.tileMeters),cz=Math.floor(n.z/m.tileMeters),dry=new Set(['grass','sand','road','savanna','jungle','mud']);let spot;
    for(let radius=0;radius<35&&!spot;radius++)for(let dz=-radius;dz<=radius&&!spot;dz++)for(let dx=-radius;dx<=radius&&!spot;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dz))!==radius)continue;const x=cx+dx,z=cz+dz;
      if(x<2||z<2||x>=m.width-2||z>=m.depth-9)continue;
      let clear=true;for(let zz=z;zz<=z+7;zz++)for(let xx=x-1;xx<=x+1;xx++){const i=zz*m.width+xx;if(m.heights[i]!==0||!dry.has(m.kinds[i]))clear=false;}
      if(clear)spot={x:(x+.5)*m.tileMeters,z:(z+.5)*m.tileMeters};
    }
    if(!spot)throw Error('No authored dry corridor near the existing opponent');
    q.place(spot.x,spot.z);q.actor().facing=0;
    Object.assign(n,{x:spot.x,z:spot.z+10,facing:Math.PI});
    const member=q.support().companions[0];Object.assign(member,{x:spot.x,y:0,z:spot.z+5,facing:0});
    Object.assign(q.support().companions[1],{x:spot.x,y:0,z:spot.z-12});
    return{enemyId:n.id,memberId:member.id,beforeHealth:member.health,medicomps:q.equipment().medicomps};
  });
  await page.keyboard.press('KeyC');await page.waitForFunction(()=>window.__islesV1.actor().cloaked);
  await page.waitForFunction(t=>window.__islesV1.support().companions.find(m=>m.id===t.memberId).health<t.beforeHealth,escortThreat,{timeout:45000});
  const wounded=await page.evaluate(id=>{const q=window.__islesV1,m=q.support().companions.find(m=>m.id===id);q.place(m.x,m.z-1,m.y);return{health:m.health,status:m.status};},escortThreat.memberId);
  await page.keyboard.press('KeyQ');await page.getByRole('button',{name:'Aider · 1 médicomp',exact:true}).first().click();
  await page.waitForFunction(({memberId,medicomps})=>window.__islesV1.equipment().medicomps===medicomps-1&&window.__islesV1.support().companions.find(m=>m.id===memberId).status==='active',escortThreat);
  const aided=await page.evaluate(id=>window.__islesV1.support().companions.find(m=>m.id===id).health,escortThreat.memberId);assert.ok(aided>wounded.health);
  await shot('13-real-partner-injury-and-aid',true);await page.getByRole('button',{name:'Fermer · Q',exact:true}).click();
  check('an existing enemy really wounds a partner; the real aid button heals and consumes one medicomp',{escortThreat,wounded,aided});
  // Place the player beside an existing living animal; no corpse, damage or prize is fabricated.
  const animal=await page.evaluate(()=>{const q=window.__islesV1,f=q.free(),a=f.npcs.find(n=>n.role==='animal'&&n.state!=='dead'&&n.type==='jaguar')??f.npcs.find(n=>n.role==='animal'&&n.state!=='dead');
    if(!a)throw Error('Real free-hunt fauna did not spawn');q.place(a.x,a.z-1.6);q.actor().facing=0;return{id:a.id,type:a.type,health:a.health};});
  await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();await page.keyboard.press('KeyN');
  await page.waitForFunction(()=>window.__islesV1.fieldView().wristcomp.journal.length>0);
  await page.keyboard.press('KeyI');await page.locator('[data-isles-field-panel]').waitFor();
  await page.getByRole('button',{name:'Marquer',exact:true}).first().click();
  await page.waitForFunction(()=>window.__islesV1.fieldView().wristcomp.pin!==null);
  const pin=await page.evaluate(()=>window.__islesV1.fieldView().wristcomp.pin);await shot('11-wristcomp-journal',true);
  await page.getByRole('button',{name:'Fermer · I',exact:true}).click();
  check('real scan records observed contacts and a stable Wristcomp pin',{pin});
  for(let blow=0;blow<12;blow++){
    const alive=await page.evaluate(id=>{const q=window.__islesV1,a=q.free().npcs.find(n=>n.id===id);if(!a||a.state==='dead')return false;q.place(a.x,a.z-1.2);q.actor().facing=0;return true;},animal.id);
    if(!alive)break;
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();await page.keyboard.press('KeyE');await page.waitForTimeout(600);
  }
  assert.equal(await page.evaluate(id=>window.__islesV1.free().npcs.find(n=>n.id===id)?.state,animal.id),'dead');
  await page.evaluate(id=>{const q=window.__islesV1,a=q.free().npcs.find(n=>n.id===id);q.place(a.x,a.z-1);},animal.id);
  await page.waitForFunction(()=>window.__islesV1.fieldView().nearest!==null);
  await page.keyboard.press('KeyI');await page.getByRole('button',{name:'Analyser',exact:true}).click();
  await page.waitForFunction(()=>window.__islesV1.fieldView().operation!==null);
  await page.waitForFunction(()=>window.__islesV1.fieldView().operation===null,null,{timeout:30000});
  const harvest=await page.evaluate(()=>window.__islesV1.fieldView().actions.find(a=>a.enabled&&a.action.startsWith('harvest-')));
  assert.ok(harvest,'the actual species and owned tool must allow an explicit secondary part');
  await page.getByRole('button',{name:harvest.label,exact:true}).click();
  await page.waitForFunction(()=>window.__islesV1.fieldView().items.length===1,null,{timeout:30000});
  const carried=await page.evaluate(()=>window.__islesV1.fieldView());assert.ok(carried.toolCondition<100);assert.ok(carried.load.massKg>0);
  await shot('12-real-anatomy-and-tool',true);
  check('a real killed animal supports analysis, one anatomical harvest, load and tool wear',{animal,part:carried.items[0]});
  await page.getByRole('button',{name:'Déposer',exact:true}).click();await page.waitForFunction(()=>window.__islesV1.fieldView().items.length===0&&window.__islesV1.fieldView().stashes.length===1);
  await page.getByRole('button',{name:'Reprendre à portée',exact:true}).click();await page.waitForFunction(()=>window.__islesV1.fieldView().items.length===1&&window.__islesV1.fieldView().stashes.length===0);
  const wear=await page.evaluate(()=>window.__islesV1.fieldView().toolCondition);assert.equal(wear,carried.toolCondition);
  const rack=await page.evaluate(()=>{const q=window.__islesV1,m=q.world().map,p=m.markers.arsenal??m.markers.repaireEntry??m.markers.spawn;return{x:(p[0][0]+.5)*m.tileMeters,z:(p[0][1]+.5)*m.tileMeters};});
  await page.getByRole('button',{name:'Fermer · I',exact:true}).click();
  // The actual rack anchor is supplied by the production map, then the real lair check gates delivery.
  await page.evaluate(at=>window.__islesV1.place(at.x,at.z),rack);
  await page.keyboard.press('KeyI');
  await page.waitForFunction(()=>window.__islesV1.fieldView().canDeliver,null,{timeout:10000});
  await page.getByRole('button',{name:'Ranger au dépôt du repaire',exact:true}).click();
  await page.waitForFunction(()=>window.__islesV1.fieldView().depot.length===1&&window.__islesV1.fieldView().items.length===0);
  await page.evaluate(()=>window.__islesV1.save());
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('yautja.isles.profile.v1')));
  assert.equal(saved.fieldcraftV268.depot.length,1);assert.equal(saved.fieldcraftV268.toolCondition,wear);
  assert.equal(await page.evaluate(()=>localStorage.getItem('yautja-long-hunt.save')===window.__islesCampaignBefore),true);
  check('drop, recovery and lair depot keep one specimen, exact wear and isolated campaign bytes');
  await page.getByRole('button',{name:'Fermer · I',exact:true}).click();await quit();
  await start('free');assert.equal(await page.evaluate(()=>window.__islesV1.fieldView().depot.length),1);assert.equal(await page.evaluate(()=>window.__islesV1.fieldView().items.length),0);
  check('delivered field depot reloads without resurrecting carried items or unfinished operations');
  await quit();
  await start('world');await page.waitForFunction(()=>window.__islesV1.archipelago()?.sites.length>0&&window.__islesV1.living()!==null);
  await page.keyboard.press('KeyX');await page.waitForFunction(()=>window.__islesV1.vision()==='thermal');
  await page.keyboard.press('KeyI');await page.locator('[data-isles-field-panel]').waitFor();
  const worldStats=await state();assert.equal(worldStats.stats.hunterMissing,0);assert.equal(worldStats.stats.nativeSupportMissing,0);
  await shot('14-archipelago-material-vision-and-terrain',true);
  check('the actual streamed archipelago opens with the shared native hunter, material vision and field panel',{stats:worldStats.stats});
  await page.getByRole('button',{name:'Fermer · I',exact:true}).click();await quit();
  assert.deepEqual(report.errors,[]);native.assertSuccessful();audio.assertSuccessful();
}catch(error){failure=String(error.stack??error);}
finally{
  await browser?.close();await new Promise(ok=>server.close(ok));
  await writeFile(resolve(out,'verification.json'),JSON.stringify({...report,status:failure?'FAIL':'PASS',failure:failure??null,native:native.evidence(),audio:audio.evidence()},null,2));
}
if(failure){console.error(failure);process.exitCode=1;}
else console.log(JSON.stringify({status:'PASS',checks:report.checks.length,report:resolve(out,'verification.json')}));
