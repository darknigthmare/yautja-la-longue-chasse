"use client";

import { useEffect, useRef } from "react";
import {
  warRtsMissionActionsV238, warRtsMissionObjectivesV238, warRtsMissionTargetsV238, warRtsMissionContractV238, warRtsMissionCanRetreatV238,
  type WarRtsStateV238, type WarRtsCommandV238,
} from "./systems/clanWarRtsExtendedMissionsV238";
import styles from "./ClanWarRtsMissionPanelV238.module.css";

interface Props {
  state: WarRtsStateV238; selected: string[]; targetId: string | null; blocked: boolean; feedback: string;
  onCommand: (command: WarRtsCommandV238) => boolean;
  onFocus: (point: { x: number; y: number }) => void;
  onSelect: (ids: string[]) => void;
  onClose: () => void;
}
const targetKinds = { object: "CHARGE", device: "DISPOSITIF", extraction: "RETOUR", unit: "PERSONNE", route: "PASSAGE", hazard: "DANGER", transport: "TRANSPORT" };
const transportPhases = { approaching: "En approche", holding: "En attente des signaux", arrived: "Arrivé", missed: "Approche manquée" };

export default function ClanWarRtsMissionPanelV238({ state, selected, targetId, blocked, feedback, onCommand, onFocus, onSelect, onClose }: Props) {
  const content = useRef<HTMLDivElement>(null);
  const contract = warRtsMissionContractV238(state);
  const live = state.units.filter(unit => selected.includes(unit.id) && unit.side === "ally" && unit.status === "active" && unit.hp > 0);
  const ids = live.map(unit => unit.id);
  const targets = warRtsMissionTargetsV238(state).filter(target => target.known);
  const objectives = warRtsMissionObjectivesV238(state);
  const actions = warRtsMissionActionsV238(state, ids);
  const activePeople = state.units.filter(unit => unit.side === "ally" && unit.status === "active" && unit.hp > 0);
  const canCloseRetreat = warRtsMissionCanRetreatV238(state);
  const knownIds = new Set(targets.map(target => target.id));
  useEffect(() => {
    if (!targetId) return;
    const target = [...(content.current?.querySelectorAll<HTMLElement>("[data-mission-target]") ?? [])].find(item => item.dataset.missionTarget === targetId);
    target?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [targetId]);
  return <aside className={styles.panel} aria-label="Objets, opérateurs et extraction du mandat">
    <header><div><span>{state.mission.id} · ORDRES DE MISSION</span><h2>Conduire le mandat</h2></div><button type="button" onClick={onClose} aria-label="Fermer les ordres de mission">×</button></header>
    <div ref={content} className={styles.content}>
      <p className={styles.feedback} role="status" aria-live="polite">{feedback}</p>
      <section className={styles.selection}><h3>{live.length} combattant{live.length > 1 ? "s" : ""} sélectionné{live.length > 1 ? "s" : ""}</h3>
        <p>Choisissez les opérateurs, puis affectez-les à une action. Ils rejoignent le lieu avant de travailler.</p>
        {live.length > 0 && <div className={styles.people}>{live.map(unit => <button key={unit.id} type="button" onClick={() => { onSelect([unit.id]); onFocus(unit); }} title={unit.id}>{unit.name} · {unit.id.split("-").at(-1)}</button>)}</div>}
      </section>
      {contract.weather.kind !== "none" && <section className={styles.weather} data-active={contract.weather.phase === "active"} aria-label="Conditions de visibilité">
        <b>{contract.weather.kind === "wind" ? "Rafales" : "Vapeur"} · {contract.weather.phase === "active" ? "en cours" : contract.weather.phase === "warning" ? "approche" : "accalmie"}</b>
        <span>Changement dans {Math.ceil(contract.weather.remaining)} s{contract.weather.visionLimit !== null && contract.weather.phase === "active" ? " · visibilité réduite pour les deux camps" : ""}</span>
      </section>}
      {contract.hazards.some(hazard => knownIds.has(hazard.id)) && <section className={styles.hazards} aria-label="Évolution du terrain"><h3>Évolution du terrain</h3>{contract.hazards.filter(hazard => knownIds.has(hazard.id)).map(hazard => <article key={hazard.id} data-phase={hazard.phase}>
        <div><b>{hazard.label}</b><span>{hazard.phase === "collapsed" ? "Accès fermé par les débris" : hazard.phase === "warning" ? `Effondrement dans ${Math.max(0, Math.ceil(hazard.collapseAt - state.time))} s` : "Zone encore praticable"}</span></div>
        <button type="button" onClick={() => onFocus({ x: hazard.x + hazard.width / 2, y: hazard.y + hazard.height / 2 })}>Localiser</button>
      </article>)}</section>}
      {contract.routes.some(route => knownIds.has(route.id)) && <section className={styles.routes}><h3>Franchissements</h3>{contract.routes.filter(route => knownIds.has(route.id)).map(route => <article key={route.id}>
        <div><b>{route.label}</b><span>{route.kind === "bridge" ? "Passage léger" : "Gué large"} · {route.capacity} personne{route.capacity > 1 ? "s" : ""} au maximum en passage</span><small>{route.crossedUnitIds.length} traversée{route.crossedUnitIds.length > 1 ? "s" : ""} enregistrée{route.crossedUnitIds.length > 1 ? "s" : ""}</small></div>
        <button type="button" onClick={() => onFocus(route.entry)}>Voir l’entrée</button>
      </article>)}</section>}
      {contract.transports.length > 0 && <section className={styles.transports}><h3>Transports en approche</h3>{contract.transports.filter(transport => knownIds.has(transport.id)).map(transport => <article key={transport.id} data-phase={transport.phase}>
        <div><b>{transport.label}</b><span>{transportPhases[transport.phase]}</span>{transport.phase !== "arrived" && transport.phase !== "missed" && <small>Fenêtre restante : {Math.max(0, Math.ceil(transport.deadline - state.time))} s</small>}</div><button type="button" onClick={() => onFocus(transport)}>Localiser</button>
      </article>)}</section>}
      {contract.groups.length > 0 && <section className={styles.groups}><h3>Groupes et sorties</h3>{contract.groups.map(group => <article key={group.id}>
        <h4>{group.label}</h4><p>{group.extractedUnitIds.length} revenus · {group.lostUnitIds.length} perdus{state.mission.id === "W3-RTS12" ? ` · ${group.leftBankUnitIds.length} sur la rive de départ · ${group.rightBankUnitIds.length} sur la rive d’arrivée · ${group.crossingUnitIds.length} en traversée` : ` · ${Math.max(0, group.unitIds.length - group.extractedUnitIds.length - group.lostUnitIds.length)} encore sur le terrain`}</p>
        <div><button type="button" onClick={() => onSelect(group.unitIds)}>Sélectionner le groupe</button><button type="button" onClick={() => onFocus(group.exit)}>Voir sa sortie</button></div>
      </article>)}</section>}
      <section><h3>Conditions du retour</h3><ol className={styles.objectives}>{objectives.map(objective => <li key={objective.id} data-completed={objective.completed}>
        <span className={styles.check} aria-hidden="true">{objective.completed ? "✓" : "○"}</span><div><b>{objective.title}</b><p>{objective.status}</p>
          {!objective.completed && objective.progress > 0 && <progress aria-label={objective.title} value={objective.progress} max={Math.max(1, objective.required)}/>}
        </div></li>)}</ol></section>
      {targets.length > 0 && <section><h3>Terrain et personnes</h3><div className={styles.targets}>{targets.map(target => {
        const options = actions.filter(action => action.targetId === target.id);
        const carrier = target.carrierId ? state.units.find(unit => unit.id === target.carrierId) : null;
        const object = contract.objects.find(item => item.id === target.id);
        return <article key={target.id} data-mission-target={target.id} data-selected={targetId === target.id}>
          <div className={styles.targetHeading}><div><span>{targetKinds[target.kind]}</span><h4>{target.label}</h4></div><button type="button" onClick={() => onFocus(target)} aria-label={`Localiser ${target.label}`}>Localiser</button></div>
          <p className={styles.status}>{target.status}</p>
          {typeof target.progress === "number" && typeof target.required === "number" && target.required > 0 && <progress aria-label={`Progression de ${target.label}`} value={target.progress} max={target.required}/>}
          {carrier?.side === "ally" && carrier.status === "active" && <button className={styles.carrier} type="button" onClick={() => { onSelect([carrier.id]); onFocus(carrier); }}>Sélectionner le porteur · {carrier.name}</button>}
          {options.length > 0 && <div className={styles.actions}>{options.map(action => <div key={action.id}><button type="button" disabled={blocked || !action.enabled} onClick={() => onCommand({ kind: "mission-action", actionId: action.id, unitIds: ids })}>
            <b>{action.label}</b><span>{action.requiredSeconds > 0 ? `${action.requiredSeconds} s sur place` : "Action sur place"}{action.costRav > 0 ? ` · ${action.costRav} RAV` : ""}</span>
          </button>{action.reason && <small data-refused={!action.enabled}>{action.reason}</small>}</div>)}</div>}
          {object?.status === "carried" && carrier?.side === "ally" && <button type="button" className={styles.drop} disabled={blocked || !ids.includes(carrier.id)} onClick={() => onCommand({ kind: "mission-drop", objectId: object.id })}>Déposer la charge ici</button>}
        </article>;
      })}</div></section>}
      {contract.mode === "physical" && <section className={styles.extraction}><h3>Évacuation par détachement</h3><p>Les personnes sélectionnées rejoignent la sortie. Leur arrivée est enregistrée individuellement avec les charges effectivement ramenées.</p>
        <button type="button" disabled={blocked || !ids.length} onClick={() => onCommand({ kind: "mission-evacuate", unitIds: ids })}>Évacuer la sélection · {ids.length} personne{ids.length > 1 ? "s" : ""}</button>
        <div className={styles.manifest}><span><b>{contract.extraction.extractedUnitIds.length}</b> revenus</span><span><b>{contract.extraction.requestedUnitIds.filter(id => !contract.extraction.extractedUnitIds.includes(id)).length}</b> en retour</span><span><b>{contract.extraction.lostUnitIds.length}</b> perdus</span></div>
        <div className={styles.retreat}><p>Vous pouvez clore le repli dès qu’une personne a atteint la sortie. Les autres personnes et leurs charges restent inscrites comme laissées sur le terrain.</p>
          <button type="button" disabled={blocked || !canCloseRetreat} onClick={() => onCommand({ kind: "retreat" })}>Clore le repli · {activePeople.length} encore sur le terrain</button>
        </div>
      </section>}
      {contract.mode !== "physical" && <section><button type="button" disabled={blocked || !ids.length} onClick={() => onCommand({ kind: "interact", unitIds: ids })}>Affecter la sélection à l’objectif</button></section>}
      <details className={styles.journal}><summary>Journal du mandat</summary><ol>{state.log.slice(-8).map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ol></details>
    </div>
  </aside>;
}
