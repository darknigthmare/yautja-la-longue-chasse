/**
 * V183 equipment assemblies gather individually sourced appearance references
 * into user-selectable look recipes. These are NOT completed sprites or gameplay
 * loadouts, and the selection never equips weapons not present in the save.
 */
import type { HunterAppearance, HunterOfficialSlotV181 } from "./types";
import { applyHunterOfficialVariantV181, officialVariantByIdV181 } from "./hunterOfficialVariantsV181";
import { HUNTER_OFFICIAL_ASSEMBLIES_V184 } from "./hunterOfficialAssembliesV184";

export interface HunterOfficialAssemblyV183 {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly partIds: readonly string[];
  readonly continuity: string;
  readonly sourceUrl: string;
  /** Slots cleared atomically for mutually exclusive attachments. */
  readonly exclusiveSlots?: readonly HunterOfficialSlotV181[];
}

export const HUNTER_OFFICIAL_ASSEMBLIES_V183: readonly HunterOfficialAssemblyV183[] =
  Object.freeze([
  {
    "id": "kwei-ultimate",
    "label": "Kwei — Badlands, kit NECA",
    "description": "Bouclier, faceplates, mains et épée rétractable/déployée ; fiches à illustrer.",
    "partIds": [
      "v182-kwei-faceplates-kwei-plaques-d-expression-interchangeables",
      "v182-kwei-masque-accessoire-kwei-plaque-de-biomask-amovible",
      "v182-kwei-main-alternative-kwei-mains-alternatives",
      "v182-kwei-arme-secondaire-kwei-epee-yautja-repliee",
      "v182-kwei-arme-kwei-epee-yautja-deployee",
      "v182-kwei-gadget-kwei-jouet-yautja",
      "v182-kwei-bouclier-kwei-bouclier"
    ],
    "continuity": "licensed-figure",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-kwei-predator-deks-brother-7-inch-scale-action-figure"
  },
  {
    "id": "dek-bone-bison",
    "label": "Dek — armure Bone Bison",
    "description": "Gauntlet, masques, plaques faciales, whip organique et Squirt ; sprites encore absents.",
    "partIds": [
      "v182-dek-gauntlet-dek-gauntlet-a-bec-de-vautour",
      "v182-dek-masque-accessoire-dek-masque-bone-bison-amovible",
      "v182-dek-faceplates-dek-plaques-d-expression",
      "v182-dek-arme-secondaire-dek-fouet-razor-grass-enroule",
      "v182-dek-arme-dek-fouet-razor-grass-deploye",
      "v182-dek-gadget-dek-squirt"
    ],
    "continuity": "licensed-figure",
    "sourceUrl": "https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure"
  },
  {
    "id": "stone-heart",
    "label": "Stone Heart — cyberstructure Borgia",
    "description": "Géométrie bio-cyber, mandibules, yeux/LED, torse, dos et lames à reproduire.",
    "partIds": [
      "v182-stone-mandibules-stone-heart-mandibules-interchangeables",
      "v182-stone-tete-alternative-stone-heart-tete-illuminee-led",
      "v182-stone-plastron-stone-heart-plastron-lumineux",
      "v182-stone-armure-dos-stone-heart-module-dorsal-lumineux",
      "v182-stone-lames-poignet-stone-heart-blades-deployees-a-enficher",
      "v182-stone-main-alternative-stone-heart-mains-ouvertes-et-fermees",
      "v182-stone-anatomie-stone-heart-geometrie-de-cyborg-borgia"
    ],
    "continuity": "licensed-figure",
    "sourceUrl": "https://store.necaonline.com/products/predator-7-scale-action-figure-concrete-jungle-stone-heart-predator"
  },
  {
    "id": "viper-serpent-clan",
    "label": "Viper — lames bilatérales",
    "description": "Deux montures indépendantes gauche/droite, tête et mains NECA.",
    "partIds": [
      "v182-viper-bras-gauche-viper-gauntlet-lame-gauche",
      "v182-viper-bras-droit-viper-gauntlet-lame-droit",
      "v182-viper-masque-accessoire-viper-biomask-amovible",
      "v182-viper-main-alternative-viper-deux-jeux-de-mains",
      "v182-viper-anatomie-viper-silhouette-serpent-clan"
    ],
    "continuity": "licensed-figure",
    "sourceUrl": "https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12"
  },
  {
    "id": "clan-leader-shoulders",
    "label": "Clan Leader — tentacules sur épaules",
    "description": "Montage des tentacules sur épaules sans attache simultanée aux poignets.",
    "partIds": [
      "v182-clan-epaule-gauche-clan-leader-tentacules-fixables-a-l-epaule-gauche",
      "v182-clan-epaule-droite-clan-leader-tentacules-fixables-a-l-epaule-droite",
      "v182-clan-masque-accessoire-clan-leader-casque-amovible",
      "v182-clan-arme-clan-leader-baton-unique",
      "v182-clan-anatomie-clan-leader-corpulence-geante-kenner"
    ],
    "continuity": "licensed-figure",
    "sourceUrl": "https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader",
    "exclusiveSlots": [
      "bras-gauche",
      "bras-droit"
    ]
  },
  {
    "id": "clan-leader-wrists",
    "label": "Clan Leader — tentacules aux poignets",
    "description": "Montage alternatif sur les deux poignets (pas une deuxième paire de tentacules).",
    "partIds": [
      "v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche",
      "v182-clan-bras-droit-clan-leader-tentacules-au-poignet-droit",
      "v182-clan-masque-accessoire-clan-leader-casque-amovible",
      "v182-clan-arme-clan-leader-baton-unique",
      "v182-clan-anatomie-clan-leader-corpulence-geante-kenner"
    ],
    "continuity": "licensed-figure",
    "sourceUrl": "https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader",
    "exclusiveSlots": [
      "epaule-gauche",
      "epaule-droite"
    ]
  },
  {
    "id": "golden-angel",
    "label": "Golden Angel — 1718 (Greyback)",
    "description": "Trois têtes, trophées, canon, fourreau dorsal, lame et pistolet à silex.",
    "partIds": [
      "v182-golden-tete-alternative-golden-angel-trois-tetes",
      "v182-golden-main-alternative-golden-angel-mains-de-ceremonie",
      "v182-golden-trophee-golden-angel-collier-de-trophees",
      "v182-golden-arme-secondaire-golden-angel-smart-disc",
      "v182-golden-plasmacaster-golden-angel-canon-d-epaule",
      "v182-golden-dos-ornement-golden-angel-fourreau-dorsal",
      "v182-golden-arme-golden-angel-epee",
      "v182-golden-gadget-golden-angel-pistolet-a-silex"
    ],
    "continuity": "licensed-figure",
    "sourceUrl": "https://store.necaonline.com/blogs/toy-fair/toy-fair-2018-day-2-reveals-action-figures-from-aliens-series-13-alien-vs-predator-arcade-more"
  },
  {
    "id": "ahab-ultimate",
    "label": "Ahab — chasseur d’Engineer",
    "description": "Engineer Gun tenue et fixée au dos, trophée d'Engineer, cape, gauntlet deux lames.",
    "partIds": [
      "v183-ahab-arme-ahab-engineer-gun-tenue-en-main",
      "v183-ahab-dos-ornement-ahab-support-dorsal-pour-engineer-gun",
      "v183-ahab-trophee-ahab-crane-d-engineer",
      "v183-ahab-armure-piece-ahab-pagne-et-jupe-d-armure",
      "v183-ahab-bras-droit-ahab-gauntlet-droit-ultimate",
      "v183-ahab-lames-poignet-ahab-gauntlet-a-2-lames",
      "v183-ahab-armure-dos-ahab-cape-textile",
      "v183-ahab-main-alternative-ahab-mains-alternatives",
      "v183-ahab-gadget-ahab-spear"
    ],
    "continuity": "comic-expanded",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1"
  },
  {
    "id": "city-ultimate",
    "label": "City Hunter Ultimate — accessoires 1990",
    "description": "Deux têtes, gauntlet ouvrant, lance-filet, crâne ensanglanté et lance 2 états.",
    "partIds": [
      "v183-city-tete-alternative-city-hunter-deux-tetes-interchangeables",
      "v183-city-main-alternative-city-hunter-cinq-mains-alternatives",
      "v183-city-trophee-city-hunter-crane-ensanglante-avec-colonne",
      "v183-city-gauntlet-city-hunter-gauntlet-ouvrant",
      "v183-city-gadget-city-hunter-lance-filet-amovible",
      "v183-city-plasmacaster-city-hunter-effet-d-explosion-du-canon",
      "v183-city-arme-secondaire-city-hunter-lance-repliee",
      "v183-city-arme-city-hunter-lance-deployee"
    ],
    "continuity": "screen-film",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-predator-2-ultimate-city-hunter-action-figure"
  },
  {
    "id": "fugitive-lab",
    "label": "Fugitive — évasion du laboratoire",
    "description": "Biomask LED/endommagé, tête découverte, shuriken, rifle et mains.",
    "partIds": [
      "v183-fugitive-tete-alternative-fugitive-lab-escape-bouche-fermee-sans-masque",
      "v183-fugitive-masque-accessoire-fugitive-lab-escape-masque-yeux-rouges-led",
      "v183-fugitive-faceplates-fugitive-lab-escape-biomask-endommage",
      "v183-fugitive-main-alternative-fugitive-lab-escape-cinq-mains",
      "v183-fugitive-arme-secondaire-fugitive-lab-escape-shuriken",
      "v183-fugitive-arme-fugitive-lab-escape-rifle"
    ],
    "continuity": "screen-film",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-laurie-strode-ultimate-lab-escape-predator-karate-kid-assortment-and-tournament-2-pack-and-ultra-deluxe-crash-1"
  },
  {
    "id": "armored-assassin",
    "label": "Assassin — exoskin blindée",
    "description": "Corps blindé, tête et mains alternées, lames détachables et wrist cannon.",
    "partIds": [
      "v183-assassin-anatomie-assassin-carapace-blindee-exoskin",
      "v183-assassin-tete-alternative-assassin-deux-tetes",
      "v183-assassin-main-alternative-assassin-deux-jeux-de-mains",
      "v183-assassin-lames-poignet-assassin-wristblade-amovible",
      "v183-assassin-gauntlet-assassin-wrist-cannon-amovible",
      "v183-assassin-plastron-assassin-cuirasse-biologique",
      "v183-assassin-armure-dos-assassin-carapace-dorsale-blindee"
    ],
    "continuity": "screen-film",
    "sourceUrl": "https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure"
  },
  {
    "id": "emissary-one",
    "label": "Emissary #1 — scènes supprimées",
    "description": "Variante jamais montrée dans le montage cinéma, accessoires NECA.",
    "partIds": [
      "v183-emissary1-tete-alternative-emissary-1-tetes-masquee-et-demasquee",
      "v183-emissary1-main-alternative-emissary-1-deux-paires-de-mains",
      "v183-emissary1-arme-emissary-1-rifle",
      "v183-emissary1-armure-piece-emissary-1-protections-de-terrain"
    ],
    "continuity": "screen-deleted",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-1-4-scale-tmnt-shredder-ultimate-emissary-predator-1-godzilla-king-of-the-monsters-mothra-and-ultimate-dancing-clown-pennywise"
  },
  {
    "id": "emissary-two",
    "label": "Emissary #2 — scènes supprimées",
    "description": "Deuxième variante distincte du montage cinéma, accessoires NECA.",
    "partIds": [
      "v183-emissary2-tete-alternative-emissary-2-tetes-masquee-et-demasquee",
      "v183-emissary2-main-alternative-emissary-2-deux-paires-de-mains",
      "v183-emissary2-arme-emissary-2-rifle",
      "v183-emissary2-armure-piece-emissary-2-protections-de-terrain"
    ],
    "continuity": "screen-deleted",
    "sourceUrl": "https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-emissary-predator-3"
  },
  {
    "id": "sinestro-crossover",
    "label": "Sinestro Corps — crossover DC/Dark Horse",
    "description": "Crossover distinct des films : power ring, armes et backpack amovible.",
    "partIds": [
      "v183-sinestro-tete-alternative-sinestro-corps-predator-deux-tetes",
      "v183-sinestro-dos-ornement-sinestro-corps-predator-backpack-detachable",
      "v183-sinestro-main-alternative-sinestro-corps-predator-mains-alternatives",
      "v183-sinestro-arme-sinestro-corps-predator-sword",
      "v183-sinestro-arme-secondaire-sinestro-corps-predator-spear",
      "v183-sinestro-gadget-sinestro-corps-predator-anneau-de-pouvoir",
      "v183-sinestro-armure-piece-sinestro-corps-predator-armure-de-corps"
    ],
    "continuity": "crossover",
    "sourceUrl": "https://store.necaonline.com/blogs/news/nycc-2019-convention-exclusives-complete-roundup-and-pre-sale-details-1"
  },
  ...HUNTER_OFFICIAL_ASSEMBLIES_V184
]);

