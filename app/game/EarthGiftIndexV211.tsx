"use client";

import { useState } from "react";
import { EARTH_GIFT_IDS, EARTH_WARRIOR_GIFTS, earthWarriorGiftStatus, type EarthWarriorGiftId } from "./systems/earthWarriorGifts";
import type { EarthFieldJournal } from "./systems/earthFieldJournal";
import styles from "./EarthArchiveReadersV211.module.css";

const stateLabels = {
  absent: "Aucune prise scellée",
  undated: "Époque de provenance inconnue",
  "same-era": "Même époque que Mira",
  available: "Conservé dans la salle",
  given: "Remis à Mira",
};

export default function EarthGiftIndexV211({ journal, blocked, onGive }: {
  journal?: EarthFieldJournal; blocked?: boolean; onGive?(id: EarthWarriorGiftId): boolean;
} = {}) {
  const [open, setOpen] = useState(false);
  return <details className={styles.reader} data-earth-gift-index onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Les objets du don au guerrier</summary>
    {open && <div className={styles.body}>
      <p>{onGive ? "Épargne Mira et laisse-lui un trophée humain d’une époque antérieure. Elle repartira avec ton gage." : "Le don est un trophée humain ancien."}</p>
      <ul className={styles.gifts}>{EARTH_GIFT_IDS.map(id => {
        const gift = EARTH_WARRIOR_GIFTS[id];
        const status = journal && earthWarriorGiftStatus(journal, id);
        const era = journal?.archives[gift.source]?.departureEra;
        return <li key={id} data-earth-gift={id}>
          <img src={"/game/interface/v211/terre/gage-" + gift.sign + ".webp"} width={180} height={180} alt="" loading="lazy" />
          <strong>{gift.name}</strong>
          <small>{gift.region} · {gift.location}</small>
          {status && <small>{stateLabels[status]}{era && status !== "absent" ? " · " + era : ""}</small>}
          {status === "available" && onGive && !journal?.miraGift && !journal?.drayGift &&
            <button type="button" className="alien-button" disabled={blocked} data-earth-gift-transfer={id}
              onClick={() => onGive(id)}>Donner à Mira · +40 honneur</button>}
        </li>;
      })}</ul>
    </div>}
  </details>;
}
