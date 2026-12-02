"use client";

import { useState } from "react";
import type { EarthFieldJournal } from "./systems/earthFieldJournal";
import { PATIENT_PAGES, patientPageRecovered } from "./systems/earthPatientDossier";
import { EarthSign } from "./EarthInstrumentsV210";
import { ANCIENT_MARK_COUNT, ANCIENT_SITES as sites, ancientContractId, ancientMarkRecovered } from "./systems/earthAncientRegister";
import styles from "./EarthArchiveReadersV211.module.css";

const directory = "/game/interface/v211/terre/";
type AncientSite = typeof sites[number];

export function EarthAncientFind({ contractId }: { contractId: string }) {
  const site = sites.find(entry => entry.kind !== "no-record" && ancientContractId(entry.site) === contractId);
  if (!site) return null;
  return <figure className={styles.find} data-earth-ancient-find={site.site}>
    <img src={directory + site.plate} alt={site.alt} width={112} height={112} decoding="async" />
    <figcaption><small>Registre des Anciens</small>
      {site.kind === "first-mark" ? "Cette coque attend ta première marque." : site.mark.split(" (")[0]}
    </figcaption>
  </figure>;
}

function siteStatus(site: AncientSite, found: boolean) {
  if (site.kind === "no-record") return "Site récent · aucune chasse ancienne";
  if (site.kind === "first-mark") return found ? "Première marque déposée" : "Première marque à déposer";
  return found ? "Relevé consigné" : "Marque à retrouver";
}

function AncientReader({ recovered }: { recovered: AncientSite[] }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(false);
  const [selected, setSelected] = useState(recovered[0].site);
  const [shelter, setShelter] = useState(false);
  const site = sites.find(entry => entry.site === selected && (recovered.includes(entry) || entry.kind === "no-record")) ?? recovered[0];
  const closeup = site.site === 15 && !shelter;
  const count = recovered.length;
  return <details className={styles.reader} data-style="anciens" data-earth-ancient-record
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><EarthSign id="anciens" size={32} /><span>Registre des Anciens
      <small>{count} marque{count > 1 ? "s consignées" : " consignée"} sur {ANCIENT_MARK_COUNT} · {sites.length} sites</small></span></summary>
    {open && <div className={styles.body}>
      <figure className={styles.plate} aria-live="polite">
        <img src={directory + (closeup ? "mustang-paroi.webp" : site.plate)} width={closeup ? 1200 : 610} height={closeup ? 800 : 610}
          decoding="async" alt={closeup ? "Entailles angulaires creusées dans la paroi ocre de la grotte." : site.alt} />
        <figcaption><div><small>{site.kind === "no-record" ? "Fiche de site" : ancientContractId(site.site)} · {site.region}</small>
          <h3>{site.title ?? site.region}</h3></div><div><p>{site.story}</p>
          {site.kind === "historical" && <p className={styles.mark}>Marque · {site.mark}</p>}
          {site.site === 15 && <p>La paroi gravée est restée intacte dans la grotte.</p>}
          {site.kind === "first-mark" && <p className={styles.mark}>Ta marque ouvre le registre de ce site.</p>}</div></figcaption>
      </figure>
      <div className={styles.controls}>
        {site.site === 15 && <button type="button" aria-pressed={shelter} onClick={() => setShelter(!shelter)}>
          {shelter ? "Voir la paroi gravée" : "Voir l’abri"}</button>}
        <button type="button" aria-expanded={index} onClick={() => setIndex(!index)}>Les 20 sites</button>
      </div>
      {index && <ul className={styles.sites} aria-label="Sites du Registre des Anciens">{sites.map(entry => {
        const found = recovered.includes(entry);
        return <li key={entry.site} className={found ? styles.recovered : undefined}>
          {found || entry.kind === "no-record"
            ? <button type="button" aria-pressed={entry === site} onClick={() => { setSelected(entry.site); setShelter(false); }}>
                <img src={directory + entry.plate} alt="" width={64} height={64} loading="lazy" decoding="async" />
                <span>{entry.region}<small>{siteStatus(entry, found)}</small></span>
              </button>
            : <><span>{entry.region}</span><small>{siteStatus(entry, false)}</small></>}
        </li>;
      })}</ul>}
      {count === ANCIENT_MARK_COUNT && <p className={styles.reward}>
        Les 19 marques sont consignées. Norilsk est le vingtième site et ne possède aucune chasse ancienne.
        L’Ancien remet son arme et inscrit son entrée à vingt marques.
      </p>}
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
  const ancient = sites.filter(site => ancientMarkRecovered(journal.archives, site.site));
  const recovered = PATIENT_PAGES.filter(page => patientPageRecovered(journal.archives, page.id));
  return <>
    {ancient.length > 0 && <AncientReader recovered={ancient} />}
    {recovered.length > 0 && <PatientReader recovered={recovered} />}
  </>;
}
