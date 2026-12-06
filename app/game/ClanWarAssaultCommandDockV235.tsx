"use client";

import type { WarRulesV6 } from "./systems/clanWarBibleV6";
import {
  cancelWarAssaultDeploymentV235, deployAssaultUnitV115, issueWarAssaultSpecialV117,
  queueWarAssaultDeploymentV235, toggleWarAssaultCloakV115, upgradeWarAssaultApV117,
  type WarOperationsStateV115, type WarOperationsUpdateV115,
} from "./systems/clanWarOperationsV115";
import { warAssaultApCapacityV235, warAssaultApIncomeV235, warAssaultDeploymentCostV235 } from "./systems/clanWarAssaultTacticsV235";
import { orderWarAssaultHoldV136 } from "./systems/clanWarParallelModesV136";
import { withdrawWarAssaultSquadV137 } from "./systems/clanWarParallelModesV137";
import { fallbackWarAssaultV139 } from "./systems/clanWarParallelModesV139";
import { commandWarAssaultBraceV143 } from "./systems/clanWarBraceV143";
import { WAR_ASSAULT_CLOAK_CAPACITY_V115 } from "./systems/clanWarAssaultContactV141";
import { commandWarAssaultOrderV236, commandWarAssaultSkillV236, warAssaultPositionsV236,
  warAssaultOrderStatusV236, warAssaultSkillV236,
} from "./systems/clanWarAssaultTerrainV236";
import { commandWarAssaultRescueV237, commandWarAssaultStabilizeV237, cancelWarAssaultSupportV237,
  warAssaultSupportBusyV237, warAssaultSupportStatusV237, warAssaultPatientPositionV237,
} from "./systems/clanWarAssaultCareV237";
import { warAssaultReadinessV237, warAssaultActorMaxHpV237 } from "./systems/clanWarAssaultReadinessV237";
import {warAssaultLayoutV238,warAssaultActorPointV238,warAssaultAtExitV238,warAssaultEdgeBlockedV239,warAssaultTerrainStatusV239} from "./systems/clanWarAssaultMapsV238";
import {commandWarAssaultPostV238,cancelWarAssaultPostV238,commandWarAssaultRendezvousV238,commandWarAssaultNavigateV238,commandWarAssaultCargoApproachV241} from "./systems/clanWarAssaultMissionsV238";
import {warAssaultLocalVisibleV242} from "./systems/clanWarAssaultLiaisonV242";
import {commandWarAssaultCargoV241} from "./systems/clanWarAssaultLogisticsV241";
import styles from "./ClanWarAssaultCommandDockV235.module.css";

type Command = (state: WarOperationsStateV115) => WarOperationsUpdateV115;
interface Props {
  world: WarOperationsStateV115; rules: WarRulesV6; active: boolean;
  selectedTeamId: string; onSelectTeam: (id: string) => void; onCommand: (command: Command) => void;
}

/** All disabled states are previews of the real reducers. Executing a button
 * recomputes its reducer against the latest committed world in the owner. */
