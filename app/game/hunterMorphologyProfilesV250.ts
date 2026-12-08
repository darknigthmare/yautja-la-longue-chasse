import type { HunterMorphProfileV185 } from "./hunterMorphologyProfilesV185";

/** A supplied visual design is kept separate from licensed film/comic identities.
 * Its image is preserved with the produced variant; no inaccessible artist page
 * is presented as an authenticated canonical source. */
export const HUNTER_MORPHOLOGY_PROFILES_V250: readonly HunterMorphProfileV185[] = Object.freeze([
  {
    id: "bone-crown-user-reference",
    label: "Couronne osseuse — référence fournie",
    classType: "user-reference-design",
    bodyMorphId: "classic",
    origin: "user-supplied-unattributed-design",
    notes: "Dessin fourni : couronne et masque osseux, côtes d’armure grises, peau sable, résille, trois crânes dorés et équipements noirs à détails rouges. Auteur et titre d’origine non confirmés. Le visage découvert, la peau cachée et les revers sont reconstruits ; ce modèle ne représente ni une race officielle ni une variante identifiée d’Assassin/Upgrade.",
    missingParts: ["source-unmasked-anatomy", "rear-and-oblique-view-validation", "mesh-underlayer"],
    sourceUrls: [],
    assetStatus: "generated-modular-awaiting-art-review",
  },
]);
