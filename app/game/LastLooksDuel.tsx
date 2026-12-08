"use client";
import { useState } from "react";
import { createEarthHunt, earthHuntActions, earthHuntCue, EARTH_HUNT_ACTIONS } from "./systems/earthFieldHunts";
import { advanceLookDuel, lastLookDuelOpening, type LookDuel, type LookDuelState } from "./systems/lastLooksDuels";
import styles from "./LastLooksPanel.module.css";

export function LastLooksDuel({ duel, onClaim }: { duel: LookDuel; onClaim: (ending: 0 | 1) => void }) {
  const hunt = duel.hunt;
  const [state, setState] = useState<LookDuelState>(() => createEarthHunt(hunt));
  const lastOpening = lastLookDuelOpening(state);
  const outcome = duel.outcomes.find(candidate => candidate.ending === state.ending);
  return <fieldset className={styles.signal}>
    <legend>{duel.sceneLabel ?? "Défi devant témoins"} · {hunt.target}</legend><p>{hunt.rule}</p>
    <p>Endurance du chasseur · {state.playerHealth}/3 &nbsp; Adversaire · {state.targetHealth}/{hunt.vitality}</p>
    <p role="status">{state.lastEvent}</p>
    {state.phase === "duel" && <><p className={styles.clue}>{lastOpening ? duel.lastOpening : earthHuntCue(hunt, state)}</p>
      <div className={styles.actions}>
        {lastOpening && duel.outcomes.map(choice => <button type="button" key={choice.ending}
          onClick={() => setState(current => advanceLookDuel(duel, current, choice.ending) ?? current)}>{choice.lastAction}</button>)}
        {earthHuntActions(state).filter(action => !lastOpening || action !== "strike").map(action =>
          <button type="button" key={action} onClick={() => setState(current => advanceLookDuel(duel, current, action) ?? current)}>
            {EARTH_HUNT_ACTIONS[action]}</button>)}
      </div></>}
    {state.phase === "defeated" && <button type="button" onClick={() => setState(createEarthHunt(hunt))}>Reprendre le défi</button>}
    {state.phase === "decision" && outcome && <button type="button" onClick={() => onClaim(outcome.ending)}>{outcome.closeAction}</button>}
  </fieldset>;
}