export function officialAssemblyByIdV183(id: unknown): HunterOfficialAssemblyV183 | null {
  return typeof id === "string"
    ? HUNTER_OFFICIAL_ASSEMBLIES_V183.find(assembly => assembly.id === id) ?? null
    : null;
}

/** Apply all look references in one atomic save commit, preserving other slots. */
export function applyHunterOfficialAssemblyV183(
  appearance: HunterAppearance, assemblyId: string,
): HunterAppearance {
  const assembly = officialAssemblyByIdV183(assemblyId);
  if (!assembly) return appearance;
  let changed = appearance;
  // One tentacle set can attach at shoulders OR wrists; applying a preset
  // clears incompatible mount slots in this single save transaction.
  if (assembly.exclusiveSlots?.length) {
    const existing = { ...(appearance.officialSelectionsV181 ?? {}) };
    for (const slot of assembly.exclusiveSlots) delete existing[slot];
    changed = {
      ...appearance,
      officialSelectionsV181: Object.keys(existing).length ? existing : undefined,
    };
  }
  for (const partId of assembly.partIds) {
    if (!officialVariantByIdV181(partId)) return appearance;
    changed = applyHunterOfficialVariantV181(changed, partId);
  }
  return changed;
}

export function officialAssemblyCompletionV183(
  appearance: HunterAppearance, assemblyId: string,
): { matched: number; total: number } {
  const assembly = officialAssemblyByIdV183(assemblyId);
  if (!assembly) return { matched: 0, total: 0 };
  const matched = assembly.partIds.filter(partId => {
    const variant = officialVariantByIdV181(partId);
    return variant && appearance.officialSelectionsV181?.[variant.slot] === variant.id;
  }).length;
  return { matched, total: assembly.partIds.length };
}
