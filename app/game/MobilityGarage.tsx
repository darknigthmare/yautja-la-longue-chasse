"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";
import {useEffect,useMemo,useRef,useState} from 'react';
import type {SaveGame} from './types';
import {playerProstheticsVisualV1} from './playerProstheticsVisualV1';
import type {GameSfxId} from './sound';
import type {SceneAudioPort} from './systems/sceneAudio';
import {MOBILITY_CATALOGUE,MOBILITY_MODULES,SAND_SKIMMER_MODEL,TROPHY_CARRIER_MODEL,mobilityDefinition,mobilityStats,mobilityRankIndex} from './systems/mobility/catalogue';
import {createMobilityLedger,FORGE_DELIVERY_MARKS,FORGE_DELIVERY_MODEL,mobilitySandSkimmerProof,mobilityServiceQuote,mobilityTrophyConvoyAvailable,mobilityForgeCoolingOfferV1,SERPENT_HUNT_BIKE_V1,SERPENT_HUNT_QUEST_V1,mobilitySerpentHuntOffer,wreckArmorOfferV22,type MobilityOrder} from './systems/mobility/ledger';
import {mobilityUpgradePreview,MOBILITY_BUILD_PLANS_V1,mobilityBuildNextV1,MOBILITY_STAT_LABELS} from './systems/mobility/workshop';
import {CHASSIS_LIMIT_PER_MODEL_V21,CHASSIS_TOTAL_LIMIT_V21,chassisCountV21} from './systems/mobility/chassisV21';
import {WRECK_SALVAGE_V22} from './systems/mobility/wreckSalvageV22';
import {DERELICT_RECOVERY_V23} from './systems/mobility/derelictRecoveryV23';
import {BADLANDS_COASTAL_SKIFF_V1,badlandsCoastalSkiffRefusalV1} from './systems/mobility/badlandsCoastalSkiffV1';
import {tribunalAccessV147} from './systems/honorTribunalV147';
import type {MobilityWriter} from './systems/mobility/controller';
import MobilityDrivingYard from './MobilityDrivingYard';
import CanopyFlightSchoolV262 from './CanopyFlightSchoolV262';
import UtilityCrewWorkshopV263 from './UtilityCrewWorkshopV263';
import UtilityAvailabilityV265, { type UtilityAvailabilityModelV265 } from './UtilityAvailabilityV265';
import { canopyCarryEquipmentV265 } from './systems/homeworldCanopyCarryEquipmentV265';
import {CANOPY_TRAINING_V262,canopyTrainingOfferV262} from './systems/mobility/canopyTrainingV262';
import HomeworldOpenWorldV225, { type OpenTravelCommitResultV229, type OpenWorldExitV225 } from './HomeworldOpenWorldV225';
import type { HomeworldWildsV229 } from './systems/homeworldWildsV229';
import type { OpenTravelDepartureV229 } from './systems/openTravelSettlementV229';
import { huntsSetupFromSaveV242 } from './systems/homeworldHuntCampaignV242';
import { huntContentSetupFromSaveV243 } from './systems/homeworldHuntContentCampaignV243';
import { questSetupFromSaveV245 } from './systems/homeworldQuestsV245';
import { OPEN_CONVOYS_V225, OPEN_FOOT_ID_V227, type OpenCompanionV225, type OpenConvoyIdV225 } from './systems/homeworldOpenWorldV225';
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import MobilitySourcePreview from './MobilitySourcePreview';
import MobilityLiveryPanelV20 from './MobilityLiveryPanelV20';
import {VEHICLE_LIVERY_COST_V20,vehicleLiveryForV20,vehicleLiveryMatchesV20} from './systems/mobility/vehicleLiveryV20';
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
export interface MobilityOpenWorldPortV225 { companions: OpenCompanionV225[]; expeditions: Readonly<Record<string, unknown>>;
  onEnterRegion: (regionId: HomeworldRegionIdV68, exit: OpenWorldExitV225, travel: OpenTravelDepartureV229) => OpenTravelCommitResultV229;
  /** One confirmed write settles the wilds report and the vehicle or mount register. */
  onWildsReport: (exit: OpenWorldExitV225, travel: OpenTravelDepartureV229) => OpenTravelCommitResultV229;
  onTraversalReturnV236?: (exit: OpenWorldExitV225, checkpoint: TraversalCheckpointV236, regionId?: HomeworldRegionIdV68) => TraversalReceiptV236; net?: boolean; wilds?: HomeworldWildsV229 }
