"use client";

import { EARTH_PACK_ORDERS, earthPackAtHome, earthPackInteraction, packStations, type PackSite } from "./systems/earthPackOuting";
import type { EarthFieldCommand, EarthFieldView } from "./systems/earthFieldContracts";
import styles from "./EarthPackOuting.module.css";

const art = "/game/interface/v212/terre-pack/";

export default function EarthPackOuting({site, view, blocked, send}: {
  site: PackSite; view: EarthFieldView; blocked: boolean; send(command: EarthFieldCommand): unknown;
}) {
  const pack = view.pack!;
  const interaction = earthPackInteraction(site, view);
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
          <span key={n} className={styles.member} data-trophy={member.trophy} data-alert={pack.disobedient === n}
            aria-label={"Unblooded " + (n + 1) + (member.trophy ? ", trophée rapporté" : ", sans trophée")}>
            <img src={art + (pack.order === "encercler" && index === 4 || count === site.size ? "unblooded-w.webp" : "unblooded-e.webp")} alt="" />
            <b>{n + 1}{member.trophy ? " ✓" : ""}</b>
          </span>)}</div>
      </li>)}
    </ol>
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
    <div className={styles.controls}>
      <button disabled={blocked || view.x <= 0} onClick={() => send({kind: "move", direction: "left"})}>Reculer</button>
      <button disabled={blocked || view.x >= (pack.safePassage ? 4 : 2)} onClick={() => send({kind: "move", direction: "right"})}>Avancer</button>
      <button disabled={blocked} onClick={() => send({kind: "wait"})}>Passer un tour</button>
      {interaction && <button disabled={blocked} onClick={() => send({kind: "interact"})}>{interaction}</button>}
      <button disabled={blocked || !earthPackAtHome(view)} onClick={() => send({kind: "extract"})}>Ramener le pack</button>
      <button disabled={blocked} onClick={() => send({kind: "withdraw"})}>Repli sans débrief</button>
    </div>
  </section>;
}
