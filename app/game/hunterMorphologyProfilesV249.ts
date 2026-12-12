/** Film identities already represented in the source archive, now selectable as
 * body references. Runtime dimensions are artistic game settings, never metre
 * measurements or a claim that the current proxy is source-accurate artwork.
 */
import type { HunterMorphProfileV185 } from "./hunterMorphologyProfilesV185";

export const HUNTER_MORPHOLOGY_PROFILES_V249: readonly HunterMorphProfileV185[] = Object.freeze([
  {
    id: "city-hunter-screen", label: "City Hunter • Predator 2 (1990)",
    classType: "screen-individual", bodyMorphId: "classic", origin: "film",
    notes: "Autre individu de la même espèce que Jungle Hunter : tête, reliefs, coloration et équipement distincts. Le gabarit classique reste un point de départ, pas une reproduction anatomique certifiée.",
    missingParts: ["city-cranial-volume", "city-mandibles", "city-directional-body"],
    sourceUrls: ["https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits"],
    assetStatus: "reference-only-no-certified-1to1-rig",
  },
  {
    id: "super-falconer-screen", label: "Super Predator • Falconer (2010)",
    classType: "screen-individual", bodyMorphId: "super", origin: "film-with-phg-reference",
    notes: "Falconer appartient au groupe Super Predator. Son corps, son masque et son matériel de reconnaissance ont leurs propres références ; le gabarit Super local ne remplace pas ces pièces dédiées.",
    missingParts: ["falconer-body", "falconer-cranial-volume", "falconer-directional-armor"],
    sourceUrls: ["https://blog.playstation.com/2021/12/15/predator-hunting-grounds-introduces-the-hunting-party/"],
    assetStatus: "reference-only-no-certified-1to1-rig",
  },
  {
    id: "super-tracker-screen", label: "Super Predator • Tracker (2010)",
    classType: "screen-individual", bodyMorphId: "super", origin: "film",
    notes: "Chasseur de Predators associé aux chiens de chasse. Le profil conserve sa propre identité et ses références de masque ; le corps local Super est un gabarit provisoire.",
    missingParts: ["tracker-body", "tracker-tusk-mask-fit", "tracker-directional-armor"],
    sourceUrls: ["https://www.20thcenturystudios.com/movies/predators"],
    assetStatus: "reference-only-no-certified-1to1-rig",
  },
  {
    id: "assassin-upgrade-screen", label: "Assassin / Upgrade • Yautja augmenté (2018)",
    classType: "screen-individual", bodyMorphId: "super", origin: "film-with-neca-reference",
    notes: "Upgrade / Assassin est un Yautja génétiquement modifié : volume massif, exopeau et articulation de jambe propres. Le kit observations-upgraded possède maintenant son propre corps généré, quinze pièces articulées et une tête à repères faciaux dédiés. Les articulations cachées et les vues reconstruites restent à valider ; aucune fidélité 1:1 n’est certifiée. « Augmented One » n'est pas attesté comme nom officiel ; il n'est pas assimilé au Bionic cybernétique.",
    missingParts: ["assassin-hidden-joint-surfaces-validation", "assassin-exoskin-states", "assassin-directional-animated-body"],
    sourceUrls: [
      "https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure",
      "https://store.necaonline.com/products/predator-2018-deluxe-ultimate-assassin-predator-unarmored-12-inch-action-figure",
      "https://www.mpcvfx.com/en/filmography/predator/",
    ],
    assetStatus: "generated-modular-awaiting-art-review",
  },
]);
