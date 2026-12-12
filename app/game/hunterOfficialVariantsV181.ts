/**
 * V181 — audited and source-bound official-media appearance REFERENCES.
 * No ripped official models/textures are stored here.
 * "reuse-module" = existing local sprite, not officially certified 1:1.
 * "teinte-interpretee" = existing 2D tint technology with artist's approximate hex, NOT a ripped shader.
 * "reference-a-illustrer" = persistent desired style, WITHOUT an associated new visible sprite.
 *
 * Source origin: publisher/developer patch logs, manufacturer catalog and clearly
 * labelled secondary catalog for AvP 2010 / NECA Lost Tribe details.
 */
import { EQUIPPABLE_BIOMASK_EDITIONS } from "./biomaskEditions.ts";
import { getChromaticMaterialV113, maskOriginForCustomizationV135, normalizeHunterChromaticsV113 } from "./hunterChromaticsV113";
import { maskMaterialAllowedV132 } from "./phgBiomaskStudiesV132";
import { HUNTER_OFFICIAL_ADDITIONS_V182 } from "./hunterOfficialAdditionsV182";
import { HUNTER_OFFICIAL_ADDITIONS_V183 } from "./hunterOfficialAdditionsV183";
import { HUNTER_OFFICIAL_ADDITIONS_V184 } from "./hunterOfficialAdditionsV184";
import { HUNTER_OFFICIAL_ADDITIONS_V185 } from "./hunterOfficialAdditionsV185";
import { HUNTER_OFFICIAL_ADDITIONS_V186 } from "./hunterOfficialAdditionsV186";
import { HUNTER_OFFICIAL_CITY_CASTER_V259 } from "./hunterOfficialCityCasterV259";
import { HUNTER_OFFICIAL_CITY_SUPPORT_V261 } from "./hunterOfficialCitySupportV261";
import { PHG_OGRE_BIOMASK_ID_V131, alphaMaskEligibleV131 } from "./phgBiomaskTintsV131";
import { applyHunterOfficialModularPartV250, hunterOfficialModularPartV250 } from "./hunterOfficialModularPartsV250";
import { applyHunterOfficialArsenalV251 } from "./hunterOfficialArsenalLinksV251";
import { feralBackpackReferenceV253, selectFeralBackpackV253 } from "./hunterFeralBackpackV253";
import { selectHunterOfficialEquipmentV258, hunterOfficialEquipmentV258 } from "./hunterOfficialEquipmentV258";
import { feralMedicompReferenceV258, selectFeralMedicompV258 } from "./feralMedicompV258";
import { prepareHunterOfficialNativeBodyV251 } from "./hunterOfficialNativeSelectionV251";
import type { HunterAppearance, HunterOfficialSlotV181, HunterMorphologyProfileIdV185 } from "./types";

