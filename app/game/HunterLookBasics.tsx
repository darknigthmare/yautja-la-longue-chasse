"use client";

import { useId, useRef } from "react";
import { applyHunterLookChoice, hunterLookToneOverridden, type HunterLookField } from "./hunterLookAppearance";
import {
  ARMOR_STYLE_OPTIONS, ARMOR_TINT_OPTIONS, DREAD_OPTIONS, DREAD_TINT_OPTIONS, MASK_OPTIONS,
} from "./hunterLookOptions";
import type { HunterAppearance } from "./types";
import { DECAL_FIELDS_V133, DECAL_ZONES_V133, yautjaDecalV133 } from "./yautjaDecalsV133";
import styles from "./HunterLookBasics.module.css";

interface LookOption<Id> {
  id: Id;
  label: string;
  detail?: string;
}

interface HunterLookBasicsProps {
  appearance: HunterAppearance;
  skinOptions: readonly LookOption<HunterAppearance["skinId"]>[];
  onChange: (appearance: HunterAppearance, field: HunterLookField) => void;
  armorName?: string;
  disabled?: boolean;
  editorLinks?: {
    preview?: string;
    chromatics?: string;
    pieces?: string;
  };
}

function LookSelect<Id extends string | null>({
  label, value, options, onSelect, restoreLabel,
}: {
  label: string;
  value: Id;
  options: readonly LookOption<Id>[];
  onSelect: (value: Id) => void;
  restoreLabel?: string;
}) {
  const selectId = useId();
  const selectRef = useRef<HTMLSelectElement>(null);
  return <>
    <div className={styles.control}>
      <label htmlFor={selectId}>{label}</label>
      <select id={selectId} ref={selectRef} value={value ?? ""} onChange={event => {
        const chosen = options.find(option => (option.id ?? "") === event.currentTarget.value);
        if (chosen) onSelect(chosen.id);
      }}>
        {options.map(option => <option key={option.id ?? ""} value={option.id ?? ""}>{option.label}</option>)}
      </select>
    </div>
    {restoreLabel ? <button type="button" className={styles.restore} onClick={() => {
      selectRef.current?.focus({ preventScroll: true });
      onSelect(value);
    }}>{restoreLabel}</button> : null}
  </>;
}

export default function HunterLookBasics({
  appearance, skinOptions, onChange, armorName, disabled = false, editorLinks,
}: HunterLookBasicsProps) {
  const headingId = useId();
  const choose = <Key extends HunterLookField>(field: Key, value: HunterAppearance[Key]) => {
    if (!disabled) onChange(applyHunterLookChoice(appearance, field, value), field);
  };
  const dread = DREAD_OPTIONS.find(option => option.id === appearance.dreadStyleId);
  const skin = skinOptions.find(option => option.id === appearance.skinId);
  const mask = MASK_OPTIONS.find(option => option.id === appearance.biomaskId);
  const armor = ARMOR_STYLE_OPTIONS.find(option => option.id === appearance.armorStyleId);
  const decals = DECAL_ZONES_V133.flatMap(zone => {
    if (zone === "biomask" && appearance.biomaskId === null) return [];
    const decal = yautjaDecalV133(zone, appearance.chromaticsV113?.[DECAL_FIELDS_V133[zone]]);
    return decal ? [decal.label] : [];
  });

  return <section className={styles.panel} aria-labelledby={headingId}>
    <h2 id={headingId}>Tenue du chasseur</h2>
    <p className={styles.summary} role="status">
      {[dread?.label, skin?.label, mask?.label, armorName, armor?.label].filter(Boolean).join(" · ")}
    </p>
    <div className={styles.groups}>
      <fieldset className={styles.group} disabled={disabled}>
        <legend>Dreadlocks et bagues</legend>
        <LookSelect label="Coiffure" value={appearance.dreadStyleId} options={DREAD_OPTIONS}
          onSelect={value => choose("dreadStyleId", value)} />
        <LookSelect label="Teinte des dreadlocks" value={appearance.dreadTintId} options={DREAD_TINT_OPTIONS}
          onSelect={value => choose("dreadTintId", value)}
          restoreLabel={hunterLookToneOverridden(appearance, "dreadTintId") ? "Rétablir la teinte de base des dreadlocks" : undefined} />
        {dread ? <p>{dread.detail}. Les coiffures Annelées et Vétéran portent des bagues.</p> : null}
      </fieldset>
      <fieldset className={styles.group} disabled={disabled}>
        <legend>Peau</legend>
        <LookSelect label="Pigmentation de base" value={appearance.skinId} options={skinOptions}
          onSelect={value => choose("skinId", value)}
          restoreLabel={hunterLookToneOverridden(appearance, "skinId") ? "Rétablir la pigmentation de base" : undefined} />
        {skin?.detail ? <p>{skin.detail}</p> : null}
      </fieldset>
      <fieldset className={styles.group} disabled={disabled}>
        <legend>Masque et décalcomanies</legend>
        <LookSelect label="Biomask" value={appearance.biomaskId} options={MASK_OPTIONS}
          onSelect={value => choose("biomaskId", value)} />
        <p>{decals.length ? decals.join(" · ") : "Aucune décalcomanie posée."}</p>
      </fieldset>
      <fieldset className={styles.group} disabled={disabled}>
        <legend>Armure</legend>
        <LookSelect label="Famille d’armure" value={appearance.armorStyleId} options={ARMOR_STYLE_OPTIONS}
          onSelect={value => choose("armorStyleId", value)} />
        <LookSelect label="Métal de l’armure" value={appearance.armorTintId} options={ARMOR_TINT_OPTIONS}
          onSelect={value => choose("armorTintId", value)}
          restoreLabel={hunterLookToneOverridden(appearance, "armorTintId") ? "Rétablir le métal de base" : undefined} />
      </fieldset>
    </div>
    {editorLinks ? <nav className={styles.links} aria-label="Établis et aperçu de la tenue">
      {editorLinks.preview ? <a href={editorLinks.preview}>Voir le chasseur</a> : null}
      {editorLinks.chromatics ? <a href={editorLinks.chromatics}>Pigments et décalcomanies</a> : null}
      {editorLinks.pieces ? <a href={editorLinks.pieces}>Anneaux et plaques par pièce</a> : null}
    </nav> : null}
  </section>;
}
