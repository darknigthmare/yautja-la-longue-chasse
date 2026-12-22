"use client";
import type { FieldToolPostV2 } from "./systems/fieldToolPostV2";
/**
 * V146 customisation workshop (campaign bible, "Personnalisation"):
 * per-piece colours in three zones plus light, glowing effects, skin pattern,
 * earned marks, saved outfits, one outfit per mode, share codes, clan palette
 * and forge repair of heavy wear. Draft-only until the player confirms.
 */
import { useEffect, useMemo, useState } from "react";
import type { HunterAppearance, HunterCyberneticsV180, SaveGame } from "./types";
import {
  HUNTER_LIGHT_IDS_V146, HUNTER_LIGHT_LABELS_V146, HUNTER_PIECES_V146,
  PIECE_FINISH_IDS_V148, PIECE_FINISHES_V148, normalizeHexV146, type HunterLightIdV146, type HunterPieceIdV146, type PieceFinishIdV148,
  type PieceColorsV146, type PieceZoneV146,
} from "./hunterPiecesV146";
import { CHROMATIC_PALETTE_PRESETS_V115, maskOriginForCustomizationV135, normalizeHunterChromaticsV113 } from "./hunterChromaticsV113";
import HunterWeaponSkinControlsV5 from "./HunterWeaponSkinControlsV5";
import { inheritHunterWeaponSkinV5, selectHunterWeaponSkinV5 } from "./hunterWeaponSkinsV5";
import { HUNTER_ARMOR_PLATE_OPTIONS, normalizeHunterArmorPlateStyles, type HunterArmorPlateSlot } from "./hunterArmorAppearance";
import { HUNTER_ARMOR_MODULES } from "./hunterVisuals";
import { ecologyV8EnemyForId } from "./ecologyV8";
import { ARMOR_BY_ID, WEAPON_BY_ID } from "./data";
import { effectiveArmorStats, effectiveWeaponStats } from "./systems/arsenal";
import {
  CUSTOMIZATION_MODES_V146, HUNTER_MARKS_V146, OUTFIT_SLOTS_V146, SKIN_PATTERN_IDS_V146,
  allowedMarksV146, allowedPiecesV148, allowedSkinPatternV146, assignModeOutfitV146, clanColorsForNpcV146, decodeOutfitShareCodeV146, deleteOutfitV146,
  earnedCosmeticsV146, effectivePrimaryV146, emptyCustomizationV146, encodeOutfitShareCodeV146,
  repairCostV146, saveOutfitV146,
  type CustomizationModeV146, type CustomizationV146, type HunterMarkIdV146, type SkinPatternIdV146,
} from "./systems/hunterCustomizationV146";
import { normalizeHunterAppearanceV146 } from "./save";
import { fieldToolWearPerUseV112, harvestInventoryForV112 } from "./systems/harvestInventoryV112";
import { anatomyMissingPartsLabelV282 } from "./AnatomyTrophyGlyphV282";
import {
  applyHunterForgeArmorUpgradeV146, applyHunterForgeRepairV146, forgeArmorRecipeV146,
  applyHunterForgeToolReinforcementV146, FORGE_COMBINED_LOTS_V146, FORGE_FIELD_TOOL_BONE_COST_V146, forgeMaterialKeyV146,
  planForgeArmorMaterialsV146, planForgeRepairMaterialsV146, planForgeToolReinforcementV146,
  applyHunterForgeWeaponUpgradeV146, equippedForgeWeaponsV146, forgeWeaponRecipeV146, planForgeWeaponMaterialsV146,
  type ForgeRepairQuoteV146, type ForgeWeaponIdV146,
} from "./systems/hunterCustomizationPersistenceV146";
import { HUNTER_LASER_SPECTRA, customHunterLaserHex, hunterLaserHex, hunterLaserSpectrum, setHunterLaserAppearance } from "./hunterLaserOptics";
import { applyHunterLookChoice, type HunterLookField } from "./hunterLookAppearance";
import { MASK_OPTIONS, DREAD_OPTIONS, DREAD_TINT_OPTIONS, ARMOR_STYLE_OPTIONS, ARMOR_TINT_OPTIONS } from "./hunterLookOptions";
import { HUNTER_SKIN_TONES } from "./hunterSkinTones";
import { HUNTER_BODY_OPTIONS_V178, HUNTER_HEAD_OPTIONS_V178, selectHunterBodyV178, selectHunterHeadV178 } from "./hunterAppearanceControlsV178";
import { PHG_BODY_REFERENCES_V177, PHG_COSMETIC_GAPS_V177, PHG_NAMED_REFERENCES_V177, applyPhgBodyReferenceV177, phgBodyReferenceV177, type PhgNamedCosmeticV177 } from "./phgCustomizationReferencesV177";
import HunterColorLibrary, { HunterPigmentPicker } from "./HunterColorLibrary";
import { applyHunterPigmentToPiece, applyHunterPigmentsToPiece } from "./hunterColorCatalog.ts";
import { normalizeYautjaEffectsPreferences, YAUTJA_CLOAK_PROFILES_V267 } from "./biomaskStealthEffectsV267";

import {
  HUNTER_BODY_BUILD_OPTIONS_V180, hunterBuildAllowedV180, HUNTER_DREAD_ADORNMENTS_V180,
  HUNTER_FACE_MANDIBLES_V180, HUNTER_FACE_EYES_V180, HUNTER_BACKPACKS_V180,
  HUNTER_BACK_ARMORS_V180, HUNTER_CYBER_LIMBS_V180, HUNTER_CYBER_EYES_V180,
} from "./hunterCustomizationV180";
import { HUNTER_MORPHOLOGY_PROFILES_V185, HUNTER_MORPH_PROFILE_KIND_LABELS_V186, hunterMorphologyProfileV185 } from "./hunterMorphologyProfilesV185";
import { hunterMorphologyVariantV250 } from "./hunterMorphologyAssetsV250";
import { progressFromSaveV196 } from "./hunterAssembliesV188";
import HunterAssembliesForgeV188 from "./HunterAssembliesForgeV188";
import UserHunterVariantEditor from "./UserHunterVariantEditor";
import { badBloodContentAllowedV1 } from "./systems/badBloodContentV1";
import { userHunterVariantParts } from "./userHunterVariants";
import BiomaskFitEditorV1 from "./BiomaskFitEditorV1";
import { preserveBiomaskFitsV1 } from "./biomaskFitProfilesV1";
import ProducedBodyStudy from "./ProducedBodyStudy";
import HunterOfficialVariantArchiveV181, { OFFICIAL_SLOT_LABELS_V181 } from "./HunterOfficialVariantArchiveV181";
import { applyHunterOfficialVariantV181 } from "./hunterOfficialVariantsV181";
import { clearFeralBackpackV253, feralBackpackReferenceV253 } from "./hunterFeralBackpackV253";
import { clearHunterOfficialEquipmentV258, hunterOfficialEquipmentV258 } from "./hunterOfficialEquipmentV258";
import { clearFeralMedicompV258, feralMedicompReferenceV258 } from "./feralMedicompV258";
import HunterKneeGuardChoiceV259 from "./HunterKneeGuardChoiceV259";
import { hunterKneeGuardV259 } from "./hunterKneeGuardsV259";
import { hunterCustomizationCoverageV249 } from "./hunterCustomizationCoverageV249";
import styles from "./HunterPieceForgeV146.module.css";

import FieldToolServicePanelV1 from "./FieldToolServicePanelV1";
import { actFieldToolServiceV1 } from "./systems/fieldToolServiceV1";

type Tab = "anatomy" | "extensions" | "collection" | "assemblies" | "weapon-skins" | "catalogue" | "palettes" | "pieces" | "lights" | "body" | "phg" | "outfits" | "clan" | "forge";
const TABS: readonly [Tab, string][] = [
  ["anatomy", "Corps et tête"], ["extensions", "Visage, dos et prothèses"],
  ["collection", "Variantes modulaires"], ["assemblies", "Équipements composés"], ["weapon-skins", "Habillages d’armes"], ["catalogue", "Catalogue des pièces"],
  ["palettes", "Pigments et palettes"], ["pieces", "Pièces"], ["lights", "Lumières"], ["body", "Motifs et marques"], ["phg", "Corpulences PHG"],
  ["outfits", "Tenues"], ["clan", "Couleurs du clan"], ["forge", "Réparations"],
];
const MODE_LABELS: Record<CustomizationModeV146, string> = { campaign: "Campagne", multiplayer: "Multijoueur", pit: "Pit" };
const PHG_REFERENCE_CATEGORIES: readonly [PhgNamedCosmeticV177["category"], string][] = [
  ["mask-shape","Formes de biomasks"],["mask-tint","Teintes de masques"],
  ["armor-tint","Teintes d'armures"],["skin-pattern","Motifs de peau"],
  ["predlocks","Predlocks"],["warpaint","Peintures de guerre"],["weapon","Armes"],["gear","Équipement"],
];
const ZONES: readonly PieceZoneV146[] = ["primary", "secondary", "accent"];
const ZONE_LABELS: Record<PieceZoneV146, string> = { primary: "Principale", secondary: "Secondaire", accent: "Accent" };
const PATTERN_LABELS: Record<SkinPatternIdV146, string> = {
  spots: "Taches", stripes: "Rayures", marbled: "Marbrures", scales: "Écailles", bands: "Bandes",
};
const EMPTY: PieceColorsV146 = { primary: null, secondary: null, accent: null, light: null };
/** These native overlays have no independent surface on a supplied modular body. */
const NATIVE_ONLY_PIECES_V250 = new Set<HunterPieceIdV146>(["eyes", "mandibles", "scars", "warpaint", "jewelry"]);

function earnedForSave(save: SaveGame) {
  return earnedCosmeticsV146({ honor: save.profile.honor, rankId: save.profile.rankId, trophies: save.trophies,
    justiceDeclaration: save.justice?.declaration }, save.customizationV146?.earned);
}

export type CustomizationApplyV146 = (save: SaveGame) => SaveGame | null;

