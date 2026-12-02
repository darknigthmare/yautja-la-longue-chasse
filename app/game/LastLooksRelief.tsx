"use client";

import { useId, useState } from "react";
import type { CSSProperties } from "react";
import styles from "./LastLooksRelief.module.css";

const supportMarks = [
  "Ta paume est sous la poignée. Kei en porte encore tout le poids.",
  "Ta paume touche le métal. Le trait du verrou reste sous celui du montant.",
  "Les deux traits sont en face. Sous vos doigts, le verrou tient sa place.",
  "Le trait de la poignée dépasse celui du montant. Kei raidit le bras contre la butée.",
];

export function LastLooksRelief({ onRelieved }: { onRelieved: () => void }) {
  const helpId = useId();
  const [support, setSupport] = useState(0);
  // A distinct contact begins with a press and ends when the player opens the hand.
  const [contacts, setContacts] = useState(0);
  const [response, setResponse] = useState("");
  const squeezing = contacts % 2 === 1;
  const received = contacts === 4;

  function moveSupport(value: number) {
    setSupport(value);
    setResponse(contacts ? "L’appui a bougé. Kei reprend tout le poids et attend que tu recommences le signe." : "");
    setContacts(0);
  }

  function signal() {
    if (support !== 2) {
      setResponse(support < 2
        ? "Kei sent ta main, mais son bras porte encore la poignée. Soulève-la jusqu’au trait du montant."
        : "La poignée pousse contre la butée. Kei garde le coude raide. Redescends jusqu’au trait.");
      return;
    }
    const next = contacts + 1;
    setContacts(next);
    setResponse([
      "Tes doigts se ferment sur son poignet. Kei garde la poignée.",
      "Tu ouvres la main. Kei tourne son poignet vers la tienne et attend.",
      "À la seconde pression, Kei te répond du pouce. Ses doigts sont encore sur la poignée.",
      "Ta main droite s’ouvre. Kei retire la sienne du verrou. Les deux traits restent alignés sous ta main gauche.",
    ][next - 1]);
  }

  return <fieldset className={styles.tool} aria-describedby={helpId}>
    <legend>La poignée de quarantaine</legend>
    <p id={helpId}>Du côté propre, Kei tient le verrou et te présente son poignet libre. Prends le poids de la poignée jusqu’à aligner les deux traits. Ton autre main peut alors reprendre son signe.</p>
    <div className={styles.latch} aria-hidden="true" style={{ "--lift": (2 - support) * 7 + "px" } as CSSProperties}>
      <span className={styles.jamb} />
      <span className={styles.lever} />
      <span className={styles.striker} />
      <span className={styles.wrist}>
        <i data-felt={contacts >= 1} /><i data-felt={contacts >= 3} />
      </span>
    </div>
    <div className={styles.controls}>
      <label className={styles.hand}>
        <strong>Main gauche · Poignée</strong>
        <input type="range" min="0" max="3" step="1" value={support} disabled={received}
          aria-label="Appui sous la poignée" aria-valuetext={supportMarks[support]}
          onChange={event => moveSupport(Number(event.currentTarget.value))} />
        <span>{supportMarks[support]}</span>
      </label>
      <div className={styles.hand}>
        <strong>Main droite · Poignet de Kei</strong>
        {received
          ? <button type="button" onClick={onRelieved}>Tenir le quart de Kei</button>
          : <button type="button" aria-pressed={squeezing} onClick={signal}>
              {squeezing ? "Ouvrir la main" : "Presser le poignet"}
            </button>}
      </div>
    </div>
    <p className={styles.response} role="status">{response}</p>
  </fieldset>;
}
