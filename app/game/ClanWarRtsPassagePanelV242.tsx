"use client";

import type { WarRtsPassagePresentationV242 } from "./systems/clanWarRtsPassageMissionsV242";
import styles from "./ClanWarRtsMissionPanelV242.module.css";

interface Props {
  ford: WarRtsPassagePresentationV242;
  time: number;
  onFocus: (point: { x: number; y: number; level?: number; id?: string }) => void;
}
const secondsSince = (time: number, observedAt: number) => Math.max(0, Math.floor(time - observedAt));
const moment = (time: number) => `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(Math.floor(time % 60)).padStart(2, "0")}`;
const trapStatus = {
  "on-path": "Ferme encore le trajet humain", folded: "Replié au sol", carried: "Porté, mains occupées",
  armed: "Installé hors du chemin", spent: "Charge consommée", returned: "Ramené au retour",
};
const waitingReason = { departure: "Prépare son départ", trap: "Attend devant le piège", obstruction: "Attend un passage libre", danger: "S’arrête devant le danger observé" };

export default function ClanWarRtsPassagePanelV242({ ford, time, onFocus }: Props) {
  const view = ford.observation;
  const focus = (point: { x: number; y: number; id?: string }) => onFocus({ ...point, level: 0 });
  return <section className={styles.ford} aria-label="Pistes et traversée">
    <div className={styles.heading}><h3>Pistes et traversée</h3><span className={styles.reading} data-current={view.current}>{view.current ? "Gué observé" : view.observedAt === null ? "Vue à établir" : "Observation ancienne"}</span></div>
    <p className={styles.mandate}>{ford.mandate}</p>
    <div className={styles.observed}>
      <p>{view.current ? <><strong>{view.crossingCount ?? 0}</strong> voyageur{view.crossingCount === 1 ? "" : "s"} vu{view.crossingCount === 1 ? "" : "s"} actuellement dans le gué.</> : view.observedAt === null ? "Un pisteur ou un guetteur doit rejoindre l’observatoire pour suivre la traversée." : <>Dernier relevé à <strong>{moment(view.observedAt)}</strong>, il y a {secondsSince(time, view.observedAt)} s. La présence actuelle dans le gué reste à vérifier.</>}</p>
      <p>{ford.witnessedCrossings.length}/2 traversée{ford.witnessedCrossings.length === 1 ? "" : "s"} constatée{ford.witnessedCrossings.length === 1 ? "" : "s"} au-delà de la rive.</p>
      <button type="button" onClick={() => focus(view)}>Voir l’observatoire</button>
    </div>
    <ul className={styles.traces} aria-label="Indices lus sur le terrain">{ford.traces.filter(trace => trace.known).map(trace => <li key={trace.id}>
      <strong>{trace.label}</strong>
      <p>{trace.identified ? trace.trackKind === "human" ? "Un passage humain est établi. Cette empreinte ne donne pas une position actuelle." : "La piste de proie est distincte du chemin des voyageurs." : "Un pisteur doit examiner ces empreintes sur place."}</p>
      {!trace.identified && trace.progress > 0 && <progress aria-label={`Lecture de ${trace.label}`} value={trace.progress} max={trace.required}/>}
      <button type="button" onClick={() => focus(trace)}>Voir l’indice</button>
    </li>)}</ul>
    <dl className={styles.facts}>
      <div><dt>Piège{!ford.trapVisible && ford.trap && <><br/>Dernier constat</>}</dt><dd>{ford.trap ? <>{trapStatus[ford.trap.placement]}{!ford.trapVisible && ford.trapObservedAt !== null && <> · {moment(ford.trapObservedAt)}<br/>État actuel à vérifier.</>}</> : "À reconnaître"}</dd></div>
      <div><dt>Ligne choisie</dt><dd>{ford.defense.choice === "bank" ? "Berge, près du pont" : ford.defense.choice === "rocks" ? "Dalles rocheuses" : "À affecter"}</dd></div>
      <div><dt>Garde en place</dt><dd>{ford.defense.occupiedUnitIds.length} combattant{ford.defense.occupiedUnitIds.length === 1 ? "" : "s"} aux mains libres</dd></div>
      <div><dt>Passage</dt><dd>{ford.defense.securedAt !== null ? `Mandat accompli à ${moment(ford.defense.securedAt)}` : `${Math.floor(ford.defense.progress)}/${ford.defense.required} s de garde, traversées à constater`}</dd></div>
    </dl>
    {ford.defense.choice && <button type="button" onClick={() => focus(ford.defense)}>Voir la ligne de garde</button>}
    <h4>Voyageurs et derniers contacts</h4>
    {ford.travelers.length + ford.lastSeen.length === 0 ? <p className={styles.mandate}>Aucun voyageur observé. Ils suivent leur propre route.</p> : <ul className={styles.travelers}>
      {ford.travelers.map(person => <li key={person.id} data-visible="true"><strong>{person.label} · en vue</strong><p>{person.phase === "arrived" ? "A rejoint sa sortie ; arrivée observée." : person.moving ? "Progresse sur sa route." : person.waitingReason ? waitingReason[person.waitingReason] : "À l’arrêt."}</p><button type="button" onClick={() => focus(person)}>Voir la personne</button></li>)}
      {ford.lastSeen.map(person => <li key={person.id} data-visible="false"><strong>{person.label} · dernier contact</strong><p>Vu à {moment(person.observedAt)}, il y a {secondsSince(time, person.observedAt)} s.</p><button type="button" onClick={() => focus(person)}>Voir le dernier point connu</button><small>{person.phase === "arrived" ? "Son arrivée a été constatée." : "Position et activité actuelles inconnues."}</small></li>)}
    </ul>}
    <p className={styles.caution}>Laissez le chemin libre. Le piège doit être transporté puis installé hors de la piste ; l’observateur et les gardes ont des tâches distinctes.</p>
  </section>;
}
