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
  const positions = tactics ? warAssaultPositionsV236(mission.targetId, rules) : [];
  const skill = actor ? warAssaultSkillV236(actor.unitId) : null;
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
    actor.x <= 18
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
        const status = live ? `${live.hp} PV · ${live.assaultCloak?.active ? "Camouflée" : (arena.heldUntil?.[id] ?? 0) > mission.tick ? "Position tenue" : tactics?.orders[id]?.kind === "retreat" ? "Repli en cours" : tactics?.orders[id]?.kind === "position" || tactics?.orders[id]?.kind === "hold" ? "Ordre de position" : "Assaut"}`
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
        <span>{actor ? `${actor.hp} PV · position ${Math.round(actor.x)} / 100` : queued ? "Renfort préparé" : launched ? "Engagement terminé pour cette formation" : "Réserve de ce mandat"}</span></div>
      {!launched ? <div className={styles.reserve}>
        <button type="button" className={styles.primary} disabled={!active || !deploy.accepted}
          onClick={() => onCommand(state => deployAssaultUnitV115(state, selected, rules))} title={deploy.accepted ? "Rejoint immédiatement la ligne." : deploy.message}>
          Déployer · {cost} AP
        </button>
        {queued ? <button type="button" disabled={!active} onClick={() => onCommand(state => cancelWarAssaultDeploymentV235(state, selected, rules))}>Retirer de la file</button>
          : <button type="button" disabled={!active} onClick={() => onCommand(state => queueWarAssaultDeploymentV235(state, selected, rules))}>Préparer en file · {cost} AP à l’arrivée</button>}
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
    {tactics && <section className={styles.terrainOrders} aria-label="Positions et ordres du terrain" data-testid="clan-assault-terrain-orders-v236">
      <div className={styles.orderStatus}><span className={styles.kicker}>MANŒUVRE DE LA FORMATION</span>
        <strong>{actor ? warAssaultOrderStatusV236(actor, arena, rules, mission.tick) : "Déployez une formation pour lui attribuer une position"}</strong>
        <span>Occuper : déplacement sans tirer, puis maintien du couvert. Pousser : combat en avançant. Aucun franchissement des autres formations.</span>
      </div>
      <div className={styles.positionOrders}>{positions.map(position => {
        const integrity = tactics.covers.find(cover => cover.id === position.id)?.integrity ?? 0;
        const preview = commandWarAssaultOrderV236(world, selected, "position", rules, position.id);
        return <button type="button" key={position.id} disabled={!active || !preview.accepted}
          aria-pressed={tactics.orders[selected]?.positionId === position.id} title={preview.accepted ? "Occuper cette position : 4 AP, mouvement réel puis maintien sur place." : preview.message}
          onClick={() => onCommand(state => commandWarAssaultOrderV236(state, selected, "position", rules, position.id))}
          data-assault-position-order={position.id}>
          <strong>{position.name}</strong><span>Couvert {integrity}/{position.integrity} · 4 AP</span>
          <small>{position.kind === "passage" ? "Traversée ralentie · verrou des lanciers" : integrity ? "Absorbe jusqu’à 2 dégâts par tir lointain" : "Protection épuisée · position exposée"}</small>
        </button>;
      })}
      {(["push", "hold"] as const).map(kind => {
        const preview = commandWarAssaultOrderV236(world, selected, kind, rules);
        const pressed = kind === "push" ? !tactics.orders[selected] || tactics.orders[selected].kind === "push" : tactics.orders[selected]?.kind === "hold";
        return <button type="button" key={kind} disabled={!active || !preview.accepted} aria-pressed={!!actor && pressed}
          title={preview.accepted ? kind === "push" ? "Reprendre l’avance et tirer sur le contact le plus proche." : "Conserver la position actuelle et continuer à tirer à portée." : preview.message}
          data-assault-order={kind} onClick={() => onCommand(state => commandWarAssaultOrderV236(state, selected, kind, rules))}>
          <strong>{kind === "push" ? "Pousser" : "Tenir ici"}</strong><span>4 AP</span><small>{kind === "push" ? "Jusqu’au bastion" : "Tir en position"}</small>
        </button>;
      })}</div>
    </section>}
    {queue.length > 0 && <p className={styles.queue} role="status">File de renforts : {queue.map((id, index) => {
      const sourceId = world.teams.find(team => team.id === id)?.unitId;
      return `${index + 1}. ${rules.units.find(unit => unit.id === sourceId)?.name ?? sourceId}`;
    }).join(" → ")}</p>}
  </section>;
}
