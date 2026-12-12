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
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir='production/fps-immersion-20261212';
const script='scripts/qa-fps-immersion-20261212.mjs';
const save=process.argv.includes('--save');
const baseline='4036b7c6820b5d45c47dc42858676ec5878cb4a7';
const hostEntries={
  profile:'tests/browser/fps-immersion-20261212.fixture.tsx',
};
const read=file=>readFile(path.join(root,file));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const gitBytes=(...args)=>execFileSync('git',['-c','gc.auto=0',...args],{cwd:root,stdio:['ignore','pipe','pipe'],maxBuffer:40*1024*1024,timeout:60000});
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
const out=await mkdtemp(path.join(tmpdir(),'fps-immersion-hosts-'));
console.log('Output',out);
const sourceSha256={},assets={},bundles={},captures=[],checks=[],errors=[];
const report={schema:1,baseline,commit:git('rev-parse','HEAD').trim(),startedAt:new Date().toISOString(),
  scope:'Real HuntCanvas and IslesModeV1, native controls. Ordinary input and prepared normalized profiles. No campaign progression, entitlement or release claim.',
  hostEntries,sourceSha256,assets,bundles,captures,checks,errors,passed:false,save};
const record=(label,data={})=>{checks.push({label,...data});console.log('PASS',label);};
const manifest='production/fps-field-20261212/generated-assets.json';
const terrainManifest='production/fps-materials-20261212/terrain.json';
for(const file of [script,manifest,terrainManifest,'package.json','package-lock.json'])sourceSha256[file]=sha(await read(file));
const generated=new Map(JSON.parse(await read(manifest)).entries.map(entry=>['public'+entry.src,entry]));
const terrain=JSON.parse(await read(terrainManifest));
const facingFile='app/game/data/fpsEnemyFacingV1.json';
const facing=JSON.parse(await read(facingFile));
sourceSha256[facingFile]=sha(await read(facingFile));
for(const sheet of facing)generated.set('public'+sheet.src,sheet);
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
    // Keep distinct sources and atlas crops in the current simulation tick.
    // The projected triangles of a single original module share its source.
    let tick,paints=new Map();
    const buffers=new WeakMap();
    window.__immMemorySources=new Set();
    const events=[];
    addEventListener('pointerdown',event=>{
      const button=event.target.closest('button,summary');
      if(button)events.push({pointer:event.pointerType,key:button.dataset.islesAction??button.dataset.islesMove??button.innerText});
    },true);
    CanvasRenderingContext2D.prototype.drawImage=function(...args){
      const result=Reflect.apply(original,this,args),c=this.canvas,source=args[0];
      if(terrainCaches.has(source)){
        terrainCaches.add(c);
        if(c.matches?.('canvas.hunt-canvas')){
          window.__fpsTerrain.painted=true;
          window.__fpsTerrain.elapsed=c.__huntQaState?.elapsed;
        }
      }
      const host=c.matches?.('canvas.hunt-canvas,[data-isles-first-person-overlay]');
      // Only count an offscreen pose if its whole surface was subsequently
      // composited on this host. Ignore isolated loads or abandoned layers.
      if(host&&buffers.has(source)){
        const elapsed=c.__huntQaState?.elapsed??window.__islesV1?.seconds();
        if(tick!==elapsed){tick=elapsed;paints=new Map();}
        for(const [key,entry]of buffers.get(source))paints.set(key,{...entry,viaBuffer:true});
        buffers.delete(source);
      }
      if(c.matches?.('[data-hunt-fps-memory]')&&source instanceof HTMLImageElement&&source.complete)
        window.__immMemorySources.add(new URL(source.src,location.href).pathname);
      if((host||!c.isConnected)&&source instanceof HTMLImageElement){
        const src=new URL(source.src,location.href).pathname;
        // The small world character can use the same weapon image in the
        // same tick. The hand painter projects each cropped layer to a unit
        // quad. Count only those draws and dedicated first-person sources.
        const projected=args.length===9&&args[7]===1&&args[8]===1;
        if(src.startsWith('/game/assets/fps/')||src.startsWith('/game/amengi-v1/runtime/AME-P0')||
          projected&&(/^\/assets\/(modular-weapons|produced-arsenal)\//.test(src)||src.startsWith('/game/assets/v3/actors/yautja/hunter/gear/registered/'))){
          let draws;
          if(host){
            const elapsed=c.__huntQaState?.elapsed??window.__islesV1?.seconds();
            if(tick!==elapsed){tick=elapsed;paints=new Map();}
            draws=paints;
          }else{
            if(!buffers.has(c))buffers.set(c,new Map());
            draws=buffers.get(c);
          }
          const crop=args.length===9?args.slice(1,5):[0,0,source.naturalWidth,source.naturalHeight];
          const key=src+'@'+crop.join(',');
          if(!draws.has(key)){
            const {a,b,c,d,e,f}=this.getTransform();
            const destination=src.startsWith('/game/assets/fps/facing-v1/')?args.slice(-4):undefined;
            draws.set(key,{src,crop,destination,matrix:[a,b,c,d,e,f],filter:this.filter,drawCalls:0});
          }
          draws.get(key).drawCalls++;
        }
      }
      return result;
    };
    window.__fpsView=()=>{
      const c=document.querySelector('canvas.hunt-canvas'),g=c?.__huntQaState,isles=window.__islesV1;
      const view=c?c.__huntQaFirstPerson():isles.firstPerson(),grips=view?.grips??view?.hands?.grips,fg=grips?.foreground;
      const equipment=isles?.equipment(),elapsed=g?.elapsed??isles?.seconds();
      const selector=isles&&document.querySelector('select[aria-label="Objet tenu en FPS"]');
      const slot=selector?{index:equipment.selected,value:selector.value,label:selector.selectedOptions[0]?.textContent?.trim()}:null;
      const layers=elapsed===tick?[...paints.values()]:[];
      const hands=[grips?.left,grips?.right].filter(Boolean).map(side=>({src:side.src,crop:side.crop,role:side.requestedRole,grip:side.grip}));
      const items=grips?.items.map(i=>i.sourceVisualId)??[];
      const handsPainted=hands.length===2&&hands.every(hand=>layers.some(draw=>draw.src===hand.src));
      const objectPainted=items.some(id=>layers.some(draw=>draw.src==='/assets/produced-arsenal/'+id+'.png'||draw.src.startsWith('/assets/modular-weapons/'+id+'/')||id.startsWith('legacy-')&&draw.src.endsWith('/'+id.slice(7)+'.webp')));
      const visible=fg?layers.some(draw=>draw.src===fg.src):handsPainted&&(!!grips?.gesture?.poses||objectPainted);
      return {elapsed,x:g?.player.x,distance:view?.aimDistance,slot,paused:g?.paused??isles?.paused(),mode:c?document.querySelector('.hunt-screen').getAttribute('data-hunt-first-person-v1'):view.mode,
        player:{hp:view?.hudFrame?.health,energy:view?.hudFrame?.energy,ammo:view?.hudFrame?.ammo,stamina:view?.hudFrame?.stamina},
        sequence:g?.nextProjectileId??equipment?.sequence,active:view?.activeItem,maskId:view?.hudFrame?.maskId,vision:view?.hudFrame?.vision,fixed:view?.hudFrame?.fixed,
        worn:view?.hudFrame?.worn,hudObject:view?.hudFrame?.weaponName,hudStock:view?.hudFrame?.ammo,
        medical:view?.medicalAction??null,immersion:view?.immersion??view?.hands?.immersion??null,treatment:view?.medicompTreatment??null,stock:view?.medicomps,
        gesture:grips?.gesture??null,family:fg?.mode??null,
        ground:g?.player.grounded,focus:g?.scanNodes?.map(n=>({x:n.x,y:n.y,id:n.id,scanned:n.scanned})),
        charge:view?.hudFrame?.charge,rail:view?.hudChargeBar,
        model:fg?.sourceVisualIds??items,foreground:fg?.src??null,framing:fg?.framingStatus,
        bladeExtension:g?.player.bladeExtension,gauntletOpen:g?.player.gauntletOpen,scanPulse:g?.scanPulse,
        encounter:c?{id:document.querySelector('.hunt-screen').dataset.huntFpsEncounter,stage:document.querySelector('.hunt-screen').dataset.huntFpsStage}:null,
        melee:(g?.player??equipment)?.melee?.phase,
        fired:view?.firedReceipt,held:view?.hands?.held,
        terrain:window.__fpsTerrain?{...window.__fpsTerrain}:null,
        visible,hands:fg?undefined:hands,layers,events:events.slice(-12)};
    };
  },terrain.src);
}
async function run(browser,files,profile){
  const isles=profile==='celtic',mode=isles?'fixed':'mobile',label=profile+'-'+mode;
  console.log('Rendering',label);
  const context=await browser.newContext({viewport:isles?{width:390,height:844}:{width:980,height:756},hasTouch:isles,deviceScaleFactor:1});
  const page=await context.newPage();page.setDefaultTimeout(90000);
  const canvas=page.locator(isles?'[data-isles-play-v1] > canvas':'canvas.hunt-canvas').first();
  const view=()=>page.evaluate(()=>window.__fpsView());
  const dialog=page.getByRole('dialog',{name:isles?'Chasse en pause':'Chasse en pause · Carte et sac',exact:true});
  const press=locator=>isles?locator.tap():locator.click();
  async function changeMode(){
    if(isles)await press(page.locator('[data-isles-pause]'));
    else await press(page.getByRole('button',{name:'Mettre en pause, consulter la carte et le sac',exact:true}));
    await dialog.waitFor();
    const before=await view();
    if(isles)await press(dialog.getByRole('button',{name:mode==='fixed'?'Poste d’affût':'FPS mobile',exact:true}));
    else await dialog.getByRole('radio',{name:mode==='fixed'?'Poste d’affût':'Chasse subjective',exact:true}).check();
    await page.waitForFunction(([isles,mode])=>document.querySelector(isles?'[data-isles-presentation]':'.hunt-screen')?.getAttribute(isles?'data-isles-presentation':'data-hunt-first-person-v1')===mode,[isles,isles?'fps-'+mode:mode]);
    assert.equal((await view()).elapsed,before.elapsed);
    await press(dialog.getByRole('button',{name:isles?'Reprendre la chasse':'Reprendre',exact:true}));
    await dialog.waitFor({state:'hidden'});
    if(!isles)await canvas.focus();
  }
  async function verifyDock(){
    const layout=await page.evaluate(()=>{
      const box=selector=>{
        const el=document.querySelector(selector);
        if(!el)return null;
        const {left,top,width,height,right,bottom}=el.getBoundingClientRect();
        const hit=document.elementFromPoint(left+width/2,top+height/2);
        return {left,top,width,height,right,bottom,disabled:!!el.disabled,reachable:!!hit&&el.contains(hit)};
      };
      return {world:box('[data-isles-play-v1] > canvas'),overlay:box('[data-isles-first-person-overlay]'),
        footer:box('[data-isles-fps-footer]'),strip:box('[data-isles-fps-strip]'),
        previous:box('[data-isles-action=KeyU]'),use:box('[data-isles-action=KeyF]'),move:box('[data-isles-move=KeyW]'),
        selector:box('select[aria-label="Objet tenu en FPS"]'),extra:box('[data-isles-fps-more] > summary'),width:innerWidth,height:innerHeight};
    });
    record(label+' layout',{layout});
    for(const key of ['left','top','width','height'])assert.ok(Math.abs(layout.world[key]-layout.overlay[key])<1.1,key);
    assert.ok(layout.overlay.bottom<=layout.footer.top+1,'Footer covers foreground');
    for(const name of ['previous','use','extra','selector']){
      const box=layout[name];
      assert.ok(box?.reachable&&!box.disabled&&box.left>=0&&box.top>=0&&box.right<=layout.width+1&&box.bottom<=layout.height+1,name);
    }
    if(mode==='fixed'&&layout.move)assert.ok(layout.move.disabled,'Movement must stay disabled');
  }
  let fixture;
  async function saveImage(suffix,receipt,scope){
    const file=label+'-'+suffix+'.png';
    const {sample,png}=receipt;
    const bytes=Buffer.from(png.split(',')[1],'base64');
    await writeFile(path.join(out,file),bytes);
    captures.push({file,sha256:sha(bytes),viewport:page.viewportSize(),scope:scope??(isles?'WebGL + hand overlay, same frame':'HuntCanvas backing buffer'),sample});
    console.log('Captured',file);
    return sample;
  }
  async function viewport(key){
    const sample=await view();
    const png='data:image/png;base64,'+(await page.screenshot()).toString('base64');
    return saveImage(key,{sample,png},'Viewport with native controls');
  }
  async function shot(key){
    await page.waitForFunction(()=>window.__immFrameReady());
    return saveImage(key,await page.evaluate(()=>window.__immCapture()));
  }
  async function waitSim(seconds){
    const start=(await view()).elapsed;
    await page.waitForFunction(target=>window.__fpsView().elapsed>=target,start+seconds);
  }
  async function walk(key,x){
    await page.keyboard.down(key);
    try{
      await page.waitForFunction(([key,x])=>{
        const current=window.__fpsView().x;
        return key==='KeyD'?current>=x:current<=x;
      },[key,x],{timeout:20000});
    }finally{await page.keyboard.up(key);}
  }
  async function installObservers(){
    await page.evaluate(isles=>{
      const c=document.querySelector(isles?'[data-isles-play-v1] > canvas':'canvas.hunt-canvas');
      const overlay=document.querySelector('[data-isles-first-person-overlay]');
      window.__immFrameReady=()=>c.width&&c.height&&(!overlay||c.width===overlay.width&&c.height===overlay.height);
      const read=()=>{
        if(!overlay)return c;
        const copy=document.createElement('canvas');
        copy.width=c.width;copy.height=c.height;
        const ctx=copy.getContext('2d');
        ctx.drawImage(c,0,0);ctx.drawImage(overlay,0,0);return copy;
      };
      window.__immCapture=()=>({sample:window.__fpsView(),png:read().toDataURL('image/png')});
      window.__immRecord=(kind,expected)=>{
        const deadline=performance.now()+60000;
        const start=window.__fpsView().elapsed,frames={},trace=[];
        let admitted=false;
        let last=start;
        window.__immResult=new Promise(resolve=>{
          const finish=error=>{
            const shots={};
            for(const [key,{sample,image}] of Object.entries(frames))shots[key]={sample,png:image.toDataURL('image/png')};
            resolve({error,shots,trace});
          };
          const saveFrame=(key,sample,distance)=>{
            if(frames[key]&&distance>=frames[key].distance)return;
            const image=document.createElement('canvas');
            image.width=c.width;image.height=c.height;
            image.getContext('2d').drawImage(read(),0,0);
            frames[key]={sample,image,distance};
          };
          function frame(){
            try{
              if(performance.now()>deadline)return finish('Timed out waiting for the real gesture');
              const s=window.__fpsView();
              if(s.elapsed!==last&&window.__immFrameReady()){
                last=s.elapsed;
                if(trace.length<180)trace.push({t:s.elapsed,id:s.active?.id,motion:s.gesture?.phase,state:s.treatment?.phase,stock:s.stock,hp:s.player.hp});
                if(kind==='care'){
                  if(s.treatment&&!s.treatment.interrupted)admitted=true;
                  if(admitted&&s.treatment?.interrupted)return finish('Interrupted');
                  if(s.medical?.kind==='medicomp'){
                    // Midpoints share the same height on the two mirrored
                    // poses. Sample the opening and actual contact instead.
                    const at=s.medical.phase==='prepare' ? .15 : .30;
                    saveFrame(s.medical.phase,s,Math.abs(s.medical.progress-at));
                  }
                  if((admitted||s.stock<expected&&!s.treatment&&s.elapsed-start>.15)&&!s.treatment&&!s.medical)return finish();
                }else if(s.gesture?.trigger==='equip'){
                  saveFrame('transition',s,Math.abs(s.gesture.elapsed-.19));
                }else if(s.active?.id===expected&&s.elapsed-start>.56&&!s.gesture&&s.visible){
                  saveFrame('equipped',s,0);return finish();
                }
                if(s.elapsed-start>10)return finish('No receipt after 10 simulation seconds');
              }
              requestAnimationFrame(frame);
            }catch(error){finish(String(error));}
          }
          requestAnimationFrame(frame);
        });
      };
    },isles);
  }
  async function observe(key,expected,action){
    const shots={},trace=[];
    for(let attempt=0;attempt<5;attempt++){
      await page.evaluate(([key,expected])=>window.__immRecord(key,expected),[key,expected]);
      await action();
      const elapsed=await page.evaluate(()=>window.__immResult);
      Object.assign(shots,elapsed.shots);trace.push({attempt,samples:elapsed.trace,outcome:elapsed.error??'complete'});
      if(key==='care'&&elapsed.error==='Interrupted')continue;
      if(elapsed.error)console.error(elapsed.error,elapsed.trace.slice(-4));
      assert.equal(elapsed.error,undefined);
      break;
    }
    assert.equal(trace.at(-1).outcome,'complete');
    record(label+' '+key+' samples',{trace});
    const samples={};
    for(const [phase,receipt] of Object.entries(shots))samples[phase]=await saveImage(key+'-'+phase,receipt);
    return samples;
  }
  async function equip(key,id,action){
    const before=await view();
    const {transition,equipped}=await observe(key,id,action);
    assert.ok(equipped?.visible&&!equipped.gesture);
    assert.equal(equipped.active.id,id);
    assert.equal(transition?.gesture?.trigger,'equip');
    assert.equal(transition.gesture.previousId,before.active.id);
    assert.equal(transition.gesture.selectedId,id);
    assert.ok(transition.gesture.elapsed>=0&&transition.gesture.elapsed<.49);
    assert.ok(transition.visible&&transition.gesture.poses);
    assert.equal(transition.hands.length,2);
    for(const hand of transition.hands){
      assert.ok(hand.src.startsWith('/game/assets/fps/hands-v1/')&&hand.src.endsWith('-arms.png'));
      assert.ok(transition.layers.some(l=>l.src===hand.src&&l.crop.join()===hand.crop.join()),hand.src);
    }
    assert.equal(transition.active.id,id);
    assert.ok(transition.elapsed<equipped.elapsed);
    record(label+' '+key+' selection',{previous:before.active,gesture:transition?.gesture,final:equipped.active});
    return equipped;
  }
  async function jungle(){
    const healthy=await view();
    await page.keyboard.press('KeyH');await waitSim(.2);
    const refused=await view();
    assert.equal(refused.stock,healthy.stock);assert.equal(refused.medical,null);
    record(label+' full health preserved',{health:refused.player.hp,stock:refused.stock});
    await equip('switch','combistick',()=>page.keyboard.press('Digit1'));
    await walk('KeyD',415);
    const near=await shot('near-rock');
    assert.ok(near.x>healthy.x+150&&near.terrain?.painted);
    await walk('KeyD',745);
    await page.waitForFunction(hp=>window.__fpsView().player.hp<hp,healthy.player.hp,{timeout:15000});
    const wounded=await view();
    await walk('KeyQ',125);
    await waitSim(.2);
    const sheltered=await shot('shelter');
    record(label+' real damage and retreat',{priorHp:healthy.player.hp,hp:wounded.player.hp,x:wounded.x,behind:sheltered.x});
    assert.ok(sheltered.player.hp>0&&sheltered.stock>0&&sheltered.player.hp<healthy.player.hp);
    assert.ok(sheltered.layers.some(l=>l.src===sheltered.foreground&&l.viaBuffer));
    const {prepare,apply}=await observe('care',sheltered.stock,()=>page.keyboard.press('KeyH'));
    const after=await view();
    assert.equal(prepare.treatment.phase,'preparation');assert.equal(apply.treatment.phase,'application');
    for(const s of [prepare,apply]){
      assert.ok(s.visible&&s.medical.kind==='medicomp');
      assert.ok(s.layers.some(l=>l.src.includes('medicomp')&&l.viaBuffer));
      assert.equal(s.immersion.kind,'medicomp');
      assert.equal(s.hudObject,'Médicomp');
      assert.equal(s.hudStock,s.stock);
    }
    const height=sample=>sample.layers.find(l=>l.src===sample.foreground).matrix[5];
    assert.ok(height(prepare)>height(apply)+10,'The treatment did not visibly rise');
    assert.equal(apply.immersion.phase,'close-wound');
    assert.equal(prepare.stock,sheltered.stock);
    assert.equal(apply.stock,sheltered.stock-1);
    assert.equal(after.stock,apply.stock);
    assert.ok(after.player.hp>sheltered.player.hp&&!after.medical);
    record(label+' treatment completed',{before:sheltered.player,after:after.player,stock:[sheltered.stock,after.stock],
      risePixels:height(prepare)-height(apply)});
    await waitSim(.6);
    const healed=await shot('healed');
    assert.ok(healed.visible&&healed.active.id===sheltered.active.id&&healed.hudObject===sheltered.hudObject);
  }
  async function celtic(){
    const selector=page.locator('select[aria-label="Objet tenu en FPS"]');
    async function checkSelector(name,suffix){
      await verifyDock();
      const bounds=await selector.evaluate(el=>{
        const text=el.selectedOptions[0].textContent.trim(),style=getComputedStyle(el);
        const ctx=document.createElement('canvas').getContext('2d');
        ctx.font=style.font;
        const textWidth=ctx.measureText(text).width;
        const available=el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-18;
        return {text,textWidth,available};
      });
      const screen=await viewport(suffix);
      assert.ok(screen.slot.label.startsWith(name)&&screen.slot.label===bounds.text);
      assert.equal(screen.hudObject,name);
      assert.ok(bounds.textWidth<=bounds.available,JSON.stringify(bounds));
      record(label+' '+suffix,{bounds,model:screen.active.id,slot:screen.slot});
    }
    const selected=await equip('switch','plasma-caster',()=>press(page.locator('[data-isles-action=KeyU]')));
    assert.ok(selected.events.some(e=>e.pointer==='touch'&&e.key==='KeyU'));
    await checkSelector('Plasmacaster','switch-controls');
    assert.equal(selected.slot.index,1);
    const gear=fixture.loadout.gearIds[0];
    const held=await equip('gear',gear,()=>selector.selectOption('0'));
    assert.equal(held.slot.value,'0');
    assert.equal(held.active.kind,'gear');
    await checkSelector('Capteur de mouvement','gear-controls');
    await canvas.focus();
    await page.keyboard.press('KeyH');await waitSim(.2);
    const after=await view();
    assert.ok(!after.medical&&after.stock===held.stock);
    record(label+' gear and full health',{gear,slot:held.slot,stock:after.stock});
  }
  async function wolf(){
    const target=(await view()).focus[0];
    await walk('KeyD',Math.max(300,target.x-310));await waitSim(.12);
    const before=await view();
    assert.ok(!before.focus[0].scanned);
    const open=page.locator('[data-hunt-fps-memory-open]');
    assert.equal(await open.count(),0);
    await page.keyboard.press('KeyV');await waitSim(.25);
    const scanned=await shot('scan');
    assert.equal(scanned.focus.filter(n=>n.scanned).length,1);
    assert.equal(scanned.focus[0].scanned,true);
    record(label+' scan',{before:before.focus,after:scanned.focus});
    await open.waitFor({timeout:5000});
    assert.equal(await open.getAttribute('data-hunt-fps-memory-open'),target.id);
    await open.click();
    const echo=page.locator('canvas[data-hunt-fps-memory]');
    await echo.waitFor({timeout:5000});
    const pause=await view();
    assert.ok(pause.paused);
    assert.equal(await echo.getAttribute('data-hunt-fps-memory'),target.id);
    await page.locator('canvas[data-hunt-fps-memory][data-phase=echo]').waitFor({timeout:10000});
    const sources=await page.evaluate(()=>[...window.__immMemorySources]);
    assert.ok(sources.includes('/game/assets/fps/rites-v1/cinder-echo.png'));
    assert.ok(sources.includes('/game/assets/fps/reference-v1/avp-computer.png'));
    const bytes=await page.screenshot();
    const still=await view();
    assert.equal(still.elapsed,pause.elapsed);
    await saveImage('memory',{png:'data:image/png;base64,'+bytes.toString('base64'),
      sample:{...still,memory:{id:target.id,phase:await echo.getAttribute('data-phase'),sources}}},'Viewport with paused memory dialog');
    await page.locator('[data-hunt-fps-memory-return]').click();
    await echo.waitFor({state:'detached'});
    await waitSim(.1);
    const returned=await view();
    assert.ok(!returned.paused&&returned.elapsed>pause.elapsed);
    assert.equal(returned.mode,pause.mode);assert.equal(returned.maskId,pause.maskId);
    assert.equal(returned.x,pause.x);assert.deepEqual(returned.focus,pause.focus);
    await shot('return');
    record(label+' memory pause and return',{id:target.id,sources,x:returned.x,clock:[pause.elapsed,still.elapsed,returned.elapsed]});
  }
  try{
    page.on('console',message=>{
      if(message.type()==='error'&&/glsl|shader|webgl/i.test(message.text()))errors.push({label,error:message.text()});
    });
    await routePage(page,files);
    await page.goto(origin+'/?profile='+profile);
    fixture=await page.evaluate(()=>{
      const {unchanged,...facts}=window.__fpsImmersionFixture;
      if(!unchanged())throw Error('Initial save mismatch');
      return facts;
    });
    assert.equal(fixture.profile,profile);
    assert.deepEqual(fixture.loadout.weaponIds,['combistick','plasma-caster']);
    (report.profiles??=[]).push({...fixture,mode});
    if(isles){
      await press(page.locator('[data-isles-start=view]'));
      await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.stats().drawCalls>0,null,{timeout:100000});
      assert.ok(await canvas.evaluate(c=>!!c.getContext('webgl2')));
    }else{
      await page.getByRole('button',{name:'Commencer la chasse'}).click({timeout:90000});
      await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed>0);
    }
    await changeMode();
    if(isles)await verifyDock();
    await installObservers();
    // The ground atlas can finish decoding just after the selected hands.
    await page.waitForFunction(isles=>{
      const s=window.__fpsView();
      return s.visible&&!s.gesture&&!s.paused&&(isles||s.terrain?.painted&&s.terrain.elapsed===s.elapsed);
    },isles);
    const start=await shot('start');
    assert.equal(start.mode,isles?'fps-'+mode:mode);
    assert.equal(start.maskId,fixture.maskId);
    assert.equal(start.worn,true);assert.equal(start.maskId,fixture.optics.id);
    assert.equal(fixture.optics.optic,profile);
    assert.equal(start.fixed,mode==='fixed');
    record(label+' active biomask',{mask:start.maskId,optic:fixture.optics.optic,fixed:start.fixed,vision:start.vision});
    if(profile==='jungle')await jungle();
    else if(isles)await celtic();
    else await wolf();
    assert.ok(await page.evaluate(()=>window.__fpsImmersionFixture.unchanged()),'No campaign write allowed');
  }catch(error){
    const state=await view().catch(()=>null);
    console.error(label,JSON.stringify(state)?.slice(0,1700));
    (report.failures??=[]).push({label,state});
    await page.screenshot({path:path.join(out,'failure-'+profile+'.png')}).catch(()=>{});
    throw error;
  }finally{await context.close();}
}
const scenarios=['jungle','celtic','wolf'];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--disable-gpu-rasterization','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
report.browser=browser.version();
try{
  const files=await bundle();
  for(const args of scenarios){
    if(!save&&process.env.FPS_IMMERSION_FILTER&&!process.env.FPS_IMMERSION_FILTER.split(',').some(key=>args.includes(key)))continue;
    try {await run(browser,files,args);}
    catch(error){
      if(save)throw error;
      console.error(String(error));
      errors.push({scenario:args,error:String(error)});
    }
  }
  await sheets();
  if(save){
    assert.equal(report.profiles.length,scenarios.length);
    assert.equal(new Set(report.profiles.map(p=>p.optics.optic)).size,scenarios.length);
  }
  assert.ok(captures.every(c=>c.sample.visible),'One capture is missing its expected image sources');
  for(const {file,sample} of captures)if(sample.mode==='mobile')assert.equal(sample.terrain?.elapsed,sample.elapsed,file);
  const tree=git('ls-tree','-z',baseline,'--',...Object.keys(assets));
  const historical=new Map(tree.split('\0').filter(Boolean).map(line=>{const [info,file]=line.split('\t');return[file,info.split(' ')[2]];}));
  for(const [file,asset] of Object.entries(assets)){
    if(generated.has(file)){
      const expected=generated.get(file);
      assert.equal(asset.from,'checkout',file);
      assert.equal(asset.sha256,expected.sha256,file);
      if(expected.bytes!==undefined)assert.equal(asset.bytes,expected.bytes,file);
    }else if(file==='public/game/assets/fps/rites-v1/cinder-echo.png')assert.equal(asset.from,'checkout',file);
    else assert.equal(asset.blob,historical.get(file),file);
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
  await mkdir(path.join(root,dir),{recursive:true});
  await mkdir(final);
  for(const file of [...captures.map(c=>c.file),...report.comparison.sheets.map(s=>s.file),'report.json'])await copyFile(path.join(out,file),path.join(final,file));
  console.log('Final evidence',final);
}
async function sheets(){
  report.comparison={scope:'Uncropped frames from each host. The memory and controls images show their full viewports. Other captures show the game buffers.',sheets:[]};
  const jungle='jungle-mobile-',celtic='celtic-fixed-',wolf='wolf-mobile-';
  const pages=[
    ['prises','Jungle · AME-P-M01 · Vue mobile',620,[
      ['Changement de prise',jungle,[['start','Ordinateur de poignet'],['switch-transition','Mains libres'],['switch-equipped','Prise du combistick']]],
      ['Approche et repli',jungle,[['switch-equipped','Départ'],['near-rock','À proximité du premier obstacle'],['shelter','Repli après une blessure']]],
      ['Soin à couvert',jungle,[['care-prepare','Préparation'],['care-apply','Application'],['healed','Reprise de la chasse']]],
    ]],
    ['tactile','Celtic · Les Îles · Poste fixe',390,[
      ['Changement d’arme par pression tactile',celtic,[['start','Combistick'],['switch-transition','Mains libres'],['switch-equipped','Ordinateur de poignet'],['switch-controls','Sélecteur après le changement']]],
      ['Sélection d’un objet',celtic,[['switch-equipped','Ordinateur de poignet'],['gear-transition','Mains libres'],['gear-equipped','Capteur de mouvement'],['gear-controls','Sélecteur après la prise']]],
    ]],
    ['memoire','Wolf · Cinder-12 · Vue mobile',760,[
      ['Biomask usé',wolf,[['start','Entrée dans le secteur'],['scan','Première stèle scannée']]],
      ['Consultation du souvenir',wolf,[['memory','Fragment reconstitué'],['return','Reprise de la chasse']]],
    ]],
  ];
  for(const [name,title,cell,rows] of pages){
    const cols=rows[0][2].length,width=24+(cell+14)*cols+10;
    const labels=['<text x="24" y="40" font-weight="700" font-size="27">'+title+'</text>'];
    const tiles=[],sources=[];
    let y=66;
    for(const [heading,prefix,phases] of rows){
      const find=key=>captures.find(c=>c.file===prefix+key+'.png');
      if(!phases.every(([key])=>find(key))){assert.ok(!save,prefix);continue;}
      labels.push('<text x="24" y="'+(y+19)+'" font-weight="700" font-size="21" fill="#ffe0ab">'+heading+'</text>');
      y+=45;
      let h=0;
      const first=tiles.length;
      for(const [col,[phase,caption]] of phases.entries()){
        const {file,sha256,sample}=find(phase);
        const bytes=await readFile(path.join(out,file));
        assert.equal(sha(bytes),sha256,file);
        const {data,info}=await sharp(bytes).resize({width:cell}).png().toBuffer({resolveWithObject:true});
        const left=24+col*(cell+14);
        labels.push('<text x="'+left+'" y="'+y+'" font-size="16">'+caption+'</text>');
        tiles.push({input:data,top:y+12,left,bitmapHeight:info.height});
        sources.push({file,sha256,phase,elapsed:sample.elapsed});
        h=Math.max(h,info.height);
      }
      for(const tile of tiles.slice(first)){
        tile.top+=Math.floor((h-tile.bitmapHeight)/2);
        delete tile.bitmapHeight;
      }
      y+=h+36;
    }
    if(!tiles.length)continue;
    const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+y+'"><rect width="100%" height="100%" fill="#0c1415"/><g fill="#edf3ed" font-family="DejaVu Sans">'+labels.join('')+'</g></svg>');
    const bytes=await sharp(svg).composite(tiles).png().toBuffer();
    const file=name+'.png';
    await writeFile(path.join(out,file),bytes);
    report.comparison.sheets.push({file,sha256:sha(bytes),sources});
  }
}
