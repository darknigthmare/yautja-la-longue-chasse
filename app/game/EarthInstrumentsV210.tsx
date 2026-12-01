import type { EarthFieldWindow } from "./systems/earthFieldContracts";
import styles from "./EarthFieldPanel.module.css";

const base = "/game/interface/v210/earth-interface/";
type Sign = "registre" | "briefing" | "orbite" | "cible" | "fenetre" | "indice" | "traces" | "trace-technologie"
  | "achever" | "epargner" | "don" | "nouvelles" | "voix" | "debrief" | "anciens" | "patient";

export function EarthSign({ id, size = 30 }: { id: Sign; size?: number }) {
  return <img className={styles.sign} src={base + id + ".webp"} width={size} height={size} alt="" draggable={false} />;
}

export function EarthIndexMeter({ value }: { value: number }) {
  const indice = Math.max(0, Math.min(100, value));
  return <span className={styles.instrument} data-earth-indice={indice}>
    <EarthSign id="indice" /><span>Indice {indice} / 100</span>
    <span className={styles.instrumentMeter} role="meter" aria-label="Indice des transmissions" aria-valuenow={indice} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ clipPath: `inset(0 ${100 - indice}% 0 0)` }} />
    </span>
  </span>;
}

/** The contract's observation cycle advances once per accepted turn. */
export function earthWindowReadout(window: EarthFieldWindow, turn: number): string {
  const isOpen = (at: number) => window.open.includes(at % window.period);
  const open = isOpen(turn);
  for (let offset = 1; offset <= window.period; offset++) {
    if (isOpen(turn + offset) === open) continue;
    return (open ? "Ouverte · fermeture" : "Fermée · ouverture") + " dans " + offset + (offset === 1 ? " tour" : " tours");
  }
  return open ? "Ouverte" : "Fermée";
}
