"use client";

import { useState } from "react";
import { LastLooksDuel } from "./LastLooksDuel";
import { canopyWind, ennaDuel, fordStart, fordStone, moveAtFord, tideSigns, type FordAction } from "./systems/lastLooksPreyHunts";
import styles from "./LastLooksPreyHunt.module.css";

function CanopyHunt({ onClaim }: { onClaim: () => void }) {
  const [wind, setWind] = useState(1);
  const [landed, setLanded] = useState(false);
  const [report, setReport] = useState("Sous Enna, deux pans libres se soulèvent avec le vent. Le bois entre les deux fourches a cédé avec Valek.");
  if (landed) return <LastLooksDuel duel={ennaDuel} onClaim={onClaim} />;

  function leap(high: boolean) {
    if (wind === (high ? 2 : 0)) {
      setLanded(true);
      return;
    }
    setReport(high ? "Le pan du haut passe loin de la branche. Tu reprends la suspente sur ta fourche." : "La toile basse plonge entre les racines. Tu te retiens à la suspente de départ.");
    setWind(current => (current + 1) % canopyWind.length);
  }

  return <fieldset className={styles.field}>
    <legend>Sous les voiles de largage</legend>
    <div className={styles.canopy} data-wind={wind} aria-hidden="true"><i /><b /><span /></div>
    <div role="status" aria-atomic="true"><p>{report}</p><p>{canopyWind[wind]}</p></div>
    <div className={styles.actions}>
      <button type="button" onClick={() => { setWind(current => (current + 1) % canopyWind.length); setReport("La suspente roule dans ta paume. Une nouvelle rafale passe entre les branches."); }}>Attendre la prochaine rafale</button>
      <button type="button" onClick={() => leap(false)}>Bondir par la voile basse</button>
      <button type="button" onClick={() => leap(true)}>Bondir par la voile haute</button>
    </div>
  </fieldset>;
}

function Ford({ onClaim }: { onClaim: () => void }) {
  const [state, setState] = useState(fordStart);
  const act = (action: FordAction) => setState(current => moveAtFord(current, action));
  const calling = state.beast === "circling";
  return <fieldset className={styles.field}>
    <legend>Face au mâle du bassin</legend>
    <div className={styles.ford} data-tide={state.tide} data-stone={state.stone} data-beast={state.beast} aria-hidden="true">
      <i /><i /><i /><span /><b /><em />
    </div>
    <div role="status" aria-atomic="true">
      <p><strong>{fordStone[state.stone]}</strong> · {tideSigns[state.tide]}</p>
      <p>{state.report}</p>
    </div>
    <div className={styles.actions}>
      {state.beast === "down" ? <button type="button" onClick={onClaim}>Rejoindre Rhul avec la pointe blanche</button> : <>
        <button type="button" onClick={() => act("wait")}>{calling ? "Garder l’appui le temps d’une vague" : "Tenir ta place"}</button>
        {calling && (state.stone < 2
          ? <button type="button" onClick={() => act("cross")}>Gagner la dalle {state.stone === 0 ? "haute" : "basse"}</button>
          : <button type="button" onClick={() => act("call")}>Faire entendre ton appel au mâle</button>)}
        {!calling && <button type="button" onClick={() => act("answer")}>Rencontrer la charge à la lame</button>}
      </>}
    </div>
  </fieldset>;
}

export function LastLooksPreyHunt({ questId, onClaim }: { questId: "regard-11" | "regard-12"; onClaim: () => void }) {
  return questId === "regard-11" ? <CanopyHunt onClaim={onClaim} /> : <Ford onClaim={onClaim} />;
}
