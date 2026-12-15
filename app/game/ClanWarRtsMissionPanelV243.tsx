"use client";

import { useEffect, useRef } from "react";
import {
  warRtsMissionActionsV244, warRtsMissionObjectivesV244, warRtsMissionTargetsV244, warRtsMissionContractV244, warRtsMissionCanRetreatV244,
  warRtsUnitLevelV243, warRtsUnitStateV243,
  type WarRtsStateV244, type WarRtsCommandV243, type WarRtsLevelIdV239,
} from "./systems/clanWarRtsFieldMissionsV244";
import { WAR_RTS_CARGO_BALANCE_V240 } from "./systems/clanWarRtsCargoMissionsV240";
import styles from "./ClanWarRtsMissionPanelV239.module.css";
import cargoStyles from "./ClanWarRtsMissionPanelV240.module.css";
import beaconStyles from "./ClanWarRtsMissionPanelV241.module.css";
import ClanWarRtsPassagePanelV242 from "./ClanWarRtsPassagePanelV242";
import ClanWarRtsIcePanelV243 from "./ClanWarRtsIcePanelV243";

interface Props {
  state: WarRtsStateV244; selected: string[]; targetId: string | null; blocked: boolean; feedback: string;
  onCommand: (command: WarRtsCommandV243) => boolean;
  activeLevel: WarRtsLevelIdV239;
  onLevel: (level: WarRtsLevelIdV239) => void;
  onFocus: (point: { x: number; y: number; level?: number; id?: string }) => void;
  onSelect: (ids: string[]) => void;
  onClose: () => void;
}
const targetKinds = { object: "CHARGE", device: "DISPOSITIF", extraction: "RETOUR", unit: "PERSONNE", route: "PASSAGE", hazard: "DANGER", transport: "TRANSPORT", connection: "LIAISON" };
const transportPhases = { approaching: "En approche", holding: "En attente des signaux", arrived: "Arrivé", missed: "Approche manquée" };
const boardingPhases = { moored: "À l’accostage", sailing: "En navigation", destroyed: "Transport perdu" };
const personStates = { available: "Sur le terrain", boarded: "À bord", transiting: "En franchissement", isolated: "À secourir", down: "Hors de combat", evacuated: "Revenu" };

