"use client";

import { useEffect, useId, useRef } from "react";
import {
  EARTH_HUNT_ACTIONS, EARTH_HUNT_HEALTH, earthFieldHuntTrophies, earthHuntActions, earthHuntCue, currentHuntCue,
  type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction,
} from "./systems/earthFieldHunts";
import type { EarthFieldJournal } from "./systems/earthFieldJournal";
import styles from "./EarthFieldPanel.module.css";
import EarthDuelSceneV208 from "./EarthDuelSceneV208";

export default function EarthFieldHuntPanel({ hunt, state, blocked, onAction, onWithdraw }: {
  hunt: EarthFieldHunt;
  state: EarthFieldHuntView;
  blocked: boolean;
  onAction(action: EarthHuntAction): boolean;
  onWithdraw(): boolean;
}) {
  const title = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (!blocked) heading.current?.focus({ preventScroll: true }); }, [blocked, hunt.sourceId, state.phase]);
  const cue = state.phase === "duel" && !state.opening ? currentHuntCue(hunt, state) : null;
  const actions = earthHuntActions(state, hunt);
  return <section className={styles.objective} aria-labelledby={title} data-earth-hunt-phase={state.phase}
    data-earth-hunt-player={state.playerHealth} data-earth-hunt-target={state.targetHealth}>
    <h3 id={title} ref={heading} tabIndex={-1}>{hunt.target}</h3>
    <p>{hunt.rule}</p>
    <div className={styles.huntMeters}>
      <label>Chasseur · {state.playerHealth} / {EARTH_HUNT_HEALTH}
        <meter min={0} max={EARTH_HUNT_HEALTH} value={state.playerHealth} />
      </label>
      <label>{hunt.duel ? "Garde" : "Cible"} · {state.targetHealth} / {hunt.vitality}
        <meter min={0} max={hunt.vitality} value={state.targetHealth} />
      </label>
    </div>
    <EarthDuelSceneV208 sourceId={hunt.sourceId} phase={state.phase} target={hunt.target} opening={state.opening} actions={actions} blocked={blocked} onAction={action => onAction(action as EarthHuntAction)}
      cue={cue?.kind ?? null} cueSprite={cue?.sprite} spareLabel={hunt.duel?.spareLabel} />
    <p role="status" data-earth-hunt-cue>
      {state.lastEvent} {state.phase === "duel" ? earthHuntCue(hunt, state) : ""}
    </p>
    <div className={styles.actions}>
      {actions.map(action => <button type="button" key={action} className="alien-button"
        disabled={blocked} data-earth-hunt-action={action} onClick={() => onAction(action)}>
        {action === "spare" && hunt.duel?.spareLabel ? hunt.duel.spareLabel
          : action === "harvest" && !hunt.trophy ? "Sceller la preuve du duel" : EARTH_HUNT_ACTIONS[action]}
      </button>)}
      <button type="button" className="ghost-button" data-earth-field-withdraw disabled={blocked}
        onClick={onWithdraw}>Se replier sans débrief</button>
    </div>
  </section>;
}

export function EarthFieldTrophyCollection({ journal }: { journal: EarthFieldJournal }) {
  const id = useId();
  const trophies = earthFieldHuntTrophies(journal.archives);
  if (trophies.length === 0) return null;
  return <section className={styles.archive} aria-labelledby={id} data-earth-field-trophy-collection>
    <h2 id={id}>Prises du Registre terrestre</h2>
    <ul>
      {trophies.map(trophy => <li key={trophy.id} data-earth-field-trophy={trophy.sourceId}>
        <strong>{trophy.title}</strong> · {trophy.region} · {trophy.sourceId} · Extraction confirmée
      </li>)}
    </ul>
  </section>;
}
