"use client";

import { useState } from "react";
import { drayPlateStatus, EARTH_DRAY_CONTRACT } from "./systems/earthDrayGift";
import type { EarthFieldJournal } from "./systems/earthFieldJournal";
import styles from "./EarthArchiveReadersV211.module.css";

const gifts = [
  ["silex", "Pistolet à silex"], ["sabre", "Sabre"], ["plaque", "Plaque d’unité"],
  ["montre", "Montre à gousset"], ["carnet", "Carnet"],
] as const;

export default function EarthGiftIndexV211({ journal, blocked, onGive }: {
  journal?: EarthFieldJournal; blocked?: boolean; onGive?(): boolean;
} = {}) {
  const status = journal && drayPlateStatus(journal);
  const [open, setOpen] = useState(false);
  return <details className={styles.reader} data-earth-gift-index onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Les objets du don au guerrier</summary>
    {open && <div className={styles.body}>
      <p>Le don est un trophée humain ancien.</p>
      {onGive && <section aria-label="Gage de la salle des trophées">
        {status === "available" ? <>
          <p>Plaques d’Ossian Dray · Congo · {journal?.archives[EARTH_DRAY_CONTRACT]?.departureEra}. Mira les emportera à Norilsk.</p>
          <button type="button" className="alien-button" disabled={blocked} data-earth-gift-transfer="dray-plates"
            onClick={onGive}>Épargner Mira et lui donner les plaques · +40 honneur</button>
        </> : <p>{status === "undated" ? "Plaques de Dray au registre. Leur époque est inconnue." :
          status === "same-era" ? "Les plaques de Dray proviennent de l’époque de Mira." :
          status === "given" ? "Les plaques de Dray ont déjà été remises à Mira." :
          "Aucun trophée humain d’une époque antérieure n’est disponible pour ce don."}</p>}
      </section>}
      <ul className={styles.gifts}>{gifts.map(([id, label]) => <li key={id}>
        <img src={"/game/interface/v211/terre/gage-" + id + ".webp"} width={180} height={180} alt="" loading="lazy" />
        <span>{label}</span>
      </li>)}</ul>
    </div>}
  </details>;
}
