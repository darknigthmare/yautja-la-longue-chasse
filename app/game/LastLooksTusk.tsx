"use client";

import { useState } from "react";
import styles from "./LastLooksTusk.module.css";

const pieces = [
  { id: "steel", name: "Dent d’acier", views: [
    "La pointe de métal renvoie un éclat blanc.",
    "Une strie droite apparaît à mi-hauteur du métal.",
    "Deux stries de même longueur traversent le talon d’acier d’un bord à l’autre.",
  ] },
  { id: "tusk", name: "Défense de sanglier", views: [
    "La pointe lisse accroche la lumière du rail.",
    "Le flanc se courbe. Le bout d’une entaille apparaît près du lien rompu.",
    "À la racine, une entaille longue rejoint une courte. Une écaille manque au bout du trait court.",
  ] },
] as const;

const faces = ["Pointe vers la lumière", "Flanc vers la lumière", "Base vers la lumière"];

function Notches() {
  return <span className={styles.notches} aria-hidden="true"><i /><i /><b /></span>;
}

export function LastLooksTusk({ onMatched }: { onMatched: () => void }) {
  const [pieceIndex, setPieceIndex] = useState(0);
  const [face, setFace] = useState(0);
  const [feedback, setFeedback] = useState("");
  const piece = pieces[pieceIndex];

  function present() {
    if (face < 2) {
      setFeedback("Rolk avance la main pour reprendre son lien. Dans cette lumière, les chasseurs n’ont pas vu les deux traits. Tu peux présenter une autre face.");
    } else if (piece.id === "steel") {
      setFeedback("Les deux stries continuent jusqu’au bord. Un chasseur emboîte l’acier dans le mors, puis te le rend. Rolk maintient sa revendication.");
    } else {
      onMatched();
    }
  }

  return <fieldset className={styles.tool}>
    <legend>La prise au bord du rail</legend>
    <figure className={styles.fragment}>
      <span className={styles.record} aria-hidden="true"><Notches /></span>
      <figcaption>Dernier plan de Tarvek. Un trait long rejoint un trait court. Une écaille manque au bout du trait court.</figcaption>
    </figure>
    <p>La défense que Rolk a déposée repose près du mors. Une bande de jour traverse les rails. Choisis une pièce et tourne-la dans cette lumière avant de la montrer aux chasseurs.</p>
    <div className={styles.pieces}>
      {pieces.map((candidate, index) => {
        const selected = index === pieceIndex;
        return <button type="button" key={candidate.id} aria-pressed={selected} onClick={() => {
          if (!selected) {
            setPieceIndex(index);
            setFace(0);
            setFeedback("");
          }
        }}>
          <span className={styles.tray} aria-hidden="true" data-face={selected ? face : 0}>
            <span className={candidate.id === "steel" ? styles.steel : styles.tusk}>
              {candidate.id === "steel" ? <span className={styles.scratches} /> : <Notches />}
            </span>
          </span>
          {candidate.name}
        </button>;
      })}
    </div>
    <label className={styles.tilt}>
      Orienter la pièce · {faces[face]}
      <input type="range" min={0} max={2} step={1} value={face} aria-label="Orienter la pièce" aria-valuetext={faces[face]}
        onChange={e => { setFace(Number(e.currentTarget.value)); setFeedback(""); }} />
    </label>
    <p aria-live="polite">{piece.views[face]}</p>
    <button type="button" onClick={present}>Présenter la trace aux chasseurs</button>
    <p role="status">{feedback}</p>
  </fieldset>;
}
