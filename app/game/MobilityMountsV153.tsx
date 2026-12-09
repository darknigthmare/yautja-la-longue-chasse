"use client";
import {useState} from 'react';
import {mountTerrainForSpeciesXVIII,mountTerrainForIdXVIII,WYRM_ESCORT_XIX} from './systems/mobility/mountTerrainXVIII';
import type {SaveGame} from './types';
import {mobilityDefinition,mobilityRankIndex} from './systems/mobility/catalogue';
import {
  createMountsV153, mountProfileV153, mountCareQuoteV153, mountExerciseRefusalV153,
  KHA_RHA_ADOPTION_MARKS_V153, MOUNT_EXERCISES_V153, MOUNT_CONDITIONS_V153, MOUNT_CONDITION_LABELS_V153, MOUNT_SESSION_GAIN_CAP_V153,
  type MountConditionV153, type MountOrderV153, type MountWriterV153,
} from './systems/mobility/mountsV153';
import {
 MOUNT_RIDE_MIN_BOND_V156, mountRideRefusalV156, mountTournamentRefusalV156, createMountRidesV156, type MountRideArenaIdV156, type MountRideWriterV156,
} from './systems/mobility/mountRidingV156';
import {
 MOUNT_TOURNAMENT_MAX_IMPACTS_V156, MOUNT_TOURNAMENT_MAX_SECONDS_V156,
 WAR_KHA_RHA_ID_V156, WAR_KHA_RHA_PARENT_V156, WAR_KHA_RHA_PORTRAIT_V156,
} from './systems/mobility/mountTournamentV156';
import {mountExpeditionV153,mountExpeditionPrestigeRefusalV153} from './systems/mobility/mountExpeditionsV153';
import {honorForCampaignRankV169} from './systems/honorSourcesV169';
import { MOUNT_SADDLE_FORGE_V19, mountSaddleQuoteV19 } from "./systems/mountSaddleForgeV19";
import { TROPHY_EXCHANGE_CLANS_V147 } from "./systems/trophyUsagesV147";
import MountExpeditionRouteV153,{MountExpeditionPortraitV153} from './MountExpeditionV153';
import AnimalAppearanceEditor from './AnimalAppearanceEditor';
import {mountAppearanceArt} from './mountAppearanceArt';
import {USER_HUNTER_MOUNT_ANIMATIONS} from './userHunterMountAnimations';
import styles from './MobilityGarage.module.css';

export interface MobilityMountsV153Props {save:SaveGame;mountId:string;allowed:boolean;onCommand?:MountWriterV153;onRideCommand?:MountRideWriterV156;onSaddleForge?:(mountId:string,clanId:string)=>boolean;onMessage:(message:string)=>void}

