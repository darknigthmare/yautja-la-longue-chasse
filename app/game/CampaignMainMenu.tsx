"use client";
/* Existing project bitmap is served unchanged in web and packaged desktop builds. */
/* eslint-disable @next/next/no-img-element */
import TrainingBodyChoiceV214 from './TrainingBodyChoiceV214';
import { TRAINING_ARCHETYPES_V214, type TrainingArchetypeKeyV214 } from './trainingArchetypesV214';
import { LEGACY_DEFAULT_ORIGIN_V151, ORIGINS_V151 } from './systems/originsV151';
import { birthOriginProfileV1 } from './systems/birthOriginsV1';
import {useCallback,useLayoutEffect,useRef,useState,useSyncExternalStore,type KeyboardEvent} from 'react';
import { KILLER_OF_KILLERS_URL, KILLER_OF_KILLERS_RETURN_HASH } from './systems/killerOfKillersDlc';
import {useMenuGamepad} from './useMenuGamepad';
import {menuFocusIndex,type MenuDirection} from './systems/menuNavigation';
import styles from './CampaignMainMenu.module.css';
import GameVersionBadge from './GameVersionBadge';
import MainMenuSceneryV1 from './MainMenuSceneryV1';
import CampaignCoopLobbyPanel from './CampaignCoopLobbyPanel';
import {openCloudAccountV71} from './CloudAccountV71';
import { MAIN_MENU_MODE_LABELS_V81, type MainMenuGameModeV81 } from './systems/mainMenuModesV81';
import { GAME_CONTENT_VERSION } from './buildInfo';
import { CAMPAIGN_SLOT_IMPORT_MAX_BYTES, type CampaignSlotImportPreview, type CampaignSlotImportPreparation,
 type CampaignSuccessionPreviewV6, type CampaignSuccessionPreparationV6, type CampaignCreationOptionsV155 } from './systems/campaignSlots';
import SuccessionReviewPanelV6 from './SuccessionReviewPanelV6';

type MenuSection = 'campaign'|'modes'|'archives'|'system';
type MenuView = 'main'|MenuSection|'new'|'load'|'import'|'coop';
export interface CampaignMenuEntry {section:MenuSection;action?:string}
const SECTION_TITLES:Record<MenuSection,string>={campaign:'Campagne',modes:'Modes de jeu',archives:'Archives & chroniques',system:'Système'};
const isMenuSection=(view:MenuView):view is MenuSection=>view in SECTION_TITLES;
const fullscreenSnapshot=()=>typeof document==='undefined'||!document.fullscreenEnabled||!document.documentElement.requestFullscreen?'unavailable':document.fullscreenElement?'fullscreen':'window';
const serverFullscreenSnapshot=()=>'unavailable';
function subscribeFullscreen(changed:()=>void){
 document.addEventListener('fullscreenchange',changed);
 return()=>document.removeEventListener('fullscreenchange',changed);
}

