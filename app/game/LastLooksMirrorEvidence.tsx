"use client";
import { useState } from "react";
import styles from "./LastLooksMirrorEvidence.module.css";

const views = [
  { side: "mirror", button: "Examiner le rétroviseur", caption: "Dans la glace, Mara tient ses deux paumes ouvertes près de son visage. La bordure noire délimite le reflet." },
  { side: "edge", button: "Examiner le bord droit", caption: "À droite de la bordure, la manche porte le même damier que dans le premier plan. La lueur apparaît plus loin et l’arme reste hors champ." },
] as const;

export function LastLooksMirrorEvidence({ onIdentified }: { onIdentified: () => void }) {
  const [view, setView] = useState<number | null>(null);
  const [seen, setSeen] = useState([false, false]);
  const [message, setMessage] = useState("");
  const select = (index: number) => {
    setView(index);
    setSeen(current => current.map((done, i) => done || i === index));
    setMessage("");
  };
  return <fieldset className={styles.reader}>
    <legend>Le dernier plan d’Hekar</legend>
    <div className={styles.finder} data-view={view === null ? "full" : views[view].side}>
      <img src="/game/last-looks/regard-06-3.webp" alt="La conductrice dans le rétroviseur et une manche à damier à droite du miroir." />
    </div>
    <div className={styles.controls}>{views.map((entry, index) =>
      <button type="button" aria-pressed={view === index} key={entry.side} onClick={() => select(index)}>{entry.button}</button>
    )}</div>
    <p aria-live="polite">{view === null ? "La visière garde le dernier plan avant sa chute." : views[view].caption}</p>
    {seen.every(Boolean) && <div className={styles.controls}>
      <button type="button" onClick={() => setMessage("Mara apparaît dans le miroir. Le poignet qui tenait le gabarit dans le premier plan portait un damier.")}>Attribuer le gabarit à Mara</button>
      <button type="button" onClick={onIdentified}>Attribuer le gabarit au porteur du brassard</button>
    </div>}
    <p role="status">{message}</p>
  </fieldset>;
}
