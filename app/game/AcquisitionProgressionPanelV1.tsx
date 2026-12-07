"use client";

import { useMemo, useState } from "react";
import type { SaveGame } from "./types";
import {
  ACQUISITION_WAYS_V1, acquisitionProgressionCatalogueV1, acquisitionProgressionSummaryV1,
  type AcquisitionProgressionProfileV1, type AcquisitionWayV1,
} from "./systems/acquisitionProgressionV1";
import type { OwnershipKindV1 } from "./systems/ownershipRegistryV1";
import { acquisitionReadinessV2 } from "./systems/acquisitionReadinessV2";
import styles from "./AcquisitionProgressionPanelV1.module.css";

const LABELS: Record<OwnershipKindV1, string> = {
  acolyte: "Acolytes", companion: "Compagnons et équipage",
  hound: "Chiens / chenil", mount: "Montures / écurie", vehicle: "Véhicules / garage",
  "personal-ship": "Vaisseaux personnels", "clan-ship": "Clan Ships", house: "Maisons",
};

const statValue = (value: string | number | null): string =>
  value === null ? "Non défini" : typeof value === "number" ? value.toLocaleString("fr-FR") : value;

export default function AcquisitionProgressionPanelV1({ save }: { save: SaveGame }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<OwnershipKindV1>("acolyte");
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState<AcquisitionWayV1 | "all">("all");
  const [technicalStatus, setTechnicalStatus] = useState<"all" | "runtime" | "design-only">("all");
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const entries = useMemo(() => open ? acquisitionProgressionCatalogueV1(save) : [], [open, save]);
  const summary = acquisitionProgressionSummaryV1(entries);
  const filtered = entries.filter(item => item.kind === kind && (!onlyOwned || item.owned) &&
    (item.label.toLocaleLowerCase("fr-FR").includes(query.toLocaleLowerCase("fr-FR")) ||
      item.id.toLowerCase().includes(query.toLowerCase())) &&
    (method === "all" || item.acquisition.some(route => route.way === method)) &&
    (technicalStatus === "all" || item.acquisition.some(route =>
      (method === "all" || route.way === method) && route.status === technicalStatus)));
  const active = filtered.find(item => item.id === selectedId) ?? filtered[0] ?? null;
  return <details className={styles.panel} open={open} onToggle={event=>setOpen(event.currentTarget.open)}
    data-acquisition-progression-v1>
    <summary>Acquisitions, niveaux et caractéristiques · {open ? summary.entries + " fiches" : "ouvrir le catalogue"}</summary>
    {open && <div className={styles.content}>
      <p className={styles.intro}>Les voies indiquées « implémentée » possèdent un système de contrôle dans le jeu, mais peuvent rester verrouillées pour ta campagne. Les modes « à développer » ne permettent ni achat ni déblocage. Les niveaux de conception ne donnent aucun bonus de gameplay tant qu'un système d'XP et des récompenses n'ont pas été créés.</p>
      <div className={styles.summary}>
        <span><strong>{summary.entries}</strong> références cataloguées</span>
        <span><strong>{summary.alreadyOwned}</strong> fiches ayant une acquisition reconnue</span>
        <span><strong>{summary.livePaths}</strong> voies techniques existantes</span>
        <span><strong>{summary.plannedPaths}</strong> voies à produire</span>
      </div>
      <div className={styles.filters}>
        <label>Catégorie
          <select value={kind} onChange={event=>{setKind(event.target.value as OwnershipKindV1);setSelectedId(null);}} data-acquisition-kind>
            {(Object.keys(LABELS) as OwnershipKindV1[]).map(id=><option key={id} value={id}>{LABELS[id]} ({summary.byKind[id]??0})</option>)}
          </select>
        </label>
        <label>Rechercher un modèle
          <input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Nom, identifiant…" />
        </label>
        <label>Méthode d'acquisition
          <select value={method} data-acquisition-method onChange={event=>{setMethod(event.target.value as AcquisitionWayV1 | "all");setSelectedId(null);}}>
            <option value="all">Toutes les voies (15)</option>
            {(Object.keys(ACQUISITION_WAYS_V1) as AcquisitionWayV1[]).map(id=><option key={id} value={id}>{ACQUISITION_WAYS_V1[id]}</option>)}
          </select>
        </label>
        <label>État du système
          <select value={technicalStatus} data-acquisition-status-filter onChange={event=>{setTechnicalStatus(event.target.value as "all" | "runtime" | "design-only");setSelectedId(null);}}>
            <option value="all">Toutes les possibilités</option>
            <option value="runtime">Mécanique existante</option>
            <option value="design-only">À développer</option>
          </select>
        </label>
        <label className={styles.check}><input type="checkbox" checked={onlyOwned}
          onChange={event=>setOnlyOwned(event.target.checked)} /> Acquis / recrutés seulement</label>
      </div>
      <div className={styles.layout}>
        <nav className={styles.list} aria-label="Fiches du catalogue">
          {filtered.length === 0 && <p>Aucune fiche dans ce filtre.</p>}
          {filtered.map(item=><button type="button" key={item.kind + ":" + item.id}
            data-acquisition-item={item.id} aria-pressed={active?.id===item.id}
            onClick={()=>setSelectedId(item.id)}>
            <strong>{item.label}</strong>
            <span>Niveau conseillé {item.recommendedLevel} · {item.rarity} · {item.owned?"Acquis":"Non acquis"}</span>
            <span>{item.acquisition.filter(route=>route.status==="runtime").length} voie(s) existante(s) · {item.acquisition.filter(route=>route.status==="design-only").length} piste(s) à créer</span>
          </button>)}
        </nav>
        {active && <Profile key={active.kind + ":" + active.id} entry={active} save={save} />}
      </div>
    </div>}
  </details>;
}

