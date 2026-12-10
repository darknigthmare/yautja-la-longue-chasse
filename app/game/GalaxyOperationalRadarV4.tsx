"use client";

import { useMemo, useState } from "react";
import {
  galaxyRadarSummaryV4,
  type GalaxyRadarContactV4,
  type GalaxyRadarKindV4,
} from "./systems/galaxyOperationalRadarV4";
import { galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint } from "./galaxyFlight";
import styles from "./GalaxyOperationalRadarV4.module.css";

/**
 * SOURCE-GROUNDED radar, never an alternative encounter/mission writer.
 * Clicking "approach" only steers the existing flight simulator to the
 * actual orbital position. Missions, station entry and purchases continue
 * to require scans, epoch checks, an acquired ship and existing owners.
 */
const FILTERS: readonly [GalaxyRadarKindV4 | "all",string][] = [
  ["all","Tout"],
  ["hunt","Chasses"],
  ["archive","Biomasks"],
  ["station","Stations"],
  ["reserve","Réserves"],
  ["security","Zones armées"],
  ["signal","Signaux"],
  ["anomaly","Anomalies"],
];
const LABEL:Readonly<Record<GalaxyRadarKindV4,string>>={
  hunt:"Chasse physique",archive:"Mémoire biomask",station:"Port accostable",
  reserve:"Réserve",security:"Présence armée",signal:"Signal orbital",anomaly:"Anomalie",
};
const ICON:Readonly<Record<GalaxyRadarKindV4,string>>={
  hunt:"✦",archive:"⌁",station:"⬡",reserve:"◉",security:"⚑",signal:"⌖",anomaly:"◇",
};
const YEAR_STATUS:Readonly<Record<GalaxyRadarContactV4["era"],string>>={
  "no-era-rule":"Époque non restreinte",
  compatible:"Époque compatible",
  unconfirmed:"Époque à confirmer",
  "outside-era":"Hors de cette époque",
};

export default function GalaxyOperationalRadarV4({
  systemName,
  contacts,
  position,
  aspect,
  disabled,
  onApproach,
  onInspectBody,
}:{
  systemName:string;
  contacts:readonly GalaxyRadarContactV4[];
  position:GalaxyFlightPoint;
  aspect:number;
  disabled:boolean;
  onApproach:(contact:GalaxyRadarContactV4)=>void;
  onInspectBody?:(bodyId:string)=>void;
}) {
  const [filter,setFilter]=useState<GalaxyRadarKindV4|"all">("all");
  const [search,setSearch]=useState("");
  const q=search.trim().toLocaleLowerCase("fr");
  const shown=useMemo(()=>contacts.filter(item=>
    (filter==="all"||item.kind===filter) &&
    (!q||[item.title,item.detail,item.kind,item.id].some(value=>
      value.toLocaleLowerCase("fr").includes(q)))),
  [contacts,filter,q]);
  const summary=galaxyRadarSummaryV4(contacts);
  const positionValid=Number.isFinite(position.x)&&Number.isFinite(position.y) &&
    Number.isFinite(aspect)&&aspect>0;
  return <section className={styles.root} data-galaxy-operations-v4
    aria-labelledby="operational-radar-title">
    <div className={styles.header}>
      <div>
        <p className={styles.eyebrow}>Biomask · ordinateur de situation</p>
        <h2 id="operational-radar-title">Radar opérationnel — {systemName}</h2>
        <p>Les marqueurs correspondent aux registres du jeu. Approcher un lieu ne
          lance jamais une mission ni ne transfère un vaisseau automatiquement.</p>
      </div>
      <span className={styles.count}>{contacts.length} pistes classées</span>
    </div>
    <div className={styles.summary} aria-label="Activités référencées dans ce système">
      <span><strong>{summary.hunts}</strong> terrains</span>
      <span><strong>{summary.archives}</strong> archives</span>
      <span><strong>{summary.ports}</strong> ports</span>
      <span><strong>{summary.signals}</strong> signaux actifs</span>
      {summary.eraLocked>0&&<span><strong>{summary.eraLocked}</strong> restrictions d&apos;époque</span>}
    </div>
    <div className={styles.toolbar}>
      <div className={styles.filters} aria-label="Filtrer les points d'intérêt de la carte">
        {FILTERS.map(([id,label])=><button type="button" key={id}
          aria-pressed={filter===id} data-radar-filter={id}
          onClick={()=>setFilter(id)}>{label}</button>)}
      </div>
      <label className={styles.search}>
        Chercher une piste
        <input value={search} onChange={event=>setSearch(event.target.value)}
          placeholder="Station, proie, archive…" />
      </label>
    </div>
    <div className={styles.records}>
      {shown.length===0&&<p className={styles.empty}>Aucune piste de ce type dans le système cartographié.</p>}
      {shown.map(contact=>{
        const target=galaxyFlightPointFromMapPosition(contact.position,aspect);
        const near=positionValid&&isGalaxyFlightNear(position,target,5);
        const blockedEra=contact.era==="outside-era"||contact.era==="unconfirmed";
        return <article className={styles.record} data-radar-contact={contact.id}
          data-kind={contact.kind} data-era={contact.era} key={contact.id}>
          <div className={styles.glyph} aria-hidden="true">{ICON[contact.kind]}</div>
          <div className={styles.recordBody}>
            <strong>{contact.title}</strong>
            <small>{LABEL[contact.kind]} · {contact.count} entrée{contact.count>1?"s":""}
              {contact.threat!==null?" · Menace "+contact.threat+"/4":""}</small>
            <p>{contact.detail}</p>
            <small>{YEAR_STATUS[contact.era]} · {contact.bodyId ?
              contact.surveyed?"Corps déjà affiné":"Corps non affiné au scanner":"Balise orbitale existante"}
              {" · "}{near?"À portée":"Approche requise"}</small>
          </div>
          <div className={styles.actions}>
            <button type="button" data-radar-approach={contact.id}
              disabled={disabled||blockedEra||!contact.approachable||!positionValid}
              onClick={()=>onApproach(contact)}>
              {blockedEra?"Époque verrouillée":near?"Maintenir la position":"Tracer l'approche"}
            </button>
            {contact.bodyId&&onInspectBody&&<button type="button"
              disabled={disabled} onClick={()=>onInspectBody(contact.bodyId!)}>
              Dossier orbital
            </button>}
          </div>
        </article>;
      })}
    </div>
    <p className={styles.foot}>
      <strong>Important :</strong> les 30 mondes procéduraux de ClanWars ne
      possèdent pas tous de coordonnées de vol publiées dans le registre stellaire.
      Ils restent consultables dans l&apos;atlas, sans planète fictive ajoutée ici.
      Les archives biomask sont des simulations de proies, pas des victimes de film ressuscitées.
    </p>
  </section>;
}
