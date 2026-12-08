/**
 * V185 source-grounded Yautja morphotypes. These are NOT new biological
 * species: Alpha is an individual wearing Amengi armor; Spiked Tail's rear
 * "tail" is a braided dreadlock with mace; Hornhead horns are not proven
 * hereditary. Existing V3 rigs are approximations, not certified 1:1 art.
 */
import type { HunterAppearance, HunterBodyMorphId, HunterMorphologyProfileIdV185 } from "./types";
import { hunterBuildAllowedV180 } from "./hunterCustomizationV180";
import { HUNTER_MORPHOLOGY_PROFILES_V186 } from "./hunterMorphologyProfilesV186";
import { HUNTER_MORPHOLOGY_PROFILES_V249 } from "./hunterMorphologyProfilesV249";
import { HUNTER_MORPHOLOGY_PROFILES_V250 } from "./hunterMorphologyProfilesV250";
import { hunterMorphologyVariantV250 } from "./hunterMorphologyAssetsV250";

export type HunterMorphProfileClassV185 =
  | "screen-family" | "screen-individual" | "licensed-founder"
  | "kenner-individual" | "comic-individual" | "licensed-figure-individual"
  | "game-class" | "game-individual" | "costume-variation" | "user-reference-design";
/** Human-readable evidence category: no toy costume is silently called a biological race. */
export const HUNTER_MORPH_PROFILE_KIND_LABELS_V186: Readonly<Record<
  HunterMorphProfileClassV185, string
>> = Object.freeze({
  "screen-family": "Famille de silhouette montrée au cinéma",
  "screen-individual": "Individu représenté dans un film",
  "licensed-founder": "Personnage fondateur du récit étendu NECA",
  "kenner-individual": "Personnage de figurine Kenner / NECA",
  "comic-individual": "Individu de comics",
  "licensed-figure-individual": "Personnage de figurine licenciée",
  "game-class": "Classe jouable de jeu vidéo",
  "game-individual": "Individu de jeu vidéo",
  "costume-variation": "Variante d'armure ou d'équipement",
  "user-reference-design": "Dessin fourni — identité non confirmée",
});

