"use client";

import { useState } from "react";
import { devSearchMatches } from "./search";
import catalog from "../../public/audio/manifest.json";
import report from "./progress-20261214.json";
import styles from "./progress.module.css";

const sliceSize = 8;
const domains = [...new Set(report.indicators.map(item => item.group))];
const names = new Map(report.systems.map(({ key, name }) => [key, name] as const));
const states = [...new Set(["Partiel", "À démarrer", ...report.tasks.map(row => row[3])])];
const detailTitles: Record<string, string> = {
  Voyages: "Scénarios restant à valider",
  Clan: "Contrats par mandat",
  Exploration: "Retours par monde",
  "Monde natal": "Parcours par région",
  Quêtes: "Souvenirs par secteur",
  Amengi: "Parcours par chapitre",
  Terre: "Contrats terrestres",
  Temple: "Étapes du Temple",
  Capteurs: "Systèmes de détection",
  "The Isles": "The Isles · Lieux",
  Atlas: "Vues de l’atlas",
  PIT: "Combattants et secteurs de défi",
};

function countTasks(rows: typeof report.tasks) {
  const todo = rows.filter(row => row[3] === "À démarrer").length;
  const partial = rows.filter(row => row[3] === "Partiel").length;
  return { total: rows.length, todo, partial, closed: rows.length - todo - partial };
}

const lots = report.systems.map(({ key, name }) => ({
  key, name, ...countTasks(report.tasks.filter(row => row[1] === key)),
}));

function Counts({ counts }: { counts: ReturnType<typeof countTasks> }) {
  const { todo, partial, closed } = counts;
  return <span className={styles.numbers}>
    {todo} à démarrer · {partial} en cours · {closed} {closed > 1 ? "closes" : "close"}
  </span>;
}

