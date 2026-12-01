"use client";

/* eslint-disable @next/next/no-img-element -- registered transparent environment prop */
import { useId, useState, type KeyboardEvent } from "react";
import { WarpWalker } from "./WarpCommonSceneR2";
import { WarpHazardsV207, useWarpRealtimeV207 } from "./WarpRealtimeV207";
import type { SaveGame } from "./types";
import { W03_HARBOR_ART } from "./systems/warpHarborW03";
import {
  WGB_GREYBACK_LIMIT, WGB_GREYBACK_SIGNAL, WGB_GREYBACK_STOPS,
  warpGreybackAccepts, warpGreybackMessage, warpGreybackNeedsCover, warpGreybackNextStage, warpGreybackWalk,
  type WarpGreybackAction, type WarpGreybackRecord, type WarpGreybackSignals,
} from "./systems/warpGreybackWGB";
import shared from "./WarpFjordScene.module.css";
import styles from "./WarpGreybackScene.module.css";

const floor = "24%";
const offset = (position: number) => 9 + 82 * position / WGB_GREYBACK_LIMIT + "%";
const flashLabels = ["Premier éclat", "Second éclat"] as const;

export default function WarpGreybackScene({ record, identity, onAction }: {
  record?: WarpGreybackRecord;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  onAction: (action: WarpGreybackAction) => void;
}) {
  const heading = useId();
  const [at, setAt] = useState<number>(() => record ? WGB_GREYBACK_STOPS[record.stage].position : 0);
  const [facing, setFacing] = useState<-1 | 1>(record?.stage === "traced" ? -1 : 1);
  const [crouched, setCrouched] = useState(() => warpGreybackNeedsCover(at));
  const realtimeV207 = useWarpRealtimeV207("greyback", at, crouched, cell => setAt(cell));
  const [signals, setSignals] = useState<WarpGreybackSignals>(["long", "court"]);
  const stage = warpGreybackNextStage(record?.stage);
  if (!stage) return null;

  const stop = WGB_GREYBACK_STOPS[stage];
  const action: WarpGreybackAction = { kind: stage, at, crouched, ...(stage === "matched" ? { signals } : {}) };
  const matchedPosition = WGB_GREYBACK_STOPS.matched.position;
  const right = warpGreybackWalk(stage, at, 1, crouched);
  const left = warpGreybackWalk(stage, at, -1, crouched);
  const mayStand = !warpGreybackNeedsCover(at);
  const showsSignal = stage === "matched" && at === matchedPosition;
  const displayedSignal = stage === "matched" ? signals : WGB_GREYBACK_SIGNAL;

  function move(direction: -1 | 1) {
    if (!stage) return;
    if (!realtimeV207.gate(at, at + direction)) return;
    setFacing(direction);
    setAt(position => warpGreybackWalk(stage, position, direction, crouched));
  }

  function onWalkKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
    if (event.key.toLowerCase() === "c" && !event.repeat && (!crouched || mayStand)) {
      event.preventDefault();
      setCrouched(value => !value);
    }
  }

  function toggleFlash(index: 0 | 1) {
    setSignals(previous => {
      const next: [WarpGreybackSignals[0], WarpGreybackSignals[1]] = [...previous];
      next[index] = previous[index] === "court" ? "long" : "court";
      return next;
    });
  }

  return (
    <section className={shared.scene} aria-labelledby={heading} data-warp-greyback
      data-greyback-stage={stage} data-greyback-position={at} data-greyback-crouched={crouched}>
      <h4 id={heading}>La crique des deux feux</h4>
      <p>{stop.instruction}</p>
      {record && <p className={styles.report} role="status">{warpGreybackMessage(record.stage)}</p>}
      <div className={shared.terrain + " " + styles.terrain} role="group" aria-label="Crique des deux feux"
        tabIndex={0} onKeyDown={onWalkKey}>
        <div className={styles.headland} aria-hidden="true" />
        <div className={styles.water} aria-hidden="true" />
        <div className={styles.coveLights} aria-hidden="true" />
        <div className={styles.dock} aria-hidden="true" />
        <img className={styles.boat} src={W03_HARBOR_ART} alt="" width={1774} height={887} />
        <div className={shared.track + " " + styles.path} aria-hidden="true" style={{ left: offset(0), right: "9%", bottom: floor }} />
        <div className={styles.cover} aria-hidden="true" style={{ left: offset(matchedPosition) }} />
        <div className={styles.lanterns} aria-hidden="true" style={{ left: offset(matchedPosition) }}>
          {displayedSignal.map((flash, index) => <span key={index} data-flash={flash} />)}
        </div>
        <span className={shared.landmark + " " + styles.anchor} style={{ left: offset(0), bottom: floor }}
          data-near={at === 0}>Ancre Warp</span>
        {stage !== "returned" && (
          <span className={shared.landmark} style={{ left: offset(stop.position), bottom: floor }}
            data-near={at === stop.position}>{stop.landmark}</span>
        )}
        <WarpHazardsV207 sceneKey="greyback" limit={WGB_GREYBACK_LIMIT} inset={9} floor={floor} clock={realtimeV207.clock} alert={realtimeV207.alert} airborne={realtimeV207.airborne} notice={realtimeV207.notice} onJump={realtimeV207.jump} />
        <WarpWalker airborne={realtimeV207.airborne} identity={identity} position={at} facing={facing} limit={WGB_GREYBACK_LIMIT}
          floor={floor} inset={9} crouched={crouched} lightLoadout />
      </div>
      {showsSignal && (
        <div className={shared.actions + " " + styles.signalControls} role="group" aria-label="Signaux de la lanterne">
          {([0, 1] as const).map(index => (
            <button key={index} type="button" data-greyback-signal={index} onClick={() => toggleFlash(index)}>
              {flashLabels[index]} · {signals[index]}
            </button>
          ))}
        </div>
      )}
      <div className={shared.actions} role="group" aria-label="Déplacements et gestes dans la crique">
        <button type="button" data-greyback-walk="left" disabled={left === at} onClick={() => move(-1)}>Marcher à gauche</button>
        <button type="button" data-greyback-walk="right" disabled={right === at} onClick={() => move(1)}>Marcher à droite</button>
        <button type="button" data-greyback-crouch aria-pressed={crouched} disabled={crouched && !mayStand}
          onClick={() => setCrouched(value => !value)}>S’accroupir</button>
        <button type="button" data-greyback-action={stage} disabled={!warpGreybackAccepts(stage, action)}
          onClick={() => onAction(action)}>{stop.action}</button>
      </div>
    </section>
  );
}
