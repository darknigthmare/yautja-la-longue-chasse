"use client";

/* eslint-disable @next/next/no-img-element */
import { useId, useState } from "react";
import { HunterRigPreview } from "./HunterRigPreview";
import UserMountedAnimationWorkbench from "./UserMountedAnimationWorkbench";
import UserFalmerAnimationWorkbench from "./UserFalmerAnimationWorkbench";
import { USER_HUNTER_MOUNT_ANIMATIONS } from "./userHunterMountAnimations";
import { USER_HUNTER_BODY_SLOTS, USER_HUNTER_EQUIPMENT_SLOTS, USER_HUNTER_PARTS, USER_HUNTER_SLOTS, USER_HUNTER_SLOT_LABELS,
  USER_HUNTER_VARIANTS, normalizeUserHunterVariant, selectUserHunterPart, selectUserHunterVariant,
  selectUserHunterSlotColors,
  userHunterAccessoryCollectionById, userHunterPartOwnerName, userHunterVariantById, userHunterVariantParts,
  type UserHunterSlot, type UserHunterPart } from "./userHunterVariants";
import { userHunterColorDescriptor } from "./userHunterColors";
import { HunterPigmentPicker } from "./HunterColorLibrary";
import type { PieceZoneV146 } from "./hunterPiecesV146";
import { producedArsenalById } from "./producedArsenal";
import { userHunterMountParts } from "./userHunterMountParts";
import type { HunterAppearance, Loadout } from "./types";
import styles from "./UserHunterVariantEditor.module.css";
import { UserHunterPartThumbnailV1 } from "./UserHunterSourceImageV1";
import { isBadBloodPartV1, isBadBloodVariantV1 } from "./systems/badBloodContentV1";

interface Props {
  appearance: HunterAppearance;
  onChange: (appearance: HunterAppearance) => void;
  disabled?: boolean;
  loadout?: Loadout;
  gauntletVariantId?: string;
  /** True once the clan has declared the player Bad Blood; opens the looks and parts reserved for them. */
  badBlood?: boolean;
}

