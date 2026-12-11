"use client";

import { useId, useState } from "react";
import type { HunterAppearance } from "./types";
import {
  BIOMASK_FIT_LIMITS_V1, resetBiomaskFitV1, setBiomaskFitV1,
  type BiomaskFitSettingsV1,
} from "./biomaskFitProfilesV1";
import { hunterMaskFitV1 } from "./hunterVisuals";
import { MASK_OPTIONS } from "./hunterLookOptions";
import { HUNTER_BODY_OPTIONS_V178, HUNTER_HEAD_OPTIONS_V178 } from "./hunterAppearanceControlsV178";
import { userHunterBiomaskFitV1, userHunterVariantParts, userHunterVariantById } from "./userHunterVariants";
import styles from "./BiomaskFitEditorV1.module.css";

export interface BiomaskFitEditorV1Props {
  appearance: HunterAppearance;
  onChange: (appearance: HunterAppearance) => void;
  disabled?: boolean;
}

interface FitControlProps {
  name: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number | "any";
  unit?: string;
  disabled?: boolean;
  description?: string;
  onChange: (value: number) => void;
}

/** A numeric draft permits typing a minus sign or decimal before committing a finite value. */
function FitControl({ name, label, value, min, max, step, unit, disabled, description, onChange }: FitControlProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  // Continuous sizing keeps exact fractional bounds valid in the numeric input too.
  const shown = step === "any" ? value : Number(value.toFixed(2));
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  return <div className={styles.control}>
    <label htmlFor={`${id}-range`}>{label}</label>
    <div className={styles.inputs}>
      <input id={`${id}-range`} type="range" min={min} max={max} step={step} value={shown}
        disabled={disabled} aria-describedby={description ? `${id}-description` : undefined}
        data-biomask-fit-control={name} onChange={event => {
          setDraft(null);
          onChange(event.currentTarget.valueAsNumber);
        }} />
      <input type="number" aria-label={`${label} : valeur`} min={min} max={max} step={step}
        disabled={disabled} aria-describedby={description ? `${id}-description` : undefined}
        data-biomask-fit-value={name} value={draft ?? shown} onChange={event => {
          setDraft(event.currentTarget.value);
          const next = event.currentTarget.valueAsNumber;
          if (Number.isFinite(next)) onChange(clamp(next));
        }} onBlur={() => setDraft(null)} />
      <span className={styles.unit} aria-hidden="true">{unit ?? ""}</span>
    </div>
    {description && <p id={`${id}-description`} className={styles.controlNote}
      data-biomask-fit-range-note={name}>{description}</p>}
  </div>;
}

