"use client";
import {recoverAnyArchiveV71} from "./systems/archiveRecoveryV71";
import {useCallback,useEffect,useLayoutEffect,useRef,useState,lazy,Suspense,type ComponentType} from 'react';
import {flushSync} from 'react-dom';
import CampaignMainMenu,{type CampaignMenuEntry} from './CampaignMainMenu';
import styles from './CampaignMainMenu.module.css';
import {useMenuGamepad} from './useMenuGamepad';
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
const IslesModeV1=lazy(()=>import('./IslesModeV1'));
const RecentSpriteLibraryV85=lazy(()=>import('./RecentSpriteLibraryV85'));
export interface CampaignSessionEntry {slotId:CampaignSlotId;ownerCreatedAt:string;token:string;location:CampaignResumeLocation;menuMode?:MainMenuGameModeV81}
function currentModeCampaign(catalog:CampaignSlotCatalog):SaveGame|null{
 const loaded=loadSaveWithStatus();
 const owner=catalog.slots.find(slot=>slot.id===catalog.activeSlotId&&slot.status==='ready');
 return catalog.status==='ready'&&loaded.loaded&&loaded.failure===null&&owner?.ownerCreatedAt===loaded.save.createdAt?loaded.save:null;
}

function speeEntryEnabled():boolean {
 try { return process.env.NEXT_PUBLIC_YAUTJA_SPEE === '1'; }
 catch { return false; }
}

type SpeeView = 'opening'|'ready'|'unavailable'|'blocked'|null;
type SpeeExit = 'cancel'|'close'|'unmount'|'unsupported'|'timeout'|'import'|'probe'|'start';
type SpeeAttempt = {
 id:number; sequence:number;
 controller?:AbortController;
 timer?:ReturnType<typeof setTimeout>;
 dispose?:()=>Promise<void>;
 closing?:Promise<void>;
 releaseFailed?:boolean;
};

function traceSpee(attempt:SpeeAttempt,phase:string,reason='') {
 // No exception, storage value or player identity in the opt-in diagnostic.
 try { console.debug('[SPEE A02]',attempt.id,++attempt.sequence,performance.now(),phase,reason); }
 catch { /* Diagnostics must never block an exit. */ }
}

function probeSpeeWebGL(attempt:SpeeAttempt):boolean {
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=1;
 const gl=canvas.getContext('webgl2');
 if(!gl)return false;
 let available=false;
 try { available=!gl.isContextLost(); }
 finally {
  // Fail closed even if the driver throws. Never accumulate unconfirmed contexts.
  attempt.releaseFailed=true;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  attempt.releaseFailed=!gl.isContextLost();
 }
 return available&&!attempt.releaseFailed;
}

/** The host owns the only exit, even if the deferred module never arrives. */
function SpeeGate({ready,onClose}:{ready:boolean;onClose:()=>void}) {
 const root=useRef<HTMLElement>(null),button=useRef<HTMLButtonElement>(null);
 useMenuGamepad(root,true,'spee',onClose);
 useLayoutEffect(()=>{button.current?.focus();},[]);
 return <main ref={root} className={styles.root} data-spee-gate={ready?'ready':'opening'} onKeyDown={event=>{
  if(event.defaultPrevented)return;
  if(event.key==='Tab'||(event.repeat&&(event.key==='Enter'||event.key===' ')))event.preventDefault();
  if(event.key==='Escape'&&!event.repeat){event.preventDefault();event.stopPropagation();onClose();}
 }}>
  <div className={styles.backdrop}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="spee-title" aria-describedby="spee-status">
   <p className={styles.eyebrow}>Modes de jeu · expérimental</p>
   <h2 id="spee-title">Exploration SPEE</h2>
   <p id="spee-status" role="status">{ready?'Session temporaire · aucun monde chargé':'Vérification de la disponibilité…'}</p>
   <div className={styles.dialogActions}><button ref={button} type="button" data-spee-close onClick={onClose}>{ready?'Fermer et revenir':'Annuler et revenir'}</button></div>
  </section></div>
 </main>;
}

