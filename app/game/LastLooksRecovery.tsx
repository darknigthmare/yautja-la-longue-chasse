"use client";

import { useState, type CSSProperties } from "react";
import styles from "./LastLooksRecovery.module.css";

type RecoveryProps = { onRecovered: () => void };
type Edge = "crête" | "sable";

const openings: ReadonlyArray<Edge | null> = ["sable", null, "crête"];
const piers = ["la pile fendue", "la pile ocre", "le montant blanc"];
const panelTilts = [-17, 0, 17];

/** Each observation is one sway of the rack. Waiting and moving both let the gust travel. */
export function LastLooksGobiCarry({ onRecovered }: RecoveryProps) {
  const [passed, setPassed] = useState(0);
  const [gust, setGust] = useState(0);
  const [report, setReport] = useState("");
  const arrived = passed === piers.length;
  const swing = (gust + passed) % openings.length;
  const opening = openings[swing];

  function advance(edge: Edge) {
    if (passed === 1 && edge === "sable") {
      setReport("La racine du tamaris accroche le bord de la toile. Khur retient la civière contre la pile ocre.");
      return;
    }
    if (edge !== opening) {
      setReport(opening
        ? "Khur retient la tête de la civière. De ce côté, le cadre lui rase l’épaule."
        : "La toile effleure le cadre à plat. Khur ramène la civière contre la pile.");
      return;
    }
    setReport("Vous soulevez la toile ensemble. La boucle du harnais passe sous le bord haut.");
    setPassed(passed + 1);
    setGust((gust + 1) % openings.length);
  }

  function waitForWind() {
    setReport("Khur tient le poids contre la pile. Le vent prend le cadre dans l’autre sens.");
    setGust((gust + 1) % openings.length);
  }

  return <fieldset className={styles.field}>
    <legend>Porter Osha à travers les rangs</legend>
    <p>Khur porte la tête de la civière. Tu en portes les pieds. Les piles vous abritent entre deux panneaux. Le bord haut laisse passer vos deux épaules.</p>
    <div className={styles.gobiView} aria-hidden="true">
      <span className={styles.ridge}>Crête</span><span className={styles.sand}>Sable</span>
      <div className={styles.mast} />
      <div className={styles.panel} style={{ transform: `rotate(${panelTilts[swing]}deg)` }} />
      <div className={styles.carry} style={{ left: arrived ? "77%" : `${23 + 16 * passed}%` }} />
    </div>
    <p className={styles.reading} aria-live="polite" aria-atomic="true">{arrived
      ? "Trois panneaux derrière vous. Le vent soulève le coin de la toile à l’abri de la crête."
      : `Devant ${piers[passed]}. ${opening ? "Le bord côté " + opening + " se lève au-dessus de l’épaule de Khur." : "Le panneau oscille à plat, à hauteur d’épaule des deux côtés."}`}</p>
    {passed === 1 && <p>Une racine de tamaris sort du sable au ras de la toile. De l’autre côté de la pile, le passage vers la crête est dégagé.</p>}
    <div className={styles.commands}>{arrived
      ? <button type="button" onClick={onRecovered}>Poser Osha derrière la crête</button>
      : <>
        <button type="button" onClick={() => advance("crête")}>Passer côté crête</button>
        <button type="button" onClick={() => advance("sable")}>Passer côté sable</button>
        <button type="button" onClick={waitForWind}>Attendre à la pile</button>
      </>}</div>
    <p role="status" className={styles.report}>{report}</p>
  </fieldset>;
}

type BrancardSide = "pieds" | "épaules";

export function LastLooksTempleLift({ onRecovered }: RecoveryProps) {
  const [feet, setFeet] = useState(0);
  const [shoulders, setShoulders] = useState(0);
  const [inGroove, setInGroove] = useState(false);
  const [report, setReport] = useState("");
  const atLanding = feet === 3 && shoulders === 3;

  function wind(side: BrancardSide, step: 1 | -1) {
    const footSide = side === "pieds";
    const current = footSide ? feet : shoulders;
    const opposite = footSide ? shoulders : feet;
    const next = current + step;
    if (Math.abs(next - opposite) > 1) {
      setReport("La toile commence à glisser. Sek serre le frein. Ramène le brancard à plat avant de reprendre ce côté.");
    } else if (footSide && next > 1 && !inGroove) {
      setReport("Le patin heurte le rail fendu. Au premier cran, la rainure latérale est encore libre.");
    } else {
      if (footSide) setFeet(next);
      else setShoulders(next);
      setReport(next === opposite ? "Les deux patins sont à la même hauteur. La toile repose à plat." :
        step === 1 ? "Le brin monte d’un cran. Sek garde la toile contre la traverse." :
        "Un cran rendu. La traverse s’abaisse de ce côté.");
    }
  }

  function crossToGroove() {
    if (feet !== 1 || shoulders !== 1) {
      setReport("La rainure traverse le puits au premier cran. Les deux patins doivent lui faire face ensemble.");
      return;
    }
    setInGroove(true);
    setReport("Sek accompagne le déplacement de la traverse. Le patin des pieds passe derrière le rail fendu.");
  }

  return <fieldset className={styles.field}>
    <legend>Remonter Athal par la niche de visite</legend>
    <p>Sek garde la toile autour d’Athal. Tu as les deux commandes du treuil en main. Au-dessus des pieds, une lèvre du rail dépasse. Une traverse latérale relie les deux voies au premier cran.</p>
    <div className={styles.shaft} style={{
      "--feet": feet, "--shoulders": shoulders, "--shift": inGroove ? "9%" : "0%",
    } as CSSProperties} aria-hidden="true">
      <div className={styles.notches} />
      <span className={styles.fracture} />
      <span className={styles.guide} />
      <span className={styles.footLine} /><span className={styles.headLine} />
      <span className={styles.stretcher} style={{
        transform: `rotate(${(feet - shoulders) * 9}deg)`,
      }} />
    </div>
    <p className={styles.reading} aria-live="polite" aria-atomic="true">
      Pieds au cran {feet}. Épaules au cran {shoulders}. {atLanding ? "Le brancard affleure la dalle d’Urré." : inGroove ? "Patins dans la voie latérale." : "Patins sous le rail fendu."}
    </p>
    <div className={styles.commands}>{atLanding
      ? <button type="button" onClick={onRecovered}>Tirer Athal sur la dalle d’Urré</button>
      : <>
        <button type="button" disabled={feet === 3} onClick={() => wind("pieds", 1)}>Monter les pieds</button>
        <button type="button" disabled={shoulders === 3} onClick={() => wind("épaules", 1)}>Monter les épaules</button>
        <button type="button" disabled={feet === 0} onClick={() => wind("pieds", -1)}>Redescendre les pieds</button>
        <button type="button" disabled={shoulders === 0} onClick={() => wind("épaules", -1)}>Redescendre les épaules</button>
        <button type="button" disabled={inGroove} onClick={crossToGroove}>Engager la rainure latérale</button>
      </>}</div>
    <p role="status" className={styles.report}>{report}</p>
  </fieldset>;
}
