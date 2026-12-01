"use client";

/* eslint-disable @next/next/no-img-element -- registered transparent environment prop */
import { useState, type KeyboardEvent } from "react";
import type { SaveGame } from "./types";
import { WarpWalker } from "./WarpCommonSceneR2";
import { WarpHazardsV207, useWarpRealtimeV207 } from "./WarpRealtimeV207";
import {
  W03_HARBOR_ART, W03_HARBOR_LIMIT, warpHarborNextStage, warpHarborPosition,
  type WarpHarborAction, type WarpHarborRecord,
} from "./systems/warpHarborW03";
import styles from "./WarpFjordScene.module.css";
import harborStyles from "./WarpHarborScene.module.css";

export default function WarpHarborScene({ record, alerted, identity, onAction }: {
  record: WarpHarborRecord | undefined;
  alerted: boolean;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  onAction: (action: WarpHarborAction) => void;
}) {
  const [at, setAt] = useState(record ? warpHarborPosition(record.stage, alerted) : 0);
  const [facing, setFacing] = useState<-1 | 1>(record?.stage === "copied" ? -1 : 1);
  const realtimeV207 = useWarpRealtimeV207("harbor", at, false, cell => setAt(cell));
  const stage = warpHarborNextStage(record?.stage);
  const target = stage === null ? 0 : warpHarborPosition(stage, alerted);
  const floor = "19%";
  const positionAt = (position: number) => 10 + 80 * position / W03_HARBOR_LIMIT + "%";
  const copyLabel = alerted ? "Marque du ponton bas" : "Registre d’amarrage";
  const hints = {
    observed: "Approche de la lanterne pour observer le quai.",
    copied: alerted ? "Le quai est surveillé. Rejoins la marque au ponton bas." : "Le passage est libre. Rejoins le registre au bout du ponton.",
    returned: "Ramène le relevé à la fenêtre de retour.",
  };

  function move(direction: -1 | 1) {
    if (!realtimeV207.gate(at, at + direction)) return;
    setFacing(direction);
    setAt(position => Math.max(0, Math.min(W03_HARBOR_LIMIT, position + direction)));
  }

  function onWalkKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey ||
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  return <section className={styles.scene} aria-labelledby="warp-harbor-title" data-warp-harbor
    data-harbor-stage={stage ?? "complete"} data-harbor-position={at} data-harbor-alerted={String(alerted)}>
    <h4 id="warp-harbor-title">Le registre du quai</h4>
    {stage && <p>{hints[stage]}</p>}
    <div className={`${styles.terrain} ${harborStyles.terrain}`} role="group" aria-label="Quai de 1715"
      tabIndex={0} onKeyDown={onWalkKey}>
      <div className={`${styles.track} ${harborStyles.quay}`} aria-hidden="true" style={{ left: positionAt(0), right: "10%", bottom: floor }} />
      <img className={harborStyles.boat} src={W03_HARBOR_ART} alt="" width={1774} height={887} />
      <span className={styles.landmark} style={{ left: positionAt(0), bottom: floor }} data-near={at === 0}>Ancre Warp</span>
      <span className={styles.landmark} style={{ left: positionAt(warpHarborPosition("observed", alerted)), bottom: floor }}
        data-near={stage === "observed" && at === target}>Lanterne</span>
      {record && <span className={styles.landmark} style={{ left: positionAt(warpHarborPosition("copied", alerted)), bottom: floor }}
        data-near={stage === "copied" && at === target}>{copyLabel}</span>}
      <WarpHazardsV207 sceneKey="harbor" limit={W03_HARBOR_LIMIT} inset={10} floor={floor} clock={realtimeV207.clock} alert={realtimeV207.alert} airborne={realtimeV207.airborne} notice={realtimeV207.notice} onJump={realtimeV207.jump} />
      <WarpWalker airborne={realtimeV207.airborne} identity={identity} position={at} facing={facing} limit={W03_HARBOR_LIMIT} floor={floor} inset={10} />
    </div>
    <div className={styles.actions} role="group" aria-label="Déplacements et gestes au port">
      <button type="button" data-harbor-walk="left" disabled={at === 0} onClick={() => move(-1)}>Marcher à gauche</button>
      <button type="button" data-harbor-walk="right" disabled={at === W03_HARBOR_LIMIT} onClick={() => move(1)}>Marcher à droite</button>
      {stage && <button type="button" data-harbor-action={stage} disabled={at !== target} onClick={() => onAction({ kind: stage, at })}>
        {stage === "observed" ? "Observer le quai" : stage === "copied" ? "Copier le relevé" : "Franchir la fenêtre avec le relevé"}
      </button>}
    </div>
  </section>;
}
