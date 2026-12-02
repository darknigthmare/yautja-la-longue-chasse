"use client";
import { useState } from "react";
import {
  advanceEarthHunt, createEarthHunt, earthHuntActions, earthHuntCue, EARTH_HUNT_ACTIONS,
  type EarthFieldHunt,
} from "./systems/earthFieldHunts";
import styles from "./LastLooksPanel.module.css";

const duels: Record<string, { endings: number[]; hunt: EarthFieldHunt }> = {
  "regard-06": { endings: [0, 1], hunt: {
    sourceId: "regard-06", target: "Le pilleur au brassard", vitality: 2, rule: "Mara et Vess sortent du cercle.",
    cues: [{ kind: "charge", line: "Le pilleur lève la lame et charge depuis le pare-boue." },
      { kind: "guard", line: "Il se replie derrière le brassard en damier." }],
    duel: { yield: "Le pilleur lâche sa lame devant Mara et Vess.", spare: "Mara reçoit sa reddition.", defeat: "Vess interrompt la passe avant que le cercle cède." },
  } },
  "regard-08": { endings: [0], hunt: {
    sourceId: "regard-08", target: "Rolk", vitality: 3, rule: "Éda tient le trophée en gage jusqu’à la reddition.",
    cues: [{ kind: "guard", line: "Rolk serre le trophée des yeux et ferme sa garde." },
      { kind: "danger", line: "Un claquement de câble annonce le balancier de la scierie." },
      { kind: "charge", line: "Rolk quitte sa garde et bondit sous le portique." }],
    duel: { yield: "Rolk ouvre la main et cède le trophée.", spare: "Éda assiste à la restitution.", defeat: "Éda conserve le gage. Rolk garde le cercle." },
  } },
  "regard-29": { endings: [1], hunt: {
    sourceId: "regard-29", target: "Le porteur de la broche brisée", vitality: 3, rule: "La garde ferme le cercle. Ser reste témoin.",
    cues: [{ kind: "danger", line: "Le porteur frappe du talon. Une branche morte tombe dans le cercle." },
      { kind: "charge", line: "Il charge depuis le pin fendu." },
      { kind: "guard", line: "Dos à l’écorce, il attend derrière son avant-bras." }],
    duel: { yield: "Le porteur pose sa broche devant Ser et reconnaît sa défaite.", spare: "La garde enregistre la reddition.", defeat: "La garde suspend la reprise. Ser vous aide à vous relever." },
  } },
};
export function lookHasDuel(id: string, ending: number) { return duels[id]?.endings.includes(ending) ?? false; }

export function LastLooksDuel({ id, onClaim }: { id: string; onClaim: () => void }) {
  const hunt = duels[id].hunt;
  const [state, setState] = useState(() => createEarthHunt(hunt));
  return <fieldset className={styles.signal}>
    <legend>Défi devant témoins · {hunt.target}</legend><p>{hunt.rule}</p>
    <p>Endurance du chasseur · {state.playerHealth}/3 &nbsp; Adversaire · {state.targetHealth}/{hunt.vitality}</p>
    <p role="status">{state.lastEvent}</p>
    {state.phase === "duel" && <><p className={styles.clue}>{earthHuntCue(hunt, state)}</p>
      <div className={styles.actions}>{earthHuntActions(state).map(action =>
        <button type="button" key={action} onClick={() => setState(current => advanceEarthHunt(hunt, current, action) ?? current)}>
          {EARTH_HUNT_ACTIONS[action]}</button>)}</div></>}
    {state.phase === "defeated" && <button type="button" onClick={() => setState(createEarthHunt(hunt))}>Reprendre le défi</button>}
    {state.phase === "decision" && <button type="button" onClick={onClaim}>Faire constater l’issue</button>}
  </fieldset>;
}
