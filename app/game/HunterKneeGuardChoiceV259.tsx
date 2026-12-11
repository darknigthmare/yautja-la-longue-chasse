"use client";

import type { HunterAppearance } from "./types";
import { HUNTER_KNEE_GUARD_SIDES_V259, HUNTER_KNEE_GUARDS_V259,
  clearHunterKneeGuardV259, selectHunterKneeGuardV259, selectJungleKneePairV259 } from "./hunterKneeGuardsV259";

/** Edits the existing forge draft; only the forge's confirmation persists it. */
export default function HunterKneeGuardChoiceV259({ appearance, disabled = false, onChange }: {
  appearance: HunterAppearance;
  disabled?: boolean;
  onChange: (appearance: HunterAppearance) => void;
}) {
  return <fieldset disabled={disabled} data-knee-guard-choice-v259 style={{ border: "1px solid currentColor", borderRadius: 8, padding: 12 }}>
    <legend>Genouillères Jungle indépendantes</legend>
    <p>Choisissez chaque genou séparément. Le retrait rétablit sa pièce précédente ; le plastron et les autres équipements sont conservés.</p>
    <p>Les genouillères Jungle conservent leurs couleurs d’origine.</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {HUNTER_KNEE_GUARD_SIDES_V259.map(side => <label key={side} style={{ display: "grid", gap: 4 }}>
        <span>{side === "back" ? "Genou arrière" : "Genou avant"}</span>
        <select data-knee-guard-side-v259={side} value={appearance.kneeGuardsV259?.[side] ?? ""}
          onChange={event => {
            if (!disabled) onChange(event.target.value ? selectHunterKneeGuardV259(appearance, side, event.target.value)
              : clearHunterKneeGuardV259(appearance, side));
          }}>
          <option value="">Pièce précédente</option>
          {HUNTER_KNEE_GUARDS_V259.map(spec => <option key={spec.source.id} value={spec.source.id}>{spec.label}</option>)}
        </select>
      </label>)}
    </div>
    <p style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      <button type="button" data-knee-guard-pair-v259 onClick={() => { if (!disabled) onChange(selectJungleKneePairV259(appearance)); }}>Porter la paire Jungle</button>
      <button type="button" data-knee-guard-clear-v259 disabled={disabled || !appearance.kneeGuardsV259}
        onClick={() => { if (!disabled) onChange(clearHunterKneeGuardV259(appearance)); }}>Rétablir les deux pièces précédentes</button>
    </p>
    <details>
      <summary>Voir les deux sources et leur état</summary>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {HUNTER_KNEE_GUARDS_V259.map(spec => <figure key={spec.source.id} style={{ margin: 0, maxWidth: 240 }}>
          <svg role="img" aria-label={spec.label} width={132} height={121} viewBox={`0 0 ${spec.source.width} ${spec.source.height}`}>
            <image href={spec.source.src} width={spec.source.width} height={spec.source.height} />
          </svg>
          <figcaption>{spec.label}. {spec.note}</figcaption>
        </figure>)}
      </div>
      <p>Deux études archivées, raccordées pour le jeu. Leur fidélité artistique 1:1 reste à valider. « Gauche » et « droite » nomment les sources ; « arrière » et « avant » nomment les genoux du personnage, y compris lorsqu’il se retourne.</p>
    </details>
  </fieldset>;
}
