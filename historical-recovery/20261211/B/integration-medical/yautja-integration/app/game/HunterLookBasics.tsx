"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { TrainingPortraitV214 } from "./TrainingBodyChoiceV214";
import { applyHunterLookChoice, hunterLookToneOverridden, type HunterLookField } from "./hunterLookAppearance";
import {
  ARMOR_STYLE_OPTIONS, ARMOR_TINT_OPTIONS, DREAD_OPTIONS, DREAD_TINT_OPTIONS, MASK_OPTIONS,
} from "./hunterLookOptions";
import type { HunterAppearance, HunterMorphologyProfileIdV185 } from "./types";
import { HUNTER_MORPHOLOGY_PROFILES_V185, HUNTER_MORPH_PROFILE_KIND_LABELS_V186, hunterMorphologyProfileV185 } from "./hunterMorphologyProfilesV185";
import { hunterMorphologyVariantV250 } from "./hunterMorphologyAssetsV250";
import {
  HUNTER_LINEAGE_OPTIONS_V180, HUNTER_BODY_BUILD_OPTIONS_V180, hunterBuildAllowedV180,
  HUNTER_DREAD_ADORNMENTS_V180, HUNTER_FACE_MANDIBLES_V180, HUNTER_FACE_EYES_V180,
  HUNTER_CYBER_LIMBS_V180, HUNTER_CYBER_EYES_V180,
  HUNTER_BACKPACKS_V180, HUNTER_BACK_ARMORS_V180,
} from "./hunterCustomizationV180";
import { DECAL_FIELDS_V133, DECAL_ZONES_V133, yautjaDecalV133 } from "./yautjaDecalsV133";
import HunterAssembliesForgeV188 from "./HunterAssembliesForgeV188";
import BiomaskEditions from "./BiomaskEditions";
import BiomaskFitEditorV1 from "./BiomaskFitEditorV1";
import BiomaskArchive from "./BiomaskArchive";
import ProducedBodyStudy from "./ProducedBodyStudy";
import UserHunterVariantEditor from "./UserHunterVariantEditor";
import { userHunterVariantParts } from "./userHunterVariants";
import styles from "./HunterLookBasics.module.css";

interface LookOption<Id> {
  id: Id;
  label: string;
  detail?: string;
  disabled?: boolean;
}

interface HunterLookBasicsProps {
  appearance: HunterAppearance;
  loadout?: import("./types").Loadout;
  gauntletVariantId?: string;
  trainingPreview?: boolean;
  skinOptions: readonly LookOption<HunterAppearance["skinId"]>[];
  onChange: (appearance: HunterAppearance, field: HunterLookField) => void;
  armorName?: string;
  disabled?: boolean;
  /** Unmask for facial inspection without permanently unequipping the biomask. */
  onInspectFace?: () => void;
  onInspectRear?: () => void;
  /** Anatomy-only preview of the selected head and mask, without changing equipped gear. */
  onInspectMask?: (appearance: HunterAppearance) => void;
  /** V196: progression du joueur pour les verrous des accroches du biomask. */
  assemblyProgressV188?: import("./hunterAssembliesV188").PlayerProgressV188;
  editorLinks?: {
    preview?: string;
    chromatics?: string;
    pieces?: string;
  };
}

function LookSelect<Id extends string | null>({
  label, value, options, onSelect, restoreLabel, disabled = false,
}: {
  label: string;
  value: Id;
  options: readonly LookOption<Id>[];
  onSelect: (value: Id) => void;
  restoreLabel?: string;
  disabled?: boolean;
}) {
  const selectId = useId();
  const selectRef = useRef<HTMLSelectElement>(null);
  return <>
    <div className={styles.control}>
      <label htmlFor={selectId}>{label}</label>
      <select id={selectId} ref={selectRef} value={value ?? ""} disabled={disabled} onChange={event => {
        const chosen = options.find(option => (option.id ?? "") === event.currentTarget.value);
        if (chosen) onSelect(chosen.id);
      }}>
        {options.map(option => <option key={option.id ?? ""} value={option.id ?? ""} disabled={option.disabled}>{option.label}</option>)}
      </select>
    </div>
    {restoreLabel ? <button type="button" className={styles.restore} disabled={disabled} onClick={() => {
      selectRef.current?.focus({ preventScroll: true });
      onSelect(value);
    }}>{restoreLabel}</button> : null}
  </>;
}


