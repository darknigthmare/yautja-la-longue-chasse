import type { HunterOfficialVariantV181 } from "./hunterOfficialVariantsV181";

/** The City body and its two fixed pieces already exist in producedArsenal.
 * This catalogue record exposes their exact source ID; it does not add a
 * weapon, unlock, firing profile or an undocumented City shoulder mount. */
export const HUNTER_OFFICIAL_CITY_CASTER_V259: readonly HunterOfficialVariantV181[] = Object.freeze([
  {
    id: "city-plasma-caster-reference",
    slot: "plasmacaster",
    label: "City Hunter — plasmacaster de Predator 2",
    sourceTitle: "Hollywood Collectibles Group · réplique Predator 2 (catalogue Sideshow)",
    sourceUrl: "https://www.sideshow.com/collectibles/predator-predator-2-plasmacaster-hollywood-collectibles-group-913348",
    media: "figurine",
    sourceLevel: "catalogue-secondaire",
    integration: "reference-a-illustrer",
    continuityV183: "licensed-figure",
    note: "Canon City illustré et raccordé à l’arsenal existant : corps et bouche séparés à joint fixe. Référence HCG distribuée par Sideshow, distincte du canon Jungle et de l’effet de tir NECA. Le support articulé City n’est pas montré dans cette référence et reste à produire ; le montage générique du jeu n’est pas une reproduction certifiée. Asset généré, profil et fidélité 1:1 à valider.",
  },
]);