export type HunterOfficialIntegrationV181 = "reuse-module" | "teinte-interpretee" | "etude-materiau-local" | "reference-a-illustrer";
export type HunterOfficialMediaV181 = "jeu" | "figurine" | "film";
export type HunterOfficialSourceLevelV181 = "editeur-ou-fabricant" | "catalogue-secondaire";
export type HunterOfficialNativeFieldV181 = "biomaskId" | "dreadStyleId" | "armorStyleId" | "trophyAdornmentId";
export type HunterOfficialTintChannelV181 = "armor" | "biomask" | "skin" | "dreads";
export interface HunterOfficialVariantV181 {
  readonly id: string;
  readonly slot: HunterOfficialSlotV181;
  readonly label: string;
  readonly sourceTitle: string;
  readonly sourceUrl: string;
  readonly media: HunterOfficialMediaV181;
  readonly sourceLevel: HunterOfficialSourceLevelV181;
  readonly integration: HunterOfficialIntegrationV181;
  readonly note: string;
  readonly native?: { readonly field: HunterOfficialNativeFieldV181; readonly value: string };
  readonly tint?: { readonly channel: HunterOfficialTintChannelV181; readonly hex: string };
  readonly material?: { readonly channel: "biomask" | "skin" | "dreads"; readonly id: string };
  /** V185 source-bound morphotype; this does not assert a new biological species. */
  readonly morphologyRefV185?: HunterMorphologyProfileIdV185;
  /** V183: crossover and deleted-scenes figures are not ordinary film canon. */
  readonly continuityV183?: "screen-film" | "screen-deleted" | "comic-expanded" | "crossover" | "licensed-game" | "licensed-figure";
}
export const HUNTER_OFFICIAL_SLOTS_V181 = [
  "biomask",
  "masque-teinte",
  "predlocks",
  "dreads-teinte",
  "peau-motif",
  "peau-teinte",
  "armure-teinte",
  "armure-piece",
  "visage",
  "peinture",
  "prosthetique",
  "gauntlet",
  "plasmacaster",
  "dos",
  "trophee",
  "arme",
  "faceplates",
  "masque-accessoire",
  "main-alternative",
  "arme-secondaire",
  "gadget",
  "bouclier",
  "mandibules",
  "tete-alternative",
  "plastron",
  "armure-dos",
  "lames-poignet",
  "anatomie",
  "bras-gauche",
  "bras-droit",
  "epaule-gauche",
  "epaule-droite",
  "dos-ornement",
  "projectile"
] as const satisfies readonly HunterOfficialSlotV181[];
export const HUNTER_OFFICIAL_VARIANTS_V181: readonly HunterOfficialVariantV181[] = Object.freeze([
  {
    "id": "biomask-necajungle-jungle-hunter-1987",
    "slot": "biomask",
    "label": "Jungle Hunter (1987)",
    "sourceTitle": "NECA · Ultimate Jungle Hunter (accessoires)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "jungle"
    }
  },
  {
    "id": "biomask-phgbase-city-hunter-1990",
    "slot": "biomask",
    "label": "City Hunter (1990)",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "city"
    }
  },
  {
    "id": "biomask-phgbase-scar-avp-2004",
    "slot": "biomask",
    "label": "Scar (AVP 2004)",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "scar"
    }
  },
  {
    "id": "biomask-phgbase-celtic-avp-2004",
    "slot": "biomask",
    "label": "Celtic (AVP 2004)",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "celtic"
    }
  },
  {
    "id": "biomask-phgbase-chopper-avp-2004",
    "slot": "biomask",
    "label": "Chopper (AVP 2004)",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "chopper"
    }
  },
  {
    "id": "biomask-phgbase-wolf-avpr-2007",
    "slot": "biomask",
    "label": "Wolf (AVPR 2007)",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "wolf"
    }
  },
  {
    "id": "biomask-phgsteam-feral-prey",
    "slot": "biomask",
    "label": "Feral (Prey)",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "feral"
    }
  },
  {
    "id": "biomask-necaother-boar-lost-tribe",
    "slot": "biomask",
    "label": "Boar (Lost Tribe)",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "boar"
    }
  },
  {
    "id": "biomask-necasnake-snake-lost-tribe",
    "slot": "biomask",
    "label": "Snake (Lost Tribe)",
    "sourceTitle": "NECA · Ultimate Snake Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-2-ultimate-snake-7-inch-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "snake"
    }
  },
  {
    "id": "biomask-phgbase-falconer",
    "slot": "biomask",
    "label": "Falconer",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "falconer"
    }
  },
  {
    "id": "biomask-phgbase-mr-black-berserker",
    "slot": "biomask",
    "label": "Mr. Black / Berserker",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "berserker"
    }
  },
  {
    "id": "biomask-phgsteam-fugitive-2018",
    "slot": "biomask",
    "label": "Fugitive (2018)",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "fugitive"
    }
  },
  {
    "id": "biomask-necadek-dek-entrainement",
    "slot": "biomask",
    "label": "Dek — entraînement",
    "sourceTitle": "NECA · Ultimate Dek Bone Bison Armor",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "dek"
    }
  },
  {
    "id": "biomask-phgbase-enforcer-etude",
    "slot": "biomask",
    "label": "Enforcer (étude)",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Coque déjà représentée dans le dépôt par une interprétation locale V62 ; fidélité 1:1 non certifiée.",
    "native": {
      "field": "biomaskId",
      "value": "enforcer"
    }
  },
  {
    "id": "biomask-phg10-default-phg",
    "slot": "biomask",
    "label": "Default (PHG)",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-eclipse",
    "slot": "biomask",
    "label": "Eclipse",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-immortal",
    "slot": "biomask",
    "label": "Immortal",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-inferno",
    "slot": "biomask",
    "label": "Inferno",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-journeyman",
    "slot": "biomask",
    "label": "Journeyman",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-nocturne",
    "slot": "biomask",
    "label": "Nocturne",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-phalanx",
    "slot": "biomask",
    "label": "Phalanx",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-plague",
    "slot": "biomask",
    "label": "Plague",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-phoenix",
    "slot": "biomask",
    "label": "Phoenix",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg10-prophet",
    "slot": "biomask",
    "label": "Prophet",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg14-wretch",
    "slot": "biomask",
    "label": "Wretch",
    "sourceTitle": "IllFonic · Patch 2.14",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-14/18974",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg14-haze",
    "slot": "biomask",
    "label": "Haze",
    "sourceTitle": "IllFonic · Patch 2.14",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-14/18974",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg14-rival",
    "slot": "biomask",
    "label": "Rival",
    "sourceTitle": "IllFonic · Patch 2.14",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-14/18974",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg28-salamander",
    "slot": "biomask",
    "label": "Salamander",
    "sourceTitle": "IllFonic · Patch 2.28",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-28/24642",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg28-mors",
    "slot": "biomask",
    "label": "Mors",
    "sourceTitle": "IllFonic · Patch 2.28",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-28/24642",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg28-foxtrot",
    "slot": "biomask",
    "label": "Foxtrot",
    "sourceTitle": "IllFonic · Patch 2.28",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-28/24642",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phg40-tank",
    "slot": "biomask",
    "label": "Tank",
    "sourceTitle": "IllFonic · Patch 2.40",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-40/28174",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-avp2010-lord-avp-2010",
    "slot": "biomask",
    "label": "Lord (AVP 2010)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-avp2010-spartan-avp-2010",
    "slot": "biomask",
    "label": "Spartan (AVP 2010)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-avp2010-stalker-demi-masque-avp-2010",
    "slot": "biomask",
    "label": "Stalker demi-masque (AVP 2010)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-avp2010-serpent-alien-avp-2010-precommande",
    "slot": "biomask",
    "label": "Serpent / Alien (AVP 2010 précommande)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-avp2010-claw-avp-2010",
    "slot": "biomask",
    "label": "Claw (AVP 2010)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-necalaser-lasershot-kenner-neca",
    "slot": "biomask",
    "label": "Lasershot (Kenner / NECA)",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-necadek-dek-bone-bison",
    "slot": "biomask",
    "label": "Dek Bone Bison",
    "sourceTitle": "NECA · Ultimate Dek Bone Bison Armor",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-necasamurai-samurai-phg-neca",
    "slot": "biomask",
    "label": "Samurai (PHG/NECA)",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-necaother-shaman-lost-tribe",
    "slot": "biomask",
    "label": "Shaman (Lost Tribe)",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-necalost-warrior-lost-tribe",
    "slot": "biomask",
    "label": "Warrior (Lost Tribe)",
    "sourceTitle": "NECA · Lost Tribe Series 6",
    "sourceUrl": "https://store.necaonline.com/blogs/news/174246983-predators-introducing-the-lost-tribe-from-our-series-6-action-figures",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-necalost-scout-lost-tribe",
    "slot": "biomask",
    "label": "Scout (Lost Tribe)",
    "sourceTitle": "NECA · Lost Tribe Series 6",
    "sourceUrl": "https://store.necaonline.com/blogs/news/174246983-predators-introducing-the-lost-tribe-from-our-series-6-action-figures",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phgfather-father-njohrr",
    "slot": "biomask",
    "label": "Father / Njohrr",
    "sourceTitle": "IllFonic · Father Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phganubis-anubis",
    "slot": "biomask",
    "label": "Anubis",
    "sourceTitle": "IllFonic · Anubis Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phgoni-oni",
    "slot": "biomask",
    "label": "Oni",
    "sourceTitle": "IllFonic · Oni Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/oni-predator-is-here/36985",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "biomask-phgjotun-jotun",
    "slot": "biomask",
    "label": "Jotun",
    "sourceTitle": "IllFonic · Jotun Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "predlocks-phg39-tank-meches-massives",
    "slot": "predlocks",
    "label": "Tank — mèches massives",
    "sourceTitle": "IllFonic · Patch 2.39",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-39/27316",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Le patch ajoute explicitement les Predlocks Tank ; sprite des mèches non présent."
  },
  {
    "id": "predlocks-phg39-exiled-teinte-de-meches",
    "slot": "predlocks",
    "label": "Exiled — teinte de mèches",
    "sourceTitle": "IllFonic · Patch 2.39",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-39/27316",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Teinte PHG dédiée Exiled, ressource locale exacte non identifiée."
  },
  {
    "id": "predlocks-phg32-mr-black-implantation-cranienne",
    "slot": "predlocks",
    "label": "Mr. Black — implantation crânienne",
    "sourceTitle": "IllFonic · Patch 2.32",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-32/25524",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-phg32-falconer-meches-de-chasse",
    "slot": "predlocks",
    "label": "Falconer — mèches de chasse",
    "sourceTitle": "IllFonic · Patch 2.32",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-32/25524",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-phgbase-wolf-meches-longues",
    "slot": "predlocks",
    "label": "Wolf — mèches longues",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-phgsteam-feral-predlocks-courtes",
    "slot": "predlocks",
    "label": "Feral — prédlocks courtes",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-phgjotun-jotun-dreadlocks-nordiques",
    "slot": "predlocks",
    "label": "Jotun — dreadlocks nordiques",
    "sourceTitle": "IllFonic · Jotun Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-phgoni-oni-dreads-de-furtivite",
    "slot": "predlocks",
    "label": "Oni — dreads de furtivité",
    "sourceTitle": "IllFonic · Oni Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/oni-predator-is-here/36985",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-necaother-elder-dreadlocks-vieillies",
    "slot": "predlocks",
    "label": "Elder — dreadlocks vieillies",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-necasnake-snake-dreadlocks-de-clan",
    "slot": "predlocks",
    "label": "Snake — dreadlocks de clan",
    "sourceTitle": "NECA · Ultimate Snake Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-2-ultimate-snake-7-inch-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-necaother-shaman-arriere-sous-cape",
    "slot": "predlocks",
    "label": "Shaman — arrière sous cape",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-necalaser-lasershot-cheveux-autour-de-loptique",
    "slot": "predlocks",
    "label": "Lasershot — cheveux autour de l'optique",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-necasamurai-samurai-coiffure-derriere-le-casque",
    "slot": "predlocks",
    "label": "Samurai — coiffure derrière le casque",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "predlocks-necadek-dek-tresses-et-meches",
    "slot": "predlocks",
    "label": "Dek — tresses et mèches",
    "sourceTitle": "NECA · Ultimate Dek Bone Bison Armor",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Forme de cheveux propre à la référence ; requiert une silhouette et des attaches arrière séparées."
  },
  {
    "id": "dreads-teinte-phg39-exiled-predlocks-teintees",
    "slot": "dreads-teinte",
    "label": "Exiled · prédlocks teintées",
    "sourceTitle": "IllFonic · Patch 2.39",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-39/27316",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peau-motif-phg08-terror",
    "slot": "peau-motif",
    "label": "Terror",
    "sourceTitle": "IllFonic · Patch 2.08",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-08/15883",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude de matière de peau locale V127/V129 déjà enregistrée, non certifiée UV/pixels 1:1. Le motif officiel par classe peut varier ; aucune nouvelle anatomie n'est créée.",
    "material": {
      "channel": "skin",
      "id": "phg-study-v127-terror"
    }
  },
  {
    "id": "peau-motif-phg08-slice",
    "slot": "peau-motif",
    "label": "Slice",
    "sourceTitle": "IllFonic · Patch 2.08",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-08/15883",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude de matière de peau locale V127/V129 déjà enregistrée, non certifiée UV/pixels 1:1. Le motif officiel par classe peut varier ; aucune nouvelle anatomie n'est créée.",
    "material": {
      "channel": "skin",
      "id": "phg-study-v127-slice"
    }
  },
  {
    "id": "peau-motif-phg08-virus",
    "slot": "peau-motif",
    "label": "Virus",
    "sourceTitle": "IllFonic · Patch 2.08",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-08/15883",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude de matière de peau locale V127/V129 déjà enregistrée, non certifiée UV/pixels 1:1. Le motif officiel par classe peut varier ; aucune nouvelle anatomie n'est créée.",
    "material": {
      "channel": "skin",
      "id": "phg-study-v127-virus"
    }
  },
  {
    "id": "peau-motif-phg39-aurora",
    "slot": "peau-motif",
    "label": "Aurora",
    "sourceTitle": "IllFonic · Patch 2.39",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-39/27316",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude de matière de peau locale V127/V129 déjà enregistrée, non certifiée UV/pixels 1:1. Le motif officiel par classe peut varier ; aucune nouvelle anatomie n'est créée.",
    "material": {
      "channel": "skin",
      "id": "phg-study-v127-aurora"
    }
  },
  {
    "id": "peau-motif-phg10-mottle",
    "slot": "peau-motif",
    "label": "Mottle",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Motif officiel nommé, souvent décliné par classe ; géométrie/UV et palette non fournies comme PNG 2D validé."
  },
  {
    "id": "peau-motif-phg10-raptor",
    "slot": "peau-motif",
    "label": "Raptor",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Motif officiel nommé, souvent décliné par classe ; géométrie/UV et palette non fournies comme PNG 2D validé."
  },
  {
    "id": "peau-motif-phg05-shatter",
    "slot": "peau-motif",
    "label": "Shatter",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Motif officiel nommé, souvent décliné par classe ; géométrie/UV et palette non fournies comme PNG 2D validé."
  },
  {
    "id": "peau-motif-phg19-waves-gator",
    "slot": "peau-motif",
    "label": "Waves (Gator)",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude de matière de peau locale V127/V129 déjà enregistrée, non certifiée UV/pixels 1:1. Le motif officiel par classe peut varier ; aucune nouvelle anatomie n'est créée.",
    "material": {
      "channel": "skin",
      "id": "phg-study-v129-gator_waves_skin"
    }
  },
  {
    "id": "peau-teinte-phg10-ivy-default",
    "slot": "peau-teinte",
    "label": "Ivy (Default)",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peau-teinte-phg10-hydra-raptor",
    "slot": "peau-teinte",
    "label": "Hydra (Raptor)",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peau-teinte-phg08-mottle-grape",
    "slot": "peau-teinte",
    "label": "Mottle Grape",
    "sourceTitle": "IllFonic · Patch 2.08",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-08/15883",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peau-teinte-phg08-mottle-dread",
    "slot": "peau-teinte",
    "label": "Mottle Dread",
    "sourceTitle": "IllFonic · Patch 2.08",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-08/15883",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude de matière de peau locale V127/V129 déjà enregistrée, non certifiée UV/pixels 1:1. Le motif officiel par classe peut varier ; aucune nouvelle anatomie n'est créée.",
    "material": {
      "channel": "skin",
      "id": "phg-study-v129-mottle_dread_skin"
    }
  },
  {
    "id": "peau-teinte-phg05-mottle-ash",
    "slot": "peau-teinte",
    "label": "Mottle Ash",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peau-teinte-phg05-raptor-putrid",
    "slot": "peau-teinte",
    "label": "Raptor Putrid",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peau-teinte-phg05-shatter-bleak",
    "slot": "peau-teinte",
    "label": "Shatter Bleak",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peau-teinte-phg05-shatter-tsunami",
    "slot": "peau-teinte",
    "label": "Shatter Tsunami",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peau-teinte-phg19-waves-gator",
    "slot": "peau-teinte",
    "label": "Waves Gator",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peinture-phg08-rise",
    "slot": "peinture",
    "label": "Rise",
    "sourceTitle": "IllFonic · Patch 2.08",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-08/15883",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peinture-phg05-ire",
    "slot": "peinture",
    "label": "Ire",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peinture-phg05-fury",
    "slot": "peinture",
    "label": "Fury",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "peinture-phg32-cicatrices-de-biomask-phg",
    "slot": "peinture",
    "label": "Cicatrices de biomask (PHG)",
    "sourceTitle": "IllFonic · Patch 2.32",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-32/25524",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "PHG propose un slot Scar séparé ; ne pas confondre avec la sculpture physique du masque."
  },
  {
    "id": "armure-teinte-phgplaystation-obsidian",
    "slot": "armure-teinte",
    "label": "Obsidian",
    "sourceTitle": "PlayStation Blog · mises à jour des teintures Predator",
    "sourceUrl": "https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#252931"
    }
  },
  {
    "id": "armure-teinte-phgplaystation-platinum",
    "slot": "armure-teinte",
    "label": "Platinum",
    "sourceTitle": "PlayStation Blog · mises à jour des teintures Predator",
    "sourceUrl": "https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#b7bcc7"
    }
  },
  {
    "id": "armure-teinte-phgplaystation-gold",
    "slot": "armure-teinte",
    "label": "Gold",
    "sourceTitle": "PlayStation Blog · mises à jour des teintures Predator",
    "sourceUrl": "https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#ba9147"
    }
  },
  {
    "id": "armure-teinte-phgplaystation-crimson",
    "slot": "armure-teinte",
    "label": "Crimson",
    "sourceTitle": "PlayStation Blog · mises à jour des teintures Predator",
    "sourceUrl": "https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#8f283c"
    }
  },
  {
    "id": "armure-teinte-phgplaystation-sage",
    "slot": "armure-teinte",
    "label": "Sage",
    "sourceTitle": "PlayStation Blog · mises à jour des teintures Predator",
    "sourceUrl": "https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#708273"
    }
  },
  {
    "id": "armure-teinte-phg19-requiem",
    "slot": "armure-teinte",
    "label": "Requiem",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#826e7c"
    }
  },
  {
    "id": "armure-teinte-phg19-nova",
    "slot": "armure-teinte",
    "label": "Nova",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#758cbd"
    }
  },
  {
    "id": "armure-teinte-phg05-paroxysm",
    "slot": "armure-teinte",
    "label": "Paroxysm",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#8b4e82"
    }
  },
  {
    "id": "armure-teinte-phg05-tyrant",
    "slot": "armure-teinte",
    "label": "Tyrant",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#826c55"
    }
  },
  {
    "id": "armure-teinte-phg05-warlord",
    "slot": "armure-teinte",
    "label": "Warlord",
    "sourceTitle": "IllFonic · Patch 2.05",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte affichable via la couche existante. Hex = interprétation de notre jeu, jamais échantillonnage officiel 1:1.",
    "tint": {
      "channel": "armor",
      "hex": "#555f73"
    }
  },
  {
    "id": "masque-teinte-phg10-obsidian",
    "slot": "masque-teinte",
    "label": "Obsidian",
    "sourceTitle": "IllFonic · Patch 1.10",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-1-10/9811",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte simulée par la forge : ni texture officielle ni teinte mesurée 1:1. Certaines éditions sont limitées à Alpha ou Samurai dans PHG.",
    "tint": {
      "channel": "biomask",
      "hex": "#252931"
    }
  },
  {
    "id": "masque-teinte-phgplaystation-platinum",
    "slot": "masque-teinte",
    "label": "Platinum",
    "sourceTitle": "PlayStation Blog · mises à jour des teintures Predator",
    "sourceUrl": "https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte simulée par la forge : ni texture officielle ni teinte mesurée 1:1. Certaines éditions sont limitées à Alpha ou Samurai dans PHG.",
    "tint": {
      "channel": "biomask",
      "hex": "#b8c0c8"
    }
  },
  {
    "id": "masque-teinte-phgplaystation-gold",
    "slot": "masque-teinte",
    "label": "Gold",
    "sourceTitle": "PlayStation Blog · mises à jour des teintures Predator",
    "sourceUrl": "https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "teinte-interpretee",
    "note": "Teinte simulée par la forge : ni texture officielle ni teinte mesurée 1:1. Certaines éditions sont limitées à Alpha ou Samurai dans PHG.",
    "tint": {
      "channel": "biomask",
      "hex": "#c3a261"
    }
  },
  {
    "id": "masque-teinte-phg19-requiem",
    "slot": "masque-teinte",
    "label": "Requiem",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude V131/V132 existante, reconstruction originale non certifiée 1:1. Appliquer uniquement à un biomask de classe Alpha/Samurai autorisée ; sinon conserver la référence sans déformer le masque.",
    "material": {
      "channel": "biomask",
      "id": "phg-study-v132-requiem"
    }
  },
  {
    "id": "masque-teinte-phg19-nova",
    "slot": "masque-teinte",
    "label": "Nova",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude V131/V132 existante, reconstruction originale non certifiée 1:1. Appliquer uniquement à un biomask de classe Alpha/Samurai autorisée ; sinon conserver la référence sans déformer le masque.",
    "material": {
      "channel": "biomask",
      "id": "phg-study-v132-nova"
    }
  },
  {
    "id": "masque-teinte-phg19-ogre",
    "slot": "masque-teinte",
    "label": "Ogre",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude V131/V132 existante, reconstruction originale non certifiée 1:1. Appliquer uniquement à un biomask de classe Alpha/Samurai autorisée ; sinon conserver la référence sans déformer le masque.",
    "material": {
      "channel": "biomask",
      "id": "phg-study-v131-alpha-ogre-biomask"
    }
  },
  {
    "id": "masque-teinte-phg19-instinct",
    "slot": "masque-teinte",
    "label": "Instinct",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude V131/V132 existante, reconstruction originale non certifiée 1:1. Appliquer uniquement à un biomask de classe Alpha/Samurai autorisée ; sinon conserver la référence sans déformer le masque.",
    "material": {
      "channel": "biomask",
      "id": "phg-study-v132-instinct"
    }
  },
  {
    "id": "masque-teinte-phg19-glypic",
    "slot": "masque-teinte",
    "label": "Glypic",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude V131/V132 existante, reconstruction originale non certifiée 1:1. Appliquer uniquement à un biomask de classe Alpha/Samurai autorisée ; sinon conserver la référence sans déformer le masque.",
    "material": {
      "channel": "biomask",
      "id": "phg-study-v132-glypic"
    }
  },
  {
    "id": "masque-teinte-phg19-tyrant",
    "slot": "masque-teinte",
    "label": "Tyrant",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude V131/V132 existante, reconstruction originale non certifiée 1:1. Appliquer uniquement à un biomask de classe Alpha/Samurai autorisée ; sinon conserver la référence sans déformer le masque.",
    "material": {
      "channel": "biomask",
      "id": "phg-study-v132-tyrant"
    }
  },
  {
    "id": "masque-teinte-phg19-warlord",
    "slot": "masque-teinte",
    "label": "Warlord",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude V131/V132 existante, reconstruction originale non certifiée 1:1. Appliquer uniquement à un biomask de classe Alpha/Samurai autorisée ; sinon conserver la référence sans déformer le masque.",
    "material": {
      "channel": "biomask",
      "id": "phg-study-v132-warlord"
    }
  },
  {
    "id": "masque-teinte-phg19-paroxysm",
    "slot": "masque-teinte",
    "label": "Paroxysm",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "note": "Étude V131/V132 existante, reconstruction originale non certifiée 1:1. Appliquer uniquement à un biomask de classe Alpha/Samurai autorisée ; sinon conserver la référence sans déformer le masque.",
    "material": {
      "channel": "biomask",
      "id": "phg-study-v132-paroxysm"
    }
  },
  {
    "id": "armure-piece-necajungle-jungle-hunter-plastron-classique",
    "slot": "armure-piece",
    "label": "Jungle Hunter — plastron classique",
    "sourceTitle": "NECA · Ultimate Jungle Hunter (accessoires)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Famille de plastron déjà dessinée localement, silhouette NECA film non certifiée.",
    "native": {
      "field": "armorStyleId",
      "value": "classic"
    }
  },
  {
    "id": "armure-piece-phgbase-city-hunter-cuirasse-asymetrique",
    "slot": "armure-piece",
    "label": "City Hunter — cuirasse asymétrique",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Base City déjà présente ; référence de nouvelles pièces à découper.",
    "native": {
      "field": "armorStyleId",
      "value": "city"
    }
  },
  {
    "id": "armure-piece-phgbase-youngblood-avp-armure-lourde",
    "slot": "armure-piece",
    "label": "Youngblood AVP — armure lourde",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Famille AVP déjà illustrée, variantes des plaques encore à fabriquer.",
    "native": {
      "field": "armorStyleId",
      "value": "avp"
    }
  },
  {
    "id": "armure-piece-phgbase-super-predator-plaques-legeres",
    "slot": "armure-piece",
    "label": "Super Predator — plaques légères",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Famille Super déjà illustrée en local.",
    "native": {
      "field": "armorStyleId",
      "value": "super"
    }
  },
  {
    "id": "armure-piece-phgsteam-feral-cuir-os-et-peau",
    "slot": "armure-piece",
    "label": "Feral — cuir, os et peau",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Famille Feral déjà dessinée ; ne remplace pas la cuirasse exacte de Prey.",
    "native": {
      "field": "armorStyleId",
      "value": "feral"
    }
  },
  {
    "id": "armure-piece-necasamurai-samurai-plaques-laquees",
    "slot": "armure-piece",
    "label": "Samurai — plaques laquées",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgsteam-viking-bronze-et-fourrure",
    "slot": "armure-piece",
    "label": "Viking — bronze et fourrure",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgvalkyrie-valkyrie-plaques-nordiques",
    "slot": "armure-piece",
    "label": "Valkyrie — plaques nordiques",
    "sourceTitle": "IllFonic · Valkyrie Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-14/18974",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgsteam-cleopatra-plaques-egyptiennes",
    "slot": "armure-piece",
    "label": "Cleopatra — plaques égyptiennes",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phganubis-anubis-casque-et-plastron",
    "slot": "armure-piece",
    "label": "Anubis — casque et plastron",
    "sourceTitle": "IllFonic · Anubis Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgsteam-exalted-silhouette-rituelle",
    "slot": "armure-piece",
    "label": "Exalted — silhouette rituelle",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgoni-oni-armure-furtive",
    "slot": "armure-piece",
    "label": "Oni — armure furtive",
    "sourceTitle": "IllFonic · Oni Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/oni-predator-is-here/36985",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgjotun-jotun-cuirasse-lourde",
    "slot": "armure-piece",
    "label": "Jotun — cuirasse lourde",
    "sourceTitle": "IllFonic · Jotun Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgfather-father-armure-dancien",
    "slot": "armure-piece",
    "label": "Father — armure d'Ancien",
    "sourceTitle": "IllFonic · Father Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phg39-exiled-tenue-de-clan",
    "slot": "armure-piece",
    "label": "Exiled — tenue de clan",
    "sourceTitle": "IllFonic · Patch 2.39",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-39/27316",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phg39-emissary-plaques-dinspiration-militaire",
    "slot": "armure-piece",
    "label": "Emissary — plaques d'inspiration militaire",
    "sourceTitle": "IllFonic · Patch 2.39",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-39/27316",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgsteam-bionic-corps-reconstruit",
    "slot": "armure-piece",
    "label": "Bionic — corps reconstruit",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgsteam-gladiator-cuirasse",
    "slot": "armure-piece",
    "label": "Gladiator — cuirasse",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgbase-pirate-cuirasse-maritime",
    "slot": "armure-piece",
    "label": "Pirate — cuirasse maritime",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgbase-amazon-tenue-de-jungle",
    "slot": "armure-piece",
    "label": "Amazon — tenue de jungle",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-phgsteam-witch-silhouette-rituelle",
    "slot": "armure-piece",
    "label": "Witch — silhouette rituelle",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-avp2010-claw-protection-legere-avp-2010",
    "slot": "armure-piece",
    "label": "Claw — protection légère (AVP 2010)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-avp2010-stalker-armure-minimaliste-avp-2010",
    "slot": "armure-piece",
    "label": "Stalker — armure minimaliste (AVP 2010)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-avp2010-spartan-armure-dancien-avp-2010",
    "slot": "armure-piece",
    "label": "Spartan — armure d'Ancien (AVP 2010)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-avp2010-lord-plaque-honorifique-avp-2010",
    "slot": "armure-piece",
    "label": "Lord — plaque honorifique (AVP 2010)",
    "sourceTitle": "AvP Galaxy · skins Aliens vs. Predator 2010 (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/",
    "media": "jeu",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-necaother-shaman-cape-textile",
    "slot": "armure-piece",
    "label": "Shaman — cape textile",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-necaother-boar-plastron-amovible-neca",
    "slot": "armure-piece",
    "label": "Boar — plastron amovible NECA",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-necaother-warrior-lost-tribe-armure-neca",
    "slot": "armure-piece",
    "label": "Warrior Lost Tribe — armure NECA",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-necadek-dek-armure-bone-bison",
    "slot": "armure-piece",
    "label": "Dek — armure Bone Bison",
    "sourceTitle": "NECA · Ultimate Dek Bone Bison Armor",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "armure-piece-necalaser-lasershot-cuirasse-kenner-neca",
    "slot": "armure-piece",
    "label": "Lasershot — cuirasse Kenner NECA",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-necaother-boar-tete-decouverte",
    "slot": "visage",
    "label": "Boar — tête découverte",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-necaother-shaman-tete-decouverte",
    "slot": "visage",
    "label": "Shaman — tête découverte",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-necasnake-snake-tete-decouverte",
    "slot": "visage",
    "label": "Snake — tête découverte",
    "sourceTitle": "NECA · Ultimate Snake Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-2-ultimate-snake-7-inch-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-necasamurai-samurai-tete-decouverte",
    "slot": "visage",
    "label": "Samurai — tête découverte",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-necajungle-jungle-hunter-tete-decouverte",
    "slot": "visage",
    "label": "Jungle Hunter — tête découverte",
    "sourceTitle": "NECA · Ultimate Jungle Hunter (accessoires)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-necadek-dek-plaque-dexpression",
    "slot": "visage",
    "label": "Dek — plaque d'expression",
    "sourceTitle": "NECA · Ultimate Dek Bone Bison Armor",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-phgsteam-feral-crane-sans-biomask",
    "slot": "visage",
    "label": "Feral — crâne sans biomask",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-phgjotun-jotun-tete-et-mandibules",
    "slot": "visage",
    "label": "Jotun — tête et mandibules",
    "sourceTitle": "IllFonic · Jotun Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-phganubis-anubis-crane-yeux-et-mandibules",
    "slot": "visage",
    "label": "Anubis — crâne, yeux et mandibules",
    "sourceTitle": "IllFonic · Anubis Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-phgbase-wolf-visage-blesse",
    "slot": "visage",
    "label": "Wolf — visage blessé",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "visage-phgfather-father-visage-dancien",
    "slot": "visage",
    "label": "Father — visage d'Ancien",
    "sourceTitle": "IllFonic · Father Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "prosthetique-phgsteam-bionic-augmentation-et-reparation",
    "slot": "prosthetique",
    "label": "Bionic — augmentation et réparation",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Silhouette Bionic officielle ; traitement par membre libre du jeu est une adaptation."
  },
  {
    "id": "prosthetique-phgjotun-jotun-main-cybernetique-de-remplacement",
    "slot": "prosthetique",
    "label": "Jotun — main cybernétique de remplacement",
    "sourceTitle": "IllFonic · Jotun Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "IllFonic atteste directement la prothèse d'une main perdue ; le côté n'est pas documenté ici."
  },
  {
    "id": "prosthetique-necalaser-lasershot-il-de-ciblage-led",
    "slot": "prosthetique",
    "label": "Lasershot — œil de ciblage LED",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "NECA confirme l'œil LED ; figurine Kenner revisitée, pas un implant ophtalmique médical Yautja prouvé."
  },
  {
    "id": "dos-necajungle-jungle-hunter-backpack-amovible",
    "slot": "dos",
    "label": "Jungle Hunter — backpack amovible",
    "sourceTitle": "NECA · Ultimate Jungle Hunter (accessoires)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "dos-necasnake-snake-dos-et-ratelier-de-trophees",
    "slot": "dos",
    "label": "Snake — dos et râtelier de trophées",
    "sourceTitle": "NECA · Ultimate Snake Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-2-ultimate-snake-7-inch-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "dos-necaother-shaman-cape-et-collier-osseux",
    "slot": "dos",
    "label": "Shaman — cape et collier osseux",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "dos-necadek-dek-harnais-bone-bison",
    "slot": "dos",
    "label": "Dek — harnais Bone Bison",
    "sourceTitle": "NECA · Ultimate Dek Bone Bison Armor",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "dos-phgbase-wolf-harnais-de-chasse-xenomorphe",
    "slot": "dos",
    "label": "Wolf — harnais de chasse Xénomorphe",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "dos-necasamurai-samurai-attaches-de-cuirasse-dorsale",
    "slot": "dos",
    "label": "Samurai — attaches de cuirasse dorsale",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "dos-necalaser-lasershot-support-de-canon-dorsal",
    "slot": "dos",
    "label": "Lasershot — support de canon dorsal",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "dos-phgfather-father-fixations-du-plastron-dancien",
    "slot": "dos",
    "label": "Father — fixations du plastron d'Ancien",
    "sourceTitle": "IllFonic · Father Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "gauntlet-necajungle-jungle-hunter-gauntlet-ouvrant",
    "slot": "gauntlet",
    "label": "Jungle Hunter — gauntlet ouvrant",
    "sourceTitle": "NECA · Ultimate Jungle Hunter (accessoires)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "gauntlet-necalaser-lasershot-bouclier-de-poignet-detachable",
    "slot": "gauntlet",
    "label": "Lasershot — bouclier de poignet détachable",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "gauntlet-phgjotun-jotun-shock-gauntlet",
    "slot": "gauntlet",
    "label": "Jotun — Shock Gauntlet",
    "sourceTitle": "IllFonic · Jotun Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "gauntlet-phgoni-oni-systeme-de-furtivite",
    "slot": "gauntlet",
    "label": "Oni — système de furtivité",
    "sourceTitle": "IllFonic · Oni Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/oni-predator-is-here/36985",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "gauntlet-necasamurai-samurai-protections-davant-bras",
    "slot": "gauntlet",
    "label": "Samurai — protections d'avant-bras",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "gauntlet-phgbase-wolf-gauntlet-de-chasse-xenomorphe",
    "slot": "gauntlet",
    "label": "Wolf — gauntlet de chasse Xénomorphe",
    "sourceTitle": "Predator: Hunting Grounds · catalogue officiel IllFonic",
    "sourceUrl": "https://predator.illfonic.com/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "gauntlet-phgsteam-feral-avant-bras-et-mecanisme-de-bouclier",
    "slot": "gauntlet",
    "label": "Feral — avant-bras et mécanisme de bouclier",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "plasmacaster-necajungle-jungle-hunter-canon-articule-blast",
    "slot": "plasmacaster",
    "label": "Jungle Hunter — canon articulé / blast",
    "sourceTitle": "NECA · Ultimate Jungle Hunter (accessoires)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "plasmacaster-necasamurai-samurai-plasmacaster-articule",
    "slot": "plasmacaster",
    "label": "Samurai — plasmacaster articulé",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "plasmacaster-necalaser-lasershot-assault-cannon-et-cable-grappin",
    "slot": "plasmacaster",
    "label": "Lasershot — assault cannon et câble grappin",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "plasmacaster-necaother-boar-canon-depaule-amovible",
    "slot": "plasmacaster",
    "label": "Boar — canon d'épaule amovible",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "plasmacaster-phgsteam-falconer-cannon-mount-et-articulations",
    "slot": "plasmacaster",
    "label": "Falconer — cannon mount et articulations",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "plasmacaster-phg39-emissary-teinte-de-plasmacaster",
    "slot": "plasmacaster",
    "label": "Emissary — teinte de plasmacaster",
    "sourceTitle": "IllFonic · Patch 2.39",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-39/27316",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "plasmacaster-phgjotun-jotun-kit-sans-plasma-avance",
    "slot": "plasmacaster",
    "label": "Jotun — kit sans plasma avancé",
    "sourceTitle": "IllFonic · Jotun Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "trophee-necajungle-jungle-hunter-crane-et-colonne",
    "slot": "trophee",
    "label": "Jungle Hunter — crâne et colonne",
    "sourceTitle": "NECA · Ultimate Jungle Hunter (accessoires)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Silhouette de trophée du jeu réutilisable, placement exact NECA non certifié.",
    "native": {
      "field": "trophyAdornmentId",
      "value": "skull-spine"
    }
  },
  {
    "id": "trophee-necasnake-snake-crane-et-colonne",
    "slot": "trophee",
    "label": "Snake — crâne et colonne",
    "sourceTitle": "NECA · Ultimate Snake Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-2-ultimate-snake-7-inch-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reuse-module",
    "note": "Représentation locale générique du crâne/colonne, non copie de figurine.",
    "native": {
      "field": "trophyAdornmentId",
      "value": "skull-spine"
    }
  },
  {
    "id": "trophee-necaother-boar-collier-de-trophees",
    "slot": "trophee",
    "label": "Boar — collier de trophées",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "trophee-necaother-shaman-crane-fendu",
    "slot": "trophee",
    "label": "Shaman — crâne fendu",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "trophee-necaother-shaman-collier-dos",
    "slot": "trophee",
    "label": "Shaman — collier d'os",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "trophee-phg19-massacre-machete-phg",
    "slot": "trophee",
    "label": "Massacre Machete (PHG)",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "trophee-phg19-russian-pernach-phg",
    "slot": "trophee",
    "label": "Russian Pernach (PHG)",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "trophee-phg19-lorenas-amorcito-phg",
    "slot": "trophee",
    "label": "Lorena's Amorcito (PHG)",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "trophee-necasamurai-samurai-sabre-honorifique",
    "slot": "trophee",
    "label": "Samurai — sabre honorifique",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "trophee-necalaser-lasershot-griffes-amovibles",
    "slot": "trophee",
    "label": "Lasershot — griffes amovibles",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-necasnake-snake-faux-double-lame",
    "slot": "arme",
    "label": "Snake — faux double lame",
    "sourceTitle": "NECA · Ultimate Snake Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-2-ultimate-snake-7-inch-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-necaother-warrior-fleau-et-hache-neca",
    "slot": "arme",
    "label": "Warrior — fléau et hache NECA",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-necaother-shaman-baton-rituel",
    "slot": "arme",
    "label": "Shaman — bâton rituel",
    "sourceTitle": "AvP Galaxy · catalogue des figurines NECA (secondaire)",
    "sourceUrl": "https://www.avpgalaxy.net/merch/neca/predator/other/",
    "media": "figurine",
    "sourceLevel": "catalogue-secondaire",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-necasamurai-samurai-katana",
    "slot": "arme",
    "label": "Samurai — katana",
    "sourceTitle": "NECA · Ultimate Samurai Predator",
    "sourceUrl": "https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-phgjotun-jotun-shock-gauntlet",
    "slot": "arme",
    "label": "Jotun — Shock Gauntlet",
    "sourceTitle": "IllFonic · Jotun Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-phgoni-oni-chain-whip",
    "slot": "arme",
    "label": "Oni — Chain Whip",
    "sourceTitle": "IllFonic · Oni Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/oni-predator-is-here/36985",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-phganubis-anubis-eye-of-ra",
    "slot": "arme",
    "label": "Anubis — Eye of Ra",
    "sourceTitle": "IllFonic · Anubis Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-phgfather-father-yautja-sword",
    "slot": "arme",
    "label": "Father — Yautja Sword",
    "sourceTitle": "IllFonic · Father Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-phgvalkyrie-valkyrie-norse-hammer",
    "slot": "arme",
    "label": "Valkyrie — Norse Hammer",
    "sourceTitle": "IllFonic · Valkyrie Predator",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-14/18974",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-phgsteam-feral-equipement-special",
    "slot": "arme",
    "label": "Feral — équipement spécial",
    "sourceTitle": "Predator: Hunting Grounds · DLC (Steam)",
    "sourceUrl": "https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-necalaser-lasershot-grappin-du-cannon",
    "slot": "arme",
    "label": "Lasershot — grappin du cannon",
    "sourceTitle": "NECA · Ultimate Lasershot Predator (Kenner)",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "arme-necadek-neca-dek-fouet-de-razor-grass",
    "slot": "arme",
    "label": "NECA Dek — fouet de razor grass",
    "sourceTitle": "NECA · Ultimate Dek Bone Bison Armor",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure",
    "media": "figurine",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence de média à décliner en véritable calque 2D avant fidélité 1:1."
  },
  {
    "id": "film-predator-1987-visage-jungle-hunter-mandibules-et-arcades",
    "slot": "visage",
    "label": "Jungle Hunter — mandibules et arcades",
    "sourceTitle": "20th Century Studios · Predator (1987)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predator-1987-dos-jungle-hunter-backpack-et-epaulieres",
    "slot": "dos",
    "label": "Jungle Hunter — backpack et épaulières",
    "sourceTitle": "20th Century Studios · Predator (1987)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predator-1987-plasmacaster-jungle-hunter-ancrages-de-larme",
    "slot": "plasmacaster",
    "label": "Jungle Hunter — ancrages de l'arme",
    "sourceTitle": "20th Century Studios · Predator (1987)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predator-1987-armure-piece-jungle-hunter-filet-et-plaques",
    "slot": "armure-piece",
    "label": "Jungle Hunter — filet et plaques",
    "sourceTitle": "20th Century Studios · Predator (1987)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predators-2010-biomask-tracker-silhouette-de-masque",
    "slot": "biomask",
    "label": "Tracker — silhouette de masque",
    "sourceTitle": "20th Century Studios · Predators (2010)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predators",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predators-2010-dos-falconer-module-associe-au-faucon",
    "slot": "dos",
    "label": "Falconer — module associé au faucon",
    "sourceTitle": "20th Century Studios · Predators (2010)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predators",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predators-2010-armure-piece-berserker-plastron-et-epaules",
    "slot": "armure-piece",
    "label": "Berserker — plastron et épaules",
    "sourceTitle": "20th Century Studios · Predators (2010)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predators",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predators-2010-visage-classic-captive-tete-decouverte",
    "slot": "visage",
    "label": "Classic Captive — tête découverte",
    "sourceTitle": "20th Century Studios · Predators (2010)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predators",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-avp-2004-armure-piece-celtic-plastron-depreuve",
    "slot": "armure-piece",
    "label": "Celtic — plastron d'épreuve",
    "sourceTitle": "20th Century Studios · Alien vs. Predator (2004)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-avp-2004-armure-piece-chopper-lame-et-protection-de-bras",
    "slot": "armure-piece",
    "label": "Chopper — lame et protection de bras",
    "sourceTitle": "20th Century Studios · Alien vs. Predator (2004)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-avp-2004-peinture-scar-marque-de-sang-acide",
    "slot": "peinture",
    "label": "Scar — marque de sang acide",
    "sourceTitle": "20th Century Studios · Alien vs. Predator (2004)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-avp-2004-visage-ancien-visage-sans-biomask",
    "slot": "visage",
    "label": "Ancien — visage sans biomask",
    "sourceTitle": "20th Century Studios · Alien vs. Predator (2004)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-avpr-2007-visage-wolf-visage-endommage",
    "slot": "visage",
    "label": "Wolf — visage endommagé",
    "sourceTitle": "20th Century Studios · AVP Requiem (2007)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/aliens-vs-predator-requiem",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-avpr-2007-biomask-wolf-usure-et-degats-du-casque",
    "slot": "biomask",
    "label": "Wolf — usure et dégâts du casque",
    "sourceTitle": "20th Century Studios · AVP Requiem (2007)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/aliens-vs-predator-requiem",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-avpr-2007-dos-wolf-armure-dorsale-et-support",
    "slot": "dos",
    "label": "Wolf — armure dorsale et support",
    "sourceTitle": "20th Century Studios · AVP Requiem (2007)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/aliens-vs-predator-requiem",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-avpr-2007-gauntlet-wolf-outils-dextermination",
    "slot": "gauntlet",
    "label": "Wolf — outils d'extermination",
    "sourceTitle": "20th Century Studios · AVP Requiem (2007)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/aliens-vs-predator-requiem",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predator-2018-armure-piece-fugitive-plaques-darmure",
    "slot": "armure-piece",
    "label": "Fugitive — plaques d'armure",
    "sourceTitle": "20th Century Studios · The Predator (2018)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/the-predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predator-2018-visage-assassin-morphologie-augmentee",
    "slot": "visage",
    "label": "Assassin — morphologie augmentée",
    "sourceTitle": "20th Century Studios · The Predator (2018)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/the-predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-predator-2018-dos-assassin-carapace-dorsale",
    "slot": "dos",
    "label": "Assassin — carapace dorsale",
    "sourceTitle": "20th Century Studios · The Predator (2018)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/the-predator",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-prey-2022-biomask-feral-masque-en-materiaux-organiques",
    "slot": "biomask",
    "label": "Feral — masque en matériaux organiques",
    "sourceTitle": "20th Century Studios · Prey (2022)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/prey",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-prey-2022-visage-feral-tete-et-mandibules",
    "slot": "visage",
    "label": "Feral — tête et mandibules",
    "sourceTitle": "20th Century Studios · Prey (2022)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/prey",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-prey-2022-gauntlet-feral-bouclier-de-bras",
    "slot": "gauntlet",
    "label": "Feral — bouclier de bras",
    "sourceTitle": "20th Century Studios · Prey (2022)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/prey",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-prey-2022-armure-piece-feral-cuir-et-os",
    "slot": "armure-piece",
    "label": "Feral — cuir et os",
    "sourceTitle": "20th Century Studios · Prey (2022)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/prey",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-kok-2025-biomask-chasseur-viking-masque",
    "slot": "biomask",
    "label": "Chasseur viking — masque",
    "sourceTitle": "20th Century Studios · Killer of Killers (2025)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator-killer-of-killers",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-kok-2025-biomask-chasseur-feodal-masque",
    "slot": "biomask",
    "label": "Chasseur féodal — masque",
    "sourceTitle": "20th Century Studios · Killer of Killers (2025)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator-killer-of-killers",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-kok-2025-visage-warlord-morphologie-et-crete",
    "slot": "visage",
    "label": "Warlord — morphologie et crête",
    "sourceTitle": "20th Century Studios · Killer of Killers (2025)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator-killer-of-killers",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-kok-2025-armure-piece-gardes-darene-protections",
    "slot": "armure-piece",
    "label": "Gardes d'arène — protections",
    "sourceTitle": "20th Century Studios · Killer of Killers (2025)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator-killer-of-killers",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-badlands-2025-visage-dek-traits-et-plaques-faciales",
    "slot": "visage",
    "label": "Dek — traits et plaques faciales",
    "sourceTitle": "20th Century Studios · Predator: Badlands (2025)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator-badlands/",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-badlands-2025-armure-piece-dek-armure-et-accessoires",
    "slot": "armure-piece",
    "label": "Dek — armure et accessoires",
    "sourceTitle": "20th Century Studios · Predator: Badlands (2025)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator-badlands/",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-badlands-2025-dos-dek-harnais-et-equipements-dorsaux",
    "slot": "dos",
    "label": "Dek — harnais et équipements dorsaux",
    "sourceTitle": "20th Century Studios · Predator: Badlands (2025)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator-badlands/",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "film-badlands-2025-biomask-kwei-casque-et-silhouette",
    "slot": "biomask",
    "label": "Kwei — casque et silhouette",
    "sourceTitle": "20th Century Studios · Predator: Badlands (2025)",
    "sourceUrl": "https://www.20thcenturystudios.com/movies/predator-badlands/",
    "media": "film",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "reference-a-illustrer",
    "note": "Référence cinématographique à relever sur des plans précis (face, profil, dos) : aucun nouveau sprite validé n'est encore lié à ce choix."
  },
  {
    "id": "official-v181-peinture-warpaint-phg-waves",
    "slot": "peinture",
    "label": "Warpaint PHG — Waves",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Warpaint officiel de biomask distinct des motifs de peau ; formes et UV exacts non intégrés, voir registre PHG V141.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-peinture-warpaint-phg-sun",
    "slot": "peinture",
    "label": "Warpaint PHG — Sun",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Warpaint officiel de biomask distinct des motifs de peau ; formes et UV exacts non intégrés, voir registre PHG V141.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-peinture-warpaint-phg-erode",
    "slot": "peinture",
    "label": "Warpaint PHG — Erode",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Warpaint officiel de biomask distinct des motifs de peau ; formes et UV exacts non intégrés, voir registre PHG V141.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-peinture-warpaint-phg-cortex",
    "slot": "peinture",
    "label": "Warpaint PHG — Cortex",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Warpaint officiel de biomask distinct des motifs de peau ; formes et UV exacts non intégrés, voir registre PHG V141.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-peinture-warpaint-phg-retch",
    "slot": "peinture",
    "label": "Warpaint PHG — Retch",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Warpaint officiel de biomask distinct des motifs de peau ; formes et UV exacts non intégrés, voir registre PHG V141.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-peinture-warpaint-phg-attend",
    "slot": "peinture",
    "label": "Warpaint PHG — Attend",
    "sourceTitle": "IllFonic · Patch 2.19",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Warpaint officiel de biomask distinct des motifs de peau ; formes et UV exacts non intégrés, voir registre PHG V141.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-biomask-mr-black-forme-exacte-de-masque-phg",
    "slot": "biomask",
    "label": "Mr Black — forme exacte de masque PHG",
    "sourceTitle": "IllFonic · Patch 2.19 / registre V141",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Géométrie PHG nommée dans le registre V141 ; aucun asset 1:1 de cette géométrie n'est certifié.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-biomask-city-hunter-rebreather-phg",
    "slot": "biomask",
    "label": "City Hunter — Rebreather PHG",
    "sourceTitle": "IllFonic · Patch 2.19 / registre V141",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Géométrie PHG nommée dans le registre V141 ; aucun asset 1:1 de cette géométrie n'est certifié.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-biomask-saber-dutch-shoulder-pauldron-biomask-phg",
    "slot": "biomask",
    "label": "Saber (Dutch Shoulder Pauldron) — biomask PHG",
    "sourceTitle": "IllFonic · Patch 2.19 / registre V141",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Géométrie PHG nommée dans le registre V141 ; aucun asset 1:1 de cette géométrie n'est certifié.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-arme-exalted-dual-swords",
    "slot": "arme",
    "label": "Exalted — Dual Swords",
    "sourceTitle": "IllFonic · Exalted Predator (2025)",
    "sourceUrl": "https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Armes jumelles de la sortie Exalted, sprites et gameplay manquants.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-arme-witch-drone",
    "slot": "arme",
    "label": "Witch — drone",
    "sourceTitle": "IllFonic · Witch Predator (2025)",
    "sourceUrl": "https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "Drone PHG de la Witch, sprites de gadget et animation de fonctionnement manquants.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "official-v181-predlocks-exalted-implantation-des-dreadlocks",
    "slot": "predlocks",
    "label": "Exalted — implantation des dreadlocks",
    "sourceTitle": "IllFonic · Exalted Predator (2025)",
    "sourceUrl": "https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "note": "L'étude de surface Exalted V113 existante ne reproduit pas la coiffure ni les mèches physiques.",
    "integration": "reference-a-illustrer"
  },
  {
    "id": "dreads-teinte-phg40-tank-surface-etude-v129",
    "slot": "dreads-teinte",
    "label": "Tank — étude de surface V129 (sans géométrie Tank)",
    "sourceTitle": "IllFonic · Patch 2.40 / étude V129 du dépôt",
    "sourceUrl": "https://forum.predator.illfonic.com/t/patch-notes-2-40/28174",
    "media": "jeu",
    "sourceLevel": "editeur-ou-fabricant",
    "integration": "etude-materiau-local",
    "material": {
      "channel": "dreads",
      "id": "phg-study-v129-tank_predlock_surface"
    },
    "note": "Matériau de la surface des mèches intégré localement, mais **pas** les dreadlocks Tank sculptées. Le style Tank complet reste reference-a-illustrer."
  },
  ...HUNTER_OFFICIAL_ADDITIONS_V182,
  ...HUNTER_OFFICIAL_ADDITIONS_V183,
  ...HUNTER_OFFICIAL_ADDITIONS_V184,
  ...HUNTER_OFFICIAL_ADDITIONS_V185,
  ...HUNTER_OFFICIAL_ADDITIONS_V186,
  ...HUNTER_OFFICIAL_CITY_CASTER_V259,
  ...HUNTER_OFFICIAL_CITY_SUPPORT_V261
]);