export interface HunterMorphProfileV185 {
  readonly id: HunterMorphologyProfileIdV185;
  readonly label: string;
  readonly classType: HunterMorphProfileClassV185;
  readonly origin: string;
  readonly bodyMorphId: HunterBodyMorphId;
  readonly notes: string;
  readonly missingParts: readonly string[];
  readonly sourceUrls: readonly string[];
  readonly assetStatus: "reference-only-no-certified-1to1-rig" | "generated-modular-awaiting-art-review";
}
export const HUNTER_MORPHOLOGY_PROFILES_V185: readonly HunterMorphProfileV185[] =
  Object.freeze([
  {
    "id": "classic-jungle-screen",
    "label": "Classique • Jungle Hunter (1987)",
    "classType": "screen-family",
    "bodyMorphId": "classic",
    "origin": "film",
    "notes": "Silhouette film adulte ; les pièces ne sont pas certifiées 1:1.",
    "missingParts": [
      "head-front-back",
      "dreads-rear",
      "backpack-film"
    ],
    "sourceUrls": [
      "https://www.20thcenturystudios.com/movies/predator"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "elder-greyback-screen",
    "label": "Ancien • Greyback (Predator 2)",
    "classType": "screen-individual",
    "bodyMorphId": "elder",
    "origin": "film-with-neca-reference",
    "notes": "Greyback est l'individu de Predator 2 représenté par la figurine NECA Ultimate Elder. Son équipement ne définit pas tous les anciens ; le gabarit local reste une approximation non certifiée 1:1.",
    "missingParts": ["greyback-unmasked-head", "greyback-armor", "greyback-dreads-rear", "greyback-directional-rig"],
    "sourceUrls": [
      "https://www.20thcenturystudios.com/movies/predator-2",
      "https://necaonline.com/2022/07/predator-2-7-scale-action-figure-ultimate-elder-predator/"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "super-berserker-screen",
    "label": "Super Predator • Berserker (2010)",
    "classType": "screen-family",
    "bodyMorphId": "super",
    "origin": "film",
    "notes": "Gabarit lourd de Predators, pas une preuve que tout individu massif est un Super Predator.",
    "missingParts": [
      "cranial-volume",
      "mandibles",
      "armor"
    ],
    "sourceUrls": [
      "https://www.20thcenturystudios.com/movies/predators"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "feral-prey-screen",
    "label": "Feral • Prey (2022)",
    "classType": "screen-individual",
    "bodyMorphId": "feral",
    "origin": "film",
    "notes": "Individu au crâne et aux proportions distincts ; le gabarit local Feral n'est qu'une approximation.",
    "missingParts": [
      "unmasked-face",
      "bone-mask",
      "dread-roots",
      "back"
    ],
    "sourceUrls": [
      "https://www.20thcenturystudios.com/movies/prey",
      "https://store.necaonline.com/products/prey-7-action-figure-ultimate-feral-predator"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "alpha-neca-founder",
    "label": "Alpha • Premier Chasseur (NECA / PHG)",
    "classType": "licensed-founder",
    "bodyMorphId": "classic",
    "origin": "neca-phg",
    "notes": "Alpha est un individu du récit NECA. L'armure insectoïde vient des Amengi, autre espèce.",
    "missingParts": [
      "amengi-shell",
      "mask",
      "bone-gauntlets"
    ],
    "sourceUrls": [
      "https://www.avpgalaxy.net/2020/01/18/neca-officially-announces-the-ultimate-alpha-predator/",
      "https://forum.predator.illfonic.com/t/patch-notes-1-14/12068"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "spiked-tail-kenner",
    "label": "Spiked Tail • Kenner / NECA Series 16",
    "classType": "kenner-individual",
    "bodyMorphId": "classic",
    "origin": "kenner-neca",
    "notes": "La photographie fournie pour « Spiked One » est associée ici à Spiked Tail : corps propre, couronne épineuse, peau rayée, respirateur et armure olive séparés. Pas de queue biologique établie : longue tresse de dreadlocks avec masse suspendue. La face cachée, le dos et les articulations sont reconstruits ; cette adaptation n'est pas certifiée 1:1.",
    "missingParts": [
      "unmasked-face-source-validation",
      "braided-dreads-mace-directional-art",
      "rear-and-oblique-view-validation"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute",
      "https://www.oafe.net/yo/necapredkenst.php",
      "https://i.pinimg.com/736x/71/16/f7/7116f7f8ff7a130ad79848842aee1b29.jpg"
    ],
    "assetStatus": "generated-modular-awaiting-art-review"
  },
  {
    "id": "hornhead-life-and-death",
    "label": "Hornhead • Predator: Life & Death",
    "classType": "comic-individual",
    "bodyMorphId": "classic",
    "origin": "comic-neca",
    "notes": "Individu des comics, désormais associé à un corps modulaire dédié d'après la figurine NECA : visage découvert, masque amovible, dreads, armure et fourreau séparés. L'épée existante reste liée à son équipement. Origine héréditaire des cornes non prouvée. Les surfaces cachées et les autres vues restent à valider ; fidélité 1:1 non certifiée.",
    "missingParts": [
      "fishnet-independent-layer",
      "partial-gloves",
      "rear-and-oblique-view-validation"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1"
    ],
    "assetStatus": "generated-modular-awaiting-art-review"
  },
  {
    "id": "stalker-kenner-glow",
    "label": "Stalker • Kenner / NECA Series 16",
    "classType": "kenner-individual",
    "bodyMorphId": "classic",
    "origin": "kenner-neca",
    "notes": "Figurine phosphorescente ; ce trait visuel et l'histoire de clan ne prouvent pas une race.",
    "missingParts": [
      "glow-surface",
      "translucent-dreads",
      "mask",
      "folded-spears"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute",
      "https://www.oafe.net/yo/necapredkenstalk.php"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "ghost-kenner-series16",
    "label": "Ghost • Kenner / NECA Series 16",
    "classType": "kenner-individual",
    "bodyMorphId": "classic",
    "origin": "kenner-neca",
    "notes": "Costume et accessoires de Ghost, pas une espèce « Ghost ».",
    "missingParts": [
      "head-mask",
      "armor",
      "rear-dreads"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "nightstorm-kenner",
    "label": "Nightstorm • Kenner / NECA Series 10",
    "classType": "kenner-individual",
    "bodyMorphId": "super",
    "origin": "kenner-neca",
    "notes": "Silhouette de figurine ; armure dorée ne suffit pas à confirmer une sous-espèce.",
    "missingParts": [
      "mask",
      "armor",
      "dread-rear"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/174240327-closer-look-predators-series-10-action-figures"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "clan-leader-kenner",
    "label": "Clan Leader • Kenner / NECA",
    "classType": "kenner-individual",
    "bodyMorphId": "super",
    "origin": "kenner-neca",
    "notes": "Tentacules d'équipement amovibles sur épaules OU poignets, pas membres biologiques.",
    "missingParts": [
      "mask",
      "shoulder-tentacles",
      "wrist-tentacles",
      "back"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "viper-serpent-clan",
    "label": "Viper • Serpent Clan (NECA)",
    "classType": "licensed-figure-individual",
    "bodyMorphId": "classic",
    "origin": "neca",
    "notes": "Deux gantelets à lames, un par bras ; individu et clan, pas espèce distincte.",
    "missingParts": [
      "head-mask",
      "two-gauntlets",
      "dreads"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "bionic-phg",
    "label": "Bionic • Predator: Hunting Grounds",
    "classType": "game-class",
    "bodyMorphId": "classic",
    "origin": "game",
    "notes": "Prothèses associées à des blessures graves, pas une race cyborg.",
    "missingParts": [
      "face-mechanics",
      "limbs",
      "back-armor"
    ],
    "sourceUrls": [
      "https://store.steampowered.com/app/1996830/Predator_Hunting_Grounds__Bionic_Predator_DLC_Pack/"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "stone-heart-borgia",
    "label": "Stone Heart • Concrete Jungle",
    "classType": "game-individual",
    "bodyMorphId": "super",
    "origin": "game-neca",
    "notes": "Transformations imposées par Borgia Industries, pas morphologie naturelle.",
    "missingParts": [
      "giant-cyber-skeleton",
      "head-led",
      "chest-led",
      "back-led"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/products/predator-7-scale-action-figure-concrete-jungle-stone-heart-predator"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "broken-tusk-dachande",
    "label": "Broken Tusk • Aliens vs. Predator",
    "classType": "comic-individual",
    "bodyMorphId": "classic",
    "origin": "comic-neca",
    "notes": "Dachande, individu avec croc brisé ; ce n'est pas une race.",
    "missingParts": [
      "head-scar",
      "mask",
      "blades"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "hive-wars-kenner",
    "label": "Hive Wars • Kenner / NECA Series 10",
    "classType": "kenner-individual",
    "bodyMorphId": "classic",
    "origin": "kenner-neca",
    "notes": "Sculpture de figurine liée aux chasses Xénomorphes, sans preuve de sous-espèce.",
    "missingParts": [
      "body",
      "dreads",
      "armor"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/174240327-closer-look-predators-series-10-action-figures"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "lava-planet-kenner",
    "label": "Lava Planet • Kenner / NECA Series 10",
    "classType": "kenner-individual",
    "bodyMorphId": "classic",
    "origin": "kenner-neca",
    "notes": "Le milieu volcanique d'un jouet n'est pas une preuve de race biologique thermophile.",
    "missingParts": [
      "body",
      "mask",
      "armor"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/174240327-closer-look-predators-series-10-action-figures"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "cracked-tusk-kenner",
    "label": "Cracked Tusk • Kenner / NECA Series 13",
    "classType": "kenner-individual",
    "bodyMorphId": "classic",
    "origin": "kenner-neca",
    "notes": "Variante de jouet : croc/casque et lance, non hérédité démontrée.",
    "missingParts": [
      "head-tusk",
      "armor",
      "spear"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/shipping-this-week-predator-7-scale-action-figures-series-13"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  ...HUNTER_MORPHOLOGY_PROFILES_V186,
  ...HUNTER_MORPHOLOGY_PROFILES_V249,
  ...HUNTER_MORPHOLOGY_PROFILES_V250,
]);

export function hunterMorphologyProfileV185(id: unknown): HunterMorphProfileV185 | null {
  if(typeof id!=="string")return null;
  return HUNTER_MORPHOLOGY_PROFILES_V185.find(item=>item.id===id)??null;
}
export function normalizeHunterMorphologyProfileV185(
  id: unknown, baseMorph: HunterBodyMorphId,
): HunterMorphologyProfileIdV185 | undefined {
  const profile=hunterMorphologyProfileV185(id);
  return profile?.bodyMorphId===baseMorph?profile.id:undefined;
}
export function applyHunterMorphologyProfileV185(
  appearance: HunterAppearance, id: HunterMorphologyProfileIdV185 | undefined,
): HunterAppearance {
  const profile=hunterMorphologyProfileV185(id);
  if(!profile){
    const next={...appearance,presetId:"custom" as const};
    delete next.morphologyProfileIdV185;
    return next;
  }
  const next: HunterAppearance={
    ...appearance,presetId:"custom",morphologyProfileIdV185:profile.id,
    bodyMorphId:profile.bodyMorphId,
  };
  // An explicit film / figure profile replaces a previously selected PHG identity.
  delete next.phgBodyReferenceIdV177;
  // A requested body must not remain hidden behind an unrelated modular preset.
  // Only fully exported source-matched variants are eligible for this binding.
  const modular = hunterMorphologyVariantV250(profile.id);
  if (modular) next.userVariant = { variantId: modular.id, partOverrides: {} };
  else delete next.userVariant;
  if(next.bodyBuildIdV180&&!hunterBuildAllowedV180(next.bodyMorphId,next.bodyBuildIdV180))
    delete next.bodyBuildIdV180;
  return next;
}
export function compatibleMorphologyReferenceV185(
  id: HunterMorphologyProfileIdV185 | undefined, baseMorph: HunterBodyMorphId,
): HunterMorphologyProfileIdV185 | undefined {
  return normalizeHunterMorphologyProfileV185(id,baseMorph);
}

/**
 * Stable links into V181–V184 records without changing their original IDs
 * or asserting that the licensed figure was shown on screen. Every prefix is
 * grounded in the stored catalog's existing source ID.
 */
export const HUNTER_LEGACY_PART_PREFIXES_V185: Readonly<Partial<
  Record<HunterMorphologyProfileIdV185, readonly string[]>
>> = Object.freeze({
  "classic-jungle-screen": ["biomask-necajungle-jungle-hunter-", "film-predator-1987-", "dos-necajungle-jungle-hunter-"],
  "city-hunter-screen": ["biomask-phgbase-city-hunter-1990"],
  "super-falconer-screen": ["biomask-phgbase-falconer", "film-predators-2010-dos-falconer-"],
  "super-tracker-screen": ["film-predators-2010-biomask-tracker-"],
  "assassin-upgrade-screen": ["v183-assassin-", "film-predator-2018-visage-assassin-", "film-predator-2018-dos-assassin-"],
  "super-berserker-screen": ["biomask-phgbase-mr-black-berserker", "film-predators-2010-armure-piece-berserker-"],
  "feral-prey-screen": ["film-prey-2022-", "v184-feral-", "biomask-phgsteam-feral-", "predlocks-phgsteam-feral-"],
  "nightstorm-kenner": ["v182-kenner10-anatomie-nightstorm-"],
  "clan-leader-kenner": ["v182-clan-"],
  "viper-serpent-clan": ["v182-viper-"],
  "bionic-phg": ["armure-piece-phgsteam-bionic-", "prosthetique-phgsteam-bionic-"],
  "stone-heart-borgia": ["v182-stone-"],
  "hive-wars-kenner": ["v182-kenner10-anatomie-hive-wars-"],
  "lava-planet-kenner": ["v182-kenner10-anatomie-lava-planet-"],
  "cracked-tusk-kenner": ["v182-kenner13-anatomie-cracked-tusk-", "v182-kenner13-arme-cracked-tusk-", "v182-kenner13-arme-secondaire-cracked-tusk-"],

});

/** Individual sourced parts + explicit earlier work; never use fuzzy name match. */
export function hunterPartMatchesMorphologyV185(
  part: { readonly id: string; readonly morphologyRefV185?: HunterMorphologyProfileIdV185 },
  profileId: HunterMorphologyProfileIdV185 | undefined,
): boolean {
  if (!profileId || !hunterMorphologyProfileV185(profileId)) return false;
  if (part.morphologyRefV185 === profileId) return true;
  return (HUNTER_LEGACY_PART_PREFIXES_V185[profileId] ?? []).some(prefix =>
    part.id.startsWith(prefix));
}