export default function ClanWarAssaultCommandDockV235({ world, rules, active, selectedTeamId, onSelectTeam, onCommand }: Props) {
  const mission = world.active, arena = mission?.assault;
  if (mission?.mode !== "assault" || !arena) return null;
  const queue = arena.deploymentQueue ?? [];
  const selected = mission.teamIds.includes(selectedTeamId) ? selectedTeamId : mission.teamIds[0];
  const team = world.teams.find(item => item.id === selected);
  const unit = rules.units.find(item => item.id === team?.unitId);
  const actor = arena.actors.find(item => item.teamId === selected && item.side === "ally" && item.hp > 0);
  const launched = arena.launched.includes(selected);
  const queued = queue.includes(selected);
  const cost = warAssaultDeploymentCostV235(unit?.commandPoints ?? 1);
  const deploy = deployAssaultUnitV115(world, selected, rules);
  const upgrade = upgradeWarAssaultApV117(world);
  const level = arena.apLevel ?? 1;
  const capacity = warAssaultApCapacityV235(arena);
  const tactics = arena.tacticsV236;
  const field=arena.mapV238,map=warAssaultLayoutV238(field?.layoutId);
  const positions = tactics ? warAssaultPositionsV236(mission.targetId, rules,field?.layoutId) : [];
  const skill = actor ? warAssaultSkillV236(actor.unitId) : null;
  const support=arena.supportV237;
  const readiness=actor?.assaultReadinessV237??(support&&team?warAssaultReadinessV237(team,rules):null);
  const supportStatus=warAssaultSupportStatusV237(arena,selected);
  const actions: { id: string; label: string; cost: string; detail: string; run: Command; pressed?: boolean }[] = actor ? [
    { id: "cloak", label: actor.assaultCloak?.active ? "Révéler la formation" : "Camouflage", cost: `${actor.assaultCloak?.energy ?? WAR_ASSAULT_CLOAK_CAPACITY_V115}/${WAR_ASSAULT_CLOAK_CAPACITY_V115} charges`,
      detail: "Retient ses tirs ; recharge près du bastion.", pressed: !!actor.assaultCloak?.active,
      run: state => toggleWarAssaultCloakV115(state, selected, rules) },
    ...(!tactics ? [{ id: "hold", label: "Tenir la ligne", cost: "15 AP", detail: "Trois échanges, une fois par formation.",
      run: (state: WarOperationsStateV115) => orderWarAssaultHoldV136(state, selected, rules) },
    { id: "brace", label: "Défendre le front", cost: "14 AP", detail: "Réduit les dégâts pendant deux échanges.",
      run: (state: WarOperationsStateV115) => commandWarAssaultBraceV143(state, selected, rules) }] : []),
    { id: "fire", label: "Feu concentré", cost: "20 AP", detail: "Une cible à portée, une fois par formation.",
      run: state => issueWarAssaultSpecialV117(state, selected, rules) },
    ...(tactics && skill ? [{ id: "role-skill", label: skill.label, cost: `${skill.cost} AP`, detail: skill.detail,
      run: (state: WarOperationsStateV115) => commandWarAssaultSkillV236(state, selected, rules) }] : []),
    ...(warAssaultSupportBusyV237(arena,selected)?[{id:"cancel-support",label:"Interrompre le soutien",cost:"Sans remboursement",detail:"Le blessé porté est déposé ici ; le matériel médical engagé reste consommé.",
      run:(state:WarOperationsStateV115)=>cancelWarAssaultSupportV237(state,selected,rules)}]:[]),
    warAssaultAtExitV238(arena,actor)
      ? { id: "extract", label: "Extraire la formation", cost: "10 AP", detail: "Retour vivant. Aucun redéploiement ce mandat.", run: state => withdrawWarAssaultSquadV137(state, selected, rules) }
      : tactics ? { id: "retreat", label: "Repli continu", cost: "8 AP", detail: "Recule physiquement jusqu’à la zone d’extraction, sans tirer. Les alliés peuvent bloquer le retour.",
        run: state => commandWarAssaultOrderV236(state, selected, "retreat", rules), pressed: tactics.orders[selected]?.kind === "retreat" }
        : { id: "fallback", label: "Repli vers le bastion", cost: "8 AP / pas", detail: "Un pas réel vers l’arrière ; répétez avant l’extraction.", run: state => fallbackWarAssaultV139(state, selected, rules) },
  ] : [];
  return <section className={styles.dock} aria-label="Commandement rapide de l’assaut" data-testid="clan-assault-command-v235">
    <div className={styles.topline}><div><span className={styles.kicker}>COORDINATION</span>
      <strong>{Math.floor(arena.ap)} <small>/ {capacity} AP</small></strong></div>
      <div className={styles.apTrack} role="meter" aria-label="Réserve de points d’assaut" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={Math.floor(arena.ap)}>
        <i style={{ width: `${arena.ap / capacity * 100}%` }}/></div>
      <span className={styles.income}>+{warAssaultApIncomeV235(arena)} AP / échange</span>
      <button type="button" className={styles.upgrade} disabled={!active || !upgrade.accepted} title={upgrade.accepted ? "Augmente la réserve et la récupération d’AP." : upgrade.message}
        onClick={() => onCommand(upgradeWarAssaultApV117)}>{level === 3 ? "Cadence maximale" : `Cadence ${level + 1} · ${level === 1 ? 35 : 55} AP`}</button>
    </div>
    <div className={styles.formations} role="group" aria-label="Choisir une formation">
      {mission.teamIds.map((id, index) => {
        const member = world.teams.find(item => item.id === id);
        const source = rules.units.find(item => item.id === member?.unitId);
        const live = arena.actors.find(item => item.teamId === id && item.side === "ally" && item.hp > 0);
        const queueIndex = queue.indexOf(id);
        const withdrawn = arena.extractedIds?.includes(id);
        const isLaunched = arena.launched.includes(id);
        const status = live ? `${live.hp} PV · ${field?.isolatedTeamIds.includes(id)?"Isolée · rendez-vous":field?.work[id]?"Intervention sur poste":live.assaultCloak?.active ? "Camouflée" : (arena.heldUntil?.[id] ?? 0) > mission.tick ? "Position tenue" : tactics?.orders[id]?.kind === "retreat" ? "Repli en cours" : tactics?.orders[id]?.kind === "position" || tactics?.orders[id]?.kind === "hold" ? "Ordre de position" : "Assaut"}`
          : withdrawn ? "Extraite vivante" : arena.fallen.includes(id) ? "Hors de combat"
            : queueIndex >= 0 ? `En file · position ${queueIndex + 1}` : isLaunched ? "Retirée du terrain" : `${warAssaultDeploymentCostV235(source?.commandPoints ?? 1)} AP · en réserve`;
        return <button type="button" className={styles.formation} key={id} disabled={!active}
          data-selected={id === selected} data-state={live ? "live" : withdrawn ? "extracted" : isLaunched ? "fallen" : queueIndex >= 0 ? "queued" : "reserve"}
          aria-pressed={id === selected} onClick={() => onSelectTeam(id)}>
          <span className={styles.index}>{index + 1}</span><span><strong>{source?.name ?? member?.unitId ?? id}</strong><small>{status}</small></span>
        </button>;
      })}
    </div>
    <div className={styles.selection}>
      <div className={styles.selectedLabel}><span className={styles.kicker}>FORMATION SÉLECTIONNÉE</span><strong>{unit?.name ?? selected}</strong>
        <span>{actor ? `${actor.hp}/${warAssaultActorMaxHpV237(actor,rules)} PV · position ${Math.round(actor.x)} / 100${field?` · hauteur ${warAssaultActorPointV238(actor,field.layoutId).height.toFixed(1)}`:""}` : queued ? "Renfort préparé" : launched ? "Engagement terminé pour cette formation" : "Réserve de ce mandat"}</span>
        {readiness&&<span>{readiness.memberIds.length}/{unit?.fullMembers} aptes · {readiness.xp} XP · fatigue {readiness.fatigue}/100 · {readiness.damage} dégâts / frappe</span>}</div>
      {!launched ? <div className={styles.reserve}>
        <button type="button" className={styles.primary} disabled={!active || !deploy.accepted}
          onClick={() => onCommand(state => deployAssaultUnitV115(state, selected, rules))} title={deploy.accepted ? "Rejoint immédiatement la ligne." : deploy.message}>
          Déployer · {cost} AP
        </button>
        {queued ? <button type="button" disabled={!active} onClick={() => onCommand(state => cancelWarAssaultDeploymentV235(state, selected, rules))}>Retirer de la file</button>
          : <button type="button" disabled={!active||support?.retreatRequestedAtTick!=null} onClick={() => onCommand(state => queueWarAssaultDeploymentV235(state, selected, rules))}>Préparer en file · {cost} AP à l’arrivée</button>}
        <p>{queued ? `Position ${queue.indexOf(selected) + 1}. Déploiement automatique lorsque les AP et l’entrée le permettent ; la pause suspend la file.`
          : deploy.accepted ? "La formation est prête. L’ordre dépense ses AP une seule fois." : deploy.message}</p>
      </div> : actor ? <div className={styles.actions} data-terrain={!!tactics}>{actions.map(action => {
        const preview = action.run(world);
        return <button type="button" key={action.id} disabled={!active || !preview.accepted} aria-pressed={action.pressed}
          onClick={() => onCommand(action.run)} title={preview.accepted ? action.detail : preview.message} data-assault-command={action.id}>
          <strong>{action.label}</strong><span>{action.cost}</span><small>{preview.accepted ? action.detail : preview.message}</small>
        </button>;
      })}</div> : <p className={styles.finished}>{arena.extractedIds?.includes(selected)
        ? "Cette formation a quitté le terrain vivante. Son identité reste réservée jusqu’à la fin du mandat."
        : "Cette formation ne peut plus recevoir d’ordre. Sélectionnez une réserve ou un détachement encore présent."}</p>}
    </div>
    {field&&map&&<section className={styles.mission} aria-label="Contrat physique du terrain" data-testid="clan-assault-mission-v238">
      <div className={styles.orderStatus}><span className={styles.kicker}>{field.scenarioId}</span><strong>{field.scenarioId==="CW120-A-OR-019"?"Récupération sur "+map.name:map.name}</strong>
        <span>{field.objectiveDone?"Objectif validé. Rejoignez la brèche puis extrayez les formations pour terminer le mandat.":field.scenarioId==="CW120-A-OR-019"?"Rendez-vous au contact, reprise du commandement, puis retour effectif des formations, patients et charges encore présents.":"Les postes exigent présence, ordre et temps réels. Une formation qui travaille ne tire pas ; un impact ou une contestation interrompt son intervention."}</span></div>
      {map.briefing&&<p className={styles.batchNote}>{map.briefing}</p>}
      {warAssaultTerrainStatusV239(field)&&<p className={styles.terrainWarning} role="status">Horloge du terrain : {field.elapsedV239} · {warAssaultTerrainStatusV239(field)}</p>}
      {field.liaisonV242&&<p className={styles.batchNote} data-assault-local-garrison={field.liaisonV242.garrisonId}>
        Guet local : {field.liaisonV242.memberIds.length} membre(s) prévus, aucun recrutement.
        {warAssaultLocalVisibleV242(arena,rules)?` Observation actuelle : ${field.liaisonV242.hp} PV.`:" État actuel hors de votre vue."}
        {field.liaisonV242.contactedAtElapsed!==null&&` Contact confirmé à ${field.liaisonV242.contactedAtElapsed}.`}
        {field.liaisonV242.emittedAtElapsed!==null&&` Émission à ${field.liaisonV242.emittedAtElapsed}.`}
        {field.liaisonV242.receivedAtElapsed!==null&&` Réception au relais à ${field.liaisonV242.receivedAtElapsed}.`}
      </p>}
      {field.diversionV243&&<p className={styles.batchNote} data-assault-diversion="v243">Le mandat exige le détournement de la patrouille source, puis l’arrêt du guet sans perte de formation. Le détachement ne connaît que ses interventions et ses observations datées. Le leurre ne crée aucune cible et aucune personne perdue n’est remplacée.</p>}
      {field.arsenalV243&&<p className={styles.batchNote} data-assault-arsenal="v243">{field.arsenalV243.inspectedAtElapsed===null?"Le contenu du râtelier n’a pas été inspecté.":"Le raccord de distribution a été inspecté ; les armes restent verrouillées et non identifiées."} Leur propriétaire et leur provenance restent inconnus. Le mandat de ce clan autorise la coupure de la distribution ; aucun armement n’entre dans votre arsenal.</p>}
      {field.crossingV242&&<p className={styles.batchNote} data-assault-crossing="v242">Retours attendus : {field.crossingV242.requiredTeamIds.map(id=>`${world.teams.find(team=>team.id===id)?.unitId??id} ${arena.extractedIds?.includes(id)?"revenu":field.crossingV242!.musteredTeamIds.includes(id)?"regroupé":"à regrouper"}`).join(" · ")}. Une formation en réserve ne vaut pas un survivant déjà présent.</p>}
      <div className={styles.missionActions}>{map.posts.filter(post=>field.scenarioId!=="CW120-A-OR-019"||post.recoveryUsable).map(post=>{
        const saved=field.posts.find(item=>item.id===post.id)!,preview=commandWarAssaultPostV238(world,selected,post.id,rules),travel=commandWarAssaultNavigateV238(world,selected,post.nodeId,rules),operator=Object.entries(field.work).find(([,order])=>order.postId===post.id)?.[0];
        return <article key={post.id} data-completed={saved.done}><strong>{post.name}</strong>
          <span>{saved.done?"Étape réalisée":post.hp>0?`${saved.hp}/${post.hp} PV de l’ouvrage · 12 AP / tir dirigé`:`${saved.progress}/${post.work} échanges · 4 AP pour intervenir`}{post.id==="depot-core"?" · destruction compromet le mandat":post.optional?" · voie facultative":""}</span>
          {post.fire&&!saved.done&&<small>Batterie active · {post.fire.damage} dégâts avant protections · tir réel tous les {post.fire.every} échanges, si une formation est visible à portée.</small>}
          {post.requires&&!field.posts.find(item=>item.id===post.requires)?.done&&<small>Étape précédente requise : {map.posts.find(item=>item.id===post.requires)?.name}</small>}
          {post.unitIdsV240&&!saved.done&&<small>Opérateurs requis : {post.unitIdsV240.map(id=>rules.units.find(unit=>unit.id===id)?.name??id).join(", ")}. Protégez leur intervention.</small>}
          {post.manualByV240&&!saved.done&&(field.elapsedV239??0)>=(map.powerFailureAtV240??Infinity)&&!field.posts.find(item=>item.id===post.manualByV240)?.done&&<small>Alimentation coupée · rétablissez {map.posts.find(item=>item.id===post.manualByV240)?.name?.toLocaleLowerCase("fr")??"la commande de secours"} pour poursuivre.</small>}
          {operator?<><small>Intervention de {world.teams.find(team=>team.id===operator)?.unitId??operator}</small><button type="button" disabled={!active} onClick={()=>onCommand(state=>cancelWarAssaultPostV238(state,operator,rules))}>Interrompre · aucun remboursement</button></>:!saved.done&&<button type="button" disabled={!active||!preview.accepted} title={preview.message} data-assault-post={post.id}
            onClick={()=>onCommand(state=>commandWarAssaultPostV238(state,selected,post.id,rules))}>{post.id==="depot-core"?"Frapper le dépôt · risque d’explosion":post.hp>0?"Frapper l’ouvrage":"Intervenir au contact"}</button>}
          {!saved.done&&!operator&&<small>{preview.accepted?"Ordre disponible pour la formation sélectionnée.":preview.message}</small>}
          {!saved.done&&!operator&&<button type="button" disabled={!active||!travel.accepted} title={travel.message} data-assault-post-approach={post.id}
            onClick={()=>onCommand(state=>commandWarAssaultNavigateV238(state,selected,post.nodeId,rules))}>Rejoindre le poste · 4 AP</button>}
        </article>;
      })}</div>
      {field.cargoV241&&<div className={styles.missionActions} aria-label="Charges du portage">{field.cargoV241.lots.map((lot,index)=>{
        const preview=commandWarAssaultCargoV241(world,selected,lot.id,rules),travel=commandWarAssaultCargoApproachV241(world,selected,lot.id,rules);
        const carrying=lot.phase==="carried"&&lot.carrierTeamId===selected;
        return <article key={lot.id} data-assault-cargo={lot.id} data-phase={lot.phase}><strong>Lot identifié {index+1}</strong>
          <span>{lot.phase==="returned"?"Revenu au goulet":lot.phase==="lost"?"Perdu avec sa formation porteuse":lot.phase==="carried"?"Transport par "+lot.carrierTeamId:"Déposé sur le terrain"} · {lot.checkedAtElapsed===null?`contrôle ${lot.proofProgress}/2`:`contrôlé à l’échange ${lot.checkedAtElapsed}`}</span>
          {lot.phase!=="returned"&&lot.phase!=="lost"&&<><button type="button" disabled={!active||!preview.accepted} title={preview.message}
            data-assault-cargo-action={lot.id} onClick={()=>onCommand(state=>commandWarAssaultCargoV241(state,selected,lot.id,rules))}>{carrying?"Déposer ici":"Prendre la charge · 4 AP"}</button><small>{preview.message}</small></>}
          {lot.phase==="waiting"&&<button type="button" disabled={!active||!travel.accepted} title={travel.message} data-assault-cargo-approach={lot.id}
            onClick={()=>onCommand(state=>commandWarAssaultCargoApproachV241(state,selected,lot.id,rules))}>Rejoindre la charge · 4 AP</button>}
        </article>;
      })}</div>}
      {!!field.isolatedTeamIds.length&&<div className={styles.missionActions}>{field.isolatedTeamIds.map(id=>{
        const target=arena.actors.find(unit=>unit.teamId===id)!,preview=commandWarAssaultRendezvousV238(world,selected,id,rules),point=warAssaultActorPointV238(target,field.layoutId);
        return <article key={id}><strong>Groupe isolé · {rules.units.find(unit=>unit.id===target.unitId)?.name}</strong><span>{target.hp} PV · position {point.x.toFixed(1)} · hauteur {point.height.toFixed(1)}</span>
          <button type="button" disabled={!active||!preview.accepted} title={preview.message} data-assault-rendezvous={id} onClick={()=>onCommand(state=>commandWarAssaultRendezvousV238(state,selected,id,rules))}>Reprendre contact · 4 AP</button><small>{preview.message}</small></article>;
      })}</div>}
      <details><summary>Passages, pente et gabarit</summary><ul>{map.edges.map(edge=><li key={edge.id}>{edge.name} · {edge.maxPc} PC max · vitesse ×{edge.speed}{warAssaultEdgeBlockedV239(field,edge)?" · fermé":edge.blockedBy||map.instability?.edgeId===edge.id?" · ouvert":""}</li>)}</ul></details>
      {field.scenarioId==="CW120-A-OR-019"&&<p className={styles.batchNote}>Hors de ce lot, conservées pour une autre sortie : {(world.strandedFormationsV238??[]).filter(record=>record.territoryId===mission.targetId&&record.layoutId===field.layoutId&&!field.origins.some(origin=>origin.id===record.id)).map(record=>record.actor.teamId).join(", ")||"aucune formation"}.</p>}
    </section>}
    {support&&<section className={styles.support} aria-label="Soutien médical et extraction des blessés" data-testid="clan-assault-support-v237">
      <div><span className={styles.kicker}>PERSONNES ET SOUTIEN DE TERRAIN</span>
        <strong>{supportStatus??`${support.patients.filter(patient=>patient.phase!=="evacuated").length} blessé(s) à ramener · ${support.patients.filter(patient=>patient.phase==="evacuated").length} évacué(s)`}</strong>
        <p>Les blessés conservent leur identité. Les soins de combat ne ressuscitent personne ; seuls les patients ramenés peuvent être traités au camp.</p></div>
      {actor?.unitId==="W3-U18"&&<div className={styles.supportActions}>{arena.actors.filter(target=>target.side==="ally"&&target.hp>0&&target.teamId!==selected).map(target=>{
        const preview=commandWarAssaultStabilizeV237(world,selected,target.teamId!,rules);
        return <button type="button" key={target.id} disabled={!active||!preview.accepted} data-assault-stabilize={target.teamId}
          title={preview.message} onClick={()=>onCommand(state=>commandWarAssaultStabilizeV237(state,selected,target.teamId!,rules))}>
          <strong>Stabiliser {rules.units.find(item=>item.id===target.unitId)?.name??target.unitId}</strong>
          <span>{rules.units.find(item=>item.id==="W3-U18")?.upkeepRav} RAV · 2 échanges · +4 PV maximum</span>
          <small>{preview.accepted?"Restez immobiles et à couvert ; tout impact interrompt la prise en charge.":preview.message}</small>
        </button>;
      })}</div>}
      {!!support.patients.length&&<div className={styles.supportActions}>{support.patients.map(patient=>{
        const preview=commandWarAssaultRescueV237(world,selected,patient.id,rules);
        return <article key={patient.id} data-assault-patient={patient.id} data-phase={patient.phase}>
          <strong>{world.teams.find(item=>item.id===patient.teamId)?.members.find(member=>member.id===patient.memberId)?.name??patient.memberId}</strong>
          <span>{patient.memberId} · {patient.phase==="evacuated"?"Évacué, reste blessé":patient.phase==="carried"?"Transport par "+patient.carrierTeamId:`À récupérer · position ${Math.round(warAssaultPatientPositionV237(patient,arena))}`}</span>
          {patient.phase==="waiting"&&<button type="button" disabled={!active||!preview.accepted} title={preview.message}
            onClick={()=>onCommand(state=>commandWarAssaultRescueV237(state,selected,patient.id,rules))}>Rejoindre et évacuer · 4 AP</button>}
          {patient.phase==="waiting"&&actor?.unitId!=="W3-U17"&&<small>Sélectionnez une équipe d’extraction W3-U17 avec deux porteurs aptes.</small>}
        </article>;
      })}</div>}
      {support.retreatRequestedAtTick!==null&&<p role="status">Retour général engagé. Chaque formation s’extrait réellement {field?"au contact de la brèche":"à 18 ou moins"} pour 10 AP. Les équipes restées en réserve sont libérées à la clôture.</p>}
    </section>}
    {tactics && <section className={styles.terrainOrders} aria-label="Positions et ordres du terrain" data-testid="clan-assault-terrain-orders-v236">
      <div className={styles.orderStatus}><span className={styles.kicker}>MANŒUVRE DE LA FORMATION</span>
        <strong>{supportStatus??(actor ? warAssaultOrderStatusV236(actor, arena, rules, mission.tick) : "Déployez une formation pour lui attribuer une position")}</strong>
        <span>Occuper : déplacement sans tirer, puis maintien du couvert. Pousser : combat en avançant. Aucun franchissement des autres formations.</span>
      </div>
      <div className={styles.positionOrders}>{positions.map(position => {
        const integrity = tactics.covers.find(cover => cover.id === position.id)?.integrity ?? 0;
        const preview = commandWarAssaultOrderV236(world, selected, "position", rules, position.id);
        return <button type="button" key={position.id} disabled={!active || !preview.accepted}
          aria-pressed={tactics.orders[selected]?.positionId === position.id} title={preview.accepted ? "Occuper cette position : 4 AP, mouvement réel puis maintien sur place." : preview.message}
          onClick={() => onCommand(state => commandWarAssaultOrderV236(state, selected, "position", rules, position.id))}
          data-assault-position-order={position.id}>
          <strong>{position.name}</strong><span>Couvert {integrity}/{position.integrity} · 4 AP{field?` · h ${position.height??0}`:""}</span>
          <small>{!preview.accepted?preview.message:field?"Suit les passages et leur gabarit, puis tient la position.":position.kind === "passage" ? "Traversée ralentie · verrou des lanciers" : integrity ? "Absorbe jusqu’à 2 dégâts par tir lointain" : "Protection épuisée · position exposée"}</small>
        </button>;
      })}
      {(["push", "hold"] as const).map(kind => {
        const preview = commandWarAssaultOrderV236(world, selected, kind, rules);
        const pressed = kind === "push" ? !tactics.orders[selected] || tactics.orders[selected].kind === "push" : tactics.orders[selected]?.kind === "hold";
        return <button type="button" key={kind} disabled={!active || !preview.accepted} aria-pressed={!!actor && pressed}
          title={preview.accepted ? kind === "push" ? "Reprendre l’avance et tirer sur le contact le plus proche." : "Conserver la position actuelle et continuer à tirer à portée." : preview.message}
          data-assault-order={kind} onClick={() => onCommand(state => commandWarAssaultOrderV236(state, selected, kind, rules))}>
          <strong>{kind === "push" ? "Pousser" : "Tenir ici"}</strong><span>4 AP</span><small>{kind === "push" ? field?"Vers la réserve adverse":"Jusqu’au bastion" : "Tir en position"}</small>
        </button>;
      })}</div>
    </section>}
    {queue.length > 0 && <p className={styles.queue} role="status">File de renforts : {queue.map((id, index) => {
      const sourceId = world.teams.find(team => team.id === id)?.unitId;
      return `${index + 1}. ${rules.units.find(unit => unit.id === sourceId)?.name ?? sourceId}`;
    }).join(" → ")}</p>}
  </section>;
}
