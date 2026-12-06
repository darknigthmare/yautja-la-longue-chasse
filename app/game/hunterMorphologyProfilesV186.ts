/** V186 — licensed manufacturer variants, not hereditary Yautja races.
 * Wasp's source Batman: Dead End is a fan-film adapted as a NECA licensed toy;
 * Armored Lost is a different kit for an existing Predator 2 Lost Tribe hunter.
 * Never reclassify either as a new film species.
 */
import type { HunterMorphProfileV185 } from "./hunterMorphologyProfilesV185";

export const HUNTER_MORPHOLOGY_PROFILES_V186: readonly HunterMorphProfileV185[] =
  Object.freeze([
  {
    "id": "wasp-neca-dead-end",
    "label": "Wasp Predator • Batman: Dead End / NECA",
    "classType": "licensed-figure-individual",
    "bodyMorphId": "classic",
    "origin": "fan-film-adapted-by-neca",
    "notes": "Adaptation sous licence NECA du personnage issu du fan-film Batman: Dead End. Le staff avec tête de Xénomorphe empalée est un accessoire de figurine ; n'en faire ni espèce Wasp ni canon cinématographique Predator.",
    "missingParts": [
      "wasp-unmasked-head",
      "wasp-biomask",
      "wasp-staff-alien-trophy",
      "wasp-armor"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/shipping-predators-series-11-a-new-pacific-rim-action-figure-2-pack-and-tf2-blu-soldier-and-heavy"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  },
  {
    "id": "armored-lost-neca-variant",
    "label": "Armored Lost • Predator 2 / NECA Series 11",
    "classType": "costume-variation",
    "bodyMorphId": "classic",
    "origin": "film-character-with-licensed-figure-armor",
    "notes": "Variante Armored Combat du Lost Predator/Borg de la tribu de Predator 2 : nouveau masque, backpack, armure et armement dans l'édition NECA. C'est une configuration d'équipement, pas une race Armored Lost.",
    "missingParts": [
      "armored-lost-mask",
      "armored-lost-backpack",
      "armored-lost-chest-plates",
      "armored-lost-weaponry"
    ],
    "sourceUrls": [
      "https://store.necaonline.com/blogs/news/shipping-predators-series-11-a-new-pacific-rim-action-figure-2-pack-and-tf2-blu-soldier-and-heavy"
    ],
    "assetStatus": "reference-only-no-certified-1to1-rig"
  }
]);