/** Uses the same callback and durable campaign owner as the rest of the workbench. */
export default function UserHunterVariants({ appearance, onChange, disabled = false, loadout, gauntletVariantId, badBlood = false }: Props) {
  const offered = USER_HUNTER_VARIANTS.filter(item => badBlood || !isBadBloodVariantV1(item.id));
  const heading = useId();
  const selected = normalizeUserHunterVariant(appearance.userVariant);
  const active = userHunterVariantById(selected?.variantId);
  const [inspectId, setInspectId] = useState(offered[0]?.id ?? "");
  const inspected = active ?? offered.find(item => item.id === inspectId) ?? offered[0];
  const [requestedView, setView] = useState<"rig" | "complete" | "reference" | "mount" | "animation" | "falmer">("rig");
  const [group, setGroup] = useState<"equipment" | "body">("equipment");
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [mountPartId, setMountPartId] = useState("");
  const [query, setQuery] = useState("");
  const parts = userHunterVariantParts(appearance);
  const mountParts = userHunterMountParts(inspected?.id);
  const mountPart = mountParts.find(part => part.id === mountPartId);
  const view = requestedView === "mount" && !inspected?.mountStudy
    || requestedView === "reference" && !inspected?.referenceSrc ? "rig" : requestedView;
  const source = inspected && view !== "rig" ? view === "reference" ? inspected.referenceSrc
    : view === "mount" ? mountPart?.src ?? inspected.mountStudy?.src : inspected.fullBodySrc : null;
  const accessorySources = [...new Set(parts.map(part => part.variantId))]
    .flatMap(id => { const collection = userHunterAccessoryCollectionById(id); return collection ? [collection] : []; });
  const matches = offered.filter(item => `${item.name} ${item.referenceId}`.toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr")));
  if (!inspected) return <p className={styles.empty}>Aucune variante modulaire installée.</p>;
  const associatedWeaponIds = [...new Set([...inspected.weaponEntryIds,
    ...accessorySources.flatMap(collection => collection.weaponEntryIds ?? [])])];
  const choose = (id: string) => {
    setInspectId(id);
    setMountPartId("");
    if (!disabled) onChange(selectUserHunterVariant(appearance, id));
  };
  const slots = group === "equipment" ? USER_HUNTER_EQUIPMENT_SLOTS : USER_HUNTER_BODY_SLOTS;
  const choices = (key: UserHunterSlot) => USER_HUNTER_PARTS.filter(part => part.slot === key && (badBlood || !isBadBloodPartV1(part)));
  const previewAppearance = active ? appearance : selectUserHunterVariant(appearance, inspected.id);
  return <section className={styles.collection} aria-labelledby={heading} data-user-hunter-variants>
    <h3 id={heading}>Variantes de votre collection</h3>
    <label className={styles.control}>Trouver une variante
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nom ou référence" />
    </label>
    <label className={styles.control}>Personnage complet
      <select value={active?.id ?? ""} disabled={disabled} data-user-variant-select onChange={event => {
        if (event.target.value) choose(event.target.value);
        else onChange(selectUserHunterVariant(appearance, null));
      }}>
        <option value="">Réglages habituels du chasseur</option>
        {matches.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        {active && !matches.includes(active) && <option value={active.id}>{active.name}</option>}
      </select>
    </label>
    <div className={styles.actions}>
      <button type="button" disabled={disabled || !active} onClick={() => onChange(selectUserHunterVariant(appearance, active!.id))}
        data-user-variant-reset>Rétablir l’ensemble complet</button>
      <button type="button" disabled={disabled || !active} onClick={() => onChange(selectUserHunterVariant(appearance, null))}
        data-user-variant-clear>Revenir aux réglages habituels</button>
    </div>
    <div className={styles.views} role="group" aria-label="Comparer la variante">
      <button type="button" aria-pressed={view === "rig"} onClick={() => setView("rig")}>Pièces assemblées</button>
      <button type="button" aria-pressed={view === "complete"} onClick={() => setView("complete")}>Personnage entier</button>
      {inspected.referenceSrc && <button type="button" aria-pressed={view === "reference"} onClick={() => setView("reference")}>Référence d’origine</button>}
      {!!USER_HUNTER_MOUNT_ANIMATIONS.length && <button type="button" aria-pressed={view === "animation"} onClick={() => setView("animation")}>Animations montées</button>}
      <button type="button" data-user-falmer-view aria-pressed={view === "falmer"} onClick={() => setView("falmer")}>Animation du Falmer</button>
      {inspected.mountStudy && <button type="button" aria-pressed={view === "mount"} onClick={() => setView("mount")}>Étude de monture</button>}
    </div>
    {view === "mount" && !!mountParts.length && <div className={styles.mountParts} data-user-mount-parts>
      <label className={styles.control}>Élément de la monture
        <select value={mountPart?.id ?? ""} onChange={event => setMountPartId(event.target.value)} data-user-mount-part-select>
          <option value="">Planche complète</option>
          {([['body', 'Corps'], ['equipment', 'Équipements'], ['complete-study', 'Vues complètes']] as const).map(([kind, label]) =>
            <optgroup key={kind} label={label}>{mountParts.filter(part => part.kind === kind).map(part =>
              <option key={part.id} value={part.id}>{part.name}</option>)}</optgroup>)}
        </select>
      </label>
      {mountPart && <div className={styles.actions}>
        <button type="button" onClick={() => setMountPartId("")} data-user-mount-part-clear>Revoir la planche</button>
        <a className={styles.partDownload} href={mountPart.src} download data-user-mount-part-download>Télécharger le PNG indépendant</a>
      </div>}
    </div>}
    <figure className={styles.figure}>
      <div className={styles.stage} data-user-variant-comparison={view} data-user-mount-part={view === "mount" ? mountPart?.id : undefined}>
        {view === "animation" ? <UserMountedAnimationWorkbench key={inspected.id} appearance={appearance} initialMountId={inspected.id} loadout={loadout} gauntletVariantId={gauntletVariantId} />
          : view === "falmer" ? <UserFalmerAnimationWorkbench appearance={appearance} onChange={onChange} disabled={disabled} loadout={loadout} />
          : view === "rig" ? <HunterRigPreview gauntletVariantId={gauntletVariantId} appearance={previewAppearance} armorId="hunter" weaponIds={[]} gearIds={[]} size="min(100%, 20rem)"
          label={`${inspected.name} — pièces assemblées, création d’après votre référence`} />
          : source && failedSrc !== source ? <img key={source} src={source} alt={view === "reference" ? `Référence d’origine — ${inspected.name}`
            : view === "mount" ? mountPart?.name ?? inspected.mountStudy!.name : `Personnage complet — ${inspected.name}`}
            onError={() => setFailedSrc(source)} />
            : <p role="status">Cette image n’a pas pu être chargée. Les réglages du personnage sont conservés.
              <button type="button" onClick={() => setFailedSrc(null)}>Réessayer</button></p>}
      </div>
      <figcaption>{view === "animation" ? "Monture et cavalier modulable" : view === "falmer" ? "Ouverture et fermeture du biomask Falmer"
        : view === "mount" ? mountPart?.name ?? inspected.mountStudy!.name : inspected.name} · création d’après votre référence</figcaption>
    </figure>
    {view === "complete" && <p className={styles.description}>L’illustration d’origine conserve ses couleurs.
      Les pigments choisis sont visibles dans « Pièces assemblées », les animations et en jeu.</p>}
    {view === "mount" && <p className={styles.description} data-user-mount-study>
      {mountPart?.fidelityNote ?? inspected.mountStudy!.fidelityNote} Cette vue ne sélectionne pas une monture jouable.
    </p>}
    <p className={styles.description}>{inspected.description}</p>
    {active && <>
      <div className={styles.colorTools} data-user-color-tools>
        <p>Chaque pièce peut suivre la palette commune, garder ses couleurs d’origine ou recevoir ses propres pigments.</p>
        <div className={styles.actions}>
          <button type="button" disabled={disabled} data-user-colors-inherit onClick={() => {
            const userVariant = { ...selected! };
            delete userVariant.slotColors;
            onChange({ ...appearance, presetId: "custom", userVariant });
          }}>Toutes les pièces : palette commune</button>
          <button type="button" disabled={disabled} data-user-colors-original onClick={() => onChange({ ...appearance,
            presetId: "custom", userVariant: { ...selected!, slotColors: Object.fromEntries(USER_HUNTER_SLOTS.map(key => [key, null])) } })}>
            Toutes les pièces : couleurs d’origine</button>
        </div>
        <p className={styles.colorNote}>Les zones suivent les ombres et reliefs de l’illustration.
          Une zone regroupe parfois plusieurs matières dessinées ensemble.</p>
      </div>
      <div className={styles.views} role="group" aria-label="Catégorie de pièces">
        <button type="button" aria-pressed={group === "equipment"} onClick={() => setGroup("equipment")}>Équipement</button>
        <button type="button" aria-pressed={group === "body"} onClick={() => setGroup("body")}>Anatomie</button>
      </div>
      {group === "body" && <p className={styles.description} data-user-part-fit-v251>
        Les bras, avant-bras, cuisses et jambes empruntés à un autre corps s’ajustent aux articulations du corps sélectionné.
        Leur dessin conserve ses proportions ; les contours de peau et les raccords du torse restent à vérifier dans l’aperçu.
      </p>}
      <div className={styles.parts} data-user-variant-parts={group}>
        {slots.filter(key => choices(key).length > 0).map(key => {
          const current = parts.find(part => part.slot === key);
          const options = choices(key);
          const override = selected!.partOverrides[key];
          return <div className={styles.part} key={key}>
            <span>{USER_HUNTER_SLOT_LABELS[key]}</span>
            {current ? <UserHunterPartThumbnailV1 src={current.src} sourceRect={current.sourceRect} /> : <span className={styles.absent}>Retiré</span>}
            <select aria-label={USER_HUNTER_SLOT_LABELS[key]} disabled={disabled} value={override === undefined ? "default" : override ?? "none"}
              data-user-part-slot={key} onChange={event => onChange(selectUserHunterPart(appearance, key,
                event.target.value === "default" ? undefined : event.target.value === "none" ? null : event.target.value))}>
              <option value="default">Pièce d’origine</option>
              {group === "equipment" && <option value="none">Retirer</option>}
              {options.map(part => <option key={part.id} value={part.id}>{part.name} · {userHunterPartOwnerName(part)}</option>)}
            </select>
            {current && <PartColors part={current} appearance={appearance} onChange={onChange} disabled={disabled} />}
          </div>;
        })}
      </div>
    </>}
    {!!accessorySources.length && <details className={styles.details} data-user-accessory-references>
      <summary>Références des pièces choisies</summary>
      {accessorySources.map(collection => <div key={collection.id}>
        <p><strong>{collection.name}</strong> · {collection.referenceId}</p>
        <p>{collection.fidelityNote}</p>
        {collection.referenceSrc && <a href={collection.referenceSrc} target="_blank" rel="noreferrer">Ouvrir la référence des pièces</a>}
        {collection.equippedStudySrc && <p><a href={collection.equippedStudySrc} target="_blank" rel="noreferrer">Ouvrir l’étude équipée (fixe)</a></p>}
      </div>)}
    </details>}
    {!!associatedWeaponIds.length && <div className={styles.weapons}>
      <h4>Armes associées dans l’arsenal</h4>
      <ul>{associatedWeaponIds.flatMap(id => {
        const weapon = producedArsenalById(id);
        return weapon ? [<li key={id}>{weapon.label}</li>] : [];
      })}</ul>
    </div>}
    <details className={styles.details}><summary>Référence et fidélité</summary>
      <p>{inspected.fidelityNote}</p>
      <p>Les parties non visibles dans la référence sont des reconstructions. La validation artistique 1:1 reste ouverte.</p>
    </details>
  </section>;
}

/** Local exceptions stay next to the exact visible part, including far-side equipment. */
function PartColors({ part, appearance, onChange, disabled }: Pick<Props, "appearance" | "onChange" | "disabled"> & { part: UserHunterPart }) {
  const [paletteZone, setPaletteZone] = useState<PieceZoneV146>("primary");
  const descriptor = userHunterColorDescriptor(appearance, part);
  const colors = descriptor.colors ?? { primary: null, secondary: null, accent: null };
  const label = USER_HUNTER_SLOT_LABELS[part.slot];
  const mode = descriptor.mode === "custom" ? "Pigments propres" : descriptor.mode === "original" ? "Couleurs d’origine" : "Palette commune";
  return <details className={styles.partColors} data-user-part-colors={part.slot}>
    <summary>Couleurs · {mode}</summary>
    <div className={styles.colorRows}>
      {([["primary", "Teinte principale"], ["secondary", "Ombres et creux"], ["accent", "Détails clairs"]] as const).map(([zone, title]) =>
        <div className={styles.colorRow} key={zone}>
          <label>{title}
            <input type="color" disabled={disabled} value={colors[zone] ?? "#808080"}
              aria-label={`${title} — ${label}`} data-user-color-zone={zone}
              onChange={event => onChange(selectUserHunterSlotColors(appearance, part.slot,
                { primary: colors.primary, secondary: colors.secondary, accent: colors.accent, [zone]: event.target.value }))} />
          </label>
          <span>{colors[zone] ?? "Origine"}</span>
          <button type="button" disabled={disabled || !colors[zone]} aria-label={`Rétablir ${title.toLocaleLowerCase("fr")} — ${label}`}
            onClick={() => onChange(selectUserHunterSlotColors(appearance, part.slot,
              { primary: colors.primary, secondary: colors.secondary, accent: colors.accent, [zone]: null }))}>Effacer</button>
        </div>)}
    </div>
    <label>Zone du pigment choisi
      <select value={paletteZone} disabled={disabled} data-user-palette-zone={part.slot}
        onChange={event => setPaletteZone(event.target.value as PieceZoneV146)}>
        <option value="primary">Teinte principale</option>
        <option value="secondary">Ombres et creux</option>
        <option value="accent">Détails clairs</option>
      </select>
    </label>
    <HunterPigmentPicker label="Reprendre les couleurs d’un autre Yautja" disabled={disabled}
      initialChannel={descriptor.channel} currentHex={colors[paletteZone]}
      onPick={hex => onChange(selectUserHunterSlotColors(appearance, part.slot, { ...colors, [paletteZone]: hex }))}
      onPickColors={pigments => onChange(selectUserHunterSlotColors(appearance, part.slot, { ...pigments }))} />
    <div className={styles.actions}>
      <button type="button" disabled={disabled || descriptor.mode === "inherited"} data-user-color-inherit={part.slot}
        onClick={() => onChange(selectUserHunterSlotColors(appearance, part.slot, undefined))}>Palette commune</button>
      <button type="button" disabled={disabled || descriptor.mode === "original"} data-user-color-original={part.slot}
        onClick={() => onChange(selectUserHunterSlotColors(appearance, part.slot, null))}>Couleurs d’origine</button>
    </div>
  </details>;
}
