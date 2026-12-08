"use client";

import { useState, type KeyboardEvent } from "react";
import type { SaveGame } from "./types";
import { WarpWalker } from "./WarpCommonSceneR2";
import { WarpHazardsV207, useWarpRealtimeV207 } from "./WarpRealtimeV207";
import {
  W04_PLAINS_LIMIT, W04_PLAINS_STOPS, warpPlainsNextStage, type WarpPlainsAction, type WarpPlainsRecord,
} from "./systems/warpPlainsW04";
import shared from "./WarpFjordScene.module.css";
import styles from "./WarpPlainsScene.module.css";

const floor = "20%";
const positionAt = (position: number) => 10 + 80 * position / W04_PLAINS_LIMIT + "%";

export default function WarpPlainsScene({ record, identity, onAction }: {
  record: WarpPlainsRecord | undefined;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  onAction: (action: WarpPlainsAction) => void;
}) {
  const [at, setAt] = useState<number>(record ? W04_PLAINS_STOPS[record.stage].position : 0);
  const [facing, setFacing] = useState<-1 | 1>(record?.stage === "tracked" ? -1 : 1);
  const [crouched, setCrouched] = useState(false);
  const realtimeV207 = useWarpRealtimeV207("plains", at, crouched, cell => setAt(cell));
  const stage = warpPlainsNextStage(record?.stage);
  if (!stage) return null;
  const stop = W04_PLAINS_STOPS[stage];

  function move(direction: -1 | 1) {
    if (!realtimeV207.gate(at, at + direction)) return;
    setFacing(direction);
    setAt(position => Math.max(0, Math.min(W04_PLAINS_LIMIT, position + direction)));
  }

  function onWalkKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey ||
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  return <section className={shared.scene} aria-labelledby="warp-plains-title" data-warp-plains
    data-plains-stage={stage} data-plains-position={at} data-plains-crouched={String(crouched)}>
    <h4 id="warp-plains-title">La piste sous le vent</h4>
    <p>{stop.instruction}</p>
    <div className={shared.terrain + " " + styles.terrain} role="group" aria-label="Sentier des Grandes Plaines"
      tabIndex={0} onKeyDown={onWalkKey}>
      <div className={styles.ridge} aria-hidden="true" />
      <div className={styles.wood} aria-hidden="true" />
      <div className={styles.meadow} aria-hidden="true" />
      <div className={shared.track + " " + styles.path} aria-hidden="true" style={{ left: "10%", right: "10%", bottom: floor }} />
      <div className={styles.grass} aria-hidden="true" />
      <span className={shared.landmark} style={{ left: positionAt(0), bottom: floor }} data-near={at === 0}>Ancre Warp</span>
      {stage !== "returned" && <span className={shared.landmark} style={{ left: positionAt(stop.position), bottom: floor }}
        data-near={at === stop.position}>{stop.landmark}</span>}
      <WarpHazardsV207 sceneKey="plains" limit={W04_PLAINS_LIMIT} inset={10} floor={floor} clock={realtimeV207.clock} alert={realtimeV207.alert} airborne={realtimeV207.airborne} notice={realtimeV207.notice} onJump={realtimeV207.jump} />
      <WarpWalker airborne={realtimeV207.airborne} identity={identity}
        position={at} facing={facing} limit={W04_PLAINS_LIMIT} floor={floor} inset={10} crouched={crouched} lightLoadout />
    </div>
    <div className={shared.actions} role="group" aria-label="Déplacements et gestes dans les Plaines">
      <button type="button" data-plains-walk="left" disabled={at === 0} onClick={() => move(-1)}>Marcher à gauche</button>
      <button type="button" data-plains-walk="right" disabled={at === W04_PLAINS_LIMIT} onClick={() => move(1)}>Marcher à droite</button>
      <button type="button" data-plains-crouch aria-pressed={crouched} onClick={() => setCrouched(value => !value)}>S’accroupir</button>
      <button type="button" data-plains-action={stage} disabled={at !== stop.position || (stop.cover && !crouched)}
        onClick={() => onAction({ kind: stage, at, crouched })}>{stop.action}</button>
    </div>
  </section>;
}