export interface CampaignCheckpointView {id:string;kind:'manual'|'auto';index:number;label:string;savedAt:string;hasActiveHunt:boolean;playTimeSeconds:number;resumeLocation?:string;menuSceneKey?:string}
export interface CampaignSlotView {id:number;status:'empty'|'ready'|'blocked';revision:number;ownerCreatedAt:string|null;hunterName:string|null;checkpoints:readonly CampaignCheckpointView[];lastCheckpointId:string|null;recoveryAvailable?:boolean;hardcoreV155?:'alive'|'death-pending'|'closed'|'future'|'invalid';blackGodV162?:'victory'|'sacrificed'|'future'|'invalid';exileFinaleV1?:'open'|'leader'|'judged'|'closed'|'future'|'invalid';lifePathRetiredV1?:boolean}
export interface CampaignHeritageOfferView {slotId:number;testamentId:string;hunterName:string;maskLabel:string;weaponLabel:string;legendOnly?:true;claimed:boolean;claimedBySlotId:number|null;eligible?:boolean;reason?:string;sourceRevision?:number;sourceOwnerCreatedAt?:string;sourceUpdatedAt?:string}
export interface CampaignCatalogView {slots:readonly CampaignSlotView[];activeSlotId:number|null;status?:'ready'|'blocked'|'unavailable';failure?:string|null;workspaceRecoveryAvailable?:boolean;heritageOffers?:readonly CampaignHeritageOfferView[]}
const time=(seconds:number)=>`${Math.floor(seconds/3600)} h ${Math.floor(seconds%3600/60).toString().padStart(2,'0')}`;
const date=(value:string)=>new Date(value).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
const place=(checkpoint:Pick<CampaignCheckpointView,'hasActiveHunt'|'resumeLocation'>)=>checkpoint.hasActiveHunt?'Chasse suspendue':checkpoint.resumeLocation==='rescue-transport'?'Passage en cotre · secours du clan':checkpoint.resumeLocation==='buried-cradle'?'Xeno Prime · Berceau enfoui':checkpoint.resumeLocation==='wolf-castle'?'Château du Roi · système Wolf':checkpoint.resumeLocation==='planet-arrival'?'Arrivée sur planète':checkpoint.resumeLocation==='clan-ship'?'Clan Ship AVP · escale':checkpoint.resumeLocation==='homeworld'?'Yautja Prime':checkpoint.resumeLocation==='prologue'?'Nurserie · prologue':checkpoint.resumeLocation==='youth-training'?'Formation Unblooded':checkpoint.resumeLocation==='game-reserve'?'Réserve de chasse':checkpoint.resumeLocation==='new-game'?'Début de campagne':'Vaisseau personnel';
const controls=(root:HTMLElement)=>Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]')).filter(node=>node.getClientRects().length>0&&!node.closest('[inert]'));
function navigateKeys(event:KeyboardEvent<HTMLElement>,root:HTMLElement|null,onBack:()=>void){
 if(event.defaultPrevented||event.repeat||!root)return;
 if(event.key==='Escape'){event.preventDefault();onBack();return;}
 const direction=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'} as const)[event.key as 'ArrowLeft'];
 if(!direction||event.target instanceof HTMLInputElement||event.target instanceof HTMLSelectElement||event.target instanceof HTMLTextAreaElement)return;
 event.preventDefault();const nodes=controls(root),active=document.activeElement as HTMLElement;
 const next=menuFocusIndex(nodes.map(node=>{const r=node.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};}),nodes.indexOf(active),direction as MenuDirection);
 nodes[next]?.focus();
}
export default function CampaignMainMenu({catalog,busy,message,onRefresh,onCreate,onContinue,onLoad,onRecover,onMausoleum,onReplace,onWorkspaceRecover,onRecoverNew,modeAccess,onOpenGameMode,onOpenClanWar,onOpenIsles,onOpenSpee,onOpenSprites,onPrepareImport,onImport,onPrepareSuccession,onConfirmSuccession,initialEntry}:{
 initialEntry?:CampaignMenuEntry;
 onMausoleum?:()=>void;
 onOpenClanWar?:()=>void;
 onOpenIsles?:()=>void;
 onOpenSpee?:()=>void;
 onOpenSprites?:()=>void;
 onPrepareImport?:(slotId:number,serialized:string)=>CampaignSlotImportPreparation;
 onImport?:(preview:CampaignSlotImportPreview)=>void;
 onPrepareSuccession?:(slotId:number,name:string,sourceSlotId:number,originId:string,options:CampaignCreationOptionsV155)=>CampaignSuccessionPreparationV6;
 onConfirmSuccession?:(preview:CampaignSuccessionPreviewV6)=>void;
 catalog:CampaignCatalogView|null;busy:boolean;message:string|null;onRefresh:()=>void;
 onRecover:(slotId:number)=>void;onCreate:(slotId:number,name:string,originId?:string,heritageFromSlotId?:number,options?:{hardcore?:true; trainingBody?:TrainingArchetypeKeyV214})=>void;onContinue:(slotId:number)=>void;onLoad:(slotId:number,checkpointId:string,expectedRevision:number)=>void;
 onReplace?:(slotId:number,name:string,expectedRevision:number,expectedOwnerCreatedAt:string,originId?:string,trainingBody?:TrainingArchetypeKeyV214)=>void;
 onWorkspaceRecover?:(slotId:number,checkpointId:string,expectedRevision:number)=>void;
 onRecoverNew?:(slotId:number,name:string,originId?:string,trainingBody?:TrainingArchetypeKeyV214)=>void;
 modeAccess?:Readonly<Record<MainMenuGameModeV81,boolean>>;
 onOpenGameMode?:(mode:MainMenuGameModeV81,spoilersConfirmed:boolean)=>void;
}){
 const killerReturn=typeof window!=='undefined'&&window.location.hash===KILLER_OF_KILLERS_RETURN_HASH;
 const [view,setView]=useState<MenuView>(initialEntry?.section??(killerReturn?'archives':'main')),[selected,setSelected]=useState(1),[name,setName]=useState(''),[heritageFrom,setHeritageFrom]=useState<number|null>(null),[hardcore,setHardcore]=useState(false),[hardcoreAccepted,setHardcoreAccepted]=useState(false),[confirmation,setConfirmation]=useState<{slot:CampaignSlotView;checkpoint:CampaignCheckpointView}|null>(null);
 const [importPreview,setImportPreview]=useState<CampaignSlotImportPreview|null>(null),[importConfirmation,setImportConfirmation]=useState<CampaignSlotImportPreview|null>(null);
 const [successionPreview,setSuccessionPreview]=useState<CampaignSuccessionPreviewV6|null>(null),[successionMessage,setSuccessionMessage]=useState<string|null>(null);
 const [importFileName,setImportFileName]=useState(''),[importMessage,setImportMessage]=useState<string|null>(null),[importReading,setImportReading]=useState(false);
 const [importText,setImportText]=useState('');
 const importReadGeneration=useRef(0),importAlive=useRef(true);
 // Remounting also invalidates a pending read from React's development replay.
 useLayoutEffect(()=>{importReadGeneration.current++;importAlive.current=true;return()=>{importAlive.current=false;};},[]);
 const [replacement,setReplacement]=useState<{slot:CampaignSlotView;name:string;originId:string;trainingBody?:TrainingArchetypeKeyV214;recovery?:boolean}|null>(null);
 const [selectedBody,setSelectedBody]=useState<TrainingArchetypeKeyV214|null>(null);
 const [originId,setOriginId]=useState<string>(LEGACY_DEFAULT_ORIGIN_V151);
 const [spoilerMode,setSpoilerMode]=useState<MainMenuGameModeV81|'clan-war'|null>(null);
 const rootRef=useRef<HTMLElement>(null),dialogRef=useRef<HTMLElement>(null),confirmationTriggerRef=useRef<HTMLButtonElement>(null);
 const navigationFocusRef=useRef<string|null>(initialEntry?.action?`[data-menu-action="${initialEntry.action}"]`:null);
 const campaignReturnRef=useRef('new');
 const back=useCallback(()=>{
  if(busy)return;
  if(successionPreview)setSuccessionPreview(null);
  else if(importConfirmation)setImportConfirmation(null);
  else if(spoilerMode)setSpoilerMode(null);
  else if(replacement)setReplacement(null);
  else if(confirmation)setConfirmation(null);
  else if(view!=='main'){
   importReadGeneration.current++;setImportReading(false);setImportPreview(null);setImportConfirmation(null);
   navigationFocusRef.current=isMenuSection(view)?`[data-menu-section="${view}"]`:`[data-menu-action="${campaignReturnRef.current}"]`;
   setView(isMenuSection(view)?'main':'campaign');
  }
 },[busy,confirmation,replacement,spoilerMode,importConfirmation,successionPreview,view]);
 useMenuGamepad(rootRef,true,`${view}:${selected}:${Boolean(confirmation||replacement||spoilerMode||importConfirmation||successionPreview)}:${busy}`,back);
 useLayoutEffect(()=>{
  if(busy)return;
  // The initial view already opened Archives for a Killer of Killers return; only clear its hash here.
  if (typeof window !== 'undefined' && window.location.hash === KILLER_OF_KILLERS_RETURN_HASH) {
   window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
   if (view === 'archives') navigationFocusRef.current = '[data-menu-action="killer-of-killers"]';
  }
  // Closing a checkpoint dialog returns to its exact originating save, not the menu header.
  const trigger=confirmationTriggerRef.current;
  if(!confirmation&&!replacement&&!spoilerMode&&!importConfirmation&&!successionPreview&&trigger?.isConnected){confirmationTriggerRef.current=null;trigger.focus();return;}
  const scope=dialogRef.current??rootRef.current;
  if(!scope)return;
  const selector=navigationFocusRef.current;
  const destination=!dialogRef.current&&selector?scope.querySelector<HTMLElement>(selector):null;
  navigationFocusRef.current=null;
  if(destination&&!destination.matches(':disabled')){destination.focus();return;}
  // Enter a section on its first available action; Back remains in the tab order.
  const firstAction=!dialogRef.current?scope.querySelector<HTMLElement>('[data-menu-action]:not(:disabled),[data-menu-section]:not(:disabled)'):null;
  (firstAction??controls(scope)[0])?.focus();
 },[view,confirmation,replacement,spoilerMode,importConfirmation,successionPreview,busy]);
 const archivesBlocked=Boolean((catalog?.status&&catalog.status!=='ready')||catalog?.workspaceRecoveryAvailable);
 const canRecoverWorkspace=Boolean(catalog?.workspaceRecoveryAvailable&&onWorkspaceRecover);
 const ready=catalog?.slots.filter(slot=>slot.status==='ready')??[];
 const current=ready.find(slot=>slot.id===catalog?.activeSlotId)??[...ready].sort((a,b)=>Math.max(0,...b.checkpoints.map(c=>Date.parse(c.savedAt)))-Math.max(0,...a.checkpoints.map(c=>Date.parse(c.savedAt))))[0];
 const currentClosed=!!current&&(current.lifePathRetiredV1===true||current.hardcoreV155==='closed'||current.blackGodV162==='sacrificed'||current.exileFinaleV1==='closed');
 const sceneCheckpoint=current?.checkpoints.find(checkpoint=>checkpoint.id===current.lastCheckpointId)??null;
 const slot=catalog?.slots.find(slot=>slot.id===selected);
 const chosenHeritage=catalog?.heritageOffers?.find(offer=>offer.slotId===heritageFrom);
 const unavailableHeritage=heritageFrom!==null&&(!chosenHeritage||chosenHeritage.claimed||chosenHeritage.eligible===false);
 const reviewedOffer=successionPreview?catalog?.heritageOffers?.find(offer=>offer.slotId===successionPreview.sourceSlotId):null;
 const successionStale=!!successionPreview&&(archivesBlocked||!onConfirmSuccession||slot?.status!=='empty'||selected!==successionPreview.targetSlotId||
  !reviewedOffer||reviewedOffer.claimed||reviewedOffer.eligible===false||reviewedOffer.sourceOwnerCreatedAt!==successionPreview.sourceOwnerCreatedAt||
  reviewedOffer.sourceRevision!==successionPreview.sourceRevision||reviewedOffer.sourceUpdatedAt!==successionPreview.sourceUpdatedAt);
 const canRecoverNew=Boolean(catalog?.workspaceRecoveryAvailable&&ready.length===0&&slot?.status==='empty'&&onRecoverNew);
 const currentCheckpoint=current?.checkpoints.find(checkpoint=>checkpoint.id===current.lastCheckpointId)??current?.checkpoints.toSorted((a,b)=>Date.parse(b.savedAt)-Date.parse(a.savedAt))[0];
 const open=(target:'new'|'load'|'import'|'coop',trigger:string=target)=>{if(busy)return;campaignReturnRef.current=trigger;navigationFocusRef.current=null;importReadGeneration.current++;setImportPreview(null);setImportConfirmation(null);setSuccessionPreview(null);setSuccessionMessage(null);setImportFileName('');setImportText('');setImportMessage(null);setImportReading(false);setConfirmation(null);setView(target);setSelected((target==='new'||target==='import'?catalog?.slots.find(s=>s.status==='empty'):current)?.id??1);};
 const openSection=(section:MenuSection)=>{if(busy)return;navigationFocusRef.current=null;setView(section);};
 const fullscreenState=useSyncExternalStore(subscribeFullscreen,fullscreenSnapshot,serverFullscreenSnapshot);
 const fullscreenAvailable=fullscreenState!=='unavailable',fullscreen=fullscreenState==='fullscreen';
 const [fullscreenMessage,setFullscreenMessage]=useState<string|null>(null);
 const toggleFullscreen=async()=>{
  if(busy||!fullscreenAvailable)return;
  setFullscreenMessage(null);
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{if(importAlive.current)setFullscreenMessage('Le plein écran est indisponible pour le moment.');}
 };
 const canImport=Boolean(onPrepareImport&&onImport&&!archivesBlocked&&slot?.status==='empty'&&slot.revision===0);
 const importAvailable=canImport&&!busy;
 const [previousImportAvailable,setPreviousImportAvailable]=useState(importAvailable);
 // A cancelled file read must not leave the picker disabled after unlocking.
 // Existing protected previews remain visible but cannot be confirmed.
 if(previousImportAvailable!==importAvailable){setPreviousImportAvailable(importAvailable);setImportReading(false);}
 // Invalidate the external, uncancellable File.text() read at the same transition.
 useLayoutEffect(()=>{importReadGeneration.current++;},[busy,canImport]);
 const editImportText=(value:string)=>{
  if(busy||!canImport)return;
  importReadGeneration.current++;setImportReading(false);setImportPreview(null);setImportConfirmation(null);setImportFileName('');setImportMessage(null);setImportText(value);
 };
 const prepareImportText=()=>{
  if(busy||!canImport||!onPrepareImport)return;
  importReadGeneration.current++;setImportReading(false);setImportPreview(null);setImportConfirmation(null);setImportFileName('');
  if(!importText.trim()){setImportMessage('Collez le JSON exporté par le jeu. Aucun stockage modifié.');return;}
  if(new TextEncoder().encode(importText).byteLength>CAMPAIGN_SLOT_IMPORT_MAX_BYTES){setImportMessage('Texte trop volumineux : maximum 1 Mio UTF-8. Aucun stockage modifié.');return;}
  try{const result=onPrepareImport(selected,importText);setImportPreview(result.ok?result.preview:null);setImportMessage(result.message);}
  catch{setImportMessage('Le texte JSON ne peut pas être préparé. Aucun stockage modifié.');}
 };
 const readImport=async(input:HTMLInputElement)=>{
  const file=input.files?.[0];input.value='';const request=++importReadGeneration.current;
  setImportPreview(null);setImportConfirmation(null);setImportMessage(null);setImportReading(false);setImportText('');setImportFileName(file?.name??'');
  if(!file||busy||!canImport||!onPrepareImport)return;
  if(file.size>CAMPAIGN_SLOT_IMPORT_MAX_BYTES){setImportMessage('Fichier trop volumineux : maximum 1 Mio. Aucun stockage modifié.');return;}
  const slotId=selected;setImportReading(true);
  try{const serialized=await file.text();if(!importAlive.current||request!==importReadGeneration.current)return;
   const result=onPrepareImport(slotId,serialized);setImportPreview(result.ok?result.preview:null);setImportMessage(result.message);
  }catch{if(importAlive.current&&request===importReadGeneration.current)setImportMessage('Le fichier ne peut pas être lu. Aucun stockage modifié.');}
  finally{if(importAlive.current&&request===importReadGeneration.current)setImportReading(false);}
 };
 const requestGameMode=useCallback((mode:MainMenuGameModeV81,trigger:HTMLButtonElement)=>{
  if(busy)return;
  if(modeAccess?.[mode])onOpenGameMode?.(mode,false);
  else{confirmationTriggerRef.current=trigger;setSpoilerMode(mode);}
 },[busy,modeAccess,onOpenGameMode]);
 const requestCreation=(form:HTMLFormElement)=>{
  if(busy||archivesBlocked)return;
  if(slot?.status==='empty'){
   if(hardcore&&!hardcoreAccepted)return;
   const options={...(hardcore?{hardcore:true as const}:{}),...(selectedBody?{trainingBody:selectedBody}:{})};
   if(heritageFrom!==null){
    if(unavailableHeritage||!onPrepareSuccession||!onConfirmSuccession){setSuccessionMessage(chosenHeritage?.reason||'Ce legs n’est plus disponible. Actualisez les archives ou choisissez une autre lignée.');return;}
    try{
     const prepared=onPrepareSuccession(slot.id,name.trim(),heritageFrom,originId,options);
     setSuccessionMessage(prepared.message);
     if(prepared.ok&&prepared.preview){confirmationTriggerRef.current=form.querySelector('button[type=submit]');setSuccessionPreview(prepared.preview);}
    }catch{setSuccessionMessage('La préparation de la transmission a échoué. Les parties restent conservées.');}
    return;
   }
   if(hardcore||selectedBody)onCreate(slot.id,name.trim(),originId,undefined,options);
   else onCreate(slot.id,name.trim(),originId);
  }else if(slot?.status==='ready'&&onReplace){confirmationTriggerRef.current=form.querySelector('button[type=submit]');setReplacement({slot,name:name.trim(),originId,trainingBody:selectedBody??undefined});}
 };
 return <main ref={rootRef} className={styles.root} data-campaign-menu={view} data-game-content-version={GAME_CONTENT_VERSION} aria-busy={busy} onKeyDown={event=>navigateKeys(event,dialogRef.current??rootRef.current,back)}>
  <MainMenuSceneryV1 menuSceneKey={sceneCheckpoint?.menuSceneKey??null} resumeLocation={sceneCheckpoint?(sceneCheckpoint.hasActiveHunt?'mission':sceneCheckpoint.resumeLocation??null):'new-game'} seed={current&&sceneCheckpoint?`${current.id}:${sceneCheckpoint.savedAt}`:'new-game'} />
  <div className={styles.shell} inert={confirmation!==null||replacement!==null||spoilerMode!==null||importConfirmation!==null||successionPreview!==null}>
   <header className={styles.header}>
    <div className={styles.archiveBar}><p>CHRONIQUES DU CLAN</p><GameVersionBadge className={styles.versionBadge} compact /></div>
    <h1>Yautja<span>La Longue Chasse</span></h1>
   </header>
   {view==='main'||isMenuSection(view)?<div className={styles.landing} key={view}>
    <section className={styles.primary} aria-labelledby="menu-section-title" data-menu-level={view}>
     {view==='main'?<>
      <div className={styles.sectionIntro}><p className={styles.eyebrow}>Menu principal</p><h2 id="menu-section-title">Choisissez votre voie</h2></div>
      <button className={styles.featured} type="button" disabled={busy} data-menu-section="campaign" onClick={()=>openSection('campaign')}><span className={styles.actionTitle}>Campagne</span><small>{current?`${currentClosed?'Consulter':'Reprendre'} ${current.hunterName??'votre chronique'} · gérer vos parties`:'Commencer votre histoire sur Yautja Prime'}</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
      <button type="button" disabled={busy||(!onOpenGameMode&&!onOpenClanWar&&!onOpenIsles&&!onOpenSpee)} data-menu-section="modes" onClick={()=>openSection('modes')}><span className={styles.actionTitle}>Modes de jeu</span><small>The Pit · Game Reserve Planet · Guerres des clans{onOpenIsles?' · The Isles':''}{onOpenSpee?' · SPEE':''}</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
      <button type="button" disabled={busy} data-menu-section="archives" onClick={()=>openSection('archives')}><span className={styles.actionTitle}>Archives & chroniques</span><small>Extensions jouables, collections visuelles et récits des Grandes Chasses</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
      <button type="button" disabled={busy} data-menu-section="system" onClick={()=>openSection('system')}><span className={styles.actionTitle}>Système</span><small>Compte, synchronisation et affichage</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
     </>:<>
      <div className={styles.sectionIntro}><p className={styles.eyebrow}>Menu principal <span aria-hidden="true">/</span></p><div className={styles.sectionHeading}><h2 id="menu-section-title">{SECTION_TITLES[view]}</h2><button className={styles.backButton} type="button" disabled={busy} data-menu-back aria-label="Retour au menu principal" onClick={back}>Retour <kbd aria-hidden="true">B</kbd></button></div></div>
      {view==='campaign'?<>
       <button className={current?styles.featured:undefined} type="button" disabled={busy||!current} data-menu-action="continue" onClick={()=>{if(!busy&&current){if(archivesBlocked)open('load','continue');else onContinue(current.id);}}}><span className={styles.actionTitle}>{currentClosed?'Consulter la chronique':'Continuer'}</span><small>{current?`${currentClosed?'Lire la partie':'Reprendre la partie'} ${current.id} · ${current.hunterName??'Chasseur sans nom'}${current.lifePathRetiredV1?' · Retraite définitive':''}`:'Aucune campagne à reprendre'}</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
       <button className={!current?styles.featured:undefined} type="button" disabled={busy||!catalog} data-menu-action="new" onClick={()=>open('new')}><span className={styles.actionTitle}>Nouvelle partie</span><small>Commencer le prologue dans la nurserie</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
       <button type="button" disabled={busy||!catalog||!catalog.slots.some(s=>s.status!=='empty')} data-menu-action="load" onClick={()=>open('load')}><span className={styles.actionTitle}>Charger une partie</span><small>Retrouver une campagne et ses sauvegardes</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
       {onPrepareImport&&onImport&&<button type="button" disabled={busy||!catalog||archivesBlocked||!catalog.slots.some(item=>item.status==='empty')} data-menu-action="import" data-campaign-import-open onClick={()=>open('import')}><span className={styles.actionTitle}>Importer une campagne JSON</span><small>Archiver dans un emplacement vide</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>}
       <button type="button" disabled={busy||!catalog} data-menu-action="coop" onClick={()=>open('coop')}><span className={styles.actionTitle}>Salon de campagne local</span><small>Inviter deux chroniques de ce navigateur</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
       {catalog?.slots.every(s=>s.status!=='empty')&&<p className={styles.notice}>Les cinq emplacements sont occupés ou protégés. Nouvelle partie permet de choisir une campagne à remplacer, uniquement après confirmation.</p>}
      </>:view==='modes'?<>
       {onOpenGameMode&&<>
        <button className={styles.gameMode} type="button" disabled={busy} data-menu-action="the-pit" data-main-menu-mode="the-pit" data-story-unlocked={modeAccess?.['the-pit']===true} onClick={event=>requestGameMode('the-pit',event.currentTarget)}><span className={styles.actionTitle}>The Pit</span><small>Duels, roster et arènes{!modeAccess?.['the-pit']?' · avertissement spoilers':''}</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
        <button className={styles.gameMode} type="button" disabled={busy} data-menu-action="game-reserve" data-main-menu-mode="game-reserve" data-story-unlocked={modeAccess?.['game-reserve']===true} onClick={event=>requestGameMode('game-reserve',event.currentTarget)}><span className={styles.actionTitle}>Game Reserve Planet</span><small>Expédition sur la réserve de Vharuun{!modeAccess?.['game-reserve']?' · avertissement spoilers':''}</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
       </>}
       {onOpenClanWar&&<button className={styles.gameMode} type="button" disabled={busy} data-menu-action="clan-war" onClick={event=>{if(busy)return;confirmationTriggerRef.current=event.currentTarget;setSpoilerMode('clan-war');}}><span className={styles.actionTitle}>Guerres des clans</span><small>30 planètes · conquêtes libres avec spoilers</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>}
       {onOpenSpee&&<button className={styles.gameMode} type="button" disabled={busy} data-menu-action="spee" onClick={onOpenSpee}><span className={styles.actionTitle}>SPEE · Terre 3D</span><small>Exploration planétaire expérimentale · sauvegarde indépendante</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>}
       {onOpenIsles&&<button className={styles.gameMode} type="button" disabled={busy} data-menu-action="the-isles" onClick={onOpenIsles}><span className={styles.actionTitle}>The Isles</span><small>Archipel ouvert de 48 × 49 km · chasse libre et Chasse inversée · 1 à 6 chasseurs</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>}
      </>:view==='archives'?<>
       <button type="button" disabled={busy} data-menu-action="trois-cendres" onClick={() => window.location.assign('/dlc/serment-des-trois-cendres/index.html?archives=1')}>
        <span className={styles.actionTitle}>Le Serment des Trois Cendres</span><small>Jouer la chronique autonome du convoi de Sa’ren</small><span className={styles.actionArrow} aria-hidden="true">›</span>
       </button>
       <button type="button" disabled={busy} data-menu-action="killer-of-killers" onClick={()=>window.location.assign(KILLER_OF_KILLERS_URL)}>
        <span className={styles.actionTitle}>Predator · Killer of Killers</span>
        <small>Campagnes des humains et des Yautja · trois carnets de sauvegarde</small>
        <span className={styles.actionArrow} aria-hidden="true">›</span>
       </button>
       {onOpenSprites&&<button type="button" disabled={busy} data-menu-action="sprites" onClick={()=>{if(!busy)onOpenSprites();}}><span className={styles.actionTitle}>Archives visuelles</span><small>Clans, personnages, faune, vaisseaux et matériaux</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>}
       {onMausoleum&&<button type="button" disabled={busy} data-menu-action="mausoleum" onClick={()=>{if(!busy)onMausoleum();}}><span className={styles.actionTitle}>DLC / Chroniques de chasse</span><small>Visiter le Mausolée des Grandes Chasses</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>}
      </>:<>
       <button type="button" disabled={busy} data-menu-action="account" onClick={()=>{if(!busy)openCloudAccountV71();}}><span className={styles.actionTitle}>Compte & sauvegardes</span><small>Synchroniser mobile et ordinateur</small><span className={styles.actionArrow} aria-hidden="true">›</span></button>
       <button type="button" disabled={busy} data-menu-action="refresh" onClick={()=>{if(!busy)onRefresh();}}><span className={styles.actionTitle}>Actualiser les archives</span><small>Relire les sauvegardes de cet appareil</small><span className={styles.actionArrow} aria-hidden="true">↻</span></button>
       {fullscreenAvailable&&<button type="button" disabled={busy} data-menu-action="fullscreen" aria-pressed={fullscreen} onClick={()=>{void toggleFullscreen();}}><span className={styles.actionTitle}>{fullscreen?'Quitter le plein écran':'Plein écran'}</span><small>{fullscreen?'Revenir à la fenêtre de jeu':'Afficher le jeu sur tout l’écran'}</small><span className={styles.actionArrow} aria-hidden="true">⛶</span></button>}
       {fullscreenMessage&&<p role="status" className={styles.notice}>{fullscreenMessage}</p>}
      </>}
     </>}
    </section>
    <aside className={styles.sceneCaption} aria-label={current?'Campagne à reprendre':'Début de la chronique'}>
     <p className={styles.eyebrow}>{current?'Votre chronique':'Prologue · Yautja Prime'}</p>
     <h2>{current?current.hunterName??'Chasseur sans nom':'Avant la première chasse'}</h2>
     {current?<><p>{currentCheckpoint?place(currentCheckpoint):'Campagne enregistrée'}</p>{currentCheckpoint&&<p className={styles.checkpointSummary}>Partie {current.id} · {time(currentCheckpoint.playTimeSeconds)}<br/>Dernière sauvegarde : {date(currentCheckpoint.savedAt)}</p>}</>:<p>La nurserie, les premiers liens du clan.<br/>C’est ici que commence votre histoire.</p>}
    </aside>
   </div>:<section className={styles.manager} aria-labelledby="campaign-manager-title">
    <div className={styles.managerHeader}><div><p className={styles.eyebrow}>Archives du clan</p><h2 id="campaign-manager-title">{view==='new'?'Nouvelle partie':view==='import'?'Importer une campagne':view==='coop'?'Salon de campagne local':'Charger une partie'}</h2></div><button className={styles.backButton} type="button" disabled={busy} data-menu-back aria-label="Retour à Campagne" onClick={back}>Retour à Campagne <kbd aria-hidden="true">B</kbd></button></div>
    {view==='coop'?<CampaignCoopLobbyPanel catalog={catalog} />:<>
    <div className={styles.parties} aria-label="Les cinq parties">{catalog?.slots.map(item=><button type="button" key={item.id} data-campaign-slot={item.id} data-slot-state={item.status} aria-pressed={selected===item.id} disabled={busy||(view==='import'&&(importReading||item.status!=='empty'||archivesBlocked))} onClick={()=>{importReadGeneration.current++;setImportReading(false);setSelected(item.id);setImportPreview(null);setImportConfirmation(null);setImportMessage(null);}}><span>PARTIE {String(item.id).padStart(2,'0')}</span><strong>{item.status==='empty'?'Emplacement libre':item.hunterName??'Archive protégée'}</strong><small>{item.status==='blocked'?'Archive protégée':item.status==='empty'?'Nouvelle histoire':`${item.checkpoints.length} / 12 sauvegardes`}{item.hardcoreV155==='alive'?' · Hardcore':item.hardcoreV155==='death-pending'?' · Hardcore · mort à confirmer':item.hardcoreV155==='closed'?' · Hardcore · chronique close':''}{item.blackGodV162==='victory'?' · Black God (hors canon)':item.blackGodV162==='sacrificed'?' · Black God · chronique close (sacrifice)':''}{item.exileFinaleV1==='closed'?' · Dernière traque · chronique close':item.exileFinaleV1==='leader'?' · Chef des exilés':item.exileFinaleV1==='judged'?' · Jugé par l’Adjudicator':''}{item.lifePathRetiredV1?' · Retraite · chronique close':''}</small></button>)}</div>
    {view==='new'?<div className={styles.newGame}>
     <figure className={styles.prologuePreview}><img src="/game/prologue/v47/arena.png" alt="" decoding="async" /><figcaption><span>PROLOGUE</span><h3>La nurserie du clan</h3><p>Grandissez sur Yautja Prime : accueil Unblooded, dojo, camp, reconnaissance et patrouille du désert. La petite Fosse propose ensuite un duel de novices facultatif.</p></figcaption></figure>
     <form className={styles.creationPanel} onSubmit={event=>{event.preventDefault();requestCreation(event.currentTarget);}}>
      <p className={styles.eyebrow}>Partie {slot?.id} · {slot?.status==='empty'?'Emplacement libre':'Emplacement protégé'}</p>
      <h3>Une nouvelle chronique</h3>
      <label htmlFor="campaign-hunter-name">Nom du chasseur</label><input id="campaign-hunter-name" aria-describedby="campaign-name-help" maxLength={48} value={name} onChange={event=>setName(event.target.value)} disabled={busy} autoComplete="off" placeholder="Chasseur sans nom" />
      <p id="campaign-name-help" className={styles.inputHelp}>Facultatif · vous commencez dans la nurserie, sans vaisseau personnel.</p>
      <TrainingBodyChoiceV214 value={selectedBody} onChange={setSelectedBody} disabled={busy} />
      <fieldset className={styles.originChoice} data-campaign-origin-v151 disabled={busy}>
       <legend>Origine du chasseur</legend>
       <p className={styles.inputHelp}>Fixée pour toute la chronique : elle change le récit du berceau, les premiers gestes et les scènes de voie. Le corps choisi adapte les appuis de l’exercice ; il ne donne ni rang ni alignement.</p>
       {ORIGINS_V151.map(origin=><label key={origin.id} className={styles.originOption}><input type="radio" name="campaign-origin" value={origin.id} checked={originId===origin.id} onChange={()=>setOriginId(origin.id)} /><span><b>{origin.title}</b> — {origin.promise}</span></label>)}
       <p className={styles.inputHelp} data-birth-preview>{birthOriginProfileV1(originId, selectedBody ?? undefined)?.title} · {birthOriginProfileV1(originId, selectedBody ?? undefined)?.childhood}</p>
      </fieldset>
      {slot?.status==='empty'&&!!catalog?.heritageOffers?.length&&<fieldset data-heritage-offers><legend>Héritage d’une autre partie</legend>
       <label><input type="radio" name="campaign-heritage" checked={heritageFrom===null} disabled={busy} onChange={()=>setHeritageFrom(null)} /> Aucun héritage</label>
       {catalog.heritageOffers.map(offer=><label key={offer.testamentId} data-heritage-offer={offer.slotId}><input type="radio" name="campaign-heritage" checked={heritageFrom===offer.slotId} disabled={busy||offer.claimed||offer.eligible===false} onChange={()=>setHeritageFrom(offer.slotId)} /> Descendant de {offer.hunterName||'Chasseur sans nom'} (partie {offer.slotId}) · {offer.legendOnly?'sa légende seule, sans masque, sans arme et sans bonus d’honneur':`${offer.maskLabel} au mausolée, ${offer.weaponLabel} aux Archives des Lignées, +100 d’honneur`}{offer.claimed?' · déjà reçu par une autre partie':offer.eligible===false?` · ${offer.reason}`:''}</label>)}
       <p className={styles.inputHelp}>Le legs s’ouvre après la clôture de la vie de chasseur. La partie d’origine reste conservée ; chaque legs ne peut être reçu qu’une fois.</p>
      </fieldset>}
      {unavailableHeritage&&<p className={styles.notice} role="status">Le legs sélectionné est indisponible. {chosenHeritage?.reason} Choisissez un autre legs ou « Aucun héritage ».</p>}
      {successionMessage&&!successionPreview&&<p className={styles.notice} role="status">{successionMessage}</p>}
      {slot?.status==='empty'&&<fieldset data-hardcore-option><legend>Mode de mort</legend>
       <label><input type="checkbox" checked={hardcore} disabled={busy} data-hardcore-toggle onChange={(event:{target:{checked:boolean}})=>{setHardcore(event.target.checked);setHardcoreAccepted(false);}} /> Hardcore · mort définitive</label>
       <p className={styles.inputHelp}>Bible, « Mort et difficulté » : mort définitive ; la partie suivante hérite du masque et de la légende au mausolée. Proposé : choisi ici seulement, puis fixé pour toute la chronique ; une mort en chasse ne se reprend pas et les sauvegardes antérieures ne se chargent plus (elles restent conservées).</p>
       {hardcore&&<label><input type="checkbox" checked={hardcoreAccepted} disabled={busy} data-hardcore-accept onChange={(event:{target:{checked:boolean}})=>setHardcoreAccepted(event.target.checked)} /> Je confirme : ce choix est irréversible.</label>}
      </fieldset>}
      <button className={styles.featured} type="submit" disabled={busy||archivesBlocked||!slot||slot.status==='blocked'||(slot.status==='ready'&&!onReplace)||(slot.status==='empty'&&(unavailableHeritage||hardcore&&!hardcoreAccepted))}>{slot?.status==='ready'?`Remplacer la partie ${slot.id}…`:heritageFrom!==null?'Examiner la transmission vers ce descendant':`Créer la partie ${slot?.id}${slot?.status==='empty'&&hardcore?' en Hardcore':''} et commencer le prologue`}</button>
      {canRecoverNew&&<button type="button" disabled={busy} onClick={event=>{confirmationTriggerRef.current=event.currentTarget;setReplacement({slot:slot!,name:name.trim(),originId,trainingBody:selectedBody??undefined,recovery:true});}}>Conserver les données endommagées et repartir…</button>}
      {slot?.status==='ready'&&<p className={styles.notice}>Cette campagne contient déjà {slot.checkpoints.length} sauvegarde(s). Le remplacement demande une confirmation explicite et conserve une archive de secours complète.</p>}
      {(archivesBlocked||slot?.status==='blocked')&&<p className={styles.notice} role="status">Archives protégées : aucune création ni suppression. Consultez les sauvegardes lisibles dans « Charger une partie ». Une version future reste intacte ; une archive corrompue nécessite une récupération explicite.</p>}
     </form>
    </div>:view==='import'?<section className={styles.importPanel} aria-labelledby="campaign-import-title" data-campaign-import-panel>
     <p className={styles.eyebrow}>Partie {selected} · emplacement vide seulement</p><h3 id="campaign-import-title">Transférer une campagne existante</h3>
     <p>Fichier ou texte JSON exporté par le jeu ou ancienne sauvegarde de campagne, maximum 1 Mio UTF-8. Le propriétaire et l’histoire sont conservés. Aucune nouvelle nurserie, acquisition de vaisseau ou campagne active n’est créée.</p>
     <label htmlFor="campaign-import-file">Fichier JSON de campagne</label><input id="campaign-import-file" type="file" accept=".json,application/json" disabled={busy||importReading||!canImport} onChange={event=>{void readImport(event.currentTarget);}} />
     {importFileName&&<p className={styles.inputHelp}>Fichier sélectionné : {importFileName}</p>}
     <div className={styles.importText}><label htmlFor="campaign-import-text">Texte JSON de campagne</label><textarea id="campaign-import-text" rows={8} maxLength={CAMPAIGN_SLOT_IMPORT_MAX_BYTES} spellCheck={false} autoComplete="off" aria-describedby="campaign-import-text-help" disabled={busy||!canImport} value={importText} onChange={event=>editImportText(event.target.value)} />
      <p id="campaign-import-text-help" className={styles.inputHelp}>Vous pouvez coller votre export depuis un autre appareil. Modifier le texte annule tout aperçu ou confirmation ; préparer ne modifie aucune sauvegarde.</p>
      <button type="button" data-campaign-import-text-prepare disabled={busy||!canImport||!importText.trim()} onClick={prepareImportText}>Préparer le texte JSON</button>
     </div>
     {(archivesBlocked||!canImport)&&<p className={styles.notice} role="status">Import indisponible : choisissez un emplacement vide et récupérez d’abord les archives protégées. Aucun slot occupé ou futur n’est remplacé.</p>}
     <p role="status" aria-live="polite">{importReading?'Lecture du fichier, sans écriture…':importMessage}</p>
     {importPreview&&<div className={styles.importSummary} data-campaign-import-preview>
      <h4>{importPreview.hunterName||'Chasseur sans nom'} · partie {importPreview.slotId}</h4>
      <dl><dt>Propriétaire d’origine</dt><dd>{importPreview.ownerCreatedAt}</dd><dt>Derniers progrès</dt><dd>{date(importPreview.updatedAt)} · {time(importPreview.playTimeSeconds)}</dd><dt>Lieu de reprise</dt><dd>{place(importPreview)}</dd><dt>Format</dt><dd>{importPreview.sourceFormat==='export-save'?'Export léger du jeu':'Ancienne sauvegarde de campagne'}</dd></dl>
      <p>Un seul checkpoint complet sera ajouté à cet emplacement vide. La campagne courante et toutes ses annexes restent inchangées. Les annexes compatibles déjà présentes sont capturées en lecture seule ; un export léger ne contient pas les annexes d’un autre appareil.</p>
      {importPreview.warnings.map((warning,index)=><p className={styles.notice} key={index}>{warning}</p>)}
      <button type="button" disabled={busy||importReading||!canImport||selected!==importPreview.slotId} data-campaign-import-prepare onClick={event=>{confirmationTriggerRef.current=event.currentTarget;setImportConfirmation(importPreview);}}>Préparer l’import dans la partie {importPreview.slotId}</button>
     </div>}
    </section>:slot?.status==='ready'?<div className={styles.saveArchive}><div className={styles.archiveHeading}><h3>{slot.hunterName} · partie {slot.id}</h3><p>10 sauvegardes manuelles · 2 automatiques</p></div><div className={styles.checkpoints}>{(['manual','auto'] as const).flatMap(kind=>Array.from({length:kind==='manual'?10:2},(_,i)=>{const checkpoint=slot.checkpoints.find(c=>c.kind===kind&&c.index===i+1);return <button type="button" key={`${kind}-${i+1}`} disabled={busy||!checkpoint} data-checkpoint-id={`${kind}-${i+1}`} onClick={event=>{if(checkpoint){confirmationTriggerRef.current=event.currentTarget;setConfirmation({slot,checkpoint});}}}><strong>{kind==='manual'?'Manuelle':'Automatique'} {i+1}</strong>{checkpoint?<><span>{date(checkpoint.savedAt)}</span><small>{place(checkpoint)} · {time(checkpoint.playTimeSeconds)}</small></>:<span>Vide</span>}</button>;}))}</div></div>:<div className={styles.emptyArchive} role="status"><h3>{slot?.status==='blocked'?'Archive protégée':'Aucune sauvegarde'}</h3><p>{slot?.status==='blocked'?'Cette archive est illisible ou provient d’une version plus récente. Aucune tentative ne l’efface.':'Cette partie ne contient aucun checkpoint.'}</p>{slot?.recoveryAvailable&&<button type="button" disabled={busy} onClick={()=>onRecover(slot.id)}>Récupérer la copie de secours de la partie {slot.id}</button>}</div>}
    </>}
   </section>}
   <footer className={styles.footer}>
    <p className={styles.status} role="status" aria-live="polite">{busy?'Vérification et enregistrement des archives…':message}</p>
    <div className={styles.footerRail}><p>Flèches / directions : naviguer · Entrée / A : choisir · Échap / B : retour</p><span>5 parties · 10 sauvegardes manuelles + 2 autos</span></div>
    <p className={styles.localNotice}>Sauvegardes locales · synchronisation avec un compte connecté.</p>
   </footer>
  </div>
  {successionPreview&&<div className={styles.backdrop}><section ref={dialogRef} className={`${styles.dialog} ${styles.successionDialog}`} role="dialog" aria-modal="true" aria-label="Transmission vers un héritier" data-campaign-succession-dialog onKeyDown={event=>{if(event.key==='Tab'){const nodes=controls(dialogRef.current!);if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0]?.focus();}}}}>
   <SuccessionReviewPanelV6 readout={successionStale?{...successionPreview.readout,allowed:false,reason:'Les archives ont changé depuis cette revue. Revenez aux choix pour préparer la transmission actuelle.'}:successionPreview.readout}
    sourceSlotId={successionPreview.sourceSlotId} targetSlotId={successionPreview.targetSlotId} heirName={successionPreview.heirName}
    originLabel={ORIGINS_V151.find(origin=>origin.id===successionPreview.originId)?.title??'Origine de la nouvelle chronique'}
    bodyLabel={TRAINING_ARCHETYPES_V214.find(body=>body.key===successionPreview.options.trainingBody)?.label}
    hardcore={successionPreview.options.hardcore} busy={busy} message={message??successionMessage}
    onCancel={()=>setSuccessionPreview(null)} onConfirm={()=>{if(!busy&&!successionStale)onConfirmSuccession?.(successionPreview);}} />
  </section></div>}
  {importConfirmation&&<div className={styles.backdrop}><section ref={dialogRef} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="campaign-import-confirm-title" data-campaign-import-confirmation onKeyDown={event=>{if(event.key==='Tab'){const nodes=controls(dialogRef.current!);if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0]?.focus();}}}}>
   <p className={styles.eyebrow}>Import protégé · emplacement vide</p><h2 id="campaign-import-confirm-title">Archiver dans la partie {importConfirmation.slotId} ?</h2>
   <p><strong>{importConfirmation.hunterName||'Chasseur sans nom'}</strong><br/>Identité conservée : {importConfirmation.ownerCreatedAt}.</p>
   <p>La campagne ne sera pas activée. Aucun emplacement occupé, propriétaire courant, annexe, vaisseau acquis ou étape de prologue ne sera remplacé. Le fichier et l’état du stockage seront vérifiés à nouveau sous verrou navigateur.</p>
   <div className={styles.dialogActions}><button type="button" disabled={busy} onClick={()=>setImportConfirmation(null)}>Annuler l’import</button><button type="button" disabled={busy||!canImport||selected!==importConfirmation.slotId} data-campaign-import-confirm onClick={()=>{if(busy||!canImport||selected!==importConfirmation.slotId)return;const pinned=importConfirmation;setImportConfirmation(null);setImportPreview(null);setImportMessage(null);onImport?.(pinned);}}>Confirmer l’import dans la partie {importConfirmation.slotId}</button></div>
  </section></div>}
  {spoilerMode&&<div className={styles.backdrop}><section ref={dialogRef} className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="game-mode-spoiler-title" aria-describedby="game-mode-spoiler-description" data-main-menu-spoiler={spoilerMode} onKeyDown={event=>{if(event.key==='Tab'){const nodes=controls(dialogRef.current!);if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0]?.focus();}}}}>
   <p className={styles.eyebrow}>Accès anticipé · spoilers</p><h2 id="game-mode-spoiler-title">Entrer dans {spoilerMode==='clan-war'?'Guerres des clans':MAIN_MENU_MODE_LABELS_V81[spoilerMode]} ?</h2>
   <p id="game-mode-spoiler-description">{spoilerMode==='clan-war'?'Ces exercices sont indépendants des mandats débloqués dans votre histoire.':'Vous n’avez pas encore atteint le palier nécessaire dans votre histoire actuelle.'} Ce mode peut révéler des chasseurs, des lieux, des armes ou des événements que vous n’avez pas encore découverts.</p>
   <p>Voulez-vous continuer malgré les spoilers ? Vous jouerez dans un profil libre local séparé. Votre campagne et ses cinq emplacements restent inchangés ; aucun palier de l’histoire ne sera débloqué.</p>
   <div className={styles.dialogActions}><button type="button" disabled={busy} data-spoiler-cancel onClick={()=>setSpoilerMode(null)}>Revenir au menu</button><button type="button" disabled={busy} data-spoiler-confirm onClick={()=>{if(busy)return;const mode=spoilerMode;setSpoilerMode(null);if(mode==='clan-war')onOpenClanWar?.();else onOpenGameMode?.(mode,true);}}>Accéder malgré les spoilers</button></div>
  </section></div>}
  {replacement&&<div className={styles.backdrop}><section ref={dialogRef} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="campaign-replace-title" onKeyDown={event=>{if(event.key==='Tab'){const nodes=controls(dialogRef.current!);if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0]?.focus();}}}}>
   <p className={styles.eyebrow}>{replacement.recovery?'Récupération des archives':'Remplacement d’une campagne'}</p><h2 id="campaign-replace-title">{replacement.recovery?`Repartir dans la partie ${replacement.slot.id} ?`:`Remplacer la partie ${replacement.slot.id} ?`}</h2>
   <p>{replacement.recovery?'Aucune campagne lisible. Emplacement libre':<strong>{replacement.slot.hunterName||'Chasseur sans nom'}</strong>} · partie {replacement.slot.id} · {replacement.slot.checkpoints.length} sauvegarde(s).</p>
   <p>{replacement.recovery?'Les données de travail endommagées seront conservées exactement dans une archive brute de secours. Elles ne seront pas utilisées pour cette nouvelle partie et leurs progrès ne peuvent pas être reconstruits automatiquement. Aucun slot occupé ni aucune version future ne sera écrasé.':'Cette campagne et ses dix emplacements manuels / deux autos ne seront plus accessibles dans cet emplacement.'} Une nouvelle chronique « {replacement.name||'Chasseur sans nom'} » commencera dans la nurserie. Une archive de secours complète restera conservée sur cet appareil ; elle ne sera pas effacée par les futures autosauvegardes.</p>
   <p>Si l’écriture ou le contrôle de version échoue, le remplacement est annulé. Aucun autre emplacement de campagne ne sera remplacé.</p>
   {message&&<p role="status">{message}</p>}
   <div className={styles.dialogActions}><button type="button" disabled={busy} onClick={()=>setReplacement(null)}>Annuler</button><button type="button" disabled={busy||(archivesBlocked&&!replacement.recovery)} onClick={()=>replacement.recovery?onRecoverNew?.(replacement.slot.id,replacement.name,replacement.originId,...(replacement.trainingBody?[replacement.trainingBody] as const:[] as const)):onReplace?.(replacement.slot.id,replacement.name,replacement.slot.revision,replacement.slot.ownerCreatedAt!,replacement.originId,...(replacement.trainingBody?[replacement.trainingBody] as const:[] as const))}>{replacement.recovery?'Confirmer la nouvelle chronique protégée':`Confirmer le remplacement de la partie ${replacement.slot.id}`}</button></div>
  </section></div>}
  {confirmation&&<div className={styles.backdrop}><section ref={dialogRef} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="checkpoint-confirm-title" onKeyDown={event=>{if(event.key==='Tab'){const nodes=controls(dialogRef.current!);if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0]?.focus();}}}}><p className={styles.eyebrow}>Archives du clan</p><h2 id="checkpoint-confirm-title">{canRecoverWorkspace?'Récupérer depuis ce checkpoint ?':'Charger ce checkpoint ?'}</h2><p>Partie {confirmation.slot.id} · {confirmation.slot.hunterName}<br/>{confirmation.checkpoint.label} · {date(confirmation.checkpoint.savedAt)}</p>
   <p>{canRecoverWorkspace?'La campagne courante est endommagée. Ses données brutes seront conservées dans une archive de secours séparée avant la restauration de ce checkpoint. Les progrès postérieurs au checkpoint ne seront pas repris.':archivesBlocked?'Le stockage courant est protégé. Les sauvegardes restent consultables mais ne peuvent pas remplacer une version future ou un stockage inaccessible.':'L’état actuel sera conservé automatiquement avant le chargement. Le chargement sera refusé si cette sauvegarde ne peut pas être confirmée.'}</p>
   {message&&<p role="status">{message}</p>}<div className={styles.dialogActions}><button type="button" disabled={busy} onClick={()=>setConfirmation(null)}>Annuler</button><button type="button" disabled={busy||(archivesBlocked&&!canRecoverWorkspace)} onClick={()=>canRecoverWorkspace?onWorkspaceRecover?.(confirmation.slot.id,confirmation.checkpoint.id,confirmation.slot.revision):onLoad(confirmation.slot.id,confirmation.checkpoint.id,confirmation.slot.revision)}>{canRecoverWorkspace?'Confirmer la récupération':'Confirmer le chargement'}</button></div></section></div>}
 </main>;
}

