import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {WEAPON_BY_ID, GEAR_BY_ID} from '../../app/game/data';
import {PRODUCED_ARSENAL} from '../../app/game/producedArsenal';
import {defaultSave} from '../../app/game/save';
import {resolveFpsArsenalItemV1, type FpsActiveItemV1} from '../../app/game/fps/fpsArsenalV1';
import {drawFpsHandsV1, fpsHandsAssetPathsV1, resolveFpsHandsLayoutV1, projectFpsHandsPointV1, type FpsHandsFrameV1, type FpsHandsPointV1} from '../../app/game/fps/fpsHandsV1';
import {drawFpsBiomaskHudV1, fpsBiomaskHudChargeBarV1, type FpsBiomaskHudFrameV1} from '../../app/game/fps/fpsBiomaskHudV1';
import {resolveFpsTargetingPresentationV1} from '../../app/game/fps/fpsTargetingPresentationV1';
import type {FpsReferenceForegroundV1} from '../../app/game/fps/fpsReferenceViewmodelsV1';
import type {HunterAppearance} from '../../app/game/types';

/** Static renderer input only. These pictures never grant equipment, charge, health or a native action. */
const appearance=defaultSave('2026-12-12T08:30:00.000Z').appearance;
const catalogue=[
  ...Object.keys(WEAPON_BY_ID).map(id=>({key:'weapon:'+id,item:{kind:'weapon',id} as FpsActiveItemV1})),
  ...Object.keys(GEAR_BY_ID).map(id=>({key:'gear:'+id,item:{kind:'gear',id} as FpsActiveItemV1})),
  ...PRODUCED_ARSENAL.map(model=>({key:'model:'+model.id,item:{...model.binding,modelId:model.id} as FpsActiveItemV1})),
].map(row=>{const resolved=resolveFpsArsenalItemV1(row.item,appearance);return{...row,label:resolved?.label??row.key,
  availableStates:[...new Set(['default',...(resolved?.availableStates??[])])],resolved:!!resolved};});
const images=new Map<string,HTMLImageElement>(),loads=new Map<string,Promise<void>>();
const load=(src:string)=>{let promise=loads.get(src);if(!promise){promise=(async()=>{const image=new Image();image.src=src;await image.decode();images.set(src,image);})();loads.set(src,promise);}return promise;};
let current:unknown=null;
Object.assign(window,{__fpsReferenceGallery:{
  scope:'Static reference-composition renderer; no campaign, stock, health, successful lock or accepted native action.',
  catalogue:catalogue.map(row=>({key:row.key,label:row.label,availableStates:row.availableStates,resolved:row.resolved})),
  snapshot:()=>structuredClone(current),
}});

