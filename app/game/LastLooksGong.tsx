"use client";

import { useContext, useState } from "react";
import { LastLooksContext } from "./LastLooksContext";
import styles from "./LastLooksPanel.module.css";

export function LastLooksGong({ onHeard }: { onHeard: () => void }) {
  const context = useContext(LastLooksContext);
  const [cord, setCord] = useState(true);
  const [heard, setHeard] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [report, setReport] = useState("Arik dépose la mailloche à tes pieds. Les deux combattants attendent hors de la passe.");
  function release() {
    if (cord) {
      setReport("Les ombres se touchent. La corde se tend au bord du disque. Le battant saute, retombe et sonne deux fois. La mailloche est toujours au sol.");
      setHeard(true);
      context?.playSound("ceremony-rack");
    } else {
      setReport("Les mêmes ombres se rejoignent. La corde pend libre. Le battant reste contre sa butée et le silence tient.");
      setQuiet(true);
    }
  }
  return <fieldset className={styles.signal}><legend>Sous les deux lunes</legend>
    <p>{cord ? "La corde claire est prise entre le disque et son guide." : "La corde repose à côté du guide."}</p>
    <div className={styles.actions}>
      <button type="button" onClick={() => { setCord(!cord); setReport("Arik retient les disques pendant que tu déplaces la corde."); }}>
        {cord ? "Dégager la corde du disque" : "Remettre la corde dans le guide"}
      </button>
      <button type="button" onClick={release}>Laisser les lunes se croiser</button>
    </div>
    <p role="status">{report}</p>
    {heard && quiet && <button type="button" onClick={onHeard}>Rapporter la mailloche aux combattants</button>}
  </fieldset>;
}