function Profile({ entry, save }: { entry: AcquisitionProgressionProfileV1; save: SaveGame }) {
  return <article className={styles.profile} data-acquisition-profile={entry.id}>
    <header>
      <small>{LABELS[entry.kind]} · ID {entry.id}</small>
      <h3>{entry.label}</h3>
      <p>{entry.owned?"Droit d'acquisition attesté":"Non acquis / non recruté dans la sauvegarde"}
        {" · "}Classe {entry.tier} ({entry.rarity})</p>
    </header>
    <div className={styles.level}>
      <div><small>Niveau de conception pour équilibrage</small><strong>{entry.recommendedLevel} / {entry.targetCap}</strong></div>
      <div><small>{entry.currentStageLabel}</small><strong>{entry.currentStage??"—"}</strong></div>
    </div>
    <h4>Voies d'acquisition</h4>
    <ul className={styles.routes}>{entry.acquisition.map((route,index)=>{
      const access = acquisitionReadinessV2(save, entry, route);
      return <li key={route.way + ":" + index}
        data-acquisition-way={route.way} data-acquisition-status={route.status}
        data-acquisition-readiness={access.state}>
        <strong>{ACQUISITION_WAYS_V1[route.way]}</strong>
        <span>{access.label}</span>
        <p>{route.requirement}{route.fixedMarks !== undefined ? " · coût existant : " + route.fixedMarks + " marques" : ""}</p>
        <p className={styles.gateExplanation}>{access.reasons.join(" ")}</p>
      </li>;
    })}</ul>
    <p className={styles.gateDisclaimer}>Le terminal est informatif : aucune transaction ne peut s'effectuer ici. Les postes physiques contrôlent encore les preuves, le propriétaire et la révision au moment de confirmer.</p>
    <h4>Statistiques et caractéristiques</h4>
    <dl className={styles.stats}>{entry.stats.map((s,i)=><div key={s.id + ":" + i} data-stat-evidence={s.evidence}>
      <dt>{s.label}</dt><dd>{statValue(s.value)} {s.unit}
        <small>{s.evidence==="runtime"?"Moteur/état natif":s.evidence==="source-catalogue"?"Valeur catalogue":
          s.evidence==="design-only"?"Proposition non jouable":"Non mesuré"}</small></dd>
    </div>)}</dl>
    <p className={styles.source}>Source : {entry.source}</p>
  </article>;
}
