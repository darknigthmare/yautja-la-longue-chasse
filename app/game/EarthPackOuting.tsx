"use client";

import { useState } from "react";
import { EARTH_PACK_ORDERS, earthPackAtHome, earthPackInteraction, earthPackRecall, packStations, type PackSite } from "./systems/earthPackOuting";
import type { EarthFieldCommand, EarthFieldView } from "./systems/earthFieldContracts";
import { earthPackSprite } from "./earthPackSprites";
import styles from "./EarthPackOuting.module.css";

const art = "/game/interface/v212/terre-pack/";

export default function EarthPackOuting({site, view, blocked, send}: {
  site: PackSite; view: EarthFieldView; blocked: boolean; send(command: EarthFieldCommand): unknown;
}) {
  const pack = view.pack!;
  const [selected, setSelected] = useState<number | null>(null);
  const recruit = selected === null ? undefined : pack.members[selected];
  const interaction = earthPackInteraction(site, view);
  const recall = earthPackRecall(view);
  const stations = packStations(site);
  const count = pack.members.filter(member => member.trophy).length;
  return <section className={styles.panel} data-earth-field-active={site.id} aria-label={"Sortie du pack · " + site.region}>
    <header><div><small>{site.id} · Sortie de l’Adjutant</small><h2>{site.region}</h2></div><strong>{count} / {site.size} trophées</strong></header>
    <figure>
      <img className={styles.landscape} src={art + site.id.slice(5) + ".webp"} alt={site.quarry + " sur le terrain de chasse de " + site.region} />
      <figcaption><b>{site.quarry}</b><span>{pack.safePassage ? "Passage humain dégagé" : site.danger}</span></figcaption>
    </figure>
    <ol className={styles.trail} aria-label="Positions du meneur et des Unblooded">
      {stations.map((station, index) => <li key={station} aria-current={view.x === index ? "location" : undefined}>
        <span>{station}</span><small>{view.x === index ? "Adjutant" : ""}</small>
        <div className={styles.members}>{pack.members.map((member, n) => member.station === index &&
          <button type="button" key={n} className={styles.member} aria-pressed={selected === n}
            onClick={() => setSelected(selected === n ? null : n)} data-trophy={member.trophy} data-alert={pack.disobedient === n}
            aria-label={"Unblooded " + (n + 1) + (member.trophy ? ", trophée rapporté" : ", sans trophée")}>
            <img src={earthPackSprite(pack.order, member.station, view.x, count === site.size)} alt="" />
            <b>{n + 1}{member.trophy ? " ✓" : ""}</b>
          </button>)}</div>
      </li>)}
    </ol>
    {recruit && selected !== null && <figure className={styles.detail} aria-label="Unblooded observé">
      <img src={earthPackSprite(pack.order, recruit.station, view.x, count === site.size)} width={120} height={155} alt="" />
      <figcaption><strong>Unblooded {selected + 1}</strong><span>{stations[recruit.station]}</span>
        <span>{pack.disobedient === selected ? "Discipline rompue" : EARTH_PACK_ORDERS.find(order => order.id === pack.order)?.label}</span>
        <span>{recruit.trophy ? "Trophée rapporté" : "Sans trophée"}</span>
        <button type="button" onClick={() => setSelected(null)}>Fermer</button>
      </figcaption>
    </figure>}
    <div className={styles.orders} role="group" aria-label="Ordres au pack">{EARTH_PACK_ORDERS.map(order =>
      <button type="button" key={order.id} aria-pressed={order.id === pack.order}
        disabled={blocked || order.id === "encercler" && (!pack.safePassage || view.x !== 4)}
        onClick={() => send({kind: "pack-order", order: order.id})}>
        <img src={"/game/interface/v211/terre-protocoles/" + order.id + ".webp"} alt="" />
        <span><img src={"/game/interface/v210/earth-interface/" + order.id + ".webp"} alt="" />{order.label}</span>
      </button>)}</div>
    <p role="status">{view.lastEvent || (pack.disobedient !== null
      ? "Unblooded " + (pack.disobedient + 1) + " rompt la discipline. Interviens avant " + pack.warning + " tour(s)."
      : !pack.safePassage ? "Laisse les jeunes à couvert et rejoins seul le passage humain."
      : count < site.size ? "Rejoins la faune, donne l’ordre d’encercler et guide chaque prise."
      : "Rappelle les jeunes et reviens au dépôt avec tout le pack.")}</p>
    {pack.disobedient !== null && <p role="alert">
      {recall ? "Le jeune peut encore rejoindre le couvert à ton signal. Il faudra ensuite dégager le passage."
        : pack.warning === 1 ? "Trop tard pour le rappel. Interviens au passage dès ce tour ou replie le pack."
        : "Le jeune est hors de portée du signal. Rejoins le passage ou replie le pack."}
    </p>}
    <div className={styles.controls}>
      {recall && pack.disobedient !== null && <button disabled={blocked}
        onClick={() => send({kind: "interact", choice: recall})}>Rappeler Unblooded {pack.disobedient + 1}</button>}
      <button disabled={blocked || view.x <= 0} onClick={() => send({kind: "move", direction: "left"})}>Reculer</button>
      <button disabled={blocked || view.x >= (pack.safePassage ? 4 : 2)} onClick={() => send({kind: "move", direction: "right"})}>Avancer</button>
      <button disabled={blocked} onClick={() => send({kind: "wait"})}>Passer un tour</button>
      {interaction && <button disabled={blocked} onClick={() => send({kind: "interact"})}>{interaction}</button>}
      <button disabled={blocked || !earthPackAtHome(view)} onClick={() => send({kind: "extract"})}>Ramener le pack</button>
      <button disabled={blocked} onClick={() => send({kind: "withdraw"})}>Repli sans débrief</button>
    </div>
  </section>;
}
