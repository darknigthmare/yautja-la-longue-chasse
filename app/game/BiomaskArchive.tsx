"use client";

import { useEffect, useId, useState } from "react";
import styles from "./BiomaskEditions.module.css";

interface ArchiveModel {
  id: string; label: string; category: string; provenance: string; work: string;
  source: string; aliases: string[]; editions: {label: string; file: string}[];
}

const normalize = (value: string) => value.toLocaleLowerCase("fr")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function BiomaskArchive() {
  const [open, setOpen] = useState(false);
  const [models, setModels] = useState<ArchiveModel[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [id, setId] = useState("");
  const [edition, setEdition] = useState(0);
  const uid = useId();

  useEffect(() => {
    if (!open || models) return;
    const controller = new AbortController();
    fetch("/game/customisation/biomasks/archives.json", {signal: controller.signal})
      .then(response => {
        if (!response.ok) throw Error(String(response.status));
        return response.json() as Promise<ArchiveModel[]>;
      })
      .then(items => { if (!controller.signal.aborted) setModels(items); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [open, models, retry]);

  const filtered = (models ?? []).filter(model => (!category || model.category === category)
    && normalize([model.label, model.work, ...model.aliases].join(" ")).includes(normalize(query.trim())));
  const model = filtered.find(item => item.id === id) ?? filtered[0];
  const frame = model?.editions[edition] ?? model?.editions[0];
  return <details className={styles.inspector} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Archives des biomasks par support</summary>
    {open && <div className={styles.body}>
      {!models && (failed ? <button type="button" onClick={() => { setFailed(false); setRetry(value => value + 1); }}>
        Recharger les archives
      </button> : <span role="status">Chargement des archives…</span>)}
      {models && <>
        <label htmlFor={uid + "-category"}>Support de référence</label>
        <select id={uid + "-category"} value={category} onChange={event => setCategory(event.currentTarget.value)}>
          <option value="">Tous les supports</option>
          {Array.from(new Set(models.map(item => item.category))).map(value => <option key={value}>{value}</option>)}
        </select>
        <label htmlFor={uid + "-search"}>Nom, œuvre ou alias</label>
        <input id={uid + "-search"} type="search" value={query} onChange={event => setQuery(event.currentTarget.value)} />
        <span role="status">{filtered.length} / {models.length} entrées de référence</span>
        {model && frame && <>
          <label htmlFor={uid + "-model"}>Modèle et référence</label>
          <select id={uid + "-model"} value={model.id} onChange={event => setId(event.currentTarget.value)}>
            {filtered.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
          </select>
          <div className={styles.controls} role="group" aria-label="Rendu de l’archive">
            {model.editions.map((variant, i) => <button type="button" key={variant.label}
              aria-pressed={frame === variant} onClick={() => setEdition(i)}>{variant.label}</button>)}
          </div>
          <figure>
            <img src={frame.file} alt={model.label + " · " + frame.label} loading="lazy" decoding="async" />
            <figcaption>{model.provenance} · {model.work}</figcaption>
          </figure>
          {model.aliases.length > 0 && <span>Alias du catalogue · {model.aliases.join(", ")}</span>}
          <a href={model.source} target="_blank" rel="noreferrer">Consulter la référence</a>
        </>}
      </>}
    </div>}
  </details>;
}
