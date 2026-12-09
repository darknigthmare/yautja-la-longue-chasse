"use client";

import { useState } from "react";
import type { SaveGame } from "./types";
import { WarpWalker } from "./WarpCommonSceneR2";
import { WarpHazardsV207, useWarpRealtimeV207 } from "./WarpRealtimeV207";
import { cliffView, W01_CLIFF, W01_CLIFF_ART, W01_RESPONSES, type CliffAction, type WarpCliffRecord } from "./systems/warpCliffW01";
import styles from "./WarpFjordScene.module.css";

const viewLimit = W01_CLIFF.clasp + 2;
const left = (at: number) => 10 + 80 * at / viewLimit + "%";
const championPoses = { cover: "guard", step: "lunge", strike: "off-balance" } as const;
const posts = [
  { at: 0, text: "Ancre Warp" }, { at: W01_CLIFF.tracks, text: "Traces croisées" },
  { at: W01_CLIFF.wall, text: "Mur du guet" }, { at: W01_CLIFF.ridge, text: "Abri de la crête" },
  { at: W01_CLIFF.duel, text: "Cercle du guet" },
] as const;
const cues = {
  cover: "Le champion avance derrière son bouclier. La garde tiendra.",
  step: "Le champion charge. Le passage latéral est dégagé.",
  strike: "Le champion perd son appui. La fenêtre de riposte s’ouvre.",
};
const replies = { cover: "Tenir la garde", step: "Esquiver", strike: "Riposter" };
const prompts = {
  tracks: "Le guetteur a croisé tes traces. Lis-les au premier palier.",
  shelter: "Choisis un abri. Ton approche change l’ordre des échanges.",
  duel: "Monte jusqu’au guet. Lis les intentions du champion.",
  exchange: "Tiens trois échanges. Trois erreurs imposent le retrait.",
  clasp: "Le guetteur cède le passage et dépose son agrafe.",
  return: "Ramène l’agrafe jusqu’à l’ancre pour la sceller à bord.",
  retreat: "Regagne l’ancre. Le départ te permettra de tenter à nouveau le guet.",
  complete: "Le registre du vaisseau conserve l’agrafe.",
};
const goals = [
  { kind: "tracks", at: W01_CLIFF.tracks, label: "Lire les traces croisées" },
  { kind: "duel", at: W01_CLIFF.duel, label: "Entrer dans le cercle du guet" },
  { kind: "clasp", at: W01_CLIFF.clasp, label: "Prendre l’agrafe offerte" },
  { kind: "return", at: 0, label: "Franchir la fenêtre avec l’agrafe" },
  { kind: "retreat", at: 0, label: "Franchir la fenêtre en retrait" },
] as const;

export default function WarpCliffScene({ identity, record, onAction }: {
  identity: Pick<SaveGame, "appearance" | "loadout">;
  record?: WarpCliffRecord; onAction(action: CliffAction): void;
}) {
  const trial = cliffView(record);
  const pose = trial.threat ? championPoses[trial.threat] : "ready";
  const [at, setAt] = useState(trial.checkpoint);
  const [facing, setFacing] = useState<-1 | 1>(trial.phase === "return" || trial.phase === "retreat" ? -1 : 1);
  const realtimeV207 = useWarpRealtimeV207("cliff", at, false, cell => setAt(cell));
  const limit = trial.phase === "tracks" ? W01_CLIFF.tracks : trial.phase === "shelter" ? W01_CLIFF.ridge
    : trial.phase === "clasp" || trial.phase === "return" ? W01_CLIFF.clasp : W01_CLIFF.duel;
  const goal = goals.find(entry => entry.kind === trial.phase);
  const move = (delta: -1 | 1) => {
    if (!realtimeV207.gate(at, at + delta)) return;
    if (at + delta < 0 || at + delta > limit) return;
    setFacing(delta);
    setAt(previous => Math.min(limit, Math.max(0, previous + delta)));
  };

  return <section className={styles.scene} aria-labelledby="warp-w01-cliff" data-warp-cliff
    data-cliff-position={at} data-cliff-phase={trial.phase} data-cliff-errors={trial.errors}>
    <h4 id="warp-w01-cliff">Le champion de la falaise</h4>
    <p>{prompts[trial.phase]}</p>
    <div className={styles.terrain + " " + styles.cliffTerrain} data-cliff-tower
      style={{ backgroundImage: "url(" + W01_CLIFF_ART.tour + ")" }}
      role="group" aria-label="Sentier du guet" tabIndex={0} onKeyDown={event => {
        if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey ||
            (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}>
      <div className={styles.track} aria-hidden="true" style={{ left: left(0), right: "calc(100% - " + left(limit) + ")", bottom: "16%" }} />
      {posts.filter(post => post.at <= limit).map(post => <span key={post.at} className={styles.landmark} data-near={post.at === at}
        style={{ left: left(post.at), bottom: "6%" }}>{post.text}</span>)}
      <WarpHazardsV207 sceneKey="cliff" limit={viewLimit} inset={10} floor="16%" clock={realtimeV207.clock} alert={realtimeV207.alert} airborne={realtimeV207.airborne} notice={realtimeV207.notice} onJump={realtimeV207.jump} />
      <WarpWalker airborne={realtimeV207.airborne} identity={identity} position={at} facing={facing} limit={viewLimit} floor="16%" inset={10} />
      <div className={styles.cliffChampion} aria-hidden="true" style={{ left: left(12.4) }}>
        <span key={trial.phase + ":" + trial.total + ":" + trial.errors} className={styles.cliffChampionPose}
          data-cliff-champion={pose} style={{ backgroundImage: "url(" + W01_CLIFF_ART[pose] + ")" }} />
      </div>
    </div>
    {trial.threat && <p aria-live="polite" data-cliff-cue={trial.threat}>
      {cues[trial.threat]} · Échanges {trial.exchanges}/3 · Erreurs {trial.errors}/3
    </p>}
    <div className={styles.actions} role="group" aria-label="Gestes et déplacements au guet">
      <button type="button" data-cliff-walk="left" disabled={at === 0} onClick={() => move(-1)}>Marcher à gauche</button>
      <button type="button" data-cliff-walk="right" disabled={at >= limit} onClick={() => move(1)}>Marcher à droite</button>
      {goal && <button type="button" data-cliff-act={goal.kind} disabled={at !== goal.at}
        onClick={() => onAction({ kind: goal.kind, at })}>{goal.label}</button>}
      {trial.phase === "shelter" && (["wall", "ridge"] as const).map(cover => <button key={cover} type="button"
        disabled={at !== W01_CLIFF[cover]} data-cliff-shelter={cover} onClick={() => onAction({ kind: "shelter", at, cover })}>
        {cover === "wall" ? "Prendre le mur pour abri" : "S’abriter sur la crête"}
      </button>)}
      {trial.phase === "exchange" && W01_RESPONSES.map(response => <button key={response} type="button"
        disabled={at !== W01_CLIFF.duel} data-cliff-response={response}
        onClick={() => onAction({ kind: "exchange", at, response })}>{replies[response]}</button>)}
    </div>
  </section>;
}
