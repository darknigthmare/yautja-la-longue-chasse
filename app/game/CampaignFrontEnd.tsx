"use client";
import {recoverAnyArchiveV71} from "./systems/archiveRecoveryV71";
import {useCallback,useEffect,useRef,useState,lazy,Suspense,type ComponentType} from 'react';
import {flushSync} from 'react-dom';
import CampaignMainMenu,{type CampaignMenuEntry} from './CampaignMainMenu';
import { defaultSave, loadSaveWithStatus } from './save';
import {islesHunterLoadoutV268,islesSelectedShipV268} from "./isles/islesHunterLoadoutV268";
import type { SaveGame } from './types';
import { mainMenuModeAccessV81, mainMenuBrowserShipContextV81, type MainMenuGameModeV81 } from './systems/mainMenuModesV81';
import type { ChronicleAccessContext } from './systems/clanChronicle';
import {ARCHIVE_TRANSFER_JOURNAL_KEY} from './systems/archiveTransferGuard';
import {withArchiveTransferLock} from './systems/archiveTransaction';
import {activateCampaignCheckpoint,continueCampaignSlot,createCampaignSlot,createHeirCampaignSlot,prepareHeirCampaignSlotV6,confirmHeirCampaignSlotV6,replaceCampaignSlot,recoverCampaignWorkspace,recoverAsNewCampaignSlot,loadCampaignSlots,migrateLegacyCampaignSlot,recoverCampaignSlot,prepareCampaignSlotImport,importCampaignSlot,CAMPAIGN_SLOT_IDS,type CampaignSlotCatalog,type CampaignSlotId,type CampaignCheckpointId,type CampaignResumeLocation,type CampaignSlotResult} from './systems/campaignSlots';
const Mausoleum=lazy(()=>import("./Mausoleum"));
const BonusModes=lazy(()=>import('./MainMenuBonusModesV81'));
const ClanWarPanelV85=lazy(()=>import('./ClanWarPanelV85'));
// Littéral de build normalisé en "1"/"0" (next.config env, vite define) : SPEE est
// proposé dans le menu principal, sauf construction avec NEXT_PUBLIC_YAUTJA_SPEE=0. La condition
// reste le littéral brut : un littéral faux permet au bundler d'éliminer import(), donc
// aucun chunk SPEE dans une construction à 0. Les bundles autonomes des recettes n'ont
// pas de process Node : la lecture échoue et SPEE reste éteint (cf. buildInfo.ts).
type SpeeSelection={selectedShipId?:string};
let SpeeMode:ComponentType<SpeeSelection & {onExit:()=>void}>|null=null;
try{
 if(process.env.NEXT_PUBLIC_YAUTJA_SPEE==='1')SpeeMode=lazy(()=>import('./spee/SpeeMode').catch(()=>({default:function SpeeUnavailable({onExit}:{onExit:()=>void}){
  return <div role="alert">Module SPEE indisponible. <button onClick={onExit}>Revenir au menu</button></div>;
 }})));
}catch{/* Aucun process Node : SPEE éteint. */}
const SPEE_BUILD=SpeeMode!==null;
const IslesModeV1=lazy(()=>import('./IslesModeV1'));
const RecentSpriteLibraryV85=lazy(()=>import('./RecentSpriteLibraryV85'));
export interface CampaignSessionEntry {slotId:CampaignSlotId;ownerCreatedAt:string;token:string;location:CampaignResumeLocation;menuMode?:MainMenuGameModeV81}
function currentModeCampaign(catalog:CampaignSlotCatalog):SaveGame|null{
 const loaded=loadSaveWithStatus();
 const owner=catalog.slots.find(slot=>slot.id===catalog.activeSlotId&&slot.status==='ready');
 return catalog.status==='ready'&&loaded.loaded&&loaded.failure===null&&owner?.ownerCreatedAt===loaded.save.createdAt?loaded.save:null;
}
export default function CampaignFrontEnd({SessionComponent}:{SessionComponent:ComponentType<{entry:CampaignSessionEntry;onMainMenu:()=>void}>}){
 const [catalog,setCatalog]=useState<CampaignSlotCatalog|null>(null),[entry,setEntry]=useState<CampaignSessionEntry|null>(null),[busy,setBusy]=useState(true),[message,setMessage]=useState<string|null>(null);
 const [mausoleumOpen,setMausoleumOpen]=useState(false);
 const [speeOpen,setSpeeOpen]=useState<SpeeSelection|null>(null);
 const [islesOpen,setIslesOpen]=useState(false);
 const [clanWarOpen,setClanWarOpen]=useState(false),[spritesOpen,setSpritesOpen]=useState(false);
 const [modeCampaign,setModeCampaign]=useState<SaveGame|null>(null),[bonusMode,setBonusMode]=useState<MainMenuGameModeV81|null>(null);
 const [modeContext,setModeContext]=useState<ChronicleAccessContext>({personalShipAvailable:false});
 const [menuEntry,setMenuEntry]=useState<CampaignMenuEntry|undefined>(undefined);
 const alive=useRef(true),operation=useRef(false),generation=useRef(0);
 const refresh=useCallback(async()=>{
  if(operation.current)return;operation.current=true;setBusy(true);
  try{
   let recoveryMessage:string|null=null;
   if(window.localStorage.getItem(ARCHIVE_TRANSFER_JOURNAL_KEY)!==null){
    const recovery=await withArchiveTransferLock(()=>recoverAnyArchiveV71(window.localStorage));
    if(!alive.current)return;
    recoveryMessage=recovery.acquired?recovery.value.message:recovery.reason;
    if(!recovery.acquired||recovery.value.status==='blocked'){setCatalog(loadCampaignSlots());setMessage(recoveryMessage);return;}
   }
   const initial=loadCampaignSlots();let result:CampaignSlotResult|null=null;
   if(initial.legacy==='available')result=await migrateLegacyCampaignSlot();
   if(!alive.current)return;
   const next=result?.catalog??initial;setCatalog(next);const campaign=currentModeCampaign(next);setModeCampaign(campaign);setModeContext(mainMenuBrowserShipContextV81(campaign));setMessage(result?.message??recoveryMessage??(initial.status!=='ready'?`Archives protégées (${initial.failure}). Aucune donnée remplacée.`:null));
  }catch(error){if(alive.current){setCatalog(loadCampaignSlots());setMessage(error instanceof Error?error.message:'Archives locales indisponibles. Aucune donnée modifiée.');}}
  finally{operation.current=false;if(alive.current)setBusy(false);}
 },[]);
 useEffect(()=>{alive.current=true;const task=setTimeout(()=>{void refresh();},0);const changed=()=>{if(!operation.current){const next=loadCampaignSlots();setCatalog(next);const campaign=currentModeCampaign(next);setModeCampaign(campaign);setModeContext(mainMenuBrowserShipContextV81(campaign));}};window.addEventListener('storage',changed);return()=>{alive.current=false;clearTimeout(task);window.removeEventListener('storage',changed);};},[refresh]);
 const showMenu=useCallback(()=>{generation.current++;flushSync(()=>{setEntry(null);setBonusMode(null);});const next=loadCampaignSlots();setCatalog(next);const campaign=currentModeCampaign(next);setModeCampaign(campaign);setModeContext(mainMenuBrowserShipContextV81(campaign));setBusy(false);setMessage(null);},[]);
 const run=useCallback(async(action:(isCurrent:()=>boolean)=>Promise<CampaignSlotResult>,enter:boolean,menuMode?:MainMenuGameModeV81)=>{if(operation.current)return;operation.current=true;setBusy(true);setMessage(null);const request=++generation.current;
  // The old session is removed before any transaction can replace its owner.
  flushSync(()=>setEntry(null));
  try{const result=await action(()=>alive.current&&generation.current===request);if(!alive.current||generation.current!==request)return;setCatalog(result.catalog);setMessage(result.message);if(!enter){const campaign=currentModeCampaign(result.catalog);setModeCampaign(campaign);setModeContext(mainMenuBrowserShipContextV81(campaign));}if(result.ok&&enter&&result.save&&result.slotId&&result.checkpoint){if(menuMode&&!mainMenuModeAccessV81(result.save,mainMenuBrowserShipContextV81(result.save))[menuMode]){setModeCampaign(result.save);setMessage('Le palier de cette campagne a changé. Choisissez à nouveau le mode pour consulter l’avertissement spoilers.');return;}setEntry({slotId:result.slotId,ownerCreatedAt:result.save.createdAt,location:result.checkpoint.resumeLocation,token:`${result.slotId}:${result.save.createdAt}:${request}`,menuMode});}}
  catch(error){if(alive.current&&generation.current===request){setCatalog(loadCampaignSlots());setMessage(error instanceof Error?error.message:'Opération non confirmée. Les données existantes restent protégées.');}}
  finally{operation.current=false;if(alive.current&&generation.current===request)setBusy(false);}
 },[]);
 const openGameMode=useCallback((mode:MainMenuGameModeV81,spoilersConfirmed:boolean)=>{
  if(operation.current||!alive.current)return;
  const next=loadCampaignSlots(),campaign=currentModeCampaign(next),context=mainMenuBrowserShipContextV81(campaign);setCatalog(next);setModeCampaign(campaign);setModeContext(context);
  if(!mainMenuModeAccessV81(campaign,context)[mode]){
   if(!spoilersConfirmed){setMessage('La campagne courante n’a pas encore accès à ce mode. Choisissez à nouveau le mode pour confirmer l’accès anticipé.');return;}
   // No activation/import/owner change is permitted on this branch.
   setBonusMode(mode);setMessage(null);return;
  }
  const slot=next.slots.find(item=>item.id===next.activeSlotId);
  if(!slot?.lastCheckpointId)return;
  void run(()=>continueCampaignSlot(slot.id,{expectedRevision:slot.revision,location:slot.checkpoints.find(checkpoint=>checkpoint.id===slot.lastCheckpointId)?.resumeLocation}),true,mode);
 },[run]);
 const validId=(id:number):id is CampaignSlotId=>CAMPAIGN_SLOT_IDS.includes(id as CampaignSlotId);
 if(bonusMode)return <Suspense fallback={<p role="status">Ouverture du mode libre…</p>}><BonusModes key={bonusMode} mode={bonusMode} settings={modeCampaign?.settings??defaultSave().settings} onExit={showMenu} /></Suspense>;
 if(clanWarOpen)return <Suspense fallback={<p role="status">Ouverture des exercices des clans…</p>}><ClanWarPanelV85 save={modeCampaign??defaultSave()} onClose={()=>setClanWarOpen(false)} /></Suspense>;
 if(speeOpen&&SpeeMode)return <Suspense fallback={<div role="status">Ouverture de SPEE… <button onClick={()=>setSpeeOpen(null)}>Annuler</button></div>}><SpeeMode selectedShipId={speeOpen.selectedShipId} onExit={()=>setSpeeOpen(null)} /></Suspense>;
 if(islesOpen){const campaign=modeCampaign??defaultSave();let shipId,storage=null;try{storage=window.localStorage;shipId=islesSelectedShipV268(campaign,storage);}catch{/* Storage is optional. */}
  return <Suspense fallback={<p role="status">Ouverture de The Isles…</p>}><IslesModeV1 hunter={islesHunterLoadoutV268(campaign,{shipId,storage})} audioSettings={campaign.settings} onExit={()=>setIslesOpen(false)} /></Suspense>;}
 if(spritesOpen)return <Suspense fallback={<p role="status">Ouverture des archives visuelles…</p>}><RecentSpriteLibraryV85 onClose={()=>setSpritesOpen(false)} /></Suspense>;
 if(mausoleumOpen)return <Suspense fallback={<p role="status">Ouverture des archives…</p>}><Mausoleum save={null} source="menu" onExit={()=>setMausoleumOpen(false)} /></Suspense>;
 if(entry)return <SessionComponent key={entry.token} entry={entry} onMainMenu={showMenu} />;
 const menuGeneration=generation.current;
 return <CampaignMainMenu catalog={catalog} busy={busy} message={message} onRefresh={refresh} initialEntry={menuEntry}
  onPrepareSuccession={(id,name,fromSlotId,originId,options)=>{if(!validId(id)||!validId(fromSlotId)||operation.current||!alive.current||generation.current!==menuGeneration)return{ok:false,failure:'save-conflict',message:'Cette session de menu a changé. Relisez le legs.',preview:null};return prepareHeirCampaignSlotV6(id,name,fromSlotId,undefined,originId,options);}}
  onConfirmSuccession={preview=>{if(operation.current||!alive.current||generation.current!==menuGeneration)return;setMenuEntry({section:'campaign',action:'new'});void run(async isCurrent=>{
   const created=await confirmHeirCampaignSlotV6(preview,undefined,{isCurrent});
   if(!created.ok||!created.checkpoint)return created;
   if(!isCurrent())return{...created,ok:false,failure:'save-conflict',message:`L’héritier est conservé dans la partie ${created.slotId}. Revenez au menu pour le reprendre.`};
   const slot=created.catalog.slots.find(item=>item.id===created.slotId)!;
   const activated=await activateCampaignCheckpoint(slot.id,created.checkpoint.id,{expectedRevision:slot.revision});
   return activated.ok?activated:{...activated,message:`L’héritier est déjà conservé dans la partie ${slot.id}, mais son ouverture n’est pas confirmée. Ouvrez « Charger une partie », choisissez la partie ${slot.id}, puis son premier point de reprise. ${activated.message}`};
  },true);}}
  onPrepareImport={(id,serialized)=>{if(!validId(id)||operation.current||!alive.current||generation.current!==menuGeneration)return{ok:false,failure:'save-conflict',message:'Cette session de menu a changé. Revenez au menu et relisez le fichier.',preview:null};return prepareCampaignSlotImport(id,serialized);}}
  onImport={preview=>{if(operation.current||!alive.current||generation.current!==menuGeneration)return;void run(isCurrent=>importCampaignSlot(preview,undefined,{isCurrent,
   readEnforcerResume:async(persistence,active)=>(await import('./HuntCanvas')).isRestorableEnforcerPursuitV5(persistence,active)}),false);}}
  modeAccess={mainMenuModeAccessV81(modeCampaign,modeContext)} onOpenGameMode={(mode,confirmed)=>{setMenuEntry({section:'modes',action:mode});openGameMode(mode,confirmed);}}
  onMausoleum={()=>{setMenuEntry({section:'archives',action:'mausoleum'});setMausoleumOpen(true);}}
  onOpenClanWar={()=>{setMenuEntry({section:'modes',action:'clan-war'});setClanWarOpen(true);}}
  onOpenSpee={SPEE_BUILD?()=>{
   // Même lecture sans adoption ni migration que pour les îles. Ne pas
   // transmettre de sauvegarde ou de port d'écriture au module différé.
   let selectedShipId;
   try{
    const campaign=currentModeCampaign(loadCampaignSlots());
    if(campaign)selectedShipId=islesSelectedShipV268(campaign,window.localStorage);
   }catch{/* Stockage facultatif : SPEE utilisera la classique. */}
   setMenuEntry({section:'main',action:'spee'});setSpeeOpen({selectedShipId});
  }:undefined}
  onOpenIsles={()=>{setMenuEntry({section:'modes',action:'the-isles'});setIslesOpen(true);}} onOpenSprites={()=>{setMenuEntry({section:'archives',action:'sprites'});setSpritesOpen(true);}}
  onCreate={(id,name,originId,heritageFromSlotId,options)=>{if(!validId(id))return;if(heritageFromSlotId!==undefined&&!validId(heritageFromSlotId))return;setMenuEntry({section:'campaign',action:'new'});void run(async()=>{const created=heritageFromSlotId===undefined?await createCampaignSlot(id,name,undefined,originId,options):await createHeirCampaignSlot(id,name,heritageFromSlotId,undefined,originId,options);if(!created.ok||!created.checkpoint)return created;const slot=created.catalog.slots.find(s=>s.id===id)!;return activateCampaignCheckpoint(id,created.checkpoint.id,{expectedRevision:slot.revision});},true);}}
  onContinue={id=>{if(!validId(id))return;const slot=catalog?.slots.find(s=>s.id===id);if(!slot?.lastCheckpointId)return;setMenuEntry({section:'campaign',action:'continue'});void run(()=>catalog?.activeSlotId===id?continueCampaignSlot(id,{expectedRevision:slot.revision,location:slot.checkpoints.find(checkpoint=>checkpoint.id===slot.lastCheckpointId)?.resumeLocation}):activateCampaignCheckpoint(id,slot.lastCheckpointId!,{expectedRevision:slot.revision}),true);}}
  onLoad={(id,checkpointId,expectedRevision)=>{if(!validId(id))return;setMenuEntry({section:'campaign',action:'load'});void run(()=>activateCampaignCheckpoint(id,checkpointId as CampaignCheckpointId,{expectedRevision}),true);}}
  onRecover={id=>{if(validId(id))void run(()=>recoverCampaignSlot(id),false);}}
  onReplace={(id,name,expectedRevision,expectedOwnerCreatedAt,originId,trainingBody)=>{if(validId(id)){setMenuEntry({section:'campaign',action:'new'});void run(()=>replaceCampaignSlot(id,name,{expectedRevision,expectedOwnerCreatedAt,originId,trainingBody}),true);}}}
  onWorkspaceRecover={(id,checkpointId,expectedRevision)=>{if(validId(id)){setMenuEntry({section:'campaign',action:'load'});void run(()=>recoverCampaignWorkspace(id,checkpointId as CampaignCheckpointId,{expectedRevision}),true);}}}
  onRecoverNew={(id,name,originId,trainingBody)=>{if(validId(id)){setMenuEntry({section:'campaign',action:'new'});void run(()=>recoverAsNewCampaignSlot(id,name,undefined,originId,{trainingBody}),true);}}}
 />;
}
