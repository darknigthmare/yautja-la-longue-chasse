"use client";
import { useEffect, useRef } from "react";
import styles from "./BlackGodSceneV207.module.css";

/**
 * V207 — épreuve de la Black God jouée en scène : la menace de chaque phase est visible et annonce
 * son attaque (queue en arc, acide, cri), le chasseur réagit au clavier. Touches : 1–3 pour les actions
 * de la phase ; pendant l'Ancienne, Espace = esquiver, F = reculer et frapper au plasma, G = tenir masque baissé.
 * Les règles restent celles de blackGodV162 (mêmes actions, mêmes blessures).
 */
export const BLACK_GOD_KEYS_V207: Readonly<Record<string, string>> = Object.freeze({ " ": "esquiver", f: "frapper-a-distance", g: "tenir-la-position" });

export default function BlackGodSceneV207({ phase, attack, actions, wounds, maxWounds, disabled, onAction }: {
  phase: string; attack: string | null; actions: readonly { id: string; label: string }[]; wounds: number; maxWounds: number;
  disabled: boolean; onAction: (id: string) => void;
}) {
  const cb = useRef({ actions, disabled, onAction });
  useEffect(() => { cb.current = { actions, disabled, onAction }; });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const c = cb.current, t = e.target as HTMLElement | null;
      if (c.disabled || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (t && /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName))) return;
      const mapped = BLACK_GOD_KEYS_V207[e.key.toLowerCase()];
      const n = Number(e.key);
      const id = mapped && c.actions.some(a => a.id === mapped) ? mapped : n >= 1 && n <= c.actions.length ? c.actions[n - 1].id : null;
      if (id) { e.preventDefault(); c.onAction(id); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const foe = phase === "reines" ? "queens" : phase === "avatar" ? "avatar" : phase === "mental" ? "mental" : "elder";
  return <div className={styles.stage} data-black-god-scene-v207={phase} data-attack={attack ?? "none"}>
    <svg viewBox="0 0 760 260" role="img" aria-label={"Épreuve de la Black God · " + phase}>
      <rect width="760" height="260" className={styles.sky} />
      <path d="M0 210 Q380 180 760 210 L760 260 L0 260 Z" className={styles.ground} />
      {foe === "queens" && [470, 610].map(x => <g key={x} transform={`translate(${x} 205)`} className={styles.foe}>
        <path d="M-60 0 Q-40 -60 0 -70 Q40 -80 70 -60 L80 -90 Q60 -120 20 -110 L-10 -80 Q-40 -40 -60 0 Z" /></g>)}
      {foe === "elder" && <g transform="translate(560 205)" className={styles.foe} data-attack={attack ?? "none"}>
        <path className={styles.elderBody} d="M-70 0 Q-60 -70 -10 -90 Q30 -100 60 -80 L90 -120 Q70 -150 30 -140 L0 -100 Q-50 -60 -70 0 Z" />
        <path className={styles.tail} d="M-60 -20 Q-120 -40 -150 -10" />
        {attack === "sang-acide" && <circle cx="-20" cy="-60" r="28" className={styles.acid} />}
        {attack === "cri" && <circle cx="70" cy="-110" r="40" className={styles.scream} />}
      </g>}
      {foe === "avatar" && <g transform="translate(580 210)" className={styles.foe}><path d="M-90 0 L-60 -180 L0 -220 L60 -180 L90 0 Z" />
        {[-40, 0, 40].map(x => <circle key={x} cx={x} cy={-140} r="8" className={styles.weak} />)}</g>}
      {foe === "mental" && <g className={styles.mist}>{[200, 380, 560].map(x => <circle key={x} cx={x} cy="140" r="70" />)}</g>}
      <g transform="translate(180 210)" className={styles.hunter}>
        <path d="M-12 0 L-9 -46 L-16 -82 Q0 -98 16 -82 L9 -46 L12 0 Z" /><path d="M-15 -82 Q0 -110 15 -82 Z" className={styles.mask} />
        <circle cx="-5" cy="-88" r="2" className={styles.laser} /><circle cx="1" cy="-91" r="2" className={styles.laser} /><circle cx="7" cy="-88" r="2" className={styles.laser} />
      </g>
      <g transform="translate(20 20)">{Array.from({ length: maxWounds }, (_, i) => <rect key={i} x={i * 18} width="14" height="8" className={i < wounds ? styles.wound : styles.vital} />)}</g>
    </svg>
    <p className={styles.keys} aria-hidden="true">{phase === "ancienne" ? "Espace esquiver · F plasma à distance · G tenir, masque baissé" : actions.map((a, i) => `${i + 1} ${a.label}`).join(" · ")}</p>
  </div>;
}
