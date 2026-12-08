"use client";

import { useMemo, useState } from "react";
import {
  BIOMASK_PRODUCTION_COUNTS_V24, biomaskProductionQueryV24,
  type BiomaskProvenanceV24,
} from "../game/systems/biomaskProductionV24";
import styles from "./lore-inventory.module.css";

const categories: Record<BiomaskProvenanceV24,string> = {
  "reference-guided":"Films, jeux ou figurines — référence guidée",
  "preserved-original":"Créations de clan avec silhouette V3 partagée",
  "concept-original":"Concepts originaux V133",
  "clan-original":"Créations originales du clan",
};

export default function BiomaskProductionBoardV24() {
  const [open,setOpen]=useState(false);
  const [q,setQ]=useState("");
  const [provenance,setProvenance]=useState<BiomaskProvenanceV24|"all">("all");
  const [sharedOnly,setSharedOnly]=useState(false);
  const masks=useMemo(()=>!open?[]:biomaskProductionQueryV24({
    name:q,...(provenance==="all"?{}:{provenance}),sharedOnly,
  }),[open,q,provenance,sharedOnly]);
  const count=BIOMASK_PRODUCTION_COUNTS_V24;
  return <details className={styles.statDetails} open={open}
    onToggle={event=>setOpen(event.currentTarget.open)}
    data-dev-biomask-production-v24>
    <summary>Biomasks · sources, fichiers et production 1:1 — {count.registered} identités sélectionnables</summary>
    {open && <>
      <p className={styles.warning}>
        Inventaire des masques actuellement sélectionnables, pas un chiffre de masques
        « manquants » réconcilié avec tous les DLC. L'image prévisualisée peut être
        une source, une approximation ou un asset partagé ; aucun lien public
        ne prouve un fichier présent, une silhouette officielle ou une animation
        certifiée. Le script d'audit V24 inspecte les fichiers de la branche.
      </p>
      <div className={styles.counts} data-biomask-counts-v24>
        <span>{count.referenceGuided} références guidées</span>
        <span>{count.preservedOriginal} originaux V3 conservés</span>
        <span>{count.conceptOriginal} concepts V133</span>
        <span>{count.clanOriginal} création originale supplémentaire</span>
        <span>{count.sourceFidelityCertified} biomasks certifiés 1:1 par cet audit</span>
      </div>
      <div className={styles.filters}>
        <label>Rechercher un biomask
          <input type="search" data-biomask-query-v24 value={q}
            placeholder="Scar, Wolf, Feral, Elder, Chopper…"
            onChange={event=>setQ(event.target.value)} />
        </label>
        <label>Origine / statut
          <select data-biomask-provenance-v24 value={provenance}
            onChange={event=>setProvenance(event.target.value as BiomaskProvenanceV24|"all")}>
            <option value="all">Toutes</option>
            {(Object.keys(categories) as BiomaskProvenanceV24[]).map(id=>
              <option value={id} key={id}>{categories[id]}</option>)}
          </select>
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={sharedOnly} onChange={event=>setSharedOnly(event.target.checked)} />
          Masques partageant une forme V3
        </label>
      </div>
      <p>{masks.length} identités correspondent aux filtres.</p>
      <div className={styles.list} data-biomask-entries-v24>
        {masks.map(mask=><article key={mask.id} className={styles.card}
          data-biomask-production-id-v24={mask.id}>
          <strong>{mask.label}</strong>
          <small>{mask.id} · {categories[mask.provenance]}</small>
          <p>Source : {mask.sourceWork}</p>
          {mask.originalSharedShapeId && <p>
            Forme visuelle actuelle héritée de {mask.originalSharedShapeId} :
            ce n'est pas encore une nouvelle coque indépendante.
          </p>}
          <p>Fidélité 1:1, pièce distincte et animation : non certifiées par cet inventaire.</p>
          <details>
            <summary>Chemins candidats et travaux à accomplir</summary>
            <p>Vignette candidate : <code>{mask.thumbnailPath}</code></p>
            <p>Calque de rig candidat : <code>{mask.rigPath}</code></p>
            <p>Vues : {mask.requiredViews.join(", ")}</p>
            <p>Animations : {mask.requiredMotions.join(", ")}</p>
            <ul>{mask.productionTasks.map(task=><li key={task}>{task}</li>)}</ul>
          </details>
        </article>)}
      </div>
    </>}
  </details>;
}