/** Own the exclusive menu, its independent screens and the active campaign session. */
export default function CampaignFrontEnd({SessionComponent}:{SessionComponent:ComponentType<{entry:CampaignSessionEntry;onMainMenu:()=>void}>}){
 const [catalog,setCatalog]=useState<CampaignSlotCatalog|null>(null),[entry,setEntry]=useState<CampaignSessionEntry|null>(null),[busy,setBusy]=useState(true),[message,setMessage]=useState<string|null>(null);
 const [mausoleumOpen,setMausoleumOpen]=useState(false);
 const [islesOpen,setIslesOpen]=useState(false);
 const [clanWarOpen,setClanWarOpen]=useState(false),[spritesOpen,setSpritesOpen]=useState(false);
 const [modeCampaign,setModeCampaign]=useState<SaveGame|null>(null),[bonusMode,setBonusMode]=useState<MainMenuGameModeV81|null>(null);
 const [modeContext,setModeContext]=useState<ChronicleAccessContext>({personalShipAvailable:false});
 const [menuEntry,rememberMenuEntry]=useState<CampaignMenuEntry|undefined>(undefined);
 const alive=useRef(true),operation=useRef(false),generation=useRef(0);
 const spee=useRef<SpeeAttempt|null>(null);
 const [speeView,setSpeeView]=useState<SpeeView>(null);
 const closeSpee=useCallback((attempt:SpeeAttempt,reason:SpeeExit)=>{
  if(attempt.closing||spee.current!==attempt)return attempt.closing;
  const closingGeneration=++generation.current;
  const failed=reason!=='cancel'&&reason!=='close'&&reason!=='unmount';
  // Reserve the single cleanup before abort invokes any synchronous listeners.
  // Neither a pending import nor start owns the right to delay the return.
  attempt.closing=Promise.resolve().then(async()=>{
   try { await attempt.dispose?.(); }
   catch { attempt.releaseFailed=true; }
   attempt.dispose=undefined;
   if(attempt.releaseFailed)traceSpee(attempt,'error','release');
   else traceSpee(attempt,'disposed');
   if(spee.current!==attempt)return;
   spee.current=null;
   if(!alive.current||generation.current!==closingGeneration)return;
   setSpeeView(attempt.releaseFailed?'blocked':failed?'unavailable':null);
   traceSpee(attempt,'menu');
  });
  clearTimeout(attempt.timer);
  traceSpee(attempt,failed?'error':reason,reason);
  attempt.controller?.abort();
  return attempt.closing;
 },[]);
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
 useEffect(()=>{
  alive.current=true;
  const task=setTimeout(()=>{void refresh();},0);
  const changed=()=>{if(!operation.current){const next=loadCampaignSlots();setCatalog(next);const campaign=currentModeCampaign(next);setModeCampaign(campaign);setModeContext(mainMenuBrowserShipContextV81(campaign));}};
  window.addEventListener('storage',changed);
  return()=>{
   alive.current=false;
   clearTimeout(task);
   window.removeEventListener('storage',changed);
   if(spee.current)void closeSpee(spee.current,'unmount');
  };
 },[refresh,closeSpee]);
 const showMenu=useCallback(()=>{generation.current++;flushSync(()=>{setEntry(null);setBonusMode(null);});const next=loadCampaignSlots();setCatalog(next);const campaign=currentModeCampaign(next);setModeCampaign(campaign);setModeContext(mainMenuBrowserShipContextV81(campaign));setBusy(false);setMessage(null);},[]);
 const run=useCallback(async(action:(isCurrent:()=>boolean)=>Promise<CampaignSlotResult>,enter:boolean,menuMode?:MainMenuGameModeV81)=>{if(operation.current)return;operation.current=true;setBusy(true);setMessage(null);const request=++generation.current;
  // The old session is removed before any transaction can replace its owner.
  flushSync(()=>setEntry(null));
  try{const result=await action(()=>alive.current&&generation.current===request);if(!alive.current||generation.current!==request)return;setCatalog(result.catalog);setMessage(result.message);if(!enter){const campaign=currentModeCampaign(result.catalog);setModeCampaign(campaign);setModeContext(mainMenuBrowserShipContextV81(campaign));}if(result.ok&&enter&&result.save&&result.slotId&&result.checkpoint){if(menuMode&&!mainMenuModeAccessV81(result.save,mainMenuBrowserShipContextV81(result.save))[menuMode]){setModeCampaign(result.save);setMessage('Le palier de cette campagne a changé. Choisissez à nouveau le mode pour consulter l’avertissement spoilers.');return;}setEntry({slotId:result.slotId,ownerCreatedAt:result.save.createdAt,location:result.checkpoint.resumeLocation,token:`${result.slotId}:${result.save.createdAt}:${request}`,menuMode});}}
  catch(error){if(alive.current&&generation.current===request){setCatalog(loadCampaignSlots());setMessage(error instanceof Error?error.message:'Opération non confirmée. Les données existantes restent protégées.');}}
  finally{operation.current=false;if(alive.current&&generation.current===request)setBusy(false);}
 },[]);
 const openGameMode=useCallback((mode:MainMenuGameModeV81,spoilersConfirmed:boolean)=>{
  if(operation.current||!alive.current||spee.current)return;
  const next=loadCampaignSlots(),campaign=currentModeCampaign(next),context=mainMenuBrowserShipContextV81(campaign);setCatalog(next);setModeCampaign(campaign);setModeContext(context);
  if(!mainMenuModeAccessV81(campaign,context)[mode]){
   if(!spoilersConfirmed){setMessage('La campagne courante n’a pas encore accès à ce mode. Choisissez à nouveau le mode pour confirmer l’accès anticipé.');return;}
   // No activation/import/owner change is permitted on this branch.
   generation.current++;setBonusMode(mode);setMessage(null);return;
  }
  const slot=next.slots.find(item=>item.id===next.activeSlotId);
  if(!slot?.lastCheckpointId)return;
  void run(()=>continueCampaignSlot(slot.id,{expectedRevision:slot.revision,location:slot.checkpoints.find(checkpoint=>checkpoint.id===slot.lastCheckpointId)?.resumeLocation}),true,mode);
 },[run]);
 if(bonusMode)return <Suspense fallback={<p role="status">Ouverture du mode libre…</p>}><BonusModes key={bonusMode} mode={bonusMode} settings={modeCampaign?.settings??defaultSave().settings} onExit={showMenu} /></Suspense>;
 if(clanWarOpen)return <Suspense fallback={<p role="status">Ouverture des exercices des clans…</p>}><ClanWarPanelV85 save={modeCampaign??defaultSave()} onClose={()=>setClanWarOpen(false)} /></Suspense>;
 if(islesOpen){const campaign=modeCampaign??defaultSave();let shipId,storage=null;try{storage=window.localStorage;shipId=islesSelectedShipV268(campaign,storage);}catch{/* Storage is optional. */}
  return <Suspense fallback={<p role="status">Ouverture de The Isles…</p>}><IslesModeV1 hunter={islesHunterLoadoutV268(campaign,{shipId,storage})} audioSettings={campaign.settings} onExit={()=>setIslesOpen(false)} /></Suspense>;}
 if(spritesOpen)return <Suspense fallback={<p role="status">Ouverture des archives visuelles…</p>}><RecentSpriteLibraryV85 onClose={()=>setSpritesOpen(false)} /></Suspense>;
 if(mausoleumOpen)return <Suspense fallback={<p role="status">Ouverture des archives…</p>}><Mausoleum save={null} source="menu" onExit={()=>setMausoleumOpen(false)} /></Suspense>;
 if(entry)return <SessionComponent key={entry.token} entry={entry} onMainMenu={showMenu} />;
 const menuGeneration=generation.current;
 if(speeView==='opening'||speeView==='ready')return <SpeeGate ready={speeView==='ready'} onClose={()=>{
  const attempt=spee.current;
  if(attempt?.id===menuGeneration)void closeSpee(attempt,speeView==='ready'?'close':'cancel');
 }}/>;

 // Invalidate callbacks from this menu before yielding it to another owner.
 const currentMenu=()=>alive.current&&!busy&&!operation.current&&!spee.current&&menuGeneration===generation.current;
 const validId=(id:number):id is CampaignSlotId=>currentMenu()&&CAMPAIGN_SLOT_IDS.includes(id as CampaignSlotId);
 const setMenuEntry=(target:CampaignMenuEntry)=>{
  if(!currentMenu())return false;
  rememberMenuEntry(target);
  return true;
 };
 const openPanel=(target:CampaignMenuEntry,show:(open:boolean)=>void)=>{
  if(!setMenuEntry(target))return;
  generation.current++;
  show(true);
 };
 const enabled=speeView!=='blocked'&&speeEntryEnabled();
 async function openSpee(){
  if(!enabled||!currentMenu())return;
  const attempt:SpeeAttempt={id:++generation.current,sequence:0};
  spee.current=attempt;
  const stale=()=>{
   if(alive.current&&spee.current===attempt&&generation.current===attempt.id&&!attempt.closing&&!attempt.controller?.signal.aborted)return false;
   traceSpee(attempt,'late-ignored');
   return true;
  };
  traceSpee(attempt,'open');
  flushSync(()=>{rememberMenuEntry({section:'modes',action:'spee'});setSpeeView('opening');});
  let stage:SpeeExit='unsupported';
  try {
   if(stale())return;
   if(typeof window==='undefined'||typeof document==='undefined'||typeof document?.createElement!=='function'||
      typeof AbortController!=='function'||typeof WebGL2RenderingContext!=='function'){
    return closeSpee(attempt,'unsupported');
   }
   attempt.controller=new AbortController();
   attempt.timer=setTimeout(()=>{void closeSpee(attempt,'timeout');},15_000);
   stage='import';
   traceSpee(attempt,'import-request');
   const core=await import('./spee/core/entryA02');
   if(stale())return;
   stage='probe';
   traceSpee(attempt,'probe');
   const availability=core.checkSpeeAvailability(()=>probeSpeeWebGL(attempt));
   if(stale())return;
   if(!availability.ok)return closeSpee(attempt,'probe');
   stage='start';
   const session=core.createTemporarySpeeSession();
   attempt.dispose=()=>session.dispose();
   if(stale())return;
   await session.start(attempt.controller.signal);
   if(stale())return;
   clearTimeout(attempt.timer);
   setSpeeView('ready');
   traceSpee(attempt,'ready');
  }catch{
   if(!stale())return closeSpee(attempt,stage);
  }
 }
 const notice=speeView==='blocked'?'SPEE indisponible · libération non confirmée. Vous pouvez continuer la campagne.':
  speeView==='unavailable'&&menuEntry?.action==='spee'?'SPEE indisponible · vous pouvez continuer la campagne.':null;
 return <CampaignMainMenu catalog={catalog} busy={busy} message={notice?[message,notice].filter(Boolean).join(' '):message} onRefresh={()=>{if(currentMenu())void refresh();}} initialEntry={menuEntry}
  onOpenSpee={enabled?openSpee:undefined}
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
  modeAccess={mainMenuModeAccessV81(modeCampaign,modeContext)} onOpenGameMode={(mode,confirmed)=>{if(setMenuEntry({section:'modes',action:mode}))openGameMode(mode,confirmed);}}
  onMausoleum={()=>openPanel({section:'archives',action:'mausoleum'},setMausoleumOpen)}
  onOpenClanWar={()=>openPanel({section:'modes',action:'clan-war'},setClanWarOpen)}
  onOpenIsles={()=>openPanel({section:'modes',action:'the-isles'},setIslesOpen)}
  onOpenSprites={()=>openPanel({section:'archives',action:'sprites'},setSpritesOpen)}
  onCreate={(id,name,originId,heritageFromSlotId,options)=>{if(!validId(id))return;if(heritageFromSlotId!==undefined&&!validId(heritageFromSlotId))return;setMenuEntry({section:'campaign',action:'new'});void run(async()=>{const created=heritageFromSlotId===undefined?await createCampaignSlot(id,name,undefined,originId,options):await createHeirCampaignSlot(id,name,heritageFromSlotId,undefined,originId,options);if(!created.ok||!created.checkpoint)return created;const slot=created.catalog.slots.find(s=>s.id===id)!;return activateCampaignCheckpoint(id,created.checkpoint.id,{expectedRevision:slot.revision});},true);}}
  onContinue={id=>{if(!validId(id))return;const slot=catalog?.slots.find(s=>s.id===id);if(!slot?.lastCheckpointId)return;setMenuEntry({section:'campaign',action:'continue'});void run(()=>catalog?.activeSlotId===id?continueCampaignSlot(id,{expectedRevision:slot.revision,location:slot.checkpoints.find(checkpoint=>checkpoint.id===slot.lastCheckpointId)?.resumeLocation}):activateCampaignCheckpoint(id,slot.lastCheckpointId!,{expectedRevision:slot.revision}),true);}}
  onLoad={(id,checkpointId,expectedRevision)=>{if(!validId(id))return;setMenuEntry({section:'campaign',action:'load'});void run(()=>activateCampaignCheckpoint(id,checkpointId as CampaignCheckpointId,{expectedRevision}),true);}}
  onRecover={id=>{if(validId(id))void run(()=>recoverCampaignSlot(id),false);}}
  onReplace={(id,name,expectedRevision,expectedOwnerCreatedAt,originId,trainingBody)=>{if(validId(id)){setMenuEntry({section:'campaign',action:'new'});void run(()=>replaceCampaignSlot(id,name,{expectedRevision,expectedOwnerCreatedAt,originId,trainingBody}),true);}}}
  onWorkspaceRecover={(id,checkpointId,expectedRevision)=>{if(validId(id)){setMenuEntry({section:'campaign',action:'load'});void run(()=>recoverCampaignWorkspace(id,checkpointId as CampaignCheckpointId,{expectedRevision}),true);}}}
  onRecoverNew={(id,name,originId,trainingBody)=>{if(validId(id)){setMenuEntry({section:'campaign',action:'new'});void run(()=>recoverAsNewCampaignSlot(id,name,undefined,originId,{trainingBody}),true);}}}
 />;
}
