/**
 * V180 — Catalogue des extensions anatomiques et dorsales.
 * Ces identifiants sont des choix d'atelier et non des attestations de sprites 1:1.
 * Ne jamais utiliser un fichier du profil comme prétendue vue arrière.
 */
import type {
  HunterAppearance, HunterBodyMorphId, HunterBodyBuildIdV180,
  HunterCyberneticsV180, HunterCyberLimbIdV180, HunterCyberEyeIdV180,
} from "./types";

export const HUNTER_LINEAGE_OPTIONS_V180: ReadonlyArray<{ id: HunterBodyMorphId; label: string; detail: string }> = [
  { id: "classic", label: "Classique", detail: "Silhouette adulte traditionnelle ; Jungle/City" },
  { id: "super", label: "Super Predator", detail: "Anatomie imposante observée dans Predators (2010)" },
  { id: "feral", label: "Feral", detail: "Crâne et traits adaptés du chasseur de Prey (2022)" },
  { id: "huntress", label: "Chasseresse", detail: "Silhouette féminine du catalogue étendu ; pas une sous-espèce" },
  { id: "young", label: "Jeune sang", detail: "Gabarit de croissance ou d'apprentissage ; pas une sous-espèce" },
  { id: "elder", label: "Ancien", detail: "Gabarit de chasseur âgé ; l'âge n'est pas une lignée biologique" },
];

export const HUNTER_BODY_BUILD_OPTIONS_V180: ReadonlyArray<{ id: HunterBodyBuildIdV180; label: string; detail: string }> = [
  { id: "lean", label: "Sec / pisteur", detail: "Musculature compacte, allure souple, faible encombrement" },
  { id: "balanced", label: "Athlétique", detail: "Équilibre entre masse, allonge et mobilité" },
  { id: "powerful", label: "Puissant", detail: "Thorax, épaules et avant-bras massifs" },
  { id: "colossal", label: "Colosse", detail: "Volume exceptionnel ; silhouettes et pièces dédiées nécessaires" },
];

export const HUNTER_ALLOWED_BUILDS_V180: Readonly<Record<HunterBodyMorphId, readonly HunterBodyBuildIdV180[]>> = {
  classic: ["lean", "balanced", "powerful"],
  elder: ["lean", "balanced", "powerful"],
  super: ["balanced", "powerful", "colossal"],
  feral: ["lean", "balanced", "powerful"],
  huntress: ["lean", "balanced", "powerful"],
  young: ["lean", "balanced"],
};

export function hunterBuildAllowedV180(morph: HunterBodyMorphId, build: HunterBodyBuildIdV180): boolean {
  return HUNTER_ALLOWED_BUILDS_V180[morph].includes(build);
}

export const HUNTER_DREAD_ADORNMENTS_V180 = [
  { id: "none", label: "Sans ajout", detail: "Dreadlocks naturelles" },
  { id: "bronze-rings", label: "Anneaux de bronze", detail: "Bagues métalliques de clan" },
  { id: "bone-bands", label: "Ligatures d'os", detail: "Anneaux et ligatures issus des trophées" },
  { id: "trophy-ties", label: "Trophées miniatures", detail: "Petites prises nouées dans les mèches" },
  { id: "clan-wraps", label: "Bandes du clan", detail: "Liens de cuir et tissus cérémoniels" },
] as const;

export const HUNTER_FACE_MANDIBLES_V180 = [
  { id: "natural", label: "Mandibules intactes" },
  { id: "scarred", label: "Mandibules marquées" },
  { id: "broken-tusk", label: "Croc brisé" },
  { id: "asymmetric", label: "Mandibules asymétriques" },
] as const;

export const HUNTER_FACE_TUSKS_V264 = [
  { id: "natural", label: "Crocs naturels" },
  { id: "long", label: "Crocs allongés" },
  { id: "hooked", label: "Crocs recourbés" },
  { id: "broken-left", label: "Croc gauche écourté" },
  { id: "broken-right", label: "Croc droit écourté" },
] as const;

export const HUNTER_FACE_EYES_V180 = [
  { id: "natural", label: "Regard naturel" },
  { id: "clouded", label: "Œil opacifié" },
  { id: "scarred", label: "Paupière cicatricielle" },
] as const;

export const HUNTER_CYBER_LIMBS_V180: ReadonlyArray<{ id: HunterCyberLimbIdV180; label: string; detail: string }> = [
  { id: "none", label: "Membre organique", detail: "Aucune prothèse" },
  { id: "clan-forged", label: "Prothèse forgée par le clan", detail: "Mécanisme reconstruit après blessure — original compatible" },
  { id: "bionic-hunter", label: "Chasseur bionique", detail: "Interprétation du Bionic Predator de Hunting Grounds" },
  { id: "field-repair", label: "Réparation de campagne", detail: "Assemblage de survie, pièces exposées — original" },
  { id: "relic", label: "Relique cybernétique", detail: "Prothèse ancienne conservée par le clan — original" },
];

