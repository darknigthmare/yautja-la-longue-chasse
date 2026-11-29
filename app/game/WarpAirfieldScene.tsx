"use client";

import { useState, type KeyboardEvent } from "react";
import type { SaveGame } from "./types";
import { WarpWalker } from "./WarpCommonSceneR2";
import {
  arriveWarpAirfieldFoot, waitWarpAirfieldFoot, walkWarpAirfieldFoot, warpAirfieldAccepts, warpAirfieldNextStage,
  W05_AIRFIELD_LIMIT, W05_AIRFIELD_STOPS,
  type WarpAirfieldAction, type WarpAirfieldDial, type WarpAirfieldLane, type WarpAirfieldRecord,
} from "./systems/warpAirfieldW05";
import shared from "./WarpFjordScene.module.css";
import styles from "./WarpAirfieldScene.module.css";

const floor = "22%";
const airLanes = ["haut", "milieu", "bas"] as const;
const dials = ["trait", "anneau", "croix"] as const;
const percent = (at: number) => `${10 + at * 80 / W05_AIRFIELD_LIMIT}%`;

export default function WarpAirfieldScene({ record, identity, onAction }: {
  record: WarpAirfieldRecord | undefined;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  onAction: (action: WarpAirfieldAction) => void;
}) {
  const [foot, setFoot] = useState(() => arriveWarpAirfieldFoot(record ? W05_AIRFIELD_STOPS[record.stage].position : 0));
  const [facing, setFacing] = useState<-1 | 1>(record?.stage === "landed" ? -1 : 1);
  const [dial, setDial] = useState<WarpAirfieldDial>("trait");
  const [lane, setLane] = useState<WarpAirfieldLane>("milieu");
  const stage = warpAirfieldNextStage(record?.stage);
  if (!stage) return null;
  const stop = W05_AIRFIELD_STOPS[stage];
  const airborne = stop.lane !== undefined;
  const action: WarpAirfieldAction = { kind: stage, at: airborne ? stop.position : foot.at, lane, dial };

  function walk(direction: -1 | 1) {
    setFacing(direction);
    setFoot(previous => walkWarpAirfieldFoot(previous, direction));
  }

  function onTerrainKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    if (airborne && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      const delta = event.key === "ArrowUp" ? -1 : 1;
      setLane(previous => airLanes[Math.max(0, Math.min(2, airLanes.indexOf(previous) + delta))]);
    } else if (!airborne && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      walk(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  const blockedLeft = foot.at === 0 || walkWarpAirfieldFoot(foot, -1) === foot;
  const blockedRight = foot.at === W05_AIRFIELD_LIMIT || walkWarpAirfieldFoot(foot, 1) === foot;
  const nearBeam = foot.at > 11 && foot.at < 18;

  return <section className={shared.scene} data-warp-airfield data-w05-stage={stage} data-w05-position={foot.at}
    data-w05-phase={foot.phase} data-w05-lane={lane} aria-labelledby="warp-airfield-heading">
    <h4 id="warp-airfield-heading">Le carnet des trois feux</h4>
    <p>{stop.instruction}</p>
    <div className={shared.terrain + " " + (airborne ? styles.sky : styles.hangar)} role="group"
      aria-label={airborne ? "Couloirs du vol de reconnaissance" : "Hangar et piste"} tabIndex={0} onKeyDown={onTerrainKey}>
      {airborne ? <div className={styles.lanes}>
        {airLanes.map(level => <div key={level} data-level={level} data-corridor={stop.lane === level} className={styles.lane}>
          <span>{level === "milieu" ? "Couloir central" : level === "bas" ? "Couloir bas" : "Couloir haut"}</span>
          <span>{stop.lane === level ? "Repère" : ""}</span>
          {lane === level && <strong className={styles.flightIcon}>Module</strong>}
        </div>)}
      </div> : <>
        <div className={styles.floor} aria-hidden="true" />
        <div className={styles.generator} aria-hidden="true" />
        <div className={styles.beam} data-lit={foot.phase !== 2} aria-hidden="true" />
        <span className={shared.landmark} style={{ left: percent(0), bottom: floor }} data-near={foot.at === 0}>Ancre Warp</span>
        {stop.position > 0 && <span className={shared.landmark} style={{ left: percent(stop.position), bottom: floor }}
          data-near={foot.at === stop.position}>{stop.action}</span>}
        <WarpWalker identity={identity} position={foot.at} facing={facing} limit={W05_AIRFIELD_LIMIT}
          floor={floor} inset={10} crouched={foot.covered} lightLoadout />
      </>}
    </div>
    {airborne ? <div className={shared.actions} role="group" aria-label="Altitude">
      {airLanes.map(level => <button type="button" key={level} aria-pressed={lane === level}
        data-w05-altitude={level} onClick={() => setLane(level)}>{level === "milieu" ? "Altitude centrale" : `Altitude ${level === "bas" ? "basse" : "haute"}`}</button>)}
    </div> : <>
      <div className={shared.actions} role="group" aria-label="Déplacements du chasseur">
        <button type="button" data-w05-walk="left" disabled={blockedLeft} onClick={() => walk(-1)}>Marcher à gauche</button>
        <button type="button" data-w05-walk="right" disabled={blockedRight} onClick={() => walk(1)}>Marcher à droite</button>
        {nearBeam && <>
          <button type="button" data-w05-cover aria-pressed={foot.covered}
            onClick={() => setFoot(previous => ({ ...previous, covered: !previous.covered }))}>S’accroupir</button>
          <button type="button" data-w05-wait onClick={() => setFoot(waitWarpAirfieldFoot)}>Attendre un battement</button>
          <span role="status">{foot.phase === 2 ? "Piste sombre" : "Faisceau sur la piste"}</span>
        </>}
      </div>
      {stage === "logged" && <div className={shared.actions} role="group" aria-label="Cadran du carnet">
        <span>Signe observé · Anneau</span>
        {dials.map(symbol => <button type="button" key={symbol} data-w05-dial={symbol}
          aria-pressed={dial === symbol} onClick={() => setDial(symbol)}>{symbol}</button>)}
      </div>}
    </>}
    <button type="button" data-w05-action={stage} disabled={!warpAirfieldAccepts(stage, action)}
      onClick={() => onAction(action)}>{stop.action}</button>
  </section>;
}
