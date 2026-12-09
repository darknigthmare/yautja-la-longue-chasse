"use client";
/* eslint-disable @next/next/no-img-element -- retain the five original source dimensions and alpha */

import { useEffect, useRef, useState } from "react";
import {
  CANOPY_DEPLOYMENT_POSES_V257 as poses,
  CANOPY_DEPLOYMENT_STEP_MS_V257,
  canopyNativeDimensionsMatchV257,
  canopySourceAttemptV257,
  canopySourceUrlV257,
  retryCanopySourceV257,
  type CanopyDeploymentPoseV257,
} from "./canopyDeploymentV257";
import styles from "./CanopyDeploymentPreviewV257.module.css";

type SourceStatus = "loading" | "ready" | "failed";
type Direction = -1 | 0 | 1;
const initialAttempts = () => Object.fromEntries(poses.map(pose => [pose.id, canopySourceAttemptV257(pose.src) ?? 0]));
const initialStatuses = () => Object.fromEntries(poses.map(pose => [pose.id, "loading" as SourceStatus]));

/** Unmounted whenever the details closes, including all pending playback timers. */
function CanopyDeploymentPlayerV257() {
  const [active, setActive] = useState(poses.length - 1);
  const [direction, setDirection] = useState<Direction>(0);
  const [statuses, setStatuses] = useState<Record<string, SourceStatus>>(initialStatuses);
  const [attempts, setAttempts] = useState<Record<string, number>>(initialAttempts);
  const currentAttempts = useRef(attempts);
  const [reducedMotion, setReducedMotion] = useState(() => typeof window !== "undefined"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [visible, setVisible] = useState(() => typeof document !== "undefined" && !document.hidden);
  const allReady = poses.every(pose => statuses[pose.id] === "ready");
  const canPlay = allReady && visible && !reducedMotion;
  const selected = poses[active];
  const failed = poses.filter(pose => statuses[pose.id] === "failed");

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      setReducedMotion(media.matches);
      if (media.matches) setDirection(0);
    };
    const onVisibility = () => {
      setVisible(!document.hidden);
      if (document.hidden) setDirection(0);
    };
    media.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      media.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!direction || !canPlay) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(poses.length - 1, Math.max(0, active + direction));
      setActive(next);
      if (next === 0 || next === poses.length - 1) setDirection(0);
    }, CANOPY_DEPLOYMENT_STEP_MS_V257);
    return () => window.clearTimeout(timer);
  }, [active, direction, canPlay]);

  const settleSource = (pose: CanopyDeploymentPoseV257, attempt: number, status: SourceStatus) => {
    // A cached load or failed request from an older attempt must not settle its replacement.
    if (currentAttempts.current[pose.id] !== attempt) return;
    setStatuses(current => current[pose.id] === status ? current : { ...current, [pose.id]: status });
    if (status === "failed") setDirection(0);
  };
  const retryFailed = () => {
    setDirection(0);
    const next = { ...currentAttempts.current };
    const retryIds: string[] = [];
    for (const pose of failed) {
      const attempt = retryCanopySourceV257(pose.src);
      if (attempt === undefined) continue;
      next[pose.id] = attempt;
      retryIds.push(pose.id);
    }
    currentAttempts.current = next;
    setAttempts(next);
    setStatuses(current => ({ ...current, ...Object.fromEntries(retryIds.map(id => [id, "loading"])) }));
  };
  const choosePose = (index: number) => {
    setDirection(0);
    setActive(index);
  };

  return <div className={styles.canopyPlayer} data-canopy-deployment-player-v257
    data-canopy-active-pose-v257={selected.id} data-canopy-playback-v257={direction === -1 ? "folding" : direction === 1 ? "deploying" : "stopped"}
    data-canopy-source-ready-v257={allReady}>
    <div className={styles.canopyStage}>
      {poses.map((pose, index) => {
        const attempt = attempts[pose.id];
        const displayed = index === active && statuses[pose.id] === "ready";
        return <img key={`${pose.id}:${attempt}`} src={canopySourceUrlV257(pose.src, attempt) ?? undefined}
          width={pose.width} height={pose.height} alt={displayed ? `Canopy Glider — ${pose.label.toLocaleLowerCase("fr")}` : ""}
          draggable={false} decoding="async" aria-hidden={!displayed} hidden={!displayed}
          data-canopy-pose-v257={pose.id} data-canopy-attempt-v257={attempt} data-canopy-source-state-v257={statuses[pose.id]}
          onLoad={event => settleSource(pose, attempt, canopyNativeDimensionsMatchV257(pose,
            event.currentTarget.naturalWidth, event.currentTarget.naturalHeight) ? "ready" : "failed")}
          onError={() => settleSource(pose, attempt, "failed")} />;
      })}
      {statuses[selected.id] !== "ready" && <p className={styles.canopyStageNotice} role="status">
        {statuses[selected.id] === "failed" ? "Cette pose est indisponible. Les autres vues restent consultables." : "Chargement de cette pose…"}
      </p>}
    </div>
    <p className={styles.canopyPoseLabel} aria-live="polite">{selected.label}</p>
    <div className={styles.canopyPoseButtons} role="group" aria-label="Poses des ailes">
      {poses.map((pose, index) => <button key={pose.id} type="button" aria-pressed={active === index}
        onClick={() => choosePose(index)}>{pose.label}</button>)}
    </div>
    <div className={styles.canopyPlaybackButtons} role="group" aria-label="Lecture du déploiement">
      <button type="button" disabled={!canPlay || active === 0} onClick={() => setDirection(-1)}>Replier</button>
      <button type="button" disabled={!canPlay || active === poses.length - 1} onClick={() => setDirection(1)}>Déployer</button>
      <button type="button" disabled={!direction} onClick={() => setDirection(0)}>Arrêter</button>
    </div>
    {reducedMotion && <p>Les mouvements réduits sont activés. Choisissez chaque pose avec les boutons.</p>}
    {!!failed.length && <div role="status"><p>{failed.length === 1 ? "Une vue n’a pas pu être chargée." : "Plusieurs vues n’ont pas pu être chargées."}
      {" "}La lecture reprendra lorsque toutes les vues seront disponibles.</p>
      <button type="button" onClick={retryFailed}>Recharger les vues indisponibles</button></div>}
    <p>Étude du déploiement des ailes, à valider. Les détails du harnais varient entre les poses.</p>
    <p>Cette création originale reste une étude visuelle ; son adaptation au pilote et au vol demande une revue.</p>
  </div>;
}

export default function CanopyDeploymentPreviewV257() {
  const [open, setOpen] = useState(false);
  return <details className={styles.canopyStudy} data-canopy-deployment-v257
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Déploiement des ailes · cinq poses</summary>
    {open && <CanopyDeploymentPlayerV257 />}
  </details>;
}
