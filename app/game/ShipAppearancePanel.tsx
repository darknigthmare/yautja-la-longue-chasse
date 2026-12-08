"use client";

import { useId, useState, type CSSProperties } from "react";
import { ORIGINAL_SHIP_PAINT, SHIP_LIVERIES_V1, SHIP_PAINT_ZONES, shipPaintMatches, type ShipPaint } from "./systems/shipAppearance";
import { shipForId, shipTopAssetPath, type ShipId } from "./shipCatalogue";
import ShipHullImage from "./ShipHullImage";
import styles from "./ShipAppearancePanel.module.css";

type PaintZone = typeof SHIP_PAINT_ZONES[number];
const ZONES: Record<PaintZone, { label: string; originalSwatch: string }> = {
  hull: { label: "Coque", originalSwatch: "#a58f69" },
  banner: { label: "Bannière", originalSwatch: "#723d33" },
  trophyLight: { label: "Éclairage de la galerie", originalSwatch: "#d9a968" },
};

export function ShipBanner({ color, className }: { color: string; className?: string }) {
  return (
    <span className={[styles.banner, className].filter(Boolean).join(" ")}
      style={{ "--banner-color": color } as CSSProperties} data-ship-banner={color} aria-hidden="true">
      <span />
    </span>
  );
}

export default function ShipAppearancePanel({
  shipId, savedPaint = ORIGINAL_SHIP_PAINT, physicallyOwned=false, disabled, onApply,
}: {
  shipId: ShipId;
  savedPaint?: ShipPaint;
  /** True only when the V161 shipyard authority confirms this physical hull. */
  physicallyOwned?: boolean;
  disabled?: boolean;
  onApply: (expected: ShipPaint, draft: ShipPaint) => boolean;
}) {
  const headingId = useId();
  const [changes, setChanges] = useState<Partial<ShipPaint>>({});
  const draft = { ...savedPaint, ...changes };
  const changed = !shipPaintMatches(savedPaint, draft);
  const ship = shipForId(shipId);
  return (
    <section className={styles.panel} data-ship-appearance-panel={shipId} aria-labelledby={headingId}>
      <h3 id={headingId}>{physicallyOwned
        ? "Livrée de la coque personnelle immatriculée"
        : "Livrée du modèle de vaisseau · aperçu"}</h3>
      <p>{ship.shortName}. {physicallyOwned
        ? "La personnalisation est attachée à la coque réellement acquise, pas au catalogue entier."
        : "Une prévisualisation de modèle ne constitue ni acquisition ni reçu de propriété."}</p>
      <div className={styles.preview} aria-label="Aperçu de la livrée">
        <ShipHullImage src={shipTopAssetPath(shipId)} alt={"Vue de dessus de " + ship.name} paint={draft.hull} />
        {draft.banner && <ShipBanner color={draft.banner} />}
        <span className={styles.light} aria-hidden="true"
          style={{ "--gallery-sample": draft.trophyLight ?? ZONES.trophyLight.originalSwatch } as CSSProperties} />
      </div>
      <fieldset data-ship-livery-presets disabled={disabled}>
        <legend>Livrées précomposées · aperçu avant enregistrement</legend>
        <div className={styles.actions}>
          {SHIP_LIVERIES_V1.map(preset => <button key={preset.id} type="button" className="ghost-button"
            aria-label={"Prévisualiser " + preset.label} data-ship-livery={preset.id}
            aria-pressed={SHIP_PAINT_ZONES.every(zone => (draft[zone]?.toLowerCase() ?? null) === (preset.paint[zone]?.toLowerCase() ?? null))}
            onClick={() => setChanges({ ...preset.paint })}>{preset.label}</button>)}
        </div>
        <small>Ces peintures n'accordent aucun mandat Enforcer ou Bad Blood, ni changement de moteur.</small>
      </fieldset>
      <div className={styles.controls}>
        {SHIP_PAINT_ZONES.map(zone => (
          <div key={zone} className={styles.row}>
            <label>
              <span>{ZONES[zone].label}</span>
              <input type="color" value={draft[zone] ?? ZONES[zone].originalSwatch} disabled={disabled}
                onChange={event => setChanges(current => ({ ...current, [zone]: event.target.value }))} />
            </label>
            <button type="button" className="ghost-button" aria-label={"Origine · " + ZONES[zone].label}
              disabled={disabled || draft[zone] === null}
              onClick={() => setChanges(current => ({ ...current, [zone]: null }))}>Origine</button>
          </div>
        ))}
      </div>
      <div className={styles.actions}>
        <button type="button" className="ghost-button" disabled={disabled || !changed}
          onClick={() => setChanges({})}>Annuler les réglages</button>
        <button type="button" className="alien-button" disabled={disabled || !changed}
          onClick={() => { if (onApply(savedPaint, draft)) setChanges({}); }}>Enregistrer la livrée</button>
      </div>
    </section>
  );
}
