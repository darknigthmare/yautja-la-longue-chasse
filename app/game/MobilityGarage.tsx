"use client";
/* eslint-disable @next/next/no-img-element -- source sprites retain their explicit review status */
import {useMemo,useState} from 'react';
import type {SaveGame} from './types';
import type {GameSfxId} from './sound';
import type {SceneAudioPort} from './systems/sceneAudio';
import {MOBILITY_CATALOGUE,MOBILITY_MODULES,SAND_SKIMMER_MODEL,TROPHY_CARRIER_MODEL,mobilityDefinition,mobilityStats,mobilityRankIndex} from './systems/mobility/catalogue';
import {createMobilityLedger,FORGE_DELIVERY_MARKS,FORGE_DELIVERY_MODEL,mobilitySandSkimmerProof,mobilityServiceQuote,mobilityTrophyConvoyAvailable,type MobilityOrder} from './systems/mobility/ledger';
import {mobilityUpgradePreview,MOBILITY_STAT_LABELS} from './systems/mobility/workshop';
import type {MobilityWriter} from './systems/mobility/controller';
import MobilityDrivingYard from './MobilityDrivingYard';
import HomeworldOpenWorldV225, { type OpenTravelCommitResultV229, type OpenWorldExitV225 } from './HomeworldOpenWorldV225';
import type { HomeworldWildsV229 } from './systems/homeworldWildsV229';
import type { OpenTravelDepartureV229 } from './systems/openTravelSettlementV229';
import { OPEN_CONVOYS_V225, OPEN_FOOT_ID_V227, type OpenCompanionV225, type OpenConvoyIdV225 } from './systems/homeworldOpenWorldV225';
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import MobilityMountsV153 from './MobilityMountsV153';
import type {MountWriterV153} from './systems/mobility/mountsV153';
import MountRidingYardV156 from './MountRidingYardV156';
import type {MountRideWriterV156} from './systems/mobility/mountRidingV156';
import styles from './MobilityGarage.module.css';
/** V225 : traversée libre du monde natal (portes des régions, sentiers, compagnons). */
export interface MobilityOpenWorldPortV225 { companions: OpenCompanionV225[]; expeditions: Readonly<Record<string, unknown>>;
  onEnterRegion: (regionId: HomeworldRegionIdV68, exit: OpenWorldExitV225, travel: OpenTravelDepartureV229) => OpenTravelCommitResultV229;
  /** One confirmed write settles the wilds report and the vehicle or mount register. */
  onWildsReport: (exit: OpenWorldExitV225, travel: OpenTravelDepartureV229) => OpenTravelCommitResultV229; net?: boolean; wilds?: HomeworldWildsV229 }
