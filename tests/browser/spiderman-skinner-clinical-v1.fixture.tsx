// @ts-nocheck -- Isolated QA fixture; private host exports are appended only to its in-memory bundle.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HomeworldModularHunter from '../../app/game/HomeworldModularHunter';
import ProstheticsWorkshopPanelV1 from '../../app/game/ProstheticsWorkshopPanelV1';
import BiomaskWorkshopPreviewV2, { biomaskWorkshopIdentityV2 } from '../../app/game/BiomaskWorkshopPreviewV2';
import { drawTraversalAvatarV246, traversalAvatarLayersV246 } from '../../app/game/homeworldTraversalAvatarV246';
import { createModularHunterCanvasRenderer, makeGameState, commandHunterBiomaskV1, updateHunterBiomaskV1,
  createEmptyHunterAssetBank, huntGroundBiomaskColliderV4, drawHuntGroundBiomaskV1, updateProjectiles,
  captureCheckpoint, restoreCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint } from '../../app/game/HuntCanvas';
import { MISSION_BY_ID } from '../../app/game/data';
import { solveHunterRig } from '../../app/game/hunterRig';
import { selectUserHunterVariant, userHunterVariantParts } from '../../app/game/userHunterVariants';
import { playerProstheticsVisualV1 } from '../../app/game/playerProstheticsVisualV1';
import { transactPlayerProstheticsV1, recordPlayerSevereInjuryV1, playerProstheticsSavePatchV1 } from '../../app/game/systems/playerProstheticsV1';
import { defaultSave, writeSaveWithStatus, loadSaveWithStatus } from '../../app/game/save';
import { isBadBloodVariantV1 } from '../../app/game/systems/badBloodContentV1';

