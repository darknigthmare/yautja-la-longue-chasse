"use client";

import { useMemo, useState } from "react";
import HunterRigPreview from "./HunterRigPreview";
import { hunterEquipmentAppliedV254, hunterEquipmentInfoV254, selectHunterEquipmentV254 } from "./hunterEquipmentV254";
import type { HunterAppearance } from "./types";
import styles from "./HunterEquipmentChoicesV254.module.css";

export interface HunterEquipmentChoicesV254Props {
  appearance: HunterAppearance;
  referenceId: string;
  disabled?: boolean;
  onApply: (referenceId: string) => void;
  onRemove?: (referenceId: string) => void;
}

/** Inspection changes only the preview pose. The parent owns the workshop
 * draft, confirmation, removal and the existing saved cosmetic selection. */
export default function HunterEquipmentChoicesV254({ appearance, referenceId, disabled = false, onApply, onRemove }:
  HunterEquipmentChoicesV254Props) {
  const [alternate, setAlternate] = useState(referenceId.endsWith("bouclier-deploye"));
  const proposed = useMemo(() => selectHunterEquipmentV254(appearance, referenceId), [appearance, referenceId]);
  const info = hunterEquipmentInfoV254(referenceId);
  if (!info) return null;
  const applied = hunterEquipmentAppliedV254(appearance, referenceId);
  const labels = info.kind === "armor-overlay" ? ["Plastron équipé"] : info.kind === "wrist-computer" ? ["Fermé", "Ouvert"]
    : info.kind === "shield" ? ["Replié", "Déployé"] : ["Main libre", "Prise"];
  const inspectLabel = info.kind === "wrist-computer" ? "Inspecter le couvercle"
    : info.kind === "shield" ? "Inspecter le bouclier" : "Inspecter la main mécanique";
  return <section className={styles.choice} data-hunter-equipment-choice-v254={referenceId}
    data-hunter-equipment-kind-v254={info.kind} data-hunter-equipment-applied-v254={applied}>
    <div className={styles.preview} data-hunter-equipment-preview-v254={referenceId}>
      <HunterRigPreview appearance={proposed} armorId="scout" weaponIds={[]} gearIds={[]} size="100%" framing="contain"
        gauntletOpen={info.kind === "wrist-computer" && alternate}
        shieldInspectionStateV254={info.kind === "shield" ? alternate ? "deployed" : "folded" : undefined}
        mountedGripHands={info.kind === "hand-replacement" && alternate}
        label={`${info.label} sur votre corps actuel — ${labels[alternate ? 1 : 0].toLowerCase()}.`} />
    </div>
    {labels.length > 1 && <fieldset className={styles.inspection}>
      <legend>{inspectLabel}</legend>
      {labels.map((label, index) => <button key={label} type="button" aria-pressed={alternate === (index === 1)}
        data-hunter-equipment-inspect-v254={index === 1 ? "alternate" : "rest"} onClick={() => setAlternate(index === 1)}>
        {label}
      </button>)}
    </fieldset>}
    <p>{info.description}</p>
    <p className={styles.note}>Reconstruction visuelle intégrée ; fidélité 1:1 non certifiée.</p>
    <div className={styles.actions}>
      <button type="button" disabled={disabled || applied} onClick={() => onApply(referenceId)}
        data-hunter-equipment-equip-v254={referenceId}>{applied ? "Équipé" : `Équiper ${info.label}`}</button>
      {applied && onRemove && <button type="button" disabled={disabled} onClick={() => onRemove(referenceId)}
        data-hunter-equipment-remove-v254={referenceId}>Retirer {info.label}</button>}
    </div>
  </section>;
}
