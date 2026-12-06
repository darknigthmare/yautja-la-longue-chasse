"use client";

import { useId, useState } from "react";
import { BIOMASK_EDITIONS, BIOMASK_VIEW_LABELS, findBiomaskEdition } from "./biomaskEditions.ts";
import type { BiomaskId } from "./types";
import styles from "./BiomaskEditions.module.css";

const models = BIOMASK_EDITIONS.filter((entry, index, entries) =>
  entries.findIndex(other => other.id === entry.id) === index);

const modelGroups = [
  { prefix: "phg-", label: "Predator: Hunting Grounds" },
  { prefix: "legacy-", label: "Jeux vidéo" },
  { prefix: "comics-", label: "Bandes dessinées" },
  { prefix: "film-", label: "Films et animation" },
  { prefix: "figure-", label: "Figurines" },
  { prefix: "archive-", label: "Études d’archives équipables" },
].map(group => ({ ...group, models: models.filter(model => model.id.startsWith(group.prefix)) }));

export default function BiomaskEditions({ equipped, onEquip }: {
  equipped: BiomaskId | null;
  onEquip: (id: BiomaskId) => void;
}) {
  const fieldId = useId();
  const equippedEdition = findBiomaskEdition(equipped);
  const [selection, setSelection] = useState<string | null>(null);
  const [angle, setAngle] = useState("F");
  const edition = BIOMASK_EDITIONS.find(item => item.key === selection)
    ?? equippedEdition ?? BIOMASK_EDITIONS[0];
  if (!edition) return null;
  const variants = BIOMASK_EDITIONS.filter(item => item.id === edition.id);
  const frame = edition.views.find(item => item.view === angle) ?? edition.views[0];
  if (!frame) return null;

  return <details className={styles.inspector}>
    <summary>Examiner les éditions de biomasks</summary>
    <div className={styles.body}>
      <label htmlFor={fieldId}>Modèle</label>
      <select id={fieldId} value={edition.id} onChange={event => {
        const next = BIOMASK_EDITIONS.find(item => item.id === event.currentTarget.value);
        if (next) setSelection(next.key);
      }}>
        {modelGroups.filter(group => group.models.length > 0).map(group =>
          <optgroup label={group.label} key={group.prefix}>
            {group.models.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </optgroup>)}
      </select>
      <div className={styles.controls} role="group" aria-label="Édition">
        {variants.map(item => <button type="button" key={item.key}
          aria-pressed={item.key === edition.key} onClick={() => setSelection(item.key)}>
          {item.editionLabel}
        </button>)}
      </div>
      <figure>
        <img alt={`${edition.label}, ${edition.editionLabel}, ${BIOMASK_VIEW_LABELS[frame.view] ?? frame.view}`}
          src={frame.file} loading="lazy" decoding="async" />
        <figcaption>{frame.notes}</figcaption>
      </figure>
      {edition.views.length > 1 && <div className={styles.controls} role="group" aria-label="Vue du masque">
        {edition.views.map(item => <button key={item.view} type="button" aria-pressed={item.view === frame.view}
          onClick={() => setAngle(item.view)}>{BIOMASK_VIEW_LABELS[item.view] ?? item.view}</button>)}
      </div>}
      <div className={styles.controls}>
        {edition.face && edition.placement && <button type="button" disabled={equipped === edition.key}
          onClick={() => onEquip(edition.key)}>{equipped === edition.key ? "Édition équipée" : "Équiper cette édition"}</button>}
        {(frame.source || edition.source) && <a href={frame.source || edition.source} target="_blank" rel="noreferrer">{edition.work || "Référence visuelle"}</a>}
      </div>
    </div>
  </details>;
}
