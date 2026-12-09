import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const entry = `
import React from 'react'; import {createRoot} from 'react-dom/client'; import {flushSync} from 'react-dom';
import Surface from './app/game/UserHunterPaintedSurfaceV251';
import * as paint from './app/game/userHunterPartCanvasV251';
import * as colors from './app/game/userHunterColors';
import {prepareNativeHunterColorMaterial} from './app/game/hunterNativeColorCanvas';
import {clearVisionCanvasCache,createVisionCanvasContext,visionCanvasStats} from './app/game/visionCanvas';
const root=createRoot(document.getElementById('rig'));
window.qa={...paint,...colors,prepareNativeHunterColorMaterial,clearVisionCanvasCache,createVisionCanvasContext,visionCanvasStats,
render(appearance,part,offset=0){flushSync(()=>root.render(<Surface appearance={appearance} part={part} slot="user-variant-head"
style={{transform:'matrix(1,0,0,1,'+offset+',0)',opacity:.7}}
base={<img data-original-part src={part.src} style={{position:'absolute',left:part.placement.x,top:part.placement.y,width:part.placement.width,height:part.placement.height}}/>}/>));}};
`;

// Contract-only coverage remains runnable without private art or a browser.
test('the unified surface respects per-slot original, custom, shared and carried-weapon bindings', async () => {
  const built = await build({stdin:{resolveDir:root,loader:'ts',contents:`
export * from './app/game/userHunterPartCanvasV251';export * from './app/game/userHunterColors';
`},bundle:true,packages:'external',platform:'node',format:'cjs',write:false,logLevel:'silent'});
  const loaded={exports:{}};
  new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),loaded,loaded.exports);
  const m=loaded.exports, part={slot:'head',placement:{x:-20,y:-10,width:310,height:96}};
  const appearance={presetId:'custom',biomaskId:'jungle',piecesV146:{},chromaticsV113:{skinHex:'#668833'},
    skinPatternIdV146:'stripes',userVariant:{variantId:'qa',partOverrides:{},slotColors:{head:null}}};
  assert.equal(m.userHunterPartNeedsComposedSurfaceV251(part,appearance),false);
  assert.equal(m.paintedUserHunterPartV251({},part,appearance),null);
  const custom={...appearance,userVariant:{...appearance.userVariant,slotColors:{head:{primary:'#cc3344',secondary:null,accent:null}}}};
  assert.equal(m.userHunterPartNeedsComposedSurfaceV251(part,custom),true);
  assert.equal(m.userHunterColorDescriptor(custom,part).colors.primary,'#cc3344');
  assert.equal(m.userHunterPartNeedsComposedSurfaceV251('head',custom),true);
  const weapon={...part,carriedWeaponEntryId:'qa-caster'};
  assert.equal(m.userHunterColorDescriptor(custom,weapon).channel,'armor');
  assert.equal(m.userHunterPartSkinPatternV251(weapon,custom),null);
  const maskMaterialId='phg-study-v131-alpha-ogre-biomask';
  const mask=m.userHunterColorDescriptor({...appearance,chromaticsV113:{maskMaterialId}},{...part,slot:'mask'});
  assert.equal(mask.chromatics?.maskMaterialId,null,'a mask-ineligible material is not loaded by the new compositor');
  const allowed=m.userHunterColorDescriptor({...appearance,presetId:'alpha',biomaskId:'feral',chromaticsV113:{maskMaterialId}}, {...part,slot:'mask'});
  assert.equal(allowed.chromatics?.maskMaterialId,maskMaterialId,'an eligible mask keeps its material');
});

