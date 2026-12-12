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
const dir='production/fps-trails-20261212';
const script='scripts/qa-fps-trails-20261212.mjs';
const save=process.argv.includes('--save');
const baseline='e60e4fc202dd7dac39bd913db80f806e19d0763f';
const hostEntries={
  profile:'tests/browser/fps-trails-20261212.fixture.tsx',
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
const out=await mkdtemp(path.join(tmpdir(),'fps-trails-hosts-'));
console.log('Output',out);
const sourceSha256={},assets={},bundles={},captures=[],checks=[],errors=[];
const report={schema:1,baseline,commit:git('rev-parse','HEAD').trim(),startedAt:new Date().toISOString(),
  scope:'Real HuntCanvas and IslesModeV1, native controls. Original scene plus independently normalized profiles equipped through the production reducer. No campaign progression, entitlement or release claim.',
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
      if(c instanceof HTMLCanvasElement&&c.matches('canvas.hunt-canvas,[data-isles-first-person-overlay]')&&source instanceof HTMLImageElement){
        const src=new URL(source.src,location.href).pathname;
        // The small world character can use the same weapon image in the
        // same tick. The hand painter projects each cropped layer to a unit
        // quad. Count only those draws and dedicated first-person sources.
        const projected=args.length===9&&args[7]===1&&args[8]===1;
        if(src.startsWith('/game/assets/fps/')||src.startsWith('/game/amengi-v1/runtime/AME-P0')||
          projected&&/^\/assets\/(modular-weapons|produced-arsenal)\//.test(src)){
          const elapsed=c.__huntQaState?.elapsed??window.__islesV1?.seconds();
          if(tick!==elapsed){tick=elapsed;paints=new Map();}
          const crop=args.length===9?args.slice(1,5):[0,0,source.naturalWidth,source.naturalHeight];
          const key=src+'@'+crop.join(',');
          if(!paints.has(key)){
            const {a,b,c,d,e,f}=this.getTransform();
            const destination=src.startsWith('/game/assets/fps/facing-v1/')?args.slice(-4):undefined;
            paints.set(key,{src,crop,destination,matrix:[a,b,c,d,e,f],filter:this.filter,drawCalls:0});
          }
          paints.get(key).drawCalls++;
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
      const objectPainted=items.some(id=>layers.some(draw=>draw.src==='/assets/produced-arsenal/'+id+'.png'||draw.src.startsWith('/assets/modular-weapons/'+id+'/')));
      const visible=fg?layers.some(draw=>draw.src===fg.src):handsPainted&&objectPainted;
      return {elapsed,x:g?.player.x,distance:view?.aimDistance,slot,paused:g?.paused??isles?.paused(),mode:c?document.querySelector('.hunt-screen').getAttribute('data-hunt-first-person-v1'):view.mode,
        player:{hp:view?.hudFrame?.health,energy:view?.hudFrame?.energy,ammo:view?.hudFrame?.ammo,stamina:view?.hudFrame?.stamina},
        sequence:g?.nextProjectileId??equipment?.sequence,active:view?.activeItem,charge:view?.hudFrame?.charge,rail:view?.hudChargeBar,
        model:fg?.sourceVisualIds??items,foreground:fg?.src??null,framing:fg?.framingStatus,
        bladeExtension:g?.player.bladeExtension,gauntletOpen:g?.player.gauntletOpen,scanPulse:g?.scanPulse,
        guard:(g?.player??equipment)?.weaponMechanics?.shieldRemainingSeconds??0,
        stabilizer:(g?.player??equipment)?.weaponMechanics?.stabilizerRemainingSeconds??0,
        motion:grips?.items.find(i=>i.whipOrSupport)?.whipOrSupport??null,
        encounter:c?{id:document.querySelector('.hunt-screen').dataset.huntFpsEncounter,stage:document.querySelector('.hunt-screen').dataset.huntFpsStage}:null,
        melee:(g?.player??equipment)?.melee?.phase,
        fired:view?.firedReceipt,held:view?.hands?.held,
        terrain:window.__fpsTerrain?{...window.__fpsTerrain}:null,
        visible,hands:fg?undefined:hands,layers,events:events.slice(-12)};
    };
  },terrain.src);
}
async function run(browser,files,host,profile,mode,portrait=false){
  const isles=host==='isles',label=host+'-'+profile+'-'+mode;
  console.log('Rendering',label);
  const scripted=host==='native'&&profile==='wolf',support=profile.startsWith('arm-');
  const context=await browser.newContext({viewport:portrait?{width:390,height:844}:{width:1080,height:800},hasTouch:portrait,deviceScaleFactor:1});
  const page=await context.newPage();page.setDefaultTimeout(90000);
  const canvas=page.locator(isles?'[data-isles-play-v1] > canvas':'canvas.hunt-canvas').first();
  const view=()=>page.evaluate(()=>window.__fpsView());
  const dialog=page.getByRole('dialog',{name:isles?'Chasse en pause':'Chasse en pause · Carte et sac',exact:true});
  const press=locator=>portrait?locator.tap():locator.click();
  async function changeMode(){
    if(isles)await press(page.locator('[data-isles-pause]'));
    else await press(page.getByRole('button',{name:'Mettre en pause, consulter la carte et le sac',exact:true}));
    await dialog.waitFor();
    const before=await view();
    if(isles)await press(dialog.getByRole('button',{name:mode==='fixed'?'Poste d’affût':'FPS mobile',exact:true}));
    else if(scripted){
      const quest=dialog.locator('[data-hunt-fps-encounter-start]');
      await page.locator('.hunt-screen[data-hunt-fps-offer="corniche-patrol"]').waitFor({timeout:15000});
      await quest.click({timeout:15000});
      await page.locator('.hunt-screen[data-hunt-fps-encounter="corniche-patrol"][data-hunt-fps-stage="patrol"]').waitFor({timeout:15000});
      record(label+' scripted approach',{elapsed:before.elapsed});
    }else await dialog.getByRole('radio',{name:mode==='fixed'?'Poste d’affût':'Chasse subjective',exact:true}).check();
    await page.waitForFunction(([isles,mode])=>document.querySelector(isles?'[data-isles-presentation]':'.hunt-screen')?.getAttribute(isles?'data-isles-presentation':'data-hunt-first-person-v1')===mode,[isles,isles?'fps-'+mode:mode]);
    assert.equal((await view()).elapsed,before.elapsed);
    await press(dialog.getByRole('button',{name:isles?'Reprendre la chasse':'Reprendre',exact:true}));
    await dialog.waitFor({state:'hidden'});
    if(!portrait)await canvas.focus();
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
        extra:box('[data-isles-fps-more] > summary'),width:innerWidth,height:innerHeight};
    });
    record(label+' layout',{layout});
    for(const key of ['left','top','width','height'])assert.ok(Math.abs(layout.world[key]-layout.overlay[key])<1.1,key);
    assert.ok(layout.overlay.bottom<=layout.footer.top+1,'Footer covers foreground');
    for(const name of ['previous','use','extra']){
      const box=layout[name];
      assert.ok(box?.reachable&&!box.disabled&&box.left>=0&&box.top>=0&&box.right<=layout.width+1&&box.bottom<=layout.height+1,name);
    }
    if(portrait&&mode==='mobile')assert.ok(layout.move?.reachable&&!layout.move.disabled,'Missing touch movement');
    if(mode==='fixed'&&layout.move)assert.ok(layout.move.disabled,'Movement must stay disabled');
  }
  function verifyPose(s){
    assert.ok(!s.paused&&s.visible,label+' missing paint');
    assert.equal(s.mode,isles?'fps-'+mode:mode);
    assert.equal(s.active.id,fixture.weapon);
    assert.equal(s.active.modelId,fixture.model);
    assert.ok(s.model.includes(fixture.model),fixture.model);
    assert.equal(s.hands.length,2);
    for(const hand of s.hands){
      // drawArt excludes the preceding atlas row from the braced fist.
      const [x,y,w,h]=hand.crop;
      const paint=hand.role==='wrist-braced-fist'&&y>0?[x,y+2,w,h-2]:hand.crop;
      assert.ok(s.layers.some(d=>d.src===hand.src&&d.crop.join()===paint.join()),hand.src);
    }
    assert.equal(s.motion?.id,fixture.model);
    if(!isles)assert.equal(s.terrain?.elapsed,s.elapsed);
  }
  async function saveImage(suffix,bytes,sample,scope){
    const file=label+'-'+suffix+'.png';
    await writeFile(path.join(out,file),bytes);
    captures.push({file,sha256:sha(bytes),viewport:page.viewportSize(),scope,sample});
    console.log('Captured',file);
  }
  // Sample completed animation frames. The island renderer preserves its
  // WebGL buffer, so its output and the matching 2D overlay can be read in
  // the same JS callback without pausing the game or setting its clock.
  async function observe(before){
    await page.evaluate(({before,support,isles,measureReturn})=>{
      const world=document.querySelector(isles?'[data-isles-play-v1] > canvas':'canvas.hunt-canvas');
      const overlay=document.querySelector('[data-isles-first-person-overlay]');
      const image=()=>{
        const c=document.createElement('canvas');
        c.width=world.width;c.height=world.height;
        const ctx=c.getContext('2d');
        ctx.drawImage(world,0,0);
        if(overlay){
          if(overlay.width!==world.width||overlay.height!==world.height)throw Error('Mismatched buffers');
          ctx.drawImage(overlay,0,0);
        }
        return c;
      };
      const start=performance.now(),trace=[],frames={};
      const snapshot=(key,sample)=>{frames[key]={sample,image:image()};};
      const rest=window.__fpsView();
      snapshot('rest',rest);
      window.__trailReceipt=new Promise(resolve=>{
        let peak=0,lastTick=rest.elapsed;
        const finish=error=>{
          const pictures=Object.fromEntries(Object.entries(frames).map(([key,{sample,image}])=>[key,{sample,png:image.toDataURL('image/png')}]));
          resolve({pictures,error,trace});
        };
        const frame=()=>{
          try{
            const s=window.__fpsView();
            if(performance.now()-start>180000)return finish('Timed out waiting for the accepted gesture');
            // A status notification can resize the WebGL buffer one frame
            // ahead of the overlay. Read only fully matching dimensions.
            if(overlay&&(overlay.width!==world.width||overlay.height!==world.height)){
              requestAnimationFrame(frame);return;
            }
            if(s.elapsed!==lastTick&&s.visible&&!s.paused&&s.active?.modelId===before.active.modelId){
              lastTick=s.elapsed;
              const u=support?s.motion.deployment:s.motion.unfurl;
              if(trace.length<480)trace.push({t:s.elapsed,u,phase:s.motion?.phase,melee:s.melee,sequence:s.sequence,stabilizer:s.stabilizer,energy:s.player.energy,stamina:s.player.stamina});
              if(u>peak){peak=u;snapshot('peak',s);}
              if(support&&!measureReturn&&peak>=.999&&s.stabilizer<7.1)return finish();
              if(!support&&peak>.25&&u>0&&u<peak*.8&&(!frames.returning||Math.abs(u-.43)<Math.abs(frames.returning.sample.motion.unfurl-.43)))snapshot('returning',s);
              if(peak>.25&&u===0&&s.motion.phase==='rest'&&(!support||s.stabilizer===0)&&s.melee==='idle'){
                snapshot('after',s);
                return finish();
              }
              if(s.elapsed-rest.elapsed>60)return finish('No gesture within one minute of simulation');
            }
            requestAnimationFrame(frame);
          }catch(error){finish(String(error));}
        };
        requestAnimationFrame(frame);
      });
    },{before,support,isles,measureReturn:!support||profile==='arm-jungle'||profile==='arm-wolf'});
  }
  // Walk using the ordinary key binding. Record the frame where the most
  // patrol members are in view, preferring intact silhouettes at equal count.
  async function approach(){
    const initial=await view();
    const advance=async x=>{
      await page.keyboard.down('KeyD');
      try{await page.waitForFunction(x=>window.__fpsView().x>=x,x,{timeout:45000});}
      finally{await page.keyboard.up('KeyD');}
    };
    const watch=async seconds=>{
      const end=(await view()).elapsed+seconds;
      await page.waitForFunction(end=>window.__fpsView().elapsed>=end,end);
    };
    await advance(385);
    await page.evaluate(initial=>{
        const c=document.querySelector('canvas.hunt-canvas');
        const copy=document.createElement('canvas');
        copy.width=c.width;copy.height=c.height;
        const ctx=copy.getContext('2d');
        let score=-Infinity,sample,subjects;
        const trace=[];
        function frame(){
          if(!window.__trailsWatch)return;
          const s=window.__fpsView();
          const actors=s.layers.filter(l=>l.destination).map(l=>{
            const [a,,,d,e,f]=l.matrix,[x,y,w,h]=l.destination;
            const left=Math.min(e+x*a,e+(x+w)*a),top=Math.min(f+y*d,f+(y+h)*d);
            const width=Math.abs(w*a),height=Math.abs(h*d);
            return {src:l.src,crop:l.crop,left,top,width,height};
          }).filter(a=>a.top>0&&a.left>0&&a.left+a.width<c.width&&a.top+a.height<c.height);
          const value=actors.reduce((sum,a)=>sum+2-Math.abs(a.height/c.height-.37),0)-Number(s.distance>0&&s.distance<3)*.65;
          if(trace.length<350)trace.push({x:s.x,distance:s.distance,actors:actors.map(a=>[a.src,a.height]),sprites:s.layers.filter(l=>l.src.includes('AME-P')).map(l=>l.src)});
          if(actors.length&&s.visible&&s.x>initial.x+60&&value>score){
            ctx.drawImage(c,0,0);score=value;subjects=actors;sample=s;
          }
          if(window.__trailsWatch)requestAnimationFrame(frame);
        }
        window.__trailsWatch=()=>{
          delete window.__trailsWatch;
          return {sample,subjects,trace,lastX:window.__fpsView().x,png:sample?copy.toDataURL('image/png'):null};
        };
        requestAnimationFrame(frame);
    },initial);
    // The stone blocks the door at ground level. Two actual jumps in front
    // of it give the directional sheets time to arrive and enter the draw.
    for(let i=0;i<2;i++){
      await page.keyboard.press('Space');
      await watch(1.05);
    }
    await advance(672);
    await watch(1.6);
    const result=await page.evaluate(()=>window.__trailsWatch());
    const {sample,subjects,lastX,png}=result;
    record(label+' movement',{trace:result.trace});
    assert.ok(lastX>initial.x+60,'No forward movement');
    assert.ok(sample&&subjects.length,'No directional patrol member painted');
    verifyPose(sample);
    assert.equal(sample.encounter.id,'corniche-patrol');
    for(const actor of subjects){
      const sheet=facing.find(sheet=>sheet.src===actor.src);
      assert.ok(sheet&&['AME-P01','AME-P02'].includes(sheet.id));
      actor.cell=sheet.frames.findIndex(f=>[f.x,f.y,f.width,f.height].join()===actor.crop.join());
      assert.ok(actor.cell>=0,'Unregistered atlas crop');
    }
    await saveImage('patrol',Buffer.from(png.split(',')[1],'base64'),sample,'Native canvas during keyboard approach');
    record(label+' patrol in view',{initialX:initial.x,lastX,sampleX:sample.x,subjects});
  }
  let fixture;
  try{
    await routePage(page,files);
    await page.goto(origin+'/?host='+host+'&profile='+profile);
    fixture=await page.evaluate(()=>{
      const {unchanged,...facts}=window.__fpsTrailsFixture;
      if(!unchanged())throw Error('Initial save mismatch');
      return facts;
    });
    assert.equal(fixture.profile,profile);assert.equal(fixture.host,host);
    assert.deepEqual(fixture.loadout.weaponIds,support?['articulated-arm','plasma-caster']:['wristblades',fixture.weapon]);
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
    else{
      await page.waitForFunction(()=>window.__fpsTerrain?.painted);
      const receipt=(await view()).terrain;
      assert.equal(receipt.src,terrain.src);assert.equal(receipt.repeat,'repeat');
      assert.equal(receipt.width,terrain.width);assert.equal(receipt.height,terrain.height);
      await page.keyboard.press('Digit1');
    }
    if(!isles)await page.locator('[data-hunt-fps-announcement]').waitFor({state:'detached',timeout:180000});
    let previousSlot;
    if(!support){
      await page.waitForFunction(()=>window.__fpsView().active?.id==='wristblades');
      if(isles){
        await page.waitForFunction(()=>window.__fpsView().slot?.label==='Lames de poignet');
        previousSlot=(await view()).slot;
        assert.deepEqual(previousSlot,{index:0,value:'weapon',label:'Lames de poignet'});
      }
      if(portrait)await press(page.locator('[data-isles-action=KeyU]'));
      else await page.keyboard.press(isles?'KeyU':'Digit2');
    }
    await page.waitForFunction(model=>{const s=window.__fpsView();return s.visible&&s.active?.modelId===model&&!s.paused;},fixture.model);
    // Let React commit one display frame after the first observed paint.
    // Do not wait for the expected label after Changer; an old label fails.
    if(isles)await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
    const before=await view();
    verifyPose(before);
    if(isles){
      assert.deepEqual(before.slot,{index:support?0:1,value:'weapon',label:support?'Bras articulé de canon':'Fouet de chasse'});
      assert.equal(fixture.loadout.weaponIds[before.slot.index],before.active.id);
      if(portrait&&!support)assert.ok(before.events.some(e=>e.pointer==='touch'&&e.key==='KeyU'),'Missing Changer touch');
      record(label+' selected family and painted model',{previousSlot,currentSlot:before.slot,active:before.active,model:before.model});
    }
    if(scripted||portrait||isles&&profile==='oni'){
      const bytes=await page.screenshot();
      if(isles){
        const shown=await view();
        verifyPose(shown);
        assert.deepEqual(shown.slot,before.slot);
      }
      await saveImage('controls',bytes,before,'Full viewport before input');
    }
    if(scripted)assert.deepEqual(before.encounter,{id:'corniche-patrol',stage:'patrol'});
    await observe(before);
    const key=isles?profile==='wolf'?'KeyE':'KeyF':'KeyK';
    if(portrait)await press(page.locator('[data-isles-action='+key+']'));
    else await page.keyboard.press(key);
    const {pictures,error,trace}=await page.evaluate(()=>window.__trailReceipt);
    record(label+' observation',{key,trace});
    if(error)console.error('Trace',JSON.stringify(trace.slice(0,20)));
    assert.equal(error,undefined,error);
    for(const [suffix,{sample,png}] of Object.entries(pictures)){
      verifyPose(sample);
      await saveImage(suffix,Buffer.from(png.split(',')[1],'base64'),sample,isles?'Synchronous island WebGL and hand overlay buffers':'Native canvas at the sampled simulation tick');
    }
    const {rest:{sample:rest},peak:{sample:peak}}=pictures;
    const after=pictures.after?.sample;
    assert.ok(rest.elapsed<peak.elapsed);
    assert.notDeepEqual(rest.layers,peak.layers);
    if(support){
      assert.ok(rest.stabilizer===0&&peak.stabilizer>0&&peak.stabilizer<=8);
      // Energy can regenerate before the mechanical arm reaches its stop.
      if(isles){
        assert.equal(peak.fired.id,'articulated-arm');
        assert.equal(peak.fired.modelId,fixture.model);
      }else assert.ok(trace.some(s=>s.stabilizer>0&&s.energy<rest.player.energy));
      assert.equal(peak.sequence,rest.sequence);
      assert.ok(rest.motion.deployment===0&&peak.motion.deployment>.99);
      if(after)assert.equal(after.stabilizer,0);
    }else{
      assert.ok(after&&peak.elapsed<after.elapsed);
      assert.equal(after.melee,'idle');
      assert.ok(rest.motion.unfurl===0&&peak.motion.unfurl>.55&&after.motion.unfurl===0);
      if(profile==='wolf'){
        assert.ok(trace.some(s=>['startup','active','recovery'].includes(s.melee)));
        assert.ok(trace.some(s=>s.stamina<rest.player.stamina));
      }else{
        assert.ok(peak.sequence>rest.sequence);
        if(isles)assert.equal(peak.fired.id,'whip');
      }
    }
    if(after)assert.ok(peak.elapsed<after.elapsed);
    if(portrait)assert.ok(peak.events.some(e=>e.pointer==='touch'&&e.key===key),'Unobserved touch');
    record(label+' accepted and painted',{model:fixture.model,melee:peak.melee,unfurl:peak.motion?.unfurl,
      deployment:peak.motion?.deployment,returned:!!after,sequence:[rest.sequence,peak.sequence]});
    if(scripted&&before.encounter.id){
      await approach();
      await press(page.getByRole('button',{name:'Mettre en pause, consulter la carte et le sac',exact:true}));
      await dialog.waitFor();
      const elapsed=(await view()).elapsed;
      await dialog.locator('[data-hunt-fps-encounter-stop]').click();
      await page.waitForFunction(()=>!document.querySelector('.hunt-screen').dataset.huntFpsEncounter);
      const restored=await view();
      assert.equal(restored.elapsed,elapsed);
      assert.ok(restored.mode==='classic'||!restored.mode);
      record(label+' returned to original view in pause',{elapsed,mode:restored.mode});
    }
    assert.ok(await page.evaluate(()=>window.__fpsTrailsFixture.unchanged()),'No campaign write allowed');
  }catch(error){
    report.lastState=await view().catch(()=>null);
    console.error(label,JSON.stringify(report.lastState)?.slice(0,3200));
    await page.screenshot({path:path.join(out,'failure-'+label+'.png')}).catch(()=>{});
    throw error;
  }finally{await context.close();}
}
const scenarios=[
  ['native','wolf','mobile'],['isles','arm-wolf','mobile'],
  ['native','oni','fixed'],['isles','oni','mobile'],
  ['native','arm-jungle','fixed'],['isles','wolf','fixed',true],
  ['native','arm-celtic','mobile'],['native','arm-chopper','fixed'],['isles','arm-scar','fixed',true],
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--disable-gpu-rasterization','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
report.browser=browser.version();
try{
  const files=await bundle();
  for(const args of scenarios.toSorted((a,b)=>Number(!!b[3])-Number(!!a[3]))){
    if(!save&&process.env.FPS_TRAILS_FILTER&&!process.env.FPS_TRAILS_FILTER.split(',').some(key=>args.join('-').includes(key)))continue;
    try {await run(browser,files,...args);}
    catch(error){
      if(save)throw error;
      console.error(String(error));
      errors.push({scenario:args,error:String(error)});
    }
  }
  await sheets();
  const tree=git('ls-tree','-z',baseline,'--',...Object.keys(assets));
  const historical=new Map(tree.split('\0').filter(Boolean).map(line=>{const [info,file]=line.split('\t');return[file,info.split(' ')[2]];}));
  for(const [file,asset] of Object.entries(assets)){
    if(generated.has(file)){
      const expected=generated.get(file);
      assert.equal(asset.from,'checkout',file);
      assert.equal(asset.sha256,expected.sha256,file);
      if(expected.bytes!==undefined)assert.equal(asset.bytes,expected.bytes,file);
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
  await mkdir(path.join(root,dir),{recursive:true});
  await mkdir(final);
  for(const file of [...captures.map(c=>c.file),...report.comparison.sheets.map(s=>s.file),'report.json'])await copyFile(path.join(out,file),path.join(final,file));
  console.log('Final evidence',final);
}
async function sheets(){
  report.comparison={scope:'Successive frames of each session. Return frames are chosen after peak deployment. Files named controls include the surrounding controls.',sheets:[]};
  const titles={wolf:'Wolf',oni:'Oni PHG','arm-jungle':'Jungle','arm-wolf':'Wolf',
    'arm-scar':'Scar','arm-celtic':'Celtic','arm-chopper':'Chopper'};
  const names={rest:'Au repos',peak:'Déploiement',returning:'Retour',after:'Après le geste'};
  const find=(prefix,key)=>captures.find(c=>c.file===prefix+'-'+key+'.png');
  for(const portrait of [false,true])for(const support of [false,true]){
    const cols=support?2:3,cell=portrait?390:support?724:620;
    const width=24+(cell+14)*cols+10;
    const title=(support?'Bras articulés':'Fouets')+(portrait?' · Commandes tactiles':' · En situation');
    const labels=['<text x="24" y="40" font-weight="700" font-size="27">'+title+'</text>'];
    const tiles=[],sources=[];
    let y=66;
    for(const [host,profile,mode,touch] of scenarios){
      if(!!touch!==portrait||profile.startsWith('arm-')!==support)continue;
      const prefix=host+'-'+profile+'-'+mode;
      const phases=['rest','peak'];
      if(!support)phases.push(find(prefix,'returning')?'returning':'after');
      if(!phases.every(k=>find(prefix,k))){assert.ok(!save,prefix);continue;}
      const text=titles[profile]+' · '+(host==='native'?'AME-P-M01':'Les Îles')+' · '+(mode==='fixed'?'Poste fixe':'Vue mobile');
      labels.push('<text x="24" y="'+(y+19)+'" font-weight="700" font-size="21" fill="#ffe0ab">'+text+'</text>');
      y+=45;
      let h=0;
      for(const [col,phase] of phases.entries()){
        const {file,sha256,sample}=find(prefix,phase);
        const bytes=await readFile(path.join(out,file));
        assert.equal(sha(bytes),sha256,file);
        const {data,info}=await sharp(bytes).resize({width:cell}).png().toBuffer({resolveWithObject:true});
        const left=24+col*(cell+14);
        labels.push('<text x="'+left+'" y="'+y+'" font-size="16">'+names[phase]+'</text>');
        tiles.push({input:data,top:y+12,left});
        sources.push({file,sha256,phase,elapsed:sample.elapsed});
        h=Math.max(h,info.height);
      }
      y+=h+36;
    }
    if(!tiles.length)continue;
    const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+y+'"><rect width="100%" height="100%" fill="#0c1415"/><g fill="#edf3ed" font-family="DejaVu Sans">'+labels.join('')+'</g></svg>');
    const bytes=await sharp(svg).composite(tiles).png().toBuffer();
    const file=(support?'supports':'fouets')+(portrait?'-portrait':'-paysage')+'.png';
    await writeFile(path.join(out,file),bytes);
    report.comparison.sheets.push({file,sha256:sha(bytes),sources});
  }
}

