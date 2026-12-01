"use client";

import { useState } from "react";
import styles from "./EarthArchiveReadersV211.module.css";

const gifts = [
  ["silex", "Pistolet à silex"], ["sabre", "Sabre"], ["plaque", "Plaque d’unité"],
  ["montre", "Montre à gousset"], ["carnet", "Carnet"],
] as const;

export default function EarthGiftIndexV211() {
  const [open, setOpen] = useState(false);
  return <details className={styles.reader} data-earth-gift-index onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Les objets du don au guerrier</summary>
    {open && <div className={styles.body}>
      <p>Le don est un trophée humain ancien.</p>
      <ul className={styles.gifts}>{gifts.map(([id, label]) => <li key={id}>
        <img src={"/game/interface/v211/terre/gage-" + id + ".webp"} width={180} height={180} alt="" loading="lazy" />
        <span>{label}</span>
      </li>)}</ul>
    </div>}
  </details>;
}
