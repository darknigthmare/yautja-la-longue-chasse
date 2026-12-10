"use client";

import { useState } from "react";
import styles from "./HunterOfficialVariantArchiveV181.module.css";

/** This is only the existing appearance draft's control. The caller owns the
 * selection, removal, save and the scene's equipped/unlocked gates. */
export default function HunterOfficialEquipmentChoiceV258({ referenceId, visual, label, note,
  applyLabel, removeLabel, selected, disabled, onApply, onRemove }: {
  referenceId: string;
  visual: { readonly id: string; readonly src: string; readonly width: number; readonly height: number };
  label: string;
  note: string;
  applyLabel: string;
  removeLabel: string;
  selected: boolean;
  disabled: boolean;
  onApply: (id: string) => void;
  onRemove?: (id: string) => void;
}) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  return <div className={styles.arsenalChoices} data-official-equipment-choice-v258={referenceId}>
    <div className={styles.arsenalArt}>
      {/* Keep the source dimensions; a failed preview never confirms the art as ready. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!failed && <img key={`${visual.src}:${attempt}`} src={attempt ? `${visual.src}?retry=${attempt}` : visual.src}
        width={visual.width} height={visual.height} loading="lazy" decoding="async" alt={label}
        onError={() => setFailed(true)} data-official-equipment-image-v258={visual.id} />}
      {failed && <p role="status">Aperçu indisponible. <button type="button"
        onClick={() => { setAttempt(value => value + 1); setFailed(false); }}>Réessayer l’aperçu</button></p>}
    </div>
    <p>{note} Fidélité 1:1 non certifiée.</p>
    <div className={styles.actions}>
      <button type="button" disabled={disabled || selected} aria-pressed={selected}
        onClick={() => onApply(referenceId)}>{selected ? "Apparence déjà choisie" : applyLabel}</button>
      {selected && onRemove && <button type="button" disabled={disabled}
        onClick={() => onRemove(referenceId)}>{removeLabel}</button>}
    </div>
  </div>;
}
