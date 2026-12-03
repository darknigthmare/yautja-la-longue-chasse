/**
 * V184: official PHG 3.00 Feral equipment in two mutually exclusive shield
 * states. Both are documentary look recipes, not weapon unlocks.
 */
import type { HunterOfficialAssemblyV183 } from "./hunterOfficialAssembliesV183";
export const HUNTER_OFFICIAL_ASSEMBLIES_V184: readonly HunterOfficialAssemblyV183[] =
  Object.freeze([
  {
    "id": "feral-phg-300-shield-folded",
    "label": "Feral PHG 3.00 — bouclier replié",
    "description": "Étude des cinq pièces PHG : Crossbolt Gun, flèche, lance asymétrique, fixation gauche et bouclier replié.",
    "partIds": [
      "v184-feral-arme-feral-crossbolt-gun",
      "v184-feral-projectile-feral-crossbolt-arrow",
      "v184-feral-bras-gauche-feral-support-du-bouclier-sur-bras-gauche",
      "v184-feral-arme-secondaire-feral-feral-spear",
      "v184-feral-bouclier-feral-bouclier-replie"
    ],
    "continuity": "licensed-game",
    "sourceUrl": "https://predator.illfonic.com/news/patch-notes-3-00/"
  },
  {
    "id": "feral-phg-300-shield-deployed",
    "label": "Feral PHG 3.00 — bouclier déployé",
    "description": "Même kit PHG avec le bouclier gauche déployé ; surcharge et VFX restent à créer.",
    "partIds": [
      "v184-feral-arme-feral-crossbolt-gun",
      "v184-feral-projectile-feral-crossbolt-arrow",
      "v184-feral-bras-gauche-feral-support-du-bouclier-sur-bras-gauche",
      "v184-feral-arme-secondaire-feral-feral-spear",
      "v184-feral-bouclier-feral-bouclier-deploye"
    ],
    "continuity": "licensed-game",
    "sourceUrl": "https://predator.illfonic.com/news/patch-notes-3-00/"
  }
]);
