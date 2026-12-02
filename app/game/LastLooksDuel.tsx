"use client";
import { useState } from "react";
import {
  advanceEarthHunt, createEarthHunt, earthHuntActions, earthHuntCue, EARTH_HUNT_ACTIONS,
} from "./systems/earthFieldHunts";
import type { LookDuel } from "./systems/lastLooksDuels";
import styles from "./LastLooksPanel.module.css";

export function LastLooksDuel({ duel, onClaim }: { duel: LookDuel; onClaim: () => void }) {
  const hunt = duel.hunt;
  const [state, setState] = useState(() => createEarthHunt(hunt));
  const lastOpening = state.opening && state.targetHealth === 1;
  return <fieldset className={styles.signal}>
    <legend>Défi devant témoins · {hunt.target}</legend><p>{hunt.rule}</p>
    <p>Endurance du chasseur · {state.playerHealth}/3 &nbsp; Adversaire · {state.targetHealth}/{hunt.vitality}</p>
    <p role="status">{state.lastEvent}</p>
    {state.phase === "duel" && <><p className={styles.clue}>{lastOpening ? duel.lastOpening : earthHuntCue(hunt, state)}</p>
      <div className={styles.actions}>{earthHuntActions(state).map(action =>
        <button type="button" key={action} onClick={() => setState(current => advanceEarthHunt(hunt, current, action) ?? current)}>
          {action === "strike" && lastOpening ? duel.lastAction : EARTH_HUNT_ACTIONS[action]}</button>)}</div></>}
    {state.phase === "defeated" && <button type="button" onClick={() => setState(createEarthHunt(hunt))}>Reprendre le défi</button>}
    {state.phase === "decision" && <button type="button" onClick={onClaim}>{duel.closeAction}</button>}
  </fieldset>;
}
