"use client";
/**
 * Tiroir « Fil de chasse » du biomask (Story ISLES-LOT-N ; GD1, GD7, GD9) : la boucle active parmi les trois qui tournent
 * en parallèle, le chapitre de la campagne en cours, les arcs nés des chasses encore ouverts et la durée de la chasse
 * engagée. Lecture seule : la vue vient de `islesFilVueV1` (islesFilDeChasseV1.ts).
 */
import type {IslesFilVueV1} from "./islesFilDeChasseV1";
import styles from "../IslesModeV1.module.css";

/** Affiche la vue du fil ; `onClose` ferme le tiroir. */
export function IslesFilDeChassePanelV1({value, onClose, onPointerAction}: {value: IslesFilVueV1; onClose: () => void; onPointerAction?: () => void}) {
  return <section className={styles.fieldPanel} aria-label="Fil de chasse" data-isles-fil data-isles-fil-boucle={value.boucleActive}
    data-isles-hud-drawer-panel="fil" onPointerUp={onPointerAction}>
    <header><h2>Fil de chasse</h2><button type="button" onClick={onClose} aria-label="Fermer le fil de chasse (F5)">Fermer</button></header>
    <h3>Boucles</h3>
    <ul className={styles.filBoucles}>{value.boucles.map(b => <li key={b.id} data-isles-fil-loop={b.id} data-active={b.actif ? "1" : "0"}>
      <b>{b.label}</b>{b.actif ? " · active" : ""}<br /><small>{b.cycle}</small><br />{b.ligne}</li>)}</ul>
    {value.chasse ? <><h3>Chasse en cours</h3>
      <p data-isles-fil-chasse={value.chasse.phaseId}>{value.chasse.label} · {value.chasse.palier} ({value.chasse.fourchette}) · {value.chasse.minutes} min · {value.chasse.phase}</p></> : null}
    <h3>Campagne</h3>
    {value.chapitre ? <p data-isles-fil-chapitre={value.chapitre.id}><b>Chapitre {value.chapitre.numero}/{value.chapitre.total} · {value.chapitre.titre}</b> · fil {value.chapitre.fil}
      <br />{value.chapitre.objectif} · {value.chapitre.progression}</p>
      : <p data-isles-fil-chapitre="fin">La campagne est achevée. Les arcs continuent de naître des chasses.</p>}
    <h3>Arcs ouverts</h3>
    {value.arcs.length ? <ul>{value.arcs.map(arc => <li key={arc.cle} data-isles-fil-arc={arc.type}>
      <b>{arc.titre}</b> · fil {arc.fil}{arc.joursRestants !== null ? " · " + arc.joursRestants + " j" : ""}<br />{arc.texte}</li>)}</ul>
      : <p>Aucun arc ouvert : les rumeurs, vengeances et légendes naissent de vos chasses.</p>}
  </section>;
}
