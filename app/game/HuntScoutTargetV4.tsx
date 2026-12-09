"use client";

import { useState } from "react";
import { HUNT_SCOUT_PROFILES_V1, huntScoutCommandMessageV1, type HuntScoutOrderPreviewV4, type HuntScoutPointV1 } from "./systems/huntScoutV1";
import { clampHuntScoutTargetPointV4, type HuntScoutTargetBoundsV4, type HuntScoutTargetStateV4 } from "./systems/huntScoutTargetV4";
import styles from "./HuntScoutTargetV4.module.css";

export interface HuntScoutTargetV4Props {
  state: HuntScoutTargetStateV4;
  /** Bounds already include this scout's native radius margin. */
  bounds: HuntScoutTargetBoundsV4;
  preview?: HuntScoutOrderPreviewV4 | null;
  disabled?: boolean;
  onPoint: (point: HuntScoutPointV1) => void;
  onCancel: () => void;
  onChooseCanvas: () => void;
  /** The host resolves the current camera center when pressed. */
  onViewCenter?: () => void;
}

function CoordinateInput({ id, label, value, min, max, disabled, onValue }: {
  id: string; label: string; value: number; min: number; max: number; disabled: boolean; onValue: (value: number) => void;
}) {
  // Keep the user's in-progress number while focused. Empty/invalid text never
  // replaces the last valid world point; blur restores that actual selection.
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && (draft.trim() === "" || !Number.isFinite(Number(draft)) || Number(draft) < min || Number(draft) > max);
  return <label className={styles.coordinate} htmlFor={id}>
    <span>{label}</span>
    <input id={id} type="number" inputMode="decimal" step="any" min={min} max={max}
      value={draft ?? Number(value.toFixed(2))} disabled={disabled} aria-invalid={invalid || undefined}
      onFocus={() => setDraft(String(Number(value.toFixed(2))))}
      onChange={event => {
        const text = event.currentTarget.value;
        setDraft(text);
        const number = event.currentTarget.valueAsNumber;
        if (text.trim() !== "" && Number.isFinite(number)) onValue(Math.max(min, Math.min(max, number)));
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={event => {
        if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); }
      }} />
    <small>{Math.ceil(min)} à {Math.floor(max)}</small>
  </label>;
}

/** Accessible editor only. It never issues a scout order or spends a resource.
 * The existing HuntScoutOrdersV1 component remains the explicit confirmation. */
export default function HuntScoutTargetV4({ state, bounds, preview, disabled = false, onPoint, onCancel,
  onChooseCanvas, onViewCenter }: HuntScoutTargetV4Props) {
  const profile = HUNT_SCOUT_PROFILES_V1[state.kind];
  const confirmation = state.order === "patrol" ? "Patrouiller ici" : "Reconnaître ici";
  const update = (point: HuntScoutPointV1) => {
    if (disabled) return;
    const bounded = clampHuntScoutTargetPointV4(point, bounds);
    if (bounded) onPoint(bounded);
  };
  const nudge = (dx: number, dy: number) => update({ x: state.point.x + dx, y: state.point.y + dy });
  const choose = () => { if (!disabled) onChooseCanvas(); };
  const center = () => { if (!disabled) onViewCenter?.(); };
  return <section className={styles.editor} aria-label={`Point de ${state.order === "patrol" ? "patrouille" : "reconnaissance"} de ${profile.label}`}
    data-scout-target-editor="v4" data-scout-target-selecting={state.selecting}
    onPointerDown={event => event.stopPropagation()}
    onKeyDown={event => {
      // Editing coordinates must not move the hunter via the scene hotkeys.
      event.stopPropagation();
      if (event.key === "Escape") { event.preventDefault(); onCancel(); }
    }}>
    <div className={styles.heading}>
      <strong>{state.order === "patrol" ? "Point de patrouille" : "Point de reconnaissance"}</strong>
      <button type="button" className={styles.cancel} data-scout-target-action="cancel" onClick={onCancel}>Fermer</button>
    </div>
    <p className={styles.instruction} role="status">{disabled ? "Ciblage momentanément indisponible."
      : state.selecting ? "Touche un point du terrain ou ajuste ses coordonnées ci-dessous."
      : `Point choisi. Confirme avec « ${confirmation} » dans les ordres de l’éclaireur.`}</p>
    <div className={styles.coordinates}>
      <CoordinateInput id={`scout-target-${state.kind}-x`} label="Position horizontale X" value={state.point.x}
        min={bounds.minX} max={bounds.maxX} disabled={disabled} onValue={x => update({ x, y: state.point.y })} />
      <CoordinateInput id={`scout-target-${state.kind}-y`} label="Position verticale Y" value={state.point.y}
        min={bounds.minY} max={bounds.maxY} disabled={disabled} onValue={y => update({ x: state.point.x, y })} />
    </div>
    <div className={styles.nudges} role="group" aria-label="Ajuster le point par petits pas">
      <button type="button" disabled={disabled} data-scout-target-action="left" onClick={() => nudge(-32, 0)}>← Gauche</button>
      <button type="button" disabled={disabled} data-scout-target-action="up" onClick={() => nudge(0, -32)}>↑ Haut</button>
      <button type="button" disabled={disabled} data-scout-target-action="down" onClick={() => nudge(0, 32)}>↓ Bas</button>
      <button type="button" disabled={disabled} data-scout-target-action="right" onClick={() => nudge(32, 0)}>Droite →</button>
    </div>
    <div className={styles.actions}>
      <button type="button" disabled={disabled} data-scout-target-action="canvas" aria-pressed={state.selecting} onClick={choose}>
        {state.selecting ? "Sélection sur le terrain active" : "Choisir sur le terrain"}</button>
      {onViewCenter && <button type="button" disabled={disabled} data-scout-target-action="center" onClick={center}>Viser le centre de la vue</button>}
    </div>
    {preview && <p className={preview.accepted ? styles.ready : styles.blocked} role="status" data-scout-target-preview={preview.accepted ? "ready" : "refused"}>
      {preview.accepted ? state.selecting ? "Trajet disponible pour le point affiché. Choisis ce point ou ajuste ses coordonnées."
        : `Trajet disponible. Utilise « ${confirmation} » pour donner l’ordre.` : huntScoutCommandMessageV1(preview.reason)}
    </p>}
    <p className={styles.hint}>X va vers la droite ; Y descend vers le sol. Les flèches ajustent le point.
      La sélection ne lance pas l’éclaireur. Échap ferme ce panneau.</p>
  </section>;
}
