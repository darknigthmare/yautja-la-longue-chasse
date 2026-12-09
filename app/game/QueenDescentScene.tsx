"use client";

import { Suspense, lazy, useState } from "react";
import {
  QUEEN_DESCENT_MAX_HEALTH, queenDescentCargo, queenDescentDanger,
  type QueenDescentAction, type QueenDescentState,
} from "./systems/queenDescent";
import type { QueenDescentActionResultV1 } from "./systems/queenDescentActionV1";
import type { QueenDescentActionHunterV1 } from "./QueenDescentActionHandoffV1";
import styles from "./QueenDescentScene.module.css";

// Lazy: the on-foot descent pulls the whole hunt runtime; the panel must stay light (and server-renderable).
const QueenDescentActionHandoffV1 = lazy(() => import("./QueenDescentActionHandoffV1"));

/** What the host supplies to offer the Descent on foot next to the button version. */
export interface QueenDescentInPersonV1 {
  /** The hunter's real loadout and settings, from the campaign save. */
  hunter: QueenDescentActionHunterV1;
  /** Campaign identity (save creation date): with the register revision it seeds the hive. */
  seedKey: string;
  /** Receives the receipt once; the host writes it with `settleQueenDescentActionV1`. */
  onComplete(receipt: QueenDescentActionResultV1): void;
}

const LANES = ["Passage gauche", "Passage central", "Passage droit"];
const CRADLE_ART = "/game/xeno-prime/berceau-v1/sprites/personnages";

export default function QueenDescentScene({ state, locked, busy, onAction, inPerson }: {
  state?: QueenDescentState;
  locked: boolean;
  busy: boolean;
  onAction(action: QueenDescentAction, revision: number): void;
  /** When given, « Descendre soi-même » is offered where the descent starts. The choice is made at launch and never stored. */
  inPerson?: QueenDescentInPersonV1;
}) {
  // Register revision frozen at launch: with the campaign identity it seeds the hive of this one descent.
  const [inPersonRevision, setInPersonRevision] = useState<number | null>(null);
  const run = state?.run ?? null;
  const revision = state?.revision ?? 0;
  const disabled = locked || busy;
  const command = (action: QueenDescentAction) => onAction(action, revision);
  const pattern = run && queenDescentDanger(run.floor, run.turn);
  const cargo = run && queenDescentCargo(run);
  return (
    <section className={styles.scene} aria-labelledby="queen-descent-title" data-queen-descent>
      <h2 id="queen-descent-title">Descente</h2>
      <p>Une ruche par paliers. Une reine garde chaque cinquième palier. Remonte avec tes prises à tout moment.</p>
      {state?.last && (
        <p data-queen-descent-last role="status">
          {state.last.outcome === "extracted" ? "Remontée confirmée" : "Retour de secours"}
          {" · "}{state.last.cleared} palier{state.last.cleared === 1 ? "" : "s"} sécurisé{state.last.cleared === 1 ? "" : "s"}
        </p>
      )}
      <p data-queen-descent-record>
        Meilleure remontée {state?.bestExtracted ?? 0} · Chitine archivée {state?.chitine ?? 0} · Fragments royaux {state?.fragments ?? 0}
      </p>
      {!run || !pattern || !cargo ? (inPerson ? (
        <div className={styles.choice} role="group" aria-label="Façon de mener la descente" data-queen-descent-choice>
          <p>Deux façons de descendre. Les paliers sécurisés sont archivés de la même manière dans ce registre.</p>
          <div className={styles.choiceGrid}>
            <button type="button" className="primary-button" data-queen-descent-mode="action" disabled={disabled}
              onClick={() => setInPersonRevision(revision)}>
              <strong>Descendre soi-même</strong>
              <small>Ton chasseur dans les galeries, en temps réel : trois paliers, sans reine.</small>
            </button>
            <button type="button" className="ghost-button" data-queen-descent-mode="buttons" disabled={disabled} onClick={() => command("enter")}>
              <strong>Entrer dans la ruche</strong>
              <small>La version d’origine : commandes palier par palier, une reine tous les cinq paliers.</small>
            </button>
          </div>
          {inPersonRevision !== null && (
            <Suspense fallback={<p role="status">Le câble de descente se déroule…</p>}>
              <QueenDescentActionHandoffV1 seedKey={inPerson.seedKey} revision={inPersonRevision} hunter={inPerson.hunter}
                onConclude={(receipt) => { setInPersonRevision(null); inPerson.onComplete(receipt); }}
                onExit={() => setInPersonRevision(null)} />
            </Suspense>
          )}
        </div>
      ) : (
        <button type="button" className="primary-button" disabled={disabled} onClick={() => command("enter")}>
          Entrer dans la ruche
        </button>
      )) : (
        <>
          <div className={styles.sighting} data-descent-floor={run.floor} data-descent-turn={run.turn}
            data-descent-queen={pattern.queen} data-descent-enemy-health={run.enemyHealth}
            data-descent-lane={run.lane} data-descent-health={run.health}>
            <div>
              <h3>Palier {run.floor} · {pattern.queen ? "Reine" : "Éclaireur de la ruche"}</h3>
              <p>Vitalité {run.health}/{QUEEN_DESCENT_MAX_HEALTH} · Créature {run.enemyHealth}/{pattern.maxHealth}</p>
              <p>À remonter · {cargo.chitine} chitine · {cargo.fragments} fragment{cargo.fragments === 1 ? "" : "s"} royal{cargo.fragments === 1 ? "" : "s"}</p>
            </div>
            <img src={CRADLE_ART + (pattern.queen ? "/059_matriarche_intacte.png" : "/058_facehugger.png")}
              alt="" className={styles.creature} draggable={false} />
          </div>
          <ul className={styles.lanes} aria-label="Passages de la ruche">
            {LANES.map((label, lane) => {
              const threat = run.enemyHealth > 0 && pattern.threat.includes(lane);
              const opening = run.enemyHealth > 0 && pattern.opening === lane;
              const here = lane === run.lane;
              return <li key={label} className={styles.lane} data-threat={threat} data-opening={opening} data-here={here}>
                <strong>{label}</strong>
                <span>{threat ? "Menacé" : opening ? "Ouverture" : "Libre"}{here ? " · Ta position" : ""}</span>
              </li>;
            })}
          </ul>
          <div className={styles.commands}>
            {run.enemyHealth > 0 ? (
              <>
                <button type="button" className="ghost-button" disabled={disabled || run.lane === 0} onClick={() => command("left")}>Aller à gauche</button>
                <button type="button" className="ghost-button" disabled={disabled || run.lane === 2} onClick={() => command("right")}>Aller à droite</button>
                <button type="button" className="ghost-button" disabled={disabled} onClick={() => command("guard")}>Tenir la garde</button>
                <button type="button" className="primary-button" disabled={disabled || run.lane !== pattern.opening} onClick={() => command("strike")}>Frapper à l’ouverture</button>
              </>
            ) : (
              <button type="button" className="primary-button" disabled={disabled} onClick={() => command("advance")}>Descendre au palier suivant</button>
            )}
            <button type="button" className="ghost-button" disabled={disabled} onClick={() => command("extract")}>Remonter et archiver</button>
          </div>
        </>
      )}
    </section>
  );
}