// Declared QA setup, not an actual new amputation or campaign unlock. All
// medical commands, writes, frames, mask lifecycle and collisions are real.
const owner = '2026-12-11T12:00:00.000Z', at = '2026-12-11T12:30:00.000Z', key = 'qa-spiderman-clinical-v1';
const ids = ['spiderman-hunter-01','spiderman-hunter-02','spiderman-hunter-03','spiderman-skinner','spiderman-skinner-rat-outfit'];
const presence = { kind: 'homeworld-interior', buildingId: 'clan-lodge', pointId: 'medbay-service', inInteractionRange: true };
const clinical = { ownerCreatedAt: owner, now: at, clanMarks: 80, isBadBlood: false, presence };
// Preserve the two real gameplay slots required by the native compositor.
const loadout = { ...defaultSave(owner).loadout, armorId: 'hunter', gearIds: [] };
const input = () => ({ pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set() });
function initial() {
  const base = defaultSave(owner);
  const severe = transactPlayerProstheticsV1(null, clinical, { id:'fixture-mode', expectedRevision:0, action:'set-mode', mode:'severe' });
  if (!severe.ok) throw Error(severe.message);
  const wound = recordPlayerSevereInjuryV1(severe.state, owner, { id:'declared-leg-fixture',sessionId:'declared-clinical-fixture',
    missionId:'ruins-ancient-guardian',slot:'right-leg',source:'boss-finisher',severity:'severed',at }, { confirmedSevere:true,protectedEncounter:false });
  if (!wound.ok) throw Error(wound.message);
  const save = { ...base, appearance:selectUserHunterVariant(base.appearance,ids[0]), prostheticsV1:wound.state,
    profile:{...base.profile,clanMarks:80} };
  const written = writeSaveWithStatus(save, localStorage, key); if (!written.persisted) throw Error(written.failure);
  return written.save;
}
function Views({ save, facing }) {
  const dom = useRef(null), traversal = useRef(null), hunt = useRef(null);
  const appearance = save.appearance, id = appearance.userVariant.variantId;
  const visual = useMemo(() => playerProstheticsVisualV1(save.prostheticsV1, save.createdAt),[save]);
  const frame = useMemo(() => solveHunterRig({pose:'run',facing,phase:.37,speed:170,worldX:64,worldY:70}),[facing]);
  const stamp = id + ':' + facing + ':' + visual?.revision;
  useEffect(() => {
    let live=true; const paint=()=>{if(!live)return;const g=traversal.current.getContext('2d');g.clearRect(0,0,384,512);
      const state=drawTraversalAvatarV246(g,{appearance,...loadout,prostheticsVisualV1:visual,maskWorn:false},frame);
      traversal.current.dataset.state=JSON.stringify(state);traversal.current.dataset.stamp=stamp;
      traversal.current.dataset.clinical=String(traversalAvatarLayersV246({appearance,...loadout,prostheticsVisualV1:visual},frame).filter(x=>x.prosthesisSide).length);};
    paint();const timer=setInterval(paint,80);return()=>{live=false;clearInterval(timer)};
  },[appearance,visual,frame,stamp]);
  useEffect(()=>{let live=true,owned;hunt.current.replaceChildren();
    createModularHunterCanvasRenderer({appearance,loadout,prostheticsVisualV1:visual,reducedMotion:true}).then(renderer=>{
      owned=renderer;if(!live){renderer.dispose();return;}renderer.render({seconds:1,pose:'run',phase:.37,speed:170,facing,maskWorn:false,rigFrame:frame});
      renderer.canvas.dataset.hunt='';renderer.canvas.dataset.stamp=stamp;renderer.canvas.dataset.missing=JSON.stringify(renderer.missingAssets);hunt.current.replaceChildren(renderer.canvas);
    }).catch(error=>{if(live){hunt.current.dataset.error=error.message;window.__qaErrors.push(error.message)}});
    return()=>{live=false;owned?.dispose()};},[appearance,visual,frame,facing,stamp]);
  useEffect(()=>{window.__qaClinical={id,facing,stamp,visual,marks:save.profile.clanMarks,owner:save.createdAt,dossier:save.prostheticsV1,
    stored:localStorage.getItem(key)};},[save,visual,stamp,id,facing]);
  return <section className="views"><article><h2>Homeworld · corps clinique</h2><div className="frame" data-dom ref={dom}>
    <HomeworldModularHunter appearance={appearance} prostheticsVisualV1={visual} morphId={appearance.bodyMorphId} dreadStyleId={appearance.dreadStyleId}
      showArmor armorId="hunter" weaponIds={[]} gearIds={[]} animated reducedMotion motionPhase={.37} speed={170}
      style={{position:'absolute',left:64,top:70,width:256,height:384,transform:`scaleX(${facing})`}}/>
    </div></article><article><h2>Traversée · tête découverte</h2><canvas data-traversal ref={traversal} width={384} height={512}/></article>
    <article><h2>Chasse · compositeur réel</h2><div data-hunt-holder ref={hunt}/></article></section>;
}
function GroundMask({appearance}) {
  const canvas=useRef(null),part=userHunterVariantParts(appearance).find(p=>p.slot==='mask');
  const identity=part?biomaskWorkshopIdentityV2(part.id):null;
  useEffect(()=>{window.__qaGround=null;if(!part)return;let live=true;const image=new Image();
    image.onload=()=>{if(!live)return;try{
      const base=defaultSave(owner),mission=MISSION_BY_ID['jungle-vey'];
      const create=()=>{const state=makeGameState(mission,base.loadout,base.inventory,'hunter',appearance,false,false,0,base.exploration);
        state.world={...state.world,platforms:[],covers:[],hazards:[],climbables:[]};state.enemies=[];state.boss.active=false;
        state.insertion.patrolIds=[];state.insertion.alertedIds=[];state.insertion.companions=[];state.paused=false;return state;};
      const state=create(),assets=createEmptyHunterAssetBank();assets.hunterUserVariants[part.id]=image;
      if(!commandHunterBiomaskV1(state,{type:'drop'}))throw Error('Native drop refused');state.elapsed+=2;updateHunterBiomaskV1(state,input(),2);
      const collider=huntGroundBiomaskColliderV4(state,assets);if(!collider)throw Error('Selected mask has no collider');
      const paint=()=>{const g=canvas.current.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,384,264);
        g.translate(192-collider.ground.x*3,140-collider.ground.y*3);g.scale(3,3);drawHuntGroundBiomaskV1(g,state,appearance,assets,false);
        const pixels=g.getImageData(0,0,384,264).data;let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>16)visible++;
        canvas.current.dataset.visible=String(visible);canvas.current.dataset.mask=part.id;};paint();
      window.__qaGround={id:part.id,source:part.src,sourceRect:part.sourceRect,collider,condition:state.player.biomaskV1.condition,probe(){
        const centre={x:collider.bounds.x+collider.bounds.width/2,y:collider.bounds.y+collider.bounds.height/2};state.player.x=centre.x+400;
        state.projectiles=[{id:'browser-mask-hit',x:centre.x-100,y:centre.y,velocityX:4000,velocityY:0,radius:2,life:1,damage:17,
          hostile:true,coverGraceSeconds:0,recovery:'none',maxTargetHits:1}];updateProjectiles(state,mission,.05,assets);paint();
        const decoded=deserializeActiveHuntCheckpoint(serializeActiveHuntCheckpoint(captureCheckpoint(state,'resume'),0));
        if(!decoded)throw Error('Actual mask checkpoint rejected');const restored=restoreCheckpoint(create(),decoded.checkpoint,'resume');
        return {id:state.player.biomaskV1.maskId,condition:state.player.biomaskV1.condition,restored:restored.player.biomaskV1,
          current:state.player.biomaskV1,colliderBefore:collider,colliderAfter:huntGroundBiomaskColliderV4(restored,assets)};
      }};
    }catch(error){window.__qaErrors.push(error.message)}};
    image.onerror=()=>{if(live)window.__qaErrors.push('Ground source unavailable: '+part.src)};image.src=part.src;
    return()=>{live=false;image.onload=image.onerror=null};},[appearance,part?.id]);
  return <section className="objects"><article><h2>Masque déposé · collision native</h2>{part?<canvas ref={canvas} data-ground width={384} height={264}/>:<p>Aucun masque équipé dans cette tenue.</p>}</article>
    <article><h2>Atelier · même modèle enregistré</h2>{identity&&<BiomaskWorkshopPreviewV2 identity={identity} condition={100} lost={false}/>}</article></section>;
}
function App() {
  const [save,setSave]=useState(()=>localStorage.getItem(key)?loadSaveWithStatus(localStorage,key).save:initial());
  const [facing,setFacing]=useState(1),[refuse,setRefuse]=useState(false),[locked,setLocked]=useState(false);
  // Skinner's looks are reserved for Bad Bloods: the durable writer keeps them only for a hunter declared one.
  const change=id=>{const result=writeSaveWithStatus({...save,appearance:selectUserHunterVariant(save.appearance,id),
    justice:isBadBloodVariantV1(id)?{...save.justice,declaration:'bad-blood'}:save.justice},localStorage,key);
    if(!result.persisted)throw Error(result.failure);setSave(result.save)};
  const command=input=>{const result=transactPlayerProstheticsV1(save.prostheticsV1,{...clinical,clanMarks:save.profile.clanMarks},input);if(!result.ok)return result;
    const storage={getItem:k=>localStorage.getItem(k),removeItem:k=>localStorage.removeItem(k),setItem:(k,v)=>{if(refuse)throw Error('fixture-quota');localStorage.setItem(k,v)}};
    const written=writeSaveWithStatus({...save,...playerProstheticsSavePatchV1(result,save.profile)},storage,key);
    if(!written.persisted)return {ok:false,message:'Écriture refusée : dossier et marques conservés.'};setSave(written.save);return {ok:true,message:result.message};};
  return <main><h1>Identités · atlas · clinique</h1><p>Fixture des composants réels. Cinq configurations, quatre identités ; art non validé 1:1.</p>
    <nav><select data-variant value={save.appearance.userVariant.variantId} onChange={e=>change(e.target.value)}>{ids.map(id=><option key={id}>{id}</option>)}</select>
      <button data-facing onClick={()=>setFacing(facing*-1)}>Retourner</button><button data-refuse aria-pressed={refuse} onClick={()=>setRefuse(!refuse)}>Refuser l’écriture</button>
      <button data-lock aria-pressed={locked} onClick={()=>setLocked(!locked)}>Suspendre les commandes</button></nav>
    <Views save={save} facing={facing}/><GroundMask appearance={save.appearance}/>
    <aside data-other><HomeworldModularHunter appearance={save.appearance} morphId={save.appearance.bodyMorphId} dreadStyleId={save.appearance.dreadStyleId} animated
      style={{position:'relative',display:'inline-block',width:128,height:192}}/></aside>
    <ProstheticsWorkshopPanelV1 state={save.prostheticsV1} ownerCreatedAt={owner} clanMarks={save.profile.clanMarks} isBadBlood={false}
      presence={presence} disabled={locked} onCommand={command}/>
  </main>;
}
window.__qaErrors=[];createRoot(document.getElementById('root')).render(<App/>);