export default function ClanWarRtsMissionPanelV243({ state, selected, targetId, blocked, feedback, activeLevel, onLevel, onCommand, onFocus, onSelect, onClose }: Props) {
  const content = useRef<HTMLDivElement>(null);
  const contract = warRtsMissionContractV244(state);
  const live = state.units.filter(unit => selected.includes(unit.id) && unit.side === "ally" && unit.status === "active" && unit.hp > 0);
  const ids = live.map(unit => unit.id);
  const targets = warRtsMissionTargetsV244(state).filter(target => target.known);
  const objectives = warRtsMissionObjectivesV244(state);
  const actions = warRtsMissionActionsV244(state, ids);
  const priorities = state.missionV244?.choice === null ? actions : [];
  const iceChoices = contract.ice ? actions.filter(action => action.id.endsWith("-choose-people") || action.id.endsWith("-choose-cargo")) : [];
  const activePeople = state.units.filter(unit => unit.side === "ally" && unit.status === "active" && unit.hp > 0);
  const canCloseRetreat = warRtsMissionCanRetreatV244(state);
  const knownIds = new Set(targets.map(target => target.id));
  const levelName = (level: WarRtsLevelIdV239) => contract.levels.find(item => item.id === level)?.label ?? "Sol";
  const boat = contract.boarding;
  const cargo = contract.cargo;
  const beacon = contract.beacon;
  const cargoStatus = { ground: "Sur le ponton", carried: "En déplacement", delivered: "À bord", extracted: "Ramené", lost: "Perdu", destroyed: "Détruit" };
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
        {live.length > 0 && <div className={styles.people}>{live.map(unit => <button key={unit.id} type="button" onClick={() => { onSelect([unit.id]); onFocus(unit); }} title={`${personStates[warRtsUnitStateV243(state, unit)]} · ${levelName(warRtsUnitLevelV243(state, unit))}`}>{unit.name} · {unit.id.split("-").at(-1)}{warRtsUnitStateV243(state, unit) !== "available" && <small>{personStates[warRtsUnitStateV243(state, unit)]}</small>}</button>)}</div>}
      </section>
      {state.missionV244 && <section aria-label="Priorité et postes du mandat">
        <h3>{state.missionV244.choice === null ? "Annoncer la priorité" : targets.find(t => t.kind === "extraction")?.label}</h3>
        <p>{contract.report.summary}</p>
        <div className={styles.actions}>{priorities.map(choice => <button key={choice.id} type="button" disabled={blocked || !choice.enabled}
          onClick={() => onCommand({ kind: "mission-action", actionId: choice.id, unitIds: [] })}>{choice.label}</button>)}</div>
        <h4>Opérateurs sur le terrain</h4>
        <div className={styles.people}>{activePeople.map(u => {
          const order = contract.orders.find(o => o.unitIds.includes(u.id));
          const load = contract.objects.find(o => o.carrierId === u.id);
          const assignment = order && targets.find(t => t.id === order.targetId)?.label;
          return <button key={u.id} type="button" aria-pressed={ids.includes(u.id)} onClick={() => { onSelect([u.id]); onFocus(u); }}>
            {u.unitId.slice(3)} · {u.name} · {u.id.split("-").at(-1)}
            <small>{assignment || load?.label || (contract.extraction.requestedUnitIds.includes(u.id) ? "En retour" : "Disponible")}</small>
          </button>;
        })}</div>
      </section>}
      {contract.ford && <ClanWarRtsPassagePanelV242 ford={contract.ford} time={state.time} onFocus={onFocus}/>}
      {contract.ice && <ClanWarRtsIcePanelV243 ice={contract.ice} time={state.time} choices={iceChoices} blocked={blocked} onChoose={actionId => { onCommand({ kind: "mission-action", actionId, unitIds: ids }); }} onFocus={onFocus}/>}
      {beacon && <section className={beaconStyles.beacon} aria-label="Faux phare et retour" data-signal={beacon.signal}>
        <div className={beaconStyles.heading}><h3>Le faux feu de l’île</h3><span>{beacon.signal === "false" ? "Signal trompeur actif" : "Faux signal éteint"}</span></div>
        <p>{beacon.observed ? "L’optique est reconnue. Vous pouvez intervenir sur la console pour préserver la tour ou neutraliser la lentille à portée de tir." : "Un observateur doit rejoindre le piton ouest et examiner le faux feu avant l’intervention."}</p>
        <dl className={beaconStyles.readings}>
          <div><dt>Tour</dt><dd>{{ available: "Disponible", damaged: "Endommagée", disputed: "Disputée", abandoned: "Abandonnée" }[beacon.towerState]}</dd></div>
          <div><dt>Repère de retour</dt><dd>{beacon.returnBeacon.phase === "ready" ? "Allumé sur la plage" : "À rallumer sur place"}</dd></div>
          <div><dt>Optique</dt><dd>{beacon.lens ? { mounted: "Montée dans le phare", ground: "Déposée sur le terrain", carried: "Transport en cours", escaped: "Emportée par les gardes", recovered: "Ramenée", destroyed: "Détruite" }[beacon.lens.placement] : "Hors de vue"}</dd></div>
        </dl>
        <div className={beaconStyles.actions}><button type="button" onClick={() => onFocus(beacon.tower)}>Voir la tour</button><button type="button" onClick={() => onFocus(beacon.returnBeacon)}>Voir la plage</button></div>
        {beacon.ammunition.visible ? <p className={beaconStyles.ammunition}>Réserve observée : <strong>{beacon.ammunition.cache}</strong> projectile{beacon.ammunition.cache === 1 ? "" : "s"} en dépôt ; {beacon.ammunition.spent} tir{beacon.ammunition.spent === 1 ? "" : "s"} consommé{beacon.ammunition.spent === 1 ? "" : "s"}. Les gardes doivent rejoindre leur réserve pour recharger.</p> : <p className={beaconStyles.ammunition}>La réserve des gardes n’est pas actuellement visible. Ses quantités restent inconnues.</p>}
        {beacon.retreat !== "holding" && <p className={beaconStyles.warning} role="status">{beacon.retreat === "packing" ? "Un garde prépare le déplacement de la lentille." : beacon.retreat === "withdrawing" ? "La lentille est emportée vers la sortie adverse." : "Le groupe observé a quitté le site avec la lentille."}</p>}
      </section>}
      {contract.levels.length > 1 && <section className={styles.levels} aria-label="Niveaux du terrain"><h3>Niveaux du terrain</h3>
        <p>Choisissez le plan à observer. Les changements de hauteur passent par les liaisons et leurs opérateurs.</p>
        <div className={styles.levelChoices}>{contract.levels.map(plane => {
          const people = activePeople.filter(unit => warRtsUnitLevelV243(state, unit) === plane.id && warRtsUnitStateV243(state, unit) !== "boarded");
          return <button key={plane.id} type="button" aria-pressed={plane.id === activeLevel} onClick={() => onLevel(plane.id)}><b>{plane.label}</b><span>{people.length} personne{people.length > 1 ? "s" : ""}</span></button>;
        })}</div>
        {contract.connections.filter(connection => knownIds.has(connection.id)).map(connection => <article key={connection.id} className={styles.connection} data-phase={connection.phase}>
          <div><b>{connection.label}</b><span>{connection.phase === "cut" ? "Liaison rompue" : connection.phase === "secured" ? "Accès assuré" : "Ancrage à vérifier"} · {connection.occupiedUnitIds.length}/{connection.capacity} en passage</span><small>{levelName(connection.from.level)} / {levelName(connection.to.level)}</small></div>
          <div className={styles.connectionFocus}><button type="button" onClick={() => onFocus(connection.from)}>Voir {levelName(connection.from.level)}</button><button type="button" onClick={() => onFocus(connection.to)}>Voir {levelName(connection.to.level)}</button></div>
        </article>)}
        {contract.transits.length > 0 && <p role="status">{contract.transits.length} personne{contract.transits.length > 1 ? "s" : ""} en cours de franchissement.</p>}
      </section>}
      {contract.tide && <section className={styles.tide} data-phase={contract.tide.phase} aria-label={cargo ? "Marée et chargement" : "Marée et cavité littorale"}><h3>{contract.tide.phase === "high" ? cargo ? "Chargement suspendu par la marée" : "Cavité submergée" : contract.tide.phase === "warning" ? "L’eau monte" : "Marée basse"}</h3><p>{cargo ? contract.tide.phase === "high" ? "Le treuil attend la baisse des eaux. Les lots déjà déplacés gardent leur position." : "La fenêtre de chargement est ouverte. Gardez les opérateurs et le transport en place." : contract.tide.phase === "high" ? "Le passage littoral est fermé." : "Les nageurs admissibles peuvent emprunter la cavité."} Changement dans {Math.max(0, Math.ceil(contract.tide.remaining))} s.</p><button type="button" onClick={() => onFocus(cargo ? cargo.winch : { x: contract.tide!.cave.x + contract.tide!.cave.width / 2, y: contract.tide!.cave.y + contract.tide!.cave.height / 2, level: 0 })}>{cargo ? "Voir le treuil" : "Voir la cavité"}</button></section>}
      {cargo && <section className={cargoStyles.cargo} aria-label="Manifeste des charges du ponton">
        <div className={cargoStyles.heading}><h3>Matériel du ponton</h3><span>{cargo.lots.filter(lot => lot.recovered).length}/{cargo.lots.length} ramenés</span></div>
        <p>{cargo.loadingStopped ? "Le chargement est arrêté. Les lots restants restent enregistrés sur le site ; ramenez les personnes encore présentes." : "Affectez les artisans au treuil, les porteurs à l’alignement et une garde à la voie haute. Chaque lot occupe des places à bord."}</p>
        <div className={cargoStyles.station} data-active={cargo.winch.phase === "ready"}>
          <div><b>{cargo.winch.label}</b><span>{cargo.winch.phase === "ready" ? "Installé" : `${Math.floor(cargo.winch.progress)}/${cargo.winch.required} s d’installation`}</span></div>
          <button type="button" onClick={() => onFocus(cargo.winch)}>Localiser</button>
        </div>
        <div className={cargoStyles.station} data-active={cargo.highRoute.active}>
          <div><b>Garde de la voie haute</b><span>{cargo.highRoute.operatorIds.length}/{WAR_RTS_CARGO_BALANCE_V240.guardCount} personnes · {cargo.highRoute.active ? "accès tenu" : "accès à sécuriser"}</span></div>
          <button type="button" onClick={() => onFocus(cargo.highRoute)}>Voir la voie</button>
        </div>
        <ol className={cargoStyles.lots}>{cargo.lots.map(lot => <li key={lot.id} data-status={lot.status}>
          <div className={cargoStyles.heading}><b>{lot.label}</b><span>{cargoStatus[lot.status]}</span></div>
          <p>{lot.load} places · {lot.aligned ? "alignement terminé" : `alignement ${Math.floor(lot.alignment)}/${WAR_RTS_CARGO_BALANCE_V240.alignSeconds} s`}</p>
          {lot.status === "ground" && <><progress value={lot.hauled} max={WAR_RTS_CARGO_BALANCE_V240.haulSeconds} aria-label={`Traction de ${lot.label}`}/><span className={cargoStyles.detail}>Traction {Math.floor(lot.hauled)}/{WAR_RTS_CARGO_BALANCE_V240.haulSeconds} s</span></>}
          <button type="button" onClick={() => onFocus(lot)}>Localiser le lot</button>
        </li>)}</ol>
        {cargo.enemyBoat && <p className={cargoStyles.threat} role="status">Transport rival observé · {cargo.enemyBoat.phase === "destroyed" ? "coque neutralisée" : cargo.enemyBoat.phase === "sailing" ? "en approche" : "à l’accostage"}. Les occupants ne sont comptés sur le terrain qu’après leur débarquement.</p>}
      </section>}
      {contract.prey && <section className={styles.tide} aria-label="Traversée de la proie"><h3>Proie attirée par le bruit</h3><p>{contract.prey.phase === "warning" ? `Traversée annoncée dans ${Math.ceil(contract.prey.remaining)} s. Les détachements au sol peuvent s'écarter ou rejoindre les passerelles.` : "La proie traverse le sous-bois. Les personnes sur son passage risquent d’être heurtées."}</p><button type="button" onClick={() => onFocus({ ...contract.prey!, level: 0 })}>Voir la traversée</button></section>}
      {boat && <section className={styles.boarding} aria-label="Transport et passagers"><div className={styles.boatHeading}><h3>{boat.label}</h3><button type="button" onClick={() => onFocus({ ...boat, level: 0 })}>Localiser</button></div><p>{boardingPhases[boat.phase]}{boat.destinationId ? ` · destination : ${boat.berths.find(berth => berth.id === boat.destinationId)?.label ?? "accostage"}` : boat.berthId ? ` · ${boat.berths.find(berth => berth.id === boat.berthId)?.label ?? "accostage"}` : ""}</p>
        <div className={styles.boatStats}><span><b>{boat.passengerIds.length}</b> personnes à bord</span><span><b>{boat.load}/{boat.capacity}</b> charge embarquée</span><span><b>{Math.ceil(boat.integrity)}/{boat.maxIntegrity}</b> intégrité</span></div>
        <progress value={Math.max(0, boat.integrity)} max={boat.maxIntegrity} aria-label="Intégrité du transport"/>
        {boat.passengerIds.length > 0 && <><p>{boat.passengerIds.map(id => { const unit = state.units.find(person => person.id === id); return unit ? `${unit.name} · ${id.split("-").at(-1)}` : "Personne enregistrée"; }).join(" ; ")}</p><button type="button" onClick={() => onSelect(boat.passengerIds)}>Sélectionner les passagers</button></>}
        <p>{cargo ? `Retour confirmé : ${contract.extraction.extractedUnitIds.length}/${contract.extraction.nominatedUnitIds.length} personnes.` : `Groupe prévu : ${boat.landedUnitIds.length}/${boat.plannedUnitIds.length} personnes débarquées.`}</p>
        <div className={styles.berths}>{boat.berths.map(berth => <button key={berth.id} type="button" onClick={() => onFocus({ ...berth.land, level: 0 })}>{berth.label}</button>)}</div>
      </section>}
      {contract.weather.kind !== "none" && <section className={styles.weather} data-active={contract.weather.phase === "active"} aria-label="Conditions de visibilité">
        <b>{contract.weather.kind === "wind" ? "Rafales" : "Vapeur"} · {contract.weather.phase === "active" ? "en cours" : contract.weather.phase === "warning" ? "approche" : "accalmie"}</b>
        <span>Changement dans {Math.ceil(contract.weather.remaining)} s{contract.weather.visionLimit !== null && contract.weather.phase === "active" ? " · visibilité réduite pour les deux camps" : ""}{beacon && contract.weather.phase === "active" ? " · les visées longues sont interrompues dans les deux camps" : ""}</span>
      </section>}
      {contract.hazards.some(hazard => knownIds.has(hazard.id)) && <section className={styles.hazards} aria-label="Évolution du terrain"><h3>Évolution du terrain</h3>{contract.hazards.filter(hazard => knownIds.has(hazard.id)).map(hazard => <article key={hazard.id} data-phase={hazard.phase}>
        <div><b>{hazard.label}</b><span>{hazard.phase === "collapsed" ? "Accès fermé par les débris" : hazard.phase === "warning" ? `Effondrement dans ${Math.max(0, Math.ceil(hazard.collapseAt - state.time))} s` : "Zone encore praticable"}</span></div>
        <button type="button" onClick={() => onFocus({ x: hazard.x + hazard.width / 2, y: hazard.y + hazard.height / 2 })}>Localiser</button>
      </article>)}</section>}
      {contract.routes.some(route => knownIds.has(route.id)) && <section className={styles.routes}><h3>Franchissements</h3>{contract.routes.filter(route => knownIds.has(route.id)).map(route => <article key={route.id}>
        <div><b>{route.label}</b><span>{contract.ice ? route.kind === "bridge" ? "Corniche" : "Moraine" : route.kind === "bridge" ? "Passage léger" : "Gué large"} · {route.capacity} personne{route.capacity > 1 ? "s" : ""} au maximum en passage</span>{!contract.ice && <small>{route.crossedUnitIds.length} traversée{route.crossedUnitIds.length > 1 ? "s" : ""} enregistrée{route.crossedUnitIds.length > 1 ? "s" : ""}</small>}</div>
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
        const options = priorities.length ? [] : actions.filter(action => action.targetId === target.id && !iceChoices.some(choice => choice.id === action.id));
        const carrier = target.carrierId ? state.units.find(unit => unit.id === target.carrierId) : null;
        const object = contract.objects.find(item => item.id === target.id);
        const icePatient = contract.ice?.survivorVisible && contract.ice.survivor?.id === target.id ? contract.ice.survivor : null;
        const iceSled = contract.ice?.sledVisible && contract.ice.sled?.id === target.id ? contract.ice.sled : null;
        return <article key={target.id} data-mission-target={target.id} data-selected={targetId === target.id}>
          <div className={styles.targetHeading}><div><span>{targetKinds[target.kind]}</span><h4>{target.label}</h4></div><button type="button" onClick={() => onFocus(target)} aria-label={`Localiser ${target.label}`}>Localiser</button></div>
          <p className={styles.status}>{target.status}</p>
          {typeof target.progress === "number" && typeof target.required === "number" && target.required > 0 && <progress aria-label={`Progression de ${target.label}`} value={target.progress} max={target.required}/>}
          {carrier?.side === "ally" && carrier.status === "active" && <button className={styles.carrier} type="button" onClick={() => { onSelect([carrier.id]); onFocus(carrier); }}>Sélectionner le porteur · {carrier.name}</button>}
          {options.length > 0 && <div className={styles.actions}>{options.map(action => <div key={action.id}><button type="button" disabled={blocked || !action.enabled} onClick={() => onCommand({ kind: "mission-action", actionId: action.id, unitIds: ids })}>
            <b>{action.label}</b><span>{action.requiredSeconds > 0 ? `${action.requiredSeconds} s sur place` : "Action sur place"}{action.costRav > 0 ? ` · ${action.costRav} RAV` : ""}</span>
          </button>{action.reason && <small data-refused={!action.enabled}>{action.reason}</small>}</div>)}</div>}
          {object?.status === "carried" && carrier?.side === "ally" && !iceSled && <button type="button" className={styles.drop} disabled={blocked || !ids.includes(carrier.id)} onClick={() => onCommand({ kind: "mission-drop", objectId: object.id })}>{target.kind === "unit" ? "Déposer la personne ici" : "Déposer la charge ici"}</button>}
          {icePatient?.phase === "carried" && carrier?.side === "ally" && <button type="button" className={styles.drop} disabled={blocked || !ids.includes(carrier.id)} onClick={() => onCommand({ kind: "mission-drop", objectId: icePatient.id })}>Déposer le blessé ici</button>}
          {iceSled?.phase === "hauling" && <div className={styles.actions}><button type="button" onClick={() => { onSelect(iceSled.operatorIds); onFocus(iceSled); }}>Sélectionner les deux porteurs</button><button type="button" disabled={blocked || !iceSled.operatorIds.some(id => ids.includes(id))} onClick={() => onCommand({ kind: "mission-drop", objectId: iceSled.id })}>Arrêter la traction et laisser la charge ici</button></div>}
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
