"use client";

import { useEffect, useId, useRef, useState } from "react";
import { renderAnimalAppearance, type AnimalSprite } from "./animalAppearanceCanvas";
import { DEFAULT_ANIMAL_APPEARANCE, ANIMAL_PIGMENT_PALETTES_V1, ANIMAL_MARKINGS, type AnimalAppearance } from "./systems/animalAppearance";
import styles from "./AnimalAppearanceEditor.module.css";

function AnimalPreview({ name, sprite, appearance }: {
  name: string; sprite: AnimalSprite; appearance: AnimalAppearance;
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const { imagePath } = sprite;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const picture = new Image();
    picture.onload = () => setImage(picture);
    picture.src = imagePath;
    return () => { picture.onload = null; };
  }, [imagePath]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!image || !canvas) return;
    const rendered = renderAnimalAppearance(image, appearance, sprite);
    if (!rendered) return;
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    canvas.getContext("2d")?.drawImage(rendered, 0, 0);
  }, [appearance, sprite, image]);

  return <canvas className={styles.appearancePreview} ref={canvasRef} role="img"
    aria-label={`Aperçu de ${name}`} data-animal-appearance-preview />;
}

interface Props {
  name: string;
  sprite: AnimalSprite;
  saved?: AnimalAppearance;
  disabled: boolean;
  ridingVisuals?: readonly { readonly id: string; readonly name: string }[];
  onSave(appearance: AnimalAppearance): boolean;
}

const coatSwatch = "#855641";
const harnessSwatch = "#B1985A";

export default function AnimalAppearanceEditor({ name, sprite, saved = DEFAULT_ANIMAL_APPEARANCE, disabled, onSave, ridingVisuals }: Props) {
  const markingId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<AnimalAppearance | null>(null);
  const appearance = draft ?? saved;
  const changed = appearance.coat !== saved.coat || appearance.marking !== saved.marking || appearance.harness !== saved.harness
    || appearance.ridingVisual !== saved.ridingVisual;

  return <details className={styles.appearance} data-animal-appearance-editor onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Personnaliser</summary>
    {open && <form onSubmit={event => {
      event.preventDefault();
      if (!disabled && changed && onSave(appearance)) setDraft(null);
    }}>
      <AnimalPreview key={sprite.imagePath} name={name} sprite={sprite} appearance={appearance} />
      <fieldset disabled={disabled}>
        <legend>Apparence · {name}</legend>
        <div className={styles.field} data-animal-pigment-presets>
          <strong>Palettes de pigments · robe et harnais</strong>
          <div className={styles.actions}>
            {ANIMAL_PIGMENT_PALETTES_V1.map(preset => <button key={preset.id} type="button"
              data-animal-pigment={preset.id} aria-pressed={appearance.coat === preset.appearance.coat &&
                appearance.marking === preset.appearance.marking && appearance.harness === preset.appearance.harness}
              onClick={() => setDraft({ ...preset.appearance })}>{preset.label}</button>)}
          </div>
          <small>Variations de couleur et de motif uniquement : aucun changement de gènes, d'espèce ou de statistiques.</small>
        </div>
        {!!ridingVisuals?.length && <div className={styles.field}>
          <label htmlFor={`${markingId}-riding`}>Habillage de la chevauchée</label>
          <select id={`${markingId}-riding`} value={appearance.ridingVisual ?? ""} data-mount-riding-visual
            onChange={event => setDraft({ ...appearance,
              ridingVisual: event.target.value === "series02-rhino-rider" || event.target.value === "series02-biomech-rider"
                ? event.target.value : undefined })}>
            <option value="">Apparence d’origine de {name}</option>
            {ridingVisuals.map(visual => <option key={visual.id} value={visual.id}>{visual.name} · animation et cavalier</option>)}
          </select>
          <p>Les habillages de référence gardent leurs couleurs d’origine. Le nom, le lien et les capacités de {name} sont conservés.</p>
        </div>}
        <label>
          <input type="checkbox" checked={appearance.coat !== null}
            onChange={event => setDraft({ ...appearance, coat: event.target.checked ? coatSwatch : null })} />
          Teinter le pelage
        </label>
        <label>Couleur du pelage
          <input type="color" disabled={appearance.coat === null} value={appearance.coat ?? coatSwatch}
            onChange={event => setDraft({ ...appearance, coat: event.target.value.toUpperCase() })} />
        </label>
        <div className={styles.field}>
          <label htmlFor={markingId}>Motif</label>
          <select id={markingId} value={appearance.marking} onChange={event => {
            const marking = ANIMAL_MARKINGS.find(option => option.id === event.target.value);
            if (marking) setDraft({ ...appearance, marking: marking.id });
          }}>
            {ANIMAL_MARKINGS.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        </div>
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
          <button type="button" onClick={() => setDraft({ ...DEFAULT_ANIMAL_APPEARANCE })}>Reprendre l’apparence d’origine</button>
          <button type="submit" disabled={!changed}>Enregistrer l’apparence</button>
        </div>
      </fieldset>
    </form>}
  </details>;
}
