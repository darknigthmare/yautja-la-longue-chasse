import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const record=JSON.parse(await readFile(resolve(root,'production/user-body-observations-20261208/spiked-tail/compiled/observations-spiked-tail.json'),'utf8'));
const existing=JSON.parse(await readFile(resolve(root,'app/game/data/userHunterVariants.json'),'utf8'));
const manifest={...existing,variants:[...existing.variants.filter(v=>v.id!==record.variant.id),record.variant],
  parts:[...existing.parts.filter(p=>p.variantId!==record.variant.id),...record.parts]};
const fixturePlugin={name:'additive-palette-fixture',setup(b){b.onLoad({filter:/app\/game\/data\/userHunterVariants\.json$/},()=>({contents:JSON.stringify(manifest),loader:'json'}));}};
const compiled=await build({stdin:{resolveDir:root,contents:`
export * from './app/game/userHunterPartChromaticsV250';
export * from './app/game/userHunterVariants';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/hunterRig';
export * from './app/game/hunterPaletteFiltersV114';
export {HunterRigPreview} from './app/game/HunterRigPreview';
export {defaultSave} from './app/game/save';
`},bundle:true,packages:'external',platform:'node',format:'cjs',jsx:'automatic',write:false,logLevel:'silent',plugins:[fixturePlugin]});
const module={exports:{}};new Function('require','module','exports',compiled.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
const m=module.exports,base=m.defaultSave('2026-12-08T00:00:00.000Z').appearance;
const selection=id=>({...m.selectUserHunterVariant(base,id),piecesV146:{},chromaticsV113:undefined});
const tint=a=>({...a,piecesV146:{skin:{primary:'#3f759e',secondary:null,accent:null,light:null},chest:{primary:'#bf632e',secondary:null,accent:null,light:null}}});
const visual=appearance=>({appearance,armorId:'hunter',weaponIds:[]});
const frame=()=>m.solveHunterRig({pose:'idle',facing:1,phase:0});
const markup=appearance=>renderToStaticMarkup(createElement(m.HunterRigPreview,{...visual(appearance),pose:'idle',phase:0,rigFrame:frame(),maskWorn:true}));

test('old and new user cutouts use the same explicit skin/chest palette ownership in DOM and Canvas',()=>{
  for(const id of ['series02-rhino-rider','observations-spiked-tail']){
    const appearance=tint(selection(id)),before=JSON.stringify(appearance),layers=m.traversalAvatarLayersV246(visual(appearance),frame());
    const skin=layers.find(p=>p.id===id+'-torso'),chest=layers.find(p=>p.id===id+'-chest');
    assert.deepEqual({channel:skin.channel,piece:skin.piece},{channel:'skin',piece:'skin'});
    assert.deepEqual({channel:chest.channel,piece:chest.piece},{channel:'armor',piece:'chest'});
    const html=markup(appearance);
    assert.match(html,/data-piece-zones-v148="skin"/);assert.match(html,/data-piece-zones-v148="chest"/);
    assert.equal(JSON.stringify(appearance),before);
  }
});

test('native preset filters do not alter an uncoloured user body and removing its mask removes only that slot',()=>{
  const appearance=selection('observations-spiked-tail');
  const changedNative={...appearance,skinId:Object.keys(m.HUNTER_SKIN_FILTERS_V114).at(-1),armorTintId:Object.keys(m.HUNTER_ARMOR_FILTERS_V114).at(-1)};
  const plain=m.traversalAvatarLayersV246(visual(appearance),frame());
  assert.deepEqual(m.traversalAvatarLayersV246(visual(changedNative),frame()),plain);
  assert.ok(plain.every(layer=>layer.filter===undefined));
  assert.doesNotMatch(markup(changedNative),/data-piece-zones-v148=/);
  const mask=m.userHunterVariantParts(appearance).find(p=>p.slot==='mask');assert.ok(mask);
  const unmasked=m.selectUserHunterPart(tint(appearance),'mask',null);
  const after=m.traversalAvatarLayersV246(visual(unmasked),frame());
  assert.equal(after.length,plain.length-1);assert.ok(!after.some(layer=>layer.id===mask.id));
  assert.doesNotMatch(markup(unmasked),/data-rig-slot="user-variant-mask"/);
});

test('browser: explicit skin/chest colours change pixels and match the actual DOM material surfaces',
  {skip:!process.env.CHROMIUM_PATH},async()=>{
    const {chromium}=await import('playwright-core');
    const browserBundle=await build({stdin:{resolveDir:root,loader:'tsx',contents:`
import React from 'react';import{createRoot}from'react-dom/client';import{flushSync}from'react-dom';
import{HunterRigPreview}from'./app/game/HunterRigPreview';
import{defaultSave}from'./app/game/save';import{selectUserHunterVariant,selectUserHunterPart}from'./app/game/userHunterVariants';
import{solveHunterRig}from'./app/game/hunterRig';import{drawTraversalAvatarV246,traversalAvatarLayersV246}from'./app/game/homeworldTraversalAvatarV246';
import{pieceZoneColorsV148,pieceCanvasSourceV148}from'./app/game/hunterPieceZonesV148';
import{HUNTER_SKIN_FILTERS_V114,HUNTER_ARMOR_FILTERS_V114}from'./app/game/hunterPaletteFiltersV114';
const source={...selectUserHunterVariant(defaultSave('2026-12-08T00:00:00.000Z').appearance,'observations-spiked-tail'),piecesV146:{},chromaticsV113:undefined};
const root=createRoot(document.getElementById('dom'));let appearance=source;const canvas=document.getElementById('canvas'),g=canvas.getContext('2d');
window.qa={set(mode){appearance=mode==='native-presets'?{...source,skinId:Object.keys(HUNTER_SKIN_FILTERS_V114).at(-1),armorTintId:Object.keys(HUNTER_ARMOR_FILTERS_V114).at(-1)}:mode==='plain'?source:{...source,piecesV146:{skin:{primary:'#3f759e',secondary:null,accent:null,light:null},chest:{primary:'#bf632e',secondary:null,accent:null,light:null}}};
if(mode==='unmasked')appearance=selectUserHunterPart(appearance,'mask',null);
flushSync(()=>root.render(<HunterRigPreview appearance={appearance} armorId="hunter" weaponIds={[]} pose="idle" phase={0} maskWorn={true} rigFrame={solveHunterRig({pose:'idle',facing:1,phase:0})}/>));},
render(){g.clearRect(0,0,256,384);return drawTraversalAvatarV246(g,{appearance,armorId:'hunter',weaponIds:[]},solveHunterRig({pose:'idle',facing:1,phase:0}));},
pixels(){return Array.from(g.getImageData(0,0,256,384).data);},
async materialParity(slot){const layer=traversalAvatarLayersV246({appearance,armorId:'hunter',weaponIds:[]},solveHunterRig({pose:'idle',facing:1,phase:0})).find(l=>l.id==='observations-spiked-tail-'+slot);
const image=new Image();image.src=layer.src;await image.decode();const expected=pieceCanvasSourceV148(image,pieceZoneColorsV148(appearance,layer.piece),layer.placement);
const actual=document.querySelector('canvas[data-rig-slot="user-variant-'+slot+'"]');if(!actual||!expected)return false;
const a=actual.getContext('2d').getImageData(0,0,256,384).data,b=expected.getContext('2d').getImageData(0,0,256,384).data;return a.every((v,i)=>v===b[i]);}};
window.qa.set('plain');window.qa.render();
`},bundle:true,format:'iife',platform:'browser',jsx:'automatic',write:false,logLevel:'silent',plugins:[fixturePlugin]});
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--disable-gpu']});
    const errors=[],missing=[];
    try{
      const page=await browser.newPage();page.on('pageerror',e=>errors.push(String(e)));
      await page.route('http://user-colours.local/**',async route=>{
        const path=new URL(route.request().url()).pathname;
        if(path==='/')return route.fulfill({contentType:'text/html',body:'<div id="dom" style="width:256px;height:384px;position:relative"></div><canvas id="canvas" width="256" height="384"></canvas><script src="/qa.js"></script>'});
        if(path==='/qa.js')return route.fulfill({contentType:'text/javascript',body:browserBundle.outputFiles[0].text});
        const file=resolve(root,'public','.'+decodeURIComponent(path));if(!file.startsWith(resolve(root,'public')+sep))return route.fulfill({status:400});
        try{return route.fulfill({body:await readFile(file),contentType:({'.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'})[extname(file)]??'application/octet-stream'});}
        catch{missing.push(path);return route.fulfill({status:404});}
      });
      await page.goto('http://user-colours.local/',{waitUntil:'domcontentloaded'});
      const settle=async()=>{for(let i=0;i<8;i++){await page.waitForTimeout(100);const r=await page.evaluate(()=>window.qa.render());if(r.selected===r.ready)return r;}assert.fail('Selected cutouts did not load');};
      await settle();const plain=await page.evaluate(()=>window.qa.pixels());
      await page.evaluate(()=>window.qa.set('native-presets'));await settle();const untouched=await page.evaluate(()=>window.qa.pixels());assert.deepEqual(untouched,plain);
      await page.evaluate(()=>window.qa.set('tinted'));await settle();
      await page.waitForFunction(()=>!!document.querySelector('canvas[data-rig-slot="user-variant-torso"]')&&!!document.querySelector('canvas[data-rig-slot="user-variant-chest"]'),null,{polling:100});
      const painted=await page.evaluate(()=>window.qa.pixels());const changed=painted.reduce((n,value,i)=>n+Number(value!==plain[i]),0);assert.ok(changed>100);
      const skinParity=await page.evaluate(()=>window.qa.materialParity('torso')),chestParity=await page.evaluate(()=>window.qa.materialParity('chest'));assert.ok(skinParity&&chestParity);
      await page.evaluate(()=>window.qa.set('unmasked'));const unmasked=await settle();assert.equal(unmasked.selected,31);
      assert.equal(await page.locator('[data-rig-slot="user-variant-mask"]').count(),0);
      assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
      const report={nativePresetsPreservePixels:true,changedColourComponents:changed,skinMaterialPixelsIdentical:skinParity,chestMaterialPixelsIdentical:chestParity,removedMaskInBothRenderers:true,missing,pageErrors:errors};
      const directory=resolve(root,'docs/qa/freeroam-modular-20261208');await mkdir(directory,{recursive:true});await writeFile(resolve(directory,'user-part-colours-v250.json'),JSON.stringify(report,null,2)+'\n');
    }finally{await browser.close();}
  });