export interface MobilityGarageProps {openWorld?:MobilityOpenWorldPortV225;save:SaveGame;suspended?:boolean;onCommand:MobilityWriter;onMountCommand?:MountWriterV153;onRideCommand?:MountRideWriterV156;onClose:()=>void;onSound?:(id:GameSfxId)=>void;createSceneAudio?:()=>SceneAudioPort|null}
const modeLabels:Record<string,string>={purchase:'Échange aux Forges',quest:'Quête / recrutement',craft:'Fabrication',faction:'Réservé à une faction','training-loan':'Formation / remise du clan','clan-service':'Service du clan',insertion:'Insertion',narrative:'Narration','non-pilotable':'Non pilotable'};
export default function MobilityGarage({openWorld,save,suspended=false,onCommand,onMountCommand,onRideCommand,onClose,onSound,createSceneAudio}:MobilityGarageProps){
 const [travel,setTravel]=useState<(OpenTravelDepartureV229&{convoy?:OpenConvoyIdV225})|null>(null);
 const [travelPick,setTravelPick]=useState(''),[travelConvoy,setTravelConvoy]=useState('');
 const [selected,setSelected]=useState(FORGE_DELIVERY_MODEL),[filter,setFilter]=useState('all'),[message,setMessage]=useState('');
 const ledger=useMemo(()=>save.mobilityV1??createMobilityLedger(save.createdAt),[save.mobilityV1,save.createdAt]);
 const reportTravel=(exit:OpenWorldExitV225):OpenTravelCommitResultV229=>{
  if(!travel||!openWorld)return {status:'write-refused',message:'Le départ de cette traversée n’est plus disponible.'};
  return openWorld.onWildsReport(exit,travel);
 };
 const model=MOBILITY_CATALOGUE.find(d=>d.id===selected)!;
 const owned=ledger.owned.find(v=>v.id===model.id);
 const stats=owned?mobilityStats(model.id,owned.upgrades,owned.condition):mobilityStats(model.id);
 const ride=save.mountRidesV156?.active?save.mountRidesV156:null;
 const rideMount=save.mountsV153?.mounts.find(mount=>mount.id===ride?.active?.mountId);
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
  {travel&&openWorld ? <HomeworldOpenWorldV225 key={travel.runId} modelId={travel.modelId} isMount={travel.isMount} convoy={travel.convoy}
     net={!!openWorld.net} mountBond={save.mountsV153?.mounts.find(m=>m.id===travel.modelId)?.bond??0}
     levels={ledger.owned.find(v=>v.id===travel.modelId)?.upgrades}
     energy={travel.isMount?100-(save.mountsV153?.mounts.find(m=>m.id===travel.modelId)?.fatigue??0):ledger.owned.find(v=>v.id===travel.modelId)?.energy}
     condition={travel.isMount?100-(save.mountsV153?.mounts.find(m=>m.id===travel.modelId)?.injury??0):ledger.owned.find(v=>v.id===travel.modelId)?.condition}
     companions={openWorld.companions} expeditions={openWorld.expeditions} suspended={suspended}
     onEnterRegion={(id,exit)=>{const result=openWorld.onEnterRegion(id,exit,travel);if(result.status==='accepted'||result.status==='already-settled')setTravel(null);return result;}}
     onExit={exit=>{const result=reportTravel(exit);if(result.status==='accepted'||result.status==='already-settled'){setTravel(null);setMessage('Retour à la capitale · '+Math.round(exit.distance)+' u parcourues'+(exit.delivered?' · convoi livré':'')+(exit.visited.length?' · régions traversées : '+exit.visited.length:'')+'.');}return result;}}/>
  : ride&&onRideCommand&&!ledger.active ? <MountRidingYardV156 key={`${save.createdAt}:ride:${ride.active!.id}`} state={ride} appearance={rideMount?.appearance} bindings={save.settings.controlBindings} suspended={suspended} onCommand={onRideCommand} onSound={onSound} createSceneAudio={createSceneAudio}/> : ledger.active ? <MobilityDrivingYard key={`${save.createdAt}:${ledger.active.id}`} state={ledger} bindings={save.settings.controlBindings} suspended={suspended} onCommand={onCommand} onSound={onSound} createSceneAudio={createSceneAudio}/> : <>
   {openWorld&&(()=>{const choices=[...ledger.owned.filter(v=>v.condition>=25&&v.energy>=10&&mobilityDefinition(v.id)).map(v=>({id:v.id,isMount:false,label:mobilityDefinition(v.id)!.name+' · état '+Math.round(v.condition)})),
     ...(save.mountsV153?.mounts??[]).filter(m=>m.bond>=50&&m.injury<50&&mobilityDefinition(m.id)).map(m=>({id:m.id,isMount:true,label:mobilityDefinition(m.id)!.name+' (monture, lien '+m.bond+', fatigue '+m.fatigue+')'})),
     {id:OPEN_FOOT_ID_V227,isMount:false,label:'À pied (mêmes routes et sentiers)'}];
    const pick=choices.find(c=>c.id===travelPick)??choices[0];
    const w=openWorld.wilds;
    return <section className={styles.notice} aria-label="Traversée du monde natal" data-open-world-entry-v225>
     {w&&<details data-wilds-v229><summary>Registre des terres sauvages · honneur gagné {w.honorEarned} · {w.trophies.length} trophée(s) · {w.discovered.length} lieu(x)</summary>
      <p>Prises dignes : {w.tally.worthy} · partagées (recrues, patrouilles) : {w.tally.shared} · Bad Bloods : {w.tally.badBloods} · captures : {w.tally.captures} · relâchées : {w.tally.released}</p>
      {w.trophies.length>0&&<ul>{w.trophies.map(t=><li key={t.id+t.runId}>{t.label}{t.by==='hound'?' (chien)':''}</li>)}</ul>}
      <p>Matériaux : {Object.entries(w.materials).map(([m,n])=>m+' ×'+n).join(', ')||'aucun'}</p></details>}
     <strong>Traversée du monde natal</strong>
     <p>Sors par la porte des Forges : routes vers les dix régions, sentiers de frontière ouverts par tes expéditions, convois livrés aux vrais lieux.{openWorld.companions.length?' Avec toi : '+openWorld.companions.map(c=>c.name).join(', ')+'.':''}</p>
     {choices.length===0?<p>Aucun engin en état (25 % et 10 d’énergie) ni monture à 50 de lien.</p>:<>
      <select aria-label="Engin ou monture" value={pick?.id} onChange={e=>setTravelPick(e.target.value)} disabled={!allowed}>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select>
      <select aria-label="Convoi" value={travelConvoy} onChange={e=>setTravelConvoy(e.target.value)} disabled={!allowed}><option value="">Sans convoi</option>{OPEN_CONVOYS_V225.map(c=><option key={c.id} value={c.id}>{c.label} · {c.kg} kg</option>)}</select>
      <button disabled={!allowed||!pick} onClick={()=>pick&&setTravel({runId:globalThis.crypto.randomUUID(),ownerCreatedAt:save.createdAt,
        expectedRevision:pick.id===OPEN_FOOT_ID_V227?null:pick.isMount?(save.mountsV153?.revision??0):ledger.revision,
        modelId:pick.id,isMount:pick.isMount,convoy:(travelConvoy||undefined) as OpenConvoyIdV225|undefined})}>Partir</button></>}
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
     <div className={styles.preview}>{model.previewPath?<img src={model.previewPath} width="1536" height="1024" alt={`${model.name} — source statique en cours de revue`}/>:<div><strong>Référence de la bible</strong><p>{model.silhouette}</p></div>}<span>Source de revue · fidélité artistique non certifiée</span></div>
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
