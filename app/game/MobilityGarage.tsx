"use client";
import {useEffect,useMemo,useRef,useState} from 'react';
import type {SaveGame} from './types';
import type {GameSfxId} from './sound';
import type {SceneAudioPort} from './systems/sceneAudio';
import {MOBILITY_CATALOGUE,MOBILITY_MODULES,SAND_SKIMMER_MODEL,TROPHY_CARRIER_MODEL,mobilityDefinition,mobilityStats,mobilityRankIndex} from './systems/mobility/catalogue';
import {createMobilityLedger,FORGE_DELIVERY_MARKS,FORGE_DELIVERY_MODEL,mobilitySandSkimmerProof,mobilityServiceQuote,mobilityTrophyConvoyAvailable,type MobilityOrder} from './systems/mobility/ledger';
import {mobilityUpgradePreview,MOBILITY_STAT_LABELS} from './systems/mobility/workshop';
import type {MobilityWriter} from './systems/mobility/controller';
import MobilityDrivingYard from './MobilityDrivingYard';
import HomeworldOpenWorldV225, { type OpenWorldExitV225 } from './HomeworldOpenWorldV225';
import { huntsSetupFromSaveV242 } from './systems/homeworldHuntCampaignV242';
import { huntContentSetupFromSaveV243 } from './systems/homeworldHuntContentCampaignV243';
import { questSetupFromSaveV245 } from './systems/homeworldQuestsV245';
import type { HomeworldWildsV229 } from './systems/homeworldWildsV229';
import { OPEN_CONVOYS_V225, OPEN_FOOT_ID_V227, type OpenCompanionV225, type OpenConvoyIdV225 } from './systems/homeworldOpenWorldV225';
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import MobilitySourcePreview from './MobilitySourcePreview';
import MobilityMountsV153 from './MobilityMountsV153';
import type {MountWriterV153} from './systems/mobility/mountsV153';
import MountRidingYardV156 from './MountRidingYardV156';
import type {MountRideWriterV156} from './systems/mobility/mountRidingV156';
import { clearTraversalCheckpointV236, createTraversalBaselineV236, newTraversalCheckpointV236, ownsTraversalCheckpointV236,
 readTraversalCheckpointV236, resumeTraversalCheckpointV236, traversalBaselineMatchesV236, writeTraversalCheckpointV236,
 type TraversalCheckpointReadV236, type TraversalCheckpointV236, type TraversalReceiptV236, type TraversalResumeV236 } from './systems/homeworldTraversalCheckpointV236';
import { cloneTraversalNavigationIntentV239, validTraversalNavigationIntentV239 } from './systems/homeworldTraversalNavigationIntentV239';
import { cloneInstanceNavigationIntentV241 } from './systems/homeworldInstanceNavigationV241';
import styles from './MobilityGarage.module.css';
/** V225 : traversée libre du monde natal (portes des régions, sentiers, compagnons). */
export interface MobilityOpenWorldPortV225 { companions: OpenCompanionV225[]; expeditions: Readonly<Record<string, unknown>>; onEnterRegion: (regionId: HomeworldRegionIdV68, exit: OpenWorldExitV225) => boolean;
  /** V229 : règlement des terres sauvages (honneur, matériaux, trophées, captures), avant l’écriture du registre de l’engin. */
  onWildsReport?: (exit: OpenWorldExitV225, travel: { modelId: string; isMount: boolean }) => string[];
  /** V236: return/gate entry, rewards and transport wear share one campaign transaction. */
  onTraversalReturnV236?: (exit: OpenWorldExitV225, checkpoint: TraversalCheckpointV236, regionId?: HomeworldRegionIdV68) => TraversalReceiptV236; net?: boolean; wilds?: HomeworldWildsV229 }