/**
 * Existing V131/V132 mask studies are applicable only to their original
 * Alpha/Samurai class proxy. An incompatible selection stays reference-only.
 */
export function officialMaterialAvailableV181(
  appearance: HunterAppearance, variant: HunterOfficialVariantV181,
): boolean {
  if (!variant.material) return false;
  const material = getChromaticMaterialV113(variant.material.channel, variant.material.id);
  if (!material?.src || material.status !== "integrated") return false;
  if (variant.material.channel !== "biomask") return true;
  return variant.material.id === PHG_OGRE_BIOMASK_ID_V131
    ? alphaMaskEligibleV131(appearance)
    : maskMaterialAllowedV132(appearance, variant.material.id);
}

/**
 * A film-tied toy is still evidence for that licensed TOY's accessories, not
 * automatic proof of on-screen film canon. Preserve explicit cut/comic/crossover
 * evidence, then classify all older V181/V182 entries by the medium of origin.
 */
export type HunterOfficialContinuityV184 =
  | NonNullable<HunterOfficialVariantV181["continuityV183"]>
  | "licensed-figure";

export function hunterOfficialContinuityV184(
  entry: HunterOfficialVariantV181,
): HunterOfficialContinuityV184 {
  if (entry.continuityV183) return entry.continuityV183;
  if (entry.media === "film") return "screen-film";
  if (entry.media === "jeu") return "licensed-game";
  return "licensed-figure";
}

