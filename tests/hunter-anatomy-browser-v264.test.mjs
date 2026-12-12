import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const root=new URL('../',import.meta.url).pathname;
const entry=`
import React from 'react';import{createRoot}from'react-dom/client';import{flushSync}from'react-dom';
import Face from './app/game/HunterFaceLayer';
import{paintedUserHunterFaceV264,drawUserHunterFaceV264}from'./app/game/userHunterFaceCanvasV264';
import{paintedUserHunterPartV251}from'./app/game/userHunterPartCanvasV251';
import{sampleYautjaFaceV267}from'./app/game/facialPerformanceV267';
import{USER_HUNTER_PARTS,userHunterVariantLayers}from'./app/game/userHunterVariants';
import{solveHunterRig}from'./app/game/hunterRig';
import Rig from'./app/game/HunterRigPreview';
const roots={face:createRoot(document.getElementById('face')),bodies:createRoot(document.getElementById('bodies'))};
const style={position:'absolute',inset:0,width:'100%',height:'100%',transformOrigin:'0 0'};
const look=id=>({presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',skinId:'moss-mottle',
 dreadStyleId:'classic',dreadTintId:'obsidian',biomaskId:null,armorStyleId:'classic',armorTintId:'bronze',
 userVariant:{variantId:id,partOverrides:{mask:null}}});
window.qa={paintedUserHunterPartV251,paintedUserHunterFaceV264,drawUserHunterFaceV264,sampleYautjaFaceV267,USER_HUNTER_PARTS,userHunterVariantLayers,solveHunterRig,look,
 mountFace(appearance,part,performance,phase=0){flushSync(()=>roots.face.render(<Face src={part.src} part={{...part}} placement={{...part.placement}}
 appearance={{...appearance}} performance={performance} style={{...style,transform:'translateX('+phase+'px)'}}/>));},
 bodies(options={}){flushSync(()=>roots.bodies.render(<>{['observations-hornhead','observations-spiked-tail','observations-upgraded'].map(id=><section key={id}><h2>{id}</h2><div className='stage'><Rig
 appearance={options.masks?{...look(id),userVariant:{variantId:id,partOverrides:{mask:id==='observations-hornhead'?'observations-spiked-tail-mask':'observations-hornhead-mask'}}}:look(id)} armorId='scout' weaponIds={[]} showArmor={false} showNativeArmor={false} showGauntlet={false} size='100%'
 framing='contain' pose={options.pose??'idle'} speed={options.pose?180:0} phase={options.pose?.37:0} maskWorn={!!options.masks} facePerformance={sampleYautjaFaceV267({morph:'classic',cue:options.pose?'roar':'idle',cueAt:0,now:options.pose?.6:1})} className='body'/></div></section>)}</>));}};
`;

