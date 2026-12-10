"use client";

import { useState } from "react";
import styles from "./LastLooksOutlawConvoy.module.css";

const stops = ["Creux du chemin", "Premier pilier", "Pierre fendue", "Dernier pilier", "Porte basse"];
const gaps = ["", "au pied de la balise", "devant la pierre fendue", "sous la corniche", "au seuil du refuge"];
const wheel = ["Vers la balise", "Entre les deux premiers piliers", "Au milieu des piliers", "Entre la corniche et la porte", "Contre la porte"];

function lit(passage: number, plate: number) {
  return Math.abs(passage - plate) <= 1;
}

export function LastLooksOutlawConvoy({ onSheltered }: { onSheltered: () => void }) {
  const [position, setPosition] = useState(0);
  const [plate, setPlate] = useState(4);
  const [report, setReport] = useState("Selka a couché les petits dans la dernière natte. Depuis la porte, tu tiens le bout de rappel.");

  function haul(length: number) {
    let next = position;
    const destination = Math.min(position + length, stops.length - 1);
    while (next < destination && lit(next + 1, plate)) next++;
    setPosition(next);
    if (next === stops.length - 1) {
      setReport("La natte franchit le dernier retour de pierre. Une petite main passe sous la porte et cherche la tienne.");
    } else if (next === position) {
      setReport("Selka sent la traction mais garde le timon contre la pierre. Le trait de plasma marque le sol " + gaps[next + 1] + ", hors de la lueur de l’écran.");
    } else if (next < destination) {
      setReport("La natte passe jusqu’à « " + stops[next] + " ». Au passage suivant, la dalle est sombre. Selka cale le timon sous le rebord et te rend du mou.");
    } else {
      setReport("Un éclat se disperse sur l’écran. Selka conduit la natte jusqu’à « " + stops[next] + " » puis la retient contre la pierre.");
    }
  }

  return <fieldset className={styles.convoy}>
    <legend>Ramener la natte sous l’écran</legend>
    <p>La roue de Thorr fait glisser un écran d’éboulis devant les piliers. Sous sa lueur, le plasma se disperse. D’un abri au suivant, Selka attend que tu reprennes le bout pour avancer.</p>
    <div className={styles.track} aria-hidden="true">
      {stops.map((stop, i) => <div key={stop} className={styles.bay} data-lit={i > 0 && lit(i, plate)} data-here={i === position}>
        <span className={styles.arch} />
        {i === position && <span className={styles.sled} />}
        <span>{stop}</span>
      </div>)}
    </div>
    <p><strong>La natte</strong> · {stops[position]}.</p>
    {position < stops.length - 1 ? <>
      <label className={styles.wheel}>Roue de l’écran · {wheel[plate]}
        <input type="range" min={0} max={4} step={1} value={plate} aria-label="Roue de l’écran" aria-valuetext={wheel[plate]}
          onChange={event => setPlate(Number(event.currentTarget.value))} />
      </label>
      <p aria-live="polite">La lueur porte {gaps.filter((_, i) => i > 0 && lit(i, plate)).join(" et ")}.</p>
      <div className={styles.commands}>
        <button type="button" onClick={() => haul(1)}>Rappeler la natte d’un abri</button>
        <button type="button" onClick={() => haul(2)}>Reprendre deux longueurs de bout</button>
      </div>
    </> : <button type="button" onClick={onSheltered}>Saisir la main et fermer la porte</button>}
    <p role="status">{report}</p>
  </fieldset>;
}
