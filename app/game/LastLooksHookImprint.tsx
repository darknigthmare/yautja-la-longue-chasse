"use client";

import { useState } from "react";
import styles from "./LastLooksHookImprint.module.css";

const longGroovePositions = ["en bas", "à gauche", "en haut", "à droite"];

function GrooveMarks() {
  return <div className={styles.marks} aria-hidden="true"><i /><i /><i /></div>;
}

export function LastLooksHookImprint({ onFit }: { onFit: () => void }) {
  const [turns, setTurns] = useState(2);
  const [relief, setRelief] = useState(false);
  const [feedback, setFeedback] = useState("");

  function fit() {
    if (!relief) {
      setFeedback("Le dos lisse glisse sur le cuivre. Retournez la plaquette pour engager les reliefs.");
    } else if (turns !== 0) {
      setFeedback("La plaquette bascule. Le relief le plus long bute sur du cuivre plein.");
    } else {
      onFit();
    }
  }

  return <fieldset className={styles.tool}>
    <legend>L’empreinte de Neri</legend>
    <p>Sur le talon du crochet, deux entailles courtes surmontent une longue. Présentez l’empreinte de façon à les emboîter.</p>
    <div className={styles.compare}>
      <figure>
        <div className={styles.copper} aria-hidden="true"><GrooveMarks /></div>
        <figcaption>Talon du crochet</figcaption>
      </figure>
      <figure>
        <div className={styles.clay} aria-hidden="true" style={{ transform: `rotate(${turns * 90}deg)` }}>
          {relief && <GrooveMarks />}
        </div>
        <figcaption>Plaquette de Neri</figcaption>
      </figure>
    </div>
    <p aria-live="polite">{relief
      ? `Face en relief vers le crochet · longue marque ${longGroovePositions[turns]}.`
      : "Dos lisse vers le crochet."}</p>
    <div className={styles.controls}>
      <button type="button" onClick={() => { setRelief(!relief); setFeedback(""); }}>Retourner l’empreinte</button>
      <button type="button" onClick={() => { setTurns(t => (t + 1) % 4); setFeedback(""); }}>Tourner d’un quart de tour</button>
      <button type="button" onClick={fit}>Ajuster au crochet</button>
    </div>
    <p role="status">{feedback}</p>
  </fieldset>;
}
