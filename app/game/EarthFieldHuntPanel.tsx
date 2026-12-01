"use client";

import { useEffect, useId, useRef } from "react";
import {
  EARTH_HUNT_ACTIONS, EARTH_HUNT_HEALTH, earthFieldHuntTrophies, earthHuntActions, earthHuntCue,
  type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction,
} from "./systems/earthFieldHunts";
import type { EarthFieldJournal } from "./systems/earthFieldJournal";
import { drayPlateStatus, EARTH_DRAY_CONTRACT } from "./systems/earthDrayGift";
import EarthGiftIndexV211 from "./EarthGiftIndexV211";
import { EarthSign } from "./EarthInstrumentsV210";
import styles from "./EarthFieldPanel.module.css";

export default function EarthFieldHuntPanel({ hunt, state, blocked, onAction, onWithdraw, journal, onGive }: {
  journal?: EarthFieldJournal;
  onGive?(): boolean;
  hunt: EarthFieldHunt;
  state: EarthFieldHuntView;
  blocked: boolean;
  onAction(action: EarthHuntAction): boolean;
  onWithdraw(): boolean;
}) {
  const title = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (!blocked) heading.current?.focus({ preventScroll: true }); }, [blocked, hunt.sourceId, state.phase]);
  const actions = earthHuntActions(state);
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
    <p role="status" data-earth-hunt-cue>
      {state.lastEvent} {state.phase === "duel" ? earthHuntCue(hunt, state) : ""}
    </p>
    {hunt.sourceId === "T-CT-19A" && actions.includes("spare") && <EarthGiftIndexV211 journal={journal} blocked={blocked} onGive={onGive} />}
    <div className={styles.actions}>
      {actions.map(action => <button type="button" key={action} className="alien-button"
        disabled={blocked} data-earth-hunt-action={action} onClick={() => onAction(action)}>
        {action === "spare" && <EarthSign id="epargner" />}
        {action === "finish" && <EarthSign id="achever" />}
        {action === "harvest" && !hunt.trophy ? "Sceller la preuve du duel" : EARTH_HUNT_ACTIONS[action]}
      </button>)}
      <button type="button" className="ghost-button" data-earth-field-withdraw disabled={blocked}
        onClick={onWithdraw}>Se replier sans débrief</button>
    </div>
  </section>;
}

export function EarthFieldTrophyCollection({ journal }: { journal: EarthFieldJournal }) {
  const id = useId();
  const trophies = earthFieldHuntTrophies(journal.archives);
  const plates = drayPlateStatus(journal);
  if (trophies.length === 0 && plates === "absent") return null;
  return <section className={styles.archive} aria-labelledby={id} data-earth-field-trophy-collection>
    <h2 id={id}>Prises du Registre terrestre</h2>
    <ul>
      {plates !== "absent" && <li data-earth-dray-provenance={plates}>
        <img src="/game/interface/v211/terre/gage-plaque.webp" width={40} height={40} alt="" />
        <strong>Plaques d’unité d’Ossian Dray</strong> · Congo · T-CT-07A · {journal.archives[EARTH_DRAY_CONTRACT].departureEra ?? "Époque non consignée"} ·
        {plates === "given" ? " Données à Mira Varga-Echeverría, Norilsk · E4" : " Conservées dans la salle"}
      </li>}
      {trophies.map(trophy => <li key={trophy.id} data-earth-field-trophy={trophy.sourceId}>
        <strong>{trophy.title}</strong> · {trophy.region} · {trophy.sourceId} · Extraction confirmée
      </li>)}
    </ul>
  </section>;
}
