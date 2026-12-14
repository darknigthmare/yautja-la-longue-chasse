"use client";

import { useState } from "react";
import { devSearchMatches } from "./search";
import report from "./progress-20261214.json";
import styles from "./progress.module.css";

const priorities = ["P0", "P1", "P2"];
const sliceSize = 8;

function DetailList({ domain }: { domain: string }) {
  const [query, setQuery] = useState("");
  const rows = report.breakdown.filter(([key]) => key === domain);
  if (!rows.length) return null;
  const visible = rows.filter(([, ...values]) => devSearchMatches(query, values.join(" ")));
  const title = domain === "Voyages" ? "Scénarios restant à valider" :
    domain === "Clan" ? "Contrats par mandat" : domain === "Exploration" ? "Retours par monde" :
    domain === "Monde natal" ? "Parcours par région" : domain === "Quêtes" ? "Souvenirs par secteur" :
    domain === "Amengi" ? "Parcours par chapitre" : "Contrats terrestres";
  return <details className={styles.detail} data-progress-detail>
    <summary>{title} · {rows.length}</summary>
    <label>Rechercher dans ce relevé
      <input type="search" data-progress-find value={query} onChange={event => setQuery(event.target.value)} />
    </label>
    <p role="status" data-progress-found>{visible.length ? visible.length + " / " + rows.length : "Aucun résultat dans ce relevé."}</p>
    <ul className={styles.entries}>
      {visible.map(([, title, description, outcome]) =>
        <li key={title} data-progress-entry><strong>{title}</strong><span>{description}</span><span>{outcome}</span></li>)}
    </ul>
  </details>;
}

export default function ProgressPanel() {
  const [group, setGroup] = useState("Inventaire");
  const [system, setSystem] = useState("");
  const [priority, setPriority] = useState("");
  const [state, setState] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(sliceSize);
  const domains = [...new Set(report.indicators.map(i => i.group))];
  const totals = new Map<string, number>();
  for (const [, key] of report.tasks) totals.set(key, (totals.get(key) ?? 0) + 1);
  const results = report.tasks.filter(([id, key, level, status, work, gate]) =>
    (!system || system === key) && (!priority || level === priority) && (!state || state === status) &&
    devSearchMatches(query, [id, key, report.systems.find(s=>s.key === key)?.name, work, gate].join(" ")));
  const partial = results.filter(r=>r[3] === "Partiel").length;
  const reset = () => {
    setPriority(""); setState(""); setSystem(""); setQuery(""); setLimit(sliceSize);
  };
  return <div className={styles.panel} data-progress-report>
    <div className={styles.top}>
      <p>Relevé du 14 décembre 2026 · main {report.main} · PR #341 {report.basis} · essais {report.observed}</p>
      <label>Indicateurs
        <select value={group} onChange={e => setGroup(e.target.value)} data-progress-domain>
          {domains.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
    </div>
    <div className={styles.metrics}>
      {report.indicators.filter(i => i.group === group).map(i => <article key={i.name}>
        <h3>{i.name}</h3>
        <div className={styles.stat}><strong>{i.value} / {i.total}</strong><span>{i.rate}</span></div>
        <progress max={i.total} value={i.value} aria-label={i.name} />
        <p>{i.meaning}</p>
      </article>)}
    </div>
    <DetailList key={group} domain={group} />
    <p>Chaque taux a son propre périmètre. Un raccordement peut encore demander des essais ou une relecture artistique.</p>
    <h3>Les {report.tasks.length} exigences d’approfondissement</h3>
    <p>Les filtres portent sur le registre R7 avec l’abordage de la PR #341. « À démarrer » concerne le travail supplémentaire décrit ici. Le jeu peut déjà comporter une première version du système.</p>
    <div className={styles.filters}>
      <label>Système ou intégration
        <select value={system} data-progress-system onChange={e => { setSystem(e.target.value); setLimit(sliceSize); }}>
          <option value="">Tous les systèmes</option>
          {report.systems.map(s=><option key={s.key} value={s.key}>{s.key} · {s.name} ({totals.get(s.key)})</option>)}
        </select>
      </label>
      <label>Priorité<select value={priority} data-progress-priority onChange={e=>{ setPriority(e.target.value); setLimit(sliceSize); }}>
        <option value="">Toutes</option>
        {priorities.map(p=><option key={p}>{p}</option>)}
      </select></label>
      <label>État<select value={state} data-progress-state onChange={e=>{ setState(e.target.value); setLimit(sliceSize); }}>
        <option value="">Tous</option><option>Partiel</option><option>À démarrer</option>
      </select></label>
      <label>Rechercher<input type="search" value={query} placeholder="Sas, portage, SYS-19…" data-progress-search
        onChange={e=>{ setQuery(e.target.value); setLimit(sliceSize); }} /></label>
      <button type="button" onClick={reset} data-progress-reset>Effacer les filtres</button>
    </div>
    <div className={styles.count} role="status" data-progress-count>
      {results.length ? results.length + (results.length === 1 ? " résultat · " : " résultats · ") + partial + " en cours · " + (results.length-partial) + " à démarrer" : "Aucune exigence ne correspond. Élargis les filtres."}
    </div>
    {results.slice(0,limit).map(([id,key,level,status,work,gate])=>
      <details key={id} className={styles.task} data-progress-task={id}>
        <summary><span>{level} · {id} · {status}</span>{work}</summary>
        <p><strong>{key} · {report.systems.find(s => s.key === key)?.name}</strong>Critère de validation ·  {gate}</p>
      </details>)}
    {limit < results.length && <button type="button" className={styles.more} onClick={()=>setLimit(limit+sliceSize)}>Afficher la suite ({results.length-limit})</button>}
  </div>;
}
