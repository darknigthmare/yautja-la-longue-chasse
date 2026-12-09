"use client";

import { useMemo, useState } from "react";
import {
  BIOMASK_PRODUCTION_COUNTS_V24, biomaskProductionQueryV24,
  type BiomaskProvenanceV24,
} from "../game/systems/biomaskProductionV24";
import { PHG_MASK_SOURCE_COUNTS_V241, phgMaskSourceRequirementsV241,
  type MaskSourceRequirementKindV241 } from "../game/systems/biomaskSourceReconciliationV241";
import styles from "./lore-inventory.module.css";

const categories: Record<BiomaskProvenanceV24,string> = {
  "reference-guided":"Films, jeux ou figurines — référence guidée",
  "preserved-original":"Créations de clan avec silhouette V3 partagée",
  "concept-original":"Concepts originaux V133",
  "clan-original":"Créations originales du clan",
  "source-edition":"Éditions issues du registre de sources · fidélité à vérifier",
};

export default function BiomaskProductionBoardV24() {
  const [open,setOpen]=useState(false);
  const [q,setQ]=useState("");
  const [provenance,setProvenance]=useState<BiomaskProvenanceV24|"all">("all");
  const [sharedOnly,setSharedOnly]=useState(false);
  const [phgKind,setPhgKind]=useState<MaskSourceRequirementKindV241|"all">("all");
  const [fileStatus,setFileStatus]=useState<Record<string,"available"|"missing"|"unknown">>({});
  const [checking,setChecking]=useState(false);
  const masks=useMemo(()=>!open?[]:biomaskProductionQueryV24({
    name:q,...(provenance==="all"?{}:{provenance}),sharedOnly,
  }),[open,q,provenance,sharedOnly]);
  const count=BIOMASK_PRODUCTION_COUNTS_V24;
  const phgSourceQueue=useMemo(()=>!open?[]:phgMaskSourceRequirementsV241({
    ...(phgKind==="all"?{}:{kind:phgKind}),
  }),[open,phgKind]);
  const verifyDisplayed = async () => {
    if(checking || !masks.length)return;
    setChecking(true);
    const paths=[...new Set(masks.flatMap(mask=>[mask.thumbnailPath,mask.rigPath]))];
    try{
      // User-triggered, six files at a time: do not download hundreds of
      // previews or falsely count the SPA HTML fallback as a real image.
      for(let offset=0;offset<paths.length;offset+=6){
        const result=await Promise.all(paths.slice(offset,offset+6).map(async url=>{
          try{
            const response=await fetch(url,{method:"HEAD",cache:"no-store"});
            const contentType=(response.headers.get("content-type")??"").toLowerCase();
            return [url,response.ok && contentType.startsWith("image/") ? "available" : "missing"] as const;
          }catch{return [url,"unknown"] as const;}
        }));
        setFileStatus(current=>({...current,...Object.fromEntries(result)}));
      }
    }finally{setChecking(false);}
  };
  return <details className={styles.statDetails} open={open}
    onToggle={event=>setOpen(event.currentTarget.open)}
    data-dev-biomask-production-v24>
    <summary>Biomasks · sources, fichiers et production 1:1 — {count.registered} identités sélectionnables</summary>
    {open && <>
      <p className={styles.warning}>
        Inventaire des masques actuellement sélectionnables, pas un chiffre de masques
        « manquants » réconcilié avec tous les DLC. L’image prévisualisée peut être
        une source, une approximation ou un asset partagé ; aucun lien public
        ne prouve un fichier présent, une silhouette officielle ou une animation
        certifiée. Le script d’audit V24 inspecte les fichiers de la branche.
      </p>
      <div className={styles.counts} data-biomask-counts-v24>
        <span>{count.referenceGuided} références guidées</span>
        <span>{count.preservedOriginal} originaux V3 conservés</span>
        <span>{count.conceptOriginal} concepts V133</span>
        <span>{count.clanOriginal} création originale supplémentaire</span>
        <span>{count.sourceEditions} éditions de sources, non certifiées 1:1</span>
        <span>{count.hunterPresets} presets de personnages reliés</span>
        <span>{count.masksUsedByMultiplePresets} masques utilisés par plusieurs presets (à revoir)</span>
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
      <button type="button" disabled={checking||masks.length===0}
        data-biomask-verify-paths-v24 onClick={()=>void verifyDisplayed()}>
        {checking?"Vérification des fichiers visibles…":"Vérifier les fichiers des filtres"}
      </button>
      <p>Les résultats « accessible » ne vérifient que le chemin HTTP et le type d’image.
        Seul l’audit hors navigateur vérifie la transparence, l’empreinte et la taille réelle.</p>

      <details className={styles.statDetails} data-dev-phg-mask-source-v241>
        <summary>Sources PHG à réconcilier · {PHG_MASK_SOURCE_COUNTS_V241.geometry} formes,
          {" "}{PHG_MASK_SOURCE_COUNTS_V241.tint} teintes,
          {" "}{PHG_MASK_SOURCE_COUNTS_V241.warpaint} peintures de guerre,
          {" "}{PHG_MASK_SOURCE_COUNTS_V241.compatibility} règles de compatibilité</summary>
        <p>Les catégories officielles restent séparées : les peintures et études V132 ne créent pas
          de nouveaux biomasks jouables. Aucun élément de cette liste ne certifie une image 1:1.</p>
        <label>Catégorie PHG
          <select data-phg-mask-source-filter-v241 value={phgKind}
            onChange={event=>setPhgKind(event.target.value as MaskSourceRequirementKindV241|"all")}>
            <option value="all">Toutes</option>
            <option value="geometry">Nouvelles formes documentées</option>
            <option value="tint">Teintes de masque</option>
            <option value="warpaint">Peintures de guerre</option>
            <option value="compatibility">Compatibilité</option>
          </select>
        </label>
        <div className={styles.list}>
          {phgSourceQueue.map(entry=><article key={entry.id} className={styles.card}
            data-phg-source-id-v241={entry.id}>
            <strong>{entry.label}</strong>
            <small>{entry.category} · {entry.sourceId}</small>
            <p>{entry.sourceEvidence}</p>
            <p>{entry.nextAction}</p>
            {entry.conceptStudyMaskId && <p>Étude originale liée : {entry.conceptStudyMaskId}.
              Ce n’est pas un modèle officiel PHG certifié.</p>}
            {entry.nativeMaskId && <p>Masque du jeu concerné : {entry.nativeMaskId}.</p>}
            <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">
              Voir la source PHG
            </a>
          </article>)}
        </div>
      </details>

      <div className={styles.list} data-biomask-entries-v24>
        {masks.map(mask=><article key={mask.id} className={styles.card}
          data-biomask-production-id-v24={mask.id}>
          <strong>{mask.label}</strong>
          <small>{mask.id} · {categories[mask.provenance]}</small>
          <p>Source : {mask.sourceWork}</p>
          {mask.sourceEdition && <p>Édition : {mask.sourceEdition.label} ({mask.sourceEdition.edition}).</p>}
          {mask.sourceUrl && <a href={mask.sourceUrl} target="_blank" rel="noopener noreferrer">
            Voir la source de l’édition
          </a>}
          {!!mask.usedByPresetIds.length && <p>
            Utilisations en fiches de chasseurs : {mask.usedByPresetIds.join(", ")}.
            {mask.multiplePresetUsers?" Masque partagé par plusieurs profils : identité visuelle à vérifier, pas une faute canonique démontrée.":""}
          </p>}
          {mask.originalSharedShapeId && <p>
            Forme visuelle actuelle héritée de {mask.originalSharedShapeId} :
            ce n’est pas encore une nouvelle coque indépendante.
          </p>}
          <p>Fidélité 1:1, pièce distincte et animation : non certifiées par cet inventaire.</p>
          <details>
            <summary>Chemins candidats et travaux à accomplir</summary>
            <p>Vignette candidate : <code>{mask.thumbnailPath}</code></p>
            <p>Calque de rig candidat : <code>{mask.rigPath}</code></p>
            <p data-biomask-file-readiness-v24={mask.id}>
              Vignette : {fileStatus[mask.thumbnailPath]??"non vérifiée"}.
              {" "}Calque : {fileStatus[mask.rigPath]??"non vérifié"}.
            </p>
            <p>Vues : {mask.requiredViews.join(", ")}</p>
            <p>Animations : {mask.requiredMotions.join(", ")}</p>
            <ul>{mask.productionTasks.map(task=><li key={task}>{task}</li>)}</ul>
          </details>
        </article>)}
      </div>
    </>}
  </details>;
}
