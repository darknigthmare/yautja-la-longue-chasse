"use client";

/* Native game PNGs retain their original alpha and pixel dimensions. */
/* eslint-disable @next/next/no-img-element */
import { useId, useState } from "react";
import type { HunterAppearance } from "./types";
import { producedBodyStudiesFor, producedBodyStudyView, PRODUCED_BODY_VIEW_LABELS, type ProducedBodyStudyAsset, type ProducedBodyView } from "./producedBodyStudies";
import styles from "./ProducedBodyStudy.module.css";

function BodyStudyImage({ asset }: { asset: ProducedBodyStudyAsset }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  return <div className={styles.stage}>
    <img key={attempt} src={attempt ? `${asset.src}?retry=${attempt}` : asset.src}
      width={asset.width} height={asset.height}
      alt={`${asset.label} — ${PRODUCED_BODY_VIEW_LABELS[asset.view]}`}
      loading="lazy" decoding="async" hidden={failed}
      onLoad={() => setFailed(false)} onError={() => setFailed(true)} data-produced-body-asset={asset.id} />
    {failed && <div className={styles.loadError}>
      <p role="status">Cette vue n’a pas pu être chargée.</p>
      <button type="button" onClick={() => { setFailed(false); setAttempt(current => current + 1); }}>Réessayer</button>
    </div>}
  </div>;
}

/** Follows the existing, persisted morph/build choice without replacing equipped character rendering. */
export default function ProducedBodyStudy({ appearance }: {
  appearance: Pick<HunterAppearance, "bodyMorphId" | "bodyBuildIdV180" | "morphologyProfileIdV185" | "phgBodyReferenceIdV177">;
}) {
  const headingId = useId();
  const selectId = useId();
  const [studyId, setStudyId] = useState("");
  const [view, setView] = useState<ProducedBodyView>("front");
  const studies = producedBodyStudiesFor(appearance);
  const study = studies.find(candidate => candidate.id === studyId) ?? studies[0];
  if (!study) return <p className={styles.empty} data-produced-body-empty>
    {appearance.phgBodyReferenceIdV177
      ? "Aucune étude plein corps dédiée à cette référence Hunting Grounds."
      : "Aucune étude plein corps disponible pour cette combinaison."}
  </p>;
  const asset = producedBodyStudyView(study, view);
  const profileHint = asset.view === "profile-left"
    ? "Côté gauche du personnage visible ; regard vers la gauche de l’image."
    : asset.view === "profile-right"
      ? "Côté droit du personnage visible ; regard vers la droite de l’image."
      : null;

  return <section className={styles.study} aria-labelledby={headingId} data-produced-body-study={study.id}>
    <header className={styles.header}>
      <h3 id={headingId}>Gabarit de référence</h3>
      <span>{study.bodyRole === "equipped-study" ? "Étude équipée" : "Gabarit de travail"}</span>
    </header>
    {studies.length > 1 && <div className={styles.choice}>
      <label htmlFor={selectId}>Étude à inspecter</label>
      <select id={selectId} value={study.id} onChange={event => setStudyId(event.currentTarget.value)}>
        {studies.map(candidate => <option key={candidate.id} value={candidate.id}>{candidate.label}</option>)}
      </select>
    </div>}
    <div className={styles.views} role="group" aria-label="Vues disponibles du gabarit">
      {study.views.map(candidate => <button key={candidate.id} type="button"
        aria-pressed={candidate.view === asset.view} onClick={() => setView(candidate.view)}>
        {PRODUCED_BODY_VIEW_LABELS[candidate.view]}
      </button>)}
    </div>
    <figure className={styles.figure}>
      <BodyStudyImage key={asset.id} asset={asset} />
      <figcaption data-produced-body-view={asset.view}>{asset.label} — {PRODUCED_BODY_VIEW_LABELS[asset.view]}</figcaption>
    </figure>
    {profileHint && <p className={styles.caption}>{profileHint}</p>}
    <p className={styles.caption}>Étude visuelle fixe. Votre équipement reste visible dans l’aperçu du chasseur.</p>
    <details className={styles.details}>
      <summary>Référence et état de l’étude</summary>
      <p>{asset.note}</p>
      <p>Recréation générée, fidélité 1:1 à vérifier. Les couleurs et accessoires de cette étude restent fixes.</p>
      {asset.sourceUrls.length > 0 && <ul>{asset.sourceUrls.map((url, index) => <li key={url}>
        <a href={url} target="_blank" rel="noopener noreferrer">Source {index + 1}</a>
      </li>)}</ul>}
    </details>
  </section>;
}
