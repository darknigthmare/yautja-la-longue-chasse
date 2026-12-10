"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { DEV_RECENT_ADDITIONS, DEV_RECENT_ACCESS_LABELS, filterDevRecentAdditions, type DevRecentAccess } from "./recent-additions";
import styles from "./recent-additions.module.css";

export default function RecentAdditionsPanel({ onSelect, disabled }: { onSelect: (id: string) => void; disabled: boolean }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [access, setAccess] = useState<DevRecentAccess | "all">("all");
  const visible = filterDevRecentAdditions(query, access);
  return <section className={styles.section} aria-labelledby={`${id}-title`} data-dev-recent-additions>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>REVUE DU 10 DÉCEMBRE 2026</p><h2 id={`${id}-title`}>Retrouver les derniers ajouts.</h2>
        <p>Chaque fiche donne un accès, les gestes à vérifier et ce qui reste à qualifier. Les parcours de campagne ouvrent le menu du jeu et utilisent ta partie.</p></div>
      <a href="#dev-destinations" className={styles.jump}>Voir tous les lieux ↓</a>
    </header>
    <div className={styles.filters}>
      <label htmlFor={`${id}-query`}>Chercher dans les ajouts<input id={`${id}-query`} type="search" value={query} disabled={disabled}
        onChange={event => setQuery(event.target.value)} placeholder="Réserve, PHG, prothèses, apprentis…" data-dev-recent-search /></label>
      <label htmlFor={`${id}-access`}>Type d’accès<select id={`${id}-access`} value={access} disabled={disabled} data-dev-recent-access
        onChange={event => setAccess(event.target.value as DevRecentAccess | "all")}>
        <option value="all">Tous les accès</option>
        {Object.entries(DEV_RECENT_ACCESS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <p className={styles.count} role="status" aria-live="polite">{visible.length} / {DEV_RECENT_ADDITIONS.length} fiches</p>
    </div>
    <div className={styles.grid}>
      {visible.map(item => <article key={item.id} className={styles.card} data-dev-recent-card={item.id}>
        <span className={styles.badge} data-access={item.access}>{DEV_RECENT_ACCESS_LABELS[item.access]}</span>
        <h3>{item.title}</h3><p className={styles.summary}>{item.summary}</p>
        <details><summary>Parcours et limites de cet accès</summary><ol>{item.steps.map(step => <li key={step}>{step}</li>)}</ol><p className={styles.scope}>{item.scope}</p>
          <a className={styles.source} href={`https://github.com/darknigthmare/yautja-la-longue-chasse/blob/main/${item.source}`} target="_blank" rel="noreferrer">Lire le suivi du chantier <span className={styles.srOnly}>(nouvel onglet)</span>↗</a>
        </details>
        {"destinationId" in item.action ? <button className={styles.action} type="button" disabled={disabled}
          data-dev-recent-launch={item.action.destinationId} onClick={() => "destinationId" in item.action && onSelect(item.action.destinationId)}>{item.action.label}<span aria-hidden="true">↗</span></button>
          : <Link className={styles.action} href={item.action.href} prefetch={false}>{item.action.label}<span aria-hidden="true">↗</span></Link>}
      </article>)}
    </div>
    {!visible.length && <div className={styles.empty}><p>Aucun ajout ne correspond à ces filtres.</p><button type="button" disabled={disabled}
      onClick={() => { setQuery(""); setAccess("all"); }}>Afficher les derniers ajouts</button></div>}
  </section>;
}
