"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps } from "react";
import HunterRigPreview from "./HunterRigPreview";
import { hunterAppearanceHasMask } from "./userHunterVariants";
import { hunterAnatomyReadinessV1 } from "./hunterAnatomyReadinessV1";
import type { HunterRigPose } from "./hunterRig";
import styles from "./BiomaskInspectionPreviewV1.module.css";

type InspectionPose = Exclude<HunterRigPose, "mounted">;
const POSES: readonly { id: InspectionPose; label: string; durationMs: number; loops: boolean }[] = [
  { id: "idle", label: "Repos · respiration", durationMs: 2600, loops: true },
  { id: "walk", label: "Marche", durationMs: 1400, loops: true },
  { id: "run", label: "Course", durationMs: 900, loops: true },
  { id: "jump", label: "Saut", durationMs: 1300, loops: false },
  { id: "fall", label: "Chute", durationMs: 1600, loops: true },
  { id: "climb", label: "Escalade", durationMs: 1800, loops: true },
  { id: "extract", label: "Geste de prélèvement", durationMs: 2200, loops: false },
];

type Props = Omit<ComponentProps<typeof HunterRigPreview>,
  "inspectionMode" | "pose" | "phase" | "speed" | "verticalVelocity" | "extractionProgress" | "rigFrame"> & {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  disabled?: boolean;
  stageClassName?: string;
};

/** Local preview state only. The animation clock never rerenders the campaign or writes a save. */
export default function BiomaskInspectionPreviewV1({
  enabled, onEnabledChange, disabled = false, stageClassName, ...preview
}: Props) {
  const id = useId();
  const [pose, setPose] = useState<InspectionPose>("idle");
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(false);
  const phaseRef = useRef(phase);
  const selected = POSES.find(item => item.id === pose)!;
  const maskAvailable = hunterAppearanceHasMask(preview.appearance);
  const maskWorn = maskAvailable && preview.maskWorn !== false;
  const anatomy = useMemo(() => enabled ? hunterAnatomyReadinessV1(preview.appearance) : null,
    [enabled, preview.appearance]);
  const seek = (next: number) => {
    setPlaying(false);
    const bounded = Math.max(0, Math.min(1, next));
    phaseRef.current = bounded;
    setPhase(bounded);
  };

  useEffect(() => {
    if (!playing || disabled) return;
    let request = 0;
    let previous: number | null = null;
    let paint = 0;
    let current = phaseRef.current;
    const tick = (now: number) => {
      if (document.hidden) { previous = null; request = requestAnimationFrame(tick); return; }
      const elapsed = previous === null ? 0 : Math.min(100, now - previous);
      previous = now;
      const next = current + elapsed / selected.durationMs;
      current = selected.loops ? next % 1 : Math.min(1, next);
      phaseRef.current = current;
      // The control is an inspection player; 30 updates/sec keeps it out of the campaign loop.
      if (now - paint >= 1000 / 30 || (!selected.loops && current === 1)) {
        setPhase(current);
        paint = now;
      }
      if (!selected.loops && current === 1) { setPlaying(false); return; }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    const pauseOnHide = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", pauseOnHide);
    return () => { cancelAnimationFrame(request); document.removeEventListener("visibilitychange", pauseOnHide); };
  }, [playing, disabled, selected]);

  return <div className={styles.workbench} data-biomask-inspection-preview
    data-biomask-inspection-mode={enabled ? "anatomy" : "equipment"}
    data-biomask-inspection-pose={pose} data-biomask-inspection-phase={phase}>
    <fieldset className={styles.controls} disabled={disabled} aria-describedby={`${id}-scope`}>
      <legend>Essai du raccord du biomask</legend>
      <div className={styles.modes} role="group" aria-label="Équipement visible pendant l’essai">
        <button type="button" data-biomask-inspection-anatomy aria-pressed={enabled}
          onClick={() => { setPlaying(false); onEnabledChange(true); }}>Anatomie seule</button>
        <button type="button" data-biomask-inspection-equipment aria-pressed={!enabled}
          onClick={() => { setPlaying(false); onEnabledChange(false); }}>Comparer avec l’équipement</button>
      </div>
      <p id={`${id}-scope`} className={styles.note}>
        {enabled ? "Armure et accessoires séparés masqués pour examiner la tête et le raccord."
          : "Équipement restauré dans cet aperçu pour examiner ses contacts avec le biomask."}
        {" "}La tenue équipée reste conservée.
      </p>
      <p className={styles.note} data-biomask-inspection-mask-status>
        {!maskAvailable ? "Aucun biomask sélectionné : aperçu de l’anatomie. Choisis un masque pour examiner son raccord."
          : maskWorn ? "Biomask porté dans l’aperçu." : "Biomask retiré dans l’aperçu : tête découverte."}
      </p>
      {anatomy?.notices.map(notice => <p key={notice.id} className={styles.note}
        data-biomask-anatomy-notice={notice.id}>{notice.message}</p>)}
      <label className={styles.pose} htmlFor={`${id}-pose`}>Mouvement à examiner
        <select id={`${id}-pose`} data-biomask-inspection-pose-control value={pose} onChange={event => {
          const next = POSES.find(item => item.id === event.currentTarget.value);
          if (next) { setPose(next.id); seek(0); }
        }}>{POSES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      </label>
      <div className={styles.timeline}>
        <label htmlFor={`${id}-phase`}>Avancement de la pose · {Math.round(phase * 100)} %</label>
        <input id={`${id}-phase`} type="range" min={0} max={100} step={1} value={Math.round(phase * 100)}
          data-biomask-inspection-phase-control onChange={event => seek(event.currentTarget.valueAsNumber / 100)} />
        <div className={styles.transport}>
          <button type="button" data-biomask-inspection-start onClick={() => seek(0)}>Début</button>
          <button type="button" data-biomask-inspection-play aria-pressed={playing && !disabled} onClick={() => {
            if (!playing && !selected.loops && phaseRef.current >= 1) { phaseRef.current = 0; setPhase(0); }
            setPlaying(value => !value);
          }}>{playing && !disabled ? "Pause" : "Lire le mouvement"}</button>
        </div>
      </div>
    </fieldset>
    <div className={stageClassName ?? styles.stage}>
      <HunterRigPreview {...preview} inspectionMode={enabled ? "biomask" : undefined}
        pose={pose} phase={phase} speed={pose === "walk" ? 90 : pose === "run" ? 300 : 0}
        verticalVelocity={pose === "fall" ? 480 : 0} extractionProgress={pose === "extract" ? phase : 0} />
    </div>
  </div>;
}
