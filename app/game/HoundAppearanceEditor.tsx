"use client";

import { useEffect, useRef, useState } from "react";
import { FIELD_HOUND_SPRITE_V147, renderHoundAppearance } from "./houndAppearanceCanvas";
import type { HoundCatalogueEntryV147 } from "./systems/houndKennelV147";
import type { HoundV147 } from "./systems/huntingHoundsV147";
import { DEFAULT_HOUND_APPEARANCE, HOUND_MARKINGS, type HoundAppearance } from "./systems/houndAppearance";
import styles from "./HoundKennelPanelV147.module.css";

function HoundPreview({ name, entry, appearance }: {
  name: string; entry: HoundCatalogueEntryV147 | null; appearance: HoundAppearance;
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const path = entry?.imagePath ?? FIELD_HOUND_SPRITE_V147;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const picture = new Image();
    picture.onload = () => setImage(picture);
    picture.src = path;
    return () => { picture.onload = null; };
  }, [path]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!image || !canvas) return;
    const rendered = renderHoundAppearance(image, appearance, entry ?? undefined);
    if (!rendered) return;
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    canvas.getContext("2d")?.drawImage(rendered, 0, 0);
  }, [appearance, entry, image]);

  return <canvas className={styles.appearancePreview} ref={canvasRef} role="img"
    aria-label={`Aperçu de ${name}`} data-hound-appearance-preview />;
}

interface Props {
  hound: HoundV147;
  entry: HoundCatalogueEntryV147 | null;
  disabled: boolean;
  onSave(appearance: HoundAppearance): boolean;
}

const coatSwatch = "#855641";
const harnessSwatch = "#B1985A";

export default function HoundAppearanceEditor({ hound, entry, disabled, onSave }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<HoundAppearance | null>(null);
  const saved = hound.appearance ?? DEFAULT_HOUND_APPEARANCE;
  const appearance = draft ?? saved;
  const changed = appearance.coat !== saved.coat || appearance.marking !== saved.marking || appearance.harness !== saved.harness;

  return <details className={styles.appearance} data-hound-appearance-editor onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Personnaliser</summary>
    {open && <form onSubmit={event => {
      event.preventDefault();
      if (!disabled && changed && onSave(appearance)) setDraft(null);
    }}>
      <HoundPreview key={entry?.id} name={hound.name} entry={entry} appearance={appearance} />
      <fieldset disabled={disabled}>
        <legend>Apparence de {hound.name}</legend>
        <label>
          <input type="checkbox" checked={appearance.coat !== null}
            onChange={event => setDraft({ ...appearance, coat: event.target.checked ? coatSwatch : null })} />
          Teinter le pelage
        </label>
        <label>Couleur du pelage
          <input type="color" disabled={appearance.coat === null} value={appearance.coat ?? coatSwatch}
            onChange={event => setDraft({ ...appearance, coat: event.target.value.toUpperCase() })} />
        </label>
        <label>Motif
          <select value={appearance.marking} onChange={event => {
            const marking = HOUND_MARKINGS.find(option => option.id === event.target.value);
            if (marking) setDraft({ ...appearance, marking: marking.id });
          }}>
            {HOUND_MARKINGS.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={appearance.harness !== null}
            onChange={event => setDraft({ ...appearance, harness: event.target.checked ? harnessSwatch : null })} />
          Teinter le harnais
        </label>
        <label>Couleur du harnais
          <input type="color" disabled={appearance.harness === null} value={appearance.harness ?? harnessSwatch}
            onChange={event => setDraft({ ...appearance, harness: event.target.value.toUpperCase() })} />
        </label>
        <div className={styles.actions}>
          <button type="button" onClick={() => setDraft({ ...DEFAULT_HOUND_APPEARANCE })}>Reprendre l’apparence d’origine</button>
          <button type="submit" disabled={!changed}>Enregistrer l’apparence</button>
        </div>
      </fieldset>
    </form>}
  </details>;
}
