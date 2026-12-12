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
const dir='production/fps-hunt-20261212';
const script='scripts/qa-fps-hunt-20261212.mjs';
const save=process.argv.includes('--save');
const baseline='f5e3425effbe0f694855f8eafced65f6c170a749';
const hostEntries={
  profile:'tests/browser/fps-hunt-20261212.fixture.tsx',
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
const out=await mkdtemp(path.join(tmpdir(),'fps-hunt-hosts-'));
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
        if(src.startsWith('/game/assets/fps/')||
          projected&&(/^\/assets\/(modular-weapons|produced-arsenal)\//.test(src)||src.endsWith('/arrow.webp'))){
          const elapsed=c.__huntQaState?.elapsed??window.__islesV1?.seconds();
          if(tick!==elapsed){tick=elapsed;paints=new Map();}
          const crop=args.length===9?args.slice(1,5):[0,0,source.naturalWidth,source.naturalHeight];
          const key=src+'@'+crop.join(',');
          if(!paints.has(key)){
            const {a,b,c,d,e,f}=this.getTransform();
            paints.set(key,{src,crop,matrix:[a,b,c,d,e,f],filter:this.filter,drawCalls:0});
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
      const layers=elapsed===tick?[...paints.values()]:[];
      const hands=[grips?.left,grips?.right].filter(Boolean).map(side=>({src:side.src,crop:side.crop,role:side.requestedRole,grip:side.grip}));
      const items=grips?.items.map(i=>i.sourceVisualId)??[];
      const handsPainted=hands.length===2&&hands.every(hand=>layers.some(draw=>draw.src===hand.src));
      const objectPainted=items.some(id=>layers.some(draw=>draw.src==='/assets/produced-arsenal/'+id+'.png'||draw.src.startsWith('/assets/modular-weapons/'+id+'/')));
      const visible=fg?layers.some(draw=>draw.src===fg.src):handsPainted&&objectPainted;
      return {elapsed,paused:g?.paused??isles?.paused(),mode:c?document.querySelector('.hunt-screen').getAttribute('data-hunt-first-person-v1'):view.mode,
        player:{hp:view?.hudFrame?.health,energy:view?.hudFrame?.energy,ammo:view?.hudFrame?.ammo,stamina:view?.hudFrame?.stamina},
        sequence:g?.nextProjectileId??equipment?.sequence,active:view?.activeItem,charge:view?.hudFrame?.charge,rail:view?.hudChargeBar,
        model:fg?.sourceVisualIds??items,foreground:fg?.src??null,framing:fg?.framingStatus,
        bladeExtension:g?.player.bladeExtension,gauntletOpen:g?.player.gauntletOpen,scanPulse:g?.scanPulse,
        guard:(g?.player??equipment)?.weaponMechanics?.shieldRemainingSeconds??0,
        stabilizer:g?.player.weaponMechanics?.stabilizerRemainingSeconds??0,
        melee:(g?.player??equipment)?.melee?.phase,
        fired:view?.firedReceipt,held:view?.hands?.held,
        terrain:window.__fpsTerrain?{...window.__fpsTerrain}:null,
        visible,hands:fg?undefined:hands,layers,events:events.slice(-12)};
    };
  },terrain.src);
}
async function run(browser,files,host,profile,mode,portrait=false){
  const isles=host==='isles',label=host+'-'+profile+'-'+mode;
  console.log("Rendering",label);
  const context=await browser.newContext({viewport:portrait?{width:390,height:844}:{width:1280,height:900},hasTouch:portrait,deviceScaleFactor:1});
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
    else await dialog.getByRole('radio',{name:mode==='fixed'?'Poste d’affût':'Chasse subjective',exact:true}).check();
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
  function verifyPose(s,suffix){
    assert.ok(!s.paused&&s.visible,label+' missing paint');
    assert.equal(s.mode,isles?'fps-'+mode:mode);
    if(s.foreground){
      assert.equal(s.framing,'ready');
      assert.ok(s.foreground.endsWith('-'+suffix+'.png'),s.foreground);
      assert.ok(s.layers.some(d=>d.src===s.foreground&&d.crop[2]>0&&d.crop[3]>0));
    }else{
      assert.equal(s.active.modelId,fixture.model);
      assert.ok(s.model.includes(fixture.model),fixture.model);
      assert.equal(s.hands.length,2);
      assert.ok(s.hands.every(hand=>s.layers.some(draw=>draw.src===hand.src)));
    }
    if(!isles)assert.equal(s.terrain?.elapsed,s.elapsed);
  }
  async function pose(suffix){
    await page.waitForFunction(({suffix,model})=>{
      const s=window.__fpsView();
      return !s.paused&&s.visible&&(s.foreground?s.foreground.endsWith('-'+suffix+'.png'):suffix!=='rest'&&s.active?.modelId===model);
    },{suffix,model:fixture.model});
    const s=await view();verifyPose(s,suffix);return s;
  }
  async function saveImage(suffix,bytes,sample,afterElapsed,scope){
    const file=label+'-'+suffix+'.png';
    await writeFile(path.join(out,file),bytes);
    captures.push({file,sha256:sha(bytes),viewport:page.viewportSize(),scope,sample,afterElapsed});
    record(label+' '+suffix,{file});
  }
  async function capture(suffix,poseName=suffix){
    if(!isles)await page.locator('[data-hunt-fps-announcement]').waitFor({state:'detached',timeout:180000});
    const s=await pose(poseName),bytes=await page.screenshot(),after=await pose(poseName);
    assert.equal(s.foreground,after.foreground);
    assert.equal(s.active.id,after.active.id);
    await saveImage(suffix,bytes,s,after.elapsed,'Full browser viewport');
    return after;
  }
  // Capture the real animation in the canvas render tick. No time, health,
  // inventory or animation state is changed by the observer.
  async function transient(suffix,act){
    await page.evaluate(suffix=>{
      const canvas=document.querySelector('canvas.hunt-canvas');
      window.__huntTransient=new Promise(resolve=>{
        const start=performance.now(),trace=[];
        function frame(){
          const sample=window.__fpsView();
          const state=JSON.stringify([sample.melee,sample.active,sample.foreground,sample.visible,sample.guard>0]);
          if(trace.length<16&&trace.at(-1)!==state)trace.push(state);
          const matching=suffix==='wolf'?sample.active?.state==='extended'&&sample.active?.id==='whip'&&['active','recovery'].includes(sample.melee)
            :sample.foreground?.endsWith('-'+suffix+'.png');
          if(!sample.paused&&sample.visible&&matching){
            const png=canvas.toDataURL('image/png');
            resolve({sample,png,afterElapsed:window.__fpsView().elapsed});
          }else if(performance.now()-start>60000)resolve({error:'Transient pose missing: '+suffix+' '+JSON.stringify(trace)});
          else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
    },suffix);
    await act();
    const {sample,png,afterElapsed,error}=await page.evaluate(()=>window.__huntTransient);
    assert.equal(error,undefined,error);verifyPose(sample,suffix);assert.equal(sample.elapsed,afterElapsed);
    await saveImage(suffix+'-canvas',Buffer.from(png.split(',')[1],'base64'),sample,afterElapsed,'Native backing canvas during an action, without surrounding DOM');
    return sample;
  }
  async function cycle(suffix,open,act){
    const before=await capture(suffix);
    const during=await transient(open,act);
    if(open==='wolf')await page.waitForFunction(()=>window.__fpsView().active?.state==='coiled');
    const after=await pose(suffix);
    assert.ok(before.elapsed<during.elapsed&&during.elapsed<after.elapsed);
    assert.equal(before.active.id,during.active.id);assert.equal(before.active.id,after.active.id);
    assert.equal(before.foreground,after.foreground);
    if(open==='wolf'){
      assert.equal(before.active.state,'coiled');assert.equal(during.active.state,'extended');assert.equal(after.active.state,'coiled');
      assert.notEqual(during.melee,'idle');
    }else if(suffix==='rest'){
      assert.equal(before.active.state,'folded');assert.equal(during.active.state,'extended');assert.equal(after.active.state,'folded');
    }else{
      assert.ok(during.player.energy<before.player.energy);
      if(suffix==='jungle'){
        assert.equal(during.active.state,'deployed');
        assert.ok(during.scanPulse>0&&during.gauntletOpen>.3);
      }else{
        assert.equal(before.active.state,'folded');assert.equal(after.active.state,'folded');
        assert.equal(during.active.state,'extended');
        assert.ok(during.guard>0);assert.equal(after.guard,0);
      }
    }
    record(label+' '+suffix+' to '+open+' and back',{before,during,after});
  }
  let fixture;
  try{
    await routePage(page,files);
    await page.goto(origin+'/?host='+host+'&profile='+profile);
    fixture=await page.evaluate(()=>{
      const {unchanged,...facts}=window.__fpsHuntFixture;
      if(!unchanged())throw Error('Initial save mismatch');
      return facts;
    });
    assert.equal(fixture.profile,profile);assert.equal(fixture.host,host);
    assert.deepEqual(fixture.loadout.weaponIds,profile==='arm'?['articulated-arm','plasma-caster']:['wristblades',fixture.weapon]);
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
    if(profile!=='arm'){
      const rest=await pose('rest');
      assert.equal(rest.active.id,'wristblades');assert.equal(rest.active.state,'folded');
      if(profile==='jungle')await cycle('rest','wristblades',()=>page.keyboard.press('KeyJ'));
      if(portrait)await press(page.locator('[data-isles-action=KeyU]'));
      else await page.keyboard.press(isles?'KeyU':'Digit2');
    }
    const suffix=profile==='shield'?'shield-folded':profile;
    const equipped=await pose(suffix);
    assert.equal(equipped.active.id,fixture.weapon);
    assert.equal(equipped.active.modelId,fixture.model);
    assert.ok(equipped.model.includes(profile==='shield'?fixture.model+'-folded':fixture.model));
    const act=()=>portrait?press(page.locator('[data-isles-action=KeyF]')):isles?page.keyboard.press('KeyF'):page.keyboard.press('KeyK');
    if(profile==='jungle')await cycle(suffix,'jungle-open',act);
    else if(profile==='shield')await cycle(suffix,'shield',act);
    else if(profile==='wolf')await cycle(suffix,'wolf',act);
    else if(profile==='arm'){
      const before=await capture(suffix);
      assert.equal(before.stabilizer,0);
      await act();
      await page.waitForFunction(()=>window.__fpsView().stabilizer>0);
      const during=await pose(suffix);
      assert.ok(during.player.energy<before.player.energy&&during.stabilizer<=8);
      assert.equal(during.sequence,before.sequence);
      await page.waitForFunction(()=>{const s=window.__fpsView();return s.stabilizer>0&&s.stabilizer<7.35;});
      const deployed=await capture('arm-deployed',suffix);
      assert.ok(deployed.stabilizer>0);
      assert.notDeepEqual(before.layers,deployed.layers);
      record(label+' stabilizer active',{before,during,deployed});
    }else{
      let before=await capture(suffix);
      if(fixture.weapon==='yautja-bow'){
        await page.keyboard.down('ShiftLeft');
        await page.waitForFunction(()=>window.__fpsView().charge>.7);
        const drawn=await capture(suffix+'-drawn',suffix);
        assert.ok(drawn.charge>.7&&drawn.player.ammo===before.player.ammo);
        assert.notDeepEqual(drawn.layers,before.layers);
        // The first projected triangle maps the shaft's near edge to u=0.
        // Its midpoint must coincide with the string hand anchor, in canvas px.
        const projectile=drawn.layers.find(d=>d.src.endsWith(profile==='dek'?'/bolt-rear.png':'/arrow.webp'));
        const [a,b,c,d,x,y]=projectile.matrix;
        const nock={x:x+c/2,y:y+d/2},grip=drawn.hands[1].grip;
        const gap=Math.hypot(nock.x-grip.x,nock.y-grip.y);
        assert.ok(gap<1&&a<0&&b<0,'Detached or reversed arrow');
        if(profile==='dek')assert.ok(drawn.layers.some(d=>d.src.endsWith('/bolt-front.png')&&d.matrix[0]<0&&d.matrix[1]<0));
        record(label+' charge and rendered modules',{before,drawn,nock,gap,shaftAxis:[a,b]});
        before=drawn;
      }
      await act();
      if(fixture.weapon==='yautja-bow')await page.keyboard.up('ShiftLeft');
      await page.waitForFunction(before=>{
        const s=window.__fpsView();
        return s.sequence>before.sequence&&s.player.ammo<before.player.ammo;
      },before,{timeout:20000});
      const after=await view();
      assert.equal(after.player.ammo,before.player.ammo-1);
      if(isles)assert.equal(after.fired.id,fixture.weapon);
      if(portrait)for(const key of ['KeyF','KeyU'])assert.ok(after.events.some(e=>e.pointer==='touch'&&e.key===key),key);
      record(label+' accepted input and ammo change',{before:before.player,after:after.player,
        sequence:[before.sequence,after.sequence],fired:after.fired,events:after.events});
    }
    assert.ok(await page.evaluate(()=>window.__fpsHuntFixture.unchanged()),'No campaign write allowed');
  }catch(error){
    report.lastState=await view().catch(()=>null);
    console.error(label,JSON.stringify(report.lastState)?.slice(0,3200));
    await page.screenshot({path:path.join(out,'failure-'+label+'.png')}).catch(()=>{});
    throw error;
  }finally{await context.close();}
}
const scenarios=[
  ['native','dek','mobile'],['native','phg','fixed'],['native','wolf','mobile'],['native','arm','fixed'],
  ['native','jungle','mobile'],['native','shield','fixed'],
  ['isles','city-launcher','mobile'],['isles','alpha','fixed',true],['isles','alpha','mobile',true],
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--disable-gpu-rasterization','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
report.browser=browser.version();
try{
  const files=await bundle();
  for(const args of scenarios){
    if(!save&&process.env.FPS_HUNT_FILTER&&!process.env.FPS_HUNT_FILTER.split(',').some(key=>args.join('-').includes(key)))continue;
    try {await run(browser,files,...args);}
    catch(error){
      if(save)throw error;
      console.error(String(error));
      errors.push({scenario:args,error:String(error)});
    }
  }
  await compare();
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
  await mkdir(path.join(root,dir),{recursive:true});
  await mkdir(final);
  for(const file of [...captures.map(c=>c.file),...report.comparison.sheets.map(s=>s.file),'report.json'])await copyFile(path.join(out,file),path.join(final,file));
  console.log('Final evidence',final);
}
async function compare(){
  const previous='production/fps-field-20261212/hosts/';
  const verified=relative=>{
    const bytes=gitBytes('show',baseline+':'+relative);
    return {bytes,sha256:sha(bytes)};
  };
  const oldReport=verified(previous+'report.json');
  const earlier=JSON.parse(oldReport.bytes);
  assert.ok(earlier.passed&&earlier.errors.length===0);
  report.comparison={previousReport:previous+'report.json',previousReportSha256:oldReport.sha256,
    scope:'Independent real sessions, corresponding host, profile, pose and viewport. Elapsed times and simulation content can differ. The new mobile portrait has no historical peer.',sheets:[]};
  const rows=[
    ['passage','AME-P-M01 · Chasse subjective','native-jungle-mobile-rest'],
    ['gantelet','AME-P-M01 · Gantelet Jungle','native-jungle-mobile-jungle'],
    ['bouclier','AME-P-M01 · Bouclier replié','native-shield-fixed-shield-folded'],
    ['garde','AME-P-M01 · Bouclier déployé','native-shield-fixed-shield-canvas'],
    ['ile','Les Îles · City Hunter en vue mobile','isles-city-launcher-mobile-city-launcher'],
    ['portrait','Les Îles · Commandes tactiles en portrait','isles-alpha-fixed-alpha','isles-alpha-mobile-alpha'],
  ];
  for(const [id,title,source,mobile] of rows){
    const file=source+'.png';
    const old=earlier.captures.find(c=>c.file===file);
    assert.ok(old,file);
    const current=captures.find(c=>c.file===file);
    if(!current)continue;
    const before=verified(previous+file);
    assert.equal(before.sha256,old.sha256);
    assert.deepEqual(old.viewport,current.viewport);
    assert.equal(old.sample.foreground,current.sample.foreground);
    assert.equal(old.sample.mode,current.sample.mode);
    const currentImage=async capture=>{
      const bytes=await readFile(path.join(out,capture.file));
      assert.equal(sha(bytes),capture.sha256);
      return {file:capture.file,sha256:capture.sha256,bytes};
    };
    const pics=[{...before,file:previous+file},await currentImage(current)];
    const more=mobile&&captures.find(c=>c.file===mobile+'.png');
    if(more)pics.push(await currentImage(more));
    const {width:w,height:h}=await sharp(before.bytes).metadata();
    const width=24+(w+16)*pics.length+8,height=h+130;
    const captions=mobile?['AVANT · POSTE FIXE','APRÈS · POSTE FIXE','APRÈS · MOBILE']:['AVANT','APRÈS'];
    const subtitle=id==='garde'?'Canevas natif pendant la garde':'Captures de sessions distinctes';
    const labels=['<text x="24" y="38" font-weight="700" font-size="26">'+title+'</text>',
      '<text x="24" y="66" font-size="16" fill="#b9c9c4">'+subtitle+'   /   '+w+' × '+h+'</text>'];
    const tiles=[];
    for(const [i,pic] of pics.entries()){
      const {width:pw,height:ph}=await sharp(pic.bytes).metadata();
      assert.equal(pw,w,pic.file);assert.equal(ph,h,pic.file);
      const left=24+(w+16)*i;
      labels.push('<text x="'+left+'" y="95" font-size="18" font-weight="700" fill="'+(i?'#ffe0ab':'#b8c2bf')+'">'+captions[i]+'</text>');
      tiles.push({input:pic.bytes,top:108,left});
    }
    const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="#0c1415"/><g fill="#edf3ed" font-family="DejaVu Sans">'+labels.join('')+'</g></svg>');
    const bytes=await sharp(svg).composite(tiles).png().toBuffer(),name='comparatif-'+id+'.png';
    await writeFile(path.join(out,name),bytes);
    report.comparison.sheets.push({file:name,sha256:sha(bytes),sources:pics.map(({file,sha256})=>({file,sha256}))});
  }
}
