"use client";
import { useEffect, useRef, useState } from "react";
import { nextZoneV208, skillInZoneV208, skillNeedleV208, type SkillCheckSpecV208 } from "./systems/skillCheckV208";
import styles from "./SkillCheckV208.module.css";

/** V208 — cadran du bracelet : E, Espace ou clic quand l'aiguille est dans la zone rouge. */
export default function SkillCheckV208({ label, spec, disabled, reducedMotion = false, onSuccess }: {
  label: string; spec: SkillCheckSpecV208; disabled: boolean; reducedMotion?: boolean; onSuccess: () => void;
}) {
  const [t, setT] = useState(0);
  const [hits, setHits] = useState(0);
  const [zone, setZone] = useState<readonly [number, number]>(spec.zone);
  const [miss, setMiss] = useState(false);
  const live = useRef({ t: 0, hits: 0, zone: spec.zone as readonly [number, number], disabled, onSuccess });
  useEffect(() => { live.current = { ...live.current, hits, zone, disabled, onSuccess }; });
  useEffect(() => {
    if (disabled) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => { live.current.t += Math.min(.1, (now - last) / 1000) * (reducedMotion ? .5 : 1); last = now; setT(live.current.t); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [disabled, reducedMotion]);
  const attempt = () => {
    const c = live.current;
    if (c.disabled) return;
    if (!skillInZoneV208(skillNeedleV208(c.t, spec.period), c.zone)) { setMiss(true); return; }
    setMiss(false);
    const n = c.hits + 1;
    if (n >= spec.hits) { setHits(0); setZone(spec.zone); c.onSuccess(); return; }
    setHits(n); setZone(nextZoneV208(c.zone, n));
  };
  const attemptRef = useRef(attempt);
  useEffect(() => { attemptRef.current = attempt; });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.repeat || (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName))) return;
      if (e.key.toLowerCase() === "e" || (e.key === " " && !(el && el.tagName === "BUTTON"))) { e.preventDefault(); attemptRef.current(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const needle = skillNeedleV208(t, spec.period);
  return <div className={styles.check} data-skill-check-v208={label} data-hits={hits} data-miss={miss}>
    <div className={styles.dial} aria-hidden="true">
      <span className={styles.zone} style={{ left: zone[0] * 100 + "%", width: (zone[1] - zone[0]) * 100 + "%" }} />
      <span className={styles.needle} style={{ left: needle * 100 + "%" }} />
    </div>
    <button type="button" disabled={disabled} onClick={attempt} data-skill-check-action>{label} · {hits}/{spec.hits}</button>
    <span className={styles.hint} role="status">{miss ? "Trop tôt ou trop tard : reprends le geste." : "E ou Espace quand l’aiguille est dans la zone rouge."}</span>
  </div>;
}
