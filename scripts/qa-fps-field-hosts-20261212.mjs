/** Real host inputs and canvas captures. Run without arguments for a temporary
 * preflight. Pass --save only for the first final run, on frozen sources.
 * No patches, setters or mocked frames are injected into the simulation.
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile,mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir='production/fps-field-20261212';
const script='scripts/qa-fps-field-hosts-20261212.mjs';
const save=process.argv.includes('--save');
const baseline='f8f9f64e534a2c87f97cf7a6aa39db0001e721fe';
const hostEntries={
  profile:'tests/browser/fps-field-20261212.fixture.tsx',
};
const read=file=>readFile(path.join(root,file));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const gitBytes=(...args)=>execFileSync('git',['-c','gc.auto=0',...args],{cwd:root,maxBuffer:40*1024*1024,timeout:60000});
const git=(...args)=>gitBytes(...args).toString();
const sparseAssets=new Map();
async function readAsset(file){
  try{return await read(file);}catch(error){
    if(error.code!=='ENOENT'||generated.has(file))throw error;
    // A partial checkout may lack a historical outfit file. Read only the
    // exact pinned Git blob, without hydrating or changing previous proofs.
    if(!sparseAssets.has(file)){
      const bytes=gitBytes('show',baseline+':'+file);
      sparseAssets.set(file,bytes);
    }
    return sparseAssets.get(file);
  }
}
const out=await mkdtemp(path.join(tmpdir(),'fps-field-hosts-'));
console.log('Output',out);
const sourceSha256={},assets={},bundles={},captures=[],checks=[],errors=[];
const report={schema:1,baseline,commit:git('rev-parse','HEAD').trim(),startedAt:new Date().toISOString(),
  scope:'Real HuntCanvas and IslesModeV1, native controls. Original scene plus independently normalized profiles equipped through the production reducer. No campaign progression, entitlement or release claim.',
  hostEntries,sourceSha256,assets,bundles,captures,checks,errors,passed:false,save};
const record=(label,data={})=>{checks.push({label,...data});console.log('PASS',label);};
const manifest=dir+'/generated-assets.json';
const terrainManifest='production/fps-materials-20261212/terrain.json';
for(const file of [script,manifest,terrainManifest,'package.json','package-lock.json'])sourceSha256[file]=sha(await read(file));
const generated=new Map(JSON.parse(await read(manifest)).entries.map(entry=>['public'+entry.src,entry]));
const terrain=JSON.parse(await read(terrainManifest));
assert.equal(terrain.src,'/game/assets/fps/terrain-v1/surface.png');
generated.set('public'+terrain.src,terrain);
const origin='http://127.0.0.1:9328';
const imageAdapter='import React from "react";export default function Image({src,alt,width,height,loading,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,loading,style,className});}';
const mime={'.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2'};
async function bundle(){
  const result=await build({absWorkingDir:root,entryPoints:[hostEntries.profile],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',
    jsx:'automatic',outfile:'host.js',external:['/game/*','/sprites/*','/audio/*','/fonts/*'],logLevel:'silent',
    define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},
    plugins:[{name:'fps-host-evidence',setup(builder){
      builder.onResolve({filter:/^next\/image$/},()=>({path:'native-img-adapter',namespace:'qa-image'}));
      builder.onLoad({filter:/.*/,namespace:'qa-image'},()=>({contents:imageAdapter,resolveDir:root,loader:'js'}));
      builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/,namespace:'file'},async ({path:file})=>{
        const bytes=await readFile(file),relative=path.relative(root,file),hash=sha(bytes);
        if(sourceSha256[relative])assert.equal(hash,sourceSha256[relative],relative);
        sourceSha256[relative]=hash;
        return {contents:bytes,resolveDir:path.dirname(file),loader:file.endsWith('.module.css')?'local-css':file.endsWith('.mjs')?'js':path.extname(file).slice(1)};
      });
    }}]});
  const files=new Map(result.outputFiles.map(f=>['/'+path.basename(f.path),f.contents]));
  bundles.profile=Object.fromEntries([...files].map(([name,value])=>[name,sha(value)]));
  return files;
}
async function routePage(page,files){
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url()),resource=decodeURIComponent(url.pathname);
    try{
      assert.equal(url.origin,origin);
      const send=(contentType,body)=>route.fulfill({contentType,body});
      if(resource==='/')return send('text/html;charset=utf-8','<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style>'+(files.has('/host.css')?'<link rel="stylesheet" href="/host.css">':'')+'<div id="root"></div><script type="module" src="/host.js"></script>');
      if(files.has(resource))return send(resource.endsWith('.js')?'text/javascript':'text/css',Buffer.from(files.get(resource)));
      assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(resource)&&!resource.split('/').includes('..'),resource);
      const file='public'+resource,bytes=await readAsset(file);
      const hash=sha(bytes);if(assets[file])assert.equal(assets[file].sha256,hash,file);
      assets[file]={sha256:hash,bytes:bytes.length,blob:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),from:sparseAssets.has(file)?'git-blob':'checkout'};
      return send(mime[path.extname(resource)]??'application/octet-stream',bytes);
    }catch(error){errors.push({resource,error:String(error)});console.error(resource,String(error));await route.abort();}
  });
  page.on('pageerror',e=>{errors.push({error:e.message});console.error(e.message);});
  await page.addInitScript(terrainSrc=>{
    window.__HUNT_QA_EXPOSE__=true;
    const terrainCaches=new WeakSet();
    const pattern=CanvasRenderingContext2D.prototype.createPattern;
    CanvasRenderingContext2D.prototype.createPattern=function(...args){
      const result=Reflect.apply(pattern,this,args),source=args[0];
      if(result&&source instanceof HTMLImageElement&&new URL(source.src,location.href).pathname===terrainSrc){
        terrainCaches.add(this.canvas);
        window.__fpsTerrain={src:terrainSrc,width:source.naturalWidth,height:source.naturalHeight,repeat:args[1],painted:false};
      }
      return result;
    };
    const original=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(...args){
      const result=Reflect.apply(original,this,args),c=this.canvas,source=args[0];
      if(terrainCaches.has(source)){
        terrainCaches.add(c);
        if(c.matches?.('canvas.hunt-canvas')){
          window.__fpsTerrain.painted=true;
          window.__fpsTerrain.elapsed=c.__huntQaState?.elapsed;
        }
      }
      if(c instanceof HTMLCanvasElement&&c.matches('canvas.hunt-canvas,[data-isles-first-person-overlay]')&&source instanceof HTMLImageElement){
        const src=new URL(source.src,location.href).pathname;
        if(/^\/game\/assets\/fps\/(field-v3|reference-v1)\//.test(src)){
          window.__fpsPaint={src,elapsed:c.__huntQaState?.elapsed??window.__islesV1?.seconds(),
            crop:args.length===9?args.slice(1,5):[0,0,source.naturalWidth,source.naturalHeight],matrix:Array.from(this.getTransform().toFloat64Array())};
        }
      }
      return result;
    };
    window.__fpsView=()=>{
      const c=document.querySelector('canvas.hunt-canvas'),g=c?.__huntQaState,isles=window.__islesV1;
      const view=c?c.__huntQaFirstPerson():isles.firstPerson(),fg=(view?.grips??view?.hands?.grips)?.foreground;
      const equipment=isles?.equipment(),elapsed=g?.elapsed??isles?.seconds();
      return {elapsed,paused:g?.paused??isles?.paused(),mode:c?document.querySelector('.hunt-screen').getAttribute('data-hunt-first-person-v1'):view.mode,
        player:{hp:view?.hudFrame?.health,maxHp:view?.hudFrame?.maxHealth,energy:view?.hudFrame?.energy,ammo:view?.hudFrame?.ammo,stock:g?.player.medicomps??equipment?.medicomps},
        sequence:g?.nextProjectileId??equipment?.sequence,active:view?.activeItem,charge:view?.hudFrame?.charge,rail:view?.hudChargeBar,
        model:fg?.sourceVisualIds,foreground:fg?.src,framing:fg?.framingStatus,
        bladeExtension:g?.player.bladeExtension,gauntletOpen:g?.player.gauntletOpen,scanPulse:g?.scanPulse,
        guard:(g?.player??equipment)?.weaponMechanics?.shieldRemainingSeconds??0,
        melee:(g?.player??equipment)?.melee?.phase,
        fired:view?.firedReceipt,held:view?.hands?.held,gearMessage:equipment?.message,
        terrain:window.__fpsTerrain?{...window.__fpsTerrain}:null,
        visible:fg?.src&&window.__fpsPaint?.src===fg.src&&window.__fpsPaint.elapsed===elapsed,paint:window.__fpsPaint};
    };
  },terrain.src);
}
async function run(browser,files,host,profile,mode,portrait=false){
  const isles=host==='isles',label=host+'-'+profile;

  const context=await browser.newContext({viewport:portrait?{width:390,height:844}:{width:1280,height:900},hasTouch:portrait,deviceScaleFactor:1});
  const page=await context.newPage();page.setDefaultTimeout(30000);
  const canvas=isles?page.locator('[data-isles-play-v1] > canvas[tabindex="0"]'):page.locator('canvas.hunt-canvas').first();
  const view=()=>page.evaluate(()=>window.__fpsView());
  const dialog=page.getByRole('dialog',{name:isles?'Chasse en pause':'Chasse en pause · Carte et sac',exact:true});
  async function changeMode(mode){
    if(isles)await page.keyboard.press('Escape');
    else await page.getByRole('button',{name:'Mettre en pause, consulter la carte et le sac',exact:true}).click();
    await dialog.waitFor();
    const before=await view();
    if(isles)await dialog.getByRole('button',{name:mode==='fixed'?'Poste d’affût':'FPS mobile',exact:true}).click();
    else await dialog.getByRole('radio',{name:mode==='fixed'?'Poste d’affût':'Chasse subjective',exact:true}).check();
    await page.waitForFunction(([isles,mode])=>document.querySelector(isles?'[data-isles-presentation]':'.hunt-screen')?.getAttribute(isles?'data-isles-presentation':'data-hunt-first-person-v1')===mode,[isles,isles?'fps-'+mode:mode]);
    assert.equal((await view()).elapsed,before.elapsed);
    await dialog.getByRole('button',{name:isles?'Reprendre la chasse':'Reprendre',exact:true}).click();
    await dialog.waitFor({state:'hidden'});await canvas.focus();
  }
  function verifyPose(s,suffix){
    assert.ok(!s.paused&&s.visible);assert.equal(s.framing,'ready');
    assert.equal(s.mode,isles?'fps-'+mode:mode);
    assert.ok(s.foreground.endsWith('-'+suffix+'.png'));
    assert.equal(s.paint.elapsed,s.elapsed);assert.deepEqual(s.paint.crop,[0,0,1024,1536]);
    if(!isles)assert.equal(s.terrain?.elapsed,s.elapsed);
    if(suffix!=='wristblades')assert.ok(generated.has('public'+s.foreground),s.foreground);
  }
  async function pose(suffix){
    await page.waitForFunction(suffix=>{
      const s=window.__fpsView();return !s.paused&&s.visible&&s.foreground.endsWith('-'+suffix+'.png');
    },suffix,{timeout:30000});
    const s=await view();verifyPose(s,suffix);return s;
  }
  async function saveImage(suffix,bytes,sample,afterElapsed,scope){
    const file=label+'-'+mode+'-'+suffix+'.png';
    await writeFile(path.join(out,file),bytes);
    captures.push({file,sha256:sha(bytes),viewport:page.viewportSize(),scope,sample,afterElapsed});
    record(label+' '+mode+' '+suffix,{file});
  }
  async function capture(suffix){
    if(!isles)await page.locator('[data-hunt-fps-announcement]').waitFor({state:'detached',timeout:90000});
    const s=await pose(suffix),bytes=await page.screenshot(),after=await pose(suffix);
    assert.equal(s.foreground,after.foreground);
    await saveImage(suffix,bytes,s,after.elapsed,'Full browser viewport');
    return after;
  }
  async function transient(suffix,act){
    // Arm an observer before the real input. Capture the short-lived canvas
    // directly in its render frame, independently of browser screenshot lag.
    await page.evaluate(({isles,suffix})=>{
      const selector=isles?'[data-isles-first-person-overlay]':'canvas.hunt-canvas';
      const canvas=document.querySelector(selector);
      window.__fieldTransient=new Promise(resolve=>{
        const start=performance.now(),trace=[];
        function sampleFrame(){
          const sample=window.__fpsView();
          const state=JSON.stringify([sample.melee,sample.active,sample.foreground,sample.visible,sample.guard>0]);
          if(trace.length<16&&trace.at(-1)!==state)trace.push(state);
          if(!sample.paused&&sample.visible&&sample.foreground.endsWith('-'+suffix+'.png')){
            const png=canvas.toDataURL('image/png');
            resolve({sample,png,afterElapsed:window.__fpsView().elapsed});
          }else if(performance.now()-start>24000)resolve({error:'Transient pose missing: '+suffix+' '+JSON.stringify(trace)});
          else requestAnimationFrame(sampleFrame);
        }
        requestAnimationFrame(sampleFrame);
      });
    },{isles,suffix});
    await act();
    const {sample,png,afterElapsed,error}=await page.evaluate(()=>window.__fieldTransient);
    assert.equal(error,undefined,error);verifyPose(sample,suffix);assert.equal(sample.elapsed,afterElapsed);
    const layer=isles?'overlay':'canvas';
    await saveImage(suffix+'-'+layer,Buffer.from(png.split(',')[1],'base64'),sample,afterElapsed,
      isles?'Transparent Isles HUD and hands only, without underlying WebGL or DOM':'Native backing canvas without surrounding DOM');
    return sample;
  }
  async function cycle(suffix,open,act){
    const before=await capture(suffix);
    const during=await transient(open,act);
    const after=await pose(suffix);
    assert.ok(before.elapsed<during.elapsed&&during.elapsed<after.elapsed);
    assert.equal(before.active.id,during.active.id);assert.equal(before.active.id,after.active.id);
    assert.equal(before.foreground,after.foreground);
    assert.notEqual(before.foreground,during.foreground);
    if(suffix==='rest'){
      assert.equal(before.active.state,'folded');assert.equal(during.active.state,'extended');assert.equal(after.active.state,'folded');
      assert.ok(before.model.includes('legacy-blades-folded')&&during.model.includes('legacy-blades'));
    }else{
      assert.ok(during.player.energy<before.player.energy);
      if(suffix==='jungle'){
        assert.ok(during.model.includes('jungle-wrist-gauntlet-open'));
        assert.equal(during.active.state,'deployed');
        if(isles){
          assert.equal(during.fired.id,'wrist-gauntlet');assert.ok(during.fired.startedAt>=before.elapsed);
        }else assert.ok(during.scanPulse>0&&during.gauntletOpen>.3);
      }else{
        assert.ok(during.model.includes('feral-wrist-shield'));assert.equal(before.guard,0);
        assert.equal(before.active.state,'folded');assert.equal(after.active.state,'folded');
        assert.equal(during.active.state??'default',isles?'default':'extended');
        assert.ok(during.guard>0);assert.equal(after.guard,0);
      }
    }
    record(label+' '+suffix+' to '+open+' and back',{before,during,after});
  }
  try{
    await routePage(page,files);
    await page.goto(origin+'/?host='+host+'&profile='+profile);
    const fixture=await page.evaluate(()=>{
      const {unchanged,...facts}=window.__fpsFieldFixture;
      if(!unchanged())throw Error('Initial save mismatch');
      return facts;
    });
    assert.equal(fixture.profile,profile);assert.equal(fixture.host,host);
    assert.deepEqual(fixture.loadout.weaponIds,['wristblades',fixture.weapon]);
    (report.profiles??=[]).push(fixture);
    if(isles){
      await page.locator('[data-isles-start=view]').click();
      await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.stats().drawCalls>0,null,{timeout:100000});
      assert.ok(await canvas.evaluate(c=>!!c.getContext('webgl2')));
    }else{
      await page.getByRole('button',{name:'Commencer la chasse'}).click({timeout:90000});
      await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed>0);
    }
    await changeMode(mode);
    if(!isles){
      await page.waitForFunction(()=>window.__fpsTerrain?.painted);
      const receipt=(await view()).terrain;
      assert.equal(receipt.src,terrain.src);assert.equal(receipt.repeat,'repeat');
      assert.equal(receipt.width,terrain.width);assert.equal(receipt.height,terrain.height);
    }
    // Both hosts now arrive at the primary slot in its genuine resting pose.
    // This also exercises the switch to every secondary model below.
    if(!isles)await page.keyboard.press('Digit1');
    const rest=await pose('rest');
    assert.equal(rest.active.id,'wristblades');assert.equal(rest.active.state,'folded');
    if(profile==='jungle'){
      await cycle('rest','wristblades',()=>page.keyboard.press(isles?'KeyE':'KeyJ'));
    }
    await page.keyboard.press(isles?'KeyU':'Digit2');
    const suffix=profile==='shield'?'shield-folded':profile;
    const equipped=await pose(suffix);
    assert.equal(equipped.active.id,fixture.weapon);
    assert.equal(equipped.active.modelId,fixture.model);
    assert.ok(equipped.model.includes(profile==='shield'?fixture.model+'-folded':fixture.model));
    const act=()=>isles?page.keyboard.press('KeyF'):canvas.click();
    if(profile==='jungle')await cycle(suffix,'jungle-open',act);
    else if(profile==='shield')await cycle(suffix,'shield',act);
    else{
      const before=await capture(suffix);
      await act();
      // City consumes the ten-count reserve defined by its model, whereas
      // Assassin spends energy despite sharing the wrist-cannon family.
      const resource=profile==='assassin'?'energy':'ammo';
      if(profile==='city-launcher')assert.equal(before.player.ammo,10);
      await page.waitForFunction(({before,resource})=>{
        const s=window.__fpsView();
        return s.sequence>before.sequence&&s.player[resource]<before.player[resource];
      },{before,resource},{timeout:20000});
      const after=await view();
      if(resource==='ammo')assert.equal(after.player.ammo,before.player.ammo-1);
      if(isles)assert.equal(after.fired.id,fixture.weapon);
      record(label+' accepted input and '+resource+' debit',{before:before.player,after:after.player,
        sequence:[before.sequence,after.sequence],fired:after.fired});
    }
    assert.ok(await page.evaluate(()=>window.__fpsFieldFixture.unchanged()),'No campaign write allowed');
  }catch(error){
    report.lastState=await view().catch(()=>null);
    console.error(label,report.lastState);
    await page.screenshot({path:path.join(out,'failure-'+label+'.png')}).catch(()=>{});
    throw error;
  }finally{await context.close();}
}
const scenarios=[
  ['isles','city-launcher','mobile'],['isles','alpha','fixed',true],
  ['isles','jungle','fixed'],['isles','shield','mobile'],
  ['native','wolf-star','fixed'],['native','assassin','mobile'],
  ['native','jungle','mobile'],['native','shield','fixed'],
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
report.browser=browser.version();
try{
  const files=await bundle();
  for(const args of scenarios){
    if(!save&&process.env.FPS_FIELD_FILTER&&!process.env.FPS_FIELD_FILTER.split(',').some(key=>args.join('-').includes(key)))continue;
    await run(browser,files,...args);
  }
  const tree=git('ls-tree','-z',baseline,'--',...Object.keys(assets));
  const historical=new Map(tree.split('\0').filter(Boolean).map(line=>{const [info,file]=line.split('\t');return[file,info.split(' ')[2]];}));
  for(const [file,asset] of Object.entries(assets)){
    if(generated.has(file)){
      assert.equal(asset.sha256,generated.get(file).sha256,file);assert.equal(asset.bytes,generated.get(file).bytes,file);
    }else assert.equal(asset.blob,historical.get(file),file);
    assert.equal(sha(await readAsset(file)),asset.sha256,file);
  }
  for(const [file,hash]of Object.entries(sourceSha256))assert.equal(sha(await read(file)),hash,file);
  assert.deepEqual(errors,[]);assert.ok(checks.length>0);
  report.passed=true;
} catch(error){report.failure=String(error.stack??error);throw error;}
finally{
  await browser.close();report.finishedAt=new Date().toISOString();
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
}
if(save){
  const final=path.join(root,dir,'hosts');
  await mkdir(final);
  for(const file of [...captures.map(c=>c.file),'report.json'])await copyFile(path.join(out,file),path.join(final,file));
  console.log('Final evidence',final);
}
