"use client";

import Link from "next/link";
import { useId } from "react";
import { DEV_RECENT_ADDITIONS, DEV_RECENT_ACCESS_LABELS, filterDevRecentAdditions, type DevRecentFilter, type DevRecentFilters } from "./recent-additions";
import { DEV_DEVELOPMENT_WORKSTREAMS, DEV_WORKSTREAM_REVIEW, devWorkstreamUrl, devWorkstreamPullRequestUrl, filterDevDevelopmentWorkstreams } from "./development-workstreams";
import styles from "./recent-additions.module.css";

const reviewDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" })
  .format(new Date(DEV_WORKSTREAM_REVIEW.reviewedAt));

export default function RecentAdditionsPanel({ onSelect, disabled, filters, onFiltersChange }: {
  onSelect: (id: string, cardId: string) => void;
  disabled: boolean;
  filters: DevRecentFilters;
  onFiltersChange: (filters: DevRecentFilters) => void;
}) {
  const id = useId();
  const { query, access } = filters;
  const visible = filterDevRecentAdditions(query, access);
  const workstreams = filterDevDevelopmentWorkstreams(query, access);
  return <section className={styles.section} aria-labelledby={`${id}-title`} data-dev-recent-additions>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>REVUE DU {reviewDate.toLocaleUpperCase("fr")}</p><h2 id={`${id}-title`}>Retrouver les derniers ajouts.</h2>
        <p>Retrouve les accès disponibles et les chantiers en cours avec leur suivi. Les parcours de campagne ouvrent le menu du jeu et utilisent ta partie.</p>
        <p className={styles.filterHint}>Reviens avec F8 ou Lieux pour retrouver ta fiche et ses filtres. Pour suivre un chantier, cherche son numéro de PR.</p></div>
      <a href="#dev-destinations" className={styles.jump}>Voir tous les lieux ↓</a>
    </header>
    <div className={styles.filters}>
      <label htmlFor={`${id}-query`}>Chercher dans les ajouts<input id={`${id}-query`} type="search" value={query} disabled={disabled}
        onChange={event => onFiltersChange({ ...filters, query: event.target.value })} placeholder="FPS, prothèse, Saal, #328…" data-dev-recent-search /></label>
      <label htmlFor={`${id}-access`}>Type d’accès<select id={`${id}-access`} value={access} disabled={disabled} data-dev-recent-access
        onChange={event => onFiltersChange({ ...filters, access: event.target.value as DevRecentFilter })}>
        <option value="all">Accès et chantiers</option>
        {Object.entries(DEV_RECENT_ACCESS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        <option value="development">Chantiers et lots composés</option>
      </select></label>
      <p className={styles.count} role="status" aria-live="polite">{visible.length} / {DEV_RECENT_ADDITIONS.length} accès · {workstreams.length} / {DEV_DEVELOPMENT_WORKSTREAMS.length} chantiers</p>
    </div>
    {!!visible.length && <h3 className={styles.groupTitle}>Accès disponibles</h3>}
    <div className={styles.grid}>
      {visible.map(item => <article key={item.id} className={styles.card} data-dev-recent-card={item.id}>
        <span className={styles.badge} data-access={item.access}>{DEV_RECENT_ACCESS_LABELS[item.access]}</span>
        <h4>{item.title}</h4><p className={styles.summary}>{item.summary}</p>
        <details><summary>Parcours et limites de cet accès</summary><ol>{item.steps.map(step => <li key={step}>{step}</li>)}</ol><p className={styles.scope}>{item.scope}</p>
          <a className={styles.source} href={`https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${item.sourceCommit ?? DEV_WORKSTREAM_REVIEW.catalogueCommit}/${item.source}`} target="_blank" rel="noreferrer">Lire le suivi du chantier <span className={styles.srOnly}>(nouvel onglet)</span>↗</a>
        </details>
        {access === "all" && item.trial && <button className={styles.action} type="button" disabled={disabled}
          data-dev-recent-launch={item.trial.destinationId} onClick={() => item.trial && onSelect(item.trial.destinationId, item.id)}>
          {item.trial.label}<span aria-hidden="true">↗</span>
        </button>}
        {"destinationId" in item.action ? <button className={styles.action} type="button" disabled={disabled}
          data-dev-recent-launch={item.action.destinationId} onClick={() => "destinationId" in item.action && onSelect(item.action.destinationId, item.id)}>{item.action.label}<span aria-hidden="true">↗</span></button>
          : <Link className={styles.action} href={item.action.href} prefetch={false}>{item.action.label}<span aria-hidden="true">↗</span></Link>}
        {item.access === "session" && item.alternateSession && <button className={styles.action} type="button" disabled={disabled}
          data-dev-recent-launch={item.alternateSession.destinationId}
          onClick={() => item.alternateSession && onSelect(item.alternateSession.destinationId, item.id)}>
          {item.alternateSession.label}<span aria-hidden="true">↗</span>
        </button>}
      </article>)}
    </div>
    {!!workstreams.length && <section className={styles.workstreams} aria-labelledby={`${id}-workstreams`} data-dev-workstreams>
      <h3 id={`${id}-workstreams`} className={styles.groupTitle}>Chantiers et lots composés</h3>
      <p className={styles.workstreamIntro}>Les jalons présents et les suites sur une branche dédiée ont des fiches séparées. Chaque lien montre la révision examinée.</p>
      <p className={styles.review}>État relevé le <time dateTime={DEV_WORKSTREAM_REVIEW.reviewedAt}>{reviewDate} à {DEV_WORKSTREAM_REVIEW.timeLabel}</time> et comparé à la <a href={`https://github.com/darknigthmare/yautja-la-longue-chasse/commit/${DEV_WORKSTREAM_REVIEW.baseCommit}`} target="_blank" rel="noreferrer">version de référence <span className={styles.srOnly}>(nouvel onglet)</span>↗</a>. Le relevé s’appuie sur le <a href={`https://github.com/darknigthmare/yautja-la-longue-chasse/commit/${DEV_WORKSTREAM_REVIEW.catalogueCommit}`} target="_blank" rel="noreferrer">candidat de départ <span className={styles.srOnly}>(nouvel onglet)</span>↗</a>. Les fiches des ajouts plus récents pointent vers leur propre révision. Les liens de PR donnent accès aux suites.</p>
      <div className={styles.grid}>{workstreams.map(item => <article key={item.id} className={styles.card} data-dev-workstream={item.id}>
        <span className={styles.badge} data-access="development">{item.status === "composed" ? "Présent dans ce candidat" : item.status === "draft" ? "PR en brouillon · branche dédiée" : "PR ouverte · branche dédiée"}</span>
        <h4>{item.title}</h4><p className={styles.summary}>{item.summary}</p>
        <details><summary>Portée de ce jalon</summary><p className={styles.scope}>{item.scope}</p>
          {item.pullRequest && <a className={styles.source} href={devWorkstreamPullRequestUrl(item)} target="_blank" rel="noreferrer" data-dev-workstream-pr={item.id}>Suivre la PR #{item.pullRequest} <span className={styles.srOnly}>(GitHub, nouvel onglet)</span>↗</a>}
        </details>
        <a className={styles.action} href={devWorkstreamUrl(item)} target="_blank" rel="noreferrer" data-dev-workstream-link={item.id}>
          Voir les changements <span className={styles.srOnly}>(GitHub, nouvel onglet)</span><span aria-hidden="true">↗</span>
        </a>
      </article>)}</div>
    </section>}
    {!visible.length && !workstreams.length && <div className={styles.empty}><p>Aucun ajout ne correspond à ces filtres.</p><button type="button" disabled={disabled}
      onClick={() => onFiltersChange({ query: "", access: "all" })}>Afficher les derniers ajouts</button></div>}
  </section>;
}