function FitControls({ appearance, onChange, disabled, fit, maskLabel, headLabel }: BiomaskFitEditorV1Props & {
  fit: { key: string; settings: BiomaskFitSettingsV1; status: string };
  maskLabel: string;
  headLabel: string;
}) {
  const id = useId();
  const [linked, setLinked] = useState(true);
  const settings = fit.settings;
  const size = Math.sqrt(settings.scaleX * settings.scaleY);
  const minFactor = Math.max(BIOMASK_FIT_LIMITS_V1.scaleX[0] / settings.scaleX,
    BIOMASK_FIT_LIMITS_V1.scaleY[0] / settings.scaleY);
  const maxFactor = Math.min(BIOMASK_FIT_LIMITS_V1.scaleX[1] / settings.scaleX,
    BIOMASK_FIT_LIMITS_V1.scaleY[1] / settings.scaleY);
  const minSize = size * minFactor * 100;
  const maxSize = size * maxFactor * 100;
  const sizeLocked = minFactor === maxFactor;
  const percentage = (value: number) => Number(value.toFixed(2)).toLocaleString("fr-FR");
  const sizeDescription = sizeLocked
    ? `Taille fixe à ${percentage(size * 100)} %. ${linked
      ? "Décoche « Conserver les proportions », puis ajuste la largeur ou la hauteur pour libérer la taille générale."
      : "Ajuste la largeur ou la hauteur pour libérer la taille générale."}`
    : `Plage possible en conservant les proportions : ${percentage(minSize)} à ${percentage(maxSize)} %.`;
  const update = (patch: Partial<BiomaskFitSettingsV1>) => {
    if (disabled) return;
    onChange({ ...appearance, presetId: "custom", biomaskFitsV1:
      setBiomaskFitV1(appearance.biomaskFitsV1, fit.key, { ...settings, ...patch }) });
  };
  const scaleBoth = (factor: number) => {
    // Clamp the multiplier jointly: preserving the current ratio must also hold at the limits.
    const bounded = Math.min(maxFactor, Math.max(minFactor, factor));
    update({ scaleX: settings.scaleX * bounded, scaleY: settings.scaleY * bounded });
  };
  const control = (field: keyof BiomaskFitSettingsV1, label: string, step = 0.25, multiplier = 1, unit = "px") =>
    <FitControl name={field} label={label} value={settings[field] * multiplier}
      min={BIOMASK_FIT_LIMITS_V1[field][0] * multiplier} max={BIOMASK_FIT_LIMITS_V1[field][1] * multiplier}
      step={step} unit={unit} onChange={next => {
        if (linked && (field === "scaleX" || field === "scaleY")) scaleBoth(next / multiplier / settings[field]);
        else update({ [field]: next / multiplier });
      }} />;
  return <fieldset className={styles.editor} disabled={disabled} data-biomask-fit-editor
    data-biomask-fit-key={fit.key} aria-describedby={`${id}-scope`}>
    <legend>Ajustement du biomask</legend>
    <div className={styles.target}>
      <strong>{maskLabel}</strong>
      <span>{headLabel}</span>
      <span className={styles.status} data-biomask-fit-status={fit.status}>
        {fit.status === "adjusted" ? "Réglage personnalisé" : fit.status === "catalogue" ? "Réglage du modèle" : "Réglage de base"}
      </span>
    </div>
    <p id={`${id}-scope`} className={styles.note}>Ces réglages concernent uniquement ce masque sur cette tête.
      Les autres gabarits et masques conservent leurs ajustements.</p>
    <div className={styles.grid}>
      <FitControl name="size" label="Taille générale" value={size * 100}
        min={minSize} max={maxSize} step="any" unit="%"
        disabled={sizeLocked} description={sizeDescription}
        onChange={next => scaleBoth(next / 100 / size)} />
      {control("offsetX", "Position horizontale")}
      {control("offsetY", "Position verticale")}
    </div>
    <label className={styles.linked}>
      <input type="checkbox" checked={linked} data-biomask-fit-link onChange={event => setLinked(event.currentTarget.checked)} />
      Conserver les proportions en ajustant la largeur ou la hauteur
    </label>
    <div className={styles.grid}>
      {control("scaleX", "Largeur", 1, 100, "%")}
      {control("scaleY", "Hauteur", 1, 100, "%")}
    </div>
    <details className={styles.advanced}>
      <summary>Rotation, pivot et superposition</summary>
      <div className={styles.grid}>
        {control("rotationDeg", "Rotation", 0.5, 1, "°")}
        {control("pivotU", "Pivot horizontal", 1, 100, "%")}
        {control("pivotV", "Pivot vertical", 1, 100, "%")}
        {control("depthOffset", "Profondeur de superposition", 1, 1, "")}
      </div>
      <p className={styles.note}>Le pivot règle le point de rotation et de mise à l’échelle.
        La profondeur règle l’ordre des calques en 2D ; le volume de la coque dépend du dessin.</p>
    </details>
    <button className={styles.reset} type="button" data-biomask-fit-reset disabled={disabled || fit.status !== "adjusted"}
      onClick={() => {
        if (!disabled) onChange({ ...appearance, presetId: "custom", biomaskFitsV1:
          resetBiomaskFitV1(appearance.biomaskFitsV1, fit.key) });
      }}>Réinitialiser ce masque sur cette tête</button>
  </fieldset>;
}

/** Uses the parent's live preview and save flow; no separate browser-only settings store. */
export default function BiomaskFitEditorV1(props: BiomaskFitEditorV1Props) {
  const { appearance } = props;
  if (appearance.userVariant) {
    const fit = userHunterBiomaskFitV1(appearance);
    if (!fit) return <p className={styles.note} data-biomask-fit-empty>Équipe un masque et une tête dans Variantes modulaires pour ajuster leur raccord.</p>;
    const parts = userHunterVariantParts(appearance);
    const mask = parts.find(part => part.id === fit.maskPartId);
    const head = parts.find(part => part.id === fit.headPartId);
    const variant = userHunterVariantById(fit.variantId);
    return <FitControls key={fit.key} {...props} fit={fit} maskLabel={mask?.name ?? "Biomask modulaire"}
      headLabel={`${head?.name ?? "Tête équipée"} · ${variant?.name ?? "Corps modulaire"}`} />;
  }
  if (!appearance.biomaskId) return <p className={styles.note} data-biomask-fit-empty>Équipe un biomask pour ajuster son raccord à la tête.</p>;
  const fit = hunterMaskFitV1(appearance);
  const mask = MASK_OPTIONS.find(item => item.id === appearance.biomaskId);
  const body = HUNTER_BODY_OPTIONS_V178.find(item => item.id === appearance.bodyMorphId);
  const head = HUNTER_HEAD_OPTIONS_V178.find(item => item.id === (appearance.headStyleId ?? "reference"));
  return <FitControls key={fit.key} {...props} fit={fit} maskLabel={mask?.label ?? "Biomask équipé"}
    headLabel={`${body?.label ?? "Gabarit actuel"} · ${head?.label ?? "Tête actuelle"}`} />;
}