export const HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181: readonly HunterOfficialVariantV181[] =
  HUNTER_OFFICIAL_VARIANTS_V181.map((record): HunterOfficialVariantV181 => {
    if ((record.slot !== "biomask" && record.slot !== "masque-accessoire") || record.native) return record;
    const edition = EQUIPPABLE_BIOMASK_EDITIONS.find(item =>
      (item.edition === "jeu" || item.edition === "archive-b") && item.officialIds?.includes(record.id));
    if (!edition) return record;
    return {
      ...record,
      integration: "reuse-module",
      native: { field: "biomaskId", value: edition.key },
      note: "Face illustrée et équipable ; fidélité 1:1 non certifiée. Les sources, les vues reconstituées et les réserves artistiques sont détaillées dans le tiroir Masque.",
    };
  });

export function officialVariantsOfSlotV181(slot: HunterOfficialSlotV181): HunterOfficialVariantV181[] {
  return HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.filter(item => item.slot === slot);
}

export function officialVariantByIdV181(id: unknown): HunterOfficialVariantV181 | null {
  if (typeof id !== "string") return null;
  return HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.find(item => item.id === id) ?? null;
}

export function normalizeOfficialSelectionsV181(source: unknown): HunterAppearance["officialSelectionsV181"] {
  if (!source || typeof source !== "object" || Array.isArray(source)) return undefined;
  const raw = source as Record<string, unknown>;
  const valid: NonNullable<HunterAppearance["officialSelectionsV181"]> = {};
  for (const slot of HUNTER_OFFICIAL_SLOTS_V181) {
    const selected = officialVariantByIdV181(raw[slot]);
    if (selected && selected.slot === slot) valid[slot] = selected.id;
  }
  return Object.keys(valid).length ? valid : undefined;
}