test('browser: real modular heads keep their source bounds, animate and repaint without resetting on body pose renders',
 {skip:!process.env.CHROMIUM_PATH},async t=>{
 const {chromium}=await import('playwright-core');
 const bundle=await build({stdin:{resolveDir:root,contents:entry,loader:'tsx'},bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',logLevel:'silent',
  plugins:[{name:'case-sensitive-mask-component',setup(builder){builder.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,args.path+(args.path.endsWith('/BiomaskEditions')?'.tsx':'.ts'))}));}}]});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const errors=[],missing=[];
 try{
  const page=await browser.newPage({viewport:{width:1200,height:950},deviceScaleFactor:1});
  page.on('pageerror',error=>errors.push(String(error)));
  await page.route('http://anatomy.local/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/')return route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><style>body{background:#0d1714;color:#e5e6ce;font:14px sans-serif}#faceCrop{height:260px;overflow:hidden}#face{position:relative;width:512px;height:768px;overflow:visible;display:block}#bodies{display:flex}section{width:390px}.stage{height:570px;width:380px}.body{width:100%}h2{font-size:16px}</style><h1>Contrôle du rendu anatomique V264</h1><div id="faceCrop"><div id="face"></div></div><div id="bodies"></div><script src="/bundle.js"></script>`});
   if(path==='/bundle.js')return route.fulfill({contentType:'text/javascript',body:bundle.outputFiles[0].text});
   try{return await route.fulfill({body:await readFile(resolve(root,'public',path.slice(1))),contentType:path.endsWith('.png')?'image/png':path.endsWith('.webp')?'image/webp':path.endsWith('.svg')?'image/svg+xml':'application/octet-stream'});}
   catch{missing.push(path);return route.fulfill({status:404,body:''});}
  });
  await page.goto('http://anatomy.local/');
  const result=await page.evaluate(async()=>{
   const q=window.qa,parts=['observations-hornhead','observations-spiked-tail','observations-upgraded'].map(id=>q.USER_HUNTER_PARTS.find(p=>p.id===id+'-head'));
   const wait=()=>new Promise(resolve=>setTimeout(resolve,70));
   const bytes=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   const changed=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]?1:0),0);
   const raster=source=>{const c=document.createElement('canvas');c.width=256;c.height=384;c.getContext('2d').drawImage(source,0,0,256,384);return c;};
   const output=[];
   for(const part of parts){
    const appearance=q.look(part.variantId),image=new Image();image.src=part.src;await image.decode();
    const neutral=q.sampleYautjaFaceV267({morph:'classic',now:1}),roar=q.sampleYautjaFaceV267({morph:'classic',cue:'roar',cueAt:0,now:.6});
    const calm=bytes(raster(q.paintedUserHunterFaceV264(image,part,appearance,neutral))).slice();
    const long=bytes(raster(q.paintedUserHunterFaceV264(image,part,{...appearance,faceTusksIdV264:'long'},neutral))).slice();
    const voiced=bytes(raster(q.paintedUserHunterFaceV264(image,part,appearance,roar))).slice();
    q.mountFace(appearance,part,neutral);await wait();await wait();
    const canvas=document.querySelector('[data-hunter-face-surface]');
    const domDiff=changed(bytes(canvas),calm);
    const NativeImage=window.Image;let allocations=0;
    window.Image=class extends NativeImage{constructor(...args){super(...args);allocations++;}};
    for(let i=0;i<12;i++){q.mountFace({...appearance}, {...part,placement:{...part.placement}},neutral,i);await wait();}
    window.Image=NativeImage;
    const sameCanvas=canvas===document.querySelector('[data-hunter-face-surface]');
    q.mountFace(appearance,part,roar);await wait();
    const animatedDomDiff=changed(bytes(canvas),voiced);
    const outside={...part,placement:{x:-24,y:-15,width:310,height:150}};
    q.mountFace(appearance,outside,neutral);await wait();await wait();
    const rect=document.querySelector('[data-hunter-face-surface]').getBoundingClientRect();
    output.push({id:part.id,changedTusks:changed(calm,long),changedVoice:changed(calm,voiced),domDiff,animatedDomDiff,
     allocations,sameCanvas,outsideWidth:rect.width,outsideHeight:rect.height});
   }
   const head=parts[2],torso=q.USER_HUNTER_PARTS.find(p=>p.id==='observations-upgraded-torso');
   const images=await Promise.all([head,torso].map(async part=>{const image=new Image();image.src=part.src;await image.decode();return image;}));
   const cutouts=[head,torso].map((part,i)=>q.paintedUserHunterPartV251(images[i],part,q.look('observations-upgraded')));
   const pixels=cutouts.map(c=>bytes(c));let seams=0,tested=0;
   for(let y=285;y<322;y+=3)for(let x=455;x<565;x+=3){
    const hi=((y-0)*images[0].naturalWidth+(x-379))*4,ti=((y-277)*images[1].naturalWidth+(x-332))*4;
    if(pixels[0][hi+3]<250||pixels[1][ti+3]<250)continue;
    tested++;for(let c=0;c<3;c++)if(Math.abs(pixels[0][hi+c]-pixels[1][ti+c])>1)seams++;
   }
   window.seamCheck={tested,seams};
   q.mountFace(q.look(parts[2].variantId),parts[2],q.sampleYautjaFaceV267({morph:'super',now:1}));q.bodies();return output;
  });
  for(const row of result){
   assert.ok(row.changedTusks>100,JSON.stringify(row));assert.ok(row.changedVoice>100,JSON.stringify(row));
   assert.equal(row.domDiff,0,JSON.stringify(row));assert.equal(row.animatedDomDiff,0,JSON.stringify(row));
   assert.equal(row.allocations,0,'pose-only rerenders do not reload the facial bitmap or restart its clock');assert.equal(row.sameCanvas,true);
   assert.ok(Math.abs(row.outsideWidth-620)<.1);assert.ok(Math.abs(row.outsideHeight-300)<.1);
  }
  const seam=await page.evaluate(()=>window.seamCheck);assert.ok(seam.tested>100);assert.equal(seam.seams,0,'head and torso overlap pixels share one skin curve');
  await page.waitForFunction(()=>document.querySelectorAll('#bodies [data-hunter-face-surface][data-ready="true"]').length===3);
  const output=process.env.ANATOMY_V264_OUTPUT??'/tmp/yautja-anatomy-v264';await mkdir(output,{recursive:true});
  await page.screenshot({path:resolve(output,'anatomy-preview.png'),fullPage:true});
  await page.evaluate(()=>window.qa.bodies({pose:'run'}));await page.waitForTimeout(180);
  await page.screenshot({path:resolve(output,'anatomy-run.png'),fullPage:true});
  await page.evaluate(()=>window.qa.bodies({masks:true}));await page.waitForTimeout(240);
  await page.screenshot({path:resolve(output,'anatomy-borrowed-masks.png'),fullPage:true});
  assert.deepEqual(errors,[]);
  t.diagnostic(JSON.stringify({checks:result,seam,missingAssets:[...new Set(missing)],screenshot:resolve(output,'anatomy-preview.png')}));
 }finally{await browser.close();}
});