type DrawerId = "body" | "lineage" | "dreads" | "skin" | "face" | "mask" | "armor" | "back" | "cyber" | "assemblies" | "variants";
const DRAWERS: readonly { id: DrawerId; glyph: string; label: string }[] = [
  { id: "variants", glyph: "⌘", label: "Variantes" },
  { id: "body", glyph: "⟟", label: "Corps" },
  { id: "lineage", glyph: "⌬", label: "Archétypes" },
  { id: "dreads", glyph: "⫶", label: "Dreads" },
  { id: "skin", glyph: "◈", label: "Peau" },
  { id: "face", glyph: "⟁", label: "Visage" },
  { id: "mask", glyph: "⏣", label: "Masque" },
  { id: "armor", glyph: "⛉", label: "Armure" },
  { id: "back", glyph: "⟰", label: "Dos" },
  { id: "cyber", glyph: "⌁", label: "Prothèses" },
  { id: "assemblies", glyph: "✥", label: "Pièces" },
];

/** Bouton « ⓘ » qui ouvre une bulle d'aide (API popover native) au lieu d'un paragraphe permanent. */
function Hint({ children, label = "Aide" }: { children: ReactNode; label?: string }) {
  const id = useId();
  return <>
    <button type="button" className={styles.hintButton} popoverTarget={id} aria-label={label}>ⓘ</button>
    <div id={id} popover="auto" className={styles.popover}>{children}</div>
  </>;
}

