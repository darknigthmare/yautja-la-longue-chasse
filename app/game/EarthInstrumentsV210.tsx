import { earthHeatSource, type EarthFieldContract, type EarthFieldView, type EarthFieldWindow } from "./systems/earthFieldContracts";
import styles from "./EarthFieldPanel.module.css";

const base = "/game/interface/v210/earth-interface/";
type Sign = "registre" | "briefing" | "orbite" | "cible" | "fenetre" | "indice" | "traces" | "trace-technologie"
  | "chaleur" | "achever" | "epargner" | "don" | "nouvelles" | "voix" | "envoi" | "ruche" | "debrief" | "anciens" | "patient";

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

export function EarthBodyHeat({ contract, view }: { contract: EarthFieldContract; view: EarthFieldView }) {
  if (view.bodyHeat === undefined) return null;
  const heat = view.bodyHeat;
  const source = earthHeatSource(contract, view);
  const location = source === "brasero" ? "Auprès du feu" : source === "machine" ? "Moteur chaud" : "Dans la taïga";
  return <div className={styles.heat} data-earth-body-heat={heat} data-cold={heat <= 25}>
    <img className={styles.thermalScene} src={`/game/interface/v212/iakoutie/${source ?? "taiga"}.webp`}
      alt="" width={48} height={68} />
    <div><strong><EarthSign id="chaleur" size={22} /> Chaleur corporelle</strong>
      <span>{location} · {heat} %</span>
      <span className={styles.instrumentMeter} role="meter" aria-label="Réserve de chaleur corporelle"
        aria-valuenow={heat} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ clipPath: `inset(0 ${100 - heat}% 0 0)` }} />
      </span>
      {heat <= 25 && !source && <small>Réchauffe-toi au feu ou au moteur.</small>}
    </div>
  </div>;
}