export interface MobilityGarageProps {openWorld?:MobilityOpenWorldPortV225;save:SaveGame;suspended?:boolean;onCommand:MobilityWriter;onMountCommand?:MountWriterV153;onRideCommand?:MountRideWriterV156;onSaddleForge?:(mountId:string,clanId:string)=>boolean;onClose:()=>void;onSound?:(id:GameSfxId)=>void;createSceneAudio?:()=>SceneAudioPort|null}
const modeLabels:Record<string,string>={purchase:'Échange aux Forges',quest:'Quête / recrutement',craft:'Fabrication',faction:'Réservé à une faction','training-loan':'Formation / remise du clan','clan-service':'Service du clan',insertion:'Insertion',narrative:'Narration','non-pilotable':'Non pilotable'};
export default function MobilityGarage({openWorld,save,suspended=false,onCommand,onMountCommand,onRideCommand,onSaddleForge,onClose,onSound,createSceneAudio}:MobilityGarageProps){
 const prostheticsVisualV1=useMemo(()=>playerProstheticsVisualV1(save.prostheticsV1,save.createdAt),[save.prostheticsV1,save.createdAt]);
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, [save]);
 const [travel,setTravel]=useState<(OpenTravelDepartureV229&{convoy?:OpenConvoyIdV225;resume?:TraversalResumeV236;baseline?:TraversalCheckpointV236["baseline"]})|null>(null);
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
 const [canopySchool,setCanopySchool]=useState(false);
 const [utilityWorkshop,setUtilityWorkshop]=useState<'mobile_forge'|'grand_trophy_hauler'|null>(null);
 const [selected,setSelected]=useState(FORGE_DELIVERY_MODEL),[filter,setFilter]=useState('all'),[message,setMessage]=useState(''),[buildPlan,setBuildPlan]=useState('scout');
 const [selectedChassisV21,setSelectedChassisV21]=useState<string|null>(null);
 const ledger=useMemo(()=>save.mobilityV1??createMobilityLedger(save.createdAt),[save.mobilityV1,save.createdAt]);
 const canopyEquipment=useMemo(()=>canopyCarryEquipmentV265(save.appearance,save.loadout.weaponIds),[save.appearance,save.loadout.weaponIds]);
 const reportTravel=(exit:OpenWorldExitV225):OpenTravelCommitResultV229=>{
  if(!travel||!openWorld)return {status:'write-refused',message:'Le départ de cette traversée n’est plus disponible.'};
  return openWorld.onWildsReport(exit,travel);
 };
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
 const finishTraversal=(exit:OpenWorldExitV225,regionId?:HomeworldRegionIdV68):OpenTravelCommitResultV229=>{
  if(!travel||!openWorld)return {status:'write-refused',message:'Le départ de cette traversée n’est plus disponible.'};
  const checkpoint=checkpointRef.current;
  if(checkpoint&&openWorld.onTraversalReturnV236){
   if(!preserveTraversal(exit))return {status:'write-refused',message:'Le dernier relevé doit être confirmé avant ce retour.'};
   const confirmed=checkpointRef.current!;
   const receipt=openWorld.onTraversalReturnV236(exit,confirmed,regionId);
   setMessage(receipt.lines.join(' '));
   if(!receipt.accepted)return {status:'write-refused',message:receipt.lines.join(' ')||'Le retour n’est pas encore confirmé.'};
   clearTraversalCheckpointV236(JSON.stringify(confirmed));checkpointRef.current=null;refreshCheckpoint();setTravel(null);
   return {status:'accepted'};
  }
  const result=regionId?openWorld.onEnterRegion(regionId,exit,travel):reportTravel(exit);
  if(result.status==='accepted'||result.status==='already-settled'){
   setTravel(null);
   const reason=exit.returnReason==='duration'?'Retour automatique à la capitale · limite de 30 minutes atteinte, relevé préservé':exit.returnReason==='commands'?'Retour automatique à la capitale · capacité du relevé atteinte, relevé préservé':'Retour à la capitale';
   if(!regionId)setMessage(reason+' · '+Math.round(exit.distance)+' u parcourues'+(exit.delivered?' · convoi livré':'')+'.');
  }else if (result.status==='gate-refused'||result.status==='write-refused') setMessage(result.message);
  return result;
 };
 const launchTraversal=(selection:{modelId:string;isMount:boolean;convoy?:OpenConvoyIdV225})=>{
  const departure:OpenTravelDepartureV229&{convoy?:OpenConvoyIdV225}={...selection,runId:crypto.randomUUID(),ownerCreatedAt:save.createdAt,
    expectedRevision:selection.modelId===OPEN_FOOT_ID_V227?null:selection.isMount?(save.mountsV153?.revision??0):ledger.revision};
  if(!openWorld?.onTraversalReturnV236){setTravel(departure);return;}
  const existing=readTraversalCheckpointV236();setPendingTraversal(existing);
  if(existing.observed!==null||existing.failure){setMessage('Reprends ou abandonne explicitement le relevé existant avant de partir.');return;}
  const baseline=createTraversalBaselineV236(save,selection,{canopyEquipmentVersionV265:265,canopyFlightVersion:264,canopyCarryVersion:262,rulesVersion:2,companionMotionVersion:246,roadNetworkVersion:237,traversalMobilityVersion:238,instancesVersion:241,huntsVersion:242,huntContentVersion:243,questVersion:245});if(!baseline){setMessage('Ce départ n’est plus disponible. Actualise le hangar.');return;}
  const checkpoint=newTraversalCheckpointV236(baseline,departure.runId,crypto.randomUUID());
  const result=writeTraversalCheckpointV236(checkpoint,null);if(!result.persisted){setMessage('Le départ n’a pas pu être enregistré. Aucun relevé existant n’a été remplacé.');refreshCheckpoint();return;}
  checkpointRef.current=checkpoint;setTravel({...departure,baseline:checkpoint.baseline,resume:resumeTraversalCheckpointV236(checkpoint)});setMessage('Traversée enregistrée.');
 };
 const resumeTraversal=()=>{
  const candidate=pendingTraversal.checkpoint;if(candidate&&save.homeworldWildsV229?.settledRuns.includes(candidate.runId)){setMessage('Cette traversée a déjà été consignée.');if(pendingTraversal.observed!==null)clearTraversalCheckpointV236(pendingTraversal.observed);refreshCheckpoint();return;}
  if(!candidate||!traversalBaselineMatchesV236(candidate,save)){setMessage('Ce relevé ne correspond plus au départ de la campagne. Il est conservé.');return;}
  const claimed:TraversalCheckpointV236={...candidate,leaseId:crypto.randomUUID(),sequence:candidate.sequence+1,savedAt:new Date().toISOString()};
  const result=writeTraversalCheckpointV236(claimed,candidate);if(!result.persisted){setMessage('Une reprise plus récente ou une erreur de stockage empêche cette reprise.');refreshCheckpoint();return;}
  checkpointRef.current=claimed;
  setTravel({runId:claimed.runId,ownerCreatedAt:claimed.baseline.ownerCreatedAt,expectedRevision:claimed.baseline.isMount?claimed.baseline.mountsRevision:claimed.baseline.mobilityRevision,modelId:claimed.baseline.modelId,isMount:claimed.baseline.isMount,convoy:claimed.baseline.setup.convoy??undefined,baseline:claimed.baseline,resume:resumeTraversalCheckpointV236(claimed)});
  setMessage('Traversée reprise au dernier relevé confirmé.');
 };
 const model=MOBILITY_CATALOGUE.find(d=>d.id===selected)!;
 const baseChassis=ledger.owned.find(v=>v.id===model.id);
 const extraChassis=ledger.chassisV21?.entries.filter(v=>v.id===model.id)??[];
 const restoredChassis=ledger.derelictV23?.commissioned?.vehicle;
 const recoveredChassis=restoredChassis?.id===model.id?restoredChassis:null;
 const chosenExtra=extraChassis.find(v=>v.chassisIdV21===selectedChassisV21) ??
   (recoveredChassis?.chassisIdV21===selectedChassisV21?recoveredChassis:undefined);
 const selectedChassisIdV21=chosenExtra?.chassisIdV21;
 const chassisArg=selectedChassisIdV21?{chassisIdV21:selectedChassisIdV21}:{};
 const owned=chosenExtra??baseChassis;
 const stats=owned?mobilityStats(model.id,owned.upgrades,owned.condition):mobilityStats(model.id);
 const ride=save.mountRidesV156?.active?save.mountRidesV156:null;
 const rideMount=save.mountsV153?.mounts.find(mount=>mount.id===ride?.active?.mountId);
 const travelMount=travel?.isMount?save.mountsV153?.mounts.find(mount=>mount.id===travel.modelId):undefined;
 const allowed=!suspended&&!ledger.active&&!ride&&!travel&&!canopySchool&&!utilityWorkshop;
 const openUtilityWorkshop=(id:'mobile_forge'|'grand_trophy_hauler')=>{
  if(!allowed||ledger.recoveryDebt>0)return;
  const checkpoint=readTraversalCheckpointV236();setPendingTraversal(checkpoint);
  if(checkpoint.observed!==null||checkpoint.failure){setMessage('Reprends ou termine la traversée conservée avant de présenter un véhicule à cet atelier.');return;}
  setUtilityWorkshop(id);
 };
 const utilityCommand:MobilityWriter=command=>{
  const checkpoint=readTraversalCheckpointV236();
  if(suspended||ledger.active||ride||travel||canopySchool||checkpoint.observed!==null||checkpoint.failure)
   return {accepted:false,message:'Le comptoir attend la fin de la sortie ou la reprise de son relevé avant ce service.',state:ledger,clanMarks:save.profile.clanMarks};
  return onCommand(command);
 };
 const order=(action:MobilityOrder)=>{if(!allowed)return;const r=onCommand({...action,ownerCreatedAt:save.createdAt,expectedRevision:ledger.revision});setMessage(r.message);if(r.accepted)onSound?.('select');return r;};
 const entries=MOBILITY_CATALOGUE.filter(d=>filter==='all'||filter==='owned'&&(ledger.owned.some(v=>v.id===d.id)||!!save.mountsV153?.mounts.some(v=>v.id===d.id))||filter==='sale'&&d.shopEnabled||filter==='pilotable'&&(d.trialEnabled||d.id===CANOPY_TRAINING_V262.modelId)||filter===d.kind);
 const canopyOffer=canopyTrainingOfferV262(save,ledger);
 const paidAllowed=allowed&&ledger.recoveryDebt===0;
 const reward=ledger.trainingReward;
 const serpentKnown=save.companionResidence?.contacts.some(entry=>entry.id==='serpent-vanguard') ||
    !!ledger.serpentHuntRewardV1;
 const serpentOffer=mobilitySerpentHuntOffer(save,ledger);
 const forgeGift=mobilityForgeCoolingOfferV1(ledger);
 const recoveredWreckOffer=wreckArmorOfferV22(ledger,model.id,selectedChassisIdV21);
 const derelict=ledger.derelictV23;
 const hauler=ledger.owned.find(item=>item.id===DERELICT_RECOVERY_V23.carrierModelId);
 const lawful=!['exiled','bad-blood'].includes(save.justice?.declaration??'recognized')&&
   tribunalAccessV147(save.tribunalV147).city;
 const canAuthorizeDerelict=paidAllowed&&!derelict&&!!ledger.trophyHallRefit&&!!hauler&&
   !!ledger.owned.find(item=>item.id===DERELICT_RECOVERY_V23.lostModelId)&&lawful&&
   ledger.circulationPermit&&save.profile.honor>=DERELICT_RECOVERY_V23.requiredHonor&&
   mobilityRankIndex(save.profile.rankId)>=mobilityRankIndex('blooded')&&
   chassisCountV21(ledger,DERELICT_RECOVERY_V23.lostModelId)<CHASSIS_LIMIT_PER_MODEL_V21&&
   ledger.owned.length+(ledger.chassisV21?.entries.length??0)<CHASSIS_TOTAL_LIMIT_V21;
 const canHaulDerelict=paidAllowed&&!!derelict&&!derelict.recovered&&!!hauler&&lawful&&
   mobilityRankIndex(save.profile.rankId)>=mobilityRankIndex('blooded')&&
   hauler.condition>=DERELICT_RECOVERY_V23.requiredCondition&&
   hauler.energy>=DERELICT_RECOVERY_V23.requiredEnergy;
 const canCommissionDerelict=paidAllowed&&lawful&&!!derelict?.recovered&&!derelict.commissioned&&
   mobilityRankIndex(save.profile.rankId)>=mobilityRankIndex('blooded')&&
   save.profile.clanMarks>=DERELICT_RECOVERY_V23.restorationMarks&&!derelict?.returnedToClan&&
   chassisCountV21(ledger,DERELICT_RECOVERY_V23.lostModelId)<CHASSIS_LIMIT_PER_MODEL_V21&&
   ledger.owned.length+(ledger.chassisV21?.entries.length??0)+Number(!!ledger.derelictV23?.commissioned)<CHASSIS_TOTAL_LIMIT_V21;
 const claimAllowed=paidAllowed&&reward?.status==='available'&&mobilityRankIndex(save.profile.rankId)>=mobilityRankIndex('blooded');
 const purchaseRequirements=[
  !ledger.circulationPermit?'Passer l’épreuve de pilotage avec le Grav-Sled d’apprentissage.':null,
  mobilityRankIndex(save.profile.rankId)<mobilityRankIndex(model.minimumRank)?'Faire reconnaître le rang Blooded.':null,
  model.purchasePrice!==null&&save.profile.clanMarks<model.purchasePrice?`Il manque ${model.purchasePrice-save.profile.clanMarks} marques.`:null,
 ].filter(Boolean);
 const canBuy=paidAllowed&&!baseChassis&&model.shopEnabled&&purchaseRequirements.length===0;
 const modelChassisCountV21=chassisCountV21(ledger,model.id);
 const canBuyExtra=paidAllowed&&!!baseChassis&&model.kind==='machine'&&model.shopEnabled&&
   purchaseRequirements.length===0&&modelChassisCountV21<CHASSIS_LIMIT_PER_MODEL_V21&&
   ledger.owned.length+(ledger.chassisV21?.entries.length??0)+Number(!!ledger.derelictV23?.commissioned)<CHASSIS_TOTAL_LIMIT_V21;
 const permitAndRank=ledger.circulationPermit&&mobilityRankIndex(save.profile.rankId)>=mobilityRankIndex(model.minimumRank);
 const skimmer=model.id===SAND_SKIMMER_MODEL;
 const carrier=model.id===TROPHY_CARRIER_MODEL;
 const sandmaw=skimmer?mobilitySandSkimmerProof(save):null;
 const displayedTrophy=carrier&&mobilityTrophyConvoyAvailable(save);
 const canDrive=paidAllowed&&model.trialEnabled&&permitAndRank&&!!owned&&owned.condition>=25&&owned.energy>=10&&
  (!carrier||!!ledger.trophyHallRefit)&&(!skimmer||!!ledger.sandSkimmer);
 const deliveryBike=!selectedChassisIdV21&&model.id===FORGE_DELIVERY_MODEL&&
   (baseChassis?.acquiredBy==='purchase'||baseChassis?.acquiredBy==='quest'&&ledger.serpentHuntRewardV1?.fulfillment==='granted-bike');
 const coastalBike=!selectedChassisIdV21&&model.id===BADLANDS_COASTAL_SKIFF_V1.modelId;
 const coastalRefusal=badlandsCoastalSkiffRefusalV1(save);
 return <section className={styles.shell} aria-labelledby="mobility-title" data-mobility-garage>
  <header className={styles.heading}><div><small>FORGES · COMPTOIR DES CONVOIS</small><h2 id="mobility-title">Registre de mobilité</h2><p>Échanges, entretien et aire de conduite du clan</p></div><div className={styles.balance}><strong>{save.profile.clanMarks.toLocaleString('fr-FR')}</strong><span>marques de clan</span><span>Marque de pilote : {ledger.circulationPermit?'gravée':'à obtenir'}</span><span data-mobility-owned-count={ledger.owned.length+(ledger.chassisV21?.entries.length??0)+Number(!!derelict?.commissioned)}>{ledger.owned.length+(ledger.chassisV21?.entries.length??0)+Number(!!derelict?.commissioned)} engin(s) au hangar</span></div></header>
  {ledger.recoveryDebt>0&&<section className={styles.notice} aria-label="Dû de remorquage"><strong>Récupération à régler · {ledger.recoveryDebt} marques</strong><p>Le retour de sécurité conserve les dommages et la réserve. Les sorties personnelles et l’atelier sont suspendus jusqu’au règlement ; les chasses à pied restent accessibles.</p><button disabled={!allowed||save.profile.clanMarks<ledger.recoveryDebt} onClick={()=>order({type:'settle-recovery',expectedCost:ledger.recoveryDebt})}>Régler le remorquage · {ledger.recoveryDebt} marques</button></section>}
  {utilityWorkshop ? <UtilityCrewWorkshopV263 key={utilityWorkshop} utilityId={utilityWorkshop} save={save}
    suspended={suspended||!!ledger.active||!!ride||!!travel||canopySchool||pendingTraversal.observed!==null||!!pendingTraversal.failure}
    onCommand={utilityCommand} onClose={line=>{setUtilityWorkshop(null);setMessage(line);}}/>
  : canopySchool ? <CanopyFlightSchoolV262 save={save} suspended={suspended||pendingTraversal.observed!==null||!!pendingTraversal.failure}
    onCommand={onCommand} onClose={line=>{setCanopySchool(false);setSelected(CANOPY_TRAINING_V262.modelId);setTravelPick(CANOPY_TRAINING_V262.modelId);setMessage(line);}}/>
  : travel&&openWorld ? <HomeworldOpenWorldV225 canopyEquipmentVersionV265={265} key={travel.resume?.runId??travel.modelId} modelId={travel.modelId} isMount={travel.isMount} convoy={travel.convoy}
     companionArtV251={save.houndsV147?.hounds}
     playerVisualV246={{appearance:wornAppearance,prostheticsVisualV1,armorId:save.loadout.armorId,weaponIds:save.loadout.weaponIds,gearIds:save.loadout.gearIds,gauntletVariantId:save.gauntletV134?.equippedId,reducedGore:save.settings.reducedGore}}
     immersive knownDiscoveries={openWorld.wilds?.discovered} runId={travel.runId} resume={travel.resume}
     huntsSetupV242={huntsSetupFromSaveV242(save)}
     huntContentSetupV243={huntContentSetupFromSaveV243(save)}
     questSetupV245={questSetupFromSaveV245(save)}
     onCheckpoint={openWorld.onTraversalReturnV236?preserveTraversal:undefined}
     net={travel.resume?.setup.net??!!openWorld.net} mountBond={travel.resume?.setup.mountBond??save.mountsV153?.mounts.find(m=>m.id===travel.modelId)?.bond??0}
     levels={travel.baseline?.levels??ledger.owned.find(v=>v.id===travel.modelId)?.upgrades}
     energy={travel.baseline?.energy??(travel.isMount?(travelMount?100-travelMount.fatigue:undefined):ledger.owned.find(v=>v.id===travel.modelId)?.energy)}
     condition={travel.baseline?.condition??(travel.isMount?(travelMount?100-travelMount.injury:undefined):ledger.owned.find(v=>v.id===travel.modelId)?.condition)}
     companions={travel.resume?.setup.companions??openWorld.companions} expeditions={travel.resume?Object.fromEntries(travel.resume.setup.expeditions.map(id=>[id,true])):openWorld.expeditions} suspended={suspended}
     onEnterRegion={(id,exit)=>finishTraversal(exit,id)} onExit={exit=>finishTraversal(exit)}/>
  : ride&&onRideCommand&&!ledger.active ? <MountRidingYardV156 key={`${save.createdAt}:ride:${ride.active!.id}`} state={ride} appearance={rideMount?.appearance} riderAppearance={wornAppearance} riderProstheticsVisualV1={prostheticsVisualV1} riderArmorId={save.loadout.armorId} riderGauntletVariantId={save.gauntletV134?.equippedId} riderWeaponIds={save.loadout.weaponIds} riderGearIds={save.loadout.gearIds} bindings={save.settings.controlBindings} suspended={suspended} onCommand={onRideCommand} onSound={onSound} createSceneAudio={createSceneAudio}/> : ledger.active ? <MobilityDrivingYard key={`${save.createdAt}:${ledger.active.id}`} state={ledger} bindings={save.settings.controlBindings} suspended={suspended} onCommand={onCommand} onSound={onSound} createSceneAudio={createSceneAudio}/> : <>
   <section className={styles.notice} aria-label="Postes des utilitaires du clan" data-utility-entry-v263>
    <strong>Artisans et opérateurs des convois</strong>
    <p>Présente un engin aux deux artisans de la Forge mobile, ou demande aux opérateurs du Grand Trophy Hauler le contrôle de leur plateforme vide.</p>
    <button type="button" data-open-utility-v263="mobile_forge" disabled={!paidAllowed||pendingTraversal.observed!==null||!!pendingTraversal.failure} onClick={()=>openUtilityWorkshop('mobile_forge')}>Rejoindre les artisans de la Forge mobile</button>
    <button type="button" data-open-utility-v263="grand_trophy_hauler" disabled={!paidAllowed||pendingTraversal.observed!==null||!!pendingTraversal.failure} onClick={()=>openUtilityWorkshop('grand_trophy_hauler')}>Rejoindre les opérateurs du Hauler</button>
   </section>
   {openWorld&&(()=>{const choices=[...ledger.owned.filter(v=>v.condition>=25&&(v.id==='canopy_glider'||v.energy>=10)&&mobilityDefinition(v.id)).map(v=>({id:v.id,isMount:false,label:mobilityDefinition(v.id)!.name+' · état '+Math.round(v.condition)})),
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
     {choices.length===0?<p>Aucun engin en état (25 %, et 10 d’énergie sauf pour le Canopy) ni monture à 50 de lien.</p>:<>
      <select aria-label="Engin ou monture" value={pick?.id} onChange={e=>setTravelPick(e.target.value)} disabled={!allowed}>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select>
      {pick?.id==='canopy_glider'&&!pick.isMount&&<div data-canopy-equipment-v265={canopyEquipment.blocked?'blocked':'clear'} aria-label="Préparation du portage du Canopy">
       <strong>{canopyEquipment.blocked?'Portage à pied indisponible':'Dos libre pour porter le Canopy'}</strong>
       {canopyEquipment.blockers.length>0&&<><ul>{canopyEquipment.blockers.map(item=><li key={item.kind+':'+item.id}>{item.label}</li>)}</ul><p>Retire ces équipements à l’établi avant le départ pour pouvoir porter le Canopy. Le départ en harnais reste possible.</p></>}
       {canopyEquipment.rememberedReferences.length>0&&<p>Références conservées : {canopyEquipment.rememberedReferences.map(item=>item.label).join(', ')}. Ces références seules n’équipent pas ton dos.</p>}
       <p>Une fois porté, le Canopy demande un passage large et dégagé. Pose-le à l’extérieur avant d’entrer dans un bâtiment ou une grotte.</p>
      </div>}
      <select aria-label="Convoi" value={travelConvoy} onChange={e=>setTravelConvoy(e.target.value)} disabled={!allowed}><option value="">Sans convoi</option>{OPEN_CONVOYS_V225.map(c=><option key={c.id} value={c.id}>{c.label} · {c.kg} kg</option>)}</select>
      <button disabled={!allowed||!pick||!!(openWorld.onTraversalReturnV236&&pendingTraversal.observed!==null)} onClick={()=>pick&&launchTraversal({modelId:pick.id,isMount:pick.isMount,convoy:(travelConvoy||undefined) as OpenConvoyIdV225|undefined})}>Partir</button></>}
    </section>;})()}
   <section className={styles.notice} aria-label="Engin d’apprentissage"><strong>{ledger.circulationPermit?'Aire des convois':'Obtenir la marque de pilote'}</strong><p>Un Grav-Sled est confié pour les trois balises, un chargement et le retour au sas. Cet engin confié ne donne ni propriété, ni rang, ni honneur.</p><button onClick={()=>order({type:'start',modelId:'scout_grav_sled',loaned:true})} disabled={!allowed}>Prendre le Grav-Sled de formation</button></section>
   <section className={styles.notice} aria-label="Remise du Grav-Sled" data-mobility-training-reward={reward?.status??'unearned'}>
    <strong>Le sceau du convoyeur</strong>
    {reward?.status==='available'?<><p>Le chargement est rentré et le trajet est consigné. Le clan peut te confier le Grav-Sled de cette formation, une seule fois, après reconnaissance du rang Blooded.</p><p>État à la remise : {reward.course.condition.toFixed(1)} % · réserve : {reward.course.energy.toFixed(1)} %. Aucune réparation ou recharge offerte.</p><button disabled={!claimAllowed} onClick={()=>{if(reward){const result=order({type:'claim-training',rewardRunId:reward.runId});if(result?.accepted)setSelected('scout_grav_sled');}}}>Recevoir le Grav-Sled du clan</button></>:reward?.status==='claimed'?<p>La remise est inscrite au registre. Ton Grav-Sled apparaît dans « Au hangar » ; les prochains engins confiés ne le réparent pas et ne créent pas un second engin.</p>:<p>Termine une formation en tant que Blooded, ramène le colis et remise l’engin confié au sas. La marque de pilote seule, une ancienne attestation ou un retour de sécurité ne vaut pas remise.</p>}
   </section>
   {serpentKnown && <section className={styles.notice} aria-label="Le serment du Serpent" data-mobility-serpent-reward={ledger.serpentHuntRewardV1?'claimed':serpentOffer.eligible?'ready':'locked'}>
     <strong>Le serment du Serpent · moto de clan</strong>
     <p>Cette récompense réclame les six missions personnelles de Sevrak et son serment final. Elle remet une moto de clan ordinaire, jamais le Blade Fighter de Viper.</p>
     <p>{ledger.serpentHuntRewardV1
       ? ledger.serpentHuntRewardV1.fulfillment==='granted-bike'
         ? "Moto remise après serment : l'unique exemplaire figure dans ton garage."
         : "Une moto était déjà possédée : serment reconnu sans créer un double."
       : serpentOffer.reason}</p>
     {serpentOffer.eligible && <button type="button" disabled={!paidAllowed}
       onClick={()=>{const result=order({type:'claim-serpent-bike',questId:SERPENT_HUNT_QUEST_V1});if(result?.accepted)setSelected(SERPENT_HUNT_BIKE_V1);}}>
       {serpentOffer.alreadyOwned?"Reconnaître le serment sans second véhicule":"Recevoir la moto du Serpent"}
     </button>}
   </section>}
   <section className={styles.notice} data-derelict-clearance-v23={
     !derelict?'unrecognized':derelict.returnedToClan?'returned-to-clan':derelict.commissioned?'commissioned':
     derelict.recovered?'hauled':'authorized'}>
     <strong>Maître des Forges · droit de récupération V23</strong>
     <p>Le clan identifie une carcasse complète de transport ordinaire comme abandonnée,
       sans propriétaire Yautja vivant ni héritier reconnu. Ce contrôle est une coutume
       originale du clan du jeu, jamais un droit de voler la prise ou le bien d’un autre chasseur.</p>
     {!derelict?<><p>Mandat : trophée anciennement exposé et porteur personnel réellement acquis,
       moto de clan, permis, rang Blooded, 100 points d’honneur et accès régulier aux Forges.
       Aucune propriété ni rang ne sont accordés à cette étape.</p>
       <button type="button" disabled={!canAuthorizeDerelict}
         onClick={()=>order({type:'authorize-derelict-v23'})}>
         Faire reconnaître la carcasse par le maître des Forges
       </button></>:!derelict.recovered?<><p>Autorisation scellée · preuve de trophée
         {derelict.proofTrophyId}. Le porteur de trophées doit avoir au moins 70 % de coque
         et 80 % de réserve. Le corps de transport abandonné pèse 150 kg ; ramène-le au sas.</p>
       <button type="button" disabled={!canHaulDerelict}
         onClick={()=>order({type:'start',modelId:DERELICT_RECOVERY_V23.carrierModelId,
           loaned:false,route:DERELICT_RECOVERY_V23.route})}>
         Sortir le porteur personnel · rapatrier le véhicule
       </button></>:derelict.returnedToClan?<p>La carcasse a été restituée volontairement
         au maître des Forges pour le clan. Aucun châssis personnel, aucune
         vente ni récompense artificielle : son dossier reste aux archives.</p>:
       !derelict.commissioned?<><p>Carcasse réellement rapportée par la sortie
         n° {derelict.recovered.runId}. Inspection et réimmatriculation aux
         Forges : {DERELICT_RECOVERY_V23.restorationMarks} Marques. Le véhicule
         reste hors service jusqu’à réparation et recharge payées séparément.
         {derelict.recovered.towIntegrityV24!==undefined?
           ' · Attelage à l’arrivée : '+derelict.recovered.towIntegrityV24.toFixed(1)+' %':''}</p>
       <button type="button" disabled={!canCommissionDerelict}
         onClick={()=>{const result=order({type:'commission-derelict-v23',
           runId:derelict.recovered!.runId,expectedCost:DERELICT_RECOVERY_V23.restorationMarks});
           if(result?.accepted){setSelected(DERELICT_RECOVERY_V23.lostModelId);
             setSelectedChassisV21(DERELICT_RECOVERY_V23.chassisIdV21);}}}>
         Confirmer la réimmatriculation · {DERELICT_RECOVERY_V23.restorationMarks} Marques
       </button>
       <button type="button" disabled={!paidAllowed||!lawful}
         onClick={()=>order({type:'return-derelict-to-clan-v23',
           runId:derelict.recovered!.runId})}>
         Restituer la carcasse au clan · aucun châssis personnel
       </button></>:<><p>Châssis récupéré et identifié :
         <strong> {derelict.commissioned.vehicle.chassisIdV21}</strong>.
         État {derelict.commissioned.vehicle.condition.toFixed(0)} %,
         énergie {derelict.commissioned.vehicle.energy.toFixed(0)} %.
         Répare et recharge avant la première conduite.</p>
       <button type="button" disabled={!allowed} onClick={()=>{
         setSelected(DERELICT_RECOVERY_V23.lostModelId);
         setSelectedChassisV21(DERELICT_RECOVERY_V23.chassisIdV21);
       }}>Examiner ce châssis au garage</button></>}
   </section>
   <div className={styles.layout}>
    <aside className={styles.catalogue}><label htmlFor="mobility-filter">Registre du clan</label><select id="mobility-filter" value={filter} onChange={e=>setFilter(e.target.value)} disabled={suspended}><option value="all">Tous les modèles · 50</option><option value="sale">Modèles vendus aux Forges</option><option value="owned">Mon garage</option><option value="pilotable">Modèles pilotables</option><option value="machine">Machines</option><option value="mount">Montures</option></select>
     <div role="list" className={styles.items}>{entries.map(d=><div role="listitem" key={d.id}><button type="button" data-mobility-model={d.id} aria-pressed={selected===d.id} onClick={()=>{setSelected(d.id);setSelectedChassisV21(null);}} disabled={suspended} className={selected===d.id?styles.selected:''}><small>{String(d.index).padStart(2,'0')} · {d.kind==='mount'?'MONTURE':'MACHINE'}</small><strong>{d.name}</strong><span>{ledger.owned.some(v=>v.id===d.id)?'Au garage':save.mountsV153?.mounts.some(v=>v.id===d.id)?'Monture recrutée':modeLabels[d.acquisitionMode]}</span></button></div>)}</div>{entries.length===0&&<p>Aucun modèle dans cette sélection.</p>}
    </aside>
    <article className={styles.detail} aria-label={model.name}>
     <div className={styles.heading}><div><small>{model.family} · palier {model.tier}</small><h3>{model.name}</h3></div><span className={styles.tag}>{owned||save.mountsV153?.mounts.some(v=>v.id===model.id)?'POSSESSION CONFIRMÉE':modeLabels[model.acquisitionMode]}</span></div>
     {baseChassis&&model.kind==='machine'&&<section className={styles.notice} data-owned-chassis-v21={selectedChassisIdV21??'legacy'}>
       <h4>Châssis physiques · {modelChassisCountV21}/{CHASSIS_LIMIT_PER_MODEL_V21}</h4>
       <label htmlFor="vehicle-chassis-v21">Choisir l’exemplaire réellement possédé</label>
       <select id="vehicle-chassis-v21" value={selectedChassisIdV21??''} disabled={!allowed}
         onChange={event=>setSelectedChassisV21(event.target.value||null)}>
         <option value="">Premier exemplaire · historique {baseChassis.acquiredBy==='quest'?'(récompense)':'(achat)'}</option>
         {extraChassis.map(item=><option key={item.chassisIdV21} value={item.chassisIdV21}>
           {item.chassisIdV21} · acheté ({item.purchaseCostV21} Marques)</option>)}
         {recoveredChassis&&<option value={recoveredChassis.chassisIdV21}>
           {recoveredChassis.chassisIdV21} · ancien transport rapatrié et réimmatriculé</option>}
       </select>
       <p>Chaque châssis possède ses propres dommages, réserve, modules, kilomètres et peinture.
         Les récompenses historiques demeurent uniques : aucun second cadeau de quête.</p>
     </section>}
     <MobilitySourcePreview key={model.id} modelId={model.id} name={model.name} silhouette={model.silhouette}/>
     <p>{model.role}</p>
     <dl className={styles.metrics}><div><dt>Vitesse de piste</dt><dd>{stats.speed.toFixed(1)} u/s</dd></div><div><dt>Accélération</dt><dd>{stats.acceleration.toFixed(1)} u/s²</dd></div><div><dt>Charge utile</dt><dd>{stats.capacity.toFixed(0)} kg</dd></div><div><dt>Résistance aux chocs</dt><dd>{(stats.collisionResistance*100).toFixed(0)} %</dd></div></dl>
     <p className={styles.hint}>Valeurs originales d’équilibrage de la piste, pas des mesures canoniques. Les capacités annoncées dans la bible ne sont pas toutes jouables.</p>
     {(model.id==='mobile_forge'||model.id==='grand_trophy_hauler')?<UtilityAvailabilityV265 modelId={model.id} disabled={!paidAllowed||pendingTraversal.observed!==null||!!pendingTraversal.failure} onOpen={()=>openUtilityWorkshop(model.id as UtilityAvailabilityModelV265)}/>:<section><h4>Obtention et disponibilité</h4><p>{model.acquisition}</p>{model.shopEnabled?<><p>Commande : <strong>{model.purchasePrice} marques</strong> · permis et rang Blooded requis.</p>{!owned&&purchaseRequirements.length>0&&<ul>{purchaseRequirements.map(requirement=><li key={requirement}>{requirement}</li>)}</ul>}<button disabled={!canBuy} onClick={()=>order({type:'buy',modelId:model.id,expectedCost:model.purchasePrice!})}>{baseChassis?'Premier exemplaire déjà acquis':`Confirmer l’achat · ${model.purchasePrice} marques`}</button>
       {baseChassis&&model.kind==='machine'&&<div data-mobility-add-chassis-v21>
         <p>Un nouveau châssis est un achat complet au tarif du modèle, non une copie de la récompense ni un modèle gratuit.</p>
         <button type="button" disabled={!canBuyExtra}
           onClick={()=>{const result=order({type:'buy-chassis-v21',modelId:model.id,expectedCost:model.purchasePrice!});
             if(result?.accepted)setSelectedChassisV21(result.state?.chassisV21?.entries.at(-1)?.chassisIdV21??null);}}>
           Acheter un autre exemplaire · {model.purchasePrice} Marques
         </button>
       </div>}</>:<p className={styles.tag}>{model.id==='kha_rha'?'Confiance requise avant recrutement ou adoption.':'Ce modèle s’obtient par la voie indiquée ci-dessus.'}</p>}</section>}
     {model.id===CANOPY_TRAINING_V262.modelId&&<section className={styles.notice} data-canopy-acquisition-v262={owned?'owned':canopyOffer.eligible?'ready':'locked'}>
       <h4>Leçon des courants et remise du Canopy</h4>
       <p>Prérequis : accès adulte aux Forges, rang Blooded, marque de pilote et chasse régionale de la Jungle des Piliers réussie avec la Double mandibule du Traqueur rapportée.</p>
       <p>Coût : 0 marque. L’apprentissage demande un décollage, deux secondes dans un courant et un atterrissage sûr. La remise d’un exemplaire avec son usure de retour se confirme ensuite séparément.</p>
       <p>{owned?'Ton Canopy est déjà au hangar. Sélectionne-le dans la traversée du monde natal pour le portage et le vol.':canopyOffer.reason}</p>
       {(pendingTraversal.observed!==null||pendingTraversal.failure)&&<p>Reprends ou abandonne le relevé de traversée en attente avant cette leçon.</p>}
       {!owned&&<button type="button" disabled={!allowed||!canopyOffer.eligible||pendingTraversal.observed!==null||!!pendingTraversal.failure}
         onClick={()=>{if(allowed&&canopyOffer.eligible&&pendingTraversal.observed===null&&!pendingTraversal.failure)setCanopySchool(true);}}>
         Commencer l’apprentissage du Canopy · 0 marque
       </button>}
     </section>}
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
     {owned&&model.kind==='machine'&&<MobilityLiveryPanelV20 key={model.id+':'+(selectedChassisIdV21??'legacy')}
       name={model.name} saved={vehicleLiveryForV20(owned)}
       disabled={!paidAllowed||!permitAndRank} balance={save.profile.clanMarks}
       onApply={(expected,paint)=>{
         if(!vehicleLiveryMatchesV20(vehicleLiveryForV20(owned),expected)){
           setMessage('Le véhicule ou sa peinture a changé. Relis le dossier avant un nouveau service.');
           return false;
         }
         return !!order({type:'paint',modelId:model.id,paint,expectedCost:VEHICLE_LIVERY_COST_V20,...chassisArg})?.accepted;
       }}/>}
     {owned&&model.kind==='machine'&&<section className={styles.notice} data-mobility-build-planner>
       <h4>Plans de préparation de l’engin</h4>
       <p>Un plan indique les prochains modules à installer. L’atelier conserve le coût, le rang, le permis et les validations du registre d’origine. Une commande installe un seul module.</p>
       <label>Doctrine du véhicule
         <select value={buildPlan} disabled={!allowed} onChange={event=>setBuildPlan(event.target.value)} data-mobility-build-select>
           {MOBILITY_BUILD_PLANS_V1.map(plan=><option key={plan.id} value={plan.id}>{plan.label}</option>)}
         </select>
       </label>
       {(()=>{const proposed=mobilityBuildNextV1(ledger,model.id,buildPlan,selectedChassisIdV21);if(!proposed)return null;
         return <div data-mobility-build-next={proposed.next?.module??'none'}>
           <p>{proposed.next? `Prochaine amélioration : ${MOBILITY_MODULES.find(item=>item.id===proposed.next!.module)?.name} · ${proposed.next.cost} marques.` :
             proposed.blocked?'Le modèle ne peut pas recevoir le module suivant.':'Configuration cible atteinte avec les modules déjà montés.'}</p>
           {proposed.next&&<button type="button" disabled={!paidAllowed||save.profile.clanMarks<proposed.next.cost}
             onClick={()=>order({type:'upgrade',modelId:model.id,module:proposed.next!.module,expectedCost:proposed.next!.cost,...chassisArg})}>Installer le prochain module · {proposed.next.cost} marques</button>}
         </div>;
       })()}
     </section>}
     {owned&&<section data-mobility-maintenance><h4>Garage · état persistant</h4><p>État {owned.condition.toFixed(1)} % · réserve {owned.energy.toFixed(1)} % · trajet {owned.distance.toFixed(0)} unités de piste</p><div className={styles.actions}>{(['repair','recharge','care']as const).map(type=>{const cost=mobilityServiceQuote(ledger,model.id,type,undefined,selectedChassisIdV21);if((type==='care')!==(model.kind==='mount'))return null;return <button key={type} disabled={!paidAllowed||cost===null||save.profile.clanMarks<(cost??Infinity)} onClick={()=>order({type,modelId:model.id,expectedCost:cost!,...chassisArg})}>{type==='repair'?'Réparer':type==='recharge'?'Recharger':'Soigner / reposer'}{cost!==null?` · ${cost} marques`:' · inutile'}</button>;})}<button disabled={!canDrive} onClick={()=>order({type:'start',modelId:model.id,loaned:false,...chassisArg,...(skimmer?{route:'dunes-crossing'}:carrier?{route:'trophy-convoy'}:{})})}>{skimmer?'Rejoindre la piste des dunes':carrier?'Piloter le porteur personnel':'Sortir sur l’aire'}</button></div>
      {model.kind==='machine'&&<div className={styles.modules}>{MOBILITY_MODULES.map(mod=>{const preview=mobilityUpgradePreview(ledger,model.id,mod.id,selectedChassisIdV21);
       const cost=mobilityServiceQuote(ledger,model.id,'upgrade',mod.id,selectedChassisIdV21);return <article key={mod.id}><strong>{mod.name} · {owned.upgrades[mod.id]}/3</strong><p>{mod.description}</p>{preview&&<div data-upgrade-preview={mod.id}><p className={styles.hint}>Avant → après · état {preview.condition.toFixed(1)} %, sans cargaison</p><dl className={styles.comparison}>{MOBILITY_STAT_LABELS.map(stat=>{const scale='scale' in stat?stat.scale:1;const before=preview.current[stat.key]*scale,after=preview.next[stat.key]*scale;return <div key={stat.key}><dt>{stat.label}</dt><dd>{before.toFixed(stat.decimals)} → <strong>{after.toFixed(stat.decimals)}</strong> {stat.unit}</dd></div>;})}</dl></div>}<button disabled={!paidAllowed||cost===null||save.profile.clanMarks<(cost??Infinity)} onClick={()=>order({type:'upgrade',modelId:model.id,module:mod.id,expectedCost:cost!,...chassisArg})}>{cost===null?'Niveau maximal':`Installer · ${cost} marques`}</button></article>;})}</div>}
     </section>}
     {!selectedChassisIdV21&&model.id===WRECK_SALVAGE_V22.carrierModelId&&baseChassis&&
       <section className={styles.notice} data-wreck-recovery-v22={ledger.wreckSalvageV22?.installation?
         'installed':ledger.wreckSalvageV22?'recovered':'unfound'}>
         <h4>Ravin des épaves · récupération physique V22</h4>
         <p>Un vieil assemblage original de blindage gît au bord de la piste extérieure.
           Repère deux balises, immobilise la moto, arrime la pièce et reviens au sas avec la charge.
           La découverte ne remet aucun châssis ni pièce installée automatiquement.</p>
         {ledger.wreckSalvageV22?<p>Pièce rapportée par la sortie n° {ledger.wreckSalvageV22.runId}.
           {ledger.wreckSalvageV22.installation?' Assemblage déjà reforgé sur '+
             (ledger.wreckSalvageV22.installation.chassisIdV21??'le châssis historique')+'.':
             ' Choisis une machine et fais installer son blindage au comptoir.'}</p>:
           <><p>Préparation au ravin : coque 65 % minimum et énergie 70 % minimum.</p>
           <button type="button" disabled={!canDrive||baseChassis.condition<65||baseChassis.energy<70}
             onClick={()=>order({type:'start',modelId:model.id,loaned:false,route:WRECK_SALVAGE_V22.route})}>
             Partir récupérer l’assemblage au ravin
           </button></>}
       </section>}
     {owned&&model.kind==='machine'&&ledger.wreckSalvageV22&&!ledger.wreckSalvageV22.installation&&
       <section className={styles.notice} data-wreck-armor-refit-v22={recoveredWreckOffer.eligible?'ready':'blocked'}>
         <h4>Refonte de l’épave · blindage de l’exemplaire sélectionné</h4>
         <p>{recoveredWreckOffer.reason}</p>
         <p>Pose unique de +1 niveau de blindage (maximum 3), après récupération
           physique. Coût d’atelier : {WRECK_SALVAGE_V22.installMarks} Marques.</p>
         <button type="button" disabled={!paidAllowed||!permitAndRank||!recoveredWreckOffer.eligible||
           save.profile.clanMarks<WRECK_SALVAGE_V22.installMarks||recoveredWreckOffer.runId===null}
           onClick={()=>{if(recoveredWreckOffer.runId!==null)
             order({type:'install-wreck-armor-v22',modelId:model.id,...chassisArg,
               runId:recoveredWreckOffer.runId,expectedCost:WRECK_SALVAGE_V22.installMarks});}}>
           Forger et installer la pièce récupérée · {WRECK_SALVAGE_V22.installMarks} Marques
         </button>
       </section>}
     {!selectedChassisIdV21&&model.id===FORGE_DELIVERY_MODEL&&ledger.forgeDelivery&&<section className={styles.notice}
       data-mobility-forge-cooling-reward={ledger.forgeCoolingRewardV1?'claimed':forgeGift.eligible?'available':'blocked'}>
       <h4>Pièce de récupération · échangeur thermique</h4>
       <p>Après la livraison réellement achevée, l’atelier propose un module de refroidissement
         restauré à installer sur la même moto. Une pièce par contrat, aucun nouveau véhicule ni rang accordé.</p>
       <p>{forgeGift.reason}</p>
       {ledger.forgeCoolingRewardV1?<p>Reçu unique enregistré · refroidissement
         {ledger.forgeCoolingRewardV1.priorLevel} → {ledger.forgeCoolingRewardV1.newLevel}/3.</p>:
         <button type="button" disabled={!paidAllowed||!forgeGift.eligible||forgeGift.runId===null}
           onClick={()=>{if(forgeGift.runId!==null)order({type:'claim-forge-cooling',runId:forgeGift.runId});}}>
           Installer la pièce récupérée · 0 marque</button>}
     </section>}
     {deliveryBike&&<section className={styles.notice} aria-label="Livraison des Forges" data-forge-delivery={ledger.forgeDelivery?'paid':'available'}>
      <h4>Livraison des Forges</h4>
      {ledger.forgeDelivery?<p>Contrat consigné · {ledger.forgeDelivery.marks} marques versées.</p>:<>
       <p>Prends les balises dans l’ordre, charge la caisse de 25 kg au quai nord-ouest et rapporte-la au sas. La preuve de fin de sortie ouvre un tribut de {FORGE_DELIVERY_MARKS} marques, une fois par campagne.</p>
       <button disabled={!canDrive} onClick={()=>order({type:'start',modelId:model.id,loaned:false,route:'forge-delivery'})}>Prendre le contrat des Forges</button>
      </>}
     </section>}
     {coastalBike&&<section className={styles.notice} aria-label="Patrouille du littoral" data-badlands-coastal-patrol-v1>
       <h4>{BADLANDS_COASTAL_SKIFF_V1.name}</h4>
       <p>Les Forges préparent ta moto de clan pour la piste des salines du Désert de Verre. Suis les trois balises, récupère les relevés au pied des falaises puis ramène les 25 kg au relais côtier. État, réserve et chargement restent attachés à ton engin.</p>
       {coastalRefusal&&<p>{coastalRefusal}</p>}
       {!owned&&<p>Acquiers d’abord cet engin au comptoir et fais reconnaître ton permis de conduite.</p>}
       <button type="button" disabled={!canDrive||!!coastalRefusal}
         onClick={()=>order({type:'start',modelId:model.id,loaned:false,route:BADLANDS_COASTAL_SKIFF_V1.route})}>
         Rejoindre la patrouille du littoral
       </button>
     </section>}
     {model.kind==='mount'&&<MobilityMountsV153 save={save} mountId={model.id} allowed={allowed} onCommand={onMountCommand} onRideCommand={onRideCommand} onSaddleForge={onSaddleForge} onMessage={setMessage}/>}
     <details><summary>Doctrine, limites et biomes</summary><p>{model.source_class}</p><p>Biomes : {model.biomes.join(', ')}.</p><p>Contraintes : {model.weaknesses.join(' · ')}.</p><p>Capacités de conception : {model.abilities.join(' · ')}.</p><p>Gabarit proposé : {model.dimensions} · équipage : {model.crew}.</p><p>Chasses montées, transfert orbital, variantes d’état, animations et sons dédiés restent suivis séparément ; aucune propriété de compagnon n’est créée par ce catalogue.</p></details>
    </article>
   </div>
   {ledger.lastReport&&<p className={styles.notice}>Dernière sortie : {ledger.lastReport.route===BADLANDS_COASTAL_SKIFF_V1.route?'patrouille du Littoral des Strates · ':''}{ledger.lastReport.result==='passed'?'circuit validé':ledger.lastReport.result==='recovered'?'récupération de sécurité':'engin remisé'} · {ledger.lastReport.distance.toFixed(0)} unités · {ledger.lastReport.impacts} impacts{ledger.lastReport.chassisIdV21?' · '+ledger.lastReport.chassisIdV21:' · premier exemplaire'}.</p>}
   <p role="status">{message}</p><button onClick={onClose} disabled={suspended}>Retour au comptoir des Forges</button>
  </>}
 </section>;
}
