"use client";

import { useState } from "react";
import type { EarthFieldJournal } from "./systems/earthFieldJournal";
import { EarthSign } from "./EarthInstrumentsV210";
import sites from "./earthArchiveSitesV211.json";
import styles from "./EarthArchiveReadersV211.module.css";

const directory = "/game/interface/v211/terre/";
const mustang = sites.find(entry => entry.site === 15)!;

const plates = {
  anciens: {
    collection: "Registre des Anciens", place: "Mustang", title: "Les grottes peintes", contract: "T-CT-15B",
    src: "mustang-paroi.webp", alt: "Entailles angulaires creusées dans la paroi ocre de la grotte.",
    detail: mustang.plate, detailAlt: "Vue de la paroi gravée dans son abri sous roche.",
    detailLabel: "Voir l’abri", caption: "La gravure originale est restée dans la grotte. Hanne Lund et ses notes sont intactes.",
    count: "1 relevé consigné · 20 sites",
  },
  patient: {
    collection: "Dossier du Patient", place: "Nouvelle-Guinée", title: "Le feuillet de la mine", contract: "T-CT-09C",
    src: "patient-terminal.webp", alt: "Le feuillet est ouvert sur l’écran vert du terminal ARGOS de la mine.",
    detail: "patient-feuillet.webp", detailAlt: "Détail de l’affichage monochrome du feuillet copié sur le terminal.",
    detailLabel: "Voir le feuillet", caption: "Copie rapportée de la station d’écoute ARGOS, dans la mine abandonnée.",
    count: "1 feuillet rapporté sur 8",
  },
} as const;

const pendingEnvelopes = [
  "patient-enveloppe-02.webp", "patient-enveloppe-03.webp", "patient-enveloppe-04.webp", "patient-enveloppe-05.webp",
  "patient-enveloppe-06.webp", "patient-enveloppe-07.webp", "patient-enveloppe-08.webp",
];

function ArchiveContents({ kind }: { kind: keyof typeof plates }) {
  if (kind === "patient") return <ul className={styles.envelopes} aria-label="Emplacements du dossier">
    <li className={styles.recovered}><img src={directory + "patient-feuillet.webp"} alt="" width={80} height={56} loading="lazy" /><span>Nouvelle-Guinée<small>Feuillet rapporté</small></span></li>
    {pendingEnvelopes.map(src => <li key={src}><img src={directory + src} alt="" width={80} height={56} loading="lazy" /><small>Feuillet manquant</small></li>)}
  </ul>;
  return <ul className={styles.sites} aria-label="Sites du Registre des Anciens">{sites.map(site => <li key={site.site} className={site.site === mustang.site ? styles.recovered : undefined}>
    <span>{site.region}</span><small>{site.site === mustang.site ? "Relevé consigné" : site.kind === "first-mark" ? "Première marque à déposer" : site.kind === "no-record" ? "Site récent · aucune chasse ancienne" : "Aucun relevé consigné"}</small>
  </li>)}</ul>;
}

function ArchiveReader({ kind }: { kind: keyof typeof plates }) {
  const plate = plates[kind];
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(false);
  const [index, setIndex] = useState(false);
  return <details className={styles.reader} data-style={kind}
    data-earth-ancient-record={kind === "anciens" || undefined} data-earth-patient-record={kind === "patient" || undefined}
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><EarthSign id={kind} size={32} /><span>{plate.collection}<small>{plate.place} · {plate.count}</small></span></summary>
    {open && <div className={styles.body}>
      <figure className={styles.plate}>
        <img src={directory + (detail ? plate.detail : plate.src)} width="1200" height="800" alt={detail ? plate.detailAlt : plate.alt} decoding="async" />
        <figcaption><div><small>{plate.contract} · {plate.place}</small><h3>{plate.title}</h3></div><p>{plate.caption}</p></figcaption>
      </figure>
      <div className={styles.controls}>
        <button type="button" aria-pressed={detail} onClick={() => setDetail(!detail)}>{detail ? "Vue d’ensemble" : plate.detailLabel}</button>
        <button type="button" aria-expanded={index} onClick={() => setIndex(!index)}>{kind === "anciens" ? "Les 20 sites" : "Les 8 feuillets"}</button>
      </div>
      {index && <ArchiveContents kind={kind} />}
    </div>}
  </details>;
}

export default function EarthArchiveReadersV211({ journal }: { journal: EarthFieldJournal }) {
  const ancient = journal.archives["T-CT-15B"];
  const patient = journal.archives["T-CT-09C"];
  return <>
    {ancient?.stage === "archived" && ancient.completed.includes("gravures") && <ArchiveReader kind="anciens" />}
    {patient?.stage === "archived" && patient.completed.includes("patient") && <ArchiveReader kind="patient" />}
  </>;
}
