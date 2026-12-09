"use client";

import { useState } from "react";
import styles from "./LastLooksShutter.module.css";

const sides = ["chaînes", "dalle"] as const;
type Side = (typeof sides)[number];

export function LastLooksShutter({ onSecured }: { onSecured: () => void }) {
  const [passed, setPassed] = useState(0);
  const [brace, setBrace] = useState<Side>();
  const [report, setReport] = useState("Nemra a le verrou à pleines mains. Une traverse pivote sous le volet. Tu poses la lampe de Shedra au pied du pivot. Son rai rase les deux montants.");
  const loaded: Side = passed === 0 ? "chaînes" : "dalle";
  const ready = passed === 2;

  function shift(side: Side) {
    setBrace(side);
    if (side === loaded) {
      setReport(side === "chaînes"
        ? "Tu fais porter la traverse sous le bord soulevé. Dans la lumière, le volet cesse de plier du côté des chaînes. Oth a déjà les jeunes avec lui."
        : "Sous les quatre stries, le bois prend enfin le poids. Oth tient son relevé et te regarde par-dessus l’épaule.");
    } else {
      setReport(side === "chaînes"
        ? "De ce côté, le bois joue à vide. Un filet de poussière tombe encore le long du montant opposé."
        : "La traverse s’appuie côté dalle. Au-dessus des chaînes, la bordure du volet bouge toujours dans le rai de la lampe.");
    }
  }

  function cover() {
    if (brace !== loaded) {
      setReport(passed === 0
        ? "Le métal gémit derrière le verrou de Nemra. Oth ramène la cohorte contre le mur. Dans le rai de la lampe, le bord qui travaille est encore libre."
        : "Les jeunes sont déjà à couvert. Oth rentre son relevé contre lui. Au ras de la dalle, le métal continue de plier.");
      return;
    }
    if (passed === 0) {
      setPassed(1);
      setReport("Sous ton appui, le volet tient. Les jeunes gagnent le coude. Oth reste le temps de relever les quatre traces. Le frémissement quitte les chaînes et passe à l’autre montant.");
    } else {
      setPassed(2);
      setReport("Oth passe le coude avec son relevé. Le tirage cesse. Nemra engage le verrou à fond dans son cran et tourne la lampe vers toi.");
    }
  }

  return <fieldset className={styles.shutter}>
    <legend>Au volet du retour</legend>
    <p>Nemra garde la grille fermée. Depuis la galerie, étaye le bord du volet qui plie pour couvrir le repli.</p>
    <div className={styles.frame} data-loaded={ready ? "repos" : loaded} data-brace={brace} aria-hidden="true">
      <i /><b /><span />
    </div>
    <div role="status" aria-atomic="true">
      <p>{ready ? "La tôle a retrouvé sa ligne. Le coude est libre." : loaded === "chaînes"
        ? "Les ombres des maillons sursautent. Le bord du volet se soulève côté chaînes."
        : "Les chaînes pendent à l’aplomb. Au ras de la dalle, les quatre marques se soulèvent ensemble."}</p>
      <p>{report}</p>
    </div>
    {!ready ? <div className={styles.actions}>
      {sides.map(side => <button key={side} type="button" aria-pressed={side === brace} onClick={() => shift(side)}>Étayer côté {side}</button>)}
      <button type="button" onClick={cover}>{passed === 0 ? "Couvrir le passage des jeunes" : "Couvrir le repli d’Oth"}</button>
    </div> : <button type="button" onClick={onSecured}>Rendre la veille à Nemra</button>}
  </fieldset>;
}