function Gallery(){
  const [selected,setSelected]=useState('weapon:plasma-caster'),[state,setState]=useState('default');
  const [format,setFormat]=useState('reference-4x3'),[family,setFamily]=useState('classic'),[action,setAction]=useState('idle');
  const [aim,setAim]=useState('rest'),[context,setContext]=useState('native'),[status,setStatus]=useState('Chargement…');
  useEffect(()=>{
    let cancelled=false;current=null;
    void(async()=>{
      const row=catalogue.find(value=>value.key===selected)!;
      const activeItem={...row.item,state} as FpsActiveItemV1;
      const shownAppearance:HunterAppearance={...appearance,bodyMorphId:family==='feral'?'feral':'classic',armorStyleId:family==='avp'?'avp':appearance.armorStyleId};
      const resolved=resolveFpsArsenalItemV1(activeItem,shownAppearance);
      const width=format==='reference-4x3'?640:format==='desktop'?1280:390;
      const height=format==='reference-4x3'?480:format==='desktop'?720:844;
      const vanishingPoint={x:.5,y:context==='native'?.44:.5};
      const reticle=aim==='manual'?{x:width*.72,y:height*.39}:{x:width*vanishingPoint.x,y:height*vanishingPoint.y};
      const targetingPose=resolveFpsTargetingPresentationV1({width,height,seconds:1.25,reticle,worn:true,laserActive:aim==='manual',plasmaLock:null});
      const frame:FpsHandsFrameV1={appearance:shownAppearance,weaponId:activeItem.kind==='weapon'?activeItem.id:'wristblades',activeItem,
        seconds:1.25,attack:action==='attack'?.5:0,charge:action==='charge'?.75:0,bladeExtension:state==='folded'?0:1,
        held:action!=='released',vanishingPoint,targetingPose,
        medicalAction:action==='heal'?{kind:'medicomp',phase:'apply',progress:.5}:null};
      const assetPaths=resolved?fpsHandsAssetPathsV1(frame):[];
      await Promise.all(assetPaths.map(load));if(cancelled)return;
      const canvas=document.querySelector<HTMLCanvasElement>('[data-fps-reference-canvas]')!,ctx=canvas.getContext('2d',{willReadFrequently:true})!;
      canvas.width=width;canvas.height=height;
      ctx.fillStyle='#13201d';ctx.fillRect(0,0,width,height);
      ctx.strokeStyle='#54736a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,height*vanishingPoint.y);ctx.lineTo(width,height*vanishingPoint.y);ctx.stroke();
      ctx.fillStyle='#b8c5bd';ctx.font=`${Math.max(8,width/140)}px monospace`;ctx.textAlign='center';ctx.fillText('BANC TECHNIQUE',width*.5,Math.min(170,height*.25));ctx.textAlign='left';
      const background=ctx.getImageData(0,0,width,height),repeat=document.createElement('canvas'),masked=document.createElement('canvas');
      repeat.width=masked.width=width;repeat.height=masked.height=height;
      const repeated=repeat.getContext('2d',{willReadFrequently:true})!,reference=masked.getContext('2d',{willReadFrequently:true})!;
      repeated.putImageData(background,0,0);reference.putImageData(background,0,0);
      const draws:{src:string;crop:number[]}[]=[];
      const observed=new Proxy(ctx,{get(target,key){const value=Reflect.get(target,key,target);if(key==='drawImage')return(...args:unknown[])=>{const image=args[0];if(image instanceof HTMLImageElement)draws.push({src:new URL(image.src).pathname,crop:args.length===9?args.slice(1,5) as number[]:[0,0,image.naturalWidth,image.naturalHeight]});return Reflect.apply(value,target,args);};return typeof value==='function'?value.bind(target):value;},set(target,key,value){return Reflect.set(target,key,value,target);}});
      const layout=resolved?resolveFpsHandsLayoutV1(frame,width,height):null;
      const foreground: FpsReferenceForegroundV1|null=layout?.foreground??null;
      const handSources=new Set([layout?.left.art?.src,layout?.right.art?.src].filter(Boolean));
      const hidden=new Set(foreground?[foreground.src]:assetPaths.filter(src=>!handSources.has(src)));
      let paintReceipt:ReturnType<typeof drawFpsHandsV1>|null=null;
      if(resolved){paintReceipt=drawFpsHandsV1(observed,frame,src=>images.get(src)??null);drawFpsHandsV1(repeated,frame,src=>images.get(src)??null);
        // A missing full sprite intentionally invokes the production fallback.
        // Omit the foreground painter in this numerical control instead of
        // comparing new art against different fallback hands and equipment.
        if(!foreground)drawFpsHandsV1(reference,frame,src=>hidden.has(src)?null:images.get(src)??null);}
      const aimPixels=layout?{x:layout.aimScreenNormalized.x*width,y:layout.aimScreenNormalized.y*height}:reticle;
      const hud:FpsBiomaskHudFrameV1={width,height,maskId:shownAppearance.biomaskId,worn:true,vision:'Vision naturelle',zoom:1,fixed:context==='fixed',reticle:aimPixels,
        health:72,maxHealth:100,energy:80,maxEnergy:100,stamina:60,maxStamina:100,weaponName:resolved?.label??row.key,ammo:null,
        charge:activeItem.kind==='weapon'&&activeItem.id==='plasma-caster'?frame.charge:null,
        chargeWeapon:activeItem.kind==='weapon'&&activeItem.id==='plasma-caster'?'plasma-caster':undefined,heat:null,cloaked:false,targetingPose};
      for(const surface of [ctx,repeated,reference])drawFpsBiomaskHudV1(surface,hud);
      const actual=ctx.getImageData(0,0,width,height).data,control=repeated.getImageData(0,0,width,height).data,without=reference.getImageData(0,0,width,height).data;
      let repeatDifference=0,foregroundDifference=0,minX=width,minY=height,maxX=-1,maxY=-1;
      for(let pixel=0;pixel<width*height;pixel++){const at=pixel*4;
        if(actual[at]!==control[at]||actual[at+1]!==control[at+1]||actual[at+2]!==control[at+2]||actual[at+3]!==control[at+3])repeatDifference++;
        if(actual[at]!==without[at]||actual[at+1]!==without[at+1]||actual[at+2]!==without[at+2]||actual[at+3]!==without[at+3]){foregroundDifference++;const x=pixel%width,y=Math.floor(pixel/width);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}}
      const project=(point:FpsHandsPointV1)=>layout?projectFpsHandsPointV1(point,layout.camera):null;
      const serializedForeground=foreground?{id:foreground.id,mode:foreground.mode,src:foreground.src,width:foreground.width,height:foreground.height,crop:foreground.crop,sourceVisualIds:foreground.sourceVisualIds,
        presentation:foreground.presentation,status:foreground.status,sourceAim:foreground.sourceAim,sourceBore:foreground.sourceBore,framingStatus:foreground.framingStatus,aimPixels:foreground.aimPixels,
        anchorPixels:foreground.anchorPixels,transform:foreground.transform,quad:foreground.quad.map(project),
        hands:Object.entries(foreground.hands).map(([side,hand])=>({side,grip:project(hand.grip),wrist:project(hand.wrist),cutBoundary:hand.cutBoundary.map(project)})),
        boreRear:foreground.boreRear?project(foreground.boreRear):null,muzzle:foreground.muzzle?project(foreground.muzzle):null}:null;
      current={selected,requestedState:state,width,height,format,family,action,aim,context,resolved:resolved?{id:resolved.id,modelId:resolved.modelId,source:resolved.source,resolvedState:resolved.resolvedState,visualIds:resolved.visuals.map(visual=>visual.id)}:null,
        actionValues:{attack:frame.attack,charge:frame.charge,held:frame.held,medicalAction:frame.medicalAction},aimPixels,foreground:serializedForeground,paintReceipt,
        itemLayouts:layout?.items.map(item=>({id:item.visual.id,sourceVisualId:item.sourceVisualId,mount:item.mount,
          presentation:item.presentation,coveredByForeground:item.coveredByForeground??false,
          offscreenByReference:(item as unknown as {offscreenByReference?:boolean}).offscreenByReference??false,src:item.visual.src}))??[],
        assetPaths,legacyHandSources:[...handSources],assets:assetPaths.map(src=>({src,ready:images.get(src)?.complete===true,width:images.get(src)?.naturalWidth,height:images.get(src)?.naturalHeight})),draws,
        sameFrameControl:{differentPixels:repeatDifference},foregroundPixelDifference:{pixels:foregroundDifference,bounds:foregroundDifference?{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}:null,
          scope:foreground?'Same background and HUD with the foreground painter omitted only in the numerical control. Complete foreground includes hands and equipment, not isolated weapon pixels or an alternative game state.':'Legacy item source suppression, distinct from hand sources.'},
        hud:{charge:hud.charge,chargeWeapon:hud.chargeWeapon,bar:fpsBiomaskHudChargeBarV1(hud)},
        scope:'Static illustrative renderer inputs, including medical/charge values; no accepted native treatment, resource or attack.'};
      const keep=new Set(assetPaths);for(const src of images.keys())if(!keep.has(src)){images.delete(src);loads.delete(src);}
      setStatus('Présentation prête');
    })().catch(error=>{if(!cancelled){current={selected,error:String(error)};setStatus(String(error));}});
    return()=>{cancelled=true;};
  },[selected,state,format,family,action,aim,context]);
  const row=catalogue.find(value=>value.key===selected)!;
  return <main data-fps-reference-gallery>
    <style>{'body{margin:0;background:#101916;color:#eef6ef;font:14px system-ui}*{box-sizing:border-box}main{padding:10px}label{display:inline-flex;flex-direction:column;margin:0 12px 10px 0}select{max-width:min(500px,90vw);padding:6px}canvas{display:block;width:min(100%,1280px);height:auto}h1{font-size:18px;margin:0 0 6px}'}</style>
    <h1>Compositions FPS · banc de référence</h1><p>Entrées illustratives sans action native, inventaire, charge acquise ou soin appliqué.</p>
    <label>Équipement technique<select value={selected} onChange={event=>{setSelected(event.target.value);setState('default');}}>{catalogue.map(value=><option key={value.key}>{value.key}</option>)}</select></label>
    <label>État visuel natif<select value={state} onChange={event=>setState(event.target.value)}>{row.availableStates.map(value=><option key={value}>{value}</option>)}</select></label>
    <label>Format technique<select value={format} onChange={event=>setFormat(event.target.value)}><option value="reference-4x3">640×480</option><option value="desktop">1280×720</option><option value="portrait-tall">390×844</option></select></label>
    <label>Famille anatomique<select value={family} onChange={event=>setFamily(event.target.value)}><option value="classic">Classic</option><option value="avp">AVP</option><option value="feral">Feral</option></select></label>
    <label>Pose illustrative<select value={action} onChange={event=>setAction(event.target.value)}><option value="idle">Repos</option><option value="attack">Attaque .5</option><option value="charge">Charge .75</option><option value="heal">Soin application .5</option><option value="released">Objet non tenu</option></select></label>
    <label>Contexte<select value={context} onChange={event=>setContext(event.target.value)}><option value="native">Passage natif</option><option value="isles">Îles</option></select></label>
    <label>Visée<select value={aim} onChange={event=>setAim(event.target.value)}><option value="rest">Point de fuite</option><option value="manual">Décentrée .72/.39</option></select></label>
    <output data-fps-reference-status>{status}</output><canvas data-fps-reference-canvas aria-label="Présentation technique du premier plan FPS" />
  </main>;
}
createRoot(document.getElementById('root')!).render(<Gallery/>);
