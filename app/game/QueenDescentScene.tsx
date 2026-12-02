import {
  QUEEN_DESCENT_MAX_HEALTH, queenDescentCargo, queenDescentDanger,
  type QueenDescentAction, type QueenDescentState,
} from "./systems/queenDescent";
import styles from "./QueenDescentScene.module.css";

const LANES = ["Passage gauche", "Passage central", "Passage droit"];
const CRADLE_ART = "/game/xeno-prime/berceau-v1/sprites/personnages";

export default function QueenDescentScene({ state, locked, busy, onAction }: {
  state?: QueenDescentState;
  locked: boolean;
  busy: boolean;
  onAction(action: QueenDescentAction, revision: number): void;
}) {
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
      {!run || !pattern || !cargo ? (
        <button type="button" className="primary-button" disabled={disabled} onClick={() => command("enter")}>
          Entrer dans la ruche
        </button>
      ) : (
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
