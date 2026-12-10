import React, {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {WEAPON_BY_ID,GEAR_BY_ID} from '../../app/game/data';
import {PRODUCED_ARSENAL} from '../../app/game/producedArsenal';
import {defaultSave} from '../../app/game/save';
import {resolveFpsArsenalItemV1,type FpsActiveItemV1} from '../../app/game/fps/fpsArsenalV1';
import {drawFpsHandsV1,fpsHandsAssetPathsV1,resolveFpsHandsLayoutV1,projectFpsHandsPointV1,type FpsHandsFrameV1} from '../../app/game/fps/fpsHandsV1';
import {resolveFpsTargetingPresentationV1} from '../../app/game/fps/fpsTargetingPresentationV1';
import requests from '../../production/fps-lock-arsenal-20261210/source-requests.json';

/** Rendering-only catalogue. No campaign, game simulation, stock, ownership or reward. */
const appearance=defaultSave('2026-12-10T20:10:00.000Z').appearance;
const catalogue=[
  ...Object.keys(WEAPON_BY_ID).map(id=>({key:'weapon:'+id,item:{kind:'weapon',id} as FpsActiveItemV1})),
  ...Object.keys(GEAR_BY_ID).map(id=>({key:'gear:'+id,item:{kind:'gear',id} as FpsActiveItemV1})),
  ...PRODUCED_ARSENAL.map(model=>({key:'model:'+model.id,item:{...model.binding,modelId:model.id} as FpsActiveItemV1})),
].map(row=>{const resolved=resolveFpsArsenalItemV1(row.item,appearance);return{...row,label:resolved?.label??row.key,
  availableStates:[...new Set(['default',...(resolved?.availableStates??[])])],resolved:!!resolved};});
const expected=new Map((requests.requests as readonly {path:string;width:number;height:number;sha256:string;bytes:number}[]).map(r=>[r.path,r]));
const cache=new Map<string,Promise<HTMLImageElement>>(),images=new Map<string,HTMLImageElement>();
let current:unknown=null,lastDiagnostic:unknown=null;
const load=(src:string)=>{let promise=cache.get(src);if(!promise){promise=(async()=>{const image=new Image();image.src=src;await image.decode();const spec=expected.get(src);if(spec&&(image.naturalWidth!==spec.width||image.naturalHeight!==spec.height))throw Error('Registered source dimensions differ: '+src);images.set(src,image);return image;})();cache.set(src,promise);}return promise;};
Object.assign(window,{__fpsLockArsenalGallery:{
  scope:'Technical shared FPS renderer only. Static presentations are not game actions, campaign ownership or successful locks.',
  catalogue:catalogue.map(row=>({key:row.key,label:row.label,item:row.item,availableStates:row.availableStates,resolved:row.resolved})),
  snapshot:()=>structuredClone(current),
  diagnostic:()=>structuredClone(lastDiagnostic),
}});

function Gallery(){
  const [selected,setSelected]=useState(catalogue[0].key),[state,setState]=useState('default');
  const [format,setFormat]=useState('desktop'),[context,setContext]=useState('native'),[aim,setAim]=useState('rest');
  const [status,setStatus]=useState('Chargement…');
  useEffect(()=>{
    let cancelled=false;current=null;
    void(async()=>{
      const row=catalogue.find(r=>r.key===selected)!;
      const activeItem={...row.item,state} as FpsActiveItemV1;
      const resolved=resolveFpsArsenalItemV1(activeItem,appearance);
      const width=format==='desktop'?1280:390,height=format==='desktop'?720:650;
      const canvas=document.querySelector<HTMLCanvasElement>('[data-fps-arsenal-canvas]')!,ctx=canvas.getContext('2d',{willReadFrequently:true})!;
      canvas.width=width;canvas.height=height;
      const vp={x:.5,y:context==='native'?.44:.5},reticle=aim==='rest'?{x:vp.x*width,y:vp.y*height}:{x:width*.72,y:height*.39};
      const targetingPose=resolveFpsTargetingPresentationV1({width,height,seconds:1.25,reticle,worn:true,laserActive:aim!=='rest',plasmaLock:null});
      const frame:FpsHandsFrameV1={appearance,weaponId:activeItem.kind==='weapon'?activeItem.id:'wristblades',
        activeItem,seconds:1.25,attack:0,charge:0,bladeExtension:state==='folded'?0:1,held:true,
        vanishingPoint:vp,targetingPose};
      const assetPaths=resolved?fpsHandsAssetPathsV1(frame):[];
      await Promise.all(assetPaths.map(load));if(cancelled)return;
      ctx.fillStyle='#13201d';ctx.fillRect(0,0,width,height);
      ctx.strokeStyle='#54736a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,vp.y*height);ctx.lineTo(width,vp.y*height);ctx.stroke();
      ctx.fillStyle='#d5e0d7';ctx.font=`${Math.max(10,width/110)}px monospace`;ctx.fillText('GALERIE TECHNIQUE · AUCUNE ACTION / POSSESSION ATTRIBUÉE',12,24);
      ctx.fillText(row.key+' · '+state,12,46);
      const background=ctx.getImageData(0,0,width,height);
      const reference=document.createElement('canvas');reference.width=width;reference.height=height;
      const referenceContext=reference.getContext('2d',{willReadFrequently:true})!;referenceContext.putImageData(background,0,0);
      const repeated=document.createElement('canvas');repeated.width=width;repeated.height=height;
      const repeatedContext=repeated.getContext('2d',{willReadFrequently:true})!;repeatedContext.putImageData(background,0,0);
      const draws:string[]=[];
      const observed=new Proxy(ctx,{get(target,key){const value=Reflect.get(target,key,target);if(key==='drawImage')return(...args:unknown[])=>{const image=args[0];if(image instanceof HTMLImageElement)draws.push(new URL(image.src).pathname);return Reflect.apply(value,target,args);};return typeof value==='function'?value.bind(target):value;},set(target,key,value){return Reflect.set(target,key,value,target);}});
      const layout=resolved?resolveFpsHandsLayoutV1(frame,width,height):null;
      if(resolved){
        drawFpsHandsV1(observed,frame,src=>images.get(src)??null);
        const hidden=new Set(resolved.assetPaths);
        drawFpsHandsV1(referenceContext,frame,src=>hidden.has(src)?null:images.get(src)??null);
        drawFpsHandsV1(repeatedContext,frame,src=>images.get(src)??null);
      }
      else for(const surface of [ctx,referenceContext,repeatedContext]){surface.fillStyle='#e2b77b';surface.font=ctx.font;surface.fillText('SOURCE NATIVE ABSENTE · null explicite, aucun objet inventé',12,80);}
      const aimPixels=layout?{x:layout.aimScreenNormalized.x*width,y:layout.aimScreenNormalized.y*height}:null;
      if(aimPixels)for(const surface of [ctx,referenceContext,repeatedContext]){surface.strokeStyle='#e6e5c1';surface.beginPath();surface.moveTo(aimPixels.x-5,aimPixels.y);surface.lineTo(aimPixels.x+5,aimPixels.y);surface.moveTo(aimPixels.x,aimPixels.y-5);surface.lineTo(aimPixels.x,aimPixels.y+5);surface.stroke();}
      const itemLayouts=layout?.items.map(item=>({id:item.visual.id,mount:item.mount,quad:item.quad.map(p=>projectFpsHandsPointV1(p,layout.camera)),
        muzzle:item.muzzle?projectFpsHandsPointV1(item.muzzle,layout.camera):null,
        boreRear:item.boreRear?projectFpsHandsPointV1(item.boreRear,layout.camera):null,boreCalibrationId:item.boreCalibrationId}))??[];
      const usedModelPaths=[...new Set(draws.filter(src=>resolved?.assetPaths.includes(src)))];
      const actual=ctx.getImageData(0,0,width,height).data,withoutItem=referenceContext.getImageData(0,0,width,height).data,repeatPixels=repeatedContext.getImageData(0,0,width,height).data;
      let sameFrameDifferentPixels=0;
      let differentPixels=0,minX=width,minY=height,maxX=-1,maxY=-1;
      for(let pixel=0;pixel<width*height;pixel++){const at=pixel*4;if(actual[at]!==repeatPixels[at]||actual[at+1]!==repeatPixels[at+1]||actual[at+2]!==repeatPixels[at+2]||actual[at+3]!==repeatPixels[at+3])sameFrameDifferentPixels++;if(actual[at]!==withoutItem[at]||actual[at+1]!==withoutItem[at+1]||actual[at+2]!==withoutItem[at+2]||actual[at+3]!==withoutItem[at+3]){differentPixels++;const x=pixel%width,y=Math.floor(pixel/width);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}}
      const digest=await crypto.subtle.digest('SHA-256',actual);if(cancelled)return;
      const renderSha256=[...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
      current={selected,item:activeItem,requestedState:state,resolved:resolved?{kind:resolved.kind,id:resolved.id,modelId:resolved.modelId,
        source:resolved.source,resolvedState:resolved.resolvedState,usedStateFallback:resolved.usedStateFallback,availableStates:resolved.availableStates}:null,
        width,height,context,aim,aimPixels,aimNormalized:layout?.aimScreenNormalized??null,itemLayouts,
        assetPaths,assets:assetPaths.map(src=>({src,ready:images.get(src)?.complete===true,width:images.get(src)?.naturalWidth,height:images.get(src)?.naturalHeight})),
        drawnImagePaths:[...new Set(draws)],usedModelPaths,drawCalls:draws.length,renderSha256,
        sameFrameControl:{differentPixels:sameFrameDifferentPixels,contexts:{actual:ctx.getContextAttributes(),reference:referenceContext.getContextAttributes(),repeated:repeatedContext.getContextAttributes()},method:'Repeated identical renderer/frame/imageFor/background with consistent readback contexts; must be exactly zero before the masked-item delta can qualify.'},
        itemPixelDifference:{pixels:differentPixels,bounds:differentPixels?{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}:null,
          method:'Same renderer/frame/hands and background; only this item’s closed master/part image sources return null in the numerical reference. Reference is not a game state or a displayed proof image.'},
        scope:'Static technical presentation. No runtime target, lock progression, ownership or game action exists in this gallery.'};
      lastDiagnostic=new URLSearchParams(location.search).has('diagnostic')?{actual:canvas.toDataURL(),withoutItem:reference.toDataURL(),repeated:repeated.toDataURL()}:null;
      // Keep only this presentation's decoded sources. The catalogue has many
      // large masters; retaining all HTMLImageElements would test memory pressure
      // instead of the renderer's closed asset lookup.
      const keep=new Set(assetPaths);for(const src of images.keys())if(!keep.has(src)){images.delete(src);cache.delete(src);}
      setStatus(resolved?'Présentation prête':'Absence de source déclarée');
    })().catch(error=>{if(!cancelled){current={error:String(error),selected};setStatus(String(error));}});
    return()=>{cancelled=true;};
  },[selected,state,format,context,aim]);
  const row=catalogue.find(r=>r.key===selected)!;
  return <main data-fps-arsenal-gallery>
    <style>{'body{margin:0;background:#101916;color:#eef6ef;font:14px system-ui}*{box-sizing:border-box}main{padding:10px}label{display:inline-flex;flex-direction:column;margin:0 12px 10px 0}select{max-width:min(500px,90vw);padding:6px}canvas{display:block;width:min(100%,1280px);height:auto;max-height:none}h1{font-size:18px;margin:0 0 6px}'}</style>
    <h1>Galerie technique du premier plan</h1><p>Ni campagne, ni objets accordés, ni attaques réellement jouées. Les images et modèles sont ceux du registre natif.</p>
    <label>Équipement technique<select value={selected} onChange={event=>{setSelected(event.target.value);setState('default');}}>{catalogue.map(r=><option key={r.key} value={r.key}>{r.key} · {r.label}</option>)}</select></label>
    <label>État visuel natif<select value={state} onChange={event=>setState(event.target.value)}>{row.availableStates.map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Format technique<select value={format} onChange={event=>setFormat(event.target.value)}><option value="desktop">1280×720</option><option value="portrait">390×650</option></select></label>
    <label>Point de fuite<select value={context} onChange={event=>setContext(event.target.value)}><option value="native">Passage natif</option><option value="isles">Îles</option></select></label>
    <label>Présentation de visée<select value={aim} onChange={event=>setAim(event.target.value)}><option value="rest">Repos · point de fuite</option><option value="manual">Visée illustrative décentrée</option></select></label>
    <output data-fps-arsenal-status>{status}</output><canvas data-fps-arsenal-canvas aria-label="Présentation technique du modèle natif" />
  </main>;
}
createRoot(document.getElementById('root')!).render(<Gallery/>);
