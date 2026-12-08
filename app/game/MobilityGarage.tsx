"use client";
import {useMemo,useState} from 'react';
import type {SaveGame} from './types';
import type {GameSfxId} from './sound';
import type {SceneAudioPort} from './systems/sceneAudio';
import {MOBILITY_CATALOGUE,MOBILITY_MODULES,SAND_SKIMMER_MODEL,TROPHY_CARRIER_MODEL,mobilityStats,mobilityRankIndex} from './systems/mobility/catalogue';
import {createMobilityLedger,FORGE_DELIVERY_MARKS,FORGE_DELIVERY_MODEL,mobilitySandSkimmerProof,mobilityServiceQuote,mobilityTrophyConvoyAvailable,mobilityForgeCoolingOfferV1,SERPENT_HUNT_BIKE_V1,SERPENT_HUNT_QUEST_V1,mobilitySerpentHuntOffer,wreckArmorOfferV22,type MobilityOrder} from './systems/mobility/ledger';
import {mobilityUpgradePreview,MOBILITY_BUILD_PLANS_V1,mobilityBuildNextV1,MOBILITY_STAT_LABELS} from './systems/mobility/workshop';
import {CHASSIS_LIMIT_PER_MODEL_V21,CHASSIS_TOTAL_LIMIT_V21,chassisCountV21} from './systems/mobility/chassisV21';
import {WRECK_SALVAGE_V22} from './systems/mobility/wreckSalvageV22';
import {DERELICT_RECOVERY_V23} from './systems/mobility/derelictRecoveryV23';
import {tribunalAccessV147} from './systems/honorTribunalV147';
import type {MobilityWriter} from './systems/mobility/controller';
import MobilityDrivingYard from './MobilityDrivingYard';
import MobilitySourcePreview from './MobilitySourcePreview';
import MobilityLiveryPanelV20 from './MobilityLiveryPanelV20';
import {VEHICLE_LIVERY_COST_V20,vehicleLiveryForV20,vehicleLiveryMatchesV20} from './systems/mobility/vehicleLiveryV20';
import MobilityMountsV153 from './MobilityMountsV153';
import type {MountWriterV153} from './systems/mobility/mountsV153';
import MountRidingYardV156 from './MountRidingYardV156';
import type {MountRideWriterV156} from './systems/mobility/mountRidingV156';
import styles from './MobilityGarage.module.css';
export interface MobilityGarageProps {save:SaveGame;suspended?:boolean;onCommand:MobilityWriter;onMountCommand?:MountWriterV153;onRideCommand?:MountRideWriterV156;onSaddleForge?:(mountId:string,clanId:string)=>boolean;onClose:()=>void;onSound?:(id:GameSfxId)=>void;createSceneAudio?:()=>SceneAudioPort|null}
const modeLabels:Record<string,string>={purchase:'Commande aux Forges',quest:'Quête / recrutement',craft:'Fabrication',faction:'Réservé à une faction','training-loan':'Formation / remise du clan','clan-service':'Service du clan',insertion:'Insertion',narrative:'Narration','non-pilotable':'Non pilotable'};
export default function MobilityGarage({save,suspended=false,onCommand,onMountCommand,onRideCommand,onSaddleForge,onClose,onSound,createSceneAudio}:MobilityGarageProps){
 const [selected,setSelected]=useState(FORGE_DELIVERY_MODEL),[filter,setFilter]=useState('all'),[message,setMessage]=useState(''),[buildPlan,setBuildPlan]=useState('scout');
 const [selectedChassisV21,setSelectedChassisV21]=useState<string|null>(null);
 const ledger=useMemo(()=>save.mobilityV1??createMobilityLedger(save.createdAt),[save.mobilityV1,save.createdAt]);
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
 const allowed=!suspended&&!ledger.active&&!ride;
 const order=(action:MobilityOrder)=>{if(!allowed)return;const r=onCommand({...action,ownerCreatedAt:save.createdAt,expectedRevision:ledger.revision});setMessage(r.message);if(r.accepted)onSound?.('select');return r;};
 const entries=MOBILITY_CATALOGUE.filter(d=>filter==='all'||filter==='owned'&&(ledger.owned.some(v=>v.id===d.id)||!!save.mountsV153?.mounts.some(v=>v.id===d.id))||filter==='sale'&&d.shopEnabled||filter==='pilotable'&&d.trialEnabled||filter===d.kind);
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
  !ledger.circulationPermit?'Passer le permis avec le Grav-Sled de formation.':null,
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
 return <section className={styles.shell} aria-labelledby="mobility-title" data-mobility-garage>
  <header className={styles.heading}><div><small>FORGES · COMPTOIR DES CONVOIS</small><h2 id="mobility-title">Registre de mobilité</h2><p>Commande, entretien et aire de conduite du clan</p></div><div className={styles.balance}><strong>{save.profile.clanMarks.toLocaleString('fr-FR')}</strong><span>marques de clan</span><span>Permis : {ledger.circulationPermit?'confirmé':'à obtenir'}</span><span data-mobility-owned-count={ledger.owned.length+(ledger.chassisV21?.entries.length??0)+Number(!!derelict?.commissioned)}>{ledger.owned.length+(ledger.chassisV21?.entries.length??0)+Number(!!derelict?.commissioned)} engin(s) au garage</span></div></header>
  {ledger.recoveryDebt>0&&<section className={styles.notice} aria-label="Dette de remorquage"><strong>Récupération à régler · {ledger.recoveryDebt} marques</strong><p>Le retour de sécurité conserve les dommages et la réserve. Les sorties personnelles et l’atelier sont suspendus jusqu’au règlement ; les chasses à pied restent accessibles.</p><button disabled={!allowed||save.profile.clanMarks<ledger.recoveryDebt} onClick={()=>order({type:'settle-recovery',expectedCost:ledger.recoveryDebt})}>Régler le remorquage · {ledger.recoveryDebt} marques</button></section>}
  {ride&&onRideCommand&&!ledger.active ? <MountRidingYardV156 key={`${save.createdAt}:ride:${ride.active!.id}`} state={ride} appearance={rideMount?.appearance} bindings={save.settings.controlBindings} suspended={suspended} onCommand={onRideCommand} onSound={onSound} createSceneAudio={createSceneAudio}/> : ledger.active ? <MobilityDrivingYard key={`${save.createdAt}:${ledger.active.id}`} state={ledger} bindings={save.settings.controlBindings} suspended={suspended} onCommand={onCommand} onSound={onSound} createSceneAudio={createSceneAudio}/> : <>
   <section className={styles.notice} aria-label="Prêt de formation"><strong>{ledger.circulationPermit?'Aire des convois':'Obtenir le permis de circulation'}</strong><p>Un Grav-Sled est prêté pour les trois balises, un chargement et le retour au sas. Ce prêt ne donne ni propriété, ni rang, ni honneur.</p><button onClick={()=>order({type:'start',modelId:'scout_grav_sled',loaned:true})} disabled={!allowed}>Prendre le Grav-Sled de formation</button></section>
   <section className={styles.notice} aria-label="Remise du Grav-Sled" data-mobility-training-reward={reward?.status??'unearned'}>
    <strong>Le sceau du convoyeur</strong>
    {reward?.status==='available'?<><p>Le chargement est rentré et le trajet est consigné. Le clan peut te confier le Grav-Sled de cette formation, une seule fois, après reconnaissance du rang Blooded.</p><p>État à la remise : {reward.course.condition.toFixed(1)} % · réserve : {reward.course.energy.toFixed(1)} %. Aucune réparation ou recharge offerte.</p><button disabled={!claimAllowed} onClick={()=>{if(reward){const result=order({type:'claim-training',rewardRunId:reward.runId});if(result?.accepted)setSelected('scout_grav_sled');}}}>Recevoir le Grav-Sled du clan</button></>:reward?.status==='claimed'?<p>La remise est inscrite au registre. Ton Grav-Sled apparaît dans « Au garage » ; les prochains prêts ne le réparent pas et ne créent pas un second engin.</p>:<p>Termine une formation en tant que Blooded, ramène le colis et remise le prêt au sas. Le permis seul, une ancienne attestation ou un retour de sécurité ne vaut pas remise.</p>}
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
     <section><h4>Obtention et disponibilité</h4><p>{model.acquisition}</p>{model.shopEnabled?<><p>Commande : <strong>{model.purchasePrice} marques</strong> · permis et rang Blooded requis.</p>{!owned&&purchaseRequirements.length>0&&<ul>{purchaseRequirements.map(requirement=><li key={requirement}>{requirement}</li>)}</ul>}<button disabled={!canBuy} onClick={()=>order({type:'buy',modelId:model.id,expectedCost:model.purchasePrice!})}>{baseChassis?'Premier exemplaire déjà acquis':`Confirmer l’achat · ${model.purchasePrice} marques`}</button>
       {baseChassis&&model.kind==='machine'&&<div data-mobility-add-chassis-v21>
         <p>Un nouveau châssis est un achat complet au tarif du modèle, non une copie de la récompense ni un modèle gratuit.</p>
         <button type="button" disabled={!canBuyExtra}
           onClick={()=>{const result=order({type:'buy-chassis-v21',modelId:model.id,expectedCost:model.purchasePrice!});
             if(result?.accepted)setSelectedChassisV21(result.state?.chassisV21?.entries.at(-1)?.chassisIdV21??null);}}>
           Acheter un autre exemplaire · {model.purchasePrice} Marques
         </button>
       </div>}</>:<p className={styles.tag}>{model.id==='kha_rha'?'Confiance requise avant recrutement ou adoption.':'Ce modèle s’obtient par la voie indiquée ci-dessus.'}</p>}</section>
     {skimmer&&!ledger.sandSkimmer&&<section className={styles.notice} data-sand-skimmer={sandmaw?'eligible':'unearned'}>
      <h4>Remise du Skimmer</h4>
      <p>{sandmaw?'Les mandibules de la Matriarche sont inscrites. Le clan te remet le Skimmer au comptoir et tu gardes la prise.':'Termine « Le chant sous les dunes » sur Serekh-9 et extrais les mandibules de la Matriarche avant de revenir au comptoir.'}</p>
      <p>Rang Blooded et permis de circulation requis.</p>
      <button disabled={!paidAllowed||!permitAndRank||!sandmaw}
       onClick={()=>{if(sandmaw)order({type:'claim-sand-skimmer',trophyId:sandmaw.trophyId});}}>Recevoir le Skimmer des dunes</button>
     </section>}
     {carrier&&<section className={styles.notice} data-trophy-convoy={displayedTrophy?'eligible':'unearned'}>
      <h4>Prêt du porteur de trophées</h4>
      <p>Expose une prise dans la Salle des trophées de ton vaisseau, puis demande un prêt au comptoir. Le clan garde le porteur à la remise.</p>
      <p>Le convoi transporte un coffre d’exercice de 75 kg.</p>
      {ledger.trophyHallRefit?<p data-trophy-carrier-owned>Ton porteur personnel est disponible au garage. Le prêt garde son propre châssis.</p>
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
       <h4>Plans de préparation de l'engin</h4>
       <p>Un plan indique les prochains modules à installer. L'atelier conserve le coût, le rang, le permis et les validations du registre d'origine. Une commande installe un seul module.</p>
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
       <p>Après la livraison réellement achevée, l'atelier propose un module de refroidissement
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
       <p>Prends les balises dans l’ordre, charge la caisse de 25 kg au quai nord-ouest et rapporte-la au sas. Le reçu de fin de sortie ouvre un versement de {FORGE_DELIVERY_MARKS} marques, une fois par campagne.</p>
       <button disabled={!canDrive} onClick={()=>order({type:'start',modelId:model.id,loaned:false,route:'forge-delivery'})}>Prendre le contrat des Forges</button>
      </>}
     </section>}
     {model.kind==='mount'&&<MobilityMountsV153 save={save} mountId={model.id} allowed={allowed} onCommand={onMountCommand} onRideCommand={onRideCommand} onSaddleForge={onSaddleForge} onMessage={setMessage}/>}
     <details><summary>Doctrine, limites et biomes</summary><p>{model.source_class}</p><p>Biomes : {model.biomes.join(', ')}.</p><p>Contraintes : {model.weaknesses.join(' · ')}.</p><p>Capacités de conception : {model.abilities.join(' · ')}.</p><p>Gabarit proposé : {model.dimensions} · équipage : {model.crew}.</p><p>Chasses montées, transfert orbital, variantes d’état, animations et sons dédiés restent suivis séparément ; aucune propriété de compagnon n’est créée par ce catalogue.</p></details>
    </article>
   </div>
   {ledger.lastReport&&<p className={styles.notice}>Dernière sortie : {ledger.lastReport.result==='passed'?'circuit validé':ledger.lastReport.result==='recovered'?'récupération de sécurité':'engin remisé'} · {ledger.lastReport.distance.toFixed(0)} unités · {ledger.lastReport.impacts} impacts{ledger.lastReport.chassisIdV21?' · '+ledger.lastReport.chassisIdV21:' · premier exemplaire'}.</p>}
   <p role="status">{message}</p><button onClick={onClose} disabled={suspended}>Retour au comptoir des Forges</button>
  </>}
 </section>;
}
