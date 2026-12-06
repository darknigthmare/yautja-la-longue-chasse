"use client";

import { useId, useState } from "react";
import styles from "./LastLooksStoneTrack.module.css";

const stations = ["Pente de gravier", "Socle de la sentinelle", "Dalle des Pierres Levées"];
const views = [
  ["Le gravier tremble au pied de la pente.", "Un caillou traverse le champ et roule jusqu’en bas.", "Le rai revient sur le creux. Le caillou n’a laissé qu’un trait dans la poussière."],
  ["Le rai de la sentinelle quitte le bord de la colonne.", "Une ombre fine tourne autour du socle avec le rai.", "L’ombre revient au même joint. Aucune poussière ne s’est levée à son passage."],
  ["La poussière repose entre les deux stèles.", "Une pierre saute dans le rai. Quelque chose bouge encore derrière elle.", "Une patte repousse la poussière. Trois traits longs et un quatrième très court se dessinent vers la passe."],
];

export function LastLooksStoneTrack({ onTracked }: { onTracked: () => void }) {
  const [station, setStation] = useState(0);
  const [pass, setPass] = useState(0);
  const [result, setResult] = useState("");
  const label = useId();
  return <fieldset className={styles.scope}><legend>Au ras de la dalle</legend>
    <div className={styles.view} role="img" aria-label={views[station][pass]}
      style={{ backgroundPositionX: (station * 50) + "%" }}>
      <span className={styles.ray} style={{ left: (12 + pass * 33) + "%" }} />
      {station === 2 && pass === 2 && <span aria-hidden="true" className={styles.track}><i/><i/><i/><i/></span>}
    </div>
    <label id={label}>Orientation du masque · {stations[station]}</label>
    <input type="range" min="0" max="2" step="1" value={station} aria-labelledby={label} aria-valuetext={stations[station]}
      onChange={e => { setStation(Number(e.currentTarget.value)); setPass(0); setResult(""); }} />
    <p aria-live="polite">{views[station][pass]}</p>
    <button type="button" onClick={() => { setPass((pass + 1) % 3); setResult(""); }}>
      {pass < 2 ? "Laisser passer le rai" : "Reprendre l’observation"}
    </button>
    <button type="button" onClick={() => {
      if (station === 2 && pass === 2) onTracked();
      else setResult(pass < 2 ? "Tésha reste au socle. Le bruit ne lui indique pas encore de quel côté la bête repart."
        : station === 0 ? "La trace du gravier finit dans le creux. Le rôdeur est ressorti ailleurs." : "Le socle porte l’ombre de la lampe. À tes pieds, le joint continue vers la dalle.");
    }}>Montrer la piste à Tésha</button>
    <p role="status">{result}</p>
  </fieldset>;
}
