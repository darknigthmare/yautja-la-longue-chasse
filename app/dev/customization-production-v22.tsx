"use client";

import { useMemo, useState } from "react";
import {
  customizationAssetQueueV22, customizationArtQueueSummaryV22,
  findCustomizationAssetTasksV22,
  type CustomizationArtKindV22, type CustomizationArtStageV22,
  type CustomizationArtStatusV22, type CustomizationArtTaskV22,
} from "../game/systems/customizationAssetQueueV22";
import styles from "./lore-inventory.module.css";

const categories: Record<CustomizationArtKindV22, string> = {
  acolyte: "Acolytes", companion: "Compagnons et personnages historiques",
  hound: "Chiens et harnais", mount: "Montures et sellerie",
  vehicle: "Véhicules et modules", "personal-ship": "Vaisseaux personnels",
  "clan-ship": "Clan Ship et salles", house: "Maisons et mobilier",
};
const stageLabels: Record<CustomizationArtStageV22, string> = {
  identity: "Identité et source", rig: "Gabarit / pivots",
  piece: "Pièces distinctes", animation: "Animation / VFX",
  integration: "Intégration et QA",
};
const statusLabels: Record<CustomizationArtStatusV22, string> = {
  "source-review": "Source à vérifier",
  "sprite-production": "Sprite / animation à produire",
  "technical-review": "Calibrage / contrôle technique",
};

/** Escaped for Excel-compatible CSV, without letting artist-supplied names
 * turn into spreadsheet formulas. No files are modified on the game server.
 */
export function customizationArtQueueCsvV22(jobs: readonly CustomizationArtTaskV22[]): string {
  const csvCell = (value: string): string => {
    const safe = /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const columns = ["ID", "Catégorie", "Personnage/objet", "Nom", "Étape",
    "Priorité", "Statut", "Travail", "Vue", "Source", "Image candidate", "1:1 certifié"];
  return [columns.map(csvCell).join(";"), ...jobs.map(job =>
    [job.id, job.kind, job.ownerId, job.ownerName, job.stage,
      job.priority, job.status, job.task, job.view, job.source,
      job.sourceAsset ?? "", "NON"].map(csvCell).join(";"))].join("\r\n");
}

export default function CustomizationProductionBoardV22() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<CustomizationArtKindV22 | "all">("all");
  const [stage, setStage] = useState<CustomizationArtStageV22 | "all">("all");
  const [status, setStatus] = useState<CustomizationArtStatusV22 | "all">("all");
  const [query, setQuery] = useState("");
  const jobs = useMemo(() => open ? customizationAssetQueueV22() : [], [open]);
  const summary = useMemo(() => customizationArtQueueSummaryV22(jobs), [jobs]);
  const filtered = useMemo(() => findCustomizationAssetTasksV22(jobs, {
    query,
    ...(kind === "all" ? {} : {kind}),
    ...(stage === "all" ? {} : {stage}),
    ...(status === "all" ? {} : {status}),
  }), [jobs, query, kind, stage, status]);

  const exportCsv = () => {
    if (!filtered.length) return;
    const blob = new Blob(["\ufeff" + customizationArtQueueCsvV22(filtered)], {
      type: "text/csv;charset=utf-8",
    });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "yautja-personnalisation-production-v22.csv";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  };

  return <details className={styles.statDetails} open={open}
    onToggle={event => setOpen(event.currentTarget.open)}
    data-dev-customization-art-queue-v22>
    <summary>Production 1:1 · pièces et animations par catégorie — {open
      ? summary.tickets + " contrôles" : "ouvrir l'inventaire V22"}</summary>
    {open && <>
      <p className={styles.warning}>
        Inventaire calculé depuis les vrais catalogues du jeu. Les tâches sont des
        contrôles de production, pas des fichiers créés. Un modèle présent en jeu,
        un visuel candidat ou un rig de secours ne prouve pas une fidélité 1:1.
        La certification reste à zéro jusqu&apos;à validation des sources, sprites,
        pivots, animations et intégrations sur les fichiers réels.
      </p>
      <div className={styles.counts} data-customization-art-summary-v22>
        <span>{summary.owners} sujets distincts</span>
        <span>{summary.tickets} tickets déterministes</span>
        <span>{summary.production} productions d&apos;images/animations à vérifier</span>
        <span>{summary.technicalReview} calibrages/recettes</span>
        <span>{summary.sourceReview} sources à examiner</span>
        <span>{summary.certified1to1} lots certifiés 1:1 dans ce nouvel audit</span>
      </div>
      <div className={styles.filters}>
        <label>Catégorie
          <select data-asset-kind-v22 value={kind}
            onChange={event => setKind(event.target.value as CustomizationArtKindV22 | "all")}>
            <option value="all">Toutes</option>
            {(Object.keys(categories) as CustomizationArtKindV22[]).map(id =>
              <option value={id} key={id}>{categories[id]} ({summary.byKind[id]})</option>)}
          </select>
        </label>
        <label>Étape
          <select data-asset-stage-v22 value={stage}
            onChange={event => setStage(event.target.value as CustomizationArtStageV22 | "all")}>
            <option value="all">Toutes</option>
            {(Object.keys(stageLabels) as CustomizationArtStageV22[]).map(id =>
              <option value={id} key={id}>{stageLabels[id]}</option>)}
          </select>
        </label>
        <label>État
          <select data-asset-status-v22 value={status}
            onChange={event => setStatus(event.target.value as CustomizationArtStatusV22 | "all")}>
            <option value="all">Tous les états</option>
            {(Object.keys(statusLabels) as CustomizationArtStatusV22[]).map(id =>
              <option value={id} key={id}>{statusLabels[id]}</option>)}
          </select>
        </label>
        <label>Rechercher un sujet ou un sprite
          <input type="search" data-asset-query-v22
            value={query} onChange={event => setQuery(event.target.value)}
            placeholder="Wolf, masques, moteur, saddle, Scar…" />
        </label>
      </div>
      <p data-asset-results-v22>
        {filtered.length} travaux correspondent aux filtres.
        {" "}L&apos;écran affiche les 120 premiers ; l&apos;export inclut toute la sélection.
      </p>
      <button type="button" disabled={!filtered.length} data-asset-export-csv-v22
        onClick={exportCsv}>Exporter les {filtered.length} travaux filtrés en CSV</button>
      {filtered.length === 0 && <p>Aucun travail correspondant.</p>}
      <div className={styles.list} data-customization-production-tickets-v22>
        {filtered.slice(0, 120).map(task => <article key={task.id}
          className={styles.card} data-customization-art-task-v22={task.id}>
          <strong>{task.ownerName}</strong>
          <small>{categories[task.kind]} · {task.priority} · {stageLabels[task.stage]}</small>
          <p>{task.task} · vue {task.view}</p>
          <small>{statusLabels[task.status]} · source : {task.source}</small>
          {task.sourceAsset && <small> · image candidate répertoriée, non certifiée</small>}
        </article>)}
      </div>
    </>}
  </details>;
}
