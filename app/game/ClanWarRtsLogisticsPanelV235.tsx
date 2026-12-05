"use client";
import { useState } from "react";
import { warRtsLogisticsBalanceV235, warRtsRecruitOptionsV235, warRtsPostContestedV235, type WarRtsStateV235, type WarRtsCommandV235, type WarRtsPostV235 } from "./systems/clanWarRtsLogisticsV235";
import ClanWarCombatSpriteV235 from "./ClanWarCombatSpriteV235";
import { visiblePointWarRts25dV234, visibleWarRts25dEnemiesV234 } from "./systems/clanWarRts25dV234";
import styles from "./ClanWarRtsLogisticsPanelV235.module.css";

interface Props {
  state: WarRtsStateV235; selected: string[]; postId: string | null; blocked: boolean;
  fixedRosterNotice?: string;
  onPost: (id: string) => void; onFocus: (point: {x:number;y:number}) => void;
  onCommand: (command: WarRtsCommandV235) => boolean; onClose: () => void;
}
export default function ClanWarRtsLogisticsPanelV235({state,selected,postId,blocked,fixedRosterNotice,onPost,onFocus,onCommand,onClose}:Props){
  const [tab,setTab]=useState<"posts"|"reinforcements"|"journal">("posts");
  const balance=warRtsLogisticsBalanceV235(state), l=state.logisticsV235;
  const knownPosts=l.posts.filter(p=>p.owner==='ally'||visiblePointWarRts25dV234(state,p));
  const post=knownPosts.find(p=>p.id===postId)??knownPosts[0]??l.posts[0];
  const living=state.units.filter(u=>selected.includes(u.id)&&u.side==="ally"&&u.status==="active"&&u.hp>0);
  const hasMedic=living.some(u=>u.unitId===l.source.medicalOperator);
  const contested=warRtsPostContestedV235(state,post.id);
  const visibleContact=visibleWarRts25dEnemiesV234(state).some(u=>Math.hypot(u.x-post.x,u.y-post.y)<=post.radius);
  const pending=l.reinforcements.filter(r=>r.status==="pending");
  const jobs=l.jobs.filter(j=>living.some(u=>u.id===j.unitId));
  function order(kind:"capture-post"|"haul-rav"|"build-medical"|"heal-post"){onCommand({kind,postId:post.id,unitIds:living.map(u=>u.id)});}
  function choose(p:WarRtsPostV235){onPost(p.id);onFocus(p);setTab("posts");}
  return <aside className={styles.panel} aria-label="Logistique du mandat" data-testid="rts-logistics-v235">
    <header><div><span>INTENDANCE DU CLAN</span><h3>Logistique du mandat</h3></div><button type="button" onClick={onClose} aria-label="Fermer la logistique">×</button></header>
    <div className={styles.balance}><span>Disponibles<b>{Math.floor(balance.available)} <small>RAV</small></b></span><span>En réserve<b>{balance.inCaches}</b></span><span>Transportés<b>{balance.carried}</b></span></div>
    <nav aria-label="Rubriques logistiques">{([['posts','Postes'],['reinforcements','Renforts'],['journal','Journal']] as const).map(([id,label])=><button type="button" key={id} onClick={()=>setTab(id)} aria-pressed={tab===id}>{label}{id==='reinforcements'&&pending.length>0&&<b>{pending.length}</b>}</button>)}</nav>
    <div className={styles.body}>
      {fixedRosterNotice&&<p className={styles.hint}>{fixedRosterNotice}</p>}
      {tab==='posts'&&<>
        <div className={styles.posts}>{knownPosts.map(p=><button key={p.id} type="button" aria-pressed={post.id===p.id} onClick={()=>choose(p)}><span>{p.kind==='depot'?'⌂':'◇'}</span><div><strong>{p.name}</strong><small>{p.owner==='ally'?'Contrôlé':p.owner==='enemy'?'Occupé par l’adversaire':'À sécuriser'}{p.reserve>0?` · ${p.reserve} RAV`:''}</small></div></button>)}</div>
        {knownPosts.length<l.posts.length&&<p className={styles.hint}>Explorez les approches pour repérer les autres réserves.</p>}
        {knownPosts.length>0&&<><h4>{post.name}</h4>
        {visibleContact&&<p className={styles.alert}>Contact adverse dans le périmètre : sécurisation, livraison et renforts suspendus.</p>}
        {post.owner!=='ally'&&<><progress max={post.captureRequired} value={post.captureProgress}/><p>Maintenez vos combattants dans le périmètre pendant {post.captureRequired} s pour le contrôler.</p></>}
        {!living.length&&<p className={styles.hint}>Sélectionnez un détachement sur le terrain pour lui confier une tâche.</p>}
        <div className={styles.actions}>
          <button type="button" disabled={blocked||!living.length||post.owner==='ally'} onClick={()=>order('capture-post')}>Sécuriser le poste</button>
          {post.kind==='cache'&&<button type="button" disabled={blocked||!living.length||post.owner!=='ally'||post.reserve<=0} onClick={()=>order('haul-rav')}>Acheminer les réserves</button>}
          <button type="button" disabled={blocked||!living.some(u=>(l.carriedRav[u.id]??0)>0)} onClick={()=>onCommand({kind:'deliver-rav',unitIds:living.map(u=>u.id)})}>Rapporter la cargaison</button>
        </div>
        {post.kind==='cache'&&<p>Les porteurs ramènent physiquement les réserves au dépôt. Capacité : 6 RAV pour un porteur logistique, 2 pour les autres combattants.</p>}
        {post.kind==='depot'&&<section className={styles.medical}><h4>Poste de soin · W3-S11</h4>
          {post.medical.phase==='none'?<><p>Construction : {l.source.medicalCost} RAV. Un soigneur W3-U18 doit être affecté au chantier.</p><button type="button" disabled={blocked||!hasMedic||state.ravRemaining<l.source.medicalCost||contested} onClick={()=>order('build-medical')}>Construire le poste de soin</button>{!hasMedic&&<small>{fixedRosterNotice ? "Ce détachement ne comprend pas de soigneur U18." : "Recrutez puis sélectionnez un soigneur pour construire."}</small>}</>:post.medical.phase==='building'?<><progress value={post.medical.progress} max={post.medical.required}/><p>Installation en cours · {Math.ceil(post.medical.required-post.medical.progress)} s de travail restantes.</p></>:<><p>{post.medical.charges} traitements disponibles · {l.source.medicalUpkeep} RAV par soin. Sélectionnez le soigneur et les blessés.</p><button type="button" disabled={blocked||!hasMedic||post.medical.charges<=0||contested} onClick={()=>order('heal-post')}>Soigner les blessés sélectionnés</button></>}
        </section>}
        {jobs.length>0&&<div className={styles.jobs}><h4>Tâches de la sélection</h4>{jobs.map(j=><p key={j.id}>{state.units.find(u=>u.id===j.unitId)?.name} · {j.kind==='haul'?(j.phase==='to-depot'?'Retour au dépôt':'Collecte et transport'):j.kind==='capture'?'Sécurisation':j.kind==='build-medical'?'Construction':'Soin'}<progress value={j.progress} max={j.required||1}/></p>)}</div>}
        </>}{l.drops.length>0&&<section><h4>Cargaisons abandonnées</h4>{l.drops.map(drop=><div className={styles.drop} key={drop.id}><span>{drop.rav} RAV au sol</span><button type="button" onClick={()=>onFocus(drop)}>Localiser</button><button type="button" disabled={blocked||!living.length} onClick={()=>onCommand({kind:'recover-drop',dropId:drop.id,unitIds:living.map(u=>u.id)})}>Récupérer</button></div>)}</section>}
      </>}
      {tab==='reinforcements'&&<><p>Commandement : <b>{balance.commandPoints} / {balance.commandMaximum} PC</b>{balance.reservedCommand>0?`, dont ${balance.reservedCommand} réservés` :''}.{!fixedRosterNotice&&' Les renforts arrivent au dépôt sécurisé.'}</p>
        {pending.length>0&&<div className={styles.pending}>{pending.map(ticket=>{const option=l.catalog.find(u=>u.id===ticket.unitId);const duration=ticket.readyAt-ticket.orderedAt;return <article key={ticket.id}><strong>{option?.name??ticket.unitId}</strong><span>{Math.max(0,Math.ceil(ticket.readyAt-state.time))} s · {ticket.costRav} RAV engagés</span><progress max={duration} value={Math.max(0,state.time-ticket.orderedAt)}/><button type="button" disabled={blocked} onClick={()=>onCommand({kind:'cancel-recruit',orderId:ticket.id})}>Annuler et rembourser</button></article>})}</div>}
        {!fixedRosterNotice&&<div className={styles.catalog}>{warRtsRecruitOptionsV235(state).map(option=><button key={option.unitId} type="button" disabled={blocked||!option.available} onClick={()=>onCommand({kind:'recruit',unitId:option.unitId})} title={option.reason||`Recruter ${option.name}`}><ClanWarCombatSpriteV235 unitId={option.unitId} facing="right" bodyHeight={61} decorative/><div><strong>{option.name}</strong><span>{option.costRav} RAV · {option.pc} PC · {option.seconds} s</span><small>{option.reason||`${option.members} combattant${option.members>1?'s':''}`}</small></div></button>)}</div>}
      </>}
      {tab==='journal'&&<><div className={styles.ledger}><p>RAV du mandat : {balance.initial}</p><p>Dépensés : {balance.spent} · Au sol : {balance.dropped}</p><p>{fixedRosterNotice ? "Les réserves sont finies ; chaque dépense reste enregistrée." : "Les réserves sont finies. Tirer, recruter et soigner utilisent le même ravitaillement."}</p></div><ol className={styles.journal}>{[...state.log].reverse().map((entry,i)=><li key={`${i}:${entry}`}>{entry}</li>)}</ol></>}
    </div>
  </aside>;
}