function DetailList({ domain }: { domain: string }) {
  const [query, setQuery] = useState("");
  const rows = report.breakdown.filter(([key]) => key === domain);
  if (!rows.length) return null;
  const visible = rows.filter(([, ...values]) => devSearchMatches(query, values.join(" ")));
  const title = detailTitles[domain] ?? domain;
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

const cueNames: Record<string, string> = {
  "pod-arm": "Capsule · armement", "pod-cancel": "Capsule · annulation", "pod-detonate": "Capsule · détonation",
  "yautja-click": "Claquement", "yautja-growl": "Grondement", "yautja-roar": "Rugissement",
  "yautja-pain": "Douleur", "yautja-breath": "Souffle", "homeworld-city": "Cité du monde natal",
  galaxy: "Carte stellaire", exploration: "Exploration", combat: "Combat", boss: "Adversaire majeur", homeworld: "Monde natal",
};
const cues = catalog.entries.filter(entry => entry.sources.length);
const categoryNames: Record<string, string> = { sfx: "Effets et voix", ambience: "Ambiances", music: "Musiques" };

function ListenPanel() {
  const [folder, select] = useState("sfx/pod-arm");
  const [failed, setFailed] = useState(false);
  const cue = cues.find(entry => entry.folder === folder) ?? cues[0];
  if (!cue) return <p>Aucune source audio dans cette version.</p>;
  const source = cue.sources[0];
  return <section className={styles.detail} aria-label="Écoute des fichiers audio" data-progress-audio>
    <h3>Écoute des fichiers du jeu</h3>
    <p>Les nouveaux sons sont repérés par un losange. Compare les voix avec leurs prises numérotées. Les musiques et les ambiances bouclent.</p>
    <label>Son à écouter
      <select value={cue.folder} data-progress-cue onChange={event => { setFailed(false); select(event.target.value); }}>
        {Object.entries(categoryNames).map(([category, name]) =>
          <optgroup key={category} label={name}>
            {cues.filter(entry => entry.category === category).map(entry =>
              <option key={entry.folder} value={entry.folder}>{entry.sources[0].url.includes("/signal.wav?") ? "◆ " : ""}{cueNames[entry.id] ?? entry.id}</option>)}
          </optgroup>)}
      </select>
    </label>
    <p>{cue.folder} · {Math.ceil(source.bytes / 1024)} Kio · {source.mime}</p>
    <audio key={source.url} controls preload="none" style={{ maxWidth: "100%" }} src={source.url}
      aria-label={cueNames[cue.id] ?? cue.id} loop={cue.category !== "sfx"} onError={() => setFailed(true)} />
    {failed && <p role="alert">Lecture impossible pour {cue.folder}. Vérifie que le fichier est installé et lisible dans ce navigateur.</p>}
    <p>Écoute isolée, sans les filtres du masque ni les variations de distance du jeu.</p>
  </section>;
}

export default function ProgressPanel() {
  const [group, setGroup] = useState("Inventaire");
  const [system, setSystem] = useState("");
  const [priority, setPriority] = useState("");
  const [state, setState] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(sliceSize);
  const results = report.tasks.filter(([id, key, level, status, work, gate]) =>
    (!system || system === key) && (!priority || level === priority) && (!state || state === status) &&
    devSearchMatches(query, [id, key, names.get(key), level, status, work, gate].join(" ")));
  const counts = countTasks(results);
  function selectOnly(nextPriority = "", nextSystem = "") {
    setPriority(nextPriority);
    setSystem(nextSystem);
    setState("");
    setQuery("");
    setLimit(sliceSize);
  }
  return <div className={styles.panel} data-progress-report>
    <div className={styles.top}>
      <p>Relevé du {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(report.asOf))} · main {report.main} · référence {report.basis} · essais {report.observed}</p>
      <label>Indicateurs
        <select value={group} onChange={e => setGroup(e.target.value)} data-progress-domain>
          {domains.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
    </div>
    <details className={styles.detail} data-progress-history>
      <summary>Évolution depuis le bilan précédent · {report.changes.length} domaines</summary>
      <p>Choisis un domaine pour voir ses indicateurs. La flèche compare la référence {report.basis} aux essais {report.observed}.</p>
      <div className={styles.shortcuts}>
        {report.changes.map(item =>
          <button type="button" key={item.key} data-progress-change={item.key}
            aria-pressed={group === item.key} onClick={() => setGroup(item.key)}>
            <strong>{item.title}</strong>
            <span className={styles.change}>
              <span>{item.previous} → {item.current} / {item.total}</span>
              <b>{item.delta > 0 ? "+" : ""}{item.delta}</b>
            </span>
          </button>)}
      </div>
    </details>
    <div className={styles.metrics}>
      {report.indicators.filter(i => i.group === group).map(i => <article key={i.name}>
        <h3>{i.name}</h3>
        <div className={styles.stat}><strong>{i.value} / {i.total}</strong><span>{i.rate}</span></div>
        <progress max={i.total} value={i.value} aria-label={i.name} />
        <p>{i.meaning}</p>
      </article>)}
    </div>
    {group === "Audio" && <ListenPanel />}
    <DetailList key={group} domain={group} />
    <p>Chaque taux a son propre périmètre. Un raccordement peut encore demander des essais ou une relecture artistique.</p>
    <h3>Les {report.tasks.length} exigences d’approfondissement · R7</h3>
    <p>« À démarrer » désigne le travail supplémentaire du registre R7. Une première version du système peut déjà être jouable.</p>
    <div className={styles.shortcuts} role="group" aria-label="Filtrer par priorité">
      {report.priorities.map(level =>
        <button key={level.key} type="button" data-progress-level={level.key}
          aria-pressed={priority === level.key} onClick={() => selectOnly(priority === level.key ? "" : level.key)}>
          <strong>{level.key} · {level.total} {level.total > 1 ? "exigences" : "exigence"}</strong>
          <Counts counts={level} />
        </button>)}
    </div>
    <details className={styles.detail} data-progress-systems>
      <summary>Les {lots.length} lots R7 · systèmes et intégrations</summary>
      <p>Choisis un lot pour afficher toutes ses exigences. Les raccourcis remplacent les filtres en cours.</p>
      <div className={styles.shortcuts}>
        {lots.map(({ key, name, ...lot }) =>
          <button type="button" key={key} data-progress-lot={key} aria-pressed={system === key}
            onClick={() => selectOnly("", key)}>
            <strong>{key} · {name} ({lot.total})</strong>
            <Counts counts={lot} />
          </button>)}
      </div>
    </details>
    <div className={styles.filters}>
      <label>Système ou intégration
        <select value={system} data-progress-system onChange={e => { setSystem(e.target.value); setLimit(sliceSize); }}>
          <option value="">Tous les systèmes</option>
          {lots.map(({ key, name, total }) => <option key={key} value={key}>{key} · {name} ({total})</option>)}
        </select>
      </label>
      <label>Priorité<select value={priority} data-progress-priority onChange={e=>{ setPriority(e.target.value); setLimit(sliceSize); }}>
        <option value="">Toutes</option>
        {report.priorities.map(level => <option key={level.key}>{level.key}</option>)}
      </select></label>
      <label>État<select value={state} data-progress-state onChange={e=>{ setState(e.target.value); setLimit(sliceSize); }}>
        <option value="">Tous</option>
        {states.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>Rechercher<input type="search" value={query} placeholder="Sas, portage, SYS-19…" data-progress-search
        onChange={e=>{ setQuery(e.target.value); setLimit(sliceSize); }} /></label>
      <button type="button" onClick={() => selectOnly()} data-progress-reset>Effacer les filtres</button>
    </div>
    <div className={styles.count} role="status" data-progress-count>
      {counts.total ? counts.total + (counts.total === 1 ? " résultat · " : " résultats · ") + counts.partial +
        " en cours · " + counts.todo + " à démarrer" + (counts.closed ? " · " + counts.closed + " clos" : "")
        : "Aucune exigence ne correspond. Élargis les filtres."}
    </div>
    {results.slice(0,limit).map(([id,key,level,status,work,gate])=>
      <details key={id} className={styles.task} data-progress-task={id}>
        <summary><span>{level} · {id} · {status}</span>{work}</summary>
        <p><strong>{key} · {names.get(key)}</strong>Critère de validation ·  {gate}</p>
      </details>)}
    {limit < results.length && <button type="button" className={styles.more} onClick={()=>setLimit(limit+sliceSize)}>Afficher la suite ({results.length-limit})</button>}
  </div>;
}
