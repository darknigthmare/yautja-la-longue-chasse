/** Real host inputs and canvas captures. Run without arguments for a temporary
 * preflight. Pass --save only for the first final run, on frozen sources.
 * No patches, setters or mocked frames are injected into the simulation.
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir='production/fps-materials-20261212';
const script='scripts/qa-fps-materials-hosts-20261212.mjs';
const save=process.argv.includes('--save');
const baseline='0332dcdfbfc5d1f993d9569f13a147b2b9fed5b8';
const hostEntries={
  native:'tests/browser/fps-lock-native-20261210.fixture.tsx',
  isles:'tests/browser/isles-fps-20261210.fixture.tsx',
  profile:'tests/browser/fps-materials-20261212.fixture.tsx',
};
const read=file=>readFile(path.join(root,file));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:40*1024*1024}).toString();
const sparseAssets=new Map();
async function readAsset(file){
  try{return await read(file);}catch(error){
    if(error.code!=='ENOENT'||generated.has(file))throw error;
    // A partial checkout may lack a historical outfit file. Read only the
    // exact pinned Git blob, without hydrating or changing previous proofs.
    if(!sparseAssets.has(file)){
      const bytes=execFileSync('git',['cat-file','blob',baseline+':'+file],{cwd:root,maxBuffer:40*1024*1024,timeout:60000});
      sparseAssets.set(file,bytes);
    }
    return sparseAssets.get(file);
  }
}
const out=save?path.join(root,dir,'hosts'):await mkdtemp(path.join(tmpdir(),'fps-hosts-'));
if(save)await mkdir(out);
console.log('Output',out);
const sourceSha256={},assets={},bundles={},captures=[],checks=[],errors=[];
const report={schema:1,baseline,commit:git('rev-parse','HEAD').trim(),startedAt:new Date().toISOString(),
  scope:'Real HuntCanvas and IslesModeV1, native controls. Fresh test encounter and independent predeclared profile histories. No campaign progression, entitlement or release claim.',
  hostEntries,sourceSha256,assets,bundles,captures,checks,errors,passed:false,save};
const record=(label,data={})=>{checks.push({label,...data});console.log('PASS',label);};
const manifest=dir+'/generated-assets.json';
const terrainManifest=dir+'/terrain.json';
for(const file of [script,manifest,terrainManifest,'package.json','package-lock.json'])sourceSha256[file]=sha(await read(file));
const generated=new Map(JSON.parse(await read(manifest)).entries.map(entry=>['public'+entry.src,entry]));
const terrain=JSON.parse(await read(terrainManifest));
assert.equal(terrain.src,'/game/assets/fps/terrain-v1/surface.png');
generated.set('public'+terrain.src,terrain);
const origin='http://127.0.0.1:9328';
const imageAdapter='import React from "react";export default function Image({src,alt,width,height,loading,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,loading,style,className});}';
const mime={'.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2'};
const cache=new Map();
async function bundle(entry){
  if(cache.has(entry))return cache.get(entry);
  const result=await build({absWorkingDir:root,entryPoints:[hostEntries[entry]],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',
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
  bundles[entry]=Object.fromEntries([...files].map(([name,value])=>[name,sha(value)]));
  cache.set(entry,files);return files;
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
        if(/^\/game\/assets\/fps\/(materials-v2|reference-v1)\//.test(src)){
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
        medical:view?.medicalAction,model:fg?.sourceVisualIds,foreground:fg?.src,framing:fg?.framingStatus,
        terrain:window.__fpsTerrain?{...window.__fpsTerrain}:null,
        visible:fg?.src&&window.__fpsPaint?.src===fg.src&&window.__fpsPaint.elapsed===elapsed,paint:window.__fpsPaint};
    };
  },terrain.src);
}
async function run(browser,host,preset){
  const entry=preset?'profile':host,isles=host==='isles',label=host+'-'+(preset??'fresh');
  const files=await bundle(entry);
  const context=await browser.newContext({viewport:isles&&!preset?{width:390,height:844}:{width:1280,height:900},hasTouch:isles&&!preset,deviceScaleFactor:1});
  const page=await context.newPage();page.setDefaultTimeout(20000);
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
  async function readPose(suffix){
    await page.waitForFunction(suffix=>{const s=window.__fpsView();return !s.paused&&s.visible&&s.foreground.endsWith('-'+suffix+'.png');},suffix);
    const sample=await view();assert.ok(sample.visible);assert.equal(sample.framing,'ready');
    assert.ok(sample.foreground.endsWith('-'+suffix+'.png'));assert.deepEqual(sample.paint.crop,[0,0,1024,1536]);
    return sample;
  }
  async function capture(mode,suffix){
    // Let the host's temporary announcement expire without hiding any UI.
    if(!isles&&preset)await page.locator('[data-hunt-fps-announcement]').waitFor({state:'detached',timeout:45000});
    const sample=await readPose(suffix);
    assert.equal(sample.mode,isles?'fps-'+mode:mode);
    if(!isles)assert.equal(sample.terrain?.elapsed,sample.elapsed);
    const file=label+'-'+mode+'-'+suffix+'.png';
    const bytes=await page.screenshot();
    const after=await readPose(suffix);
    assert.equal(after.foreground,sample.foreground);
    assert.equal(after.mode,sample.mode);
    await writeFile(path.join(out,file),bytes);
    captures.push({file,sha256:sha(bytes),viewport:page.viewportSize(),sample,afterElapsed:after.elapsed});
    record(label+' '+mode+' '+suffix,{file});
  }
  async function bladeAction(){
    // The native blades retract at rest. Capture the transient action directly
    // from the unmodified backing canvas, within its actual simulation frame.
    const folded=()=>page.waitForFunction(()=>window.__fpsView().active?.id==='wristblades'&&window.__fpsView().active.state==='folded');
    await folded();
    await page.keyboard.press('KeyJ');
    const frame=await page.waitForFunction(()=>{
      const sample=window.__fpsView();
      if(sample.active?.state!=='extended'||!sample.visible||!sample.foreground.endsWith('-wristblades.png'))return false;
      const png=document.querySelector('canvas.hunt-canvas').toDataURL('image/png');
      return {sample,png,afterElapsed:window.__fpsView().elapsed};
    });
    const {sample,png,afterElapsed}=await frame.jsonValue();await frame.dispose();
    assert.equal(sample.active.id,'wristblades');assert.equal(sample.framing,'ready');
    assert.equal(sample.elapsed,afterElapsed);assert.equal(sample.terrain?.elapsed,sample.elapsed);
    assert.deepEqual(sample.paint.crop,[0,0,1024,1536]);
    const bytes=Buffer.from(png.split(',')[1],'base64'),file=label+'-mobile-wristblades-canvas.png';
    await writeFile(path.join(out,file),bytes);
    captures.push({file,sha256:sha(bytes),viewport:page.viewportSize(),sample,afterElapsed,scope:'Native canvas during J, without surrounding DOM'});
    await folded();
    record(label+' mobile wristblades folded, extended during J and folded again',{file});
  }
  try{
    await routePage(page,files);
    await page.goto(origin+'/?host='+host+'&preset='+(preset??''));
    if(preset){
      const fixture=await page.evaluate(()=>{const {preset,host,milestones,honor,weapon,loadout,source,scope}=window.__fpsMaterialsFixture;return {preset,host,milestones,honor,weapon,loadout,source,scope};});
      assert.equal(fixture.preset,preset);assert.equal(fixture.weapon,fixture.loadout.weaponIds[1]);
      (report.profiles??=[]).push(fixture);
    }
    if(isles){
      await page.locator('[data-isles-start=view]').click();
      await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.stats().drawCalls>0,null,{timeout:100000});
      assert.ok(await canvas.evaluate(c=>!!c.getContext('webgl2')));
    }else{
      if(!preset)await page.getByRole('button',{name:'Entrer dans l’essai natif'}).click();
      await page.getByRole('button',{name:'Commencer la chasse'}).click({timeout:60000});
      await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed>0);
    }
    await changeMode('mobile');
    if(!isles){
      await page.waitForFunction(()=>window.__fpsTerrain?.painted);
      const receipt=(await view()).terrain;
      assert.equal(receipt.src,terrain.src);assert.equal(receipt.repeat,'repeat');
      assert.equal(receipt.width,terrain.width);assert.equal(receipt.height,terrain.height);
      record(label+' mineral surface decoded, repeated and painted',{receipt});
    }
    if(preset){
      if(!isles)await page.keyboard.press('Digit1');
      if(!isles&&preset==='broken-tusk')await bladeAction();
      else{
        const pose=preset==='broken-tusk'?'wristblades':'combi';
        const resting=await readPose(pose);
        assert.equal(resting.active.id,preset==='broken-tusk'?'wristblades':'combistick');
        await capture('mobile',pose);
      }
    }
    await page.keyboard.press(isles?'KeyU':'Digit2');
    const suffix=preset==='broken-tusk'?'burner':preset==='ahab'?'ahab':'computer';
    const sample=await readPose(suffix);
    if(preset){
      const model=suffix==='burner'?'broken-tusk-rifle-neca':'ahab-engineer-gun';
      assert.equal(sample.active.modelId,model);assert.ok(sample.model.includes(model));assert.equal(sample.rail,null);
      await capture('mobile',suffix);
    }else{
      assert.equal(sample.active.id,'plasma-caster');
      await page.keyboard.down(isles?'KeyK':'ShiftLeft');
      if(isles)await page.keyboard.down('KeyF');
      await page.waitForFunction(()=>window.__fpsView().charge>.35);
      const charging=await readPose(suffix);
      assert.equal(charging.rail.ratio,charging.charge);
      await capture('mobile',suffix);
    }
    const before=await view();
    if(isles){
      if(preset)await page.keyboard.down('KeyF');
      await page.keyboard.up('KeyF');
      if(!preset)await page.keyboard.up('KeyK');
    }else{
      await canvas.click();
      if(!preset)await page.keyboard.up('ShiftLeft');
    }
    await page.waitForFunction(({before,suffix})=>{
      const s=window.__fpsView();
      return s.sequence>before.sequence&&(suffix==='burner'?s.player.ammo<before.player.ammo:s.player.energy<before.player.energy);
    },{before,suffix},{timeout:4000});
    const fired=await view();
    record(label+' accepted shot and resource change',{before:before.player,after:fired.player,sequence:[before.sequence,fired.sequence]});
    if(!isles&&!preset)await page.setViewportSize({width:390,height:844});
    await changeMode('fixed');
    await capture('fixed',suffix);
    if(!preset){
      const healthy=await view();
      assert.equal(healthy.player.hp,healthy.player.maxHp);
      assert.ok(healthy.player.stock>0);
      await page.keyboard.press('KeyH');
      await page.waitForFunction(t=>window.__fpsView().elapsed>=t+.1,healthy.elapsed);
      const refused=await readPose(suffix);
      assert.equal(refused.player.stock,healthy.player.stock);assert.equal(refused.medical,null);
      record(label+' full-health heal request preserved inventory and pose',{before:healthy.player,after:refused.player});
    }
    if(preset)assert.ok(await page.evaluate(()=>window.__fpsMaterialsFixture.unchanged()),'No campaign write allowed');
  }catch(error){
    report.lastState=await view().catch(()=>null);
    console.error(label,report.lastState);
    await page.screenshot({path:path.join(out,'failure-'+label+'.png')}).catch(()=>{});
    throw error;
  }finally{await context.close();}
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
report.browser=browser.version();
try{
  for(const [host,preset] of [['native','broken-tusk'],['native','ahab'],['native'],['isles','broken-tusk'],['isles','ahab'],['isles']]){
    if(!save&&process.env.FPS_HOST_FILTER&&!(host+'-'+(preset??'fresh')).includes(process.env.FPS_HOST_FILTER))continue;
    await run(browser,host,preset);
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