/** MOB-012 : recrutement explicite, séances de lien, peur, fatigue, blessures et soins d'une monture. */
export default function MobilityMountsV153({save,mountId,allowed,onCommand,onRideCommand,onSaddleForge,onMessage}:MobilityMountsV153Props){
 const [condition,setCondition]=useState<MountConditionV153>('calm');
 const profile=mountProfileV153(mountId);
 if(!profile)return null;
 const state=save.mountsV153??createMountsV153(save.createdAt);
 const can=allowed&&!!onCommand;
 // Identifiant d'événement : la révision confirmée est unique et croissante.
 const eventId=`ev-r${state.revision}`;
 const order=(action:MountOrderV153)=>{
  if(!can||!onCommand)return false;
  const r=onCommand({...action,ownerCreatedAt:save.createdAt,expectedRevision:state.revision});
  onMessage(r.message);
  return r.accepted;
 };
 const mount=state.mounts.find(m=>m.id===profile.id);
 const expedition=mountExpeditionV153(profile.id);
 const prestige=mountExpeditionPrestigeRefusalV153(profile.id,honorForCampaignRankV169(save.profile.honor,save.honorSourcesV169));
 const tournament=profile.id===WAR_KHA_RHA_ID_V156;
 const tournamentRefusal=tournament&&!mount?mountTournamentRefusalV156(state,save.profile.rankId):null;
 const rides=save.mountRidesV156??createMountRidesV156(save.createdAt);
 const terrain=mountTerrainForSpeciesXVIII(mountId);
 const escort=mountId===WYRM_ESCORT_XIX.mountId;
 const rideRefusal=mount?mountRideRefusalV156(state,mount.id):null;
 const startRide=(arena?:MountRideArenaIdV156)=>{
  if(!mount||!onRideCommand)return;
  const receipt=onRideCommand({type:'mount',mountId:mount.id,...(arena?{arena}:{}),ownerCreatedAt:save.createdAt,expectedRevision:rides.revision});
  onMessage(receipt.message);
 };
 const portrait=tournament?WAR_KHA_RHA_PORTRAIT_V156:expedition?.portrait;
 const appearanceArt=mountAppearanceArt(profile.id);
 const minimumRank=mobilityDefinition(profile.id)?.minimumRank;
 const rankOk=minimumRank===undefined||mobilityRankIndex(save.profile.rankId)>=mobilityRankIndex(minimumRank);
 const conflict=state.trial&&!state.mounts.some(m=>m.id===state.trial?.mountId)&&state.trial.mountId!==profile.id;
 const trial=state.trial?.mountId===profile.id?state.trial:null;
 const session=state.session?.mountId===profile.id?state.session:null;
 const reactions=profile.reactions.length?<ul>{profile.reactions.map(r=><li key={r.trigger}>« {r.source} » → {r.reaction==='panic'?'panique':'refus'}{r.bondBelow!==null?` sous BOND ${r.bondBelow}`:''}{r.repeated!==null?` à la ${r.repeated}e exposition de la séance`:''}. <span className={styles.hint}>Proposé : {r.proposed}</span></li>)}</ul>:<p className={styles.hint}>Aucune peur ni refus explicite dans la fiche de cette monture.</p>;
 return <section className={styles.notice} aria-label="Monture biologique" data-mount-panel={profile.id} data-mount-status={mount?'recruited':trial?trial.status:'none'}>
  <strong>Monture biologique · lien, fatigue, blessures</strong>
  <p>Aucun animal n’est attribué par défaut. Le BOND (0–100) progresse de {MOUNT_SESSION_GAIN_CAP_V153} points au plus par séance ; le lien ne fait pas tomber la fatigue ; les soins ne sont pas une réparation.</p>
  {portrait&&<MountExpeditionPortraitV153 path={portrait} name={profile.name}/>}
  <h4>Peurs et refus</h4>{reactions}
  {!mount&&tournament&&<div data-mount-tournament>
   <h4>Tournoi des Bêtes</h4>
   <p>{profile.acquisition} Rang Elite requis.</p>
   <p>Passe les balises, charge à la deuxième puis arrête-toi au sas. Termine en {MOUNT_TOURNAMENT_MAX_SECONDS_V156} secondes de chevauchée, avec au plus {MOUNT_TOURNAMENT_MAX_IMPACTS_V156} choc.</p>
   {tournamentRefusal&&<p className={styles.hint} data-mount-tournament-refusal>{tournamentRefusal}</p>}
   <button type="button" data-mount-tournament-start disabled={!allowed||!onRideCommand||!!tournamentRefusal||!!rides.active}
    onClick={()=>{if(!onRideCommand)return;const receipt=onRideCommand({
      type:'mount',mountId:WAR_KHA_RHA_PARENT_V156,arena:'war-beasts',ownerCreatedAt:save.createdAt,expectedRevision:rides.revision,
    });onMessage(receipt.message);}}>Entrer dans le Tournoi des Bêtes</button>
   {rides.lastReport?.arena==='war-beasts'&&<p className={styles.hint} data-mount-tournament-report>Dernière tentative sans victoire · {Math.ceil(rides.lastReport.ticks/60)} s · {rides.lastReport.impacts} choc(s).</p>}
  </div>}
  {!mount&&!tournament&&profile.recruitment===null&&<p className={styles.tag} data-mount-recruitment="unavailable">Voie de recrutement non implémentée : {profile.acquisition}</p>}
  {!mount&&profile.recruitment==='trust-exercises'&&<div data-mount-recruitment="trust-exercises">
   <h4>{expedition?.title??'Recrutement : trois exercices de confiance'}</h4>
   <p>Source : « {profile.acquisition} »</p>
   {!expedition&&<p className={styles.hint}>Proposé : la quête « Premier lien » n’existe pas encore ; l’approche d’un jeune adulte au comptoir des Forges remplace sa capture. Le contenu des trois exercices est proposé.</p>}
   {conflict&&<p className={styles.hint}>Une autre approche est ouverte. Termine-la ou quitte-la dans sa fiche.</p>}
   {!trial&&!rankOk&&<p className={styles.hint}>Rang requis : {minimumRank==='elder'?'Elder':minimumRank==='elite'?'Elite':'Blooded'}.</p>}
   {prestige&&<p className={styles.hint} data-mount-prestige-refusal>{prestige}</p>}
   {!trial&&<button type="button" data-mount-begin={profile.id} disabled={!can||!rankOk||!!prestige||!!conflict} onClick={()=>order({type:'begin-trial',mountId:profile.id})}>{expedition?'Ouvrir le parcours':'Approcher un jeune adulte'}</button>}
   {trial&&expedition&&<MountExpeditionRouteV153 expedition={expedition} trial={trial} can={can} eventId={eventId} order={order}/>}
   {trial&&!expedition&&<ol>{profile.trustExercises.map((ex,i)=>{const done=i<trial.passed.length,current=i===trial.passed.length&&trial.status==='open';return <li key={ex.id} data-trust-exercise={ex.id} data-trust-state={done?'passed':current?'current':'locked'}><strong>{ex.label}</strong> {done?'· réussi':current?'':'· à venir'}<br/><small className={styles.hint}>{ex.source}</small>{current&&<div className={styles.actions}>{ex.options.map(o=><button key={o.id} disabled={!can} onClick={()=>order({type:'trust-exercise',trialId:trial.id,exerciseId:ex.id,optionId:o.id,eventId})}>{o.label}</button>)}</div>}</li>;})}</ol>}
   {trial&&<>
    <p>Tentatives : {trial.attempts} · réussis : {trial.passed.length}/{profile.trustExercises.length}</p>
    <button type="button" disabled={!can} onClick={()=>order({type:'leave-trial',trialId:trial.id})}>Quitter l’approche</button>
   </>}
   {trial?.status==='complete'&&<>
    <div className={styles.actions}>
     <button disabled={!can||!rankOk||!!prestige} onClick={()=>order({type:'recruit',mountId:profile.id,trialId:trial.id})}>Confirmer le recrutement de {profile.name}</button>
     {profile.id==='kha_rha'&&<button type="button" data-mount-adoption={profile.id} disabled={!can||save.profile.clanMarks<KHA_RHA_ADOPTION_MARKS_V153} onClick={()=>order({type:'adopt',mountId:profile.id,trialId:trial.id,expectedCost:KHA_RHA_ADOPTION_MARKS_V153})}>Adopter à l’élevage · {KHA_RHA_ADOPTION_MARKS_V153} marques</button>}
    </div>
    {profile.id==='kha_rha'&&<>
     <p className={styles.hint}>L’adoption finance l’élevage des Forges. Le lien avec l’animal commence à zéro et se construit pendant les séances.</p>
     {save.profile.clanMarks<KHA_RHA_ADOPTION_MARKS_V153&&<p className={styles.hint}>Il manque {KHA_RHA_ADOPTION_MARKS_V153-save.profile.clanMarks} marques pour l’adoption.</p>}
    </>}
   </>}
  </div>}
  {mount&&<div data-mount-recruited={mount.id}>
   {onSaddleForge&&<section data-mount-saddle-forge-v19={mount.id}>
    <h4>Selle renforcée de clan · sellerie des Forges</h4>
    <p>Tier {MOUNT_SADDLE_FORGE_V19.tier} · {MOUNT_SADDLE_FORGE_V19.rarity}
      · niveau conseillé {MOUNT_SADDLE_FORGE_V19.recommendedLevel}/{MOUNT_SADDLE_FORGE_V19.levelCap}
      (équilibrage original, pas d’XP).
      BOND {MOUNT_SADDLE_FORGE_V19.requiredBond} et {MOUNT_SADDLE_FORGE_V19.materialUnits} matériaux
      du même clan : fatigue -{MOUNT_SADDLE_FORGE_V19.fatigueReduction} par exercice réussi.
      Aucune réduction de panique ou de blessures.</p>
    {mount.saddleForgeV19&&<p data-mount-saddle-receipt={mount.saddleForgeV19.clanId}>
      Selle déjà posée : {mount.saddleForgeV19.clanId}, {mount.saddleForgeV19.materialUnits} matériaux.
      Équipement personnel lié à cette monture, sans changement de son espèce.</p>}
    {TROPHY_EXCHANGE_CLANS_V147.filter(clan=>
      (MOUNT_SADDLE_FORGE_V19.allowedClanIds as readonly string[]).includes(clan.id)
    ).map(clan=>{
      const quote=mountSaddleQuoteV19(save,mount.id,clan.id,{atStable:true});
      return <div key={clan.id} data-mount-saddle-clan={clan.id}>
       <p>{clan.name} · {quote.availableUnits}/{quote.requiredUnits} matériaux disponibles.</p>
       <p className={styles.hint}>{quote.reason}</p>
       <button type="button" disabled={!allowed||!quote.ok||!!state.session||!!rides.active}
         onClick={()=>{if(onSaddleForge(mount.id,clan.id))onMessage("Selle de clan enregistrée.");}}>
         {mount.saddleForgeV19?"Déjà équipée":"Forger une selle avec "+clan.name}
       </button>
      </div>;
    })}
   </section>}
   {mount.proof.kind==='tournament'&&<p data-mount-tournament-victory>Tournoi des Bêtes remporté · {(mount.proof.ticks/60).toFixed(1)} s · {mount.proof.impacts} choc(s).</p>}
   {mount.proof.adoptionMarks!==undefined&&<p data-mount-adoption-receipt={mount.proof.adoptionMarks}>Adopté à l’élevage des Forges · {mount.proof.adoptionMarks} marques</p>}
   {appearanceArt&&<AnimalAppearanceEditor key={mount.id} name={profile.name} sprite={appearanceArt} saved={mount.appearance}
    ridingVisuals={!terrain?USER_HUNTER_MOUNT_ANIMATIONS:undefined}
    disabled={!can||!!state.session||!!rides.active}
    onSave={appearance=>order({type:'customize',mountId:mount.id,appearance})}/>}
   <dl className={styles.metrics}><div><dt>BOND</dt><dd data-mount-bond={mount.bond}>{mount.bond} / 100</dd></div><div><dt>Fatigue</dt><dd data-mount-fatigue={mount.fatigue}>{mount.fatigue} / 100</dd></div><div><dt>Blessures</dt><dd data-mount-injury={mount.injury}>{mount.injury} / 100</dd></div><div><dt>Séances</dt><dd>{mount.sessions}</dd></div></dl>
   {!session?<div className={styles.actions}>
    <button disabled={!can||!!state.session} onClick={()=>order({type:'open-session',mountId:mount.id})}>Ouvrir une séance de lien</button>
    <button type="button" data-mount-ride-start={rideRefusal?'refused':'ready'} title={rideRefusal??undefined}
     disabled={!allowed||!onRideCommand||!!rideRefusal||!!rides.active} onClick={()=>startRide(terrain?.id)}>{terrain?.id==='razorwing-cliffs'?'Décoller · Falaises battues':terrain?.id==='wyrm-galleries'?'Monter · Galeries du puits fossile':expedition?.rideVenue==='outlands'?'Monter · piste d’exil':'Monter · aire des convois'}</button>
    {escort&&<button type="button" data-mount-escort-start title={rideRefusal??undefined}
     disabled={!allowed||!onRideCommand||!!rideRefusal||!!rides.active} onClick={()=>startRide(WYRM_ESCORT_XIX.id)}>Monter · Passage du guide</button>}
    {(()=>{const cost=mountCareQuoteV153(state,mount.id);return <button disabled={!can||cost===null||save.profile.clanMarks<(cost??Infinity)} onClick={()=>order({type:'care',mountId:mount.id,expectedCost:cost!})}>{cost===null?'Soins / repos · inutiles':`Soigner / reposer · ${cost} marques`}</button>;})()}
   </div>:<div data-mount-session={session.id}>
    <p>Séance {session.id} · BOND gagné {session.gain}/{MOUNT_SESSION_GAIN_CAP_V153}</p>
    <label htmlFor="mount-condition">Conditions de l’exercice</label> <select id="mount-condition" value={condition} disabled={!can} onChange={(e:{target:{value:string}})=>setCondition(e.target.value as MountConditionV153)}>{MOUNT_CONDITIONS_V153.map(c=><option key={c} value={c}>{MOUNT_CONDITION_LABELS_V153[c]}</option>)}</select>
    <p className={styles.hint}>Proposé : les conditions sont choisies ici en attendant les zones réelles (MOB-010).</p>
    <div className={styles.actions}>{MOUNT_EXERCISES_V153.map(ex=>{const locked=mount.bond<ex.minBond;const refusal=locked?null:mountExerciseRefusalV153(mount,ex);return <button key={ex.id} data-mount-exercise={ex.id} disabled={!can||locked} title={refusal??undefined} onClick={()=>order({type:'exercise',sessionId:session.id,exerciseId:ex.id,condition,eventId})}>{ex.label}{locked?` · BOND ${ex.minBond} requis`:` · fatigue +${ex.fatigue}`}</button>;})}
     <button onClick={()=>order({type:'close-session',sessionId:session.id})} disabled={!can}>Clore la séance</button></div>
   </div>}
   {!session&&<p className={styles.hint} data-mount-ride-refusal={rideRefusal?'yes':'no'}>{rideRefusal??(terrain?`Prêt pour le parcours « ${terrain.label} ».`:'Prêt à être monté sur l’aire des convois.')} Seuil de monte : BOND {MOUNT_RIDE_MIN_BOND_V156} (seuil de monte des fiches V6, transposition proposée).</p>}
   {save.mountRidesV156?.lastReport?.mountId===mount.id&&(()=>{const r=save.mountRidesV156!.lastReport!;const venue=mountTerrainForIdXVIII(r.arena);return <p className={styles.hint} data-mount-ride-report={r.result}>Dernière sortie montée{venue?` · ${venue.label}`:''} : {r.result==='passed'?`${r.arena==='war-beasts'?'victoire au Tournoi':'circuit réussi'} · séance ${r.sessionId} · BOND +${r.bondGain}`:r.result==='recovered'?'ramené en main · aucun BOND':'retour sans circuit complet · aucun BOND'} · fatigue {r.fatigue} · blessures {r.injury} · {r.impacts} choc(s).</p>;})()}
   {state.lastSession?.mountId===mount.id&&<p className={styles.hint}>Dernière séance {state.lastSession.id} : {state.lastSession.outcome==='interrupted'?'interrompue':'close'} · BOND +{state.lastSession.gain}.</p>}
  </div>}
  {!onCommand&&<p className={styles.hint}>Écriture des montures indisponible dans cette vue.</p>}
 </section>;
}