export default function HunterLookBasics({
  appearance, trainingPreview = false, skinOptions, onChange, armorName, disabled = false, assemblyProgressV188,
  onInspectFace, onInspectRear, onInspectMask, editorLinks, loadout, gauntletVariantId,
}: HunterLookBasicsProps) {
  const headingId = useId();
  const choose = <Key extends HunterLookField>(field: Key, value: HunterAppearance[Key]) => {
    if (disabled) return;
    const next = applyHunterLookChoice(appearance, field, value);
    onChange(next, field);
    if (field === "biomaskId" || field === "biomaskFitsV1") onInspectMask?.(next);
  };
  const selectedMorphologyV185 = hunterMorphologyProfileV185(appearance.morphologyProfileIdV185);
  const morphologyVariantV250 = hunterMorphologyVariantV250(appearance.morphologyProfileIdV185);
  const activeMorphologyVariantV250 = morphologyVariantV250?.id === appearance.userVariant?.variantId
    ? morphologyVariantV250 : null;
  const morphologyOptionsV185: readonly LookOption<HunterMorphologyProfileIdV185 | null>[] = [
    { id: null, label: "Sans référence anatomique particulière" },
    ...HUNTER_MORPHOLOGY_PROFILES_V185.map(item => ({ id: item.id, label: HUNTER_MORPH_PROFILE_KIND_LABELS_V186[item.classType] + " · " + item.label, detail: item.notes })),
  ];
  const selectedBuild = HUNTER_BODY_BUILD_OPTIONS_V180.filter(option =>
    hunterBuildAllowedV180(appearance.bodyMorphId, option.id));
  const cyber = appearance.cyberneticsV180 ?? {};
  const chooseLimb = (slot: "leftArm" | "rightArm" | "leftLeg" | "rightLeg",
    value: NonNullable<HunterAppearance["cyberneticsV180"]>["leftArm"]) =>
    choose("cyberneticsV180", { ...cyber, [slot]: value });
  const chooseEye = (slot: "leftEye" | "rightEye",
    value: NonNullable<HunterAppearance["cyberneticsV180"]>["leftEye"]) =>
    choose("cyberneticsV180", { ...cyber, [slot]: value });
  const chooseVariant = (next: HunterAppearance) => {
    if (disabled) return;
    const headAndMask = (value: HunterAppearance) => [value.userVariant?.variantId,
      ...userHunterVariantParts(value).filter(part => part.slot === "head" || part.slot === "mask").map(part => part.id)].join(":");
    onChange(next, "userVariant");
    if (headAndMask(next) !== headAndMask(appearance)) onInspectMask?.(next);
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

  const [drawer, setDrawer] = useState<DrawerId>("body");
  const openDrawer = (id: DrawerId) => {
    setDrawer(id);
    if (id === "mask" && !disabled) onInspectMask?.(appearance);
  };
  const tabIds = useId();
  const modified: Partial<Record<DrawerId, boolean>> = {
    variants: Boolean(appearance.userVariant),
    body: Boolean(appearance.bodyBuildIdV180),
    lineage: Boolean(appearance.morphologyProfileIdV185),
    dreads: Boolean(appearance.dreadAdornmentIdV180) || hunterLookToneOverridden(appearance, "dreadTintId"),
    skin: hunterLookToneOverridden(appearance, "skinId"),
    face: Boolean(appearance.faceMandiblesIdV180 || appearance.faceEyesIdV180),
    armor: hunterLookToneOverridden(appearance, "armorTintId"),
    back: Boolean(appearance.backArmorIdV180 || appearance.backpackIdV180),
    cyber: Object.values(cyber).some(v => v && v !== "none"),
    assemblies: Boolean(appearance.assembliesV188),
  };
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const i = DRAWERS.findIndex(d => d.id === drawer);
    const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
    const target = event.key === "Home" ? 0 : event.key === "End" ? DRAWERS.length - 1 : step ? (i + step + DRAWERS.length) % DRAWERS.length : -1;
    if (target < 0) return;
    event.preventDefault();
    openDrawer(DRAWERS[target].id);
    document.getElementById(`${tabIds}-tab-${DRAWERS[target].id}`)?.focus();
  };
  const panel = (id: DrawerId, title: string, content: ReactNode, actions?: ReactNode) => drawer === id &&
    <fieldset className={styles.drawer} disabled={disabled} role="tabpanel" id={`${tabIds}-panel-${id}`}
      aria-labelledby={`${tabIds}-tab-${id}`}>
      <legend className={styles.drawerTitle}>{title}</legend>
      {actions ? <div className={styles.drawerActions}>{actions}</div> : null}
      {content}
    </fieldset>;

  return <section className={styles.panel} aria-labelledby={headingId} data-forge-diegetic>
    <header className={styles.forgeHeader}>
      <h2 id={headingId}><span aria-hidden="true" className={styles.glyph}>⏣</span> Établi du clan</h2>
      <ul className={styles.chips} role="status" aria-label="Tenue actuelle">
        {[dread?.label, skin?.label, mask?.label, armorName, armor?.label].filter(Boolean).map(chip => <li key={chip}>{chip}</li>)}
      </ul>
      <Hint label="À propos de l'établi">
        <p>Choisissez un gabarit anatomique ou un corps de la collection Variantes. Les pièces disponibles
          se combinent dans l’atelier ; chaque référence indique les éléments produits et ceux qui restent à compléter ou valider.</p>
      </Hint>
    </header>
    <div className={styles.workbench}>
      <nav className={styles.rail} role="tablist" aria-orientation="vertical" aria-label="Tiroirs de l'établi">
        {DRAWERS.map(d => <button key={d.id} type="button" role="tab" id={`${tabIds}-tab-${d.id}`}
          aria-selected={drawer === d.id} aria-controls={`${tabIds}-panel-${d.id}`} tabIndex={drawer === d.id ? 0 : -1}
          className={styles.railTab} onClick={() => openDrawer(d.id)} onKeyDown={onTabKey}>
          <span aria-hidden="true" className={styles.glyph}>{d.glyph}</span>
          <span>{d.label}</span>
          {modified[d.id] ? <span className={styles.dot} aria-label="modifié" /> : null}
        </button>)}
      </nav>
      <div className={styles.drawerHost}>
        {panel("variants", "Personnages et pièces de votre collection", <UserHunterVariantEditor appearance={appearance} loadout={loadout} gauntletVariantId={gauntletVariantId}
          disabled={disabled} onChange={chooseVariant} />)}
        {panel("body", "Anatomie et corpulence", <>
          {trainingPreview && <TrainingPortraitV214 appearance={appearance} />}
          <LookSelect label="Gabarit anatomique" value={appearance.userVariant ? null : appearance.bodyMorphId}
            options={appearance.userVariant ? [{ id: null, label: "Corps modulaire actuel", disabled: true }, ...HUNTER_LINEAGE_OPTIONS_V180] : HUNTER_LINEAGE_OPTIONS_V180}
            onSelect={value => { if (value) choose("bodyMorphId", value); }} />
          <LookSelect label="Corpulence" value={appearance.bodyBuildIdV180 &&
            hunterBuildAllowedV180(appearance.bodyMorphId, appearance.bodyBuildIdV180)
            ? appearance.bodyBuildIdV180 : "balanced"}
            options={selectedBuild}
            onSelect={value => choose("bodyBuildIdV180", value)} />
          <ProducedBodyStudy appearance={appearance} />
        </>, <Hint><p>Jeune sang, ancien et chasseresse désignent des silhouettes, pas des sous-espèces biologiques.
          Les nouvelles corpulences demandent des volumes de rig et armures adaptés.</p></Hint>)}

        {panel("lineage", "Archétypes et personnages de référence", <>
          <LookSelect label="Archétype ou personnage de référence"
            value={appearance.morphologyProfileIdV185 ?? null}
            options={morphologyOptionsV185}
            onSelect={value => choose("morphologyProfileIdV185", value ?? undefined)} />
          {selectedMorphologyV185 && <div className={styles.morphInfo}>
            <p><strong>Nature du profil :</strong> {HUNTER_MORPH_PROFILE_KIND_LABELS_V186[selectedMorphologyV185.classType]}.
              Ce n&apos;est pas la preuve d&apos;une sous-espèce Yautja.</p>
            {activeMorphologyVariantV250 ? <p data-active-morphology-body-v250><strong>Corps modulaire chargé :</strong> {activeMorphologyVariantV250.name}.
              {" "}Ses pièces indépendantes sont disponibles dans Variantes ; la fidélité artistique reste à valider.</p>
              : <p><strong>Gabarit source provisoire :</strong> {selectedMorphologyV185.bodyMorphId}
                {" · "}approximation du rig existant, non certifiée 1:1.</p>}
            <details>
              <summary>Fiche de référence</summary>
              <p>{selectedMorphologyV185.notes}</p>
              <p>{activeMorphologyVariantV250
                ? "Les pièces sont séparées ; les surfaces cachées et les autres angles restent à vérifier avec la référence."
                : "Les pièces spécifiques et leurs vues articulées restent à compléter pour reproduire exactement cette référence."}</p>
              <ul>{selectedMorphologyV185.sourceUrls.map((url, i) =>
                <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">
                  Référence {i + 1} · {selectedMorphologyV185.origin}
                </a></li>)}</ul>
            </details>
          </div>}
        </>, <>
          {onInspectFace && <button type="button" className={styles.iconAction} onClick={onInspectFace}>⟁ Crâne sans masque</button>}
          {onInspectRear && <button type="button" className={styles.iconAction} onClick={onInspectRear}>⟰ Fixations dorsales</button>}
          <Hint><p>Les références ne sont pas toutes des races. Hornhead et Spiked Tail sont des individus
            des comics ou figurines ; Alpha est un chasseur ancestral, et son armure Amengi ne constitue pas
            une seconde biologie. La coiffure de Spiked Tail est une tresse à masse, pas une queue corporelle.</p></Hint>
        </>)}

        {panel("dreads", "Dreadlocks et bagues", <>
          <LookSelect label="Coiffure" value={appearance.dreadStyleId} options={DREAD_OPTIONS} disabled={Boolean(appearance.userVariant)}
            onSelect={value => choose("dreadStyleId", value)} />
          <LookSelect label="Teinte des dreadlocks" value={appearance.dreadTintId} options={DREAD_TINT_OPTIONS} disabled={Boolean(appearance.userVariant)}
            onSelect={value => choose("dreadTintId", value)}
            restoreLabel={hunterLookToneOverridden(appearance, "dreadTintId") ? "Rétablir la teinte de base des dreadlocks" : undefined} />
          {appearance.userVariant && <p>La coiffure de ce corps se choisit dans Variantes. Ses couleurs se règlent par pièce dans l’atelier.</p>}
          <LookSelect label="Parure des mèches" value={appearance.dreadAdornmentIdV180 ?? "none"}
            options={HUNTER_DREAD_ADORNMENTS_V180}
            onSelect={value => choose("dreadAdornmentIdV180", value)} />
        </>, dread ? <Hint><p>{dread.detail}. Les coiffures Annelées et Vétéran portent des bagues.</p></Hint> : null)}

        {panel("skin", "Peau", <>
          <LookSelect label="Pigmentation de base" value={appearance.skinId} options={skinOptions} disabled={Boolean(appearance.userVariant)}
            onSelect={value => choose("skinId", value)}
            restoreLabel={hunterLookToneOverridden(appearance, "skinId") ? "Rétablir la pigmentation de base" : undefined} />
          {appearance.userVariant && <p>Les pigments natifs ne s’appliquent pas à ce corps. Utilise les couleurs et matières par pièce dans l’atelier pour le personnaliser.</p>}
        </>,
          skin?.detail ? <Hint><p>{skin.detail}</p></Hint> : null)}

        {panel("face", "Visage sans biomask", <>
          <LookSelect label="Anatomie crânienne" value={appearance.headStyleId ?? "reference"} disabled={Boolean(appearance.userVariant)}
            options={[
              { id: "reference" as const, label: "Tête de référence", detail: "Gabarit du cinéma" },
              { id: "legacy-clan" as const, label: "Ancienne tête du clan", detail: "Création originale" },
            ]}
            onSelect={value => { onInspectFace?.(); choose("headStyleId", value); }} />
          {appearance.userVariant && <p>Le visage et le masque de ce corps se choisissent dans Variantes modulaires.</p>}
          <LookSelect label="Mandibules et crocs" value={appearance.faceMandiblesIdV180 ?? "natural"}
            options={HUNTER_FACE_MANDIBLES_V180}
            onSelect={value => { onInspectFace?.(); choose("faceMandiblesIdV180", value); }} />
          <LookSelect label="Yeux et cicatrices" value={appearance.faceEyesIdV180 ?? "natural"}
            options={HUNTER_FACE_EYES_V180}
            onSelect={value => { onInspectFace?.(); choose("faceEyesIdV180", value); }} />
        </>, <>
          {onInspectFace && <button type="button" className={styles.iconAction} onClick={onInspectFace}>
            Examiner le visage sans masque
          </button>}
          <Hint><p>Le masque est seulement masqué pendant l&apos;inspection, il reste équipé dans la sauvegarde.
            Les variantes de crocs et d&apos;yeux attendent leurs calques anatomiques.</p></Hint>
        </>)}

        {panel("mask", "Masque et décalcomanies", <>
          {onInspectMask && <button type="button" className={styles.iconAction} data-biomask-inspect-fit
            onClick={() => onInspectMask(appearance)}>Examiner le raccord sans armure</button>}
          <LookSelect label="Biomask" value={appearance.biomaskId} options={MASK_OPTIONS} disabled={Boolean(appearance.userVariant)}
            onSelect={value => choose("biomaskId", value)} />
          {appearance.userVariant && <p>Le visage et le masque de ce corps se choisissent dans Variantes modulaires.</p>}
          <BiomaskFitEditorV1 appearance={appearance} disabled={disabled}
            onChange={next => choose("biomaskFitsV1", next.biomaskFitsV1)} />
          <BiomaskArchive />
          <fieldset disabled={Boolean(appearance.userVariant)} style={{ border: 0, margin: 0, padding: 0 }}>
            <BiomaskEditions equipped={appearance.biomaskId} onEquip={id => choose("biomaskId", id)} />
          </fieldset>
          <ul className={styles.chips} aria-label="Décalcomanies posées">
            {decals.length ? decals.map(label => <li key={label}>{label}</li>) : <li>Aucune décalcomanie</li>}
          </ul>
        </>)}

        {panel("armor", "Armure", <>
          <LookSelect label="Famille d’armure" value={appearance.armorStyleId} options={ARMOR_STYLE_OPTIONS} disabled={Boolean(appearance.userVariant)}
            onSelect={value => choose("armorStyleId", value)} />
          <LookSelect label="Métal de l’armure" value={appearance.armorTintId} options={ARMOR_TINT_OPTIONS} disabled={Boolean(appearance.userVariant)}
            onSelect={value => choose("armorTintId", value)}
            restoreLabel={hunterLookToneOverridden(appearance, "armorTintId") ? "Rétablir le métal de base" : undefined} />
          {appearance.userVariant && <>
            <p>Les équipements de ce corps se choisissent dans Variantes. Leurs couleurs et matières se règlent par pièce dans l’atelier.</p>
            <button type="button" className={styles.iconAction} disabled={disabled} onClick={() => setDrawer("variants")}>Modifier les pièces de ce corps</button>
          </>}
        </>)}

        {panel("back", "Dos et paquetage", <>
          <LookSelect label="Protection dorsale" value={appearance.backArmorIdV180 ?? "none"}
            options={HUNTER_BACK_ARMORS_V180}
            onSelect={value => choose("backArmorIdV180", value)} />
          <LookSelect label="Backpack et râteliers" value={appearance.backpackIdV180 ?? "none"}
            options={HUNTER_BACKPACKS_V180}
            onSelect={value => { choose("backpackIdV180", value); onInspectRear?.(); }} />
        </>, <>
          {onInspectRear && <button type="button" className={styles.iconAction} onClick={onInspectRear}>⟰ Examiner les attaches du dos</button>}
          <Hint><p>Le support du plasmacaster doit garder une fixation indépendante du paquetage
            et conserver sa trajectoire de visée.</p></Hint>
        </>)}

        {panel("cyber", "Prothèses cybernétiques", <div className={styles.pairs}>
          <LookSelect label="Bras gauche" value={cyber.leftArm ?? "none"} options={HUNTER_CYBER_LIMBS_V180}
            onSelect={value => chooseLimb("leftArm", value)} />
          <LookSelect label="Bras droit" value={cyber.rightArm ?? "none"} options={HUNTER_CYBER_LIMBS_V180}
            onSelect={value => chooseLimb("rightArm", value)} />
          <LookSelect label="Jambe gauche" value={cyber.leftLeg ?? "none"} options={HUNTER_CYBER_LIMBS_V180}
            onSelect={value => chooseLimb("leftLeg", value)} />
          <LookSelect label="Jambe droite" value={cyber.rightLeg ?? "none"} options={HUNTER_CYBER_LIMBS_V180}
            onSelect={value => chooseLimb("rightLeg", value)} />
          <LookSelect label="Œil gauche" value={cyber.leftEye ?? "none"} options={HUNTER_CYBER_EYES_V180}
            onSelect={value => { onInspectFace?.(); chooseEye("leftEye", value); }} />
          <LookSelect label="Œil droit" value={cyber.rightEye ?? "none"} options={HUNTER_CYBER_EYES_V180}
            onSelect={value => { onInspectFace?.(); chooseEye("rightEye", value); }} />
        </div>, <Hint><p>Prothèses de reconstruction et variantes bioniques inspirées de Hunting Grounds.
          Aucun bonus de combat n&apos;est attribué à une pièce cosmétique non validée.</p></Hint>)}

        {panel("assemblies", "Pièces composées", <HunterAssembliesForgeV188 assemblies={appearance.assembliesV188} disabled={disabled} progress={assemblyProgressV188}
          onChange={next => choose("assembliesV188", next)} />)}
      </div>
    </div>
    {editorLinks ? <nav className={styles.links} aria-label="Établis et aperçu de la tenue">
      {editorLinks.preview ? <a href={editorLinks.preview}>Voir le chasseur</a> : null}
      {editorLinks.chromatics ? <a href={editorLinks.chromatics}>Pigments et décalcomanies</a> : null}
      {editorLinks.pieces ? <a href={editorLinks.pieces}>Anneaux et plaques par pièce</a> : null}
    </nav> : null}
  </section>;
}
