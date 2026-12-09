"use client";

import { useId } from "react";
import { MIMICRY_CLIPS_V275, MAX_MIMICRY_TRAPS_V275, type MimicryClipIdV275,
  type MimicryPlacementV275, type MimicryTriggerV275 } from "../systems/mimicryTrapsV275";
import { normalizeMimicryProgramV275, updateMimicryProgramV275,
  type MimicryProgramV275, type MimicryProgrammableGearV275 } from "../systems/mimicryProgramV275";
import styles from "./HuntMimicryControlsV275.module.css";

export interface HuntMimicryControlsV275Props {
  value: MimicryProgramV275;
  onChange(next: MimicryProgramV275): void;
  availableClipIds: readonly string[];
  activeDeviceCount: number;
  disabled?: boolean;
  onPreview?: (clipId: MimicryClipIdV275) => void;
}

const triggers: readonly { id: MimicryTriggerV275; label: string; detail: string }[] = [
  { id: "proximity", label: "Proximité", detail: "La voix se déclenche lorsqu’une proie s’approche." },
  { id: "armed", label: "À l’armement", detail: "Un appel retentit dès que le dispositif est prêt." },
  { id: "repeat", label: "Appels répétés", detail: "Des appels espacés attirent les proies vers le dispositif." },
];
const placements: readonly { id: MimicryPlacementV275; label: string }[] = [
  { id: "throw", label: "Lancer" }, { id: "ground", label: "Poser au sol" }, { id: "corpse", label: "Fixer au corps" },
];

/** Embedded in the existing pause dialog; no extra modal or independent focus trap. */
export default function HuntMimicryControlsV275({ value, onChange, availableClipIds, activeDeviceCount,
  disabled = false, onPreview }: HuntMimicryControlsV275Props) {
  const prefix = useId();
  const program = normalizeMimicryProgramV275(value, availableClipIds);
  const count = Number.isFinite(activeDeviceCount) ? Math.max(0, Math.trunc(activeDeviceCount)) : 0;
  const devices = [
    { id: "audio-decoy" as const, label: "Leurre sonore", subtitle: "Détourner la patrouille" },
    { id: "snare" as const, label: "Piège de capture", subtitle: "Retenir une proie" },
  ];
  const change = (gearId: MimicryProgrammableGearV275, patch: Parameters<typeof updateMimicryProgramV275>[2]) => {
    if (!disabled) onChange(updateMimicryProgramV275(program, gearId, patch, availableClipIds));
  };

  return <section className={styles.panel} aria-labelledby={`${prefix}-title`} data-hunt-mimicry-v275>
    <header className={styles.header}>
      <div>
        <p className={styles.eyebrow}>Biomask · Mémoire vocale</p>
        <h3 id={`${prefix}-title`}>Programmer les pièges</h3>
      </div>
      <span className={styles.count} aria-label={`${count} dispositifs actifs sur ${MAX_MIMICRY_TRAPS_V275} maximum`}>
        <span aria-hidden="true" className={styles.statusLight} />{count} / {MAX_MIMICRY_TRAPS_V275} actifs
      </span>
    </header>
    <p className={styles.intro}>Chaque dispositif conserve la voix choisie à son déploiement. Ces réglages s’appliquent aux prochains lancers et poses.</p>
    <div className={styles.devices}>
      {devices.map(device => {
        const selected = program[device.id];
        const mode = triggers.find(item => item.id === selected.trigger)!;
        return <fieldset key={device.id} className={styles.device} disabled={disabled} data-mimicry-gear={device.id}>
          <legend>{device.label}</legend>
          <p className={styles.subtitle}>{device.subtitle}</p>
          <div className={styles.voiceRow}>
            <label htmlFor={`${prefix}-${device.id}-voice`}>Voix mémorisée</label>
            <div className={styles.voiceSelect}>
              <select id={`${prefix}-${device.id}-voice`} value={selected.clipId}
                aria-describedby={`${prefix}-${device.id}-capture`}
                onChange={event => change(device.id, { clipId: event.currentTarget.value as MimicryClipIdV275 })}>
                {MIMICRY_CLIPS_V275.map(clip => {
                  const locked = clip.requiresCapture && !availableClipIds.includes(clip.id);
                  return <option key={clip.id} value={clip.id} disabled={locked}>
                    {locked ? "🔒 " : ""}{clip.label}{locked ? " · non capturée" : ""}
                  </option>;
                })}
              </select>
              {onPreview && <button type="button" className={styles.preview}
                aria-label={`Écouter la voix du ${device.label.toLocaleLowerCase("fr")}`}
                onClick={() => { if (!disabled) onPreview(selected.clipId); }}>
                <span aria-hidden="true">▷</span><span>Écouter</span>
              </button>}
            </div>
            <span id={`${prefix}-${device.id}-capture`} className={styles.captureHint}>Les voix verrouillées doivent d’abord être capturées.</span>
          </div>
          <div className={styles.controlGroup} role="group" aria-labelledby={`${prefix}-${device.id}-trigger`}>
            <span id={`${prefix}-${device.id}-trigger`} className={styles.label}>Déclenchement sonore</span>
            <div className={styles.segments}>
              {triggers.map(item => <button key={item.id} type="button" aria-pressed={selected.trigger === item.id}
                onClick={() => change(device.id, { trigger: item.id })}>{item.label}</button>)}
            </div>
            <p className={styles.modeDetail}>{mode.detail}</p>
          </div>
          <div className={styles.controlGroup} role="group" aria-labelledby={`${prefix}-${device.id}-placement`}>
            <span id={`${prefix}-${device.id}-placement`} className={styles.label}>Déploiement</span>
            <div className={styles.segments}>
              {placements.filter(item => device.id === "audio-decoy" || item.id !== "corpse").map(item =>
                <button key={item.id} type="button" aria-pressed={selected.placement === item.id}
                  onClick={() => change(device.id, { placement: item.id })}>{item.label}</button>)}
            </div>
          </div>
          {selected.placement === "corpse" && <p className={styles.attachmentHint}>Approche un corps accessible pour y fixer le leurre. La voix proviendra du corps.</p>}
          {device.id === "snare" && <p className={styles.attachmentHint}>Le piège retient une seule proie au contact. La voix choisie accompagne sa fermeture.</p>}
        </fieldset>;
      })}
    </div>
    {count >= MAX_MIMICRY_TRAPS_V275 && <p className={styles.capacity} role="status">Limite de dispositifs atteinte. Attends qu’un piège se désactive avant d’en déployer un autre.</p>}
  </section>;
}
