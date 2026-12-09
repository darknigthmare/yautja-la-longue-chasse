"use client";

import type { HunterAppearance } from "./types";
import {
  feralMedicalCompatibleV257,
  feralMedicalReferenceV257,
  feralMedicalSelectedV257,
  feralMedicalSourceV257,
} from "./hunterFeralMedicalV257";
import styles from "./HunterOfficialVariantArchiveV181.module.css";

export default function HunterFeralMedicalChoicesV257({ appearance, referenceId, disabled, onApply, onRemove }: {
  appearance: HunterAppearance;
  referenceId: string;
  disabled: boolean;
  onApply: (referenceId: string) => void;
  onRemove?: (referenceId: string) => void;
}) {
  if (!feralMedicalReferenceV257(referenceId)) return null;
  const source = feralMedicalSourceV257();
  if (!source) return null;
  const compatible = feralMedicalCompatibleV257(appearance);
  const selected = feralMedicalSelectedV257(appearance);
  return <div className={styles.arsenalChoices} data-feral-medical-choices-v257={referenceId}
    data-feral-medical-compatible-v257={compatible} data-feral-medical-selected-v257={selected}>
    <div className={styles.arsenalArt}>
      {/* eslint-disable-next-line @next/next/no-img-element -- measured original arsenal source */}
      <img src={source.src} width={source.width} height={source.height} loading="lazy" decoding="async"
        alt="Dispositif médical Feral, étude de référence" data-feral-medical-image-v257={source.id} />
    </div>
    <p>Le dispositif apparaît dans la main pendant les soins et reste rangé au repos.
      Ce choix visuel conserve les effets et les charges de votre équipement médical.</p>
    <p data-feral-medical-compatibility-note-v257>{compatible
      ? "Une prise de main est ajustée à ce corps."
      : "La prise de soin n’est pas encore ajustée à ce corps. Le choix reste enregistré, mais le dispositif n’y est pas affiché."}</p>
    <div className={styles.actions}>
      <button type="button" disabled={disabled || selected} aria-pressed={selected}
        onClick={() => onApply(referenceId)}>{selected ? "Dispositif Feral choisi pour les soins" : "Utiliser pour les soins"}</button>
      {selected && onRemove && <button type="button" disabled={disabled}
        onClick={() => onRemove(referenceId)}>Retirer le choix Feral</button>}
    </div>
    <p>Adaptation visuelle à valider ; fidélité 1:1 non certifiée.</p>
  </div>;
}
