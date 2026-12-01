import { EARTH_TARGET_MARKS, earthTargetReading, type EarthTargetMark } from "./systems/earthTargetMarks";
import type { EarthFieldGoal, EarthFieldView } from "./systems/earthFieldContracts";
import styles from "./EarthFieldPanel.module.css";

export function EarthTargetGlyph({ mark, size = 30 }: { mark: EarthTargetMark; size?: number }) {
  return <img src={"/game/interface/v212/earth-target-marks/" + mark + ".webp"} className={styles.sign}
    width={size} height={size} alt="" draggable={false} />;
}

export function EarthBiomaskAnalysis({ goal, view, blocked, onScan }: {
  goal: EarthFieldGoal | null;
  view: EarthFieldView;
  blocked: boolean;
  onScan(): void;
}) {
  const reading = earthTargetReading(goal, view);
  const mark = reading?.stored;
  const descriptor = mark && EARTH_TARGET_MARKS[mark];
  return <section className={styles.analysis} aria-label="Analyse du biomask" data-earth-analysis>
    <div className={styles.scanReadout} aria-live="polite">
      {mark && <EarthTargetGlyph mark={mark} size={48} />}
      <div>
        <strong>{mark && mark !== "uncertain" ? goal?.contact?.name : reading ? "Signature à identifier" : "Aucun contact"}</strong>
        {descriptor && <span data-earth-mark={mark}>{descriptor.color} · {descriptor.label}. {descriptor.rule}</span>}
        {reading && <span>Distance · {reading.distance} {reading.distance === 1 ? "case" : "cases"}{reading.distance > 4 && !mark ? " · portée du scan dépassée (4 cases)" : ""}</span>}
      </div>
    </div>
    {reading && <button type="button" className="alien-button" disabled={blocked || !reading.canScan}
      onClick={onScan} data-earth-scan-target>Scanner le contact</button>}
    <details className={styles.scanLegend}>
      <summary>Code des marques</summary>
      <ul>{Object.entries(EARTH_TARGET_MARKS).map(([id, item]) =>
        <li key={id}><EarthTargetGlyph mark={id as EarthTargetMark} /><span><strong>{item.color}</strong> · {item.label}</span></li>
      )}</ul>
    </details>
  </section>;
}
