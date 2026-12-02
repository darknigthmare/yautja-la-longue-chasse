"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  WARP_JUMP_SECONDS_V207, WARP_TERRAIN_V207, warpAlertStepV207, warpFallbackCellV207, warpSentryPoseV207, warpStepBlockedV207,
  type WarpSceneKeyV207,
} from "./systems/warpRealtimeV207";
import styles from "./WarpRealtimeV207.module.css";

/**
 * V207 — état temps réel d'une scène Warp : saut (Espace), obstacles, sentinelles et jauge d'alerte.
 * `gate(from, to)` est appelé par le `move` de la scène avant de changer de case.
 */
export function useWarpRealtimeV207(key: WarpSceneKeyV207, at: number, crouched: boolean, onSpotted: (fallback: number) => void, active = true) {
  const [airborne, setAirborne] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [clock, setClock] = useState(0);
  const [alert, setAlert] = useState(0);
  const state = useRef({ at, crouched, alert: 0, t: 0, onSpotted });
  useEffect(() => { state.current.at = at; state.current.crouched = crouched; state.current.onSpotted = onSpotted; }, [at, crouched, onSpotted]);
  const jump = useCallback(() => {
    setAirborne(true);
    window.setTimeout(() => setAirborne(false), WARP_JUMP_SECONDS_V207 * 1000);
  }, []);
  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (document.activeElement?.closest("dialog:modal")) return;
      if (e.key === " " && !e.repeat && !(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "BUTTON"))) { e.preventDefault(); jump(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, jump]);
  useEffect(() => {
    if (!active || WARP_TERRAIN_V207[key].sentries.length === 0) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(.1, (now - last) / 1000); last = now;
      if (document.activeElement?.closest("dialog:modal")) { raf = requestAnimationFrame(tick); return; }
      const s = state.current; s.t += dt;
      const out = warpAlertStepV207(key, s.alert, s.t, dt, s.at, s.crouched);
      s.alert = out.spotted ? 0 : out.alert;
      if (out.spotted) { setNotice(`${out.seenBy?.label ?? "Une sentinelle"} t’a repéré. Replie-toi au couvert.`); s.onSpotted(warpFallbackCellV207(s.at)); }
      setAlert(s.alert); setClock(s.t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, key]);
  const gate = useCallback((from: number, to: number) => {
    const blocked = warpStepBlockedV207(key, from, to, airborne);
    if (blocked) { setNotice(`${blocked.label} : saute (Espace) pour franchir.`); return false; }
    return true;
  }, [key, airborne]);
  return { airborne, jump, gate, notice, alert, clock };
}

/** Rendu des obstacles, sentinelles (cône de vision) et jauge d'alerte, sur la même échelle que WarpWalker. */
export function WarpHazardsV207({ sceneKey, limit, inset = 10, floor, clock, alert, airborne, notice, onJump }: {
  sceneKey: WarpSceneKeyV207; limit: number; inset?: number; floor?: string; clock: number; alert: number; airborne: boolean;
  notice: string | null; onJump: () => void;
}) {
  const left = (cell: number) => inset + (100 - 2 * inset) * cell / limit + "%";
  const terrain = WARP_TERRAIN_V207[sceneKey];
  return <span className={styles.layer}>
    {terrain.obstacles.map(o => <span key={o.cell} className={styles.obstacle} style={{ left: left(o.cell), bottom: floor }} title={o.label} data-warp-obstacle={o.cell} />)}
    {terrain.sentries.map(s => { const pose = warpSentryPoseV207(s, clock); return <span key={s.id} className={styles.sentry}
      style={{ left: left(pose.x), bottom: floor, ["--facing" as string]: pose.facing, ["--sight" as string]: (100 - 2 * inset) * s.sight / limit + "cqw" }}
      data-warp-sentry={s.id} title={s.label}>
        <img className={styles.sentrySprite} alt="" draggable={false}
          src={`/game/warp/v209/${sceneKey}/${alert > 0 ? "alerte" : Math.floor(clock * 4) % 2 ? "patrouille-02" : "patrouille-01"}.webp`} />
        <span className={styles.cone} />
      </span>; })}
    {terrain.sentries.length > 0 && <span className={styles.alert} role="meter" aria-label="Alerte des sentinelles" aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.round(alert * 100)} style={{ ["--alert" as string]: alert }} />}
    <span className={styles.jumpState} data-airborne={airborne} aria-hidden="true" />
    {notice && <span className={styles.notice} role="status">{notice}</span>}
    <button type="button" className={styles.jump} data-warp-jump onClick={onJump}>Sauter</button>
  </span>;
}