export function CampaignSavePanel({slot,busy,message,onSave,onMainMenu,disabledReason}:{slot:CampaignSlotView|null;busy:boolean;message:string|null;onSave:(index:number,expectedRevision:number)=>void;onMainMenu:()=>void;disabledReason?:string|null}){
 const [replace,setReplace]=useState<{index:number;expectedRevision:number}|null>(null);
 const replacementTriggerRef=useRef<HTMLButtonElement>(null),cancelReplacementRef=useRef<HTMLButtonElement>(null);
 useLayoutEffect(()=>{
  if(replace!==null){cancelReplacementRef.current?.focus();return;}
  const trigger=replacementTriggerRef.current;replacementTriggerRef.current=null;
  if(trigger?.isConnected)trigger.focus();
 },[replace]);
 return <section className={styles.savePanel} aria-labelledby="campaign-save-title" data-campaign-save-panel>
  <h3 id="campaign-save-title">Partie {slot?.id} · Sauvegardes</h3><p>Dix checkpoints manuels et deux automatiques alternées. Les données incluent la campagne et ses annexes ; une chasse reprend au dernier checkpoint confirmé.</p>
  {disabledReason&&<p role="status">{disabledReason}</p>}
  <div className={styles.manuals}>{Array.from({length:10},(_,i)=>{const index=i+1,checkpoint=slot?.checkpoints.find(c=>c.kind==='manual'&&c.index===index);return <button type="button" key={index} disabled={busy||!slot||Boolean(disabledReason)} data-manual-save={index} onClick={event=>{if(checkpoint){replacementTriggerRef.current=event.currentTarget;setReplace({index,expectedRevision:slot!.revision});}else onSave(index,slot!.revision);}}><strong>Manuelle {index}</strong><small>{checkpoint?date(checkpoint.savedAt):'Vide · sauvegarder ici'}</small></button>;})}</div>
  {replace!==null&&<div className={styles.confirmInline} role="group" aria-label="Confirmation du remplacement manuel" onKeyDown={event=>{if(event.key==='Escape'&&!busy){event.preventDefault();event.stopPropagation();setReplace(null);}}}><p>Remplacer la sauvegarde manuelle {replace.index} de cette partie ? Les onze autres emplacements restent inchangés.</p><button ref={cancelReplacementRef} type="button" disabled={busy} onClick={()=>setReplace(null)}>Annuler le remplacement</button><button type="button" disabled={busy||Boolean(disabledReason)} onClick={()=>{onSave(replace.index,replace.expectedRevision);setReplace(null);}}>Confirmer le remplacement manuel {replace.index}</button></div>}
  <p>Autos : {[1,2].map(index=>{const checkpoint=slot?.checkpoints.find(c=>c.kind==='auto'&&c.index===index);return `${index} · ${checkpoint?date(checkpoint.savedAt):'vide'}`;}).join(' / ')}</p>
  {message&&<p role="status">{message}</p>}<button type="button" disabled={busy||Boolean(disabledReason)} onClick={onMainMenu}>Sauvegarder et revenir au menu principal</button>
 </section>;
}
