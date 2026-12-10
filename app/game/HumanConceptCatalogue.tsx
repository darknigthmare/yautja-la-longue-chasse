"use client";
/* eslint-disable @next/next/no-img-element -- recovered native references keep their original raster files */

import { useMemo, useState } from "react";
import concepts from "./preserveHumanConceptsV36.json";
import styles from "./ClanChroniclePanel.module.css";

type HumanConcept = (typeof concepts.entries)[number];
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");

function ConceptImage({ entry, kind }: { entry: HumanConcept; kind: "fullBody" | "portrait" }) {
  const [failed, setFailed] = useState(false);
  const picture = entry.images[kind];
  const label = kind === "fullBody" ? "Vue en pied" : "Portrait";
  return <figure className={styles.humanImage} data-human-image={kind} data-human-image-state={failed ? "missing" : "available"}>
    {failed ? <p role="status">{label} indisponible pour le moment.</p> : <a href={picture.src} target="_blank" rel="noopener noreferrer" aria-label={`${label} de ${entry.name} en taille originale`}>
      <img src={picture.src} width={picture.width} height={picture.height} loading="lazy" decoding="async"
        alt={`${label} de ${entry.name} · ${entry.id}`} onError={() => setFailed(true)} />
    </a>}
    <figcaption>{label} · référence statique</figcaption>
  </figure>;
}

/** A read-only catalogue of recovered concepts; it never creates actors or writes a save. */
export default function HumanConceptCatalogue() {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const search = fold(query.trim());
    return concepts.entries.filter(entry => fold(`${entry.id} ${entry.profile} ${entry.weapon} ${entry.origin} ${entry.era} ${entry.period}`).includes(search));
  }, [query]);
  return <div data-human-concept-catalogue="v2" data-human-write-policy="read-only">
    <h3 className={styles.subheading}>Catalogue de combattants humains</h3>
    <p>100 profils adultes fictifs, avec leur portrait, leur vue en pied et leur histoire. Ces 200 images de la version 2.0 sont des références statiques de conception. Les gestes et capacités décrits restent des propositions pour les réserves ; les corps animés et les comportements correspondants ne sont pas produits par ce pack.</p>
    <label className={styles.search}>Rechercher par identifiant, profil, arme, origine ou époque<input type="search" maxLength={120} value={query} onChange={event => setQuery(event.target.value)} placeholder="H001, éclaireuse, lance…" /></label>
    <p role="status" aria-live="polite">{results.length} fiche(s) sur {concepts.entries.length} · conception et images statiques</p>
    <div className={`${styles.cards} ${styles.humanCards}`} data-human-concept-results>{results.map(entry => <article key={entry.id} tabIndex={0} data-human-concept={entry.id}>
      <span className={styles.badge}>{entry.id} · références V2.0</span>
      <h4>{entry.profile}</h4>
      <p>{entry.age} ans · {entry.origin} · {entry.era}</p>
      <p><strong>Arme principale :</strong> {entry.weapon}</p>
      <div className={styles.humanImages}>
        <ConceptImage entry={entry} kind="fullBody" />
        <ConceptImage entry={entry} kind="portrait" />
      </div>
      <details className={styles.humanDetails} data-human-profile-details>
        <summary>Histoire et pistes de conception</summary>
        <p>{entry.story}</p>
        <dl>
          <dt>Équipement</dt><dd>{entry.gear}</dd>
          <dt>Expérience de combat</dt><dd>{entry.combat.experience}</dd>
          <dt>Motif de sélection</dt><dd>{entry.combat.selection_reason}</dd>
          <dt>Comportement proposé</dt><dd>{entry.behavior}</dd>
          <dt>Alliance proposée</dt><dd>{entry.alliance}</dd>
          <dt>Évasion proposée</dt><dd>{entry.escape}</dd>
          <dt>Geste proposé · {entry.combat.signature.name}</dt><dd>{entry.combat.signature.effect}</dd>
          <dt>Signal observable</dt><dd>{entry.combat.signature.telegraph}</dd>
          <dt>Réponse possible</dt><dd>{entry.combat.signature.counterplay}</dd>
          <dt>Faiblesse proposée</dt><dd>{entry.combat.weakness}</dd>
        </dl>
      </details>
    </article>)}</div>
    {results.length === 0 && <button type="button" onClick={() => setQuery("")}>Effacer la recherche</button>}
  </div>;
}
