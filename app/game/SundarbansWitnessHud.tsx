import { useId } from "react";
import { EarthSign } from "./EarthInstrumentsV210";
import { SUNDARBANS_UPLOAD_TICKS, sundarbansFisherman, type SundarbansView } from "./systems/earthSundarbans";
import styles from "./SundarbansWitnessHud.module.css";

export default function SundarbansWitnessHud({ survey }: { survey: SundarbansView }) {
  const id = useId();
  const camera = survey.camera;
  if (!camera || camera.state === "waiting") return null;
  const active = camera.state === "uploading";
  const x = sundarbansFisherman(survey).x + 1;
  const percent = camera.state === "sent" ? 100 : Math.round(100 * camera.elapsed / SUNDARBANS_UPLOAD_TICKS);
  const status = active ? "Le pêcheur filme en fuyant sur la berge · repère " + x + "."
    : camera.state === "sent" ? "Image transmise · Indice +8."
    : camera.state === "escaped" ? "Le pêcheur s’est enfui avant l’envoi · Indice +4."
    : "Appareil neutralisé · Indice −3. Le pêcheur est indemne.";
  return <section className={styles.upload} aria-labelledby={id} data-sundarbans-witness={camera.state}>
    <EarthSign id="envoi" size={40} />
    <div><strong id={id}>Envoi d’image</strong>
      {(active || camera.state === "sent") && <div className={styles.readout}><span className={styles.meter}
        role="meter" aria-labelledby={id} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <span style={{ width: percent + "%" }} /></span><b>{percent} %</b></div>}
      <p role="status">{status}</p>
    </div>
  </section>;
}
