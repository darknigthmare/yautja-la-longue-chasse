import { useId } from "react";
import { EarthSign } from "./EarthInstrumentsV210";
import type { EarthFieldView } from "./systems/earthFieldContracts";
import { earthHiveGrowth, EARTH_HIVE_SPREAD_COST } from "./systems/earthHiveContainment";
import styles from "./EarthHiveGauge.module.css";

export default function EarthHiveGauge({ view }: { view: EarthFieldView }) {
  const title = useId();
  const pressure = view.hivePressure;
  if (pressure === undefined) return null;
  const growth = earthHiveGrowth(view.completed);
  const spread = pressure >= 100;
  const image = spread ? "propagation" : view.completed.includes("resine") ? "reine" : "cocon";
  const phase = spread ? "La mine est atteinte." : !growth ? "Ruche contenue." : view.completed.includes("reine")
    ? "Jeune reine éliminée." : "La ruche s’étend vers la mine.";
  return <section className={styles.instrument} aria-labelledby={title} data-earth-hive={pressure}>
    <img className={styles.scene} src={"/game/interface/v211/terre-protocoles/" + image + ".webp"} alt="" width={320} height={572} />
    <div><h4 id={title}><EarthSign id="ruche" size={26} /> Propagation de la ruche</h4>
      <div className={styles.measure}><span className={styles.meter} role="meter" aria-labelledby={title}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={pressure} aria-valuetext={pressure + " % · " + phase}>
        <span style={{ clipPath: "inset(0 " + (100 - pressure) + "% 0 0)" }} /></span><b>{pressure} %</b></div>
      <p>{phase} {!spread && growth > 0 && "+" + growth + " % par tour."}</p>
      {!spread && growth > 0 && <small>À 100 %, la mine est infestée et l’Indice augmente de {EARTH_HIVE_SPREAD_COST}.</small>}
    </div>
  </section>;
}