export interface MobilityGarageProps {openWorld?:MobilityOpenWorldPortV225;save:SaveGame;suspended?:boolean;onCommand:MobilityWriter;onMountCommand?:MountWriterV153;onRideCommand?:MountRideWriterV156;onClose:()=>void;onSound?:(id:GameSfxId)=>void;createSceneAudio?:()=>SceneAudioPort|null}
const modeLabels:Record<string,string>={purchase:'Échange aux Forges',quest:'Quête / recrutement',craft:'Fabrication',faction:'Réservé à une faction','training-loan':'Formation / remise du clan','clan-service':'Service du clan',insertion:'Insertion',narrative:'Narration','non-pilotable':'Non pilotable'};
export default function MobilityGarage({openWorld,save,suspended=false,onCommand,onMountCommand,onRideCommand,onClose,onSound,createSceneAudio}:MobilityGarageProps){
 const [travel,setTravel]=useState<{modelId:string;isMount:boolean;convoy?:OpenConvoyIdV225;resume?:TraversalResumeV236}|null>(null);
 const checkpointRef=useRef<TraversalCheckpointV236|null>(null);
 const pendingCheckpointRef=useRef<{previous:TraversalCheckpointV236;next:TraversalCheckpointV236}|null>(null);
 const [pendingTraversal,setPendingTraversal]=useState<TraversalCheckpointReadV236>({checkpoint:null,observed:null,failure:null});
 const refreshCheckpoint=()=>setPendingTraversal(readTraversalCheckpointV236());
 useEffect(()=>{
  const read=()=>{
   const loaded=readTraversalCheckpointV236();
   if(!travel&&loaded.checkpoint?.baseline.ownerCreatedAt===save.createdAt&&save.homeworldWildsV229?.settledRuns.includes(loaded.checkpoint.runId)&&loaded.observed!==null&&clearTraversalCheckpointV236(loaded.observed))setPendingTraversal(readTraversalCheckpointV236());
   else setPendingTraversal(loaded);
  };read();
  window.addEventListener('storage',read);return()=>window.removeEventListener('storage',read);
 },[save.createdAt,save.homeworldWildsV229,travel]);
 const [travelPick,setTravelPick]=useState(''),[travelConvoy,setTravelConvoy]=useState('');
 const [selected,setSelected]=useState(FORGE_DELIVERY_MODEL),[filter,setFilter]=useState('all'),[message,setMessage]=useState('');
 const ledger=useMemo(()=>save.mobilityV1??createMobilityLedger(save.createdAt),[save.mobilityV1,save.createdAt]);
 // V227 : la traversée est rejouée par le registre de l’engin ou de la monture (usure, énergie, fatigue).
 const reportTravel=(exit:OpenWorldExitV225)=>{if(!travel||!exit.segments.length)return [];
  const wildLines=openWorld?.onWildsReport?.(exit,travel)??[];if(wildLines.length)setMessage(wildLines.join(' '));
  if(travel.modelId===OPEN_FOOT_ID_V227)return wildLines;
  const mounts=save.mountsV153;
  const r=travel.isMount?(mounts&&onMountCommand?onMountCommand({type:'open-ride',mountId:travel.modelId,setup:exit.setup,segments:exit.segments,ownerCreatedAt:save.createdAt,expectedRevision:mounts.revision}):null)
   :onCommand({type:'open-travel',modelId:travel.modelId,setup:exit.setup,segments:exit.segments,ownerCreatedAt:save.createdAt,expectedRevision:ledger.revision});
  if(r)setMessage([r.message,...wildLines].join(' '));return [...(r?[r.message]:[]),...wildLines];};
 const preserveTraversal=(exit:OpenWorldExitV225):boolean=>{
  // Retain the exact attempt across a failed readback; never regenerate its timestamp on retry.
  const pending=pendingCheckpointRef.current;
  if(pending){
   const recovered=writeTraversalCheckpointV236(pending.next,pending.previous);
   if(!recovered.persisted){setMessage('Le dernier relevé n’est pas encore confirmé. Il reste disponible pour réessayer.');return false;}
   checkpointRef.current=pending.next;pendingCheckpointRef.current=null;
  }
  const previous=checkpointRef.current;if(!previous)return !openWorld?.onTraversalReturnV236;
  if(save.homeworldWildsV229?.settledRuns.includes(previous.runId)&&JSON.stringify(exit.segments)===JSON.stringify(previous.segments))return ownsTraversalCheckpointV236(previous);
  if(exit.runId!==previous.runId||JSON.stringify(exit.setup)!==JSON.stringify(previous.baseline.setup)||!traversalBaselineMatchesV236(previous,save)){
   setMessage('Le départ de cette traversée a changé. Le relevé précédent est conservé.');return false;
  }
  if(exit.navigationV239!==undefined&&(!validTraversalNavigationIntentV239(exit.navigationV239)||
   (exit.navigationV239.target?.transportId!==undefined&&exit.navigationV239.target.transportId!==previous.baseline.modelId))){
   setMessage('Le repère de navigation n’est pas valide. Le dernier relevé confirmé est conservé.');return false;
  }
  // An older caller omits this field; only an explicit null/null intent clears its saved guidance.
  const navigation=exit.navigationV239===undefined?previous.navigationV239:exit.navigationV239;
  if(exit.navigationV241!=null&&!cloneInstanceNavigationIntentV241(exit.navigationV241)){
   setMessage('Le repère du niveau n’est pas valide. Le dernier relevé confirmé est conservé.');return false;
  }
  const localNavigation=exit.navigationV241===undefined?previous.navigationV241:exit.navigationV241??undefined;
  if(JSON.stringify(exit.segments)===JSON.stringify(previous.segments)&&JSON.stringify(navigation)===JSON.stringify(previous.navigationV239)&&JSON.stringify(localNavigation)===JSON.stringify(previous.navigationV241))return ownsTraversalCheckpointV236(previous);
  const next:TraversalCheckpointV236={...previous,sequence:previous.sequence+1,savedAt:new Date().toISOString(),segments:exit.segments.map(segment=>[...segment]),
   ...(navigation===undefined?{}:{navigationV239:cloneTraversalNavigationIntentV239(navigation)}),
   ...(localNavigation?{navigationV241:cloneInstanceNavigationIntentV241(localNavigation)!}:{})};
  if(!localNavigation)delete next.navigationV241;
  pendingCheckpointRef.current={previous,next};
  const result=writeTraversalCheckpointV236(next,previous);
  if(result.persisted){checkpointRef.current=next;pendingCheckpointRef.current=null;return true;}
  setMessage(result.failure==='changed-record'?'Une autre session a repris cette traversée. Ce relevé n’a pas remplacé le sien.':'La reprise n’a pas pu être sauvegardée. Le dernier relevé confirmé est conservé.');return false;
 };
 const finishTraversal=(exit:OpenWorldExitV225,regionId?:HomeworldRegionIdV68):boolean=>{
  if(!travel||!openWorld)return false;
  const checkpoint=checkpointRef.current;
  if(checkpoint&&openWorld.onTraversalReturnV236){
   if(!preserveTraversal(exit))return false;
   const confirmed=checkpointRef.current!;
   const receipt=openWorld.onTraversalReturnV236(exit,confirmed,regionId);
   setMessage(receipt.lines.join(' '));if(!receipt.accepted)return false;
   clearTraversalCheckpointV236(JSON.stringify(confirmed));checkpointRef.current=null;refreshCheckpoint();setTravel(null);return true;
  }
  if(regionId){const entered=openWorld.onEnterRegion(regionId,exit);if(entered){reportTravel(exit);setTravel(null);}return entered;}
  const report=reportTravel(exit);setTravel(null);
  const reason=exit.returnReason==='duration'?'Retour automatique à la capitale · limite de 30 minutes atteinte, relevé préservé':exit.returnReason==='commands'?'Retour automatique à la capitale · capacité du relevé atteinte, relevé préservé':'Retour à la capitale';
  setMessage([reason+' · '+Math.round(exit.distance)+' u parcourues'+(exit.delivered?' · convoi livré':'')+'.',...report].join(' '));return true;
 };
 const launchTraversal=(selection:{modelId:string;isMount:boolean;convoy?:OpenConvoyIdV225})=>{
  if(!openWorld?.onTraversalReturnV236){setTravel(selection);return;}
  const existing=readTraversalCheckpointV236();setPendingTraversal(existing);
  if(existing.observed!==null||existing.failure){setMessage('Reprends ou abandonne explicitement le relevé existant avant de partir.');return;}
  const baseline=createTraversalBaselineV236(save,selection,{roadNetworkVersion:237,traversalMobilityVersion:238,instancesVersion:241,huntsVersion:242,huntContentVersion:243,questVersion:245,companionMotionVersion:246});if(!baseline){setMessage('Ce départ n’est plus disponible. Actualise le hangar.');return;}
  const checkpoint=newTraversalCheckpointV236(baseline,crypto.randomUUID(),crypto.randomUUID());
  const result=writeTraversalCheckpointV236(checkpoint,null);if(!result.persisted){setMessage('Le départ n’a pas pu être enregistré. Aucun relevé existant n’a été remplacé.');refreshCheckpoint();return;}
  checkpointRef.current=checkpoint;setTravel({...selection,resume:resumeTraversalCheckpointV236(checkpoint)});setMessage('Traversée enregistrée.');
 };
 const resumeTraversal=()=>{
  const candidate=pendingTraversal.checkpoint;if(candidate&&save.homeworldWildsV229?.settledRuns.includes(candidate.runId)){setMessage('Cette traversée a déjà été consignée.');if(pendingTraversal.observed!==null)clearTraversalCheckpointV236(pendingTraversal.observed);refreshCheckpoint();return;}
  if(!candidate||!traversalBaselineMatchesV236(candidate,save)){setMessage('Ce relevé ne correspond plus au départ de la campagne. Il est conservé.');return;}
  const claimed:TraversalCheckpointV236={...candidate,leaseId:crypto.randomUUID(),sequence:candidate.sequence+1,savedAt:new Date().toISOString()};
  const result=writeTraversalCheckpointV236(claimed,candidate);if(!result.persisted){setMessage('Une reprise plus récente ou une erreur de stockage empêche cette reprise.');refreshCheckpoint();return;}
  checkpointRef.current=claimed;
  setTravel({modelId:claimed.baseline.modelId,isMount:claimed.baseline.isMount,convoy:claimed.baseline.setup.convoy??undefined,resume:resumeTraversalCheckpointV236(claimed)});
  setMessage('Traversée reprise au dernier relevé confirmé.');
 };
 const model=MOBILITY_CATALOGUE.find(d=>d.id===selected)!;
 const owned=ledger.owned.find(v=>v.id===model.id);
 const stats=owned?mobilityStats(model.id,owned.upgrades,owned.condition):mobilityStats(model.id);
 const ride=save.mountRidesV156?.active?save.mountRidesV156:null;
 const rideMount=save.mountsV153?.mounts.find(mount=>mount.id===ride?.active?.mountId);
 const travelMount=travel?.isMount?save.mountsV153?.mounts.find(mount=>mount.id===travel.modelId):undefined;
 const allowed=!suspended&&!ledger.active&&!ride;
 const order=(action:MobilityOrder)=>{if(!allowed)return;const r=onCommand({...action,ownerCreatedAt:save.createdAt,expectedRevision:ledger.revision});setMessage(r.message);if(r.accepted)onSound?.('select');return r;};
 const entries=MOBILITY_CATALOGUE.filter(d=>filter==='all'||filter==='owned'&&(ledger.owned.some(v=>v.id===d.id)||!!save.mountsV153?.mounts.some(v=>v.id===d.id))||filter==='sale'&&d.shopEnabled||filter==='pilotable'&&d.trialEnabled||filter===d.kind);
 const paidAllowed=allowed&&ledger.recoveryDebt===0;
 const reward=ledger.trainingReward;
 const claimAllowed=paidAllowed&&reward?.status==='available'&&mobilityRankIndex(save.profile.rankId)>=mobilityRankIndex('blooded');
 const purchaseRequirements=[
  !ledger.circulationPermit?'Passer l’épreuve de pilotage avec le Grav-Sled d’apprentissage.':null,
  mobilityRankIndex(save.profile.rankId)<mobilityRankIndex(model.minimumRank)?'Faire reconnaître le rang Blooded.':null,
  model.purchasePrice!==null&&save.profile.clanMarks<model.purchasePrice?`Il manque ${model.purchasePrice-save.profile.clanMarks} marques.`:null,
 ].filter(Boolean);
 const canBuy=paidAllowed&&!owned&&model.shopEnabled&&purchaseRequirements.length===0;
 const permitAndRank=ledger.circulationPermit&&mobilityRankIndex(save.profile.rankId)>=mobilityRankIndex(model.minimumRank);
 const skimmer=model.id===SAND_SKIMMER_MODEL;
 const carrier=model.id===TROPHY_CARRIER_MODEL;
 const sandmaw=skimmer?mobilitySandSkimmerProof(save):null;
 const displayedTrophy=carrier&&mobilityTrophyConvoyAvailable(save);
 const canDrive=paidAllowed&&model.trialEnabled&&permitAndRank&&!!owned&&owned.condition>=25&&owned.energy>=10&&
  (!carrier||!!ledger.trophyHallRefit)&&(!skimmer||!!ledger.sandSkimmer);
 const deliveryBike=model.id===FORGE_DELIVERY_MODEL&&owned?.acquiredBy==='purchase';
 return <section className={styles.shell} aria-labelledby="mobility-title" data-mobility-garage>
  <header className={styles.heading}><div><small>FORGES · COMPTOIR DES CONVOIS</small><h2 id="mobility-title">Registre de mobilité</h2><p>Échanges, entretien et aire de conduite du clan</p></div><div className={styles.balance}><strong>{save.profile.clanMarks.toLocaleString('fr-FR')}</strong><span>marques de clan</span><span>Marque de pilote : {ledger.circulationPermit?'gravée':'à obtenir'}</span><span data-mobility-owned-count={ledger.owned.length}>{ledger.owned.length} engin(s) au hangar</span></div></header>
  {ledger.recoveryDebt>0&&<section className={styles.notice} aria-label="Dû de remorquage"><strong>Récupération à régler · {ledger.recoveryDebt} marques</strong><p>Le retour de sécurité conserve les dommages et la réserve. Les sorties personnelles et l’atelier sont suspendus jusqu’au règlement ; les chasses à pied restent accessibles.</p><button disabled={!allowed||save.profile.clanMarks<ledger.recoveryDebt} onClick={()=>order({type:'settle-recovery',expectedCost:ledger.recoveryDebt})}>Régler le remorquage · {ledger.recoveryDebt} marques</button></section>}
  {travel&&openWorld ? <HomeworldOpenWorldV225 key={travel.resume?.runId??travel.modelId} modelId={travel.modelId} isMount={travel.isMount} convoy={travel.convoy}
     companionArtV251={save.houndsV147?.hounds}
     playerVisualV246={{appearance:save.appearance,armorId:save.loadout.armorId,weaponIds:save.loadout.weaponIds,gearIds:save.loadout.gearIds,gauntletVariantId:save.gauntletV134?.equippedId}}
     immersive knownDiscoveries={openWorld.wilds?.discovered} runId={travel.resume?.runId} resume={travel.resume}
     huntsSetupV242={huntsSetupFromSaveV242(save)}
     huntContentSetupV243={huntContentSetupFromSaveV243(save)}
     questSetupV245={questSetupFromSaveV245(save)}
     onCheckpoint={openWorld.onTraversalReturnV236?preserveTraversal:undefined}
     net={travel.resume?.setup.net??!!openWorld.net} mountBond={travel.resume?.setup.mountBond??save.mountsV153?.mounts.find(m=>m.id===travel.modelId)?.bond??0}
     levels={checkpointRef.current?.baseline.levels??ledger.owned.find(v=>v.id===travel.modelId)?.upgrades}
     energy={checkpointRef.current?.baseline.energy??(travel.isMount?(travelMount?100-travelMount.fatigue:undefined):ledger.owned.find(v=>v.id===travel.modelId)?.energy)}
     condition={checkpointRef.current?.baseline.condition??(travel.isMount?(travelMount?100-travelMount.injury:undefined):ledger.owned.find(v=>v.id===travel.modelId)?.condition)}
     companions={travel.resume?.setup.companions??openWorld.companions} expeditions={travel.resume?Object.fromEntries(travel.resume.setup.expeditions.map(id=>[id,true])):openWorld.expeditions} suspended={suspended}
     onEnterRegion={(id,exit)=>finishTraversal(exit,id)} onExit={exit=>finishTraversal(exit)}/>
  : ride&&onRideCommand&&!ledger.active ? <MountRidingYardV156 key={`${save.createdAt}:ride:${ride.active!.id}`} state={ride} appearance={rideMount?.appearance} riderAppearance={save.appearance} riderArmorId={save.loadout.armorId} riderWeaponIds={save.loadout.weaponIds} riderGearIds={save.loadout.gearIds} bindings={save.settings.controlBindings} suspended={suspended} onCommand={onRideCommand} onSound={onSound} createSceneAudio={createSceneAudio}/> : ledger.active ? <MobilityDrivingYard key={`${save.createdAt}:${ledger.active.id}`} state={ledger} bindings={save.settings.controlBindings} suspended={suspended} onCommand={onCommand} onSound={onSound} createSceneAudio={createSceneAudio}/> : <>
   {openWorld&&(()=>{const choices=[...ledger.owned.filter(v=>v.condition>=25&&v.energy>=10&&mobilityDefinition(v.id)).map(v=>({id:v.id,isMount:false,label:mobilityDefinition(v.id)!.name+' · état '+Math.round(v.condition)})),
     ...(save.mountsV153?.mounts??[]).filter(m=>m.bond>=50&&m.injury<50&&mobilityDefinition(m.id)).map(m=>({id:m.id,isMount:true,label:mobilityDefinition(m.id)!.name+' (monture, lien '+m.bond+', fatigue '+m.fatigue+')'})),
     {id:OPEN_FOOT_ID_V227,isMount:false,label:'À pied · voies communes et sentiers réservés'}];
    const pick=choices.find(c=>c.id===travelPick)??choices[0];
    const w=openWorld.wilds;
    return <section className={styles.notice} aria-label="Traversée du monde natal" data-open-world-entry-v225>
     {w&&<details data-wilds-v229><summary>Registre des terres sauvages · honneur gagné {w.honorEarned} · {w.trophies.length} trophée(s) · {w.discovered.length} lieu(x)</summary>
      <p>Prises dignes : {w.tally.worthy} · partagées (recrues, patrouilles) : {w.tally.shared} · Bad Bloods : {w.tally.badBloods} · captures : {w.tally.captures} · relâchées : {w.tally.released}</p>
      {w.trophies.length>0&&<ul>{w.trophies.map(t=><li key={t.id+t.runId}>{t.label}{t.by==='hound'?' (chien)':''}</li>)}</ul>}
      <p>Matériaux : {Object.entries(w.materials).map(([m,n])=>m+' ×'+n).join(', ')||'aucun'}</p></details>}
     {openWorld.onTraversalReturnV236&&pendingTraversal.observed!==null&&<div data-traversal-resume-v236>
      <strong>Une traversée est en attente</strong>
      <p>{pendingTraversal.checkpoint?`${pendingTraversal.checkpoint.baseline.modelId===OPEN_FOOT_ID_V227?'À pied':mobilityDefinition(pendingTraversal.checkpoint.baseline.modelId)?.name??'Traversée'} · ${Math.floor(pendingTraversal.checkpoint.segments.reduce((n,segment)=>n+segment[3],0)/60)} secondes de parcours conservées.`:'Le relevé ne peut pas être lu par cette version ; il reste conservé.'}</p>
      {pendingTraversal.checkpoint&&pendingTraversal.checkpoint.baseline.setup.roadNetworkVersion!==237&&<p>Cette reprise conserve les routes de ton départ et les sentiers de frontière ouverts par tes expéditions.</p>}
      {pendingTraversal.checkpoint&&pendingTraversal.checkpoint.baseline.setup.traversalMobilityVersion!==238&&<p>Cette reprise conserve le mode de déplacement choisi au départ.</p>}
      {pendingTraversal.checkpoint&&pendingTraversal.checkpoint.baseline.ownerCreatedAt!==save.createdAt&&<p>Le relevé appartient à une autre campagne.</p>}
      {pendingTraversal.checkpoint?.baseline.ownerCreatedAt===save.createdAt&&!traversalBaselineMatchesV236(pendingTraversal.checkpoint,save)&&<p>Le départ a changé depuis ce relevé ; il ne peut pas être appliqué à l’état actuel.</p>}
      <button disabled={!allowed||!pendingTraversal.checkpoint||!traversalBaselineMatchesV236(pendingTraversal.checkpoint,save)} onClick={resumeTraversal}>Reprendre la traversée</button>
      <button disabled={suspended} onClick={()=>{if(pendingTraversal.observed!==null&&clearTraversalCheckpointV236(pendingTraversal.observed)){setMessage('Relevé de traversée abandonné, sans attribuer de récompense.');refreshCheckpoint();}else{setMessage('Le relevé a changé ou ne peut pas être effacé.');refreshCheckpoint();}}}>Abandonner ce relevé</button>
     </div>}
     <strong>Traversée du monde natal</strong>
     <p>Sors par la porte des Forges : de larges chaussées communes relient les dix régions et leurs secteurs. Les sentiers à pied et les passages pour montures offrent des raccourcis réservés à leur mode de déplacement. Le désert comporte aussi des corridors naturels sans trace, exposés aux dangers du terrain. Les convois se livrent aux vrais lieux.{openWorld.companions.length?' Avec toi : '+openWorld.companions.map(c=>c.name).join(', ')+'.':''}</p>
     <p>À l’arrêt, F permet de continuer à pied puis de retrouver et reprendre ton transport sur place ; un convoi chargé doit être livré avant de descendre.</p>
     <p>La carte indique aussi les maisons des clans et les grottes. Rejoins leur seuil à pied et utilise E pour entrer ; chaque étage possède sa carte, ses passages et son point de retour vers la surface.</p>
     <p>Les galeries abritent des prédateurs et un dominant dans leur chambre profonde. Consulte les contrats avec J ; X utilise les lames, C le plasma et V l’esquive. Rapporte tes prises vivant à un accueil de clan ou à la capitale pour les consigner.</p>
     <p>Chaque région possède aussi un vaste territoire élite, accessible au rang Élite après son rapport régional et la remise du contrat souterrain. Ses chemins accueillent les transports autorisés ; son world boss s’éveille après la chute du dominant et du géant.</p>
     <p>Dans les territoires élite, maintiens E à pied et à l’arrêt pour examiner les indices. Le carnet indique leur ordre et la proie à chasser ensuite. Les relevés partiels se conservent après un retour vivant au clan ; chaque contrat achevé reçoit sa récompense une seule fois.</p>
     <p>Les pistes inhabituelles ouvrent aussi les histoires des régions et des profondeurs. Examine avec E, consulte leur suite dans J et décide sur le terrain. Le retour vivant au clan conserve les actes et les choix ; certaines histoires se prolongent en plusieurs chapitres jusque dans les terres élites.</p>
     {choices.length===0?<p>Aucun engin en état (25 % et 10 d’énergie) ni monture à 50 de lien.</p>:<>
      <select aria-label="Engin ou monture" value={pick?.id} onChange={e=>setTravelPick(e.target.value)} disabled={!allowed}>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select>
      <select aria-label="Convoi" value={travelConvoy} onChange={e=>setTravelConvoy(e.target.value)} disabled={!allowed}><option value="">Sans convoi</option>{OPEN_CONVOYS_V225.map(c=><option key={c.id} value={c.id}>{c.label} · {c.kg} kg</option>)}</select>
      <button disabled={!allowed||!pick||!!(openWorld.onTraversalReturnV236&&pendingTraversal.observed!==null)} onClick={()=>pick&&launchTraversal({modelId:pick.id,isMount:pick.isMount,convoy:(travelConvoy||undefined) as OpenConvoyIdV225|undefined})}>Partir</button></>}
    </section>;})()}
   <section className={styles.notice} aria-label="Engin d’apprentissage"><strong>{ledger.circulationPermit?'Aire des convois':'Obtenir la marque de pilote'}</strong><p>Un Grav-Sled est confié pour les trois balises, un chargement et le retour au sas. Cet engin confié ne donne ni propriété, ni rang, ni honneur.</p><button onClick={()=>order({type:'start',modelId:'scout_grav_sled',loaned:true})} disabled={!allowed}>Prendre le Grav-Sled de formation</button></section>
   <section className={styles.notice} aria-label="Remise du Grav-Sled" data-mobility-training-reward={reward?.status??'unearned'}>
    <strong>Le sceau du convoyeur</strong>
    {reward?.status==='available'?<><p>Le chargement est rentré et le trajet est consigné. Le clan peut te confier le Grav-Sled de cette formation, une seule fois, après reconnaissance du rang Blooded.</p><p>État à la remise : {reward.course.condition.toFixed(1)} % · réserve : {reward.course.energy.toFixed(1)} %. Aucune réparation ou recharge offerte.</p><button disabled={!claimAllowed} onClick={()=>{if(reward){const result=order({type:'claim-training',rewardRunId:reward.runId});if(result?.accepted)setSelected('scout_grav_sled');}}}>Recevoir le Grav-Sled du clan</button></>:reward?.status==='claimed'?<p>La remise est inscrite au registre. Ton Grav-Sled apparaît dans « Au hangar » ; les prochains engins confiés ne le réparent pas et ne créent pas un second engin.</p>:<p>Termine une formation en tant que Blooded, ramène le colis et remise l’engin confié au sas. La marque de pilote seule, une ancienne attestation ou un retour de sécurité ne vaut pas remise.</p>}
   </section>
   <div className={styles.layout}>
    <aside className={styles.catalogue}><label htmlFor="mobility-filter">Registre du clan</label><select id="mobility-filter" value={filter} onChange={e=>setFilter(e.target.value)} disabled={suspended}><option value="all">Tous les modèles · 50</option><option value="sale">Modèles échangés aux Forges</option><option value="owned">Mon hangar</option><option value="pilotable">Modèles pilotables</option><option value="machine">Machines</option><option value="mount">Montures</option></select>
     <div role="list" className={styles.items}>{entries.map(d=><div role="listitem" key={d.id}><button type="button" data-mobility-model={d.id} aria-pressed={selected===d.id} onClick={()=>setSelected(d.id)} disabled={suspended} className={selected===d.id?styles.selected:''}><small>{String(d.index).padStart(2,'0')} · {d.kind==='mount'?'MONTURE':'MACHINE'}</small><strong>{d.name}</strong><span>{ledger.owned.some(v=>v.id===d.id)?'Au hangar':save.mountsV153?.mounts.some(v=>v.id===d.id)?'Monture recrutée':modeLabels[d.acquisitionMode]}</span></button></div>)}</div>{entries.length===0&&<p>Aucun modèle dans cette sélection.</p>}
    </aside>
    <article className={styles.detail} aria-label={model.name}>
     <div className={styles.heading}><div><small>{model.family} · palier {model.tier}</small><h3>{model.name}</h3></div><span className={styles.tag}>{owned||save.mountsV153?.mounts.some(v=>v.id===model.id)?'POSSESSION CONFIRMÉE':modeLabels[model.acquisitionMode]}</span></div>
     <MobilitySourcePreview key={model.id} modelId={model.id} name={model.name} silhouette={model.silhouette}/>
     <p>{model.role}</p>
     <dl className={styles.metrics}><div><dt>Vitesse de piste</dt><dd>{stats.speed.toFixed(1)} u/s</dd></div><div><dt>Accélération</dt><dd>{stats.acceleration.toFixed(1)} u/s²</dd></div><div><dt>Charge utile</dt><dd>{stats.capacity.toFixed(0)} kg</dd></div><div><dt>Résistance aux chocs</dt><dd>{(stats.collisionResistance*100).toFixed(0)} %</dd></div></dl>
     <p className={styles.hint}>Valeurs originales d’équilibrage de la piste, pas des mesures canoniques. Les capacités annoncées dans la bible ne sont pas toutes jouables.</p>
     <section><h4>Obtention et disponibilité</h4><p>{model.acquisition}</p>{model.shopEnabled?<><p>Échange : <strong>{model.purchasePrice} marques</strong> · marque de pilote et rang Blooded requis.</p>{!owned&&purchaseRequirements.length>0&&<ul>{purchaseRequirements.map(requirement=><li key={requirement}>{requirement}</li>)}</ul>}<button disabled={!canBuy} onClick={()=>order({type:'buy',modelId:model.id,expectedCost:model.purchasePrice!})}>{owned?'Déjà au hangar':`Confirmer l’échange · ${model.purchasePrice} marques`}</button></>:<p className={styles.tag}>{model.id==='kha_rha'?'Confiance requise avant recrutement ou adoption.':'Ce modèle s’obtient par la voie indiquée ci-dessus.'}</p>}</section>
     {skimmer&&!ledger.sandSkimmer&&<section className={styles.notice} data-sand-skimmer={sandmaw?'eligible':'unearned'}>
      <h4>Remise du Skimmer</h4>
      <p>{sandmaw?'Les mandibules de la Matriarche sont inscrites. Le clan te remet le Skimmer au comptoir et tu gardes la prise.':'Termine « Le chant sous les dunes » sur Serekh-9 et extrais les mandibules de la Matriarche avant de revenir au comptoir.'}</p>
      <p>Rang Blooded et marque de pilote requis.</p>
      <button disabled={!paidAllowed||!permitAndRank||!sandmaw}
       onClick={()=>{if(sandmaw)order({type:'claim-sand-skimmer',trophyId:sandmaw.trophyId});}}>Recevoir le Skimmer des dunes</button>
     </section>}
     {carrier&&<section className={styles.notice} data-trophy-convoy={displayedTrophy?'eligible':'unearned'}>
      <h4>Porteur de trophées confié par le clan</h4>
      <p>Expose une prise dans la Salle des trophées de ton vaisseau, puis demande au comptoir que le clan te le confie. Le clan garde le porteur à la remise.</p>
      <p>Le convoi transporte un coffre d’exercice de 75 kg.</p>
      {ledger.trophyHallRefit?<p data-trophy-carrier-owned>Ton porteur personnel est disponible au hangar. L’engin confié garde son propre châssis.</p>
       :<p>Fais agrandir ta Salle des trophées au poste du vaisseau pour recevoir le modèle personnel.</p>}
      <button disabled={!paidAllowed||!permitAndRank||!displayedTrophy}
       onClick={()=>order({type:'start',modelId:TROPHY_CARRIER_MODEL,loaned:true,route:'trophy-convoy'})}>Emprunter le porteur du clan</button>
     </section>}
     {owned&&<section data-mobility-maintenance><h4>Hangar · état persistant</h4><p>État {owned.condition.toFixed(1)} % · réserve {owned.energy.toFixed(1)} % · trajet {owned.distance.toFixed(0)} unités de piste</p><div className={styles.actions}>{(['repair','recharge','care']as const).map(type=>{const cost=mobilityServiceQuote(ledger,model.id,type);if((type==='care')!==(model.kind==='mount'))return null;return <button key={type} disabled={!paidAllowed||cost===null||save.profile.clanMarks<(cost??Infinity)} onClick={()=>order({type,modelId:model.id,expectedCost:cost!})}>{type==='repair'?'Réparer':type==='recharge'?'Recharger':'Soigner / reposer'}{cost!==null?` · ${cost} marques`:' · inutile'}</button>;})}<button disabled={!canDrive} onClick={()=>order({type:'start',modelId:model.id,loaned:false,...(skimmer?{route:'dunes-crossing'}:carrier?{route:'trophy-convoy'}:{})})}>{skimmer?'Rejoindre la piste des dunes':carrier?'Piloter le porteur personnel':'Sortir sur l’aire'}</button></div>
      {model.kind==='machine'&&<div className={styles.modules}>{MOBILITY_MODULES.map(mod=>{const preview=mobilityUpgradePreview(ledger,model.id,mod.id);const cost=mobilityServiceQuote(ledger,model.id,'upgrade',mod.id);return <article key={mod.id}><strong>{mod.name} · {owned.upgrades[mod.id]}/3</strong><p>{mod.description}</p>{preview&&<div data-upgrade-preview={mod.id}><p className={styles.hint}>Avant → après · état {preview.condition.toFixed(1)} %, sans cargaison</p><dl className={styles.comparison}>{MOBILITY_STAT_LABELS.map(stat=>{const scale='scale' in stat?stat.scale:1;const before=preview.current[stat.key]*scale,after=preview.next[stat.key]*scale;return <div key={stat.key}><dt>{stat.label}</dt><dd>{before.toFixed(stat.decimals)} → <strong>{after.toFixed(stat.decimals)}</strong> {stat.unit}</dd></div>;})}</dl></div>}<button disabled={!paidAllowed||cost===null||save.profile.clanMarks<(cost??Infinity)} onClick={()=>order({type:'upgrade',modelId:model.id,module:mod.id,expectedCost:cost!})}>{cost===null?'Niveau maximal':`Installer · ${cost} marques`}</button></article>;})}</div>}
     </section>}
     {deliveryBike&&<section className={styles.notice} aria-label="Livraison des Forges" data-forge-delivery={ledger.forgeDelivery?'paid':'available'}>
      <h4>Livraison des Forges</h4>
      {ledger.forgeDelivery?<p>Contrat consigné · {ledger.forgeDelivery.marks} marques versées.</p>:<>
       <p>Prends les balises dans l’ordre, charge la caisse de 25 kg au quai nord-ouest et rapporte-la au sas. La preuve de fin de sortie ouvre un tribut de {FORGE_DELIVERY_MARKS} marques, une fois par campagne.</p>
       <button disabled={!canDrive} onClick={()=>order({type:'start',modelId:model.id,loaned:false,route:'forge-delivery'})}>Prendre le contrat des Forges</button>
      </>}
     </section>}
     {model.kind==='mount'&&<MobilityMountsV153 save={save} mountId={model.id} allowed={allowed} onCommand={onMountCommand} onRideCommand={onRideCommand} onMessage={setMessage}/>}
     <details><summary>Doctrine, limites et biomes</summary><p>{model.source_class}</p><p>Biomes : {model.biomes.join(', ')}.</p><p>Contraintes : {model.weaknesses.join(' · ')}.</p><p>Capacités de conception : {model.abilities.join(' · ')}.</p><p>Gabarit proposé : {model.dimensions} · équipage : {model.crew}.</p><p>Chasses montées, transfert orbital, variantes d’état, animations et sons dédiés restent suivis séparément ; aucune propriété de compagnon n’est créée par ce catalogue.</p></details>
    </article>
   </div>
   {ledger.lastReport&&<p className={styles.notice}>Dernière sortie : {ledger.lastReport.result==='passed'?'circuit validé':ledger.lastReport.result==='recovered'?'récupération de sécurité':'engin remisé'} · {ledger.lastReport.distance.toFixed(0)} unités · {ledger.lastReport.impacts} impacts.</p>}
   <p role="status">{message}</p><button onClick={onClose} disabled={suspended}>Retour au comptoir des Forges</button>
  </>}
 </section>;
}
