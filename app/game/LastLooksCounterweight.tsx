"use client";

import { useId, useState } from "react";
import styles from "./LastLooksCounterweight.module.css";

const sockets = [
  { id: "bar", label: "Barre haute" },
  { id: "grip", label: "Sous le creux poli" },
  { id: "step", label: "Marche basse" },
] as const;

type Socket = (typeof sockets)[number]["id"];

export function LastLooksCounterweight({ onFit }: { onFit: () => void }) {
  const groupId = useId();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [feedback, setFeedback] = useState("");

  function testFit() {
    if (socket === "bar") {
      setFeedback("La barre retient la dent trop haut. Le pouce fendu du gant passe entièrement sous son bord.");
    } else if (socket === "step") {
      setFeedback("La marche porte le talon de la dent. Sa pointe reste sous le pouce et la cassure dépasse de son logement.");
    } else if (socket === "grip") {
      onFit();
    }
  }

  return (
    <fieldset className={styles.tool} aria-describedby={groupId + "-instructions"}>
      <legend>L’établi de Drem</legend>
      <p id={groupId + "-instructions"}>Drem a calé la couronne. Sur l’établi, un gant d’apprenti vide garde une fente au pouce. Placez la dent d’essai là où sa pointe rejoint la fente et son talon épouse la cassure.</p>
      <div className={styles.bench}>
        <div className={styles.section} aria-hidden="true" data-socket={socket ?? "rest"}>
          <i className={styles.rim} />
          <i className={styles.upperBar} />
          <i className={styles.lowerStep} />
          <i className={styles.fracture} />
          <i className={styles.glove} />
          <i className={styles.slit} />
          <i className={styles.replica} />
        </div>
        <div className={styles.sockets}>
          {sockets.map(({ id, label }) => (
            <label key={id} className={styles.socket}>
              <input type="radio" name={groupId} checked={socket === id} onChange={() => {
                setSocket(id);
                setFeedback("");
              }} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>
      <button type="button" className={styles.test} disabled={socket === null} onClick={testFit}>Éprouver l’ajustement</button>
      <p className={styles.feedback} role="status">{feedback}</p>
    </fieldset>
  );
}