export const HUNTER_CYBER_EYES_V180: ReadonlyArray<{ id: HunterCyberEyeIdV180; label: string; detail: string }> = [
  { id: "none", label: "Œil organique", detail: "Aucun implant" },
  { id: "optic-replacement", label: "Œil de remplacement", detail: "Optique de prothèse, distincte du biomask" },
  { id: "clan-sensor", label: "Capteur de clan", detail: "Capteur médical et tactique — création originale" },
];

export const HUNTER_BACKPACKS_V180 = [
  { id: "none", label: "Dos dégagé", detail: "Harnais seul" },
  { id: "field-pack", label: "Paquetage de chasse", detail: "Équipement de bivouac et rations" },
  { id: "trophy-frame", label: "Râtelier à trophées", detail: "Crânes et prises fixés au dos" },
  { id: "caster-rack", label: "Râtelier de plasmacaster", detail: "Support d'entretien, alimentation et câblage dorsal" },
  { id: "survival-pack", label: "Paquetage d'expédition", detail: "Cartouches, outils, trousse de terrain" },
] as const;

export const HUNTER_BACK_ARMORS_V180 = [
  { id: "none", label: "Harnais apparent" },
  { id: "spine-plates", label: "Plaques vertébrales" },
  { id: "ceremonial", label: "Dorsale cérémonielle" },
  { id: "reinforced", label: "Dorsale renforcée" },
  { id: "bone", label: "Cuirasse d'os" },
] as const;

type V180Fields = Pick<HunterAppearance,
  "bodyBuildIdV180" | "dreadAdornmentIdV180" | "faceMandiblesIdV180" | "faceTusksIdV264" |
  "faceEyesIdV180" | "backpackIdV180" | "backArmorIdV180" | "cyberneticsV180">;

function optionId<T extends { id: string }>(list: readonly T[], value: unknown): value is T["id"] {
  return typeof value === "string" && list.some(entry => entry.id === value);
}

/** Older saves retain their previous exact appearance; invalid/unknown V180 fields are discarded. */
export function normalizeHunterExtrasV180(source: Record<string, unknown>, morph: HunterBodyMorphId): V180Fields {
  const extras: V180Fields = {};
  if (optionId(HUNTER_BODY_BUILD_OPTIONS_V180, source.bodyBuildIdV180) &&
      hunterBuildAllowedV180(morph, source.bodyBuildIdV180)) {
    extras.bodyBuildIdV180 = source.bodyBuildIdV180;
  }
  if (optionId(HUNTER_DREAD_ADORNMENTS_V180, source.dreadAdornmentIdV180) &&
      source.dreadAdornmentIdV180 !== "none") {
    extras.dreadAdornmentIdV180 = source.dreadAdornmentIdV180;
  }
  if (optionId(HUNTER_FACE_MANDIBLES_V180, source.faceMandiblesIdV180) &&
      source.faceMandiblesIdV180 !== "natural") {
    extras.faceMandiblesIdV180 = source.faceMandiblesIdV180;
  }
  if (optionId(HUNTER_FACE_TUSKS_V264, source.faceTusksIdV264) && source.faceTusksIdV264 !== "natural") {
    extras.faceTusksIdV264 = source.faceTusksIdV264;
  }
  if (optionId(HUNTER_FACE_EYES_V180, source.faceEyesIdV180) &&
      source.faceEyesIdV180 !== "natural") {
    extras.faceEyesIdV180 = source.faceEyesIdV180;
  }
  if (optionId(HUNTER_BACKPACKS_V180, source.backpackIdV180) &&
      source.backpackIdV180 !== "none") {
    extras.backpackIdV180 = source.backpackIdV180;
  }
  if (optionId(HUNTER_BACK_ARMORS_V180, source.backArmorIdV180) &&
      source.backArmorIdV180 !== "none") {
    extras.backArmorIdV180 = source.backArmorIdV180;
  }

  const raw = source.cyberneticsV180;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const candidate = raw as Record<string, unknown>;
    const cyber: HunterCyberneticsV180 = {};
    for (const slot of ["leftArm", "rightArm", "leftLeg", "rightLeg"] as const) {
      if (optionId(HUNTER_CYBER_LIMBS_V180, candidate[slot]) && candidate[slot] !== "none") {
        cyber[slot] = candidate[slot];
      }
    }
    for (const slot of ["leftEye", "rightEye"] as const) {
      if (optionId(HUNTER_CYBER_EYES_V180, candidate[slot]) && candidate[slot] !== "none") {
        cyber[slot] = candidate[slot];
      }
    }
    if (Object.keys(cyber).length) extras.cyberneticsV180 = cyber;
  }
  return extras;
}

/**
 * The V180 catalogue is data-ready. Its non-baseline choices require individually
 * drawn, reviewed art before the preview or gameplay may claim 1:1 fidelity.
 */
export const HUNTER_V180_ASSET_STATUS = "catalogued-not-yet-illustrated" as const;
