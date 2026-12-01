"use client";

import { useState } from "react";
import type { EarthFieldJournal } from "./systems/earthFieldJournal";
import { PATIENT_PAGES, patientPageRecovered } from "./systems/earthPatientDossier";
import { EarthSign } from "./EarthInstrumentsV210";
import sites from "./earthArchiveSitesV211.json";
import styles from "./EarthArchiveReadersV211.module.css";

const directory = "/game/interface/v211/terre/";
const mustang = sites.find(entry => entry.site === 15)!;

function AncientReader() {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(false);
  const [index, setIndex] = useState(false);
  return <details className={styles.reader} data-style="anciens" data-earth-ancient-record
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><EarthSign id="anciens" size={32} /><span>Registre des Anciens<small>Mustang · 1 relevé consigné · 20 sites</small></span></summary>
    {open && <div className={styles.body}>
      <figure className={styles.plate}>
        <img src={directory + (detail ? mustang.plate : "mustang-paroi.webp")} width="1200" height="800" decoding="async"
          alt={detail ? "Vue de la paroi gravée dans son abri sous roche." : "Entailles angulaires creusées dans la paroi ocre de la grotte."} />
        <figcaption><div><small>T-CT-15B · Mustang</small><h3>Les grottes peintes</h3></div>
          <p>La gravure originale est restée dans la grotte. Hanne Lund et ses notes sont intactes.</p></figcaption>
      </figure>
      <div className={styles.controls}>
        <button type="button" aria-pressed={detail} onClick={() => setDetail(!detail)}>{detail ? "Vue d’ensemble" : "Voir l’abri"}</button>
        <button type="button" aria-expanded={index} onClick={() => setIndex(!index)}>Les 20 sites</button>
      </div>
      {index && <ul className={styles.sites} aria-label="Sites du Registre des Anciens">{sites.map(site =>
        <li key={site.site} className={site.site === mustang.site ? styles.recovered : undefined}>
          <span>{site.region}</span><small>{site.site === mustang.site ? "Relevé consigné" : site.kind === "first-mark" ? "Première marque à déposer"
            : site.kind === "no-record" ? "Site récent · aucune chasse ancienne" : "Aucun relevé consigné"}</small>
        </li>)}</ul>}
    </div>}
  </details>;
}

type PatientPage = typeof PATIENT_PAGES[number];

function PatientReader({ recovered }: { recovered: PatientPage[] }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(false);
  const [selected, setSelected] = useState<PatientPage["id"]>(recovered[0].id);
  const [detail, setDetail] = useState(false);
  const page = recovered.find(entry => entry.id === selected) ?? recovered[0];
  const terminal = page === PATIENT_PAGES[0];
  const showTerminal = terminal && !detail;
  const count = recovered.length;
  return <details className={styles.reader} data-style="patient" data-earth-patient-record
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><EarthSign id="patient" size={32} /><span>Dossier du Patient
      <small>{count} feuillet{count > 1 ? "s rapportés" : " rapporté"} sur {PATIENT_PAGES.length}</small></span></summary>
    {open && <div className={styles.body}>
      <figure className={styles.plate} aria-live="polite">
        <img src={showTerminal ? directory + "patient-terminal.webp" : page.image} width="1200" height="800" decoding="async"
          alt={showTerminal ? "Le terminal ARGOS de la station d’écoute dans la mine." : page.alt} />
        <figcaption><div><small>{page.id} · {page.region} · {page.source}</small><h3>{page.title}</h3></div><p>{page.text}</p></figcaption>
      </figure>
      <div className={styles.controls}>
        {terminal && <button type="button" aria-pressed={detail} onClick={() => setDetail(!detail)}>
          {detail ? "Vue d’ensemble" : "Voir le feuillet"}</button>}
        <button type="button" aria-expanded={index} onClick={() => setIndex(!index)}>Les 8 feuillets</button>
      </div>
      {index && <ul className={styles.envelopes} aria-label="Emplacements du dossier">{PATIENT_PAGES.map((item, i) => {
        const found = recovered.includes(item);
        return <li key={item.id} className={found ? styles.recovered : undefined}>{found
          ? <button type="button" aria-pressed={item === page} onClick={() => { setSelected(item.id); setDetail(true); }}>
            <img src={item.image} alt="" width={80} height={56} loading="lazy" /><span>{item.region}</span><small>{item.title}</small></button>
          : <><img src={directory + "patient-enveloppe-" + String(i + 1).padStart(2, "0") + ".webp"} alt="" width={80} height={56} loading="lazy" />
            <span>{item.region}</span><small>Feuillet manquant</small></>}
        </li>;
      })}</ul>}
      {count === PATIENT_PAGES.length && <p className={styles.reward}>Dossier complet · Indice réduit de 10 à la dernière extraction, dans la limite de zéro.</p>}
    </div>}
  </details>;
}

export default function EarthArchiveReadersV211({ journal }: { journal: EarthFieldJournal }) {
  const ancient = journal.archives["T-CT-15B"];
  const recovered = PATIENT_PAGES.filter(page => patientPageRecovered(journal.archives, page.id));
  return <>
    {ancient?.stage === "archived" && ancient.completed.includes("gravures") && <AncientReader />}
    {recovered.length > 0 && <PatientReader recovered={recovered} />}
  </>;
}