export default function HunterPieceForgeV146({
  save, disabled = false, allowEquipmentUpgrades = false, atFieldToolForge = false, fieldToolPost, resolveFieldToolPost, onPreview, onInspectMask, onCommit, onToolUpgrade, onOpenGauntletLocker,
}: {
  save: SaveGame;
  disabled?: boolean;
  allowEquipmentUpgrades?: boolean;
  /** The Homeworld forge; the ship quarter and medical lab do not receive this order. */
  atFieldToolForge?: boolean;
  fieldToolPost?: FieldToolPostV2|null;
  /** Re-read the live host at the actual commit, never trust the display snapshot. */
  resolveFieldToolPost?: (current:SaveGame)=>FieldToolPostV2|null;
  /** Draft appearance for the preview; null restores the saved one. */
  onPreview?: (appearance: HunterAppearance | null) => void;
  /** Show the equipped draft mask when opening or changing its fit controls. */
  onInspectMask?: (appearance: HunterAppearance) => void;
  /** Durable change; returns true once the campaign write is confirmed. */
  onCommit: (apply: CustomizationApplyV146, confirmation: string) => boolean;
  onToolUpgrade?: (apply: CustomizationApplyV146, confirmation: string) => boolean;
  /** Uses the already owner-bound V134 gauntlet locker; never bypasses its unlock checks. */
  onOpenGauntletLocker?: () => void;
}) {
  const savedAppearance = useMemo(() => normalizeHunterAppearanceV146(save.appearance), [save.appearance]);
  const [tab, setTab] = useState<Tab>("anatomy");
  const [draft, setDraft] = useState(savedAppearance);
  const [previousAppearance, setPreviousAppearance] = useState(savedAppearance);
  const [pieceId, setPieceId] = useState<HunterPieceIdV146>("chest");
  const [paletteZone, setPaletteZone] = useState<PieceZoneV146>("primary");
  const [message, setMessage] = useState("");
  const [outfitName, setOutfitName] = useState("");
  const [phgRefFilter, setPhgRefFilter] = useState<"all" | PhgNamedCosmeticV177["category"]>("all");
  const [shareInput, setShareInput] = useState("");
  const customization: CustomizationV146 = save.customizationV146 ?? emptyCustomizationV146();
  const [repairMaterial, setRepairMaterial] = useState("");
  const repairArchive = tab === "forge" ? harvestInventoryForV112(save.inventory).archive : [];
  const repairStock = repairArchive.reduce((total, entry) => total + entry.count, 0);
  const selectedMaterialMissing = Boolean(repairMaterial) && !repairArchive.some(entry => forgeMaterialKeyV146(entry) === repairMaterial);
  const earned = useMemo(() => earnedForSave(save), [save]);

  // A mask, pigment or preset can be confirmed in a neighbouring editor.
  // Adopt those fields while retaining draft edits on the remaining fields.
  if (previousAppearance !== savedAppearance) {
    setPreviousAppearance(savedAppearance);
    const fields = new Set([...Object.keys(previousAppearance), ...Object.keys(savedAppearance)] as (keyof HunterAppearance)[]);
    const changed = [...fields].filter(field =>
      JSON.stringify(previousAppearance[field]) !== JSON.stringify(savedAppearance[field]));
    if (changed.length > 0) {
      const confirmed = Object.fromEntries(changed.map(field => [field, savedAppearance[field]]));
      setDraft(current => ({ ...current, ...confirmed }));
    }
  }

  useEffect(() => { onPreview?.(draft); }, [draft, onPreview]);
  useEffect(() => () => onPreview?.(null), [onPreview]);

  const dirty = JSON.stringify(normalizeHunterAppearanceV146(draft)) !== JSON.stringify(savedAppearance);
  const plateSlot = pieceId === "chest" || pieceId === "shoulder" ? pieceId : null;
  const plateChanged = JSON.stringify(draft.armorPlateStyles) !== JSON.stringify(savedAppearance.armorPlateStyles)
    || JSON.stringify(draft.kneeGuardsV259) !== JSON.stringify(savedAppearance.kneeGuardsV259);
  const piece = HUNTER_PIECES_V146.find(item => item.id === pieceId)!;
  const colors = draft.piecesV146?.[pieceId] ?? EMPTY;
  const selectedKneeSourcesV259 = pieceId === "knee"
    && Boolean(hunterKneeGuardV259(draft.kneeGuardsV259?.back) || hunterKneeGuardV259(draft.kneeGuardsV259?.front));
  const previousKneeSlotsV259 = selectedKneeSourcesV259 && draft.userVariant
    ? userHunterVariantParts(draft).filter(part => part.slot === "knee-back" || part.slot === "knee-front").map(part => part.slot)
    : ["knee-front"];
  const kneePigmentsUnavailableV259 = selectedKneeSourcesV259 && previousKneeSlotsV259.every(slot =>
    hunterKneeGuardV259(draft.kneeGuardsV259?.[slot === "knee-back" ? "back" : "front"]));
  const laserSpectrum = hunterLaserSpectrum(draft);
  const laserCustom = customHunterLaserHex(draft);
  const morphologyProfile = hunterMorphologyProfileV185(draft.morphologyProfileIdV185);
  const morphologyVariantV250 = hunterMorphologyVariantV250(draft.morphologyProfileIdV185);
  const activeMorphologyVariantV250 = morphologyVariantV250?.id === draft.userVariant?.variantId
    ? morphologyVariantV250 : null;
  const coverage = useMemo(() => hunterCustomizationCoverageV249(), []);
  const inspectMask = (appearance: HunterAppearance = draft) => {
    if (!disabled) onInspectMask?.(appearance);
  };

  const setPieceColor = (zone: keyof PieceColorsV146, value: string | null) => setDraft(current => {
    if (zone !== "light" && zone !== "finish" && value) return applyHunterPigmentToPiece(current, pieceId, zone, value);
    const pieces = { ...(current.piecesV146 ?? {}) };
    const next = { ...(pieces[pieceId] ?? EMPTY), [zone]: value };
    if (!next.primary && !next.secondary && !next.accent && !next.light && !next.finish) delete pieces[pieceId];
    else pieces[pieceId] = next;
    return { ...current, presetId: "custom", piecesV146: pieces };
  });
  const setBaseLook = <Key extends HunterLookField,>(field: Key, value: HunterAppearance[Key]) =>
    setDraft(current => applyHunterLookChoice(current, field, value));
  const setCybernetic = <Key extends keyof HunterCyberneticsV180,>(slot: Key, value: HunterCyberneticsV180[Key]) =>
    setDraft(current => applyHunterLookChoice(current, "cyberneticsV180", { ...current.cyberneticsV180, [slot]: value }));
  const setArmorFamily = (styleId: HunterAppearance["armorStyleId"]) => setDraft(current => ({
    ...applyHunterLookChoice(current, "armorStyleId", styleId),
    // Choosing a full family returns chest/shoulder to that family's geometry.
    armorPlateStyles: undefined,
  }));
  const setArmorPlate = (slot: HunterArmorPlateSlot, style: string) => setDraft(current => ({
    ...current,
    presetId: "custom",
    armorPlateStyles: normalizeHunterArmorPlateStyles({ ...current.armorPlateStyles, [slot]: style }),
  }));
  const setLight = (id: HunterLightIdV146, value: string | null) => setDraft(current => {
    const lights = { ...(current.lightsV146 ?? {}) };
    if (value) lights[id] = value; else delete lights[id];
    return { ...current, presetId: "custom", lightsV146: lights };
  });
  const setMark = (id: HunterMarkIdV146, shown: boolean, color: string | null = null) => setDraft(current => {
    const marks = { ...(current.marksV146 ?? {}) };
    if (shown) marks[id] = { color }; else delete marks[id];
    return { ...current, presetId: "custom", marksV146: marks };
  });

  const commit = (apply: CustomizationApplyV146, confirmation: string) => {
    if (disabled) return;
    setMessage(onCommit(apply, confirmation) ? confirmation : "Changement non enregistré : la sauvegarde n'a pas confirmé l'écriture.");
  };
  const commitAppearance = () => commit(current => {
    const confirmedEarned = earnedForSave(current);
    return {
      ...current, appearance: normalizeHunterAppearanceV146({
        ...draft, marksV146: allowedMarksV146(draft.marksV146 ?? {}, confirmedEarned),
        piecesV146: allowedPiecesV148(draft.piecesV146 ?? {}, confirmedEarned).pieces,
        skinPatternIdV146: allowedSkinPatternV146(draft.skinPatternIdV146, confirmedEarned, current.appearance.skinPatternIdV146),
      }),
      customizationV146: { ...(current.customizationV146 ?? emptyCustomizationV146()), earned: confirmedEarned },
    };
  }, plateChanged ? "Plaques et apparence enregistrées dans la campagne." : "Apparence enregistrée dans la campagne.");
  const withCustomization = (change: (state: CustomizationV146) => CustomizationV146): CustomizationApplyV146 =>
    current => ({ ...current, customizationV146: change({ ...(current.customizationV146 ?? emptyCustomizationV146()),
      earned: earnedForSave(current) }) });

  const zoneInput = (zone: keyof PieceColorsV146, label: string) => {
    const fallback = zone === "primary" ? effectivePrimaryV146(draft, pieceId)
      : zone === "light" && pieceId === "gauntlet" ? draft.lightsV146?.display : null;
    const value = colors[zone] ?? fallback ?? "#808080";
    return <label key={zone} className={styles.zone}>
      <span>{label}</span>
      <input type="color" value={value} disabled={disabled}
        onChange={event => setPieceColor(zone, normalizeHexV146(event.target.value))} />
      <button type="button" className={styles.link} disabled={disabled || !colors[zone]}
        onClick={() => setPieceColor(zone, null)}>Par défaut</button>
    </label>;
  };

  return <section className={styles.forge} aria-label="Atelier de personnalisation par pièce" data-hunter-pieces-v146>
    <header className={styles.heading}>
      <h2>Atelier des pièces</h2>
      <p>Corps, pièces et équipements partagent le même brouillon. Essaie les choix puis enregistre la tenue ; motifs, matières et marques se gagnent en chasse.</p>
    </header>
    <div className={styles.tabs} role="tablist">
      {TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id}
        className={tab === id ? styles.active : undefined} onClick={() => {
          setTab(id);
          if (id === "pieces" && pieceId === "biomask") inspectMask();
        }}>{label}</button>)}
    </div>

    {tab === "anatomy" && <div className={styles.panel} data-hunter-anatomy-v178>
      <fieldset className={styles.group}>
        <legend>Corps, tête et références</legend>
        <p className={styles.note}>Choisissez l’un des six gabarits anatomiques ou un corps dans « Variantes modulaires ». Les profils associés à un corps produit chargent ses pièces. « Corpulences PHG » permet aussi de consulter les études équipées disponibles.</p>
        {draft.userVariant && <p className={styles.note} data-modular-controls-v250>
          La tête, le masque, la coiffure et les formes d’armure de ce corps utilisent les pièces de sa collection.
          {" "}<button type="button" className={styles.link} data-edit-modular-parts-v250 disabled={disabled}
            onClick={() => setTab("collection")}>Modifier les pièces de ce corps</button>
        </p>}
        <label className={styles.zone}><span>Gabarit anatomique</span>
          <select data-anatomy-morph disabled={disabled} value={draft.userVariant ? "__modular-current" : draft.bodyMorphId}
            onChange={event => setDraft(current => selectHunterBodyV178(current, event.target.value))}>
            {draft.userVariant && <option value="__modular-current" disabled>Corps modulaire actuel</option>}
            {HUNTER_BODY_OPTIONS_V178.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <p className={styles.note}>{draft.userVariant
          ? "Le corps modulaire garde son anatomie et ses pièces. Choisir un gabarit anatomique remplace ce corps."
          : HUNTER_BODY_OPTIONS_V178.find(item => item.id === draft.bodyMorphId)?.detail}</p>
        <label className={styles.zone}><span>Corpulence</span>
          <select data-anatomy-build disabled={disabled} value={draft.bodyBuildIdV180 ?? "balanced"}
            onChange={event => {
              const build = HUNTER_BODY_BUILD_OPTIONS_V180.find(item => item.id === event.target.value);
              if (build && hunterBuildAllowedV180(draft.bodyMorphId, build.id)) setBaseLook("bodyBuildIdV180", build.id);
            }}>
            {HUNTER_BODY_BUILD_OPTIONS_V180.filter(item => hunterBuildAllowedV180(draft.bodyMorphId, item.id))
              .map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className={styles.zone}><span>Archétype ou personnage de référence</span>
          <select data-anatomy-profile disabled={disabled} value={draft.morphologyProfileIdV185 ?? ""}
            onChange={event => {
              const profile = hunterMorphologyProfileV185(event.target.value);
              if (!event.target.value || profile) setBaseLook("morphologyProfileIdV185", profile?.id);
            }}>
            <option value="">Libre — garder le gabarit actuel</option>
            {HUNTER_MORPHOLOGY_PROFILES_V185.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        {morphologyProfile && <details className={styles.note} data-anatomy-profile-details>
          <summary>{HUNTER_MORPH_PROFILE_KIND_LABELS_V186[morphologyProfile.classType]} · détails de la référence</summary>
          <p>{morphologyProfile.notes}</p>
          {activeMorphologyVariantV250 ? <p data-active-morphology-body-v250>
            Corps modulaire chargé : <strong>{activeMorphologyVariantV250.name}</strong>. Les pièces sont séparées ;
            la fidélité artistique, les surfaces cachées et les autres angles restent à valider.
          </p> : <p>Gabarit source provisoire : {morphologyProfile.bodyMorphId}. Les pièces spécifiques et leurs vues articulées restent à compléter pour reproduire exactement cette référence.</p>}
          <ul>{morphologyProfile.sourceUrls.map((url, index) => <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">Source {index + 1}</a>
          </li>)}</ul>
        </details>}
        <ProducedBodyStudy appearance={draft} />
        <label className={styles.zone}><span>Visage / géométrie de tête</span>
          <select data-anatomy-head disabled={disabled || Boolean(draft.userVariant)} value={draft.headStyleId ?? "reference"}
            onChange={event => setDraft(current => selectHunterHeadV178(current, event.target.value))}>
            {HUNTER_HEAD_OPTIONS_V178.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <p className={styles.note}>{draft.userVariant
          ? "Le visage et le masque de ce corps se choisissent dans Variantes modulaires. Le retrait temporaire du masque reste disponible dans l’aperçu."
          : "Pour voir les mandibules sans masque, utilise « Visage découvert » ci-dessous puis le bouton « Retirer masque » de l’aperçu."}</p>
        <label className={styles.zone}><span>Biomask / visage découvert</span>
          <select data-anatomy-mask disabled={disabled || Boolean(draft.userVariant)} value={draft.biomaskId ?? ""}
            onChange={event => {
              const mask = MASK_OPTIONS.find(item => (item.id ?? "") === event.target.value);
              if (mask) setBaseLook("biomaskId", mask.id);
            }}>
            {MASK_OPTIONS.map(item => <option key={item.id ?? "no-mask"} value={item.id ?? ""}>{item.label}</option>)}
          </select>
        </label>
        {draft.biomaskId !== null && <p className={styles.note}>{MASK_OPTIONS.find(item => item.id === draft.biomaskId)?.detail ?? "Masque de référence existant"}</p>}
        <button type="button" className={styles.link} disabled={disabled}
          onClick={() => { setPieceId("biomask"); setTab("pieces"); inspectMask(); }}>Ajuster le biomask sur cette tête</button>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Peau et predlocks</legend>
        <label className={styles.zone}><span>Peau / pigmentation de base</span>
          <select data-anatomy-skin disabled={disabled || Boolean(draft.userVariant)} value={draft.skinId}
            onChange={event => {
              const tone = HUNTER_SKIN_TONES.find(item => item.id === event.target.value);
              if (tone) setBaseLook("skinId", tone.id);
            }}>
            {HUNTER_SKIN_TONES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className={styles.zone}><span>Géométrie des dreadlocks</span>
          <select data-anatomy-dreads disabled={disabled || Boolean(draft.userVariant)} value={draft.dreadStyleId}
            onChange={event => {
              const dread = DREAD_OPTIONS.find(item => item.id === event.target.value);
              if (dread) setBaseLook("dreadStyleId", dread.id);
            }}>
            {DREAD_OPTIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className={styles.zone}><span>Teinte des dreadlocks</span>
          <select data-anatomy-dread-tint disabled={disabled || Boolean(draft.userVariant)} value={draft.dreadTintId}
            onChange={event => {
              const color = DREAD_TINT_OPTIONS.find(item => item.id === event.target.value);
              if (color) setBaseLook("dreadTintId", color.id);
            }}>
            {DREAD_TINT_OPTIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <p className={styles.note}>{draft.userVariant
          ? "Les pigments natifs ne modifient pas ce corps. Ses couleurs et matières se règlent dans « Pièces ». Les motifs et marques natifs ne disposent pas encore de calques pour ces pièces."
          : "Les motifs supplémentaires, l’intensité et les couleurs locales se règlent dans les onglets « Motifs et marques » et « Pièces »."}</p>
        {draft.userVariant && <button type="button" className={styles.link} disabled={disabled}
          onClick={() => { setPieceId("skin"); setTab("pieces"); }}>Régler les couleurs par pièce</button>}
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Famille générale d&apos;armure</legend>
        <label className={styles.zone}><span>Armure</span>
          <select data-anatomy-armor disabled={disabled || Boolean(draft.userVariant)} value={draft.armorStyleId}
            onChange={event => {
              const armor = ARMOR_STYLE_OPTIONS.find(item => item.id === event.target.value);
              if (armor) setArmorFamily(armor.id);
            }}>
            {ARMOR_STYLE_OPTIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className={styles.zone}><span>Métal / finition de base</span>
          <select data-anatomy-armor-tint disabled={disabled || Boolean(draft.userVariant)} value={draft.armorTintId}
            onChange={event => {
              const color = ARMOR_TINT_OPTIONS.find(item => item.id === event.target.value);
              if (color) setBaseLook("armorTintId", color.id);
            }}>
            {ARMOR_TINT_OPTIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <p className={styles.note}>{draft.userVariant
          ? "Les plaques et vêtements de ce corps se remplacent dans « Variantes modulaires ». Leurs couleurs et matières restent réglables dans « Pièces »."
          : "La famille remplace les plaques de poitrine et d’épaule précédemment forcées. Dans « Pièces », les silhouettes de plastron et d’épaulette sont réglables séparément."}</p>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Ordinateur de poignet et wristblades</legend>
        <p className={styles.note}>Le gauntlet et ses modèles à débloquer restent gérés par l&apos;armurerie et les preuves de chasse V134. Dans « Pièces », tu peux personnaliser sa couleur, son affichage et les lames indépendamment.</p>
        {onOpenGauntletLocker && <button type="button" className={styles.link} disabled={disabled || dirty}
          onClick={onOpenGauntletLocker}>Ouvrir les modèles de gauntlets dans l&apos;armurerie</button>}
        {onOpenGauntletLocker && dirty && <p className={styles.note}>Enregistre ou annule d&apos;abord ton apparence en cours.</p>}
      </fieldset>
    </div>}

    {tab === "palettes" && <HunterColorLibrary appearance={draft} onChange={setDraft} disabled={disabled} />}
    {tab === "extensions" && <div className={styles.panel} data-anatomy-extensions-v249>
      <p className={styles.note}>Ces choix préparent les détails de ta tenue. Les variantes de visage, les prothèses et les pièces dorsales ci-dessous attendent encore leurs calques adaptés ; leur sélection conserve la configuration sans attribuer de bonus.</p>
      <fieldset className={styles.group} disabled={disabled}>
        <legend>Visage et parures</legend>
        <label className={styles.zone}><span>Mandibules et crocs</span>
          <select data-anatomy-mandibles value={draft.faceMandiblesIdV180 ?? "natural"}
            onChange={event => { const item = HUNTER_FACE_MANDIBLES_V180.find(option => option.id === event.target.value); if (item) setBaseLook("faceMandiblesIdV180", item.id); }}>
            {HUNTER_FACE_MANDIBLES_V180.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className={styles.zone}><span>Yeux et cicatrices</span>
          <select data-anatomy-eyes value={draft.faceEyesIdV180 ?? "natural"}
            onChange={event => { const item = HUNTER_FACE_EYES_V180.find(option => option.id === event.target.value); if (item) setBaseLook("faceEyesIdV180", item.id); }}>
            {HUNTER_FACE_EYES_V180.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className={styles.zone}><span>Parures des dreadlocks</span>
          <select data-anatomy-adornments value={draft.dreadAdornmentIdV180 ?? "none"}
            onChange={event => { const item = HUNTER_DREAD_ADORNMENTS_V180.find(option => option.id === event.target.value); if (item) setBaseLook("dreadAdornmentIdV180", item.id); }}>
            {HUNTER_DREAD_ADORNMENTS_V180.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
      </fieldset>
      <fieldset className={styles.group} disabled={disabled}>
        <legend>Dos et paquetage</legend>
        <label className={styles.zone}><span>Protection dorsale</span>
          <select data-anatomy-back-armor value={draft.backArmorIdV180 ?? "none"}
            onChange={event => { const item = HUNTER_BACK_ARMORS_V180.find(option => option.id === event.target.value); if (item) setBaseLook("backArmorIdV180", item.id); }}>
            {HUNTER_BACK_ARMORS_V180.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className={styles.zone}><span>Backpack et râtelier</span>
          <select data-anatomy-backpack value={draft.backpackIdV180 ?? "none"}
            onChange={event => { const item = HUNTER_BACKPACKS_V180.find(option => option.id === event.target.value); if (item) setBaseLook("backpackIdV180", item.id); }}>
            {HUNTER_BACKPACKS_V180.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <button type="button" className={styles.link} onClick={() => setTab("assemblies")}>Régler les compartiments et équipements composés</button>
      </fieldset>
      <fieldset className={styles.group} disabled={disabled}>
        <legend>Reconstruction cybernétique — six emplacements</legend>
        {([["leftArm", "Bras gauche"], ["rightArm", "Bras droit"], ["leftLeg", "Jambe gauche"], ["rightLeg", "Jambe droite"]] as const).map(([slot, label]) =>
          <label key={slot} className={styles.zone}><span>{label}</span>
            <select data-anatomy-cyber={slot} value={draft.cyberneticsV180?.[slot] ?? "none"}
              onChange={event => { const item = HUNTER_CYBER_LIMBS_V180.find(option => option.id === event.target.value); if (item) setCybernetic(slot, item.id); }}>
              {HUNTER_CYBER_LIMBS_V180.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>)}
        {([["leftEye", "Œil gauche"], ["rightEye", "Œil droit"]] as const).map(([slot, label]) =>
          <label key={slot} className={styles.zone}><span>{label}</span>
            <select data-anatomy-cyber={slot} value={draft.cyberneticsV180?.[slot] ?? "none"}
              onChange={event => { const item = HUNTER_CYBER_EYES_V180.find(option => option.id === event.target.value); if (item) setCybernetic(slot, item.id); }}>
              {HUNTER_CYBER_EYES_V180.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>)}
      </fieldset>
    </div>}

    {tab === "collection" && <div className={styles.panel} data-workshop-collection-v249>
      <UserHunterVariantEditor appearance={draft} loadout={save.loadout} gauntletVariantId={save.gauntletV134?.equippedId} disabled={disabled}
        badBlood={badBloodContentAllowedV1(save.justice?.declaration)}
        onChange={next => { if (!disabled) setDraft(next); }} />
    </div>}

    {tab === "assemblies" && <div className={styles.panel} data-workshop-assemblies-v249>
      <HunterAssembliesForgeV188 assemblies={draft.assembliesV188} disabled={disabled} progress={progressFromSaveV196(save)}
        onChange={next => setBaseLook("assembliesV188", next)} />
    </div>}

    {tab === "weapon-skins" && <div className={styles.panel} data-workshop-weapon-skins-v5>
      <HunterWeaponSkinControlsV5 appearance={draft} weaponIds={save.loadout.weaponIds} gearIds={save.loadout.gearIds}
        disabled={disabled} onSelect={(equipmentId, choice) => {
          if (disabled) return;
          setDraft(current => {
            const appearance = choice === "inherit" ? inheritHunterWeaponSkinV5(current, equipmentId)
              : selectHunterWeaponSkinV5(current, equipmentId, choice);
            return { ...appearance, chromaticsV113: {
              ...normalizeHunterChromaticsV113(appearance.chromaticsV113),
              maskOriginId: maskOriginForCustomizationV135(current),
            } };
          });
        }} />
      <p className={styles.note}>Essaie les habillages sur la tenue en cours, puis confirme ou annule avec les commandes de l’atelier.</p>
    </div>}

    {tab === "catalogue" && <div className={styles.panel} data-workshop-catalogue-v249>
      <HunterKneeGuardChoiceV259 appearance={draft} disabled={disabled}
        onChange={next => { if (!disabled) setDraft(next); }} />
      <details className={styles.group}>
        <summary>Couverture de toutes les catégories</summary>
        <p className={styles.note}>Les pièces modulaires, les modèles d’arsenal et les accessoires raccordés sont comptés séparément des modules natifs et des études fixes restantes. Plusieurs pièces ou modèles liés à une même référence comptent une seule fois ; leur adaptation reste à valider.</p>
        <div className={styles.coverageScroll}><table className={styles.coverageTable}>
          <caption>Références de la bible et disponibilité actuelle</caption>
          <thead><tr><th>Catégorie</th><th>Modules natifs</th><th>Références modulaires</th><th>Modèles d’arsenal</th><th>Accessoires raccordés</th><th>Teintes / matières</th><th>Études fixes restantes</th><th>À illustrer / relier</th></tr></thead>
          <tbody>{coverage.map(row => <tr key={row.slot} data-workshop-coverage-slot={row.slot}>
            <th scope="row">{OFFICIAL_SLOT_LABELS_V181[row.slot]}</th><td>{row.runtimeModuleCount}</td>
            <td data-workshop-modular-coverage-v250={row.slot}>{row.modularReferenceCount}</td>
            <td data-workshop-arsenal-coverage-v251={row.slot}>{row.arsenalReferenceCount}</td>
            <td data-workshop-accessory-coverage-v253={row.slot}>{row.accessoryReferenceCount}</td>
            <td>{row.tintStudyCount + row.materialStudyCount}</td><td>{row.producedStudyCount}</td><td>{row.missingArtCount}</td>
          </tr>)}</tbody>
        </table></div>
      </details>
      <HunterOfficialVariantArchiveV181 appearance={draft} disabled={disabled}
        onApply={(id, modelId) => { if (!disabled) setDraft(current => applyHunterOfficialVariantV181(current, id, modelId)); }}
        onRemove={id => { if (!disabled) setDraft(current => feralBackpackReferenceV253(id)
          ? clearFeralBackpackV253(current) : feralMedicompReferenceV258(id) ? clearFeralMedicompV258(current)
          : hunterOfficialEquipmentV258(id) ? clearHunterOfficialEquipmentV258(current, id) : current); }} />
    </div>}

    {tab === "pieces" && <div className={styles.panel}>
      <ul className={styles.pieceList}>
        {HUNTER_PIECES_V146.map(item => <li key={item.id}>
          <button type="button" aria-pressed={item.id === pieceId} onClick={() => {
            setPieceId(item.id);
            if (item.id === "biomask") inspectMask();
          }}
            className={item.id === pieceId ? styles.active : undefined}>
            <span className={styles.swatch} style={{ background: draft.piecesV146?.[item.id]?.primary ?? effectivePrimaryV146(draft, item.id) ?? "transparent" }} />
            {item.label}
          </button>
        </li>)}
      </ul>
      <fieldset className={styles.editor} disabled={disabled || (Boolean(draft.userVariant) && NATIVE_ONLY_PIECES_V250.has(pieceId))}
        style={{ border: 0, minWidth: 0, margin: 0 }}>
        <h3>{piece.label}</h3>
        {pieceId === "biomask" && onInspectMask && <button type="button" data-biomask-inspect-fit
          onClick={() => inspectMask()}>Examiner le raccord sans armure</button>}
        {pieceId === "knee" && <HunterKneeGuardChoiceV259 appearance={draft} disabled={disabled}
          onChange={next => { if (!disabled) setDraft(next); }} />}
        {pieceId === "biomask" && <BiomaskFitEditorV1 appearance={draft} disabled={disabled}
          onChange={next => { if (!disabled) { setDraft(next); inspectMask(next); } }} />}
        {draft.userVariant && NATIVE_ONLY_PIECES_V250.has(pieceId) && <p className={styles.note}>
          Ce réglage utilise les calques des gabarits natifs. Cette pièce du corps modulaire n’a pas encore de calque indépendant ; ses couleurs se modifient avec la peau ou les dreadlocks.
        </p>}
        {plateSlot && <label className={styles.zone}>
          <span>Silhouette</span>
          <select data-armor-plate={plateSlot} disabled={disabled || Boolean(draft.userVariant)} value={draft.armorPlateStyles?.[plateSlot] ?? ""}
            onChange={event => setArmorPlate(plateSlot, event.target.value)}>
            <option value="">
              Famille d’armure ({HUNTER_ARMOR_PLATE_OPTIONS[plateSlot].find(
                option => option.id === HUNTER_ARMOR_MODULES[draft.armorStyleId][plateSlot],
              )?.label})
            </option>
            {HUNTER_ARMOR_PLATE_OPTIONS[plateSlot].map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select><span />
        </label>}
        {draft.userVariant && plateSlot && <p className={styles.note}>La forme de cette pièce se choisit dans « Variantes modulaires ». Les couleurs et finitions ci-dessous s’appliquent aux pièces présentes.</p>}
        {save.loadout.armorId === "scout" && (pieceId === "thigh" || pieceId === "knee" && !draft.kneeGuardsV259 || pieceId === "shin" || pieceId === "bracer") &&
          <p className={styles.note}>Cette pièce sera visible avec une armure équipée qui la porte.</p>}
        {selectedKneeSourcesV259 && <p className={styles.note}>
          {kneePigmentsUnavailableV259 ? "Les genouillères portées conservent leurs couleurs d’origine. Retire leur remplacement pour retrouver les réglages des pièces précédentes."
            : "Les réglages ci-dessous colorent uniquement les genouillères précédentes encore portées."}
        </p>}
        <fieldset disabled={disabled || kneePigmentsUnavailableV259} data-knee-pigments-v259={pieceId === "knee" ? "true" : undefined}
          className={styles.editor} aria-label="Couleurs et finition de la pièce" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {ZONES.map(zone => piece.zones[zone] ? zoneInput(zone, `${ZONE_LABELS[zone]} : ${piece.zones[zone]}`) : null)}
        {piece.light && zoneInput("light", `Lumière : ${piece.light}`)}
        {pieceId !== "skin-pattern" && <label className={styles.zone}><span>Finition</span>
          <select disabled={disabled} value={colors.finish ?? ""} onChange={event => setDraft(current => {
            const pieces = { ...(current.piecesV146 ?? {}) };
            const next: PieceColorsV146 = { ...(pieces[pieceId] ?? EMPTY) };
            if (event.target.value) next.finish = event.target.value as PieceFinishIdV148; else delete next.finish;
            if (!next.primary && !next.secondary && !next.accent && !next.light && !next.finish) delete pieces[pieceId];
            else pieces[pieceId] = next;
            return { ...current, presetId: "custom", piecesV146: pieces };
          })}>
            <option value="">Standard</option>
            {PIECE_FINISH_IDS_V148.map(id => {
              const finish = PIECE_FINISHES_V148[id];
              const locked = !!finish.unlock && !earned.includes(finish.unlock);
              return <option key={id} value={id} disabled={locked}>{finish.label}{locked ? " (à gagner)" : ""}</option>;
            })}
          </select><span /></label>}
        {piece.channel && <div className={styles.presets} aria-label="Teintes du clan">
          {CHROMATIC_PALETTE_PRESETS_V115.filter(item => item.channel === piece.channel).map(item =>
            <button key={item.hex} type="button" title={item.label} disabled={disabled}
              style={{ background: item.hex }} onClick={() => setPieceColor("primary", item.hex)}>
              <span className={styles.visuallyHidden}>{item.label}</span></button>)}
        </div>}
        <label className={styles.zone}><span>Zone du pigment choisi</span>
          <select value={piece.zones[paletteZone] ? paletteZone : "primary"} disabled={disabled}
            onChange={event => setPaletteZone(event.target.value as PieceZoneV146)}>
            {ZONES.filter(zone => piece.zones[zone]).map(zone => <option key={zone} value={zone}>{ZONE_LABELS[zone]}</option>)}
          </select><span />
        </label>
        <HunterPigmentPicker label="Choisir dans toutes les palettes Yautja" disabled={disabled || kneePigmentsUnavailableV259}
          initialChannel={piece.channel ?? "armor"} currentHex={colors[piece.zones[paletteZone] ? paletteZone : "primary"]}
          onPick={hex => setDraft(current => applyHunterPigmentToPiece(current, pieceId,
            piece.zones[paletteZone] ? paletteZone : "primary", hex))}
          onPickColors={pigments => setDraft(current => applyHunterPigmentsToPiece(current, pieceId, pigments))} />
        {!selectedKneeSourcesV259 && <p className={styles.note}>{pieceId === "skin-pattern"
          ? "Ces deux teintes colorent le motif choisi dans « Peau ». Choisis « Aucun » pour retrouver le dessin de peau d’origine."
          : draft.userVariant
          ? "Les couleurs et finitions s’appliquent aux modules présents. Les zones suivent les ombres et reflets du dessin ; leur séparation artistique reste à valider. Les pigments des armes se règlent depuis leur famille d’équipement."
          : pieceId === "gauntlet"
          ? "L’aperçu et le brassard porté reprennent le boîtier, le couvercle, les rivets et les éléments lumineux de ce modèle. Sans teinte de lumière locale, le brassard reprend la couleur d’écran réglée dans Lumières."
          : piece.light
          ? "Les trois zones s'affichent sur la pièce. Zones provisoires : elles suivent les ombres et les reflets de la planche actuelle, en attendant les cartes de zones dessinées. La couleur de lumière s'affichera avec ces planches."
          : "Les trois zones s'affichent sur la pièce. Zones provisoires : elles suivent les ombres et les reflets de la planche actuelle, en attendant les cartes de zones dessinées."}</p>}
        </fieldset>
      </fieldset>
    </div>}

    {tab === "lights" && <div className={styles.panel}>
      <fieldset className={styles.group}>
        <legend>Laser du biomasque</legend>
        <p>{draft.userVariant
          ? "En visant au Plasmacaster, les trois points et le réticule reprennent cette couleur. Le masque modulaire conserve ses détails lumineux dessinés."
          : "Cherche les trois témoins sur le biomasque porté. En visant au Plasmacaster, les trois points et le réticule reprennent cette couleur."}</p>
        <div className={styles.presets} role="group" aria-label="Spectres du laser">
          {HUNTER_LASER_SPECTRA.map(spectrum => <button key={spectrum.id} type="button"
            title={spectrum.label} aria-label={spectrum.label} data-hunter-laser-preset={spectrum.id}
            aria-pressed={!laserCustom && laserSpectrum.id === spectrum.id} disabled={disabled}
            style={{ background: spectrum.swatch }}
            onClick={() => setDraft(current => setHunterLaserAppearance(current, spectrum.id, null))} />)}
        </div>
        <label className={styles.zone}>
          <span>Couleur personnalisée du laser</span>
          <input type="color" data-hunter-laser-color value={hunterLaserHex(draft)} disabled={disabled}
            onChange={event => setDraft(current => setHunterLaserAppearance(current, hunterLaserSpectrum(current).id, event.target.value))} />
          <button type="button" className={styles.link} data-hunter-laser-reset disabled={disabled || !laserCustom}
            onClick={() => setDraft(current => setHunterLaserAppearance(current, hunterLaserSpectrum(current).id, null))}>
            Reprendre le spectre
          </button>
        </label>
        <HunterPigmentPicker label="Choisir le laser dans les palettes Yautja" disabled={disabled}
          currentHex={hunterLaserHex(draft)} onPick={hex => setDraft(current =>
            setHunterLaserAppearance(current, hunterLaserSpectrum(current).id, hex))} />
        <p className={styles.note} aria-live="polite" data-hunter-laser-selection>
          {laserCustom ? `Teinte personnalisée ${laserCustom}` : laserSpectrum.label}
        </p>
      </fieldset>
      {HUNTER_LIGHT_IDS_V146.filter(id => id !== "laser").map(id => <div key={id}><label className={styles.zone}>
        <span>{HUNTER_LIGHT_LABELS_V146[id]}</span>
        <input type="color" value={draft.lightsV146?.[id] ?? "#ff302a"} disabled={disabled || (Boolean(draft.userVariant) && (id === "eyes" || id === "lenses"))}
          onChange={event => setLight(id, normalizeHexV146(event.target.value))} />
        <button type="button" className={styles.link} disabled={disabled || !draft.lightsV146?.[id] || (Boolean(draft.userVariant) && (id === "eyes" || id === "lenses"))}
          onClick={() => setLight(id, null)}>Par défaut</button>
      </label><HunterPigmentPicker label={`Nuancier · ${HUNTER_LIGHT_LABELS_V146[id]}`} disabled={disabled}
        currentHex={draft.lightsV146?.[id]} onPick={hex => setLight(id, hex)} /></div>)}
      <fieldset className={styles.group}>
        <legend>Lentilles et camouflage</legend>
        <label>Profil de camouflage
          <select data-cloak-profile-v267 disabled={disabled}
            value={normalizeYautjaEffectsPreferences(draft.effectsV267).cloakProfile}
            onChange={event => setDraft(current => ({...current,presetId:"custom",effectsV267:normalizeYautjaEffectsPreferences({...current.effectsV267,cloakProfile:event.target.value})}))}>
            <option value="auto">Selon le biomask</option>
            {Object.entries(YAUTJA_CLOAK_PROFILES_V267).map(([id,profile])=><option key={id} value={id}>{profile.label}</option>)}
          </select>
        </label>
        <label><input type="checkbox" disabled={disabled} checked={normalizeYautjaEffectsPreferences(draft.effectsV267).automaticEyeFlash}
          onChange={event=>setDraft(current=>({...current,presetId:"custom",effectsV267:normalizeYautjaEffectsPreferences({...current.effectsV267,automaticEyeFlash:event.target.checked})}))}/>
          Flashes des lentilles à l’activation, au scan et à la visée</label>
        <label>Intensité des lentilles
          <input type="range" min="0" max="1" step=".05" disabled={disabled} value={normalizeYautjaEffectsPreferences(draft.effectsV267).eyeFlashIntensity}
            onChange={event=>setDraft(current=>({...current,presetId:"custom",effectsV267:normalizeYautjaEffectsPreferences({...current.effectsV267,eyeFlashIntensity:Number(event.target.value)})}))}/>
        </label>
        <p className={styles.note}>Le flash manuel reste disponible en chasse. Feral conserve son masque osseux ouvert. Ces réglages suivent la tenue enregistrée.</p>
      </fieldset>
      <p className={styles.note}>{draft.userVariant
        ? "Les yeux et verres de ce corps n’ont pas de calque lumineux indépendant. Les couleurs d’écran et d’hologramme concernent les interfaces ; le brassard illustré se colore dans « Pièces ». Le sang reste vert."
        : "L’écran du brassard reprend aussi sa teinte en jeu et dans l’aperçu. Le sang reste vert."}</p>
    </div>}

    {tab === "body" && <div className={styles.panel}>
      {draft.userVariant && <p className={styles.note} data-modular-native-overlays-v250>
        Le motif choisi se superpose à la peau de chaque segment, sous les équipements, et suit ses mouvements.
        « Aucun » conserve les motifs de l’image d’origine. Les marques gagnées ci-dessous restent réservées aux gabarits natifs.
      </p>}
      <fieldset className={styles.group} disabled={disabled} data-user-skin-pattern-v251={draft.userVariant ? "supported" : undefined}>
        <legend>Motif de peau</legend>
        <label><input type="radio" name="pattern-v146" checked={!draft.skinPatternIdV146}
          onChange={() => setDraft(current => ({ ...current, skinPatternIdV146: null }))} /> Aucun</label>
        {SKIN_PATTERN_IDS_V146.map(id => {
          const unlocked = earned.includes("pattern:" + id);
          return <label key={id} data-locked={!unlocked}>
            <input type="radio" name="pattern-v146" disabled={disabled || !unlocked}
              checked={draft.skinPatternIdV146 === id}
              onChange={() => setDraft(current => ({ ...current, presetId: "custom", skinPatternIdV146: id }))} />
            {PATTERN_LABELS[id]}{unlocked ? "" : " (à gagner)"}
          </label>;
        })}
      </fieldset>
      <fieldset className={styles.group} disabled={disabled || Boolean(draft.userVariant)}>
        <legend>Marques gagnées</legend>
        {HUNTER_MARKS_V146.map(mark => {
          const unlocked = earned.includes("mark:" + mark.id);
          const shown = !!draft.marksV146?.[mark.id];
          return <div key={mark.id} className={styles.mark} data-locked={!unlocked}>
            <label><input type="checkbox" checked={shown} disabled={disabled || !unlocked}
              onChange={event => setMark(mark.id, event.target.checked, draft.marksV146?.[mark.id]?.color ?? null)} />
              {mark.label}</label>
            {unlocked
              ? <input type="color" aria-label={`Couleur : ${mark.label}`} disabled={disabled || !shown}
                value={draft.marksV146?.[mark.id]?.color ?? mark.defaultColor}
                onChange={event => setMark(mark.id, true, normalizeHexV146(event.target.value))} />
              : <small>{mark.how}</small>}
          </div>;
        })}
      </fieldset>
    </div>}


    {tab === "phg" && <div className={styles.panel} data-phg-reference-v177>
      <fieldset className={styles.group}>
        <legend>Corpulence : catalogue de références Hunting Grounds</legend>
        <p className={styles.note}>Choisissez le personnage à étudier. L&apos;aperçu du chasseur conserve le gabarit jouable existant ; les études équipées disponibles sont affichées séparément. Ces vues fixes ne remplacent pas le corps animé et leur fidélité 1:1 reste à vérifier. Ce choix conserve vos statistiques de combat et votre classe de chasse.</p>
        <label className={styles.zone}>
          <span>Classe ou personnage de référence</span>
          <select data-phg-body-reference disabled={disabled} value={draft.phgBodyReferenceIdV177 ?? ""}
            onChange={event => setDraft(current => applyPhgBodyReferenceV177(current, event.target.value))}>
            <option value="">Libre — conserver le corps actuel</option>
            {PHG_BODY_REFERENCES_V177.map(item => <option key={item.id} value={item.id}>
              {item.label} — gabarit {item.closestRuntimeMorph}
            </option>)}
          </select>
        </label>
        {draft.phgBodyReferenceIdV177 && <p className={styles.note} data-phg-approximation>
          {phgBodyReferenceV177(draft.phgBodyReferenceIdV177)?.productionNote}
          {" · Statut : silhouette provisoire issue du moteur existant, art à vérifier."}
        </p>}
      </fieldset>
      <fieldset className={styles.group} data-phg-v181-candidate>
        <legend>Berserker féminin — étude graphique V181 (non validée)</legend>
        <p className={styles.note}>Un aperçu indépendant haute définition a été produit. Il ne remplace pas la Huntress actuellement affichée par le rig et ne prouve pas une correspondance visuelle 1:1 avec la classe PHG. La vue de dos, les pièces articulées et les animations sont encore manquantes.</p>
        <figure className={styles.draftFigure}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Preserve the original draft PNG in standalone native reference viewers. */}
          <img src="/game/assets/v181/draft/berserker-f-3q-unmasked.png"
            width={256} height={384} loading="lazy"
            alt="Concept Berserker féminin en trois quarts, sans masque, non certifié PHG 1:1" />
          <figcaption>Concept isolé V181 · trois quarts · non sélectionnable · sprite draft</figcaption>
        </figure>
        <p className={styles.note}><a href="https://drive.google.com/file/d/1Qn3ylzDkb6pf5liW_vFZay5AYwDjMgSN/view?usp=drivesdk"
          target="_blank" rel="noopener noreferrer">Consulter les 15 PNG du lot V181</a> — haute définition et études détachées, réservées à la production artistique.</p>
      </fieldset>
      <fieldset className={styles.group} data-phg-v182-shock-gauntlet-candidate>
        <legend>Jotun — Shock Gauntlet V182 (concept non validé)</legend>
        <p className={styles.note}>Le dessin individuel est une proposition artistique produite pour cette bible, et non une capture extraite de Hunting Grounds. La coque, les manivelles et le cône émetteur devront être reconstruits en pièces animables après comparaison aux vues officielles. Aucun changement d&apos;arme ou de gameplay n&apos;est appliqué ici.</p>
        <figure className={styles.draftFigure}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Preserve the original draft PNG in standalone native reference viewers. */}
          <img src="/game/assets/v182/draft/jotun-shock-gauntlet-3q.png"
            width={384} height={256} loading="lazy"
            alt="Étude Jotun Shock Gauntlet en trois quarts ; carcasse avec deux leviers et émetteur rouge, non certifiée 1:1" />
          <figcaption>V182 · étude d&apos;arme seule · non équipable · non certifiée PHG 1:1</figcaption>
        </figure>
        <p className={styles.note}><a href="https://drive.google.com/file/d/1TERQNhhIvuJfabIj5ug3CJvf9fDxA67U/view?usp=drivesdk"
          target="_blank" rel="noopener noreferrer">Voir les 10 PNG V182 sur Drive</a> — une illustration source, des découpes de travail et des masques d&apos;émission, pas dix armes finies.</p>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Couverture des autres personnalisations</legend>
        <p className={styles.note}>Les couleurs et certaines pièces fonctionnent déjà dans l&apos;onglet Pièces. Les variantes listées ci-dessous restent des travaux graphiques ou des systèmes à créer. « Extension du jeu » désigne une séparation plus fine que les menus PHG officiels.</p>
        <ul data-phg-gap-list>
          {PHG_COSMETIC_GAPS_V177.map(item => <li key={item.id} data-gap-status={item.status}>
            <strong>{item.label}</strong> — {item.status === "existing-partial" ? "Partiel" : "À produire"}
            {" · "}{item.missing}
            {" ("}{item.origin === "project-expansion" ? "extension du jeu" : "catégorie PHG"}{")"}
          </li>)}
        </ul>
      </fieldset>
      <fieldset className={styles.group} data-phg-named-references-v178>
        <legend>Pièces officielles PHG à documenter</legend>
        <p className={styles.note}>Ces noms sont attestés dans les patches ou fiches PHG. Leurs nouveaux sprites et matériaux ne sont pas intégrés 1:1. « Nova » sur une armure est différent de « Nova » sur un masque ; « Mottle/Dread » est un motif de peau.</p>
        <label className={styles.zone}><span>Type de pièce</span>
          <select data-phg-reference-filter value={phgRefFilter}
            onChange={event => setPhgRefFilter(event.target.value as "all" | PhgNamedCosmeticV177["category"])}>
            <option value="all">Toutes les catégories</option>
            {PHG_REFERENCE_CATEGORIES.map(([id,label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <ul data-phg-reference-list>
          {PHG_NAMED_REFERENCES_V177.filter(item => phgRefFilter === "all" || item.category === phgRefFilter)
            .map(item => <li key={item.id}>
              <strong>{item.label}</strong> — {PHG_REFERENCE_CATEGORIES.find(([id]) => id === item.category)?.[1] ?? item.category}
              {" · étude à produire · "}<a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Source PHG</a>
            </li>)}
        </ul>
      </fieldset>
    </div>}

    {tab === "outfits" && <div className={styles.panel}>
      <label className={styles.zone}><span>Nom de la tenue</span>
        <input type="text" maxLength={40} value={outfitName} onChange={event => setOutfitName(event.target.value)} /></label>
      <ol className={styles.slots}>
        {Array.from({ length: OUTFIT_SLOTS_V146 }, (_, slot) => {
          const outfit = customization.outfits[slot];
          return <li key={slot}>
            <strong>{outfit ? outfit.name : `Emplacement ${slot + 1} (vide)`}</strong>
            <button type="button" disabled={disabled} onClick={() => commit(
              withCustomization(state => {
                const saved = state.outfits[slot];
                const previous = normalizeHunterAppearanceV146(saved?.appearance).skinPatternIdV146;
                const skinPatternIdV146 = allowedSkinPatternV146(draft.skinPatternIdV146, state.earned, previous);
                return saveOutfitV146(state, slot, outfitName || saved?.name || "", normalizeHunterAppearanceV146({ ...draft, skinPatternIdV146 }));
              }),
              "Tenue enregistrée.")}>Enregistrer ici</button>
            {outfit && <button type="button" disabled={disabled}
              onClick={() => setDraft(current => preserveBiomaskFitsV1(current,
                normalizeHunterAppearanceV146(outfit.appearance)))}>Essayer</button>}
            {outfit && <button type="button" disabled={disabled} onClick={() => commit(
              withCustomization(state => deleteOutfitV146(state, slot)), "Tenue supprimée.")}>Supprimer</button>}
          </li>;
        })}
      </ol>
      <fieldset className={styles.group}>
        <legend>Tenue par mode</legend>
        {CUSTOMIZATION_MODES_V146.map(mode => <label key={mode} className={styles.zone}>
          <span>{MODE_LABELS[mode]}</span>
          <select disabled={disabled} value={customization.modeOutfits[mode] ?? ""}
            onChange={event => commit(withCustomization(state => assignModeOutfitV146(state, mode,
              event.target.value === "" ? null : Number(event.target.value))), "Tenue du mode enregistrée.")}>
            <option value="">Apparence actuelle</option>
            {customization.outfits.map((outfit, slot) => outfit &&
              <option key={slot} value={slot}>{outfit.name}</option>)}
          </select>
        </label>)}
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Code de partage</legend>
        <textarea readOnly rows={3} value={encodeOutfitShareCodeV146(normalizeHunterAppearanceV146(draft))} />
        <textarea rows={3} placeholder="Coller un code YLC1..." value={shareInput}
          onChange={event => setShareInput(event.target.value)} />
        <button type="button" disabled={disabled || !shareInput.trim()} onClick={() => {
          const decoded = decodeOutfitShareCodeV146(shareInput, raw =>
            normalizeHunterAppearanceV146(raw), earned);
          if (!decoded.ok) { setMessage(decoded.reason === "version" ? "Code d'une version plus récente." : "Code illisible."); return; }
          setDraft(current => preserveBiomaskFitsV1(current, normalizeHunterAppearanceV146(decoded.appearance)));
          setMessage(decoded.replaced.length
            ? `Tenue chargée. Éléments indisponibles remplacés ou retirés : ${decoded.replaced.join(", ")}.`
            : "Tenue chargée dans l'aperçu. Confirme pour l'enregistrer.");
        }}>Charger le code</button>
      </fieldset>
    </div>}

    {tab === "clan" && <ClanPaletteEditor customization={customization} disabled={disabled}
      onSave={palette => commit(withCustomization(state => ({ ...state, clanPalette: palette })), "Couleurs du clan enregistrées.")} />}

    {tab === "forge" && <div className={styles.panel}>
      <p data-forge-repair-stock={repairStock}>{repairStock} unité(s) de matière disponibles dans l&apos;archive des prélèvements.</p>
      {Object.keys(customization.heavyWear).length === 0
        ? <p>Aucune pièce fissurée. Les éraflures de mission disparaissent au retour au navire.</p>
        : <>
          {repairStock > 0 && <label className={styles.repairSources}>
            Matière à employer
            <select data-forge-repair-material value={repairMaterial} disabled={disabled} onChange={event => setRepairMaterial(event.target.value)}>
              <option value="">Sélection automatique dans la réserve</option>
              {selectedMaterialMissing && <option value={repairMaterial} disabled>Lot épuisé</option>}
              {repairArchive.map(entry => <option key={forgeMaterialKeyV146(entry)} value={forgeMaterialKeyV146(entry)}>
                {forgeMaterialLabelV146(entry)}
              </option>)}
            </select>
          </label>}
          <ul className={styles.slots}>
            {(Object.entries(customization.heavyWear) as [HunterPieceIdV146, number][]).map(([id, level]) => {
              const cost = repairCostV146(customization, id);
              const payment = planForgeRepairMaterialsV146(repairArchive, cost, repairMaterial || null);
              return <li key={id}>
                <strong>{HUNTER_PIECES_V146.find(p => p.id === id)?.label} : usure {level}/3</strong>
                <button type="button" data-forge-repair-piece={id} disabled={disabled || !payment}
                  onClick={() => payment && commit(current => applyHunterForgeRepairV146(current, id, level, payment.quote), "Pièce réparée à la forge.")}>
                  Réparer ({cost} matériaux)
                </button>
                <small className={styles.note} data-forge-repair-quote={id}>
                  {payment ? payment.quote.units.map(entry => entry.consumed + " × " + entry.label).join(" · ")
                    : repairMaterial ? "Lot trop petit ou épuisé. Choisis une autre matière." : "Matières insuffisantes pour cette pièce."}
                </small>
              </li>;
            })}
          </ul>
        </>}
      {allowEquipmentUpgrades && <>
        <ArmorForgeMaterialsV146 save={save} disabled={disabled} onCommit={commit} />
        <WeaponForgeMaterialsV146 save={save} disabled={disabled} huntBlocksUpgrade={!onToolUpgrade}
          onUpgrade={(apply, confirmation) => {
            setMessage(onToolUpgrade?.(apply, confirmation) ? confirmation
              : "Amélioration d’arme non enregistrée. Vérifie la réserve et la chasse en cours.");
          }} />
      </>}
      <FieldToolServicePanelV1 inventory={save.inventory} atForge={atFieldToolForge} post={fieldToolPost}
        disabled={disabled||!onToolUpgrade} onAction={(action,request)=>{
          const message=action==="tool-service-receive"?"Flaying Tool remis et renfort installé.":
            action==="tool-service-take-charge"?"Commande reprise ici ; origine non consignée.":
            action==="tool-service-pause"?"Travail de forge suspendu.":action==="tool-service-resume"?"Travail repris sans frais.":"Geste de forge enregistré.";
          setMessage(onToolUpgrade?.(current=>{
            const post=resolveFieldToolPost?.(current);
            const result=actFieldToolServiceV1(current,action,request,{atForge:atFieldToolForge,
              ...(resolveFieldToolPost?{post:post??null}:{})});
            return result.ok?result.save:null;
          },message)?message:"Geste non confirmé. Relis la commande au poste avant de poursuivre.");
        }} />
      {onToolUpgrade && <FieldToolForgeV112 save={save} disabled={disabled} atForge={atFieldToolForge} resolveFieldToolPost={resolveFieldToolPost} onUpgrade={(apply, confirmation) => {
        setMessage(onToolUpgrade(apply, confirmation) ? confirmation : "Renfort non enregistré. Vérifie la réserve et la chasse en cours.");
      }} />}
      <p className={styles.note}>Prépare puis archive les prises de chasse pour remplir la réserve de la forge.
        Pour une recette, la répartition automatique puise dans les lots les plus fournis de la matière demandée.</p>
    </div>}

    <footer className={styles.footer}>
      <button type="button" className="alien-button" disabled={disabled || !dirty} onClick={commitAppearance}>{plateChanged ? "Confirmer les plaques et les couleurs" : "Confirmer les couleurs"}</button>
      <button type="button" className="ghost-button" disabled={disabled || !dirty}
        onClick={() => setDraft(normalizeHunterAppearanceV146(save.appearance))}>Annuler</button>
      <p role="status" aria-live="polite">{message}</p>
    </footer>
  </section>;
}

type ArchiveMaterialV146 = ReturnType<typeof harvestInventoryForV112>["archive"][number];

function forgeMaterialSpeciesV146(entry: ArchiveMaterialV146): string {
  return ecologyV8EnemyForId(entry.speciesId)?.name ?? entry.speciesId;
}

function forgeMaterialLabelV146(entry: ArchiveMaterialV146): string {
  const missing=entry.anatomyV282?.excludedPartIds;
  const anatomy=missing?.length?` · parties absentes : ${anatomyMissingPartsLabelV282(missing)}`
    :missing?' · pièce complète':'';
  return `${entry.label} · ${forgeMaterialSpeciesV146(entry)} · ${entry.count} · qualité ${Math.round(entry.qualityTotal / entry.count)}${anatomy}`;
}

function ForgeCombinedLotsOptionV146({ lots, cost }: { lots: readonly ArchiveMaterialV146[]; cost: number }) {
  const available = lots.reduce((total, lot) => total + lot.count, 0);
  return <option value={FORGE_COMBINED_LOTS_V146} disabled={available < cost}>
    Répartition automatique · {available} en réserve
  </option>;
}

function forgeMaterialDebitV146(quote: { units: ForgeRepairQuoteV146["units"] }, combined: boolean): string {
  return quote.units.map(entry =>
    `${entry.consumed} × ${entry.label}${combined ? ` (${forgeMaterialSpeciesV146(entry)})` : ""}`+
      (entry.anatomyV282?.excludedPartIds.length?` · parties absentes : ${anatomyMissingPartsLabelV282(entry.anatomyV282.excludedPartIds)}`:''),
  ).join(" · ");
}

function ArmorForgeMaterialsV146({ save, disabled, onCommit }: {
  save: SaveGame;
  disabled: boolean;
  onCommit: (apply: CustomizationApplyV146, confirmation: string) => void;
}) {
  const [bone, setBone] = useState("");
  const [hide, setHide] = useState("");
  const recipe = forgeArmorRecipeV146(save);
  const armorId = save.loadout.armorId;
  const level = save.inventory.armorUpgrades[armorId] ?? 0;
  const name = ARMOR_BY_ID[armorId].name;
  if (!recipe) return <p data-forge-armor-level={level}>{name} · niveau {level}/2.</p>;

  const archive = harvestInventoryForV112(save.inventory).archive;
  const payment = planForgeArmorMaterialsV146(save, { bone, hide });
  const from = effectiveArmorStats(armorId, recipe.currentLevel);
  const to = effectiveArmorStats(armorId, recipe.nextLevel);
  const sources = [
    { partId: "bone", label: "Os", amount: recipe.requirements.bone, value: bone, change: setBone },
    { partId: "hide", label: "Cuir", amount: recipe.requirements.hide, value: hide, change: setHide },
  ] as const;

  return <fieldset className={styles.group} data-forge-armor-level={level}>
    <legend>Améliorer l’armure équipée</legend>
    <strong>{name} · niveau {level} → {recipe.nextLevel}</strong>
    <p className={styles.note} data-forge-armor-stats>
      PV {Math.round(from.maxHealth)} → {Math.round(to.maxHealth)} · Énergie {Math.round(from.maxEnergy)} → {Math.round(to.maxEnergy)} · Capacité {from.carryingCapacity} → {to.carryingCapacity}
    </p>
    {sources.map(source => {
      const options = archive.filter(entry => entry.partId === source.partId);
      return <label key={source.partId} className={styles.repairSources}>
        {source.label} · {source.amount} unité(s)
        <select data-forge-armor-material={source.partId} value={source.value} disabled={disabled || !options.length}
          onChange={event => source.change(event.target.value)}>
          <option value="">Choisir les lots</option>
          <ForgeCombinedLotsOptionV146 lots={options} cost={source.amount} />
          {source.value && source.value !== FORGE_COMBINED_LOTS_V146 &&
            !options.some(entry => forgeMaterialKeyV146(entry) === source.value) &&
            <option value={source.value} disabled>Lot épuisé</option>}
          {options.map(entry => <option key={forgeMaterialKeyV146(entry)} value={forgeMaterialKeyV146(entry)}
            disabled={entry.count < source.amount}>
            {forgeMaterialLabelV146(entry)}
          </option>)}
        </select>
      </label>;
    })}
    <small className={styles.note} aria-live="polite" data-forge-armor-quote>
      {payment ? forgeMaterialDebitV146(payment.quote, bone === FORGE_COMBINED_LOTS_V146 || hide === FORGE_COMBINED_LOTS_V146)
        : "Choisis la répartition ou un lot suffisant pour chaque matière."}
    </small>
    <button type="button" data-forge-armor-apply disabled={disabled || !payment}
      onClick={() => payment && onCommit(current => applyHunterForgeArmorUpgradeV146(current, payment.quote),
        `${name} améliorée au niveau ${recipe.nextLevel}.`)}>
      Forger le niveau {recipe.nextLevel}
    </button>
  </fieldset>;
}


function WeaponForgeMaterialsV146({ save, disabled, huntBlocksUpgrade, onUpgrade }: {
  save: SaveGame;
  disabled: boolean;
  huntBlocksUpgrade: boolean;
  onUpgrade: (apply: CustomizationApplyV146, confirmation: string) => void;
}) {
  const [selection, setSelection] = useState<ForgeWeaponIdV146 | "">("");
  const [bone, setBone] = useState("");
  const [tissue, setTissue] = useState("");
  const weapons = equippedForgeWeaponsV146(save);
  const weapon = weapons.find(id => id === selection) ?? weapons[0];
  const level = weapon ? save.inventory.weaponUpgrades[weapon] ?? 0 : 0;
  const recipe = weapon ? forgeWeaponRecipeV146(save, weapon) : null;
  const payment = recipe ? planForgeWeaponMaterialsV146(save, recipe.weaponId, { bone, tissue }) : null;
  const currentStats = recipe && effectiveWeaponStats(recipe.weaponId, recipe.currentLevel);
  const nextStats = recipe && effectiveWeaponStats(recipe.weaponId, recipe.nextLevel);
  const archive = harvestInventoryForV112(save.inventory).archive;

  return <fieldset className={styles.group} data-forge-weapon-level={level} data-forge-weapon-id={weapon}>
    <legend>Améliorer une arme équipée</legend>
    {weapon ? <>
      <label className={styles.repairSources}>
        Arme
        <select data-forge-weapon-select value={weapon} disabled={disabled} onChange={event => {
          setSelection(weapons.find(id => id === event.target.value) ?? "");
          setBone("");
          setTissue("");
        }}>
          {weapons.map(id => <option key={id} value={id}>{WEAPON_BY_ID[id].name}</option>)}
        </select>
      </label>
      {recipe && currentStats && nextStats ? <>
        <strong>Niveau {level} → {recipe.nextLevel}</strong>
        <p className={styles.note} data-forge-weapon-stats>
          Dégâts {currentStats.damage} → {nextStats.damage}
          {" · "}Délai {currentStats.cooldownSeconds} s → {nextStats.cooldownSeconds} s
          {weapon === "plasma-caster" && <>
            {" · "}Dégâts à pleine charge {currentStats.heavyDamage} → {nextStats.heavyDamage}
            {" · "}Énergie sans charge {currentStats.energyCost} → {nextStats.energyCost}
          </>}
          {weapon === "smart-disc" && <>
            {" · "}Énergie par lancer {currentStats.energyCost} → {nextStats.energyCost}
            {" · "}Disques {currentStats.ammo} → {nextStats.ammo}
          </>}
          {(weapon === "yautja-bow" || weapon === "plasma-caster" || weapon === "smart-disc") && <>
            {" · "}Portée {currentStats.rangePx} → {nextStats.rangePx}
          </>}
          {weapon === "yautja-bow" && <>
            {" · "}Flèches {currentStats.ammo} → {nextStats.ammo}
          </>}
        </p>
        {([
          { partId: "bone", label: "Os secondaire", value: bone, change: setBone },
          { partId: "tissue", label: "Tissu préparé", value: tissue, change: setTissue },
        ] as const).map(source => {
          const amount = recipe.requirements[source.partId];
          const options = archive.filter(entry => entry.partId === source.partId);
          return <label key={source.partId} className={styles.repairSources}>
            {source.label} · {amount} unité(s)
            <select data-forge-weapon-material={source.partId} value={source.value} disabled={disabled || !options.length}
              onChange={event => source.change(event.target.value)}>
              <option value="">Choisir les lots</option>
              <ForgeCombinedLotsOptionV146 lots={options} cost={amount} />
              {source.value && source.value !== FORGE_COMBINED_LOTS_V146 &&
                !options.some(entry => forgeMaterialKeyV146(entry) === source.value) &&
                <option value={source.value} disabled>Lot épuisé</option>}
              {options.map(entry => <option key={forgeMaterialKeyV146(entry)} value={forgeMaterialKeyV146(entry)}
                disabled={entry.count < amount}>{forgeMaterialLabelV146(entry)}</option>)}
            </select>
          </label>;
        })}
        <small className={styles.note} aria-live="polite" data-forge-weapon-quote>
          {huntBlocksUpgrade ? "Termine la chasse en cours pour forger une arme."
            : payment ? forgeMaterialDebitV146(payment.quote, bone === FORGE_COMBINED_LOTS_V146 || tissue === FORGE_COMBINED_LOTS_V146)
              : "Choisis la répartition ou un lot suffisant pour chaque matière."}
        </small>
        <button type="button" data-forge-weapon-apply disabled={disabled || huntBlocksUpgrade || !payment}
          onClick={() => payment && onUpgrade(current => applyHunterForgeWeaponUpgradeV146(current, payment.quote),
            `${WEAPON_BY_ID[weapon].name} · niveau ${recipe.nextLevel} forgé.`)}>
          Forger le niveau {recipe.nextLevel}
        </button>
      </> : <p>Niveau {level}/2 atteint.</p>}
    </> : <p>Équipe une arme débloquée pour l’améliorer ici.</p>}
  </fieldset>;
}

function FieldToolForgeV112({ save, disabled, atForge, resolveFieldToolPost, onUpgrade }: {
  save: SaveGame;
  disabled: boolean;
  atForge: boolean;
  resolveFieldToolPost?: (current:SaveGame)=>FieldToolPostV2|null;
  onUpgrade: (apply: CustomizationApplyV146, confirmation: string) => void;
}) {
  const [material, setMaterial] = useState("");
  const harvest = harvestInventoryForV112(save.inventory);
  if (!save.inventory.fieldToolIds.includes("flaying-tool")) return null;
  if(harvest.fieldToolServiceV1 && harvest.fieldToolServiceV1.status!=="received")return null;
  if (harvest.reinforcedTool) return <p data-forge-tool-reinforced="true">
    Outil de dépeçage renforcé · {fieldToolWearPerUseV112(true)} points d’usure par geste achevé.
  </p>;
  const stock = harvest.archive.filter(entry => entry.partId === "bone");
  const payment = atForge && material ? planForgeToolReinforcementV146(save, material) : null;
  return <fieldset className={styles.group}>
    <legend>Déposer l’outil pour son renfort</legend>
    {!atForge&&<p>Rejoins l’armurerie ou le poste des Forges : le quartier du vaisseau ne reçoit pas cet outil.</p>}
    <p className={styles.note}>Usure par geste achevé {fieldToolWearPerUseV112()} → {fieldToolWearPerUseV112(true)} points.</p>
    <label className={styles.repairSources}>
      Os secondaire · {FORGE_FIELD_TOOL_BONE_COST_V146} unités
      <select data-forge-tool-material value={material} disabled={disabled || !atForge || !stock.length}
        onChange={event => setMaterial(event.target.value)}>
        <option value="">Choisir les lots</option>
        <ForgeCombinedLotsOptionV146 lots={stock} cost={FORGE_FIELD_TOOL_BONE_COST_V146} />
        {material && material !== FORGE_COMBINED_LOTS_V146 &&
          !stock.some(entry => forgeMaterialKeyV146(entry) === material) &&
          <option value={material} disabled>Lot épuisé</option>}
        {stock.map(entry => <option key={forgeMaterialKeyV146(entry)} value={forgeMaterialKeyV146(entry)}
          disabled={entry.count < FORGE_FIELD_TOOL_BONE_COST_V146}>
          {forgeMaterialLabelV146(entry)}
        </option>)}
      </select>
    </label>
    <small className={styles.note} aria-live="polite" data-forge-tool-quote>
      {payment ? forgeMaterialDebitV146(payment.quote, material === FORGE_COMBINED_LOTS_V146)
        : "Choisis la répartition ou un lot contenant assez d’os."}
    </small>
    <button type="button" data-forge-tool-apply disabled={disabled || !payment}
      onClick={() => payment && onUpgrade(current => applyHunterForgeToolReinforcementV146(current, payment.quote, {atForge,
        ...(resolveFieldToolPost?{post:resolveFieldToolPost(current)}:{})}), "Flaying Tool déposé. Matières payées ; trois gestes puis une remise restent nécessaires.")}>
      Déposer l’outil et payer les matières
    </button>
  </fieldset>;
}

function ClanPaletteEditor({ customization, disabled, onSave }: {
  customization: CustomizationV146; disabled: boolean;
  onSave: (palette: CustomizationV146["clanPalette"]) => void;
}) {
  const [palette, setPalette] = useState(customization.clanPalette ?? { primary: "#98704b", secondary: "#3b2f27", accent: "#c9a24a" });
  return <div className={styles.panel}>
    {(["primary", "secondary", "accent"] as const).map(zone => <label key={zone} className={styles.zone}>
      <span>{ZONE_LABELS[zone]}</span>
      <input type="color" value={palette[zone]} disabled={disabled}
        onChange={event => setPalette(current => ({ ...current, [zone]: normalizeHexV146(event.target.value) ?? current[zone] }))} />
    </label>)}
    <p>Membres du clan (petites variations individuelles) :</p>
    <div className={styles.presets}>
      {["gardien", "pisteuse", "forgeron", "ancien"].map(npc => {
        const colors = clanColorsForNpcV146(palette, npc);
        return <span key={npc} title={npc} className={styles.npc}>
          <i style={{ background: colors.primary }} /><i style={{ background: colors.secondary }} /><i style={{ background: colors.accent }} />
        </span>;
      })}
    </div>
    <button type="button" disabled={disabled} onClick={() => onSave(palette)}>Enregistrer les couleurs du clan</button>
    {customization.clanPalette && <button type="button" disabled={disabled} onClick={() => onSave(null)}>Retirer</button>}
  </div>;
}