test('browser: slot overrides, motifs, native bounds, alpha, delayed material and animation/vision caches compose together',
  {skip:!process.env.CHROMIUM_PATH}, async t => {
  const {chromium}=await import('playwright-core');
  const built=await build({stdin:{contents:entry,resolveDir:root,loader:'tsx'},bundle:true,platform:'browser',format:'iife',jsx:'automatic',write:false,logLevel:'silent'});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--disable-gpu']});
  let releaseMaterial;const gate=new Promise(resolve=>{releaseMaterial=resolve;});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:900,height:600},deviceScaleFactor:1});
    page.on('pageerror',error=>errors.push(String(error)));
    await page.route('http://paint-integration.local/**',async route=>{
      const path=new URL(route.request().url()).pathname;
      if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{margin:0}#rig{position:absolute;left:100px;top:80px;width:256px;height:384px}</style><div id="rig"></div><script src="/bundle.js"></script>'});
      if(path==='/bundle.js')return route.fulfill({contentType:'text/javascript',body:built.outputFiles[0].text});
      if(path==='/game/assets/v113/phg/skin_shatter_demon_provisoire.png'){
        await gate;
        return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#d5b943"/><path d="M0 0H16V16H0ZM16 16H32V32H16Z" fill="#234b21"/></svg>'});
      }
      throw new Error('Unexpected image request: '+path);
    });
    await page.goto('http://paint-integration.local/');
    const basics=await page.evaluate(async()=>{
      const q=window.qa,source=document.createElement('canvas');source.width=513;source.height=96;
      const ctx=source.getContext('2d');
      for(let x=0;x<source.width;x++){const shade=35+Math.round(x/512*185);ctx.fillStyle='rgba('+shade+','+shade+','+shade+','+(x%41===0?.4:1)+')';ctx.fillRect(x,0,1,96);}
      ctx.clearRect(230,30,30,22);
      const image=new Image();image.src=source.toDataURL();await image.decode();
      const part={id:'qa-native-crop',src:image.src,slot:'head',placement:{x:-24,y:-26,width:310,height:96}};
      const base={presetId:'custom',biomaskId:'jungle',chromaticsV113:{},piecesV146:{},skinPatternIdV146:null,
        userVariant:{variantId:'qa',partOverrides:{}}};
      const common={...base,piecesV146:{skin:{primary:'#3f759e',secondary:null,accent:null,light:null}}};
      const custom={...common,skinPatternIdV146:'stripes',userVariant:{...base.userVariant,slotColors:{head:{primary:'#bb662f',secondary:'#224466',accent:null}}}};
      const original={...custom,userVariant:{...base.userVariant,slotColors:{head:null}}};
      const bytes=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
      const alpha=bytes(source);
      const alphaErrors=c=>bytes(c).reduce((n,v,i)=>n+(i%4===3&&v!==alpha[i]?1:0),0);
      const inherited=q.paintedUserHunterPartV251(image,part,common),painted=q.paintedUserHunterPartV251(image,part,custom);
      let allocations=0;const NativeImage=window.Image;
      window.Image=class extends NativeImage{constructor(...a){super(...a);allocations++;}};
      q.render(base,part);await new Promise(requestAnimationFrame);const untouchedAllocations=allocations;
      const untouchedCanvasCount=document.querySelectorAll('canvas').length;
      window.Image=NativeImage;
      const drawn=document.createElement('canvas');drawn.width=700;drawn.height=400;
      const expected=document.createElement('canvas');expected.width=700;expected.height=400;
      const matrix={a:1,b:0,c:0,d:1,e:40,f:60};
      q.drawPaintedUserHunterLayerV251(drawn.getContext('2d'),image,{part,matrix},custom);
      expected.getContext('2d').drawImage(painted,16,34,310,96);
      window.fixture={source,image,part,base,custom,bytes,same,alphaErrors,painted};
      return {untouchedAllocations,untouchedCanvasCount,plainIsNull:q.paintedUserHunterPartV251(image,part,base)===null,
        originalIsNull:q.paintedUserHunterPartV251(image,part,original)===null,
        nativeSize:[painted.width,painted.height],alphaErrors:alphaErrors(painted),
        localChangesPixels:!same(bytes(inherited),bytes(painted)),drawPreservesPlacement:same(bytes(drawn),bytes(expected)),
        cacheHit:q.paintedUserHunterPartV251(image,part,JSON.parse(JSON.stringify(custom)))===painted};
    });
    assert.deepEqual(basics.nativeSize,[513,96]);
    assert.equal(basics.untouchedAllocations,0);assert.equal(basics.untouchedCanvasCount,0);
    assert.equal(basics.alphaErrors,0);
    for(const key of ['plainIsNull','originalIsNull','localChangesPixels','drawPreservesPlacement','cacheHit'])assert.equal(basics[key],true,key);
    await page.evaluate(()=>{
      const f=window.fixture;f.material={...f.custom,chromaticsV113:{skinMaterialId:'phg-shatter-demon-study'}};
      f.beforeMaterial=window.qa.paintedUserHunterPartV251(f.image,f.part,f.material);
      window.qa.render(f.material,f.part);
    });
    await page.waitForFunction(()=>document.querySelector('canvas[data-user-painted-surface-v251="loading"]'));
    releaseMaterial();
    await page.waitForFunction(()=>document.querySelector('canvas[data-user-painted-surface-v251="ready"]'));
    const final=await page.evaluate(async()=>{
      const q=window.qa,f=window.fixture,painted=q.paintedUserHunterPartV251(f.image,f.part,f.material);
      const canvas=document.querySelector('canvas[data-user-painted-surface-v251="ready"]');
      const bounds=canvas.getBoundingClientRect(),rig=document.getElementById('rig').getBoundingClientRect();
      const NativeImage=window.Image;let allocations=0;
      window.Image=class extends NativeImage{constructor(...a){super(...a);allocations++;}};
      const before=f.bytes(canvas),beforeTransform=canvas.parentElement.style.transform;
      try{for(let frame=1;frame<=24;frame++){q.render(JSON.parse(JSON.stringify(f.material)),f.part,frame);await new Promise(requestAnimationFrame);}}
      finally{window.Image=NativeImage;}
      const spectral=document.createElement('canvas');spectral.width=700;spectral.height=400;
      q.clearVisionCanvasCache();const vision=q.createVisionCanvasContext(spectral.getContext('2d'),'thermal');
      const layer={part:f.part,matrix:{a:1,b:0,c:0,d:1,e:40,f:60}};
      for(let frame=0;frame<20;frame++)q.drawPaintedUserHunterLayerV251(vision,f.image,layer,f.material);
      const stats=q.visionCanvasStats();
      return{nativeSize:[canvas.width,canvas.height],domParity:f.same(f.bytes(canvas),f.bytes(painted)),
        alphaErrors:f.alphaErrors(painted),materialChangesPixels:!f.same(f.bytes(painted),f.bytes(f.beforeMaterial)),
        domBounds:[bounds.x-rig.x,bounds.y-rig.y,bounds.width,bounds.height],
        imageAllocationsDuring24Frames:allocations,sameCanvas:canvas===document.querySelector('canvas[data-user-painted-surface-v251="ready"]'),
        samePixels:f.same(before,f.bytes(canvas)),poseMoved:canvas.parentElement.style.transform!==beforeTransform,
        visionRasterizations:stats.rasterizations,visionCacheHits:stats.cacheHits};
    });
    assert.deepEqual(final.nativeSize,[513,96]);assert.deepEqual(final.domBounds,[-24,-26,310,96]);
    assert.equal(final.alphaErrors,0);assert.equal(final.imageAllocationsDuring24Frames,0);
    for(const key of ['domParity','materialChangesPixels','sameCanvas','samePixels','poseMoved'])assert.equal(final[key],true,key);
    assert.equal(final.visionRasterizations,1);assert.equal(final.visionCacheHits,19);
    assert.deepEqual(errors,[]);
    const report={basics,final,pageErrors:errors,scope:'Synthetic source exercises real DOM, color, pattern and vision compositors; no artistic or full-game qualification.'};
    if(process.env.YAUTJA_PAINT_REPORT_PATH){
      const reportPath=resolve(root,process.env.YAUTJA_PAINT_REPORT_PATH);
      await mkdir(dirname(reportPath),{recursive:true});await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
    }
    t.diagnostic(JSON.stringify(report));
  }finally{releaseMaterial();await browser.close();}
});
