import React, {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {WEAPON_BY_ID,GEAR_BY_ID} from '../../app/game/data';
import {PRODUCED_ARSENAL} from '../../app/game/producedArsenal';
import {defaultSave} from '../../app/game/save';
import {resolveFpsArsenalItemV1,type FpsActiveItemV1} from '../../app/game/fps/fpsArsenalV1';
import {drawFpsHandsV1,fpsHandsAssetPathsV1,resolveFpsHandsLayoutV1,projectFpsHandsPointV1,type FpsHandsFrameV1} from '../../app/game/fps/fpsHandsV1';
import {resolveFpsGripProfileV1} from '../../app/game/fps/fpsGripProfilesV1';
import type {HunterAppearance} from '../../app/game/types';
import {resolveFpsTargetingPresentationV1} from '../../app/game/fps/fpsTargetingPresentationV1';
import requests from '../../production/fps-lock-arsenal-20261210/source-requests.json';

/** Rendering-only grip/POV fixture. No campaign, simulation, stock, ownership, target lock or reward. */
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
Object.assign(window,{__fpsGripsGallery:{
  scope:'Technical shared FPS renderer only. Static presentations are not game actions, campaign ownership or successful locks.',
  catalogue:catalogue.map(row=>({key:row.key,label:row.label,item:row.item,availableStates:row.availableStates,resolved:row.resolved})),
  snapshot:()=>structuredClone(current),
  diagnostic:()=>structuredClone(lastDiagnostic),
}});

function Gallery(){
  const [selected,setSelected]=useState(catalogue[0].key),[state,setState]=useState('default');
  const [family,setFamily]=useState<'classic'|'avp'|'feral'>('classic');
  const [action,setAction]=useState('idle');
  const [format,setFormat]=useState('desktop'),[context,setContext]=useState('native'),[aim,setAim]=useState('rest');
  const [status,setStatus]=useState('Chargement…');
  useEffect(()=>{
    let cancelled=false;current=null;
    void(async()=>{
      const row=catalogue.find(r=>r.key===selected)!;
      const activeItem={...row.item,state} as FpsActiveItemV1;
      const shownAppearance:HunterAppearance={...appearance,bodyMorphId:family==='feral'?'feral':'classic',armorStyleId:family==='avp'?'avp':appearance.armorStyleId};
      const resolved=resolveFpsArsenalItemV1(activeItem,shownAppearance);
      const width=format==='desktop'?1280:390,height=format==='desktop'?720:format==='portrait-short'?608:format==='portrait-tall'?844:650;
      const canvas=document.querySelector<HTMLCanvasElement>('[data-fps-grips-canvas]')!,ctx=canvas.getContext('2d',{willReadFrequently:true})!;
      canvas.width=width;canvas.height=height;
      const vp={x:.5,y:context==='native'?.44:.5},reticle=aim==='rest'?{x:vp.x*width,y:vp.y*height}:{x:width*.72,y:height*.39};
      const targetingPose=resolveFpsTargetingPresentationV1({width,height,seconds:1.25,reticle,worn:true,laserActive:aim!=='rest',plasmaLock:null});
      const frame:FpsHandsFrameV1={appearance:shownAppearance,weaponId:activeItem.kind==='weapon'?activeItem.id:'wristblades',
        activeItem,seconds:1.25,attack:action==='attack'?.5:0,charge:action==='charge'?.75:0,bladeExtension:state==='folded'?0:1,held:action!=='released',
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
        const handSources=new Set([layout?.left.art?.src,layout?.right.art?.src].filter(Boolean));
        const hidden=new Set(assetPaths.filter(src=>!handSources.has(src)));
        const unknownDraws=draws.filter(src=>!assetPaths.includes(src));
        if(unknownDraws.length)throw Error('Renderer used images outside the closed preloaded paths: '+unknownDraws.join(', '));
        drawFpsHandsV1(referenceContext,frame,src=>hidden.has(src)?null:images.get(src)??null);
        drawFpsHandsV1(repeatedContext,frame,src=>images.get(src)??null);
      }
      else for(const surface of [ctx,referenceContext,repeatedContext]){surface.fillStyle='#e2b77b';surface.font=ctx.font;surface.fillText('SOURCE NATIVE ABSENTE · null explicite, aucun objet inventé',12,80);}
      const aimPixels=layout?{x:layout.aimScreenNormalized.x*width,y:layout.aimScreenNormalized.y*height}:null;
      if(aimPixels)for(const surface of [ctx,referenceContext,repeatedContext]){surface.strokeStyle='#e6e5c1';surface.beginPath();surface.moveTo(aimPixels.x-5,aimPixels.y);surface.lineTo(aimPixels.x+5,aimPixels.y);surface.moveTo(aimPixels.x,aimPixels.y-5);surface.lineTo(aimPixels.x,aimPixels.y+5);surface.stroke();}
      const itemLayouts=layout?.items.map(item=>({id:item.visual.id,sourceVisualId:(item as unknown as {sourceVisualId?:string}).sourceVisualId??item.visual.id,mount:item.mount,quad:item.quad.map(p=>projectFpsHandsPointV1(p,layout.camera)),
        pivot:projectFpsHandsPointV1(item.sourcePoint(item.visual.pivot.x,item.visual.pivot.y),layout.camera),
        muzzle:item.muzzle?projectFpsHandsPointV1(item.muzzle,layout.camera):null,
        boreRear:item.boreRear?projectFpsHandsPointV1(item.boreRear,layout.camera):null,boreCalibrationId:item.boreCalibrationId,
        presentation:(item as unknown as {presentation?:string}).presentation??'unclassified',povArtId:(item as unknown as {povArtId?:string|null}).povArtId??null,requiresNewPovArt:(item as unknown as {requiresNewPovArt?:boolean}).requiresNewPovArt??false,
        sourceMirrored:(item as unknown as {sourceMirrored?:boolean}).sourceMirrored??null,handleAlignment:(item as unknown as {handleAlignment?:unknown}).handleAlignment??null,
        coupledPose:(item as unknown as {coupledPose?:unknown}).coupledPose??null}))??[];
      const handSources=new Set([layout?.left.art?.src,layout?.right.art?.src].filter(Boolean));
      const usedModelPaths=[...new Set(draws.filter(src=>assetPaths.includes(src)&&!handSources.has(src)))];
      const semantic=layout as unknown as {gripProfile?:unknown;items?:readonly {presentation?:string;povArtId?:string|null}[]}|null;
      const profile=resolved?resolveFpsGripProfileV1(activeItem,shownAppearance):null;
      const hands=layout?([layout.left,layout.right].map(hand=>{
        const extra=hand as unknown as {requestedRole?:string;artSource?:string;contactBasis?:string;gripFit?:unknown;cutBoundary?:readonly {x:number;y:number;z:number}[]};
        const extraArt=hand.art as unknown as {role?:string;sourceCellId?:string;sourceSha256?:string;profileIds?:readonly string[];cutCorners?:unknown}|null;
        return{side:hand.side,pose:hand.pose,requestedRole:extra.requestedRole??null,artSource:extra.artSource??'unclassified',contactBasis:extra.contactBasis??'unclassified',gripFit:extra.gripFit??null,
          art:hand.art?{src:hand.art.src,crop:hand.art.crop,grip:hand.art.grip,wrist:hand.art.wrist,exit:hand.art.exit,foregroundPolygons:hand.art.foregroundPolygons??[],gripChannel:hand.art.gripChannel??null,interactionTip:hand.art.interactionTip??null,status:hand.art.status,depiction:hand.art.depiction,role:extraArt?.role??null,sourceCellId:extraArt?.sourceCellId??null,sourceSha256:extraArt?.sourceSha256??null,profileIds:extraArt?.profileIds??null,cutCorners:extraArt?.cutCorners??null}:null,
          projectedGrip:projectFpsHandsPointV1(hand.grip,layout.camera),projectedWrist:projectFpsHandsPointV1(hand.wrist,layout.camera),
          projectedExit:hand.exit?.map(point=>projectFpsHandsPointV1(point,layout.camera))??null,
          projectedCutBoundary:extra.cutBoundary?.map(point=>projectFpsHandsPointV1(point,layout.camera))??null};
      })):[];
      const actual=ctx.getImageData(0,0,width,height).data,withoutItem=referenceContext.getImageData(0,0,width,height).data,repeatPixels=repeatedContext.getImageData(0,0,width,height).data;
      let sameFrameDifferentPixels=0;
      let differentPixels=0,centralObjectPixels=0,minX=width,minY=height,maxX=-1,maxY=-1;
      const aimRadius=Math.min(width,height)*.07;
      for(let pixel=0;pixel<width*height;pixel++){const at=pixel*4;if(actual[at]!==repeatPixels[at]||actual[at+1]!==repeatPixels[at+1]||actual[at+2]!==repeatPixels[at+2]||actual[at+3]!==repeatPixels[at+3])sameFrameDifferentPixels++;if(actual[at]!==withoutItem[at]||actual[at+1]!==withoutItem[at+1]||actual[at+2]!==withoutItem[at+2]||actual[at+3]!==withoutItem[at+3]){differentPixels++;const x=pixel%width,y=Math.floor(pixel/width);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);if(aimPixels&&Math.hypot(x-aimPixels.x,y-aimPixels.y)<=aimRadius)centralObjectPixels++;}}
      const digest=await crypto.subtle.digest('SHA-256',actual);if(cancelled)return;
      const renderSha256=[...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
      current={selected,item:activeItem,requestedState:state,resolved:resolved?{kind:resolved.kind,id:resolved.id,modelId:resolved.modelId,
        source:resolved.source,resolvedState:resolved.resolvedState,usedStateFallback:resolved.usedStateFallback,availableStates:resolved.availableStates}:null,
        width,height,format,context,aim,family,action,actionValues:{attack:frame.attack,charge:frame.charge,held:frame.held},aimPixels,aimNormalized:layout?.aimScreenNormalized??null,itemLayouts,
        gripProfile:semantic?.gripProfile??null,independentGripLookup:profile,hands,
        specializedHandCount:hands.filter(hand=>hand.artSource==='specialized').length,
        incompleteHandRoles:hands.filter(hand=>hand.requestedRole&&!['free-open','mounted-relaxed'].includes(hand.requestedRole)&&hand.artSource!=='specialized').map(hand=>({side:hand.side,requestedRole:hand.requestedRole,artSource:hand.artSource})),
        assetPaths,assets:assetPaths.map(src=>({src,ready:images.get(src)?.complete===true,width:images.get(src)?.naturalWidth,height:images.get(src)?.naturalHeight})),
        drawnImagePaths:[...new Set(draws)],usedModelPaths,drawCalls:draws.length,renderSha256,
        sameFrameControl:{differentPixels:sameFrameDifferentPixels,contexts:{actual:ctx.getContextAttributes(),reference:referenceContext.getContextAttributes(),repeated:repeatedContext.getContextAttributes()},method:'Repeated identical renderer/frame/imageFor/background with consistent readback contexts; must be exactly zero before the masked-item delta can qualify.'},
        itemPixelDifference:{pixels:differentPixels,centralSightPicture:{center:aimPixels,radius:aimRadius,changedPixels:centralObjectPixels},bounds:differentPixels?{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}:null,
          method:'Same renderer/frame/hands/background; preloaded image sources distinct from the hands return null in the numerical reference. This does not separate weapons baked into a hand atlas. Reference is not a game state or a displayed proof image.'},
        scope:'Static technical presentation. No runtime target, lock progression, ownership or game action exists in this gallery.'};
      lastDiagnostic=new URLSearchParams(location.search).has('diagnostic')?{actual:canvas.toDataURL(),withoutItem:reference.toDataURL(),repeated:repeated.toDataURL()}:null;
      // Keep only this presentation's decoded sources. The catalogue has many
      // large masters; retaining all HTMLImageElements would test memory pressure
      // instead of the renderer's closed asset lookup.
      const keep=new Set(assetPaths);for(const src of images.keys())if(!keep.has(src)){images.delete(src);cache.delete(src);}
      setStatus(resolved?'Présentation prête':'Absence de source déclarée');
    })().catch(error=>{if(!cancelled){current={error:String(error),selected};setStatus(String(error));}});
    return()=>{cancelled=true;};
  },[selected,state,format,context,aim,family,action]);
  const row=catalogue.find(r=>r.key===selected)!;
  return <main data-fps-grips-gallery>
    <style>{'body{margin:0;background:#101916;color:#eef6ef;font:14px system-ui}*{box-sizing:border-box}main{padding:10px}label{display:inline-flex;flex-direction:column;margin:0 12px 10px 0}select{max-width:min(500px,90vw);padding:6px}canvas{display:block;width:min(100%,1280px);height:auto;max-height:none}h1{font-size:18px;margin:0 0 6px}'}</style>
    <h1>Prises et perspective FPS · banc technique</h1><p>Présentations statiques sans campagne, objets accordés ou attaques réellement jouées. Le choix «default» est un état de catalogue, pas une action native de repos. Une pose générique de secours ne constitue pas un nouveau sprite spécialisé.</p>
    <label>Équipement technique<select value={selected} onChange={event=>{setSelected(event.target.value);setState('default');}}>{catalogue.map(r=><option key={r.key} value={r.key}>{r.key} · {r.label}</option>)}</select></label>
    <label>État visuel natif<select value={state} onChange={event=>setState(event.target.value)}>{row.availableStates.map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Format technique<select value={format} onChange={event=>setFormat(event.target.value)}><option value="desktop">1280×720</option><option value="portrait">390×650</option><option value="portrait-short">390×608</option><option value="portrait-tall">390×844</option></select></label>
    <label>Famille anatomique<select value={family} onChange={event=>setFamily(event.target.value as typeof family)}><option value="classic">Classic</option><option value="avp">AVP</option><option value="feral">Feral</option></select></label>
    <label>Pose illustrative<select value={action} onChange={event=>setAction(event.target.value)}><option value="idle">Tenue statique</option><option value="attack">Progression de frappe illustrative</option><option value="charge">Charge illustrative</option><option value="released">Objet non tenu</option></select></label>
    <label>Point de fuite<select value={context} onChange={event=>setContext(event.target.value)}><option value="native">Passage natif</option><option value="isles">Îles</option></select></label>
    <label>Présentation de visée<select value={aim} onChange={event=>setAim(event.target.value)}><option value="rest">Repos · point de fuite</option><option value="manual">Visée illustrative décentrée</option></select></label>
    <output data-fps-grips-status>{status}</output><canvas data-fps-grips-canvas aria-label="Présentation technique des prises et du modèle natif" />
  </main>;
}
createRoot(document.getElementById('root')!).render(<Gallery/>);
