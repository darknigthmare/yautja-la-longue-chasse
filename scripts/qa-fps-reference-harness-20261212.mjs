/** Reference-composition harness; complete foreground art and native actions are distinct. Actual hosts and a separately declared technical renderer fixture. */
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
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url)),execute=promisify(execFile);
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const gitBlob=bytes=>createHash('sha1').update(Buffer.from(`blob ${bytes.length}\0`)).update(bytes).digest('hex');
const imageAdapter='import React from "react";export default function Image({src,alt,width,height,loading,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,loading,style,className});}';
const entries={isles:'tests/browser/isles-fps-20261210.fixture.tsx',native:'tests/browser/fps-lock-native-20261210.fixture.tsx',gallery:'tests/browser/fps-reference-20261212.fixture.tsx'};

export async function openFpsReferenceHost({host,output,preflight=false}){
  assert.ok(Object.hasOwn(entries,host),'Choose an actual named host');
  const out=path.resolve(root,output),proofRoot=path.resolve(root,'production/fps-reference-20261212');
  assert.ok(out.startsWith(proofRoot+path.sep),'Follow-up evidence must stay outside the previous qualified proof directory');
  await fs.mkdir(out,{recursive:true});
  const sources={},assets={},assetErrors=[];
  const attestationPaths=['production/fps-grips-20261210/generated-assets.json','production/fps-reference-20261212/generated-assets.json'];
  const attestations=[];for(const relative of attestationPaths){try{const bytes=await fs.readFile(path.join(root,relative));attestations.push({path:relative,...JSON.parse(bytes)});sources[relative]=sha256(bytes);}catch(error){if(error.code!=='ENOENT')throw error;}}
  const generated=new Map(attestations.flatMap(manifest=>(manifest.entries??[]).map(entry=>['public'+entry.src,{...entry,manifest:manifest.path}])));
  const bundled=await build({absWorkingDir:root,entryPoints:[entries[host]],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outfile:'fps-followup.js',loader:{'.module.css':'local-css'},external:['/game/*','/sprites/*','/audio/*','/fonts/*'],
    define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},logLevel:'silent',plugins:[{name:'followup-exact-sources',setup(builder){
      if(host!=='isles'){
        builder.onResolve({filter:/^next\/image$/},()=>({path:'native-img-adapter',namespace:'qa-image'}));
        builder.onLoad({filter:/.*/,namespace:'qa-image'},()=>({contents:imageAdapter,loader:'js',resolveDir:root}));
      }
      builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/,namespace:'file'},async args=>{const bytes=await fs.readFile(args.path);sources[path.relative(root,args.path)]=sha256(bytes);return{contents:bytes,resolveDir:path.dirname(args.path),loader:args.path.endsWith('.module.css')?'local-css':args.path.endsWith('.mjs')?'js':path.extname(args.path).slice(1)};});
    }}]});
  for(const file of ['scripts/qa-fps-reference-harness-20261212.mjs','scripts/qa-fps-reference-20261212.mjs','scripts/qa-fps-reference-materialize-20261212.mjs','scripts/qa-fps-reference-contact-sheet-20261212.mjs','scripts/qa-fps-reference-run-final-20261212.mjs','package.json','package-lock.json'])sources[file]=sha256(await fs.readFile(path.join(root,file)));
  const outputs=new Map(bundled.outputFiles.map(file=>['/'+path.basename(file.path),file.contents]));
  const report={schema:1,goalSatisfied:false,blockedGoals:['These bounded reference compositions do not certify every catalogue identity or franchise1:1.'],startedAt:new Date().toISOString(),host,phase:preflight?'exploratory-preflight':'targeted-ui',status:'RUNNING',sourceCommit:(await execute('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'})).stdout.trim(),entry:entries[host],sourceSha256:sources,bundles:Object.fromEntries([...outputs].map(([file,bytes])=>[file,sha256(bytes)])),nextImageAdapterSha256:host==='isles'?null:sha256(imageAdapter),checks:[],captures:[],errors:[],httpErrors:[]};
  const pending=new Map();let queue=Promise.resolve();
  async function publicBytes(url){
    assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(url)&&!url.split('/').some(part=>part==='.'||part==='..'));
    if(!pending.has(url))pending.set(url,(async()=>{const file='public'+url;let bytes;
      try{bytes=await fs.readFile(path.join(root,file));}catch(error){if(error.code!=='ENOENT')throw error;queue=queue.catch(()=>{}).then(()=>execute(process.execPath,['scripts/qa-fps-reference-materialize-20261212.mjs',file],{cwd:root,maxBuffer:1024*1024}));await queue;bytes=await fs.readFile(path.join(root,file));}
      const dimensions=generated.has(file)?await sharp(bytes).metadata():null;
      assets[file]={sha256:sha256(bytes),gitBlob:gitBlob(bytes),bytes:bytes.length,...(dimensions?{width:dimensions.width,height:dimensions.height}:{})};return bytes;
    })());return pending.get(url);
  }
  const mime={'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2','.glb':'model/gltf-binary','.gltf':'model/gltf+json'};
  const server=createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;
    try{
      if(outputs.has(pathname)){res.writeHead(200,{'content-type':mime[path.extname(pathname)],'cache-control':'no-store'});res.end(outputs.get(pathname));return;}
      if(pathname==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style>'+(outputs.has('/fps-followup.css')?'<link rel="stylesheet" href="/fps-followup.css">':'')+'<div id="root"></div><script type="module" src="/fps-followup.js"></script>');return;}
      const bytes=await publicBytes(decodeURIComponent(pathname));res.writeHead(200,{'content-type':mime[path.extname(pathname)]??'application/octet-stream','cache-control':'no-store'});res.end(bytes);
    }catch(error){assetErrors.push({path:pathname,error:String(error)});res.writeHead(404);res.end('Missing verified native resource');}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browser=browser.version();
  const viewport=host==='gallery'?{width:1400,height:1000}:host==='isles'||process.env.FPS_REFERENCE_VIEWPORT==='portrait'?{width:390,height:844}:{width:1280,height:900};report.viewport=viewport;
  const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:viewport.width===390}),page=await context.newPage();page.setDefaultTimeout(45000);
  if(host==='native')await page.addInitScript(()=>{window.__HUNT_QA_EXPOSE__=true;});
  if(host!=='gallery')await page.addInitScript(()=>{
    const original=CanvasRenderingContext2D.prototype.drawImage,records=new Map();
    CanvasRenderingContext2D.prototype.drawImage=function(...args){
      const canvas=this.canvas,source=args[0];
      if(canvas instanceof HTMLCanvasElement&&canvas.matches('canvas.hunt-canvas,[data-isles-first-person-overlay]')&&source instanceof HTMLImageElement){
        const src=new URL(source.src,location.href).pathname,key=(canvas.matches('canvas.hunt-canvas')?'native':'isles-overlay')+':'+src;
        const previous=records.get(key),rect=args.length===9?args.slice(1,5):[0,0,source.naturalWidth,source.naturalHeight];
        const sourceRects=previous?.sourceRects??[];if(!sourceRects.some(value=>value.every((coordinate,index)=>coordinate===rect[index])))sourceRects.push(rect);
        const lastElapsed=canvas.matches('canvas.hunt-canvas')?canvas.__huntQaState?.elapsed:window.__islesV1?.seconds();
        records.set(key,{src,canvas:canvas.matches('canvas.hunt-canvas')?'native':'isles-overlay',calls:(previous?.calls??0)+1,lastAt:performance.now(),lastElapsed,width:source.naturalWidth,height:source.naturalHeight,sourceRects});
      }
      return Reflect.apply(original,this,args);
    };
    Object.assign(window,{__fpsReferenceObservedPaint:()=>structuredClone([...records.values()])});
  });
  page.on('pageerror',error=>report.errors.push(error.message));page.on('response',response=>{if(response.url().startsWith(origin)&&response.status()>=400)report.httpErrors.push({url:response.url(),status:response.status()});});
  const hunt=()=>page.locator('.hunt-screen');
  const canvas=()=>host==='isles'?page.locator('[data-isles-play-v1] > canvas[tabindex="0"]'):hunt().locator('canvas.hunt-canvas');
  const pauseDialog=()=>page.getByRole('dialog',{name:host==='isles'?'Chasse en pause':'Chasse en pause · Carte et sac',exact:true});
  async function state(){return host==='isles'?page.evaluate(()=>{const q=window.__islesV1,e=q.equipment();return{mode:q.firstPerson().mode,view:structuredClone(q.firstPerson()),paused:q.paused(),elapsed:q.seconds(),player:structuredClone(q.actor()),equipment:{selected:e.selected,energy:e.energy,stamina:e.stamina,ammo:structuredClone(e.ammo),charges:structuredClone(e.charges),medicomps:e.medicomps,healRemaining:e.healRemaining??null,chargeSeconds:e.chargeSeconds??null,sequence:e.sequence},mask:q.mask(),vision:q.vision(),observedPaint:window.__fpsReferenceObservedPaint?.()??[]};}):page.evaluate(()=>{const node=document.querySelector('.hunt-screen'),c=node?.querySelector('canvas.hunt-canvas'),g=c?.__huntQaState;if(!g)throw Error('Native QA state missing');const p=g.player;return{mode:node.getAttribute('data-hunt-first-person-v1'),view:typeof c.__huntQaFirstPerson==='function'?structuredClone(c.__huntQaFirstPerson()):null,paused:g.paused,elapsed:g.elapsed,player:{x:p.x,y:p.y,facing:p.facing,health:p.health,maxHealth:p.maxHealth,energy:p.energy,maxEnergy:p.maxEnergy,stamina:p.stamina,medicomps:p.medicomps,medicompTreatment:structuredClone(p.medicompTreatment??null),weaponChargeSeconds:p.weaponChargeSeconds,weaponCooldown:p.weaponCooldown,weaponAmmo:[...p.weaponAmmo],maskOn:p.maskOn,aiming:p.aiming},plasmaLock:structuredClone(g.plasmaLock),nextProjectileId:g.nextProjectileId,projectiles:structuredClone(g.projectiles),enemies:g.enemies.map(e=>({id:e.id,x:e.x,y:e.y,width:e.width,height:e.height,health:e.health,alive:e.alive,active:e.active})),arsenalSlots:structuredClone(g.arsenal.slots),effects:{traps:g.traps.length,sensors:g.motionSensorsV275.length},dataset:{...node.dataset},observedPaint:window.__fpsReferenceObservedPaint?.()??[]};});}
  async function start(){
    await page.goto(origin);
    if(host==='gallery'){await page.waitForFunction(()=>!!window.__fpsReferenceGallery);return;}
    if(host==='isles'){
      await page.locator('[data-isles-start=view]').click();await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.stats().drawCalls>0,null,{timeout:240000});
      const gl=await canvas().evaluate(c=>{const gl=c.getContext('webgl2');return gl?{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER)}:null;});assert.ok(gl&&/WebGL 2/.test(gl.version));report.webGL=gl;return;
    }
    await page.waitForFunction(()=>!!window.__fpsLockNativeFixture);const metadata=await page.evaluate(()=>window.__fpsLockNativeFixture);assert.deepEqual(metadata.errors,[]);report.fixture=metadata;
    await page.getByRole('button',{name:'Entrer dans l’essai natif',exact:true}).click();
    const begin=page.getByRole('button',{name:'Commencer la chasse',exact:true});await begin.waitFor({timeout:240000});await begin.click();await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed>0,null,{timeout:240000});
  }
  async function pause(){if((await state()).paused)return;if(host==='isles')await page.keyboard.press('Escape');else await hunt().getByRole('button',{name:'Mettre en pause, consulter la carte et le sac',exact:true}).click();await pauseDialog().waitFor();}
  async function resume(){await pauseDialog().getByRole('button',{name:host==='isles'?'Reprendre la chasse':'Reprendre',exact:true}).click();await pauseDialog().waitFor({state:'hidden'});}
  async function mode(value){await pause();const before=await state();if(host==='isles')await pauseDialog().getByRole('button',{name:value==='fps-fixed'?'Poste d’affût':value==='fps-mobile'?'FPS mobile':'Vue isométrique',exact:true}).click();else await pauseDialog().getByRole('radio',{name:value==='fixed'?'Poste d’affût':value==='mobile'?'Chasse subjective':'Classique',exact:true}).check();await page.waitForFunction(([h,v])=>document.querySelector(h==='isles'?'[data-isles-presentation]':'.hunt-screen')?.getAttribute(h==='isles'?'data-isles-presentation':'data-hunt-first-person-v1')===v,[host,value]);const after=await state();assert.equal(after.elapsed,before.elapsed);await resume();return{before,after};}
  async function waitSim(seconds){const from=(await state()).elapsed;await page.waitForFunction(([h,start,length])=>(h==='isles'?window.__islesV1.seconds():document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed)>=start+length,[host,from,seconds]);}
  async function capture(name){await page.waitForLoadState('networkidle');await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));if(host!=='isles')await hunt().evaluate(n=>n.scrollIntoView({block:'start'}));const framing=await canvas().evaluate(c=>{const r=c.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,backingWidth:c.width,backingHeight:c.height,viewportWidth:innerWidth,viewportHeight:innerHeight};});const before=await state(),viewportBytes=await page.screenshot(),raw=await(host==='isles'?page.locator('[data-isles-first-person-overlay]'):canvas()).evaluate(c=>c.toDataURL('image/png')),rawBytes=Buffer.from(raw.split(',')[1],'base64'),after=await state();await fs.writeFile(path.join(out,name+'-viewport.png'),viewportBytes);await fs.writeFile(path.join(out,name+(host==='isles'?'-overlay.png':'-canvas.png')),rawBytes);const record={name,viewportFile:name+'-viewport.png',viewportSha256:sha256(viewportBytes),rawFile:name+(host==='isles'?'-overlay.png':'-canvas.png'),rawSha256:sha256(rawBytes),framing,before,after,scope:host==='isles'?'Actual viewport and separate transparent hands/HUD overlay; overlay is not a world screenshot.':'Consecutive actual viewport and raw native canvas; not guaranteed to be the same animation phase.'};report.captures.push(record);return record;}
  function pass(name,evidence={}){report.checks.push({name,status:'PASS',...evidence});console.log('PASS '+name);}
  async function finish(error){
    if(error){report.failure=String(error.stack??error);await page.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});}
    await browser.close();await new Promise(resolve=>server.close(resolve));
    // Historical bytes retain Git identity. New art has a separate closed
    // attestation; an uncommitted file is never silently called a native source.
    try{
      const tree=(await execute('git',['ls-tree','-z',report.sourceCommit,'--',...Object.keys(assets)],{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024})).stdout;
      const expected=new Map(tree.split('\0').filter(Boolean).map(line=>{const match=/^(?:100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line);assert.ok(match,'A regular committed public blob is required');return[match[2],match[1]];}));
      for(const[file,asset]of Object.entries(assets)){
        asset.expectedGitBlob=expected.get(file)??null;
        if(asset.gitBlob===asset.expectedGitBlob){asset.identity='historical-git-source';continue;}
        const attestation=generated.get(file);
        if(attestation&&attestation.sha256===asset.sha256&&attestation.bytes===asset.bytes&&Number.isInteger(attestation.width)&&attestation.width>0&&attestation.width===asset.width&&Number.isInteger(attestation.height)&&attestation.height>0&&attestation.height===asset.height){asset.identity='attested-new-art';asset.attestation=attestation;}
        else{asset.identity='unattested-working-art';assetErrors.push({path:file,error:'New/replaced art lacks a matching closed SHA256/bytes/dimensions attestation'});}
      }
    }catch(validationError){assetErrors.push({path:'git-asset-validation',error:String(validationError)});}
    report.generatedArtAttestations=attestations.map(manifest=>manifest.path);report.artisticValidation='NOT_CERTIFIED_BY_AUTOMATIC_CHECKS';report.assets=assets;report.assetErrors=assetErrors;report.changedInputs=[];report.changedAssets=[];
    for(const[file,hash]of Object.entries(sources))if(sha256(await fs.readFile(path.join(root,file)))!==hash)report.changedInputs.push(file);for(const[file,value]of Object.entries(assets))if(sha256(await fs.readFile(path.join(root,file)))!==value.sha256)report.changedAssets.push(file);
    report.technicalPass=!error&&report.checks.length>0&&report.checks.every(c=>c.status==='PASS')&&report.errors.length===0&&report.httpErrors.length===0&&assetErrors.length===0&&report.changedInputs.length===0&&report.changedAssets.length===0;
    report.eligibleForUiQualification=!preflight&&host==='isles'&&report.technicalPass;
    report.eligibleForNativeMechanicsWitness=!preflight&&host==='native'&&report.technicalPass;
    report.eligibleForTechnicalCatalogueWitness=!preflight&&host==='gallery'&&report.technicalPass;
    report.status=!report.technicalPass?'FAIL':host==='gallery'?'PASS_TECHNICAL_PRESENTATIONS_NOT_GAME_ACTIONS':host==='native'?'PASS_NATIVE_TECHNICAL_INPUT_WITNESSES_VISUAL_REVIEW_SEPARATE':'PASS_SCOPED_UI_WITNESSES_VISUAL_REVIEW_SEPARATE';report.finishedAt=new Date().toISOString();await fs.writeFile(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');return report;
  }
  return{host,out,origin,page,report,start,state,canvas,hunt,pause,resume,mode,waitSim,capture,pass,finish};
}