/**
 * Apply a reference through the already-existing durable save callback.
 * Missing art NEVER replaces the active sprite with an unrelated official likeness.
 * Exact V250 source links, reuse-module and explicit palette studies modify rendered modules.
 */
export function applyHunterOfficialVariantV181(
  appearance: HunterAppearance, id: string, arsenalModelId?: string,
): HunterAppearance {
  const variant = officialVariantByIdV181(id);
  if (!variant) return appearance;
  if (arsenalModelId !== undefined) return applyHunterOfficialArsenalV251(appearance, variant, arsenalModelId);
  if (feralBackpackReferenceV253(id)) return selectFeralBackpackV253(appearance, id);
  if (feralMedicompReferenceV258(id)) return selectFeralMedicompV258(appearance, id);
  if (hunterOfficialEquipmentV258(id)) return selectHunterOfficialEquipmentV258(appearance, id);
  if (hunterOfficialModularPartV250(id)) return applyHunterOfficialModularPartV250(appearance, id);
  const refs = { ...(appearance.officialSelectionsV181 ?? {}), [variant.slot]: variant.id };
  const nativeBody = prepareHunterOfficialNativeBodyV251(appearance, variant);
  const next: HunterAppearance = { ...nativeBody, presetId: "custom", officialSelectionsV181: refs };
  if (variant.native) {
    if (variant.native.field === "biomaskId") {
      next.biomaskId = variant.native.value as HunterAppearance["biomaskId"];
      const chromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
      // Preserve Alpha/Samurai class provenance *before* switching the preset to custom.
      chromatics.maskOriginId = maskOriginForCustomizationV135(appearance);
      next.chromaticsV113 = chromatics;
    }
    if (variant.native.field === "dreadStyleId") next.dreadStyleId = variant.native.value as HunterAppearance["dreadStyleId"];
    if (variant.native.field === "armorStyleId") next.armorStyleId = variant.native.value as HunterAppearance["armorStyleId"];
    if (variant.native.field === "trophyAdornmentId") next.trophyAdornmentId = variant.native.value as HunterAppearance["trophyAdornmentId"];
  }
  if (variant.material && officialMaterialAvailableV181(appearance, variant)) {
    const chromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
    chromatics.maskOriginId = maskOriginForCustomizationV135(appearance);
    const targets = {
      biomask: { material: "maskMaterialId", color: "maskHex", piece: "biomask" },
      skin: { material: "skinMaterialId", color: "skinHex", piece: "skin" },
      dreads: { material: "dreadMaterialId", color: "dreadHex", piece: "dreads" },
    } as const;
    const target = targets[variant.material.channel];
    chromatics[target.material] = variant.material.id;
    chromatics[target.color] = null;
    next.chromaticsV113 = chromatics;
    const oldPiece = appearance.piecesV146?.[target.piece];
    if (oldPiece?.primary) {
      next.piecesV146 = {
        ...(appearance.piecesV146 ?? {}),
        [target.piece]: { ...oldPiece, primary: null },
      };
    }
  }
  if (variant.tint) {
    const chromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
    chromatics.maskOriginId = maskOriginForCustomizationV135(appearance);
    const cfg = {
      armor: { color: "armorHex", material: "armorMaterialId", piece: "chest" },
      biomask: { color: "maskHex", material: "maskMaterialId", piece: "biomask" },
      skin: { color: "skinHex", material: "skinMaterialId", piece: "skin" },
      dreads: { color: "dreadHex", material: "dreadMaterialId", piece: "dreads" },
    } as const;
    const target = cfg[variant.tint.channel];
    chromatics[target.color] = variant.tint.hex;
    chromatics[target.material] = null;
    next.chromaticsV113 = chromatics;
    // A V146 per-piece primary would otherwise mask the pigment: update only
    // the intended piece without removing a secondary colour or earned mark.
    const prev = appearance.piecesV146?.[target.piece];
    next.piecesV146 = {
      ...(appearance.piecesV146 ?? {}),
      [target.piece]: {
        primary: variant.tint.hex,
        secondary: prev?.secondary ?? null,
        accent: prev?.accent ?? null,
        light: prev?.light ?? null,
        ...(prev?.finish ? { finish: prev.finish } : {}),
      },
    };
    if (variant.tint.channel === "armor") {
      // Existing armor also has shoulder and belts; never claim one uniform
      // material is a pixel-exact shader of a specific PHG class.
      const previous = appearance.piecesV146?.shoulder;
      next.piecesV146 = { ...(next.piecesV146 ?? {}), shoulder: {
        primary: variant.tint.hex,
        secondary: previous?.secondary ?? null,
        accent: previous?.accent ?? null,
        light: previous?.light ?? null,
        ...(previous?.finish ? { finish: previous.finish } : {}),
      } };
    }
  }
  return next;
}
