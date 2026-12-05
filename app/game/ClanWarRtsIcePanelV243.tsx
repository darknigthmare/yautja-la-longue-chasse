"use client";

import type { WarRtsIcePresentationV243, WarRtsMissionActionV243 } from "./systems/clanWarRtsIceMissionsV243";
import styles from "./ClanWarRtsIcePanelV243.module.css";

interface Props {
  ice: WarRtsIcePresentationV243;
  time: number;
  choices: WarRtsMissionActionV243[];
  blocked: boolean;
  onChoose: (actionId: string) => void;
  onFocus: (point: { x: number; y: number; level?: number; id?: string }) => void;
}
const moment = (time: number) => `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(Math.floor(time % 60)).padStart(2, "0")}`;
const plateLabels = { unknown: "Résistance à sonder", sound: "Surface intacte", cracked: "Glace fissurée", broken: "Plaque rompue", braced: "Appui renforcé" };
const sledLabels = { stuck: "Immobilisée au convoi", ready: "Prête à être attelée", hauling: "Traction en cours", released: "Déposée à sa position réelle", returned: "Ramenée au refuge", lost: "Perdue dans la fissure" };
const patientLabels = { stranded: "Attend au convoi", carried: "Porté par un membre U17", waiting: "Déposé, à reprendre sur place", safe: "Revenu au refuge", lost: "Perdu" };

export default function ClanWarRtsIcePanelV243({ ice, time, choices, blocked, onChoose, onFocus }: Props) {
  const lastCrack = ice.cracks.at(-1);
  const observed = (visible: boolean, at: number | null) => visible ? "En vue" : at === null ? "À reconnaître" : `Dernier constat à ${moment(at)} · il y a ${Math.max(0, Math.floor(time - at))} s`;
  return <section className={styles.ice} aria-label="Glace, convoi et secours">
    <header className={styles.heading}><h3>Le convoi sur la fissure</h3><span data-phase={ice.wind.phase}>{ice.wind.phase === "active" ? "Voile de neige" : ice.wind.phase === "warning" ? "Le vent se lève" : "Accalmie"}</span></header>
    <p>{ice.mandate}</p>
    {!ice.choice && <div className={styles.choices} aria-label="Priorité du départ">{choices.map(choice => <button key={choice.id} type="button" disabled={blocked || !choice.enabled} onClick={() => onChoose(choice.id)}>{choice.label}</button>)}</div>}
    <dl className={styles.facts}>
      <div><dt>Priorité annoncée</dt><dd>{ice.choice === "people" ? "Ramener les personnes" : ice.choice === "cargo" ? "Ramener les personnes et la charge" : "À choisir dans les actions du mandat"}</dd></div>
      <div><dt>Garde mobile</dt><dd>{ice.guard.operatorIds.length} personne{ice.guard.operatorIds.length === 1 ? "" : "s"} en place</dd></div>
      <div><dt>Vent</dt><dd>{ice.wind.phase === "active" ? "La visibilité est réduite" : ice.wind.phase === "warning" ? "Réduction de visibilité annoncée" : "Visibilité dégagée"} · {Math.max(0, Math.ceil(ice.wind.remaining))} s</dd></div>
    </dl>
    <div className={styles.focus}><button type="button" onClick={() => onFocus({ ...ice.refuge, level: 0 })}>Voir le refuge au sud</button><button type="button" onClick={() => onFocus({ ...ice.guard, level: 0 })}>Voir la garde</button></div>
    <h4>Appuis reconnus</h4>
    <p className={styles.explanation}>Un guide polaire sonde chaque plaque sur place. Les porteurs renforcent l’appui avec le kit disponible ; les personnes chargées empruntent la moraine.</p>
    {ice.plates.some(plate => plate.known) ? <ul className={styles.plates}>{ice.plates.filter(plate => plate.known).map(plate => <li key={plate.id} data-phase={plate.phase} data-current={plate.visible}>
      <strong>{plate.label}</strong><span>{plateLabels[plate.phase]}</span><small>{observed(plate.visible, plate.observedAt)}</small>
      {plate.capacity !== null && <p>Résistance relevée : {plate.capacity} unités de charge.{plate.load !== null && <> Charge {plate.visible ? "présente" : "au dernier constat"} : {plate.load}.</>}</p>}
      {plate.stress !== null && plate.stress > 0 && <p className={styles.warning}>Une contrainte a été {plate.visible ? "observée" : "relevée"} sur cet appui.</p>}
      <button type="button" onClick={() => onFocus({ x: plate.x + plate.width / 2, y: plate.y + plate.height / 2, level: 0, id: plate.id })}>Voir {plate.visible ? "l’appui" : "le dernier constat"}</button>
    </li>)}</ul> : <p className={styles.explanation}>Aucune observation des plaques. Envoyez un guide pour les examiner sur place.</p>}
    {lastCrack && <p className={styles.crack} role="status">Craquement entendu à {moment(lastCrack.at)} par {lastCrack.heardByUnitIds.length} membre{lastCrack.heardByUnitIds.length === 1 ? "" : "s"} du détachement. Une observation reste nécessaire pour localiser et examiner l’appui.</p>}
    <div className={styles.manifest}>
      <article data-current={ice.survivorVisible}><h4>Personne à secourir</h4>{ice.survivor ? <><strong>{patientLabels[ice.survivor.phase]}</strong><small>{observed(ice.survivorVisible, ice.survivorObservedAt)}</small><p>État {ice.survivorVisible ? "constaté" : "au dernier constat"} : {ice.survivor.hp} PV. {ice.survivor.carrierId ? "Le porteur garde les mains occupées et ralentit sous la charge." : "Le même blessé doit rejoindre le refuge."}</p><button type="button" onClick={() => onFocus({ ...ice.survivor!, level: 0 })}>Voir {ice.survivorVisible ? "la personne" : "le dernier contact"}</button></> : <p>Le blessé signalé dans le mandat n’est pas encore observé.</p>}</article>
      <article data-current={ice.sledVisible}><h4>Charge principale</h4>{ice.sled ? <><strong>{sledLabels[ice.sled.phase]}</strong><small>{observed(ice.sledVisible, ice.sledObservedAt)}</small><p>{ice.sled.operatorIds.length} porteur{ice.sled.operatorIds.length === 1 ? "" : "s"} affecté{ice.sled.operatorIds.length === 1 ? "" : "s"} au dernier constat. Le traîneau conserve sa position si la traction s’arrête.</p>{ice.sledVisible && ice.sled.phase === "hauling" && <progress aria-label="Trajet accompli par le traîneau" max={ice.sled.totalDistance} value={ice.sled.distanceTravelled}/>}<button type="button" onClick={() => onFocus({ ...ice.sled!, level: 0 })}>Voir {ice.sledVisible ? "la charge" : "le dernier constat"}</button></> : <p>La charge immobilisée reste à reconnaître au nord.</p>}</article>
    </div>
    <p className={styles.explanation}>La corniche accueille une personne légère. La moraine permet le retour d’un porteur avec le blessé. Un craquement donne une alerte audible ; il ne mesure pas la solidité de la glace.</p>
  </section>;
}
