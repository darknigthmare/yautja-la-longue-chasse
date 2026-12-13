import { EQUIPPABLE_BIOMASK_EDITIONS } from "./biomaskEditions.ts";
import { PRESERVED_BIOMASKS_V62, REFERENCE_BIOMASKS_V62 } from "./biomaskCatalogueV62";
import { Y_A_U_T_J_A_CONCEPT_MASKS_V133 } from "./conceptBiomasksV133.ts";
import { HUNTER_ASSET_ROOT_V3, hunterMaskThumbnailPath } from "./hunterVisuals.ts";
import { HUNTER_DREAD_ARRANGEMENTS_V264 } from "./hunterDreadStylesV264";
import { HUNTER_DREAD_PIGMENTS_V264 } from "./hunterDreadPigmentsV264";
import type {
  ArmorTintId,
  BiomaskId,
  DreadStyleId,
  DreadTintId,
  HunterArmorStyleId,
} from "./types";

export const MASK_OPTIONS: ReadonlyArray<{ id: BiomaskId | null; label: string; detail: string; image?: string; preferImage?: boolean }> = [
  { id: null, label: "Visage découvert", detail: "Biomask retiré" },
  ...REFERENCE_BIOMASKS_V62.map((mask) => ({ id: mask.id, label: mask.label, detail: mask.work + " · recréation guidée par références", image: hunterMaskThumbnailPath(mask.id), preferImage: true })),
  { id: "elder", label: "Couronne des Ancêtres", detail: "Création originale du clan · aucun Ancien canonique attribué", image: hunterMaskThumbnailPath("elder"), preferImage: true },
  ...PRESERVED_BIOMASKS_V62.map((mask) => ({ id: mask.id, label: mask.label, detail: mask.detail, image: hunterMaskThumbnailPath(mask.id), preferImage: true })),
  ...EQUIPPABLE_BIOMASK_EDITIONS.map(edition => ({
    id: edition.key, label: `${edition.label} · ${edition.editionLabel}`,
    detail: edition.work, image: edition.face, preferImage: true,
  })),
  ...Y_A_U_T_J_A_CONCEPT_MASKS_V133.map(mask=>({
    id:mask.id as BiomaskId,label:mask.name,
    detail:"Étude conceptuelle originale V133 · forme non certifiée PHG 1:1",
    image:mask.assetPath,preferImage:true,
  })),
];

export const DREAD_OPTIONS: ReadonlyArray<{
  id: DreadStyleId;
  label: string;
  detail: string;
  image: string;
}> = [
  {
    id: "classic",
    label: "Classiques",
    detail: "Mèches libres",
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/classic.webp`,
  },
  {
    id: "ringed",
    label: "Annelées",
    detail: "Anneaux de métal réguliers",
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/ringed.webp`,
  },
  {
    id: "braided",
    label: "Tressées",
    detail: "Tresses de combat",
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/braided.webp`,
  },
  {
    id: "veteran",
    label: "Vétéran",
    detail: "Mèche épaisse et bagues usées",
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/veteran.webp`,
  },
  {
    id: "elder",
    label: "Ancien",
    detail: "Longue mèche cendrée",
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/elder.webp`,
  },
  {
    id: "temple",
    label: "Tempe",
    detail: "Mèche courte articulée",
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/temple.webp`,
  },
  {
    id: "feral",
    label: "Primitive",
    detail: "Liens de peau brute",
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/feral.webp`,
  },
  {
    id: "huntress",
    label: "Cérémonielle",
    detail: "Tresse à bandes rouges",
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/huntress.webp`,
  },
  ...HUNTER_DREAD_ARRANGEMENTS_V264.map(style => ({
    id: style.id, label: style.label, detail: style.detail,
    image: `${HUNTER_ASSET_ROOT_V3}/dreads/${style.texture}.webp`,
  })),
];

export const ARMOR_STYLE_OPTIONS: ReadonlyArray<{
  id: HunterArmorStyleId;
  label: string;
  detail: string;
  image: string;
}> = [
  {
    id: "classic",
    label: "Jungle",
    detail: "Harnais bronze épars",
    image: `${HUNTER_ASSET_ROOT_V3}/armor/chest-classic.webp`,
  },
  {
    id: "city",
    label: "City",
    detail: "Cuivre asymétrique et trophées",
    image: `${HUNTER_ASSET_ROOT_V3}/armor/chest-city.webp`,
  },
  {
    id: "avp",
    label: "Young Blood",
    detail: "Cuirasse cérémonielle argent",
    image: `${HUNTER_ASSET_ROOT_V3}/armor/chest-avp.webp`,
  },
  {
    id: "super",
    label: "Super",
    detail: "Plaques rouges et noires",
    image: `${HUNTER_ASSET_ROOT_V3}/armor/chest-super.webp`,
  },
  {
    id: "feral",
    label: "Primitive",
    detail: "Os, fourrure et attaches brutes",
    image: `${HUNTER_ASSET_ROOT_V3}/armor/shoulder-feral.webp`,
  },
];

export const DREAD_TINT_OPTIONS: ReadonlyArray<{
  id: DreadTintId;
  label: string;
  swatch: string;
}> = [
  { id: "obsidian", label: "Obsidienne", swatch: HUNTER_DREAD_PIGMENTS_V264.obsidian },
  { id: "umber", label: "Terre d’ombre", swatch: HUNTER_DREAD_PIGMENTS_V264.umber },
  { id: "ashen", label: "Cendre", swatch: HUNTER_DREAD_PIGMENTS_V264.ashen },
  { id: "copper", label: "Cuivre rouge", swatch: HUNTER_DREAD_PIGMENTS_V264.copper },
  { id: "bone", label: "Os clair", swatch: HUNTER_DREAD_PIGMENTS_V264.bone },
  { id: "moss", label: "Mousse", swatch: HUNTER_DREAD_PIGMENTS_V264.moss },
  { id: "blue-black", label: "Noir bleuté", swatch: HUNTER_DREAD_PIGMENTS_V264["blue-black"] },
];

export const ARMOR_TINT_OPTIONS: ReadonlyArray<{
  id: ArmorTintId;
  label: string;
  swatch: string;
}> = [
  { id: "gunmetal", label: "Métal canon", swatch: "#75818a" },
  { id: "bronze", label: "Bronze du clan", swatch: "#98704b" },
  { id: "obsidian", label: "Obsidienne", swatch: "#272b31" },
  { id: "crimson", label: "Rouge cramoisi", swatch: "#8e3c38" },
  { id: "rust", label: "Patine rouille", swatch: "#986144" },
  { id: "bone", label: "Ivoire patiné", swatch: "#c4b797" },
  { id: "jade", label: "Patine de jade", swatch: "#5d7a60" },
];

